import {Link, useLoaderData} from 'react-router';
import type {Route} from './+types/collections._index';
import {ATELIER_CATEGORIES, matchesCategory} from '~/lib/catalog';

export const meta: Route.MetaFunction = () => {
  return [
    {title: 'CRUSH CLOTHING | Collections Directory'},
    {
      name: 'description',
      content:
        'Explore the live collections of CRUSH CLOTHING organized by category: Dresses, Sets & Co-ords, Tops, Denim & Bottoms, and Outerwear.',
    },
  ];
};

export async function loader({context}: Route.LoaderArgs) {
  const {storefront} = context;
  let collections: any[] = [];
  let products: any[] = [];

  try {
    const res = await storefront.query(COLLECTIONS_DIRECTORY_QUERY);
    collections = res?.collections?.nodes || [];
    products = res?.products?.nodes || [];
  } catch {
    collections = [];
    products = [];
  }

  return {collections, products};
}

export default function CollectionsIndex() {
  const {collections, products} = useLoaderData<typeof loader>();

  const categories = ATELIER_CATEGORIES.map((cat) => {
    const matchedCollection = collections.find(
      (c: any) =>
        c.handle?.toLowerCase() === cat.id ||
        c.title?.toLowerCase() === cat.title.toLowerCase(),
    );
    const matchingProducts = products.filter((p: any) =>
      matchesCategory(p, cat.id),
    );
    const liveImage =
      matchedCollection?.image?.url ||
      matchingProducts[0]?.featuredImage?.url ||
      null;

    return {
      ...cat,
      count: matchingProducts.length,
      image: liveImage,
      url: `/collections/${cat.id}`,
    };
  });

  // Include any additional live custom Shopify collections beyond core categories
  const customCollections = collections.filter(
    (c: any) =>
      c.handle !== 'frontpage' &&
      !ATELIER_CATEGORIES.some((cat) => cat.id === c.handle?.toLowerCase()),
  );

  return (
    <div className="crush-collections-index bg-[var(--color-ivory)] text-[var(--color-ink)] min-h-screen">
      {/* Editorial Header */}
      <div className="border-b border-[var(--color-stone)] py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3">
              <span className="font-display text-[10px] font-semibold tracking-[0.3em] uppercase text-[var(--color-ink)]/50 block">
                Atelier Directory · Live Catalog
              </span>
              <h1 className="font-editorial font-bold text-4xl sm:text-6xl tracking-tight text-[var(--color-ink)] m-0 leading-tight">
                Collections
              </h1>
              <p className="font-body text-base text-[var(--color-ink)]/75 max-w-xl leading-relaxed m-0">
                Browse live pieces organized category-wise across Dresses, Sets &amp; Co-ords, Tops, Denim &amp; Bottoms, and Outerwear.
              </p>
            </div>

            <Link
              to="/collections/all"
              className="crush-btn crush-btn-primary shrink-0"
            >
              View All Live Products ({products.length}) →
            </Link>
          </div>
        </div>
      </div>

      {/* Category Discovery Cards */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={cat.url}
              className="group block relative overflow-hidden rounded-3xl bg-[#1C1917] aspect-[16/10] border border-[#E7E0D6] no-underline shadow-sm hover:shadow-xl transition-all"
            >
              {cat.image ? (
                <img
                  src={cat.image}
                  alt={cat.title}
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-700 opacity-85 group-hover:opacity-95"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#292524] via-[#1C1917] to-[#141210]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

              <div className="absolute top-5 left-6 right-6 flex items-center justify-between">
                <span className="font-display text-[10px] font-semibold tracking-[0.25em] text-white/80 uppercase">
                  {cat.number} // {cat.shortTitle}
                </span>
                <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-[10px] font-display uppercase tracking-widest font-semibold text-white">
                  {cat.count > 0 ? `${cat.count} Live` : 'Launching Soon'}
                </span>
              </div>

              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 flex flex-col justify-end">
                <div className="flex items-center justify-between mb-1.5">
                  <h2 className="font-editorial font-semibold text-2xl sm:text-3xl text-white m-0">
                    {cat.title}
                  </h2>
                  <span className="font-display text-xs tracking-widest uppercase text-white flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    Explore →
                  </span>
                </div>
                <p className="font-body text-xs sm:text-sm text-neutral-300 m-0">
                  {cat.tagline}
                </p>
              </div>
            </Link>
          ))}
        </div>

        {customCollections.length > 0 && (
          <div className="space-y-6 pt-8 border-t border-[#E7E0D6]">
            <h2 className="font-editorial text-2xl sm:text-3xl text-[#1C1917] m-0">
              Curated Store Collections
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {customCollections.map((col: any) => (
                <Link
                  key={col.id}
                  to={`/collections/${col.handle}`}
                  className="group block relative overflow-hidden rounded-2xl bg-[#1C1917] aspect-[4/3] border border-[#E7E0D6] no-underline"
                >
                  {col.image?.url ? (
                    <img
                      src={col.image.url}
                      alt={col.image.altText || col.title}
                      className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500 opacity-85"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#292524] to-[#141210]" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-6 flex items-end justify-between">
                    <h3 className="font-display text-xl font-semibold text-white m-0">
                      {col.title}
                    </h3>
                    <span className="font-display text-xs uppercase tracking-widest text-white group-hover:translate-x-1 transition-transform">
                      Shop →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const COLLECTIONS_DIRECTORY_QUERY = `#graphql
  query CollectionsDirectory(
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    collections(first: 20) {
      nodes {
        id
        handle
        title
        image {
          url
          altText
        }
      }
    }
    products(first: 50, sortKey: UPDATED_AT, reverse: true) {
      nodes {
        id
        handle
        title
        productType
        tags
        collections(first: 5) {
          nodes {
            handle
            title
          }
        }
        featuredImage {
          url
          altText
        }
      }
    }
  }
` as const;
