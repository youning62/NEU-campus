#!/bin/bash
# Photo-vs-game compares at the stored Mapillary poses (game vfov 70 = the reprojected pano view).
# usage: bash research/buildings/<slug>/compare.sh <slug> <build dir> <image file> [<image file> ...]
#   writes research/buildings/<slug>/compare/compare-<facade>-<id>.png (reference | game | 50 % blend)
set -e
SLUG=$1; DIR=$2; shift 2
S=.claude/skills/photo-to-model/scripts
OUTD=research/buildings/$SLUG/compare; mkdir -p "$OUTD"
TMP=${TMPDIR:-/tmp}/cmp-$SLUG; mkdir -p "$TMP"
for IMG in "$@"; do
  read -r ID FAC POSE <<<"$(python3 -I -c "
import json,sys
J=json.load(open('research/buildings/$SLUG/mapillary/mapillary.json'))
r=next(r for r in J['images'] if r['file']=='$IMG')
print(r['id'], r['facade'], r['shot'])")"
  node tools/shot.mjs "$TMP/$ID.png" "$POSE,70" 13 1280 720 --dir="$DIR" --exact | grep '"calls"' || true
  python3 -I $S/compare.py --ref "research/buildings/$SLUG/mapillary/$IMG" --game "$TMP/$ID.png" \
    --out "$OUTD/compare-f$FAC-$ID.png" --label "$SLUG f$FAC | Mapillary $ID, CC-BY-SA 4.0 | game pose $POSE,70 --exact"
done
