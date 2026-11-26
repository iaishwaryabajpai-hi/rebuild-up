import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
  Req,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { TaskStatus, UserRole } from '@prisma/client';
import {
  CarePlanService,
  CreateCarePlanDto,
  UpdateCarePlanVersionDto,
} from './care-plan.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

@Controller('care-plans')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class CarePlanController {
  constructor(private readonly carePlanService: CarePlanService) {}

  @Get('active')
  async getMyActiveCarePlan(@Req() req: any) {
    return this.carePlanService.getPatientActiveCarePlan(req.user.id);
  }

  @Get('protocols')
  async getProtocolLibrary() {
    return this.carePlanService.getProtocolLibrary();
  }

  @Post('self-assign-protocol')
  async selfAssignProtocol(@Req() req: any, @Body('protocolId') protocolId: string) {
    return this.carePlanService.selfAssignProtocol(req.user.id, protocolId);
  }

  @Post('custom-protocol')
  async addCustomProtocol(
    @Req() req: any,
    @Body()
    dto: {
      protocolName: string;
      dailyStepTarget?: number;
      kneeFlexionLimit?: string;
      exercises: Array<{ name: string; prescription?: string; schedule?: string }>;
    },
  ) {
    return this.carePlanService.addCustomProtocol(req.user.id, dto);
  }

  @Get('patient/:patientId')
  @Roles(
    UserRole.CLINICIAN,
    UserRole.COACH,
    UserRole.COORDINATOR,
    UserRole.MEDICAL_ADMIN,
    UserRole.SUPER_ADMIN,
  )
  async getPatientCarePlan(@Param('patientId') patientId: string) {
    return this.carePlanService.getPatientActiveCarePlan(patientId);
  }

  @Get(':id')
  async getCarePlanById(@Param('id') id: string) {
    return this.carePlanService.getCarePlanById(id);
  }

  @Post()
  @Roles(UserRole.CLINICIAN, UserRole.COACH, UserRole.MEDICAL_ADMIN, UserRole.SUPER_ADMIN)
  async createCarePlan(@Req() req: any, @Body() dto: CreateCarePlanDto) {
    return this.carePlanService.createCarePlan(req.user.id, dto);
  }

  @Post(':id/versions')
  @Roles(UserRole.CLINICIAN, UserRole.COACH, UserRole.MEDICAL_ADMIN, UserRole.SUPER_ADMIN)
  async createNewVersion(
    @Param('id') id: string,
    @Req() req: any,
    @Body() dto: UpdateCarePlanVersionDto,
  ) {
    return this.carePlanService.createNewVersion(id, req.user.id, dto);
  }

  @Patch('tasks/:taskId/status')
  @Roles(UserRole.PATIENT, UserRole.CLINICIAN, UserRole.MEDICAL_ADMIN, UserRole.SUPER_ADMIN)
  async updateTaskStatus(
    @Req() req:any,
    @Param('taskId') taskId: string,
    @Body('status') status: TaskStatus,
  ) {
    return this.carePlanService.updateTaskStatus(taskId, status,req.user);
  }

  @Post(':id/constraints')
  @Roles(UserRole.CLINICIAN, UserRole.COACH, UserRole.MEDICAL_ADMIN, UserRole.SUPER_ADMIN)
  async addConstraint(
    @Param('id') id: string,
    @Req() req: any,
    @Body() dto: { type: string; description: string; source: string },
  ) {
    return this.carePlanService.addConstraint(id, dto, req.user.id, req.user.role);
  }

  @Post(':id/tasks')
  @Roles(UserRole.CLINICIAN, UserRole.COACH, UserRole.MEDICAL_ADMIN, UserRole.SUPER_ADMIN)
  async addTask(
    @Param('id') id: string,
    @Req() req: any,
    @Body() dto: { type: string; description: string; schedule?: string; recurrence?: string },
  ) {
    return this.carePlanService.addTask(id, req.user.id, dto,req.user.role);
  }

  @Post('patient/:patientId/assign-protocol')
  @Roles(UserRole.CLINICIAN, UserRole.COACH, UserRole.MEDICAL_ADMIN, UserRole.SUPER_ADMIN)
  async assignProtocol(
    @Param('patientId') patientId: string,
    @Req() req: any,
    @Body()
    dto: {
      protocolName: string;
      specialty?: string;
      kneeFlexionLimit?: string;
      dailyStepTarget?: number;
      exercises: Array<{
        name: string;
        prescription: string;
        schedule?: string;
        recurrence?: string;
      }>;
    },
  ) {
    return this.carePlanService.assignMovementProtocol(patientId, req.user.id, dto, req.user.role);
  }
}
