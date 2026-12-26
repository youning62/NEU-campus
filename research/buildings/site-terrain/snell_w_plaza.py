"""Terrain r1: the Snell Library WEST plaza (between Snell Engineering's NE face and Snell's west stairs / terrace, from the
Snell-Curry court down to the Egan sett landing at the ISEC grand-stair foot) lowered onto the real ground.
Real ground: USGS 3DEP 2021 1 m DEM (game y = NAVD88 - 3.60), smoothed (gaussian sigma 1.5 m) = BASE.
plazaY = BASE + DELTA, DELTA harmonic (discrete Laplace) with these fixed values (Dirichlet):
  * -0.38 along Snell's west-stair feet (snell-library r13: west-north flight v -3.47, corner fan, west flights u 58.97,
          v -0.5..14 in its frame) and the ADA ramp foot
  * 0.00  along the e3 lower-flight foot (u 67.77, v 31.2..37.7) and round the Egan sett landing / garden / ISEC stair
          foot: owner photos snell-42 (solved) + isec-exp-22 show the e3 foot, the sett landing and the ISEC first tread
          on ONE continuous paved surface, and the ISEC stair is 2 x 13 risers from it (coordinator decision 2026-12-24)
  * -0.30 along Snell's nwWest stair foot (u 41.8-47.8, r2: Snell r14), 0.00 along the rest of the NW stair foot, the Snell-Curry court edge and the north edge (ground unchanged there)
  * 0.00  along Snell Engineering's NE stoop / ramp foot line (4.6 m off its face): its terrace (+0.9), 5-riser stoop
          and side ramp end at 0, and the DEM paving does rise to ~-0.1..-0.2 there, so the plaza ramps back up
          (no extra stoop; the DEM shows no step)
  Building faces / Snell's ramps (their own side walls) are free (Neumann).
Domain: x 49..90, z 118..180 minus Snell (u <= 56 / stair + ramp footprints), Snell Engineering + strip, Egan corner,
the Snell-Curry court domain (court-delta.json).
Writes src/world/b/core/_site/snell-w-plaza.json {x0,z0,c,nx,nz,y (int16 mm, row-major z then x), mask, holes, fixed}.
usage: python3 -I research/buildings/site-terrain/snell_w_plaza.py <dem.npz> [png]"""
import json, os, sys, math
import numpy as np
from shapely.geometry import Polygon, Point, LineString, box
from shapely.ops import unary_union
from matplotlib.path import Path
import scipy.sparse as sp, scipy.sparse.linalg as spl
from scipy.ndimage import gaussian_filter
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, HERE)
from dem import DEM
J = lambda p: json.load(open(os.path.join(REPO, p)))
dem = DEM(sys.argv[1]); DATUM = 3.60

SN = J('src/world/b/core/_site/snell-undercroft-plan.json'); FR = SN['frame']
W = lambda u, v: (FR['o'][0] + u * FR['u'][0] + v * FR['v'][0], FR['o'][1] + u * FR['u'][1] + v * FR['v'][1])
EG = J('src/world/b/core/_site/egan-plan.json')
CD = J('src/world/b/core/_site/court-delta.json')
# --- Snell Library: building + terrace (u <= 56), west stairs (to their foot u 58.97, v -0.5..14), ADA ramp + e3 landing /
# lower flight (to the e3 foot u 67.77, v 31.2..37.7), adaSouth ramp (u ~66.2 at v 45.6)
snell = Polygon([W(-80, -0.5), W(56, -0.5), W(56, 80), W(-80, 80)])
west_st = Polygon([W(55.5, -0.5), W(58.97, -0.5), W(58.97, 14.0), W(55.5, 14.0)])
ada = Polygon([W(55.5, 14.0), W(60.85, 14.0), W(64.2, 31.2), W(67.77, 31.2), W(67.77, 37.7), W(65.5, 37.7), W(67.0, 45.6), W(55.5, 46.0)])
nw_st = Polygon([W(32.3, -2.66), W(48.2, -2.66), W(48.2, 0.2), W(32.3, 0.2)])
# west-north flight (u 53.3-56, out -v) + the corner fan at (56, -0.5) (r 9 x 0.33) + the west flights: one foot line at -0.38
FAN = [(56.0 + 2.97 * math.sin(a), -0.5 - 2.97 * math.cos(a)) for a in np.linspace(0, math.pi / 2, 9)]
west_nw = Polygon([W(53.3, -0.5), W(53.3, -3.47)] + [W(u, v) for u, v in FAN] + [W(58.97, -0.5)])
WEST_FOOT = LineString([W(53.3, -3.47)] + [W(u, v) for u, v in FAN] + [W(58.97, 14.0), W(60.85, 14.0)])
E3_FOOT = LineString([W(67.77, 31.2), W(67.77, 37.7)])
NW_FOOT = LineString([W(32.3, -2.66), W(48.2, -2.66)])
NW_WEST_FOOT = LineString([W(41.8, -2.66), W(47.8, -2.66)])   # r2: Snell r14 moved nwWest's foot to -0.30 (no 22% kink)
NW_FOOT_Y = -0.30
# r2: the walkable pits of Snell's stairs end at their LAST TREAD edge, not at the foot line used above (westA-C / corner /
# westNorth: 8 treads x 0.33 = 2.64 m from the top edge; nwWest 7 x 0.326 = 2.28). The plaza mask must reach under them
# (0.3 m overlap; highest pit wins, so the tread beats the lower plaza there), or the strip between is plain ground at 0.
def _rect(u0, u1, v0, v1): return Polygon([W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)])
ST_PITS = unary_union([_rect(53.3, 56.0, -3.14, -0.5), _rect(56.0, 58.64, -3.14, -0.5), _rect(56.0, 58.64, -0.5, 14.0),
                       _rect(41.8, 47.8, -2.28, 0.2)])
