# Mizan — DevOps, Docker et exploitation

**Version** : 1.0
**Cible** : environnements local, recette et production reproductibles.

---

## 1. Prérequis

| Outil | Version |
|---|---|
| Docker Engine | 27+ |
| Docker Compose | v2 |
| Node.js | 22 LTS (pour le développement hors conteneur) |
| pnpm | 9+ |
| Git | 2.40+ |

---

## 2. Fichiers Docker

### 2.1 API NestJS

```dockerfile
# infra/docker/api.Dockerfile
FROM node:22-bookworm-slim AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/
COPY packages/config/package.json packages/config/
RUN pnpm install --frozen-lockfile

FROM deps AS build
COPY . .
RUN pnpm --filter api prisma generate
RUN pnpm --filter api build
RUN pnpm --filter api deploy --prod /prod/api

FROM node:22-bookworm-slim AS runner
RUN apt-get update && apt-get install -y --no-install-recommends \
    chromium openssl ca-certificates fonts-noto-core fonts-noto-color-emoji \
    && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
WORKDIR /app
COPY --from=build /prod/api ./
COPY --from=build /app/apps/api/prisma ./prisma
COPY --from=build /app/apps/api/templates ./templates
USER node
EXPOSE 3001
CMD ["node", "dist/main.js"]
```

> Les polices Tajawal/Inter sont embarquées dans les templates ou copiées dans l'image pour garantir le rendu arabe.

### 2.2 Web Next.js

```dockerfile
# infra/docker/web.Dockerfile
FROM node:22-bookworm-slim AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
COPY packages/config/package.json packages/config/
RUN pnpm install --frozen-lockfile

FROM deps AS build
COPY . .
RUN pnpm --filter web build

FROM node:22-bookworm-slim AS runner
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build /app/apps/web/public ./apps/web/public
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
```

`next.config.js` doit définir `output: 'standalone'`.

---

## 3. Docker Compose

### 3.1 Développement

```yaml
# infra/compose/compose.dev.yaml
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: mizan
      POSTGRES_USER: mizan
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-mizan_dev}
    ports: ["5432:5432"]
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U mizan -d mizan"]
      interval: 5s
      timeout: 5s
      retries: 10

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]
    volumes:
      - redisdata:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 10

  minio:
    image: minio/minio:latest
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: ${S3_ACCESS_KEY:-mizan}
      MINIO_ROOT_PASSWORD: ${S3_SECRET_KEY:-mizan_secret}
    ports: ["9000:9000", "9001:9001"]
    volumes:
      - miniodata:/data

  api:
    build:
      context: ../..
      dockerfile: infra/docker/api.Dockerfile
    command: pnpm --filter api start:dev
    env_file: ../../.env
    environment:
      DATABASE_URL: postgresql://mizan:${POSTGRES_PASSWORD:-mizan_dev}@db:5432/mizan?schema=public
      REDIS_URL: redis://redis:6379
      S3_ENDPOINT: http://minio:9000
    volumes:
      - ../../apps/api:/app/apps/api
      - ../../packages:/app/packages
    ports: ["3001:3001"]
    depends_on:
      db: { condition: service_healthy }
      redis: { condition: service_healthy }

  web:
    build:
      context: ../..
      dockerfile: infra/docker/web.Dockerfile
    command: pnpm --filter web dev
    env_file: ../../.env
    environment:
      API_INTERNAL_URL: http://api:3001
      NEXT_PUBLIC_APP_URL: http://localhost:3000
    volumes:
      - ../../apps/web:/app/apps/web
      - ../../packages:/app/packages
    ports: ["3000:3000"]
    depends_on: [api]

volumes:
  pgdata:
  redisdata:
  miniodata:
```

### 3.2 Production

```yaml
# infra/compose/compose.prod.yaml
services:
  db:
    image: postgres:16-alpine
    restart: unless-stopped
    env_file: ../../.env
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U mizan -d mizan"]
      interval: 10s
      timeout: 5s
      retries: 10

  redis:
    image: redis:7-alpine
    restart: unless-stopped
    command: ["redis-server", "--appendonly", "yes"]
    volumes:
      - redisdata:/data

  minio:
    image: minio/minio:latest
    restart: unless-stopped
    command: server /data --console-address ":9001"
    env_file: ../../.env
    volumes:
      - miniodata:/data

  api:
    image: ghcr.io/ORG/mizan-api:${TAG:-latest}
    restart: unless-stopped
    env_file: ../../.env
    depends_on:
      db: { condition: service_healthy }
      redis: { condition: service_started }
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://localhost:3001/api/v1/health/live').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
      interval: 30s
      timeout: 5s
      retries: 5

  web:
    image: ghcr.io/ORG/mizan-web:${TAG:-latest}
    restart: unless-stopped
    env_file: ../../.env
    depends_on: [api]

  proxy:
    image: caddy:2-alpine
    restart: unless-stopped
    ports: ["80:80", "443:443"]
    volumes:
      - ./proxy/Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
      - caddy_config:/config
    depends_on: [web, api]

volumes:
  pgdata:
  redisdata:
  miniodata:
  caddy_data:
  caddy_config:
```

