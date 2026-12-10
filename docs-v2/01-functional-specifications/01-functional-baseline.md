# Mizan V2 — Socle des exigences fonctionnelles

- **Statut :** baseline initiale à détailler
- **Portée :** exigences transversales et règles métier déjà décidées
- Les statuts VALIDÉ / À DÉFINIR / FUTUR sont conservés pour éviter de transformer une hypothèse en règle.

## 1. Référentiel des emplacements, compteurs et abonnements

### 1.1 Emplacement physique

**VALIDÉ**
- Un emplacement physique représente le lieu réel : établissement, bâtiment, école, centre de santé, administration, logement de fonction, etc.
- Un emplacement peut posséder plusieurs compteurs.
- Un emplacement possède un type principal, issu d'une liste administrable.
- Les informations prévues comprennent code/identifiant, nom, type, localisation administrative/géographique, adresse, coordonnées, observations et statut.
- La hiérarchie géographique de référence est gouvernorat > délégation > secteur/localité > emplacement. Les niveaux doivent pouvoir être adaptés à l'organisation géographique réelle.
- Aucun champ de rattachement à une structure organisationnelle responsable n'est prévu.
- La localisation GPS peut être saisie ou choisie en cliquant sur une carte interactive.

### 1.2 Compteur et abonnement

**VALIDÉ**
- Le compteur et l'abonnement sont deux entités distinctes.
- Le compteur conserve son identité et son emplacement physique.
- La résiliation met fin à un épisode d'abonnement, sans supprimer le compteur ni son historique.
- Une réactivation crée un nouvel épisode d'abonnement.
- Chaque facture est rattachée à l'épisode d'abonnement applicable.
- Chaque compteur possède son historique de factures, abonnements et audits.

**À DÉFINIR**
- Liste détaillée des caractéristiques techniques d'un compteur.
- Motifs et pièces justificatives des mises en service, résiliations et réactivations.
- Cas de remplacement matériel, changement de numéro ou remise à zéro de l'index.

### 1.3 Éligibilité à l'assainissement

**VALIDÉ**
- L'éligibilité par défaut est portée par le compteur.
- L'abonnement porte l'éligibilité effective pour sa période et peut remplacer la valeur par défaut du compteur.
- Les changements sont datés et historisés.
- Une facture est auditée selon l'éligibilité applicable à sa période.
- Une modification ultérieure ne réécrit pas rétroactivement un audit déjà réalisé ; toute réévaluation doit être une opération explicitement tracée.

**À DÉFINIR**
- Catalogue des motifs et preuves d'éligibilité/exonération.
- Règles de traitement des situations où la valeur du compteur et celle de l'abonnement divergent, au-delà du principe d'override.

## 2. Calendriers et exhaustivité de facturation

**VALIDÉ**
- La périodicité peut varier d'un compteur à l'autre ; elle est généralement trimestrielle, mais ne doit pas être présumée.
- Le mois de mise en service peut influencer le calendrier.
- Le calendrier peut être estimé à partir de la mise en service, puis confirmé à partir des dates réelles de consommation de la première facture.
- L'agent renseigne la périodicité déclarée sur la première facture reçue.
- Les cycles sont déterminés à partir des dates réelles de consommation figurant sur les factures.
- Les intervalles de validité sont semi-ouverts : `[début, fin)`.
- Un changement de calendrier décidé en cours de cycle prend effet au prochain cycle complet. Le calendrier précédent est conservé dans l'historique.
- Un délai de tolérance global est configurable dans les paramètres, avec possibilité de dérogation par compteur.
- Lorsqu'un cycle attendu n'est pas couvert par une facture après expiration du délai de tolérance, Mizan génère une alerte de facture manquante.
- Lorsqu'une facture saisie couvre le cycle attendu, l'alerte correspondante est automatiquement résolue, avec conservation de son historique.
- La résolution de l'alerte ne vaut pas validation de conformité de la facture : l'audit normal reste obligatoire.

**FUTUR**
- Reconnaissance d'une facture couvrant plusieurs cycles attendus ou une période exceptionnelle plus longue.

**À DÉFINIR**
- Algorithme précis de génération du calendrier estimatif initial.
- Cas des factures qui se chevauchent, des périodes partielles et des périodes corrigées.
- Définition exacte de la couverture d'un cycle par une facture, hors cas multi-cycles reporté.

## 3. Saisie et structure des factures SONEDE

**VALIDÉ**
- La facture est reçue sous forme papier et saisie manuellement.
- L'identification de la facture est saisie manuellement.
- Le formulaire standardisé retranscrit fidèlement les informations présentes, sans reproduction graphique exacte du document papier.
- Le formulaire préserve les rubriques et valeurs originales pertinentes : index, dates et période de consommation, consommations, prestations, quantités, tarifs/prix unitaires, montants par rubrique, taxes, totaux et autres mentions nécessaires.
- Trois couches de données sont séparées :
  1. données originales retranscrites ;
  2. calculs produits par Mizan ;
  3. résultats et constats d'audit.
- Aucune donnée originale ne doit être écrasée par une valeur calculée.
- Le formulaire doit pouvoir évoluer si la présentation des factures SONEDE change.

