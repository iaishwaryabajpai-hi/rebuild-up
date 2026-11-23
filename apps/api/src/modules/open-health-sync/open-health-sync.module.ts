import { Module, forwardRef } from '@nestjs/common';
import { OpenHealthSyncService } from './open-health-sync.service';
import { OpenHealthSyncController } from './open-health-sync.controller';
import { AuditModule } from '../audit/audit.module';
import { AlertModule } from '../alert/alert.module';

@Module({
  imports: [AuditModule, forwardRef(() => AlertModule)],
  controllers: [OpenHealthSyncController],
  providers: [OpenHealthSyncService],
  exports: [OpenHealthSyncService],
})
export class OpenHealthSyncModule {}

