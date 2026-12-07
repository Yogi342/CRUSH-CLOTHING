import {Link} from 'react-router';
import {Money} from '@shopify/hydrogen';
import type {CollectionProductFragment} from 'storefrontapi.generated';
import type {StorefrontCatalogProduct} from '~/lib/catalog.server';
import {useVariantUrl} from '~/lib/variants';
import {resolveProductCategory} from '~/lib/catalog';

export function ProductItem({
  product,
  loading,
}: {
  product: StorefrontCatalogProduct | CollectionProductFragment | any;
  loading?: 'eager' | 'lazy';
}) {
  const variantUrl = useVariantUrl(product.handle);
  const galleryNodes: Array<{url?: string | null; altText?: string | null}> =
    product?.images?.nodes || [];
  const image = product.featuredImage || galleryNodes[0] || null;
  const hoverImage = galleryNodes.find(
    (img) => Boolean(img?.url) && img.url !== image?.url,
  );

  const price = product?.priceRange?.minVariantPrice || product?.price || null;
  const compareAtPrice = product?.compareAtPriceRange?.minVariantPrice || null;
  const hasDiscount =
    compareAtPrice &&
    price &&
    parseFloat(compareAtPrice.amount || '0') > parseFloat(price.amount || '0');
  const resolvedCategory = resolveProductCategory(product);
  const categoryLabel =
    resolvedCategory?.shortTitle || product?.productType || 'Crush Atelier';

  return (
    <Link
      className="crush-product-card group block text-left no-underline text-[#1C1917] focus-visible:outline-2 focus-visible:outline-[#1C1917]"
      key={product.id}
      prefetch="intent"
      to={variantUrl}
      aria-label={`${product.title} - View piece details`}
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-[#F5F1EB] mb-3 border border-[#E7E0D6] shadow-xs group-hover:shadow-md transition-shadow duration-300">
        {image ? (
          <>
            <img
              src={image.url}
              alt={image.altText || product.title}
              loading={loading || 'lazy'}
              className="w-full h-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
            />
            {hoverImage?.url && (
              <img
                src={hoverImage.url}
                alt={hoverImage.altText || `${product.title} alternate view`}
                loading="lazy"
                className="hidden md:block absolute inset-0 w-full h-full object-cover object-top opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-out"
              />
            )}
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center font-display text-xs text-neutral-400 tracking-widest uppercase">
            Atelier Visual
          </div>
        )}

        {hasDiscount && (
          <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-[#1C1917] text-white font-display text-[9px] font-semibold uppercase tracking-widest">
            Archive Offer
          </span>
        )}

        {/* Hover Quick View Pill */}
        <div className="hidden md:block absolute inset-x-3 bottom-3 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 pointer-events-none">
          <span className="block w-full py-2.5 rounded-full bg-[#1C1917]/95 backdrop-blur-md text-white text-center font-display text-[11px] font-semibold tracking-widest uppercase shadow-md">
            View Piece →
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-1 px-0.5 sm:px-1">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display text-xs sm:text-sm font-semibold tracking-wide uppercase text-[#1C1917] m-0 line-clamp-1 group-hover:underline underline-offset-4">
            {product.title}
          </h3>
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
        <p className="font-display text-[10px] tracking-widest text-[#78716C] uppercase m-0 truncate">
          {categoryLabel}
        </p>
      </div>
    </Link>
  );
}
