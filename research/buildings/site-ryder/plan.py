"""Ryder Hall surroundings, SITE plan: every element of the site GLB in game coordinates, at true heights.

Writes src/world/b/westvillage/_site-ryder/plan.json, which is read by
  - research/buildings/site-ryder/build_blend.py: the "geo" primitives go to the .blend / GLB
  - src/world/b/westvillage/_site-ryder/site.js: the stair walkable, the colliders, the parked vans
Run it again whenever terrain.json changes (TERRAIN owns terrain.py / terrain.json / field.js):
  python3 -I research/buildings/site-ryder/plan.py
Heights come from the height field in terrain.json, sampled exactly as field.js does: the stair carve, then the tie-in
strip (main grid), the Ruggles busway deck (deck grid), west of the scope line (main grid), bilinear. That is everything
on the bank, Ruggles St and the deck (stair top, cheek walls, fence, retaining walls, the deck's pit / end walls).
The lot, apron, walkway and Ryder stay at 0 (TERRAIN holds them).

Sources (see spec.md): BPDA groundplan (stair polygon Sidewalk 8602, walkway Sidewalk 8855, lot Parking 1121, lot
markings Pave_Mrk_Line), BPDA 2023 ortho (accessible stalls, paint colour, vans), DEM 2021 (wall step), Commons
stair photo (reference only: landing, rails, fence, pier, glass-block screen heights), Mapillary (island nose kerb,
NW bed), ruggles-station.js (wing corner f12b and its concrete / glass-block levels).
"""
import json, math, os, sys
import numpy as np
from matplotlib.path import Path

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
TJ_F = os.path.join(ROOT, 'src', 'world', 'b', 'westvillage', '_site-ryder', 'terrain.json')
OUT = os.path.join(ROOT, 'src', 'world', 'b', 'westvillage', '_site-ryder', 'plan.json')
TJ = json.load(open(TJ_F))
GP = json.load(open(os.path.join(ROOT, 'research', 'streets', 'groundplan.json')))
R2 = lambda v: round(float(v), 3)

# ================================================================== the height field (= field.js)
HG = np.asarray(TJ['h'], float).reshape(TJ['nz'], TJ['nx']) / 100.0
KEEP = [Path(np.asarray(k)) for k in TJ.get('keep', [])]
ST = TJ.get('stair')
SPOLY = Path(np.asarray(ST['poly'])) if ST else None
DK = TJ.get('deck')                     # Ruggles busway deck: its own grid and keep polygon (terrain.py DECK)
HG2 = np.asarray(DK['h'], float).reshape(DK['nz'], DK['nx']) / 100.0 if DK else None
K2 = Path(np.asarray(DK['keep'])) if DK else None
OVER = set(DK.get('over', [])) if DK else set()
def bil_g(g, G, x, z):
    fx = (x - g['x0']) / g['step']; fz = (z - g['z0']) / g['step']
    if not (0 <= fx < g['nx'] - 1 and 0 <= fz < g['nz'] - 1): return 0.0
    i, j = int(fx), int(fz); u, v = fx - i, fz - j
    return float((G[j, i] * (1 - u) + G[j, i + 1] * u) * (1 - v) + (G[j + 1, i] * (1 - u) + G[j + 1, i + 1] * u) * v)
def bil(x, z): return bil_g(TJ, HG, x, z)
def bil2(x, z): return bil_g(DK, HG2, x, z) if DK else 0.0
def layer(x, z):
    """= field.js: -1 inside the stair footprint; 0 inside a keep polygon above the deck (the tie-in strip); 1 inside the
    deck's keep; 0 inside the other keep polygons (west of the scope line); else -1"""
    if SPOLY is not None and SPOLY.contains_point((x, z)): return -1
    ink = [k.contains_point((x, z)) for k in KEEP] if KEEP else [True]
    if any(v for i, v in enumerate(ink) if i not in OVER): return 0
    if K2 is not None and K2.contains_point((x, z)): return 1
    return 0 if any(ink) else -1
def H(x, z):
    """game y of the raised ground at (x, z) = field.js H"""
    l = layer(x, z)
    return bil(x, z) if l == 0 else bil2(x, z) if l == 1 else 0.0

def unit(v): v = np.asarray(v, float); return v / np.linalg.norm(v)
def gp(layer, idx): return [tuple(p) for p in GP[layer][idx]['p']]

geo = []        # primitives for build_blend.py
colliders = []  # {pts, y0, y1} polylines (closed when the first point repeats)
warn = []
def prism(name, mat, poly, y0, y1, **kw): geo.append(dict(t='prism', name=name, mat=mat, poly=[[R2(x), R2(z)] for x, z in poly], y0=y0, y1=y1, **kw))
def ribbon(name, mat, rows, **kw):
    """rows: [[xin, zin, xout, zout, ybot, ytop], ...] cross-sections along a polyline -> closed solid"""
    geo.append(dict(t='ribbon', name=name, mat=mat, rows=[[R2(v) for v in r] for r in rows], **kw))
