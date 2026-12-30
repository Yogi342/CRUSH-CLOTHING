import {useState} from 'react';
import {Link, useLoaderData} from 'react-router';
import {CartForm, Money, type OptimisticCartLineInput} from '@shopify/hydrogen';
import type {Route} from './+types/daily-wear';
import {buildSeoMeta} from '~/lib/seo';
import {optimizeImageUrl} from '~/lib/catalog';
import {
  DAILY_WEAR_QUERY,
  resolveDailyWearItems,
  type ResolvedDailyWearItem,
} from '~/lib/dailyWearQuery';
import {useAside} from '~/components/Aside';

export const meta: Route.MetaFunction = ({data}) => {
  const origin = data?.origin || '';
  const heroImg = data?.items?.[0]?.imageUrl || null;
  return buildSeoMeta({
    title: '1 Pair of Jeans, 8 Tops | Daily Wear Edit | CRUSH CLOTHING',
    description:
      'Discover our curated capsule of 8 everyday tops — starting at $18.99 in hand-picked shades designed to pair effortlessly with the jeans you already live in.',
    url: origin ? `${origin}/daily-wear` : undefined,
    image: heroImg,
    type: 'website',
  });
};

export async function loader({request, context}: Route.LoaderArgs) {
  const {storefront} = context;
  const origin = new URL(request.url).origin;

  const res = await storefront
    .query(DAILY_WEAR_QUERY, {cache: storefront.CacheShort()})
    .catch((err: Error) => {
      console.error('Daily wear capsule query failed:', err);
      return null;
    });

  const items = resolveDailyWearItems(res);

  return {
    origin,
    items,
  };
}

export default function DailyWearCapsulePage() {
  const {origin, items} = useLoaderData<typeof loader>();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: '1 Pair of Jeans. 8 Tops. — Daily Wear Capsule',
    description:
      'Eight sculpted daily-wear tops curated to pair effortlessly with your favorite pair of jeans.',
    url: `${origin}/daily-wear`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: items.length,
      itemListElement: items.map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${origin}${item.url}`,
        name: `${item.title} — ${item.config.color}`,
      })),
    },
  };

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#F5EFE5]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{__html: JSON.stringify(jsonLd)}}
      />

      {/* Editorial Campaign Hero */}
      <section className="relative overflow-hidden border-b border-[#F5EFE5]/12 py-12 sm:py-16 lg:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-[#D4AF37]/10 blur-3xl"
        />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start gap-5 max-w-3xl">
            <Link
              to="/"
              className="inline-flex items-center gap-2 font-display text-[10px] font-bold uppercase tracking-[0.22em] text-[#B6ACA0] no-underline hover:text-[#F5EFE5] transition-colors"
            >
              <span>← Back to Atelier</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-3.5 py-1">
                <span aria-hidden="true" className="text-[10px] text-[#F7DF9E]">
                  ✦
                </span>
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.22em] text-[#F7DF9E]">
                  Curated Daily Wear Capsule · Starting At $18.99
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-500/15 px-3 py-1">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse"
                />
                <span className="font-display text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.18em] text-amber-200">
                  Limited Stock · Small Batch
                </span>
              </div>
            </div>

            <h1 className="m-0 font-editorial text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.03em] leading-[1.04] text-[#F5EFE5]">
              1 Pair of Jeans.{' '}
              <span className="italic font-medium bg-gradient-to-r from-[#F5EFE5] via-[#E8D5A8] to-[#D4AF37] bg-clip-text text-transparent">
                8 Tops.
              </span>
            </h1>

            <p className="m-0 font-body text-sm sm:text-base leading-relaxed text-[#D8D0C4] max-w-2xl">
              Eight effortless silhouettes selected in their exact signature
              shades — designed so one great pair of jeans carries you through
              the entire week with zero effort and maximum confidence.
            </p>

            {/* Color Palette Strip */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {items.map((item) => (
                <a
                  key={item.config.id}
                  href={`#look-${item.config.indexLabel}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#F5EFE5]/15 bg-white/[0.04] px-3 py-1 font-display text-[9px] uppercase tracking-[0.14em] text-[#E8E1D6] no-underline hover:border-[#D4AF37]/60 hover:text-[#F7DF9E] transition-colors"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-white/25"
                    style={{backgroundColor: item.config.swatchHex}}
                  />
                  <span>
                    {item.config.indexLabel} · {item.config.color}
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8-Product Capsule Grid */}
      <section
        aria-label="8 Daily Wear Tops"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {items.map((item) => (
            <DailyWearProductCard key={item.config.id} item={item} />
          ))}
        </div>

        {/* Bottom Editorial Reassurance */}
        <div className="mt-14 rounded-3xl border border-[#F5EFE5]/15 bg-white/[0.03] p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <span className="font-display text-[10px] font-bold uppercase tracking-[0.22em] text-[#F7DF9E]">
              ✦ Mix, Match &amp; Save
            </span>
            <h2 className="m-0 font-editorial text-2xl sm:text-3xl font-semibold text-[#F5EFE5]">
              Build your weekly rotation today.
            </h2>
            <p className="m-0 font-body text-xs sm:text-sm text-[#B6ACA0]">
              Each piece pairs cleanly with straight-leg, wide-leg, or high-waisted denim. Tap any look to view full sizing charts and fit guidance.
            </p>
          </div>
          <Link
            to="/collections/tops"
            className="shrink-0 inline-flex items-center justify-center rounded-full bg-[#F5EFE5] px-7 py-3.5 font-display text-[11px] font-bold uppercase tracking-[0.18em] text-[#0B0B0B] no-underline hover:bg-white transition-colors"
          >
            Browse All Tops →
          </Link>
        </div>
      </section>
    </div>
  );
}

