#!/bin/bash
# Photo-vs-game compares at SOLVED camera poses (round 2): match/<stem>-pose.json from pose_fit.py
# (landmarks in match/<stem>-lm.json). Mapillary reprojections are 1280x720 at vfov 70 (hfov 102.27).
# usage: bash research/buildings/<slug>/compare.sh <slug> <build dir> <image file> [<image file> ...]
#   writes research/buildings/<slug>/compare/compare-f<facade>-<id>.png (reference | game | 50 % blend)
set -e
SLUG=$1; DIR=$2; shift 2
S=.claude/skills/photo-to-model/scripts
OUTD=research/buildings/$SLUG/compare; mkdir -p "$OUTD"
TMP=${TMPDIR:-/tmp}/cmp-$SLUG; mkdir -p "$TMP"
for IMG in "$@"; do
  STEM=$(echo "$IMG" | sed -E 's/^(f[0-9]+_[0-9]+)_.*/\1/')
  read -r ID FAC <<<"$(python3 -I -c "
import json
J=json.load(open('research/buildings/$SLUG/mapillary/mapillary.json'))
r=next(r for r in J['images'] if r['file']=='$IMG')
print(r['id'], r['facade'])")"
  P=research/buildings/$SLUG/match/$STEM-pose.json
  read -r POSE RMS <<<"$(python3 -I -c "import json;d=json.load(open('$P'));print(d['cam'], '%.2f' % (100*d['rms_px']/1280))")"
  node tools/shot.mjs "$TMP/$ID.png" "$POSE" 13 1280 720 --dir="$DIR" --exact | grep '"calls"' || true
  python3 -I $S/compare.py --ref "research/buildings/$SLUG/mapillary/$IMG" --game "$TMP/$ID.png" \
    --out "$OUTD/compare-f$FAC-$ID.png" --label "$SLUG f$FAC | Mapillary $ID, CC-BY-SA 4.0 | solved pose $POSE (rms $RMS %) --exact"
done
