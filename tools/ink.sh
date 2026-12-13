#!/bin/sh
set -eu
target=${1:-docs/art}
mkdir -p "$target/4k"
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
c++ -std=c++17 -O3 -ffast-math tools/ink.cpp -o "$stage/ink"
"$stage/ink" > "$stage/master.ppm"
# Pack the unchanged V5 paper charm in unused space, pixel-for-pixel.
magick art-src/paper-v5.webp -crop 812x1720+2220+0 +repage "$stage/charm.ppm"
magick "$stage/master.ppm" "$stage/charm.ppm" -geometry +1670+0 -composite "$stage/atlas.ppm"
magick "$stage/atlas.ppm" -quality 95 "$target/4k/mudra.webp"
magick "$stage/atlas.ppm" -resize '1536x1024!' -quality 96 "$target/mudra.webp"
