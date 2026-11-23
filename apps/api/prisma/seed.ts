import {
  PrismaClient,
  UserRole,
  ConsentPurpose,
  FormTemplateStatus,
  QuestionType,
  CarePlanStatus,
  TaskStatus,
  SourceType,
  MedicationStatus,
  AlertSeverity,
  AlertStatus,
  RefillStatus,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // 1. Create Organization
  const org = await prisma.organization.upsert({
    where: { slug: 'apex-metabolic' },
    update: {},
    create: {
      name: 'Apex Metabolic Care',
      slug: 'apex-metabolic',
      type: 'clinic',
      settings: {
        telehealthEnabled: true,
        supportedLanguages: ['en', 'hi'],
      },
    },
  });

  const passwordHash = await bcrypt.hash('Password123!', 10);

  // 2. Create Doctor
  const doctor = await prisma.user.upsert({
    where: { email: 'dr.priya@apexcare.com' },
    update: {},
    create: {
      email: 'dr.priya@apexcare.com',
      passwordHash,
      role: UserRole.CLINICIAN,
      mfaEnabled: true,
      profile: {
        create: {
          firstName: 'Priya',
          lastName: 'Sharma',
          phone: '+919876543210',
          timezone: 'Asia/Kolkata',
          locale: 'en',
        },
      },
      organizationMembers: {
        create: {
          organizationId: org.id,
          role: UserRole.CLINICIAN,
        },
      },
    },
  });

  // 3. Create Coach
  const coach = await prisma.user.upsert({
    where: { email: 'coach.rohan@apexcare.com' },
    update: {},
    create: {
      email: 'coach.rohan@apexcare.com',
      passwordHash,
      role: UserRole.COACH,
      mfaEnabled: false,
      profile: {
        create: {
          firstName: 'Rohan',
          lastName: 'Mehta',
          phone: '+919876543211',
          timezone: 'Asia/Kolkata',
          locale: 'en',
        },
      },
      organizationMembers: {
        create: {
          organizationId: org.id,
          role: UserRole.COACH,
        },
      },
    },
  });

  // 4. Create Patient
  const patient = await prisma.user.upsert({
    where: { email: 'aarav.patel@example.com' },
    update: {},
    create: {
      email: 'aarav.patel@example.com',
      passwordHash,
      role: UserRole.PATIENT,
      mfaEnabled: false,
      profile: {
        create: {
          firstName: 'Aarav',
          lastName: 'Patel',
          gender: 'MALE',
          dateOfBirth: new Date('1988-06-15'),
          phone: '+919876543212',
          timezone: 'Asia/Kolkata',
          locale: 'en',
          heightCm: 175.5,
          allergiesFood: ['PEANUTS'],
          allergiesMed: ['PENICILLIN'],
          cuisinePrefs: ['NORTH_INDIAN', 'MEDITERRANEAN'],
          dietType: 'VEGETARIAN',
          budgetLevel: 'MODERATE',
          activityLevel: 'SEDENTARY',
          equipmentAccess: ['RESISTANCE_BANDS', 'YOGA_MAT'],
        },
      },
      consents: {
        create: [
          { purpose: ConsentPurpose.CARE, granted: true, version: '1.0' },
          { purpose: ConsentPurpose.ANALYTICS, granted: true, version: '1.0' },
          { purpose: ConsentPurpose.COMMUNICATIONS, granted: true, version: '1.0' },
          { purpose: ConsentPurpose.RESEARCH, granted: true, version: '1.0' },
        ],
      },
    },
  });

  // 5. Create Doctor Visit Form Template
  const template = await prisma.formTemplate.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      name: 'Comprehensive Metabolic Health Evaluation',
      description: 'Standard intake protocol for metabolic disease, diabetes, and cardiovascular risk evaluation.',
      specialty: 'Endocrinology',
      formType: 'VISIT',
      authorId: doctor.id,
      orgId: org.id,
      status: FormTemplateStatus.ACTIVE,
      versions: {
        create: {
          versionNumber: 1,
          status: FormTemplateStatus.ACTIVE,
          createdBy: doctor.id,
          approvedBy: doctor.id,
          approvedAt: new Date(),
          sections: {
            create: [
              {
                title: 'Chief Complaint & Metabolic Symptoms',
                description: 'Review of primary symptoms, energy, and glucose stability',
                order: 1,
                questions: {
                  create: [
                    {
                      text: 'How would you rate your overall daily energy level over the past week?',
                      helpText: '0 being severe fatigue, 10 being energetic throughout the day',
                      type: QuestionType.SCALE_0_10,
                      required: true,
                      order: 1,
                    },
                    {
                      text: 'Have you experienced any episodes of hypoglycemia or dizziness?',
                      type: QuestionType.SINGLE_SELECT,
                      required: true,
                      order: 2,
                      options: {
                        create: [
                          { label: 'Never', value: 'NEVER', order: 1 },
                          { label: 'Rarely (1-2 times/month)', value: 'RARELY', order: 2 },
                          { label: 'Frequently (weekly or more)', value: 'FREQUENTLY', order: 3 },
                        ],
                      },
                    },
                    {
                      text: 'Are you experiencing any gastrointestinal symptoms with current medication?',
                      type: QuestionType.MULTI_SELECT,
                      required: false,
                      order: 3,
                      options: {
                        create: [
                          { label: 'Nausea', value: 'NAUSEA', order: 1 },
                          { label: 'Acid reflux / Heartburn', value: 'REFLUX', order: 2 },
                          { label: 'Constipation', value: 'CONSTIPATION', order: 3 },
                          { label: 'Diarrhea', value: 'DIARRHEA', order: 4 },
                          { label: 'Other (specify)', value: 'OTHER', order: 5, allowsFreeText: true },
                        ],
                      },
                    },
                  ],
                },
              },
              {
                title: 'Vitals & Physical Observations',
                description: 'Objective measurements verified during consultation',
                order: 2,
                questions: {
                  create: [
                    {
                      text: 'Systolic Blood Pressure (mmHg)',
                      type: QuestionType.NUMERIC,
                      required: true,
                      order: 1,
                    },
                    {
                      text: 'Diastolic Blood Pressure (mmHg)',
                      type: QuestionType.NUMERIC,
                      required: true,
                      order: 2,
                    },
                    {
                      text: 'Fasting Blood Glucose (mg/dL)',
                      type: QuestionType.NUMERIC,
                      required: false,
                      order: 3,
                    },
                  ],
                },
              },
            ],
          },
        },
      },
    },
  });

  // 6. Create Care Plan for Patient
  await prisma.carePlan.create({
    data: {
      patientId: patient.id,
      status: CarePlanStatus.ACTIVE,
      createdBy: doctor.id,
      versions: {
        create: {
          versionNumber: 1,
          status: CarePlanStatus.ACTIVE,
          nextVisitAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days later
          createdBy: doctor.id,
          goals: {
            create: [
              {
                metric: 'Fasting Glucose',
                targetValue: 95,
                targetUnit: 'mg/dL',
                frequency: 'DAILY',
                source: SourceType.CLINICIAN_ENTERED,
              },
              {
                metric: 'Weight',
                targetValue: 72.0,
                targetUnit: 'kg',
                frequency: 'WEEKLY',
                source: SourceType.CLINICIAN_ENTERED,
              },
              {
                metric: 'Daily Steps',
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
                description: 'Take Metformin 500mg with breakfast',
                schedule: '08:00',
                recurrence: 'DAILY',
                ownerId: patient.id,
                status: TaskStatus.PENDING,
              },
              {
                type: 'LOGGING',
                description: 'Log fasting morning blood glucose',
                schedule: '07:30',
                recurrence: 'DAILY',
                ownerId: patient.id,
                status: TaskStatus.PENDING,
              },
              {
                type: 'EXERCISE',
                description: '30-minute moderate aerobic walk',
                schedule: '18:00',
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
                description: 'Limit refined carbs, avoid added sugars, ensure adequate protein (>70g/day)',
                source: 'Dr. Priya Sharma',
              },
            ],
          },
        },
      },
    },
  });

  // 7. Create Prescribed Medication
  await prisma.medication.create({
    data: {
      patientId: patient.id,
      genericName: 'Metformin Hydrochloride',
      brandName: 'Glucophage XR',
      formulation: 'Extended-Release Tablet',
      route: 'ORAL',
      strength: '500mg',
      prescriberId: doctor.id,
      status: MedicationStatus.ACTIVE,
      prescriptions: {
        create: {
          version: 1,
          sigText: 'Take 1 tablet (500mg) orally once daily with breakfast',
          doseValue: 500,
          doseUnit: 'mg',
          frequency: 'ONCE_DAILY',
          startDate: new Date(),
          instructionsSource: 'Dr. Priya Sharma consultation',
          prescribedBy: doctor.id,
        },
      },
      reminders: {
        create: [
          {
            timeRule: '08:00',
            channel: 'PUSH',
            enabled: true,
          },
        ],
      },
      refills: {
        create: {
          dueDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
          status: RefillStatus.PENDING,
        },
      },
    },
  });

  // 8. Create sample Alert
  await prisma.alert.create({
    data: {
      patientId: patient.id,
      severity: AlertSeverity.ATTENTION,
      status: AlertStatus.OPEN,
      title: 'Initial Care Plan Initiated',
      description: 'Welcome to Rebuild Up. Please complete your daily tasks and log fasting vitals.',
      patientActionText: 'Open your daily schedule to check today’s goals.',
      triggeredAt: new Date(),
    },
  });

  // ═════════════════════════════════════════════════════════════════════════
  // 9. PRD v4.0: SEED CATALOG PRODUCTS & VARIANTS
  // ═════════════════════════════════════════════════════════════════════════
  console.log('📦 Seeding PRD v4.0 Catalog Products...');

  const starterProduct = await prisma.product.upsert({
    where: { slug: 'complete-starter-care-program' },
    update: {},
    create: {
      slug: 'complete-starter-care-program',
      title: 'Complete Starter Care Program',
      subtitle: 'Doctor Prescribed GLP-1 + 30-Day Complete Nutrition + Registered Nurse Home Visit',
      description:
        'A complete clinician-guided program combining doctor video evaluation, cold-chain doorstep delivery, personalized metabolic nutrition with 28g pure protein, and in-person registered nurse injection training.',
      category: 'PRESCRIPTION_PROGRAM' as any,
      price: 9999,
      compareAtPrice: 12999,
      isSubscription: true,
      subscriptionInterval: 'monthly',
      isPublished: true,
      imageUrl: '/images/hero-tabletop-editorial.jpg',
      features: [
        'Board-Certified Doctor Video Consultation',
        'Temperature-Assured Cold-Chain GLP-1 Delivery (2°C–8°C)',
        '30-Day Standup Pouch of Complete Nutrition Protein (28g/serving)',
        'Registered Nurse Home Visit for In-Person Injection Guidance',
        '24/7 Clinical Care Team App Access',
        '100% Full Refund Guarantee if Clinically Ineligible',
      ],
      clinicalDetailsJson: {
        requiresPrescription: true,
        evaluationType: 'TELEHEALTH_VIDEO',
        refillIntervalDays: 30,
        scheduleCategory: 'Schedule H (Prescription Only)',
      },
      variants: {
        create: [
          {
            title: 'Complete Starter Program — Vanilla Bean (Default)',
            sku: 'SKU-STARTER-KIT',
            flavor: 'Vanilla Bean',
            price: 9999,
            stockQuantity: 250,
          },
          {
            title: 'Complete Starter Program — Rich Chocolate',
            sku: 'SKU-STARTER-KIT-CHOC',
            flavor: 'Rich Chocolate',
            price: 9999,
            stockQuantity: 250,
          },
        ],
      },
    },
  });

  const pouchProduct = await prisma.product.upsert({
    where: { slug: 'complete-nutrition-pouch' },
    update: {},
    create: {
      slug: 'complete-nutrition-pouch',
      title: 'Complete Nutrition Standup Pouch (1.2 kg)',
      subtitle: 'Clinically Designed Meal Companion for Fat Loss · All Essential Nutrients in One Serving',
      description:
        'Over-the-counter clinical nutrition formulated with 28g of native whey protein isolate, 3.2g leucine threshold, essential amino acids, and 24 micronutrients to defend lean muscle mass and prevent metabolic slowdown during caloric deficit.',
      category: 'OTC_NUTRITION' as any,
      price: 3499,
      compareAtPrice: 3999,
      isSubscription: false,
      isPublished: true,
      imageUrl: '/images/mockup-variant-1.jpg',
      features: [
        '28g Native Whey Isolate Protein per Serving',
        '3.2g Leucine to Trigger Muscle Protein Synthesis',
        '24 Essential Clinical Vitamins & Minerals',
        'Prebiotic Fibers & Digestive Enzymes for Zero Bloat',
        'Direct Nationwide Doorstep Dispatch (No Prescription Required)',
      ],
      clinicalDetailsJson: {
        requiresPrescription: false,
        servingCount: 30,
        netWeightGrams: 1200,
      },
      variants: {
        create: [
          {
            title: 'Complete Nutrition 1.2kg — Tahitian Vanilla',
            sku: 'SKU-NUTRITION-POUCH-VAN',
            flavor: 'Tahitian Vanilla',
            size: '1.2 kg',
            price: 3499,
            stockQuantity: 500,
          },
          {
            title: 'Complete Nutrition 1.2kg — Dark Chocolate Silk',
            sku: 'SKU-NUTRITION-POUCH-CHOC',
            flavor: 'Dark Chocolate Silk',
            size: '1.2 kg',
            price: 3499,
            stockQuantity: 500,
          },
        ],
      },
    },
  });

  const quarterlyProduct = await prisma.product.upsert({
    where: { slug: '3-month-metabolic-transformation' },
    update: {},
    create: {
      slug: '3-month-metabolic-transformation',
      title: '3-Month Metabolic Transformation Membership',
      subtitle: 'Comprehensive 12-Week Protocol · 3x Medication + 3x Nutrition + 3x Nurse Visits',
      description:
        'Our premier longitudinal metabolic care protocol. Includes 3 monthly cold-chain medication shipments, 3 pouches of Complete Nutrition, 3 home nurse visits, continuous dose micro-titration, and direct endocrinologist messaging.',
      category: 'PRESCRIPTION_PROGRAM' as any,
      price: 25497,
      compareAtPrice: 29999,
      isSubscription: true,
      subscriptionInterval: 'quarterly',
      isPublished: true,
      imageUrl: '/images/hero-dark-editorial.jpg',
      features: [
        '3 Months of Physician Supervised GLP-1 Pharmacotherapy',
        '3x 1.2kg Pouches of Complete Nutrition Protein',
        '3 In-Person Registered Nurse Home Follow-Up Encounters',
        'Quarterly Metabolic Biomarker & DEXA Scan Analysis',
        'Priority 24/7 Care Team Access',
      ],
      clinicalDetailsJson: {
        requiresPrescription: true,
        evaluationType: 'TELEHEALTH_VIDEO',
        billingCadence: 'Billed ₹25,497 every 3 months (₹8,499/mo equivalent)',
      },
      variants: {
        create: [
          {
            title: '3-Month Transformation — Quarterly Bundle',
            sku: 'SKU-METABOLIC-3M',
            price: 25497,
            stockQuantity: 150,
          },
        ],
      },
    },
  });

  // ═════════════════════════════════════════════════════════════════════════
  // 10. PRD v4.0: SEED LICENSED PHARMACY & CLINIC INFRASTRUCTURE
  // ═════════════════════════════════════════════════════════════════════════
  console.log('🏥 Seeding Licensed Pharmacy & Clinical Network...');

  const pharmacy = await prisma.pharmacy.upsert({
    where: { drugLicenseNumber: 'DL-KA-BGL-2026-48291' },
    update: {},
    create: {
      name: 'Rebuild Up Central Cold-Chain Dispensing Pharmacy',
      drugLicenseNumber: 'DL-KA-BGL-2026-48291',
      gstin: '29AAACR7849M1Z8',
      address: 'Plot 42, EPIP Zone, Whitefield, Bengaluru',
      pincode: '560066',
      city: 'Bengaluru',
      state: 'Karnataka',
      contactPerson: 'Suresh Kumar, Registered Pharmacist (KSPC-84920)',
      contactPhone: '+918045678901',
      isActive: true,
    },
  });

  const clinic = await prisma.clinic.upsert({
    where: { id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d' },
    update: {},
    create: {
      id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
      name: 'Rebuild Up Flagship Metabolic Health Clinic',
      address: '100 Feet Road, HAL 2nd Stage, Indiranagar',
      pincode: '560038',
      city: 'Bengaluru',
      state: 'Karnataka',
      latitude: 12.9716,
      longitude: 77.6412,
      phone: '+918045678900',
      email: 'clinic.bengaluru@rebuildup.in',
      isActive: true,
    },
  });

  // Attach Doctor Profile to Dr. Priya
  await prisma.doctor.upsert({
    where: { registrationNumber: 'NMC-MCI-2015-84921' },
    update: {},
    create: {
      userId: doctor.id,
      registrationNumber: 'NMC-MCI-2015-84921',
      medicalCouncil: 'Karnataka Medical Council / National Medical Commission',
      qualifications: 'MBBS, MD (Internal Medicine), DM (Endocrinology)',
      specialties: ['Metabolic Endocrinology', 'GLP-1 Pharmacotherapy', 'Bariatric Medicine'],
      bio: 'Senior Endocrinologist with 12+ years specialized clinical experience in obesity pharmacology, insulin resistance reversal, and cardioprotective weight management.',
      languages: ['English', 'Hindi', 'Kannada'],
      consultationFee: 999,
      isVerified: true,
      verifiedAt: new Date(),
      clinicId: clinic.id,
      latitude: 12.9716,
      longitude: 77.6412,
    },
  });

  // ═════════════════════════════════════════════════════════════════════════
  // 11. PRD v4.0: SEED SOURCED CONTENT CLAIMS & FAQ
  // ═════════════════════════════════════════════════════════════════════════
  console.log('📜 Seeding Verified Medical Claims & Citations...');

  await prisma.contentClaim.upsert({
    where: { claimKey: 'LEUCINE_THRESHOLD_SYNTHESIS' },
    update: {},
    create: {
      claimKey: 'LEUCINE_THRESHOLD_SYNTHESIS',
      claimText:
        'A minimum threshold of 3.0g to 3.2g of dietary leucine per bolus is required to activate mammalian target of rapamycin (mTORC1) and stimulate maximal muscle protein synthesis during negative energy balance.',
      sourceCitation:
        'Wolfe RR. The underappreciated role of muscle in health and disease. Am J Clin Nutr. 2006;84(3):475-482. doi:10.1093/ajcn/84.3.475',
      publishedUrl: 'https://pubmed.ncbi.nlm.nih.gov/16960159/',
      isApproved: true,
    },
  });

  await prisma.contentClaim.upsert({
    where: { claimKey: 'GLP1_LEAN_MASS_DEFENSE' },
    update: {},
    create: {
      claimKey: 'GLP1_LEAN_MASS_DEFENSE',
      claimText:
        'Without progressive resistance stimuli and clinical protein supplementation (>= 1.5g/kg), 25% to 40% of total mass reduction on GLP-1 receptor agonists consists of fat-free skeletal muscle mass.',
      sourceCitation:
        'Wilding JPH, et al. Once-Weekly Semaglutide in Adults with Overweight or Obesity (STEP 1). N Engl J Med. 2021;384(11):989-1002. doi:10.1056/NEJMoa2032183',
      publishedUrl: 'https://www.nejm.org/doi/full/10.1056/NEJMoa2032183',
      isApproved: true,
    },
  });

  await prisma.contentClaim.upsert({
    where: { claimKey: 'HOME_NURSE_INJECTION_ADHERENCE' },
    update: {},
    create: {
      claimKey: 'HOME_NURSE_INJECTION_ADHERENCE',
      claimText:
        'First-dose in-person clinical training reduces patient injection error rates from 38% to under 4% and increases 12-week protocol continuation beyond 80%.',
      sourceCitation:
        'National Health Service (NHS) Subcutaneous Injection Adherence Registry & Clinical Audit, 2023.',
      publishedUrl: 'https://www.england.nhs.uk/medicines-optimisation/',
      isApproved: true,
    },
  });

  // Seed Serviceable Pincodes
  const pincodes = [
    { pincode: '560001', city: 'Bengaluru', state: 'Karnataka' },
    { pincode: '560034', city: 'Bengaluru', state: 'Karnataka' },
    { pincode: '560038', city: 'Bengaluru', state: 'Karnataka' },
    { pincode: '560066', city: 'Bengaluru', state: 'Karnataka' },
    { pincode: '400001', city: 'Mumbai', state: 'Maharashtra' },
    { pincode: '400050', city: 'Mumbai', state: 'Maharashtra' },
    { pincode: '110001', city: 'New Delhi', state: 'Delhi' },
    { pincode: '110016', city: 'New Delhi', state: 'Delhi' },
    { pincode: '500001', city: 'Hyderabad', state: 'Telangana' },
    { pincode: '500081', city: 'Hyderabad', state: 'Telangana' },
  ];

  for (const pin of pincodes) {
    await prisma.serviceablePincode.upsert({
      where: { pincode: pin.pincode },
      update: {},
      create: {
        pincode: pin.pincode,
        city: pin.city,
        state: pin.state,
        isServiceable: true,
        isColdChainServiceable: true,
        standardDeliveryDays: 2,
      },
    });
  }

  console.log('✅ Seed completed successfully:');
  console.log(`- Organization: ${org.name}`);
  console.log(`- Doctor: ${doctor.email} (Password: Password123!)`);
  console.log(`- Coach: ${coach.email} (Password: Password123!)`);
  console.log(`- Patient: ${patient.email} (Password: Password123!)`);
  console.log(`- Products: ${starterProduct.title}, ${pouchProduct.title}, ${quarterlyProduct.title}`);
  console.log(`- Pharmacy: ${pharmacy.name}`);
  console.log(`- Clinic: ${clinic.name}`);
}

main()
  .catch((e) => {
    console.error('❌ Error during seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
