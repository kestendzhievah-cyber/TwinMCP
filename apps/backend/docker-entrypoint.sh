#!/bin/sh
# Production container start: schema first, then the catalogue, then the server.
#
# Dokploy deploys this image straight from the repo, so nothing else runs the
# migrations or the MCP catalogue seed (the GitHub deploy workflow is manual
# only). Both are idempotent, so they run on every start.
#
#   - A failed migration stops the container: never serve new code on an old
#     schema (the container exits instead of starting the server).
#   - A failed seed only warns: the marketplace keeps the previous catalogue.
#   - SKIP_DB_MIGRATIONS=1 skips both (emergency escape hatch).
set -e

# Wait (bounded) for the database the app is configured with — never a
# hard-coded host: on a deployment whose DATABASE_URL points elsewhere (e.g.
# Supabase) an `until pg_isready -h postgres` loop never ends and the container
# never starts. After DB_WAIT_SECONDS the migration runs anyway and fails loudly.
DB_URL="${DATABASE_URL_UNPOOLED:-${DATABASE_URL:-}}"
if [ -n "$DB_URL" ] && command -v pg_isready >/dev/null 2>&1; then
  echo "[boot] waiting for the database"
  waited=0
  while :; do
    rc=0
    pg_isready -q -d "$DB_URL" >/dev/null 2>&1 || rc=$?
    # 0 = accepting; 3 = pg_isready cannot parse this URL (driver-only query
    # params): nothing to wait for, let the migration report any real problem.
    if [ "$rc" -eq 0 ] || [ "$rc" -eq 3 ]; then break; fi
    if [ "$waited" -ge "${DB_WAIT_SECONDS:-60}" ]; then
      echo "[boot] WARNING: database not ready after ${waited}s, continuing"
      break
    fi
    sleep 2
    waited=$((waited + 2))
  done
fi

if [ "${SKIP_DB_MIGRATIONS:-0}" != "1" ]; then
  echo "[boot] applying database migrations"
  node ops/migrate.mjs
  echo "[boot] seeding the MCP catalogue"
  node ops/seed-mcps.mjs || echo "[boot] WARNING: catalogue seed failed, the marketplace keeps the previous catalogue"
else
  echo "[boot] SKIP_DB_MIGRATIONS=1: migrations and catalogue seed skipped"
fi

exec node server.js
