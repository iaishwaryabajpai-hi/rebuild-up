import { Prisma } from '@prisma/client';

export async function eligibleCover(db: Prisma.TransactionClient, doctorId: string): Promise<Prisma.DoctorWhereInput> {
  const doctor = await db.doctor.findUnique({
    where: {id: doctorId},
    select: {clinicId: true, user: {select: {organizationMembers: {
      where: {isActive:true, organization:{isActive:true}}, select: {organizationId:true},
    }}}},
  });
  const organizations = doctor?.user.organizationMembers.map(member => member.organizationId) || [];
  return {
    id: {not: doctorId},
    isVerified: true,
    user: {isActive:true, role:'CLINICIAN'},
    OR: [
      ...(doctor?.clinicId ? [{clinicId:doctor.clinicId, clinic:{isActive:true}}] : []),
      {user:{organizationMembers:{some:{isActive:true, organizationId:{in:organizations}}}}},
    ],
  };
}
