import {useEffect, useRef, useState} from 'react';
import {isHolidaySeasonActive} from '~/lib/holidaySchedule';

interface CrystalFlake3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  rot: number;
  rotSpeed: number;
  tilt: number;
  tiltSpeed: number;
  wobblePhase: number;
  wobbleSpeed: number;
  isCrystal: boolean;
}

function drawCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  tilt: number,
  strokeColor: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(1, Math.max(0.35, Math.abs(Math.cos(tilt))));
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = Math.max(0.85, r * 0.16);
  ctx.lineCap = 'round';

  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(-r * 0.24, -r * 0.78);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(r * 0.24, -r * 0.78);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Lightweight 3D rotating crystal snowfall overlay (zero shadowBlur for 60fps).
 * Visible in both Dark Mode and White Mode; auto-disables after Jan 1.
 */
export function Snowfall3D() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !isHolidaySeasonActive()) return;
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
    const MIN_Z = 28;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;
    let lastFrameTime = 0;

    const flakes: CrystalFlake3D[] = [];

    const createFlake = (randomY: boolean, idx: number): CrystalFlake3D => ({
      x: (Math.random() - 0.5) * width * 1.4,
      y: randomY
        ? (Math.random() - 0.5) * height * 1.3
        : -height * 0.65 - Math.random() * 80,
      z: MIN_Z + Math.random() * (MAX_Z - MIN_Z),
      vx: (Math.random() - 0.5) * 0.32,
      vy: 0.45 + Math.random() * 0.8,
      vz: (Math.random() - 0.5) * 0.16,
      size: idx % 3 === 0 ? 5.2 + Math.random() * 4.2 : 1.7 + Math.random() * 2,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.022,
      tilt: Math.random() * Math.PI,
      tiltSpeed: 0.01 + Math.random() * 0.016,
      wobblePhase: Math.random() * Math.PI * 2,
      wobbleSpeed: 0.012 + Math.random() * 0.018,
      isCrystal: idx % 3 === 0,
    });

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = width < 768 ? 22 : 36;
      if (flakes.length === 0) {
        for (let i = 0; i < targetCount; i++) {
          flakes.push(createFlake(true, i));
        }
      } else if (flakes.length > targetCount) {
        flakes.length = targetCount;
      } else {
        while (flakes.length < targetCount) {
          flakes.push(createFlake(true, flakes.length));
        }
      }
    };

    resize();

    const render = (now: number) => {
      if (document.hidden) {
        rafId = 0;
        return;
      }

      const minInterval = width < 768 ? 33 : 16;
      if (now - lastFrameTime < minInterval) {
        rafId = requestAnimationFrame(render);
        return;
      }
      lastFrameTime = now;

      const isDark = document.documentElement.dataset.theme === 'dark';
      ctx.clearRect(0, 0, width, height);
      const halfW = width * 0.5;
      const halfH = height * 0.5;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.wobblePhase += f.wobbleSpeed;
        f.x += f.vx + Math.sin(f.wobblePhase) * 0.28;
        f.y += f.vy;
        f.z += f.vz;
        f.rot += f.rotSpeed;
        f.tilt += f.tiltSpeed;

        if (f.z < MIN_Z) f.z = MAX_Z;
        if (f.z > MAX_Z) f.z = MIN_Z;

        const scale = FOV / (FOV + f.z);
        const screenX = halfW + f.x * scale;
        const screenY = halfH + f.y * scale;

        if (
          screenY > height + 36 ||
          screenX < -50 ||
          screenX > width + 50
        ) {
          flakes[i] = createFlake(false, i);
          continue;
        }

        const r = f.size * scale;
        const alpha = Math.min(0.85, Math.max(0.24, scale * 0.75));

        if (f.isCrystal && r >= 2.2) {
          const strokeColor = isDark
            ? `rgba(248, 250, 252, ${Math.min(0.6, alpha)})`
            : `rgba(100, 116, 139, ${Math.min(0.38, alpha)})`;
          drawCrystal(ctx, screenX, screenY, r, f.rot, f.tilt, strokeColor);
        } else {
          ctx.fillStyle = isDark
            ? `rgba(255, 255, 255, ${Math.min(0.55, alpha)})`
            : `rgba(148, 163, 184, ${Math.min(0.34, alpha)})`;
          ctx.beginPath();
          ctx.arc(screenX, screenY, Math.max(1, r), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    const handleVisibilityChange = () => {
      if (!document.hidden && !rafId) {
        rafId = requestAnimationFrame(render);
      }
    };

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [mounted]);

  if (!mounted || !isHolidaySeasonActive()) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 h-full w-full"
    />
  );
}
