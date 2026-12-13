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
cd "$work"
for name in creatures claw evacuees store distance aisle arcade surfaces train depot car spells sky vinyl; do
  size=$(identify -format "%wx%h" "$root/docs/art/$name.webp")
  ./bake "$name" > rendered.ppm
  convert rendered.ppm -quality 93 -define webp:method=4 "$dest/4k/$name.webp"
  convert rendered.ppm -resize "$size!" -quality 94 "$dest/$name.webp"
done
