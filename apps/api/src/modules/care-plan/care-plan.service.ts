import { doctorPatientIds } from '../patient/doctor-patients';
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  Optional,
} from '@nestjs/common';
import { CarePlanStatus, SourceType, TaskStatus, OnboardingStage } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { SyncEngineService } from '../sync/sync-engine.service';

export interface CreateGoalDto {
  metric: string;
  targetValue: number;
  targetUnit: string;
  frequency: string;
  source: SourceType;
}

export interface CreateTaskDto {
  type: string;
  description: string;
  schedule?: string;
  recurrence?: string;
  ownerId: string;
  dueAt?: string;
}

export interface CreateConstraintDto {
  type: string;
  description: string;
  source: string;
}

export interface CreateInstructionDto {
  text: string;
  source: string;
  version?: string;
}

export interface CreateCarePlanDto {
  patientId: string;
  nextVisitAt?: string;
  goals: CreateGoalDto[];
  tasks: CreateTaskDto[];
  constraints?: CreateConstraintDto[];
  instructions?: CreateInstructionDto[];
}

export interface UpdateCarePlanVersionDto {
  nextVisitAt?: string;
  goals: CreateGoalDto[];
  tasks: CreateTaskDto[];
  constraints?: CreateConstraintDto[];
  instructions?: CreateInstructionDto[];
}

