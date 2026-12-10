# Mizan — Backlog, plan de livraison et recette

**Version** : 1.0
**Périmètre** : version 1 (P1), multi-agent, bilingue FR/AR, validation obligatoire.

**État d'exécution au 8 décembre 2026** : sprints 0 à 7 livrés côté code et tests unitaires ; sprint 8 livré côté durcissement, CI et tests API/Web, recette UAT Docker à exécuter.

### État d'exécution

| Sprint | État observé | Avancement |
|---|---|---|
| 0 | Livré | Socle monorepo, Docker, Prisma, migrations et seed disponibles. |
| 1 | Livré | Authentification, garde des permissions, gestion des comptes et rôles, audit, tableau de bord, FR/AR. |
| 2 | Livré | API et interface bilingue : recherche, filtres, création et édition ; historique des statuts et affectations ; fiche imprimable avec historiques et totaux. |
| 3 | Livré | Relevés (filtres, saisie, incohérences, lien facturation), périodes de facturation, création de factures (brouillon/soumission, tarif auto). |
| 4 | Livré | Validation obligatoire (séparation créateur/validateur), cycle de vie complet (paiements, litiges, annulation, avoir avec motif), filtres + export CSV FR/AR, fiche imprimable, dashboard comparatif annuel + filtres + export. |
| 5 | Livré | Assainissement (règles, alertes automatiques et manuelles, totaux) et rapprochement (écarts, seuil, validation, régularisation, réclamation). |
| 6 | Livré | Rapports (indicateurs, génération, registre) et correspondances (modèles, courriers liés, envoi). |
| 7 | Livré | Administration complète (exercices, tarifs, corbeille, anomalies, paramètres, sauvegardes export/contrôle) et cartographie (API `/map`, carte Leaflet, filtres, mise à jour des coordonnées). |
| 8 | En cours (code livré) | Durcissement (en-têtes, santé 503, accessibilité), CI GitHub Actions (`.github/workflows/ci.yml`), tests API (21 suites, 120 tests) et Web (6 tests i18n/formats). Recette UAT, E2E, performance et sécurité à exécuter sur environnement Docker. |

Les marges restent planifiées. La présence d'un écran ou d'un modèle de données ne signifie pas que le parcours métier associé est terminé.

---

## 1. Équipe et hypothèses

| Rôle | Charge |
|---|---|
| Product Owner | 50 % |
| Développeur backend NestJS | 100 % |
| Développeur frontend Next.js | 100 % |
| Développeur fullstack | 100 % |
| QA / recette | 50 % |
| DevOps | 20 % |

- Sprints de 2 semaines.
- Vélocité initiale estimée : 25–30 points par sprint.
- Total P1 estimé : ~250 points, soit 9 à 10 sprints, avec marge de 15 %.
- Les estimations sont indicatives et seront recalibrées après le Sprint 0.

---

## 2. Épics et user stories

### E1 — Socle technique et CI (13 pts)

| ID | Story | Critères d'acceptation |
|---|---|---|
| E1.1 | En tant que développeur, je veux un monorepo pnpm avec API, web et packages partagés. | `pnpm install`, `pnpm build`, `pnpm test` fonctionnent. |
| E1.2 | Je veux un environnement Docker local complet. | `docker compose up` démarre db, redis, minio, api, web ; health checks verts. |
| E1.3 | Je veux une CI qui bloque les régressions. | Lint, typecheck, tests, Prisma validate et build passent sur PR. |
| E1.4 | Je veux un schéma Prisma initial et un seed. | Migrations appliquées ; rôles, permissions et admin créés. |

### E2 — Authentification, rôles et audit (21 pts)

