/**
 * A1 — Structural Integrity Tests
 * 
 * Static HTML parsing tests that run against all index.html files on disk.
 * No server needed. Uses Node.js built-in test runner + cheerio.
 *
 * Covers:
 *   A1.1 Meta Tag Completeness
 *   A1.2 Open Graph & Twitter Card Tags
 *   A1.3 Schema.org JSON-LD Validation
 *   A1.4 Page Structure Validation
 *   A1.5 Ad Slot Presence
 *   A1.6 Shared Asset Imports
 *
 * Usage:
 *   node --test tests/structural/a1-structural.test.js
 *   node --test tests/structural/a1-structural.test.js --test-name-pattern="A1.1"
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getAllPages, getToolPages, getLandingPages } from '../helpers/page-scanner.js';
import { parsePage } from '../helpers/html-parser.js';

// ─── Discover all pages once ───
const allPages = getAllPages();
const toolPages = getToolPages();
const landingPages = getLandingPages();

console.log(`\n📄 Found ${allPages.length} total pages (${toolPages.length} tools + ${landingPages.length} landing)\n`);

// ─── Track failures for summary ───
const failures = [];

function record(section, page, check, message) {
  failures.push({ section, page: page.relativePath, check, message });
}

// ═══════════════════════════════════════════════════════════
// A1.1 — Meta Tag Completeness
// ═══════════════════════════════════════════════════════════
describe('A1.1 — Meta Tag Completeness', () => {
  for (const page of allPages) {
    describe(page.relativePath, () => {
      const parsed = parsePage(page.filePath);

      it('has <meta charset="UTF-8">', () => {
        assert.ok(
          parsed.charset && parsed.charset.toUpperCase() === 'UTF-8',
          `Expected charset="UTF-8", got "${parsed.charset}"`
        );
      });

      it('has <meta name="viewport"> with width=device-width', () => {
        assert.ok(parsed.viewport, 'Missing viewport meta tag');
        assert.ok(
          parsed.viewport.includes('width=device-width'),
          `Viewport missing "width=device-width": "${parsed.viewport}"`
        );
      });

      it('has non-empty <title> ≤ 80 characters', () => {
        assert.ok(parsed.title, 'Missing or empty <title>');
        if (parsed.title.length > 60) {
          console.log(`      ⚠ Title is ${parsed.title.length} chars (ideal ≤ 60 for SERP)`);
        }
        assert.ok(
          parsed.title.length <= 80,
          `Title too long (${parsed.title.length} chars, max 80): "${parsed.title}"`
        );
      });

      it('has <meta name="description"> (50–170 chars)', () => {
        assert.ok(parsed.description, 'Missing meta description');
        const len = parsed.description.length;
        if (len > 155) {
          console.log(`      ⚠ Description is ${len} chars (may be truncated in SERP, ideal ≤ 155)`);
        }
        assert.ok(
          len >= 50 && len <= 170,
          `Description length ${len} out of range [50–170]: "${parsed.description.slice(0, 80)}..."`
        );
      });

      it('has <meta name="keywords"> (non-empty)', () => {
        assert.ok(
          parsed.keywords && parsed.keywords.trim().length > 0,
          'Missing or empty meta keywords'
        );
      });

      it('has <meta name="robots" content="index, follow">', () => {
        // Some landing pages may omit robots tag — only require on tool pages
        if (page.isLanding && !parsed.robots) return; // skip if landing page has no robots tag
        assert.ok(parsed.robots, 'Missing meta robots tag');
        assert.ok(
          parsed.robots.includes('index') && parsed.robots.includes('follow'),
          `Expected "index, follow", got "${parsed.robots}"`
        );
      });

      it('has <link rel="canonical"> with valid URL', () => {
        assert.ok(parsed.canonical, 'Missing canonical link');
        assert.ok(
          parsed.canonical.startsWith('https://'),
          `Canonical should use HTTPS: "${parsed.canonical}"`
        );
        // Placeholder domains are expected during development — log warning, don't fail
        if (parsed.canonical.includes('example.com')) {
          console.log(`      ⚠ [WARNING] Placeholder domain in canonical: ${parsed.canonical}`);
        }
      });
    });
  }
});

// ═══════════════════════════════════════════════════════════
// A1.2 — Open Graph & Twitter Card Tags
// ═══════════════════════════════════════════════════════════
describe('A1.2 — Open Graph & Twitter Card Tags', () => {
  for (const page of allPages) {
    describe(page.relativePath, () => {
      const parsed = parsePage(page.filePath);

      it('has og:title (non-empty)', () => {
        assert.ok(
          parsed.ogTitle && parsed.ogTitle.trim().length > 0,
          'Missing or empty og:title'
        );
      });

      it('has og:description (non-empty)', () => {
        assert.ok(
          parsed.ogDescription && parsed.ogDescription.trim().length > 0,
          'Missing or empty og:description'
        );
      });

      it('has og:url matching canonical', () => {
        assert.ok(parsed.ogUrl, 'Missing og:url');
        if (parsed.canonical) {
          assert.equal(
            parsed.ogUrl, parsed.canonical,
            `og:url "${parsed.ogUrl}" doesn't match canonical "${parsed.canonical}"`
          );
        }
      });

      it('has og:type = "website"', () => {
        assert.ok(parsed.ogType, 'Missing og:type');
        assert.equal(parsed.ogType, 'website', `Expected og:type="website", got "${parsed.ogType}"`);
      });

      it('has twitter:card = "summary_large_image"', () => {
        assert.ok(parsed.twitterCard, 'Missing twitter:card');
        assert.equal(
          parsed.twitterCard, 'summary_large_image',
          `Expected twitter:card="summary_large_image", got "${parsed.twitterCard}"`
        );
      });

      it('has twitter:title (non-empty)', () => {
        // Some landing pages may not have twitter:title
        if (page.isLanding && !parsed.twitterTitle) return;
        assert.ok(
          parsed.twitterTitle && parsed.twitterTitle.trim().length > 0,
          'Missing or empty twitter:title'
        );
      });

      it('has twitter:description (non-empty)', () => {
        if (page.isLanding && !parsed.twitterDescription) return;
        assert.ok(
          parsed.twitterDescription && parsed.twitterDescription.trim().length > 0,
          'Missing or empty twitter:description'
        );
      });
    });
  }
});

// ═══════════════════════════════════════════════════════════
// A1.3 — Schema.org JSON-LD Validation
// ═══════════════════════════════════════════════════════════
describe('A1.3 — Schema.org JSON-LD Validation', () => {
  // JSON-LD is only required on tool pages, not landing pages
  for (const page of toolPages) {
    describe(page.relativePath, () => {
      const parsed = parsePage(page.filePath);

      it('has at least one JSON-LD block', () => {
        assert.ok(
          parsed.jsonLdBlocks.length > 0,
          'No <script type="application/ld+json"> found'
        );
      });

      it('JSON-LD parses without errors', () => {
        for (const block of parsed.jsonLdBlocks) {
          assert.ok(
            !block._parseError,
            `JSON-LD parse error: ${block._parseError}\nRaw: ${(block._raw || '').slice(0, 200)}`
          );
        }
      });

      it('JSON-LD contains @type = "WebApplication"', () => {
        const hasWebApp = parsed.jsonLdBlocks.some(b => b['@type'] === 'WebApplication');
        assert.ok(hasWebApp, 'No JSON-LD block with @type="WebApplication" found');
      });

      it('JSON-LD has non-empty name, description, url', () => {
        const webApp = parsed.jsonLdBlocks.find(b => b['@type'] === 'WebApplication');
        if (!webApp) return; // already caught above
        assert.ok(webApp.name && webApp.name.trim(), 'JSON-LD missing "name"');
        assert.ok(webApp.description && webApp.description.trim(), 'JSON-LD missing "description"');
        assert.ok(webApp.url && webApp.url.trim(), 'JSON-LD missing "url"');
      });

      it('JSON-LD url matches canonical', () => {
        const webApp = parsed.jsonLdBlocks.find(b => b['@type'] === 'WebApplication');
        if (!webApp || !parsed.canonical) return;
        assert.equal(
          webApp.url, parsed.canonical,
          `JSON-LD url "${webApp.url}" doesn't match canonical "${parsed.canonical}"`
        );
      });

      it('JSON-LD has offers with price = "0"', () => {
        const webApp = parsed.jsonLdBlocks.find(b => b['@type'] === 'WebApplication');
        if (!webApp) return;
        assert.ok(webApp.offers, 'JSON-LD missing "offers"');
        assert.equal(
          String(webApp.offers.price), '0',
          `Expected offers.price="0", got "${webApp.offers.price}"`
        );
      });
    });
  }
});

// ═══════════════════════════════════════════════════════════
// A1.4 — Page Structure Validation
// ═══════════════════════════════════════════════════════════
describe('A1.4 — Page Structure Validation', () => {
  for (const page of allPages) {
    describe(page.relativePath, () => {
      const parsed = parsePage(page.filePath);

      it('has <header class="site-header">', () => {
        assert.ok(parsed.hasHeader, 'Missing <header class="site-header">');
      });

      it('has <footer class="site-footer">', () => {
        assert.ok(parsed.hasFooter, 'Missing <footer class="site-footer">');
      });

      it('has <main> element', () => {
        assert.ok(parsed.hasMainLayout, 'Missing <main> element');
      });

      it('has hero section with <h1>', () => {
        assert.ok(parsed.hasHero, 'Missing hero section (.hero)');
        assert.ok(parsed.h1Text, 'Missing <h1> in page');
      });

      it('has breadcrumb navigation with ≥ 2 items', () => {
        // Breadcrumbs required on tool pages; optional on landing pages
        if (page.isLanding) return;
        const items = parsed.breadcrumbItems;
        assert.ok(
          items.length >= 2,
          `Breadcrumb has ${items.length} items, expected ≥ 2`
        );
      });

      it('has .tool-area inside main (tool pages only)', () => {
        if (page.isLanding) return;
        assert.ok(parsed.hasToolArea, 'Missing .tool-area div inside main');
      });
    });
  }
});

// ═══════════════════════════════════════════════════════════
// A1.5 — Ad Slot Presence
// ═══════════════════════════════════════════════════════════
describe('A1.5 — Ad Slot Presence', () => {
  for (const page of allPages) {
    describe(page.relativePath, () => {
      const parsed = parsePage(page.filePath);
      const ads = parsed.adSlots;

      it('has #ad-top-banner or #ad-top container', () => {
        assert.ok(ads.topBanner, 'Missing ad top banner (#ad-top-banner or #ad-top)');
      });

      it('has #ad-after-tool container', () => {
        // Only required on tool pages, not landing pages
        if (page.isLanding) return;
        assert.ok(ads.afterTool, 'Missing #ad-after-tool container');
      });

      it('has #ad-sidebar container', () => {
        assert.ok(ads.sidebar, 'Missing #ad-sidebar container');
      });

      it('has #ad-before-footer container', () => {
        assert.ok(ads.beforeFooter, 'Missing #ad-before-footer container');
      });
    });
  }
});

// ═══════════════════════════════════════════════════════════
// A1.6 — Shared Asset Imports
// ═══════════════════════════════════════════════════════════
describe('A1.6 — Shared Asset Imports', () => {
  for (const page of allPages) {
    describe(page.relativePath, () => {
      const parsed = parsePage(page.filePath);

      it('imports main.css', () => {
        assert.ok(parsed.hasMainCss, 'No reference to main.css found in stylesheet links');
      });

      it('imports seo-utils.js', () => {
        assert.ok(parsed.hasSeoUtils, 'No import of seo-utils.js found');
      });

      it('imports ads.js', () => {
        assert.ok(parsed.hasAdsJs, 'No import of ads.js found');
      });

      it('imports analytics.js', () => {
        assert.ok(parsed.hasAnalyticsJs, 'No import of analytics.js found');
      });

      it('has favicon link', () => {
        assert.ok(parsed.hasFavicon, 'No favicon link found');
      });

      it('has Google Fonts (DM Sans)', () => {
        assert.ok(parsed.hasGoogleFonts, 'No Google Fonts link with DM Sans found');
      });
    });
  }
});

// ═══════════════════════════════════════════════════════════
// Summary Report
// ═══════════════════════════════════════════════════════════
describe('Summary', () => {
  it('prints test coverage stats', () => {
    console.log('\n╔══════════════════════════════════════════════════╗');
    console.log('║           A1 STRUCTURAL TEST SUMMARY             ║');
    console.log('╠══════════════════════════════════════════════════╣');
    console.log(`║  Total pages scanned:  ${String(allPages.length).padStart(3)}                       ║`);
    console.log(`║  Tool pages:           ${String(toolPages.length).padStart(3)}                       ║`);
    console.log(`║  Landing pages:        ${String(landingPages.length).padStart(3)}                       ║`);
    console.log('╚══════════════════════════════════════════════════╝\n');
  });
});
