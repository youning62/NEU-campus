"""Fit the BPDA PNF (2019) Level 1/2 plan rasters to the exterior outline (EXP lead).
python3 -I research/interiors/exp/fit_pnf.py <image> <ring: Fg|Fin> <vmax> [s0 tx0 ty0]
Chamfer fit (similarity: scale, rotation, translation) of the exterior ring (plan uv) to the dark line pixels of the
raster. Prints the transform image px <-> plan (u, v) and the RMS distance of the ring samples to the nearest wall pixel."""
import sys, math, pathlib, json
import numpy as np
from PIL import Image
from scipy import ndimage, optimize
ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / 'assets/blender/interiors/exp'))
import georef as G
img, ring, vmax = sys.argv[1], sys.argv[2], float(sys.argv[3])
a = np.asarray(Image.open(img).convert('L')).astype(float)
dark = a < 90
dt = ndimage.distance_transform_edt(~dark)
R = G.RING_UV[ring]
pts = []
for i in range(len(R)):
    p, q = R[i], R[(i + 1) % len(R)]; L = math.hypot(q[0] - p[0], q[1] - p[1]); n = max(1, int(L / 0.5))
    for k in range(n):
        u, v = p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n
        if v <= vmax: pts.append((u, v))
P = np.array(pts)
def tf(x, P=P):
    s, th, tx, ty = x
    c, si = math.cos(th), math.sin(th)
    X = s * (c * P[:, 0] - si * (-P[:, 1])) + tx
    Y = s * (si * P[:, 0] + c * (-P[:, 1])) + ty
    return X, Y
import os
FIXROT = os.environ.get('FIXROT')
def cost(x):
    if FIXROT is not None: x = [x[0], math.radians(float(FIXROT)), x[2], x[3]]
    X, Y = tf(x)
    d = ndimage.map_coordinates(dt, [Y, X], order=1, mode='constant', cval=60)
    return np.mean(np.minimum(d, 25) ** 2)
x0 = [float(v) for v in sys.argv[4:7]] if len(sys.argv) > 6 else [17, 0, 530, 1200]
x0 = [x0[0], 0.0, x0[1], x0[2]]
best = None
for ds in (0.9, 1.0, 1.1):
    for dth in (-0.04, 0, 0.04):
        for dx in (-30, 0, 30):
            for dy in (-30, 0, 30):
                r = optimize.minimize(cost, [x0[0] * ds, dth, x0[2] + dx, x0[3] + dy], method='Nelder-Mead', options={'maxiter': 3000, 'xatol': 1e-4, 'fatol': 1e-4})
                if best is None or r.fun < best.fun: best = r
if FIXROT is not None: best.x[1] = math.radians(float(FIXROT))
s, th, tx, ty = best.x
X, Y = tf(best.x)
d = ndimage.map_coordinates(dt, [Y, X], order=1)
print(json.dumps({'img': img, 'ring': ring, 'px_per_m': round(s, 3), 'rot_deg': round(math.degrees(th), 3), 't': [round(tx, 1), round(ty, 1)],
                  'rms_px': round(float(np.sqrt(np.mean(np.minimum(d, 25) ** 2))), 2), 'rms_m': round(float(np.sqrt(np.mean(np.minimum(d, 25) ** 2))) / s, 2),
                  'median_m': round(float(np.median(d)) / s, 2), 'p90_m': round(float(np.percentile(d, 90)) / s, 2)}))
out = Image.open(img).convert('RGB')
from PIL import ImageDraw
dr = ImageDraw.Draw(out)
for ringname, col in (('F', (255, 0, 0)), ('Fg', (0, 160, 255)), ('Fin', (0, 200, 0))):
    RR = np.array(G.RING_UV[ringname]); XX, YY = tf(best.x, RR)
    dr.line(list(zip(XX, YY)) + [(XX[0], YY[0])], fill=col, width=2)
outp = ROOT / '.agent/exp-lead/fit' / (pathlib.Path(img).stem + f'_{ring}.png')
out.save(outp); print(outp)
