import {useEffect, useRef} from 'react';

interface Flake3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  baseRadius: number;
  wobblePhase: number;
  wobbleSpeed: number;
}

/**
 * Site-wide 3D perspective snowfall overlay.
 * Uses 3D depth projection (x, y, z) with soft bokeh foreground flakes,
 * zero pointer interception, and automatic pause on hidden tabs or reduced motion.
 */
export function Snowfall3D() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === 'undefined') return;

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    if (reducedMotion) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const FOV = 340;
    const MAX_Z = 420;
    const MIN_Z = 18;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;

    const flakes: Flake3D[] = [];

    const createFlake = (randomY: boolean): Flake3D => {
      const z = MIN_Z + Math.random() * (MAX_Z - MIN_Z);
      return {
        x: (Math.random() - 0.5) * width * 1.4,
        y: randomY
          ? (Math.random() - 0.5) * height * 1.3
          : -height * 0.65 - Math.random() * 80,
        z,
        vx: (Math.random() - 0.5) * 0.35,
        vy: 0.45 + Math.random() * 0.85,
        vz: (Math.random() - 0.5) * 0.2,
        baseRadius: 1.3 + Math.random() * 2.1,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.012 + Math.random() * 0.02,
      };
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = width < 768 ? 38 : 68;
      if (flakes.length === 0) {
        for (let i = 0; i < targetCount; i++) {
          flakes.push(createFlake(true));
        }
      } else if (flakes.length > targetCount) {
        flakes.length = targetCount;
      } else {
        while (flakes.length < targetCount) {
          flakes.push(createFlake(true));
        }
      }
    };

    resize();

    const render = () => {
      if (document.hidden) {
        rafId = requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, width, height);
      const halfW = width * 0.5;
      const halfH = height * 0.5;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.wobblePhase += f.wobbleSpeed;
        f.x += f.vx + Math.sin(f.wobblePhase) * 0.28;
        f.y += f.vy;
        f.z += f.vz;

        if (f.z < MIN_Z) f.z = MAX_Z;
        if (f.z > MAX_Z) f.z = MIN_Z;

        const scale = FOV / (FOV + f.z);
        const screenX = halfW + f.x * scale;
        const screenY = halfH + f.y * scale;

        if (
          screenY > height + 30 ||
          screenX < -50 ||
          screenX > width + 50
        ) {
          flakes[i] = createFlake(false);
          continue;
        }

        const radius = f.baseRadius * scale;
        const depthAlpha = Math.min(0.8, Math.max(0.16, scale * 0.72));

        // Soft 3D bokeh glow for closer snowflakes
        if (radius > 2.2) {
          const grad = ctx.createRadialGradient(
            screenX,
            screenY,
            0,
            screenX,
            screenY,
            radius * 2.1,
          );
          grad.addColorStop(0, `rgba(255, 255, 255, ${depthAlpha})`);
          grad.addColorStop(0.55, `rgba(255, 250, 240, ${depthAlpha * 0.45})`);
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(screenX, screenY, radius * 2.1, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(255, 255, 255, ${depthAlpha})`;
          ctx.beginPath();
          ctx.arc(screenX, screenY, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    window.addEventListener('resize', resize);
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 h-full w-full"
    />
  );
}
