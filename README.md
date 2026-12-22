## 私人站 V12 原始碼備份

- **Base commit：** `072eb331c4aa211bac351025d80684706db34576`（當初建立私人版時使用的 GitHub commit，非推定）。
- **內容：** 已發布的私人站 V12（楔岩索廊）原始碼與同版 `dist/index.html`。這是備份分支，不含後續開發，也不部署。
- **建置：** 安裝 Node.js/npm 及 Python 3；在儲存庫根目錄執行：

  ```sh
  npm install --no-package-lock
  npm run build
  npm test
  ```

- **驗證：** Node.js `v24.24.0`、Python `3.12.16` 下，`npm run build` 與 `npm test` 均以 exit 0 結束。建置產出 68 模組，`dist/index.html` 的 SHA-256 為 `bde1973588acfdf973eef14ab08d6544a2d4e1834b987d715370b96fb5bd9033`，與私人站 V12 留存單檔逐位元一致。另跑 `npm run test:offline`，三章皆通過。
- **缺檔：** 對照 V12 來源封存包，建置與預設測試所需檔案無缺。原包未附 `package-lock.json`，未另生成。選跑的 `tests/phone-browser.cjs` 需另外安裝 Playwright 與 Chromium（原預設的 `qa/browser/node_modules/@sparticuz/chromium/` 不在封存包）；部分見證回放測試另需遊戲匯出的存檔。私人站專用的 `.openai/hosting.json` 不納入 GitHub 備份，與建置無關。

# EIDOLON III.2 · 尋路之藝

一座會翻面的天文臺。走到鉸橋上，轉動它，再試試沿著剛才的牆走回去。

## 專案規則 · 僅使用 GitHub 與 GitHub Pages

本規則適用於整個儲存庫及所有後續版本。以 GitHub 儲存庫為唯一開發與維護來源，網站只部署到 GitHub Pages，線上驗收以 GitHub Pages 為準。保留本機建置、測試與離線遊玩流程。

除非專案擁有者另有明確指示，請勿同步、部署或測試 ChatGPT Sites（GPT Site）。其登入與運作狀態不影響交付或驗收。

詳見 [AGENTS.md](AGENTS.md)。

## 掛鉤與回橋

