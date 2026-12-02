# Mizan — Cahier des charges fonctionnel

**Version** : 1.0
**Périmètre** : version 1 multi-agent, bilingue FR/AR, avec validation obligatoire des factures.
**Référence technique** : `mizan-02-architecture-technique.md`.

---

## 1. Contexte et objectifs

La municipalité de Tataouine gère un parc de compteurs d'eau répartis sur ses équipements : marchés, stades, jardins, administrations, bouches d'incendie, etc. Les factures SONEDE intègrent des redevances d'assainissement ONAS qui ne sont pas toujours dues. Le MVP existant a démontré la valeur d'un registre unique, d'un contrôle de l'assainissement et d'un rapprochement entre relevés et facturation.

**Objectifs de la version 1**

1. Rendre l'outil **partageable par plusieurs agents** avec des rôles et permissions.
2. Rendre la **validation des factures obligatoire** et traçable.
3. Fournir une **interface et des documents bilingues français/arabe**, le français étant la langue principale.
4. Fiabiliser les données : cohérence des montants, historique, corbeille, audit.
5. Transformer les constats (alertes, écarts) en **actions suivies** : réclamation, régularisation, remboursement.
6. Produire des **rapports officiels** datés, numérotés et défendables.

---

## 2. Périmètre

### 2.1 Inclus en version 1 (P1)

- Comptes, rôles, permissions, audit.
- Interface FR/AR, RTL/LTR, référentiels bilingues.
- Lieux et compteurs, historique, fiche bilingue.
- Périodes de relevé et registre des relevés.
- Factures : calcul, cycle de vie, échéance, validation obligatoire, historique, export.
- Assainissement : règles paramétrables, alertes, statuts, montants récupérés.
- Rapprochement : calcul des écarts, seuil, validation, régularisation ou réclamation.
- Tableau de bord : indicateurs par rôle, recouvrement, délais, économies.
- Rapports : période libre, documents FR/AR/bilingues, registre et numérotation.
- Correspondances : modèles bilingues, cycle de vie, liens avec les dossiers.
- Administration : exercices, sauvegarde, corbeille, rapport d'anomalies, paramètres, tarifs.
- Cartographie : consultation et édition des positions selon permissions.

### 2.2 Version 2 (P2)

Pièces jointes, imports en lot, relances d'impayés, export filtré avancé, grille tarifaire par tranches, tournées, objectifs budgétaires, alertes de dérive, modèles de rapports paramétrables, versionnement des rapports, registre complet des courriers, fusion de doublons, aide contextuelle, notifications.

### 2.3 Version 3 (P3)

Délégation de droits, équipes et hiérarchie, mise en page bilingue configurable, traduction assistée, paiements partiels et lettrage, relevé terrain avec photo, tableau de bord personnalisable, export cartographique, signature électronique interne, archivage légal, tutoriels.

### 2.4 Hors périmètre

Paiement en ligne, intégration API directe SONEDE/ONAS, application mobile native, BI avancée, portail citoyen.

---

## 3. Acteurs et rôles

| Rôle | Mission | Accès aux données |
|---|---|---|
| **Administrateur** | Comptes, rôles, paramètres, référentiels, sauvegardes, audit. | Tout le parc. |
| **Responsable de service** | Validation des factures, arbitrage des alertes et écarts, rapports. | Tout le parc. |
| **Agent technique** | Lieux, compteurs, relevés, cartographie. | Tout le parc. |
| **Agent financier** | Factures, encaissements, assainissement, réclamations. | Tout le parc. |
| **Secrétariat** | Courriers, registre des documents, consultation. | Tout le parc. |
| **Lecture / Direction** | Consultation des tableaux de bord et rapports. | Tout le parc. |

**Règle** : aucun cloisonnement par quartier ou catégorie. Les filtres géographiques servent uniquement à la consultation et aux rapports.

---

## 4. Matrice de permissions

Légende : **C** consulter · **S** saisir/créer · **M** modifier · **X** supprimer · **V** valider · **E** exporter · **A** administrer.