| ID | Story | Critères d'acceptation |
|---|---|---|
| E2.1 | En tant qu'agent, je veux me connecter et me déconnecter. | Cookies httpOnly ; session persistante ; déconnexion révoque le refresh token. |
| E2.2 | En tant qu'administrateur, je veux créer et gérer les comptes. | Création, désactivation, réinitialisation, changement de rôle. |
| E2.3 | Je veux attribuer des rôles et ajuster les permissions. | La matrice est modifiable ; les effets sont immédiats. |
| E2.4 | En tant que système, je veux refuser toute action non autorisée. | Tests : finance ne valide pas ; lecteur ne crée pas ; admin seul gère les comptes. |
| E2.5 | Je veux un journal d'audit consultable. | Auteur, action, entité, avant/après, date, IP. |
| E2.6 | Je veux une séparation des tâches. | Le créateur d'une facture ne peut pas la valider ; erreur explicite. |
| E2.7 | Je veux une politique de mot de passe et un verrouillage. | 12 caractères, verrouillage après 5 échecs, changement forcé à la première connexion. |

### E3 — Bilingualisme FR/AR (21 pts)

| ID | Story | Critères d'acceptation |
|---|---|---|
| E3.1 | En tant qu'utilisateur, je veux choisir ma langue. | FR/AR, changement immédiat, préférence persistée. |
| E3.2 | Je veux une interface entièrement traduite. | Aucune clé manquante en FR ou AR. |
| E3.3 | Je veux un affichage RTL correct en arabe. | Tableaux, formulaires, menus et PDF alignés. |
| E3.4 | Je veux des référentiels bilingues. | Catégories, statuts et motifs avec libellés FR/AR. |
| E3.5 | Je veux des documents FR, AR ou bilingues. | Même contenu, rendu correct dans les trois modes. |
| E3.6 | Je veux des exports dans ma langue. | CSV/PDF avec en-têtes localisés. |
| E3.7 | Je veux des formats de dates et montants corrects. | Montants DT à 3 décimales ; dates localisées. |

### E4 — Référentiels lieux et compteurs (21 pts)

| ID | Story | Critères d'acceptation |
|---|---|---|
| E4.1 | Je veux gérer les lieux indépendamment des compteurs. | Un lieu peut exister sans compteur et porter plusieurs compteurs. |
| E4.2 | Je veux gérer les compteurs. | Code, numéro SONEDE, statut, dates, GPS, notes. |
| E4.3 | Je veux un contrôle d'unicité. | Doublons de code ou de numéro SONEDE refusés. |
| E4.4 | Je veux un historique des statuts. | Ancien/nouveau statut, motif, auteur, date. |
| E4.5 | Je veux une fiche compteur bilingue. | Fiche imprimable avec identité, historique et totaux. |
| E4.6 | Je veux rechercher et filtrer le parc. | Recherche texte, catégorie, statut, présence GPS. |

### E5 — Relevés et périodes (13 pts)

| ID | Story | Critères d'acceptation |
|---|---|---|
| E5.1 | Je veux gérer les exercices et périodes. | Création, ouverture, clôture ; périodes rattachées. |
| E5.2 | Je veux saisir un relevé. | Date, index précédent/courant, quantité calculée, agent, note. |
| E5.3 | Je veux détecter les relevés incohérents. | Index décroissant, écart nul, doublon signalés. |
| E5.4 | Je veux consulter les relevés par compteur. | Liste chronologique et lien vers les factures. |

### E6 — Factures et validation (34 pts)

| ID | Story | Critères d'acceptation |
|---|---|---|
| E6.1 | Je veux créer une facture avec calcul automatique. | Lignes eau/assainissement/fixes ; total recalculé. |
| E6.2 | Je veux contrôler la cohérence. | Total = somme des lignes ; montants positifs ; échéance ≥ date. |
| E6.3 | Je veux un cycle de vie complet. | Brouillon, à vérifier, validée, contestée, partiellement payée, payée, annulée, avoir. |
| E6.4 | Je veux une validation obligatoire. | Seul un autre agent habilité valide ; le contenu de la facture validée devient immuable. |
| E6.5 | Je veux suivre l'échéance et le reste dû. | Échéance, paiement, montant payé, reste dû affichés. |
| E6.6 | Je veux un historique des corrections. | Auteur, date, motif, avant/après. |
| E6.7 | Je veux filtrer et exporter les factures. | Filtres combinables ; export du résultat. |
| E6.8 | Je veux contester ou annuler avec motif. | Statut mis à jour ; motif obligatoire ; audit. |

