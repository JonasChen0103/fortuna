import { useState, type Dispatch } from 'react';
import type { PickerState, PickerAction } from './types';
import { tr } from './i18n';
import { IconClose, IconPlus } from './icons';

interface Props {
  state: PickerState;
  dispatch: Dispatch<PickerAction>;
  disabled: boolean; // locked while a breach is running
}

/** Console module M-01: mission name and the option list. */
export function Manifest({ state, dispatch, disabled }: Props) {
  const [newOption, setNewOption] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const { lang } = state;

  const addOption = () => {
    const label = newOption.trim();
    if (!label) return;
    dispatch({ type: 'ADD_OPTION', label });
    setNewOption('');
  };

  return (
    <fieldset className="manifest" disabled={disabled}>
      <label className="field">
        <span className="field-label">{tr('title', lang)}</span>
        <input
          className="input"
          value={state.title}
          onChange={e => dispatch({ type: 'SET_TITLE', title: e.target.value })}
          placeholder={tr('defaultTitle', lang)}
          maxLength={80}
        />
      </label>

      <div className="add-row">
        <input
          id="picker-new-option"
          className="input"
          value={newOption}
          onChange={e => setNewOption(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.nativeEvent.isComposing && addOption()}
          placeholder={tr('placeholder', lang)}
          aria-label={tr('addOption', lang)}
          maxLength={100}
        />
        <button className="key key-icon" onClick={addOption} aria-label={tr('addOption', lang)}><IconPlus /></button>
      </div>

      <ol className="option-list screen">
        {state.options.length === 0 && <li className="list-empty">— {tr('noTargets', lang)} —</li>}
        {state.options.map((opt, i) => (
          <li key={opt.id} className="option-item">
            <span className="option-index">{String(i + 1).padStart(2, '0')}</span>
            <input
              value={opt.label}
              onChange={e => dispatch({ type: 'EDIT_OPTION', id: opt.id, label: e.target.value })}
              aria-label={`${tr('options', lang)} ${i + 1}`}
              maxLength={100}
            />
            <button
              className="option-delete"
              onClick={() => dispatch({ type: 'REMOVE_OPTION', id: opt.id })}
              aria-label={`${tr('delete', lang)} ${opt.label}`}
            >
              <IconClose />
            </button>
          </li>
        ))}
      </ol>

      {/* Wipes options and history, so it takes two presses */}
      <button
        className="key key-danger"
        data-armed={confirmClear || undefined}
        onBlur={() => setConfirmClear(false)}
        onClick={() => {
          if (!confirmClear) return setConfirmClear(true);
          dispatch({ type: 'CLEAR_ALL' });
          setConfirmClear(false);
        }}
      >
        {tr(confirmClear ? 'confirmClear' : 'clearAll', lang)}
      </button>
    </fieldset>
  );
}
