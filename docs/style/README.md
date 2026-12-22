# 共用美術與效能基準

## 離線單檔：現況

來源為 `main@072eb331c4aa211bac351025d80684706db34576` 的 `dist/index.html`，檔案大小 **6,221,108 B（5.933 MiB）**。Git blob 為 `1e29b4e1d20c60a7d081c64dc69e9fc5d510d9cd`。這是原始 HTML 大小，不是 HTTP 壓縮後的傳輸量或載入時間。

### 最大的三個內嵌資源

單檔共有 32 個 Base64 資料網址。下表依實際佔用 HTML 的 Base64 內容長度排序；不算資料網址前綴、引號或模組包裝。解碼檔案大小不是 GPU 貼圖記憶體。

| 資源 | Base64 佔用（B） | 解碼後（B） | 佔單檔 |
|---|---:|---:|---:|
| 天空 JPEG（`src/world.js` 的 `sky`） | 1,749,724 | 1,312,292 | 28.13% |
| 石材 JPEG（`src/world.js` 的 `stone`） | 1,631,728 | 1,223,795 | 26.23% |
| Temple 字型（`assets/Temple.ttf`） | 888,844 | 666,632 | 14.29% |

在儲存庫根目錄重跑；不啟動遊戲、不需要安裝套件：

```sh
git hash-object dist/index.html
python3 - <<'PY'
import base64, re
from pathlib import Path
html = Path('dist/index.html').read_bytes()
rows = []
for m in re.finditer(rb'data:([^;,]+);base64,([A-Za-z0-9+/=]+)', html):
    payload = m[2]
    rows.append((len(payload), len(base64.b64decode(payload, validate=True)),
                 m[1].decode(), html[max(0, m.start()-32):m.start()]))
print('HTML bytes:', len(html), 'embedded resources:', len(rows))
for row in sorted(rows, reverse=True)[:3]:
    print(*row)
PY
```

## 跨區美術對照

各區以同一站位觀察三種距離。遠景比地標輪廓、道路走向和霧中的明暗分層，中景看旅人與機關的比例和路面引導，近景看石面接縫、金屬邊緣及發光細節。比對時保持鏡位、進度、畫質和尺寸一致。

| 區域 | gallery 鏡位 | 操作數 | 站位 | 寬 × 高（px） |
|---|---|---:|---|---:|
| 懸石倒庭 | 01-court | 0 | 白石長橋 | 390 × 844 |
| 青銅星室 | 10-orbit | 3 | 月舟 | 1366 × 768 |
| 懸河花園 | 11-garden | 15 | 分水盤 | 430 × 932 |
| 雙穹之屋 | 12-house | 24 | 雙穹室 | 844 × 390 |
| 無聲歸途 | 14-home | 31 | 迴流臺 | 1366 × 768 |
| 初日之階 | 15-dawn | 39 | 轉動初日後的初始鉸橋 | 1920 × 1080 |

操作數沿用 [gallery](../../tests/gallery.mjs) 的舊存檔主線 `initial`，與新版新旅程的操作次數分開。原有六個鏡位各只提供一個距離。中景直接使用 `lens.json` 的位置、旋轉、上方、視角與長寬比。以站位沿鏡頭上方加 0.93 公尺為中心，遠景把相機相對向量乘 1.8（青銅星室用 1.35，避免前方銅環擋住月舟），近景乘 0.48。三景維持相同朝向、時間與角色構圖。

### 重拍與重算

在儲存庫根目錄執行。使用 Node.js 24、Chromium 156、Playwright Core 1.56.1。淺層複本若缺少 III.1，先執行 `git fetch --depth=1 origin fdc8cfe43581d7d49c19a80a84339067b28d26b4`。

```sh
npm install --no-save --no-package-lock playwright-core@1.56.1
npm run gallery
CHROMIUM="$(command -v chromium)" node tests/style.mjs
```

[量測工具](../../tests/style.mjs) 讀取 `../qa/pairs/lens.json`，在乾淨的瀏覽器頁面用遊戲的 WebGL 2 繪圖器重拍，僅取 3D 畫布，排除選單、HUD 和觀察模式濾色。輸出為 `../qa/style/區名-景別.jpg`，不覆寫已提交的圖。只重拍一區可在第三行最後加 1 至 6。完整執行會印出各圖的檔名、鏡位、寬、高、三角形數、draw call、貼圖位元組及全體上限。

- 以完整細節、像素比 1、2048² 陰影、固定步進 48 × 1/12 秒拍攝。關閉 Three.js 的逐次 render 自動歸零，每幀前手動清零，合計更新陰影與主畫面兩次 render 的提交量。被不同 pass 繪出的幾何會重計。
- 貼圖按當下仍配置的 WebGL 2D 貼圖加總，包含所有已配置的 mip 層、陰影色彩及深度。RGBA8 和 24 位深度各按每像素 4 B 估算，核對 Three.js 貼圖數。相同貼圖跨鏡頭共用，不把 18 幀相加。此值不含幾何、預設畫布、驅動額外開銷或主記憶體中的解碼影像。
