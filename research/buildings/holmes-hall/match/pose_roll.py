#!/usr/bin/env python3
"""pose_fit with camera roll (for tilted hand-held / car photos). Same landmark JSON as
.claude/skills/site-photo-match/scripts/pose_fit.py; adds 'roll' (deg, + = image rotated clockwise, i.e. the
camera rolled counter-clockwise). The game camera has no roll, so the compare de-rolls the PHOTO by -roll about
its centre (deroll.py) and renders the game level at the same x z eye yaw pitch hfov.
usage: python3 -I pose_roll.py landmarks.json [--out fit.json]"""
import json, math, sys
import numpy as np
from scipy.optimize import least_squares

K = ['x', 'z', 'eye', 'yaw', 'pitch', 'hfov', 'roll', 'cy']
spec = json.load(open(sys.argv[1])); W, H = spec['image']
g = {'x': 0, 'z': 0, 'eye': 1.6, 'yaw': 0, 'pitch': 0, 'hfov': 60, 'roll': 0, 'cy': H / 2, **spec.get('guess', {})}
if 'cy' not in spec.get('free', []) and 'cy' not in spec.get('fixed', {}):
    spec.setdefault('fixed', {})['cy'] = H / 2   # principal point row: centred unless listed in "free"
fixed = spec.get('fixed', {}); g.update(fixed)
free = [k for k in K if k not in fixed]
L = spec['landmarks']


def proj(p, X, Y, Z):
    x, z, eye, yaw, pitch, hfov, roll, cy = p
    yr, pr = math.radians(yaw), math.radians(pitch)
    f = (W / 2) / math.tan(math.radians(hfov) / 2)
    fwd = np.array([-math.sin(yr) * math.cos(pr), math.sin(pr), -math.cos(yr) * math.cos(pr)])
    right = np.array([math.cos(yr), 0.0, -math.sin(yr)]); up = np.cross(right, fwd)
    d = np.array([X - x, Y - eye, Z - z]); zc = d @ fwd
    a, b = f * (d @ right) / zc, -f * (d @ up) / zc            # level image coords about the centre
    r = math.radians(roll)
    return W / 2 + a * math.cos(r) - b * math.sin(r), cy + a * math.sin(r) + b * math.cos(r)


def full(v):
    d = dict(g); d.update(dict(zip(free, v))); return [d[k] for k in K]


def res(v):
    p = full(v); out = []
    for l in L:
        u, vv = proj(p, l['x'], l['y'], l['z']); out.append(u - l['u'])
        if 'v' in l: out.append(vv - l['v'])
    return out


s = least_squares(res, [g[k] for k in free], x_scale='jac')
p = full(s.x); rms = math.sqrt(np.mean(np.square(s.fun)))
print('pose  ' + '  '.join('%s %.2f' % kv for kv in zip(K, p)))
for l in L:
    u, vv = proj(p, l['x'], l['y'], l['z'])
    print('  %-44s du %+5.0f  dv %s' % (l['name'][:44], u - l['u'], ('%+5.0f' % (vv - l['v'])) if 'v' in l else '  n/a'))
st = 'OK' if rms <= 0.015 * W else 'CHECK' if rms <= 0.03 * W else 'BAD'
print('rms %.1f px = %.2f %% of width -> %s' % (rms, 100 * rms / W, st))
x, z, eye, yaw, pitch, hfov, roll, cy = p
vfov = 2 * math.degrees(math.atan(math.tan(math.radians(hfov) / 2) * H / W))
cam = '%.2f,%.2f,%.2f,%.1f,%.1f,%.2f' % (x, eye - 1.68, z, yaw, pitch, vfov)
print('shot.mjs cam (feet y = eye - 1.68, vfov for %dx%d):' % (W, H), cam, ' de-roll photo by', '%.2f' % -roll,
      ' principal row cy %.0f (shift the photo by %+.0f px to centre it)' % (cy, H / 2 - cy))
if '--out' in sys.argv:
    json.dump({'pose': dict(zip(K, p)), 'rms_px': rms, 'status': st, 'cam': cam, 'frame': [W, H], 'roll': roll, 'cy': cy},
              open(sys.argv[sys.argv.index('--out') + 1], 'w'), indent=1)
