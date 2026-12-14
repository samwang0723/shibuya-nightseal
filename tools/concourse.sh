#!/usr/bin/env bash
# Run from the checkout. The argument is the Poly Haven scan cache.
set -eu
root=$PWD
cd "$1"
for name in long_white_tiles grey_tiles terrazzo_tiles; do
  test "$(magick identify -format '%wx%h' "$name-Diffuse.jpg")" = 4096x4096
  magick "$name-Diffuse.jpg" -depth 8 "rgb:$name.rgb"
done
g++ -O3 -ffast-math -fopenmp "$root/tools/concourse.cpp" -o concourse
./concourse >hall.rgb
magick -size 4096x4096 -depth 8 rgb:hall.rgb -quality 95 "$root/docs/art/chapter03/hall.webp"
magick "$root/docs/art/chapter03/hall.webp" -resize 768x768 -quality 94 "$root/docs/art/hall.webp"
