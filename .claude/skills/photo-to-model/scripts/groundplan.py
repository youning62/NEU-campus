#!/usr/bin/env python3
"""Extract the BPDA vector groundplan (DXF, PDDL) into game coordinates for streets/ground work.

  python3 -I groundplan.py [--center 0,100] [--radius 1100] [--out research/streets/groundplan.json]
Layers kept: Sidewalk, road_poly, Pave_Mrk_Line (lane lines, stop bars), Pave_Mrk_Poly (crosswalk bars, arrows,
islands), Parking, Driveway, OpenSpace, rail, hydro, Building_Footprints.
Output: {layer: [ {p: [[x,z],...], closed: bool} ...]} rounded to 5 cm. Survey date of the groundplan ~2011–2013
(check against the 2023 ortho before using: Huntington/Columbus were rebuilt since).
"""
import glob, json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import BPDA_RAW, RESEARCH, BPDA_ORIGIN, _t, ORIGIN_LAT, ORIGIN_LON, KX, KZ

KEEP = {'Sidewalk', 'road_poly', 'Pave_Mrk_Line', 'Pave_Mrk_Poly', 'Parking', 'Driveway', 'OpenSpace', 'rail', 'hydro', 'Building_Footprints'}


def main():
    import ezdxf
    a = sys.argv; g = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    cx, cz = map(float, g('--center', '0,100').split(',')); R = float(g('--radius', '1100'))
    out = {k: [] for k in KEEP}
    tr = _t(2249, 4326)
    for fn in sorted(glob.glob(os.path.join(BPDA_RAW, 'dxf', '*', '*.dxf'))):
        doc = ezdxf.readfile(fn); msp = doc.modelspace()
        n = 0
        for e in msp:
            lay = e.dxf.layer
            if lay not in KEEP:
                continue
            t = e.dxftype()
            if t == 'LWPOLYLINE':
                pts = [(p[0], p[1]) for p in e.get_points('xy')]; closed = bool(e.closed)
            elif t == 'POLYLINE':
                pts = [(v.dxf.location.x, v.dxf.location.y) for v in e.vertices]; closed = bool(e.is_closed)
            elif t == 'LINE':
                pts = [(e.dxf.start.x, e.dxf.start.y), (e.dxf.end.x, e.dxf.end.y)]; closed = False
            else:
                continue
            P = np.array(pts, float)
            if len(P) < 2:
                continue
            if P[:, 0].mean() < 500000:  # local (shifted) coordinates
                P = P + BPDA_ORIGIN
            lon, lat = tr.transform(P[:, 0], P[:, 1])
            x = (lon - ORIGIN_LON) * KX; z = -(lat - ORIGIN_LAT) * KZ
            if np.min(np.hypot(x - cx, z - cz)) > R:
                continue
            out[lay].append({'p': np.round(np.stack([x, z], 1) * 20).astype(int).__truediv__(20).tolist(), 'closed': closed})
            n += 1
        print(os.path.basename(fn), n, file=sys.stderr)
    o = g('--out', os.path.join(RESEARCH, 'streets', 'groundplan.json'))
    os.makedirs(os.path.dirname(o), exist_ok=True)
    json.dump(out, open(o, 'w'), separators=(',', ':'))
    print('wrote', o, {k: len(v) for k, v in out.items()}, f'{os.path.getsize(o) / 1e6:.1f} MB', file=sys.stderr)


if __name__ == '__main__':
    main()
