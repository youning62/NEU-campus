"""pose_shift with free principal point (cx, cy): level camera, off-centre crop in both axes. eye fixed."""
import json, math, sys
import numpy as np
from scipy.optimize import least_squares
spec = json.load(open(sys.argv[1])); W, H = spec['image']; L = spec['landmarks']
eye = spec.get('fixed', {}).get('eye', 1.6)
g = spec['guess']
def proj(p, X, Y, Z):
    x, z, yaw, f, cx, cy = p
    yr = math.radians(yaw)
    fwd = np.array([-math.sin(yr), 0, -math.cos(yr)]); right = np.array([math.cos(yr), 0, -math.sin(yr)])
    d = np.array([X - x, Y - eye, Z - z]); zc = d @ fwd
    return cx + f * (d @ right) / zc, cy - f * d[1] / zc
def res(p):
    r = []
    for l in L:
        u, v = proj(p, l['x'], l['y'], l['z']); r += [u - l['u'], v - l['v']]
    return r
best = None
for x0 in np.arange(-300, -268, 4):
    for z0 in np.arange(240, 300, 6):
        p0 = [x0, z0, g['yaw'], W / 2 / math.tan(math.radians(30)), W / 2, H / 2]
        s = least_squares(res, p0, bounds=([-302, 200, 200, 200, -3000, -3000], [-266, 330, 360, 8000, 4000, 4000]))
        if best is None or s.cost < best.cost: best = s
p = best.x; rms = math.sqrt(np.mean(np.square(best.fun)))
x, z, yaw, f, cx, cy = p
print('pose x %.2f z %.2f eye %.2f yaw %.2f f %.0f cx %.0f cy %.0f  rms %.1f px (%.2f%%)' % (x, z, eye, yaw, f, cx, cy, rms, 100 * rms / W))
for l in L:
    u, v = proj(p, l['x'], l['y'], l['z']); print('  %-44s du %+5.0f dv %+5.0f' % (l['name'][:44], u - l['u'], v - l['v']))
# game frame: level camera, principal point centred: frame Wg x Hg, crop offsets
Wg = int(2 * max(cx, W - cx)); Hg = int(2 * max(cy, H - cy)); left = int(Wg / 2 - cx); top = int(Hg / 2 - cy)
vfov = 2 * math.degrees(math.atan((Hg / 2) / f))
cam = '%.2f,%.2f,%.2f,%.2f,0,%.2f' % (x, eye - 1.68, z, yaw, vfov)
print('cam', cam, 'frame', Wg, Hg, 'crop left', left, 'top', top)
if '--out' in sys.argv:
    json.dump({'pose': dict(x=x, z=z, eye=eye, yaw=yaw, f=f, cx=cx, cy=cy), 'rms_px': rms, 'cam': cam, 'frame': [Wg, Hg], 'crop': [left, top, W, H]},
              open(sys.argv[sys.argv.index('--out') + 1], 'w'), indent=1)
