export interface AtelierProduct {
  id: string;
  handle: string;
  title: string;
  category: 'outerwear' | 'dresses' | 'tops' | 'bottoms' | 'sets';
  categoryTitle: string;
  tag: string;
  price: {
    amount: string;
    currencyCode: string;
  };
  compareAtPrice?: {
    amount: string;
    currencyCode: string;
  };
  featuredImage: {
    url: string;
    altText: string;
    width: number;
    height: number;
  };
  images: Array<{
    id: string;
    url: string;
    altText: string;
    width?: number;
    height?: number;
  }>;
  description: string;
  descriptionHtml: string;
  specs: {
    fabric: string;
    silhouette: string;
    craft: string;
    details: string;
    care: string;
  };
  modelInfo: string;
  availableSizes: string[];
  colors: Array<{
    name: string;
    hex: string;
  }>;
  inStock: boolean;
  relatedHandles: string[];
}

// Demo products removed — only live products from Shopify Storefront API are rendered
export const CRUSH_CATALOG: AtelierProduct[] = [];

/**
 * Helper to fetch a product by handle from CRUSH_CATALOG
 */
export function getCatalogProductByHandle(handle: string): AtelierProduct | undefined {
  return CRUSH_CATALOG.find((p) => p.handle.toLowerCase() === handle.toLowerCase());
}

/**
 * Helper to filter catalog by category
 */
export function getCatalogByCategory(category: string): AtelierProduct[] {
  if (!category || category === 'all') return CRUSH_CATALOG;
  return CRUSH_CATALOG.filter(
    (p) => p.category.toLowerCase() === category.toLowerCase(),
  );
}

/**
 * Convert AtelierProduct to Storefront API ProductItem shape for seamless rendering in ProductItem component
 */
export function toStorefrontProductItem(p: AtelierProduct) {
  return {
    id: p.id,
    handle: p.handle,
    title: p.title,
    featuredImage: {
      id: p.featuredImage.url,
      altText: p.featuredImage.altText,
      url: p.featuredImage.url,
      width: p.featuredImage.width,
      height: p.featuredImage.height,
    },
    priceRange: {
      minVariantPrice: p.price,
      maxVariantPrice: p.price,
    },
    compareAtPriceRange: p.compareAtPrice
      ? {
          minVariantPrice: p.compareAtPrice,
          maxVariantPrice: p.compareAtPrice,
        }
      : undefined,
  };
}

/**
 * Convert AtelierProduct to full Storefront API Product shape for rendering on PDP
 */
export function toFullSyntheticProduct(
  p: AtelierProduct,
  selectedOptionsInput?: Array<{name: string; value: string}>,
) {
  const options = [
    {
      id: `${p.id}-opt-color`,
      name: 'Color',
      values: p.colors.map((c) => c.name),
    },
    {
      id: `${p.id}-opt-size`,
      name: 'Size',
      values: p.availableSizes,
    },
  ];

  const variants = p.colors.flatMap((c) =>
    p.availableSizes.map((s) => ({
      id: `${p.id}-var-${c.name.toLowerCase().replace(/\s+/g, '-')}-${s.toLowerCase()}`,
      title: `${c.name} / ${s}`,
      availableForSale: p.inStock,
      price: p.price,
      compareAtPrice: p.compareAtPrice || null,
      selectedOptions: [
        {name: 'Color', value: c.name},
        {name: 'Size', value: s},
      ],
      image: {
        id: `${p.id}-img-${c.name}`,
        url: p.images[0]?.url || p.featuredImage.url,
        altText: `${p.title} in ${c.name}`,
        width: 1200,
        height: 1600,
      },
      sku: `CRUSH-${p.handle.toUpperCase()}-${s}`,
      unitPrice: null,
      product: {
        title: p.title,
        handle: p.handle,
      },
    })),
  );

  const selectedOrFirstAvailableVariant =
    (selectedOptionsInput && selectedOptionsInput.length > 0
      ? variants.find((v) =>
          selectedOptionsInput.every((so) =>
            v.selectedOptions.some(
              (vso) =>
                vso.name === so.name &&
                vso.value.toLowerCase() === so.value.toLowerCase(),
            ),
          ),
        )
      : null) || variants[0];

  return {
    id: p.id,
    title: p.title,
    vendor: 'CRUSH ATELIER',
    handle: p.handle,
    productType: p.categoryTitle,
    descriptionHtml: p.descriptionHtml,
    description: p.description,
    tags: [p.tag, p.category, 'Atelier Edition'],
    options,
    featuredImage: {
      id: p.featuredImage.url,
      altText: p.featuredImage.altText,
      url: p.featuredImage.url,
      width: p.featuredImage.width,
      height: p.featuredImage.height,
    },
    images: {
      nodes: p.images.map((img) => ({
        id: img.id,
        url: img.url,
        altText: img.altText,
        width: img.width || 1200,
        height: img.height || 1600,
      })),
    },
    priceRange: {
      minVariantPrice: p.price,
      maxVariantPrice: p.price,
    },
    selectedOrFirstAvailableVariant,
    variants: {
      nodes: variants,
    },
    seo: {
      title: `${p.title} | CRUSH ATELIER`,
      description: p.description,
    },
    specs: p.specs,
    modelInfo: p.modelInfo,
  };
}
