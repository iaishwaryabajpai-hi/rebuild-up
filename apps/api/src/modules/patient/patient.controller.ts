import { screenDraft } from './order-sign-screen';
import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  BadRequestException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { OnboardingStage, UserRole } from '@prisma/client';
import { PatientService, UpdateProfileDto, OnboardPatientDto } from './patient.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

@Controller('patients')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class PatientController {
  constructor(private readonly patientService: PatientService) {}

  @Get('me')
  async getMyProfile(@Req() req: any) {
    return this.patientService.getProfile(req.user.id);
  }

  @Put('me')
  async updateMyProfile(@Req() req: any, @Body() dto: UpdateProfileDto) {
    return this.patientService.updateProfile(req.user.id, dto);
  }

  @Get('me/today')
  async getMyTodayView(@Req() req: any) {
    return this.patientService.getTodayView(req.user.id);
  }

  @Patch('me/onboarding')
  async updateMyOnboarding(@Req() req: any, @Body('stage') stage: OnboardingStage) {
    return this.patientService.updateOnboardingStage(req.user.id, stage);
  }

  @Post('me/checkout')
  async checkoutMembership(
    @Req() req: any,
    @Body()
    dto: {
      tier: string;
      price: string;
      amountInr: number;
      paymentMethod: string;
      transactionRef?: string;
    },
  ) {
    return this.patientService.processMembershipCheckout(req.user.id, dto);
  }

  @Post(':id/approve-plan')
  @Roles(UserRole.CLINICIAN, UserRole.MEDICAL_ADMIN, UserRole.SUPER_ADMIN)
  async approvePatientPlan(
    @Param('id') id: string,
    @Req() req: any,
    @Body() dto: { drug?: string; dose?: string },
  ) {
    if (req.user.role === UserRole.CLINICIAN) await this.patientService.requireDoctorPatient(req.user.id, id);
    return this.patientService.approveCarePlan(id, req.user.id, dto);
  }

  @Get('me/shipments')
  @Roles(UserRole.PATIENT)
  myShipments(@Req() req:any){return this.patientService.patientShipments(req.user.id);}

  @Get('me/meals')
  async getMyMeals(@Req() req: any, @Query('limit') limit?: string) {
    return this.patientService.getPatientMeals(req.user.id, limit ? parseInt(limit, 10) : 20);
  }

  @Post('me/meals')
  async logMyMeal(@Req() req: any, @Body() dto: any) {
    return this.patientService.logMeal(req.user.id, dto);
  }

  @Get('me/vitals')
  async getMyVitals(@Req() req: any, @Query('limit') limit?: string) {
    return this.patientService.getPatientVitals(req.user.id, limit ? parseInt(limit, 10) : 50);
  }

  @Post('me/vitals')
  async logMyVital(@Req() req: any, @Body() dto: any) {
    return this.patientService.logVital(req.user.id, dto);
  }

  @Post('me/water')
  async logMyWater(@Req() req: any, @Body('amountMl') amountMl?: number) {
    return this.patientService.logWater(req.user.id, amountMl || 250);
  }

  @Post('me/symptoms')
  async logMySymptom(@Req() req: any, @Body() dto: any) {
    return this.patientService.logSymptom(req.user.id, dto);
  }

  @Get('me/workouts')
  async getMyWorkouts(@Req() req: any, @Query('limit') limit?: string) {
    return this.patientService.getWorkouts(req.user.id, limit ? parseInt(limit, 10) : 20);
  }

  @Post('me/workouts')
  async logMyWorkout(@Req() req: any, @Body() dto: any) {
    return this.patientService.logWorkout(req.user.id, dto);
  }

  @Get('me/messages')
  async getMyMessages(@Req() req: any, @Query('channel') channel?: string) {
    return this.patientService.getMessages(req.user.id, channel);
  }

  @Post('me/messages')
  async sendMyMessage(
    @Req() req: any,
    @Body('content') content: string,
    @Body('channel') channel?: string,
    @Body('senderRole') senderRole?: string,
  ) {
    return this.patientService.sendMessage(
      req.user.id,
      req.user.role || 'PATIENT',
      content,
      channel,
    );
  }

  @Get('me/access-logs')
  async getMyAccessLogs(@Req() req: any) {
    return this.patientService.getAccessLogs(req.user.id);
  }

  @Get('me/export')
  async exportMyData(@Req() req: any) {
    return this.patientService.exportPatientData(req.user.id);
  }

  @Post('me/pre-visit')
  async submitMyPreVisit(@Req() req: any, @Body() answers: any) {
    return this.patientService.submitPreVisitAnswers(req.user.id, answers);
  }

  @Get('me/devices')
  async getMyDevices(@Req() req: any) {
    return this.patientService.getDevices(req.user.id);
  }

  @Post('me/devices/link')
  async linkMyDevice(
    @Req() req: any,
    @Body() dto: { provider: string; name: string; externalId?: string },
  ) {
    return this.patientService.linkDevice(req.user.id, dto);
  }

  @Post('me/devices/sync-steps')
  async syncDeviceSteps(
    @Req() req: any,
    @Body() dto: { provider: string; steps: number; date?: string },
  ) {
    return this.patientService.syncDeviceSteps(req.user.id, dto);
  }

  @Get()
  @Roles(
    UserRole.CLINICIAN,
    UserRole.COACH,
    UserRole.COORDINATOR,
    UserRole.MEDICAL_ADMIN,
    UserRole.ORG_ADMIN,
    UserRole.SUPER_ADMIN,
  )
  async listPatients(
    @Req() req: any,
    @Query('search') search?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.patientService.listPatients({
      doctorId: req.user.role === UserRole.CLINICIAN ? req.user.id : undefined,
      search,
      limit: limit ? parseInt(limit, 10) : 50,
      offset: offset ? parseInt(offset, 10) : 0,
    });
  }

  @Post('intake')
  @Roles(UserRole.CLINICIAN)
  startIntake(@Req() req:any,@Body() data:Parameters<PatientService['startIntake']>[1]) {
    return this.patientService.startIntake(req.user.id,data);
  }

  @Post('onboard')
  @Roles(
    UserRole.CLINICIAN,
    UserRole.COACH,
    UserRole.COORDINATOR,
    UserRole.MEDICAL_ADMIN,
    UserRole.ORG_ADMIN,
    UserRole.SUPER_ADMIN,
  )
  async onboardPatient(@Req() req: any, @Body() dto: OnboardPatientDto) {
    return this.patientService.onboardPatient(req.user.id, dto);
  }

  @Post('cohort-followups')
  @Roles(UserRole.CLINICIAN)
  scheduleCohort(@Req() req:any,@Body() body:Parameters<PatientService['scheduleCohort']>[1]) {
    return this.patientService.scheduleCohort(req.user.id,body);
  }

  @Post('cohort-message')
  @Roles(UserRole.CLINICIAN)
  messageCohort(@Req() req:any,@Body() body:Parameters<PatientService['messageCohort']>[1]) {
    return this.patientService.messageCohort(req.user.id,body);
  }

  @Get('inbox-threads')
  @Roles(UserRole.CLINICIAN)
  inboxThreads(@Req() req:any) {return this.patientService.inboxThreads(req.user.id);}

  @Get(':id')
  @Roles(
    UserRole.CLINICIAN,
    UserRole.COACH,
    UserRole.COORDINATOR,
    UserRole.MEDICAL_ADMIN,
    UserRole.ORG_ADMIN,
    UserRole.SUPER_ADMIN,
  )
  async getPatientById(@Req() req: any, @Param('id') id: string) {
    if (req.user.role === UserRole.CLINICIAN) await this.patientService.requireDoctorPatient(req.user.id, id);
    return this.patientService.getProfile(id);
  }

  @Get(':id/today')
  @Roles(
    UserRole.CLINICIAN,
    UserRole.COACH,
    UserRole.COORDINATOR,
    UserRole.MEDICAL_ADMIN,
    UserRole.ORG_ADMIN,
    UserRole.SUPER_ADMIN,
  )
  async getPatientTodayById(@Req() req: any, @Param('id') id: string) {
    if (req.user.role === UserRole.CLINICIAN) await this.patientService.requireDoctorPatient(req.user.id, id);
    return this.patientService.getTodayView(id);
  }

  @Get(':id/meals')
  @Roles(
    UserRole.CLINICIAN,
    UserRole.COACH,
    UserRole.COORDINATOR,
    UserRole.MEDICAL_ADMIN,
    UserRole.ORG_ADMIN,
    UserRole.SUPER_ADMIN,
  )
  async getPatientMeals(
    @Req() req: any, @Param('id') id: string,
    @Query('limit') limit?: string
  ) {
    if (req.user.role === UserRole.CLINICIAN) await this.patientService.requireDoctorPatient(req.user.id, id);
    return this.patientService.getPatientMeals(id, limit ? parseInt(limit, 10) : 20);
  }

  @Get(':id/home-logistics')
  @Roles(UserRole.CLINICIAN,UserRole.MEDICAL_ADMIN)
  async homeLogistics(@Req() req:any,@Param('id') id:string) {
    if(req.user.role==='CLINICIAN') await this.patientService.requireDoctorPatient(req.user.id,id);
    return this.patientService.homeLogistics(id);
  }

  @Post(':id/home-logistics/:visitId/nurse')
  @Roles(UserRole.CLINICIAN)
  async assignHomeNurse(@Req() req:any,@Param('id') id:string,@Param('visitId') visitId:string,@Body() body:Parameters<PatientService['assignHomeNurse']>[3]) {
    await this.patientService.requireDoctorPatient(req.user.id,id);
    return this.patientService.assignHomeNurse(id,req.user.id,visitId,body);
  }

  @Post(':id/regimen/review-new')
  @Roles(UserRole.CLINICIAN, UserRole.MEDICAL_ADMIN)
  async reviewNewDraft(
    @Req() req: any,
    @Param('id') id: string,
    @Body()
    draft: Parameters<typeof screenDraft>[5] & {
      genericName: string;
      brandName?: string;
      strength: string;
      route: string;
    },
  ) {
    if (req.user.role === UserRole.CLINICIAN) await this.patientService.requireDoctorPatient(req.user.id, id);
    const chart = await this.patientService.medicationNewReview(id, draft.genericName, draft.brandName);
    const candidate = {
      id: 'draft-new',
      genericName: draft.genericName,
      strength: draft.strength || '',
      route: draft.route || 'Subcutaneous',
    };
    return {
      ...chart,
      screen: await screenDraft(req.user.id, id, candidate, chart.activeRegimen, chart.allergyRecords, draft),
    };
  }

  @Post(':id/regimen/:medicationId/review')
  @Roles(UserRole.CLINICIAN,UserRole.MEDICAL_ADMIN)
  async reviewDraft(@Req() req:any,@Param('id') id:string,@Param('medicationId') medicationId:string,@Body() draft:Parameters<typeof screenDraft>[5]) {
    if(req.user.role==='CLINICIAN') await this.patientService.requireDoctorPatient(req.user.id,id);
    const chart=await this.patientService.medicationReview(id,medicationId);
    const drug=chart.activeRegimen.find(m=>m.id===medicationId)!;
    return {...chart,screen:await screenDraft(req.user.id,id,drug,chart.activeRegimen,chart.allergyRecords,draft)};
  }

  @Get(':id/regimen/:medicationId/review')
  @Roles(UserRole.CLINICIAN,UserRole.MEDICAL_ADMIN)
  async medicationReview(@Req() req:any,@Param('id') id:string,@Param('medicationId') medicationId:string) {
    if(req.user.role==='CLINICIAN') await this.patientService.requireDoctorPatient(req.user.id,id);
    return this.patientService.medicationReview(id,medicationId);
  }

  @Get(':id/regimen')
  @Roles(UserRole.CLINICIAN,UserRole.MEDICAL_ADMIN)
  async chartRegimen(@Req() req:any,@Param('id') id:string) {
    if (req.user.role === UserRole.CLINICIAN) await this.patientService.requireDoctorPatient(req.user.id,id);
    return this.patientService.chartRegimen(id);
  }

  @Get(':id/labs')
  @Roles(UserRole.CLINICIAN,UserRole.MEDICAL_ADMIN)
  async chartLabs(@Req() req:any,@Param('id') id:string) {
    if (req.user.role === UserRole.CLINICIAN) await this.patientService.requireDoctorPatient(req.user.id,id);
    return this.patientService.chartLabs(id);
  }

  @Get(':id/document-requests')
  @Roles(UserRole.CLINICIAN)
  async chartDocumentRequests(@Req() req:any,@Param('id') id:string) {
    await this.patientService.requireDoctorPatient(req.user.id,id);
    return this.patientService.chartDocumentRequests(id,req.user.id);
  }

  @Get(':id/task-history')
  @Roles(UserRole.CLINICIAN,UserRole.MEDICAL_ADMIN)
  async taskHistory(@Req() req:any,@Param('id') id:string) {
    if(req.user.role===UserRole.CLINICIAN) await this.patientService.requireDoctorPatient(req.user.id,id);
    return this.patientService.taskHistory(id);
  }

  @Get(':id/visit-comparison')
  @Roles(UserRole.CLINICIAN,UserRole.MEDICAL_ADMIN)
  async visitComparison(@Req() req:any,@Param('id') id:string) {
    if(req.user.role===UserRole.CLINICIAN) await this.patientService.requireDoctorPatient(req.user.id,id);
    return this.patientService.visitComparison(id);
  }

  @Get(':id/vitals')
  @Roles(
    UserRole.CLINICIAN,
    UserRole.COACH,
    UserRole.COORDINATOR,
    UserRole.MEDICAL_ADMIN,
    UserRole.ORG_ADMIN,
    UserRole.SUPER_ADMIN,
  )
  async getPatientVitals(
    @Req() req: any, @Param('id') id: string,
    @Query('limit') limit?: string, @Query('latest') latest?: string
  ) {
    if (req.user.role === UserRole.CLINICIAN) await this.patientService.requireDoctorPatient(req.user.id, id);
    if (latest === 'true') return this.patientService.latestVitalsByType(id);
    return this.patientService.getPatientVitals(id, limit ? parseInt(limit, 10) : 50);
  }

  @Post(':id/vitals')
  @Roles(
    UserRole.CLINICIAN,
    UserRole.COACH,
    UserRole.MEDICAL_ADMIN,
    UserRole.SUPER_ADMIN,
  )
  async recordPatientVital(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: { type: string; value: number; unit: string },
  ) {
    if (req.user.role === UserRole.CLINICIAN) await this.patientService.requireDoctorPatient(req.user.id, id);
    const allowedTypes = [
      'WEIGHT',
      'WAIST_CIRCUMFERENCE',
      'BLOOD_PRESSURE_SYSTOLIC',
      'BLOOD_PRESSURE_DIASTOLIC',
      'HEART_RATE',
      'HEIGHT',
      'STEPS',
    ];
    if (!dto?.type || !allowedTypes.includes(dto.type)) {
      throw new BadRequestException('Select a supported vital type.');
    }
    const numericValue = Number(dto.value);
    if (!Number.isFinite(numericValue) || numericValue <= 0) {
      throw new BadRequestException('Measurement value must be greater than zero.');
    }
    const unit = dto.unit?.trim();
    if (!unit) {
      throw new BadRequestException('Measurement unit is required.');
    }
    return this.patientService.logVital(id, {
      type: dto.type,
      value: numericValue,
      unit,
      source: 'CLINICIAN_ENTERED',
    });
  }

  @Post(':id/messages/resolve')
  @Roles(UserRole.CLINICIAN)
  async resolveThread(@Req() req:any,@Param('id') id:string,@Body() data:{channel:string;lastMessageId:string}) {
    await this.patientService.requireDoctorPatient(req.user.id,id);
    return this.patientService.resolveThread(id,data.channel,data.lastMessageId);
  }

  @Get(':id/messages')
  @Roles(
    UserRole.CLINICIAN,
    UserRole.COACH,
    UserRole.COORDINATOR,
    UserRole.MEDICAL_ADMIN,
    UserRole.ORG_ADMIN,
    UserRole.SUPER_ADMIN,
  )
  async getPatientMessages(
    @Req() req: any, @Param('id') id: string,
    @Query('channel') channel?: string,
  ) {
    if (req.user.role === UserRole.CLINICIAN) await this.patientService.requireDoctorPatient(req.user.id, id);
    return this.patientService.getMessages(id, channel,true);
  }

  @Post(':id/messages')
  @Roles(
    UserRole.CLINICIAN,
    UserRole.COACH,
    UserRole.COORDINATOR,
    UserRole.MEDICAL_ADMIN,
    UserRole.ORG_ADMIN,
    UserRole.SUPER_ADMIN,
  )
  async sendPatientMessage(
    @Param('id') id: string,
    @Req() req: any,
    @Body('content') content: string,
    @Body('channel') channel?: string,
    @Body('senderRole') senderRole?: string,
  ) {
    const role = req.user.role === 'CLINICIAN' ? 'DOCTOR' : req.user.role;
    if (req.user.role === UserRole.CLINICIAN) await this.patientService.requireDoctorPatient(req.user.id, id);
    return this.patientService.sendMessage(id, role, content, channel, req.user.id);
  }
}
