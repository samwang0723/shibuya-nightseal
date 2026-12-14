# 小田白模

[手機立體預覽](https://samwang0723.github.io/shibuya-nightseal/oda/?v=13)　[4K 實拍](https://samwang0723.github.io/shibuya-nightseal/oda/?v=13#photos)

白模取自遊戲站姿。GLB 有 12 個網格、157,828 個三角面。ZIP 只壓縮同一個 GLB。兩份都是靜態檢視檔，未包含貼圖或動畫骨架。關節和表情由遊戲驅動，請參閱[第二章製作紀錄](../02/README.md)。

## 重製與驗證

在專案根目錄使用 Node、Blender 4.3.2。檢查程式將 GLB 壓成 ZIP，解壓後逐位元組核對，再重新匯入 Blender。檢視頁另有瀏覽器直接拍攝的 2160 × 3840 直幅截圖。

```sh
node tools/oda-frame.mjs /tmp/oda.json
blender -b --python-exit-code 1 -P tools/oda-study.py -- /tmp/oda.json production/oda-review save head hand full brim bust wire
blender -b --python-exit-code 1 -P tools/check-oda.py -- production/oda-review
cp production/oda-review/oda-clay.glb production/oda-review/Oda-White-Model.zip docs/oda/
```
