import {useMemo, useState} from 'react';
import {Link} from 'react-router';
import {CartForm, Money} from '@shopify/hydrogen';
import type {CollectionProductFragment} from 'storefrontapi.generated';
import type {StorefrontCatalogProduct} from '~/lib/catalog.server';
import {useVariantUrl} from '~/lib/variants';
import {optimizeImageUrl, resolveColorHex, resolveProductCategory} from '~/lib/catalog';
import {useAside} from '~/components/Aside';
import {trackGA4} from '~/lib/ga4';

export function ProductItem({
  product,
  loading,
}: {
  product: StorefrontCatalogProduct | CollectionProductFragment | any;
  loading?: 'eager' | 'lazy';
}) {
  const {open} = useAside();
  const baseUrl = useVariantUrl(product.handle);
  const variants: any[] = useMemo(
    () => product?.variants?.nodes || [],
    [product?.variants?.nodes],
  );

  // Extract unique colorways and their first matching variant image
  const colorSwatches = useMemo(() => {
    const map = new Map<string, {color: string; imageUrl: string | null; altText: string | null}>();
    for (const v of variants) {
      const colorOpt = v?.selectedOptions?.find((o: any) => /colou?r/i.test(o.name || ''));
      const colorName = colorOpt?.value?.trim();
      if (!colorName || colorName === 'Default Title') continue;
      if (!map.has(colorName)) {
        map.set(colorName, {
          color: colorName,
          imageUrl: v?.image?.url || null,
          altText: v?.image?.altText || null,
        });
      }
    }
    return Array.from(map.values());
  }, [variants]);

  const colorOptionName = useMemo(() => {
    for (const v of variants) {
      const colorOpt = v?.selectedOptions?.find((o: any) => /colou?r/i.test(o.name || ''));
      if (colorOpt?.name) return colorOpt.name;
    }
    return 'Color';
  }, [variants]);

  const [selectedColor, setSelectedColor] = useState<string | null>(
    colorSwatches[0]?.color || null,
  );

  // Extract quick-add sizes filtered by currently selected color (if product has colors)
  const quickAddSizes = useMemo(() => {
    const sizeList: Array<{label: string; variantId: string; available: boolean; priceAmount: string; currencyCode: string}> = [];
    const seen = new Set<string>();
    for (const v of variants) {
      const colorOpt = v?.selectedOptions?.find((o: any) => /colou?r/i.test(o.name || ''));
      if (selectedColor && colorOpt?.value && colorOpt.value.trim() !== selectedColor) {
        continue;
      }
      const sizeOpt = v?.selectedOptions?.find((o: any) => /size/i.test(o.name || ''));
      const sizeLabel = sizeOpt?.value?.trim() || 'One Size';
      if (seen.has(sizeLabel)) continue;
      seen.add(sizeLabel);
      sizeList.push({
        label: sizeLabel === 'Default Title' ? 'Add' : sizeLabel,
        variantId: v.id,
        available: v.availableForSale !== false,
        priceAmount: v?.price?.amount || product?.priceRange?.minVariantPrice?.amount || '0',
        currencyCode: v?.price?.currencyCode || product?.priceRange?.minVariantPrice?.currencyCode || 'USD',
      });
    }
    return sizeList;
  }, [variants, selectedColor, product]);

  const galleryNodes: Array<{url?: string | null; altText?: string | null}> =
    product?.images?.nodes || [];
  const activeSwatch = colorSwatches.find((s) => s.color === selectedColor);
  const baseImage = product.featuredImage || galleryNodes[0] || null;
  const image = activeSwatch?.imageUrl
    ? {url: activeSwatch.imageUrl, altText: activeSwatch.altText || product.title}
    : baseImage;
  const hoverImage = galleryNodes.find(
    (img) => Boolean(img?.url) && img.url !== image?.url,
  );

  const productUrl = selectedColor
    ? `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}${encodeURIComponent(colorOptionName)}=${encodeURIComponent(selectedColor)}`
    : baseUrl;

  const price = product?.priceRange?.minVariantPrice || product?.price || null;
  const compareAtPrice = product?.compareAtPriceRange?.minVariantPrice || null;
  const hasDiscount =
    compareAtPrice &&
    price &&
    parseFloat(compareAtPrice.amount || '0') > parseFloat(price.amount || '0');
  const resolvedCategory = resolveProductCategory(product);
  const categoryLabel =
    resolvedCategory?.shortTitle || product?.productType || 'Crush Atelier';

  const availableSizes = quickAddSizes.filter((s) => s.available);

  return (
    <div
      className="crush-product-card group block text-left text-[#1C1917]"
      key={product.id}
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-[#F5F1EB] mb-3 border border-[#E7E0D6] shadow-xs group-hover:shadow-md transition-shadow duration-300">
        <Link
          prefetch="intent"
          to={productUrl}
          onClick={() => {
            if (price?.amount) {
              trackGA4('select_item', price.currencyCode || 'USD', [
                {
                  item_id: String(product.id).split('/').pop() || product.handle,
                  item_name: product.title,
                  item_brand: 'CRUSH CLOTHING',
                  item_category: categoryLabel,
                  price: Number(price.amount) || 0,
                  quantity: 1,
                },
              ]);
            }
          }}
          aria-label={`${product.title} - View piece details`}
          className="block w-full h-full focus-visible:outline-2 focus-visible:outline-[#1C1917]"
        >
          {image ? (
            <>
              <img
                src={optimizeImageUrl(image.url, 480)}
                alt={image.altText || product.title}
                width={480}
                height={640}
                loading={loading || 'lazy'}
                decoding="async"
                className="w-full h-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
              />
              {hoverImage?.url && (
                <img
                  src={optimizeImageUrl(hoverImage.url, 480)}
                  alt={hoverImage.altText || `${product.title} alternate view`}
                  width={480}
                  height={640}
                  loading="lazy"
                  decoding="async"
                  className="hidden md:block absolute inset-0 w-full h-full object-cover object-top opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-out"
                />
              )}
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center font-display text-xs text-neutral-400 tracking-widest uppercase">
              Atelier Visual
            </div>
          )}
        </Link>

        {hasDiscount && (
          <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-[#1C1917] text-white font-display text-[9px] font-semibold uppercase tracking-widest pointer-events-none">
            Archive Offer
          </span>
        )}

        {/* Quick-Add Size Strip (Desktop Hover) or Fallback View Piece Pill */}
        {availableSizes.length > 0 ? (
          <div className="hidden md:block absolute inset-x-2.5 bottom-2.5 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 z-10">
            <div className="rounded-xl bg-[#1C1917]/95 backdrop-blur-md px-2.5 py-2 shadow-lg">
              <div className="flex items-center justify-between mb-1.5 px-0.5">
                <span className="font-display text-[9px] tracking-[0.2em] uppercase text-white/75">
                  Quick Add
                </span>
                <Link
                  to={productUrl}
                  className="font-display text-[9px] tracking-wider uppercase text-white/90 hover:underline no-underline"
                >
                  Details →
                </Link>
              </div>
              <div className="flex flex-wrap gap-1">
                {availableSizes.slice(0, 6).map((sz) => (
                  <CartForm
                    key={sz.variantId}
                    route="/cart"
                    action={CartForm.ACTIONS.LinesAdd}
                    inputs={{
                      lines: [{merchandiseId: sz.variantId, quantity: 1}],
                    }}
                  >
                    {(fetcher) => (
                      <button
                        type="submit"
                        disabled={fetcher.state !== 'idle'}
                        onClick={() => {
                          open('cart');
                        }}
                        className="px-2 py-1 rounded-md bg-white/15 hover:bg-white text-white hover:text-[#1C1917] font-display text-[10px] font-semibold uppercase tracking-wider transition-colors cursor-pointer border-0"
                        title={`Quick add ${sz.label}`}
                      >
                        {fetcher.state !== 'idle' ? '...' : sz.label}
                      </button>
                    )}
                  </CartForm>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="hidden md:block absolute inset-x-3 bottom-3 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 pointer-events-none">
            <span className="block w-full py-2.5 rounded-full bg-[#1C1917]/95 backdrop-blur-md text-white text-center font-display text-[11px] font-semibold tracking-widest uppercase shadow-md">
              View Piece →
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1 px-0.5 sm:px-1">
        <div className="flex items-baseline justify-between gap-2">
          <Link
            prefetch="intent"
            to={productUrl}
            className="no-underline text-[#1C1917] min-w-0 flex-1"
          >
            <h3 className="font-display text-xs sm:text-sm font-semibold tracking-wide uppercase text-[#1C1917] m-0 line-clamp-1 group-hover:underline underline-offset-4">
              {product.title}
            </h3>
          </Link>
          {price && (
            <div className="flex items-baseline gap-1.5 shrink-0">
              <span className="font-body text-xs sm:text-sm font-bold text-[#1C1917]">
                <Money data={price} />
              </span>
              {hasDiscount && (
                <span className="font-body text-[11px] text-neutral-400 line-through">
                  <Money data={compareAtPrice} />
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center justify-between gap-2">
          <p className="font-display text-[10px] tracking-widest text-[#78716C] uppercase m-0 truncate">
            {categoryLabel}
          </p>
          {colorSwatches.length > 1 && (
            <div className="flex items-center gap-1 shrink-0" aria-label="Available colors">
              {colorSwatches.slice(0, 4).map((sw) => {
                const isActive = sw.color === selectedColor;
                return (
                  <button
                    key={sw.color}
                    type="button"
                    onClick={() => setSelectedColor(sw.color)}
                    title={sw.color}
                    aria-label={`Select color ${sw.color}`}
                    className={`w-3.5 h-3.5 rounded-full border transition-transform cursor-pointer p-0 ${
                      isActive
                        ? 'border-[#1C1917] ring-1 ring-[#1C1917] ring-offset-1 scale-110'
                        : 'border-neutral-300 hover:scale-110'
                    }`}
                    style={{backgroundColor: resolveColorHex(sw.color)}}
                  />
                );
              })}
              {colorSwatches.length > 4 && (
                <span className="font-display text-[9px] text-neutral-500">
                  +{colorSwatches.length - 4}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