| Module | Admin | Responsable | Agent technique | Agent financier | Secrétariat | Lecture |
|---|---|---|---|---|---|---|
| Comptes, rôles, paramètres | A | – | – | – | – | – |
| Tarifs, règles, référentiels | A | C | – | C | – | – |
| Lieux et compteurs | A | C + V | C + S + M | C | C | C |
| Relevés | A | C + V | C + S + M | C | C | C |
| Factures | A | C + V + E | C | C + S + M + E | C | C |
| Assainissement et alertes | A | C + V | C | C + S + M | C | C |
| Rapprochement | A | C + V + E | C | C + S + M | C | C |
| Cartographie | A | C | C + S + M | C | C | C |
| Rapports et documents | A | C + E | C + E | C + E | C + E | C + E |
| Correspondances | A | C + S + M + V + E | C | C | C + S + M + E | C |
| Sauvegardes et audit | A | C | – | – | – | – |

La suppression est réservée à l'administrateur ou au responsable. La matrice est un paramétrage par défaut, modifiable par l'administrateur.

---

## 5. Besoins fonctionnels priorisés

### 5.1 Identité, rôles et permissions

| Réf. | P | Besoin | Critère d'acceptation |
|---|---|---|---|
| A1 | P1 | Compte nominatif, connexion, déconnexion. | Aucune action sans compte ; chaque action est attribuée. |
| A2 | P1 | Rôles prédéfinis et personnalisables. | Un rôle détermine menus et actions. |
| A3 | P1 | Permissions module × action. | Action non autorisée absente de l'interface et refusée par l'API. |
| A4 | P1 | Séparation des tâches. | Le créateur d'une facture ne peut pas la valider. |
| A5 | P1 | Journal d'audit. | Création, modification, validation, suppression, export consultables avec auteur, date, avant/après. |
| A6 | P1 | Gestion des comptes. | Création, désactivation, réinitialisation, changement de rôle, sans perte de traçabilité. |
| A7 | P1 | Sécurité de session. | Verrouillage après inactivité et échecs répétés ; politique de mot de passe. |
| A8 | P2 | Affectation de tâches et file de travail. | Chaque dossier peut être assigné avec échéance et statut. |
| A9 | P2 | Notifications internes. | Alertes pour tâches assignées, validations en attente, échéances. |
| A10 | P2 | Gestion des modifications concurrentes. | Modification simultanée signalée ; objet en validation verrouillé. |
| A11 | P3 | Délégation temporaire de droits. | Délégation datée, révocable, tracée. |

### 5.2 Langue et internationalisation

| Réf. | P | Besoin | Critère d'acceptation |
|---|---|---|---|
| B1 | P1 | Sélecteur FR/AR, préférence par utilisateur. | Changement immédiat, mémorisé à la reconnexion. |
| B2 | P1 | Traduction complète de l'interface et des messages. | Aucun libellé métier dans une seule langue. |
| B3 | P1 | RTL pour l'arabe, LTR pour le français. | Tableaux, formulaires et documents lisibles dans les deux sens. |
| B4 | P1 | Référentiels bilingues. | Catégories, statuts et motifs avec libellé FR et AR. |
| B5 | P1 | Documents officiels FR, AR ou bilingues. | Même document productible dans les trois formats sans ressaisie. |
| B6 | P1 | Formats de dates, nombres et devise. | Montants en DT à trois décimales ; dates localisées. |
| B7 | P1 | Exports dans la langue active. | CSV, PDF et rapports avec libellés de la langue choisie. |
| B8 | P1 | Modèles de courriers et rapports bilingues. | Variables injectées correctement dans les deux langues. |
| B9 | P2 | Recherche bilingue. | Recherche AR/FR avec normalisation des accents et de l'arabe. |
| B10 | P2 | Notifications dans la langue du destinataire. | Messages dans la langue préférée de l'utilisateur. |
| B11 | P2 | Administration des traductions. | Libellés complétables ; traductions manquantes signalées. |
| B12 | P3 | Mise en page bilingue configurable. | Deux colonnes, recto/verso ou documents séparés. |

