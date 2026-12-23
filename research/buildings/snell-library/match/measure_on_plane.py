#!/usr/bin/env python3
"""Round 5 height check: fit a full pinhole pose (x, z, yaw, pitch, hfov; eye fixed, optional cy for shift-lens photos)
to landmarks that are NOT copings, then measure coping heights by intersecting each pixel's ray with the vertical
plane of a known wall line (plan from BPDA/OSM footprints). No BPDA height enters the fit.
usage: python3 -I measure_on_plane.py spec.json"""
import json, math, sys
import numpy as np
from scipy.optimize import least_squares

S = json.load(open(sys.argv[1])); W, H = S['image']
K = S['free']; g = S['guess']; fixed = {k: v for k, v in g.items() if k not in K}


def P(v):
    d = dict(fixed); d.update(dict(zip(K, v))); d.setdefault('pitch', 0.0); d.setdefault('cy', H / 2); return d


def basis(p):
    yr, pr = math.radians(p['yaw']), math.radians(p['pitch'])
    fw = np.array([-math.sin(yr) * math.cos(pr), math.sin(pr), -math.cos(yr) * math.cos(pr)])
    rt = np.array([math.cos(yr), 0, -math.sin(yr)]); up = np.cross(rt, fw)
    f = (W / 2) / math.tan(math.radians(p['hfov']) / 2)
    return fw, rt, up, f


def proj(p, X, Y, Z):
    fw, rt, up, f = basis(p); d = np.array([X - p['x'], Y - p['eye'], Z - p['z']]); zc = d @ fw
    return W / 2 + f * (d @ rt) / zc, p['cy'] - f * (d @ up) / zc


L = S['landmarks']
def res(v):
    p = P(v); r = []
    for l in L:
        u, vv = proj(p, l['x'], l['y'], l['z']); r += [u - l['u'], vv - l['v']]
    return r
s = least_squares(res, [g[k] for k in K], x_scale='jac'); p = P(s.x)
print('fit:', {k: round(v, 2) for k, v in p.items()}, ' rms %.1f px' % math.sqrt(np.mean(np.square(s.fun))))
for l in L:
    u, vv = proj(p, l['x'], l['y'], l['z']); print('   %-40s du %+5.1f dv %+5.1f' % (l['name'][:40], u - l['u'], vv - l['v']))
fw, rt, up, f = basis(p); C = np.array([p['x'], p['eye'], p['z']])
print('heights on wall planes:')
out = []
for q in S['measure']:
    a, b = np.array(q['a'], float), np.array(q['b'], float)
    ray = fw + ((q['u'] - W / 2) / f) * rt + ((p['cy'] - q['v']) / f) * up
    # plane through a, b (vertical): n . (X - a) = 0 with n = perp of (b - a) in plan
    t2 = b - a; n = np.array([t2[1], 0, -t2[0]])
    A = np.array([a[0], 0, a[1]])
    t = n @ (A - C) / (n @ ray); X = C + t * ray
    sp = ((X[0] - a[0]) * t2[0] + (X[2] - a[1]) * t2[1]) / (t2 @ t2)
    print('   %-46s y %6.2f  (at x %.1f z %.1f, %.0f%% along, depth %.0f)  model %s  BPDA %s' % (q['name'][:46], X[1], X[0], X[2], 100 * sp, t, q.get('model'), q.get('bpda')))
    out.append({**q, 'y': float(X[1]), 'at': [float(X[0]), float(X[2])]})
if '--out' in sys.argv: json.dump({'pose': p, 'measure': out}, open(sys.argv[sys.argv.index('--out') + 1], 'w'), indent=1)
