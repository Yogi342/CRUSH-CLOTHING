import {
  DAILY_WEAR_EDIT,
  buildDailyWearProductUrl,
  matchColorVariant,
  type DailyWearItemConfig,
} from '~/lib/dailyWearEdit';
import {resolveColorImageUrl} from '~/lib/catalog';

export const DAILY_WEAR_PRODUCT_FRAGMENT = `#graphql
  fragment DailyWearProduct on Product {
    id
    title
    handle
    productType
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
    options {
      name
      values
    }
    images(first: 16) {
      nodes {
        url
        altText
      }
    }
    variants(first: 60) {
      nodes {
        id
        title
        availableForSale
        price {
          amount
          currencyCode
        }
        image {
          url
          altText
        }
        selectedOptions {
          name
          value
        }
      }
    }
  }
` as const;

export const DAILY_WEAR_QUERY = `#graphql
  query DailyWearCapsule($country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
    p0: product(handle: "lace-trim-v-neck-long-sleeve-slim-fit-t-shirt") { ...DailyWearProduct }
    p1: product(handle: "full-size-solid-color-long-sleeve-t-shirt-plus-size") { ...DailyWearProduct }
    p2: product(handle: "johnny-collar-long-sleeve-t-shirt") { ...DailyWearProduct }
    p3: product(handle: "ribbed-knit-cami-top") { ...DailyWearProduct }
    p4: product(handle: "lace-square-neck-crop-t-shirt") { ...DailyWearProduct }
    p5: product(handle: "polka-dot-tank-top") { ...DailyWearProduct }
    p6: product(handle: "lace-trim-halter-neck-cami") { ...DailyWearProduct }
    p7: product(handle: "long-sleeve-sweetheart-neck-crop-t-shirt") { ...DailyWearProduct }
  }
  ${DAILY_WEAR_PRODUCT_FRAGMENT}
` as const;

export interface ResolvedDailyWearItem {
  config: DailyWearItemConfig;
  productId: string | null;
  title: string;
  handle: string;
  url: string;
  imageUrl: string | null;
  imageAlt: string;
  price: {amount: string; currencyCode: any};
  colorOptionName: string;
  sizeOptionName: string | null;
  sizeVariants: Array<{
    id: string;
    size: string;
    availableForSale: boolean;
    variant: any;
  }>;
  defaultVariantId: string | null;
  availableForSale: boolean;
}

export function resolveDailyWearItems(
  queryResult: Record<string, any> | null | undefined,
): ResolvedDailyWearItem[] {
  return DAILY_WEAR_EDIT.map((config, idx) => {
    const product = queryResult?.[`p${idx}`] || null;
    const variants: any[] = product?.variants?.nodes || [];
    const options: Array<{name: string; values: string[]}> =
      product?.options || [];

    const colorOption = options.find((o) => /colou?r/i.test(o.name));
    const sizeOption = options.find((o) => /\bsize\b/i.test(o.name));
    const colorOptionName = colorOption?.name || 'Color';
    const targetColorLower = config.color.trim().toLowerCase();

    const matchedVariant = matchColorVariant(variants, config.color);

    const resolvedImg =
      config.imageOverride ||
      (product
        ? resolveColorImageUrl({
            colorName: config.color,
            colorOptionName,
            variants,
            images: product.images?.nodes || [],
            allColorValues: colorOption?.values || [],
          }) ||
          matchedVariant?.image?.url ||
          product.featuredImage?.url ||
          null
        : null);

    // Collect size variants specifically for the selected color
    const colorMatchingVariants = colorOption
      ? variants.filter((v) =>
          v.selectedOptions?.some(
            (so: any) =>
              so.name === colorOption.name &&
              (so.value.trim().toLowerCase() === targetColorLower ||
                so.value.trim().toLowerCase().includes(targetColorLower) ||
                targetColorLower.includes(so.value.trim().toLowerCase())),
          ),
        )
      : variants;

    const pool = colorMatchingVariants.length ? colorMatchingVariants : variants;

    const sizeVariants = sizeOption
      ? pool
          .map((v) => {
            const sz =
              v.selectedOptions?.find((so: any) => so.name === sizeOption.name)
                ?.value || v.title;
            return {
              id: v.id as string,
              size: sz as string,
              availableForSale: Boolean(v.availableForSale),
              variant: {
                ...v,
                product: {
                  title: product?.title || config.handle,
                  handle: config.handle,
                },
              },
            };
          })
          .filter(
            (item, i, arr) => arr.findIndex((x) => x.size === item.size) === i,
          )
      : pool.slice(0, 1).map((v) => ({
          id: v.id as string,
          size: 'One Size',
          availableForSale: Boolean(v.availableForSale),
          variant: {
            ...v,
            product: {
              title: product?.title || config.handle,
              handle: config.handle,
            },
          },
        }));

    const firstAvailable =
      sizeVariants.find((v) => v.availableForSale) || sizeVariants[0] || null;

    return {
      config,
      productId: product?.id || null,
      title:
        product?.title ||
        config.handle
          .split('-')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' '),
      handle: config.handle,
      url: buildDailyWearProductUrl(config.handle, config.color),
      imageUrl: resolvedImg,
      imageAlt: `${product?.title || config.handle} in ${config.color}`,
      price: matchedVariant?.price ||
        product?.priceRange?.minVariantPrice || {
          amount: '35.00',
          currencyCode: 'USD',
        },
      colorOptionName,
      sizeOptionName: sizeOption?.name || null,
      sizeVariants,
      defaultVariantId: firstAvailable?.id || matchedVariant?.id || null,
      availableForSale: sizeVariants.some((v) => v.availableForSale),
    };
  });
}
