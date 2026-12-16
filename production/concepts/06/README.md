# 第六章・東京綜合病院試模

## 技能列圖示

第六章的[言靈](kotodama.png)與[金剛掌](vajra.png)各自以圖像生成工具繪製，原始尺寸皆為 1254 × 1254。這組圖只用於技能按鈕。綠色震波和金色手掌在圓框內保留黑邊，沿用前三招的按鈕大小、金框與選取效果。從專案根目錄執行以下指令可重建兩格 WebP 圖集。

```sh
magick production/concepts/06/kotodama.png production/concepts/06/vajra.png \
  -resize 304x304 -gravity center -background black -extent 336x336 +append \
  -strip -define webp:method=6 -quality 94 docs/art/learned-spells.webp
```

## 場景與角色

[觀看約 23 秒的試模片](study/chapter06-model-test.mp4) · 960 × 536 · 每秒 18 格 · 無聲

這組檔案供模型與鏡頭校對。v36 依指定將這四張原圖套用至遊戲場景與小田手背。四張原圖由圖像生成工具分別製作，檔案保留原始尺寸，尚未取得原生 4K 母版。

## 研究室桌椅比例

[角色比對鏡位](study/scale-1.6.jpg) 沿用男主與小田在停機坪的身形，只供確認尺寸。左右工作檯各高 90 公分，圓椅座高 48 公分、直徑 36 公分。走道右側的倒椅有獨立的座墊、支架與滾輪。疫苗桌寬 152、深 76、高 84 公分，箱子沿用原尺寸。

| 調整前 | 調整後 |
| --- | --- |
| ![原工作檯與椅子](study/lab-before.jpg) | ![調整後的同一鏡位](study/lab-1.jpg) |

[手機橫屏](study/lab-landscape.jpg) · [小田近景](study/hLock-0.5.jpg) · [疫苗桌](study/hSee-2.5.jpg) · [取箱](study/hGrab-1.jpg)

## 小田的手背

| 從袖口蔓延至指節 | 拉袖口遮掩 | 注射後退去 |
| --- | --- | --- |
| ![黑印](study/mark-1.48.jpg) | ![遮掩](study/mark-2.17.jpg) | ![消退](study/cure-5.56.jpg) |

[黑印原圖](ink.png) 為 1254 × 1254 的灰階墨紋。前臂接合小田手模型的 40 個腕緣頂點，第二組 UV 依照張手的姿勢固定在皮膚上。握拳、拉袖與注射沿用同一組座標。手部肌理取自第二章角色圖集，袖口沿用小田的警服布料。

## 屋頂、逃生梯、研究室

三張場景構圖各為 1672 × 941。左欄可開啟生成原圖，右欄是 960 × 536 的鏡頭測試。

| 場景原圖 | 試模鏡位 |
| --- | --- |
| [![屋頂](roof.png)](roof.png) | ![跑向逃生門](study/sprint-2.jpg) |
| [![逃生梯](stair.png)](stair.png) | ![手機照明](study/stairs-1-0.jpg) |
| [![研究室](lab.png)](lab.png) | ![研究室遭遇](study/lab-1.jpg) |

- 屋頂的左右門片、門楣、燈棚和濕地各自取樣。兩扇門保留獨立轉軸。
- 逃生梯保留四層八段的折返路線，樓層標示自 11F 依序降到 8F，階面、轉角、牆面分開對位。
- 研究室地面與天花板依透視投影，後方玻璃門和疫苗檯分層。遠處櫃體及冷藏室近景受到原圖解析度限制。
- 此處的歷史截圖使用初版 Seven。第六章正式遊戲與現行試模鏡頭已改用 [Meshy 模型](../../06/README.md)。

## 重現方式

從專案根目錄使用裝有 Playwright 和 Chromium 的 Python 環境執行。CHROME 可以指定瀏覽器，D 可以指定輸出目錄。視覺測試使用獨立相機，不會啟動遊戲流程。輸出短片另需 FFmpeg。

```sh
python3 tools/hospital/study.py mark,1.48 mark,2.17 mark,3.96 cure,2.2 cure,5.56
python3 tools/hospital/study.py sprint,2 stairs,1,0 descend,1,7 breach,1.82 lab,1 hGrab,1
python3 tools/hospital/study.py scale,1.6 hLock,0.5 hSee,2.5
PHONE=1 D=/tmp/hospital-mobile python3 tools/hospital/study.py lab,1
python3 tools/hospital/study.py --reel
```

正式版使用 [docs/art/hospital](../../../docs/art/hospital) 內的同尺寸副本。可在[實機分鏡](https://samwang0723.github.io/shibuya-nightseal/hospital/credits.html?v=37)比對遊戲渲染畫面與原圖。
