/**
 * Lighthouse CI Configuration
 *
 * Used by `lhci autorun` for automated CI performance audits.
 * See: https://github.com/GoogleChrome/lighthouse-ci/blob/main/docs/configuration.md
 *
 * This config tests 10 representative pages (one from each major site)
 * against the thresholds defined in TEST_PLAN.md section A4.1.
 *
 * Usage:
 *   npx lhci autorun                  # Runs full audit with assertions
 *   npx lhci autorun --collect.url=http://localhost:9222/emi/  # Single page
 */
module.exports = {
  ci: {
    collect: {
      // Static file serving — lhci starts its own server
      staticDistDir: './sites',

      // Representative pages to audit (relative to staticDistDir)
      url: [
        'http://localhost/calc-site/emi/index.html',
        'http://localhost/dev-site/json-formatter/index.html',
        'http://localhost/pdf-site/merger/index.html',
        'http://localhost/img-site/compressor/index.html',
        'http://localhost/tools-site/qr/index.html',
        'http://localhost/compare-site/phones-under-20000/index.html',
        'http://localhost/text-site/markdown-html/index.html',
        'http://localhost/math-site/scientific-calc/index.html',
        'http://localhost/seo-site/meta-tag/index.html',
        'http://localhost/specs-site/index.html',
      ],

      // Run each page 3 times and pick the median (reduces variance)
      numberOfRuns: 3,

      settings: {
        // Categories to audit
        onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],

        // Headless Chrome flags
        chromeFlags: '--headless --no-sandbox --disable-gpu',

        // Throttle to simulate mobile (Lighthouse default)
        // Change to 'desktop' config if needed:
        // preset: 'desktop',
      },
    },

    assert: {
      assertions: {
        // ── A4.1 Score Thresholds ──
        'categories:performance': ['error', { minScore: 0.9 }],
        'categories:accessibility': ['error', { minScore: 0.9 }],
        'categories:best-practices': ['error', { minScore: 0.9 }],
        'categories:seo': ['error', { minScore: 1.0 }],

        // ── A4.2 Related Assertions ──
        // No document.write
        'no-document-write': 'error',

        // Render-blocking resources
        'render-blocking-resources': ['warn', { minScore: 0.5 }],

        // Image dimensions (CLS prevention)
        'unsized-images': 'error',

        // Uses responsive images
        'uses-responsive-images': 'warn',

        // CDN libraries — HTTPS only
        'is-on-https': 'error',

        // Valid source maps (best practice)
        'js-libraries': 'off',

        // Meta tags
        'meta-description': 'error',
        'document-title': 'error',
        'html-has-lang': 'error',
        'meta-viewport': 'error',

        // Accessibility
        'color-contrast': 'warn',
        'image-alt': 'error',
        'link-name': 'error',
        'button-name': 'error',
      },
    },

    upload: {
      // Store results locally (no external server)
      target: 'filesystem',
      outputDir: './tests/performance/.lighthouse-results/ci',
    },
  },
};
