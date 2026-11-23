import { Module, forwardRef } from '@nestjs/common';
import { AlertController } from './alert.controller';
import { AlertService } from './alert.service';
import { ClinicalRulesEngineService } from './clinical-rules-engine.service';
import { AuditModule } from '../audit/audit.module';
import { SyncModule } from '../sync/sync.module';

@Module({
  imports: [AuditModule, forwardRef(() => SyncModule)],
  controllers: [AlertController],
  providers: [AlertService, ClinicalRulesEngineService],
  exports: [AlertService, ClinicalRulesEngineService],
})
export class AlertModule {}
