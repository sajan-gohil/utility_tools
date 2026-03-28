# Build Plan — Utility Tools Network

> Step-by-step development plan for ~60 tools across 14 sites.
> Organized into **large build phases**, grouped by similar backends / shared code.
> Each phase produces deployable sites. Phases can overlap if multiple developers are working.

---

## PHASE 0 — Foundation & Infrastructure (Week 1)

> **Goal:** Set up repo, shared components, build scripts, CI/CD, and hosting.
> **No tools are built yet — this is the skeleton.**
> **Creators API needs a websote forst, so all credentials will be a placeholder for now**

### 0.1 Repository Setup
- [ ] Initialize monorepo structure:
  ```
  utility_tools/
  ├── _shared/
  ├── sites/
  ├── workers/
  ├── scripts/
  ├── .github/workflows/
  ├── .env.example
  ├── README.md
  ├── BUILD_PLAN.md
  └── ARCHITECTURE.md
  ```
- [ ] Create `.gitignore` (ignore `.env`, `node_modules/`, `.wrangler/`)
- [ ] Create all site subdirectories under `sites/`

### 0.2 Shared Components
- [ ] **`_shared/_template.html`** — Master HTML template with:
  - Google Fonts (DM Sans, Sora)
  - CSS variables color scheme (navy header/footer, white content, amber accents)
  - Header with logo + nav links
  - Hero section with breadcrumb
  - Two-column layout (70% tool + 30% sidebar)
  - Ad slot placeholders (top banner, after tool, sidebar, before footer)
  - Related Tools sidebar placeholder
  - Footer (3-column: About, Categories, Network links)
  - Schema.org JSON-LD placeholder
  - Open Graph + Twitter Card meta tags
  - Responsive breakpoints (768px, 480px)
  - Print styles
- [ ] **`_shared/styles/main.css`** — Shared stylesheet extracted from template
- [ ] **`_shared/js/seo-utils.js`** — Breadcrumbs, JSON-LD injection, canonical URL, FAQ schema, sitemap generation
- [ ] **`_shared/js/affiliate-widget.js`** — Reusable Amazon product card renderer (star ratings, discount %, responsive cards)
- [ ] **`_shared/js/ads.js`** — AdSense integration module:
  - Reads ad config from `network-links.json`
  - Lazy-loads ad slots via IntersectionObserver
  - Handles responsive ad sizes
  - Ad-blocker detection (gentle notice)
- [ ] **`_shared/js/analytics.js`** — GA4 wrapper + `trackEvent(category, action, label)` function
- [ ] **`_shared/network-links.json`** — Default cross-link config (all tool URLs, backlink targets, ad slot IDs)
- [ ] **`_shared/assets/`** — Placeholder logo SVG, favicons

### 0.3 Per-Site Config Scaffolding
- [ ] Create `network-links.json` override for each site with:
  - `self_domain` — the domain this site is deployed to
  - `backlinks.primary` — primary backlink targets (customizable per domain)
  - `backlinks.related` — related tool domains
  - `affiliate.amazon_tag` — Amazon Associate tag
  - `ads.adsense_client` — AdSense publisher ID
  - `ads.slots` — per-site ad slot IDs (different or same per domain)
- [ ] Create `index.html` hub page for each site (lists all tools on that domain)

### 0.4 Build Scripts
- [ ] **`scripts/build.sh`**:
  - Copies `_shared/` into each `sites/{site}/_shared/`
  - Generates `sitemap.xml` for each site (scans for `index.html` files)
  - Generates `robots.txt` for each site
  - Optional: HTML validation pass
- [ ] **`scripts/deploy.sh`**:
  - Accepts site name as argument (or "all")
  - Runs `build.sh` for target site
  - Deploys via `wrangler pages deploy`

### 0.5 CI/CD (GitHub Actions)
- [ ] Create path-filtered workflow per site:
  ```yaml
  on:
    push:
      paths: ['sites/pdf-site/**', '_shared/**']
  ```
  Each workflow: checkout → run `build.sh {site}` → deploy to Cloudflare Pages
