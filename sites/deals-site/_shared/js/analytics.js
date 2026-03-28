/**
 * analytics.js — Google Analytics 4 Wrapper Module
 *
 * Handles:
 * - GA4 initialization
 * - Custom event tracking via gtag()
 * - Page view tracking
 * - Tool usage event helpers
 * - Performance timing
 * - Error tracking
 */

let _initialized = false;

/**
 * Load the GA4 script tag dynamically.
 * @param {string} measurementId — GA4 Measurement ID (G-XXXXXXX)
 */
function loadGA4Script(measurementId) {
  if (!measurementId || measurementId === 'G-PLACEHOLDER') return;

  // gtag script
  const gtagScript = document.createElement('script');
  gtagScript.async = true;
  gtagScript.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.appendChild(gtagScript);

  // Inline config
  window.dataLayer = window.dataLayer || [];
  window.gtag = function() { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', measurementId, {
    send_page_view: true,
    cookie_flags: 'SameSite=None;Secure'
  });
}

/**
 * Track a custom event.
 *
 * @param {string} category — Event category (e.g. "Tool", "Affiliate", "Navigation")
 * @param {string} action — Event action (e.g. "calculate_emi", "click_amazon_link")
 * @param {string} [label] — Optional event label for more detail
 * @param {number} [value] — Optional numeric value
 */
export function trackEvent(category, action, label, value) {
  if (typeof window.gtag !== 'function') return;

  const params = {
    event_category: category,
    event_label: label || undefined,
    value: value || undefined
  };

  window.gtag('event', action, params);
}

/**
 * Track a tool usage event.
 * Convenience wrapper for trackEvent with "Tool" category.
 *
 * @param {string} toolName — Tool identifier (e.g. "emi_calculator")
 * @param {string} action — What the user did (e.g. "calculate", "reset", "download")
 */
export function trackToolUsage(toolName, action) {
  trackEvent('Tool', `${toolName}_${action}`, toolName);
}

/**
 * Track an affiliate link click.
 *
 * @param {string} productName — Name of the product
 * @param {string} url — Destination URL
 */
export function trackAffiliateClick(productName, url) {
  trackEvent('Affiliate', 'click_product', productName);

  // Also use GA4's built-in outbound click if available
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'click', {
      event_category: 'outbound',
      event_label: url,
      transport_type: 'beacon'
    });
  }
}

/**
 * Track a navigation / backlink click.
 *
 * @param {string} destination — Name or URL of destination site
 */
export function trackNetworkNavigation(destination) {
  trackEvent('Navigation', 'network_click', destination);
}

/**
 * Track page performance timing.
 * Call this on window load to record page load metrics.
 */
function trackPerformance() {
  if (typeof window.gtag !== 'function') return;

  window.addEventListener('load', () => {
    setTimeout(() => {
      const perf = performance.getEntriesByType('navigation')[0];
      if (!perf) return;

      window.gtag('event', 'timing_complete', {
        name: 'page_load',
        value: Math.round(perf.loadEventEnd - perf.startTime),
        event_category: 'Performance'
      });

      window.gtag('event', 'timing_complete', {
        name: 'dom_interactive',
        value: Math.round(perf.domInteractive - perf.startTime),
        event_category: 'Performance'
      });
    }, 100);
  });
}

/**
 * Track uncaught JS errors.
 */
function trackErrors() {
  window.addEventListener('error', (event) => {
    trackEvent('Error', 'js_error', `${event.message} at ${event.filename}:${event.lineno}`);
  });

  window.addEventListener('unhandledrejection', (event) => {
    trackEvent('Error', 'unhandled_promise', String(event.reason));
  });
}

/**
 * Initialize analytics.
 * Reads GA4 Measurement ID from:
 * 1. The data-ga-id attribute on the GA script tag in the page
 * 2. network-links.json
 * 3. Falls back to a global default
 */
export async function initAnalytics() {
  if (_initialized) return;
  _initialized = true;

  // Try to read from existing script tag
  let measurementId = '';
  const existingScript = document.querySelector('script[data-ga-id]');
  if (existingScript) {
    measurementId = existingScript.getAttribute('data-ga-id');
  }

  // Fallback to network-links.json
  if (!measurementId) {
    try {
      const paths = ['/network-links.json', '/_shared/network-links.json'];
      for (const path of paths) {
        const res = await fetch(path);
        if (res.ok) {
          const config = await res.json();
          measurementId = config.analytics?.ga4_measurement_id || '';
          break;
        }
      }
    } catch (e) {
      // Silent fail
    }
  }

  if (measurementId) {
    loadGA4Script(measurementId);
    trackPerformance();
    trackErrors();
  }
}
