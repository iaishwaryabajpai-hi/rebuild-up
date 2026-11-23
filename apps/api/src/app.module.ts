import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';

// Common
import { PrismaModule } from './common/prisma/prisma.module';
import { HealthModule } from './common/health/health.module';
import { CorrelationIdMiddleware } from './common/middleware/correlation-id.middleware';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';

// Domain modules
import { AuthModule } from './modules/auth/auth.module';
import { AuditModule } from './modules/audit/audit.module';
import { ConsentModule } from './modules/consent/consent.module';
import { PatientModule } from './modules/patient/patient.module';
import { CarePlanModule } from './modules/care-plan/care-plan.module';
import { MedicationModule } from './modules/medication/medication.module';
import { VisitModule } from './modules/visit/visit.module';
import { AlertModule } from './modules/alert/alert.module';
import { MedplumModule } from './modules/medplum/medplum.module';
import { TwentyModule } from './modules/twenty/twenty.module';
import { SyncModule } from './modules/sync/sync.module';
import { OpenHealthSyncModule } from './modules/open-health-sync/open-health-sync.module';
import { SimulationModule } from './modules/simulation/simulation.module';
import { CheckoutModule } from './modules/checkout/checkout.module';

@Module({
  imports: [
    // ── Configuration ─────────────────────────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: process.env.NODE_ENV === 'test' ? '.env.test' : '.env',
    }),

    // ── Rate Limiting (Spec §42: API abuse protection) ────────────
    ThrottlerModule.forRoot([
      {
        name: 'short',
        ttl: 1000,  // 1 second
        limit: 10,  // 10 requests per second
      },
      {
        name: 'medium',
        ttl: 60000, // 1 minute
        limit: 100, // 100 requests per minute
      },
    ]),

    // ── Infrastructure ────────────────────────────────────────────
    PrismaModule,
    HealthModule,

    // ── Domain ────────────────────────────────────────────────────
    AuthModule,
    AuditModule,
    ConsentModule,
    PatientModule,
    CarePlanModule,
    MedicationModule,
    VisitModule,
    AlertModule,
    MedplumModule,
    TwentyModule,
    SyncModule,
    OpenHealthSyncModule,
    SimulationModule,
    CheckoutModule,
  ],
  providers: [
    // Global structured logging interceptor
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply correlation ID middleware to all routes
    consumer.apply(CorrelationIdMiddleware).forRoutes('*');
  }
}
