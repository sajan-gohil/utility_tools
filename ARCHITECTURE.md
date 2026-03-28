# Architecture Plan — Utility Tools Network

> A network of ~58 static, no-backend (mostly) tools spread across multiple domains/subdomains,
> interlinked for SEO, monetized via Google AdSense + Amazon Associates (Creators API).

---

## 1. HIGH-LEVEL ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         USER BROWSER (All Processing)                       │
│                                                                             │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐         │
│  │ PDF Tools│ │Img Tools │ │Dev Tools │ │Calc/Shop │ │SEO Tools │  ...     │
│  │(pdf-lib, │ │(Canvas   │ │(marked,  │ │(Vanilla  │ │(Vanilla  │         │
│  │ pdf.js)  │ │ API,     │ │ js-yaml, │ │ JS math) │ │ JS DOM)  │         │
│  │          │ │ Cropper) │ │ diff.js) │ │          │ │          │         │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘         │
│       │             │            │             │            │               │
│  ─────┴─────────────┴────────────┴─────────────┴────────────┴───────────── │
│  │          Shared Layer: _template.html, affiliate-widget.js,           │ │
│  │          seo-utils.js, network-links.json, main.css, ads.js           │ │
│  └───────────────────────────────────────────────────────────────────────┘ │
│                                                                             │
│       ▼ (fetch only for 3 external APIs)                                    │
└─────────┬────────────────────┬──────────────────────┬───────────────────────┘
          │                    │                      │
          ▼                    ▼                      ▼
