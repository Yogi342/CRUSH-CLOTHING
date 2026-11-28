import {useRef} from 'react';
import {Link} from 'react-router';
import type {Route} from './+types/_index';
import {useHeroMotion, useScrollReveal} from '~/lib/motion';

export const meta: Route.MetaFunction = () => {
  return [
    {title: 'CRUSH CLOTHING | Contemporary Women’s Fashion Atelier'},
    {
      name: 'description',
      content:
        'CRUSH CLOTHING — Premium contemporary women’s fashion. Sculptural silhouettes, modern tailoring, and effortless presence. US Atelier.',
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

export default function Homepage() {
  const heroRef = useRef<HTMLElement>(null);
  const editorialRef = useRef<HTMLElement>(null);

  useHeroMotion(heroRef);
  useScrollReveal(editorialRef);

  return (
    <div className="crush-homepage bg-white text-neutral-900">
      {/* ========================================================
          1. MINIMALIST EDITORIAL HERO SECTION
         ======================================================== */}
      <section
        ref={heroRef}
        className="crush-hero relative bg-[#FAFAF9] border-b border-neutral-200/80 pt-8 sm:pt-16 pb-16 sm:pb-24 overflow-hidden"
        aria-label="Campaign Hero"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Left Column: Quiet Luxury Typography & Action */}
            <div className="lg:col-span-6 space-y-6 sm:space-y-8">
              <div className="space-y-3">
                <span className="inline-block px-3.5 py-1 rounded-full bg-white border border-neutral-200 text-neutral-600 font-display text-[10px] font-semibold tracking-[0.24em] uppercase shadow-2xs">
                  Atelier Edition · SS 2026
                </span>
                <h1 className="crush-hero-title font-serif font-normal text-4xl sm:text-6xl lg:text-7xl tracking-tight text-neutral-900 m-0 leading-[1.08]">
                  Silhouettes Of
                  <span className="block italic text-neutral-500 font-serif font-normal mt-1">
                    Sculptural Grace.
                  </span>
                </h1>
              </div>

              <p className="crush-hero-sub font-body text-base sm:text-lg text-neutral-600 max-w-lg leading-relaxed m-0">
                Contemporary women’s luxury apparel tailored from breathable natural cotton weaves. Designed in New York for an effortless, commanding presence.
              </p>

              <div className="crush-hero-ctas flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Link
                  to="/collections/all"
                  className="crush-btn crush-btn-primary text-center"
                >
                  <span>Shop New Arrivals</span>
                  <span className="group-hover-arrow ml-1">→</span>
                </Link>
                <Link
                  to="/products/frill-tie-shoulder-mini-dress"
                  className="crush-btn crush-btn-secondary text-center"
                >
                  <span>The Signature Edit</span>
                </Link>
              </div>

              {/* Minimalist Material Attributes */}
              <div className="pt-6 border-t border-neutral-200/70 flex items-center gap-6 text-[11px] font-display uppercase tracking-wider text-neutral-500">
                <span>100% Pure Cotton</span>
                <span className="text-neutral-300">/</span>
                <span>French Bound Seams</span>
                <span className="text-neutral-300">/</span>
                <span>Complimentary Delivery over $150</span>
              </div>
            </div>

            {/* Right Column: Clean Portrait Visual */}
            <div className="lg:col-span-6">
              <div className="relative aspect-[3/4] max-w-md mx-auto lg:max-w-none rounded-3xl overflow-hidden shadow-2xl border border-neutral-200/80 bg-neutral-100 group">
                <img
                  src="https://cdn.shopify.com/s/files/1/0844/4359/4861/files/4a5c9b52-89bf-4835-9201-11dd8247d95a-Max-Origin.webp?v=1793609651"
                  alt="CRUSH Frill Tie Mini Dress"
                  className="w-full h-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-103"
                  loading="eager"
                />

                <Link
                  to="/products/frill-tie-shoulder-mini-dress"
                  className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md p-4 rounded-2xl border border-neutral-200/90 shadow-md flex items-center justify-between no-underline hover:bg-white transition-all"
                >
                  <div>
                    <h3 className="font-serif text-sm font-semibold text-neutral-900 m-0">
                      Frill Tie Shoulder Mini Dress
                    </h3>
                    <p className="font-body text-xs text-neutral-500 m-0 mt-0.5">
                      Natural Khaki · $31.99
                    </p>
                  </div>
                  <span className="w-8 h-8 rounded-full bg-neutral-900 text-white flex items-center justify-center shrink-0 text-xs font-bold">
                    →
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          2. THE SIGNATURE COLLECTION (3 CURATED COLORWAYS)
         ======================================================== */}
      <section
        className="py-20 sm:py-28 border-b border-neutral-100 bg-white"
        aria-label="Signature Silhouettes"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="font-display text-[11px] font-semibold tracking-[0.25em] text-neutral-400 uppercase m-0 mb-1.5">
                Curated Architecture · SS 2026
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-neutral-900 m-0 font-normal">
                Signature Silhouettes
              </h2>
            </div>
            <Link
              to="/collections/all"
              className="font-display text-xs font-semibold tracking-[0.16em] uppercase text-neutral-900 hover:underline underline-offset-4 no-underline"
            >
              View All Editions →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {SIGNATURE_EDITIONS.map((item) => (
              <Link
                key={item.id}
                to={item.href}
                className="group block no-underline text-neutral-900"
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-neutral-100 border border-neutral-200/80 mb-4 shadow-xs group-hover:shadow-lg transition-all duration-300">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-104"
                    loading="lazy"
                  />
                  <div className="absolute top-3.5 left-3.5 bg-white/90 backdrop-blur-xs px-3 py-1 rounded-full text-[9px] font-display font-semibold tracking-widest uppercase text-neutral-800">
                    {item.color}
                  </div>
                </div>

                <div className="flex items-baseline justify-between pt-1">
                  <div>
                    <h3 className="font-serif text-base sm:text-lg font-normal text-neutral-900 group-hover:text-black transition-colors m-0">
                      {item.title}
                    </h3>
                    <p className="font-body text-xs text-neutral-500 m-0 mt-0.5">
                      100% Cotton Weave
                    </p>
                  </div>
                  <span className="font-display text-xs font-semibold text-neutral-900">
                    {item.price}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================
          3. ATELIER EDITORIAL MANIFESTO (QUIET LUXURY BREAK)
         ======================================================== */}
      <section
        id="editorial"
        ref={editorialRef}
        className="py-24 sm:py-32 bg-neutral-900 text-white overflow-hidden"
        aria-label="Editorial Campaign"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-7 space-y-6 sm:space-y-8">
              <span className="font-display text-[10px] font-bold tracking-[0.3em] uppercase text-neutral-400 block">
                The Atelier Manifesto
              </span>
              <h2 className="font-serif font-normal text-3xl sm:text-5xl lg:text-6xl tracking-tight text-white leading-tight m-0">
                &ldquo;We create for the woman who claims space without asking.&rdquo;
              </h2>
              <p className="font-body text-base sm:text-lg leading-relaxed text-neutral-300 max-w-xl m-0">
                Clean proportions. Uncompromising drape. Zero noise. Designed with architectural discipline in New York to honor the natural posture and silhouette of modern presence.
              </p>
              <div className="pt-2">
                <Link
                  to="/collections/all"
                  className="crush-btn crush-btn-light-primary"
                >
                  <span>Explore The Lookbook</span>
                  <span className="group-hover-arrow ml-1">→</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative aspect-[4/5] rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-neutral-800">
                <img
                  src="https://cdn.shopify.com/s/files/1/0844/4359/4861/files/245b7f1e-28db-4c81-8b01-52504930113f-Max-Origin.webp?v=1793609651"
                  alt="CRUSH Editorial Silhouette in Motion"
                  className="w-full h-full object-cover object-top"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

const SIGNATURE_EDITIONS = [
  {
    id: 'edition-khaki',
    title: 'Frill Tie Shoulder Mini',
    color: 'Natural Khaki',
    price: '$31.99',
    image: 'https://cdn.shopify.com/s/files/1/0844/4359/4861/files/4a5c9b52-89bf-4835-9201-11dd8247d95a-Max-Origin.webp?v=1793609651',
    href: '/products/frill-tie-shoulder-mini-dress?Color=Khaki',
  },
  {
    id: 'edition-noir',
    title: 'Frill Tie Shoulder Mini',
    color: 'Midnight Noir',
    price: '$31.99',
    image: 'https://cdn.shopify.com/s/files/1/0844/4359/4861/files/06a7c83488f94c948aa93f313cbf19c2-Max-Origin.webp?v=1793609652',
    href: '/products/frill-tie-shoulder-mini-dress?Color=Black',
  },
  {
    id: 'edition-earth',
    title: 'Frill Tie Shoulder Mini',
    color: 'Earth Brown',
    price: '$31.99',
    image: 'https://cdn.shopify.com/s/files/1/0844/4359/4861/files/0bba3306-63ad-4175-bdb6-27554f82b875-Max-Origin.webp?v=1793609652',
    href: '/products/frill-tie-shoulder-mini-dress?Color=Brown',
  },
];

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
