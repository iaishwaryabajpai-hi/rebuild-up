import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
  Optional,
} from '@nestjs/common';
import {
  MedicationEventStatus,
  MedicationStatus,
  RefillStatus,
  SourceType,
} from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { doctorPatientIds } from '../patient/doctor-patients';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { SyncEngineService } from '../sync/sync-engine.service';

export interface PrescribeMedicationDto {
  patientId: string;
  genericName: string;
  brandName?: string;
  formulation: string;
  route: string;
  strength: string;
  sigText: string;
  doseValue: number;
  doseUnit: string;
  frequency: string;
  startDate: string;
  endDate?: string;
  instructionsSource: string;
  reminderTimes?: string[];
  refillDueDate?: string;
}

export interface UpdatePrescriptionDto {
  changeReason?:string;
  expectedVersion?:number;
  sigText: string;
  doseValue: number;
  doseUnit: string;
  frequency: string;
  startDate: string;
  endDate?: string;
  instructionsSource: string;
}

export interface RecordAdherenceDto {
  scheduledAt: string;
  status: MedicationEventStatus;
  reportedDoseValue?: number;
  reportedDoseUnit?: string;
  occurredAt?: string;
  idempotencyKey?: string;
  source?: SourceType;
}

@Injectable()
export class MedicationService {
  private readonly logger = new Logger(MedicationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Optional() private readonly syncEngine?: SyncEngineService,
  ) {}

