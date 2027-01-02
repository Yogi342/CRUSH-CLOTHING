import {useEffect, useMemo, useRef, useState} from 'react';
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
import {RETURN_POLICY_SUMMARY} from '~/lib/policies';

export const meta: Route.MetaFunction = ({data}) => {
  const origin = data?.origin || '';
  const heroImg = data?.items?.[0]?.imageUrl || null;
  return buildSeoMeta({
    title: '8 Tops. Endless Outfit Possibilities. | Daily Wear | CRUSH CLOTHING',
    description:
      'Shop our curated edit of 8 everyday tops designed to pair with your favorite jeans. Tracked US shipping and 7-day returns.',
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

  const lowestAvailablePrice = useMemo(() => {
    const availablePrices = items
      .filter((item) => item.availableForSale && Number(item.price?.amount) > 0)
      .sort((a, b) => Number(a.price.amount) - Number(b.price.amount));
    return availablePrices[0]?.price || null;
  }, [items]);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: '8 Tops. Endless Outfit Possibilities. — Daily Wear Edit',
    description:
      'Eight everyday tops curated to pair effortlessly with your favorite pair of jeans.',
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

  const handleScrollToGrid = () => {
    const grid = document.getElementById('daily-wear-grid');
    if (grid) {
      grid.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#F5EFE5]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{__html: JSON.stringify(jsonLd)}}
      />

      {/* Compact Mobile-First Hero */}
      <section className="border-b border-[#F5EFE5]/12 py-5 sm:py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-[#F7DF9E]">
                  1 Pair of Jeans · Daily Wear Edit
                </span>
                {lowestAvailablePrice && (
                  <span className="rounded-full border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-2.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-[#F7DF9E]">
                    From <Money data={lowestAvailablePrice} />
                  </span>
                )}
              </div>

              <h1 className="m-0 font-editorial text-2xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight leading-[1.08] text-[#F5EFE5]">
                8 Tops. Endless Outfit Possibilities.
              </h1>

              <p className="m-0 font-body text-xs sm:text-sm leading-relaxed text-[#D8D0C4]">
                Eight everyday tops selected to pair with straight-leg, wide-leg, or high-waisted jeans. Select your size and add straight to your bag.
              </p>
            </div>

            <div className="shrink-0">
              <button
                type="button"
                onClick={handleScrollToGrid}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#F5EFE5] px-6 py-3 font-display text-[11px] font-bold uppercase tracking-[0.18em] text-[#0B0B0B] border-0 cursor-pointer hover:bg-white transition-colors"
              >
                <span>Shop the 8 Tops</span>
                <span aria-hidden="true">↓</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 8-Product Quick-Shop Grid (immediately visible above the fold on mobile) */}
      <section
        id="daily-wear-grid"
        aria-label="8 Daily Wear Tops"
        className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 pt-5 pb-10 sm:py-10 scroll-mt-16"
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {items.map((item, idx) => (
            <DailyWearProductCard key={item.config.id} item={item} index={idx} />
          ))}
        </div>

        {/* Compact Customer Trust Strip */}
        <div className="mt-8 sm:mt-12 rounded-2xl border border-[#F5EFE5]/15 bg-[#141311] p-4 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1">
              <span className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-[#F7DF9E] block">
                Secure Checkout
              </span>
              <p className="m-0 font-body text-[#D8D0C4] leading-relaxed">
                Encrypted Shopify checkout with Shop Pay, Apple Pay, and major cards.
              </p>
            </div>

            <div className="space-y-1">
              <span className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-[#F7DF9E] block">
                Tracked US Shipping
              </span>
              <p className="m-0 font-body text-[#D8D0C4] leading-relaxed">
                Estimated 7–10 business days. Exact shipping rates are calculated at checkout.{' '}
                <Link
                  to="/policies/shipping-policy"
                  className="underline underline-offset-4 text-[#F5EFE5] hover:text-[#F7DF9E]"
                >
                  Shipping Policy
                </Link>
              </p>
            </div>

            <div className="space-y-1">
              <span className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-[#F7DF9E] block">
                {RETURN_POLICY_SUMMARY.windowDays}-Day Returns
              </span>
              <p className="m-0 font-body text-[#D8D0C4] leading-relaxed">
                Return &amp; refund for damaged items or size issues within 7 days of delivery.{' '}
                <Link
                  to={RETURN_POLICY_SUMMARY.policyPath}
                  className="underline underline-offset-4 text-[#F5EFE5] hover:text-[#F7DF9E]"
                >
                  Return Policy
                </Link>
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function DailyWearProductCard({
  item,
  index,
}: {
  item: ResolvedDailyWearItem;
  index: number;
}) {
  const {open} = useAside();
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    item.defaultVariantId,
  );
  const [addedSuccess, setAddedSuccess] = useState(false);

  const activeSize = item.sizeVariants.find((v) => v.id === selectedVariantId);
  const canAdd = Boolean(
    selectedVariantId && (activeSize?.availableForSale ?? item.availableForSale),
  );

  const lines: OptimisticCartLineInput[] = selectedVariantId
    ? [
        {
          merchandiseId: selectedVariantId,
          quantity: 1,
          ...(activeSize?.variant ? {selectedVariant: activeSize.variant} : {}),
        },
      ]
    : [];

  return (
    <article
      id={`look-${item.config.indexLabel}`}
      className="group flex flex-col overflow-hidden rounded-xl sm:rounded-2xl border border-[#F5EFE5]/12 bg-[#141311] transition-colors duration-200 hover:border-[#D4AF37]/45"
    >
      {/* Product Photo in Exact Color */}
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
            loading={index < 2 ? 'eager' : 'lazy'}
            decoding="async"
            {...(index === 0 ? ({fetchpriority: 'high'} as Record<string, string>) : {})}
            className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-widest text-[#B6ACA0]">
            {item.config.color}
          </div>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 to-transparent"
        />

        {/* Look Number */}
        <div className="absolute top-2 left-2 sm:top-3 sm:left-3 flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 border border-white/15">
          <span className="font-mono text-[9px] sm:text-[10px] font-bold text-[#F7DF9E]">
            {item.config.indexLabel}
          </span>
        </div>

        {/* Selected Color Pill */}
        <div className="absolute bottom-2 left-2 sm:bottom-3 sm:left-3 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-2 py-0.5 border border-white/15 max-w-[calc(100%-16px)]">
          <span
            className="h-2 w-2 shrink-0 rounded-full border border-white/40"
            style={{backgroundColor: item.config.swatchHex}}
          />
          <span className="font-display text-[8.5px] sm:text-[9px] font-bold uppercase tracking-wider text-[#F5EFE5] truncate">
            {item.config.color}
          </span>
        </div>
      </Link>

      {/* Card Body */}
      <div className="flex flex-1 flex-col gap-2 sm:gap-2.5 p-2.5 sm:p-4">
        <div className="space-y-1">
          <Link
            to={item.url}
            className="block font-serif text-xs sm:text-[15px] font-semibold leading-snug text-[#F5EFE5] no-underline hover:text-[#F7DF9E] transition-colors line-clamp-2"
          >
            {item.title}
          </Link>
        </div>

        {/* Price & Size Guide Row */}
        <div className="flex flex-wrap items-center justify-between gap-1 border-t border-[#F5EFE5]/10 pt-2">
          <span className="font-display text-xs sm:text-sm font-bold text-[#F5EFE5]">
            <Money data={item.price} />
          </span>
          <Link
            to={item.url}
            className="font-display text-[8.5px] sm:text-[9px] font-bold uppercase tracking-wider text-[#D4AF37] no-underline hover:underline"
          >
            Size Guide →
          </Link>
        </div>

        {/* Size Selector Pills */}
        {item.sizeVariants.length > 1 && (
          <div className="flex flex-wrap gap-1 sm:gap-1.5">
            {item.sizeVariants.slice(0, 6).map((sv) => {
              const isSelected = sv.id === selectedVariantId;
              return (
                <button
                  key={sv.id}
                  type="button"
                  disabled={!sv.availableForSale}
                  onClick={() => {
                    setSelectedVariantId(sv.id);
                    setAddedSuccess(false);
                  }}
                  className={`min-w-[28px] sm:min-w-[34px] min-h-[28px] sm:min-h-[30px] rounded-md sm:rounded-lg px-1.5 sm:px-2 py-0.5 font-display text-[9px] sm:text-[10px] font-bold uppercase transition-colors cursor-pointer ${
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

        {/* Quick Add to Bag (confirms & opens drawer only after successful Shopify cart mutation) */}
        <div className="mt-auto pt-1">
          {canAdd ? (
            <CartForm
              route="/cart"
              action={CartForm.ACTIONS.LinesAdd}
              inputs={{lines}}
            >
              {(fetcher) => (
                <CartAddActionButton
                  fetcherState={fetcher.state}
                  fetcherData={fetcher.data}
                  sizeLabel={activeSize?.size}
                  addedSuccess={addedSuccess}
                  onMutationSuccess={() => {
                    setAddedSuccess(true);
                    open('cart');
                    setTimeout(() => setAddedSuccess(false), 2500);
                  }}
                />
              )}
            </CartForm>
          ) : (
            <Link
              to={item.url}
              className="block w-full rounded-full border border-[#F5EFE5]/25 px-3 py-2 text-center font-display text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.14em] text-[#F5EFE5] no-underline hover:border-[#D4AF37]"
            >
              Select Options
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

function CartAddActionButton({
  fetcherState,
  fetcherData,
  sizeLabel,
  addedSuccess,
  onMutationSuccess,
}: {
  fetcherState: 'idle' | 'loading' | 'submitting';
  fetcherData: any;
  sizeLabel?: string;
  addedSuccess: boolean;
  onMutationSuccess: () => void;
}) {
  const wasSubmittingRef = useRef(false);

  useEffect(() => {
    if (fetcherState !== 'idle') {
      wasSubmittingRef.current = true;
      return;
    }
    if (wasSubmittingRef.current) {
      wasSubmittingRef.current = false;
      const hasErrors =
        Array.isArray(fetcherData?.errors) && fetcherData.errors.length > 0;
      if (fetcherData?.cart?.id && !hasErrors) {
        onMutationSuccess();
      }
    }
  }, [fetcherState, fetcherData, onMutationSuccess]);

  return (
    <button
      type="submit"
      disabled={fetcherState !== 'idle'}
      className="w-full min-h-[38px] rounded-full bg-[#F5EFE5] px-3 py-2 font-display text-[9.5px] sm:text-[10px] font-bold uppercase tracking-[0.14em] text-[#0B0B0B] border-0 cursor-pointer transition-colors hover:bg-white disabled:opacity-60"
    >
      {fetcherState !== 'idle'
        ? 'Adding…'
        : addedSuccess
        ? '✓ Added to Bag'
        : `Add ${sizeLabel && sizeLabel !== 'One Size' ? `(${sizeLabel}) ` : ''}to Bag`}
    </button>
  );
}
