export const DEFAULT_TIKTOK_PIXEL_ID = 'DCBAG2JC77U3LP06R6P0';

export interface TikTokContentItem {
  content_id: string;
  content_type?: 'product' | 'product_group';
  content_name?: string;
  content_category?: string;
  quantity?: number;
  price?: number;
}

export interface TikTokTrackPayload {
  contents?: TikTokContentItem[];
  content_id?: string;
  content_type?: 'product' | 'product_group';
  content_name?: string;
  value?: number;
  currency?: string;
  query?: string;
  description?: string;
}

declare global {
  interface Window {
    ttq?: {
      page: () => void;
      track: (event: string, payload?: TikTokTrackPayload) => void;
      identify: (data: Record<string, string>) => void;
      load: (id: string, config?: Record<string, unknown>) => void;
    };
  }
}

export function normalizeTikTokContentId(rawId?: string | null): string {
  if (!rawId) return '';
  const parts = String(rawId).split('/');
  return parts[parts.length - 1] || String(rawId);
}

function getTtq() {
  if (typeof window === 'undefined') return null;
  return window.ttq && typeof window.ttq.track === 'function' ? window.ttq : null;
}

export function trackTikTokPageView(): void {
  if (typeof window === 'undefined') return;
  if (window.ttq && typeof window.ttq.page === 'function') {
    window.ttq.page();
  }
}

export function trackTikTokEvent(
  eventName: string,
  payload?: TikTokTrackPayload,
): void {
  const ttq = getTtq();
  if (!ttq) return;
  ttq.track(eventName, payload);
}

export function trackTikTokViewContent(params: {
  contentId?: string | null;
  contentName: string;
  contentCategory?: string;
  price?: number | string | null;
  currency?: string | null;
}): void {
  const numericPrice = Number(params.price ?? 0) || 0;
  const contentId = normalizeTikTokContentId(params.contentId) || params.contentName;
  trackTikTokEvent('ViewContent', {
    contents: [
      {
        content_id: contentId,
        content_type: 'product',
        content_name: params.contentName,
        content_category: params.contentCategory,
        quantity: 1,
        price: numericPrice,
      },
    ],
    value: numericPrice,
    currency: params.currency || 'USD',
  });
}

export function trackTikTokAddToCart(params: {
  contentId?: string | null;
  contentName: string;
  contentCategory?: string;
  price?: number | string | null;
  quantity?: number;
  currency?: string | null;
}): void {
  const qty = Math.max(1, params.quantity ?? 1);
  const unitPrice = Number(params.price ?? 0) || 0;
  const totalValue = Number((unitPrice * qty).toFixed(2));
  const contentId = normalizeTikTokContentId(params.contentId) || params.contentName;
  trackTikTokEvent('AddToCart', {
    contents: [
      {
        content_id: contentId,
        content_type: 'product',
        content_name: params.contentName,
        content_category: params.contentCategory,
        quantity: qty,
        price: unitPrice,
      },
    ],
    value: totalValue,
    currency: params.currency || 'USD',
  });
}

export function trackTikTokInitiateCheckout(params: {
  contents: TikTokContentItem[];
  value?: number | string | null;
  currency?: string | null;
}): void {
  const totalValue = Number(params.value ?? 0) || 0;
  trackTikTokEvent('InitiateCheckout', {
    contents: params.contents,
    value: totalValue,
    currency: params.currency || 'USD',
  });
}

export function trackTikTokSearch(query: string): void {
  const trimmed = query.trim();
  if (!trimmed) return;
  trackTikTokEvent('Search', {query: trimmed});
}
