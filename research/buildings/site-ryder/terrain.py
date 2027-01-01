"""Ryder Hall surroundings: height field for the bank south of Ryder Lot, Ruggles St and its road-only tie-in east.

Owner 2026-12-31: rebuild Ryder Hall's surroundings 1:1, do not touch the Ruggles side; Ruggles St may be raised as a
road surface only (road + sidewalks), ramping back to the existing ground east of the scope line (about 35 m along
the road). The SITE model builds closed retaining walls on the crease lines written here (scope line, strip sides).

Height reference: game 0 = Ryder Lot / the walkway at the stair foot = DEM2021 - DEM_OFF (Ryder's base is DEM - 3.15,
the walkway at the stair foot is 0.25 m above it; the plinth covers that). So the stair drop is exactly the DEM drop.

Field, west of the scope line (CUT):
  Hc = max(0, T) * W * (1 - hold)
  T     DEM2021 - DEM_OFF, Gaussian SIG_T (bare earth, 1 m DEM)
  hold  1 on Ryder Lot (groundplan Parking), the south apron, the walkway (every grid node of every cell they touch,
        so bilinear h is exactly 0 inside them), z < HOLD_Z (Ryder, Leon St north of the lot entrance) and within
        BLD_PAD of every building footprint; blends to 0 over HOLD_BLEND (BLD_BLEND for buildings) outside them.
        Re-applied after smoothing, so those areas are exactly 0.
  W     1 in the core (bank + Ruggles St up to SOUTH_PAD beyond its south curb + Leon St south end); TAPER m cosine
        taper outside it; Ruggles St west of Leon St fades 1 -> 0 between WEST_FADE x.
Tie-in strip, east of CUT, |n| <= STRIP_HALF from the Ruggles St centreline (SITE's strip walls stand there):
  Hs(s, n) = Hc(cut point at lateral offset n) * smoothstep ramp 1 -> 0 over L_TIE along the road from the cut.
  So it starts at exactly the road's height at the scope line, for every lateral offset.
Crisp edges ("creases", SITE 2026-12-31): H = 0 east of CUT outside the strip, for |n| > STRIP_HALF, and inside the
stair footprint STAIR_POLY (a closed solid from y -0.3; level landing band beyond its top edge, see STAIR_GP). Exact, not on the grid: field.js clips with the `keep`
polygons and `stair.poly` (point-in-polygon), so there is a vertical step on each crease and no 1 m bilinear berm.
The grid h is the field EXTENDED EXT m past the creases (nearest raised value) and smoothed (SIG_H) after that, so
bilinear sampling on the raised side is never pulled down by the zero side. Sample h only on the raised side, or
apply the same clip:  H(x, z) = inside(keep) and not inside(stair.poly) ? bilinear(h) : 0.
The crease polylines (where the step is > 0) are in terrain.json `crease`.

Ruggles busway deck (owner, after the Ryder rebuild: "抬高 Ruggles 平台", the strip between the busway wall and the Orange
Line trench up to the stair-top level, Ruggles St connecting to it without going down): a second layer `deck` with its
own 1 m grid and keep polygon K2 (see the DECK block). Precedence (= field.js H):
  inside the stair footprint -> 0; inside the tie-in strip -> bilinear(h); inside K2 -> bilinear(deck.h);
  west of the scope line -> bilinear(h); else 0.
So crease 0 (CUT from the stair foot to the north kerb) and the strip's north wall are gone; the deck has its own creases:
'pit' (over the trench's NW wall and the portal lintel: SITE raises a wall from the greenline wall tops), 'wall' (the
deck's NE end, facing the station forecourt at 0), 'none' (the busway wall keep line: the busway wall is the structure).

Writes src/world/b/westvillage/_site-ryder/terrain.json:
  {x0, z0, step, nx, nz, h (cm, row-major z then x, extended past creases), keep [polygons], crease [polylines],
   crease_layer [0 main / 1 deck per crease: the grid its raised side samples], crease_kind ['wall' | 'pit' | 'none' |
   'stair' per crease: what SITE builds on it, 'stair' = the stair solid closes it],
   stair {poly, gp, cheek, landing, se, foot, top, h_landing, landing_pt, band}, zone (outline: within ZONE_PAD
   of H >= ZONE_MIN, both layers), deck {x0, z0, step, nx, nz, h, keep (K2), over (keep polygons K2 wins over), pit},
   tie {...}, pts {name: [x, z, H]}}
Run: python3 -I research/buildings/site-ryder/terrain.py [--dem=/path/dem2021.npz] [--png=preview.png]
"""
import sys, os, json, math
import numpy as np
from scipy import ndimage
from matplotlib.path import Path
from shapely.geometry import Polygon, box as sbox

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'research', 'buildings', 'site-terrain'))
from dem import DEM  # noqa: E402

args = dict(a.split('=', 1) for a in sys.argv[1:] if a.startswith('--') and '=' in a)
DEMF = args.get('--dem', os.path.join(ROOT, '..', 'dem', 'dem2021.npz'))
OUT = os.path.join(ROOT, 'src', 'world', 'b', 'westvillage', '_site-ryder', 'terrain.json')

# ---------------------------------------------------------------- constants
X0, X1, Z0, Z1, ST = -222.0, -70.0, 385.0, 500.0, 1.0   # grid (m)
DEM_OFF = 3.4          # game y = DEM2021 - DEM_OFF
SIG_T = 1.0            # Gaussian sigma on the DEM (m)
SIG_H = 0.6            # final smoothing (m), on the extended field
HOLD_Z = 392.0         # everything north of this z stays 0 (Ryder, Leon St north of the lot entrance)
HOLD_BLEND = 2.0       # lot / apron / walkway hold blend outside the polygons (m)
BLD_PAD, BLD_BLEND = 2.0, 3.0   # 0 within BLD_PAD of a building footprint, blending to the field over BLD_BLEND (m)
TAPER = 12.0           # cosine taper outside the core (m)
SOUTH_PAD = 0.4        # core reaches this far beyond Ruggles St's south outer curb (west of CUT: the whole sidewalk)
WEST_FADE = (-218.0, -190.0)    # Ruggles St west of Leon St: 0 at the first x, 1 at the second
L_TIE = 35.0           # tie-in ramp length along Ruggles St east of the scope line (m)
STRIP_HALF = 8.75      # tie-in strip half width (SITE's strip walls stand on |n| = 8.75; NOTE the game's outer curbs
                       # are at n -16.0 / +10.6..11.7 there, so the sidewalks outside 8.75 stay at 0)
EXT = 3.0              # grid extension past the creases (> 4 SIG_H)
ZONE_PAD = 0.15        # zone = everything within this of H >= ZONE_MIN (m; distance contour on a 0.1 m raster,
ZONE_MIN = 0.01        # simplified to ZONE_TOL): on the zero side of a crease it stays inside SITE's walls (0.3 m) /
ZONE_TOL = 0.04        # the stair solid and contains field.js's draped step (BIAS 0.12 m); where H fades out
                       # (< 1 cm) the ground is left as it is. The drape draws the outline with the stencil (exact).
