# 天選號 | 線上抽籤工具

Cyberpunk 風格的線上抽籤工具，靈感來自 Cyberpunk 2077 的 Breach Protocol。

## Features

- **Breach Protocol 動畫** — 節點網路上的電流脈衝動畫，約 2 秒逐步收斂到隨機結果（`BREACH_MS` 可調）
- **自動排版** — 選項多時自動排成多層同心環，200 個選項也不重疊
- **鍵盤操作** — `Space` 啟動抽選、`Esc` 關閉結果
- **加密公平隨機** — 使用 `crypto.getRandomValues()` + rejection sampling，無 modulo bias
- **自訂標題與選項** — 自由編輯抽籤主題和所有選項
- **抽後移除/保留** — 可切換抽到後是否移除該選項
- **中英雙語** — 繁體中文 / English 一鍵切換
- **狀態持久化** — localStorage 自動儲存，重新整理不遺失
- **太空船操控台 UI** — 整個畫面就是一座艦橋操作台：舷窗、目標清單、執行紀錄、系統讀數、發射鍵與模式開關都是常駐模組，各子系統以顏色區分
- **讀數都是真的** — 中選率、執行次數、狀態燈號、時鐘，以及與抽選同源的 CSPRNG 即時取樣
- **零額外依賴** — 僅 React 19 + TypeScript，視覺效果全靠 CSS + Canvas

## Tech Stack

- Vite + React 19 + TypeScript
- Canvas API（舷窗外的太空場景 + 節點連線動畫）
- CSS grid / container queries / clip-path（操作台版面、六角節點）
- Google Fonts — Rajdhani、JetBrains Mono

## Development

```bash
npm install
npm run dev
```

版面檢查（需先啟動 dev server 並安裝 Chrome）：在多種視窗寬度 × 中英文 × 各狀態下，找出被裁切、被遮擋或跑出畫面的文字與按鍵。

```bash
npm run audit:layout
```

## Build & Deploy

```bash
npm run build   # output → dist/
```

部署到 Cloudflare Pages：

1. 連結 GitHub repo
2. Build command: `npm run build`
3. Output directory: `dist`

## License

© 2026 Jonas Chen. All rights reserved.
