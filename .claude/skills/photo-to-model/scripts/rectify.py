#!/usr/bin/env python3
"""Facade rectification: reference photo -> orthographic, metric facade image (default 40 px/m).

AUTO (Mapillary refs fetched by fetch_mapillary.py — pose known in game coords):
  python3 -I rectify.py --slug ell-hall --img f2_0_2401652343704737.jpg [--height 19.5] [--ppm 40] [--nudge dx,dz,dy]
  -> projects the facade quad (OSM facade a..b from mapillary.json, y = 0..height; height defaults to the BPDA
     height of the building at that facade) into the image with the stored camera, warps it.
MANUAL (any photo; you read the 4 facade corners off the image, e.g. by opening it and estimating pixels):
  python3 -I rectify.py --in photo.jpg --corners "x,y;x,y;x,y;x,y" --size 46.4,19.5 --out rect.jpg
  corners order: bottom-left, bottom-right, top-right, top-left (as seen in the photo); size = facade width,height m
Outputs <name>_rect.jpg (+ <name>_quad.jpg preview with the projected quad drawn: CHECK IT; if the quad is off
by a metre or two because of GPS error, re-run with --nudge (metres: shift camera east, south, up) or switch to
manual corners). The rectified image is W*ppm x H*ppm px, left = facade start a, right = b (looking at the facade).
"""
import json, math, os, sys
import numpy as np
import cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import RESEARCH


def game_cam_project(P, cam):
    """P: (N,3) game xyz. cam: {x,cam_y,z,yaw,pitch,vfov,W,H}. Returns (N,2) pixels (game/synthetic camera)."""
    b = math.radians((360 - cam['yaw']) % 360); p = math.radians(cam['pitch'])
    # game coords: x east, y up, z south. forward:
    f = np.array([math.sin(b) * math.cos(p), math.sin(p), -math.cos(b) * math.cos(p)])
    r = np.array([math.cos(b), 0.0, math.sin(b)])
    up = np.cross(r, f); up = -up if up[1] < 0 else up
    W, H = cam['W'], cam['H']
    fp = (H / 2) / math.tan(math.radians(cam['vfov'] / 2))
    d = P - np.array([cam['x'], cam['cam_y'], cam['z']])
    zc = d @ f
    return np.stack([W / 2 + fp * (d @ r) / zc, H / 2 - fp * (d @ up) / zc], 1), zc


def warp(img, quad_px, w_m, h_m, ppm):
    W, H = int(round(w_m * ppm)), int(round(h_m * ppm))
    dst = np.float32([[0, H], [W, H], [W, 0], [0, 0]])
    M = cv2.getPerspectiveTransform(np.float32(quad_px), dst)
    return cv2.warpPerspective(img, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT)


def bpda_facade_height(osm_id, A, B):
    """Max BPDA height (m above grade) of roof vertices within 4 m of facade line A-B, for models inside the
    OSM footprint. Falls back to the OSM height."""
    from common import load_index, load_osm, find_osm_building
    from bpda_terrain import load_terrain
    from shapely.geometry import Polygon, Point, LineString
    b = find_osm_building(load_osm(), osm_id)
    poly = Polygon(b['p']).buffer(2); line = LineString([A, B]); G = load_terrain(); best = None
    for e in load_index():
        if e['meta'].get('Status') not in ('Current', 'Complete', 'Approved Demo'):
            continue
        v0 = e['v']; bx0, bz0, bx1, bz1 = poly.bounds
        if v0[:, 0].max() < bx0 or v0[:, 0].min() > bx1 or v0[:, 2].max() < bz0 or v0[:, 2].min() > bz1:
            continue
        for v in v0:
            if line.distance(Point(v[0], v[2])) < 4 and poly.contains(Point(v[0], v[2])):
                hh = float(v[1] - G(v[0], v[2])); best = hh if best is None else max(best, hh)
    return best or b.get('h') or 15


def main():
    a = sys.argv
    g = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    ppm = float(g('--ppm', '40'))
    if '--corners' in a:
        img = cv2.imread(g('--in'))
        q = [list(map(float, c.split(','))) for c in g('--corners').split(';')]
        w_m, h_m = map(float, g('--size').split(','))
        out = warp(img, q, w_m, h_m, ppm)
        cv2.imwrite(g('--out'), out); print(g('--out'), out.shape); return
    d = os.path.join(RESEARCH, 'buildings', g('--slug'), 'mapillary')
    J = json.load(open(os.path.join(d, 'mapillary.json')))
    rec = next(r for r in J['images'] if r['file'] == g('--img'))
    F = J['facades'][rec['facade']]
    img = cv2.imread(os.path.join(d, rec['file']))
    Hh, Ww = img.shape[:2]
    cam = dict(x=rec['x'], cam_y=rec['cam_y'], z=rec['z'], yaw=rec['yaw'], pitch=rec['pitch'], vfov=rec['vfov'], W=Ww, H=Hh)
    if g('--nudge'):
        dx, dz, dy = map(float, g('--nudge').split(','))
        cam['x'] += dx; cam['z'] += dz; cam['cam_y'] += dy
    A, B = np.array(F['a']), np.array(F['b'])
    mid = (A + B) / 2
    h_m = float(g('--height', 0) or bpda_facade_height(J['building'], A, B))
    L, Rr = (A, B)  # looking AT the facade from outside, a is on the left (verified on Ell Hall)
    P = np.array([[L[0], 0, L[1]], [Rr[0], 0, Rr[1]], [Rr[0], h_m, Rr[1]], [L[0], h_m, L[1]]])
    q, zc = game_cam_project(P, cam)
    if (zc <= 0).any():
        sys.exit('facade corner behind camera; use a different image or manual corners')
    prev = img.copy()
    cv2.polylines(prev, [q.astype(np.int32)], True, (0, 0, 255), 2)
    for k, t in enumerate(['BL', 'BR', 'TR', 'TL']):
        cv2.putText(prev, t, tuple(q[k].astype(int)), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2)
    base = os.path.splitext(rec['file'])[0]
    cv2.imwrite(os.path.join(d, base + '_quad.jpg'), prev)
    out = warp(img, q, F['len'], h_m, ppm)
    cv2.imwrite(os.path.join(d, base + '_rect.jpg'), out)
    meta = dict(src=rec['file'], facade=rec['facade'], width_m=F['len'], height_m=h_m, ppm=ppm, quad_px=q.round(1).tolist())
    json.dump(meta, open(os.path.join(d, base + '_rect.json'), 'w'), indent=1)
    print('wrote', os.path.join(d, base + '_rect.jpg'), out.shape, 'facade', F['len'], 'x', h_m, 'm')


if __name__ == '__main__':
    main()
