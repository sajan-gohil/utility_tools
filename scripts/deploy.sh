#!/usr/bin/env bash
#
# deploy.sh — Deploy a specific site or all sites to Cloudflare Pages
#
# Usage:
#   ./scripts/deploy.sh <site-name>            Deploy one site
#   ./scripts/deploy.sh all                    Deploy all sites
#   ./scripts/deploy.sh worker                 Deploy Cloudflare Worker
#
# Prerequisites:
#   - wrangler CLI installed (npm i -g wrangler)
#   - CLOUDFLARE_API_TOKEN environment variable set
#   - CLOUDFLARE_ACCOUNT_ID environment variable set
#
# Site-to-project mapping is defined in the PROJECTS associative array below.
# Update these with your actual Cloudflare Pages project names.
#

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
SITES_DIR="$ROOT_DIR/sites"
WORKERS_DIR="$ROOT_DIR/workers"
BUILD_SCRIPT="$SCRIPT_DIR/build.sh"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

log_info()  { echo -e "${GREEN}[DEPLOY]${NC} $*"; }
log_warn()  { echo -e "${YELLOW}[WARN]${NC} $*"; }
log_error() { echo -e "${RED}[ERROR]${NC} $*"; }
log_step()  { echo -e "${CYAN}[STEP]${NC} $*"; }

# ─────────────────────────────────────────────────
# Cloudflare Pages project names
# Update these to match your actual projects
# ─────────────────────────────────────────────────
declare -A PROJECTS=(
  [calc-site]="calc-tools"
  [tools-site]="general-tools"
  [compare-site]="compare-reviews"
  [specs-site]="tech-specs"
  [deals-site]="deals-offers"
  [price-site]="price-tracker"
  [pdf-site]="pdf-tools"
  [img-site]="image-tools"
  [dev-site]="dev-tools"
  [text-site]="text-tools"
  [math-site]="math-tools"
  [seo-site]="seo-tools"
  [github-tools]="github-tools"
)

# ─────────────────────────────────────────────────
# Check prerequisites
# ─────────────────────────────────────────────────
check_prerequisites() {
  if ! command -v wrangler &> /dev/null; then
    log_error "wrangler CLI not found. Install with: npm i -g wrangler"
    exit 1
  fi

  if [[ -z "${CLOUDFLARE_API_TOKEN:-}" ]]; then
    log_warn "CLOUDFLARE_API_TOKEN not set. Wrangler may prompt for auth."
  fi

  if [[ -z "${CLOUDFLARE_ACCOUNT_ID:-}" ]]; then
    log_warn "CLOUDFLARE_ACCOUNT_ID not set. Check .env or set it."
  fi
}

# ─────────────────────────────────────────────────
# Deploy a single site to Cloudflare Pages
# ─────────────────────────────────────────────────
deploy_site() {
  local site_name="$1"
  local site_dir="$SITES_DIR/$site_name"
  local project_name="${PROJECTS[$site_name]:-}"

  if [[ -z "$project_name" ]]; then
    log_error "No Cloudflare Pages project mapped for: $site_name"
    log_error "Add it to the PROJECTS array in deploy.sh"
    return 1
  fi

  if [[ ! -d "$site_dir" ]]; then
    log_error "Site directory not found: $site_dir"
    return 1
  fi

  # Build first
  log_step "Building $site_name..."
  bash "$BUILD_SCRIPT" "$site_name"

  # Deploy
  log_step "Deploying $site_name → $project_name..."

  local deploy_args=(
    "pages" "deploy" "$site_dir"
    "--project-name" "$project_name"
  )

  # Add branch for production
  if [[ "${DEPLOY_PRODUCTION:-true}" == "true" ]]; then
    deploy_args+=("--branch" "main")
  fi

  if wrangler "${deploy_args[@]}"; then
    log_info "✓ Deployed $site_name → $project_name"
  else
    log_error "✗ Failed to deploy $site_name"
    return 1
  fi
}

# ─────────────────────────────────────────────────
# Deploy Cloudflare Worker
# ─────────────────────────────────────────────────
deploy_worker() {
  local worker_dir="$WORKERS_DIR/cf-creators-proxy"

  if [[ ! -f "$worker_dir/wrangler.toml" ]]; then
    log_error "Worker config not found: $worker_dir/wrangler.toml"
    return 1
  fi

  log_step "Deploying Cloudflare Worker..."
  pushd "$worker_dir" > /dev/null

  if wrangler deploy; then
    log_info "✓ Worker deployed successfully"
  else
    log_error "✗ Worker deployment failed"
    popd > /dev/null
    return 1
  fi

  popd > /dev/null
}

# ─────────────────────────────────────────────────
# Main
# ─────────────────────────────────────────────────
main() {
  if [[ $# -lt 1 ]]; then
    echo "Usage: $0 <site-name|all|worker>"
    echo ""
    echo "Commands:"
    echo "  <site-name>   Deploy a specific site (builds first)"
    echo "  all           Deploy all sites"
    echo "  worker        Deploy the Cloudflare Worker"
    echo ""
    echo "Available sites:"
    for site in "${!PROJECTS[@]}"; do
      echo "  - $site → ${PROJECTS[$site]}"
    done | sort
    exit 1
  fi

  check_prerequisites

  local target="$1"

  case "$target" in
    all)
      log_info "Deploying all sites..."
      local deployed=0
      local failed=0
      for site in "${!PROJECTS[@]}"; do
        if deploy_site "$site"; then
          ((deployed++))
        else
          ((failed++))
        fi
      done
      log_info "Deployed: ${deployed}, Failed: ${failed}"
      ;;
    worker)
      deploy_worker
      ;;
    *)
      deploy_site "$target"
      ;;
  esac
}

main "$@"
