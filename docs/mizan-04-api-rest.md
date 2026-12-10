# Mizan — Spécification API REST

**Base** : `/api/v1`
**Format** : JSON UTF-8
**Authentification** : `Authorization: Bearer <access_token>` (l'interface web passe par le BFF Next.js).
**Documentation** : OpenAPI généré sur `/api/docs`, JSON sur `/api/docs-json`.

**État d'implémentation au 2 décembre 2026** : les routes d'authentification, comptes, rôles,
permissions, audit, paramètres, lecture des exercices, tableau de bord, catégories, lieux et
compteurs sont présentes. Pour les routes des lieux et compteurs, voir `apps/api/src/modules/inventory`.
Les routes de relevés, facturation, assainissement, rapprochement, documents et courriers ci-dessous
restent des spécifications tant que leurs modules ne sont pas implémentés.

---

## 1. Conventions

### 1.1 En-têtes

| En-tête | Usage |
|---|---|
| `Authorization` | Jeton d'accès. |
| `Accept-Language` | `fr` (défaut) ou `ar`. |
| `X-Request-Id` | Corrélation ; généré si absent. |
| `Idempotency-Key` | Obligatoire sur les créations sensibles et les imports. |
| `If-Match` | Version attendue pour les mises à jour (ou champ `version` dans le corps). |

### 1.2 Pagination

Requête : `?page=1&pageSize=20` (défaut 20, max 100).

Réponse :

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 186,
    "totalPages": 10
  }
}
```

### 1.3 Filtres et tri

- Dates ISO 8601 : `2026-01-31`, `2026-01-01T00:00:00Z`.
- Tri : `sort=invoiceDate` ou `sort=-invoiceDate` (liste blanche par endpoint).
- Filtres explicites, jamais de langage de requête libre.
- Les énumérations sont en anglais minuscule (`to_verify`, `validated`).

### 1.4 Erreurs (RFC 7807)

```json
{
  "type": "https://api.mizan.tn/errors/validation",
  "title": "Validation échouée",
  "status": 422,
  "code": "VALIDATION_ERROR",
  "detail": "La quantité doit être positive.",
  "instance": "/api/v1/invoices",
  "errors": [
    { "field": "quantityM3", "code": "MIN", "message": "La quantité doit être supérieure ou égale à 0." }
  ],
  "traceId": "01J..."
}
```

Codes principaux : `UNAUTHENTICATED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404), `VALIDATION_ERROR` (422), `VERSION_CONFLICT` (409), `SELF_VALIDATION_FORBIDDEN` (403), `EXERCISE_CLOSED` (409), `DUPLICATE` (409), `RATE_LIMITED` (429).

### 1.5 Idempotence et concurrence

- `Idempotency-Key` sur `POST /invoices`, `POST /correspondences`, `POST /reports/comprehensive/pdf`, imports et paiements.
- Clé conservée 24 h ; une seconde requête identique renvoie le même résultat.
- Mise à jour d'un objet versionné : `version` obligatoire ; sinon `409 VERSION_CONFLICT`.

### 1.6 Limitation de débit

- Connexion : 5 tentatives/minute/IP.
- API authentifiée : 120 requêtes/minute/utilisateur.
- Génération PDF : 10 demandes/heure/utilisateur.

---

## 2. Authentification

| Méthode | Endpoint | Permission | Description |
|---|---|---|---|
| POST | `/auth/login` | Public | Connexion ; renvoie les tokens et le profil. |
| POST | `/auth/refresh` | Refresh token | Rotation du refresh token. |
| POST | `/auth/logout` | Authentifié | Révocation du refresh token. |
| GET | `/auth/me` | Authentifié | Profil, rôles et permissions effectives. |
| PATCH | `/auth/me` | Authentifié | Langue, téléphone, nom affiché. |
| POST | `/auth/change-password` | Authentifié | Changement de mot de passe. |
| POST | `/auth/forgot-password` | Public (P2) | Demande de réinitialisation. |
| POST | `/auth/reset-password` | Public (P2) | Réinitialisation par jeton. |

**Exemple de connexion**

```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "agent.financier@tataouine.tn",
  "password": "••••••••••••",
  "locale": "fr"
}
```

```json
{
  "accessToken": "eyJ...",
  "refreshToken": "rt_...",
  "expiresIn": 900,
  "user": {
    "id": "uuid",
    "email": "agent.financier@tataouine.tn",
    "firstName": "Sami",
    "lastName": "Ben Ali",
    "locale": "fr",
    "roles": ["agent_financier"],
    "permissions": ["invoices.read", "invoices.create", "invoices.update", "invoices.export"]
  }
}
```

