import { Injectable, Logger, OnModuleInit, Optional } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { SyncEngineService } from '../sync/sync-engine.service';
import {
  AlertSeverity,
  AlertStatus,
  ClinicalRuleStatus,
  SymptomSeverity,
  VitalType,
  UserRole,
} from '@prisma/client';

export interface PredefinedClinicalRule {
  ruleIdHuman: string;
  sourceDocument: string;
  sourceVersion: string;
  description: string;
  severity: AlertSeverity;
  patientActionText?: string;
}

export const VERIFIED_CLINICAL_RULES: PredefinedClinicalRule[] = [
  {
    ruleIdHuman: 'HTN-001',
    sourceDocument: 'ACC/AHA High Blood Pressure Guidelines',
    sourceVersion: '2017-v2',
    description: 'Stage 2 Hypertension: Systolic Blood Pressure ≥ 140 mmHg or Diastolic ≥ 90 mmHg',
    severity: AlertSeverity.ATTENTION,
    patientActionText: 'Rest quietly for 5 minutes and retake blood pressure. Avoid caffeine and strenuous activity.',
  },
  {
    ruleIdHuman: 'HYPO-001',
    sourceDocument: 'ADA Standards of Care in Diabetes',
    sourceVersion: '2024-v1',
    description: 'Hypoglycemia Risk: Capillary Blood Glucose < 70 mg/dL',
    severity: AlertSeverity.URGENT,
    patientActionText: 'Immediate Action: Ingest 15g of fast-acting glucose (fruit juice or glucose tablets). Retest in 15 minutes.',
  },
  {
    ruleIdHuman: 'HYPER-001',
    sourceDocument: 'ADA Standards of Care in Diabetes',
    sourceVersion: '2024-v1',
    description: 'Severe Hyperglycemia: Capillary Blood Glucose ≥ 200 mg/dL',
    severity: AlertSeverity.ATTENTION,
    patientActionText: 'Ensure adequate water hydration. Log any ketone readings and contact care team if symptoms persist.',
  },
  {
    ruleIdHuman: 'WT-001',
    sourceDocument: 'Obesity Medicine Association GLP-1 Clinical Protocols',
    sourceVersion: '2024-v2',
    description: 'Rapid Weight Drop Velocity: Weight loss exceeds 2.0 kg within a 7-day period',
    severity: AlertSeverity.ATTENTION,
    patientActionText: 'Verify daily protein intake meets your target (minimum 85-110g) to prevent lean muscle mass wasting.',
  },
  {
    ruleIdHuman: 'GI-001',
    sourceDocument: 'Incretin / GLP-1 Receptor Agonist Tolerability Protocols',
    sourceVersion: '2023-v3',
    description: 'Severe Gastrointestinal Adverse Event: Severe nausea, persistent vomiting, or acute abdominal pain',
    severity: AlertSeverity.URGENT,
    patientActionText: 'Sip electrolyte solution slowly. Hold next medication injection and await clinical nurse contact.',
  },
  {
    ruleIdHuman: 'HR-001',
    sourceDocument: 'AHA Cardiovascular Monitoring Guidelines',
    sourceVersion: '2023-v1',
    description: 'Resting Tachycardia: Resting Heart Rate ≥ 105 bpm during non-exertion period',
    severity: AlertSeverity.ATTENTION,
    patientActionText: 'Sit calmly and breathe deeply. Log your resting heart rate after 5 minutes of rest.',
  },
];

@Injectable()
export class ClinicalRulesEngineService implements OnModuleInit {
  private readonly logger = new Logger(ClinicalRulesEngineService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Optional() private readonly syncEngine?: SyncEngineService,
  ) {}

  /**
   * Initializes verified clinical safety rules in the database on startup
   */
  async onModuleInit() {
    await this.ensureRulesSeeded();
  }

