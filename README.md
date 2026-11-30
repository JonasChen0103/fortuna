# Fortuna

太空船操控台風格的線上抽籤工具：輸入選項、按下啟動，由加密亂數抽出一個。靈感來自 Cyberpunk 2077 的 Breach Protocol。

**<https://pick.jonasblue.me>**

![Fortuna 的操作台畫面](public/og.jpg)

這是我自己做來用的個人專案，原始碼放在這裡供參考。

## 功能

- **公平的隨機** — 用 `crypto.getRandomValues()` 加 rejection sampling 抽選，沒有 modulo bias
- **抽選動畫** — 脈衝在節點之間跳躍，約 2 秒收斂到結果
- **最多 200 個選項** — 選項多時自動排成多層同心環，不會重疊
- **抽後移除** — 可切換抽中的選項要保留還是移除
- **紀錄與儲存** — 每次結果都留在執行紀錄裡；選項和設定存在瀏覽器的 localStorage
- **中英雙語**，以及鍵盤操作：`Space` 啟動、`Esc` 關閉結果
- **面板上的讀數是真的** — 中選率、執行次數、狀態燈號、時鐘，還有與抽選同源的亂數即時取樣

## 技術

- Vite + React 19 + TypeScript，沒有其他執行期相依套件
- Canvas：舷窗外的太空場景、節點之間的連線動畫
- CSS grid / container queries / clip-path：操作台版面和六角節點
- 字體：Rajdhani、JetBrains Mono（Google Fonts）

## 本機開發

```bash
npm install
npm run dev      # 開發伺服器
npm run build    # 輸出到 dist/
npm run lint
```

`npm run audit:layout` 會在多種視窗寬度 × 中英文 × 各狀態下，找出被裁切、被遮擋或跑出畫面的文字與按鍵（需先啟動開發伺服器並安裝 Chrome）。

## License

[MIT](LICENSE) © 2026 Jonas Chen
