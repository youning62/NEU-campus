#!/bin/bash
# Terrain r3 (2026-12-25): rebuild assets/blender/core/site-snell-curry-court.blend + .glb from the r3 generator.
#  1. gen_geom.py (r3: curved stair / landing / ramp re-sited at the Curry canopy door, CB bed + cheek wall gone, no face at x 112.1)
#  2. court_delta2.py (basin field) 3. gen_blend.py without plants 4. court_warp3.py (warp + plinths + entrance flight)
#  5. court_plants_r3.py: the previous blend's treekit plants (with the clipfix moves) re-seated, hedge + spruce by the
#     Hayden rainbow stair deleted 6. clipfix case 6 bed-overlap pass (same command as .agent/clipfix/scripts) 7. GLB.
# usage (repo root): bash research/buildings/site-terrain/court_r3_build.sh <previous court.blend> <previous court-delta.json>
set -e
OLD=$1; D1=$2; T=$(mktemp -d); mkdir -p .agent/scc
python3 -I research/buildings/snell-curry-court/gen_geom.py
python3 -I research/buildings/site-terrain/court_delta2.py
SCC_NO_PLANTS=1 SCC_OUT=$T/court.blend blender -b --python research/buildings/snell-curry-court/gen_blend.py > $T/log1 2>&1
blender -b $T/court.blend --python research/buildings/site-terrain/court_warp3.py > $T/log2 2>&1
blender -b $T/court.blend --python research/buildings/site-terrain/court_plants_r3.py -- $OLD $D1 > $T/log3 2>&1
blender -b $T/court.blend --python .agent/clipfix/scripts/clipreg.py -- .agent/clipfix/regions/corridor-beds.json --only court_bed_mulch,court_granite_steps_curbs_caps_boulders,court_liriope_groundcover,court_glacial_boulders,court_lamp_globes_bollard_heads_string_lights,court_rails_lamps_bollards_bins --y0 -1.6 --y1 0.6 --save > $T/log4 2>&1
if grep -l Traceback $T/log*; then echo FAILED; exit 1; fi
cp $T/court.blend assets/blender/core/site-snell-curry-court.blend
blender -b assets/blender/core/site-snell-curry-court.blend --python tools/blender/blend2glb.py -- assets/glb/core/site-snell-curry-court.glb > $T/log5 2>&1
grep -h "court_warp\|court_plants_r3\|added\|SAVED\|Error\|error" $T/log* | head -40
echo "logs in $T"
