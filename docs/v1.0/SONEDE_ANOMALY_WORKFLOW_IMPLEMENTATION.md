# Implémentation SONEDE — Lot 05 : workflow des anomalies

## Périmètre

Le lot implémente le workflow `SONEDE-ANOMALY-01` défini dans la spécification fonctionnelle SONEDE v1.0.

## Modèle de données

Le lot réutilise les modèles Prisma existants `Anomaly` et `AnomalyEvent`. Aucun champ ni table supplémentaire n'est requis ; aucune migration Prisma n'est ajoutée.

Chaque changement de statut produit un événement contenant le statut précédent, le nouveau statut, le commentaire, l'acteur et la date. Le journal d'audit applicatif est également alimenté.

## Rôles et permissions

- `finance_agent` et `technical_agent` : consultation, création et traitement des anomalies.
- `service_manager` : consultation, validation de clôture et rejet avec retour à l'agent.
- `admin` : droits complets.
- `reader` : consultation seule.

La validation finale est protégée par la séparation des tâches : le créateur d'une anomalie ne peut pas valider sa propre clôture.

## Transitions

| Statut courant | Action | Statut suivant | Autorité |
|---|---|---|---|
| new | Prendre en charge | in_progress | Agent financier ou technique |
| in_progress | Soumettre à validation | pending_validation | Agent financier ou technique |
| pending_validation | Valider et clôturer | closed | Responsable de service |
| pending_validation | Rejeter et renvoyer | rejected | Responsable de service |
| rejected | Reprendre le traitement | in_progress | Agent financier ou technique |

Un commentaire est obligatoire à chaque transition. Le motif du rejet est donc historisé. Une anomalie clôturée n'est pas réouverte par ce workflow ; une correction ultérieure nécessite une nouvelle anomalie.

## API

- `GET /anomalies` : liste filtrable et paginée.
- `GET /anomalies/:id` : détail et historique.
- `POST /anomalies` : déclaration.
- `POST /anomalies/:id/transitions` : transitions réservées aux agents.
- `POST /anomalies/:id/validate` : validation de clôture réservée au responsable.
- `POST /anomalies/:id/reject` : rejet réservé au responsable.

## Interface

Une page Anomalies est ajoutée à la navigation. Elle permet de déclarer une anomalie, filtrer la liste, consulter l'historique et exécuter les actions autorisées selon les permissions. Les libellés français et arabes sont ajoutés.

## Vérifications

Revue statique uniquement. Aucun build, test, validation Prisma, migration ou test d'exécution n'a été lancé dans le cadre de cette implémentation. La compilation et les tests locaux restent à effectuer avant toute fusion.
