# 東京綜合病院

[第六章](https://samwang0723.github.io/shibuya-nightseal/?chapter=6&v=33)　[分鏡與美術來源](https://samwang0723.github.io/shibuya-nightseal/hospital/credits.html?v=33)

第五章結尾的小田使用機艙座標，男主登機時他已在遠側座位。第六章開場接續同一排座位。兩次手部特寫使用小田的手部骨架，第一次把黑印藏進袖下，第二次讓黑印隨光退去。

## 原始素材

- 醫院的空間、折返梯、門片、欄杆、櫃台與燈光由 [scenery.js](../../docs/hospital/scenery.js) 建模。[atlas.js](../../tools/hospital/atlas.js) 在 4096 × 4096 畫布繪製各區 UV，輸出母版及 2048、1024 的縮圖。手機使用可交換的材質集合。
- [Seven.blend](Seven.blend) 為現用疫苗箱，從 Blender 的同一模型產生 [4096 × 2304 渲染圖](../../docs/hospital/Seven-4K.png) 及遊戲網格。兩張[建模設定圖](../concepts/06)只供設計與建模使用，沒有放大或取用為正式貼圖。
- 殭屍王現用第三章已綁骨的感染者，身高縮放 1.577 倍，頭冠繫於頭骨，肩部另加黑晶。第一次揮擊後換邊，答對即打斷當次動作。三輪言靈與金剛掌可破除黑印，術式沿用第五章的雙手及筆觸。街口市民採用第一章原始素材。角色、車體及夜景出處見分鏡頁。
- [台詞](lines.txt) 每句依序為識別名稱、角色、鏡頭秒數、繁中、簡中、日文、英文、中文音標和英文音標。第六章新增四語共 80 段配音。配樂由 [score.py](../../tools/hospital/score.py) 生成，兩端各保留 200 毫秒的循環餘量。

## 輸出與檢查

在專案根目錄執行。拍攝及手機檢查使用 Playwright Chromium，指定瀏覽器時設定 CHROME。D 可指定草稿與測試截圖的輸出目錄。

```sh
python3 tools/hospital/atlas.py
blender -b -t 6 -P tools/hospital/case.py
python3 tools/hospital/dub.py
python3 tools/hospital/score.py
HD=1 python3 tools/hospital/shots.py 5 depart,1
HD=1 python3 tools/hospital/shots.py 6 $(cat production/06/frames.txt)
python3 tools/score/booklet.py
node --test test.mjs
python3 tools/check-art.py
python3 tools/hospital/qa.py
```

實機圖用遊戲引擎的 4K 模式在 3840 × 2160 直接渲染，等待該區貼圖切換後讀取畫面。分鏡頁省略答題與字幕介面。手機測試另外以 844 × 390 橫向版面和日文選單，快速推進鏡頭時鐘，操作答題、受擊、失敗重試和結局。
