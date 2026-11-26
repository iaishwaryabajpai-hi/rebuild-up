import { doctorPatientIds } from '../patient/doctor-patients';
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  Optional,
} from '@nestjs/common';
import { AlertSeverity, AlertStatus } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { SyncEngineService } from '../sync/sync-engine.service';

export interface CreateAlertDto {
  patientId: string;
  ruleId?: string;
  ruleVersionId?: string;
  severity: AlertSeverity;
  title: string;
  description: string;
  patientActionText?: string;
}

export interface QueryAlertsDto {
  doctorId?: string;
  patientId?: string;
  severity?: AlertSeverity;
  status?: AlertStatus;
  limit?: number;
  offset?: number;
}

@Injectable()
export class AlertService {
  private readonly logger = new Logger(AlertService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Optional() private readonly syncEngine?: SyncEngineService,
  ) {}

  async createAlert(dto: CreateAlertDto) {
    const alert = await this.prisma.alert.create({
      data: {
        patientId: dto.patientId,
        ruleId: dto.ruleId,
        ruleVersionId: dto.ruleVersionId,
        severity: dto.severity,
        title: dto.title,
        description: dto.description,
        patientActionText: dto.patientActionText,
        status: AlertStatus.OPEN,
        triggeredAt: new Date(),
      },
    });

    await this.audit.logEvent({
      action: 'ALERT_TRIGGERED',
      actorId: dto.patientId, // or system
      resourceType: 'ALERT',
      resourceId: alert.id,
      patientId: dto.patientId,
      metadata: {
        severity: dto.severity,
        title: dto.title,
        ruleId: dto.ruleId,
      },
    });

    if (this.syncEngine) {
      this.syncEngine
        .onAlertFired(alert.id, dto.patientId, dto.severity, dto.title)
        .catch((err) =>
          this.logger.error(`Alert sync failed: ${err.message}`),
        );
    }

    return alert;
  }

  async listAlerts(query: QueryAlertsDto) {
    const { patientId, severity, status, limit = 50, offset = 0 } = query;

    const where: any = {};
    if (patientId) where.patientId = patientId;
    if (query.doctorId) where.AND = [{patientId:{in:await doctorPatientIds(this.prisma,query.doctorId)}}];
    if (severity) where.severity = severity;
    if (status) where.status = status;

    const [total, alerts] = await Promise.all([
      this.prisma.alert.count({ where }),
      this.prisma.alert.findMany({
        where,
        take: limit,
        skip: offset,
        orderBy: [
          { status: 'asc' }, // OPEN first
          { triggeredAt: 'desc' },
        ],
        include: {
          rule: true,
          acknowledger: {
            select: {
              id: true,
              email: true,
              role: true,
            },
          },
        },
      }),
    ]);

    // Attach patient summary to each alert for clinician display
    const patientIds = [...new Set(alerts.map((a) => a.patientId))];
    const patients = await this.prisma.user.findMany({
      where: { id: { in: patientIds } },
      select: {
        id: true,
        email: true,
        profile: true,
      },
    });
    const patientMap = new Map(patients.map((p) => [p.id, p]));
    const enrichedAlerts = alerts.map((a) => ({
      ...a,
      patient: patientMap.get(a.patientId) || null,
    }));

    return { total, limit, offset, alerts: enrichedAlerts };
  }

