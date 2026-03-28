# Hosting & DNS Setup Guide

> Step-by-step guide to set up hosting, DNS, and SSL for all sites in the network.

---

## 1. Cloudflare Account Setup

1. Create a [Cloudflare account](https://dash.cloudflare.com/sign-up) (free plan works)
2. Add your domain(s) to Cloudflare (update nameservers at your registrar)
3. Note your **Account ID** (found in the right sidebar of any domain dashboard)
4. Create an **API token**:
   - Go to My Profile → API Tokens → Create Token
   - Use template: **Edit Cloudflare Workers** (or custom with Pages + Workers permissions)
   - Include permissions: `Account - Cloudflare Pages: Edit`, `Account - Workers Scripts: Edit`
   - Save the token as `CLOUDFLARE_API_TOKEN`

---

## 2. Create Cloudflare Pages Projects

Create one Pages project per site. Can be done via dashboard or CLI.

### Via CLI (recommended):
```bash
# Install wrangler if not already
npm i -g wrangler

# Login
wrangler login

# Create each project
wrangler pages project create calc-tools
wrangler pages project create general-tools
wrangler pages project create compare-reviews
wrangler pages project create tech-specs
wrangler pages project create deals-offers
wrangler pages project create price-tracker
wrangler pages project create pdf-tools
wrangler pages project create image-tools
wrangler pages project create dev-tools
wrangler pages project create text-tools
wrangler pages project create math-tools
wrangler pages project create seo-tools
wrangler pages project create github-tools
```

### Via Dashboard:
1. Go to Workers & Pages → Create Application → Pages
2. Select "Direct Upload" (we deploy via wrangler, not git integration)
3. Create project with the names listed above
4. Repeat for all 13 sites

---

## 3. DNS Configuration

### Subdomain Sites (Category A)
For sites on subdomains of your main domain:

| Subdomain | CNAME Target | Pages Project |
|-----------|-------------|---------------|
| `calc.yourdomain.com` | `calc-tools.pages.dev` | calc-tools |
| `tools.yourdomain.com` | `general-tools.pages.dev` | general-tools |
| `compare.yourdomain.com` | `compare-reviews.pages.dev` | compare-reviews |
| `specs.yourdomain.com` | `tech-specs.pages.dev` | tech-specs |
| `deals.yourdomain.com` | `deals-offers.pages.dev` | deals-offers |
| `price.yourdomain.com` | `price-tracker.pages.dev` | price-tracker |
| `dev.yourdomain.com` | `dev-tools.pages.dev` | dev-tools |
| `text.yourdomain.com` | `text-tools.pages.dev` | text-tools |
| `math.yourdomain.com` | `math-tools.pages.dev` | math-tools |
| `seo.yourdomain.com` | `seo-tools.pages.dev` | seo-tools |

**How to add:**
1. In Cloudflare DNS dashboard for `yourdomain.com`
2. Add CNAME record: Name = `calc`, Target = `calc-tools.pages.dev`, Proxy = ON
3. Repeat for each subdomain

### Standalone Domain Sites (Category B)
For sites with their own domains:

| Domain | CNAME Target | Pages Project |
|--------|-------------|---------------|
| `pdf-domain.com` | `pdf-tools.pages.dev` | pdf-tools |
| `img-domain.com` | `image-tools.pages.dev` | image-tools |

**How to add:**
1. Add the domain to Cloudflare
2. Update nameservers at your registrar
3. Add CNAME record at root: Name = `@`, Target = `pdf-tools.pages.dev`

### Custom Domains on Pages Projects
After DNS records are set:
1. Go to each Pages project → Custom Domains
2. Add the custom domain
3. Cloudflare auto-provisions SSL

### API Proxy Worker (Optional)
```
api.yourdomain.com → CNAME → cf-creators-proxy.<account>.workers.dev
```
Or use Worker Routes in `wrangler.toml`.

---

## 4. GitHub Pages Setup (Color Picker)

1. Create a new GitHub repository: `username/username.github.io` (or a specific repo)
2. Enable GitHub Pages in Settings → Pages
3. Source: Deploy from branch `main` / `root`
4. The color picker tool will be at `https://username.github.io/colorpicker/`

---

## 5. Cloudflare Worker Setup

### Create KV Namespace
```bash
wrangler kv namespace create TOKEN_CACHE
# Output: { binding = "TOKEN_CACHE", id = "xxxx" }
# Copy the ID into workers/cf-creators-proxy/wrangler.toml

wrangler kv namespace create TOKEN_CACHE --preview
# Copy preview_id into wrangler.toml as well
```

### Set Worker Secrets
```bash
cd workers/cf-creators-proxy

# Amazon Creators API credentials (use PLACEHOLDER until you have real ones)
wrangler secret put CREATORS_CREDENTIAL_ID
# Enter: your-credential-id (or PLACEHOLDER)

wrangler secret put CREATORS_CREDENTIAL_SECRET
# Enter: your-credential-secret (or PLACEHOLDER)

# Allowed origins for CORS
wrangler secret put ALLOWED_ORIGINS
# Enter: *.yourdomain.com,localhost
```

### Deploy Worker
```bash
cd workers/cf-creators-proxy
wrangler deploy
```

### Test Worker
```bash
# Health check
curl https://cf-creators-proxy.<account>.workers.dev/

# Search (will return auth error with placeholder credentials)
curl -X POST https://cf-creators-proxy.<account>.workers.dev/search \
  -H "Content-Type: application/json" \
  -d '{"keywords": "iphone 15", "category": "Electronics"}'
```

---

## 6. GitHub Actions Secrets

Add these secrets to your GitHub repository (Settings → Secrets → Actions):

| Secret Name | Value | How to Get |
|-------------|-------|------------|
| `CLOUDFLARE_API_TOKEN` | `your-api-token` | Cloudflare Dashboard → API Tokens |
| `CLOUDFLARE_ACCOUNT_ID` | `your-account-id` | Cloudflare Dashboard → right sidebar |

---

## 7. SSL Verification

Cloudflare automatically provisions SSL certificates for all custom domains on Pages.

**Verify:**
1. Go to each Pages project → Custom Domains
2. Status should show "Active" with a green lock
3. Test: `curl -I https://calc.yourdomain.com/` — should return 200 with HTTPS

---

## 8. Initial Deployment Test

```bash
# Build and deploy one site as a test
./scripts/deploy.sh calc-site

# Verify deployment
curl https://calc.yourdomain.com/
```

---

## Checklist

- [ ] Cloudflare account created
- [ ] API token generated and saved
- [ ] All 13 Pages projects created
- [ ] DNS CNAME records added for all subdomains
- [ ] DNS configured for standalone domains (if applicable)
- [ ] Custom domains added to Pages projects
- [ ] SSL certificates active
- [ ] KV namespace created
- [ ] Worker secrets set
- [ ] Worker deployed
- [ ] GitHub Actions secrets configured
- [ ] Test deployment successful
- [ ] GitHub Pages repo set up for color picker
