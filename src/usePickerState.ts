import { useReducer, useEffect } from 'react';
import type { PickerState, PickerAction } from './types';

const STORAGE_KEY = 'cyberpunk-picker-state';

const defaultState: PickerState = {
  title: '',
  options: [],
  history: [],
  removeAfterPick: false,
  lang: 'zh',
};

function loadState(): PickerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as PickerState;
  } catch { /* corrupt data, use default */ }
  return defaultState;
}

function reducer(state: PickerState, action: PickerAction): PickerState {
  switch (action.type) {
    case 'SET_TITLE':
      return { ...state, title: action.title };
    case 'ADD_OPTION':
      return {
        ...state,
        options: [...state.options, { id: crypto.randomUUID(), label: action.label }],
      };
    case 'REMOVE_OPTION':
      return { ...state, options: state.options.filter(o => o.id !== action.id) };
    case 'EDIT_OPTION':
      return {
        ...state,
        options: state.options.map(o => o.id === action.id ? { ...o, label: action.label } : o),
      };
    case 'TOGGLE_REMOVE_AFTER_PICK':
      return { ...state, removeAfterPick: !state.removeAfterPick };
    case 'TOGGLE_LANG':
      return { ...state, lang: state.lang === 'zh' ? 'en' : 'zh' };
    case 'PICK_COMPLETE': {
      const history = [{ label: action.label, timestamp: Date.now() }, ...state.history];
      const options = action.removeId
        ? state.options.filter(o => o.id !== action.removeId)
        : state.options;
      return { ...state, history, options };
    }
    case 'CLEAR_HISTORY':
      return { ...state, history: [] };
    case 'CLEAR_ALL':
      return { ...state, title: '', options: [], history: [] };
    case 'SET_OPTIONS':
      return { ...state, options: action.options };
    default:
      return state;
  }
}

export function usePickerState() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  return [state, dispatch] as const;
}
