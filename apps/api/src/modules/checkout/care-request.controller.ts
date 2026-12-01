import { requireDoctorHours } from '../auth/doctor-hours';
import { eligibleCover } from '../auth/doctor-cover';
import { BadRequestException, Body, ConflictException, Controller, Get, NotFoundException, Param, ParseUUIDPipe, Post, Put, Query, Req, ServiceUnavailableException, UseGuards } from '@nestjs/common';
import { createHmac, randomUUID } from 'node:crypto';
import { CareIntegrations } from './care-integrations.service';
import { CheckoutService } from './checkout.service';
import { AuthGuard } from '@nestjs/passport';
import { CareChatChannel, OrderStatus, PaymentStatus, Prisma, UserRole } from '@prisma/client';
import { ArrayMaxSize, ArrayUnique, Equals, IsArray, IsIn, IsISO8601, IsNumber, IsOptional, IsString, IsUUID, Length, Matches, Max, Min } from 'class-validator';
import { PrismaService } from '../../common/prisma/prisma.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

type SignedInRequest = { user: { id: string; role: UserRole } };
const catalog: Record<string, { name: string; amount: number }> = {
  core: { name: 'Core', amount: 11499 },
  premium: { name: 'Premium', amount: 15999 },
  max: { name: 'Max', amount: 52999 },
};

class BasicDetails {
  @IsString() @Length(1, 100) firstName!: string;
  @IsString() @Length(1, 100) lastName!: string;
  @IsNumber() @Min(18) @Max(120) age!: number;
  @IsNumber() @Min(80) @Max(250) heightCm!: number;
  @IsNumber() @Min(25) @Max(500) weightKg!: number;
  @IsString() @Length(7, 25) phone!: string;
  @IsString() @Matches(/^\d{6}$/) pincode!: string;
  @IsString() @Length(1, 100) city!: string;
  @IsIn(['Mostly seated', 'Lightly active', 'Moderately active', 'Very active', 'Prefer not to say']) activity!: string;
  @IsString() @Length(1, 100) priority!: string;
  @IsOptional() @IsNumber() @Min(25) @Max(500) targetWeightKg?: number;
  @IsOptional() @IsString() @Length(0, 500) previousAttempts?: string;
}

class ClinicalDetails {
  @IsIn(Object.keys(catalog)) plan!: string;
  @IsString() @Length(1, 1500) goals!: string;
  @IsString() @Length(0, 1500) conditions!: string;
  @IsString() @Length(0, 1500) medications!: string;
  @IsString() @Length(0, 1500) allergies!: string;
  @IsString() @Length(0, 1500) otherDetails!: string;
  @IsOptional() @IsString() @Length(0, 200) availability?: string;
  @IsOptional() @IsString() @Length(0, 500) relevantTests?: string;
  @Equals(true) shareWithCareTeam!: true;
}

class ConsultationTime {
  @IsISO8601({ strict: true }) scheduledAt!: string;
}

const preparationItems = ['medications', 'measurements', 'questions'] as const;

class PreparationDetails {
  @IsArray()
  @ArrayMaxSize(preparationItems.length)
  @ArrayUnique()
  @IsIn(preparationItems, { each: true })
  completed!: string[];
}

class ScheduledConsultation extends ConsultationTime {
  @IsOptional()
  @IsIn(['phone', 'video'])
  method?: 'phone' | 'video';

  @IsOptional()
  @IsString()
  @Length(1, 2048)
  joinUrl?: string;
}

class AssignDoctor {
  @IsUUID() clinicianId!: string;
}

class RouteRequest {
  @IsUUID() previousClinicianId!: string;
  @IsOptional() @IsUUID() nextClinicianId?: string;
  @IsString() @Length(3,500) reason!: string;
}

class ChatMessage {
  @IsString() @Length(1, 2000) text!: string;
}

