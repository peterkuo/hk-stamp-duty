# hk-stamp-duty 接手紀錄

## 目標與使用情境
- **產品名稱**：HK Property & Lease Stamp（中文：香港買樓與租約印花稅）
- **Slug / Repo**：`hk-stamp-duty` / `peterkuo/hk-stamp-duty`（Public，`main` `/` 根目錄）
- **正式網址**：https://peterkuo.github.io/hk-stamp-duty/
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`HK`**（公開清單 `webApps` 標記 `data-region="HK"`）。
- **語系政策**：產品內文 UI 支援 `zh-TW`（含 `zh-HK` / `zh-MO` / `zh-Hant`）與 `en`（其餘首選語系自動回退 `en`）；`tools/directory-names.json` 已填齊全部 18 語系簡短名稱並附香港地區標示。
- **目前版本**：**`v003 · Beta`**（`calculator-kit v1.1.0` L1 純 JSON 同位取代版，含原 `v003` 本機修正與全級距 `BigInt` 精確計算）。

## 檔案分工、資料保存、版本與快取機制
- **單庫自足 `calculator-kit` 核心（R236）**：`calc-kit.js`、`calc-descriptor.js`、`tools/calculator-kit/{descriptor.json,calculator-kit.lock.json,calc-kit.css,runtime/*.mjs}`、`tools/oracles/index.json`、`tools/batch-profile.json`、`tools/batch-probes.mjs`。
- **L1 雙生效期規則包（`ruleSets`）**：`hk-avd-2025`（`2025-02-26`..`2026-02-26`，最高 4.25%）與 `hk-avd-2026`（`2026-02-26`..`2027-04-01`，納入 2026-05-20 通過並追溯至 2026-02-26 生效的逾 1 億 6.5% 住宅稅階及 `100,000,001–109,574,470` 邊際寬減 `4,250,000 + 30%`）；`LAW_META.reviewDue` 嚴格對齊 `docs/LAW-SPEC.md` 之 `2027-01-01`（不自動順延）。
- **計算轉接層**：`calc.js` 100% 委派 `CalculatorKit` + `CalculatorDescriptor`（零重複稅率常數，保留全部舊匯出介面，並提供 `evaluateStrictRaw` / `buildCalculationCsv`）。
- **介面與離線**：`app.js` / `index.html` / `style.css` / `locales.js` / `sw.js` / `offline.html`（含 `calc-kit.js` 與 `calc-descriptor.js` 預快取與零 CDN 單檔內嵌）。
- **儲存鍵與無損遷移**：使用 `CalculatorKit.createRevisionSafeStorage` 保留既有 `hk-stamp-duty.state.v1` 並升級至 `hk-stamp-duty.state.v2`，雙向無損鏡像同步（支援 Web Locks + Lease CAS 跨頁保護與回退演練）。

## Parity Matrix（同位取代零閹割核對）
| 項目 | 原版狀態 | 新版（v003 L1） | 標記 |
|---|---|---|---|
| 買樓 AVD Scale 2（`≤$4M` HK$100 + 全邊際寬減） | `v002` 在 `band425` 有 733 組浮點 +1 元 bug（`HK-STAMP-DUTY-P2-001`） | `tier.whole` + `BigInt` `CEIL` 精確整數分子分母，11,012 組三方對拍 0 差異 | `corrected` |
| 2025–26 / 2026–27 預算案切換（逾 1 億 6.5%） | `budget` 雙按鈕硬編 if/else | 原生 `ruleSets` 生效期切換（`hk-avd-2025` / `hk-avd-2026`），界外日期撤回 `notApplicable` | `improved` |
| 租約釐印（0.25%/0.5%/1%、免租期、百元進位、$5 複本、各半拆帳） | `v002`/`v003` 有 2 組平均年租浮點進位 +1 元 bug（55m/$10k, 13m/$1.29335M） | L1 DAG 精確整數 `ceil(totalRent×12 / (months×100))×100`，永久入帳反例庫 | `corrected` |
| 樓價滑桿動態錨定（`HK-STAMP-DUTY-P1-001`）與 `step="1"` | `v003` 候選已修滑桿；`step="50000"` 使 `4,000,001` 判無效 | 完整保留 `syncAmountRange`，`priceInput` 改 `step="1"` 使 `4,000,001` 通過 `checkValidity()` | `improved` |
| SVG 曲線（`1M–15M`）與直接點擊/拖曳 Scrub | `renderPropertyChart` + `scrubChart` | 完整保留，資料源接線 `CalculatorKit` | `preserved` |
| 非法輸入撤回、`CSV`（BOM）、`Print / PDF`（A4）、50 步復原/重做、`#copyFallbackBox` | 原版部分缺漏／靜默保留舊值 | 統一 `OutputSnapshot` 撤回並禁用衍生操作，補齊 `#formulaTrace`、雙錨點法源與手機單行不截斷頁首 | `improved` |
| `(A)` 類 `zh-TW`/`en`、18 語 `directory-names.json`、雙導流（`#moreApps`／`#shareBtn`） | 既有合規 | 100% 保留；繁中快捷鍵對齊 `400萬 / 600萬 / 800萬 / 1,200萬` 與 `−10萬 / +10萬` | `improved` |
| `v003` 既有 lint/R154 修正 | 本機未提交 | 全數保留（`#toast` top-layer guard、`#lawReview`、`#language` 入 `dialog`、`minmax(0,1fr)`） | `preserved` |

## 驗收與品質閘門結果（v003）
- **三方對拍（舊引擎 v002 × 本機 v003 × `calculator-kit` L1 × 獨立 BigInt Oracle）**：**11,012 / 11,012 PASS（新引擎 vs Oracle = 0 差異）**；抓出並永久收錄 `v002` 733 組 `band425` 與 2 組租約浮點進位 +1 元缺陷。
- **`node --test tools/verify.mjs`**：**20/20 PASS**
- **`node --test tools/regression.test.mjs`**：**6/6 PASS**（含生效期切換、非法撤回、BOM CSV、`v1 <-> v2` 遷移／回退／再升級演練、3 組 Mutation 100% 攔截）
- **`node tools/verify-calc-app.mjs hk-stamp-duty --require-law-spec --smoke`**：**PASS**（18 Oracles、10 R230 探針、`stability-lint --strict` 0 error / 0 warn、`stability-smoke` 8/8 gates）
- **瀏覽器實機 CDP E2E 與雙端截圖自評（評審團 2.1）**：桌機 `1280×800` 與手機 `390×844` 全 PASS（0 溢位、0 console/page error、`headerH=44px`、頁籤單行齊平 `44px`、全按鈕 ≥44×44px、`file://offline.html` 正常）。

## GitHub 發布紀錄
- `v001` 首發（2026-12-26T21:02:06.589Z）→ `v002` Wave 3 CSS 回補（2026-12-27）→ `v003` **A 軌 `calculator-kit` L1 同位取代**（2026-12-31，含 `HK-STAMP-DUTY-P1-001` / `P2-001` 與租約浮點修復）。
- **預覽與驗證指令**：`node tools/prepare-preview.mjs`、`node --test tools/verify.mjs`、`node --test tools/regression.test.mjs`、`node tools/preview.mjs`、`node C:\projects\webApp\webapp-kit\tools\verify-calc-app.mjs hk-stamp-duty --require-law-spec --smoke`。
