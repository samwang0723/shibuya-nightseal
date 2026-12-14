# 東京綜合病院

[第六章](https://samwang0723.github.io/shibuya-nightseal/?chapter=6&v=35)　[分鏡與美術來源](https://samwang0723.github.io/shibuya-nightseal/hospital/credits.html?v=35)

第五章結尾的小田使用機艙座標，男主登機時他已在遠側座位。第六章開場接續同一排座位。兩次手部特寫使用小田的手部骨架，第一次把黑印藏進袖下，第二次讓黑印隨光退去。

## 原始素材

- 醫院的空間、折返梯、門片、欄杆、櫃台與燈光由 [scenery.js](../../docs/hospital/scenery.js) 建模。[atlas.js](../../tools/hospital/atlas.js) 在 4096 × 4096 畫布繪製各區 UV，輸出母版及 2048、1024 的縮圖。手機使用可交換的材質集合。
- 疫苗箱 Emergency Medical Supply Case 和殭屍王 The Forsaken Patient 都以[建模設定圖](../concepts/06)交由 Meshy 7.5 製作。上傳的兩張圖各為 1672 × 941，僅用來指定造型。模型使用 Ultra 4K 與 4K 材質選項。兩份重建網格的 GLB 都有 4096 × 4096 底色圖與法線圖，金屬度及粗糙度合圖為 2048 × 2048。遊戲以原始底色圖匯出 WebP，光照法線取自變形後的幾何面。行動裝置使用 2048 的版本，基本載入為 1024。
- 疫苗箱由 1,814,802 面減為 30,000 面。遊戲中的箱寬為 60 公分，依照模型等比例換算約高 27 公分、深 45 公分。箱底接觸 84 公分高的桌面，拿起時沿用同一模型。舊的 [Seven.blend](Seven.blend) 留作初版製作紀錄。
- 殭屍王由 1,968,982 面減為 30,000 面。Mixamo 骨架共 52 個關節，綁定高度由 1.9 公尺等比例放大 1.57 倍，含頭冠約 2.98 公尺。Meshy 動作為 Walking、Running、Zombie_Scream、Attack、Charged_Ground_Slam、dying_backwards。每秒 30 格，從第 0 格開始計算。雙手重擊在第 32 格達到前伸極值，單臂砸地在第 55 格著地。兩段動作交替出現，在 7、14 和 20 秒分別結算，施法可中斷動作。打倒後播放向後倒下的動作。
- 原始 GLB 由創作者保管。[轉換程式](../../tools/hospital/meshy.py) 檢查 SHA-256 後輸出遊戲檔案。原始模型不會在開場下載。街口市民採用第一章的原始素材。
- [台詞](lines.txt) 每句依序為識別名稱、角色、鏡頭秒數、繁中、簡中、日文、英文、中文音標和英文音標。第六章新增四語共 80 段配音。配樂由 [score.py](../../tools/hospital/score.py) 生成，兩端各保留 200 毫秒的循環餘量。

## 輸出與檢查

在專案根目錄執行。拍攝及手機檢查使用 Playwright Chromium，指定瀏覽器時設定 CHROME。D 可指定草稿與測試截圖的輸出目錄。

```sh
python3 tools/hospital/atlas.py
python3 tools/hospital/meshy.py /path/to/Nightseal-ZombieKing.glb /path/to/Nightseal-VaccineCase.glb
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
