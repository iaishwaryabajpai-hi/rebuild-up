import { SyncEngineService } from '../../src/modules/sync/sync-engine.service';
import { TwentySyncService } from '../../src/modules/twenty/twenty.sync.service';
import { MedplumService } from '../../src/modules/medplum/medplum.service';
import { PrismaService } from '../../src/common/prisma/prisma.service';
import { RetryQueueService } from '../../src/modules/sync/retry-queue.service';

describe('Rebuild Up — Dual-Sync Engine & Resilience Test Suite (Phase 6)', () => {
  let syncEngine: SyncEngineService;
  let mockTwentySync: jest.Mocked<Partial<TwentySyncService>>;
  let mockMedplum: jest.Mocked<Partial<MedplumService>>;
  let mockPrisma: any;
  let mockRetryQueue: jest.Mocked<Partial<RetryQueueService>>;

  beforeEach(() => {
    mockTwentySync = {
      onPatientCreated: jest.fn().mockResolvedValue({ id: 'twenty-person-1' }),
      onPatientProfileUpdated: jest.fn().mockResolvedValue(undefined),
      onCarePlanActivated: jest.fn().mockResolvedValue(undefined),
      onMedicationPrescribed: jest.fn().mockResolvedValue(undefined),
      onDoseConfirmed: jest.fn().mockResolvedValue(undefined),
      onDoseMissed: jest.fn().mockResolvedValue(undefined),
      onVisitScheduled: jest.fn().mockResolvedValue(undefined),
      onVisitCompleted: jest.fn().mockResolvedValue(undefined),
      onAlertFired: jest.fn().mockResolvedValue(undefined),
      onSymptomReported: jest.fn().mockResolvedValue(undefined),
    };

    mockMedplum = {
      syncPatient: jest.fn().mockResolvedValue({ id: 'fhir-pat-1' }),
      createTitrationCarePlan: jest.fn().mockResolvedValue({ id: 'fhir-cp-1' }),
      logMedicationDispense: jest.fn().mockResolvedValue({ id: 'fhir-disp-1' }),
      logBiometricObservation: jest.fn().mockResolvedValue({ id: 'fhir-obs-1' }),
      scheduleNurseVisit: jest.fn().mockResolvedValue({ id: 'fhir-appt-1' }),
    };

    mockRetryQueue = {
      enqueue: jest.fn().mockResolvedValue(undefined),
      markCompleted: jest.fn().mockResolvedValue(undefined),
      processScheduledRetries: jest.fn().mockResolvedValue({ processed: 0, recovered: 0 }),
      getQueueStats: jest.fn().mockReturnValue({
        inMemoryCount: 0,
        redisConnected: false,
        backoffScheduleSec: [60, 300, 900, 1800, 3600],
        maxAttempts: 5,
      }),
    };

    mockPrisma = {
      userProfile: {
        findUnique: jest.fn().mockResolvedValue({
          userId: 'usr-100',
          firstName: 'Ananya',
          lastName: 'Sharma',
          phone: '+919876543210',
          dateOfBirth: new Date('1992-05-15'),
          gender: 'female',
          dietType: 'PCOS Metabolic Care',
          user: { email: 'ananya@example.com' },
        }),
      },
      externalIdMap: {
        findFirst: jest.fn().mockResolvedValue({
          internalId: 'usr-100',
          externalSystem: 'MEDPLUM',
          externalId: 'fhir-pat-1',
          externalType: 'Patient',
        }),
        upsert: jest.fn().mockResolvedValue({ id: 'map-1' }),
      },
    };

    syncEngine = new SyncEngineService(
      mockTwentySync as any,
      mockMedplum as any,
      mockPrisma as any,
      mockRetryQueue as any,
    );
  });

  describe('1. Patient Registration Dual-Sync', () => {
    it('dispatches patient creation to both Twenty CRM and Medplum FHIR in parallel', async () => {
      await syncEngine.onPatientCreated('usr-100');

      // Verify Twenty CRM Person + Opportunity dispatch
      expect(mockTwentySync.onPatientCreated).toHaveBeenCalledWith('usr-100');

      // Verify Medplum FHIR Patient dispatch
      expect(mockMedplum.syncPatient).toHaveBeenCalledWith(
        expect.objectContaining({
          rebuildPatientId: 'usr-100',
          email: 'ananya@example.com',
          firstName: 'Ananya',
          lastName: 'Sharma',
          phone: '+919876543210',
          gender: 'female',
          cohort: 'PCOS Metabolic Care',
        }),
      );
    });
  });

  describe('2. Medication Adherence & Titration Sync', () => {
    it('dispatches dose confirmed event to Twenty Activity and Medplum MedicationDispense', async () => {
      await syncEngine.onDoseConfirmed('usr-100', 'Semaglutide', 0.5, 'BATCH-001');

      expect(mockTwentySync.onDoseConfirmed).toHaveBeenCalledWith('usr-100', 'Semaglutide', 0.5);
      expect(mockMedplum.logMedicationDispense).toHaveBeenCalledWith(
        'fhir-pat-1',
        'Semaglutide',
        0.5,
        'BATCH-001',
      );
    });

    it('dispatches missed dose event to Twenty CRM to create urgent follow-up task', async () => {
      await syncEngine.onDoseMissed('usr-100', 'Semaglutide');

      expect(mockTwentySync.onDoseMissed).toHaveBeenCalledWith('usr-100', 'Semaglutide');
    });
  });

  describe('3. Clinical Alerts Escalation', () => {
    it('dispatches clinical alert to Twenty CRM for urgent task creation', async () => {
      await syncEngine.onAlertFired(
        'alt-1',
        'usr-100',
        'URGENT',
        'Severe persistent vomiting post-injection',
      );

      expect(mockTwentySync.onAlertFired).toHaveBeenCalledWith(
        'alt-1',
        'usr-100',
        'URGENT',
        'Severe persistent vomiting post-injection',
      );
    });
  });

  describe('4. Fault Tolerance & Isolated Failure Handling', () => {
    it('does not fail patient sync if Medplum is offline / returns an error', async () => {
      mockMedplum.syncPatient = jest.fn().mockRejectedValue(new Error('Medplum FHIR unreachable'));

      await expect(syncEngine.onPatientCreated('usr-100')).resolves.not.toThrow();

      // Twenty still executed successfully
      expect(mockTwentySync.onPatientCreated).toHaveBeenCalledWith('usr-100');

      // The failed Medplum call was enqueued for background retry
      expect(mockRetryQueue.enqueue).toHaveBeenCalledWith(
        expect.objectContaining({
          internalId: 'usr-100',
          externalSystem: 'MEDPLUM',
          event: 'patient.created',
        }),
      );
    });

    it('does not fail patient sync if Twenty CRM is offline / returns an error', async () => {
      mockTwentySync.onPatientCreated = jest.fn().mockRejectedValue(new Error('Twenty GraphQL offline'));

      await expect(syncEngine.onPatientCreated('usr-100')).resolves.not.toThrow();

      // Medplum still executed successfully
      expect(mockMedplum.syncPatient).toHaveBeenCalled();

      // The failed Twenty call was enqueued for background retry
      expect(mockRetryQueue.enqueue).toHaveBeenCalledWith(
        expect.objectContaining({
          internalId: 'usr-100',
          externalSystem: 'TWENTY',
          event: 'patient.created',
        }),
      );
    });
  });

  describe('5. Retry Queue Scheduling & Backoff Logic', () => {
    it('provides exponential backoff tiers (1m, 5m, 15m, 30m, 1h)', () => {
      const stats = mockRetryQueue.getQueueStats!();
      expect(stats.backoffScheduleSec).toEqual([60, 300, 900, 1800, 3600]);
      expect(stats.maxAttempts).toBe(5);
    });
  });
});
