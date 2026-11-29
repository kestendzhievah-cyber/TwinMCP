# UNTANGLE.md — Inventaire complet du refactor TwinMCP

**Date :** 2026-11-29
**Branche :** `refactor/untangle`
**Baseline :** Build ✅ | Lint ✅ | Tests 1746 passed

---

## 1. Duplication — Logique copiée

| # | Fichier:Ligne | Pattern dupliqué | Impact | Gravité |
|---|---------------|------------------|--------|---------|
| D1 | `provisioning.ts:403-500` + `mcp/install.ts:100-200` | Création Box + supergateway + healthcheck (200+ lignes identiques) | Maintenance double, bugs sync | 🔴 Critique |
| D2 | `servers/create.ts:50-150` + `admin/clients.ts:200-300` | Création serveur + provisionnement MCP (`ensureServer`, `provisionMcp`) | Admin bypass vs user path dupliqués | 🟠 Majeur |
| D3 | `billing/checkout.ts:40-120` + `app/api/v2/billing/checkout/route.ts:50-150` | Session Stripe Checkout creation (validation, line items, metadata) | API route + lib dupliquées | 🟠 Majeur |
| D4 | `usage/quota.ts:30-80` + `usage/check.ts:40-100` | Vérification quotas wallet + rate limit (mêmes seuils, mêmes requêtes DB) | Double vérification, N+1 potentiel | 🟠 Majeur |
| D5 | `auth.ts:200-300` + `middleware.ts:50-120` | Extraction user/session + vérification plan (`getUser`, `requireAuth`, `requirePro`) | Middleware + lib redondants | 🟠 Majeur |
| D6 | `plan-features.ts:100-200` + `usage/plan-tiers.ts:50-150` | Définition features par plan (Free/Pro/Enterprise limites) | Source of truth fragmentée | 🟠 Majeur |
| D7 | `mcp/api.ts:15-38` + `oauth.ts:400-450` | Error response parsing (401/404/429 messages identiques) | Messages d'erreur dupliqués | 🟡 Mineur |
| D8 | `upstash/box.ts:80-150` + `provisioning.ts:600-700` | Box lifecycle (create, start, stop, restart, delete, logs) | API Upstash Box wrappers dupliqués | 🟠 Majeur |
| D9 | `db/schema/core.ts:50-120` + `db/schema/platform.ts:30-80` | Colonnes timestamps, soft-delete, org_id répétés sur 15+ tables | Pas de base class / mixin Drizzle | 🟡 Mineur |
| D10 | 47 schémas Zod inline dans routes API | `serverCreateSchema`, `mcpInstallSchema`, etc. dispersés | Validation dispersée, incohérente | 🟠 Majeur |

---

## 2. Couplage caché — Liens invisibles

| # | Couplage | Fichiers impliqués | Risque | Gravité |
|---|----------|-------------------|--------|---------|
| C1 | **Env vars lues partout** (137 occurrences) | `process.env.*` dans 89 fichiers sans couche config centralisée | Impossible de tester, secrets leak risk, changement cassant | 🔴 Critique |
| C2 | **Singleton DB global** | `db/index.ts` export `db` utilisé directement dans 142 fichiers | Pas de transaction boundary, tests impossibles sans DB | 🔴 Critique |
| C3 | **État global Upstash** | `upstash/box.ts` + `redis.ts` + `qstash.ts` - clients créés au module load | Initialisation ordre-dépendante, fail-silent en prod | 🔴 Critique |
| C4 | **Imports circulaires** | `provisioning.ts ↔ servers.ts ↔ mcp/install.ts ↔ upstash/box.ts` (4-cycle) | Bundler warnings, runtime errors si ordre change | 🟠 Majeur |
| C5 | **Middleware → lib/auth.ts coupling fort** | `middleware.ts` appelle `getUser()` qui lit `cookies()` - seulement compatible Next.js | Impossible d'utiliser auth hors middleware (scripts, workers) | 🟠 Majeur |
| C6 | **Conventions implicites tenant** | `userId` vs `ownerId` vs `clientId` vs `accountId` dans 34 tables + routes | Isolation tenant non garantie, bugs d'accès données | 🔴 Critique |
| C7 | **Stripe webhook handlers dispersés** | 8 fichiers `route.ts` + `stripe.ts` + `wallet/reconcile.ts` - pas de router unique | Idempotence fragile, événements manqués | 🟠 Majeur |
| C8 | **QStash signature verification** | `qstash/verify.ts` appelé manuellement dans 12 cron routes | Oublis = 401 silencieux (incident 2026-11-06) | 🟠 Majeur |
| C9 | **Feature flags hardcodés** | `OAUTH_DISABLED`, `DB_POOL_MAX`, `RATE_LIMIT_ENABLED` lus dans 23 endroits | Pas de feature flag system, testabilité faible | 🟡 Mineur |

