# Mizan — Modèle de données

**Version** : 1.0
**SGBD** : PostgreSQL 16
**ORM** : Prisma 6
**Conventions** : tables et colonnes en `snake_case`, identifiants UUID, horodatages UTC, suppression logique, version optimiste sur les objets sensibles.

---

## 1. Vue d'ensemble

```mermaid
erDiagram
  USERS ||--o{ USER_ROLES : possede
  ROLES ||--o{ USER_ROLES : attribue
  ROLES ||--o{ ROLE_PERMISSIONS : accorde
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : inclus
  USERS ||--o{ REFRESH_TOKENS : ouvre
  USERS ||--o{ AUDIT_LOGS : produit

  EXERCISES ||--o{ BILLING_PERIODS : contient
  EXERCISES ||--o{ TARIFFS : fixe
  METER_CATEGORIES ||--o{ PLACES : classe
  METER_CATEGORIES ||--o{ TARIFFS : tarife
  PLACES ||--o{ METERS : heberge
  METERS ||--o{ METER_STATUS_HISTORY : historise
  METERS ||--o{ METER_ASSIGNMENT_HISTORY : historise_affectation
  PLACES ||--o{ METER_ASSIGNMENT_HISTORY : ancienne_affectation
  PLACES ||--o{ METER_ASSIGNMENT_HISTORY : nouvelle_affectation
  METERS ||--o{ READINGS : releve
  BILLING_PERIODS ||--o{ READINGS : cadre
  METERS ||--o{ INVOICES : facture
  BILLING_PERIODS ||--o{ INVOICES : cadre
  INVOICES ||--o{ INVOICE_LINES : compose
  INVOICES ||--o{ INVOICE_STATUS_HISTORY : suit
  INVOICES ||--o{ SANITATION_ALERTS : declenche
  INVOICES ||--o{ PAYMENTS : encaisse
  METERS ||--o{ RECONCILIATION_FINDINGS : produit
  SANITATION_RULES ||--o{ SANITATION_ALERTS : explique

  CORRESPONDENCE_TEMPLATES ||--o{ CORRESPONDENCES : instancie
  CORRESPONDENCES ||--o{ CORRESPONDENCE_EVENTS : trace
  CORRESPONDENCES ||--o{ DOCUMENT_REGISTRY : archive
  FILES ||--o{ ATTACHMENTS : stocke
  USERS ||--o{ NOTIFICATIONS : recoit
```

---

## 2. Dictionnaire des tables

### 2.1 Identité et sécurité

| Table | Rôle | Champs clés |
|---|---|---|
| `users` | Comptes agents. | `id`, `email` unique, `password_hash`, `first_name`, `last_name`, `phone`, `locale` (`fr`/`ar`), `is_active`, `failed_login_count`, `locked_until`, `last_login_at`, `created_at`, `updated_at`, `deleted_at`. |
| `roles` | Rôles système. | `id`, `code` unique, `label_fr`, `label_ar`, `is_system`, `created_at`. |
| `permissions` | Catalogue des permissions. | `id`, `code` unique (`invoices.validate`), `module`, `action`, `label_fr`, `label_ar`. |
| `role_permissions` | Matrice rôle × permission. | `role_id`, `permission_id`, clé composite. |
| `user_roles` | Rôles d'un utilisateur. | `user_id`, `role_id`, clé composite. |
| `refresh_tokens` | Sessions durables. | `id`, `user_id`, `token_hash`, `expires_at`, `revoked_at`, `ip`, `user_agent`, `created_at`. |
| `audit_logs` | Journal d'audit. | `id` bigserial, `actor_id`, `action`, `entity_type`, `entity_id`, `before` JSONB, `after` JSONB, `ip`, `user_agent`, `created_at`. |
| `notifications` | Notifications internes (P2). | `id`, `user_id`, `type`, `title_fr`, `title_ar`, `body_fr`, `body_ar`, `link`, `read_at`, `created_at`. |

### 2.2 Référentiels

