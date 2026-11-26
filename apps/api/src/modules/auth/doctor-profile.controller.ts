import { Body, Controller, Get, Put, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { IsString, Length, Matches } from 'class-validator';
import { UserRole } from '@prisma/client';
import { Roles } from './decorators/roles.decorator';
import { RolesGuard } from './guards/roles.guard';
import { PrismaService } from '../../common/prisma/prisma.service';

class DoctorContact {
  @IsString() @Length(1, 100) @Matches(/\S/) firstName!: string;
  @IsString() @Length(1, 100) @Matches(/\S/) lastName!: string;
  @IsString() @Matches(/^(?:[+0-9() -]{7,25})?$/) phone!: string;
}

@Controller('doctor-profile')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(UserRole.CLINICIAN)
export class DoctorProfileController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('me')
  async read(@Req() req: {user: {id: string}}) {
    const userId = req.user.id;
    const [account, credentials] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({where: {id: userId}, select: {email: true, profile: {select: {firstName: true, lastName: true, phone: true}}}}),
      this.prisma.doctor.findUnique({where: {userId}, select: {registrationNumber: true, medicalCouncil: true, qualifications: true, specialties: true, isVerified: true}}),
    ]);
    return {...account, credentials};
  }

  @Put('me')
  async save(@Req() req: {user: {id: string}}, @Body() input: DoctorContact) {
    const userId = req.user.id;
    const data = {firstName: input.firstName.trim(), lastName: input.lastName.trim(), phone: input.phone.trim() || null};
    return this.prisma.userProfile.upsert({where: {userId}, create: {userId, ...data}, update: data, select: {firstName: true, lastName: true, phone: true}});
  }
}