# stair (OSM highway=steps; SITE solid footprint): groundplan Sidewalk 8602 (SE edge A-B on the busway side, top
# edge B-C, NW edge C-D, foot edge D-A) + the NW cheek wall STAIR_CHEEK outside C-D + the top landing slab
# STAIR_LAND past B-C + STAIR_SE past A-B (SITE's 0.5 m busway wall stands SE of A-B: H = 0 over it, and field.js's
# draped step, 0.04..0.2 m inside the zero side, lands inside the wall). H = 0 inside.
# Landing band (SITE 2026-12-31): the field is level at stair.h_landing (its value 0.5 m outside the top edge
# midpoint) from the top edge to LAND_BAND m beyond it, across the stair (pB..pC) + LAND_SIDE m each side, grid
# nodes within 1.45 m of that rectangle (so bilinear is exactly level inside it), blending out over LAND_BLEND m.
STAIR_GP = [(-102.6, 413.65), (-107.2, 420.0), (-109.5, 418.35), (-104.95, 411.95)]
STAIR_CHEEK, STAIR_LAND, STAIR_SE = 0.35, 0.3, 0.5
LAND_BAND, LAND_SIDE, LAND_BLEND = 1.5, 0.5, 2.0
STAIR_FOOT, STAIR_TOP = (-104.0, 413.1), (-108.5, 419.4)   # OSM steps line (reference)

# Ruggles St centreline (OSM, game data), west -> east
RC = [(-215.1, 394.4), (-189.6, 408.3), (-185.9, 410.4), (-175.0, 416.3), (-162.7, 423.0), (-159.9, 424.5), (-147.7, 431.1),
      (-145.6, 432.1), (-142.5, 433.8), (-139.5, 435.5), (-135.9, 437.5), (-132.2, 439.7), (-131.4, 440.2), (-127.9, 442.3),
      (-123.9, 444.9), (-119.1, 448.5), (-112.0, 454.4), (-109.8, 456.4), (-106.7, 459.4), (-104.5, 461.6), (-102.2, 464.1),
      (-100.7, 465.7), (-99.7, 466.8), (-98.3, 468.6), (-97.0, 470.2), (-95.7, 471.8), (-93.5, 474.7), (-91.5, 477.4),
      (-89.8, 480.0), (-85.1, 487.3), (-80.1, 495.6), (-78.2, 498.9), (-71.4, 510.3)]
# scope line: busway wall SW end, past the stair-top connector, to the Ruggles St north kerb, on south across the road
CUT = [(-89.95, 397.1), (-102.6, 413.65), (-110.5, 431.0), (-113.0, 442.0), (-125.0, 474.9)]
# south outer curb of Ruggles St, lateral offset n from RC (+ = south), by arc length s from Leon St (-175.0, 416.3).
# Measured on the game's ground-curb mesh (ground/plan.js, BPDA groundplan), build .agent/ryder/b, 2026-12-31. East
# of CUT: road n -7.9..+7.3, north sidewalk to the curb at n -16.0, south sidewalk to the curb in this table.
S_CURB = [(-60, 11.1), (56, 11.1), (64, 11.1), (66, 10.8), (68, 10.7), (70, 10.8), (72, 11.0), (74, 11.2), (76, 11.3),
          (78, 11.4), (80, 11.5), (82, 11.6), (84, 11.7), (90, 11.7), (92, 11.6), (94, 11.5), (96, 11.3), (98, 11.2),
          (100, 11.0), (102, 10.8), (140, 10.8)]

# Ruggles busway deck (layer 1, the DECK block). Station frame (ruggles-station.js E1, E2, U0, V0): U along the tracks
# (NE), V across them (SE, 0 = the wing's NW facade).
SE1, SE2, SU0, SV0 = (0.6740604, -0.7386762), (0.7386762, 0.6740604), -304.2227, 200.9572
# Orange Line open trench SW of the station (src/world/greenline/corridor.js: the open pit sHallB..sPortal between the
# hall lintel and the portal lintel; values from its alignment R): NW face R.off(s, PIT_DR) every 4 m from the NE end s0
# (1963.96) to the portal end s1 (2007.96); at each end the centreline point c and the direction d (+s, towards the
# portal; n = (d.z, -d.x) points to the SE face); PIT_DL1 = the SE face offset at s1. Greenline wall and lintel tops: PIT_TOP.
PIT_NW = [(-69.991, 393.304), (-72.52, 396.403), (-75.049, 399.502), (-77.577, 402.602), (-80.106, 405.701), (-82.635, 408.8),
          (-85.178, 412.011), (-87.606, 415.19), (-90.034, 418.368), (-92.462, 421.547), (-94.89, 424.726), (-97.318, 427.905)]
PIT_C0, PIT_D0 = (-67.667, 395.2), (-0.63218, 0.77482)
PIT_C1, PIT_D1 = (-94.934, 429.726), (-0.60701, 0.7947)
PIT_DR, PIT_DL1, PIT_TOP = -3.0, 33.033, 1.0
BW_LINE = [(-70.5, 372.1), (-80.7, 385.1), (-89.95, 397.1), (-102.6, 413.65), (-107.2, 420.0)]   # busway wall NW face (plan.py BW)
DECK_PIT = 0.3         # K2 stops this far out from the trench's faces (over its 0.45 m walls / the 0.8 m lintels)
PIT_RECESS = 0.02      # SITE's pit walls: outer face this far behind the trench face (no coplanar faces with greenline)
DECK_WALL = 0.3        # K2 starts this far SE of the busway wall's NW face (inside its 0.5 m body)
DECK_OVER = 1.5        # K2 reaches this far west of CUT and wins over WEST there (the wedge SE of the stair's wall)
DECK_STRIP = 0.25      # K2 overlaps the tie-in strip by this (the strip wins)
DECK_VMAX = 53.0       # K2's SE limit SW of the trench (V; the trench's SE face is at V 51.5 at the portal)
DECK_WN = 8.0          # across Ruggles St's north sidewalk: the strip's north edge value -> the busway profile over this (m)
SIG_DP = 3.0           # busway profile smoothing along U (m)
DECK_BLEND = 3.0       # blend to the main field next to its raised nodes (m)

xs = np.arange(X0, X1 + 1e-6, ST); zs = np.arange(Z0, Z1 + 1e-6, ST)
XX, ZZ = np.meshgrid(xs, zs)
P = np.c_[XX.ravel(), ZZ.ravel()]

def poly_mask(poly, pts=P, shape=XX.shape):
    return Path(np.asarray(poly)).contains_points(pts).reshape(shape)

def bil(G, x, z):
    """bilinear sample of a grid array at world points"""
    x = np.asarray(x, float); z = np.asarray(z, float)
    return ndimage.map_coordinates(G, [(z - Z0) / ST, (x - X0) / ST], order=1, mode='nearest')

gp = json.load(open(os.path.join(ROOT, 'research', 'streets', 'groundplan.json')))
def gp_pick(layer, bb):
    out = []
    for f in gp[layer]:
        p = np.asarray(f['p']); c = (p[:, 0].min(), p[:, 0].max(), p[:, 1].min(), p[:, 1].max())
        if all(abs(c[i] - bb[i]) < 0.6 for i in range(4)): out.append(f['p'])
    assert len(out) == 1, (layer, bb, len(out))
    return out[0]

