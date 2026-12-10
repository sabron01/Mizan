/**
 * Catalogue des permissions — source de vérité partagée entre l'API, le web et le seed.
 * Format : `<module>.<action>`.
 */

export interface PermissionDef {
  code: string
  module: string
  action: string
  labelFr: string
  labelAr: string
}

export const PERMISSION_CATALOG = [
  // Comptes et sécurité
  { code: 'users.read', module: 'users', action: 'read', labelFr: 'Consulter les utilisateurs', labelAr: 'عرض المستخدمين' },
  { code: 'users.create', module: 'users', action: 'create', labelFr: 'Créer un utilisateur', labelAr: 'إنشاء مستخدم' },
  { code: 'users.update', module: 'users', action: 'update', labelFr: 'Modifier un utilisateur', labelAr: 'تعديل مستخدم' },
  { code: 'users.delete', module: 'users', action: 'delete', labelFr: 'Supprimer un utilisateur', labelAr: 'حذف مستخدم' },
  { code: 'users.manage_roles', module: 'users', action: 'manage_roles', labelFr: 'Attribuer les rôles', labelAr: 'إسناد الأدوار' },
  { code: 'roles.read', module: 'roles', action: 'read', labelFr: 'Consulter les rôles', labelAr: 'عرض الأدوار' },
  { code: 'roles.manage', module: 'roles', action: 'manage', labelFr: 'Gérer les rôles et permissions', labelAr: 'إدارة الأدوار والصلاحيات' },
  { code: 'settings.read', module: 'settings', action: 'read', labelFr: 'Consulter les paramètres', labelAr: 'عرض الإعدادات' },
  { code: 'settings.manage', module: 'settings', action: 'manage', labelFr: 'Gérer les paramètres', labelAr: 'إدارة الإعدادات' },
  { code: 'audit.read', module: 'audit', action: 'read', labelFr: "Consulter le journal d'audit", labelAr: 'عرض سجل التدقيق' },
  { code: 'backups.manage', module: 'backups', action: 'manage', labelFr: 'Gérer les sauvegardes', labelAr: 'إدارة النسخ الاحتياطية' },
  { code: 'trash.read', module: 'trash', action: 'read', labelFr: 'Consulter la corbeille', labelAr: 'عرض سلة المحذوفات' },
  { code: 'trash.manage', module: 'trash', action: 'manage', labelFr: 'Restaurer et purger la corbeille', labelAr: 'استعادة وتفريغ سلة المحذوفات' },

  // Référentiels comptables
  { code: 'exercises.read', module: 'exercises', action: 'read', labelFr: 'Consulter les exercices', labelAr: 'عرض السنوات المالية' },
  { code: 'exercises.manage', module: 'exercises', action: 'manage', labelFr: 'Gérer les exercices', labelAr: 'إدارة السنوات المالية' },
  { code: 'periods.read', module: 'periods', action: 'read', labelFr: 'Consulter les périodes', labelAr: 'عرض الفترات' },
  { code: 'periods.manage', module: 'periods', action: 'manage', labelFr: 'Gérer les périodes', labelAr: 'إدارة الفترات' },
  { code: 'categories.read', module: 'categories', action: 'read', labelFr: 'Consulter les catégories', labelAr: 'عرض الأصناف' },
  { code: 'categories.manage', module: 'categories', action: 'manage', labelFr: 'Gérer les catégories', labelAr: 'إدارة الأصناف' },
  { code: 'tariffs.read', module: 'tariffs', action: 'read', labelFr: 'Consulter les tarifs', labelAr: 'عرض التعريفات' },
  { code: 'tariffs.manage', module: 'tariffs', action: 'manage', labelFr: 'Gérer les tarifs', labelAr: 'إدارة التعريفات' },

  // Parc
  { code: 'places.read', module: 'places', action: 'read', labelFr: 'Consulter les lieux', labelAr: 'عرض المواقع' },
  { code: 'places.create', module: 'places', action: 'create', labelFr: 'Créer un lieu', labelAr: 'إنشاء موقع' },
  { code: 'places.update', module: 'places', action: 'update', labelFr: 'Modifier un lieu', labelAr: 'تعديل موقع' },
  { code: 'places.delete', module: 'places', action: 'delete', labelFr: 'Supprimer un lieu', labelAr: 'حذف موقع' },
  { code: 'meters.read', module: 'meters', action: 'read', labelFr: 'Consulter les compteurs', labelAr: 'عرض العدادات' },
  { code: 'meters.create', module: 'meters', action: 'create', labelFr: 'Créer un compteur', labelAr: 'إنشاء عداد' },
  { code: 'meters.update', module: 'meters', action: 'update', labelFr: 'Modifier un compteur', labelAr: 'تعديل عداد' },
  { code: 'meters.delete', module: 'meters', action: 'delete', labelFr: 'Supprimer un compteur', labelAr: 'حذف عداد' },
  { code: 'readings.read', module: 'readings', action: 'read', labelFr: 'Consulter les relevés', labelAr: 'عرض القراءات' },
  { code: 'readings.create', module: 'readings', action: 'create', labelFr: 'Saisir un relevé', labelAr: 'إدخال قراءة' },
  { code: 'readings.update', module: 'readings', action: 'update', labelFr: 'Modifier un relevé', labelAr: 'تعديل قراءة' },
  { code: 'readings.delete', module: 'readings', action: 'delete', labelFr: 'Supprimer un relevé', labelAr: 'حذف قراءة' },
  { code: 'readings.validate', module: 'readings', action: 'validate', labelFr: 'Valider les relevés', labelAr: 'التحقق من القراءات' },
  { code: 'map.read', module: 'map', action: 'read', labelFr: 'Consulter la carte', labelAr: 'عرض الخريطة' },
  { code: 'map.update', module: 'map', action: 'update', labelFr: 'Modifier la carte', labelAr: 'تعديل الخريطة' },

  // Facturation
  { code: 'invoices.read', module: 'invoices', action: 'read', labelFr: 'Consulter les factures', labelAr: 'عرض الفواتير' },
  { code: 'invoices.create', module: 'invoices', action: 'create', labelFr: 'Créer une facture', labelAr: 'إنشاء فاتورة' },
  { code: 'invoices.update', module: 'invoices', action: 'update', labelFr: 'Modifier une facture', labelAr: 'تعديل فاتورة' },
  { code: 'invoices.delete', module: 'invoices', action: 'delete', labelFr: 'Supprimer une facture', labelAr: 'حذف فاتورة' },
  { code: 'invoices.validate', module: 'invoices', action: 'validate', labelFr: 'Valider les factures', labelAr: 'المصادقة على الفواتير' },
  { code: 'invoices.export', module: 'invoices', action: 'export', labelFr: 'Exporter les factures', labelAr: 'تصدير الفواتير' },
  { code: 'sanitation.read', module: 'sanitation', action: 'read', labelFr: "Consulter l'assainissement", labelAr: 'عرض التطهير' },
  { code: 'sanitation.update', module: 'sanitation', action: 'update', labelFr: "Traiter l'assainissement", labelAr: 'معالجة التطهير' },
  { code: 'sanitation.validate', module: 'sanitation', action: 'validate', labelFr: "Valider l'assainissement", labelAr: 'المصادقة على التطهير' },
  { code: 'reconciliation.read', module: 'reconciliation', action: 'read', labelFr: 'Consulter le rapprochement', labelAr: 'عرض المطابقة' },
  { code: 'reconciliation.update', module: 'reconciliation', action: 'update', labelFr: 'Traiter le rapprochement', labelAr: 'معالجة المطابقة' },
  { code: 'reconciliation.validate', module: 'reconciliation', action: 'validate', labelFr: 'Valider le rapprochement', labelAr: 'المصادقة على المطابقة' },
  { code: 'reconciliation.export', module: 'reconciliation', action: 'export', labelFr: 'Exporter le rapprochement', labelAr: 'تصدير المطابقة' },

  // Workflow des anomalies SONEDE
  { code: 'anomalies.read', module: 'anomalies', action: 'read', labelFr: 'Consulter les anomalies', labelAr: 'عرض الإخلالات' },
  { code: 'anomalies.update', module: 'anomalies', action: 'update', labelFr: 'Traiter les anomalies', labelAr: 'معالجة الإخلالات' },
  { code: 'anomalies.validate', module: 'anomalies', action: 'validate', labelFr: 'Valider les anomalies', labelAr: 'المصادقة على الإخلالات' },

  // Rapports et communication
  { code: 'reports.read', module: 'reports', action: 'read', labelFr: 'Consulter les rapports', labelAr: 'عرض التقارير' },
  { code: 'reports.export', module: 'reports', action: 'export', labelFr: 'Générer et exporter les rapports', labelAr: 'إنشاء وتصدير التقارير' },
  { code: 'correspondences.read', module: 'correspondences', action: 'read', labelFr: 'Consulter les correspondances', labelAr: 'عرض المراسلات' },
  { code: 'correspondences.create', module: 'correspondences', action: 'create', labelFr: 'Créer une correspondance', labelAr: 'إنشاء مراسلة' },
  { code: 'correspondences.update', module: 'correspondences', action: 'update', labelFr: 'Modifier une correspondance', labelAr: 'تعديل مراسلة' },
  { code: 'correspondences.delete', module: 'correspondences', action: 'delete', labelFr: 'Supprimer une correspondance', labelAr: 'حذف مراسلة' },
  { code: 'correspondences.validate', module: 'correspondences', action: 'validate', labelFr: 'Envoyer et clôturer une correspondance', labelAr: 'إرسال وغلق المراسلة' },
  { code: 'correspondences.export', module: 'correspondences', action: 'export', labelFr: 'Exporter les correspondances', labelAr: 'تصدير المراسلات' },
  { code: 'files.upload', module: 'files', action: 'upload', labelFr: 'Téléverser des fichiers', labelAr: 'تحميل الملفات' },
  { code: 'files.read', module: 'files', action: 'read', labelFr: 'Consulter les fichiers', labelAr: 'عرض الملفات' },
  { code: 'files.delete', module: 'files', action: 'delete', labelFr: 'Supprimer des fichiers', labelAr: 'حذف الملفات' },
  { code: 'notifications.read', module: 'notifications', action: 'read', labelFr: 'Consulter les notifications', labelAr: 'عرض الإشعارات' },
] as const satisfies readonly PermissionDef[]

export type PermissionCode = (typeof PERMISSION_CATALOG)[number]['code']

export const ALL_PERMISSIONS: readonly string[] = PERMISSION_CATALOG.map((p) => p.code)

export const PERMISSION_BY_CODE: Record<string, PermissionDef> = Object.fromEntries(
  PERMISSION_CATALOG.map((p) => [p.code, p as PermissionDef]),
)

export function isPermissionCode(value: string): value is PermissionCode {
  return value in PERMISSION_BY_CODE
}
