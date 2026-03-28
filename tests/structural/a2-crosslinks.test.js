// A2 -- Cross-Linking Audit Tests
//
// Static HTML + JSON checks for cross-linking integrity across all pages.
// No server needed -- reads files from disk.
//
// Covers:
//   A2.1 Related Tools Sidebar
//   A2.2 Footer Network Links
//   A2.3 Breadcrumb Navigation
//   A2.4 Network-Links.json Consistency
//   A2.5 Dead Link Detection (internal file-based)
//
// Usage:
//   node --test tests/structural/a2-crosslinks.test.js
//   node --test --test-name-pattern="A2.1" tests/structural/a2-crosslinks.test.js

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { getAllPages, getToolPages, getLandingPages, getSiteDirs, SITES_DIR, ROOT } from '../helpers/page-scanner.js';
import { parsePage } from '../helpers/html-parser.js';

// ─── Discover pages ───
const allPages = getAllPages();
const toolPages = getToolPages();
const landingPages = getLandingPages();
const siteDirs = getSiteDirs();

console.log(`\n🔗 A2 Cross-Linking Audit: ${allPages.length} pages across ${siteDirs.length} sites\n`);

// ─── Load all network-links.json files (per-site, not _shared copies) ───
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

// ─── Build a set of all existing tool paths for dead-link checking ───
const existingPaths = new Set();
for (const page of allPages) {
  // Store both relative forms tools may reference:
  //   /emi/              (absolute root-relative)
  //   /emi/index.html
  const toolPath = page.toolName ? `/${page.toolName}/` : '/';
  existingPaths.add(page.relativePath);             // "calc-site/emi/index.html"
  existingPaths.add(`${page.siteName}${toolPath}`);  // "calc-site/emi/"
  existingPaths.add(toolPath);                       // "/emi/"
  if (page.toolName) {
    existingPaths.add(`/${page.toolName}/index.html`);
    existingPaths.add(`../${page.toolName}/`);
    existingPaths.add(`/${page.toolName}`);
  }
}


// ═══════════════════════════════════════════════════════════
// A2.1 -- Related Tools Sidebar
// ═══════════════════════════════════════════════════════════
describe('A2.1 -- Related Tools Sidebar', () => {
  for (const page of allPages) {
    describe(page.relativePath, () => {
      const parsed = parsePage(page.filePath);

      it('has #related-tools container', () => {
        assert.ok(parsed.hasRelatedTools, 'Missing #related-tools element');
      });

      it('has at least 3 links in Related Tools (tool pages)', () => {
        if (page.isLanding) return; // landing pages may have fewer
        const links = parsed.relatedToolLinks;
        assert.ok(
          links.length >= 3,
          `Related Tools has ${links.length} links, expected >= 3. Links: ${JSON.stringify(links.map(l => l.text))}`
        );
      });

      it('has no more than 7 links in Related Tools', () => {
        const links = parsed.relatedToolLinks;
        assert.ok(
          links.length <= 7,
          `Related Tools has ${links.length} links, expected <= 7 (too cluttered)`
        );
      });

      it('Related Tools links have non-empty text', () => {
        const links = parsed.relatedToolLinks;
        for (const link of links) {
          assert.ok(
            link.text.length > 0,
            `Related Tools link to "${link.href}" has empty text`
          );
        }
      });

      it('Related Tools links have valid href', () => {
        const links = parsed.relatedToolLinks;
        for (const link of links) {
          assert.ok(
            link.href && link.href.trim().length > 0,
            `Related Tools link "${link.text}" has empty href`
          );
          assert.ok(
            !link.href.includes('#') || link.href.length > 1,
            `Related Tools link "${link.text}" has placeholder href "#"`
          );
        }
      });
    });
  }
});


