/**
 * A4.1 — Lighthouse CI Performance Audit
 *
 * Runs Lighthouse on 10 representative pages and asserts minimum scores.
 * Requires a local HTTP server to be running (this script starts one).
 *
 * Thresholds (from TEST_PLAN.md):
 *   Performance  ≥ 90
 *   SEO          = 100
 *   Accessibility ≥ 90
 *   Best Practices ≥ 90
 *
 * Usage:
 *   node tests/performance/a4-lighthouse.js
 *   node tests/performance/a4-lighthouse.js --site=pdf-site
 *   node tests/performance/a4-lighthouse.js --url=calc-site/emi/index.html
 */

import { execSync, spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync, mkdirSync } from 'node:fs';
import http from 'node:http';
import fs from 'node:fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const SITES_DIR = path.join(ROOT, 'sites');
const RESULTS_DIR = path.join(ROOT, 'tests', 'performance', '.lighthouse-results');

// ─── Representative pages from TEST_PLAN.md section A4.1 ───
const REPRESENTATIVE_PAGES = [
  { site: 'calc-site',    tool: 'emi',                  file: 'calc-site/emi/index.html' },
  { site: 'dev-site',     tool: 'json-formatter',       file: 'dev-site/json-formatter/index.html' },
  { site: 'pdf-site',     tool: 'merger',               file: 'pdf-site/merger/index.html' },
  { site: 'img-site',     tool: 'compressor',           file: 'img-site/compressor/index.html' },
  { site: 'tools-site',   tool: 'qr',                   file: 'tools-site/qr/index.html' },
  { site: 'compare-site', tool: 'phones-under-20000',   file: 'compare-site/phones-under-20000/index.html' },
  { site: 'text-site',    tool: 'markdown-html',        file: 'text-site/markdown-html/index.html' },
  { site: 'math-site',    tool: 'scientific-calc',      file: 'math-site/scientific-calc/index.html' },
  { site: 'seo-site',     tool: 'meta-tag',             file: 'seo-site/meta-tag/index.html' },
  { site: 'specs-site',   tool: 'landing',              file: 'specs-site/index.html' },
];

// ─── Score thresholds ───
const THRESHOLDS = {
  performance: 0.9,
  accessibility: 0.9,
  'best-practices': 0.9,
  seo: 1.0,
};

// ─── CLI args ───
const args = process.argv.slice(2);
const siteFilter = args.find(a => a.startsWith('--site='))?.split('=')[1];
const urlFilter = args.find(a => a.startsWith('--url='))?.split('=')[1];
const skipServer = args.includes('--no-server');
const verbose = args.includes('--verbose');

// ─── Filter pages ───
let pagesToTest = REPRESENTATIVE_PAGES;
if (siteFilter) {
  pagesToTest = pagesToTest.filter(p => p.site === siteFilter);
  if (pagesToTest.length === 0) {
    console.error(`❌ No representative pages found for site: ${siteFilter}`);
    console.error(`   Available sites: ${[...new Set(REPRESENTATIVE_PAGES.map(p => p.site))].join(', ')}`);
    process.exit(1);
  }
}
if (urlFilter) {
  pagesToTest = REPRESENTATIVE_PAGES.filter(p => p.file.includes(urlFilter));
  if (pagesToTest.length === 0) {
    // Treat as a direct path relative to sites/
    pagesToTest = [{ site: 'custom', tool: 'custom', file: urlFilter }];
  }
}

// Verify all files exist
for (const p of pagesToTest) {
  const fullPath = path.join(SITES_DIR, p.file);
  if (!existsSync(fullPath)) {
    console.error(`❌ File not found: ${fullPath}`);
    process.exit(1);
  }
}

// ─── Minimal static file server ───
function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mimes = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.json': 'application/json',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.woff2': 'font/woff2',
    '.woff': 'font/woff',
    '.ico': 'image/x-icon',
  };
  return mimes[ext] || 'application/octet-stream';
}

function startServer(siteDir, port) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      let urlPath = req.url.split('?')[0];

      // Resolve index.html for directories
      if (urlPath.endsWith('/')) urlPath += 'index.html';

      const filePath = path.join(siteDir, urlPath);

      if (existsSync(filePath) && fs.statSync(filePath).isFile()) {
        res.writeHead(200, { 'Content-Type': getMimeType(filePath) });
        fs.createReadStream(filePath).pipe(res);
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
      }
    });

    server.listen(port, '127.0.0.1', () => {
      resolve(server);
    });

    server.on('error', reject);
  });
}

