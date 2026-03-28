# SEO Tool Network — Full Build Plan
> Feed individual sections to VS Code Copilot as prompts. Each section is self-contained.

---

## 1. STRATEGY OVERVIEW

### Goal
Build a network of static, no-backend tools that:
- Rank on Google for utility queries
- Link back to your main shopping/electronics affiliate sites
- Earn via Google AdSense + Amazon India PA API (affiliate links)
- Cost near-zero to run (GitHub Pages / Cloudflare Pages / Netlify free tier)

### Tech Stack (Keep It Simple)
- Pure HTML + Vanilla JS + Tailwind CDN (or a single custom CSS file)
- No React, no Node.js, no databases
- Amazon PA API calls via a lightweight Cloudflare Worker (free tier) — PA API requires server-side signing, this is the only backend you need
- Google AdSense for ads
- GitHub Pages or Cloudflare Pages for hosting

---

## 2. DOMAIN / SUBDOMAIN STRUCTURE

Assume you own: `yourdomain.com` (replace with your actual domain)

| Subdomain / Path | Site Theme | SEO Target |
|---|---|---|
| `yourdomain.com` | Main hub / portal | Brand |
| `tools.yourdomain.com` | Utility calculators | "online calculator", "converter" |
| `compare.yourdomain.com` | Product comparison guides | "best X under budget" |
| `price.yourdomain.com` | Price tracker landing pages | "cheapest X India" |
| `calc.yourdomain.com` | Finance & shopping calculators | "EMI calculator India" |
| `deals.yourdomain.com` | Curated affiliate deals page | "deals today India" |
| `specs.yourdomain.com` | Phone/laptop spec lookup (static JSON) | "X specs", "X vs Y" |
| `username.github.io` | GitHub Pages — additional tools | Long-tail utility queries |
| `username.github.io/unitconv` | Unit converter | "convert X to Y" |
| `username.github.io/colorpicker` | Color picker / palette tool | "color picker online" |

**Tip:** Each subdomain is a separate GitHub repo or folder in monorepo, deployed to Cloudflare Pages with a custom subdomain — free, fast, and no extra domain cost.

---

## 3. TOOL LIST (Prioritized by Build Effort vs. SEO Value)

### Tier 1 — Highest SEO value, closest to shopping/electronics niche

| # | Tool | Subdomain | Description |
|---|---|---|---|
| 1 | EMI Calculator | `calc.yourdomain.com/emi` | Calculate EMI for phones, laptops, appliances |
| 2 | GST Calculator | `calc.yourdomain.com/gst` | Add/remove GST from prices |
| 3 | Amazon Price Checker Widget | `price.yourdomain.com` | Static pages for popular products using PA API |
| 4 | Product Comparison Table | `compare.yourdomain.com` | Static HTML comparison tables for top 5 phones/laptops |
| 5 | Best Deals Aggregator | `deals.yourdomain.com` | Curated affiliate links updated manually or via PA API |
| 6 | Budget Planner for Gadgets | `calc.yourdomain.com/budget` | "Can I afford X" calculator |
| 7 | Discount Calculator | `tools.yourdomain.com/discount` | "X% off ₹Y = ?" |
| 8 | Phone Specs Finder | `specs.yourdomain.com` | Static JSON-driven spec pages |

### Tier 2 — General utilities with broad traffic

| # | Tool | Subdomain | Description |
|---|---|---|---|
| 9 | Unit Converter | `tools.yourdomain.com/unit` | km↔mi, kg↔lb, etc. |
| 10 | Currency Converter | `tools.yourdomain.com/currency` | Fetches live rates via free API |
| 11 | Percentage Calculator | `tools.yourdomain.com/percent` | X% of Y, Y is X% of what |
| 12 | Age Calculator | `tools.yourdomain.com/age` | Birthday to today |
| 13 | Word / Character Counter | `tools.yourdomain.com/wordcount` | Paste text, get stats |
| 14 | Random Password Generator | `tools.yourdomain.com/password` | Configurable, no data sent anywhere |
| 15 | Color Picker + HEX/RGB converter | `username.github.io/colorpicker` | Full palette tool |
| 16 | Base64 Encoder/Decoder | `username.github.io/base64` | Dev tool, high search volume |
| 17 | JSON Formatter | `username.github.io/jsonformat` | Pretty-print JSON |
| 18 | Regex Tester | `username.github.io/regex` | Live regex matching |