┌─────────────────┐  ┌─────────────────────┐  ┌────────────────────┐
│ Cloudflare      │  │ Free Public APIs     │  │ Google AdSense     │
│ Worker (proxy)  │  │                      │  │ CDN                │
│                 │  │ • exchangerate-api   │  │                    │
│ OAuth 2.0 ──►   │  │ • ipapi.co           │  │ pagead2.google...  │
│ Amazon Creators │  │ • api.ipify.org      │  │                    │
│ API             │  │ • dns.google         │  │                    │
│                 │  │ • allorigins.win     │  │                    │
│ KV: token cache │  │   (CORS proxy)       │  │                    │
│ KV: rate limit  │  │                      │  │                    │
└─────────────────┘  └─────────────────────┘  └────────────────────┘
```

---

## 2. DOMAIN & HOSTING TOPOLOGY

The tools are spread across **two categories of domains**:

### Category A — Primary Domain Subdomains (yourdomain.com)

These are niche-specific, shopping/affiliate-oriented tools deployed to **Cloudflare Pages** with custom subdomains.

| Subdomain | Cloudflare Project | Purpose | Tools Count |
|---|---|---|---|
| `yourdomain.com` | `main-site` | Hub / portal | 1 |
| `calc.yourdomain.com` | `calc-site` | Finance & shopping calcs | 3 (EMI, GST, Budget) |
| `tools.yourdomain.com` | `tools-site` | General utility tools | 5 (Discount, Unit, Currency, Wordcount, Password) |
| `compare.yourdomain.com` | `compare-site` | Product comparison guides | 5+ pages |
| `specs.yourdomain.com` | `specs-site` | Spec lookup + glossary | 2 |
| `deals.yourdomain.com` | `deals-site` | Curated affiliate deals | 1 |
| `price.yourdomain.com` | `price-site` | Price tracker (PA API) | 1 |

### Category B — Standalone Domains (different registrations)

These are tool-category-focused domains. Each has a different brand, different AdSense slot config, and independent backlink strategy.

| Domain | Cloudflare Project | Purpose | Tools Count |
|---|---|---|---|
| `pdf-domain.com` | `pdf-site` | PDF utilities | 7 |
| `img-domain.com` | `img-site` | Image tools | 6 |
| `dev-domain.com` | `dev-site` | Developer tools | 11 |
| `text-domain.com` | `text-site` | Text processing | 4 |
| `math-domain.com` | `math-site` | Math & science calcs | 3 |
| `seo-domain.com` | `seo-site` | SEO & webmaster tools | 4 |

### Category C — GitHub Pages (overflow / dev tooling)

| URL | Repo | Tools Count |
|---|---|---|
| `username.github.io` | `username.github.io` | 4 (colorpicker, base64, jsonformat, regex) |

### Category D — Cloudflare Workers (backend proxies)

| Worker | Purpose |
|---|---|
| `creators-proxy.yourname.workers.dev` | Amazon Creators API OAuth proxy |

---

## 3. BACKLINK & CROSS-LINKING ARCHITECTURE

Each domain/subdomain has **configurable** backlink integration via a shared `network-links.json`:

```
┌────────────────────────────────────────────────────────────────┐
│                    network-links.json (per site)               │
│                                                                │
│  {                                                             │
│    "self_domain": "pdf-domain.com",                            │
│    "backlinks": {                                              │
│      "primary": ["yourdomain.com", "deals.yourdomain.com"],   │
│      "related": ["img-domain.com", "dev-domain.com"],          │
│      "all_tools": [ ... full list ... ]                        │
│    },                                                          │
│    "affiliate": {                                              │
│      "amazon_tag": "yourtag-21",                               │
│      "amazon_search_base": "https://www.amazon.in/s?tag=..."   │
│    },                                                          │
│    "ads": {                                                    │
│      "adsense_client": "ca-pub-XXXXXXXXXXXXXXXX",              │
│      "slots": {                                                │
│        "top_banner": "SLOT_ID_1",                              │
│        "after_tool": "SLOT_ID_2",                              │
│        "sidebar": "SLOT_ID_3"                                  │
│      }                                                         │
│    }                                                           │
│  }                                                             │
└────────────────────────────────────────────────────────────────┘
```

**Cross-Linking Rules:**
1. Every tool page → "Related Tools" sidebar (3-5 links to same-domain tools)
2. Every tool page → "You Might Also Like" (2-3 links to primary backlink domains)
3. Footer → full network link list (all domains)
4. Breadcrumb → Home > Category > Tool (with JSON-LD)
5. Each `network-links.json` is **per-site configurable** — different domains can have different backlink targets

---

## 4. AD INTEGRATION ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────┐
│                    ads.js (shared module)                    │
│                                                              │
│  Reads ad config from network-links.json or inline config   │
│                                                              │
│  Slots:                                                      │
│  ┌─────────────────────────────────────────────┐            │
│  │ SLOT 1: Top Banner (auto format)            │ ← Header  │
│  └─────────────────────────────────────────────┘            │
│                                                              │
│  ┌──────────────────────┐ ┌────────────────────┐            │
│  │ TOOL CONTENT AREA    │ │ SLOT 3: Sidebar    │            │
│  │                      │ │ (rectangle/skyscr) │            │
│  │                      │ │                    │            │
│  └──────────────────────┘ └────────────────────┘            │
│                                                              │
│  ┌─────────────────────────────────────────────┐            │
│  │ SLOT 2: After Tool Result (rectangle)       │            │
│  └─────────────────────────────────────────────┘            │
│                                                              │
│  ┌─────────────────────────────────────────────┐            │
│  │ SLOT 4: Before Footer (optional, in-feed)   │            │
│  └─────────────────────────────────────────────┘            │
│                                                              │
│  Features:                                                   │
│  - Lazy-load ads (IntersectionObserver)                      │
│  - Responsive ad sizes                                       │
│  - Ad-blocker detection (show gentle notice)                 │
│  - Consent banner for GDPR regions (optional)               │
└─────────────────────────────────────────────────────────────┘
```

---

## 5. SHARED COMPONENT ARCHITECTURE

All sites share a common `_shared/` directory (copied or symlinked per site during build):

```
_shared/
├── _template.html           # Master HTML template
├── styles/
│   └── main.css             # Shared CSS (Tailwind-like utility + component styles)
├── js/
│   ├── seo-utils.js         # Breadcrumbs, JSON-LD, canonical, sitemap generation
│   ├── affiliate-widget.js  # Reusable Amazon product card renderer
│   ├── ads.js               # AdSense integration, lazy loading, slot management
│   ├── analytics.js         # GA4 + event tracking wrapper
│   └── theme.js             # Dark/light mode toggle (optional, per-site)
├── network-links.json       # Default cross-link config (overridden per site)
└── assets/
    ├── logo.svg             # Placeholder brand logo
    └── icons/               # Favicon, apple-touch-icon, etc.
```

