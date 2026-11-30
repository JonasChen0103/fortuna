import { useEffect, useState } from 'react';

const now = () => new Date().toLocaleTimeString([], { hourCycle: 'h23' });

export function Clock() {
  const [time, setTime] = useState(now);
  useEffect(() => {
    const id = setInterval(() => setTime(now()), 1000);
    return () => clearInterval(id);
  }, []);
  return <time className="clock">{time}</time>;
}

const sample = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join(' ').toUpperCase();

/** Live samples from the same CSPRNG that picks the winner. */
export function EntropyFeed() {
  const [rows, setRows] = useState(() => [sample(), sample(), sample()]);
  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const id = setInterval(() => setRows(r => [sample(), r[0], r[1]]), calm ? 4000 : 600);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="entropy-feed" aria-hidden="true">
      {rows.map((row, i) => <div key={i}>{row}</div>)}
    </div>
  );
}
