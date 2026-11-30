import { useRef, useEffect, useImperativeHandle, useState, type Ref } from 'react';
import type { PickerOption } from './types';

/** Total breach animation length in ms. Hops decelerate toward the end. */
const BREACH_MS = 2000;
const IDLE_EDGE_ALPHA = 0.22;

interface NodePos {
  x: number;
  y: number;
}

interface Layout {
  size: number;
  pos: NodePos[];
  edges: [number, number][];
  d: number; // node diameter
  hole: number; // free radius in the centre, for the readout
}

const EMPTY: Layout = { size: 0, pos: [], edges: [], d: 0, hole: 0 };

export interface NodeGridHandle {
  startBreach: () => void;
}

interface Props {
  options: PickerOption[];
  onBreachComplete: (winnerId: string) => void;
  ref: Ref<NodeGridHandle>;
}

/**
 * Concentric rings, outermost first. Picks the largest node diameter whose rings
 * hold all n nodes while keeping the centre clear for the readout.
 */
function computeLayout(n: number, size: number): Layout {
  if (n < 1 || size < 50) return EMPTY;
  const dMax = Math.min(n <= 6 ? 104 : n <= 12 ? 88 : 72, size * 0.2);

  // [radius, capacity] per ring at diameter d, or null if n nodes don't fit.
  const ringsAt = (d: number, maxRings: number) => {
    const rings: [number, number][] = [];
    let total = 0;
    for (let r = size / 2 - d * 0.6; total < n && rings.length < maxRings && r >= size * 0.22; r -= d * 1.08) {
      const cap = Math.floor((2 * Math.PI * r) / (d * 1.08));
      rings.push([r, cap]);
      total += cap;
    }
    // ponytail: below 10px we stop shrinking and let nodes overlap (only hit with ~200 options on a phone)
    return total >= n || d <= 10 ? rings : null;
  };

  // Prefer a single ring unless that shrinks the nodes by more than a quarter.
  let d = dMax;
  let rings = ringsAt(d, 1);
  while (!rings && d - 2 >= dMax * 0.75) rings = ringsAt((d -= 2), 1);
  if (!rings) rings = ringsAt((d = dMax), Infinity);
  while (!rings) rings = ringsAt((d -= 2), Infinity);

  // Spread nodes across rings in proportion to capacity.
  const totalCap = rings.reduce((s, [, c]) => s + c, 0);
  const counts = rings.map(([, c]) => Math.floor((n * c) / totalCap));
  for (let k = 0, left = n - counts.reduce((a, b) => a + b, 0); left > 0; left--, k++) counts[k % counts.length]++;

  const c = size / 2;
  const pos = rings.flatMap(([r], k) =>
    Array.from({ length: counts[k] }, (_, i) => {
      const a = ((i + (k % 2) / 2) / counts[k]) * Math.PI * 2 - Math.PI / 2;
      return { x: Math.round(c + r * Math.cos(a)), y: Math.round(c + r * Math.sin(a)) };
    }),
  );

  const edges: [number, number][] = [];
  let base = 0;
  counts.forEach((cnt, k) => {
    const next = base + cnt;
    for (let i = 0; i < cnt; i++) {
      if (i + 1 < cnt || cnt > 2) edges.push([base + i, base + ((i + 1) % cnt)]); // ring
      if (counts.length === 1 && cnt > 4) edges.push([base + i, base + ((i + Math.max(2, Math.floor(cnt / 3))) % cnt)]); // star chords
      if (k + 1 < counts.length && counts[k + 1]) edges.push([base + i, next + (Math.round((i / cnt) * counts[k + 1]) % counts[k + 1])]); // spoke inward
    }
    base = next;
  });

  return { size, pos, edges, d, hole: rings[rings.length - 1][0] - d / 2 };
}

function generatePath(n: number, winner: number): number[] {
  const hops = 10 + Math.floor(Math.random() * 4);
  const path = [Math.floor(Math.random() * n)];
  while (path.length < hops) {
    let next: number;
    do { next = Math.floor(Math.random() * n); } while (next === path[path.length - 1]);
    path.push(next);
  }
  if (path[path.length - 1] === winner) path.pop(); // final hop must actually travel
  path.push(winner);
  return path;
}

