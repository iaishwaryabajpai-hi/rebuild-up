import { Job } from 'bullmq';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface MedicationReminderJobData {
  medicationId: string;
  patientId: string;
  reminderTime: string;
}

export async function processMedicationReminder(job: Job<MedicationReminderJobData>) {
  const { medicationId, patientId, reminderTime } = job.data;
  console.log(`[Worker] Processing medication reminder for patient ${patientId}, med: ${medicationId}, time: ${reminderTime}`);

  const medication = await prisma.medication.findUnique({
    where: { id: medicationId },
    include: {
      prescriptions: {
        orderBy: { version: 'desc' },
        take: 1,
      },
    },
  });

  if (!medication || medication.status !== 'ACTIVE') {
    console.log(`[Worker] Medication ${medicationId} is not active. Skipping.`);
    return;
  }

  // Push notification or scheduled alert could be dispatched here
  console.log(`[Worker] Dispatched dose reminder for: ${medication.genericName} (${medication.prescriptions[0]?.sigText})`);
}
