#!/usr/bin/env python3
"""BPDA massing facts for a building: which BPDA models cover it, true heights, roof levels, OBJ + elevation plot.

  python3 -I bpda_info.py "Ell Hall" [--slug ell-hall] [--obj] [--png]
  python3 -I bpda_info.py w88150272
Prints: BPDA Model_IDs (with Status, LOD, source), roof levels (distinct heights of near-horizontal faces with
their areas, m above grade), max height, and per-facade (OSM edge) parapet height. --obj writes
research/buildings/<slug>/bpda.obj (game coords, only faces whose centroid lies inside the footprint +1.5 m);
--png writes bpda.png: top view coloured by height + two elevations, for spec packs.
Note: one BPDA model can span several attached OSM buildings (e.g. Ell + Blackman + Dodge?), so faces are
clipped to the footprint here; in the game use getBpdaMesh(THREE, osmId) and clip/filter yourself if needed.
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import RESEARCH, load_index, load_osm, find_osm_building, slugify
from bpda_terrain import load_terrain


def main():
    a = sys.argv
    key = a[1]; g = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    osm = load_osm(); b = find_osm_building(osm, key)
    if not b:
        sys.exit('no OSM building ' + key)
    from shapely.geometry import Polygon, Point
    poly = Polygon(b['p']).buffer(1.5)
    G = load_terrain()
    bx0, bz0, bx1, bz1 = poly.bounds
    V, F, ids, o = [], [], [], 0
    for e in load_index():
        if e['meta'].get('Status') not in ('Current', 'Complete', 'Approved Demo') or e['meta'].get('StructType') == 'Wall':
            continue
        v = e['v']
        if v[:, 0].max() < bx0 or v[:, 0].min() > bx1 or v[:, 2].max() < bz0 or v[:, 2].min() > bz1:
            continue
        vv = v.astype(np.float64).copy(); vv[:, 1] = np.maximum(vv[:, 1] - G(vv[:, 0], vv[:, 2]), -0.5)
        c = vv[e['f']].mean(1)
        keep = np.array([poly.contains(Point(p[0], p[2])) for p in c])
        if not keep.any():
            continue
        ids.append((e['id'], e['name'], e['meta'].get('Status'), e['meta'].get('Model_LOD'), e['meta'].get('Model_Cred'), int(keep.sum())))
        V.append(vv); F.append(e['f'][keep] + o); o += len(vv)
    if not V:
        sys.exit('no BPDA faces inside footprint')
    V = np.concatenate(V); F = np.concatenate(F)
    print(f"OSM {b['id']} {b.get('name')}  osm h={b.get('h')} est={b.get('est', 0)}")
    for r in ids:
        print('  BPDA', *r)
    tri = V[F]; n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); ar = np.linalg.norm(n, axis=1) / 2
    ny = n[:, 1] / (2 * ar + 1e-9)
    roof = (ny > 0.95) & (ar > 0.01)
    lv = {}
    for t, A in zip(tri[roof], ar[roof]):
        k = round(float(t[:, 1].mean()) * 2) / 2; lv[k] = lv.get(k, 0) + A
    print('  roof levels (m above grade : area m2):', ', '.join(f'{k:.1f}:{v:.0f}' for k, v in sorted(lv.items()) if v > 4))
    sl = (ny > 0.2) & (ny <= 0.95) & (ar > 0.5)
    if sl.any():
        print(f'  sloped roof faces: {sl.sum()} (area {ar[sl].sum():.0f} m2) -> pitched/curved roof')
    print(f'  max height {V[F].reshape(-1, 3)[:, 1].max():.2f} m')
    slug = g('--slug') or slugify(b.get('name') or b['id'])
    d = os.path.join(RESEARCH, 'buildings', slug); os.makedirs(d, exist_ok=True)
    if '--obj' in a:
        with open(os.path.join(d, 'bpda.obj'), 'w') as fh:
            fh.write('# BPDA 3D Smart Model (PDDL) clipped to OSM %s, game coords (x east, y up, z south)\n' % b['id'])
            for p in V:
                fh.write('v %.3f %.3f %.3f\n' % tuple(p))
            for t in F:
                fh.write('f %d %d %d\n' % tuple(t + 1))
        print('  wrote', os.path.join(d, 'bpda.obj'))
    if '--png' in a:
        import matplotlib; matplotlib.use('Agg')
        import matplotlib.pyplot as plt
        from matplotlib.collections import PolyCollection
        fig, ax = plt.subplots(1, 3, figsize=(18, 6))
        T = V[F]; order = np.argsort(T[:, :, 1].mean(1))
        pc = PolyCollection(T[order][:, :, [0, 2]], array=T[order][:, :, 1].max(1), cmap='viridis', edgecolors='k', linewidths=0.2)
        ax[0].add_collection(pc); ax[0].autoscale(); ax[0].set_aspect('equal'); ax[0].invert_yaxis(); fig.colorbar(pc, ax=ax[0], label='m')
        ax[0].plot(*np.array(b['p'] + [b['p'][0]]).T, 'r-', lw=1); ax[0].set_title('top (x east, z south; red = OSM)')
        for k, (i, nm) in enumerate([(0, 'elevation looking north (x)'), (2, 'elevation looking west (z)')]):
            o2 = np.argsort(T[:, :, 2 - i].mean(1)) if i == 0 else np.argsort(-T[:, :, 0].mean(1))
            pc2 = PolyCollection(T[o2][:, :, [i, 1]], facecolors='#ccc', edgecolors='k', linewidths=0.3)
            ax[k + 1].add_collection(pc2); ax[k + 1].autoscale(); ax[k + 1].set_aspect('equal'); ax[k + 1].set_title(nm); ax[k + 1].grid(alpha=.3)
        plt.tight_layout(); plt.savefig(os.path.join(d, 'bpda.png'), dpi=80); print('  wrote', os.path.join(d, 'bpda.png'))


if __name__ == '__main__':
    main()