**Règles de langue**

- Français = langue par défaut de l'organisation, de l'interface et des documents.
- L'arabe est disponible intégralement ; l'utilisateur peut le choisir.
- Les textes libres (notes, observations) restent dans la langue de saisie.
- Les documents peuvent être générés en FR, AR ou bilingue ; le défaut est FR.
- Les montants utilisent les chiffres occidentaux et trois décimales dans les deux langues.

### 5.3 Référentiel des lieux et compteurs

| Réf. | P | Besoin |
|---|---|---|
| C1 | P1 | Gérer un lieu autonome, distinct du compteur, pouvant porter plusieurs compteurs. |
| C2 | P1 | Gérer le compteur : code, numéro SONEDE, catégorie, statut, administration, GPS, dates de pose et de résiliation. |
| C3 | P1 | Historiser les changements de statut, de compteur et d'affectation, avec motif et auteur. |
| C4 | P1 | Contrôler l'unicité des codes et détecter les doublons. |
| C5 | P1 | Produire une fiche compteur bilingue imprimable. |
| C6 | P2 | Joindre contrat, procès-verbal de pose et photos. |
| C7 | P2 | Importer en lot des lieux et compteurs avec rapport d'erreurs. |
| C8 | P2 | Gérer le cycle de vie : posé, remplacé, résilié. |
| C9 | P3 | Hiérarchie géographique : quartier, secteur, zone. |

### 5.4 Relevés et périodes

| Réf. | P | Besoin |
|---|---|---|
| D1 | P1 | Tenir un registre des relevés réels indépendant des factures : date, index précédent, index courant, quantité, agent, observation. |
| D2 | P1 | Paramétrer les périodes de facturation et leur calendrier par exercice. |
| D3 | P1 | Détecter les relevés incohérents (index courant inférieur, écart nul, doublon de date). |
| D4 | P2 | Valider les relevés par un responsable. |
| D5 | P2 | Importer des relevés avec contrôle et rapport d'erreurs. |

### 5.5 Factures et consommation

| Réf. | P | Besoin |
|---|---|---|
| E1 | P1 | Créer une facture avec calcul automatique : eau, assainissement, redevances fixes, total. |
| E2 | P1 | Contrôler la cohérence entre montant, quantité et tarif ; bloquer ou avertir. |
| E3 | P1 | Cycle de vie : brouillon, à vérifier, validée, contestée, partiellement payée, payée, annulée, avoir. |
| E4 | P1 | Suivre l'échéance, la date de paiement, le montant payé et le reste dû. |
| E5 | P1 | **Validation obligatoire** par un second agent, avec commentaire et traçabilité. |
| E6 | P1 | Historiser toute correction avec auteur, date et motif. |
| E7 | P1 | Exporter le résultat filtré. |
| E8 | P2 | Importer des factures avec simulation et rapport d'erreurs. |
| E9 | P2 | Saisir en lot et dupliquer une facture. |
| E10 | P2 | Joindre des pièces à une facture. |
| E11 | P2 | Gérer les relances et le suivi des impayés. |
| E12 | P2 | Créer une facture de régularisation depuis un écart. |
| E13 | P3 | Paiements partiels multiples et lettrage. |

**Règles de validation**

1. Toute facture est créée avec le statut « à vérifier » (ou « brouillon » si incomplète).
2. Seul un utilisateur ayant la permission `invoices.validate` peut la valider.
3. Le créateur ne peut jamais valider sa propre facture, même s'il est responsable.
4. Une facture validée devient non modifiable ; seule une annulation motivée ou un avoir est possible.
5. Toute validation est horodatée et attribuée.

### 5.6 Assainissement

