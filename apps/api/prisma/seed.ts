import { config as loadEnv } from 'dotenv'
import { resolve } from 'node:path'

// `prisma db seed` s'exécute dans apps/api : le .env est à la racine du monorepo.
loadEnv({ path: resolve(process.cwd(), '../../.env') })
loadEnv()

import { PrismaClient, InvoiceStatus, MeterStatus, ReadingSource } from '@prisma/client'
import { hash } from '@node-rs/argon2'
import {
  PERMISSION_CATALOG,
  ROLE_CATALOG,
  ROLE_DEFAULT_PERMISSIONS,
} from '@mizan/shared'

const prisma = new PrismaClient()

const DEFAULT_PASSWORD = process.env.ADMIN_PASSWORD ?? 'Mizan@2026!+'
const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? 'admin@tataouine.tn'
const WITH_DEMO = process.env.SEED_DEMO !== 'false'
// Réinitialisation explicite pour restaurer les comptes de recette locaux sans
// écraser les mots de passe d'une base existante lors d'un seed ordinaire.
const RESET_DEMO_PASSWORDS = process.env.SEED_RESET_DEMO_PASSWORDS === 'true'

async function seedPermissionsAndRoles() {
  for (const permission of PERMISSION_CATALOG) {
    await prisma.permission.upsert({
      where: { code: permission.code },
      create: {
        code: permission.code,
        module: permission.module,
        action: permission.action,
        labelFr: permission.labelFr,
        labelAr: permission.labelAr,
      },
      update: {
        module: permission.module,
        action: permission.action,
        labelFr: permission.labelFr,
        labelAr: permission.labelAr,
      },
    })
  }

  for (const roleDef of ROLE_CATALOG) {
    const role = await prisma.role.upsert({
      where: { code: roleDef.code },
      create: {
        code: roleDef.code,
        labelFr: roleDef.labelFr,
        labelAr: roleDef.labelAr,
        isSystem: true,
      },
      update: { labelFr: roleDef.labelFr, labelAr: roleDef.labelAr },
    })

    const existing = await prisma.rolePermission.count({ where: { roleId: role.id } })
    if (existing === 0) {
      const permissions = await prisma.permission.findMany({
        where: { code: { in: [...ROLE_DEFAULT_PERMISSIONS[roleDef.code]] } },
      })
      await prisma.rolePermission.createMany({
        data: permissions.map((p) => ({ roleId: role.id, permissionId: p.id })),
        skipDuplicates: true,
      })
    }
  }
}

async function seedUsers() {
  const passwordHash = await hash(DEFAULT_PASSWORD)

  const accounts: { email: string; firstName: string; lastName: string; role: string }[] = [
    { email: ADMIN_EMAIL, firstName: 'Administrateur', lastName: 'Mizan', role: 'admin' },
    { email: 'responsable@tataouine.tn', firstName: 'Leïla', lastName: 'Ben Salah', role: 'service_manager' },
    { email: 'technique@tataouine.tn', firstName: 'Mohamed', lastName: 'Trabelsi', role: 'technical_agent' },
    { email: 'financier@tataouine.tn', firstName: 'Sami', lastName: 'Ben Ali', role: 'finance_agent' },
    { email: 'secretariat@tataouine.tn', firstName: 'Nadia', lastName: 'Kacem', role: 'secretariat' },
    { email: 'lecture@tataouine.tn', firstName: 'Direction', lastName: 'Générale', role: 'reader' },
  ]

  for (const account of accounts) {
    const role = await prisma.role.findUnique({ where: { code: account.role } })
    if (!role) continue

    const user = await prisma.user.upsert({
      where: { email: account.email },
      create: {
        email: account.email,
        firstName: account.firstName,
        lastName: account.lastName,
        passwordHash,
        locale: 'fr',
        // Le compte administrateur initial doit changer son mot de passe dès la première connexion.
        mustChangePassword: account.role === 'admin',
      },
      update: RESET_DEMO_PASSWORDS
        ? {
            firstName: account.firstName,
            lastName: account.lastName,
            passwordHash,
            locale: 'fr',
            mustChangePassword: account.role === 'admin',
            failedLoginCount: 0,
            lockedUntil: null,
            isActive: true,
          }
        : {},
    })

    const hasRole = await prisma.userRole.findUnique({
      where: { userId_roleId: { userId: user.id, roleId: role.id } },
    })
    if (!hasRole) {
      await prisma.userRole.create({ data: { userId: user.id, roleId: role.id } })
    }
  }
}

