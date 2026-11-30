// Layout audit: for every viewport × language × state, find text that is clipped, covered by
// another element, pushed off-screen, or truncated where it shouldn't be.
// Needs the dev server running (npm run dev) and Chrome installed.
// usage: npm run audit:layout [-- widths,comma,separated]
// env: AUDIT_URL (default http://localhost:5173/), CHROME_PATH, SHOTS=1 to save every screenshot
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const outDir = join(tmpdir(), 'cyberpunk-picker-layout-audit');
mkdirSync(outDir, { recursive: true });
const WIDTHS = (process.argv[2] ?? '320,360,390,430,600,768,1024,1099,1100,1150,1180,1220,1280,1366,1440,1536,1920').split(',').map(Number);
const URL_ = process.env.AUDIT_URL ?? 'http://localhost:5173/';
const PORT = 9334;
const chrome = spawn(process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PORT}`, '--no-first-run', '--hide-scrollbars',
  `--user-data-dir=${join(outDir, '.profile')}`, 'about:blank',
], { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, id = 0;
const pending = new Map();
const send = (method, params = {}) => new Promise((res, rej) => {
  const i = ++id;
  pending.set(i, { res, rej });
  ws.send(JSON.stringify({ id: i, method, params }));
});
const evaluate = async expr => {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? JSON.stringify(r.exceptionDetails));
  return r.result.value;
};
const shot = async name => {
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(outDir, name + '.png'), Buffer.from(data, 'base64'));
};

// Runs in the page. Returns a list of human-readable problems.
const AUDIT = String(() => {
  // Places where truncating / clamping is intended because the text is user data.
  const USER_DATA = '.nameplate, .lcd dd, .node, .grid-core-label, .log-label, .result-name';
  const issues = new Set();
  const vw = innerWidth;
  const desc = el => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).join('.') : '');
  const related = (a, b) => a === b || a.contains(b) || b.contains(a);
  const hit = (x, y) => document.elementFromPoint(Math.min(vw - 1, Math.max(0, x)), y);

  if (document.documentElement.scrollWidth > vw + 1) issues.add(`PAGE overflows horizontally (${document.documentElement.scrollWidth}px > ${vw}px)`);

  const modal = document.querySelector('.result');
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node; (node = walker.nextNode());) {
    const text = node.data.trim();
    const parent = node.parentElement;
    if (!text || !parent.checkVisibility({ visibilityProperty: true })) continue;
    if (parent.offsetWidth <= 1 && parent.offsetHeight <= 1) continue; // visually hidden on purpose (screen-reader only)
    if (modal && !modal.contains(parent) && modal.parentElement.contains(parent)) continue; // under the result overlay by design
    parent.scrollIntoView({ block: 'center', inline: 'nearest' });
    range.selectNodeContents(node);
    const label = `"${text.slice(0, 22)}" <${desc(parent)}>`;

    for (const r of range.getClientRects()) {
      if (r.width < 0.5 || r.height < 0.5) continue;
      if (r.left < -0.5 || r.right > vw + 0.5) { issues.add(`OFFSCREEN ${label} spans ${r.left.toFixed(0)}..${r.right.toFixed(0)} of ${vw}`); break; }

      let cut = null;
      for (let a = parent; a && a !== document.documentElement; a = a.parentElement) {
        const s = getComputedStyle(a);
        const clipX = s.overflowX !== 'visible';
        const clipY = s.overflowY !== 'visible' && !/auto|scroll/.test(s.overflowY); // scrollable is fine
        if (!clipX && !clipY) continue;
        const b = a.getBoundingClientRect();
        if ((clipX && (r.left < b.left - 0.5 || r.right > b.right + 0.5)) || (clipY && (r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5))) { cut = a; break; }
      }
      if (cut) {
        if (!cut.closest(USER_DATA)) issues.add(`CLIPPED ${label} by <${desc(cut)}>`);
        break;
      }

      if (getComputedStyle(parent).pointerEvents === 'none') continue; // can't hit-test; decorative overlays only
      const y = r.top + r.height / 2;
      for (const x of [r.left + 1, r.left + r.width / 2, r.right - 1]) {
        const top = hit(x, y);
        if (top && !related(top, parent)) { issues.add(`COVERED ${label} by <${desc(top)}>`); break; }
      }
    }
  }

  // Controls must be on screen and hittable in their own centre.
  for (const el of document.querySelectorAll('button, input')) {
    if (!el.checkVisibility({ visibilityProperty: true })) continue;
    if (modal && !modal.contains(el) && modal.parentElement.contains(el)) continue;
    el.scrollIntoView({ block: 'center', inline: 'nearest' });
    const r = el.getBoundingClientRect();
    const label = `<${desc(el)}> "${(el.textContent || el.placeholder || el.value || '').trim().slice(0, 18)}"`;
    if (r.left < -0.5 || r.right > vw + 0.5) issues.add(`OFFSCREEN control ${label}`);
    const top = hit(r.left + r.width / 2, r.top + r.height / 2);
    if (top && !related(top, el)) issues.add(`COVERED control ${label} by <${desc(top)}>`);
    // Placeholder wider than the field
    if (el.tagName === 'INPUT' && !el.value && el.placeholder) {
      const s = getComputedStyle(el);
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.font = s.font;
      const need = ctx.measureText(el.placeholder).width + (parseFloat(s.letterSpacing) || 0) * el.placeholder.length;
      const room = el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
      if (need > room + 1) issues.add(`PLACEHOLDER too wide ${label}: needs ${need.toFixed(0)}px, has ${room.toFixed(0)}px`);
    }
  }
  scrollTo(0, 0);
  return [...issues];
});

const names = ['牛肉麵', '壽司', '拉麵', '火鍋', '披薩', '漢堡', '咖哩飯', '水餃'];
const STATES = {
  empty: { options: 0 },
  eight: { options: 8, history: 2 },
  result: { options: 8, history: 2, run: true },
  oneLeftElim: { options: 1, history: 1, removeAfterPick: true },
};

const failures = [];
try {
  let target;
  for (let i = 0; i < 40 && !target; i++) {
    await sleep(250);
    try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(t => t.type === 'page'); } catch { /* not up yet */ }
  }
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(r => (ws.onopen = r));
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    const p = pending.get(m.id);
    if (!p) return;
    pending.delete(m.id);
    if (m.error) p.rej(new Error(m.error.message));
    else p.res(m.result);
  };
  await send('Page.enable');
  await send('Runtime.enable');
  // Reduced motion: no scramble/blink, breach resolves immediately — the audit sees settled text.
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Page.navigate', { url: URL_ });
  await sleep(1200);

  let runs = 0;
  for (const width of WIDTHS) {
    const heights = width === 1366 ? [620, 800] : width < 600 ? [700] : [800];
    for (const height of heights) {
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
      for (const lang of ['zh', 'en']) {
        for (const [stateName, st] of Object.entries(STATES)) {
          const state = {
            title: '', lang, removeAfterPick: !!st.removeAfterPick,
            options: names.slice(0, st.options).map((label, i) => ({ id: 'o' + i, label })),
            history: names.slice(2, 2 + (st.history ?? 0)).map(label => ({ label, timestamp: Date.now() })),
          };
          await evaluate(`localStorage.setItem('cyberpunk-picker-state', ${JSON.stringify(JSON.stringify(state))})`);
          await send('Page.reload');
          await sleep(350);
          await evaluate('document.fonts.ready.then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))');
          if (st.run) {
            await evaluate(`document.querySelector('.launch').click()`);
            for (let i = 0; i < 60 && !(await evaluate(`!!document.querySelector('.result')`)); i++) await sleep(50);
            await sleep(150);
          }
          const issues = await evaluate(`(${AUDIT})()`);
          runs++;
          const key = `${width}x${height} ${lang} ${stateName}`;
          if (issues.length) failures.push([key, issues]);
          if (issues.length || process.env.SHOTS) await shot(key.replace(/\s+/g, '-'));
        }
      }
    }
  }
  console.log(`${runs} configurations checked, ${failures.length} with problems` + (failures.length ? ` — screenshots in ${outDir}` : ''));
  // Group identical problems so the report is readable
  const byIssue = new Map();
  for (const [key, issues] of failures) for (const i of issues) byIssue.set(i, [...(byIssue.get(i) ?? []), key]);
  for (const [issue, keys] of byIssue) console.log(`\n${issue}\n    at: ${keys.join(' | ')}`);
} finally {
  ws?.close();
  chrome.kill();
}
process.exitCode = failures.length ? 1 : 0;