- [ ] Create separate workflow for Cloudflare Worker deployment (triggered by `workers/` changes)
- [ ] Store secrets in GitHub: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`

### 0.6 Hosting & DNS Setup
- [ ] Create Cloudflare Pages projects for all 14 sites (can be empty initially)
- [ ] Set up DNS CNAME records for all subdomains of `yourdomain.com`
- [ ] Set up DNS for standalone domains (pdf-domain.com, img-domain.com, etc.)
- [ ] Create GitHub Pages repo for `username.github.io`
- [ ] Verify SSL certificates are active for all domains/subdomains (Cloudflare auto-SSL)

### 0.7 Cloudflare Worker — Amazon Creators API Proxy
- [ ] Create `workers/cf-creators-proxy/wrangler.toml`
- [ ] Implement `workers/cf-creators-proxy/src/index.js`:
  - OAuth 2.0 client-credentials flow (token fetch + KV caching)
  - `POST /search` → SearchItems proxy
  - `POST /lookup` → GetItems proxy
  - CORS headers (whitelist `*.yourdomain.com` + `localhost`)
  - KV-based rate limiting (10 req/min/IP)
  - Token expiry handling with auto-refresh
  - Error handling (401 retry, forward other errors)
  - Response simplification (return clean product JSON with affiliate URLs)
- [ ] Create KV namespace: `TOKEN_CACHE`
- [ ] Set secrets: `CREATORS_CREDENTIAL_ID`, `CREATORS_CREDENTIAL_SECRET`
- [ ] Deploy and test with real ASINs
- [ ] Optionally add custom domain trigger

**Deliverable:** Fully functional infrastructure. Any tool page created will auto-deploy, have ads, analytics, cross-links, and SEO schema.

---

## PHASE 1 — Shopping & Finance Calculators (Week 2)

> **Backend:** None (pure math in JS)
> **Deploy to:** `calc.yourdomain.com`, `tools.yourdomain.com`
> **Shared code:** `_template.html`, `affiliate-widget.js`, `ads.js`
> **Why first:** Directly tied to shopping niche, highest affiliate conversion potential

### 1.1 EMI Calculator (`calc-site/emi/index.html`)
- [ ] Loan amount slider (₹5,000–₹50,00,000)
- [ ] Interest rate slider (0–30%, step 0.1)
- [ ] Tenure toggle (months 1–120 / years 1–10)
- [ ] Live calculation: Monthly EMI, Total Payable, Total Interest
- [ ] Canvas pie chart (principal vs interest)
- [ ] Amortization table (first 12 rows, expandable)
- [ ] SEO content: What is EMI, How to use, EMI for Popular Electronics table
- [ ] Amazon affiliate section: "Best Smartphones on EMI" (3 card placeholders)
- [ ] AdSense slots, Related Tools sidebar, breadcrumb, JSON-LD

### 1.2 GST Calculator (`calc-site/gst/index.html`)
- [ ] Mode toggle: Add GST / Remove GST
- [ ] Amount input + GST rate radio buttons (5%, 12%, 18%, 28%, Custom)
- [ ] Output: GST Amount, Final Amount, CGST/SGST breakdown table
- [ ] Quick reference: common GST rates for electronics
- [ ] Amazon affiliate section: "Buy GST-Inclusive Electronics"
- [ ] AdSense, Related Tools, SEO content

### 1.3 Budget Planner for Gadgets (`calc-site/budget/index.html`)
- [ ] "Can I afford X?" calculator
- [ ] Inputs: monthly income, expenses, savings goal, product price
- [ ] Output: affordability verdict, months to save, EMI option estimate
- [ ] Links to EMI calculator and deals page
- [ ] AdSense, Related Tools

### 1.4 Discount Calculator (`tools-site/discount/index.html`)
- [ ] Three modes (tabs): Discount Amount, Discount %, Bulk Discount
- [ ] Live calculation on input
- [ ] SEO: "Popular Sale Events in India" (Amazon Great Indian Festival, etc.)
- [ ] "Trending Deals" affiliate card placeholders
- [ ] AdSense, Related Tools

### 1.5 Percentage Calculator (`tools-site/percent/index.html`)
- [ ] Modes: X% of Y, Y is X% of what, % change between two values
- [ ] Live calculation
- [ ] AdSense, Related Tools

### 1.6 Age Calculator (`tools-site/age/index.html`)
- [ ] Date of birth input → calculate age in years/months/days
- [ ] Next birthday countdown
- [ ] "Born on a [weekday]" display
- [ ] AdSense, Related Tools

**Deliverable:** `calc-site` (3 tools) + `tools-site` partial (3 tools). 6 live pages with full ad + affiliate integration.

---

## PHASE 2 — General Utility Tools (Week 2–3)

> **Backend:** None (pure JS) + one free external API (currency rates)
> **Deploy to:** `tools.yourdomain.com`
> **Why next:** Broad traffic potential, very fast to build

### 2.1 Currency Converter (`tools-site/currency/index.html`)
- [ ] Free API: exchangerate-api.com (no key needed)
- [ ] Default pairs: INR↔USD, INR↔EUR, INR↔GBP, INR↔AED, INR↔SGD
- [ ] Amount + from/to dropdowns → result
- [ ] Quick conversion table (1, 5, 10, 50, 100, 500, 1000)
- [ ] Cache response in sessionStorage
- [ ] SEO: "Why Currency Rates Matter for Online Shopping"
- [ ] AdSense, Related Tools

### 2.2 Unit Converter (`tools-site/unit/index.html`)
- [ ] Category tabs: Length, Weight, Temperature, Area, Speed, Storage
- [ ] Two dropdowns (from/to) + number input → instant result
- [ ] Conversion table (1, 5, 10, 25, 50, 100 of input unit)
- [ ] Sidebar link to specs.yourdomain.com
- [ ] AdSense, Related Tools

### 2.3 Word/Character Counter (`tools-site/wordcount/index.html`)
- [ ] Large textarea with live stats
- [ ] Characters (with/without spaces), Words, Sentences, Paragraphs, Lines
- [ ] Reading time, Speaking time
- [ ] Most frequent words (top 10)
- [ ] Keyword density input
- [ ] Toolbar: Clear, Copy, UPPERCASE, lowercase, Title Case, Sentence case
- [ ] Subtle footer link to main deals site (no ads on this one)

### 2.4 Password Generator (`tools-site/password/index.html`)
- [ ] Length slider (8–64)
- [ ] Checkboxes: Uppercase, Lowercase, Numbers, Symbols, Exclude ambiguous
- [ ] Generate 1–10 passwords
- [ ] Copy button per password (Clipboard API)
- [ ] Strength meter (color bar + label) + entropy bits display
- [ ] "Secure your online shopping accounts" section with deals link
- [ ] AdSense, Related Tools

### 2.5 QR Code Generator (`tools-site/qr/index.html`)
- [ ] CDN: QRCode.js + jsQR
- [ ] Content tabs: URL, Text, Email, Phone, SMS, WiFi, vCard, WhatsApp, UPI Payment
- [ ] Per-type form fields
- [ ] QR options: size, error correction, colors, logo overlay
- [ ] Live preview + download (PNG & SVG)
- [ ] QR Scanner tab (camera via getUserMedia + jsQR)
- [ ] AdSense, Related Tools

### 2.6 Stopwatch & Timer Suite (`tools-site/timer/index.html`)
- [ ] Tab 1 — Stopwatch: HH:MM:SS.ms, Start/Stop/Reset/Lap, lap list table
- [ ] Tab 2 — Countdown Timer: presets, progress ring (SVG), sound alert (AudioContext)
- [ ] Tab 3 — World Clock: IST, UTC, EST, PST, GMT, etc. + custom timezone add
- [ ] Dark theme styling, large monospace font
- [ ] AdSense, Related Tools

**Deliverable:** `tools-site` complete (10 tools total). All general utility tools live.

---

## PHASE 3 — Product & Affiliate Pages (Week 3–4)

> **Backend:** Cloudflare Worker (Creators API) for live pricing
> **Deploy to:** `compare.yourdomain.com`, `specs.yourdomain.com`, `deals.yourdomain.com`, `price.yourdomain.com`
> **Why now:** Directly monetized via affiliate. Worker is already deployed from Phase 0.

### 3.1 Phone Specs Finder (`specs-site/`)
- [ ] Create `phones.json` — 20 popular India smartphones (2023–2025) with full spec data + ASIN
- [ ] Build `index.html`: search box + card grid (3 cols desktop, 1 mobile)
- [ ] Spec cards: image placeholder, key specs, price, "View Full Specs", "Buy on Amazon"
- [ ] Inline accordion for full specs
- [ ] URL hash navigation (`#samsung-galaxy-s24`)
- [ ] Compare mode: checkbox select → side-by-side modal
- [ ] Schema.org Product JSON-LD per phone
- [ ] AdSense, Related Tools

