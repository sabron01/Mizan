# Mizan SONEDE v1.0 — Implémentation du rapprochement

## Périmètre du lot 03

Le moteur rapproche deux lectures réelles consécutives d'un compteur. Les lectures estimées sont exclues. La consommation réelle cumulée est calculée par différence entre les index de fin et de départ.

Les factures retenues suivent la règle approuvée :

`periodEnd > startReading.readingDate AND periodEnd <= endReading.readingDate`

La borne de départ est exclue et la borne de fin incluse. Toutes les factures correspondantes sont intégrées, y compris la facture de clôture.

## Calculs

- Montant facturé : somme de `Invoice.waterAmount` uniquement. Les montants d'assainissement, frais fixes et autres frais sont exclus.
- Quantités intermédiaires connues : `billedConsumptionM3` est conservée comme quantité affectée.
- Quantité de clôture : solde de la consommation réelle cumulée après déduction des quantités intermédiaires connues.
- Quantité intermédiaire inconnue ou solde négatif : revue manuelle, sans quantité inventée.
- Tarif : grille individuelle prioritaire, sinon grille de catégorie. Le palier atteint applique son prix à la totalité de la quantité de la facture.
- Chaque facture est tarifée indépendamment. Les snapshots sont créés en nouvelle version et ne sont jamais modifiés.
- Une absence de grille/palier, ou plusieurs grilles candidates applicables, entraîne une revue manuelle.
- Plusieurs grilles tarifaires utilisées dans le même intervalle entraînent une revue manuelle et empêchent l'affectation automatique de la quantité de clôture.

Les quantités affectées sont enregistrées dans `Invoice.actualConsumptionM3` et `ReconciliationRunInvoice.allocatedActualConsumptionM3`. La consommation réelle cumulée reste dans `ReconciliationRun.actualConsumptionM3`.

La différence monétaire est calculée comme montant d'eau facturé moins montant d'eau théorique. Elle constitue un indicateur d'investigation, pas une conclusion automatique d'erreur.

## API

- `POST /reconciliation/runs` : créer un rapprochement à partir de `meterId`, `startReadingId`, `endReadingId`.
- `GET /reconciliation/runs` : liste des 100 derniers rapprochements.
- `GET /reconciliation/runs/:id` : détail et factures incluses.
- `GET /reconciliation/meters/:meterId/runs` : historique d'un compteur.

Permissions : `reconciliation.update` pour créer, `reconciliation.read` pour consulter.

## Interface

La page Rapprochement permet de sélectionner un compteur, charger ses lectures réelles, lancer le calcul, consulter l'historique et ouvrir le détail d'un rapprochement. Les libellés sont disponibles en français et en arabe.

## Limites à vérifier

- Les cas où une facture chevauche une date d'effet tarifaire doivent rester en revue manuelle si le tarif ne peut pas être attribué sans ambiguïté.
- Implémentation actuelle : montant théorique arrondi à 3 décimales avec arrondi au plus proche (half-up), conformément à l'échelle DECIMAL(12,3). Cette convention reste à confirmer par la maîtrise d'ouvrage avant la validation métier finale.
- Aucun test d'exécution, build, validation Prisma ou migration n'a été lancé dans le cadre de cette modification.
