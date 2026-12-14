# 第一章角色與燈牌

## Blender 4.3.2

- [男主雙手](mudra.blend) 包含六種手型和手機握姿。從已確認的手繪輪廓取樣，再以 Blender BMesh 細分指節，調整指甲邊緣、手背肌腱、掌厚及袖口。投影輪廓與 UV 維持原畫座標，握符和握手機分別建立拇指深度。第 25 版另以 Bound Ritual 呈現天雷，原有手勢仍供待機與其他動作使用。業火使用[獨立掌形](../../docs/tiger.js)，指甲、紅線與掌紋見[新材質](../../tools/fire-palm.h)，袖口沿用第一章。兩個合印各自沿用 [雙五雷指](../concepts/double-thunder.png) 和 [尾火虎](../concepts/tiger.png) 的手繪研究。
- [街頭三人](shibuya.blend) 包含三具帶 UV 的分段身體，頭部各有獨立咬合變形。肩、肘、膝、頸的階層和步態在遊戲組裝，手腕接 [MPFB 烘焙的掌指網格](../02/crimson-hand.blend)。可動作的部分可參考 [姿勢程式](../../docs/actors.js)。
- [掌紋與衣袖](../../docs/art/4k/claw.webp) 由 [材質產生器](../../tools/weave.cpp) 逐像素計算，原生 4096 × 4096。左側為皮膚、指節和指尖，右側兩條布料沿手臂圓周展開。手機版由母版縮小。
- [商店與地下街燈牌](../../docs/art/chapter01/wayfinding.webp) 為 4096 × 2732 字型輪廓排版。站牌使用 Noto Sans CJK JP 和 Liberation Sans 字形，商店依語系補用繁簡字形。遊戲操作介面維持芫荽。WebGL 在載入時將整份圖集上傳一次。軟體繪圖保留縮小的多層貼圖。店名、樓梯、避難所、站名和餐飲招牌各取圖集的一區。光暈在燈箱後方。
- 車門旁的隔板以車廂局部座標製作，弧面、包邊、握把與座椅端面分離。握把下端埋入隔板，上端接到吊環橫桿。參考 [東京地下鐵 08 系車內照片](https://hobbyhunter.main.jp/interior/east/t_metro/metro011.html)，保留遊戲的綠色座椅與金屬車門。
- 第一章人物正面、男主袖口與手背等沿用既有圖集。詳細原畫尺寸見 [專案說明](../../README.md)。4K 引擎畫面、4K 圖集和單張原畫的解析度分別記錄。

## 重製

從專案根目錄以獨立 Blender 批次行程重製。手型程式需要 NumPy、SciPy、ImageMagick 及 Blender。燈牌需要 Node、Inkscape、ImageMagick、Noto Sans CJK 和 Liberation Sans。

```sh
python3 tools/hand-model.py
blender -b --factory-startup --python-exit-code 1 --python tools/shibuya.py
node tools/wayfinding.mjs
c++ -std=c++17 -O3 tools/weave.cpp -o /tmp/weave
/tmp/weave claw > /tmp/palm.ppm
magick /tmp/palm.ppm -quality 93 docs/art/4k/claw.webp
magick /tmp/palm.ppm -resize '768x768!' -quality 92 docs/art/claw.webp
```

## 第十五版的序章與角色

[鏡頭與 GLB](../../docs/hero/index.html)　[角色新舊對照](../../docs/cast/index.html)

男主從身後全身跟拍切到追蹤頭部的近景。第 3.39 秒切鏡，第 6.8 秒回到原本的逃難段落。原有的跳過按鈕仍可用。桌面遊玩時移動滑鼠即可轉頭，觸控仍以滑動調整。題目與選單會暫停轉向。已移除準心。

- [角色轉換](../../tools/shinobi.py)沿用提供的 24 關節骨架、行走、奔跑和兩段防禦。保留原始法線圖，在模型座標重做膚色與衣料。下載檔保留四個動作，遊戲載入拆出的緊湊骨架和材質。
- [第一人稱近景](../../docs/actors.js)使用原本的獨立手勢。全身角色只在序章鏡頭登場。[正面研究稿](../concepts/hero-front.png)供對照五官，正式材質在原始 4096 方圖的 UV 上依模型座標繪製。
- [三名感染者](../../tools/infected.py)各自沿用提供的 GLB 皮膚權重與步態。近身攻擊的前伸、下顎和反應動作由[遊戲](../../docs/infected.js)在原骨架上計算。

### 第 17 版的近景

- [臉部原畫](../concepts/hero-scan.png)和[右掌出手原畫](../concepts/release.png)均為本次生成的 1254 × 1254 參考。臉部按眼線、鼻翼、嘴角和下巴對齊綁定空間，取樣寫入原本 4096 × 4096 的角色材質。出手圖僅作輪廓與比例參考，右手沿用第一章原畫和指節骨架，袖管在手肘往鏡頭方向加寬。
- [業火原稿](../concepts/fire-approved.webp)是指定沿用的 1254 × 1254 影像。以原尺寸取中央 852 欄至既有角色圖集。手背翻轉後顯示帶有獨立手指關節的雙掌，合印與推出階段保留拇指、指尖的接觸點。以上原畫未放大，均非獨立 4K 來源。
- 執行 `python tools/shinobi.py /path/to/uploads /tmp/shinobi` 重建男主。執行 `python tools/cast.py /path/to/uploads --mesh-only` 匯出角色與小田的跑步、走路動作。用 `python tools/cast.py /path/to/uploads --textures-only --portraits-only` 重繪共用圖集。

### 第 25 版的天雷

以提供的 Meshy AI Bound Ritual 為準，對照[雙五雷指](../concepts/double-thunder.png)。原檔只有一個網格，兩手間有兩處連接。分離後補面、修整接觸點、檢查封閉性與自相交。左手 23,814 個三角面，右手 24,584 個。手指保留原檔的屈曲形狀，兩手分別進場、合印、推出和收回。見[動作](../../docs/thunder.js)、[關閉電光的合印](../../docs/hero/thunder.jpg)和[放電](../../docs/hero/thunder-release.jpg)。

原檔 SHA-256 為 `822a87ac6ba1143f08408be15de5b6bbc43102aacc645014b2bc482b85370971`。正式色彩貼圖取自原檔內嵌的 4096 × 4096 JPEG，逐位元組複製。遊戲沿用 UV，將環境遮蔽與主光烘焙到頂點。法線與金屬粗糙度貼圖留在 Blender。以下命令在專案根目錄執行，將 SOURCE 設為本機原檔路徑。

```sh
out=$(mktemp -d)
blender -b --factory-startup --disable-autoexec "$SOURCE" --python-exit-code 1 -P tools/split-thunder.py -- "$out"
blender -b --factory-startup --disable-autoexec "$out/hands.blend" --python-exit-code 1 -P tools/pack-thunder.py -- docs/thunder.bin
cp "$out/thunder.jpg" docs/art/chapter01/thunder.jpg
magick "$out/thunder.jpg" -resize 2048x2048 -quality 90 docs/art/mobile/thunder.webp
magick "$out/thunder.jpg" -resize 1024x1024 -quality 90 docs/art/thunder.webp
```
