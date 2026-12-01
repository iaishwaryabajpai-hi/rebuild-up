import { BadRequestException, Body, ConflictException, Controller, Get, NotFoundException, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PrismaService } from '../../common/prisma/prisma.service';
import { doctorPatientIds } from '../patient/doctor-patients';
import { CareIntegrations } from './care-integrations.service';

type Actor={user:{id:string;role:string}};
const eligible={isVerified:true,isActive:true,user:{role:'NURSE' as const,isActive:true}};
@Controller('nursing-tasks')
@UseGuards(AuthGuard('jwt'),RolesGuard)
export class NursingTasksController {
  constructor(private readonly db:PrismaService,private readonly integrations:CareIntegrations) {}

  @Get('nurses')
  @Roles('CLINICIAN')
  async nurses(){
    const nurses=await this.db.nurse.findMany({where:eligible,select:{userId:true,user:{select:{profile:{select:{firstName:true,lastName:true}}}}}});
    return nurses.map(n=>({id:n.userId,name:[n.user.profile?.firstName,n.user.profile?.lastName].filter(Boolean).join(' ') || 'Registered nurse'}));
  }

  private async requireNurse(id:string) {
    if(!await this.db.nurse.findFirst({where:{...eligible,userId:id}}))throw new NotFoundException('Verified nurse unavailable.');
  }

  @Get()
  @Roles('CLINICIAN','NURSE')
  async list(@Req() actor:Actor) {
    const nurse=actor.user.role==='NURSE';
    if(nurse)await this.requireNurse(actor.user.id);
    const tasks=await this.db.nursingTask.findMany({where:nurse?{assigneeId:actor.user.id}:{creatorId:actor.user.id,patientId:{in:await doctorPatientIds(this.db,actor.user.id)}},orderBy:{updatedAt:'desc'}});
    const people=await this.db.userProfile.findMany({where:{userId:{in:tasks.flatMap(t=>[t.patientId,t.assigneeId])}},select:{userId:true,firstName:true,lastName:true}});
    const names=new Map(people.map(p=>[p.userId,[p.firstName,p.lastName].join(' ')]));
    return tasks.map(t=>({...t,patientName:names.get(t.patientId),nurseName:names.get(t.assigneeId)}));
  }

  @Post()
  @Roles('CLINICIAN')
  async create(@Req() actor:Actor,@Body() body:{id:string;assigneeId:string;sourceType:string;sourceId:string;instructions:string}) {
    if(!body || ![body.id,body.sourceId,body.assigneeId].every(v=>typeof v==='string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v)) ||
       !['ALERT','MESSAGE','STAFF_MESSAGE','VIDEO','HOME_VISIT'].includes(body.sourceType) || typeof body.instructions!=='string' || !body.instructions.trim() || body.instructions.length>2000)throw new BadRequestException('Choose a nurse and enter task instructions.');
    await this.requireNurse(body.assigneeId);
    let patientId:string|undefined;
    let roomName:string|null=null,appointmentAt:Date|null=null;
    if(body.sourceType==='VIDEO'){
      const request=await this.db.careRequest.findFirst({where:{id:body.sourceId,clinicianId:actor.user.id,dailyRoom:{not:null},scheduledAt:{not:null},submittedAt:{not:null}}});
      patientId=request?.patientId;roomName=request?.dailyRoom || null;appointmentAt=request?.scheduledAt || null;
    }else if(body.sourceType==='HOME_VISIT'){
      patientId=(await this.db.visit.findFirst({where:{id:body.sourceId,clinicianId:actor.user.id,status:{in:['SCHEDULED','IN_PROGRESS']},notes:{some:{noteType:'DISPATCH_APPROVED'}}}}))?.patientId;
    }else if(body.sourceType==='ALERT'){
      patientId=(await this.db.alert.findFirst({where:{id:body.sourceId,status:{in:['OPEN','ACKNOWLEDGED','IN_REVIEW']}}}))?.patientId;
    }else if(body.sourceType==='STAFF_MESSAGE'){
      patientId=(await this.db.staffMessage.findUnique({where:{id:body.sourceId}}))?.patientId;
    }else{
      patientId=(await this.db.message.findUnique({where:{id:body.sourceId},select:{thread:{select:{patientId:true}}}}))?.thread.patientId;
    }
    if(!patientId || !(await doctorPatientIds(this.db,actor.user.id)).includes(patientId))throw new NotFoundException('Source record unavailable.');
    return this.db.$transaction(async tx=>{
    if(body.sourceType==='HOME_VISIT'){
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${body.sourceId}))`;
      const assigned=await tx.nursingTask.findFirst({where:{sourceType:body.sourceType,sourceId:body.sourceId,status:{in:['ASSIGNED','ACCEPTED','COMPLETED']},id:{not:body.id}}});
      if(assigned)throw new ConflictException('This visit already has an assigned nurse.');
    }
    const task=await tx.nursingTask.upsert({where:{id:body.id},update:{},create:{roomName,appointmentAt,id:body.id,sourceType:body.sourceType,sourceId:body.sourceId,assigneeId:body.assigneeId,creatorId:actor.user.id,patientId,instructions:body.instructions.trim()}});
    if(task.creatorId!==actor.user.id || task.sourceId!==body.sourceId || task.sourceType!==body.sourceType || task.assigneeId!==body.assigneeId || task.instructions!==body.instructions.trim())throw new ConflictException('Task identifier already used.');
    return {id:task.id};
    });
  }

  @Post(':id/reassign')
  @Roles('CLINICIAN')
  async reassign(
    @Req() actor: Actor,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { assigneeId: string; previousAssigneeId: string; reason: string },
  ) {
    const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
    if (!body || !uuid.test(body.assigneeId) || !uuid.test(body.previousAssigneeId) ||
      body.assigneeId === body.previousAssigneeId || typeof body.reason !== 'string' ||
      !body.reason.trim() || body.reason.length > 1000) {
      throw new BadRequestException('Choose a different nurse and enter a reason.');
    }
    const task = await this.db.nursingTask.findFirst({
      where: { id, creatorId: actor.user.id, patientId: { in: await doctorPatientIds(this.db, actor.user.id) } },
    });
    if (!task) throw new NotFoundException('Assignment unavailable.');
    return this.db.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${task.sourceId}))`;
      if (!await tx.nurse.findFirst({ where: { ...eligible, userId: body.assigneeId } })) {
        throw new NotFoundException('Verified nurse unavailable.');
      }
      if (task.sourceType === 'HOME_VISIT' && !await tx.visit.findFirst({
        where: { id: task.sourceId, clinicianId: actor.user.id, status: { in: ['SCHEDULED', 'IN_PROGRESS'] },
          notes: { none: { noteType: 'HOME_VISIT_SIGNOFF' } } },
      })) throw new ConflictException('This home visit already has a sign-off or is closed.');
      const changed = await tx.nursingTask.updateMany({
        where: { id, assigneeId: body.previousAssigneeId, status: { in: ['ASSIGNED', 'ACCEPTED'] } },
        data: { assigneeId: body.assigneeId, status: 'ASSIGNED', outcome: null },
      });
      if (!changed.count) throw new ConflictException('Assignment changed. Refresh and try again.');
      await tx.auditEvent.create({ data: {
        actorId: actor.user.id, actorRole: 'CLINICIAN', resourceType: 'NURSING_TASK', resourceId: id,
        action: 'NURSE_REASSIGNED', source: 'CLINICIAN', requestId: id, reason: body.reason.trim(),
      } });
      return { id, status: 'ASSIGNED' };
    });
  }

