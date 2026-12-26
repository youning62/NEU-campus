"""Repair r6 (owner, v5 aerial: the red box round Curry is ONE level; the pond garden behind the Student Center too): the
sculpture court's offset field DSC is F = -0.60 (paving +0.07 -> -0.53 = the Curry walk ring, court-28 / 29) over the
whole court, and rises to 0 only in a band along its outer drive edges (7 m on the rail side, ~8.5 %; 3.5 m on the east
drive, ~15 %), i.e. a short ramp where the box meets the drive. The 8 m of east-drive edge right beside the main path
(185.81,91.18 -> 182.12,84) is a 0.53 concrete edge instead (sc_warp_r4.py FACES, collider in site-sculpture-court.js),
so the path from the east lane into the court stays level. The edge where the court meets site-curry-east's drive DS (z 84,
x 168.8-182.1) is not a 0 edge any more: DS is the box's east lane at -0.53 (box_fields_r6.py) with its own ramp to
the drive mouth at (182-188, 84). Replaces sc_delta.py + sc_delta_r5.py (the old harmonic ramp along the winding path).
Writes src/world/b/core/_site/court-sc-delta.json (grid x0 z0 c nx nz, d in mm) and .agent/terrain/sc/dsc.npy.
usage: python3 -I research/buildings/site-terrain/sc_delta_r6.py"""
import json, os, math
import numpy as np
from matplotlib.path import Path
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
P = json.load(open(os.path.join(REPO, 'src/world/b/core/_site/court-plan.json')))
F = -0.60; XF = 138.0; C = 0.5; RW = 7.0   # paving (+0.07 in the GLB) tops out at -0.53 = the Curry walk ring
X0, X1, Z0, Z1 = 108.0, 194.0, 80.0, 155.0
nx, nz = int((X1 - X0) / C) + 1, int((Z1 - Z0) / C) + 1
xs = X0 + np.arange(nx) * C; zs = Z0 + np.arange(nz) * C
XX, ZZ = np.meshgrid(xs, zs); pts = np.c_[XX.ravel(), ZZ.ravel()]
court = Path(np.array(P['court'])); pit = Path(np.array(P['pit']))
inC = court.contains_points(pts, radius=1e-9).reshape(nz, nx)
inC = inC | Path(np.array(P['court'])).contains_points(pts, radius=0.6).reshape(nz, nx) | Path(np.array(P['court'])).contains_points(pts, radius=-0.6).reshape(nz, nx)
inPit = pit.contains_points(pts).reshape(nz, nx)
dom = inC & ~inPit
# outer (drive) edges = 0: court ring from (149.54,151.68) round the east to (168.82,84.0)
ring = P['court']
def segd(p, a, b):
    a = np.array(a); b = np.array(b); e = b - a; L2 = max(e @ e, 1e-9)
    t = np.clip(((p - a) @ e) / L2, 0, 1); return np.hypot(*(p - a - np.outer(t, e)).T)
i0 = min(range(len(ring)), key=lambda i: math.dist(ring[i], (149.54, 151.68)))
i1 = min(range(len(ring)), key=lambda i: math.dist(ring[i], (185.81, 91.18)))   # r6: not the DS edge (182.12 -> 168.82, z 84) nor the drive edge beside the main path (185.81,91.18 -> 182.12,84: a 0.53 granite-capped edge, sc_warp_r4 FACES)
outer = ring[i0:i1 + 1] if i0 < i1 else ring[i0:] + ring[:i1 + 1]
dd = np.full(len(pts), 1e9); tt = np.full(len(pts), 1e9)
RWE = 3.5   # east-drive edge (z < 107): the court's main path runs 2-4 m inside it, keep its band short
for a, b in zip(outer, outer[1:]):
    d_ = segd(pts, a, b); dd = np.minimum(dd, d_)
    tt = np.minimum(tt, d_ / (RWE if min(a[1], b[1]) < 107 and min(a[0], b[0]) > 180 else RW))
dd = dd.reshape(nz, nx); tt = tt.reshape(nz, nx)
free = dom & np.zeros_like(dom)
D = np.where(dom, F * np.minimum(1.0, tt), 0.0)
from scipy import ndimage
lab, nl = ndimage.label(dom)
it, ch = 0, 0.0
print('iters', it, 'change', ch)
# extend outside the domain (nearest in-domain value) so bilinear lookups near edges stay sane; pit cells = nearest rim
from scipy import ndimage
idx = ndimage.distance_transform_edt(~dom, return_distances=False, return_indices=True)
Dx = D[idx[0], idx[1]]
Dx[~(inC | inPit)] = 0.0
far = ndimage.distance_transform_edt(~(inC | inPit)) * C
Dx[far > 0] = 0.0
gz, gx = np.gradient(D, C)
sl = np.hypot(gx, gz)[dom & (dd > 0.5) & (dd < RW - 0.5)]
print('ramp cells', sl.size, 'slope p50/p95/max %.3f %.3f %.3f' % (np.percentile(sl, 50), np.percentile(sl, 95), sl.max()))
os.makedirs(os.path.join(REPO, '.agent/terrain/sc'), exist_ok=True)
np.save(os.path.join(REPO, '.agent/terrain/sc/dsc.npy'), Dx)
out = {'note': 'repair r6: sculpture court height offset DSC (research/buildings/site-terrain/sc_delta_r6.py); d in mm, bilinear; F over the court, 0 on the outer drive edges with a %.0f m ramp band' % RW,
       'x0': X0, 'z0': Z0, 'c': C, 'nx': nx, 'nz': nz, 'F': F, 'gap': [[111.9, 102.95], [112.1, 102.9], [115.55, 101.07], [118.11, 105.58], [118.7, 106.5], [112.8, 110.9], [111.9, 110.9]], 'd': [int(round(v * 1000)) for v in Dx.ravel()]}
json.dump(out, open(os.path.join(REPO, 'src/world/b/core/_site/court-sc-delta.json'), 'w'), separators=(',', ':'))
def at(x, z):
    i = (x - X0) / C; j = (z - Z0) / C; i0, j0 = int(i), int(j); fi, fj = i - i0, j - j0
    return Dx[j0, i0] * (1 - fi) * (1 - fj) + Dx[j0, i0 + 1] * fi * (1 - fj) + Dx[j0 + 1, i0] * (1 - fi) * fj + Dx[j0 + 1, i0 + 1] * fi * fj
for name, p in [('seam 112,111.5', (112.6, 111.5)), ('island15', (135, 121)), ('path 150,116', (150, 116)), ('sphere', (163, 104)),
                ('pond', (160, 99)), ('main/branch 183,100', (183, 100)), ('NE 181,86', (181, 86)), ('pit N rim 150,126', (150, 126.5)),
                ('pit W rim 140,130', (140.5, 130)), ('curry S 150,100', (150, 101)), ('curry S 165,92', (165, 92))]:
    print('%-22s %.2f' % (name, at(*p)))
