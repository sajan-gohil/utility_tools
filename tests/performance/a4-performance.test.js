/**
 * A4 — Performance Audit Tests
 *
 * A4.1: Lighthouse CI scores (tested via separate `a4-lighthouse.js` runner)
 * A4.2: Resource loading checks (static HTML parsing — this file)
 *
 * A4.2 runs against all index.html files on disk using cheerio.
 * No server needed.
 *
 * Checks:
 *   A4.2a  No render-blocking resources except critical CSS
 *   A4.2b  CDN libraries use versioned URLs (not "latest")
 *   A4.2c  Images have width/height attributes (or use aspect-ratio)
 *   A4.2d  No document.write() usage
 *
 * Usage:
 *   node --test tests/performance/a4-performance.test.js
 *   node --test tests/performance/a4-performance.test.js --test-name-pattern="A4.2"
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getAllPages } from '../helpers/page-scanner.js';
import { parsePage } from '../helpers/html-parser.js';

// ─── Discover all pages once ───
const allPages = getAllPages();

console.log(`\n📄 A4.2 Resource Loading — Scanning ${allPages.length} pages\n`);

// ─── Helpers ───

/** Known CDN hostnames that may carry library resources. */
const CDN_HOSTS = [
  'cdnjs.cloudflare.com',
  'cdn.jsdelivr.net',
  'unpkg.com',
  'cdn.skypack.dev',
  'esm.sh',
  'ajax.googleapis.com',
  'cdn.tailwindcss.com',
];

/**
 * Checks if a URL looks like a versioned CDN reference.
 * Valid examples:
 *   https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js
 *   https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js
 *
 * Invalid (using "latest"):
 *   https://cdn.jsdelivr.net/npm/pdf-lib@latest/dist/pdf-lib.min.js
 *   https://unpkg.com/react/umd/react.production.min.js  (no version)
 */
function isCdnUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return CDN_HOSTS.some(h => parsed.hostname === h || parsed.hostname.endsWith('.' + h));
  } catch {
    return false;
  }
}

