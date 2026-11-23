import { Worker, Job } from 'bullmq';
import Redis from 'ioredis';
import * as dotenv from 'dotenv';
import { processMedicationReminder } from './processors/medication-reminder.processor';
import { processAlertEscalation } from './processors/alert-escalation.processor';

dotenv.config();

// ── Structured Logger ─────────────────────────────────────────────
const log = {
  info: (message: string, meta?: Record<string, any>) =>
    console.log(JSON.stringify({ level: 'info', service: 'worker', message, ...meta, timestamp: new Date().toISOString() })),
  error: (message: string, meta?: Record<string, any>) =>
    console.error(JSON.stringify({ level: 'error', service: 'worker', message, ...meta, timestamp: new Date().toISOString() })),
  warn: (message: string, meta?: Record<string, any>) =>
    console.warn(JSON.stringify({ level: 'warn', service: 'worker', message, ...meta, timestamp: new Date().toISOString() })),
};

// ── Redis Connection ──────────────────────────────────────────────
const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const connection = new Redis(redisUrl, {
  maxRetriesPerRequest: null,
  enableReadyCheck: true,
  retryStrategy: (times: number) => {
    if (times > 10) {
      log.error('Redis connection failed after 10 retries, exiting');
      process.exit(1);
    }
    return Math.min(times * 200, 5000);
  },
});

connection.on('connect', () => log.info('Redis connected'));
connection.on('error', (err) => log.error('Redis connection error', { error: err.message }));

log.info('Starting Rebuild Up Background Worker', { env: process.env.NODE_ENV ?? 'development' });

// ── Worker Configuration ──────────────────────────────────────────
const CONCURRENCY = parseInt(process.env.WORKER_CONCURRENCY ?? '5', 10);
const STALLED_INTERVAL = 30_000; // Check for stalled jobs every 30s
const MAX_STALLED_COUNT = 3;     // Max times a job can be stalled before failing

const medicationReminderWorker = new Worker(
  'medication-reminders',
  processMedicationReminder,
  {
    connection,
    concurrency: CONCURRENCY,
    stalledInterval: STALLED_INTERVAL,
    maxStalledCount: MAX_STALLED_COUNT,
  },
);

const alertEscalationWorker = new Worker(
  'alert-escalations',
  processAlertEscalation,
  {
    connection,
    concurrency: CONCURRENCY,
    stalledInterval: STALLED_INTERVAL,
    maxStalledCount: MAX_STALLED_COUNT,
  },
);

// ── Worker Event Handlers ─────────────────────────────────────────
medicationReminderWorker.on('completed', (job: Job) => {
  log.info('Job completed', { jobId: job.id, queue: 'medication-reminders', name: job.name });
});

medicationReminderWorker.on('failed', (job: Job | undefined, err: Error) => {
  log.error('Job failed', {
    jobId: job?.id,
    queue: 'medication-reminders',
    name: job?.name,
    attemptsMade: job?.attemptsMade,
    error: err.message,
    stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined,
  });
});

medicationReminderWorker.on('stalled', (jobId: string) => {
  log.warn('Job stalled', { jobId, queue: 'medication-reminders' });
});

alertEscalationWorker.on('completed', (job: Job) => {
  log.info('Escalation job completed', { jobId: job.id, queue: 'alert-escalations', name: job.name });
});

alertEscalationWorker.on('failed', (job: Job | undefined, err: Error) => {
  log.error('Escalation job failed', {
    jobId: job?.id,
    queue: 'alert-escalations',
    name: job?.name,
    attemptsMade: job?.attemptsMade,
    error: err.message,
    stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined,
  });
});

alertEscalationWorker.on('stalled', (jobId: string) => {
  log.warn('Escalation job stalled', { jobId, queue: 'alert-escalations' });
});

// ── Graceful Shutdown ─────────────────────────────────────────────
const gracefulShutdown = async (signal: string) => {
  log.info(`Received ${signal}, shutting down workers gracefully...`);

  // Close workers (waits for active jobs to finish, up to timeout)
  await Promise.allSettled([
    medicationReminderWorker.close(),
    alertEscalationWorker.close(),
  ]);

  await connection.quit();
  log.info('All workers shut down cleanly');
  process.exit(0);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// ── Uncaught Error Handlers ───────────────────────────────────────
process.on('unhandledRejection', (reason: any) => {
  log.error('Unhandled promise rejection', {
    error: reason?.message ?? String(reason),
    stack: reason?.stack,
  });
});

process.on('uncaughtException', (err: Error) => {
  log.error('Uncaught exception — shutting down', {
    error: err.message,
    stack: err.stack,
  });
  process.exit(1);
});
