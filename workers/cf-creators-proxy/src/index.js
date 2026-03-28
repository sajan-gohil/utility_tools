/**
 * Cloudflare Worker: Amazon Creators API Proxy
 *
 * Proxies requests to Amazon's Creators API (replacing PA API v5).
 * Handles:
 *   - OAuth 2.0 client-credentials token flow with KV caching
 *   - POST /search → SearchItems API
 *   - POST /lookup → GetItems API (by ASIN)
 *   - CORS headers (whitelisted origins)
 *   - KV-based rate limiting (per IP)
 *   - Token expiry handling with auto-refresh
 *   - Response simplification (clean product JSON with affiliate URLs)
 *   - Error handling with 401 retry
 *
 * Secrets (set via `wrangler secret put`):
 *   CREATORS_CREDENTIAL_ID
 *   CREATORS_CREDENTIAL_SECRET
 *   ALLOWED_ORIGINS (optional, comma-separated)
 *
 * KV Namespace: TOKEN_CACHE
 */

// ─── Amazon Creators API Endpoints ─────────────────────
// NOTE: These are placeholder URLs. Replace with actual Creators API endpoints
// once you have access (requires 10 qualifying sales).
const AMAZON_TOKEN_URL = 'https://api.amazon.com/auth/o2/token';
const AMAZON_API_BASE = 'https://creator-api.amazon.com/v1';

