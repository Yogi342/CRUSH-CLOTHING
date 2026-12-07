import type {HydrogenRouterContextProvider} from '@shopify/hydrogen';

export interface StorefrontCatalogProduct {
  id: string;
  handle: string;
  title: string;
  productType: string;
  tags: string[];
  featuredImage?: {
    id?: string | null;
    altText?: string | null;
    url: string;
    width?: number | null;
    height?: number | null;
  } | null;
  images?: {
    nodes?: Array<{
      id?: string | null;
      altText?: string | null;
      url: string;
      width?: number | null;
      height?: number | null;
    }>;
  } | null;
  priceRange: {
    minVariantPrice: {
      amount: string;
      currencyCode: any;
    };
    maxVariantPrice?: {
      amount: string;
      currencyCode: any;
    };
  };
  compareAtPriceRange?: {
    minVariantPrice?: {
      amount: string;
      currencyCode: any;
    };
  };
}

/**
 * Fetches all live products across Shopify Storefront API pages (250 per page)
 * so category filters, counts, sorting, and pagination work accurately across all 420+ products.
 */
export async function fetchAllCatalogProducts(
  storefront: HydrogenRouterContextProvider['storefront'],
  maxPages: number = 4,
): Promise<StorefrontCatalogProduct[]> {
  const allProducts: StorefrontCatalogProduct[] = [];
  let cursor: string | null = null;

  for (let page = 0; page < maxPages; page++) {
    try {
      const res: any = await storefront.query(ALL_PRODUCTS_PAGINATED_QUERY, {
        cache: storefront.CacheShort(),
        variables: {
          first: 250,
          after: cursor,
        },
      });

      const connection = res?.products;
      const nodes: StorefrontCatalogProduct[] = connection?.nodes || [];
      allProducts.push(...nodes);

      if (!connection?.pageInfo?.hasNextPage || !connection?.pageInfo?.endCursor) {
        break;
      }
      cursor = connection.pageInfo.endCursor;
    } catch (error) {
      console.error('Error fetching paginated Storefront catalog:', error);
      break;
    }
  }

  return allProducts.filter((p) =>
    Boolean(p?.featuredImage?.url || p?.images?.nodes?.[0]?.url),
  );
}

const ALL_PRODUCTS_PAGINATED_QUERY = `#graphql
  query AllProductsPaginated(
    $country: CountryCode
    $language: LanguageCode
    $first: Int!
    $after: String
  ) @inContext(country: $country, language: $language) {
    products(first: $first, after: $after, sortKey: UPDATED_AT, reverse: true) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        id
        handle
        title
        productType
        tags
        featuredImage {
          id
          altText
          url
          width
          height
        }
        images(first: 2) {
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
          maxVariantPrice {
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
  }
` as const;
