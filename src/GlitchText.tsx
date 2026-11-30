import { useEffect, useState } from 'react';

const GLYPHS = '01<>-_\\/=+#';

const scramble = (text: string) =>
  text.split('').map(c => (c === ' ' ? ' ' : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join('');

interface Props {
  text: string;
  delay?: number;
  className?: string;
}

export function GlitchText({ text, delay = 0, className }: Props) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [display, setDisplay] = useState(() => scramble(text));

  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    let frame = 0;
    const queue = text.split('').map((ch, i) => {
      const start = i + Math.random() * 4;
      return { ch, start, end: start + 8 + Math.random() * 10 };
    });
    const timer = window.setTimeout(() => {
      const step = () => {
        frame++;
        let done = true;
        let out = '';
        for (const q of queue) {
          if (frame >= q.end || q.ch === ' ') {
            out += q.ch;
          } else {
            done = false;
            out += frame >= q.start ? GLYPHS[Math.floor(Math.random() * GLYPHS.length)] : scramble(q.ch);
          }
        }
        setDisplay(out);
        if (!done) raf = requestAnimationFrame(step);
      };
      step();
    }, delay);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [text, delay, reduced]);

  return <span className={className}>{reduced ? text : display}</span>;
}
