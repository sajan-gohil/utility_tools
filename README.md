# Utility Tools Network

A network of ~60 free online tools (calculators, converters, PDF/image processors, dev tools, SEO utilities) spread across multiple domains. All tools run client-side in the browser — no databases, no user auth. Monetized via Google AdSense and Amazon Associates (Creators API).

**Tech Stack:** Pure HTML + Vanilla JS + CSS (no frameworks). Cloudflare Pages for hosting. One Cloudflare Worker for Amazon API proxy.

---

## Documentation

| File | Description |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | System architecture, domain topology, data flows, component design |
| [BUILD_PLAN.md](BUILD_PLAN.md) | Step-by-step development plan with phased build order |
| [SEO_Tool_Network_Plan.md](SEO_Tool_Network_Plan.md) | Original tool specs — shopping/finance/utility tools + Copilot prompts |
| [Expansion_Tools_Plan.md](Expansion_Tools_Plan.md) | Expansion tool specs — PDF, image, dev, text, math, SEO tools + Copilot prompts |

---

## Project Structure

```
utility_tools/
├── _shared/                            # Shared components (copied to each site at build time)
│   ├── _template.html                  # Master HTML template
│   ├── styles/main.css                 # Shared stylesheet
│   ├── js/
│   │   ├── seo-utils.js               # Breadcrumbs, JSON-LD, canonical URL helpers
│   │   ├── affiliate-widget.js         # Reusable Amazon product card renderer
│   │   ├── ads.js                      # AdSense integration (lazy load, slot management)
│   │   └── analytics.js               # GA4 wrapper + event tracking
│   ├── network-links.json             # Default cross-link & ad config
│   └── assets/                         # Logos, favicons, icons
│
├── sites/
│   ├── calc-site/                      # → calc.yourdomain.com (EMI, GST, Budget)
│   ├── tools-site/                     # → tools.yourdomain.com (Discount, Unit, Currency, etc.)
│   ├── compare-site/                   # → compare.yourdomain.com (Product comparisons)
│   ├── specs-site/                     # → specs.yourdomain.com (Phone specs, glossary)
│   ├── deals-site/                     # → deals.yourdomain.com (Curated affiliate deals)
│   ├── price-site/                     # → price.yourdomain.com (Live price checker)
│   ├── pdf-site/                       # → pdf-domain.com (7 PDF tools)
│   ├── img-site/                       # → img-domain.com (6 image tools)
│   ├── dev-site/                       # → dev-domain.com (11 developer tools)
│   ├── text-site/                      # → text-domain.com (4 text tools)
│   ├── math-site/                      # → math-domain.com (3 math/science tools)
│   ├── seo-site/                       # → seo-domain.com (5 SEO/webmaster tools)
│   └── github-tools/                   # → username.github.io (Color picker + overflow)
│
├── workers/
│   └── cf-creators-proxy/              # Cloudflare Worker — Amazon Creators API OAuth proxy
│       ├── wrangler.toml
│       └── src/index.js
│
├── scripts/
│   ├── build.sh                        # Copy _shared/ to sites, generate sitemaps
│   ├── deploy.sh                       # Deploy one or all sites to Cloudflare Pages
│   └── update-deals.js                 # Node.js script to refresh deal prices via API
│
├── .github/workflows/                  # CI/CD — one workflow per site (path-filtered)
├── .env.example                        # Template for all env variables
├── .gitignore
├── README.md
├── ARCHITECTURE.md
└── BUILD_PLAN.md
```

---

## Environment Variables

All sensitive values are stored as environment variables or Cloudflare secrets. **Never commit real credentials to the repository.**

### `.env.example`

Copy `.env.example` to `.env` and fill in your values:

