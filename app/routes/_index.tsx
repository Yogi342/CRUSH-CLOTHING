import {useRef, useState} from 'react';
import {Link} from 'react-router';
import type {Route} from './+types/_index';
import {useHeroMotion, useScrollReveal} from '~/lib/motion';

export const meta: Route.MetaFunction = () => {
  return [
    {title: 'CRUSH CLOTHING | Contemporary Women’s Fashion Atelier'},
    {
      name: 'description',
      content:
        'CRUSH CLOTHING — High-fashion contemporary women’s atelier. Sculptural silhouettes, pure natural cotton, and effortless presence. SS26 Drop 01 available now.',
    },
  ];
};

export async function loader(args: Route.LoaderArgs) {
  const deferredData = loadDeferredData(args);
  const criticalData = await loadCriticalData(args);
  return {...deferredData, ...criticalData};
}

async function loadCriticalData({context}: Route.LoaderArgs) {
  const [{collections}] = await Promise.all([
    context.storefront.query(FEATURED_COLLECTION_QUERY),
  ]);

  return {
    isShopLinked: Boolean(context.env.PUBLIC_STORE_DOMAIN),
    featuredCollection: collections?.nodes?.[0] ?? null,
  };
}

function loadDeferredData({context}: Route.LoaderArgs) {
  const recommendedProducts = context.storefront
    .query(RECOMMENDED_PRODUCTS_QUERY)
    .catch((error: Error) => {
      console.error(error);
      return null;
    });

  return {
    recommendedProducts,
  };
}

interface Colorway {
  id: string;
  name: string;
  badge: string;
  hex: string;
  price: string;
  image: string;
  alt: string;
  mood: string;
  handleParam: string;
}

const COLORWAYS: Colorway[] = [
  {
    id: 'khaki',
    name: 'Natural Khaki',
    badge: 'Flagship Edition',
    hex: '#B8A88A',
    price: '$31.99',
    image:
      'https://cdn.shopify.com/s/files/1/0844/4359/4861/files/4a5c9b52-89bf-4835-9201-11dd8247d95a-Max-Origin.webp?v=1793609651',
    alt: 'Frill Tie Shoulder Mini Dress in Natural Khaki',
    mood: 'Sun-drenched linen mood tailored for coastal strolls and golden-hour terrace dining.',
    handleParam: 'Khaki',
  },
  {
    id: 'black',
    name: 'Midnight Noir',
    badge: 'Timeless Silhouette',
    hex: '#18181B',
    price: '$31.99',
    image:
      'https://cdn.shopify.com/s/files/1/0844/4359/4861/files/06a7c83488f94c948aa93f313cbf19c2-Max-Origin.webp?v=1793609652',
    alt: 'Frill Tie Shoulder Mini Dress in Midnight Noir',
    mood: 'Architectural minimalism crafted for private salon vernissages and effortless evening drama.',
    handleParam: 'Black',
  },
  {
    id: 'brown',
    name: 'Earth Umber',
    badge: 'Atelier Earth Tone',
    hex: '#6E4935',
    price: '$31.99',
    image:
      'https://cdn.shopify.com/s/files/1/0844/4359/4861/files/0bba3306-63ad-4175-bdb6-27554f82b875-Max-Origin.webp?v=1793609652',
    alt: 'Frill Tie Shoulder Mini Dress in Earth Umber',
    mood: 'Rich terracotta undertones celebrating the tactile warmth of natural plant-dyed cotton.',
    handleParam: 'Brown',
  },
];

const HOTSPOTS = [
  {
    id: 'bows',
    label: '01',
    title: 'Functional Self-Tie Couture Bows',
    desc: 'Bespoke adjustable grosgrain-finish ties allow customized shoulder drop, collarbone exposure, and neckline tension.',
    top: '18%',
    left: '52%',
  },
  {
    id: 'bodice',
    label: '02',
    title: 'Shirred Contoured Elastication',
    desc: 'Micro-pleated elastic torso paneling contours naturally to your shape with flexible comfort and zero restrictive boning.',
    top: '46%',
    left: '46%',
  },
  {
    id: 'frills',
    label: '03',
    title: 'Dual-Tiered Bias Flutter Frills',
    desc: 'Sculpted double ruffles cut on the bias to flutter gently in motion while holding crisp architectural volume.',
    top: '76%',
    left: '54%',
  },
];