**FUTUR**
- Scan ou photographie attaché directement à la facture.
- Import automatique PDF/Excel ou OCR, non prévu comme processus principal initial.

**À DÉFINIR**
- Dictionnaire complet des rubriques et champs de facture.
- Gestion des champs facultatifs, rubriques inconnues ou évolutions de formulaire.
- Règles de contrôle arithmétique et tolérances d'arrondis.

## 4. Contrôle des index et consommations

**VALIDÉ — principe métier**
- Mizan doit permettre de contrôler la cohérence entre index successifs et consommations facturées.
- Entre deux relevés réels successifs, la différence des index doit être comparée à la somme des consommations facturées pour les périodes intermédiaires, en tenant compte des régularisations.
- Les écarts calculés et leur détail doivent être conservés pour expliquer l'alerte ou l'anomalie.
- Les seuils d'écart doivent être configurables.
- Le contrôle doit prendre en compte les changements de compteur, remises à zéro et corrections d'index pour éviter les faux positifs.

**FUTUR**
- Qualification détaillée à la saisie de chaque relevé comme réel, estimé ou non précisé, ainsi que toute déduction automatique de cette qualification. Pour le périmètre initial, Mizan ne doit pas deviner la nature du relevé.

**À DÉFINIR**
- Règles opérationnelles de saisie et de contrôle en l'absence de qualification du relevé.
- Traitement des changements de compteur, remises à zéro, index corrigés et régularisations complexes.
- Valeurs initiales et portée des seuils d'écart.

## 5. Alertes

**VALIDÉ**
- Les alertes sont globales et regroupées dans un centre d'alertes indépendant des fiches d'anomalies.
- Une alerte est un signal produit par une règle de contrôle ; une anomalie est un dossier de traitement.
- Toutes les alertes ne doivent pas nécessairement devenir des anomalies confirmées.
- Les priorités sont faible, moyenne et critique.
- Les règles d'attribution de priorité sont configurables et une modification manuelle par un utilisateur habilité est possible.
- L'historique des changements de priorité est conservé.
- Les alertes de facture manquante suivent les règles du chapitre 2.
- Les notifications initiales sont internes à l'application, via une cloche et un centre de notifications. Les notifications e-mail sont futures.

**À DÉFINIR**
- Catalogue exhaustif des règles d'alerte et leurs paramètres.
- Prévention des alertes dupliquées et règles de réactivation.
- Correspondance entre catégories d'alertes et priorités par défaut.

**FUTUR**
- SLA, échéances, délais de traitement et alertes de retard.

## 6. Anomalies — fiche partagée

### 6.1 Structure et collaboration

**VALIDÉ**
- Une anomalie possède une seule fiche, partagée entre agents techniques et financiers.
- La fiche réunit les informations techniques et financières.
- Chaque anomalie possède un responsable principal et peut avoir plusieurs intervenants.
- Le responsable principal est proposé automatiquement selon le type d'anomalie ; un utilisateur habilité peut le modifier.
- Les réaffectations sont historisées.
- Les agents concernés peuvent ajouter des commentaires internes horodatés et attribués à leur auteur.
- Les commentaires internes sont distincts des communications officielles avec la SONEDE.
- Les pièces justificatives sont attachées à la fiche d'anomalie dès le périmètre initial.
- Les documents indiquent au minimum l'auteur, la date et une description.
- Les modifications, interventions et changements de statut sont historisés.
- Une anomalie ne disparaît pas après correction.

### 6.2 Cycle de vie de référence

Le cycle de référence proposé et validé est :

`Détectée → En cours de vérification → Confirmée → Contestée auprès de la SONEDE → Régularisée → Clôturée`

Une anomalie peut également être classée **Non fondée**, avec justification obligatoire et conservation de la trace.

**À DÉFINIR**
- Transitions autorisées, rôles autorisés et conditions de chaque transition.
- Possibilité de retour à un état antérieur et conditions de réouverture.
- Distinguer les états de traitement des décisions techniques et financières lorsque les deux dimensions ne progressent pas au même rythme.

## 7. Paiements et rapprochement financier

**VALIDÉ**
- Les paiements groupés sont fréquents, mais le paiement d'une facture individuelle est également possible.
- Un paiement peut couvrir plusieurs factures et une facture peut être réglée par plusieurs paiements.
- Les paiements partiels sont autorisés.
- Le solde dû est calculé automatiquement.
- Le statut de paiement d'une facture distingue impayée, partiellement payée et payée.
- Une fiche de paiement comprend notamment référence interne, date, mode individuel/groupé, montant total, référence ADEB, référence du mécanisme ADEB, observation libre, justificatif facultatif et factures concernées.
- Les références ADEB sont conservées comme références documentaires ; aucune intégration directe n'est présumée.
- Toute modification ou annulation d'un paiement est tracée.
- Le rapprochement entre paiements groupés et factures est prévu.
- Une facture avec anomalie peut être payée par un utilisateur habilité, avec justification obligatoire. Le paiement ne valide pas la conformité et ne clôture pas l'anomalie.
- La décision de paiement, son auteur, sa date et sa justification sont journalisés.