const CATEGORIES = [
  { code: 'market', labelFr: 'Marché municipal', labelAr: 'السوق البلدي', sanitationExempt: false },
  { code: 'stadium', labelFr: 'Stade', labelAr: 'الملعب', sanitationExempt: false },
  { code: 'garden', labelFr: 'Jardin', labelAr: 'الحديقة', sanitationExempt: true },
  { code: 'administration', labelFr: 'Administration', labelAr: 'الإدارة', sanitationExempt: false },
  { code: 'hydrant', labelFr: "Bouche d'incendie", labelAr: 'صنبور إطفاء', sanitationExempt: true },
  { code: 'fountain', labelFr: 'Fontaine', labelAr: 'نافورة', sanitationExempt: true },
  { code: 'roadwork', labelFr: 'Voirie', labelAr: 'الطرقات', sanitationExempt: true },
  { code: 'school', labelFr: 'École', labelAr: 'المدرسة', sanitationExempt: false },
  { code: 'slaughterhouse', labelFr: 'Abattoir', labelAr: 'المسلخ', sanitationExempt: false },
]

async function seedCategories() {
  for (const category of CATEGORIES) {
    await prisma.meterCategory.upsert({
      where: { code: category.code },
      create: category,
      update: {
        labelFr: category.labelFr,
        labelAr: category.labelAr,
        sanitationExempt: category.sanitationExempt,
      },
    })
  }
}

async function seedSanitationRules() {
  const rules = [
    { code: 'exempt_garden', labelFr: 'Jardin exonéré', labelAr: 'حديقة معفاة', type: 'category_exempt', value: 'garden' },
    { code: 'exempt_hydrant', labelFr: "Bouche d'incendie exonérée", labelAr: 'صنبور إطفاء معفى', type: 'category_exempt', value: 'hydrant' },
    { code: 'exempt_fountain', labelFr: 'Fontaine exonérée', labelAr: 'نافورة معفاة', type: 'category_exempt', value: 'fountain' },
    { code: 'exempt_roadwork', labelFr: 'Voirie exonérée', labelAr: 'طرقات معفاة', type: 'category_exempt', value: 'roadwork' },
    { code: 'meter_cancelled', labelFr: 'Compteur annulé', labelAr: 'عداد ملغى', type: 'meter_status', value: 'cancelled' },
    { code: 'meter_stopped', labelFr: 'Compteur arrêté', labelAr: 'عداد متوقف', type: 'meter_status', value: 'stopped' },
    { code: 'note_cancellation', labelFr: 'Mention « annulation de paiement »', labelAr: 'ملاحظة « إلغاء الأداء »', type: 'note_contains', value: 'إلغاء الأداء' },
  ]

  for (const rule of rules) {
    await prisma.sanitationRule.upsert({
      where: { code: rule.code },
      create: rule,
      update: { labelFr: rule.labelFr, labelAr: rule.labelAr, type: rule.type, value: rule.value },
    })
  }
}

async function seedExercises() {
  const year = 2026
  const exercise = await prisma.exercise.upsert({
    where: { year },
    create: { year, label: `Exercice ${year}`, status: 'open' },
    update: {},
  })

  const quarters = [
    { code: 'T1', labelFr: '1er trimestre', labelAr: 'الثلاثية الأولى', start: '2026-01-01', end: '2026-03-31' },
    { code: 'T2', labelFr: '2e trimestre', labelAr: 'الثلاثية الثانية', start: '2026-04-01', end: '2026-06-30' },
    { code: 'T3', labelFr: '3e trimestre', labelAr: 'الثلاثية الثالثة', start: '2026-07-01', end: '2026-09-30' },
    { code: 'T4', labelFr: '4e trimestre', labelAr: 'الثلاثية الرابعة', start: '2026-10-01', end: '2026-12-31' },
  ]

  for (const q of quarters) {
    await prisma.billingPeriod.upsert({
      where: { exerciseId_code: { exerciseId: exercise.id, code: q.code } },
      create: {
        exerciseId: exercise.id,
        code: q.code,
        labelFr: q.labelFr,
        labelAr: q.labelAr,
        startDate: new Date(q.start),
        endDate: new Date(q.end),
      },
      update: {},
    })
  }

  for (const category of CATEGORIES) {
    const cat = await prisma.meterCategory.findUnique({ where: { code: category.code } })
    if (!cat) continue
    const existing = await prisma.tariff.findFirst({
      where: { categoryId: cat.id, exerciseId: exercise.id },
    })
    if (!existing) {
      await prisma.tariff.create({
        data: {
          categoryId: cat.id,
          exerciseId: exercise.id,
          pricePerM3: '1.500',
          sanitationRate: '0.2000',
          fixedFee: '2.000',
          validFrom: new Date('2026-01-01'),
        },
      })
    }
  }
}