def tube(name, mat, pts, r, n=8): geo.append(dict(t='tube', name=name, mat=mat, pts=[[R2(v) for v in p] for p in pts], r=r, n=n))
def box(name, mat, c, size, yaw): geo.append(dict(t='box', name=name, mat=mat, c=[R2(v) for v in c], size=[R2(v) for v in size], yaw=R2(yaw)))
def quad(name, mat, pts, y):
    """flat-lying quad, y over the field at each corner (the lot is raised a little near the bank; this module is not draped)"""
    geo.append(dict(t='quad', name=name, mat=mat, pts=[[R2(x), R2(z)] for x, z in pts], ys=[R2(H(x, z) + y) for x, z in pts]))
def blob(name, mat, c, r, seed): geo.append(dict(t='blob', name=name, mat=mat, c=[R2(v) for v in c], r=[R2(v) for v in r], seed=seed))
def yaw_of(d): return math.atan2(-d[1], d[0])   # box local +x along d (game x east, z south; rotation about +y)

# ================================================================== 1. stair, Ruggles St -> walkway
# groundplan stair polygon Sidewalk 8602: SE edge E0 (foot) -> E1 (top) lies on the busway wall face; foot edge = the
# walkway polygon's SW end; 2.9 m clear between the busway wall and the NW cheek wall (OSM steps width, research).
E0, E1 = np.array([-102.6, 413.65]), np.array([-107.2, 420.0])
A = unit(E0 - E1)                       # downhill (NE)
Rv = np.array([-A[1], A[0]])            # lateral, + = SE (towards the busway wall)
HALF = 1.45
C0 = E1 - Rv * HALF                     # top-edge centre: a = 0 at the polygon's top edge, s = 0 on the axis
LEN = float(np.linalg.norm(E0 - E1))    # 7.84 m, top edge -> foot edge
def G(a, s): p = C0 + A * a + Rv * s; return float(p[0]), float(p[1])
# the stair footprint in the stair frame (terrain.json stair: groundplan polygon `gp` + the NW cheek wall `cheek` m
# outside its NW edge + the top landing band `landing` m past its top edge; H = 0 inside, this solid fills it)
def AS(p): p = np.asarray(p, float) - C0; return float(p @ A), float(p @ Rv)
if ST:
    _gp = [AS(p) for p in ST['gp']]; _po = [AS(p) for p in ST['poly']]
    SNW_T, SNW_F = _gp[2], _gp[3]          # gp NW edge, top / foot corners (a, s)
    SOUT_T, SOUT_F = _po[2], _po[3]        # footprint NW edge (cheek outer face)
    A_START = min(_po[1][0], _po[2][0]) - 0.02
else:
    SNW_T, SNW_F, SOUT_T, SOUT_F, A_START = (0.0, -HALF), (LEN, -HALF), (-0.3, -HALF - 0.35), (LEN, -HALF - 0.35), -0.32
def lin(p, q, a): return p[1] + (q[1] - p[1]) * (a - p[0]) / (q[0] - p[0])
SNW = lambda a: lin(SNW_T, SNW_F, a)      # stair NW edge = cheek inner face
SOUT = lambda a: lin(SOUT_T, SOUT_F, a)   # cheek outer face
# heights: foot = the walkway (ground 'path' layer, y 0.05, probed); top landing = the stair-top connector (ground
# 'sidewalk' layer, draped: field + 0.15, probed) + 0.012 so the draped sidewalk, which reaches 0.12 m into the
# footprint (field.js HD bias), stays under the landing slab instead of z-fighting with it
Y_FOOT = 0.05
_band = [bil(*G(a, s)) for a in (-0.45, -0.3, -0.15) for s in np.linspace(SNW(-0.3), HALF, 6)]
Y_TOP = max(_band) + 0.15 + 0.012
NRIS, TREAD = 18, 0.30                  # risers not readable on the Commons photo (flights hidden): research default
RHO = (Y_TOP - Y_FOOT) / NRIS
A_NOSE = 1.0                            # top landing 1.0 m deep (photo: pier and cheek ends ~1 m behind the nosing)
RIS = [A_NOSE + k * TREAD for k in range(9)] + [LEN - 8 * TREAD + j * TREAD for j in range(9)]
A_L0, A_L1 = RIS[8], RIS[9]             # mid landing (photo: rail slope -> level -> slope, cheek step block)
Y_LAND = Y_TOP - 9 * RHO
assert abs(RIS[-1] - LEN) < 1e-6 and A_L1 - A_L0 > 1.2
# side profile (a, y) of the solid stair, buried 0.3 m; extends 0.05 m into the cheek and the busway wall
prof = [(A_START, -0.3), (A_START, Y_TOP)]
y = Y_TOP
for a in RIS:
    prof += [(a, y), (a, y - RHO)]; y -= RHO
prof += [(LEN, -0.3)]
def frame(): return dict(o=[R2(C0[0]), R2(C0[1])], A=[R2(A[0]), R2(A[1])], R=[R2(Rv[0]), R2(Rv[1])])
geo.append(dict(t='profile', name='stair', mat='concrete_step_face', matTop='concrete_tread', matTopFirst='concrete_slab_dark', **frame(),
                aR=[A_START, LEN], s0=[R2(SNW(A_START) - 0.05), R2(SNW(LEN) - 0.05)], s1=[HALF + 0.05, HALF + 0.05],
                prof=[[R2(a), R2(y)] for a, y in prof]))
