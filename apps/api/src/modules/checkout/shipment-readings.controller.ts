import { BadRequestException, Body, Controller, Headers, NotFoundException, Param, ParseUUIDPipe, Post, UnauthorizedException } from '@nestjs/common';
import { createHash, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../../common/prisma/prisma.service';

// Provision each device with a distinct bearer token. Configuration maps shipment UUIDs to SHA-256 token hashes.
@Controller('shipments')
export class ShipmentReadingsController {
  constructor(private readonly prisma:PrismaService) {}

  @Post(':id/readings')
  async record(@Param('id',ParseUUIDPipe) id:string,@Headers('authorization') authorization:string|undefined,
    @Body() body:{eventId:string;measuredAt:string;celsius:number}) {
    const config:Record<string,string>=JSON.parse(process.env.SHIPMENT_SENSOR_TOKEN_HASHES || '{}');
    const expected=config[id];
    const token=authorization?.match(/^Bearer ([^\s]+)$/)?.[1];
    if (!token || !expected || !/^[a-f0-9]{64}$/i.test(expected) ||
        !timingSafeEqual(createHash('sha256').update(token).digest(),Buffer.from(expected,'hex'))) throw new UnauthorizedException();
    const measuredAt=new Date(body?.measuredAt);
    if(!body || !/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(body.eventId) ||
        !Number.isFinite(measuredAt.getTime()) || measuredAt.getTime()>Date.now()+60000 ||
        !Number.isFinite(body.celsius) || Math.abs(body.celsius)>150) throw new BadRequestException('Invalid reading.');
    return this.prisma.$transaction(async tx=>{
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${id}))`;
      const shipment=await tx.shipment.findUnique({where:{id},select:{id:true,coldChainRequired:true}});
      if(!shipment?.coldChainRequired) throw new NotFoundException('Cold-chain shipment not found.');
      const previous=await tx.shipmentEvent.findUnique({where:{id:body.eventId}});
      if(previous) {
        if(previous.shipmentId!==id || previous.tempCelsius!==body.celsius || previous.timestamp.getTime()!==measuredAt.getTime()) throw new BadRequestException('Event identifier already used.');
        return {recorded:true};
      }
      const latest=await tx.shipmentEvent.findFirst({where:{shipmentId:id,tempCelsius:{not:null}},orderBy:{timestamp:'desc'}});
      await tx.shipmentEvent.create({data:{id:body.eventId,shipmentId:id,status:'SENSOR_READING',tempCelsius:body.celsius,timestamp:measuredAt}});
      if(!latest || latest.timestamp<=measuredAt) await tx.shipment.update({where:{id},data:{currentTempCelsius:body.celsius}});
      return {recorded:true};
    });
  }
}
