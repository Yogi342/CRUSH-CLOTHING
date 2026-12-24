/**
 * Client-side Klaviyo event tracker (_learnq) with safe queueing.
 * Fires Viewed Product, Added to Cart, and Started Checkout when Klaviyo onsite JS is loaded.
 */

declare global {
  interface Window {
    _learnq?: Array<unknown[]>;
  }
}

export function trackKlaviyoEvent(
  eventName: 'Viewed Product' | 'Added to Cart' | 'Started Checkout',
  properties: Record<string, unknown>,
): void {
  if (typeof window === 'undefined') return;
  try {
    window._learnq = window._learnq || [];
    window._learnq.push(['track', eventName, properties]);
  } catch {
    // Never break storefront interactions on analytics errors
  }
}

export function identifyKlaviyoClient(email: string, firstName?: string): void {
  if (typeof window === 'undefined' || !email) return;
  try {
    window._learnq = window._learnq || [];
    window._learnq.push([
      'identify',
      {
        $email: email.trim().toLowerCase(),
        ...(firstName ? {$first_name: firstName} : {}),
      },
    ]);
  } catch {
    // ignore
  }
}
