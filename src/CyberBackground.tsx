import { useEffect, useRef } from 'react';

interface Star {
  x: number; y: number;
  r: number; opacity: number;
  twSpeed: number; phase: number;
  color: string;
}

interface Meteor {
  x: number; y: number;
  vx: number; vy: number;
  life: number; maxLife: number;
  color: string; width: number;
}

const STAR_COLORS = ['#e0e8f0', '#e0e8f0', '#c0f0ff', '#ffe9c4', '#ffc4e6'];
const METEOR_COLORS = ['#e8fbff', '#9ff3ff', '#ffd9a6'];
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)];

/** What the bridge viewport looks out on: nebula, a planet limb, drifting stars, the odd meteor. */
export function CyberBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    // Nebula and planet never change between resizes, so they are rendered once and blitted.
    const still = document.createElement('canvas');
    const sctx = still.getContext('2d');
    if (!canvas || !ctx || !sctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0;
    let stars: Star[] = [];
    const meteors: Meteor[] = [];
    let nextMeteorAt = 1500 + Math.random() * 3000;
    let last = 0;

    const drawStill = () => {
      const c = sctx;
      const span = Math.max(w, h);
      const blob = (x: number, y: number, r: number, rgb: string, alpha: number) => {
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
      };
      // Nebula
      blob(w * 0.85, h * 0.18, span * 0.55, '255, 62, 165', 0.17);
      blob(w * 0.08, h * 0.4, span * 0.5, '90, 110, 255', 0.15);
      blob(w * 0.45, h * 0.02, span * 0.4, '53, 232, 255', 0.07);

      // Planet limb rising from the bottom edge
      const R = span * 1.3;
      const cx = w / 2;
      const cy = h + R * 0.91;
      c.beginPath();
      c.arc(cx, cy, R, 0, Math.PI * 2);
      c.shadowColor = 'rgba(255, 130, 60, 0.85)'; // glow outside the limb
      c.shadowBlur = 36;
      c.fillStyle = '#04060b';
      c.fill();
      c.shadowBlur = 0;
      // Atmosphere just inside the limb
      const air = c.createRadialGradient(cx, cy, R * 0.955, cx, cy, R);
      air.addColorStop(0, 'rgba(255, 110, 70, 0)');
      air.addColorStop(1, 'rgba(255, 150, 80, 0.4)');
      c.fillStyle = air;
      c.fill();
      // Sunlit rim: magenta on the night side through amber to white-hot
      const rim = c.createLinearGradient(0, 0, w, 0);
      rim.addColorStop(0, 'rgba(255, 62, 165, 0.5)');
      rim.addColorStop(0.6, 'rgba(255, 190, 110, 0.95)');
      rim.addColorStop(1, 'rgba(255, 244, 220, 1)');
      c.strokeStyle = rim;
      c.lineWidth = 1.5;
      c.stroke();
    };

    const draw = (t: number) => {
      // Motion is tuned per 60fps frame; k rescales it so high-refresh displays don't run fast.
      const k = last ? Math.min((t - last) / 16.67, 3) : 1;
      last = t;
      ctx.clearRect(0, 0, w, h);

      // Stars drift sideways, nearer (larger) ones faster
      for (const s of stars) {
        if (!reduced) {
          s.x -= s.r * 0.035 * k;
          if (s.x < -2) s.x = w + 2;
        }
        ctx.globalAlpha = s.opacity * (reduced ? 1 : 0.45 + 0.55 * Math.sin(s.phase + t * 0.001 * s.twSpeed));
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      ctx.drawImage(still, 0, 0, w, h);
      if (reduced) return;

      if (t > nextMeteorAt) {
        const dir = Math.random() > 0.5 ? -1 : 1; // -1: enters from the right
        meteors.push({
          x: dir < 0 ? w * (0.3 + Math.random() * 0.7) : w * Math.random() * 0.7, y: -10,
          vx: dir * (2.5 + Math.random() * 3.5), vy: 2.5 + Math.random() * 3,
          life: 0, maxLife: 45 + Math.random() * 45,
          color: pick(METEOR_COLORS), width: 0.8 + Math.random() * 0.7,
        });
        nextMeteorAt = t + 4000 + Math.random() * 7000;
      }

      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.life += k;
        m.x += m.vx * k; m.y += m.vy * k;
        if (m.life >= m.maxLife) { meteors.splice(i, 1); continue; }
        const tailX = m.x - m.vx * 20;
        const tailY = m.y - m.vy * 20;
        // Thin streak that fades out behind the head
        const tail = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
        tail.addColorStop(0, m.color);
        tail.addColorStop(1, 'transparent');
        ctx.globalAlpha = Math.sin((m.life / m.maxLife) * Math.PI);
        ctx.strokeStyle = tail;
        ctx.lineWidth = m.width;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = still.width = w * dpr;
      canvas.height = still.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawStill();
      stars = Array.from({ length: Math.min(220, Math.floor((w * h) / 3200)) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.3 + Math.random() * 1.1,
        opacity: 0.25 + Math.random() * 0.65,
        twSpeed: 0.3 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2,
        color: pick(STAR_COLORS),
      }));
      if (reduced) draw(0); // static frame; nothing else will repaint it
    };

    let raf = 0;
    const loop = (t: number) => { draw(t); raf = requestAnimationFrame(loop); };
    const onVis = () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(loop); };

    const ro = new ResizeObserver(resize); // also fires once on observe()
    ro.observe(canvas);
    if (!reduced) {
      document.addEventListener('visibilitychange', onVis);
      raf = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return <canvas ref={canvasRef} className="cyber-bg" aria-hidden="true" />;
}
