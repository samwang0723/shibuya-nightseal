#!/bin/sh
# From the project root, using Zig 0.13. This level never calls cache()
# or retains high-detail software textures in the five street slots.
set -eu
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
zig cc -target wasm32-freestanding -c -DHOSPITAL -mbulk-memory -O3 -nostdlib -ffast-math -o "$dir/raster.o" raster.c
zig build-exe -fno-entry "$dir/raster.o" -target wasm32-freestanding -mcpu=mvp+bulk_memory -O ReleaseFast -fstrip -rdynamic --initial-memory=201326592 -femit-bin=docs/hospital/scene.wasm
chmod 644 docs/hospital/scene.wasm
