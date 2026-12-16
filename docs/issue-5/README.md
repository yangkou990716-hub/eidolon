# 雙弦橋 · 第三章支線

對應 [Issue #5](https://github.com/yangkou990716-hub/eidolon/issues/5)。[PR #7](https://github.com/yangkou990716-hub/eidolon/pull/7) 已將這段跨區回路併入[正式遊戲](https://yangkou990716-hub.github.io/eidolon/?v=1df1c82)。想直接體驗可按[支線入口](https://yangkou990716-hub.github.io/eidolon/?v=1df1c82#duet)。實機與新手複驗仍由 [#4](https://github.com/yangkou990716-hub/eidolon/issues/4) 追蹤。

[開啟獨立試玩頁](https://yangkou990716-hub.github.io/eidolon/duet/index.html#duet) 後按「進入雙弦橋」。從 main 下載 `dist/index.html` 離線玩時，先按「試玩雙弦橋」。起點是主線完成 31 次機關操作後可抵達的離合臺。試玩存檔與一般旅程分開，獨立試玩頁另存偏好設定。想重試另一條路，請在試玩模式選「暫停 → 重新開始」。

> 雙輪合，倒庭鳴。雙輪分，左壁應。

先不看解法，試著找回初始鉸橋。長按機關可預演，地圖只能定位。開橋後，觀察兩端的青銅雙環，試著說出哪兩個地方連起來、剛才哪一次操作改變了它們，再親自走一遍。

<details>
<summary>兩種解法與驗收路線</summary>

兩條路都從離合臺經迴流臺、星弧、下弦門、倒庭回到初始鉸橋。保持牽引栓掛鉤，先不要扣日銷。

| 解法 | 在離合臺 | 在初始鉸橋 | 回到下弦門 |
| --- | --- | --- | --- |
| 左壁 | 保持輪軸分離 | 轉回（Q），撥左弦（F） | 翻轉（E）後經倒庭返回 |
| 倒庭 | 咬合輪軸（Q） | 保持倒面，撥倒弦（F） | 經倒庭返回 |

開橋後，從下弦門沿青色雙線步行到離合臺。原路經星弧、迴流臺，長約 69.8 公尺。新橋約 33.9 公尺。它只在舊路接通後出現，跳過支線也可完成主線。橋的狀態隨進度保存，復原及重置區域會回到該快照的狀態。

![預演只增加下弦門與離合臺間的一條路](preview.jpg)

![從左壁撥弦後的開橋鏡頭](turn-0.jpg)

<img src="phone-1.jpg" alt="倒庭解法的直向模擬畫面" width="290">

![沿新橋手動行走](crossing.jpg)

</details>

## 開發交接

- `src/instrument.js` 記錄機關狀態、撥弦條件及新通路。舊檔、復原堆疊與區域快照缺少 `duet` 時，`src/migration.js` 一律補成 0。
- `src/cosmos.js` 與 `src/passage.js` 控制橋面伸展、雙環、鏡頭和鐘聲。動畫結束後才加入可走路線。減少動態效果時不拉遠鏡頭。
- `src/navigation.js` 與 `src/interface.js` 負責預演、地圖、手記與獨立試玩。正式入口不載入試玩進度。
- 第三章圖搜尋保留原本 10,033 個未解鎖狀態。加入支線後共 17,289 個可達狀態、42,951 條轉移。每個狀態都有通關路徑，主線最少 39 次操作。水壺支線另測。已核對 43,111 次預演與 41,036 條尋路結果。
- 兩解都測到日心，包含錯面拒絕、預演不改檔、開橋過程角色與重力、讀檔、復原及區域重置。跨橋全程送出 W、D 鍵盤輸入，區域之間的其餘移動由測試程式導引。另檢查 59 組橋面與機關位置，完成 3,560 次網格射線取樣。
- 單檔測試從 3.2.1 存檔接續，模擬 390 × 844 與 844 × 390 的地圖手勢並重載。以上圖片由本機 WASM 繪圖產生。尚待真人確認翻轉後能看懂遠端變化，以及 iPhone 16e Safari 的效能和觸控複驗。

```sh
npm run build
npm test
DUET_GALLERY=/tmp/duet node tests/duet.mjs
node tools/duet-preview.mjs /tmp/duet-preview.html
```

最後一個指令產生隔離存檔的 Pages 試玩檔，僅用於 `duet/index.html`。請保留正式首頁和 #4 的 `trial/index.html`。
