# Test Plan — Phase 10: Polish, Optimization & Launch

> Comprehensive test plan for ~60 tools across 14 sites.  
> Covers all Phase 10 checklist items (10.1–10.7) with automated and manual testing strategies.

---

## Automation Summary

| Phase 10 Section | Total Checks | Automatable | Manual Only |
|---|---|---|---|
| 10.1 Cross-Linking Audit | 5 | **4** (80%) | 1 |
| 10.2 Ad Integration | 4 | **2** (50%) | 2 |
| 10.3 Affiliate Links | 4 | **2** (50%) | 2 |
| 10.4 SEO Finalization | 7 | **5** (71%) | 2 |
| 10.5 Performance Audit | 5 | **3** (60%) | 2 |
| 10.6 Testing (Functional) | 6 | **3** (50%) | 3 |
| 10.7 Go-Live | 5 | **2** (40%) | 3 |
| **TOTAL** | **36** | **21 (58%)** | **15 (42%)** |

**Bottom line:** ~60% of Phase 10 can be automated. The remaining 40% requires human judgment (visual QA, policy compliance, third-party service verification).

---

## Tooling Recommendation

| Tool | Purpose | Install |
|---|---|---|
| **Node.js test runner** | Run all automated checks as a single script | Built-in (`node --test`) or `vitest` |
| **cheerio** | Parse HTML files without a browser (meta tags, structure, links) | `npm i -D cheerio` |
| **Playwright** | Headless browser for functional testing (tool interactions, responsive, cross-browser) | `npm i -D @playwright/test` |
| **Lighthouse CI** | Automated performance/SEO/a11y scoring | `npm i -D @lhci/cli` |
| **linkinator** | Dead link detection across all pages | `npx linkinator` |
| **html-validate** | HTML standards validation | `npm i -D html-validate` |

---

## PART 1: AUTOMATED TESTS

### A1. Structural Integrity Tests (Static HTML Parsing)

> **Tool:** Node.js script with `cheerio` + `fs/glob`  
> **Runs on:** All 63 `index.html` files  
> **No server needed — reads files from disk**

#### A1.1 Meta Tag Completeness
For every `index.html` in `sites/`:
- [ ] `<meta charset="UTF-8">` exists
- [ ] `<meta name="viewport">` exists with `width=device-width`
- [ ] `<title>` is non-empty and ≤ 70 characters
- [ ] `<meta name="description">` is non-empty and 50–160 characters
- [ ] `<meta name="keywords">` is non-empty
- [ ] `<meta name="robots" content="index, follow">` exists
- [ ] `<link rel="canonical">` exists with a valid URL (not `example.com`)

#### A1.2 Open Graph & Twitter Card Tags
For every `index.html`:
- [ ] `og:title` present and non-empty
- [ ] `og:description` present and non-empty
- [ ] `og:url` present and matches `<link rel="canonical">`
- [ ] `og:type` is `website`
- [ ] `twitter:card` is `summary_large_image`
- [ ] `twitter:title` present and non-empty
- [ ] `twitter:description` present and non-empty

#### A1.3 Schema.org JSON-LD Validation
For every tool `index.html` (exclude landing pages):
- [ ] At least one `<script type="application/ld+json">` block exists
- [ ] JSON parses without errors
- [ ] Contains `@type` = `WebApplication`
- [ ] Contains non-empty `name`, `description`, `url`
- [ ] `url` matches `<link rel="canonical">`
- [ ] Contains `offers` with `price` = `"0"`

#### A1.4 Page Structure Validation
For every tool `index.html`:
- [ ] `<header class="site-header">` exists
- [ ] `<footer class="site-footer">` exists
- [ ] `<main class="main-layout">` exists
- [ ] `<section class="hero">` with an `<h1>` exists
- [ ] `#breadcrumb-nav` exists with `<ol>` containing ≥ 2 `<li>` items
- [ ] `.tool-area` div exists inside `<main>`

#### A1.5 Ad Slot Presence
For every `index.html`:
- [ ] `#ad-top-banner` or `#ad-top` container exists
- [ ] `#ad-after-tool` container exists
- [ ] `#ad-sidebar` container exists
- [ ] `#ad-before-footer` container exists

