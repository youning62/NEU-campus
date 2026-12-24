#!/usr/bin/env bash
# Phase-2 materials, one call per building (research/MATERIALS_PHASE2.md):
#   bash tools/blender/pbr/apply.sh <region> <slug> [apply.py options, e.g. --ao 2048]
# = Blender (UVs, AO bake, export) -> post.py (denoise AO, derive own-map normal/ORM) -> inject.mjs (gltfpack + KTX2)
# Writes assets/glb/<region>/<slug>.glb (the .blend is not modified). Work files: .agent/mat/<slug>/
set -euo pipefail
cd "$(dirname "$0")/../../.."
R=$1; S=$2; shift 2
W=.agent/mat/$S
blender -b "assets/blender/$R/$S.blend" --python tools/blender/pbr/apply.py -- --slug "$S" --work "$W" "$@" 2>&1 | grep -E '^\[pbr\]|Error|Traceback' || true
test -f "$W/$S.raw.glb" || { echo "apply.py failed"; exit 1; }
python3 -I tools/blender/pbr/post.py "$W"
node tools/blender/pbr/inject.mjs "$W" "assets/glb/$R/$S.glb"
