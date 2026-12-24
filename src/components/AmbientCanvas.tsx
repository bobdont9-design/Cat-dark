import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';

export interface AmbientCanvasHandle {
  burst: (clientX: number, clientY: number, color: string, count?: number) => void;
  clearSweep: (rect: DOMRect, color: string) => void;
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
  color: string;
}

interface BurstParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

const POOL_SIZE = 160;
const MOTE_COUNT = 34;

export const AmbientCanvas = forwardRef<AmbientCanvasHandle>(function AmbientCanvas(_props, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<BurstParticle[]>([]);
  const cursorRef = useRef(0);

  // Initialize particle pool once
  if (particlesRef.current.length === 0) {
    for (let i = 0; i < POOL_SIZE; i++) {
      particlesRef.current.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        life: 0,
        maxLife: 1,
        color: '#e8b668',
      });
    }
  }

  useImperativeHandle(ref, () => ({
    burst(clientX: number, clientY: number, color: string, count = 14) {
      const pool = particlesRef.current;
      for (let i = 0; i < count; i++) {
        const p = pool[cursorRef.current % POOL_SIZE];
        cursorRef.current++;
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const speed = 55 + Math.random() * 165;
        p.active = true;
        p.x = clientX;
        p.y = clientY;
        p.vx = Math.cos(angle) * speed;
        p.vy = Math.sin(angle) * speed - 35;
        p.size = 2.2 + Math.random() * 3.8;
        p.life = 0;
        p.maxLife = 0.45 + Math.random() * 0.42;
        p.color = color;
      }
    },
    clearSweep(rect: DOMRect, color: string) {
      const pool = particlesRef.current;
      const count = 20;
      for (let i = 0; i < count; i++) {
        const p = pool[cursorRef.current % POOL_SIZE];
        cursorRef.current++;
        p.active = true;
        p.x = rect.left + Math.random() * rect.width;
        p.y = rect.top + Math.random() * rect.height;
        p.vx = (Math.random() - 0.5) * 90;
        p.vy = -50 - Math.random() * 120;
        p.size = 2.5 + Math.random() * 4;
        p.life = 0;
        p.maxLife = 0.55 + Math.random() * 0.45;
        p.color = color;
      }
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const motes: AmbientMote[] = [];
    const motePalette = ['#d4a462', '#9fb4c9', '#c48660', '#8b7ca1'];
    for (let i = 0; i < MOTE_COUNT; i++) {
      motes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 14,
        vy: -8 - Math.random() * 16,
        r: 1 + Math.random() * 2.1,
        alpha: 0.14 + Math.random() * 0.34,
        phase: Math.random() * Math.PI * 2,
        color: motePalette[i % motePalette.length],
      });
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      ctx.clearRect(0, 0, width, height);

      // Ambient drifting ash & candlefire motes
      if (!prefersReduced) {
        for (let i = 0; i < motes.length; i++) {
          const m = motes[i];
          m.phase += dt * 1.1;
          m.x += (m.vx + Math.sin(m.phase) * 8) * dt;
          m.y += m.vy * dt;
          if (m.y < -12) {
            m.y = height + 12;
            m.x = Math.random() * width;
          }
          if (m.x < -12) m.x = width + 12;
          if (m.x > width + 12) m.x = -12;

          const twinkle = 0.6 + 0.4 * Math.sin(m.phase * 1.8);
          ctx.globalAlpha = m.alpha * twinkle;
          ctx.fillStyle = m.color;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Active pooled burst particles
      const pool = particlesRef.current;
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        p.vy += 210 * dt;
        p.vx *= 0.96;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const t = 1 - p.life / p.maxLife;
        ctx.globalAlpha = t * 0.92;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + t * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    window.addEventListener('resize', resize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0"
    />
  );
});
