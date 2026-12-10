-- CreateEnum
CREATE TYPE "InvoiceReadingMode" AS ENUM ('actual_index', 'estimated_index', 'no_new_index');

-- CreateEnum
CREATE TYPE "SanitationStatus" AS ENUM ('applicable', 'exempt', 'to_verify');

-- CreateEnum
CREATE TYPE "AnomalyStatus" AS ENUM ('new', 'in_progress', 'pending_validation', 'closed', 'rejected');

-- AlterTable
ALTER TABLE "invoices" ADD COLUMN     "actual_consumption_m3" DECIMAL(12,3),
ADD COLUMN     "billed_consumption_m3" DECIMAL(12,3),
ADD COLUMN     "is_provisional" BOOLEAN,
ADD COLUMN     "period_end" DATE,
ADD COLUMN     "period_start" DATE,
ADD COLUMN     "reading_mode" "InvoiceReadingMode";

-- CreateTable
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

    CONSTRAINT "meter_billing_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tariff_grids" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category_id" TEXT,
    "meter_id" TEXT,
    "legacy_tariff_id" TEXT,
    "valid_from" TIMESTAMP(3) NOT NULL,
    "valid_to" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tariff_grids_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tariff_bands" (
    "id" TEXT NOT NULL,
    "tariff_grid_id" TEXT NOT NULL,
    "max_consumption_m3" DECIMAL(12,3),
    "price_per_m3" DECIMAL(12,3) NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "tariff_bands_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoice_tariff_snapshots" (
    "id" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "tariff_grid_id" TEXT NOT NULL,
    "tariff_band_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "quantity_m3" DECIMAL(12,3) NOT NULL,
    "price_per_m3" DECIMAL(12,3) NOT NULL,
    "theoretical_water_amount" DECIMAL(12,3) NOT NULL,
    "calculated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invoice_tariff_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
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

    CONSTRAINT "reconciliation_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reconciliation_run_invoices" (
    "id" TEXT NOT NULL,
    "reconciliation_run_id" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "meter_id" TEXT NOT NULL,
    "billed_consumption_m3" DECIMAL(12,3),
    "allocated_actual_consumption_m3" DECIMAL(12,3),
    "billed_water_amount" DECIMAL(12,3) NOT NULL,
    "theoretical_water_amount" DECIMAL(12,3),
    "tariff_snapshot_id" TEXT,
    "requires_manual_review" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "reconciliation_run_invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meter_sanitation_status_history" (
    "id" TEXT NOT NULL,
    "meter_id" TEXT NOT NULL,
    "status" "SanitationStatus" NOT NULL,
    "effective_from" TIMESTAMP(3) NOT NULL,
    "effective_to" TIMESTAMP(3),
    "reason" TEXT,
    "created_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "meter_sanitation_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "anomalies" (
    "id" TEXT NOT NULL,
    "meter_id" TEXT NOT NULL,
    "invoice_id" TEXT,
    "reconciliation_run_id" TEXT,
    "type" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "AnomalyStatus" NOT NULL DEFAULT 'new',
    "assigned_to_id" TEXT,
    "created_by_id" TEXT,
    "closed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "anomalies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "anomaly_events" (
    "id" TEXT NOT NULL,
    "anomaly_id" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "old_status" "AnomalyStatus",
    "new_status" "AnomalyStatus",
    "comment" TEXT,
    "actor_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "anomaly_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "billing_alerts" (
    "id" TEXT NOT NULL,
    "meter_id" TEXT NOT NULL,
    "schedule_id" TEXT NOT NULL,
    "expected_period_start" DATE NOT NULL,
    "expected_period_end" DATE NOT NULL,
    "alert_date" DATE NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'open',
    "resolved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "billing_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "meter_billing_schedules_meter_id_effective_from_idx" ON "meter_billing_schedules"("meter_id", "effective_from");

-- CreateIndex
CREATE UNIQUE INDEX "tariff_grids_legacy_tariff_id_key" ON "tariff_grids"("legacy_tariff_id");

-- CreateIndex
CREATE INDEX "tariff_grids_category_id_valid_from_idx" ON "tariff_grids"("category_id", "valid_from");

-- CreateIndex
CREATE INDEX "tariff_grids_meter_id_valid_from_idx" ON "tariff_grids"("meter_id", "valid_from");

-- CreateIndex
CREATE UNIQUE INDEX "tariff_bands_tariff_grid_id_position_key" ON "tariff_bands"("tariff_grid_id", "position");

-- CreateIndex
CREATE INDEX "invoice_tariff_snapshots_invoice_id_calculated_at_idx" ON "invoice_tariff_snapshots"("invoice_id", "calculated_at");

-- CreateIndex
CREATE UNIQUE INDEX "invoice_tariff_snapshots_invoice_id_version_key" ON "invoice_tariff_snapshots"("invoice_id", "version");

-- CreateIndex
CREATE INDEX "reconciliation_runs_meter_id_created_at_idx" ON "reconciliation_runs"("meter_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "reconciliation_runs_meter_id_start_reading_id_end_reading_i_key" ON "reconciliation_runs"("meter_id", "start_reading_id", "end_reading_id");
CREATE UNIQUE INDEX "reconciliation_runs_id_meter_id_key" ON "reconciliation_runs"("id", "meter_id");
CREATE UNIQUE INDEX "readings_id_meter_id_key" ON "readings"("id", "meter_id");
CREATE UNIQUE INDEX "invoices_id_meter_id_key" ON "invoices"("id", "meter_id");
CREATE UNIQUE INDEX "meter_billing_schedules_id_meter_id_key" ON "meter_billing_schedules"("id", "meter_id");

-- CreateIndex
CREATE INDEX "reconciliation_run_invoices_invoice_id_idx" ON "reconciliation_run_invoices"("invoice_id");

-- CreateIndex
CREATE UNIQUE INDEX "reconciliation_run_invoices_reconciliation_run_id_invoice_i_key" ON "reconciliation_run_invoices"("reconciliation_run_id", "invoice_id");

-- CreateIndex
CREATE INDEX "meter_sanitation_status_history_meter_id_effective_from_idx" ON "meter_sanitation_status_history"("meter_id", "effective_from");

-- CreateIndex
CREATE INDEX "anomalies_meter_id_status_idx" ON "anomalies"("meter_id", "status");

-- CreateIndex
CREATE INDEX "anomalies_assigned_to_id_status_idx" ON "anomalies"("assigned_to_id", "status");

-- CreateIndex
CREATE INDEX "anomaly_events_anomaly_id_created_at_idx" ON "anomaly_events"("anomaly_id", "created_at");

-- CreateIndex
CREATE INDEX "billing_alerts_status_alert_date_idx" ON "billing_alerts"("status", "alert_date");

-- CreateIndex
CREATE UNIQUE INDEX "billing_alerts_meter_id_expected_period_start_expected_peri_key" ON "billing_alerts"("meter_id", "expected_period_start", "expected_period_end");

-- CreateIndex
CREATE INDEX "invoices_meter_id_period_start_period_end_idx" ON "invoices"("meter_id", "period_start", "period_end");

-- CreateIndex
CREATE INDEX "invoices_reading_mode_idx" ON "invoices"("reading_mode");

-- AddForeignKey
ALTER TABLE "meter_billing_schedules" ADD CONSTRAINT "meter_billing_schedules_meter_id_fkey" FOREIGN KEY ("meter_id") REFERENCES "meters"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meter_billing_schedules" ADD CONSTRAINT "meter_billing_schedules_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tariff_grids" ADD CONSTRAINT "tariff_grids_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "meter_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tariff_grids" ADD CONSTRAINT "tariff_grids_meter_id_fkey" FOREIGN KEY ("meter_id") REFERENCES "meters"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tariff_grids" ADD CONSTRAINT "tariff_grids_legacy_tariff_id_fkey" FOREIGN KEY ("legacy_tariff_id") REFERENCES "tariffs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tariff_bands" ADD CONSTRAINT "tariff_bands_tariff_grid_id_fkey" FOREIGN KEY ("tariff_grid_id") REFERENCES "tariff_grids"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_tariff_snapshots" ADD CONSTRAINT "invoice_tariff_snapshots_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_tariff_snapshots" ADD CONSTRAINT "invoice_tariff_snapshots_tariff_grid_id_fkey" FOREIGN KEY ("tariff_grid_id") REFERENCES "tariff_grids"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_tariff_snapshots" ADD CONSTRAINT "invoice_tariff_snapshots_tariff_band_id_fkey" FOREIGN KEY ("tariff_band_id") REFERENCES "tariff_bands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reconciliation_runs" ADD CONSTRAINT "reconciliation_runs_meter_id_fkey" FOREIGN KEY ("meter_id") REFERENCES "meters"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reconciliation_runs" ADD CONSTRAINT "reconciliation_runs_start_reading_meter_fkey" FOREIGN KEY ("start_reading_id", "meter_id") REFERENCES "readings"("id", "meter_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reconciliation_runs" ADD CONSTRAINT "reconciliation_runs_end_reading_meter_fkey" FOREIGN KEY ("end_reading_id", "meter_id") REFERENCES "readings"("id", "meter_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reconciliation_run_invoices" ADD CONSTRAINT "reconciliation_run_invoices_run_meter_fkey" FOREIGN KEY ("reconciliation_run_id", "meter_id") REFERENCES "reconciliation_runs"("id", "meter_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reconciliation_run_invoices" ADD CONSTRAINT "reconciliation_run_invoices_invoice_meter_fkey" FOREIGN KEY ("invoice_id", "meter_id") REFERENCES "invoices"("id", "meter_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reconciliation_run_invoices" ADD CONSTRAINT "reconciliation_run_invoices_tariff_snapshot_id_fkey" FOREIGN KEY ("tariff_snapshot_id") REFERENCES "invoice_tariff_snapshots"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meter_sanitation_status_history" ADD CONSTRAINT "meter_sanitation_status_history_meter_id_fkey" FOREIGN KEY ("meter_id") REFERENCES "meters"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meter_sanitation_status_history" ADD CONSTRAINT "meter_sanitation_status_history_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "anomalies" ADD CONSTRAINT "anomalies_meter_id_fkey" FOREIGN KEY ("meter_id") REFERENCES "meters"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "anomalies" ADD CONSTRAINT "anomalies_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "anomalies" ADD CONSTRAINT "anomalies_reconciliation_run_id_fkey" FOREIGN KEY ("reconciliation_run_id") REFERENCES "reconciliation_runs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "anomalies" ADD CONSTRAINT "anomalies_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "anomalies" ADD CONSTRAINT "anomalies_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "anomaly_events" ADD CONSTRAINT "anomaly_events_anomaly_id_fkey" FOREIGN KEY ("anomaly_id") REFERENCES "anomalies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "anomaly_events" ADD CONSTRAINT "anomaly_events_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_alerts" ADD CONSTRAINT "billing_alerts_meter_id_fkey" FOREIGN KEY ("meter_id") REFERENCES "meters"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_alerts" ADD CONSTRAINT "billing_alerts_schedule_meter_fkey" FOREIGN KEY ("schedule_id", "meter_id") REFERENCES "meter_billing_schedules"("id", "meter_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- SONEDE v1.0 domain constraints and controlled tariff conversion.
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "meter_billing_schedules"
  ADD CONSTRAINT "meter_billing_schedules_start_month_check" CHECK ("start_month" BETWEEN 1 AND 12),
  ADD CONSTRAINT "meter_billing_schedules_cycle_months_check" CHECK ("cycle_months" > 0),
  ADD CONSTRAINT "meter_billing_schedules_dates_check" CHECK ("effective_to" IS NULL OR "effective_to" > "effective_from"),
  ADD CONSTRAINT "meter_billing_schedules_no_overlap" EXCLUDE USING GIST ("meter_id" WITH =, tsrange("effective_from", "effective_to", '[)') WITH &&);

ALTER TABLE "invoices"
  ADD CONSTRAINT "invoices_period_dates_check" CHECK ("period_start" IS NULL OR "period_end" IS NULL OR "period_end" > "period_start"),
  ADD CONSTRAINT "invoices_billed_consumption_nonnegative_check" CHECK ("billed_consumption_m3" IS NULL OR "billed_consumption_m3" >= 0),
  ADD CONSTRAINT "invoices_actual_consumption_nonnegative_check" CHECK ("actual_consumption_m3" IS NULL OR "actual_consumption_m3" >= 0);

ALTER TABLE "tariff_grids"
  ADD CONSTRAINT "tariff_grids_one_target_check" CHECK (("category_id" IS NOT NULL AND "meter_id" IS NULL) OR ("category_id" IS NULL AND "meter_id" IS NOT NULL)),
  ADD CONSTRAINT "tariff_grids_dates_check" CHECK ("valid_to" IS NULL OR "valid_to" > "valid_from"),
  ADD CONSTRAINT "tariff_grids_category_no_overlap" EXCLUDE USING GIST ("category_id" WITH =, tsrange("valid_from", "valid_to", '[)') WITH &&) WHERE ("category_id" IS NOT NULL),
  ADD CONSTRAINT "tariff_grids_meter_no_overlap" EXCLUDE USING GIST ("meter_id" WITH =, tsrange("valid_from", "valid_to", '[)') WITH &&) WHERE ("meter_id" IS NOT NULL);

ALTER TABLE "tariff_bands"
  ADD CONSTRAINT "tariff_bands_price_nonnegative_check" CHECK ("price_per_m3" >= 0),
  ADD CONSTRAINT "tariff_bands_threshold_positive_check" CHECK ("max_consumption_m3" IS NULL OR "max_consumption_m3" > 0);

ALTER TABLE "invoice_tariff_snapshots"
  ADD CONSTRAINT "invoice_tariff_snapshots_quantity_check" CHECK ("quantity_m3" >= 0),
  ADD CONSTRAINT "invoice_tariff_snapshots_price_check" CHECK ("price_per_m3" >= 0),
  ADD CONSTRAINT "invoice_tariff_snapshots_amount_check" CHECK ("theoretical_water_amount" >= 0);

ALTER TABLE "reconciliation_runs"
  ADD CONSTRAINT "reconciliation_runs_indexes_check" CHECK ("end_index" >= "start_index"),
  ADD CONSTRAINT "reconciliation_runs_consumption_check" CHECK ("actual_consumption_m3" >= 0);
ALTER TABLE "reconciliation_run_invoices"
  ADD CONSTRAINT "reconciliation_run_invoices_billed_quantity_check" CHECK ("billed_consumption_m3" IS NULL OR "billed_consumption_m3" >= 0),
  ADD CONSTRAINT "reconciliation_run_invoices_allocated_quantity_check" CHECK ("allocated_actual_consumption_m3" IS NULL OR "allocated_actual_consumption_m3" >= 0);

ALTER TABLE "meter_sanitation_status_history"
  ADD CONSTRAINT "meter_sanitation_status_history_dates_check" CHECK ("effective_to" IS NULL OR "effective_to" > "effective_from"),
  ADD CONSTRAINT "meter_sanitation_status_history_no_overlap" EXCLUDE USING GIST ("meter_id" WITH =, tsrange("effective_from", "effective_to", '[)') WITH &&);

ALTER TABLE "billing_alerts"
  ADD CONSTRAINT "billing_alerts_period_check" CHECK ("expected_period_end" > "expected_period_start");

-- A tariff grid must contain ordered, contiguous bands and exactly one final unbounded band.
CREATE FUNCTION "check_tariff_grid_bands"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  grid_id TEXT;
  band_count INTEGER;
  unbounded_count INTEGER;
  min_position INTEGER;
  max_position INTEGER;
BEGIN
  IF TG_TABLE_NAME = 'tariff_grids' THEN
    grid_id := COALESCE(NEW."id", OLD."id");
  ELSIF TG_OP = 'DELETE' THEN
    grid_id := OLD."tariff_grid_id";
  ELSE
    grid_id := NEW."tariff_grid_id";
  END IF;
  SELECT COUNT(*), COUNT(*) FILTER (WHERE "max_consumption_m3" IS NULL),
         MIN("position"), MAX("position")
    INTO band_count, unbounded_count, min_position, max_position
    FROM "tariff_bands" WHERE "tariff_grid_id" = grid_id;
  IF band_count = 0 OR unbounded_count <> 1 OR min_position <> 1 OR max_position <> band_count THEN
    RAISE EXCEPTION 'Tariff grid % must have contiguous positions starting at 1 and exactly one final unbounded band', grid_id;
  END IF;
  IF EXISTS (
    SELECT 1 FROM (
      SELECT "position", "max_consumption_m3",
             LAG("max_consumption_m3") OVER (ORDER BY "position") AS previous_max
      FROM "tariff_bands" WHERE "tariff_grid_id" = grid_id
    ) ordered_bands
    WHERE "max_consumption_m3" IS NOT NULL
      AND "previous_max" IS NOT NULL AND "max_consumption_m3" <= "previous_max"
  ) THEN
    RAISE EXCEPTION 'Tariff grid % has non-increasing consumption thresholds', grid_id;
  END IF;
  IF EXISTS (SELECT 1 FROM "tariff_bands" WHERE "tariff_grid_id" = grid_id AND "max_consumption_m3" IS NULL AND "position" <> max_position) THEN
    RAISE EXCEPTION 'Tariff grid % unbounded band must be last', grid_id;
  END IF;
  RETURN NULL;
END;
$$;
CREATE CONSTRAINT TRIGGER "tariff_bands_grid_integrity_check"
  AFTER INSERT OR UPDATE OR DELETE ON "tariff_bands"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "check_tariff_grid_bands"();
CREATE CONSTRAINT TRIGGER "tariff_grids_bands_integrity_check"
  AFTER INSERT ON "tariff_grids"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "check_tariff_grid_bands"();

-- Every SONEDE tariff snapshot is immutable from insertion onward.
CREATE FUNCTION "prevent_tariff_snapshot_mutation"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Invoice tariff snapshots are immutable; create a new version instead';
END;
$$;
CREATE TRIGGER "invoice_tariff_snapshots_immutable"
  BEFORE UPDATE OR DELETE ON "invoice_tariff_snapshots"
  FOR EACH ROW EXECUTE FUNCTION "prevent_tariff_snapshot_mutation"();

-- Enforce same-meter consistency for anomaly links.
CREATE FUNCTION "check_anomaly_meter_links"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."invoice_id" IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM "invoices" i WHERE i."id" = NEW."invoice_id" AND i."meter_id" = NEW."meter_id"
  ) THEN RAISE EXCEPTION 'Anomaly invoice must belong to the anomaly meter'; END IF;
  IF NEW."reconciliation_run_id" IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM "reconciliation_runs" r WHERE r."id" = NEW."reconciliation_run_id" AND r."meter_id" = NEW."meter_id"
  ) THEN RAISE EXCEPTION 'Anomaly reconciliation run must belong to the anomaly meter'; END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "anomalies_meter_links_check"
  BEFORE INSERT OR UPDATE OF "meter_id", "invoice_id", "reconciliation_run_id" ON "anomalies"
  FOR EACH ROW EXECUTE FUNCTION "check_anomaly_meter_links"();

-- Keep a snapshot's selected band attached to the same grid.
CREATE FUNCTION "check_snapshot_band_grid"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "tariff_bands" b WHERE b."id" = NEW."tariff_band_id" AND b."tariff_grid_id" = NEW."tariff_grid_id") THEN
    RAISE EXCEPTION 'Tariff snapshot band % does not belong to grid %', NEW."tariff_band_id", NEW."tariff_grid_id";
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "invoice_tariff_snapshots_band_grid_check"
  BEFORE INSERT OR UPDATE OF "tariff_band_id", "tariff_grid_id" ON "invoice_tariff_snapshots"
  FOR EACH ROW EXECUTE FUNCTION "check_snapshot_band_grid"();

-- Refuse invalid legacy tariff periods before conversion.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "tariffs" WHERE "valid_to" IS NOT NULL AND "valid_to" <= "valid_from") THEN
    RAISE EXCEPTION 'SONEDE v1.0 aborted: legacy tariffs contain empty or reversed validity periods';
  END IF;
END $$;

-- Refuse ambiguous legacy tariffs before any conversion writes occur.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "tariffs" a JOIN "tariffs" b
      ON a."category_id" = b."category_id" AND a."id" < b."id"
     AND tsrange(a."valid_from", a."valid_to", '[)') && tsrange(b."valid_from", b."valid_to", '[)')
  ) THEN
    RAISE EXCEPTION 'SONEDE v1.0 aborted: overlapping legacy tariffs need qualification before conversion';
  END IF;
END $$;

INSERT INTO "tariff_grids" ("id", "name", "category_id", "meter_id", "legacy_tariff_id", "valid_from", "valid_to", "created_at")
SELECT 'legacy-tariff-' || t."id", 'Conversion tarif historique ' || t."id", t."category_id", NULL, t."id", t."valid_from", t."valid_to", CURRENT_TIMESTAMP
FROM "tariffs" t;

INSERT INTO "tariff_bands" ("id", "tariff_grid_id", "max_consumption_m3", "price_per_m3", "position")
SELECT 'legacy-band-' || t."id", g."id", NULL, t."price_per_m3", 1
FROM "tariffs" t JOIN "tariff_grids" g ON g."legacy_tariff_id" = t."id";

-- Sanitation rates and fixed fees stay in their existing tariff fields.
-- Historical billing schedules and sanitation status require qualified source data.
INSERT INTO "app_settings" ("key", "value", "updated_at")
VALUES ('sonede.missing_invoice_delay_days', '30'::jsonb, CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;
