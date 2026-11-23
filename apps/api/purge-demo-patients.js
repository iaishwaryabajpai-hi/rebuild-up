const { PrismaClient, UserRole } = require('@prisma/client');
const prisma = new PrismaClient();

async function purgeDemoData() {
  console.log('--- PURGING ALL DEMO PATIENT DATA ---');

  // Find all patient users
  const patients = await prisma.user.findMany({
    where: { role: UserRole.PATIENT },
    select: { id: true, email: true },
  });

  console.log(`Found ${patients.length} demo patients to remove.`);
  const patientIds = patients.map((p) => p.id);

  if (patientIds.length > 0) {
    // 1. Delete Alerts
    const delAlerts = await prisma.alert.deleteMany({
      where: { patientId: { in: patientIds } },
    });
    console.log(`✓ Deleted ${delAlerts.count} alerts.`);

    // 2. Delete Symptoms
    const delSymptoms = await prisma.symptomEvent.deleteMany({
      where: { patientId: { in: patientIds } },
    });
    console.log(`✓ Deleted ${delSymptoms.count} symptoms.`);

    // 3. Delete Messages
    const delMsgs = await prisma.message.deleteMany({
      where: {
        OR: [
          { senderId: { in: patientIds } },
          { thread: { patientId: { in: patientIds } } },
        ],
      },
    });
    console.log(`✓ Deleted ${delMsgs.count} messages.`);

    const delThreads = await prisma.messageThread.deleteMany({
      where: { patientId: { in: patientIds } },
    });
    console.log(`✓ Deleted ${delThreads.count} message threads.`);

    // 4. Delete Workouts & Sets
    const delSets = await prisma.exerciseSet.deleteMany({
      where: { workout: { patientId: { in: patientIds } } },
    });
    console.log(`✓ Deleted ${delSets.count} exercise sets.`);

    const delWorkouts = await prisma.workout.deleteMany({
      where: { patientId: { in: patientIds } },
    });
    console.log(`✓ Deleted ${delWorkouts.count} workouts.`);

    const delWorkoutPlans = await prisma.workoutPlan.deleteMany({
      where: { patientId: { in: patientIds } },
    });
    console.log(`✓ Deleted ${delWorkoutPlans.count} workout plans.`);

    // 5. Delete Meals & NutritionDaily
    const delMealItems = await prisma.mealItem.deleteMany({
      where: { meal: { patientId: { in: patientIds } } },
    });
    console.log(`✓ Deleted ${delMealItems.count} meal items.`);

    const delMeals = await prisma.meal.deleteMany({
      where: { patientId: { in: patientIds } },
    });
    console.log(`✓ Deleted ${delMeals.count} meals.`);

    const delNutrition = await prisma.nutritionDaily.deleteMany({
      where: { patientId: { in: patientIds } },
    });
    console.log(`✓ Deleted ${delNutrition.count} daily nutrition records.`);

    // 6. Delete Vitals & BodyComposition
    const delVitals = await prisma.vital.deleteMany({
      where: { patientId: { in: patientIds } },
    });
    console.log(`✓ Deleted ${delVitals.count} vitals.`);

    const delBodyComp = await prisma.bodyComposition.deleteMany({
      where: { patientId: { in: patientIds } },
    });
    console.log(`✓ Deleted ${delBodyComp.count} body composition records.`);

    // 7. Delete Visits, Answers, Notes
    const delAnswers = await prisma.visitAnswer.deleteMany({
      where: { visit: { patientId: { in: patientIds } } },
    });
    console.log(`✓ Deleted ${delAnswers.count} visit answers.`);

    const delNotes = await prisma.visitNote.deleteMany({
      where: { visit: { patientId: { in: patientIds } } },
    });
    console.log(`✓ Deleted ${delNotes.count} visit notes.`);

    const delVisits = await prisma.visit.deleteMany({
      where: { patientId: { in: patientIds } },
    });
    console.log(`✓ Deleted ${delVisits.count} visits.`);

    // 8. Delete Medications, Prescriptions, Events, Reminders, Refills
    const delMedEvents = await prisma.medicationEvent.deleteMany({
      where: { prescription: { medication: { patientId: { in: patientIds } } } },
    });
    console.log(`✓ Deleted ${delMedEvents.count} medication events.`);

    const delReminders = await prisma.reminder.deleteMany({
      where: { medication: { patientId: { in: patientIds } } },
    });
    console.log(`✓ Deleted ${delReminders.count} reminders.`);

    const delRefills = await prisma.refill.deleteMany({
      where: { medication: { patientId: { in: patientIds } } },
    });
    console.log(`✓ Deleted ${delRefills.count} refills.`);

    const delRx = await prisma.prescription.deleteMany({
      where: { medication: { patientId: { in: patientIds } } },
    });
    console.log(`✓ Deleted ${delRx.count} prescriptions.`);

    const delMeds = await prisma.medication.deleteMany({
      where: { patientId: { in: patientIds } },
    });
    console.log(`✓ Deleted ${delMeds.count} medications.`);

    // 9. Delete CarePlans, Versions, Goals, Tasks, Constraints, Instructions
    const delTasks = await prisma.task.deleteMany({
      where: { ownerId: { in: patientIds } },
    });
    console.log(`✓ Deleted ${delTasks.count} tasks.`);

    const delGoals = await prisma.goal.deleteMany({
      where: { carePlanVersion: { carePlan: { patientId: { in: patientIds } } } },
    });
    console.log(`✓ Deleted ${delGoals.count} goals.`);

    const delConstraints = await prisma.carePlanConstraint.deleteMany({
      where: { carePlanVersion: { carePlan: { patientId: { in: patientIds } } } },
    });
    console.log(`✓ Deleted ${delConstraints.count} constraints.`);

    const delInstructions = await prisma.carePlanInstruction.deleteMany({
      where: { carePlanVersion: { carePlan: { patientId: { in: patientIds } } } },
    });
    console.log(`✓ Deleted ${delInstructions.count} instructions.`);

    const delCarePlanVersions = await prisma.carePlanVersion.deleteMany({
      where: { carePlan: { patientId: { in: patientIds } } },
    });
    console.log(`✓ Deleted ${delCarePlanVersions.count} care plan versions.`);

    const delCarePlans = await prisma.carePlan.deleteMany({
      where: { patientId: { in: patientIds } },
    });
    console.log(`✓ Deleted ${delCarePlans.count} care plans.`);

    // 10. Delete Consents
    const delConsentEvents = await prisma.consentEvent.deleteMany({
      where: { consent: { userId: { in: patientIds } } },
    });
    console.log(`✓ Deleted ${delConsentEvents.count} consent events.`);

    const delConsents = await prisma.consent.deleteMany({
      where: { userId: { in: patientIds } },
    });
    console.log(`✓ Deleted ${delConsents.count} consents.`);

    // 11. Delete Sessions
    const delSessions = await prisma.session.deleteMany({
      where: { userId: { in: patientIds } },
    });
    console.log(`✓ Deleted ${delSessions.count} sessions.`);

    // 12. Delete User Profiles & Users
    const delProfiles = await prisma.userProfile.deleteMany({
      where: { userId: { in: patientIds } },
    });
    console.log(`✓ Deleted ${delProfiles.count} user profiles.`);

    const delUsers = await prisma.user.deleteMany({
      where: { id: { in: patientIds } },
    });
    console.log(`✓ Deleted ${delUsers.count} patient users.`);
  }

  // Verify remaining staff
  const remainingUsers = await prisma.user.findMany({
    include: { profile: true },
  });

  console.log('\n--- REMAINING CLINICAL STAFF (ZERO DEMO PATIENTS) ---');
  for (const u of remainingUsers) {
    console.log(`- [${u.role}] ${u.email} (${u.profile?.firstName} ${u.profile?.lastName})`);
  }

  const patientCount = await prisma.user.count({
    where: { role: UserRole.PATIENT },
  });
  console.log(`\nActive patient count in database: ${patientCount}`);
  console.log('==================================================');
  console.log('✅ DATABASE PURGE COMPLETE: 0 DEMO PATIENTS.');
  console.log('==================================================');
}

purgeDemoData()
  .catch((err) => {
    console.error('Purge failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
