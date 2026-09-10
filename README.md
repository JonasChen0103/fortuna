# 揪 Pick — Cyberpunk Random Picker

Cyberpunk 風格的線上抽籤工具，靈感來自 Cyberpunk 2077 的 Breach Protocol。

## Features

- **Breach Protocol 動畫** — 節點網路上的電流脈衝動畫，逐步收斂到隨機結果
- **加密公平隨機** — 使用 `crypto.getRandomValues()` + rejection sampling，無 modulo bias
- **自訂標題與選項** — 自由編輯抽籤主題和所有選項
- **抽後移除/保留** — 可切換抽到後是否移除該選項
- **中英雙語** — 繁體中文 / English 一鍵切換
- **狀態持久化** — localStorage 自動儲存，重新整理不遺失
- **太空船操控面板 UI** — 駕駛艙框架、掃描線、HUD 儀表板裝飾
- **零額外依賴** — 僅 React 19 + TypeScript，視覺效果全靠 CSS + Canvas

## Tech Stack

- Vite + React 19 + TypeScript
- Canvas API（背景效果 + 節點連線動畫）
- CSS clip-path / drop-shadow（CB2077 風格切角、六角節點）
- Google Fonts — Orbitron

## Development

```bash
npm install
npm run dev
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
