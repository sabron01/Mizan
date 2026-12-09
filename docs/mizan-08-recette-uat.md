# Mizan — Recette UAT et durcissement (sprint 8)

**Version** : 1.0
**Date** : 8 décembre 2026
**Périmètre** : version candidate (M4), scénarios UAT du backlog, contrôles de durcissement.

## 1. Environnement de recette

| Élément | Valeur |
|---|---|
| API | `http://localhost:3001/api/v1` (docs : `/api/docs`) |
| Web | `http://localhost:3000` |
| Base | PostgreSQL via `infra/compose/compose.dev.yaml` |
| Comptes | `admin@tataouine.tn`, `responsable@tataouine.tn`, `technique@tataouine.tn`, `financier@tataouine.tn`, `secretariat@tataouine.tn`, `lecture@tataouine.tn` |
| Mot de passe | `Mizan@2026!+` |

Si les comptes de recette préexistants n'acceptent pas ce mot de passe, les restaurer explicitement
sur la base locale avant de reprendre UAT-01 :

```powershell
$env:SEED_RESET_DEMO_PASSWORDS = 'true'
pnpm db:seed
Remove-Item Env:\SEED_RESET_DEMO_PASSWORDS
```

Cette option remet aussi à zéro les compteurs de tentatives/verrouillages des comptes seedés ; elle
n'est pas activée par un `pnpm db:seed` ordinaire.

> État au 8 décembre 2026 : la pile Docker locale (PostgreSQL, Redis, Mailpit) est disponible,
> l'API et le web démarrent, et les contrôles de lecture ci-dessous ont été faits. La recette
> fonctionnelle complète reste à exécuter. La migration a confirmé qu'aucun changement de schéma
> n'était en attente ; Prisma a ensuite rencontré une erreur Windows `EPERM` pendant la
> régénération locale de son moteur. Le seed a abouti.

### Vérifications techniques du 8 décembre 2026

| Vérification | Résultat | Observation |
|---|---|---|
| `GET /health/live` et `GET /health/ready` | OK | API disponible, base déclarée opérationnelle |
| Page web `/fr/login` | OK | HTTP 200, titre Mizan et formulaire de connexion présents |
| Lectures API factures, relevés, périodes, tarifs, KPI/séries, synthèse et carte | OK | Requêtes authentifiées avec le compte administrateur ; une ligne demandée pour les listes |
| Connexion des six comptes de démonstration | Connexion OK | Les six connexions acceptent le mot de passe documenté après restauration explicite des comptes ; la vérification des menus et actions par rôle reste à faire (UAT-01 non clôturé). |
| Scénarios UAT métier | À faire | Les opérations d'écriture, exports et contrôles par rôle ne sont pas encore validés. |

## 2. Scénarios UAT

Statuts : `À faire`, `OK`, `KO`, `Bloqué`. Consigner la date, l'opérateur et la preuve (capture,
identifiant d'enregistrement) dans la dernière colonne.