FOOT_BAND = unary_union([unary_union([west_st, west_nw]).difference(ST_PITS.buffer(-0.3)).intersection(WEST_FOOT.buffer(1.0)),
                         nw_st.difference(ST_PITS.buffer(-0.3)).intersection(NW_WEST_FOOT.buffer(1.0))]).buffer(0)
SN_X = unary_union([snell, west_st, west_nw, ada, nw_st])
# --- Snell Engineering + its NE terrace strip (stoop / ramp foot at d 4.6)
SE_POLY = [[17.7, 193.9], [2.4, 168.4], [1.0, 165.9], [40.8, 143.1], [57.1, 171.1], [33.3, 184.9]]
a, b = np.array([57.1, 171.1]), np.array([40.8, 143.1]); t = (b - a) / np.linalg.norm(b - a); n = np.array([-t[1], t[0]])
if n[0] < 0: n = -n
DS = 4.6
strip = Polygon([tuple(a - t * 0.6), tuple(b + t * 0.6), tuple(b + t * 0.6 + n * DS), tuple(a - t * 0.6 + n * DS)])
SE_X = unary_union([Polygon(SE_POLY), strip])
SE_FOOT = LineString([tuple(a - t * 0.6 + n * DS), tuple(b + t * 0.6 + n * DS)])
# --- Egan corner: sett landing circle, garden bed, ISEC stair (foot (65.5,178.6) -> top (67.6,187.8), ~5 m wide)
sf, stp = np.array([65.5, 178.6]), np.array([67.6, 187.8]); sa = (stp - sf) / np.linalg.norm(stp - sf); sn_ = np.array([-sa[1], sa[0]])
isec = Polygon([tuple(sf - sn_ * 3), tuple(sf + sn_ * 3), tuple(stp + sn_ * 3), tuple(stp - sn_ * 3)])
EG_X = unary_union([Point(*EG['C']).buffer(EG['R'], 32), Polygon(EG.get('garden0', EG['garden'])).buffer(0), Polygon(EG['land']).buffer(0), isec,
                    box(55.0, 179.0, 95.0, 200.0),
                    Polygon([(57.1, 171.1), (62.0, 171.6), (62.0, 200.0), (20.0, 200.0), (20.0, 191.0)])])   # Egan courtyard (S of Snell Eng's SE face)
COURT = Polygon(CD['domain']).buffer(0)
dom = box(49.0, 118.0, 90.0, 180.0).difference(unary_union([SN_X, SE_X, EG_X, COURT])).buffer(0)
dom = max(getattr(dom, 'geoms', [dom]), key=lambda g: g.area)
dom = dom.buffer(-0.01).buffer(0.01)
# r2: the stair cheeks (westNorth W side u 53.3, nw stair E side u 48.2) are side walls, not feet: free (was 0 -> 22% kink)
CHEEKS = [LineString([W(53.3, -0.5), W(53.3, -3.2)]), LineString([W(48.2, 0.2), W(48.2, -2.4)])]
FREE = unary_union(CHEEKS + [snell.boundary, ada.boundary.difference(E3_FOOT.buffer(0.3)).difference(WEST_FOOT.buffer(0.3)), Polygon(SE_POLY).boundary])

