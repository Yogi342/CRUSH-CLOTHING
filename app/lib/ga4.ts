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

export function trackGA4(
  event: 'view_item' | 'add_to_cart' | 'remove_from_cart' | 'view_cart' | 'begin_checkout',
  currency: string | undefined,
  items: GA4Item[],
): boolean {
  if (typeof window === 'undefined' || !currency || !items.length) return false;
  const gtag = (window as Window & {gtag?: (...args: unknown[]) => void}).gtag;
  if (typeof gtag !== 'function') return false;
  const value = Math.round(items.reduce((sum, item) => sum + item.price * item.quantity, 0) * 100) / 100;
  gtag('event', event, {currency, value, items});
  return true;
}
