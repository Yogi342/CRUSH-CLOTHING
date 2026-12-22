import {useLoaderData, useNavigation, useSearchParams} from 'react-router';
import type {Route} from './+types/collections.all';
import {ProductItem} from '~/components/ProductItem';
import {PaginationBar} from '~/components/PaginationBar';
import {ATELIER_CATEGORIES, matchesCategory} from '~/lib/catalog';
import {fetchAllCatalogProducts} from '~/lib/catalog.server';

import {buildSeoMeta} from '~/lib/seo';

const ITEMS_PER_PAGE = 24;

export const meta: Route.MetaFunction = ({data}) => {
  const page = data?.page || 1;
  const hasFacetParams = Boolean(data?.hasFacetParams);
  const suffix = !hasFacetParams && page > 1 ? ` - Page ${page}` : '';
  const query = !hasFacetParams && page > 1 ? `?page=${page}` : '';
  return buildSeoMeta({
    title: `Shop All Women's Clothing${suffix} | CRUSH CLOTHING`,
    description: "Browse women's dresses, matching sets, tops, jeans and beachwear. Filter by category or price to find your next outfit.",
    url: data?.origin ? `${data.origin}/collections/all${query}` : undefined,
    robots: hasFacetParams ? 'noindex, follow' : undefined,
  });
};

export async function loader({context, request}: Route.LoaderArgs) {
  const shopifyProducts = await fetchAllCatalogProducts(context.storefront);
  const reqUrl = new URL(request.url);
  const sort = reqUrl.searchParams.get('sort') || 'featured';
  const categoryFilter = reqUrl.searchParams.get('category') || 'all';
  const priceFilter = reqUrl.searchParams.get('price') || 'all';

  const categoryCounts: Record<string, number> = {all: shopifyProducts.length};
  for (const cat of ATELIER_CATEGORIES) {
    categoryCounts[cat.id] = shopifyProducts.filter((p) =>
      matchesCategory(p, cat.id),
    ).length;
  }

  let filtered = [...shopifyProducts];
  if (categoryFilter !== 'all') {
    filtered = filtered.filter((p) => matchesCategory(p, categoryFilter));
  }
  if (priceFilter === 'under-40') {
    filtered = filtered.filter(
      (p) => parseFloat(p.priceRange?.minVariantPrice?.amount || '0') < 40,
    );
  } else if (priceFilter === '40-65') {
    filtered = filtered.filter((p) => {
      const amt = parseFloat(p.priceRange?.minVariantPrice?.amount || '0');
      return amt >= 40 && amt <= 65;
    });
  } else if (priceFilter === 'over-65') {
    filtered = filtered.filter(
      (p) => parseFloat(p.priceRange?.minVariantPrice?.amount || '0') > 65,
    );
  }

  if (sort === 'price-low') {
    filtered.sort(
      (a, b) =>
        parseFloat(a.priceRange?.minVariantPrice?.amount || '0') -
        parseFloat(b.priceRange?.minVariantPrice?.amount || '0'),
    );
  } else if (sort === 'price-high') {
    filtered.sort(
      (a, b) =>
        parseFloat(b.priceRange?.minVariantPrice?.amount || '0') -
        parseFloat(a.priceRange?.minVariantPrice?.amount || '0'),
    );
  }

  const productCount = filtered.length;
  const totalPages = Math.max(1, Math.ceil(productCount / ITEMS_PER_PAGE));
  const requestedPage = Number(reqUrl.searchParams.get('page'));
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 1
      ? Math.min(requestedPage, totalPages)
      : 1;
  const start = (page - 1) * ITEMS_PER_PAGE;
  const paginatedProducts = filtered.slice(start, start + ITEMS_PER_PAGE).map((p) => ({
    ...p,
    images: p?.images?.nodes ? {nodes: p.images.nodes.slice(0, 2)} : p?.images,
  }));

  const hasFacetParams = ['sort', 'category', 'price'].some((key) => {
    const val = reqUrl.searchParams.get(key);
    return Boolean(val && val !== 'all' && val !== 'featured');
  });
  const currencyCode =
    shopifyProducts?.[0]?.priceRange?.minVariantPrice?.currencyCode ||
    (context.storefront.i18n.country === 'GB'
      ? 'GBP'
      : context.storefront.i18n.country === 'CA'
        ? 'CAD'
        : 'USD');
  const currencySymbol =
    currencyCode === 'GBP' ? '£' : currencyCode === 'CAD' ? 'CA$' : '$';

  return {
    totalCatalogCount: shopifyProducts.length,
    productCount,
    categoryCounts,
    paginatedProducts,
    totalPages,
    page,
    hasFacetParams,
    currencySymbol,
    origin: reqUrl.origin,
  };
}