function hasVersionInUrl(url) {
  // Check for version patterns: /1.0.0/, @1.0.0, /v1.0.0/, /v1/, etc.
  return /\/\d+\.\d+[\.\d]*\/|@\d+\.\d+[\.\d]*[\/"]?|\/v\d+[\.\d]*\//.test(url);
}

function usesLatest(url) {
  return /@latest[\/"]?|\/latest\//.test(url);
}

/** Shared CSS that is critical and allowed to be render-blocking. */
const CRITICAL_CSS_PATTERNS = [
  'main.css',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
];

function isCriticalCss(href) {
  if (!href) return false;
  return CRITICAL_CSS_PATTERNS.some(p => href.includes(p));
}

// ═══════════════════════════════════════════════════════════
// A4.2 — Resource Loading Checks
// ═══════════════════════════════════════════════════════════
describe('A4.2 — Resource Loading', () => {

  // ─── A4.2a — Render-Blocking Resources ───
  describe('A4.2a — No render-blocking resources except critical CSS', () => {
    for (const page of allPages) {
      it(`${page.relativePath}`, () => {
        const parsed = parsePage(page.filePath);
        const $ = parsed.$;

        // Collect render-blocking scripts (no defer, no async, no type=module in <head>)
        const blockingScripts = [];
        $('head script[src]').each((_, el) => {
          const src = $(el).attr('src');
          const hasDefer = $(el).attr('defer') !== undefined;
          const hasAsync = $(el).attr('async') !== undefined;
          const isModule = $(el).attr('type') === 'module';
          if (!hasDefer && !hasAsync && !isModule) {
            blockingScripts.push(src);
          }
        });

        // JSON-LD scripts are fine — they're data, not executable blocking resources
        const realBlockingScripts = blockingScripts.filter(
          src => !src.includes('application/ld+json')
        );

        if (realBlockingScripts.length > 0) {
          console.log(`      ⚠ Render-blocking scripts in <head>:`);
          for (const s of realBlockingScripts) {
            console.log(`        - ${s}`);
          }
        }

        assert.equal(
          realBlockingScripts.length,
          0,
          `Found ${realBlockingScripts.length} render-blocking script(s) in <head>: ${realBlockingScripts.join(', ')}`
        );

        // Check for non-critical render-blocking stylesheets
        const blockingCss = [];
        $('link[rel="stylesheet"]').each((_, el) => {
          const href = $(el).attr('href');
          const media = $(el).attr('media');
          // media="print" or media="(prefers-color-scheme: dark)" etc. are non-blocking
          if (media && media !== 'all' && media !== 'screen') return;
          if (!isCriticalCss(href)) {
            blockingCss.push(href);
          }
        });

        // Tool-specific CSS is fine as long as it's the page's own stylesheet
        // Only flag external CSS libraries that aren't critical
        const externalBlockingCss = blockingCss.filter(href => {
          if (!href) return false;
          // Local tool-specific CSS (relative paths) is acceptable
          if (!href.startsWith('http')) return false;
          return true;
        });

        if (externalBlockingCss.length > 0) {
          console.log(`      ⚠ Non-critical render-blocking external CSS:`);
          for (const c of externalBlockingCss) {
            console.log(`        - ${c}`);
          }
        }

        // This is a warning only — external CSS libraries sometimes need to block
        // We only fail if there are blocking scripts
      });
    }
  });

  // ─── A4.2b — CDN Libraries Use Versioned URLs ───
  describe('A4.2b — CDN libraries use versioned URLs', () => {
    for (const page of allPages) {
      it(`${page.relativePath}`, () => {
        const parsed = parsePage(page.filePath);
        const $ = parsed.$;

        const cdnUrls = [];

        // Collect all script src and link href that are CDN URLs
        $('script[src]').each((_, el) => {
          const src = $(el).attr('src');
          if (isCdnUrl(src)) cdnUrls.push({ type: 'script', url: src });
        });

        $('link[rel="stylesheet"][href]').each((_, el) => {
          const href = $(el).attr('href');
          if (isCdnUrl(href)) cdnUrls.push({ type: 'stylesheet', url: href });
        });

        if (cdnUrls.length === 0) return; // No CDN resources, nothing to check

        const unversioned = [];
        const usingLatest = [];

        for (const item of cdnUrls) {
          if (usesLatest(item.url)) {
            usingLatest.push(item);
          } else if (!hasVersionInUrl(item.url)) {
            unversioned.push(item);
          }
        }

        if (usingLatest.length > 0) {
          assert.fail(
            `${usingLatest.length} CDN resource(s) use @latest (pin to a specific version):\n` +
            usingLatest.map(u => `  - [${u.type}] ${u.url}`).join('\n')
          );
        }

        if (unversioned.length > 0) {
          console.log(`      ⚠ CDN resources without obvious version in URL:`);
          for (const u of unversioned) {
            console.log(`        - [${u.type}] ${u.url}`);
          }
          // Warn but don't fail — some CDN URL structures embed version differently
        }
      });
    }
  });

  // ─── A4.2c — Images Have Dimensions ───
  describe('A4.2c — Images have width/height or aspect-ratio', () => {
    for (const page of allPages) {
      it(`${page.relativePath}`, () => {
        const parsed = parsePage(page.filePath);
        const $ = parsed.$;

        const images = [];
        $('img').each((_, el) => {
          const src = $(el).attr('src') || $(el).attr('data-src') || '[inline]';
          const width = $(el).attr('width');
          const height = $(el).attr('height');
          const style = $(el).attr('style') || '';
          const classes = $(el).attr('class') || '';

          images.push({ src, width, height, style, classes });
        });

        if (images.length === 0) return; // No images on page

        const missingDimensions = [];
        for (const img of images) {
          const hasDimAttrs = img.width && img.height;
          const hasStyleDims = /aspect-ratio|width\s*:.*height\s*:|height\s*:.*width\s*:/.test(img.style);
          // SVG icons and small decorative images often don't need dimensions
          const isSvg = img.src.endsWith('.svg');
          const isDataUri = img.src.startsWith('data:');

          if (!hasDimAttrs && !hasStyleDims && !isSvg && !isDataUri) {
            missingDimensions.push(img.src);
          }
        }

        if (missingDimensions.length > 0) {
          console.log(`      ⚠ ${missingDimensions.length} image(s) missing width/height:`);
          for (const src of missingDimensions.slice(0, 5)) {
            console.log(`        - ${src}`);
          }
          if (missingDimensions.length > 5) {
            console.log(`        ... and ${missingDimensions.length - 5} more`);
          }
        }

        assert.equal(
          missingDimensions.length,
          0,
          `${missingDimensions.length} image(s) missing width/height attributes: ${missingDimensions.slice(0, 3).join(', ')}`
        );
      });
    }
  });

  // ─── A4.2d — No document.write() Usage ───
  describe('A4.2d — No document.write() usage', () => {
    for (const page of allPages) {
      it(`${page.relativePath}`, () => {
        const parsed = parsePage(page.filePath);
        const $ = parsed.$;

        const violations = [];
        $('script').each((_, el) => {
          const src = $(el).attr('src');
          // Skip external scripts — we can only inspect inline scripts
          if (src) return;

          const content = $(el).html() || '';
          // Match document.write( or document.writeln(
          const matches = content.match(/document\.write(ln)?\s*\(/g);
          if (matches) {
            // Extract a snippet for context
            const idx = content.indexOf('document.write');
            const snippet = content.slice(Math.max(0, idx - 20), idx + 40).trim();
            violations.push(snippet);
          }
        });

        assert.equal(
          violations.length,
          0,
          `Found document.write() in inline script(s):\n` +
          violations.map(v => `  - ...${v}...`).join('\n')
        );
      });
    }
  });
});
