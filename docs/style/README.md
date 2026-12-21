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

### 待量項目

固定鏡頭 18 張、每張的三角形／draw call／貼圖記憶體、各指標最大值加 10% 的上限、載入到遊戲首幀的時間，以及效能面板操作，都還沒有本輪實測值。未測不填 0；瀏覽器模擬不當作 iPhone Safari 真機數據。