| Table | Rôle | Champs clés |
|---|---|---|
| `exercises` | Années comptables. | `id`, `year` unique, `label`, `status` (`open`/`closed`), `opened_at`, `closed_at`, `closed_by`. |
| `billing_periods` | Périodes de facturation. | `id`, `exercise_id`, `code`, `label_fr`, `label_ar`, `start_date`, `end_date`, `status`. |
| `meter_categories` | Catégories de lieux. | `id`, `code` unique, `label_fr`, `label_ar`, `sanitation_exempt`, `is_active`. |
| `places` | Lieux physiques. | `id`, `code` unique, `name_fr`, `name_ar`, `category_id`, `address_fr`, `address_ar`, `administration`, `district`, `notes`, `created_at`, `updated_at`, `deleted_at`. |
| `meters` | Compteurs. | `id`, `code` unique, `sonede_number` unique nullable, `place_id`, `status` (`active`/`stopped`/`cancelled`), `installed_at`, `cancelled_at`, `latitude`, `longitude`, `location_verified`, `notes`, `version`, `created_at`, `updated_at`, `deleted_at`. |
| `meter_status_history` | Historique des statuts. | `id`, `meter_id`, `old_status`, `new_status`, `reason`, `changed_by`, `changed_at`. |
| `meter_assignment_history` | Historique des affectations d'un compteur à un lieu. | `id`, `meter_id`, `from_place_id`, `to_place_id`, `reason`, `changed_by`, `changed_at`. |
| `tariffs` | Tarifs par catégorie et exercice. | `id`, `category_id`, `exercise_id`, `price_per_m3`, `sanitation_rate`, `fixed_fee`, `valid_from`, `valid_to`. |

### 2.3 Exploitation

| Table | Rôle | Champs clés |
|---|---|---|
| `readings` | Relevés d'index. | `id`, `meter_id`, `period_id`, `reading_date`, `previous_index`, `current_index`, `quantity`, `source` (`field`/`estimated`/`import`), `agent_id`, `notes`, `version`, `created_at`, `deleted_at`. |
| `invoices` | Factures. | `id`, `number` unique, `meter_id`, `period_id`, `invoice_date`, `due_date`, `previous_index`, `current_index`, `quantity_m3`, `water_amount`, `sanitation_amount`, `fixed_fees`, `other_fees`, `total_amount`, `status`, `paid_amount`, `payment_date`, `sonede_invoice_number`, `notes`, `version`, `created_by`, `validated_by`, `validated_at`, `created_at`, `updated_at`, `deleted_at`. |
| `invoice_lines` | Composition de la facture. | `id`, `invoice_id`, `type` (`water`/`sanitation`/`fixed`/`other`), `label_fr`, `label_ar`, `quantity`, `unit_price`, `amount`, `position`. |
| `invoice_status_history` | Cycle de vie. | `id`, `invoice_id`, `old_status`, `new_status`, `reason`, `actor_id`, `created_at`. |
| `payments` | Encaissements (P3). | `id`, `invoice_id`, `amount`, `payment_date`, `method`, `reference`, `recorded_by`, `created_at`. |
| `sanitation_rules` | Règles d'alerte. | `id`, `code` unique, `label_fr`, `label_ar`, `type` (`category_exempt`/`meter_status`/`note_contains`), `value`, `is_active`. |
| `sanitation_alerts` | Alertes. | `id`, `invoice_id`, `meter_id`, `rule_id`, `reason_fr`, `reason_ar`, `amount`, `status`, `assignee_id`, `claimed_amount`, `obtained_amount`, `refunded_amount`, `closed_at`, `notes`, `created_at`, `updated_at`. |
| `reconciliation_findings` | Écarts persistés. | `id`, `meter_id`, `period_id`, `reading_id`, `billed_quantity`, `actual_quantity`, `quantity_gap`, `unit_price`, `amount_gap`, `status`, `resolution_type`, `resolution_ref`, `validated_by`, `validated_at`, `notes`, `created_at`, `updated_at`. |

### 2.4 Documents et communication

| Table | Rôle | Champs clés |
|---|---|---|
| `correspondence_templates` | Modèles de courriers. | `id`, `code` unique, `label_fr`, `label_ar`, `subject_fr`, `subject_ar`, `body_fr`, `body_ar`, `attachment_type`, `is_active`. |
| `correspondences` | Courriers. | `id`, `reference` unique, `template_id`, `recipient_org`, `recipient_name`, `subject_fr`, `subject_ar`, `body_fr`, `body_ar`, `date`, `status`, `meter_id`, `invoice_id`, `sanitation_alert_id`, `reconciliation_finding_id`, `created_by`, `sent_at`, `response_due_date`, `closed_at`, `version`, `created_at`, `updated_at`. |
| `correspondence_events` | Suivi. | `id`, `correspondence_id`, `type` (`sent`/`reminder`/`response`/`closure`/`note`), `event_date`, `notes`, `actor_id`, `created_at`. |
| `document_registry` | Registre des documents. | `id`, `document_type`, `reference` unique, `entity_type`, `entity_id`, `locale`, `file_id`, `generated_by`, `generated_at`. |
| `document_sequences` | Numérotation annuelle. | `type`, `year`, `prefix`, `next_number`, clé composite. |
| `files` | Fichiers stockés. | `id`, `storage_key` unique, `original_name`, `mime_type`, `size`, `checksum`, `uploaded_by`, `created_at`, `deleted_at`. |
| `attachments` | Liaison fichier ↔ objet. | `id`, `file_id`, `entity_type`, `entity_id`, `label`, `created_at`. |