async function seedTemplates() {
  const templates = [
    {
      code: 'sanitation_refund',
      labelFr: "Demande de remboursement d'assainissement",
      labelAr: 'طلب استرجاع معاليم التطهير',
      subjectFr: "Demande de remboursement des redevances d'assainissement",
      subjectAr: 'طلب استرجاع معاليم التطهير',
      bodyFr:
        "Madame, Monsieur,\n\nNous sollicitons le remboursement des redevances d'assainissement indûment facturées au compteur {{meter_code}} ({{place_name}}) pour la période {{period}}, soit un montant de {{amount}}.\n\nVeuillez agréer, Madame, Monsieur, l'expression de nos salutations distinguées.",
      bodyAr:
        'تحية طيبة وبعد،\n\nنرجو منكم استرجاع معاليم التطهير المفوترة دون وجه حق على العداد {{meter_code}} ({{place_name}}) خلال الفترة {{period}}، بقيمة {{amount}}.\n\nوتقبلوا فائق الاحترام.',
    },
    {
      code: 'sanitation_contest',
      labelFr: "Contestation de facture d'assainissement",
      labelAr: 'الاعتراض على فاتورة التطهير',
      subjectFr: "Contestation d'une facture d'assainissement",
      subjectAr: 'الاعتراض على فاتورة تطهير',
      bodyFr:
        'Madame, Monsieur,\n\nNous contestons la facture {{invoice_number}} du {{invoice_date}} relative au compteur {{meter_code}}, pour un montant de {{amount}}.\n\nNous vous prions de bien vouloir procéder à la vérification.',
      bodyAr:
        'تحية طيبة وبعد،\n\nنعترض على الفاتورة {{invoice_number}} المؤرخة في {{invoice_date}} المتعلقة بالعداد {{meter_code}}، بقيمة {{amount}}.\n\nنرجو منكم إجراء اللازم.',
    },
    {
      code: 'reconciliation_claim',
      labelFr: 'Réclamation sur écart de consommation',
      labelAr: 'مطالبة بخصوص فارق الاستهلاك',
      subjectFr: 'Réclamation relative à un écart de consommation',
      subjectAr: 'مطالبة بخصوص فارق في الاستهلاك',
      bodyFr:
        'Madame, Monsieur,\n\nUn écart de {{quantity}} m³ a été constaté sur le compteur {{meter_code}} pour la période {{period}}, représentant {{amount}}.\n\nNous sollicitons la régularisation de cette situation.',
      bodyAr:
        'تحية طيبة وبعد،\n\nتم تسجيل فارق قدره {{quantity}} م³ على العداد {{meter_code}} خلال الفترة {{period}}، بقيمة {{amount}}.\n\nنرجو تسوية هذا الوضع.',
    },
    {
      code: 'meter_regularization',
      labelFr: 'Demande de régularisation de compteur',
      labelAr: 'طلب تسوية عداد',
      subjectFr: "Demande de régularisation d'un compteur",
      subjectAr: 'طلب تسوية عداد',
      bodyFr:
        'Madame, Monsieur,\n\nNous vous prions de bien vouloir régulariser la situation du compteur {{meter_code}} ({{place_name}}).\n\nMotif : {{reason}}.',
      bodyAr:
        'تحية طيبة وبعد،\n\nنرجو منكم تسوية وضعية العداد {{meter_code}} ({{place_name}}).\n\nالسبب: {{reason}}.',
    },
    {
      code: 'general_information',
      labelFr: "Demande d'informations",
      labelAr: 'طلب معلومات',
      subjectFr: "Demande d'informations",
      subjectAr: 'طلب معلومات',
      bodyFr: 'Madame, Monsieur,\n\nNous vous prions de bien vouloir nous communiquer les informations suivantes : {{details}}.\n\nVeuillez agréer nos salutations distinguées.',
      bodyAr: 'تحية طيبة وبعد،\n\nنرجو تزويدنا بالمعلومات التالية: {{details}}.\n\nوتقبلوا فائق الاحترام.',
    },
  ]

  for (const template of templates) {
    await prisma.correspondenceTemplate.upsert({
      where: { code: template.code },
      create: template,
      update: {
        labelFr: template.labelFr,
        labelAr: template.labelAr,
        subjectFr: template.subjectFr,
        subjectAr: template.subjectAr,
        bodyFr: template.bodyFr,
        bodyAr: template.bodyAr,
      },
    })
  }
}