### 7.1 Validation des paiements

**VALIDÉ**
La règle est configurable. Selon les paramètres, Mizan peut autoriser le même agent à préparer et valider un paiement ou exiger un deuxième valideur. Des seuils de montant et des règles distinctes pour paiements individuels/groupés pourront être paramétrés. Les rôles autorisés et toutes les décisions sont tracés.

**À DÉFINIR**
- Matrice détaillée des statuts et transitions de paiement.
- Règles d'imputation d'un paiement sur plusieurs factures.
- Gestion des trop-perçus, remboursements, rejets et annulations.
- Seuils et règles initiales de validation.

## 8. Utilisateurs, rôles et permissions

**VALIDÉ**
- Les rôles sont configurables, regroupables et non figés.
- Un utilisateur peut recevoir plusieurs rôles et cumuler plusieurs responsabilités.
- Les permissions sont distinctes : consultation, création, modification, validation, paiement, clôture, administration, export, etc.
- Les rôles de référence sont :
  - `technical_agent` : saisie des factures, contrôle/audit, traitement des anomalies techniques ;
  - `finance_agent` : gestion des paiements, traitement des anomalies financières.
- Le traitement des anomalies est partagé : les deux profils travaillent sur la même fiche.
- Des rôles supplémentaires de supervision sont prévus. Leur accès est en lecture seule par défaut.
- La supervision n'accorde pas automatiquement le droit de modifier les données métier.
- Les règles de validation des opérations sensibles sont configurables.
- Les changements de rôles et de permissions doivent être historisés.

**À DÉFINIR**
- Catalogue complet des permissions atomiques.
- Rôles de supervision initiaux et périmètres de consultation.
- Règles de cumul de rôles et éventuels conflits d'intérêts.
- Matrice précise des actions sensibles nécessitant une validation.

## 9. Notifications et tableaux de bord

**VALIDÉ**
- Notifications internes via une cloche dans l'en-tête.
- Compteur de notifications non lues, liste horodatée, marquage lu/non lu et accès direct à la fiche concernée.
- Notification du responsable lors de l'affectation d'une anomalie.
- Notifications pertinentes lors des interventions, commentaires, justificatifs, changements de statut et réaffectations.
- Les destinataires sont déterminés selon les rôles et la participation au dossier.
- Chaque agent dispose d'un tableau de bord adapté à ses rôles et permissions.
- Le tableau de bord distingue les opérations propres à l'agent des opérations globales qu'il est autorisé à consulter.
- Les vues techniques, financières et de supervision sont adaptées aux responsabilités.
- Aucun module autonome de gestion des tâches n'est prévu.

**À DÉFINIR**
- Liste définitive des événements notifiables, préférences utilisateur et règles anti-spam.
- Widgets et indicateurs exacts par rôle.

## 10. Recherche, rapports et exports

**VALIDÉ**
- Recherche globale : emplacements/établissements, compteurs, abonnements, factures, anomalies, paiements et utilisateurs selon les permissions.
- Filtres combinables : année, date de début/fin, période de consommation, dates de facture, dates de paiement, localisation, type, statut, montant, référence et responsable.
- Les différentes notions de dates doivent rester distinctes dans les filtres.
- Tableau de bord global des établissements : compteurs, abonnements, factures, audits, anomalies et indicateurs financiers.
- Exports manuels Excel et PDF, détaillés ou synthétiques, selon les permissions.
- Exporter les résultats filtrés et tracer les exports sensibles.
- Les rapports périodiques automatiques sont reportés au futur.

**À DÉFINIR**
- Liste des rapports standards et formules de chaque indicateur.
- Formats exacts des exports, colonnes, pagination et limites.
- Règles d'export des données sensibles.

## 11. Cartographie

**VALIDÉ**
- La carte est un module indépendant, pas un widget du tableau de bord général.
- La position d'un emplacement peut être saisie manuellement ou choisie en cliquant sur une carte interactive.
- Le marqueur peut être ajusté avant enregistrement.
- La carte affiche les emplacements et permet d'ouvrir les fiches associées.
- Des marqueurs visuellement distincts représentent les états des emplacements/compteurs et les alertes/anomalies.
- Un emplacement administrativement actif ne devient pas inactif parce qu'il porte une anomalie : statut et signalement sont deux dimensions différentes.
- Les marqueurs proches sont regroupés automatiquement (clustering).

**À DÉFINIR**
- Priorité visuelle lorsqu'un même emplacement porte plusieurs états ou plusieurs anomalies.
- Légende exacte, filtres cartographiques et comportement au clic.
- Choix du fournisseur de tuiles cartographiques et contraintes de disponibilité/licence, à vérifier dans le socle actuel.

## 12. Administration

**VALIDÉ**
Le module Administration conserve :
1. Utilisateurs, rôles, permissions et accès.
2. Journal d'audit.
3. Paramètres.

Les paramètres comprennent notamment les règles globales de tolérance de factures manquantes et les seuils/configurations métier qui seront définis.

**À DÉFINIR**
- Catalogue complet des paramètres administrables.
- Politique de conservation des journaux et pièces jointes.
- Procédure d'initialisation de la base vide.
