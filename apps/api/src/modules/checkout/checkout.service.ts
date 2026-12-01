import { Injectable, Logger, NotFoundException, BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import {
  OrderStatus,
  PaymentStatus,
  OnboardingStage,
  AppointmentMode,
  AppointmentStatus,
  NurseVisitStatus,
  AlertSeverity,
  AlertStatus,
  VisitStatus,
  FormTemplateStatus,
} from '@prisma/client';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PlaceOrderDto, BookSlotDto } from './checkout.dto';

@Injectable()
export class CheckoutService {
  private readonly logger = new Logger(CheckoutService.name);

  constructor(private readonly prisma: PrismaService) {}

  async verifyPayment(dto: Pick<PlaceOrderDto, 'planId' | 'amount' | 'paymentData'>) {
    const plans = new Map([
      ['core', 11499], ['starter', 11499], ['premium', 15999],
      ['metabolic3m', 15999], ['max', 52999], ['pouch', 3674],
    ]);
    const price = plans.get(dto.planId);
    const { orderId, paymentId, signature } = dto.paymentData ?? {};
    const key = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!key || !secret) {
      throw new ServiceUnavailableException('Payment verification is unavailable.');
    }
    if (!price || dto.amount !== price || !/^order_[a-zA-Z0-9]+$/.test(orderId ?? '') ||
        !/^pay_[a-zA-Z0-9]+$/.test(paymentId ?? '') || !signature || !/^[a-f0-9]{64}$/.test(signature)) {
      throw new BadRequestException('Invalid plan or Razorpay payment receipt.');
    }

    const expected = createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest();
    if (!timingSafeEqual(expected, Buffer.from(signature, 'hex'))) {
      throw new BadRequestException('Invalid Razorpay payment receipt.');
    }