  async getPatientMedications(patientId: string, status?: MedicationStatus) {
    return this.prisma.medication.findMany({
      where: {
        patientId,
        ...(status ? { status } : {}),
      },
      include: {
        prescriptions: {
          orderBy: { version: 'desc' },
          take: 1,
        },
        reminders: true,
        refills: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getMedicationById(id: string) {
    const med = await this.prisma.medication.findUnique({
      where: { id },
      include: {
        prescriptions: {
          orderBy: { version: 'desc' },
        },
        reminders: true,
        refills: true,
      },
    });

    if (!med) {
      throw new NotFoundException('Medication not found');
    }

    return med;
  }

  /// Prescribe a new medication — creates Medication + Prescription v1 + Reminders + Refill record
  async prescribeMedication(prescriberId: string, dto: PrescribeMedicationDto, role?: string) {
    if (
      !dto ||
      !dto.patientId?.trim() ||
      !dto.genericName?.trim() ||
      !dto.formulation?.trim() ||
      !dto.route?.trim() ||
      !dto.strength?.trim() ||
      !dto.sigText?.trim() ||
      !dto.doseUnit?.trim() ||
      !dto.frequency?.trim() ||
      !Number.isFinite(dto.doseValue) ||
      dto.doseValue <= 0 ||
      !Number.isFinite(Date.parse(dto.startDate))
    ) {
      throw new BadRequestException('Review medication details, dose, units, frequency, instructions, and start date.');
    }

    if (role === 'CLINICIAN' && !(await doctorPatientIds(this.prisma, prescriberId)).includes(dto.patientId)) {
      throw new NotFoundException('Patient not found');
    }

    const medication = await this.prisma.medication.create({
      data: {
        patientId: dto.patientId,
        genericName: dto.genericName.trim(),
        brandName: dto.brandName?.trim() || undefined,
        formulation: dto.formulation.trim(),
        route: dto.route.trim(),
        strength: dto.strength.trim(),
        prescriberId,
        status: MedicationStatus.ACTIVE,
        prescriptions: {
          create: {
            version: 1,
            sigText: dto.sigText.trim(),
            doseValue: dto.doseValue,
            doseUnit: dto.doseUnit.trim(),
            frequency: dto.frequency.trim(),
            startDate: new Date(dto.startDate),
            endDate: dto.endDate ? new Date(dto.endDate) : null,
            instructionsSource: dto.instructionsSource?.trim() || 'CLINICIAN',
            prescribedBy: prescriberId,
          },
        },
        reminders: dto.reminderTimes?.length
          ? {
              create: dto.reminderTimes.map((time) => ({
                timeRule: time,
                channel: 'PUSH',
                enabled: true,
              })),
            }
          : undefined,
        refills: dto.refillDueDate
          ? {
              create: {
                dueDate: new Date(dto.refillDueDate),
                status: RefillStatus.PENDING,
              },
            }
          : undefined,
      },
      include: {
        prescriptions: true,
        reminders: true,
        refills: true,
      },
    });

    await this.audit.logEvent({
      action: 'MEDICATION_PRESCRIBED',
      actorId: prescriberId,
      resourceType: 'MEDICATION',
      resourceId: medication.id,
      patientId: dto.patientId,
      metadata: {
        genericName: dto.genericName,
        sigText: dto.sigText,
        version: 1,
      },
    });

    if (this.syncEngine) {
      this.syncEngine
        .onMedicationPrescribed(
          dto.patientId,
          dto.genericName,
          dto.doseValue,
          dto.doseValue,
        )
        .catch((err) =>
          this.logger.error(`Medication prescribed sync failed: ${err.message}`),
        );
    }

    return medication;
  }

  /// Immutability rule (Spec §14): Editing creates a NEW Prescription version.
  /// Patient event history is preserved and never altered.
  async updatePrescription(
    medicationId: string,
    prescriberId: string,
    dto: UpdatePrescriptionDto, role?:string,
  ) {
    const medication = await this.prisma.medication.findUnique({
      where: { id: medicationId },
      include: {
        prescriptions: {
          orderBy: { version: 'desc' },
          take: 1,
        },
      },
    });

    if (!medication) {
      throw new NotFoundException('Medication not found');
    }

    if (role==='CLINICIAN' && !(await doctorPatientIds(this.prisma,prescriberId)).includes(medication.patientId)) throw new NotFoundException('Medication not found');
    if (dto.expectedVersion != null && dto.expectedVersion !== (medication.prescriptions[0]?.version || 0)) throw new ConflictException('Prescription changed. Reopen the chart to review.');
    if (!Number.isFinite(dto.doseValue) || dto.doseValue <= 0 || !dto.doseUnit?.trim() || !dto.frequency?.trim() || !dto.sigText?.trim() || !Number.isFinite(Date.parse(dto.startDate))) throw new BadRequestException('Review dose, units, instructions, frequency and start date.');
    const latestPrescription = medication.prescriptions[0];
    const newVersion = (latestPrescription?.version ?? 0) + 1;

    const newPrescription = await this.prisma.prescription.create({
      data: {
        medicationId,
        version: newVersion,
        sigText: dto.sigText,
        doseValue: dto.doseValue,
        doseUnit: dto.doseUnit,
        frequency: dto.frequency,
        startDate: new Date(dto.startDate),
        endDate: dto.endDate ? new Date(dto.endDate) : null,
        instructionsSource: dto.instructionsSource,
        prescribedBy: prescriberId,
        changeReason: dto.changeReason?.trim() || 'Clinical titration/adjustment',
      },
    });

    await this.audit.logEvent({
      action: 'PRESCRIPTION_UPDATED',
      actorId: prescriberId,
      resourceType: 'PRESCRIPTION',
      resourceId: newPrescription.id,
      patientId: medication.patientId,
      metadata: {
        medicationId,
        previousVersion: latestPrescription?.version,
        newVersion,
      },
    });

    return newPrescription;
  }

  /// Change medication status (DISCONTINUED, ON_HOLD, etc.)
  async updateStatus(
    medicationId: string,
    actorId: string,
    status: MedicationStatus,
    reason?: string,
    role?: string,
  ) {
    const med = await this.prisma.medication.findUnique({
      where: { id: medicationId },
    });

    if (!med) {
      throw new NotFoundException('Medication not found');
    }

    if (role === 'CLINICIAN' && !(await doctorPatientIds(this.prisma, actorId)).includes(med.patientId)) {
      throw new NotFoundException('Medication not found');
    }

    if (!Object.values(MedicationStatus).includes(status)) {
      throw new BadRequestException('Invalid medication status.');
    }

    const updated = await this.prisma.medication.update({
      where: { id: medicationId },
      data: { status },
    });

    await this.audit.logEvent({
      action: `MEDICATION_STATUS_${status}`,
      actorId,
      resourceType: 'MEDICATION',
      resourceId: medicationId,
      patientId: med.patientId,
      metadata: { previousStatus: med.status, newStatus: status, reason },
    });

    return updated;
  }

  /// Patient records adherence event (TAKEN, MISSED, DELAYED)
  /// Uses idempotencyKey to prevent duplicate events on network retry
  async recordAdherence(
    medicationId: string,
    patientId: string,
    dto: RecordAdherenceDto,
  ) {
    const med = await this.prisma.medication.findUnique({
      where: { id: medicationId },
      include: {
        prescriptions: {
          orderBy: { version: 'desc' },
          take: 1,
        },
      },
    });

    if (!med || med.patientId !== patientId) {
      throw new NotFoundException('Medication not found for this patient');
    }

    const latestPrescription = med.prescriptions[0];
    if (!latestPrescription) {
      throw new BadRequestException('Medication has no valid prescription');
    }

    const idempotencyKey = dto.idempotencyKey || uuidv4();

    // Check idempotency if key is supplied
    const existing = await this.prisma.medicationEvent.findUnique({
      where: { idempotencyKey },
    });
    if (existing) {
      return existing; // idempotent return
    }

    const event = await this.prisma.medicationEvent.create({
      data: {
        prescriptionId: latestPrescription.id,
        scheduledAt: new Date(dto.scheduledAt),
        occurredAt: dto.status === MedicationEventStatus.TAKEN
          ? (dto.occurredAt ? new Date(dto.occurredAt) : new Date())
          : null,
        status: dto.status,
        reportedDoseValue: dto.reportedDoseValue ?? latestPrescription.doseValue,
        reportedDoseUnit: dto.reportedDoseUnit ?? latestPrescription.doseUnit,
        source: dto.source ?? SourceType.SELF_REPORTED,
        idempotencyKey,
      },
    });

    if (this.syncEngine) {
      if (dto.status === MedicationEventStatus.TAKEN) {
        this.syncEngine
          .onDoseConfirmed(
            med.patientId,
            med.genericName,
            Number(event.reportedDoseValue ?? latestPrescription.doseValue ?? 0),
          )
          .catch((err) =>
            this.logger.error(`Dose confirmed sync failed: ${err.message}`),
          );
      } else if (dto.status === MedicationEventStatus.MISSED) {
        this.syncEngine
          .onDoseMissed(med.patientId, med.genericName)
          .catch((err) =>
            this.logger.error(`Dose missed sync failed: ${err.message}`),
          );
      }
    }

    return event;
  }

  /// Adherence analytics for clinician or patient dashboard
  async getAdherenceSummary(patientId: string, days = 30) {
    const sinceDate = new Date();
    sinceDate.setDate(sinceDate.getDate() - days);

    // Get all medications belonging to patient
    const medications = await this.prisma.medication.findMany({
      where: { patientId },
      select: {
        prescriptions: {
          select: { id: true },
        },
      },
    });

    const prescriptionIds = medications.flatMap((m) => m.prescriptions.map((p) => p.id));

    const events = await this.prisma.medicationEvent.findMany({
      where: {
        prescriptionId: { in: prescriptionIds },
        scheduledAt: { gte: sinceDate },
      },
    });

    const totalScheduled = events.length;
    const takenCount = events.filter((e) => e.status === MedicationEventStatus.TAKEN).length;
    const missedCount = events.filter((e) => e.status === MedicationEventStatus.MISSED).length;

    const rate = totalScheduled > 0 ? (takenCount / totalScheduled) * 100 : 100;

    return {
      periodDays: days,
      totalScheduled,
      takenCount,
      missedCount,
      adherenceRatePercentage: Math.round(rate * 10) / 10,
    };
  }
}
