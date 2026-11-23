import { Injectable, Logger } from '@nestjs/common';
import { TwentyService, PIPELINE_STAGES, PipelineStage } from './twenty.service';
import { PrismaService } from '../../common/prisma/prisma.service';

/**
 * TwentySyncService handles event-driven synchronization FROM Rebuild Up
 * TO Twenty CRM. Each method corresponds to a domain event.
 */
@Injectable()
export class TwentySyncService {
  private readonly logger = new Logger(TwentySyncService.name);

  constructor(
    public readonly twenty: TwentyService,
    private readonly prisma: PrismaService,
  ) {}

  // ── Patient Lifecycle ──────────────────────────────────────────────────

  /**
   * Fired when a new patient registers in Rebuild Up.
   * Creates a Person in Twenty CRM and a "Lead" stage Opportunity.
   */
  async onPatientCreated(userId: string) {
    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },
      include: { user: { select: { email: true } } },
    });

    if (!profile) {
      this.logger.warn(`No profile found for user ${userId} — skipping Twenty sync`);
      return;
    }

    // 1. Create Person
    const person = await this.twenty.createPerson({
      firstName: profile.firstName || 'Patient',
      lastName: profile.lastName || '',
      email: profile.user.email,
      phone: profile.phone || undefined,
      cohort: profile.dietType || 'Metabolic Care',
      onboardingStage: profile.onboardingStage || 'IDENTITY',
      dietType: profile.dietType || undefined,
      activityLevel: profile.activityLevel || undefined,
      rebuildUpId: userId,
    });

    // 2. Create initial "Lead" Opportunity
    if (person.id && !person.id.startsWith('offline-')) {
      await this.twenty.createOpportunity({
        personId: person.id,
        name: `${profile.firstName || 'Patient'} ${profile.lastName || ''} — Care Journey`,
        stage: PIPELINE_STAGES.LEAD,
      });
    }

    this.logger.log(`✓ Synced new patient ${userId} → Twenty Person ${person.id}`);
  }

  /**
   * Fired when patient profile is updated.
   */
  async onPatientProfileUpdated(userId: string) {
    const twentyPersonId = await this.twenty.getExternalId(userId, 'Person');
    if (!twentyPersonId) return;

    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },
      include: { user: { select: { email: true } } },
    });

    if (!profile) return;

    await this.twenty.updatePerson(twentyPersonId, {
      firstName: profile.firstName || undefined,
      lastName: profile.lastName || undefined,
      email: profile.user.email,
      phone: profile.phone || undefined,
    });
  }

  // ── Care Plan Lifecycle ────────────────────────────────────────────────

  /**
   * Fired when a CarePlan is activated.
   * Moves the patient's Opportunity to "Onboarded" stage.
   */
  async onCarePlanActivated(carePlanId: string, patientId: string) {
    const oppId = await this.twenty.getExternalId(patientId, 'Opportunity');
    if (!oppId) {
      // Create opportunity if it doesn't exist
      const personId = await this.twenty.getExternalId(patientId, 'Person');
      if (personId) {
        await this.twenty.createOpportunity({
          personId,
          name: 'Care Journey (Active)',
          stage: PIPELINE_STAGES.ONBOARDED,
        });
      }
      return;
    }

    await this.twenty.updatePipelineStage(oppId, 'ONBOARDED');
    this.logger.log(`✓ CarePlan ${carePlanId} activated → Opportunity ${oppId} → ONBOARDED`);
  }

  /**
   * Fired when a medication is prescribed (titration starts).
   * Moves to "Titrating" stage.
   */
  async onMedicationPrescribed(patientId: string, medicationName: string, doseMg: number) {
    const oppId = await this.twenty.getExternalId(patientId, 'Opportunity');
    if (oppId) {
      await this.twenty.updatePipelineStage(oppId, 'TITRATING');
    }

    // Log activity
    const personId = await this.twenty.getExternalId(patientId, 'Person');
    if (personId) {
      await this.twenty.logActivity({
        personId,
        type: 'NOTE',
        title: `Medication Prescribed: ${medicationName}`,
        body: `${medicationName} ${doseMg}mg/week initiated. Titration protocol active.`,
      });
    }
  }

  // ── Medication Events ──────────────────────────────────────────────────

  /**
   * Fired when a dose is confirmed taken.
   */
  async onDoseConfirmed(patientId: string, medicationName: string, doseMg: number) {
    const personId = await this.twenty.getExternalId(patientId, 'Person');
    if (!personId) return;

    await this.twenty.logActivity({
      personId,
      type: 'NOTE',
      title: `✅ Dose Confirmed: ${medicationName} ${doseMg}mg`,
      body: `Patient confirmed ${medicationName} ${doseMg}mg dose taken at ${new Date().toLocaleString()}.`,
    });
  }

  /**
   * Fired when a dose is missed.
   * Creates an urgent follow-up task for the care coordinator.
   */
  async onDoseMissed(patientId: string, medicationName: string) {
    const personId = await this.twenty.getExternalId(patientId, 'Person');

    // Log the miss
    if (personId) {
      await this.twenty.logActivity({
        personId,
        type: 'NOTE',
        title: `⚠️ Dose Missed: ${medicationName}`,
        body: `Patient missed scheduled ${medicationName} dose. Follow-up required.`,
      });
    }

    // Create urgent follow-up task
    const profile = await this.prisma.userProfile.findFirst({
      where: { userId: patientId },
    });

    await this.twenty.createFollowUpTask({
      title: `MISSED DOSE: ${profile?.firstName || 'Patient'} — ${medicationName}`,
      dueAt: new Date(Date.now() + 4 * 3600 * 1000), // Due in 4 hours
      priority: 'HIGH',
      personId: personId || undefined,
      description: `Patient missed their scheduled ${medicationName} dose. Call to reschedule and assess adherence barriers.`,
    });
  }

  // ── Visit Lifecycle ────────────────────────────────────────────────────

  /**
   * Fired when a nurse visit is scheduled.
   */
  async onVisitScheduled(visitId: string, patientId: string, scheduledAt: Date) {
    const profile = await this.prisma.userProfile.findFirst({
      where: { userId: patientId },
    });

    const task = await this.twenty.createFollowUpTask({
      title: `🏥 Nurse Visit: ${profile?.firstName || 'Patient'} ${profile?.lastName || ''}`,
      dueAt: scheduledAt,
      priority: 'MEDIUM',
      description: `At-home nurse injection visit. Verify cold-chain pen, confirm dose, administer injection.`,
    });

    // Map visit to task
    await this.twenty.recordMapping(visitId, 'VISIT', task.id, 'Task');
  }

  /**
   * Fired when a visit is completed.
   */
  async onVisitCompleted(visitId: string) {
    const taskId = await this.twenty.getExternalId(visitId, 'Task');
    if (taskId) {
      await this.twenty.completeTask(taskId);
    }
  }

  // ── Alerts ─────────────────────────────────────────────────────────────

  /**
   * Fired when a clinical alert is triggered.
   */
  async onAlertFired(alertId: string, patientId: string, severity: string, message: string) {
    const profile = await this.prisma.userProfile.findFirst({
      where: { userId: patientId },
    });

    const priority = severity === 'URGENT' ? 'URGENT' as const
      : severity === 'CLINICAL_REVIEW' ? 'HIGH' as const
      : 'MEDIUM' as const;

    const task = await this.twenty.createFollowUpTask({
      title: `🚨 [${severity}] Alert: ${profile?.firstName || 'Patient'} — ${message}`,
      dueAt: severity === 'URGENT'
        ? new Date(Date.now() + 1 * 3600 * 1000) // 1 hour for urgent
        : new Date(Date.now() + 24 * 3600 * 1000), // 24 hours for others
      priority,
      description: message,
    });

    await this.twenty.recordMapping(alertId, 'ALERT', task.id, 'Task');

    // Also log as activity on the person
    const personId = await this.twenty.getExternalId(patientId, 'Person');
    if (personId) {
      await this.twenty.logActivity({
        personId,
        type: 'NOTE',
        title: `🚨 Clinical Alert: ${severity}`,
        body: message,
      });
    }
  }

  // ── Symptoms ───────────────────────────────────────────────────────────

  /**
   * Fired when a patient reports a severe symptom.
   */
  async onSymptomReported(
    patientId: string,
    symptomType: string,
    severity: string,
    freeText?: string,
  ) {
    if (severity !== 'SEVERE' && severity !== 'MODERATE') return;

    const personId = await this.twenty.getExternalId(patientId, 'Person');
    if (personId) {
      await this.twenty.logActivity({
        personId,
        type: 'NOTE',
        title: `⚠️ Symptom: ${symptomType} (${severity})`,
        body: freeText || `Patient reported ${severity.toLowerCase()} ${symptomType}.`,
      });
    }

    if (severity === 'SEVERE') {
      const profile = await this.prisma.userProfile.findFirst({
        where: { userId: patientId },
      });

      await this.twenty.createFollowUpTask({
        title: `SEVERE SYMPTOM: ${profile?.firstName || 'Patient'} — ${symptomType}`,
        dueAt: new Date(Date.now() + 2 * 3600 * 1000),
        priority: 'URGENT',
        description: `Patient reported severe ${symptomType}. ${freeText || 'Immediate clinical follow-up required.'}`,
      });
    }
  }
}