def nose_line(a):
    """nosing line of the flights / landing level (rails and cheek top follow it)"""
    if a <= A_NOSE: return Y_TOP
    if a <= A_L0 + TREAD: return Y_TOP - (a - A_NOSE) / TREAD * RHO
    if a <= A_L1: return Y_LAND
    return max(Y_FOOT, Y_LAND - (a - A_L1) / TREAD * RHO)
KN = [A_START, A_NOSE, A_L0 + TREAD, A_L1, LEN + TREAD, LEN + 0.6]
# NW cheek wall: fills the footprint's cheek band, top 1.05 m over the nosing line (wall-mounted rail on its inner face)
CHEEK_UP = 1.05
ck_a = [A_START, A_NOSE, A_L0 + TREAD, A_L1, LEN]
ck_prof = [(A_START, -0.3)] + [(a, nose_line(a) + CHEEK_UP) for a in ck_a] + [(LEN, -0.3)]
geo.append(dict(t='profile', name='cheek_nw', mat='concrete_cast', **frame(), aR=[A_START, LEN],
                s0=[R2(SOUT(A_START) - 0.02), R2(SOUT(LEN) - 0.02)], s1=[R2(SNW(A_START)), R2(SNW(LEN))],
                prof=[[R2(a), R2(y)] for a, y in ck_prof]))
for a0, a1 in ((A_START, A_NOSE), (A_NOSE, A_L0 + TREAD), (A_L0 + TREAD, A_L1), (A_L1, LEN)):
    colliders.append(dict(name='cheek_nw', pts=[G(a0, SOUT(a0)), G(a1, SOUT(a1)), G(a1, SNW(a1)), G(a0, SNW(a0)), G(a0, SOUT(a0))],
                          y0=-0.3, y1=R2(nose_line(a0) + CHEEK_UP)))
for a in np.arange(A_START, LEN + 0.01, 0.5):     # the bank must not bury the cheek top
    hb = H(*G(a, SOUT(a) - 0.3))
    if hb > nose_line(a) + CHEEK_UP - 0.15: warn.append('cheek top %.2f under the bank %.2f at a %.1f' % (nose_line(a) + CHEEK_UP, hb, a))
# handrails (stainless, 42 mm): wall-mounted on the cheek wall and on the busway wall, centre rail on posts
RAIL_UP, RAIL_R = 0.9, 0.021
def rail_pts(sfn, a0, a1, drop0=0.25, drop1=0.25):
    ks = [a0] + [k for k in KN if a0 < k < a1] + [a1]
    pts = []
    for a in ks:
        x, z = G(a, sfn(a)); pts.append((x, nose_line(a) + RAIL_UP, z))
    first, last = pts[0], pts[-1]
    return [(first[0], first[1] - drop0, first[2])] + pts + [(last[0], last[1] - drop1, last[2])]
for nm, sfn, swall in (('rail_nw', lambda a: SNW(a) + 0.085, SNW), ('rail_se', lambda a: HALF - 0.085, lambda a: HALF)):
    # top ends 0.7 m behind the top nosing with a 0.3 m return down to the wall (Commons photo, pose compare)
    tube(nm, 'steel_stainless', rail_pts(sfn, A_NOSE - 0.7, LEN + 0.3 if nm == 'rail_se' else LEN - 0.05, drop0=0.3), RAIL_R)
    for a in list(np.arange(A_NOSE - 0.55, LEN, 1.2)):          # wall brackets
        s, sw = sfn(a), swall(a)
        x0, z0 = G(a, (s + sw) / 2)
        box('rail_bracket', 'steel_stainless', (x0, nose_line(a) + RAIL_UP - 0.07, z0), (0.03, 0.09, abs(sw - s) + 0.02), yaw_of(A))
# centre rail: hoop post at the top landing (photo: 0.22 m behind the nosing), posts at the landing ends and the foot
cpts = []
x, z = G(A_NOSE - 0.22, 0); cpts += [(x, Y_TOP - 0.05, z), (x, Y_TOP + RAIL_UP, z)]
for a in [A_NOSE, A_L0 + TREAD, A_L1, LEN + 0.3]:
    x, z = G(a, 0); cpts.append((x, nose_line(a) + RAIL_UP, z))
x, z = G(LEN + 0.3, 0); cpts.append((x, Y_FOOT - 0.05, z))
tube('rail_centre', 'steel_stainless', cpts, 0.024)
for a in (A_NOSE + 4 * TREAD + 0.15, A_L0 + TREAD + 0.1, A_L1 - 0.1, A_L1 + 4 * TREAD + 0.15):   # intermediate posts
    x, z = G(a, 0); yb = Y_TOP - RHO * sum(1 for r in RIS if r <= a)
    tube('rail_centre_post', 'steel_stainless', [(x, yb - 0.05, z), (x, nose_line(a) + RAIL_UP, z)], 0.02)
