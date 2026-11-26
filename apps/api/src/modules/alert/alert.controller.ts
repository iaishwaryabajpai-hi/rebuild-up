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
    @Req() req: any,
    @Query('patientId') patientId?: string,
    @Query('severity') severity?: AlertSeverity,
    @Query('status') status?: AlertStatus,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.alertService.listAlerts({
      doctorId: req.user.role === UserRole.CLINICIAN ? req.user.id : undefined,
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

  @Patch(':id/snooze')
  @Roles(UserRole.CLINICIAN,UserRole.MEDICAL_ADMIN)
  snooze(@Param('id') id:string,@Req() req:any,@Body('hours') hours:number) {
    return this.alertService.snooze(id,req.user.id,req.user.role,hours);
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
    return this.alertService.acknowledgeAlert(id, req.user.id, req.user.role);
  }

  @Patch(':id/resolve')
  @Roles(UserRole.CLINICIAN, UserRole.MEDICAL_ADMIN, UserRole.SUPER_ADMIN)
  async resolveAlert(
    @Param('id') id: string,
    @Req() req: any,
    @Body('resolutionNotes') resolutionNotes?: string,
  ) {
    return this.alertService.resolveAlert(id, req.user.id, resolutionNotes, req.user.role);
  }

  @Patch(':id/escalate')
  @Roles(
    UserRole.CLINICIAN,
    UserRole.COACH,
    UserRole.COORDINATOR,
    UserRole.MEDICAL_ADMIN,
    UserRole.SUPER_ADMIN,
  )
  async escalateAlert(
    @Param('id') id: string,
    @Req() req: any,
    @Body('reason') reason?: string,
  ) {
    return this.alertService.escalateAlert(id, req.user.id, reason, req.user.role);
  }
}
