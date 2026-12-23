import {useEffect, useRef} from 'react';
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
  glowColor: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  // 3D foreshortening via vertical cosine tilt
  ctx.scale(1, Math.max(0.32, Math.abs(Math.cos(tilt))));

  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = Math.max(0.8, r * 0.16);
  ctx.lineCap = 'round';
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = r * 0.7;

  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    // Tiny crystalline side branches
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(-r * 0.24, -r * 0.78);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(r * 0.24, -r * 0.78);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Scheduled 3D rotating crystal snowfall overlay.
 * Automatically visible in BOTH Dark Mode (ice-white/champagne) and White Mode (icy-slate/blue),
 * and automatically disables after Jan 1.
 */
export function Snowfall3D() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!isHolidaySeasonActive()) return;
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
    const MIN_Z = 24;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;

    const flakes: CrystalFlake3D[] = [];

    const createFlake = (randomY: boolean, idx: number): CrystalFlake3D => {
      const z = MIN_Z + Math.random() * (MAX_Z - MIN_Z);
      return {
        x: (Math.random() - 0.5) * width * 1.4,
        y: randomY
          ? (Math.random() - 0.5) * height * 1.3
          : -height * 0.65 - Math.random() * 80,
        z,
        vx: (Math.random() - 0.5) * 0.35,
        vy: 0.45 + Math.random() * 0.85,
        vz: (Math.random() - 0.5) * 0.18,
        size: idx % 3 === 0 ? 5.2 + Math.random() * 4.5 : 1.7 + Math.random() * 2.2,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.025,
        tilt: Math.random() * Math.PI,
        tiltSpeed: 0.01 + Math.random() * 0.018,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.012 + Math.random() * 0.02,
        isCrystal: idx % 3 === 0,
      };
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = width < 768 ? 36 : 64;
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

    const render = () => {
      if (document.hidden) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const isDark = document.documentElement.dataset.theme === 'dark';
      ctx.clearRect(0, 0, width, height);
      const halfW = width * 0.5;
      const halfH = height * 0.5;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.wobblePhase += f.wobbleSpeed;
        f.x += f.vx + Math.sin(f.wobblePhase) * 0.3;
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
        const alpha = Math.min(0.88, Math.max(0.24, scale * 0.78));

        if (f.isCrystal && r >= 2.2) {
          const strokeColor = isDark
            ? `rgba(248, 250, 252, ${alpha})`
            : `rgba(100, 116, 139, ${Math.min(0.7, alpha)})`;
          const glowColor = isDark
            ? 'rgba(253, 230, 138, 0.55)'
            : 'rgba(147, 197, 253, 0.65)';
          drawCrystal(ctx, screenX, screenY, r, f.rot, f.tilt, strokeColor, glowColor);
        } else {
          const fill = isDark
            ? `rgba(255, 255, 255, ${alpha})`
            : `rgba(148, 163, 184, ${Math.min(0.65, alpha)})`;
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.arc(screenX, screenY, Math.max(1, r), 0, Math.PI * 2);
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

  if (!isHolidaySeasonActive()) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 h-full w-full"
    />
  );
}
