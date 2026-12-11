# Mizan V2 — Registre des décisions et traçabilité

Ce registre distingue les décisions fonctionnelles acquises, les évolutions explicitement reportées et les détails de conception restant à formaliser. Un détail à formaliser ne signifie pas que le principe métier est encore indécis.

## 1. Décisions validées

| ID | Domaine | Décision | Statut |
|---|---|---|---|
| V2-001 | Vision | Mizan est un outil d'audit et de suivi des factures SONEDE | VALIDÉ |
| V2-002 | Périmètre | Une seule commune par installation ; pas de multi-communes/multi-tenant | VALIDÉ |
| V2-003 | Données | Base V2 vide, sans reprise automatique V1 | VALIDÉ |
| V2-004 | Stack | Conserver le socle technologique existant | VALIDÉ |
| V2-005 | Référentiel | Un emplacement physique peut avoir plusieurs compteurs | VALIDÉ |
| V2-006 | Référentiel | Un compteur reste lié à son emplacement durant sa vie | VALIDÉ |
| V2-007 | Abonnement | Compteur et abonnement distincts ; réactivation = nouvel épisode | VALIDÉ |
| V2-008 | Géographie | Gouvernorat > délégation > secteur/localité > emplacement, niveaux adaptables | VALIDÉ |
| V2-009 | Organisation | Pas de rattachement à une structure organisationnelle responsable | VALIDÉ |
| V2-010 | Facture | Factures papier saisies manuellement dans formulaire standardisé | VALIDÉ |
| V2-011 | Facture | Séparer données originales, calculs Mizan et résultats d'audit | VALIDÉ |
| V2-012 | Assainissement | Éligibilité par défaut au compteur ; abonnement prioritaire pour sa période | VALIDÉ |
| V2-013 | Calendrier | Périodicité propre au compteur, première facture de référence | VALIDÉ |
| V2-014 | Calendrier | Dates réelles de consommation et intervalles semi-ouverts [début, fin) | VALIDÉ |
| V2-015 | Calendrier | Changement en cours de cycle appliqué au prochain cycle complet | VALIDÉ |
| V2-016 | Exhaustivité | Tolérance globale configurable avec exception par compteur | VALIDÉ |
| V2-017 | Exhaustivité | Alerte automatique après cycle et tolérance dépassés | VALIDÉ |
| V2-018 | Exhaustivité | Résolution automatique à la saisie couvrant le cycle ; audit toujours requis | VALIDÉ |
| V2-019 | Index | Contrôle entre relevés réels successifs et consommations, régularisations incluses | VALIDÉ (principe) |
| V2-020 | Alertes | Centre global d'alertes distinct des anomalies | VALIDÉ |
| V2-021 | Alertes | Priorités faible/moyenne/critique configurables et historisées | VALIDÉ |
| V2-022 | Anomalies | Fiche unique partagée agents techniques et financiers | VALIDÉ |
| V2-023 | Anomalies | Responsable principal et intervenants multiples | VALIDÉ |
| V2-024 | Anomalies | Affectation suggérée selon type, réaffectation manuelle habilitée | VALIDÉ |
| V2-025 | Anomalies | Commentaires internes, pièces justificatives et historique | VALIDÉ |
| V2-026 | Anomalies | Cycle Détectée, En vérification, Confirmée, Contestée, Régularisée, Clôturée ; issue Non fondée justifiée | VALIDÉ |
| V2-027 | Paiements | Paiements individuels et groupés | VALIDÉ |
| V2-028 | Paiements | Relation plusieurs-à-plusieurs et paiements partiels | VALIDÉ |
| V2-029 | Paiements | Références ADEB documentaires, sans intégration présumée | VALIDÉ |
| V2-030 | Paiements | Facture en anomalie payable avec autorisation et justification | VALIDÉ |
| V2-031 | Paiements | Paiement ne signifie pas conformité et ne clôture pas l'anomalie | VALIDÉ |
| V2-032 | Validation | Même agent ou double validation selon configuration | VALIDÉ |
| V2-033 | Rôles | Rôles configurables, regroupables et cumulables | VALIDÉ |
| V2-034 | Agents | technical_agent : saisie, audit/contrôle, anomalies techniques | VALIDÉ |
| V2-035 | Agents | finance_agent : paiements, anomalies financières | VALIDÉ |
| V2-036 | Supervision | Rôles de supervision supplémentaires, lecture seule par défaut | VALIDÉ |
| V2-037 | Notifications | Notifications internes par cloche au départ | VALIDÉ |
| V2-038 | Notifications | Affectation et événements pertinents d'anomalie notifient les agents concernés | VALIDÉ |
| V2-039 | Tâches | Pas de module autonome de gestion des tâches | VALIDÉ |
| V2-040 | Dashboard | Tableaux de bord adaptés aux rôles et permissions | VALIDÉ |
| V2-041 | Recherche | Recherche globale et filtres combinables années/dates/périodes/localisation/statuts/etc. | VALIDÉ |
| V2-042 | Rapports | Exports manuels Excel et PDF | VALIDÉ |
| V2-043 | Cartographie | Carte indépendante ; choix emplacement par clic ou GPS | VALIDÉ |
| V2-044 | Cartographie | Marqueurs différenciés selon états/anomalies et clustering | VALIDÉ |
| V2-045 | Cartographie | Pas de carte dans le tableau de bord général | VALIDÉ |
| V2-046 | Établissement | Fiche détaillée regroupant compteurs, abonnements, factures, anomalies, historique | VALIDÉ |
| V2-047 | Compteur | Fiche détaillée, frise chronologique interactive et graphique de consommation | VALIDÉ |
| V2-048 | Consommations | Comparaison de plusieurs compteurs du même établissement reportée | FUTUR |
| V2-049 | Établissement | Tableau de bord global des établissements | VALIDÉ |

