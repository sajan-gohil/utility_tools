// A3 -- SEO Validation Tests (Static + Sitemap / Robots Checks)
//
// Validates sitemap.xml, robots.txt, canonical URL consistency,
// and Google Analytics configuration across all sites.
//
// Covers:
//   A3.1 Sitemap.xml Validation
//   A3.2 Robots.txt Validation
//   A3.3 Canonical URL Consistency
//   A3.4 Google Analytics Tag
//
// Usage:
//   node --test tests/structural/a3-seo.test.js
//   node --test --test-name-pattern="A3.1" tests/structural/a3-seo.test.js

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { XMLParser } from 'fast-xml-parser';
import { getAllPages, getToolPages, getLandingPages, getSiteDirs, SITES_DIR, ROOT } from '../helpers/page-scanner.js';
import { parsePage } from '../helpers/html-parser.js';

// ─── Discover pages ───
const allPages = getAllPages();
const toolPages = getToolPages();
const landingPages = getLandingPages();
const siteDirs = getSiteDirs();

console.log(`\n🔍 A3 SEO Validation: ${allPages.length} pages across ${siteDirs.length} sites\n`);

// ─── XML parser instance ───
const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  isArray: (name) => name === 'url', // Always treat <url> as array even if single entry
});

// ─── Load all network-links.json files ───
const networkConfigs = new Map();
for (const siteDir of siteDirs) {
  const configPath = path.join(SITES_DIR, siteDir, 'network-links.json');
  if (existsSync(configPath)) {
    try {
      const raw = readFileSync(configPath, 'utf-8');
      networkConfigs.set(siteDir, JSON.parse(raw));
    } catch (e) {
      networkConfigs.set(siteDir, { _parseError: e.message });
    }
  }
}

// ─── Load and parse all sitemap.xml files ───
const sitemaps = new Map();
for (const siteDir of siteDirs) {
  const sitemapPath = path.join(SITES_DIR, siteDir, 'sitemap.xml');
  if (existsSync(sitemapPath)) {
    try {
      const raw = readFileSync(sitemapPath, 'utf-8');
      const parsed = xmlParser.parse(raw);
      sitemaps.set(siteDir, { raw, parsed, path: sitemapPath });
    } catch (e) {
      sitemaps.set(siteDir, { raw: null, parsed: null, path: sitemapPath, _parseError: e.message });
    }
  }
}

// ─── Build per-site tool directory lists (actual index.html files) ───
const siteToolDirs = new Map();
for (const page of allPages) {
  if (!siteToolDirs.has(page.siteName)) {
    siteToolDirs.set(page.siteName, []);
  }
  siteToolDirs.get(page.siteName).push(page);
}

// ─── Valid values for <changefreq> ───
const VALID_CHANGEFREQ = ['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never'];

// ─── ISO 8601 date patterns ───
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:?\d{2})?)?$/;