    const response = await fetch(`https://api.razorpay.com/v1/payments/${paymentId}`, {
      headers: { Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString('base64')}` },
      signal: AbortSignal.timeout(10000),
    }).catch(() => null);
    if (!response?.ok) {
      throw new ServiceUnavailableException('Payment verification is unavailable.');
    }
    const payment = await response.json() as {
      id?: string;
      order_id?: string;
      status?: string;
      currency?: string;
      amount?: number;
      amount_refunded?: number;
    };
    if (payment.id !== paymentId || payment.order_id !== orderId || payment.status !== 'captured' ||
        payment.currency !== 'INR' || payment.amount !== price * 100 || payment.amount_refunded !== 0) {
      throw new BadRequestException('Razorpay has not confirmed the expected payment.');
    }
  }

  async prescriptionChoices(id:string,clinicianId:string) {
    const order=await this.prisma.order.findFirst({where:{id,isPrescriptionOrder:true,status:'CONSULT_COMPLETED',OR:[{consultation:{doctor:{userId:clinicianId}}},{careRequest:{clinicianId}}]},select:{patientId:true}});
    if(!order?.patientId)throw new NotFoundException('Completed consultation order unavailable.');
    return this.prisma.medication.findMany({where:{patientId:order.patientId,status:'ACTIVE',prescriberId:clinicianId},
      select:{genericName:true,strength:true,prescriptions:{orderBy:{version:'desc'},take:1,select:{id:true,sigText:true}}}});
  }

  async approveOrderPrescription(id:string,clinicianId:string,rxId:string) {
    if(typeof rxId!=='string')throw new BadRequestException('Choose a signed prescription.');
    return this.prisma.$transaction(async tx=>{
      const rx=await tx.prescription.findFirst({where:{id:rxId,prescribedBy:clinicianId,medication:{status:'ACTIVE'}},include:{medication:true}});
      if(!rx || await tx.prescription.count({where:{medicationId:rx.medicationId,version:{gt:rx.version}}}))throw new BadRequestException('Choose the current signed prescription.');
      const changed=await tx.order.updateMany({where:{id,isPrescriptionOrder:true,status:'CONSULT_COMPLETED',patientId:rx.medication.patientId,
        OR:[{consultation:{doctor:{userId:clinicianId}}},{careRequest:{clinicianId}}]},data:{status:'RX_APPROVED',prescriptionId:rxId}});
      if(!changed.count)throw new BadRequestException('Order unavailable for approval.');
      await tx.orderEvent.create({data:{orderId:id,fromStatus:'CONSULT_COMPLETED',toStatus:'RX_APPROVED',actorId:clinicianId,actorRole:'CLINICIAN',notes:'Signed prescription linked to order',metadata:{prescriptionId:rxId}}});
      return {approved:true};
    },{isolationLevel:'Serializable'});
  }

  pharmacies() {
    return this.prisma.pharmacy.findMany({where:{isActive:true},select:{id:true,name:true,city:true},orderBy:{name:'asc'}});
  }

  routePharmacy(id:string,pharmacyId:string,actor:{id:string;role:string}) {
    if(typeof pharmacyId!=='string') throw new BadRequestException('Choose a pharmacy.');
    return this.prisma.$transaction(async tx=>{
      const pharmacy=await tx.pharmacy.findFirst({where:{id:pharmacyId,isActive:true}});
      if(!pharmacy) throw new NotFoundException('Pharmacy unavailable.');
      const changed=await tx.order.updateMany({where:{id,status:'RX_APPROVED',isPrescriptionOrder:true,prescriptionId:{not:null},
        ...(actor.role==='MEDICAL_ADMIN'?{}:{OR:[{consultation:{doctor:{userId:actor.id}}},{careRequest:{clinicianId:actor.id,submittedAt:{not:null}}}]})},
        data:{pharmacyId,status:'PHARMACIST_REVIEW'}});
      if(!changed.count) throw new BadRequestException('Order unavailable or already routed. Refresh the order.');
      await tx.orderEvent.create({data:{orderId:id,fromStatus:'RX_APPROVED',toStatus:'PHARMACIST_REVIEW',actorId:actor.id,actorRole:actor.role,notes:'Assigned to '+pharmacy.name}});
      return {routed:true};
    });
  }

  async listClinicianOrders(clinicianId: string, canReviewAll: boolean) {
    const orders = await this.prisma.order.findMany({
      where: {
        isPrescriptionOrder: true,
        ...(canReviewAll ? {} : { OR: [
          { consultation: { doctor: { userId: clinicianId } } },
          { careRequest: { clinicianId, submittedAt: { not: null } } },
        ] }),
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        orderNumber: true,
        prescriptionId:true,pharmacy:{select:{name:true}},
        status: true,
        createdAt: true,
        total: true,
        currency: true,
        items: { select: { title: true, quantity: true, sku: true } },
        patient: { select: {
          profile: { select: { firstName: true, lastName: true } },
        } },
        careRequest: { select: { id: true, clinicianId: true, submittedAt: true, scheduledAt: true, callMethod: true } },
        consultation: { select: { scheduledAt: true, status: true } },
        payments: { orderBy: { createdAt: 'desc' }, take: 1, select: { status: true, capturedAt: true, razorpayPaymentId: true, refunds:{select:{id:true,status:true},orderBy:{createdAt:"desc"},take:1} } },
        events: { orderBy: { createdAt: 'desc' }, take: 10, select: { id: true, toStatus: true, createdAt: true } },
      },
    });
    return orders.map(({ patient, careRequest: request, ...order }) => {
      const accessible = request?.submittedAt && (canReviewAll || request.clinicianId === clinicianId);
      return {
        ...order,
        patient: patient ? { profile: patient.profile } : null,
        careRequest: accessible && request ? { id: request.id, scheduledAt: request.scheduledAt, callMethod: request.callMethod } : null,
      };
    });
  }

  async checkReadiness(patientId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: patientId },
      select: { email: true },
    });
    try {
      await this.prisma.order.findFirst({ select: { id: true } });
      await this.prisma.payment.findFirst({ select: { id: true } });
    } catch {
      throw new ServiceUnavailableException('Order storage is unavailable.');
    }
    return user;
  }

  /**
   * Places a real order after payment authorization.
   * Creates or updates Patient User, Profile, Order, OrderItem, Payment, and doctor Alert.
   */
  async placeOrder(dto: PlaceOrderDto, patientId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: patientId } });
    if (!user || user.email.toLowerCase() !== dto.email.toLowerCase().trim()) {
      throw new BadRequestException('Use the email address on your patient account.');
    }

    await this.verifyPayment(dto);
    if (await this.prisma.payment.findUnique({ where: { razorpayPaymentId: dto.paymentData.paymentId } })) {
      throw new BadRequestException('This payment is already associated with an order.');
    }

    const [firstName = 'Patient', ...surname] = dto.fullName.trim().split(/\s+/);
    const lastName = surname.join(' ');
    await this.prisma.userProfile.upsert({
      where: { userId: user.id },
      update: {
        firstName,
        lastName,
        phone: dto.phone,
        onboardingStage: OnboardingStage.BASELINE,
        heightCm: dto.heightCm ? parseFloat(String(dto.heightCm)) : undefined,
      },
      create: {
        userId: user.id,
        firstName,
        lastName,
        phone: dto.phone,
        onboardingStage: OnboardingStage.BASELINE,
        heightCm: dto.heightCm ? parseFloat(String(dto.heightCm)) : 175,
      },
    });

    // 2. Fetch default doctor & pharmacy
    const doctor = await this.prisma.doctor.findFirst({
      include: { user: { include: { profile: true } } },
    });

    const pharmacy = await this.prisma.pharmacy.findFirst();

    // 3. Generate Human-Readable Order Number
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const orderNumber = `RBU-${randomSuffix}`;

    const triageSummary = [
      `BMI: ${dto.bmi || 'Not computed'}`,
      `Target: ${dto.targetWeightKg || 'N/A'} kg`,
      `Contraindications: ${dto.contraindications ? 'FLAGGED' : 'NONE'}`,
      `Prior Attempts: ${(dto.priorAttempts || []).join(', ') || 'None reported'}`,
      `Flavor: ${dto.flavor || 'Vanilla'}`,
    ].join(' | ');

    // 4. Create Order with Items & Payment
    const order = await this.prisma.order.create({
      data: {
        orderNumber,
        patientId: user.id,
        status: OrderStatus.PAID,
        subtotal: dto.amount,
        total: dto.amount,
        shippingPincode: dto.shippingAddress.pincode,
        shippingAddressJson: dto.shippingAddress as any,
        paymentMethod: dto.paymentData.method || 'RAZORPAY',
        isPrescriptionOrder: dto.planId !== 'pouch',
        pharmacyId: pharmacy?.id,
        notes: triageSummary,
        items: {
          create: {
            title: `${dto.planName}${dto.flavor ? ` (${dto.flavor})` : ''}`,
            sku: `RBU-${dto.planId.toUpperCase()}`,
            quantity: 1,
            unitPrice: dto.amount,
            total: dto.amount,
            isPrescriptionItem: dto.planId !== 'pouch',
          },
        },
        payments: {
          create: {
            gateway: 'RAZORPAY',
            razorpayPaymentId: dto.paymentData.paymentId,
            razorpayOrderId: dto.paymentData.orderId || `order_${dto.paymentData.paymentId}`,
            razorpaySignature: dto.paymentData.signature || undefined,
            paymentMethod: dto.paymentData.method || 'UPI',
            status: PaymentStatus.CAPTURED,
            amount: dto.amount,
            currency: 'INR',
            capturedAt: new Date(),
          },
        },
        events: {
          create: {
            toStatus: OrderStatus.PAID,
            actorId: user.id,
            actorRole: 'PATIENT',
            notes: `Payment of ₹${dto.amount.toLocaleString()} captured via Razorpay (${dto.paymentData.paymentId})`,
          },
        },
      },
      include: {
        items: true,
        payments: true,
      },
    });

    // 5. Create Clinical Alert for Clinician Dashboard
    try {
      await this.prisma.alert.create({
        data: {
          patientId: user.id,
          severity: AlertSeverity.ATTENTION,
          status: AlertStatus.OPEN,
          title: `⚡ New Paid Program: ${dto.fullName}`,
          description: `Order ${orderNumber} authorized for ₹${dto.amount.toLocaleString()} (${dto.planName}). BMI: ${dto.bmi || '30.0'}. Consultation pending scheduling.`,
          triggeredAt: new Date(),
        },
      });
    } catch (err: any) {
      this.logger.warn(`Could not create alert: ${err.message}`);
    }

    return {
      success: true,
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        amount: order.total,
        patientId: user.id,
        patientName: dto.fullName,
        doctor: doctor
          ? {
              id: doctor.id,
              name: `Dr. ${doctor.user.profile?.firstName || ''} ${doctor.user.profile?.lastName || ''}`.trim(),
              qualifications: doctor.qualifications,
              registrationNumber: doctor.registrationNumber,
            }
          : null,
      },
    };
  }

  /**
   * Retrieves available doctor time slots for consultation booking.
   */
  async getDoctorSlots(doctorId?: string) {
    const doctor = doctorId
      ? await this.prisma.doctor.findUnique({
          where: { id: doctorId },
          include: { user: { include: { profile: true } } },
        })
      : await this.prisma.doctor.findFirst({
          include: { user: { include: { profile: true } } },
        });

    if (!doctor) throw new NotFoundException('No clinician is available for booking.');

    const doctorName = doctor
      ? `Dr. ${doctor.user.profile?.firstName || ''} ${doctor.user.profile?.lastName || ''}`.trim()
      : 'Dr. Priya Sharma, MD';

    // Generate upcoming dates (today, tomorrow, +2, +3 days)
    const dates = [];
    const now = new Date(Date.now() + 330 * 60_000);
    for (let i = 1; i <= 4; i++) {
      const d = new Date(now);
      d.setUTCDate(now.getUTCDate() + i);
      const label = d.toLocaleDateString('en-IN', {
        weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC',
      });
      dates.push({
        dateString: d.toISOString().split('T')[0],
        label,
        formatted: d.toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' }),
      });
    }

    const standardSlots = [
      { id: '09:30', time: '09:30 AM', period: 'Morning' },
      { id: '11:00', time: '11:00 AM', period: 'Morning' },
      { id: '14:30', time: '02:30 PM', period: 'Afternoon' },
      { id: '16:30', time: '04:30 PM', period: 'Evening' },
      { id: '17:30', time: '05:30 PM', period: 'Evening' },
      { id: '18:30', time: '06:30 PM', period: 'Evening' },
    ];

    return {
      doctor: {
        id: doctor?.id,
        name: doctorName,
        qualifications: doctor?.qualifications || 'MBBS, MD, DM (Endocrinology)',
        specialties: doctor?.specialties || ['Metabolic Endocrinology', 'GLP-1 Therapy'],
      },
      availableDates: dates,
      slots: standardSlots,
    };
  }

  /**
   * Books a doctor consultation slot and nurse visit for an existing order.
   * Updates Order, creates Appointment, creates Visit, and emits Alert.
   */
  async bookSlot(dto: BookSlotDto, patientId: string) {
    this.logger.log(`Booking consultation slot for order ${dto.orderId}: ${dto.consultDate} at ${dto.consultTime}`);

    // 1. Locate Order
    const order = await this.prisma.order.findFirst({
      where: {
        patientId,
        OR: [{ id: dto.orderId }, { orderNumber: dto.orderId }],
      },
      include: {
        patient: { include: { profile: true } },
      },
    });

    if (!order) {
      throw new NotFoundException(`Order not found: ${dto.orderId}`);
    }

    if (!order.patientId) {
      throw new BadRequestException(`Order ${order.orderNumber} does not have an associated patient`);
    }

    // 2. Locate Doctor
    const doctor = dto.doctorId
      ? await this.prisma.doctor.findUnique({
          where: { id: dto.doctorId },
          include: { user: { include: { profile: true } } },
        })
      : await this.prisma.doctor.findFirst({
          include: { user: { include: { profile: true } } },
        });

    if (!doctor) {
      throw new NotFoundException('No active clinician available for assignment');
    }

    const options = await this.getDoctorSlots(doctor.id);
    const slot = options.slots.find(({ time }) => time === dto.consultTime);
    if (!slot || !options.availableDates.some(({ dateString }) => dateString === dto.consultDate)) {
      throw new BadRequestException('Choose a consultation option from the current schedule.');
    }
    if (order.consultationId || order.status !== OrderStatus.PAID) {
      throw new BadRequestException('This order cannot be booked again.');
    }
    const scheduledAt = new Date(`${dto.consultDate}T${slot.id}:00+05:30`);
    const occupied = await this.prisma.appointment.findFirst({
      where: { doctorId: doctor.id, scheduledAt, status: AppointmentStatus.BOOKED },
      select: { id: true },
    });
    if (occupied) {
      throw new BadRequestException('This consultation time is already booked.');
    }

    const videoRoomId = `rbu-meet-${order.orderNumber.toLowerCase()}-${Math.random().toString(36).substring(2, 7)}`;

    // 4. Create Appointment
    const appointment = await this.prisma.appointment.create({
      data: {
        patientId: order.patientId,
        doctorId: doctor.id,
        mode: AppointmentMode.VIDEO,
        scheduledAt,
        durationMinutes: 30,
        status: AppointmentStatus.BOOKED,
        videoRoomId,
        consultFee: 0,
        consultNotes: `Initial GLP-1 Clinical Evaluation & Metabolic History for Order ${order.orderNumber}`,
      },
    });

    // 5. Create Visit in Clinician Queue with active form template
    let visit = null;
    try {
      const template = await this.prisma.formTemplate.findFirst({
        where: { status: FormTemplateStatus.ACTIVE, formType: 'VISIT' },
        include: { versions: { where: { status: FormTemplateStatus.ACTIVE }, take: 1 } },
      }) || await this.prisma.formTemplate.findFirst({
        where: { formType: 'VISIT' },
        include: { versions: { take: 1 } },
      });

      if (template && template.versions.length > 0) {
        visit = await this.prisma.visit.create({
          data: {
            patientId: order.patientId,
            clinicianId: doctor.userId,
            templateId: template.id,
            templateVersion: template.versions[0]?.versionNumber || 1,
            appointmentId: appointment.id,
            status: VisitStatus.SCHEDULED,
            idempotencyKey: `sched-visit-${order.patientId}-${Date.now()}`,
            startedAt: scheduledAt,
          },
        });
      }
    } catch (e: any) {
      this.logger.warn(`Could not create visit row: ${e.message}`);
    }

    // 6. Create Nurse Visit (home visit for cold-chain kit & first injection guidance)
    const nurseVisitScheduledAt = new Date(scheduledAt);
    nurseVisitScheduledAt.setDate(nurseVisitScheduledAt.getDate() + 1);
    nurseVisitScheduledAt.setHours(11, 0, 0, 0);

    let nurseVisit = null;
    try {
      nurseVisit = await this.prisma.nurseVisit.create({
        data: {
          patientId: order.patientId,
          orderId: order.id,
          scheduledAt: nurseVisitScheduledAt,
          status: NurseVisitStatus.SCHEDULED,
        },
      });
    } catch (e: any) {
      this.logger.warn(`Could not create nurse visit row: ${e.message}`);
    }

    // 7. Update Order status to AWAITING_CONSULT
    await this.prisma.order.update({
      where: { id: order.id },
      data: {
        status: OrderStatus.AWAITING_CONSULT,
        consultationId: appointment.id,
      },
    });

    // 8. Create Order Event
    await this.prisma.orderEvent.create({
      data: {
        orderId: order.id,
        fromStatus: OrderStatus.PAID,
        toStatus: OrderStatus.AWAITING_CONSULT,
        actorId: doctor.userId,
        actorRole: 'CLINICIAN',
        notes: `Consultation confirmed with Dr. ${doctor.user.profile?.lastName || 'Sharma'} for ${dto.consultDate} at ${dto.consultTime}`,
      },
    });

    // 9. Create High-Priority Notification Alert for Dr. Priya Sharma
    const patientName = `${order.patient?.profile?.firstName || 'Patient'} ${order.patient?.profile?.lastName || ''}`.trim();
    try {
      await this.prisma.alert.create({
        data: {
          patientId: order.patientId,
          severity: AlertSeverity.URGENT,
          status: AlertStatus.OPEN,
          title: `🩺 Teleconsultation Booked: ${patientName}`,
          description: `Appointment confirmed for ${dto.consultDate} at ${dto.consultTime}. Order ${order.orderNumber}. Video room ID: ${videoRoomId}`,
          patientActionText: `Join clinical video consultation room with Dr. ${doctor.user.profile?.lastName || 'Sharma'}`,
          triggeredAt: new Date(),
        },
      });
    } catch (e: any) {
      this.logger.warn(`Could not create alert: ${e.message}`);
    }

    return {
      success: true,
      message: 'Consultation appointment confirmed successfully',
      appointment: {
        id: appointment.id,
        scheduledAt: appointment.scheduledAt,
        consultDate: dto.consultDate,
        consultTime: dto.consultTime,
        videoRoomId,
        videoRoomUrl: `https://meet.rebuildup.com/${videoRoomId}`,
        doctor: {
          id: doctor.id,
          name: `Dr. ${doctor.user.profile?.firstName || ''} ${doctor.user.profile?.lastName || ''}`.trim(),
          registration: doctor.registrationNumber,
        },
      },
      nurseVisit: nurseVisit
        ? {
            id: nurseVisit.id,
            scheduledAt: nurseVisit.scheduledAt,
            status: nurseVisit.status,
          }
        : null,
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        status: OrderStatus.AWAITING_CONSULT,
      },
    };
  }

  /**
   * Retrieves full details of an order by ID or orderNumber.
   */
  async getOrder(idOrNumber: string, patientId: string) {
    const order = await this.prisma.order.findFirst({
      where: {
        patientId,
        OR: [{ id: idOrNumber }, { orderNumber: idOrNumber }],
      },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        total: true,
        createdAt: true,
        items: true,
        consultation: { select: { status: true, scheduledAt: true } },
      },
    });

    if (!order) {
      throw new NotFoundException(`Order ${idOrNumber} not found`);
    }

    return order;
  }
}
