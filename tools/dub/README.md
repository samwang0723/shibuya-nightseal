# 角色配音

四種字幕共用三套錄音，每套 84 句。繁中與簡中共用 docs/voice/zh-Hans，切換繁簡不會重播、重新解碼或改變進度。英文位於 docs/voice/en，日文位於 docs/voice。舊版繁中檔留供舊連結使用。

## 中文演出

v50 的 84 句中文台詞全部使用 [Qwen3-TTS 1.7B CustomVoice](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice) 預先合成。遊戲只下載各章的 MP3。以 `docs/voice/zh-Hans` 的成片為準，重新生成的語氣和停頓會有差異。

| 角色 | 句數 | 聲線 | 演出 |
| --- | ---: | --- | --- |
| 男主 | 25 | Aiden，B1 | 三十多歲，說話沉穩克制，關心小田時放輕尾音 |
| 小田 | 25 | Uncle_Fu | 中低音，指令簡短，失去體力時呼吸急促 |
| 紗月 | 4 | Vivian | 叫住優太時急切，回想母親時壓住哭腔 |
| 師父 | 7 | Ryan | 六本木試探徒弟時壓低聲音，警告時貼近耳語 |
| 住持覺光 | 9 | Uncle_Fu | 年長、溫厚，教學時節奏清楚，談到回家時語氣放軟 |
| 優太 | 2 | Vivian | 剛回過神，輕聲叫媽媽和姊姊 |
| 母親的聲音 | 1 | Serena | 誘導優太回話，帶短回聲 |
| 童聲 | 1 | Ono_Anna | 遠處傳來的乘法提問 |
| 避難所和列車廣播 | 4 | Serena | 緊急疏散和報站，保留廣播音色 |
| 院方 | 2 | Vivian | 電話中低聲交代疫苗位置和警告 |
| 市民 | 4 | Ryan、Serena、Eric、Vivian | 澀谷一聲急喊，醫院三人陸續恢復意識 |

v50 沿用 v49 五位主要角色的聲線。第四章小田的「七號機準備降落。跟緊我！」後半句選用第六章同一角色的「跟緊我」，接在原句的停頓處。優太是紗月的弟弟，與男主分開配音。廣播與電話使用不同的頻寬，母親和童聲加入短回聲。

錄製時依 `takes.txt` 和 `production/06/lines.txt` 的角色與鏡頭秒數逐句檢查。保留現場換氣，優先縮短過長空白，再微調節奏。對白以單聲道 44.1 kHz、160 kbps MP3 發布，音量以 −19 LUFS 為基準，耳語略低。換檔時同步更新語音版本和入口頁的語系模組，並在試聽頁確認字幕、聲音和對應角色。

## 舊版中文試聽

第一至五章使用 takes.txt 的簡中讀音欄，空白時沿用共通讀音。第六章使用 production/06/lines.txt。direction.txt 每行指定一句的代號、每段語氣、段落間停頓毫秒數與重音詞。用 ~ 分段，語氣用 / 分隔。mandarin.py 的 script() 另標幾處對話斷句。

發音時長由模型預測，按角色、情緒與重點音節調整。較慢的音高曲線疊在字調上，送入聲碼器合成。輸出前調整音量、收尾、無線電頻寬與空間殘響，保留分鏡時間。合成有些微隨機差異，請試聽再採用。

準備 [Kokoro 82M v1.0 ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) 的 onnx/model.onnx，存為 /tmp/kokoro/model.onnx。將該版 voices 目錄放在同一層，並把[原版模型](https://huggingface.co/hexgrad/Kokoro-82M)的 config.json 存為 /tmp/kokoro/conf.json。中文用完整精度模型，英文另需 model_quantized.onnx。環境使用 Python、NumPy、SciPy、ONNX、ONNX Runtime、Misaki 0.9.4（含中文依賴）和 FFmpeg，瀏覽器驗證另需 Playwright Chromium。

第一行會在 `production/auditions/kokoro` 產生六章的舊版試音。第二行將指定台詞輸出到獨立目錄。舊版合成器禁止覆寫 `docs/voice` 內的正式錄音。

```sh
python tools/dub/mandarin.py /tmp/kokoro
python tools/dub/mandarin.py /tmp/kokoro hShow hTruth hFirst --out /tmp/audition
```

## 其他語言與驗證

舊版 render.py 和 tools/hospital/dub.py 的兩種中文參數都轉給共用的舊版試音流程。英文兩個章節範圍分開執行。日語角色見 tools/cast-voices.py、tools/satsuki-voice.py 與 tools/voice04.py。

```sh
python tools/dub/render.py /tmp/kokoro en
python tools/hospital/dub.py /tmp/kokoro en
python tools/dub/check.py
node tools/check-cast.mjs
```

瀏覽器驗證四種語系的解碼、時長、字幕切換、暫停與嘴型。模型測試會檢查半身與全身說話後都能回到原本的表情。新增男主出鏡台詞時，一併核對 docs/sound.js 的 heroCues 與 check.py 中的出鏡清單，避免把無線電仿聲算進去。
