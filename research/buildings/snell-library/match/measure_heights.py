#!/usr/bin/env python3
"""Independent height measurement from a solved photo (round 5: coping / BPDA check).
Level (shift-lens) photos only. Step 1 fits the camera plan position, yaw and focal length to the horizontal image
position u of landmarks alone (u of a level camera does not depend on height, so no BPDA height enters the fit).
Step 2 measures heights in two ways that do not depend on the pose's height landmarks:
  pair:  foot and top of the same vertical edge, foot at a known level -> H = y_foot + depth * (v_foot - v_top) / f
  abs:   eye height and horizon row from >= 2 grade points (y = 0), then y = eye + (cy - v) * depth / f
usage: python3 -I measure_heights.py measure-XX.json"""
import json, math, sys
import numpy as np
from scipy.optimize import least_squares

S = json.load(open(sys.argv[1])); W, H = S['image']
U = S['u_landmarks']


def cam(p):
    x, z, yaw, hfov = p
    yr = math.radians(yaw); f = (W / 2) / math.tan(math.radians(hfov) / 2)
    return x, z, (-math.sin(yr), -math.cos(yr)), (math.cos(yr), -math.sin(yr)), f


def pr(p, X, Z):
    x, z, fw, rt, f = cam(p)
    dx, dz = X - x, Z - z; d = dx * fw[0] + dz * fw[1]
    return W / 2 + f * (dx * rt[0] + dz * rt[1]) / d, d


g = S['guess']
s = least_squares(lambda p: [pr(p, l['x'], l['z'])[0] - l['u'] for l in U], [g['x'], g['z'], g['yaw'], g['hfov']], x_scale='jac')
p = s.x; f = cam(p)[4]
print('u-only fit: x %.2f z %.2f yaw %.1f hfov %.1f  rms %.1f px' % (*p, math.sqrt(np.mean(np.square(s.fun)))))
for l in U: print('   %-44s du %+5.1f' % (l['name'][:44], pr(p, l['x'], l['z'])[0] - l['u']))
out = {'fit': dict(zip(['x', 'z', 'yaw', 'hfov'], map(float, p))), 'pairs': [], 'abs': []}
print('pair heights (foot -> top on one vertical):')
for q in S.get('pairs', []):
    d = pr(p, q['x'], q['z'])[1]
    h = q['y_foot'] + d * (q['v_foot'] - q['v_top']) / f
    print('   %-44s depth %5.1f  H %6.2f   model %s  BPDA %s' % (q['name'][:44], d, h, q.get('model'), q.get('bpda')))
    out['pairs'].append({**q, 'depth': d, 'H': h})
G = S.get('grade', [])
if len(G) >= 2:
    def r2(e):
        eye, cy = e
        return [cy - f * (gp['y'] - eye) / pr(p, gp['x'], gp['z'])[1] - gp['v'] for gp in G]
    e = least_squares(r2, [1.7, H / 2]).x
    print('grade points -> eye %.2f m, horizon row %.0f' % tuple(e))
    for q in S.get('tops', []):
        d = pr(p, q['x'], q['z'])[1]
        y = e[0] + (e[1] - q['v']) * d / f
        print('   %-44s depth %5.1f  y %6.2f   model %s  BPDA %s' % (q['name'][:44], d, y, q.get('model'), q.get('bpda')))
        out['abs'].append({**q, 'depth': d, 'y': y})
    out['eye'], out['cy'] = map(float, e)
if '--out' in sys.argv: json.dump(out, open(sys.argv[sys.argv.index('--out') + 1], 'w'), indent=1)