#### A1.6 Shared Asset Imports
For every `index.html`:
- [ ] References `/_shared/styles/main.css` or `../_shared/styles/main.css`
- [ ] Imports `seo-utils.js` (via `<script>` or `import`)
- [ ] Imports `ads.js`
- [ ] Imports `analytics.js`
- [ ] Favicon link points to `/_shared/assets/icons/favicon.svg`
- [ ] Google Fonts link (DM Sans, Sora) present

---

### A2. Cross-Linking Audit (Static + Link Validation)

> **Tool:** Node.js script with `cheerio` + `linkinator`

#### A2.1 Related Tools Sidebar
For every tool `index.html`:
- [ ] `#related-tools` container exists
- [ ] Container has data attributes or JS config providing 3–5 link targets

#### A2.2 Footer Network Links
For every `index.html`:
- [ ] `<footer>` contains links to at least 3 other site domains
- [ ] JS references `network-links.json` for footer population

#### A2.3 Breadcrumb Navigation
For every tool `index.html`:
- [ ] Breadcrumb contains link to site home (`../` or `/`)
- [ ] Last breadcrumb item has `aria-current="page"` or equivalent
- [ ] Breadcrumb text matches `<h1>` or page title reasonably

#### A2.4 Network-Links.json Consistency
For every `sites/*/network-links.json`:
- [ ] Valid JSON (parses without error)
- [ ] Contains `self_domain` (non-empty, not `example.com`)
- [ ] Contains `backlinks.related_tools` array with ≥ 3 entries
- [ ] All referenced URLs in `all_tools` correspond to actual `index.html` files

#### A2.5 Dead Link Detection
- [ ] Run `linkinator` on each site's `index.html` hub page
- [ ] All internal links resolve to existing files
- [ ] No broken anchor links (`#id` references)

---

### A3. SEO Validation (Static + Sitemap/Robots Checks)

> **Tool:** Node.js script + XML parser

#### A3.1 Sitemap.xml Validation
For every `sites/*/sitemap.xml`:
- [ ] Valid XML (parses without error)
- [ ] Contains `<urlset>` with proper namespace
- [ ] Every tool subdirectory that has `index.html` has a corresponding `<url>` entry
- [ ] No entries for non-existent pages
- [ ] `<lastmod>` dates are present and in valid ISO format
- [ ] `<priority>` values: 1.0 for homepage, 0.8–0.9 for tools
- [ ] `<changefreq>` is a valid value (weekly, monthly, etc.)

#### A3.2 Robots.txt Validation
For every `sites/*/robots.txt`:
- [ ] Contains `User-agent: *`
- [ ] Contains `Allow: /`
- [ ] Blocks `/_shared/js/` and `/_shared/styles/`
- [ ] Contains `Sitemap:` directive with HTTPS URL
- [ ] Sitemap URL contains the correct domain from `network-links.json`

#### A3.3 Canonical URL Consistency
- [ ] Every page's `<link rel="canonical">` URL appears in its site's `sitemap.xml`
- [ ] No duplicate canonical URLs across pages within the same site
- [ ] Canonical URLs use HTTPS

#### A3.4 Google Analytics Tag
For every `index.html`:
- [ ] `analytics.js` is imported (already checked in A1.6)
- [ ] `network-links.json` has `analytics.ga4_measurement_id` set (not `PLACEHOLDER`)

---

### A4. Performance Audit (Lighthouse CI)

> **Tool:** Lighthouse CI (`@lhci/cli`)  
> **Requires:** Local HTTP server serving each site

#### A4.1 Lighthouse Scores
Run on 10 representative pages (1 from each major site):
- [ ] Performance score ≥ 90
- [ ] SEO score = 100
- [ ] Accessibility score ≥ 90
- [ ] Best Practices score ≥ 90