function DailyWearProductCard({item}: {item: ResolvedDailyWearItem}) {
  const {open} = useAside();
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    item.defaultVariantId,
  );

  const activeSize = item.sizeVariants.find((v) => v.id === selectedVariantId);
  const canAdd = Boolean(selectedVariantId && (activeSize?.availableForSale ?? item.availableForSale));

  const lines: OptimisticCartLineInput[] = selectedVariantId
    ? [{merchandiseId: selectedVariantId, quantity: 1}]
    : [];

  return (
    <article
      id={`look-${item.config.indexLabel}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#F5EFE5]/12 bg-[#141311] shadow-[0_18px_40px_rgba(0,0,0,0.45)] transition-all duration-300 hover:border-[#D4AF37]/45"
    >
      {/* Product Photo in Exact Requested Color */}
      <Link
        to={item.url}
        className="relative block aspect-[3/4] w-full overflow-hidden bg-[#1D1B18]"
      >
        {item.imageUrl ? (
          <img
            src={
              item.imageUrl.startsWith('/')
                ? item.imageUrl
                : optimizeImageUrl(item.imageUrl, 540)
            }
            alt={item.imageAlt}
            width={540}
            height={720}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-widest text-[#B6ACA0]">
            {item.config.color}
          </div>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 to-transparent"
        />

        {/* Look Number & Day Badge */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 backdrop-blur-md border border-white/15">
          <span className="font-mono text-[10px] font-bold text-[#F7DF9E]">
            {item.config.indexLabel}
          </span>
          <span className="font-display text-[9px] uppercase tracking-[0.14em] text-[#F5EFE5]">
            {item.config.dayLabel}
          </span>
        </div>

        {/* Top Right Limited Stock Badge */}
        {item.availableForSale && (
          <div className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-amber-500/90 px-2 py-0.5 backdrop-blur-md shadow-sm">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[#0B0B0B] animate-pulse"
            />
            <span className="font-display text-[8px] font-bold uppercase tracking-[0.14em] text-[#0B0B0B]">
              Limited Stock
            </span>
          </div>
        )}

        {/* Selected Color Pill */}
        <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 backdrop-blur-md border border-white/15">
          <span
            className="h-2.5 w-2.5 rounded-full border border-white/40"
            style={{backgroundColor: item.config.swatchHex}}
          />
          <span className="font-display text-[9px] font-bold uppercase tracking-[0.14em] text-[#F5EFE5]">
            {item.config.color}
          </span>
        </div>
      </Link>

      {/* Card Body */}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="space-y-1">
          <span className="block font-display text-[9px] font-bold uppercase tracking-[0.18em] text-[#D4AF37]">
            {item.config.moodLabel}
          </span>
          <Link
            to={item.url}
            className="block font-serif text-[15px] font-semibold leading-snug text-[#F5EFE5] no-underline hover:text-[#F7DF9E] transition-colors line-clamp-2"
          >
            {item.title}
          </Link>
          <p className="m-0 font-body text-[11px] leading-relaxed text-[#A89F92]">
            {item.config.stylingNote}
          </p>
        </div>

        {/* Price Row */}
        <div className="flex items-center justify-between border-t border-[#F5EFE5]/10 pt-2.5">
          <span className="font-display text-sm font-bold text-[#F5EFE5]">
            <Money data={item.price} />
          </span>
          <Link
            to={item.url}
            className="font-display text-[9px] font-bold uppercase tracking-[0.16em] text-[#D4AF37] no-underline hover:underline"
          >
            Details &amp; Chart →
          </Link>
        </div>

        {/* Size Selector Pills */}
        {item.sizeVariants.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            {item.sizeVariants.slice(0, 6).map((sv) => {
              const isSelected = sv.id === selectedVariantId;
              return (
                <button
                  key={sv.id}
                  type="button"
                  disabled={!sv.availableForSale}
                  onClick={() => setSelectedVariantId(sv.id)}
                  className={`min-w-[34px] rounded-lg px-2 py-1 font-display text-[10px] font-bold uppercase transition-colors cursor-pointer ${
                    !sv.availableForSale
                      ? 'border border-[#F5EFE5]/10 bg-transparent text-[#6B645A] line-through cursor-not-allowed'
                      : isSelected
                      ? 'border border-[#F5EFE5] bg-[#F5EFE5] text-[#0B0B0B]'
                      : 'border border-[#F5EFE5]/20 bg-transparent text-[#F5EFE5] hover:border-[#D4AF37]'
                  }`}
                >
                  {sv.size}
                </button>
              );
            })}
          </div>
        )}

        {/* Quick Add to Bag */}
        <div className="mt-auto pt-1">
          {canAdd ? (
            <CartForm
              route="/cart"
              action={CartForm.ACTIONS.LinesAdd}
              inputs={{lines}}
            >
              {(fetcher) => (
                <button
                  type="submit"
                  disabled={fetcher.state !== 'idle'}
                  onClick={() => open('cart')}
                  className="w-full rounded-full bg-[#F5EFE5] px-4 py-2.5 font-display text-[10px] font-bold uppercase tracking-[0.18em] text-[#0B0B0B] border-0 cursor-pointer transition-colors hover:bg-white disabled:opacity-60"
                >
                  {fetcher.state !== 'idle'
                    ? 'Adding…'
                    : `Add ${activeSize?.size && activeSize.size !== 'One Size' ? `(${activeSize.size}) ` : ''}to Bag`}
                </button>
              )}
            </CartForm>
          ) : (
            <Link
              to={item.url}
              className="block w-full rounded-full border border-[#F5EFE5]/25 px-4 py-2.5 text-center font-display text-[10px] font-bold uppercase tracking-[0.18em] text-[#F5EFE5] no-underline hover:border-[#D4AF37]"
            >
              View Options
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
