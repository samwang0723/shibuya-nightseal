#!/bin/sh
# Six original transparent paintings, native pixel sizes, no interpolation on
# the full atlas. The fire poses are packed a quarter turn to fit the UV slot.
set -eu
target=${1:-docs/art}
mkdir -p "$target/4k"
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
src=art-src/mudra
test "$(magick identify -format '%wx%h' "$src/seal.png")" = '911x1727'
for k in right clasp release cupL cupR; do
  test "$(magick identify -format '%wx%h' "$src/$k.png")" = '887x1774'
done
magick -size 4096x2732 xc:none \
 "$src/seal.png" -geometry +16+12 -composite \
 "$src/right.png" -geometry +960+12 -composite \
 "$src/clasp.png" -geometry +1880+12 -composite \
 "$src/release.png" -geometry +2800+12 -composite \
 \( "$src/cupL.png" -rotate 90 \) -geometry +16+1820 -composite \
 \( "$src/cupR.png" -rotate 90 \) -geometry +1880+1820 -composite "$stage/mudra.miff"
# The existing WASM/GPU material pipeline shares the same green-key decoder.
for scale in 1 2; do
  if [ "$scale" = 1 ]; then
    set -- ; dest="$target/4k"
  else
    set -- -resize '1536x1024!' ; dest="$target"
  fi
  magick "$stage/mudra.miff" "$@" -channel A -threshold 50% +channel \
    -background '#00ff00' -alpha remove -alpha off -quality 96 \
    -define webp:use-sharp-yuv=true "$dest/mudra.webp"
done