```bash
# ──────────────────────────────────────────────
# AMAZON ASSOCIATES — CREATORS API (OAuth 2.0)
# ──────────────────────────────────────────────
# Where to get: Associates Central → Tools → Creators API → Create App → Add New Credential
# Prerequisite: 10 qualifying sales in last 30 days to unlock Creators API access
# Docs: https://affiliate-program.amazon.in/

CREATORS_CREDENTIAL_ID=amzn1.application-oa2-client.xxxxxxxxxxxxxxxx
CREATORS_CREDENTIAL_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
AMAZON_PARTNER_TAG=yourtag-21
AMAZON_MARKETPLACE=www.amazon.in

# ──────────────────────────────────────────────
# CLOUDFLARE
# ──────────────────────────────────────────────
# Where to get: Cloudflare Dashboard → My Profile → API Tokens → Create Token
# Permissions needed: Cloudflare Pages (Edit), Workers Scripts (Edit), Workers KV (Edit)
# Account ID: Cloudflare Dashboard → any domain → Overview → right sidebar "Account ID"

CLOUDFLARE_API_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
CLOUDFLARE_ACCOUNT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# ──────────────────────────────────────────────
# GOOGLE ADSENSE
# ──────────────────────────────────────────────
# Where to get: https://www.google.com/adsense/ → Sign up / Sign in
# Publisher ID: AdSense Dashboard → Account → Account Information → Publisher ID
# Ad Slot IDs: AdSense Dashboard → Ads → By ad unit → Create new ad unit → copy slot ID
# Note: Site must have content and some traffic before AdSense approval

ADSENSE_CLIENT_ID=ca-pub-XXXXXXXXXXXXXXXX
ADSENSE_SLOT_TOP_BANNER=1234567890
ADSENSE_SLOT_AFTER_TOOL=1234567891
ADSENSE_SLOT_SIDEBAR=1234567892
ADSENSE_SLOT_BEFORE_FOOTER=1234567893

# ──────────────────────────────────────────────
# GOOGLE ANALYTICS 4
# ──────────────────────────────────────────────
# Where to get: https://analytics.google.com/ → Admin → Create Property → Data Streams → Web
# Measurement ID: GA4 property → Data Streams → select stream → Measurement ID

GA4_MEASUREMENT_ID=G-XXXXXXXXXX

# ──────────────────────────────────────────────
# GITHUB (for CI/CD & GitHub Pages deployment)
# ──────────────────────────────────────────────
# Where to get: GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens
# Permissions: Contents (read/write) for the github.io repo

GITHUB_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
GITHUB_USERNAME=yourusername

# ──────────────────────────────────────────────
# DOMAINS (for reference / scripts)
# ──────────────────────────────────────────────
PRIMARY_DOMAIN=yourdomain.com
PDF_DOMAIN=pdf-domain.com
IMG_DOMAIN=img-domain.com
DEV_DOMAIN=dev-domain.com
TEXT_DOMAIN=text-domain.com
MATH_DOMAIN=math-domain.com
SEO_DOMAIN=seo-domain.com

# ──────────────────────────────────────────────
# OPTIONAL — REMOVE.BG API (for Background Remover AI mode)
# ──────────────────────────────────────────────
# Where to get: https://www.remove.bg/api → Sign up → Get API Key
# Free tier: 50 images/month
# Note: Users can also enter their own key in the tool UI (stored in localStorage)

REMOVEBG_API_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

### Cloudflare Worker Secrets

These are set via CLI and stored securely in Cloudflare — not in any file:

```bash
# Set after deploying the worker for the first time
cd workers/cf-creators-proxy
wrangler secret put CREATORS_CREDENTIAL_ID    # paste your Credential ID when prompted
wrangler secret put CREATORS_CREDENTIAL_SECRET # paste your Credential Secret when prompted
```

### Cloudflare Worker Environment Variables (non-secret)

Set in `workers/cf-creators-proxy/wrangler.toml`:

```toml
[vars]
AMAZON_PARTNER_TAG = "yourtag-21"        # Your Amazon Associates tracking ID
AMAZON_MARKETPLACE = "www.amazon.in"     # Amazon marketplace (India)
```

### Per-Site Configuration

Each site has its own `network-links.json` with:
- `self_domain` — The domain this site is hosted on
- `backlinks.primary` — Primary domains to link back to (customizable per site)
- `backlinks.related` — Related tool domains for cross-linking
- `affiliate.amazon_tag` — Amazon Associate tag for this site's affiliate links
- `ads.adsense_client` — AdSense publisher ID
- `ads.slots` — Ad slot IDs specific to this site (can differ per domain)

---

## Prerequisites

| Tool | Version | Install | Purpose |
|---|---|---|---|
| Node.js | 18+ | [nodejs.org](https://nodejs.org/) | Scripts, Wrangler CLI |
| Wrangler | 3+ | `npm install -g wrangler` | Cloudflare Pages & Workers deployment |
| Git | 2+ | Pre-installed on most OS | Version control |
| GitHub CLI (optional) | 2+ | `gh` from [cli.github.com](https://cli.github.com/) | Repo management |

No other build tools, bundlers, or frameworks required. All tools are plain HTML/JS/CSS.

---

## Getting Started

### 1. Clone & Configure

```bash
git clone https://github.com/yourusername/utility_tools.git
cd utility_tools

