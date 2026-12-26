"""Repair r7 (owner 2026-12-26: lower the red box round Curry to L = -1.44 so the Richards mural stair is 9 risers again;
"where there is no stair, an extra-long, very low-angle slope"; round-7 shot 3: the green area beside the rail corridor /
Columbus garage footbridge rises from the box to its far NE end in ONE long gentle incline, no cliff, no short ramp).
One displacement field D(x, z) (metres, <= 0; walk / paving top = built height + D) for everything east / south-east of the
box: the sculpture court and the east zone EZ (the drive east of the court, the footbridge feet, the parking row / oval
planter / lawn along Robinson's SE face, the rail-side service road between the court and the Orange Line cut):
  * D = -1.51 (paving +0.07 -> -1.44 = L) inside the box (Curry frame u -20..66, v -14..72, the owner's red box);
  * D = 0 where EZ meets ground that stays at grade: the far NE end of the parking row (rail-frame s = 126), the
    robinson-lane walks NE of Robinson's east corner, the rail-side service road at Snell's SE corner (s = -11);
  * free (Neumann) along walls: Robinson Hall (its base is extended), Snell Library (court plinths, sc_warp), the cut;
  * in between D is harmonic (Laplace, sparse solve on a 1 m grid): the gentlest surface joining them, no kinks.
Rail frame: s = x 0.674 - z 0.738 (along the cut, NE +), t = x 0.738 + z 0.674 (across, toward the garage +).
Writes src/world/b/core/_site/court-sc-delta.json (x0 z0 c nx nz F gap ez box d[mm]) and .agent/repair/r7/ez_field.npz.
usage: python3 -I research/buildings/site-terrain/ez_field_r7.py"""
import json, os, math
import numpy as np
from matplotlib.path import Path
from shapely.geometry import Polygon, Point
from shapely.ops import unary_union
import scipy.sparse as sp, scipy.sparse.linalg as spl
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
J = lambda p: json.load(open(os.path.join(REPO, p)))
F = -1.51
A, T = np.array([0.674, -0.738]), np.array([0.738, 0.674])
W = lambda s, t: tuple(s * A + t * T)
CO, TU, NV = np.array([127.4, 113.5]), np.array([0.8813619, -0.47244174]), np.array([-0.47244174, -0.8813619])
CW = lambda u, v: tuple(CO + u * TU + v * NV)
BOX = Polygon([CW(-20, -14), CW(66, -14), CW(66, 72), CW(-20, 72)])
# r8 (owner): the red box as the owner draws it; its west edge is the Snell-Curry court's edge (court-28 / court-29
# flights, island walk), so the court stays higher. Metadata only (maps / audits); the field still uses BOX above.
OWNER_BOX = [[75.76, 59.49], [83.5, 60.5], [86.5, 64.5], [89.5, 68.0], [92.5, 70.5], [95.0, 74.0], [94.5, 78.0], [94.5, 86.0],
             [96.5, 90.0], [96.5, 94.0], [95.5, 98.0], [101.5, 100.0], [104.5, 105.0], [107.5, 108.0], [110.5, 112.0],
             [116.39, 135.29], [192.18, 94.66], [151.55, 18.86]]
OWNER_BOX_NOTE = ('r8: owner red box. West edge = the Snell-Curry court edge (court-28 / court-29 flights, island walk) per '
                  'the owner, not the field box (Curry frame u -20..66, v -14..72) that ez_field_r7 uses for D = F')
