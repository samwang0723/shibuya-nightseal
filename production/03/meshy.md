# 表參道的小田與巡邏車

[新舊模型實拍](https://samwang0723.github.io/shibuya-nightseal/oda/compare.html?v=14)　｜　[第三章](https://samwang0723.github.io/shibuya-nightseal/?v=14&chapter=3)

2026 年 12 月 14 日，兩個原始 Blender 檔由專案持有人提供。遊戲使用從原檔匯出的網格和材質。原始工程檔未公開。舊版 MPFB 白模和下載檔保留供比對。

| 來源 | 三角面原數 | 遊戲三角面 | 遊戲母版 |
| --- | ---: | ---: | --- |
| Meshy AI Rainy Police Uniform Reference | 1,693,154 | 121,906 | chapter02/officer.webp，4096 × 4096 |
| Meshy AI Rain Patrol Sedan | 2,171,230 | 52,108 | chapter03/sedan.webp，4096 × 4096 |

兩份原檔皆含 4096 × 4096 底色及切線空間法線。小田的臉依照指定的 [正面設定](../concepts/oda-v12/portrait.png) 重新定位。該圖 1254 × 1254，提供眉眼、鼻翼、嘴角、下顎、鬍渣和痣的形狀與色彩。以薄板樣條對應正面和立體頭部，在原始 4K 全身 UV 上逐三角面烘焙，沿帽簷、鬢角和下巴衰減，保留原始表面紋理。臉只占全身圖集的一部分。警車另一側變形的門字取自既有的 4K 日文字樣。引擎以變形後網格重算法線，車身和玻璃使用即時反射著色。網頁不另外載入來源的完整法線與金屬度貼圖。

兩張母版各產生 896 × 896 的初載版本，供軟體渲染及高解析材質傳輸期間使用。WebGL 在第二章結尾換入小田，第三章載入警車。四輛車共用頂點、索引和車漆，兩側警燈各自依車輛位置計時。

## 重建

使用 Blender 4.3.2、Python 3.12、NumPy、SciPy、ImageMagick 和支援 C++17 的 g++。在專案根目錄執行下列指令。將 UNIFORM 和 SEDAN 設為兩份來源檔的絕對路徑。

```sh
blender -b --factory-startup -Y "$UNIFORM" --python-exit-code 1 -P tools/mesh-officer.py -- /tmp/nightseal-oda
blender -b --factory-startup -Y "$SEDAN" --python-exit-code 1 -P tools/mesh-officer.py -- /tmp/nightseal-car
python3 tools/mesh-fit.py /tmp/nightseal-oda
python3 tools/mesh-fit.py /tmp/nightseal-car
node --test test.mjs
node tools/check-cast.mjs
python3 tools/check-art.py
```

角色使用 15 個骨架節點，每點至多三組權重。肩肘與衣料在 UV 切分前共用權重，眨眼、說話和手指彎曲使用局部形變。上傳的模型沒有現成的臉部或逐指骨架。回歸測試涵蓋月台走動、跪姿、轉身、上下樓梯、街道和坐地時的頂點與法線，也檢查車身共用和獨立警燈。

比較頁是遊戲畫布直接輸出的 3840 × 2160 靜幀，舊版來自 4b5c042。月台時間為 33.52 秒及 28.26 秒，跑步、正側面警車的路線距離依序為 30.15、27.7、32.5 公尺。
