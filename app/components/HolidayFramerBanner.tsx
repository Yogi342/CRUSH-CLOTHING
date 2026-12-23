import {useEffect, useMemo, useRef, useState} from 'react';
import {Link} from 'react-router';
import {AnimatePresence, motion} from 'framer-motion';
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
 * Full-bleed interactive Christmas & New Year editorial stage powered by Framer Motion.
 * Auto-scheduled through Jan 1, then automatically hides on Jan 2.
 */
export function HolidayFramerBanner({
  featuredProducts = [],
}: HolidayFramerBannerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [passFlipped, setPassFlipped] = useState(false);
  const [countdown, setCountdown] = useState<CountdownParts>(() =>
    getCountdown(),
  );
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  const deck = useMemo(
    () =>
      featuredProducts
        .filter((p) => Boolean(p?.featuredImage?.url))
        .slice(0, 4),
    [featuredProducts],
  );

  useEffect(() => {
    if (!isHolidaySeasonActive()) return;
    const timer = window.setInterval(() => {
      setCountdown(getCountdown());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Subtle celebratory champagne-gold firework sparkles on the full-bleed stage
  useEffect(() => {
    if (!isHolidaySeasonActive()) return;
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section || typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let isVisible = true;
    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      alpha: number;
      decay: number;
      size: number;
      color: string;
    }> = [];
    const palette = ['#FDE68A', '#E6C785', '#FFFFFF', '#FCA5A5', '#6EE7B7'];

    const resize = () => {
      const rect = section.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(320, Math.floor(rect.width));
      height = Math.max(320, Math.floor(rect.height));
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const burst = (cx: number, cy: number, count = 26) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
        const speed = 1.2 + Math.random() * 2.8;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.015 + Math.random() * 0.015,
          size: 1.2 + Math.random() * 1.6,
          color: palette[Math.floor(Math.random() * palette.length)] || '#FDE68A',
        });
      }
    };

    resize();
    burst(width * 0.2, height * 0.25, 22);
    burst(width * 0.78, height * 0.22, 22);

    let frame = 0;
    const render = () => {
      if (!isVisible) {
        rafId = requestAnimationFrame(render);
        return;
      }
      frame++;
      ctx.clearRect(0, 0, width, height);

      if (frame % 90 === 0) {
        burst(
          width * (0.12 + Math.random() * 0.76),
          height * (0.14 + Math.random() * 0.35),
          22,
        );
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.03;
        p.vx *= 0.985;
        p.alpha -= p.decay;
        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(render);
    };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisible = Boolean(entries[0]?.isIntersecting);
            },
            {threshold: 0.05},
          )
        : null;
    observer?.observe(section);

    const onClick = (e: MouseEvent) => {
      const rect = section.getBoundingClientRect();
      burst(e.clientX - rect.left, e.clientY - rect.top, 28);
    };
    section.addEventListener('click', onClick);
    window.addEventListener('resize', resize);
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      section.removeEventListener('click', onClick);
      window.removeEventListener('resize', resize);
    };
  }, []);

  if (!isHolidaySeasonActive()) return null;

  const activePiece = deck[activeIndex] || deck[0];

  return (
    <section
      ref={sectionRef}
      id="holiday-poster"
      className="relative w-full overflow-hidden bg-gradient-to-b from-[#0A0C10] via-[#111915] to-[#0B0B0F] text-white py-14 sm:py-20 lg:py-24 border-y border-[#D4AF37]/25"
      aria-label="Merry Christmas and Happy New Year Interactive Holiday Showcase"
    >
      {/* Full-Bleed Fireworks Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full z-10"
      />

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
            <motion.div
              initial={{opacity: 0, y: 12}}
              whileInView={{opacity: 1, y: 0}}
              viewport={{once: true}}
              transition={{duration: 0.45}}
              className="flex flex-wrap items-center gap-3"
            >
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-[#D4AF37]/40 text-[#FDE68A] text-[10px] font-bold uppercase tracking-[0.22em]">
                <span aria-hidden="true">✦</span>
                <span>Winter Atelier · Till Jan 1</span>
              </span>
              <span className="font-display text-[11px] uppercase tracking-[0.2em] text-neutral-400">
                Tap anywhere for fireworks
              </span>
            </motion.div>

            <motion.div
              initial={{opacity: 0, y: 16}}
              whileInView={{opacity: 1, y: 0}}
              viewport={{once: true}}
              transition={{delay: 0.08, duration: 0.55}}
              className="space-y-3"
            >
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
            </motion.div>

            {/* Live New Year Countdown */}
            <motion.div
              initial={{opacity: 0, y: 14}}
              whileInView={{opacity: 1, y: 0}}
              viewport={{once: true}}
              transition={{delay: 0.14, duration: 0.5}}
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
                  className="px-3 py-2 rounded-xl bg-black/40 border border-[#D4AF37]/25 text-center min-w-[60px]"
                >
                  <span className="block font-editorial text-lg sm:text-2xl font-semibold text-[#FDE68A] tabular-nums">
                    {item.value}
                  </span>
                  <span className="block font-display text-[9px] uppercase tracking-[0.2em] text-neutral-400">
                    {item.label}
                  </span>
                </div>
              ))}
            </motion.div>

            {/* Interactive 3D Flip VIP Invitation Pass */}
            <div className="[perspective:1000px] max-w-xl">
              <motion.div
                onClick={(e) => {
                  e.stopPropagation();
                  setPassFlipped((prev) => !prev);
                }}
                animate={{rotateY: passFlipped ? 180 : 0}}
                transition={{type: 'spring', stiffness: 180, damping: 20}}
                style={{transformStyle: 'preserve-3d'}}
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
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
              </motion.div>
            </div>

            {/* Primary Engagement CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <motion.div whileHover={{scale: 1.03}} whileTap={{scale: 0.98}}>
                <Link
                  to="/account?tab=login"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-gradient-to-r from-[#E6C785] via-[#F7DF9E] to-[#D4AF37] text-[#1C1917] font-display text-xs font-bold uppercase tracking-[0.18em] shadow-[0_0_26px_rgba(230,199,133,0.35)]"
                >
                  <span>Sign In for Special Offers</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </motion.div>

              <motion.div whileHover={{scale: 1.03}} whileTap={{scale: 0.98}}>
                <Link
                  to="/account?tab=signup"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white/10 text-white border border-white/25 font-display text-xs font-semibold uppercase tracking-[0.16em] hover:bg-white/20 transition-colors"
                >
                  <span>Create Free Account</span>
                </Link>
              </motion.div>
            </div>
          </div>

          {/* RIGHT: Interactive 3D Fanned Lookbook Deck */}
          <div className="lg:col-span-5 flex flex-col items-center">
            {deck.length > 0 && (
              <div className="w-full max-w-[360px] space-y-4">
                <div className="relative h-[420px] sm:h-[460px] w-full [perspective:1200px]">
                  <AnimatePresence mode="popLayout">
                    {deck.map((item, idx) => {
                      const offset = (idx - activeIndex + deck.length) % deck.length;
                      const isFront = offset === 0;
                      return (
                        <motion.div
                          key={item.id || item.handle || idx}
                          onClick={(e) => {
                            if (!isFront) {
                              e.stopPropagation();
                              setActiveIndex(idx);
                            }
                          }}
                          animate={{
                            scale: 1 - offset * 0.055,
                            x: offset * 18,
                            y: offset * 10,
                            rotateZ: offset * 2.5,
                            opacity: offset > 2 ? 0 : 1 - offset * 0.18,
                            zIndex: deck.length - offset,
                          }}
                          transition={{
                            type: 'spring',
                            stiffness: 220,
                            damping: 22,
                          }}
                          whileHover={isFront ? {y: -6, scale: 1.02} : undefined}
                          className={`absolute inset-0 rounded-2xl overflow-hidden border shadow-2xl ${
                            isFront
                              ? 'border-[#D4AF37]/60 cursor-pointer'
                              : 'border-white/15 cursor-pointer'
                          }`}
                        >
                          <img
                            src={optimizeImageUrl(item.featuredImage?.url, 720)}
                            alt={item.title || 'Holiday Look'}
                            loading="lazy"
                            decoding="async"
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
                              onClick={(e) => e.stopPropagation()}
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
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>

                {/* Deck Controls */}
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-1.5">
                    {deck.map((item, idx) => (
                      <button
                        key={item.id || idx}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveIndex(idx);
                        }}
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
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveIndex((prev) => (prev + 1) % deck.length);
                    }}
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