### 3.2 Tech Glossary (`specs-site/glossary/index.html`)
- [ ] Static pages: "What is AMOLED", "What is refresh rate", etc.
- [ ] Alphabetical index + search
- [ ] Internal links to spec pages
- [ ] AdSense

### 3.3 Product Comparison Tables (`compare-site/`)
- [ ] Build template: `compare-phones-under-20000.html`
  - 5-phone comparison table (sortable columns)
  - "Winner" badge, Pros/Cons accordion, Verdict
  - Affiliate "Buy Now" buttons per row
- [ ] Duplicate for: phones-under-15000, phones-under-30000, laptops-under-50000, laptops-under-150000, smartwatches-under-10000
- [ ] Create: laptops-students, smart-tv-guide (buying guide format)
- [ ] AdSense, Related Tools, internal links

### 3.4 Best Deals Aggregator (`deals-site/`)
- [ ] Sticky top bar: "Deals updated: [date]" + category filter buttons
- [ ] Categories: All, Phones, Laptops, Audio, TVs, Appliances, Accessories
- [ ] Deal cards grid: image, name, original price (strikethrough), sale price, discount badge, rating, "Buy on Amazon" CTA, countdown timer
- [ ] Data: hardcoded JSON array in `<script>` tag (easy to update)
- [ ] Newsletter section (mailto link)
- [ ] AdSense

### 3.5 Amazon Price Checker (`price-site/`)
- [ ] Static landing pages for popular products
- [ ] JS calls Cloudflare Worker to get live pricing
- [ ] Product cards rendered via `affiliate-widget.js`
- [ ] "Track Price" (stub — just shows current price with manual check)
- [ ] AdSense

### 3.6 Update Script (`scripts/update-deals.js`)
- [ ] Node.js script that reads `deals.json`
- [ ] For each ASIN → POST to Worker `/lookup`
- [ ] Updates price + availability fields
- [ ] Outputs price change summary to console
- [ ] Run manually before deploy to refresh deal prices

**Deliverable:** All shopping/affiliate sites live. Full monetization pipeline operational.

---

## PHASE 4 — PDF Tools (Week 4–5)

> **Backend:** None (pdf-lib + pdf.js in browser)
> **Deploy to:** `pdf-domain.com`
> **Shared code:** `pdf-core.js` (shared across all PDF tools)
> **Why now:** Highest traffic potential in expansion pack (2M+ monthly searches)

