import { LabResultsController,LabRequisitionsController } from './lab-requisitions.controller';
import { Module, forwardRef } from '@nestjs/common';
import { PatientController } from './patient.controller';
import { PatientService } from './patient.service';
import { SyncModule } from '../sync/sync.module';
import { AlertModule } from '../alert/alert.module';

@Module({
  imports: [SyncModule, forwardRef(() => AlertModule)],
  controllers: [LabResultsController,LabRequisitionsController,PatientController],
  providers: [PatientService],
  exports: [PatientService],
})
export class PatientModule {}
