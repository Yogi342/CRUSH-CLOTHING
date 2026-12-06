import {useEffect, useMemo, useRef, useState, type FormEvent} from 'react';
import {Link, useFetcher, useLoaderData} from 'react-router';
import {Money} from '@shopify/hydrogen';
import type {Route} from './+types/_index';
import {useHeroMotion, useScrollReveal} from '~/lib/motion';
import {ProductItem} from '~/components/ProductItem';
import {
  ATELIER_CATEGORIES,
  matchesCategory,
  resolveColorHex,
  resolveProductCategory,
} from '~/lib/catalog';

export const meta: Route.MetaFunction = () => {
  return [
    {title: 'CRUSH CLOTHING | Contemporary Women’s Fashion Atelier'},
    {
      name: 'description',
      content:
        'CRUSH CLOTHING — High-fashion contemporary women’s atelier. Shop live collections across Dresses, Sets & Co-ords, Tops, Denim & Bottoms, and Outerwear.',
    },
  ];
};

export async function loader(args: Route.LoaderArgs) {
  const {storefront, env} = args.context;

  let products: any[] = [];
  let collections: any[] = [];

  try {
    const res = await storefront.query(HOMEPAGE_CATALOG_QUERY);
    products = res?.products?.nodes || [];
    collections = res?.collections?.nodes || [];
  } catch (error) {
    console.error('Homepage Storefront query failed:', error);
  }

  return {
    isShopLinked: Boolean(env.PUBLIC_STORE_DOMAIN),
    products,
    collections,
  };
}

interface ColorwayOption {
  id: string;
  name: string;
  price: {amount: string; currencyCode: any};
  image: string | null;
  alt: string;
  handleParam: string;
}

