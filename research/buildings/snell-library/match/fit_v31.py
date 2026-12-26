# snell-42 near-landmark fit with the camera held on the e3 terrace (plan v >= 31), coordinator 2026-12-24
import json, math, sys, importlib.util
import numpy as np
from scipy.optimize import least_squares
spec_ = importlib.util.spec_from_file_location('pf', '/home/user/neu-campus/.claude/skills/site-photo-match/scripts/pose_fit.py')
pf = importlib.util.module_from_spec(spec_); spec_.loader.exec_module(pf)
O = np.array([110.7, 112.0]); U = np.array([-0.8681, 0.4963]); V = np.array([0.4963, 0.8681])
S = json.load(open(sys.argv[1])); W, H = S['image']; L = S['landmarks']; EYE = 2.78
def P(q):
    u, v, yaw, pitch, hfov = q; x, z = O + u * U + v * V; return [x, z, EYE, yaw, pitch, hfov]
def res(q):
    p = P(q); r = []
    for m in L:
        a, b, ok = pf.project(p, W, H, m['x'], m.get('y', 0), m['z'])
        if not ok: r += [W] * (1 + ('v' in m)); continue
        r.append(a - m['u'])
        if 'v' in m: r.append(b - m['v'])
    return r
best = None
for u0 in (54.5, 56.5, 58.5, 60.0):
    for v0 in (31.5, 33.5, 35.5):
        for y0 in (160, 170, 180):
            s = least_squares(res, [u0, v0, y0, 0, 62], bounds=([53.4, 31.0, 100, -20, 30], [60.5, 45.0, 260, 20, 100]), loss='soft_l1', f_scale=W * 0.02)
            if best is None or s.cost < best.cost: best = s
q = best.x; p = P(q); errs = []
for m in L:
    a, b, ok = pf.project(p, W, H, m['x'], m.get('y', 0), m['z'])
    e = math.hypot(a - m['u'], (b - m['v']) if 'v' in m else 0) if ok else W; errs.append(e)
    print('  %-60s du %+6.0f dv %s' % (m['name'][:60], a - m['u'], ('%+6.0f' % (b - m['v'])) if 'v' in m else 'n/a'))
rms = math.sqrt(sum(e * e for e in errs) / len(errs))
verdict = 'OK' if rms <= 0.015 * W else ('CHECK' if rms <= 0.03 * W else 'BAD')
print('uv (%.2f, %.2f)  x %.2f z %.2f  yaw %.1f pitch %.1f hfov %.1f' % (q[0], q[1], p[0], p[1], q[2], q[3], q[4]))
print('rms %.1f px = %.2f %% -> %s' % (rms, 100 * rms / W, verdict))
# doors bearing (left of heading, deg) and e3Col0 at (61,30.6) visibility
def bearing(pt):
    d = np.array(pt) - np.array([p[0], p[1]]); yaw = math.degrees(math.atan2(-d[0], -d[1])) % 360
    return (yaw - q[2] + 540) % 360 - 180   # + = left
for n, uv_ in (('door L centre', (53.1, 33.72)), ('door R centre', (53.1, 37.63)), ('e3Col0 (61,30.6)', (61.0, 30.6))):
    xz = O + uv_[0] * U + uv_[1] * V; print('  %-18s bearing %+.0f deg (+ = left; frame half-width %.0f)' % (n, bearing(xz), q[4] / 2))
vfov = 2 * math.degrees(math.atan(math.tan(math.radians(q[4]) / 2) * 9 / 16))
cam = '%.2f,1.10,%.2f,%.1f,%.1f,%.1f' % (p[0], p[1], q[2] % 360, q[3], vfov)
print('cam', cam)
json.dump({'uv': list(q[:2]), 'pose': dict(x=p[0], z=p[1], eye=EYE, yaw=q[2] % 360, pitch=q[3], hfov=q[4]), 'rms_px': rms, 'verdict': verdict, 'cam': cam}, open(sys.argv[2], 'w'), indent=1)