### 4.0 PDF Shared Module (`pdf-site/js/pdf-core.js`)
- [ ] Dynamic CDN loader: `loadPdfLib()`, `loadPdfJs()` (returns Promises)
- [ ] File helpers: `readFileAsArrayBuffer(file)`, `downloadBlob(blob, filename)`, `formatFileSize(bytes)`
- [ ] Render helper: `renderPdfPageToCanvas(pdfJsDoc, pageNum, canvas, scale)`
- [ ] Drag-and-drop: `setupDropZone(el, onFilesDropped, acceptedTypes)`

### 4.1 PDF Merger (`pdf-site/merger/index.html`)
- [ ] Multi-file drop zone (PDF only)
- [ ] File list: thumbnail (first page), filename, page count, size, delete, drag reorder
- [ ] "Merge PDFs" button (disabled until 2+ files)
- [ ] Progress bar during merge
- [ ] Logic: pdf-lib create new doc → copyPages from each source → save
- [ ] Total page count display
- [ ] Privacy notice: "Files never leave your device"
- [ ] SEO content, AdSense, Related Tools

### 4.2 PDF Splitter (`pdf-site/splitter/index.html`)
- [ ] Single PDF upload
- [ ] Split modes (tabs): Extract Range, Split Every N Pages, Extract All Pages, Delete Pages
- [ ] Visual page selector: thumbnail grid (pdf.js) with click-to-select
- [ ] Output: single file direct download OR multi-file zipped via fflate
- [ ] AdSense, Related Tools

### 4.3 PDF Compressor (`pdf-site/compressor/index.html`)
- [ ] PDF upload → show original file size
- [ ] Quality slider (0.9–0.5 image quality)
- [ ] Logic: pdf.js render each page → canvas → JPEG → embed in new pdf-lib doc
- [ ] Stats: Original vs Compressed size, savings %
- [ ] Disclaimer: "Browser-based compression re-renders pages as images"
- [ ] AdSense, Related Tools

### 4.4 PDF to Image (`pdf-site/pdf-to-image/index.html`)
- [ ] PDF upload → format selector (JPG/PNG) + DPI (72/150/300) + page selection
- [ ] pdf.js render → canvas → blob export
- [ ] Single page: direct download. Multiple: zip via fflate
- [ ] Preview: first 4 converted images as thumbnails
- [ ] SEO: PDF to JPG vs PNG comparison
- [ ] AdSense, Related Tools

### 4.5 Image to PDF (`pdf-site/image-to-pdf/index.html`)
- [ ] Multi-image upload (jpg, png, webp, gif)
- [ ] File list: preview, filename, dimensions, reorder handles, delete
- [ ] PDF options: page size (A4/Letter/Auto), orientation, margin, image fit
- [ ] Logic: pdf-lib new doc → embedJpg/embedPng per image → add pages
- [ ] Page layout preview mockup
- [ ] AdSense, Related Tools

### 4.6 PDF Page Rotator (`pdf-site/rotate/index.html`)
- [ ] PDF upload → thumbnail grid of all pages
- [ ] Per-page rotate left/right buttons + rotation badge (0°, 90°, 180°, 270°)
- [ ] Select All + Rotate All buttons
- [ ] Logic: pdf-lib `page.setRotation(degrees(N))`
- [ ] AdSense, Related Tools

### 4.7 PDF Metadata Editor (`pdf-site/metadata/index.html`)
- [ ] PDF upload → display current metadata in editable form
- [ ] Fields: Title, Author, Subject, Keywords, Creator (editable) + Producer, Creation Date (read-only)
- [ ] "Save Metadata" → download modified PDF
- [ ] Display: file size, page count, PDF version, encryption status
- [ ] AdSense, Related Tools

**Deliverable:** `pdf-domain.com` complete with 7 tools. Highest-traffic expansion domain live.

---

## PHASE 5 — Image Tools (Week 5–6)

> **Backend:** None (Canvas API, Cropper.js)
> **Deploy to:** `img-domain.com`
> **Why now:** Second highest traffic potential (1.5M+ monthly searches)

### 5.1 Image Compressor / Resizer (`img-site/compressor/index.html`)
- [ ] Multi-image upload (max 20 files)
- [ ] Per-image or global settings: quality slider, max width/height, output format
- [ ] Canvas API: drawImage at target dimensions → toBlob with quality
- [ ] Results table: Filename, Original, Compressed, Saved, Preview, Download
- [ ] "Download All" → fflate zip
- [ ] Aggregate stats display
- [ ] Privacy banner, AdSense, Related Tools

### 5.2 Image Format Converter (`img-site/converter/index.html`)
- [ ] Multi-image upload (jpg, png, webp, bmp, gif, svg, ico)
- [ ] Global output format: JPG, PNG, WebP, BMP
- [ ] Quality slider (JPG/WebP only)
- [ ] Canvas drawImage → toBlob → download per image or zip all
- [ ] AdSense, Related Tools

### 5.3 Image Cropper (`img-site/cropper/index.html`)
- [ ] CDN: Cropper.js
- [ ] Single image upload → Cropper.js initialization
- [ ] Aspect ratio presets: Free, 1:1, 4:3, 16:9, 9:16, 3:2, 2:3 + custom
- [ ] Controls: rotate, flip, zoom
- [ ] getCroppedCanvas() → toBlob() → download
- [ ] AdSense, Related Tools

