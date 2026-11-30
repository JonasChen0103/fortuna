import { useReducer, useEffect } from 'react';
import type { PickerState, PickerAction } from './types';

const STORAGE_KEY = 'cyberpunk-picker-state';
const MAX_OPTIONS = 200;
const MAX_HISTORY = 100;
const MAX_LABEL_LEN = 100;
const MAX_TITLE_LEN = 80;

const defaultState: PickerState = {
  title: '',
  options: [],
  history: [],
  removeAfterPick: false,
  lang: 'zh',
};

/** Validate and sanitise data loaded from localStorage. */
function validateState(data: unknown): PickerState | null {
  if (!data || typeof data !== 'object') return null;
  const s = data as Record<string, unknown>;

  if (typeof s.title !== 'string') return null;
  if (!Array.isArray(s.options) || !Array.isArray(s.history)) return null;
  if (typeof s.removeAfterPick !== 'boolean') return null;
  if (s.lang !== 'zh' && s.lang !== 'en') return null;

  const validOptions = s.options
    .filter((o): o is { id: string; label: string } =>
      !!o && typeof o === 'object' && typeof (o as Record<string, unknown>).id === 'string' && typeof (o as Record<string, unknown>).label === 'string'
    )
    .slice(0, MAX_OPTIONS)
    .map(o => ({ id: o.id, label: o.label.slice(0, MAX_LABEL_LEN) }));

  const validHistory = s.history
    .filter((h): h is { label: string; timestamp: number } =>
      !!h && typeof h === 'object' && typeof (h as Record<string, unknown>).label === 'string' && typeof (h as Record<string, unknown>).timestamp === 'number'
    )
    .slice(0, MAX_HISTORY);

  return {
    title: String(s.title).slice(0, MAX_TITLE_LEN),
    options: validOptions,
    history: validHistory,
    removeAfterPick: s.removeAfterPick as boolean,
    lang: s.lang as 'zh' | 'en',
  };
}

function loadState(): PickerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return validateState(JSON.parse(raw)) ?? defaultState;
  } catch { /* corrupt data, use default */ }
  return defaultState;
}

function reducer(state: PickerState, action: PickerAction): PickerState {
  switch (action.type) {
    case 'SET_TITLE':
      return { ...state, title: action.title.slice(0, MAX_TITLE_LEN) };
    case 'ADD_OPTION':
      if (state.options.length >= MAX_OPTIONS) return state;
      return {
        ...state,
        options: [...state.options, { id: crypto.randomUUID(), label: action.label.slice(0, MAX_LABEL_LEN) }],
      };
    case 'REMOVE_OPTION':
      return { ...state, options: state.options.filter(o => o.id !== action.id) };
    case 'EDIT_OPTION':
      return {
        ...state,
        options: state.options.map(o => o.id === action.id ? { ...o, label: action.label.slice(0, MAX_LABEL_LEN) } : o),
      };
    case 'TOGGLE_REMOVE_AFTER_PICK':
      return { ...state, removeAfterPick: !state.removeAfterPick };
    case 'TOGGLE_LANG':
      return { ...state, lang: state.lang === 'zh' ? 'en' : 'zh' };
    case 'PICK_COMPLETE': {
      const history = [{ label: action.label, timestamp: Date.now() }, ...state.history].slice(0, MAX_HISTORY);
      const options = action.removeId
        ? state.options.filter(o => o.id !== action.removeId)
        : state.options;
      return { ...state, history, options };
    }
    case 'CLEAR_HISTORY':
      return { ...state, history: [] };
    case 'CLEAR_ALL':
      return { ...state, title: '', options: [], history: [] };
    default:
      return state;
  }
}

export function usePickerState() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch { /* storage full or blocked — keep running in-memory */ }
  }, [state]);

  return [state, dispatch] as const;
}