### Per-Site Overrides

Each site can override shared defaults:

```
pdf-site/
├── _shared/ → (copy of shared components)
├── network-links.json       # OVERRIDE: pdf-domain.com specific backlinks + ad slots
├── index.html               # Hub listing all PDF tools
├── merger/index.html
├── splitter/index.html
├── compressor/index.html
├── pdf-to-image/index.html
├── image-to-pdf/index.html
├── rotate/index.html
├── metadata/index.html
├── js/
│   └── pdf-core.js          # Shared PDF utilities (pdf-lib + pdf.js loader)
└── sitemap.xml
```

---

## 6. CDN DEPENDENCY MAP

All external libraries are loaded from CDN (no npm install, no bundler):

| Library | CDN URL | Used By |
|---|---|---|
| pdf-lib 1.17.1 | cdnjs.cloudflare.com/ajax/libs/pdf-lib/... | PDF tools (A1–A7) |
| pdf.js 3.11.174 | cdnjs.cloudflare.com/ajax/libs/pdf.js/... | PDF tools (A1–A7) |
| fflate 0.8.2 | cdnjs.cloudflare.com/ajax/libs/fflate/... | PDF splitter, image tools |
| Cropper.js 1.6.1 | cdnjs.cloudflare.com/ajax/libs/cropperjs/... | Image cropper (B3) |
| js-yaml 4.1.0 | cdnjs.cloudflare.com/ajax/libs/js-yaml/... | YAML↔JSON (C2) |
| js-beautify 1.15.1 | cdnjs.cloudflare.com/ajax/libs/js-beautify/... | HTML/CSS/JS formatter (C3) |
| marked.js 9.1.6 | cdnjs.cloudflare.com/ajax/libs/marked/... | Markdown→HTML (D3) |
| diff.js 5.2.0 | cdnjs.cloudflare.com/ajax/libs/diff/... | Diff checker (C9) |
| QRCode.js 1.0.0 | cdnjs.cloudflare.com/ajax/libs/qrcodejs/... | QR generator (G2) |
| jsQR 1.4.0 | cdnjs.cloudflare.com/ajax/libs/jsqr/... | QR scanner (G2) |
| Google Fonts (DM Sans, Sora) | fonts.googleapis.com | All pages |

---

## 7. COMPLETE TOOL INVENTORY (58 Tools)

### Group 1 — Shopping & Finance Calculators (calc.yourdomain.com)
| # | Tool | Route |
|---|---|---|
| 1 | EMI Calculator | `/emi/` |
| 2 | GST Calculator | `/gst/` |
| 3 | Budget Planner for Gadgets | `/budget/` |

### Group 2 — General Utility Tools (tools.yourdomain.com)
| # | Tool | Route |
|---|---|---|
| 4 | Discount Calculator | `/discount/` |
| 5 | Unit Converter | `/unit/` |
| 6 | Currency Converter | `/currency/` |
| 7 | Word/Character Counter | `/wordcount/` |
| 8 | Random Password Generator | `/password/` |
| 9 | Percentage Calculator | `/percent/` |
| 10 | Age Calculator | `/age/` |

### Group 3 — Product & Comparison Pages (compare.yourdomain.com)
| # | Tool/Page | Route |
|---|---|---|
| 11 | Product Comparison Table (generic) | `/` |
| 12 | Best Phones Under ₹20,000 | `/phones-under-20000/` |
| 13 | Best Phones Under ₹15,000 | `/phones-under-15000/` |
| 14 | Best Laptops Under ₹50,000 | `/laptops-under-50000/` |
| 15 | Best Smartwatches Under ₹10,000 | `/smartwatches-under-10000/` |
| 16 | Best Laptops for Students | `/laptops-students/` |
| 17 | Smart TV Buying Guide | `/smart-tv-guide/` |