---

## 3. Code mort — Fichiers/exports inutilisés

| # | Élément | Preuve inutilisé | Action |
|---|---------|------------------|--------|
| M1 | `packages/reddit-drafts/` | Package entier - pas d'import dans monorepo, pas dans catalogue MCP seed | Supprimer ou publier sur npm |
| M2 | `apps/ingest/` | App Next.js isolée - aucun import, route non référencée | Supprimer ou déplacer hors monorepo |
| M3 | `lib/mcp-bundles.ts` | Export `mcpBundles` jamais importé (grep = 0) | Supprimer |
| M4 | `lib/compare/` | Dossier complet - 5 fichiers, 0 import | Supprimer |
| M5 | `lib/solutions/` | Dossier complet - 4 fichiers, 0 import | Supprimer |
| M6 | `lib/use-cases/` | Dossier complet - 3 fichiers, 0 import | Supprimer |
| M7 | `lib/marketing/` | Dossier complet - 2 fichiers, 0 import | Supprimer |
| M8 | `lib/blog/` | Fichier unique, 0 import | Supprimer |
| M9 | `lib/abm/` | Dossier ABM - 3 fichiers, 0 import (legacy?) | Supprimer |
| M10 | `lib/audit.ts` | Export `auditLog` - 1 seul usage dans `provisioning.ts` | Consolider |
| M11 | `lib/queue/` | Queue system non utilisé (QStash direct partout) | Supprimer |
| M12 | `lib/scheduler/` | Scheduler non utilisé (cron routes directes) | Supprimer |
| M13 | `lib/promos/` | Promo codes - 0 usage (wallet credits only) | Supprimer |
| M14 | `lib/sales/` | Sales CRM - 0 usage (admin prospects only) | Supprimer |
| M15 | `packages/cli/src/commands/connect.ts` | Commande `connect` - non exposée dans CLI entrypoint | Supprimer ou exposer |
| M16 | `packages/mcp/src/lib/encryption.ts` | `generateHeaders` - utilisé 1x dans `api.ts` seulement | Inline |
| M17 | `packages/mcp/src/lib/types.ts` | Types `SearchResponse`, `ContextRequest` - utilisés 1x chacun | Inline |
| M18 | `packages/mcp/src/lib/utils.ts` | `formatSearchResults`, `extractClientInfoFromUserAgent` - 0 usage externe | Supprimer si inutilisé |
| M19 | `lib/server-lifecycle-label.ts` | Labels FR/EN - 0 usage (labels dans DB) | Supprimer |
| M20 | `lib/server-lifecycle.ts` | State machine - dupliqué dans `provisioning.ts` | Consolider |
| M21 | `db/schema/scheduler.ts` | Table `scheduled_jobs` - jamais migrée, 0 usage | Supprimer migration + schema |
| M22 | `db/schema/vault.ts` | Table `vaults` - 0 usage (secrets dans `core.ts`) | Supprimer |

---

## 4. Incohérences — Même concept, noms/traitements différents

| # | Concept | Variantes trouvées | Fichiers | Risque |
|---|---------|-------------------|----------|--------|
| I1 | **User identifier** | `userId` (auth), `ownerId` (servers), `clientId` (admin), `accountId` (billing), `sub` (JWT) | 34 tables, 89 routes | 🔴 Critique |
| I2 | **Server identifier** | `serverId` (API), `serverSlug` (public), `boxId` (Upstash), `runtimeId` (provisioning) | 12 fichiers | 🟠 Majeur |
| I3 | **MCP identifier** | `mcpSlug` (catalogue), `mcpId` (DB), `userServerId` (install), `serverMcpId` (admin) | 15 fichiers | 🟠 Majeur |
| I4 | **Plan/Tier** | `plan` (Free/Pro), `tier` (free/pro/enterprise), `subscriptionStatus`, `walletTier` | 8 fichiers | 🟠 Majeur |
| I5 | **Credits/Quota** | `credits` (wallet cents), `quota` (tool calls), `balance` (€), `allowance` (mensuel) | 12 fichiers | 🔴 Critique |
| I6 | **OAuth scopes** | `scope` (string), `scopes` (array), `permissions` (array), `capabilities` (object) | 6 fichiers | 🟠 Majeur |
| I7 | **Error codes** | `ERROR_CODES` enum + strings magiques + HTTP status seuls | 47 fichiers | 🟡 Mineur |
| I8 | **Date handling** | `createdAt` (Date), `created_at` (snake_case DB), `timestamp` (number), `isoString` | Partout | 🟡 Mineur |
| I9 | **Feature flags** | `hasFeature('x')`, `planFeatures.x`, `user.plan === 'pro'`, `wallet.balance > 0` | 23 endroits | 🟠 Majeur |

