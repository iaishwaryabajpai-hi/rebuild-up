import {
  PrismaClient,
  CarePlanStatus,
  TaskStatus,
  SourceType,
  MedicationStatus,
  AlertSeverity,
  AlertStatus,
  RefillStatus,
  VitalType,
  VisitStatus,
} from '@prisma/client';

const prisma = new PrismaClient();

async function seedPatientData(patientEmail: string, isMale: boolean) {
  const patient = await prisma.user.findUnique({
    where: { email: patientEmail },
    include: { profile: true },
  });

  if (!patient) {
    console.log(`⚠️ Patient ${patientEmail} not found, skipping.`);
    return;
  }

  const doctor = await prisma.user.findFirst({
    where: { role: 'CLINICIAN' },
  });

  if (!doctor) {
    console.error('❌ No clinician found in DB');
    return;
  }

  const template = await prisma.formTemplate.findFirst();

  console.log(`🌱 Seeding rich clinical data for ${patientEmail} (${patient.id})...`);

  // 1. Clean existing care plans, medications, vitals for clean refresh
  await prisma.task.deleteMany({
    where: { carePlanVersion: { carePlan: { patientId: patient.id } } },
  });
  await prisma.goal.deleteMany({
    where: { carePlanVersion: { carePlan: { patientId: patient.id } } },
  });
  await prisma.carePlanConstraint.deleteMany({
    where: { carePlanVersion: { carePlan: { patientId: patient.id } } },
  });
  await prisma.carePlanVersion.deleteMany({
    where: { carePlan: { patientId: patient.id } },
  });
  await prisma.carePlan.deleteMany({
    where: { patientId: patient.id },
  });

  await prisma.medicationEvent.deleteMany({
    where: { prescription: { medication: { patientId: patient.id } } },
  });
  await prisma.refill.deleteMany({
    where: { medication: { patientId: patient.id } },
  });
  await prisma.reminder.deleteMany({
    where: { medication: { patientId: patient.id } },
  });
  await prisma.prescription.deleteMany({
    where: { medication: { patientId: patient.id } },
  });
  await prisma.medication.deleteMany({
    where: { patientId: patient.id },
  });

  await prisma.vital.deleteMany({
    where: { patientId: patient.id },
  });
  await prisma.bodyComposition.deleteMany({
    where: { patientId: patient.id },
  });
  await prisma.visit.deleteMany({
    where: { patientId: patient.id },
  });

  // 2. Create Active CarePlan with Version 1
  const cohortName = isMale ? 'Metabolic Restoration & GLP-1 Protocol' : 'PCOS Metabolic Optimization Protocol';

  const carePlan = await prisma.carePlan.create({
    data: {
      patientId: patient.id,
      status: CarePlanStatus.ACTIVE,
      createdBy: doctor.id,
      versions: {
        create: {
          versionNumber: 1,
          status: CarePlanStatus.ACTIVE,
          nextVisitAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // in 2 weeks
          createdBy: doctor.id,
          goals: {
            create: [
              {
                metric: 'Fasting Blood Glucose',
                targetValue: 95,
                targetUnit: 'mg/dL',
                frequency: 'DAILY',
                source: SourceType.CLINICIAN_ENTERED,
              },
              {
                metric: 'Skeletal Muscle Mass Retention',
                targetValue: isMale ? 32.0 : 26.5,
                targetUnit: 'kg',
                frequency: 'BIWEEKLY',
                source: SourceType.CLINICIAN_ENTERED,
              },
              {
                metric: 'Daily Protein Target',
                targetValue: isMale ? 110 : 85,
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
            ],
          },
          tasks: {
            create: [
              {
                type: 'MEDICATION',
                description: isMale
                  ? 'Administer Semaglutide 0.5 mg subcutaneous injection'
                  : 'Take Metformin 500mg with breakfast',
                schedule: '08:00 AM',
                recurrence: isMale ? 'WEEKLY' : 'DAILY',
                ownerId: patient.id,
                status: TaskStatus.COMPLETED,
                completedAt: new Date(),
              },
              {
                type: 'LOGGING',
                description: 'Record morning fasting glucose & resting heart rate',
                schedule: '07:30 AM',
                recurrence: 'DAILY',
                ownerId: patient.id,
                status: TaskStatus.COMPLETED,
                completedAt: new Date(),
              },
              {
                type: 'EXERCISE',
                description: 'Private Rehab: Lower-body isometric circuit (<90° knee guard)',
                schedule: '05:30 PM',
                recurrence: 'DAILY',
                ownerId: patient.id,
                status: TaskStatus.PENDING,
              },
              {
                type: 'LOGGING',
                description: 'Log High-Protein Dinner & complete daily hydration target',
                schedule: '08:00 PM',
                recurrence: 'DAILY',
                ownerId: patient.id,
                status: TaskStatus.PENDING,
              },
            ],
          },
          constraints: {
            create: [
              {
                type: 'DIETARY',
                description: 'Prescribed minimum 1.6g protein per kg body weight; prioritize sprouted legumes & Greek yogurt.',
                source: 'Dr. Priya Sharma (Lead Endocrinologist)',
              },
              {
                type: 'EXERCISE',
                description: 'Joint preservation rule: restrict deep knee flexion under load during initial titration.',
                source: 'Coach Rohan Mehta (Rehab & Biomechanics)',
              },
            ],
          },
        },
      },
    },
  });

  // 3. Create Prescribed Medications
  // Primary medication: Semaglutide
  const med1 = await prisma.medication.create({
    data: {
      patientId: patient.id,
      genericName: 'Semaglutide',
      brandName: 'Wegovy / Ozempic',
      formulation: 'Subcutaneous Pen Injector',
      route: 'SUBCUTANEOUS',
      strength: '0.5 mg / dose',
      prescriberId: doctor.id,
      status: MedicationStatus.ACTIVE,
      prescriptions: {
        create: {
          version: 1,
          sigText: 'Inject 0.5 mg subcutaneously once weekly into abdomen or thigh',
          doseValue: 0.5,
          doseUnit: 'mg',
          frequency: 'ONCE_WEEKLY',
          startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          instructionsSource: 'Endocrinology Titration Protocol',
          prescribedBy: doctor.id,
        },
      },
      reminders: {
        create: [
          {
            timeRule: '09:00',
            channel: 'PUSH',
            enabled: true,
          },
        ],
      },
      refills: {
        create: {
          dueDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
          status: RefillStatus.PENDING,
        },
      },
    },
    include: { prescriptions: true },
  });

  // Secondary medication: Metformin XR
  const med2 = await prisma.medication.create({
    data: {
      patientId: patient.id,
      genericName: 'Metformin Hydrochloride',
      brandName: 'Glucophage XR',
      formulation: 'Extended-Release Tablet',
      route: 'ORAL',
      strength: '500 mg',
      prescriberId: doctor.id,
      status: MedicationStatus.ACTIVE,
      prescriptions: {
        create: {
          version: 1,
          sigText: 'Take 1 tablet (500mg) orally once daily with evening meal',
          doseValue: 500,
          doseUnit: 'mg',
          frequency: 'ONCE_DAILY',
          startDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
          instructionsSource: 'Metabolic Insulin Sensitization Protocol',
          prescribedBy: doctor.id,
        },
      },
      reminders: {
        create: [
          {
            timeRule: '20:00',
            channel: 'PUSH',
            enabled: true,
          },
        ],
      },
      refills: {
        create: {
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          status: RefillStatus.PENDING,
        },
      },
    },
    include: { prescriptions: true },
  });

  // 4. Create today's medication event (Dose verified)
  if (med1.prescriptions[0]) {
    await prisma.medicationEvent.create({
      data: {
        prescriptionId: med1.prescriptions[0].id,
        scheduledAt: new Date(),
        occurredAt: new Date(),
        status: 'TAKEN',
        reportedDoseValue: 0.5,
        reportedDoseUnit: 'mg',
        source: 'SELF_REPORTED',
        idempotencyKey: `dose-${patient.id}-${new Date().toISOString().split('T')[0]}`,
      },
    });
  }

  // 5. Create Vitals
  const now = new Date();
  await prisma.vital.createMany({
    data: [
      {
        patientId: patient.id,
        type: VitalType.WEIGHT,
        value: isMale ? 74.4 : 62.8,
        unit: 'kg',
        source: SourceType.MEASURED,
        measuredAt: now,
      },
      {
        patientId: patient.id,
        type: VitalType.BLOOD_PRESSURE_SYSTOLIC,
        value: 118,
        unit: 'mmHg',
        source: SourceType.MEASURED,
        measuredAt: now,
      },
      {
        patientId: patient.id,
        type: VitalType.BLOOD_PRESSURE_DIASTOLIC,
        value: 78,
        unit: 'mmHg',
        source: SourceType.MEASURED,
        measuredAt: now,
      },
      {
        patientId: patient.id,
        type: VitalType.HEART_RATE,
        value: 68,
        unit: 'bpm',
        source: SourceType.MEASURED,
        measuredAt: now,
      },
    ],
  });

  // 6. Create Body Composition Record (InBody DEXA validation)
  await prisma.bodyComposition.create({
    data: {
      patientId: patient.id,
      leanMassKg: isMale ? 31.8 : 26.2,
      fatMassKg: isMale ? 14.1 : 16.4,
      fatPercent: isMale ? 18.2 : 25.1,
      method: 'InBody 260S Segmental BIA',
      source: SourceType.CLINICIAN_ENTERED,
      measuredAt: now,
    },
  });

  // 7. Create Upcoming Visit / Care Dispatch
  if (template) {
    const visitDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days ahead
    visitDate.setHours(10, 0, 0, 0);

    await prisma.visit.create({
      data: {
        patientId: patient.id,
        clinicianId: doctor.id,
        templateId: template.id,
        templateVersion: 1,
        status: VisitStatus.SCHEDULED,
        idempotencyKey: `visit-${patient.id}-upcoming`,
        startedAt: visitDate,
      },
    });
  }

  // 8. Update Profile fields
  await prisma.userProfile.update({
    where: { userId: patient.id },
    data: {
      gender: isMale ? 'MALE' : 'FEMALE',
      dietType: 'VEGETARIAN',
      activityLevel: 'MODERATE',
    },
  });

  console.log(`✅ Successfully seeded live clinical data for ${patientEmail}`);
}

async function main() {
  console.log('🚀 Running full patient data hydration...');
  await seedPatientData('aarav.patel@gmail.com', true);
  await seedPatientData('aarav.patel@example.com', true);
  await seedPatientData('ananya.deshmukh@gmail.com', false);
  await seedPatientData('test.google@example.com', false);
  console.log('🎉 All patient accounts successfully hydrated with real clinical records!');
}

main()
  .catch((err) => {
    console.error('❌ Seeding error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
