import { useEffect, useRef } from 'react';

interface Bird {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  wingPhase: number;
  wingSpeed: number;
  glideTimer: number;
  alpha: number;
  tint: string;
}

/**
 * Delicate high-sky soaring birds overlay that complements real live-action
 * HD wildlife & nature video without obscuring the real moving animals or water.
 */
export function WildlifeCanvas({ isArctic }: { isArctic: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const birds: Bird[] = [];

    const spawnFlock = () => {
      const fromLeft = Math.random() > 0.45;
      const count = 2 + Math.floor(Math.random() * 4);
      const baseY = height * (0.06 + Math.random() * 0.2);
      const baseSpeed = 38 + Math.random() * 38;
      const dir = fromLeft ? 1 : -1;
      const leadX = fromLeft ? -40 : width + 40;
      const tint = isArctic
        ? 'rgba(248, 253, 255, 0.72)'
        : 'rgba(255, 252, 238, 0.62)';

      for (let i = 0; i < count; i += 1) {
        const rank = Math.ceil(i / 2);
        const side = i % 2 === 0 ? 1 : -1;
        birds.push({
          x: leadX - dir * rank * (22 + Math.random() * 14),
          y: baseY + side * rank * (8 + Math.random() * 9),
          vx: dir * (baseSpeed + (Math.random() - 0.5) * 8),
          vy: (Math.random() - 0.5) * 7,
          size: 5.5 + Math.random() * 4.5,
          wingPhase: Math.random() * Math.PI * 2,
          wingSpeed: 5.2 + Math.random() * 2.8,
          glideTimer: Math.random() * 4,
          alpha: 0.42 + Math.random() * 0.28,
          tint,
        });
      }
    };

    let nextFlockIn = 5 + Math.random() * 6;
    let lastTs = performance.now();
    let rafId = 0;

    const drawBird = (b: Bird) => {
      const dir = b.vx >= 0 ? 1 : -1;
      const isGliding = Math.sin(b.glideTimer) > 0.55;
      const flap = isGliding ? 0.16 : Math.sin(b.wingPhase);
      const wingLift = flap * b.size * 0.8;

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(dir, 1);
      ctx.globalAlpha = b.alpha;
      ctx.strokeStyle = b.tint;
      ctx.lineWidth = Math.max(1.3, b.size * 0.18);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.moveTo(-b.size * 1.1, -wingLift * 0.6);
      ctx.quadraticCurveTo(-b.size * 0.42, -wingLift - b.size * 0.2, 0, 0);
      ctx.quadraticCurveTo(b.size * 0.42, -wingLift - b.size * 0.2, b.size * 1.1, -wingLift * 0.6);
      ctx.stroke();

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      ctx.clearRect(0, 0, width, height);

      nextFlockIn -= dt;
      if (nextFlockIn <= 0 && birds.length < 10) {
        spawnFlock();
        nextFlockIn = 9 + Math.random() * 9;
      }

      for (let i = birds.length - 1; i >= 0; i -= 1) {
        const b = birds[i];
        b.x += b.vx * dt;
        b.y += (b.vy + Math.sin(now * 0.001 + i) * 5) * dt;
        b.wingPhase += b.wingSpeed * dt;
        b.glideTimer += dt;
        drawBird(b);
        if (b.x < -100 || b.x > width + 100 || b.y < -40 || b.y > height * 0.42) {
          birds.splice(i, 1);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [isArctic]);

  return <canvas ref={canvasRef} className="wildlife-motion-canvas" aria-hidden="true" />;
}