colliders.append(dict(name='rail_centre', pts=[G(A_NOSE - 0.22, 0), G(LEN + 0.3, 0)], y0=-0.3, y1=R2(Y_TOP + RAIL_UP)))
# iron picket fence at the top, NW side (photo): from the cheek's top end back along the lawn edge of the stair-top
# connector (= the stair NW edge produced); 6 m long (assumed: its far end is outside the photo)
FENCE_H, FENCE_L = 1.5, 6.0     # photo (pose compare): the top is ~1.3 m over the landing, the base on the lawn ~0.15 m lower
FS = (SNW(A_START) + SOUT(A_START)) / 2
fa = np.arange(A_START - 0.05, A_START - 0.05 - FENCE_L - 1e-6, -0.125)
fyaw = yaw_of(A)
for k, a in enumerate(fa):
    x, z = G(a, FS); hb = H(x, z)
    if k % 19 == 0: box('fence_post', 'iron_black', (x, hb - 0.1, z), (0.06, FENCE_H + 0.15, 0.06), fyaw)
    else: box('fence_picket', 'iron_black', (x, hb - 0.05, z), (0.02, FENCE_H + 0.05, 0.02), fyaw)
for yo in (0.12, FENCE_H - 0.1):
    pts = []
    for a in np.linspace(fa[0], fa[-1], 9):
        x, z = G(a, FS); pts.append((x, H(x, z) + yo, z))
    tube('fence_rail', 'iron_black', pts, 0.018, 4)
colliders.append(dict(name='fence', pts=[G(fa[0], FS), G(fa[-1], FS)], y0=-0.3, y1=R2(Y_TOP + FENCE_H)))
STAIR = dict(**frame(), half=HALF, len=R2(LEN), y_top=round(Y_TOP, 5), y_foot=Y_FOOT, rho=round(RHO, 5), tread=TREAD, risers=[R2(r) for r in RIS],
             a_start=R2(A_START), landing=[R2(A_L0), R2(A_L1)], y_landing=R2(Y_LAND),
             poly=[[R2(v) for v in G(A_START, SNW(A_START))], [R2(v) for v in G(A_START, HALF)], [R2(v) for v in G(LEN, HALF)], [R2(v) for v in G(LEN, SNW(LEN))]])

# ================================================================== 2. busway retaining wall + glass-block screen
# NW face on the walkway's SE edge (groundplan Sidewalk 8855 = the DEM 0 -> +3 step) over its whole length: on the BPDA
# 2023 ortho the wall's shadow edge follows 8855's SE edge straight up to (-70.5,372.1) (DATA's check, re-checked here),
# and TERRAIN's keep line is the same line. The ruggles-station NW wing corner f12b (the existing wall ends there) is
# 3.4 m east of that end, so a short return closes the gap: (-70.5,372.1) -> f12b, run 0.35 m on into the wing so its
# end face is hidden. The other end is the stair top, where a concrete pier ends the wall (photo).
# Levels match the wing (ruggles-station.js: concreteLight 0-4.4, glass-block clerestory 4.4-7.6); the photo pose gives a
# concrete top of about 5.2 m over the walkway near the stair (open point). Mural not modelled (owner: plain concrete).
F12B = (-67.2, 372.8)
BW_NE = (-70.5, 372.1)                                      # NE end of Sidewalk 8855's SE edge
_tr = unit(np.asarray(F12B) - np.asarray(BW_NE))
BW = [tuple(np.asarray(F12B) + _tr * 0.35), BW_NE, (-80.7, 385.1), (-89.95, 397.1), tuple(E0), G(A_START, HALF)]   # ends at the pier's SW face (top band)
BW_T, Y_CON, Y_GB0, Y_GB1, Y_CAP = 0.5, 4.4, 4.4, 7.6, 7.72
def offset_poly(pts, d):
    """offset a polyline by d to the right of travel (+ = SE here), mitred"""
    P = np.asarray(pts, float); out = []
    for i in range(len(P)):
        t0 = unit(P[i] - P[i - 1]) if i > 0 else None; t1 = unit(P[i + 1] - P[i]) if i < len(P) - 1 else None
        n0 = np.array([-t0[1], t0[0]]) if t0 is not None else None; n1 = np.array([-t1[1], t1[0]]) if t1 is not None else None
        if n0 is None: n = n1
        elif n1 is None: n = n0
        else: m = unit(n0 + n1); n = m / max(0.3, float(m @ n1))
        out.append(P[i] + n * d)
    return out
# thickness goes SE (away from the walkway): the side of travel on which +Rv lies on the stair segment
_t = unit(np.asarray(BW[-1]) - np.asarray(BW[-2])); SGN = 1.0 if float(np.array([-_t[1], _t[0]]) @ Rv) > 0 else -1.0
def bw_rows(d0, d1, y0, y1):
    a, b = offset_poly(BW, SGN * d0), offset_poly(BW, SGN * d1)
    return [[p[0], p[1], q[0], q[1], y0, y1] for p, q in zip(a, b)]