# ---------------------------------------------------------------- road frame (s along RC from Leon St, n lateral)
RCa = np.asarray(RC, float)
cum = np.r_[0, np.cumsum(np.linalg.norm(np.diff(RCa, axis=0), axis=1))]
S_LEON = cum[3]                                       # RC[3] = Leon St
def proj(px, pz):
    """(s, n) of points: s arc length from Leon St, n lateral (+ south / right of travel west -> east)"""
    px = np.asarray(px, float); pz = np.asarray(pz, float)
    best = np.full(px.shape, 1e18); s = np.zeros(px.shape); n = np.zeros(px.shape)
    for i in range(len(RCa) - 1):
        a, b = RCa[i], RCa[i + 1]; v = b - a; L = np.linalg.norm(v)
        t = np.clip(((px - a[0]) * v[0] + (pz - a[1]) * v[1]) / (L * L), 0, 1)
        dx = px - a[0] - t * v[0]; dz = pz - a[1] - t * v[1]; d = dx * dx + dz * dz
        upd = d < best
        best = np.where(upd, d, best); s = np.where(upd, cum[i] + t * L - S_LEON, s)
        n = np.where(upd, (v[0] * dz - v[1] * dx) / L, n)
    return s, n
def at_sn(s, n):
    """world point of road frame (s, n)"""
    s = np.asarray(s, float) + S_LEON; n = np.asarray(n, float)
    i = np.clip(np.searchsorted(cum, s) - 1, 0, len(RCa) - 2)
    a = RCa[i]; b = RCa[i + 1]; v = (b - a) / np.linalg.norm(b - a, axis=-1, keepdims=True)
    p = a + v * (s - cum[i])[..., None]
    return p + np.stack([-v[..., 1], v[..., 0]], -1) * n[..., None]
s_curb = lambda s: np.interp(s, [a for a, b in S_CURB], [b for a, b in S_CURB])

# ---------------------------------------------------------------- scope line: WEST = everything west of CUT
def ext_line(pts, d0, d1):
    pts = np.asarray(pts, float)
    a = pts[0] + (pts[0] - pts[1]) / np.linalg.norm(pts[0] - pts[1]) * d0
    b = pts[-1] + (pts[-1] - pts[-2]) / np.linalg.norm(pts[-1] - pts[-2]) * d1
    return np.vstack([a, pts, b])
CUTX = ext_line(CUT, 40, 60)
WEST = [tuple(p) for p in CUTX] + [(X0 - 30, Z1 + 30), (X0 - 30, Z0 - 30)]   # everything west of the cut
west = poly_mask(WEST)
EAST = [(X1 + 400, Z0 - 400)] + [tuple(p) for p in CUTX] + [(X1 + 400, Z1 + 400)]  # east of the cut (building test only)

# ---------------------------------------------------------------- T
D = DEM(DEMF)
T = D(XX.ravel(), ZZ.ravel()).reshape(XX.shape) - DEM_OFF
# normalised Gaussian: the stair's own cut (STAIR_GP + 0.5 m) and the Ruggles side (busway deck, Orange Line trench)
# do not pull the bank / the stair top landing down
Tw = (west & ~ndimage.binary_dilation(poly_mask(STAIR_GP), iterations=1) & np.isfinite(T)).astype(float)
T = ndimage.gaussian_filter(np.nan_to_num(T, nan=0.0) * Tw, SIG_T / ST) / np.maximum(ndimage.gaussian_filter(Tw, SIG_T / ST), 1e-6)
T[ndimage.gaussian_filter(Tw, SIG_T / ST) < 1e-3] = 0.0

# ---------------------------------------------------------------- hold (flat at 0)
LOT = gp_pick('Parking', (-157.1, -95.8, 375.8, 415.8))
LOT_W = gp_pick('Parking', (-160.2, -156.8, 377.9, 390.1))
APRON = gp_pick('Sidewalk', (-157.3, -111.3, 372.6, 383.4))
WALK = gp_pick('Sidewalk', (-105.0, -70.5, 372.1, 413.6))
def cell_hold(polys):
    """grid nodes at the corners of every cell the polygons touch: bilinear h is exactly 0 inside the polygons"""
    m = np.zeros(XX.shape, bool)
    for p in polys:
        p = np.asarray(p, float); a, b = p.min(0), p.max(0)
        gx, gz = np.meshgrid(np.arange(a[0], b[0] + 0.2, 0.1), np.arange(a[1], b[1] + 0.2, 0.1))
        q = np.c_[gx.ravel(), gz.ravel()]; q = q[Path(p).contains_points(q)]
        e = np.concatenate([p[k] + (p[(k + 1) % len(p)] - p[k]) * np.linspace(0, 1, 50)[:, None] for k in range(len(p))])
        q = np.concatenate([q, e])
        i = np.floor((q[:, 0] - X0) / ST).astype(int); j = np.floor((q[:, 1] - Z0) / ST).astype(int)
        ok = (i >= 0) & (j >= 0) & (i < len(xs) - 1) & (j < len(zs) - 1)
        for di in (0, 1):
            for dj in (0, 1): m[j[ok] + dj, i[ok] + di] = True
    return m
hold0 = cell_hold((LOT, LOT_W, APRON, WALK))
hold0 |= ZZ < HOLD_Z
dh = ndimage.distance_transform_edt(~hold0) * ST
holdB = np.clip(1.0 - dh / HOLD_BLEND, 0, 1); holdB = holdB * holdB * (3 - 2 * holdB)
# buildings west of the scope line (OSM footprints; game buildings stand at 0): pad + blend. Ruggles station's
# footprints (east of CUT, clipped by `keep` anyway) are skipped: their pad would flatten the stair top.
osm = json.load(open(os.path.join(ROOT, 'src', 'data', 'osm.json')))
bld = np.zeros(XX.shape, bool); BLDS = []
for b in osm['buildings']:
    p = np.asarray(b['p'])
    if b.get('far') or p[:, 0].max() < X0 - 10 or p[:, 0].min() > X1 + 10 or p[:, 1].max() < Z0 - 10 or p[:, 1].min() > Z1 + 10: continue
    if Path(np.asarray(EAST)).contains_point(p.mean(0)): continue   # (WEST's north edge cuts West Village E: not that)
    bld |= poly_mask(p); BLDS.append((b.get('id'), b.get('name'), p))
db = ndimage.distance_transform_edt(~bld) * ST
bldB = np.clip(1.0 - (db - BLD_PAD) / BLD_BLEND, 0, 1); bldB = bldB * bldB * (3 - 2 * bldB)
holdA = np.maximum(holdB, bldB)
hard0 = hold0 | (db <= BLD_PAD)                       # exactly 0 after smoothing

# ---------------------------------------------------------------- core + taper, west of the scope line
S, N = proj(XX, ZZ)
south_lim = s_curb(S) + SOUTH_PAD                    # core: north of Ruggles St's south outer curb (+ pad)
core = west & (N <= south_lim) & (ZZ >= HOLD_Z)     # bank, Leon St south end, Ruggles St and both its sidewalks
dc, (ci, cj) = ndimage.distance_transform_edt(~core, return_indices=True); dc = dc * ST
W = np.where(core, 1.0, 0.5 + 0.5 * np.cos(np.pi * np.clip(dc / TAPER, 0, 1)))
W *= np.clip((XX - WEST_FADE[0]) / (WEST_FADE[1] - WEST_FADE[0]), 0, 1)
# taper: never above the nearest core edge (the real lawn south of Ruggles St climbs to a 5.5 m mound; the game's
# ground there stays at 0, so the taper only falls away from the road)
Tcap = np.where(core, T, np.minimum(T, T[ci, cj]))
Hc = np.maximum(0.0, Tcap) * W * (1.0 - holdA)
Hc[~west] = 0.0
# extend west values EXT m east across the cut (nearest west node), so smoothing / bilinear never see the zero side
di, (ii, jj) = ndimage.distance_transform_edt(~west, return_indices=True)
Hc_ext = np.where(west, Hc, np.where(di * ST <= EXT + 1, Hc[ii, jj], 0.0))

