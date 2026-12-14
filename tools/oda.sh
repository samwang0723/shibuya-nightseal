#!/bin/sh
# Rasterise lettering from font outlines in the reserved part of the native sheet.
set -eu
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
g++ -O3 -ffast-math -fopenmp -std=c++17 tools/oda.cpp -o "$d/oda"
"$d/oda" >"$d/plate.ppm"
magick "$d/plate.ppm" -font Noto-Sans-CJK-JP-Bold -gravity NorthWest \
 -fill '#ced8d6' -pointsize 49 -annotate +3307+445 '警視庁' -annotate +3718+445 '小 田' \
 -fill '#1b2534' -draw 'rectangle 2050,1628 4094,1856' -fill '#f3ece0' -pointsize 145 -annotate +2110+1652 '警 視 庁' -annotate +3060+1652 '小 田' \
 -fill '#eff2e9' -draw 'rectangle 2052,1870 4093,2638' -fill '#9d70c8' -draw 'rectangle 2052,2398 4093,2488' \
 -fill '#18232e' -pointsize 265 -annotate +2620+1890 '表 参 道' -font Liberation-Sans-Bold -pointsize 117 -annotate +2720+2247 'Omote-sando' \
 -font Noto-Sans-CJK-JP-Bold -pointsize 88 -annotate +2130+2490 '渋谷' -annotate +3490+2499 '青山一丁目' \
 -stroke '#82579c' -strokewidth 24 -fill '#fdfbf5' -draw 'circle 2312,2138 2312,1984' \
 -stroke none -fill '#25293b' -font Liberation-Sans-Bold -pointsize 123 -annotate +2274+2009 'Z' -annotate +2244+2120 '02' -font Noto-Sans-CJK-JP-Bold \
 -fill '#e4e5d9' -draw 'roundrectangle 3700,1644 4072,1836 8,8' -fill '#183c39' -pointsize 54 -annotate +3750+1642 '品川  800' -pointsize 113 -annotate +3734+1693 '12-08' \
 -fill '#ebedec' -font Liberation-Sans-Bold -pointsize 78 -annotate +2183+2641 'POLICE' "$d/letter.ppm"
magick "$d/letter.ppm" -quality 96 docs/art/chapter02/oda.webp
magick "$d/letter.ppm" -resize '720x480!' -quality 92 docs/art/oda.webp