ribbon('busway_wall', 'concrete_cast', bw_rows(0.0, BW_T, -0.3, Y_CON))
ribbon('busway_screen', 'glassLit_block', bw_rows(0.1, 0.3, Y_GB0, Y_GB1), uv='screen')
ribbon('busway_cap', 'aluminium_cap', bw_rows(0.06, 0.34, Y_GB1, Y_CAP))
colliders.append(dict(name='busway_wall', pts=[tuple(p) for p in offset_poly(BW, 0)] + [tuple(p) for p in offset_poly(BW, SGN * BW_T)][::-1] + [tuple(BW[0])], y0=-0.3, y1=Y_CAP))
# aluminium mullions every 2.0 m and a transom at mid height, both faces (as the wing's glass-block texture)
segs = list(zip(BW[:-1], BW[1:]))
for (p, q) in segs:      # a mullion on every joint, then every 2.0 m
    p, q = np.asarray(p), np.asarray(q); L = np.linalg.norm(q - p); t = (q - p) / L; n = np.array([-t[1], t[0]]) * SGN
    for k in np.arange(0.0, L - 0.3, 2.0):
        c = p + t * k
        for face in (0.08, 0.32):
            cc = c + n * face
            box('screen_mullion', 'aluminium_mullion', (cc[0], Y_GB0, cc[1]), (0.06, Y_GB1 - Y_GB0, 0.05), yaw_of(t))
    for face in (0.08, 0.32):
        a0 = p + n * face; b0 = q + n * face; c = (a0 + b0) / 2
        box('screen_transom', 'aluminium_mullion', (c[0], (Y_GB0 + Y_GB1) / 2 - 0.03, c[1]), (L, 0.06, 0.05), yaw_of(t))
# pier at the stair top (Commons photo, pose): the wall ends in a concrete pier whose SW face is about at the stair's top
# edge (TERRAIN landing band), 0.05 m proud of the wall face on the stair side, flush with the wall's back, top level
# with the wall's concrete; the glass-block panel's end frame stands on it
PIER_A1 = 0.45
pier = [G(A_START, HALF - 0.05), G(PIER_A1, HALF - 0.05), G(PIER_A1, HALF + BW_T), G(A_START, HALF + BW_T)]
prism('pier', 'concrete_cast', pier, -0.3, Y_CON + 0.05)
x, z = G(A_START + 0.15, HALF + 0.2); box('screen_endpost', 'aluminium_mullion', (x, Y_CON + 0.05, z), (0.3, Y_CAP - Y_CON - 0.05, 0.36), yaw_of(A))
colliders.append(dict(name='pier', pts=pier + [pier[0]], y0=-0.3, y1=Y_CAP))

# ================================================================== 3. retaining walls on the field's creases
# terrain.json `crease`: polylines where the field steps from the raised side to 0, with `crease_kind` / `crease_layer`
# (the grid its raised side samples):
#   'wall'   scope line CUT south of Ruggles St, the tie-in strip's south side, the busway deck's NE end (facing the
#            station forecourt at 0). Inner face 0.05 m inside the raised side, 0.3 m thick on the low side, from -0.3 to
#            the field + 0.25 (coping); galvanised railing where the drop is over 0.6 m.
#   'pit'    the busway deck over the Orange Line trench's NW wall and its portal lintel (crease 0.3 m out from the trench
#            face): the same wall, its outer face deck.pit.recess behind the trench face (no coplanar faces with the
#            greenline wall, which covers its foot), built only where its coping clears the greenline wall / lintel top
#            (deck.pit.top) by 0.05 m; railing all along (the drop is to the trench floor).
#   'none'   the busway wall keep line (the busway wall is the structure); 'stair' the stair solid / cheek wall closes it.
# Without `crease` (older terrain.json) the scope line from the stair top to the north kerb is used.
creases = TJ.get('crease')
if not creases:
    warn.append('terrain.json has no crease: fallback scope line only')
    creases = [[[-102.6, 413.65], [-110.5, 431.0], [-113.0, 442.0]]]
kinds = TJ.get('crease_kind') or ['wall'] * len(creases)
layers = TJ.get('crease_layer') or [0] * len(creases)
PIT = (DK or {}).get('pit', dict(recess=0.02, top=1.0))
RW_T, COPE, RAIL_UP2 = 0.3, 0.25, 0.85   # coping 0.1 m over a draped sidewalk (field + 0.15): no coplanar faces
walls_out = []
def on_stair_edge(p):   # the stair's own creases: the stair solid / cheek wall / busway wall close those
    if not ST: return False
    q = np.asarray(ST['poly'], float)
    for a, b in zip(q, np.roll(q, -1, axis=0)):
        t = np.clip(np.dot(p - a, b - a) / np.dot(b - a, b - a), 0, 1)
        if np.linalg.norm(a + (b - a) * t - p) < 0.1: return True
    return False
