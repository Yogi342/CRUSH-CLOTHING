import {Analytics, getShopAnalytics, useNonce} from '@shopify/hydrogen';
import {useEffect, useRef} from 'react';
import {
  Outlet,
  useRouteError,
  isRouteErrorResponse,
  type ShouldRevalidateFunction,
  Links,
  Meta,
  Scripts,
  ScrollRestoration,
  useRouteLoaderData,
  useRevalidator,
  useLocation,
} from 'react-router';
import type {Route} from './+types/root';
import {FOOTER_QUERY, HEADER_QUERY} from '~/lib/fragments';
import resetStyles from '~/styles/reset.css?url';
import appStyles from '~/styles/app.css?url';
import tailwindCss from './styles/tailwind.css?url';
import {PageLayout} from './components/PageLayout';
import {MarketingAnalytics} from './components/MarketingAnalytics';
import {BestiePassBanner} from './components/BestiePassBanner';
import {Snowfall3D} from './components/Snowfall3D';
import type {BestiePassSession} from './lib/bestie';
import {
  DEFAULT_TIKTOK_PIXEL_ID,
  identifyTikTokUser,
  setTikTokClientIp,
  trackTikTokPageView,
} from './lib/tiktok';
import {
  DEFAULT_META_PIXEL_ID,
  initMetaPixel,
  trackMetaPageView,
} from './lib/metaPixel';
import {getClientIp} from './lib/security.server';

export type RootLoader = typeof loader;

/**
 * This is important to avoid re-fetching root queries on sub-navigations
 */
export const shouldRevalidate: ShouldRevalidateFunction = ({
  formMethod,
  currentUrl,
  nextUrl,
}) => {
  // Revalidate when a mutation is performed e.g add to cart, login, signup, logout
  if (formMethod && formMethod !== 'GET') return true;

  // Revalidate when manually revalidating via useRevalidator
  if (currentUrl.toString() === nextUrl.toString()) return true;

  // Always revalidate auth state when navigating to or from /account routes (including back/forward)
  if (
    currentUrl.pathname.startsWith('/account') ||
    nextUrl.pathname.startsWith('/account')
  ) {
    return true;
  }

  return false;
};

/**
 * The main and reset stylesheets are added in the Layout component
 * to prevent a bug in development HMR updates.
 *
 * This avoids the "failed to execute 'insertBefore' on 'Node'" error
 * that occurs after editing and navigating to another page.
 *
 * It's a temporary fix until the issue is resolved.
 * https://github.com/remix-run/remix/issues/9242
 */
