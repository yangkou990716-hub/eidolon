# EIDOLON 私人站 V5–V12 變更索引

本分支存放 **V12 的原始碼快照**，不是把 V5–V12 做成八個 Git 提交，也沒有混入後續霧庫或慣性區。各版範圍以 V4–V12 的實際離線 HTML 內嵌模組逐版對照；非內嵌的測試、工具則依 V12 原始碼及發布紀錄標註。下列檔案路徑均指本分支，可由函式名搜尋。

| 版本（離線 HTML SHA-256 前綴） | 變更與定位 |
| --- | --- |
| **V5** `73db903be1ef` | **雙穹之屋穿模**：`src/living.js` 的 `living()` 延伸下側窗洞，將兩條轉動導軌移到外側；`src/cosmos.js` 的 `build()` 將雙配重移出倒置步行面（`outboard-window-counterweights`）。不是隱藏模型或換鏡。 |
| **V6** `5ce30d04ddf8` | **懸河花園／初日之階穿模**：`src/living.js` 的 `living()` 退開東側玻璃窗框並為轉橋後的外緣開出淨空；`src/cosmos.js` 的 `tile()` 為初日入口 `c` 切除外伸平台唇邊，保留原階梯踏面。 |
| **V7** `9a14e5baf637` | 第二章：移開步行範圍內的書櫃、轉輪艙、立柱／門框、植栽與拾取星環造型（`src/city.js` 的 `platform()`、`sunstairs()`）。 |
| **V8** `49f95f5610d0` | 第一章：修正起點燈飾與三處門飾穿模（`src/works.js` 的 `entrance()`、`gate()`）；未改步行邏輯。 |
| **V9** `e7c05c352844` | **「觀察眼前」**：`src/game.js` 的 `showMenu()` 加入口並保留「看下一步」，`fieldRelationI()` 檢查真門檻及踏面；`src/voyage.js` 的 `fieldSight()`、`fieldRelation()` 判斷遮擋、高差、缺口及可辨認支路；圖文在 `src/legacyText.js` 的 `watchI`、`watchII`，手機版面在 `src/style.css`；回歸在 `tests/legacy-observation.mjs`。 |
| **V10** `2e98c90564a8` | **牆上日門附近鏡頭**：`src/game.js` 的 `camera()` 呼叫 `fitGuideEye`（由 `src/guideCamera.js` 的 `keepGuideView()` 建立）；探測固定柱與移動配重，在接觸前預縮並平滑退回，只縮短相機射線，不旋轉玩家視角、不隱藏物件。`reset()` 重置鏡頭暫態，模組加入 `src/modules.json`。 |
| **V11** `7edf9edfa104` | **暫停選單 Tab 焦點**：第三章 `src/interface.js` 的 `menu()` 記錄開啟按鈕並讓背景不可聚焦，`tabInMenu()` 將 Tab／Shift+Tab 留在選單內，`close()` 還原焦點。另有 `tools/trial.mjs` 的測試注入定位調整，不改成品 HTML。 |
| **V12** `bde1973588ac` | **楔岩索廊**：接上鐘芯回聲井的地面／壁面入口。加入配重與楔口握持、短鉸座、分岔承重、交軸岩葉、光路耦合及可選回索鼓。玩法與支撐、場景、星圖、提示、相容性及測試索引如下。 |

## V12 楔岩索廊：移植定位

- **規則與存檔**：`src/truss-zone-rules.js` 的 `trussPoses()`、`bearingForces()`、`trussRelayCheck()`、`trussEdges()`、`trussOps()`、`trussSaveValid()`；機構分拆在 `truss-relay-physics.js`、`truss-vantage.js`、`truss-crossed-leaves.js`、`truss-optical-coupler.js`。回索鼓取索／真踏行為在 `src/return-drum.js` 的 `canTake()`、`trace()`、`applyCatch()`。`src/instrument.js` 的 `poses()`、`bridges()`、`options()` 串接主狀態；`src/passage.js` 的 `command()`、`advance()`、`walk()`、`trussStep()` 執行動作與腳下支撐，`src/support.js` 的 `profile()`、`ground()`、`locate()`、`localPierApproach()` 處理可走面；`src/expansion-save.js` 的 `expansionSaveValid()` 配合 `src/savegame.js` 的 `parseJourney()` 和 `src/migration.js` 的 `normalize()` 驗證舊／新欄位、檢查點及撤銷記錄。
- **場景**：`src/cosmos.js` 的 `tile()`、`deck()`、`build()` 接區；`src/truss-zone-model.js` 的 `buildTrussZoneModel()` 建站點與活動件；`src/regional-deck-art.js` 的 `regionalPier()`、`regionalSpan()` 建踏面樣式；採石切面／可見承件在 `trussQuarryCut.js`、`trussWitness.js`，機關模型在 `truss-{yoke,relay,vantage,crossed,optical}-model.js` 及 `return-drum-model.js`；`src/light.js`、`src/pilgrim.js`、`src/modules.json` 配合區域渲染、角色及載入。
- **地圖、指引、輸入**：`src/chart.js` 的 `localSockets()`、`surfaceGrade()`、`mapView()` 區分接點及高差；`src/navigation.js` 的 `goal()`、`wedgeClue()`、`hints()`、`directions()`、`src/guide.js` 的 `book` 與 `outcome()`、`src/plates.js` 的手記圖片；`src/overlay.js` 的 `dial()`、`src/interface.js` 的 `refresh()`、`regionHeading()` 處理區域按鈕／預演；`src/touchInput.js` 的 `bindSecondaryButton()`、`bindHeldObservationPin()` 處理多指輸入。長按提示不等於步行連通。
- **測試**：`tests/truss-optical-native.mjs`（低／高實光路）、`tests/truss-old-return-native.mjs`（回舊區）、`tests/truss-return-drum-live.mjs`、`tests/drum-secondary-button.mjs`（取索及第二指）、`tests/cumulative-{first-look-optics,first-look-drum,finish-real,ordinary-save-compat}.mjs`（合體及舊檔）、`tests/r05-rail-approach-cumulative.mjs`（承重庭接近）、`tests/truss-new-guide-captures.mjs`（圖鑑）、`tests/{district-survey,survey-wayfinding,reach-volume}.mjs`（地圖與空間）、`tests/echo-save-schema.mjs`（存檔架構）。動態淨空的測量工具在 `tools/r04-{live-body-probe,mesh-ray,posed-geometry,cylinder-mesh}.mjs`。部分額外回放腳本需自備正常遊戲匯出的見證存檔，不屬於預設 `npm test`。