**Caddyfile**

```
mizan.tataouine.tn {
  encode zstd gzip
  handle /api/* {
    reverse_proxy api:3001
  }
  handle {
    reverse_proxy web:3000
  }
}
```

---

## 4. Variables d'environnement

```bash
# Général
NODE_ENV=production
API_PORT=3001
WEB_PORT=3000
APP_URL=https://mizan.tataouine.tn
DEFAULT_LOCALE=fr
SUPPORTED_LOCALES=fr,ar

# Base de données
DATABASE_URL=postgresql://mizan:CHANGE_ME@db:5432/mizan?schema=public
POSTGRES_DB=mizan
POSTGRES_USER=mizan
POSTGRES_PASSWORD=CHANGE_ME

# Redis
REDIS_URL=redis://redis:6379

# JWT / cookies
JWT_ACCESS_SECRET=CHANGE_ME_64_CHARS
JWT_REFRESH_SECRET=CHANGE_ME_64_CHARS
JWT_ACCESS_TTL=900
JWT_REFRESH_TTL=604800
COOKIE_SECRET=CHANGE_ME
COOKIE_SECURE=true

# Stockage objet
S3_ENDPOINT=http://minio:9000
S3_REGION=us-east-1
S3_BUCKET=mizan
S3_ACCESS_KEY=CHANGE_ME
S3_SECRET_KEY=CHANGE_ME
S3_FORCE_PATH_STYLE=true

# PDF
PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
PDF_MAX_CONCURRENCY=2

# Email (P2)
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
MAIL_FROM=

# Observabilité
LOG_LEVEL=info
SENTRY_DSN=

# Sauvegardes
BACKUP_DIR=/backups
BACKUP_RETENTION_DAYS=30
```

> `.env` n'est jamais versionné. Fournir `.env.example` sans secrets.

---

## 5. Commandes de développement

```bash
# Installation
pnpm install

# Base locale
pnpm --filter api prisma migrate dev
pnpm --filter api prisma db seed

# Développement
pnpm dev

# Qualité
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e

# Build
pnpm build
```

### 5.1 Migrations

```bash
# Nouvelle migration
pnpm --filter api prisma migrate dev --name add_invoice_validation

# Production
pnpm --filter api prisma migrate deploy
```

- Migration exécutée avant le démarrage de l'API.
- En production : sauvegarde préalable et fenêtre de maintenance si nécessaire.
- Aucune migration destructive sans validation.

### 5.2 Seed

```bash
pnpm --filter api prisma db seed
```

Crée les rôles, permissions, catégories, règles, modèles de courriers, exercice courant et compte administrateur initial.

---

## 6. CI/CD

### 6.1 Pipeline GitHub Actions

```yaml
name: ci
on:
  push:
    branches: [main, develop]
  pull_request:

jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with: { version: 9 }
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm typecheck
      - run: pnpm test
      - run: pnpm --filter api prisma validate

  build:
    needs: quality
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: docker/setup-buildx-action@v3
      - uses: docker/build-push-action@v6
        with:
          context: .
          file: infra/docker/api.Dockerfile
          push: false
          tags: mizan-api:test
      - uses: aquasecurity/trivy-action@master
        with:
          image-ref: mizan-api:test
          severity: HIGH,CRITICAL
          exit-code: "1"
```

### 6.2 Déploiement

- Images publiées sur GHCR avec le tag du commit.
- Déploiement par `docker compose pull && docker compose up -d`.
- Migrations exécutées dans un service one-shot ou au démarrage de l'API.
- Rollback : redéployer le tag précédent.
- Environnements GitHub : `staging` (automatique), `production` (validation manuelle).

---

## 7. Sauvegardes et restauration

### 7.1 Sauvegarde

