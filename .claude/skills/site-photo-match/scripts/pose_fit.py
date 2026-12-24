#!/usr/bin/env python3
"""Solve the camera pose of a site photo from landmarks you know on the aerial, then project plan items.

The landmarks file is JSON:
  {"image": [W, H],                       # photo size in px
   "fixed": {"eye": 1.6},                 # optional: freeze any of x z eye yaw pitch hfov
   "guess": {"x": 124, "z": -25, "eye": 1.6, "yaw": 297, "pitch": 0, "hfov": 75},
   "landmarks": [                         # >= 4, spread across the frame; y = height above ground (m)
      {"name": "Mugar NW corner, ground", "x": 133.5, "z": -23.05, "y": 0,   "u": 1505, "v": 610},
      {"name": "lamp post top",          "x": 150.2, "z": -40.1,  "y": 4.2, "u": 980},   # v optional
      ...],
   "project": [                           # optional: plan items to check before/after modelling
      {"name": "stair foot centre", "x": 139.0, "z": -27.0, "y": 0}]}

Game coords: x east, z south (m). yaw as tools/shot.mjs: 0 = north, 90 = west, 180 = south, 270 = east.

usage: python3 -I pose_fit.py landmarks.json [--out fit.json]
Prints the fitted pose, per-landmark pixel residuals, the rms, the shot.mjs camera string (feet y, VERTICAL fov
for a 16:9 game frame), and where every "project" item lands in the photo (u, v, in front or behind).
Rule of thumb: rms <= 1.5 % of image width is a good fit; anything > 3 % means a landmark is mis-identified
or the plan is wrong -- look at the worst residual first.
"""
import json, math, sys
import numpy as np
from scipy.optimize import least_squares

KEYS = ['x', 'z', 'eye', 'yaw', 'pitch', 'hfov']


def project(p, W, H, X, Y, Z):
    x, z, eye, yaw, pitch, hfov = p
    yr, pr = math.radians(yaw), math.radians(pitch)
    f = (W / 2) / math.tan(math.radians(hfov) / 2)
    fwd = np.array([-math.sin(yr) * math.cos(pr), math.sin(pr), -math.cos(yr) * math.cos(pr)])
    right = np.array([math.cos(yr), 0.0, -math.sin(yr)])
    up = np.cross(right, fwd)
    d = np.array([X - x, Y - eye, Z - z], float)
    zc = d @ fwd
    if zc <= 0.05:
        return None, None, False
    return W / 2 + f * (d @ right) / zc, H / 2 - f * (d @ up) / zc, True


def main():
    a = sys.argv[1:]
    if not a:
        print(__doc__); sys.exit(1)
    spec = json.load(open(a[0]))
    out = a[a.index('--out') + 1] if '--out' in a else None
    W, H = spec['image']
    g = {'x': 0, 'z': 0, 'eye': 1.6, 'yaw': 0, 'pitch': 0, 'hfov': 70, **spec.get('guess', {})}
    fixed = spec.get('fixed', {})
    g.update(fixed)
    free = [k for k in KEYS if k not in fixed]
    L = spec['landmarks']
    if len(L) < 4:
        sys.exit('need >= 4 landmarks')

    def full(v):
        d = dict(g); d.update(dict(zip(free, v))); return [d[k] for k in KEYS]

    def res(v):
        p = full(v); r = []
        for m in L:
            u, vv, ok = project(p, W, H, m['x'], m.get('y', 0), m['z'])
            if not ok:
                r += [W, W if 'v' in m else 0][: 1 + ('v' in m)]; continue
            r.append(u - m['u'])
            if 'v' in m: r.append(vv - m['v'])
        return r

    best = None
    for dyaw in (0, -15, 15, -30, 30):              # a few starts: yaw guesses are often off
        v0 = [g[k] + (dyaw if k == 'yaw' else 0) for k in free]
        s = least_squares(res, v0, loss='soft_l1', f_scale=W * 0.02)
        if best is None or s.cost < best.cost: best = s
    p = full(best.x)
    pose = dict(zip(KEYS, p)); pose['yaw'] %= 360
    print('pose  x %.2f  z %.2f  eye %.2f  yaw %.1f  pitch %.1f  hfov %.1f' % tuple(pose[k] for k in KEYS))
    errs = []
    for m in L:
        u, vv, ok = project(p, W, H, m['x'], m.get('y', 0), m['z'])
        if not ok:
            print('  %-34s BEHIND CAMERA' % m['name']); errs.append(W); continue
        e = math.hypot(u - m['u'], (vv - m['v']) if 'v' in m else 0); errs.append(e)
        print('  %-34s du %+6.0f  dv %s' % (m['name'], u - m['u'], ('%+6.0f' % (vv - m['v'])) if 'v' in m else '   n/a'))
    rms = math.sqrt(sum(e * e for e in errs) / len(errs))
    print('rms %.1f px = %.2f %% of width  -> %s' % (rms, 100 * rms / W, 'OK' if rms <= 0.015 * W else ('CHECK' if rms <= 0.03 * W else 'BAD')))
    vfov = 2 * math.degrees(math.atan(math.tan(math.radians(pose['hfov']) / 2) * 9 / 16))
    feet = pose['eye'] - 1.68                      # src/core/player.js EYE
    cam = '%.2f,%.2f,%.2f,%.1f,%.1f,%.1f' % (pose['x'], max(feet, 0), pose['z'], pose['yaw'], pose['pitch'], vfov)
    print('shot.mjs cam (feet y, vfov for 16:9):', cam)
    if feet > 0.3:
        print('  note: eye %.2f m is above a standing eye -- camera on steps/deck, or a vehicle rig; y = feet height' % pose['eye'])
    for it in spec.get('project', []):
        u, vv, ok = project(p, W, H, it['x'], it.get('y', 0), it['z'])
        print('  project %-28s %s' % (it['name'], ('u %5.0f  v %5.0f%s' % (u, vv, '' if 0 <= u <= W else '  (outside frame)')) if ok else 'behind camera'))
    if out:
        json.dump({'pose': pose, 'rms_px': rms, 'cam': cam}, open(out, 'w'), indent=1)


if __name__ == '__main__':
    main()
