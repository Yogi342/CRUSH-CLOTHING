/**
 * CRUSH CLOTHING — Storefront Security & Request Validation Suite
 * Zero-trust validation for origins, mutation CSRF defenses, open-redirect mitigation,
 * in-memory rate limiting, and defensive input sanitization.
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

function cleanupRateLimitStore(now: number) {
  if (rateLimitStore.size > 2000) {
    for (const [key, entry] of rateLimitStore.entries()) {
      if (entry.resetAt <= now) {
        rateLimitStore.delete(key);
      }
    }
  }
}

/**
 * Extracts client IP from Cloudflare Workers / Oxygen headers.
 */
export function getClientIp(request: Request): string {
  return (
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-real-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    ''
  );
}

/**
 * Sliding window rate-limiting guard for state-altering requests.
 */
export function checkRateLimit(
  request: Request,
  {
    prefix = 'global',
    limit = 120,
    windowSeconds = 60,
  }: {prefix?: string; limit?: number; windowSeconds?: number} = {},
): {allowed: boolean; remaining: number; retryAfter?: number} {
  const ip = getClientIp(request) || 'unknown';
  const now = Date.now();
  const key = `${prefix}:${ip}`;

  cleanupRateLimitStore(now);

  const entry = rateLimitStore.get(key);
  if (!entry || entry.resetAt <= now) {
    rateLimitStore.set(key, {count: 1, resetAt: now + windowSeconds * 1000});
    return {allowed: true, remaining: limit - 1};
  }

  if (entry.count >= limit) {
    const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
    return {allowed: false, remaining: 0, retryAfter};
  }

  entry.count += 1;
  return {allowed: true, remaining: limit - entry.count};
}

/**
 * Validates that an incoming mutation request originates from an allowed host.
 * Throws Response (403 Forbidden) if cross-origin CSRF violation is detected.
 */
export function validateSameOrigin(request: Request): void {
  // Only mutation methods need strict CSRF origin verification
  const method = request.method.toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    return;
  }

  const origin = request.headers.get('Origin');
  const referer = request.headers.get('Referer');
  const host = request.headers.get('Host');

  if (!host) {
    return; // Allow internal worker invocations where host is managed by runtime
  }

  const allowedOrigins = [
    host,
    `http://${host}`,
    `https://${host}`,
    'localhost:3000',
    'localhost:3001',
    'localhost:3002',
    '127.0.0.1:3000',
    '127.0.0.1:3001',
  ];

  if (origin) {
    try {
      const originHost = new URL(origin).host;
      if (!allowedOrigins.includes(origin) && !allowedOrigins.includes(originHost)) {
        throw new Response('Forbidden: Cross-Origin Request Blocked by CRUSH Security Policy', {
          status: 403,
          statusText: 'Forbidden',
        });
      }
    } catch (err) {
      if (err instanceof Response) throw err;
      throw new Response('Bad Request: Invalid Origin Header', {status: 400});
    }
    return;
  }

  if (referer) {
    try {
      const refererHost = new URL(referer).host;
      if (!allowedOrigins.includes(refererHost)) {
        throw new Response('Forbidden: Cross-Origin Referer Blocked by CRUSH Security Policy', {
          status: 403,
          statusText: 'Forbidden',
        });
      }
    } catch (err) {
      if (err instanceof Response) throw err;
      throw new Response('Bad Request: Invalid Referer Header', {status: 400});
    }
  }
}

/**
 * Mitigates Open Redirect (CWE-601) and HTTP Response Splitting attacks.
 * Guarantees that redirected URLs are strictly relative paths on the current origin.
 */
export function safeRedirect(to: unknown, defaultRedirect = '/'): string {
  if (!to || typeof to !== 'string') {
    return defaultRedirect;
  }

  const trimmed = to.trim();

  // Disallow empty, protocol-relative (//evil.com), or backslash evasion (/\\evil.com, \\evil.com)
  if (
    !trimmed ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    trimmed.startsWith('\\') ||
    trimmed.startsWith('\\\\')
  ) {
    return defaultRedirect;
  }

  // Disallow URI schemes (javascript:, data:, vbscript:, http:, https:, etc.)
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return defaultRedirect;
  }

  // Disallow CRLF or null bytes to prevent header injection
  if (/[\r\n\0]/.test(trimmed)) {
    return defaultRedirect;
  }

  // Ensure path starts with a single forward slash
  if (!trimmed.startsWith('/')) {
    return defaultRedirect;
  }

  return trimmed;
}

/**
 * Strips dangerous HTML tags, null bytes, and script characters from user strings.
 */
export function sanitizeString(value: unknown, maxLength = 255): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\0/g, '') // remove null bytes
    .replace(/<[^>]*>/g, '') // strip HTML tags
    .trim()
    .slice(0, maxLength);
}

/**
 * Sanitizes search queries to protect against payload stuffing and ReDoS.
 */
export function sanitizeSearchQuery(query: unknown, maxLength = 100): string {
  const sanitized = sanitizeString(query, maxLength);
  // Remove unbalanced special characters that could affect search parsing
  return sanitized.replace(/[^\w\s\-'"]/gi, ' ').replace(/\s+/g, ' ').trim();
}

const GOOD_CRAWLER_RE =
  /googlebot|google-inspectiontool|adsbot-google|mediapartners-google|storebot-google|bingbot|msnbot|pinterest|tiktok|facebookexternalhit|applebot|shopify|lighthouse/i;

const BAD_BOT_UA_RE =
  /nikto|sqlmap|zgrab|masscan|nmap|scrapy|dirbuster|gobuster|wpscan|acunetix|nessus|python-requests|go-http-client|libwww-perl|curl\/\d|wget\//i;

/**
 * Identifies abusive scanner/scraper user-agents while never blocking legitimate search/ad crawlers.
 */
export function isBadBotUserAgent(request: Request): boolean {
  const ua = request.headers.get('user-agent') || '';
  if (!ua.trim()) return false;
  if (GOOD_CRAWLER_RE.test(ua)) return false;
  return BAD_BOT_UA_RE.test(ua);
}

/**
 * Checks hidden honeypot form field (_website_hp) that human shoppers never fill.
 */
export function isHoneypotTriggered(formData: FormData | null | undefined): boolean {
  if (!formData) return false;
  const val = formData.get('_website_hp');
  return typeof val === 'string' && val.trim().length > 0;
}
