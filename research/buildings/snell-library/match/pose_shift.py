#!/usr/bin/env python3
"""pose_fit variant for perspective-corrected (shift-lens) photos: pitch is fixed to 0 and the principal point row cy
is free (the photo is an off-centre crop of a level camera's frame). Same landmark JSON as site-photo-match/pose_fit.py.
Prints the pose and a shot.mjs camera + frame size that reproduces the photo: render a level frame of W x Hg with vfov,
then crop rows [top, top + H).
usage: python3 -I pose_shift.py landmarks.json [--out fit.json]"""
import json, math, sys
import numpy as np
from scipy.optimize import least_squares

spec = json.load(open(sys.argv[1])); W, H = spec['image']
g = {'x': 0, 'z': 0, 'eye': 1.6, 'yaw': 0, 'hfov': 60, 'cy': H / 2, **spec.get('guess', {})}
fixed = spec.get('fixed', {}); g.update(fixed)
K = ['x', 'z', 'eye', 'yaw', 'hfov', 'cy']; free = [k for k in K if k not in fixed]
L = spec['landmarks']


def proj(p, X, Y, Z):
    x, z, eye, yaw, hfov, cy = p
    yr = math.radians(yaw); f = (W / 2) / math.tan(math.radians(hfov) / 2)
    fwd = np.array([-math.sin(yr), 0, -math.cos(yr)]); right = np.array([math.cos(yr), 0, -math.sin(yr)]); up = np.array([0, 1.0, 0])
    d = np.array([X - x, Y - eye, Z - z]); zc = d @ fwd
    return W / 2 + f * (d @ right) / zc, cy - f * (d @ up) / zc


def full(v): d = dict(g); d.update(dict(zip(free, v))); return [d[k] for k in K]


def res(v):
    p = full(v); r = []
    for l in L:
        u, vv = proj(p, l['x'], l['y'], l['z'])
        r.append(u - l['u'])
        if 'v' in l: r.append(vv - l['v'])
    return r


s = least_squares(res, [g[k] for k in free], x_scale='jac')
p = full(s.x); x, z, eye, yaw, hfov, cy = p
rms = math.sqrt(np.mean(np.square(s.fun)))
print('pose  x %.2f  z %.2f  eye %.2f  yaw %.1f  hfov %.1f  cy %.0f' % tuple(p))
for l in L:
    u, vv = proj(p, l['x'], l['y'], l['z'])
    print('  %-46s du %+5.0f  dv %s' % (l['name'][:46], u - l['u'], ('%+5.0f' % (vv - l['v'])) if 'v' in l else '  n/a'))
st = 'OK' if rms <= 0.015 * W else 'CHECK' if rms <= 0.03 * W else 'BAD'
print('rms %.1f px = %.2f %% of width -> %s' % (rms, 100 * rms / W, st))
# level game frame centred on the horizon row cy: height Hg = 2 * max(cy, H - cy); crop top = Hg/2 - cy
Hg = int(2 * max(cy, H - cy)); top = int(Hg / 2 - cy)
f = (W / 2) / math.tan(math.radians(hfov) / 2); vfov = 2 * math.degrees(math.atan((Hg / 2) / f))
cam = '%.2f,%.2f,%.2f,%.1f,0,%.2f' % (x, eye - 1.68, z, yaw, vfov)
print('shot.mjs cam (feet y = eye - 1.68):', cam, ' frame', W, 'x', Hg, ' crop rows', top, '..', top + H)
if '--out' in sys.argv:
    json.dump({'pose': dict(zip(K, p)), 'rms_px': rms, 'status': st, 'cam': cam, 'frame': [W, Hg], 'crop_top': top}, open(sys.argv[sys.argv.index('--out') + 1], 'w'), indent=1)
