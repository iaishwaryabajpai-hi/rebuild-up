import { createHash,timingSafeEqual } from 'node:crypto';
import { Headers,UnauthorizedException,BadRequestException, Body, ConflictException, Controller, Get, NotFoundException, Param, ParseUUIDPipe, Post, Req, ServiceUnavailableException, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PatientService } from './patient.service';

type Actor = {user:{id:string}};
@Controller('patients/:patientId/lab-orders')
@UseGuards(AuthGuard('jwt'),RolesGuard)
@Roles('CLINICIAN')
export class LabRequisitionsController {
  constructor(private readonly db:PrismaService,private readonly patients:PatientService) {}

  @Get()
  async list(@Req() actor:Actor,@Param('patientId',ParseUUIDPipe) patientId:string) {
    await this.patients.requireDoctorPatient(actor.user.id,patientId);
    return this.db.labRequisition.findMany({where:{patientId},orderBy:{createdAt:'desc'}});
  }

  @Post()
  async sign(@Req() actor:Actor,@Param('patientId',ParseUUIDPipe) patientId:string,@Body() body:{id:string;testName:string;clinicalReason:string}) {
    await this.patients.requireDoctorPatient(actor.user.id,patientId);
    if(!body || !/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(body.id) ||
      [body.testName,body.clinicalReason].some(v=>typeof v!=='string'|| !v.trim() || v.length>1000)) throw new BadRequestException('Enter the requested test and clinical indication.');
    const data={id:body.id,patientId,clinicianId:actor.user.id,testName:body.testName.trim(),clinicalReason:body.clinicalReason.trim()};
    const saved=await this.db.labRequisition.upsert({where:{id:data.id},update:{},create:data});
    if(saved.patientId!==patientId || saved.clinicianId!==actor.user.id || saved.testName!==data.testName || saved.clinicalReason!==data.clinicalReason) throw new ConflictException('Requisition identifier already used.');
    return saved;
  }

  @Post(':id/send')
  async send(@Req() actor:Actor,@Param('patientId',ParseUUIDPipe) patientId:string,@Param('id',ParseUUIDPipe) id:string) {
    await this.patients.requireDoctorPatient(actor.user.id,patientId);
    const order=await this.db.labRequisition.findFirst({where:{id,patientId,clinicianId:actor.user.id}});
    if(!order) throw new NotFoundException('Signed requisition unavailable.');
    if(order.remoteId) return order;
    const base=process.env.LAB_FHIR_BASE_URL;
    const token=process.env.LAB_FHIR_ACCESS_TOKEN;
    if(!base?.startsWith('https://') || !token) throw new ServiceUnavailableException('Connect the receiving laboratory before sending. The signed requisition is saved.');
    const system='urn:rebuild-up:lab-requisition';
    const resource={resourceType:'ServiceRequest',identifier:[{system,value:id}],status:'active',intent:'order',code:{text:order.testName},
      subject:{identifier:{system:'urn:rebuild-up:patient',value:patientId}},requester:{identifier:{system:'urn:rebuild-up:clinician',value:order.clinicianId}},
      authoredOn:order.createdAt.toISOString(),reasonCode:[{text:order.clinicalReason}]};
    const response=await fetch(base.replace(/\/$/,'')+'/ServiceRequest',{method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/fhir+json',Accept:'application/fhir+json',Prefer:'return=representation','If-None-Exist':'identifier='+encodeURIComponent(system+'|'+id)},body:JSON.stringify(resource)
    }).catch(()=>null);
    if(!response?.ok) throw new ServiceUnavailableException('Lab receipt was not confirmed. Retry with the same requisition.');
    const received=await response.json().catch(()=>null) as {resourceType?:string;id?:string;identifier?:{system:string;value:string}[]}|null;
    if(received?.resourceType!=='ServiceRequest' || typeof received.id!=='string' || !Array.isArray(received.identifier) || !received.identifier.some((i:{system:string;value:string})=>i.system===system && i.value===id)) throw new ServiceUnavailableException('The lab did not return a matching receipt.');
    return this.db.labRequisition.update({where:{id},data:{remoteId:received.id,sentAt:new Date()}});
  }
}

@Controller('lab-results')
export class LabResultsController {
  constructor(private readonly db:PrismaService) {}

  @Post(':orderId')
  async receive(@Param('orderId',ParseUUIDPipe) orderId:string,@Headers('authorization') auth:string|undefined,
    @Body() body:{receipt:string;patientId:string;resultId:string;testName:string;value:number;unit:string;collectedAt:string;referenceMin?:number;referenceMax?:number}) {
    const configured=process.env.LAB_RESULT_TOKEN_HASH;
    const token=auth?.match(/^Bearer (\S+)$/)?.[1];
    if(!configured || !/^[a-f0-9]{64}$/i.test(configured) || !token ||
      !timingSafeEqual(createHash('sha256').update(token).digest(),Buffer.from(configured,'hex'))) throw new UnauthorizedException();
    if(!body || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(body.resultId) ||
      ![body.receipt,body.patientId,body.testName,body.unit].every(v=>typeof v==='string' && v.trim() && v.length<=500) ||
      !Number.isFinite(body.value) || !Number.isFinite(Date.parse(body.collectedAt)) ||
      [body.referenceMin,body.referenceMax].some(v=>v!=null && !Number.isFinite(v)) ||
      (body.referenceMin!=null && body.referenceMax!=null && body.referenceMin>body.referenceMax)) throw new BadRequestException('Invalid lab result.');
    return this.db.$transaction(async tx=>{
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${body.resultId}))`;
      const order=await tx.labRequisition.findFirst({where:{id:orderId,remoteId:body.receipt,patientId:body.patientId}});
      if(!order) throw new NotFoundException('No matching lab requisition.');
      const existing=await tx.lab.findUnique({where:{id:body.resultId}});
      if(existing) {
        const audit=await tx.auditEvent.findFirst({where:{requestId:orderId,resourceId:existing.id,action:'IMPORT_LAB_RESULT'}});
        if(!audit || existing.value!==body.value || existing.unit!==body.unit || existing.testName!==body.testName || existing.collectedAt.getTime()!==Date.parse(body.collectedAt) ||
          existing.referenceMin!==(body.referenceMin??null) || existing.referenceMax!==(body.referenceMax??null)) throw new ConflictException('Conflicting lab result.');
        return {id:existing.id};
      }
      const result=await tx.lab.create({data:{id:body.resultId,patientId:order.patientId,testName:body.testName,unit:body.unit,value:body.value,collectedAt:new Date(body.collectedAt),source:'IMPORTED',referenceMin:body.referenceMin,referenceMax:body.referenceMax}});
      await tx.auditEvent.create({data:{actorId:order.clinicianId,actorRole:'SYSTEM',resourceId:result.id,resourceType:'LAB',requestId:orderId,source:'LAB_PROVIDER',action:'IMPORT_LAB_RESULT'}});
      return {id:result.id};
    });
  }
}
