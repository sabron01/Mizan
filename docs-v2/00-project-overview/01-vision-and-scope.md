# Mizan V2 — Vision et périmètre

- **Statut :** version de travail à valider
- **Nature :** document de cadrage fonctionnel
- **Référence :** décisions de conception consolidées au 11 décembre 2026

## 1. Vision

Mizan est une application métier destinée à la commune pour assurer le suivi, le contrôle et l'audit des factures d'eau SONEDE, ainsi que le suivi des anomalies et des paiements associés.

Mizan ne doit pas être conçu comme un simple logiciel de comptabilité ou de facturation. Sa valeur principale est de permettre à la commune de vérifier les factures reçues, de détecter les situations injustifiées ou incohérentes, de suivre leur traitement et de maîtriser les paiements.

## 2. Objectifs métier

Mizan V2 doit permettre de :

1. Constituer un référentiel fiable des emplacements physiques, établissements, compteurs et abonnements.
2. Saisir fidèlement les factures SONEDE reçues sur papier.
3. Contrôler les rubriques facturées, les périodes, les tarifs et les montants.
4. Vérifier l'éligibilité à la facturation de l'assainissement.
5. Contrôler les index et les consommations, en tenant compte des relevés et régularisations selon les règles qui seront finalisées.
6. Détecter les périodes de facturation attendues qui ne sont pas couvertes par une facture enregistrée.
7. Constituer et suivre les anomalies dans une fiche unique partagée entre agents techniques et financiers.
8. Enregistrer les paiements individuels ou groupés, y compris les paiements partiels, et rapprocher les paiements des factures.
9. Fournir des tableaux de bord, une recherche multicritère, des rapports et une cartographie opérationnelle.
10. Garantir la traçabilité des opérations et des décisions sensibles.

## 3. Périmètre initial

### 3.1 Référentiel

- Une installation Mizan correspond à **une seule commune**.
- La gestion multi-communes et le multi-tenant sont exclus du périmètre.
- Un emplacement physique peut correspondre à un établissement, bâtiment, école, centre de santé, administration, logement de fonction ou autre lieu paramétrable.
- Un emplacement peut posséder plusieurs compteurs SONEDE.
- Un compteur reste lié à son emplacement physique pendant toute sa vie.
- Un compteur peut connaître plusieurs épisodes d'abonnement successifs. Une réactivation crée un nouvel épisode sans effacer l'historique précédent.
- Les niveaux géographiques/administratifs sont organisés selon la hiérarchie configurable validée : gouvernorat, délégation, secteur/localité, emplacement. Les types et niveaux doivent rester administrables.
- Aucun rattachement à une structure organisationnelle responsable (direction régionale, service ou entité responsable) n'est prévu dans le référentiel des emplacements.

### 3.2 Factures et audit

- Les factures SONEDE sont reçues sur papier.
- Le processus initial repose sur une saisie manuelle par un agent.
- Le formulaire Mizan doit retranscrire les rubriques et valeurs présentes sur la facture, sans chercher à reproduire pixel par pixel sa mise en page.
- Les données originales, les calculs de Mizan et les résultats d'audit sont séparés. Un calcul ou un résultat d'audit ne remplace jamais une valeur originale saisie.
- La saisie doit préserver les index, périodes, consommations, prestations, tarifs/prix unitaires, montants par rubrique, taxes, totaux et autres informations pertinentes figurant sur la facture.
- L'import de factures PDF/Excel n'est pas le processus initial.

### 3.3 Contrôle et alertes

- Contrôle de l'éligibilité à l'assainissement.
- Contrôle des périodes attendues et détection des factures manquantes.
- Contrôle des index et consommations selon les règles détaillées à finaliser.
- Alertes globales avec priorités faible, moyenne et critique.
- Une alerte est distincte d'une anomalie formellement prise en charge.

### 3.4 Anomalies

- Une seule fiche par anomalie, partagée entre les agents techniques et financiers.
- Un responsable principal est désigné, avec plusieurs intervenants possibles.
- Mizan propose le responsable selon le type d'anomalie ; un utilisateur habilité peut modifier l'affectation.
- La fiche contient les dimensions techniques et financières, une discussion interne, des justificatifs et un historique complet.
- La correction ou la clôture ne supprime jamais la trace de l'anomalie.

### 3.5 Finance et paiements

- Paiements individuels ou groupés.
- Relation plusieurs-à-plusieurs entre paiements et factures.
- Paiements partiels autorisés et solde dû calculé automatiquement.
- Références ADEB et références des mécanismes ADEB conservées comme informations documentaires ; aucune intégration directe ADEB n'est présumée.
- Les factures présentant une anomalie peuvent être payées par décision habilitée, avec justification et traçabilité. Le paiement ne vaut pas validation de conformité et ne clôture pas automatiquement l'anomalie.

