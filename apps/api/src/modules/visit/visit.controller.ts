import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { UserRole } from '@prisma/client';
import {
  VisitService,
  CreateTemplateDto,
  StartVisitDto,
  RecordAnswerDto,
  EditAnswerDto,
  AddVisitNoteDto,
} from './visit.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

@Controller('visits')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class VisitController {
  constructor(private readonly visitService: VisitService) {}

  @Get('templates')
  async listTemplates(@Req() req: any, @Query('formType') formType?: string) {
    return this.visitService.listTemplates(formType, req.user.id);
  }

  @Get('templates/:id')
  async getTemplate(
    @Param('id') id: string,
    @Req() req: any,
    @Query('version') version?: string,
  ) {
    return this.visitService.getTemplate(
      id,
      version ? parseInt(version, 10) : undefined,
      req.user.id,
    );
  }

  @Post('templates')
  @Roles(UserRole.CLINICIAN, UserRole.MEDICAL_ADMIN, UserRole.SUPER_ADMIN)
  async createTemplate(@Req() req: any, @Body() dto: CreateTemplateDto) {
    return this.visitService.createTemplate(req.user.id, dto);
  }

  @Post('templates/:id/approve')
  @Roles(UserRole.CLINICIAN, UserRole.MEDICAL_ADMIN, UserRole.SUPER_ADMIN)
  async approveTemplate(
    @Param('id') id: string,
    @Req() req: any,
    @Body('versionNumber') versionNumber: number,
  ) {
    return this.visitService.approveTemplate(id, versionNumber, req.user.id, req.user.role);
  }

  @Get()
  async listVisits(@Req() req: any, @Query('status') status?: string) {
    return this.visitService.listVisits(req.user.id, req.user.role, status);
  }

  @Post('schedule')
  @Roles(UserRole.PATIENT,UserRole.CLINICIAN)
  async scheduleVisit(@Req() req: any, @Body() dto: any) {
    return this.visitService.scheduleVisit(req.user.id, req.user.role, dto);
  }

  @Post(':id/approve-dispatch')
  @Roles(UserRole.CLINICIAN)
  approveDispatch(@Param('id') id:string,@Req() req:any) {
    return this.visitService.approveDispatch(id,req.user.id);
  }

  @Post(':id/patient-confirm-done')
  @Roles(UserRole.PATIENT)
  patientConfirmDone(@Param('id') id:string,@Req() req:any) {
    return this.visitService.confirmVisitDone(id,req.user.id,'PATIENT');
  }

  @Post(':id/nurse-confirm-done')
  @Roles(UserRole.NURSE)
  nurseConfirmDone(@Param('id') id:string,@Req() req:any) {
    return this.visitService.confirmVisitDone(id,req.user.id,'NURSE');
  }

  @Post(':id/cancel')
  async cancelVisit(@Param('id') id: string, @Req() req: any) {
    return this.visitService.cancelVisit(id, req.user.id);
  }

  @Post('start')
  @Roles(UserRole.CLINICIAN)
  async startVisit(@Req() req: any, @Body() dto: StartVisitDto) {
    return this.visitService.startVisit(req.user.id, dto);
  }

  @Get(':id')
  async getVisit(@Param('id') id: string, @Req() req: any) {
    return this.visitService.getVisit(id, req.user.id, req.user.role);
  }

  @Post(':id/answers')
  @Roles(UserRole.PATIENT, UserRole.CLINICIAN)
  async recordAnswer(
    @Param('id') id: string,
    @Req() req: any,
    @Body() dto: RecordAnswerDto,
  ) {
    return this.visitService.recordAnswer(id, req.user.id, dto, req.user.role);
  }

  @Post(':id/answers/edit')
  @Roles(UserRole.CLINICIAN)
  async editAnswer(
    @Param('id') id: string,
    @Req() req: any,
    @Body() dto: EditAnswerDto,
  ) {
    return this.visitService.editAnswer(id, req.user.id, dto);
  }

  @Post(':id/notes')
  @Roles(UserRole.CLINICIAN, UserRole.COACH)
  async addNote(
    @Param('id') id: string,
    @Req() req: any,
    @Body() dto: AddVisitNoteDto,
  ) {
    return this.visitService.addNote(id, req.user.id, dto, req.user.role);
  }

  @Get(':id/draft')
  @Roles(UserRole.CLINICIAN)
  readDraft(@Param('id') id: string, @Req() req: any) {
    return this.visitService.readDraft(id, req.user.id);
  }

  @Post(':id/draft')
  @Roles(UserRole.CLINICIAN)
  saveDraft(@Param('id') id: string, @Req() req: any, @Body() body: { revision: number; fields: Record<string,string> }) {
    return this.visitService.saveDraft(id, req.user.id, body);
  }

  @Post(':id/sign')
  @Roles(UserRole.CLINICIAN)
  sign(@Param('id') id: string, @Req() req: any, @Body() body: {patientId: string; notes: string; summary: string}) {
    return this.visitService.sign(id, req.user.id, body);
  }

  @Post(':id/complete')
  @Roles(UserRole.CLINICIAN)
  async completeVisit(@Param('id') id: string, @Req() req: any) {
    return this.visitService.completeVisit(id, req.user.id);
  }

  @Post(':id/import-previsit')
  @Roles(UserRole.CLINICIAN)
  async importPreVisit(
    @Param('id') id: string,
    @Req() req: any,
    @Body('preVisitAnswerIds') preVisitAnswerIds: string[],
  ) {
    return this.visitService.importPreVisitAnswers(id, preVisitAnswerIds, req.user.id);
  }

  @Get('patient/:patientId')
  @Roles(
    UserRole.CLINICIAN,
    UserRole.COACH,
    UserRole.COORDINATOR,
    UserRole.MEDICAL_ADMIN,
    UserRole.SUPER_ADMIN,
  )
  async getPatientVisits(@Param('patientId') patientId: string, @Req() req: any) {
    return this.visitService.getPatientVisits(patientId, req.user.id, req.user.role);
  }
}
