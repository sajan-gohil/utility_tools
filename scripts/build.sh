#!/usr/bin/env bash
#
# build.sh — Build a specific site or all sites
#
# Usage:
#   ./scripts/build.sh <site-name>   Build a single site
#   ./scripts/build.sh all           Build all sites
#
# What it does:
#   1. Copies _shared/ into sites/<site>/_shared/
#   2. Copies site-level network-links.json to site root (if exists)
#   3. Generates robots.txt for the site
#   4. Generates sitemap.xml by scanning for index.html files
#

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
SHARED_DIR="$ROOT_DIR/_shared"
SITES_DIR="$ROOT_DIR/sites"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

log_info()  { echo -e "${GREEN}[BUILD]${NC} $*"; }
log_warn()  { echo -e "${YELLOW}[WARN]${NC} $*"; }
log_error() { echo -e "${RED}[ERROR]${NC} $*"; }

# ─────────────────────────────────────────────────
# Build a single site
# ─────────────────────────────────────────────────
build_site() {
  local site_name="$1"
  local site_dir="$SITES_DIR/$site_name"

  if [[ ! -d "$site_dir" ]]; then
    log_error "Site directory not found: $site_dir"
    return 1
  fi

  log_info "Building site: $site_name"

  # 1. Copy shared assets
  log_info "  Copying _shared/ → $site_name/_shared/"
  rm -rf "$site_dir/_shared"
  cp -r "$SHARED_DIR" "$site_dir/_shared"

  # 2. If site has its own network-links.json, ensure it's at root level
  if [[ -f "$site_dir/network-links.json" ]]; then
    log_info "  Site-level network-links.json found"
  fi

  # 3. Generate robots.txt
  generate_robots "$site_dir" "$site_name"

  # 4. Generate sitemap.xml
  generate_sitemap "$site_dir" "$site_name"

  log_info "  ✓ Build complete for $site_name"
}

# ─────────────────────────────────────────────────
# Generate robots.txt
# ─────────────────────────────────────────────────
generate_robots() {
  local site_dir="$1"
  local site_name="$2"

  # Read domain from network-links.json if available
  local domain=""
  if [[ -f "$site_dir/network-links.json" ]]; then
    domain=$(grep -o '"self_domain"[[:space:]]*:[[:space:]]*"[^"]*"' "$site_dir/network-links.json" | head -1 | grep -o '"[^"]*"$' | tr -d '"')
  fi

  local sitemap_url=""
  if [[ -n "$domain" ]]; then
    sitemap_url="Sitemap: https://${domain}/sitemap.xml"
  fi

  cat > "$site_dir/robots.txt" << EOF
# robots.txt for ${site_name}
User-agent: *
Allow: /

# Block shared assets from indexing
Disallow: /_shared/js/
Disallow: /_shared/styles/

${sitemap_url}
EOF

  log_info "  Generated robots.txt"
}

# ─────────────────────────────────────────────────
# Generate sitemap.xml
# ─────────────────────────────────────────────────
generate_sitemap() {
  local site_dir="$1"
  local site_name="$2"

  # Read domain from network-links.json
  local domain=""
  if [[ -f "$site_dir/network-links.json" ]]; then
    domain=$(grep -o '"self_domain"[[:space:]]*:[[:space:]]*"[^"]*"' "$site_dir/network-links.json" | head -1 | grep -o '"[^"]*"$' | tr -d '"')
  fi

  if [[ -z "$domain" ]]; then
    log_warn "  No self_domain found — skipping sitemap generation for $site_name"
    return 0
  fi

  local today
  today=$(date +%Y-%m-%d)

  # Start sitemap XML
  cat > "$site_dir/sitemap.xml" << EOF
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
EOF

  # Find all index.html files (excluding _shared)
  local count=0
  while IFS= read -r -d '' html_file; do
    local rel_path="${html_file#"$site_dir"}"
    local dir_path
    dir_path=$(dirname "$rel_path")

    # Clean up path — ensure single trailing slash
    if [[ "$dir_path" == "/" || "$dir_path" == "." ]]; then
      dir_path="/"
    else
      dir_path="${dir_path}/"
    fi

    # Determine priority
    local priority="0.8"
    if [[ "$dir_path" == "/" ]]; then
      priority="1.0"
    fi

    cat >> "$site_dir/sitemap.xml" << EOF
  <url>
    <loc>https://${domain}${dir_path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${priority}</priority>
  </url>
EOF
    count=$((count + 1))
  done < <(find "$site_dir" -name "index.html" -not -path "*/_shared/*" -print0 | sort -z)

  # Close sitemap
  echo "</urlset>" >> "$site_dir/sitemap.xml"

  log_info "  Generated sitemap.xml (${count} URLs)"
}

# ─────────────────────────────────────────────────
# Main entry point
# ─────────────────────────────────────────────────
main() {
  if [[ $# -lt 1 ]]; then
    echo "Usage: $0 <site-name|all>"
    echo ""
    echo "Available sites:"
    for dir in "$SITES_DIR"/*/; do
      if [[ -d "$dir" ]]; then
        echo "  - $(basename "$dir")"
      fi
    done
    exit 1
  fi

  local target="$1"

  if [[ "$target" == "all" ]]; then
    log_info "Building all sites..."
    local built=0
    for dir in "$SITES_DIR"/*/; do
      if [[ -d "$dir" ]]; then
        local site_name
        site_name=$(basename "$dir")
        build_site "$site_name"
        built=$((built + 1))
      fi
    done
    log_info "✓ All ${built} sites built successfully"
  else
    build_site "$target"
  fi
}

main "$@"