async function seedDocumentSequences() {
  const year = 2026
  const sequences = [
    { type: 'invoice', prefix: 'FAC' },
    { type: 'correspondence', prefix: 'CORR' },
    { type: 'document', prefix: 'DOC' },
    { type: 'reading', prefix: 'REL' },
  ]
  for (const seq of sequences) {
    await prisma.documentSequence.upsert({
      where: { type_year: { type: seq.type, year } },
      create: { type: seq.type, year, prefix: seq.prefix, nextNumber: 1 },
      update: {},
    })
  }
}

const DEMO_PLACES = [
  { code: 'PL-001', nameFr: 'Marché central', nameAr: 'السوق المركزي', category: 'market', lat: 32.9312, lng: 10.4527, district: 'Centre' },
  { code: 'PL-002', nameFr: 'Stade municipal', nameAr: 'الملعب البلدي', category: 'stadium', lat: 32.9268, lng: 10.4471, district: 'Centre' },
  { code: 'PL-003', nameFr: 'Jardin public', nameAr: 'الحديقة العامة', category: 'garden', lat: 32.9301, lng: 10.4549, district: 'Centre' },
  { code: 'PL-004', nameFr: 'Siège municipal', nameAr: 'مقر البلدية', category: 'administration', lat: 32.9297, lng: 10.4518, district: 'Centre' },
  { code: 'PL-005', nameFr: "Bouche d'incendie — Avenue Bourguiba", nameAr: 'صنبور إطفاء — شارع بورقيبة', category: 'hydrant', lat: 32.9333, lng: 10.4498, district: 'Centre' },
  { code: 'PL-006', nameFr: 'Fontaine — Place de la Liberté', nameAr: 'نافورة — ساحة الحرية', category: 'fountain', lat: 32.9285, lng: 10.453, district: 'Centre' },
  { code: 'PL-007', nameFr: 'Voirie — Route de Gabès', nameAr: 'الطرقات — طريق قابس', category: 'roadwork', lat: 32.9402, lng: 10.4388, district: 'Nord' },
  { code: 'PL-008', nameFr: 'École Ibn Khaldoun', nameAr: 'مدرسة ابن خلدون', category: 'school', lat: 32.9245, lng: 10.4562, district: 'Sud' },
]

const DEMO_METERS = [
  { code: 'M-001', sonede: '100200301', place: 'PL-001', status: 'active' as MeterStatus, index: 1250 },
  { code: 'M-002', sonede: '100200302', place: 'PL-002', status: 'active' as MeterStatus, index: 3420 },
  { code: 'M-003', sonede: '100200303', place: 'PL-003', status: 'active' as MeterStatus, index: 880 },
  { code: 'M-004', sonede: '100200304', place: 'PL-004', status: 'active' as MeterStatus, index: 5120 },
  { code: 'M-005', sonede: '100200305', place: 'PL-005', status: 'stopped' as MeterStatus, index: 310 },
  { code: 'M-006', sonede: '100200306', place: 'PL-006', status: 'cancelled' as MeterStatus, index: 145 },
  { code: 'M-007', sonede: '100200307', place: 'PL-007', status: 'active' as MeterStatus, index: 2210 },
  { code: 'M-008', sonede: '100200308', place: 'PL-008', status: 'active' as MeterStatus, index: 1675 },
]

