-- Mizan SONEDE — Migration 02
-- Grilles tarifaires, échelons, snapshots et conversion des anciens tarifs.
-- Draft non exécuté.

CREATE TABLE "tariff_grids" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category_id" TEXT,
    "meter_id" TEXT,
    "legacy_tariff_id" TEXT,
    "valid_from" TIMESTAMP(3) NOT NULL,
    "valid_to" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "tariff_grids_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "tariff_grids_one_target_check"
        CHECK (
            ("category_id" IS NOT NULL AND "meter_id" IS NULL)
            OR
            ("category_id" IS NULL AND "meter_id" IS NOT NULL)
        ),
    CONSTRAINT "tariff_grids_dates_check"
        CHECK ("valid_to" IS NULL OR "valid_to" > "valid_from"),
    CONSTRAINT "tariff_grids_legacy_tariff_id_key" UNIQUE ("legacy_tariff_id")
);

CREATE INDEX "tariff_grids_category_validity_idx"
ON "tariff_grids" ("category_id", "valid_from", "valid_to");

CREATE INDEX "tariff_grids_meter_validity_idx"
ON "tariff_grids" ("meter_id", "valid_from", "valid_to");

ALTER TABLE "tariff_grids"
ADD CONSTRAINT "tariff_grids_category_id_fkey"
FOREIGN KEY ("category_id") REFERENCES "meter_categories"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "tariff_grids"
ADD CONSTRAINT "tariff_grids_meter_id_fkey"
FOREIGN KEY ("meter_id") REFERENCES "meters"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "tariff_grids"
ADD CONSTRAINT "tariff_grids_legacy_tariff_id_fkey"
FOREIGN KEY ("legacy_tariff_id") REFERENCES "tariffs"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "tariff_bands" (
    "id" TEXT NOT NULL,
    "tariff_grid_id" TEXT NOT NULL,
    "max_consumption_m3" DECIMAL(12,3),
    "price_per_m3" DECIMAL(12,3) NOT NULL,
    "position" INTEGER NOT NULL,
    CONSTRAINT "tariff_bands_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "tariff_bands_price_nonnegative_check" CHECK ("price_per_m3" >= 0),
    CONSTRAINT "tariff_bands_threshold_positive_check"
        CHECK ("max_consumption_m3" IS NULL OR "max_consumption_m3" > 0),
    CONSTRAINT "tariff_bands_grid_position_key" UNIQUE ("tariff_grid_id", "position")
);

ALTER TABLE "tariff_bands"
ADD CONSTRAINT "tariff_bands_tariff_grid_id_fkey"
FOREIGN KEY ("tariff_grid_id") REFERENCES "tariff_grids"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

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
    CONSTRAINT "invoice_tariff_snapshots_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "invoice_tariff_snapshots_invoice_version_key" UNIQUE ("invoice_id", "version"),
    CONSTRAINT "invoice_tariff_snapshots_quantity_check" CHECK ("quantity_m3" >= 0),
    CONSTRAINT "invoice_tariff_snapshots_price_check" CHECK ("price_per_m3" >= 0),
    CONSTRAINT "invoice_tariff_snapshots_amount_check" CHECK ("theoretical_water_amount" >= 0)
);

ALTER TABLE "invoice_tariff_snapshots"
ADD CONSTRAINT "invoice_tariff_snapshots_invoice_id_fkey"
FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "invoice_tariff_snapshots"
ADD CONSTRAINT "invoice_tariff_snapshots_tariff_grid_id_fkey"
FOREIGN KEY ("tariff_grid_id") REFERENCES "tariff_grids"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "invoice_tariff_snapshots"
ADD CONSTRAINT "invoice_tariff_snapshots_tariff_band_id_fkey"
FOREIGN KEY ("tariff_band_id") REFERENCES "tariff_bands"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "invoice_tariff_snapshots_invoice_calculated_idx"
ON "invoice_tariff_snapshots" ("invoice_id", "calculated_at");

-- Les grilles par cible utilisent les intervalles semi-ouverts [valid_from, valid_to).
-- btree_gist permet l'égalité sur TEXT dans les contraintes EXCLUDE.
ALTER TABLE "tariff_grids"
ADD CONSTRAINT "tariff_grids_category_no_overlap"
EXCLUDE USING GIST (
    "category_id" WITH =,
    tsrange("valid_from", "valid_to", '[)') WITH &&
)
WHERE ("category_id" IS NOT NULL);

ALTER TABLE "tariff_grids"
ADD CONSTRAINT "tariff_grids_meter_no_overlap"
EXCLUDE USING GIST (
    "meter_id" WITH =,
    tsrange("valid_from", "valid_to", '[)') WITH &&
)
WHERE ("meter_id" IS NOT NULL);

-- Conversion contrôlée : un ancien tarif -> une grille de catégorie à un seul échelon.
-- Précondition : aucune période ne se chevauche pour une même catégorie.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM "tariffs" a
        JOIN "tariffs" b
          ON a."category_id" = b."category_id"
         AND a."id" < b."id"
         AND tsrange(a."valid_from", a."valid_to", '[)')
             && tsrange(b."valid_from", b."valid_to", '[)')
    ) THEN
        RAISE EXCEPTION
          'Conversion SONEDE interrompue : périodes tarifaires historiques chevauchantes. Corriger/qualifier ces données avant conversion.';
    END IF;
END $$;

INSERT INTO "tariff_grids" (
    "id", "name", "category_id", "meter_id", "legacy_tariff_id",
    "valid_from", "valid_to", "created_at"
)
SELECT
    'legacy-tariff-' || t."id",
    'Conversion tarif historique ' || t."id",
    t."category_id",
    NULL,
    t."id",
    t."valid_from",
    t."valid_to",
    CURRENT_TIMESTAMP
FROM "tariffs" t
ON CONFLICT ("legacy_tariff_id") DO NOTHING;

INSERT INTO "tariff_bands" (
    "id", "tariff_grid_id", "max_consumption_m3", "price_per_m3", "position"
)
SELECT
    'legacy-band-' || t."id",
    g."id",
    NULL,
    t."price_per_m3",
    1
FROM "tariffs" t
JOIN "tariff_grids" g ON g."legacy_tariff_id" = t."id"
ON CONFLICT ("tariff_grid_id", "position") DO NOTHING;

-- sanitation_rate et fixed_fee ne sont volontairement pas convertis :
-- cette grille représente uniquement le prix de l'eau.
