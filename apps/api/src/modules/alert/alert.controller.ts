import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AlertSeverity, AlertStatus, UserRole } from '@prisma/client';
import { AlertService, CreateAlertDto } from './alert.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

@Controller('alerts')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class AlertController {
  constructor(private readonly alertService: AlertService) {}

  @Get('my')
  async getMyAlerts(@Req() req: any) {
    return this.alertService.getPatientAlerts(req.user.id);
  }

  @Get()
  @Roles(
    UserRole.CLINICIAN,
    UserRole.COACH,
    UserRole.COORDINATOR,
    UserRole.MEDICAL_ADMIN,
    UserRole.SUPER_ADMIN,
  )
  async listAlerts(
    @Query('patientId') patientId?: string,
    @Query('severity') severity?: AlertSeverity,
    @Query('status') status?: AlertStatus,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.alertService.listAlerts({
      patientId,
      severity,
      status,
      limit: limit ? parseInt(limit, 10) : 50,
      offset: offset ? parseInt(offset, 10) : 0,
    });
  }

  @Post()
  @Roles(UserRole.CLINICIAN, UserRole.MEDICAL_ADMIN, UserRole.SUPER_ADMIN)
  async createAlert(@Body() dto: CreateAlertDto) {
    return this.alertService.createAlert(dto);
  }

  @Patch(':id/acknowledge')
  @Roles(
    UserRole.CLINICIAN,
    UserRole.COACH,
    UserRole.COORDINATOR,
    UserRole.MEDICAL_ADMIN,
    UserRole.SUPER_ADMIN,
  )
  async acknowledgeAlert(@Param('id') id: string, @Req() req: any) {
    return this.alertService.acknowledgeAlert(id, req.user.id);
  }

  @Patch(':id/resolve')
  @Roles(UserRole.CLINICIAN, UserRole.MEDICAL_ADMIN, UserRole.SUPER_ADMIN)
  async resolveAlert(
    @Param('id') id: string,
    @Req() req: any,
    @Body('resolutionNotes') resolutionNotes?: string,
  ) {
    return this.alertService.resolveAlert(id, req.user.id, resolutionNotes);
  }
}