  async getPatientAlerts(patientId: string) {
    return this.prisma.alert.findMany({
      where: {
        patientId,
        status: { in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED, AlertStatus.IN_REVIEW] },
      },
      orderBy: { triggeredAt: 'desc' },
    });
  }

  async snooze(id:string,actorId:string,role:string,hours:number) {
    if (![0,1,4].includes(hours)) throw new BadRequestException('Choose a supported snooze duration.');
    const patients=role==='CLINICIAN' ? await doctorPatientIds(this.prisma,actorId) : undefined;
    return this.prisma.$transaction(async tx=>{
      const changed=await tx.alert.updateMany({where:{id,patientId:{in:patients},status:'OPEN',severity:{not:'URGENT'}},data:{snoozedUntil:hours ? new Date(Date.now()+hours*3600000) : null}});
      if(!changed.count) throw new BadRequestException('This alert cannot be snoozed.');
      await tx.auditEvent.create({data:{actorId,actorRole:role,action:hours?'ALERT_SNOOZED':'ALERT_RESUMED',resourceType:'ALERT',resourceId:id,source:'CLINICIAN',requestId:id,reason:String(hours)+' hours'}});
      return {updated:true};
    });
  }

  async acknowledgeAlert(alertId: string, clinicianId: string, role?: string) {
    const alert = await this.prisma.alert.findUnique({
      where: { id: alertId },
    });
    if (!alert || (role === 'CLINICIAN' && !(await doctorPatientIds(this.prisma, clinicianId)).includes(alert.patientId))) {
      throw new NotFoundException('Alert not found');
    }

    const updated = await this.prisma.alert.update({
      where: { id: alertId, status: AlertStatus.OPEN },
      data: {
        status: AlertStatus.ACKNOWLEDGED,
        acknowledgedBy: clinicianId,
        acknowledgedAt: new Date(),
      },
    });

    await this.audit.logEvent({
      action: 'ALERT_ACKNOWLEDGED',
      actorId: clinicianId,
      resourceType: 'ALERT',
      resourceId: alertId,
      patientId: alert.patientId,
      metadata: { previousStatus: alert.status },
    });

    return updated;
  }

  async resolveAlert(alertId: string, clinicianId: string, resolutionNotes?: string, role?: string) {
    const alert = await this.prisma.alert.findUnique({
      where: { id: alertId },
    });
    if (!alert || (role === 'CLINICIAN' && !(await doctorPatientIds(this.prisma, clinicianId)).includes(alert.patientId))) {
      throw new NotFoundException('Alert not found');
    }

    const updated = await this.prisma.alert.update({
      where: { id: alertId, status: AlertStatus.ACKNOWLEDGED },
      data: {
        status: AlertStatus.RESOLVED,
        resolvedAt: new Date(),
      },
    });

    await this.audit.logEvent({
      action: 'ALERT_RESOLVED',
      actorId: clinicianId,
      resourceType: 'ALERT',
      resourceId: alertId,
      patientId: alert.patientId,
      metadata: { resolutionNotes },
    });

    return updated;
  }

  async escalateAlert(alertId: string, actorId: string, reason?: string, role?: string) {
    const alert = await this.prisma.alert.findUnique({ where: { id: alertId } });
    if (!alert || (role === 'CLINICIAN' && !(await doctorPatientIds(this.prisma, actorId)).includes(alert.patientId))) {
      throw new NotFoundException('Alert not found');
    }
    if (alert.status === AlertStatus.RESOLVED || alert.status === AlertStatus.DISMISSED) {
      throw new BadRequestException('Resolved or dismissed alerts cannot be escalated');
    }
    if (alert.severity === AlertSeverity.URGENT) {
      throw new BadRequestException('Alert is already escalated to Urgent');
    }
    const cleanReason = reason?.trim();
    if (!cleanReason) {
      throw new BadRequestException('Escalation reason is required');
    }

    const updated = await this.prisma.alert.update({
      where: { id: alertId },
      data: {
        severity: AlertSeverity.URGENT,
        status: alert.status === AlertStatus.OPEN ? AlertStatus.ACKNOWLEDGED : alert.status,
        acknowledgedBy: alert.acknowledgedBy || actorId,
        acknowledgedAt: alert.acknowledgedAt || new Date(),
        snoozedUntil: null,
      },
    });

    await this.audit.logEvent({
      action: 'ALERT_ESCALATED',
      actorId,
      resourceType: 'ALERT',
      resourceId: alertId,
      patientId: alert.patientId,
      metadata: {
        previousSeverity: alert.severity,
        newSeverity: AlertSeverity.URGENT,
        reason: cleanReason,
      },
    });

    return updated;
  }
}
