#!/usr/bin/env bash
# =============================================================================
# TwinMCP - Automated Dokploy Deployment Script
# =============================================================================
# Usage:
#   ./deploy-dokploy.sh [options]
#
# Options:
#   --dry-run         Show what would be done without executing
#   --skip-build      Skip Docker build (use existing image)
#   --env-file FILE   Use custom env file (default: .env.production)
#   -h, --help        Show this help
#
# Prerequisites:
#   - dokploy CLI installed (or use Dokploy Dashboard)
#   - Git repo pushed to GitHub
#   - All secrets generated and ready
# =============================================================================

set -euo pipefail

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Config
PROJECT_NAME="twinmcp"
DOMAIN="twinmcp.fr"
REPO_URL="https://github.com/<TON-ORG>/TwinMCP-master.git"
BRANCH="main"
ENV_FILE=".env.production"
DOCKERFILE="Dockerfile"

# Flags
DRY_RUN=false
SKIP_BUILD=false

# =============================================================================
# Helpers
# =============================================================================
log() { echo -e "${BLUE}[$(date +'%H:%M:%S')]${NC} $*"; }
success() { echo -e "${GREEN}✓${NC} $*"; }
warn() { echo -e "${YELLOW}⚠${NC} $*"; }
error() { echo -e "${RED}✗${NC} $*"; exit 1; }

usage() {
    grep '^#' "$0" | cut -c4-
    exit 0
}

# =============================================================================
# Parse args
# =============================================================================
while [[ $# -gt 0 ]]; do
    case $1 in
        --dry-run) DRY_RUN=true; shift ;;
        --skip-build) SKIP_BUILD=true; shift ;;
        --env-file) ENV_FILE="$2"; shift 2 ;;
        -h|--help) usage ;;
        *) error "Unknown option: $1" ;;
    esac
done

# =============================================================================
# Pre-flight checks
# =============================================================================
log "🔍 Pre-flight checks..."

# Check git status
if [[ -n $(git status --porcelain) ]]; then
    warn "Uncommitted changes detected. Commit or stash first."
    if [[ "$DRY_RUN" == "false" ]]; then
        read -p "Continue anyway? (y/N) " -n 1 -r
        echo
        [[ $REPLY =~ ^[Yy]$ ]] || exit 1
    fi
fi

# Check current branch
CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD)
if [[ "$CURRENT_BRANCH" != "$BRANCH" ]]; then
    warn "Not on $BRANCH branch (currently on $CURRENT_BRANCH)"
fi

# Check env file exists
if [[ ! -f "$ENV_FILE" ]]; then
    error "Env file $ENV_FILE not found. Copy from .env.example and fill values."
fi

# Check required tools
for cmd in docker git openssl; do
    command -v "$cmd" >/dev/null || error "$cmd not found in PATH"
done

success "Pre-flight checks passed"

# =============================================================================
# Generate secrets if missing
# =============================================================================
log "🔐 Checking secrets..."

generate_secret() {
    openssl rand -hex 32
}

# Source env to check values
set -a
source "$ENV_FILE"
set +a

MISSING=()
check_var() {
    local var="$1"
    local desc="$2"
    if [[ -z "${!var:-}" || "${!var}" == *"REPLACE"* || "${!var}" == *"placeholder"* ]]; then
        MISSING+=("$var ($desc)")
    fi
}

check_var "POSTGRES_PASSWORD" "PostgreSQL password"
check_var "NEXT_PUBLIC_SUPABASE_URL" "Supabase URL"
check_var "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY" "Supabase publishable key"
check_var "SUPABASE_SERVICE_ROLE_KEY" "Supabase service role key"
check_var "UPSTASH_BOX_API_KEY" "Upstash Box API key"
check_var "UPSTASH_REDIS_REST_URL" "Upstash Redis REST URL"
check_var "UPSTASH_REDIS_REST_TOKEN" "Upstash Redis REST token"
check_var "CONFIG_ENCRYPTION_KEY" "Config encryption key"
check_var "CLIENT_IP_ENCRYPTION_KEY" "Client IP encryption key"
check_var "SIGNUP_HASH_PEPPER" "Signup hash pepper"
check_var "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY" "Stripe publishable key"
check_var "STRIPE_SECRET_KEY" "Stripe secret key"
check_var "STRIPE_WEBHOOK_SECRET" "Stripe webhook secret"
check_var "STRIPE_PRO_MONTHLY_PRICE_ID" "Stripe Pro monthly price ID"
check_var "STRIPE_PRO_YEARLY_PRICE_ID" "Stripe Pro yearly price ID"
check_var "ADMIN_EMAILS" "Admin emails"