// ─── Main Request Handler ──────────────────────────────
export default {
  async fetch(request, env, ctx) {
    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return handleCORS(request, env);
    }

    const url = new URL(request.url);
    const path = url.pathname;

    // Add CORS headers to all responses
    const corsHeaders = getCORSHeaders(request, env);

    try {
      // Health check
      if (path === '/' || path === '/health') {
        return new Response(JSON.stringify({
          status: 'ok',
          service: 'cf-creators-proxy',
          timestamp: new Date().toISOString()
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // Only accept POST for API routes
      if (request.method !== 'POST') {
        return jsonResponse(405, { error: 'Method not allowed. Use POST.' }, corsHeaders);
      }

      // Rate limiting
      const clientIP = request.headers.get('CF-Connecting-IP') || 'unknown';
      const rateLimitResult = await checkRateLimit(env, clientIP);
      if (!rateLimitResult.allowed) {
        return jsonResponse(429, {
          error: 'Rate limit exceeded',
          retry_after: rateLimitResult.retryAfter
        }, {
          ...corsHeaders,
          'Retry-After': String(rateLimitResult.retryAfter)
        });
      }

      // Parse request body
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return jsonResponse(400, { error: 'Invalid JSON body' }, corsHeaders);
      }

      // Route to handler
      switch (path) {
        case '/search':
          return await handleSearch(body, env, corsHeaders);
        case '/lookup':
          return await handleLookup(body, env, corsHeaders);
        default:
          return jsonResponse(404, { error: `Unknown endpoint: ${path}` }, corsHeaders);
      }

    } catch (err) {
      console.error('Worker error:', err);
      return jsonResponse(500, { error: 'Internal server error' }, corsHeaders);
    }
  }
};

// ─── Search Items ──────────────────────────────────────
async function handleSearch(body, env, corsHeaders) {
  const { keywords, category = 'All', max_results = 5 } = body;

  if (!keywords) {
    return jsonResponse(400, { error: 'Missing required field: keywords' }, corsHeaders);
  }

  const token = await getAccessToken(env);
  if (!token) {
    return jsonResponse(503, { error: 'Unable to authenticate with Amazon API. Credentials may be placeholder.' }, corsHeaders);
  }

  const searchPayload = {
    Keywords: keywords,
    SearchIndex: category,
    ItemCount: Math.min(max_results, 10),
    Resources: [
      'Images.Primary.Large',
      'ItemInfo.Title',
      'Offers.Listings.Price',
      'Offers.Listings.SavingBasis',
      'CustomerReviews.StarRating',
      'CustomerReviews.Count'
    ]
  };

  const response = await callAmazonAPI('/search/items', searchPayload, token, env);

  if (response.status === 401) {
    // Token might be expired — clear cache and retry once
    await env.TOKEN_CACHE.delete('access_token');
    const newToken = await getAccessToken(env);
    if (newToken) {
      const retryResponse = await callAmazonAPI('/search/items', searchPayload, newToken, env);
      return formatSearchResponse(retryResponse, corsHeaders);
    }
    return jsonResponse(503, { error: 'Authentication failed after retry' }, corsHeaders);
  }

  return formatSearchResponse(response, corsHeaders);
}

// ─── Lookup Items by ASIN ──────────────────────────────
async function handleLookup(body, env, corsHeaders) {
  const { asins } = body;

  if (!asins || !Array.isArray(asins) || asins.length === 0) {
    return jsonResponse(400, { error: 'Missing required field: asins (array of ASIN strings)' }, corsHeaders);
  }

  if (asins.length > 10) {
    return jsonResponse(400, { error: 'Maximum 10 ASINs per request' }, corsHeaders);
  }

  const token = await getAccessToken(env);
  if (!token) {
    return jsonResponse(503, { error: 'Unable to authenticate with Amazon API' }, corsHeaders);
  }

  const lookupPayload = {
    ItemIds: asins,
    Resources: [
      'Images.Primary.Large',
      'ItemInfo.Title',
      'Offers.Listings.Price',
      'Offers.Listings.SavingBasis',
      'CustomerReviews.StarRating',
      'CustomerReviews.Count'
    ]
  };

  const response = await callAmazonAPI('/get/items', lookupPayload, token, env);

  if (response.status === 401) {
    await env.TOKEN_CACHE.delete('access_token');
    const newToken = await getAccessToken(env);
    if (newToken) {
      const retryResponse = await callAmazonAPI('/get/items', lookupPayload, newToken, env);
      return formatLookupResponse(retryResponse, corsHeaders);
    }
    return jsonResponse(503, { error: 'Authentication failed after retry' }, corsHeaders);
  }

  return formatLookupResponse(response, corsHeaders);
}

// ─── Amazon OAuth Token ────────────────────────────────
async function getAccessToken(env) {
  // Check KV cache first
  const cached = await env.TOKEN_CACHE.get('access_token');
  if (cached) {
    return cached;
  }

  const credentialId = env.CREATORS_CREDENTIAL_ID;
  const credentialSecret = env.CREATORS_CREDENTIAL_SECRET;

  if (!credentialId || !credentialSecret ||
      credentialId === 'PLACEHOLDER' || credentialSecret === 'PLACEHOLDER') {
    console.warn('Amazon Creators API credentials are placeholder values');
    return null;
  }

  try {
    const response = await fetch(AMAZON_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: credentialId,
        client_secret: credentialSecret,
        scope: 'affiliate:product:search'
      })
    });

    if (!response.ok) {
      console.error('Token fetch failed:', response.status, await response.text());
      return null;
    }

    const data = await response.json();
    const token = data.access_token;
    const expiresIn = data.expires_in || 3600;

    // Cache token in KV (expire 5 min before actual expiry for safety)
    const cacheTTL = Math.max(expiresIn - 300, 60);
    await env.TOKEN_CACHE.put('access_token', token, { expirationTtl: cacheTTL });

    return token;
  } catch (err) {
    console.error('Token fetch error:', err);
    return null;
  }
}