for ci, cr in enumerate(creases):
    kind, g = kinds[ci], (bil2 if layers[ci] == 1 else bil)
    if kind in ('none', 'stair'): continue
    P = np.asarray(cr, float)
    if all(on_stair_edge(p) for p in P): continue
    # resample to <= 1 m
    pts = [P[0]]
    for a, b in zip(P[:-1], P[1:]):
        L = np.linalg.norm(b - a); k = max(1, int(math.ceil(L / 1.0)))
        pts += [a + (b - a) * t for t in np.linspace(0, 1, k + 1)[1:]]
    P = np.asarray(pts)
    if len(P) < 2: continue
    # raised side: sample both local normals (n = right of travel, the direction offset_poly(+d) moves) along the line
    vote = 0.0
    for i in range(0, len(P), max(1, len(P) // 12)):
        ti = unit(P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]); ni = np.array([-ti[1], ti[0]])
        vote += H(*(P[i] + ni * 0.4)) - H(*(P[i] - ni * 0.4))
    side = 1.0 if vote > 0 else -1.0
    # raised side = side * n: inner face 0.05 m into it, outer face RW_T on the low side (pit: recessed)
    t_out = RW_T - PIT['recess'] if kind == 'pit' else RW_T
    inner = offset_poly(P, side * 0.05); outer = offset_poly(P, -side * t_out)
    hin = []
    for i, p in enumerate(P):
        ti = unit(P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]); ni = np.array([-ti[1], ti[0]]) * side
        hin.append(max(g(*p), g(*(p + ni * 0.3)), g(*(p - ni * 0.15))))   # the drape's raised value reaches past the crease
    hin = np.asarray(hin)
    if hin.max() < 0.05: continue
    # rows in runs: every row, or for 'pit' the rows whose coping clears the greenline wall / lintel top
    keep_row = hin + COPE > PIT['top'] + 0.05 if kind == 'pit' else np.ones(len(P), bool)
    wruns, cur = [], []
    for i in range(len(P)):
        if keep_row[i]: cur.append(i)
        elif cur: wruns.append(cur); cur = []
    if cur: wruns.append(cur)
    wruns = [r for r in wruns if len(r) > 1]
    if not wruns: continue
    rail_at = (lambda i: True) if kind == 'pit' else (lambda i: hin[i] > 0.6)
    for wr in wruns:
        ribbon('retaining_%d' % ci, 'concrete_cast', [[inner[i][0], inner[i][1], outer[i][0], outer[i][1], -0.3, hin[i] + COPE] for i in wr])
        for i0, i1 in zip(wr[:-1], wr[1:]):
            colliders.append(dict(name='retaining_%d' % ci, pts=[tuple(P[i0]), tuple(P[i1])], y0=-0.3,
                                  y1=R2(max(hin[i0], hin[i1]) + COPE + (RAIL_UP2 if rail_at(i0) or rail_at(i1) else 0))))
    # railing on the wall centre line where the drop > 0.6 m (pit walls: all along)
    cl = offset_poly(P, -side * (t_out / 2 - 0.05))
    runs = []
    for wr in wruns:
        cur = []
        for i in wr:
            if rail_at(i): cur.append(i)
            elif cur: runs.append(cur); cur = []
        if cur: runs.append(cur)
    for run in runs:
        if len(run) < 2: continue
        # posts every ~2 m along the run
        cum = [0.0]
        for i0, i1 in zip(run[:-1], run[1:]): cum.append(cum[-1] + float(np.linalg.norm(cl[i1] - cl[i0])))
        for yo in (0.42, RAIL_UP2):     # rails over the coping (top rail ~1.0 m over the raised walking surface)
            tube('railing_%d' % ci, 'steel_galvanised', [(cl[i][0], hin[i] + COPE + yo, cl[i][1]) for i in run], 0.024, 6)
        Ltot = cum[-1]; npost = max(2, int(round(Ltot / 2.0)) + 1)
        for s in np.linspace(0, Ltot, npost):
            k = int(np.searchsorted(cum, s, side='right') - 1); k = min(k, len(run) - 2)
            f = (s - cum[k]) / max(1e-6, cum[k + 1] - cum[k])
            p = cl[run[k]] * (1 - f) + cl[run[k + 1]] * f; hp = hin[run[k]] * (1 - f) + hin[run[k + 1]] * f
            d = cl[run[k + 1]] - cl[run[k]]
            box('railing_post', 'steel_galvanised', (p[0], hp + COPE - 0.02, p[1]), (0.05, RAIL_UP2 + 0.05, 0.05), yaw_of(d))
    walls_out.append(dict(i=ci, kind=kind, layer=layers[ci], n=len(P), len=R2(sum(np.linalg.norm(np.diff(P, axis=0), axis=1))),
                          built=R2(sum(float(np.linalg.norm(np.diff(P[r], axis=0), axis=1).sum()) for r in wruns)),
                          hmax=R2(hin.max()), side=side, a=[R2(P[0][0]), R2(P[0][1])], b=[R2(P[-1][0]), R2(P[-1][1])]))