### E7 — Assainissement (21 pts)

| ID | Story | Critères d'acceptation |
|---|---|---|
| E7.1 | Je veux paramétrer les règles d'exonération. | Catégorie, statut, motif ; activation/désactivation. |
| E7.2 | Je veux des alertes automatiques. | Création/mise à jour à la création de facture. |
| E7.3 | Je veux traiter une alerte. | Statuts à examiner, contestée, remboursée, rejetée. |
| E7.4 | Je veux suivre les montants. | Réclamé, obtenu, remboursé, date de clôture. |
| E7.5 | Je veux créer une réclamation depuis une alerte. | Courrier brouillon prérempli et lié. |

### E8 — Rapprochement (21 pts)

| ID | Story | Critères d'acceptation |
|---|---|---|
| E8.1 | Je veux calculer les cycles par compteur. | Quantité facturée, réelle, écart m³, prix moyen, écart DT. |
| E8.2 | Je veux un seuil de matérialité. | Écarts sous le seuil ignorés ; seuil paramétrable. |
| E8.3 | Je veux classifier les écarts. | Conforme, excès, déficit, en attente, anomalie. |
| E8.4 | Je veux persister et valider un écart. | Statut, validateur, date. |
| E8.5 | Je veux régulariser un écart. | Facture de régularisation liée, statut `regularized`. |
| E8.6 | Je veux réclamer un écart. | Courrier lié, statut `claimed`. |

### E9 — Tableau de bord (13 pts)

| ID | Story | Critères d'acceptation |
|---|---|---|
| E9.1 | Je veux des KPI synthétiques. | Compteurs, factures, quantité, assainissement, montant. |
| E9.2 | Je veux des indicateurs de performance. | Taux de recouvrement, reste dû, validations en attente, économies. |
| E9.3 | Je veux des comparaisons annuelles. | Valeur et pourcentage. |
| E9.4 | Je veux filtrer et exporter. | Exercice, catégorie, période ; export. |

### E10 — Rapports et documents (21 pts)

| ID | Story | Critères d'acceptation |
|---|---|---|
| E10.1 | Je veux générer le rapport complet. | Sections synthèse, annuel, sectoriel, assainissement, rapprochement, inventaire, recommandations. |
| E10.2 | Je veux choisir la période. | Mois, trimestre, semestre, exercice, plage de dates. |
| E10.3 | Je veux choisir la langue. | FR, AR ou bilingue ; rendu correct. |
| E10.4 | Je veux un registre des documents. | Numéro unique, type, date, auteur, fichier. |
| E10.5 | Je veux télécharger et archiver. | PDF stocké, URL signée, téléchargement tracé. |

### E11 — Correspondances (21 pts)

| ID | Story | Critères d'acceptation |
|---|---|---|
| E11.1 | Je veux des modèles bilingues. | Objet et corps FR/AR, variables automatiques. |
| E11.2 | Je veux créer un courrier lié à un dossier. | Compteur, facture, alerte ou écart. |
| E11.3 | Je veux un cycle de vie. | Brouillon, envoyé, réponse reçue, clôturé. |
| E11.4 | Je veux une numérotation automatique. | `CORR-2026-0001`, sans réutilisation. |
| E11.5 | Je veux générer le PDF officiel. | En-tête, objet, corps, pièces jointes, signature. |
| E11.6 | Je veux un registre recherchable. | Filtres statut, date, destinataire, dossier. |

### E12 — Administration et qualité (21 pts)

| ID | Story | Critères d'acceptation |
|---|---|---|
| E12.1 | Je veux gérer les exercices. | Ouverture, clôture, réouverture contrôlée. |
| E12.2 | Je veux une corbeille. | Restauration et purge tracées. |
| E12.3 | Je veux un rapport d'anomalies. | Doublons, orphelins, incohérences, traductions manquantes. |
| E12.4 | Je veux sauvegarder et restaurer. | Export/import contrôlé ; procédure documentée. |
| E12.5 | Je veux paramétrer l'organisation. | Nom, logo, adresse, langue par défaut, seuils, préfixes. |
| E12.6 | Je veux paramétrer les tarifs. | Catégorie, exercice, prix/m³, taux d'assainissement, redevance fixe. |

