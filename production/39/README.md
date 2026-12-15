# 夜行｜對話鏡頭與小田道具

兩項資產由專案作者於 2026-12-15 提供。原始 Blender 檔案保留在作者端，遊戲只載入經過減面的網格及材質。

| 來源 | 原始三角面 | 發布三角面 | SHA-256（原檔） |
| --- | ---: | ---: | --- |
| Stormbound Ronin 上半身 | 5,511,581 | 60,499 | 66ed5011c2e0f16c4678bce9dcd0a481876762f33fcc51a16984bb888c10e992 |
| 小田的手持道具 | 684,602 | 12,000 | 545a4f64e85f79636cdb4155c0c4aed8fb3525b76e1554d222e656e716646f8c |

兩個檔案均內嵌 4096 × 4096 的 sRGB 底色、4096 × 4096 的法線及 2048 × 2048 的材質通道。沿用遊戲的單張底色貼圖與即時頂點法線光照。行動版與基本材質由原始底色向下取樣。未將概念圖當成遊戲貼圖。

第一章沿用原 Shinobi 的行走動畫和全身模型。男主的近景沿用原骨架的頭部與胸部變換，嘴形維持原樣。小田沿用原有的手部動畫和角色動作。

## 重製

在專案根目錄執行下列命令。兩個參數分別指向作者提供的檔案。Blender 4.3.2 以背景模式讀取 4.4 專案，停用檔內腳本。

```sh
blender -b -Y "$HERO_BLEND" -P tools/close-cast.py -- ronin
blender -b -Y "$ODA_PROP_BLEND" -P tools/close-cast.py -- oda-prop
node tools/check-cast.mjs
node --test test.mjs
python3 tools/check-art.py
```

上半身使用兩個 UV 索引批次，兩者共用同一組表面頂點與法線。鏡頭切到近景時隱藏全身模型，保留站立時的鞋底高度校正。機艙與樓梯間切換時，手機釋放離開場景的高解析貼圖。小田的道具隨原有雙手動畫顯示，接電話與推門時隱藏。

## 檢查畫面

- [序章回望](../../docs/hero/close.jpg)
- [第四章機艙](../../docs/flight/reply4k.jpg)
- [第五章唐門](../../docs/ueno/hero4k.jpg)
- [第六章來電](../../docs/film/C6-ring-1.2.jpg)
- [第六章男主近景](../../docs/film/C6-hAsk-1.4.jpg)
- [小田的樓梯間側面](../../docs/film/C6-oda-portrait-2.jpg)