export function links() {
  const isDev = process.env.NODE_ENV !== 'production';
  const tailwindUrl = isDev ? `${tailwindCss}?direct` : tailwindCss;
  const resetUrl = isDev ? `${resetStyles}?direct` : resetStyles;
  const appUrl = isDev ? `${appStyles}?direct` : appStyles;

  return [
    {rel: 'stylesheet', href: tailwindUrl},
    {rel: 'stylesheet', href: resetUrl},
    {rel: 'stylesheet', href: appUrl},
    {
      rel: 'preconnect',
      href: 'https://cdn.shopify.com',
    },
    {
      rel: 'preconnect',
      href: 'https://shop.app',
    },
    {
      rel: 'preconnect',
      href: 'https://www.clarity.ms',
    },
    {
      rel: 'preconnect',
      href: 'https://scripts.clarity.ms',
    },
    {
      rel: 'preconnect',
      href: 'https://fonts.googleapis.com',
    },
    {
      rel: 'preconnect',
      href: 'https://fonts.gstatic.com',
      crossOrigin: 'anonymous',
    },
    {rel: 'icon', type: 'image/png', sizes: '48x48', href: '/favicon-48x48.png'},
    {rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png'},
    {rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16x16.png'},
    {rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png'},
    {rel: 'shortcut icon', href: '/favicon.ico'},
  ];
}

export async function loader(args: Route.LoaderArgs) {
  // Start fetching non-critical data without blocking time to first byte
  const deferredData = loadDeferredData(args);

  // Await the critical data required to render initial state of the page
  const criticalData = await loadCriticalData(args);

  const {storefront, env, session} = args.context;
  const rawGa4 = (env.PUBLIC_GA4_MEASUREMENT_ID || '').trim();
  const rawGtm = (env.PUBLIC_GTM_ID || '').trim();
  const rawClarity = (env.PUBLIC_CLARITY_PROJECT_ID || '').trim();
  const rawTiktok = (
    env.PUBLIC_TIKTOK_PIXEL_ID || DEFAULT_TIKTOK_PIXEL_ID
  ).trim();
  const rawMetaPixel = (
    (env as any).PUBLIC_META_PIXEL_ID || DEFAULT_META_PIXEL_ID
  ).trim();
  const googleSiteVerification = (
    (env as any).PUBLIC_GOOGLE_SITE_VERIFICATION || ''
  ).trim();
  const requestUrl = new URL(args.request.url);
  const isPreviewOrTestHost =
    requestUrl.hostname.endsWith('.myshopify.dev') ||
    requestUrl.hostname === 'localhost' ||
    requestUrl.hostname === '127.0.0.1';
  const ga4Id = !isPreviewOrTestHost && /^G-[A-Z0-9]+$/i.test(rawGa4) ? rawGa4 : null;
  const gtmId = !isPreviewOrTestHost && /^GTM-[A-Z0-9]+$/i.test(rawGtm) ? rawGtm : null;
  const clarityId = !isPreviewOrTestHost && /^[a-z0-9]+$/i.test(rawClarity) ? rawClarity : null;
  const tiktokPixelId = !isPreviewOrTestHost && /^[A-Z0-9]+$/i.test(rawTiktok) ? rawTiktok : null;
  const metaPixelId = !isPreviewOrTestHost && /^\d{10,20}$/.test(rawMetaPixel) ? rawMetaPixel : null;
  const clientIp = getClientIp(args.request);
  const sessionUser = session?.get('customUser') as
    | {email?: string; phone?: string; id?: string}
    | undefined;
  const customerPii = sessionUser?.email
    ? {
        email: sessionUser.email,
        phoneNumber: sessionUser.phone || null,
        externalId: sessionUser.id || sessionUser.email,
      }
    : null;

  const origin = new URL(args.request.url).origin;
  const rawBestiePass = session?.get('bestiePass') as
    | BestiePassSession
    | undefined;
  const bestiePass =
    rawBestiePass?.expiresAt && rawBestiePass.expiresAt > Date.now()
      ? rawBestiePass
      : null;

  return {
    ...deferredData,
    ...criticalData,
    origin,
    bestiePass,
    publicStoreDomain: env.PUBLIC_STORE_DOMAIN,
    ga4Id,
    gtmId,
    clarityId,
    tiktokPixelId,
    metaPixelId,
    googleSiteVerification: googleSiteVerification || null,
    clientIp,
    customerPii,
    shop: getShopAnalytics({
      storefront,
      publicStorefrontId: env.PUBLIC_STOREFRONT_ID,
    }),
    consent: {
      checkoutDomain: env.PUBLIC_CHECKOUT_DOMAIN || env.PUBLIC_STORE_DOMAIN,
      storefrontAccessToken: env.PUBLIC_STOREFRONT_API_TOKEN,
      withPrivacyBanner: false,
      // localize the privacy banner
      country: args.context.storefront.i18n.country,
      language: args.context.storefront.i18n.language,
    },
  };
}

/**
 * Load data necessary for rendering content above the fold. This is the critical data
 * needed to render the page. If it's unavailable, the whole page should 400 or 500 error.
 */
async function loadCriticalData({context}: Route.LoaderArgs) {
  const {storefront} = context;

  const [header] = await Promise.all([
    storefront.query(HEADER_QUERY, {
      cache: storefront.CacheShort(),
      variables: {
        headerMenuHandle: 'main-menu', // Adjust to your header menu handle
        country: storefront.i18n.country,
        language: storefront.i18n.language,
      },
    }),
    // Add other queries here, so that they are loaded in parallel
  ]);

  return {header};
}

/**
 * Load data for rendering content below the fold. This data is deferred and will be
 * fetched after the initial page load. If it's unavailable, the page should still 200.
 * Make sure to not throw any errors here, as it will cause the page to 500.
 */
function loadDeferredData({context}: Route.LoaderArgs) {
  const {storefront, cart, session} = context;
  const customUser = session?.get('customUser') as
    | {firstName?: string; lastName?: string; email?: string}
    | undefined;
  const isAuthenticated = Boolean(session?.get('isDemoClient') || customUser);
  const customerName = customUser?.firstName || null;

  // defer the footer query (below the fold)
  const footer = storefront
    .query(FOOTER_QUERY, {
      cache: storefront.CacheLong(),
      variables: {
        footerMenuHandle: 'footer', // Adjust to your footer menu handle
        country: storefront.i18n.country,
        language: storefront.i18n.language,
      },
    })
    .catch((error: Error) => {
      // Log query errors, but don't throw them so the page can still render
      console.error(error);
      return null;
    });

  const isLoggedIn = Promise.resolve(isAuthenticated);

  return {
    cart: cart.get(),
    isLoggedIn,
    customerName,
    footer,
  };
}

export function Layout({children}: {children?: React.ReactNode}) {
  const nonce = useNonce();
  const rootData = useRouteLoaderData<RootLoader>('root');
  const routeError = useRouteError();

  const gtmId = rootData?.gtmId || null;
  // Prevent duplicate GA4 events when Google Tag Manager is active
  const ga4Id = gtmId ? null : (rootData?.ga4Id || null);
  const clarityId = rootData?.clarityId || null;
  const tiktokPixelId = rootData?.tiktokPixelId || null;
  const metaPixelId = rootData?.metaPixelId || null;
  const googleSiteVerification = rootData?.googleSiteVerification || null;

  // Load external Google Fonts and analytics tags after hydration so third-party
  // DOM insertions into <head> cannot race with React 18 hydrateRoot (#418).
  useEffect(() => {
    if (!document.querySelector('link[data-crush-fonts]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&family=Syne:wght@500;600;700;800&display=swap';
      link.setAttribute('data-crush-fonts', 'true');
      document.head.appendChild(link);
    }

    const isAutomatedBrowser =
      typeof navigator !== 'undefined' && Boolean(navigator.webdriver);
    if (isAutomatedBrowser) return;

    const appendScriptOnce = (key: string, src: string) => {
      if (document.querySelector(`script[data-crush-analytics="${key}"]`)) return;
      const script = document.createElement('script');
      script.async = true;
      script.src = src;
      script.setAttribute('data-crush-analytics', key);
      if (nonce) script.nonce = nonce;
      document.head.appendChild(script);
    };

    if (clarityId) {
      appendScriptOnce('clarity', `https://www.clarity.ms/tag/${clarityId}`);
    }
    if (gtmId) {
      appendScriptOnce(
        'gtm',
        `https://www.googletagmanager.com/gtm.js?id=${gtmId}`,
      );
    }
    if (ga4Id) {
      appendScriptOnce(
        'ga4',
        `https://www.googletagmanager.com/gtag/js?id=${ga4Id}`,
      );
    }
    if (tiktokPixelId) {
      appendScriptOnce(
        'tiktok',
        `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${tiktokPixelId}&lib=ttq`,
      );
    }
    if (metaPixelId) {
      initMetaPixel(metaPixelId);
      trackMetaPageView();
      appendScriptOnce(
        'meta-pixel',
        'https://connect.facebook.net/en_US/fbevents.js',
      );
    }
  }, [clarityId, gtmId, ga4Id, tiktokPixelId, metaPixelId, nonce]);

  // In Vite dev mode, CSS urls without `?direct` are served with Content-Type: text/javascript
  // which causes browsers to reject the stylesheet until JS loads (causing FOUC).
  // Appending `?direct` forces Vite to serve raw CSS with Content-Type: text/css.
  const isDev = process.env.NODE_ENV !== 'production';
  const tailwindUrl = isDev ? `${tailwindCss}?direct` : tailwindCss;
  const resetUrl = isDev ? `${resetStyles}?direct` : resetStyles;
  const appUrl = isDev ? `${appStyles}?direct` : appStyles;

  return (
    <html lang="en-US" data-theme="dark" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0, viewport-fit=cover" />
        <link rel="preload" href={tailwindUrl} as="style" />
        <link rel="preload" href={appUrl} as="style" />
        <Meta />
        {Boolean(routeError) && (
          <title>
            {isRouteErrorResponse(routeError) && routeError.status === 404
              ? '404 Page Not Found | CRUSH CLOTHING'
              : 'Notice | CRUSH CLOTHING'}
          </title>
        )}
        <Links />
        {googleSiteVerification && (
          <meta
            name="google-site-verification"
            content={googleSiteVerification}
          />
        )}
        <style
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `
              /* ========================================================
                 CRITICAL ZERO-FOUC & ARCHITECTURAL GATING
                 Ensures no raw HTML, unstyled text, or unconstrained
                 SVGs can EVER flash before stylesheets are fully parsed.
                 ======================================================== */
              *, *::before, *::after {
                box-sizing: border-box;
              }
              html {
                background-color: #ffffff;
                color: #1C1917;
                margin: 0;
                padding: 0;
                font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                -webkit-font-smoothing: antialiased;
                -webkit-text-size-adjust: 100%;
              }
              body {
                background-color: #ffffff;
                color: #1C1917;
                margin: 0;
                padding: 0;
                overflow-x: hidden;
                width: 100%;
                visibility: visible !important;
                opacity: 1 !important;
                pointer-events: auto !important;
              }
              a, button, [role="button"], input, select, textarea {
                pointer-events: auto !important;
              }
              a {
                text-decoration: none;
                cursor: pointer;
              }
              ul, ol, menu {
                list-style: none;
              }
              /* Strictly hide all unexpanded drawers on frame 1 */
              [hidden] {
                display: none !important;
              }
              .overlay:not(.expanded) {
                display: none !important;
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
              }
              .crush-mega-menu {
                display: none !important;
              }
              /* Strict containment for icons: SVGs can NEVER blow up beyond icon size */
              svg:not(.crush-svg-allow-large) {
                display: inline-block;
                vertical-align: middle;
                max-width: 24px !important;
                max-height: 24px !important;
                width: auto;
                height: auto;
              }
              header svg,
              button svg,
              nav svg,
              a svg {
                width: 1.125rem !important;
                height: 1.125rem !important;
                max-width: 20px !important;
                max-height: 20px !important;
              }
              svg circle, svg path, svg line {
                vector-effect: non-scaling-stroke;
              }
              /* Critical Navbar Baseline Layout */
              .crush-header-wrapper {
                background-color: #ffffff;
                border-bottom: 1px solid #f3f4f6;
                width: 100%;
              }
              .crush-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                max-width: 80rem;
                margin: 0 auto;
                padding: 0 0.75rem;
                height: 5rem;
              }
              .crush-brand-logo {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                text-align: center;
              }
              html[data-theme='dark'],
              html[data-theme='dark'] body {
                background-color: #0b0c10;
                color: #f5f1ea;
              }
              html[data-theme='dark'] .crush-header-wrapper {
                background-color: #0e1016;
                border-bottom-color: rgba(255, 255, 255, 0.1);
              }
            `,
          }}
        />
        {rootData?.origin && (
          <script
            type="application/ld+json"
            nonce={nonce}
            suppressHydrationWarning
            dangerouslySetInnerHTML={{
              __html: JSON.stringify([
                {
                  '@context': 'https://schema.org',
                  '@type': 'Organization',
                  name: 'CRUSH CLOTHING',
                  url: rootData.origin,
                  email: 'hello@crushclothing.co',
                  contactPoint: {
                    '@type': 'ContactPoint',
                    contactType: 'customer service',
                    email: 'hello@crushclothing.co',
                    areaServed: 'US',
                    availableLanguage: ['English'],
                  },
                },
                {
                  '@context': 'https://schema.org',
                  '@type': 'WebSite',
                  name: 'CRUSH CLOTHING',
                  url: rootData.origin,
                  potentialAction: {
                    '@type': 'SearchAction',
                    target: `${rootData.origin}/search?q={search_term_string}`,
                    'query-input': 'required name=search_term_string',
                  },
                },
              ]),
            }}
          />
        )}
        {clarityId && (
          <>
            <link
              rel="preload"
              as="script"
              href={`https://www.clarity.ms/tag/${clarityId}`}
            />
            <script
              nonce={nonce}
              suppressHydrationWarning
              dangerouslySetInnerHTML={{
                __html: `window.clarity=window.clarity||function(){(window.clarity.q=window.clarity.q||[]).push(arguments);};`,
              }}
            />
          </>
        )}
        {gtmId && (
          <script
            nonce={nonce}
            suppressHydrationWarning
            dangerouslySetInnerHTML={{
              __html: `window.dataLayer=window.dataLayer||[];window.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});`,
            }}
          />
        )}
        {ga4Id && (
          <script
            nonce={nonce}
            suppressHydrationWarning
            dangerouslySetInnerHTML={{
              __html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${ga4Id}', {
                  send_page_view: false,
                  linker: {
                    domains: ['www.crushclothing.co', 'crushclothing.co', 'checkout.crushclothing.co']
                  }
                });
              `,
            }}
          />
        )}
        {tiktokPixelId && (
          <script
            nonce={nonce}
            suppressHydrationWarning
            dangerouslySetInnerHTML={{
              __html: `
                !function (w, t) {
                  w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};};
                  ttq.load('${tiktokPixelId}');
                  ttq.page();
                }(window, 'ttq');
              `,
            }}
          />
        )}
        <script
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('crush_theme');document.documentElement.dataset.theme=(t==='light'?'light':'dark');}catch(e){document.documentElement.dataset.theme='dark';}`,
          }}
        />
      </head>
      <body>
        {gtmId && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
              height="0"
              width="0"
              title="Google Tag Manager"
              style={{display: 'none', visibility: 'hidden'}}
            />
          </noscript>
        )}
        {children}
        <ScrollRestoration nonce={nonce} />
        <Scripts nonce={nonce} />
      </body>
    </html>
  );
}

