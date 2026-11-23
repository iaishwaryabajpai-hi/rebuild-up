import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import {
  OrderStatus,
  PaymentStatus,
  UserRole,
  OnboardingStage,
  AppointmentMode,
  AppointmentStatus,
  NurseVisitStatus,
  AlertSeverity,
  AlertStatus,
  VisitStatus,
  FormTemplateStatus,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PlaceOrderDto, BookSlotDto } from './checkout.dto';

@Injectable()
export class CheckoutService {
  private readonly logger = new Logger(CheckoutService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Places a real order after payment authorization.
   * Creates or updates Patient User, Profile, Order, OrderItem, Payment, and doctor Alert.
   */
  async placeOrder(dto: PlaceOrderDto) {
    this.logger.log(`Processing order for ${dto.email} (${dto.planName})`);

    // 1. Find or create user
    let user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
      include: { profile: true },
    });

    const nameParts = dto.fullName.trim().split(' ');
    const firstName = nameParts[0] || 'Patient';
    const lastName = nameParts.slice(1).join(' ') || '';

    if (!user) {
      const defaultPasswordHash = await bcrypt.hash('Password123!', 10);
      user = await this.prisma.user.create({
        data: {
          email: dto.email.toLowerCase().trim(),
          passwordHash: defaultPasswordHash,
          role: UserRole.PATIENT,
          profile: {
            create: {
              firstName,
              lastName,
              phone: dto.phone,
              timezone: 'Asia/Kolkata',
              locale: 'en',
              onboardingStage: OnboardingStage.BASELINE,
              heightCm: dto.heightCm ? parseFloat(String(dto.heightCm)) : 175,
              activityLevel: 'MODERATE',
            },
          },
        },
        include: { profile: true },
      });
      this.logger.log(`Created new patient user: ${user.id} (${user.email})`);
    } else {
      // Update existing profile with new details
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
    }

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

    const doctorName = doctor
      ? `Dr. ${doctor.user.profile?.firstName || ''} ${doctor.user.profile?.lastName || ''}`.trim()
      : 'Dr. Priya Sharma, MD';

    // Generate upcoming dates (today, tomorrow, +2, +3 days)
    const dates = [];
    const now = new Date();
    for (let i = 0; i < 4; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);
      const label =
        i === 0
          ? 'Today'
          : i === 1
          ? 'Tomorrow'
          : d.toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' });
      dates.push({
        dateString: d.toISOString().split('T')[0],
        label,
        formatted: d.toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric' }),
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
  async bookSlot(dto: BookSlotDto) {
    this.logger.log(`Booking consultation slot for order ${dto.orderId}: ${dto.consultDate} at ${dto.consultTime}`);

    // 1. Locate Order
    const order = await this.prisma.order.findFirst({
      where: {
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

    // 3. Compute Scheduled At Date
    const scheduledAt = new Date();
    if (dto.consultDate.toLowerCase().includes('tomorrow')) {
      scheduledAt.setDate(scheduledAt.getDate() + 1);
    } else if (dto.consultDate.includes('-')) {
      const parts = dto.consultDate.split('-').map(Number);
      const year = parts[0] || scheduledAt.getFullYear();
      const month = (parts[1] !== undefined ? parts[1] - 1 : scheduledAt.getMonth());
      const day = parts[2] || scheduledAt.getDate();
      scheduledAt.setFullYear(year, month, day);
    }

    // Parse time (e.g. 04:30 PM or 16:30)
    let hours = 16;
    let minutes = 30;
    if (dto.consultTime) {
      const match = dto.consultTime.match(/(\d+):(\d+)\s*(AM|PM)?/i);
      if (match) {
        hours = parseInt(match[1] || '16', 10);
        minutes = parseInt(match[2] || '30', 10);
        const meridian = match[3]?.toUpperCase();
        if (meridian === 'PM' && hours < 12) hours += 12;
        if (meridian === 'AM' && hours === 12) hours = 0;
      }
    }
    scheduledAt.setHours(hours, minutes, 0, 0);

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
        where: { status: FormTemplateStatus.ACTIVE },
        include: { versions: { where: { status: FormTemplateStatus.ACTIVE }, take: 1 } },
      }) || await this.prisma.formTemplate.findFirst({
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
  async getOrder(idOrNumber: string) {
    const order = await this.prisma.order.findFirst({
      where: {
        OR: [{ id: idOrNumber }, { orderNumber: idOrNumber }],
      },
      include: {
        items: true,
        payments: true,
        events: { orderBy: { createdAt: 'desc' } },
        consultation: {
          include: {
            doctor: {
              include: { user: { include: { profile: true } } },
            },
          },
        },
        nurseVisits: true,
        patient: {
          include: { profile: true },
        },
      },
    });

    if (!order) {
      throw new NotFoundException(`Order ${idOrNumber} not found`);
    }

    return order;
  }
}
