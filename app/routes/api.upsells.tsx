import type {Route} from './+types/api.upsells';

export async function loader({context}: Route.LoaderArgs) {
  const {storefront} = context;

  try {
    const res: any = await storefront.query(UPSELL_PRODUCTS_QUERY, {
      cache: storefront.CacheShort(),
    });

    const nodes: any[] = res?.products?.nodes || [];
    const items = nodes
      .map((product) => {
        const firstAvailableVariant = (product?.variants?.nodes || []).find(
          (v: any) => v?.availableForSale,
        );
        if (!firstAvailableVariant || !product?.featuredImage?.url) return null;
        return {
          productId: product.id,
          handle: product.handle,
          title: product.title,
          imageUrl: product.featuredImage.url,
          altText: product.featuredImage.altText || product.title,
          variantId: firstAvailableVariant.id,
          variantTitle:
            firstAvailableVariant.title === 'Default Title'
              ? 'One Size'
              : firstAvailableVariant.title,
          priceAmount:
            firstAvailableVariant.price?.amount ||
            product?.priceRange?.minVariantPrice?.amount ||
            '0',
          currencyCode:
            firstAvailableVariant.price?.currencyCode ||
            product?.priceRange?.minVariantPrice?.currencyCode ||
            'USD',
        };
      })
      .filter(Boolean)
      .slice(0, 8);

    return Response.json({items});
  } catch (error) {
    console.error('Error loading cart upsells:', error);
    return Response.json({items: []});
  }
}

const UPSELL_PRODUCTS_QUERY = `#graphql
  query CartUpsellProducts($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    products(first: 16, sortKey: BEST_SELLING) {
      nodes {
        id
        handle
        title
        featuredImage {
          url
          altText
        }
        priceRange {
          minVariantPrice {
            amount
            currencyCode
          }
        }
        variants(first: 6) {
          nodes {
            id
            title
            availableForSale
            price {
              amount
              currencyCode
            }
          }
        }
      }
    }
  }
` as const;
