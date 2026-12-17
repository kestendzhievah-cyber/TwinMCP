# Docker MCP Gateway VPS Deployment Guide

**Target**: Dokploy on VPS (twinmcp.fr)
**Gateway**: `docker/mcp-gateway:latest` (port 8811, streaming HTTP)

---

## 1. Docker Compose for VPS

The `docker-compose.yml` in the repo root includes the `mcp-gateway` service:

```yaml
services:
  app:
    # ... existing Next.js app ...

  mcp-gateway:
    image: docker/mcp-gateway:latest
    restart: unless-stopped
    ports:
      - "8811:8811"
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
      - ./mcp-gateway/config:/mcp:ro
      - ./mcp-gateway/secrets:/mcp/secrets:ro
    environment:
      - DOCKER_MCP_CATALOG_URL=https://desktop.docker.com/mcp/catalog/v2/catalog.yaml
    command:
      - --transport=streaming
      - --port=8811
      - --watch=true
      - --log-calls=true
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:8811/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 30s
    networks:
      - twinmcp
    deploy:
      resources:
        limits:
          cpus: '2'
          memory: 2G
        reservations:
          cpus: '0.5'
          memory: 512M

networks:
  twinmcp:
    driver: bridge
```

---

## 2. Dokploy Deployment Steps

### 2.1 Create Dokploy Project
1. In Dokploy, create a new project from the GitHub repo
2. Select the `docker-compose.yml` in the repo root
3. Set environment variables (see below)

### 2.2 Required Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | `https://xxx.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase anon key | `sb_publishable_xxx` |
| `NEXT_PUBLIC_SITE_URL` | Production site URL | `https://twinmcp.fr` |
| `NEXT_PUBLIC_POSTHOG_KEY` | PostHog project key | `phc_xxx` |
| `NEXT_PUBLIC_POSTHOG_HOST` | PostHog host | `https://eu.i.posthog.com` |
| `NEXT_PUBLIC_SENTRY_DSN` | Sentry DSN | `https://xxx@sentry.io/xxx` |
| `UPSTASH_BOX_API_KEY` | Upstash Box API key | `upstash_xxx` |
| `QSTASH_TOKEN` | QStash token | `qstash_xxx` |
| `QSTASH_CURRENT_SIGNING_KEY` | QStash signing key | `sig_xxx` |
| `QSTASH_NEXT_SIGNING_KEY` | QStash next signing key | `sig_xxx` |
| `APP_URL` | Public app URL | `https://twinmcp.fr` |
| `DATABASE_URL` | Postgres connection string | `postgresql://...` |
| `DATABASE_URL_UNPOOLED` | Unpooled connection for migrations | `postgresql://...` |
| `RESEND_API_KEY` | Resend API key for emails | `re_xxx` |
| `STRIPE_SECRET_KEY` | Stripe secret key | `sk_live_xxx` |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook secret | `whsec_xxx` |

### 2.3 Gateway-Specific Config

The gateway uses the following files (mounted from `./mcp-gateway/config`):

```
/mcp/config/
├── catalogs/
│   └── docker-mcp.yaml      # Local mirror of Docker Hub MCP Catalog v2
├── profiles/
│   ├── TEMPLATE.yaml        # Template for new tenant profiles
│   └── {userId}.yaml        # One per tenant (auto-generated)
├── registry.yaml            # Custom server entries
└── secrets/
    └── .env                 # Secret values (encrypted at rest in DB)
```

### 2.4 Deploy
1. Push to `main` branch
2. Dokploy auto-deploys (or manually trigger deploy)
3. Verify deployment:
   - App: `https://twinmcp.fr/api/health` → `{"mcp":{"ready":true}}`
   - Gateway: `http://VPS_IP:8811/health` → `{"status":"ok"}`

---

## 3. Provisioning Integration

### 3.1 How It Works

| MCP Type | Provisioning Path |
|----------|-------------------|
| **Standard (stdio)** | Upstash Box → `supergateway` → Streamable HTTP |
| **Docker (dockerImage)** | VPS Gateway → `docker run` → Streamable HTTP |

### 3.2 Installation Flow (Docker MCP)

```
User installs Docker MCP (e.g., github)
       │
       ▼
POST /api/v2/servers/{id}/mcps
       │
       ▼
Admin enqueues "install-mcp" job
       │
       ▼
QStash runs installMcpInBox()
       │
       ├── Detects dockerImage
       │
       ▼
addMcpToGatewayProfile(userId, mcpServerId, config)
       │
       ├── ensureGatewayProfile(userId)
       │
       ▼
Insert into gateway_profile_servers
       │
       ▼
writeGatewayProfile(userId) → writes {userId}.yaml
       │
       ▼
Gateway (--watch=true) auto-reloads
       │
       ▼
MCP available at: http://gateway:8811/mcp/{profileId}
```