# Copy environment template
cp .env.example .env
# Edit .env with your actual values (see comments in file for where to get each value)
```

### 2. Authenticate with Cloudflare

```bash
npm install -g wrangler
wrangler login
# Opens browser for Cloudflare OAuth — authorize your account
```

### 3. Set Up Cloudflare Worker (Amazon API Proxy)

```bash
cd workers/cf-creators-proxy

# Create KV namespace for token caching
wrangler kv:namespace create TOKEN_CACHE
# Copy the returned namespace ID into wrangler.toml [[kv_namespaces]] section

# Set secrets (never stored in files)
wrangler secret put CREATORS_CREDENTIAL_ID
wrangler secret put CREATORS_CREDENTIAL_SECRET

# Deploy worker
wrangler deploy

# Test (should return product data or auth error if credentials not yet active)
curl -X POST https://creators-proxy.yourname.workers.dev/search \
  -H "Content-Type: application/json" \
  -d '{"keywords": "smartphone", "itemCount": 2}'

cd ../..
```

### 4. Create Cloudflare Pages Projects

```bash
# Create a Pages project for each site (run once per site)
# The first deploy creates the project automatically

wrangler pages deploy sites/calc-site --project-name calc-site
wrangler pages deploy sites/tools-site --project-name tools-site
wrangler pages deploy sites/compare-site --project-name compare-site
wrangler pages deploy sites/specs-site --project-name specs-site
wrangler pages deploy sites/deals-site --project-name deals-site
wrangler pages deploy sites/price-site --project-name price-site
wrangler pages deploy sites/pdf-site --project-name pdf-site
wrangler pages deploy sites/img-site --project-name img-site
wrangler pages deploy sites/dev-site --project-name dev-site
wrangler pages deploy sites/text-site --project-name text-site
wrangler pages deploy sites/math-site --project-name math-site
wrangler pages deploy sites/seo-site --project-name seo-site
```

### 5. Set Up Custom Domains (Cloudflare Dashboard)

For **subdomain sites** (yourdomain.com must be on Cloudflare DNS):

1. Go to Cloudflare Dashboard → Pages → select project (e.g., `calc-site`)
2. Custom Domains → Add Domain → enter `calc.yourdomain.com`
3. Cloudflare auto-creates the CNAME record

Repeat for: `tools.`, `compare.`, `specs.`, `deals.`, `price.`

For **standalone domains** (pdf-domain.com, etc.):

1. Add the domain to Cloudflare (update nameservers at your registrar)
2. Pages → select project → Custom Domains → Add Domain → enter `pdf-domain.com`
3. Repeat for: img-domain.com, dev-domain.com, text-domain.com, math-domain.com, seo-domain.com

### 6. Set Up GitHub Pages (overflow tools)

```bash
# Create the GitHub Pages repo
gh repo create yourusername.github.io --public --source=sites/github-tools

cd sites/github-tools
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/yourusername/yourusername.github.io.git
git push -u origin main

