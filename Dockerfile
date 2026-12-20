FROM node:22-alpine AS base
RUN corepack enable pnpm
# Disable minimum release age policy to allow recently published packages
RUN pnpm config set minimum-release-age 0

FROM base AS deps
WORKDIR /app
# The lockfile is the supply-chain pin: every dependency at the exact version
# and integrity hash reviewed in git. --frozen-lockfile fails the build instead
# of silently resolving something new.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/backend/package.json apps/backend/
COPY packages/ packages/
RUN pnpm install --frozen-lockfile --filter @twinmcp/backend --config.dangerously-allow-all-builds=true

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/backend/node_modules ./apps/backend/node_modules
COPY . .
WORKDIR /app/apps/backend
# Ensure relaxed policy for any pnpm operations during build
ENV PNPM_CONFIG_MINIMUM_RELEASE_AGE=0
ENV NEXT_TELEMETRY_DISABLED=1
# Increase Node.js heap limit for Next.js build (prevents OOM)
ENV NODE_OPTIONS="--max-old-space-size=4096"

# NEXT_PUBLIC_* are inlined into the client bundle AT BUILD TIME, not read at
# runtime. Dokploy only injects env at runtime, so without these build args the
# browser Supabase client ends up with empty URL/key and every auth method
# (password, magic-link, OAuth) silently fails. These three are public values
# (shipped to the browser anyway), so we default them to the real prod values:
# the build then works even when no build arg is wired, and they can still be
# overridden with --build-arg. An empty NEXT_PUBLIC_SITE_URL also crashes the
# build (new URL("") in layout metadataBase), so a valid default is required.
ARG NEXT_PUBLIC_SUPABASE_URL=https://dzaktzfmhcfqbothsvlh.supabase.co
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_L_BEyVEx3dmjNSr25T40Ng_snbswlXy
ARG NEXT_PUBLIC_SITE_URL=https://twinmcp.fr
# Optional: serve the API on a dedicated origin (e.g. https://api.twinmcp.fr),
# isolated from the front-end. Leave unset to keep the API same-origin under
# /api/*. See docs/API-SUBDOMAIN.md.
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_POSTHOG_KEY
ARG NEXT_PUBLIC_POSTHOG_HOST
ARG NEXT_PUBLIC_SENTRY_DSN
ARG NEXT_PUBLIC_GSC_VERIFICATION
ARG NEXT_PUBLIC_BING_VERIFICATION
ARG NEXT_PUBLIC_YANDEX_VERIFICATION
# Google Ads "Inscription" conversion ("AW-…/label"). Empty = no-op.
ARG NEXT_PUBLIC_GOOGLE_ADS_SIGNUP_SEND_TO=
# Google Ads "Demande de démo" conversion. Empty = no-op.
ARG NEXT_PUBLIC_GOOGLE_ADS_DEMO_SEND_TO=
# Google Ads "Recharge" conversion (paid wallet top-up). Empty = top-ups report
# to the existing "Abonnement" action.
ARG NEXT_PUBLIC_GOOGLE_ADS_TOPUP_SEND_TO=
# Optional public links / CLI package name (lib/site-links.ts, lib/cli.ts). Empty = hidden / default.
ARG NEXT_PUBLIC_TWINMCP_CLI_PACKAGE=
ARG NEXT_PUBLIC_STATUS_URL=
ARG NEXT_PUBLIC_TWITTER_URL=
ARG NEXT_PUBLIC_GITHUB_URL=
ARG NEXT_PUBLIC_LINKEDIN_URL=
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL \
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_POSTHOG_KEY=$NEXT_PUBLIC_POSTHOG_KEY \
    NEXT_PUBLIC_POSTHOG_HOST=$NEXT_PUBLIC_POSTHOG_HOST \
    NEXT_PUBLIC_SENTRY_DSN=$NEXT_PUBLIC_SENTRY_DSN \
    NEXT_PUBLIC_GSC_VERIFICATION=$NEXT_PUBLIC_GSC_VERIFICATION \
    NEXT_PUBLIC_BING_VERIFICATION=$NEXT_PUBLIC_BING_VERIFICATION \
    NEXT_PUBLIC_YANDEX_VERIFICATION=$NEXT_PUBLIC_YANDEX_VERIFICATION \
    NEXT_PUBLIC_GOOGLE_ADS_SIGNUP_SEND_TO=$NEXT_PUBLIC_GOOGLE_ADS_SIGNUP_SEND_TO \
    NEXT_PUBLIC_GOOGLE_ADS_DEMO_SEND_TO=$NEXT_PUBLIC_GOOGLE_ADS_DEMO_SEND_TO \
    NEXT_PUBLIC_GOOGLE_ADS_TOPUP_SEND_TO=$NEXT_PUBLIC_GOOGLE_ADS_TOPUP_SEND_TO \
    NEXT_PUBLIC_TWINMCP_CLI_PACKAGE=$NEXT_PUBLIC_TWINMCP_CLI_PACKAGE \
    NEXT_PUBLIC_STATUS_URL=$NEXT_PUBLIC_STATUS_URL \
    NEXT_PUBLIC_TWITTER_URL=$NEXT_PUBLIC_TWITTER_URL \
    NEXT_PUBLIC_GITHUB_URL=$NEXT_PUBLIC_GITHUB_URL \
    NEXT_PUBLIC_LINKEDIN_URL=$NEXT_PUBLIC_LINKEDIN_URL
RUN node ./node_modules/next/dist/bin/next build
# Database ops for the container start (docker-entrypoint.sh): the migrations
# and the MCP catalogue seed, bundled so the runner needs no tsx / dev deps.
RUN node scripts/build-ops.mjs

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
# In-process scheduler (lib/scheduler): on only in this image, never for a local next start.
ENV INTERNAL_SCHEDULER=1
# Ensure relaxed policy for any runtime operations
ENV PNPM_CONFIG_MINIMUM_RELEASE_AGE=0
# Install postgresql-client for pg_isready health check in docker-entrypoint.sh
RUN apk add --no-cache postgresql-client
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder /app/apps/backend/public ./apps/backend/public
COPY --from=builder --chown=nextjs:nodejs /app/apps/backend/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/backend/.next/static ./apps/backend/.next/static
COPY --from=builder --chown=nextjs:nodejs /app/apps/backend/ops ./apps/backend/ops
COPY --from=builder --chown=nextjs:nodejs /app/apps/backend/src/db/migrations ./apps/backend/src/db/migrations
COPY --from=builder --chown=nextjs:nodejs /app/apps/backend/docker-entrypoint.sh ./apps/backend/docker-entrypoint.sh
# Strip CR in case the file was checked out on Windows.
RUN tr -d '\r' < ./apps/backend/docker-entrypoint.sh > /tmp/entrypoint.sh \
    && cat /tmp/entrypoint.sh > ./apps/backend/docker-entrypoint.sh \
    && rm /tmp/entrypoint.sh
USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
WORKDIR /app/apps/backend
# Migrations, then the catalogue seed, then the server (see docker-entrypoint.sh).
CMD ["sh", "docker-entrypoint.sh"]