```bash
#!/usr/bin/env bash
set -euo pipefail
STAMP=$(date +%F_%H%M)
mkdir -p "$BACKUP_DIR"
docker compose -f infra/compose/compose.prod.yaml exec -T db \
  pg_dump -U mizan -Fc mizan > "$BACKUP_DIR/mizan_$STAMP.dump"
docker run --rm -v mizan_miniodata:/data -v "$BACKUP_DIR":/backup \
  alpine tar czf "/backup/minio_$STAMP.tar.gz" -C /data .
find "$BACKUP_DIR" -type f -mtime +30 -delete
```

- Exécution quotidienne via cron ou sidecar.
- Copie hors site (autre serveur ou stockage objet).
- Chiffrement de la sauvegarde.
- Journalisation du résultat.

### 7.2 Restauration

```bash
docker compose -f infra/compose/compose.prod.yaml stop api web
docker compose -f infra/compose/compose.prod.yaml exec -T db \
  pg_restore -U mizan -d mizan --clean --if-exists < backup.dump
docker compose -f infra/compose/compose.prod.yaml start api web
```

- Test de restauration mensuel sur un environnement isolé.
- Vérification des totaux et des dernières factures.
- Documenter la date, le fichier et l'opérateur.

### 7.3 Export applicatif et contrôle

L'écran **Sauvegardes** (`/backups`) expose un export JSON des données métier (hors mots de passe)
via `GET /backups/export` et un contrôle de cohérence via `POST /backups/validate` :

1. Télécharger l'instantané JSON depuis l'écran (permission `backups.manage`).
2. Contrôler le fichier (version, date, compteurs déclarés vs lignes) avant toute manipulation.
3. Conserver le fichier avec la sauvegarde `pg_dump` ; l'export applicatif ne remplace pas la
   restauration d'infrastructure de la section 7.2, il sert de sauvegarde logique et de vérification.
4. Toute export est journalisé (`backup.exported`) dans le journal d'audit.

---

## 8. Supervision et logs

| Élément | Mise en œuvre |
|---|---|
| Logs | JSON structuré sur stdout, collecté par Docker. |
| Santé | `/api/v1/health/live`, `/api/v1/health/ready`. |
| Erreurs | Sentry (optionnel), alerte sur 5xx. |
| Métriques | Prometheus `/metrics` (optionnel), Grafana. |
| Disponibilité | Sonde externe sur `/health/ready`. |
| Sauvegardes | Alerte si le job échoue. |
| Sécurité | Alerte sur pics 401/403 et verrouillages. |

**Rétention des logs** : 30 jours minimum, 90 jours recommandé.

---

## 9. Runbook d'exploitation

### 9.1 Première installation

1. Cloner le dépôt et créer `.env`.
2. Générer les secrets JWT et cookies.
3. `docker compose -f infra/compose/compose.prod.yaml up -d db redis minio`.
4. `pnpm --filter api prisma migrate deploy`.
5. `pnpm --filter api prisma db seed`.
6. Démarrer `api`, `web`, `proxy`.
7. Vérifier `/health/ready`.
8. Se connecter avec l'admin initial et changer le mot de passe.
9. Créer les comptes agents et désigner les validateurs.
10. Tester une sauvegarde.

### 9.2 Mise à jour

1. Sauvegarde.
2. `docker compose pull`.
3. `prisma migrate deploy`.
4. `docker compose up -d`.
5. Vérifier la santé et les logs.
6. En cas d'échec : rollback image + restauration si migration destructive.

### 9.3 Rotation des secrets

1. Générer de nouveaux secrets.
2. Mettre à jour `.env`.
3. Redémarrer l'API (les sessions existantes sont invalidées).
4. Vérifier les connexions.

### 9.4 Incident base de données

1. Arrêter l'API.
2. Diagnostiquer (`pg_isready`, logs, espace disque).
3. Restaurer la dernière sauvegarde si nécessaire.
4. Redémarrer et vérifier les données.
5. Documenter l'incident.

---

## 10. Checklist de mise en production

- [ ] `.env` complet et secrets robustes.
- [ ] TLS actif et redirection HTTP.
- [ ] Migrations appliquées.
- [ ] Seed exécuté, admin initial changé.
- [ ] Au moins deux validateurs créés.
- [ ] Sauvegarde quotidienne planifiée et testée.
- [ ] Health checks verts.
- [ ] Logs et alertes configurés.
- [ ] Limites mémoire et CPU définies.
- [ ] Accès SSH restreint.
- [ ] Procédure de rollback documentée.
- [ ] Recette UAT validée.
