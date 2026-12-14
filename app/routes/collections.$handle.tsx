import {useMemo, useState} from 'react';
import {redirect, useLoaderData, Link, useSearchParams} from 'react-router';
import type {Route} from './+types/collections.$handle';
import {Analytics} from '@shopify/hydrogen';
import {ProductItem} from '~/components/ProductItem';
import {PaginationBar} from '~/components/PaginationBar';
import {
  ATELIER_CATEGORIES,
  CURATED_COLLECTIONS,
  extractProductColors,
  extractProductLength,
  extractProductSizes,
  getCuratedCollectionMeta,
  matchesCategory,
  normalizeCategoryHandle,
  resolveColorHex,
} from '~/lib/catalog';
import {fetchAllCatalogProducts} from '~/lib/catalog.server';
import {buildSeoMeta} from '~/lib/seo';

const ITEMS_PER_PAGE = 24;

const searchCopy = new Map([
  ['maxi-dresses', ["Women's Maxi Dresses", "Explore long dresses for holidays, weddings and evenings out. Compare necklines, colours and fits to find your maxi dress."]],
  ['mini-dresses', ["Women's Mini Dresses", "Shop short dresses for daytime plans, dinner dates and nights out. Browse mini dresses by colour and size."]],
  ['midi-dresses', ["Women's Midi Dresses", "Find a midi dress for work, weekends or a wedding. Explore below-the-knee styles and compare colours, sizes and silhouettes."]],
  ['sets', ["Women's Two-Piece Sets & Co-ords", "Shop matching tops and bottoms, from relaxed knit sets to wide-leg looks. Wear each two-piece outfit together or style the separates your way."]],
  ['dresses', ["Women's Dresses | Mini, Midi & Maxi", "Find mini, midi and maxi dresses for everyday wear, parties and weddings. Browse by length, colour and size to find your fit."]],
  ['best-sellers', ["Women's Clothing Best Sellers", "Browse CRUSH CLOTHING favourites, from everyday outfits to occasion looks. Compare styles, colours and sizes in our best sellers collection."]],
  ['bottoms', ["Women's Jeans, Trousers & Shorts", "Shop women's denim, wide-leg pants and shorts. Compare cuts and colours to find the right pair for your wardrobe."]],
  ['beachwear', ["Women's Beachwear & Cover-Ups", "Pack for your next beach holiday with swimwear and cover-ups. Explore styles for pool days and seaside getaways."]],
]);

export const meta: Route.MetaFunction = ({data}) => {
  const page = data?.page || 1;
  const suffix = page > 1 ? ` - Page ${page}` : '';
  const query = page > 1 ? `?page=${page}` : '';
  const copy = searchCopy.get(data?.handle || '');
  const title = copy?.[0] ?? data?.collection?.title ?? 'Collection';
  const description =
    copy?.[1] ||
    data?.collection?.description ||
    `Explore the ${title} collection by CRUSH CLOTHING with shipping calculated at checkout.`;
  const origin = data?.origin || '';
  const handle = data?.handle || 'all';
  const previewImage = data?.shopifyProducts?.[0]?.featuredImage?.url || null;

  return buildSeoMeta({
    title: `${title}${suffix} | CRUSH CLOTHING`,
    description,
    url: origin ? `${origin}/collections/${handle}${query}` : undefined,
    image: previewImage,
    type: 'website',
  });
};