### E13 — Cartographie (8 pts)

| ID | Story | Critères d'acceptation |
|---|---|---|
| E13.1 | Je veux voir les compteurs sur une carte. | Marqueurs colorés par statut, filtres catégorie/statut. |
| E13.2 | Je veux modifier une position. | Placement par clic ou saisie GPS ; permission `map.update`. |
| E13.3 | Je veux rechercher une adresse. | Recherche Nominatim, recentrage. |

### E14 — P2 : efficacité opérationnelle

- Notifications internes et file de tâches.
- Imports CSV/XLSX avec simulation.
- Pièces jointes et gestion documentaire.
- Relances d'impayés et échéancier.
- Grille tarifaire par tranches.
- Tournées et affectation.
- Objectifs budgétaires et alertes de dérive.
- Modèles de rapports paramétrables et versionnement.
- Registre complet des courriers et pièces externes.
- Fusion de doublons, aide contextuelle, recherche bilingue.

### E15 — P3 : extensions

- Délégation de droits, équipes et hiérarchie.
- Mise en page bilingue configurable, traduction assistée.
- Paiements partiels et lettrage.
- Relevé terrain avec photo.
- Tableau de bord personnalisable, export cartographique.
- Signature électronique interne, archivage légal, tutoriels.

---

## 3. Plan de sprints

| Sprint | Durée | Contenu | Livrable |
|---|---|---|---|
| **Sprint 0** | 1 semaine | Monorepo, Docker, CI, Prisma, seed, squelette auth. | Environnement local opérationnel. |
| **Sprint 1** | 2 semaines | E2 : auth, RBAC, audit, comptes, séparation des tâches. | Connexion et permissions effectives. |
| **Sprint 2** | 2 semaines | E3 + E4 : i18n FR/AR, référentiels, fiches bilingues. | Parc consultable et éditable en FR/AR. |
| **Sprint 3** | 2 semaines | E5 + E6.1–E6.3 : relevés, périodes, création et calcul de facture. | Factures créées avec totaux. |
| **Sprint 4** | 2 semaines | E6.4–E6.8 + E9 : validation obligatoire, cycle de vie, export, dashboard v1. | Factures validées et pilotage initial. |
| **Sprint 5** | 2 semaines | E7 + E8 : assainissement, rapprochement, actions. | Alertes et écarts traités. |
| **Sprint 6** | 2 semaines | E10 + E11 : rapports bilingues, registre, courriers. | Documents officiels et suivi. |
| **Sprint 7** | 2 semaines | E12 + E13 : exercices, corbeille, anomalies, paramètres, carte. | Administration complète. |
| **Sprint 8** | 2 semaines | Durcissement, performance, sécurité, accessibilité, UAT. | Version candidate. |
| **Marge** | 2 semaines | Corrections UAT, documentation, déploiement. | Mise en production. |

**Jalons**

- **M1 (fin Sprint 2)** : socle multi-agent bilingue + référentiels.
- **M2 (fin Sprint 4)** : facturation avec validation obligatoire.
- **M3 (fin Sprint 6)** : contrôle assainissement, rapprochement, rapports, courriers.
- **M4 (fin Sprint 8)** : version candidate prête pour UAT.
- **M5** : mise en production.

### État d'avancement — 8 décembre 2026

Les sprints 0 à 7 sont livrés côté code et tests unitaires : relevés filtrables avec lien vers la
facturation, périodes de facturation, cycle de vie complet des factures (brouillon, soumission,
validation séparée, paiements partiels/complets, contestation, annulation, avoir avec motif),
filtres et export CSV localisé FR/AR, fiche imprimable bilingue, alerte d'assainissement automatique
sur catégorie exonérée et tableau de bord avec comparatif annuel, économies et filtres.
Le sprint 8 dispose du durcissement sécurité, du workflow CI (`.github/workflows/ci.yml`), des tests
API (21 suites, 120 tests) et Web (6 tests i18n/formats). Les scénarios UAT (`UAT-01` à `UAT-18`),
les tests d'intégration/E2E et les tests de performance/sécurité restent à exécuter sur
l'environnement Docker de recette.