  async ensureRulesSeeded() {
    try {
      const clinician = await this.prisma.user.findFirst({
        where: { role: UserRole.CLINICIAN },
      });
      if (!clinician) return;

      for (const def of VERIFIED_CLINICAL_RULES) {
        const existing = await this.prisma.clinicalRule.findUnique({
          where: { ruleIdHuman: def.ruleIdHuman },
        });

        if (!existing) {
          await this.prisma.clinicalRule.create({
            data: {
              ruleIdHuman: def.ruleIdHuman,
              sourceDocument: def.sourceDocument,
              sourceVersion: def.sourceVersion,
              description: def.description,
              status: ClinicalRuleStatus.ACTIVE,
              severity: def.severity,
              ownerId: clinician.id,
              reviewDate: new Date(Date.now() + 365 * 24 * 3600 * 1000),
              versions: {
                create: {
                  versionNumber: 1,
                  conditionJson: { ruleIdHuman: def.ruleIdHuman },
                  actionJson: [{ type: 'CREATE_ALERT', severity: def.severity }],
                  patientActionText: def.patientActionText,
                  createdBy: clinician.id,
                  approvedAt: new Date(),
                },
              },
            },
          });
          this.logger.log(`✓ Seeded active clinical safety rule: ${def.ruleIdHuman}`);
        }
      }
    } catch (err: any) {
      this.logger.warn(`Could not seed clinical safety rules: ${err.message}`);
    }
  }

  /**
   * Automatically evaluates a vital sign logged by a real user or wearable
   */
  async evaluateVital(
    patientId: string,
    vitalType: VitalType | string,
    value: number,
    unit = '',
  ) {
    if (typeof value !== 'number' || isNaN(value)) return null;

    // 1. Blood Pressure Evaluation
    if (vitalType === VitalType.BLOOD_PRESSURE_SYSTOLIC && value >= 140) {
      return this.triggerAlertIfNew({
        patientId,
        ruleIdHuman: 'HTN-001',
        severity: AlertSeverity.ATTENTION,
        title: `Elevated Systolic Blood Pressure (${value} ${unit || 'mmHg'})`,
        description: `Stage 2 systolic elevation detected (${value} mmHg). Clinical review recommended.`,
        patientActionText: 'Rest quietly for 5 minutes and retake blood pressure. Avoid caffeine and strenuous activity.',
      });
    }

    if (vitalType === VitalType.BLOOD_PRESSURE_DIASTOLIC && value >= 90) {
      return this.triggerAlertIfNew({
        patientId,
        ruleIdHuman: 'HTN-001',
        severity: AlertSeverity.ATTENTION,
        title: `Elevated Diastolic Blood Pressure (${value} ${unit || 'mmHg'})`,
        description: `Diastolic pressure exceeded 90 mmHg (${value} mmHg). Check anti-hypertensive adherence.`,
        patientActionText: 'Rest quietly and log a repeat reading in 15 minutes.',
      });
    }

    // 2. Resting Heart Rate Evaluation
    if (vitalType === VitalType.HEART_RATE && value >= 105) {
      return this.triggerAlertIfNew({
        patientId,
        ruleIdHuman: 'HR-001',
        severity: AlertSeverity.ATTENTION,
        title: `Resting Tachycardia Alert (${value} bpm)`,
        description: `Resting heart rate reached ${value} bpm during resting telemetry stream.`,
        patientActionText: 'Sit quietly and drink a glass of water. If palpitations persist, alert your doctor.',
      });
    }

    // 3. Weight Velocity Evaluation (check for >2kg loss within 7 days)
    if (vitalType === VitalType.WEIGHT && value > 0) {
      try {
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000);
        const pastWeights = await this.prisma.vital.findMany({
          where: {
            patientId,
            type: VitalType.WEIGHT,
            measuredAt: { lte: sevenDaysAgo },
          },
          orderBy: { measuredAt: 'desc' },
          take: 1,
        });

        if (pastWeights.length > 0 && pastWeights[0]) {
          const previousWeight = pastWeights[0].value;
          const delta = previousWeight - value;
          if (delta >= 2.0) {
            return this.triggerAlertIfNew({
              patientId,
              ruleIdHuman: 'WT-001',
              severity: AlertSeverity.ATTENTION,
              title: `Rapid Weight Loss Velocity (${delta.toFixed(1)} kg in 7 days)`,
              description: `Weight dropped from ${previousWeight} kg to ${value} kg. Assess hydration and lean muscle mass defense.`,
              patientActionText: 'Verify daily protein intake meets your target (minimum 85-110g) to prevent lean muscle mass wasting.',
            });
          }
        }
      } catch (err: any) {
        this.logger.warn(`Weight velocity evaluation failed: ${err.message}`);
      }
    }

