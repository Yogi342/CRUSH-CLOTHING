export const DEFAULT_TIKTOK_PIXEL_ID = 'DCBAG2JC77U3LP06R6P0';

export interface TikTokContentItem {
  content_id: string;
  content_type?: 'product' | 'product_group';
  content_name?: string;
  content_category?: string;
  price?: number;
  num_items?: number;
  brand?: string;
}

export interface TikTokTrackPayload {
  contents?: TikTokContentItem[];
  value?: number;
  currency?: string;
  search_string?: string;
  description?: string;
  status?: string;
}

export interface TikTokPiiInput {
  email?: string | null;
  phoneNumber?: string | null;
  externalId?: string | null;
}

declare global {
  interface Window {
    ttq?: {
      page: () => void;
      track: (
        event: string,
        payload?: TikTokTrackPayload,
        options?: {event_id?: string},
      ) => void;
      identify: (data: {
        email?: string;
        phone_number?: string;
        external_id?: string;
      }) => void;
      load: (id: string, config?: Record<string, unknown>) => void;
    };
  }
}

let cachedClientIp = '';
let lastIdentifyFingerprint = '';

export function setTikTokClientIp(ip?: string | null): void {
  if (typeof ip === 'string' && ip.trim()) {
    cachedClientIp = ip.trim();
  }
}

export function getTikTokClientIp(): string {
  return cachedClientIp;
}

export function normalizeTikTokContentId(rawId?: string | null): string {
  if (!rawId) return '';
  const parts = String(rawId).split('/');
  return parts[parts.length - 1] || String(rawId);
}

/**
 * Client-side SHA-256 hex digest using Web Crypto for TikTok Advanced Matching.
 */
