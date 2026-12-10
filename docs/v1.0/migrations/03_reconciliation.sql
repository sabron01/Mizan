-- Mizan SONEDE — Migration 03
-- Rapprochement entre deux relevés réels et détail des factures incluses.
-- Draft non exécuté.

CREATE TABLE "reconciliation_runs" (
    "id" TEXT NOT NULL,
    "meter_id" TEXT NOT NULL,
    "start_reading_id" TEXT NOT NULL,
    "end_reading_id" TEXT NOT NULL,
    "start_index" DECIMAL(12,3) NOT NULL,
    "end_index" DECIMAL(12,3) NOT NULL,
    "actual_consumption_m3" DECIMAL(12,3) NOT NULL,
    "billed_water_amount" DECIMAL(12,3) NOT NULL,
    "theoretical_water_amount" DECIMAL(12,3),
    "difference_amount" DECIMAL(12,3),
    "status" TEXT NOT NULL DEFAULT 'calculated',
    "requires_manual_review" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "reconciliation_runs_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "reconciliation_runs_indexes_check"
        CHECK ("end_index" >= "start_index"),
    CONSTRAINT "reconciliation_runs_consumption_check"
        CHECK ("actual_consumption_m3" >= 0),
    CONSTRAINT "reconciliation_runs_start_end_key"
        UNIQUE ("meter_id", "start_reading_id", "end_reading_id")
);

ALTER TABLE "reconciliation_runs"
ADD CONSTRAINT "reconciliation_runs_meter_id_fkey"
FOREIGN KEY ("meter_id") REFERENCES "meters"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "reconciliation_runs"
ADD CONSTRAINT "reconciliation_runs_start_reading_id_fkey"
FOREIGN KEY ("start_reading_id") REFERENCES "readings"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "reconciliation_runs"
ADD CONSTRAINT "reconciliation_runs_end_reading_id_fkey"
FOREIGN KEY ("end_reading_id") REFERENCES "readings"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "reconciliation_runs_meter_created_idx"
ON "reconciliation_runs" ("meter_id", "created_at");

CREATE TABLE "reconciliation_run_invoices" (
    "id" TEXT NOT NULL,
    "reconciliation_run_id" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "billed_consumption_m3" DECIMAL(12,3),
    "allocated_actual_consumption_m3" DECIMAL(12,3),
    "billed_water_amount" DECIMAL(12,3) NOT NULL,
    "theoretical_water_amount" DECIMAL(12,3),
    "tariff_snapshot_id" TEXT,
    "requires_manual_review" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "reconciliation_run_invoices_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "reconciliation_run_invoices_run_invoice_key"
        UNIQUE ("reconciliation_run_id", "invoice_id"),
    CONSTRAINT "reconciliation_run_invoices_billed_quantity_check"
        CHECK ("billed_consumption_m3" IS NULL OR "billed_consumption_m3" >= 0),
    CONSTRAINT "reconciliation_run_invoices_allocated_quantity_check"
        CHECK ("allocated_actual_consumption_m3" IS NULL OR "allocated_actual_consumption_m3" >= 0)
);

ALTER TABLE "reconciliation_run_invoices"
ADD CONSTRAINT "reconciliation_run_invoices_run_id_fkey"
FOREIGN KEY ("reconciliation_run_id") REFERENCES "reconciliation_runs"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "reconciliation_run_invoices"
ADD CONSTRAINT "reconciliation_run_invoices_invoice_id_fkey"
FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "reconciliation_run_invoices"
ADD CONSTRAINT "reconciliation_run_invoices_snapshot_id_fkey"
FOREIGN KEY ("tariff_snapshot_id") REFERENCES "invoice_tariff_snapshots"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "reconciliation_run_invoices_invoice_idx"
ON "reconciliation_run_invoices" ("invoice_id");

-- Les champs Invoice.actual_consumption_m3 et
-- ReconciliationRunInvoice.allocated_actual_consumption_m3 seront renseignés
-- par le service métier dans une transaction applicative.
-- Aucun rapprochement historique n'est créé automatiquement ici.