const consultationView = {
  id: true, patientId: true, clinicianId:true, basic: true, plan: true, intake: true, submittedAt: true, scheduledAt: true, callRequestedAt: true, callPreferredAt: true, preparationDone: true, callMethod: true, callJoinUrl: true, dailyRoom: true, remindEmail: true, remindSms: true,
  clinician: { select: { profile: { select: { firstName: true, lastName: true } } } },
} satisfies Prisma.CareRequestSelect;

@Controller('care-requests')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class CareRequestController {
  constructor(private readonly prisma: PrismaService, private readonly checkout: CheckoutService, private readonly integrations: CareIntegrations) {}

  @Get('me')
  @Roles(UserRole.PATIENT)
  async mine(@Req() req: SignedInRequest) {
    const request = await this.prisma.careRequest.findUnique({
      where: { patientId: req.user.id }, select: consultationView,
    });
    const orders = await this.prisma.order.findMany({
      where: { patientId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
      select: {
        id: true, orderNumber: true, status: true, total: true, currency: true,
        items: { select: { title: true } },
        payments: {
          where: { status: PaymentStatus.CAPTURED },
          orderBy: { capturedAt: 'desc' },
          select: { amount: true, currency: true, capturedAt: true, razorpayPaymentId: true },
        },
      },
    });
    return { request, orders };
  }

  @Put('me/basic')
  @Roles(UserRole.PATIENT)
  async saveBasic(@Req() req: SignedInRequest, @Body() dto: BasicDetails) {
    const patientId = req.user.id;
    const basic = { ...dto, firstName: dto.firstName.trim(), lastName: dto.lastName.trim(), phone: dto.phone.trim() };
    if (!basic.firstName || !basic.lastName || !/^[+\d()\s-]{7,25}$/.test(basic.phone) || basic.phone.replace(/\D/g, '').length < 7) {
      throw new BadRequestException('Enter your name and a valid phone number.');
    }
    return this.prisma.$transaction(async (tx) => {
      const draft = await tx.careRequest.upsert({
        where: { patientId }, create: { patientId, basic }, update: {}, select: { id: true },
      });
      const updated = await tx.careRequest.updateMany({
        where: { id: draft.id, submittedAt: null, plan: null }, data: { basic },
      });
      if (!updated.count) throw new ConflictException('Your request has already been sent.');
      const { firstName, lastName, phone, heightCm } = basic;
      await tx.userProfile.upsert({
        where: { userId: patientId },
        create: { userId: patientId, firstName, lastName, phone, heightCm },
        update: { firstName, lastName, phone, heightCm },
      });
      return tx.careRequest.findUniqueOrThrow({ where: { id: draft.id }, select: consultationView });
    });
  }

  @Post('me/submit')
  @Roles(UserRole.PATIENT)
  async submit(@Req() req: SignedInRequest, @Body() dto: ClinicalDetails) {
    if (!dto.goals.trim()) throw new BadRequestException('Enter your goals for the consultation.');
    const { plan, ...intake } = dto;
    const result = await this.prisma.careRequest.updateMany({
      where: { patientId: req.user.id, submittedAt: null, plan: null },
      data: { plan, intake },
    });
    if (!result.count) throw new ConflictException('Your intake is already saved. Continue to payment.');
    return this.prisma.careRequest.findUniqueOrThrow({ where: { patientId: req.user.id }, select: consultationView });
  }

  private paymentCredentials() {
    const key = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!key || !secret || key.includes('placeholder') || key.includes('1DP5mmOlF5G5ag')) {
      throw new ServiceUnavailableException('Online payment is currently unavailable.');
    }
    return { key, secret, Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString('base64')}` };
  }

  private async pendingRequest(patientId: string) {
    const draft = await this.prisma.careRequest.findUnique({ where: { patientId } });
    const plan = draft?.plan && catalog[draft.plan];
    if (!draft || !plan || !draft.intake) throw new NotFoundException('Complete your intake first.');
    return { draft, plan, intake: draft.intake as Prisma.JsonObject };
  }

  @Post('me/payment')
  @Roles(UserRole.PATIENT)
  async createPayment(@Req() req: SignedInRequest) {
    const { draft, plan, intake } = await this.pendingRequest(req.user.id);
    if (draft.submittedAt) throw new ConflictException('Your request is already with the care team.');
    const credentials = this.paymentCredentials();
    const amount = plan.amount * 100;
    if (typeof intake.gatewayOrderId === 'string') {
      return { id: intake.gatewayOrderId, amount, currency: 'INR', keyId: credentials.key, isLive: true };
    }
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { Authorization: credentials.Authorization, 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount, currency: 'INR', receipt: draft.id }),
      signal: AbortSignal.timeout(10000),
    }).catch(() => null);
    if (!response?.ok) throw new ServiceUnavailableException('Razorpay could not start payment.');
    const gateway = await response.json() as { id?: string; amount?: number; currency?: string };
    if (!gateway.id || !/^order_[a-zA-Z0-9]+$/.test(gateway.id) || gateway.amount !== amount || gateway.currency !== 'INR') {
      throw new ServiceUnavailableException('Razorpay returned an unexpected payment order.');
    }
    const updated = await this.prisma.careRequest.updateMany({
      where: { id: draft.id, submittedAt: null, intake: { equals: intake } },
      data: { intake: { ...intake, gatewayOrderId: gateway.id } },
    });
    if (!updated.count) throw new ConflictException('Payment was started in another window. Refresh and try again.');
    return { id: gateway.id, amount, currency: 'INR', keyId: credentials.key, isLive: true };
  }

  @Post('me/payment/confirm')
  @Roles(UserRole.PATIENT)
  async confirmPayment(@Req() req: SignedInRequest) {
    const { draft, plan, intake } = await this.pendingRequest(req.user.id);
    if (draft.submittedAt) {
      return this.prisma.careRequest.findUniqueOrThrow({ where: { id: draft.id }, select: consultationView });
    }
    const orderId = intake.gatewayOrderId;
    if (typeof orderId !== 'string' || !/^order_[a-zA-Z0-9]+$/.test(orderId)) {
      throw new BadRequestException('Start payment before confirming it.');
    }
    const credentials = this.paymentCredentials();
    const response = await fetch(`https://api.razorpay.com/v1/orders/${orderId}/payments`, {
      headers: { Authorization: credentials.Authorization },
      signal: AbortSignal.timeout(10000),
    }).catch(() => null);
    if (!response?.ok) throw new ServiceUnavailableException('Payment status is temporarily unavailable.');
    const result = await response.json() as { items?: { id: string; status: string }[] };
    const payment = result.items?.find(({ status }) => status === 'captured');
    if (!payment) throw new ConflictException('A completed payment has not appeared yet. Check again after paying.');
    const signature = createHmac('sha256', credentials.secret).update(`${orderId}|${payment.id}`).digest('hex');
    await this.checkout.verifyPayment({ planId: draft.plan!, amount: plan.amount, paymentData: { orderId, paymentId: payment.id, signature } });

    const doctor = await this.prisma.doctor.findFirst({
      where: { isVerified: true, user: { isActive: true, role: UserRole.CLINICIAN } },
      orderBy: [{ availabilities: { _count: 'desc' } }, { id: 'asc' }],
      select: { userId: true },
    });
    const basic = draft.basic as Prisma.JsonObject;
    return this.prisma.$transaction(async (tx) => {
      const submittedAt = new Date();
      const updated = await tx.careRequest.updateMany({
        where: { id: draft.id, submittedAt: null },
        data: { clinicianId: doctor?.userId, submittedAt },
      });
      if (updated.count) {
        await tx.order.create({
          data: {
            orderNumber: `RBU-${randomUUID()}`,
            careRequestId: draft.id,
            patientId: req.user.id,
            subtotal: plan.amount,
            total: plan.amount,
            status: OrderStatus.PAID,
            shippingPincode: typeof basic.pincode === 'string' ? basic.pincode : '',
            shippingAddressJson: {},
            isPrescriptionOrder: true,
            items: { create: { title: plan.name, sku: `RBU-${draft.plan}`, quantity: 1, unitPrice: plan.amount, total: plan.amount, isPrescriptionItem: true } },
            payments: { create: { amount: plan.amount, status: PaymentStatus.CAPTURED, razorpayPaymentId: payment.id, razorpayOrderId: orderId, capturedAt: submittedAt } },
            events: { create: { toStatus: OrderStatus.PAID, actorId: req.user.id, actorRole: 'PATIENT', notes: 'Payment confirmed. Awaiting consultation.' } },
          },
        });
      }
      return tx.careRequest.findUniqueOrThrow({ where: { id: draft.id }, select: consultationView });
    });
  }

  @Get('queue')
  @Roles(UserRole.CLINICIAN, UserRole.MEDICAL_ADMIN)
  async queue(@Req() req: SignedInRequest) {
    return this.prisma.careRequest.findMany({
      where: {
        submittedAt: { not: null },
        ...(req.user.role === UserRole.CLINICIAN ? { clinicianId: req.user.id } : {}),
      },
      orderBy: { submittedAt: 'desc' }, take: 100, select: consultationView,
    });
  }

  @Get('assignable-doctors')
  @Roles(UserRole.MEDICAL_ADMIN)
  async assignableDoctors() {
    return this.prisma.doctor.findMany({
      where: { isVerified: true, user: { isActive: true, role: UserRole.CLINICIAN } },
      orderBy: { userId: 'asc' },
      select: { userId: true, user: { select: { profile: { select: { firstName: true, lastName: true } } } } },
    });
  }

  @Put(':id/assign')
  @Roles(UserRole.MEDICAL_ADMIN)
  async assign(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AssignDoctor) {
    const doctor = await this.prisma.doctor.findFirst({
      where: { userId: dto.clinicianId, isVerified: true, user: { isActive: true, role: UserRole.CLINICIAN } },
      select: { userId: true },
    });
    if (!doctor) throw new NotFoundException('Verified doctor not found.');
    const result = await this.prisma.careRequest.updateMany({
      where: { id, clinicianId: null, submittedAt: { not: null } },
      data: { clinicianId: doctor.userId },
    });
    if (!result.count) throw new ConflictException('The request is unavailable for assignment.');
    return this.prisma.careRequest.findUniqueOrThrow({ where: { id }, select: consultationView });
  }

  @Put(':id/route')
  @Roles(UserRole.CLINICIAN,UserRole.MEDICAL_ADMIN)
  async route(@Req() req:SignedInRequest,@Param('id',ParseUUIDPipe) id:string,@Body() dto:RouteRequest) {
    if(req.user.role===UserRole.CLINICIAN && (dto.previousClinicianId!==req.user.id || dto.nextClinicianId)) throw new BadRequestException('Doctors may return their own intake to the assignment queue.');
    if(!dto.reason.trim() || dto.previousClinicianId===dto.nextClinicianId) throw new BadRequestException('Select a different assignment and provide a reason.');
    return this.prisma.$transaction(async tx=>{
      if(dto.nextClinicianId && !await tx.doctor.findFirst({where:{userId:dto.nextClinicianId,isVerified:true,user:{isActive:true,role:'CLINICIAN'}}})) throw new NotFoundException('Verified doctor unavailable.');
      const changed=await tx.careRequest.updateMany({where:{id,clinicianId:dto.previousClinicianId,submittedAt:{not:null},scheduledAt:null},data:{clinicianId:dto.nextClinicianId || null}});
      if(!changed.count) throw new ConflictException('The assignment or appointment changed. Refresh the queue.');
      await tx.auditEvent.create({data:{actorId:req.user.id,actorRole:req.user.role,action:'INTAKE_REROUTED',reason:dto.reason.trim(),resourceId:id,resourceType:'CARE_REQUEST',source:'CLINICIAN',requestId:randomUUID()}});
      return tx.careRequest.findUniqueOrThrow({where:{id},select:consultationView});
    });
  }

  @Put(':id/cover-handoff')
  @Roles(UserRole.CLINICIAN)
  async coverHandoff(@Req() req:SignedInRequest, @Param('id', ParseUUIDPipe) id:string) {
    return this.prisma.$transaction(async tx => {
      const now = new Date();
      const cover = await tx.doctorCover.findFirst({
        where:{doctor:{userId:req.user.id},startsAt:{lte:now},endsAt:{gt:now}},
        select:{doctorId:true,replacementId:true},
      });
      if (!cover) throw new ConflictException('Set an active out-of-office window before handing off an intake.');
      const replacement = await tx.doctor.findFirst({
        where:{AND:[{id:cover.replacementId}, await eligibleCover(tx, cover.doctorId)]},
        select:{userId:true},
      });
      if (!replacement) throw new NotFoundException('Covering clinician is no longer available.');
      const update = await tx.careRequest.updateMany({
        where:{id,clinicianId:req.user.id,submittedAt:{not:null},scheduledAt:null},
        data:{clinicianId:replacement.userId},
      });
      if (!update.count) throw new ConflictException('Only assigned, unscheduled intakes can be handed off.');
      await tx.auditEvent.create({data:{
        actorId:req.user.id,actorRole:req.user.role,action:'INTAKE_COVER_HANDOFF',resourceType:'CARE_REQUEST',
        resourceId:id,source:'CLINICIAN',requestId:randomUUID(),reason:'Out-of-office handoff to '+replacement.userId,
      }});
      return {assigned:true};
    }, {isolationLevel:'Serializable'});
  }

  @Put(':id/preparation')
  @Roles(UserRole.PATIENT)
  async savePreparation(@Req() req: SignedInRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: PreparationDetails) {
    const result = await this.prisma.careRequest.updateMany({
      where: { id, patientId: req.user.id, submittedAt: { not: null } },
      data: { preparationDone: dto.completed },
    });
    if (!result.count) throw new NotFoundException('Care request not found.');
    return this.prisma.careRequest.findUniqueOrThrow({ where: { id }, select: consultationView });
  }

  @Put(':id/schedule')
  @Roles(UserRole.CLINICIAN)
  async schedule(@Req() req: SignedInRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ScheduledConsultation) {
    const time = new Date(dto.scheduledAt);
    if (!Number.isFinite(time.getTime()) || time.getTime() <= Date.now()) {
      throw new BadRequestException('Choose a consultation time in the future.');
    }
    const clinicianId = req.user.id;
    await requireDoctorHours(this.prisma, clinicianId, time);
    let joinUrl: string | null | undefined;
    let dailyRoom: string | null | undefined;
    if (dto.method === 'video') {
      const owned = await this.prisma.careRequest.findFirst({
        where: { id, clinicianId, submittedAt: { not: null } }, select: { id: true },
      });
      if (!owned) throw new NotFoundException('Care request not found.');
      if (!dto.joinUrl) {
        const room = await this.integrations.createVideoRoom(id, time);
        joinUrl = room.url;
        dailyRoom = room.name;
      } else {
        try {
          const url = new URL(dto.joinUrl);
          if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Invalid URL');
          joinUrl = url.href;
          dailyRoom = null;
        } catch {
          throw new BadRequestException('Enter a valid HTTPS video call link.');
        }
      }
    } else if (dto.joinUrl) {
      throw new BadRequestException('Choose video to add a joining link.');
    } else if (dto.method === 'phone') {
      joinUrl = null;
      dailyRoom = null;
    }
    const windowStart = new Date(time.getTime() - 30 * 60_000);
    const windowEnd = new Date(time.getTime() + 30 * 60_000);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const owned = await tx.careRequest.findFirst({
          where: { id, clinicianId, submittedAt: { not: null } }, select: { id: true },
        });
        if (!owned) throw new NotFoundException('Care request not found.');
        await requireDoctorHours(tx, clinicianId, time);
        const conflict = await tx.careRequest.findFirst({
          where: { id: { not: id }, clinicianId, scheduledAt: { gt: windowStart, lt: windowEnd } },
          select: { id: true },
        });
        if (conflict) throw new ConflictException('You already have a consultation at this time.');
        return tx.careRequest.update({ where: { id }, data: { scheduledAt: time, callMethod: dto.method, callJoinUrl: joinUrl, dailyRoom }, select: consultationView });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
        throw new ConflictException('The schedule changed. Please try again.');
      }
      throw error;
    }
  }

  @Put(':id/call-request')
  @Roles(UserRole.PATIENT)
  async requestCall(@Req() req: SignedInRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ConsultationTime) {
    const time = new Date(dto.scheduledAt);
    if (!Number.isFinite(time.getTime()) || time.getTime() <= Date.now()) {
      throw new BadRequestException('Choose a preferred time in the future.');
    }
    const result = await this.prisma.careRequest.updateMany({
      where: { id, patientId: req.user.id, submittedAt: { not: null }, scheduledAt: null },
      data: { callRequestedAt: new Date(), callPreferredAt: time },
    });
    if (!result.count) {
      throw new ConflictException('A call cannot be requested for this consultation. If a time is already confirmed, message your care team to change it.');
    }
    return this.prisma.careRequest.findUniqueOrThrow({ where: { id }, select: consultationView });
  }

  private chatChannel(value?: string): CareChatChannel {
    if (value === undefined || value === 'doctor') return CareChatChannel.DOCTOR;
    if (value === 'care-team') return CareChatChannel.CARE_TEAM;
    throw new BadRequestException('Choose Doctor or Care team.');
  }

  private async chatAccess(id: string, req: SignedInRequest, channel: CareChatChannel) {
    let ownership: Prisma.CareRequestWhereInput;
    if (req.user.role === UserRole.PATIENT) {
      ownership = { patientId: req.user.id };
    } else if (channel === CareChatChannel.DOCTOR && req.user.role === UserRole.CLINICIAN) {
      ownership = { clinicianId: req.user.id };
    } else if (channel === CareChatChannel.CARE_TEAM && req.user.role === UserRole.MEDICAL_ADMIN) {
      ownership = {};
    } else {
      throw new NotFoundException('Conversation not found.');
    }
    const request = await this.prisma.careRequest.findFirst({
      where: {
        id, ...ownership, submittedAt: { not: null },
        ...(channel === CareChatChannel.DOCTOR && req.user.role === UserRole.PATIENT ? { clinicianId: { not: null } } : {}),
      },
      select: { id: true },
    });
    if (!request) throw new NotFoundException('Conversation not found.');
    return request;
  }

  @Get(':id/messages')
  @Roles(UserRole.PATIENT, UserRole.CLINICIAN, UserRole.MEDICAL_ADMIN)
  async messages(@Req() req: SignedInRequest, @Param('id', ParseUUIDPipe) id: string, @Query('channel') value?: string) {
    const channel = this.chatChannel(value);
    const request = await this.chatAccess(id, req, channel);
    const messages = await this.prisma.careRequestMessage.findMany({
      where: { requestId: request.id, channel }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 100,
    });
    return messages.reverse().map(({ authorId, ...message }) => ({ ...message, mine: authorId === req.user.id }));
  }

  @Post(':id/messages')
  @Roles(UserRole.PATIENT, UserRole.CLINICIAN, UserRole.MEDICAL_ADMIN)
  async send(@Req() req: SignedInRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ChatMessage, @Query('channel') value?: string) {
    const channel = this.chatChannel(value);
    const request = await this.chatAccess(id, req, channel);
    const text = dto.text.trim();
    if (!text) throw new BadRequestException('Enter a message.');
    const { authorId, ...message } = await this.prisma.careRequestMessage.create({
      data: { requestId: request.id, authorId: req.user.id, text, channel },
    });
    return { ...message, mine: authorId === req.user.id };
  }
}
