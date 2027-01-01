import type {Route} from './+types/api.tiktok-events';
import {getClientIp, validateSameOrigin} from '~/lib/security.server';
import {sendTikTokServerEvent} from '~/lib/tiktok.server';

// Only pre-checkout storefront events are accepted from browser calls.
// Purchase / PlaceAnOrder must come strictly from verified Shopify Checkout / webhooks.
const ALLOWED_EVENTS = new Set([
  'ViewContent',
  'AddToWishlist',
  'Search',
  'AddToCart',
  'InitiateCheckout',
  'AddPaymentInfo',
  'CompleteRegistration',
  'Contact',
]);

export async function action({request, context}: Route.ActionArgs) {
  if (request.method !== 'POST') {
    return Response.json({ok: false}, {status: 405});
  }

  validateSameOrigin(request);

  const reqHost = new URL(request.url).hostname;
  if (
    reqHost.endsWith('.myshopify.dev') ||
    reqHost === 'localhost' ||
    reqHost === '127.0.0.1'
  ) {
    return Response.json({ok: true, skipped: true, reason: 'preview_host'});
  }

  try {
    const body = (await request.json()) as {
      event?: string;
      eventId?: string;
      url?: string;
      properties?: Record<string, unknown>;
    };

    const eventName = String(body?.event || '').trim();
    const eventId = String(body?.eventId || '').trim();
    if (!ALLOWED_EVENTS.has(eventName) || !/^crush_\d+_[a-z0-9]{4,12}$/i.test(eventId)) {
      return Response.json({ok: false}, {status: 400});
    }

    const reqOrigin = new URL(request.url).origin;
    let safeUrl: string | undefined;
    if (typeof body.url === 'string') {
      try {
        const parsed = new URL(body.url);
        if (parsed.origin === reqOrigin) safeUrl = parsed.toString();
      } catch {
        safeUrl = undefined;
      }
    }

    const result = await sendTikTokServerEvent(context.env, {
      event: eventName,
      eventId,
      url: safeUrl || request.headers.get('Referer') || undefined,
      userAgent: request.headers.get('User-Agent') || undefined,
      clientIp: getClientIp(request) || undefined,
      properties: body.properties || {},
    });

    return Response.json(result);
  } catch {
    return Response.json({ok: false}, {status: 400});
  }
}