// ─── Clinical Movement Protocol Library (10 Distinct Protocols) ─────────────
export const MOVEMENT_PROTOCOL_LIBRARY = [
  {
    id: 'glp1-muscle-defense',
    name: 'GLP-1 Muscle Defense Protocol',
    specialty: 'Metabolic / Obesity Medicine',
    duration: '28 min',
    kneeFlexionLimit: '<90°',
    dailyStepTarget: 8000,
    description: 'Preserve lean mass during GLP-1 induced weight loss. Resistance-biased, low-impact circuit.',
    exercises: [
      { name: 'Seated Resistance Band Rows', prescription: '3 sets × 12 reps · 60s rest · Joint-Safe' },
      { name: 'Isometric Wall Sit Hold', prescription: '3 sets × 30s · Full muscle activation' },
      { name: 'Standing Dumbbell Bicep Curls', prescription: '3 sets × 10 reps · Slow eccentric 3s' },
      { name: 'Glute Bridges (Banded)', prescription: '4 sets × 15 reps · Hip extension focus' },
      { name: 'Lateral Band Walks', prescription: '3 sets × 12 steps each way · Hip abductor activation' },
    ],
  },
  {
    id: 'pcos-metabolic-circuit',
    name: 'PCOS Metabolic Sensitization Circuit',
    specialty: 'Endocrinology / Gynecology',
    duration: '35 min',
    kneeFlexionLimit: '<85°',
    dailyStepTarget: 9000,
    description: 'Insulin sensitivity enhancement via high-frequency moderate resistance and Zone 2 cardio bursts.',
    exercises: [
      { name: 'Bodyweight Squats (Partial Range)', prescription: '4 sets × 15 reps · Knee guard <85°' },
      { name: 'Dumbbell Romanian Deadlifts', prescription: '3 sets × 12 reps · Hip hinge pattern' },
      { name: 'Stationary Cycle Zone 2 (10 min)', prescription: '10 min · HR 60-70% max · Glucose disposal' },
      { name: 'Resistance Band Shoulder Press', prescription: '3 sets × 12 reps · Overhead safe' },
      { name: 'Plank Holds (Forearm)', prescription: '3 sets × 40s · Core stabilization' },
    ],
  },
  {
    id: 'hinge-joint-rehab',
    name: 'Hinge Health Joint Rehabilitation',
    specialty: 'Physical Therapy / Orthopedics',
    duration: '22 min',
    kneeFlexionLimit: '<60°',
    dailyStepTarget: 6000,
    description: 'Evidence-based graded exercise therapy for knee and hip OA. Gentle progressive loading with biofeedback.',
    exercises: [
      { name: 'Quad Sets (Seated)', prescription: '3 sets × 20 reps · Knee extension against table' },
      { name: 'Straight Leg Raises', prescription: '3 sets × 15 reps · Hip flexor & quad strengthening' },
      { name: 'Ankle Pumps & Circles', prescription: '2 sets × 30 reps · Vascular & joint mobility' },
      { name: 'Clamshell Hip Rotation', prescription: '3 sets × 15 reps each · Gluteus medius' },
      { name: 'Seated Marching (Knee Lifts)', prescription: '3 sets × 20 alternating · Functional mobility' },
    ],
  },
  {
    id: 'bariatric-post-op',
    name: 'Post-Bariatric Surgery Recovery Protocol',
    specialty: 'Bariatric Surgery / Physical Medicine',
    duration: '18 min',
    kneeFlexionLimit: '<70°',
    dailyStepTarget: 5000,
    description: 'Safe graduated mobilization post-bariatric surgery. Starts week 4 post-op with zero-impact movements.',
    exercises: [
      { name: 'Deep Breathing & Diaphragmatic Expansion', prescription: '5 min · 5 breaths/min · Core activation' },
      { name: 'Gentle Walking (Corridors)', prescription: '10 min total · 2 sessions/day · Flat surface only' },
      { name: 'Seated Heel Raises', prescription: '3 sets × 15 reps · DVT prevention' },
      { name: 'Supine Knee-to-Chest Stretch', prescription: '3 sets × 20s each leg · Hip flexor mobility' },
      { name: 'Upper Body Range of Motion (Shoulder Rolls)', prescription: '3 sets × 10 reps · Prevent shoulder contracture' },
    ],
  },
  {
    id: 'geriatric-balance',
    name: 'Geriatric Balance & Fall Prevention',
    specialty: 'Geriatrics / Physical Therapy',
    duration: '25 min',
    kneeFlexionLimit: '<80°',
    dailyStepTarget: 5500,
    description: 'Multi-modal balance training to reduce fall risk in adults 65+. Combines proprioception, lower body strength, and gait training.',
    exercises: [
      { name: 'Single Leg Stance (Near Wall)', prescription: '3 sets × 30s each leg · Progress to no support' },
      { name: 'Tandem Walking (Heel-Toe)', prescription: '3 × 6m · Eyes open then closed progression' },
      { name: 'Sit-to-Stand Chair Exercise', prescription: '3 sets × 10 reps · Functional lower body' },
      { name: 'Side-Stepping with Band Resistance', prescription: '3 sets × 10 steps each direction' },
      { name: 'Toe & Heel Raises (Standing)', prescription: '3 sets × 15 reps · Balance + calf strength' },
    ],
  },
  {
    id: 'insulin-sensitivity',
    name: 'Insulin Sensitivity Enhancement Circuit',
    specialty: 'Endocrinology / Diabetes Medicine',
    duration: '30 min',
    kneeFlexionLimit: '<90°',
    dailyStepTarget: 10000,
    description: 'Post-prandial glucose management through structured movement. Walk after each meal + resistance training 3x/week.',
    exercises: [
      { name: 'Post-Meal 10-min Walk', prescription: 'Daily · Within 30 min of each meal · Flat terrain' },
      { name: 'Goblet Squat (Light Load)', prescription: '4 sets × 12 reps · Major glucose uptake muscle group' },
      { name: 'Resistance Band Pull-Aparts', prescription: '3 sets × 15 reps · Upper back posture' },
      { name: 'Step-Ups on Low Platform', prescription: '3 sets × 10 each leg · Functional leg drive' },
      { name: 'Dumbbell Farmers Carry (Light)', prescription: '3 rounds × 20m · Metabolic conditioning' },
    ],
  },
  {
    id: 'cardiac-rehab',
    name: 'Cardiac Rehabilitation Phase II Protocol',
    specialty: 'Cardiology / Cardiac Rehab',
    duration: '40 min',
    kneeFlexionLimit: '<90°',
    dailyStepTarget: 7000,
    description: 'Structured aerobic + light resistance protocol for post-cardiac event recovery. HR-monitored, RPE 10-13/20.',
    exercises: [
      { name: 'Treadmill Walk (Supervised Zone 2)', prescription: '20 min · HR 50-70% max · RPE 10-12' },
      { name: 'Seated Cable Row (Light)', prescription: '3 sets × 12 reps · Upper back · No straining' },
      { name: 'Leg Press Machine (Low Load)', prescription: '3 sets × 15 reps · 40% 1RM max' },
      { name: 'Stretching & Cool-Down', prescription: '10 min · Full body stretch · Parasympathetic recovery' },
      { name: 'Breathing Exercises (4-7-8)', prescription: '5 min · Post-workout HRV recovery' },
    ],
  },
  {
    id: 'core-stabilization',
    name: 'Core Stabilization & Postural Correction',
    specialty: 'Physical Therapy / Sports Medicine',
    duration: '25 min',
    kneeFlexionLimit: '<90°',
    dailyStepTarget: 7500,
    description: 'Deep core activation and spinal stability for chronic low back pain, diastasis recti, and postural dysfunction.',
    exercises: [
      { name: 'Dead Bug Exercise', prescription: '3 sets × 8 each side · Transverse abdominis activation' },
      { name: 'Bird Dog (Quadruped)', prescription: '3 sets × 10 each side · Lumbar stabilizer recruitment' },
      { name: 'Pallof Press (Cable/Band)', prescription: '3 sets × 12 reps · Anti-rotation core strength' },
      { name: 'McGill Curl-Up (Modified)', prescription: '3 sets × 10 reps · Spinal flexion safe' },
      { name: 'Hip Flexor Stretch (Kneeling)', prescription: '3 sets × 30s each · Iliopsoas lengthening' },
    ],
  },
  {
    id: 'pelvic-floor-rehab',
    name: 'Pelvic Floor Rehabilitation Protocol',
    specialty: 'Urogynecology / Women\'s Health',
    duration: '20 min',
    kneeFlexionLimit: '<90°',
    dailyStepTarget: 6500,
    description: 'Targeted pelvic floor muscle rehabilitation for incontinence, prolapse, and post-partum recovery. Coordinated breathing-movement.',
    exercises: [
      { name: 'Kegel Contractions (Graded)', prescription: '3 sets × 10 reps · 10s hold · Pelvic floor activation' },
      { name: 'Diaphragmatic Breathing with Core', prescription: '5 min · 360° expansion · Pelvic floor coordination' },
      { name: 'Supine Hip Abduction', prescription: '3 sets × 15 reps · Hip stabilizer without pelvic strain' },
      { name: 'Glute Bridges (Light)', prescription: '3 sets × 12 reps · Posterior chain + pelvic floor synergy' },
      { name: 'Child\'s Pose Hip Stretch', prescription: '3 × 30s · Pelvic floor release and recovery' },
    ],
  },
  {
    id: 'hiit-metabolic-boost',
    name: 'HIIT Metabolic Boost (Advanced)',
    specialty: 'Sports Medicine / Performance',
    duration: '35 min',
    kneeFlexionLimit: '<90°',
    dailyStepTarget: 12000,
    description: 'High-intensity interval training for metabolically healthy patients seeking accelerated fat loss with cardiovascular conditioning.',
    exercises: [
      { name: 'Battle Rope Slams (30s on / 30s off)', prescription: '6 rounds · Full body explosive power' },
      { name: 'Box Step-Ups (No Jump)', prescription: '4 sets × 12 each leg · Lower body power' },
      { name: 'Medicine Ball Slam', prescription: '4 sets × 10 reps · Core & upper body power' },
      { name: 'Rowing Machine Sprint', prescription: '8 × 200m sprints · 90s rest · Aerobic capacity' },
      { name: 'TRX Suspended Rows', prescription: '4 sets × 12 reps · Upper body pulling strength' },
    ],
  },
  {
    id: 'thyroid-fatigue',
    name: 'Hypothyroid Fatigue Management Protocol',
    specialty: 'Endocrinology / Internal Medicine',
    duration: '20 min',
    kneeFlexionLimit: '<90°',
    dailyStepTarget: 5000,
    description: 'Gentle, energy-conserving movement for hypothyroid patients experiencing fatigue, muscle weakness, and low motivation.',
    exercises: [
      { name: 'Gentle Yoga Sun Salutation (Modified)', prescription: '3 rounds · Low energy demands · Stretching priority' },
      { name: 'Resistance Band Seated Rows', prescription: '3 sets × 10 reps · Minimal exertion, maximal activation' },
      { name: 'Gentle Walking (Morning Sunlight)', prescription: '15 min · Circadian rhythm & serotonin support' },
      { name: 'Light Foam Rolling (Full Body)', prescription: '10 min · Myofascial release · Muscle fatigue recovery' },
      { name: 'Relaxation Breath-work (Box Breathing)', prescription: '5 min · Parasympathetic nervous system reset' },
    ],
  },
  {
    id: 'sleep-apnea-pulmonary',
    name: 'Sleep Apnea & Pulmonary Conditioning',
    specialty: 'Pulmonology / Sleep Medicine',
    duration: '28 min',
    kneeFlexionLimit: '<90°',
    dailyStepTarget: 7000,
    description: 'Targeted respiratory muscle training combined with aerobic conditioning to improve AHI and lung capacity in OSA patients.',
    exercises: [
      { name: 'Inspiratory Muscle Training (IMT Device)', prescription: '30 breaths · Threshold 30% PImax · 2x/day' },
      { name: 'Low-Intensity Cycling (Indoor Bike)', prescription: '20 min · HR 55-65% max · Steady state' },
      { name: 'Prone Respiratory Expansion', prescription: '3 sets × 5 breaths · Posterior lung zone expansion' },
      { name: 'Seated Core Activation (Breathing Focus)', prescription: '3 sets × 15s · Diaphragm + transverse abs' },
      { name: 'Pursed Lip Breathing Walk', prescription: '10 min · Inhale 2s / exhale 4s · Exertional dyspnea control' },
    ],
  },
];

