# EIDOLON 設計與技術參考

以開發者自己的資料為主。右欄是 EIDOLON 的設計推論和驗收方式，不表示遊戲已實作這些方案。

| 一手資料 | 借用的思路及如何驗收 |
| --- | --- |
| [任天堂：《曠野之息》GDC](https://www.gdcvault.com/play/1024562/Change-and-Constant-Breaking-Conventions-with-The-Legend-of-Zelda-Breath-of-the-Wild) | 用一致的規則產生不同解法；新區先有低風險實驗，後續讓玩家拿兩種機關組合，而非複製同一道題。保留不同策略各自的入場、選擇、後果與可達證據。 |
| [Mobius：《星際拓荒》4D 關卡](https://gdconf.com/article/see-the-4d-level-design-of-outer-wilds-deconstructed-at-gdc-2020/)／[GDC 敘事設計](https://www.gdcvault.com/play/1027008) | 先讓空間狀態或人物處境提出問題；線索來自看見改變，不先彈答案。對照劇透提示開／關、靜音和第一次可觀察的誤解。 |
| [Sucker Punch：《對馬戰鬼》引導風訪談](https://blog.playstation.com/2020/05/29/ghost-of-tsushima-your-questions-answered/)／[場景 VFX](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/) | 把提示做進場景，由玩家主動喚出；亮度、形狀及動態至少保有不靠聲音或單一顏色的等效提示。不要把每條路都變成發亮導航線。 |
| [任天堂：《Metroid Prime Remastered》地圖與提示](https://www.nintendo.com/us/whatsnew/getting-started-with-metroid-prime-remastered/) | 已探索、可達、看得見但隔著斷口分開；點地圖不等於走過去。樓層取實際支撐高度，狹長手機畫面優先顯示附近，往外探索由玩家展開。 |
| [Santa Monica：《戰神》鏡頭語言 GDC](https://gdcvault.com/play/1025986/Creating-a-Deeper-Emotional-Connection) | 演出保持在玩家的空間和動作裡，避免機關開始動時強制搶鏡。正常鏡頭、低動態及靜音都能看出動作和回應。 |
| [Naughty Dog：《最後生還者二部曲》環境光 SIGGRAPH](https://history.siggraph.org/wp-content/uploads/2022/08/2020-Talks-Doghramachi_Lighting-Technology-of-The-Last-of-Us-Part-II.pdf)／[材質 SIGGRAPH](https://advances.realtimerendering.com/s2020/index.html) | 渲染優先讓暗部、材質、接合和受力方向讀懂；比較探針、預計算與即時光源的取捨。每項留同鏡位 A/B、幀時間分布、退階與失效條件。 |
| [Insomniac：《漫威蜘蛛人》分區與畫質技術](https://blog.playstation.com/2018/09/06/insomniac-interview-the-tech-behind-marvels-spider-man/) | 新區採分批建構與可見性預算，按固定路線量載入、記憶體與畫質，保留機關正確性。不要不經驗證移植主機版技巧或宣稱手機達標。 |
| [任天堂：《超級瑪利歐銀河》相機與重力訪談](https://www.nintendo.com/en-gb/Iwata-Asks/Iwata-Asks-Super-Mario-Galaxy/Volume-4-Shigeru-Miyamoto/2-It-s-Fun-Just-Playing-Around/2-It-s-Fun-Just-Playing-Around-220674.html) | 避免玩家未預期的轉鏡；保留翻轉前後共同地標、穩定落腳，驗低動態模式。 |
| [Valve：《傳送門 2》GDC](https://www.youtube.com/watch?v=BYFvwbby2YM) | 用沒有受罰的小空間讓玩家安全試出單規則，接著換情境讓他自行判斷，記錄錯誤操作能否自行理解並復原。 |
| [頑皮狗：《最後生還者二部曲》無障礙規格](https://www.playstation.com/en-us/games/the-last-of-us-part-ii/accessibility/) | 將方向、高差和抵達拆成可選提示；保留形狀、文字和聲音的替代通道，不能只靠顏色或音高。 |
