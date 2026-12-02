# Mizan — Index des documents et décisions

**Projet** : plateforme de gestion des compteurs d'eau, factures et redevances d'assainissement — Municipalité de Tataouine.
**Version** : 1.0 — document de conception.
**Statut** : validé pour planification, à implémenter après bascule d'agent.

---

## 1. Décisions confirmées

| Sujet | Décision |
|---|---|
| Rôles | Les six rôles proposés sont retenus : Administrateur, Responsable de service, Agent technique, Agent financier, Secrétariat, Lecture / Direction. |
| Permissions | Matrice module × action, appliquée côté serveur. Les rôles sont paramétrables par l'administrateur. |
| Périmètre des agents | **Aucun cloisonnement** : tous les agents autorisés travaillent sur l'ensemble du parc. Les filtres géographiques restent possibles pour la consultation et les rapports. |
| Validation des factures | **Obligatoire** pour toutes les factures. Le créateur ne peut pas valider sa propre facture. |
| Langue | **Français = langue principale et langue par défaut**. Arabe disponible intégralement. Documents produits en FR, AR ou bilingue. |
| Architecture | Client-serveur : **NestJS** (API), **Next.js** (web), **PostgreSQL** (données), **Docker** (déploiement). |
| Persistance des fichiers | Stockage objet compatible S3 (MinIO en local), volumes Docker. |
| Files d'attente | Redis + BullMQ pour les PDF, imports, notifications et tâches planifiées. |
| ORM | Prisma, migrations versionnées. |
| Authentification | JWT court + refresh token httpOnly, mots de passe Argon2id. |
| API | REST versionnée `/api/v1`, documentée OpenAPI. |
| Traçabilité | Journal d'audit fonctionnel obligatoire sur toute action sensible. |
| Suppression | Suppression logique avec corbeille ; purge définitive réservée à l'administrateur. |

---

## 2. Carte des documents

| Document | Contenu | Public |
|---|---|---|
| `mizan-00-index-decisions.md` | Décisions, conventions, glossaire, hypothèses. | Tous |
| `mizan-01-cahier-des-charges.md` | Besoins fonctionnels priorisés, rôles, règles de gestion, exigences non fonctionnelles. | Métier, PO, QA |
| `mizan-02-architecture-technique.md` | Architecture NestJS/Next.js/PostgreSQL/Docker, modules, flux, i18n, PDF, fichiers, ADR. | Architectes, dev |
| `mizan-03-modele-de-donnees.md` | Modèle relationnel, schéma Prisma de référence, contraintes, index, audit, migrations. | Backend, DBA |
| `mizan-04-api-rest.md` | Conventions, catalogue des endpoints, payloads, erreurs, pagination, idempotence. | Backend, frontend, intégration |
| `mizan-05-securite-rbac.md` | Rôles, codes de permission, matrice, workflow de validation, sécurité, audit. | Sécurité, backend, QA |
| `mizan-06-devops-docker.md` | Dockerfiles, compose, variables, CI/CD, sauvegardes, exploitation. | DevOps, backend |
| `mizan-07-backlog-plan-recette.md` | Épics, user stories, critères d'acceptation, sprints, tests, recette, risques. | PO, équipe, QA |

---

## 3. Échelle de priorité

| Priorité | Définition |
|---|---|
| **P1** | Indispensable à la version 1 multi-agent bilingue. |
| **P2** | Nécessaire à l'efficacité opérationnelle, version 2. |
| **P3** | Extension, version ultérieure. |
| **HP** | Hors périmètre. |

---

## 4. Glossaire

| Terme | Définition |
|---|---|
| **Parc** | Ensemble des lieux et compteurs d'eau gérés par la municipalité. |
| **Lieu** | Site physique (marché, stade, jardin, administration) pouvant porter un ou plusieurs compteurs. |
| **Compteur** | Dispositif de mesure rattaché à un lieu, identifié par un code interne et un numéro SONEDE. |
| **Relevé** | Lecture d'index à une date donnée, réelle ou estimée. |
| **Période de facturation** | Intervalle de référence (mois, trimestre, semestre) rattaché à un exercice. |
| **Facture** | Document financier comprenant eau, assainissement, redevances fixes et autres frais. |
| **Assainissement** | Redevance ONAS ajoutée à la facture d'eau ; peut être exonérée selon la catégorie ou le statut. |
| **Rapprochement** | Comparaison entre la quantité facturée et la quantité réellement relevée, valorisée en dinars. |
| **Écart** | Différence entre facturé et réel ; peut être un excès (faux positif) ou un déficit. |
| **Alerte assainissement** | Signalement d'une redevance potentiellement indue. |
| **Courrier** | Correspondance administrative liée à un compteur, une facture, une alerte ou un écart. |
| **Exercice** | Année comptable, ouverte ou clôturée. |
| **RBAC** | Contrôle d'accès basé sur les rôles et permissions. |
| **BFF** | Backend-for-frontend : routes Next.js qui encapsulent l'appel à l'API et gèrent les cookies. |

---

## 5. Hypothèses de travail

1. Une seule organisation est gérée : la municipalité de Tataouine. Pas de multi-tenant.
2. Le volume cible est de l'ordre de 500 compteurs, 50 000 factures par an et 50 utilisateurs.
3. Les agents disposent d'un navigateur récent et d'une connexion réseau.
4. Les documents officiels sont générés en PDF A4 ; la signature reste manuscrite.
5. Les données historiques 2024–2026 du MVP seront reprises après nettoyage.
6. Les tarifs sont paramétrables par catégorie et par exercice ; la grille par tranches est prévue en P2.
7. Les montants sont en dinars tunisiens, à trois décimales.
8. La langue française est la langue de référence de l'interface et des documents par défaut.

---

## 6. Points ouverts à arbitrer pendant la réalisation

| Point | Impact | Proposition |
|---|---|---|
| Politique de mot de passe | Sécurité | 12 caractères minimum, complexité, expiration optionnelle. |
| Durée de conservation | Conformité | Factures 10 ans, audit 5 ans, corbeille 90 jours — à valider avec la direction. |
| Validation des relevés | Workflow | Optionnelle en V1, obligatoire en V2. |
| Signature électronique | Juridique | Hors périmètre V1. |
| Reprise des données | Migration | Fournir un fichier CSV normalisé et un script d'import. |
| Hébergement | Exploitation | Serveur municipal ou cloud souverain ; à trancher avant mise en production. |

---

## 7. Prochaine étape

1. Valider ce dossier et les arbitrages du document 01.
2. Basculer sur l'agent d'implémentation pour créer le monorepo, le schéma Prisma et le squelette NestJS/Next.js.
3. Démarrer le Sprint 0 (socle technique) puis le Sprint 1 (authentification et RBAC).

> Les documents ci-dessus sont des documents de conception. Aucun code n'a été créé dans le dépôt du projet.
