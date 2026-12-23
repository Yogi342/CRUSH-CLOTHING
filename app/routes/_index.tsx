import {useEffect, useMemo, useRef, useState, type FormEvent} from 'react';
import {Link, useFetcher, useLoaderData} from 'react-router';
import {Money} from '@shopify/hydrogen';
import type {Route} from './+types/_index';
import {useHeroMotion, useScrollReveal} from '~/lib/motion';
import {ProductItem} from '~/components/ProductItem';
import {
  ATELIER_CATEGORIES,
  matchesCategory,
  optimizeImageUrl,
  resolveColorHex,
  resolveColorImageUrl,
  resolveProductCategory,
} from '~/lib/catalog';
import {
  identifyTikTokUser,
  trackTikTokCompleteRegistration,
} from '~/lib/tiktok';
import {fetchAllCatalogProducts} from '~/lib/catalog.server';
import {buildSeoMeta} from '~/lib/seo';

export const meta: Route.MetaFunction = ({data}) => {
  const origin = data?.origin || '';
  const flagshipImage = data?.flagshipProduct?.featuredImage?.url || null;
  return buildSeoMeta({
    title: "Women's Dresses, Two-Piece Sets & Tops | CRUSH CLOTHING",
    description:
      "Shop women's mini, midi and maxi dresses, matching co-ords, tops and denim at CRUSH CLOTHING. Explore styles for US and UK delivery.",
    url: origin ? `${origin}/` : undefined,
    image: flagshipImage,
    type: 'website',
  });
};

