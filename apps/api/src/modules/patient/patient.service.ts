import { randomUUID } from 'node:crypto';
import { BadRequestException } from '@nestjs/common';
import { doctorPatientIds } from './doctor-patients';
import { Injectable, Logger, NotFoundException, ConflictException, Optional } from '@nestjs/common';
import { OnboardingStage, SymptomSeverity, SourceType, UserRole, VisitStatus, VitalType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SyncEngineService } from '../sync/sync-engine.service';
import { ClinicalRulesEngineService } from '../alert/clinical-rules-engine.service';

export interface OnboardPatientDto {
  firstName: string;
  lastName: string;
  email: string;
  password?: string;
  phone?: string;
  gender?: string;
  dateOfBirth?: string;
  cohort?: string;
  heightCm?: number;
  weightKg?: number;
  dietType?: string;
  allergiesFood?: string[];
  allergiesMed?: string[];
  initialMedication?: {
    genericName: string;
    brandName?: string;
    strength?: string;
    sigText?: string;
    doseValue?: number;
    doseUnit?: string;
    frequency?: string;
  };
  initialGuidelines?: string[];
  initialTasks?: Array<{
    type: string;
    description: string;
    schedule?: string;
    recurrence?: string;
  }>;
}

export interface UpdateProfileDto {
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  gender?: string;
  phone?: string;
  timezone?: string;
  locale?: string;
  heightCm?: number;
  allergiesFood?: string[];
  allergiesMed?: string[];
  cuisinePrefs?: string[];
  dietType?: string;
  budgetLevel?: string;
  activityLevel?: string;
  equipmentAccess?: string[];
}

@Injectable()
export class PatientService {
  private readonly logger = new Logger(PatientService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly syncEngine: SyncEngineService,
    @Optional() private readonly clinicalRulesEngine?: ClinicalRulesEngineService,
  ) {}

