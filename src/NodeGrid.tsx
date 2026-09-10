import { useRef, useEffect, useCallback, useImperativeHandle, forwardRef, useState } from 'react';
import type { PickerOption } from './types';

interface NodePos {
  x: number;
  y: number;
}

interface BreachState {
  path: number[];
  segmentIndex: number;
  startTime: number;
  winnerId: string;
}

export interface NodeGridHandle {
  startBreach: () => string | null; // returns winner id, or null if <2 options
}

interface Props {
  options: PickerOption[];
  onBreachComplete: (winnerId: string) => void;
  disabled?: boolean;
}

/**
 * Scattered layout — nodes placed with randomised offsets so the grid
 * feels organic instead of a perfect ring. Uses a seeded approach based
 * on count so the layout is stable per option-count (no jitter on re-render).
 */
function computePositions(count: number, cx: number, cy: number, radius: number): NodePos[] {
  // Base angles evenly spaced, then jitter each node's angle and radius
  // Seed-like determinism: same count → same layout
  return Array.from({ length: count }, (_, i) => {
    const baseAngle = (i / count) * Math.PI * 2 - Math.PI / 2;
    // Deterministic pseudo-random per index: sin-hash trick
    const hash1 = Math.sin(i * 127.1 + count * 311.7) * 43758.5453;
    const hash2 = Math.sin(i * 269.5 + count * 183.3) * 43758.5453;
    const angleJitter = (hash1 - Math.floor(hash1) - 0.5) * (0.6 / Math.max(count, 3));
    const radiusJitter = (hash2 - Math.floor(hash2) - 0.5) * 0.3;
    const r = radius * (1 + radiusJitter);
    const angle = baseAngle + angleJitter;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  });
}

function generateEdges(n: number): [number, number][] {
  const edges: [number, number][] = [];
  const seen = new Set<string>();
  const add = (a: number, b: number) => {
    const key = `${Math.min(a, b)}-${Math.max(a, b)}`;
    if (!seen.has(key)) { seen.add(key); edges.push([a, b]); }
  };
  for (let i = 0; i < n; i++) {
    add(i, (i + 1) % n); // ring
    if (n > 4) add(i, (i + Math.floor(n / 3)) % n); // cross
    if (n > 8) add(i, (i + Math.floor(n / 2)) % n); // extra cross for density
  }
  return edges;
}

function generatePath(nodeCount: number, winnerIndex: number): number[] {
  const totalHops = 18 + Math.floor(Math.random() * 8);
  const path: number[] = [];
  let current = Math.floor(Math.random() * nodeCount);
  path.push(current);
  for (let i = 1; i < totalHops; i++) {
    if (i === totalHops - 1) {
      path.push(winnerIndex);
    } else {
      let next: number;
      do { next = Math.floor(Math.random() * nodeCount); } while (next === current);
      path.push(next);
      current = next;
    }
  }
  return path;
}

/** Unbiased uniform pick via rejection sampling on crypto RNG. */
function pickWinner(count: number): number {
  const arr = new Uint32Array(1);
  // Largest multiple of count that fits in uint32 — values at or above
  // this threshold would cause modulo bias, so we reject and re-roll.
  const limit = Math.floor(0x100000000 / count) * count;
  do { crypto.getRandomValues(arr); } while (arr[0] >= limit);
  return arr[0] % count;
}