@Injectable()
export class CarePlanService {
  private readonly logger = new Logger(CarePlanService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Optional() private readonly syncEngine?: SyncEngineService,
  ) {}

  getProtocolLibrary() {
    return MOVEMENT_PROTOCOL_LIBRARY;
  }

  async getPatientActiveCarePlan(patientId: string) {
    const carePlan = await this.prisma.carePlan.findFirst({
      where: {
        patientId,
        status: CarePlanStatus.ACTIVE,
      },
      include: {
        versions: {
          orderBy: { versionNumber: 'desc' },
          take: 1,
          include: {
            goals: true,
            tasks: true,
            constraints: true,
            instructions: true,
          },
        },
      },
    });

    return carePlan;
  }

  async getCarePlanById(id: string) {
    const carePlan = await this.prisma.carePlan.findUnique({
      where: { id },
      include: {
        versions: {
          orderBy: { versionNumber: 'desc' },
          include: {
            goals: true,
            tasks: true,
            constraints: true,
            instructions: true,
          },
        },
      },
    });

    if (!carePlan) {
      throw new NotFoundException('Care plan not found');
    }

    return carePlan;
  }

  async createCarePlan(userId: string, dto: CreateCarePlanDto) {
    // 1. Check if patient exists
    const patient = await this.prisma.user.findUnique({
      where: { id: dto.patientId },
    });
    if (!patient) {
      throw new NotFoundException('Patient not found');
    }

    // 2. Supersede any existing active care plan
    await this.prisma.carePlan.updateMany({
      where: {
        patientId: dto.patientId,
        status: CarePlanStatus.ACTIVE,
      },
      data: {
        status: CarePlanStatus.SUPERSEDED,
      },
    });

    // 3. Create care plan with version 1
    const carePlan = await this.prisma.carePlan.create({
      data: {
        patientId: dto.patientId,
        status: CarePlanStatus.ACTIVE,
        createdBy: userId,
        versions: {
          create: {
            versionNumber: 1,
            status: CarePlanStatus.ACTIVE,
            nextVisitAt: dto.nextVisitAt ? new Date(dto.nextVisitAt) : null,
            createdBy: userId,
            goals: {
              create: dto.goals.map((g) => ({
                metric: g.metric,
                targetValue: g.targetValue,
                targetUnit: g.targetUnit,
                frequency: g.frequency,
                source: g.source,
              })),
            },
            tasks: {
              create: dto.tasks.map((t) => ({
                type: t.type,
                description: t.description,
                schedule: t.schedule,
                recurrence: t.recurrence,
                ownerId: t.ownerId,
                dueAt: t.dueAt ? new Date(t.dueAt) : null,
                status: TaskStatus.PENDING,
              })),
            },
            constraints: dto.constraints?.length
              ? {
                  create: dto.constraints.map((c) => ({
                    type: c.type,
                    description: c.description,
                    source: c.source,
                  })),
                }
              : undefined,
            instructions: dto.instructions?.length
              ? {
                  create: dto.instructions.map((i) => ({
                    text: i.text,
                    source: i.source,
                    version: i.version || '1.0',
                  })),
                }
              : undefined,
          },
        },
      },
      include: {
        versions: {
          include: {
            goals: true,
            tasks: true,
            constraints: true,
            instructions: true,
          },
        },
      },
    });

    await this.audit.logEvent({
      action: 'CARE_PLAN_CREATED',
      actorId: userId,
      resourceType: 'CARE_PLAN',
      resourceId: carePlan.id,
      patientId: dto.patientId,
      metadata: { version: 1 },
    });

    if (this.syncEngine) {
      this.syncEngine
        .onCarePlanActivated(carePlan.id, dto.patientId)
        .catch((err) =>
          this.logger.error(`Care plan sync failed: ${err.message}`),
        );
    }

    // Transition patient to ACTIVE onboarding stage upon doctor prescribing Care Plan
    await this.prisma.userProfile.updateMany({
      where: { userId: dto.patientId },
      data: { onboardingStage: OnboardingStage.ACTIVE },
    });

    return carePlan;
  }

