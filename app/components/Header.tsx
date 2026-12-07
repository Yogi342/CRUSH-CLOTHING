import {Suspense, useState, useEffect, useRef} from 'react';
import {Await, NavLink, useAsyncValue, Link, Form, useLocation} from 'react-router';
import {
  type CartViewPayload,
  Money,
  useAnalytics,
  useOptimisticCart,
} from '@shopify/hydrogen';
import type {HeaderQuery, CartApiQueryFragment} from 'storefrontapi.generated';
import {useAside} from '~/components/Aside';
import {matchesCategory, resolveColorHex, resolveProductCategory} from '~/lib/catalog';

interface HeaderProps {
  header: HeaderQuery;
  cart: Promise<CartApiQueryFragment | null>;
  isLoggedIn: Promise<boolean>;
  customerName?: string | null;
  publicStoreDomain: string;
}

type Viewport = 'desktop' | 'mobile';

export const CURATED_NAV_LINKS = [
  {
    id: 'nav-new-in',
    title: 'New Arrivals',
    url: '/collections/all',
    tag: 'SS26 Capsule',
  },
  {
    id: 'nav-dresses',
    title: 'Dresses',
    url: '/collections/dresses',
    hasMega: 'dresses',
    tag: 'Signature Silhouettes',
  },
  {
    id: 'nav-sets',
    title: 'Sets & Co-ords',
    url: '/collections/sets',
    hasMega: 'sets',
    tag: 'Two-Piece & Cord Sets',
  },
  {
    id: 'nav-tops',
    title: 'Tops',
    url: '/collections/tops',
    tag: 'Shirting & Knits',
  },
  {
    id: 'nav-bottoms',
    title: 'Denim & Bottoms',
    url: '/collections/bottoms',
    tag: 'Jeans & Trousers',
  },
  {
    id: 'nav-beachwear',
    title: 'Beachwear',
    url: '/collections/beachwear',
    tag: 'Swim & Resort',
  },
  {
    id: 'nav-partywear',
    title: 'Party Wear',
    url: '/collections/partywear',
    tag: 'Evening & Cocktail',
  },
  {
    id: 'nav-collections',
    title: 'Collections',
    url: '/collections',
    hasMega: 'collections',
    tag: 'All Categories',
  },
  {
    id: 'nav-atelier',
    title: 'The Atelier',
    url: '/pages/about',
    hasMega: 'atelier',
    tag: 'Heritage & Craft',
  },
];

