import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { APP_GUARD } from '@nestjs/core'
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler'

import { PrismaModule } from './prisma/prisma.module'
import { JwtAuthGuard } from './common/guards/jwt-auth.guard'
import { PermissionsGuard } from './common/guards/permissions.guard'

import { AuthModule } from './modules/auth/auth.module'
import { UsersModule } from './modules/users/users.module'
import { RolesModule } from './modules/roles/roles.module'
import { AuditModule } from './modules/audit/audit.module'
import { SettingsModule } from './modules/settings/settings.module'
import { HealthModule } from './modules/health/health.module'
import { DashboardModule } from './modules/dashboard/dashboard.module'
import { ExercisesModule } from './modules/exercises/exercises.module'
import { InventoryModule } from './modules/inventory/inventory.module'
import { BillingPeriodsModule } from './modules/billing-periods/billing-periods.module'
import { MeterBillingSchedulesModule } from './modules/meter-billing-schedules/meter-billing-schedules.module'
import { ReadingsModule } from './modules/readings/readings.module'
import { InvoicesModule } from './modules/invoices/invoices.module'
import { SanitationModule } from './modules/sanitation/sanitation.module'
import { AnomaliesModule } from './modules/anomalies/anomalies.module'
import { ReconciliationModule } from './modules/reconciliation/reconciliation.module'
import { CorrespondencesModule } from './modules/correspondences/correspondences.module'
import { ReportsModule } from './modules/reports/reports.module'
import { MapModule } from './modules/map/map.module'
import { QualityModule } from './modules/quality/quality.module'
import { TariffsModule } from './modules/tariffs/tariffs.module'
import { TrashModule } from './modules/trash/trash.module'
import { BackupsModule } from './modules/backups/backups.module'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      // `pnpm dev` s'exécute dans apps/api : le fichier .env est à la racine du monorepo.
      envFilePath: ['.env', '../../.env'],
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 240 }]),
    PrismaModule,
    AuditModule,
    AuthModule,
    UsersModule,
    RolesModule,
    SettingsModule,
    HealthModule,
    DashboardModule,
    ExercisesModule,
    InventoryModule,
    BillingPeriodsModule,
    MeterBillingSchedulesModule,
    ReadingsModule,
    InvoicesModule,
    SanitationModule,
    AnomaliesModule,
    ReconciliationModule,
    CorrespondencesModule,
    ReportsModule,
    MapModule,
    QualityModule,
    TariffsModule,
    TrashModule,
    BackupsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
