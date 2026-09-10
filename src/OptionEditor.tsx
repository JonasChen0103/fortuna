import { useState, type Dispatch } from 'react';
import type { PickerState, PickerAction } from './types';
import { tr } from './i18n';

interface Props {
  state: PickerState;
  dispatch: Dispatch<PickerAction>;
  onClose: () => void;
}

export function OptionEditor({ state, dispatch, onClose }: Props) {
  const [newOption, setNewOption] = useState('');
  const { lang } = state;

  const addOption = () => {
    const label = newOption.trim();
    if (!label) return;
    dispatch({ type: 'ADD_OPTION', label });
    setNewOption('');
  };

  const formatTime = (ts: number) => {
    const d = new Date(ts);
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  };

  return (
    <>
      <div className="panel-backdrop" onClick={onClose} />
      <div className="side-panel">
        <div className="panel-header">
          <h2>{tr('settings', lang)}</h2>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>

        {/* Title */}
        <div className="panel-section">
          <div className="panel-section-label">{tr('title', lang)}</div>
          <input
            className="panel-input"
            value={state.title}
            onChange={e => dispatch({ type: 'SET_TITLE', title: e.target.value })}
            maxLength={80}
          />
        </div>

        {/* Options */}
        <div className="panel-section">
          <div className="panel-section-label">{tr('options', lang)}</div>
          <ul className="option-list">
            {state.options.map(opt => (
              <li key={opt.id} className="option-item">
                <input
                  value={opt.label}
                  onChange={e => dispatch({ type: 'EDIT_OPTION', id: opt.id, label: e.target.value })}
                  maxLength={100}
                />
                <button
                  className="option-delete-btn"
                  onClick={() => dispatch({ type: 'REMOVE_OPTION', id: opt.id })}
                  title="Delete"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
          <div className="add-option-row">
            <input
              className="panel-input"
              value={newOption}
              onChange={e => setNewOption(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addOption()}
              placeholder={tr('placeholder', lang)}
              maxLength={100}
            />
            <button className="btn-small" onClick={addOption}>+</button>
          </div>
        </div>

        {/* Remove after pick toggle */}
        <div className="panel-section">
          <div className="toggle-row">
            <span className="toggle-label">{tr('removeAfterPick', lang)}</span>
            <div
              className={`toggle-switch${state.removeAfterPick ? ' active' : ''}`}
              onClick={() => dispatch({ type: 'TOGGLE_REMOVE_AFTER_PICK' })}
              role="switch"
              aria-checked={state.removeAfterPick}
              tabIndex={0}
              onKeyDown={e => e.key === 'Enter' && dispatch({ type: 'TOGGLE_REMOVE_AFTER_PICK' })}
            />
          </div>
        </div>

        {/* History */}
        {state.history.length > 0 && (
          <div className="panel-section">
            <div className="history-header">
              <div className="panel-section-label">{tr('history', lang)}</div>
              <button className="btn-small" onClick={() => dispatch({ type: 'CLEAR_HISTORY' })}>
                {tr('clearHistory', lang)}
              </button>
            </div>
            <ul className="history-list">
              {state.history.map((h, i) => (
                <li key={i} className="history-item">
                  <span className="history-item-label">{h.label}</span>
                  <span className="history-item-time">{formatTime(h.timestamp)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Clear All */}
        <div className="panel-section panel-section-clear">
          <button className="btn-clear-all" onClick={() => { dispatch({ type: 'CLEAR_ALL' }); onClose(); }}>
            {tr('clearAll', lang)}
          </button>
        </div>
      </div>
    </>
  );
}
