# 楔岩索廊固定鏡頭

沿用 c/perf-baseline（5efed53）的 tests/style.mjs、無聲歸途畫幅與 docs/style 計數方式。在新旅程接通迴流臺，完成雙閂換光後站在楔岩地門，朝雙斜石顎。固定 1366×768，偏航 −0.64、俯角 0.39、距離 24。以旅人為中心將距離乘 1.8、1、0.48。WebGL 2 全幀含陰影，排除介面。

| 區域 | 鏡頭 | 三角形／幀 | draw call／幀 | 貼圖估算（B） |
|---|---|---:|---:|---:|
| 楔岩索廊 | [遠景](楔岩索廊-遠景.jpg) | 467,380 | 211 | 83,973,460 |
| 楔岩索廊 | [中景](楔岩索廊-中景.jpg) | 439,564 | 193 | 83,973,460 |
| 楔岩索廊 | [近景](楔岩索廊-近景.jpg) | 437,432 | 182 | 83,973,460 |

在專案根目錄重拍，輸出至 ../qa/style。這組提交量由 Chromium 軟體繪圖量得，iPhone 幀間隔待實測。

```sh
npm install --no-save --no-package-lock playwright-core@1.56.1
CHROMIUM="$(command -v chromium)" node tests/wedge-style.mjs
```
