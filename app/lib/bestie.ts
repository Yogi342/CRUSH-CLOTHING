export const BESTIE_DISCOUNT_CODE = 'BESTIE15';
export const BESTIE_OFFER_LABEL = '15% OFF';
export const BESTIE_MIN_ORDER_LABEL = '$75+';
export const BESTIE_REWARD_LABEL = '$10 Credit';
export const BESTIE_TTL_HOURS = 48;
export const BESTIE_TTL_MS = BESTIE_TTL_HOURS * 60 * 60 * 1000;

export interface BestiePassSession {
  code: string;
  referrer: string | null;
  expiresAt: number;
}

export function buildBestiePassUrl({
  origin,
  redirectPath,
  referrer,
  expiresAt = Date.now() + BESTIE_TTL_MS,
}: {
  origin: string;
  redirectPath?: string;
  referrer?: string | null;
  expiresAt?: number;
}): string {
  const safePath =
    redirectPath && redirectPath.startsWith('/') && !redirectPath.startsWith('//')
      ? redirectPath
      : '/collections/all';
  const url = new URL(`/discount/${BESTIE_DISCOUNT_CODE}`, origin);
  url.searchParams.set('redirect', safePath);
  url.searchParams.set('exp', String(expiresAt));
  const cleanRef = (referrer || '').trim().toLowerCase().slice(0, 120);
  if (cleanRef) {
    url.searchParams.set('bestie', cleanRef);
  }
  return url.toString();
}

export function buildBestieShareMessage(
  shareUrl: string,
  productTitle?: string | null,
): string {
  const itemText = productTitle
    ? `this piece (${productTitle}) or anything else`
    : 'anything';
  return `Hey bestie! I unlocked a 48h VIP Pass on CRUSH CLOTHING — get ${BESTIE_OFFER_LABEL} (${BESTIE_MIN_ORDER_LABEL} orders) ${itemText} with my private link before it expires: ${shareUrl}`;
}

export function formatBestieCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}