### 2.5 Paramètres et exploitation

| Table | Rôle | Champs clés |
|---|---|---|
| `app_settings` | Paramètres. | `key` unique, `value` JSONB, `updated_by`, `updated_at`. |
| `saved_views` | Vues sauvegardées (P2). | `id`, `user_id`, `module`, `name`, `filters` JSONB. |
| `import_jobs` | Imports (P2). | `id`, `type`, `status`, `file_id`, `report` JSONB, `created_by`, `created_at`. |
| `tasks` | Affectations (P2). | `id`, `entity_type`, `entity_id`, `title`, `assignee_id`, `due_date`, `status`, `priority`, `created_by`. |

---

## 3. Schéma Prisma de référence

> Extrait simplifié. La version finale ajoutera `@@map`/`@map` pour le `snake_case`, les index et les contraintes détaillées.

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Locale {
  fr
  ar
}

enum MeterStatus {
  active
  stopped
  cancelled
}

enum InvoiceStatus {
  draft
  to_verify
  validated
  disputed
  partially_paid
  paid
  cancelled
  credit_note
}

enum SanitationAlertStatus {
  to_review
  disputed
  refunded
  rejected
}

enum ReconciliationStatus {
  pending
  validated
  regularized
  claimed
  closed
}

enum CorrespondenceStatus {
  draft
  sent
  response_received
  closed
  cancelled
}

enum ExerciseStatus {
  open
  closed
}

enum ReadingSource {
  field
  estimated
  import
}

model User {
  id               String    @id @default(uuid())
  email            String    @unique
  passwordHash     String
  firstName        String
  lastName         String
  phone            String?
  locale           Locale    @default(fr)
  isActive         Boolean   @default(true)
  failedLoginCount Int       @default(0)
  lockedUntil      DateTime?
  lastLoginAt      DateTime?
  createdAt        DateTime  @default(now())
  updatedAt        DateTime  @updatedAt
  deletedAt        DateTime?

  roles            UserRole[]
  refreshTokens    RefreshToken[]
  auditLogs        AuditLog[]
  invoicesCreated  Invoice[]  @relation("InvoiceCreator")
  invoicesValidated Invoice[] @relation("InvoiceValidator")
  readings         Reading[]
  correspondences  Correspondence[]
}

model Role {
  id          String           @id @default(uuid())
  code        String           @unique
  labelFr     String
  labelAr     String
  isSystem    Boolean          @default(true)
  users       UserRole[]
  permissions RolePermission[]
}

model Permission {
  id          String           @id @default(uuid())
  code        String           @unique
  module      String
  action      String
  labelFr     String
  labelAr     String
  roles       RolePermission[]
}

model RolePermission {
  roleId       String
  permissionId String
  role         Role       @relation(fields: [roleId], references: [id], onDelete: Cascade)
  permission   Permission @relation(fields: [permissionId], references: [id], onDelete: Cascade)
  @@id([roleId, permissionId])
}

model UserRole {
  userId String
  roleId String
  user   User @relation(fields: [userId], references: [id], onDelete: Cascade)
  role   Role @relation(fields: [roleId], references: [id], onDelete: Cascade)
  @@id([userId, roleId])
}

