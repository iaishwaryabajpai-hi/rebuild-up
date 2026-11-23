import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { SimulationService } from './simulation.service';

@Controller('simulation')
export class SimulationController {
  constructor(private readonly simulationService: SimulationService) {}

  /**
   * Status and metrics of the clinical simulation engine
   * GET /api/v1/simulation/status
   */
  @Get('status')
  async getStatus() {
    return this.simulationService.getSimulationStatus();
  }

  /**
   * Seeds 30-day high-fidelity longitudinal clinical history for the complete 8-patient cohort
   * POST /api/v1/simulation/seed-longitudinal
   */
  @Post('seed-longitudinal')
  @HttpCode(HttpStatus.OK)
  async seedLongitudinal(@Body('spanDays') spanDays?: number) {
    return this.simulationService.seedLongitudinalSimulation(spanDays || 30);
  }

  /**
   * Simulates an incremental tick of real-time wearable activity (e.g. +450-850 steps)
   * POST /api/v1/simulation/tick
   */
  @Post('tick')
  @HttpCode(HttpStatus.OK)
  async tick(@Body('patientEmail') patientEmail?: string) {
    return this.simulationService.simulateLiveTick(patientEmail || 'aarav.patel@example.com');
  }

  /**
   * Resets synthetic cohort back to baseline
   * DELETE /api/v1/simulation/reset
   */
  @Delete('reset')
  @HttpCode(HttpStatus.OK)
  async reset() {
    return this.simulationService.resetSimulation();
  }
}

