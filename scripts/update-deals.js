#!/usr/bin/env node
/**
 * update-deals.js — Refresh deal prices via the Cloudflare Worker API
 *
 * Reads  sites/deals-site/deals.json
 * For each product's ASIN → POST /lookup to the Creators API proxy
 * Updates sale_price, original_price, available, last_updated
 * Writes the updated JSON back and prints a change summary
 *
 * Usage:
 *   node scripts/update-deals.js                        # default Worker URL
 *   WORKER_URL=https://api.example.workers.dev node scripts/update-deals.js
 *
 * Run manually before deploy to keep prices fresh.
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

// ── Configuration ──────────────────────────────────────
const WORKER_URL = process.env.WORKER_URL || 'https://api-proxy.example.workers.dev';
const DEALS_PATH = path.resolve(__dirname, '..', 'sites', 'deals-site', 'deals.json');
const BATCH_SIZE = 10; // Worker /lookup accepts max 10 ASINs per request
const DELAY_BETWEEN_BATCHES_MS = 2000; // Respect rate limits

// ── Utility: HTTP POST (zero-dependency) ───────────────
function post(url, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const parsed = new URL(url);
    const transport = parsed.protocol === 'https:' ? https : http;

    const req = transport.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
        path: parsed.pathname,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(data),
        },
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(body) });
          } catch {
            reject(new Error(`Invalid JSON response: ${body.slice(0, 200)}`));
          }
        });
      }
    );

    req.on('error', reject);
    req.setTimeout(15000, () => {
      req.destroy();
      reject(new Error('Request timed out'));
    });
    req.write(data);
    req.end();
  });
}

// ── Utility: Sleep ─────────────────────────────────────
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// ── Utility: Format currency ───────────────────────────
function fmt(val) {
  return '₹' + Number(val).toLocaleString('en-IN');
}

// ── Main ───────────────────────────────────────────────
async function main() {
  console.log('\n🔄  update-deals.js');
  console.log('─'.repeat(50));
  console.log(`Worker URL : ${WORKER_URL}`);
  console.log(`Deals file : ${DEALS_PATH}\n`);

  // 1. Read deals.json
  let deals;
  try {
    const raw = fs.readFileSync(DEALS_PATH, 'utf-8');
    deals = JSON.parse(raw);
  } catch (err) {
    console.error('❌  Failed to read deals.json:', err.message);
    process.exit(1);
  }

  console.log(`📦  Loaded ${deals.length} deals\n`);

  // 2. Collect ASINs and map for quick lookup
  const asinMap = new Map();
  for (const deal of deals) {
    if (deal.asin) {
      asinMap.set(deal.asin, deal);
    }
  }

  const allAsins = [...asinMap.keys()];
  if (allAsins.length === 0) {
    console.log('⚠️  No ASINs found in deals.json. Nothing to update.');
    process.exit(0);
  }

  // 3. Split into batches
  const batches = [];
  for (let i = 0; i < allAsins.length; i += BATCH_SIZE) {
    batches.push(allAsins.slice(i, i + BATCH_SIZE));
  }

  console.log(`📡  Fetching prices in ${batches.length} batch(es) (max ${BATCH_SIZE} per request)...\n`);

  // 4. Process batches
  const changes = [];
  const errors = [];
  let updated = 0;
  let unchanged = 0;
  let failed = 0;

  for (let b = 0; b < batches.length; b++) {
    const batch = batches[b];
    console.log(`  Batch ${b + 1}/${batches.length}: ${batch.join(', ')}`);

    try {
      const res = await post(`${WORKER_URL}/lookup`, { asins: batch });

      if (res.status !== 200) {
        const errMsg = res.data?.error || `HTTP ${res.status}`;
        console.log(`    ❌  API error: ${errMsg}`);
        batch.forEach((asin) => errors.push({ asin, error: errMsg }));
        failed += batch.length;
        continue;
      }

      const products = res.data.products || [];
      const fetched = new Map(products.map((p) => [p.asin, p]));

      for (const asin of batch) {
        const live = fetched.get(asin);
        const deal = asinMap.get(asin);

        if (!live) {
          // Product not returned — might be unavailable
          if (deal.available) {
            deal.available = false;
            deal.last_updated = new Date().toISOString();
            changes.push({
              name: deal.name,
              asin,
              type: 'unavailable',
              detail: 'Product no longer returned by API',
            });
            updated++;
          } else {
            unchanged++;
          }
          continue;
        }

        const oldPrice = deal.sale_price;
        const newPrice = live.price || oldPrice;
        const oldOriginal = deal.original_price;
        const newOriginal = live.original_price || oldOriginal;

        const priceChanged = newPrice !== oldPrice;
        const originalChanged = newOriginal !== oldOriginal;

        if (priceChanged || originalChanged) {
          changes.push({
            name: deal.name,
            asin,
            type: 'price',
            detail: `${fmt(oldPrice)} → ${fmt(newPrice)}` +
              (originalChanged ? ` (MRP: ${fmt(oldOriginal)} → ${fmt(newOriginal)})` : ''),
          });
        }

        deal.sale_price = newPrice;
        deal.original_price = newOriginal;
        deal.available = true;
        deal.last_updated = new Date().toISOString();

        if (live.rating) deal.rating = live.rating;
        if (live.review_count) deal.reviews = live.review_count;

        priceChanged || originalChanged ? updated++ : unchanged++;
      }
    } catch (err) {
      console.log(`    ❌  Request failed: ${err.message}`);
      batch.forEach((asin) => errors.push({ asin, error: err.message }));
      failed += batch.length;
    }

    // Wait between batches to respect rate limits
    if (b < batches.length - 1) {
      console.log(`    ⏳  Waiting ${DELAY_BETWEEN_BATCHES_MS}ms before next batch...`);
      await sleep(DELAY_BETWEEN_BATCHES_MS);
    }
  }

  // 5. Write updated deals.json
  try {
    fs.writeFileSync(DEALS_PATH, JSON.stringify(deals, null, 2) + '\n', 'utf-8');
    console.log(`\n💾  deals.json written successfully.`);
  } catch (err) {
    console.error('\n❌  Failed to write deals.json:', err.message);
    process.exit(1);
  }

  // 6. Print summary
  console.log('\n' + '═'.repeat(50));
  console.log('📊  UPDATE SUMMARY');
  console.log('═'.repeat(50));
  console.log(`  Total products : ${deals.length}`);
  console.log(`  Updated        : ${updated}`);
  console.log(`  Unchanged      : ${unchanged}`);
  console.log(`  Failed         : ${failed}`);

  if (changes.length > 0) {
    console.log('\n📈  CHANGES:');
    for (const c of changes) {
      const icon = c.type === 'unavailable' ? '🔴' : '💰';
      console.log(`  ${icon}  [${c.asin}] ${c.name}`);
      console.log(`       ${c.detail}`);
    }
  }

  if (errors.length > 0) {
    console.log('\n⚠️  ERRORS:');
    for (const e of errors) {
      console.log(`  ❌  [${e.asin}] ${e.error}`);
    }
  }

  console.log('\n' + '─'.repeat(50));
  console.log(`✅  Done at ${new Date().toLocaleString('en-IN')}\n`);

  // Exit with error code if all failed
  if (failed === allAsins.length) {
    process.exit(2);
  }
}

main().catch((err) => {
  console.error('❌  Fatal error:', err);
  process.exit(1);
});