---

## 4. Definition of Ready

Une story est prête si :

- Le besoin et la valeur métier sont décrits.
- Les critères d'acceptation sont testables.
- Les maquettes ou règles d'interface sont disponibles.
- Les dépendances sont identifiées.
- Les permissions et la langue sont précisées.
- L'estimation est faite.

## 5. Definition of Done

- Code revu et mergé.
- Tests unitaires et d'intégration passants.
- Tests E2E des parcours critiques.
- Traductions FR/AR complètes.
- Permissions vérifiées côté API et UI.
- Audit en place pour les actions sensibles.
- Documentation mise à jour.
- Déployé en recette et validé par le PO.
- Aucun bug bloquant ou majeur ouvert.

---

## 6. Stratégie de tests

| Niveau | Outil | Couverture |
|---|---|---|
| Unitaire | Jest | Services, calculs, règles de gestion, guards. |
| Intégration | Supertest + Testcontainers | API + PostgreSQL, transactions, permissions. |
| E2E | Playwright | Connexion, factures, validation, PDF, langue. |
| Contrat | OpenAPI | Schémas et réponses. |
| Performance | k6 | Listes, dashboard, génération PDF. |
| Sécurité | Trivy, ZAP, tests d'autorisation | Dépendances, endpoints, rôles. |
| Accessibilité | axe-core | Écrans principaux. |
| Recette | Scénarios UAT | Validation métier. |

### 6.1 Jeux de données

- Jeu de démonstration : 36 compteurs, 186 factures, 3 exercices.
- Jeu de recette : cas limites (index inversé, montant incohérent, doublon, alerte, écart).
- Jeu de performance : 500 compteurs, 50 000 factures.

### 6.2 Critères d'entrée en recette

- Build déployé en staging.
- Migrations et seed exécutés.
- Comptes de test pour chaque rôle.
- Scénarios UAT disponibles.

### 6.3 Critères de sortie

- 100 % des scénarios P1 passés.
- Aucun bug critique ou majeur.
- Les bugs mineurs sont documentés et planifiés.
- Performance conforme aux cibles.
- Sauvegarde/restauration testées.

---

## 7. Scénarios de recette (UAT)

| ID | Scénario | Résultat attendu |
|---|---|---|
| UAT-01 | Connexion avec chaque rôle. | Menus et actions conformes à la matrice. |
| UAT-02 | Agent financier tente de valider une facture. | Action absente et refusée par l'API. |
| UAT-03 | Création d'une facture par l'agent financier. | Statut « à vérifier », totaux corrects. |
| UAT-04 | Validation par le responsable. | Statut « validée », validateur et date enregistrés. |
| UAT-05 | Le créateur tente de valider sa facture. | Refus `SELF_VALIDATION_FORBIDDEN`. |
| UAT-06 | Modification d'une facture validée. | Refus ; seule annulation/avoir possible. |
| UAT-07 | Bascule FR → AR. | Interface RTL, libellés arabes, données intactes. |
| UAT-08 | Génération d'un PDF en FR, AR et bilingue. | Rendu correct, montants et dates localisés. |
| UAT-09 | Alerte d'assainissement → réclamation → remboursement. | Statuts et montants suivis jusqu'à clôture. |
| UAT-10 | Écart de rapprochement → régularisation. | Facture liée créée, écart clôturé. |
| UAT-11 | Clôture d'exercice. | Création/modification bloquée ; réouverture tracée. |
| UAT-12 | Consultation du journal d'audit. | Actions et avant/après retrouvés. |
| UAT-13 | Filtre + export de factures. | Export limité au filtre, en-têtes localisés. |
| UAT-14 | Placement d'un compteur sur la carte. | Position enregistrée et visible. |
| UAT-15 | Cycle de vie d'un courrier. | Brouillon → envoyé → réponse → clôturé, numéro unique. |
| UAT-16 | Modification concurrente. | Conflit signalé, aucune perte silencieuse. |
| UAT-17 | Sauvegarde et restauration. | Données restaurées, totaux identiques. |
| UAT-18 | Recherche et navigation bilingues. | Résultats corrects dans les deux langues. |