export function Header({
  header,
  isLoggedIn,
  customerName,
  cart,
  publicStoreDomain,
}: HeaderProps) {
  const {shop, menu, localization, featuredProducts, collections} = header;
  const liveProducts = featuredProducts?.nodes || [];
  const flagshipProduct = liveProducts[0] || null;
  const dressesSpotlight =
    liveProducts.find((p) => matchesCategory(p, 'dresses')) || flagshipProduct;
  const setsSpotlight =
    liveProducts.find((p) => matchesCategory(p, 'sets')) || null;
  const setsCollectionImage =
    collections?.nodes?.find((c) => c.handle === 'sets')?.image?.url || null;
  const fitAdvisorHref = flagshipProduct
    ? `/products/${flagshipProduct.handle}?openSizeAdvisor=true`
    : '/collections/all';
  const dressColorOptions =
    dressesSpotlight?.options?.find((opt) => /colou?r/i.test(opt.name))?.values ||
    [];
  const liveCategoryCounts = {
    dresses: liveProducts.filter((p) => matchesCategory(p, 'dresses')).length,
    sets: liveProducts.filter((p) => matchesCategory(p, 'sets')).length,
    tops: liveProducts.filter((p) => matchesCategory(p, 'tops')).length,
    bottoms: liveProducts.filter((p) => matchesCategory(p, 'bottoms')).length,
    beachwear: liveProducts.filter((p) => matchesCategory(p, 'beachwear')).length,
    partywear: liveProducts.filter((p) => matchesCategory(p, 'partywear')).length,
  };
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeMegaMenu, setActiveMegaMenu] = useState<string | null>(null);
  const megaMenuTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Smooth scroll listener for shrinking floating header effect
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll, {passive: true});
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleMouseEnterMega = (menuId: string) => {
    if (megaMenuTimeoutRef.current) {
      clearTimeout(megaMenuTimeoutRef.current);
    }
    setActiveMegaMenu(menuId);
  };

  const handleMouseLeaveMega = () => {
    megaMenuTimeoutRef.current = setTimeout(() => {
      setActiveMegaMenu(null);
    }, 200);
  };

  return (
    <div
      className={`crush-header-wrapper sticky top-0 z-40 transition-all duration-300 ${
        isScrolled
          ? 'bg-white/95 backdrop-blur-xl shadow-[0_4px_24px_rgba(0,0,0,0.05)] border-b border-neutral-100'
          : 'bg-white border-b border-neutral-100'
      }`}
      onMouseLeave={handleMouseLeaveMega}
    >
      {/* ========================================================
          SERENE LUXURY ANNOUNCEMENT BANNER
         ======================================================== */}
      {!announcementDismissed && (
        <div
          role="region"
          aria-label="Atelier Promotion"
          className="bg-[#141210] text-[#FAF8F5] py-2 px-3 sm:px-4 text-center text-[9px] sm:text-[11px] font-medium tracking-[0.12em] sm:tracking-[0.22em] uppercase relative flex items-center justify-between z-50 border-b border-white/10"
        >
          {/* Subtle Accent Tag */}
          <div className="hidden md:flex items-center gap-2 shrink-0 opacity-85 pl-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span className="text-[10px] font-display tracking-widest uppercase text-[#D6CEC2]">
              SS 2026
            </span>
          </div>

          {/* Centered Calm Luxury Banner */}
          <div className="flex-1 text-center font-display text-[9px] sm:text-[11px] tracking-[0.12em] sm:tracking-[0.2em] uppercase text-[#EFEAE2] leading-snug">
            <span>$5 FLAT-RATE SHIPPING ON ALL ORDERS</span>
            <span className="mx-2 sm:mx-3 text-neutral-500">·</span>
            <span>7-DAY ATELIER RETURNS</span>
          </div>

          {/* Dismiss button */}
          <button
            type="button"
            onClick={() => setAnnouncementDismissed(true)}
            aria-label="Dismiss announcement"
            className="text-[#B8AFA3] hover:text-white transition-opacity text-xs pl-2 pr-1 cursor-pointer shrink-0 bg-transparent border-0"
          >
            ✕
          </button>
        </div>
      )}

      {/* ========================================================
          TIER 1: ARCHITECTURAL BRAND MASTHEAD
         ======================================================== */}
      <header
        className={`crush-header relative z-30 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between transition-all duration-300 ${
          isScrolled ? 'h-14 sm:h-16' : 'h-16 sm:h-20'
        }`}
      >
        {/* Left: Mobile Toggle (on < md) + Bespoke Fit link (on >= md) */}
        <div className="flex items-center gap-3 sm:gap-4 flex-1 justify-start">
          <HeaderMenuMobileToggle />
          <div className="hidden md:flex items-center gap-2 text-neutral-600 font-display text-[11px] font-medium tracking-[0.18em] uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <Link
              to={fitAdvisorHref}
              className="hover:text-[#1C1917] transition-colors no-underline text-neutral-600 hover:underline underline-offset-4"
            >
              Atelier Fit Advisor
            </Link>
          </div>
        </div>

        {/* Center: Official Bold Brand Logo & Monogram */}
        <div className="crush-brand-logo flex flex-col items-center justify-center text-center px-2 shrink-0">
          <NavLink
            prefetch="intent"
            to="/"
            end
            className="group inline-flex items-center justify-center no-underline text-[#1C1917] focus-visible:outline-2 focus-visible:outline-[#1C1917] transition-transform active:scale-95"
            aria-label="CRUSH CLOTHING — Atelier Home"
          >
            <img
              src="/images/crush-logo.png"
              alt="CRUSH CLOTHING"
              className={`w-auto object-contain transition-all duration-300 ${
                isScrolled
                  ? 'h-6 sm:h-8'
                  : 'h-7 sm:h-10'
              }`}
              loading="eager"
            />
          </NavLink>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 sm:gap-3.5 lg:gap-4 flex-1 justify-end">
          <CurrencySelector
            localization={localization}
            onOpenChange={(open) => {
              if (open) setActiveMegaMenu(null);
            }}
          />
          <SearchToggle />

          <NavLink
            prefetch="intent"
            to="/account"
            className="hidden sm:inline-flex items-center gap-1.5 py-1.5 px-3 rounded-full text-neutral-700 hover:text-black hover:bg-neutral-100 transition-all no-underline text-[11px] font-display font-medium tracking-wider uppercase border border-transparent hover:border-neutral-200"
            aria-label="Account profile"
          >
            <svg
              width="15"
              height="15"
              className="w-3.5 h-3.5 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              viewBox="0 0 24 24"
              aria-hidden="true"
              style={{width: 15, height: 15, maxWidth: 15, maxHeight: 15}}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
            </svg>
            <Suspense fallback={<span className="hidden lg:inline">Account</span>}>
              <Await resolve={isLoggedIn}>
                {(loggedIn) => (
                  <span className="hidden lg:inline">
                    {loggedIn ? (
                      <span className="inline-flex items-center gap-1.5 text-neutral-900 font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span>{customerName || 'Account'}</span>
                      </span>
                    ) : (
                      'Sign In'
                    )}
                  </span>
                )}
              </Await>
            </Suspense>
          </NavLink>

          <CartToggle cart={cart} />
        </div>
      </header>

      {/* ========================================================
          TIER 2: DEDICATED PROMINENT LUXURY CATEGORY NAVBAR (Desktop only; mobile uses Hamburger drawer)
         ======================================================== */}
      <div className="relative z-20 hidden md:block border-t border-[#EAE4DB] bg-white/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav
            className="flex flex-wrap items-center justify-center gap-x-3 md:gap-x-3.5 lg:gap-x-4 xl:gap-x-6 2xl:gap-x-8 gap-y-1 py-2.5"
            role="navigation"
            aria-label="Main Store Navigation"
          >
            {CURATED_NAV_LINKS.map((item) => (
              <div
                key={item.id}
                className="relative py-1 shrink-0"
                onMouseEnter={() => item.hasMega && handleMouseEnterMega(item.hasMega)}
              >
                <NavLink
                  to={item.url}
                  className={({isActive}) =>
                    `group inline-flex items-center gap-1 font-display text-[10px] lg:text-[10.5px] xl:text-[11.5px] font-semibold tracking-[0.08em] lg:tracking-[0.11em] xl:tracking-[0.15em] uppercase whitespace-nowrap no-underline transition-all py-1 border-b-2 ${
                      isActive
                        ? 'border-neutral-900 text-neutral-900'
                        : 'border-transparent text-neutral-600 hover:text-neutral-900 hover:border-neutral-400'
                    }`
                  }
                >
                  <span>{item.title}</span>
                  {item.hasMega && (
                    <span className="text-[8px] opacity-40 group-hover:opacity-100 transition-opacity">▾</span>
                  )}
                </NavLink>
              </div>
            ))}
          </nav>
        </div>
      </div>

      {/* ========================================================
          INTERACTIVE MEGA-MENU PANELS (Collections, Dresses & The Atelier)
         ======================================================== */}
      {activeMegaMenu === 'dresses' && (
        <div
          className="absolute top-full inset-x-0 bg-white/98 backdrop-blur-2xl border-b border-neutral-200 shadow-2xl py-8 px-6 animate-mega-menu z-20"
          onMouseEnter={() => handleMouseEnterMega('dresses')}
          onMouseLeave={handleMouseLeaveMega}
        >
          <div className="max-w-7xl mx-auto grid grid-cols-12 gap-8 items-center">
            {/* Column 1: Curated Dresses Categories */}
            <div className="col-span-4 space-y-3">
              <span className="font-display text-[10px] font-bold tracking-[0.25em] uppercase text-neutral-400 block">
                Dresses & Gowns Collection
              </span>
              <ul className="space-y-2.5 font-display text-xs uppercase tracking-wider list-none p-0 m-0">
                <li>
                  <Link
                    to="/collections/dresses"
                    onClick={() => setActiveMegaMenu(null)}
                    className="text-neutral-900 hover:text-black font-semibold flex items-center justify-between no-underline transition-transform hover:translate-x-1"
                  >
                    <span>All Dresses ({liveCategoryCounts.dresses})</span>
                    <span className="text-[10px] text-neutral-400">→</span>
                  </Link>
                </li>
                {dressesSpotlight &&
                  dressColorOptions.slice(0, 4).map((colorName) => (
                    <li key={colorName}>
                      <Link
                        to={`/products/${dressesSpotlight.handle}?Color=${encodeURIComponent(colorName)}`}
                        onClick={() => setActiveMegaMenu(null)}
                        className="text-neutral-600 hover:text-black no-underline transition-transform hover:translate-x-1 flex items-center justify-between"
                      >
                        <span>{colorName}</span>
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-neutral-300"
                          style={{backgroundColor: resolveColorHex(colorName)}}
                        />
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>

            {/* Column 2: Size & Fit Advisor */}
            <div className="col-span-4 space-y-3 border-l border-neutral-100 pl-8">
              <span className="font-display text-[10px] font-bold tracking-[0.25em] uppercase text-neutral-400 block">
                Atelier Fit & Tailoring
              </span>
              <p className="font-body text-xs text-neutral-600 leading-relaxed m-0">
                Use our interactive Size Advisor for personalized garment measurements and exact fit guidance across all silhouettes.
              </p>
              <div className="pt-2">
                <Link
                  to={
                    dressesSpotlight
                      ? `/products/${dressesSpotlight.handle}?openSizeAdvisor=true`
                      : '/collections/dresses'
                  }
                  onClick={() => setActiveMegaMenu(null)}
                  className="crush-btn crush-btn-primary !py-2.5 !px-5 !text-[11px]"
                >
                  <span>Interactive Size Advisor →</span>
                </Link>
              </div>
            </div>

            {/* Column 3: Live Dress Spotlight Card */}
            <div className="col-span-4 bg-neutral-50 rounded-xl border border-neutral-200/80 p-4 shadow-sm flex gap-4 items-center">
              {dressesSpotlight?.featuredImage?.url ? (
                <div className="w-20 aspect-[3/4] overflow-hidden rounded-lg bg-neutral-200 shrink-0 border border-neutral-200">
                  <img
                    src={dressesSpotlight.featuredImage.url}
                    alt={dressesSpotlight.featuredImage.altText || dressesSpotlight.title}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              ) : (
                <div className="w-20 aspect-[3/4] rounded-lg bg-[#F5F1EB] shrink-0 border border-[#E7E0D6] flex items-center justify-center font-display text-[9px] uppercase tracking-widest text-[#78716C] text-center p-2">
                  Dresses
                </div>
              )}
              <div className="space-y-1 min-w-0">
                <span className="font-display text-[9px] font-bold tracking-widest uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 inline-block">
                  {dressesSpotlight ? 'Live In Store' : 'Collection'}
                </span>
                <h4 className="font-serif text-sm font-semibold text-neutral-900 m-0 truncate">
                  {dressesSpotlight?.title || 'Dresses & Gowns'}
                </h4>
                <div className="font-body text-xs text-neutral-600 m-0 font-semibold">
                  {dressesSpotlight?.priceRange?.minVariantPrice ? (
                    <Money data={dressesSpotlight.priceRange.minVariantPrice} />
                  ) : (
                    'Explore Dresses'
                  )}
                </div>
                <Link
                  to={
                    dressesSpotlight
                      ? `/products/${dressesSpotlight.handle}`
                      : '/collections/dresses'
                  }
                  onClick={() => setActiveMegaMenu(null)}
                  className="inline-block font-display text-[10px] font-bold tracking-widest uppercase text-neutral-900 underline underline-offset-4 pt-1"
                >
                  View Details →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeMegaMenu === 'sets' && (
        <div
          className="absolute top-full inset-x-0 bg-white/98 backdrop-blur-2xl border-b border-neutral-200 shadow-2xl py-8 px-6 animate-mega-menu z-20"
          onMouseEnter={() => handleMouseEnterMega('sets')}
          onMouseLeave={handleMouseLeaveMega}
        >
          <div className="max-w-7xl mx-auto grid grid-cols-12 gap-8 items-center">
            {/* Column 1: Sets & Co-ords Breakdown */}
            <div className="col-span-4 space-y-3">
              <span className="font-display text-[10px] font-bold tracking-[0.25em] uppercase text-neutral-400 block">
                Matching Sets & Co-ords
              </span>
              <ul className="space-y-2.5 font-display text-xs uppercase tracking-wider list-none p-0 m-0">
                <li>
                  <Link
                    to="/collections/sets"
                    onClick={() => setActiveMegaMenu(null)}
                    className="text-neutral-900 hover:text-black font-semibold flex items-center justify-between no-underline transition-transform hover:translate-x-1"
                  >
                    <span>All Sets & Co-ords ({liveCategoryCounts.sets})</span>
                    <span className="text-[10px] text-neutral-400">→</span>
                  </Link>
                </li>
                <li>
                  <Link
                    to="/collections/all?category=sets"
                    onClick={() => setActiveMegaMenu(null)}
                    className="text-neutral-600 hover:text-black no-underline transition-transform hover:translate-x-1 block"
                  >
                    Two-Piece Matching Sets
                  </Link>
                </li>
                <li>
                  <Link
                    to="/collections/all"
                    onClick={() => setActiveMegaMenu(null)}
                    className="text-neutral-600 hover:text-black no-underline transition-transform hover:translate-x-1 block"
                  >
                    Browse Full Catalog
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 2: Architectural Co-ords Philosophy */}
            <div className="col-span-4 space-y-3 border-l border-neutral-100 pl-8">
              <span className="font-display text-[10px] font-bold tracking-[0.25em] uppercase text-neutral-400 block">
                Atelier Co-ord Design
              </span>
              <p className="font-body text-xs text-neutral-600 leading-relaxed m-0">
                Effortless coordination engineered with balanced proportions, natural fibers, and relaxed modern tailoring.
              </p>
              <div className="pt-2">
                <Link
                  to="/collections/sets"
                  onClick={() => setActiveMegaMenu(null)}
                  className="crush-btn crush-btn-primary !py-2.5 !px-5 !text-[11px]"
                >
                  <span>Explore Sets Capsule →</span>
                </Link>
              </div>
            </div>

            {/* Column 3: Live Sets Preview */}
            <div className="col-span-4 bg-neutral-50 rounded-xl border border-neutral-200/80 p-4 shadow-sm flex gap-4 items-center">
              {(setsSpotlight?.featuredImage?.url || setsCollectionImage) ? (
                <div className="w-20 aspect-[3/4] overflow-hidden rounded-lg bg-neutral-200 shrink-0 border border-neutral-200">
                  <img
                    src={setsSpotlight?.featuredImage?.url || setsCollectionImage || ''}
                    alt={setsSpotlight?.title || 'Sets & Co-ords'}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              ) : (
                <div className="w-20 aspect-[3/4] rounded-lg bg-[#1C1917] text-[#FAF8F5] shrink-0 flex items-center justify-center font-display text-[9px] uppercase tracking-widest text-center p-2">
                  Sets Capsule
                </div>
              )}
              <div className="space-y-1 min-w-0">
                <span className="font-display text-[9px] font-bold tracking-widest uppercase text-neutral-500 block">
                  {setsSpotlight ? 'Live In Store' : 'Category Capsule'}
                </span>
                <h4 className="font-serif text-sm font-semibold text-neutral-900 m-0 truncate">
                  {setsSpotlight?.title || 'Sets & Co-ords'}
                </h4>
                <div className="font-body text-xs text-neutral-500 m-0">
                  {setsSpotlight?.priceRange?.minVariantPrice ? (
                    <Money data={setsSpotlight.priceRange.minVariantPrice} />
                  ) : (
                    'New Drop Launching'
                  )}
                </div>
                <Link
                  to={
                    setsSpotlight
                      ? `/products/${setsSpotlight.handle}`
                      : '/collections/sets'
                  }
                  onClick={() => setActiveMegaMenu(null)}
                  className="inline-block font-display text-[10px] font-bold tracking-widest uppercase text-neutral-900 underline underline-offset-4 pt-1"
                >
                  {setsSpotlight ? 'View Piece →' : 'View Category →'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeMegaMenu === 'collections' && (
        <div
          className="absolute top-full inset-x-0 bg-white/98 backdrop-blur-2xl border-b border-neutral-200 shadow-2xl py-8 px-6 animate-mega-menu z-20"
          onMouseEnter={() => handleMouseEnterMega('collections')}
          onMouseLeave={handleMouseLeaveMega}
        >
          <div className="max-w-7xl mx-auto grid grid-cols-12 gap-8">
            {/* Column 1: Ready-To-Wear Categories */}
            <div className="col-span-3 space-y-3">
              <span className="font-display text-[10px] font-bold tracking-[0.25em] uppercase text-neutral-400 block">
                Product Categories
              </span>
              <ul className="space-y-2.5 font-display text-xs uppercase tracking-wider list-none p-0 m-0">
                <li>
                  <Link
                    to="/collections/all"
                    onClick={() => setActiveMegaMenu(null)}
                    className="text-neutral-900 hover:text-black font-semibold flex items-center justify-between no-underline transition-transform hover:translate-x-1"
                  >
                    <span>All Collections ({liveProducts.length})</span>
                    <span className="text-[10px] text-neutral-400">→</span>
                  </Link>
                </li>
                {[
                  {label: 'Dresses', url: '/collections/dresses', count: liveCategoryCounts.dresses},
                  {label: 'Sets & Co-ords', url: '/collections/sets', count: liveCategoryCounts.sets},
                  {label: 'Tops & Knitwear', url: '/collections/tops', count: liveCategoryCounts.tops},
                  {label: 'Denim & Bottoms', url: '/collections/bottoms', count: liveCategoryCounts.bottoms},
                  {label: 'Beachwear & Swim', url: '/collections/beachwear', count: liveCategoryCounts.beachwear},
                  {label: 'Party Wear', url: '/collections/partywear', count: liveCategoryCounts.partywear},
                ].map((cat) => (
                  <li key={cat.url}>
                    <Link
                      to={cat.url}
                      onClick={() => setActiveMegaMenu(null)}
                      className="text-neutral-700 hover:text-black font-medium flex items-center justify-between no-underline transition-transform hover:translate-x-1"
                    >
                      <span>{cat.label}</span>
                      {cat.count > 0 && (
                        <span className="text-[9px] bg-neutral-100 text-neutral-700 px-1.5 py-0.5 rounded font-mono">
                          {cat.count}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 2: Curated Edits */}
            <div className="col-span-4 space-y-3 border-l border-neutral-100 pl-8">
              <span className="font-display text-[10px] font-bold tracking-[0.25em] uppercase text-neutral-400 block">
                Atelier Services
              </span>
              <ul className="space-y-2.5 font-display text-xs uppercase tracking-wider list-none p-0 m-0">
                <li>
                  <Link
                    to={fitAdvisorHref}
                    onClick={() => setActiveMegaMenu(null)}
                    className="text-neutral-900 hover:text-black font-medium flex items-center justify-between no-underline transition-transform hover:translate-x-1"
                  >
                    <span>Interactive Size Advisor</span>
                    <span className="text-[10px] text-neutral-400">→</span>
                  </Link>
                </li>
                <li>
                  <Link
                    to="/collections"
                    onClick={() => setActiveMegaMenu(null)}
                    className="text-neutral-600 hover:text-black no-underline transition-transform hover:translate-x-1 block"
                  >
                    Category Directory · Live Catalog
                  </Link>
                </li>
                <li>
                  <Link
                    to="/policies/shipping-policy"
                    onClick={() => setActiveMegaMenu(null)}
                    className="text-neutral-600 hover:text-black no-underline transition-transform hover:translate-x-1 block"
                  >
                    $5 Flat-Rate Shipping
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 3: Live Atelier Spotlight Card */}
            <div className="col-span-5 bg-neutral-50 rounded-xl border border-neutral-200/80 p-4 shadow-sm flex gap-4 items-center">
              {flagshipProduct?.featuredImage?.url ? (
                <div className="w-24 aspect-[3/4] overflow-hidden rounded-lg bg-neutral-200 shrink-0 border border-neutral-200">
                  <img
                    src={flagshipProduct.featuredImage.url}
                    alt={flagshipProduct.featuredImage.altText || flagshipProduct.title}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              ) : null}
              <div className="space-y-1.5 min-w-0">
                <span className="font-display text-[9px] font-bold tracking-widest uppercase text-neutral-500 block">
                  Featured Live Piece
                </span>
                <h4 className="font-serif text-base text-neutral-900 m-0 truncate">
                  {flagshipProduct?.title || 'CRUSH Atelier Catalog'}
                </h4>
                <p className="font-body text-xs text-neutral-600 m-0">
                  {resolveProductCategory(flagshipProduct)?.title ||
                    flagshipProduct?.productType ||
                    'Contemporary Women’s Wear'}
                </p>
                <Link
                  to={
                    flagshipProduct
                      ? `/products/${flagshipProduct.handle}`
                      : '/collections/all'
                  }
                  onClick={() => setActiveMegaMenu(null)}
                  className="inline-flex items-center gap-1.5 font-display text-[10px] font-bold tracking-widest uppercase text-neutral-900 underline underline-offset-4 pt-1"
                >
                  <span>Discover Piece</span>
                  {flagshipProduct?.priceRange?.minVariantPrice && (
                    <>
                      <span>•</span>
                      <Money data={flagshipProduct.priceRange.minVariantPrice} />
                    </>
                  )}
                  <span>→</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeMegaMenu === 'atelier' && (
        <div
          className="absolute top-full inset-x-0 bg-white/98 backdrop-blur-2xl border-b border-neutral-200 shadow-2xl py-8 px-6 animate-mega-menu z-20"
          onMouseEnter={() => handleMouseEnterMega('atelier')}
          onMouseLeave={handleMouseLeaveMega}
        >
          <div className="max-w-5xl mx-auto grid grid-cols-12 gap-8 items-center">
            <div className="col-span-7 space-y-3">
              <span className="font-display text-[10px] font-bold tracking-[0.25em] uppercase text-neutral-400 block">
                The CRUSH Philosophy
              </span>
              <h3 className="font-serif text-3xl text-neutral-900 m-0 leading-tight">
                Contemporary Women&apos;s Luxury Founded On Artisanal Craftsmanship
              </h3>
              <p className="font-body text-xs sm:text-sm text-neutral-600 leading-relaxed m-0">
                We design timeless pieces sculpted with refined textiles and tailored seams. Each garment balances effortless comfort with architectural elegance.
              </p>
            </div>
            <div className="col-span-5 space-y-2 border-l border-neutral-100 pl-8 font-display text-xs uppercase tracking-wider">
              <Link
                to={fitAdvisorHref}
                onClick={() => setActiveMegaMenu(null)}
                className="block p-3.5 bg-neutral-50 rounded-lg border border-neutral-200 hover:border-black no-underline text-neutral-900 transition-colors shadow-xs"
              >
                <span className="font-bold block">Interactive Size Advisor</span>
                <span className="text-[10px] text-neutral-500 normal-case font-body">Find your bespoke tailored fit</span>
              </Link>
              <Link
                to="/policies/shipping-policy"
                onClick={() => setActiveMegaMenu(null)}
                className="block p-3.5 bg-neutral-50 rounded-lg border border-neutral-200 hover:border-black no-underline text-neutral-900 transition-colors shadow-xs"
              >
                <span className="font-bold block">$5 Flat-Rate Shipping</span>
                <span className="text-[10px] text-neutral-500 normal-case font-body">All orders · 24h atelier dispatch</span>
              </Link>
              <Link
                to="/contact"
                onClick={() => setActiveMegaMenu(null)}
                className="block p-3.5 bg-neutral-900 rounded-lg border border-neutral-900 hover:bg-black no-underline text-white transition-colors shadow-xs"
              >
                <span className="font-bold block">Contact Us · Concierge</span>
                <span className="text-[10px] text-neutral-300 normal-case font-body">Orders, sizing &amp; 7-day returns</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function HeaderMenu({
  menu,
  primaryDomainUrl,
  viewport,
  publicStoreDomain,
  onHoverMega,
  activeMega,
  isLoggedIn,
  customerName,
  localization,
  featuredProducts,
}: {
  menu: HeaderProps['header']['menu'];
  primaryDomainUrl: string;
  viewport: Viewport;
  publicStoreDomain: HeaderProps['publicStoreDomain'];
  onHoverMega?: (menuId: string) => void;
  activeMega?: string | null;
  isLoggedIn?: Promise<boolean>;
  customerName?: string | null;
  localization?: HeaderProps['header']['localization'];
  featuredProducts?: HeaderProps['header']['featuredProducts'];
}) {
  const {close, open} = useAside();
  const location = useLocation();
  const redirectTo = `${location.pathname}${location.search}`;
  const activeCountry = localization?.country;
  const availableCountries = getSortedCountries(
    localization?.availableCountries,
    activeCountry?.isoCode,
  );
  const flagshipProduct = featuredProducts?.nodes?.[0] || null;
  const mobileFitAdvisorHref = flagshipProduct
    ? `/products/${flagshipProduct.handle}?openSizeAdvisor=true`
    : '/collections/all';

  if (viewport === 'desktop') {
    return (
      <nav
        className="hidden md:flex items-center gap-6 lg:gap-8"
        role="navigation"
        aria-label="Main Navigation"
      >
        {CURATED_NAV_LINKS.map((item) => {
          return (
            <div
              key={item.id}
              className="relative py-2"
              onMouseEnter={() => item.hasMega && onHoverMega && onHoverMega(item.hasMega)}
            >
              <NavLink
                to={item.url}
                className={({isActive}) =>
                  `group inline-flex items-center font-display text-[12px] font-medium tracking-[0.18em] uppercase no-underline transition-all nav-link-classic py-0.5 ${
                    isActive
                      ? 'text-neutral-900 active font-semibold'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`
                }
              >
                <span>{item.title}</span>
              </NavLink>
            </div>
          );
        })}
      </nav>
    );
  }

  // Mobile Drawer Navigation
  return (
    <nav
      className="crush-mobile-nav flex flex-col space-y-5 p-3.5 sm:p-5 pb-8"
      role="navigation"
      aria-label="Mobile Navigation"
    >
      {/* Quick Search Button inside Mobile Menu */}
      <button
        type="button"
        onClick={() => open('search')}
        className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-[#FAF8F5] border border-[#E7E0D6] text-left text-[#78716C] hover:border-[#1C1917] hover:text-[#1C1917] transition-colors cursor-pointer min-h-[46px]"
        aria-label="Search store catalog"
      >
        <span className="flex items-center gap-2.5 text-xs font-body">
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="w-4 h-4 shrink-0"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <line x1="16" y1="16" x2="21" y2="21" />
          </svg>
          <span>Search dresses, sets, tops...</span>
        </span>
        <span className="font-display text-[10px] font-semibold uppercase tracking-widest text-[#1C1917]">
          Find
        </span>
      </button>

      {/* Editorial Promo Card with Live Featured Product */}
      <Link
        to={flagshipProduct ? `/products/${flagshipProduct.handle}` : '/collections/all'}
        onClick={close}
        className="block relative rounded-2xl overflow-hidden bg-neutral-950 text-white p-3.5 no-underline shadow-md group border border-neutral-800 hover:border-neutral-700 transition-all"
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-[9px] font-display uppercase tracking-[0.25em] text-emerald-400 font-bold bg-emerald-950/80 px-2.5 py-0.5 rounded-full border border-emerald-800/60">
            Live Atelier Drop
          </span>
          <span className="text-xs text-neutral-400 group-hover:text-white transition-colors">
            Explore →
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h4 className="font-serif text-base font-normal text-white m-0 tracking-wide truncate">
              {flagshipProduct?.title || 'CRUSH Atelier Catalog'}
            </h4>
            <div className="font-body text-[11px] text-neutral-400 m-0 mt-0.5 line-clamp-1">
              {flagshipProduct?.priceRange?.minVariantPrice ? (
                <Money data={flagshipProduct.priceRange.minVariantPrice} />
              ) : (
                'Explore all live silhouettes.'
              )}
            </div>
          </div>
          {flagshipProduct?.featuredImage?.url && (
            <div className="w-12 h-14 rounded-lg overflow-hidden shrink-0 border border-neutral-800 bg-neutral-900 shadow-xs">
              <img
                src={flagshipProduct.featuredImage.url}
                alt={flagshipProduct.featuredImage.altText || flagshipProduct.title}
                className="w-full h-full object-cover object-top"
              />
            </div>
          )}
        </div>
      </Link>

      {/* Primary Collections & Edits */}
      <div className="space-y-1">
        <span className="font-display text-[9px] font-bold tracking-[0.3em] uppercase text-neutral-400 block mb-1.5 px-1">
          Collections & Edits
        </span>

        <NavLink
          end
          onClick={close}
          prefetch="intent"
          to="/"
          className="flex items-center justify-between py-3 px-3.5 rounded-xl font-display text-sm font-semibold tracking-widest uppercase text-neutral-900 no-underline hover:bg-neutral-100 min-h-[46px] transition-colors"
        >
          <span>Atelier Home</span>
          <span className="text-xs text-neutral-400">Overview</span>
        </NavLink>

        {CURATED_NAV_LINKS.map((item) => (
          <NavLink
            key={item.id}
            end
            onClick={close}
            prefetch="intent"
            to={item.url}
            className="flex items-center justify-between py-3 px-3.5 rounded-xl font-display text-sm font-semibold tracking-widest uppercase text-neutral-900 no-underline hover:bg-neutral-100 min-h-[46px] transition-colors group"
          >
            <span>{item.title}</span>
            <span className="text-[11px] font-body normal-case text-neutral-500 group-hover:text-neutral-900 transition-colors">
              {item.tag} →
            </span>
          </NavLink>
        ))}
      </div>

      {/* Smart Size Advisor Card */}
      <Link
        to={mobileFitAdvisorHref}
        onClick={close}
        className="block p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50 via-emerald-50/50 to-white border border-emerald-200/80 no-underline shadow-xs hover:border-emerald-300 transition-all"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-emerald-800 text-white flex items-center justify-center text-xs font-bold shrink-0">
              ✦
            </span>
            <div>
              <span className="font-display text-xs font-bold uppercase tracking-wider text-emerald-950 block">
                Smart Size Advisor
              </span>
              <span className="font-body text-[11px] text-emerald-800">
                Calculate your exact fit in 30s
              </span>
            </div>
          </div>
          <span className="font-display text-[10px] font-bold uppercase tracking-wider text-emerald-900 bg-white px-2.5 py-1 rounded-full border border-emerald-200 shrink-0">
            Start →
          </span>
        </div>
      </Link>

      {/* VIP Client Account - High Contrast Crisp Styling */}
      <div>
        <NavLink
          to="/account"
          onClick={close}
          className="flex items-center justify-between py-3.5 px-4 rounded-xl font-display text-xs font-semibold tracking-widest uppercase no-underline shadow-md hover:shadow-lg active:scale-[0.98] transition-all duration-200 min-h-[48px]"
          style={{backgroundColor: '#111827', color: '#ffffff'}}
        >
          <div className="flex items-center gap-2.5" style={{color: '#ffffff'}}>
            <svg
              width="16"
              height="16"
              className="w-4 h-4 shrink-0"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.8"
              viewBox="0 0 24 24"
              style={{width: 16, height: 16, maxWidth: 16, maxHeight: 16, color: '#ffffff'}}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
            </svg>
            <span style={{color: '#ffffff', fontWeight: 600}}>VIP Client Account</span>
          </div>
          {isLoggedIn ? (
            <Suspense fallback={<span className="text-[10px] font-semibold" style={{color: '#e5e7eb'}}>Portal →</span>}>
              <Await resolve={isLoggedIn}>
                {(loggedIn) => (
                  <span className="text-[10px] font-semibold" style={{color: loggedIn ? '#34d399' : '#e5e7eb'}}>
                    {loggedIn ? `● ${customerName || 'Account'} →` : 'Sign In →'}
                  </span>
                )}
              </Await>
            </Suspense>
          ) : (
            <span className="text-[10px] font-semibold" style={{color: '#e5e7eb'}}>Sign In →</span>
          )}
        </NavLink>
      </div>

      {/* Atelier Client Services & Guarantees */}
      <div className="pt-2 border-t border-neutral-100 space-y-2 text-xs font-display uppercase tracking-wider text-neutral-500">
        <span className="text-[9px] font-bold tracking-[0.3em] uppercase text-neutral-400 block px-1">
          Client Services
        </span>
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <Link
            to="/policies/shipping-policy"
            onClick={close}
            className="p-2.5 rounded-lg bg-neutral-50 hover:bg-neutral-100 text-neutral-700 no-underline transition-colors block"
          >
            <span className="font-semibold block">Flat-Rate Shipping</span>
            <span className="text-[9px] font-body normal-case text-neutral-400">$5.00 on all orders</span>
          </Link>
          <Link
            to="/policies/refund-policy"
            onClick={close}
            className="p-2.5 rounded-lg bg-neutral-50 hover:bg-neutral-100 text-neutral-700 no-underline transition-colors block"
          >
            <span className="font-semibold block">7-Day Returns</span>
            <span className="text-[9px] font-body normal-case text-neutral-400">5–7 day refund window</span>
          </Link>
          <Link
            to="/contact"
            onClick={close}
            className="col-span-2 p-2.5 rounded-lg bg-neutral-900 hover:bg-black text-white no-underline transition-colors flex items-center justify-between"
          >
            <span>
              <span className="font-semibold block">Contact Us</span>
              <span className="text-[9px] font-body normal-case text-neutral-300">Client Care &amp; Order Support</span>
            </span>
            <span>→</span>
          </Link>
        </div>
      </div>

      {/* Region & Currency */}
      <div className="pt-2 border-t border-neutral-100">
        <span className="font-display text-[9px] font-bold tracking-[0.3em] uppercase text-neutral-400 block mb-2 px-1">
          Region & Currency
        </span>
        <div className="flex items-center gap-1.5 flex-wrap">
          {availableCountries.map((countryOption) => {
            const isActive =
              (activeCountry?.isoCode || 'US') === countryOption.isoCode;
            return (
              <Form
                key={countryOption.isoCode}
                method="post"
                action="/locale"
                onSubmit={close}
              >
                <input type="hidden" name="country" value={countryOption.isoCode} />
                <input type="hidden" name="redirectTo" value={redirectTo} />
                <button
                  type="submit"
                  className={`px-3 py-1.5 min-h-[36px] rounded-full font-display text-[10px] uppercase font-semibold tracking-wider transition-colors cursor-pointer border ${
                    isActive
                      ? 'bg-[#1C1917] text-white border-[#1C1917]'
                      : 'bg-[#FAF8F5] text-neutral-700 border-[#E7E0D6] hover:border-[#1C1917]'
                  }`}
                >
                  {countryOption.isoCode} · {countryOption.currency.isoCode} ({countryOption.currency.symbol})
                </button>
              </Form>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

function HeaderMenuMobileToggle() {
  const {open} = useAside();
  return (
    <button
      type="button"
      className="md:hidden flex items-center gap-2 min-h-[44px] py-2 px-3 -ml-2 text-neutral-900 rounded-full hover:bg-neutral-100 active:bg-neutral-200 transition-colors cursor-pointer group"
      onClick={() => open('mobile')}
      aria-label="Open mobile navigation menu"
    >
      <div className="w-5 h-3.5 flex flex-col justify-between shrink-0">
        <span className="w-5 h-0.5 bg-neutral-900 group-hover:w-4 transition-all duration-300" />
        <span className="w-3.5 h-0.5 bg-neutral-900 group-hover:w-5 transition-all duration-300" />
        <span className="w-5 h-0.5 bg-neutral-900 transition-all duration-300" />
      </div>
      <span className="font-display text-[11px] font-bold tracking-[0.2em] uppercase text-neutral-900 select-none">
        Menu
      </span>
    </button>
  );
}

function SearchToggle() {
  const {open} = useAside();
  return (
    <button
      type="button"
      className="min-w-[40px] min-h-[40px] w-10 h-10 rounded-full text-neutral-700 hover:text-black hover:bg-neutral-100 active:bg-neutral-200 transition-all cursor-pointer flex items-center justify-center"
      onClick={() => open('search')}
      aria-label="Open search drawer"
    >
      <svg
        width="16"
        height="16"
        className="w-4 h-4 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        viewBox="0 0 24 24"
        aria-hidden="true"
        style={{width: 16, height: 16, maxWidth: 16, maxHeight: 16}}
      >
        <circle cx="11" cy="11" r="7" />
        <line x1="16" y1="16" x2="21" y2="21" />
      </svg>
    </button>
  );
}

function CartBadge({count}: {count: number}) {
  const {open} = useAside();
  const {publish, shop, cart, prevCart} = useAnalytics();

  return (
    <button
      type="button"
      className="inline-flex items-center gap-1.5 sm:gap-2.5 px-3 py-1.5 sm:px-4 sm:py-2 bg-[#1C1917] hover:bg-[#322C28] hover:shadow-md text-white rounded-full cursor-pointer shadow-xs transition-all duration-200 active:scale-95 group border border-[#1C1917]"
      onClick={(e) => {
        e.preventDefault();
        open('cart');
        publish('cart_viewed', {
          cart,
          prevCart,
          shop,
          url: window.location.href || '',
        } as CartViewPayload);
      }}
      aria-label={`Shopping Bag with ${count} items`}
    >
      {/* Artisanal Luxury Shopping Tote Icon */}
      <svg
        width="14"
        height="14"
        className="w-3.5 h-3.5 shrink-0 transition-transform group-hover:scale-110"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        viewBox="0 0 24 24"
        aria-hidden="true"
        style={{width: 14, height: 14, maxWidth: 14, maxHeight: 14}}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25c-.669 0-1.189-.578-1.119-1.243l1.263-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
      </svg>
      <span className="hidden xs:inline sm:inline font-display text-[11px] font-semibold tracking-[0.18em] uppercase">
        Bag
      </span>
      <span className="w-5 h-5 rounded-full bg-white text-neutral-900 font-display text-[10px] font-bold flex items-center justify-center shrink-0 shadow-xs">
        {count}
      </span>
    </button>
  );
}

function CartToggle({cart}: Pick<HeaderProps, 'cart'>) {
  return (
    <Suspense fallback={<CartBadge count={0} />}>
      <Await resolve={cart}>
        <CartBanner />
      </Await>
    </Suspense>
  );
}

function CartBanner() {
  const originalCart = useAsyncValue() as CartApiQueryFragment | null;
  const cart = useOptimisticCart(originalCart);
  return <CartBadge count={cart?.totalQuantity ?? 0} />;
}

type LocalizationCountryOption = NonNullable<
  HeaderProps['header']['localization']
>['availableCountries'][number];

function getSortedCountries(
  availableCountries?: LocalizationCountryOption[] | null,
  activeIsoCode?: string,
): LocalizationCountryOption[] {
  const list =
    availableCountries && availableCountries.length > 0
      ? [...availableCountries]
      : [
          {
            isoCode: 'US' as const,
            name: 'United States',
            currency: {isoCode: 'USD' as const, name: 'US Dollar', symbol: '$'},
          },
        ];

  return list.sort((a, b) => {
    if (a.isoCode === activeIsoCode) return -1;
    if (b.isoCode === activeIsoCode) return 1;
    if (a.isoCode === 'US') return -1;
    if (b.isoCode === 'US') return 1;
    return a.name.localeCompare(b.name);
  });
}

function CurrencySelector({
  localization,
  onOpenChange,
}: {
  localization?: HeaderProps['header']['localization'];
  onOpenChange?: (open: boolean) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const redirectTo = `${location.pathname}${location.search}`;

  const activeCountry = localization?.country;
  const activeCurrencyCode = activeCountry?.currency?.isoCode || 'USD';
  const activeSymbol = activeCountry?.currency?.symbol || '$';
  const countries = getSortedCountries(
    localization?.availableCountries,
    activeCountry?.isoCode,
  );
  const uniqueCurrencies = new Set(countries.map((c) => c.currency.isoCode));

  const updateOpen = (next: boolean) => {
    setIsOpen(next);
    onOpenChange?.(next);
  };

  useEffect(() => {
    updateOpen(false);
    // Close dropdown cleanly on route navigation
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        updateOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        updateOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative z-50 hidden md:block shrink-0">
      <button
        type="button"
        onClick={() => updateOpen(!isOpen)}
        aria-expanded={isOpen}
        className={`font-display text-[10px] font-semibold tracking-widest uppercase whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer py-1.5 px-3 rounded-full border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C1917] ${
          isOpen
            ? 'border-[#1C1917] bg-[#FAF8F5] text-[#1C1917] shadow-xs'
            : 'border-[#E7E0D6] bg-white text-neutral-700 hover:text-black hover:border-[#1C1917] hover:bg-neutral-50'
        }`}
        aria-label="Select region and currency"
      >
        <span>
          {activeCountry?.isoCode ? `${activeCountry.isoCode} · ` : ''}
          {activeCurrencyCode} ({activeSymbol})
        </span>
        <span
          className={`text-[8px] transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#1C1917]' : 'text-neutral-400'
          }`}
        >
          ▾
        </span>
      </button>

      {isOpen && (
        <div
          className="absolute right-0 top-full mt-2 w-64 sm:w-72 max-h-80 overflow-y-auto bg-white rounded-xl border border-[#E7E0D6] shadow-2xl z-50 py-1.5 animate-fadeIn"
          role="region"
          aria-label="Country and currency selector"
        >
          <div className="px-3.5 py-2 border-b border-neutral-100 text-[9px] font-display font-bold uppercase tracking-[0.2em] text-neutral-500">
            Select Country / Currency
          </div>
          {countries.map((c) => {
            const isSelected = (activeCountry?.isoCode || 'US') === c.isoCode;
            return (
              <Form
                key={c.isoCode}
                method="post"
                action="/locale"
                onSubmit={() => updateOpen(false)}
              >
                <input type="hidden" name="country" value={c.isoCode} />
                <input type="hidden" name="redirectTo" value={redirectTo} />
                <button
                  type="submit"
                  className={`w-full text-left px-3.5 py-2.5 font-display text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer border-0 ${
                    isSelected
                      ? 'bg-[#1C1917] text-white font-semibold'
                      : 'bg-white text-neutral-800 hover:bg-[#FAF8F5]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className={`text-[9px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                        isSelected
                          ? 'bg-white/15 text-white'
                          : 'bg-neutral-100 text-neutral-600'
                      }`}
                    >
                      {c.isoCode}
                    </span>
                    <span className="truncate">{c.name}</span>
                  </span>
                  <span
                    className={`text-[10px] shrink-0 flex items-center gap-1.5 ${
                      isSelected ? 'text-white/90' : 'text-neutral-500'
                    }`}
                  >
                    <span>
                      {c.currency.isoCode} ({c.currency.symbol})
                    </span>
                    {isSelected && <span aria-hidden="true">✓</span>}
                  </span>
                </button>
              </Form>
            );
          })}
          {countries.length > 1 && uniqueCurrencies.size === 1 && (
            <div className="px-3.5 py-2 border-t border-neutral-100 text-[10px] font-body text-neutral-500 bg-[#FAF8F5]/60">
              All active regions currently checkout in {activeCurrencyCode} ({activeSymbol}).
            </div>
          )}
        </div>
      )}
    </div>
  );
}
