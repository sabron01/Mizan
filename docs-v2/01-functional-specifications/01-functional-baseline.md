# Mizan V2 — Socle des exigences fonctionnelles

Statut : baseline consolidée des décisions déjà prises. Les détails signalés comme travaux de conception ne remettent pas en cause les décisions métier validées.

## 1. Référentiel des emplacements, compteurs et abonnements

### Emplacement — VALIDÉ
- Un emplacement représente un lieu physique (école, centre de santé, administration, bâtiment public, logement de fonction, autre type paramétrable).
- Un emplacement peut posséder plusieurs compteurs et un type principal.
- Données prévues : code/identifiant, nom, type, localisation administrative/géographique, adresse, GPS, observations et statut.
- Hiérarchie géographique : gouvernorat > délégation > secteur/localité > emplacement, avec niveaux adaptables.
- Aucun rattachement à une structure organisationnelle responsable.
- Position GPS saisissable manuellement ou choisie par clic sur une carte interactive.

### Compteur et abonnement — VALIDÉ
- Compteur et abonnement sont distincts.
- Le compteur conserve son identité et reste lié au même emplacement durant toute sa vie.
- Une résiliation clôt un épisode d'abonnement sans supprimer le compteur ni son historique ; une réactivation crée un nouvel épisode.
- Chaque compteur conserve l'historique des abonnements, factures et audits.
- Fiche établissement regroupant informations administratives, localisation, compteurs, abonnements, factures, anomalies et historique.
- Fiche compteur regroupant identification, établissement, caractéristiques, abonnements, index, consommations, factures/audits, anomalies, paiements et interventions.
- Frise chronologique interactive : mise en service, résiliations/réactivations, factures, relevés, régularisations, anomalies, paiements et modifications ; filtres par période/type, accès aux objets liés, auteur identifié et historique conservé.
- Graphique d'évolution des consommations par compteur : comparaison des périodes, réel/facturé et relevés estimés lorsque l'information existe, écarts/régularisations, filtres temporels et indicateurs moyenne/minimum/maximum/variation.

Détails de conception à compléter : caractéristiques techniques du compteur, motifs/justificatifs de mise en service et résiliation, remplacement matériel, changement de numéro et remise à zéro d'index.

## 2. Éligibilité à l'assainissement — VALIDÉ
- Valeur par défaut portée par le compteur ; l'abonnement porte l'éligibilité effective et prioritaire pour sa période.
- Changements datés et historisés.
- Audit d'une facture selon l'éligibilité applicable à sa période.
- Une modification ultérieure ne réécrit pas les audits antérieurs ; une réévaluation est explicite et tracée.

Détails de conception : catalogue des motifs/preuves et traitement des données contradictoires. Le principe et la priorité de l'abonnement sont décidés.

## 3. Calendriers et exhaustivité — VALIDÉ
- Périodicité variable par compteur, généralement trimestrielle sans présomption automatique.
- Le mois de mise en service peut influencer la périodicité.
- Calendrier estimé depuis la mise en service, puis confirmé/ajusté à partir des dates réelles de consommation de la première facture ; l'agent saisit la périodicité déclarée.
- Cycles fondés sur les dates réelles de consommation, non sur des trimestres calendaires génériques.
- Intervalles semi-ouverts [début, fin).
- Un changement en cours de cycle prend effet au prochain cycle complet ; ancien calendrier historisé, aucun changement rétroactif du cycle courant.
- Délai de tolérance global configurable (ex. 15/30 jours) et dérogation possible par compteur.
- Alerte automatique si un cycle attendu n'est pas couvert après expiration du délai.
- Saisie d'une facture couvrant le cycle : résolution automatique de l'alerte avec historique conservé ; l'audit de la facture reste obligatoire.

FUTUR : traitement des factures couvrant plusieurs cycles attendus.

Détails de conception : algorithme du calendrier estimatif initial, périodes partielles/chevauchantes/corrigées et règle précise de couverture d'un cycle dans les cas ordinaires.

