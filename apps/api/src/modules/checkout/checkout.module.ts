import { NursingTasksController } from './nursing-tasks.controller';
import { PharmacyController } from './pharmacy.controller';
import { Module } from '@nestjs/common';
import { PrismaModule } from '../../common/prisma/prisma.module';
import { CareRequestController } from './care-request.controller';
import { CheckoutController } from './checkout.controller';
import { CareOperationsController } from './care-operations.controller';
import { CareIntegrations } from './care-integrations.service';
import { ShipmentReadingsController } from './shipment-readings.controller';
import { CheckoutService } from './checkout.service';

@Module({
  imports: [PrismaModule],
  controllers: [NursingTasksController,PharmacyController,ShipmentReadingsController, CheckoutController, CareRequestController, CareOperationsController],
  providers: [CheckoutService, CareIntegrations],
  exports: [CheckoutService],
})
export class CheckoutModule {}
