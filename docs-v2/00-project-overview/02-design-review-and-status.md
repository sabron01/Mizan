# Revue de cohérence documentaire — Mizan V2

- Date : 11 décembre 2026
- Branche : docs-v2

## 1. Résultat

Les échanges de conception déjà disponibles ont été repris pour distinguer :
1. VALIDÉ : le porteur du projet a confirmé le principe ou la règle.
2. FUTUR : la fonctionnalité a explicitement été reportée hors du périmètre initial.
3. Détail de conception à formaliser : le principe métier est acquis, mais les champs, formules, transitions, paramètres ou cas limites restent à spécifier.

Les mentions génériques « À DÉFINIR » qui masquaient des décisions déjà prises ont été retirées. Les détails encore nécessaires sont présentés comme travaux documentaires, pas comme questions à reposer.

## 2. Décisions réintégrées ou clarifiées

La baseline et le registre rendent notamment explicites :
- périodicité propre à chaque compteur, première facture comme confirmation, dates réelles de consommation, tolérance globale avec exception par compteur, changement au prochain cycle complet ;
- alerte automatique de facture manquante et résolution automatique à la saisie d'une facture couvrant le cycle, sans supprimer l'audit ;
- éligibilité assainissement par défaut au compteur et valeur effective prioritaire portée par l'abonnement ;
- fiche d'anomalie unique, responsable principal, intervenants, affectation suggérée selon type, commentaires, justificatifs et cycle de vie validé ;
- paiements individuels/groupés, paiements partiels, références ADEB documentaires, paiement possible d'une facture en anomalie sous justification et validation configurable ;
- rôles cumulables, agents techniques/financiers, supervision en lecture seule par défaut ;
- notifications internes par cloche, recherche globale et filtres combinés, exports Excel/PDF ;
- carte indépendante avec choix du point par clic ou GPS, marqueurs différenciés et clustering ;
- fiches établissement/compteur, frise chronologique et graphique d'évolution des consommations.

## 3. Fonctionnalités explicitement futures

Scan/photo de facture ; qualification détaillée ou automatique des relevés réels/estimés/non précisés ; facture couvrant plusieurs cycles ; comparaison de plusieurs compteurs d'un établissement ; rapports périodiques programmés et envoi automatique ; SLA/retards ; notifications e-mail.

## 4. Travaux documentaires restants

Il reste à détailler les dictionnaires de champs, formules d'audit, cas limites, matrices de transitions/permissions, paramètres initiaux, catalogues de rapports/alertes et scénarios de recette. Ces travaux rendent les décisions validées directement testables ; ils ne constituent pas une remise en cause des choix confirmés.

## 5. Périmètre de cette mise à jour

Révision limitée aux documents de la branche docs-v2. Aucun code applicatif, schéma Prisma, migration ou donnée métier n'a été modifié. La branche n'est pas fusionnée.