| ID | Scénario | Préconditions | Étapes clés | Résultat attendu | Statut | Observations |
|---|---|---|---|---|---|---|
| UAT-01 | Connexion avec chaque rôle | Comptes seed | Se connecter successivement avec les 6 comptes | Menus et actions conformes à la matrice RBAC | KO | 09/12/2026 : connexion web réussie pour les 6 comptes. Le menu « Carte » manque pour l'agent financier alors que la matrice du document 05 accorde `map.read` à ce rôle ; `ROLE_DEFAULT_PERMISSIONS.finance_agent` ne contient pas cette permission. Actions API non vérifiées. |
| UAT-02 | Agent financier tente de valider une facture | Facture « à vérifier » | Ouvrir la facture en tant que financier | Bouton absent ; `POST /invoices/:id/validate` refusé (403) | À faire | |
| UAT-03 | Création de facture par l'agent financier | Relevé et période ouverts | Créer une facture | Statut « à vérifier », totaux eau + assainissement + fixes corrects | À faire | |
| UAT-04 | Validation par le responsable | Facture « à vérifier » créée par un autre | Valider | Statut « validée », validateur et date enregistrés | À faire | |
| UAT-05 | Le créateur tente de valider sa facture | Facture créée par le responsable | Valider avec le même compte | Refus `SELF_VALIDATION_FORBIDDEN` | À faire | |
| UAT-06 | Modification d'une facture validée | Facture validée | Tenter une modification | Refus ; annulation/avoir seulement | À faire | |
| UAT-07 | Bascule FR → AR | Session ouverte | Changer la langue | Interface RTL, libellés arabes, données intactes | À faire | 09/12/2026 : bascule vers `/ar/dashboard` réussie ; `lang=ar`, `dir=rtl`, navigation et titres en arabe. La comparaison des données FR/AR reste à consigner. |
| UAT-08 | Génération PDF FR/AR/bilingue | Facture validée | Générer les trois variantes | Rendu correct, montants et dates localisés | À faire | PDF à valider par un arabophone |
| UAT-09 | Alerte assainissement → réclamation → remboursement | Alerte ouverte | Traiter jusqu'à clôture | Statuts et montants suivis | À faire | |
| UAT-10 | Écart de rapprochement → régularisation | Écart détecté | Régulariser | Facture liée créée, écart clôturé | À faire | |
| UAT-11 | Clôture d'exercice | Exercice ouvert | Clôturer puis tenter une création | Création bloquée ; réouverture tracée | À faire | |
| UAT-12 | Consultation du journal d'audit | Actions réalisées | Ouvrir `/audit` | Actions et avant/après retrouvés | À faire | |
| UAT-13 | Filtre + export de factures | Plusieurs factures | Filtrer puis exporter | Export limité au filtre, en-têtes localisés | À faire | |
| UAT-14 | Placement d'un compteur sur la carte | Compteur sans coordonnées | Renseigner la position depuis la fiche | Position enregistrée et visible sur `/map` | À faire | |
| UAT-15 | Cycle de vie d'un courrier | Modèle disponible | Brouillon → envoyé → réponse → clôturé | Numéro unique, événements historisés | À faire | |
| UAT-16 | Modification concurrente | Deux sessions sur le même compteur | Enregistrer deux fois | Conflit signalé, aucune perte silencieuse | À faire | |
| UAT-17 | Sauvegarde et restauration | Sauvegarde `pg_dump` + export JSON | Restaurer sur environnement isolé | Données restaurées, totaux identiques | À faire | Voir `docs/mizan-06-devops-docker.md` §7 |
| UAT-18 | Recherche et navigation bilingues | Données FR/AR | Rechercher dans les deux langues | Résultats corrects | À faire | |

## 3. Durcissement livré (sprint 8)

| Mesure | Mise en œuvre |
|---|---|
| En-têtes de sécurité web | `next.config.ts` : `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, HSTS et CSP en production |
| En-têtes API | `helmet` activé dans `apps/api/src/main.ts`, CORS restreint à `WEB_URL` |
| Limitation de débit | `ThrottlerModule` global (240 req/min) + 10 req/min sur `POST /auth/login` |
| Verrouillage de compte | Compteur d'échecs et verrouillage paramétrables (`security.*`) |
| Santé | `GET /health/live` (liveness) et `GET /health/ready` (503 si la base est indisponible) |
| Accessibilité | Lien d'évitement vers le contenu principal, `aria-label` sur la navigation, pages 404/erreur bilingues |
| Séparation des tâches | Contrôles créateur/validateur côté service et tests dédiés |
| Audit | Actions sensibles journalisées (factures, exercices, tarifs, corbeille, sauvegardes) |

## 4. Performance

Un scénario k6 est fourni dans `perf/k6/smoke.js` pour mesurer les lectures critiques
(listes compteurs/factures, KPI et séries du tableau de bord, carte, synthèse rapports) :

```bash
API_BASE_URL=http://localhost:3001/api/v1 \
MIZAN_EMAIL=lecture@tataouine.tn MIZAN_PASSWORD='Mizan@2026!+' \
k6 run perf/k6/smoke.js
```

Sous PowerShell :

```powershell
$env:API_BASE_URL = 'http://localhost:3001/api/v1'
$env:MIZAN_EMAIL = 'lecture@tataouine.tn'
$env:MIZAN_PASSWORD = 'Mizan@2026!+'
k6 run perf/k6/smoke.js
```

Seuils : taux d'erreur < 1 %, p95 < 800 ms, montée de 5 à 20 utilisateurs virtuels.
À exécuter sur l'environnement de recette avec le jeu de données de démonstration
(36 compteurs, 186 factures, 3 exercices).

## 5. Points ouverts connus

- La recette UAT métier complète, les tests d'intégration Supertest/Testcontainers et les tests
  E2E Playwright restent à exécuter. Les vérifications API de cette page sont des contrôles de
  disponibilité et de lecture, pas un remplacement des scénarios métier.
- La restauration réelle repose sur `pg_restore` ; l'export JSON applicatif sert de sauvegarde
  logique et de contrôle d'intégrité, pas de mécanisme de restauration complet.
- Le rendu PDF arabe doit être validé visuellement par un arabophone (UAT-08).
- Les tests de performance k6 et le scan ZAP restent à lancer sur l'environnement de recette.