c = 0.5
x0, z0, x1, z1 = dom.bounds; x0 -= 1.5; z0 -= 1.5; x1 += 1.5; z1 += 1.5
nx, nz = int((x1 - x0) / c) + 1, int((z1 - z0) / c) + 1
XS = x0 + np.arange(nx) * c; ZS = z0 + np.arange(nz) * c
XX, ZZ = np.meshgrid(XS, ZS)
RAW = dem(XX, ZZ) - DATUM
inside = Path(np.array(dom.exterior.coords)).contains_points(np.c_[XX.ravel(), ZZ.ravel()]).reshape(nz, nx)
for h in dom.interiors:
    inside &= ~Path(np.array(h.coords)).contains_points(np.c_[XX.ravel(), ZZ.ravel()]).reshape(nz, nx)

# BASE: the DEM smoothed over plaza cells only (normalized convolution, sigma 1.5 m), so the terraces / stairs / Snell
# Engineering's raised entry next to the domain do not bleed into it
far = unary_union([SN_X, SE_X, EG_X]).buffer(1.2)
mk = inside & ~Path(np.array(far.exterior.coords) if far.geom_type == 'Polygon' else np.zeros((3, 2))).contains_points(np.c_[XX.ravel(), ZZ.ravel()]).reshape(nz, nx) if far.geom_type == 'Polygon' else inside.copy()
if far.geom_type != 'Polygon':
    for g in far.geoms: mk &= ~Path(np.array(g.exterior.coords)).contains_points(np.c_[XX.ravel(), ZZ.ravel()]).reshape(nz, nx)
mk = mk.astype(float)
BASE = gaussian_filter(np.nan_to_num(RAW) * mk, 3.0) / np.maximum(gaussian_filter(mk, 3.0), 1e-6)
BASE = np.where(gaussian_filter(mk, 3.0) > 1e-3, BASE, 0.0)
def bval(x, z):
    """target plazaY just outside the domain at (x,z): number (Dirichlet) or None (Neumann)"""
    p = Point(x, z)
    if WEST_FOOT.distance(p) < 0.8: return -0.38
    if E3_FOOT.distance(p) < 0.8: return 0.0
    if NW_WEST_FOOT.distance(p) < 0.8: return NW_FOOT_Y
    if FREE.distance(p) < 0.8 and not SE_FOOT.distance(p) < 0.8: return None
    return 0.0
idx = -np.ones((nz, nx), int); unk = list(zip(*np.nonzero(inside)))
for k, (j, i) in enumerate(unk): idx[j, i] = k
A = sp.lil_matrix((len(unk), len(unk))); rhs = np.zeros(len(unk)); cache = {}
for k, (j, i) in enumerate(unk):
    diag = 0
    for dj, di in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        jj, ii = j + dj, i + di
        if inside[jj, ii]:
            diag += 1; A[k, idx[jj, ii]] -= 1
        else:
            key = (jj, ii)
            if key not in cache:
                xm, zm = (XS[i] + XS[ii]) / 2, (ZS[j] + ZS[jj]) / 2
                v = bval(xm, zm); cache[key] = None if v is None else v - BASE[jj, ii]   # Delta = target - base
            v = cache[key]
            if v is None: continue
            diag += 1; rhs[k] += v
    A[k, k] = diag if diag else 1
sol = spl.spsolve(A.tocsr(), rhs)
Y = np.zeros((nz, nx)); Dl = np.zeros((nz, nx))
for k, (j, i) in enumerate(unk): Dl[j, i] = sol[k]
Y[inside] = (BASE + Dl)[inside]
Y = np.minimum(Y, 0.0)                                # never above grade
# extend 2 cells outward for bilinear sampling at the edge
ext = np.where(inside, Y, 0.0); ins2 = inside.copy()
for _ in range(6):                                    # r2: 6 cells (3 m): covers the stair-foot bands
    nxt = ext.copy(); m2 = ins2.copy()
    for (j, i) in zip(*np.nonzero(~ins2)):
        vals = [ext[jj, ii] for jj, ii in ((j + 1, i), (j - 1, i), (j, i + 1), (j, i - 1)) if 0 <= jj < nz and 0 <= ii < nx and ins2[jj, ii]]
        if vals: nxt[j, i] = sum(vals) / len(vals); m2[j, i] = True
    ext, ins2 = nxt, m2