> En production web, les tokens sont posés en cookies httpOnly par le BFF et ne sont pas renvoyés au navigateur.

---

## 3. Utilisateurs, rôles et permissions

| Méthode | Endpoint | Permission |
|---|---|---|
| GET | `/users` | `users.read` |
| POST | `/users` | `users.create` |
| GET | `/users/:id` | `users.read` |
| PATCH | `/users/:id` | `users.update` |
| DELETE | `/users/:id` | `users.delete` |
| POST | `/users/:id/activate` | `users.update` |
| POST | `/users/:id/deactivate` | `users.update` |
| POST | `/users/:id/reset-password` | `users.update` |
| PUT | `/users/:id/roles` | `users.manage_roles` |
| GET | `/roles` | `roles.read` |
| POST | `/roles` | `roles.manage` |
| GET | `/roles/:id` | `roles.read` |
| PATCH | `/roles/:id` | `roles.manage` |
| DELETE | `/roles/:id` | `roles.manage` |
| GET | `/roles/:id/permissions` | `roles.read` |
| PUT | `/roles/:id/permissions` | `roles.manage` |
| GET | `/permissions` | `roles.read` |

---

## 4. Paramètres, exercices et périodes

| Méthode | Endpoint | Permission |
|---|---|---|
| GET | `/settings` | `settings.read` |
| PUT | `/settings` | `settings.manage` |
| GET | `/exercises` | `exercises.read` |
| POST | `/exercises` | `exercises.manage` |
| PATCH | `/exercises/:id` | `exercises.manage` |
| POST | `/exercises/:id/close` | `exercises.manage` |
| POST | `/exercises/:id/reopen` | `exercises.manage` |
| GET | `/periods` | `periods.read` |
| POST | `/periods` | `periods.manage` |
| PATCH | `/periods/:id` | `periods.manage` |
| DELETE | `/periods/:id` | `periods.manage` |

**Clôture d'exercice**

```http
POST /api/v1/exercises/{id}/close
Content-Type: application/json

{ "reason": "Clôture de l'exercice 2025", "version": 3 }
```

Réponse `409 EXERCISE_CLOSED` si des factures sont encore en attente de validation, sauf `force: true` avec permission administrateur et motif.

---

## 5. Référentiels

### 5.1 Catégories

| Méthode | Endpoint | Permission |
|---|---|---|
| GET | `/categories` | `categories.read` |
| POST | `/categories` | `categories.manage` |
| PATCH | `/categories/:id` | `categories.manage` |
| DELETE | `/categories/:id` | `categories.manage` |

### 5.2 Lieux

| Méthode | Endpoint | Permission |
|---|---|---|
| GET | `/places` | `places.read` |
| POST | `/places` | `places.create` |
| GET | `/places/:id` | `places.read` |
| PATCH | `/places/:id` | `places.update` |
| DELETE | `/places/:id` | `places.delete` |
| GET | `/places/:id/meters` | `meters.read` |

### 5.3 Compteurs

| Méthode | Endpoint | Permission |
|---|---|---|
| GET | `/meters` | `meters.read` |
| POST | `/meters` | `meters.create` |
| GET | `/meters/:id` | `meters.read` |
| PATCH | `/meters/:id` | `meters.update` |
| DELETE | `/meters/:id` | `meters.delete` |
| POST | `/meters/:id/status` | `meters.update` |
| GET | `/meters/:id/history` | `meters.read` |
| GET | `/meters/:id/assignments` | `meters.read` |
| GET | `/meters/:id/readings` | `readings.read` |
| GET | `/meters/:id/invoices` | `invoices.read` |
| PATCH | `/meters/:id/location` | `map.update` |

**Création d'un compteur**

```json
{
  "code": "M-037",
  "sonedeNumber": "123456789",
  "placeId": "uuid",
  "status": "active",
  "installedAt": "2026-01-15",
  "latitude": 32.9297,
  "longitude": 10.4518,
  "notes": "Compteur du stade annexe"
}
```

La création initialise l'historique du statut et de l'affectation. Lorsqu'un `PATCH /meters/:id`
change `placeId`, `assignmentReason` est obligatoire. Le changement de lieu et l'écriture de son
historique sont atomiques. `GET /meters/:id` fournit la fiche bilingue, les historiques complets et
les totaux agrégés de relevés et de factures pour l'impression.