// ─── Call Amazon API ───────────────────────────────────
async function callAmazonAPI(endpoint, payload, token, env) {
  try {
    const response = await fetch(`${AMAZON_API_BASE}${endpoint}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    return { status: response.status, data };
  } catch (err) {
    console.error('Amazon API call error:', err);
    return { status: 500, data: { error: 'Failed to call Amazon API' } };
  }
}

// ─── Format Search Response ────────────────────────────
function formatSearchResponse(response, corsHeaders) {
  if (response.status !== 200) {
    return jsonResponse(response.status, {
      error: 'Amazon API error',
      details: response.data
    }, corsHeaders);
  }

  const items = response.data?.SearchResult?.Items || [];
  const products = items.map(simplifyItem);

  return jsonResponse(200, {
    products,
    total: response.data?.SearchResult?.TotalResultCount || products.length
  }, corsHeaders);
}

// ─── Format Lookup Response ────────────────────────────
function formatLookupResponse(response, corsHeaders) {
  if (response.status !== 200) {
    return jsonResponse(response.status, {
      error: 'Amazon API error',
      details: response.data
    }, corsHeaders);
  }

  const items = response.data?.ItemsResult?.Items || [];
  const products = items.map(simplifyItem);

  return jsonResponse(200, { products }, corsHeaders);
}

// ─── Simplify Amazon Item → Clean JSON ─────────────────
function simplifyItem(item) {
  const title = item?.ItemInfo?.Title?.DisplayValue || 'Unknown Product';
  const image = item?.Images?.Primary?.Large?.URL || '';
  const asin = item?.ASIN || '';

  // Price
  const listing = item?.Offers?.Listings?.[0];
  const price = listing?.Price?.Amount || 0;
  const currency = listing?.Price?.Currency || 'INR';
  const originalPrice = listing?.SavingBasis?.Amount || null;

  // Reviews
  const rating = item?.CustomerReviews?.StarRating?.Value || 0;
  const reviewCount = item?.CustomerReviews?.Count || 0;

  // Affiliate URL
  const affiliateUrl = item?.DetailPageURL || `https://www.amazon.in/dp/${asin}`;

  return {
    asin,
    title,
    image,
    price,
    currency,
    original_price: originalPrice,
    rating,
    review_count: reviewCount,
    url: affiliateUrl
  };
}

// ─── Rate Limiting (KV-based) ──────────────────────────
async function checkRateLimit(env, clientIP) {
  const maxRequests = parseInt(env.RATE_LIMIT_MAX || '10', 10);
  const windowSeconds = parseInt(env.RATE_LIMIT_WINDOW || '60', 10);
  const key = `ratelimit:${clientIP}`;

  try {
    const current = await env.TOKEN_CACHE.get(key);
    const count = current ? parseInt(current, 10) : 0;

    if (count >= maxRequests) {
      return { allowed: false, retryAfter: windowSeconds };
    }

    // Increment counter
    await env.TOKEN_CACHE.put(key, String(count + 1), {
      expirationTtl: windowSeconds
    });

    return { allowed: true };
  } catch (err) {
    // On KV error, allow request (fail open)
    console.warn('Rate limit check failed:', err);
    return { allowed: true };
  }
}

// ─── CORS Handling ─────────────────────────────────────
function getCORSHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowedOrigins = getAllowedOrigins(env);

  // Check if origin is allowed
  const isAllowed = allowedOrigins.some(allowed => {
    if (allowed === '*') return true;
    if (allowed.startsWith('*.')) {
      const domain = allowed.slice(2);
      return origin.endsWith(domain) || origin.endsWith('.' + domain);
    }
    return origin.includes(allowed);
  });

  return {
    'Access-Control-Allow-Origin': isAllowed ? origin : allowedOrigins[0] || '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400'
  };
}

function handleCORS(request, env) {
  const corsHeaders = getCORSHeaders(request, env);
  return new Response(null, { status: 204, headers: corsHeaders });
}

function getAllowedOrigins(env) {
  const origins = env.ALLOWED_ORIGINS || '*.example.com,localhost';
  return origins.split(',').map(o => o.trim()).filter(Boolean);
}

// ─── Utility ───────────────────────────────────────────
function jsonResponse(status, body, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...headers
    }
  });
}
