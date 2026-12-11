# Documentation Mizan V2

> **Statut : rédaction initiale — à consolider et faire valider avant tout redéveloppement.**

Ce dossier constitue la nouvelle référence documentaire de Mizan V2. Il est volontairement séparé de `docs/`, qui reste la documentation historique de la V1.

## Principes directeurs

1. Les décisions explicitement validées pendant la conception V2 priment sur les choix historiques de V1.
2. La V1 reste une référence historique ; aucune fonctionnalité existante n'est réputée conforme à V2 sans vérification.
3. Le développement V2 ne commence pas avant validation de la documentation fonctionnelle, des règles métier, du modèle de données, de l'architecture et de la stratégie de tests.
4. Le socle technologique actuel du dépôt doit être conservé. Toute proposition technique devra être compatible avec les technologies déjà utilisées et vérifiées dans le dépôt.
5. La base V2 démarre vide : aucune migration/reprise automatique des données métier V1 n'est prévue.
6. Les fonctionnalités reportées sont identifiées comme futures et ne doivent pas être introduites implicitement dans le périmètre initial.

## Statuts utilisés

- **VALIDÉ** : décision confirmée par le porteur du projet.
- **À DÉFINIR** : règle ou détail nécessaire qui n'a pas encore été décidé.
- **FUTUR** : fonctionnalité explicitement reportée après le périmètre initial.
- **À VÉRIFIER** : point technique à confirmer dans le dépôt ou lors de l'analyse de l'existant.

## Organisation documentaire

| Dossier | Contenu |
|---|---|
| `00-project-overview/` | Vision, objectifs, périmètre et principes |
| `01-functional-specifications/` | Exigences et règles fonctionnelles transversales |
| `02-business-modules/` | Spécifications détaillées par domaine métier |
| `03-data-model/` | Modèle conceptuel, dictionnaire et règles d'intégrité |
| `04-technical-architecture/` | Architecture cible compatible avec le socle existant |
| `05-security/` | Authentification, autorisations, audit et protection des données |
| `06-business-agents/` | Responsabilités des agents techniques, financiers et superviseurs |
| `07-testing-and-validation/` | Stratégie de tests, scénarios métier et recette |
| `08-development-roadmap/` | Lots, dépendances et stratégie de branches |
| `09-deployment-and-operations/` | Initialisation, sauvegardes, exploitation et supervision |
| `10-requirements-traceability/` | Registre des décisions et matrice de traçabilité |

## Documents de cette première rédaction

- [Vision et périmètre](./00-project-overview/01-vision-and-scope.md)
- [Socle fonctionnel consolidé](./01-functional-specifications/01-functional-baseline.md)
- [Revue de cohérence et statut documentaire](./00-project-overview/02-design-review-and-status.md)
- [Registre des décisions](./10-requirements-traceability/decision-register.md)

## Points de validation restants

Cette première livraison formalise les décisions déjà exprimées. Elle ne signifie pas que toute la documentation V2 est terminée. Les règles encore ouvertes seront précisées progressivement, une question à la fois, puis intégrées aux documents concernés.

Aucun code applicatif ni schéma de base de données n'est modifié par cette documentation.
