const t = {
  defaultTitle: { zh: '隨機抽選', en: 'RANDOM PICK' },
  initiate: { zh: '啟動入侵', en: 'INITIATE BREACH' },
  again: { zh: '再抽一次', en: 'RUN AGAIN' },
  breachComplete: { zh: '目標鎖定', en: 'TARGET LOCKED' },
  addOption: { zh: '新增選項', en: 'ADD OPTIONS' },
  removeAfterPick: { zh: '抽後移除', en: 'REMOVE AFTER PICK' },
  manifest: { zh: '目標清單', en: 'MANIFEST' },
  history: { zh: '執行紀錄', en: 'LOG' },
  systems: { zh: '系統', en: 'SYSTEMS' },
  clearHistory: { zh: '清除', en: 'CLEAR' },
  noHistory: { zh: '尚無紀錄', en: 'NO RECORDS' },
  noOptions: { zh: '尚未載入任何目標', en: 'NO TARGETS LOADED' },
  oneOptionNeeded: { zh: '至少需要兩個目標', en: 'NEED 2 TARGETS' },
  emptyHint: { zh: '在目標清單加入至少兩個選項', en: 'Add at least two options to the manifest' },
  options: { zh: '選項', en: 'Option' },
  title: { zh: '任務名稱', en: 'MISSION NAME' },
  placeholder: { zh: '輸入選項名稱…', en: 'Option name…' },
  dismiss: { zh: '關閉', en: 'DISMISS' },
  clearAll: { zh: '清除全部', en: 'PURGE ALL' },
  confirmClear: { zh: '再按一次確認', en: 'PRESS AGAIN TO CONFIRM' },
  delete: { zh: '刪除', en: 'Delete' },
  switchLang: { zh: '切換語言', en: 'Switch language' },
  status: { zh: '狀態', en: 'STATUS' },
  last: { zh: '上次', en: 'LAST' },
  odds: { zh: '中選率', en: 'ODDS' },
  runs: { zh: '次數', en: 'RUNS' },
  ready: { zh: '待命', en: 'READY' },
  scanning: { zh: '掃描中', en: 'SCANNING' },
  locked: { zh: '已鎖定', en: 'LOCKED' },
  noTargets: { zh: '無目標', en: 'NO TARGETS' },
} as const;

export const formatTime = (ts: number) =>
  new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export type Lang = 'zh' | 'en';
export type TrKey = keyof typeof t;
export const tr = (key: TrKey, lang: Lang): string => t[key][lang];
