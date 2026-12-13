# 夜行｜澀谷封魔錄

[開始遊戲](https://samwang0723.github.io/shibuya-nightseal/)

雨夜的澀谷中心街，三種殭屍正朝你靠近。用九九乘法完成手印，闖過封鎖線，走進綠色招牌的商店，沿樓梯抵達地下鐵避難所。

## 玩法

- 每局選 1 到 81 題，同一局不重抽相同算式。兩個因數皆為 1 到 9。
- 殭屍撲近時會出現四個答案，思考不限時。選好鎮魂符、天雷或業火，再選答案。答對自動結印，擊退一隻殭屍。
- 答錯扣 25 點生命，繼續作答同一題。生命歸零則本局結束。
- 全部答對才會開門。可自行走到月台，或按「自動前往」。移動或轉向即可接手。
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

Open [localhost](http://localhost:8080). Run the rules and renderer tests with Node.js 22 or later.

```sh
node --test test.mjs
```

To recompile the renderer, run `sh build-renderer.sh` with Zig 0.12.0-dev.1286+cc394431a on PATH. The site uses local assets and stores sound preferences and the last question count in the browser. No build server or API keys are needed.

## Rendering and audio

- Perspective-correct textured triangle rasterization in C/WebAssembly with a depth buffer, mirrored buildings, wet road distortion, bloom and a separate camera for the hands.
- Articulated character and first-person meshes with original image-generated texture atlases. The scene uses layered facades and distant scenery. No video or music from the reference walk is included.
- The music, rain, footsteps, creatures and magic are synthesized with the Web Audio API.
- Three.js r180 core provides scene graph and matrix operations. Its MIT license is in [docs/lib/LICENSE](docs/lib/LICENSE).
