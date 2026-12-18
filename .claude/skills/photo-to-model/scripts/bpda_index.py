#!/usr/bin/env python3
"""Build research/raw/bpda/index.pkl from downloaded BPDA building OBJ tiles.

Usage: python3 -I bpda_index.py [--tiles F_5,G_5,F_6,G_6]
Download tiles first (see SKILL.md):  https://maps.bostonplans.org/3d/Bos3d_BldgModels_20260624_OBJ/BOS_<T>_BldgModels_OBJ.zip
Each index entry: {id, name, tile, meta (catalog row), v (N,3 float32 game x,y_abs,z; y = NAVD88 elevation m),
                   f (M,3 int32), gnd (ground elev m), cx, cz, h (height m above gnd)}
"""
import csv, io, os, pickle, sys, zipfile
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import BPDA_RAW, BPDA_INDEX, FT, bpda_local_to_game


def parse_obj(txt):
    V, F = [], []
    for line in txt.splitlines():
        if line.startswith('v '):
            p = line.split(); V.append((float(p[1]), float(p[2]), float(p[3])))
        elif line.startswith('f '):
            idx = [int(t.split('/')[0]) for t in line.split()[1:]]
            idx = [i - 1 if i > 0 else len(V) + i for i in idx]
            for k in range(1, len(idx) - 1):
                F.append((idx[0], idx[k], idx[k + 1]))
    return np.array(V, dtype=np.float64).reshape(-1, 3), np.array(F, dtype=np.int32).reshape(-1, 3)


def main():
    tiles = sorted(os.listdir(os.path.join(BPDA_RAW, 'tiles')))
    if '--tiles' in sys.argv:
        tiles = sys.argv[sys.argv.index('--tiles') + 1].split(',')
    out = []
    for t in tiles:
        d = os.path.join(BPDA_RAW, 'tiles', t)
        cat = {r['Model_ID']: r for r in csv.DictReader(open(os.path.join(d, 'catalog.csv'), encoding='utf-8-sig'))}
        zd = os.path.join(d, 'objz')
        n = 0
        for fn in sorted(os.listdir(zd)):
            mid = fn.replace('_OBJ.zip', '')
            with zipfile.ZipFile(os.path.join(zd, fn)) as z:
                objn = [x for x in z.namelist() if x.endswith('.obj')]
                if not objn:
                    continue
                V, F = parse_obj(z.read(objn[0]).decode('utf-8', 'replace'))
            if len(V) == 0 or len(F) == 0:
                continue
            gx, gz = bpda_local_to_game(V[:, 0], V[:, 1])
            v = np.stack([gx, V[:, 2] * FT, gz], 1).astype(np.float32)
            m = cat.get(mid, {})
            gnd = float(m.get('Gnd_El_Ft') or 0) * FT
            out.append(dict(id=mid, name=m.get('Name', ''), tile=t, meta=m, v=v, f=F, gnd=gnd,
                            cx=float(v[:, 0].mean()), cz=float(v[:, 2].mean()),
                            h=float(v[:, 1].max()) - gnd))
            n += 1
        print(t, n, 'models', file=sys.stderr)
    # de-dup models that appear in two tiles
    seen, uniq = set(), []
    for e in out:
        if e['id'] in seen:
            continue
        seen.add(e['id']); uniq.append(e)
    pickle.dump(uniq, open(BPDA_INDEX, 'wb'))
    print('wrote', BPDA_INDEX, len(uniq), 'models,', sum(len(e['f']) for e in uniq), 'tris', file=sys.stderr)


if __name__ == '__main__':
    main()
