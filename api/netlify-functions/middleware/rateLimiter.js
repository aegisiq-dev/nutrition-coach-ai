/**
 * In-memory Rate Limiter for Netlify Functions
 * Prevents brute force login attacks and API abuse.
 * 
 * NOTE: In-memory storage resets on cold starts. For distributed
 * environments, consider using a Redis-based limiter.
 */

const store = new Map();

// Clean up expired entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (now > entry.resetTime) {
      store.delete(key);
    }
  }
}, 5 * 60 * 1000);

/**
 * Check rate limit for a given key.
 * @param {string} key - Unique identifier (e.g., IP or email)
 * @param {number} maxAttempts - Max allowed attempts in the window
 * @param {number} windowMs - Time window in milliseconds
 * @returns {{ allowed: boolean, remaining: number, retryAfterMs: number }}
 */
function checkRateLimit(key, maxAttempts = 5, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  let entry = store.get(key);

  if (!entry || now > entry.resetTime) {
    entry = { count: 0, resetTime: now + windowMs };
    store.set(key, entry);
  }

  entry.count++;

  if (entry.count > maxAttempts) {
    const retryAfterMs = entry.resetTime - now;
    return { allowed: false, remaining: 0, retryAfterMs };
  }

  return { allowed: true, remaining: maxAttempts - entry.count, retryAfterMs: 0 };
}

/**
 * Get client IP from event headers
 */
function getClientIpFromEvent(event) {
  return (
    event.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    event.headers['client-ip'] ||
    event.headers['x-real-ip'] ||
    'unknown'
  );
}

/**
 * Build a rate-limit exceeded response
 */
function rateLimitResponse(retryAfterMs, headers = {}) {
  const retryAfterSec = Math.ceil(retryAfterMs / 1000);
  return {
    statusCode: 429,
    headers: {
      'Content-Type': 'application/json',
      'Retry-After': String(retryAfterSec),
      ...headers,
    },
    body: JSON.stringify({
      success: false,
      error: 'Too many attempts. Please try again later.',
      error_code: 'ERR_RATE_LIMIT',
      retry_after_seconds: retryAfterSec,
    }),
  };
}

module.exports = { checkRateLimit, getClientIpFromEvent, rateLimitResponse };