# ================================================================== 4. Ryder Lot paint
# groundplan Pave_Mrk_Line inside the lot (Parking 1121 + the staging strip): 14 + 14 double row with its centre line
# and end hatch, the 8-stall south bay, the 6 van stalls against the apron, the staging hatch; BPDA 2023: lines are
# yellow; two accessible stalls with a ladder-hatched aisle and blue symbol pads at x -110.6..-103.2 (not in the
# groundplan, measured on the ortho). Lot surface is ground 'parking' at y 0.02 (DATA): paint at 0.04.
LOT = Path(np.asarray(gp('Parking', 1121)))
STAGE = Path(np.asarray([(-111.3, 381.3), (-102.25, 383.3), (-102.25, 390.0), (-111.3, 390.0)]))
PAINT_Y, PAINT_W = 0.04, 0.10
def inlot(p): return LOT.contains_point(p, radius=0.6) or LOT.contains_point(p, radius=-0.6) or STAGE.contains_point(p)
npaint = 0
for i, f in enumerate(GP['Pave_Mrk_Line']):
    p = np.asarray(f['p'], float)
    if p[:, 0].max() < -162 or p[:, 0].min() > -94 or p[:, 1].max() < 372 or p[:, 1].min() > 418: continue
    if not all(inlot(q) for q in p): continue
    for a, b in zip(p[:-1], p[1:]):
        L = np.linalg.norm(b - a)
        if L < 0.05: continue
        t = (b - a) / L; n = np.array([-t[1], t[0]]) * PAINT_W / 2
        k = max(1, int(math.ceil(L / 1.0)))      # <= 1 m pieces so the paint follows the draped lot surface
        for i0 in range(k):
            p, q = a + (b - a) * i0 / k, a + (b - a) * (i0 + 1) / k
            quad('paint_lot', 'paint_yellow', [p - n, q - n, q + n, p + n], PAINT_Y); npaint += 1
# accessible stalls (BPDA): lines perpendicular to the south facade
FAC = unit(np.array([-82.8, 381.1]) - np.array([-156.8, 372.9])); FN = np.array([-FAC[1], FAC[0]])   # FN points south
if FN[1] < 0: FN = -FN
for x0 in (-110.6, -107.8, -106.0, -103.2):
    a = np.array([x0, 379.0]); b = a + FN * 5.6; t = FN; n = FAC * PAINT_W / 2
    quad('paint_acc', 'paint_yellow', [a - n, b - n, b + n, a + n], PAINT_Y); npaint += 1
for k in np.arange(0.3, 5.4, 0.6):      # ladder hatch in the aisle
    a = np.array([-107.8, 379.0]) + FN * k; b = np.array([-106.0, 379.0]) + FN * k
    quad('paint_acc', 'paint_yellow', [a - FN * 0.05, b - FN * 0.05, b + FN * 0.05, a + FN * 0.05], PAINT_Y); npaint += 1
for cx, cz in ((-109.5, 383.8), (-105.1, 384.4)):    # blue symbol pads (plain: no icon readable on the ortho)
    c = np.array([cx, cz]); u, v = FAC * 0.5, FN * 0.5
    quad('paint_acc_pad', 'paint_blue', [c - u - v, c + u - v, c + u + v, c - u + v], PAINT_Y + 0.002)

# ================================================================== 5. kerbs
# Apron kerb: dropped (DATA: the apron is a ground 'sidewalk' layer, ground.js draws its granite kerbs).
# Island (ground 'grass', no auto kerb): concrete kerb on its lot side, from the rounded nose to where the island opens
# into the bank lawn (Mapillary 3471778839837442 / 961775593459001: light concrete kerb, rounded nose, grass behind).
lotp = gp('Parking', 1121)
i0 = min(range(len(lotp)), key=lambda i: math.hypot(lotp[i][0] + 156.85, lotp[i][1] - 389.25))
i1 = min(range(len(lotp)), key=lambda i: math.hypot(lotp[i][0] + 153.8, lotp[i][1] - 405.05))
def ring_path(ring, a, b, via):
    """vertices of a closed ring from index a to index b, going the way that passes nearest to `via`"""
    n = len(ring)
    fwd = [ring[(a + k) % n] for k in range((b - a) % n + 1)]
    bwd = [ring[(a - k) % n] for k in range((a - b) % n + 1)]
    d = lambda path: min(math.hypot(p[0] - via[0], p[1] - via[1]) for p in path)
    return fwd if d(fwd) < d(bwd) else bwd