if [[ ${#MISSING[@]} -gt 0 ]]; then
    warn "Missing or placeholder values:"
    for m in "${MISSING[@]}"; do
        echo "  - $m"
    done
    if [[ "$DRY_RUN" == "false" ]]; then
        read -p "Continue anyway? (y/N) " -n 1 -r
        echo
        [[ $REPLY =~ ^[Yy]$ ]] || exit 1
    fi
else
    success "All required secrets present"
fi

# =============================================================================
# Build Docker image
# =============================================================================
if [[ "$SKIP_BUILD" == "false" ]]; then
    log "🏗 Building Docker image..."

    # Bump cache bust
    CACHE_BUST=$(date +%Y%m%d-%H%M%S)
    sed -i "s/PNPM_CACHE_BUST=.*/PNPM_CACHE_BUST=$CACHE_BUST/" "$DOCKERFILE"

    if [[ "$DRY_RUN" == "false" ]]; then
        docker build --no-cache -t "$PROJECT_NAME:latest" -f "$DOCKERFILE" . \
            || error "Docker build failed"
        success "Docker image built: $PROJECT_NAME:latest"
    else
        log "[DRY RUN] Would build: docker build --no-cache -t $PROJECT_NAME:latest -f $DOCKERFILE ."
    fi
else
    log "⏭ Skipping Docker build (--skip-build)"
fi

# =============================================================================
# Push to Git
# =============================================================================
log "📤 Pushing to Git..."

if [[ "$DRY_RUN" == "false" ]]; then
    # Check if we have changes to commit
    if [[ -n $(git status --porcelain) ]]; then
        git add -A
        git commit -m "chore: deploy $(date +'%Y-%m-%d %H:%M')"
    fi
    git push origin "$BRANCH" || error "Git push failed"
    success "Pushed to $BRANCH"
else
    log "[DRY RUN] Would push to $BRANCH"
fi

# =============================================================================
# Dokploy deployment (via API or CLI)
# =============================================================================
log "🚀 Deploying to Dokploy..."

if command -v dokploy >/dev/null 2>&1; then
    if [[ "$DRY_RUN" == "false" ]]; then
        dokploy deploy \
            --project "$PROJECT_NAME" \
            --repo "$REPO_URL" \
            --branch "$BRANCH" \
            --dockerfile "$DOCKERFILE" \
            --env-file "$ENV_FILE" \
            --domain "$DOMAIN" \
            || error "Dokploy deploy failed"
        success "Deployed to Dokploy"
    else
        log "[DRY RUN] Would run: dokploy deploy --project $PROJECT_NAME ..."
    fi
else
    warn "Dokploy CLI not found. Manual steps required:"
    echo ""
    echo "1. Go to Dokploy Dashboard → New Project"
    echo "2. Connect GitHub repo: $REPO_URL"
    echo "3. Branch: $BRANCH"
    echo "4. Dockerfile: $DOCKERFILE"
    echo "5. Add environment variables from $ENV_FILE"
    echo "6. Add PostgreSQL service (pgvector/pgvector:pg16)"
    echo "7. Add Redis service (redis:7-alpine)"
    echo "8. Add cloudflared service or configure Cloudflare Tunnel"
    echo "9. Set domain: $DOMAIN"
    echo "10. Deploy!"
fi

# =============================================================================
# Post-deploy verification
# =============================================================================
log "🔍 Post-deploy verification..."

if [[ "$DRY_RUN" == "false" ]]; then
    # Wait for deployment
    sleep 30

    # Health check
    for i in {1..10}; do
        if curl -sf "https://$DOMAIN/api/health" >/dev/null; then
            success "Health check passed!"
            break
        fi
        log "Waiting for deployment... ($i/10)"
        sleep 10
    done

    # Test MCP Gateway
    if curl -sf "https://$DOMAIN/mcp/health" >/dev/null; then
        success "MCP Gateway reachable!"
    else
        warn "MCP Gateway not reachable (check cloudflared)"
    fi
else
    log "[DRY RUN] Would verify health at https://$DOMAIN/api/health"
fi

# =============================================================================
# Summary
# =============================================================================
echo ""
echo "============================================================================="
success "🎉 Deployment complete!"
echo "============================================================================="
echo ""
echo "📋 Summary:"
echo "  • Project: $PROJECT_NAME"
echo "  • Domain: https://$DOMAIN"
echo "  • Health: https://$DOMAIN/api/health"
echo "  • MCP Gateway: https://$DOMAIN/mcp"
echo "  • Admin: https://$DOMAIN/dashboard/admin"
echo ""
echo "🔧 Next steps:"
echo "  1. Configure Stripe webhook: https://$DOMAIN/api/webhooks/stripe"
echo "  2. Set Upstash QStash URLs if using job queue"
echo "  3. Test onboarding flow end-to-end"
echo "  4. Monitor logs: dokploy logs $PROJECT_NAME"
echo ""
echo "📚 Useful commands:"
echo "  • View logs:    dokploy logs $PROJECT_NAME -f"
echo "  • Restart:      dokploy restart $PROJECT_NAME"
echo "  • Scale:        dokploy scale $PROJECT_NAME --replicas=2"
echo "  • Rollback:     dokploy rollback $PROJECT_NAME"
echo "============================================================================="