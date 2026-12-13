# 夜行｜澀谷封魔錄

[開始遊戲](https://samwang0723.github.io/shibuya-nightseal/)

末班車開走了。四名市民在雨中迎面奔來，從你身邊跑過。街道已經空了，前方卻還有踩水聲。

這是第一人稱 3D 乘法生存遊戲。點擊地球圖示，可選繁體中文、簡體中文、日本語或 English。手機請橫放，直向會顯示轉向提示。三幕序章可逐幕閱讀或直接跳過。

## 玩法

- 每局選 1 到 81 題，同一局不重抽相同算式。兩個因數皆為 2 到 10。
- 殭屍撲近時會出現四個答案，每次作答限時 10 秒。選好鎮魂符、天雷或業火，再選答案。答對自動結印，擊退一隻殭屍。
- 答錯或逾時，殭屍會揮爪並扣 25 點生命。攻擊結束後原題重新計時，已選過的錯誤選項保持停用。生命歸零會播放咬擊特寫。
- 全部答對才會開門。可自行走到月台，或按「自動前往」。移動或轉向即可接手。穿過商店，下樓沿地下街黃色導盲磚走到閘門。抵達月台後會自動登車，本章以「待續」結束。
- 含突然靠近的殭屍、閃光與音效。右上角可靜音或調整音樂與音效。

| 動作 | 桌面 | 手機橫放 |
| --- | --- | --- |
| 移動 | WASD | 左下搖桿 |
| 視角 | 拖曳或方向鍵左右 | 滑動畫面 |
| 選擇法術 | 1、2、3 或點選 | 點選法術 |
| 答題 | 依序按 Z、X、C、V 或點選 | 點選答案 |
| 暫停 | Esc 或齒輪 | 齒輪或轉直屏 |

## Local development

Serve the static game over HTTP. The shipped WebAssembly binary is ready to use.

```sh
python3 -m http.server 8080 --directory docs
```

Open [localhost](http://localhost:8080). Run the game and rendering tests with Node.js 22 or later.

```sh
node --test test.mjs
```

To recompile the renderer, run `sh build-renderer.sh` with Zig 0.12.0-dev.1286+cc394431a on PATH. The site uses local assets and stores the language, sound preferences and the last question count in the browser. No build server or API keys are needed.

## Rendering and audio

- Perspective-correct textured triangle rasterization in C/WebAssembly with a depth buffer, mirrored buildings, wet road distortion, bloom and a separate camera for the hands.
- Articulated character and first-person meshes with original image-generated texture atlases. The scene uses layered facades and distant scenery. No video or music from the reference walk is included.
- The music, rain, footsteps, creatures and magic are synthesized with the Web Audio API.
- Three.js r180 core provides scene graph and matrix operations. Its MIT license is in [docs/lib/LICENSE](docs/lib/LICENSE).
- [Iansui](https://github.com/ButTaiwan/iansui) is the primary typeface. Missing Simplified Chinese characters use a small subset of [LXGW WenKai](https://github.com/lxgw/LxgwWenKai). Both WOFF2 subsets are hosted locally under the SIL Open Font License 1.1. See [Iansui license](docs/fonts/OFL-Iansui.txt) and [WenKai license](docs/fonts/OFL-WenKai.txt).
- Gameplay text, accessibility labels, captions and route guidance are localized. The in-world shop art keeps Japanese product labels.
- The visible canvas receives a completed frame after the offscreen renderer adapts its resolution. The game pauses when the screen turns portrait or the page goes into the background.
