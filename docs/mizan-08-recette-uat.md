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

---

## 6. Recette fonctionnelle complémentaire — SONEDE v1.0

> Ces scénarios complètent UAT-01 à UAT-18. Ils sont **à exécuter** ; aucun résultat n'est présumé acquis par leur inscription dans le plan de recette. Les exemples de tarifs sont fictifs et servent uniquement à vérifier la formule.

| ID | Scénario | Préconditions et étapes | Résultat attendu | Statut | Observations / preuve |
|---|---|---|---|---|---|
| UAT-19 | Calendrier individuel trimestriel | Créer un calendrier compteur : mois de départ janvier, cycle 3 mois ; consulter les périodes attendues. | Jan–Mars, Avr–Juin, Juil–Sept, Oct–Déc. | À faire | |
| UAT-20 | Cycle traversant deux années | Définir décembre comme mois de départ, cycle 3 mois. | Décembre–Février est généré avec les bonnes années civiles. | À faire | |
| UAT-21 | Historisation du calendrier | Modifier le mois ou le cycle avec une date d'effet future ; relire les périodes passées et futures. | Historique conservé ; la nouvelle règle ne s'applique qu'à partir de la date d'effet. | À faire | |
| UAT-22 | Facture manquante | Laisser expirer une période attendue sans facture ; appliquer le délai par défaut de 30 jours. | Alerte à partir du lendemain du délai (J+31 dans l'exemple) ; aucune alerte active dupliquée. | À faire | |
| UAT-23 | Facture sans nouvel index | Enregistrer une facture avec `readingType=no_new_index`, sans index courant. | Facture provisoire ; index non inventé ; absence d'actualisation signalable. | À faire | |
| UAT-24 | Facture sans quantité | Enregistrer une facture avec quantité m³ inconnue et montant d'eau renseigné. | Quantité stockée NULL, pas zéro ; montant conservé ; facture provisoire. | À faire | |
| UAT-25 | Conservation des quantités | Enregistrer une quantité SONEDE, puis calculer la quantité réelle lors d'une lecture ultérieure. | `billedConsumptionM3` reste inchangée ; `actualConsumptionM3` est distincte. | À faire | |
| UAT-26 | Séquence entre lectures réelles | Enregistrer une lecture réelle de départ, des factures intermédiaires et une facture de clôture avec nouvelle lecture réelle. | Le rapprochement inclut toutes les factures, y compris la facture de clôture ; volume réel = index final − index initial. | À faire | |
| UAT-27 | Règle hybride, quantités intermédiaires connues | Dans une séquence, saisir les quantités provisoires connues puis une lecture réelle de clôture. | Quantités intermédiaires SONEDE conservées ; solde réel affecté à la facture de clôture. | À faire | |
| UAT-28 | Règle hybride, quantité inconnue | Inclure une facture intermédiaire sans quantité. | Résultat en vérification manuelle ; aucune répartition automatique de la quantité inconnue. | À faire | |
| UAT-29 | Changement tarifaire sans index intermédiaire | Faire traverser à la séquence deux périodes de validité tarifaire sans lecture réelle intermédiaire. | Contrôle manuel ; aucune ventilation arbitraire de la consommation entre tarifs. | À faire | |
| UAT-30 | Tarif par palier non marginal | Configurer seuils 20/40/70 m³ et prix 0,200/0,500/0,800 DT ; calculer une facture de 50 m³. | Palier atteint : 0,800 DT/m³ appliqué aux 50 m³ ; montant = 40,000 DT. | À faire | Valeurs fictives de test. |
| UAT-31 | Priorité des grilles tarifaires | Affecter une grille au compteur et une autre à sa catégorie ; tester aussi l'absence de grille. | Grille compteur prioritaire ; sinon grille catégorie ; sinon pas de calcul automatique et anomalie. | À faire | |
| UAT-32 | Statut d'assainissement par compteur | Tester successivement Applicable, Exonéré et À vérifier sur des factures de périodes correspondantes. | Applicable : frais présents ; Exonéré : frais absents ; À vérifier : contrôle manuel. | À faire | |
| UAT-33 | Changement d'assainissement en cours de période | Changer le statut avec une date d'effet comprise dans la période couverte par une facture. | Anomalie de vérification manuelle ; aucune proratisation automatique. | À faire | |
| UAT-34 | Workflow de résolution d'anomalie | Agent analyse, commente et soumet ; responsable approuve puis refaire avec rejet. | Approbation : clôture ; rejet : retour à l'agent ; auteur, date et commentaire de chaque étape historisés. | À faire | |

### Contrôles transverses SONEDE

- Le rapprochement financier additionne exclusivement les montants de consommation d'eau ; les lignes assainissement, taxes/redevances, frais fixes et autres prestations sont exclues.
- Les écarts de montant sont des anomalies à examiner et non des erreurs automatiquement confirmées.
- Les tarifs sont historisés ; le calcul est indépendant pour chaque facture.
- Les périodes de consommation peuvent chevaucher deux exercices comptables sans être découpées artificiellement.
- Les données manquantes restent NULL et entraînent une vérification manuelle lorsque leur absence empêche un calcul fiable.

