import type {Route} from './+types/api.reviews';
import {trackKlaviyoCustomEvent} from '~/lib/otp.server';
import {checkRateLimit, validateSameOrigin} from '~/lib/security.server';

export interface ProductReviewItem {
  id: string;
  author: string;
  rating: number;
  fit: 'Runs Small' | 'True to Size' | 'Runs Large';
  sizePurchased: string;
  title: string;
  body: string;
  date: string;
  createdAt: number;
  helpfulCount: number;
  verified: boolean;
  photos?: string[];
  source?: 'judgeme' | 'atelier';
}

// Per-isolate server store so submitted reviews persist across page loads in the active worker
const SERVER_REVIEWS_BY_HANDLE = new Map<string, ProductReviewItem[]>();

function normalizeNumericProductId(rawId?: string | null): string {
  if (!rawId) return '';
  const parts = String(rawId).split('/');
  return parts[parts.length - 1] || '';
}

function formatRelativeDate(iso?: string): string {
  if (!iso) return 'Recently';
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return 'Recently';
  const diffDays = Math.max(0, Math.floor((Date.now() - ts) / 86400000));
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays} days ago`;
  const months = Math.floor(diffDays / 30);
  return `${months} ${months === 1 ? 'month' : 'months'} ago`;
}

async function fetchJudgeMeReviews(
  env: Env,
  numericProductId: string,
): Promise<ProductReviewItem[]> {
  const token = (env.JUDGEME_API_TOKEN || '').trim();
  const shopDomain = (
    env.JUDGEME_SHOP_DOMAIN ||
    env.PUBLIC_STORE_DOMAIN ||
    ''
  ).trim();
  if (!token || !shopDomain || !numericProductId) return [];

  try {
    const url = new URL('https://judge.me/api/v1/reviews');
    url.searchParams.set('api_token', token);
    url.searchParams.set('shop_domain', shopDomain);
    url.searchParams.set('external_id', numericProductId);
    url.searchParams.set('per_page', '25');

    const res = await fetch(url.toString());
    if (!res.ok) return [];
    const data = (await res.json()) as {reviews?: any[]};
    return (data?.reviews || [])
      .filter((r) => !r?.hidden && !r?.curated || r?.curated === 'ok')
      .map((r) => ({
        id: `jm-${r.id}`,
        author: r?.reviewer?.name || 'Verified Shopper',
        rating: Math.min(5, Math.max(1, Number(r?.rating || 5))),
        fit: 'True to Size' as const,
        sizePurchased: 'S',
        title: r?.title || 'Verified Review',
        body: r?.body || '',
        date: formatRelativeDate(r?.created_at),
        createdAt: r?.created_at ? new Date(r.created_at).getTime() : Date.now(),
        helpfulCount: Number(r?.votes_up || 0),
        verified: Boolean(r?.verified === 'buyer' || r?.verified === 'ok'),
        photos: Array.isArray(r?.pictures)
          ? r.pictures
              .map((p: any) => p?.urls?.compact || p?.urls?.original)
              .filter(Boolean)
              .slice(0, 3)
          : [],
        source: 'judgeme' as const,
      }));
  } catch {
    return [];
  }
}

export async function loader({request, context}: Route.LoaderArgs) {
  const url = new URL(request.url);
  const handle = (url.searchParams.get('handle') || '').trim().toLowerCase();
  const numericId = normalizeNumericProductId(url.searchParams.get('productId'));

  if (!handle) {
    return Response.json({reviews: [], judgemeConnected: false});
  }

  const judgemeReviews = await fetchJudgeMeReviews(context.env, numericId);
  const localServerReviews = SERVER_REVIEWS_BY_HANDLE.get(handle) || [];

  return Response.json({
    reviews: [...localServerReviews, ...judgemeReviews],
    judgemeConnected: Boolean((context.env.JUDGEME_API_TOKEN || '').trim()),
  });
}

export async function action({request, context}: Route.ActionArgs) {
  if (request.method !== 'POST') {
    return Response.json({error: 'Method not allowed'}, {status: 405});
  }

  validateSameOrigin(request);

  const rl = checkRateLimit(request, {
    prefix: 'api-reviews',
    limit: 5,
    windowSeconds: 60,
  });
  if (!rl.allowed) {
    return Response.json(
      {error: 'Too many review submissions. Please try again in a minute.'},
      {status: 429},
    );
  }

  const sessionUser = context.session?.get('customUser') as
    | {email?: string}
    | undefined;
  const isAuthenticated = Boolean(
    sessionUser?.email || context.session?.get('isDemoClient'),
  );

  try {
    const body = (await request.json()) as {
      handle?: string;
      productId?: string;
      author?: string;
      email?: string;
      rating?: number;
      fit?: 'Runs Small' | 'True to Size' | 'Runs Large';
      sizePurchased?: string;
      title?: string;
      body?: string;
      photos?: string[];
    };

    const handle = String(body?.handle || '').trim().toLowerCase();
    const author = String(body?.author || '').trim().slice(0, 60);
    const email = String(body?.email || sessionUser?.email || '')
      .trim()
      .toLowerCase()
      .slice(0, 120);
    const reviewBody = String(body?.body || '').trim().slice(0, 1200);
    const headline = String(body?.title || '').trim().slice(0, 120);
    const rating = Math.min(5, Math.max(1, Math.round(Number(body?.rating || 5))));
    const fit =
      body?.fit === 'Runs Small' || body?.fit === 'Runs Large'
        ? body.fit
        : 'True to Size';
    const sizePurchased = String(body?.sizePurchased || 'M').trim().slice(0, 12);

    if (!handle || !author || !reviewBody) {
      return Response.json(
        {error: 'Please provide your name and review notes.'},
        {status: 400},
      );
    }
    if (!isAuthenticated && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json(
        {error: 'Please enter a valid email address with your review.'},
        {status: 400},
      );
    }

    const photos = Array.isArray(body?.photos)
      ? body.photos
          .filter(
            (p) =>
              typeof p === 'string' &&
              (p.startsWith('data:image/') || p.startsWith('https://')),
          )
          .slice(0, 3)
      : [];

    const isVerified = isAuthenticated;

    const token = (context.env.JUDGEME_API_TOKEN || '').trim();
    const shopDomain = (
      context.env.JUDGEME_SHOP_DOMAIN ||
      context.env.PUBLIC_STORE_DOMAIN ||
      ''
    ).trim();
    const numericId = normalizeNumericProductId(body?.productId);

    // Forward to Judge.me API when configured
    if (token && shopDomain && numericId && email.includes('@')) {
      void fetch('https://judge.me/api/v1/reviews', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          shop_domain: shopDomain,
          platform: 'shopify',
          id: numericId,
          email,
          name: author,
          rating,
          title: headline || 'Atelier Review',
          body: `${reviewBody} (Size: ${sizePurchased}, Fit: ${fit})`,
        }),
      }).catch(() => {});
    }

    if (email.includes('@')) {
      void trackKlaviyoCustomEvent(
        'CRUSH_PRODUCT_REVIEW',
        {
          email,
          firstName: author,
          properties: {
            product_handle: handle,
            product_id: numericId || null,
            rating,
            fit,
            size_purchased: sizePurchased,
            title: headline || 'Atelier Fit Review',
            body: reviewBody,
            verified: isVerified,
          },
        },
        context.env,
      );
    }

    const newReview: ProductReviewItem = {
      id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      author,
      rating,
      fit,
      sizePurchased,
      title: headline || 'Atelier Fit Review',
      body: reviewBody,
      date: 'Just now',
      createdAt: Date.now(),
      helpfulCount: 0,
      verified: isVerified,
      photos,
      source: 'atelier',
    };

    const existing = SERVER_REVIEWS_BY_HANDLE.get(handle) || [];
    SERVER_REVIEWS_BY_HANDLE.set(handle, [newReview, ...existing].slice(0, 50));

    return Response.json({review: newReview});
  } catch {
    return Response.json({error: 'Unable to submit review.'}, {status: 400});
  }
}