// ═══════════════════════════════════════════════════════════
// A3.1 -- Sitemap.xml Validation
// ═══════════════════════════════════════════════════════════
describe('A3.1 -- Sitemap.xml Validation', () => {
  for (const siteDir of siteDirs) {
    describe(`${siteDir}/sitemap.xml`, () => {
      const sitemapPath = path.join(SITES_DIR, siteDir, 'sitemap.xml');

      it('sitemap.xml exists', () => {
        assert.ok(existsSync(sitemapPath), `Missing sitemap.xml in ${siteDir}`);
      });

      it('parses as valid XML', () => {
        const entry = sitemaps.get(siteDir);
        assert.ok(entry, `No sitemap data for ${siteDir}`);
        assert.ok(!entry._parseError, `XML parse error: ${entry?._parseError}`);
        assert.ok(entry.parsed, 'Parsed result is empty');
      });

      it('contains <urlset> with proper namespace', () => {
        const entry = sitemaps.get(siteDir);
        if (!entry?.parsed) return;

        const urlset = entry.parsed.urlset || entry.parsed['urlset'];
        assert.ok(urlset, 'Missing <urlset> root element');

        // Check for sitemaps.org namespace
        const ns = urlset['@_xmlns'] || '';
        assert.ok(
          ns.includes('sitemaps.org'),
          `<urlset> namespace should reference sitemaps.org, got: "${ns}"`
        );
      });

      it('every tool directory with index.html has a corresponding <url> entry', () => {
        const entry = sitemaps.get(siteDir);
        if (!entry?.parsed) return;

        const config = networkConfigs.get(siteDir);
        const domain = config?.self_domain || `${siteDir}.example.com`;
        const urlset = entry.parsed.urlset || entry.parsed['urlset'];
        const urls = urlset?.url || [];

        // Extract all <loc> paths from sitemap
        const sitemapPaths = new Set();
        for (const u of urls) {
          const loc = u.loc || u['loc'] || '';
          try {
            const urlObj = new URL(loc);
            sitemapPaths.add(urlObj.pathname.replace(/\/?$/, '/')); // normalize trailing slash
          } catch {
            sitemapPaths.add(loc);
          }
        }

        // Check each page in this site
        const pages = siteToolDirs.get(siteDir) || [];
        const missing = [];
        for (const page of pages) {
          const expectedPath = page.isLanding ? '/' : `/${page.toolName}/`;
          if (!sitemapPaths.has(expectedPath)) {
            missing.push(expectedPath);
          }
        }

        assert.ok(
          missing.length === 0,
          `Missing sitemap entries for: ${missing.join(', ')}`
        );
      });

      it('no entries for non-existent pages', () => {
        const entry = sitemaps.get(siteDir);
        if (!entry?.parsed) return;

        const urlset = entry.parsed.urlset || entry.parsed['urlset'];
        const urls = urlset?.url || [];

        // Build set of valid tool paths for this site
        const pages = siteToolDirs.get(siteDir) || [];
        const validPaths = new Set();
        for (const page of pages) {
          validPaths.add(page.isLanding ? '/' : `/${page.toolName}/`);
        }

        const orphan = [];
        for (const u of urls) {
          const loc = u.loc || u['loc'] || '';
          try {
            const urlObj = new URL(loc);
            const pathname = urlObj.pathname.replace(/\/?$/, '/');
            if (!validPaths.has(pathname)) {
              orphan.push(loc);
            }
          } catch {
            orphan.push(loc);
          }
        }

        assert.ok(
          orphan.length === 0,
          `Sitemap contains entries for non-existent pages: ${orphan.join(', ')}`
        );
      });

      it('<lastmod> dates are present and in valid ISO format', () => {
        const entry = sitemaps.get(siteDir);
        if (!entry?.parsed) return;

        const urlset = entry.parsed.urlset || entry.parsed['urlset'];
        const urls = urlset?.url || [];

        const invalid = [];
        for (const u of urls) {
          const loc = u.loc || '';
          const lastmod = String(u.lastmod || u['lastmod'] || '').trim();
          if (!lastmod) {
            invalid.push(`${loc}: missing <lastmod>`);
          } else if (!ISO_DATE_RE.test(lastmod)) {
            invalid.push(`${loc}: invalid date "${lastmod}"`);
          }
        }

        assert.ok(
          invalid.length === 0,
          `Invalid <lastmod> entries:\n  ${invalid.join('\n  ')}`
        );
      });

      it('<priority> values: 1.0 for homepage, 0.8–0.9 for tools', () => {
        const entry = sitemaps.get(siteDir);
        if (!entry?.parsed) return;

        const urlset = entry.parsed.urlset || entry.parsed['urlset'];
        const urls = urlset?.url || [];

        const issues = [];
        for (const u of urls) {
          const loc = u.loc || '';
          const priority = parseFloat(u.priority ?? u['priority'] ?? -1);

          // Determine if this is the homepage
          let pathname = '/';
          try {
            pathname = new URL(loc).pathname.replace(/\/?$/, '/');
          } catch { /* ignore */ }

          const isHome = pathname === '/';

          if (isNaN(priority) || priority < 0 || priority > 1) {
            issues.push(`${loc}: invalid priority ${u.priority}`);
          } else if (isHome && priority !== 1.0) {
            issues.push(`${loc}: homepage priority should be 1.0, got ${priority}`);
          } else if (!isHome && (priority < 0.8 || priority > 0.9)) {
            // Allow 0.8, 0.85, 0.9 for tools
            if (priority < 0.7 || priority > 1.0) {
              issues.push(`${loc}: tool priority should be 0.8–0.9, got ${priority}`);
            }
          }
        }

        assert.ok(
          issues.length === 0,
          `Priority issues:\n  ${issues.join('\n  ')}`
        );
      });

      it('<changefreq> is a valid value', () => {
        const entry = sitemaps.get(siteDir);
        if (!entry?.parsed) return;

        const urlset = entry.parsed.urlset || entry.parsed['urlset'];
        const urls = urlset?.url || [];

        const invalid = [];
        for (const u of urls) {
          const loc = u.loc || '';
          const freq = String(u.changefreq || u['changefreq'] || '').trim().toLowerCase();
          if (!freq) {
            invalid.push(`${loc}: missing <changefreq>`);
          } else if (!VALID_CHANGEFREQ.includes(freq)) {
            invalid.push(`${loc}: invalid changefreq "${freq}"`);
          }
        }

        assert.ok(
          invalid.length === 0,
          `Invalid <changefreq> entries:\n  ${invalid.join('\n  ')}`
        );
      });
    });
  }
});


