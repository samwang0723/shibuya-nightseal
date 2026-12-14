# 五章原聲帶

樂譜和編曲寫在 compose.py。studio.py 負責合成低音、鼓聲與空間殘響，搭配 [Versilian Studios Chamber Orchestra 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) 的 CC0 單音取樣。samples.tsv 列出來源路徑和 SHA-256。瀏覽器只下載目前場景需要的成品。

在專案根目錄執行以下指令。製作用 Python、NumPy、SciPy、FFmpeg（含 libmp3lame）、ImageMagick 7。驗證用 Playwright Chromium。

```sh
python tools/score/fetch.py /tmp/nightseal-samples
OPENBLAS_NUM_THREADS=1 python tools/score/compose.py /tmp/nightseal-samples
python tools/score/booklet.py
python tools/check-music.py /tmp/nightseal-player
```

每首樂曲以完整小節循環，前後各保留 200 毫秒相鄰音訊，避開編碼邊界。修改拍速、拍號或小節數時，同步調整 docs/score.js。播放器封面由 booklet.py 讀取既有 4K 遊戲畫面產生，波形取自最終立體聲成品。字型子集由 font.py 配合 fontTools、Brotli、芫荽與霞鶩文楷製作。
