# Mizan — Gestion du parc d'eau de la municipalité de Tataouine

Plateforme multi-agent bilingue (français / arabe) pour la gestion des compteurs d'eau, des
factures, des redevances d'assainissement et du rapprochement des relevés.

- **API** : NestJS 11 + Prisma 6 + PostgreSQL 16
- **Web** : Next.js 15 (App Router) + next-intl + Tailwind CSS
- **Infra** : Docker Compose (PostgreSQL, Redis, MinIO, Mailpit)

La documentation de conception est dans [`docs/`](./docs).

---

## Prérequis

| Outil | Version |
|---|---|
| Node.js | 22 LTS |
| pnpm | 10+ |
| Docker | 27+ (avec Compose v2) |

## Démarrage rapide

```bash
# 1. Dépendances
pnpm install

# 2. Variables d'environnement
cp .env.example .env

# 3. Services d'infrastructure (PostgreSQL, Redis, Mailpit)
pnpm infra:up

# MinIO (stockage objet, optionnel au sprint 1) :
# docker compose -f infra/compose/compose.dev.yaml --profile storage up -d

# 4. Base de données : schéma + jeu de démonstration
pnpm db:migrate
pnpm db:seed

# 5. Lancer l'API et le web
pnpm dev
```

- Web : http://localhost:3000 → redirection vers `/fr/login`
- API : http://localhost:3001/api/v1
- Documentation OpenAPI : http://localhost:3001/api/docs
- Console MinIO : http://localhost:9001
- Boîte mail de test : http://localhost:8025

### Comptes de démonstration

Mot de passe commun : `Mizan@2026!+`

| Email | Rôle |
|---|---|
| `admin@tataouine.tn` | Administrateur |
| `responsable@tataouine.tn` | Responsable de service |
| `technique@tataouine.tn` | Agent technique |
| `financier@tataouine.tn` | Agent financier |
| `secretariat@tataouine.tn` | Secrétariat |
| `lecture@tataouine.tn` | Lecture / Direction |

> Ces comptes sont créés uniquement pour le développement et la recette.
> Le compte `admin@tataouine.tn` doit changer son mot de passe à la première connexion.
> Changez tous les mots de passe avant toute mise en production.

## Structure

```
apps/
  api/      API NestJS (auth, RBAC, audit, tableau de bord)
  web/      Interface Next.js (FR/AR, RTL)
packages/
  shared/   Permissions, rôles, schémas Zod, formats
  config/   Configuration TypeScript partagée
infra/
  compose/  compose.dev.yaml (infra seule) · compose.prod.yaml (stack complète)
  docker/   Dockerfiles API et web
docs/       Dossier de conception (8 documents)
```

## Commandes utiles

```bash
pnpm dev                # API + web en watch (charge .env à la racine)
pnpm build              # build complet (turbo)
pnpm typecheck          # vérification TypeScript
pnpm db:generate        # régénérer le client Prisma
pnpm db:migrate         # créer/appliquer une migration en développement
pnpm db:deploy          # appliquer les migrations (recette/production)
pnpm db:seed            # rôles, permissions, comptes, données de démonstration
pnpm db:reset           # réinitialise la base et rejoue le seed (développement)
pnpm db:studio          # Prisma Studio
pnpm infra:up|down      # services Docker locaux
pnpm infra:prod         # stack complète (db, redis, minio, api, web, Caddy)
pnpm infra:prod:down
```

## Déploiement (Docker Compose)

1. Renseigner `.env` : secrets JWT, `POSTGRES_PASSWORD`, `S3_*`, `MIZAN_DOMAIN` et
   `WEB_URL` (URL publique, par exemple `https://mizan.tataouine.tn`).
2. Lancer `pnpm infra:prod`.
3. Caddy publie le web et l'API sur les ports 80/443 et obtient le certificat TLS.
4. Les migrations Prisma sont appliquées automatiquement au démarrage de l'API.

> En production, `DATABASE_URL` est surchargée dans `compose.prod.yaml` pour pointer
> vers le service `db` (et non `localhost`).

## Avancement

| Sprint | Contenu | État |
|---|---|---|
| 0 | Monorepo, Docker, Prisma, seed, CI de base | livré |
| 1 | Authentification, RBAC, audit, comptes, tableau de bord, i18n | livré |
| 2 | Référentiels lieux/compteurs, fiche bilingue | en cours — API du parc et registre bilingue livrés ; édition détaillée à terminer |
| 3 | Relevés, périodes, création de factures | à venir |
| 4 | Validation obligatoire, cycle de vie, exports | à venir |
| 5 | Assainissement, rapprochement | à venir |
| 6 | Rapports, documents officiels, correspondances | à venir |
| 7 | Exercices, corbeille, anomalies, carte | à venir |
| 8 | Durcissement, performance, UAT | à venir |

### Avancement du sprint 2 — 2 décembre 2026

Le registre du parc permet de consulter les lieux et compteurs, de créer un lieu ou un compteur,
et de changer l'état d'un compteur. L'API fournit aussi la recherche, la pagination, la modification,
la suppression logique, l'historique des états et la mise à jour des coordonnées GPS. Les changements
d'état sont historisés et les mises à jour concurrentes des compteurs sont contrôlées par version.

La suite du sprint porte sur les formulaires de modification détaillée et les fiches bilingues
imprimables. Les relevés, périodes et la création de factures restent au sprint 3.

### Sécurité — rappel

- Les jetons sont stockés dans des cookies `httpOnly` posés par le BFF Next.js.
- Chaque endpoint vérifie la permission côté API ; le masquage dans l'interface n'est jamais
  une mesure de sécurité.
- Le créateur d'une facture ne pourra jamais valider sa propre facture (sprint 4).
- Toute action sensible est journalisée dans `audit_logs`.