---

## 6. Relevés et tarifs

| Méthode | Endpoint | Permission |
|---|---|---|
| GET | `/readings` | `readings.read` |
| POST | `/readings` | `readings.create` |
| GET | `/readings/:id` | `readings.read` |
| PATCH | `/readings/:id` | `readings.update` |
| DELETE | `/readings/:id` | `readings.delete` |
| POST | `/readings/:id/validate` | `readings.validate` (P2) |
| POST | `/readings/import` | `readings.create` (P2) |
| GET | `/tariffs` | `tariffs.read` |
| POST | `/tariffs` | `tariffs.manage` |
| PATCH | `/tariffs/:id` | `tariffs.manage` |
| DELETE | `/tariffs/:id` | `tariffs.manage` |

**Création d'un relevé**

```json
{
  "meterId": "uuid",
  "periodId": "uuid",
  "readingDate": "2026-03-31",
  "previousIndex": 1250.000,
  "currentIndex": 1310.000,
  "source": "field",
  "agentId": "uuid",
  "notes": "Relevé contradictoire"
}
```

La quantité est calculée (`currentIndex - previousIndex`) et contrôlée : index courant inférieur, écart nul ou doublon de date déclenchent une anomalie.

---

## 7. Factures

| Méthode | Endpoint | Permission |
|---|---|---|
| GET | `/invoices` | `invoices.read` |
| POST | `/invoices` | `invoices.create` |
| GET | `/invoices/:id` | `invoices.read` |
| PATCH | `/invoices/:id` | `invoices.update` |
| DELETE | `/invoices/:id` | `invoices.delete` |
| POST | `/invoices/:id/validate` | `invoices.validate` |
| POST | `/invoices/:id/dispute` | `invoices.update` |
| POST | `/invoices/:id/cancel` | `invoices.validate` |
| GET | `/invoices/:id/pdf` | `invoices.read` |
| GET | `/invoices/export` | `invoices.export` |
| POST | `/invoices/:id/payments` | `invoices.update` (P3) |
| POST | `/invoices/:id/credit-note` | `invoices.validate` (P3) |

### 7.1 Création

```http
POST /api/v1/invoices
Idempotency-Key: 8f14e45f-ea3b-4c1a-9f0e-2b7c9d1a6e3f
Content-Type: application/json

{
  "meterId": "uuid",
  "periodId": "uuid",
  "invoiceDate": "2026-04-05",
  "dueDate": "2026-05-05",
  "previousIndex": 1250.000,
  "currentIndex": 1310.000,
  "quantityM3": 60.000,
  "sonedeInvoiceNumber": "SN-2026-004512",
  "lines": [
    { "type": "water", "labelFr": "Eau potable", "labelAr": "مياه الشرب", "quantity": 60, "unitPrice": 1.500 },
    { "type": "sanitation", "labelFr": "Assainissement", "labelAr": "التطهير", "quantity": 60, "unitPrice": 0.300 }
  ],
  "notes": "Facture trimestrielle"
}
```

Réponse `201` : facture au statut `to_verify`, totaux calculés.

### 7.2 Validation obligatoire

```http
POST /api/v1/invoices/{id}/validate
Content-Type: application/json

{ "comment": "Montants et index vérifiés.", "version": 1 }
```

- Permission `invoices.validate` requise.
- Le validateur doit être différent de `createdById` ; sinon `403 SELF_VALIDATION_FORBIDDEN`.
- Statut `to_verify` uniquement.
- Résultat : `validated`, `validatedBy`, `validatedAt`.
- Le contenu d'une facture validée ne peut plus être modifié ; les transitions de paiement, d'annulation ou d'avoir restent possibles selon les permissions.

### 7.3 Cycle de vie

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> to_verify: soumettre
  to_verify --> validated: valider (autre agent)
  to_verify --> disputed: contester
  validated --> disputed: contester
  validated --> partially_paid: paiement partiel
  validated --> paid: paiement total
  partially_paid --> paid: solde
  to_verify --> cancelled: annuler
  validated --> cancelled: annuler avec motif
  validated --> credit_note: avoir
  disputed --> validated: résolution
  disputed --> cancelled: annulation
