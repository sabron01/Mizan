# Mizan — Architecture technique

**Version** : 1.0
**Stack** : NestJS · Next.js · PostgreSQL · Docker
**Objectif** : architecture client-serveur exploitable en local, en recette et en production, avec rôles, audit et bilingualisme.

---

## 1. Vue d'ensemble

```mermaid
flowchart LR
  U[Utilisateur<br/>navigateur] -->|HTTPS| W[Next.js<br/>App Router + BFF]
  W -->|REST /api/v1<br/>JWT| A[NestJS API]
  A -->|Prisma| P[(PostgreSQL 16)]
  A -->|BullMQ| R[(Redis)]
  A -->|S3 API| S[(MinIO / S3)]
  A -->|HTML vers PDF| C[Chromium/Puppeteer]
  W -->|Leaflet tiles| T[OpenStreetMap / Esri]
  A -->|SMTP| M[Serveur mail]
```

**Principes**

1. **API centrale** : toutes les règles métier, permissions et validations vivent dans NestJS. Le frontend ne décide jamais seul.
2. **BFF Next.js** : les tokens ne sont jamais exposés au JavaScript du navigateur ; ils sont stockés dans des cookies httpOnly.
3. **PostgreSQL = source de vérité** : aucun état métier critique dans le navigateur.
4. **Docker dès le départ** : environnements reproductibles, migrations et sauvegardes intégrées.
5. **Bilingue par conception** : les libellés de référence sont stockés en FR et AR ; les documents sont générés dans la langue demandée.

---

## 2. Stack retenue

| Couche | Technologie | Version cible | Justification |
|---|---|---|---|
| Runtime | Node.js LTS | 22.x | Support long, écosystème NestJS/Next.js. |
| API | NestJS | 11.x | Modules, guards, injection de dépendances, OpenAPI. |
| Langage | TypeScript | 5.x | Typage partagé front/back. |
| ORM | Prisma | 6.x | Schéma lisible, migrations, typage généré. |
| Base | PostgreSQL | 16.x | Transactions, JSONB, index, fiabilité. |
| Cache / files | Redis + BullMQ | 7.x | Files PDF, imports, notifications, tâches planifiées. |
| Web | Next.js | 15.x (App Router) | Rendu serveur, routing localisé, BFF. |
| UI | React + Tailwind CSS + shadcn/ui | 19.x | Composants accessibles, RTL via utilitaires logiques. |
| Données front | TanStack Query + TanStack Table | dernières | Cache serveur, tableaux filtrables. |
| Formulaires | React Hook Form + Zod | dernières | Validation partagée avec l'API. |
| Graphiques | Chart.js (react-chartjs-2) | 4.x | Continuité avec le MVP. |
| Cartographie | Leaflet + react-leaflet | 1.9.x | Continuité avec le MVP. |
| i18n | next-intl (front) + nestjs-i18n (API) | dernières | FR/AR, messages, RTL. |
| PDF | Puppeteer + templates HTML | dernières | Rendu fidèle arabe/français, en-têtes officiels. |
| Fichiers | MinIO (S3 compatible) | dernière | Pièces jointes, PDF archivés. |
| Conteneurs | Docker + Docker Compose | 27.x | Développement et production. |
| Reverse proxy | Caddy ou Nginx | dernières | TLS automatique, routage. |
| CI/CD | GitHub Actions | – | Lint, tests, build, images, scan. |
| Tests | Jest, Supertest, Testcontainers, Playwright | dernières | Unitaires, intégration, E2E. |

---

## 3. Organisation du dépôt (monorepo)

