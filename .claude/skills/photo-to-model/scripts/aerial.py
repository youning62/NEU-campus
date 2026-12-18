#!/usr/bin/env python3
"""Aerial reference crops in GAME coordinates (north-up, +x right/east, +z down/south), from the BPDA 2023
orthophoto tiles (1 ft/px, PDDL public domain; already downloaded to research/raw/bpda/ortho/<T>/).

Usage:
  python3 -I aerial.py --rect x0,z0,x1,z1 [--res 0.25] [--osm] [--bpda] --out file.jpg
  python3 -I aerial.py --building "Snell Library" [--pad 25] [--res 0.2] --out file.jpg   # footprint outline overlay
Overlays: --osm draws OSM footprints (yellow), --bpda draws BPDA roof edges (cyan); a 10 m grid tick is drawn on
the border so you can measure (pixel = res metres). Optional --esri uses Esri World Imagery z19 instead (REFERENCE
ONLY, never embed in the game; needs network).
"""
import glob, math, os, sys
import numpy as np
import cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import BPDA_RAW, BPDA_ORIGIN, FT, game2ll, _t, load_osm, find_osm_building, load_index

_tiles = None


def tiles():
    global _tiles
    if _tiles is None:
        _tiles = []
        for jgw in glob.glob(os.path.join(BPDA_RAW, 'ortho', '*', '*.jgw')):
            a = [float(x) for x in open(jgw).read().split()]
            _tiles.append(dict(jpg=jgw[:-4] + '.jpg', a=a, img=None))
    return _tiles


def sample_ortho(X, Y):
    """X,Y state-plane ft arrays (H,W) -> RGB image (H,W,3) uint8."""
    out = np.zeros(X.shape + (3,), np.uint8)
    for t in tiles():
        sx, _, _, sy, x0, y0 = t['a']
        px = (X - x0) / sx; py = (Y - y0) / sy
        m = (px >= 0) & (py >= 0) & (px < 4999) & (py < 4999)
        if not m.any():
            continue
        if t['img'] is None:
            t['img'] = cv2.imread(t['jpg'])
        r = cv2.remap(t['img'], px.astype(np.float32), py.astype(np.float32), cv2.INTER_LINEAR)
        out[m] = r[m]
    return out


def crop(x0, z0, x1, z1, res=0.25):
    xs = np.arange(x0, x1, res); zs = np.arange(z0, z1, res)
    XX, ZZ = np.meshgrid(xs, zs)
    lat, lon = game2ll(XX, ZZ)
    X, Y = _t(4326, 2249).transform(lon, lat)
    return sample_ortho(X, Y)


def esri_crop(x0, z0, x1, z1, res=0.3, z=19):
    import urllib.request
    from common import UA
    n = 2 ** z
    def tilexy(lat, lon):
        r = np.radians(lat); return ((np.asarray(lon) + 180) / 360 * n, (1 - np.log(np.tan(r) + 1 / np.cos(r)) / np.pi) / 2 * n)
    la0, lo0 = game2ll(x0, z0); la1, lo1 = game2ll(x1, z1)
    tx0, ty0 = tilexy(la0, lo0); tx1, ty1 = tilexy(la1, lo1)
    cache = os.path.join(BPDA_RAW, '..', 'esri'); os.makedirs(cache, exist_ok=True)
    big = {}
    for ty in range(int(ty0), int(ty1) + 1):
        for tx in range(int(tx0), int(tx1) + 1):
            fn = os.path.join(cache, f'{z}_{ty}_{tx}.jpg')
            if not os.path.exists(fn):
                u = f'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{ty}/{tx}'
                open(fn, 'wb').write(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA})).read())
            big[(tx, ty)] = cv2.imread(fn)
    xs = np.arange(x0, x1, res); zs = np.arange(z0, z1, res)
    XX, ZZ = np.meshgrid(xs, zs); lat, lon = game2ll(XX, ZZ)
    fx, fy = tilexy(lat, lon)
    W = (int(tx1) - int(tx0) + 1) * 256; H = (int(ty1) - int(ty0) + 1) * 256
    mos = np.zeros((H, W, 3), np.uint8)
    for (tx, ty), im in big.items():
        mos[(ty - int(ty0)) * 256:(ty - int(ty0) + 1) * 256, (tx - int(tx0)) * 256:(tx - int(tx0) + 1) * 256] = im
    return cv2.remap(mos, ((fx - int(tx0)) * 256).astype(np.float32), ((fy - int(ty0)) * 256).astype(np.float32), cv2.INTER_LINEAR)


def overlay(img, x0, z0, res, osm=None, bpda=None, hl=None):
    def P(p):
        return ((np.array(p)[:, :2] - [x0, z0]) / res).astype(np.int32)
    if bpda:
        for e in bpda:
            v = e['v']; Q = ((v[:, [0, 2]] - [x0, z0]) / res).astype(np.int32)
            for f in e['f']:
                cv2.polylines(img, [Q[f]], True, (255, 255, 0), 1)
    if osm:
        for b in osm:
            cv2.polylines(img, [P(b['p'])], True, (0, 255, 255), 1)
    if hl is not None:
        cv2.polylines(img, [P(hl['p'])], True, (0, 0, 255), 2)
    # 10 m ticks on the border
    h, w = img.shape[:2]
    for gx in np.arange(math.ceil(x0 / 10) * 10, x0 + w * res, 10):
        u = int((gx - x0) / res); L = 12 if gx % 50 == 0 else 5
        cv2.line(img, (u, 0), (u, L), (255, 255, 255), 1); cv2.line(img, (u, h - 1), (u, h - 1 - L), (255, 255, 255), 1)
    for gz in np.arange(math.ceil(z0 / 10) * 10, z0 + h * res, 10):
        v = int((gz - z0) / res); L = 12 if gz % 50 == 0 else 5
        cv2.line(img, (0, v), (L, v), (255, 255, 255), 1); cv2.line(img, (w - 1, v), (w - 1 - L, v), (255, 255, 255), 1)
    cv2.putText(img, f'x {x0:.0f}..{x0 + w * res:.0f}  z {z0:.0f}..{z0 + h * res:.0f}  {res} m/px  N up', (5, h - 8),
                cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 255), 1)
    return img


def main():
    a = sys.argv
    g = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    res = float(g('--res', '0.25')); osm = load_osm() if ('--osm' in a or '--building' in a) else None
    hl = None
    if '--building' in a:
        hl = find_osm_building(osm, g('--building'))
        p = np.array(hl['p']); pad = float(g('--pad', '25'))
        x0, z0 = p.min(0) - pad; x1, z1 = p.max(0) + pad
    else:
        x0, z0, x1, z1 = map(float, g('--rect').split(','))
    img = esri_crop(x0, z0, x1, z1, res) if '--esri' in a else crop(x0, z0, x1, z1, res)
    near = None
    if osm:
        near = [b for b in osm['buildings'] if not b.get('far') and any(x0 - 50 < q[0] < x1 + 50 and z0 - 50 < q[1] < z1 + 50 for q in b['p'])]
    bp = None
    if '--bpda' in a:
        bp = [e for e in load_index() if x0 - 30 < e['cx'] < x1 + 30 and z0 - 30 < e['cz'] < z1 + 30 and e['meta'].get('Status') in ('Current', 'Complete', 'Approved Demo')]
    overlay(img, x0, z0, res, near if '--osm' in a else None, bp, hl)
    cv2.imwrite(g('--out'), img, [cv2.IMWRITE_JPEG_QUALITY, 88])
    print(g('--out'), img.shape)


if __name__ == '__main__':
    main()
