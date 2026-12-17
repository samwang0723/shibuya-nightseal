# 夜行｜澀谷封魔錄

[開始遊戲](https://samwang0723.github.io/shibuya-nightseal/?v=52)

走入澀谷的巷子，男主在雨中停下，轉頭望向聲音傳來的方向。鏡頭切回第一人稱。四名市民在雨中迎面奔來，從你身邊跑過。街道已經空了，前方卻還有踩水聲。

這是第一人稱 3D 乘法生存遊戲。點擊地球圖示，可選繁體中文、簡體中文、日本語或 English。手機請橫放，直向會顯示轉向提示。四幕序章可逐幕閱讀或直接跳過。

## 第五章・上野東照宮

[木人練習](https://samwang0723.github.io/shibuya-nightseal/?chapter=5&v=52)　[4K 施法分鏡](https://samwang0723.github.io/shibuya-nightseal/ueno/?v=47)

補回句子裡的缺字，用言靈發出翠綠震波。選對注音，雙手凝出金色巨掌。兩種招式都能在第六章使用。

## 第六章・東京綜合病院

[直接試玩](https://samwang0723.github.io/shibuya-nightseal/?chapter=6&v=52)　[4K 分鏡與素材](https://samwang0723.github.io/shibuya-nightseal/hospital/credits.html?v=47)　[製作紀錄](production/06/README.md)

從上野起飛後，小田接到醫院來電。跟在小田身後下四層逃生梯。手機往上推左方搖桿，電腦按住 W 或 ↑ 前進，按住 Shift 加速。放開就停步。遇敵時自動收起手機，雙手依所選術式待命。脫離戰鬥再拿出手機照明。七次遭遇中，小田會支援三次。

研究室有兩波感染者，每波十名。第一波全倒下後，第二波從後門走進來。按 1 到 5 切換術式，用 Z、X、C、V 或數字鍵盤 1 到 4 答題，也可以直接點選。殭屍王舉手時，答對就能打斷攻擊。先以言靈補國字，再以金剛掌選出注音。

疫苗落在街口，三名市民先後清醒。[女學生](docs/film/C6-hHome-1.jpg)聽見了聲音，[繫紅領帶的男子](docs/film/C6-hSaved-1.jpg)和[穿灰西裝的女子](docs/film/C6-hTogether-1.jpg)跟著喊出「終於得救了」。[三人同框](docs/film/C6-hTogether-2.7.jpg)

## 臉部動畫

男主、小田、紗月、優太、無道、覺光及三位獲救市民依目前播放的語音做嘴型。以 Web Audio 的播放位置和錄音頻帶能量估計開口、圓唇和展唇。廣播、來電、冒用男主聲音的無線電及無道的「借聲」保留原本的敘事安排。第二章的優太在敲指後睜眼。

無道沿用 Grey Sentinel 內嵌的 4096 × 4096 原始彩圖與法線圖。執行 `python3 tools/master.py <GLB>` 後再執行 `python3 tools/master-detail.py <GLB>`，以同一原檔重建 58,551 個焊接頂點、117,110 個三角形與 52 關節權重。遊戲在載入時才分離上下唇。以 `node --test tools/faces.test.mjs` 檢查台詞、控制點、索引範圍與表情復位。

紗月的正臉依原始 4096 × 2732 彩圖的眼角、鼻翼和唇線重新建模。臉頰接回髮際與下巴，睫毛跟隨眼皮，嘴唇與下巴由同一套表情控制。覺光沿用 v53 的 Golden Stillness 臉型、眼鏡與原始 4096 × 4096 彩圖，眨眼時固定鏡框。優太的眼球隨上下眼皮開合。

載入角色時，`docs/portrait-mesh.js` 會先依眼周、嘴唇及臉頰的邊長細分網格，再切出唇縫。所有角色共用這個流程。原始二進位檔維持 16 位元索引，載入後超過 65,535 個頂點的網格改用 32 位元。測試以各角色嘴線下方 31 毫米至眼線上方 24 毫米、左右各 56 毫米的正臉區域計算三角面，排除服裝。

重製這七人的模型時，從獨立的 v53 工作目錄讀取原始網格，避免重複細分。下列指令需要 Python 3、NumPy、SciPy、支援 OpenMP 的 g++ 及 ImageMagick 7。

```sh
git worktree add --detach ../nightseal-v53 f46d2e0f9099e94a6e0e0ccf324901710d5cc379
OPENBLAS_NUM_THREADS=1 python3 tools/face-detail.py ../nightseal-v53/docs
sh tools/bake-portraits.sh ../nightseal-v53/docs
node --test tools/faces.test.mjs
```

優太的 4096 × 4096 臉部母版依毫米座標計算膚色、毛孔、眉毛與五官，並從第二章原始 4096 × 4096 身體圖集取樣，在髮際和頸部銜接。母版寫入 `docs/art/chapter02/yuta-face.webp`，再縮成 2048 與 1024 兩種載入尺寸。行動裝置開啟 WebGL 時，列車與月台都保留紗月和優太的高清臉部材質。

v56 以優太睜眼（1254 × 1254）和閉眼（864 × 1536）的兩張全身原圖，對齊眉眼、鼻翼、唇線和臉頰的痣。於專案根目錄執行 `node tools/project-yuta.mjs OPEN.webp CLOSED.webp`，程式核對原檔 SHA-256，再以 FFmpeg 解碼，將 47,492 個臉部頂點的 RGB 色彩增益和 4,420 個眼球亮度取樣寫入 `docs/yuta-light.bin`。WebGL 使用三色增益，軟體繪圖使用亮度。閉眼時眼皮會覆蓋瞳孔，視線轉動時瞳孔會跟著移動。原始全身圖由提供者保留，4K 母版沿用原檔。載入投影失敗時仍可使用 v55 材質。

## 原聲帶與配音

[六章原聲帶](https://samwang0723.github.io/shibuya-nightseal/music/?v=33)　[角色配音試聽](https://samwang0723.github.io/shibuya-nightseal/ueno/credits.html?v=51#voices)　[第五章・上野東照宮](https://samwang0723.github.io/shibuya-nightseal/?chapter=5&v=52)

點地球圖示可一起切換介面、字幕和配音。四種字幕搭配中文、日文和英文三套配音，各有 84 段。繁中、簡中共用同一套中文配音，切換時會接著播放。v51 更新六章的[日文配音](https://samwang0723.github.io/shibuya-nightseal/ueno/credits.html?v=51&lang=ja#voices)和[英文配音](https://samwang0723.github.io/shibuya-nightseal/ueno/credits.html?v=51&lang=en#voices)，保留 v50 中文版。試聽頁可單獨選擇語言，不會變更遊戲設定。設定裡的原聲帶連結會開啟當下曲目。遊戲依探索、交戰、對話與撤離切換 15 首樂曲，對白開始時音樂會自動降低。詳見[配音製作](tools/dub/README.md)與[樂譜和取樣](tools/score/README.md)。

## 角色與場景

v48 的序章、六本木、上野與醫院共用男主的 24 關節骨架。全身動作用 Shadow Wayfarer，雙手會隨步伐、登機與推門調整指節。對話特寫切換為 The Silent Wanderer，沿用胸口與頭頸動作，保留眨眼。對白期間兩套模型都依男主錄音的音量與頻率調整下顎開合和圓唇程度，停頓、換人與無線電仿聲時收口。兩份模型都有獨立的 4096 × 4096 色彩貼圖，手機高畫質貼圖為 2048 × 2048。第一人稱施法與手機鏡頭沿用專用手模。

重建時保留目前的 `docs/hero.bin` 作為骨架與步行動作來源。以 Blender 4.3.2、Python、NumPy、SciPy 和 ImageMagick 在專案根目錄執行下列指令，兩個環境變數分別指向全身與半身的原始 Blender 檔。

```sh
blender -b --factory-startup -Y "$FULL_BODY" --python-exit-code 1 -P tools/wayfarer_extract.py -- /tmp/nightseal-body
python3 tools/wayfarer.py /tmp/nightseal-body
blender -b --factory-startup -Y "$PORTRAIT" --python-exit-code 1 -P tools/close-cast.py -- ronin
node tools/check-cast.mjs
```

[雨夜走入澀谷](docs/hero/wayfarer.jpg)　[雨夜回望](docs/hero/wanderer.jpg)　[住持對話](docs/ueno/hero4k.jpg)　[機艙雙人鏡頭](docs/film/C6-ring-1.2.jpg)　[男主近景](docs/film/C6-hAsk-1.2.jpg)　[舊版模型製作紀錄](production/39/README.md)

[紗月特寫](docs/review/Satsuki-4k.jpg)　[小田站姿](docs/review/Oda-4k.jpg)　[小田跌坐](docs/review/Rest-4k.jpg)　[上野下機](docs/review/Ueno-4k.jpg)

[小田月台近景](docs/cast/stills/oda-after.jpg)　[雨中對話](docs/film/C3-rest-15.4.jpg)　[接聽電話](docs/film/C6-hCall-2.jpg)　[小田半身模型製作紀錄](production/40/README.md)

[小田雙手近拍](docs/film/C6-oda-hands-2.jpg)　[警服與手部模型製作紀錄](production/06/README.md)

以上遊戲截圖以 Chromium 載入正式模型與材質，固定動畫時間，直接從 3840 × 2160 畫布擷取。執行 `python tools/shoot-review.py` 可重新產生紗月、小田站姿、跌坐和上野下機這四張截圖，手部近拍使用 `HD=1 python tools/hospital/shots.py 6 oda-hands,2`。

- [角色轉面圖](https://samwang0723.github.io/shibuya-nightseal/models/?v=18)　[建模用 28 張 PNG](production/concepts/turnarounds/Nightseal-Model-References.zip)　六位人形和玉藻前的白狐真身，每組可分別下載四個方向。這批圖保留生成解析度，僅作建模參考。
- [男主與舊版 Shinobi GLB](https://samwang0723.github.io/shibuya-nightseal/hero/?v=47)　[優太睜眼和閉眼全身](https://samwang0723.github.io/shibuya-nightseal/yuta/?v=18)　[角色新舊對照](https://samwang0723.github.io/shibuya-nightseal/cast/?v=40)
- [表參道實機與獨立素材](https://samwang0723.github.io/shibuya-nightseal/omote/?v=18)　[材質來源與製作方式](production/03/README.md)

## 第四章　六本木

[直接試玩第四章](https://samwang0723.github.io/shibuya-nightseal/?chapter=4&v=52)　[雨夜路口](docs/flight/roppongi4k.jpg)　[師傅](docs/flight/master4k.jpg)　[踏上第二級](docs/flight/boarding4k.jpg)　[跨過門檻](docs/flight/threshold4k.jpg)　[入座](docs/flight/seated4k.jpg)　[滑門](docs/flight/slide4k.jpg)　[關門](docs/flight/closed4k.jpg)　[機艙](docs/flight/cabin4k.jpg)　[男主](docs/flight/reply4k.jpg)　[鳥瞰](docs/flight/aerial4k.jpg)　[鳥瞰母版](docs/art/chapter04/aerial.webp)

和小田清掉路口的十隻殭屍後，師父提起車上假冒優太母親的聲音。十二年前的鈴聲再次響起，這次，那個聲音盯上了男主。上機後，小田聽到無線電裡傳出男主的聲音。兩人決定改飛上野東照宮，尋找教過師父辨認假聲的住持。師傅有 100 點生命。封魔符扣 10 點、業火扣 20 點、天雷扣 30 點。每題限時 6 秒。答錯、超時或連續命中兩次，師傅就會交替施放幻術和火攻。主角第一次降到 30 點生命時，自動以天雷反擊一次，接著回到原本選取的術式。

師傅倒地後直升機降落，側滑門沿機身往機尾打開。小田與主角相隔 1.5 秒登機，依序踏上兩級踏板、低頭進艙、轉身入座。兩人面向機頭坐定後才關門。駕駛艙後方是實心隔板，夜景只出現在左右側窗。身體與雙腳的位置由同一組踏點和時間控制，實際骨長與蒙皮則各自取自兩人的模型。男主在這段使用統一的 1.062 倍比例，腳步按同一比例換算。兩級踏板距地面 40 和 80.3 公分。機身原有的凸起地板在載入時壓低，完成面的高度為 1.205 公尺。Web Audio 播放目前語系的合成語音。重建語音見 `tools/voice04.py`，分鏡與語音時間見 `docs/sequence.js`。

### 素材來源與重建

[舊版撤離影片（6d5de4e）](docs/review/Roppongi-Flight-6d5de4e.mp4) 以 Chromium 固定遊戲時間步長擷取，每秒 15 格，1280 × 720。開頭保留兩秒路口靜幀，接續從降落到鳥瞰的完整撤離鏡頭。使用遊戲日文語音和音效按時間軸離線混音。影片只供審閱，遊戲本身即時渲染。第 25 版的登機、機艙、滑門與鳥瞰請看本節上方的 3840 × 2160 實機畫面。鳥瞰只對發亮的塔身施加暖色，並在光暈處理前壓低夜景高光。

[舊版登機慢放（6d5de4e）](production/proof/Boarding-Slow-6d5de4e.mp4) 以 1280 × 720 錄製，無聲半速播放，入座畫面額外停留約 1.7 秒，便於檢查鞋底與艙板。

[第四章早期審閱稿](production/proof/Roppongi-Review.pdf) 收錄概念原畫、隱藏角色後的街景和登機鏡位。兩張概念原畫僅供構圖參考。三個街景以 3840 × 2160 直接渲染。開場的視線從高架橋下穿過，東京鐵塔在中央偏右。走近路口時，鏡頭逐漸回到道路軸線。

- [街景攝影、作者與逐張授權](docs/flight/credits.html)。店面取自四張六本木實景，分別以四點透視校正貼到建築。近景的居酒屋、便利商店與上層外牆沿用第一章店舖圖集，路樹沿用第三章的櫸樹模型和枝葉材質。東京鐵塔以 6000 × 3376 的藍調時刻照片調色，鳥瞰直接從 6000 × 3375 夜景裁出 4096 × 2304。街廓與高架橋依遊戲動線重新配置。
- 在專案根目錄執行 `node tools/tokyo.cjs <原始照片目錄>`，再以相同指令分別加上 `cabin` 與 `neon`。需要 ImageMagick、@napi-rs/canvas、Noto Sans CJK JP。原檔命名見授權頁，Poly Haven 取 4K JPG diffuse。艙壁、雨窗、滑門與座椅材質圖集以 4096 × 4096 製作，手機高階材質從母版縮到 2048 寬。分鏡生成圖不放大當成母版。
- `python tools/check-roppongi.py /tmp/nightseal-shots` 用 Playwright Chromium 從第四章入口自動走到結尾，檢查術式傷害、滑門、機艙、飛行和返回。以每秒 240 次、共 960 次取樣檢查男主腿腳蒙皮與踏板的間距，並在撤離第 26.7 秒對照塔尖兩側天空與塔身的亮度。可加 `--desktop`，或以 `CHROME` 指定瀏覽器路徑。檢查截圖時請特別留意兩人通過門框的時序與座位高度。
- `python3 tools/master.py <GLB>` 讀取 Grey Sentinel 的原始蒙皮、動畫與彩圖。`blender -b --disable-autoexec <BLEND> -P tools/bluebird.py` 從 Bluebird Seven 分離主旋翼與尾旋翼，保留原始登機開口，另用獨立雙軌滑門開關。兩份彩圖均來自模型內嵌的 4096 × 4096 原圖。[早期開門設定](production/proof/rescue-open4k.jpg)和[關門設定](production/proof/rescue4k.jpg)由 `tools/rescue.py` 製作，只留作設計紀錄。
- 車窗以共用的立體窗框包住內外板。車號與無障礙標誌沿用第一章 `docs/art/4k/train.webp`，以獨立等比例貼片放置。行動裝置按場景載入縮小的材質，降低同時解碼的記憶體需求。

### 共用術式

在 `docs/combat.js` 的 `spells` 設定 ID、翻譯鍵、圖示、傷害、手勢、特效、音效與時間，再將 ID 加入指定章節的 `loadouts`。按鈕、鍵盤與觸控會依裝備順序選取。數字作答時用 Q、W、E 切換，其餘用 1、2、3。自動反擊按 ID 選取天雷，與按鈕順序無關。

可以沿用已製作的手勢與特效。新增專屬動作時，另在 `actors.js` 和 `ritual.js` 等模組接入對應素材。新名稱需補齊四語翻譯。各關只決定目標與命中後的結果，結印、發射、命中和收手由同一個 Attack 控制。

## 第三章　表參道

[直接試玩第三章](https://samwang0723.github.io/shibuya-nightseal/?chapter=3&v=52)　[樓梯跑步實機畫面](docs/cast/stills/run-after.jpg)

自動畫質會依裝置耗時調節內部繪製解析度。手動選取 4K 時保留完整的樹枝、遠車和倒影細節。

[小田與巡邏車新舊對照](https://samwang0723.github.io/shibuya-nightseal/oda/compare.html?v=40)　｜　[舊版小田白模、線框與手部](https://samwang0723.github.io/shibuya-nightseal/oda/?v=13)　｜　[小田近景](production/proof/oda4k.jpg)　｜　[表參道巡邏車](production/proof/patrol4k.jpg)　｜　[直接進入表參道](https://samwang0723.github.io/shibuya-nightseal/?v=52&chapter=3)　｜　[路線與四句日語試音](production/03/README.md)

第二章結尾，列車停靠表參道。[小田](production/proof/oda4k.jpg)在長椅旁照顧[紗月和優太](production/proof/rest4k.jpg)。進入第三章後，小田先跑到路口等你。穿過[閘門](docs/omote/gates.jpg)，從 A2 出口走到[雨中的櫸樹大道](production/proof/keyaki4k.jpg)。用方向鍵或搖桿移動，也可以按自動前往。遇襲時鏡頭短暫跟隨小田，等他重新站起來就能繼續走。小田先擊退三隻，過斑馬線後往右轉，沿車道中央迎戰另計的 20 隻。每答對一題施法擊退一隻，小田每 2～4 秒支援一次，最多 12 隻，最後一隻留給玩家。清場後按 E 或點自動前往，進入第四章六本木的開場路口。

[四款棄車](production/concepts/vehicles/)使用提供的 Meshy Blender 模型及其內嵌的 4096 × 4096 彩圖。轉角後共停放 15 輛，表參道原有四輛警車保留原模型、車身與燈光。見[轉角](docs/omote/corner.jpg)與[屍潮](docs/omote/horde.jpg)實拍。

第三章的三款殭屍按實際移動距離推進步伐，被前排擋住時會停下。三款都使用各自 GLB 的 Walking 和 Running。西裝與女殭屍有 Zombie_Scream，女殭屍另有 Attack，工裝殭屍有 Walking_Scan_with_Sudden_Look_Back。倒地採用另製的 Blender 骨盆、脊椎、肩膀與膝關節曲線。用 `blender -b --disable-autoexec -t 3 --python-exit-code 1 -P tools/infected-actions.py -- /path/to/uploads` 重建動作。工具以 30 fps 取樣，並比對每根骨頭的 Walking 軌跡與遊戲現有骨架。

殭屍遠景模型由 `blender -b -t 4 --python tools/horde-distance.py` 從第一章三套原骨架衍生，沿用 4K 材質。優太的眼瞼、指節與指甲在原始 4096 × 4096 材質上依雙腕座標重繪。舊版 Shinobi 模型沿用原 24 關節骨架與四段動作，新增三維濕髮髮束。

## 第一章結印與第二章停電車廂

- 覺光的留言、逃難警告、避難所廣播、師父的口訣與登車後的對話配有三套合成語音與四種字幕。第一章原有的戰鬥和登車路線維持不變。
- [雙手待機](production/proof/hero4k.jpg)　[鎮魂符](production/proof/paper4k.jpg)　[放符](docs/hero/throw.jpg)　[天雷](production/proof/bolt4k.jpg)　[業火](docs/hero/fire.jpg) 為 3840 × 2160 引擎畫面。[六張手型原畫](art-src/mudra/) 依原始像素排入 4096 × 2732 貼圖。左劍指 911 × 1727，其餘五張各 887 × 1774。這些原畫都沒有達到單張 4K，沒有進行放大。
- 鎮魂符由右手持符。左手併攏的兩指壓在符紙中線偏左、距上緣約 56% 的位置，隨紙面移動。天雷採[雙五雷指](production/concepts/double-thunder.png)，業火採[尾火虎](production/concepts/tiger.png)。天雷使用 Bound Ritual 的雙手模型與原始 4096 × 4096 色彩貼圖，可對照[合印指形](docs/hero/thunder.jpg)與[放電](docs/hero/thunder-release.jpg)。業火依新參考重做掌形和指間空隙，雙掌共用[指定的合印原稿](production/concepts/fire-approved.webp)，保留拇指、指甲與紅線，護腕與反摺袖沿用第一章。參考[男主與手部貼圖來源](production/01/README.md)。
- 手機橫向的日文答題畫面採 888 × 378 視窗、3 倍像素密度模擬。查看 [持符](production/proof/phone-ja.jpg)、[劍指](production/proof/phone-ja-bolt.jpg) 和 [聚火](production/proof/phone-ja-fire.jpg)。
- 同一局答對三題時的日文橫屏畫面　[鎮魂符](production/proof/phone-cast-seal.jpg)　[天雷](production/proof/phone-cast-bolt.jpg)　[業火](production/proof/phone-cast-fire.jpg)
- [第二章設計與日語試音](production/02/README.md)　[製作設定集](production/nightseal-design.pdf)　[概念圖與取景資料](production/concepts/README.md)。[直接進入第二章](https://samwang0723.github.io/shibuya-nightseal/?v=52&chapter=2) 穿過兩道車門，進入一號車。查看 [回頭](production/proof/turn4k.jpg)、[撲擊](production/proof/rush4k.jpg) 和 [迎戰](production/proof/guard4k.jpg)。構圖稿未達原生 4K，與遊戲檔分開。
- 新素材規格見 [AGENTS.md](AGENTS.md)。從根目錄執行 `sh tools/ink.sh` 可重製手部圖集。執行 `python3 tools/hand-model.py` 可依手繪輪廓、指節位置及掌厚重建六組立體網格與手機握姿，需 Blender、ImageMagick、NumPy、SciPy。執行 `python3 tools/check-art.py` 以 ImageMagick 及 ffprobe 檢查新正式母版。尺寸檢查無法判斷原稿是否曾經放大。

## 玩法

- 第一章每局選 1 到 81 題，同一局不重抽相同算式。兩個因數皆為 2 到 10。
- 殭屍撲近時會出現四個答案，每次作答限時 10 秒。選好鎮魂符、天雷或業火，再選答案。答對自動結印，擊退一隻殭屍。
- 答錯或逾時，殭屍會揮爪並扣 25 點生命。攻擊結束後原題重新計時，已選過的錯誤選項保持停用。生命歸零會播放咬擊特寫。
- 全部答對才會開門。可自行走到月台，或按「自動前往」。移動或轉向即可接手。穿過商店，下樓沿地下街黃色導盲磚走到閘門。抵達月台後會自動登車。第一章結束時點「第二章・停電車廂」直接接續同一節列車。
- 第二章從三號車出發。煞停、斷電、紅燈亮起後，男主會拿出手機。等手電筒亮起，移動並轉向掃光，走到兩道車門前分別開門。接近一號車的紅衣女子時，她會回頭撲來。男主後退、收好手機並舉起雙手。
- 紅衣女子固定十題，每題 20 秒。兩因數各為 2 到 10，直接輸入乘積並確認。答錯或逾時扣 25 點，受擊完重答原題。死亡後可從一號車門外重試。集滿十印後列車恢復供電，駛向表參道。
- 含突然靠近的殭屍、閃光與音效。右上角可靜音或調整音樂與音效。

| 動作 | 桌面 | 手機橫放 |
| --- | --- | --- |
| 移動 | WASD，按住 Shift 跑步 | 左下搖桿，第三章推到底跑步 |
| 自動前進 | 第一章解封後、第三章按 E 啟動或停止 | 點選「自動前往」 |
| 視角 | 移動滑鼠或使用方向鍵 | 滑動畫面 |
| 選擇法術 | 第一章 1、2、3，第二章答題時 Q、W、E | 點選法術 |
| 第一章答題 | 依序按 Z、X、C、V 或點選 | 點選答案 |
| 第二章開門 | 靠近後按 E、Enter 或空白鍵 | 靠近後點開門 |
| 第二章答題 | 數字鍵或九宮格、退格鍵、Enter | 畫面數字鍵、退格、確認 |
| 直升機對話 | 空白鍵或 Enter 繼續，點「跳過對話」跳過整段 | 左下角跳過整段，右下角繼續 |
| 暫停 | Esc 或齒輪 | 右上角齒輪或轉直屏 |

## 第一章更新

- [商店外招牌](production/proof/midori4k.jpg)　[店內燈牌](production/proof/stairs4k.jpg)　[地下街](production/proof/shelter4k.jpg)　[車門隔板](production/proof/partition4k.jpg)　[側面握把](production/proof/bench4k.jpg)
- [殭屍抓擊](production/proof/strike4k.jpg)　[撲咬近景](production/proof/bite4k.jpg)　[Blender 手型與三具殭屍](production/01/README.md) 記錄模型、材質和重製方法。人物抓握使用 MPFB 手部網格。殭屍的袖子與掌紋採用新的原生 4096 × 4096 材質，燈牌則由字型輪廓輸出 4096 × 2732 圖集。

## 第二章角色製作

隔門後傳出母親的呼喚。「優太，別回話！」穿紅衣的紗月正要拉住弟弟，自己的手卻先動了起來。[黑爪](production/proof/claw4k.jpg)擦過手機光束。解開十道封印，才聽見她說出那個聲音的主人三年前就死了。[優太](production/proof/yuta4k.jpg)沒有出聲。他用[兩下敲擊](production/proof/tap4k.jpg)回答。表參道的月台上，小田接到兩名生還者。

[紗月的表情](production/concepts/satsuki-faces.png)、[服裝](production/concepts/satsuki-coat.png)與[優太造型](production/concepts/yuta.png)是研究稿。遊戲另有原生 4096 × 2732 材質用於紗月的臉和業火掌形。優太的臉與衣物分用兩張 4096 × 4096 材質。紗月的臉有張口和皺眉兩組變形。手部以 MPFB 的骨架烘焙伸指、勾指、抓握三個姿勢。頭髮、腰帶和衣襬使用分步彈簧運算。可編輯的 Blender 檔、母版來源與重製指令見 [製作說明](production/02/README.md)。[人體模型選材紀錄](production/02/sourcing.md) 說明不同授權和用途。

## 畫質

- 點右上齒輪可選自動、1080p、1440p 或 4K。16:9 橫向選 4K 時以 3840 × 2160 繪製，其他比例會保留視角，並在設定中顯示實際尺寸。手機預設自動調整，固定 4K 可能增加耗電量與掉幀。
- 手機自動畫質的長邊上限為 1600 像素。執行 `bash tools/mobile-mips.sh` 可從既有 4096 像素母版重建手機版 2048 像素貼圖。手機優先顯示基本材質，逐張載入細節。第三章站內保留五張高畫質圖集，到第二段樓梯才切換街景，出站後才建置轉角及載入車輛。WebGL 中斷時改用低解析度軟體繪圖。
- 桌面版先顯示故事和一般解析度素材。序章期間會載入街景和角色高畫質版本，並預取店內與車站素材。軟體繪圖最多保留六張高畫質圖集。WebGL 依各幕的角色和場景載入高畫質圖集，遠處用縮小的貼圖。下載失敗時仍可用一般版遊玩。
- 支援背景解碼的瀏覽器會在 Web Worker 分批處理貼圖。進入商店、走近樓梯及開始下樓時，依序準備車體、車廂地板及座位。其餘瀏覽器會分段處理。
- 雨雲環繞街道。車門及車窗能直接看到月台和軌道對面的路線圖。列車開動後，月台與隧道牆會從窗外滑過。
- 第一章舊版的 15 張圖集已重畫，最終寬度皆為 4096 像素。原畫寬度為 1254 至 2172 像素。製作時會將構圖放大、把另畫的三張臉對準模型，並用另外繪製的材質在輸出尺寸計算玻璃水滴、織紋、皮膚與石材的細節。每個人物只佔圖集的一部分。路面、燈光、雨和部分標示由程式生成。
- 玩家雙指會連續彎曲，紅繩跟隨指節。掌心與手腕分開旋轉。三種殭屍的手掌、五指、前臂和肘部各自建模。

## Local development

Serve the static game over HTTP. The shipped WebAssembly binary is ready to use.

```sh
python3 -m http.server 8080 --directory docs
```

Open [localhost](http://localhost:8080). Run the game and rendering tests with Node.js 22 or later.

```sh
node --test test.mjs
```

To recompile the renderer, run `sh build-renderer.sh` with Zig 0.12.0-dev.1286+cc394431a on PATH. The site uses local assets and stores the language, rendering profile, sound preferences and the last question count in the browser. No build server or API keys are needed.

The 15 high-detail atlases total about 35 MiB, in addition to the base assets. The art-src directory contains compressed working copies of the newly illustrated layers. To rebuild a set outside the game with a C++17 compiler and ImageMagick, run `sh tools/rebake.sh /tmp/nightseal-textures`. The published set was baked from the lossless paintings. Re-encoding the working copies can change pixels.

## Rendering and audio

- WebGL 2 batched geometry and a C/WebAssembly software fallback with a depth buffer, mirrored buildings, wet road distortion, bloom and a separate camera for the hands.
- Articulated character and first-person meshes with original image-generated texture atlases. The scene uses layered facades and distant scenery. No video or music from the reference walk is included.
- The music, rain, footsteps, creatures and magic are synthesized with the Web Audio API.
- Three.js r180 core provides scene graph and matrix operations. Its MIT license is in [docs/lib/LICENSE](docs/lib/LICENSE).
- [Iansui](https://github.com/ButTaiwan/iansui) is the primary typeface. Missing Simplified Chinese characters use a small subset of [LXGW WenKai](https://github.com/lxgw/LxgwWenKai). Both WOFF2 subsets are hosted locally under the SIL Open Font License 1.1. See [Iansui license](docs/fonts/OFL-Iansui.txt) and [WenKai license](docs/fonts/OFL-WenKai.txt).
- Gameplay text, accessibility labels, captions and route guidance are localized. The in-world shop art keeps Japanese product labels.
- The visible canvas receives a completed frame after the offscreen renderer adapts its resolution. The game pauses when the screen turns portrait or the page goes into the background.
