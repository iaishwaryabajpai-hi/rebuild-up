import { Global, Module } from '@nestjs/common';
import { SyncEngineService } from './sync-engine.service';
import { RetryQueueService } from './retry-queue.service';
import { SyncController } from './sync.controller';
import { TwentyModule } from '../twenty/twenty.module';
import { MedplumModule } from '../medplum/medplum.module';

@Global()
@Module({
  imports: [TwentyModule, MedplumModule],
  controllers: [SyncController],
  providers: [SyncEngineService, RetryQueueService],
  exports: [SyncEngineService, RetryQueueService],
})
export class SyncModule {}
