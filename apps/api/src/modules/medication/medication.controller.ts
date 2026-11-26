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
import { MedicationStatus, UserRole } from '@prisma/client';
import {
  MedicationService,
  PrescribeMedicationDto,
  UpdatePrescriptionDto,
  RecordAdherenceDto,
} from './medication.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

@Controller('medications')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class MedicationController {
  constructor(private readonly medicationService: MedicationService) {}

  @Get('my')
  async getMyMedications(@Req() req: any, @Query('status') status?: MedicationStatus) {
    return this.medicationService.getPatientMedications(req.user.id, status);
  }

  @Get('my/adherence')
  async getMyAdherence(@Req() req: any, @Query('days') days?: string) {
    return this.medicationService.getAdherenceSummary(
      req.user.id,
      days ? parseInt(days, 10) : 30,
    );
  }

  @Post(':id/adherence')
  async recordAdherence(
    @Param('id') id: string,
    @Req() req: any,
    @Body() dto: RecordAdherenceDto,
  ) {
    return this.medicationService.recordAdherence(id, req.user.id, dto);
  }

  @Get('patient/:patientId')
  @Roles(
    UserRole.CLINICIAN,
    UserRole.COACH,
    UserRole.COORDINATOR,
    UserRole.MEDICAL_ADMIN,
    UserRole.SUPER_ADMIN,
  )
  async getPatientMedications(
    @Param('patientId') patientId: string,
    @Query('status') status?: MedicationStatus,
  ) {
    return this.medicationService.getPatientMedications(patientId, status);
  }

  @Get('patient/:patientId/adherence')
  @Roles(
    UserRole.CLINICIAN,
    UserRole.COACH,
    UserRole.COORDINATOR,
    UserRole.MEDICAL_ADMIN,
    UserRole.SUPER_ADMIN,
  )
  async getPatientAdherence(
    @Param('patientId') patientId: string,
    @Query('days') days?: string,
  ) {
    return this.medicationService.getAdherenceSummary(
      patientId,
      days ? parseInt(days, 10) : 30,
    );
  }

  @Get(':id')
  async getMedicationById(@Param('id') id: string) {
    return this.medicationService.getMedicationById(id);
  }

  @Post()
  @Roles(UserRole.CLINICIAN, UserRole.MEDICAL_ADMIN)
  async prescribeMedication(@Req() req: any, @Body() dto: PrescribeMedicationDto) {
    return this.medicationService.prescribeMedication(req.user.id, dto, req.user.role);
  }

  @Post(':id/prescriptions')
  @Roles(UserRole.CLINICIAN, UserRole.MEDICAL_ADMIN)
  async updatePrescription(
    @Param('id') id: string,
    @Req() req: any,
    @Body() dto: UpdatePrescriptionDto,
  ) {
    return this.medicationService.updatePrescription(id, req.user.id, dto, req.user.role);
  }

  @Patch(':id/status')
  @Roles(UserRole.CLINICIAN, UserRole.MEDICAL_ADMIN)
  async updateStatus(
    @Param('id') id: string,
    @Req() req: any,
    @Body('status') status: MedicationStatus,
    @Body('reason') reason?: string,
  ) {
    return this.medicationService.updateStatus(id, req.user.id, status, reason, req.user.role);
  }
}
