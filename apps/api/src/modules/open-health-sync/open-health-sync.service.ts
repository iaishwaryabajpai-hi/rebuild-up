import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { ClinicalRulesEngineService } from '../alert/clinical-rules-engine.service';
import { SourceType, VitalType, TaskStatus } from '@prisma/client';

export interface HealthSyncProviderInfo {
  id: string;
  name: string;
  category: 'wearable' | 'scale' | 'cgm' | 'blood_pressure';
  icon: string;
  description: string;
  metrics: string[];
}

export const SUPPORTED_OHS_PROVIDERS: HealthSyncProviderInfo[] = [
  {
    id: 'APPLE_HEALTH',
    name: 'Apple Health / HealthKit',
    category: 'wearable',
    icon: 'favorite',
    description: 'Apple Watch & iPhone Motion Coprocessor steps, HR & sleep',
    metrics: ['steps', 'heart_rate', 'active_energy', 'sleep', 'distance'],
  },
  {
    id: 'HEALTH_CONNECT',
    name: 'Google Health Connect / Fit',
    category: 'wearable',
    icon: 'fitness_center',
    description: 'Android & WearOS automatic kinetic tracking & steps',
    metrics: ['steps', 'heart_rate', 'speed', 'distance', 'sleep'],
  },
  {
    id: 'PHONE_PEDOMETER',
    name: 'Phone Pedometer Sensor',
    category: 'wearable',
    icon: 'smartphone',
    description: 'Built-in hardware accelerometer & step counter',
    metrics: ['steps', 'cadence'],
  },
  {
    id: 'WHOOP',
    name: 'WHOOP 4.0 Strap',
    category: 'wearable',
    icon: 'speed',
    description: 'Continuous cardiovascular strain, HRV, recovery & sleep architecture',
    metrics: ['strain', 'recovery_score', 'hrv', 'sleep_performance'],
  },
  {
    id: 'OURA',
    name: 'Oura Smart Ring (Gen 3)',
    category: 'wearable',
    icon: 'watch',
    description: 'Body temperature deviations, resting HR & sleep stage staging',
    metrics: ['readiness_score', 'temperature_deviation', 'sleep', 'hrv'],
  },
  {
    id: 'DEXCOM',
    name: 'Dexcom G7 Continuous Glucose Monitor',
    category: 'cgm',
    icon: 'water_drop',
    description: 'Intermittent capillary blood glucose & time-in-range metrics',
    metrics: ['blood_glucose', 'glucose_trend', 'time_in_range'],
  },
  {
    id: 'WITHINGS',
    name: 'Withings Body+ Smart Scale & BPM',
    category: 'scale',
    icon: 'scale',
    description: 'Precision BIA bioimpedance body composition & arterial pressure',
    metrics: ['weight', 'fat_mass', 'muscle_mass', 'blood_pressure'],
  },
];