### Group 4 — Specs & Glossary (specs.yourdomain.com)
| # | Tool | Route |
|---|---|---|
| 18 | Phone Specs Finder | `/` |
| 19 | Tech Glossary | `/glossary/` |

### Group 5 — Deals & Pricing (deals/price.yourdomain.com)
| # | Tool | Route |
|---|---|---|
| 20 | Best Deals Aggregator | `deals.yourdomain.com/` |
| 21 | Amazon Price Checker Widget | `price.yourdomain.com/` |

### Group 6 — PDF Tools (pdf-domain.com)
| # | Tool | Route |
|---|---|---|
| 22 | PDF Merger | `/merger/` |
| 23 | PDF Splitter | `/splitter/` |
| 24 | PDF Compressor | `/compressor/` |
| 25 | PDF to Image Converter | `/pdf-to-image/` |
| 26 | Image to PDF Converter | `/image-to-pdf/` |
| 27 | PDF Page Rotator | `/rotate/` |
| 28 | PDF Metadata Editor | `/metadata/` |

### Group 7 — Image Tools (img-domain.com)
| # | Tool | Route |
|---|---|---|
| 29 | Image Compressor / Resizer | `/compressor/` |
| 30 | Image Format Converter | `/converter/` |
| 31 | Image Cropper | `/cropper/` |
| 32 | Background Remover | `/bg-remover/` |
| 33 | Color Palette Generator | `/color-palette/` |
| 34 | Image to Base64 Converter | `/image-base64/` |

### Group 8 — Developer Tools (dev-domain.com)
| # | Tool | Route |
|---|---|---|
| 35 | JSON Formatter & Validator | `/json-formatter/` |
| 36 | YAML ↔ JSON Converter | `/yaml-json/` |
| 37 | HTML/CSS/JS Formatter & Minifier | `/html-formatter/` |
| 38 | CSS to Tailwind Lookup | `/css-tailwind/` |
| 39 | Regex Tester | `/regex/` |
| 40 | Base64 Encoder/Decoder | `/base64/` |
| 41 | Hash Generator (MD5/SHA) | `/hash/` |
| 42 | URL Encoder/Decoder + Parser | `/url-tools/` |
| 43 | Diff Checker | `/diff/` |
| 44 | Cron Expression Explainer | `/cron/` |
| 45 | Unix Timestamp Converter | `/unix-timestamp/` |

### Group 9 — Text Tools (text-domain.com)
| # | Tool | Route |
|---|---|---|
| 46 | Text Case Converter | `/text-case/` |
| 47 | Lorem Ipsum Generator | `/lorem-ipsum/` |
| 48 | Markdown to HTML Converter | `/markdown-html/` |
| 49 | Text Repeater | `/text-repeater/` |

### Group 10 — Math & Science (math-domain.com)
| # | Tool | Route |
|---|---|---|
| 50 | Scientific Calculator | `/scientific-calc/` |
| 51 | Matrix Calculator | `/matrix/` |
| 52 | Statistics Calculator | `/statistics/` |

### Group 11 — SEO & Webmaster (seo-domain.com)
| # | Tool | Route |
|---|---|---|
| 53 | Meta Tag Generator | `/meta-tag/` |
| 54 | Robots.txt Generator | `/robots-txt/` |
| 55 | Sitemap XML Generator | `/sitemap-gen/` |
| 56 | Open Graph Preview Tool | `/og-preview/` |

### Group 12 — Network & Misc (various)
| # | Tool | Route |
|---|---|---|
| 57 | IP Address Lookup | `seo-domain.com/ip-lookup/` |
| 58 | QR Code Generator | `tools.yourdomain.com/qr/` or standalone |
| 59 | Stopwatch & Timer Suite | `tools.yourdomain.com/timer/` |

### Group 13 — GitHub Pages Overflow (username.github.io)
| # | Tool | Route |
|---|---|---|
| 60 | Color Picker + HEX/RGB | `/colorpicker/` |