// ─── Lighthouse runner ───
async function runLighthouse(url, outputPath) {
  const lhciPath = path.join(ROOT, 'node_modules', '.bin', 'lhci');

  // Use lhci collect with a temp config
  const cmd = [
    'npx', 'lighthouse',
    url,
    '--output=json',
    `--output-path=${outputPath}`,
    '--chrome-flags="--headless --no-sandbox --disable-gpu"',
    '--only-categories=performance,accessibility,best-practices,seo',
    '--quiet',
  ].join(' ');

  try {
    execSync(cmd, {
      cwd: ROOT,
      encoding: 'utf-8',
      timeout: 120000,
      stdio: verbose ? 'inherit' : 'pipe',
    });
    return true;
  } catch (e) {
    // Lighthouse may exit non-zero if scores are low — the JSON is still produced
    if (existsSync(outputPath)) return true;
    console.error(`  ❌ Lighthouse failed for ${url}: ${e.message}`);
    return false;
  }
}

function readScores(jsonPath) {
  try {
    const data = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
    return {
      performance: data.categories?.performance?.score ?? null,
      accessibility: data.categories?.accessibility?.score ?? null,
      'best-practices': data.categories?.['best-practices']?.score ?? null,
      seo: data.categories?.seo?.score ?? null,
    };
  } catch (e) {
    return null;
  }
}