# ---------------------------------------------------------------- tie-in strip (road + sidewalks), east of the cut
def cut_s(n):
    """s where the road-frame line at lateral offset n crosses CUT"""
    ss = np.arange(40.0, 90.0, 0.05); q = at_sn(ss, np.full(ss.shape, n))
    inside = Path(np.asarray(WEST)).contains_points(q)
    k = np.argmax(~inside)                            # first point east of the cut
    assert inside[0] and not inside[k]
    return ss[k]
NS = np.arange(-STRIP_HALF - EXT - 1, STRIP_HALF + EXT + 1.01, 0.25)
SC = np.array([cut_s(n) for n in NS])
cut_pt = at_sn(SC - 0.6, NS)                         # 0.6 m west of the cut: the road's height at the scope line
HCUT = bil(Hc_ext, cut_pt[:, 0], cut_pt[:, 1])
n_north = -STRIP_HALF
def n_south(s): return np.full(np.shape(s), STRIP_HALF)
Nc = np.clip(N, -STRIP_HALF, STRIP_HALF)
sc_n = np.interp(Nc, NS, SC); h_n = np.interp(Nc, NS, HCUT)
u = np.clip((S - sc_n) / L_TIE, 0, 1)
ramp = 1.0 - u * u * (3 - 2 * u)
near_strip = (N >= n_north - EXT - 1) & (N <= n_south(S) + EXT + 1) & (S > 40) & (S < sc_n + L_TIE + 2)
Hs = np.where(near_strip & ~west, h_n * ramp, 0.0)
H = np.where(west | ~near_strip, Hc_ext, Hs)
H = ndimage.gaussian_filter(H, SIG_H / ST)
H[hard0 & west] = 0.0
H[H < 0.004] = 0.0

# ---------------------------------------------------------------- stair footprint (H = 0 inside, = field.js)
A, B, C, Dd = [np.asarray(p, float) for p in STAIR_GP]
def off_edge(p, q, d, away):
    """edge p-q moved d m away from point `away`"""
    t = (q - p) / np.linalg.norm(q - p); nrm = np.array([-t[1], t[0]])
    if np.dot(away - p, nrm) > 0: nrm = -nrm
    return p + nrm * d, q + nrm * d
def isect(p1, p2, p3, p4):
    d1 = p2 - p1; d2 = p4 - p3; den = d1[0] * d2[1] - d1[1] * d2[0]
    t = ((p3[0] - p1[0]) * d2[1] - (p3[1] - p1[1]) * d2[0]) / den
    return p1 + d1 * t
ctr = (A + B + C + Dd) / 4
A2, B2s = off_edge(A, B, STAIR_SE, ctr)               # SE edge moved out (busway wall)
B2, C2 = off_edge(B, C, STAIR_LAND, ctr)              # top edge moved out (landing slab)
C3, D3 = off_edge(C, Dd, STAIR_CHEEK, ctr)            # NW edge moved out (cheek wall)
pA = isect(A2, B2s, Dd, A); pB = isect(A2, B2s, B2, C2); pC = isect(B2, C2, C3, D3); pD = isect(C3, D3, Dd, A)
STAIR_POLY = [[round(float(v), 3) for v in q] for q in (pA, pB, pC, pD)]
SPath = Path(np.asarray(STAIR_POLY))
top_mid = (B + C) / 2
tdir = (C - B) / np.linalg.norm(C - B); nrm_top = np.array([-tdir[1], tdir[0]])
if np.dot(nrm_top, top_mid - ctr) < 0: nrm_top = -nrm_top
land_pt = top_mid + nrm_top * 0.5

# ---------------------------------------------------------------- landing band: level at h_landing
h_land = round(float(bil(H, [land_pt[0]], [land_pt[1]])[0]), 2)   # on the h grid's cm step: the band is exactly this
tl, al = (XX - B[0]) * tdir[0] + (ZZ - B[1]) * tdir[1], (XX - B[0]) * nrm_top[0] + (ZZ - B[1]) * nrm_top[1]
t_lo = float(np.dot(pB - B, tdir)) - LAND_SIDE; t_hi = float(np.dot(pC - B, tdir)) + LAND_SIDE
dband = np.hypot(np.maximum(np.maximum(t_lo - tl, tl - t_hi), 0), np.maximum(np.maximum(-al, al - LAND_BAND), 0))
ub = np.clip((dband - 1.45 * ST) / LAND_BLEND, 0, 1); wb = 1 - ub * ub * (3 - 2 * ub)
H = H + wb * (h_land - H)
H[hard0 & west] = 0.0
STAIR = dict(poly=STAIR_POLY, gp=[list(p) for p in STAIR_GP], cheek=STAIR_CHEEK, landing=STAIR_LAND, se=STAIR_SE, foot=list(STAIR_FOOT),
             top=list(STAIR_TOP), h_landing=round(h_land, 3), landing_pt=[round(float(v), 2) for v in land_pt],
             band=dict(t=[round(t_lo, 2), round(t_hi, 2)], a=[0.0, LAND_BAND], blend=LAND_BLEND, origin=list(map(float, B)),
                       tdir=[round(float(v), 4) for v in tdir], out=[round(float(v), 4) for v in nrm_top]))

# ---------------------------------------------------------------- KEEP polygons
s_start = float(SC.min()) - 3.0; s_end = float(SC.max()) + L_TIE + 1.0
sl = np.arange(s_start, s_end + 1e-6, 1.0)
strip_n = at_sn(sl, np.full(sl.shape, n_north)); strip_s = at_sn(sl, n_south(sl))
STRIP = [tuple(map(float, p)) for p in strip_n] + [tuple(map(float, p)) for p in strip_s[::-1]]
KEEP = [[(round(float(x), 3), round(float(z), 3)) for x, z in WEST], [(round(x, 3), round(z, 3)) for x, z in STRIP]]
Kpaths = [Path(np.asarray(k)) for k in KEEP]
def keep(pts): pts = np.atleast_2d(pts); return np.any([kp.contains_points(pts) for kp in Kpaths], axis=0)

