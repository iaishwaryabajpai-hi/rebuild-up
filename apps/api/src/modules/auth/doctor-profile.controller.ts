import { BadRequestException, Body, Controller, Delete, Get, Header, HttpCode, NotFoundException, Put, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { IsISO8601, IsString, IsUUID, Length, Matches } from 'class-validator';
import { UserRole } from '@prisma/client';
import { eligibleCover } from './doctor-cover';
import { Roles } from './decorators/roles.decorator';
import { RolesGuard } from './guards/roles.guard';
import { PrismaService } from '../../common/prisma/prisma.service';

class DoctorContact {
  @IsString() @Length(1, 100) @Matches(/\S/) firstName!: string;
  @IsString() @Length(1, 100) @Matches(/\S/) lastName!: string;
  @IsString() @Matches(/^(?:[+0-9() -]{7,25})?$/) phone!: string;
}

class SaveCover {
  @IsUUID() replacementId!: string;
  @IsISO8601({strict:true}) @Matches(/(?:Z|[+-]\d{2}:\d{2})$/) startsAt!: string;
  @IsISO8601({strict:true}) @Matches(/(?:Z|[+-]\d{2}:\d{2})$/) endsAt!: string;
}

class SavePreferences {
  @IsString() @Length(0, 300) signature!: string;
}

const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
type WorkingWindow = {dayOfWeek:number; startTime:string; endTime:string};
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
      this.prisma.doctor.findUnique({where: {userId}, select: {registrationNumber: true, medicalCouncil: true, qualifications: true, specialties: true, isVerified: true, verifiedAt: true}}),
    ]);
    return {...account, credentials};
  }

  @Get('cover')
  @Header('Cache-Control', 'no-store')
  async cover(@Req() req: {user: {id:string}}) {
    const doctor = await this.prisma.doctor.findUnique({
      where: {userId:req.user.id},
      select:{id:true, cover:{select:{startsAt:true, endsAt:true, replacementId:true}}},
    });
    if (!doctor) return {cover:null, candidates:[]};
    const candidates = await this.prisma.doctor.findMany({
      where:await eligibleCover(this.prisma, doctor.id),
      select:{id:true,user:{select:{profile:{select:{firstName:true,lastName:true}}}}},
    });
    return {cover:doctor.cover, candidates:candidates.map(candidate => ({
      id:candidate.id,
      name:[candidate.user.profile?.firstName, candidate.user.profile?.lastName].filter(Boolean).join(' ') || 'Verified clinician',
    }))};
  }

  @Put('cover')
  async saveCover(@Req() req: {user: {id:string}}, @Body() input:SaveCover) {
    const startsAt = new Date(input.startsAt);
    const endsAt = new Date(input.endsAt);
    if (!Number.isFinite(+startsAt) || !Number.isFinite(+endsAt) || endsAt <= startsAt || +endsAt <= Date.now()) {
      throw new BadRequestException('Choose a cover window that ends in the future.');
    }
    return this.prisma.$transaction(async tx => {
      const doctor = await tx.doctor.findUnique({where:{userId:req.user.id},select:{id:true}});
      if (!doctor || !await tx.doctor.findFirst({where:{AND:[{id:input.replacementId},await eligibleCover(tx, doctor.id)]}})) {
        throw new NotFoundException('Covering clinician unavailable in your clinic or organization.');
      }
      const data = {replacementId:input.replacementId, startsAt, endsAt};
      return tx.doctorCover.upsert({where:{doctorId:doctor.id},create:{doctorId:doctor.id,...data},update:data,
        select:{startsAt:true,endsAt:true,replacementId:true}});
    });
  }

  @Delete('cover')
  @HttpCode(204)
  async removeCover(@Req() req: {user: {id:string}}) {
    await this.prisma.doctorCover.deleteMany({where:{doctor:{userId:req.user.id}}});
  }

  @Get('connections')
  @Header('Cache-Control','no-store')
  connections() {
    const env = process.env;
    let shipmentSensors = false;
    try {
      const keys: Record<string,string> = JSON.parse(env.SHIPMENT_SENSOR_TOKEN_HASHES || '{}');
      shipmentSensors = Object.values(keys).some(hash=>typeof hash==='string' && /^[0-9a-f]{64}$/i.test(hash));
    } catch { shipmentSensors = false; }
    const https = (url?:string) => {
      try { return new URL(url || '').protocol === 'https:'; }
      catch { return false; }
    };
    return {
      video: Boolean(env.DAILY_API_KEY?.trim() || env.VIDEO_PROVIDER_KEY?.trim()),
      laboratory: Boolean(https(env.LAB_FHIR_BASE_URL) && env.LAB_FHIR_ACCESS_TOKEN?.trim() && /^[0-9a-f]{64}$/i.test(env.LAB_RESULT_TOKEN_HASH || '')),
      prescribing: Boolean(https(env.CDS_ORDER_SIGN_URL) && env.CDS_ORDER_SIGN_TOKEN?.trim()),
      shipmentSensors,
    };
  }

  @Get('preferences')
  @Header('Cache-Control','no-store')
  async preferences(@Req() req: {user:{id:string}}) {
    const userId = req.user.id;
    const [profile, doctor] = await Promise.all([
      this.prisma.userProfile.findUnique({where:{userId},select:{consultationSignature:true}}),
      this.prisma.doctor.findUnique({where:{userId},select:{availabilities:{
        where:{isAvailable:true},select:{dayOfWeek:true,startTime:true,endTime:true},
        orderBy:[{dayOfWeek:'asc'},{startTime:'asc'}],
      }}}),
    ]);
    return {signature:profile?.consultationSignature || '', hours:doctor?.availabilities ?? null};
  }

  @Put('preferences')
  async savePreferences(@Req() req:{user:{id:string}}, @Body() input:SavePreferences) {
    const userId = req.user.id;
    const consultationSignature = input.signature.trim() || null;
    await this.prisma.userProfile.upsert({
      where:{userId}, create:{userId,firstName:'',lastName:'',consultationSignature}, update:{consultationSignature},
    });
    return {signature:consultationSignature || ''};
  }

  @Put('working-hours')
  async saveHours(@Req() req:{user:{id:string}}, @Body('hours') value:unknown) {
    if (!Array.isArray(value) || value.length > 28 || value.some((window:WorkingWindow) =>
      !window || !Number.isInteger(window.dayOfWeek) || window.dayOfWeek < 0 || window.dayOfWeek > 6 ||
      typeof window.startTime !== 'string' || typeof window.endTime !== 'string' ||
      !timePattern.test(window.startTime) || !timePattern.test(window.endTime) || window.endTime <= window.startTime)) {
      throw new BadRequestException('Enter valid working hours with an end time after each start.');
    }
    const hours = (value as WorkingWindow[]).map(({dayOfWeek,startTime,endTime})=>({dayOfWeek,startTime,endTime}))
      .sort((a,b)=>a.dayOfWeek-b.dayOfWeek || a.startTime.localeCompare(b.startTime));
    if (hours.some((window,index)=>index>0 && hours[index-1]?.dayOfWeek===window.dayOfWeek &&
      hours[index-1]!.endTime>window.startTime)) throw new BadRequestException('Working hours on the same day cannot overlap.');
    const doctor = await this.prisma.doctor.findUnique({where:{userId:req.user.id},select:{id:true}});
    if (!doctor) throw new NotFoundException('Doctor profile unavailable.');
    await this.prisma.$transaction(async tx=>{
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${doctor.id}))`;
      await tx.doctorAvailability.deleteMany({where:{doctorId:doctor.id,isAvailable:true}});
      if (hours.length) await tx.doctorAvailability.createMany({data:hours.map(window=>({doctorId:doctor.id,...window}))});
    });
    return {hours};
  }

  @Put('me')
  async save(@Req() req: {user: {id: string}}, @Body() input: DoctorContact) {
    const userId = req.user.id;
    const data = {firstName: input.firstName.trim(), lastName: input.lastName.trim(), phone: input.phone.trim() || null};
    return this.prisma.userProfile.upsert({where: {userId}, create: {userId, ...data}, update: data, select: {firstName: true, lastName: true, phone: true}});
  }
}
