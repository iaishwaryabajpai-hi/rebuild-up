import { Job } from 'bullmq';
import { PrismaClient, AlertSeverity, AlertStatus } from '@prisma/client';

const prisma = new PrismaClient();

export interface AlertEscalationJobData {
  alertId: string;
}

export async function processAlertEscalation(job: Job<AlertEscalationJobData>) {
  const { alertId } = job.data;
  console.log(`[Worker] Evaluating alert escalation for alert ${alertId}`);

  const alert = await prisma.alert.findUnique({
    where: { id: alertId },
  });

  if (!alert || alert.status !== AlertStatus.OPEN) {
    return;
  }

  // If URGENT alert has been OPEN for more than 15 minutes, log escalation
  const ageMinutes = (Date.now() - alert.triggeredAt.getTime()) / (1000 * 60);
  if (alert.severity === AlertSeverity.URGENT && ageMinutes > 15) {
    console.warn(`[ESCALATION] Alert ${alertId} (${alert.title}) has remained OPEN for ${Math.round(ageMinutes)}m! Escalating to on-call supervisor.`);
  }
}
