import {Link} from 'react-router';
import {DAILY_WEAR_ROUTE} from '~/lib/dailyWearEdit';
import type {ResolvedDailyWearItem} from '~/lib/dailyWearQuery';
import {optimizeImageUrl} from '~/lib/catalog';

interface DailyWearBannerProps {
  items: ResolvedDailyWearItem[];
}

export function DailyWearBanner({items}: DailyWearBannerProps) {
  const safeItems = items.slice(0, 8);
  const numericPrices = safeItems
    .map((it) => Number(it.price?.amount))
    .filter((n) => Number.isFinite(n) && n > 0);
  const minPrice = numericPrices.length ? Math.min(...numericPrices) : 18.99;
  const maxPrice = numericPrices.length ? Math.max(...numericPrices) : 35.99;
  const rangeLabel = `$${Math.floor(minPrice)}–$${Math.ceil(maxPrice)}`;
  const startLabel = `$${minPrice.toFixed(2)}`;

  return (
    <section
      aria-label="1 Pair of Jeans, 8 Tops — Daily Wear Capsule"
      className="relative overflow-hidden border-b border-[#D4AF37]/25 bg-[#0B0B0B] text-[#F5EFE5] py-14 sm:py-20 lg:py-24"
    >
      {/* Ambient Editorial Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#D4AF37]/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 right-0 h-96 w-96 rounded-full bg-[#E8C5A5]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_75%_50%,rgba(245,239,229,0.06),transparent_70%)]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* LEFT: Emotional Editorial Story & High-Intent CTA */}
          <div className="lg:col-span-5 space-y-5 sm:space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-3.5 py-1.5">
              <span
                aria-hidden="true"
                className="text-[10px] text-[#F7DF9E]"
              >
                ✦
              </span>
              <span className="font-display text-[10px] font-bold uppercase tracking-[0.24em] text-[#F7DF9E]">
                The Daily Capsule · Starting At {startLabel}
              </span>
            </div>

            <div className="space-y-1.5">
              <h2 className="m-0 font-editorial text-[2.4rem] sm:text-5xl lg:text-[3.4rem] font-semibold tracking-[-0.03em] leading-[1.03] text-[#F5EFE5]">
                1 Pair of Jeans.
                <span className="block italic font-medium bg-gradient-to-r from-[#F5EFE5] via-[#E8D5A8] to-[#D4AF37] bg-clip-text text-transparent mt-1">
                  8 Effortless Tops.
                </span>
              </h2>
            </div>

            <p className="m-0 font-body text-sm sm:text-[15px] leading-[1.68] text-[#D8D0C4] max-w-lg">
              You don&apos;t need a new closet — just the right rotations. From
              Monday matcha runs to Saturday candlelit dinners, eight sculpted
              tops curated in calm, elevated shades to transform the one pair of
              jeans you already live in.
            </p>

            {/* Minimal Emotional Value Strip */}
            <div className="grid grid-cols-3 gap-3 rounded-2xl border border-[#F5EFE5]/12 bg-white/[0.03] p-3.5 sm:p-4 backdrop-blur-sm">
              <div className="space-y-0.5">
                <span className="block font-editorial text-xl sm:text-2xl font-semibold text-[#F5EFE5] leading-none">
                  {rangeLabel}
                </span>
                <span className="block font-display text-[9px] sm:text-[10px] uppercase tracking-[0.14em] text-[#B6ACA0]">
                  Price Range
                </span>
              </div>
              <div className="space-y-0.5 border-l border-[#F5EFE5]/12 pl-3">
                <span className="block font-editorial text-xl sm:text-2xl font-semibold text-[#F7DF9E] leading-none">
                  8 Days
                </span>
                <span className="block font-display text-[9px] sm:text-[10px] uppercase tracking-[0.14em] text-[#B6ACA0]">
                  Zero Repeats
                </span>
              </div>
              <div className="space-y-0.5 border-l border-[#F5EFE5]/12 pl-3">
                <span className="block font-editorial text-xl sm:text-2xl font-semibold text-[#F5EFE5] leading-none">
                  1 Denim
                </span>
                <span className="block font-display text-[9px] sm:text-[10px] uppercase tracking-[0.14em] text-[#B6ACA0]">
                  Endless Fits
                </span>
              </div>
            </div>

            {/* Highlighted Limited Stock Urgency Bar */}
            <div className="flex items-center gap-2.5 rounded-xl border border-amber-400/45 bg-amber-500/12 px-3.5 py-2.5">
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full bg-amber-400 animate-pulse"
              />
              <span className="font-display text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.14em] text-amber-200">
                Limited Stock Available — Small-batch pieces sell out fast
              </span>
            </div>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <Link
                to={DAILY_WEAR_ROUTE}
                className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-[#F5EFE5] px-7 py-4 font-display text-[11px] font-bold uppercase tracking-[0.2em] text-[#0B0B0B] no-underline shadow-[0_12px_32px_rgba(245,239,229,0.18)] transition-all duration-300 hover:bg-white hover:-translate-y-0.5"
              >
                <span>Shop All 8 Tops</span>
                <span className="transition-transform duration-300 group-hover:translate-x-1">
                  →
                </span>
              </Link>
              <Link
                to={DAILY_WEAR_ROUTE}
                className="inline-flex items-center justify-center rounded-full border border-[#F5EFE5]/25 bg-transparent px-6 py-3.5 font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F5EFE5] no-underline transition-colors duration-300 hover:border-[#D4AF37] hover:text-[#F7DF9E]"
              >
                Explore The Lookbook
              </Link>
            </div>

            {/* Color Palette Dots Preview */}
            <div className="flex items-center gap-2.5 pt-1">
              <div className="flex items-center -space-x-1.5">
                {safeItems.map((item) => (
                  <span
                    key={item.config.id}
                    title={item.config.color}
                    className="h-4 w-4 rounded-full border border-[#0B0B0B] shadow-sm"
                    style={{backgroundColor: item.config.swatchHex}}
                  />
                ))}
              </div>
              <span className="font-body text-[11px] text-[#B6ACA0]">
                Hand-picked shades · Click anywhere to shop the edit
              </span>
            </div>
          </div>

          {/* RIGHT: Interactive 8-Look Editorial Collage */}
          <div className="lg:col-span-7">
            <Link
              to={DAILY_WEAR_ROUTE}
              className="group/collage block no-underline"
              aria-label="Open the 1 Pair of Jeans, 8 Tops capsule edit"
            >
              <div className="grid grid-cols-4 gap-2 sm:gap-3">
                {safeItems.map((item, idx) => (
                  <div
                    key={item.config.id}
                    className={`relative aspect-[3/4] overflow-hidden rounded-xl sm:rounded-2xl border border-[#F5EFE5]/15 bg-[#181715] shadow-[0_14px_30px_rgba(0,0,0,0.45)] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/collage:border-[#D4AF37]/35 ${
                      idx % 2 === 1 ? 'sm:translate-y-3' : 'sm:-translate-y-1'
                    } hover:!z-10 hover:!scale-[1.04] hover:!border-[#D4AF37]`}
                  >
                    {item.imageUrl ? (
                      <img
                        src={
                          item.imageUrl.startsWith('/')
                            ? item.imageUrl
                            : optimizeImageUrl(item.imageUrl, 360)
                        }
                        alt={item.imageAlt}
                        width={360}
                        height={480}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/collage:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[#1E1C19] p-2 text-center">
                        <span className="font-display text-[9px] uppercase tracking-widest text-[#B6ACA0]">
                          {item.config.color}
                        </span>
                      </div>
                    )}

                    {/* Subtle Gradient for Readability */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent"
                    />

                    {/* Top Index Pill */}
                    <div className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2 rounded-full bg-black/55 px-1.5 py-0.5 backdrop-blur-md border border-white/15">
                      <span className="font-mono text-[8px] sm:text-[9px] font-bold tracking-wider text-[#F7DF9E]">
                        {item.config.indexLabel}
                      </span>
                    </div>

                    {/* Bottom Shade Label */}
                    <div className="absolute inset-x-1.5 bottom-1.5 sm:inset-x-2 sm:bottom-2 flex items-end justify-between gap-1">
                      <span className="truncate font-display text-[8px] sm:text-[9px] font-semibold uppercase tracking-[0.12em] text-[#F5EFE5]">
                        {item.config.color}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