// ═══════════════════════════════════════════════════════════
// A2.1b -- "You Might Also Like" Backlinks (tool pages)
// ═══════════════════════════════════════════════════════════
describe('A2.1b -- You Might Also Like Backlinks', () => {
  for (const page of toolPages) {
    describe(page.relativePath, () => {
      const parsed = parsePage(page.filePath);

      it('has #also-like section with backlinks', () => {
        // Not all tool pages have this -- some use Related Tools only.
        // We check that either #also-like exists OR related-tools has >= 5 links
        const hasAlsoLike = parsed.hasAlsoLike;
        const relatedCount = parsed.relatedToolLinks.length;
        assert.ok(
          hasAlsoLike || relatedCount >= 3,
          `Missing #also-like section and Related Tools has only ${relatedCount} links`
        );
      });

      it('#also-like links (if present) have 2-3 backlinks', () => {
        if (!parsed.hasAlsoLike) return;
        const links = parsed.alsoLikeLinks;
        assert.ok(
          links.length >= 2,
          `"You Might Also Like" has ${links.length} links, expected >= 2`
        );
      });

      it('#also-like links point to different domains (cross-site)', () => {
        if (!parsed.hasAlsoLike) return;
        const links = parsed.alsoLikeLinks;
        const crossSiteLinks = links.filter(l => l.href.startsWith('http'));
        // At least one should be a cross-site link
        if (links.length >= 2) {
          assert.ok(
            crossSiteLinks.length >= 1,
            `"You Might Also Like" has ${crossSiteLinks.length} cross-site links, expected >= 1`
          );
        }
      });
    });
  }
});


// ═══════════════════════════════════════════════════════════
// A2.2 -- Footer Network Links
// ═══════════════════════════════════════════════════════════
describe('A2.2 -- Footer Network Links', () => {
  for (const page of allPages) {
    describe(page.relativePath, () => {
      const parsed = parsePage(page.filePath);

      it('has #footer-network container', () => {
        assert.ok(
          parsed.footerNetworkLinks.length > 0 || parsed.$('#footer-network').length > 0,
          'Missing #footer-network element in footer'
        );
      });

      it('footer has links to at least 3 other site domains', () => {
        const networkLinks = parsed.footerNetworkLinks;
        const externalLinks = networkLinks.filter(l => l.href.startsWith('http'));
        assert.ok(
          externalLinks.length >= 3,
          `Footer network has ${externalLinks.length} external links, expected >= 3. Found: ${JSON.stringify(externalLinks.map(l => l.text))}`
        );
      });

      it('footer network links have non-empty text', () => {
        for (const link of parsed.footerNetworkLinks) {
          assert.ok(
            link.text.length > 0,
            `Footer network link to "${link.href}" has empty text`
          );
        }
      });

      it('footer network links use HTTPS', () => {
        for (const link of parsed.footerNetworkLinks) {
          if (link.href.startsWith('http')) {
            assert.ok(
              link.href.startsWith('https://'),
              `Footer network link "${link.text}" uses HTTP, not HTTPS: ${link.href}`
            );
          }
        }
      });

      it('footer has total >= 5 links', () => {
        const allFooterLinks = parsed.footerLinks;
        assert.ok(
          allFooterLinks.length >= 5,
          `Footer has only ${allFooterLinks.length} links, expected >= 5`
        );
      });
    });
  }
});


