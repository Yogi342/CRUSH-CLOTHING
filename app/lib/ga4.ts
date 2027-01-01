import {normalizeTikTokContentId} from './tiktok';

export type GA4Item = {
  item_id: string;
  item_name: string;
  item_brand?: string;
  item_variant?: string;
  item_category?: string;
  price: number;
  quantity: number;
};

export type AnalyticsLine = {
  quantity: number;
  merchandise?: {
    id?: string;
    title?: string;
    product?: {title?: string; vendor?: string; productType?: string};
    price?: {amount?: string; currencyCode?: string};
  };
  cost?: {amountPerQuantity?: {amount?: string; currencyCode?: string}};
};

export function makeGA4Item(line: AnalyticsLine, quantity = line.quantity): GA4Item | null {
  const variant = line.merchandise;
  const id = normalizeTikTokContentId(variant?.id);
  const price = Number(line.cost?.amountPerQuantity?.amount ?? variant?.price?.amount);
  if (!id || !Number.isFinite(price) || price < 0 || !Number.isInteger(quantity) || quantity < 1) return null;
  return {
    item_id: id,
    item_name: variant?.product?.title || variant?.title || id,
    item_brand: variant?.product?.vendor || 'CRUSH CLOTHING',
    item_variant: variant?.title,
    item_category: variant?.product?.productType,
    price,
    quantity,
  };
}

function pushDataLayerEcommerce(
  event: string,
  ecommerce: Record<string, unknown>,
) {
  if (typeof window === 'undefined') return;
  const win = window as Window & {dataLayer?: Array<Record<string, unknown>>};
  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({ecommerce: null});
  win.dataLayer.push({event, ecommerce});
}

function isGtmActive(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as Window & {google_tag_manager?: Record<string, unknown>};
  return Boolean(win.google_tag_manager);
}

export function trackGA4PageView(url?: string, title?: string): boolean {
  if (typeof window === 'undefined') return false;
  const pageLocation = url || window.location.href;
  const pageTitle = title || document.title;
  const win = window as Window & {
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (...args: unknown[]) => void;
  };
  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({
    event: 'page_view',
    page_location: pageLocation,
    page_title: pageTitle,
  });
  if (isGtmActive() || typeof win.gtag !== 'function') return true;
  win.gtag('event', 'page_view', {
    page_location: pageLocation,
    page_title: pageTitle,
    transport_type: 'beacon',
  });
  return true;
}

export function trackGA4(
  event: 'view_item' | 'select_item' | 'add_to_cart' | 'remove_from_cart' | 'view_cart' | 'begin_checkout',
  currency: string | undefined,
  items: GA4Item[],
): boolean {
  if (typeof window === 'undefined' || !currency || !items.length) return false;
  const value = Math.round(items.reduce((sum, item) => sum + item.price * item.quantity, 0) * 100) / 100;
  pushDataLayerEcommerce(event, {currency, value, items});
  // When GTM is active, GTM reads dataLayer directly; avoid double-firing via gtag()
  if (isGtmActive()) return true;
  const gtag = (window as Window & {gtag?: (...args: unknown[]) => void}).gtag;
  if (typeof gtag !== 'function') return false;
  gtag('event', event, {currency, value, items, transport_type: 'beacon'});
  return true;
}

export function trackGA4Purchase(params: {
  transactionId: string;
  currency?: string;
  value: number;
  items: GA4Item[];
}): boolean {
  if (typeof window === 'undefined' || !params.transactionId) return false;
  const currency = params.currency || 'USD';
  const payload = {
    transaction_id: params.transactionId,
    currency,
    value: params.value,
    items: params.items,
  };
  pushDataLayerEcommerce('purchase', payload);
  if (isGtmActive()) return true;
  const gtag = (window as Window & {gtag?: (...args: unknown[]) => void}).gtag;
  if (typeof gtag !== 'function') return false;
  gtag('event', 'purchase', {...payload, transport_type: 'beacon'});
  return true;
}

export type StorefrontInteractionEvent =
  | 'size_advisor_opened'
  | 'product_video_played'
  | 'shipping_estimate_viewed'
  | 'return_policy_viewed'
  | 'product_reviews_viewed'
  | 'first_order_offer_interaction';

/**
 * Emit a non-PII custom storefront interaction event to dataLayer / GA4.
 */
export function trackGA4Interaction(
  event: StorefrontInteractionEvent,
  params: Record<string, string | number | boolean | undefined> = {},
): boolean {
  if (typeof window === 'undefined') return false;
  const safeParams: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue;
    // Never forward email, phone, address, or postal code fields
    if (/email|phone|address|zip|postal|name/i.test(key) && key !== 'product_name') continue;
    safeParams[key] = value;
  }
  const win = window as Window & {
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (...args: unknown[]) => void;
  };
  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({event, ...safeParams});
  if (isGtmActive() || typeof win.gtag !== 'function') return true;
  win.gtag('event', event, {...safeParams, transport_type: 'beacon'});
  return true;
}
