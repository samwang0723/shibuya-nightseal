#!/bin/sh
# Rasterise lettering from font outlines in the reserved part of the native sheet.
set -eu
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
g++ -O3 -ffast-math -fopenmp -std=c++17 tools/oda.cpp -o "$d/oda"
"$d/oda" >"$d/plate.ppm"
magick "$d/plate.ppm" -font "$1" -gravity NorthWest \
 -fill '#1b2534' -draw 'rectangle 2050,1628 4094,1856' -fill '#f3ece0' -pointsize 145 -annotate +2110+1652 '警 視 庁' -annotate +3060+1652 '小 田' \
 -fill '#eff2e9' -draw 'rectangle 2052,1870 4093,2638' -fill '#12846a' -draw 'rectangle 2052,2398 4093,2488' \
 -fill '#18232e' -pointsize 284 -annotate +2530+1890 '表 参 道' -pointsize 107 -annotate +2740+2247 'Omote-sando' \
 -pointsize 95 -annotate +2130+2499 '渋谷' -annotate +3490+2499 '青山一丁目' \
 -stroke '#82579c' -strokewidth 24 -fill '#fdfbf5' -draw 'circle 2312,2138 2312,1984' \
 -stroke none -fill '#25293b' -pointsize 112 -annotate +2208+2062 'Z02' \
 -fill '#e4e5d9' -draw 'roundrectangle 3700,1644 4072,1836 8,8' -fill '#183c39' -pointsize 54 -annotate +3750+1642 '品川  800' -pointsize 113 -annotate +3734+1693 '12-08' \
 -fill '#ebedec' -pointsize 89 -annotate +2183+2641 'POLICE' "$d/letter.ppm"
magick "$d/letter.ppm" -quality 96 docs/art/chapter02/oda.webp
magick "$d/letter.ppm" -resize '720x480!' -quality 92 docs/art/oda.webp
