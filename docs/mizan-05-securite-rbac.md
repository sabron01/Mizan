# Mizan — Sécurité, rôles et permissions

**Version** : 1.0
**Principes** : moindre privilège, refus par défaut, séparation des tâches, traçabilité, défense en profondeur.

---

## 1. Rôles

| Code | Libellé FR | Libellé AR | Mission |
|---|---|---|---|
| `admin` | Administrateur | مدير النظام | Comptes, rôles, paramètres, référentiels, sauvegardes, audit. |
| `service_manager` | Responsable de service | رئيس المصلحة | Validation des factures, arbitrage des alertes et écarts, rapports. |
| `technical_agent` | Agent technique | عون فني | Lieux, compteurs, relevés, cartographie. |
| `finance_agent` | Agent financier | عون مالي | Factures, encaissements, assainissement, réclamations. |
| `secretariat` | Secrétariat | الكتابة العامة | Courriers, registre des documents, consultation. |
| `reader` | Lecture / Direction | قراءة / الإدارة | Consultation des tableaux de bord et rapports. |

Les rôles système ne peuvent pas être supprimés. L'administrateur peut créer des rôles supplémentaires et ajuster la matrice.

---

## 2. Catalogue des permissions

### 2.1 Comptes et paramètres

`users.read`, `users.create`, `users.update`, `users.delete`, `users.manage_roles`
`roles.read`, `roles.manage`
`settings.read`, `settings.manage`
`audit.read`
`backups.manage`
`exercises.read`, `exercises.manage`
`periods.read`, `periods.manage`
`categories.read`, `categories.manage`
`tariffs.read`, `tariffs.manage`

### 2.2 Parc

`places.read`, `places.create`, `places.update`, `places.delete`
`meters.read`, `meters.create`, `meters.update`, `meters.delete`
`readings.read`, `readings.create`, `readings.update`, `readings.delete`, `readings.validate`
`map.read`, `map.update`

### 2.3 Facturation

`invoices.read`, `invoices.create`, `invoices.update`, `invoices.delete`, `invoices.validate`, `invoices.export`
`sanitation.read`, `sanitation.update`, `sanitation.validate`
`reconciliation.read`, `reconciliation.update`, `reconciliation.validate`, `reconciliation.export`

### 2.4 Rapports et communication

`reports.read`, `reports.export`
`correspondences.read`, `correspondences.create`, `correspondences.update`, `correspondences.delete`, `correspondences.validate`, `correspondences.export`
`files.upload`, `files.read`, `files.delete`
`notifications.read`

---

## 3. Matrice rôle × permission

Légende : ✔ accordé · – refusé.

| Permission | Admin | Responsable | Agent technique | Agent financier | Secrétariat | Lecture |
|---|---|---|---|---|---|---|
| `users.*` | ✔ | – | – | – | – | – |
| `roles.*` | ✔ | – | – | – | – | – |
| `settings.*` | ✔ | – | – | – | – | – |
| `audit.read` | ✔ | ✔ | – | – | – | – |
| `backups.manage` | ✔ | – | – | – | – | – |
| `exercises.read` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `exercises.manage` | ✔ | – | – | – | – | – |
| `periods.read` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `periods.manage` | ✔ | – | – | – | – | – |
| `categories.read` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `categories.manage` | ✔ | – | – | – | – | – |
| `tariffs.read` | ✔ | ✔ | – | ✔ | – | ✔ |
| `tariffs.manage` | ✔ | – | – | – | – | – |
| `places.read` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `places.create` | ✔ | – | ✔ | – | – | – |
| `places.update` | ✔ | – | ✔ | – | – | – |
| `places.delete` | ✔ | ✔ | – | – | – | – |
| `meters.read` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `meters.create` | ✔ | – | ✔ | – | – | – |
| `meters.update` | ✔ | – | ✔ | – | – | – |
| `meters.delete` | ✔ | ✔ | – | – | – | – |
| `readings.read` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `readings.create` | ✔ | – | ✔ | – | – | – |
| `readings.update` | ✔ | – | ✔ | – | – | – |
| `readings.delete` | ✔ | ✔ | – | – | – | – |
| `readings.validate` | ✔ | ✔ | – | – | – | – |
| `map.read` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `map.update` | ✔ | – | ✔ | – | – | – |
| `invoices.read` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `invoices.create` | ✔ | – | – | ✔ | – | – |
| `invoices.update` | ✔ | – | – | ✔ | – | – |
| `invoices.delete` | ✔ | ✔ | – | – | – | – |
| `invoices.validate` | ✔ | ✔ | – | – | – | – |
| `invoices.export` | ✔ | ✔ | – | ✔ | – | ✔ |
| `sanitation.read` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `sanitation.update` | ✔ | – | – | ✔ | – | – |
| `sanitation.validate` | ✔ | ✔ | – | – | – | – |
| `reconciliation.read` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `reconciliation.update` | ✔ | – | – | ✔ | – | – |
| `reconciliation.validate` | ✔ | ✔ | – | – | – | – |
| `reconciliation.export` | ✔ | ✔ | – | ✔ | – | ✔ |
| `reports.read` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `reports.export` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `correspondences.read` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `correspondences.create` | ✔ | ✔ | – | – | ✔ | – |
| `correspondences.update` | ✔ | ✔ | – | – | ✔ | – |
| `correspondences.delete` | ✔ | ✔ | – | – | – | – |
| `correspondences.validate` | ✔ | ✔ | – | – | – | – |
| `correspondences.export` | ✔ | ✔ | – | – | ✔ | ✔ |
| `files.upload` | ✔ | ✔ | ✔ | ✔ | ✔ | – |
| `files.read` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `files.delete` | ✔ | ✔ | – | – | – | – |
| `notifications.read` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |

> Les agents travaillent sur tout le parc : aucune permission n'est restreinte par quartier ou catégorie. Les filtres sont des commodités de consultation.

---

## 4. Application des permissions

### 4.1 Côté API

1. `JwtAuthGuard` global : vérifie le jeton et charge l'utilisateur actif.
2. `PermissionsGuard` : lit `@RequirePermissions()` et vérifie l'ability.
3. Les abilities sont construites à partir des rôles et permissions chargés en base.
4. Les permissions sont mises en cache par utilisateur, invalidées à chaque changement de rôle.
5. Toute action sensible vérifie en plus les règles métier (propriétaire, statut, exercice ouvert).

```ts
@Post(':id/validate')
@RequirePermissions('invoices.validate')
validate(@Param('id') id: string, @CurrentUser() user: User, @Body() dto: ValidateInvoiceDto) {
  return this.invoicesService.validate(id, dto, user);
}
```

### 4.2 Côté frontend

- `GET /auth/me` renvoie les permissions effectives.
- Les menus, boutons et colonnes d'action sont masqués si la permission manque.
- Le masquage est ergonomique, **jamais** une sécurité : l'API refuse toujours.
- Un écran 403 explicite est affiché en cas d'accès direct.

### 4.3 Règles métier complémentaires

| Règle | Application |
|---|---|
| Créateur ≠ validateur | Vérifié dans le service de validation, pas seulement dans l'UI. |
| Contenu d'une facture validée immuable | Toute modification de contenu renvoie `409 INVOICE_LOCKED` ; paiement, annulation et avoir restent possibles. |
| Exercice clos | Toute création/modification renvoie `409 EXERCISE_CLOSED`. |
| Objet supprimé | Introuvable pour les non-admins ; restaur able par l'admin. |
| Version | `409 VERSION_CONFLICT` en cas de mise à jour obsolète. |

---

## 5. Workflow de validation des factures

```mermaid
stateDiagram-v2
  [*] --> to_verify: création par agent financier
  to_verify --> validated: validation par responsable (autre personne)
  to_verify --> draft: renvoi pour correction
  draft --> to_verify: nouvelle soumission
  to_verify --> disputed: contestation
  validated --> disputed: contestation
  validated --> partially_paid: paiement partiel
  validated --> paid: paiement total
  partially_paid --> paid: solde
  to_verify --> cancelled: annulation
  validated --> cancelled: annulation motivée
  validated --> credit_note: avoir
  disputed --> validated: résolution
  disputed --> cancelled: annulation
```

**Règles**

1. Toute facture est créée en `to_verify` (ou `draft` si incomplète).
2. La validation exige `invoices.validate` et un utilisateur différent du créateur.
3. Le validateur peut refuser et renvoyer en `draft` avec un motif.
4. Une facture `validated` ne peut plus être éditée.
5. L'annulation et l'avoir exigent un motif et sont journalisés.
6. Aucune exception automatique : si un seul validateur existe, un second compte doit être créé.

---

## 6. Authentification et sessions

| Élément | Politique |
|---|---|
| Mot de passe | 12 caractères minimum, majuscule, minuscule, chiffre, caractère spécial ; comparaison à une liste de mots de passe compromis. |
| Hachage | Argon2id, paramètres recommandés OWASP. |
| Access token | JWT signé, 15 minutes, audience et issuer vérifiés. |
| Refresh token | 7 jours, rotation à chaque usage, hash en base, révocation à la déconnexion. |
| Cookies | `httpOnly`, `secure`, `sameSite=lax`, chemin `/`. |
| Verrouillage | 5 échecs → verrouillage 15 minutes. |
| Inactivité | Déconnexion après 30 minutes d'inactivité côté web. |
| Changement de mot de passe | Déconnexion des autres sessions. |
| Première connexion | Changement de mot de passe forcé. |
| Réinitialisation | Jeton à usage unique, expiration 30 minutes, envoi par email. |