export const NodeGrid = forwardRef<NodeGridHandle, Props>(function NodeGrid(
  { options, onBreachComplete },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const breachRef = useRef<BreachState | null>(null);
  const rafRef = useRef(0);
  const edgesRef = useRef<[number, number][]>([]);
  const sizeRef = useRef({ w: 0, h: 0 });
  const visitingRef = useRef<Set<number>>(new Set());
  const positionsRef = useRef<NodePos[]>([]);

  const [positions, setPositions] = useState<NodePos[]>([]);
  const [visitingSet, setVisitingSet] = useState<Set<number>>(new Set());
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);

  // Compute layout
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const update = () => {
      const rect = container.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      sizeRef.current = { w, h };

      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      const cx = w / 2;
      const cy = h / 2;
      const n = options.length;
      // Scale node size and radius with option count
      const radius = Math.min(w, h) * (n <= 6 ? 0.35 : n <= 12 ? 0.38 : 0.4);
      const newPositions = computePositions(n, cx, cy, radius);
      positionsRef.current = newPositions;
      setPositions(newPositions);
      edgesRef.current = generateEdges(n);
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(container);
    return () => ro.disconnect();
  }, [options.length]);

  // Idle canvas animation (pulsing edges)
  useEffect(() => {
    if (isAnimating) return; // breach animation takes over

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const draw = (t: number) => {
      const { w, h } = sizeRef.current;
      ctx.clearRect(0, 0, w, h);
      const positions = positionsRef.current;
      const edges = edgesRef.current;

      if (positions.length < 2) { raf = requestAnimationFrame(draw); return; }

      const pulse = 0.5 + 0.5 * Math.sin(t * 0.0012);

      for (const [a, b] of edges) {
        const pa = positions[a], pb = positions[b];
        if (!pa || !pb) continue;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.strokeStyle = `rgba(0, 240, 255, ${0.05 + 0.03 * pulse})`;
        ctx.lineWidth = 0.8;
        ctx.shadowBlur = 3;
        ctx.shadowColor = 'rgba(0, 240, 255, 0.2)';
        ctx.stroke();
      }

      // Draw subtle hex outlines around each node position (HUD decoration)
      for (const p of positions) {
        if (!p) continue;
        const s = 6;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
          const method = i === 0 ? 'moveTo' : 'lineTo';
          ctx[method](p.x + s * Math.cos(a), p.y + s * Math.sin(a));
        }
        ctx.closePath();
        ctx.strokeStyle = `rgba(0, 240, 255, ${0.08 + 0.04 * pulse})`;
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [isAnimating, options.length]);

  // Breach animation
  const runBreach = useCallback((breach: BreachState) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const positions = positionsRef.current;
    const edges = edgesRef.current;
    const totalSegments = breach.path.length - 1;
    const BASE_DURATION = 60; // ms per segment at fastest

    let currentSegment = 0;
    let segmentStart = performance.now();

    const animate = (now: number) => {
      if (currentSegment >= totalSegments) {
        // Animation complete
        setSelectedIndex(breach.path[totalSegments]);
        setIsAnimating(false);
        onBreachComplete(breach.winnerId);
        return;
      }

      const { w, h } = sizeRef.current;
      const globalProgress = currentSegment / totalSegments;
      const segmentDuration = BASE_DURATION * (1 + globalProgress * 5);
      const segmentProgress = Math.min(1, (now - segmentStart) / segmentDuration);

      const fromIdx = breach.path[currentSegment];
      const toIdx = breach.path[currentSegment + 1];
      const from = positions[fromIdx];
      const to = positions[toIdx];

      if (!from || !to) return;

      const px = from.x + (to.x - from.x) * segmentProgress;
      const py = from.y + (to.y - from.y) * segmentProgress;

      // Draw
      ctx.clearRect(0, 0, w, h);

      // All edges dim
      for (const [a, b] of edges) {
        const pa = positions[a], pb = positions[b];
        if (!pa || !pb) continue;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.strokeStyle = 'rgba(0, 255, 240, 0.06)';
        ctx.lineWidth = 1;
        ctx.shadowBlur = 0;
        ctx.stroke();
      }

      // Color shifts from cyan to yellow near the end
      const isNearEnd = globalProgress > 0.8;
      const trailColor = isNearEnd ? '249, 233, 0' : '0, 240, 255';
      const headColor = isNearEnd ? '#f9e900' : '#00f0ff';

      // Active edge with gradient trail
      const grad = ctx.createLinearGradient(from.x, from.y, px, py);
      grad.addColorStop(0, `rgba(${trailColor}, 0)`);
      grad.addColorStop(0.6, `rgba(${trailColor}, 0.35)`);
      grad.addColorStop(1, `rgba(${trailColor}, 0.95)`);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(px, py);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.shadowBlur = 15;
      ctx.shadowColor = `rgba(${trailColor}, 0.7)`;
      ctx.stroke();

      // Pulse head
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fillStyle = headColor;
      ctx.shadowBlur = 20;
      ctx.shadowColor = headColor;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Advance segment
      if (segmentProgress >= 1) {
        currentSegment++;
        segmentStart = now;

        // Mark visited node
        const arrivedIdx = toIdx;
        visitingRef.current.add(arrivedIdx);
        setVisitingSet(new Set(visitingRef.current));

        // Clear visit highlight after 200ms
        setTimeout(() => {
          visitingRef.current.delete(arrivedIdx);
          setVisitingSet(new Set(visitingRef.current));
        }, 200);
      }

      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);
  }, [onBreachComplete]);

  useImperativeHandle(ref, () => ({
    startBreach() {
      if (options.length < 2) return null;
      const winnerIndex = pickWinner(options.length);
      const winnerId = options[winnerIndex].id;
      const path = generatePath(options.length, winnerIndex);

      setSelectedIndex(null);
      setVisitingSet(new Set());
      visitingRef.current.clear();
      setIsAnimating(true);

      const breach: BreachState = {
        path,
        segmentIndex: 0,
        startTime: performance.now(),
        winnerId,
      };
      breachRef.current = breach;

      // Defer to next frame so isAnimating state propagates
      requestAnimationFrame(() => runBreach(breach));

      return winnerId;
    },
  }), [options, runBreach]);

  // Cleanup on unmount
  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const nodeSize = options.length <= 6 ? 100 : options.length <= 12 ? 80 : 62;

  return (
    <div ref={containerRef} className="node-grid-container">
      <canvas ref={canvasRef} className="node-grid-canvas" />
      {positions.map((pos, i) => {
        const opt = options[i];
        if (!opt) return null;
        const isVisiting = visitingSet.has(i);
        const isSelected = selectedIndex === i;
        return (
          <div
            key={opt.id}
            className={`node${isVisiting ? ' node-visiting' : ''}${isSelected ? ' node-selected' : ''}`}
            style={{
              left: pos.x,
              top: pos.y,
              width: nodeSize,
              height: nodeSize,
            }}
          >
            {opt.label}
          </div>
        );
      })}
    </div>
  );
});