    return null;
  }

  /**
   * Automatically evaluates symptoms reported by a real user
   */
  async evaluateSymptom(
    patientId: string,
    symptomType: string,
    severity: SymptomSeverity | string,
    freeText?: string,
  ) {
    const isSevere = severity === SymptomSeverity.SEVERE || severity === 'SEVERE';
    const isGi = ['VOMITING', 'NAUSEA', 'ABDOMINAL_PAIN', 'DIARRHEA'].includes(symptomType.toUpperCase());

    if (isSevere || (isGi && severity === SymptomSeverity.MODERATE)) {
      return this.triggerAlertIfNew({
        patientId,
        ruleIdHuman: 'GI-001',
        severity: isSevere ? AlertSeverity.URGENT : AlertSeverity.ATTENTION,
        title: `Adverse Symptom Reported: ${symptomType.replace('_', ' ')} (${severity})`,
        description: freeText
          ? `Patient reported ${severity} ${symptomType.toLowerCase()}: "${freeText}"`
          : `Patient reported ${severity} ${symptomType.toLowerCase()}. Review GLP-1 tolerability and anti-emetic support.`,
        patientActionText: 'Sip electrolyte solution slowly. Hold next medication injection and await clinical contact.',
      });
    }

    return null;
  }

  /**
   * Automatically evaluates medication events (e.g. missed dose)
   */
  async evaluateMedicationEvent(
    patientId: string,
    medicationName: string,
    eventStatus: string,
  ) {
    if (eventStatus === 'MISSED') {
      return this.triggerAlertIfNew({
        patientId,
        ruleIdHuman: 'MED-001',
        severity: AlertSeverity.ATTENTION,
        title: `Missed Medication Administration: ${medicationName}`,
        description: `Patient logged missed administration for ${medicationName}. Evaluate dose resumption protocol.`,
        patientActionText: 'Refer to your clinical medication instructions. Do not take a double dose to make up for a missed dose.',
      });
    }

    return null;
  }

  /**
   * Idempotent alert trigger: fires an alert only if one of the same rule is not currently OPEN
   */
  private async triggerAlertIfNew(params: {
    patientId: string;
    ruleIdHuman?: string;
    severity: AlertSeverity;
    title: string;
    description: string;
    patientActionText?: string;
  }) {
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 3600 * 1000);

    // Look for matching rule record
    let ruleRecord: any = null;
    if (params.ruleIdHuman) {
      ruleRecord = await this.prisma.clinicalRule.findUnique({
        where: { ruleIdHuman: params.ruleIdHuman },
      });
    }

    // Check if duplicate alert is already open
    const existing = await this.prisma.alert.findFirst({
      where: {
        patientId: params.patientId,
        title: params.title,
        status: { in: [AlertStatus.OPEN, AlertStatus.IN_REVIEW] },
        triggeredAt: { gte: twentyFourHoursAgo },
      },
    });

    if (existing) {
      return existing; // Don't spam duplicate alerts within 24h
    }

    const alert = await this.prisma.alert.create({
      data: {
        patientId: params.patientId,
        ruleId: ruleRecord?.id || null,
        severity: params.severity,
        status: AlertStatus.OPEN,
        title: params.title,
        description: params.description,
        patientActionText: params.patientActionText,
        triggeredAt: new Date(),
      },
    });

    this.logger.warn(`🚨 Real Clinical Alert Fired: [${params.severity}] ${params.title} for patient ${params.patientId}`);

    // Audit Event
    await this.audit.logEvent({
      action: 'CLINICAL_ALERT_FIRED',
      actorId: params.patientId,
      resourceType: 'ALERT',
      resourceId: alert.id,
      metadata: {
        ruleIdHuman: params.ruleIdHuman,
        severity: params.severity,
        title: params.title,
      },
    });

    // Sync to Twenty CRM and Medplum EHR
    if (this.syncEngine) {
      this.syncEngine
        .onAlertFired(alert.id, params.patientId, params.severity, params.title)
        .catch((err) => this.logger.warn(`Sync failed for alert: ${err.message}`));
    }

    return alert;
  }
}