### 5.4 Background Remover (`img-site/bg-remover/index.html`)
- [ ] Primary: flood-fill algorithm (click to select bg color, tolerance slider)
- [ ] "Add to selection" / "Remove from selection" brush tools
- [ ] Result with transparent checkered background → download as PNG
- [ ] Optional AI toggle: remove.bg API (user provides own API key, stored in localStorage)
- [ ] Before/after slider comparison
- [ ] AdSense, Related Tools

### 5.5 Color Palette Generator (`img-site/color-palette/index.html`)
- [ ] Mode 1: Extract from Image (k-means clustering, k=2-10)
- [ ] Mode 2: Generate Palette (color wheel + harmony types)
- [ ] Swatches with HEX, RGB, HSL values + Copy buttons
- [ ] Export: CSS variables, JSON
- [ ] Lock individual colors when regenerating
- [ ] WCAG contrast checker (drag two colors → AA/AAA pass/fail)
- [ ] AdSense, Related Tools

### 5.6 Image to Base64 (`img-site/image-base64/index.html`)
- [ ] Mode 1: Image → Base64 (upload → textarea with copy)
- [ ] CSS data URI + HTML img src format display
- [ ] Mode 2: Base64 → Image (paste → preview → download)
- [ ] File size comparison
- [ ] AdSense, Related Tools

**Deliverable:** `img-domain.com` complete with 6 tools.

---

## PHASE 6 — Developer Tools (Week 6–8)

> **Backend:** None (all client-side)
> **Deploy to:** `dev-domain.com` + `username.github.io` (overflow)
> **CDN libs:** js-yaml, js-beautify, diff.js
> **Why now:** 11 tools, highest count. Good AdSense CPM from dev audience.

### 6.1 JSON Formatter & Validator (`dev-site/json-formatter/index.html`)
- [ ] Two-panel layout: input textarea + output (syntax highlighted, hand-rolled CSS)
- [ ] Toolbar: Clear, Paste, Load from URL (via allorigins.win CORS proxy)
- [ ] Live validation (debounced 300ms), error display with line number
- [ ] Format (2-space indent) + Minify buttons
- [ ] Tree view toggle (collapsible, recursive DOM)
- [ ] JSON path finder (click value → show path)
- [ ] Size stats: key count, depth, raw/minified size
- [ ] Keyboard shortcuts: Ctrl+Enter format, Ctrl+M minify, Ctrl+K copy
- [ ] AdSense, Related Tools

### 6.2 YAML ↔ JSON Converter (`dev-site/yaml-json/index.html`)
- [ ] CDN: js-yaml
- [ ] Side-by-side: YAML editor ↔ JSON output
- [ ] Direction toggle (swap for JSON→YAML)
- [ ] Auto-convert toggle (debounced), error messages
- [ ] Copy + Download buttons for both panels
- [ ] AdSense, Related Tools

### 6.3 HTML/CSS/JS Formatter & Minifier (`dev-site/html-formatter/index.html`)
- [ ] CDN: js-beautify (beautify-html, beautify-css, beautify)
- [ ] Tabs: HTML, CSS, JavaScript
- [ ] Options: indent size (2/4/Tab), max line length
- [ ] Format + Minify buttons per tab
- [ ] Stats: original/formatted/minified size
- [ ] Copy + Download buttons
- [ ] AdSense, Related Tools

### 6.4 CSS to Tailwind Lookup (`dev-site/css-tailwind/index.html`)
- [ ] Search box: type CSS property/value → matching Tailwind class
- [ ] Filterable table of ~300 Tailwind classes organized by category
- [ ] px to rem quick reference table
- [ ] Tailwind config reference: breakpoints, colors, spacing scale
- [ ] "What's new in Tailwind v4" summary
- [ ] AdSense, Related Tools

### 6.5 Regex Tester (`dev-site/regex/index.html`)
- [ ] Pattern input + flag checkboxes (g, i, m, s, u)
- [ ] Quick insert buttons: \d, \w, \s, ^, $, .*, .+, \b
- [ ] Test string textarea with inline match highlighting (contenteditable div)
- [ ] Results table: Match #, Index, Length, Match, Groups
- [ ] Replace mode: replacement input + preview
- [ ] Regex explanation (static token lookup)
- [ ] Common patterns library (Email, URL, IP, Indian phone, Aadhaar, PAN, etc.)
- [ ] AdSense, Related Tools

### 6.6 Base64 Encoder/Decoder (`dev-site/base64/index.html`)
- [ ] Tab 1 — Text: encode/decode textareas, URL-safe option, auto-detect mode
- [ ] Tab 2 — File: upload → base64 string + data URI, decode → download
- [ ] Tab 3 — Image: quick image encode/decode (links to full img-domain tool)
- [ ] AdSense, Related Tools

### 6.7 Hash Generator (`dev-site/hash/index.html`)
- [ ] Tab 1 — Text Hash: input → simultaneous MD5, SHA-1, SHA-256, SHA-384, SHA-512
- [ ] MD5 implemented in pure JS (~50 lines), rest via SubtleCrypto
- [ ] "Compare Hash" input (paste expected → match/no-match)
- [ ] Tab 2 — File Hash: upload → chunk processing with progress bar
- [ ] Tab 3 — HMAC: text + secret key → HMAC-SHA256/SHA512
- [ ] AdSense, Related Tools

