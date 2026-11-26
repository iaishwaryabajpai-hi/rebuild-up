import {
  BadRequestException, Body, ConflictException, Controller, Get, NotFoundException, Param, ParseUUIDPipe,
  Post, Put, Req, Res, ServiceUnavailableException, StreamableFile, UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { OrderStatus, PaymentStatus, Prisma, RefundStatus, UserRole } from '@prisma/client';
import { IsBoolean, IsString, Length } from 'class-validator';
import { randomUUID } from 'node:crypto';
import type { Response } from 'express';
import { PrismaService } from '../../common/prisma/prisma.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { reportText } from './report-text';
import { CareIntegrations } from './care-integrations.service';

type Actor = { user: { id: string; role: UserRole } };
type ReportResult = { testName:string; unit:string; value:number; collectedAt:string; referenceMin?:number; referenceMax?:number };
type Upload = { originalname: string; buffer: Buffer };
const fileLimit = 5 * 1024 * 1024;
const documentMeta = { id: true, filename: true, mimeType: true, sizeBytes: true, createdAt: true, reviewedAt: true };
const refundMeta = { id: true, orderId: true, amount: true, status: true, processedAt: true, createdAt: true };
type GatewayRefund = { id: string; payment_id: string; amount: number; status: string };

class ReminderPreferences {
  @IsBoolean() email!: boolean;
  @IsBoolean() sms!: boolean;
}

class RefundReason {
  @IsString() @Length(1, 500) reason!: string;
}

@Controller('care-operations')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class CareOperationsController {
  constructor(private readonly prisma: PrismaService, private readonly integrations: CareIntegrations) {}

  private async requestAccess(id: string, actor: Actor) {
    const role = actor.user.role;
    const ownership = role === UserRole.PATIENT ? { patientId: actor.user.id }
      : role === UserRole.CLINICIAN ? { clinicianId: actor.user.id } : {};
    const request = await this.prisma.careRequest.findFirst({
      where: { id, ...ownership, submittedAt: { not: null } },
      select: { id: true, patientId: true, scheduledAt: true, dailyRoom: true, callJoinUrl: true },
    });
    if (!request) throw new NotFoundException('Care request not found.');
    return request;
  }

  private audit(actor: Actor, resourceId: string, action: string, resourceType = 'CARE_ATTACHMENT') {
    return this.prisma.auditEvent.create({
      data: { actorId: actor.user.id, actorRole: actor.user.role, resourceId, action, resourceType, source: 'API', requestId: randomUUID() },
    });
  }

  @Get(':id/documents')
  @Roles(UserRole.PATIENT, UserRole.CLINICIAN)
  async documents(@Req() actor: Actor, @Param('id', ParseUUIDPipe) id: string) {
    await this.requestAccess(id, actor);
    return this.prisma.careAttachment.findMany({ where: { requestId: id }, select: documentMeta, orderBy: { createdAt: 'desc' }, take: 30 });
  }

  @Post(':id/documents')
  @Roles(UserRole.PATIENT, UserRole.CLINICIAN)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: fileLimit, files: 1, fields: 0, parts: 2 } }))
  async upload(@Req() actor: Actor, @Param('id', ParseUUIDPipe) id: string, @UploadedFile() file?: Upload) {
    await this.requestAccess(id, actor);
    if (!file?.buffer.length) throw new BadRequestException('Choose a PDF, PNG, or JPEG.');
    const bytes = file.buffer;
    const mimeType = bytes.subarray(0, 5).equals(Buffer.from('%PDF-')) ? 'application/pdf'
      : bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? 'image/png'
      : bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ? 'image/jpeg' : null;
    if (!mimeType) throw new BadRequestException('Only PDF, PNG, and JPEG files are accepted.');
    if (await this.prisma.careAttachment.count({ where: { requestId: id } }) >= 30) {
      throw new ConflictException('The document limit for this consultation has been reached.');
    }
    if (!await this.integrations.scanDocument(bytes)) throw new BadRequestException('This file did not pass the safety scan.');
    const documentId = randomUUID();
    const sanitizedName = (file.originalname.split(/[\\/]/).pop() || 'document').replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 160);
    const filename = sanitizedName || 'document';
    const [document] = await this.prisma.$transaction([
      this.prisma.careAttachment.create({
        data: { id: documentId, requestId: id, filename, mimeType, sizeBytes: bytes.length, ...this.integrations.seal(bytes, documentId) },
        select: documentMeta,
      }),
      this.audit(actor, documentId, 'CREATE'),
    ]);
    return document;
  }

  @Get(':id/documents/:documentId')
  @Roles(UserRole.PATIENT, UserRole.CLINICIAN)
  async download(@Req() actor: Actor, @Param('id', ParseUUIDPipe) id: string, @Param('documentId', ParseUUIDPipe) documentId: string,
    @Res({ passthrough: true }) response: Response) {
    await this.requestAccess(id, actor);
    const file = await this.prisma.careAttachment.findFirst({ where: { id: documentId, requestId: id } });
    if (!file) throw new NotFoundException('Document not found.');
    const bytes = this.integrations.unseal(file);
    await this.audit(actor, file.id, 'DOWNLOAD');
    response.setHeader('Cache-Control', 'private, no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    const downloadName = encodeURIComponent(file.filename).replace(/['()*]/g, value => '%' + value.charCodeAt(0).toString(16));
    return new StreamableFile(bytes, { type: 'application/octet-stream', disposition: `attachment; filename*=UTF-8''${downloadName}` });
  }

  @Post(':id/documents/:documentId/extract')
  @Roles(UserRole.CLINICIAN)
  async extract(@Req() actor:Actor,@Param('id',ParseUUIDPipe) id:string,@Param('documentId',ParseUUIDPipe) documentId:string) {
    await this.requestAccess(id,actor);
    const file=await this.prisma.careAttachment.findFirst({where:{id:documentId,requestId:id}});
    if(!file) throw new NotFoundException('Report not found.');
    const text=await reportText(this.integrations.unseal(file),file.mimeType==='application/pdf');
    await this.audit(actor,file.id,'EXTRACT_REPORT_TEXT');
    return {text};
  }

  @Post(':id/documents/:documentId/results')
  @Roles(UserRole.CLINICIAN)
  async publishResult(@Req() actor:Actor,@Param('id',ParseUUIDPipe) id:string,@Param('documentId',ParseUUIDPipe) documentId:string,
    @Body() data: ReportResult | {results:ReportResult[]}) {
    const request = await this.requestAccess(id,actor);
    const rows = data && 'results' in data ? data.results : [data];
    if (!Array.isArray(rows) || !rows.length || rows.length > 100) throw new BadRequestException('Select between one and 100 results.');
    for (const row of rows) {
      if (!row || typeof row.testName !== 'string' || !row.testName.trim() || row.testName.length > 120 ||
        typeof row.unit !== 'string' || !row.unit.trim() || row.unit.length > 40 || !Number.isFinite(row.value) ||
        typeof row.collectedAt !== 'string' || !Number.isFinite(Date.parse(row.collectedAt)) || Date.parse(row.collectedAt) > Date.now() ||
        [row.referenceMin,row.referenceMax].some(bound => bound != null && !Number.isFinite(bound)) ||
        (row.referenceMin != null && row.referenceMax != null && row.referenceMin > row.referenceMax)) {
        throw new BadRequestException('Check each selected result, unit, reference interval and collection time.');
      }
    }
    return this.prisma.$transaction(async tx => {
      const file = await tx.careAttachment.updateMany({where:{id:documentId,requestId:id},data:{reviewedAt:new Date()}});
      if (!file.count) throw new NotFoundException('Report not found.');
      const ids:string[] = [];
      for (const row of rows) {
        const key = {patientId:request.patientId,documentId,collectedAt:new Date(row.collectedAt)};
        const testName = row.testName.trim();
        if (await tx.lab.findFirst({where:{...key,testName:{equals:testName,mode:'insensitive'}}})) {
          throw new ConflictException(testName + ' already exists for this collection. Review the selected results.');
        }
        const lab = await tx.lab.create({data:{...key,testName,value:row.value,unit:row.unit.trim(),
          referenceMin:row.referenceMin,referenceMax:row.referenceMax,source:'CLINICIAN_ENTERED'}});
        await tx.auditEvent.create({data:{actorId:actor.user.id,actorRole:actor.user.role,action:'PUBLISH_VERIFIED_LAB',
          resourceType:'LAB',resourceId:lab.id,source:'CLINICIAN',requestId:randomUUID()}});
        ids.push(lab.id);
      }
      return {id:ids[0],ids};
    },{isolationLevel:'Serializable'});
  }

  @Put(':id/documents/:documentId/review')
  @Roles(UserRole.CLINICIAN)
  async review(@Req() actor: Actor, @Param('id', ParseUUIDPipe) id: string, @Param('documentId', ParseUUIDPipe) documentId: string) {
    await this.requestAccess(id, actor);
    return this.prisma.$transaction(async tx => {
      const result = await tx.careAttachment.updateMany({ where: { id: documentId, requestId: id }, data: { reviewedAt: new Date() } });
      if (!result.count) throw new NotFoundException('Document not found.');
      await tx.auditEvent.create({
        data: { actorId: actor.user.id, actorRole: actor.user.role, resourceId: documentId, action: 'REVIEW', resourceType: 'CARE_ATTACHMENT', source: 'API', requestId: randomUUID() },
      });
      return tx.careAttachment.findUniqueOrThrow({ where: { id: documentId }, select: documentMeta });
    });
  }

  @Put(':id/reminders')
  @Roles(UserRole.PATIENT)
  async reminders(@Req() actor: Actor, @Param('id', ParseUUIDPipe) id: string, @Body() prefs: ReminderPreferences) {
    await this.requestAccess(id, actor);
    return this.prisma.careRequest.update({ where: { id }, data: { remindEmail: prefs.email, remindSms: prefs.sms },
      select: { remindEmail: true, remindSms: true } });
  }

  @Post(':id/video')
  @Roles(UserRole.PATIENT, UserRole.CLINICIAN)
  async join(@Req() actor: Actor, @Param('id', ParseUUIDPipe) id: string) {
    const request = await this.requestAccess(id, actor);
    if (!request.dailyRoom || !request.callJoinUrl || !request.scheduledAt) throw new NotFoundException('No automatic video appointment found.');
    return { url: await this.integrations.videoAccess(request.dailyRoom, request.callJoinUrl, request.scheduledAt, actor.user.id, actor.user.role === UserRole.CLINICIAN) };
  }

  @Get(':id/refunds')
  @Roles(UserRole.PATIENT, UserRole.MEDICAL_ADMIN)
  async refunds(@Req() actor: Actor, @Param('id', ParseUUIDPipe) id: string) {
    const request = await this.requestAccess(id, actor);
    return this.prisma.refund.findMany({
      where: { payment: { order: { patientId: request.patientId } } },
      select: { ...refundMeta, reason: true, payment: { select: { currency: true, order: { select: { orderNumber: true } } } } },
      orderBy: { createdAt: 'desc' }, take: 30,
    });
  }

  @Post(':id/orders/:orderId/refund')
  @Roles(UserRole.PATIENT,UserRole.CLINICIAN,UserRole.MEDICAL_ADMIN)
  async requestRefund(@Req() actor: Actor, @Param('id', ParseUUIDPipe) id: string, @Param('orderId', ParseUUIDPipe) orderId: string, @Body() dto: RefundReason) {
    const request = await this.requestAccess(id, actor);
    const reason = dto.reason.trim();
    if (!reason) throw new BadRequestException('Enter a refund reason.');
    try {
      return await this.prisma.$transaction(async tx => {
        const payment = await tx.payment.findFirst({
          where: { orderId, order: { patientId: request.patientId, ...(actor.user.role==='PATIENT'?{}:{careRequestId:id}) }, gateway: 'RAZORPAY', status: PaymentStatus.CAPTURED, razorpayPaymentId: { not: null } },
          orderBy: { capturedAt: 'desc' },
        });
        if (!payment) throw new NotFoundException('No captured payment was found for this order.');
        const existing = await tx.refund.findFirst({ where: { paymentId: payment.id } });
        if (existing) throw new ConflictException('A refund already exists for this payment.');
        return tx.refund.create({
          data: { orderId, paymentId: payment.id, amount: payment.amount, reason, initiatedBy: actor.user.id, status: RefundStatus.REQUESTED },
          select: refundMeta,
        });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') throw new ConflictException('Refund request changed. Refresh and try again.');
      throw error;
    }
  }

  @Get('orders/:orderId/subscriptions')
  @Roles(UserRole.MEDICAL_ADMIN)
  async orderSubscriptions(@Param('orderId',ParseUUIDPipe) orderId:string) {
    const order = await this.prisma.order.findUnique({where:{id:orderId},select:{patientId:true}});
    if (!order?.patientId) return [];
    return this.prisma.subscription.findMany({where:{patientId:order.patientId,cycles:{some:{orderId}}},
      select:{id:true,planName:true,status:true}});
  }

  @Post('orders/:orderId/subscriptions/:subscriptionId/cancel')
  @Roles(UserRole.MEDICAL_ADMIN)
  async cancelSubscription(@Req() actor:Actor,@Param('orderId',ParseUUIDPipe) orderId:string,
    @Param('subscriptionId',ParseUUIDPipe) subscriptionId:string,@Body() dto:RefundReason) {
    const reason = dto.reason.trim();
    if (!reason) throw new BadRequestException('Enter a cancellation reason.');
    const order = await this.prisma.order.findUnique({where:{id:orderId},select:{patientId:true}});
    const subscription = order?.patientId && await this.prisma.subscription.findFirst({
      where:{id:subscriptionId,patientId:order.patientId,cycles:{some:{orderId}}}});
    if (!subscription) throw new NotFoundException('Linked subscription not found.');
    if (subscription.status==='CANCELLED') return {status:subscription.status};
    if (subscription.status==='EXPIRED') throw new ConflictException('This subscription has expired.');
    const remoteId = subscription.razorpaySubscriptionId;
    if (remoteId) {
      const key = process.env.RAZORPAY_KEY_ID, secret = process.env.RAZORPAY_KEY_SECRET;
      if (!key || !secret || !/^sub_[a-zA-Z0-9]+$/.test(remoteId)) throw new ServiceUnavailableException('Check the billing provider configuration.');
      const endpoint = 'https://api.razorpay.com/v1/subscriptions/'+remoteId;
      const headers = {Authorization:'Basic '+Buffer.from(key+':'+secret).toString('base64'),'Content-Type':'application/json'};
      const readStatus = async (cancel:boolean) => {
        const response = await fetch(endpoint+(cancel?'/cancel':''),{method:cancel?'POST':'GET',headers,
          body:cancel?JSON.stringify({cancel_at_cycle_end:0}):undefined,signal:AbortSignal.timeout(12000)}).catch(()=>null);
        const body = response?.ok ? await response.json() as {id?:string;status?:string} : null;
        if (!body?.status || body.id!==remoteId) throw new ServiceUnavailableException('Billing confirmation unavailable. Retry to reconcile this subscription.');
        return body.status as string;
      };
      if (await readStatus(false)!=='cancelled' && await readStatus(true)!=='cancelled') {
        throw new ServiceUnavailableException('Billing cancellation is awaiting confirmation.');
      }
    }
    return this.prisma.$transaction(async tx=>{
      const changed = await tx.subscription.updateMany({where:{id:subscriptionId,status:{in:['ACTIVE','PAUSED']}},
        data:{status:'CANCELLED',cancelReason:reason,cancelledAt:new Date()}});
      if (changed.count) {
        await tx.subscriptionCycle.updateMany({where:{subscriptionId,status:{in:['SCHEDULED','AWAITING_APPROVAL']}},data:{status:'SKIPPED'}});
        await tx.auditEvent.create({data:{actorId:actor.user.id,actorRole:actor.user.role,resourceId:subscriptionId,
          resourceType:'SUBSCRIPTION',action:'CANCEL',source:'API',requestId:randomUUID()}});
      }
      return tx.subscription.findUniqueOrThrow({where:{id:subscriptionId},select:{status:true}});
    });
  }

  @Post(':id/refunds/:refundId/process')
  @Roles(UserRole.MEDICAL_ADMIN)
  async processRefund(@Req() actor: Actor, @Param('id', ParseUUIDPipe) id: string, @Param('refundId', ParseUUIDPipe) refundId: string) {
    const request = await this.requestAccess(id, actor);
    const refund = await this.prisma.refund.findFirst({
      where: { id: refundId, payment: { order: { patientId: request.patientId } } },
      include: { payment: true },
    });
    if (!refund || !refund.payment.razorpayPaymentId || !/^pay_[a-zA-Z0-9]+$/.test(refund.payment.razorpayPaymentId)) {
      throw new NotFoundException('Refund payment not found.');
    }
    if (refund.status === RefundStatus.PROCESSED || refund.status === RefundStatus.FAILED) return this.prisma.refund.findUniqueOrThrow({ where: { id: refundId }, select: refundMeta });
    const key = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!key || !secret || key.includes('CHANGE_ME') || secret === 'CHANGE_ME') throw new ServiceUnavailableException('Razorpay refunds are not configured.');
    const paymentId = refund.payment.razorpayPaymentId;
    const authorization = `Basic ${Buffer.from(`${key}:${secret}`).toString('base64')}`;
    const base = `https://api.razorpay.com/v1/payments/${paymentId}`;
    const receipt = `rbu-${refund.id.replaceAll('-', '')}`;
    const amount = Math.round(refund.amount * 100);

    let gateway: GatewayRefund | undefined;
    if (refund.razorpayRefundId && /^rfnd_[a-zA-Z0-9]+$/.test(refund.razorpayRefundId)) {
      const response = await fetch(`${base}/refunds/${refund.razorpayRefundId}`, {
        headers: { Authorization: authorization }, signal: AbortSignal.timeout(12000),
      }).catch(() => null);
      if (response?.ok) gateway = await response.json() as GatewayRefund;
    } else if (refund.status === RefundStatus.REQUESTED || refund.status === RefundStatus.PROCESSING) {
      const existing = await fetch(`${base}/refunds?count=100`, {
        headers: { Authorization: authorization }, signal: AbortSignal.timeout(12000),
      }).catch(() => null);
      if (!existing?.ok) throw new ServiceUnavailableException('Razorpay could not check the existing refunds.');
      const { items } = await existing.json() as { items?: (GatewayRefund & { receipt?: string })[] };
      gateway = items?.find(item => item.receipt === receipt);
      if (!gateway) {
        if (refund.status === RefundStatus.REQUESTED) {
          await this.prisma.$transaction(async tx => {
            const claimed = await tx.refund.updateMany({
              where: { id: refundId, status: RefundStatus.REQUESTED }, data: { status: RefundStatus.PROCESSING },
            });
            if (!claimed.count) throw new ConflictException('A refund was already submitted. Refresh its status.');
            await tx.auditEvent.create({
              data: { actorId: actor.user.id, actorRole: actor.user.role, resourceId: refundId, action: 'APPROVE', resourceType: 'REFUND', source: 'API', requestId: randomUUID() },
            });
          });
        }
        const response = await fetch(`${base}/refund`, {
          method: 'POST',
          headers: { Authorization: authorization, 'Content-Type': 'application/json', 'X-Refund-Idempotency': receipt },
          body: JSON.stringify({ amount, receipt, speed: 'normal' }), signal: AbortSignal.timeout(12000),
        }).catch(() => null);
        if (response?.ok) gateway = await response.json() as GatewayRefund;
      }
    }
    if (!gateway || !/^rfnd_[a-zA-Z0-9]+$/.test(gateway.id) || gateway.payment_id !== paymentId || gateway.amount !== amount) {
      throw new ServiceUnavailableException('Razorpay has not confirmed the refund. Check its status before taking further action.');
    }
    const status = gateway.status === 'processed' ? RefundStatus.PROCESSED
      : gateway.status === 'failed' ? RefundStatus.FAILED : RefundStatus.PROCESSING;
    return this.prisma.$transaction(async tx => {
      const transition = await tx.refund.updateMany({
        where: { id: refundId, status: { notIn: [RefundStatus.PROCESSED, RefundStatus.FAILED] } },
        data: { status, razorpayRefundId: gateway.id, ...(status === RefundStatus.PROCESSED ? { processedAt: new Date() } : {}) },
      });
      if (transition.count && status === RefundStatus.PROCESSED) {
        await tx.payment.update({ where: { id: refund.paymentId }, data: { status: PaymentStatus.REFUNDED } });
        const remaining = await tx.payment.count({ where: { orderId: refund.orderId, status: PaymentStatus.CAPTURED } });
        if (!remaining) {
          const order = await tx.order.findUniqueOrThrow({ where: { id: refund.orderId }, select: { status: true } });
          if (order.status !== OrderStatus.REFUNDED) {
            await tx.order.update({
              where: { id: refund.orderId },
              data: {
                status: OrderStatus.REFUNDED,
                events: { create: { fromStatus: order.status, toStatus: OrderStatus.REFUNDED, actorId: actor.user.id, actorRole: actor.user.role, notes: 'Refund confirmed by Razorpay.' } },
              },
            });
          }
        }
      }
      return tx.refund.findUniqueOrThrow({ where: { id: refundId }, select: refundMeta });
    });
  }
}
