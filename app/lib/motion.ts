import {useEffect} from 'react';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Lightweight zero-dependency hero entrance hook (CSS-driven, zero GSAP bundle cost).
 */
export function useHeroMotion(containerRef: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = containerRef.current;
    if (!el || prefersReducedMotion() || window.innerWidth < 768) {
      return;
    }

    const bg = el.querySelector<HTMLElement>('.crush-hero-bg');
    if (!bg) return;

    bg.style.willChange = 'transform';
    bg.style.transform = 'scale(1.03)';
    bg.style.transition = 'transform 900ms cubic-bezier(0.16, 1, 0.3, 1)';
    const raf = requestAnimationFrame(() => {
      bg.style.transform = 'scale(1)';
    });

    return () => cancelAnimationFrame(raf);
  }, [containerRef]);
}

/**
 * Lightweight zero-dependency scroll-triggered reveal using native IntersectionObserver.
 */
export function useScrollReveal(targetRef: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = targetRef.current;
    if (!el || prefersReducedMotion() || window.innerWidth < 768) {
      return;
    }
    if (typeof IntersectionObserver === 'undefined') return;

    el.style.transition = 'transform 550ms cubic-bezier(0.16, 1, 0.3, 1)';
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            el.style.transform = 'translateY(0)';
            observer.disconnect();
          }
        }
      },
      {threshold: 0.08},
    );

    const rect = el.getBoundingClientRect();
    if (rect.top > window.innerHeight) {
      el.style.transform = 'translateY(14px)';
    }
    observer.observe(el);

    return () => observer.disconnect();
  }, [targetRef]);
}