async function seedDemoData() {
  const existingInvoices = await prisma.invoice.count()
  if (existingInvoices > 0) {
    console.log('• Données de démonstration déjà présentes — étape ignorée.')
    return
  }

  const finance = await prisma.user.findUnique({ where: { email: 'financier@tataouine.tn' } })
  const manager = await prisma.user.findUnique({ where: { email: 'responsable@tataouine.tn' } })
  if (!finance || !manager) return

  const exercise = await prisma.exercise.findUnique({ where: { year: 2026 }, include: { periods: true } })
  if (!exercise) return

  for (const place of DEMO_PLACES) {
    const category = await prisma.meterCategory.findUnique({ where: { code: place.category } })
    if (!category) continue
    await prisma.place.upsert({
      where: { code: place.code },
      create: {
        code: place.code,
        nameFr: place.nameFr,
        nameAr: place.nameAr,
        categoryId: category.id,
        district: place.district,
        addressFr: `Tataouine — ${place.district}`,
        addressAr: `تطاوين — ${place.district}`,
      },
      update: {},
    })
  }

  for (const meter of DEMO_METERS) {
    const place = await prisma.place.findUnique({ where: { code: meter.place } })
    if (!place) continue
    const seededMeter = await prisma.meter.upsert({
      where: { code: meter.code },
      create: {
        code: meter.code,
        sonedeNumber: meter.sonede,
        placeId: place.id,
        status: meter.status,
        installedAt: new Date('2022-03-01'),
        latitude: DEMO_PLACES.find((p) => p.code === meter.place)?.lat,
        longitude: DEMO_PLACES.find((p) => p.code === meter.place)?.lng,
        locationVerified: true,
      },
      update: {},
    })
    const hasAssignmentHistory = await prisma.meterAssignmentHistory.count({
      where: { meterId: seededMeter.id },
    })
    if (!hasAssignmentHistory) {
      await prisma.meterAssignmentHistory.create({
        data: {
          meterId: seededMeter.id,
          toPlaceId: place.id,
          reason: 'Affectation initiale des données de démonstration',
        },
      })
    }
    const hasStatusHistory = await prisma.meterStatusHistory.count({
      where: { meterId: seededMeter.id },
    })
    if (!hasStatusHistory) {
      await prisma.meterStatusHistory.create({
        data: {
          meterId: seededMeter.id,
          newStatus: meter.status,
          reason: 'État initial des données de démonstration',
        },
      })
    }
  }

  const periods = exercise.periods.sort((a, b) => a.startDate.getTime() - b.startDate.getTime())
  const invoiceStatuses: InvoiceStatus[] = ['paid', 'validated', 'to_verify', 'validated', 'paid', 'disputed', 'to_verify', 'validated']
  let sequence = 1

  for (const [meterIndex, meterDef] of DEMO_METERS.entries()) {
    const meter = await prisma.meter.findUnique({
      where: { code: meterDef.code },
      include: { place: { include: { category: true } } },
    })
    if (!meter) continue

    let previousIndex = meterDef.index
    const periodsToBill = periods.slice(0, 3)

    for (const [periodIndex, period] of periodsToBill.entries()) {
      const quantity = 20 + ((meterIndex * 7 + periodIndex * 13) % 90)
      const currentIndex = previousIndex + quantity
      const pricePerM3 = 1.5
      // Scénario de démonstration : la redevance d'assainissement est appliquée à toutes
      // les catégories, y compris les catégories exonérées, afin de générer des alertes.
      const sanitationRate = 0.2
      const waterAmount = quantity * pricePerM3
      const sanitationAmount = quantity * sanitationRate
      const fixedFees = 2
      const totalAmount = waterAmount + sanitationAmount + fixedFees

      const invoiceDate = new Date(period.endDate)
      invoiceDate.setDate(invoiceDate.getDate() + 5)
      const dueDate = new Date(invoiceDate)
      dueDate.setDate(dueDate.getDate() + 30)

      const status = invoiceStatuses[(meterIndex + periodIndex) % invoiceStatuses.length]
      const isPaid = status === 'paid'

      const reading = await prisma.reading.create({
        data: {
          meterId: meter.id,
          periodId: period.id,
          readingDate: period.endDate,
          previousIndex: previousIndex.toFixed(3),
          currentIndex: currentIndex.toFixed(3),
          quantity: quantity.toFixed(3),
          source: ReadingSource.field,
          agentId: null,
        },
      })

      const invoice = await prisma.invoice.create({
        data: {
          number: `FAC-2026-${String(sequence).padStart(4, '0')}`,
          meterId: meter.id,
          periodId: period.id,
          invoiceDate,
          dueDate,
          previousIndex: previousIndex.toFixed(3),
          currentIndex: currentIndex.toFixed(3),
          quantityM3: quantity.toFixed(3),
          waterAmount: waterAmount.toFixed(3),
          sanitationAmount: sanitationAmount.toFixed(3),
          fixedFees: fixedFees.toFixed(3),
          totalAmount: totalAmount.toFixed(3),
          status,
          paidAmount: isPaid ? totalAmount.toFixed(3) : '0.000',
          paymentDate: isPaid ? new Date(invoiceDate.getTime() + 10 * 86_400_000) : null,
          createdById: finance.id,
          validatedById: status === 'to_verify' ? null : manager.id,
          validatedAt: status === 'to_verify' ? null : new Date(invoiceDate.getTime() + 86_400_000),
          lines: {
            create: [
              {
                type: 'water',
                labelFr: 'Eau potable',
                labelAr: 'مياه الشرب',
                quantity: quantity.toFixed(3),
                unitPrice: pricePerM3.toFixed(3),
                amount: waterAmount.toFixed(3),
                position: 0,
              },
              {
                type: 'sanitation',
                labelFr: 'Assainissement',
                labelAr: 'التطهير',
                quantity: quantity.toFixed(3),
                unitPrice: sanitationRate.toFixed(3),
                amount: sanitationAmount.toFixed(3),
                position: 1,
              },
              {
                type: 'fixed',
                labelFr: 'Redevance fixe',
                labelAr: 'معلوم قار',
                quantity: '1.000',
                unitPrice: fixedFees.toFixed(3),
                amount: fixedFees.toFixed(3),
                position: 2,
              },
            ],
          },
        },
      })

      sequence += 1

      if (meter.place.category.sanitationExempt && sanitationAmount > 0) {
        await prisma.sanitationAlert.create({
          data: {
            invoiceId: invoice.id,
            meterId: meter.id,
            reasonFr: 'Redevance d’assainissement appliquée à une catégorie exonérée.',
            reasonAr: 'تم تطبيق معلوم التطهير على صنف معفى.',
            amount: sanitationAmount.toFixed(3),
            status: periodIndex === 0 ? 'refunded' : 'to_review',
            claimedAmount: sanitationAmount.toFixed(3),
            obtainedAmount: periodIndex === 0 ? sanitationAmount.toFixed(3) : null,
            refundedAmount: periodIndex === 0 ? sanitationAmount.toFixed(3) : null,
            closedAt: periodIndex === 0 ? new Date(invoiceDate.getTime() + 40 * 86_400_000) : null,
          },
        })
      }

      if (meterIndex % 3 === 0 && periodIndex === 2) {
        await prisma.reconciliationFinding.create({
          data: {
            meterId: meter.id,
            periodId: period.id,
            readingId: reading.id,
            billedQuantity: (quantity + 15).toFixed(3),
            actualQuantity: quantity.toFixed(3),
            quantityGap: '15.000',
            unitPrice: pricePerM3.toFixed(3),
            amountGap: (15 * pricePerM3).toFixed(3),
            status: 'pending',
            notes: 'Écart constaté entre la quantité facturée et le relevé réel.',
          },
        })
      }

      previousIndex = currentIndex
    }
  }

  await prisma.documentSequence.updateMany({
    where: { year: 2026, type: 'invoice' },
    data: { nextNumber: sequence },
  })

  console.log(`• Données de démonstration : ${DEMO_PLACES.length} lieux, ${DEMO_METERS.length} compteurs, ${sequence - 1} factures.`)
}

