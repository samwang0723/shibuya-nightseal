# 第三章開場　表參道

[小田與巡邏車的 Meshy 網格、材質及實拍](../03/meshy.md)

[從月台開始](https://samwang0723.github.io/shibuya-nightseal/?v=43&chapter=3)　｜　[第二章](../02/README.md)　｜　[設定集](../nightseal-design.pdf)

第二章結束後選「第三章」，跟著小田離開車站。第一人稱視角保持在男主身上。用方向鍵、WASD 或左側搖桿走動，拖曳轉頭。按住 Shift 或把搖桿推到底會加速。按 E 或「自動前往」會跟著小田跑，移動或轉向就能接手。

## v43　小田的頭部與腳步

全身動畫和近景共用 Rainbound 頭部與原始 UV。跑步時用原始骨架的頸部、頭部兩個關節帶動頭模。到樓梯前改用階面高度和鞋底接觸點計算膝蓋彎曲。每步跨兩階，平臺上才改變行進方向。

## 從車門到櫸樹下

| 路段 | 畫面與動作 |
| --- | --- |
| [表參道月台](../proof/z024k.jpg) | 「姊弟倆交給站務員吧。」小田轉身領路。左側是剛停下的列車。 |
| [第一段樓梯](../proof/steps4k.jpg) | 腳步聲從月台移到石階。兩側手扶欄延伸到梯頂，階燈照亮踏面。 |
| [改札口](../../docs/omote/gates.jpg) | 通過中間的閘門，沿著導盲磚找到往表參道 Hills 的黃色 A2 指示牌。 |
| [出口](../proof/a24k.jpg) | 出口的拱頂下，開始看見樹梢、商店和天空。上到人行道才會淋到雨。 |
| [表參道](../proof/keyaki4k.jpg) | 道路在左，店面在右。從[小田的背後](../proof/run4k.jpg)能看見警車燈光和接近的三個身影。 |
| [巡邏車](../proof/patrol4k.jpg) | 出 A2 向左看，警示燈映在濕路面上。再往前幾步可看見[側窗、輪圈和車門字樣](../proof/saloon4k.jpg)。 |
| [街頭](../proof/cover4k.jpg) | 小田回身掩護，玩家暫停移動。[光線亮起](../proof/flash4k.jpg)，隨後他[跌坐、喘息](../proof/exhausted4k.jpg)，重新站起。 |
| [商場外](../proof/hills4k.jpg) | 恢復操控。經過斑馬線和商場後顯示待續。 |

這段是第三章的可玩開場。小田的掩護是遊戲引擎內的劇情演出，後續玩家與小田共同抵抗大群殭屍的關卡尚未開放。

## 日語語音

| 試聽 | 日文 | 繁中字幕 |
| --- | --- | --- |
| [小田](../../docs/voice/follow.mp3) | 二人は駅員に任せよう。こっちだ！ | 姊弟倆交給站務員吧。這邊！ |
| [小田](../../docs/voice/hide.mp3) | 下がれ！　まだ来るぞ！ | 退後！還有一群！ |
| [小田](../../docs/voice/knees.mp3) | ちょっと待ってくれ。足が動かない。 | 等我一下……我的腿動不了了。 |
| [小田](../../docs/voice/keepup.mp3) | もういい。行こう。 | 沒事了。走吧。 |

## 美術與取景

參考玩家提供的表參道照片和[東京 Metro 表參道站構內圖](https://www.tokyometro.jp/station/omote-sando/yardmap/index_print.html)。為了在短距離內看見站內與地面環境，遊戲壓縮了樓層、路程和街區間距。通道與店面採虛構配置。

- [生成程式](../../tools/keyaki.mjs)在 4096 × 4096 畫布繪製石材、指示牌、服飾、書架、植栽和樓面，另輸出載入用縮圖。使用 Node、C++ 編譯器、Inkscape、ImageMagick 和字型檔重製。
- [小田的步態](../../docs/oda-motion.js)使用原始警察 GLB 的 34 個關節、反向綁定矩陣和每秒 30 格的動畫。月台採 Walking，第三章採 Running。兩段樓梯只對鞋底加入坡度補償。手掌、照顧乘客、轉身和跌坐仍保留演出用的動作。[路徑](../../docs/avenue-path.js)獨立計算小田的位置，他在路口等玩家抵達，事件結束後先跑到下一處會合點。
- [巡邏車](../../docs/patrol.js)以曲面建立鈑件、輪拱、輪胎、輪圈、前後燈、保險桿、玻璃與後視鏡。四台共用車身頂點和法線，車頂燈各自驅動。車窗以著色器模擬濕玻璃與店面反光，路面則取樣反射相機。車牌為虛構圖案，車身文字取自[小田的原生圖集](../../docs/art/chapter02/oda.webp)。
- [場景](../../docs/keyaki.js)使用立體樹幹、枝葉、植栽、閘機、巡邏車與建築。兩段樓梯和小田[共用高度曲線](../../docs/avenue-path.js)。[小田的臉、制服](../02/README.md)與月台承接第二章。
- 沿用第一章的車站磁磚、車廂、殭屍、雨雲全景與即時路面反射。沿用素材保留原尺寸與製作方式。章節截圖由遊戲畫布直接輸出 3840 × 2160，手機視裝置、畫質與載入狀態選用縮圖。

```sh
node tools/keyaki.mjs /tmp/iansui.ttf
```

## 第十五版的表參道

[實機與獨立素材](../../docs/omote/index.html)　[構圖稿](../concepts/omote15/)

室內橫幅採用 Poly Haven 的 8192 × 4096 全景，以透視投影取出窗後空間。每張獨立輸出 4096 × 2160，遊戲把四個店面的視角收進一張方形圖集。人行道以 4096 方圖的顏色、法線與粗糙度烘焙。樹幹、分枝和護欄是實體網格。樹葉與灌木使用帶透明度的枝簇。旗面以 SVG 繪製，兩幅旗共用一張 4096 方圖。實機圖集內各物件只使用自己的區域。

- [咖啡店](https://polyhaven.com/a/comfy_cafe)、[家飾店](https://polyhaven.com/a/decor_shop)、[餐館](https://polyhaven.com/a/warm_restaurant_night)、[商場入口](https://polyhaven.com/a/newman_lobby)
- [日本櫸樹皮](https://polyhaven.com/a/japanese_zelkova_bark)、[鋪面](https://polyhaven.com/a/concrete_pavement_03)、[植栽](https://polyhaven.com/a/shrub_01)

在專案根目錄執行 `python3 tools/avenue-assets.py /tmp/nightseal-avenue` 可下載原始掃描並重製。需有 curl、ImageMagick、Inkscape、C++17 編譯器和 Node。已經有材質時可直接執行 `node tools/avenue-plates.mjs` 單獨輸出樹木與護欄。

## 改札口與樹冠

[改札口圖集](../../docs/art/chapter03/hall.webp)以 Poly Haven 的 [Long White Tiles](https://polyhaven.com/a/long_white_tiles)、[Grey Tiles](https://polyhaven.com/a/grey_tiles) 和 [Terrazzo Tiles](https://polyhaven.com/a/terrazzo_tiles) 的 4096 × 4096 Diffuse JPG 掃描為基底。將三個檔案依序存為 long_white_tiles-Diffuse.jpg、grey_tiles-Diffuse.jpg 和 terrazzo_tiles-Diffuse.jpg，從專案根目錄執行 `bash tools/concourse.sh 掃描檔目錄`。金屬閘機、IC 面板、導盲磚與天花板在 4096 圖集內直接繪製。各部件共用圖集。

櫸樹使用彎曲變徑主幹、八根主枝與多層側枝。葉片從四組獨立枝葉挑選。透明圖層每次分段解碼前都要清除上一段殘影，手機備用材質取自同一母版。

## 第 17 版鏡頭與效能

小田依上傳檔的 Running 和 Walking 動作前進。他會自行跑到路口，玩家抵達才進入掩護段落。回頭看月台時恢復紗月、優太的動作。上樓時逐段建立街道。

原本的 52,108 面警車保留在近景。執行 `blender -b -t 4 --python tools/sedan-distance.py` 可由此模型重建 9,638 面的遠景版本。自動畫質在距離 16 公尺以外及倒影使用輕量版本，保留相同的四組材質和貼圖。攝影機距樹幹超過 17 公尺時減少枝幹細分，所有樹葉和風動都保留。手動解析度維持完整模型。

WebGL 只上傳一次樹木與汽車的靜態頂點。每幀角色變形後，主畫面及地面倒影共用同一份頂點和法線。驗收時要在 A2 出口左右轉頭、回望月台、停步和倒走，檢查遮擋、反光和小田位置。