export async function loader({context, params, request}: Route.LoaderArgs) {
  const {handle} = params;
  const {storefront} = context;
  const origin = new URL(request.url).origin;

  if (!handle) {
    throw redirect('/collections/all');
  }

  let collection: any = null;
  let shopifyProducts: any[] = [];

  try {
    const response = await storefront.query(COLLECTION_QUERY, {
      variables: {handle},
    });
    collection = response?.collection;
    shopifyProducts = collection?.products?.nodes || [];
  } catch {
    collection = null;
    shopifyProducts = [];
  }

  // Filter across full live 420+ store catalog when Shopify Collection is absent or category-virtual
  if (!collection || shopifyProducts.length === 0) {
    const allProducts = await fetchAllCatalogProducts(storefront);
    shopifyProducts = allProducts.filter((p) => matchesCategory(p, handle));
  }

  const normalizedId = normalizeCategoryHandle(handle);
  const curatedMeta = getCuratedCollectionMeta(handle);
  if (!collection) {
    const knownCat = ATELIER_CATEGORIES.find(
      (c) => c.id === (normalizedId || handle.toLowerCase()),
    );
    const formattedTitle = curatedMeta?.title || knownCat?.title || formatHandle(handle);
    collection = {
      id: `gid://shopify/Collection/${curatedMeta?.handle || normalizedId || handle}`,
      handle: curatedMeta?.handle || normalizedId || handle,
      title: formattedTitle,
      description:
        curatedMeta?.tagline ||
        knownCat?.tagline ||
        `Curated ${formattedTitle} collection designed for the modern silhouette.`,
      products: {nodes: shopifyProducts},
    };
  }

  const requestedPage = Number(new URL(request.url).searchParams.get('page'));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 1
    ? Math.min(requestedPage, Math.max(1, Math.ceil(shopifyProducts.length / ITEMS_PER_PAGE)))
    : 1;
  return {
    page,
    origin,
    collection,
    handle: curatedMeta?.handle || normalizedId || handle,
    shopifyProducts,
  };
}