@Injectable()
export class OpenHealthSyncService {
  private readonly logger = new Logger(OpenHealthSyncService.name);
  private readonly ohsBaseUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly config: ConfigService,
    @Optional() private readonly clinicalRulesEngine?: ClinicalRulesEngineService,
  ) {
    this.ohsBaseUrl = this.config.get<string>('OPEN_HEALTH_SYNC_URL', 'http://localhost:8085');
  }

  /**
   * Health and connectivity status for Open Health Sync engine
   */
  async getSyncHealth() {
    let isConnected = false;
    let version = '0.2.0 (open-health-sync)';

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1500);
      const res = await fetch(`${this.ohsBaseUrl}/health`, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        isConnected = true;
      }
    } catch {
      // In offline / fallback mode, engine continues to ingest and process locally
      isConnected = false;
    }

    return {
      service: 'open-health-sync',
      status: isConnected ? 'CONNECTED' : 'STANDBY_LOCAL_RECOVERY',
      endpoint: this.ohsBaseUrl,
      version,
      supportedProviders: SUPPORTED_OHS_PROVIDERS,
      capabilities: [
        'apple-health-ingest',
        'health-connect-ingest',
        'wearable-telemetry-normalization',
        'fhir-r4-observation-export',
        'mcp-server-endpoint',
        'webhook-events',
      ],
    };
  }

  /**
   * Returns all connected devices for a patient
   */
  async getPatientDevices(patientId: string) {
    const devices = await this.prisma.device.findMany({
      where: { patientId, isActive: true },
      include: { connections: true },
    });

    return devices.map((d) => {
      const conn = d.connections[0];
      const providerInfo = SUPPORTED_OHS_PROVIDERS.find((p) => p.id === d.provider);
      return {
        id: d.id,
        name: d.name,
        provider: d.provider,
        providerName: providerInfo?.name || d.name,
        type: d.type,
        status: conn?.status || 'CONNECTED',
        lastSyncAt: conn?.lastSyncAt || d.createdAt,
        syncMetadata: conn?.syncMetadata,
      };
    });
  }

  /**
   * Links a wearable device or health app provider for a patient
   */
  async linkDevice(
    patientId: string,
    provider: string,
    deviceName?: string,
    syncMetadata?: Record<string, any>,
  ) {
    const providerInfo = SUPPORTED_OHS_PROVIDERS.find((p) => p.id === provider);
    const finalName = deviceName || providerInfo?.name || provider;
    const deviceType = providerInfo?.category.toUpperCase() || 'WEARABLE';

    // Find existing device or create new
    let device = await this.prisma.device.findFirst({
      where: { patientId, provider },
      include: { connections: true },
    });

    if (device) {
      // Re-activate if was disabled
      device = await this.prisma.device.update({
        where: { id: device.id },
        data: { isActive: true, name: finalName },
        include: { connections: true },
      });

      if (device.connections.length > 0 && device.connections[0]) {
        await this.prisma.deviceConnection.update({
          where: { id: device.connections[0].id },
          data: {
            status: 'CONNECTED',
            lastSyncAt: new Date(),
            syncMetadata: syncMetadata || {},
          },
        });
      } else {
        await this.prisma.deviceConnection.create({
          data: {
            deviceId: device.id,
            status: 'CONNECTED',
            lastSyncAt: new Date(),
            syncMetadata: syncMetadata || {},
          },
        });
      }
    } else {
      device = await this.prisma.device.create({
        data: {
          patientId,
          provider,
          name: finalName,
          type: deviceType,
          isActive: true,
          connections: {
            create: {
              status: 'CONNECTED',
              lastSyncAt: new Date(),
              syncMetadata: syncMetadata || {},
            },
          },
        },
        include: { connections: true },
      });
    }

    await this.audit.logEvent({
      action: 'DEVICE_LINKED',
      actorId: patientId,
      resourceType: 'DEVICE',
      resourceId: device.id,
      metadata: { provider, name: finalName },
    });

    this.logger.log(`Device linked successfully: ${provider} for patient ${patientId}`);

    return {
      success: true,
      device: {
        id: device.id,
        provider: device.provider,
        name: device.name,
        status: 'CONNECTED',
        lastSyncAt: new Date(),
      },
    };
  }

  /**
   * Unlinks a device provider
   */
  async unlinkDevice(patientId: string, provider: string) {
    const device = await this.prisma.device.findFirst({
      where: { patientId, provider, isActive: true },
      include: { connections: true },
    });

    if (device) {
      await this.prisma.device.update({
        where: { id: device.id },
        data: { isActive: false },
      });

      if (device.connections.length > 0 && device.connections[0]) {
        await this.prisma.deviceConnection.update({
          where: { id: device.connections[0].id },
          data: { status: 'DISCONNECTED' },
        });
      }

      await this.audit.logEvent({
        action: 'DEVICE_UNLINKED',
        actorId: patientId,
        resourceType: 'DEVICE',
        resourceId: device.id,
        metadata: { provider },
      });
    }

    return { success: true, message: `Device ${provider} disconnected successfully` };
  }

  /**
   * Ingests wearable metrics (steps, heart rate, blood pressure, weight) from client app or OHS stream
   */
  async ingestWearableData(
    patientId: string,
    data: {
      provider: string;
      steps?: number;
      heartRate?: number;
      systolic?: number;
      diastolic?: number;
      weightKg?: number;
      sleepMinutes?: number;
      measuredAt?: string;
      rawPayload?: any;
    },
  ) {
    const measuredAt = data.measuredAt ? new Date(data.measuredAt) : new Date();
    const createdVitals: any[] = [];

    // Ensure device connection is updated
    const device = await this.prisma.device.findFirst({
      where: { patientId, provider: data.provider },
      include: { connections: true },
    });

    const deviceId = device ? device.id : undefined;

    if (device && device.connections.length > 0 && device.connections[0]) {
      await this.prisma.deviceConnection.update({
        where: { id: device.connections[0].id },
        data: { lastSyncAt: new Date() },
      });
    }

    // 1. Ingest Steps
    if (typeof data.steps === 'number' && data.steps >= 0) {
      const stepVital = await this.prisma.vital.create({
        data: {
          patientId,
          type: VitalType.STEPS,
          value: data.steps,
          unit: 'steps',
          source: SourceType.IMPORTED,
          deviceId,
          measuredAt,
        },
      });
      createdVitals.push(stepVital);

      // Auto-complete step task in active care plan if target met
      try {
        const activeCarePlan = await this.prisma.carePlan.findFirst({
          where: { patientId, status: 'ACTIVE' },
          include: { versions: { orderBy: { versionNumber: 'desc' }, take: 1, include: { tasks: true } } },
        });

        if (activeCarePlan && activeCarePlan.versions[0]) {
          const stepTask = activeCarePlan.versions[0].tasks.find(
            (t) => t.type === 'EXERCISE' && t.description.toLowerCase().includes('step'),
          );
          if (stepTask && data.steps >= 4000) {
            await this.prisma.task.update({
              where: { id: stepTask.id },
              data: {
                status: TaskStatus.COMPLETED,
                completedAt: new Date(),
              },
            });
          }
        }
      } catch (err: any) {
        this.logger.warn(`Could not auto-complete step task: ${err.message}`);
      }
    }

    // 2. Ingest Heart Rate
    if (typeof data.heartRate === 'number' && data.heartRate > 0) {
      const hrVital = await this.prisma.vital.create({
        data: {
          patientId,
          type: VitalType.HEART_RATE,
          value: data.heartRate,
          unit: 'bpm',
          source: SourceType.IMPORTED,
          deviceId,
          measuredAt,
        },
      });
      createdVitals.push(hrVital);

      if (this.clinicalRulesEngine) {
        try {
          await this.clinicalRulesEngine.evaluateVital(patientId, VitalType.HEART_RATE, data.heartRate, 'bpm');
        } catch (err: any) {
          this.logger.warn(`Rule evaluation error on HR ingest: ${err.message}`);
        }
      }
    }

    // 3. Ingest Weight
    if (typeof data.weightKg === 'number' && data.weightKg > 0) {
      const wtVital = await this.prisma.vital.create({
        data: {
          patientId,
          type: VitalType.WEIGHT,
          value: data.weightKg,
          unit: 'kg',
          source: SourceType.IMPORTED,
          deviceId,
          measuredAt,
        },
      });
      createdVitals.push(wtVital);

      if (this.clinicalRulesEngine) {
        try {
          await this.clinicalRulesEngine.evaluateVital(patientId, VitalType.WEIGHT, data.weightKg, 'kg');
        } catch (err: any) {
          this.logger.warn(`Rule evaluation error on weight ingest: ${err.message}`);
        }
      }
    }

    // 4. Ingest Blood Pressure
    if (typeof data.systolic === 'number' && typeof data.diastolic === 'number') {
      const sysVital = await this.prisma.vital.create({
        data: {
          patientId,
          type: VitalType.BLOOD_PRESSURE_SYSTOLIC,
          value: data.systolic,
          unit: 'mmHg',
          source: SourceType.IMPORTED,
          deviceId,
          measuredAt,
        },
      });
      const diaVital = await this.prisma.vital.create({
        data: {
          patientId,
          type: VitalType.BLOOD_PRESSURE_DIASTOLIC,
          value: data.diastolic,
          unit: 'mmHg',
          source: SourceType.IMPORTED,
          deviceId,
          measuredAt,
        },
      });
      createdVitals.push(sysVital, diaVital);

      if (this.clinicalRulesEngine) {
        try {
          await this.clinicalRulesEngine.evaluateVital(patientId, VitalType.BLOOD_PRESSURE_SYSTOLIC, data.systolic, 'mmHg');
          await this.clinicalRulesEngine.evaluateVital(patientId, VitalType.BLOOD_PRESSURE_DIASTOLIC, data.diastolic, 'mmHg');
        } catch (err: any) {
          this.logger.warn(`Rule evaluation error on BP ingest: ${err.message}`);
        }
      }
    }

    // 5. Log integration event
    await this.prisma.integrationEvent.create({
      data: {
        provider: data.provider,
        externalId: `ohs-sync-${patientId}-${Date.now()}`,
        eventType: 'WEARABLE_SYNC_INGEST',
        payload: {
          patientId,
          vitalsCount: createdVitals.length,
          measuredAt,
          summary: {
            steps: data.steps,
            heartRate: data.heartRate,
            weightKg: data.weightKg,
            bloodPressure: data.systolic ? `${data.systolic}/${data.diastolic}` : null,
          },
        },
      },
    });

    this.logger.log(`Ingested ${createdVitals.length} wearable vitals for patient ${patientId} via ${data.provider}`);

    return {
      success: true,
      vitalsRecorded: createdVitals.length,
      timestamp: new Date(),
    };
  }

  /**
   * Inbound webhook receiver from Open Health Sync engine
   */
  async handleWebhook(payload: any, signature?: string) {
    this.logger.log(`Received Open Health Sync webhook event: ${payload?.type || 'unknown'}`);

    if (payload?.patientId && payload?.data) {
      return this.ingestWearableData(payload.patientId, {
        provider: payload.provider || 'OPEN_HEALTH_SYNC',
        ...payload.data,
      });
    }

    return { received: true, timestamp: new Date() };
  }
}
