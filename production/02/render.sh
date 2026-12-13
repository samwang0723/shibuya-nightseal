#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
c++ -std=c++17 -fopenmp -ffast-math -O3 production/02/blackout.cpp -o "$work/blackout"
"$work/blackout" | ffmpeg -y -v error -f rawvideo -pix_fmt rgb24 -s 3840x2160 -r 24 -i - -pix_fmt yuv420p -vcodec libx264 -threads 4 -preset veryfast -crf 17 "$work/blackout.mp4"
python3 production/02/score.py "$work/rail-score.wav"
mkdir -p docs/film
ffmpeg -v error -y -i "$work/blackout.mp4" -i "$work/rail-score.wav" -c:v libx264 -preset veryfast -threads 6 -crf 20 -maxrate 19M -bufsize 24M -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -shortest "$work/film.mp4"
python3 tools/check-art.py "$work/film.mp4"
mv "$work/film.mp4" docs/film/blackout.mp4
