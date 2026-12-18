import {DEFAULT_TIKTOK_PIXEL_ID} from '~/lib/tiktok';

export interface TikTokServerEventPayload {
  event: string;
  eventId: string;
  url?: string;
  userAgent?: string;
  clientIp?: string;
  emailHash?: string;
  phoneHash?: string;
  externalIdHash?: string;
  properties?: Record<string, unknown>;
}

const TIKTOK_EVENTS_API_URL =
  'https://business-api.tiktok.com/open_api/v1.3/event/track/';

export async function sendTikTokServerEvent(
  env: Env,
  payload: TikTokServerEventPayload,
): Promise<{ok: boolean; skipped?: string}> {
  const accessToken = (env.TIKTOK_EVENTS_API_TOKEN || '').trim();
  const pixelCode = (
    env.PUBLIC_TIKTOK_PIXEL_ID || DEFAULT_TIKTOK_PIXEL_ID
  ).trim();

  if (!accessToken || !pixelCode) {
    return {ok: true, skipped: 'missing_token'};
  }

  const user: Record<string, unknown> = {};
  if (payload.emailHash) user.email = payload.emailHash;
  if (payload.phoneHash) user.phone_number = payload.phoneHash;
  if (payload.externalIdHash) user.external_id = payload.externalIdHash;
  if (payload.clientIp) user.ip = payload.clientIp;
  if (payload.userAgent) user.user_agent = payload.userAgent;

  const body = {
    event_source: 'web',
    event_source_id: pixelCode,
    data: [
      {
        event: payload.event,
        event_time: Math.floor(Date.now() / 1000),
        event_id: payload.eventId,
        page: payload.url ? {url: payload.url} : undefined,
        user,
        properties: payload.properties || {},
      },
    ],
  };

  try {
    const res = await fetch(TIKTOK_EVENTS_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Access-Token': accessToken,
      },
      body: JSON.stringify(body),
    });
    return {ok: res.ok};
  } catch {
    return {ok: false};
  }
}