const CATEGORY_PORTALS = [
  {
    id: 'dresses',
    number: '01',
    title: 'The Dress Atelier',
    tagline: 'Mini silhouettes & sculpted gowns engineered for natural movement.',
    image: '/images/model-look-2.jpg',
    href: '/collections/dresses',
    featuredBadge: 'Signature Drop',
    pill: 'Dresses',
  },
  {
    id: 'sets',
    number: '02',
    title: 'Sets & Co-ords',
    tagline: 'Harmonious two-piece ensembles & relaxed summer short pairings.',
    image: '/images/hanger-garment-1.jpg',
    href: '/collections/sets',
    featuredBadge: 'Effortless Pairs',
    pill: 'Sets',
  },
  {
    id: 'tops',
    number: '03',
    title: 'Sculpted Tops & Knitwear',
    tagline: 'Breezy woven shirting, artisanal knits, and contoured essential layers.',
    image: '/images/model-full-2.jpg',
    href: '/collections/tops',
    featuredBadge: 'SS26 Core',
    pill: 'Tops',
  },
  {
    id: 'bottoms',
    number: '04',
    title: 'Premium Denim & Trousers',
    tagline: 'High-waisted tailoring, contour denim, and relaxed fluid silhouettes.',
    image: '/images/look-studio-1.jpg',
    href: '/collections/bottoms',
    featuredBadge: 'Tailored Fit',
    pill: 'Denim',
  },
  {
    id: 'outerwear',
    number: '05',
    title: 'Architectural Outerwear',
    tagline: 'Sculptural trench coats, clean overshirts, and transitional jackets.',
    image: '/images/look-studio-4.jpg',
    href: '/collections/outerwear',
    featuredBadge: 'Atelier Layers',
    pill: 'Outerwear',
  },
];

const REVIEWS = [
  {
    id: 'rev-1',
    author: 'Camille D.',
    location: 'SoHo, New York',
    verified: true,
    rating: 5,
    title: 'The drape and movement is mesmerizing',
    quote:
      'The Natural Khaki dress stopped three women on Spring Street who asked where it was from. The self-tie shoulder bows give it an effortless high-end feeling without being fussy. Outstanding craftsmanship.',
    colorPurchased: 'Natural Khaki · Size Small',
  },
  {
    id: 'rev-2',
    author: 'Sloane M.',
    location: 'West Hollywood, CA',
    verified: true,
    rating: 5,
    title: 'Perfection in Midnight Noir',
    quote:
      'Wore the black version to an art gallery opening in LA and felt completely commanding. The French seams and 100% cotton make it feel like a $300 designer dress for $31.99. Ordering the Brown today.',
    colorPurchased: 'Midnight Noir · Size Medium',
  },
  {
    id: 'rev-3',
    author: 'Elena V.',
    location: 'Chicago, IL',
    verified: true,
    rating: 5,
    title: 'Breathable, flattering, and so well made',
    quote:
      'The shirred waist fits like a glove while letting you breathe and sit comfortably. You can tie the shoulder ribbons high or loose. Super fast delivery and gorgeous packaging. 10/10.',
    colorPurchased: 'Earth Umber · Size XS',
  },
];

