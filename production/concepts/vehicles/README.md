# 表參道棄車建模參考

每張為獨立單車的前側視圖，供生成 GLB。保留原始像素，未放大，不作正式貼圖。遊戲採用這四款車的 Meshy Blender 成品，放在第三章右轉後的街區。

|車款|遊戲車長（公尺）|
|---|---|
|[灰綠輕型高頂車](kei.png)|3.4|
|[黑色計程車](taxi.png)|4.43|
|[白色配送廂車](van.png)|3.79|
|[酒紅轎車](sedan.png)|4.79|

將四份 Meshy_AI_*_texture.blend 放在同一目錄，在專案根目錄執行下列指令，需 Blender 4.3 與 ImageMagick。

```sh
blender -b --disable-autoexec -t 3 --python-exit-code 1 -P tools/avenue-vehicles.py -- /path/to/uploads
```

工具從每台車抽出原生 4096 × 4096 的 sRGB 彩圖並轉成 WebP，另產生 512 × 512 載入用縮圖。兩級模型共用原 UV 裁片和同一張貼圖，材質光澤由遊戲計算，未使用 2K 輔助圖。原有警車使用獨立的 sedan 資產，不經此流程。
