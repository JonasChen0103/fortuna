export interface PickerOption {
  id: string;
  label: string;
}

export interface PickResult {
  label: string;
  timestamp: number;
}

export interface PickerState {
  title: string;
  options: PickerOption[];
  history: PickResult[];
  removeAfterPick: boolean;
  lang: 'zh' | 'en';
}

export type PickerAction =
  | { type: 'SET_TITLE'; title: string }
  | { type: 'ADD_OPTION'; label: string }
  | { type: 'REMOVE_OPTION'; id: string }
  | { type: 'EDIT_OPTION'; id: string; label: string }
  | { type: 'TOGGLE_REMOVE_AFTER_PICK' }
  | { type: 'TOGGLE_LANG' }
  | { type: 'PICK_COMPLETE'; label: string; removeId?: string }
  | { type: 'CLEAR_HISTORY' }
  | { type: 'CLEAR_ALL' }
  | { type: 'SET_OPTIONS'; options: PickerOption[] };
