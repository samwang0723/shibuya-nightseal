# 四語配音

遊戲從 docs/voice 載入預錄音檔。日語沿用原有位置，其他語系各有目錄。takes.txt 記錄錄音代號、角色、秒數上限、語速、兩套中文讀音與英語音標。中文聲調已按語境處理。分隔符號 ~ 表示分開演繹後再接合。序章手動翻頁的錄音以製作長度為準，玩家可隨時跳過。

中文與英文使用 [Kokoro 82M v1.0 ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) 的 model_quantized.onnx 與 voices 目錄下的角色音色。將 [原版模型](https://huggingface.co/hexgrad/Kokoro-82M) 的 config.json 存成同層的 conf.json。兩套中文分別指定台灣與中國大陸常用措辭、讀音和節奏。配音合成在製作時完成，不需要裝置上的語音套件。

紗月的繁中四句改用 [Kokoro v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) 的 zf_001。把這個模型的 config.json 存成 v1.1-zh/conf.json，在同一子目錄下放入 [ONNX 版](https://huggingface.co/onnx-community/Kokoro-82M-v1.1-zh-ONNX) 的 model_quantized.onnx 與 voices/zf_001.bin。takes.txt 的繁中欄用注音與聲調數字標記這四句，斜線標示分詞，實際語速見 render.py 的 satsuki_tw。其他角色和語言沿用原模型。

從專案根目錄執行。環境需要 Python、NumPy、SciPy、ONNX Runtime、Misaki 0.9.4（含中文依賴）、FFmpeg。最後一項驗證使用 Playwright Chromium。

```sh
python tools/dub/render.py /tmp/kokoro zh-Hant
python tools/dub/render.py /tmp/kokoro zh-Hans
python tools/dub/render.py /tmp/kokoro en
python tools/dub/check.py
```

語系後可加指定錄音代號。日語男主、小田、優太與住持見 tools/cast-voices.py，紗月見 tools/satsuki-voice.py。第四章師父使用 tools/voice04.py。新增台詞時須同步更新字幕、出場順序、鏡頭時限和音檔。語音切換使用該句已播放比例，音樂播放位置獨立保留。

Linux 上可用以下指令在隔離網路的環境中單獨重製紗月的繁中配音。合成模型會有細微的隨機差異，請聽過再決定採用哪一版。

```sh
unshare --user --map-current-user --net python tools/dub/render.py /tmp/kokoro zh-Hant protect brother me departed
python tools/dub/satsuki-preview.py
```
