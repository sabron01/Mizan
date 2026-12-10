# Mizan SONEDE — Dossier de préparation des migrations

## Statut
- Migration intégrée dans `apps/api/prisma/schema.prisma` et versionnée sous `apps/api/prisma/migrations/20261210120000_sonede_v1/`.
- Appliquée à la base locale `mizan` le 10 décembre 2026 via `pnpm db:deploy`.
- Sauvegarde préalable : `backups/mizan_pre_sonede_v1_20261210.dump` ; restauration et migration validées sur une copie temporaire.
- Contrôle avant exécution : zéro paire de tarifs historiques chevauchants ; 9 tarifs convertis en 9 grilles et 9 échelons ; aucun calendrier ni historique d'assainissement inféré.
- `prisma validate` et comparaison de schéma sur la copie restaurée réussis.
- `prisma generate` a renvoyé `EPERM` au remplacement de `query-engine-windows.exe`, y compris hors sandbox ; les nouveaux délégués Prisma sont présents et une lecture via les nouveaux modèles a réussi.
- Les quatre fichiers SQL ci-dessous restent des brouillons de préparation ; la migration exécutable est celle versionnée dans Prisma.
- Conception fonctionnelle SONEDE v1.0 approuvée.
- Convention temporelle : intervalles semi-ouverts `[début, fin)`.
- Dossier préparatoire local uniquement.
- Aucun fichier n'a été écrit dans GitHub.
- Les brouillons initiaux n'ont pas été exécutés directement.
- `prisma migrate deploy` a appliqué la migration versionnée décrite ci-dessus.

## Contenu
- `migrations/01_calendar_invoice_fields.sql`
- `migrations/02_tariff_grids.sql`
- `migrations/03_reconciliation.sql`
- `migrations/04_sanitation_anomalies_alerts.sql`
- `prisma/sonede-schema-fragment.prisma`
- `IMPLEMENTATION_NOTES.md`

## Base technique observée
- PostgreSQL.
- Prisma CLI 6.19.3 (dépendance déclarée `^6.4.1`).
- Identifiants `String` stockés en `TEXT`, Prisma `@default(uuid())`.
- `AppSetting` existe déjà avec `value JSONB`, `updated_at` obligatoire.
- `Meter`, `Invoice`, `Reading`, `Tariff`, `ReconciliationFinding` et `SanitationAlert` existent déjà.

## Ordre proposé
1. Calendriers et colonnes de facture.
2. Grilles tarifaires, échelons, snapshots et conversion des tarifs.
3. Rapprochements.
4. Historique assainissement, anomalies, alertes et paramètre global.

## Points ouverts avant déploiement hors environnement local
1. **Extension `btree_gist`** : installée sur la base locale. Vérifier qu'elle est autorisée sur chaque cible. À défaut, remplacer les contraintes d'exclusion par des triggers transactionnels.
2. **Calendriers initiaux** : aucun calendrier historique n'est créé automatiquement. Les dates d'effet doivent être fournies/validées par les gestionnaires.
3. **Assainissement initial** : aucun historique n'est déduit de `MeterCategory.sanitation_exempt`; une reprise manuelle ou qualifiée est nécessaire.
4. **Tarifs qui se chevauchent** : la conversion s'arrête volontairement si deux anciens tarifs d'une même catégorie se chevauchent. La donnée doit être qualifiée avant de poser la contrainte.
5. **Prisma schema** : fragment fusionné dans `schema.prisma`, validé par Prisma 6.19.3.
6. **Dates** : les champs `DateTime @db.Date` sont des dates calendaires ; les champs de validité des calendriers/tarifs sont des timestamps. L'application doit normaliser les fuseaux horaires et les bornes.
7. **Montants** : confirmer la précision d'arrondi métier avant d'implémenter les services de calcul. Les colonnes restent DECIMAL.
8. **Statuts de rapprochement et d'alerte** : `status` est provisoirement `String` car le cycle de vie complet de ces deux objets n'a pas été spécifié.
9. **TariffBand** : le SQL accepte plusieurs échelons mais ne garantit pas encore leur ordre métier ni l'unicité d'un échelon final sans plafond. À compléter par validation applicative ou trigger.
10. **Snapshots** : la cohérence entre `tariff_band_id` et `tariff_grid_id` devra être garantie par service applicatif ou contrainte SQL dédiée.

## Contrôles avant toute exécution future
- Sauvegarde PostgreSQL restaurable testée.
- `prisma validate` après fusion du fragment.
- Comparaison du schéma Prisma et du SQL généré, sans appliquer.
- Détection des chevauchements des anciens tarifs.
- Vérification du mapping des prix d'eau seulement (ne pas transférer assainissement/frais fixes).
- Revue des règles `ON DELETE`.
- Plan de rollback testé sur une copie.
- Exécution d'abord sur une base de test restaurée, jamais directement en production.

## Important : limites de ce draft
Ces scripts sont une base de revue technique, pas encore des migrations certifiées prêtes pour production. En particulier, les contraintes de cohérence des échelons, la vérification de l'appartenance d'un snapshot à sa grille, les éventuels triggers de dates et la fusion complète du schéma Prisma restent à finaliser avant autorisation d'exécution.