kp = np.asarray(ring_path(lotp, i0, i1, (-155.8, 391.0)), float)   # nose -> west side of the lot -> south end
KERB_W, KERB_H = 0.15, 0.15
cen = np.array([-157.8, 397.0])       # a point inside the island: the kerb body goes to that side
t = unit(kp[-1] - kp[0]); nr = np.array([-t[1], t[0]])     # right of travel (= offset_poly's +d direction)
isl_side = 1.0 if float((cen - kp[len(kp) // 2]) @ nr) > 0 else -1.0
k_in = offset_poly(kp, isl_side * KERB_W)    # island side: kerb back
k_out = offset_poly(kp, -isl_side * 0.01)   # lot side: kerb face just over the lot edge
ribbon('kerb_island', 'concrete_kerb', [[a[0], a[1], b[0], b[1], -0.1, KERB_H] for a, b in zip(k_out, k_in)])

# ================================================================== 6. NW shrub bed (research #10, Mapillary 2462988190899113)
# Mulch bed hugging Ryder's north facade from the Leon St sidewalk edge (groundplan Sidewalk 3442) ~10 m east, ~4 m deep
# at the corner; low shrub masses. Mulch top 0.07 over the lawn (0.01).
FW = unit(np.array([-120.7, 336.3]) - np.array([-152.3, 332.8]))
def fz(x): return 332.8 + (x + 152.3) * FW[1] / FW[0]
BED = [(-152.6, fz(-152.6) + 0.05), (-152.5, 328.4), (-150.4, 328.05),   # west edge tucked under the Leon sidewalk (game edge x ~ -152.2, probed)
       (-148.6, 328.1), (-146.6, 328.7), (-144.7, 329.8),
       (-143.2, 331.3), (-142.4, fz(-142.4) + 0.05)]
prism('bed_nw', 'mulch_bark', BED, -0.02, 0.07)
SHR = [(-150.7, 331.4, 0.75, 0.7), (-149.3, 329.5, 0.6, 0.55), (-147.6, 331.5, 0.8, 0.75), (-146.2, 330.0, 0.55, 0.5),
       (-144.7, 332.1, 0.7, 0.65), (-150.9, 329.5, 0.45, 0.45), (-143.6, 332.9, 0.5, 0.5)]
for k, (x, z, r, h) in enumerate(SHR):
    blob('shrub_nw', 'shrub_evergreen', (x, 0.05 + h * 0.45, z), (r, h * 0.55, r * 0.9), k)

# ================================================================== 7. vans, backed in at the apron (ctx.siteParked)
# van stall lines Pave_Mrk_Line 25454..25458 (x -146.2..-133.4); five vans as on the BPDA 2023 ortho (lead's decision; the
# traffic pool has 8 parked van slots shared with the streets, so a sixth would hide a street van), west to east:
# orange, orange, (empty), white, orange, orange. Backed in as on the ortho (windscreens at the lot end): rears 0.3 m off
# the apron kerb, heading along the stall lines towards the lot.
VL = [gp('Pave_Mrk_Line', i) for i in (25458, 25457, 25456, 25455, 25454)]
d = unit(np.asarray(VL[0][1]) - np.asarray(VL[0][0]))      # south -> north along a line
if d[1] > 0: d = -d
def kerb_z(x):   # apron edge (Parking 1121 north edge) at x, van part
    xs, zs = [-148.3, -137.6, -131.05], [375.75, 377.1, 378.0]
    return float(np.interp(x, xs, zs))
def x_at(line, z):    # x of a stall line at z
    (x0, z0), (x1, z1) = line[0], line[-1]; return x0 + (x1 - x0) * (z - z0) / (z1 - z0)
ZM = 379.3           # mid-depth of the stalls
edges = [float(np.interp(ZM, [375.75, 379.6], [-148.3, -148.85]))] + [x_at(l, ZM) for l in VL] + [float(np.interp(ZM, [378.0, 378.45, 382.3], [-131.05, -130.65, -131.2]))]
cents = [(a + b) / 2 for a, b in zip(edges[:-1], edges[1:])]
ORANGE, WHITE = 0xd2582c, 0xf4f4f2
cols = [ORANGE, ORANGE, None, WHITE, ORANGE, ORANGE]    # 2023 ortho: the third stall is empty
vans = []
for x, c in zip(cents, cols):
    if c is None: continue
    # x is the stall centre at ZM; the kerb end 0.3 m off the kerb, centre 2.95 m from it along the stall line
    zn = kerb_z(x) + 0.3; cz = zn + 5.9 / 2 * abs(d[1]); cxx = x + d[0] / d[1] * (cz - ZM)
    vans.append(dict(x=R2(cxx), z=R2(cz), hx=R2(-d[0]), hz=R2(-d[1]), type='van', color=c))   # backed in: heading -d, towards the lot

# ================================================================== write
J = dict(note='Ryder Hall surroundings SITE plan (research/buildings/site-ryder/plan.py); game coords, true heights; '
              'geo -> build_blend.py, stair / colliders / parked -> _site-ryder/site.js',
         terrain=dict(has_crease=bool(TJ.get('crease')), has_keep=bool(KEEP), has_stair=bool(ST), has_deck=bool(DK)),
         stair=STAIR, colliders=[dict(name=c['name'], pts=[[R2(x), R2(z)] for x, z in c['pts']], y0=c['y0'], y1=c['y1']) for c in colliders],
         parked=vans, walls=walls_out, geo=geo)
with open(OUT, 'w') as f: json.dump(J, f, separators=(',', ':'))
print('wrote', OUT, os.path.getsize(OUT), 'B;', len(geo), 'primitives,', len(colliders), 'colliders,', len(vans), 'vans,', npaint, 'paint quads')
print('stair: y_top %.3f  y_foot %.2f  18 risers x %.3f  treads %.2f  nosing a %.2f  landing a %.2f..%.2f (%.2f m) at y %.2f  len %.2f' % (
    Y_TOP, Y_FOOT, RHO, TREAD, A_NOSE, A_L0, A_L1, A_L1 - A_L0, Y_LAND, LEN))
for w_ in walls_out: print('  wall', w_)
for s in warn: print('WARNING', s)
