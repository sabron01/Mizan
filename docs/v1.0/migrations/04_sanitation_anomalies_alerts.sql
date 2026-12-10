-- Mizan SONEDE — Migration 04
-- Historique assainissement, workflow anomalies et alertes de factures manquantes.
-- Draft non exécuté.

CREATE TYPE "SanitationStatus" AS ENUM (
    'applicable',
    'exempt',
    'to_verify'
);

CREATE TABLE "meter_sanitation_status_history" (
    "id" TEXT NOT NULL,
    "meter_id" TEXT NOT NULL,
    "status" "SanitationStatus" NOT NULL,
    "effective_from" TIMESTAMP(3) NOT NULL,
    "effective_to" TIMESTAMP(3),
    "reason" TEXT,
    "created_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "meter_sanitation_status_history_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "meter_sanitation_status_history_dates_check"
        CHECK ("effective_to" IS NULL OR "effective_to" > "effective_from")
);

ALTER TABLE "meter_sanitation_status_history"
ADD CONSTRAINT "meter_sanitation_status_history_meter_id_fkey"
FOREIGN KEY ("meter_id") REFERENCES "meters"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "meter_sanitation_status_history"
ADD CONSTRAINT "meter_sanitation_status_history_created_by_id_fkey"
FOREIGN KEY ("created_by_id") REFERENCES "users"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "meter_sanitation_status_history_meter_effective_idx"
ON "meter_sanitation_status_history" ("meter_id", "effective_from");

ALTER TABLE "meter_sanitation_status_history"
ADD CONSTRAINT "meter_sanitation_status_history_no_overlap"
EXCLUDE USING GIST (
    "meter_id" WITH =,
    tsrange("effective_from", "effective_to", '[)') WITH &&
);

CREATE TYPE "AnomalyStatus" AS ENUM (
    'new',
    'in_progress',
    'pending_validation',
    'closed',
    'rejected'
);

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

ALTER TABLE "anomalies"
ADD CONSTRAINT "anomalies_meter_id_fkey"
FOREIGN KEY ("meter_id") REFERENCES "meters"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "anomalies"
ADD CONSTRAINT "anomalies_invoice_id_fkey"
FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "anomalies"
ADD CONSTRAINT "anomalies_reconciliation_run_id_fkey"
FOREIGN KEY ("reconciliation_run_id") REFERENCES "reconciliation_runs"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "anomalies"
ADD CONSTRAINT "anomalies_assigned_to_id_fkey"
FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "anomalies"
ADD CONSTRAINT "anomalies_created_by_id_fkey"
FOREIGN KEY ("created_by_id") REFERENCES "users"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "anomalies_meter_status_idx" ON "anomalies" ("meter_id", "status");
CREATE INDEX "anomalies_assigned_status_idx" ON "anomalies" ("assigned_to_id", "status");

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

ALTER TABLE "anomaly_events"
ADD CONSTRAINT "anomaly_events_anomaly_id_fkey"
FOREIGN KEY ("anomaly_id") REFERENCES "anomalies"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "anomaly_events"
ADD CONSTRAINT "anomaly_events_actor_id_fkey"
FOREIGN KEY ("actor_id") REFERENCES "users"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "anomaly_events_anomaly_created_idx"
ON "anomaly_events" ("anomaly_id", "created_at");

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
    CONSTRAINT "billing_alerts_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "billing_alerts_period_check"
        CHECK ("expected_period_end" >= "expected_period_start"),
    CONSTRAINT "billing_alerts_meter_period_key"
        UNIQUE ("meter_id", "expected_period_start", "expected_period_end")
);

ALTER TABLE "billing_alerts"
ADD CONSTRAINT "billing_alerts_meter_id_fkey"
FOREIGN KEY ("meter_id") REFERENCES "meters"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "billing_alerts"
ADD CONSTRAINT "billing_alerts_schedule_id_fkey"
FOREIGN KEY ("schedule_id") REFERENCES "meter_billing_schedules"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "billing_alerts_status_alert_date_idx"
ON "billing_alerts" ("status", "alert_date");

-- AppSetting existe déjà : ajout idempotent du paramètre global à 30 jours.
INSERT INTO "app_settings" ("key", "value", "updated_at")
VALUES (
    'sonede.missing_invoice_delay_days',
    '30'::jsonb,
    CURRENT_TIMESTAMP
)
ON CONFLICT ("key") DO NOTHING;

-- Aucune ligne d'historique d'assainissement n'est générée automatiquement :
-- le champ MeterCategory.sanitation_exempt ne prouve pas nécessairement
-- le statut individuel historique de chaque compteur.
