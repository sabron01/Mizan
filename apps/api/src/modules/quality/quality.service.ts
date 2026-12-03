import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'

export interface AnomalyItem {
  type: string
  id: string
  label: string
  detail?: string
}

@Injectable()
export class QualityService {
  constructor(private readonly prisma: PrismaService) {}

  async getAnomalies() {
    const [
      invoices,
      invoicesWithoutLines,
      negativeReadings,
      placesWithoutMeters,
      metersWithoutReadings,
      placesMissingAr,
      rulesMissingAr,
      templatesMissingAr,
    ] = await Promise.all([
      this.prisma.invoice.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          number: true,
          sonedeInvoiceNumber: true,
          totalAmount: true,
          paidAmount: true,
          invoiceDate: true,
          dueDate: true,
          lines: { select: { amount: true } },
        },
        take: 2000,
      }),
      this.prisma.invoice.findMany({
        where: { deletedAt: null, lines: { none: {} } },
        select: { id: true, number: true },
        take: 50,
      }),
      this.prisma.reading.findMany({
        where: { deletedAt: null, quantity: { lt: 0 } },
        select: { id: true, quantity: true, meter: { select: { code: true } } },
        take: 50,
      }),
      this.prisma.place.findMany({
        where: { deletedAt: null, meters: { none: { deletedAt: null } } },
        select: { id: true, code: true, nameFr: true },
        take: 50,
      }),
      this.prisma.meter.findMany({
        where: { deletedAt: null, status: 'active', readings: { none: { deletedAt: null } } },
        select: { id: true, code: true },
        take: 50,
      }),
      this.prisma.place.findMany({
        where: { deletedAt: null, OR: [{ nameAr: null }, { nameAr: '' }] },
        select: { id: true, code: true, nameFr: true },
        take: 50,
      }),
      this.prisma.sanitationRule.findMany({
        where: { labelAr: '' },
        select: { id: true, code: true, labelFr: true },
        take: 50,
      }),
      this.prisma.correspondenceTemplate.findMany({
        where: { OR: [{ labelAr: '' }, { bodyAr: '' }] },
        select: { id: true, code: true, labelFr: true },
        take: 50,
      }),
    ])

    const duplicates: AnomalyItem[] = []
    const bySonedeNumber = new Map<string, { id: string; number: string }[]>()
    for (const invoice of invoices) {
      if (!invoice.sonedeInvoiceNumber) continue
      const group = bySonedeNumber.get(invoice.sonedeInvoiceNumber) ?? []
      group.push({ id: invoice.id, number: invoice.number })
      bySonedeNumber.set(invoice.sonedeInvoiceNumber, group)
    }
    for (const [sonedeNumber, group] of bySonedeNumber.entries()) {
      if (group.length < 2) continue
      duplicates.push({
        type: 'invoice_sonede_duplicate',
        id: group.map((item) => item.id).join(','),
        label: `N° SONEDE ${sonedeNumber}`,
        detail: group.map((item) => item.number).join(', '),
      })
    }

    const inconsistencies: AnomalyItem[] = [
      ...invoicesWithoutLines.map((invoice) => ({
        type: 'invoice_without_lines',
        id: invoice.id,
        label: invoice.number,
        detail: 'Aucune ligne de facturation',
      })),
      ...negativeReadings.map((reading) => ({
        type: 'negative_reading',
        id: reading.id,
        label: reading.meter.code,
        detail: `Quantité négative : ${reading.quantity?.toString() ?? ''}`,
      })),
      ...invoices
        .filter((invoice) => {
          const sum = invoice.lines.reduce((total, line) => total + Number(line.amount), 0)
          return invoice.lines.length > 0 && Math.abs(sum - Number(invoice.totalAmount)) > 0.001
        })
        .map((invoice) => {
          const sum = invoice.lines.reduce((total, line) => total + Number(line.amount), 0)
          return {
            type: 'invoice_total_mismatch',
            id: invoice.id,
            label: invoice.number,
            detail: `Total ${invoice.totalAmount.toString()} ≠ lignes ${sum.toFixed(3)}`,
          }
        }),
      ...invoices
        .filter((invoice) => Number(invoice.paidAmount) > Number(invoice.totalAmount))
        .map((invoice) => ({
          type: 'invoice_overpaid',
          id: invoice.id,
          label: invoice.number,
          detail: `Payé ${invoice.paidAmount.toString()} > total ${invoice.totalAmount.toString()}`,
        })),
      ...invoices
        .filter((invoice) => invoice.dueDate && invoice.dueDate < invoice.invoiceDate)
        .map((invoice) => ({
          type: 'invoice_due_before_date',
          id: invoice.id,
          label: invoice.number,
          detail: 'Échéance antérieure à la date de facture',
        })),
    ]

    const orphans: AnomalyItem[] = [
      ...placesWithoutMeters.map((place) => ({
        type: 'place_without_meters',
        id: place.id,
        label: `${place.code} — ${place.nameFr}`,
        detail: 'Lieu sans compteur actif',
      })),
      ...metersWithoutReadings.map((meter) => ({
        type: 'meter_without_readings',
        id: meter.id,
        label: meter.code,
        detail: 'Compteur actif sans relevé',
      })),
    ]

    const missingTranslations: AnomalyItem[] = [
      ...placesMissingAr.map((place) => ({
        type: 'place_missing_ar',
        id: place.id,
        label: `${place.code} — ${place.nameFr}`,
        detail: 'Nom arabe manquant',
      })),
      ...rulesMissingAr.map((rule) => ({
        type: 'rule_missing_ar',
        id: rule.id,
        label: rule.code,
        detail: `Libellé arabe manquant (${rule.labelFr})`,
      })),
      ...templatesMissingAr.map((template) => ({
        type: 'template_missing_ar',
        id: template.id,
        label: template.code,
        detail: `Traduction arabe incomplète (${template.labelFr})`,
      })),
    ]

    return {
      generatedAt: new Date().toISOString(),
      counts: {
        duplicates: duplicates.length,
        orphans: orphans.length,
        inconsistencies: inconsistencies.length,
        missingTranslations: missingTranslations.length,
        total:
          duplicates.length +
          orphans.length +
          inconsistencies.length +
          missingTranslations.length,
      },
      duplicates,
      orphans,
      inconsistencies,
      missingTranslations,
    }
  }
}
