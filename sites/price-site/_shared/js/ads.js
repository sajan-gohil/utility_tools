/**
 * ads.js — Google AdSense Integration Module
 *
 * Handles:
 * - Lazy-loading AdSense ad units via IntersectionObserver
 * - Responsive ad sizing
 * - Ad-blocker detection with gentle notice
 * - Ad slot configuration from network-links.json
 */

let _adsConfig = null;
let _adSenseLoaded = false;

/**
 * Load ad configuration from network-links.json.
 */
async function loadAdsConfig() {
  if (_adsConfig) return _adsConfig;

  const paths = ['/network-links.json', '/_shared/network-links.json'];

  for (const path of paths) {
    try {
      const res = await fetch(path);
      if (res.ok) {
        const config = await res.json();
        _adsConfig = config.ads || {};
        return _adsConfig;
      }
    } catch (e) {
      // Try next
    }
  }

  return {};
}

/**
 * Lazy-load the AdSense library once.
 */
function loadAdSenseScript(clientId) {
  if (_adSenseLoaded) return;
  if (!clientId || clientId === 'ca-pub-PLACEHOLDER') return;

  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${clientId}`;
  document.head.appendChild(script);
  _adSenseLoaded = true;
}

/**
 * Create an ad unit element for a given slot configuration.
 */
function createAdUnit(slotConfig) {
  if (!slotConfig || !slotConfig.slot_id) return null;

  const ins = document.createElement('ins');
  ins.className = 'adsbygoogle';
  ins.style.display = 'block';

  // Set responsive or fixed sizing
  if (slotConfig.format === 'auto') {
    ins.setAttribute('data-ad-format', 'auto');
    ins.setAttribute('data-full-width-responsive', 'true');
  } else if (slotConfig.width && slotConfig.height) {
    ins.style.width = slotConfig.width + 'px';
    ins.style.height = slotConfig.height + 'px';
  }

  ins.setAttribute('data-ad-client', _adsConfig.adsense_client || '');
  ins.setAttribute('data-ad-slot', slotConfig.slot_id);

  return ins;
}

/**
 * Inject ad units into their designated containers and lazy-load.
 */
async function injectAds() {
  const config = await loadAdsConfig();
  if (!config.adsense_client) return;

  const slots = config.slots || {};
  const slotMap = {
    'ad-top-banner': slots.top_banner,
    'ad-after-tool': slots.after_tool,
    'ad-sidebar': slots.sidebar,
    'ad-before-footer': slots.before_footer
  };

  // Collect containers that exist on the page
  const targets = [];
  for (const [containerId, slotConfig] of Object.entries(slotMap)) {
    const container = document.getElementById(containerId);
    if (container && slotConfig && slotConfig.slot_id) {
      targets.push({ container, slotConfig });
    }
  }

  if (targets.length === 0) return;

  // Set up IntersectionObserver for lazy loading
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const target = targets.find(t => t.container === entry.target);
          if (target) {
            activateAdSlot(target.container, target.slotConfig, config.adsense_client);
          }
          observer.unobserve(entry.target);
        }
      });
    }, {
      rootMargin: '200px 0px' // Start loading 200px before visible
    });

    targets.forEach(t => observer.observe(t.container));
  } else {
    // Fallback — load all immediately
    targets.forEach(t => {
      activateAdSlot(t.container, t.slotConfig, config.adsense_client);
    });
  }
}

/**
 * Activate a single ad slot: load script, insert ins element, push.
 */
function activateAdSlot(container, slotConfig, clientId) {
  loadAdSenseScript(clientId);

  const adUnit = createAdUnit(slotConfig);
  if (!adUnit) return;

  container.appendChild(adUnit);

  try {
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  } catch (e) {
    console.warn('[ads] AdSense push error:', e);
  }
}

/**
 * Detect ad blockers and show a gentle notice.
 */
function detectAdBlocker() {
  // Wait a moment for ad scripts to load
  setTimeout(() => {
    const testAd = document.createElement('ins');
    testAd.className = 'adsbygoogle';
    testAd.style.cssText = 'display:block;width:1px;height:1px;position:absolute;top:-9999px;';
    document.body.appendChild(testAd);

    const isBlocked = testAd.offsetHeight === 0 || 
                      window.getComputedStyle(testAd).display === 'none' ||
                      !document.querySelector('.adsbygoogle[data-ad-status]');

    document.body.removeChild(testAd);

    if (isBlocked) {
      showAdBlockNotice();
    }
  }, 3000);
}

/**
 * Show a non-intrusive ad-block notice.
 */
function showAdBlockNotice() {
  // Only show once per session
  if (sessionStorage.getItem('adblock_notice_shown')) return;

  const notice = document.createElement('div');
  notice.className = 'privacy-banner';
  notice.innerHTML = `
    <p>
      It looks like you're using an ad blocker. This site is free to use — 
      ads help us keep it that way. Consider whitelisting us if you find our tools helpful!
    </p>
    <button class="btn btn-primary btn-sm" onclick="this.parentElement.remove(); sessionStorage.setItem('adblock_notice_shown','1');">
      Got it
    </button>
  `;
  notice.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:999;';
  document.body.appendChild(notice);
  sessionStorage.setItem('adblock_notice_shown', '1');
}

/**
 * Initialize ads module.
 */
export async function initAds() {
  await injectAds();
  detectAdBlocker();
}