# ================================================================ DECK: Ruggles busway deck (layer 1), owner "抬高 Ruggles 平台"
# K2 (keep polygon of the deck grid):
#   SE of the busway wall keep line (BW_LINE, DECK_WALL m into the wall's 0.5 m body: no crease wall there, the busway
#   wall is the structure), NW of the trench's NW face (DECK_PIT m out, over its 0.45 m wall), SW of the trench's NE end
#   line (DECK_PIT m over the hall lintel: the station forecourt in front of the wing stays at 0, as the rest of the
#   station in the game, behind a retaining wall), up to DECK_OVER m west of CUT (the deck wins over WEST there, so the
#   wedge between the stair's busway wall and CUT is deck); plus Ruggles St's north sidewalk and the apron SW of the
#   trench, between the tie-in strip (overlapped by DECK_STRIP m; the strip wins) and the portal line (DECK_PIT m over
#   the portal lintel), to V DECK_VMAX.
# Height on the deck grid: H2 = lerp(HCUT_N, DP(U), w(n)) * r(s)
#   DP(U)  DEM - DEM_OFF, median across the busway lanes (V 3..11) per m of U, Gaussian SIG_DP along U (+2.9 at the
#          busway exit -> +3.55 at the trench's NE end, as the DEM; DEM bare earth includes the deck slab)
#   w(n)   smoothstep over n -8.75 -> -8.75 - DECK_WN (Ruggles St's north sidewalk: from the strip's edge value)
#   r(s)   the tie-in ramp at n = -8.75 (1 up to the cut, 0 L_TIE later): the busway (s < the cut) stays level, the north
#          sidewalk and the apron come down with Ruggles St (the game's station and Ruggles St beyond are at 0)
#   then nodes within 1.5 m of a raised main node with h > 0.5 take the main grid's value (cells that straddle the
#   boundary sample the same values in both grids: no step), blending to H2 over DECK_BLEND m.
def toUV(x, z): return x * SE1[0] + z * SE1[1] - SU0, x * SE2[0] + z * SE2[1] - SV0
def fromUV(U, V): return SE1[0] * (U + SU0) + SE2[0] * (V + SV0), SE1[1] * (U + SU0) + SE2[1] * (V + SV0)
c0, d0, c1, d1 = (np.asarray(v, float) for v in (PIT_C0, PIT_D0, PIT_C1, PIT_D1))
n0, n1 = np.array([d0[1], -d0[0]]), np.array([d1[1], -d1[0]])        # across the trench, towards its SE face
nwf = np.asarray(PIT_NW, float)
tg = np.gradient(nwf, axis=0); tg /= np.linalg.norm(tg, axis=1, keepdims=True)
PE = nwf - DECK_PIT * np.stack([tg[:, 1], -tg[:, 0]], 1)              # the NW face, DECK_PIT m out (NW)
e0, e1 = c0 - DECK_PIT * d0, c1 + DECK_PIT * d1                        # NE end line / portal line, over the lintels
K_NE, K_SW = e0 + (PIT_DR - DECK_PIT) * n0, e1 + (PIT_DR - DECK_PIT) * n1
K_SE = e1 + (PIT_DL1 + DECK_PIT) * n1
def offset_side(pts, dist, toward):
    """polyline offset by dist (mitred) to the side of point `toward` (judged on the first segment), and the unit
    normals of its segments pointing to that side"""
    Q = np.asarray(pts, float); t = np.diff(Q, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True)
    nr = np.stack([-t[:, 1], t[:, 0]], 1)
    if np.dot(np.asarray(toward, float) - (Q[0] + Q[1]) / 2, nr[0]) < 0: nr = -nr
    out = []
    for i in range(len(Q)):
        if i == 0: nv = nr[0]
        elif i == len(Q) - 1: nv = nr[-1]
        else: m = nr[i - 1] + nr[i]; m /= np.linalg.norm(m); nv = m / max(0.3, float(m @ nr[i]))
        out.append(Q[i] + dist * nv)
    return np.asarray(out), nr
WKL, WKN = offset_side(ext_line(BW_LINE, 30, 30), DECK_WALL, c0)       # busway wall keep line; normals point SE
sN = np.arange(0.0, 140.01, 1.0)
lnN = at_sn(sN, np.full(sN.shape, n_north + DECK_STRIP))               # n = -8.5
farN = at_sn(sN[[0, -1]], np.full(2, -300.0))
NSIDE = Polygon([tuple(p) for p in lnN] + [tuple(farN[1]), tuple(farN[0])])
if not NSIDE.is_valid: NSIDE = NSIDE.buffer(0)
K2g = (sbox(-160.0, 340.0, -20.0, 520.0)
       .intersection(Polygon([fromUV(-300, -300), fromUV(300, -300), fromUV(300, DECK_VMAX), fromUV(-300, DECK_VMAX)]))
       .intersection(NSIDE)
       .difference(Polygon(WEST).buffer(-DECK_OVER, join_style=2))
       .difference(Polygon([tuple(p) for p in WKL] + [tuple(WKL[-1] - 300 * WKN[-1]), tuple(WKL[0] - 300 * WKN[0])]))
       .difference(Polygon([e0 - 300 * n0, e0 + 300 * n0, e0 + 300 * n0 - 300 * d0, e0 - 300 * n0 - 300 * d0]))
       .difference(Polygon([tuple(K_NE)] + [tuple(p) for p in PE] + [tuple(K_SW), tuple(e1 + 300 * n1), tuple(e0 + 300 * n0)])))
if K2g.geom_type != 'Polygon':
    parts = sorted(K2g.geoms, key=lambda g: -g.area)
    print('  K2: %d parts, areas %s m2: the largest is kept' % (len(parts), ['%.2f' % g.area for g in parts]))
    K2g = parts[0]
assert not K2g.interiors, 'K2 has holes'
K2g = K2g.simplify(0.002)
K2 = [[round(float(x), 3), round(float(z), 3)] for x, z in list(K2g.exterior.coords)[:-1]]
K2P = Path(np.asarray(K2))
# deck grid: K2 + EXT + 2 m, on whole metres (its nodes coincide with the main grid's)
bx0, bz0, bx1, bz1 = K2g.bounds
X0d, Z0d = float(math.floor(bx0) - EXT - 2), float(math.floor(bz0) - EXT - 2)
X1d, Z1d = float(math.ceil(bx1) + EXT + 2), float(math.ceil(bz1) + EXT + 2)
xs2 = np.arange(X0d, X1d + 1e-6, ST); zs2 = np.arange(Z0d, Z1d + 1e-6, ST)
XX2, ZZ2 = np.meshgrid(xs2, zs2); P2 = np.c_[XX2.ravel(), ZZ2.ravel()]
def bil2(G, x, z):
    x = np.asarray(x, float); z = np.asarray(z, float)
    return ndimage.map_coordinates(G, [(z - Z0d) / ST, (x - X0d) / ST], order=1, mode='nearest')
Ug = np.arange(-170.0, 10.01, 1.0); UU, VV = np.meshgrid(Ug, np.arange(3.0, 11.01, 0.5))
qx, qz = fromUV(UU, VV)
Tq = D(qx.ravel(), qz.ravel()).reshape(UU.shape) - DEM_OFF
dpU = np.nanmedian(Tq, axis=0); okd = np.isfinite(dpU)
dpU = ndimage.gaussian_filter1d(np.interp(Ug, Ug[okd], dpU[okd]), SIG_DP, mode="nearest")
S2, N2 = proj(XX2, ZZ2); U2, V2 = toUV(XX2, ZZ2)
SC_N, HCUT_N = float(np.interp(n_north, NS, SC)), float(np.interp(n_north, NS, HCUT))
w2 = np.clip((n_north - N2) / DECK_WN, 0, 1); w2 = w2 * w2 * (3 - 2 * w2)
u2 = np.clip((S2 - SC_N) / L_TIE, 0, 1); r2 = 1.0 - u2 * u2 * (3 - 2 * u2)
H2 = (HCUT_N + (np.interp(U2, Ug, dpU) - HCUT_N) * w2) * r2

