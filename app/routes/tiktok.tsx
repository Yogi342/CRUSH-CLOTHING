import {redirect} from 'react-router';
import type {Route} from './+types/tiktok';

const LACE_TOP_LOOKUP_QUERY = `#graphql
  query TikTokLaceTopLookup($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    products(first: 10, query: "lace") {
      nodes {
        id
        handle
        title
        productType
        availableForSale
      }
    }
  }
` as const;

export async function loader({request, context}: Route.LoaderArgs) {
  const url = new URL(request.url);
  const {storefront} = context;

  let targetPath = '/collections/tops';
  try {
    const res = await storefront.query(LACE_TOP_LOOKUP_QUERY, {
      variables: {
        country: storefront.i18n.country,
        language: storefront.i18n.language,
      },
      cache: storefront.CacheShort(),
    });
    const nodes = res?.products?.nodes || [];
    const laceTop =
      nodes.find(
        (p: any) =>
          p?.availableForSale &&
          /lace/i.test(p?.title || '') &&
          /top|blouse|cami|shirt/i.test(`${p?.title || ''} ${p?.productType || ''}`),
      ) ||
      nodes.find((p: any) => p?.availableForSale && /lace/i.test(p?.title || '')) ||
      nodes[0];

    if (laceTop?.handle) {
      targetPath = `/products/${laceTop.handle}`;
    }
  } catch {
    // Fallback to /collections/tops on transient Storefront error
  }

  const dest = new URL(targetPath, url.origin);
  url.searchParams.forEach((value, key) => {
    dest.searchParams.set(key, value);
  });
  if (!dest.searchParams.has('utm_source')) {
    dest.searchParams.set('utm_source', 'tiktok');
  }

  return redirect(`${dest.pathname}${dest.search}`, 302);
}

export default function TikTokLandingRedirect() {
  return null;
}
