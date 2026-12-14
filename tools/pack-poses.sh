#!/bin/sh
# Export the three individual views from each turnaround atlas at their
# original pixel coordinates. No resizing or alteration of the source art.
set -eu
cd "$(dirname "$0")/../production/concepts/turnarounds"
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
for name in tama rai master mio kai mudo; do
 case "$name" in
  tama|mio) x=454 ;;
  *) x=405 ;;
 esac
 for side in left rear right; do
  case "$side" in
   left) w=$x; offset=0 ;;
   rear) w=$((1774-2*x)); offset=$x ;;
   right) w=$x; offset=$((1774-x)) ;;
  esac
  magick "$name-views.png" -crop "${w}x887+${offset}+0" +repage "$name-$side.png"
 done
done
for pair in tama:Tamamo-no-Mae fox:Nine-tailed-fox rai:Takemikazuchi mio:Mio kai:Kakuko mudo:Mudo master:Master; do
 name=${pair%:*}
 char=${pair#*:}
 mkdir "$out/$char"
 cp "$name.png" "$out/$char/$char-front.png"
 for view in left rear right; do cp "$name-$view.png" "$out/$char/$char-$view.png"; done
done
cp README.md "$out/"
dest="$PWD/Nightseal-Model-References.zip"
(cd "$out" && zip -q -0 -r collection.zip README.md */)
mv "$out/collection.zip" "$dest"
unzip -tq "$dest"