```

### 7.4 Liste et filtres

`GET /invoices?exerciseId=&periodId=&meterId=&status=&categoryId=&dateFrom=&dateTo=&q=&page=&pageSize=&sort=-invoiceDate`

Réponse : lignes enrichies (compteur, lieu, catégorie, statut, reste dû).

### 7.5 Export

`GET /invoices/export?format=csv|xlsx&...filtres`

- Respecte les filtres et la langue active.
- CSV UTF-8 avec BOM ; XLSX avec en-têtes localisés.
- Journalisé dans l'audit.

---

## 8. Assainissement

| Méthode | Endpoint | Permission |
|---|---|---|
| GET | `/sanitation/rules` | `sanitation.read` |
| POST | `/sanitation/rules` | `sanitation.update` |
| PATCH | `/sanitation/rules/:id` | `sanitation.update` |
| DELETE | `/sanitation/rules/:id` | `sanitation.update` |
| GET | `/sanitation/alerts` | `sanitation.read` |
| GET | `/sanitation/alerts/:id` | `sanitation.read` |
| PATCH | `/sanitation/alerts/:id` | `sanitation.update` |
| POST | `/sanitation/alerts/:id/claim` | `sanitation.update` |
| POST | `/sanitation/alerts/:id/refund` | `sanitation.validate` |
| POST | `/sanitation/alerts/:id/reject` | `sanitation.validate` |
| GET | `/sanitation/summary` | `sanitation.read` |

**Mise à jour d'une alerte**

```json
{
  "status": "disputed",
  "claimedAmount": 120.000,
  "assigneeId": "uuid",
  "notes": "Réclamation déposée auprès de SONEDE.",
  "version": 2
}
```

**Enregistrement d'un remboursement**

```json
{
  "obtainedAmount": 120.000,
  "refundedAmount": 120.000,
  "refundDate": "2026-06-30",
  "notes": "Avoir appliqué sur la facture suivante."
}
```

---

## 9. Rapprochement

| Méthode | Endpoint | Permission |
|---|---|---|
| GET | `/reconciliation/cycles` | `reconciliation.read` |
| GET | `/reconciliation/findings` | `reconciliation.read` |
| POST | `/reconciliation/findings` | `reconciliation.update` |
| GET | `/reconciliation/findings/:id` | `reconciliation.read` |
| POST | `/reconciliation/findings/:id/validate` | `reconciliation.validate` |
| POST | `/reconciliation/findings/:id/regularize` | `reconciliation.update` |
| POST | `/reconciliation/findings/:id/claim` | `reconciliation.update` |
| POST | `/reconciliation/findings/:id/close` | `reconciliation.validate` |
| GET | `/reconciliation/export` | `reconciliation.export` |

**Calcul des cycles**

`GET /reconciliation/cycles?meterId=&exerciseId=&periodId=&thresholdAmount=0.500`

Réponse : lignes calculées avec `billedQuantity`, `actualQuantity`, `quantityGap`, `unitPrice`, `amountGap`, `classification` (`matched`/`surplus`/`deficit`/`pending`/`anomaly`).

**Persister un écart**

```json
{
  "meterId": "uuid",
  "periodId": "uuid",
  "readingId": "uuid",
  "billedQuantity": 220.000,
  "actualQuantity": 190.000,
  "unitPrice": 1.500
}
```

**Régulariser**

```http
POST /api/v1/reconciliation/findings/{id}/regularize
Content-Type: application/json

{ "invoiceDate": "2026-04-30", "notes": "Facture de régularisation pour écart de 30 m³." }
```

Crée une facture de régularisation liée, passe l'écart à `regularized`.

**Réclamer**

```http
POST /api/v1/reconciliation/findings/{id}/claim
Content-Type: application/json

{ "templateCode": "reconciliation_claim", "recipientOrg": "sonede" }
```

Crée un courrier brouillon lié, passe l'écart à `claimed`.

---

## 10. Tableau de bord

| Méthode | Endpoint | Permission |
|---|---|---|
| GET | `/dashboard/kpis` | `reports.read` |
| GET | `/dashboard/series` | `reports.read` |
| GET | `/dashboard/alerts` | `reports.read` |
| GET | `/dashboard/export` | `reports.export` |

**Paramètres** : `exerciseId`, `categoryId`, `dateFrom`, `dateTo`.

**KPI retournés** : compteurs total/actifs/arrêtés/annulés, factures, quantité, assainissement, montant total, taux de recouvrement, reste dû, validations en attente, alertes à traiter, écarts de rapprochement, économies obtenues.

**Séries** : `groupBy=year|period|category`, `metric=meters|invoices|quantity|sanitation|amount|recovery`.

---

## 11. Rapports et documents

| Méthode | Endpoint | Permission |
|---|---|---|
| GET | `/reports/comprehensive` | `reports.read` |
| POST | `/reports/comprehensive/pdf` | `reports.export` |
| GET | `/reports/jobs/:jobId` | `reports.export` |
| GET | `/reports/documents` | `reports.read` |
| GET | `/reports/documents/:id/download` | `reports.read` |
| GET | `/reports/registry` | `reports.read` |
| GET | `/reports/registry/export` | `reports.export` |

**Demande de PDF**

```http
POST /api/v1/reports/comprehensive/pdf
Idempotency-Key: 0d1f...
Content-Type: application/json