### Tier 3 — Content pages (no JS, pure SEO)

| # | Page Type | Subdomain | Description |
|---|---|---|---|
| 19 | "Best phones under ₹X" guides | `compare.yourdomain.com/phones-under-20000` | Static affiliate listicle |
| 20 | "Best laptops for students" | `compare.yourdomain.com/laptops-students` | Static affiliate guide |
| 21 | "Smart TV buying guide" | `compare.yourdomain.com/smart-tv-guide` | Evergreen affiliate content |
| 22 | Glossary pages | `specs.yourdomain.com/glossary` | "What is AMOLED", "What is refresh rate" |

---

## 4. AMAZON CREATORS API SETUP (Replaces PA API — Deprecated April 30 / May 15, 2026)

> ⚠️ **PA API v5 is being retired.** Amazon confirmed the endpoint shuts down on **May 15, 2026**
> (their own docs say April 30 — migrate before end of April to be safe).
> The new platform is **Amazon Creators API**, which uses **OAuth 2.0** instead of AWS Signature V4.
> Your old AWS Access Key + Secret Key will NOT work with Creators API — new credentials required.

### What Changed vs PA API

| | PA API v5 (old) | Creators API (new) |
|---|---|---|
| Auth | AWS Signature V4 | OAuth 2.0 client-credentials |
| Credentials | AWS Access Key + Secret Key | Credential ID + Credential Secret |
| Where to get keys | AWS Console / Associates Central | Associates Central → Creators API section |
| Payload field names | PascalCase (`PartnerTag`, `ItemIds`) | lowerCamelCase (`partnerTag`, `itemIds`) |
| Token | Signed per-request | Bearer token, ~1 hour TTL, must be cached |
| Offers data | Offers V1 (retired Jan 31, 2026) | Offers V2 (only on Creators API) |
| India support | Yes | Yes |

---