  @Post(':id/status')
  @Roles('CLINICIAN','NURSE')
  async transition(@Req() actor:Actor,@Param('id',ParseUUIDPipe) id:string,@Body() body:{status:string;outcome?:string}) {
    const nurse=actor.user.role==='NURSE';
    if(nurse)await this.requireNurse(actor.user.id);
    const next=body?.status;
    if(!(nurse?['ACCEPTED','COMPLETED']:['CANCELLED']).includes(next))throw new BadRequestException('Unsupported transition.');
    if(next==='COMPLETED' && (typeof body.outcome!=='string'|| !body.outcome.trim() || body.outcome.length>2000))throw new BadRequestException('Record the outcome.');
    if(next==='COMPLETED'){
      const task=await this.db.nursingTask.findFirst({where:{id,assigneeId:actor.user.id,sourceType:'HOME_VISIT'}});
      if(task && !await this.db.visitNote.findFirst({where:{visitId:task.sourceId,authorId:actor.user.id,noteType:'HOME_VISIT_SIGNOFF'}}))throw new BadRequestException('Confirm the completed visit first.');
    }
    const changed=await this.db.nursingTask.updateMany({where:{id,...(nurse?{assigneeId:actor.user.id}:{creatorId:actor.user.id}),status:{in:next==='CANCELLED'?['ASSIGNED','ACCEPTED']:[next==='ACCEPTED'?'ASSIGNED':'ACCEPTED']}},data:{status:next,outcome:next==='COMPLETED'?body.outcome!.trim():null}});
    if(!changed.count)throw new ConflictException('Task unavailable or already updated.');
    return {status:next};
  }

  @Post(':id/video')
  @Roles('NURSE')
  async join(@Req() actor:Actor,@Param('id',ParseUUIDPipe) id:string) {
    await this.requireNurse(actor.user.id);
    const task=await this.db.nursingTask.findFirst({where:{id,assigneeId:actor.user.id,sourceType:'VIDEO',status:'ACCEPTED'}});
    if(!task)throw new NotFoundException('Accepted invitation required.');
    const visit=await this.db.careRequest.findFirst({where:{id:task.sourceId,patientId:task.patientId,clinicianId:task.creatorId}});
    if(!visit?.callJoinUrl || !visit.dailyRoom || !visit.scheduledAt || visit.dailyRoom!==task.roomName || visit.scheduledAt.getTime()!==task.appointmentAt?.getTime())throw new NotFoundException('Invitation unavailable.');
    return {url:await this.integrations.videoAccess(visit.dailyRoom,visit.callJoinUrl,visit.scheduledAt,actor.user.id,false)};
  }
}
