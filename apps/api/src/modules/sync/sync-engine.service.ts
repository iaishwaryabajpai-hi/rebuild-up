import { Injectable, Logger } from '@nestjs/common';
import { TwentySyncService } from '../twenty/twenty.sync.service';
import { MedplumService } from '../medplum/medplum.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RetryQueueService } from './retry-queue.service';
import * as bcrypt from 'bcryptjs';

/**
 * SyncEngineService is the central event dispatcher that routes domain events
 * to both Twenty CRM and Medplum FHIR simultaneously. Each event method
 * fires both sync targets in parallel, with independent error handling so
 * a failure in one system doesn't block the other.
 */
@Injectable()
export class SyncEngineService {
  private readonly logger = new Logger(SyncEngineService.name);

  constructor(
    private readonly twentySync: TwentySyncService,
    private readonly medplum: MedplumService,
    private readonly prisma: PrismaService,
    private readonly retryQueue: RetryQueueService,
  ) {}

  // ── Patient Events ─────────────────────────────────────────────────────

  /**
   * Called when a new patient registers.
   * → Twenty: Create Person + Lead Opportunity
   * → Medplum: Create FHIR Patient
   */
  async onPatientCreated(userId: string) {
    this.logger.log(`⚡ patient.created: ${userId}`);

    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },
      include: { user: { select: { email: true } } },
    });

    const results = await Promise.allSettled([
      // → Twenty CRM
      this.twentySync.onPatientCreated(userId),

      // → Medplum FHIR
      this.medplum.syncPatient({
        rebuildPatientId: userId,
        email: profile?.user.email,
        firstName: profile?.firstName || undefined,
        lastName: profile?.lastName || undefined,
        phone: profile?.phone || undefined,
        birthDate: profile?.dateOfBirth?.toISOString().split('T')[0],
        gender: (profile?.gender as any) || 'unknown',
        cohort: profile?.dietType || 'Metabolic Care',
      }),
    ]);

    this.logResults('patient.created', results, { internalId: userId, internalType: 'USER' });
  }

  /**
   * Called when patient profile is updated.
   * → Twenty: Update Person
   * → Medplum: Update FHIR Patient
   */
  async onPatientProfileUpdated(userId: string) {
    this.logger.log(`⚡ patient.profileUpdated: ${userId}`);

    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },
      include: { user: { select: { email: true } } },
    });

    const results = await Promise.allSettled([
      this.twentySync.onPatientProfileUpdated(userId),

      this.medplum.syncPatient({
        rebuildPatientId: userId,
        email: profile?.user.email,
        firstName: profile?.firstName || undefined,
        lastName: profile?.lastName || undefined,
        phone: profile?.phone || undefined,
        birthDate: profile?.dateOfBirth?.toISOString().split('T')[0],
        gender: (profile?.gender as any) || 'unknown',
      }),
    ]);

    this.logResults('patient.profileUpdated', results, { internalId: userId, internalType: 'USER' });
  }

  // ── Care Plan Events ───────────────────────────────────────────────────

  /**
   * Called when a care plan is activated.
   * → Twenty: Update Opportunity → ONBOARDED
   * → Medplum: Create FHIR CarePlan
   */
  async onCarePlanActivated(carePlanId: string, patientId: string) {
    this.logger.log(`⚡ carePlan.activated: ${carePlanId}`);

    const results = await Promise.allSettled([
      this.twentySync.onCarePlanActivated(carePlanId, patientId),

      // Medplum CarePlan creation — handled via existing createTitrationCarePlan
      // if applicable, or a generic FHIR CarePlan
    ]);

    this.logResults('carePlan.activated', results, { internalId: carePlanId, internalType: 'CARE_PLAN' });
  }

  // ── Medication Events ──────────────────────────────────────────────────

  /**
   * Called when a medication is prescribed.
   * → Twenty: Update Opportunity → TITRATING + log activity
   * → Medplum: Create FHIR MedicationRequest via createTitrationCarePlan
   */
  async onMedicationPrescribed(
    patientId: string,
    medicationName: string,
    currentDoseMg: number,
    targetDoseMg: number,
  ) {
    this.logger.log(`⚡ medication.prescribed: ${medicationName} ${currentDoseMg}mg`);

    // Get FHIR patient ID
    const fhirMapping = await this.prisma.externalIdMap.findFirst({
      where: {
        internalId: patientId,
        externalSystem: 'MEDPLUM',
        externalType: 'Patient',
      },
    });

    const results = await Promise.allSettled([
      this.twentySync.onMedicationPrescribed(patientId, medicationName, currentDoseMg),

      fhirMapping
        ? this.medplum.createTitrationCarePlan({
            patientFhirId: fhirMapping.externalId,
            medicationName,
            currentDoseMg,
            targetDoseMg,
          })
        : Promise.resolve(null),
    ]);

    this.logResults('medication.prescribed', results, { internalId: patientId, internalType: 'MEDICATION' });
  }

  /**
   * Called when a dose is confirmed taken.
   * → Twenty: Log activity
   * → Medplum: Create FHIR MedicationDispense
   */
  async onDoseConfirmed(
    patientId: string,
    medicationName: string,
    doseMg: number,
    penBatchId?: string,
  ) {
    this.logger.log(`⚡ medicationEvent.taken: ${medicationName} ${doseMg}mg`);

    const fhirMapping = await this.prisma.externalIdMap.findFirst({
      where: { internalId: patientId, externalSystem: 'MEDPLUM', externalType: 'Patient' },
    });

    const results = await Promise.allSettled([
      this.twentySync.onDoseConfirmed(patientId, medicationName, doseMg),

      fhirMapping
        ? this.medplum.logMedicationDispense(
            fhirMapping.externalId,
            medicationName,
            doseMg,
            penBatchId || 'RB-0000',
          )
        : Promise.resolve(null),
    ]);

    this.logResults('medicationEvent.taken', results, { internalId: patientId, internalType: 'MEDICATION_EVENT' });
  }

  /**
   * Called when a dose is missed.
   * → Twenty: Log activity + Create urgent follow-up task
   */
  async onDoseMissed(patientId: string, medicationName: string) {
    this.logger.log(`⚡ medicationEvent.missed: ${medicationName}`);

    await this.twentySync.onDoseMissed(patientId, medicationName);
  }

  // ── Vital Events ───────────────────────────────────────────────────────

  /**
   * Called when a vital sign is logged.
   * → Medplum only: Create FHIR Observation
   */
  async onVitalLogged(
    patientId: string,
    metric: 'weight' | 'bmi' | 'glucose' | 'hba1c',
    value: number,
    unit: string,
  ) {
    this.logger.log(`⚡ vital.logged: ${metric} = ${value} ${unit}`);

    const fhirMapping = await this.prisma.externalIdMap.findFirst({
      where: { internalId: patientId, externalSystem: 'MEDPLUM', externalType: 'Patient' },
    });

    if (fhirMapping) {
      try {
        await this.medplum.logBiometricObservation(
          fhirMapping.externalId,
          metric,
          value,
          unit,
        );
      } catch (err) {
        this.logger.error(`Medplum vital sync failed: ${(err as Error).message}`);
      }
    }
  }

  // ── Visit Events ───────────────────────────────────────────────────────

  /**
   * Called when a nurse visit is scheduled.
   * → Twenty: Create follow-up Task
   * → Medplum: Create FHIR Appointment
   */
  async onVisitScheduled(visitId: string, patientId: string, scheduledAt: Date) {
    this.logger.log(`⚡ visit.scheduled: ${visitId}`);

    const fhirMapping = await this.prisma.externalIdMap.findFirst({
      where: { internalId: patientId, externalSystem: 'MEDPLUM', externalType: 'Patient' },
    });

    const results = await Promise.allSettled([
      this.twentySync.onVisitScheduled(visitId, patientId, scheduledAt),

      fhirMapping
        ? this.medplum.scheduleNurseVisit(fhirMapping.externalId, scheduledAt)
        : Promise.resolve(null),
    ]);

    this.logResults('visit.scheduled', results, { internalId: visitId, internalType: 'VISIT' });
  }

  /**
   * Called when a visit is completed.
   * → Twenty: Complete Task
   */
  async onVisitCompleted(visitId: string) {
    this.logger.log(`⚡ visit.completed: ${visitId}`);
    await this.twentySync.onVisitCompleted(visitId);
  }

  // ── Alert Events ───────────────────────────────────────────────────────

  /**
   * Called when a clinical alert fires.
   * → Twenty: Create urgent Task + log Activity
   * → Medplum: (future) Create FHIR Flag
   */
  async onAlertFired(alertId: string, patientId: string, severity: string, message: string) {
    this.logger.log(`⚡ alert.fired: [${severity}] ${message}`);
    await this.twentySync.onAlertFired(alertId, patientId, severity, message);
  }

  // ── Symptom Events ─────────────────────────────────────────────────────

  /**
   * Called when a patient reports a symptom.
   * → Twenty: Log Activity + (if severe) Create urgent Task
   */
  async onSymptomReported(
    patientId: string,
    symptomType: string,
    severity: string,
    freeText?: string,
  ) {
    this.logger.log(`⚡ symptom.reported: ${symptomType} (${severity})`);
    await this.twentySync.onSymptomReported(patientId, symptomType, severity, freeText);
  }

  // ── Helpers ────────────────────────────────────────────────────────────

  private logResults(
    event: string,
    results: PromiseSettledResult<any>[],
    context?: { internalId?: string; internalType?: string; payload?: Record<string, any> },
  ) {
    const systems: ('TWENTY' | 'MEDPLUM')[] = ['TWENTY', 'MEDPLUM'];
    results.forEach((r, i) => {
      const sys: 'TWENTY' | 'MEDPLUM' = systems[i] ?? 'TWENTY';
      if (r.status === 'rejected') {
        const errorMsg = r.reason?.message || String(r.reason);
        this.logger.error(`  ✗ ${sys} sync failed for ${event}: ${errorMsg}`);

        if (context?.internalId) {
          this.retryQueue
            .enqueue({
              internalId: context.internalId,
              internalType: context.internalType || 'UNKNOWN',
              externalSystem: sys,
              externalType: sys === 'TWENTY' ? 'Person' : 'Patient',
              event,
              payload: context.payload || {},
              error: errorMsg,
            })
            .catch(() => {});
        }
      } else {
        this.logger.debug(`  ✓ ${sys} sync OK for ${event}`);
      }
    });
  }

  // ── Full Platform Sync ──────────────────────────────────────────────────

  /**
   * Synchronizes all patients, profiles, care plans, and records across
   * Rebuild Up Core Database, Twenty CRM, and Medplum EHR.
   */
  async syncAllPlatformData(): Promise<{
    twentyPersonsFound: number;
    rebuildPatientsProcessed: number;
    medplumPatientsSynced: number;
    mappingsRecorded: number;
    details: string[];
  }> {
    this.logger.log('🔄 Starting full two-way synchronization across all systems...');
    const details: string[] = [];

    // 1. Fetch all people from Twenty CRM
    const twentyPeople = await this.twentySync.twenty.getAllPeople();
    details.push(`Found ${twentyPeople.length} people in Twenty CRM`);

    let twentySyncedCount = 0;
    for (const person of twentyPeople) {
      const email = person.emails?.primaryEmail?.toLowerCase();
      if (!email) continue;

      const firstName = person.name?.firstName || 'Patient';
      const lastName = person.name?.lastName || '';
      const phone = person.phones?.primaryPhoneNumber || undefined;

      // Find or create in Rebuild Up
      let user = await this.prisma.user.findUnique({
        where: { email },
        include: { profile: true },
      });

      if (!user) {
        const passwordHash = await bcrypt.hash('Password123!', 10);
        user = await this.prisma.user.create({
          data: {
            email,
            passwordHash,
            role: 'PATIENT',
            profile: {
              create: {
                firstName,
                lastName,
                phone,
                dietType: 'Metabolic Care · GLP-1',
                onboardingStage: 'ACTIVE',
              },
            },
          },
          include: { profile: true },
        });
        details.push(`Created Rebuild Up user for ${email} (${user.id})`);
      } else if (!user.profile) {
        await this.prisma.userProfile.create({
          data: {
            userId: user.id,
            firstName,
            lastName,
            phone,
            dietType: 'Metabolic Care · GLP-1',
            onboardingStage: 'ACTIVE',
          },
        });
      }

      // Map Twenty Person
      await this.prisma.externalIdMap.upsert({
        where: {
          internalId_externalSystem_externalType: {
            internalId: user.id,
            externalSystem: 'TWENTY',
            externalType: 'Person',
          },
        },
        create: {
          internalId: user.id,
          internalType: 'USER',
          externalSystem: 'TWENTY',
          externalId: person.id,
          externalType: 'Person',
          syncStatus: 'SYNCED',
          syncedAt: new Date(),
        },
        update: {
          externalId: person.id,
          syncStatus: 'SYNCED',
          syncedAt: new Date(),
          errorMessage: null,
        },
      });

      // Sync to Medplum FHIR
      const fhirPatient = await this.medplum.syncPatient({
        rebuildPatientId: user.id,
        email,
        firstName,
        lastName,
        phone,
        cohort: 'Metabolic Care · GLP-1',
        birthDate: '1992-01-01',
        gender: 'unknown',
      });

      twentySyncedCount++;
      details.push(`✓ Synced ${firstName} ${lastName} (${email}) → Twenty: ${person.id}, Medplum FHIR: ${fhirPatient.id}`);
    }

    // 2. Fetch all Patients in Rebuild Up
    const allPatients = await this.prisma.user.findMany({
      where: { role: 'PATIENT' },
      include: {
        profile: true,
      },
    });

    let rebuildSyncedCount = 0;
    for (const patient of allPatients) {
      const email = patient.email;
      const firstName = patient.profile?.firstName || 'Patient';
      const lastName = patient.profile?.lastName || '';
      const phone = patient.profile?.phone || undefined;

      // Ensure Twenty Person exists
      let twentyPersonId = await this.twentySync.twenty.getExternalId(patient.id, 'Person');
      if (!twentyPersonId) {
        const twentyPerson = await this.twentySync.twenty.createPerson({
          firstName,
          lastName,
          email,
          phone,
          cohort: patient.profile?.dietType || 'Metabolic Care',
          rebuildUpId: patient.id,
        });
        twentyPersonId = twentyPerson.id;
      }

      // Ensure Medplum FHIR Patient exists
      const fhirPatient = await this.medplum.syncPatient({
        rebuildPatientId: patient.id,
        email,
        firstName,
        lastName,
        phone,
        cohort: patient.profile?.dietType || 'Metabolic Care · GLP-1',
        birthDate: patient.profile?.dateOfBirth?.toISOString().split('T')[0] || '1992-01-01',
        gender: (patient.profile?.gender as any) || 'unknown',
      });

      // Sync Vitals to Medplum if present
      const vitals = await this.prisma.vital.findMany({
        where: { patientId: patient.id },
        take: 5,
        orderBy: { measuredAt: 'desc' },
      });

      if (fhirPatient.id && !fhirPatient.id.startsWith('local-') && vitals.length) {
        for (const v of vitals) {
          try {
            await this.medplum.logBiometricObservation(
              fhirPatient.id,
              'weight',
              Number(v.value),
              v.unit || 'kg',
            );
          } catch {
            // Ignore individual vital error
          }
        }
      }

      rebuildSyncedCount++;
    }

    // 3. Count total mappings recorded
    const mappingsRecorded = await this.prisma.externalIdMap.count({
      where: { syncStatus: 'SYNCED' },
    });

    details.push(`Sync complete. Total verified mappings: ${mappingsRecorded}`);
    this.logger.log(`✓ Full sync finished: ${mappingsRecorded} mappings active across Twenty + Medplum.`);

    return {
      twentyPersonsFound: twentyPeople.length,
      rebuildPatientsProcessed: allPatients.length,
      medplumPatientsSynced: twentySyncedCount,
      mappingsRecorded,
      details,
    };
  }

  /**
   * Health and sync statistics for all three integrated systems
   */
  async getSyncHealth() {
    const twentyHealth = await this.twentySync.twenty.healthCheck();
    const medplumHealth = await this.medplum.checkHealth();
    const mappingsCount = await this.prisma.externalIdMap.count();
    const syncedCount = await this.prisma.externalIdMap.count({
      where: { syncStatus: 'SYNCED' },
    });
    const errorCount = await this.prisma.externalIdMap.count({
      where: { syncStatus: 'ERROR' },
    });
    const queueStats = this.retryQueue.getQueueStats();

    return {
      status: twentyHealth && medplumHealth ? 'HEALTHY' : 'DEGRADED',
      systems: {
        rebuildUpCore: { status: 'ONLINE', database: 'PostgreSQL 16' },
        twentyCrm: { status: twentyHealth ? 'ONLINE' : 'OFFLINE', url: 'http://localhost:3030' },
        medplumEhr: { status: medplumHealth ? 'ONLINE' : 'OFFLINE', url: 'http://localhost:8103' },
      },
      stats: {
        totalMappings: mappingsCount,
        synced: syncedCount,
        errors: errorCount,
        pendingRetries: queueStats.inMemoryCount,
      },
      timestamp: new Date().toISOString(),
    };
  }
}