/** Cumulative end time of each hop; later hops take up to ~5x longer, total = BREACH_MS. */
function hopEnds(hops: number): number[] {
  const weights = Array.from({ length: hops }, (_, i) => 1 + 4 * (i / hops) ** 2);
  const total = weights.reduce((a, b) => a + b, 0);
  let acc = 0;
  return weights.map(w => (acc += (w / total) * BREACH_MS));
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

function drawEdges(ctx: CanvasRenderingContext2D, { size, pos, edges }: Layout, alpha: number) {
  ctx.clearRect(0, 0, size, size);
  ctx.beginPath();
  for (const [a, b] of edges) {
    ctx.moveTo(pos[a].x, pos[a].y);
    ctx.lineTo(pos[b].x, pos[b].y);
  }
  ctx.strokeStyle = `rgba(53, 232, 255, ${alpha})`;
  ctx.lineWidth = 1;
  ctx.stroke();
}

export function NodeGrid({ options, onBreachComplete, ref }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const layoutRef = useRef(EMPTY);
  const rafRef = useRef(0); // non-zero while a breach is running

  const [layout, setLayout] = useState(EMPTY);
  const [active, setActive] = useState<number | null>(null);
  const [winner, setWinner] = useState<PickerOption | null>(null);

  // Layout: recompute on option count or container size change.
  useEffect(() => {
    const container = containerRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    // ResizeObserver also fires once on observe(), which does the initial layout.
    const ro = new ResizeObserver(() => {
      const size = container.clientWidth;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = canvas.height = size * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const next = computeLayout(options.length, size);
      layoutRef.current = next;
      setLayout(next);
      if (!rafRef.current) drawEdges(ctx, next, IDLE_EDGE_ALPHA);
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [options.length]);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  useImperativeHandle(ref, () => ({
    startBreach() {
      const n = options.length;
      const ctx = canvasRef.current?.getContext('2d');
      if (n < 2 || rafRef.current || !ctx) return;

      const win = pickWinner(n);
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const path = reduced ? [win] : generatePath(n, win);
      const ends = hopEnds(path.length - 1);
      setWinner(null);
      setActive(path[0]);

      let start = 0;
      let seg = 0; // travelling from path[seg] to path[seg + 1]
      const frame = (now: number) => {
        start ||= now;
        const t = now - start;
        const prevSeg = seg;
        while (seg < ends.length && t >= ends[seg]) seg++;
        if (seg !== prevSeg) setActive(path[seg]);

        const L = layoutRef.current;
        if (seg >= ends.length) {
          rafRef.current = 0;
          drawEdges(ctx, L, IDLE_EDGE_ALPHA);
          setActive(null);
          setWinner(options[win]);
          onBreachComplete(options[win].id);
          return;
        }
        rafRef.current = requestAnimationFrame(frame);

        const from = L.pos[path[seg]];
        const to = L.pos[path[seg + 1]];
        if (!from || !to) return; // layout mid-resize; next frame catches up
        const segStart = seg ? ends[seg - 1] : 0;
        const p = (t - segStart) / (ends[seg] - segStart);
        const x = from.x + (to.x - from.x) * p;
        const y = from.y + (to.y - from.y) * p;

        drawEdges(ctx, L, 0.07);
        // Magenta while scanning, yellow on the final two hops.
        const rgb = seg >= ends.length - 2 ? '252, 238, 10' : '255, 62, 165';
        ctx.lineWidth = 1.5;

        const prev = L.pos[path[seg - 1]];
        if (prev) { // previous hop fades out
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(from.x, from.y);
          ctx.strokeStyle = `rgba(${rgb}, ${0.35 * (1 - p)})`;
          ctx.stroke();
        }

        const grad = ctx.createLinearGradient(from.x, from.y, x, y);
        grad.addColorStop(0, `rgba(${rgb}, 0.1)`);
        grad.addColorStop(1, `rgba(${rgb}, 0.95)`);
        ctx.shadowColor = `rgba(${rgb}, 0.8)`;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(x, y);
        ctx.strokeStyle = grad;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fillStyle = `rgb(${rgb})`;
        ctx.fill();
        ctx.shadowBlur = 0;
      };
      rafRef.current = requestAnimationFrame(frame);
    },
  }));

  const { d, hole } = layout;
  const core = Math.min(hole * 1.5, 300);
  const scanning = active !== null ? options[active] : null;
  const coreState = scanning ? 'scanning' : winner ? 'locked' : 'idle';

  return (
    <div ref={containerRef} className="node-grid-container">
      <canvas ref={canvasRef} className="node-grid-canvas" />
      {core > 0 && (
        <div className="grid-core" data-state={coreState} style={{ width: core, height: core }} aria-hidden="true">
          <div className={scanning || winner ? 'grid-core-label' : 'grid-core-count'}>
            {scanning?.label ?? winner?.label ?? String(options.length).padStart(2, '0')}
          </div>
          <div className="grid-core-caption">{scanning ? 'SCANNING' : winner ? 'LOCKED' : 'NODES ONLINE'}</div>
        </div>
      )}
      {layout.pos.map((pos, i) => {
        const opt = options[i];
        if (!opt) return null;
        const state = active === i ? 'active' : winner?.id === opt.id ? 'selected' : undefined;
        return (
          <div
            key={opt.id}
            className="node"
            data-state={state}
            title={opt.label}
            style={{ left: pos.x, top: pos.y, width: d, height: d, fontSize: Math.max(9, Math.min(17, d * 0.18)) }}
          >
            {d >= 80 && <small>{String(i + 1).padStart(2, '0')}</small>}
            <span>{opt.label}</span>
          </div>
        );
      })}
    </div>
  );
}