export async function loader(args: Route.LoaderArgs) {
  const {storefront, env} = args.context;
  const origin = new URL(args.request.url).origin;

  const [res, allCatalogProducts] = await Promise.all([
    storefront.query(HOMEPAGE_CATALOG_QUERY, {cache: storefront.CacheLong()}).catch((error: Error) => {
      console.error('Homepage Storefront query failed:', error);
      return null;
    }),
    fetchAllCatalogProducts(storefront, 4, false),
  ]);

  const detailedNodes = res?.products?.nodes || [];
  const detailedById = new Map<string, any>(
    detailedNodes.map((node: any) => [node.id, node]),
  );
  const fullCatalog =
    allCatalogProducts.length > 0
      ? allCatalogProducts.map((p) => detailedById.get(p.id) || p)
      : detailedNodes;

  // Compute exact category counts on the server so we don't serialize 420+ products into SSR HTML
  const categoryCounts: Record<string, number> = {};
  const perCategoryBuckets = new Map<string, any[]>();
  for (const cat of ATELIER_CATEGORIES) {
    categoryCounts[cat.id] = 0;
    perCategoryBuckets.set(cat.id, []);
  }
  for (const p of fullCatalog) {
    for (const cat of ATELIER_CATEGORIES) {
      if (matchesCategory(p, cat.id)) {
        categoryCounts[cat.id] += 1;
        const bucket = perCategoryBuckets.get(cat.id)!;
        if (bucket.length < 8) bucket.push(p);
      }
    }
  }

  const trimForHome = (p: any, keepFullGallery: boolean) => ({
    ...p,
    description: keepFullGallery ? p.description : undefined,
    images: p?.images?.nodes
      ? {nodes: p.images.nodes.slice(0, keepFullGallery ? 6 : 2)}
      : p?.images,
    variants: p?.variants?.nodes
      ? {nodes: p.variants.nodes.slice(0, keepFullGallery ? 30 : 12)}
      : p?.variants,
  });

  const compactMap = new Map<string, any>();
  detailedNodes.slice(0, 10).forEach((p: any) => compactMap.set(p.id, trimForHome(p, true)));
  for (const p of fullCatalog.slice(0, 8)) {
    if (!compactMap.has(p.id)) compactMap.set(p.id, trimForHome(p, false));
  }
  for (const bucket of perCategoryBuckets.values()) {
    for (const p of bucket) {
      if (!compactMap.has(p.id)) compactMap.set(p.id, trimForHome(p, false));
    }
  }

  const flagshipRaw = detailedNodes[0] || fullCatalog[0] || null;

  return {
    origin,
    isShopLinked: Boolean(env.PUBLIC_STORE_DOMAIN),
    products: Array.from(compactMap.values()),
    totalProductCount: fullCatalog.length,
    categoryCounts,
    flagshipProduct: flagshipRaw
      ? {
          id: flagshipRaw.id,
          featuredImage: flagshipRaw.featuredImage || null,
        }
      : null,
    collections: res?.collections?.nodes || [],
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

function buildProductColorways(product: any): ColorwayOption[] {
  if (!product) return [];

  const colorOption = product.options?.find((o: any) =>
    /colou?r/i.test(o.name),
  );
  const variants = product.variants?.nodes || [];

  if (!colorOption?.values?.length) {
    return [
      {
        id: product.id,
        name: 'Signature Edition',
        price: product.priceRange?.minVariantPrice || {
          amount: '0.00',
          currencyCode: 'USD',
        },
        image: product.featuredImage?.url || null,
        alt: product.title,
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
    const galleryNodes = product.images?.nodes || [];
    const fallbackImg =
      galleryNodes[idx % Math.max(galleryNodes.length, 1)]?.url ||
      product.featuredImage?.url ||
      null;
    const resolvedColorImg = resolveColorImageUrl({
      colorName: val,
      colorOptionName: colorOption.name,
      variants,
      images: galleryNodes,
      allColorValues: colorOption.values || [],
    });

    return {
      id: `${product.id}-${val.toLowerCase().replace(/\s+/g, '-')}`,
      name: val,
      price:
        matchedVariant?.price ||
        product.priceRange?.minVariantPrice || {
          amount: '0.00',
          currencyCode: 'USD',
        },
      image: resolvedColorImg || matchedVariant?.image?.url || fallbackImg,
      alt: `${product.title} in ${val}`,
      handleParam: val,
    };
  });
}

function collectProductGalleryUrls(product: any, activeColorImg?: string | null): string[] {
  const urls: string[] = [];
  const pushUnique = (u?: string | null) => {
    if (u && !urls.includes(u)) urls.push(u);
  };
  pushUnique(activeColorImg);
  pushUnique(product?.featuredImage?.url);
  for (const img of product?.images?.nodes || []) {
    pushUnique(img?.url);
  }
  return urls.slice(0, 4);
}

export default function Homepage() {
  const {
    origin,
    products,
    totalProductCount,
    categoryCounts,
    collections,
    flagshipProduct: loaderFlagship,
  } = useLoaderData<typeof loader>();
  const heroRef = useRef<HTMLElement>(null);
  const editorialRef = useRef<HTMLElement>(null);

  useHeroMotion(heroRef);
  useScrollReveal(editorialRef);

  // Curate 4 distinct live products across store categories for the Hero Spotlight
  const heroProducts = useMemo(() => {
    const withImages = (products || []).filter((p: any) => Boolean(p?.featuredImage?.url));
    const chosen: any[] = [];
    const seenIds = new Set<string>();

    // Prioritize 1 featured piece per distinct Atelier category
    for (const cat of ATELIER_CATEGORIES) {
      const match = withImages.find(
        (p: any) => !seenIds.has(p.id) && matchesCategory(p, cat.id),
      );
      if (match) {
        chosen.push(match);
        seenIds.add(match.id);
        if (chosen.length === 4) break;
      }
    }

    for (const p of withImages) {
      if (chosen.length >= 4) break;
      if (!seenIds.has(p.id)) {
        chosen.push(p);
        seenIds.add(p.id);
      }
    }

    if (chosen.length === 0 && loaderFlagship) {
      chosen.push(loaderFlagship);
    }
    return chosen;
  }, [products, loaderFlagship]);

  const [heroProductIndex, setHeroProductIndex] = useState(0);
  const [heroColorIndex, setHeroColorIndex] = useState(0);

  const heroProduct = heroProducts[heroProductIndex] || heroProducts[0] || loaderFlagship || null;
  const heroCategory = resolveProductCategory(heroProduct);

  const heroColorways: ColorwayOption[] = useMemo(
    () => buildProductColorways(heroProduct),
    [heroProduct],
  );
  const selectedHeroColor =
    heroColorways[heroColorIndex] || heroColorways[0] || null;

  // Interactive Studio: prioritize up to 4 multi-color, multi-photo store products
  const studioProducts = useMemo(() => {
    const rich = (products || []).filter(
      (p: any) =>
        Boolean(p?.featuredImage?.url) &&
        (p.images?.nodes?.length || 0) >= 2 &&
        (p.options?.find((o: any) => /colou?r/i.test(o.name))?.values?.length || 0) >= 2,
    );
    const pool = [...rich, ...(products || []).filter((p: any) => Boolean(p?.featuredImage?.url))];
    const chosen: any[] = [];
    const seenIds = new Set<string>();

    // Prefer opening on a distinct silhouette from the primary hero slide
    const firstHeroId = heroProducts[0]?.id;
    for (const pass of [0, 1]) {
      for (const p of pool) {
        if (chosen.length >= 4) break;
        if (seenIds.has(p.id)) continue;
        if (pass === 0 && p.id === firstHeroId) continue;
        chosen.push(p);
        seenIds.add(p.id);
      }
    }
    return chosen;
  }, [products, heroProducts]);

  const [studioProductIndex, setStudioProductIndex] = useState(0);
  const [studioColorIndex, setStudioColorIndex] = useState(0);
  const [studioGalleryUrl, setStudioGalleryUrl] = useState<string | null>(null);

  const studioProduct =
    studioProducts[studioProductIndex] || studioProducts[0] || heroProduct;
  const liveColorways: ColorwayOption[] = useMemo(
    () => buildProductColorways(studioProduct),
    [studioProduct],
  );
  const selectedColor =
    liveColorways[studioColorIndex] || liveColorways[0] || null;
  const studioGalleryImages = useMemo(
    () => collectProductGalleryUrls(studioProduct, selectedColor?.image),
    [studioProduct, selectedColor?.image],
  );
  const activeStudioImage =
    studioGalleryUrl ||
    selectedColor?.image ||
    studioGalleryImages[0] ||
    studioProduct?.featuredImage?.url ||
    null;

  // Live category-wise catalog browser state
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const filteredCatalog = useMemo(() => {
    const list =
      activeCategory === 'all'
        ? products
        : products.filter((p: any) => matchesCategory(p, activeCategory));
    return list.slice(0, 8);
  }, [products, activeCategory]);

  // Dynamic category portals populated from live Shopify collections + distinct category products
  const categoryPortals = useMemo(() => {
    const usedLeadUrls = new Set<string>();
    return ATELIER_CATEGORIES.map((cat) => {
      const matchedCol = collections.find(
        (c: any) =>
          c.handle?.toLowerCase() === cat.id ||
          c.title?.toLowerCase() === cat.title.toLowerCase(),
      );
      const catProducts = products.filter((p: any) =>
        matchesCategory(p, cat.id),
      );
      const distinctLead = catProducts.find(
        (p: any) => p?.featuredImage?.url && !usedLeadUrls.has(p.featuredImage.url),
      );
      const leadImage =
        matchedCol?.image?.url ||
        distinctLead?.featuredImage?.url ||
        catProducts[0]?.featuredImage?.url ||
        null;
      if (leadImage) usedLeadUrls.add(leadImage);

      const previewImages: string[] = [];
      for (const p of catProducts) {
        const u = p?.featuredImage?.url;
        if (u && !previewImages.includes(u)) {
          previewImages.push(u);
        }
        if (previewImages.length >= 3) break;
      }

      return {
        ...cat,
        count: categoryCounts?.[cat.id] ?? catProducts.length,
        image: leadImage,
        previewImages,
        href: `/collections/${cat.id}`,
      };
    });
  }, [collections, products, categoryCounts]);

  // Editorial Manifesto: 4 distinct live store products across categories
  const manifestoProducts = useMemo(() => {
    const withImages = (products || []).filter((p: any) => Boolean(p?.featuredImage?.url));
    const chosen: any[] = [];
    const seenUrls = new Set<string>();
    const excludeFirstHero = heroProducts[0]?.id;

    for (const cat of ATELIER_CATEGORIES) {
      const match = withImages.find(
        (p: any) =>
          p.id !== excludeFirstHero &&
          !seenUrls.has(p.featuredImage.url) &&
          matchesCategory(p, cat.id),
      );
      if (match) {
        chosen.push(match);
        seenUrls.add(match.featuredImage.url);
        if (chosen.length === 4) break;
      }
    }

    for (const p of withImages) {
      if (chosen.length >= 4) break;
      if (!seenUrls.has(p.featuredImage.url)) {
        chosen.push(p);
        seenUrls.add(p.featuredImage.url);
      }
    }
    return chosen;
  }, [products, heroProducts]);

  // Size pills from live active Studio product options
  const studioSizes: string[] = useMemo(() => {
    const sizeOpt = studioProduct?.options?.find((o: any) =>
      /size/i.test(o.name),
    );
    return sizeOpt?.values || [];
  }, [studioProduct]);

  // Newsletter subscription wired directly to Klaviyo /account action
  const vipFetcher = useFetcher<{success?: string; error?: string}>();
  const [vipEmail, setVipEmail] = useState('');
  const lastVipEmailRef = useRef('');
  const [vipMessage, setVipMessage] = useState<{type: 'success' | 'error'; text: string} | null>(null);

  useEffect(() => {
    if (vipFetcher.state !== 'idle' || !vipFetcher.data) return;
    if (vipFetcher.data.error) {
      setVipMessage({type: 'error', text: vipFetcher.data.error});
    } else if (vipFetcher.data.success) {
      const joinedEmail = lastVipEmailRef.current;
      if (joinedEmail) {
        void identifyTikTokUser({
          email: joinedEmail,
          externalId: joinedEmail,
        }).then(() => {
          trackTikTokCompleteRegistration({
            contentId: 'atelier-circle',
            contentName: 'CRUSH Atelier Circle VIP',
            value: 0,
            currency: 'USD',
          });
        });
      }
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
    lastVipEmailRef.current = vipEmail.trim();
    void vipFetcher.submit(
      {intent: 'newsletter_subscribe', email: vipEmail},
      {method: 'POST', action: '/account'},
    );
  };

  const heroProductLink = heroProduct
    ? `/products/${heroProduct.handle}${
        selectedHeroColor?.handleParam
          ? `?Color=${encodeURIComponent(selectedHeroColor.handleParam)}`
          : ''
      }`
    : '/collections/all';

  const studioProductLink = studioProduct
    ? `/products/${studioProduct.handle}${
        selectedColor?.handleParam
          ? `?Color=${encodeURIComponent(selectedColor.handleParam)}`
          : ''
      }`
    : '/collections/all';

  return (
    <div className="crush-homepage bg-white text-[#1C1917] overflow-x-hidden selection:bg-[#1C1917] selection:text-white">
      {origin && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([
              {
                '@context': 'https://schema.org',
                '@type': 'Organization',
                name: 'CRUSH CLOTHING',
                url: `${origin}/`,
                logo: `${origin}/images/crush-logo.png`,
                email: 'hello@crushclothing.co',
              },
              {
                '@context': 'https://schema.org',
                '@type': 'WebSite',
                name: 'CRUSH CLOTHING',
                url: `${origin}/`,
                potentialAction: {
                  '@type': 'SearchAction',
                  target: `${origin}/search?q={search_term_string}`,
                  'query-input': 'required name=search_term_string',
                },
              },
            ]),
          }}
        />
      )}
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
                {totalProductCount ?? products.length} {(totalProductCount ?? products.length) === 1 ? 'Piece' : 'Pieces'} Available
              </span>
            </div>
            <div className="flex items-center gap-4 text-neutral-600">
              <a
                href="#holiday-poster"
                className="inline-flex items-center gap-1.5 text-amber-900 hover:text-[#1C1917] font-semibold transition-colors"
              >
                <span aria-hidden="true">✦</span>
                <span>Holiday VIP Offers</span>
              </a>
              <span>·</span>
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
                    ★ {heroCategory?.title || 'SS26 Atelier Drop'}
                  </span>
                  {heroProducts.length > 1 && (
                    <>
                      <span className="text-neutral-300">·</span>
                      <span className="text-neutral-600 font-display text-[10px] tracking-wider uppercase">
                        0{heroProductIndex + 1} / 0{heroProducts.length} Featured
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
              {heroProduct && (
                <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E7E0D6] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 max-w-xl">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {(selectedHeroColor?.image || heroProduct.featuredImage?.url) && (
                      <div className="w-14 h-16 rounded-xl overflow-hidden bg-neutral-100 shrink-0 border border-[#E7E0D6]">
                        <img
                          src={optimizeImageUrl(selectedHeroColor?.image || heroProduct.featuredImage.url, 160)}
                          alt={heroProduct.title}
                          loading="eager"
                          decoding="async"
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <span className="text-[10px] font-display uppercase tracking-widest text-neutral-400 font-bold block">
                        Featured Piece · In Stock
                      </span>
                      <h3 className="font-serif text-sm sm:text-base font-semibold text-[#1C1917] m-0 truncate">
                        {heroProduct.title}
                      </h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="font-display text-xs font-bold text-[#1C1917]">
                          <Money data={selectedHeroColor?.price || heroProduct.priceRange.minVariantPrice} />
                        </span>
                        {selectedHeroColor?.name && (
                          <>
                            <span className="text-neutral-300">·</span>
                            <span className="text-[11px] font-body text-neutral-500">
                              {selectedHeroColor.name}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <Link
                    to={heroProductLink}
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
                  Shipping at checkout
                </span>
              </div>
            </div>

            {/* Right Column: Live Multi-Product Spotlight Stage */}
            <div className="lg:col-span-5 relative">
              <div className="relative aspect-[3/4] max-w-md mx-auto lg:max-w-none rounded-3xl overflow-hidden shadow-2xl border border-[#E7E0D6] bg-neutral-100 group">
                {(selectedHeroColor?.image || heroProduct?.featuredImage?.url) ? (
                  <img
                    src={optimizeImageUrl(selectedHeroColor?.image || heroProduct.featuredImage.url, 900)}
                    alt={selectedHeroColor?.alt || heroProduct?.title || 'CRUSH Featured Piece'}
                    className="w-full h-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-103"
                    loading="eager"
                    fetchPriority="high"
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

                {heroProduct && (
                  <>
                    <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                      <span className="px-3 py-1 rounded-full bg-white/90 backdrop-blur-md text-[10px] font-display font-bold uppercase tracking-widest text-[#1C1917] shadow-sm">
                        {selectedHeroColor?.name || 'Featured'}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-[10px] font-display font-semibold tracking-wider text-white">
                        Live In Store
                      </span>
                    </div>

                    <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md p-4 rounded-2xl border border-white/60 shadow-lg flex items-center justify-between gap-3 transition-transform duration-300 group-hover:translate-y-[-2px]">
                      <div className="min-w-0">
                        <span className="text-[10px] font-display uppercase tracking-widest text-neutral-400 font-semibold block">
                          {heroCategory?.shortTitle || 'Atelier Edit'}
                        </span>
                        <h4 className="font-serif text-sm font-semibold text-[#1C1917] m-0 truncate">
                          {heroProduct.title}
                        </h4>
                        <span className="font-display text-xs font-bold text-[#1C1917]">
                          <Money data={selectedHeroColor?.price || heroProduct.priceRange.minVariantPrice} />
                        </span>
                      </div>
                      <Link
                        to={heroProductLink}
                        className="w-9 h-9 rounded-full bg-[#1C1917] text-white flex items-center justify-center shrink-0 text-xs font-bold hover:bg-black transition-colors"
                        aria-label={`Shop ${heroProduct.title}`}
                      >
                        →
                      </Link>
                    </div>
                  </>
                )}
              </div>

              {/* 4 Live Featured Product Switcher Strip */}
              {heroProducts.length > 1 && (
                <div className="mt-3.5 max-w-md mx-auto lg:max-w-none">
                  <div className="grid grid-cols-4 gap-2.5">
                    {heroProducts.map((item: any, idx: number) => {
                      const isActive = idx === heroProductIndex;
                      const itemCat = resolveProductCategory(item);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setHeroProductIndex(idx);
                            setHeroColorIndex(0);
                          }}
                          className={`group/tile relative aspect-[3/4] rounded-xl overflow-hidden border transition-all cursor-pointer p-0 bg-neutral-100 text-left ${
                            isActive
                              ? 'border-[#1C1917] ring-2 ring-[#1C1917] shadow-md'
                              : 'border-[#E7E0D6] opacity-80 hover:opacity-100 hover:border-neutral-400'
                          }`}
                          aria-label={`Preview ${item.title}`}
                          aria-pressed={isActive}
                        >
                          {item.featuredImage?.url && (
                            <img
                              src={optimizeImageUrl(item.featuredImage.url, 220)}
                              alt={item.title}
                              className="w-full h-full object-cover object-top transition-transform duration-500 group-hover/tile:scale-105"
                              loading="eager"
                              decoding="async"
                            />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                          <span className="absolute bottom-1.5 left-1.5 right-1.5 text-[9px] font-display font-bold uppercase tracking-wider text-white truncate">
                            {itemCat?.shortTitle || item.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Live Color Swatches for Active Hero Piece */}
              {heroColorways.length > 1 && (
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  {heroColorways.slice(0, 6).map((c, idx) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setHeroColorIndex(idx)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-display transition-all cursor-pointer ${
                        heroColorIndex === idx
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
          <div className="mt-8 pt-6 border-t border-[#E7E0D6] flex flex-wrap items-center gap-2.5">
            <span className="font-display text-[10px] font-bold tracking-[0.22em] uppercase text-neutral-500 mr-1">
              Shop by Occasion &amp; Length:
            </span>
            {[
              {label: 'Wedding Guest Dresses', to: '/collections/wedding-guest'},
              {label: 'Maxi Dresses', to: '/collections/maxi-dresses'},
              {label: 'Midi Dresses', to: '/collections/midi-dresses'},
              {label: 'Mini Dresses', to: '/collections/mini-dresses'},
              {label: 'Two-Piece Sets', to: '/collections/sets'},
              {label: 'Cocktail & Party', to: '/collections/cocktail-party'},
              {label: 'Partywear', to: '/collections/partywear'},
              {label: 'Tops & Knitwear', to: '/collections/tops'},
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="px-3.5 py-1.5 rounded-full bg-[#FAF8F5] border border-[#E7E0D6] hover:border-[#1C1917] text-[#1C1917] font-display text-[11px] uppercase tracking-wider no-underline transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================
          1B. HOLIDAY POSTER BANNER (MERRY CHRISTMAS & HAPPY NEW YEAR)
         ======================================================== */}
      <section
        id="holiday-poster"
        className="relative bg-white py-8 sm:py-12 border-b border-neutral-100"
        aria-label="Merry Christmas and Happy New Year Holiday Banner"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#181311] via-[#16221B] to-[#231815] text-white border border-[#C5A059]/35 shadow-xl">
            {/* Subtle Festive Champagne Glow & Sparkle Accents */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full bg-[#C5A059]/18 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 right-10 w-80 h-80 rounded-full bg-emerald-900/25 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-3 rounded-2xl border border-[#C5A059]/20"
            />

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center p-6 sm:p-10 lg:p-14">
              {/* Left Copy & Sign-In Engagement CTAs */}
              <div className="lg:col-span-7 space-y-5 sm:space-y-6">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-[#C5A059]/40 backdrop-blur-xs">
                  <span className="text-[#E6C785] text-[10px] font-bold uppercase tracking-[0.24em]">
                    ✦ Holiday Edition · Season&apos;s Greetings
                  </span>
                </div>

                <div className="space-y-3">
                  <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-[1.08] text-white m-0">
                    Merry Christmas &amp;{' '}
                    <span className="italic font-normal text-[#E6C785]">
                      Happy New Year
                    </span>
                  </h2>
                  <p className="font-body text-sm sm:text-base text-neutral-300 max-w-xl leading-relaxed">
                    Wishing you a radiant holiday season from CRUSH CLOTHING.
                    Sign in or create your free Atelier account to unlock
                    upcoming VIP holiday offers, early festive drops &amp;
                    member-only perks.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  <Link
                    to="/account?tab=login"
                    className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-[#E6C785] text-[#1C1917] font-display text-xs font-bold uppercase tracking-[0.18em] hover:bg-[#F2D9A0] transition-colors shadow-lg"
                  >
                    <span>Sign In for Special Offers</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                  <Link
                    to="/account?tab=signup"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white/10 text-white border border-white/25 font-display text-xs font-semibold uppercase tracking-[0.16em] hover:bg-white/20 transition-colors"
                  >
                    <span>Create Free Account</span>
                  </Link>
                  <Link
                    to="/collections/dresses"
                    className="inline-flex items-center justify-center px-3 py-2 font-display text-[11px] uppercase tracking-[0.16em] text-[#E6C785] hover:text-white transition-colors"
                  >
                    Shop Festive Edit →
                  </Link>
                </div>

                <p className="font-display text-[10px] uppercase tracking-[0.18em] text-neutral-400">
                  Member Access · Early Drops · Priority Seasonal Perks
                </p>
              </div>

              {/* Right Visual Editorial Poster Card */}
              <div className="lg:col-span-5">
                {(() => {
                  const posterPiece =
                    heroProducts[1] || heroProducts[0] || loaderFlagship;
                  const posterImg = posterPiece?.featuredImage?.url;
                  return (
                    <Link
                      to={
                        posterPiece?.handle
                          ? `/products/${posterPiece.handle}`
                          : '/collections/dresses'
                      }
                      className="group block relative aspect-[4/5] sm:aspect-[16/10] lg:aspect-[4/4.3] rounded-2xl overflow-hidden border border-[#C5A059]/30 bg-black/30 shadow-2xl"
                    >
                      {posterImg ? (
                        <img
                          src={optimizeImageUrl(posterImg, 720)}
                          alt={
                            posterPiece?.title ||
                            'CRUSH CLOTHING Holiday Collection'
                          }
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#2A201B] to-[#131C16]" />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                      <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                        <div>
                          <span className="block font-display text-[10px] uppercase tracking-[0.22em] text-[#E6C785]">
                            Holiday Edit 2026
                          </span>
                          <span className="block font-editorial text-lg text-white leading-snug line-clamp-1">
                            {posterPiece?.title || 'Festive Evening Silhouettes'}
                          </span>
                        </div>
                        <span className="shrink-0 w-9 h-9 rounded-full bg-white/15 backdrop-blur-xs border border-white/25 flex items-center justify-center text-white text-sm group-hover:bg-[#E6C785] group-hover:text-[#1C1917] transition-colors">
                          →
                        </span>
                      </div>
                    </Link>
                  );
                })()}
              </div>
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
              View Full Catalog ({totalProductCount ?? products.length}) →
            </Link>
          </div>

          {/* Interactive Category Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 scrollbar-none">
            {[
              {id: 'all', label: `All Pieces (${totalProductCount ?? products.length})`},
              ...ATELIER_CATEGORIES.map((c) => ({
                id: c.id,
                label: `${c.shortTitle} (${categoryCounts?.[c.id] ?? products.filter((p: any) => matchesCategory(p, c.id)).length})`,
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
          <div className="mt-8 pt-6 border-t border-[#E7E0D6] flex flex-wrap items-center gap-2.5">
            <span className="font-display text-[10px] font-bold tracking-[0.22em] uppercase text-neutral-500 mr-1">
              Shop by Occasion &amp; Length:
            </span>
            {[
              {label: 'Wedding Guest Dresses', to: '/collections/wedding-guest'},
              {label: 'Maxi Dresses', to: '/collections/maxi-dresses'},
              {label: 'Midi Dresses', to: '/collections/midi-dresses'},
              {label: 'Mini Dresses', to: '/collections/mini-dresses'},
              {label: 'Two-Piece Sets', to: '/collections/sets'},
              {label: 'Cocktail & Party', to: '/collections/cocktail-party'},
              {label: 'Partywear', to: '/collections/partywear'},
              {label: 'Tops & Knitwear', to: '/collections/tops'},
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="px-3.5 py-1.5 rounded-full bg-[#FAF8F5] border border-[#E7E0D6] hover:border-[#1C1917] text-[#1C1917] font-display text-[11px] uppercase tracking-wider no-underline transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================
          3. THE LIVE FITTING STUDIO (MULTI-PIECE COLOR & GALLERY)
         ======================================================== */}
      {studioProduct && selectedColor && (
        <section
          className="py-16 sm:py-24 bg-[#FAF8F5] border-b border-[#E7E0D6]"
          aria-label="Runway Studio"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 sm:mb-10">
              <div className="space-y-2">
                <span className="font-display text-[10px] font-bold tracking-[0.28em] text-neutral-400 uppercase block">
                  Interactive Color Studio · Live Editions
                </span>
                <h2 className="font-editorial text-[1.85rem] sm:text-4xl lg:text-[2.75rem] text-[#1C1917] m-0 font-semibold tracking-tight leading-[1.12]">
                  {studioProduct.title}
                </h2>
              </div>
              <Link
                to={studioProductLink}
                className="font-display text-xs font-bold tracking-widest uppercase text-[#1C1917] hover:underline underline-offset-4 no-underline shrink-0"
              >
                Open Full Product Console →
              </Link>
            </div>

            {/* 4 Featured Studio Piece Tabs */}
            {studioProducts.length > 1 && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8 sm:mb-10">
                {studioProducts.map((piece: any, idx: number) => {
                  const isActive = idx === studioProductIndex;
                  return (
                    <button
                      key={piece.id}
                      type="button"
                      onClick={() => {
                        setStudioProductIndex(idx);
                        setStudioColorIndex(0);
                        setStudioGalleryUrl(null);
                      }}
                      className={`p-2.5 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                        isActive
                          ? 'bg-white border-[#1C1917] shadow-sm ring-1 ring-[#1C1917]'
                          : 'bg-white/60 border-[#E7E0D6] hover:bg-white hover:border-neutral-400'
                      }`}
                    >
                      {piece.featuredImage?.url && (
                        <div className="w-11 h-14 rounded-xl overflow-hidden bg-neutral-100 shrink-0 border border-[#E7E0D6]">
                          <img
                            src={optimizeImageUrl(piece.featuredImage.url, 160)}
                            alt={piece.title}
                            className="w-full h-full object-cover object-top"
                            loading="lazy"
                            decoding="async"
                          />
                        </div>
                      )}
                      <div className="min-w-0">
                        <span className="text-[9px] font-display uppercase tracking-widest text-neutral-400 font-bold block">
                          Look 0{idx + 1}
                        </span>
                        <span className="font-serif text-xs font-semibold text-[#1C1917] block line-clamp-2 leading-snug">
                          {piece.title}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              {/* Presentation Stage + 4-Photo Gallery Strip */}
              <div className="lg:col-span-7 space-y-3.5">
                <div className="relative aspect-[4/5] rounded-3xl overflow-hidden bg-neutral-100 border border-[#E7E0D6] shadow-xl">
                  {activeStudioImage && (
                    <img
                      src={optimizeImageUrl(activeStudioImage, 800)}
                      alt={selectedColor.alt}
                      className="w-full h-full object-cover object-top"
                      loading="lazy"
                      decoding="async"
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

                {studioGalleryImages.length > 1 && (
                  <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
                    {studioGalleryImages.map((imgUrl, idx) => {
                      const isActive = activeStudioImage === imgUrl;
                      return (
                        <button
                          key={imgUrl}
                          type="button"
                          onClick={() => setStudioGalleryUrl(imgUrl)}
                          className={`aspect-[3/4] rounded-xl overflow-hidden border transition-all cursor-pointer p-0 bg-neutral-100 ${
                            isActive
                              ? 'border-[#1C1917] ring-2 ring-[#1C1917] shadow-sm'
                              : 'border-[#E7E0D6] opacity-75 hover:opacity-100'
                          }`}
                          aria-label={`View angle ${idx + 1} of ${studioProduct.title}`}
                        >
                          <img
                            src={optimizeImageUrl(imgUrl, 240)}
                            alt={`${studioProduct.title} gallery view ${idx + 1}`}
                            className="w-full h-full object-cover object-top"
                            loading="lazy"
                            decoding="async"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Swatches & Direct Size Selection */}
              <div className="lg:col-span-5 space-y-6">
                {liveColorways.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-display uppercase tracking-widest text-neutral-500 font-semibold block">
                        Select Live Colorway
                      </span>
                      {liveColorways.length > 5 && (
                        <span className="text-[10px] font-display uppercase tracking-wider text-neutral-400">
                          Showing 5 of {liveColorways.length}
                        </span>
                      )}
                    </div>
                    <div className="space-y-2.5">
                      {liveColorways.slice(0, 5).map((c, idx) => {
                        const isSelected = studioColorIndex === idx;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setStudioColorIndex(idx);
                              setStudioGalleryUrl(null);
                            }}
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

                {studioSizes.length > 0 && (
                  <div className="p-5 rounded-2xl bg-white border border-[#E7E0D6] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-sm font-semibold text-[#1C1917]">
                        Quick Select Size
                      </span>
                      <Link
                        to={`/products/${studioProduct.handle}?openSizeAdvisor=true`}
                        className="text-[11px] font-display uppercase font-bold text-[#1C1917] hover:underline underline-offset-4"
                      >
                        Size Advisor →
                      </Link>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {studioSizes.map((size) => (
                        <Link
                          key={size}
                          to={`/products/${studioProduct.handle}?${
                            selectedColor.handleParam
                              ? `Color=${encodeURIComponent(selectedColor.handleParam)}&`
                              : ''
                          }Size=${encodeURIComponent(size)}`}
                          className="flex-1 min-w-[44px] py-2.5 rounded-xl border border-[#E7E0D6] text-center text-xs font-display font-semibold text-[#1C1917] hover:bg-[#1C1917] hover:text-white hover:border-[#1C1917] transition-colors no-underline"
                        >
                          {size}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Link
                    to={studioProductLink}
                    className="crush-btn crush-btn-primary w-full text-center"
                  >
                    <span className="truncate">
                      Shop This Piece · <Money data={selectedColor.price} />
                    </span>
                    <span className="group-hover-arrow shrink-0">→</span>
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
                Atelier Taxonomy · 6 Core Disciplines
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
                      src={optimizeImageUrl(cat.image, 800)}
                      alt={cat.title}
                      className="w-full h-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 opacity-85 group-hover:opacity-95"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#292524] via-[#1C1917] to-[#141210]" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

                  <div className="absolute top-5 left-5 right-5 flex items-center justify-between">
                    <span className="font-display text-xs font-bold tracking-widest text-white/80">
                      {`${cat.number} // ${cat.shortTitle}`}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-md text-[9px] font-display uppercase tracking-widest font-semibold text-white">
                      {cat.count > 0 ? `${cat.count} Live` : 'Arriving Soon'}
                    </span>
                  </div>

                  <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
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

                    {cat.previewImages?.length > 1 && (
                      <div className="hidden sm:flex items-center -space-x-2 shrink-0">
                        {cat.previewImages.map((thumbUrl: string) => (
                          <div
                            key={thumbUrl}
                            className="w-10 h-12 rounded-lg overflow-hidden border border-white/70 shadow-md bg-neutral-900"
                          >
                            <img
                              src={optimizeImageUrl(thumbUrl, 120)}
                              alt={cat.shortTitle}
                              className="w-full h-full object-cover object-top"
                              loading="lazy"
                              decoding="async"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
          <div className="mt-8 pt-6 border-t border-[#E7E0D6] flex flex-wrap items-center gap-2.5">
            <span className="font-display text-[10px] font-bold tracking-[0.22em] uppercase text-neutral-500 mr-1">
              Shop by Occasion &amp; Length:
            </span>
            {[
              {label: 'Wedding Guest Dresses', to: '/collections/wedding-guest'},
              {label: 'Maxi Dresses', to: '/collections/maxi-dresses'},
              {label: 'Midi Dresses', to: '/collections/midi-dresses'},
              {label: 'Mini Dresses', to: '/collections/mini-dresses'},
              {label: 'Two-Piece Sets', to: '/collections/sets'},
              {label: 'Cocktail & Party', to: '/collections/cocktail-party'},
              {label: 'Partywear', to: '/collections/partywear'},
              {label: 'Tops & Knitwear', to: '/collections/tops'},
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="px-3.5 py-1.5 rounded-full bg-[#FAF8F5] border border-[#E7E0D6] hover:border-[#1C1917] text-[#1C1917] font-display text-[11px] uppercase tracking-wider no-underline transition-colors"
              >
                {item.label}
              </Link>
            ))}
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

            {manifestoProducts.length > 0 && (
              <div className="lg:col-span-5">
                <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
                  {manifestoProducts.map((piece: any) => (
                    <Link
                      key={piece.id}
                      to={`/products/${piece.handle}`}
                      className="block relative aspect-[3/4] rounded-2xl overflow-hidden border border-white/15 shadow-xl bg-neutral-900 no-underline group"
                    >
                      {piece.featuredImage?.url && (
                        <img
                          src={optimizeImageUrl(piece.featuredImage.url, 480)}
                          alt={piece.title}
                          className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-700"
                          loading="lazy"
                          decoding="async"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent pointer-events-none" />
                      <div className="absolute bottom-3 left-3 right-3">
                        <p className="font-serif text-xs sm:text-sm text-white m-0 truncate">
                          {piece.title}
                        </p>
                        {piece.priceRange?.minVariantPrice && (
                          <span className="font-display text-[11px] font-semibold text-neutral-300 block mt-0.5">
                            <Money data={piece.priceRange.minVariantPrice} />
                          </span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="mt-8 pt-6 border-t border-[#E7E0D6] flex flex-wrap items-center gap-2.5">
            <span className="font-display text-[10px] font-bold tracking-[0.22em] uppercase text-neutral-500 mr-1">
              Shop by Occasion &amp; Length:
            </span>
            {[
              {label: 'Wedding Guest Dresses', to: '/collections/wedding-guest'},
              {label: 'Maxi Dresses', to: '/collections/maxi-dresses'},
              {label: 'Midi Dresses', to: '/collections/midi-dresses'},
              {label: 'Mini Dresses', to: '/collections/mini-dresses'},
              {label: 'Two-Piece Sets', to: '/collections/sets'},
              {label: 'Cocktail & Party', to: '/collections/cocktail-party'},
              {label: 'Partywear', to: '/collections/partywear'},
              {label: 'Tops & Knitwear', to: '/collections/tops'},
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="px-3.5 py-1.5 rounded-full bg-[#FAF8F5] border border-[#E7E0D6] hover:border-[#1C1917] text-[#1C1917] font-display text-[11px] uppercase tracking-wider no-underline transition-colors"
              >
                {item.label}
              </Link>
            ))}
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
                Shipping at checkout
              </span>
              <span className="font-body text-xs text-neutral-500">
                Based on address &amp; weight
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
                5–7 business day refund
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
          <div className="mt-8 pt-6 border-t border-[#E7E0D6] flex flex-wrap items-center gap-2.5">
            <span className="font-display text-[10px] font-bold tracking-[0.22em] uppercase text-neutral-500 mr-1">
              Shop by Occasion &amp; Length:
            </span>
            {[
              {label: 'Wedding Guest Dresses', to: '/collections/wedding-guest'},
              {label: 'Maxi Dresses', to: '/collections/maxi-dresses'},
              {label: 'Midi Dresses', to: '/collections/midi-dresses'},
              {label: 'Mini Dresses', to: '/collections/mini-dresses'},
              {label: 'Two-Piece Sets', to: '/collections/sets'},
              {label: 'Cocktail & Party', to: '/collections/cocktail-party'},
              {label: 'Partywear', to: '/collections/partywear'},
              {label: 'Tops & Knitwear', to: '/collections/tops'},
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="px-3.5 py-1.5 rounded-full bg-[#FAF8F5] border border-[#E7E0D6] hover:border-[#1C1917] text-[#1C1917] font-display text-[11px] uppercase tracking-wider no-underline transition-colors"
              >
                {item.label}
              </Link>
            ))}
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
    products(first: 20, sortKey: UPDATED_AT, reverse: true) {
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
        variants(first: 30) {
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
