#!/bin/bash
# Repair r4 (2026-12-25): rebuild assets/blender/core/site-snell-curry-court.blend + .glb from the r4 generator.
#  1. gen_geom.py (r4: flat Snell-side plaza at Y0, Curry low zone -1.44 at final heights, BPDA curved stair + landing to
#     the canopy door, 10-riser stair, island-walk / Snell-walk ramps) 2. court_delta3.py 3. gen_blend.py without plants
#  4. court_warp4.py 5. court_plants_r4.py (previous blend's plants re-seated on the new mulch) 6. clipfix case 6 pass 7. GLB
# usage (repo root): bash research/buildings/site-terrain/court_r4_build.sh <previous court.blend>
set -e
OLD=$1; T=$(mktemp -d); mkdir -p .agent/scc
python3 -I research/buildings/snell-curry-court/gen_geom.py > $T/log0 2>&1
python3 -I research/buildings/site-terrain/court_delta3.py >> $T/log0 2>&1
SCC_NO_PLANTS=1 SCC_OUT=$T/court.blend blender -b --python research/buildings/snell-curry-court/gen_blend.py > $T/log1 2>&1
blender -b $T/court.blend --python research/buildings/site-terrain/court_warp4.py > $T/log2 2>&1
blender -b $T/court.blend --python research/buildings/site-terrain/court_plants_r4.py -- $OLD > $T/log3 2>&1
# r5 round 4: clipfix corridor-beds pass dropped (it cut NB1 / HB soil, raised over the corridor link now; court-25)  #blender -b $T/court.blend --python .agent/clipfix/scripts/clipreg.py -- .agent/clipfix/regions/corridor-beds.json --only court_bed_mulch,court_granite_steps_curbs_caps_boulders,court_liriope_groundcover,court_glacial_boulders,court_lamp_globes_bollard_heads_string_lights,court_rails_lamps_bollards_bins --y0 -1.6 --y1 0.6 --save > $T/log4 2>&1
if grep -l Traceback $T/log*; then echo FAILED $T; exit 1; fi
cp $T/court.blend assets/blender/core/site-snell-curry-court.blend
blender -b assets/blender/core/site-snell-curry-court.blend --python tools/blender/blend2glb.py -- assets/glb/core/site-snell-curry-court.glb > $T/log5 2>&1
grep -h "court_warp\|court_plants\|added\|SAVED\|Error\|error\|grid" $T/log* | head -40
echo "logs in $T"