  /// Immutability rule: editing a CarePlan creates a new version!
  async createNewVersion(carePlanId: string, userId: string, dto: UpdateCarePlanVersionDto) {
    const carePlan = await this.prisma.carePlan.findUnique({
      where: { id: carePlanId },
      include: {
        versions: {
          orderBy: { versionNumber: 'desc' },
          take: 1,
        },
      },
    });

    if (!carePlan) {
      throw new NotFoundException('Care plan not found');
    }

    const latestVersion = carePlan.versions[0];
    const newVersionNumber = (latestVersion?.versionNumber ?? 0) + 1;

    // Mark previous active version as SUPERSEDED
    if (latestVersion && latestVersion.status === CarePlanStatus.ACTIVE) {
      await this.prisma.carePlanVersion.update({
        where: { id: latestVersion.id },
        data: { status: CarePlanStatus.SUPERSEDED },
      });
    }

    const newVersion = await this.prisma.carePlanVersion.create({
      data: {
        carePlanId,
        versionNumber: newVersionNumber,
        status: CarePlanStatus.ACTIVE,
        nextVisitAt: dto.nextVisitAt ? new Date(dto.nextVisitAt) : null,
        createdBy: userId,
        goals: {
          create: dto.goals.map((g) => ({
            metric: g.metric,
            targetValue: g.targetValue,
            targetUnit: g.targetUnit,
            frequency: g.frequency,
            source: g.source,
          })),
        },
        tasks: {
          create: dto.tasks.map((t) => ({
            type: t.type,
            description: t.description,
            schedule: t.schedule,
            recurrence: t.recurrence,
            ownerId: t.ownerId,
            dueAt: t.dueAt ? new Date(t.dueAt) : null,
            status: TaskStatus.PENDING,
          })),
        },
        constraints: dto.constraints?.length
          ? {
              create: dto.constraints.map((c) => ({
                type: c.type,
                description: c.description,
                source: c.source,
              })),
            }
          : undefined,
        instructions: dto.instructions?.length
          ? {
              create: dto.instructions.map((i) => ({
                text: i.text,
                source: i.source,
                version: i.version || `${newVersionNumber}.0`,
              })),
            }
          : undefined,
      },
      include: {
        goals: true,
        tasks: true,
        constraints: true,
        instructions: true,
      },
    });

    await this.audit.logEvent({
      action: 'CARE_PLAN_VERSION_CREATED',
      actorId: userId,
      resourceType: 'CARE_PLAN_VERSION',
      resourceId: newVersion.id,
      patientId: carePlan.patientId,
      metadata: {
        carePlanId,
        versionNumber: newVersionNumber,
      },
    });

    return newVersion;
  }

