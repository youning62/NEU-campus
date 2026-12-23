#!/usr/bin/env python3
"""Fetch one Mapillary panorama by id and re-project it toward a target point with the game camera, storing the
pose (shot string) next to it. Used for the Krentzman Quad facade refs that mapillary.json doesn't list.
usage: python3 -I research/buildings/richards-hall/fetch_pose.py <id> <tx> <tz> [ty] [out_dir]
"""
import json, math, os, sys, urllib.request
import numpy as np, cv2
S = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '.claude', 'skills', 'photo-to-model', 'scripts')
sys.path.insert(0, os.path.abspath(S))
from common import UA, ll2game
from fetch_mapillary import jget, GRAPH, FIELDS, pano_to_persp_R, persp_pose, GAME_VFOV, OUT_W, OUT_H

iid, tx, tz = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
ty = float(sys.argv[4]) if len(sys.argv) > 4 else 8.0
od = sys.argv[5] if len(sys.argv) > 5 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'refs')
im = jget(f"{GRAPH}/{iid}?fields={FIELDS}")
geo = (im.get('computed_geometry') or im.get('geometry'))['coordinates']
cx, cz = ll2game(geo[1], geo[0])
cam_y = 2.3 if im.get('is_pano') else 1.7
dx, dz = tx - cx, tz - cz
bearing = (math.degrees(math.atan2(dx, -dz)) + 360) % 360
pitch = math.degrees(math.atan2(ty - cam_y, math.hypot(dx, dz)))
data = urllib.request.urlopen(urllib.request.Request(im['thumb_2048_url'], headers={'User-Agent': UA}), timeout=90).read()
img = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
if not im.get('is_pano'):
    sys.exit('not a panorama')
img = pano_to_persp_R(img, im['computed_rotation'], bearing, pitch)
yaw = (360 - bearing) % 360
shot = f"{cx:.2f},{cam_y},{cz:.2f},{yaw:.1f},{pitch:.1f}"
os.makedirs(od, exist_ok=True)
name = f"pose_{iid}.jpg"
cv2.imwrite(os.path.join(od, name), img, [cv2.IMWRITE_JPEG_QUALITY, 90])
json.dump(dict(id=iid, shot=shot, x=cx, z=cz, captured=im['captured_at']), open(os.path.join(od, f"pose_{iid}.json"), 'w'))
print(name, shot)
