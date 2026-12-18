import {createHydrogenContext} from '@shopify/hydrogen';
import type {CountryCode} from '@shopify/hydrogen/storefront-api-types';
import {AppSession} from '~/lib/session';
import {CART_QUERY_FRAGMENT} from '~/lib/fragments';
import type {CartApiQueryFragment} from 'storefrontapi.generated';

const ALLOWED_COUNTRIES = new Set<CountryCode>(['US', 'GB', 'CA']);

function resolveCountryFromRequest(request: Request, sessionCountry?: string): CountryCode {
  if (sessionCountry && ALLOWED_COUNTRIES.has(sessionCountry as CountryCode)) {
    return sessionCountry as CountryCode;
  }
  const cookieHeader = request.headers.get('Cookie') || '';
  const match = /(?:^|;\s*)crush_country=([A-Z]{2})(?:;|$)/.exec(cookieHeader);
  if (match && match[1] && ALLOWED_COUNTRIES.has(match[1] as CountryCode)) {
    return match[1] as CountryCode;
  }
  // Oxygen provides an approximate country for first-time visitors.
  // A country chosen by the shopper always takes precedence.
  const geoCountry = request.headers.get('oxygen-buyer-country')?.toUpperCase();
  if (geoCountry && ALLOWED_COUNTRIES.has(geoCountry as CountryCode)) {
    return geoCountry as CountryCode;
  }
  return 'US';
}

// Define the additional context object
const additionalContext = {
  // Additional context for custom properties, CMS clients, 3P SDKs, etc.
  // These will be available as both context.propertyName and context.get(propertyContext)
  // Example of complex objects that could be added:
  // cms: await createCMSClient(env),
  // reviews: await createReviewsClient(env),
} as const;

// Automatically augment HydrogenAdditionalContext with the additional context type
type AdditionalContextType = typeof additionalContext;

declare global {
  interface HydrogenAdditionalContext extends AdditionalContextType {}

  // Augment HydrogenCustomCartFragment with the codegen'd cart fragment type so
  // that context.cart.get() and all cart mutations return the extended cart type.
  interface HydrogenCustomCartFragment extends CartApiQueryFragment {}
}

/**
 * Creates Hydrogen context for React Router 7.9.x
 * Returns HydrogenRouterContextProvider with hybrid access patterns
 * */
export async function createHydrogenRouterContext(
  request: Request,
  env: Env,
  executionContext: ExecutionContext,
) {
  /**
   * Open a cache instance in the worker and a custom session instance.
   */
  const sessionSecret =
    env?.SESSION_SECRET ||
    (typeof process !== 'undefined' ? process.env?.SESSION_SECRET : undefined) ||
    'crush_clothing_atelier_secret_2026_us';

  const waitUntil = executionContext.waitUntil.bind(executionContext);
  const [cache, session] = await Promise.all([
    caches.open('hydrogen'),
    AppSession.init(request, [sessionSecret]),
  ]);

  const activeCountry = resolveCountryFromRequest(
    request,
    session.get('country') as string | undefined,
  );

  const hydrogenContext = createHydrogenContext(
    {
      env,
      request,
      cache,
      waitUntil,
      session,
      i18n: {language: 'EN', country: activeCountry},
      cart: {
        queryFragment: CART_QUERY_FRAGMENT,
      },
    },
    additionalContext,
  );

  return hydrogenContext;
}