**Representative pages:**
1. `calc-site/emi/index.html`
2. `dev-site/json-formatter/index.html`
3. `pdf-site/merger/index.html`
4. `img-site/compressor/index.html`
5. `tools-site/qr/index.html`
6. `compare-site/phones-under-20000/index.html`
7. `text-site/markdown-html/index.html`
8. `math-site/scientific-calc/index.html`
9. `seo-site/meta-tag/index.html`
10. `specs-site/index.html`

#### A4.2 Resource Loading
For every `index.html`:
- [ ] No render-blocking resources except critical CSS
- [ ] CDN libraries use versioned URLs (not `latest`)
- [ ] Images have `width` and `height` attributes (or use `aspect-ratio`)
- [ ] No `document.write()` usage

---

### A5. Functional Tests (Headless Browser)

> **Tool:** Playwright  
> **Requires:** Local HTTP server

#### A5.1 Tool Interaction Smoke Tests
One smoke test per tool category — verify core functionality works:

| Tool | Automated Test |
|---|---|
| EMI Calculator | Enter amount=100000, rate=10, tenure=12 → verify EMI output is ≈ ₹8,792 |
| GST Calculator | Enter amount=1000, rate=18% → verify output is ₹1,180 |
| JSON Formatter | Paste `{"a":1}` → click Format → verify output is indented |
| PDF Merger | Upload 2 PDFs → verify Merge button becomes enabled |
| Image Compressor | Upload JPG → verify compressed output appears with size stats |
| Password Generator | Click Generate → verify password appears, length matches slider |
| QR Code Generator | Enter URL → verify QR canvas renders (non-empty) |
| Word Counter | Type text → verify word/char counts update live |
| Currency Converter | Select INR→USD → verify result populates |
| Age Calculator | Enter DOB → verify age displays in years/months/days |
| Discount Calculator | Enter price + % → verify calculated amount |
| Percentage Calculator | Enter values → verify result |
| Unit Converter | Convert 1 km to m → verify 1000 |
| Regex Tester | Enter `\d+` pattern + `abc123` → verify match highlights |
| Base64 Encode/Decode | Encode "hello" → verify `aGVsbG8=` |
| Hash Generator | Hash "hello" → verify known SHA-256 output |
| Diff Checker | Enter two texts → verify diff output shows |
| Cron Explainer | Enter `* * * * *` → verify "every minute" explanation |
| Unix Timestamp | Verify live timestamp is updating |
| URL Encoder | Encode `hello world` → verify `hello%20world` |
| Text Case Converter | Enter text → click UPPERCASE → verify output |
| Lorem Ipsum | Generate 3 paragraphs → verify 3 `<p>` blocks |
| Markdown → HTML | Enter `# Hello` → verify `<h1>Hello</h1>` in output |
| Text Repeater | Repeat "abc" × 3 → verify "abcabcabc" |
| Scientific Calculator | Calculate `2 + 3` → verify `5` |
| Matrix Calculator | Enter 2×2 matrix → compute determinant → verify |
| Statistics Calculator | Enter `1,2,3,4,5` → verify mean=3, median=3 |
| Meta Tag Generator | Fill form → verify output contains `<meta>` tags |
| Robots.txt Generator | Add rule → verify output contains `Disallow:` |
| Sitemap Generator | Add URL → verify XML output |
| OG Preview | Enter URL → verify preview renders |
| IP Lookup | Page loads → verify IP address displays |
| Color Picker | Click color → verify HEX value updates |

#### A5.2 Responsive Layout Tests
For 5 representative pages, verify at 3 viewport widths:

| Viewport | Width | Expected |
|---|---|---|
| Desktop | 1280px | Two-column layout (tool + sidebar visible) |
| Tablet | 768px | Sidebar collapses below tool |
| Mobile | 375px | Single column, hamburger menu visible |

Checks:
- [ ] `.sidebar` is not overlapping `.tool-area` at any width
- [ ] Header hamburger toggle is visible at mobile width
- [ ] No horizontal scrollbar at any width
- [ ] Ad containers are present but don't break layout

#### A5.3 Ad-Blocker Graceful Degradation
- [ ] Block requests to `pagead2.googlesyndication.com` via Playwright route
- [ ] Verify tool pages still load and function normally
- [ ] Verify no JS errors in console (filter for ad-related)
- [ ] Verify gentle ad-blocker notice appears (if implemented)

