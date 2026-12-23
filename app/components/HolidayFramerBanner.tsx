import {useEffect, useMemo, useState} from 'react';
import {Link} from 'react-router';
import {optimizeImageUrl} from '~/lib/catalog';
import {
  isHolidaySeasonActive,
  NEW_YEAR_TARGET_ISO,
} from '~/lib/holidaySchedule';

interface HolidayProduct {
  id?: string;
  handle?: string;
  title?: string;
  featuredImage?: {url?: string} | null;
}

interface HolidayFramerBannerProps {
  featuredProducts?: HolidayProduct[];
}

interface CountdownParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
}

function getInitialCountdown(): CountdownParts {
  return {days: '--', hours: '--', minutes: '--', seconds: '--'};
}

function getCountdown(): CountdownParts {
  const diff = Math.max(
    0,
    new Date(NEW_YEAR_TARGET_ISO).getTime() - Date.now(),
  );
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    days: pad(days),
    hours: pad(hours),
    minutes: pad(minutes),
    seconds: pad(seconds),
  };
}

/**
 * Full-bleed interactive Christmas & New Year editorial stage using
 * GPU-accelerated CSS 3D transitions (zero heavy JS animation bundle).
 * Auto-scheduled through Jan 1, then automatically hides on Jan 2.
 */
