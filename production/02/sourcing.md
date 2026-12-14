# 人體模型選材紀錄

這個版本使用 Blender 4.3.2 與 [MPFB 2.0.18](https://github.com/makehumancommunity/mpfb2/tree/0bf1118c5918b60c6f86c7ad7f05fa3cf1012613)。第一人稱優先保留原畫中的指尖、紅線、護腕和符紙接觸位置。小田、紗月和優太使用各自的 MPFB 手部資料，殭屍保留原有的低面數版本。

小田的服裝取自 [MakeHuman Suits 01](https://static.makehumancommunity.org/assets/assetpacks/suits01.html) 的 toigo_male_suit_tie_and_jacket，作者 MRT，檔頭授權為 CC0。[下載來源](https://files.makehumancommunity.org/asset_packs/suits01/suits01_cc0.zip)。軀幹、手臂與褲管依遊戲骨架重配權重，另製制服貼圖。

| 選項 | 本案評估 |
| --- | --- |
| [MPFB](https://static.makehumancommunity.org/mpfb/about.html) | 已測預設 163 骨骨架。每手 15 節指骨。分別轉動下顎、單側唇部與眼周控制，確認網格有實際變形。遊戲使用手部變形，紅衣女子的臉另行建模。 |
| [Human Generator](https://humgen3d.com/pricing) | 商業版可製作遊戲。原始模型及材質的分享受限，本次沒有採用。 |
| [CGTrader 男性雙手](https://www.cgtrader.com/3d-models/character/man/male-hands-rigged) | 作者列出 Blender 骨架、glTF、FBX 與五張 4096 × 4096 的 PBR 貼圖。可比較骨架活動度，實際握符仍需製作專用手勢。 |
| [CGTrader 女角頭部](https://www.cgtrader.com/free-3d-models/character/woman/realistic-female-asian-head-low-poly-3d-model) | 描述列出 UV、OBJ、FBX 和 4K 貼圖，未確認可控制眼皮與下顎的表情骨架。 |
| [CGTrader 全身角色 Koharu](https://www.cgtrader.com/3d-models/character/woman/realistic-asian-female-3d-character-game-ready) | 作者列出骨架、Blender 和 PBR。未確認每張貼圖的原始解析度。 |
| [Free3D 手部](https://free3d.com/3d-model/rigged-hands-28855.html) | 有骨架，列出 2048 像素貼圖與個人使用限制。 |
| [Free3D 女性頭部](https://free3d.com/3d-model/realistic-female-head-3d-model-1712.html) | 有 Blender 檔，未附骨架。未確認 4K 來源。 |
| [Free3D 男性全身](https://free3d.com/3d-model/rigged-male-human-442626.html) | 有 Blender 骨架，缺少材質貼圖和 UV，列為個人使用。 |

[MakeHuman 官方授權說明](https://static.makehumancommunity.org/mpfb/faq/use_in_closed_source.html) 將核心網格、變形及皮膚列為 CC0。外掛程式與外部服裝、髮型另有授權。市集候選僅核對公開商品資料，未購買或匯入檔案。公開倉庫也能直接下載素材，因此還要分別核對 [CGTrader 的成品散布條款](https://help.cgtrader.com/hc/en-us/articles/360015124437-Royalty-Free-License) 和單一商品條款。

## 動態處理

握符時指腹必須貼住符面，傷害也必須在固定的動作時間結算。這些動作用手指關節、接觸點約束與動作曲線控制。車廂內的頭髮、衣襬和腰帶用有阻尼的角度彈簧。碰撞限制角色可走的寬度和門片開啟進度。尚未加入通用剛體引擎。

## Meshy 試作與比較方式

本版保留 Blender 和 MPFB 模型。以下是替換測試的建議，尚未將角色送到 Meshy。

| 候選部位 | 試作方式 | 遊戲裡的驗收鏡頭 |
| --- | --- | --- |
| 第一章白襯衫殭屍 | 先做一個。用同一角色的正面、側面、背面和斜側面，中性 A 姿勢，手指分開。保留獨立下顎與手部接點。 | 濕街側光下轉身、左右抓擊、貼近鏡頭咬合。檢查腋下、袖口、指縫、牙齒及頸部。 |
| 紅衣女子 | 取身體和紅外套作為造型參考。回到 Blender 重整肩、髖和膝的拓撲，保留現有眉眼、下顎變形及獨立髮束、衣襬和腰帶。 | [蹲伏](../proof/encounter4k.jpg)、[回頭](../proof/turn4k.jpg)、[撲擊](../proof/rush4k.jpg)。確認頭髮不遮住轉頭時的眼神，衣襬不穿過膝蓋。 |
| 第一人稱雙手 | 維持現有手指關節、護腕、印記和符面接觸控制。若日後試用生成網格，只取皮膚表面細節，對位後另做烘焙。 | [按符](../proof/paper4k.jpg)、[雙五雷指](../proof/bolt4k.jpg)、[尾火虎](../proof/fire4k.jpg)、[握手機](../proof/torch4k.jpg)。逐幀檢查指尖落點和收放時的手掌厚度。 |

[多視圖建模](https://docs.meshy.ai/en/webapp/image-to-3d)可用於不同角度的輪廓比對。[指骨選項](https://docs.meshy.ai/en/api/rigging)適用於雙足角色，清楚分開的手指有利於自動辨識。臉部表情仍須[另做控制](https://docs.meshy.ai/en/webapp/guides/3d-model/rigging)。

[幾何解析度和貼圖解析度](https://docs.meshy.ai/en/api/v2/image-to-3d)要分開記錄。試作時保留來源、模型版本、原始下載檔和每個材質通道的製作方式。來源若無法確定是否經過放大，僅用作造型參考，正式貼圖重新在 4096 × 4096 上製作。對照同一台手機、相同視角和畫質的下載量、首次顯示時間、記憶體與慢幀，確認近景和動作有改善再替換。
