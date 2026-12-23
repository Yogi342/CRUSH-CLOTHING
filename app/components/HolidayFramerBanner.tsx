import {useEffect, useRef, type MouseEvent as ReactMouseEvent} from 'react';
import {Link} from 'react-router';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import {optimizeImageUrl} from '~/lib/catalog';

interface HolidayFramerBannerProps {
  featuredProduct?: {
    handle?: string;
    title?: string;
    featuredImage?: {url?: string} | null;
  } | null;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  color: string;
}

const LUXURY_SPARK_COLORS = ['#FDE68A', '#E6C785', '#FFFFFF', '#FBBF24', '#F9A8D4'];

/**
 * Luxury Framer Motion Christmas & Happy New Year banner
 * with 3D pointer-reactive parallax, staggered spring reveals,
 * and subtle celebratory champagne-gold firework sparkles.
 */
export function HolidayFramerBanner({featuredProduct}: HolidayFramerBannerProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Framer Motion 3D tilt values
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, {stiffness: 120, damping: 20});
  const smoothY = useSpring(mouseY, {stiffness: 120, damping: 20});
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [4, -4]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-5, 5]);

  const handlePointerMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = cardRef.current;
    if (!canvas || !container || typeof window === 'undefined') return;

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    if (reducedMotion) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let isVisible = true;
    const sparks: SparkParticle[] = [];

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(300, Math.floor(rect.width));
      height = Math.max(260, Math.floor(rect.height));
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawnFirework = (cx: number, cy: number, count = 28) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
        const speed = 1.1 + Math.random() * 2.8;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.016 + Math.random() * 0.014,
          size: 1.2 + Math.random() * 1.6,
          color:
            LUXURY_SPARK_COLORS[
              Math.floor(Math.random() * LUXURY_SPARK_COLORS.length)
            ] || '#FDE68A',
        });
      }
    };

    resize();
    spawnFirework(width * 0.22, height * 0.24, 24);
    spawnFirework(width * 0.65, height * 0.2, 24);

    let frame = 0;
    const render = () => {
      if (!isVisible) {
        rafId = requestAnimationFrame(render);
        return;
      }
      frame++;
      ctx.clearRect(0, 0, width, height);

      if (frame % 95 === 0) {
        spawnFirework(
          width * (0.15 + Math.random() * 0.7),
          height * (0.16 + Math.random() * 0.36),
          22,
        );
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.032;
        p.vx *= 0.985;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          sparks.splice(i, 1);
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
    observer?.observe(container);

    const handleClick = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      spawnFirework(e.clientX - rect.left, e.clientY - rect.top, 30);
    };

    container.addEventListener('click', handleClick);
    window.addEventListener('resize', resize);
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      container.removeEventListener('click', handleClick);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const posterImg = featuredProduct?.featuredImage?.url;

  return (
    <section
      id="holiday-poster"
      className="relative bg-white py-8 sm:py-12 border-b border-neutral-100 [perspective:1200px]"
      aria-label="Merry Christmas and Happy New Year Holiday Banner"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          ref={cardRef}
          onMouseMove={handlePointerMove}
          onMouseLeave={handlePointerLeave}
          style={{rotateX, rotateY, transformStyle: 'preserve-3d'}}
          initial={{opacity: 0, y: 24}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.15}}
          transition={{duration: 0.7, ease: [0.16, 1, 0.3, 1]}}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#141010] via-[#15211A] to-[#211613] text-white border border-[#D4AF37]/40 shadow-2xl"
        >
          {/* Champagne Firework Sparkles Layer */}
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full z-10"
          />

          {/* Ambient 3D Luxury Glows */}
          <motion.div
            aria-hidden="true"
            animate={{scale: [1, 1.08, 1], opacity: [0.22, 0.35, 0.22]}}
            transition={{duration: 6, repeat: Infinity, ease: 'easeInOut'}}
            className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#D4AF37]/25 blur-3xl"
          />
          <motion.div
            aria-hidden="true"
            animate={{scale: [1, 1.1, 1], opacity: [0.18, 0.3, 0.18]}}
            transition={{
              duration: 7.5,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: 1,
            }}
            className="pointer-events-none absolute -bottom-24 right-6 w-96 h-96 rounded-full bg-emerald-800/30 blur-3xl"
          />

          {/* Subtle Inner Gold Frame */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 rounded-2xl border border-[#D4AF37]/20 z-10"
          />

          <div className="relative z-20 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center p-6 sm:p-10 lg:p-14">
            {/* Left Copy & VIP Sign-In CTAs */}
            <div className="lg:col-span-7 space-y-5 sm:space-y-6">
              <motion.div
                initial={{opacity: 0, y: 12}}
                whileInView={{opacity: 1, y: 0}}
                viewport={{once: true}}
                transition={{delay: 0.1, duration: 0.5}}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-[#D4AF37]/45 backdrop-blur-xs"
              >
                <span aria-hidden="true" className="text-[#FDE68A]">
                  ✦
                </span>
                <span className="text-[#FDE68A] text-[10px] font-bold uppercase tracking-[0.24em]">
                  Winter Atelier · Season&apos;s Greetings
                </span>
              </motion.div>

              <motion.div
                initial={{opacity: 0, y: 16}}
                whileInView={{opacity: 1, y: 0}}
                viewport={{once: true}}
                transition={{delay: 0.18, duration: 0.6}}
                className="space-y-3"
              >
                <h2 className="font-editorial text-3xl sm:text-4xl lg:text-[3.35rem] font-semibold tracking-tight leading-[1.06] text-white m-0">
                  Merry Christmas &amp;{' '}
                  <span className="italic font-normal bg-gradient-to-r from-[#FDE68A] via-[#FFF3C4] to-[#D4AF37] bg-clip-text text-transparent">
                    Happy New Year
                  </span>
                </h2>
                <p className="font-body text-sm sm:text-base text-neutral-200 max-w-xl leading-relaxed">
                  Celebrate the season in effortless elegance. Sign in or create
                  your free CRUSH Atelier account to unlock upcoming VIP holiday
                  offers, early drops &amp; member-only surprises.
                </p>
              </motion.div>

              <motion.div
                initial={{opacity: 0, y: 14}}
                whileInView={{opacity: 1, y: 0}}
                viewport={{once: true}}
                transition={{delay: 0.28, duration: 0.55}}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1"
              >
                <motion.div
                  whileHover={{scale: 1.03}}
                  whileTap={{scale: 0.98}}
                >
                  <Link
                    to="/account?tab=login"
                    className="inline-flex w-full sm:w-auto items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-gradient-to-r from-[#E6C785] via-[#F7DF9E] to-[#D4AF37] text-[#1C1917] font-display text-xs font-bold uppercase tracking-[0.18em] shadow-[0_0_24px_rgba(230,199,133,0.35)]"
                  >
                    <span>Sign In for Special Offers</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </motion.div>

                <motion.div
                  whileHover={{scale: 1.03}}
                  whileTap={{scale: 0.98}}
                >
                  <Link
                    to="/account?tab=signup"
                    className="inline-flex w-full sm:w-auto items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white/10 text-white border border-white/25 font-display text-xs font-semibold uppercase tracking-[0.16em] hover:bg-white/20 transition-colors"
                  >
                    <span>Create Free Account</span>
                  </Link>
                </motion.div>

                <Link
                  to="/collections/dresses"
                  className="inline-flex items-center justify-center px-3 py-2 font-display text-[11px] uppercase tracking-[0.16em] text-[#FDE68A] hover:text-white transition-colors"
                >
                  Shop Festive Edit →
                </Link>
              </motion.div>

              <p className="font-display text-[10px] uppercase tracking-[0.18em] text-neutral-300/80">
                3D Winter Snow · VIP Member Access · Early Holiday Drops
              </p>
            </div>

            {/* Right 3D Floating Editorial Card */}
            <motion.div
              className="lg:col-span-5"
              initial={{opacity: 0, scale: 0.95}}
              whileInView={{opacity: 1, scale: 1}}
              viewport={{once: true}}
              transition={{delay: 0.22, duration: 0.65}}
              whileHover={{y: -6}}
            >
              <Link
                to={
                  featuredProduct?.handle
                    ? `/products/${featuredProduct.handle}`
                    : '/collections/dresses'
                }
                className="group block relative aspect-[4/5] sm:aspect-[16/10] lg:aspect-[4/4.3] rounded-2xl overflow-hidden border border-[#D4AF37]/45 bg-black/40 shadow-2xl"
              >
                {posterImg ? (
                  <img
                    src={optimizeImageUrl(posterImg, 720)}
                    alt={
                      featuredProduct?.title ||
                      'CRUSH CLOTHING Holiday Collection'
                    }
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#2A201B] to-[#131C16]" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-black/55 backdrop-blur-xs border border-[#FDE68A]/40 text-[10px] font-display uppercase tracking-[0.18em] text-[#FDE68A]">
                  ✦ Holiday 2026
                </div>
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                  <div>
                    <span className="block font-display text-[10px] uppercase tracking-[0.22em] text-[#FDE68A]">
                      Festive Spotlight
                    </span>
                    <span className="block font-editorial text-lg text-white leading-snug line-clamp-1">
                      {featuredProduct?.title || 'Festive Evening Silhouettes'}
                    </span>
                  </div>
                  <span className="shrink-0 w-9 h-9 rounded-full bg-white/15 backdrop-blur-xs border border-white/25 flex items-center justify-center text-white text-sm group-hover:bg-[#E6C785] group-hover:text-[#1C1917] transition-colors">
                    →
                  </span>
                </div>
              </Link>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
