# hk-stamp-duty 接手紀錄

## 目標與使用情境
- **產品名稱**：HK Property & Lease Stamp（中文：香港買樓與租約印花稅）
- **Slug / Repo**：`hk-stamp-duty` / `peterkuo/hk-stamp-duty`（尚未建倉）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`HK`**（公開清單 `webApps` 標記 `data-region="HK"`）。
- **語系政策**：產品內文 UI 支援 `zh-TW`（含 `zh-HK` / `zh-MO` / `zh-Hant`）與 `en`（其餘首選語系自動回退 `en`）；`tools/directory-names.json` 已填齊全部 18 語系簡短名稱並附香港地區標示。
- **目前版本**：**`v001 · Beta`**（`version.js` 為 `v001`，頁首純文字低調顯示 `v001 · Beta by TaiOne`）。

## 檔案分工、資料保存、版本與快取機制
- `calc.js`：純計算引擎（第 2 標準從價印花稅含 400 萬或以下 HK$100 與邊際寬減＋可選 2026–27 逾 1 億 6.5%；租約印花稅 0.25%/0.5%/1%＋免租期＋百元進位＋HK$5 複本）。
- `app.js` / `index.html` / `style.css` / `locales.js`：雙模式介面、SVG 稅額曲線、`localStorage` 本機保存與 Undo 重設、分享結果按鈕（`#shareBtn`）與「？」說明彈窗（含 `#moreApps` 與 `#feedback`）。
- `offline.html`：零 CDN 單檔離線版（保留 `#moreApps` 與 `#feedback` 白名單連結與完整 MIT License）。

## 預覽、測試與共用規範檢查指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
共用庫品質閘門：
```sh
node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs hk-stamp-duty --strict
node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs hk-stamp-duty
```

## GitHub 儲存庫、Pages 與發布解耦狀態
- **目前狀態**：已完成本機開發、全數驗收與乾淨本機 `git commit`（分支 `main`），**待「GH 發布員」統一單線建倉、推送、啟用 Pages 與投遞 `directory-queue`**（依 GH 單線發布解耦規範，本對話不執行 `gh repo create` / `git push`）。
- **預定遠端與正式網址**：`https://github.com/peterkuo/hk-stamp-duty`（Public，`main` `/` 根目錄）→ `https://peterkuo.github.io/hk-stamp-duty/`
- **公開清單投遞規格**：`data-region="HK"`、Beta 標籤、`(A)` 類硬地區限定。
- **Local 測試清單**：已透過 `catalog.mjs --add hk-stamp-duty "HK Property & Lease Stamp"` 登記。

## 已測項目與結果
- `node tools/icons.mjs`：PASS（產出 `icons/app-180.png`、`192.png`、`512.png`）
- `node tools/prepare-preview.mjs`：PASS（`Preview v001`，同步產出零 CDN 單檔 `offline.html`）
- `node --test tools/verify.mjs`：20/20 PASS（含第 2 標準 HK$4M HK$100 與邊際寬減／2026 逾 1 億 6.5%、租約 0.25%/0.5%/1%＋免租期＋百元進位＋$5 複本單元測試、`(A)` 類 `zh-TW`+`en` 語系與主語系回退、18 語 `directory-names.json`、`#moreApps`＋`#feedback` 離線白名單、SW 一致性）
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs hk-stamp-duty --strict`：PASS（0 error, 0 warn）
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs hk-stamp-duty`：PASS（5/5 gates，於 `concurrency-gate` 槽位保護下完成）
- 無頭 Edge 深度互動與 Hit-Test（`1280x800` 與 `390x844`、買樓／租約雙模式、`zh-TW`/`en`、`file://offline.html`、`?` 彈窗與 `#moreApps`、Reset+Undo）：ALL PASS（0 溢位、0 遮擋、手機按鈕全數 ≥ 44×44px）

## 免責與法規常數依據
- 主畫面結果區與「？」說明頁均明示「僅供本機試算參考，非正式法律／稅務／財務意見」。
- 模型依據：香港《印花稅條例》（第 117 章）及香港稅務局（IRD）2025–2026 年度官方標準稅率（第 2 標準 400 萬或以下 HK$100 及各邊際寬減級距、租約 ≤1 年/無固定 0.25%、1–3 年 0.5%、>3 年 1.0%、複本每份 HK$5、30 日內打釐印）。

## 已知限制與下一步
- 第 1 標準（非住宅／商業物業或特定應稅交易）與額外邊際案例未納入本首版。
- 待「GH 發布員」建倉推送並啟用 Pages；日後轉正（移除 `Beta`）前須通過 5 角色黑盒假人驗貨（Persona QA）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T21:02:06.589Z
- **GitHub 儲存庫**：https://github.com/peterkuo/hk-stamp-duty（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/hk-stamp-duty/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs hk-stamp-duty --sync --queue` 投遞至 `webApps` 待合批收錄。

## Wave 3 CSS 回補（v002，2026-12-27）
- 補齊 `#toast:not(.show):not(:popover-open) { display: none; }`（R154），並移除 `#bdLeaseDutyLabel` 上的靜態 `data-text="bdLeaseDuty"` 以避免買樓模式下殘留 `{rate}` 佔位符（`app.js` 租約模式仍動態替換）；升版 `v001 -> v002` 並重建 `offline.html`。
- 驗證：`node --test tools/verify.mjs`、`stability-lint` 0 error、`stability-smoke` 8/8 PASS。