function formatHandle(handle: string) {
  return handle
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export default function CollectionHandle() {
  const {origin, collection, handle, shopifyProducts} = useLoaderData<typeof loader>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const sort = searchParams.get('sort') || 'featured';
  const filterSize = searchParams.get('size') || '';
  const filterColor = searchParams.get('color') || '';
  const filterLength = searchParams.get('length') || '';
  const filterPrice = searchParams.get('price') || '';
  const filterInStock = searchParams.get('inStock') === 'true';
  const rawPage = parseInt(searchParams.get('page') || '1', 10);

  // Extract dynamic filter options from products in this collection
  const {availableSizes, availableColors, availableLengths} = useMemo(() => {
    const sizeOrder = ['XXS', 'XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', 'ONE SIZE'];
    const sizeSet = new Set<string>();
    const colorCounts = new Map<string, number>();
    const lengthSet = new Set<string>();

    for (const p of shopifyProducts || []) {
      for (const s of extractProductSizes(p)) {
        if (s && s !== 'DEFAULT TITLE') sizeSet.add(s);
      }
      for (const c of extractProductColors(p)) {
        colorCounts.set(c, (colorCounts.get(c) || 0) + 1);
      }
      const len = extractProductLength(p);
      if (len) lengthSet.add(len);
    }

    const sortedSizes = Array.from(sizeSet).sort((a, b) => {
      const ia = sizeOrder.indexOf(a);
      const ib = sizeOrder.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });

    const topColors = Array.from(colorCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 14)
      .map(([name]) => name);

    const sortedLengths = ['Mini', 'Midi', 'Maxi'].filter((l) => lengthSet.has(l));
    return {
      availableSizes: sortedSizes,
      availableColors: topColors,
      availableLengths: sortedLengths,
    };
  }, [shopifyProducts]);

  const activeFilterCount =
    (filterSize ? 1 : 0) +
    (filterColor ? 1 : 0) +
    (filterLength ? 1 : 0) +
    (filterPrice ? 1 : 0) +
    (filterInStock ? 1 : 0);

  const updateFilter = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams);
    if (!value) {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    params.delete('page');
    setSearchParams(params);
  };

  const clearAllFilters = () => {
    const params = new URLSearchParams(searchParams);
    ['size', 'color', 'length', 'price', 'inStock', 'page'].forEach((k) =>
      params.delete(k),
    );
    setSearchParams(params);
  };

  const filteredAndSortedProducts = useMemo(() => {
    let list = [...(shopifyProducts || [])];

    if (filterSize) {
      list = list.filter((p: any) =>
        extractProductSizes(p).includes(filterSize.toUpperCase()),
      );
    }
    if (filterColor) {
      const targetColor = filterColor.toLowerCase();
      list = list.filter((p: any) =>
        extractProductColors(p).some((c) => c.toLowerCase() === targetColor),
      );
    }
    if (filterLength) {
      list = list.filter(
        (p: any) => extractProductLength(p) === filterLength,
      );
    }
    if (filterPrice) {
      list = list.filter((p: any) => {
        const amt = parseFloat(p.priceRange?.minVariantPrice?.amount || '0');
        if (filterPrice === 'under-35') return amt < 35;
        if (filterPrice === '35-55') return amt >= 35 && amt <= 55;
        if (filterPrice === '55-plus') return amt > 55;
        return true;
      });
    }
    if (filterInStock) {
      list = list.filter((p: any) => {
        const variants = p?.variants?.nodes || [];
        if (variants.length > 0) {
          return variants.some((v: any) => v.availableForSale);
        }
        return p?.availableForSale !== false;
      });
    }

    if (sort === 'price-low') {
      list.sort(
        (a: any, b: any) =>
          parseFloat(a.priceRange?.minVariantPrice?.amount || '0') -
          parseFloat(b.priceRange?.minVariantPrice?.amount || '0'),
      );
    } else if (sort === 'price-high') {
      list.sort(
        (a: any, b: any) =>
          parseFloat(b.priceRange?.minVariantPrice?.amount || '0') -
          parseFloat(a.priceRange?.minVariantPrice?.amount || '0'),
      );
    }

    return list;
  }, [
    shopifyProducts,
    sort,
    filterSize,
    filterColor,
    filterLength,
    filterPrice,
    filterInStock,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSortedProducts.length / ITEMS_PER_PAGE),
  );
  const currentPage = Number.isFinite(rawPage)
    ? Math.min(Math.max(1, rawPage), totalPages)
    : 1;

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredAndSortedProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredAndSortedProducts, currentPage]);

  const handleSortChange = (newSort: string) => {
    const params = new URLSearchParams(searchParams);
    if (newSort === 'featured') {
      params.delete('sort');
    } else {
      params.set('sort', newSort);
    }
    params.delete('page');
    setSearchParams(params);
  };

  const handlePageChange = (nextPage: number) => {
    const params = new URLSearchParams(searchParams);
    if (nextPage <= 1) {
      params.delete('page');
    } else {
      params.set('page', String(nextPage));
    }
    setSearchParams(params);
  };

  const productCount = filteredAndSortedProducts.length;

  return (
    <div className="crush-collection-page bg-[var(--color-ivory)] text-[var(--color-ink)] min-h-screen">
      {/* Structured Data for Collection & Breadcrumb SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              '@context': 'https://schema.org',
              '@type': 'CollectionPage',
              name: collection.title,
              description: collection.description || `${collection.title} by CRUSH CLOTHING.`,
              url: `${origin}/collections/${handle}${currentPage > 1 ? `?page=${currentPage}` : ''}`,
            },
            {
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [
                {
                  '@type': 'ListItem',
                  position: 1,
                  name: 'Atelier Home',
                  item: `${origin}/`,
                },
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: collection.title,
                  item: `${origin}/collections/${handle}`,
                },
              ],
            },
          ]),
        }}
      />
      {/* Editorial Collection Header */}
      <div className="border-b border-[var(--color-stone)] py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2">
              <span className="font-display text-[10px] font-semibold tracking-[0.25em] text-[var(--color-ink)]/50 uppercase block">
                Collection Archive · {handle.toUpperCase()}
              </span>
              <h1 className="font-editorial font-bold text-3xl sm:text-5xl lg:text-6xl tracking-tight text-[var(--color-ink)] m-0 leading-tight">
                {collection.title}
              </h1>
              {collection.description && (
                <p className="font-body text-sm sm:text-base text-[var(--color-ink)]/75 max-w-2xl leading-relaxed m-0 pt-1">
                  {collection.description}
                </p>
              )}
            </div>

            <div className="font-display text-xs tracking-widest uppercase text-[var(--color-ink)]/70">
              {productCount} {productCount === 1 ? 'Piece' : 'Pieces'} Available
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Sort Toolbar */}
      <div className="border-b border-[var(--color-stone)] bg-white/95 sticky top-14 md:top-[104px] z-20 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none max-w-full">
            {[
              {handle: 'all', label: 'All'},
              ...ATELIER_CATEGORIES.map((c) => ({
                handle: c.id,
                label: c.shortTitle,
              })),
            ].map((cat) => (
              <Link
                key={cat.handle}
                to={`/collections/${cat.handle}`}
                className={`shrink-0 min-h-[36px] inline-flex items-center px-3.5 py-1.5 rounded-full font-display text-xs tracking-wider uppercase no-underline transition-colors border ${
                  handle === cat.handle
                    ? 'bg-[#1C1917] text-white border-[#1C1917] font-semibold'
                    : 'bg-[#FAF8F5] text-[#1C1917] border-[#E7E0D6] hover:border-[#1C1917]'
                }`}
              >
                {cat.label}
              </Link>
            ))}
          </div>

          {/* Sort & Filter Controls */}
          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              aria-expanded={filtersOpen}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-display text-xs uppercase tracking-wider border cursor-pointer transition-colors ${
                filtersOpen || activeFilterCount > 0
                  ? 'bg-[#1C1917] text-white border-[#1C1917]'
                  : 'bg-white text-[#1C1917] border-[#E7E0D6] hover:border-[#1C1917]'
              }`}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
              <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
            </button>

            <label
              htmlFor="collection-sort"
              className="hidden sm:inline font-display text-xs tracking-widest uppercase text-[var(--color-ink)]/60"
            >
              Sort:
            </label>
            <select
              id="collection-sort"
              value={sort}
              onChange={(e) => handleSortChange(e.target.value)}
              className="bg-white border border-[#E7E0D6] rounded-full text-[#1C1917] font-display text-xs uppercase px-3 py-1.5 outline-none cursor-pointer"
            >
              <option value="featured">Latest Arrivals</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Expandable Multi-Attribute Filter Panel */}
        {filtersOpen && (
          <div className="border-t border-[#E7E0D6] bg-[#FAF8F5]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
              {/* Size Filter */}
              {availableSizes.length > 0 && (
                <div>
                  <span className="font-display text-[10px] font-bold tracking-[0.2em] uppercase text-[#78716C] block mb-2">
                    Size
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {availableSizes.slice(0, 8).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() =>
                          updateFilter('size', filterSize === sz ? null : sz)
                        }
                        className={`px-2.5 py-1 rounded-md font-display text-[11px] uppercase border cursor-pointer transition-colors ${
                          filterSize === sz
                            ? 'bg-[#1C1917] text-white border-[#1C1917]'
                            : 'bg-white text-[#1C1917] border-[#E7E0D6] hover:border-[#1C1917]'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Color Filter */}
              {availableColors.length > 0 && (
                <div>
                  <span className="font-display text-[10px] font-bold tracking-[0.2em] uppercase text-[#78716C] block mb-2">
                    Color
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {availableColors.map((col) => {
                      const active = filterColor.toLowerCase() === col.toLowerCase();
                      return (
                        <button
                          key={col}
                          type="button"
                          onClick={() => updateFilter('color', active ? null : col)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-display text-[10px] uppercase border cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#1C1917] text-white border-[#1C1917]'
                              : 'bg-white text-[#1C1917] border-[#E7E0D6] hover:border-[#1C1917]'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-neutral-300 shrink-0"
                            style={{backgroundColor: resolveColorHex(col)}}
                          />
                          {col}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Dress Length Filter */}
              {availableLengths.length > 0 && (
                <div>
                  <span className="font-display text-[10px] font-bold tracking-[0.2em] uppercase text-[#78716C] block mb-2">
                    Length
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {availableLengths.map((len) => (
                      <button
                        key={len}
                        type="button"
                        onClick={() =>
                          updateFilter('length', filterLength === len ? null : len)
                        }
                        className={`px-3 py-1 rounded-full font-display text-[11px] uppercase border cursor-pointer transition-colors ${
                          filterLength === len
                            ? 'bg-[#1C1917] text-white border-[#1C1917]'
                            : 'bg-white text-[#1C1917] border-[#E7E0D6] hover:border-[#1C1917]'
                        }`}
                      >
                        {len}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Price Filter */}
              <div>
                <span className="font-display text-[10px] font-bold tracking-[0.2em] uppercase text-[#78716C] block mb-2">
                  Price
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    {id: 'under-35', label: 'Under $35'},
                    {id: '35-55', label: '$35 – $55'},
                    {id: '55-plus', label: '$55+'},
                  ].map((tier) => (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() =>
                        updateFilter('price', filterPrice === tier.id ? null : tier.id)
                      }
                      className={`px-2.5 py-1 rounded-full font-display text-[11px] uppercase border cursor-pointer transition-colors ${
                        filterPrice === tier.id
                          ? 'bg-[#1C1917] text-white border-[#1C1917]'
                          : 'bg-white text-[#1C1917] border-[#E7E0D6] hover:border-[#1C1917]'
                      }`}
                    >
                      {tier.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Availability & Quick Occasions */}
              <div className="flex flex-col justify-between gap-3">
                <div>
                  <span className="font-display text-[10px] font-bold tracking-[0.2em] uppercase text-[#78716C] block mb-2">
                    Availability
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateFilter('inStock', filterInStock ? null : 'true')
                    }
                    className={`px-3 py-1 rounded-full font-display text-[11px] uppercase border cursor-pointer transition-colors ${
                      filterInStock
                        ? 'bg-[#1C1917] text-white border-[#1C1917]'
                        : 'bg-white text-[#1C1917] border-[#E7E0D6] hover:border-[#1C1917]'
                    }`}
                  >
                    {filterInStock ? '✓ In Stock Only' : 'In Stock Only'}
                  </button>
                </div>

                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="self-start font-display text-[11px] uppercase tracking-wider text-neutral-600 hover:text-black underline bg-transparent border-0 p-0 cursor-pointer"
                  >
                    Clear All Filters
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Active Filter Chips + Occasion Quick Links */}
        {activeFilterCount > 0 ? (
          <div className="border-t border-[#E7E0D6]/70 bg-white px-4 sm:px-6 lg:px-8 py-2.5">
            <div className="max-w-7xl mx-auto flex flex-wrap items-center gap-2">
              <span className="font-display text-[10px] uppercase tracking-widest text-[#78716C]">
                Active:
              </span>
              {filterSize && (
                <button
                  type="button"
                  onClick={() => updateFilter('size', null)}
                  className="px-2.5 py-0.5 rounded-full bg-[#F5F1EB] text-[#1C1917] font-display text-[10px] uppercase border border-[#E7E0D6] cursor-pointer"
                >
                  Size: {filterSize} ×
                </button>
              )}
              {filterColor && (
                <button
                  type="button"
                  onClick={() => updateFilter('color', null)}
                  className="px-2.5 py-0.5 rounded-full bg-[#F5F1EB] text-[#1C1917] font-display text-[10px] uppercase border border-[#E7E0D6] cursor-pointer"
                >
                  Color: {filterColor} ×
                </button>
              )}
              {filterLength && (
                <button
                  type="button"
                  onClick={() => updateFilter('length', null)}
                  className="px-2.5 py-0.5 rounded-full bg-[#F5F1EB] text-[#1C1917] font-display text-[10px] uppercase border border-[#E7E0D6] cursor-pointer"
                >
                  Length: {filterLength} ×
                </button>
              )}
              {filterPrice && (
                <button
                  type="button"
                  onClick={() => updateFilter('price', null)}
                  className="px-2.5 py-0.5 rounded-full bg-[#F5F1EB] text-[#1C1917] font-display text-[10px] uppercase border border-[#E7E0D6] cursor-pointer"
                >
                  Price: {filterPrice} ×
                </button>
              )}
              {filterInStock && (
                <button
                  type="button"
                  onClick={() => updateFilter('inStock', null)}
                  className="px-2.5 py-0.5 rounded-full bg-[#F5F1EB] text-[#1C1917] font-display text-[10px] uppercase border border-[#E7E0D6] cursor-pointer"
                >
                  In Stock ×
                </button>
              )}
              <button
                type="button"
                onClick={clearAllFilters}
                className="font-display text-[10px] uppercase tracking-wider text-neutral-500 hover:text-black underline bg-transparent border-0 cursor-pointer ml-1"
              >
                Reset
              </button>
            </div>
          </div>
        ) : (
          <div className="border-t border-[#E7E0D6]/50 bg-[#FAF8F5]/60 px-4 sm:px-6 lg:px-8 py-2 hidden sm:block">
            <div className="max-w-7xl mx-auto flex items-center gap-2 overflow-x-auto scrollbar-none">
              <span className="font-display text-[9px] uppercase tracking-[0.2em] text-[#78716C] shrink-0">
                Curated Edits:
              </span>
              {CURATED_COLLECTIONS.slice(0, 7).map((cur) => (
                <Link
                  key={cur.handle}
                  to={`/collections/${cur.handle}`}
                  className={`shrink-0 px-2.5 py-0.5 rounded-full font-display text-[10px] uppercase tracking-wider no-underline border transition-colors ${
                    handle === cur.handle
                      ? 'bg-[#1C1917] text-white border-[#1C1917]'
                      : 'bg-white text-[#57534E] border-[#E7E0D6] hover:border-[#1C1917] hover:text-[#1C1917]'
                  }`}
                >
                  {cur.shortTitle}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Main Product Grid */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        {paginatedProducts.length === 0 ? (
          <div className="py-24 text-center border border-dashed border-[var(--color-stone)] rounded-3xl bg-white/60">
            <h2 className="font-display text-lg tracking-widest uppercase text-[var(--color-ink)] mb-2">
              No Pieces Found
            </h2>
            <p className="font-body text-sm text-[var(--color-ink)]/60 mb-6">
              There are currently no items matching this category filter.
            </p>
            <Link to="/collections/all" className="crush-btn crush-btn-primary">
              Browse Complete Catalog
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
              {paginatedProducts.map((product, index) => (
                <ProductItem
                  key={product.id}
                  product={product}
                  loading={index < 8 ? 'eager' : 'lazy'}
                />
              ))}
            </div>

            <PaginationBar
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredAndSortedProducts.length}
              pageSize={ITEMS_PER_PAGE}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </main>

      <Analytics.CollectionView
        data={{
          collection: {
            id: collection.id,
            handle: collection.handle,
          },
        }}
      />
    </div>
  );
}

const COLLECTION_QUERY = `#graphql
  fragment MoneyCollectionProduct on MoneyV2 {
    amount
    currencyCode
  }
  fragment CollectionProduct on Product {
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
          ...MoneyCollectionProduct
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
        ...MoneyCollectionProduct
      }
      maxVariantPrice {
        ...MoneyCollectionProduct
      }
    }
    compareAtPriceRange {
      minVariantPrice {
        ...MoneyCollectionProduct
      }
    }
  }
  query Collection(
    $handle: String!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      id
      handle
      title
      description
      products(first: 250) {
        nodes {
          ...CollectionProduct
        }
      }
    }
  }
` as const;
