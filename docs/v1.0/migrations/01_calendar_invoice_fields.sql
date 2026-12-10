-- Mizan SONEDE — Migration 01
-- Calendriers individuels et enrichissement des factures.
-- Draft non exécuté. PostgreSQL / Prisma 6.
-- Convention temporelle : intervalles [début, fin).

CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE "meter_billing_schedules" (
    "id" TEXT NOT NULL,
    "meter_id" TEXT NOT NULL,
    "start_month" INTEGER NOT NULL,
    "cycle_months" INTEGER NOT NULL DEFAULT 3,
    "effective_from" TIMESTAMP(3) NOT NULL,
    "effective_to" TIMESTAMP(3),
    "reason" TEXT,
    "created_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "meter_billing_schedules_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "meter_billing_schedules_start_month_check"
        CHECK ("start_month" BETWEEN 1 AND 12),
    CONSTRAINT "meter_billing_schedules_cycle_months_check"
        CHECK ("cycle_months" > 0),
    CONSTRAINT "meter_billing_schedules_dates_check"
        CHECK ("effective_to" IS NULL OR "effective_to" > "effective_from")
);

CREATE INDEX "meter_billing_schedules_meter_effective_idx"
ON "meter_billing_schedules" ("meter_id", "effective_from");

ALTER TABLE "meter_billing_schedules"
ADD CONSTRAINT "meter_billing_schedules_meter_id_fkey"
FOREIGN KEY ("meter_id") REFERENCES "meters"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "meter_billing_schedules"
ADD CONSTRAINT "meter_billing_schedules_created_by_id_fkey"
FOREIGN KEY ("created_by_id") REFERENCES "users"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

-- Empêche deux calendriers actifs simultanés pour un même compteur.
ALTER TABLE "meter_billing_schedules"
ADD CONSTRAINT "meter_billing_schedules_no_overlap"
EXCLUDE USING GIST (
    "meter_id" WITH =,
    tsrange("effective_from", "effective_to", '[)') WITH &&
);

CREATE TYPE "InvoiceReadingMode" AS ENUM (
    'actual_index',
    'estimated_index',
    'no_new_index'
);

ALTER TABLE "invoices"
    ADD COLUMN "period_start" DATE,
    ADD COLUMN "period_end" DATE,
    ADD COLUMN "reading_mode" "InvoiceReadingMode",
    ADD COLUMN "billed_consumption_m3" DECIMAL(12,3),
    ADD COLUMN "actual_consumption_m3" DECIMAL(12,3),
    ADD COLUMN "is_provisional" BOOLEAN;

ALTER TABLE "invoices"
ADD CONSTRAINT "invoices_period_dates_check"
CHECK ("period_start" IS NULL OR "period_end" IS NULL OR "period_end" >= "period_start");

ALTER TABLE "invoices"
ADD CONSTRAINT "invoices_billed_consumption_nonnegative_check"
CHECK ("billed_consumption_m3" IS NULL OR "billed_consumption_m3" >= 0);

ALTER TABLE "invoices"
ADD CONSTRAINT "invoices_actual_consumption_nonnegative_check"
CHECK ("actual_consumption_m3" IS NULL OR "actual_consumption_m3" >= 0);

CREATE INDEX "invoices_meter_period_range_idx"
ON "invoices" ("meter_id", "period_start", "period_end");

CREATE INDEX "invoices_reading_mode_idx"
ON "invoices" ("reading_mode");

-- Aucune reprise automatique de quantity_m3 :
-- zéro historique peut être une vraie valeur ou une valeur par défaut.
-- Les nouvelles colonnes restent NULL jusqu'à qualification des données.
