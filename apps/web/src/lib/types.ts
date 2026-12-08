export interface Kpis {
  meters: { total: number; active: number; stopped: number; cancelled: number }
  invoices: {
    count: number
    totalAmount: number
    paidAmount: number
    outstanding: number
    pendingValidation: number
    recoveryRate: number
  }
  sanitation: {
    alerts: number
    toReview: number
    disputed: number
    refunded: number
    amount: number
    savings?: number
  }
  reconciliation: { openFindings: number }
  quantityM3: number
  sanitationAmount: number
  comparison?: {
    year: number
    previousYear: number
    currentTotal: number
    previousTotal: number
    deltaAmount: number
    deltaPercent: number | null
  }
}

export interface SeriesPoint {
  month: string
  total: number
  count: number
}

export interface PlaceRef {
  id?: string
  code: string
  nameFr: string
  nameAr: string | null
  district?: string | null
}

export interface CategoryRow {
  id: string
  code: string
  labelFr: string
  labelAr: string
}

export interface MeterRow {
  id: string
  code: string
  sonedeNumber: string | null
  status: 'active' | 'stopped' | 'cancelled'
  installedAt: string | null
  cancelledAt?: string | null
  latitude: string | null
  longitude: string | null
  notes?: string | null
  version: number
  place: PlaceRef & { category: CategoryRow }
}

export interface PlaceRow extends PlaceRef {
  id: string
  category: CategoryRow
  district: string | null
  administration?: string | null
  notes?: string | null
  addressFr?: string | null
  addressAr?: string | null
  _count: { meters: number }
}

export interface InvoiceRow {
  id: string
  number: string
  invoiceDate: string
  dueDate: string | null
  quantityM3: string
  totalAmount: string
  paidAmount: string
  status: string
  meter: { code: string; place: PlaceRef }
  createdBy?: { firstName: string; lastName: string }
  validatedBy?: { firstName: string; lastName: string } | null
}

export interface UserRow {
  id: string
  email: string
  firstName: string
  lastName: string
  phone: string | null
  locale: string
  isActive: boolean
  mustChangePassword: boolean
  failedLoginCount: number
  lockedUntil: string | null
  lastLoginAt: string | null
  createdAt: string
  roles: { code: string; labelFr: string; labelAr: string }[]
}

export interface UserProfile {
  id: string
  email: string
  firstName: string
  lastName: string
  phone: string | null
  locale: 'fr' | 'ar'
  mustChangePassword: boolean
  roles: string[]
  permissions: string[]
}

export interface RoleRow {
  code: string
  labelFr: string
  labelAr: string
  isSystem: boolean
  userCount: number
  permissions: string[]
}

export interface PermissionGroup {
  module: string
  permissions: { code: string; action: string; labelFr: string; labelAr: string }[]
}

export interface Paginated<T> {
  data: T[]
  meta: { page: number; pageSize: number; total: number; totalPages: number }
}

export interface CorrespondenceTemplateRow {
  id: string
  code: string
  labelFr: string
  labelAr: string | null
  subjectFr: string
  subjectAr: string | null
  bodyFr: string
  bodyAr: string | null
  attachmentType: string | null
  isActive: boolean
}

export interface AuditRow {
  id: number
  action: string
  entityType: string
  entityId: string | null
  before: unknown
  after: unknown
  ip: string | null
  userAgent: string | null
  requestId: string | null
  createdAt: string
  actor: { id: string; firstName: string; lastName: string; email: string } | null
}