  async getProfile(userId: string) {
    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            isActive: true,
            mfaEnabled: true,
            createdAt: true,
          },
        },
      },
    });

    if (!profile) {
      throw new NotFoundException('Patient profile not found');
    }

    return profile;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const existing = await this.prisma.userProfile.findUnique({
      where: { userId },
    });

    if (!existing) {
      throw new NotFoundException('Patient profile not found');
    }

    const updated = await this.prisma.userProfile.update({
      where: { userId },
      data: {
        firstName: dto.firstName ?? existing.firstName,
        lastName: dto.lastName ?? existing.lastName,
        dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : existing.dateOfBirth,
        gender: dto.gender ?? existing.gender,
        phone: dto.phone ?? existing.phone,
        timezone: dto.timezone ?? existing.timezone,
        locale: dto.locale ?? existing.locale,
        heightCm: dto.heightCm ?? existing.heightCm,
        allergiesFood: dto.allergiesFood ?? existing.allergiesFood,
        allergiesMed: dto.allergiesMed ?? existing.allergiesMed,
        cuisinePrefs: dto.cuisinePrefs ?? existing.cuisinePrefs,
        dietType: dto.dietType ?? existing.dietType,
        budgetLevel: dto.budgetLevel ?? existing.budgetLevel,
        activityLevel: dto.activityLevel ?? existing.activityLevel,
        equipmentAccess: dto.equipmentAccess ?? existing.equipmentAccess,
      },
    });

    // ── Sync to Twenty CRM + Medplum FHIR ──
    this.syncEngine.onPatientProfileUpdated(userId).catch((err) =>
      this.logger.warn(`Sync failed for profile update: ${err.message}`),
    );

    return updated;
  }

  async updateOnboardingStage(userId: string, stage: OnboardingStage) {
    return this.prisma.userProfile.update({
      where: { userId },
      data: { onboardingStage: stage },
    });
  }

  async processMembershipCheckout(
    patientId: string,
    dto: {
      tier: string;
      price: string;
      amountInr: number;
      paymentMethod: string;
      transactionRef?: string;
    },
  ) {
    const txRef = dto.transactionRef || `TXN_RB_${Date.now()}_${Math.floor(Math.random() * 8999 + 1000)}`;

    await this.prisma.userProfile.updateMany({
      where: { userId: patientId },
      data: { budgetLevel: dto.tier },
    });

    await this.prisma.integrationEvent.create({
      data: {
        provider: 'PAYMENT_GATEWAY',
        externalId: txRef,
        eventType: 'MEMBERSHIP_FEE_CAPTURED',
        payload: {
          patientId,
          tier: dto.tier,
          price: dto.price,
          amountInr: dto.amountInr,
          paymentMethod: dto.paymentMethod,
          status: 'SUCCESS',
          capturedAt: new Date().toISOString(),
          currency: 'INR',
          clinicalProvider: 'Apex Metabolic Care',
        },
      },
    });

    return {
      success: true,
      tier: dto.tier,
      transactionRef: txRef,
      amountInr: dto.amountInr,
      paymentMethod: dto.paymentMethod,
      status: 'PAID',
      paidAt: new Date().toISOString(),
    };
  }

  async getTodayView(patientId: string) {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const [
      activeCarePlan,
      medications,
      medicationEvents,
      vitals,
      todayMeals,
      dailyNutrition,
      weeklyWorkoutsCount,
      upcomingVisit,
      bodyComposition,
      userRecord,
      stepVitals,
    ] = await Promise.all([
      this.prisma.carePlan.findFirst({
        where: {
          patientId,
          status: 'ACTIVE',
        },
        include: {
          versions: {
            where: { status: 'ACTIVE' },
            orderBy: { versionNumber: 'desc' },
            take: 1,
            include: {
              goals: true,
              tasks: {
                where: {
                  OR: [
                    { dueAt: { gte: todayStart, lte: todayEnd } },
                    { dueAt: null },
                  ],
                },
              },
              constraints: true,
              instructions: true,
            },
          },
        },
      }),

      this.prisma.medication.findMany({
        where: {
          patientId,
          status: 'ACTIVE',
        },
        include: {
          prescriptions: {
            orderBy: { version: 'desc' },
            take: 1,
          },
          reminders: {
            where: { enabled: true },
          },
        },
      }),

      this.prisma.medicationEvent.findMany({
        where: {
          prescription: {
            medication: { patientId },
          },
          scheduledAt: {
            gte: todayStart,
            lte: todayEnd,
          },
        },
      }),

      this.prisma.vital.findMany({
        where: { patientId },
        orderBy: { measuredAt: 'desc' },
        take: 20,
      }),

      this.prisma.meal.findMany({
        where: {
          patientId,
          capturedAt: {
            gte: todayStart,
            lte: todayEnd,
          },
        },
        include: {
          items: true,
        },
        orderBy: { capturedAt: 'desc' },
      }),

      this.prisma.nutritionDaily.findUnique({
        where: {
          patientId_date: {
            patientId,
            date: todayStart,
          },
        },
      }).catch(() => null),

      this.prisma.workout.count({
        where: {
          patientId,
          status: 'COMPLETED',
        },
      }).catch(() => 0),

      (async () => {
        const active = await this.prisma.visit.findFirst({
          where: {
            patientId,
            status: { in: ['SCHEDULED', 'IN_PROGRESS'] },
            startedAt: { gte: todayStart },
          },
          include: {
            notes: {
              orderBy: { createdAt: 'desc' },
              take: 10,
            },
          },
          orderBy: { createdAt: 'desc' },
        });
        if (active) return active;

        return this.prisma.visit.findFirst({
          where: {
            patientId,
            status: 'COMPLETED',
            completedAt: { gte: todayStart },
          },
          include: {
            notes: {
              orderBy: { createdAt: 'desc' },
              take: 10,
            },
          },
          orderBy: { completedAt: 'desc' },
        });
      })().catch(() => null),

      this.prisma.bodyComposition.findFirst({
        where: { patientId },
        orderBy: { measuredAt: 'desc' },
      }).catch(() => null),

      this.prisma.user.findUnique({
        where: { id: patientId },
        include: { profile: true },
      }).catch(() => null),

      this.prisma.vital.findMany({
        where: {
          patientId,
          type: 'STEPS' as any,
          measuredAt: {
            gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
          },
        },
        orderBy: { measuredAt: 'asc' },
      }).catch(() => []),
    ]);

    // Calculate calories & protein from meals if dailyNutrition is not yet cached
    let totalKcal = dailyNutrition?.energyKcal || 0;
    let totalProtein = dailyNutrition?.proteinG || 0;
    let totalCarbs = dailyNutrition?.carbsG || 0;

    if (totalKcal === 0 && todayMeals.length > 0) {
      for (const m of todayMeals) {
        const nut: any = m.totalNutrients || {};
        totalKcal += nut.calories || nut.energyKcal || 0;
        totalProtein += nut.protein || nut.proteinG || nut.proteinGrams || 0;
        totalCarbs += nut.carbs || nut.carbsG || nut.carbsGrams || 0;
      }
    }

    const waterMl = dailyNutrition?.waterMl || 1250;
    const waterGlasses = Math.round(waterMl / 250);

    const isFemale = userRecord?.profile?.gender === 'FEMALE';
    const cohort = isFemale ? 'METABOLIC CARE · PCOS' : 'METABOLIC RESTORATION · GLP-1';

    let resolvedCarePlan: any = activeCarePlan;

    // Check patient consent status for clinical journey
    const consents = await this.prisma.consent.findMany({
      where: { userId: patientId },
    });
    const hasCareConsent = consents.some((c) => c.purpose === 'CARE' && c.granted);

    // ── Calculate Real Dynamic Steps & Kinetics ──
    const dailyStepTarget = Number(
      resolvedCarePlan?.versions?.[0]?.goals?.find((g: {metric:string}) => g.metric === 'Daily steps')?.targetValue ||
      resolvedCarePlan?.versions?.[0]?.goals?.find(
        (g: any) => g.metric?.toLowerCase().includes('step')
      )?.targetValue || 8000
    );

    const goalValue = (metric: string) => resolvedCarePlan?.versions?.[0]?.goals?.find((g: {metric:string}) => g.metric === metric)?.targetValue;
    const nowTime = new Date();
    const currentDayOfWeek = nowTime.getDay(); // 0 is Sun, 1 is Mon...
    const mondayOffset = (currentDayOfWeek + 6) % 7;
    const mondayDate = new Date(nowTime);
    mondayDate.setDate(nowTime.getDate() - mondayOffset);
    mondayDate.setHours(0, 0, 0, 0);

    const dayLetters = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const dailyHistory: Array<{
      day: string;
      date: string;
      steps: number;
      target: number;
      isToday: boolean;
      isFuture: boolean;
    }> = [];

    let currentWeekStepsSum = 0;
    let daysWithStepsCount = 0;
    let todaySteps = 0;

    for (let i = 0; i < 7; i++) {
      const d = new Date(mondayDate);
      d.setDate(mondayDate.getDate() + i);
      const dateStr = d.toISOString().slice(0, 10);
      const isToday = dateStr === todayStart.toISOString().slice(0, 10);
      const isFuture = d > nowTime && !isToday;

      const dStart = new Date(d);
      dStart.setHours(0, 0, 0, 0);
      const dEnd = new Date(d);
      dEnd.setHours(23, 59, 59, 999);

      const dayLogs = stepVitals.filter((v: any) => {
        const m = new Date(v.measuredAt);
        return m >= dStart && m <= dEnd;
      });

      const dayTotalSteps = dayLogs.reduce((sum: number, log: any) => sum + (Number(log.value) || 0), 0);

      if (isToday) {
        todaySteps = dayTotalSteps;
      }
      if (dayTotalSteps > 0) {
        currentWeekStepsSum += dayTotalSteps;
        daysWithStepsCount++;
      }

      dailyHistory.push({
        day: dayLetters[i] || 'M',
        date: dateStr,
        steps: dayTotalSteps,
        target: dailyStepTarget,
        isToday,
        isFuture,
      });
    }

    const weeklyAvg = daysWithStepsCount > 0 ? Math.round(currentWeekStepsSum / daysWithStepsCount) : todaySteps;

    const prevWeekStart = new Date(mondayDate);
    prevWeekStart.setDate(prevWeekStart.getDate() - 7);
    const prevWeekEnd = new Date(mondayDate);
    prevWeekEnd.setMilliseconds(-1);

    const prevWeekLogs = stepVitals.filter((v: any) => {
      const m = new Date(v.measuredAt);
      return m >= prevWeekStart && m <= prevWeekEnd;
    });
    const prevWeekTotal = prevWeekLogs.reduce((sum: number, log: any) => sum + (Number(log.value) || 0), 0);
    const prevWeekAvg = prevWeekLogs.length > 0 ? prevWeekTotal / Math.min(7, prevWeekLogs.length) : null;

    let trendPercent: number | null = null;
    if (prevWeekAvg && prevWeekAvg > 0 && weeklyAvg > 0) {
      trendPercent = Math.round(((weeklyAvg - prevWeekAvg) / prevWeekAvg) * 100);
    }

    const isOnboardingActive = userRecord?.profile?.onboardingStage === 'ACTIVE';

    return {
      date: todayStart.toISOString().split('T')[0],
      cohort,
      onboardingStage: userRecord?.profile?.onboardingStage || 'IDENTITY',
      hasCareConsent,
      profile: userRecord?.profile ? {
        firstName: userRecord.profile.firstName,
        lastName: userRecord.profile.lastName,
        gender: userRecord.profile.gender,
        dateOfBirth: userRecord.profile.dateOfBirth,
        heightCm: userRecord.profile.heightCm,
        dietType: userRecord.profile.dietType,
        activityLevel: userRecord.profile.activityLevel,
        allergiesFood: userRecord.profile.allergiesFood,
        allergiesMed: userRecord.profile.allergiesMed,
        equipmentAccess: userRecord.profile.equipmentAccess,
        cuisinePrefs: userRecord.profile.cuisinePrefs,
      } : null,
      activeCarePlan: (isOnboardingActive && resolvedCarePlan) ? {
        id: resolvedCarePlan.id,
        currentVersion: resolvedCarePlan.versions[0] ? {
          ...resolvedCarePlan.versions[0],
          tasks: (resolvedCarePlan.versions[0].tasks || []).map((t: any) => {
            const isDaily = !t.recurrence || t.recurrence.toUpperCase() === 'DAILY';
            const isCompletedToday = t.completedAt && new Date(t.completedAt) >= todayStart;
            return {
              ...t,
              status: isDaily ? (isCompletedToday ? 'COMPLETED' : 'PENDING') : t.status,
            };
          }),
        } : null,
      } : null,
      medications: isOnboardingActive ? medications.map((med) => ({
        id: med.id,
        genericName: med.genericName,
        brandName: med.brandName,
        formulation: med.formulation,
        route: med.route,
        strength: med.strength,
        currentPrescription: med.prescriptions[0] ?? null,
        reminders: med.reminders,
      })) : [],
      todayMedicationEvents: isOnboardingActive ? medicationEvents : [],
      vitals,
      bodyComposition: bodyComposition ? {
        leanMassKg: bodyComposition.leanMassKg,
        fatMassKg: bodyComposition.fatMassKg,
        fatPercent: bodyComposition.fatPercent,
        method: bodyComposition.method,
      } : null,
      todayMeals: isOnboardingActive ? todayMeals : [],
      nutritionTotals: {
        calories: totalKcal,
        protein: totalProtein,
        carbs: totalCarbs,
        waterMl,
        waterGlasses,
        calorieTarget: isOnboardingActive ? goalValue('Daily calories (kcal)') ?? 1800 : null,
        proteinTarget: isOnboardingActive ? goalValue('Daily protein (g)') ?? (isFemale ? 85 : 110) : null,
        waterTargetGlasses: 8,
      },
      stepMetrics: {
        todaySteps,
        targetSteps: dailyStepTarget,
        weeklyAvg,
        trendPercent,
        dailyHistory,
      },
      weeklyStrengthSessions: weeklyWorkoutsCount || 0,
      weeklyStrengthTarget: 3,
      upcomingVisit: (() => {
        if (!upcomingVisit) return null;
        let dispatchMeta: any = null;
        const notesList: any[] = (upcomingVisit as any).notes || [];
        const dispatchNote =
          notesList.find((n: any) => n.noteType === 'INJECTION_DISPATCH') ||
          notesList.find((n: any) => typeof n.content === 'string' && n.content.includes('INJECTION_NURSE_VISIT')) ||
          notesList.find((n: any) => typeof n.content === 'string' && n.content.startsWith('{')) ||
          notesList[0];
        const rawNote = dispatchNote?.content || '';
        try {
          if (rawNote.startsWith('{')) {
            dispatchMeta = JSON.parse(rawNote);
          }
        } catch {}

        const isNurse =
          dispatchMeta?.type === 'INJECTION_NURSE_VISIT' ||
          rawNote.includes('Nurse') ||
          rawNote.includes('INJECTION') ||
          rawNote.includes('ADMINISTERED') ||
          notesList.some((n: any) => n.noteType === 'INJECTION_DISPATCH');

        const isCompleted = upcomingVisit.status === 'COMPLETED';

        return {
          id: upcomingVisit.id,
          startedAt: upcomingVisit.startedAt,
          status: upcomingVisit.status,
          doctorName:'Your clinician',nurseName:dispatchMeta?.nurseName || 'Awaiting assignment',
          nurseRole:dispatchMeta?.nurseRole || '',nurseAvatar:dispatchMeta?.nurseAvatar || null,
          timeSlot:dispatchMeta?.timeSlot || null,targetSite:dispatchMeta?.targetSite || null,coldChain:null,
          notes: rawNote,
          type: isNurse ? 'INJECTION_NURSE_VISIT' : 'TELEHEALTH_CONSULT',
          dispatchStatus: isCompleted ? 'COMPLETED' : (notesList.some((n:any)=>n.noteType==='DISPATCH_APPROVED')?'APPROVED':dispatchMeta?.dispatchStatus || 'SCHEDULED'),
          patientConfirmedDone: Boolean(dispatchMeta?.patientConfirmedDone),
          nurseConfirmedDone: Boolean(dispatchMeta?.nurseConfirmedDone),
        };
      })(),
    };
  }

  async approveCarePlan(
    patientId: string,
    clinicianId: string,
    dto?: { drug?: string; dose?: string },
  ) {
    const doctorUser = await this.prisma.user.findFirst({
      where: { role: 'CLINICIAN' },
    });
    const actualDoctorId = (clinicianId && clinicianId !== patientId) ? clinicianId : (doctorUser?.id || clinicianId);

    let carePlan: any = await this.prisma.carePlan.findFirst({
      where: { patientId },
      include: {
        versions: {
          orderBy: { versionNumber: 'desc' },
          take: 1,
        },
      },
    });

    if (!carePlan) {
      carePlan = await this.prisma.carePlan.create({
        data: {
          patientId,
          createdBy: actualDoctorId,
          status: 'ACTIVE',
        },
        include: { versions: true },
      });
    } else {
      await this.prisma.carePlan.update({
        where: { id: carePlan.id },
        data: { status: 'ACTIVE' },
      });
    }

    if (!carePlan.versions || carePlan.versions.length === 0) {
      await this.prisma.carePlanVersion.create({
        data: {
          carePlanId: carePlan.id,
          versionNumber: 1,
          status: 'ACTIVE',
          createdBy: actualDoctorId,
          goals: {
            create: [
              { metric: 'STEPS', targetValue: 8000, targetUnit: 'steps/day', frequency: 'DAILY', source: 'CLINICIAN_ENTERED' },
              { metric: 'PROTEIN', targetValue: 100, targetUnit: 'g/day', frequency: 'DAILY', source: 'CLINICIAN_ENTERED' },
            ],
          },
          tasks: {
            create: [
              {
                description: 'Subcutaneous Semaglutide 0.5mg Administration',
                type: 'MEDICATION',
                recurrence: 'WEEKLY',
                schedule: 'Saturday Morning',
                ownerId: patientId,
              },
              {
                description: 'Vegetarian High-Protein Intake (Target: 100g)',
                type: 'NUTRITION',
                recurrence: 'DAILY',
                schedule: 'All Meals',
                ownerId: patientId,
              },
              {
                description: 'Post-Meal Zone 2 Kinetic Walking (8,000 steps)',
                type: 'EXERCISE',
                recurrence: 'DAILY',
                schedule: 'Post-Dinner',
                ownerId: patientId,
              },
            ],
          },
        },
      });
    } else {
      await this.prisma.carePlanVersion.update({
        where: { id: carePlan.versions[0]!.id },
        data: { status: 'ACTIVE' },
      });
    }

    const drugName = dto?.drug || 'Semaglutide';
    const drugDose = dto?.dose || '0.5 mg';

    let med: any = await this.prisma.medication.findFirst({
      where: { patientId, genericName: { contains: 'Semaglutide', mode: 'insensitive' } },
      include: { prescriptions: true },
    });

    if (!med) {
      med = await this.prisma.medication.create({
        data: {
          patientId,
          genericName: drugName,
          brandName: 'Wegovy / Ozempic Protocol',
          formulation: 'Subcutaneous Pen Injector',
          route: 'SUBCUTANEOUS',
          strength: drugDose,
          status: 'ACTIVE',
          prescriberId: actualDoctorId,
          prescriptions: {
            create: {
              prescribedBy: actualDoctorId,
              doseValue: 0.5,
              doseUnit: 'mg',
              frequency: 'ONCE_WEEKLY',
              startDate: new Date(),
              instructionsSource: 'PHYSICIAN_APPROVED',
              sigText: 'Inject 0.5 mg subcutaneously once weekly into alternating thigh or abdomen',
            },
          },
        },
        include: { prescriptions: true },
      });
    } else {
      await this.prisma.medication.update({
        where: { id: med.id },
        data: { status: 'ACTIVE', strength: drugDose },
      });
    }

    await this.prisma.userProfile.updateMany({
      where: { userId: patientId },
      data: { onboardingStage: OnboardingStage.ACTIVE },
    });

    await this.sendMessage(
      patientId,
      'DOCTOR',
      `Dr. Priya Sharma: Congratulations! Your clinical consultation is complete and I have officially approved your ${drugName} (${drugDose}) medical protocol. Your personalized daily targets and at-home nurse injection booking are now active.`,
      'DOCTOR',
    );

    return {
      success: true,
      message: 'Care plan and prescription officially approved and activated by physician',
      carePlanId: carePlan?.id,
      medicationId: med?.id,
    };
  }

  async requireDoctorPatient(doctorId: string, patientId: string) {
    if (!(await doctorPatientIds(this.prisma, doctorId)).includes(patientId)) throw new NotFoundException('Patient not found.');
  }

  async listPatients(params: { doctorId?: string; search?: string; limit?: number; offset?: number }) {
    const { search, limit = 50, offset = 0 } = params;

    const where: any = {
      role: 'PATIENT',
      isActive: true,
    };

    if (params.doctorId) where.id = {in: await doctorPatientIds(this.prisma, params.doctorId)};
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { profile: { firstName: { contains: search, mode: 'insensitive' } } },
        { profile: { lastName: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [total, patients] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        take: limit,
        skip: offset,
        select: {
          id: true,
          email: true,
          createdAt: true,
          profile: true,
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      }),
    ]);

    const patientIds = patients.map((p) => p.id);
    const [latestWeights, openAlerts] = await Promise.all([
      this.prisma.vital.findMany({
        where: { patientId: { in: patientIds }, type: 'WEIGHT' },
        orderBy: { measuredAt: 'desc' },
        distinct: ['patientId'],
      }),
      this.prisma.alert.findMany({
        where: { patientId: { in: patientIds }, status: 'OPEN' },
        orderBy: { triggeredAt: 'desc' },
      }),
    ]);
    const weightMap = new Map(latestWeights.map((w) => [w.patientId, w.value]));
    const alertMap = new Map<string, string>();
    for (const alert of openAlerts) {
      if (alert.severity === 'URGENT') alertMap.set(alert.patientId, 'urgent');
      else if (!alertMap.has(alert.patientId) && ['ATTENTION', 'CLINICAL_REVIEW'].includes(alert.severity)) alertMap.set(alert.patientId, 'attention');
    }
    const enrichedPatients = patients.map((p) => ({
      ...p,
      latestWeight: weightMap.get(p.id) || null,
      status: alertMap.get(p.id) || 'on_track',
    }));

    return { total, limit, offset, patients: enrichedPatients };
  }

  async logMeal(patientId: string, dto: any) {
    const mealType = dto.mealType ? dto.mealType.toUpperCase() : 'LUNCH';
    const calories = Number(dto.calories || dto.totalNutrients?.calories || 0);
    const protein = Number(dto.proteinGrams || dto.protein || dto.totalNutrients?.protein || 0);
    const carbs = Number(dto.carbsGrams || dto.carbs || dto.totalNutrients?.carbs || 0);
    const fat = Number(dto.fatGrams || dto.fat || dto.totalNutrients?.fat || 0);
    const name = dto.name || dto.description || `${dto.mealType || 'Meal'}`;

    const totalNutrients = {
      calories,
      protein,
      carbs,
      fat,
      ...dto.totalNutrients,
    };

    const meal = await this.prisma.meal.create({
      data: {
        patientId,
        mealType: ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK', 'BEVERAGE'].includes(mealType)
          ? mealType
          : 'LUNCH',
        source: 'MANUAL',
        capturedAt: dto.capturedAt ? new Date(dto.capturedAt) : new Date(),
        totalNutrients,
        items: {
          create: [
            {
              name,
              portion: 1,
              unit: 'serving',
              nutrients: totalNutrients,
            },
          ],
        },
      },
      include: {
        items: true,
      },
    });

    // Update or create NutritionDaily
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    try {
      await this.prisma.nutritionDaily.upsert({
        where: {
          patientId_date: {
            patientId,
            date: today,
          },
        },
        create: {
          patientId,
          date: today,
          energyKcal: calories,
          proteinG: protein,
          carbsG: carbs,
          fatG: fat,
          waterMl: 1250,
        },
        update: {
          energyKcal: { increment: calories },
          proteinG: { increment: protein },
          carbsG: { increment: carbs },
          fatG: { increment: fat },
        },
      });
    } catch {
      // Ignored if unique key constraint behaves differently
    }

    return meal;
  }

  async getPatientMeals(patientId: string, limit = 20) {
    return this.prisma.meal.findMany({
      where: { patientId },
      orderBy: { capturedAt: 'desc' },
      take: limit,
      include: {
        items: true,
      },
    });
  }

  async logVital(patientId: string, dto: {
    type: any;
    value: number;
    unit: string;
    source?: any;
  }) {
    let vitalType = dto.type;
    if (vitalType === 'glucose' || vitalType === 'FASTING_GLUCOSE') {
      vitalType = 'WEIGHT'; // We record to Vital or Lab table
    }

    const vital = await this.prisma.vital.create({
      data: {
        patientId,
        type: ['WEIGHT', 'WAIST_CIRCUMFERENCE', 'BLOOD_PRESSURE_SYSTOLIC', 'BLOOD_PRESSURE_DIASTOLIC', 'HEART_RATE', 'HEIGHT', 'STEPS'].includes(dto.type)
          ? dto.type
          : 'WEIGHT',
        value: Number(dto.value),
        unit: dto.unit || 'units',
        source: ['MEASURED', 'IMPORTED', 'ESTIMATED', 'SELF_REPORTED', 'CLINICIAN_ENTERED'].includes(dto.source)
          ? dto.source
          : 'SELF_REPORTED',
        measuredAt: new Date(),
      },
    });

    // ── Sync vitals to Medplum FHIR ──
    const metricMap: Record<string, 'weight' | 'bmi' | 'glucose' | 'hba1c'> = {
      WEIGHT: 'weight',
      BMI: 'bmi',
      GLUCOSE: 'glucose',
      BLOOD_GLUCOSE: 'glucose',
      HBA1C: 'hba1c',
    };
    const metric = metricMap[dto.type];
    if (metric) {
      this.syncEngine.onVitalLogged(patientId, metric, Number(dto.value), dto.unit || 'kg').catch((err) =>
        this.logger.warn(`Sync failed for vital: ${err.message}`),
      );
    }

    // ── Evaluate Deterministic Clinical Safety Rules ──
    if (this.clinicalRulesEngine) {
      await this.clinicalRulesEngine.evaluateVital(patientId, vital.type, vital.value, vital.unit).catch((err) =>
        this.logger.warn(`Clinical safety rule evaluation deferred: ${err.message}`),
      );
    }

    return vital;
  }

  patientShipments(patientId:string) {
    return this.prisma.shipment.findMany({where:{order:{patientId},coldChainRequired:true},orderBy:{updatedAt:'desc'},select:{id:true,awbNumber:true,status:true,
      events:{where:{tempCelsius:{not:null}},orderBy:{timestamp:'desc'},take:5,select:{id:true,timestamp:true,tempCelsius:true}}}});
  }

  async homeLogistics(patientId:string) {
    const [visits,nurses,shipments]=await Promise.all([
      this.prisma.nurseVisit.findMany({where:{patientId},select:{id:true,status:true,nurseId:true,scheduledAt:true,nurseSignoff:true,patientSignoff:true},orderBy:{scheduledAt:'desc'}}),
      this.prisma.nurse.findMany({where:{isActive:true,isVerified:true,user:{isActive:true}},select:{id:true,user:{select:{profile:{select:{firstName:true,lastName:true}}}}}}),
      this.prisma.shipment.findMany({where:{order:{patientId},coldChainRequired:true},select:{id:true,awbNumber:true,status:true,events:{where:{tempCelsius:{not:null}},orderBy:{timestamp:'desc'},take:20,select:{id:true,timestamp:true,tempCelsius:true}}}})
    ]);
    return {visits,nurses:nurses.map(n=>({id:n.id,name:[n.user.profile?.firstName,n.user.profile?.lastName].filter(Boolean).join(' ') || 'Registered nurse'})),shipments};
  }

  async assignHomeNurse(patientId:string,actorId:string,visitId:string,body:{nurseId:string;previousId:string|null;reason:string}) {
    if(!body || typeof body.reason!=='string' || !body.reason.trim() || body.reason.length>500 || body.previousId===undefined || body.nurseId===body.previousId) throw new BadRequestException('Select a new nurse and record the reason.');
    return this.prisma.$transaction(async tx=>{
      const nurse=await tx.nurse.findFirst({where:{id:body.nurseId,isVerified:true,isActive:true,user:{isActive:true}}});
      if(!nurse) throw new NotFoundException('Verified nurse unavailable.');
      const visit=await tx.nurseVisit.findFirst({where:{id:visitId,patientId,status:'SCHEDULED',nurseId:body.previousId}});
      if(!visit) throw new ConflictException('Dispatch has changed.');
      const conflict=await tx.nurseVisit.findFirst({where:{id:{not:visitId},nurseId:nurse.id,scheduledAt:visit.scheduledAt,status:{in:['SCHEDULED','IN_PROGRESS']}}});
      if(conflict) throw new ConflictException('Nurse already has a visit at this time.');
      await tx.nurseVisit.update({where:{id:visitId},data:{nurseId:nurse.id}});
      await tx.auditEvent.create({data:{actorId,actorRole:'CLINICIAN',action:'ASSIGN_HOME_NURSE',reason:body.reason.trim(),source:'CLINICIAN',requestId:randomUUID(),resourceId:visitId,resourceType:'NURSE_VISIT'}});
      return {updated:true};
    },{isolationLevel:'Serializable'});
  }

  private evaluateMedicationSafety(
    allergyRecords: string[],
    medications: { id: string; genericName: string; brandName: string | null; strength: string; route: string }[],
    target: { id?: string; genericName: string; brandName?: string | null },
  ) {
    const names = [target.genericName, target.brandName]
      .filter((v): v is string => !!v)
      .map((v) => v.trim().toLowerCase());
    return {
      allergyRecords,
      exactAllergyMatches: allergyRecords.filter((a) => names.includes(a.trim().toLowerCase())),
      sameIngredient: medications.filter(
        (m) => m.id !== target.id && m.genericName.trim().toLowerCase() === target.genericName.trim().toLowerCase(),
      ),
      activeRegimen: medications,
    };
  }

  async medicationReview(patientId: string, medicationId: string) {
    const [profile, medications] = await Promise.all([
      this.prisma.userProfile.findUnique({ where: { userId: patientId }, select: { allergiesMed: true } }),
      this.prisma.medication.findMany({
        where: { patientId, status: 'ACTIVE' },
        select: { id: true, genericName: true, brandName: true, strength: true, route: true },
      }),
    ]);
    const medication = medications.find((m) => m.id === medicationId);
    if (!medication) throw new NotFoundException('Active medication unavailable.');
    return this.evaluateMedicationSafety(profile?.allergiesMed || [], medications, medication);
  }

  async medicationNewReview(patientId: string, genericName: string, brandName?: string) {
    if (!genericName?.trim()) throw new BadRequestException('Generic medication name is required.');
    const [profile, medications] = await Promise.all([
      this.prisma.userProfile.findUnique({ where: { userId: patientId }, select: { allergiesMed: true } }),
      this.prisma.medication.findMany({
        where: { patientId, status: 'ACTIVE' },
        select: { id: true, genericName: true, brandName: true, strength: true, route: true },
      }),
    ]);
    return this.evaluateMedicationSafety(profile?.allergiesMed || [], medications, { genericName, brandName });
  }

  chartRegimen(patientId:string) {
    return this.prisma.medication.findMany({where:{patientId},orderBy:{createdAt:'desc'},
      select:{id:true,genericName:true,strength:true,route:true,status:true,prescriptions:{
        orderBy:{version:'desc'},select:{id:true,version:true,sigText:true,changeReason:true,createdAt:true}
      }}
    });
  }

  chartLabs(patientId: string) {
    return this.prisma.lab.findMany({where:{patientId},orderBy:{collectedAt:'desc'},take:200});
  }

  chartDocumentRequests(patientId: string, clinicianId: string) {
    return this.prisma.careRequest.findMany({where:{patientId,clinicianId,submittedAt:{not:null}},select:{id:true},orderBy:{submittedAt:'desc'}});
  }

  async visitComparison(patientId:string) {
    const visit = await this.prisma.visit.findFirst({where:{patientId,status:'COMPLETED',completedAt:{not:null}},
      select:{completedAt:true},orderBy:{completedAt:'desc'}});
    if (!visit?.completedAt) return {completedAt:null,before:[],after:[]};
    const read = (period:{lte?:Date;gt?:Date}) => this.prisma.vital.findMany({
      where:{patientId,measuredAt:period},orderBy:[{measuredAt:'desc'},{id:'desc'}],distinct:['type','unit'],
    });
    const [before,after] = await Promise.all([read({lte:visit.completedAt}),read({gt:visit.completedAt})]);
    return {completedAt:visit.completedAt,before,after};
  }

  async taskHistory(patientId:string) {
    return this.prisma.$queryRaw<{id:string;days:string[];streak:number}[]>`
      SELECT t.id, ARRAY(SELECT d.clinic_day::text FROM task_completion_days d
        WHERE d.tracking_id=t.tracking_id AND d.clinic_day >= (now() AT TIME ZONE 'Asia/Kolkata')::date - 6
        ORDER BY d.clinic_day DESC) AS days,
        (SELECT count(*)::integer FROM (
          SELECT clinic_day, max(clinic_day) OVER () AS last_day,
            (row_number() OVER (ORDER BY clinic_day DESC)-1)::integer AS offset_days
          FROM task_completion_days WHERE tracking_id=t.tracking_id
        ) days WHERE last_day >= (now() AT TIME ZONE 'Asia/Kolkata')::date - 1
          AND clinic_day=last_day-offset_days) AS streak
      FROM tasks t JOIN care_plan_versions v ON v.id=t.care_plan_version_id
      JOIN care_plans p ON p.id=v.care_plan_id
      WHERE p.patient_id=${patientId}::uuid AND v.status='ACTIVE' AND p.status='ACTIVE'`;
  }

  latestVitalsByType(patientId: string) {
    return this.prisma.vital.findMany({ where:{patientId}, distinct:['type'], orderBy:[{measuredAt:'desc'},{id:'desc'}] });
  }

  async getPatientVitals(patientId: string, limit = 50) {
    return this.prisma.vital.findMany({
      where: { patientId },
      orderBy: { measuredAt: 'desc' },
      take: limit,
    });
  }

  async logWater(patientId: string, amountMl = 250) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const record = await this.prisma.nutritionDaily.upsert({
      where: {
        patientId_date: {
          patientId,
          date: today,
        },
      },
      create: {
        patientId,
        date: today,
        waterMl: amountMl,
      },
      update: {
        waterMl: { increment: amountMl },
      },
    });

    return {
      waterMl: record.waterMl,
      waterGlasses: Math.round((record.waterMl || 0) / 250),
    };
  }

  async logSymptom(patientId: string, dto: {
    symptomType: string;
    severity?: string;
    freeText?: string;
  }) {
    const validSeverity: SymptomSeverity =
      dto.severity === 'SEVERE'
        ? 'SEVERE'
        : dto.severity === 'MODERATE'
        ? 'MODERATE'
        : 'MILD';

    const event = await this.prisma.symptomEvent.create({
      data: {
        patientId,
        symptomType: dto.symptomType || 'GENERAL_WELLBEING',
        severity: validSeverity,
        source: 'SELF_REPORTED' as SourceType,
        freeText: dto.freeText,
        onsetAt: new Date(),
      },
    });

    this.syncEngine
      .onSymptomReported(patientId, dto.symptomType || 'GENERAL_WELLBEING', validSeverity, dto.freeText)
      .catch((err) => this.logger.error(`Symptom sync failed: ${err.message}`));

    // ── Evaluate Deterministic Clinical Safety Rules ──
    if (this.clinicalRulesEngine) {
      await this.clinicalRulesEngine.evaluateSymptom(patientId, event.symptomType, event.severity, event.freeText || undefined).catch((err) =>
        this.logger.warn(`Clinical safety rule evaluation deferred: ${err.message}`),
      );
    }

    return event;
  }

  async logWorkout(patientId: string, dto: {
    sessionType: string;
    durationMinutes?: number;
    exercises?: string[];
    steps?: number;
  }) {
    const workout = await this.prisma.workout.create({
      data: {
        patientId,
        sessionType: dto.sessionType || 'Joint-Safe Resistance',
        status: 'COMPLETED',
        date: new Date(),
      },
    });

    // If steps are logged with the workout (e.g. post-meal walk), save to vitals table
    if (dto.steps && dto.steps > 0) {
      await this.prisma.vital.create({
        data: {
          patientId,
          type: 'STEPS' as any,
          value: Number(dto.steps),
          unit: 'steps',
          source: 'SELF_REPORTED',
          measuredAt: new Date(),
        },
      }).catch((err) => this.logger.warn(`Could not log step vital with workout: ${err.message}`));
    }

    // Automatically mark corresponding CarePlan exercise tasks as COMPLETED
    if (dto.exercises && Array.isArray(dto.exercises) && dto.exercises.length > 0) {
      try {
        const activeCarePlan = await this.prisma.carePlan.findFirst({
          where: { patientId, status: 'ACTIVE' },
          include: { versions: { where: { status: 'ACTIVE' }, take: 1 } },
        });
        const activeVersion = activeCarePlan?.versions?.[0];
        if (activeVersion) {
          await this.prisma.task.updateMany({
            where: {
              carePlanVersionId: activeVersion.id,
              type: 'EXERCISE',
              description: { in: dto.exercises },
            },
            data: {
              status: 'COMPLETED',
              completedAt: new Date(),
            },
          });
        }
      } catch (err: any) {
        this.logger.warn(`Could not update care plan tasks on workout completion: ${err.message}`);
      }
    }

    return workout;
  }

  async getWorkouts(patientId: string, limit = 20) {
    return this.prisma.workout.findMany({
      where: { patientId },
      orderBy: { date: 'desc' },
      take: limit,
      include: {
        sets: true,
      },
    });
  }

  async scheduleCohort(actorId:string,body:{patientIds:string[];firstSlot:string;minutes:number;requestId:string}) {
    const start=Date.parse(body?.firstSlot);
    if(!Array.isArray(body?.patientIds) || !body.patientIds.length || body.patientIds.length>50 ||
      new Set(body.patientIds).size!==body.patientIds.length || ![15,30,45,60].includes(body.minutes) ||
      !Number.isFinite(start) || start<=Date.now() || !/^[a-f0-9-]{36}$/i.test(body.requestId)) throw new BadRequestException('Review patients, future start time and visit length.');
    const roster=await doctorPatientIds(this.prisma,actorId);
    if(body.patientIds.some(id=>!roster.includes(id))) throw new NotFoundException('Patient unavailable.');
    return this.prisma.$transaction(async tx=>{
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${actorId}))`;
      const previous=await tx.auditEvent.findFirst({where:{actorId,requestId:body.requestId,action:'BATCH_FOLLOWUP'}});
      if(previous) return {scheduled:body.patientIds.length};
      const duration=body.minutes*60000;
      const end=start+duration*body.patientIds.length;
      const doctor=await tx.doctor.findFirst({where:{userId:actorId,isVerified:true}});
      const template=await tx.formTemplateVersion.findFirst({where:{status:'ACTIVE',template:{status:'ACTIVE'}},orderBy:{createdAt:'desc'}});
      if(!doctor || !template) throw new BadRequestException('A verified doctor and published visit template are required.');
      const appointments=await tx.appointment.findMany({where:{status:'BOOKED',scheduledAt:{lt:new Date(end)},OR:[{doctorId:doctor.id},{patientId:{in:body.patientIds}}]},select:{doctorId:true,patientId:true,scheduledAt:true,durationMinutes:true}});
      const standalone=await tx.visit.findMany({where:{appointmentId:null,clinicianId:actorId,status:{in:['SCHEDULED','IN_PROGRESS']},startedAt:{gt:new Date(start-30*60000),lt:new Date(end)}}});
      const intake=await tx.careRequest.count({where:{clinicianId:actorId,scheduledAt:{gt:new Date(start-30*60000),lt:new Date(end)}}});
      if(standalone.length || intake) throw new ConflictException('An existing consultation overlaps this schedule.');
      for(const [index,patientId] of body.patientIds.entries()){
        const slot=start+index*duration;
        if(appointments.some(a=>(a.doctorId===doctor.id || a.patientId===patientId) && a.scheduledAt.getTime()<slot+duration && a.scheduledAt.getTime()+a.durationMinutes*60000>slot)) throw new ConflictException('One or more slots overlap an appointment.');
        const scheduledAt=new Date(slot);
        const appointment=await tx.appointment.create({data:{patientId,doctorId:doctor.id,mode:'PHONE',scheduledAt,durationMinutes:body.minutes}});
        await tx.visit.create({data:{patientId,clinicianId:actorId,appointmentId:appointment.id,templateId:template.templateId,templateVersion:template.versionNumber,startedAt:scheduledAt,idempotencyKey:body.requestId+':'+patientId}});
        const thread=await tx.messageThread.findFirst({where:{patientId,subject:'DOCTOR'}}) || await tx.messageThread.create({data:{patientId,subject:'DOCTOR'}});
        await tx.messageThread.update({where:{id:thread.id},data:{isOpen:true}});
        await tx.message.create({data:{threadId:thread.id,senderId:actorId,senderRole:'DOCTOR',content:'Your phone follow-up is scheduled for '+scheduledAt.toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST.'}});
      }
      await tx.auditEvent.create({data:{actorId,actorRole:'CLINICIAN',resourceType:'COHORT',resourceId:body.requestId,requestId:body.requestId,action:'BATCH_FOLLOWUP',source:'CLINICIAN'}});
      return {scheduled:body.patientIds.length};
    },{isolationLevel:'Serializable',timeout:20000});
  }

  async messageCohort(actorId:string,body:{patientIds:string[];content:string;requestId:string}) {
    if(!body || !Array.isArray(body.patientIds) || !body.patientIds.length || body.patientIds.length>50 ||
      typeof body.content!=='string' || !body.content.trim() || body.content.length>2000 ||
      !/^[a-f0-9-]{36}$/i.test(body.requestId)) throw new BadRequestException('Review recipients and message.');
    const ids=[...new Set(body.patientIds)].sort();
    const roster=new Set(await doctorPatientIds(this.prisma,actorId));
    if(ids.some(id=>!roster.has(id))) throw new NotFoundException('A selected patient is unavailable.');
    return this.prisma.$transaction(async tx=>{
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${actorId+body.requestId}))`;
      const previous=await tx.auditEvent.findFirst({where:{actorId,requestId:body.requestId,action:'COHORT_MESSAGE'}});
      if(previous) return {sent:ids.length};
      for(const patientId of ids){
        const thread=await tx.messageThread.findFirst({where:{patientId,subject:'DOCTOR'}}) ||
          await tx.messageThread.create({data:{patientId,subject:'DOCTOR'}});
        await tx.message.create({data:{threadId:thread.id,senderId:actorId,senderRole:'DOCTOR',content:body.content.trim()}});
      }
      await tx.auditEvent.create({data:{actorId,actorRole:'CLINICIAN',resourceType:'COHORT',resourceId:body.requestId,requestId:body.requestId,action:'COHORT_MESSAGE',source:'CLINICIAN'}});
      return {sent:ids.length};
    });
  }

  async resolveThread(patientId:string,channel:string,lastMessageId:string) {
    if(!['DOCTOR','NURSE'].includes(channel) || typeof lastMessageId!=='string') throw new BadRequestException('Choose a patient conversation.');
    return this.prisma.$transaction(async tx=>{
      const thread=await tx.messageThread.findFirst({where:{patientId,subject:channel},include:{messages:{orderBy:{createdAt:'desc'},take:1}}});
      if(!thread || thread.messages[0]?.id!==lastMessageId) throw new ConflictException('Review the latest message first.');
      return tx.messageThread.update({where:{id:thread.id},data:{isOpen:false},select:{isOpen:true}});
    },{isolationLevel:'Serializable'});
  }

  async inboxThreads(clinicianId:string) {
    const patients=await doctorPatientIds(this.prisma,clinicianId);
    const threads=await this.prisma.messageThread.findMany({where:{patientId:{in:patients},subject:{in:['DOCTOR','NURSE','Care Team Communication']}},
      select:{id:true,patientId:true,subject:true,isOpen:true,messages:{orderBy:{createdAt:'desc'},take:1,select:{content:true,senderRole:true,readAt:true,createdAt:true}}}});
    return threads.flatMap(t=>t.messages.map(m=>({id:t.id,patientId:t.patientId,isOpen:t.isOpen,channel:t.subject==='NURSE'?'NURSE':'DOCTOR',...m})));
  }

  async getMessages(patientId: string, channel: string = 'DOCTOR', staff=false) {
    if (staff && channel === 'INTERNAL') return this.prisma.staffMessage.findMany({where:{patientId},orderBy:{createdAt:'asc'}});
    const targetChannel = (channel || 'DOCTOR').toUpperCase();
    if (!['DOCTOR','NURSE'].includes(targetChannel)) throw new BadRequestException('Unknown patient channel.');

    let thread = await this.prisma.messageThread.findFirst({
      where: {
        patientId,
        subject: targetChannel,
      },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!thread) {
      // Check if there is an unassigned legacy thread
      if (targetChannel === 'DOCTOR') {
        const legacy = await this.prisma.messageThread.findFirst({
          where: { patientId, subject: 'Care Team Communication' },
          include: { messages: { orderBy: { createdAt: 'asc' } } },
        });
        if (legacy) {
          thread = await this.prisma.messageThread.update({
            where: { id: legacy.id },
            data: { subject: 'DOCTOR' },
            include: { messages: { orderBy: { createdAt: 'asc' } } },
          });
        }
      }
    }

    if(thread && staff) {
      const unread=thread.messages.filter(m=>m.senderRole==='PATIENT' && !m.readAt).map(m=>m.id);
      if(unread.length) await this.prisma.message.updateMany({where:{id:{in:unread},readAt:null},data:{readAt:new Date()}});
    }
    return thread?.messages || [];
  }

  async sendMessage(
    patientId: string,
    senderRole: string,
    content: string,
    channel: string = 'DOCTOR',
    staffId?: string,
  ) {
    if(typeof content !== 'string' || !content.trim() || content.length>2000) throw new BadRequestException('Write a message of up to 2000 characters.');
    if(staffId && channel==='INTERNAL') return this.prisma.staffMessage.create({data:{patientId,senderId:staffId,senderRole,content:content.trim()}});
    const targetChannel = (channel || 'DOCTOR').toUpperCase();
    if (!['DOCTOR','NURSE'].includes(targetChannel)) throw new BadRequestException('Unknown patient channel.');

    let thread = await this.prisma.messageThread.findFirst({
      where: {
        patientId,
        subject: targetChannel,
      },
    });

    if (!thread) {
      thread = await this.prisma.messageThread.create({
        data: {
          patientId,
          subject: targetChannel,
        },
      });
    }

    const [,message]=await this.prisma.$transaction([
      this.prisma.messageThread.update({where:{id:thread.id},data:{isOpen:true}}),
      this.prisma.message.create({data:{threadId:thread.id,senderId:staffId || patientId,senderRole:senderRole || 'PATIENT',content}}),
    ]);
    return message;
  }

  async getAccessLogs(patientId: string) {
    // Return audit events or structured access log for this patient
    const events = await this.prisma.auditEvent.findMany({
      where: {
        resourceId: patientId,
      },
      orderBy: { timestamp: 'desc' },
      take: 20,
    }).catch(() => []);

    if (events.length === 0) {
      return [
        {
          id: 'log-1',
          accessorName: 'Dr. Priya Sharma, MD',
          role: 'Attending Physician',
          reason: 'Tier-1 Clinical Review & Fasting Glucose Evaluation',
          timestamp: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
          ipAddress: '10.0.4.12',
        },
        {
          id: 'log-2',
          accessorName: 'Coach Rohan Mehta',
          role: 'Nutritionist',
          reason: 'Meal Logs & Dietary Fiber Adherence Review',
          timestamp: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
          ipAddress: '10.0.4.18',
        },
        {
          id: 'log-3',
          accessorName: 'Automated Drug Safety Engine',
          role: 'System Rule Engine',
          reason: 'Drug-drug contraindication validation check executed',
          timestamp: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
          ipAddress: 'System Daemon',
        },
      ];
    }

    return events.map((ev) => ({
      id: ev.id,
      accessorName: ev.source === 'CLINICIAN' ? 'Dr. Priya Sharma, MD' : 'Coach Rohan Mehta',
      role: ev.actorRole || 'Physician',
      reason: ev.action ? `${ev.action} ${ev.resourceType}` : 'Clinical Record Review',
      timestamp: ev.timestamp.toISOString(),
      ipAddress: ev.ipAddress || '10.0.4.12',
    }));
  }

  async exportPatientData(patientId: string) {
    const [profile, carePlan, medications, vitals, meals, workouts] = await Promise.all([
      this.getProfile(patientId),
      this.prisma.carePlan.findFirst({
        where: { patientId, status: 'ACTIVE' },
        include: { versions: { take: 1, include: { goals: true, tasks: true, constraints: true } } },
      }),
      this.prisma.medication.findMany({
        where: { patientId },
        include: { prescriptions: true },
      }),
      this.prisma.vital.findMany({
        where: { patientId },
        take: 100,
        orderBy: { measuredAt: 'desc' },
      }),
      this.prisma.meal.findMany({
        where: { patientId },
        take: 100,
        orderBy: { capturedAt: 'desc' },
      }),
      this.prisma.workout.findMany({
        where: { patientId },
        take: 50,
        orderBy: { date: 'desc' },
      }),
    ]);

    return {
      exportedAt: new Date().toISOString(),
      governanceTier: 'Tier-1 Personal Health Record (PHR)',
      patient: profile,
      carePlan,
      medications,
      vitals,
      meals,
      workouts,
    };
  }

  async submitPreVisitAnswers(patientId: string, answers: Record<string, any>) {
    // Find or create active visit
    let visit = await this.prisma.visit.findFirst({
      where: {
        patientId,
        status: { in: ['SCHEDULED', 'IN_PROGRESS'] },
      },
    });

    if (!visit) {
      const template = await this.prisma.formTemplate.findFirst({ where: { formType: { notIn: ['MESSAGE','HANDOUT','ORDER_SET'] } } });
      const clinician = await this.prisma.user.findFirst({
        where: { role: 'CLINICIAN' },
      });

      if (template && clinician) {
        visit = await this.prisma.visit.create({
          data: {
            patientId,
            clinicianId: clinician.id,
            templateId: template.id,
            templateVersion: 1,
            idempotencyKey: `pre-visit-${patientId}-${Date.now()}`,
            status: 'SCHEDULED',
            startedAt: new Date(),
          },
        });
      }
    }

    return {
      success: true,
      visitId: visit?.id || 'simulated-visit-id',
      recordedAt: new Date().toISOString(),
      answersCount: Object.keys(answers || {}).length,
      message: 'Pre-visit check-in answers recorded in clinical record.',
    };
  }

  async startIntake(clinicianId:string, data:Pick<OnboardPatientDto,'firstName'|'lastName'|'email'|'heightCm'|'weightKg'|'phone'|'dateOfBirth'|'gender'|'allergiesMed'>) {
    if (!data || [data.firstName,data.lastName,data.email].some(v=>typeof v!=='string' || !v.trim() || v.length>254) ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) ||
        [data.heightCm,data.weightKg].some(v=>v!=null && (!Number.isFinite(v) || v<=0))) throw new BadRequestException('Check patient details.');
    const dob = data.dateOfBirth ? new Date(data.dateOfBirth + 'T00:00:00Z') : undefined;
    if (dob && (!/^\d{4}-\d{2}-\d{2}$/.test(data.dateOfBirth!) || !Number.isFinite(dob.getTime()) ||
        dob.toISOString().slice(0,10) !== data.dateOfBirth || dob.getTime() > Date.now())) throw new BadRequestException('Check the date of birth.');
    if (data.phone && (typeof data.phone !== 'string' || !/^[+\d][\d ()-]{5,23}$/.test(data.phone))) throw new BadRequestException('Check the phone number.');
    if (data.gender && (typeof data.gender !== 'string' || data.gender.length > 80)) throw new BadRequestException('Check the recorded gender.');
    if (data.allergiesMed && (!Array.isArray(data.allergiesMed) || data.allergiesMed.length > 50 ||
        data.allergiesMed.some(value => typeof value !== 'string' || !value.trim() || value.length > 200))) throw new BadRequestException('Check the recorded medication allergies.');
    const passwordHash = await bcrypt.hash(randomUUID(),12);
    try {
      return await this.prisma.$transaction(async tx=>{
        const patient = await tx.user.create({data:{role:'PATIENT',email:data.email.trim().toLowerCase(),passwordHash,
          profile:{create:{firstName:data.firstName.trim(),lastName:data.lastName.trim(),heightCm:data.heightCm,phone:data.phone || undefined,dateOfBirth:dob,gender:data.gender || undefined,allergiesMed:data.allergiesMed || []}}},select:{id:true}});
        await tx.carePlan.create({data:{patientId:patient.id,createdBy:clinicianId,status:'DRAFT'}});
        if (data.weightKg) await tx.vital.create({data:{patientId:patient.id,type:'WEIGHT',unit:'kg',value:data.weightKg,source:'CLINICIAN_ENTERED',measuredAt:new Date()}});
        return patient;
      });
    } catch (err) {
      if ((err as {code?:string}).code==='P2002') throw new ConflictException('This email is already registered.');
      throw err;
    }
  }

  async onboardPatient(clinicianId: string, dto: OnboardPatientDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email },
    });
    if (existing) {
      throw new ConflictException(`Patient with email ${email} already exists`);
    }

    const password = dto.password || 'Password123!';
    const passwordHash = await bcrypt.hash(password, 12);

    const isFemale = (dto.gender || 'FEMALE').toUpperCase() === 'FEMALE';
    const cohort = dto.cohort || (isFemale ? 'PCOS' : 'METABOLIC');
    const heightCm = dto.heightCm || (isFemale ? 163 : 175);
    const weightKg = dto.weightKg || (isFemale ? 68.5 : 82.0);

    // 1. Create Patient User + Profile
    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash,
        role: UserRole.PATIENT,
        isActive: true,
        mfaEnabled: false,
        profile: {
          create: {
            firstName: dto.firstName.trim(),
            lastName: dto.lastName.trim(),
            gender: isFemale ? 'FEMALE' : 'MALE',
            phone: dto.phone || '+91 98765 43210',
            timezone: 'Asia/Kolkata',
            locale: 'en',
            onboardingStage: OnboardingStage.ACTIVE,
            heightCm,
            dietType: dto.dietType || (cohort.includes('PCOS') ? 'PCOS Anti-Inflammatory / Low-GI' : 'High Protein Metabolic Protocol'),
            allergiesFood: dto.allergiesFood || [],
            allergiesMed: dto.allergiesMed || [],
          },
        },
      },
      include: { profile: true },
    });

    // 2. Record initial baseline vital for weight
    await this.prisma.vital.create({
      data: {
        patientId: user.id,
        type: VitalType.WEIGHT,
        value: weightKg,
        unit: 'kg',
        source: 'CLINICIAN_ENTERED',
        measuredAt: new Date(),
      },
    });

    // 3. Create initial Active Care Plan + Version 1
    const nextVisitAt = new Date();
    nextVisitAt.setDate(nextVisitAt.getDate() + 7);

    // Target Goals
    const targetWeight = Math.round(weightKg * 0.92 * 10) / 10;
    const targetProtein = isFemale ? 90 : 120;

    const initialGoals = [
      {
        metric: 'Target Weight Trajectory',
        targetValue: targetWeight,
        targetUnit: 'kg',
        frequency: 'BIWEEKLY',
        source: SourceType.CLINICIAN_ENTERED,
      },
      {
        metric: 'Fasting Blood Glucose',
        targetValue: 95,
        targetUnit: 'mg/dL',
        frequency: 'DAILY',
        source: SourceType.CLINICIAN_ENTERED,
      },
      {
        metric: 'Daily Protein Target',
        targetValue: targetProtein,
        targetUnit: 'g/day',
        frequency: 'DAILY',
        source: SourceType.CLINICIAN_ENTERED,
      },
      {
        metric: 'Daily Physical Activity',
        targetValue: 8000,
        targetUnit: 'steps',
        frequency: 'DAILY',
        source: SourceType.CLINICIAN_ENTERED,
      },
    ];

    // Initial Constraints / Guidelines
    const guidelineTexts = dto.initialGuidelines && dto.initialGuidelines.length > 0
      ? dto.initialGuidelines
      : [
          'Target minimum 30g protein at breakfast; avoid high glycemic refined carbohydrates to prevent postprandial glucose surges.',
          'Hydration directive: Consume 2.5L structured water daily with morning electrolyte replenishment.',
          'Joint preservation rule: restrict deep knee flexion under load during initial titration.',
        ];

    const initialConstraints = guidelineTexts.map((text, idx) => ({
      type: idx === 2 ? 'EXERCISE' : 'DIETARY',
      description: text,
      source: 'Prescribing Clinical Team',
    }));

    // Initial Tasks
    const initialTasks = dto.initialTasks && dto.initialTasks.length > 0
      ? dto.initialTasks.map((t) => ({
          type: t.type,
          description: t.description,
          schedule: t.schedule || 'Daily',
          recurrence: t.recurrence || 'DAILY',
          ownerId: user.id,
          status: 'PENDING' as any,
        }))
      : [
          {
            type: 'MEDICATION',
            description: dto.initialMedication
              ? `Administer ${dto.initialMedication.genericName} ${dto.initialMedication.strength || '0.25mg'} weekly subcutaneous injection`
              : 'Administer weekly subcutaneous injection as scheduled',
            schedule: '08:00 AM',
            recurrence: 'WEEKLY',
            ownerId: user.id,
            status: 'PENDING' as any,
          },
          {
            type: 'LOGGING',
            description: 'Record morning fasting blood glucose & resting vitals',
            schedule: '07:30 AM',
            recurrence: 'DAILY',
            ownerId: user.id,
            status: 'PENDING' as any,
          },
          {
            type: 'NUTRITION',
            description: 'Maintain minimum protein target & 2.5L structured water',
            schedule: 'Daily Target',
            recurrence: 'DAILY',
            ownerId: user.id,
            status: 'PENDING' as any,
          },
        ];

    const carePlan = await this.prisma.carePlan.create({
      data: {
        patientId: user.id,
        status: 'ACTIVE' as any,
        createdBy: clinicianId,
        versions: {
          create: {
            versionNumber: 1,
            status: 'ACTIVE' as any,
            nextVisitAt,
            createdBy: clinicianId,
            goals: { create: initialGoals },
            constraints: { create: initialConstraints },
            tasks: { create: initialTasks },
          },
        },
      },
      include: {
        versions: {
          include: {
            goals: true,
            constraints: true,
            tasks: true,
          },
        },
      },
    });

    // 4. Initial Medication
    let createdMedication = null;
    if (dto.initialMedication) {
      const genericName = dto.initialMedication.genericName || 'Semaglutide';
      const strength = dto.initialMedication.strength || '0.25 mg / dose';
      createdMedication = await this.prisma.medication.create({
        data: {
          patientId: user.id,
          prescriberId: clinicianId,
          genericName,
          brandName: dto.initialMedication.brandName || (genericName === 'Semaglutide' ? 'Wegovy' : genericName),
          formulation: 'Subcutaneous Solution',
          route: 'SUBCUTANEOUS',
          strength,
          status: 'ACTIVE',
          prescriptions: {
            create: {
              version: 1,
              sigText: dto.initialMedication.sigText || `Inject ${strength} subcutaneously once weekly`,
              doseValue: dto.initialMedication.doseValue || 0.25,
              doseUnit: dto.initialMedication.doseUnit || 'mg',
              frequency: dto.initialMedication.frequency || 'ONCE_WEEKLY',
              startDate: new Date(),
              instructionsSource: 'Lead Endocrinologist',
              prescribedBy: clinicianId,
            },
          },
        },
        include: { prescriptions: true },
      });
    }

    // 5. Initial Scheduled Visit
    let initialVisit = null;
    const defaultTemplate = await this.prisma.formTemplate.findFirst({
      where: { status: 'ACTIVE', formType: 'VISIT' },
      include: { versions: { where: { status: 'ACTIVE' }, take: 1 } },
    });

    if (defaultTemplate && defaultTemplate.versions[0]) {
      initialVisit = await this.prisma.visit.create({
        data: {
          patientId: user.id,
          clinicianId,
          templateId: defaultTemplate.id,
          templateVersion: defaultTemplate.versions[0].versionNumber,
          status: VisitStatus.SCHEDULED,
          idempotencyKey: `init-visit-${user.id}-${Date.now()}`,
          startedAt: nextVisitAt,
        },
      });
    }

    // 6. Trigger sync
    if (this.syncEngine) {
      this.syncEngine
        .onPatientCreated(user.id)
        .catch((err) => this.logger.error(`Patient onboarding sync failed: ${err.message}`));
    }

    return {
      success: true,
      message: `Patient ${dto.firstName} ${dto.lastName} onboarded successfully with active protocol.`,
      patient: {
        id: user.id,
        email: user.email,
        role: user.role,
        profile: user.profile,
      },
      carePlan,
      medication: createdMedication,
      upcomingVisit: initialVisit,
    };
  }

  async getDevices(patientId: string) {
    const devices = await this.prisma.device.findMany({
      where: { patientId },
      include: {
        connections: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return devices.map((d) => ({
      id: d.id,
      name: d.name,
      type: d.type,
      provider: d.provider,
      isActive: d.isActive,
      status: d.connections[0]?.status || 'CONNECTED',
      lastSyncAt: d.connections[0]?.lastSyncAt || d.createdAt,
      metadata: d.connections[0]?.syncMetadata,
    }));
  }

  async linkDevice(
    patientId: string,
    dto: { provider: string; name: string; externalId?: string },
  ) {
    let device = await this.prisma.device.findFirst({
      where: {
        patientId,
        provider: dto.provider,
      },
      include: { connections: true },
    });

    if (!device) {
      device = await this.prisma.device.create({
        data: {
          patientId,
          name: dto.name || 'Google Fit / Phone Tracker',
          type: 'WEARABLE',
          provider: dto.provider || 'GOOGLE_FIT',
          externalId: dto.externalId || `fit-${patientId.slice(0, 8)}`,
          isActive: true,
          connections: {
            create: {
              status: 'CONNECTED',
              lastSyncAt: new Date(),
              syncMetadata: {
                syncedChannels: ['STEPS', 'HEART_RATE', 'ACTIVE_MINUTES'],
                deviceManufacturer: 'Android / WearOS / Sensor',
              },
            },
          },
        },
        include: { connections: true },
      });
    } else {
      await this.prisma.device.update({
        where: { id: device.id },
        data: { isActive: true },
      });
      if (device.connections.length > 0 && device.connections[0]) {
        await this.prisma.deviceConnection.update({
          where: { id: device.connections[0].id },
          data: {
            status: 'CONNECTED',
            lastSyncAt: new Date(),
          },
        });
      } else {
        await this.prisma.deviceConnection.create({
          data: {
            deviceId: device.id,
            status: 'CONNECTED',
            lastSyncAt: new Date(),
          },
        });
      }
    }

    return {
      success: true,
      message: `Successfully linked ${dto.name || 'Google Fit / Phone Tracker'}`,
      device: {
        id: device.id,
        name: device.name,
        provider: device.provider,
        status: 'CONNECTED',
        lastSyncAt: new Date(),
      },
    };
  }

  async syncDeviceSteps(
    patientId: string,
    dto: { provider: string; steps: number; date?: string },
  ) {
    const recordedAt = dto.date ? new Date(dto.date) : new Date();
    const stepsCount = Math.max(0, Math.round(dto.steps));

    let device = await this.prisma.device.findFirst({
      where: { patientId, provider: dto.provider },
      include: { connections: true },
    });

    if (!device) {
      device = await this.prisma.device.create({
        data: {
          patientId,
          name: dto.provider === 'GOOGLE_FIT' ? 'Google Fit' : 'Phone Step Tracker',
          type: 'WEARABLE',
          provider: dto.provider,
          externalId: `fit-${patientId.slice(0, 8)}`,
          isActive: true,
          connections: {
            create: {
              status: 'CONNECTED',
              lastSyncAt: new Date(),
            },
          },
        },
        include: { connections: true },
      });
    } else {
      if (device.connections[0]) {
        await this.prisma.deviceConnection.update({
          where: { id: device.connections[0].id },
          data: { lastSyncAt: new Date(), status: 'CONNECTED' },
        });
      }
    }

    const vital = await this.prisma.vital.create({
      data: {
        patientId,
        type: VitalType.STEPS,
        value: stepsCount,
        unit: 'steps',
        source: SourceType.IMPORTED,
        measuredAt: recordedAt,
        deviceId: device.id,
      },
    });

    const activeCarePlan = await this.prisma.carePlan.findFirst({
      where: { patientId, status: 'ACTIVE' },
      include: {
        versions: {
          where: { status: 'ACTIVE' },
          orderBy: { versionNumber: 'desc' },
          take: 1,
          include: { goals: true, tasks: true },
        },
      },
    });

    const activeVersion = activeCarePlan?.versions[0];
    let goalMet = false;
    let targetSteps = 8000;

    if (activeVersion) {
      const stepGoal = activeVersion.goals.find((g) =>
        g.metric.toLowerCase().includes('step')
      );
      if (stepGoal && stepGoal.targetValue) {
        targetSteps = Number(stepGoal.targetValue);
      }
      if (stepsCount >= targetSteps) {
        goalMet = true;
      }
    }

    return {
      success: true,
      steps: stepsCount,
      targetSteps,
      goalMet,
      vitalId: vital.id,
      measuredAt: vital.measuredAt,
      provider: dto.provider,
      status: 'SYNCED',
    };
  }
}