# ---------------------------------------------------------------- the game's field (= field.js H)
def in_g0(x, z): return (x >= X0) & (x < X1) & (z >= Z0) & (z < Z1)
def in_g1(x, z): return (x >= X0d) & (x < X1d) & (z >= Z0d) & (z < Z1d)
def layer_of(q):
    """0 main grid, 1 deck grid, -1 neither: the stair carve, then the tie-in strip, then K2, then WEST"""
    q = np.atleast_2d(np.asarray(q, float))
    lay = np.where(Kpaths[1].contains_points(q), 0, np.where(K2P.contains_points(q), 1, np.where(Kpaths[0].contains_points(q), 0, -1)))
    lay[SPath.contains_points(q)] = -1
    return lay
def Hf(x, z):
    """the game's field (= field.js H): the layer's bilinear grid, 0 outside both layers and inside the stair footprint"""
    x = np.atleast_1d(np.asarray(x, float)); z = np.atleast_1d(np.asarray(z, float))
    lay = layer_of(np.c_[x, z])
    return np.where((lay == 0) & in_g0(x, z), bil(H, x, z), np.where((lay == 1) & in_g1(x, z), bil2(H2, x, z), 0.0))
# the deck next to the main field: its raised nodes (h > 0.5: not the walkway / lot held at 0) give their value
Hm2 = np.where(in_g0(XX2, ZZ2), bil(H, XX2, ZZ2), 0.0)
src = (layer_of(P2).reshape(XX2.shape) == 0) & in_g0(XX2, ZZ2) & (Hm2 > 0.5)
d2, (ti, tj) = ndimage.distance_transform_edt(~src, return_indices=True); d2 = d2 * ST
tgt = np.where(d2 <= 1.5, Hm2, Hm2[ti, tj])
ub2 = np.clip((d2 - 1.5) / DECK_BLEND, 0, 1); wb2 = 1.0 - ub2 * ub2 * (3 - 2 * ub2)
H2 = H2 + wb2 * (tgt - H2)
H2[H2 < 0.004] = 0.0

# ---------------------------------------------------------------- creases: polyline, layer (grid of its raised side), kind
CREASE, CL, CK = [], [], []
def add_runs(pts, ok, lay, kind):
    """runs of consecutive ok points (split where the raised side's layer changes, sharing the point) -> CREASE"""
    cur, cl = [], None
    def flush():
        if len(cur) > 1: CREASE.append(list(cur)); CL.append(int(cl)); CK.append(kind)
    for p, o, l in zip(pts, ok, lay):
        qq = [round(float(p[0]), 2), round(float(p[1]), 2)]
        if not o: flush(); cur, cl = [], None
        elif cur and l != cl: flush(); cur, cl = [cur[-1], qq], l
        else: cur.append(qq); cl = l
    flush()
def resample(pts, step=0.25):
    Q = np.asarray(pts, float); out = [Q[0]]
    for a, b in zip(Q[:-1], Q[1:]):
        k = max(1, int(math.ceil(np.linalg.norm(b - a) / step)))
        out += [a + (b - a) * t for t in np.linspace(0, 1, k + 1)[1:]]
    return np.asarray(out)
def tangents(Q):
    t = np.gradient(Q, axis=0); return t / np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9)
# cut line: crease where the west side is raised and the east side is neither in the strip nor in K2
cp = []
for a, b in zip(np.asarray(CUT[:-1]), np.asarray(CUT[1:])):
    L = np.linalg.norm(b - a); k = max(2, int(L / 0.25))
    cp += [a + (b - a) * t for t in np.linspace(0, 1, k, endpoint=False)]
cp.append(np.asarray(CUT[-1])); cp = np.asarray(cp)
dirs = np.gradient(cp, axis=0); dirs /= np.linalg.norm(dirs, axis=1, keepdims=True)
west_side = cp + np.stack([dirs[:, 1], -dirs[:, 0]], 1) * 0.3        # left of travel NE -> SW = west
if not Path(np.asarray(WEST)).contains_points(west_side[:1])[0]: west_side = cp - np.stack([dirs[:, 1], -dirs[:, 0]], 1) * 0.3
hw = Hf(west_side[:, 0], west_side[:, 1])
east_side = cp + (cp - west_side)
in_s = Kpaths[1].contains_points(east_side) | K2P.contains_points(east_side)
add_runs(cp, (hw > 0.02) & ~in_s, layer_of(west_side), 'wall')
# tie-in strip sides, where the outside is not the deck
for nn in (n_north, None):
    ss = np.arange(s_start, s_end + 1e-6, 0.5)
    nq = np.full(ss.shape, nn) if nn is not None else n_south(ss)
    sg = 1.0 if nn is not None else -1.0                                # towards the strip's inside
    q = at_sn(ss, nq); inner = at_sn(ss, nq + 0.3 * sg); outer = at_sn(ss, nq - 0.3 * sg)
    hv = Hf(inner[:, 0], inner[:, 1])
    ok = (hv > 0.02) & ~Path(np.asarray(WEST)).contains_points(q) & ~K2P.contains_points(outer)
    add_runs(q, ok, layer_of(inner), 'wall')
