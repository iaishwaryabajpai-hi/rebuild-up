import {
  Controller,
  Get,
  Post,
  Body,
  Req,
  Headers,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { OpenHealthSyncService } from './open-health-sync.service';

@Controller('integrations/health-sync')
export class OpenHealthSyncController {
  constructor(private readonly healthSyncService: OpenHealthSyncService) {}

  /**
   * Health and capability status of Open Health Sync engine
   * GET /api/v1/integrations/health-sync/status
   */
  @Get('status')
  async getStatus() {
    return this.healthSyncService.getSyncHealth();
  }

  /**
   * Inbound webhook endpoint from Open Health Sync
   * POST /api/v1/integrations/health-sync/webhook
   */
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @Body() payload: any,
    @Headers('webhook-signature') signature?: string,
  ) {
    return this.healthSyncService.handleWebhook(payload, signature);
  }

  /**
   * Get all connected wearable devices for current patient
   * GET /api/v1/integrations/health-sync/devices
   */
  @UseGuards(AuthGuard('jwt'))
  @Get('devices')
  async getDevices(@Req() req: any) {
    return this.healthSyncService.getPatientDevices(req.user.id);
  }

  /**
   * Connect a new wearable provider (Apple Health, Health Connect, Whoop, etc.)
   * POST /api/v1/integrations/health-sync/link
   */
  @UseGuards(AuthGuard('jwt'))
  @Post('link')
  async linkDevice(
    @Req() req: any,
    @Body('provider') provider: string,
    @Body('deviceName') deviceName?: string,
    @Body('syncMetadata') syncMetadata?: Record<string, any>,
  ) {
    return this.healthSyncService.linkDevice(
      req.user.id,
      provider,
      deviceName,
      syncMetadata,
    );
  }

  /**
   * Disconnect an integrated wearable provider
   * POST /api/v1/integrations/health-sync/unlink
   */
  @UseGuards(AuthGuard('jwt'))
  @Post('unlink')
  async unlinkDevice(
    @Req() req: any,
    @Body('provider') provider: string,
  ) {
    return this.healthSyncService.unlinkDevice(req.user.id, provider);
  }

  /**
   * Ingest wearable metrics stream (steps, heart rate, blood pressure, weight)
   * POST /api/v1/integrations/health-sync/ingest
   */
  @UseGuards(AuthGuard('jwt'))
  @Post('ingest')
  @HttpCode(HttpStatus.OK)
  async ingestData(
    @Req() req: any,
    @Body()
    body: {
      provider: string;
      steps?: number;
      heartRate?: number;
      systolic?: number;
      diastolic?: number;
      weightKg?: number;
      sleepMinutes?: number;
      measuredAt?: string;
      rawPayload?: any;
    },
  ) {
    return this.healthSyncService.ingestWearableData(req.user.id, body);
  }
}