### 3.6 Administration et supervision

- Gestion des utilisateurs, rôles, regroupements de responsabilités et permissions.
- Un agent peut cumuler plusieurs rôles.
- Rôles opérationnels de référence : `technical_agent` et `finance_agent`.
- Rôles de supervision configurables, en lecture seule par défaut.
- Les permissions de consultation, création, modification, validation, paiement et clôture sont distinctes.
- Journal d'audit et paramètres administrables.

### 3.7 Cartographie

- Module cartographique indépendant, accessible depuis le menu.
- Positionnement d'un emplacement par saisie GPS ou sélection sur une carte interactive.
- Marqueurs différenciés selon les statuts et alertes/anomalies.
- Regroupement automatique des marqueurs proches (clustering).
- Accès aux fiches liées depuis la carte.
- Pas de mini-carte dans le tableau de bord général.

### 3.8 Recherche, tableaux de bord et rapports

- Recherche globale sur les établissements/emplacements, compteurs, abonnements, factures, anomalies et paiements, ainsi que les utilisateurs selon les permissions.
- Filtres combinables : années, dates, périodes, localisation, statuts, références, montants, responsables et types.
- Tableaux de bord adaptés aux rôles et permissions.
- Tableau de bord global des établissements.
- Exports manuels Excel et PDF, détaillés ou synthétiques, selon les droits.
- Traçabilité des exports sensibles.

## 4. Hors périmètre initial et évolutions futures

Les éléments suivants ont été explicitement reportés :

- Scan ou photographie attaché directement à chaque facture.
- Identification détaillée et traitement automatique des relevés réels, estimés ou non précisés sur la facture.
- Factures SONEDE couvrant plusieurs cycles attendus.
- Comparaison des consommations de plusieurs compteurs d'un même établissement.
- Génération automatique et programmée de rapports périodiques.
- Envoi automatique des rapports.
- Délais de traitement/SLA, échéances et alertes de retard.
- Notifications par e-mail (notifications internes par cloche uniquement au départ).

Les pièces justificatives attachées aux fiches d'anomalies, elles, sont incluses dans le périmètre initial.

## 5. Principes structurants

### 5.1 Historique non destructif

Les résiliations, réactivations, changements d'éligibilité, modifications de calendrier, paiements, validations et traitements d'anomalies doivent préserver l'historique et identifier l'auteur de l'opération.

### 5.2 Séparation des responsabilités et polyvalence

Le système doit permettre une organisation contrôlée sans imposer une séparation rigide des personnes. Un agent peut cumuler plusieurs fonctions. Les opérations sensibles peuvent toutefois être soumises à des règles de validation configurables.

### 5.3 Données originales et résultats de contrôle

Les valeurs retranscrites depuis la facture sont conservées séparément des valeurs calculées par Mizan et des conclusions d'audit.

### 5.4 Évolutivité maîtrisée

Les fonctionnalités futures doivent pouvoir être ajoutées sans imposer leur complexité au périmètre initial.

## 6. Données initiales

La base de données de Mizan V2 démarre vide. Aucune reprise automatique des données de V1 n'est prévue. La V1 reste conservée séparément comme référence historique.

Un processus d'initialisation devra permettre de paramétrer la commune, les niveaux géographiques, les types d'établissements, les utilisateurs, les rôles et les premiers emplacements/compteurs.

## 7. Socle technologique à préserver

Le dépôt actuel décrit un monorepo pnpm/Turborepo avec notamment NestJS, Prisma, PostgreSQL, Next.js, next-intl, Tailwind CSS et Docker Compose, ainsi que des services d'infrastructure Redis et MinIO.

La règle V2 est de conserver le socle technologique existant et de ne pas introduire une migration de stack. Les versions exactes, bibliothèques, conventions, services et contraintes devront être vérifiés dans les manifests et configurations réels avant la rédaction de l'architecture technique détaillée.

## 8. Critères de sortie de la phase documentaire

Le développement V2 ne pourra commencer qu'après :

- validation des spécifications fonctionnelles détaillées ;
- validation des règles de gestion et des cas limites ;
- validation du modèle conceptuel et du dictionnaire de données ;
- audit du code et de l'infrastructure existants ;
- validation de l'architecture technique compatible avec le socle actuel ;
- définition de la stratégie de tests, de migration initiale (base vide) et de recette ;
- validation de la feuille de route et de la stratégie de branches.