# Orange Line cut: campus-side cap edge (cutprobe.mjs on the r6 build): t_cut(s)
_cs = np.array([-30, -15, 0, 15, 30, 45, 60, 75, 90, 105, 120, 150]); _ct = np.array([221.5, 222.0, 222.25, 222.5, 222.75, 223.25, 223.5, 223.75, 224.0, 224.25, 224.75, 224.75])
tcut = lambda s: float(np.interp(s, _cs, _ct))
OSM = J('src/data/osm.json'); B = {b['name']: Polygon(b['p']) for b in OSM['buildings'] if b.get('name') in ('Robinson Hall', 'Snell Library', 'Curry Student Center')}
S0, S1, SR = -11.0, 124.0, 113.4
SB, SE = 62.0, 122.5     # green area: linear from the box's east edge (s ~62) to s 122.5: 60.5 m, 2.5 %          # SW end (Snell SE corner), NE end, Robinson's east corner
band = [W(-25.0, 195.0), W(-25.0, 150.0)] + [W(s, 150.0) for s in np.linspace(-24.0, 64.0, 30)] + [W(64.0, 192.0), W(67.2, 192.0), W(SR, 208.3), W(S1, 208.3)] + [W(s, tcut(s)) for s in np.linspace(S1, S0, 40)] + [W(S0, 212.0)]   # north edge: Robinson's SE face
EZ = Polygon(band).difference(BOX).difference(B['Robinson Hall'].buffer(0.05)).difference(B['Snell Library']).difference(B['Curry Student Center'])
EZ = max(getattr(EZ, 'geoms', [EZ]), key=lambda g: g.area).buffer(0)
# + the strip inside the box east of the court / south of the curry-east lane that no box module covers (pit dump of the
# r7 build: every other box cell is a pit, a GLB court or a building): drawn by ez-drape at D = F (L) too, no 0 -> L cliff
STRIP_E = Polygon([(182.1, 84.0), (188.6, 96.6), (192.2, 94.7), (186.5, 84.0)]).buffer(0.4, join_style=2)
EZ = EZ.union(STRIP_E).buffer(0)
X0, X1, Z0, Z1, C = 105.0, 262.0, 35.0, 205.0, 1.0
nx, nz = int((X1 - X0) / C) + 1, int((Z1 - Z0) / C) + 1
XX, ZZ = np.meshgrid(X0 + np.arange(nx) * C, Z0 + np.arange(nz) * C); P = np.c_[XX.ravel(), ZZ.ravel()]
inside = lambda g: Path(np.array(g.exterior.coords)).contains_points(P).reshape(nz, nx)
box = inside(BOX); dom = inside(EZ) & ~box
SS = P @ A; TT = P @ T
cutw = (TT > np.vectorize(tcut)(SS) - 0.6).reshape(nz, nx) & (SS.reshape(nz, nx) > S0 - 3) & (SS.reshape(nz, nx) < S1 + 3)
wall = (inside(B['Robinson Hall'].buffer(1.5)) | inside(B['Snell Library'].buffer(1.5)) | cutw) & ~dom
Sg, Tg = SS.reshape(nz, nx), TT.reshape(nz, nx)
LIN = F * np.clip((SE - Sg) / (SE - SB), 0, 1)
fix = dom & (Sg >= SB) & ~((Sg > 108) & (Tg < 212.5))          # green area: prescribed linear incline (fringe near the
                                                               # robinson-lane edge beyond Robinson's east corner stays free)
# rail-side service road / sidewalk along the cut (6 m strip): ONE straight incline from Snell's SE corner (s -11, grade)
# to s 55 (F): 66 m, 2.3 %; the court's south half between it and the box is harmonic
SW0, SW1 = -11.0, 55.0
STRIP = dom & (Tg > np.vectorize(tcut)(Sg) - 6.0) & (Sg < SB)
LIN = np.where(STRIP, F * np.clip((Sg - SW0) / (SW1 - SW0), 0, 1), LIN)
fix = fix | STRIP
free = dom & ~fix
idx = -np.ones((nz, nx), int); ids = np.argwhere(free); idx[free] = np.arange(len(ids))
rows, cols, vals = [], [], []; rhs = np.zeros(len(ids))
for k, (j, i) in enumerate(ids):
    deg = 0
    for dj, di in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        jj, ii = j + dj, i + di
        if not (0 <= jj < nz and 0 <= ii < nx) or wall[jj, ii]: continue
        deg += 1
        if free[jj, ii]: rows.append(k); cols.append(idx[jj, ii]); vals.append(-1.0)
        elif fix[jj, ii]: rhs[k] += LIN[jj, ii]
        elif box[jj, ii]: rhs[k] += F
    rows.append(k); cols.append(k); vals.append(float(max(deg, 1)))
