#!/bin/sh
set -eu
zig cc -target wasm32-freestanding -c -mbulk-memory -O3 -nostdlib -ffast-math -o raster.o raster.c
zig build-lib -dynamic raster.o -target wasm32-freestanding -mcpu=mvp+bulk_memory -O ReleaseFast -fstrip -rdynamic --initial-memory=385875968 -femit-bin=docs/city.wasm
chmod 644 docs/city.wasm