```
mizan/
├─ apps/
│  ├─ api/                    # NestJS
│  │  ├─ prisma/
│  │  │  ├─ schema.prisma
│  │  │  ├─ migrations/
│  │  │  └─ seed.ts
│  │  ├─ src/
│  │  │  ├─ main.ts
│  │  │  ├─ app.module.ts
│  │  │  ├─ common/           # guards, filtres, pipes, décorateurs
│  │  │  ├─ config/
│  │  │  ├─ modules/
│  │  │  └─ templates/        # modèles HTML PDF (fr, ar, bilingue)
│  │  └─ test/
│  └─ web/                    # Next.js
│     ├─ src/
│     │  ├─ app/
│     │  │  ├─ [locale]/
│     │  │  │  ├─ (auth)/login/
│     │  │  │  ├─ (app)/dashboard/
│     │  │  │  ├─ (app)/meters/
│     │  │  │  ├─ (app)/invoices/
│     │  │  │  ├─ (app)/sanitation/
│     │  │  │  ├─ (app)/reconciliation/
│     │  │  │  ├─ (app)/reports/
│     │  │  │  ├─ (app)/correspondences/
│     │  │  │  ├─ (app)/map/
│     │  │  │  └─ (app)/admin/
│     │  │  └─ api/           # routes BFF (auth, proxy)
│     │  ├─ components/
│     │  ├─ features/
│     │  ├─ lib/
│     │  └─ messages/         # fr.json, ar.json
│     └─ middleware.ts
├─ packages/
│  ├─ shared/                 # types, schémas Zod, constantes, permissions
│  └─ config/                 # eslint, tsconfig, tailwind partagés
├─ infra/
│  ├─ docker/
│  │  ├─ api.Dockerfile
│  │  ├─ web.Dockerfile
│  │  └─ proxy/
│  └─ compose/
│     ├─ compose.dev.yaml
│     └─ compose.prod.yaml
├─ docs/                      # documentation projet (à reprendre du dossier de plan)
├─ .github/workflows/
├─ package.json
├─ pnpm-workspace.yaml
└─ turbo.json
```

**Outillage** : pnpm workspaces + Turborepo, ESLint + Prettier, Husky + lint-staged, commitlint.

---

## 4. Backend NestJS

### 4.1 Modules

| Module | Responsabilités |
|---|---|
| `auth` | Login, refresh, logout, mot de passe, sessions. |
| `users` | Comptes, profils, rôles utilisateur, désactivation. |
| `roles` | Rôles, permissions, matrice. |
| `permissions` | Catalogue des permissions, guard. |
| `audit` | Journal d'audit, consultation, export. |
| `settings` | Paramètres organisation, seuils, préfixes, langue par défaut. |
| `exercises` | Exercices, ouverture, clôture, réouverture. |
| `periods` | Périodes de facturation. |
| `categories` | Catégories de lieux, exonérations. |
| `places` | Lieux, doublons, historique. |
| `meters` | Compteurs, statuts, cycle de vie, positions. |
| `readings` | Relevés, contrôles, imports (P2). |
| `tariffs` | Tarifs par catégorie et exercice. |
| `invoices` | Factures, lignes, calcul, cycle de vie, validation, export. |
| `sanitation` | Règles, alertes, statuts, montants. |
| `reconciliation` | Calcul des cycles, écarts, actions. |
| `dashboard` | KPI et séries. |
| `reports` | Rapports, documents, registre, PDF. |
| `correspondences` | Modèles, courriers, événements, PDF. |
| `files` | Upload, stockage, téléchargement, métadonnées. |
| `notifications` | Notifications internes (P2). |
| `health` | Liveness/readiness. |

### 4.2 Couches

```
Controller → DTO (Zod) → Service → Repository (Prisma) → PostgreSQL
                 ↑
          Guards (JWT, permissions)
          Interceptors (audit, locale, logging)
          Filters (erreurs RFC 7807)
```

- **Controllers** : HTTP uniquement, pas de logique métier.
- **Services** : règles métier, transactions, calculs.
- **Repositories** : accès Prisma, requêtes paginées.
- **DTO** : schémas Zod partagés via `packages/shared`.
- **Guards** : `JwtAuthGuard`, `PermissionsGuard`.
- **Interceptors** : audit, locale, corrélation de requête.
- **Filters** : format d'erreur unique et localisé.

### 4.3 Sécurité applicative

- `helmet`, CORS restreint, limitation de débit (`@nestjs/throttler`).
- Validation stricte et rejet des champs inconnus.
- Requêtes Prisma paramétrées.
- Cookies httpOnly, `secure`, `sameSite=lax`.
- Contrôle de permission sur **chaque** endpoint.
- Audit des actions sensibles dans une transaction métier.

### 4.4 Documentation API

- OpenAPI généré (`@nestjs/swagger`) exposé sur `/api/docs`.
- Schémas Zod réutilisés pour les DTO.
- Collection Postman/Bruno générée depuis OpenAPI.

---