export default function CollectionAll() {
  const {
    totalCatalogCount,
    productCount,
    categoryCounts,
    paginatedProducts,
    totalPages,
    page: currentPage,
    currencySymbol,
  } = useLoaderData<typeof loader>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigation = useNavigation();
  const isUpdating = navigation.state === 'loading';

  const sort = searchParams.get('sort') || 'featured';
  const categoryFilter = searchParams.get('category') || 'all';
  const priceFilter = searchParams.get('price') || 'all';

  const hasActiveFilters =
    categoryFilter !== 'all' ||
    priceFilter !== 'all' ||
    sort !== 'featured';

  const updateParam = (key: string, val: string) => {
    const params = new URLSearchParams(searchParams);
    if (val === 'all' || val === 'featured') {
      params.delete(key);
    } else {
      params.set(key, val);
    }
    if (key !== 'page') {
      params.delete('page');
    }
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

  const handleResetFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  return (
    <div className="crush-catalog-all bg-[var(--color-ivory)] text-[var(--color-ink)] min-h-screen">
      {/* Editorial Header */}
      <div className="border-b border-[var(--color-stone)] py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2">
              <span className="font-display text-[10px] font-semibold tracking-[0.3em] uppercase text-[var(--color-ink)]/50 block">
                Atelier Catalog · Live Inventory
              </span>
              <h1 className="font-editorial font-bold text-4xl sm:text-6xl tracking-tight text-[var(--color-ink)] m-0 leading-tight">
                All Collections
              </h1>
              <p className="font-body text-sm sm:text-base text-[var(--color-ink)]/75 max-w-2xl leading-relaxed m-0 pt-1">
                Explore {totalCatalogCount} live pieces curated across Dresses, Sets &amp; Co-ords, Tops, Denim &amp; Bottoms, Beachwear, and Party Wear.
              </p>
            </div>

            <div className="font-display text-xs tracking-widest uppercase text-[var(--color-ink)]/70">
              {productCount} {productCount === 1 ? 'Piece' : 'Pieces'}
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Facet Filter and Sort Toolbar */}
      <div className="border-b border-[var(--color-stone)] bg-white/95 sticky top-14 md:top-[104px] z-20 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 space-y-3">
          {/* Row 1: Category Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none max-w-full">
              {[
                {id: 'all', label: `All (${categoryCounts.all || 0})`},
                ...ATELIER_CATEGORIES.map((cat) => ({
                  id: cat.id,
                  label: `${cat.shortTitle} (${categoryCounts[cat.id] || 0})`,
                })),
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => updateParam('category', cat.id)}
                  className={`shrink-0 min-h-[38px] px-4 py-1.5 rounded-full font-display text-xs tracking-wider uppercase border transition-all cursor-pointer ${
                    categoryFilter === cat.id
                      ? 'bg-[#1C1917] text-white border-[#1C1917] font-semibold shadow-xs'
                      : 'bg-[#FAF8F5] text-[#1C1917] border-[#E7E0D6] hover:border-[#1C1917]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 shrink-0">
              <label
                htmlFor="sort-select"
                className="font-display text-xs tracking-wider uppercase text-[var(--color-ink)]/70"
              >
                Sort:
              </label>
              <select
                id="sort-select"
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="font-display text-xs tracking-wider uppercase bg-white border border-[#E7E0D6] rounded-full px-3.5 py-1.5 text-[#1C1917] cursor-pointer focus:border-[#1C1917] focus:outline-none"
              >
                <option value="featured">Latest Arrivals</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Row 2: Secondary Filters (Price Range + Reset) */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[var(--color-stone)]/50">
            <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none max-w-full">
              <span className="font-display text-[11px] tracking-wider uppercase text-[var(--color-ink)]/60 mr-1">
                Price:
              </span>
              {[
                {id: 'all', label: 'All'},
                {id: 'under-40', label: `Under ${currencySymbol}40`},
                {id: '40-65', label: `${currencySymbol}40 – ${currencySymbol}65`},
                {id: 'over-65', label: `Over ${currencySymbol}65`},
              ].map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => updateParam('price', tier.id)}
                  className={`shrink-0 min-h-[34px] px-3 py-1 rounded-full font-display text-[11px] tracking-wider uppercase border transition-all cursor-pointer ${
                    priceFilter === tier.id
                      ? 'bg-[#1C1917] text-white border-[#1C1917] font-semibold'
                      : 'bg-white text-[#1C1917]/80 border-[#E7E0D6] hover:border-[#1C1917]'
                  }`}
                >
                  {tier.label}
                </button>
              ))}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="font-display text-xs tracking-wider uppercase text-[#1C1917] hover:underline cursor-pointer bg-transparent border-0 p-0"
              >
                Reset All Filters ✕
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Product Grid */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        {paginatedProducts.length === 0 ? (
          <div className="py-24 text-center border border-dashed border-[var(--color-stone)] bg-white/60 rounded-3xl">
            <h2 className="font-display text-lg tracking-widest uppercase text-[var(--color-ink)] mb-2">
              No Pieces Found
            </h2>
            <p className="font-body text-sm text-[var(--color-ink)]/60 mb-6">
              No pieces match your active filter combination.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="crush-btn crush-btn-primary"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            <div
              className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8 transition-opacity duration-200 ${
                isUpdating ? 'opacity-60' : 'opacity-100'
              }`}
            >
              {paginatedProducts.map((product: any, index: number) => (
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
              totalItems={productCount}
              pageSize={ITEMS_PER_PAGE}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </main>
    </div>
  );
}