SENT = -32768                                         # r2: no value (consumers blend valid cells only)
cells = [box(XS[i] - c / 2, ZS[j] - c / 2, XS[i] + c / 2, ZS[j] + c / 2) for (j, i) in zip(*np.nonzero(inside & (Y < -0.02)))]
low = unary_union([unary_union(cells).intersection(dom), FOOT_BAND]).buffer(0.02).buffer(-0.02).simplify(0.05)
polys = [g for g in getattr(low, "geoms", [low]) if g.area > 3.0]
gz, gx = np.gradient(np.where(inside, Y, np.nan), c)
SL = np.hypot(gx, gz); slope = SL[inside]; slope = slope[np.isfinite(slope)]
for (j, i) in zip(*np.nonzero(np.nan_to_num(SL) > 0.12)): print('   steep %.1f%% at (%.1f, %.1f)' % (SL[j, i] * 100, XS[i], ZS[j]))
R = lambda g: [[round(x, 3), round(z, 3)] for x, z in g.coords[:-1]]
out = {'note': 'research/buildings/site-terrain/snell_w_plaza.py (USGS 3DEP 2021 1 m DEM, game y = NAVD88 - 3.60)',
       'x0': round(float(XS[0]), 3), 'z0': round(float(ZS[0]), 3), 'c': c, 'nx': nx, 'nz': nz,
       'y': [int(round(v * 1000)) if ok else SENT for v, ok in zip(ext.ravel(), ins2.ravel())], 'nodata': SENT,
       'mask': [R(g.exterior) for g in polys], 'holes': [[R(h) for h in g.interiors] for g in polys],
       'domain': R(dom.exterior),
       'fixed': {'westStairFoot': -0.38, 'e3Foot': 0.0, 'eganLanding': 0.0, 'snellEngFoot': 0.0, 'nwStairFoot': 0.0, 'nwWestStairFoot': NW_FOOT_Y}}
json.dump(out, open(os.path.join(REPO, 'src/world/b/core/_site/snell-w-plaza.json'), 'w'), separators=(',', ':'))
def at(x, z):
    i = (x - XS[0]) / c; j = (z - ZS[0]) / c; i0, j0 = int(i), int(j); fi, fj = i - i0, j - j0
    if not (0 <= i0 < nx - 1 and 0 <= j0 < nz - 1): return float('nan')
    if not (ins2[j0, i0] and ins2[j0, i0 + 1] and ins2[j0 + 1, i0] and ins2[j0 + 1, i0 + 1]): return float('nan')
    E = ext; return E[j0, i0] * (1 - fi) * (1 - fj) + E[j0, i0 + 1] * fi * (1 - fj) + E[j0 + 1, i0] * (1 - fi) * fj + E[j0 + 1, i0 + 1] * fi * fj
print('grid', nx, nz, 'cells', len(unk), 'lowered polys', len(polys), 'area %.0f' % low.area,
      'slope max %.1f%% p95 %.1f%% p50 %.1f%%' % (slope.max() * 100, np.percentile(slope, 95) * 100, np.percentile(slope, 50) * 100))
rows = {'z135 x60': (60, 135), 'z135 x68': (68, 135), 'z145 x58': (58, 145), 'z152 west foot': (65.0, 152.5), 'z160 x60': (60, 160),
        'z160 x66': (66, 160), 'z165 x62': (62, 165), 'z170 x64 (landing N)': (64, 168), 'e3 foot': (68.9, 175.5), 'snell eng stoop': (49.8, 157.6),
        'z128 x62': (62, 128)}
for k, (x, z) in rows.items(): print('  %-22s %6.1f %6.1f  y %+.2f   dem %+.2f' % (k, x, z, at(x, z), dem(x, z) - DATUM))
if len(sys.argv) > 2:
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    fig, ax = plt.subplots(1, 2, figsize=(14, 8))
    for a_, (img, ttl) in zip(ax, [(np.where(inside, Y, np.nan), 'plazaY'), (np.where(inside, Y - (dem(XX, ZZ) - DATUM), np.nan), 'plazaY - DEM')]):
        im = a_.imshow(img, origin='lower', extent=[XS[0], XS[-1], ZS[0], ZS[-1]], cmap='viridis' if ttl == 'plazaY' else 'RdBu', vmin=-0.8 if ttl == 'plazaY' else -0.5, vmax=0 if ttl == 'plazaY' else 0.5)
        if ttl == 'plazaY': a_.contour(XS, ZS, np.where(inside, Y, np.nan), levels=np.arange(-0.8, 0.01, 0.1), colors='k', linewidths=0.5)
        a_.invert_yaxis(); a_.set_title(ttl); a_.set_aspect('equal'); plt.colorbar(im, ax=a_)
        for g in [SN_X, SE_X, EG_X]:
            for gg in getattr(g, 'geoms', [g]): a_.plot(*gg.exterior.xy, 'r-', lw=0.6)
        a_.set_xlim(38, 92); a_.set_ylim(182, 116)
    plt.savefig(sys.argv[2], dpi=90, bbox_inches='tight')
