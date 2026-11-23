import { Controller, Post, Get, HttpCode, HttpStatus, Logger } from '@nestjs/common';
import { SyncEngineService } from './sync-engine.service';

@Controller('sync')
export class SyncController {
  private readonly logger = new Logger(SyncController.name);

  constructor(private readonly syncEngine: SyncEngineService) {}

  /**
   * Health and status check for the 3-system sync bridge
   * GET /api/v1/sync/status
   */
  @Get('status')
  async getStatus() {
    return this.syncEngine.getSyncHealth();
  }

  /**
   * Trigger full bi-directional sync across Rebuild Up, Twenty CRM, and Medplum EHR
   * POST /api/v1/sync/full
   */
  @Post('full')
  @HttpCode(HttpStatus.OK)
  async triggerFullSync() {
    this.logger.log('Received request to trigger full platform sync');
    const result = await this.syncEngine.syncAllPlatformData();
    return {
      message: 'Full synchronization completed successfully',
      ...result,
    };
  }
}
