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

interface Butterfly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  size: number;
  color: string;
}

interface Runner {
  x: number;
  y: number;
  vx: number;
  scale: number;
  stridePhase: number;
  kind: 'wolf' | 'deer' | 'bigcat';
  alpha: number;
}

interface Sparkle {
  x: number;
  y: number;
  vx: number;
  len: number;
  alpha: number;
  phase: number;
}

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
    const butterflies: Butterfly[] = [];
    const runners: Runner[] = [];
    const sparkles: Sparkle[] = [];

    const spawnFlock = (startInside = false) => {
      const fromLeft = Math.random() > 0.45;
      const count = 2 + Math.floor(Math.random() * 5); // 2-6 birds per flock
      const baseY = height * (0.08 + Math.random() * 0.34);
      const baseSpeed = 48 + Math.random() * 52;
      const dir = fromLeft ? 1 : -1;
      const leadX = startInside
        ? width * (0.15 + Math.random() * 0.7)
        : fromLeft
          ? -40
          : width + 40;
      const isDarkSkyBird = Math.random() > 0.35;
      const tint = isArctic
        ? 'rgba(248, 253, 255, 0.85)'
        : isDarkSkyBird
          ? 'rgba(22, 34, 26, 0.72)'
          : 'rgba(255, 250, 224, 0.78)';

      for (let i = 0; i < count; i += 1) {
        const rank = Math.ceil(i / 2);
        const side = i % 2 === 0 ? 1 : -1;
        birds.push({
          x: leadX - dir * rank * (22 + Math.random() * 14),
          y: baseY + side * rank * (10 + Math.random() * 10),
          vx: dir * (baseSpeed + (Math.random() - 0.5) * 10),
          vy: (Math.random() - 0.5) * 10,
          size: 7 + Math.random() * 6.5,
          wingPhase: Math.random() * Math.PI * 2,
          wingSpeed: 5.8 + Math.random() * 3.4,
          glideTimer: Math.random() * 4,
          alpha: 0.55 + Math.random() * 0.35,
          tint,
        });
      }
    };

    const spawnRunner = () => {
      const fromLeft = Math.random() > 0.5;
      const kinds: Runner['kind'][] = ['wolf', 'deer', 'bigcat'];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      const speed = kind === 'deer' ? 115 + Math.random() * 45 : 92 + Math.random() * 40;
      runners.push({
        x: fromLeft ? -90 : width + 90,
        y: height * (0.76 + Math.random() * 0.14),
        vx: (fromLeft ? 1 : -1) * speed,
        scale: 0.62 + Math.random() * 0.36,
        stridePhase: Math.random() * Math.PI * 2,
        kind,
        alpha: 0.34 + Math.random() * 0.18,
      });
    };

    const spawnButterflies = () => {
      const palette = isArctic
        ? ['#e0f7ff', '#ffffff', '#b7f5e8']
        : ['#ffad33', '#ffe066', '#95f2a8', '#fff4cc'];
      const targetCount = isArctic ? 14 : 9;
      for (let i = 0; i < targetCount; i += 1) {
        butterflies.push({
          x: Math.random() * width,
          y: height * (0.2 + Math.random() * 0.68),
          vx: (Math.random() - 0.5) * 28,
          vy: (Math.random() - 0.5) * 14,
          phase: Math.random() * Math.PI * 2,
          size: isArctic ? 2.5 + Math.random() * 2.5 : 4 + Math.random() * 3.5,
          color: palette[i % palette.length],
        });
      }
    };

    for (let i = 0; i < 28; i += 1) {
      sparkles.push({
        x: Math.random() * width,
        y: height * (0.64 + Math.random() * 0.34),
        vx: 18 + Math.random() * 26,
        len: 16 + Math.random() * 34,
        alpha: 0.14 + Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Immediate opening flocks so sky feels alive right away
    spawnFlock(true);
    spawnFlock(false);
    spawnButterflies();

    let nextFlockIn = 2.6 + Math.random() * 3.2;
    let nextRunnerIn = 4.5 + Math.random() * 5.5;
    let lastTs = performance.now();
    let rafId = 0;

    const drawBird = (b: Bird) => {
      const dir = b.vx >= 0 ? 1 : -1;
      const isGliding = Math.sin(b.glideTimer) > 0.62;
      const flap = isGliding ? 0.18 : Math.sin(b.wingPhase);
      const wingLift = flap * b.size * 0.85;

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(dir, 1);
      ctx.globalAlpha = b.alpha;
      ctx.strokeStyle = b.tint;
      ctx.lineWidth = Math.max(1.5, b.size * 0.2);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Smooth gull/eagle two-segment wing silhouette
      ctx.beginPath();
      ctx.moveTo(-b.size * 1.15, -wingLift * 0.65);
      ctx.quadraticCurveTo(-b.size * 0.45, -wingLift - b.size * 0.22, 0, 0);
      ctx.quadraticCurveTo(b.size * 0.45, -wingLift - b.size * 0.22, b.size * 1.15, -wingLift * 0.65);
      ctx.stroke();

      // Subtle body stroke
      ctx.beginPath();
      ctx.moveTo(-b.size * 0.35, 0.5);
      ctx.lineTo(b.size * 0.42, -0.5);
      ctx.stroke();

      ctx.restore();
    };

    const drawRunner = (r: Runner) => {
      const dir = r.vx >= 0 ? 1 : -1;
      const s = r.scale;
      const p = r.stridePhase;
      const bounce = Math.abs(Math.sin(p)) * 7 * s;
      const frontLeg = Math.sin(p) * 14 * s;
      const backLeg = Math.sin(p + Math.PI * 0.82) * 14 * s;

      ctx.save();
      ctx.translate(r.x, r.y - bounce);
      ctx.scale(dir, 1);
      ctx.globalAlpha = r.alpha;
      ctx.fillStyle = isArctic ? '#f5fbff' : '#102216';
      ctx.strokeStyle = isArctic ? '#f5fbff' : '#102216';
      ctx.lineCap = 'round';

      // Atmospheric silhouette torso
      ctx.beginPath();
      ctx.ellipse(0, 0, 22 * s, 9.5 * s, -0.05, 0, Math.PI * 2);
      ctx.fill();

      // Neck & head
      const neckH = r.kind === 'deer' ? 16 * s : 7 * s;
      ctx.beginPath();
      ctx.ellipse(21 * s, -neckH * 0.55, 9 * s, 5.5 * s, -0.35, 0, Math.PI * 2);
      ctx.fill();

      // Ears or antlers
      if (r.kind === 'deer') {
        ctx.lineWidth = 2 * s;
        ctx.beginPath();
        ctx.moveTo(23 * s, -neckH * 0.85);
        ctx.lineTo(20 * s, -neckH - 8 * s);
        ctx.moveTo(25 * s, -neckH * 0.85);
        ctx.lineTo(29 * s, -neckH - 7 * s);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(19 * s, -neckH * 0.8);
        ctx.lineTo(21 * s, -neckH * 0.8 - 6 * s);
        ctx.lineTo(24 * s, -neckH * 0.8);
        ctx.fill();
      }

      // Tail
      ctx.lineWidth = 3.2 * s;
      ctx.beginPath();
      ctx.moveTo(-20 * s, -2 * s);
      if (r.kind === 'bigcat') {
        ctx.quadraticCurveTo(-34 * s, -8 * s + Math.sin(p) * 5 * s, -39 * s, 2 * s);
      } else {
        ctx.lineTo(-32 * s, 4 * s + Math.sin(p) * 3 * s);
      }
      ctx.stroke();

      // Articulated running legs
      ctx.lineWidth = 3.6 * s;
      // Front legs
      ctx.beginPath();
      ctx.moveTo(12 * s, 4 * s);
      ctx.lineTo(14 * s + frontLeg, 22 * s);
      ctx.moveTo(8 * s, 5 * s);
      ctx.lineTo(10 * s - frontLeg * 0.65, 22 * s);
      // Back legs
      ctx.moveTo(-12 * s, 4 * s);
      ctx.lineTo(-14 * s + backLeg, 22 * s);
      ctx.moveTo(-16 * s, 5 * s);
      ctx.lineTo(-16 * s - backLeg * 0.65, 22 * s);
      ctx.stroke();

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      ctx.clearRect(0, 0, width, height);

      // 1. Flowing sunlit water shimmer glints across lower third
      for (const sp of sparkles) {
        sp.x += sp.vx * dt;
        sp.phase += dt * 2.4;
        if (sp.x > width + 50) {
          sp.x = -50;
          sp.y = height * (0.64 + Math.random() * 0.34);
        }
        const a = sp.alpha * (0.55 + 0.45 * Math.sin(sp.phase));
        ctx.strokeStyle = `rgba(235, 252, 255, ${a.toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(sp.x + sp.len, sp.y);
        ctx.stroke();
      }

      // 2. Spawning & animating flying bird flocks (non-repeating intervals)
      nextFlockIn -= dt;
      if (nextFlockIn <= 0 && birds.length < 22) {
        spawnFlock(false);
        nextFlockIn = 2.8 + Math.random() * 4.4;
      }

      for (let i = birds.length - 1; i >= 0; i -= 1) {
        const b = birds[i];
        b.x += b.vx * dt;
        b.y += (b.vy + Math.sin(now * 0.0012 + i) * 7) * dt;
        b.wingPhase += b.wingSpeed * dt;
        b.glideTimer += dt;
        drawBird(b);
        if (b.x < -120 || b.x > width + 120 || b.y < -60 || b.y > height * 0.65) {
          birds.splice(i, 1);
        }
      }

      // 3. Running distant wildlife silhouettes darting through lower meadow
      nextRunnerIn -= dt;
      if (nextRunnerIn <= 0 && runners.length < 2) {
        spawnRunner();
        nextRunnerIn = 6.5 + Math.random() * 7.5;
      }

      for (let i = runners.length - 1; i >= 0; i -= 1) {
        const r = runners[i];
        r.x += r.vx * dt;
        r.stridePhase += dt * 11;
        drawRunner(r);
        if (r.x < -140 || r.x > width + 140) {
          runners.splice(i, 1);
        }
      }

      // 4. Fluttering butterflies / sparkling snow-pollen motes
      for (const bf of butterflies) {
        bf.phase += dt * 6.5;
        bf.x += (bf.vx + Math.sin(bf.phase * 0.35) * 18) * dt;
        bf.y += (bf.vy + Math.cos(bf.phase * 0.5) * 14) * dt;
        if (bf.x < -20) bf.x = width + 20;
        if (bf.x > width + 20) bf.x = -20;
        if (bf.y < height * 0.1) bf.y = height * 0.85;
        if (bf.y > height * 0.9) bf.y = height * 0.15;

        ctx.save();
        ctx.translate(bf.x, bf.y);
        ctx.fillStyle = bf.color;
        ctx.globalAlpha = isArctic ? 0.62 : 0.72;
        if (isArctic) {
          ctx.beginPath();
          ctx.arc(0, 0, bf.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const wingOpen = 0.35 + Math.abs(Math.sin(bf.phase)) * 0.85;
          ctx.beginPath();
          ctx.ellipse(-bf.size * 0.45 * wingOpen, 0, bf.size * 0.65 * wingOpen, bf.size * 0.48, -0.3, 0, Math.PI * 2);
          ctx.ellipse(bf.size * 0.45 * wingOpen, 0, bf.size * 0.65 * wingOpen, bf.size * 0.48, 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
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
