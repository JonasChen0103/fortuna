import { useEffect, useState } from 'react';

const GLYPHS = '!<>-_\\/[]{}=+*^?#@$%ヲアイウエオ01';

const scramble = (text: string) =>
  text.split('').map(c => (c === ' ' ? ' ' : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join('');

interface Props {
  text: string;
  delay?: number;
  className?: string;
}

export function GlitchText({ text, delay = 0, className }: Props) {
  const [display, setDisplay] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? text : scramble(text),
  );

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(text);
      return;
    }
    let raf = 0;
    let frame = 0;
    const queue = text.split('').map((ch, i) => {
      const start = i * 2 + Math.random() * 8;
      return { ch, start, end: start + 16 + Math.random() * 16 };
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
  }, [text, delay]);

  return <span className={className}>{display}</span>;
}
