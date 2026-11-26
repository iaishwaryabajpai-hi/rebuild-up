import { PrismaService } from '../../common/prisma/prisma.service';

// A paid request carries the current assignment. Older clinical plans predate care requests.
export async function doctorPatientIds(prisma: PrismaService, clinicianId: string) {
  const [assigned, plans] = await Promise.all([
    prisma.careRequest.findMany({where:{clinicianId,submittedAt:{not:null}},select:{patientId:true}}),
    prisma.carePlan.findMany({where:{createdBy:clinicianId},distinct:['patientId'],select:{patientId:true}}),
  ]);
  const legacy = plans.length ? await prisma.user.findMany({
    where:{id:{in:plans.map(p=>p.patientId)},careRequest:null},select:{id:true},
  }) : [];
  return [...new Set([...assigned.map(r=>r.patientId), ...legacy.map(p=>p.id)])];
}