#### A5.4 Cross-Browser Smoke Test
Run A5.1 subset (5 tools) on:
- [ ] Chromium
- [ ] Firefox
- [ ] WebKit (Safari equivalent)

(All via Playwright's built-in browser engines)

---

### A6. Worker / API Tests

> **Tool:** Node.js script or Playwright API calls  
> **Requires:** Worker deployed (or local `wrangler dev`)

#### A6.1 CORS Validation
- [ ] `OPTIONS` preflight to Worker returns correct `Access-Control-Allow-Origin`
- [ ] Allowed origins include all site domains
- [ ] Non-allowed origins are rejected

#### A6.2 Rate Limiting
- [ ] Send 11 requests in 60s from same IP → verify 429 response on request 11
- [ ] Verify rate limit headers in response

#### A6.3 Error Handling
- [ ] `POST /lookup` with invalid ASIN → verify clean error response (not 500)
- [ ] `POST /search` with empty query → verify 400 response
- [ ] Malformed JSON body → verify 400 response
- [ ] Missing required fields → verify descriptive error message

---

### A7. Build Script Validation

> **Tool:** Shell script or Node.js  

#### A7.1 Build Output Checks
- [ ] `./scripts/build.sh all` completes without errors (exit code 0)
- [ ] Every `sites/*/_shared/` directory is populated after build
- [ ] Every site has `robots.txt` after build
- [ ] Every site has `sitemap.xml` after build
- [ ] `_shared/` contents match `sites/*/_shared/` contents (md5 or diff)

---

## PART 2: MANUAL TESTS

### M1. Ad Integration Verification (10.2)

| # | Test | Why Manual |
|---|---|---|
| M1.1 | Verify real AdSense publisher ID (`ca-pub-XXXX`) is set in all `network-links.json` files (not `PLACEHOLDER`) | Requires knowing the actual valid ID |
| M1.2 | Verify actual ad slot IDs are assigned per site config | Requires AdSense dashboard cross-reference |
| M1.3 | Verify ad placements don't violate AdSense policies (no deceptive placement, minimum content-to-ad ratio, no ads on error pages) | Policy interpretation requires human judgment |
| M1.4 | Verify responsive ad rendering looks correct on mobile/tablet/desktop — no overflow, no overlap with content | Visual inspection across real devices |

**Procedure for M1.3:**
1. Open each site's hub page + 2 tool pages
2. Check: ads are labeled, not mimicking content, content is substantial
3. Check: no more than 3 ads visible above the fold
4. Check: ads don't push main content below the fold on mobile

---

### M2. Affiliate Link Finalization (10.3)

| # | Test | Why Manual |
|---|---|---|
| M2.1 | Verify real Amazon Associates tag replaces `yourtag-21` in all configs | Requires knowing the actual tag |
| M2.2 | Verify all placeholder ASINs are replaced with real product ASINs | Requires product catalog knowledge |
| M2.3 | Click 5 affiliate links → verify they open correct Amazon.in product pages | Requires human verification of correct product |
| M2.4 | Verify affiliate disclosure is present on pages with affiliate links | Legal/compliance check |

**Procedure for M2.3:**
1. Open `compare-site/phones-under-20000/index.html`
2. Click "Buy on Amazon" for each product
3. Verify: correct product page opens, URL contains affiliate tag, price is current

---

### M3. Google Services Setup (10.4 partial)

| # | Test | Why Manual |
|---|---|---|
| M3.1 | Add each domain/subdomain as property in Google Search Console | Requires Google account access |
| M3.2 | Submit all sitemaps to Google Search Console | Requires Google Search Console UI |
| M3.3 | Verify GA4 is receiving data (Real-time report in GA4 dashboard) | Requires GA4 dashboard access |

---

### M4. Visual & UX Quality (10.5 partial)

| # | Test | Why Manual |
|---|---|---|
| M4.1 | Verify CDN libraries are loading from browser cache on repeat visits (Network tab → check 304/cache) | Requires DevTools inspection |
| M4.2 | Verify lazy-load ads don't block or delay main content rendering | Perceptual performance check |
| M4.3 | Verify all images are optimized (WebP where possible, reasonable file sizes) | Requires judgment on quality vs size |
| M4.4 | Verify consistent visual design across all sites (fonts, colors, spacing, header/footer) | Visual consistency check |
| M4.5 | Verify print styles work (Ctrl+P on 3 tool pages → readable output) | Requires print preview |

---

### M5. Mobile Device Testing (10.6 partial)

| # | Test | Why Manual |
|---|---|---|
| M5.1 | Test on a real Android phone (Chrome) — 3 tool pages + 1 PDF tool | Touch interactions, real rendering |
| M5.2 | Test on a real iOS device (Safari) — 3 tool pages + 1 image tool | WebKit-specific rendering, touch |
| M5.3 | Test file upload on mobile (PDF merger, image compressor) | Mobile file picker UX |
| M5.4 | Test camera-based features (QR scanner) on mobile | Requires real camera hardware |

**Procedure:**
1. Test pages: EMI Calculator, QR Generator, PDF Merger, Image Compressor, JSON Formatter
2. On each: verify layout, touch targets ≥ 44px, no horizontal scroll, inputs work

---

### M6. Go-Live Verification (10.7)

| # | Test | Why Manual |
|---|---|---|
| M6.1 | Verify all DNS records are active and SSL certificates are valid | Check each domain in browser |
| M6.2 | Submit to free tool directories (Toolpage.io, Tool.directory, etc.) | Manual submission process |
| M6.3 | Create initial social media posts for top 5 tools | Content creation |
| M6.4 | Set up UptimeRobot monitoring for all domains | Manual service configuration |
| M6.5 | Final visual spot-check of 5 random tool pages end-to-end | Human judgment |

---

## PART 3: TEST EXECUTION PLAN

### Phase A — Setup (Day 1)

```
1. npm init -y && npm i -D cheerio playwright @lhci/cli fast-xml-parser glob
2. npx playwright install
3. Create tests/ directory structure:
   tests/
   ├── structural/       # A1–A3 (Node.js + cheerio)
   ├── functional/       # A5 (Playwright)
   ├── performance/      # A4 (Lighthouse CI)
   ├── worker/           # A6 (Node.js fetch)
   ├── build/            # A7 (shell)
   └── helpers/
       ├── page-scanner.js   # Discovers all index.html paths
       └── html-parser.js    # cheerio wrapper for common checks
```

### Phase B — Automated Tests (Day 2–3)

**Run order (dependencies):**

```
1. ./scripts/build.sh all              # Ensure freshly built
2. node tests/build/build-check.js     # A7: Build output validation
3. node tests/structural/meta-tags.js  # A1: All 63 pages structural checks
4. node tests/structural/seo-check.js  # A3: Sitemap + robots + canonical
5. node tests/structural/links.js      # A2: Cross-linking audit
6. npx serve sites/pdf-site &          # Start local server
7. npx playwright test tests/functional/   # A5: Functional smoke tests
8. npx lhci autorun                    # A4: Lighthouse on 10 pages
9. node tests/worker/api-tests.js      # A6: Worker tests (if deployed)
```

**Expected duration:** ~30 minutes for full automated suite

### Phase C — Manual Tests (Day 4–5)

| Priority | Tests | Duration | Who |
|---|---|---|---|
| **P0 — Blocking** | M2.3 (affiliate links work), M6.1 (DNS/SSL) | 1 hr | Developer |
| **P1 — Critical** | M1.3 (ad policy), M1.4 (ad rendering), M5.1–M5.2 (real devices) | 2 hr | Developer |
| **P2 — Important** | M4.4 (visual consistency), M4.5 (print), M2.4 (disclosure) | 1 hr | Developer |
| **P3 — Launch** | M3.1–M3.3 (GSC/GA4), M6.2–M6.4 (directories/monitoring) | 2 hr | Developer |

**Expected duration:** ~6 hours total manual testing

### Phase D — Fix & Re-test (Day 5–6)

1. Fix all P0/P1 issues found in Phase C
2. Re-run automated suite (`npm test`)
3. Spot-check manual P1 fixes
4. Sign off on go-live readiness

---

## PART 4: CI INTEGRATION

Add automated tests to GitHub Actions for ongoing regression:

```yaml
# .github/workflows/test.yml
name: Test Suite
on: [push, pull_request]
jobs:
  structural:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm ci
      - run: ./scripts/build.sh all
      - run: node tests/structural/meta-tags.js
      - run: node tests/structural/seo-check.js
      - run: node tests/structural/links.js

  functional:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: ./scripts/build.sh all
      - run: npx playwright test

  lighthouse:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm ci
      - run: ./scripts/build.sh all
      - run: npx lhci autorun
```

---

## PART 5: TEST COVERAGE BY PHASE 10 SECTION

| Section | Check | Test ID | Type |
|---|---|---|---|
| **10.1** | Related Tools sidebar (3-5 links) | A2.1 | Auto |
| **10.1** | "You Might Also Like" backlinks | A2.1 | Auto |
| **10.1** | Footer network links on all pages | A2.2 | Auto |
| **10.1** | Breadcrumb navigation on all pages | A2.3 | Auto |
| **10.1** | Update all `network-links.json` | A2.4 | Auto |
| **10.2** | Replace `ca-pub-XXXX` with real ID | M1.1 | Manual |
| **10.2** | Assign actual ad slot IDs | M1.2 | Manual |
| **10.2** | Ad placements don't violate policies | M1.3 | Manual |
| **10.2** | Responsive ad rendering | M1.4 / A5.2 | Both |
| **10.3** | Replace `yourtag-21` with real tag | M2.1 | Manual |
| **10.3** | Replace placeholder ASINs | M2.2 | Manual |
| **10.3** | Test Worker routes with real ASINs | A6.3 / M2.3 | Both |
| **10.3** | Affiliate links open correct pages | M2.3 | Manual |
| **10.4** | Generate sitemap.xml for every site | A3.1 / A7.1 | Auto |
| **10.4** | Create robots.txt for every site | A3.2 / A7.1 | Auto |
| **10.4** | Set canonical URLs on every page | A3.3 | Auto |
| **10.4** | Verify Schema.org JSON-LD | A1.3 | Auto |
| **10.4** | Add GA4 tag to all pages | A3.4 / A1.6 | Auto |
| **10.4** | Add domains to Google Search Console | M3.1 | Manual |
| **10.4** | Submit sitemaps to GSC | M3.2 | Manual |
| **10.5** | Lighthouse on 10 representative pages | A4.1 | Auto |
| **10.5** | 90+ Perf, 100 SEO, 90+ A11y | A4.1 | Auto |
| **10.5** | Optimize images (WebP, compress) | M4.3 / A4.2 | Both |
| **10.5** | CDN libraries from cache | M4.1 | Manual |
| **10.5** | Lazy-load ads don't block content | M4.2 | Manual |
| **10.6** | 58+ tools on Chrome/Firefox/Safari/Edge | A5.1 + A5.4 | Auto |
| **10.6** | Mobile devices (Android/iOS) | M5.1–M5.2 | Manual |
| **10.6** | Ad-blocker graceful degradation | A5.3 | Auto |
| **10.6** | Worker rate limiting | A6.2 | Auto |
| **10.6** | Worker error handling | A6.3 | Auto |
| **10.6** | CORS on Worker | A6.1 | Auto |
| **10.7** | Final deploy | — | Deploy |
| **10.7** | DNS/SSL verification | M6.1 | Manual |
| **10.7** | Directory submissions | M6.2 | Manual |
| **10.7** | Social media posts | M6.3 | Manual |
| **10.7** | Uptime monitoring | M6.4 | Manual |

---

## Quick Reference: Running Tests

```bash
# Full automated suite
npm test

# Structural checks only (fast, no server needed)
npm run test:structural

# Functional tests (needs local server)
npm run test:functional

# Lighthouse audit
npm run test:lighthouse

# Single site structural check
node tests/structural/meta-tags.js --site=pdf-site

# Single browser functional test
npx playwright test --project=firefox
```