// ─── Main ───
async function main() {
  console.log('');
  console.log('╔══════════════════════════════════════════════════════════════╗');
  console.log('║         A4.1 — LIGHTHOUSE PERFORMANCE AUDIT                 ║');
  console.log('║         Testing representative pages against thresholds      ║');
  console.log('╚══════════════════════════════════════════════════════════════╝');
  console.log('');
  console.log(`  Pages to test: ${pagesToTest.length}`);
  console.log(`  Thresholds: Perf ≥ ${THRESHOLDS.performance * 100}, A11y ≥ ${THRESHOLDS.accessibility * 100}, BP ≥ ${THRESHOLDS['best-practices'] * 100}, SEO = ${THRESHOLDS.seo * 100}`);
  console.log('');

  // Ensure results directory exists
  mkdirSync(RESULTS_DIR, { recursive: true });

  // Group pages by site for serving
  const siteGroups = {};
  for (const p of pagesToTest) {
    if (!siteGroups[p.site]) siteGroups[p.site] = [];
    siteGroups[p.site].push(p);
  }

  const results = [];
  let basePort = 9222;

  for (const [siteName, pages] of Object.entries(siteGroups)) {
    const siteDir = path.join(SITES_DIR, siteName);
    const port = basePort++;

    let server = null;
    if (!skipServer) {
      try {
        server = await startServer(siteDir, port);
        console.log(`  🌐 Serving ${siteName} on http://127.0.0.1:${port}`);
      } catch (e) {
        console.error(`  ❌ Failed to start server for ${siteName}: ${e.message}`);
        for (const p of pages) {
          results.push({ ...p, scores: null, error: 'Server failed' });
        }
        continue;
      }
    }

    for (const page of pages) {
      const relativeTool = page.file.replace(`${siteName}/`, '');
      const url = `http://127.0.0.1:${port}/${relativeTool}`;
      const outputFile = path.join(RESULTS_DIR, `${siteName}--${page.tool}.json`);

      process.stdout.write(`  🔍 Testing ${page.file} ... `);

      const ok = await runLighthouse(url, outputFile);
      if (!ok) {
        results.push({ ...page, scores: null, error: 'Lighthouse error' });
        console.log('❌ ERROR');
        continue;
      }

      const scores = readScores(outputFile);
      if (!scores) {
        results.push({ ...page, scores: null, error: 'Could not read results' });
        console.log('❌ NO RESULTS');
        continue;
      }

      results.push({ ...page, scores, error: null });

      // Quick inline result
      const perf = scores.performance !== null ? Math.round(scores.performance * 100) : '?';
      const a11y = scores.accessibility !== null ? Math.round(scores.accessibility * 100) : '?';
      const bp = scores['best-practices'] !== null ? Math.round(scores['best-practices'] * 100) : '?';
      const seo = scores.seo !== null ? Math.round(scores.seo * 100) : '?';
      console.log(`Perf: ${perf} | A11y: ${a11y} | BP: ${bp} | SEO: ${seo}`);
    }

    if (server) {
      server.close();
    }
  }

  // ─── Summary Table ───
  console.log('');
  console.log('┌────────────────────────────────────────┬──────┬──────┬──────┬──────┬────────┐');
  console.log('│ Page                                   │ Perf │ A11y │  BP  │ SEO  │ Status │');
  console.log('├────────────────────────────────────────┼──────┼──────┼──────┼──────┼────────┤');

  let totalPass = 0;
  let totalFail = 0;

  for (const r of results) {
    const label = r.file.padEnd(39).slice(0, 39);

    if (r.error) {
      console.log(`│ ${label}│  --  │  --  │  --  │  --  │  ❌   │`);
      totalFail++;
      continue;
    }

    const perf = r.scores.performance !== null ? Math.round(r.scores.performance * 100) : '--';
    const a11y = r.scores.accessibility !== null ? Math.round(r.scores.accessibility * 100) : '--';
    const bp = r.scores['best-practices'] !== null ? Math.round(r.scores['best-practices'] * 100) : '--';
    const seo = r.scores.seo !== null ? Math.round(r.scores.seo * 100) : '--';

    const passes =
      (r.scores.performance === null || r.scores.performance >= THRESHOLDS.performance) &&
      (r.scores.accessibility === null || r.scores.accessibility >= THRESHOLDS.accessibility) &&
      (r.scores['best-practices'] === null || r.scores['best-practices'] >= THRESHOLDS['best-practices']) &&
      (r.scores.seo === null || r.scores.seo >= THRESHOLDS.seo);

    const status = passes ? '  ✅  ' : '  ❌  ';
    if (passes) totalPass++;
    else totalFail++;

    const fmtScore = (s) => String(s).padStart(3).padEnd(4);

    console.log(`│ ${label}│ ${fmtScore(perf)} │ ${fmtScore(a11y)} │ ${fmtScore(bp)} │ ${fmtScore(seo)} │${status} │`);
  }

  console.log('├────────────────────────────────────────┼──────┼──────┼──────┼──────┼────────┤');
  const totalStatus = totalFail === 0 ? '  ✅  ' : '  ⚠️  ';
  console.log(`│ ${'TOTAL'.padEnd(39)}│      │      │      │      │${totalStatus} │`);
  console.log(`│ ${''.padEnd(39)}│ ${String(totalPass).padStart(3)}P │      │      │ ${String(totalFail).padStart(3)}F │       │`);
  console.log('└────────────────────────────────────────┴──────┴──────┴──────┴──────┴────────┘');
  console.log('');

  // ─── Failures detail ───
  const failing = results.filter(r => {
    if (r.error) return true;
    if (!r.scores) return true;
    return (
      (r.scores.performance !== null && r.scores.performance < THRESHOLDS.performance) ||
      (r.scores.accessibility !== null && r.scores.accessibility < THRESHOLDS.accessibility) ||
      (r.scores['best-practices'] !== null && r.scores['best-practices'] < THRESHOLDS['best-practices']) ||
      (r.scores.seo !== null && r.scores.seo < THRESHOLDS.seo)
    );
  });

  if (failing.length > 0) {
    console.log('⚠ Failing pages:');
    for (const f of failing) {
      if (f.error) {
        console.log(`  ❌ ${f.file}: ${f.error}`);
      } else {
        const issues = [];
        if (f.scores.performance < THRESHOLDS.performance)
          issues.push(`Perf ${Math.round(f.scores.performance * 100)} < ${THRESHOLDS.performance * 100}`);
        if (f.scores.accessibility < THRESHOLDS.accessibility)
          issues.push(`A11y ${Math.round(f.scores.accessibility * 100)} < ${THRESHOLDS.accessibility * 100}`);
        if (f.scores['best-practices'] < THRESHOLDS['best-practices'])
          issues.push(`BP ${Math.round(f.scores['best-practices'] * 100)} < ${THRESHOLDS['best-practices'] * 100}`);
        if (f.scores.seo < THRESHOLDS.seo)
          issues.push(`SEO ${Math.round(f.scores.seo * 100)} < ${THRESHOLDS.seo * 100}`);
        console.log(`  ❌ ${f.file}: ${issues.join(', ')}`);
      }
    }
    console.log('');
    console.log(`  Full reports in: ${RESULTS_DIR}/`);
  }

  console.log('');
  process.exit(totalFail > 0 ? 1 : 0);
}

main().catch(e => {
  console.error('Fatal error:', e);
  process.exit(1);
});
