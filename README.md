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
| 2 | Référentiels lieux/compteurs, fiche bilingue | livré |
| 3 | Relevés, périodes, création de factures | livré — relevés/périodes avec filtres, création de factures, tarif auto, brouillon/soumission |
| 4 | Validation obligatoire, cycle de vie, exports, tableau de bord | livré — séparation créateur/validateur, paiements, litiges/annulations/avoirs, fiche imprimable, export CSV FR/AR, dashboard comparatif/filtres |
| 5 | Assainissement, rapprochement | livré — modules API (règles, alertes auto/manuelles, totaux, écarts), pages FR/AR, actions |
| 6 | Rapports, documents officiels, correspondances | livré — rapports (synthèse, génération), correspondances (modèles, courriers, envoi), pages FR/AR, tests |
| 7 | Exercices, corbeille, anomalies, carte | livré — exercices, tarifs, corbeille, anomalies, paramètres, sauvegardes (export/contrôle), carte Leaflet |
| 8 | Durcissement, CI, tests, UAT | en cours (code livré) — en-têtes sécurité, santé 503, accessibilité, CI GitHub Actions, tests API/Web ; recette UAT Docker à exécuter |

### Avancement du sprint 2 — 8 décembre 2026

Le registre du parc permet de consulter, rechercher, filtrer, créer et modifier les lieux et compteurs.
Les changements de statut et d'affectation sont historisés, avec motif et auteur ; les mises à jour
concurrentes des compteurs sont contrôlées par version. La fiche compteur bilingue réunit les données
du lieu, les coordonnées, les historiques et les totaux disponibles, et peut être imprimée. Le sprint 2
est considéré comme livré (code + tests unitaires).

### Avancement des sprints 3 et 4 — 8 décembre 2026

API et interface complètes pour les relevés, périodes, factures et tableau de bord :
- Relevés : filtres combinables (compteur, période, recherche) et raccourci vers la facturation ; détection d'incohérences
- Périodes : création, modification, clôture et réouverture contrôlées (chevauchements et exercices clôturés)
- Factures : calcul automatique selon la grille tarifaire active, création en brouillon ou soumission directe, cycle de vie complet (`draft` → `to_verify` → `validated` → `partially_paid`/`paid`/`disputed`/`cancelled`/`credit_note`) avec motif obligatoire sur les transitions sensibles et séparation créateur/validateur
- Paiements : enregistrement des paiements partiels ou complets, calcul du reste dû et historique
- Exports et impression : filtres combinables sur `/invoices`, export CSV localisé FR/AR respectant les filtres, fiche facture imprimable bilingue (`/invoices/[id]/print`)
- Assainissement : création automatique d'alerte lors de la facturation d'une catégorie exonérée
- Tableau de bord : filtres année/catégorie, comparaison annuelle (N vs N-1), économies d'assainissement et export CSV localisé

Le sprint 3 et le sprint 4 sont livrés côté code et tests unitaires (API : 21 suites / 120 tests ; Web : 6 tests i18n/formats). La recette métier sur pile Docker reste à exécuter.

### Avancement du sprint 5 — 8 décembre 2026

Module assainissement (E7) et rapprochement (E8) livrés côté API et interface :

- Paramétrage des règles d'exonération (création, modification, activation) et suivi des alertes
  (création manuelle, mise à jour de statut, montants réclamés/obtenus/remboursés, totaux)
- Rapprochement : calcul des écarts par compteur (quantité facturée vs réelle, prix moyen, écart en dinars),
  seuil de matérialité, validation, régularisation et réclamation d'écarts

Le sprint 5 est considéré comme livré (code + tests unitaires).

### Avancement du sprint 6 — 8 décembre 2026

Modules rapports (E10) et correspondances (E11) livrés côté API et interface :

- Rapports : indicateurs de synthèse (factures, volumes, assainissement, rapprochement), génération
  d'un document numéroté dans le registre, page FR/AR avec bouton de génération
- Correspondances : modèles bilingues FR/AR, création de courriers liés à un compteur/facture/alerte/écart,
  envoi avec événement et journal d'audit, pages liste/détail/nouveau

Le sprint 6 est considéré comme livré (code + tests unitaires).

### Avancement du sprint 7 — 8 décembre 2026

Administration (E12) et cartographie (E13) livrées :

- Exercices : création, clôture et réouverture contrôlée, avec journal d'audit
- Tarifs : grille par catégorie/exercice (prix au m³, taux d'assainissement, redevance fixe,
  période de validité), création, modification et suppression
- Corbeille : liste des compteurs, lieux, relevés et factures supprimés, restauration et purge tracées
- Anomalies : rapport des doublons, orphelins, incohérences de factures et traductions manquantes
- Paramètres : organisation (nom FR/AR, langue, devise), préfixes de numérotation, seuils de
  rapprochement et sécurité (tentatives, verrouillage)
- Sauvegardes : export JSON des données métier (sans mots de passe), contrôle de cohérence d'un
  fichier avant restauration et historique des exports
- Cartographie : API `/map/meters` et `/map/places`, page Leaflet + OpenStreetMap avec marqueurs
  colorés par état, recherche et filtres, mise à jour des coordonnées (`map.update`)

Procédure de sauvegarde/restauration : l'export JSON sert de sauvegarde logique et de contrôle
d'intégrité ; la restauration complète d'une base reste une opération d'infrastructure
(`pg_dump`/`pg_restore`) documentée dans le runbook d'exploitation.

Le sprint 7 est considéré comme livré (code + tests unitaires).

### Avancement du sprint 8 — 8 décembre 2026

Durcissement et préparation de la recette :

- En-têtes de sécurité web (nosniff, frame DENY, referrer, permissions, HSTS et CSP en production)
- Santé : `GET /health/ready` renvoie 503 lorsque la base est indisponible
- Accessibilité : lien d'évitement, navigation étiquetée, pages 404 et erreur bilingues
- Recette : scénarios UAT-01 à UAT-18 consignés dans `docs/mizan-08-recette-uat.md`
  avec préconditions, étapes et points ouverts

Les tests d'intégration (Testcontainers), E2E (Playwright), performance (k6) et sécurité (ZAP)
restent à exécuter sur un environnement disposant de Docker.

### Sécurité — rappel

- Les jetons sont stockés dans des cookies `httpOnly` posés par le BFF Next.js.
- Chaque endpoint vérifie la permission côté API ; le masquage dans l'interface n'est jamais
  une mesure de sécurité.
- Le créateur d'une facture ne pourra jamais valider sa propre facture (sprint 4).
- Toute action sensible est journalisée dans `audit_logs`.