# stair edges where the outside is raised (pA-pB on the SE side, pB-pC top, pC-pD NW cheek): the stair solid closes them
for p, q in ((pA, pB), (pB, pC), (pC, pD)):
    L = np.linalg.norm(q - p); tt = np.linspace(0, 1, max(2, int(L / 0.25)) + 1)
    e = p + (q - p) * tt[:, None]; t = (q - p) / L; nn = np.array([-t[1], t[0]])
    if SPath.contains_points([(e[len(e) // 2] + nn * 0.2)])[0]: nn = -nn
    o = e + nn * 0.3
    add_runs(e, Hf(o[:, 0], o[:, 1]) > 0.02, layer_of(o), 'stair')
# deck: 'pit' over the trench's NW wall from the NE end to the portal, on over the portal lintel while the apron is raised
qa = resample([K_NE, *PE, K_SW]); ta = tangents(qa); ia = qa - 0.3 * np.stack([ta[:, 1], -ta[:, 0]], 1)
qb = resample([K_SW, K_SE])[1:]; ib = qb + 0.3 * d1
qp, ip = np.vstack([qa, qb]), np.vstack([ia, ib])
add_runs(qp, (Hf(ip[:, 0], ip[:, 1]) > 0.02) & (layer_of(ip) == 1), np.ones(len(qp)), 'pit')
# 'wall' across the NE end, from a stub over the trench wall's corner (its end face flush with the pit walls' outer
# face) to the busway wall keep line
qc = resample([K_NE + (DECK_PIT - PIT_RECESS) * n0, K_NE, K_NE - 25.0 * n0]); ic = qc + 0.3 * d0
okc = (Hf(ic[:, 0], ic[:, 1]) > 0.02) & (layer_of(ic) == 1)
okc[:int(np.argmin(np.linalg.norm(qc - K_NE, axis=1))) + 1] = True
add_runs(qc, okc, np.ones(len(qc)), 'wall')
# 'none' along the busway wall keep line, where the deck is raised on its SE side and nothing on its NW side
qd = resample(WKL, 0.5); td = tangents(qd); nd = np.stack([-td[:, 1], td[:, 0]], 1)
nd *= np.sign(np.sum(nd * WKN[0], axis=1))[:, None]
idd, odd = qd + 0.3 * nd, qd - 0.3 * nd
okn = (Hf(idd[:, 0], idd[:, 1]) > 0.02) & (layer_of(idd) == 1) & (Hf(odd[:, 0], odd[:, 1]) <= 0.02) & ~SPath.contains_points(qd)
add_runs(qd, okn, np.ones(len(qd)), 'none')

# ---------------------------------------------------------------- islands (0.5 m raster), zone polygon
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
UX0, UX1, UZ0, UZ1 = min(X0, X0d), max(X1, X1d), min(Z0, Z0d), max(Z1, Z1d)     # both grids
fxs = np.arange(UX0, UX1 + 1e-6, 0.5); fzs = np.arange(UZ0, UZ1 + 1e-6, 0.5)
FX, FZ = np.meshgrid(fxs, fzs)
HF = Hf(FX.ravel(), FZ.ravel()).reshape(FX.shape)
# drop small islands of H > 0 apart from the main body (DEM noise near the busway wall), on the grid too
lab, nlab = ndimage.label(HF > 0)
if nlab > 1:
    sizes = ndimage.sum(np.ones_like(HF), lab, range(1, nlab + 1)); big = 1 + int(np.argmax(sizes))
    for k in range(1, nlab + 1):
        if k == big or HF[lab == k].max() >= 0.05: continue
        isl = ndimage.binary_dilation(lab == k, iterations=3)
        print('  dropped island %d: %d cells, max %.3f m near (%.1f, %.1f)' % (k, sizes[k - 1], HF[lab == k].max(), FX[lab == k].mean(), FZ[lab == k].mean()))
        il = np.bincount(layer_of(np.c_[FX[lab == k], FZ[lab == k]]) + 1, minlength=3)   # the island's own grid
        G_, gx0, gz0 = (H, X0, Z0) if il[1] >= il[2] else (H2, X0d, Z0d)
        gi = np.unique(np.c_[np.round((FZ[isl] - gz0) / ST).astype(int), np.round((FX[isl] - gx0) / ST).astype(int)], axis=0)
        gi = gi[(gi[:, 0] >= 0) & (gi[:, 1] >= 0) & (gi[:, 0] < G_.shape[0]) & (gi[:, 1] < G_.shape[1])]
        G_[gi[:, 0], gi[:, 1]] = 0.0
    HF = Hf(FX.ravel(), FZ.ravel()).reshape(FX.shape)
# zone: within ZONE_PAD of H >= ZONE_MIN, on a 0.1 m raster (the stair interior is not in it: SITE's stair is its own pit)
ZR = 0.1
gxs = np.arange(UX0, UX1 + 1e-6, ZR); gzs = np.arange(UZ0, UZ1 + 1e-6, ZR)
GX, GZ = np.meshgrid(gxs, gzs)
HG = Hf(GX.ravel(), GZ.ravel()).reshape(GX.shape)
mz = ndimage.distance_transform_edt(HG < ZONE_MIN) * ZR
cs = plt.contour(GX, GZ, mz, levels=[ZONE_PAD])
paths = [p for p in cs.allsegs[0] if len(p) > 3]
area = lambda p: abs(np.dot(p[:, 0], np.roll(p[:, 1], 1)) - np.dot(p[:, 1], np.roll(p[:, 0], 1))) / 2
zone = max(paths, key=area)
def dp(pts, tol):
    """Douglas-Peucker on a closed ring"""
    def rec(a):
        if len(a) < 3: return a
        p, q = a[0], a[-1]; d = q - p; L = np.hypot(*d) or 1e-9
        dist = np.abs(d[0] * (a[:, 1] - p[1]) - d[1] * (a[:, 0] - p[0])) / L
        k = int(np.argmax(dist))
        if dist[k] <= tol: return np.array([p, q])
        return np.concatenate([rec(a[:k + 1])[:-1], rec(a[k:])])
    k = int(np.argmax(np.hypot(*(pts - pts[0]).T)))
    return np.concatenate([rec(pts[:k + 1])[:-1], rec(np.concatenate([pts[k:], pts[:1]]))[:-1]])
zone_full = len(zone)
zone = dp(np.asarray(zone), ZONE_TOL)
zone = [[round(float(x), 3), round(float(z), 3)] for x, z in zone]
plt.close('all')
inz = Path(np.asarray(zone)).contains_points(np.c_[GX.ravel(), GZ.ravel()]).reshape(GX.shape)
outside = (HG >= ZONE_MIN) & ~inz
if outside.any():
    print('H > 0 outside the zone at', np.c_[GX[outside], GZ[outside], HG[outside]][:20], 'paths', [len(p) for p in paths])
    raise SystemExit(1)
print('  zone: %d contour points -> %d (perimeter %.0f m), %d other rings ignored; max H outside it %.4f m' % (zone_full, len(zone),
      np.hypot(*np.diff(np.r_[np.asarray(zone), np.asarray(zone)[:1]], axis=0).T).sum(), len(paths) - 1, HG[~inz].max()))
# buildings must not stand on raised ground
for bid, bname, p in BLDS:
    bb = p.min(0), p.max(0)
    gx, gz = np.meshgrid(np.arange(bb[0][0], bb[1][0], 0.5), np.arange(bb[0][1], bb[1][1], 0.5))
    q = np.c_[gx.ravel(), gz.ravel()]; q = q[Path(p).contains_points(q)]
    if len(q) and Hf(q[:, 0], q[:, 1]).max() > 0: print('WARNING building %s %s on raised ground, max %.2f' % (bid, bname, Hf(q[:, 0], q[:, 1]).max()))
# nor on the deck (footprints east of the scope line; the station's OSM outlines w29803203 / r20296998 span the busway
# and are replaced by ruggles-station.js, whose model has nothing on the deck: not checked)
for b in osm['buildings']:
    p = np.asarray(b['p'])
    if b.get('far') or b.get('id') in ('w29803203', 'r20296998') or not Polygon(p).is_valid or not Polygon(p).intersects(K2g): continue
    bb = p.min(0), p.max(0)
    gx, gz = np.meshgrid(np.arange(bb[0][0], bb[1][0], 0.5), np.arange(bb[0][1], bb[1][1], 0.5))
    q = np.c_[gx.ravel(), gz.ravel()]; q = q[Path(p).contains_points(q)]
    if len(q) and Hf(q[:, 0], q[:, 1]).max() > 0:
        print('WARNING building %s %s on the deck: %.1f m2 of it, max %.2f' % (b.get('id'), b.get('name'), Polygon(p).intersection(K2g).area, Hf(q[:, 0], q[:, 1]).max()))

# ---------------------------------------------------------------- write
NAMED = dict(stair_landing=tuple(land_pt), stair_top_osm=STAIR_TOP, stair_foot_osm=STAIR_FOOT, leon_ruggles=(-175.0, 416.3),
             leon_z405=(-168.4, 405.0), rug_m160=tuple(at_sn([15.0], [0.0])[0]), rug_m140=(-140.0, 435.5), rug_m124=(-124.0, 444.9),
             rug_n_sidewalk_m140=tuple(at_sn([40.0], [-10.0])[0]), rug_s_sidewalk_m140=tuple(at_sn([40.0], [9.5])[0]),
             bank_m160=(-160.0, 414.0), bank_m140=(-140.0, 420.0), bank_m120=(-120.0, 425.0), lot_mid=(-135.0, 395.0),
             apron=(-130.0, 378.0), walk=(-95.0, 400.0), tie_cut=tuple(at_sn([float(np.interp(0, NS, SC))], [0.0])[0]),
             tie_mid=tuple(at_sn([float(np.interp(0, NS, SC)) + L_TIE / 2], [0.0])[0]),
             tie_end=tuple(at_sn([float(np.interp(0, NS, SC)) + L_TIE], [0.0])[0]), west_fade=(-205.0, 401.5),
             deck_exit=fromUV(-84, 8), deck_u70=fromUV(-70, 7), deck_u50=fromUV(-50, 7), deck_ne=fromUV(-35, 7),
             deck_pit_edge=fromUV(-55, 13.2), deck_wedge=fromUV(-76, 3.3), rug_n_sidewalk_v20=fromUV(-95, 20),
             apron_v25=fromUV(-88, 25), apron_v35=fromUV(-88, 35), apron_v45=fromUV(-88, 45), forecourt=fromUV(-28, 7))
pts = {k: [round(float(x), 2), round(float(z), 2), round(float(Hf([x], [z])[0]), 3)] for k, (x, z) in NAMED.items()}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
nz_rows = np.where(H.max(1) > 0)[0]
J = dict(note='Ryder Hall surroundings height field (research/buildings/site-ryder/terrain.py); game y metres = h / 100, '
              'bilinear on the layer\'s grid (0 outside it): inside stair.poly 0, inside keep[1] (tie-in strip) this grid, inside '
              'deck.keep the deck grid, inside keep[0] (west of the scope line) this grid, else 0',
         x0=X0, z0=Z0, step=ST, nx=len(xs), nz=len(zs), h=[int(round(v * 100)) for v in H.ravel()],
         keep=KEEP, crease=CREASE, crease_layer=CL, crease_kind=CK, stair=STAIR, zone=zone,
         deck=dict(x0=X0d, z0=Z0d, step=ST, nx=len(xs2), nz=len(zs2), h=[int(round(v * 100)) for v in H2.ravel()], keep=K2, over=[0],
                   pit=dict(recess=PIT_RECESS, top=PIT_TOP)),
         tie=dict(s_cut_centre=round(float(np.interp(0, NS, SC)), 2), L=L_TIE, half=STRIP_HALF,
                  h_cut_centre=round(float(np.interp(0, NS, HCUT)), 3), h_cut_range=[round(float(HCUT[np.abs(NS) <= STRIP_HALF].min()), 3), round(float(HCUT[np.abs(NS) <= STRIP_HALF].max()), 3)]),
         pts=pts)
with open(OUT, 'w') as f: json.dump(J, f, separators=(',', ':'))
clen = lambda c: float(np.linalg.norm(np.diff(np.asarray(c), axis=0), axis=1).sum())
print('wrote', OUT, os.path.getsize(OUT), 'B; max %.2f m; zone %d pts; %d creases (%.0f m); stair landing %.2f' % (
    H.max(), len(zone), len(CREASE), sum(clen(c) for c in CREASE), h_land))
for i, (c, l, k) in enumerate(zip(CREASE, CL, CK)):
    print('  crease %d  layer %d  %-5s %5.1f m  (%.2f, %.2f) -> (%.2f, %.2f)' % (i, l, k, clen(c), c[0][0], c[0][1], c[-1][0], c[-1][1]))
k2a = np.asarray(K2); ink2 = (layer_of(P2) == 1).reshape(XX2.shape)
print('  deck: K2 %d pts, %.0f m2, bbox x %.1f..%.1f z %.1f..%.1f; grid %dx%d at (%.0f, %.0f); H2 on K2 %.2f..%.2f; HCUT_N %.3f SC_N %.2f' % (
    len(K2), K2g.area, k2a[:, 0].min(), k2a[:, 0].max(), k2a[:, 1].min(), k2a[:, 1].max(), len(xs2), len(zs2), X0d, Z0d,
    H2[ink2].min(), H2[ink2].max(), HCUT_N, SC_N))
print('  deck vs DEM along the busway (V 7) and the apron (U -88):')
for U in range(-86, -30, 4):
    x, z = fromUV(U, 7.0); print('    U %4d V  7  H %.2f  DEM-%.1f %.2f  DP %.2f' % (U, Hf([x], [z])[0], DEM_OFF, float(D(x, z)) - DEM_OFF, np.interp(U, Ug, dpU)))
for V in range(14, 54, 4):
    x, z = fromUV(-88.0, V); print('    U  -88 V %2d  H %.2f  DEM-%.1f %.2f' % (V, Hf([x], [z])[0], DEM_OFF, float(D(x, z)) - DEM_OFF))
print('  tie-in: cut s %.1f..%.1f, H at the cut %.2f..%.2f (centre %.2f), ends s %.1f' % (SC.min(), SC.max(), J['tie']['h_cut_range'][0], J['tie']['h_cut_range'][1], J['tie']['h_cut_centre'], s_end))
for k, (x, z, h) in pts.items():
    print('  %-20s (%7.1f, %6.1f)  H %.2f   T %.2f' % (k, x, z, h, float(D(x, z)) - DEM_OFF))

if '--png' in args:
    fig, ax = plt.subplots(figsize=(18, 13))
    im = ax.imshow(np.ma.masked_equal(HF, 0), extent=[UX0 - 0.25, UX1 + 0.25, UZ1 + 0.25, UZ0 - 0.25], cmap='terrain', vmin=-0.5, vmax=4)
    plt.colorbar(im, ax=ax, fraction=0.03)
    c2 = ax.contour(FX, FZ, HF, levels=np.arange(0.25, 4.1, 0.25), colors='k', linewidths=0.4); ax.clabel(c2, fontsize=6, fmt='%.2f')
    for p, c in ((LOT, 'm'), (LOT_W, 'm'), (APRON, 'orange'), (WALK, 'orange'), (CUT, 'r--'), (zone, 'k'), (K2 + K2[:1], 'g--')):
        p = np.asarray(p); ax.plot(p[:, 0], p[:, 1], c, lw=1)
    for bid, bname, p in BLDS: ax.fill(p[:, 0], p[:, 1], color='r', alpha=0.25)
    for c, k in zip(CREASE, CK): c = np.asarray(c); ax.plot(c[:, 0], c[:, 1], dict(wall='r', pit='m', none='y', stair='b')[k], lw=2.2)
    rr = np.asarray(RC); ax.plot(rr[:, 0], rr[:, 1], 'c--', lw=1)
    sp = np.asarray(STAIR_POLY + STAIR_POLY[:1]); ax.plot(sp[:, 0], sp[:, 1], 'b', lw=1.2)
    for k, (x, z, h) in pts.items(): ax.plot(x, z, 'k.', ms=3); ax.text(x, z, ' %s %.2f' % (k, h), fontsize=6, clip_on=True)
    ax.set_xlim(UX0, UX1); ax.set_ylim(UZ1, UZ0); ax.set_aspect('equal'); ax.grid(lw=0.3)
    ax.set_xticks(np.arange(UX0 + 2, UX1 + 1, 10)); ax.set_yticks(np.arange(UZ0 + 5, UZ1 + 1, 10)); ax.tick_params(labelsize=7)
    plt.savefig(args['--png'], dpi=80, bbox_inches='tight')