### 6.8 URL Encoder/Decoder + Parser (`dev-site/url-tools/index.html`)
- [ ] Tab 1 — Encode/Decode: encodeURIComponent / decodeURIComponent, diff highlight
- [ ] Tab 2 — URL Parser: paste URL → visual component breakdown (protocol, host, path, query, fragment)
- [ ] Query string as editable key-value table + "Rebuild URL" button
- [ ] Tab 3 — URL Builder: form + dynamic query params + UTM builder shortcut
- [ ] AdSense, Related Tools

### 6.9 Diff Checker (`dev-site/diff/index.html`)
- [ ] CDN: diff.js
- [ ] Two textareas: "Original Text" / "Modified Text"
- [ ] Diff mode: Word, Character, Line
- [ ] Side-by-side view (red deletions, green additions, line numbers)
- [ ] Unified view (git diff style)
- [ ] Stats bar: lines added/removed/unchanged, similarity %
- [ ] Swap, Clear, Copy diff buttons + sample text button
- [ ] AdSense, Related Tools

### 6.10 Cron Expression Explainer (`dev-site/cron/index.html`)
- [ ] Input: cron expression (5-field and 6-field support)
- [ ] Real-time plain English explanation
- [ ] Next 10 run times table (calculated in JS)
- [ ] Visual builder: 5 dropdowns/inputs (one per field)
- [ ] Preset buttons: "Every minute", "Daily at midnight", "Weekday 9 AM", etc.
- [ ] Platform-specific syntax notes (crontab, AWS, GitHub Actions, K8s)
- [ ] AdSense, Related Tools

### 6.11 Unix Timestamp Converter (`dev-site/unix-timestamp/index.html`)
- [ ] Live display: current Unix timestamp (seconds + ms) updating every second
- [ ] Timestamp → Date: input + multi-timezone output, relative time
- [ ] Date → Timestamp: date/time inputs + timezone selector
- [ ] Timestamp Calculator: add/subtract duration from timestamp
- [ ] AdSense, Related Tools

### 6.12 GitHub Pages Overflow Tools
- [ ] `github-tools/colorpicker/index.html` — Color picker + HEX/RGB/HSL converter
  - Color wheel, sliders, palette presets, copy formats
- [ ] (Previously planned: base64, jsonformat, regex → now hosted on dev-domain.com instead, with github.io redirecting or being a mirror)

**Deliverable:** `dev-domain.com` complete (11 tools) + `username.github.io` (1 tool + redirects).

---

## PHASE 7 — Text Tools (Week 8–9)

> **Backend:** None (pure JS string manipulation + marked.js CDN)
> **Deploy to:** `text-domain.com`
> **Fastest phase — all tools are simple text processing**

### 7.1 Text Case Converter (`text-site/text-case/index.html`)
- [ ] Large textarea input
- [ ] Conversion buttons: UPPERCASE, lowercase, Title Case, Sentence case, camelCase, PascalCase, snake_case, kebab-case, CONSTANT_CASE, dot.case, Train-Case, Alternating CaSe, Reverse, Mirror, ROT13
- [ ] Example preview per button
- [ ] Output textarea + copy
- [ ] History (last 5, sessionStorage)
- [ ] Word/char stats
- [ ] AdSense, Related Tools

### 7.2 Lorem Ipsum Generator (`text-site/lorem-ipsum/index.html`)
- [ ] Type selector: Words, Sentences, Paragraphs
- [ ] Count input (1–100)
- [ ] Options: "Start with Lorem ipsum...", Include HTML `<p>` tags
- [ ] Output + Copy + Regenerate
- [ ] Extra tabs: Standard, Variations (Cicero Latin), Custom Lorem, HTML Lorem
- [ ] AdSense, Related Tools

### 7.3 Markdown to HTML Converter (`text-site/markdown-html/index.html`)
- [ ] CDN: marked.js
- [ ] Three-panel: Markdown editor (with toolbar) | Live preview | HTML source (highlighted)
- [ ] Toolbar buttons: Bold, Italic, Heading, Link, Image, Code, Table, List
- [ ] GFM support, dark/light preview theme toggle
- [ ] Copy HTML + Download .html buttons
- [ ] Word count for input
- [ ] AdSense, Related Tools

### 7.4 Text Repeater (`text-site/text-repeater/index.html`)
- [ ] Input + repeat count (1–10000)
- [ ] Separator: None, Newline, Comma, Space, Custom
- [ ] Prefix/suffix per repetition, numbered repetition toggle
- [ ] Output + Copy + Download as .txt
- [ ] Extras: numbered list generator, pattern repeater (ABAB, AABB)
- [ ] AdSense, Related Tools

**Deliverable:** `text-domain.com` complete (4 tools).

---

## PHASE 8 — Math & Science Tools (Week 9–10)

> **Backend:** None (pure JS math — shunting-yard parser, matrix operations, statistics)
> **Deploy to:** `math-domain.com`
> **Most complex JS logic in the project (calculator engine, matrix operations)**

