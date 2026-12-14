#!/usr/bin/env bash
# Serve the first mip directly so mobile clients never decode the full master.
set -eu
cd "$(dirname "$0")/../docs/art"
mkdir -p mobile
for master in 4k/{aisle,arcade,car,claw,depot,distance,evacuees,mudra,store,surfaces,train,vinyl}.webp \
 chapter01/{hero,infected-*}.webp chapter01/thunder.jpg chapter02/{cast,lock,oda,officer,passenger,satsuki}.webp chapter03/{grove,hall,keyaki,paving,sedan,showcase}.webp; do
  name=${master##*/}
  magick "$master" -resize '2048x2048>' -quality 90 "mobile/${name%.*}.webp"
done
