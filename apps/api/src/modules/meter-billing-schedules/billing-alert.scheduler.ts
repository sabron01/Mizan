import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { MeterBillingSchedulesService } from './meter-billing-schedules.service'

@Injectable()
export class BillingAlertScheduler implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(BillingAlertScheduler.name)
  private timer?: ReturnType<typeof setInterval>

  constructor(private readonly schedules: MeterBillingSchedulesService) {}

  onModuleInit() {
    void this.run()
    // Contrôle quotidien. La contrainte unique en base rend l'opération idempotente
    // même si plusieurs instances de l'API démarrent simultanément.
    this.timer = setInterval(() => void this.run(), 24 * 60 * 60 * 1000)
    this.timer.unref?.()
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer)
  }

  private async run() {
    try {
      const result = await this.schedules.detectMissingInvoices()
      this.logger.log(`Détection SONEDE terminée : ${result.created} alerte(s) créée(s).`)
    } catch (error) {
      this.logger.error(`Échec de la détection SONEDE : ${(error as Error).message}`)
    }
  }
}