### 8.1 Scientific Calculator (`math-site/scientific-calc/index.html`)
- [ ] Calculator UI (Casio fx layout): display + buttons
- [ ] Basic ops: 0-9, +, -, ×, ÷, =, C, CE, ±, %
- [ ] Scientific: sin, cos, tan, asin, acos, atan (DEG/RAD toggle)
- [ ] Powers: x², x³, xⁿ, √, ∛, ⁿ√
- [ ] Logarithms: log, ln, log₂
- [ ] Constants: π, e, φ
- [ ] Memory: M+, M-, MR, MC
- [ ] Factorial, nCr, nPr, Modulo, Parentheses
- [ ] Expression evaluation via **shunting-yard algorithm** (NOT eval())
- [ ] History (last 20 calculations, click to restore)
- [ ] Keyboard support for all number keys + operators
- [ ] Programmer mode (toggle): DEC/HEX/OCT/BIN display + bitwise ops (AND, OR, XOR, NOT, <<, >>)
- [ ] AdSense, Related Tools

### 8.2 Matrix Calculator (`math-site/matrix/index.html`)
- [ ] Matrix A + Matrix B: grid inputs (1-6 rows × 1-6 cols)
- [ ] Operations on A: Determinant, Inverse, Transpose, Rank, Row Echelon, Eigenvalues (2x2/3x3), Trace
- [ ] Operations on A+B: Add, Subtract, Multiply, Scalar multiply
- [ ] Step-by-step working (collapsible) for determinant + inverse
- [ ] Gaussian elimination, cofactor expansion, LU decomposition (vanilla JS)
- [ ] Dimension compatibility validation
- [ ] AdSense, Related Tools

### 8.3 Statistics Calculator (`math-site/statistics/index.html`)
- [ ] Tab 1 — Descriptive: paste data → Count, Sum, Min, Max, Range, Mean, Median, Mode, Geometric/Harmonic Mean, Variance (pop/sample), Std Dev, CV, Skewness, Kurtosis, Quartiles, IQR, Outliers
- [ ] Canvas histogram of distribution
- [ ] Tab 2 — Probability: Normal, Binomial, Poisson distributions with formulas
- [ ] Tab 3 — Linear Regression: X,Y pairs → slope, intercept, R², equation, scatter plot with line (canvas)
- [ ] AdSense, Related Tools

**Deliverable:** `math-domain.com` complete (3 tools).

---

## PHASE 9 — SEO & Webmaster Tools (Week 10–11)

> **Backend:** None (DOM manipulation + one CORS proxy call for OG preview)
> **Deploy to:** `seo-domain.com`
> **Targets marketers, bloggers — different audience than dev tools**

### 9.1 Meta Tag Generator (`seo-site/meta-tag/index.html`)
- [ ] Form: Page Title (char counter, warn at 60), Meta Description (warn at 150), Keywords, Author, Robots, Canonical URL, Language
- [ ] Open Graph fields: og:title, og:description, og:image, og:type, og:url
- [ ] Twitter Card fields: card type, site handle, creator handle
- [ ] Schema type selector: WebPage, Article, Product, LocalBusiness
- [ ] Output: generated `<meta>` + `<link>` code block + Copy All
- [ ] Live SERP snippet preview (Google mockup)
- [ ] Facebook/Twitter share preview mockup
- [ ] Validation warnings
- [ ] AdSense, Related Tools

### 9.2 Robots.txt Generator (`seo-site/robots-txt/index.html`)
- [ ] Form: User-agent (text or dropdown: *, Googlebot, Bingbot, GPTBot, etc.)
- [ ] Dynamic Allow/Disallow path lists (add/remove)
- [ ] Crawl delay (optional), Sitemap URL(s) input
- [ ] "Add Another User-Agent Block" button
- [ ] Live output preview + Copy + Download as robots.txt
- [ ] Reference: common disallow paths, AI scraper block list
- [ ] AdSense, Related Tools

### 9.3 Sitemap XML Generator (`seo-site/sitemap-gen/index.html`)
- [ ] Base URL input
- [ ] Dynamic URL table: path, lastmod (date picker), changefreq (dropdown), priority (0.1–1.0)
- [ ] Add Row, Remove Row, drag reorder
- [ ] Bulk import (paste URLs, one per line)
- [ ] Max 50,000 URLs warning
- [ ] Output: XML + Copy + Download as sitemap.xml + Validate
- [ ] Also generates: sitemap index file, HTML sitemap
- [ ] AdSense, Related Tools

### 9.4 Open Graph Preview Tool (`seo-site/og-preview/index.html`)
- [ ] URL input → "Fetch OG Tags" (via allorigins.win CORS proxy)
- [ ] Parse og:, twitter: meta tags from fetched HTML
- [ ] Preview mockups: Facebook, Twitter Summary, Twitter Large Image, WhatsApp, Discord, Google SERP
- [ ] Each preview is a styled div mimicking the platform's actual UI
- [ ] "Edit manually" toggle to test hypothetical changes
- [ ] AdSense, Related Tools

### 9.5 IP Address Lookup (`seo-site/ip-lookup/index.html`)
- [ ] Auto-detect user IP: api.ipify.org
- [ ] IP info: ipapi.co (cache in sessionStorage)
- [ ] Display: IP, City, Region, Country, Postal, Lat/Lon, ISP, ASN, Timezone, Currency, Flag emoji, Map link, VPN detection
- [ ] Lookup other IPs: input field + resolve domain via dns.google
- [ ] AdSense, Related Tools