### Backend — Cloudflare Workers
| # | Component | URL |
|---|---|---|
| 61 | Creators API OAuth Proxy | `creators-proxy.yourname.workers.dev` |

---

## 8. DATA FLOW DIAGRAMS

### 8.1 Pure Static Tool (Majority — ~50 tools)
```
User Browser
    │
    ├─ Loads HTML + CSS + JS from Cloudflare Pages CDN
    ├─ User inputs data
    ├─ JS processes entirely in browser (Canvas, WebCrypto, DOM APIs)
    ├─ Result shown in page
    ├─ AdSense loads async in designated slots
    └─ Internal links point to other network tools
```

### 8.2 Amazon Affiliate Tool (Price Checker, Deals, Specs Finder)
```
User Browser
    │
    ├─ Loads static page from Cloudflare Pages
    ├─ JS calls Cloudflare Worker:
    │     POST https://creators-proxy.yourname.workers.dev/search
    │     body: { keywords: "redmi note 13", itemCount: 4 }
    │
    ├─ Cloudflare Worker:
    │     ├─ Checks KV for cached OAuth token
    │     ├─ If expired → POST https://api.amazon.com/auth/o2/token
    │     ├─ Calls Creators API endpoint
    │     ├─ Simplifies response → returns product JSON
    │     └─ Rate limits by IP (KV counter)
    │
    ├─ Browser renders product cards via affiliate-widget.js
    ├─ All "Buy" links include affiliate tag: ?tag=yourtag-21
    └─ AdSense loads in remaining slots
```

### 8.3 Currency/IP/External API Tools
```
User Browser
    │
    ├─ Loads static page
    ├─ JS calls free public API directly (CORS-enabled):
    │     • exchangerate-api.com (currency rates)
    │     • ipapi.co (IP geolocation)
    │     • api.ipify.org (user IP)
    │     • dns.google (domain resolution)
    │
    ├─ Response cached in sessionStorage (avoid repeat calls)
    └─ Results rendered in DOM
```

---

## 9. SECURITY CONSIDERATIONS

| Concern | Mitigation |
|---|---|
| Amazon credentials exposure | Cloudflare Worker holds secrets; browser never sees them |
| XSS in user input tools | All tools use `textContent` or sanitized `innerHTML`; no `eval()` |
| File upload privacy | All file processing is 100% client-side; no files are ever uploaded |
| Rate limiting | Worker uses KV-based rate limiting (10 req/min/IP) |
| CORS on Worker | Whitelist only `*.yourdomain.com` and `localhost` |
| AdSense policy | No auto-clicking, no overlapping ad areas, proper ad labeling |
| Dependencies | All CDN libraries pinned to specific versions |

---

## 10. PERFORMANCE TARGETS

| Metric | Target |
|---|---|
| Lighthouse Performance | 90+ |
| Lighthouse SEO | 100 |
| First Contentful Paint | < 1.5s |
| Time to Interactive | < 2.5s |
| Total page size (without ads) | < 200KB |
| CDN library lazy loading | Load only when tool section is activated |

---

## 11. SEO ARCHITECTURE

Each page includes:
- **Canonical URL** (`<link rel="canonical">`)
- **Open Graph tags** (og:title, og:description, og:image, og:url)
- **Twitter Card tags** (summary_large_image)
- **Schema.org JSON-LD**: `WebApplication` for tools, `Product` for specs, `BreadcrumbList` for nav, `FAQPage` for FAQ sections
- **Sitemap.xml** per domain/subdomain
- **robots.txt** per domain/subdomain
- **Breadcrumb navigation** (visible + JSON-LD)
- **FAQ section** (5+ questions per tool page → triggers rich results)
- **Internal linking** via `network-links.json` (Related Tools + footer)

### Sitemap Submission Strategy
Each domain/subdomain → separate Google Search Console property → separate sitemap submission.

---

## 12. MONOREPO VS MULTI-REPO STRATEGY

**Recommended: Monorepo with per-site deploy targets**