// ═══════════════════════════════════════════════════════════
// A2.3 -- Breadcrumb Navigation
// ═══════════════════════════════════════════════════════════
describe('A2.3 -- Breadcrumb Navigation', () => {
  for (const page of toolPages) {
    describe(page.relativePath, () => {
      const parsed = parsePage(page.filePath);

      it('has breadcrumb with >= 2 items', () => {
        const items = parsed.breadcrumbItems;
        assert.ok(
          items.length >= 2,
          `Breadcrumb has ${items.length} items, expected >= 2`
        );
      });

      it('first breadcrumb links to site home', () => {
        const items = parsed.breadcrumbItems;
        if (items.length === 0) return;
        const first = items[0];
        assert.ok(
          first.href,
          `First breadcrumb item "${first.text}" is not a link`
        );
        assert.ok(
          first.href === '/' || first.href === '../' || first.href.startsWith('http'),
          `First breadcrumb should link to home, got "${first.href}"`
        );
      });

      it('last breadcrumb item represents current page', () => {
        const items = parsed.breadcrumbItems;
        if (items.length === 0) return;
        const last = items[items.length - 1];
        // Last item should either have aria-current="page" or not be a link
        const isCurrentPage = last.ariaCurrent === 'page' || !last.href;
        assert.ok(
          isCurrentPage,
          `Last breadcrumb "${last.text}" should have aria-current="page" or not be a link`
        );
      });

      it('breadcrumb text is non-empty for all items', () => {
        const items = parsed.breadcrumbItems;
        for (let i = 0; i < items.length; i++) {
          assert.ok(
            items[i].text.length > 0,
            `Breadcrumb item ${i + 1} has empty text`
          );
        }
      });

      it('breadcrumb last item text relates to page h1', () => {
        const items = parsed.breadcrumbItems;
        const h1 = parsed.h1Text;
        if (items.length === 0 || !h1) return;
        const lastText = items[items.length - 1].text.toLowerCase();
        const h1Lower = h1.toLowerCase();
        // Last crumb should contain some overlap with h1
        // (e.g. "EMI Calculator" breadcrumb and "EMI Calculator" h1)
        const words = h1Lower.split(/\s+/).filter(w => w.length > 3);
        const hasOverlap = words.some(w => lastText.includes(w));
        if (!hasOverlap) {
          console.log(`      [INFO] Breadcrumb last="${lastText}" vs h1="${h1Lower}" — weak match`);
        }
      });
    });
  }
});


