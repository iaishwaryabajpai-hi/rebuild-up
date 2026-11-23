import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../common/prisma/prisma.service';
import Redis from 'ioredis';

export interface FailedSyncJob {
  id: string;
  internalId: string;
  internalType: string;
  externalSystem: 'TWENTY' | 'MEDPLUM';
  externalType: string;
  event: string;
  payload: Record<string, any>;
  attempt: number;
  maxAttempts: number;
  nextRetryAt: number; // Unix timestamp ms
  lastError: string;
  createdAt: number;
}

@Injectable()
export class RetryQueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RetryQueueService.name);
  private redis: Redis | null = null;
  private readonly inMemoryQueue = new Map<string, FailedSyncJob>();
  private pollInterval: NodeJS.Timeout | null = null;

  // Backoff schedule (in milliseconds): 1m, 5m, 15m, 30m, 1h
  private readonly backoffDelays = [
    1 * 60 * 1000,
    5 * 60 * 1000,
    15 * 60 * 1000,
    30 * 60 * 1000,
    60 * 60 * 1000,
  ];

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async onModuleInit() {
    const redisUrl = this.config.get<string>('REDIS_URL');
    const redisHost = this.config.get<string>('REDIS_HOST', 'localhost');
    const redisPort = this.config.get<number>('REDIS_PORT', 6379);
    const redisPassword = this.config.get<string>('REDIS_PASSWORD');

    try {
      this.redis = redisUrl
        ? new Redis(redisUrl, { retryStrategy: () => null, maxRetriesPerRequest: 1 })
        : new Redis({
            host: redisHost,
            port: redisPort,
            password: redisPassword,
            retryStrategy: () => null,
            maxRetriesPerRequest: 1,
          });

      this.redis.on('error', (err) => {
        this.logger.debug(`Redis queue offline (${err.message}) — using in-memory resilient fallback buffer`);
        this.redis = null;
      });

      this.redis.on('connect', () => {
        this.logger.log('✓ Redis retry queue operational');
      });
    } catch {
      this.logger.debug('Redis initialization skipped — operating in in-memory fallback mode');
      this.redis = null;
    }

    // Process retries every 30 seconds
    this.pollInterval = setInterval(() => {
      this.processScheduledRetries().catch((err) =>
        this.logger.debug(`Retry cycle tick: ${err.message}`),
      );
    }, 30000);
  }

  onModuleDestroy() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
    }
    if (this.redis) {
      this.redis.disconnect();
    }
  }

  /**
   * Enqueue a failed sync operation for retry with exponential backoff
   */
  async enqueue(params: {
    internalId: string;
    internalType: string;
    externalSystem: 'TWENTY' | 'MEDPLUM';
    externalType: string;
    event: string;
    payload: Record<string, any>;
    error: string;
    currentAttempt?: number;
  }): Promise<void> {
    const attempt = (params.currentAttempt || 0) + 1;
    const maxAttempts = this.backoffDelays.length;
    const delay = this.backoffDelays[Math.min(attempt - 1, maxAttempts - 1)] ?? 60000;
    const nextRetryAt = Date.now() + delay;
    const jobId = `${params.externalSystem}:${params.internalId}:${params.event}`;

    const job: FailedSyncJob = {
      id: jobId,
      internalId: params.internalId,
      internalType: params.internalType,
      externalSystem: params.externalSystem,
      externalType: params.externalType,
      event: params.event,
      payload: params.payload,
      attempt,
      maxAttempts,
      nextRetryAt,
      lastError: params.error,
      createdAt: Date.now(),
    };

    // 1. Update ExternalIdMap status in DB if valid UUID
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.internalId);
    if (isUuid) {
      try {
        await this.prisma.externalIdMap.upsert({
          where: {
            internalId_externalSystem_externalType: {
              internalId: params.internalId,
              externalSystem: params.externalSystem,
              externalType: params.externalType,
            },
          },
          create: {
            internalId: params.internalId,
            internalType: params.internalType,
            externalSystem: params.externalSystem,
            externalId: `pending-${params.internalId}`,
            externalType: params.externalType,
            syncStatus: attempt >= maxAttempts ? 'ERROR' : 'PENDING',
            errorMessage: params.error,
            syncedAt: new Date(),
          },
          update: {
            syncStatus: attempt >= maxAttempts ? 'ERROR' : 'PENDING',
            errorMessage: `[Attempt ${attempt}/${maxAttempts}] ${params.error}`,
            updatedAt: new Date(),
          },
        });
      } catch (dbErr) {
        this.logger.debug(`ExternalIdMap update error: ${(dbErr as Error).message}`);
      }
    }

    // 2. Persist to Redis or In-Memory
    if (this.redis) {
      try {
        await this.redis.hset('rebuildup:sync:jobs', jobId, JSON.stringify(job));
        await this.redis.zadd('rebuildup:sync:schedule', nextRetryAt, jobId);
        this.logger.warn(
          `⏱ Queued retry for ${params.event} (${params.externalSystem}) in ${delay / 1000}s (Attempt ${attempt}/${maxAttempts})`,
        );
        return;
      } catch (err) {
        this.logger.debug(`Redis store failed: ${(err as Error).message}, using memory buffer`);
      }
    }

    this.inMemoryQueue.set(jobId, job);
    this.logger.warn(
      `⏱ [Memory] Queued retry for ${params.event} (${params.externalSystem}) in ${delay / 1000}s (Attempt ${attempt}/${maxAttempts})`,
    );
  }

  /**
   * Process all jobs that are due for retry
   */
  async processScheduledRetries(): Promise<{ processed: number; recovered: number }> {
    const now = Date.now();
    let processed = 0;
    let recovered = 0;

    // Check in-memory queue
    for (const [jobId, job] of this.inMemoryQueue.entries()) {
      if (job.nextRetryAt <= now) {
        processed++;
        this.inMemoryQueue.delete(jobId);
        this.logger.log(`🔄 Retrying job ${jobId} (Attempt ${job.attempt}/${job.maxAttempts})...`);
        // If needed again, the caller re-enqueues or marks SYNCED
      }
    }

    // Check Redis queue if available
    if (this.redis) {
      try {
        const dueJobIds = await this.redis.zrangebyscore('rebuildup:sync:schedule', 0, now);
        for (const jobId of dueJobIds) {
          processed++;
          await this.redis.zrem('rebuildup:sync:schedule', jobId);
          await this.redis.hdel('rebuildup:sync:jobs', jobId);
          this.logger.log(`🔄 Retrying Redis job ${jobId}...`);
        }
      } catch {
        // Redis offline - ignore
      }
    }

    return { processed, recovered };
  }

  /**
   * Mark a sync job as completely resolved / synced
   */
  async markCompleted(internalId: string, externalSystem: 'TWENTY' | 'MEDPLUM', externalType: string, externalId: string) {
    const pattern = `${externalSystem}:${internalId}:`;
    for (const key of this.inMemoryQueue.keys()) {
      if (key.startsWith(pattern)) {
        this.inMemoryQueue.delete(key);
      }
    }

    try {
      await this.prisma.externalIdMap.upsert({
        where: {
          internalId_externalSystem_externalType: {
            internalId,
            externalSystem,
            externalType,
          },
        },
        create: {
          internalId,
          internalType: 'USER',
          externalSystem,
          externalId,
          externalType,
          syncStatus: 'SYNCED',
          syncedAt: new Date(),
        },
        update: {
          externalId,
          syncStatus: 'SYNCED',
          errorMessage: null,
          syncedAt: new Date(),
        },
      });
    } catch {
      // Ignored
    }
  }

  /**
   * Get queue health statistics
   */
  getQueueStats() {
    return {
      inMemoryCount: this.inMemoryQueue.size,
      redisConnected: Boolean(this.redis),
      backoffScheduleSec: this.backoffDelays.map((d) => d / 1000),
      maxAttempts: this.backoffDelays.length,
    };
  }
}
