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

  @Post('me/approve-plan')
  async approveMyPlan(
    @Req() req: any,
    @Body() dto: { drug?: string; dose?: string },
  ) {
    return this.patientService.approveCarePlan(req.user.id, req.user.id, dto);
  }

  @Post(':id/approve-plan')
  @Roles(UserRole.CLINICIAN, UserRole.MEDICAL_ADMIN, UserRole.SUPER_ADMIN)
  async approvePatientPlan(
    @Param('id') id: string,
    @Req() req: any,
    @Body() dto: { drug?: string; dose?: string },
  ) {
    return this.patientService.approveCarePlan(id, req.user.id, dto);
  }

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
      senderRole || req.user.role || 'PATIENT',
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
    @Query('search') search?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.patientService.listPatients({
      search,
      limit: limit ? parseInt(limit, 10) : 50,
      offset: offset ? parseInt(offset, 10) : 0,
    });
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

  @Get(':id')
  @Roles(
    UserRole.CLINICIAN,
    UserRole.COACH,
    UserRole.COORDINATOR,
    UserRole.MEDICAL_ADMIN,
    UserRole.ORG_ADMIN,
    UserRole.SUPER_ADMIN,
  )
  async getPatientById(@Param('id') id: string) {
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
  async getPatientTodayById(@Param('id') id: string) {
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
    @Param('id') id: string,
    @Query('limit') limit?: string
  ) {
    return this.patientService.getPatientMeals(id, limit ? parseInt(limit, 10) : 20);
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
    @Param('id') id: string,
    @Query('limit') limit?: string
  ) {
    return this.patientService.getPatientVitals(id, limit ? parseInt(limit, 10) : 50);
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
    @Param('id') id: string,
    @Query('channel') channel?: string,
  ) {
    return this.patientService.getMessages(id, channel);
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
    const role = senderRole || (req.user?.role === 'COACH' ? 'COACH' : 'DOCTOR');
    return this.patientService.sendMessage(id, role, content, channel);
  }
}
