#!/bin/sh
# Optional offline atlas build. From the repository root run
# sh tools/rebake.sh /path/to/new-output
set -eu
dest=${1:?Provide an output directory}
mkdir -p "$dest/4k"
dest=$(cd "$dest" && pwd)
root=$(pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
c++ -std=c++17 -O3 -ffast-math tools/bake.cpp -o "$work/bake"
for file in art-src/*.webp; do
  name=$(basename "$file" .webp)
  convert "$file" -depth 8 "$work/$name.ppm"
done
sh tools/ink.sh "$dest"
c++ -std=c++17 -O3 tools/weave.cpp -o "$work/weave"
"$work/weave" claw > "$work/palm.ppm"
magick "$work/palm.ppm" -quality 93 "$dest/4k/claw.webp"
magick "$work/palm.ppm" -resize 768x768! -quality 92 "$dest/claw.webp"
cd "$work"
for name in creatures evacuees store distance aisle arcade surfaces train depot car spells sky vinyl; do
  size=$(identify -format "%wx%h" "$root/docs/art/$name.webp")
  ./bake "$name" > rendered.ppm
  convert rendered.ppm -quality 93 -define webp:method=4 "$dest/4k/$name.webp"
  convert rendered.ppm -resize "$size!" -quality 94 "$dest/$name.webp"
done
