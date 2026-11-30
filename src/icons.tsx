const base = {
  width: 18,
  height: 18,
  viewBox: '0 0 18 18',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  'aria-hidden': true,
} as const;

export const IconClose = () => <svg {...base}><path d="M4 4l10 10M14 4L4 14" /></svg>;
export const IconPlus = () => <svg {...base}><path d="M9 3v12M3 9h12" /></svg>;