async function main() {
  console.log('— Seed Mizan —')
  await seedPermissionsAndRoles()
  console.log('• Permissions et rôles synchronisés.')
  await seedUsers()
  console.log('• Comptes utilisateurs prêts.')
  await seedCategories()
  console.log('• Catégories de lieux prêtes.')
  await seedSanitationRules()
  console.log("• Règles d'assainissement prêtes.")
  await seedExercises()
  console.log('• Exercice 2026, périodes et tarifs prêts.')
  await seedTemplates()
  console.log('• Modèles de correspondance prêts.')
  await seedDocumentSequences()
  console.log('• Séquences documentaires prêtes.')

  if (WITH_DEMO) {
    await seedDemoData()
  }

  console.log('')
  console.log('Comptes de démonstration (mot de passe : ' + DEFAULT_PASSWORD + ') :')
  console.log('  admin@tataouine.tn        — Administrateur')
  console.log('  responsable@tataouine.tn  — Responsable de service')
  console.log('  technique@tataouine.tn    — Agent technique')
  console.log('  financier@tataouine.tn    — Agent financier')
  console.log('  secretariat@tataouine.tn  — Secrétariat')
  console.log('  lecture@tataouine.tn      — Lecture / Direction')
  console.log('')
  console.log('⚠ Changez les mots de passe avant toute mise en production.')
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