[正式遊戲](https://yangkou990716-hub.github.io/eidolon/?v=5c953d893686) · [獨立試玩](https://yangkou990716-hub.github.io/eidolon/return-e91e4d11339e/) · [前後畫面、操作與測試](docs/return/)

掛鉤時，沿著銅鏈看菱形壓板的位置。新手引導中按住 A 或把搖桿向左推，經過側廊圓臺會沿金線轉回橋面。放開就停。站上初始鉸橋後，用 F 或「切換導軌」決定配重落點。第一、二章的提示和故事也已改為繁體中文。

## 第三章 · 配重、倒影與模型

請從這個版本的 [離線遊戲](dist/index.html) 下載單檔，開啟後從第三章的新旅程開始。既有存檔能沿原規則續玩。若要保留進度，先從暫停選單匯出存檔，或用另一個瀏覽器設定檔試玩。

掛鉤後，先看配重對著哪條槽。到月舟可左右拖動上方星盤，移出刻度取消。取水和花園各有一條能省去折返的新路。留意水中完整的橋影，以及雙穹室模型和東窗的方向。

蓄壓後，可以在分水盤或北渠試「三環斜橋」。歸途從東壁選「錄製殘影」或按 X，試著讓過去的自己幫忙接橋。這兩條路都可略過。

[玩法、同機位前後對照與測試紀錄](docs/workshop/)

## 第三章 · 對岸的燈

昨夜對岸的燈沒亮。去看看守燈人是否平安。點任務可預覽下一站的地標，打開地圖可看目前走得通的路。歸途接通後，點「合軸」或按 L 查看六項條件。

[場景前後對照、操作步驟與測試紀錄](docs/lantern/)

## 第三章 · 新手操作複驗

[前次操作試玩](https://yangkou990716-hub.github.io/eidolon/wheels/?v=dde010ca7fcc) · [操作步驟與畫面對照](docs/novice/) · [前版試玩](https://yangkou990716-hub.github.io/eidolon/wheels-906c77041134/)

推著搖桿時可用另一指翻橋。側廊走過頭也能沿圓臺轉彎。月舟上方會指出能走到的下一站，仍要自己轉動機關。執行 `node tests/novice.mjs` 可重播三種誤操作與復原流程。

## 第三章 · 月舟、雙弦橋與花園

[正式遊戲](https://yangkou990716-hub.github.io/eidolon/?v=5c953d893686) · [月舟練習](https://yangkou990716-hub.github.io/eidolon/wheels/?mode=device&scene=moon) · [花園對景](https://yangkou990716-hub.github.io/eidolon/wheels/?mode=device&scene=garden) · [新手試玩](https://yangkou990716-hub.github.io/eidolon/wheels/) · [畫面與測試紀錄](docs/wheels/)

登上月舟後，比較左邊的月舟和右邊的水斗刻度。空心點代表原位，實心點代表現在的位置。在花園分水盤選「對景接橋」，拖曳對準另一岸再放開。雙弦橋接通後，完整走到對岸就能收集「雙弦合鳴」。

正式版延用原存檔。練習與新手試玩只在記憶體記錄，重新整理前可從「暫停 → 本次紀錄」下載結果。保留 [#18 舊試玩版](https://yangkou990716-hub.github.io/eidolon/crossings/?v=f5833d72) 與[原始畫面對照](docs/crossings/)。修改原始碼後執行 `npm run build` 及 `npm test`。

## 第三章新手任務

[開始第三章](https://yangkou990716-hub.github.io/eidolon/?v=5c953d893686) · [畫面與驗收步驟](docs/issue-8/)

點「進入第三章」。推左下搖桿或按 W，沿著金線走到大圓環下。左上角的箭頭會隨鏡頭轉動。點任務就能看進度、略過教學或開啟羅盤提示。在側廊停下時，鏡頭會維持原本的方向。若一直面朝前方，按 D 或把搖桿推向右邊就能前往牽引栓。

長按機關可以預演，關閉預演後輕點才會執行。青色實線表示新接通的路，紅色虛線表示斷開的路，金色點線表示機關連動。想確認剛剛發生什麼，點「查看變化」，或在旅人手記打開「操作紀錄」。

## 雙弦橋

[開始遊戲](https://yangkou990716-hub.github.io/eidolon/?v=5c953d893686) · [直接進入雙弦橋](https://yangkou990716-hub.github.io/eidolon/?v=5c953d893686#duet) · [操作、畫面與測試紀錄](docs/issue-5/)

第三章接通歸途迴廊後，可以回到初始鉸橋找出隱藏捷徑。想直接體驗支線，在標題畫面選「試玩雙弦橋」，再選「進入雙弦橋」。試玩進度獨立保存。

## 開始遊戲

下載 [離線遊戲](https://github.com/yangkou990716-hub/eidolon/raw/refs/heads/main/dist/index.html)，用支援 JavaScript 的瀏覽器開啟。也可以下載儲存庫 ZIP，解壓後開啟 `dist/index.html`。網頁包含三章、字型、繪圖引擎與音效程式，遊玩時不需安裝套件。第三章為本次更新的重點。

| 操作 | 手機 | 鍵盤與滑鼠 |
|---|---|---|
| 行走 | 左下搖桿 | WASD、方向鍵 |
| 看向四周 | 拖曳、雙指縮放 | 拖曳、滾輪、R 歸中 |
| 操作機關 | 輕點動作，長按預演 | Q、E、F、V，滑鼠停留預演 |
| 觀察與俯瞰 | 按住觀察，暫停選單可俯瞰 | 按住 Tab，空白鍵俯瞰 |
| 尋路 | 地圖、問號、點所在地 | M 地圖、H 羅盤、點所在地開手記 |
| 任務與圖鑑 | 點任務或「圖鑑」 | T 任務、J 圖鑑 |
| 回看操作結果 | 查看變化、手記裡的操作紀錄 | B 回看變化 |
| 復原與設定 | 暫停選單 | Z 復原、Esc 暫停 |

第三章的地圖可看附近、區域、世界與機關。金色是通路，青色標記機關。第三章的三種輔助模式都由玩家手動行走。點地名可查看位置與連通狀態，點地面可查看平台資訊。操作機關時，角色會在所在平台對準機關中心。

俯瞰時，青色圓圈標出你所在的平台，金線通往相鄰出口，帶橫槓的紅色短虛線代表斷口。左上角顯示重力朝向、世界座標高度和出口數。地圖上可直接從地名拖曳來旋轉，兩指平移與縮放。點羅盤或按 R 回正，點準星定位自己。詳見[實際畫面與重現步驟](docs/issue-1/)。

換瀏覽器、網址或離線檔前，先在舊版「暫停 → 攜帶旅程」複製第三章紀錄。新版也可下載 JSON。在新頁貼上或選檔，確認後按「讀入並取代進度」。請先備份目的地的紀錄。

## 建置及驗證

```sh
python3 tools/standalone.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

瀏覽器開啟 http://127.0.0.1:8000/ 。靜態部署時只需發佈 `dist/`。用 Python 3.10 以上即可建置。測試採 Node.js 24，圖片需要支援繁體中文的系統字型。

```sh
npm install
npm test
npm run bench
```

執行 `node tests/corner.mjs` 重播側廊停步、轉向和掛鉤回程。執行 `node tests/gallery.mjs --walk-only` 單獨驗證第 16 個行走場景。兩項都包含在 `npm test`。完整 Git 歷史可用 `npm run gallery` 產生 20 組對照和 35 張現版截圖。若使用淺層複本，傳入含有 `src/` 的 III.1 基準目錄，例如 `npm run gallery -- ../baseline`。

[接手指南](PROJECT_HANDOVER.md) · [開發與易用性報告](EIDOLON-III.2-report.md) · [效能與限制](EIDOLON-III.2-performance.md) · [III.1 基線](https://github.com/yangkou990716-hub/eidolon/tree/fdc8cfe43581d7d49c19a80a84339067b28d26b4)

遊戲隨附的 Three.js 與字型授權聲明保存在 `src/page.html` 和發行檔中。
