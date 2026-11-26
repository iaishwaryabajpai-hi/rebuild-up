import { BadRequestException, Body, ConflictException, Controller, Get, NotFoundException, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PrismaService } from '../../common/prisma/prisma.service';

type Actor = {user:{id:string}};
@Controller('pharmacy')
@UseGuards(AuthGuard('jwt'),RolesGuard)
@Roles('PHARMACIST')
export class PharmacyController {
  constructor(private readonly db:PrismaService) {}

  private async pharmacy(userId:string) {
    const account=await this.db.pharmacistUser.findFirst({where:{userId,user:{isActive:true},pharmacy:{isActive:true}},select:{pharmacyId:true}});
    if(!account) throw new NotFoundException('Active pharmacy assignment required.');
    return account.pharmacyId;
  }

  @Get('orders')
  async orders(@Req() actor:Actor) {
    const pharmacyId=await this.pharmacy(actor.user.id);
    return this.db.order.findMany({where:{pharmacyId,status:{in:['PHARMACIST_REVIEW','PACKED','DISPATCHED','RX_REJECTED']}},take:150,orderBy:{updatedAt:'desc'},
      select:{id:true,orderNumber:true,status:true,patient:{select:{profile:{select:{firstName:true,lastName:true,allergiesMed:true}}}},
        prescription:{select:{sigText:true,endDate:true,startDate:true,medication:{select:{genericName:true,formulation:true,strength:true}}}},
        items:{where:{isPrescriptionItem:true},select:{id:true,title:true,quantity:true,sku:true}}}});
  }

  @Post('orders/:id/dispatch')
  async dispatch(@Req() actor:Actor,@Param('id',ParseUUIDPipe) id:string,@Body() body:{courier:string;tracking:string;coldChain:boolean}) {
    const pharmacyId=await this.pharmacy(actor.user.id);
    if(!body || typeof body.courier!=='string' || typeof body.tracking!=='string' || !body.courier.trim() || !body.tracking.trim() ||
      body.courier.length>100 || body.tracking.length>120 || typeof body.coldChain!=='boolean') throw new BadRequestException('Provide the actual courier and tracking number.');
    return this.db.$transaction(async tx=>{
      const changed=await tx.order.updateMany({where:{id,pharmacyId,status:'PACKED'},data:{status:'DISPATCHED'}});
      if(!changed.count)throw new ConflictException('Order unavailable for courier handoff.');
      const shipment=await tx.shipment.create({data:{orderId:id,courierProvider:body.courier.trim(),awbNumber:body.tracking.trim(),coldChainRequired:body.coldChain,status:'PICKED_UP',dispatchedAt:new Date(),
        events:{create:{status:'PICKED_UP',description:'Courier handoff recorded by pharmacist'}}}});
      await tx.orderEvent.create({data:{orderId:id,fromStatus:'PACKED',toStatus:'DISPATCHED',actorId:actor.user.id,actorRole:'PHARMACIST',metadata:{shipmentId:shipment.id}}});
      return {shipmentId:shipment.id};
    });
  }

  @Post('orders/:id/review')
  async review(@Req() actor:Actor,@Param('id',ParseUUIDPipe) id:string,@Body() body:{decision:string;reason:string;lots?:Record<string,string>}) {
    if(!body || !['pack','return'].includes(body.decision) || typeof body.reason!=='string' || !body.reason.trim() || body.reason.length>1000) throw new BadRequestException('Record a decision and reason.');
    const pharmacyId=await this.pharmacy(actor.user.id);
    return this.db.$transaction(async tx=>{
      const order=await tx.order.findFirst({where:{id,pharmacyId,status:'PHARMACIST_REVIEW'},include:{items:{where:{isPrescriptionItem:true}},prescription:{include:{medication:true}}}});
      if(!order) throw new ConflictException('Order unavailable for review.');
      const allocations:{itemId:string;batch:string;quantity:number}[]=[];
      if(body.decision==='pack'){
        const rx=order.prescription;
        if(!rx || rx.medication.patientId!==order.patientId || rx.medication.status!=='ACTIVE' || rx.startDate>new Date() || (rx.endDate && rx.endDate<new Date(new Date().toISOString().slice(0,10)))) throw new ConflictException('Current prescription required.');
        const newer=await tx.prescription.count({where:{medicationId:rx.medicationId,version:{gt:rx.version}}});
        if(newer || !order.items.length) throw new ConflictException('Review the latest prescription and prescription items.');
        for(const item of order.items){
          if(!item.variantId || item.quantity<=0) throw new ConflictException('Prescription item has no dispensable inventory variant.');
          const lot=body.lots?.[item.id];
          if(typeof lot!=='string' || !lot.trim())throw new BadRequestException('Enter the physical lot number for each packed item.');
          const batches=await tx.inventoryBatch.findMany({where:{pharmacyId,batchNumber:lot.trim(),variantId:item.variantId,quantity:{gt:0},expiryDate:{gt:new Date()}},orderBy:[{expiryDate:'asc'},{id:'asc'}]});
          let remaining=item.quantity;
          for(const batch of batches){
            const quantity=Math.min(remaining,batch.quantity);
            const result=await tx.inventoryBatch.updateMany({where:{id:batch.id,quantity:{gte:quantity}},data:{quantity:{decrement:quantity}}});
            if(!result.count) throw new ConflictException('Inventory changed. Review the order again.');
            allocations.push({itemId:item.id,batch:batch.batchNumber,quantity});
            remaining-=quantity;if(!remaining)break;
          }
          if(remaining) throw new ConflictException('Insufficient unexpired inventory at this pharmacy.');
        }
      }
      const status=body.decision==='pack'?'PACKED':'RX_REJECTED';
      await tx.order.update({where:{id,status:'PHARMACIST_REVIEW'},data:{status}});
      await tx.orderEvent.create({data:{orderId:id,fromStatus:'PHARMACIST_REVIEW',toStatus:status,actorId:actor.user.id,actorRole:'PHARMACIST',notes:body.reason.trim(),metadata:{allocations}}});
      return {status,allocations};
    },{isolationLevel:'Serializable'});
  }
}
