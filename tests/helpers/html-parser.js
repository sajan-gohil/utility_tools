// html-parser.js -- Cheerio-based HTML parsing helpers for test assertions.
//
// Loads an HTML file from disk and provides convenience methods
// for extracting meta tags, OG tags, JSON-LD, structural elements, etc.

import { readFileSync } from 'node:fs';
import { load } from 'cheerio';

// Parse an HTML file and return a structured analysis object.
export function parsePage(filePath) {
  const html = readFileSync(filePath, 'utf-8');
  const $ = load(html);

  return {
    $,
    html,
    filePath,

    // ── Meta Tags ──
    get charset() {
      const meta = $('meta[charset]').attr('charset');
      return meta || null;
    },

    get viewport() {
      return $('meta[name="viewport"]').attr('content') || null;
    },

    get title() {
      return $('title').text().trim() || null;
    },

    get description() {
      return $('meta[name="description"]').attr('content') || null;
    },

    get keywords() {
      return $('meta[name="keywords"]').attr('content') || null;
    },

    get author() {
      return $('meta[name="author"]').attr('content') || null;
    },

    get robots() {
      return $('meta[name="robots"]').attr('content') || null;
    },

    get canonical() {
      return $('link[rel="canonical"]').attr('href') || null;
    },

    // ── Open Graph ──
    get ogTitle() {
      return $('meta[property="og:title"]').attr('content') || null;
    },

    get ogDescription() {
      return $('meta[property="og:description"]').attr('content') || null;
    },

    get ogUrl() {
      return $('meta[property="og:url"]').attr('content') || null;
    },

    get ogType() {
      return $('meta[property="og:type"]').attr('content') || null;
    },

    // ── Twitter Card ──
    get twitterCard() {
      return $('meta[name="twitter:card"]').attr('content') || null;
    },

    get twitterTitle() {
      return $('meta[name="twitter:title"]').attr('content') || null;
    },

    get twitterDescription() {
      return $('meta[name="twitter:description"]').attr('content') || null;
    },

    // ── JSON-LD ──
    get jsonLdBlocks() {
      const blocks = [];
      $('script[type="application/ld+json"]').each((_, el) => {
        const text = $(el).html();
        try {
          blocks.push(JSON.parse(text));
        } catch (e) {
          blocks.push({ _parseError: e.message, _raw: text });
        }
      });
      return blocks;
    },

    // ── Page Structure ──
    get hasHeader() {
      return $('header.site-header').length > 0;
    },

    get hasFooter() {
      return $('footer.site-footer').length > 0;
    },

    get hasMainLayout() {
      // Accept both class="main-layout" and class="main-grid" variants
      return $('main.main-layout, main.main-grid, main.container.main-layout, main.container.main-grid').length > 0
        || $('main').length > 0;
    },

    get hasHero() {
      return $('section.hero').length > 0 || $('.hero').length > 0;
    },

    get h1Text() {
      return $('h1').first().text().trim() || null;
    },

    get breadcrumbItems() {
      const items = [];
      $('#breadcrumb-nav ol li, #breadcrumb-nav li, .breadcrumb ol li, .breadcrumb li, nav[aria-label*="readcrumb"] li').each((_, el) => {
        items.push({
          text: $(el).text().trim(),
          href: $(el).find('a').attr('href') || null,
          ariaCurrent: $(el).attr('aria-current') || $(el).find('[aria-current]').attr('aria-current') || null,
        });
      });
      return items;
    },

    get hasToolArea() {
      return $('.tool-area').length > 0;
    },

    // ── Ad Slots ──
    get adSlots() {
      return {
        topBanner: $('#ad-top-banner, #ad-top').length > 0,
        afterTool: $('#ad-after-tool').length > 0,
        sidebar: $('#ad-sidebar').length > 0,
        beforeFooter: $('#ad-before-footer').length > 0,
      };
    },

    // ── Shared Asset Imports ──
    get cssImports() {
      const hrefs = [];
      $('link[rel="stylesheet"]').each((_, el) => {
        hrefs.push($(el).attr('href'));
      });
      return hrefs;
    },

    get hasMainCss() {
      return this.cssImports.some(h => h && h.includes('main.css'));
    },

    get hasFavicon() {
      const icon = $('link[rel="icon"], link[rel="shortcut icon"]').attr('href') || '';
      return icon.includes('favicon');
    },

    get hasGoogleFonts() {
      const links = [];
      $('link[href*="fonts.googleapis.com"], link[href*="fonts.gstatic.com"]').each((_, el) => {
        links.push($(el).attr('href'));
      });
      return links.some(h => h && (h.includes('DM+Sans') || h.includes('DM%20Sans')));
    },

    get scriptImports() {
      const imports = [];
      $('script').each((_, el) => {
        const src = $(el).attr('src');
        if (src) imports.push(src);
        const text = $(el).html() || '';
        // Capture ES module imports (with or without spaces)
        const importMatches = text.matchAll(/import\s*(?:\{[^}]*\}|\*\s+as\s+\w+|\w+)\s*from\s*['"]([^'"]+)['"]/g);
        for (const m of importMatches) {
          imports.push(m[1]);
        }
      });
      return imports;
    },

    get hasSeoUtils() {
      return this.scriptImports.some(s => s.includes('seo-utils'));
    },

    get hasAdsJs() {
      return this.scriptImports.some(s => /\/ads\.js$|\/ads['"]/.test(s));
    },

    get hasAnalyticsJs() {
      return this.scriptImports.some(s => s.includes('analytics'));
    },

    // ── Related Tools / Footer / Cross-Linking ──
    get hasRelatedTools() {
      return $('#related-tools, .related-tools').length > 0;
    },

    get relatedToolLinks() {
      const links = [];
      $('#related-tools a[href], .related-tools a[href]').each((_, el) => {
        links.push({ text: $(el).text().trim(), href: $(el).attr('href') });
      });
      // Deduplicate (a node with both id and class would match twice)
      const seen = new Set();
      return links.filter(l => {
        const key = l.href + '|' + l.text;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    },

    get hasAlsoLike() {
      return $('#also-like, .also-like').length > 0;
    },

    get alsoLikeLinks() {
      const links = [];
      $('#also-like a[href], .also-like a[href]').each((_, el) => {
        links.push({ text: $(el).text().trim(), href: $(el).attr('href') });
      });
      const seen = new Set();
      return links.filter(l => {
        const key = l.href + '|' + l.text;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    },

    get footerNetworkLinks() {
      const links = [];
      $('#footer-network a[href]').each((_, el) => {
        links.push({ text: $(el).text().trim(), href: $(el).attr('href') });
      });
      return links;
    },

    get footerLinks() {
      const links = [];
      $('footer a[href]').each((_, el) => {
        links.push({ text: $(el).text().trim(), href: $(el).attr('href') });
      });
      return links;
    },

    get allInternalLinks() {
      const links = [];
      $('a[href]').each((_, el) => {
        const href = $(el).attr('href');
        if (href && !href.startsWith('http') && !href.startsWith('mailto:') && !href.startsWith('#') && !href.startsWith('javascript:')) {
          links.push({ text: $(el).text().trim(), href });
        }
      });
      return links;
    },

    get allLinks() {
      const links = [];
      $('a[href]').each((_, el) => {
        links.push({ text: $(el).text().trim(), href: $(el).attr('href') });
      });
      return links;
    },
  };
}
