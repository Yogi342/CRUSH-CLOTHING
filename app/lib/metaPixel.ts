export const DEFAULT_META_PIXEL_ID = '2570636806774879';

type FbqFn = ((...args: any[]) => void) & {
  callMethod?: (...args: any[]) => void;
  push?: (...args: any[]) => void;
  loaded?: boolean;
  version?: string;
  queue?: any[];
};

declare global {
  interface Window {
    fbq?: FbqFn;
    _fbq?: FbqFn;
  }
}

let initializedPixelId: string | null = null;

function isMetaAllowedHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  if (
    host.endsWith('.myshopify.dev') ||
    host === 'localhost' ||
    host === '127.0.0.1'
  ) {
    return false;
  }
  if (typeof navigator !== 'undefined' && navigator.webdriver) {
    return false;
  }
  return true;
}

function ensureFbqStub(): FbqFn | null {
  if (typeof window === 'undefined' || !isMetaAllowedHost()) return null;
  if (window.fbq) return window.fbq;

  const fbq: FbqFn = function (...args: any[]) {
    if (fbq.callMethod) {
      fbq.callMethod(...args);
    } else if (fbq.queue) {
      fbq.queue.push(args);
    }
  };
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = '2.0';
  fbq.queue = [];
  window.fbq = fbq;
  if (!window._fbq) window._fbq = fbq;
  return fbq;
}

export function initMetaPixel(pixelId: string = DEFAULT_META_PIXEL_ID): void {
  if (typeof window === 'undefined' || !isMetaAllowedHost()) return;
  const cleanId = String(pixelId || '').trim();
  if (!/^\d{10,20}$/.test(cleanId)) return;

  const fbq = ensureFbqStub();
  if (!fbq) return;

  if (initializedPixelId !== cleanId) {
    fbq('init', cleanId);
    initializedPixelId = cleanId;
  }
}

function ensureMetaInitialized(): FbqFn | null {
  const fbq = ensureFbqStub();
  if (!fbq) return null;
  if (!initializedPixelId) {
    fbq('init', DEFAULT_META_PIXEL_ID);
    initializedPixelId = DEFAULT_META_PIXEL_ID;
  }
  return fbq;
}

export function normalizeMetaContentId(id?: string | null): string {
  if (!id) return '';
  const raw = String(id).trim();
  const tail = raw.split('/').pop() || raw;
  return tail.replace(/[^A-Za-z0-9_-]/g, '');
}

function makeEventId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function trackMetaPageView(): void {
  if (typeof window === 'undefined') return;
  const fbq = ensureMetaInitialized();
  if (!fbq) return;
  fbq('track', 'PageView', {}, {eventID: makeEventId('pv')});
}

export function trackMetaViewContent({
  contentId,
  contentName,
  category,
  value,
  currency = 'USD',
}: {
  contentId: string;
  contentName: string;
  category?: string;
  value?: number;
  currency?: string;
}): void {
  if (typeof window === 'undefined') return;
  const fbq = ensureMetaInitialized();
  if (!fbq) return;

  const cleanId = normalizeMetaContentId(contentId) || contentName;
  const numValue = Number(value ?? 0);

  fbq(
    'track',
    'ViewContent',
    {
      content_ids: [cleanId],
      content_name: contentName,
      content_type: 'product',
      ...(category ? {content_category: category} : {}),
      currency: currency || 'USD',
      value: Number.isFinite(numValue) ? numValue : 0,
    },
    {eventID: makeEventId('vc')},
  );
}

export function trackMetaAddToCart({
  contentId,
  contentName,
  value,
  currency = 'USD',
  quantity = 1,
}: {
  contentId: string;
  contentName: string;
  value?: number;
  currency?: string;
  quantity?: number;
}): void {
  if (typeof window === 'undefined') return;
  const fbq = ensureMetaInitialized();
  if (!fbq) return;

  const cleanId = normalizeMetaContentId(contentId) || contentName;
  const numValue = Number(value ?? 0);

  fbq(
    'track',
    'AddToCart',
    {
      content_ids: [cleanId],
      contents: [
        {
          id: cleanId,
          quantity: Math.max(1, Number(quantity) || 1),
          item_price: Number.isFinite(numValue) ? numValue : 0,
        },
      ],
      content_name: contentName,
      content_type: 'product',
      currency: currency || 'USD',
      value: Number.isFinite(numValue) ? numValue * Math.max(1, Number(quantity) || 1) : 0,
    },
    {eventID: makeEventId('atc')},
  );
}

export function trackMetaInitiateCheckout({
  contents,
  numItems,
  value,
  currency = 'USD',
}: {
  contents: Array<{id: string; quantity: number; item_price?: number}>;
  numItems: number;
  value: number;
  currency?: string;
}): void {
  if (typeof window === 'undefined') return;
  const fbq = ensureMetaInitialized();
  if (!fbq) return;

  const cleanContents = contents.map((c) => ({
    id: normalizeMetaContentId(c.id) || c.id,
    quantity: Math.max(1, Number(c.quantity) || 1),
    item_price: Number.isFinite(Number(c.item_price)) ? Number(c.item_price) : 0,
  }));

  fbq(
    'track',
    'InitiateCheckout',
    {
      content_ids: cleanContents.map((c) => c.id),
      contents: cleanContents,
      content_type: 'product',
      num_items: Math.max(1, Number(numItems) || 1),
      currency: currency || 'USD',
      value: Number.isFinite(Number(value)) ? Number(value) : 0,
    },
    {eventID: makeEventId('ic')},
  );
}