model RefreshToken {
  id        String    @id @default(uuid())
  userId    String
  tokenHash String    @unique
  expiresAt DateTime
  revokedAt DateTime?
  ip        String?
  userAgent String?
  createdAt DateTime  @default(now())
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model AuditLog {
  id         BigInt   @id @default(autoincrement())
  actorId    String?
  action     String
  entityType String
  entityId   String?
  before     Json?
  after      Json?
  ip         String?
  userAgent  String?
  createdAt  DateTime @default(now())
  actor      User?    @relation(fields: [actorId], references: [id])
  @@index([entityType, entityId])
  @@index([createdAt])
}

model Exercise {
  id        String         @id @default(uuid())
  year      Int            @unique
  label     String
  status    ExerciseStatus @default(open)
  openedAt  DateTime       @default(now())
  closedAt  DateTime?
  closedBy  String?
  periods   BillingPeriod[]
  tariffs   Tariff[]
}

model BillingPeriod {
  id         String   @id @default(uuid())
  exerciseId String
  code       String
  labelFr    String
  labelAr    String
  startDate  DateTime
  endDate    DateTime
  status     String   @default("open")
  exercise   Exercise @relation(fields: [exerciseId], references: [id])
  readings   Reading[]
  invoices   Invoice[]
  @@unique([exerciseId, code])
}

model MeterCategory {
  id               String  @id @default(uuid())
  code             String  @unique
  labelFr          String
  labelAr          String
  sanitationExempt Boolean @default(false)
  isActive         Boolean @default(true)
  places           Place[]
  tariffs          Tariff[]
}

model Place {
  id             String        @id @default(uuid())
  code           String        @unique
  nameFr         String
  nameAr         String?
  categoryId     String
  addressFr      String?
  addressAr      String?
  administration String?
  district       String?
  notes          String?
  createdAt      DateTime      @default(now())
  updatedAt      DateTime      @updatedAt
  deletedAt      DateTime?
  category       MeterCategory @relation(fields: [categoryId], references: [id])
  meters         Meter[]
  meterAssignmentsFrom MeterAssignmentHistory[] @relation("MeterAssignmentFrom")
  meterAssignmentsTo   MeterAssignmentHistory[] @relation("MeterAssignmentTo")
}

model Meter {
  id              String      @id @default(uuid())
  code            String      @unique
  sonedeNumber    String?     @unique
  placeId         String
  status          MeterStatus @default(active)
  installedAt     DateTime?
  cancelledAt     DateTime?
  latitude        Decimal?    @db.Decimal(10, 7)
  longitude       Decimal?    @db.Decimal(10, 7)
  locationVerified Boolean    @default(false)
  notes           String?
  version         Int         @default(1)
  createdAt       DateTime    @default(now())
  updatedAt       DateTime    @updatedAt
  deletedAt       DateTime?
  place           Place       @relation(fields: [placeId], references: [id])
  statusHistory   MeterStatusHistory[]
  assignmentHistory MeterAssignmentHistory[]
  readings        Reading[]
  invoices        Invoice[]
  findings        ReconciliationFinding[]
}

model MeterStatusHistory {
  id         String      @id @default(uuid())
  meterId    String
  oldStatus  MeterStatus?
  newStatus  MeterStatus
  reason     String?
  changedBy  String?
  changedAt  DateTime    @default(now())
  meter      Meter       @relation(fields: [meterId], references: [id], onDelete: Cascade)
}

model MeterAssignmentHistory {
  id          String   @id @default(uuid())
  meterId     String
  fromPlaceId String?
  toPlaceId   String
  reason      String
  changedBy   String?
  changedAt   DateTime @default(now())
  meter       Meter    @relation(fields: [meterId], references: [id], onDelete: Cascade)
  fromPlace   Place?   @relation("MeterAssignmentFrom", fields: [fromPlaceId], references: [id])
  toPlace     Place    @relation("MeterAssignmentTo", fields: [toPlaceId], references: [id])
  @@index([meterId, changedAt])
}

model Tariff {
  id             String        @id @default(uuid())
  categoryId     String
  exerciseId     String
  pricePerM3     Decimal       @db.Decimal(12, 3)
  sanitationRate Decimal       @db.Decimal(6, 4)
  fixedFee       Decimal       @db.Decimal(12, 3) @default(0)
  validFrom      DateTime
  validTo        DateTime?
  category       MeterCategory @relation(fields: [categoryId], references: [id])
  exercise       Exercise      @relation(fields: [exerciseId], references: [id])
  @@unique([categoryId, exerciseId, validFrom])
}

model Reading {
  id            String        @id @default(uuid())
  meterId       String
  periodId      String?
  readingDate   DateTime
  previousIndex Decimal?      @db.Decimal(12, 3)
  currentIndex  Decimal?      @db.Decimal(12, 3)
  quantity      Decimal?      @db.Decimal(12, 3)
  source        ReadingSource @default(field)
  agentId       String?
  notes         String?
  version       Int           @default(1)
  createdAt     DateTime      @default(now())
  deletedAt     DateTime?
  meter         Meter         @relation(fields: [meterId], references: [id])
  period        BillingPeriod? @relation(fields: [periodId], references: [id])
  agent         User?         @relation(fields: [agentId], references: [id])
}

model Invoice {
  id                 String        @id @default(uuid())
  number             String        @unique
  meterId            String
  periodId           String?
  invoiceDate        DateTime
  dueDate            DateTime?
  previousIndex      Decimal?      @db.Decimal(12, 3)
  currentIndex       Decimal?      @db.Decimal(12, 3)
  quantityM3         Decimal       @db.Decimal(12, 3) @default(0)
  waterAmount        Decimal       @db.Decimal(12, 3) @default(0)
  sanitationAmount   Decimal       @db.Decimal(12, 3) @default(0)
  fixedFees          Decimal       @db.Decimal(12, 3) @default(0)
  otherFees          Decimal       @db.Decimal(12, 3) @default(0)
  totalAmount        Decimal       @db.Decimal(12, 3) @default(0)
  status             InvoiceStatus @default(to_verify)
  paidAmount         Decimal       @db.Decimal(12, 3) @default(0)
  paymentDate        DateTime?
  sonedeInvoiceNumber String?
  notes              String?
  version            Int           @default(1)
  createdById        String
  validatedById      String?
  validatedAt        DateTime?
  createdAt          DateTime      @default(now())
  updatedAt          DateTime      @updatedAt
  deletedAt          DateTime?
  meter              Meter         @relation(fields: [meterId], references: [id])
  period             BillingPeriod? @relation(fields: [periodId], references: [id])
  createdBy          User          @relation("InvoiceCreator", fields: [createdById], references: [id])
  validatedBy        User?         @relation("InvoiceValidator", fields: [validatedById], references: [id])
  lines              InvoiceLine[]
  statusHistory      InvoiceStatusHistory[]
  alerts             SanitationAlert[]
  payments           Payment[]
  @@index([meterId, invoiceDate])
  @@index([status])
  @@index([dueDate])
}

model InvoiceLine {
  id        String  @id @default(uuid())
  invoiceId String
  type      String
  labelFr   String
  labelAr   String?
  quantity  Decimal @db.Decimal(12, 3) @default(0)
  unitPrice Decimal @db.Decimal(12, 3) @default(0)
  amount    Decimal @db.Decimal(12, 3) @default(0)
  position  Int     @default(0)
  invoice   Invoice @relation(fields: [invoiceId], references: [id], onDelete: Cascade)
}

model InvoiceStatusHistory {
  id        String        @id @default(uuid())
  invoiceId String
  oldStatus InvoiceStatus?
  newStatus InvoiceStatus
  reason    String?
  actorId   String?
  createdAt DateTime      @default(now())
  invoice   Invoice       @relation(fields: [invoiceId], references: [id], onDelete: Cascade)
}

model Payment {
  id          String   @id @default(uuid())
  invoiceId   String
  amount      Decimal  @db.Decimal(12, 3)
  paymentDate DateTime
  method      String
  reference   String?
  recordedBy  String?
  createdAt   DateTime @default(now())
  invoice     Invoice  @relation(fields: [invoiceId], references: [id], onDelete: Cascade)
}

model SanitationRule {
  id        String            @id @default(uuid())
  code      String            @unique
  labelFr   String
  labelAr   String
  type      String
  value     String
  isActive  Boolean           @default(true)
  alerts    SanitationAlert[]
}

model SanitationAlert {
  id              String                @id @default(uuid())
  invoiceId       String
  meterId         String
  ruleId          String?
  reasonFr        String
  reasonAr        String?
  amount          Decimal               @db.Decimal(12, 3)
  status          SanitationAlertStatus @default(to_review)
  assigneeId      String?
  claimedAmount   Decimal?              @db.Decimal(12, 3)
  obtainedAmount  Decimal?              @db.Decimal(12, 3)
  refundedAmount  Decimal?              @db.Decimal(12, 3)
  closedAt        DateTime?
  notes           String?
  createdAt       DateTime              @default(now())
  updatedAt       DateTime              @updatedAt
  invoice         Invoice               @relation(fields: [invoiceId], references: [id])
  rule            SanitationRule?       @relation(fields: [ruleId], references: [id])
}

model ReconciliationFinding {
  id              String               @id @default(uuid())
  meterId         String
  periodId        String?
  readingId       String?
  billedQuantity  Decimal              @db.Decimal(12, 3)
  actualQuantity  Decimal              @db.Decimal(12, 3)
  quantityGap     Decimal              @db.Decimal(12, 3)
  unitPrice       Decimal              @db.Decimal(12, 3)
  amountGap       Decimal              @db.Decimal(12, 3)
  status          ReconciliationStatus @default(pending)
  resolutionType  String?
  resolutionRef   String?
  validatedById   String?
  validatedAt     DateTime?
  notes           String?
  createdAt       DateTime             @default(now())
  updatedAt       DateTime             @updatedAt
  meter           Meter                @relation(fields: [meterId], references: [id])
}

model CorrespondenceTemplate {
  id             String           @id @default(uuid())
  code           String           @unique
  labelFr        String
  labelAr        String
  subjectFr      String
  subjectAr      String
  bodyFr         String
  bodyAr         String
  attachmentType String?
  isActive       Boolean          @default(true)
  correspondences Correspondence[]
}

model Correspondence {
  id                     String               @id @default(uuid())
  reference              String               @unique
  templateId             String?
  recipientOrg           String
  recipientName          String?
  subjectFr              String
  subjectAr              String?
  bodyFr                 String
  bodyAr                 String?
  date                   DateTime
  status                 CorrespondenceStatus @default(draft)
  meterId                String?
  invoiceId              String?
  sanitationAlertId      String?
  reconciliationFindingId String?
  createdById            String
  sentAt                 DateTime?
  responseDueDate        DateTime?
  closedAt               DateTime?
  version                Int                  @default(1)
  createdAt              DateTime             @default(now())
  updatedAt              DateTime             @updatedAt
  template               CorrespondenceTemplate? @relation(fields: [templateId], references: [id])
  createdBy              User                 @relation(fields: [createdById], references: [id])
  events                 CorrespondenceEvent[]
}

model CorrespondenceEvent {
  id               String         @id @default(uuid())
  correspondenceId String
  type             String
  eventDate        DateTime
  notes            String?
  actorId          String?
  createdAt        DateTime       @default(now())
  correspondence   Correspondence @relation(fields: [correspondenceId], references: [id], onDelete: Cascade)
}

model DocumentRegistry {
  id           String   @id @default(uuid())
  documentType String
  reference    String   @unique
  entityType   String
  entityId     String
  locale       Locale
  fileId       String?
  generatedBy  String?
  generatedAt  DateTime @default(now())
}

model DocumentSequence {
  type       String
  year       Int
  prefix     String
  nextNumber Int      @default(1)
  @@id([type, year])
}

model File {
  id           String       @id @default(uuid())
  storageKey   String       @unique
  originalName String
  mimeType     String
  size         Int
  checksum     String?
  uploadedBy   String?
  createdAt    DateTime     @default(now())
  deletedAt    DateTime?
  attachments  Attachment[]
}

model Attachment {
  id         String   @id @default(uuid())
  fileId     String
  entityType String
  entityId   String
  label      String?
  createdAt  DateTime @default(now())
  file       File     @relation(fields: [fileId], references: [id], onDelete: Cascade)
  @@index([entityType, entityId])
}

model AppSetting {
  key       String   @id
  value     Json
  updatedBy String?
  updatedAt DateTime @updatedAt
}
```

---

## 4. Contraintes et index principaux

| Table | Contrainte / index | Raison |
|---|---|---|
| `users` | `email` unique, `is_active` | Connexion, désactivation. |
| `meters` | `code` unique, `sonede_number` unique, `(place_id)` | Unicité et rattachement. |
| `places` | `code` unique, `(category_id)` | Référentiel. |
| `invoices` | `number` unique, `(meter_id, invoice_date)`, `(status)`, `(due_date)` | Recherche, recouvrement. |
| `readings` | `(meter_id, reading_date)` | Calcul des cycles. |
| `sanitation_alerts` | `(status)`, `(invoice_id)` | Traitement. |
| `reconciliation_findings` | `(meter_id, period_id)`, `(status)` | Suivi. |
| `correspondences` | `reference` unique, `(status)`, `(date)` | Registre. |
| `audit_logs` | `(entity_type, entity_id)`, `(created_at)` | Consultation. |
| `document_sequences` | clé `(type, year)` | Numérotation atomique. |

**Règles d'intégrité**

- `total_amount = water_amount + sanitation_amount + fixed_fees + other_fees` (contrôle applicatif + contrainte de vérification si possible).
- `quantity_m3 >= 0`, montants `>= 0`.
- `due_date >= invoice_date`.
- `current_index >= previous_index` pour un relevé réel ; sinon anomalie.
- Un compte désactivé ne peut plus se connecter.
- Un rôle système ne peut pas être supprimé.
- Un exercice clos interdit toute nouvelle facture ou modification.

---

## 5. Audit, suppression et concurrence

### 5.1 Audit

- `audit_logs` contient `before` et `after` en JSONB pour les entités sensibles.
- Actions journalisées : connexion, échec de connexion, création/modification/validation/suppression, export, changement de permission, restauration, clôture d'exercice.
- Le journal est en lecture seule ; seule la purge selon rétention est autorisée.

### 5.2 Suppression logique

- Colonne `deleted_at` sur `users`, `places`, `meters`, `readings`, `invoices`, `files`.
- Les requêtes excluent par défaut `deleted_at IS NOT NULL`.
- Corbeille accessible aux administrateurs ; restauration et purge tracées.
- Purge automatique après 90 jours (paramétrable).

### 5.3 Concurrence

- Colonne `version` sur `meters`, `readings`, `invoices`, `correspondences`.
- Mise à jour avec `WHERE id = ? AND version = ?`; incrément à chaque écriture.
- Conflit → `409 VERSION_CONFLICT`.
- Verrouillage applicatif pendant la validation d'une facture.

---

## 6. Numérotation

| Type | Format | Exemple |
|---|---|---|
| Facture | `FAC-{YYYY}-{0000}` | `FAC-2026-0042` |
| Courrier | `CORR-{YYYY}-{0000}` | `CORR-2026-0017` |
| Document | `DOC-{YYYY}-{0000}` | `DOC-2026-0009` |
| Relevé | `REL-{YYYY}-{0000}` | `REL-2026-0103` |

- La séquence est incrémentée dans une transaction avec verrou de ligne.
- Le préfixe et le format sont paramétrables.
- Aucun numéro n'est réutilisé, même après annulation.

---

## 7. Migrations et seed

### 7.1 Migrations

```bash
pnpm --filter api prisma migrate dev --name init
pnpm --filter api prisma migrate deploy
```

- Une migration par évolution de schéma.
- Aucune modification manuelle en production.
- Sauvegarde avant migration en production.

### 7.2 Seed

Le seed crée :

1. Les six rôles et la matrice de permissions.
2. Un compte administrateur initial (mot de passe fourni par variable d'environnement, changement forcé à la première connexion).
3. Les catégories de lieux et les règles d'assainissement de base.
4. Un exercice courant et des périodes types.
5. Les modèles de courriers bilingues.
6. Optionnellement, un jeu de démonstration (36 compteurs, 186 factures) pour la recette.

### 7.3 Reprise du MVP

- Export des données du MVP au format CSV/JSON.
- Mapping vers les tables cibles.
- Dry-run avec rapport d'erreurs.
- Import dans un exercice de reprise dédié.
- Contrôle des totaux avant bascule.

---

## 8. Rétention des données

| Donnée | Durée proposée | Remarque |
|---|---|---|
| Factures | 10 ans | À valider avec la direction. |
| Relevés | 10 ans | Liés aux factures. |
| Courriers et documents | 10 ans | Registre officiel. |
| Journal d'audit | 5 ans | Consultable, purge contrôlée. |
| Corbeille | 90 jours | Purge automatique. |
| Sessions/refresh tokens | 7 jours | Révocation à la déconnexion. |
| Fichiers temporaires | 7 jours | Nettoyage automatique. |

---

## 4. Extension du modèle — SONEDE v1.0 (cible approuvée)

> Cette section décrit le modèle logique cible. Elle ne prétend pas refléter le schéma Prisma ou les migrations actuellement déployés. Avant toute migration, auditer les usages de `BillingPeriod`, `Invoice.periodId`, `Reading.periodId`, les services, filtres, rapports, seeds et tests. Ne pas supprimer les exercices comptables.

### 4.1 Calendriers individuels

| Table cible | Champs clés | Règles |
|---|---|---|
| `meter_billing_schedules` | `id`, `meter_id`, `start_month`, `cycle_months`, `effective_from`, `effective_to`, `created_by`, `created_at` | Historique des calendriers par compteur ; un seul calendrier actif pour une date donnée. `cycle_months` vaut 3 par défaut. |

Le mois de départ et la durée du cycle permettent de générer les périodes attendues. Le délai d'alerte après échéance est configurable dans les paramètres de l'application (30 jours par défaut).

### 4.2 Factures et lectures

Compléter logiquement `invoices` avec :

| Champ cible | Type logique | Règle |
|---|---|---|
| `period_start_date`, `period_end_date` | date | Période réellement couverte, stockée sur la facture. |
| `reading_type` | enum | `real`, `estimated`, `no_new_index`. |
| `billed_consumption_m3` | decimal nullable | Quantité annoncée par la SONEDE ; NULL si absente. |
| `actual_consumption_m3` | decimal nullable | Quantité réelle calculée ultérieurement ; ne remplace jamais la quantité SONEDE. |
| `is_provisional` | boolean | Signale une facture provisoire/incomplète. |

Conserver les index présents sur les factures et le registre `readings`. La quantité inconnue doit rester NULL : ne pas convertir automatiquement les anciennes valeurs zéro en NULL sans analyse des données et règle de migration. La période portée par la facture ne dépend pas de l'exercice comptable. Le lien actuel `Invoice.periodId` ne doit être retiré qu'après audit des dépendances ; `BillingPeriod` peut être conservé pour compatibilité historique ou fonctions comptables tant que nécessaire.

### 4.3 Grilles tarifaires et paliers

| Table cible | Champs clés | Règles |
|---|---|---|
| `tariff_grids` | `id`, `name`, `meter_category_id` nullable, `meter_id` nullable, `valid_from`, `valid_to`, `created_at` | Une grille de catégorie ou une grille individuelle ; une grille individuelle prévaut. |
| `tariff_bands` | `id`, `tariff_grid_id`, `max_consumption_m3` nullable, `price_per_m3`, `position` | Paliers ordonnés ; dernier seuil éventuellement sans maximum. |

Contraintes à prévoir : une seule portée (catégorie ou compteur) par grille ; pas de chevauchement de validité pour une même portée ; seuils croissants et uniques dans une grille ; prix non négatif. La formule est non marginale : sélectionner le palier correspondant à la consommation de la facture, puis multiplier **toute** la quantité par le prix de ce palier. Le calcul est par facture.

### 4.4 Statut d'assainissement

| Table cible | Champs clés | Règles |
|---|---|---|
| `meter_sanitation_status_history` | `id`, `meter_id`, `status` (`applicable`/`exempt`/`to_verify`), `effective_from`, `effective_to`, `reason`, `changed_by`, `created_at` | Historique daté ; statut applicable évalué sur la période de facture. |

Un changement de statut à l'intérieur d'une période de facture produit une anomalie de contrôle manuel, sans proratisation.

### 4.5 Rapprochements et anomalies

| Table cible | Champs clés | Règles |
|---|---|---|
| `reconciliation_runs` | `id`, `meter_id`, `previous_real_reading_id`, `closing_real_reading_id`, `actual_consumption_m3`, `billed_water_amount`, `theoretical_water_amount`, `amount_gap`, `status`, `created_at` | Une séquence entre deux lectures réelles ; factures intermédiaires et facture de clôture incluses. |
| `reconciliation_run_invoices` | `run_id`, `invoice_id`, `billed_consumption_m3`, `allocated_actual_consumption_m3`, `water_amount` | Détail des factures et de la règle d'affectation hybride. |
| `anomalies` | `id`, `code`, `meter_id`, `invoice_id` nullable, `reconciliation_run_id` nullable, `severity`, `status`, `description`, `assigned_to`, `created_at`, `updated_at` | Dossier d'anomalie métier, sans présumer que l'écart est une erreur confirmée. |
| `anomaly_events` | `id`, `anomaly_id`, `event_type`, `from_status`, `to_status`, `comment`, `actor_id`, `created_at` | Historique immuable des actions et décisions. |

Le rapprochement compare exclusivement les montants d'eau ; assainissement, taxes/redevances, frais fixes et autres prestations sont exclus.

### 4.6 Index et contraintes recommandés

- Index calendrier : `(meter_id, effective_from, effective_to)`.
- Index factures : `(meter_id, period_start_date, period_end_date)` et `(reading_type, is_provisional)`.
- Index tarifs : portée + dates de validité ; index des paliers par `(tariff_grid_id, position)`.
- Index anomalies : `(status, created_at)`, `(meter_id, created_at)`.
- Contrôler l'absence de chevauchement des périodes de calendrier et de validité tarifaire par portée.
- Les montants et quantités utilisent des décimaux exacts ; aucun calcul financier en flottants binaires.

### 4.7 Migration et compatibilité

La présente cible n'autorise pas une suppression immédiate de `billing_periods` ou de `invoices.period_id`. Étapes obligatoires avant implémentation : cartographier les références dans le code, identifier les rapports et API consommateurs, définir le mapping des données historiques, prévoir une migration réversible et tester les totaux avant/après. Les exercices restent indépendants des périodes de consommation.