M = sp.csr_matrix((vals, (rows, cols)), shape=(len(ids), len(ids)))
sol = spl.spsolve(M, rhs)
D = np.zeros((nz, nx)); D[free] = sol; D[fix] = LIN[fix]; D[box] = F
court = Polygon(J('src/world/b/core/_site/court-plan.json')['court']).buffer(0)
use = inside(EZ.union(court).buffer(4.0))
D[~use] = 0.0
gz, gx = np.gradient(D, C); gr = np.hypot(gx, gz)
core = dom & (np.vectorize(lambda x, z: EZ.buffer(-1.5).contains(Point(x, z)))(XX, ZZ))
print('EZ area %.0f m2, cells %d; grade p50 %.4f p95 %.4f max %.4f' % (EZ.area, dom.sum(), np.percentile(gr[core], 50), np.percentile(gr[core], 95), gr[core].max()))
os.makedirs(os.path.join(REPO, '.agent/repair/r7'), exist_ok=True)
np.savez(os.path.join(REPO, '.agent/repair/r7/ez_field.npz'), D=D, x0=X0, z0=Z0, c=C, dom=dom, box=box, wall=wall)
rr = lambda g: [[round(x, 2), round(z, 2)] for x, z in list(g.exterior.coords)[:-1]]
out = {'note': 'repair r7: sculpture court + east zone displacement D (research/buildings/site-terrain/ez_field_r7.py); d in mm, bilinear; '
               'F = %.2f in the owner box (L -1.44), harmonic to 0 at grade (NE end s 126, Snell SE corner s -11)' % F,
       'x0': X0, 'z0': Z0, 'c': C, 'nx': nx, 'nz': nz, 'F': F,
       'gap': [[111.9, 102.95], [112.1, 102.9], [115.55, 101.07], [118.11, 105.58], [118.7, 106.5], [112.8, 110.9], [111.9, 110.9]],
       'ez': rr(EZ.simplify(0.05)), 'box': OWNER_BOX, 'box_note': OWNER_BOX_NOTE, 'd': [int(round(v * 1000)) for v in D.ravel()]}
json.dump(out, open(os.path.join(REPO, 'src/world/b/core/_site/court-sc-delta.json'), 'w'), separators=(',', ':'))
def at(x, z):
    i = (x - X0) / C; j = (z - Z0) / C; i0, j0 = int(i), int(j); fi, fj = i - i0, j - j0
    return D[j0, i0] * (1 - fi) * (1 - fj) + D[j0, i0 + 1] * fi * (1 - fj) + D[j0 + 1, i0] * (1 - fi) * fj + D[j0 + 1, i0 + 1] * fi * fj
for nm, p in [('DS mouth 185,84', (185, 84)), ('oval planter 197,88', (197, 88)), ('bridge ramp foot 193.2,112.2', (193.2, 112.2)),
              ('bridge stair foot 182.7,123', (182.7, 123.0)), ('dock ramp top 173.2,120', (173.2, 120.0)), ('booth 196,96', (196, 96)),
              ('parking 225,70', (225, 70)), ('parking 240,58', (240, 58)), ('Robinson SE mid 209,68', (209, 68.5)), ('court S tip 151,150', (151, 149.5)),
              ('court lawn S 160,125', (160, 125)), ('sphere 163,104', (163, 104))]:
    print('%-28s D %.2f  walk %.2f' % (nm, at(*p), at(*p) + 0.07))