export default function Homepage() {
  const {products, collections} = useLoaderData<typeof loader>();
  const heroRef = useRef<HTMLElement>(null);
  const editorialRef = useRef<HTMLElement>(null);

  useHeroMotion(heroRef);
  useScrollReveal(editorialRef);

  const flagshipProduct = products?.[0] || null;
  const flagshipCategory = resolveProductCategory(flagshipProduct);

  // Build dynamic colorway selector directly from live Shopify product variants
  const liveColorways: ColorwayOption[] = useMemo(() => {
    if (!flagshipProduct) return [];

    const colorOption = flagshipProduct.options?.find((o: any) =>
      /colou?r/i.test(o.name),
    );
    const variants = flagshipProduct.variants?.nodes || [];

    if (!colorOption?.values?.length) {
      return [
        {
          id: flagshipProduct.id,
          name: 'Signature Edition',
          price: flagshipProduct.priceRange?.minVariantPrice || {
            amount: '0.00',
            currencyCode: 'USD',
          },
          image: flagshipProduct.featuredImage?.url || null,
          alt: flagshipProduct.title,
          handleParam: '',
        },
      ];
    }

    return colorOption.values.map((val: string, idx: number) => {
      const matchedVariant = variants.find((v: any) =>
        v.selectedOptions?.some(
          (so: any) => so.name === colorOption.name && so.value === val,
        ),
      );
      const fallbackImg =
        flagshipProduct.images?.nodes?.[idx]?.url ||
        flagshipProduct.featuredImage?.url ||
        null;

      return {
        id: val.toLowerCase().replace(/\s+/g, '-'),
        name: val,
        price:
          matchedVariant?.price ||
          flagshipProduct.priceRange?.minVariantPrice || {
            amount: '0.00',
            currencyCode: 'USD',
          },
        image: matchedVariant?.image?.url || fallbackImg,
        alt: `${flagshipProduct.title} in ${val}`,
        handleParam: val,
      };
    });
  }, [flagshipProduct]);

  const [selectedColorIndex, setSelectedColorIndex] = useState(0);
  const selectedColor = liveColorways[selectedColorIndex] || liveColorways[0] || null;

  // Live category-wise catalog browser state
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const filteredCatalog = useMemo(() => {
    const list =
      activeCategory === 'all'
        ? products
        : products.filter((p: any) => matchesCategory(p, activeCategory));
    return list.slice(0, 8);
  }, [products, activeCategory]);

  // Dynamic category portals populated from live Shopify collections + products
  const categoryPortals = useMemo(() => {
    return ATELIER_CATEGORIES.map((cat) => {
      const matchedCol = collections.find(
        (c: any) =>
          c.handle?.toLowerCase() === cat.id ||
          c.title?.toLowerCase() === cat.title.toLowerCase(),
      );
      const catProducts = products.filter((p: any) =>
        matchesCategory(p, cat.id),
      );
      return {
        ...cat,
        count: catProducts.length,
        image:
          matchedCol?.image?.url ||
          catProducts[0]?.featuredImage?.url ||
          null,
        href: `/collections/${cat.id}`,
      };
    });
  }, [collections, products]);

  // Editorial secondary visuals pulled directly from live products
  const manifestoProduct = products[1] || flagshipProduct;
  const manifestoImage =
    manifestoProduct?.images?.nodes?.[1]?.url ||
    manifestoProduct?.images?.nodes?.[2]?.url ||
    manifestoProduct?.featuredImage?.url ||
    null;

  // Size pills from live flagship product options
  const flagshipSizes: string[] = useMemo(() => {
    const sizeOpt = flagshipProduct?.options?.find((o: any) =>
      /size/i.test(o.name),
    );
    return sizeOpt?.values || [];
  }, [flagshipProduct]);

  // Newsletter subscription wired directly to Klaviyo /account action
  const vipFetcher = useFetcher<{success?: string; error?: string}>();
  const [vipEmail, setVipEmail] = useState('');
  const [vipMessage, setVipMessage] = useState<{type: 'success' | 'error'; text: string} | null>(null);

  useEffect(() => {
    if (vipFetcher.state !== 'idle' || !vipFetcher.data) return;
    if (vipFetcher.data.error) {
      setVipMessage({type: 'error', text: vipFetcher.data.error});
    } else if (vipFetcher.data.success) {
      setVipMessage({
        type: 'success',
        text: '✓ Welcome to The Atelier Circle. You are now subscribed.',
      });
      setVipEmail('');
    }
  }, [vipFetcher.state, vipFetcher.data]);

  const handleVipSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!vipEmail || !vipEmail.includes('@')) {
      setVipMessage({type: 'error', text: 'Please enter a valid email address.'});
      return;
    }
    setVipMessage(null);
    vipFetcher.submit(
      {intent: 'newsletter_subscribe', email: vipEmail},
      {method: 'POST', action: '/account'},
    );
  };

  const productLinkWithColor = flagshipProduct
    ? `/products/${flagshipProduct.handle}${
        selectedColor?.handleParam
          ? `?Color=${encodeURIComponent(selectedColor.handleParam)}`
          : ''
      }`
    : '/collections/all';

  return (
    <div className="crush-homepage bg-white text-[#1C1917] overflow-x-hidden selection:bg-[#1C1917] selection:text-white">
      {/* ========================================================
          1. HAUTE EDITORIAL HERO SECTION (LIVE STOREFRONT DRIVEN)
         ======================================================== */}
      <section
        ref={heroRef}
        className="crush-hero relative bg-[#FAF8F5] border-b border-[#E7E0D6] pt-6 sm:pt-12 pb-14 sm:pb-24 overflow-hidden"
        aria-label="Atelier Campaign Hero"
      >
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(212,197,176,0.18),transparent_70%)]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Micro Top Status Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-6 sm:pb-8 border-b border-[#E7E0D6] text-[11px] font-display uppercase tracking-widest text-neutral-500">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-semibold text-[#1C1917]">
                Live Atelier Storefront
              </span>
              <span className="text-neutral-300">|</span>
              <span>
                {products.length} {products.length === 1 ? 'Piece' : 'Pieces'} Available
              </span>
            </div>
            <div className="flex items-center gap-4 text-neutral-600">
              <span>New York Atelier</span>
              <span>·</span>
              <span>7-Day Returns</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center pt-8 sm:pt-12">
            {/* Left Column: Monumental Typography & Live Flagship Callout */}
            <div className="lg:col-span-7 space-y-6 sm:space-y-8">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white border border-[#E7E0D6] shadow-2xs">
                  <span className="text-amber-800 text-[10px] font-bold uppercase tracking-[0.2em]">
                    ★ {flagshipCategory?.title || 'SS26 Atelier Drop'}
                  </span>
                  {liveColorways.length > 0 && (
                    <>
                      <span className="text-neutral-300">·</span>
                      <span className="text-neutral-600 font-display text-[10px] tracking-wider uppercase">
                        {liveColorways.length} Color Edition{liveColorways.length === 1 ? '' : 's'}
                      </span>
                    </>
                  )}
                </div>

                <h1 className="crush-hero-title font-editorial font-semibold text-[2.25rem] sm:text-5xl lg:text-6xl xl:text-[4.25rem] tracking-[-0.03em] text-[#1C1917] m-0 leading-[1.06]">
                  Silhouettes Of
                  <span className="block text-[#78716C] font-medium mt-1.5">
                    Sculptural Grace.
                  </span>
                </h1>
              </div>

              <p className="crush-hero-sub font-body text-[15px] sm:text-[17px] text-[#57534E] max-w-xl leading-[1.68] m-0">
                Contemporary women’s luxury wardrobe engineered for effortless movement and sculptural presence. Explore live ready-to-wear curated by category.
              </p>

              {/* Live Flagship Garment Callout Capsule */}
              {flagshipProduct && (
                <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E7E0D6] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 max-w-xl">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {selectedColor?.image && (
                      <div className="w-14 h-16 rounded-xl overflow-hidden bg-neutral-100 shrink-0 border border-[#E7E0D6]">
                        <img
                          src={selectedColor.image}
                          alt={flagshipProduct.title}
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <span className="text-[10px] font-display uppercase tracking-widest text-neutral-400 font-bold block">
                        Featured Piece · In Stock
                      </span>
                      <h3 className="font-serif text-sm sm:text-base font-semibold text-[#1C1917] m-0 truncate">
                        {flagshipProduct.title}
                      </h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="font-display text-xs font-bold text-[#1C1917]">
                          <Money data={selectedColor?.price || flagshipProduct.priceRange.minVariantPrice} />
                        </span>
                        {selectedColor?.name && (
                          <>
                            <span className="text-neutral-300">·</span>
                            <span className="text-[11px] font-body text-neutral-500">
                              {selectedColor.name}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <Link
                    to={productLinkWithColor}
                    className="crush-btn crush-btn-champagne w-full sm:w-auto text-center shrink-0 !py-2.5 !px-5 !text-[11px]"
                  >
                    <span>Shop Piece</span>
                    <span className="group-hover-arrow">→</span>
                  </Link>
                </div>
              )}

              {/* Dual Action CTAs */}
              <div className="crush-hero-ctas flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Link
                  to="/collections/all"
                  className="crush-btn crush-btn-primary text-center"
                >
                  <span>Explore Live Catalog</span>
                  <span className="group-hover-arrow ml-1">→</span>
                </Link>
                <Link
                  to="/collections"
                  className="crush-btn crush-btn-secondary text-center"
                >
                  <span>Browse By Category</span>
                </Link>
              </div>

              {/* Craftsmanship Bullet Strip */}
              <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] font-display uppercase tracking-wider text-neutral-500 border-t border-[#E7E0D6]">
                <span className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1C1917]" />
                  Quality Inspected
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1C1917]" />
                  7-Day Returns
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1C1917]" />
                  Complimentary Shipping $150+
                </span>
              </div>
            </div>

            {/* Right Column: Live Featured Product Stage */}
            <div className="lg:col-span-5 relative">
              <div className="relative aspect-[3/4] max-w-md mx-auto lg:max-w-none rounded-3xl overflow-hidden shadow-2xl border border-[#E7E0D6] bg-neutral-100 group">
                {selectedColor?.image ? (
                  <img
                    src={selectedColor.image}
                    alt={selectedColor.alt}
                    className="w-full h-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-103"
                    loading="eager"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#292524] to-[#141210] flex flex-col items-center justify-center p-8 text-center text-[#FAF8F5]">
                    <span className="font-display text-[10px] tracking-[0.3em] uppercase text-neutral-400 mb-2">
                      CRUSH Atelier
                    </span>
                    <span className="font-editorial text-2xl font-semibold">
                      Collection Launching
                    </span>
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10 pointer-events-none" />

                {flagshipProduct && (
                  <>
                    <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                      <span className="px-3 py-1 rounded-full bg-white/90 backdrop-blur-md text-[10px] font-display font-bold uppercase tracking-widest text-[#1C1917] shadow-sm">
                        {selectedColor?.name || 'Featured'}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-[10px] font-display font-semibold tracking-wider text-white">
                        Live In Store
                      </span>
                    </div>

                    <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md p-4 rounded-2xl border border-white/60 shadow-lg flex items-center justify-between gap-3 transition-transform duration-300 group-hover:translate-y-[-2px]">
                      <div className="min-w-0">
                        <span className="text-[10px] font-display uppercase tracking-widest text-neutral-400 font-semibold block">
                          {flagshipCategory?.shortTitle || 'Atelier Edit'}
                        </span>
                        <h4 className="font-serif text-sm font-semibold text-[#1C1917] m-0 truncate">
                          {flagshipProduct.title}
                        </h4>
                        <span className="font-display text-xs font-bold text-[#1C1917]">
                          <Money data={selectedColor?.price || flagshipProduct.priceRange.minVariantPrice} />
                        </span>
                      </div>
                      <Link
                        to={productLinkWithColor}
                        className="w-9 h-9 rounded-full bg-[#1C1917] text-white flex items-center justify-center shrink-0 text-xs font-bold hover:bg-black transition-colors"
                        aria-label={`Shop ${flagshipProduct.title}`}
                      >
                        →
                      </Link>
                    </div>
                  </>
                )}
              </div>

              {/* Live Color Swatches */}
              {liveColorways.length > 1 && (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                  {liveColorways.map((c, idx) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedColorIndex(idx)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-display transition-all cursor-pointer ${
                        selectedColorIndex === idx
                          ? 'bg-[#1C1917] text-white border-[#1C1917] shadow-sm'
                          : 'bg-white text-neutral-700 border-[#E7E0D6] hover:border-neutral-400'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-black/20 shrink-0"
                        style={{backgroundColor: resolveColorHex(c.name)}}
                      />
                      <span className="font-medium text-[11px]">{c.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          2. CATEGORY-WISE LIVE CATALOG SHOWCASE
         ======================================================== */}
      <section
        className="py-16 sm:py-24 bg-white border-b border-neutral-100"
        aria-label="Live Catalog By Category"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 sm:mb-12">
            <div className="space-y-2">
              <span className="font-display text-[10px] font-bold tracking-[0.28em] text-neutral-400 uppercase block">
                Shop By Category · Live Storefront
              </span>
              <h2 className="font-editorial text-[1.85rem] sm:text-4xl lg:text-[2.75rem] text-[#1C1917] m-0 font-semibold tracking-tight leading-[1.12]">
                Latest From The Atelier
              </h2>
            </div>
            <Link
              to="/collections/all"
              className="font-display text-xs font-bold tracking-widest uppercase text-[#1C1917] hover:underline underline-offset-4 no-underline shrink-0"
            >
              View Full Catalog ({products.length}) →
            </Link>
          </div>

          {/* Interactive Category Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 scrollbar-none">
            {[
              {id: 'all', label: `All Pieces (${products.length})`},
              ...ATELIER_CATEGORIES.map((c) => ({
                id: c.id,
                label: `${c.shortTitle} (${products.filter((p: any) => matchesCategory(p, c.id)).length})`,
              })),
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCategory(tab.id)}
                className={`shrink-0 min-h-[40px] px-4 py-2 rounded-full font-display text-xs font-semibold uppercase tracking-wider border transition-all cursor-pointer ${
                  activeCategory === tab.id
                    ? 'bg-[#1C1917] text-white border-[#1C1917] shadow-xs'
                    : 'bg-[#FAF8F5] text-neutral-700 border-[#E7E0D6] hover:border-[#1C1917]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filteredCatalog.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
              {filteredCatalog.map((product: any, index: number) => (
                <ProductItem
                  key={product.id}
                  product={product}
                  loading={index < 4 ? 'eager' : 'lazy'}
                />
              ))}
            </div>
          ) : (
            <div className="py-16 px-6 text-center rounded-3xl bg-[#FAF8F5] border border-dashed border-[#E7E0D6] space-y-4">
              <span className="font-display text-[10px] font-bold tracking-[0.25em] uppercase text-[#78716C] block">
                Category Curated Drop
              </span>
              <h3 className="font-serif text-2xl text-[#1C1917] m-0">
                New {ATELIER_CATEGORIES.find((c) => c.id === activeCategory)?.title || 'Collection'} Pieces Coming Soon
              </h3>
              <p className="font-body text-sm text-neutral-600 max-w-md mx-auto m-0">
                Products added to this category in Shopify Admin automatically appear here with live photos, sizes, and pricing.
              </p>
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className="crush-btn crush-btn-secondary"
              >
                Show All Live Pieces
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ========================================================
          3. THE LIVE FITTING STUDIO (INTERACTIVE COLORWAYS)
         ======================================================== */}
      {flagshipProduct && selectedColor && (
        <section
          className="py-16 sm:py-24 bg-[#FAF8F5] border-b border-[#E7E0D6]"
          aria-label="Runway Studio"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-14">
              <div className="space-y-2">
                <span className="font-display text-[10px] font-bold tracking-[0.28em] text-neutral-400 uppercase block">
                  Interactive Color Studio · Live Editions
                </span>
                <h2 className="font-editorial text-[1.85rem] sm:text-4xl lg:text-[2.75rem] text-[#1C1917] m-0 font-semibold tracking-tight leading-[1.12]">
                  {flagshipProduct.title}
                </h2>
              </div>
              <Link
                to={productLinkWithColor}
                className="font-display text-xs font-bold tracking-widest uppercase text-[#1C1917] hover:underline underline-offset-4 no-underline shrink-0"
              >
                Open Full Product Console →
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Presentation Stage */}
              <div className="lg:col-span-7">
                <div className="relative aspect-[4/5] rounded-3xl overflow-hidden bg-neutral-100 border border-[#E7E0D6] shadow-xl">
                  {selectedColor.image && (
                    <img
                      src={selectedColor.image}
                      alt={selectedColor.alt}
                      className="w-full h-full object-cover object-top"
                      loading="lazy"
                    />
                  )}
                  <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-[#E7E0D6] shadow-sm flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full border border-black/20"
                      style={{backgroundColor: resolveColorHex(selectedColor.name)}}
                    />
                    <span className="text-[11px] font-display font-bold uppercase tracking-wider text-[#1C1917]">
                      {selectedColor.name}
                    </span>
                  </div>
                </div>
              </div>

              {/* Swatches & Direct Size Selection */}
              <div className="lg:col-span-5 space-y-6">
                {liveColorways.length > 0 && (
                  <div className="space-y-3">
                    <span className="text-[11px] font-display uppercase tracking-widest text-neutral-500 font-semibold block">
                      Select Live Colorway
                    </span>
                    <div className="space-y-2.5">
                      {liveColorways.map((c, idx) => {
                        const isSelected = selectedColorIndex === idx;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setSelectedColorIndex(idx)}
                            className={`w-full p-4 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-white border-[#1C1917] shadow-sm ring-1 ring-[#1C1917]'
                                : 'bg-white/70 border-[#E7E0D6] hover:border-neutral-400'
                            }`}
                          >
                            <div className="flex items-center gap-3.5">
                              <span
                                className="w-7 h-7 rounded-full border border-neutral-300 shadow-2xs shrink-0 flex items-center justify-center"
                                style={{backgroundColor: resolveColorHex(c.name)}}
                              >
                                {isSelected && (
                                  <span className="w-2 h-2 rounded-full bg-white shadow-xs" />
                                )}
                              </span>
                              <div>
                                <h4 className="font-serif text-sm font-semibold text-[#1C1917] m-0">
                                  {c.name}
                                </h4>
                                <span className="font-body text-xs text-neutral-500">
                                  Live Inventory
                                </span>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="font-display text-xs font-bold text-[#1C1917] block">
                                <Money data={c.price} />
                              </span>
                              <span className="text-[10px] font-display uppercase tracking-wider text-emerald-600 font-semibold">
                                ● Available
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {flagshipSizes.length > 0 && (
                  <div className="p-5 rounded-2xl bg-white border border-[#E7E0D6] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-sm font-semibold text-[#1C1917]">
                        Quick Select Size
                      </span>
                      <Link
                        to={`/products/${flagshipProduct.handle}?openSizeAdvisor=true`}
                        className="text-[11px] font-display uppercase font-bold text-[#1C1917] hover:underline underline-offset-4"
                      >
                        Size Advisor →
                      </Link>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      {flagshipSizes.map((size) => (
                        <Link
                          key={size}
                          to={`/products/${flagshipProduct.handle}?${
                            selectedColor.handleParam
                              ? `Color=${encodeURIComponent(selectedColor.handleParam)}&`
                              : ''
                          }Size=${encodeURIComponent(size)}`}
                          className="flex-1 py-2.5 rounded-xl border border-[#E7E0D6] text-center text-xs font-display font-semibold text-[#1C1917] hover:bg-[#1C1917] hover:text-white hover:border-[#1C1917] transition-colors no-underline"
                        >
                          {size}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Link
                    to={productLinkWithColor}
                    className="crush-btn crush-btn-primary w-full text-center"
                  >
                    <span>
                      View {flagshipProduct.title} ·{' '}
                      <Money data={selectedColor.price} />
                    </span>
                    <span className="group-hover-arrow">→</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ========================================================
          4. CURATED CATEGORY PORTALS (LIVE IMAGES & COUNTS)
         ======================================================== */}
      <section
        className="py-16 sm:py-24 bg-white border-b border-neutral-100"
        aria-label="Category Collections"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 sm:mb-14">
            <div className="space-y-2">
              <span className="font-display text-[10px] font-bold tracking-[0.28em] text-neutral-400 uppercase block">
                Atelier Taxonomy · 5 Core Disciplines
              </span>
              <h2 className="font-editorial text-[1.85rem] sm:text-4xl lg:text-[2.75rem] text-[#1C1917] m-0 font-semibold tracking-tight leading-[1.12]">
                Curated Collections
              </h2>
            </div>
            <Link
              to="/collections"
              className="font-display text-xs font-bold tracking-widest uppercase text-[#1C1917] hover:underline underline-offset-4 no-underline shrink-0"
            >
              Open Category Directory →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-6">
            {categoryPortals.map((cat, idx) => {
              const colSpan =
                idx === 0
                  ? 'sm:col-span-2 lg:col-span-7 aspect-[4/3] sm:aspect-[16/10]'
                  : idx === 1
                    ? 'sm:col-span-2 lg:col-span-5 aspect-[4/3] sm:aspect-[16/10] lg:aspect-auto lg:min-h-[340px]'
                    : 'lg:col-span-4 aspect-[4/5]';

              return (
                <Link
                  key={cat.id}
                  to={cat.href}
                  className={`${colSpan} group relative block rounded-3xl overflow-hidden bg-[#1C1917] text-white shadow-md border border-[#E7E0D6] no-underline`}
                >
                  {cat.image ? (
                    <img
                      src={cat.image}
                      alt={cat.title}
                      className="w-full h-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 opacity-85 group-hover:opacity-95"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#292524] via-[#1C1917] to-[#141210]" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

                  <div className="absolute top-5 left-5 right-5 flex items-center justify-between">
                    <span className="font-display text-xs font-bold tracking-widest text-white/80">
                      {cat.number} // {cat.shortTitle}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-md text-[9px] font-display uppercase tracking-widest font-semibold text-white">
                      {cat.count > 0 ? `${cat.count} Live` : 'Arriving Soon'}
                    </span>
                  </div>

                  <div className="absolute bottom-5 left-5 right-5 space-y-1.5">
                    <h3 className="font-serif text-2xl sm:text-3xl text-white m-0 font-semibold group-hover:translate-x-1 transition-transform">
                      {cat.title}
                    </h3>
                    <p className="font-body text-xs sm:text-sm text-neutral-300 m-0 leading-relaxed line-clamp-2">
                      {cat.tagline}
                    </p>
                    <div className="pt-1.5 flex items-center gap-1.5 text-[11px] font-display font-semibold tracking-wider uppercase text-white">
                      <span>Explore {cat.shortTitle}</span>
                      <span className="group-hover-arrow">→</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ========================================================
          5. ATELIER MANIFESTO & LIVE GARMENT FEATURE
         ======================================================== */}
      <section
        id="editorial"
        ref={editorialRef}
        className="py-20 sm:py-28 bg-[#141210] text-[#FAF8F5] overflow-hidden relative"
        aria-label="Editorial Manifesto"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-7 space-y-6 sm:space-y-8">
              <span className="font-display text-[10px] font-bold tracking-[0.3em] uppercase text-[#B8AFA3] block">
                The Atelier Manifesto
              </span>
              <h2 className="font-editorial font-semibold text-[1.85rem] sm:text-4xl lg:text-[3.1rem] tracking-tight text-white leading-[1.12] m-0">
                &ldquo;We design for the woman who enters a room and alters its gravity.&rdquo;
              </h2>
              <p className="font-body text-base sm:text-lg leading-relaxed text-neutral-300 max-w-xl m-0">
                Disciplined tailoring, breathable textiles, and clean lines built for modern day-to-evening versatility.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                <Link
                  to="/collections/all"
                  className="crush-btn crush-btn-light-primary text-center"
                >
                  <span>Shop Live Catalog</span>
                  <span className="group-hover-arrow ml-1">→</span>
                </Link>
                <Link
                  to="/pages/about"
                  className="crush-btn crush-btn-light-secondary text-center"
                >
                  <span>Our Atelier Story</span>
                </Link>
              </div>
            </div>

            {manifestoImage && (
              <div className="lg:col-span-5">
                <Link
                  to={manifestoProduct ? `/products/${manifestoProduct.handle}` : '/collections/all'}
                  className="block relative aspect-[4/5] rounded-3xl overflow-hidden border border-white/15 shadow-2xl bg-neutral-900 no-underline group"
                >
                  <img
                    src={manifestoImage}
                    alt={manifestoProduct?.title || 'CRUSH Editorial Silhouette'}
                    className="w-full h-full object-cover object-top group-hover:scale-103 transition-transform duration-700"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute bottom-6 left-6 right-6">
                    <span className="text-[10px] font-display uppercase tracking-widest text-neutral-300 block font-semibold">
                      Featured Live Silhouette
                    </span>
                    <p className="font-serif text-base text-white m-0 mt-0.5">
                      {manifestoProduct?.title}
                    </p>
                  </div>
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ========================================================
          6. ATELIER CIRCLE VIP INVITATION & CLIENT PRIVILEGES
         ======================================================== */}
      <section
        className="py-16 sm:py-24 bg-[#FAF8F5] border-b border-[#E7E0D6]"
        aria-label="Atelier Circle"
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-6">
          <span className="font-display text-[10px] font-bold tracking-[0.3em] uppercase text-neutral-400 block">
            Private Access
          </span>
          <h2 className="font-editorial text-[1.85rem] sm:text-4xl lg:text-[2.75rem] text-[#1C1917] m-0 font-semibold tracking-tight leading-[1.12]">
            Join The Atelier Circle
          </h2>
          <p className="font-body text-base text-neutral-600 max-w-xl mx-auto m-0 leading-relaxed">
            Receive early drop notifications, restock alerts, and seasonal lookbooks directly to your inbox.
          </p>

          <form
            onSubmit={handleVipSubmit}
            className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 max-w-md mx-auto pt-2"
          >
            <input
              type="email"
              required
              value={vipEmail}
              onChange={(e) => setVipEmail(e.target.value)}
              placeholder="Enter your email address"
              aria-label="Email address for Atelier Circle"
              className="flex-1 px-5 py-3.5 rounded-full bg-white border border-neutral-300 text-sm font-body text-[#1C1917] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#1C1917] shadow-2xs"
            />
            <button
              type="submit"
              disabled={vipFetcher.state !== 'idle'}
              className="crush-btn crush-btn-primary shrink-0 !py-3.5 !px-6 disabled:opacity-60"
            >
              <span>{vipFetcher.state !== 'idle' ? 'Joining...' : 'Request Access'}</span>
              <span className="group-hover-arrow">→</span>
            </button>
          </form>

          {vipMessage && (
            <div
              role={vipMessage.type === 'error' ? 'alert' : 'status'}
              className={`p-4 rounded-2xl border font-display text-xs font-semibold max-w-md mx-auto ${
                vipMessage.type === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              {vipMessage.text}
            </div>
          )}

          {/* Client Privileges Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-10 border-t border-[#E7E0D6] text-left">
            <div className="p-3">
              <span className="font-serif text-base sm:text-lg font-semibold text-[#1C1917] block">
                Free Express
              </span>
              <span className="font-body text-xs text-neutral-500">
                On all US orders over $150
              </span>
            </div>
            <div className="p-3">
              <span className="font-serif text-base sm:text-lg font-semibold text-[#1C1917] block">
                24H Dispatch
              </span>
              <span className="font-body text-xs text-neutral-500">
                Direct atelier fulfillment
              </span>
            </div>
            <div className="p-3">
              <span className="font-serif text-base sm:text-lg font-semibold text-[#1C1917] block">
                7-Day Returns
              </span>
              <span className="font-body text-xs text-neutral-500">
                Complimentary exchanges
              </span>
            </div>
            <div className="p-3">
              <span className="font-serif text-base sm:text-lg font-semibold text-[#1C1917] block">
                Fit Concierge
              </span>
              <span className="font-body text-xs text-neutral-500">
                hello@crushclothing.co
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

const HOMEPAGE_CATALOG_QUERY = `#graphql
  query HomepageCatalog(
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    collections(first: 15) {
      nodes {
        id
        handle
        title
        image {
          id
          url
          altText
          width
          height
        }
      }
    }
    products(first: 30, sortKey: UPDATED_AT, reverse: true) {
      nodes {
        id
        title
        handle
        description
        productType
        tags
        collections(first: 5) {
          nodes {
            id
            handle
            title
          }
        }
        options {
          id
          name
          values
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
        featuredImage {
          id
          url
          altText
          width
          height
        }
        images(first: 6) {
          nodes {
            id
            url
            altText
            width
            height
          }
        }
        variants(first: 20) {
          nodes {
            id
            availableForSale
            price {
              amount
              currencyCode
            }
            selectedOptions {
              name
              value
            }
            image {
              id
              url
              altText
            }
          }
        }
      }
    }
  }
` as const;
