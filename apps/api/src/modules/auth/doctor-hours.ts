import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

export async function requireDoctorHours(db: Prisma.TransactionClient, userId: string, startsAt: Date, durationMinutes = 30) {
  const hours = await db.doctorAvailability.findMany({
    where:{doctor:{userId},isAvailable:true},select:{dayOfWeek:true,startTime:true,endTime:true},
  });
  if (!hours.length) return;
  const clinicTime = new Date(startsAt.getTime() + 330 * 60_000);
  const clock = clinicTime.toISOString().slice(11,16);
  const end = new Date(clinicTime.getTime()+durationMinutes*60_000);
  const endClock = end.getUTCDate() === clinicTime.getUTCDate() ? end.toISOString().slice(11,16) : '24:00';
  if (!hours.some(window=>window.dayOfWeek===clinicTime.getUTCDay() && window.startTime<=clock && window.endTime>=endClock)) {
    throw new BadRequestException('Choose a time within your working hours in Profile.');
  }
}
