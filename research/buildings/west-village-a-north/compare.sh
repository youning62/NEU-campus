#!/bin/bash
# usage: compare.sh <slug> <build dir> <image file>...   (photo vs game, same pose, shot.mjs --exact, vfov 70)
# poses come from research/buildings/<slug>/mapillary/mapillary.json ('shot'); output -> research/buildings/<slug>/compare/
slug=$1; dir=$2; shift 2
S=.claude/skills/photo-to-model/scripts
mkdir -p research/buildings/$slug/compare .agent/$slug
for arg in "$@"; do
  # arg = image file, optionally :back:right:dyaw:dpitch  (pose nudge in metres / degrees: GPS error of the pano, 1-8 m)
  IFS=: read f back right dyaw dpit <<<"$arg"; back=${back:-0}; right=${right:-0}; dyaw=${dyaw:-0}; dpit=${dpit:-0}
  read id shot hfov pano vfov <<<$(python3 -I -c "
import json,sys; d=json.load(open('research/buildings/$slug/mapillary/mapillary.json'))
for r in d['images']:
  if r['file']=='$f': print(r['id'], r['shot'], r.get('hfov') or 0, int(bool(r.get('is_pano'))), r.get('vfov') or 70)")
  n=$(echo $shot | tr ',' ' ' | wc -w); [ $n -eq 5 ] && shot="$shot,$vfov"
  shot=$(python3 -I -c "
import math; x,y,z,yaw,pit,fov=[float(v) for v in '$shot'.split(',')]
fx,fz=-math.sin(math.radians(yaw)),-math.cos(math.radians(yaw)); rx,rz=-fz,fx
print(f'{x-fx*$back+rx*$right:.2f},{y},{z-fz*$back+rz*$right:.2f},{yaw+$dyaw:.1f},{pit+$dpit},{fov}')")
  out=.agent/$slug/game-$id.png
  node tools/shot.mjs $out "$shot" 13 1280 720 --dir=$dir --exact >/dev/null 2>&1
  extra=""; [ "$pano" = "0" ] && [ "$hfov" != "0" ] && extra="--ref-hfov $hfov"
  python3 -I $S/compare.py --ref research/buildings/$slug/mapillary/$f --game $out $extra \
    --out research/buildings/$slug/compare/compare-${f%%_*}-$id.png \
    --label "$slug ${f%%_*} | ref: Mapillary $id (CC-BY-SA 4.0) | game pose x,y,z,yaw,pitch,vfov = $shot (shot.mjs --exact)" | tail -1
done