## 2. Évolutions explicitement futures

| ID | Fonctionnalité | Statut |
|---|---|---|
| FUT-001 | Scan/photo attaché à une facture | FUTUR |
| FUT-002 | Qualification détaillée réel/estimé/non précisé et déduction automatique | FUTUR |
| FUT-003 | Facture couvrant plusieurs cycles attendus | FUTUR |
| FUT-004 | Comparaison des consommations de plusieurs compteurs d'un établissement | FUTUR |
| FUT-005 | Génération programmée de rapports périodiques | FUTUR |
| FUT-006 | Envoi automatique de rapports | FUTUR |
| FUT-007 | SLA et suivi des échéances/retards | FUTUR |
| FUT-008 | Notifications par e-mail | FUTUR |
| FUT-009 | Import PDF/Excel/OCR automatisé comme processus de saisie | FUTUR / non inclus au démarrage |

## 3. Détails de conception à formaliser

| ID | Domaine | Travail documentaire attendu |
|---|---|---|
| DET-001 | Compteur | Caractéristiques techniques, motifs/justificatifs, remplacement et remise à zéro |
| DET-002 | Assainissement | Catalogue motifs/preuves et traitement des données contradictoires |
| DET-003 | Calendrier | Algorithme d'estimation initiale et cas de périodes partielles/chevauchantes/corrigées |
| DET-004 | Facture | Dictionnaire complet des champs/rubriques et règles arithmétiques/arrondis |
| DET-005 | Index | Contrôles possibles si nature du relevé inconnue, changements/corrections et seuils initiaux |
| DET-006 | Alertes | Catalogue exhaustif, déduplication, réactivation et priorités par défaut |
| DET-007 | Anomalies | Matrice des transitions, autorisations, réouverture et clôture |
| DET-008 | Paiements | Imputation, trop-perçus, remboursements, rejets, annulations et seuils initiaux |
| DET-009 | Permissions | Catalogue atomique, profils de supervision et conflits éventuels |
| DET-010 | Notifications | Catalogue précis des événements et destinataires |
| DET-011 | Tableaux de bord | Widgets et indicateurs détaillés par rôle |
| DET-012 | Rapports | Rapports standards, formules, colonnes et règles d'export |
| DET-013 | Cartographie | Légende, filtres, priorités visuelles et fournisseur de tuiles |
| DET-014 | Administration | Catalogue des paramètres, valeurs initiales et conservation des journaux/pièces |
| DET-015 | Initialisation | Parcours de mise en service de la base vide |
| DET-016 | Qualité | Scénarios d'acceptation et jeux de données de recette |

## 4. Règle de traçabilité
Toute nouvelle décision reçoit un identifiant, un statut explicite (VALIDÉ, FUTUR ou À ARBITRER), est reportée dans le document métier et reliée à un scénario de test lorsque pertinent. Une fonctionnalité FUTUR ne rejoint pas le périmètre initial sans nouvelle validation.

## 5. Historique
- 2026-12-11 : consolidation du registre à partir des décisions exprimées ; distinction entre décisions acquises, évolutions futures et détails de conception.
