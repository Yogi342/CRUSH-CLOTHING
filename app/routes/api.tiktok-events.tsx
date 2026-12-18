import type {Route} from './+types/api.tiktok-events';
import {getClientIp, validateSameOrigin} from '~/lib/security.server';
import {sendTikTokServerEvent} from '~/lib/tiktok.server';

const ALLOWED_EVENTS = new Set([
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

export async function action({request, context}: Route.ActionArgs) {
  if (request.method !== 'POST') {
    return Response.json({ok: false}, {status: 405});
  }

  validateSameOrigin(request);

  try {
    const body = (await request.json()) as {
      event?: string;
      eventId?: string;
      url?: string;
      properties?: Record<string, unknown>;
    };

    const eventName = String(body?.event || '').trim();
    const eventId = String(body?.eventId || '').trim();
    if (!ALLOWED_EVENTS.has(eventName) || !eventId) {
      return Response.json({ok: false}, {status: 400});
    }

    const result = await sendTikTokServerEvent(context.env, {
      event: eventName,
      eventId,
      url: typeof body.url === 'string' ? body.url : request.headers.get('Referer') || undefined,
      userAgent: request.headers.get('User-Agent') || undefined,
      clientIp: getClientIp(request) || undefined,
      properties: body.properties || {},
    });

    return Response.json(result);
  } catch {
    return Response.json({ok: false}, {status: 400});
  }
}
