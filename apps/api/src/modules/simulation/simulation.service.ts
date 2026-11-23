import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { SyncEngineService } from '../sync/sync-engine.service';
import {
  UserRole,
  OnboardingStage,
  CarePlanStatus,
  TaskStatus,
  VitalType,
  SourceType,
  AlertSeverity,
  AlertStatus,
  MedicationStatus,
  MedicationEventStatus,
  VisitStatus,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

export interface SimulatedCohortProfile {
  email: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string; // YYYY-MM-DD
  gender: 'MALE' | 'FEMALE';
  condition: string;
  dietType: string;
  activityLevel: 'SEDENTARY' | 'LIGHT' | 'MODERATE' | 'ACTIVE';
  heightCm: number;
  baselineWeightKg: number;
  currentWeightKg: number;
  dailyStepTarget: number;
  medicationName: string;
  medicationStrength: string;
  protocolName: string;
  protocolExercises: string[];
  status: 'on_track' | 'attention' | 'urgent';
  statusLabel: string;
  hba1c: string;
  bp: string;
  adherenceRate: number;
  alert?: {
    severity: AlertSeverity;
    title: string;
    description: string;
    actionText: string;
  };
}

export const SYNTHEA_CLINICAL_COHORT: SimulatedCohortProfile[] = [
  {
    email: 'aarav.patel@example.com',
    firstName: 'Aarav',
    lastName: 'Patel',
    dateOfBirth: '1988-06-15',
    gender: 'MALE',
    condition: 'Metabolic Syndrome · GLP-1 Supervised',
    dietType: 'VEGETARIAN',
    activityLevel: 'MODERATE',
    heightCm: 175.5,
    baselineWeightKg: 96.2,
    currentWeightKg: 88.5,
    dailyStepTarget: 8000,
    medicationName: 'Semaglutide (Wegovy)',
    medicationStrength: '0.5mg',
    protocolName: 'GLP-1 Muscle Defense™ Regimen',
    protocolExercises: [
      'Wall-Assisted Squats (Knee <90°)',
      'Seated Resistance Band Rows',
      'Isometric Glute Bridges',
      'Standing Dumbbell Bicep Curls',
    ],
    status: 'on_track',
    statusLabel: 'Optimal Response',
    hba1c: '6.3%',
    bp: '122/78',
    adherenceRate: 94,
    alert: {
      severity: AlertSeverity.INFORMATIONAL,
      title: 'Target Step Milestone Achieved (7-Day Consistency)',
      description: 'Aarav has hit >8,000 daily steps for 6 of the last 7 days. Muscle defense protocol adherence is 94%.',
      actionText: 'Reinforce active compliance in next care team message.',
    },
  },
  {
    email: 'priya.nair@example.com',
    firstName: 'Priya',
    lastName: 'Nair',
    dateOfBirth: '1994-03-22',
    gender: 'FEMALE',
    condition: 'PCOS · Insulin Resistance & Adiposity',
    dietType: 'LOW_GLYCEMIC',
    activityLevel: 'LIGHT',
    heightCm: 162.0,
    baselineWeightKg: 81.4,
    currentWeightKg: 74.2,
    dailyStepTarget: 9000,
    medicationName: 'Metformin ER + Myo-Inositol',
    medicationStrength: '1000mg',
    protocolName: 'PCOS Insulin-Sensitizing Metabolic Circuit',
    protocolExercises: [
      'Post-Meal Brisk Walks (15 min)',
      'Core Dead-Bugs & Pelvic Stabilization',
      'Resistance Band Romanian Deadlifts',
      'Stationary Cycle Zone 2',
    ],
    status: 'on_track',
    statusLabel: 'Insulin Sensitizing',
    hba1c: '5.8%',
    bp: '118/74',
    adherenceRate: 91,
    alert: {
      severity: AlertSeverity.INFORMATIONAL,
      title: 'Post-Prandial Glycemic Disposal On Track',
      description: 'Patient consistently logging 15-minute walks within 30 minutes of lunch and dinner.',
      actionText: 'Review next week fasting insulin lab request.',
    },
  },
  {
    email: 'vikram.malhotra@example.com',
    firstName: 'Vikram',
    lastName: 'Malhotra',
    dateOfBirth: '1968-11-04',
    gender: 'MALE',
    condition: 'Post-Cardiac Rehab Phase II · Essential HTN',
    dietType: 'MEDITERRANEAN_DASH',
    activityLevel: 'MODERATE',
    heightCm: 178.0,
    baselineWeightKg: 91.5,
    currentWeightKg: 84.1,
    dailyStepTarget: 7000,
    medicationName: 'Metoprolol Succinate + Lisinopril',
    medicationStrength: '25mg / 10mg',
    protocolName: 'Cardiac Rehabilitation Phase II Protocol',
    protocolExercises: [
      'Supervised Zone 2 Treadmill Walk (RPE 11-13)',
      'Seated Cable / Band Row (Light Resistance)',
      'Leg Press Machine (Light 40% 1RM)',
      '4-7-8 Parasympathetic Recovery Breathwork',
    ],
    status: 'attention',
    statusLabel: 'BP Exertion Check',
    hba1c: '5.9%',
    bp: '138/88',
    adherenceRate: 82,
    alert: {
      severity: AlertSeverity.ATTENTION,
      title: 'Elevated Post-Workout Systolic Pressure (142 mmHg)',
      description: 'Vikram logged systolic blood pressure >140 mmHg following yesterday evening resistance session.',
      actionText: 'Evaluate current beta-blocker timing and ensure 5-minute cooldown breathing.',
    },
  },
  {
    email: 'sunita.rao@example.com',
    firstName: 'Sunita',
    lastName: 'Rao',
    dateOfBirth: '1962-08-19',
    gender: 'FEMALE',
    condition: 'Bilateral Knee Osteoarthritis · Joint Preservation',
    dietType: 'ANTI_INFLAMMATORY',
    activityLevel: 'LIGHT',
    heightCm: 158.0,
    baselineWeightKg: 76.5,
    currentWeightKg: 71.0,
    dailyStepTarget: 6000,
    medicationName: 'Celecoxib PRN + Collagen Peptides',
    medicationStrength: '100mg',
    protocolName: 'Hinge Health Joint-Safe Physical Therapy',
    protocolExercises: [
      'Quad Sets & Straight Leg Raises',
      'Seated Band Scapular Rows',
      'Standing Supported Calf Raises',
      'Clamshell Hip Rotation',
    ],
    status: 'on_track',
    statusLabel: 'Joint Safe Directive',
    hba1c: '5.7%',
    bp: '124/80',
    adherenceRate: 89,
  },
  {
    email: 'kavita.desai@example.com',
    firstName: 'Kavita',
    lastName: 'Desai',
    dateOfBirth: '1982-01-29',
    gender: 'FEMALE',
    condition: 'Post-Bariatric Surgery Graduated Mobilization',
    dietType: 'HIGH_PROTEIN_BARIATRIC',
    activityLevel: 'LIGHT',
    heightCm: 167.0,
    baselineWeightKg: 114.0,
    currentWeightKg: 89.5,
    dailyStepTarget: 5000,
    medicationName: 'Bariatric Multivitamin + Ursodiol',
    medicationStrength: '300mg',
    protocolName: 'Post-Bariatric Surgery Graduated Mobilization',
    protocolExercises: [
      'Diaphragmatic Expansion & Deep Breathing',
      'Corridor Walking (Low Impact)',
      'Seated Heel Raises (DVT Prevention)',
      'Supine Knee-to-Chest Gentle Stretch',
    ],
    status: 'urgent',
    statusLabel: 'Hydration Deficit Alert',
    hba1c: '5.4%',
    bp: '108/68',
    adherenceRate: 68,
    alert: {
      severity: AlertSeverity.URGENT,
      title: 'Rapid Weight Drop Velocity & Sub-optimal Fluid Intake',
      description: 'Kavita logged <1.2L water daily for 3 consecutive days with 2.1kg weight drop. High dehydration risk post-gastric bypass.',
      actionText: 'Nurse Ananya phone dispatch recommended today to evaluate oral electrolyte tolerance.',
    },
  },
  {
    email: 'rajesh.kumar@example.com',
    firstName: 'Rajesh',
    lastName: 'Kumar',
    dateOfBirth: '1973-05-14',
    gender: 'MALE',
    condition: 'Type 2 Diabetes Mellitus · Dyslipidemia',
    dietType: 'LOW_CARB_DIABETIC',
    activityLevel: 'MODERATE',
    heightCm: 172.0,
    baselineWeightKg: 93.2,
    currentWeightKg: 86.2,
    dailyStepTarget: 10000,
    medicationName: 'Empagliflozin + Metformin',
    medicationStrength: '10mg / 1000mg',
    protocolName: 'Insulin Sensitivity Enhancement & Glucose Disposal',
    protocolExercises: [
      'Immediate Post-Meal 12-min Walk',
      'Goblet Squats (Light Load / Bodyweight)',
      'Resistance Band Pull-Aparts',
      'Step-Ups on Low Platform',
    ],
    status: 'on_track',
    statusLabel: 'Euglycemic Trend',
    hba1c: '6.8%',
    bp: '126/82',
    adherenceRate: 92,
  },
  {
    email: 'ananya.sen@example.com',
    firstName: 'Ananya',
    lastName: 'Sen',
    dateOfBirth: '1997-09-11',
    gender: 'FEMALE',
    condition: 'Postpartum Gestational Follow-up · Core Stabilization',
    dietType: 'WHOLE_FOOD_MEDITERRANEAN',
    activityLevel: 'MODERATE',
    heightCm: 165.0,
    baselineWeightKg: 73.0,
    currentWeightKg: 65.2,
    dailyStepTarget: 7500,
    medicationName: 'Prenatal Multivitamin + Choline',
    medicationStrength: 'Standard',
    protocolName: 'Core Stabilization & Lumbo-Pelvic Rehab',
    protocolExercises: [
      'Dead Bug (Transverse Abdominis Activation)',
      'Bird Dog Quadruped Spinal Balance',
      'Pallof Anti-Rotation Band Press',
      'Modified McGill Curl-Up & Side Plank',
    ],
    status: 'on_track',
    statusLabel: 'Pelvic Core Active',
    hba1c: '5.2%',
    bp: '116/72',
    adherenceRate: 95,
  },
  {
    email: 'devendra.joshi@example.com',
    firstName: 'Devendra',
    lastName: 'Joshi',
    dateOfBirth: '1957-02-18',
    gender: 'MALE',
    condition: 'Geriatric Sarcopenia & Fall Risk Mitigation',
    dietType: 'HIGH_PROTEIN_ELDERLY',
    activityLevel: 'LIGHT',
    heightCm: 168.0,
    baselineWeightKg: 74.0,
    currentWeightKg: 68.4,
    dailyStepTarget: 5500,
    medicationName: 'Vitamin D3 + Calcium Citrate + Whey',
    medicationStrength: '60000 IU / 500mg',
    protocolName: 'Geriatric Balance & Fall Prevention Protocol',
    protocolExercises: [
      'Single Leg Stance (Near Wall / Counter)',
      'Tandem Walking (Heel-to-Toe Line)',
      'Chair Sit-to-Stand Functional Transfers',
      'Supported Toe & Heel Raises',
    ],
    status: 'attention',
    statusLabel: 'Balance Directive',
    hba1c: '6.1%',
    bp: '132/84',
    adherenceRate: 79,
    alert: {
      severity: AlertSeverity.ATTENTION,
      title: 'Tandem Stance Repetition Under-Target',
      description: 'Patient logged balance protocol 2x this week (target is 4x). Fall risk assessment scheduled.',
      actionText: 'Send gentle balance reminder with video reference.',
    },
  },
];

@Injectable()
export class SimulationService {
  private readonly logger = new Logger(SimulationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly syncEngine?: SyncEngineService,
  ) {}

  /**
   * Status of the simulation engine & database fidelity
   */
  async getSimulationStatus() {
    const [
      totalPatients,
      totalVitals,
      totalWorkouts,
      totalLabs,
      totalAlerts,
      totalVisits,
    ] = await Promise.all([
      this.prisma.user.count({ where: { role: UserRole.PATIENT, isActive: true } }),
      this.prisma.vital.count(),
      this.prisma.workout.count(),
      this.prisma.lab.count(),
      this.prisma.alert.count(),
      this.prisma.visit.count(),
    ]);

    return {
      engine: 'Synthea FHIR R4 Longitudinal Simulator',
      version: '1.4.0',
      status: totalPatients >= 5 ? 'ACTIVE_LONGITUDINAL' : 'INITIAL_SEED',
      metrics: {
        totalPatients,
        totalVitals,
        totalWorkouts,
        totalLabs,
        totalAlerts,
        totalVisits,
        cohortCount: SYNTHEA_CLINICAL_COHORT.length,
        longitudinalSpanDays: 30,
      },
      cohorts: SYNTHEA_CLINICAL_COHORT.map((c) => ({
        name: `${c.firstName} ${c.lastName}`,
        email: c.email,
        condition: c.condition,
        status: c.status,
        adherenceRate: c.adherenceRate,
        dailyStepTarget: c.dailyStepTarget,
      })),
    };
  }

  /**
   * Main entry point: Generates 30-day realistic clinical longitudinal histories
   * for the complete 8-patient Synthea cohort.
   */
  async seedLongitudinalSimulation(spanDays = 30) {
    this.logger.log(`Starting Synthea longitudinal simulation for ${spanDays} days...`);
    const defaultPasswordHash = await bcrypt.hash('Password123!', 10);

    // Retrieve or establish primary clinician Dr. Priya Sharma
    let clinician = await this.prisma.user.findFirst({
      where: { email: 'dr.priya@apexcare.com' },
    });
    if (!clinician) {
      clinician = await this.prisma.user.create({
        data: {
          email: 'dr.priya@apexcare.com',
          passwordHash: defaultPasswordHash,
          role: UserRole.CLINICIAN,
          mfaEnabled: true,
          profile: {
            create: {
              firstName: 'Priya',
              lastName: 'Sharma',
              timezone: 'Asia/Kolkata',
              locale: 'en',
              onboardingStage: OnboardingStage.ACTIVE,
            },
          },
        },
      });
    }

    const clinicianId = clinician.id;
    const now = new Date();
    const createdPatients: any[] = [];
    let vitalsInserted = 0;
    let workoutsInserted = 0;
    let labsInserted = 0;
    let alertsInserted = 0;

    for (const cohort of SYNTHEA_CLINICAL_COHORT) {
      // 1. Upsert Patient User & Profile
      let patient = await this.prisma.user.findUnique({
        where: { email: cohort.email },
        include: { profile: true },
      });

      if (!patient) {
        patient = await this.prisma.user.create({
          data: {
            email: cohort.email,
            passwordHash: defaultPasswordHash,
            role: UserRole.PATIENT,
            mfaEnabled: false,
            profile: {
              create: {
                firstName: cohort.firstName,
                lastName: cohort.lastName,
                dateOfBirth: new Date(cohort.dateOfBirth),
                gender: cohort.gender,
                phone: '+9198765432' + Math.floor(10 + Math.random() * 89),
                timezone: 'Asia/Kolkata',
                locale: 'en',
                onboardingStage: OnboardingStage.ACTIVE,
                heightCm: cohort.heightCm,
                dietType: cohort.condition,
                activityLevel: cohort.activityLevel,
                cuisinePrefs: [cohort.dietType],
                equipmentAccess: ['RESISTANCE_BANDS', 'YOGA_MAT'],
              },
            },
          },
          include: { profile: true },
        });
      } else {
        await this.prisma.userProfile.update({
          where: { userId: patient.id },
          data: {
            firstName: cohort.firstName,
            lastName: cohort.lastName,
            dietType: cohort.condition,
            activityLevel: cohort.activityLevel,
            heightCm: cohort.heightCm,
            cuisinePrefs: [cohort.dietType],
          },
        });
      }

      const patientId = patient.id;
      createdPatients.push({ id: patientId, email: cohort.email, name: `${cohort.firstName} ${cohort.lastName}` });

      // 2. Active Care Plan & Protocol Tasks
      let carePlan = await this.prisma.carePlan.findFirst({
        where: { patientId, status: CarePlanStatus.ACTIVE },
        include: { versions: { where: { status: CarePlanStatus.ACTIVE }, take: 1 } },
      });

      if (!carePlan) {
        carePlan = await this.prisma.carePlan.create({
          data: {
            patientId,
            status: CarePlanStatus.ACTIVE,
            createdBy: clinicianId,
            versions: {
              create: {
                versionNumber: 1,
                status: CarePlanStatus.ACTIVE,
                createdBy: clinicianId,
                nextVisitAt: new Date(now.getTime() + 14 * 24 * 3600 * 1000),
                instructions: {
                  create: {
                    text: `Prescribed: ${cohort.protocolName}. Target ${cohort.dailyStepTarget.toLocaleString()} steps daily with verified joint-safe limits.`,
                    source: 'CLINICIAN_PRESCRIBED',
                    version: '1.0',
                  },
                },
                constraints: {
                  create: {
                    type: 'exercise',
                    description: 'Limit knee flexion to joint-safe thresholds; prioritize eccentric resistance.',
                    source: 'CLINICAL_PROTOCOL',
                  },
                },
              },
            },
          },
          include: { versions: true },
        });
      }

      const activeVersionId = carePlan.versions[0]?.id;

      // Seed 4 daily tasks if needed
      if (activeVersionId) {
        const existingTasks = await this.prisma.task.count({ where: { carePlanVersionId: activeVersionId } });
        if (existingTasks === 0) {
          const taskData = [
            {
              type: 'EXERCISE',
              description: cohort.protocolExercises[0] || 'Joint-Safe Resistance Session',
              schedule: 'Morning · 08:30 AM',
              recurrence: 'DAILY',
            },
            {
              type: 'EXERCISE',
              description: `Daily Step Target: ${cohort.dailyStepTarget.toLocaleString()} steps`,
              schedule: 'Throughout Day',
              recurrence: 'DAILY',
            },
            {
              type: 'MEDICATION',
              description: `Administer ${cohort.medicationName} (${cohort.medicationStrength})`,
              schedule: 'Morning with food',
              recurrence: 'DAILY',
            },
            {
              type: 'NUTRITION',
              description: `Hydration: 2.5L structured water & minimum ${cohort.gender === 'FEMALE' ? '85g' : '110g'} protein`,
              schedule: 'Daily Target',
              recurrence: 'DAILY',
            },
          ];

          for (const t of taskData) {
            await this.prisma.task.create({
              data: {
                carePlanVersionId: activeVersionId,
                type: t.type,
                description: t.description,
                schedule: t.schedule,
                recurrence: t.recurrence,
                ownerId: patientId,
                status: TaskStatus.COMPLETED,
                completedAt: new Date(now.getTime() - 2 * 3600 * 1000),
              },
            });
          }
        }
      }

      // 3. Connect a primary simulated wearable device (OHS stream)
      let device = await this.prisma.device.findFirst({
        where: { patientId, isActive: true },
      });
      if (!device) {
        const providerName = cohort.gender === 'MALE' ? 'WHOOP' : 'APPLE_HEALTH';
        device = await this.prisma.device.create({
          data: {
            patientId,
            provider: providerName,
            name: providerName === 'WHOOP' ? 'WHOOP 4.0 Strap' : 'Apple Watch Series 9',
            type: 'WEARABLE',
            isActive: true,
            connections: {
              create: {
                status: 'CONNECTED',
                lastSyncAt: new Date(),
                syncMetadata: { engine: 'open-health-sync', mode: 'LONGITUDINAL_STREAM' },
              },
            },
          },
        });
      }

      // 4. Clean out old synthetic vitals for idempotency if requested, or populate missing days
      const existingVitalsCount = await this.prisma.vital.count({ where: { patientId } });
      if (existingVitalsCount < spanDays * 2) {
        // Generate daily longitudinal vitals for the past spanDays
        const weightLossStep = (cohort.baselineWeightKg - cohort.currentWeightKg) / spanDays;

        for (let dayOffset = spanDays; dayOffset >= 0; dayOffset--) {
          const dayDate = new Date(now);
          dayDate.setDate(dayDate.getDate() - dayOffset);
          dayDate.setHours(8, 30, 0, 0);

          // Realistic circadian step calculation: weekends higher, occasional low rest day
          const dayOfWeek = dayDate.getDay();
          const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
          const variance = (Math.sin(dayOffset * 1.5) * 0.15) + ((Math.random() - 0.5) * 0.1);
          let steps = Math.round(cohort.dailyStepTarget * (1 + variance));
          if (isWeekend) steps = Math.round(steps * 1.15);
          if (dayOffset === 4) steps = Math.round(cohort.dailyStepTarget * 0.65); // 1 rest day

          // Ingest daily step total
          await this.prisma.vital.create({
            data: {
              patientId,
              type: VitalType.STEPS,
              value: Math.max(3200, steps),
              unit: 'steps',
              source: SourceType.IMPORTED,
              deviceId: device.id,
              measuredAt: dayDate,
            },
          });
          vitalsInserted++;

          // Ingest daily heart rate
          const hrVariance = Math.round((Math.sin(dayOffset * 0.8) * 4) + ((Math.random() - 0.5) * 3));
          const baseHr = cohort.gender === 'MALE' ? 68 : 72;
          await this.prisma.vital.create({
            data: {
              patientId,
              type: VitalType.HEART_RATE,
              value: baseHr + hrVariance,
              unit: 'bpm',
              source: SourceType.IMPORTED,
              deviceId: device.id,
              measuredAt: dayDate,
            },
          });
          vitalsInserted++;

          // Weight recorded weekly (every 7 days)
          if (dayOffset % 7 === 0 || dayOffset === 0) {
            const simulatedWeight = Number(
              (cohort.baselineWeightKg - (spanDays - dayOffset) * weightLossStep + (Math.random() * 0.4 - 0.2)).toFixed(1)
            );
            await this.prisma.vital.create({
              data: {
                patientId,
                type: VitalType.WEIGHT,
                value: simulatedWeight,
                unit: 'kg',
                source: SourceType.IMPORTED,
                deviceId: device.id,
                measuredAt: dayDate,
              },
            });
            vitalsInserted++;

            // Weekly Body Composition (BIA)
            const fatMass = Number((simulatedWeight * 0.28).toFixed(1));
            const leanMass = Number((simulatedWeight - fatMass).toFixed(1));
            await this.prisma.bodyComposition.create({
              data: {
                patientId,
                leanMassKg: leanMass,
                fatMassKg: fatMass,
                fatPercent: Number(((fatMass / simulatedWeight) * 100).toFixed(1)),
                method: 'BIA',
                source: SourceType.IMPORTED,
                measuredAt: dayDate,
              },
            }).catch(() => null);
          }

          // Blood pressure recorded every 4 days
          if (dayOffset % 4 === 0 || dayOffset === 0) {
            const bpParts = cohort.bp.split('/').map(Number);
            const baseSys = bpParts[0] || 120;
            const baseDia = bpParts[1] || 80;
            const sys = Math.round(baseSys + (Math.sin(dayOffset) * 3) + (Math.random() * 4 - 2));
            const dia = Math.round(baseDia + (Math.sin(dayOffset) * 2) + (Math.random() * 3 - 1.5));

            await this.prisma.vital.createMany({
              data: [
                {
                  patientId,
                  type: VitalType.BLOOD_PRESSURE_SYSTOLIC,
                  value: sys,
                  unit: 'mmHg',
                  source: SourceType.IMPORTED,
                  deviceId: device.id,
                  measuredAt: dayDate,
                },
                {
                  patientId,
                  type: VitalType.BLOOD_PRESSURE_DIASTOLIC,
                  value: dia,
                  unit: 'mmHg',
                  source: SourceType.IMPORTED,
                  deviceId: device.id,
                  measuredAt: dayDate,
                },
              ],
            });
            vitalsInserted += 2;
          }
        }
      }

      // 5. Seed Past Workouts Ledger (12-16 completed sessions)
      const existingWorkouts = await this.prisma.workout.count({ where: { patientId } });
      if (existingWorkouts < 10) {
        for (let w = 15; w >= 1; w--) {
          const workoutDate = new Date(now);
          workoutDate.setDate(workoutDate.getDate() - w * 2);
          workoutDate.setHours(17, 30, 0, 0);

          const workout = await this.prisma.workout.create({
            data: {
              patientId,
              sessionType: cohort.protocolName,
              status: 'COMPLETED',
              date: workoutDate,
            },
          });
          workoutsInserted++;

          // Add exercise sets
          for (let s = 1; s <= 3; s++) {
            await this.prisma.exerciseSet.create({
              data: {
                workoutId: workout.id,
                exerciseId: uuidv4(),
                setNo: s,
                reps: 12,
                loadKg: cohort.gender === 'MALE' ? 14.0 : 8.0,
                durationS: 45,
                rpe: 7.0,
                completed: true,
              },
            }).catch(() => null);
          }
        }
      }

      // 6. Seed Longitudinal Labs (Baseline vs Recent Progress)
      const existingLabs = await this.prisma.lab.count({ where: { patientId } });
      if (existingLabs === 0) {
        const baselineDate = new Date(now.getTime() - 90 * 24 * 3600 * 1000);
        const recentDate = new Date(now.getTime() - 5 * 24 * 3600 * 1000);

        const currentA1c = parseFloat(cohort.hba1c.replace('%', ''));
        const baselineA1c = Number((currentA1c + 1.2).toFixed(1));

        const labsToCreate = [
          // Baseline (90 days ago)
          { testName: 'HbA1c', value: baselineA1c, unit: '%', referenceMin: 4.0, referenceMax: 5.6, collectedAt: baselineDate },
          { testName: 'Fasting Blood Glucose', value: 142.0, unit: 'mg/dL', referenceMin: 70.0, referenceMax: 99.0, collectedAt: baselineDate },
          { testName: 'Total Cholesterol', value: 218.0, unit: 'mg/dL', referenceMin: 125.0, referenceMax: 200.0, collectedAt: baselineDate },
          { testName: 'Triglycerides', value: 184.0, unit: 'mg/dL', referenceMin: 50.0, referenceMax: 150.0, collectedAt: baselineDate },
          { testName: 'hs-CRP (Inflammation)', value: 3.8, unit: 'mg/L', referenceMin: 0.0, referenceMax: 1.0, collectedAt: baselineDate },
          // Recent Follow-Up (5 days ago)
          { testName: 'HbA1c', value: currentA1c, unit: '%', referenceMin: 4.0, referenceMax: 5.6, collectedAt: recentDate },
          { testName: 'Fasting Blood Glucose', value: 98.0, unit: 'mg/dL', referenceMin: 70.0, referenceMax: 99.0, collectedAt: recentDate },
          { testName: 'Total Cholesterol', value: 172.0, unit: 'mg/dL', referenceMin: 125.0, referenceMax: 200.0, collectedAt: recentDate },
          { testName: 'Triglycerides', value: 118.0, unit: 'mg/dL', referenceMin: 50.0, referenceMax: 150.0, collectedAt: recentDate },
          { testName: 'hs-CRP (Inflammation)', value: 0.9, unit: 'mg/L', referenceMin: 0.0, referenceMax: 1.0, collectedAt: recentDate },
        ];

        for (const lab of labsToCreate) {
          await this.prisma.lab.create({
            data: {
              patientId,
              testName: lab.testName,
              value: lab.value,
              unit: lab.unit,
              referenceMin: lab.referenceMin,
              referenceMax: lab.referenceMax,
              source: SourceType.IMPORTED,
              collectedAt: lab.collectedAt,
            },
          });
          labsInserted++;
        }
      }

      // 7. Seed Clinical Safety Alert if defined
      if (cohort.alert) {
        const existingAlert = await this.prisma.alert.findFirst({
          where: { patientId, title: cohort.alert.title },
        });
        if (!existingAlert) {
          await this.prisma.alert.create({
            data: {
              patientId,
              severity: cohort.alert.severity,
              status: AlertStatus.OPEN,
              title: cohort.alert.title,
              description: cohort.alert.description,
              patientActionText: cohort.alert.actionText,
              triggeredAt: new Date(now.getTime() - Math.floor(Math.random() * 24 * 3600 * 1000)),
            },
          });
          alertsInserted++;
        }
      }

      // 8. Seed Doctor Consultation Message Thread
      let thread = await this.prisma.messageThread.findFirst({
        where: { patientId },
        include: { messages: true },
      });
      if (!thread) {
        thread = await this.prisma.messageThread.create({
          data: {
            patientId,
            subject: 'Rebuild Up Clinical Care Team Consultation',
          },
          include: { messages: true },
        });
      }

      if (thread.messages.length === 0) {
        await this.prisma.message.createMany({
          data: [
            {
              threadId: thread.id,
              senderId: clinicianId,
              senderRole: 'CLINICIAN',
              content: `Hello ${cohort.firstName}, welcome to Rebuild Up. I have formulated your ${cohort.protocolName} with strict joint-safety limits. Please log your morning fasting vitals daily.`,
              createdAt: new Date(now.getTime() - 7 * 24 * 3600 * 1000),
            },
            {
              threadId: thread.id,
              senderId: patientId,
              senderRole: 'PATIENT',
              content: `Thank you Dr. Priya. The resistance band routines feel very safe on my knees. I have connected my wearable tracker via Open Health Sync.`,
              createdAt: new Date(now.getTime() - 6 * 24 * 3600 * 1000),
            },
            {
              threadId: thread.id,
              senderId: clinicianId,
              senderRole: 'CLINICIAN',
              content: `Excellent progress on your daily step consistency. Your latest HbA1c lab shows remarkable metabolic improvement. Keep up the high protein adherence!`,
              createdAt: new Date(now.getTime() - 2 * 24 * 3600 * 1000),
            },
          ],
        });
      }
    }

    this.logger.log(
      `Longitudinal simulation complete: ${createdPatients.length} patients, ${vitalsInserted} vitals, ${workoutsInserted} workouts, ${labsInserted} labs, ${alertsInserted} alerts.`
    );

    // Optional: notify bi-directional sync engine
    if (this.syncEngine) {
      this.syncEngine.syncAllPlatformData().catch((err) =>
        this.logger.warn(`Platform sync post-simulation deferred: ${err.message}`)
      );
    }

    return {
      success: true,
      message: 'Longitudinal clinical history successfully generated & synchronized',
      patients: createdPatients,
      summary: {
        totalPatientsSeeded: createdPatients.length,
        vitalsInserted,
        workoutsInserted,
        labsInserted,
        alertsInserted,
        spanDays,
      },
    };
  }

  /**
   * Live Simulator Tick: Advances real-time telemetry by adding live wearable steps
   * and heart rate readings for Aarav Patel.
   */
  async simulateLiveTick(patientEmail = 'aarav.patel@example.com') {
    const patient = await this.prisma.user.findUnique({
      where: { email: patientEmail },
      include: { profile: true },
    });
    if (!patient) return { success: false, message: 'Patient not found' };

    const now = new Date();
    const stepIncrement = Math.round(450 + Math.random() * 400);
    const hrSample = Math.round(68 + Math.random() * 12);

    // Record live step vital
    const stepVital = await this.prisma.vital.create({
      data: {
        patientId: patient.id,
        type: VitalType.STEPS,
        value: stepIncrement,
        unit: 'steps',
        source: SourceType.IMPORTED,
        measuredAt: now,
      },
    });

    // Record live HR vital
    const hrVital = await this.prisma.vital.create({
      data: {
        patientId: patient.id,
        type: VitalType.HEART_RATE,
        value: hrSample,
        unit: 'bpm',
        source: SourceType.IMPORTED,
        measuredAt: now,
      },
    });

    return {
      success: true,
      patient: `${patient.profile?.firstName} ${patient.profile?.lastName}`,
      addedSteps: stepIncrement,
      currentHeartRate: hrSample,
      timestamp: now.toISOString(),
    };
  }

  /**
   * Cleans up synthetic cohort if requested, keeping primary admin & user
   */
  async resetSimulation() {
    const keepEmails = ['dr.priya@apexcare.com', 'coach.rohan@apexcare.com', 'iaishwaryabajpai@gmail.com', 'aarav.patel@example.com'];
    const syntheticUsers = await this.prisma.user.findMany({
      where: {
        role: UserRole.PATIENT,
        email: { notIn: keepEmails },
      },
      select: { id: true },
    });

    const ids = syntheticUsers.map((u) => u.id);
    if (ids.length > 0) {
      // 1. Delete exercise sets before workouts
      const workouts = await this.prisma.workout.findMany({
        where: { patientId: { in: ids } },
        select: { id: true },
      });
      const workoutIds = workouts.map((w) => w.id);
      if (workoutIds.length > 0) {
        await this.prisma.exerciseSet.deleteMany({ where: { workoutId: { in: workoutIds } } });
      }
      await this.prisma.workout.deleteMany({ where: { patientId: { in: ids } } });

      // 2. Delete messages before message threads
      const threads = await this.prisma.messageThread.findMany({
        where: { patientId: { in: ids } },
        select: { id: true },
      });
      const threadIds = threads.map((t) => t.id);
      if (threadIds.length > 0) {
        await this.prisma.message.deleteMany({ where: { threadId: { in: threadIds } } });
      }
      await this.prisma.messageThread.deleteMany({ where: { patientId: { in: ids } } });

      // 3. Delete care plan versions, tasks, goals, instructions before care plans
      const carePlans = await this.prisma.carePlan.findMany({
        where: { patientId: { in: ids } },
        select: { id: true },
      });
      const carePlanIds = carePlans.map((c) => c.id);
      if (carePlanIds.length > 0) {
        const versions = await this.prisma.carePlanVersion.findMany({
          where: { carePlanId: { in: carePlanIds } },
          select: { id: true },
        });
        const versionIds = versions.map((v) => v.id);
        if (versionIds.length > 0) {
          await this.prisma.task.deleteMany({ where: { carePlanVersionId: { in: versionIds } } });
          await this.prisma.goal.deleteMany({ where: { carePlanVersionId: { in: versionIds } } });
          await this.prisma.carePlanConstraint.deleteMany({ where: { carePlanVersionId: { in: versionIds } } });
          await this.prisma.carePlanInstruction.deleteMany({ where: { carePlanVersionId: { in: versionIds } } });
          await this.prisma.carePlanVersion.deleteMany({ where: { id: { in: versionIds } } });
        }
        await this.prisma.carePlan.deleteMany({ where: { id: { in: carePlanIds } } });
      }

      // 4. Delete devices & connections
      const devices = await this.prisma.device.findMany({
        where: { patientId: { in: ids } },
        select: { id: true },
      });
      const deviceIds = devices.map((d) => d.id);
      if (deviceIds.length > 0) {
        await this.prisma.deviceConnection.deleteMany({ where: { deviceId: { in: deviceIds } } });
        await this.prisma.device.deleteMany({ where: { id: { in: deviceIds } } });
      }

      // 5. Delete vitals, labs, alerts, body compositions
      await this.prisma.vital.deleteMany({ where: { patientId: { in: ids } } });
      await this.prisma.bodyComposition.deleteMany({ where: { patientId: { in: ids } } });
      await this.prisma.lab.deleteMany({ where: { patientId: { in: ids } } });
      await this.prisma.alert.deleteMany({ where: { patientId: { in: ids } } });

      // 6. Delete profiles and users
      await this.prisma.userProfile.deleteMany({ where: { userId: { in: ids } } });
      await this.prisma.user.deleteMany({ where: { id: { in: ids } } });
    }

    return { success: true, deletedPatientsCount: ids.length };
  }
}
