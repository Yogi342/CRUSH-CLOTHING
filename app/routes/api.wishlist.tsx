import type {Route} from './+types/api.wishlist';

export async function loader({context, request}: Route.LoaderArgs) {
  const {storefront} = context;
  const url = new URL(request.url);
  const rawHandles = url.searchParams.get('handles') || '';
  const handles = Array.from(
    new Set(
      rawHandles
        .split(',')
        .map((h) => h.trim())
        .filter(Boolean),
    ),
  ).slice(0, 24);

  if (handles.length === 0) {
    return Response.json({products: []});
  }

  try {
    const results = await Promise.all(
      handles.map(async (handle) => {
        try {
          const res: any = await storefront.query(WISHLIST_PRODUCT_QUERY, {
            cache: storefront.CacheShort(),
            variables: {handle},
          });
          return res?.product || null;
        } catch {
          return null;
        }
      }),
    );

    return Response.json({products: results.filter(Boolean)});
  } catch (error) {
    console.error('Error loading wishlist products:', error);
    return Response.json({products: []});
  }
}

const WISHLIST_PRODUCT_QUERY = `#graphql
  query WishlistProductByHandle(
    $handle: String!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      id
      handle
      title
      productType
      tags
      availableForSale
      options {
        name
        optionValues {
          name
        }
      }
      variants(first: 24) {
        nodes {
          id
          availableForSale
          price {
            amount
            currencyCode
          }
          image {
            id
            altText
            url
          }
          selectedOptions {
            name
            value
          }
        }
      }
      featuredImage {
        id
        altText
        url
        width
        height
      }
      images(first: 4) {
        nodes {
          id
          altText
          url
          width
          height
        }
      }
      priceRange {
        minVariantPrice {
          amount
          currencyCode
        }
      }
      compareAtPriceRange {
        minVariantPrice {
          amount
          currencyCode
        }
      }
    }
  }
` as const;
