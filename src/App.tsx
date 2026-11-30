import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import './App.css';
import { usePickerState } from './usePickerState';
import { CyberBackground } from './CyberBackground';
import { GlitchText } from './GlitchText';
import { NodeGrid, type NodeGridHandle } from './NodeGrid';
import { Manifest } from './Manifest';
import { Clock, EntropyFeed } from './Readouts';
import { tr, formatTime, type TrKey } from './i18n';

/** How long the winning node stays lit before the result opens. */
const RESULT_HOLD_MS = 300;

/** Each subsystem gets its own colour, set as --c on the element. */
const tone = (name: string) => ({ '--c': `var(--${name})` }) as CSSProperties;
const pad2 = (n: number) => String(n).padStart(2, '0');

function ModHead({ code, title, children }: { code: string; title: string; children?: ReactNode }) {
  return (
    <div className="mod-head">
      <i className="led" />
      <span className="mod-code">{code}</span>
      <h2 className="mod-title">{title}</h2>
      {children}
    </div>
  );
}

export default function App() {
  const [state, dispatch] = usePickerState();
  const gridRef = useRef<NodeGridHandle>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const { lang, options, history } = state;
  const T = (key: TrKey) => tr(key, lang);
  const canBreach = options.length >= 2;
  const status: TrKey = isAnimating ? 'scanning' : !canBreach ? 'noTargets' : result !== null ? 'locked' : 'ready';

  const handleBreach = () => {
    if (isAnimating || !canBreach) return;
    setIsAnimating(true);
    setResult(null);
    gridRef.current?.startBreach();
  };

  const handleBreachComplete = (winnerId: string) => {
    const winner = options.find(o => o.id === winnerId);
    setTimeout(() => {
      setIsAnimating(false);
      if (!winner) return;
      setResult(winner.label);
      dispatch({
        type: 'PICK_COMPLETE',
        label: winner.label,
        removeId: state.removeAfterPick ? winnerId : undefined,
      });
    }, RESULT_HOLD_MS);
  };

  // Esc dismisses the result; Space fires when no control has focus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setResult(null);
      else if (e.key === ' ' && document.activeElement === document.body) {
        e.preventDefault();
        handleBreach();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="console" lang={lang === 'zh' ? 'zh-Hant' : 'en'}>
      {/* ——— Top strip ——— */}
      <header className="plate top">
        {/* The site name is the page's h1; the nameplate shows the user's own title for this draw */}
        <h1 className="brand">
          <img src="/favicon.svg" width="24" height="24" alt="" />
          <b>天選號</b>
          <span>TIANXUAN</span>
        </h1>
        <h2 className="nameplate screen" style={tone('yellow')}>
          <GlitchText text={state.title || T('defaultTitle')} />
        </h2>
        <div className="top-right">
          <ul className="lamps" aria-hidden="true">
            <li style={tone('green')} data-on={status === 'ready' || undefined}>RDY</li>
            <li style={tone('magenta')} data-on={isAnimating || undefined} data-blink>SCAN</li>
            <li style={tone('yellow')} data-on={result !== null || undefined}>LOCK</li>
          </ul>
          <Clock />
          <button className="key" onClick={() => dispatch({ type: 'TOGGLE_LANG' })} aria-label={T('switchLang')}>
            {lang === 'zh' ? 'EN' : '中'}
          </button>
        </div>
      </header>

      {/* ——— Main viewport ——— */}
      <main className="plate viewport">
        <div className="glass">
          <CyberBackground />
          <div className="view-tag view-tl" aria-hidden="true">VIEW-01 // TARGET ARRAY</div>
          <div className="view-tag view-tr" aria-hidden="true"><i className="rec" />LIVE</div>
          <div className="view-tag view-bl" aria-hidden="true">LAT 25.033°N<br />LNG 121.565°E</div>
          <div className="view-tag view-br" aria-hidden="true">{pad2(options.length)} NODES // {pad2(history.length)} RUNS</div>

          {canBreach ? (
            <NodeGrid ref={gridRef} options={options} onBreachComplete={handleBreachComplete} />
          ) : (
            <div className="empty-state">
              <div className="empty-hex" aria-hidden="true">{options.length}/2</div>
              <p className="empty-msg">{T(options.length ? 'oneOptionNeeded' : 'noOptions')}</p>
              <p className="empty-hint">{T('emptyHint')}</p>
              <button className="key key-yellow" onClick={() => document.getElementById('picker-new-option')?.focus()}>
                + {T('addOption')}
              </button>
            </div>
          )}

          {result !== null && (
            <div className="result" role="dialog" aria-modal="true" aria-label={T('breachComplete')} onClick={() => setResult(null)}>
              <div className="result-label"><GlitchText text={T('breachComplete')} /></div>
              <div className="result-name" data-text={result}><GlitchText text={result} /></div>
              {history[0] && (
                <div className="result-meta">RUN {pad2(history.length)} <i /> {formatTime(history[0].timestamp)}</div>
              )}
              <div className="result-actions">
                {canBreach && (
                  <button className="key key-yellow" autoFocus onClick={handleBreach}>{T('again')}</button>
                )}
                {/* no handler needed: the click bubbles to the overlay, which closes it */}
                <button className="key" autoFocus={!canBreach}>{T('dismiss')}</button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ——— Launch deck ——— */}
      <section className="plate deck">
        <dl className="lcd screen" style={tone('amber')}>
          <div><dt>{T('status')}</dt><dd data-status={status}>{T(status)}</dd></div>
          <div><dt>{T('last')}</dt><dd>{history[0]?.label ?? '—'}</dd></div>
        </dl>

        <div className="launch-wrap">
          <div className="launch-bay">
            <button className="launch" onClick={handleBreach} disabled={isAnimating || !canBreach}>
              {T('initiate')}
            </button>
          </div>
          <kbd className="kbd-hint" aria-hidden="true">SPACE</kbd>
        </div>

        <button
          className="switch"
          role="switch"
          aria-checked={state.removeAfterPick}
          disabled={isAnimating}
          onClick={() => dispatch({ type: 'TOGGLE_REMOVE_AFTER_PICK' })}
        >
          <span className="switch-label">{T('removeAfterPick')}</span>
          <span className="switch-row">
            <i data-mode="keep">KEEP</i>
            <span className="switch-track"><span className="switch-knob" /></span>
            <i data-mode="elim">ELIM</i>
          </span>
        </button>
      </section>

      {/* ——— M-01 Manifest ——— */}
      <section className="plate mod mod-manifest" style={tone('cyan')}>
        <ModHead code="M-01" title={T('manifest')}>
          <span className="mod-count">{pad2(options.length)}<small>/200</small></span>
        </ModHead>
        <Manifest state={state} dispatch={dispatch} disabled={isAnimating} />
      </section>

      <aside className="col-right">
        {/* ——— M-02 Exec log ——— */}
        <section className="plate mod mod-log" style={tone('magenta')}>
          <ModHead code="M-02" title={T('history')}>
            <button className="key key-sm" onClick={() => dispatch({ type: 'CLEAR_HISTORY' })} disabled={!history.length}>
              {T('clearHistory')}
            </button>
          </ModHead>
          <ol className="log screen">
            {history.length === 0 && <li className="list-empty">— {T('noHistory')} —</li>}
            {history.map((h, i) => (
              <li key={h.timestamp + '-' + i} className="log-item">
                <span className="log-n">{pad2(history.length - i)}</span>
                <span className="log-label">{h.label}</span>
                <time>{formatTime(h.timestamp)}</time>
              </li>
            ))}
          </ol>
        </section>

        {/* ——— M-03 Systems: real odds, run count, live CSPRNG samples ——— */}
        <section className="plate mod" style={tone('green')}>
          <ModHead code="M-03" title={T('systems')} />
          <div className="sys screen">
            <div className="sys-row">
              <span>{T('odds')}</span>
              <b>{canBreach ? `1 : ${options.length}` : '— : —'}</b>
              <em>{canBreach ? (100 / options.length).toFixed(1) + '%' : ''}</em>
            </div>
            <div className="meter" style={{ '--v': canBreach ? 100 / options.length : 0 } as CSSProperties} />
            <div className="sys-row">
              <span>{T('runs')}</span>
              <b>{pad2(history.length)}</b>
            </div>
            <div className="sys-row"><span>CSPRNG</span></div>
            <EntropyFeed />
          </div>
        </section>

        <footer className="maker">
          <p>Designed &amp; Built by Jonas Chen</p>
          <p>&copy; {new Date().getFullYear()} &bull; All rights reserved.</p>
        </footer>
      </aside>
    </div>
  );
}
