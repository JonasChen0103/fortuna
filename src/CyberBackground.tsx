import { useEffect, useRef } from 'react';

interface Raindrop {
  x: number; y: number;
  speed: number; opacity: number; length: number;
}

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

interface Spark {
  x: number; y: number;
  vx: number; vy: number;
  life: number; maxLife: number;
  color: string; r: number;
}

interface Debris {
  x: number; y: number;
  size: number; angle: number; rotSpeed: number;
  vx: number; vy: number; opacity: number;
  shape: 'tri' | 'rect' | 'line';
}

const STAR_COLORS = ['#e0e8f0', '#e0e8f0', '#e0e8f0', '#c0f0ff', '#f0b0ff', '#b0f0ff'];
const METEOR_COLORS = ['#00fff0', '#ff00ff', '#ffff00', '#ff6090'];

export function CyberBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0;
    let drops: Raindrop[] = [];
    let stars: Star[] = [];
    let meteors: Meteor[] = [];
    let sparks: Spark[] = [];
    let debris: Debris[] = [];
    let nextMeteorAt = 800 + Math.random() * 1500;
    let nextMegaAt = 8000 + Math.random() * 12000;
    let elapsed = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const area = w * h;
      drops = Array.from({ length: Math.min(70, Math.floor(area / 18000)) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        speed: 0.5 + Math.random() * 1.8,
        opacity: 0.04 + Math.random() * 0.12,
        length: 15 + Math.random() * 35,
      }));
      stars = Array.from({ length: Math.min(160, Math.floor(area / 6000)) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h * 0.75, // mostly upper portion
        r: 0.3 + Math.random() * 1.2,
        opacity: 0.2 + Math.random() * 0.6,
        twSpeed: 0.3 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2,
        color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
      }));
      debris = Array.from({ length: Math.min(15, Math.floor(area / 60000)) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        size: 2 + Math.random() * 6,
        angle: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.025,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.2,
        opacity: 0.06 + Math.random() * 0.14,
        shape: (['tri', 'rect', 'line'] as const)[Math.floor(Math.random() * 3)],
      }));
    };

    const spawnMeteor = () => {
      const fromRight = Math.random() > 0.5;
      meteors.push({
        x: fromRight ? w * (0.2 + Math.random() * 0.8) : w * Math.random() * 0.8,
        y: -15,
        vx: fromRight ? -(2.5 + Math.random() * 4) : (2 + Math.random() * 3),
        vy: 3 + Math.random() * 4,
        life: 0,
        maxLife: 50 + Math.floor(Math.random() * 50),
        color: METEOR_COLORS[Math.floor(Math.random() * METEOR_COLORS.length)],
        width: 1.2 + Math.random() * 1.0,
      });
    };

    // ——— Perspective Grid Floor ———
    const drawGrid = (t: number) => {
      const horizonY = h * 0.82;
      const gridH = h - horizonY;

      // Horizon glow
      const horizGlow = ctx.createLinearGradient(0, horizonY - 80, 0, horizonY + 30);
      horizGlow.addColorStop(0, 'rgba(0, 240, 255, 0)');
      horizGlow.addColorStop(0.4, 'rgba(0, 240, 255, 0.06)');
      horizGlow.addColorStop(0.7, 'rgba(255, 42, 109, 0.1)');
      horizGlow.addColorStop(1, 'rgba(255, 42, 109, 0)');
      ctx.fillStyle = horizGlow;
      ctx.fillRect(0, horizonY - 80, w, 110);

      // Bright horizon line
      const pulse = 0.6 + 0.4 * Math.sin(t * 0.0008);
      ctx.strokeStyle = `rgba(255, 42, 109, ${0.4 * pulse})`;
      ctx.lineWidth = 2;
      ctx.shadowBlur = 25;
      ctx.shadowColor = 'rgba(255, 42, 109, 0.7)';
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(w, horizonY);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Vertical perspective lines
      const cx = w / 2;
      const numLines = 24;
      const spread = w * 1.8;
      ctx.lineWidth = 0.8;
      for (let i = 0; i <= numLines; i++) {
        const ratio = i / numLines;
        const topX = cx + (ratio - 0.5) * w * 0.15; // converge at horizon
        const bottomX = cx + (ratio - 0.5) * spread;
        const alpha = 0.07 + 0.1 * (1 - Math.abs(ratio - 0.5) * 2); // brighter in center
        ctx.strokeStyle = `rgba(0, 240, 255, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(topX, horizonY);
        ctx.lineTo(bottomX, h);
        ctx.stroke();
      }

      // Horizontal lines (perspective-spaced: closer together near horizon)
      const numH = 12;
      for (let i = 1; i <= numH; i++) {
        const t2 = i / numH;
        const y = horizonY + gridH * (t2 * t2); // quadratic for perspective
        const alpha = 0.05 + 0.08 * t2;
        ctx.strokeStyle = `rgba(0, 240, 255, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Ambient floor glow
      const floorGlow = ctx.createLinearGradient(0, horizonY, 0, h);
      floorGlow.addColorStop(0, 'rgba(0, 240, 255, 0.025)');
      floorGlow.addColorStop(0.5, 'rgba(255, 42, 109, 0.015)');
      floorGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = floorGlow;
      ctx.fillRect(0, horizonY, w, gridH);
    };

    // ——— Vignette ———
    const drawVignette = () => {
      const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.75);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      grad.addColorStop(0.7, 'rgba(0, 0, 0, 0)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.3)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    };

    // ——— Ambient neon glow spots ———
    const drawAmbientGlow = (t: number) => {
      // Top-left cyan glow
      const pulse1 = 0.5 + 0.5 * Math.sin(t * 0.0005);
      const g1 = ctx.createRadialGradient(w * 0.12, h * 0.18, 0, w * 0.12, h * 0.18, w * 0.4);
      g1.addColorStop(0, `rgba(0, 240, 255, ${0.05 * pulse1})`);
      g1.addColorStop(1, 'rgba(0, 240, 255, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      // Bottom-right magenta glow
      const pulse2 = 0.5 + 0.5 * Math.sin(t * 0.0007 + 2);
      const g2 = ctx.createRadialGradient(w * 0.88, h * 0.65, 0, w * 0.88, h * 0.65, w * 0.4);
      g2.addColorStop(0, `rgba(255, 42, 109, ${0.04 * pulse2})`);
      g2.addColorStop(1, 'rgba(255, 42, 109, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);

      // Center yellow hint
      const pulse3 = 0.5 + 0.5 * Math.sin(t * 0.0004 + 4);
      const g3 = ctx.createRadialGradient(w * 0.5, h * 0.4, 0, w * 0.5, h * 0.4, w * 0.3);
      g3.addColorStop(0, `rgba(249, 233, 0, ${0.015 * pulse3})`);
      g3.addColorStop(1, 'rgba(249, 233, 0, 0)');
      ctx.fillStyle = g3;
      ctx.fillRect(0, 0, w, h);
    };

    const drawDebris = (d: Debris) => {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.angle);
      ctx.globalAlpha = d.opacity;
      ctx.strokeStyle = `rgba(0, 255, 240, ${d.opacity * 3.5})`;
      ctx.lineWidth = 0.8;
      ctx.shadowBlur = 4;
      ctx.shadowColor = 'rgba(0, 255, 240, 0.4)';
      if (d.shape === 'tri') {
        ctx.beginPath();
        ctx.moveTo(0, -d.size);
        ctx.lineTo(d.size * 0.8, d.size * 0.6);
        ctx.lineTo(-d.size * 0.8, d.size * 0.6);
        ctx.closePath();
        ctx.stroke();
      } else if (d.shape === 'rect') {
        ctx.strokeRect(-d.size / 2, -d.size / 2, d.size, d.size * 0.6);
      } else {
        ctx.beginPath();
        ctx.moveTo(-d.size, 0);
        ctx.lineTo(d.size, 0);
        ctx.stroke();
      }
      ctx.restore();
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);

      // Layer 1: Ambient glow
      drawAmbientGlow(t);

      // Layer 2: Stars
      for (const s of stars) {
        const tw = reduced ? 1 : 0.4 + 0.6 * Math.sin(s.phase + t * 0.001 * s.twSpeed);
        ctx.globalAlpha = s.opacity * tw;
        ctx.fillStyle = s.color;
        ctx.shadowBlur = s.r > 0.8 ? 6 : 0;
        ctx.shadowColor = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      // Layer 3: Grid floor
      ctx.globalAlpha = 1;
      drawGrid(t);

      // Layer 4: Rain
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      for (const d of drops) {
        d.y += d.speed;
        if (d.y > h + d.length) { d.y = -d.length; d.x = Math.random() * w; }
        const grad = ctx.createLinearGradient(d.x, d.y - d.length, d.x, d.y);
        grad.addColorStop(0, 'rgba(0, 255, 240, 0)');
        grad.addColorStop(1, `rgba(0, 255, 240, ${d.opacity})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y - d.length);
        ctx.lineTo(d.x, d.y);
        ctx.stroke();
      }

      // Layer 5: Debris
      for (const d of debris) {
        d.x += d.vx; d.y += d.vy; d.angle += d.rotSpeed;
        if (d.x < -30) d.x = w + 30;
        if (d.x > w + 30) d.x = -30;
        if (d.y < -30) d.y = h + 30;
        if (d.y > h + 30) d.y = -30;
        drawDebris(d);
      }

      // Layer 6: Meteors + sparks
      ctx.globalAlpha = 1;
      elapsed += 16;
      if (!reduced && elapsed > nextMeteorAt) {
        spawnMeteor();
        nextMeteorAt = elapsed + 2500 + Math.random() * 4000;
      }

      // Mega meteor — rare, huge, dramatic
      if (!reduced && elapsed > nextMegaAt) {
        const fromRight = Math.random() > 0.5;
        meteors.push({
          x: fromRight ? w * 1.1 : -w * 0.1,
          y: -30,
          vx: fromRight ? -(5 + Math.random() * 3) : (5 + Math.random() * 3),
          vy: 4 + Math.random() * 3,
          life: 0,
          maxLife: 120 + Math.floor(Math.random() * 60),
          color: METEOR_COLORS[Math.floor(Math.random() * METEOR_COLORS.length)],
          width: 3 + Math.random() * 2,
        });
        nextMegaAt = elapsed + 15000 + Math.random() * 25000;
      }

      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.life++;
        m.x += m.vx; m.y += m.vy;
        const fade = Math.sin((m.life / m.maxLife) * Math.PI);
        const tailLen = 22;
        const tailX = m.x - m.vx * tailLen;
        const tailY = m.y - m.vy * tailLen;

        // Wide glow trail
        ctx.globalAlpha = fade * 0.3;
        ctx.strokeStyle = m.color;
        ctx.lineWidth = m.width * 6;
        ctx.shadowBlur = 20;
        ctx.shadowColor = m.color;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        // Core trail
        ctx.globalAlpha = fade;
        ctx.lineWidth = m.width;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        // Bright head
        ctx.beginPath();
        ctx.arc(m.x, m.y, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.shadowBlur = 15;
        ctx.shadowColor = m.color;
        ctx.fill();

        // Spawn sparks every few frames
        if (m.life % 3 === 0 && fade > 0.3) {
          for (let s = 0; s < 2; s++) {
            sparks.push({
              x: m.x + (Math.random() - 0.5) * 4,
              y: m.y + (Math.random() - 0.5) * 4,
              vx: (Math.random() - 0.5) * 2 - m.vx * 0.1,
              vy: (Math.random() - 0.5) * 2 - m.vy * 0.1,
              life: 0, maxLife: 15 + Math.floor(Math.random() * 15),
              color: m.color,
              r: 0.5 + Math.random() * 1,
            });
          }
        }

        if (m.life >= m.maxLife || m.x < -80 || m.x > w + 80 || m.y > h + 80) {
          meteors.splice(i, 1);
        }
      }

      // Sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life++; s.x += s.vx; s.y += s.vy;
        s.vx *= 0.96; s.vy *= 0.96;
        const fade = 1 - s.life / s.maxLife;
        ctx.globalAlpha = fade * 0.8;
        ctx.fillStyle = s.color;
        ctx.shadowBlur = 4;
        ctx.shadowColor = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * fade, 0, Math.PI * 2);
        ctx.fill();
        if (s.life >= s.maxLife) sparks.splice(i, 1);
      }

      // Layer 7: Vignette
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      drawVignette();
    };

    let raf = 0;
    const loop = (t: number) => { draw(t); raf = requestAnimationFrame(loop); };
    const onVis = () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(loop); };

    resize();
    window.addEventListener('resize', resize);
    if (reduced) { draw(0); } else {
      document.addEventListener('visibilitychange', onVis);
      raf = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return (
    <canvas ref={canvasRef}
      style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 0 }}
      aria-hidden="true"
    />
  );
}
