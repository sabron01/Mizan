-- Historise les affectations de compteur lors de sa création et de ses changements de lieu.
CREATE TABLE "meter_assignment_history" (
    "id" TEXT NOT NULL,
    "meter_id" TEXT NOT NULL,
    "from_place_id" TEXT,
    "to_place_id" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "changed_by" TEXT,
    "changed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "meter_assignment_history_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "meter_assignment_history_meter_id_changed_at_idx"
ON "meter_assignment_history"("meter_id", "changed_at");

ALTER TABLE "meter_assignment_history"
ADD CONSTRAINT "meter_assignment_history_meter_id_fkey"
FOREIGN KEY ("meter_id") REFERENCES "meters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "meter_assignment_history"
ADD CONSTRAINT "meter_assignment_history_from_place_id_fkey"
FOREIGN KEY ("from_place_id") REFERENCES "places"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "meter_assignment_history"
ADD CONSTRAINT "meter_assignment_history_to_place_id_fkey"
FOREIGN KEY ("to_place_id") REFERENCES "places"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Conserve l'affectation courante comme première entrée pour les compteurs déjà présents.
INSERT INTO "meter_assignment_history" (
    "id", "meter_id", "from_place_id", "to_place_id", "reason", "changed_at"
)
SELECT
    gen_random_uuid()::text, "id", NULL, "place_id", 'Affectation initiale — données existantes', "created_at"
FROM "meters";

-- Ajoute également un état initial aux compteurs repris sans historique.
INSERT INTO "meter_status_history" (
    "id", "meter_id", "old_status", "new_status", "reason", "changed_at"
)
SELECT
    gen_random_uuid()::text, m."id", NULL, m."status", 'État initial — données existantes', m."created_at"
FROM "meters" m
WHERE NOT EXISTS (
    SELECT 1 FROM "meter_status_history" h WHERE h."meter_id" = m."id"
);