  async updateTaskStatus(taskId: string, status: TaskStatus, actor:{id:string;role:string}) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!Object.values(TaskStatus).includes(status)) throw new BadRequestException('Unknown task status.');
    if (!task || (actor.role === 'PATIENT' && task.ownerId !== actor.id) ||
        (actor.role === 'CLINICIAN' && !(await doctorPatientIds(this.prisma,actor.id)).includes(task.ownerId))) {
      throw new NotFoundException('Task not found');
    }

    return this.prisma.task.update({
      where: { id: taskId },
      data: {
        status,
        completedAt: status === TaskStatus.COMPLETED ? new Date() : null,
      },
    });
  }

  async addConstraint(
    carePlanId: string,
    dto: { type: string; description: string; source: string },
    actorId?: string,
    role?: string,
  ) {
    const description = dto.description?.trim();
    if (!description) {
      throw new BadRequestException('Constraint description is required.');
    }

    const activeVersion = await this.prisma.carePlanVersion.findFirst({
      where: { carePlanId, status: CarePlanStatus.ACTIVE },
      orderBy: { versionNumber: 'desc' },
      include: { carePlan: { select: { patientId: true } } },
    });

    if (!activeVersion) {
      throw new NotFoundException('Active care plan version not found');
    }
    if (
      role === 'CLINICIAN' &&
      actorId &&
      !(await doctorPatientIds(this.prisma, actorId)).includes(activeVersion.carePlan.patientId)
    ) {
      throw new NotFoundException('Care plan unavailable');
    }

    return this.prisma.carePlanConstraint.create({
      data: {
        carePlanVersionId: activeVersion.id,
        type: dto.type || 'DIETARY',
        description,
        source: dto.source?.trim() || 'Care Team',
      },
    });
  }

  async addTask(carePlanId: string, actorId: string, dto: {
    type: string;
    description: string;
    schedule?: string;
    recurrence?: string;
    goalMetric?:string;
  },role?:string) {
    const carePlan = await this.prisma.carePlan.findUnique({
      where: { id: carePlanId },
      include: {
        versions: {
          where: { status: CarePlanStatus.ACTIVE },
          orderBy: { versionNumber: 'desc' },
          take: 1,
        },
      },
    });

    if (!carePlan || !carePlan.versions[0]) {
      throw new NotFoundException('Active care plan not found');
    }

    if(role==='CLINICIAN' && !(await doctorPatientIds(this.prisma,actorId)).includes(carePlan.patientId)) throw new NotFoundException('Care plan unavailable');
    if(!dto.description?.trim() || !dto.type?.trim()) throw new BadRequestException('Task type and instructions are required.');
    if (dto.goalMetric && !await this.prisma.goal.findFirst({where:{carePlanVersionId:carePlan.versions[0].id,metric:dto.goalMetric}})) {
      throw new BadRequestException('Select a goal from the active plan.');
    }
    return this.prisma.task.create({
      data: {
        carePlanVersionId: carePlan.versions[0].id,
        type: dto.type,
        description: dto.description,
        goalMetric:dto.goalMetric || null,
        schedule: dto.schedule,
        recurrence: dto.recurrence || 'DAILY',
        ownerId: carePlan.patientId,
        status: TaskStatus.PENDING,
      },
    });
  }

  async assignMovementProtocol(patientId: string, actorId: string, dto: {
    protocolName: string;
    specialty?: string;
    kneeFlexionLimit?: string;
    dailyStepTarget?: number;
    exercises: Array<{
      name: string;
      prescription: string;
      schedule?: string;
      recurrence?: string;
    }>;
  }, role?: string) {
    if (role === 'CLINICIAN' && !(await doctorPatientIds(this.prisma, actorId)).includes(patientId)) {
      throw new NotFoundException('Patient unavailable');
    }
    if (!dto.protocolName?.trim() || !Array.isArray(dto.exercises) || !dto.exercises.length) {
      throw new BadRequestException('Protocol name and at least one exercise are required.');
    }

    let carePlan = await this.prisma.carePlan.findFirst({
      where: { patientId, status: CarePlanStatus.ACTIVE },
      include: {
        versions: {
          where: { status: CarePlanStatus.ACTIVE },
          orderBy: { versionNumber: 'desc' },
          take: 1,
        },
      },
    });

    const doctor = await this.prisma.user.findUnique({
      where: { id: actorId },
      include: { profile: true },
    });
    const doctorName = doctor?.profile ? `Dr. ${doctor.profile.firstName} ${doctor.profile.lastName}, MD` : 'Dr. Priya Sharma, MD';

    const nextVisitAt = new Date();
    nextVisitAt.setDate(nextVisitAt.getDate() + 7);

    if (!carePlan) {
      carePlan = await this.prisma.carePlan.create({
        data: {
          patientId,
          status: CarePlanStatus.ACTIVE,
          createdBy: actorId,
          versions: {
            create: {
              versionNumber: 1,
              status: CarePlanStatus.ACTIVE,
              nextVisitAt,
              createdBy: actorId,
            },
          },
        },
        include: { versions: true },
      });
    }

    const versionId = carePlan.versions[0]?.id;
    if (!versionId) {
      throw new BadRequestException('Care plan version could not be found');
    }

    // Remove existing pending EXERCISE tasks so new assigned protocol replaces cleanly
    await this.prisma.task.deleteMany({
      where: {
        carePlanVersionId: versionId,
        type: 'EXERCISE',
        status: TaskStatus.PENDING,
      },
    });

    // Insert prescribed exercise tasks
    for (const ex of dto.exercises) {
      await this.prisma.task.create({
        data: {
          carePlanVersionId: versionId,
          type: 'EXERCISE',
          description: ex.name,
          schedule: ex.prescription || ex.schedule || '3 sets × 10 reps',
          recurrence: ex.recurrence || 'DAILY',
          ownerId: patientId,
          status: TaskStatus.PENDING,
        },
      });
    }

    // Update or add Daily Steps goal
    if (dto.dailyStepTarget) {
      const existingStepGoal = await this.prisma.goal.findFirst({
        where: {
          carePlanVersionId: versionId,
          metric: { contains: 'Step', mode: 'insensitive' },
        },
      });
      if (existingStepGoal) {
        await this.prisma.goal.update({
          where: { id: existingStepGoal.id },
          data: { targetValue: dto.dailyStepTarget },
        });
      } else {
        await this.prisma.goal.create({
          data: {
            carePlanVersionId: versionId,
            metric: 'Daily Steps',
            targetValue: dto.dailyStepTarget,
            targetUnit: 'steps',
            frequency: 'DAILY',
            source: SourceType.CLINICIAN_ENTERED,
          },
        });
      }
    }

    // Add or update Joint-safe Biomechanical Constraint
    const kneeLimit = dto.kneeFlexionLimit || '<90°';
    const constraintDesc = `Filtered for knee flexion restriction (${kneeLimit}) — safe angles only. Prescribed by ${doctorName}`;
    const existingConstraint = await this.prisma.carePlanConstraint.findFirst({
      where: {
        carePlanVersionId: versionId,
        type: 'EXERCISE',
      },
    });
    if (existingConstraint) {
      await this.prisma.carePlanConstraint.update({
        where: { id: existingConstraint.id },
        data: { description: constraintDesc, source: doctorName },
      });
    } else {
      await this.prisma.carePlanConstraint.create({
        data: {
          carePlanVersionId: versionId,
          type: 'EXERCISE',
          description: constraintDesc,
          source: doctorName,
        },
      });
    }

    // Notify patient via message thread
    await this.prisma.messageThread.findFirst({
      where: { patientId },
    }).then(async (thread) => {
      let t = thread;
      if (!t) {
        t = await this.prisma.messageThread.create({
          data: { patientId, subject: 'Clinical Protocol Prescription' },
        });
      }
      await this.prisma.message.create({
        data: {
          threadId: t.id,
          senderId: actorId,
          senderRole: 'DOCTOR',
          content: `📋 [WORKOUT_PROTOCOL_ASSIGNED] I have formulated and assigned your new ${dto.protocolName} (${dto.exercises.length} joint-safe movements). Daily Step Target: ${dto.dailyStepTarget || 8000} steps. Knee flexion guard: ${kneeLimit}. Please check your Move screen.`,
        },
      });
    }).catch(() => null);

    // Transition patient to ACTIVE onboarding stage upon physician protocol prescription
    await this.prisma.userProfile.updateMany({
      where: { userId: patientId },
      data: { onboardingStage: OnboardingStage.ACTIVE },
    });

    return this.getPatientActiveCarePlan(patientId);
  }

  async selfAssignProtocol(patientId: string, protocolId: string) {
    const protocol = MOVEMENT_PROTOCOL_LIBRARY.find((p) => p.id === protocolId);
    if (!protocol) {
      throw new BadRequestException(`Protocol '${protocolId}' not found in library`);
    }

    let carePlan = await this.prisma.carePlan.findFirst({
      where: { patientId, status: CarePlanStatus.ACTIVE },
      include: {
        versions: {
          where: { status: CarePlanStatus.ACTIVE },
          orderBy: { versionNumber: 'desc' },
          take: 1,
        },
      },
    });

    const nextVisitAt = new Date();
    nextVisitAt.setDate(nextVisitAt.getDate() + 14);

    if (!carePlan) {
      carePlan = await this.prisma.carePlan.create({
        data: {
          patientId,
          status: CarePlanStatus.ACTIVE,
          createdBy: patientId,
          versions: {
            create: {
              versionNumber: 1,
              status: CarePlanStatus.ACTIVE,
              nextVisitAt,
              createdBy: patientId,
            },
          },
        },
        include: { versions: true },
      });
    }

    const versionId = carePlan.versions[0]?.id;
    if (!versionId) {
      throw new BadRequestException('Care plan version could not be resolved');
    }

    // Replace existing EXERCISE tasks with the selected protocol
    await this.prisma.task.deleteMany({
      where: { carePlanVersionId: versionId, type: 'EXERCISE', status: TaskStatus.PENDING },
    });

    for (const ex of protocol.exercises) {
      await this.prisma.task.create({
        data: {
          carePlanVersionId: versionId,
          type: 'EXERCISE',
          description: ex.name,
          schedule: ex.prescription,
          recurrence: 'DAILY',
          ownerId: patientId,
          status: TaskStatus.PENDING,
        },
      });
    }

    // Update daily step goal
    const existingStepGoal = await this.prisma.goal.findFirst({
      where: { carePlanVersionId: versionId, metric: { contains: 'Step', mode: 'insensitive' } },
    });
    if (existingStepGoal) {
      await this.prisma.goal.update({
        where: { id: existingStepGoal.id },
        data: { targetValue: protocol.dailyStepTarget },
      });
    } else {
      await this.prisma.goal.create({
        data: {
          carePlanVersionId: versionId,
          metric: 'Daily Steps',
          targetValue: protocol.dailyStepTarget,
          targetUnit: 'steps',
          frequency: 'DAILY',
          source: SourceType.SELF_REPORTED,
        },
      });
    }

    await this.audit.logEvent({
      action: 'SELF_ASSIGN_PROTOCOL',
      actorId: patientId,
      resourceType: 'CARE_PLAN',
      resourceId: carePlan.id,
      metadata: { protocolId, protocolName: protocol.name },
    });

    return { success: true, protocol, carePlan: await this.getPatientActiveCarePlan(patientId) };
  }

  async addCustomProtocol(patientId: string, dto: {
    protocolName: string;
    dailyStepTarget?: number;
    kneeFlexionLimit?: string;
    exercises: Array<{ name: string; prescription?: string; schedule?: string }>;
  }) {
    if (!dto.protocolName || !dto.exercises || dto.exercises.length === 0) {
      throw new BadRequestException('Protocol name and at least one exercise are required');
    }

    let carePlan = await this.prisma.carePlan.findFirst({
      where: { patientId, status: CarePlanStatus.ACTIVE },
      include: {
        versions: {
          where: { status: CarePlanStatus.ACTIVE },
          orderBy: { versionNumber: 'desc' },
          take: 1,
        },
      },
    });

    const nextVisitAt = new Date();
    nextVisitAt.setDate(nextVisitAt.getDate() + 14);

    if (!carePlan) {
      carePlan = await this.prisma.carePlan.create({
        data: {
          patientId,
          status: CarePlanStatus.ACTIVE,
          createdBy: patientId,
          versions: {
            create: {
              versionNumber: 1,
              status: CarePlanStatus.ACTIVE,
              nextVisitAt,
              createdBy: patientId,
            },
          },
        },
        include: { versions: true },
      });
    }

    const versionId = carePlan.versions[0]?.id;
    if (!versionId) {
      throw new BadRequestException('Care plan version could not be resolved');
    }

    // Replace existing pending EXERCISE tasks
    await this.prisma.task.deleteMany({
      where: { carePlanVersionId: versionId, type: 'EXERCISE', status: TaskStatus.PENDING },
    });

    for (const ex of dto.exercises) {
      await this.prisma.task.create({
        data: {
          carePlanVersionId: versionId,
          type: 'EXERCISE',
          description: ex.name,
          schedule: ex.prescription || '3 sets × 10 reps',
          recurrence: 'DAILY',
          ownerId: patientId,
          status: TaskStatus.PENDING,
        },
      });
    }

    if (dto.dailyStepTarget && dto.dailyStepTarget > 0) {
      const existingStepGoal = await this.prisma.goal.findFirst({
        where: { carePlanVersionId: versionId, metric: { contains: 'Step', mode: 'insensitive' } },
      });
      if (existingStepGoal) {
        await this.prisma.goal.update({
          where: { id: existingStepGoal.id },
          data: { targetValue: dto.dailyStepTarget },
        });
      } else {
        await this.prisma.goal.create({
          data: {
            carePlanVersionId: versionId,
            metric: 'Daily Steps',
            targetValue: dto.dailyStepTarget,
            targetUnit: 'steps',
            frequency: 'DAILY',
            source: SourceType.SELF_REPORTED,
          },
        });
      }
    }

    await this.audit.logEvent({
      action: 'PATIENT_CUSTOM_PROTOCOL',
      actorId: patientId,
      resourceType: 'CARE_PLAN',
      resourceId: carePlan.id,
      metadata: { protocolName: dto.protocolName, exerciseCount: dto.exercises.length },
    });

    return {
      success: true,
      protocol: {
        id: 'custom-' + Date.now(),
        name: dto.protocolName,
        dailyStepTarget: dto.dailyStepTarget || 8000,
        exercises: dto.exercises,
      },
      carePlan: await this.getPatientActiveCarePlan(patientId),
    };
  }
}

