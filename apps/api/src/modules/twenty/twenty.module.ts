import { Module } from '@nestjs/common';
import { TwentyService } from './twenty.service';
import { TwentyController } from './twenty.controller';
import { TwentySyncService } from './twenty.sync.service';
import { TwentySetupService } from './twenty.setup.service';

@Module({
  controllers: [TwentyController],
  providers: [TwentyService, TwentySyncService, TwentySetupService],
  exports: [TwentyService, TwentySyncService, TwentySetupService],
})
export class TwentyModule {}
