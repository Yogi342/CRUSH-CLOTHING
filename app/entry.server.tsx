import {ServerRouter} from 'react-router';
import {isbot} from 'isbot';
import {renderToReadableStream} from 'react-dom/server';
import {
  createContentSecurityPolicy,
  type HydrogenRouterContextProvider,
} from '@shopify/hydrogen';
import type {EntryContext} from 'react-router';
import {
  checkRateLimit,
  isBadBotUserAgent,
  isHoneypotTriggered,
} from '~/lib/security.server';

export default async function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  reactRouterContext: EntryContext,
  context: HydrogenRouterContextProvider,
) {
  if (isBadBotUserAgent(request)) {
    return new Response('Forbidden', {status: 403});
  }

  const url = new URL(request.url);
  if (request.method === 'POST' || url.pathname.startsWith('/api/')) {
    const rl = checkRateLimit(request, {
      prefix: 'entry-mutation',
      limit: 60,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return new Response('Too Many Requests', {
        status: 429,
        headers: {'Retry-After': String(rl.retryAfter)},
      });
    }

    const contentType = request.headers.get('content-type') || '';
    if (
      request.method === 'POST' &&
      (contentType.includes('application/x-www-form-urlencoded') ||
        contentType.includes('multipart/form-data'))
    ) {
      const clonedForm = await request
        .clone()
        .formData()
        .catch(() => null);
      if (isHoneypotTriggered(clonedForm)) {
        return new Response('Forbidden', {status: 403});
      }
    }
  }

  const isDev = process.env.NODE_ENV !== 'production';

  const {nonce, header, NonceProvider} = createContentSecurityPolicy({
    shop: {
      checkoutDomain: context.env.PUBLIC_CHECKOUT_DOMAIN,
      storeDomain: context.env.PUBLIC_STORE_DOMAIN,
    },
    defaultSrc: ["'self'", ...(isDev ? ['chrome-extension:'] : [])],
    scriptSrc: [
      "'self'",
      'https://cdn.shopify.com',
      'https://www.googletagmanager.com',
      'https://www.clarity.ms',
      'https://scripts.clarity.ms',
      'https://analytics.tiktok.com',
      'https://*.tiktok.com',
      'https://static.klaviyo.com',
      'https://connect.facebook.net',
      ...(isDev ? ['chrome-extension:'] : []),
    ],
    styleSrc: [
      "'self'",
      'https://fonts.googleapis.com',
      ...(isDev ? ["'unsafe-inline'", 'chrome-extension:'] : []),
    ],
    fontSrc: ["'self'", 'https://fonts.gstatic.com'],
    imgSrc: [
      "'self'",
      'data:',
      'https://cdn.shopify.com',
      'https://images.unsplash.com',
      'https://www.googletagmanager.com',
      'https://www.google-analytics.com',
      'https://analytics.google.com',
      'https://*.analytics.google.com',
      'https://stats.g.doubleclick.net',
      'https://googleads.g.doubleclick.net',
      'https://www.google.com',
      'https://www.google.co.uk',
      'https://www.google.ca',
      'https://www.google.com.au',
      'https://www.google.co.in',
      'https://*.clarity.ms',
      'https://c.bing.com',
      'https://analytics.tiktok.com',
      'https://*.tiktok.com',
      'https://*.tiktokw.us',
      'https://www.facebook.com',
      ...(isDev ? ['chrome-extension:'] : []),
    ],
    connectSrc: [
      "'self'",
      'https://cdn.shopify.com',
      'https://www.google-analytics.com',
      'https://*.google-analytics.com',
      'https://analytics.google.com',
      'https://*.analytics.google.com',
      'https://stats.g.doubleclick.net',
      'https://googleads.g.doubleclick.net',
      'https://www.googleadservices.com',
      'https://www.google.com',
      'https://www.googletagmanager.com',
      'https://*.clarity.ms',
      'https://c.clarity.ms',
      'https://analytics.tiktok.com',
      'https://*.tiktok.com',
      'https://*.tiktokw.us',
      'https://*.byteoversea.com',
      'https://a.klaviyo.com',
      'https://static.klaviyo.com',
      'https://www.facebook.com',
      'https://connect.facebook.net',
      'https://graph.facebook.com',
      'https://demo-1.conversionsapigateway.com',
      'https://vwdb33u4tj1q.cloud.run',
      'https://otlp-http-production.shopifysvc.com',
      ...(isDev ? ['chrome-extension:', 'http://localhost:*', 'ws://localhost:*'] : []),
    ],
    objectSrc: ["'none'"],
    frameSrc: ["'self'", 'https://www.facebook.com'],
    baseUri: ["'self'"],
    frameAncestors: ["'none'"],
  });

  const body = await renderToReadableStream(
    <NonceProvider>
      <ServerRouter
        context={reactRouterContext}
        url={request.url}
        nonce={nonce}
      />
    </NonceProvider>,
    {
      nonce,
      signal: request.signal,
      onError(error) {
        console.error(error);
        responseStatusCode = 500;
      },
    },
  );

  if (isbot(request.headers.get('user-agent'))) {
    await body.allReady;
  }

  responseHeaders.set('Content-Type', 'text/html');
  responseHeaders.set('Content-Security-Policy', header);
  responseHeaders.set('X-Content-Type-Options', 'nosniff');
  responseHeaders.set('X-Frame-Options', 'DENY');
  responseHeaders.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  responseHeaders.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(self)',
  );
  responseHeaders.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  responseHeaders.set('X-Permitted-Cross-Domain-Policies', 'none');

  if (
    url.hostname.endsWith('.myshopify.dev') ||
    url.hostname === 'localhost' ||
    url.hostname === '127.0.0.1'
  ) {
    responseHeaders.set('X-Robots-Tag', 'noindex, nofollow');
  }

  if (process.env.NODE_ENV === 'production') {
    responseHeaders.set(
      'Strict-Transport-Security',
      'max-age=63072000; includeSubDomains; preload',
    );
  }

  return new Response(body, {
    headers: responseHeaders,
    status: responseStatusCode,
  });
}
