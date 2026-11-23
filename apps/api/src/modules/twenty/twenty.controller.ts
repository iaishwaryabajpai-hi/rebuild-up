import { Controller, Post, Body, Get, Logger, HttpCode } from '@nestjs/common';
import { TwentySetupService } from './twenty.setup.service';
import { PrismaService } from '../../common/prisma/prisma.service';

@Controller('twenty')
export class TwentyController {
  private readonly logger = new Logger(TwentyController.name);

  constructor(
    private readonly setupService: TwentySetupService,
    private readonly prisma: PrismaService,
  ) {}

  // ── Webhook Receiver ───────────────────────────────────────────────────
  // Twenty CRM sends webhooks when records are created/updated in the CRM.
  // We use these to sync changes BACK to Rebuild Up (e.g., task completed
  // by coordinator → update visit status in our DB).

  @Post('webhook')
  @HttpCode(200)
  async handleWebhook(
    @Body() payload: TwentyWebhookPayload,
  ) {
    this.logger.log(`Received Twenty webhook: ${payload.event} on ${payload.objectType}`);

    switch (payload.event) {
      case 'task.updated':
        await this.handleTaskUpdated(payload);
        break;
      case 'opportunity.updated':
        await this.handleOpportunityUpdated(payload);
        break;
      case 'note.created':
        await this.handleNoteCreated(payload);
        break;
      default:
        this.logger.debug(`Unhandled webhook event: ${payload.event}`);
    }

    return { received: true };
  }

  @Get('health')
  async health() {
    return {
      service: 'twenty-integration',
      status: 'operational',
      timestamp: new Date().toISOString(),
    };
  }

  // ── Custom Setup & Metadata Endpoints (Phase 4) ─────────────────────────

  @Post('setup')
  async setup() {
    return this.setupService.provisionSetup();
  }

  @Get('pipeline')
  async getPipeline() {
    return {
      name: 'Patient Care Journey',
      stages: this.setupService.pipelineStages,
    };
  }

  @Get('views')
  async getWorkspaceViews() {
    return {
      views: this.setupService.workspaceViews,
    };
  }

  @Get('fields')
  async getCustomFields() {
    return {
      targetObject: 'Person',
      fields: this.setupService.customFields,
    };
  }

  @Get('touchpoints')
  async getTouchpoints() {
    return {
      touchpoints: this.setupService.healthcareTouchpoints,
    };
  }

  // ── Private Handlers ───────────────────────────────────────────────────

  private async handleTaskUpdated(payload: TwentyWebhookPayload) {
    const { data } = payload;
    if (!data?.id) return;

    this.logger.log(`Task ${data.id} updated in Twenty: status=${data.status}`);

    if (data.status === 'DONE' || data.status === 'COMPLETED') {
      // Find mapping in external_id_maps
      const mapping = await this.prisma.externalIdMap.findFirst({
        where: {
          externalSystem: 'TWENTY',
          externalId: data.id,
          externalType: 'Task',
        },
      });

      if (mapping) {
        if (mapping.internalType === 'VISIT') {
          await this.prisma.visit.updateMany({
            where: { id: mapping.internalId },
            data: { status: 'COMPLETED', completedAt: new Date() },
          });
          this.logger.log(`✓ Synced Twenty Task ${data.id} completion → Visit ${mapping.internalId} COMPLETED`);
        } else if (mapping.internalType === 'ALERT') {
          await this.prisma.alert.updateMany({
            where: { id: mapping.internalId },
            data: { status: 'RESOLVED', resolvedAt: new Date() },
          });
          this.logger.log(`✓ Synced Twenty Task ${data.id} completion → Alert ${mapping.internalId} RESOLVED`);
        }
      }
    }
  }

  private async handleOpportunityUpdated(payload: TwentyWebhookPayload) {
    const { data } = payload;
    if (!data?.id || !data?.stage) return;

    this.logger.log(`Opportunity ${data.id} stage → ${data.stage} in Twenty`);

    const mapping = await this.prisma.externalIdMap.findFirst({
      where: {
        externalSystem: 'TWENTY',
        externalId: data.id,
        externalType: 'Opportunity',
      },
    });

    if (mapping) {
      this.logger.log(`✓ Processed Twenty Opportunity stage update for internalId ${mapping.internalId}`);
    }
  }

  private async handleNoteCreated(payload: TwentyWebhookPayload) {
    this.logger.log(`Note created in Twenty: ${payload.data?.title}`);
  }
}

// ── Webhook Types ────────────────────────────────────────────────────────

interface TwentyWebhookPayload {
  event: string;
  objectType: string;
  data: Record<string, any>;
  timestamp?: string;
}
