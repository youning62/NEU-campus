#!/bin/bash
# Convert every exported module GLB (tools/export-glb.mjs output dir) into assets/blender/ .blend sources.
# usage: tools/blender/convert-all.sh .agent/glb-all   (skips buildings that already have a .blend)
set -e
IN=${1:-.agent/glb-all}
for d in "$IN"/b/* "$IN"/shopblocks; do
  [ -d "$d" ] || continue
  region=$(basename "$d"); args=()
  for g in "$d"/*.glb; do
    slug=$(basename "$g" .glb); dst=assets/blender/$region/$slug.blend
    [ -f "$dst" ] || args+=("$g" "$dst")
  done
  [ ${#args[@]} -gt 0 ] && blender -b --python tools/blender/glb2blend.py -- "${args[@]}" 2>&1 | grep -E "^WROTE|Error" &
done
wait
