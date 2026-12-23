#!/usr/bin/env python3
"""Fetch specific Mapillary images (CC-BY-SA 4.0) and, for panoramas, reproject them toward a game-space target.
usage: python3 -I fetch_ids.py <slug> <id>[:tx,tz[,pitch[,vfov]]] ...
  tx,tz = game point to aim at (default: image compass), pitch deg (+up), vfov deg (default 70).
Writes research/buildings/<slug>/mapillary/x_<id>[_n].jpg and appends poses to mapillary/extra.json
(token injected by the proxy: no auth header)."""
import json, math, os, sys, urllib.request
import numpy as np, cv2
S = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '.claude', 'skills', 'photo-to-model', 'scripts')
sys.path.insert(0, os.path.abspath(S))
from common import RESEARCH, UA, ll2game
import fetch_mapillary as FM

slug = sys.argv[1]
d = os.path.join(RESEARCH, 'buildings', slug, 'mapillary'); os.makedirs(d, exist_ok=True)
jf = os.path.join(d, 'extra.json')
rows = json.load(open(jf)) if os.path.exists(jf) else []
for n, arg in enumerate(sys.argv[2:]):
    iid, _, aim = arg.partition(':')
    im = FM.jget(f'{FM.GRAPH}/{iid}?fields={FM.FIELDS}')
    if not im: print('fail', iid); continue
    geo = (im.get('computed_geometry') or im.get('geometry'))['coordinates']
    cx, cz = ll2game(geo[1], geo[0])
    img = cv2.imdecode(np.frombuffer(urllib.request.urlopen(urllib.request.Request(im['thumb_2048_url'], headers={'User-Agent': UA}), timeout=90).read(), np.uint8), cv2.IMREAD_COLOR)
    pano = bool(im.get('is_pano'))
    a = [float(v) for v in aim.split(',')] if aim else []
    comp = im.get('computed_compass_angle', im.get('compass_angle'))
    bearing = (math.degrees(math.atan2(a[0] - cx, -(a[1] - cz))) + 360) % 360 if len(a) >= 2 else comp
    pitch = a[2] if len(a) >= 3 else 0.0
    vfov = a[3] if len(a) >= 4 else 70.0
    cam_y = 2.3 if pano else 1.7
    rec = dict(id=iid, captured=__import__('time').strftime('%Y-%m-%d', __import__('time').gmtime(im['captured_at'] / 1000)),
               is_pano=pano, x=round(cx, 2), z=round(cz, 2), cam_y=cam_y, license='CC-BY-SA 4.0, Mapillary contributors',
               url=f'https://www.mapillary.com/app/?pKey={iid}')
    if pano:
        img = FM.pano_to_persp_R(img, im['computed_rotation'], bearing, pitch, vfov=vfov) if im.get('computed_rotation') else FM.pano_to_persp(img, (bearing - comp + 540) % 360 - 180, pitch, vfov=vfov)
        rec.update(yaw=round((360 - bearing) % 360, 1), pitch=pitch, vfov=vfov)
    else:
        hd, pt = FM.persp_pose(im['computed_rotation']) if im.get('computed_rotation') else (comp, 0.0)
        cp = im.get('camera_parameters') or [0.8]; fn = cp[0] or 0.8
        hfov = 2 * math.degrees(math.atan(0.5 / fn))
        rec.update(yaw=round((360 - hd) % 360, 1), pitch=round(pt, 1), hfov=round(hfov, 1),
                   vfov=round(2 * math.degrees(math.atan(math.tan(math.radians(hfov / 2)) * img.shape[0] / img.shape[1])), 1))
    rec['shot'] = f"{rec['x']},{cam_y},{rec['z']},{rec['yaw']},{rec['pitch']},{rec['vfov']}"
    name = f'x_{iid}_{n}.jpg'; rec['file'] = name
    cv2.imwrite(os.path.join(d, name), img, [cv2.IMWRITE_JPEG_QUALITY, 90])
    rows = [r for r in rows if r['file'] != name] + [rec]
    print(name, rec['captured'], 'pano' if pano else 'persp', rec['shot'])
json.dump(rows, open(jf, 'w'), indent=1)