export default function App() {
  const data = useRouteLoaderData<RootLoader>('root');
  const revalidator = useRevalidator();
  const location = useLocation();
  const isFirstRenderRef = useRef(true);

  // Security: if browser restores a page from Back/Forward cache (bfcache),
  // immediately revalidate session & header auth state with the server.
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        void revalidator.revalidate();
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, [revalidator]);

  // Populate TikTok browser IP & identify signed-in customer with client-side SHA-256 PII hashing
  const customerPii = data?.customerPii;
  useEffect(() => {
    setTikTokClientIp(data?.clientIp);
    if (customerPii) {
      void identifyTikTokUser(customerPii);
    }
  }, [data?.clientIp, customerPii]);

  // Track SPA route changes in GA4 & TikTok Pixel
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.webdriver) return;
    // GA4 enhanced measurement handles history changes. Do not re-run config per navigation.
    if (data?.tiktokPixelId) {
      trackTikTokPageView();
    }
    if (data?.metaPixelId) {
      initMetaPixel(data.metaPixelId);
      trackMetaPageView();
    }
  }, [location.pathname, location.search, data?.ga4Id, data?.metaPixelId, data?.tiktokPixelId]);

  if (!data) {
    return <Outlet />;
  }

  return (
    <Analytics.Provider
      cart={data.cart}
      shop={data.shop}
      consent={data.consent}
    >
      <MarketingAnalytics initialCart={data.cart} />
      <BestiePassBanner bestiePass={data.bestiePass} />
      <Snowfall3D />
      <PageLayout {...data}>
        <Outlet />
      </PageLayout>
    </Analytics.Provider>
  );
}

