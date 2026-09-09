const t = {
  defaultTitle: { zh: '隨機抽選', en: 'RANDOM PICK' },
  initiate: { zh: '啟動入侵', en: 'INITIATE BREACH' },
  breachComplete: { zh: '入侵完成', en: 'BREACH COMPLETE' },
  addOption: { zh: '新增選項', en: 'Add Option' },
  removeAfterPick: { zh: '抽後移除', en: 'Remove after pick' },
  history: { zh: '抽獎紀錄', en: 'Pick History' },
  clearHistory: { zh: '清除紀錄', en: 'Clear' },
  noOptions: { zh: '請新增選項', en: 'Add options to begin' },
  settings: { zh: '設定', en: 'Settings' },
  options: { zh: '選項', en: 'Options' },
  title: { zh: '標題', en: 'Title' },
  placeholder: { zh: '輸入選項名稱...', en: 'Enter option name...' },
  dismiss: { zh: '關閉', en: 'DISMISS' },
  oneOptionNeeded: { zh: '至少需要兩個選項', en: 'Need at least 2 options' },
  clearAll: { zh: '清除', en: 'CLR' },
} as const;

export type Lang = 'zh' | 'en';
export const tr = (key: keyof typeof t, lang: Lang): string => t[key][lang];
