"""Landmark helper for pose_fit.py: photo pixels (u, v) of points given on the facade outline as (run, s, y).
usage: python3 -I mklm.py <spec.json> <out-lm.json>
spec: {"building": "north"|"south", "image": [W, H], "guess": {...}, "fixed": {...},
       "points": [[name, run, s, y, u, v], ...]}    run: outer | inner | east | sw (north), OUT | QUAD (south)
Runs and s match facades.py exactly (same footprint and path code, wvkit.py)."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
from wvkit import Run, path_between, nearest_idx, load_footprint
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))


def runs(b):
    if b == 'north':
        P = load_footprint(REPO, 'r11777452')
        C_W, C_EO, C_EI, C_SW = (-317.1, 225.8), (-266.6, 213.9), (-275.1, 229.6), (-302.6, 241.0)
        iW, iEO, iEI, iSW = (nearest_idx(P, c) for c in (C_W, C_EO, C_EI, C_SW))
        return {'outer': Run(path_between(P, iW, iEO, iEI)), 'inner': Run(path_between(P, iEI, iSW, iW)),
                'east': Run([P[iEO], P[iEI]]), 'sw': Run(path_between(P, iSW, iW, iEO))}
    P = load_footprint(REPO, 'r11777451')
    C_PN, C_QN, C_SE = (-314.9, 228.3), (-302.6, 241.0), (-315.9, 319.5)
    iPN, iQN, iSE = (nearest_idx(P, c) for c in (C_PN, C_QN, C_SE))
    return {'OUT': Run(path_between(P, iSE, iPN, iQN)), 'QUAD': Run(path_between(P, iQN, iSE, iPN))}


spec = json.load(open(sys.argv[1]))
R = runs(spec['building'])
lm = []
for name, r, s, y, u, v in spec['points']:
    if r == 'xz':
        x, z = s
    else:
        x, z = R[r].at(s)
    d = {'name': name, 'x': round(x, 3), 'z': round(z, 3), 'y': y, 'u': u}
    if v is not None: d['v'] = v
    lm.append(d)
out = {'image': spec['image'], 'guess': spec['guess'], 'fixed': spec.get('fixed', {}), 'landmarks': lm}
if 'project' in spec: out['project'] = spec['project']
json.dump(out, open(sys.argv[2], 'w'), indent=1)
print('wrote', sys.argv[2], len(lm), 'landmarks')