### 3.3 Key Functions

| Function | Location | Purpose |
|----------|----------|---------|
| `installMcpInBox()` | `lib/provisioning.ts` | Routes Docker MCPs to gateway |
| `addMcpToGatewayProfile()` | `lib/gateway/profile-sync.ts` | Adds MCP to user's gateway profile |
| `writeGatewayProfile()` | `lib/gateway/profile-sync.ts` | Writes YAML for gateway auto-reload |
| `uninstallMcpFromBox()` | `lib/provisioning.ts` | Removes from gateway or box |
| `disableMcp()` | `lib/provisioning.ts` | Disables in gateway or box |
| `reconfigureMcp()` | `lib/provisioning.ts` | Updates config in gateway or box |

---

## 4. Admin UI

### 4.1 Client Detail Panel (`/dashboard/admin/clients/[id]`)

- **Gateway Profile Section**: Shows gateway profile status
- **MCP List**: Docker MCPs show 🐳 badge
- **Bundle Dropdown**: Docker bundles (🐳) install to gateway

### 4.2 Gateway Profile Management

| Action | API Endpoint |
|--------|--------------|
| Get profile | `GET /api/v2/admin/clients/{id}/gateway-profile` |
| Create/update | `POST /api/v2/admin/clients/{id}/gateway-profile` |
| Delete profile | `DELETE /api/v2/admin/clients/{id}/gateway-profile` |
| Add MCP | `POST /api/v2/admin/clients/{id}/gateway-profile/servers` |
| Remove MCP | `DELETE /api/v2/admin/clients/{id}/gateway-profile/servers/{serverId}` |
| Add secret | `POST /api/v2/admin/clients/{id}/gateway-profile/secrets` |
| Remove secret | `DELETE /api/v2/admin/clients/{id}/gateway-profile/secrets/{key}` |

### 4.3 Self-Serve User Actions

| Action | API Endpoint |
|--------|--------------|
| Install MCP | `POST /api/v2/servers/{id}/mcps` |
| Uninstall MCP | `DELETE /api/v2/servers/{id}/mcps/{userServerId}` |
| Reconfigure | `PATCH /api/v2/servers/{id}/mcps/{userServerId}` |
| Disable | `PATCH /api/v2/servers/{id}/mcps/{userServerId}` (enabled: false) |

---

## 5. Testing the Deployment

### 5.1 Verify Gateway Health
```bash
curl http://VPS_IP:8811/health
# Expected: {"status":"ok"}
```

### 5.2 Test Docker MCP Installation
```bash
# 1. Create a server via UI
# 2. Install GitHub MCP (Docker) via UI
# 3. Check gateway profile created:
ls -la /mcp/config/profiles/
# Should show {userId}.yaml

# 4. Test MCP endpoint:
curl -X POST http://VPS_IP:8811/mcp/{profileId} \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {token_from_logs}" \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize",...}'
```

### 5.3 Check Logs
```bash
# Gateway logs
docker logs mcp-gateway

# App logs (Dokploy UI or)
docker logs twinmcp-app
```

---

## 6. Troubleshooting

| Issue | Solution |
|-------|----------|
| Gateway not starting | Check Docker socket permissions, ensure `docker` group access |
| Profile not loading | Check `/mcp/config/profiles/{userId}.yaml` exists and is valid YAML |
| MCP not appearing | Check gateway logs: `docker logs mcp-gateway \| grep {mcpName}` |
| 401 Unauthorized | Use Bearer token from gateway startup logs |
| Secrets not found | Ensure `/mcp/secrets/.env` exists and has required keys |
| Gateway not reloading | Verify `--watch=true` flag and file permissions on `/mcp/config/profiles/` |

---

## 6. Rollback Plan

If gateway causes issues:
1. Scale down: `docker compose scale mcp-gateway=0`
2. Docker MCPs unavailable, but stdio MCPs in Upstash Boxes still work
3. Fix issue, then scale up: `docker compose scale mcp-gateway=1`

---

## 7. Monitoring

- **Gateway health**: `GET /health` endpoint
- **App health**: `GET /api/health` (includes `mcp.ready`)
- **Dokploy**: Built-in container monitoring
- **Sentry**: Errors from provisioning jobs
- **PostHog**: User MCP installation events

---

## 8. Next Steps

1. ✅ Docker MCPs routing to gateway (Phase 2)
2. ✅ Provisioning integration (install/uninstall/disable/reconfigure)
3. ✅ Admin API for gateway profile management
4. 🔄 Deploy to VPS via Dokploy
5. ⏳ Test end-to-end with real users
6. ⏳ Add OAuth support for gateway
7. ⏳ Add multi-gateway support (one per tenant for isolation)