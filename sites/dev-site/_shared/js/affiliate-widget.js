/**
 * affiliate-widget.js — Amazon Affiliate Product Cards Widget
 *
 * Renders styled affiliate product cards with:
 * - Product image, name, star ratings (supports half-stars)
 * - Price with strike-through original + discount percentage
 * - Animated Amazon CTA button with pulse effect
 * - fadeSlideIn animation on scroll (IntersectionObserver)
 */

/**
 * Render affiliate product cards into a container.
 *
 * @param {string} containerId — ID of the target container element.
 * @param {Array<Object>} products — Array of product objects.
 *   Each product: {
 *     name: string,
 *     image: string,
 *     price: number|string,
 *     original_price?: number|string,
 *     rating?: number (0-5, supports 0.5 steps),
 *     reviews?: number,
 *     affiliate_url: string,
 *     badge?: string (e.g. "Best Seller", "Editor's Pick")
 *   }
 * @param {Object} [options] — Optional configuration.
 *   options.columns: number (default: auto-fit based on container width)
 *   options.amazon_tag: string (appended to URLs if missing)
 */
export function renderAffiliateCards(containerId, products, options = {}) {
  const container = document.getElementById(containerId);
  if (!container) {
    console.warn(`[affiliate-widget] Container #${containerId} not found`);
    return;
  }

  if (!products || products.length === 0) {
    container.innerHTML = '';
    return;
  }

  container.classList.add('affiliate-grid');
  container.innerHTML = products.map((product, index) =>
    buildCardHTML(product, index, options)
  ).join('');

  // Set up scroll-triggered animation
  observeCards(container);
}

/**
 * Build HTML for a single product card.
 */
function buildCardHTML(product, index, options) {
  const {
    name = 'Product',
    image = '',
    price,
    original_price,
    rating = 0,
    reviews = 0,
    affiliate_url = '#',
    badge = ''
  } = product;

  const priceStr = formatPrice(price);
  const originalStr = original_price ? formatPrice(original_price) : '';
  const discount = original_price && price
    ? Math.round((1 - parseFloat(price) / parseFloat(original_price)) * 100)
    : 0;

  const starsHTML = renderStars(rating);
  const badgeHTML = badge ? `<span class="product-badge">${escapeHTML(badge)}</span>` : '';
  const discountHTML = discount > 0 ? `<span class="product-discount">-${discount}%</span>` : '';
  const originalHTML = originalStr ? `<span class="product-original-price">${originalStr}</span>` : '';

  let url = affiliate_url;
  if (options.amazon_tag && !url.includes('tag=')) {
    const separator = url.includes('?') ? '&' : '?';
    url += `${separator}tag=${options.amazon_tag}`;
  }

  return `
    <div class="product-card" style="animation-delay: ${index * 100}ms">
      ${badgeHTML}
      <div class="product-image">
        <img src="${escapeHTML(image)}" alt="${escapeHTML(name)}" loading="lazy" width="200" height="200">
      </div>
      <div class="product-info">
        <h4 class="product-name">${escapeHTML(name)}</h4>
        <div class="product-rating">
          ${starsHTML}
          ${reviews > 0 ? `<span class="product-reviews">(${reviews.toLocaleString()})</span>` : ''}
        </div>
        <div class="product-pricing">
          <span class="product-price">${priceStr}</span>
          ${originalHTML}
          ${discountHTML}
        </div>
        <a href="${escapeHTML(url)}" target="_blank" rel="nofollow noopener sponsored"
           class="btn btn-amazon" title="View on Amazon">
          View on Amazon
        </a>
      </div>
    </div>
  `;
}

/**
 * Render star rating HTML using CSS-only approach.
 * Supports full, half, and empty stars.
 */
function renderStars(rating) {
  const fullStars = Math.floor(rating);
  const hasHalf = rating % 1 >= 0.25 && rating % 1 <= 0.75;
  const emptyStars = 5 - fullStars - (hasHalf ? 1 : 0);

  let html = '';
  for (let i = 0; i < fullStars; i++) {
    html += '<span class="star star-full" aria-hidden="true">★</span>';
  }
  if (hasHalf) {
    html += '<span class="star star-half" aria-hidden="true">★</span>';
  }
  for (let i = 0; i < emptyStars; i++) {
    html += '<span class="star star-empty" aria-hidden="true">☆</span>';
  }
  html += `<span class="sr-only">${rating} out of 5 stars</span>`;

  return html;
}

/**
 * Format a price value to display string.
 */
function formatPrice(value) {
  if (typeof value === 'string' && value.startsWith('₹')) return value;
  if (typeof value === 'string' && value.startsWith('$')) return value;
  const num = parseFloat(value);
  if (isNaN(num)) return String(value);
  // Default to INR format
  return '₹' + num.toLocaleString('en-IN');
}

/**
 * Observe cards for scroll-triggered fadeSlideIn animation.
 */
function observeCards(container) {
  if (!('IntersectionObserver' in window)) {
    // Fallback — show all immediately
    container.querySelectorAll('.product-card').forEach(card => {
      card.classList.add('visible');
    });
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  container.querySelectorAll('.product-card').forEach(card => {
    observer.observe(card);
  });
}

/**
 * Fetch products from the Cloudflare Creators API proxy Worker.
 *
 * @param {string} workerUrl — The Worker endpoint base URL.
 * @param {string} query — Search keywords.
 * @param {Object} [options] — { category, maxResults }
 * @returns {Promise<Array>} Array of product objects ready for renderAffiliateCards.
 */
export async function fetchAmazonProducts(workerUrl, query, options = {}) {
  try {
    const res = await fetch(`${workerUrl}/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        keywords: query,
        category: options.category || 'All',
        max_results: options.maxResults || 5
      })
    });

    if (!res.ok) {
      console.warn(`[affiliate-widget] Worker responded with ${res.status}`);
      return [];
    }

    const data = await res.json();
    return (data.products || []).map(p => ({
      name: p.title,
      image: p.image,
      price: p.price,
      original_price: p.original_price,
      rating: p.rating,
      reviews: p.review_count,
      affiliate_url: p.url,
      badge: p.badge || ''
    }));
  } catch (err) {
    console.error('[affiliate-widget] Failed to fetch products:', err);
    return [];
  }
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