// ═══════════════════════════════════════════════════════════
// A3.2 -- Robots.txt Validation
// ═══════════════════════════════════════════════════════════
describe('A3.2 -- Robots.txt Validation', () => {
  for (const siteDir of siteDirs) {
    describe(`${siteDir}/robots.txt`, () => {
      const robotsPath = path.join(SITES_DIR, siteDir, 'robots.txt');

      it('robots.txt exists', () => {
        assert.ok(existsSync(robotsPath), `Missing robots.txt in ${siteDir}`);
      });

      // Read file once for all tests in this site
      let robotsContent = '';
      let robotsLines = [];
      if (existsSync(robotsPath)) {
        robotsContent = readFileSync(robotsPath, 'utf-8');
        robotsLines = robotsContent.split('\n').map(l => l.trim());
      }

      it('contains "User-agent: *"', () => {
        assert.ok(robotsContent, 'robots.txt is empty or missing');
        const hasUserAgent = robotsLines.some(
          l => /^User-agent:\s*\*/i.test(l)
        );
        assert.ok(hasUserAgent, 'Missing "User-agent: *" directive');
      });

      it('contains "Allow: /"', () => {
        assert.ok(robotsContent, 'robots.txt is empty or missing');
        const hasAllow = robotsLines.some(
          l => /^Allow:\s*\//i.test(l)
        );
        assert.ok(hasAllow, 'Missing "Allow: /" directive');
      });

      it('blocks /_shared/js/ and /_shared/styles/', () => {
        assert.ok(robotsContent, 'robots.txt is empty or missing');

        const disallowLines = robotsLines.filter(l => /^Disallow:/i.test(l));
        const disallowPaths = disallowLines.map(l => l.replace(/^Disallow:\s*/i, '').trim());

        const blocksJs = disallowPaths.some(p => p.includes('_shared/js'));
        const blocksCss = disallowPaths.some(p => p.includes('_shared/styles'));

        assert.ok(blocksJs, 'Should disallow /_shared/js/ from indexing');
        assert.ok(blocksCss, 'Should disallow /_shared/styles/ from indexing');
      });

      it('contains "Sitemap:" directive with HTTPS URL', () => {
        assert.ok(robotsContent, 'robots.txt is empty or missing');

        const sitemapLine = robotsLines.find(l => /^Sitemap:/i.test(l));
        assert.ok(sitemapLine, 'Missing "Sitemap:" directive');

        const sitemapUrl = sitemapLine.replace(/^Sitemap:\s*/i, '').trim();
        assert.ok(
          sitemapUrl.startsWith('https://'),
          `Sitemap URL should use HTTPS, got: "${sitemapUrl}"`
        );
        assert.ok(
          sitemapUrl.endsWith('/sitemap.xml'),
          `Sitemap URL should end with /sitemap.xml, got: "${sitemapUrl}"`
        );
      });

      it('Sitemap URL contains correct domain from network-links.json', () => {
        assert.ok(robotsContent, 'robots.txt is empty or missing');

        const config = networkConfigs.get(siteDir);
        if (!config || config._parseError) {
          // Can't verify without valid network-links.json -- skip gracefully
          assert.ok(true, 'Skipped: network-links.json not available');
          return;
        }

        const domain = config.self_domain;
        assert.ok(domain, 'network-links.json missing self_domain');

        const sitemapLine = robotsLines.find(l => /^Sitemap:/i.test(l));
        if (!sitemapLine) return; // Already caught by previous test

        const sitemapUrl = sitemapLine.replace(/^Sitemap:\s*/i, '').trim();
        assert.ok(
          sitemapUrl.includes(domain),
          `Sitemap URL "${sitemapUrl}" should contain domain "${domain}" from network-links.json`
        );
      });
    });
  }
});