# Enable GitHub Pages: Repo Settings → Pages → Source: main branch / root
```

### 7. Set Up GitHub Actions CI/CD

Add these secrets to the GitHub repo (Settings → Secrets → Actions):
- `CLOUDFLARE_API_TOKEN` — Cloudflare API token with Pages + Workers permissions
- `CLOUDFLARE_ACCOUNT_ID` — Cloudflare account ID

Workflows in `.github/workflows/` are path-filtered — only the changed site deploys on push.

---

## Build & Deploy Commands

### Local Development

```bash
# Serve any site locally with live reload
npx serve sites/pdf-site           # → http://localhost:3000

# Test Cloudflare Worker locally
cd workers/cf-creators-proxy
wrangler dev                        # → http://localhost:8787

# Run build script (copies _shared/ to all sites, generates sitemaps)
bash scripts/build.sh

# Run build for a specific site only
bash scripts/build.sh pdf-site
```

### Manual Deployment

```bash
# Deploy a specific site
bash scripts/deploy.sh pdf-site

# Deploy all sites
bash scripts/deploy.sh all

# Deploy Cloudflare Worker
cd workers/cf-creators-proxy && wrangler deploy

# Update deal prices (run before deploying deals-site)
node scripts/update-deals.js
```

### Automated Deployment (CI/CD)

Push to `main` branch → GitHub Actions automatically:
1. Detects which site folders changed (including `_shared/`)
2. Runs `build.sh` for affected sites
3. Deploys to Cloudflare Pages

Worker deployment triggers on changes to `workers/` directory.

---

## Where to Get Credentials — Quick Reference

| Credential | URL | Notes |
|---|---|---|
| Amazon Creators API (Credential ID + Secret) | [Associates Central → Creators API](https://affiliate-program.amazon.in/) | Need 10 qualifying sales first |
| Amazon Partner Tag | [Associates Central](https://affiliate-program.amazon.in/) | Your associate tracking ID (e.g., `yourtag-21`) |
| Cloudflare API Token | [Cloudflare Dashboard → API Tokens](https://dash.cloudflare.com/profile/api-tokens) | Permissions: Pages Edit, Workers Edit, KV Edit |
| Cloudflare Account ID | Cloudflare Dashboard → any domain → Overview sidebar | 32-char hex string |
| Google AdSense Publisher ID | [AdSense Dashboard](https://www.google.com/adsense/) | Format: `ca-pub-XXXXXXXXXXXXXXXX` |
| Google AdSense Slot IDs | AdSense → Ads → By ad unit → Create | One slot ID per ad placement |
| Google Analytics 4 Measurement ID | [GA4 Admin → Data Streams](https://analytics.google.com/) | Format: `G-XXXXXXXXXX` |
| GitHub Fine-Grained Token | [GitHub → Settings → Developer settings](https://github.com/settings/tokens) | For CI/CD deployments |
| Remove.bg API Key (optional) | [remove.bg/api](https://www.remove.bg/api) | 50 free images/month |

---

## DNS Records Summary

### Subdomains of yourdomain.com (Cloudflare DNS)

| Type | Name | Target | Proxy |
|---|---|---|---|
| CNAME | `calc` | `calc-site.pages.dev` | Proxied (orange) |
| CNAME | `tools` | `tools-site.pages.dev` | Proxied |
| CNAME | `compare` | `compare-site.pages.dev` | Proxied |
| CNAME | `specs` | `specs-site.pages.dev` | Proxied |
| CNAME | `deals` | `deals-site.pages.dev` | Proxied |
| CNAME | `price` | `price-site.pages.dev` | Proxied |

### Standalone Domains

Each standalone domain (pdf-domain.com, etc.) is added to Cloudflare as a separate zone, then connected to its Pages project via Custom Domains.

---

## Useful Commands

```bash
# Check Wrangler version
wrangler --version

# List all Cloudflare Pages projects
wrangler pages project list

# List deployments for a project
wrangler pages deployment list --project-name pdf-site

# Tail Worker logs (live)
wrangler tail creators-proxy

# List KV namespaces
wrangler kv:namespace list

# Validate HTML (optional, install first: npm install -g html-validate)
html-validate sites/pdf-site/**/*.html
```

---

## License

Private project. Not open source.
