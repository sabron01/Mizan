export type Locale = 'fr' | 'ar'
export const LOCALES: readonly Locale[] = ['fr', 'ar']
export const DEFAULT_LOCALE: Locale = 'fr'

export type MeterStatus = 'active' | 'stopped' | 'cancelled'
export type InvoiceStatus =
  | 'draft'
  | 'to_verify'
  | 'validated'
  | 'disputed'
  | 'partially_paid'
  | 'paid'
  | 'cancelled'
  | 'credit_note'
export type SanitationAlertStatus = 'to_review' | 'disputed' | 'refunded' | 'rejected'
export type ReconciliationStatus = 'pending' | 'validated' | 'regularized' | 'claimed' | 'closed'
export type CorrespondenceStatus = 'draft' | 'sent' | 'response_received' | 'closed' | 'cancelled'
export type ExerciseStatus = 'open' | 'closed'
export type ReadingSource = 'field' | 'estimated' | 'import'

export interface BilingualLabel {
  fr: string
  ar: string
}

export const METER_STATUS_LABELS: Record<MeterStatus, BilingualLabel> = {
  active: { fr: 'Actif', ar: 'نشط' },
  stopped: { fr: 'Arrêté', ar: 'متوقف' },
  cancelled: { fr: 'Annulé', ar: 'ملغى' },
}

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, BilingualLabel> = {
  draft: { fr: 'Brouillon', ar: 'مسودة' },
  to_verify: { fr: 'À vérifier', ar: 'في انتظار التحقق' },
  validated: { fr: 'Validée', ar: 'مصادق عليها' },
  disputed: { fr: 'Contestée', ar: 'مطعون فيها' },
  partially_paid: { fr: 'Partiellement payée', ar: 'مدفوعة جزئيا' },
  paid: { fr: 'Payée', ar: 'مدفوعة' },
  cancelled: { fr: 'Annulée', ar: 'ملغاة' },
  credit_note: { fr: 'Avoir', ar: 'إشعار دائن' },
}

export const SANITATION_STATUS_LABELS: Record<SanitationAlertStatus, BilingualLabel> = {
  to_review: { fr: 'À examiner', ar: 'قيد الدراسة' },
  disputed: { fr: 'Contestée', ar: 'مطعون فيها' },
  refunded: { fr: 'Remboursée', ar: 'مسترجعة' },
  rejected: { fr: 'Rejetée', ar: 'مرفوضة' },
}

export const RECONCILIATION_STATUS_LABELS: Record<ReconciliationStatus, BilingualLabel> = {
  pending: { fr: 'En attente', ar: 'في الانتظار' },
  validated: { fr: 'Validé', ar: 'مصادق عليه' },
  regularized: { fr: 'Régularisé', ar: 'تمت التسوية' },
  claimed: { fr: 'Réclamé', ar: 'تمت المطالبة' },
  closed: { fr: 'Clôturé', ar: 'مغلق' },
}

export const CORRESPONDENCE_STATUS_LABELS: Record<CorrespondenceStatus, BilingualLabel> = {
  draft: { fr: 'Brouillon', ar: 'مسودة' },
  sent: { fr: 'Envoyé', ar: 'مرسل' },
  response_received: { fr: 'Réponse reçue', ar: 'تم استلام الرد' },
  closed: { fr: 'Clôturé', ar: 'مغلق' },
  cancelled: { fr: 'Annulé', ar: 'ملغى' },
}

export const EXERCISE_STATUS_LABELS: Record<ExerciseStatus, BilingualLabel> = {
  open: { fr: 'Ouvert', ar: 'مفتوح' },
  closed: { fr: 'Clôturé', ar: 'مغلق' },
}

export const READING_SOURCE_LABELS: Record<ReadingSource, BilingualLabel> = {
  field: { fr: 'Relevé terrain', ar: 'قراءة ميدانية' },
  estimated: { fr: 'Estimation', ar: 'تقدير' },
  import: { fr: 'Import', ar: 'استيراد' },
}