export function ErrorBoundary() {
  const error = useRouteError();
  let errorMessage = 'An unexpected error occurred.';
  let errorStatus = 500;
  const isProd = process.env.NODE_ENV === 'production';

  if (isRouteErrorResponse(error)) {
    errorMessage = error?.data?.message ?? error.data;
    errorStatus = error.status;
  } else if (error instanceof Error) {
    errorMessage = error.message;
  }

  const displayMessage =
    isProd && errorStatus === 500
      ? 'An unexpected error occurred while preparing your Atelier experience. Please try again or return to the collection.'
      : errorMessage;

  return (
    <div className="min-h-[75vh] bg-[var(--color-ivory)] py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="max-w-lg w-full text-center border border-[var(--color-stone)] bg-white/90 p-8 sm:p-10 shadow-xs">
        <span className="font-display text-[10px] sm:text-xs font-semibold tracking-[0.25em] uppercase text-[#78716C] mb-2 block">
          CRUSH ATELIER · NOTICE
        </span>
        <h1 className="font-display font-semibold text-2xl sm:text-3xl tracking-wider uppercase text-[var(--color-ink)] mb-3">
          {errorStatus === 404 ? 'Page Not Found' : `Notice ${errorStatus}`}
        </h1>
        <p className="font-body text-xs sm:text-sm text-[var(--color-ink)]/70 mb-6 leading-relaxed">
          {displayMessage}
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <a
            href="/"
            className="crush-btn crush-btn-primary text-center block no-underline text-xs"
          >
            Return to Atelier Home
          </a>
          <a
            href="/collections/all"
            className="crush-btn crush-btn-secondary text-center block no-underline text-xs"
          >
            Explore Catalog
          </a>
        </div>
        {!isProd && error instanceof Error && error.stack && (
          <details className="mt-6 text-left border-t border-[var(--color-stone)] pt-4">
            <summary className="font-mono text-[11px] text-neutral-500 cursor-pointer">
              Developer Diagnostics (Dev Only)
            </summary>
            <pre className="mt-2 p-3 bg-neutral-900 text-neutral-100 text-[10px] font-mono overflow-x-auto rounded-sm whitespace-pre-wrap max-h-48 overflow-y-auto">
              {error.stack}
            </pre>
          </details>
        )}
      </div>
    </div>
  );
}
