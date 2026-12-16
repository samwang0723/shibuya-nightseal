# 第五章　上野東照宮

第 4 章撤離後選「第五章・上野東照宮」，或開啟 `?chapter=5&v=43`。按「降落上野」啟用音訊。過場依日語長度自動推進，可按繼續、Enter 或空白鍵。點擊答案或按 1–4、數字鍵盤 1–4、Z X C V。17 句日語配四種字幕，國語練習一律使用繁體中文和注音。每次從 30 題抽六題，前後三題分別為言靈、般若掌。答錯保留題目，答對播放命中動作。最後一鏡為離開上野。

## v43　下機與參道

男主從座位起身，轉到艙門，踩過兩層踏板才走向參道。登機與下機共用第四至六章的踏板位置、鞋底尺寸和座椅座標。參道上的步伐以走過的距離計算。住持向前一步，收腳站定後接第一句對話。

## v42 雙手光照

言靈與般若掌沿用原本的 4096 × 4096 貼圖。雙手都使用右手的暖色補光，左手依模型左右側鏡射主光方向。手指越過畫面中央時不會變色。執行 `python3 tools/shoot-ueno.py gesture palms` 可檢查無光效畫面中兩手的平均膚色。

## v41 施法鏡頭

第五章的木人與第六章的敵人共用[兩種施法動畫](../../docs/ueno/hands.js)。[言靈](../../docs/ueno/shockwave.js)在 1.32 秒命中。三道翠綠震波從食指傳向敵人，WebGL 會在波面前後折射背景。國字仍用在題目與選項，施法時不再載入字形。

[金色巨掌](../../docs/ueno/palm-flight.js)共用 Marked Hands 的右手網格、法線和原始 4096 × 4096 貼圖，從手腕開始取面。掌心在 0.685 秒抵達目標。[著色器](../../docs/gpu.js)用手掌局部座標畫出金色掌紋、輪廓與蓮花。軟體渲染沿用立體手模、金色染光和粒子。兩式的國語題庫、出手時間、傷害與音效時點維持原設定。

## 製作紀錄

- `production/concepts/ueno` 是構圖研究。這些檔案未載入遊戲，也未用作貼圖。依據上野東照宮唐門參考與雨夜構圖，實際場景在 `docs/ueno/shrine.js` 組建。場地、降落與角色均屬故事設定。
- `node tools/ueno.cjs INPUT.jpg` 需要 @napi-rs/canvas 與 ImageMagick。輸入為 Basile Morin 於 Wikimedia Commons 提供的 4462 × 3570 唐門照片。由原始尺寸縮小至 4096 × 3277 進行逐像素夜間打光，分為屋簷、斗拱、圓柱、門扇和牆體的 UV 區域。唐門照片的衍生版本沿用 CC BY-SA 4.0，連結見 `docs/ueno/credits.html`。遠景杉林在 4096 × 2304 畫布繪製，檜木、格窗、銅件在 4096 × 4096 畫布繪製。濕石板由第四章 Poly Haven CC0 4096 方形水泥掃描製作。水面使用場景反射緩衝區，光暈與落雨是即時效果。
- `python tools/abbot.py INPUT.glb` 讀取 Golden Stillness 的原始 4096 方形材質與 52 骨架，每秒 30 格，保留步行、鞠躬、傾聽、轉身四個動作。男主沿用序章演出骨架、第一章的原始貼圖與第四章登機路徑。七號機為第四章共用模型，窗外貼圖依地點更換。杉木樹冠採用分層枝葉，葉片沿用第三章的 grove。
- `blender -b --disable-autoexec INPUT.blend -P tools/ueno-hands.py -- kotodama` 用 Arcane Gesture，`prajna` 用 Marked Hands。兩個檔案都讀取原始 4096 方形底色，分開操作左右手的位移及姿勢，輸出 THR1 網格。般若掌先對整組網格繞 Z 軸轉半圈，保留拇指方向、墨印、袖口。兩種手印都沒有重新繪製手指。角色與手模來源檔不收入網站。
- 使用 VOICEVOX Core 0.17.1。先用 `python tools/cast-voices.py MODEL_DIR` 生成男主（VOICEVOX:玄野武宏）、優太、小田、住持（VOICEVOX Nemo 男声1、3、2），再用 `python tools/satsuki-voice.py MODEL_DIR` 生成紗月（VOICEVOX:暁記ミタマ）。執行 `python tools/voice05.py` 依實際音檔長度與 `production/05/lines.tsv` 生成第五章對白時序。字體取自芫荽，使用 `python tools/ueno-font.py Iansui-Regular.ttf` 建立子集。
- `docs/art/chapter05` 是正式貼圖。手機依分鏡串流 2048 版，標準版採 1024。畫質可在設定中更改。只載入第五章及必要的舊章素材。桌機 WebGL 可載入全部 11 張高解析度貼圖。
- `python tools/shoot-ueno.py` 在場景所需的高解析度材質就緒後，以 3840 × 2160 呈現每個鏡頭，直接輸出遊戲畫布與無光效手印。可選填鏡頭名稱，圖集位於 `docs/ueno/index.html`。圖集不參與遊戲場景貼圖或預載。
- 驗證使用 `node --test test.mjs`、`python tools/check-art.py`、`python tools/check-ueno.py OUTPUT`。Chromium 測試以 Playwright 操作模擬橫向觸控，僅在本機測試時控制章節時鐘。CHROME 可指定本機執行檔。
