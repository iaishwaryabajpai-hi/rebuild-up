/**
 * Rebuild Up — Synthea Longitudinal Patient Simulation CLI Runner
 * Directly seeds 30-day longitudinal clinical history for 8 patient cohorts.
 */
import { PrismaClient } from '@prisma/client';
import { SimulationService } from '../src/modules/simulation/simulation.service';
import { AuditService } from '../src/modules/audit/audit.service';

const prisma = new PrismaClient();
const audit = new AuditService(prisma as any);
const simulation = new SimulationService(prisma as any, audit);

async function main() {
  console.log('⚡ Starting Synthea 30-Day Longitudinal Simulation & Clinical Sync...');
  const result = await simulation.seedLongitudinalSimulation(30);
  console.log('✅ Simulation completed successfully:');
  console.log(JSON.stringify(result.summary, null, 2));
}

main()
  .catch((e) => {
    console.error('❌ Error seeding simulation:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