## 4. Saisie des factures SONEDE — VALIDÉ
- Factures papier saisies manuellement ; identification saisie manuellement.
- Formulaire standardisé retranscrivant fidèlement les rubriques et valeurs, sans copie pixel à pixel de la mise en page.
- Conservation des index, dates/périodes, consommations, prestations, quantités, tarifs/prix unitaires, montants par rubrique, taxes, totaux et autres mentions pertinentes.
- Séparation stricte : données originales retranscrites, calculs Mizan, résultats/constats d'audit. Aucun calcul ne remplace une donnée originale.
- Formulaire évolutif si la présentation SONEDE change.

FUTUR : scan/photo attaché à une facture ; import automatique PDF/Excel ou OCR comme processus initial.

Détails de conception : dictionnaire complet des champs, rubriques facultatives/inconnues et règles arithmétiques/arrondis.

## 5. Contrôle des index et consommations
VALIDÉ — principe métier :
- Contrôle de cohérence entre index successifs et consommations facturées.
- Entre deux relevés réels successifs, comparer la différence des index à la somme des consommations facturées intermédiaires, régularisations incluses.
- Conserver les écarts et leur détail ; seuils configurables.
- Tenir compte des changements de compteur, remises à zéro et corrections d'index pour éviter les faux positifs.

FUTUR : qualification détaillée réel/estimé/non précisé et déduction automatique. En V2 initiale, Mizan ne devine pas la nature d'un relevé et retranscrit les valeurs présentes.

Détails de conception : comportement du contrôle si la qualification est absente, cas de remplacement/correction et valeurs initiales des seuils. Le principe est validé ; l'automatisation complète dépend de la disponibilité des données.

## 6. Alertes — VALIDÉ
- Centre d'alertes global, indépendant des fiches d'anomalie.
- Alerte = signal automatique ; anomalie = dossier pris en charge. Toutes les alertes ne deviennent pas des anomalies.
- Priorités faible, moyenne, critique ; règles configurables, modification manuelle par personne habilitée et historique.
- Alertes de facture manquante selon les règles du chapitre 3.
- Notifications initiales internes par cloche et centre de notifications.

FUTUR : SLA, échéances/retards et notifications e-mail.
Détails de conception : catalogue exhaustif, déduplication/réactivation et priorités par défaut.

## 7. Anomalies — fiche partagée

VALIDÉ :
- Une fiche unique commune aux agents techniques et financiers, réunissant les aspects techniques et financiers.
- Un responsable principal et plusieurs intervenants possibles.
- Affectation suggérée selon le type ; réaffectation manuelle par utilisateur habilité et historisation.
- Commentaires internes partagés, horodatés et attribués à leur auteur, distincts des communications officielles SONEDE.
- Pièces justificatives attachées à la fiche dès le périmètre initial.
- Interventions, changements de statut et modifications historisés ; conservation après correction/clôture.

Cycle de référence VALIDÉ :
Détectée → En cours de vérification → Confirmée → Contestée auprès de la SONEDE → Régularisée → Clôturée.
Issue alternative : Non fondée, avec justification obligatoire et historique conservé.

Détails de conception : matrice des transitions/permissions, réouverture, conditions de clôture et articulation des états techniques/financiers. Le cycle de référence est déjà validé.

## 8. Paiements et rapprochement financier — VALIDÉ
- Paiements groupés (usage courant) et paiements individuels possibles.
- Relation plusieurs-à-plusieurs entre paiements et factures ; paiements partiels autorisés.
- Solde dû calculé automatiquement ; états impayée, partiellement payée, payée.
- Fiche paiement : référence interne, date, mode, montant total, référence ADEB, référence du mécanisme ADEB, note libre, justificatif facultatif et factures concernées.
- Références ADEB documentaires ; aucune intégration directe présumée.
- Modifications/annulations tracées et rapprochement paiements-factures prévu.
- Une facture en anomalie peut être payée par personne habilitée avec justification obligatoire. Paiement ne signifie pas conformité et ne clôture pas l'anomalie.

