import type {HydrogenRouterContextProvider} from '@shopify/hydrogen';

export interface StorefrontCatalogVariant {
  id: string;
  availableForSale: boolean;
  price?: {
    amount: string;
    currencyCode: any;
  };
  image?: {
    id?: string | null;
    altText?: string | null;
    url: string;
  } | null;
  selectedOptions: Array<{
    name: string;
    value: string;
  }>;
}

export interface StorefrontCatalogProduct {
  id: string;
  handle: string;
  title: string;
  productType: string;
  tags: string[];
  availableForSale?: boolean;
  options?: Array<{
    name: string;
    optionValues?: Array<{name: string}>;
  }>;
  variants?: {
    nodes?: StorefrontCatalogVariant[];
  } | null;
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

const CATALOG_CACHE_TTL_MS = 5 * 60 * 1000;
const catalogMemoryCache = new Map<
  string,
  {expiresAt: number; products: StorefrontCatalogProduct[]}
>();
const inflightCatalogQueries = new Map<
  string,
  Promise<StorefrontCatalogProduct[]>
>();

/**
 * Fetches all live products across Shopify Storefront API pages (250 per page)
 * with in-isolate TTL caching and inflight deduplication per market locale
 * so category filters, counts, sorting, and pagination stay fast across 400+ products.
 */
export async function fetchAllCatalogProducts(
  storefront: HydrogenRouterContextProvider['storefront'],
  maxPages: number = 4,
  includeVariants: boolean = true,
): Promise<StorefrontCatalogProduct[]> {
  const country = storefront?.i18n?.country || 'US';
  const language = storefront?.i18n?.language || 'EN';
  const cacheKey = `${country}:${language}:${includeVariants ? 'full' : 'light'}:${maxPages}`;

  const now = Date.now();
  const cached = catalogMemoryCache.get(cacheKey);
  if (cached && cached.expiresAt > now && cached.products.length > 0) {
    return cached.products;
  }

  const inflight = inflightCatalogQueries.get(cacheKey);
  if (inflight) {
    return inflight;
  }

  const loadPromise = (async () => {
    const allProducts: StorefrontCatalogProduct[] = [];
    let cursor: string | null = null;
    const query = includeVariants
      ? ALL_PRODUCTS_PAGINATED_QUERY
      : ALL_PRODUCTS_LIGHT_QUERY;

    for (let page = 0; page < maxPages; page++) {
      try {
        const res: any = await storefront.query(query, {
          cache: storefront.CacheLong(),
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

    const filtered = allProducts.filter((p) =>
      Boolean(p?.featuredImage?.url || p?.images?.nodes?.[0]?.url),
    );
    if (filtered.length > 0) {
      catalogMemoryCache.set(cacheKey, {
        expiresAt: Date.now() + CATALOG_CACHE_TTL_MS,
        products: filtered,
      });
    }
    return filtered;
  })();

  inflightCatalogQueries.set(cacheKey, loadPromise);
  try {
    return await loadPromise;
  } finally {
    inflightCatalogQueries.delete(cacheKey);
  }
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

const ALL_PRODUCTS_LIGHT_QUERY = `#graphql
  query AllProductsLight(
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
        availableForSale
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