export async function sha256Hex(rawValue: string): Promise<string> {
  if (typeof window === 'undefined' || !window.crypto?.subtle) return '';
  const encoded = new TextEncoder().encode(rawValue);
  const digest = await window.crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function getTtq() {
  if (typeof window === 'undefined') return null;
  return window.ttq && typeof window.ttq.track === 'function' ? window.ttq : null;
}

/**
 * Identifies customer PII (email, phone_number, external_id) using client-side SHA-256 hashing.
 * Call before tracking events whenever PII is present.
 */
export async function identifyTikTokUser(pii?: TikTokPiiInput | null): Promise<void> {
  if (typeof window === 'undefined' || !window.ttq?.identify || !pii) return;

  const normEmail = pii.email ? pii.email.trim().toLowerCase() : '';
  const normPhone = pii.phoneNumber
    ? pii.phoneNumber.replace(/[^\d+]/g, '').trim()
    : '';
  const normExternalId = pii.externalId ? pii.externalId.trim() : '';

  if (!normEmail && !normPhone && !normExternalId) return;

  const fingerprint = `${normEmail}|${normPhone}|${normExternalId}`;
  if (fingerprint === lastIdentifyFingerprint) return;

  const [emailHash, phoneHash, externalIdHash] = await Promise.all([
    normEmail ? sha256Hex(normEmail) : Promise.resolve(''),
    normPhone ? sha256Hex(normPhone) : Promise.resolve(''),
    normExternalId ? sha256Hex(normExternalId) : Promise.resolve(''),
  ]);

  const payload: {email?: string; phone_number?: string; external_id?: string} =
    {};
  if (emailHash) payload.email = emailHash;
  if (phoneHash) payload.phone_number = phoneHash;
  if (externalIdHash) payload.external_id = externalIdHash;

  if (Object.keys(payload).length > 0 && typeof window.ttq?.identify === 'function') {
    lastIdentifyFingerprint = fingerprint;
    window.ttq.identify(payload);
  }
}

export function trackTikTokPageView(): void {
  if (typeof window === 'undefined') return;
  if (window.ttq && typeof window.ttq.page === 'function') {
    window.ttq.page();
  }
}

const SERVER_FORWARDED_EVENTS = new Set([
  'ViewContent',
  'AddToWishlist',
  'Search',
  'AddToCart',
  'InitiateCheckout',
  'AddPaymentInfo',
  'CompleteRegistration',
  'PlaceAnOrder',
  'Purchase',
  'Contact',
]);

export function trackTikTokEvent(
  eventName: string,
  payload?: TikTokTrackPayload,
): void {
  const ttq = getTtq();
  if (!ttq) return;
  const eventId = `crush_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  ttq.track(eventName, payload, {event_id: eventId});

  if (typeof window !== 'undefined' && SERVER_FORWARDED_EVENTS.has(eventName)) {
    void fetch('/api/tiktok-events', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      keepalive: true,
      body: JSON.stringify({
        event: eventName,
        eventId,
        url: window.location.href,
        properties: payload || {},
      }),
    }).catch(() => {});
  }
}

export function trackTikTokViewContent(params: {
  contentId?: string | null;
  contentName: string;
  contentCategory?: string;
  price?: number | string | null;
  numItems?: number;
  brand?: string;
  currency?: string | null;
}): void {
  const numItems = Math.max(1, params.numItems ?? 1);
  const unitPrice = Number(params.price ?? 0) || 0;
  const contentId =
    normalizeTikTokContentId(params.contentId) || params.contentName;
  trackTikTokEvent('ViewContent', {
    contents: [
      {
        content_id: contentId,
        content_type: 'product',
        content_name: params.contentName,
        content_category: params.contentCategory || 'Apparel',
        price: unitPrice,
        num_items: numItems,
        brand: params.brand || 'CRUSH CLOTHING',
      },
    ],
    value: Number((unitPrice * numItems).toFixed(2)),
    currency: params.currency || 'USD',
  });
}

export function trackTikTokAddToWishlist(params: {
  contentId?: string | null;
  contentName: string;
  price?: number | string | null;
  numItems?: number;
  currency?: string | null;
}): void {
  const numItems = Math.max(1, params.numItems ?? 1);
  const unitPrice = Number(params.price ?? 0) || 0;
  const contentId =
    normalizeTikTokContentId(params.contentId) || params.contentName;
  trackTikTokEvent('AddToWishlist', {
    contents: [
      {
        content_id: contentId,
        content_type: 'product',
        content_name: params.contentName,
        num_items: numItems,
      },
    ],
    value: Number((unitPrice * numItems).toFixed(2)),
    currency: params.currency || 'USD',
  });
}

export function trackTikTokSearch(params: {
  searchString: string;
  contents?: TikTokContentItem[];
  value?: number | string | null;
  currency?: string | null;
}): void {
  const trimmed = params.searchString.trim();
  if (!trimmed) return;
  trackTikTokEvent('Search', {
    contents:
      params.contents && params.contents.length > 0
        ? params.contents
        : [
            {
              content_id: trimmed.toLowerCase().slice(0, 64),
              content_type: 'product_group',
              content_name: trimmed,
            },
          ],
    value: Number(params.value ?? 0) || 0,
    currency: params.currency || 'USD',
    search_string: trimmed,
  });
}

export function trackTikTokAddToCart(params: {
  contentId?: string | null;
  contentName: string;
  price?: number | string | null;
  numItems?: number;
  currency?: string | null;
  description?: string | null;
}): void {
  const numItems = Math.max(1, params.numItems ?? 1);
  const unitPrice = Number(params.price ?? 0) || 0;
  const totalValue = Number((unitPrice * numItems).toFixed(2));
  const contentId =
    normalizeTikTokContentId(params.contentId) || params.contentName;
  trackTikTokEvent('AddToCart', {
    contents: [
      {
        content_id: contentId,
        content_type: 'product',
        content_name: params.contentName,
        price: unitPrice,
        num_items: numItems,
      },
    ],
    value: totalValue,
    currency: params.currency || 'USD',
  });
}

export function trackTikTokAddPaymentInfo(params: {
  contents: TikTokContentItem[];
  value?: number | string | null;
  currency?: string | null;
  description?: string | null;
  status?: string;
}): void {
  trackTikTokEvent('AddPaymentInfo', {
    contents: params.contents,
    value: Number(params.value ?? 0) || 0,
    currency: params.currency || 'USD',
    status: params.status || 'submitted',
  });
}

export function trackTikTokInitiateCheckout(params: {
  contents: TikTokContentItem[];
  value?: number | string | null;
  currency?: string | null;
  description?: string | null;
}): void {
  trackTikTokEvent('InitiateCheckout', {
    contents: params.contents,
    value: Number(params.value ?? 0) || 0,
    currency: params.currency || 'USD',
  });
}

export function trackTikTokPlaceAnOrder(params: {
  contents: TikTokContentItem[];
  value?: number | string | null;
  currency?: string | null;
}): void {
  trackTikTokEvent('PlaceAnOrder', {
    contents: params.contents,
    value: Number(params.value ?? 0) || 0,
    currency: params.currency || 'USD',
  });
}

export function trackTikTokCompleteRegistration(params: {
  contents?: TikTokContentItem[];
  contentId?: string;
  contentName?: string;
  value?: number | string | null;
  currency?: string | null;
}): void {
  trackTikTokEvent('CompleteRegistration', {
    contents: params.contents || [
      {
        content_id: params.contentId || 'atelier-account',
        content_type: 'product_group',
        content_name: params.contentName || 'CRUSH Client Registration',
      },
    ],
    value: Number(params.value ?? 0) || 0,
    currency: params.currency || 'USD',
  });
}

export function trackTikTokPurchase(params: {
  contents: TikTokContentItem[];
  value?: number | string | null;
  currency?: string | null;
}): void {
  trackTikTokEvent('Purchase', {
    contents: params.contents,
    value: Number(params.value ?? 0) || 0,
    currency: params.currency || 'USD',
  });
}
