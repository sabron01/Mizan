# Mizan V2 — Registre des décisions et traçabilité

Ce registre synthétise les décisions exprimées pendant la conception. Il sert de référence pour les documents détaillés et devra être enrichi avec des identifiants d'exigence stables au fur et à mesure.

## 1. Décisions validées

| ID | Domaine | Décision | Statut |
|---|---|---|---|
| V2-001 | Vision | Mizan est un outil d'audit et de suivi des factures SONEDE, pas un simple outil comptable | VALIDÉ |
| V2-002 | Périmètre | Une seule commune par installation ; pas de multi-communes/multi-tenant | VALIDÉ |
| V2-003 | Données | Base V2 vide, sans reprise automatique de V1 | VALIDÉ |
| V2-004 | Stack | Conserver le socle technologique existant | VALIDÉ |
| V2-005 | Référentiel | Un emplacement physique peut avoir plusieurs compteurs | VALIDÉ |
| V2-006 | Référentiel | Un compteur reste lié à son emplacement pendant sa vie | VALIDÉ |
| V2-007 | Abonnements | Compteur et abonnement sont distincts ; réactivation = nouvel épisode | VALIDÉ |
| V2-008 | Géographie | Gouvernorat > délégation > secteur/localité > emplacement, niveaux adaptables | VALIDÉ |
| V2-009 | Organisation | Pas de rattachement de l'emplacement à une structure organisationnelle responsable | VALIDÉ |
| V2-010 | Factures | Factures papier saisies manuellement dans un formulaire standardisé | VALIDÉ |
| V2-011 | Factures | Séparer données originales, calculs Mizan et résultats d'audit | VALIDÉ |
| V2-012 | Factures | Pas de scan/photographie de facture dans le périmètre initial | VALIDÉ |
| V2-013 | Assainissement | Éligibilité compteur par défaut, abonnement comme valeur effective prioritaire | VALIDÉ |
| V2-014 | Calendrier | Périodicité propre au compteur, confirmée par la première facture | VALIDÉ |
| V2-015 | Calendrier | Utiliser les dates réelles de consommation | VALIDÉ |
| V2-016 | Calendrier | Intervalles semi-ouverts [début, fin) | VALIDÉ |
| V2-017 | Calendrier | Changement de calendrier au prochain cycle complet | VALIDÉ |
| V2-018 | Exhaustivité | Délai de tolérance global configurable avec exception par compteur | VALIDÉ |
| V2-019 | Exhaustivité | Alerte automatique après dépassement du cycle et du délai | VALIDÉ |
| V2-020 | Exhaustivité | Résolution automatique de l'alerte à la saisie de la facture ; audit facture toujours requis | VALIDÉ |
| V2-021 | Index | Contrôle entre relevés réels successifs et consommations, régularisations incluses | VALIDÉ (principe) |
| V2-022 | Index | Qualification réel/estimé/non précisé reportée | FUTUR |
| V2-023 | Alertes | Centre d'alertes global, distinct des anomalies | VALIDÉ |
| V2-024 | Alertes | Priorités faible, moyenne, critique configurables | VALIDÉ |
| V2-025 | Alertes | SLA et délais de traitement reportés | FUTUR |
| V2-026 | Anomalies | Une fiche unique partagée entre agents techniques et financiers | VALIDÉ |
| V2-027 | Anomalies | Un responsable principal et plusieurs intervenants | VALIDÉ |
| V2-028 | Anomalies | Proposition automatique du responsable selon le type, avec réaffectation manuelle habilitée | VALIDÉ |
| V2-029 | Anomalies | Commentaires internes et justificatifs sur la fiche | VALIDÉ |
| V2-030 | Anomalies | Historique non destructif, y compris après clôture ou classement non fondé | VALIDÉ |
| V2-031 | Paiements | Paiements individuels et groupés | VALIDÉ |
| V2-032 | Paiements | Relation plusieurs-à-plusieurs et paiements partiels | VALIDÉ |
| V2-033 | Paiements | Références ADEB documentaires, sans intégration supposée | VALIDÉ |
| V2-034 | Paiements | Une facture en anomalie peut être payée avec justification et autorisation | VALIDÉ |
| V2-035 | Paiements | Paiement ne signifie pas conformité et ne clôture pas l'anomalie | VALIDÉ |
| V2-036 | Validation | Politique de validation configurable selon droits et seuils | VALIDÉ |
| V2-037 | Rôles | Rôles configurables, regroupables ; utilisateur multi-rôles | VALIDÉ |
| V2-038 | Agents | technical_agent : saisie facture, audit/contrôle, anomalies techniques | VALIDÉ |
| V2-039 | Agents | finance_agent : paiements, anomalies financières | VALIDÉ |
| V2-040 | Supervision | Rôles de supervision en lecture seule par défaut | VALIDÉ |
| V2-041 | Notifications | Notifications internes par cloche au départ | VALIDÉ |
| V2-042 | Notifications | Affectation, interventions et changements pertinents déclenchent des notifications | VALIDÉ |
| V2-043 | Tâches | Pas de module autonome de gestion des tâches | VALIDÉ |
| V2-044 | Tableaux de bord | Tableaux de bord adaptés aux rôles et permissions | VALIDÉ |
| V2-045 | Recherche | Recherche globale et filtres multicritères/chronologiques | VALIDÉ |
| V2-046 | Rapports | Exports manuels Excel et PDF | VALIDÉ |
| V2-047 | Rapports | Rapports périodiques automatiques reportés | FUTUR |
| V2-048 | Cartographie | Carte indépendante avec sélection par clic ou saisie GPS | VALIDÉ |
| V2-049 | Cartographie | Marqueurs par état/anomalie et clustering | VALIDÉ |
| V2-050 | Cartographie | Pas de mini-carte dans le tableau de bord général | VALIDÉ |
| V2-051 | Établissements | Fiche centrale regroupant compteurs, abonnements, factures, anomalies et historique | VALIDÉ |
| V2-052 | Compteurs | Fiche détaillée avec abonnements, index, consommations, factures, audits, anomalies, paiements | VALIDÉ |
| V2-053 | Compteurs | Frise chronologique des événements | VALIDÉ |
| V2-054 | Consommations | Graphique individuel d'évolution par compteur | VALIDÉ |
| V2-055 | Consommations | Comparaison entre plusieurs compteurs d'un établissement reportée | FUTUR |
| V2-056 | Établissements | Tableau de bord global des établissements | VALIDÉ |
| V2-057 | Facturation | Reconnaissance d'une facture couvrant plusieurs cycles reportée | FUTUR |

