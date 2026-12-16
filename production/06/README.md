# 東京綜合病院

[第六章](https://samwang0723.github.io/shibuya-nightseal/?chapter=6&v=43)　[分鏡與美術來源](https://samwang0723.github.io/shibuya-nightseal/hospital/credits.html?v=43)

## v43　屋頂與逃生梯

上下機的腳步依兩層踏板與艙門門檻定位。小田跑向逃生門時按實際距離調整步幅，全身和近景共用 Rainbound 立體頭部。樓梯每段十階、轉角九步。玩家停下時，鏡頭留在原地，小田收完當前這一步。研究室手機版優先載入小田的臉，保留六張高解析材質的上限。

分鏡以 `HD=1 python3 tools/hospital/shots.py` 在 3840 × 2160 的遊戲畫布拍攝。可指定 `5 exit,1.67 board,3.52` 或 `6 exit,1.55 descend,3.72,4 hLock,1`。

第五章結尾的小田使用機艙座標，男主登機時他已在遠側座位。第六章開場接續同一排座位。兩次手部特寫使用小田的手部骨架，第一次把黑印藏進袖下，第二次讓黑印隨光退去。

## 小田的雙手

第三章表參道、第四章六本木與第六章逃生梯共用[雙手模型](../../docs/oda-pair.bin)。[手勢原畫](../concepts/oda-hands.png) 為 1672 × 941 的構圖參考。遊戲使用立體網格，膚色取自第二章 cast.webp（4096 × 2732），袖口取自 officer.webp（4096 × 4096）。[建模程式](../../tools/oda-pair.py) 依原畫的掌緣、關節與指尖塑形，再將掌紋與指節對應到既有貼圖，烘焙指縫陰影。模型有 7,589 個頂點、15,200 個三角面，雙手合併送繪。

左右手腕共用胸前的動作座標，兩臂分別以反向運動學連到袖口。接電話、推門、坐地與登機時沿用角色原本的手部動作。[側面](../../docs/film/C6-oda-portrait-2.jpg)與[手部近拍](../../docs/film/C6-oda-hands-2.jpg)由逃生梯的同一幀切換檢視鏡頭，隱藏第一人稱前景與感染者。遊戲視角見[樓梯戰鬥](../../docs/film/C6-stairs-2-0.jpg)。

## 戰鬥與街道鏡頭

v37 進入逃生梯遭遇戰時，手機和照明光束一同收起。鎮魂符、天雷、業火沿用第一章待命手勢。言靈與金剛掌在答題期間將結印的兩手分置兩側，施法時移到中央。

v41 灑下疫苗後，灰西裝女子、紅領帶男子、女學生分別在第 1.65、3.02、3.89 秒清醒。紅眼退去後，光點掠過時切換成市民模型，再逐漸挺直身體。每個位置只繪製一個實體角色。

## 原始素材

- 停機坪沿用 [atlas.js](../../tools/hospital/atlas.js) 繪製的 4096 × 4096 圖集。屋頂門片、逃生梯與研究室的貼圖對位見 [sets.js](../../docs/hospital/sets.js)，手部黑印見 [sleeve.js](../../docs/hospital/sleeve.js)。
- v36 依指定採用[四張重畫原圖](../concepts/06)，等尺寸複製至 [docs/art/hospital](../../docs/art/hospital)。三張場景各 1672 × 941，手背墨紋 1254 × 1254。此四張為本次例外，未放大，也未列入 4K 母版檢查。手機與軟體渲染將場景長邊縮至 1536 像素。
- 疫苗箱 Emergency Medical Supply Case 和殭屍王 The Forsaken Patient 都以[建模設定圖](../concepts/06)交由 Meshy 7.5 製作。上傳的兩張圖各為 1672 × 941，僅用來指定造型。模型使用 Ultra 4K 與 4K 材質選項。兩份重建網格的 GLB 都有 4096 × 4096 底色圖與法線圖，金屬度及粗糙度合圖為 2048 × 2048。遊戲以原始底色圖匯出 WebP，光照法線取自變形後的幾何面。行動裝置使用 2048 的版本，基本載入為 1024。
- 疫苗箱由 1,814,802 面減為 30,000 面。遊戲中的箱寬為 60 公分，依照模型等比例換算約高 27 公分、深 45 公分。箱底接觸 84 公分高的桌面，拿起時沿用同一模型。舊的 [Seven.blend](Seven.blend) 留作初版製作紀錄。
- 殭屍王由 1,968,982 面減為 30,000 面。Mixamo 骨架共 52 個關節，綁定高度由 1.9 公尺等比例放大 1.57 倍，含頭冠約 2.98 公尺。Meshy 動作為 Walking、Running、Zombie_Scream、Attack、Charged_Ground_Slam、dying_backwards。每秒 30 格，從第 0 格開始計算。雙手重擊在第 32 格達到前伸極值，單臂砸地在第 55 格著地。兩段動作交替出現，在 7、14 和 20 秒分別結算，施法可中斷動作。打倒後播放向後倒下的動作。
- 原始 GLB 由創作者保管。[轉換程式](../../tools/hospital/meshy.py) 檢查 SHA-256 後輸出遊戲檔案。原始模型不會在開場下載。第一章的逃難人群維持原樣。
- 第六章結尾使用三份獨立的 Meshy GLB。紅領帶男子有 10,000 個三角面、28 個關節，女學生有 10,000 個三角面、52 個關節，灰西裝女子有 10,319 個三角面、52 個關節。[轉檔程式](../../tools/hospital/civilians.py) 以原始 GLB 的 SHA-256 對應角色，將各自內嵌的 4096 × 4096 底色圖轉存為等尺寸 WebP，另從同一原圖縮製 2048 × 2048 手機貼圖及 1024 × 1024 基本貼圖。
- 原檔包含 Walking 與 Running。採用一個 Walking 週期的雙臂平均旋轉作為放鬆姿勢。[市民動畫](../../docs/hospital/survivors.js) 保留原始骨架的蒙皮權重，讓雙腳留在原地，分別帶動脊椎、肩肘、頭頸和手腕。下巴依各自台詞的音量輕微移動。
- [台詞](lines.txt) 每句依序為識別名稱、角色、鏡頭秒數、繁中、簡中、日文、英文、中文音標和英文音標。第六章新增四語共 80 段配音。配樂由 [score.py](../../tools/hospital/score.py) 生成，兩端各保留 200 毫秒的循環餘量。

## 輸出與檢查

在專案根目錄執行。拍攝及手機檢查使用 Playwright Chromium，指定瀏覽器時設定 CHROME。D 可指定草稿與測試截圖的輸出目錄。

```sh
sh tools/hospital/renderer.sh  # Zig 0.13
python3 tools/hospital/atlas.py
python3 tools/hospital/meshy.py /path/to/Nightseal-ZombieKing.glb /path/to/Nightseal-VaccineCase.glb
python3 tools/hospital/civilians.py /path/to/commuter.glb /path/to/student.glb /path/to/staff.glb
python3 tools/hospital/dub.py
python3 tools/hospital/score.py
python3 tools/oda-pair.py  # NumPy、SciPy、VTK 9.3
node tools/check-cast.mjs
HD=1 python3 tools/hospital/shots.py 5 depart,1
HD=1 python3 tools/hospital/shots.py 6 $(cat production/06/frames.txt)
python3 tools/score/booklet.py
node --test test.mjs
python3 tools/check-art.py
python3 tools/hospital/qa.py
LANGUAGE=zh-Hant python3 tools/hospital/qa.py
python3 tools/hospital/memory.py
```

實機圖用遊戲引擎的 4K 模式在 3840 × 2160 直接渲染，等待該區貼圖切換後讀取畫面。分鏡頁省略答題與字幕介面。手機測試以 844 × 390 橫向版面快速推進鏡頭時鐘，檢查觸控、鍵盤、答題、受擊、失敗重試和結局。

## 兩波感染者與記憶體

[研究室隊形](../../docs/hospital/ward.js)共用十個角色。每名感染者在該波有固定的模型與步態。擊倒前排時，後面的角色各自前進。第十名倒下後，第二波才從後門進入。樓梯和研究室共用這組模型。

第六章在手機或 WebGL 下使用獨立的 scene.wasm，移除街道專用的緩衝區，初始線性記憶體由 384 MiB 改為 192 MiB。貼圖傳入渲染器後即釋放解碼圖。此容量與程序駐留記憶體不能相加。

在 Linux 上用 Chromium、SwiftShader、iPhone 使用者代理字串、844 × 390 視窗與三倍像素密度量測。實際畫布為 1600 × 736。在切換材質並回收垃圾後，讀取渲染程序的 RSS。以下是 v35 與 v36 在相同 24 個取樣點的比較，包含重跑研究室兩波。測試只繪製指定鏡頭，未播放音效。數字不含獨立 GPU 程序，也無法代表 iPhone Safari 的峰值。

| 取樣位置 | v35（MiB） | v36（MiB） |
| --- | ---: | ---: |
| 逃生梯 | 421.63 | 304.98 |
| 研究室兩波 | 415.91–421.91 | 295.03–298.48 |
| 殭屍王 | 416.98 | 295.91 |
| 結局後回標題 | 402.67 | 268.96 |
| 取樣最高值 | 434.17 | 306.12 |

目前的 [memory.py](../../tools/hospital/memory.py) 另含兩個第二波入場鏡頭，並檢查可見人數與線性記憶體剩餘空間。

v41 在相同的行動版模擬設定下檢查 32 個取樣點。WebAssembly 靜態資料為 109.54 MiB，場景為 61.02 MiB，於 192 MiB 的空間內餘約 21.44 MiB。渲染程序取樣最高值為 364.68 MiB。街口復原四次取樣中，感染者依序為 3、2、1、0 名，市民為 0、1、2、3 名。重返標題後兩者皆為零。這次換角與材質、測試範圍均有變動，數據只供該版本參考。