```
utility_tools/                          ← Single git repo
├── _shared/                            ← Shared components
├── sites/
│   ├── calc-site/                      ← Deploys to calc.yourdomain.com
│   ├── tools-site/                     ← Deploys to tools.yourdomain.com
│   ├── compare-site/
│   ├── specs-site/
│   ├── deals-site/
│   ├── price-site/
│   ├── pdf-site/                       ← Deploys to pdf-domain.com
│   ├── img-site/                       ← Deploys to img-domain.com
│   ├── dev-site/                       ← Deploys to dev-domain.com
│   ├── text-site/                      ← Deploys to text-domain.com
│   ├── math-site/                      ← Deploys to math-domain.com
│   ├── seo-site/                       ← Deploys to seo-domain.com
│   └── github-tools/                   ← Deploys to username.github.io
├── workers/
│   └── cf-creators-proxy/              ← Deploys to Cloudflare Workers
├── scripts/
│   ├── build.sh                        ← Copies _shared/ into each site, generates sitemaps
│   ├── deploy.sh                       ← Deploys all or specific sites
│   └── update-deals.js                 ← Refreshes deal prices via Creators API
├── .github/
│   └── workflows/
│       ├── deploy-calc.yml
│       ├── deploy-pdf.yml
│       └── ...                         ← One workflow per site (path-filtered)
├── .env.example
├── README.md
├── BUILD_PLAN.md
└── ARCHITECTURE.md
```

**Why monorepo?**
- Single source of truth for `_shared/` components
- Atomic cross-site changes (update template → propagates everywhere)
- Easier local development
- One CI/CD config repo
- Each site deployed independently via path-filtered GitHub Actions

---

## 13. BUILD & DEPLOY PIPELINE

```
┌───────────────┐     ┌──────────────────┐     ┌─────────────────────┐
│  Developer     │     │  GitHub Actions   │     │  Hosting Targets    │
│                │     │                   │     │                     │
│  Edit code     │────►│  On push to main: │────►│  Cloudflare Pages   │
│  git push      │     │  1. Detect changed│     │  (14 site projects) │
│                │     │     site folders   │     │                     │
│                │     │  2. Run build.sh   │     │  GitHub Pages       │
│                │     │     (copy _shared) │     │  (1 repo)           │
│                │     │  3. Deploy changed │     │                     │
│                │     │     sites only     │     │  Cloudflare Workers │
│                │     │                   │     │  (1 worker)          │
└───────────────┘     └──────────────────┘     └─────────────────────┘
```

### Build Step (build.sh)
1. For each site in `sites/`:
   - Copy `_shared/` → `sites/{site}/_shared/`
   - Generate `sitemap.xml` from pages found in site directory
   - Validate HTML (optional: use `html-validate` npm package)
2. Output: each `sites/{site}/` is a self-contained deployable directory

### Deploy Step
- **Cloudflare Pages**: `wrangler pages deploy sites/{site} --project-name {project}`
- **GitHub Pages**: Push `sites/github-tools/` to `username.github.io` repo
- **Cloudflare Worker**: `cd workers/cf-creators-proxy && wrangler deploy`

---

## 14. LOCAL DEVELOPMENT SETUP

```bash
# No build tools needed for basic development
# Just open any HTML file in a browser

# For live reload during development:
npx serve sites/pdf-site    # Serves at localhost:3000

# For testing Cloudflare Worker locally:
cd workers/cf-creators-proxy
wrangler dev                 # Serves at localhost:8787
```

---

## 15. SCALABILITY NOTES

- **Adding a new tool**: Create `sites/{site}/{tool-name}/index.html`, add to sitemap, add to `network-links.json`
- **Adding a new domain**: Create `sites/{new-site}/`, add `network-links.json` override, create Cloudflare Pages project, add DNS CNAME
- **Changing backlinks**: Edit `network-links.json` per site — no code change
- **Changing ad config**: Edit `network-links.json` ad slots or `ads.js` — propagates via `_shared/`
- **Adding a new external API**: Add a new Cloudflare Worker if auth is needed, or call directly from browser if CORS-enabled