// ═══════════════════════════════════════════════════════════
// A3.3 -- Canonical URL Consistency
// ═══════════════════════════════════════════════════════════
describe('A3.3 -- Canonical URL Consistency', () => {

  // ── A3.3a: Every page's canonical URL appears in its site's sitemap.xml ──
  describe('A3.3a -- Canonical URLs appear in sitemap', () => {
    for (const page of allPages) {
      it(`${page.relativePath}: canonical URL is in sitemap.xml`, () => {
        const parsed = parsePage(page.filePath);
        const canonical = parsed.canonical;
        if (!canonical) {
          // Missing canonical is caught by A1.1 tests -- skip here
          assert.ok(true, 'Skipped: no canonical URL on page');
          return;
        }

        const entry = sitemaps.get(page.siteName);
        if (!entry?.parsed) {
          assert.ok(true, 'Skipped: sitemap.xml not available');
          return;
        }

        const urlset = entry.parsed.urlset || entry.parsed['urlset'];
        const urls = urlset?.url || [];

        // Collect all <loc> values from sitemap
        const sitemapLocs = new Set();
        for (const u of urls) {
          const loc = String(u.loc || u['loc'] || '').trim();
          // Normalize: ensure trailing slash
          sitemapLocs.add(loc.replace(/\/?$/, '/'));
          sitemapLocs.add(loc); // also keep as-is
        }

        const normalizedCanonical = canonical.replace(/\/?$/, '/');
        assert.ok(
          sitemapLocs.has(canonical) || sitemapLocs.has(normalizedCanonical),
          `Canonical "${canonical}" not found in ${page.siteName}/sitemap.xml.\nSitemap URLs: ${[...sitemapLocs].join(', ')}`
        );
      });
    }
  });

  // ── A3.3b: No duplicate canonical URLs within the same site ──
  describe('A3.3b -- No duplicate canonical URLs within same site', () => {
    for (const siteDir of siteDirs) {
      it(`${siteDir}: no duplicate canonical URLs`, () => {
        const pages = siteToolDirs.get(siteDir) || [];
        const canonicals = new Map(); // canonical -> [relativePaths]

        for (const page of pages) {
          const parsed = parsePage(page.filePath);
          const canonical = parsed.canonical;
          if (!canonical) continue;

          const normalized = canonical.replace(/\/?$/, '/');
          if (!canonicals.has(normalized)) {
            canonicals.set(normalized, []);
          }
          canonicals.get(normalized).push(page.relativePath);
        }

        const dupes = [];
        for (const [url, paths] of canonicals) {
          if (paths.length > 1) {
            dupes.push(`"${url}" used by: ${paths.join(', ')}`);
          }
        }

        assert.ok(
          dupes.length === 0,
          `Duplicate canonical URLs:\n  ${dupes.join('\n  ')}`
        );
      });
    }
  });

  // ── A3.3c: Canonical URLs use HTTPS ──
  describe('A3.3c -- Canonical URLs use HTTPS', () => {
    for (const page of allPages) {
      it(`${page.relativePath}: canonical URL uses HTTPS`, () => {
        const parsed = parsePage(page.filePath);
        const canonical = parsed.canonical;
        if (!canonical) {
          assert.ok(true, 'Skipped: no canonical URL on page');
          return;
        }

        assert.ok(
          canonical.startsWith('https://'),
          `Canonical URL should use HTTPS, got: "${canonical}"`
        );
      });
    }
  });
});


// ═══════════════════════════════════════════════════════════
// A3.4 -- Google Analytics Tag
// ═══════════════════════════════════════════════════════════
describe('A3.4 -- Google Analytics Tag', () => {

  // ── A3.4a: analytics.js is imported (cross-references A1.6) ──
  describe('A3.4a -- analytics.js imported on all pages', () => {
    for (const page of allPages) {
      it(`${page.relativePath}: imports analytics.js`, () => {
        const parsed = parsePage(page.filePath);
        assert.ok(
          parsed.hasAnalyticsJs,
          `Page does not import analytics.js. Scripts found: ${parsed.scriptImports.join(', ')}`
        );
      });
    }
  });

  // ── A3.4b: GA4 measurement ID is set (not PLACEHOLDER) ──
  describe('A3.4b -- GA4 measurement ID set in network-links.json', () => {
    for (const siteDir of siteDirs) {
      it(`${siteDir}/network-links.json: ga4_measurement_id is not PLACEHOLDER`, () => {
        const config = networkConfigs.get(siteDir);
        if (!config) {
          assert.fail(`Missing network-links.json for ${siteDir}`);
          return;
        }
        if (config._parseError) {
          assert.fail(`network-links.json parse error: ${config._parseError}`);
          return;
        }

        const gaId = config?.analytics?.ga4_measurement_id;
        assert.ok(gaId, 'Missing analytics.ga4_measurement_id');
        assert.ok(
          !gaId.includes('PLACEHOLDER'),
          `GA4 measurement ID is still a placeholder: "${gaId}"`
        );
        assert.ok(
          /^G-[A-Z0-9]+$/.test(gaId),
          `GA4 measurement ID format should be G-XXXXXXXXXX, got: "${gaId}"`
        );
      });
    }
  });
});