{
  "exerciseId": "uuid",
  "periodId": null,
  "categoryId": null,
  "status": "all",
  "includeAllMeters": true,
  "locale": "fr",
  "bilingual": false
}
```

Réponse `202` :

```json
{ "jobId": "job_123", "status": "queued" }
```

Puis `GET /reports/jobs/job_123` → `{ "status": "completed", "documentId": "uuid", "downloadUrl": "..." }`.

**Langues** : `fr` (défaut), `ar`, `bilingual`.

---

## 12. Correspondances

| Méthode | Endpoint | Permission |
|---|---|---|
| GET | `/correspondence-templates` | `correspondences.read` |
| POST | `/correspondence-templates` | `correspondences.update` |
| PATCH | `/correspondence-templates/:id` | `correspondences.update` |
| GET | `/correspondences` | `correspondences.read` |
| POST | `/correspondences` | `correspondences.create` |
| GET | `/correspondences/:id` | `correspondences.read` |
| PATCH | `/correspondences/:id` | `correspondences.update` |
| DELETE | `/correspondences/:id` | `correspondences.delete` |
| POST | `/correspondences/:id/send` | `correspondences.validate` |
| POST | `/correspondences/:id/events` | `correspondences.update` |
| POST | `/correspondences/:id/close` | `correspondences.validate` |
| GET | `/correspondences/:id/pdf` | `correspondences.read` |
| GET | `/correspondences/export` | `correspondences.export` |

**Création**

```json
{
  "templateCode": "sanitation_refund",
  "recipientOrg": "sonede",
  "recipientName": "M. le Directeur régional SONEDE Tataouine",
  "subjectFr": "Demande de remboursement des redevances d'assainissement",
  "subjectAr": "طلب استرجاع معاليم التطهير",
  "bodyFr": "Madame, Monsieur, ...",
  "bodyAr": "تحية طيبة وبعد، ...",
  "date": "2026-04-10",
  "meterId": "uuid",
  "sanitationAlertId": "uuid"
}
```

**Envoi** : `POST /correspondences/{id}/send` → statut `sent`, `sentAt`, numéro `CORR-2026-0001`, entrée dans le registre.

**Événement de suivi** :

```json
{ "type": "response", "eventDate": "2026-05-02", "notes": "Réponse favorable reçue." }
```

---

## 13. Fichiers, audit et administration

| Méthode | Endpoint | Permission |
|---|---|---|
| POST | `/files` | `files.upload` |
| GET | `/files/:id` | `files.read` |
| GET | `/files/:id/download` | `files.read` |
| DELETE | `/files/:id` | `files.delete` |
| GET | `/audit-logs` | `audit.read` |
| GET | `/audit-logs/export` | `audit.read` |
| GET | `/admin/anomalies` | `settings.manage` |
| POST | `/admin/anomalies/scan` | `settings.manage` |
| GET | `/admin/trash` | `settings.manage` |
| POST | `/admin/trash/:entity/:id/restore` | `settings.manage` |
| DELETE | `/admin/trash/:entity/:id` | `settings.manage` |
| POST | `/admin/backups` | `backups.manage` |
| GET | `/admin/backups` | `backups.manage` |

> La restauration complète d'une sauvegarde s'effectue par procédure d'exploitation (document 06), pas par l'API web.

---

## 14. Notifications et santé

| Méthode | Endpoint | Permission |
|---|---|---|
| GET | `/notifications` | Authentifié |
| PATCH | `/notifications/:id/read` | Authentifié |
| PATCH | `/notifications/read-all` | Authentifié |
| GET | `/health/live` | Public |
| GET | `/health/ready` | Public |
| GET | `/metrics` | Réseau interne (optionnel) |

---

## 15. Règles d'autorisation par endpoint

1. Chaque endpoint vérifie l'authentification, puis la permission.
2. Les listes et détails appliquent la permission de lecture du module.
3. Les actions de validation vérifient en plus la séparation des tâches.
4. Les exports vérifient la permission d'export du module.
5. Les endpoints d'administration ne sont accessibles qu'à l'administrateur.
6. Les erreurs d'autorisation ne révèlent pas l'existence d'un objet non autorisé.

---

## 16. OpenAPI et contrat

- OpenAPI 3.1 généré à partir des contrôleurs et DTO.
- Les schémas Zod partagés servent de source de vérité pour les types front/back.
- Un test CI vérifie que le contrat OpenAPI est à jour.
- Les breaking changes imposent une nouvelle version (`/api/v2`).

---

## 8. Contrats API complémentaires — SONEDE v1.0 (cible)

> Les routes ci-dessous constituent le contrat fonctionnel cible à implémenter et valider. Leur présence dans cette documentation ne signifie pas qu'elles existent déjà dans l'API actuelle. Les noms et DTO définitifs devront rester cohérents avec les conventions du contrôleur NestJS existant.

### 8.1 Calendriers de facturation

- `GET /meters/:meterId/billing-schedule` : calendrier actif et historique.
- `POST /meters/:meterId/billing-schedules` : créer une nouvelle version avec `startMonth`, `cycleMonths`, `effectiveFrom`.
- `GET /meters/:meterId/expected-invoices` : périodes attendues et état de réception.
- Une modification crée une nouvelle version datée ; elle ne réécrit pas les périodes passées.

### 8.2 Factures SONEDE

- Étendre la création/édition de facture avec `periodStartDate`, `periodEndDate`, `readingType`, `billedConsumptionM3` nullable, `actualConsumptionM3` nullable et `isProvisional`.
- `readingType` accepte `real`, `estimated`, `no_new_index`.
- Une quantité absente est transmise comme `null`, jamais comme zéro par défaut.
- Conserver séparément les montants de lignes ; le rapprochement utilise exclusivement la ligne ou le montant de type `water`.

### 8.3 Tarification

- `GET /tariff-grids` : filtrage par catégorie, compteur et date d'effet.
- `POST /tariff-grids` : création d'une grille et de ses paliers.
- `PATCH /tariff-grids/:id` : modification contrôlée ; une version utilisée historiquement ne doit pas être réécrite au détriment des calculs passés.
- Sélection : grille compteur, sinon catégorie. Si aucune grille n'est applicable, retourner un résultat de calcul non automatique et une anomalie explicite.
- Le résultat expose le palier sélectionné, le prix unitaire, la quantité totale et le montant d'eau calculé selon la règle non marginale.

### 8.4 Assainissement

- `GET /meters/:meterId/sanitation-status?at=YYYY-MM-DD` : statut applicable à la date.
- `POST /meters/:meterId/sanitation-status-history` : nouveau statut et date d'effet.
- Si le statut change au cours d'une période de facture, l'API signale un contrôle manuel ; aucune proratisation n'est calculée.

### 8.5 Rapprochement

- `POST /meters/:meterId/reconciliations` : déclencher ou recalculer le rapprochement à partir d'une nouvelle lecture réelle.
- `GET /meters/:meterId/reconciliations` : historique des séquences et résultats.
- Le détail d'un rapprochement expose les lectures de début/fin, toutes les factures incluses (clôture comprise), la consommation réelle cumulée, les quantités provisoires, le montant d'eau facturé, le montant théorique et l'écart.
- Si une quantité provisoire est inconnue ou si un tarif change sans index intermédiaire, retourner un statut de vérification manuelle et ne pas inventer de répartition.

### 8.6 Anomalies et alertes

- `GET /anomalies` : filtres compteur, facture, type, statut, période.
- `GET /anomalies/:id` : détail et historique.
- `POST /anomalies/:id/events` : commentaire, justification, demande de validation ou décision du responsable.
- Transitions autorisées : `new` → `in_progress` → `pending_validation` → `closed` ou `rejected`. Après rejet, retour au traitement par l'agent.
- Seul un responsable habilité peut clôturer ; toute action est auditée.

### 8.7 Alertes de facture manquante

Le calcul des échéances attendues utilise le calendrier individuel du compteur et un délai configurable (30 jours par défaut). Les alertes doivent être idempotentes : un même compteur et une même période attendue ne produisent pas plusieurs alertes actives identiques.