---

## 8. Risques et parades

| Risque | Probabilité | Impact | Parade |
|---|---|---|---|
| Absence de second validateur | Moyenne | Élevé | Désigner au moins deux validateurs avant lancement. |
| Rendu arabe des PDF | Moyenne | Élevé | Tests visuels, polices embarquées, validation par un arabophone. |
| Migration des données MVP | Moyenne | Élevé | Dry-run, rapport d'erreurs, sauvegarde, contrôle des totaux. |
| Dérive du périmètre | Élevée | Moyen | Priorités P1/P2/P3, comité de changement. |
| Adoption par les agents | Moyenne | Élevé | Formation, aide contextuelle, ergonomie, accompagnement. |
| Performance des rapports | Moyenne | Moyen | Génération asynchrone, index, pagination. |
| Hébergement et sauvegardes | Moyenne | Élevé | Infrastructure dédiée, tests de restauration. |
| Sécurité des accès | Faible | Élevé | RBAC, audit, revue, tests d'intrusion. |
| Disponibilité des référentiels SONEDE/ONAS | Moyenne | Moyen | Saisie manuelle possible, import ultérieur. |

---

## 9. Checklist de lancement

- [ ] UAT P1 validée par le métier.
- [ ] Comptes et rôles créés.
- [ ] Au moins deux validateurs habilités.
- [ ] Données de reprise contrôlées.
- [ ] Sauvegarde et restauration testées.
- [ ] TLS et secrets en place.
- [ ] Journal d'audit vérifié.
- [ ] Documentation utilisateur FR/AR disponible.
- [ ] Formation des agents réalisée.
- [ ] Support et procédure d'incident définis.
- [ ] Plan de rollback prêt.

---

## 10. Après le lancement

- Revue de performance à J+30.
- Analyse des bugs et des demandes.
- Priorisation des épics P2.
- Mesure des gains : économies obtenues, délais de validation, qualité des données.
- Test de restauration mensuel.
- Revue de sécurité trimestrielle.

---

## 11. Épic E16 — Audit avancé de la facturation SONEDE (spécification approuvée)

**Priorité proposée : P1 pour la fiabilisation du suivi SONEDE.** Cet épic est un ajout au backlog ; son ajout ne modifie pas rétroactivement l'état « livré » des sprints précédents.

| ID | User story | Critères d'acceptation |
|---|---|---|
| E16.1 | En tant qu'agent, je veux définir un calendrier propre à chaque compteur. | Mois de départ, cycle de 3 mois par défaut, historique et date d'effet ; périodes pouvant traverser deux années. |
| E16.2 | Je veux enregistrer la période réellement couverte sur la facture. | Dates début/fin sur la facture, indépendantes de l'exercice comptable. |
| E16.3 | Je veux détecter une facture manquante. | Alerte après 30 jours par défaut au-delà de la période attendue ; délai configurable et alerte idempotente. |
| E16.4 | Je veux distinguer les types d'index. | Lecture réelle, index estimé, sans nouvel index. |
| E16.5 | Je veux conserver les quantités déclarées et réelles. | Quantité SONEDE immuable ; quantité absente NULL ; quantité réelle distincte et ultérieure. |
| E16.6 | Je veux rapprocher une séquence entre deux lectures réelles. | Inclure toutes les factures, y compris celle de clôture ; comparer volume réel et montants d'eau uniquement. |
| E16.7 | Je veux appliquer la règle hybride aux factures provisoires. | Quantités intermédiaires connues conservées ; solde sur facture de clôture ; quantité inconnue = contrôle manuel. |
| E16.8 | Je veux paramétrer des grilles tarifaires par paliers. | Grille individuelle prioritaire sur catégorie ; tarifs historisés ; prix du palier atteint appliqué à tous les m³ ; calcul par facture. |
| E16.9 | Je veux contrôler les changements tarifaires au milieu d'une séquence. | Sans index intermédiaire, aucun partage automatique ; contrôle manuel. |
| E16.10 | Je veux contrôler l'assainissement par compteur. | Statut Applicable/Exonéré/À vérifier, historique daté ; changement en cours de période = contrôle manuel. |
| E16.11 | Je veux traiter les anomalies avec validation hiérarchique. | Agent analyse et soumet ; responsable clôture ou rejette ; événements historisés. |
| E16.12 | Je veux consulter les résultats d'audit. | Écart en m³ et DT, montants eau uniquement, anomalies explicables et traçables. |