## 5. Frontend Next.js

### 5.1 Routage et rendu

- App Router, segment `[locale]` : `/fr/...` et `/ar/...`.
- `/` redirige vers `/fr`.
- Les pages protégées sont sous `(app)` avec layout authentifié.
- Les pages de liste utilisent des composants serveur pour le premier chargement, puis TanStack Query pour les interactions.
- Les formulaires sont client-side avec React Hook Form + Zod.

### 5.2 BFF et authentification

```mermaid
sequenceDiagram
  participant B as Navigateur
  participant W as Next.js BFF
  participant A as NestJS API
  B->>W: POST /api/auth/login (email, mot de passe)
  W->>A: POST /api/v1/auth/login
  A-->>W: accessToken + refreshToken
  W-->>B: Set-Cookie httpOnly (at, rt) + profil
  B->>W: GET /fr/invoices
  W->>A: GET /api/v1/invoices (Bearer at)
  A-->>W: données
  W-->>B: page rendue
  Note over W,A: Si l'access token expire, le BFF appelle /auth/refresh et rejoue la requête.
```

- Les tokens ne sont **jamais** accessibles au JavaScript client.
- Le middleware Next.js vérifie la présence du cookie de session pour les routes protégées.
- L'API reste la seule autorité pour les permissions.
- Déconnexion : suppression des cookies + révocation du refresh token.

### 5.3 Structure des écrans

| Écran | Contenu principal |
|---|---|
| Connexion | Email, mot de passe, langue, erreurs localisées. |
| Tableau de bord | KPI, filtres exercice/catégorie, courbe, actions rapides. |
| Compteurs | Liste, filtres, fiche, édition, carte, historique. |
| Factures | Liste, filtres, création, détail, validation, export. |
| Assainissement | Alertes, règles, statuts, montants, actions. |
| Rapprochement | Cycles, écarts, seuil, actions. |
| Rapports | Générateur, aperçu, PDF, registre. |
| Correspondances | Modèles, éditeur, aperçu, suivi, journal. |
| Carte | Marqueurs, filtres, placement, édition. |
| Administration | Utilisateurs, rôles, exercices, tarifs, paramètres, corbeille, audit. |

### 5.4 Design system et RTL

- Tailwind CSS avec propriétés logiques (`ms-`, `me-`, `ps-`, `pe-`, `text-start`, `text-end`).
- `dir="rtl"` sur `<html>` lorsque la locale est `ar`.
- Police : Inter pour le français, Tajawal pour l'arabe.
- Composants shadcn/ui adaptés aux deux sens.
- Formats : `Intl.DateTimeFormat` et `Intl.NumberFormat` selon la locale.
- Les montants restent en chiffres occidentaux et trois décimales.

---

## 6. Stratégie de bilingualisme

### 6.1 Messages d'interface

- `apps/web/messages/fr.json` et `ar.json`.
- Clés typées, contrôle CI des clés manquantes.
- Français = locale par défaut et fallback.
- Sélecteur de langue dans l'en-tête et la page de connexion.

### 6.2 Données de référence

- Colonnes `label_fr` (obligatoire) et `label_ar` (obligatoire pour les données système, recommandée pour les données créées).
- Repli sur le français si l'arabe manque, avec indicateur dans l'administration.
- Les noms propres, adresses et notes ne sont pas traduits automatiquement.
- Les champs officiels (objet et corps de courrier) existent en `_fr` et `_ar`.

### 6.3 Documents

- Templates HTML par type de document et par langue.
- Un template bilingue peut afficher deux colonnes ou deux sections.
- Puppeteer rend le HTML en PDF avec les polices embarquées.
- Les montants et dates sont formatés selon la langue du document.
- Les documents sont archivés dans le stockage objet et référencés dans le registre.

---

## 7. Génération PDF

```mermaid
sequenceDiagram
  participant W as Web
  participant A as API
  participant Q as BullMQ
  participant P as Puppeteer
  participant S as Stockage
  W->>A: POST /reports/comprehensive/pdf
  A->>A: Vérifie permission + paramètres
  A->>Q: Enfile le job (payload + locale)
  A-->>W: 202 + jobId
  Q->>P: Rendu HTML → PDF
  P->>S: Enregistre le fichier
  P->>A: Met à jour le registre
  W->>A: GET /reports/jobs/{jobId}
  A-->>W: statut + URL signée
```

