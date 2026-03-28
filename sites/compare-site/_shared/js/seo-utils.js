/**
 * seo-utils.js — SEO Utilities Module
 * 
 * Handles:
 * - Breadcrumb navigation (visible + BreadcrumbList JSON-LD)
 * - FAQ section JSON-LD injection (FAQPage schema)
 * - Canonical URL (strips UTM params)
 * - Related Tools sidebar population from network-links.json
 * - Footer network links population
 * - "You Might Also Like" backlinks population
 * - Sitemap XML generation utility
 */

let _networkConfig = null;

/**
 * Load the site's network-links.json configuration.
 * Checks local override first, falls back to shared default.
 */
async function loadNetworkConfig() {
  if (_networkConfig) return _networkConfig;

  const paths = [
    '/network-links.json',           // Per-site override (root of deployed site)
    '/_shared/network-links.json'    // Shared default
  ];

  for (const path of paths) {
    try {
      const res = await fetch(path);
      if (res.ok) {
        _networkConfig = await res.json();
        return _networkConfig;
      }
    } catch (e) {
      // Try next path
    }
  }

  console.warn('[seo-utils] Could not load network-links.json');
  return null;
}

/**
 * Set canonical URL — strips UTM and tracking parameters.
 */
function setCanonicalURL() {
  const canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) return;

  const url = new URL(window.location.href);
  // Remove common tracking params
  const trackingParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref', 'fbclid', 'gclid'];
  trackingParams.forEach(p => url.searchParams.delete(p));
  // Remove trailing hash if empty
  url.hash = '';
  
  const cleanURL = url.toString().replace(/\/$/, '') || url.origin;
  canonical.setAttribute('href', cleanURL);
}

/**
 * Generate and inject BreadcrumbList JSON-LD from the visible breadcrumb.
 */
function injectBreadcrumbSchema() {
  const breadcrumbNav = document.getElementById('breadcrumb-nav');
  if (!breadcrumbNav) return;

  const items = breadcrumbNav.querySelectorAll('ol li');
  if (items.length === 0) return;

  const breadcrumbItems = [];
  items.forEach((item, index) => {
    const link = item.querySelector('a');
    const name = item.textContent.trim();
    const url = link ? link.href : window.location.href;

    breadcrumbItems.push({
      '@type': 'ListItem',
      'position': index + 1,
      'name': name,
      'item': url
    });
  });

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    'itemListElement': breadcrumbItems
  };

  injectJSONLD(schema);
}

/**
 * Generate and inject FAQPage JSON-LD from FAQ section on page.
 * Looks for .faq-item elements with .faq-question and .faq-answer children.
 * Also wires up accordion toggle behavior.
 */
function initFAQSection() {
  const faqSection = document.getElementById('faq-section');
  if (!faqSection) return;

  const faqItems = faqSection.querySelectorAll('.faq-item');
  if (faqItems.length === 0) return;

  const faqEntries = [];

  faqItems.forEach(item => {
    const questionEl = item.querySelector('.faq-question');
    const answerEl = item.querySelector('.faq-answer');

    if (questionEl && answerEl) {
      // Accordion toggle
      questionEl.addEventListener('click', () => {
        const isOpen = item.classList.contains('open');
        // Close all others
        faqItems.forEach(other => other.classList.remove('open'));
        if (!isOpen) item.classList.add('open');
      });

      faqEntries.push({
        '@type': 'Question',
        'name': questionEl.textContent.trim(),
        'acceptedAnswer': {
          '@type': 'Answer',
          'text': answerEl.innerHTML.trim()
        }
      });
    }
  });

  if (faqEntries.length > 0) {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      'mainEntity': faqEntries
    };
    injectJSONLD(schema);
  }
}

/**
 * Populate the Related Tools sidebar from network-links.json.
 */
async function populateRelatedTools() {
  const config = await loadNetworkConfig();
  if (!config) return;

  const container = document.querySelector('#related-tools ul');
  if (!container) return;

  const tools = config.backlinks?.related_tools || config.tools || [];
  const currentPath = window.location.pathname;

  // Show up to 5 related tools, excluding current page
  const filtered = tools
    .filter(t => !currentPath.includes(t.path || ''))
    .slice(0, 5);

  if (filtered.length === 0) return;

  container.innerHTML = filtered.map(tool => 
    `<li><a href="${tool.url}">${tool.name}</a></li>`
  ).join('');
}

/**
 * Populate the "You Might Also Like" backlinks section.
 */
async function populateBacklinks() {
  const config = await loadNetworkConfig();
  if (!config) return;

  const container = document.querySelector('#also-like ul');
  if (!container) return;

  const backlinks = config.backlinks?.primary_links || [];
  if (backlinks.length === 0) return;

  container.innerHTML = backlinks.slice(0, 3).map(link =>
    `<li><a href="${link.url}">${link.name}</a></li>`
  ).join('');
}

/**
 * Populate footer network links.
 */
async function populateFooterLinks() {
  const config = await loadNetworkConfig();
  if (!config) return;

  const container = document.getElementById('footer-network');
  if (!container) return;

  const networkLinks = config.backlinks?.all_tools || config.network || [];
  if (networkLinks.length === 0) return;

  container.innerHTML = networkLinks.slice(0, 12).map(link =>
    `<li><a href="${link.url}">${link.name}</a></li>`
  ).join('');
}

/**
 * Inject a JSON-LD script into the document head.
 */
function injectJSONLD(data) {
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(data);
  document.head.appendChild(script);
}

/**
 * Generate sitemap XML string from an array of page objects.
 * @param {Array<{url: string, lastmod?: string, changefreq?: string, priority?: number}>} pages
 * @returns {string} XML sitemap string
 */
export function generateSitemapXML(pages) {
  const urls = pages.map(page => {
    let entry = `  <url>\n    <loc>${escapeXml(page.url)}</loc>`;
    if (page.lastmod) entry += `\n    <lastmod>${page.lastmod}</lastmod>`;
    if (page.changefreq) entry += `\n    <changefreq>${page.changefreq}</changefreq>`;
    if (page.priority !== undefined) entry += `\n    <priority>${page.priority}</priority>`;
    entry += '\n  </url>';
    return entry;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;
}

function escapeXml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * Initialize all SEO utilities.
 */
export async function initSEO() {
  setCanonicalURL();
  injectBreadcrumbSchema();
  initFAQSection();

  // Async operations
  await Promise.all([
    populateRelatedTools(),
    populateBacklinks(),
    populateFooterLinks()
  ]);
}