## 2. Backlog des évolutions futures

| ID | Fonctionnalité | Décision |
|---|---|---|
| FUT-001 | Joindre scan/photo à une facture | Reporter |
| FUT-002 | Qualification détaillée réel/estimé/non précisé des relevés | Reporter |
| FUT-003 | Reconnaissance d'une facture couvrant plusieurs cycles | Reporter |
| FUT-004 | Comparaison des consommations de plusieurs compteurs d'un établissement | Reporter |
| FUT-005 | Rapports périodiques automatisés et programmés | Reporter |
| FUT-006 | Envoi automatique des rapports | Reporter |
| FUT-007 | SLA et suivi des échéances/retards | Reporter |
| FUT-008 | Notifications par e-mail | Reporter |

## 3. Points à définir avant la validation complète

| ID | Sujet | Travail attendu |
|---|---|---|
| TBD-001 | Dictionnaire facture | Définir chaque champ, rubrique, unité, précision et caractère obligatoire |
| TBD-002 | Audit facture | Définir les règles de contrôle, formules, tolérances et preuves |
| TBD-003 | Calendrier | Définir les cas limites et la construction du calendrier initial |
| TBD-004 | Index | Définir la saisie initiale sans qualification automatique et les limites du contrôle initial |
| TBD-005 | Anomalies | Définir transitions, autorisations, réouverture et clôture |
| TBD-006 | Paiements | Définir imputation, trop-perçus, remboursements, rejets et annulations |
| TBD-007 | Validation | Définir seuils et règles initiales de validation des paiements |
| TBD-008 | Permissions | Définir le catalogue atomique et les conflits de rôles |
| TBD-009 | Notifications | Définir les événements et destinataires exacts |
| TBD-010 | Rapports | Définir rapports standards et formules des indicateurs |
| TBD-011 | Cartographie | Définir légende, priorités de marqueurs et fournisseur de tuiles |
| TBD-012 | Initialisation | Définir le parcours de mise en service de la base vide |
| TBD-013 | Administration | Définir tous les paramètres configurables et valeurs par défaut |
| TBD-014 | Tests | Définir les scénarios d'acceptation et jeux de données de recette |

## 4. Règle de gestion documentaire

Toute nouvelle décision devra :
1. recevoir un identifiant ;
2. être classée VALIDÉ, À DÉFINIR ou FUTUR ;
3. être reportée dans le document métier concerné ;
4. être reliée à un scénario de test lorsque cela est pertinent ;
5. ne pas être transformée en exigence de développement tant que son statut n'est pas explicite.

## 5. Historique

- 2026-12-11 : création de la première baseline documentaire V2 à partir des décisions consolidées avec le porteur du projet.