- Petit document : génération synchrone avec timeout.
- Rapport complet ou lot : génération asynchrone.
- Templates échappent les données utilisateur (pas d'injection HTML).
- Les PDF sont conservés selon la politique de rétention.

---

## 8. Fichiers et pièces jointes

- Upload via `POST /files` (multipart), taille max 10 Mo.
- Types autorisés : PDF, JPEG, PNG, WebP, CSV, XLSX.
- Stockage S3/MinIO, clé `{entity}/{yyyy}/{mm}/{uuid}`.
- Métadonnées en base : nom original, MIME, taille, checksum, uploader.
- Téléchargement via URL signée courte.
- Analyse antivirus recommandée en production (ClamAV).
- Suppression logique, purge selon rétention.

---

## 9. Files d'attente et tâches planifiées

| Job | Déclencheur | Usage |
|---|---|---|
| `pdf.generate` | Demande utilisateur | Rapports, courriers, fiches. |
| `import.process` | Upload CSV/XLSX (P2) | Validation, intégration, rapport. |
| `notifications.dispatch` | Événement | Notifications internes (P2). |
| `invoices.reminders` | Cron quotidien (P2) | Impayés et échéances. |
| `backup.database` | Cron quotidien | Dump PostgreSQL. |
| `anomalies.scan` | Cron hebdomadaire | Rapport d'anomalies. |
| `trash.purge` | Cron quotidien | Purge après 90 jours. |

---

## 10. Environnements

| Environnement | Usage | Données |
|---|---|---|
| `local` | Développement | Seed de démonstration. |
| `staging` | Recette, UAT | Copie anonymisée ou jeu de test. |
| `production` | Exploitation | Données réelles, sauvegardes. |

- Configuration par variables d'environnement, jamais de secret dans le code.
- Migrations appliquées automatiquement en recette, contrôlées en production.
- Journalisation JSON, niveau configurable.
- Health checks : `/health/live`, `/health/ready`.

---

## 11. Décisions d'architecture (ADR)

| Réf. | Décision | Raison | Conséquence |
|---|---|---|---|
| ADR-01 | Monorepo pnpm + Turborepo | Partager types, schémas et configurations. | Outillage initial plus lourd. |
| ADR-02 | Prisma | Productivité, migrations, typage. | Moins de contrôle SQL fin que TypeORM. |
| ADR-03 | BFF Next.js | Protéger les tokens, simplifier le front. | Un proxy supplémentaire à maintenir. |
| ADR-04 | RBAC en base | Matrice modifiable sans redéploiement. | Cache des permissions à invalider. |
| ADR-05 | Puppeteer pour le PDF | Rendu arabe/français fidèle. | Image Docker plus lourde, Chromium à sécuriser. |
| ADR-06 | MinIO/S3 | Pièces jointes et PDF hors base. | Service supplémentaire à sauvegarder. |
| ADR-07 | BullMQ/Redis | Découpler les traitements longs. | Service supplémentaire à exploiter. |
| ADR-08 | Français par défaut | Langue de travail principale. | L'arabe doit être maintenu à parité. |
| ADR-09 | Pas de cloisonnement des données | Décision métier : tout le parc. | Contrôle d'accès par action uniquement. |
| ADR-10 | Validation obligatoire | Fiabilité comptable. | Il faut au moins deux validateurs. |

---

## 12. Risques techniques et parades

| Risque | Impact | Parade |
|---|---|---|
| Rendu PDF arabe incorrect | Documents inutilisables | Tests de rendu, polices embarquées, validation visuelle. |
| Permissions contournées | Fuite ou fraude | Guards serveur, tests d'autorisation, revue de code. |
| Conflits de modification | Écrasement de données | Version optimiste, verrouillage en validation. |
| Croissance des PDF | Stockage saturé | Rétention, compression, archivage. |
| Dépendance à Chromium | Image lourde | Image dédiée, limites mémoire, cache. |
| Migration des données MVP | Perte ou doublons | Mapping, dry-run, rapport d'erreurs, sauvegarde. |
| Absence de second validateur | Blocage des factures | Désigner au moins deux validateurs dès le lancement. |
| Sauvegardes non testées | Perte définitive | Test de restauration mensuel. |