### Découpage de réalisation recommandé

1. **Lot A — données et calendrier** : dates de période sur facture, calendrier individuel historisé, compatibilité exercices.
2. **Lot B — factures et index** : types de lecture, quantités nullable et séparation SONEDE/réelle, statut provisoire.
3. **Lot C — tarification** : grilles, paliers non marginaux, affectation compteur/catégorie, historique.
4. **Lot D — rapprochement** : séquences entre lectures réelles, règle hybride, exclusion des frais hors eau.
5. **Lot E — assainissement et alertes** : statut individuel historisé, facture manquante, changements en cours de période.
6. **Lot F — anomalies** : workflow agent/responsable, journal des événements, écrans et rapports.

Dépendances : audit préalable du schéma et des usages de `BillingPeriod`/ `Invoice.periodId`, analyse des données historiques, règles tarifaires officielles à saisir par les administrateurs. Aucune implémentation ne doit supposer des tarifs non fournis.

### Scénarios UAT additionnels

| ID | Scénario | Résultat attendu |
|---|---|---|
| UAT-19 | Calendrier individuel Janvier, cycle 3 mois | Périodes Jan–Mars, Avr–Juin, etc. |
| UAT-20 | Calendrier démarrant en décembre | Période Décembre–Février correctement générée sur deux années. |
| UAT-21 | Modification du calendrier à une date d'effet | Anciennes périodes inchangées ; nouveau calendrier appliqué à compter de la date d'effet. |
| UAT-22 | Facture absente après fin de période + délai | Alerte créée à J+31 avec délai par défaut de 30 jours ; pas de doublon. |
| UAT-23 | Facture sans nouvel index | Type `no_new_index`, facture provisoire, aucun index inventé. |
| UAT-24 | Facture sans quantité m³ | Quantité NULL, montant d'eau conservé, jamais assimilée à zéro. |
| UAT-25 | Quantité SONEDE et quantité réelle ultérieure | Les deux valeurs sont conservées distinctement. |
| UAT-26 | Rapprochement entre deux lectures réelles | Différence d'index et toutes les factures de la séquence, facture de clôture comprise. |
| UAT-27 | Rapprochement avec factures provisoires connues | Quantités intermédiaires conservées ; solde réel affecté à la facture de clôture. |
| UAT-28 | Rapprochement avec quantité intermédiaire inconnue | Vérification manuelle ; aucune répartition inventée. |
| UAT-29 | Rapprochement traversant un changement tarifaire sans index intermédiaire | Contrôle manuel ; aucune répartition automatique. |
| UAT-30 | Application du palier non marginal | Pour 50 m³ au palier 0,800 DT/m³, montant théorique = 40,000 DT. |
| UAT-31 | Priorité de grille individuelle | La grille du compteur prévaut sur celle de sa catégorie ; sinon catégorie ; sinon anomalie. |
| UAT-32 | Contrôle du statut d'assainissement | Applicable = frais présents ; Exonéré = frais absents ; À vérifier = contrôle manuel. |
| UAT-33 | Changement de statut d'assainissement pendant la période | Anomalie de contrôle manuel, sans proratisation automatique. |
| UAT-34 | Clôture d'une anomalie | L'agent soumet ; le responsable clôture ou rejette ; chaque action est historisée. |

