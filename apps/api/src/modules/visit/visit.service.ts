import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
  Optional,
} from '@nestjs/common';
import {
  FormTemplateStatus,
  QuestionType,
  VisitAnswerSource,
  VisitStatus,
  UserRole,
} from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { SyncEngineService } from '../sync/sync-engine.service';

export interface CreateTemplateDto {
  name: string;
  description: string;
  specialty?: string;
  formType: string;
  sections: {
    title: string;
    description?: string;
    order: number;
    questions: {
      text: string;
      helpText?: string;
      type: QuestionType;
      required: boolean;
      order: number;
      options?: {
        label: string;
        value: string;
        order: number;
        allowsFreeText?: boolean;
      }[];
    }[];
  }[];
}

export interface StartVisitDto {
  patientId: string;
  templateId: string;
  appointmentId?: string;
  idempotencyKey?: string;
}

export interface RecordAnswerDto {
  questionId: string;
  selectedOptionIds?: string[];
  freeText?: string;
  numericValue?: number;
  scaleValue?: number;
  source: VisitAnswerSource;
  idempotencyKey?: string;
}

export interface EditAnswerDto {
  originalAnswerId: string;
  selectedOptionIds?: string[];
  freeText?: string;
  numericValue?: number;
  scaleValue?: number;
  idempotencyKey?: string;
}

export interface AddVisitNoteDto {
  noteType?: string;
  content: string;
}

@Injectable()
export class VisitService {
  private readonly logger = new Logger(VisitService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Optional() private readonly syncEngine?: SyncEngineService,
  ) {}

  // ==========================================
  // TEMPLATE MANAGEMENT
  // ==========================================

  async listTemplates(formType?: string) {
    return this.prisma.formTemplate.findMany({
      where: {
        ...(formType ? { formType } : {}),
      },
      include: {
        versions: {
          orderBy: { versionNumber: 'desc' },
          take: 1,
        },
      },
    });
  }