### Step 1 — Eligibility & Getting Credentials
1. Join Amazon Associates India: https://affiliate-program.amazon.in/
2. You need **10 qualifying sales within the last 30 days** to unlock Creators API access
3. Go to: **Associates Central → Tools → Creators API**
4. Click **"Create App"** → give it a name (e.g. "MyToolsNetwork")
5. Click **"Add New Credential"** → copy and save the **Credential ID** and **Credential Secret** immediately (you won't see the secret again)
6. Your **Partner Tag** is your associate tracking ID (e.g. `yourtag-21`)

---

### Step 2 — Cloudflare Worker (Still Required — Protects Credentials)
The OAuth client-secret must never be exposed in browser JS. A Cloudflare Worker (free tier) acts as your secure proxy — it handles token fetching, caching, and API calls.

```
Project: cf-creators-proxy/
├── wrangler.toml
├── src/
│   └── index.js
```

**wrangler.toml**
```toml
name = "creators-proxy"
main = "src/index.js"
compatibility_date = "2024-01-01"

[vars]
AMAZON_PARTNER_TAG = "yourtag-21"
AMAZON_MARKETPLACE = "www.amazon.in"

[[kv_namespaces]]
binding = "TOKEN_CACHE"
id = "your-kv-namespace-id"   # create via: wrangler kv:namespace create TOKEN_CACHE

# Secrets — set via CLI, never hardcode:
# wrangler secret put CREATORS_CREDENTIAL_ID
# wrangler secret put CREATORS_CREDENTIAL_SECRET
```

**Copilot Prompt for src/index.js:**
```
Write a Cloudflare Worker in vanilla JS (no npm packages) that acts as a secure
proxy for the Amazon Creators API. Requirements:

AUTHENTICATION (OAuth 2.0 client-credentials flow):
1. To get a token, POST to https://api.amazon.com/auth/o2/token with:
   - grant_type=client_credentials
   - client_id=env.CREATORS_CREDENTIAL_ID
   - client_secret=env.CREATORS_CREDENTIAL_SECRET
   - scope=creator-product-api
2. Token expires in ~3600 seconds. Cache it in Cloudflare KV (binding: TOKEN_CACHE)
   with key "access_token". Before every API call, check KV first. If found and not
   expired (store expiry_timestamp alongside token), use it. Otherwise fetch a new one.

ENDPOINTS TO PROXY:
Expose two routes:
  POST /search  → calls Creators API SearchItems
  POST /lookup  → calls Creators API GetItems

For SearchItems, accept body: { keywords: string, itemCount: number (1-10) }
Construct request to: https://affiliate-program.amazon.com/creatorsapi/2024-01-01/searchItems
with JSON body (lowerCamelCase):
{
  "keywords": <from request>,
  "partnerTag": env.AMAZON_PARTNER_TAG,
  "partnerType": "Associates",
  "marketplace": env.AMAZON_MARKETPLACE,
  "resources": [
    "images.primary.medium",
    "itemInfo.title",
    "itemInfo.features",
    "offers.listings.price",
    "offers.listings.availability.message",
    "parentASIN"
  ],
  "itemCount": <from request>
}

For GetItems, accept body: { itemIds: string[] }
Construct request to: https://affiliate-program.amazon.com/creatorsapi/2024-01-01/getItems
with similar structure, replacing keywords/itemCount with itemIds array.

Both requests use:
  Authorization: Bearer <cached_token>
  Content-Type: application/json

CORS:
Allow requests from *.yourdomain.com and localhost during dev.
Add: Access-Control-Allow-Origin, Access-Control-Allow-Methods, Access-Control-Allow-Headers

RATE LIMITING:
Use Cloudflare KV to rate limit: max 10 requests per minute per IP.
Return 429 with JSON error if exceeded.

ERROR HANDLING:
If Amazon returns 401, delete cached token and retry once with a fresh token.
Forward other Amazon error codes and messages as-is.

RESPONSE CLEANUP:
Parse the Creators API response and return a simplified JSON array of products:
[{
  asin: string,
  title: string,
  image: string,
  price: string,         // e.g. "₹24,999"
  availability: string,
  affiliateUrl: string   // constructed as https://www.amazon.in/dp/{ASIN}?tag={PARTNER_TAG}
}]
```

---

### Step 3 — Deploy the Worker
```bash
# Install Wrangler if not already installed
npm install -g wrangler
wrangler login

cd cf-creators-proxy

# Create KV namespace for token cache
wrangler kv:namespace create TOKEN_CACHE
# Copy the id it outputs into wrangler.toml

# Set secrets (never hardcode these in files)
wrangler secret put CREATORS_CREDENTIAL_ID
wrangler secret put CREATORS_CREDENTIAL_SECRET

# Deploy
wrangler deploy

# Your worker is now live at:
# https://creators-proxy.yourname.workers.dev
```

---

### Step 4 — Frontend Usage (Call the Worker)
```javascript
// In your tool pages, call YOUR worker — never Amazon directly
async function searchAmazonProducts(keywords) {
  const res = await fetch('https://creators-proxy.yourname.workers.dev/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ keywords, itemCount: 4 })
  });
  return res.json(); // Returns simplified product array
}
```

### Step 5 — Affiliate Link Pattern (Same as Before)
All affiliate links include your partner tag:
```
https://www.amazon.in/dp/ASIN?tag=yourtag-21
```
The worker constructs these automatically in the response `affiliateUrl` field.

---

## 5. MONETIZATION INTEGRATION

### Google AdSense
Add to every page's `<head>`:
```html
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX" crossorigin="anonymous"></script>
```

Ad placement slots (add inside `<body>`):
```html
<!-- Top banner -->
<ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-XXX" data-ad-slot="SLOT1" data-ad-format="auto"></ins>

<!-- After tool result -->
<ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-XXX" data-ad-slot="SLOT2" data-ad-format="rectangle"></ins>
```

### Internal Linking Rules (Critical for SEO)
Every tool page MUST have:
1. A "Related Tools" section with 3–5 links to other tools on your network
2. A "You Might Also Like" section with 2–3 links to your main shopping site
3. Breadcrumb navigation (`Home > Calculators > EMI Calculator`)
4. Footer with site network links

---

## 6. BASE TEMPLATE (Feed to Copilot)

### Copilot Prompt for Base Template
```
Create a single HTML file template called `_template.html` for a network of free online tools.

Requirements:
- Pure HTML5, vanilla JS, CSS variables (no frameworks, no CDN except Google Fonts)
- Google Font: Use "DM Sans" for body, "Sora" for headings
- Color scheme: Dark navy (#0f172a) header/footer, white content area, amber (#f59e0b) accents
- Header: Logo placeholder left, nav links right (Home, Calculators, Converters, Deals)
- Hero section: Tool title (h1), one-line description, breadcrumb
- Main content: Two-column layout — tool area (70%) + sidebar (30%)
- Sidebar contains: AdSense slot placeholder, "Related Tools" list, "Shop on Amazon" affiliate widget placeholder
- After tool result section: Second AdSense slot placeholder
- Footer: Three columns — About, Tool categories list, Internal network links list
- Schema.org JSON-LD for WebApplication structured data (placeholder values)
- Open Graph meta tags
- Canonical URL meta tag placeholder
- CSS must include: responsive breakpoints at 768px and 480px, smooth hover transitions, print styles
- Add HTML comments like <!-- TOOL_CONTENT_HERE --> and <!-- AFFILIATE_WIDGETS_HERE --> as insertion points
- JavaScript: Utility function `trackEvent(category, action, label)` that fires gtag if available
```

---

## 7. INDIVIDUAL TOOL BUILD PROMPTS (For VS Code Copilot)

### Tool 1: EMI Calculator
```
Copilot Prompt:
Using the base template _template.html, build emi-calculator.html:

Tool: EMI Calculator for India
Inputs:
  - Loan Amount (₹): range 5000 to 5000000, step 1000
  - Annual Interest Rate (%): range 0 to 30, step 0.1
  - Loan Tenure: toggle between months (1–120) and years (1–10)
  
Outputs (update live on input change):
  - Monthly EMI (large, highlighted)
  - Total Amount Payable
  - Total Interest Payable
  - A visual pie chart (pure canvas API, no libraries) showing principal vs interest
  - An amortization table (first 12 rows shown, expandable)

Formula: EMI = P × r × (1+r)^n / ((1+r)^n - 1)

SEO content below tool:
  - H2: "What is EMI?"
  - H2: "How to use this EMI Calculator"
  - H2: "EMI for Popular Electronics" — add a static table with example EMIs for 
    phones at ₹10000, ₹20000, ₹50000 at 12% for 12 months, with Amazon affiliate 
    links placeholder text <!-- AMAZON_LINK_PLACEHOLDER -->
  
After the SEO content, add a "Best Smartphones on EMI" section with 3 affiliate card 
placeholders (image, product name, price, "Buy on Amazon" button linking to 
https://www.amazon.in/s?k=smartphone&tag=yourtag-21)

Page title: "EMI Calculator India — Monthly Installment Calculator 2025"
Meta description: "Free EMI calculator for loans in India. Calculate monthly installments for phones, laptops, appliances instantly."
```

---

### Tool 2: GST Calculator
```
Copilot Prompt:
Using _template.html, build gst-calculator.html:

Tool: GST Calculator India
Mode toggle: "Add GST" | "Remove GST"
Inputs:
  - Original Amount (₹)
  - GST Rate: radio buttons for 5%, 12%, 18%, 28%, Custom%

Outputs:
  - GST Amount
  - Final Amount  
  - Breakdown table: CGST (half) + SGST (half) or IGST
  
Quick reference table below tool: Common GST rates for electronics
  - Smartphones: 12%
  - Laptops: 18%
  - Televisions: 28%
  - Headphones: 18%
  - Camera: 12%

Add Amazon affiliate section: "Buy GST-Inclusive Electronics" with search links to 
amazon.in for phones, laptops, TVs using affiliate tag.
```

---

### Tool 3: Discount Calculator
```
Copilot Prompt:
Using _template.html, build discount-calculator.html:

Tool: Discount Calculator
Three modes (tabs):
  1. "Discount Amount" — inputs: original price, discount % → output: discount amount, final price
  2. "Discount %" — inputs: original price, sale price → output: discount %
  3. "Bulk Discount" — inputs: quantity, unit price, bulk discount % → output: savings, total

Live calculation on input.

Below tool: "Popular Sale Events in India" section with H2 headings for:
Amazon Great Indian Festival, Flipkart Big Billion Days — with text content and 
affiliate link placeholder to amazon.in deals page.

Add "Trending Deals" section with 4 affiliate card placeholders.
```

---

### Tool 4: Currency Converter
```
Copilot Prompt:
Using _template.html, build currency-converter.html:

Tool: Currency Converter (live rates)
- Use free API: https://api.exchangerate-api.com/v4/latest/INR (no key needed)
- Show last updated timestamp
- Default: INR to USD, INR to EUR, INR to GBP, INR to AED, INR to SGD
- Input: amount + from currency dropdown → to currency dropdown → result
- Quick conversion table: Show INR equivalent of 1, 5, 10, 50, 100, 500, 1000 of selected foreign currency
- Cache API response in sessionStorage to avoid repeated calls

Below tool: "Why Currency Rates Matter for Online Shopping" content section with 
links to international shopping on amazon.in with affiliate tag.
```

---

### Tool 5: Unit Converter
```
Copilot Prompt:
Using _template.html, build unit-converter.html:

Tool: Universal Unit Converter
Category tabs: Length | Weight | Temperature | Area | Speed | Storage (Digital)
Each category: two dropdowns (from/to unit) + number input → instant result

Units to include:
- Length: mm, cm, m, km, inch, foot, yard, mile
- Weight: mg, g, kg, tonne, oz, lb
- Temperature: Celsius, Fahrenheit, Kelvin
- Area: cm², m², km², inch², ft², acre, hectare
- Speed: m/s, km/h, mph, knot
- Storage: bit, byte, KB, MB, GB, TB

Add conversion table showing 1, 5, 10, 25, 50, 100 of input unit converted to all output units.

Include a "Tech Specs Explained" sidebar section linking to specs.yourdomain.com.
```

---

### Tool 6: Phone Specs Finder (Static JSON)
```
Copilot Prompt:
Build a two-file system:

FILE 1: phones.json
Create a JSON array of 20 popular India smartphones (2023-2025) with fields:
{
  "id": "samsung-galaxy-s24",
  "brand": "Samsung",
  "model": "Galaxy S24",
  "price_inr": 74999,
  "display": "6.2-inch FHD+ Dynamic AMOLED 2X, 120Hz",
  "processor": "Snapdragon 8 Gen 3",
  "ram": "8GB",
  "storage": ["128GB", "256GB"],
  "camera_main": "50MP OIS",
  "camera_front": "12MP",
  "battery": "4000mAh",
  "charging": "25W wired, 15W wireless",
  "os": "Android 14, One UI 6.1",
  "5g": true,
  "amazon_asin": "PLACEHOLDER",
  "amazon_tag": "yourtag-21"
}

FILE 2: specs.html
Using _template.html:
- Search box at top: live filter by brand/model
- Results: card grid (3 cols desktop, 1 col mobile)
- Each card: phone image placeholder, key specs, price, "View Full Specs" button, 
  "Buy on Amazon" button with affiliate link
- "View Full Specs" expands inline accordion with all spec fields
- URL hash navigation: specs.html#samsung-galaxy-s24 loads and highlights that phone
- Add compare mode: checkbox on cards, "Compare Selected (2-4)" button opens side-by-side modal

Page is fully SEO-friendly: each phone section has schema.org Product JSON-LD,
phone name in h2 tags.
```

---

### Tool 7: Product Comparison Table
```
Copilot Prompt:
Using _template.html, build compare-phones-under-20000.html (and make it templatable):

Page: "Best Phones Under ₹20,000 in India 2025"

Structure:
- Intro paragraph (2-3 lines, use placeholder text for now)
- Comparison table: 5 phones, columns: Phone, Display, Processor, Camera, Battery, 
  Price, Rating (stars), Buy Link
- Table is sortable by clicking column headers (vanilla JS sort)
- "Winner" badge on best overall pick
- Pros/Cons section for each phone (accordion)
- Verdict section
- Amazon affiliate "Buy Now" buttons on each row

Table data: Use placeholder data for 5 phones in ₹15000-20000 range.
Affiliate links: https://www.amazon.in/dp/ASIN?tag=yourtag-21

Also create a template comment system so I can duplicate this file for:
- best-phones-under-15000.html
- best-phones-under-30000.html
- best-laptops-under-50000.html
- best-smartwatches-under-10000.html
```

---

### Tool 8: Deals Page (deals.yourdomain.com)
```
Copilot Prompt:
Using _template.html, build index.html for deals.yourdomain.com:

Page: "Best Amazon India Deals Today"

Structure:
- Sticky top bar: "Deals updated: [date]" + category filter buttons
- Category filters: All | Phones | Laptops | Audio | TVs | Appliances | Accessories
- Deal cards grid (4 cols desktop, 2 tablet, 1 mobile):
  Each card:
    - Product image (use placeholder img with product name as alt)
    - Product name (h3)
    - Original price (strikethrough)
    - Sale price (large, red)
    - Discount badge ("42% OFF")
    - Star rating (static)
    - "Buy on Amazon" CTA button → affiliate link
    - "Deal ends in" countdown timer (JS, set to 24h from page load as mock)
  
- Cards data: hardcoded JSON array in a <script> tag — easy to update

- Below grid: AdSense slot

- Newsletter section (no backend): mailto link with pre-filled subject

Deals data format:
const deals = [
  {
    category: "phones",
    name: "Redmi Note 13 Pro 5G",
    image: "https://placeholder.com/300",
    original_price: 29999,
    sale_price: 19999,
    rating: 4.3,
    reviews: 12453,
    asin: "B0PLACEHOLDER",
    tag: "yourtag-21"
  }
  // ... more items
];
```

---

### Tool 9: Password Generator
```
Copilot Prompt:
Using _template.html, build password-generator.html:

Tool: Secure Password Generator
Controls:
- Length slider: 8–64
- Checkboxes: Uppercase, Lowercase, Numbers, Symbols, Exclude ambiguous (0,O,l,1)
- Quantity: generate 1–10 passwords at once

Output:
- Password(s) displayed in monospace box
- Copy button per password (clipboard API)
- Strength meter (color bar + label: Weak/Fair/Strong/Very Strong)
- Entropy bits displayed

No data leaves browser. Add note: "Generated locally in your browser, never sent to servers"

Below tool: "Secure your online shopping accounts" section with links to 
deals.yourdomain.com and main site.
```

---

### Tool 10: Word Counter
```
Copilot Prompt:
Using _template.html, build word-counter.html:

Tool: Word & Character Counter
Textarea (large, 400px tall) with live stats updating as user types:
- Characters (with and without spaces)
- Words
- Sentences  
- Paragraphs
- Lines
- Reading time (avg 200 wpm)
- Speaking time (avg 130 wpm)
- Most frequent words (top 10, excluding stop words)
- Keyword density input: user types a keyword, shows % density

Toolbar above textarea: Clear, Copy, UPPERCASE, lowercase, Title Case, Sentence case

No ads on this tool (give it clean feel) — but add subtle footer link to main deals site.
```

---

## 8. SHARED COMPONENT: AMAZON AFFILIATE WIDGET

### Copilot Prompt
```
Create a reusable JS module: affiliate-widget.js

This module provides a function: 
renderAffiliateCards(containerId, products)

Where products is an array of:
{
  name: string,
  image: string,
  price: string,
  original_price: string,
  rating: number,  // 1-5
  reviews: number,
  affiliate_url: string,
  badge: string  // optional: "Best Seller", "Amazon's Choice", etc.
}

The rendered card should:
- Show star rating with half-stars (CSS only, no images)
- Show discount % if original_price > price
- Animate in with a subtle fade+slide (CSS animation, no library)
- Have a pulsing "Go to Amazon" button in Amazon's orange (#FF9900)
- Be fully responsive

Export as ES module.
Usage: <script type="module"> import { renderAffiliateCards } from './affiliate-widget.js'; </script>
```

---

## 9. SEO ESSENTIALS (Add to Every Page)

### Copilot Prompt for SEO module
```
Create seo-utils.js that:
1. Generates and injects a breadcrumb nav (BreadcrumbList JSON-LD) based on a 
   config object passed to it
2. Injects FAQ JSON-LD from an array of {question, answer} objects
3. Sets canonical URL to current URL (strips utm params)
4. Generates sitemap.xml format string from an array of page objects

Also create robots.txt content:
User-agent: *
Allow: /
Sitemap: https://yourdomain.com/sitemap.xml
```

### robots.txt (for each subdomain)
```
User-agent: *
Allow: /
Disallow: /private/
Sitemap: https://SUBDOMAIN.yourdomain.com/sitemap.xml
```

### Internal Linking Config
Create a shared `network-links.json`:
```json
{
  "main_sites": [
    {"name": "Electronics Deals", "url": "https://yourdomain.com", "desc": "Best electronics deals India"},
    {"name": "Today's Amazon Deals", "url": "https://deals.yourdomain.com"}
  ],
  "tools": [
    {"name": "EMI Calculator", "url": "https://calc.yourdomain.com/emi"},
    {"name": "GST Calculator", "url": "https://calc.yourdomain.com/gst"},
    {"name": "Discount Calculator", "url": "https://tools.yourdomain.com/discount"},
    {"name": "Unit Converter", "url": "https://tools.yourdomain.com/unit"},
    {"name": "Currency Converter", "url": "https://tools.yourdomain.com/currency"},
    {"name": "Phone Specs", "url": "https://specs.yourdomain.com"},
    {"name": "Compare Phones", "url": "https://compare.yourdomain.com"},
    {"name": "Password Generator", "url": "https://tools.yourdomain.com/password"},
    {"name": "Word Counter", "url": "https://tools.yourdomain.com/wordcount"}
  ]
}
```

---

## 10. FOLDER STRUCTURE

```
project-root/
├── _template/
│   ├── _template.html          ← Master template
│   ├── affiliate-widget.js     ← Reusable affiliate cards
│   ├── seo-utils.js            ← SEO helpers
│   ├── network-links.json      ← Internal link config
│   └── styles/
│       └── main.css            ← Shared styles

├── calc-site/                  ← Deploy to calc.yourdomain.com
│   ├── index.html              ← Hub page listing all calculators
│   ├── emi/
│   │   └── index.html
│   ├── gst/
│   │   └── index.html
│   └── budget/
│       └── index.html

├── tools-site/                 ← Deploy to tools.yourdomain.com
│   ├── index.html
│   ├── discount/index.html
│   ├── unit/index.html
│   ├── currency/index.html
│   ├── wordcount/index.html
│   └── password/index.html

├── compare-site/               ← Deploy to compare.yourdomain.com
│   ├── index.html
│   ├── phones-under-20000/index.html
│   ├── phones-under-15000/index.html
│   └── laptops-under-50000/index.html

├── specs-site/                 ← Deploy to specs.yourdomain.com
│   ├── index.html
│   ├── phones.json
│   └── glossary/index.html

├── deals-site/                 ← Deploy to deals.yourdomain.com
│   └── index.html

├── github-tools/               ← Deploy to username.github.io
│   ├── index.html
│   ├── colorpicker/index.html
│   ├── base64/index.html
│   ├── jsonformat/index.html
│   └── regex/index.html

└── cf-creators-proxy/          ← Deploy to Cloudflare Workers (Creators API OAuth 2.0)
    ├── wrangler.toml
    └── src/index.js
```

---

## 11. DEPLOYMENT INSTRUCTIONS

### A. GitHub Pages (for github-tools/)

```bash
# Step 1: Create repo
gh repo create username.github.io --public

# Step 2: Push files
cd github-tools
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/username/username.github.io.git
git push -u origin main

# Step 3: Enable GitHub Pages
# Go to repo Settings > Pages > Source: main branch / root
# Site will be live at https://username.github.io
```

### B. Cloudflare Pages (for all subdomain sites)

```bash
# Install Wrangler CLI
npm install -g wrangler
wrangler login

# For each site folder (e.g., calc-site):
cd calc-site

# Deploy to Cloudflare Pages
wrangler pages deploy . --project-name calc-site

# After first deploy, go to Cloudflare Dashboard:
# Pages > calc-site > Custom Domains > Add: calc.yourdomain.com
# This auto-creates the CNAME record if domain is on Cloudflare
```

### C. Cloudflare Worker (Creators API Proxy)

```bash
cd cf-creators-proxy

# Create KV namespace for OAuth token caching
wrangler kv:namespace create TOKEN_CACHE
# Paste the returned id into wrangler.toml under [[kv_namespaces]]

# Set secrets (NEVER hardcode in files)
wrangler secret put CREATORS_CREDENTIAL_ID
wrangler secret put CREATORS_CREDENTIAL_SECRET

# Deploy
wrangler deploy

# Worker URL: creators-proxy.yourname.workers.dev
# Optionally add a custom domain in Cloudflare Dashboard > Workers > creators-proxy > Triggers
```

### D. DNS Setup (Cloudflare Dashboard)

For each subdomain, add a CNAME record:
```
Type    Name        Target                          Proxy
CNAME   calc        username.pages.dev              ✓ (orange cloud)
CNAME   tools       username.pages.dev              ✓
CNAME   compare     username.pages.dev              ✓
CNAME   specs       username.pages.dev              ✓
CNAME   deals       username.pages.dev              ✓
CNAME   price       username.pages.dev              ✓
```

> Note: Each Cloudflare Pages project gets its own `*.pages.dev` URL — 
> the CNAME for each subdomain points to its specific project's pages.dev URL.

### E. Automated Deployment (GitHub Actions)

```yaml
# .github/workflows/deploy.yml — place in each site repo
name: Deploy to Cloudflare Pages
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy
        uses: cloudflare/pages-action@v1
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          projectName: calc-site  # change per repo
          directory: .
```

---

## 12. LAUNCH CHECKLIST

Before going live for each site:

- [ ] Replace all `yourtag-21` with your actual Amazon Associates tag
- [ ] Replace AdSense `ca-pub-XXXX` with your publisher ID
- [ ] Set canonical URLs in each page
- [ ] Generate and upload sitemap.xml
- [ ] Submit sitemap to Google Search Console for each subdomain
- [ ] Add each subdomain as a property in Google Search Console
- [ ] Verify AdSense eligibility (site needs some traffic first, or manually apply)
- [ ] Deploy and test Creators API Cloudflare Worker (verify OAuth token fetch + product search)
- [ ] Test `/search` and `/lookup` routes with real ASINs from amazon.in
- [ ] Verify all internal links resolve correctly
- [ ] Run Lighthouse audit (aim for 90+ Performance, 100 SEO)
- [ ] Add Google Analytics 4 tag to all pages

---

## 13. CONTENT UPDATE WORKFLOW

To keep the deals site fresh (Google rewards freshness):

```
Copilot Prompt:
"Write a Node.js script update-deals.js that:
1. Reads deals.json
2. For each ASIN, POSTs to https://creators-proxy.yourname.workers.dev/lookup 
   with body { itemIds: [ASIN] }
3. Updates the price and availability fields in deals.json from the response
4. Outputs a summary of price changes to the console
This script runs locally — I will run it manually and push updated deals.json to trigger a redeploy."
```

---

## 14. QUICK WINS AFTER LAUNCH

1. **Interlink aggressively**: Every calculator result page should say "Planning to buy on EMI? Check today's deals →"
2. **Build 5–10 comparison pages fast**: They rank quickly for "best X under Y" in India
3. **Submit to free tool directories**: Toolpage.io, Tool.directory, etc.
4. **Add FAQ sections**: Every tool page should have 5 FAQs — this triggers rich results
5. **Use `<title>` format**: `Tool Name — Free Online [Tool] India 2025 | YourBrand`
