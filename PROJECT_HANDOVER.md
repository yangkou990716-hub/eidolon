# EIDOLON III.2 接手指南

2026 年 12 月 17 日　尋路之藝 · 新手任務與機關圖鑑

## 專案規則 · 僅使用 GitHub 與 GitHub Pages

本規則適用於整個儲存庫及所有後續版本。以 GitHub 儲存庫為唯一開發與維護來源，網站只部署到 GitHub Pages，線上驗收以 GitHub Pages 為準。保留本機建置、測試與離線遊玩流程。

除非專案擁有者另有明確指示，請勿同步、部署或測試 ChatGPT Sites（GPT Site）。其登入與運作狀態不影響交付或驗收。

詳見 [AGENTS.md](AGENTS.md)。

## 第三章 · 新手操作複驗

[新版試玩](https://yangkou990716-hub.github.io/eidolon/wheels/?v=dde010ca7fcc) · [操作步驟與畫面對照](docs/novice/) · [前版試玩](https://yangkou990716-hub.github.io/eidolon/wheels-906c77041134/)

推著搖桿時可用另一指翻橋。側廊走過頭也能沿圓臺轉彎。月舟上方會指出能走到的下一站，仍要自己轉動機關。執行 `node tests/novice.mjs` 可重播三種誤操作與復原流程。

## 第三章 · 月舟、雙弦橋與花園

[正式遊戲](https://yangkou990716-hub.github.io/eidolon/?v=931c1f016) · [月舟練習](https://yangkou990716-hub.github.io/eidolon/wheels/?mode=device&scene=moon) · [花園對景](https://yangkou990716-hub.github.io/eidolon/wheels/?mode=device&scene=garden) · [新手試玩](https://yangkou990716-hub.github.io/eidolon/wheels/) · [畫面與測試紀錄](docs/wheels/)

登上月舟後，比較左邊的月舟和右邊的水斗刻度。空心點代表原位，實心點代表現在的位置。在花園分水盤選「對景接橋」，拖曳對準另一岸再放開。雙弦橋接通後，完整走到對岸就能收集「雙弦合鳴」。

正式版延用原存檔。練習與新手試玩只在記憶體記錄，重新整理前可從「暫停 → 本次紀錄」下載結果。保留 [#18 舊試玩版](https://yangkou990716-hub.github.io/eidolon/crossings/?v=f5833d72) 與[原始畫面對照](docs/crossings/)。修改原始碼後執行 `npm run build` 及 `npm test`。

## 側廊與截圖回歸

[正式首頁](https://yangkou990716-hub.github.io/eidolon/?v=931c1f016) 對應單檔 Git blob `931c1f0168dff15684735790c212d6282ae01f81`。#10 自動測試在側廊分別停 0、0.2、0.5 和 1 秒，預設鏡頭維持 0°，四組都能按 D 走到牽引栓。另測試觸控搖桿、手動拖曳、R 回正與掛鉤後原路返回。#11 的第 16 個場景以搖桿輸入完成，已納入 `npm test`。用 [III.1 基準](https://github.com/yangkou990716-hub/eidolon/tree/fdc8cfe43581d7d49c19a80a84339067b28d26b4/src) 產生[同機位對照](docs/issue-8/16-receding.jpg)，左為 III.1，右為本版。

## Issue #8 的操作與驗收

[新手任務舊版對照](https://yangkou990716-hub.github.io/eidolon/guide/index.html?v=6bf8152) 使用獨立存檔，保留 #10 修正前的轉鏡行為。測試目前版本請用正式首頁。[檢查畫面和驗收步驟](docs/issue-8/) 涵蓋七步引導、預演與實際結果、機關圖鑑和復原。沿用 #4 的新手盲測方式，請分開記錄自動測試、iPhone 16e Safari 和真人回饋。

## 雙弦橋已上線

先前雙弦橋版本使用 [ecbd067](https://github.com/yangkou990716-hub/eidolon/commit/ecbd06747805ec62fb43d2898d1fc740cfc6be17) 的 `dist/index.html`，發佈提交為 [1df1c82](https://github.com/yangkou990716-hub/eidolon/commit/1df1c82ebb2c534237efcbfd0f8ecf05784eb21c)。標題仍顯示 III.2。兩種重力解法、進度遷移和復原步驟見[雙弦橋紀錄](docs/issue-5/)。

[實機及新手驗收](docs/issue-4/) 仍待補測。保留 `trial/` 的原始測試基準及 `duet/` 的獨立預覽。正式首頁用 `#duet` 開支線時，試玩進度與主線分開儲存。

## 第三章修正進度

以 [Issue #1](https://github.com/yangkou990716-hub/eidolon/issues/1) 和[掛鉤重現、操作對照及實機清單](docs/issue-1/)追蹤 3.2.1 之後的修正。請先確認正在測的提交，保留手動探索。下方舊版的檔案雜湊僅供比對歷史版本。

## 交給下一位開發者

> 請從 https://github.com/yangkou990716-hub/eidolon 的 main 接手。先讀 AGENTS.md、PROJECT_HANDOVER.md、README.md 和兩份 III.2 報告，重建單檔並跑 npm test。保留三章、重力翻橋、全部解法和第三章舊存檔。先檢查 iPhone 直橫切換、觸控、地圖與效能，列出能實測及仍需真人協助的部分。以可重現的問題決定修改，完成後回報改動、測試和剩餘風險。不要把玩家存檔或私有部署資料提交到公開儲存庫。

## 五分鐘啟動

```sh
git clone https://github.com/yangkou990716-hub/eidolon.git
cd eidolon
git switch main
git pull --ff-only
python3 tools/standalone.py
git diff --exit-code -- dist/index.html
npm install
npm test
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

在瀏覽器開啟 http://127.0.0.1:8000/ 。只想玩可直接開啟 dist/index.html。使用原始碼 ZIP 時略過 Git 操作。建置只需 Python 3，測試環境是 Node.js 24、@napi-rs/canvas 0.1.100 和 sharp 0.35.6。FFmpeg 只用於輸出影片。新開發可由 main 建立工作分支。修改 src 後要重建 dist，並將兩者一起提交。

## 可回復版本

| GitHub 提交 | 用途 |
|---|---|
| [fdc8cfe](https://github.com/yangkou990716-hub/eidolon/commit/fdc8cfe43581d7d49c19a80a84339067b28d26b4) | III.1 可重建基線，供重新檢查原有幾何和比較圖。 |
| [78c58c9](https://github.com/yangkou990716-hub/eidolon/commit/78c58c9cf8b53492a1b805b4315bf99e51b2a1f5) | III.2 星圖、引導、觀察、預演及導航整合。 |
| [af563f5](https://github.com/yangkou990716-hub/eidolon/commit/af563f55449d736f4777a20917f10e1e2de9bede) | 手機字幕、帶著提示走、可攜存檔、完整驗證程式與可玩單檔。 |

III.1 由原始單檔內嵌的 21 個模組及資產還原，重建檔案與原版逐位元組一致。未取得上一版完整開發壓縮檔，打包器與測試程式為重新建立。獨立備份包含原單檔、原報告和還原後的可編輯基線。勿用目前的測試取代過往的歷史量測。

| 發行檔 | SHA-256 |
|---|---|
| III.1 | `92851b4eb2a178f888151e1f57bfe067fe2b92b0ee9395adf08db2c0d8ec456a` |
| III.2 | `3688a5bcca81fa3d45631771f496faa23b02f6fa7f2ec167ab65c913067a804a` |

## 從哪裡改

| 檔案 | 責任與注意事項 |
|---|---|
| src/entry.js、page.html、style.css、modules.json | 章節入口、單檔模組載入和觸控版面。依賴要排在使用它的模組之前，保留授權聲明。 |
| src/game.js、voyage.js、atlas.js、kinetics.js | 既有第一、二章。#I 和 #II 為分章入口。 |
| src/instrument.js | 第三章機關狀態、合法操作、姿態、連通圖和求解器。先調規則再改畫面。 |
| src/navigation.js | 開場、階段目標、四級提示、缺口、路線與預演。可能接合的插槽只能用於解釋，步行要查當時的 bridges。 |
| src/passage.js、migration.js | 重力座標、行走、動畫、檢查點、復原與舊紀錄轉換。保持預演、動畫終態和實際可通行邊一致。 |
| src/chart.js、overlay.js、interface.js | 立體地圖投影、場景標記、按鈕命中範圍、輸入、匯入匯出及暫停。修改標記要同時驗證可點範圍。 |
| src/cosmos.js、world.js、cpu.js、echo.js | 地標、場景、材質、WebGL 2、WASM 與聲音。貼圖及繪圖資源部分內嵌於模組。 |

存檔按來源分隔。第三章延用 `eidolon.infinite.3`，輔助偏好另存在 `eidolon.wayfinding.preferences`。換站前保留舊頁的紀錄，經「暫停 → 攜帶旅程」轉移。匯入前先備份目的地進度。新版可匯出 JSON 和貼上文字，保留區域檢查點與最多 72 筆已存復原紀錄。第一、二章保留各自舊存檔方式。發布靜態網站使用 dist 內容，GitHub 與遊玩站分開更新。

## 驗收標準與重跑

- `npm test` 已通過。第一章 9 次操作、第二章 15 關 115 次、第三章最短主線 39 次、雙支線路徑 53 次、逐步提示 40 次。詳見 results。測試於記憶體建立進度，無需玩家檔案。
- `node tests/graph.mjs --navigation` 檢驗 17,289 個主圖狀態、42,951 條轉移、41,036 條站位路線及 43,111 個預演結果。浮鐘另算。圖譜全可解不代表真實玩家找得到路。
- `node tests/flight.mjs` 覆蓋長按、取消、手動接管、重力、鏡頭、地圖及通關。`node tests/transfer.mjs` 覆蓋 III.1 格式與錯誤輸入。這些程式使用 DOM 模擬層，實體觸控仍要另外驗證。
- `npm run bench` 量測軟體繪圖與地圖開合。`npm run gallery` 需要含基線提交的 Git 歷史，或使用 `npm run gallery -- /path/to/III.1/source` 指向已解壓的基線 source 目錄。輸出在 ../qa。不要把歷史測試入口留在遊戲模組內。
- `npm run film` 使用 4 個程序、FFmpeg 與系統中文字型，依同一條輸入時間線建立無聲影片。預設在 ../qa/frames，建議留至少 1 GB 空間。重播約 65 秒，離線計算時間視機器而定。
- 手測從白石長橋開始。在地圖定位鉸橋，關閉地圖後手動走到橋心，長按預演再取消，確定橋未轉。翻橋後沿牆走，掛上牽引，回橋再翻，穿過倒庭前往月舟。中途切換橫直式與輔助模式，重讀進度，再復原一次。

## 下一輪先處理

1. **實機效能與觸控。** 在 iPhone Safari 記錄 WebGL 2 或 WASM、畫質、緩衝大小、P50 與 P95。量地圖開啟到首幀、兩指縮放後放開、瀏海安全區、橫直切換、實際檔案選擇及下載。軟體繪圖未達穩定 30 FPS。先找可重現瓶頸，再動細節層級及陰影。
2. **真人盲測。** 找第一次玩的玩家從庭院走到月舟，不預先解說。記錄在掛鉤後能否自己想到回橋，有沒有把連動線當作通路。保留原本的解題深度。
3. **長時間與替代路徑。** 追蹤瀏覽器 DOM、事件監聽器與 GPU 記憶體。抽查複雜遮擋、遠端目標與非最短玩法中的提示。若能取回原始開發壓縮檔，再補跑舊工具進行交叉比較。
