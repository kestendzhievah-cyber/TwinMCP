# Migration Supabase → PostgreSQL Self-Hosted

**Date**: 2024
**Status**: ✅ Completed — Build passes, all 1533 backend tests pass

## Résumé des changements

### 1. Base de données : PostgreSQL self-hosted (pgvector)

| Avant (Supabase) | Après (Self-hosted) |
|------------------|---------------------|
| `DATABASE_URL` (pooled 6543) | `DATABASE_URL` direct port 5432 |
| `DATABASE_URL_UNPOOLED` (5432) | Supprimé (plus de pooler) |
| PgBouncer transaction mode | Connexion directe PostgreSQL |
| Extensions gérées par Supabase | `pgvector`, `pg_trgm`, `btree_gin`, `uuid-ossp` gérées par nous |

### 2. Fichiers modifiés

#### `docker-compose.yml`
- Ajout service `postgres` (image `pgvector/pgvector:pg16`)
- Service `app` dépend de `postgres` (healthcheck `pg_isready`)
- Variables d'env `DATABASE_URL` et `DB_POOL_MAX` injectées
- Volume `postgres_data` pour la persistance

#### `Dockerfile`
- Stage `runner` : installation `postgresql-client` pour `pg_isready`
- Build args Supabase conservés (pour l'auth client-side)

#### `apps/backend/docker-entrypoint.sh`
- Attente active de PostgreSQL (`pg_isready`) avant migrations
- Migrations + seed catalogue au démarrage

#### `apps/backend/src/db/index.ts`
- Suppression `prepare: false` (plus de pooler Supabase)
- Activation `prepare: true` (performance)
- Pool de connexions configuré (`max: 10`, `idle_timeout: 20`)

#### `.env.example`
- Section Database mise à jour (PostgreSQL self-hosted)
- Suppression `DATABASE_URL_UNPOOLED`
- Ajout `DB_POOL_MAX`

#### `apps/backend/src/db/migrate.ts`
- Utilise `DATABASE_URL` directement (plus de `DATABASE_URL_UNPOOLED`)

### 3. Auth Supabase conservée

L'authentification côté client/serveur utilise toujours **Supabase Auth** via `@supabase/ssr` :
- `src/utils/supabase/client.ts` — client browser
- `src/utils/supabase/server.ts` — server components
- `src/utils/supabase/middleware.ts` — session refresh
- `src/middleware.ts` — `updateSession`

**Avantage** : Pas de migration d'utilisateurs, pas de refonte auth.

---

## 🚀 Déploiement sur VPS (Dokploy)

### 1. Variables d'environnement requises (Dokploy → App → Environment)

```bash
# Database (PostgreSQL self-hosted)
POSTGRES_PASSWORD=<openssl rand -hex 32>  # Générer et stocker
DATABASE_URL=postgresql://twinmcp:${POSTGRES_PASSWORD}@postgres:5432/twinmcp
DB_POOL_MAX=10

# Auth Supabase (inchangé)
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxx
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...

# Autres variables inchangées...
UPSTASH_BOX_API_KEY=box_xxx
CONFIG_ENCRYPTION_KEY=xxx
CLIENT_IP_ENCRYPTION_KEY=xxx
UPSTASH_REDIS_REST_URL=https://xxx.upstash.io
UPSTASH_REDIS_REST_TOKEN=xxx
STRIPE_SECRET_KEY=sk_live_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_xxx
ADMIN_EMAILS=you@example.com
NEXT_PUBLIC_SITE_URL=https://twinmcp.fr
CORS_ORIGIN=https://twinmcp.fr
```

### 2. Déploiement

```bash
# 1. Push vers main (déclenche le déploiement Dokploy)
git push origin main

# 2. Vérifier les logs Dokploy :
# - Service postgres : "database system is ready to accept connections"
# - Service app : migrations appliquées + "server started"

# 3. Vérifier la santé
curl https://twinmcp.fr/api/health
# {"status":"ok","mcp":{"ready":true},"database":"connected"}
```

### 3. Vérification post-déploiement

```bash
# 1. Connexion DB
docker exec -it <postgres_container> psql -U twinmcp -d twinmcp -c "\dt"

# 2. Vérifier les extensions
docker exec -it <postgres_container> psql -U twinmcp -d twinmcp -c "SELECT * FROM pg_extension;"

# 3. Test migrations
docker exec -it <app_container> node ops/migrate.mjs

# 4. Test health check
curl http://localhost:3000/api/health
```

---

## 📊 Extensions PostgreSQL activées

| Extension | Utilisation |
|-----------|-------------|
| `pgvector` | Embeddings / recherche sémantique |
| `pg_trgm` | Recherche floue / similarité texte |
| `btree_gin` | Index GIN pour JSONB / tableaux |
| `uuid-ossp` | Génération UUID (si nécessaire) |

---

## 🔄 Rollback (si problème)

```bash
# 1. Arrêter le service app
docker compose scale app=0

# 2. Restaurer DATABASE_URL Supabase dans Dokploy
# DATABASE_URL=postgresql://postgres:xxx@db.xxx.supabase.co:6543/postgres
# DATABASE_URL_UNPOOLED=postgresql://postgres:xxx@db.xxx.supabase.co:5432/postgres

# 3. Redémarrer
docker compose scale app=1
```

---

## ✅ Checklist post-migration

- [ ] `POSTGRES_PASSWORD` généré et stocké en sécurité (Dokploy + gestionnaire de mots de passe)
- [ ] `DATABASE_URL` pointe vers `postgres:5432` (réseau Docker interne)
- [ ] Service `postgres` healthy dans Dokploy
- [ ] Migrations appliquées sans erreur
- [ ] Seed catalogue MCP exécuté
- [ ] `/api/health` retourne `mcp.ready: true` et `database: connected`
- [ ] Auth Supabase fonctionne (connexion, inscription, magic link)
- [ ] MCP provisioning fonctionne (install, uninstall, reconfigure)
- [ ] Monitoring : `pg_stat_statements` actif, logs propres