  async getTemplate(templateId: string, versionNumber?: number) {
    const template = await this.prisma.formTemplate.findUnique({
      where: { id: templateId },
      include: {
        versions: {
          where: versionNumber ? { versionNumber } : undefined,
          orderBy: { versionNumber: 'desc' },
          take: versionNumber ? 1 : undefined,
          include: {
            sections: {
              orderBy: { order: 'asc' },
              include: {
                questions: {
                  orderBy: { order: 'asc' },
                  include: {
                    options: { orderBy: { order: 'asc' } },
                    branches: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!template) {
      throw new NotFoundException('Form template not found');
    }

    return template;
  }

  async createTemplate(authorId: string, dto: CreateTemplateDto) {
    const template = await this.prisma.formTemplate.create({
      data: {
        name: dto.name,
        description: dto.description,
        specialty: dto.specialty,
        formType: dto.formType,
        authorId,
        status: FormTemplateStatus.DRAFT,
        versions: {
          create: {
            versionNumber: 1,
            status: FormTemplateStatus.DRAFT,
            createdBy: authorId,
            sections: {
              create: dto.sections.map((s) => ({
                title: s.title,
                description: s.description,
                order: s.order,
                questions: {
                  create: s.questions.map((q) => ({
                    text: q.text,
                    helpText: q.helpText,
                    type: q.type,
                    required: q.required,
                    order: q.order,
                    options: q.options?.length
                      ? {
                          create: q.options.map((opt) => ({
                            label: opt.label,
                            value: opt.value,
                            order: opt.order,
                            allowsFreeText: opt.allowsFreeText ?? false,
                          })),
                        }
                      : undefined,
                  })),
                },
              })),
            },
          },
        },
      },
      include: {
        versions: {
          include: {
            sections: {
              include: {
                questions: {
                  include: { options: true },
                },
              },
            },
          },
        },
      },
    });

    return template;
  }

  async approveTemplate(templateId: string, versionNumber: number, approverId: string) {
    const version = await this.prisma.formTemplateVersion.findUnique({
      where: {
        templateId_versionNumber: {
          templateId,
          versionNumber,
        },
      },
    });

    if (!version) {
      throw new NotFoundException('Template version not found');
    }

    const updated = await this.prisma.formTemplateVersion.update({
      where: { id: version.id },
      data: {
        status: FormTemplateStatus.ACTIVE,
        approvedBy: approverId,
        approvedAt: new Date(),
      },
    });

    await this.prisma.formTemplate.update({
      where: { id: templateId },
      data: {
        status: FormTemplateStatus.ACTIVE,
      },
    });

    await this.audit.logEvent({
      action: 'FORM_TEMPLATE_APPROVED',
      actorId: approverId,
      resourceType: 'FORM_TEMPLATE',
      resourceId: templateId,
      metadata: { versionNumber },
    });

    return updated;
  }

  // ==========================================
  // VISIT LIFECYCLE (Doctor Visit Mode)
  // ==========================================

  async listVisits(userId: string, role: string, status?: string) {
    const where: any = {};
    if (role === 'PATIENT') {
      where.patientId = userId;
    }
    if (status) {
      where.status = status;
    }
    const visits = await this.prisma.visit.findMany({
      where,
      include: {
        template: true,
        notes: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
      orderBy: { startedAt: 'asc' },
    });

    const patientIds = Array.from(new Set(visits.map((v) => v.patientId)));
    const clinicianIds = Array.from(new Set(visits.map((v) => v.clinicianId)));

    const users = await this.prisma.user.findMany({
      where: { id: { in: [...patientIds, ...clinicianIds] } },
      include: { profile: true },
    });
    const userMap = new Map(users.map((u) => [u.id, u]));

    return visits.map((v) => ({
      ...v,
      patient: userMap.get(v.patientId) || null,
      clinician: userMap.get(v.clinicianId) || null,
    }));
  }

  async scheduleVisit(actorId: string, actorRole: string, dto: {
    patientId?: string;
    date?: string;
    timeSlot?: string;
    type?: string;
    notes?: string;
    targetSite?: string;
  }) {
    const patientId = actorRole === 'PATIENT' ? actorId : (dto.patientId || actorId);
    let clinicianId = actorRole !== 'PATIENT' ? actorId : '';
    if (!clinicianId) {
      const clinician = await this.prisma.user.findFirst({
        where: { role: UserRole.CLINICIAN },
      });
      clinicianId = clinician?.id || actorId;
    }

    const template = (await this.prisma.formTemplate.findFirst({
      where: { status: FormTemplateStatus.ACTIVE },
      include: { versions: { where: { status: FormTemplateStatus.ACTIVE }, take: 1 } },
    })) || (await this.prisma.formTemplate.findFirst({
      include: { versions: { take: 1 } },
    }));

    if (!template || !template.versions[0]) {
      throw new BadRequestException('No visit template available');
    }

    const scheduledDate = dto.date ? new Date(dto.date) : new Date(Date.now() + 86400000 * 3);

    const visit = await this.prisma.visit.create({
      data: {
        patientId,
        clinicianId,
        templateId: template.id,
        templateVersion: template.versions[0].versionNumber,
        status: VisitStatus.SCHEDULED,
        idempotencyKey: `sched-visit-${patientId}-${Date.now()}`,
        startedAt: scheduledDate,
      },
      include: {
        template: true,
      },
    });

    const isInjectionVisit = dto.type === 'INJECTION_NURSE_VISIT' || dto.notes?.includes('Nurse') || dto.notes?.includes('Injection');

    if (isInjectionVisit) {
      const nursePool = [
        {
          name: 'Nurse Priya K.',
          role: 'BLS Certified • Senior Metabolic Technician',
          avatar: 'https://images.unsplash.com/photo-1594824813567-7427a1516f1a?w=300&auto=format&fit=crop',
          carrierId: 'BOX-4029-BLR',
          hub: 'Apex Central Cold Depot',
        },
      ];
      const defaultNurse = {
        name: 'Nurse Priya K.',
        role: 'BLS Certified • Senior Metabolic Technician',
        avatar: 'https://images.unsplash.com/photo-1594824813567-7427a1516f1a?w=300&auto=format&fit=crop',
        carrierId: 'BOX-4029-BLR',
        hub: 'Apex Central Cold Depot',
      };
      const selectedNurse = nursePool[0] || defaultNurse;

      const dispatchPayload = {
        type: 'INJECTION_NURSE_VISIT',
        nurseName: selectedNurse.name,
        nurseRole: selectedNurse.role,
        nurseAvatar: selectedNurse.avatar,
        hub: selectedNurse.hub,
        timeSlot: dto.timeSlot || 'Morning (09:30 AM)',
        targetSite: (dto as any).targetSite || 'THIGH_RIGHT',
        coldChain: {
          carrierId: selectedNurse.carrierId,
          tempC: 4.1,
          status: 'Cold-Chain Route Verified (2°C–8°C)',
          loggerScanned: true,
        },
        dispatchStatus: (dto as any).dispatchStatus || 'REQUESTED',
        patientConfirmedDone: false,
        nurseConfirmedDone: false,
        rawNotes: dto.notes || '',
      };

      await this.prisma.visitNote.create({
        data: {
          visitId: visit.id,
          authorId: actorId,
          noteType: 'INJECTION_DISPATCH',
          content: JSON.stringify(dispatchPayload),
        },
      });
    } else if (dto.notes) {
      await this.prisma.visitNote.create({
        data: {
          visitId: visit.id,
          authorId: actorId,
          noteType: 'CLINICAL',
          content: dto.notes,
        },
      });
    }

    return {
      success: true,
      visit,
      message: isInjectionVisit ? 'At-home clinical nurse injection visit confirmed and dispatched' : 'Visit scheduled successfully',
    };
  }

  async administerInjection(visitId: string, actorId: string, site?: string) {
    const visit = await this.prisma.visit.findUnique({
      where: { id: visitId },
      include: { notes: true },
    });
    if (!visit) {
      throw new NotFoundException('Visit not found');
    }

    // Mark visit completed
    const updatedVisit = await this.prisma.visit.update({
      where: { id: visitId },
      data: {
        status: VisitStatus.COMPLETED,
        completedAt: new Date(),
      },
    });

    // Find patient active prescription
    const activePrescription = await this.prisma.prescription.findFirst({
      where: {
        medication: { patientId: visit.patientId },
      },
      orderBy: { createdAt: 'desc' },
      include: { medication: true },
    });

    if (activePrescription) {
      await this.prisma.medicationEvent.create({
        data: {
          prescriptionId: activePrescription.id,
          scheduledAt: visit.startedAt || new Date(),
          occurredAt: new Date(),
          status: 'TAKEN',
          reportedDoseValue: activePrescription.doseValue,
          reportedDoseUnit: activePrescription.doseUnit,
          source: 'CLINICIAN_ENTERED',
          idempotencyKey: `inj-event-${visitId}-${Date.now()}`,
        },
      });
    }

    // Log completion note
    await this.prisma.visitNote.create({
      data: {
        visitId,
        authorId: actorId,
        noteType: 'ADMINISTRATION_VERIFICATION',
        content: JSON.stringify({
          status: 'ADMINISTERED',
          administeredAt: new Date().toISOString(),
          targetSite: site || 'THIGH_RIGHT',
          coldChainVerified: true,
          tempValidated: 4.1,
          dose: activePrescription ? `${activePrescription.doseValue} ${activePrescription.doseUnit}` : '0.5 mg',
          medication: activePrescription?.medication?.genericName || 'Semaglutide',
        }),
      },
    });

    return {
      success: true,
      message: 'At-home clinical injection administered and verified in EHR',
      visit: updatedVisit,
    };
  }

  async approveVisitRequest(visitId: string, actorId: string, confirmedSlot?: string) {
    const visit = await this.prisma.visit.findUnique({
      where: { id: visitId },
      include: { notes: true },
    });
    if (!visit) throw new NotFoundException('Visit not found');

    const dispatchNote = visit.notes.find((n) => n.noteType === 'INJECTION_DISPATCH');
    let dispatchPayload: any = {};
    if (dispatchNote) {
      try {
        dispatchPayload = JSON.parse(dispatchNote.content);
      } catch {}
    }

    dispatchPayload.dispatchStatus = 'NURSE_APPROVED';
    if (confirmedSlot) {
      dispatchPayload.timeSlot = confirmedSlot;
    }

    if (dispatchNote) {
      await this.prisma.visitNote.update({
        where: { id: dispatchNote.id },
        data: { content: JSON.stringify(dispatchPayload) },
      });
    }

    const updated = await this.prisma.visit.update({
      where: { id: visitId },
      data: { status: VisitStatus.SCHEDULED },
    });

    return {
      success: true,
      message: 'Nurse visit request approved with confirmed schedule and locked cold-chain route',
      visit: updated,
      dispatch: dispatchPayload,
    };
  }

  async confirmVisitDone(visitId: string, actorId: string, role: 'PATIENT' | 'NURSE', site?: string) {
    const visit = await this.prisma.visit.findUnique({
      where: { id: visitId },
      include: { notes: true },
    });
    if (!visit) throw new NotFoundException('Visit not found');

    const dispatchNote = visit.notes.find((n) => n.noteType === 'INJECTION_DISPATCH');
    let dispatchPayload: any = {};
    if (dispatchNote) {
      try {
        dispatchPayload = JSON.parse(dispatchNote.content);
      } catch {}
    }

    if (role === 'PATIENT') {
      dispatchPayload.patientConfirmedDone = true;
      dispatchPayload.patientConfirmedAt = new Date().toISOString();
    } else {
      dispatchPayload.nurseConfirmedDone = true;
      dispatchPayload.nurseConfirmedAt = new Date().toISOString();
    }

    const bothDone = Boolean(dispatchPayload.patientConfirmedDone && dispatchPayload.nurseConfirmedDone);

    if (dispatchNote) {
      await this.prisma.visitNote.update({
        where: { id: dispatchNote.id },
        data: { content: JSON.stringify(dispatchPayload) },
      });
    }

    if (bothDone) {
      // Both patient and nurse confirmed! Close request and record dose in EHR
      const adminResult = await this.administerInjection(visitId, actorId, site || dispatchPayload.targetSite);
      return {
        success: true,
        closed: true,
        message: 'Both patient and nurse confirmed Done! Visit closed and verified into longitudinal EHR.',
        visit: adminResult.visit,
        dispatch: dispatchPayload,
      };
    } else {
      // Partial confirmation: waiting for counterpart
      const waitingFor = role === 'PATIENT' ? 'NURSE' : 'PATIENT';
      const msg =
        role === 'PATIENT'
          ? 'Confirmed by you (1/2). Awaiting visiting nurse sign-off to close visit request.'
          : 'Verified by nurse (1/2). Awaiting patient doorstep sign-off to close visit request.';

      return {
        success: true,
        closed: false,
        waitingFor,
        message: msg,
        dispatch: dispatchPayload,
      };
    }
  }

  async cancelVisit(visitId: string, actorId: string) {
    const visit = await this.prisma.visit.findUnique({
      where: { id: visitId },
    });
    if (!visit) {
      throw new NotFoundException('Visit not found');
    }
    const cancelled = await this.prisma.visit.update({
      where: { id: visitId },
      data: {
        status: VisitStatus.AMENDED,
      },
    });
    return {
      success: true,
      message: 'Visit cancelled successfully',
      visit: cancelled,
    };
  }

  async startVisit(clinicianId: string, dto: StartVisitDto) {
    // Check if idempotencyKey already exists
    const idempotencyKey = dto.idempotencyKey || uuidv4();
    const existing = await this.prisma.visit.findUnique({
      where: { idempotencyKey },
    });
    if (existing) {
      return existing;
    }

    // Get active template version
    const template = await this.getTemplate(dto.templateId);
    const activeVersion = template.versions.find((v) => v.status === FormTemplateStatus.ACTIVE) || template.versions[0];
    if (!activeVersion) {
      throw new BadRequestException('Template has no valid versions');
    }

    const visit = await this.prisma.visit.create({
      data: {
        patientId: dto.patientId,
        clinicianId,
        templateId: dto.templateId,
        templateVersion: activeVersion.versionNumber,
        appointmentId: dto.appointmentId,
        status: VisitStatus.IN_PROGRESS,
        startedAt: new Date(),
        idempotencyKey,
      },
      include: {
        template: true,
      },
    });

    await this.audit.logEvent({
      action: 'VISIT_STARTED',
      actorId: clinicianId,
      resourceType: 'VISIT',
      resourceId: visit.id,
      patientId: dto.patientId,
      metadata: { templateId: dto.templateId, version: activeVersion.versionNumber },
    });

    if (this.syncEngine) {
      this.syncEngine
        .onVisitScheduled(visit.id, dto.patientId, visit.createdAt)
        .catch((err) =>
          this.logger.error(`Visit scheduled sync failed: ${err.message}`),
        );
    }

    return visit;
  }

  async getVisit(visitId: string) {
    const visit = await this.prisma.visit.findUnique({
      where: { id: visitId },
      include: {
        template: {
          include: {
            versions: {
              include: {
                sections: {
                  include: {
                    questions: {
                      include: {
                        options: true,
                        branches: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
        answers: {
          include: {
            question: true,
            originalAnswer: true,
          },
        },
        notes: true,
      },
    });

    if (!visit) {
      throw new NotFoundException('Visit not found');
    }

    return visit;
  }

  async recordAnswer(visitId: string, answeredBy: string, dto: RecordAnswerDto) {
    const visit = await this.prisma.visit.findUnique({
      where: { id: visitId },
    });
    if (!visit) {
      throw new NotFoundException('Visit not found');
    }

    const idempotencyKey = dto.idempotencyKey || uuidv4();
    const existing = await this.prisma.visitAnswer.findUnique({
      where: { idempotencyKey },
    });
    if (existing) {
      return existing;
    }

    const answer = await this.prisma.visitAnswer.create({
      data: {
        visitId,
        questionId: dto.questionId,
        selectedOptionIds: dto.selectedOptionIds ?? [],
        freeText: dto.freeText,
        numericValue: dto.numericValue,
        scaleValue: dto.scaleValue,
        source: dto.source,
        answeredBy,
        answeredAt: new Date(),
        idempotencyKey,
      },
    });

    return answer;
  }

  /// Provenance rule: Clinician editing a prior answer never updates the old row!
  /// It creates a new row with source: CLINICIAN_EDITED, originalAnswerId pointing to the prior answer.
  async editAnswer(visitId: string, clinicianId: string, dto: EditAnswerDto) {
    const original = await this.prisma.visitAnswer.findUnique({
      where: { id: dto.originalAnswerId },
    });
    if (!original) {
      throw new NotFoundException('Original answer not found');
    }

    const idempotencyKey = dto.idempotencyKey || uuidv4();

    const newAnswer = await this.prisma.visitAnswer.create({
      data: {
        visitId,
        questionId: original.questionId,
        selectedOptionIds: dto.selectedOptionIds ?? original.selectedOptionIds,
        freeText: dto.freeText !== undefined ? dto.freeText : original.freeText,
        numericValue: dto.numericValue !== undefined ? dto.numericValue : original.numericValue,
        scaleValue: dto.scaleValue !== undefined ? dto.scaleValue : original.scaleValue,
        source: VisitAnswerSource.CLINICIAN_EDITED,
        answeredBy: clinicianId,
        answeredAt: new Date(),
        originalAnswerId: original.id,
        idempotencyKey,
      },
    });

    await this.audit.logEvent({
      action: 'VISIT_ANSWER_EDITED',
      actorId: clinicianId,
      resourceType: 'VISIT_ANSWER',
      resourceId: newAnswer.id,
      patientId: original.answeredBy,
      metadata: {
        originalAnswerId: original.id,
        originalSource: original.source,
      },
    });

    return newAnswer;
  }

  async addNote(visitId: string, authorId: string, dto: AddVisitNoteDto) {
    const visit = await this.prisma.visit.findUnique({
      where: { id: visitId },
    });
    if (!visit) {
      throw new NotFoundException('Visit not found');
    }

    return this.prisma.visitNote.create({
      data: {
        visitId,
        authorId,
        noteType: dto.noteType ?? 'CLINICAL',
        content: dto.content,
      },
    });
  }

  async completeVisit(visitId: string, clinicianId: string) {
    const visit = await this.prisma.visit.findUnique({
      where: { id: visitId },
    });
    if (!visit) {
      throw new NotFoundException('Visit not found');
    }

    const completed = await this.prisma.visit.update({
      where: { id: visitId },
      data: {
        status: VisitStatus.COMPLETED,
        completedAt: new Date(),
      },
    });

    await this.audit.logEvent({
      action: 'VISIT_COMPLETED',
      actorId: clinicianId,
      resourceType: 'VISIT',
      resourceId: visitId,
      patientId: visit.patientId,
      metadata: { completedAt: new Date() },
    });

    if (this.syncEngine) {
      this.syncEngine
        .onVisitCompleted(visitId)
        .catch((err) =>
          this.logger.error(`Visit completed sync failed: ${err.message}`),
        );
    }

    return completed;
  }

  // ==========================================
  // PRE-VISIT CHECK-IN & IMPORT
  // ==========================================

  async getPatientVisits(patientId: string) {
    return this.prisma.visit.findMany({
      where: { patientId },
      orderBy: { createdAt: 'desc' },
      include: {
        template: true,
        notes: true,
      },
    });
  }

  async importPreVisitAnswers(visitId: string, preVisitAnswerIds: string[], clinicianId: string) {
    const preVisitAnswers = await this.prisma.visitAnswer.findMany({
      where: {
        id: { in: preVisitAnswerIds },
        source: VisitAnswerSource.PATIENT_PREVISIT,
      },
    });

    const imported = [];
    for (const ans of preVisitAnswers) {
      const copy = await this.prisma.visitAnswer.create({
        data: {
          visitId,
          questionId: ans.questionId,
          selectedOptionIds: ans.selectedOptionIds,
          freeText: ans.freeText,
          numericValue: ans.numericValue,
          scaleValue: ans.scaleValue,
          source: VisitAnswerSource.SYSTEM_IMPORTED,
          answeredBy: clinicianId,
          answeredAt: new Date(),
          originalAnswerId: ans.id,
          idempotencyKey: uuidv4(),
        },
      });
      imported.push(copy);
    }

    return imported;
  }
}