| Réf. | P | Besoin |
|---|---|---|
| F1 | P1 | Paramétrer les règles d'exonération par catégorie, statut et motif. |
| F2 | P1 | Attribuer un statut à chaque alerte : à examiner, contestée, remboursée, rejetée. |
| F3 | P1 | Suivre montant réclamé, obtenu et remboursé, avec date de clôture et responsable. |
| F4 | P2 | Relier alerte, courrier, réclamation et remboursement. |
| F5 | P2 | Restituer les économies obtenues dans le tableau de bord. |
| F6 | P3 | Historiser les contestations par organisme. |

### 5.7 Rapprochement

| Réf. | P | Besoin |
|---|---|---|
| G1 | P1 | Calculer, par compteur et par cycle, la quantité facturée, la quantité réelle, l'écart en m³ et l'écart en DT. |
| G2 | P1 | Paramétrer un seuil de matérialité. |
| G3 | P1 | Rendre chaque écart actionnable : créer une régularisation ou une réclamation, avec statut. |
| G4 | P1 | Valider les écarts significatifs par un responsable. |
| G5 | P2 | Appliquer une grille tarifaire par tranche, catégorie et période. |
| G6 | P3 | Relevé terrain avec photo et signature. |

### 5.8 Pilotage

| Réf. | P | Besoin |
|---|---|---|
| H1 | P1 | Indicateurs adaptés au rôle (mêmes données, actions différentes). |
| H2 | P1 | Taux de recouvrement, reste dû, délais de traitement, économies obtenues. |
| H3 | P1 | Comparaisons annuelles en valeur et en pourcentage. |
| H4 | P2 | Objectifs et budgets avec alertes de dérive. |
| H5 | P2 | Vues et filtres sauvegardés, export du tableau de bord. |
| H6 | P2 | Alertes de variation anormale. |
| H7 | P3 | Tableau de bord personnalisable. |

### 5.9 Cartographie

| Réf. | P | Besoin |
|---|---|---|
| I1 | P1 | Afficher les compteurs et modifier les positions selon permissions. |
| I2 | P2 | Préparer et affecter des tournées. |
| I3 | P2 | Filtrer par quartier ou secteur, regrouper les marqueurs. |
| I4 | P2 | Signaler les positions à vérifier. |
| I5 | P3 | Mode terrain et export cartographique. |

### 5.10 Rapports et documents officiels

| Réf. | P | Besoin |
|---|---|---|
| J1 | P1 | Choisir une période libre : mois, trimestre, semestre, exercice, plage de dates. |
| J2 | P1 | Produire les documents en FR, AR ou bilingue avec en-tête et mentions officielles. |
| J3 | P1 | Numéroter et enregistrer chaque document dans un registre. |
| J4 | P2 | Modèles paramétrables : sections, titres, mentions, ordre. |
| J5 | P2 | Rapports par quartier, administration ou nature de litige. |
| J6 | P2 | Verrouiller un rapport validé et conserver ses versions. |
| J7 | P3 | Signature électronique interne. |

### 5.11 Correspondances

| Réf. | P | Besoin |
|---|---|---|
| K1 | P1 | Modèles bilingues avec variables automatiques. |
| K2 | P1 | Cycle de vie : brouillon, envoyé, réponse reçue, clôturé, avec numérotation automatique. |
| K3 | P1 | Relier chaque courrier à une alerte, une facture, un compteur ou un écart. |
| K4 | P2 | Suivre relances et échéances de réponse. |
| K5 | P2 | Joindre des documents externes. |
| K6 | P2 | Registre recherchable, filtrable et exportable. |
| K7 | P3 | Accusés de réception et réponses scannées. |

### 5.12 Administration et qualité des données

| Réf. | P | Besoin |
|---|---|---|
| L1 | P1 | Gérer les exercices : ouverture, clôture, réouverture contrôlée. |
| L2 | P1 | Sauvegarder et restaurer avec contrôle d'intégrité et traçabilité. |
| L3 | P1 | Corbeille avec restauration. |
| L4 | P1 | Rapport global d'anomalies : doublons, factures orphelines, incohérences de montants. |
| L5 | P2 | Imports de référentiels et de factures avec validation préalable. |
| L6 | P2 | Fusion de doublons. |
| L7 | P3 | Archivage légal d'un exercice clos. |