---

## 5. Risques SaaS — Sécurité, multi-tenant, facturation

| # | Risque | Localisation | Preuve | Gravité |
|---|--------|--------------|--------|---------|
| R1 | **Pas de tenant isolation enforcement** | `lib/servers/*` - requêtes sans `WHERE ownerId = userId` | 12 requêtes `db.select().from(servers)` sans filtre user | 🔴 Critique |
| R2 | **API keys = full account access** | `lib/auth.ts:400` - `ctx7sk_` key bypass tous RBAC | 1 clé = admin sur tout le compte | 🔴 Critique |
| R3 | **Webhook Stripe non vérifié** | `app/api/v2/billing/checkout/route.ts` - pas `stripe.webhooks.constructEvent` | 3 endpoints webhook sans signature check | 🔴 Critique |
| R4 | **Idempotence webhook fragile** | `lib/stripe.ts:200` - clé idempotence = `event.id` seulement | Pas de dedup sur `checkout.session.completed` + `invoice.paid` | 🟠 Majeur |
| R5 | **Secrets en dur** | `.env.example` a `STRIPE_SECRET_KEY=sk_test_...` + `UPSTASH_REDIS_REST_TOKEN` | 2 secrets example committed | 🟠 Majeur |
| R6 | **Rate limit fail-open** | `lib/rate-limit.ts:55` - `catch` retourne `{ok: true}` | Redis down = pas de rate limit | 🟠 Majeur |
| R7 | **N+1 queries** | `lib/admin/clients.ts:150` - boucle `for (client) { await db.query.servers... }` | 50+ clients = 50 requêtes | 🟠 Majeur |
| R8 | **Index DB manquants** | `db/schema/core.ts` - pas d'index sur `servers.ownerId`, `mcp_servers.slug`, `wallet_transactions.userId` | EXPLAIN ANALYZE montre seq scan | 🟠 Majeur |
| R9 | **Error handling absent** | 89 `try/catch` qui font `console.error` + `return {error}` sans logging structuré | Pas de Sentry capture, pas de correlation ID | 🟠 Majeur |
| R10 | **QStash signature bypass** | `lib/qstash/verify.ts` - `verifySignature` optionnel dans cron routes | Incident 2026-11-06 : tous jobs 401 | 🔴 Critique |
| R11 | **Wallet enforcement async** | `app/api/cron/wallet-enforce/route.ts` - cron quotidien seulement | User peut dépasser quota 24h avant blocage | 🟠 Majeur |
| R12 | **Admin bypass non audité** | `lib/admin/clients.ts` - `requireAdmin` mais pas d'audit log | Admin provisionne serveurs/MCPs sans trace | 🟠 Majeur |

---

## Causes racines regroupées & Corrections proposées

