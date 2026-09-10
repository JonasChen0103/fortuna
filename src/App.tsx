import { useRef, useState, useCallback } from 'react';
import './App.css';
import { usePickerState } from './usePickerState';
import { CyberBackground } from './CyberBackground';
import { GlitchText } from './GlitchText';
import { NodeGrid, type NodeGridHandle } from './NodeGrid';
import { OptionEditor } from './OptionEditor';
import { tr } from './i18n';

export default function App() {
  const [state, dispatch] = usePickerState();
  const gridRef = useRef<NodeGridHandle>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [showFlash, setShowFlash] = useState(false);
  const [result, setResult] = useState<{ label: string } | null>(null);

  const handleBreach = () => {
    if (isAnimating || state.options.length < 2) return;
    setIsAnimating(true);
    setResult(null);
    gridRef.current?.startBreach();
  };

  const handleBreachComplete = useCallback((winnerId: string) => {
    const winner = state.options.find(o => o.id === winnerId);
    if (!winner) return;

    setShowFlash(true);
    setTimeout(() => setShowFlash(false), 300);

    setTimeout(() => {
      setResult({ label: winner.label });
      dispatch({
        type: 'PICK_COMPLETE',
        label: winner.label,
        removeId: state.removeAfterPick ? winnerId : undefined,
      });
      setIsAnimating(false);
    }, 600);
  }, [state.options, state.removeAfterPick, dispatch]);

  const dismissResult = () => setResult(null);

  return (
    <>
      <CyberBackground />
      <div className="noise-overlay" />

      {/* Cockpit viewport frame */}
      <div className="cockpit-frame" aria-hidden="true">
        <div className="cockpit-corner cockpit-tl" />
        <div className="cockpit-corner cockpit-tr" />
        <div className="cockpit-corner cockpit-bl" />
        <div className="cockpit-corner cockpit-br" />
        <div className="cockpit-crosshair" />
        <div className="cockpit-scan" />
        <div className="cockpit-readout cockpit-readout-tl">SYS.NAV // 07.7<br/>LAT 25.033°N<br/>LNG 121.565°E</div>
        <div className="cockpit-readout cockpit-readout-br">HULL 98.2%<br/>PWR ████░ 82%<br/>NET UPLINK OK</div>
      </div>

      <div className="top-bar">
        <div className="top-bar-left">
          <button className="btn-icon" onClick={() => setPanelOpen(true)} aria-label="Settings">
            ☰
          </button>
        </div>
        <div className="top-bar-title">
          <GlitchText text={state.title || tr('defaultTitle', state.lang)} />
        </div>
        <div className="top-bar-right">
          <button
            className="btn-clear"
            onClick={() => dispatch({ type: 'CLEAR_ALL' })}
            disabled={isAnimating}
          >
            {tr('clearAll', state.lang)}
          </button>
          <button className="btn-icon" onClick={() => dispatch({ type: 'TOGGLE_LANG' })}>
            {state.lang === 'zh' ? 'EN' : '中'}
          </button>
        </div>
      </div>

      {/* Left HUD sidebar decoration */}
      <div className="hud-side hud-side-left" aria-hidden="true">
        <div className="hud-block">
          <div className="hud-label">NET//LINK</div>
          <div className="hud-bar"><div className="hud-bar-fill" style={{ width: '72%' }} /></div>
          <div className="hud-bar"><div className="hud-bar-fill hud-bar-magenta" style={{ width: '45%' }} /></div>
          <div className="hud-bar"><div className="hud-bar-fill hud-bar-yellow" style={{ width: '88%' }} /></div>
        </div>
        <div className="hud-block">
          <div className="hud-label">BREACH.SYS</div>
          <div className="hud-data">v2.077</div>
          <div className="hud-data">PORT: 443</div>
          <div className="hud-data">PROTO: TLS</div>
        </div>
        <div className="hud-block">
          <div className="hud-label">ENTROPY</div>
          <div className="hud-waveform" />
        </div>
        <div className="hud-vert-line" />
      </div>

      {/* Right HUD sidebar decoration */}
      <div className="hud-side hud-side-right" aria-hidden="true">
        <div className="hud-block">
          <div className="hud-label">TGTPOOL</div>
          <div className="hud-data hud-data-cyan">{state.options.length} LOADED</div>
          <div className="hud-data">{state.removeAfterPick ? 'MODE:ELIM' : 'MODE:KEEP'}</div>
        </div>
        <div className="hud-block">
          <div className="hud-label">EXECLOG</div>
          {state.history.slice(0, 4).map((h, i) => (
            <div className="hud-data hud-data-dim" key={i}>{`> ${h.label.slice(0, 8)}`}</div>
          ))}
          {state.history.length === 0 && <div className="hud-data hud-data-dim">{'> --'}</div>}
        </div>
        <div className="hud-block">
          <div className="hud-label">SIGNAL</div>
          <div className="hud-waveform hud-waveform-alt" />
        </div>
        <div className="hud-vert-line" />
      </div>

      <div className="main-area">
        {state.options.length < 2 ? (
          <div className="no-options-msg">{tr('oneOptionNeeded', state.lang)}</div>
        ) : (
          <NodeGrid
            ref={gridRef}
            options={state.options}
            onBreachComplete={handleBreachComplete}
            disabled={isAnimating}
          />
        )}

        <button
          className="breach-btn"
          onClick={handleBreach}
          disabled={isAnimating || state.options.length < 2}
        >
          {tr('initiate', state.lang)}
        </button>
      </div>

      {showFlash && <div className="screen-flash" />}

      {result && (
        <div className="result-overlay" onClick={dismissResult}>
          <div className="result-overlay-label">
            <GlitchText text={tr('breachComplete', state.lang)} />
          </div>
          <div className="result-overlay-name" data-text={result.label}>
            <GlitchText text={result.label} />
          </div>
          <button className="result-dismiss-btn" onClick={dismissResult}>
            {tr('dismiss', state.lang)}
          </button>
        </div>
      )}

      {panelOpen && (
        <OptionEditor state={state} dispatch={dispatch} onClose={() => setPanelOpen(false)} />
      )}

      <div className="hud-status">
        {state.options.length} NODES // {state.history.length} RUNS
      </div>

      <footer className="site-footer">
        <p>Designed &amp; Built by Jonas Chen</p>
        <p className="site-footer-copy">&copy; {new Date().getFullYear()} &bull; All rights reserved.</p>
      </footer>
    </>
  );
}