export default function Homepage() {
  const heroRef = useRef<HTMLElement>(null);
  const editorialRef = useRef<HTMLElement>(null);

  useHeroMotion(heroRef);
  useScrollReveal(editorialRef);

  // Interactive Runway Fitting Studio State
  const [selectedColor, setSelectedColor] = useState<Colorway>(COLORWAYS[0]);
  const [activeHotspot, setActiveHotspot] = useState<string>('bows');
  const [emailSubscribed, setEmailSubscribed] = useState<boolean>(false);
  const [vipEmail, setVipEmail] = useState<string>('');

  const currentHotspotData =
    HOTSPOTS.find((h) => h.id === activeHotspot) || HOTSPOTS[0];

  return (
    <div className="crush-homepage bg-white text-[#1C1917] overflow-x-hidden selection:bg-[#1C1917] selection:text-white">
      {/* ========================================================
          1. HAUTE EDITORIAL HERO SECTION (CINEMATIC LUXURY)
         ======================================================== */}
      <section
        ref={heroRef}
        className="crush-hero relative bg-[#FAF8F5] border-b border-[#E7E0D6] pt-6 sm:pt-12 pb-16 sm:pb-24 overflow-hidden"
        aria-label="Atelier Campaign Hero"
      >
        {/* Subtle Ambient Vignette & Texture */}
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(212,197,176,0.18),transparent_70%)]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Micro Top Status Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-6 sm:pb-8 border-b border-neutral-200/60 text-[11px] font-display uppercase tracking-widest text-neutral-500">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-semibold text-neutral-800">
                SS26 Atelier Drop 01
              </span>
              <span className="text-neutral-300">|</span>
              <span className="hidden sm:inline">Active Production Runway</span>
            </div>
            <div className="flex items-center gap-4 text-neutral-600">
              <span>New York Atelier</span>
              <span>·</span>
              <span>100% Combed Natural Cotton</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center pt-8 sm:pt-12">
            {/* Left Column: Monumental Typography & Product Desire */}
            <div className="lg:col-span-7 space-y-6 sm:space-y-8">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white border border-neutral-300/80 shadow-2xs">
                  <span className="text-amber-800 text-[10px] font-bold uppercase tracking-[0.2em]">
                    ★ Limited Flagship Release
                  </span>
                  <span className="text-neutral-300">·</span>
                  <span className="text-neutral-600 font-display text-[10px] tracking-wider uppercase">
                    3 Color Editions
                  </span>
                </div>

                <h1 className="crush-hero-title font-editorial font-semibold text-[2.25rem] sm:text-5xl lg:text-6xl xl:text-[4.25rem] tracking-[-0.03em] text-[#1C1917] m-0 leading-[1.06]">
                  Silhouettes Of
                  <span className="block text-[#78716C] font-medium mt-1.5">
                    Sculptural Grace.
                  </span>
                </h1>
              </div>

              <p className="crush-hero-sub font-body text-[15px] sm:text-[17px] text-[#57534E] max-w-xl leading-[1.68] m-0">
                Contemporary women’s luxury apparel engineered with French bound seams, self-tie shoulder bows, and effortless architectural presence. Designed in New York for the woman who owns every room.
              </p>

              {/* Live Garment Callout Capsule */}
              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-neutral-200/90 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 max-w-xl">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-16 rounded-xl overflow-hidden bg-neutral-100 shrink-0 border border-neutral-200">
                    <img
                      src={selectedColor.image}
                      alt={selectedColor.name}
                      className="w-full h-full object-cover object-top transition-transform duration-500"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-display uppercase tracking-widest text-neutral-400 font-bold block">
                      Featured Piece · In Stock
                    </span>
                    <h3 className="font-serif text-sm sm:text-base font-semibold text-neutral-900 m-0">
                      Frill Tie Shoulder Mini Dress
                    </h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="font-display text-xs font-bold text-neutral-900">
                        {selectedColor.price}
                      </span>
                      <span className="text-neutral-300">·</span>
                      <span className="text-[11px] font-body text-neutral-500">
                        {selectedColor.name}
                      </span>
                    </div>
                  </div>
                </div>

                <Link
                  to={`/products/frill-tie-shoulder-mini-dress?Color=${selectedColor.handleParam}`}
                  className="crush-btn crush-btn-champagne w-full sm:w-auto text-center shrink-0 !py-2.5 !px-5 !text-[11px]"
                >
                  <span>Acquire Dress</span>
                  <span className="group-hover-arrow">→</span>
                </Link>
              </div>

              {/* Dual Action CTAs */}
              <div className="crush-hero-ctas flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Link
                  to="/collections/all"
                  className="crush-btn crush-btn-primary text-center"
                >
                  <span>Explore SS26 Catalog</span>
                  <span className="group-hover-arrow ml-1">→</span>
                </Link>
                <Link
                  to="/collections/dresses"
                  className="crush-btn crush-btn-secondary text-center"
                >
                  <span>View Dress Atelier</span>
                </Link>
              </div>

              {/* Craftsmanship Bullet Strip */}
              <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] font-display uppercase tracking-wider text-neutral-500 border-t border-neutral-200/80">
                <span className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-neutral-900" />
                  100% Breathable Cotton
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-neutral-900" />
                  French Bound Seams
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-neutral-900" />
                  Complimentary Shipping $150+
                </span>
              </div>
            </div>

            {/* Right Column: High-Fashion Visual Stage with Floating Accents */}
            <div className="lg:col-span-5 relative">
              <div className="relative aspect-[3/4] max-w-md mx-auto lg:max-w-none rounded-3xl overflow-hidden shadow-2xl border border-neutral-200/90 bg-neutral-100 group">
                <img
                  src={selectedColor.image}
                  alt={selectedColor.alt}
                  className="w-full h-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-103"
                  loading="eager"
                />

                {/* Subtle Gradient Veil */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10 pointer-events-none" />

                {/* Floating Top Badge */}
                <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-white/90 backdrop-blur-md text-[10px] font-display font-bold uppercase tracking-widest text-neutral-900 shadow-sm">
                    {selectedColor.name}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-[10px] font-display font-semibold tracking-wider text-white">
                    4.9 ★★★★★
                  </span>
                </div>

                {/* Floating Bottom Action Card */}
                <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md p-4 rounded-2xl border border-white/60 shadow-lg flex items-center justify-between transition-transform duration-300 group-hover:translate-y-[-2px]">
                  <div>
                    <span className="text-[10px] font-display uppercase tracking-widest text-neutral-400 font-semibold block">
                      Limited Spring Drop
                    </span>
                    <h4 className="font-serif text-sm font-semibold text-neutral-900 m-0">
                      Frill Tie Shoulder Mini
                    </h4>
                    <span className="font-display text-xs font-bold text-neutral-900">
                      $31.99 USD
                    </span>
                  </div>
                  <Link
                    to={`/products/frill-tie-shoulder-mini-dress?Color=${selectedColor.handleParam}`}
                    className="w-9 h-9 rounded-full bg-neutral-900 text-white flex items-center justify-center shrink-0 text-xs font-bold hover:bg-black transition-colors"
                    aria-label={`Shop Frill Tie Shoulder Mini in ${selectedColor.name}`}
                  >
                    →
                  </Link>
                </div>
              </div>

              {/* Floating Swatch Selector Bar on Desktop */}
              <div className="mt-4 flex items-center justify-center gap-3">
                {COLORWAYS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-display transition-all ${
                      selectedColor.id === c.id
                        ? 'bg-neutral-900 text-white border-neutral-900 shadow-sm'
                        : 'bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/20 shrink-0"
                      style={{backgroundColor: c.hex}}
                    />
                    <span className="font-medium text-[11px]">{c.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          2. THE RUNWAY FITTING STUDIO (INTERACTIVE COLORWAYS)
         ======================================================== */}
      <section
        className="py-16 sm:py-24 bg-white border-b border-neutral-100"
        aria-label="Runway Studio"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 sm:mb-16">
            <div className="space-y-2">
              <span className="font-display text-[10px] font-bold tracking-[0.28em] text-neutral-400 uppercase block">
                Interactive Color Studio · 3 Colorways
              </span>
              <h2 className="font-editorial text-[1.85rem] sm:text-4xl lg:text-[2.75rem] text-[#1C1917] m-0 font-semibold tracking-tight leading-[1.12]">
                The Signature Silhouette Edit
              </h2>
            </div>
            <p className="font-body text-sm sm:text-base text-neutral-500 max-w-md m-0 leading-relaxed">
              Tailored with tiered bias ruffles and functional shoulder ties that adjust to your personal height and desired décolletage.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Colorway Interactive Presentation Stage */}
            <div className="lg:col-span-7">
              <div className="relative aspect-[4/5] rounded-3xl overflow-hidden bg-neutral-100 border border-neutral-200 shadow-xl group">
                <img
                  src={selectedColor.image}
                  alt={selectedColor.alt}
                  className="w-full h-full object-cover object-top transition-opacity duration-500"
                />

                {/* Overlay Badge */}
                <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-neutral-200 shadow-sm flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full border border-black/20"
                    style={{backgroundColor: selectedColor.hex}}
                  />
                  <span className="text-[11px] font-display font-bold uppercase tracking-wider text-neutral-900">
                    {selectedColor.name} · {selectedColor.badge}
                  </span>
                </div>

                <div className="absolute bottom-4 left-4 right-4 bg-neutral-900/90 backdrop-blur-md p-4 sm:p-5 rounded-2xl text-white border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-neutral-300 font-body m-0 italic">
                      &ldquo;{selectedColor.mood}&rdquo;
                    </p>
                  </div>
                  <Link
                    to={`/products/frill-tie-shoulder-mini-dress?Color=${selectedColor.handleParam}`}
                    className="crush-btn crush-btn-light-primary !py-2.5 !px-5 !text-[11px] shrink-0 text-center"
                  >
                    <span>Acquire Silhouette</span>
                    <span className="group-hover-arrow">→</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Right Column: Color Swatches & Tailoring Specifications */}
            <div className="lg:col-span-5 space-y-6 sm:space-y-8">
              <div className="space-y-3">
                <span className="text-[11px] font-display uppercase tracking-widest text-neutral-500 font-semibold block">
                  Select Your Colorway
                </span>
                <div className="space-y-3">
                  {COLORWAYS.map((c) => {
                    const isSelected = selectedColor.id === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedColor(c)}
                        className={`w-full p-4 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-neutral-50 border-neutral-900 shadow-sm ring-1 ring-neutral-900'
                            : 'bg-white border-neutral-200 hover:border-neutral-400 hover:bg-neutral-50/60'
                        }`}
                      >
                        <div className="flex items-center gap-3.5">
                          <span
                            className="w-7 h-7 rounded-full border border-neutral-300 shadow-2xs shrink-0 flex items-center justify-center"
                            style={{backgroundColor: c.hex}}
                          >
                            {isSelected && (
                              <span className="w-2 h-2 rounded-full bg-white shadow-xs" />
                            )}
                          </span>
                          <div>
                            <h4 className="font-serif text-sm font-semibold text-neutral-900 m-0">
                              {c.name}
                            </h4>
                            <span className="font-body text-xs text-neutral-500">
                              {c.badge}
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="font-display text-xs font-bold text-neutral-900 block">
                            {c.price}
                          </span>
                          <span className="text-[10px] font-display uppercase tracking-wider text-emerald-600 font-semibold">
                            ● In Stock
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Size & Fit Concierge Quick Access */}
              <div className="p-5 rounded-2xl bg-neutral-50 border border-neutral-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-serif text-sm font-semibold text-neutral-900">
                    Sizing & Atelier Fit
                  </span>
                  <Link
                    to="/products/frill-tie-shoulder-mini-dress?openSizeAdvisor=true"
                    className="text-[11px] font-display uppercase font-bold text-neutral-900 hover:underline underline-offset-4"
                  >
                    Open Size Advisor →
                  </Link>
                </div>
                <p className="font-body text-xs text-neutral-600 leading-relaxed m-0">
                  Cut with a gentle contour through the bust and a comfortable, forgiving stretch through the torso. Model is 5&apos;9&quot; wearing size Small.
                </p>
                <div className="flex items-center gap-2 pt-1">
                  {['XS', 'S', 'M', 'L', 'XL'].map((size) => (
                    <Link
                      key={size}
                      to={`/products/frill-tie-shoulder-mini-dress?Color=${selectedColor.handleParam}&Size=${size}`}
                      className="flex-1 py-2 rounded-lg border border-neutral-200 text-center text-xs font-display font-medium text-neutral-700 hover:bg-neutral-900 hover:text-white hover:border-neutral-900 transition-colors no-underline"
                    >
                      {size}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Direct Checkout CTA */}
              <div className="space-y-2">
                <Link
                  to={`/products/frill-tie-shoulder-mini-dress?Color=${selectedColor.handleParam}`}
                  className="crush-btn crush-btn-primary w-full text-center"
                >
                  <span>Acquire In {selectedColor.name} ({selectedColor.price})</span>
                  <span className="group-hover-arrow">→</span>
                </Link>
                <p className="text-[11px] font-body text-center text-neutral-400 m-0">
                  Dispatched within 24 hours from New York · 30-Day Atelier Guarantee
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          3. CURATED CATEGORY PORTALS (VISUAL BRAND UNIVERSE)
         ======================================================== */}
      <section
        className="py-20 sm:py-28 bg-[#FAFAF9] border-b border-neutral-200/80"
        aria-label="Category Collections"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12 sm:mb-16">
            <div className="space-y-2">
              <span className="font-display text-[10px] font-bold tracking-[0.28em] text-neutral-400 uppercase block">
                Atelier Taxonomy · 5 Core Disciplines
              </span>
              <h2 className="font-editorial text-[1.85rem] sm:text-4xl lg:text-[2.75rem] text-[#1C1917] m-0 font-semibold tracking-tight leading-[1.12]">
                Curated Collections
              </h2>
            </div>
            <Link
              to="/collections/all"
              className="font-display text-xs font-bold tracking-widest uppercase text-neutral-900 hover:underline underline-offset-4 no-underline shrink-0"
            >
              Browse Complete Catalog (430+ Pieces) →
            </Link>
          </div>

          {/* Asymmetric Haute Couture Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-6 sm:gap-8">
            {/* Primary Featured Portal: Dresses (Takes 7 cols on desktop) */}
            <div className="sm:col-span-2 lg:col-span-7">
              <Link
                to={CATEGORY_PORTALS[0].href}
                className="group relative block aspect-[4/3] sm:aspect-[16/11] rounded-3xl overflow-hidden bg-neutral-900 text-white shadow-md border border-neutral-200/80 no-underline"
              >
                <img
                  src={CATEGORY_PORTALS[0].image}
                  alt={CATEGORY_PORTALS[0].title}
                  className="w-full h-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-104 opacity-85 group-hover:opacity-95"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

                <div className="absolute top-6 left-6 right-6 flex items-center justify-between">
                  <span className="font-display text-xs font-bold tracking-widest text-white/80">
                    {CATEGORY_PORTALS[0].number} // {CATEGORY_PORTALS[0].pill}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-[10px] font-display uppercase tracking-widest font-semibold text-white">
                    {CATEGORY_PORTALS[0].featuredBadge}
                  </span>
                </div>

                <div className="absolute bottom-6 left-6 right-6 space-y-2">
                  <h3 className="font-serif text-2xl sm:text-4xl text-white m-0 font-normal group-hover:translate-x-1 transition-transform">
                    {CATEGORY_PORTALS[0].title}
                  </h3>
                  <p className="font-body text-xs sm:text-sm text-neutral-300 max-w-md m-0 leading-relaxed">
                    {CATEGORY_PORTALS[0].tagline}
                  </p>
                  <div className="pt-2 flex items-center gap-2 text-xs font-display font-semibold tracking-wider uppercase text-white">
                    <span>Enter Gallery</span>
                    <span className="group-hover-arrow">→</span>
                  </div>
                </div>
              </Link>
            </div>

            {/* Portal 2: Sets & Co-ords (Takes 5 cols on desktop) */}
            <div className="sm:col-span-2 lg:col-span-5">
              <Link
                to={CATEGORY_PORTALS[1].href}
                className="group relative block aspect-[4/3] sm:aspect-[16/11] lg:aspect-auto lg:h-full rounded-3xl overflow-hidden bg-neutral-900 text-white shadow-md border border-neutral-200/80 no-underline"
              >
                <img
                  src={CATEGORY_PORTALS[1].image}
                  alt={CATEGORY_PORTALS[1].title}
                  className="w-full h-full object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-104 opacity-85 group-hover:opacity-95"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

                <div className="absolute top-6 left-6 right-6 flex items-center justify-between">
                  <span className="font-display text-xs font-bold tracking-widest text-white/80">
                    {CATEGORY_PORTALS[1].number} // {CATEGORY_PORTALS[1].pill}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-[10px] font-display uppercase tracking-widest font-semibold text-white">
                    {CATEGORY_PORTALS[1].featuredBadge}
                  </span>
                </div>

                <div className="absolute bottom-6 left-6 right-6 space-y-2">
                  <h3 className="font-serif text-2xl sm:text-3xl text-white m-0 font-normal group-hover:translate-x-1 transition-transform">
                    {CATEGORY_PORTALS[1].title}
                  </h3>
                  <p className="font-body text-xs sm:text-sm text-neutral-300 m-0 leading-relaxed">
                    {CATEGORY_PORTALS[1].tagline}
                  </p>
                  <div className="pt-2 flex items-center gap-2 text-xs font-display font-semibold tracking-wider uppercase text-white">
                    <span>Enter Gallery</span>
                    <span className="group-hover-arrow">→</span>
                  </div>
                </div>
              </Link>
            </div>

            {/* Row 2: 3 Balanced Cards (Tops, Denim, Outerwear - 4 cols each) */}
            {CATEGORY_PORTALS.slice(2).map((cat) => (
              <div key={cat.id} className="lg:col-span-4">
                <Link
                  to={cat.href}
                  className="group relative block aspect-[4/5] rounded-3xl overflow-hidden bg-neutral-900 text-white shadow-md border border-neutral-200/80 no-underline"
                >
                  <img
                    src={cat.image}
                    alt={cat.title}
                    className="w-full h-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-104 opacity-85 group-hover:opacity-95"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

                  <div className="absolute top-5 left-5 right-5 flex items-center justify-between">
                    <span className="font-display text-xs font-bold tracking-widest text-white/80">
                      {cat.number} // {cat.pill}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-[9px] font-display uppercase tracking-widest font-semibold text-white">
                      {cat.featuredBadge}
                    </span>
                  </div>

                  <div className="absolute bottom-5 left-5 right-5 space-y-1.5">
                    <h3 className="font-serif text-xl sm:text-2xl text-white m-0 font-normal group-hover:translate-x-1 transition-transform">
                      {cat.title}
                    </h3>
                    <p className="font-body text-xs text-neutral-300 m-0 leading-relaxed line-clamp-2">
                      {cat.tagline}
                    </p>
                    <div className="pt-2 flex items-center gap-1.5 text-[11px] font-display font-semibold tracking-wider uppercase text-white">
                      <span>Explore Collection</span>
                      <span className="group-hover-arrow">→</span>
                    </div>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================
          4. INTERACTIVE "SHOP THE RUNWAY" HOTSPOT STUDIO
         ======================================================== */}
      <section
        className="py-20 sm:py-28 bg-white border-b border-neutral-100"
        aria-label="Garment Craftsmanship Hotspots"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16 space-y-3">
            <span className="font-display text-[10px] font-bold tracking-[0.28em] text-neutral-400 uppercase block">
              Architectural Breakdown
            </span>
            <h2 className="font-editorial text-[1.85rem] sm:text-4xl lg:text-[2.75rem] text-[#1C1917] m-0 font-semibold tracking-tight leading-[1.12]">
              Anatomy Of An Heirloom
            </h2>
            <p className="font-body text-sm sm:text-base text-neutral-500 m-0 leading-relaxed">
              Touch any pin on the garment to inspect the tailored craftsmanship details that make this piece extraordinary.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
            {/* Left: Model with Interactive Hotspot Pins */}
            <div className="lg:col-span-7">
              <div className="relative aspect-[3/4] max-w-lg mx-auto rounded-3xl overflow-hidden bg-neutral-100 border border-neutral-200/90 shadow-2xl">
                <img
                  src="https://cdn.shopify.com/s/files/1/0844/4359/4861/files/4a5c9b52-89bf-4835-9201-11dd8247d95a-Max-Origin.webp?v=1793609651"
                  alt="Frill Tie Shoulder Dress Architecture"
                  className="w-full h-full object-cover object-top"
                  loading="lazy"
                />

                {/* Hotspot Pins */}
                {HOTSPOTS.map((spot) => {
                  const isActive = activeHotspot === spot.id;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => setActiveHotspot(spot.id)}
                      style={{top: spot.top, left: spot.left}}
                      aria-label={`Inspect ${spot.title}`}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                        isActive
                          ? 'bg-neutral-900 text-white shadow-xl scale-110 ring-4 ring-white'
                          : 'bg-white/95 text-neutral-900 shadow-md hover:scale-105 border border-neutral-300'
                      }`}
                    >
                      <span className="font-display text-xs font-bold">
                        {spot.label}
                      </span>
                      {isActive && (
                        <span className="absolute -inset-1 rounded-full border border-neutral-900 animate-ping opacity-30" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Active Hotspot Deep Dive Card */}
            <div className="lg:col-span-5 space-y-6">
              <div className="p-8 rounded-3xl bg-[#FBFBFA] border border-neutral-200/80 shadow-sm space-y-5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[10px] font-bold tracking-[0.24em] uppercase text-neutral-400">
                    Inspecting Detail {currentHotspotData.label} of 03
                  </span>
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-display font-semibold uppercase tracking-wider border border-emerald-200">
                    Hand-Turned
                  </span>
                </div>

                <h3 className="font-serif text-2xl sm:text-3xl text-neutral-900 m-0 font-normal">
                  {currentHotspotData.title}
                </h3>

                <p className="font-body text-sm sm:text-base text-neutral-600 leading-relaxed m-0">
                  {currentHotspotData.desc}
                </p>

                <div className="pt-2 border-t border-neutral-200/70 flex items-center justify-between text-xs font-display">
                  <span className="text-neutral-500 uppercase tracking-wider">
                    Pure Combed Cotton
                  </span>
                  <span className="font-semibold text-neutral-900">
                    Zero Synthetics
                  </span>
                </div>
              </div>

              {/* Hotspot Switcher Buttons */}
              <div className="grid grid-cols-3 gap-2">
                {HOTSPOTS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveHotspot(s.id)}
                    className={`p-3 rounded-xl border text-center transition-all ${
                      activeHotspot === s.id
                        ? 'bg-neutral-900 text-white border-neutral-900 shadow-xs'
                        : 'bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400'
                    }`}
                  >
                    <span className="font-display text-[10px] font-bold block uppercase tracking-wider">
                      Pin {s.label}
                    </span>
                    <span className="font-body text-xs truncate block mt-0.5">
                      {s.id === 'bows' ? 'Ties' : s.id === 'bodice' ? 'Bodice' : 'Ruffles'}
                    </span>
                  </button>
                ))}
              </div>

              <div className="pt-2">
                <Link
                  to="/products/frill-tie-shoulder-mini-dress"
                  className="crush-btn crush-btn-primary w-full text-center"
                >
                  <span>Acquire This Silhouette ($31.99)</span>
                  <span className="group-hover-arrow">→</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          5. ATELIER MANIFESTO & FABRIC TACTILITY (DARK LUXURY)
         ======================================================== */}
      <section
        id="editorial"
        ref={editorialRef}
        className="py-24 sm:py-32 bg-[#141210] text-[#FAF8F5] overflow-hidden relative"
        aria-label="Editorial Manifesto"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_20%,rgba(255,255,255,0.06),transparent_70%)] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            {/* Left Column: Quiet Luxury Manifesto */}
            <div className="lg:col-span-7 space-y-6 sm:space-y-8">
              <span className="font-display text-[10px] font-bold tracking-[0.3em] uppercase text-[#B8AFA3] block">
                The Atelier Manifesto
              </span>
              <h2 className="font-editorial font-semibold text-[1.85rem] sm:text-4xl lg:text-[3.1rem] tracking-tight text-white leading-[1.12] m-0">
                &ldquo;We design for the woman who enters a room and alters its gravity.&rdquo;
              </h2>
              <p className="font-body text-base sm:text-lg leading-relaxed text-neutral-300 max-w-xl m-0">
                No loud logos. No synthetic compromises. Every seam is bound, every ribbon functional. Sculpted with architectural balance to celebrate natural posture, ease, and timeless feminine command.
              </p>

              {/* 3 Material Pillars */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-white/15">
                <div>
                  <h4 className="font-serif text-lg text-white m-0 font-normal">
                    100% Pure Cotton
                  </h4>
                  <p className="font-body text-xs text-neutral-400 m-0 mt-1 leading-relaxed">
                    Combed natural fibers offer featherlight breathability against bare skin.
                  </p>
                </div>
                <div>
                  <h4 className="font-serif text-lg text-white m-0 font-normal">
                    French Seams
                  </h4>
                  <p className="font-body text-xs text-neutral-400 m-0 mt-1 leading-relaxed">
                    Clean, enclosed interior finishes eliminate irritation and fraying.
                  </p>
                </div>
                <div>
                  <h4 className="font-serif text-lg text-white m-0 font-normal">
                    Bias Flare Hem
                  </h4>
                  <p className="font-body text-xs text-neutral-400 m-0 mt-1 leading-relaxed">
                    Cut to move in kinetic sync with natural strides without riding up.
                  </p>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                <Link
                  to="/collections/all"
                  className="crush-btn crush-btn-light-primary text-center"
                >
                  <span>Explore The Lookbook</span>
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

            {/* Right Column: Editorial In-Motion Visual */}
            <div className="lg:col-span-5">
              <div className="relative aspect-[4/5] rounded-3xl overflow-hidden border border-white/15 shadow-2xl bg-neutral-900">
                <img
                  src="https://cdn.shopify.com/s/files/1/0844/4359/4861/files/245b7f1e-28db-4c81-8b01-52504930113f-Max-Origin.webp?v=1793609651"
                  alt="CRUSH Editorial Silhouette in Motion"
                  className="w-full h-full object-cover object-top"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-6 left-6 right-6">
                  <span className="text-[10px] font-display uppercase tracking-widest text-neutral-400 block font-semibold">
                    Editorial Lookbook 01
                  </span>
                  <p className="font-serif text-base text-white m-0 italic mt-0.5">
                    Frill Tie Shoulder Mini in Motion
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          6. CLIENT EXPERIENCES & VERIFIED REVIEWS
         ======================================================== */}
      <section
        className="py-20 sm:py-28 bg-white border-b border-neutral-100"
        aria-label="Client Reviews"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12 sm:mb-16">
            <div className="space-y-2">
              <span className="font-display text-[10px] font-bold tracking-[0.28em] text-neutral-400 uppercase block">
                Verified Atelier Voices
              </span>
              <h2 className="font-editorial text-[1.85rem] sm:text-4xl lg:text-[2.75rem] text-[#1C1917] m-0 font-semibold tracking-tight leading-[1.12]">
                Patron Impressions
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-amber-500 font-bold text-sm">★★★★★</span>
              <span className="font-display text-xs font-bold text-neutral-900">
                4.9 / 5.0 Rating
              </span>
              <span className="text-neutral-400 text-xs font-body">
                · Verified Global Clients
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {REVIEWS.map((rev) => (
              <div
                key={rev.id}
                className="p-7 sm:p-8 rounded-3xl bg-[#FAFAF9] border border-neutral-200/80 flex flex-col justify-between space-y-6 shadow-2xs hover:shadow-md transition-shadow"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-1 text-amber-500 text-xs">
                    {'★'.repeat(rev.rating)}
                  </div>
                  <h4 className="font-serif text-lg font-semibold text-neutral-900 m-0">
                    &ldquo;{rev.title}&rdquo;
                  </h4>
                  <p className="font-body text-sm text-neutral-600 leading-relaxed m-0">
                    {rev.quote}
                  </p>
                </div>

                <div className="pt-4 border-t border-neutral-200/70 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-display font-bold text-neutral-900 block">
                      {rev.author}
                    </span>
                    <span className="font-body text-neutral-400 text-[11px]">
                      {rev.location}
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-white border border-neutral-200 text-[10px] font-display font-semibold text-neutral-700">
                    {rev.colorPurchased.split('·')[0]}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================
          7. ATELIER CIRCLE VIP INVITATION & GUARANTEE
         ======================================================== */}
      <section
        className="py-20 sm:py-24 bg-[#FBFBFA] border-b border-neutral-200/80"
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
            Receive 10% off your inaugural acquisition, private previews of limited edition drops, and invitations to seasonal runway viewings.
          </p>

          {emailSubscribed ? (
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-display text-sm font-semibold max-w-md mx-auto animate-fadeIn">
              ✓ Welcome to The Atelier Circle. Your 10% privilege code will arrive shortly.
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (vipEmail.includes('@')) {
                  setEmailSubscribed(true);
                }
              }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 max-w-md mx-auto pt-2"
            >
              <input
                type="email"
                required
                value={vipEmail}
                onChange={(e) => setVipEmail(e.target.value)}
                placeholder="Enter your email address"
                className="flex-1 px-5 py-3.5 rounded-full bg-white border border-neutral-300 text-sm font-body text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 shadow-2xs"
              />
              <button
                type="submit"
                className="crush-btn crush-btn-primary shrink-0 !py-3.5 !px-6"
              >
                <span>Request Access</span>
                <span className="group-hover-arrow">→</span>
              </button>
            </form>
          )}

          {/* Client Privileges Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-12 border-t border-neutral-200/60 text-left">
            <div className="p-3">
              <span className="font-serif text-lg font-semibold text-neutral-900 block">
                Free Express
              </span>
              <span className="font-body text-xs text-neutral-500">
                On all US orders over $150
              </span>
            </div>
            <div className="p-3">
              <span className="font-serif text-lg font-semibold text-neutral-900 block">
                24H Dispatch
              </span>
              <span className="font-body text-xs text-neutral-500">
                Direct from New York atelier
              </span>
            </div>
            <div className="p-3">
              <span className="font-serif text-lg font-semibold text-neutral-900 block">
                30-Day Returns
              </span>
              <span className="font-body text-xs text-neutral-500">
                Complimentary exchanges
              </span>
            </div>
            <div className="p-3">
              <span className="font-serif text-lg font-semibold text-neutral-900 block">
                Fit Concierge
              </span>
              <span className="font-body text-xs text-neutral-500">
                Personal styling assistance
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

const FEATURED_COLLECTION_QUERY = `#graphql
  fragment FeaturedCollection on Collection {
    id
    title
    image {
      id
      url
      altText
      width
      height
    }
    handle
  }
  query FeaturedCollection($country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
    collections(first: 1, sortKey: UPDATED_AT, reverse: true) {
      nodes {
        ...FeaturedCollection
      }
    }
  }
` as const;

const RECOMMENDED_PRODUCTS_QUERY = `#graphql
  fragment RecommendedProduct on Product {
    id
    title
    handle
    priceRange {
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
  }
  query RecommendedProducts ($country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
    products(first: 4, sortKey: UPDATED_AT, reverse: true) {
      nodes {
        ...RecommendedProduct
      }
    }
  }
` as const;