### 5.13 Aide

| Réf. | P | Besoin |
|---|---|---|
| M1 | P2 | Aide contextuelle bilingue et messages d'erreur orientés action. |
| M2 | P3 | Procédures pas à pas et tutoriels. |

---

## 6. Règles de gestion transverses

1. **Permission par défaut** : tout accès non accordé est refusé, y compris par appel direct à l'API.
2. **Traçabilité** : création, modification, validation, suppression et export sont journalisés.
3. **Séparation des tâches** : le créateur ne valide pas son propre dossier sensible.
4. **Pas de cloisonnement** : tous les agents autorisés voient tout le parc ; les filtres sont optionnels.
5. **Langue** : français par défaut ; arabe disponible ; libellés de référence bilingues ; textes libres non traduits automatiquement.
6. **Documents** : langue choisie à la génération ; les données ne changent pas selon la langue.
7. **Montants** : dinars tunisiens, trois décimales, chiffres occidentaux.
8. **Suppression** : logique, avec corbeille ; purge définitive réservée à l'administrateur.
9. **Concurrence** : version sur les objets sensibles ; conflit signalé ; objet en validation verrouillé.
10. **Validation** : le contenu d'une facture validée est immuable ; seules les transitions de paiement, l'annulation motivée ou l'avoir sont autorisées.
11. **Numérotation** : séquences annuelles par type de document (`FAC-2026-0001`, `CORR-2026-0001`, `DOC-2026-0001`).
12. **Exercice clos** : plus aucune création ou modification de facture, relevé ou période ; réouverture tracée.

---

## 7. Exigences non fonctionnelles

| Domaine | Exigence |
|---|---|
| Performance | API p95 < 300 ms sur les listes ; tableau de bord < 2 s ; PDF standard < 10 s ; rapport complet < 60 s. |
| Disponibilité | 99,5 % en heures ouvrées ; sauvegarde quotidienne ; RPO 24 h, RTO 4 h. |
| Capacité | 500 compteurs, 50 000 factures/an, 50 utilisateurs ; conception pour 10×. |
| Sécurité | OWASP ASVS niveau 2 ; TLS ; mots de passe Argon2id ; audit ; contrôle d'accès serveur. |
| Accessibilité | WCAG 2.1 AA pour les écrans principaux. |
| Navigateurs | Dernières versions Chrome, Edge, Firefox, Safari. |
| Langues | FR par défaut, AR complet, RTL/LTR. |
| Observabilité | Journaux structurés, health checks, métriques, traces d'erreur. |
| Sauvegarde | Quotidienne, chiffrée, test de restauration mensuel. |
| Maintenabilité | Code typé, modules découplés, tests automatisés, migrations versionnées. |

---

## 8. Critères d'acceptation globaux

1. Un agent ne peut effectuer que les actions autorisées par son rôle.
2. Toute facture passe par une validation par un autre agent avant d'être considérée comme valide.
3. L'interface bascule FR/AR sans perte de données ni défaut d'affichage.
4. Un document officiel peut être produit en FR, AR ou bilingue.
5. Toute modification sensible est retrouvable dans le journal d'audit.
6. Un écart de rapprochement peut être transformé en régularisation ou en réclamation, avec suivi.
7. Une alerte d'assainissement peut être suivie jusqu'au remboursement.
8. Les exports respectent les filtres et la langue active.
9. Les données survivent à un redémarrage et à une restauration de sauvegarde.
10. Les scénarios de recette du document 07 sont passés avec succès.

---

## 9. Dépendances et contraintes

- Disponibilité des référentiels SONEDE/ONAS pour les numéros de compteur et les tarifs.
- Validation des règles d'exonération par le service financier.
- Désignation des validateurs (au moins deux personnes habilitées).
- Hébergement et politique de sauvegarde à valider.
- Reprise des données du MVP après nettoyage et mapping.