export function HolidayFramerBanner({
  featuredProducts = [],
}: HolidayFramerBannerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [passFlipped, setPassFlipped] = useState(false);
  const [countdown, setCountdown] = useState<CountdownParts>(getInitialCountdown);

  const deck = useMemo(
    () =>
      featuredProducts
        .filter((p) => Boolean(p?.featuredImage?.url))
        .slice(0, 4),
    [featuredProducts],
  );

  useEffect(() => {
    if (!isHolidaySeasonActive()) return;
    setCountdown(getCountdown());
    const timer = window.setInterval(() => {
      setCountdown(getCountdown());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!isHolidaySeasonActive()) return null;

  const activePiece = deck[activeIndex] || deck[0];

  return (
    <section
      id="holiday-poster"
      className="relative w-full overflow-hidden bg-gradient-to-b from-[#0A0C10] via-[#111915] to-[#0B0B0F] text-white py-14 sm:py-20 lg:py-24 border-y border-[#D4AF37]/25"
      aria-label="Merry Christmas and Happy New Year Interactive Holiday Showcase"
    >
      {/* Ambient Depth Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/4 w-[420px] h-[420px] rounded-full bg-[#D4AF37]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 right-1/5 w-[420px] h-[420px] rounded-full bg-emerald-800/20 blur-3xl"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* LEFT: Editorial Copy, Live New Year Countdown & 3D Flip VIP Pass */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-[#D4AF37]/40 text-[#FDE68A] text-[10px] font-bold uppercase tracking-[0.22em]">
                <span aria-hidden="true">✦</span>
                <span>Winter Atelier · Till Jan 1</span>
              </span>
            </div>

            <div className="space-y-3">
              <h2 className="font-editorial text-4xl sm:text-5xl lg:text-[3.75rem] font-semibold tracking-tight leading-[1.06] text-white m-0">
                Merry Christmas &amp;{' '}
                <span className="inline-block pr-2 italic font-normal bg-gradient-to-r from-[#FDE68A] via-[#FFF3C4] to-[#D4AF37] bg-clip-text text-transparent">
                  Happy New Year
                </span>
              </h2>
              <p className="font-body text-sm sm:text-base text-neutral-300 max-w-xl leading-relaxed">
                Step into our seasonal Midnight Atelier. Sign in or join free
                before New Year&apos;s Day to unlock upcoming VIP holiday
                offers, early drops &amp; member-only perks.
              </p>
            </div>

            {/* Live New Year Countdown */}
            <div
              className="inline-grid grid-cols-4 gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-2xl bg-white/[0.04] border border-white/10 backdrop-blur-xs"
              aria-label="Countdown to New Year 2027"
            >
              {[
                {label: 'Days', value: countdown.days},
                {label: 'Hours', value: countdown.hours},
                {label: 'Mins', value: countdown.minutes},
                {label: 'Secs', value: countdown.seconds},
              ].map((item) => (
                <div
                  key={item.label}
                  className="px-2.5 sm:px-3 py-2 rounded-xl bg-black/40 border border-[#D4AF37]/25 text-center min-w-[54px] sm:min-w-[64px]"
                >
                  <span className="block font-editorial text-lg sm:text-2xl font-semibold text-[#FDE68A] tabular-nums">
                    {item.value}
                  </span>
                  <span className="block font-display text-[9px] uppercase tracking-[0.2em] text-neutral-400">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Interactive 3D Flip VIP Invitation Pass */}
            <div className="[perspective:1000px] max-w-xl">
              <div
                onClick={() => setPassFlipped((prev) => !prev)}
                style={{
                  transformStyle: 'preserve-3d',
                  transform: passFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                  transition: 'transform 600ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
                className="relative cursor-pointer rounded-2xl border border-[#D4AF37]/40 bg-gradient-to-r from-white/[0.08] via-[#D4AF37]/10 to-white/[0.04] p-4 sm:p-5 backdrop-blur-md"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setPassFlipped((prev) => !prev);
                  }
                }}
                aria-label="Flip VIP Holiday Invitation Card"
              >
                <div
                  style={{
                    transform: passFlipped ? 'rotateY(180deg)' : 'none',
                  }}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <span className="block font-display text-[10px] uppercase tracking-[0.22em] text-[#FDE68A]">
                      {passFlipped
                        ? '✦ VIP Access Unlocked'
                        : '✦ Interactive VIP Holiday Pass'}
                    </span>
                    <p className="font-body text-xs sm:text-sm text-neutral-200 mt-1 mb-0">
                      {passFlipped
                        ? 'Sign in with your CRUSH account to receive upcoming member-only New Year offers first.'
                        : 'Tap this pass to flip — or sign in directly below for VIP holiday offers.'}
                    </p>
                  </div>
                  <span className="shrink-0 self-start sm:self-center px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[10px] font-display uppercase tracking-[0.16em] text-white">
                    {passFlipped ? 'Flipped ↻' : 'Flip Pass ↻'}
                  </span>
                </div>
              </div>
            </div>

            {/* Primary Engagement CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <Link
                to="/account?tab=login"
                className="crush-gold-cta inline-flex w-full sm:w-auto items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-gradient-to-r from-[#E6C785] via-[#F7DF9E] to-[#D4AF37] text-[#1C1917] font-display text-xs font-bold uppercase tracking-[0.18em] shadow-[0_0_24px_rgba(230,199,133,0.3)] hover:scale-[1.02] active:scale-[0.98] transition-transform"
              >
                <span>Sign In for Special Offers</span>
                <span aria-hidden="true">→</span>
              </Link>

              <Link
                to="/account?tab=signup"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white/10 text-white border border-white/25 font-display text-xs font-semibold uppercase tracking-[0.16em] hover:bg-white/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                <span>Create Free Account</span>
              </Link>
            </div>
          </div>

          {/* RIGHT: Interactive 3D Fanned Lookbook Deck */}
          <div className="lg:col-span-5 flex flex-col items-center">
            {deck.length > 0 && (
              <div className="w-full max-w-[270px] sm:max-w-[350px] space-y-4 pr-3 sm:pr-0">
                <div className="relative h-[380px] sm:h-[450px] w-full [perspective:1200px]">
                  {deck.map((item, idx) => {
                    const offset =
                      (idx - activeIndex + deck.length) % deck.length;
                    const isFront = offset === 0;
                    return (
                      <div
                        key={item.id || item.handle || idx}
                        role="button"
                        tabIndex={isFront ? -1 : 0}
                        aria-label={`Select holiday look ${idx + 1}: ${item.title || 'Look'}`}
                        onClick={() => {
                          if (!isFront) setActiveIndex(idx);
                        }}
                        onKeyDown={(e) => {
                          if (!isFront && (e.key === 'Enter' || e.key === ' ')) {
                            e.preventDefault();
                            setActiveIndex(idx);
                          }
                        }}
                        style={{
                          transform: `translate3d(${offset * 12}px, ${offset * 8}px, 0) scale(${1 - offset * 0.055}) rotate(${offset * 2}deg)`,
                          opacity: offset > 2 ? 0 : 1 - offset * 0.18,
                          zIndex: deck.length - offset,
                          transition:
                            'transform 480ms cubic-bezier(0.16, 1, 0.3, 1), opacity 350ms ease',
                        }}
                        className={`absolute inset-0 rounded-2xl overflow-hidden border shadow-2xl cursor-pointer ${
                          isFront
                            ? 'border-[#D4AF37]/60 hover:-translate-y-1.5'
                            : 'border-white/15'
                        }`}
                      >
                        <img
                          src={optimizeImageUrl(item.featuredImage?.url, 480)}
                          alt={item.title || 'Holiday Look'}
                          loading="lazy"
                          decoding="async"
                          fetchPriority="low"
                          className="w-full h-full object-cover object-top"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                        <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-black/55 backdrop-blur-xs border border-[#FDE68A]/35 text-[10px] font-display uppercase tracking-[0.18em] text-[#FDE68A]">
                          Look 0{idx + 1} / 0{deck.length}
                        </div>
                        {isFront && (
                          <Link
                            to={
                              item.handle
                                ? `/products/${item.handle}`
                                : '/collections/dresses'
                            }
                            className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3 group"
                          >
                            <div>
                              <span className="block font-display text-[10px] uppercase tracking-[0.2em] text-[#FDE68A]">
                                Festive Spotlight
                              </span>
                              <span className="block font-editorial text-lg text-white leading-snug line-clamp-1">
                                {item.title}
                              </span>
                            </div>
                            <span className="shrink-0 w-9 h-9 rounded-full bg-[#E6C785] text-[#1C1917] flex items-center justify-center text-sm font-bold group-hover:scale-110 transition-transform">
                              →
                            </span>
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Deck Controls */}
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-1.5">
                    {deck.map((item, idx) => (
                      <button
                        key={item.id || idx}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        aria-label={`View holiday look ${idx + 1}`}
                        className={`h-1.5 rounded-full transition-all cursor-pointer border-0 ${
                          idx === activeIndex
                            ? 'w-6 bg-[#E6C785]'
                            : 'w-2 bg-white/30 hover:bg-white/60'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((prev) => (prev + 1) % deck.length)
                    }
                    className="px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-[10px] font-display uppercase tracking-[0.18em] text-[#FDE68A] cursor-pointer transition-colors"
                  >
                    Next Look ({activePiece ? `${activeIndex + 1}/${deck.length}` : ''}) →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