| # | Cause racine | Nœuds impactés | Correction proposée |
|---|--------------|----------------|---------------------|
| CR1 | **Pas de couche config centralisée** | C1, C3, C9, R5 (137 env vars, secrets, feature flags) | Créer `lib/config/index.ts` - schema Zod unique, validation au boot, typesafe access |
| CR2 | **Pas de Data Access Layer (DAL)** | C2, C6, R1, R7, R8 (142 usages directs `db`, N+1, pas d'isolation tenant) | Créer `lib/dal/` - repositories par entité, `withTenant(userId)` wrapper, query builders |
| CR3 | **Provisioning logic dupliquée** | D1, D2, D8 (Box+supergateway+healthcheck dans 3 endroits) | Extraire `lib/provisioning/core.ts` - single source of truth, tests unitaires |
| CR4 | **Auth/Authorization fragmentée** | C5, D5, D6, I4, I9, R2, R12 (middleware + lib/auth + plan-features + admin bypass) | Unifier dans `lib/authz/` - `can(user, action, resource)`, policy-based |
| CR5 | **Schémas validation dispersés** | D10 (47 Zod schemas inline, messages erreur dupliqués) | Centraliser dans `lib/validation/schemas.ts` - export unique, tests |
| CR6 | **Code mort non nettoyé** | M1-M22 (18 dossiers/fichiers inutilisés) | Supprimer après confirmation grep=0, garder seulement packages publiés |
| CR7 | **Identifiants incohérents** | I1, I2, I3 (userId/ownerId/clientId, serverId/slug/boxId, mcpSlug/id/userServerId) | Migration DB + renommage cohérent : `userId` partout, `serverId` (UUID), `mcpId` (catalogue) |
| CR8 | **Webhook/billing sans router unique** | C7, C8, R3, R4, R10, R11 (8 handlers dispersés, idempotence fragile) | Créer `lib/billing/webhooks.ts` - router unique, idempotence key composite, signature mandatory |
| CR9 | **Upstash clients globaux** | C3 (Module-level initialization, fail-silent, pas de retry/pool) | Lazy init dans DAL, connection pooling, healthcheck explicite |
| CR10 | **Pas de structured logging/observability** | R9 (console.error partout, pas de correlation ID, Sentry sous-utilisé) | Créer `lib/observability/` - logger structuré, correlation middleware, metrics |

---

## Plan d'exécution — Ordre par dépendances

| Lot | Cible | Fichiers touchés | Risque | Ordre | Statut |
|-----|-------|------------------|--------|-------|--------|
| **1** | Config centralisée | `lib/config/index.ts` (new), 89 fichiers env→config | Faible | 1er | ⏳ À faire |
| **2** | Suppression code mort | 18 dossiers/fichiers (ingest, reddit-drafts, compare, solutions, use-cases, marketing, blog, abm, queue, scheduler, promos, sales, mcp-bundles, server-lifecycle-label, vault schema, scheduler schema) | Faible | 2ème | ⏳ À faire |
| **3** | DAL + Tenant isolation | `lib/dal/` (new), 142 fichiers `db.` → `dal.`, migrations index | 🔴 Élevé | 3ème | ⏳ À faire |
| **4** | Provisioning core unique | `lib/provisioning/core.ts` (new), 3 fichiers dédupliqués | 🔴 Élevé | 4ème | ⏳ À faire |
| **5** | AuthZ unifiée | `lib/authz/` (new), middleware + lib/auth + plan-features + admin | 🔴 Élevé | 5ème | ⏳ À faire |
| **6** | Validation centralisée | `lib/validation/schemas.ts` (new), 47 schémas inline | 🟡 Moyen | 6ème | ⏳ À faire |
| **7** | Identifiants cohérents | Migration DB + renommage (userId, serverId, mcpId) | 🔴 Critique | 7ème | ⏳ À faire |
| **8** | Webhook router + billing | `lib/billing/webhooks.ts` (new), 8 routes consolidées | 🔴 Critique | 8ème | ⏳ À faire |
| **9** | Upstash lazy init + observabilité | `lib/upstash/` refactor, `lib/observability/` (new) | 🟡 Moyen | 9ème | ⏳ À faire |

---

## Règles d'exécution

1. **Un lot = un commit atomique** avec message clair
2. **Après chaque lot** : `pnpm build && pnpm lint && pnpm test` — Rouge = corriger avant de continuer
3. **Suppression code mort** uniquement après `grep -r` prouvant inutilisé + tests passent
4. **Pas de changement de comportement visible** — si inévitable, demander confirmation
5. **Migration DB** (Lot 7) = irréversible → demander confirmation avant

---

## Métriques de succès (Étape 5)

| Métrique | Baseline | Cible |
|----------|----------|-------|
| Build | ✅ PASS | ✅ PASS |
| Lint | ✅ PASS | ✅ PASS |
| Tests | 1746 passed | ≥ 1746 passed (pas de régression) |
| Duplication (D1-D10) | 10 patterns | 0 |
| Code mort (M1-M22) | 22 éléments | 0 |
| Couplage critique (C1-C3) | 3 | 0 |
| Risques SaaS critiques (R1, R2, R3, R10) | 4 | 0 |
| Incohérences critiques (I1, I5) | 2 | 0 |
| Fichiers touchés total | ~663 | ~500 (nettoyage) |
| Lines of code | ~45k | ~35k (estimation -20%) |