**Deliverable:** `seo-domain.com` complete (5 tools incl. IP lookup).

---

## PHASE 10 — Polish, Optimization & Launch (Week 11–12)

> **No new tools. Focus on quality, SEO, and go-live readiness.**

### 10.1 Cross-Linking Audit
- [ ] Verify every tool page has "Related Tools" sidebar (3-5 links)
- [ ] Verify every tool page has "You Might Also Like" section (2-3 backlinks)
- [ ] Verify footer network links on all pages
- [ ] Verify breadcrumb navigation on all pages
- [ ] Update all `network-links.json` files with final URLs

### 10.2 Ad Integration Verification
- [ ] Replace all `ca-pub-XXXX` with real AdSense publisher ID
- [ ] Assign actual ad slot IDs to each site's config
- [ ] Verify ad placements don't violate AdSense policies
- [ ] Test responsive ad rendering on mobile/tablet/desktop

### 10.3 Affiliate Link Finalization
- [ ] Replace all `yourtag-21` with actual Amazon Associates tag
- [ ] Replace all `PLACEHOLDER` ASINs with real product ASINs
- [ ] Test Worker `/search` and `/lookup` routes with real ASINs
- [ ] Verify affiliate links open correct Amazon.in product pages

### 10.4 SEO Finalization
- [ ] Generate and upload `sitemap.xml` for every domain/subdomain
- [ ] Create and upload `robots.txt` for every domain/subdomain
- [ ] Set canonical URLs on every page
- [ ] Verify Schema.org JSON-LD on 10 sample pages
- [ ] Add Google Analytics 4 tag to all pages
- [ ] Add each domain/subdomain as property in Google Search Console
- [ ] Submit all sitemaps to Google Search Console

### 10.5 Performance Audit
- [ ] Run Lighthouse on 10 representative pages
- [ ] Target: 90+ Performance, 100 SEO, 90+ Accessibility
- [ ] Optimize images (use WebP, compress)
- [ ] Verify CDN libraries are loading from cache
- [ ] Check that lazy-load ads don't block main content

### 10.6 Testing
- [ ] Test all 58+ tools on: Chrome, Firefox, Safari, Edge
- [ ] Test on mobile devices (Android Chrome, iOS Safari)
- [ ] Test with ad-blocker enabled (verify graceful degradation)
- [ ] Test Cloudflare Worker rate limiting
- [ ] Test Worker error handling (invalid ASINs, expired tokens)
- [ ] Verify CORS on Worker for all domains

### 10.7 Go-Live
- [ ] Final deploy of all sites
- [ ] Verify all DNS records are active and SSL certificates are valid
- [ ] Submit tool pages to free directories (Toolpage.io, Tool.directory, etc.)
- [ ] Create initial social media posts for top 5 tools
- [ ] Set up uptime monitoring (Cloudflare or free service like UptimeRobot)

**Deliverable:** All ~60 tools live, optimized, monetized, and indexed.

---

## SUMMARY TIMELINE

| Phase | Duration | Sites | Tools | Key Dependency |
|---|---|---|---|---|
| 0 — Foundation | Week 1 | Infrastructure | 0 (skeleton) | None |
| 1 — Finance/Shopping Calcs | Week 2 | calc-site, tools-site (partial) | 6 | Phase 0 |
| 2 — General Utilities | Week 2–3 | tools-site (complete) | 4 (+6 = 10) | Phase 0 |
| 3 — Product & Affiliate | Week 3–4 | compare, specs, deals, price | ~10 pages | Phase 0 (Worker) |
| 4 — PDF Tools | Week 4–5 | pdf-site | 7 | Phase 0 |
| 5 — Image Tools | Week 5–6 | img-site | 6 | Phase 0 |
| 6 — Developer Tools | Week 6–8 | dev-site, github-tools | 12 | Phase 0 |
| 7 — Text Tools | Week 8–9 | text-site | 4 | Phase 0 |
| 8 — Math & Science | Week 9–10 | math-site | 3 | Phase 0 |
| 9 — SEO & Webmaster | Week 10–11 | seo-site | 5 | Phase 0 |
| 10 — Polish & Launch | Week 11–12 | All | 0 (QA only) | All phases |

**Total estimated timeline: 10–12 weeks for a solo developer.**
Phases 1–9 can be parallelized with 2–3 developers, reducing to ~6 weeks.

---

## OPTIONAL FUTURE PHASES

### Phase 11 — Content Expansion
- More comparison pages (best earbuds, gaming monitors, etc.)
- Blog-style buying guides on `compare.yourdomain.com/blog/`
- Seasonal deal pages (Diwali, Republic Day, Prime Day)

### Phase 12 — Tool Enhancements
- Add "Save / Share Result" via URL params (e.g., `?amount=10000&rate=12&tenure=12`)
- PWA manifest for offline calculator use
- Multi-language support (Hindi translations for India tools)

### Phase 13 — Analytics-Driven Optimization
- Identify top-performing tools → double down on SEO content
- A/B test ad placements
- Add more affiliate products to high-traffic pages