Validation des paiements — VALIDÉ : règle configurable. Même agent peut préparer et valider ou deuxième valideur obligatoire ; seuils et règles selon paiement individuel/groupé paramétrables ; auteur/date/décision journalisés.

Détails de conception : transitions de paiement, règles d'imputation, trop-perçus, remboursements, rejets, annulations, seuils et valeurs initiales.

## 9. Utilisateurs, rôles et permissions — VALIDÉ
- Rôles configurables, regroupables et cumulables ; un agent peut exercer plusieurs fonctions.
- Permissions distinctes : consultation, création, modification, validation, paiement, clôture, administration, export, etc.
- technical_agent : saisie facture, contrôle/audit et anomalies techniques.
- finance_agent : paiements et anomalies financières.
- Les deux profils travaillent sur la même fiche d'anomalie.
- Rôles supplémentaires de supervision, lecture seule par défaut, sans droit implicite de modifier les données métier.
- Droits et validation des opérations sensibles configurables ; changements de rôles/permissions historisés.
- Pas de module autonome de gestion des tâches.

Détails de conception : catalogue atomique des permissions, rôles/périmètres de supervision et éventuels conflits de rôles.

## 10. Notifications et tableaux de bord — VALIDÉ
- Notifications initiales par cloche, liste horodatée, lu/non lu.
- Notification du responsable lors d'une affectation ; notifications pertinentes aux agents concernés lors des interventions, commentaires, justificatifs, changements de statut et réaffectations.
- Destinataires selon rôles et participation.
- Tableaux de bord adaptés aux rôles/permissions, distinguant données propres et vues globales autorisées.
- Tableau de bord global des établissements : compteurs, abonnements, factures, audits, anomalies et indicateurs financiers.
- Pas de module autonome de tâches et pas de carte dans le tableau de bord général.

FUTUR : notifications e-mail et rapports périodiques automatisés.
Détails de conception : catalogue des événements/destinataires, préférences, anti-spam et widgets/indicateurs détaillés par rôle.

## 11. Recherche, rapports et exports — VALIDÉ
- Recherche globale sur emplacements/établissements, compteurs, abonnements, factures, anomalies, paiements et utilisateurs selon permissions.
- Filtres combinables : années, dates de début/fin, périodes, localisation, types, statuts, montants, références et responsables. Dates de facture, consommation et paiement restent distinctes.
- Exports manuels Excel et PDF, synthétiques ou détaillés, selon permissions ; export des résultats filtrés et traçabilité des exports sensibles.

FUTUR : génération programmée et envoi automatique de rapports périodiques.
Détails de conception : rapports standards, formules d'indicateurs, formats/colonnes et règles d'export des données sensibles.

## 12. Cartographie — VALIDÉ
- Module indépendant dans le menu principal, pas un widget du tableau de bord.
- Positionnement par saisie GPS ou clic sur carte interactive ; ajustement du point avant enregistrement.
- Affichage des emplacements et accès aux fiches.
- Marqueurs différenciés selon statuts et alertes/anomalies ; clustering des marqueurs proches.
- Statut administratif et signalement d'anomalie sont deux dimensions distinctes.

Détails de conception : légende, filtres, priorités visuelles en cas d'états multiples et fournisseur de tuiles à vérifier techniquement.

## 13. Administration — VALIDÉ
Menu comprenant utilisateurs/rôles/permissions, journal d'audit et paramètres. Les paramètres incluent notamment tolérance de facture manquante, seuils et règles configurables.

Détails de conception : catalogue complet des paramètres, valeurs initiales, conservation des journaux/pièces et parcours d'initialisation de la base vide.

## 14. Travaux de spécification détaillée
Les dictionnaires de champs, formules d'audit, cas limites, matrices de transitions/permissions, paramètres initiaux, catalogues de rapports/alertes et scénarios de recette restent à rédiger. Ce sont des travaux nécessaires pour rendre les décisions testables, pas des décisions métier à redemander.
