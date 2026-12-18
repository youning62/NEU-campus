#!/usr/bin/env python3
"""Export BPDA 3D building models into a compact game data module.

Usage:
  python3 -I bpda_export.py [--center 0,50] [--radius 1350] [--walls] [--out src/data/bpda_campus.js]
  python3 -I bpda_export.py --obj research/buildings/snell-library/bpda.obj --osm "Snell Library"   # one building -> OBJ

Processing: per-vertex terrain flattening (y = NAVD88 elev - BPDA 2011 terrain at (x,z), so roofs keep their true
height above local grade and the world stays flat at y=0), vertices below -0.5 m clamped to -0.5, OSM matching
(model -> OSM building id(s) by top-view overlap), int16 quantisation (2 cm, relative to model centre),
uint16 indices per model, gzip + base64 inside an ES module.

Output module: export default { version, q, models: [[id, name, osmIds, cx, cz, h, nv, ni, lod, type, status], ...], bin }
  bin = base64(gzip(concat(int16 positions xyz for all models, then uint16 indices for all models)))
Load at runtime with src/world/lib/bpda.js.
"""
import base64, gzip, json, os, sys
import numpy as np
import cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import ROOT, load_index, load_osm, find_osm_building
from bpda_terrain import load_terrain

Q = 0.02  # metres per int16 step
# 'History' = demolished, 'Board Approved'/'Under Construction' = not built (as of the 2026-06 release)
STATUS_OK = ('Current', 'Complete', 'Approved Demo')


def arg(k, d=None):
    return sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d


def flatten(e, G):
    v = e['v'].astype(np.float64).copy()
    v[:, 1] = v[:, 1] - G(v[:, 0], v[:, 2])
    v[:, 1] = np.maximum(v[:, 1], -0.5)
    return v


def match_osm(models, osm, res=0.5):
    """Return list of [osm ids] per model, best first. Each OSM building is tested individually (overlapping OSM
    outlines / building:parts all get matched). Keep an OSM building if it covers >= 25 % of the model's top view,
    or > 200 m2 of it, or if the model covers >= 50 % of that OSM building."""
    bs = [b for b in osm['buildings'] if not b.get('far')]
    P = [np.array(b['p'], float) for b in bs]
    bb = np.array([[p[:, 0].min(), p[:, 1].min(), p[:, 0].max(), p[:, 1].max()] for p in P])
    out = []
    for e, v in models:
        x0, z0 = v[:, 0].min(), v[:, 2].min(); x1, z1 = v[:, 0].max(), v[:, 2].max()
        W, H = int((x1 - x0) / res) + 2, int((z1 - z0) / res) + 2
        m = np.zeros((H, W), np.uint8)
        Q = ((v[:, [0, 2]] - [x0, z0]) / res).astype(np.int32)
        for f in e['f']:
            cv2.fillPoly(m, [Q[f]], 1)
        tot = max(1, int(m.sum()))
        cand = np.where((bb[:, 2] > x0) & (bb[:, 0] < x1) & (bb[:, 3] > z0) & (bb[:, 1] < z1))[0]
        sel = []
        for k in cand:
            o = np.zeros_like(m)
            cv2.fillPoly(o, [((P[k] - [x0, z0]) / res).astype(np.int32)], 1)
            c = int((o & m).sum())
            if not c:
                continue
            area = max(1.0, abs(cv2.contourArea(P[k].astype(np.float32))) / (res * res))
            if c / tot >= 0.25 or c * res * res > 200 or c / area >= 0.5:
                sel.append((c, bs[k]['id']))
        out.append([s_[1] for s_ in sorted(sel, reverse=True)])
    return out


def write_obj(path, v, f):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w') as fh:
        fh.write('# BPDA 3D Smart Model (PDDL), game coords: x east, y up, z south (m)\n')
        for p in v:
            fh.write('v %.3f %.3f %.3f\n' % tuple(p))
        for t in f:
            fh.write('f %d %d %d\n' % tuple(t + 1))


def main():
    idx = load_index(); G = load_terrain(); osm = load_osm()
    if '--obj' in sys.argv:
        b = find_osm_building(osm, arg('--osm'))
        p = np.array(b['p']); x0, z0 = p.min(0) - 3; x1, z1 = p.max(0) + 3
        sel = [e for e in idx if x0 <= e['cx'] <= x1 and z0 <= e['cz'] <= z1 and e['meta'].get('StructType') != 'Wall'
               and e['meta'].get('Status') in STATUS_OK]
        V, F, o = [], [], 0
        for e in sel:
            v = flatten(e, G); V.append(v); F.append(e['f'] + o); o += len(v)
        write_obj(arg('--obj'), np.concatenate(V), np.concatenate(F))
        print('wrote', arg('--obj'), [e['id'] for e in sel]); return
    cx0, cz0 = map(float, arg('--center', '0,50').split(','))
    rad = float(arg('--radius', '1350'))
    walls = '--walls' in sys.argv
    out = arg('--out', os.path.join(ROOT, 'src', 'data', 'bpda_campus.js'))
    sel = [e for e in idx if np.hypot(e['cx'] - cx0, e['cz'] - cz0) < rad and (walls or e['meta'].get('StructType') != 'Wall')
           and e['meta'].get('Status') in STATUS_OK + ('Under Construction',)]
    models = [(e, flatten(e, G)) for e in sel]
    osmids = match_osm(models, osm)
    # 'Under Construction' (as of the 2026-06 BPDA release) is kept only if OSM already maps the building (= built)
    keep = [i for i, ((e, v), oi) in enumerate(zip(models, osmids)) if e['meta'].get('Status') != 'Under Construction' or oi]
    models = [models[i] for i in keep]; osmids = [osmids[i] for i in keep]
    meta, pos, ind = [], [], []
    for (e, v), oi in zip(models, osmids):
        cx, cz = round(float(v[:, 0].mean()), 1), round(float(v[:, 2].mean()), 1)
        q = np.round((v - [cx, 0, cz]) / Q)
        if np.abs(q).max() > 32767 or len(v) > 65535:
            print('skip (too big)', e['id'], e['name'], file=sys.stderr); continue
        pos.append(q.astype('<i2').ravel()); ind.append(e['f'].astype('<u2').ravel())
        t = e['meta'].get('StructType', 'Building')
        meta.append([e['id'], e['name'], oi, cx, cz, round(float(v[:, 1].max()), 2), len(v), len(e['f']) * 3,
                     float(e['meta'].get('Model_LOD') or 0), t, e['meta'].get('Status', '')])
    raw = b''.join(p.tobytes() for p in pos) + b''.join(i.tobytes() for i in ind)
    gz = gzip.compress(raw, 9)
    js = ('// GENERATED by .claude/skills/photo-to-model/scripts/bpda_export.py -- do not edit.\n'
          '// Source: Boston Planning Department (BPDA) 3D Smart Model 2026-06-24, Open Data Commons PDDL (public domain).\n'
          'export default ' + json.dumps({'version': 1, 'q': Q, 'models': meta, 'bin': base64.b64encode(gz).decode()},
                                         separators=(',', ':'), ensure_ascii=False) + ';\n')
    open(out, 'w').write(js)
    ntri = sum(m[7] for m in meta) // 3
    print(f'wrote {out}: {len(meta)} models, {ntri} tris, raw {len(raw)/1e6:.2f} MB, gz {len(gz)/1e6:.2f} MB, '
          f'module {len(js)/1e6:.2f} MB; matched to OSM: {sum(1 for m in meta if m[2])}', file=sys.stderr)


if __name__ == '__main__':
    main()
