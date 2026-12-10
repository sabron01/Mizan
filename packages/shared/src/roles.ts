import type { PermissionCode } from './permissions'

export interface RoleDef {
  code: string
  labelFr: string
  labelAr: string
  descriptionFr: string
  descriptionAr: string
}

export const ROLE_CATALOG = [
  {
    code: 'admin',
    labelFr: 'Administrateur',
    labelAr: 'مدير النظام',
    descriptionFr: 'Comptes, rôles, paramètres, référentiels, sauvegardes et audit.',
    descriptionAr: 'الحسابات والأدوار والإعدادات والمراجع والنسخ الاحتياطية والتدقيق.',
  },
  {
    code: 'service_manager',
    labelFr: 'Responsable de service',
    labelAr: 'رئيس المصلحة',
    descriptionFr: 'Validation des factures, arbitrage des alertes et des écarts, rapports.',
    descriptionAr: 'المصادقة على الفواتير وحسم التنبيهات والفوارق والتقارير.',
  },
  {
    code: 'technical_agent',
    labelFr: 'Agent technique',
    labelAr: 'عون فني',
    descriptionFr: 'Lieux, compteurs, relevés et cartographie.',
    descriptionAr: 'المواقع والعدادات والقراءات والخريطة.',
  },
  {
    code: 'finance_agent',
    labelFr: 'Agent financier',
    labelAr: 'عون مالي',
    descriptionFr: 'Factures, encaissements, assainissement et réclamations.',
    descriptionAr: 'الفواتير والاستخلاص والتطهير والمطالبات.',
  },
  {
    code: 'secretariat',
    labelFr: 'Secrétariat',
    labelAr: 'الكتابة العامة',
    descriptionFr: 'Courriers, registre des documents et consultation.',
    descriptionAr: 'المراسلات وسجل الوثائق والاستشارة.',
  },
  {
    code: 'reader',
    labelFr: 'Lecture / Direction',
    labelAr: 'قراءة / الإدارة',
    descriptionFr: 'Consultation des tableaux de bord et des rapports.',
    descriptionAr: 'الاطلاع على لوحات القيادة والتقارير.',
  },
] as const satisfies readonly RoleDef[]

export type RoleCode = (typeof ROLE_CATALOG)[number]['code']

export const ROLE_CODES: readonly RoleCode[] = ROLE_CATALOG.map((r) => r.code)

export const ROLE_BY_CODE: Record<string, RoleDef> = Object.fromEntries(
  ROLE_CATALOG.map((r) => [r.code, r as RoleDef]),
)

/** Matrice par défaut : rôle → permissions accordées (document 05). */
export const ROLE_DEFAULT_PERMISSIONS: Record<RoleCode, readonly PermissionCode[]> = {
  admin: [
    'users.read', 'users.create', 'users.update', 'users.delete', 'users.manage_roles',
    'roles.read', 'roles.manage',
    'settings.read', 'settings.manage',
    'audit.read', 'backups.manage',
    'trash.read', 'trash.manage',
    'exercises.read', 'exercises.manage',
    'periods.read', 'periods.manage',
    'categories.read', 'categories.manage',
    'tariffs.read', 'tariffs.manage',
    'places.read', 'places.create', 'places.update', 'places.delete',
    'meters.read', 'meters.create', 'meters.update', 'meters.delete',
    'readings.read', 'readings.create', 'readings.update', 'readings.delete', 'readings.validate',
    'map.read', 'map.update',
    'invoices.read', 'invoices.create', 'invoices.update', 'invoices.delete', 'invoices.validate', 'invoices.export',
    'sanitation.read', 'sanitation.update', 'sanitation.validate',
    'anomalies.read', 'anomalies.update', 'anomalies.validate',
    'reconciliation.read', 'reconciliation.update', 'reconciliation.validate', 'reconciliation.export',
    'reports.read', 'reports.export',
    'correspondences.read', 'correspondences.create', 'correspondences.update', 'correspondences.delete', 'correspondences.validate', 'correspondences.export',
    'files.upload', 'files.read', 'files.delete',
    'notifications.read',
  ],
  service_manager: [
    'audit.read',
    'trash.read', 'trash.manage',
    'exercises.read', 'periods.read', 'categories.read', 'tariffs.read',
    'places.read', 'places.delete',
    'meters.read', 'meters.delete',
    'readings.read', 'readings.delete', 'readings.validate',
    'map.read',
    'invoices.read', 'invoices.delete', 'invoices.validate', 'invoices.export',
    'sanitation.read', 'sanitation.validate',
    'anomalies.read', 'anomalies.validate',
    'reconciliation.read', 'reconciliation.validate', 'reconciliation.export',
    'reports.read', 'reports.export',
    'correspondences.read', 'correspondences.create', 'correspondences.update', 'correspondences.delete', 'correspondences.validate', 'correspondences.export',
    'files.upload', 'files.read', 'files.delete',
    'notifications.read',
  ],
  technical_agent: [
    'exercises.read', 'periods.read', 'categories.read',
    'places.read', 'places.create', 'places.update',
    'meters.read', 'meters.create', 'meters.update',
    'readings.read', 'readings.create', 'readings.update',
    'map.read', 'map.update',
    'invoices.read', 'sanitation.read', 'anomalies.read', 'anomalies.update', 'reconciliation.read',
    'reports.read', 'reports.export',
    'correspondences.read',
    'files.upload', 'files.read',
    'notifications.read',
  ],
  finance_agent: [
    'exercises.read', 'periods.read', 'categories.read', 'tariffs.read',
    'places.read', 'meters.read', 'readings.read',
    'invoices.read', 'invoices.create', 'invoices.update', 'invoices.export',
    'sanitation.read', 'sanitation.update', 'anomalies.read', 'anomalies.update',
    'reconciliation.read', 'reconciliation.update', 'reconciliation.export',
    'reports.read', 'reports.export',
    'correspondences.read',
    'files.upload', 'files.read',
    'notifications.read',
  ],
  secretariat: [
    'exercises.read', 'periods.read', 'categories.read',
    'places.read', 'meters.read', 'readings.read',
    'map.read',
    'invoices.read', 'sanitation.read', 'reconciliation.read',
    'reports.read', 'reports.export',
    'correspondences.read', 'correspondences.create', 'correspondences.update', 'correspondences.export',
    'files.upload', 'files.read',
    'notifications.read',
  ],
  reader: [
    'exercises.read', 'periods.read', 'categories.read', 'tariffs.read',
    'places.read', 'meters.read', 'readings.read', 'map.read',
    'invoices.read', 'invoices.export',
    'sanitation.read', 'anomalies.read',
    'reconciliation.read', 'reconciliation.export',
    'reports.read', 'reports.export',
    'correspondences.read', 'correspondences.export',
    'files.read',
    'notifications.read',
  ],
}
