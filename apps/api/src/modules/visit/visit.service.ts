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
  Prisma,
  QuestionType,
  VisitAnswerSource,
  VisitStatus,
  VitalType,
  UserRole,
} from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { SyncEngineService } from '../sync/sync-engine.service';

import { doctorPatientIds } from '../patient/doctor-patients';

const patientMaterialTypes = ['MESSAGE', 'HANDOUT'];
const privateTemplateTypes = [...patientMaterialTypes, 'ORDER_SET'];
const orderSetCategories = ['Labs', 'Care tasks', 'Movement', 'Medications'];

const visitUnits: Record<VitalType,string> = {
  WEIGHT:'kg', HEIGHT:'cm', WAIST_CIRCUMFERENCE:'cm', HEART_RATE:'bpm',
  BLOOD_PRESSURE_SYSTOLIC:'mmHg', BLOOD_PRESSURE_DIASTOLIC:'mmHg', STEPS:'steps',
};
const directives = ['Program','Diet plan','Workout plan','Monitoring','Follow-up'];
const targetUnits: Record<string,string> = {'Daily calories (kcal)':'kcal','Daily protein (g)':'g','Daily steps':'steps'};
const careKeys = ['Eligibility', ...directives, ...Object.keys(targetUnits)];
const draftKeys = ['Brief','Symptoms and tolerance','Measurements','Notes','Subjective','Objective','Assessment','Plan','Instructions','Patient summary', ...careKeys, ...Object.keys(visitUnits)];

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

  async listTemplates(formType?: string, actorId?: string) {
    return this.prisma.formTemplate.findMany({
      where: {
        ...(formType ? { formType } : {}),
        OR: [{ formType: { notIn: privateTemplateTypes } }, ...(actorId ? [{ authorId: actorId }] : [])],
      },
      include: {
        versions: {
          orderBy: { versionNumber: 'desc' },
          take: 1,
        },
      },
    });
  }

  async getTemplate(templateId: string, versionNumber?: number, actorId?: string) {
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

    if (!template || privateTemplateTypes.includes(template.formType) && template.authorId !== actorId) {
      throw new NotFoundException('Form template not found');
    }

    return template;
  }

  async createTemplate(authorId: string, dto: CreateTemplateDto) {
    if (patientMaterialTypes.includes(dto?.formType)) {
      const text = dto.sections?.[0]?.questions?.[0]?.text;
      if (typeof dto.name !== 'string' || !dto.name.trim() || dto.name.length > 120 ||
          typeof dto.description !== 'string' || dto.description.length > 1000 ||
          dto.sections?.length !== 1 || dto.sections[0]?.questions?.length !== 1 ||
          typeof text !== 'string' || !text.trim() || text.length > (dto.formType === 'HANDOUT' ? 8000 : 2000)) {
        throw new BadRequestException('Enter a title and content within the stated limits.');
      }
    }
    if (dto?.formType === 'ORDER_SET') {
      const sections = dto.sections;
      if (typeof dto.name !== 'string' || !dto.name.trim() || dto.name.length > 120 ||
          typeof dto.description !== 'string' || dto.description.length > 1000 ||
          !Array.isArray(sections) || !sections.length || sections.length > orderSetCategories.length ||
          new Set(sections.map(section => section?.title)).size !== sections.length ||
          sections.some(section => {
            const question = section?.questions?.[0];
            return !orderSetCategories.includes(section?.title) || section.questions?.length !== 1 ||
              question?.type !== QuestionType.FREE_TEXT || typeof question.text !== 'string' ||
              !question.text.trim() || question.text.length > 1500;
          })) {
        throw new BadRequestException('Enter a title and at least one order-set category.');
      }
    }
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

  async approveTemplate(templateId: string, versionNumber: number, approverId: string, role: string) {
    if (role === 'CLINICIAN' && !await this.prisma.formTemplate.findFirst({ where: { id: templateId, authorId: approverId } })) {
      throw new NotFoundException('Template unavailable for publication.');
    }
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

    const [updated] = await this.prisma.$transaction([this.prisma.formTemplateVersion.update({
      where: { id: version.id },
      data: {
        status: FormTemplateStatus.ACTIVE,
        approvedBy: approverId,
        approvedAt: new Date(),
      },
    }), this.prisma.formTemplate.update({
      where: { id: templateId },
      data: {
        status: FormTemplateStatus.ACTIVE,
      },
    })]);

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

  private async visitScope(userId: string, role: string): Promise<Prisma.VisitWhereInput> {
    if (role === 'SUPER_ADMIN') return {};
    if (role === 'PATIENT') return { patientId: userId };
    if (role === 'CLINICIAN' || role === 'DOCTOR') return { clinicianId: userId };
    if (role === 'NURSE') {
      const tasks = await this.prisma.nursingTask.findMany({
        where: { assigneeId: userId, sourceType: 'HOME_VISIT', status: { in: ['ASSIGNED', 'ACCEPTED'] } },
        select: { sourceId: true },
      });
      return { id: { in: tasks.map(task => task.sourceId) } };
    }
    if (['MEDICAL_ADMIN', 'ORG_ADMIN', 'COACH', 'COORDINATOR'].includes(role)) {
      const members = await this.prisma.organizationMember.findMany({
        where: { isActive: true, organization: { members: { some: { userId, isActive: true } } } },
        select: { userId: true },
      });
      return { patientId: { in: members.map(member => member.userId) } };
    }
    return { id: { in: [] } };
  }

  async listVisits(userId: string, role: string, status?: string) {
    const where = await this.visitScope(userId, role);
    if (status) {
      if (!Object.values(VisitStatus).includes(status as VisitStatus)) throw new BadRequestException('Unknown visit status.');
      where.status = status as VisitStatus;
    }
    const visits = await this.prisma.visit.findMany({
      where,
      include: {
        template: true,
        ...(role === 'CLINICIAN' ? { draft: { select: { revision: true } } } : {}),
        notes: {
          orderBy: { createdAt: 'desc' },

        },
      },
      orderBy: { startedAt: 'asc' },
    });

    const patientIds = Array.from(new Set(visits.map((v) => v.patientId)));
    const clinicianIds = Array.from(new Set(visits.map((v) => v.clinicianId)));

    const appointmentIds = visits.flatMap(v=>v.appointmentId ? [v.appointmentId] : []);
    const [users,appointments] = await Promise.all([
      this.prisma.user.findMany({where:{id:{in:[...patientIds,...clinicianIds]}},select:{id:true,email:true,profile:true}}),
      this.prisma.appointment.findMany({where:{id:{in:appointmentIds}},select:{id:true,patientId:true,scheduledAt:true,mode:true,videoRoomId:true}}),
    ]);
    const userMap = new Map(users.map(u=>[u.id,u]));
    const appointmentMap = new Map(appointments.map(a=>[a.id,a]));

    return visits.map((v) => {
      const matched = v.appointmentId ? appointmentMap.get(v.appointmentId) : undefined;
      const appointment = matched?.patientId === v.patientId ? matched : undefined;
      return {
      ...v,
      scheduledAt:appointment?.scheduledAt || v.startedAt,
      visitType:v.notes.some(note=>note.noteType==='INJECTION_DISPATCH') ? 'Home injection visit' : appointment?.mode || v.template.name,
      meetingLink:appointment?.videoRoomId?.startsWith('https://') ? appointment.videoRoomId : null,
      patient: userMap.get(v.patientId) || null,
      clinician: userMap.get(v.clinicianId) || null,
    };
    });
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
    if (actorRole === 'CLINICIAN' && !(await doctorPatientIds(this.prisma, actorId)).includes(patientId)) {
      throw new NotFoundException('Assigned patient unavailable.');
    }
    let clinicianId = actorRole !== 'PATIENT' ? actorId : '';
    if (!clinicianId) {
      const request=await this.prisma.careRequest.findUnique({where:{patientId},select:{clinicianId:true}});
      const plan=request?null:await this.prisma.carePlan.findFirst({where:{patientId,creator:{role:'CLINICIAN',isActive:true}},orderBy:{updatedAt:'desc'},select:{createdBy:true}});
      const assigned=request?.clinicianId || plan?.createdBy;
      if(!assigned)throw new BadRequestException('Your care team must assign a doctor before scheduling a home visit.');
      clinicianId=assigned;
    }

    const template = (await this.prisma.formTemplate.findFirst({
      where: { status: FormTemplateStatus.ACTIVE, formType: 'VISIT' },
      include: { versions: { where: { status: FormTemplateStatus.ACTIVE }, take: 1 } },
    })) || (await this.prisma.formTemplate.findFirst({
      where: { formType: 'VISIT' },
      include: { versions: { take: 1 } },
    }));

    if (!template || !template.versions[0]) {
      throw new BadRequestException('No visit template available');
    }

    const templateVersion=template.versions[0].versionNumber;
    const scheduledDate = dto.date ? new Date(dto.date) : new Date(Date.now() + 86400000 * 3);

    return this.prisma.$transaction(async tx=>{
    const visit = await tx.visit.create({
      data: {
        patientId,
        clinicianId,
        templateId: template.id,
        templateVersion,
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
      const dispatchPayload = {
        type:'INJECTION_NURSE_VISIT',timeSlot:dto.timeSlot || null,targetSite:dto.targetSite || null,
        dispatchStatus:'REQUESTED',
        patientConfirmedDone: false,
        nurseConfirmedDone: false,
        rawNotes: dto.notes || '',
      };

      await tx.visitNote.create({
        data: {
          visitId: visit.id,
          authorId: actorId,
          noteType: 'INJECTION_DISPATCH',
          content: JSON.stringify(dispatchPayload),
        },
      });
    } else if (dto.notes) {
      await tx.visitNote.create({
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
      message: isInjectionVisit ? 'Home visit request recorded' : 'Visit scheduled successfully',
    };
    });
  }

  async approveDispatch(id:string, clinicianId:string) {
    return this.prisma.$transaction(async tx => {
      const visit = await tx.visit.findFirst({where:{id,clinicianId,status:{in:['SCHEDULED','IN_PROGRESS']}},include:{notes:true}});
      if (!visit || !visit.notes.some(note=>note.noteType === 'INJECTION_DISPATCH')) throw new NotFoundException('Active dispatch unavailable.');
      if (!visit.notes.some(note=>note.noteType === 'DISPATCH_APPROVED')) {
        await tx.visitNote.create({data:{visitId:id,authorId:clinicianId,noteType:'DISPATCH_APPROVED',content:'Dispatch approved by assigned clinician.'}});
      }
      return {approved:true};
    },{isolationLevel:'Serializable'});
  }

  async confirmVisitDone(id:string,actorId:string,role:'PATIENT'|'NURSE') {
    return this.prisma.$transaction(async tx=>{
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${id}))`;
      const visit=await tx.visit.findFirst({where:{id,...(role==='PATIENT'?{patientId:actorId}:{})},include:{notes:true}});
      if(!visit || !['SCHEDULED','IN_PROGRESS','COMPLETED'].includes(visit.status))throw new NotFoundException('Visit unavailable.');
      const note=visit.notes.find(n=>n.noteType==='INJECTION_DISPATCH');
      if(!note || !visit.notes.some(n=>n.noteType==='DISPATCH_APPROVED'))throw new BadRequestException('Approved home visit required.');
      const task=await tx.nursingTask.findFirst({where:{sourceType:'HOME_VISIT',sourceId:id,patientId:visit.patientId,status:{in:['ACCEPTED','COMPLETED']},...(role==='NURSE'?{assigneeId:actorId}:{})}});
      if(!task)throw new NotFoundException('Accepted nurse assignment required.');
      if(role==='NURSE' && !await tx.nurse.findFirst({where:{userId:actorId,isActive:true,isVerified:true}}))throw new NotFoundException('Verified nurse required.');
      const dispatch=JSON.parse(note.content);
      const field=role==='PATIENT'?'patientConfirmedDone':'nurseConfirmedDone';
      if(!dispatch[field]){
        dispatch[field]=true;
        dispatch[role==='PATIENT'?'patientConfirmedAt':'nurseConfirmedAt']=new Date().toISOString();
        await tx.visitNote.update({where:{id:note.id},data:{content:JSON.stringify(dispatch)}});
        await tx.visitNote.create({data:{visitId:id,authorId:actorId,noteType:'HOME_VISIT_SIGNOFF',content:role+' confirmed visit completion.'}});
      }
      const closed=!!dispatch.patientConfirmedDone && !!dispatch.nurseConfirmedDone;
      if(closed && visit.status!=='COMPLETED')await tx.visit.update({where:{id},data:{status:'COMPLETED',completedAt:new Date()}});
      return {closed,message:closed?'Both parties confirmed visit completion.':'Your visit confirmation has been recorded.'};
    });
  }

  async cancelVisit(visitId: string, actorId: string) {
    const visit = await this.prisma.visit.findFirst({
      where: { id: visitId,OR:[{patientId:actorId},{clinicianId:actorId}],status:'SCHEDULED' },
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
    if (!dto?.patientId || !dto.templateId || !(await doctorPatientIds(this.prisma, clinicianId)).includes(dto.patientId)) {
      throw new NotFoundException('Assigned patient or consultation template unavailable.');
    }
    const idempotencyKey = dto.idempotencyKey || uuidv4();
    const sameRequest = (visit: { clinicianId: string; patientId: string; templateId: string; appointmentId: string | null }) =>
      visit.clinicianId === clinicianId && visit.patientId === dto.patientId &&
      visit.templateId === dto.templateId && visit.appointmentId === (dto.appointmentId ?? null);
    const existing = await this.prisma.visit.findUnique({ where: { idempotencyKey } });
    if (existing) {
      if (!sameRequest(existing)) throw new ConflictException('This request has already been used.');
      return existing;
    }
    if (dto.appointmentId && !await this.prisma.appointment.findFirst({
      where: { id: dto.appointmentId, patientId: dto.patientId, doctor: { userId: clinicianId } },
    })) throw new NotFoundException('Appointment unavailable.');
    const template = await this.getTemplate(dto.templateId);
    const activeVersion = template.versions.find(v => v.status === FormTemplateStatus.ACTIVE);
    if (template.status !== FormTemplateStatus.ACTIVE || !activeVersion) {
      throw new BadRequestException('Choose a published consultation template.');
    }

    const prompts = activeVersion.sections.flatMap(section => [
      section.title, ...section.questions.map(question => question.text),
    ]).filter(Boolean).join('\n');
    const result = await this.prisma.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${idempotencyKey}))`;
      const previous = await tx.visit.findUnique({where:{idempotencyKey}});
      if (previous) {
        if (!sameRequest(previous)) throw new ConflictException('This request has already been used.');
        return { visit:previous, created:false };
      }
      const visit = await tx.visit.create({ data: {
        patientId:dto.patientId, clinicianId, templateId:dto.templateId,
        templateVersion:activeVersion.versionNumber, appointmentId:dto.appointmentId,
        status:VisitStatus.IN_PROGRESS, startedAt:new Date(), idempotencyKey,
        ...(prompts && prompts.length <= 8000 ? {draft:{create:{fields:{Brief:prompts}}}} : {}),
      }, include:{template:true} });
      await tx.auditEvent.create({data:{actorId:clinicianId,actorRole:'CLINICIAN',action:'VISIT_STARTED',
        resourceType:'VISIT',resourceId:visit.id,source:'CLINICIAN',requestId:uuidv4()}});
      return {visit, created:true};
    });
    const visit = result.visit;
    if (!result.created) return visit;
    if (this.syncEngine) {
      this.syncEngine
        .onVisitScheduled(visit.id, dto.patientId, visit.createdAt)
        .catch((err) =>
          this.logger.error(`Visit scheduled sync failed: ${err.message}`),
        );
    }

    return visit;
  }

  async getVisit(visitId: string, userId: string, role: string) {
    const visit = await this.prisma.visit.findFirst({
      where: { AND: [{ id: visitId }, await this.visitScope(userId, role)] },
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

  async recordAnswer(visitId: string, answeredBy: string, dto: RecordAnswerDto, role: string) {
    const visit = await this.prisma.visit.findFirst({
      where: { AND: [{ id: visitId, status: {in: [VisitStatus.SCHEDULED, VisitStatus.IN_PROGRESS]} }, await this.visitScope(answeredBy, role)] },
    });
    if (!visit) {
      throw new NotFoundException('Visit not found');
    }

    const sources: VisitAnswerSource[] = role === 'PATIENT' ? ['PATIENT_PREVISIT', 'PATIENT_IN_VISIT'] : ['CLINICIAN_OBSERVED', 'PATIENT_IN_VISIT'];
    if (!sources.includes(dto.source)) throw new BadRequestException('Invalid answer source.');
    const idempotencyKey = dto.idempotencyKey || uuidv4();
    const existing = await this.prisma.visitAnswer.findUnique({
      where: { idempotencyKey },
    });
    if (existing) {
      if (existing.visitId !== visitId || existing.answeredBy !== answeredBy || existing.questionId !== dto.questionId) {
        throw new ConflictException('This answer request has already been used.');
      }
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
      where: { id: dto.originalAnswerId, visitId, visit: { clinicianId, status: {in: [VisitStatus.SCHEDULED, VisitStatus.IN_PROGRESS]} } },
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

  async addNote(visitId: string, authorId: string, dto: AddVisitNoteDto, role: string) {
    if (dto.noteType && !['CLINICAL','SOAP','PROGRESS'].includes(dto.noteType)) throw new BadRequestException('Choose a clinical note type.');
    const visit = await this.prisma.visit.findFirst({
      where: { AND: [{ id: visitId, status: {in: [VisitStatus.SCHEDULED, VisitStatus.IN_PROGRESS]} }, await this.visitScope(authorId, role)] },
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

  async readDraft(id: string, clinicianId: string) {
    const visit = await this.prisma.visit.findFirst({
      where: { id, clinicianId, notes: { none: { noteType: 'INJECTION_DISPATCH' } }, status: { in: [VisitStatus.SCHEDULED, VisitStatus.IN_PROGRESS] } }, select: { draft: true },
    });
    if (!visit) throw new NotFoundException('Active visit unavailable.');
    return visit.draft || { revision: 0, fields: {} };
  }

  async saveDraft(id: string, clinicianId: string, body: {revision: number; fields: Record<string,string>}) {
    if (!Number.isInteger(body?.revision) || !body.fields || Array.isArray(body.fields) || typeof body.fields !== 'object' ||
        Object.entries(body.fields).some(([key, value]) => !draftKeys.includes(key) || typeof value !== 'string' || value.length > 8000)) {
      throw new BadRequestException('Invalid draft.');
    }
    return this.prisma.$transaction(async tx => {
      const visit = await tx.visit.updateMany({ where: { id, clinicianId, notes: { none: { noteType: 'INJECTION_DISPATCH' } }, status: { in: [VisitStatus.SCHEDULED, VisitStatus.IN_PROGRESS] } }, data: { updatedAt: new Date() } });
      if (!visit.count) throw new NotFoundException('Active visit unavailable.');
      const current = await tx.visitDraft.findUnique({ where: { visitId: id } });
      if ((current?.revision || 0) !== body.revision) throw new ConflictException('Another session saved this draft. Reopen it to review the latest version.');
      return tx.visitDraft.upsert({ where: { visitId: id }, create: { visitId: id, fields: body.fields }, update: { fields: body.fields, revision: { increment: 1 } } });
    });
  }

  async sign(id: string, clinicianId: string, body: {revision?: number; patientId: string; notes: string; summary: string; care?: Record<string,string>; vitals?: Record<string,number>}) {
    if (typeof body?.patientId !== 'string' || typeof body.notes !== 'string' || body.notes.length > 81000 ||
        typeof body.summary !== 'string' || !body.summary.trim() || body.summary.length > 8000) {
      throw new BadRequestException('Review the notes and patient summary.');
    }
    const care = body.care ?? {};
    const vitals = body.vitals ?? {};
    if (typeof care !== 'object' || Array.isArray(care) || Object.entries(care).some(([key,value]) =>
        !careKeys.includes(key) || typeof value !== 'string' || value.length > 8000) ||
        (care.Eligibility && !['Eligible','Ineligible','Deferred'].includes(care.Eligibility)) ||
        (care.Eligibility === 'Eligible' ? !['Core','Premium','Max'].includes(care.Program || '') : !!care.Program)) {
      throw new BadRequestException('Review eligibility and program selection.');
    }
    if (typeof vitals !== 'object' || Array.isArray(vitals) || Object.entries(vitals).some(([key,value]) =>
        !Object.prototype.hasOwnProperty.call(visitUnits,key) || !Number.isFinite(value) || (key === 'STEPS' ? value < 0 || !Number.isInteger(value) : value <= 0))) {
      throw new BadRequestException('Review measurement values before signing.');
    }
    return this.prisma.$transaction(async tx => {
      const updated = await tx.visit.updateMany({
        where: { id, clinicianId, patientId: body.patientId, notes: { none: { noteType: 'INJECTION_DISPATCH' } }, status: { in: [VisitStatus.SCHEDULED, VisitStatus.IN_PROGRESS] } },
        data: { status: VisitStatus.COMPLETED, completedAt: new Date() },
      });
      if (!updated.count) throw new ConflictException('Visit unavailable or already signed.');
      const storedDraft = await tx.visitDraft.findUnique({ where: { visitId: id }, select: { revision: true } });
      if ((storedDraft?.revision ?? 0) !== (body.revision ?? 0)) {
        throw new ConflictException('The saved draft changed. Review the latest version before signing.');
      }
      for (const [key,value] of Object.entries(vitals)) {
        const type = key as VitalType;
        await tx.vital.create({ data: { patientId: body.patientId, type, unit: visitUnits[type], value, source: 'CLINICIAN_ENTERED', measuredAt: new Date() } });
      }
      const updates = directives.filter(key => care[key]?.trim());
      const targets = Object.keys(targetUnits).filter(key => care[key]?.trim());
      if (targets.some(key => !Number.isSafeInteger(Number(care[key])) || Number(care[key]) <= 0)) {
        throw new BadRequestException('Daily targets must be positive whole numbers.');
      }
      if (updates.length || targets.length) {
        const current = await tx.carePlan.findFirst({
          where: { patientId: body.patientId, status:'ACTIVE' },
          include: { versions: { orderBy: {versionNumber:'desc'}, include: { goals:true, tasks:true, instructions:true, constraints:true } } },
        });
        const plan = current || await tx.carePlan.create({ data: { patientId: body.patientId, createdBy: clinicianId, status:'ACTIVE' } });
        const previous = current?.versions.find(v => v.status === 'ACTIVE');
        if (previous) await tx.carePlanVersion.update({where:{id:previous.id},data:{status:'SUPERSEDED'}});
        await tx.carePlanVersion.create({ data: {
          carePlanId:plan.id, createdBy:clinicianId, status:'ACTIVE',
          versionNumber:(current?.versions[0]?.versionNumber || 0) + 1, nextVisitAt:previous?.nextVisitAt,
          goals:{create:[
            ...(previous?.goals || []).filter(goal => !targets.includes(goal.metric)).map(({id,carePlanVersionId,...goal}) => goal),
            ...targets.map(metric => ({metric,targetValue:Number(care[metric]),targetUnit:targetUnits[metric]!,frequency:'DAILY',source:'CLINICIAN_ENTERED' as const})),
          ]},
          tasks:{create:previous?.tasks.map(({id,carePlanVersionId,...task}) => task) || []},
          instructions:{create:previous?.instructions.map(({id,carePlanVersionId,...instruction}) => instruction) || []},
          constraints:{create:[
            ...(previous?.constraints || []).filter(c => c.source !== 'Visit prescription' || !updates.includes(c.type))
              .map(({type,source,description}) => ({type,source,description})),
            ...updates.map(key => ({type:key,source:'Visit prescription',description:(care[key] || '').trim()})),
          ]},
        }});
        if (care.Eligibility === 'Eligible') {
          const consent = await tx.consent.findUnique({where:{userId_purpose:{userId:body.patientId,purpose:'CARE'}}});
          if (!consent?.granted) throw new BadRequestException('Care consent is required before program assignment.');
          await tx.userProfile.update({where:{userId:body.patientId},data:{onboardingStage:'ACTIVE'}});
        }
      }
      await tx.visitDraft.deleteMany({ where: { visitId: id } });
      const signer = await tx.userProfile.findUnique({where:{userId:clinicianId},select:{consultationSignature:true}});
      const notes = signer?.consultationSignature ? body.notes + '\n\n' + signer.consultationSignature : body.notes;
      await tx.visitNote.create({ data: { visitId: id, authorId: clinicianId, noteType: 'SIGNED_CONSULTATION', content: notes } });
      const existing = await tx.messageThread.findFirst({ where: { patientId: body.patientId, subject: 'DOCTOR' } });
      const thread = existing || await tx.messageThread.create({ data: { patientId: body.patientId, subject: 'DOCTOR' } });
      await tx.message.create({ data: { threadId: thread.id, senderId: clinicianId, senderRole: 'DOCTOR', content: body.summary } });
      await tx.auditEvent.create({ data: { actorId: clinicianId, actorRole: 'CLINICIAN', action: 'VISIT_SIGNED', resourceType: 'VISIT', resourceId: id, source: 'CLINICIAN', requestId: uuidv4() } });
      return { id, status: 'COMPLETED' };
    }, { isolationLevel: 'Serializable' });
  }

  async completeVisit(visitId: string, clinicianId: string) {
    const completed = await this.prisma.visit.update({
      where: { id: visitId, clinicianId, status: { in: [VisitStatus.SCHEDULED, VisitStatus.IN_PROGRESS] },
        notes: { none: { noteType: 'INJECTION_DISPATCH' } } },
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
      patientId: completed.patientId,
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

  async getPatientVisits(patientId: string, userId: string, role: string) {
    return this.prisma.visit.findMany({
      where: { AND: [{ patientId }, await this.visitScope(userId, role)] },
      orderBy: { createdAt: 'desc' },
      include: {
        template: true,
        notes: true,
      },
    });
  }

  async importPreVisitAnswers(visitId: string, preVisitAnswerIds: string[], clinicianId: string) {
    const visit = await this.prisma.visit.findFirst({ where: { id: visitId, clinicianId, status: { in: [VisitStatus.SCHEDULED, VisitStatus.IN_PROGRESS] } } });
    if (!visit) throw new NotFoundException('Active visit unavailable.');
    const preVisitAnswers = await this.prisma.visitAnswer.findMany({
      where: {
        id: { in: preVisitAnswerIds },
        visit: { patientId: visit.patientId },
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
