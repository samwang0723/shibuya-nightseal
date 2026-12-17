#!/bin/sh
# Usage: sh tools/bake-portraits.sh <original v53 docs directory>
set -eu
src="${1:?original docs directory required}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
g++ -O3 -std=c++17 -fopenmp -o "$tmp/portrait" tools/yuta-abbot-portrait.cpp
for name in passenger abbot; do
  case "$name" in
    passenger) old=0; chapter=chapter02; key=yuta-face ;;
    abbot) old=1; chapter=chapter05; key=abbot-face ;;
  esac
  dest="docs/art/$chapter/$key.webp"
  magick "$src/art/$chapter/$name.webp" -alpha off -depth 8 "RGB:$tmp/atlas"
  python3 - "$src" "$name" > "$tmp/mesh" <<'PY'
from pathlib import Path
import numpy as np, sys, runpy
root,name=sys.argv[1:]
scan=runpy.run_path('tools/face-detail.py')['read_mesh']
(p,f,uv,_),_=scan(name,(Path(root)/(name+'.bin')).read_bytes())
np.dstack([p[f,:3],uv]).astype('<f4').tofile(sys.stdout.buffer)
PY
  "$tmp/portrait" "$old" "$tmp/atlas" < "$tmp/mesh" > "$tmp/chart"
  magick -size 4096x4096 -depth 8 "RGB:$tmp/chart" -quality 95 "$dest"
  for res in 1024 2048; do
    dir=docs/art
    if [ "$res" = 2048 ]; then dir=docs/art/mobile; fi
    magick "$dest" -resize "$res" -quality 95 "$dir/$key.webp"
  done
done