---

## 7. Journal d'audit

**Événements journalisés**

- Connexion réussie, échec de connexion, déconnexion.
- Création, modification, validation, annulation, suppression, restauration.
- Changement de rôle ou de permission.
- Export de données.
- Clôture ou réouverture d'exercice.
- Génération de document.
- Import et sauvegarde.

**Contenu**

- Acteur, action, type et identifiant d'entité.
- Valeur avant/après pour les champs sensibles.
- Date UTC, IP, user-agent, request-id.
- Aucune donnée de mot de passe ni token.

**Consultation**

- Réservée à l'administrateur et au responsable (lecture).
- Filtres par acteur, action, entité, période.
- Export CSV/JSON.
- Conservation 5 ans, purge contrôlée.

---

## 8. Sécurité applicative (OWASP)

| Risque | Mesure |
|---|---|
| Contrôle d'accès défaillant | Guards sur chaque endpoint, tests d'autorisation, refus par défaut. |
| Authentification cassée | Argon2id, verrouillage, rotation des refresh tokens, MFA optionnel P3. |
| Injection SQL | Prisma paramétré, aucune concaténation SQL. |
| XSS | Échappement React, CSP, sanitisation des contenus HTML des modèles. |
| CSRF | Cookies `sameSite=lax`, vérification d'origine, jeton CSRF sur les mutations. |
| SSRF | Pas d'appel sortant piloté par l'utilisateur ; liste blanche pour les tuiles cartographiques. |
| Upload malveillant | Types autorisés, taille limitée, stockage hors webroot, antivirus recommandé. |
| Fuite de secrets | Variables d'environnement, coffre de secrets, rotation. |
| Dépendances vulnérables | `pnpm audit`, Dependabot, Trivy en CI. |
| Journalisation insuffisante | Audit, logs structurés, alertes sur erreurs 401/403. |
| Énumération de comptes | Message de connexion générique. |
| Déni de service | Rate limiting, timeouts, limites de taille. |
| PDF injection | Échappement des variables, templates maîtrisés. |

---

## 9. Protection des données

- Données personnelles limitées aux agents : nom, email, téléphone.
- Pas de données de citoyens dans le périmètre V1.
- Chiffrement TLS en transit ; chiffrement du volume PostgreSQL et du stockage objet au repos.
- Sauvegardes chiffrées, accès restreint.
- Journal d'accès aux données sensibles.
- Politique de rétention documentée (document 03).
- Conformité à la loi tunisienne sur la protection des données personnelles à valider avec la direction.

---

## 10. Sauvegardes et continuité

- Dump PostgreSQL quotidien (`pg_dump -Fc`), conservation 30 jours.
- Réplication des fichiers MinIO/S3.
- Test de restauration mensuel sur un environnement isolé.
- Procédure documentée (document 06).
- Accès aux sauvegardes réservé à l'administrateur et à l'exploitant.
- Aucune sauvegarde sur le même disque que la base.

---

## 11. Réponse aux incidents

1. **Détection** : alerte sur pics 401/403, erreurs 5xx, échecs de sauvegarde.
2. **Confinement** : révocation des sessions, désactivation du compte compromis.
3. **Analyse** : consultation du journal d'audit et des logs.
4. **Correction** : correctif, rotation des secrets, restauration si nécessaire.
5. **Notification** : direction et éventuellement autorité compétente selon la nature.
6. **Retour d'expérience** : documentation et mesure préventive.

---

## 12. Tests de sécurité

- Tests unitaires des guards et de la matrice.
- Tests d'intégration : un agent financier ne peut pas valider ; un lecteur ne peut pas créer.
- Tests E2E : tentative d'accès direct à une URL admin.
- Scan de dépendances et d'images en CI.
- Test d'intrusion externe avant mise en production (recommandé).
- Revue de code sur les endpoints sensibles.

---

## 13. Checklist avant mise en production

- [ ] Matrice de permissions validée par la direction.
- [ ] Au moins deux validateurs de factures désignés.
- [ ] Compte administrateur initial changé.
- [ ] MFA administrateur activé (si disponible).
- [ ] TLS actif, redirection HTTP → HTTPS.
- [ ] Sauvegarde quotidienne testée.
- [ ] Journal d'audit vérifié.
- [ ] Rate limiting actif.
- [ ] Secrets absents du dépôt.
- [ ] Scan de vulnérabilités passé.
- [ ] Procédure de restauration rédigée.
- [ ] Registre des traitements de données tenu.