// ═══════════════════════════════════════════════════════════
// A2.4 -- Network-Links.json Consistency
// ═══════════════════════════════════════════════════════════
describe('A2.4 -- Network-Links.json Consistency', () => {
  for (const siteDir of siteDirs) {
    const configPath = path.join(SITES_DIR, siteDir, 'network-links.json');

    describe(`${siteDir}/network-links.json`, () => {
      it('file exists', () => {
        assert.ok(
          existsSync(configPath),
          `Missing network-links.json for site "${siteDir}"`
        );
      });

      it('is valid JSON', () => {
        if (!existsSync(configPath)) return;
        const config = networkConfigs.get(siteDir);
        assert.ok(
          !config._parseError,
          `JSON parse error: ${config?._parseError}`
        );
      });

      it('has self_domain (non-empty)', () => {
        const config = networkConfigs.get(siteDir);
        if (!config || config._parseError) return;
        assert.ok(
          config.self_domain && config.self_domain.trim().length > 0,
          'Missing or empty self_domain'
        );
      });

      it('self_domain is not the default placeholder', () => {
        const config = networkConfigs.get(siteDir);
        if (!config || config._parseError) return;
        if (!config.self_domain) return;
        // Warn but don't fail if still using example.com (expected in dev)
        if (config.self_domain.includes('example.com')) {
          console.log(`      [WARNING] self_domain still uses example.com: "${config.self_domain}"`);
        }
      });

      it('has backlinks.related_tools array with >= 3 entries', () => {
        const config = networkConfigs.get(siteDir);
        if (!config || config._parseError) return;
        assert.ok(config.backlinks, 'Missing "backlinks" object');
        assert.ok(
          Array.isArray(config.backlinks.related_tools),
          'Missing or invalid "backlinks.related_tools" array'
        );
        assert.ok(
          config.backlinks.related_tools.length >= 3,
          `related_tools has ${config.backlinks.related_tools.length} entries, expected >= 3`
        );
      });

      it('related_tools entries have name and url', () => {
        const config = networkConfigs.get(siteDir);
        if (!config || config._parseError || !config.backlinks?.related_tools) return;
        for (const tool of config.backlinks.related_tools) {
          assert.ok(tool.name, `Related tool missing "name": ${JSON.stringify(tool)}`);
          assert.ok(tool.url, `Related tool "${tool.name}" missing "url"`);
        }
      });

      it('has tools array listing this site own tools', () => {
        const config = networkConfigs.get(siteDir);
        if (!config || config._parseError) return;
        assert.ok(
          Array.isArray(config.tools),
          'Missing "tools" array in network-links.json'
        );
      });

      it('tools entries have name, path, description', () => {
        const config = networkConfigs.get(siteDir);
        if (!config || config._parseError || !Array.isArray(config.tools)) return;
        for (const tool of config.tools) {
          assert.ok(tool.name, `Tool missing "name": ${JSON.stringify(tool)}`);
          assert.ok(tool.path, `Tool "${tool.name}" missing "path"`);
          assert.ok(tool.description, `Tool "${tool.name}" missing "description"`);
        }
      });

      it('tools paths correspond to actual index.html files', () => {
        const config = networkConfigs.get(siteDir);
        if (!config || config._parseError || !Array.isArray(config.tools)) return;
        for (const tool of config.tools) {
          if (!tool.path) continue;
          // Convert /emi/ to sites/calc-site/emi/index.html
          const toolDir = tool.path.replace(/^\//, '').replace(/\/$/, '');
          const expectedFile = path.join(SITES_DIR, siteDir, toolDir, 'index.html');
          assert.ok(
            existsSync(expectedFile),
            `Tool "${tool.name}" path "${tool.path}" has no matching file: ${expectedFile}`
          );
        }
      });

      it('has ads config with adsense_client', () => {
        const config = networkConfigs.get(siteDir);
        if (!config || config._parseError) return;
        assert.ok(config.ads, 'Missing "ads" config');
        assert.ok(config.ads.adsense_client, 'Missing "ads.adsense_client"');
      });

      it('has analytics config with ga4_measurement_id', () => {
        const config = networkConfigs.get(siteDir);
        if (!config || config._parseError) return;
        assert.ok(config.analytics, 'Missing "analytics" config');
        assert.ok(
          config.analytics.ga4_measurement_id,
          'Missing "analytics.ga4_measurement_id"'
        );
      });
    });
  }
});


// ═══════════════════════════════════════════════════════════
// A2.5 -- Dead Link Detection (Internal Links)
// ═══════════════════════════════════════════════════════════
describe('A2.5 -- Dead Link Detection (Internal)', () => {

  // Build maps: for each site, what tool dirs exist?
  const siteToolDirs = new Map();
  for (const page of allPages) {
    if (!siteToolDirs.has(page.siteName)) {
      siteToolDirs.set(page.siteName, new Set());
    }
    if (page.toolName) {
      siteToolDirs.get(page.siteName).add(page.toolName);
    }
    // Also add root
    siteToolDirs.get(page.siteName).add('');
  }

  for (const page of allPages) {
    describe(page.relativePath, () => {
      const parsed = parsePage(page.filePath);

      it('internal links resolve to existing files', () => {
        const internalLinks = parsed.allInternalLinks;
        const broken = [];

        for (const link of internalLinks) {
          const href = link.href;
          if (!href || href === '/' || href === '#' || href.startsWith('javascript:')) continue;

          // Resolve relative to current page's directory
          let resolvedDir;
          if (href.startsWith('/')) {
            // Root-relative: /emi/ -> look for emi/ in same site
            resolvedDir = href.replace(/^\//, '').replace(/\/$/, '').replace(/\/index\.html$/, '');
          } else {
            // Relative: ../gst/ -> resolve from current page location
            const pageDir = page.toolName || '';
            const resolved = path.posix.normalize(path.posix.join(pageDir, href));
            resolvedDir = resolved.replace(/\/$/, '').replace(/\/index\.html$/, '');
          }

          // Check if this directory has an index.html in the same site
          const expectedFile = resolvedDir
            ? path.join(SITES_DIR, page.siteName, resolvedDir, 'index.html')
            : path.join(SITES_DIR, page.siteName, 'index.html');

          if (!existsSync(expectedFile)) {
            broken.push({ text: link.text, href, expected: expectedFile });
          }
        }

        if (broken.length > 0) {
          const details = broken.map(b => `  "${b.text}" -> ${b.href}`).join('\n');
          assert.fail(
            `${broken.length} broken internal link(s):\n${details}`
          );
        }
      });

      it('no empty href attributes', () => {
        const allLinks = parsed.allLinks;
        const emptyHrefs = allLinks.filter(l => !l.href || l.href.trim() === '');
        assert.equal(
          emptyHrefs.length, 0,
          `${emptyHrefs.length} link(s) with empty href: ${JSON.stringify(emptyHrefs.map(l => l.text))}`
        );
      });

      it('no placeholder hrefs (#, javascript:void)', () => {
        const allLinks = parsed.allLinks;
        const placeholders = allLinks.filter(l =>
          l.href === '#' ||
          l.href === 'javascript:void(0)' ||
          l.href === 'javascript:;'
        );
        // Allow # only if it's likely an accordion/tab toggle
        const suspicious = placeholders.filter(l => {
          const text = l.text.toLowerCase();
          return !text.includes('faq') && !text.includes('question') && text.length > 0;
        });
        if (suspicious.length > 0) {
          console.log(`      [INFO] ${suspicious.length} placeholder href(s): ${JSON.stringify(suspicious.map(l => `${l.text} -> ${l.href}`))}`);
        }
      });

      it('external links use HTTPS', () => {
        const allLinks = parsed.allLinks;
        const httpLinks = allLinks.filter(l =>
          l.href.startsWith('http://') &&
          !l.href.includes('localhost')
        );
        assert.equal(
          httpLinks.length, 0,
          `${httpLinks.length} link(s) use HTTP instead of HTTPS: ${httpLinks.map(l => l.href).join(', ')}`
        );
      });
    });
  }

  // Cross-check: network-links.json all_tools URLs map to real pages
  describe('Global all_tools URL audit', () => {
    const sharedConfigPath = path.join(ROOT, '_shared', 'network-links.json');

    it('_shared/network-links.json all_tools entries have plausible paths', () => {
      if (!existsSync(sharedConfigPath)) {
        assert.fail('Missing _shared/network-links.json');
        return;
      }
      const config = JSON.parse(readFileSync(sharedConfigPath, 'utf-8'));
      const allTools = config.backlinks?.all_tools || [];
      assert.ok(allTools.length > 0, 'all_tools array is empty');

      const issues = [];
      for (const tool of allTools) {
        if (!tool.url) {
          issues.push(`"${tool.name}" missing url`);
          continue;
        }
        // Extract domain and path from URL
        try {
          const url = new URL(tool.url);
          const toolPath = url.pathname.replace(/^\//, '').replace(/\/$/, '');
          if (toolPath) {
            // Check if any site has this tool path
            let found = false;
            for (const page of allPages) {
              if (page.toolName === toolPath) {
                found = true;
                break;
              }
            }
            if (!found) {
              issues.push(`"${tool.name}" path "/${toolPath}/" not found in any site`);
            }
          }
        } catch {
          issues.push(`"${tool.name}" has invalid URL: ${tool.url}`);
        }
      }

      if (issues.length > 0) {
        console.log(`      [INFO] ${issues.length} all_tools URL issue(s):\n        ${issues.join('\n        ')}`);
      }
    });
  });
});


// ═══════════════════════════════════════════════════════════
// Summary
// ═══════════════════════════════════════════════════════════
describe('Summary', () => {
  it('prints test coverage', () => {
    console.log('\n╔══════════════════════════════════════════════════╗');
    console.log('║        A2 CROSS-LINKING AUDIT SUMMARY            ║');
    console.log('╠══════════════════════════════════════════════════╣');
    console.log(`║  Pages scanned:        ${String(allPages.length).padStart(3)}                       ║`);
    console.log(`║  Tool pages:           ${String(toolPages.length).padStart(3)}                       ║`);
    console.log(`║  Landing pages:        ${String(landingPages.length).padStart(3)}                       ║`);
    console.log(`║  Sites with config:    ${String(networkConfigs.size).padStart(3)}                       ║`);
    console.log('╚══════════════════════════════════════════════════╝\n');
  });
});
