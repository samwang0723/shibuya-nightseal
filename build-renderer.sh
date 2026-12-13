#!/bin/sh
set -eu
zig cc -target wasm32-freestanding -c -mbulk-memory -O3 -nostdlib -ffast-math -o raster.o raster.c
zig build-lib -dynamic raster.o -target wasm32-freestanding -mcpu=mvp+bulk_memory -O ReleaseFast -fstrip -rdynamic --initial-memory=167772160 -femit-bin=docs/city.wasm
