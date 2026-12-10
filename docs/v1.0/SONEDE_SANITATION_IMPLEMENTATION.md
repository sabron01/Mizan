# Mizan SONEDE v1.0 — Lot 04 : Assainissement

## Décisions fonctionnelles appliquées

- Le statut d'assainissement est individuel par compteur : `applicable`, `exempt`, `to_verify`.
- Sans historique, le statut effectif est `to_verify`. Aucune déduction depuis `MeterCategory.sanitationExempt`.
- Chaque changement est historisé avec sa date d'effet, son auteur et son motif.
- Les périodes d'effet sont traitées en intervalles semi-ouverts `[effectiveFrom, effectiveTo)`.
- Un changement de statut au milieu d'une période de facture entraîne un contrôle manuel ; aucune proratisation n'est calculée.
- Contrôle de facture en Option A : présence/absence des frais uniquement. Aucun recalcul de montant théorique.

## Contrôles

| Statut du compteur sur toute la période | Frais présents | Résultat |
| --- | --- | --- |
| applicable | oui | compliant |
| applicable | non | missing_charge |
| exempt | non | compliant |
| exempt | oui | unjustified_charge |
| to_verify | indifférent | manual_review |
| statut absent, incomplet ou modifié pendant la période | indifférent | manual_review |

La présence de frais est établie par un montant d'assainissement strictement positif sur la facture ou ses lignes d'assainissement. Le montant facturé est affiché à titre informatif et n'est pas comparé à un montant théorique.

## Création des nouvelles factures

Lorsqu'une facture est créée avec un tarif :

- `applicable` sur toute la période : génération des frais selon le taux d'assainissement du tarif.
- `exempt` sur toute la période : aucune ligne d'assainissement n'est générée.
- `to_verify`, historique absent/incomplet, période manquante, facture sans nouvel index (quantité inconnue) ou changement de statut pendant la période : aucun frais automatique ; une éventuelle ligne d'assainissement fournie manuellement est conservée et la facture est créée au statut `to_verify`.
- Les redevances fixes et les lignes d'eau continuent d'être calculées selon leurs règles existantes.
- Le contrôle ne déduit jamais le statut de `MeterCategory.sanitationExempt`.

L'ancienne alerte automatique fondée uniquement sur l'exonération de la catégorie est retirée de la création de facture. Les contrôles reposent désormais sur le statut individuel et son historique.

## API ajoutée

- `GET /sanitation/meters/:meterId/status-history` — historique et statut effectif à la date courante.
- `POST /sanitation/meters/:meterId/status-history` — enregistrer un nouveau statut ; la date doit suivre la dernière date d'effet et ne pas chevaucher une période existante.
- `GET /sanitation/checks` — contrôles paginés des factures avec statut attendu, présence des frais et résultat.

Permissions réutilisées : `sanitation.read` et `sanitation.update`.

## Interface

- La page Assainissement affiche les résultats de contrôle des factures en plus des alertes existantes.
- Le code compteur ouvre la page d'historique.
- La page du compteur permet d'ajouter un statut et affiche les changements précédents.
- Traductions françaises et arabes ajoutées.

## Limites de cette première implémentation

- Le endpoint `GET /sanitation/checks` est en lecture seule : il expose les résultats de contrôle, mais ne crée pas automatiquement de `SanitationAlert` ou d'`Anomaly`. La création et le traitement automatisés des anomalies relèvent du workflow dédié.
- Les compteurs sans historique sont affichés `to_verify` sans création artificielle d'une ligne d'historique.
- Aucun montant de frais n'est recalculé.
- Aucune migration Prisma n'est prévue : les modèles et relations nécessaires existaient déjà dans `dev-v1`.

## Validation technique

Aucun build, test automatisé, test runtime ou validation Prisma n'a été exécuté par l'assistant. Une compilation et des tests locaux restent nécessaires avant toute demande de fusion.
