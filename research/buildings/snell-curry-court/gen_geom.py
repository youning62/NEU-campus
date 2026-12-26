#!/usr/bin/env python3
"""Snell-Curry court (site-snell-curry-court): geometry generator, step 1 of 2.

System python (shapely 2.1+, numpy, PIL). Writes
  .agent/scc/geom.json                               mesh data per material (Blender coords: X east, Y north, Z up)
  research/buildings/snell-curry-court/tex/*.png     procedural textures (no photos)
  src/world/b/core/_site/snell-curry-court-plan.json logic data for the JS module (colliders, walkables, keep-outs)
Step 2: blender -b --python research/buildings/snell-curry-court/gen_blend.py  (builds assets/blender/core/site-snell-curry-court.blend)

Layout sources: BPDA groundplan 'Sidewalk' rings + BPDA 2011 'Wall' structures (planter walls, stair cheek walls,
top elevations), BPDA 2011 terrain (the sunken landing ~0.9 m below the Hayden/Curry walk), BPDA 2023 ortho,
OSM footways/steps, owner photos (court-25..29, snell-31/34/35/36; reference only, never committed).
Game coords below: x east, z south, y up (metres, origin 42.3398N 71.0892W).
"""
import json, math, os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import shapely
from shapely.geometry import Polygon, LineString, Point, MultiPolygon
from shapely.geometry import box as sbox
from shapely.ops import unary_union

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
TEX = os.path.join(REPO, 'research/buildings/snell-curry-court/tex')
OUT = os.path.join(REPO, '.agent/scc/geom.json')
PLAN = os.path.join(REPO, 'src/world/b/core/_site/snell-curry-court-plan.json')
rnd = random.Random(25)

# ------------------------------------------------------------------ levels (game y)
Y0 = 0.07                 # court paving top (= grade; buildings and Snell's stair foot stand at 0)
YL = Y0 - 0.92            # sunken landing at the Blackman/Curry corner (BPDA terrain 1.25 vs walk 2.17 m NAVD88)
RISE_L = (Y0 - YL) / 6    # curved stair: 6 risers
# repair r4 (owner 2026-12-25: "the walk can be flat, it only has to be higher than the walks round the Student Center;
# the whole plaza can be flat"): the Snell-side plaza (rose, walk along Snell's north face, island walk) is ONE level, Y0
# (grade 0 + paving), and everything round Curry (lowered Curry walk, neck, canopy forecourt) is the terrain-r3 floor
# -1.44 = Y0 - 1.51. The court is generated at its FINAL heights south of BAND_Z1 (court-delta.json is 0 there); north
# of it (canopy forecourt, Hayden / Blackman tip) the r12 convention stays (built round Y0, lowered by DELTA = -1.51).
YC = Y0 - 1.51            # r7 (owner: lower the box so the Richards mural stair is 9 risers again): ring = -1.44
# was: YC = Y0 - 0.60            # r5 (photos win): Curry walk ring 4 risers (court-28) below the rose plaza = -0.53; the canopy landing
                          # is 6 more risers down (court-25) = -1.45 ~ Lane A corridor -1.44 (court-delta D = YC - gnat)
YP = Y0 + 0.15            # path through the SE planter: 1 riser up from the rose side, 10 risers up from the lowered Curry walk
ST2_N, RUN2 = 10, 0.35    # r7: 10 risers x 0.151 (owner: add risers where there is a stair)  # r5: 4 stair between the rose plaza and the lowered Curry walk (court-28: 4 risers / 0.6 m; r4: 1.51 m)
RISE2 = (Y0 - YC) / ST2_N
BAND_Z0, BAND_Z1 = 69.0, 72.2   # r4: r12-convention forecourt (z < BAND_Z0) -> final-height court (z > BAND_Z1)

# ------------------------------------------------------------------ plan (game x, z)
AREA = [(86.0, 48.0), (94.8, 48.0), (101.7, 60.7), (102.3, 61.8), (107.7, 71.9), (100.6, 75.7), (97.9, 82.8), (109.4, 104.3),
        (112.1, 102.87), (112.1, 112.3), (111.43, 112.66),   # round 11: lowered Curry walk out to x 112.1 (issue 12) (83.5, 127.3), (81.04, 126.08), (68.28, 133.58),   # round 7: to Snell's NW-wing north face, BPDA outline (3f70285)
        (66.2, 131.9), (63.6, 127.3), (60.5, 127.2), (59.0, 129.5), (57.5, 120.0), (55.0, 95.5), (54.6, 88.9), (58.5, 87.2),
        (61.3, 92.1), (91.7, 74.7), (82.0, 57.6)]
# round 11: N_BED east face moved ~0.3 m west (court-27 back-projection at y 0: bed edge (90.92,80.39)-(88.74,83.28),
# granite strip outer edge (91.62,80.6)-(89.65,83.55)); a flat granite strip lies between it and the brick paving
NB_STRIP = ((92.75, 78.2), (91.96, 79.47), (86.31, 87.12))
ROSE_C, ROSE_R = (82.0, 99.2), 10.0          # concentric paver field (aerial 20 m across; snell-35/36)
N_BED = [(91.7, 74.7), (93.1, 74.3), (93.3, 75.7), (93.2, 77.0), (92.75, 78.2), (91.96, 79.47), (86.31, 87.12), (85.8, 88.0), (84.8, 88.6),
         (83.8, 88.8), (82.0, 88.8), (80.3, 89.0), (78.6, 89.3), (77.0, 90.0), (75.7, 90.9), (74.5, 92.0), (73.5, 93.3), (72.4, 95.0),
         (71.0, 95.7), (65.0, 94.8), (58.1, 93.8), (57.2, 93.5), (56.5, 93.1), (55.9, 92.5), (55.2, 90.2), (58.5, 87.2), (61.3, 92.1)]
HB = [(91.7, 74.7), (82.0, 57.6), (82.6, 51.0), (84.0, 51.0), (85.1, 56.0), (86.3, 59.5), (86.8, 60.8), (91.7, 68.8), (92.2, 70.0), (93.1, 74.3)]
# east curb re-solved from court-28 (camera 99.0,89.25 yaw 127): runs SSE from (95.5,88.4) to the 4-step stair foot
ISLAND = [(93.6, 82.7), (89.2, 88.8), (89.0, 89.7), (89.1, 90.5), (89.7, 91.5), (91.5, 93.8), (92.5, 94.3), (93.9, 94.4), (95.6, 94.5),
          (96.1, 94.35), (96.55, 93.75), (96.7, 92.6), (96.45, 91.2), (95.95, 89.7), (95.3, 88.4), (94.8, 87.3), (94.8, 85.6), (94.9, 83.8), (95.05, 82.7), (95.0, 82.0), (94.3, 82.1)]
# walk side bulges and sweeps to the stair (court-28); N end east side from the court-27 pose_fit curb back-projection (x 95.1-95.2 outer)
def catmull(pts, n=5):
    """Catmull-Rom through the control points (open), n samples per span: smooth curbs"""
    P = [pts[0]] + list(pts) + [pts[-1]]; out = []
    for k in range(1, len(P) - 2):
        p0, p1, p2, p3 = (np.array(P[k + d]) for d in (-1, 0, 1, 2))
        for t in np.linspace(0, 1, n, endpoint=False):
            q = 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3)
            out.append((round(float(q[0]), 3), round(float(q[1]), 3)))
    return out + [tuple(pts[-1])]


# round 8: east end re-derived from court-29 (pose A) cap-front back-projection at cap height +0.45 over the walk:
# (109.22,110.72) (108.88,110.38) (108.35,109.81) (107.71,109.17) (106.89,108.33), beyond the stair (105.78,106.93)
# (104.01,104.47) (far, +-0.9 m) and the BPDA 3D wall's inner face. One smooth curve from the rose side to the tip by
# the camera; the tip turns round into the seat drum. The south side runs W outside court-29's left frame edge: the photo
# shows mulch at (106.7,111.7) (103.9,111.5) (98.7,111.0), so the round-6 narrow tongue and the notch at (98.7,106.8)
# are gone.
# round 9: the path stair's mouth sits in this wall between a brick pier (105.0,106.86) and the round granite drum
# (106.3,108.4) (court-29 at cap height +0.52), so the curve runs through the mouth chord (105.1,106.75)-(106.3,108.2)
SE_NE = catmull([(98.2, 98.3), (99.6, 98.8), (100.9, 99.8), (103.1, 102.7), (104.2, 105.1), (105.1, 106.75), (106.3, 108.2), (107.6, 109.1), (108.35, 109.8),
                 (109.35, 110.75), (109.7, 111.45), (109.55, 111.95), (109.0, 112.3)], 5)
# round 11: court-29 shows only mulch and the drum left of the tip; the left frame edge ray at cap height passes
# (108.04,111.96)-(107.1,111.88), so the south return runs ~0.3-0.5 m further south (out of frame), not north
SE_S = catmull([(109.0, 112.3), (108.3, 112.45), (107.3, 112.6), (106.0, 112.7), (104.0, 112.8), (101.0, 112.9), (97.5, 113.4), (92.3, 114.2)], 4)
SE_BED = [(93.0, 99.5), (94.2, 98.6), (96.4, 98.3)] + SE_NE + SE_S[1:-1] + [(92.3, 114.2), (90.1, 115.2), (89.1, 115.1), (87.8, 114.5),
          (87.0, 113.8), (86.3, 112.3), (86.2, 111.2), (86.5, 109.7), (87.2, 108.8), (88.5, 107.8), (89.6, 106.8), (90.7, 105.5),
          (91.5, 104.0), (92.2, 102.3), (92.5, 100.7)]
SE_ROSE0 = SE_BED.index((92.3, 114.2))      # start of the rose-facing (west) edge, for the boulders
# r5 round 5 (coordinator decision, snell-33 + Snell r14 ramp): the planter is wrong, not Snell. Its south side is pulled
# 2.5 m north (full shift south of z 112.5, tapering to 0 at z 108.5 so the path mouth / north edge keep their place),
# then clipped to keep >= 2.5 m clear walk between its curb and the outer wall of Snell's low-wing ramp (lw* ramps,
# read from Snell's plan, not edited) all the way from the Snell north walk to the Curry ring.
def _se_pull(p, D=2.5, B=4.0):
    return (p[0], round(p[1] - D * min(1.0, max(0.0, (p[1] - 108.5) / B)), 3))
_SNU = json.load(open(os.path.join(REPO, 'src/world/b/core/_site/snell-undercroft-plan.json')))
_fo, _fu, _fv = _SNU['frame']['o'], _SNU['frame']['u'], _SNU['frame']['v']
_FW = lambda a, b: (_fo[0] + a * _fu[0] + b * _fv[0], _fo[1] + a * _fu[1] + b * _fv[1])
SN_LW_RAMPS = unary_union([LineString([_FW(*r['a']), _FW(*r['b'])]).buffer(r['w'] / 2, cap_style='flat') for r in _SNU['ramps'] if r['name'].startswith('lw')])
_se_rose_pt = _se_pull(SE_BED[SE_ROSE0])
_seT = Polygon([_se_pull(q) for q in SE_BED]).buffer(0).difference(SN_LW_RAMPS.buffer(2.55)).buffer(0.3).buffer(-0.3)
_seT = max(getattr(_seT, 'geoms', [_seT]), key=lambda g: g.area)
_se_ccw0, _se_start = Polygon(SE_BED).exterior.is_ccw, SE_BED[0]
SE_BED = [(round(x, 3), round(z, 3)) for x, z in list(_seT.simplify(0.02).exterior.coords)[:-1]]
if Polygon(SE_BED).exterior.is_ccw != _se_ccw0: SE_BED = SE_BED[::-1]                  # same winding as before
_i0 = min(range(len(SE_BED)), key=lambda i: math.dist(SE_BED[i], _se_start)); SE_BED = SE_BED[_i0:] + SE_BED[:_i0]   # same start
SE_ROSE0 = min(range(len(SE_BED)), key=lambda i: math.dist(SE_BED[i], _se_rose_pt))
KIDNEY = [(66.2, 112.2), (67.9, 114.0), (69.8, 115.5), (71.4, 116.5), (73.2, 117.2), (75.0, 117.2), (76.8, 116.8), (78.0, 115.4),
          (78.8, 113.7), (79.0, 112.5), (78.6, 110.7), (77.7, 109.2), (76.3, 108.2), (74.8, 107.0), (73.5, 105.5), (72.5, 103.9),
          (71.9, 102.2), (71.5, 100.4), (71.0, 99.3), (70.0, 98.6), (62.1, 97.5), (61.0, 98.0), (60.1, 99.0), (59.9, 100.8),
          (61.2, 103.6), (63.4, 107.9), (64.9, 110.3)]
NB1 = [(91.45, 57.6), (96.45, 54.95), (99.15, 59.75), (98.85, 60.65), (95.2, 62.3), (93.5, 62.2), (92.5, 61.9), (91.4, 61.0), (90.8, 59.7), (90.8, 58.5)]
NB2 = [(89.4, 52.9), (92.8, 50.7), (95.6, 48.9), (97.0, 51.2), (89.8, 55.1), (89.5, 55.8)]
# Curry door south bed (court-26 right: yews, boulders, granite block seat)
CDB = [(100.9, 70.3), (103.6, 68.9), (105.7, 72.5), (102.4, 74.4)]

# --- sunken landing, curved stair, ramp (court-25/26)
FL0, FLT, FLN = np.array([102.3, 61.8]), np.array([0.4712, 0.8820]), np.array([-0.8820, 0.4712])   # Curry/Blackman facade line, outward normal
FP = lambda s, o=0.0: FL0 + FLT * s + FLN * o
# terrain r3 (owner 2026-12-25, shot 122: "the stair should face that door"): the arc centre sits in front of the canopy door
# (FP 5.42 = door centre), so the 6 risers descend toward the door; the landing is the floor in front of it and the door
# is at landing level again (court-26: threshold ~0.85 m below the plaza); the railed ramp along the Blackman/Curry wall
# descends SOUTH to the door (court-26), the cheek wall / liriope bed between stair and door (CB) and the walk down from
# the Hayden side are gone (the old landing corner is plaza now).
# repair r4: r3's re-sited stair (centre in front of the door) did not match court-25 (camera on the landing at
# (99.0, 62.0) sees the 6 risers rising SW toward Hayden's fire stair); back to the BPDA arc (court-25 pose verified), the
# landing runs from the stair foot east along the facade to the canopy door (court-26: door at the lower level), the
# ramp descends SOUTH along the wall (court-26) to the landing just north of the door, ~8 %.
# r5 round 4 (owner, court-26): ONE circular arc wrapping the landing, centred ON the canopy door's centreline (s 5.45);
# the 2 intermediate rails split it into 3 equal sections and the middle one is centred on that axis, square to it, so
# door, landing and middle flight share one axis (BPDA curb arc: centre ~ s 7.2 o 1.2, r ~6.3, projected onto the axis).
# The south section ends at the Curry door bed (CDB, cut back to the stair's south cheek), the north one at a sloping
# liriope bed (NB3) between the stair and the facade walk (court-25 right, court-26 middle).
DOOR_S = 5.45
SR0, SR1 = 4.6, 6.6
_SC_O = 1.2
SC = tuple(float(v) for v in np.round(FL0 + FLT * DOOR_S + FLN * _SC_O, 3))
_AX = math.degrees(math.atan2(FLN[1], FLN[0]))          # door axis direction (outward from the door) = 151.9 deg
SA0, SA1 = round(_AX - 39.0, 2), round(_AX + 39.0, 2)  # degrees, atan2(dz, dx); 3 sections of 26 deg
RAMP_S0, RAMP_S1, RAMP_O0, RAMP_O1 = -8.0, 3.0, 0.25, 1.65
LAND_S1 = 7.3                          # landing along the facade up to here (door s 3.8 .. 7.1)
CHEEK = None
NBPATH = None
# --- raised path across the SE planter (court-29 near stair / court-28 left stair)
# round 9 (court-29 zoom): the east flight rises SW, square to the wall, from the mouth centre on the wall line; the rails
# are seen side-on, their top runs continue level ~1 m on the landing; then the path bends W to the rose-side flight
_MA, _MB = np.array((105.1, 106.75)), np.array((106.3, 108.2))
RP_F = (_MA + _MB) / 2; _ch = (_MB - _MA) / np.linalg.norm(_MB - _MA); RP_AX = np.array([-_ch[1], _ch[0]])   # into the bed (SW)
RP_DRUM = tuple(RP_F + _ch * 1.45)                  # round granite drum on the near (Curry-side) cheek
RPATH = [(93.2, 101.0), tuple(np.round(RP_F + RP_AX * 3.7, 3)), tuple(np.round(RP_F, 3))]   # r4: east leg 3.7 m (10-riser flight)
RPATH_W = 2.0


def arc(c, r, a0, a1, n):
    return [(c[0] + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), c[1] + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def ramp_y(x, z):
    s = float(np.dot(np.array([x, z]) - FL0, FLT))
    # r6 (owner: the box round Curry is one level; the corridor is raised to the ring, -0.53): the railed ramp along the
    # wall descends SOUTH again from the corridor / forecourt level (built Y0) to the landing (YL) north of the door (court-26)
    t = min(1.0, max(0.0, (s - RAMP_S0) / (RAMP_S1 - RAMP_S0)))
    return Y0 - (Y0 - YL) * t


def stair_y(x, z):
    r = math.hypot(x - SC[0], z - SC[1])
    k = int(math.floor((r - SR0) / ((SR1 - SR0) / 6)))
    k = max(0, min(6, k))
    return YL + k * RISE_L if r < SR1 else Y0




def nbpath_y(x, z):
    ln = LineString(NBPATH); d = ln.project(Point(x, z))
    return Y0 - (Y0 - YL) * min(1, max(0, d / ln.length))


_WEDGE = Polygon([SC] + arc(SC, 14.0, SA0, SA1, 24))
_FACE_HALF = Polygon([tuple(FP(-12, 0)), tuple(FP(14, 0)), tuple(FP(14, 14)), tuple(FP(-12, 14))])
CDB = [tuple(map(float, q)) for q in list(Polygon(CDB).difference(_WEDGE).buffer(0).exterior.coords)[:-1]]   # r5: cut to the stair's south cheek
_CDB_NE = (103.6, 68.9)
_LAND_S = Polygon([tuple(FP(-12, -1)), tuple(FP(LAND_S1 - 0.15, -1)), tuple(FP(LAND_S1 - 0.15, 14)), tuple(FP(-12, 14))])
LANDING = Point(SC).buffer(SR0, 96).intersection(_FACE_HALF).intersection(_LAND_S.union(_WEDGE)).difference(Polygon(CDB)).buffer(0)
if not isinstance(LANDING, Polygon): LANDING = max(LANDING.geoms, key=lambda g: g.area)
L_SOUTH = [_CDB_NE, tuple(FP(LAND_S1 - 0.15, 0.0))]          # landing edge toward the Curry walk (S of the door): retaining face + cap
# NB3: liriope bank north of the stair, sloping from the plaza (outer arc) down to a low curb on the landing (inner arc)
NB3 = Point(SC).buffer(SR1 + 0.3, 96).difference(Point(SC).buffer(SR0, 96)).difference(_WEDGE).intersection(
    Polygon([tuple(FP(-12, RAMP_O1 + 0.15)), tuple(FP(DOOR_S, RAMP_O1 + 0.15)), tuple(FP(DOOR_S, 14)), tuple(FP(-12, 14))])).buffer(0)
NB3 = max(getattr(NB3, 'geoms', [NB3]), key=lambda g: g.area) if not isinstance(NB3, Polygon) else NB3
NB3 = [tuple(map(float, q)) for q in list(NB3.simplify(0.03).exterior.coords)[:-1]]
def nb3_y(x, z):
    return YL + (Y0 - YL) * min(1.0, max(0.0, (math.hypot(x - SC[0], z - SC[1]) - SR0) / (SR1 - SR0)))
L_NORTH = None
STAIRBAND = Polygon(arc(SC, SR1, SA0, SA1, 36) + arc(SC, SR0, SA1, SA0, 36))
RAMP = Polygon([tuple(FP(RAMP_S0, RAMP_O0)), tuple(FP(RAMP_S1, RAMP_O0)), tuple(FP(RAMP_S1, RAMP_O1)), tuple(FP(RAMP_S0, RAMP_O1))])
NBP = Polygon()
FOOT = Polygon()
SUNK = unary_union([LANDING, STAIRBAND, RAMP, NBP, FOOT, Polygon(NB3)]).buffer(0.02).buffer(-0.02)

# --- Snell Library edge (snell-library.js owner, _site/snell-undercroft-plan.json frame): the court stops at their NW
# entry stair foot and their low-wing ADA ramp; the paving tapers from Y0 to 0.0 (their stair foot) within 1 m.
SN_O, SN_U, SN_V = (110.7, 112.0), (-0.8681, 0.4963), (0.4963, 0.8681)
SNW = lambda u, v: (SN_O[0] + u * SN_U[0] + v * SN_V[0], SN_O[1] + u * SN_U[1] + v * SN_V[1])
SN_STAIR = Polygon([SNW(32.7, 0.0), (81.18, 126.25), (68.07, 133.74), (66.94, 134.39), (68.08, 136.37), SNW(49.1, 2.0), SNW(32.7, 2.0)]).buffer(0)
SN_RAMP = Polygon([SNW(18.4, -1.95), SNW(31.2, -1.95), SNW(31.2, 2.0), SNW(18.4, 2.0)])
SNELL_CUT = unary_union([SN_STAIR, SN_RAMP]).buffer(0)
SN_TAPER = 1.0

# --- lowered Curry walk ("pocket") east of the 4-step stair; flat at YC in F2, ramps back to Y0 within PK_RAMP
ST2_X1 = 95.65                               # bottom riser (court-28 locator); x >= ST2_X1 is the walk at YC
ST2_X0 = ST2_X1 - (ST2_N - 1) * RUN2          # r4: 10 risers, the top moves west to x 92.5 (rose band at x ~92.0)
ST2_Z0, ST2_Z1 = 94.6, 97.4                   # 2.8 m wide between low brick cheek blocks (court-28: narrow stair, rails both sides)
# flat bottom starts at the stair foot / south of the island: the walk beside the island slopes down to it (court-28:
# island curb low at the camera, walk falling toward the stair foot)
F2 = Polygon([(ST2_X1, 93.8), (98.5, 93.0), (101.5, 89.6), (108.8, 103.2), (112.1, 102.6), (112.1, 112.35), (111.2, 112.8), (107.5, 110.4), (104.5, 110.2), (ST2_X1, 100.8)])
PK_RAMP = 7.0
# repair r4: the low zone, generated at final heights. A = east of the island-walk divider / island / stair (neck lane,
# walk along the island's east curb, lowered Curry walk round the West Addition and the SW tip, out to x 112.1)
SLZ_A = Polygon([(95.5, BAND_Z1), (112.5, BAND_Z1), (112.5, 113.2), (ST2_X1, 101.0), (ST2_X1, 94.5), (94.6, 94.45), (94.6, 82.05), (95.0, 77.0)])
# walk along Snell's north face (snell-33): flat at Y0 from Snell's NW stair / round planter to Snell-frame u 16.4 (2 m
# level in front of the low-wing ADA ramp, u 18.4), then ONE straight ramp east down to the lowered Curry walk at u 0
# (1.51 m over 16.4 m, 9.2 %), retained by the SE planter wall on the north and a base course on Snell's face
CORR_U0, CORR_U1 = 0.0, 16.4
# walk west of the island (court-27): ONE straight-run ramp from the neck lane (YC at z 72.2) up to the rose plaza
RN_PATH = [(94.1, BAND_Z1), (94.1, 74.8), (93.7, 79.0), (91.6, 83.6), (88.6, 89.2)]
DV = [(95.5, BAND_Z1), (95.0, 77.0), (94.6, 82.05)]          # retaining edge + rail between that ramp and the neck lane
_rnl = LineString(RN_PATH)
RN_RAMP = 99.0    # r7: the whole island walk is ONE long ramp (owner: no short ramps), capped to the path length below  # r5: 8.0 court-26/28 show the island walk level with the ring; it climbs to the rose plaza only over its last 8 m (7.5 %)
RN_RAMP = min(RN_RAMP, _rnl.length)
def rn_y(x, z):
    return YC + (Y0 - YC) * min(1.0, max(0.0, (_rnl.project(Point(x, z)) - (_rnl.length - RN_RAMP)) / RN_RAMP))
def gnat(z):
    """r4 native court height of the Curry-side floor: r12 Y0 north of BAND_Z0 (lowered by DELTA -1.51), YC from BAND_Z1"""
    return Y0 + (YC - Y0) * min(1.0, max(0.0, (z - BAND_Z0) / (BAND_Z1 - BAND_Z0)))

# ------------------------------------------------------------------ mesh accumulation
MATS = {}   # name -> {v:[], f:[], uv:[], col:[]}
def M(name):
    return MATS.setdefault(name, {'v': [], 'f': [], 'uv': [], 'col': []})
def B(x, y, z):   # game -> blender
    return [round(x, 4), round(-z, 4), round(y, 4)]


def add_tris(mat, pts3, tris, uvs, col=(1, 1, 1)):
    m = M(mat); o = len(m['v'])
    for p in pts3: m['v'].append(B(*p))
    m['uv'] += [[round(u, 4), round(v, 4)] for u, v in uvs]
    m['col'] += [list(col)] * len(pts3)
    for t in tris: m['f'].append([o + t[0], o + t[1], o + t[2]])


def add_quad(mat, a, b, c, d, uva, uvb, uvc, uvd, col=(1, 1, 1)):
    add_tris(mat, [a, b, c, d], [(0, 1, 2), (0, 2, 3)], [uva, uvb, uvc, uvd], col)


def flat_poly(mat, poly, yfn, uvfn=None, col=(1, 1, 1), up=True):
    """triangulate a (multi)polygon (constrained Delaunay), heights from yfn(x,z) (planar pieces only)"""
    geoms = [poly] if isinstance(poly, Polygon) else list(getattr(poly, 'geoms', []))
    for g in geoms:
        if g.is_empty or g.area < 1e-4: continue
        tris = shapely.constrained_delaunay_triangles(g)
        for t in tris.geoms:
            if t.area < 1e-6 or not g.buffer(1e-6).contains(t.centroid): continue
            c = list(t.exterior.coords)[:3]
            ccw = ((c[1][0] - c[0][0]) * (c[2][1] - c[0][1]) - (c[1][1] - c[0][1]) * (c[2][0] - c[0][0])) > 0
            # blender Y = -z: a CCW triangle in (x, z) is CW seen from above in blender -> flip so normals face up
            if ccw == up: c = [c[0], c[2], c[1]]
            uvs = [uvfn(x, z) if uvfn else (x / 4, -z / 4) for x, z in c]
            add_tris(mat, [(x, yfn(x, z), z) for x, z in c], [(0, 1, 2)], uvs, col)


def wall_run(mat, a, b, y0, y1, side=1, col=(1, 1, 1), u0=0.0, us=1.0, vs=1.0):
    """vertical quad from a to b (game xz), facing to the left of a->b when side=1"""
    L = math.dist(a, b)
    if L < 1e-4: return u0
    A0, B0, B1, A1 = (a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])
    uv = [(u0 * us, y0 * vs), ((u0 + L) * us, y0 * vs), ((u0 + L) * us, y1 * vs), (u0 * us, y1 * vs)]
    if side > 0: add_quad(mat, A0, B0, B1, A1, *uv, col=col)
    else: add_quad(mat, B0, A0, A1, B1, uv[1], uv[0], uv[3], uv[2], col=col)
    return u0 + L


def ring_wall(mat, ring, y0, y1, outward=True, us=0.5, vs=1.0, col=(1, 1, 1), closed=True):
    """walls along a polyline ring; outward=True faces away from the polygon interior"""
    P = Polygon(ring); ccw = P.exterior.is_ccw
    pts = list(ring) + ([ring[0]] if closed else [])
    u = 0.0
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        # in (x, z) with z south, "left of a->b" for a CCW (x,z) ring is the interior
        side = (-1 if ccw else 1) if outward else (1 if ccw else -1)
        u = wall_run(mat, a, b, y0, y1, side, col, u, us, vs)


def offset_ring(ring, d):
    """inset (d<0) / outset ring keeping vertex count close (via shapely buffer, mitre)"""
    g = Polygon(ring).buffer(d, join_style='mitre', mitre_limit=3)
    if isinstance(g, MultiPolygon): g = max(g.geoms, key=lambda q: q.area)
    return list(g.exterior.coords)[:-1]


def wall_run2(mat, a, b, y0fn, y1fn, side, us, vs, step=1.0):
    """vertical wall a->b whose bottom / top follow y0fn / y1fn(x, z) (split into <= step m pieces)"""
    L = math.dist(a, b); n = max(1, int(math.ceil(L / step)))
    for i in range(n):
        p = (a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); q = (a[0] + (b[0] - a[0]) * (i + 1) / n, a[1] + (b[1] - a[1]) * (i + 1) / n)
        u0, u1 = L * i / n, L * (i + 1) / n
        A0, B0, B1, A1 = (p[0], y0fn(*p), p[1]), (q[0], y0fn(*q), q[1]), (q[0], y1fn(*q), q[1]), (p[0], y1fn(*p), p[1])
        uv = [(u0 * us, A0[1] * vs), (u1 * us, B0[1] * vs), (u1 * us, B1[1] * vs), (u0 * us, A1[1] * vs)]
        if side > 0: add_quad(mat, A0, B0, B1, A1, *uv)
        else: add_quad(mat, B0, A0, A1, B1, uv[1], uv[0], uv[3], uv[2])


def ring_wall2(mat, ring, y0fn, y1fn, outward, us, vs):
    ccw = Polygon(ring).exterior.is_ccw; pts = list(ring) + [ring[0]]
    for i in range(len(pts) - 1):
        wall_run2(mat, pts[i], pts[i + 1], y0fn, y1fn, (-1 if ccw else 1) if outward else (1 if ccw else -1), us, vs)


def planter_slope(ring, wall_t, soilfn, base):
    """raised brick planter whose soil / granite cap follow soilfn(x, z) (cap 0.1 above the soil)"""
    cap_w = wall_t + 0.06; capfn = lambda x, z: soilfn(x, z) + 0.1; wtop = lambda x, z: soilfn(x, z) + 0.01
    ring_wall2('brickwall', ring, lambda x, z: base, wtop, True, 0.5, 1.0)
    capo = offset_ring(ring, 0.03); capi = offset_ring(ring, -cap_w)
    ring_wall2('granite', capo, wtop, capfn, True, 0.66, 0.66)
    flat_poly_grid('granite', Polygon(capo).difference(Polygon(capi)), capfn, 0.7, lambda x, z: (x / 1.5, -z / 1.5))
    ring_wall2('granite', capi, soilfn, capfn, False, 0.66, 0.66)
    soil = Polygon(capi)
    flat_poly_grid('mulch', soil, soilfn, 1.0, lambda x, z: (x / 1.5, -z / 1.5))
    return soil


def planter(ring, wall_t, cap_y, soil_y, brick=True, cap_w=None, open_edges=None, base=0.0):
    """raised planter: brick (or granite) wall inside the ring, granite cap, soil top. Returns the soil polygon."""
    cap_w = cap_w or wall_t + 0.06
    inner = offset_ring(ring, -wall_t)
    wall_top = cap_y - 0.08
    ring_wall('brickwall' if brick else 'granite', ring, base, wall_top, True, 0.5 if brick else 0.66, 1.0 if brick else 0.66)
    # granite cap: outer lip face, top, inner face
    capo = offset_ring(ring, 0.03); capi = offset_ring(ring, -cap_w)
    ring_wall('granite', capo, wall_top, cap_y, True, 0.66, 0.66)
    flat_poly('granite', Polygon(capo).difference(Polygon(capi)), lambda x, z: cap_y, lambda x, z: (x / 1.5, -z / 1.5))
    ring_wall('granite', capi, soil_y, cap_y, False, 0.66, 0.66)
    soil = Polygon(capi)
    flat_poly('mulch', soil, lambda x, z: soil_y, lambda x, z: (x / 1.5, -z / 1.5))
    return soil


def bump(x, z):   # lumpy bark mulch (a few cm)
    return 0.025 * (math.sin(x * 4.1 + z * 1.3) * math.sin(z * 3.7 - x * 0.9) + 0.6 * math.sin(x * 9.3 + 2.0) * math.sin(z * 8.1 + 1.0))
def curb(ring, h, w=0.2, soil_dy=0.04, yfn=None, mat='granite', lumpy=False, base=None):
    """low granite curb inside the ring (top follows yfn(x,z)+h); bed soil just under the curb top"""
    yfn = yfn or (lambda x, z: Y0)
    inner = offset_ring(ring, -w)
    P = Polygon(ring).difference(Polygon(inner))
    flat_poly(mat, P, lambda x, z: yfn(x, z) + h, lambda x, z: (x / 1.5, -z / 1.5))
    pts = list(ring) + [ring[0]]; ccw = Polygon(ring).exterior.is_ccw
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        ya, yb = yfn(*a), yfn(*b)
        side = -1 if ccw else 1
        yb0 = min(ya, yb) - 0.3 if base is None else base      # r4: base = retaining face down to the lower walk
        A0, B0, B1, A1 = (a[0], yb0, a[1]), (b[0], yb0, b[1]), (b[0], yb + h, b[1]), (a[0], ya + h, a[1])
        L = math.dist(a, b)
        if side > 0: add_quad(mat, A0, B0, B1, A1, (0, 0), (L / 1.5, 0), (L / 1.5, 0.3), (0, 0.3))
        else: add_quad(mat, B0, A0, A1, B1, (L / 1.5, 0), (0, 0), (0, 0.3), (L / 1.5, 0.3))
    soil = Polygon(inner)
    if lumpy: flat_poly_grid('mulch', soil, lambda x, z: yfn(x, z) + h - soil_dy - 0.02 + bump(x, z), 0.3, lambda x, z: (x / 1.5, -z / 1.5))
    else: flat_poly('mulch', soil, lambda x, z: yfn(x, z) + h - soil_dy, lambda x, z: (x / 1.5, -z / 1.5))
    return soil


# ------------------------------------------------------------------ props
def icosphere(sub=1):
    t = (1 + 5 ** 0.5) / 2
    V = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]
    V = [np.array(v) / np.linalg.norm(v) for v in V]
    F = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    for _ in range(sub):
        cache = {}; NF = []
        def mid(a, b):
            k = (min(a, b), max(a, b))
            if k not in cache:
                m = (V[a] + V[b]) / 2; V.append(m / np.linalg.norm(m)); cache[k] = len(V) - 1
            return cache[k]
        for a, b, c in F:
            ab, bc, ca = mid(a, b), mid(b, c), mid(c, a)
            NF += [(a, ab, ca), (b, bc, ab), (c, ca, bc), (ab, bc, ca)]
        F = NF
    return V, F
ICO0, ICO1, ICO2 = icosphere(0), icosphere(1), icosphere(2)


def blob(mat, cx, y, cz, rx, ry, rz, jitter=0.18, sub=1, uvq=(0, 0, 1, 1), col=(1, 1, 1), flat_bottom=True, seed=0):
    V, F = ICO1 if sub else ICO0
    r = random.Random(seed)
    pts, uvs = [], []
    for v in V:
        k = 1 + r.uniform(-jitter, jitter)
        vy = v[1] if not flat_bottom else max(v[1], -0.35)
        pts.append((cx + v[0] * rx * k, y + (vy + (0.35 if flat_bottom else 0)) * ry * k, cz + v[2] * rz * k))
        u = 0.5 + math.atan2(v[2], v[0]) / (2 * math.pi); w = 0.5 + v[1] * 0.5
        uvs.append((uvq[0] + (uvq[2] - uvq[0]) * (0.05 + 0.9 * u), uvq[1] + (uvq[3] - uvq[1]) * (0.05 + 0.9 * w)))
    tris = [(a, b, c) for a, b, c in F]   # outward-facing (verified on the single-sided granite boulders)
    add_tris(mat, pts, tris, uvs, col)


def prism(mat, cx, cz, r, y0, y1, n=8, col=(1, 1, 1), top=True, uvs_scale=1.0, rot=0.0):
    ring = [(cx + r * math.cos(rot + 2 * math.pi * i / n), cz + r * math.sin(rot + 2 * math.pi * i / n)) for i in range(n)]
    for i in range(n):
        a, b = ring[i], ring[(i + 1) % n]
        # ring is CCW in (x,z) -> outward is to the right of a->b -> side=-1
        wall_run(mat, a, b, y0, y1, -1, col, i * 2 * math.pi * r / n, uvs_scale, uvs_scale)
    if top:
        flat_poly(mat, Polygon(ring), lambda x, z: y1, lambda x, z: (x * uvs_scale, -z * uvs_scale), col)


def box(mat, cx, cz, w, d, y0, y1, ang=0.0, col=(1, 1, 1)):
    ca, sa = math.cos(ang), math.sin(ang)
    P = lambda u, v: (cx + u * ca - v * sa, cz + u * sa + v * ca)
    ring = [P(-w / 2, -d / 2), P(w / 2, -d / 2), P(w / 2, d / 2), P(-w / 2, d / 2)]
    for i in range(4):
        wall_run(mat, ring[i], ring[(i + 1) % 4], y0, y1, -1, col, 0, 1, 1)
    flat_poly(mat, Polygon(ring), lambda x, z: y1, lambda x, z: (x, -z), col)


def tube(mat, pts3, r=0.024, n=6, col=(1, 1, 1)):
    """pipe along a 3D polyline (game coords)"""
    P = [np.array(p, float) for p in pts3]
    for i in range(len(P) - 1):
        a, b = P[i], P[i + 1]; d = b - a; L = np.linalg.norm(d)
        if L < 1e-5: continue
        d /= L
        up = np.array([0, 1, 0.0]) if abs(d[1]) < 0.9 else np.array([1, 0, 0.0])
        e1 = np.cross(d, up); e1 /= np.linalg.norm(e1); e2 = np.cross(d, e1)
        ring = lambda c: [c + r * (math.cos(2 * math.pi * k / n) * e1 + math.sin(2 * math.pi * k / n) * e2) for k in range(n)]
        ra, rb = ring(a), ring(b)
        for k in range(n):
            k2 = (k + 1) % n
            add_quad(mat, tuple(ra[k]), tuple(ra[k2]), tuple(rb[k2]), tuple(rb[k]), (0, 0), (0.1, 0), (0.1, 0.1), (0, 0.1), col)
            # winding: make sure normals point outward (checked: e1 x e2 = -d ... flip once globally below)


STEEL, BLACK, BIGB, BIGT = (0.80, 0.81, 0.82), (0.07, 0.07, 0.075), (0.22, 0.24, 0.25), (0.62, 0.64, 0.66)


def rail(path2, yfn, h=0.9, loops=True, posts=None, double=False):
    """stainless pipe handrail along a 2D path; heights follow yfn(x,z)+h; looped (returning) ends"""
    ln = LineString(path2)
    n = max(2, int(ln.length / 0.4) + 1)
    top = [(p.x, yfn(p.x, p.y) + h, p.y) for p in (ln.interpolate(i / (n - 1), normalized=True) for i in range(n))]
    pts = list(top)
    if double:   # round 8 (court-29): closed loop rail, top rail + lower rail joined by semicircular ends
        D = 0.36; R = D / 2; low = [(x, y - D, z) for x, y, z in top]; pts = list(top)
        for end, seq in ((-1, low[::-1]), (0, top[:1])):
            a_ = np.array(top[end]); b_ = np.array(top[-2] if end == -1 else top[1]); d = a_ - b_; d[1] = 0; d /= (np.linalg.norm(d) or 1)
            c = a_ - np.array([0, R, 0])
            arcp = [tuple(c + d * R * math.sin(t) + np.array([0, R * math.cos(t), 0])) for t in np.linspace(0, math.pi, 9)[1:-1]]
            if end == 0: arcp = arcp[::-1]                     # start end: from the lower rail back up to the top
            pts += arcp + list(seq)
        loops = False
    if loops:
        for end, sgn in ((0, 1), (-1, -1)):
            a = np.array(top[end]); b = np.array(top[end + sgn if end == 0 else end - 1])
            d = a - b; d[1] = 0; d /= (np.linalg.norm(d) or 1)
            loop = [tuple(a + d * 0.13 * math.sin(t) + np.array([0, -0.13 * (1 - math.cos(t)), 0])) for t in np.linspace(0, math.pi, 7)[1:]]
            loop.append(tuple(np.array(loop[-1]) - d * 0.12))
            pts = (loop[::-1] + pts) if end == 0 else (pts + loop)
    tube('metal', pts, col=STEEL)
    for p in (posts or [0.0, 1.0]):
        q = ln.interpolate(p, normalized=True); y = yfn(q.x, q.y)
        tube('metal', [(q.x, y - 0.02, q.y), (q.x, y + h, q.y)], r=0.022, col=STEEL)


def acorn_lamp(x, z, y=Y0, banners=None):
    prism('metal', x, z, 0.16, y, y + 0.45, 8, BLACK)                 # fluted base
    prism('metal', x, z, 0.065, y + 0.45, y + 3.55, 8, BLACK, top=False)
    prism('metal', x, z, 0.12, y + 3.55, y + 3.7, 8, BLACK)           # collar
    blob('lampGlow', x, y + 3.7, z, 0.22, 0.42, 0.22, jitter=0, sub=1, flat_bottom=False)   # acorn globe (lit at night)
    prism('metal', x, z, 0.1, y + 4.12, y + 4.25, 8, BLACK)           # crown
    blob('metal', x, y + 4.22, z, 0.06, 0.12, 0.06, jitter=0, sub=0, col=BLACK, flat_bottom=False)
    for k, (ang, colr) in enumerate(banners or []):
        dx, dz = math.cos(ang), math.sin(ang)
        tube('metal', [(x, y + 3.05, z), (x + dx * 0.75, y + 3.05, z + dz * 0.75)], r=0.018, col=BLACK)
        tube('metal', [(x, y + 1.85, z), (x + dx * 0.75, y + 1.85, z + dz * 0.75)], r=0.018, col=BLACK)
        a, b = (x + dx * 0.08, z + dz * 0.08), (x + dx * 0.72, z + dz * 0.72)
        add_quad('banner', (a[0], y + 1.88, a[1]), (b[0], y + 1.88, b[1]), (b[0], y + 3.0, b[1]), (a[0], y + 3.0, a[1]), (0, 0), (1, 0), (1, 1), (0, 1), colr)
        add_quad('banner', (b[0], y + 1.88, b[1]), (a[0], y + 1.88, a[1]), (a[0], y + 3.0, a[1]), (b[0], y + 3.0, b[1]), (0, 0), (1, 0), (1, 1), (0, 1), colr)


def bollard(x, z, y=Y0):
    prism('metal', x, z, 0.1, y, y + 0.62, 10, BLACK, top=False)
    prism('lampGlow', x, z, 0.085, y + 0.62, y + 0.76, 10, top=False)     # louvred light band
    prism('metal', x, z, 0.105, y + 0.76, y + 0.86, 10, BLACK)


def bigbelly(x, z, ang, y=Y0):
    box('metal', x, z, 0.64, 0.68, y, y + 1.22, ang, BIGB)
    box('metal', x, z, 0.66, 0.7, y + 1.22, y + 1.27, ang, BIGT)     # solar lid frame


# ------------------------------------------------------------------ build
PL = {'levels': {'Y0': Y0, 'YL': YL, 'YP': YP}, 'colliders': [], 'circles': [], 'walk': [], 'keepOut': [], 'labels': []}
coll = lambda pts, y0, y1: PL['colliders'].append({'p': [list(map(lambda v: round(v, 3), q)) for q in pts], 'y0': round(y0, 3), 'y1': round(y1, 3)})

area = Polygon(AREA).buffer(0).difference(SNELL_CUT)
if not isinstance(area, Polygon): area = max(area.geoms, key=lambda g: g.area)
rose = Point(ROSE_C).buffer(ROSE_R, 96)
roseband = Point(ROSE_C).buffer(ROSE_R + 0.35, 96).difference(rose)
beds = {k: Polygon(v).buffer(0) for k, v in dict(N_BED=N_BED, HB=HB, ISLAND=ISLAND, SE_BED=SE_BED, KIDNEY=KIDNEY, NB1=NB1, NB2=NB2, CDB=CDB, NB3=NB3).items()}
cheek_poly = Polygon()
bedU = unary_union(list(beds.values()))
_rp_d0 = (np.array(RPATH[1]) - np.array(RPATH[0])) / np.linalg.norm(np.array(RPATH[1]) - np.array(RPATH[0]))   # r5 round 5: + 1.5 m approach at the west end (W6)
rpath = LineString([tuple(np.array(RPATH[0]) - _rp_d0 * 1.5)] + list(RPATH)).buffer(RPATH_W / 2, cap_style='flat', join_style='mitre').intersection(beds['SE_BED'].buffer(0.6))

# 1) paving at Y0: area minus beds, rose, sunken zone, cheek wall
# lowered Curry walk + 4-step stair (court-29)
_bedsB = unary_union([beds[k] for k in ('ISLAND', 'SE_BED')])
STAIR2 = Polygon([(ST2_X0, ST2_Z0), (ST2_X1, ST2_Z0), (ST2_X1, ST2_Z1), (ST2_X0, ST2_Z1)]).intersection(area).difference(_bedsB).difference(rpath)
CHEEKS2 = Polygon([(ST2_X0, 92.0), (ST2_X1, 92.0), (ST2_X1, 100.6), (ST2_X0, 100.6)]).intersection(area).difference(_bedsB).difference(rpath).difference(STAIR2.buffer(0.001))
STAIR2 = max(STAIR2.geoms, key=lambda g: g.area) if not isinstance(STAIR2, Polygon) else STAIR2
CORRP = Polygon([SNW(CORR_U0 - 1.5, -7.0), SNW(CORR_U1, -7.0), SNW(CORR_U1, 2.5), SNW(CORR_U0 - 1.5, 2.5)])
_rn_poly = Polygon([(92.4, BAND_Z1), (95.5, BAND_Z1), (95.0, 77.0), (94.6, 82.05), (93.6, 82.7), (89.2, 88.8), (89.05, 90.2), (84.5, 90.2), (86.31, 87.12), (91.96, 79.47), (92.75, 78.2), (93.2, 77.0), (93.3, 75.7), (93.1, 74.3)])
RNP = _rn_poly.intersection(area).difference(bedU).difference(rose.buffer(0.35)).buffer(0)
NORTHZ = Polygon([(70, 40), (120, 40), (120, BAND_Z1), (70, BAND_Z1)])
# r5: Lane A corridor link north of NB1 (Hayden E face .. Blackman tip .. the landing walk) stays at the corridor level
# (built YL -> final -1.45); a granite retaining edge + rail from Hayden's face to NB1's west tip, NB1's north face is a cheek
NTIP = Polygon([(80, 40), (104, 40), tuple(FP(RAMP_S0 + 1.0, RAMP_O1 + 0.3)), tuple(FP(RAMP_S0 + 0.6, RAMP_O1 + 1.2)), (96.45, 54.95), (91.45, 57.6),
                (90.8, 58.5), (80, 58.5)]).difference(Polygon(AREA).buffer(0).difference(Polygon([(80, 40), (104, 40), (104, 59), (80, 59)]))).buffer(0)
# (not clipped to the court area on its west side: the link runs on to Hayden's face / Lane A's corridor)
NTIP_EDGE = [(82.45, 58.5), (90.8, 58.5)]
LOWZ = unary_union([NORTHZ.intersection(area), SLZ_A, CORRP, RNP])
POCKET = LOWZ.intersection(area).difference(bedU).difference(rpath).difference(STAIR2).difference(CHEEKS2).difference(SUNK).buffer(0)
POCKET = unary_union([g for g in getattr(POCKET, 'geoms', [POCKET]) if g.area > 0.5])


def corr_u(x, z):
    return (x - SN_O[0]) * SN_U[0] + (z - SN_O[1]) * SN_U[1]


def corr_y(x, z):
    return YC + (Y0 - YC) * min(1.0, max(0.0, (corr_u(x, z) - CORR_U0) / (CORR_U1 - CORR_U0)))


_CORRPp, _RNPb = CORRP.buffer(0.02), RNP.buffer(0.02)
def pocket_y(x, z):
    """r4 native height of the low zone (final south of BAND_Z1): stair, Snell-walk ramp, island-walk ramp, band, floor"""
    if NTIP.buffer(0.02).contains(Point(x, z)): return Y0     # r6: corridor link at the corridor level (built Y0 -> -0.53)
    if ST2_X0 - 1e-6 <= x < ST2_X1 and STAIR2.buffer(1e-3).contains(Point(x, z)):
        return Y0 - RISE2 * (math.floor((x - ST2_X0) / RUN2) + 1)
    P = Point(x, z)
    if _CORRPp.contains(P): return corr_y(x, z)
    if _RNPb.contains(P): return rn_y(x, z)
    return gnat(z)


def snell_y(x, z):
    # r5 round 4 (Snell r14): Snell's stair foot / ramp end are at the plaza level now -> no taper to 0.0 (it left a
    # 0.24 step at the stair's west end)
    return Y0


def ground_y(x, z):
    P = Point(x, z)
    if POCKET.buffer(0.05).contains(P) or STAIR2.contains(P): return pocket_y(x, z)
    return snell_y(x, z)


def flat_poly_grid(mat, poly, yfn, cell=1.0, uvfn=None):
    # sloped / non-planar heights: split into grid cells so each triangle is small
    if poly.is_empty: return
    x0, z0, x1, z1 = poly.bounds
    for i in range(int(math.floor(x0 / cell)), int(math.ceil(x1 / cell))):
        for j in range(int(math.floor(z0 / cell)), int(math.ceil(z1 / cell))):
            c = poly.intersection(Polygon([(i * cell, j * cell), ((i + 1) * cell, j * cell), ((i + 1) * cell, (j + 1) * cell), (i * cell, (j + 1) * cell)]))
            if c.is_empty or c.area < 1e-5: continue
            c = c if isinstance(c, (Polygon, MultiPolygon)) else unary_union([g for g in getattr(c, 'geoms', []) if isinstance(g, Polygon)])
            flat_poly(mat, c, yfn, uvfn)


pave = area.difference(bedU).difference(rose.buffer(0.35)).difference(SUNK).difference(cheek_poly).difference(rpath).difference(POCKET).difference(STAIR2).difference(CHEEKS2)
TAPER = SNELL_CUT.buffer(SN_TAPER + 0.05)
flat_poly('pave', pave.difference(TAPER), lambda x, z: Y0)
flat_poly_grid('pave', pave.intersection(TAPER), snell_y, 0.5)
flat_poly_grid('pave', POCKET, pocket_y, 1.0)
# 4-step stair: granite treads + risers facing the lowered walk (east)
for k in range(ST2_N):
    xa, xb = ST2_X0 + k * RUN2, (ST2_X0 + (k + 1) * RUN2 if k < ST2_N - 1 else ST2_X1)
    yk = Y0 - RISE2 * (k + 1)
    if k < ST2_N - 1:
        tr = STAIR2.intersection(Polygon([(xa, 90), (xb, 90), (xb, 103), (xa, 103)]))
        flat_poly('granite', tr, lambda x, z, yk=yk: yk, lambda x, z: (x / 1.5, -z / 1.5))
    seg = STAIR2.buffer(1e-3).intersection(LineString([(xa, 90), (xa, 103)]))
    if not seg.is_empty:
        zs = [c[1] for g in getattr(seg, 'geoms', [seg]) for c in g.coords]
        wall_run('granite', (xa, min(zs)), (xa, max(zs)), yk, yk + RISE2, 1, (1, 1, 1), 0, 0.66, 0.66)   # faces +x (east)
        wall_run('granite', (xa, max(zs)), (xa, min(zs)), yk, yk + RISE2, 1, (1, 1, 1), 0, 0.66, 0.66)
# cheek blocks either side of the stair: brick, granite cap at the rose level (retain the rose side above the low walk)
for g in getattr(CHEEKS2, 'geoms', [CHEEKS2]):
    if g.area < 0.05: continue
    ring_wall('brickwall', list(g.exterior.coords)[:-1], YC - 0.02, Y0 + 0.02, True, 0.5, 1.0)
    flat_poly('granite', g, lambda x, z: Y0 + 0.1, lambda x, z: (x / 1.5, -z / 1.5))
    ring_wall('granite', list(g.exterior.coords)[:-1], Y0 + 0.02, Y0 + 0.1, True, 0.66, 0.66)
    for a_, b_ in zip(list(g.exterior.coords)[:-1], list(g.exterior.coords)[1:]):
        coll([a_, b_], YC, Y0 + 0.1)
# Curry facade plinth along the lowered walk (Curry's walls stop at y=0)
# repair r4: gone - court-29 shows Curry's glass / piers standing on the walk; Curry's own base is lowered to the walk
# (research/buildings/curry-student-center/curry_base_r4.py) instead of a granite skirt in front of it
# round 11: east end of the lowered walk (x 112.1, issue 12): granite face up to grade, facing west, and its collider
# terrain r3: no face / collider at x 112.1 any more (the sculpture court is lowered to the same floor, owner shot 123)
# round 11: flat granite strip (0.5 m, plus the 0.32 m cap = the photo's 0.7 m pale band) along the N_BED east face (court-27 right side)
# r4: it follows the island-walk ramp
_nbs = LineString(NB_STRIP).offset_curve(-0.25).buffer(0.25, cap_style='flat', join_style='mitre')   # 0.5 m, east of the 0.32 cap
_nbs = _nbs.intersection(area).difference(bedU).buffer(0)
flat_poly_grid('granite', _nbs, lambda x, z: rn_y(x, z) + 0.012, 0.5, lambda x, z: (x / 1.5, -z / 1.5))
# rose: concentric pavers + flush granite band
flat_poly('rose', rose, lambda x, z: Y0 + 0.004, lambda x, z: ((x - ROSE_C[0]) / (2 * ROSE_R) + 0.5, -(z - ROSE_C[1]) / (2 * ROSE_R) + 0.5))
flat_poly('granite', roseband, lambda x, z: Y0 + 0.004, lambda x, z: (x / 1.5, -z / 1.5))

# 2) sunken zone: landing, curved stair, ramp, walk down, cheek wall, retaining faces
# r5 round 4: the door-axis stair / landing reach into the forecourt band (z 69..72.2) where court_delta3 shifts by
# YC - gnat(z) instead of YC - Y0: everything of the sunken zone is built + GB(x, z) so its FINAL heights stay level
def GB(x, z):
    return gnat(z) - Y0
def wrg(a, b, y0, y1, side):
    wall_run2('granite', a, b, lambda x, z: y0 + GB(x, z), lambda x, z: y1 + GB(x, z), side, 0.66, 0.66, 0.5)
flat_poly_grid('pave', LANDING.union(FOOT).difference(STAIRBAND).buffer(0), lambda x, z: YL + GB(x, z), 0.5, lambda x, z: (x / 4, -z / 4))
for k in range(6):   # treads k=0..5: tread k at YL + (k)*rise? -> tread between r_k and r_k+1 has height YL + k*RISE (k=0 is landing)
    r0, r1 = SR0 + k * (SR1 - SR0) / 6, SR0 + (k + 1) * (SR1 - SR0) / 6
    band = Polygon(arc(SC, r1, SA0, SA1, 40) + arc(SC, r0, SA1, SA0, 40))
    y = YL + (k + 1) * RISE_L if k < 5 else Y0     # top surface of each step block
    yk = YL + (k + 1) * RISE_L
    flat_poly('granite', band, lambda x, z, yk=yk: yk + GB(x, z), lambda x, z: (x / 1.5, -z / 1.5))
    # riser at r0 facing the landing (inward, toward the arc centre)
    pts = arc(SC, r0, SA0, SA1, 40)
    for i in range(len(pts) - 1):
        wrg(pts[i], pts[i + 1], yk - RISE_L, yk, 1)   # normal faces the arc centre
    # side faces at both stair ends (down to landing level, hidden by cheeks where walls stand)
    for a_deg, side in ((SA0, -1), (SA1, 1)):
        p0 = (SC[0] + r0 * math.cos(math.radians(a_deg)), SC[1] + r0 * math.sin(math.radians(a_deg)))
        p1 = (SC[0] + r1 * math.cos(math.radians(a_deg)), SC[1] + r1 * math.sin(math.radians(a_deg)))
        wrg(p0, p1, YL - 0.3, Y0 + 0.15, side)   # r3: cheek faces up to the plaza
        wrg(p1, p0, YL - 0.3, Y0 + 0.15, side)
# the top tread k=5 is Y0 - flush with the walk. Granite curb nosing ring along the stair top (court-26 curve)
top_curb = Polygon(arc(SC, SR1 + 0.3, SA0, SA1, 40) + arc(SC, SR1, SA1, SA0, 40))
flat_poly('granite', top_curb, lambda x, z: Y0 + 0.01 + GB(x, z), lambda x, z: (x / 1.5, -z / 1.5))
# ramp (planar) descending S to the landing; the plaza stays at Y0 on its open (west) side: retaining face from the ramp
# up to a granite cap, rail on the cap; inner upstand along the wall follows the ramp
flat_poly('pave', RAMP, ramp_y)
# repair r4: the ground west of the ramp is the forecourt (Y0) north of the landing and the landing (YL) beside it: one
# granite wall along the ramp's west edge from the lower side up to 0.12 above the higher side, cap on top
_LANDp = LANDING.buffer(0.05)
_NB3p = Polygon(NB3).buffer(0.3)
def ramp_west_y(s):
    q = FP(s, RAMP_O1 + 0.4)
    return YL if _LANDp.contains(Point(*q)) else nb3_y(*q) + 0.15 if _NB3p.contains(Point(*q)) else Y0
for i in range(32):
    sa, sb = RAMP_S0 + (RAMP_S1 - RAMP_S0) * i / 32, RAMP_S0 + (RAMP_S1 - RAMP_S0) * (i + 1) / 32
    a, b = FP(sa, RAMP_O1), FP(sb, RAMP_O1); gw = ramp_west_y((sa + sb) / 2)
    yb_ = min(ramp_y(*a), ramp_y(*b), gw) - 0.02; yt_ = max(ramp_y(*a), ramp_y(*b), gw) + 0.12
    for a_, b_ in ((a, b), (FP(sa, RAMP_O1 + 0.15), FP(sb, RAMP_O1 + 0.15))):
        wall_run('granite', tuple(a_), tuple(b_), yb_, yt_, 1, (1, 1, 1), 0, 0.66, 0.66)
        wall_run('granite', tuple(b_), tuple(a_), yb_, yt_, 1, (1, 1, 1), 0, 0.66, 0.66)
    q = Polygon([tuple(FP(sa, RAMP_O1)), tuple(FP(sb, RAMP_O1)), tuple(FP(sb, RAMP_O1 + 0.15)), tuple(FP(sa, RAMP_O1 + 0.15))])
    flat_poly('granite', q, lambda x, z, yt_=yt_: yt_, lambda x, z: (x / 1.5, -z / 1.5))
for i in range(16):
    sa, sb = RAMP_S0 + (RAMP_S1 - RAMP_S0) * i / 16, RAMP_S0 + (RAMP_S1 - RAMP_S0) * (i + 1) / 16
    q = Polygon([tuple(FP(sa, RAMP_O0 - 0.15)), tuple(FP(sb, RAMP_O0 - 0.15)), tuple(FP(sb, RAMP_O0)), tuple(FP(sa, RAMP_O0))])
    flat_poly('granite', q, lambda x, z: ramp_y(x, z) + 0.12, lambda x, z: (x / 1.5, -z / 1.5))
# NB1 bank retaining edge to the landing (granite cheek, court-25 right) and NB1 face along the stair's north end (v4)
# r5 round 4 (court-25): no tall cheek on the landing side any more; NB1's groundcover bank slopes down to a low granite
# curb (0.15) over the landing (nb1_y), as in the photo
wall_run('granite', NB1[2], tuple(FP(-3.2, RAMP_O1 + 0.15)), YL - 0.02, Y0 + 0.2, 1, (1, 1, 1), 0, 0.66, 0.66)
wall_run('granite', tuple(FP(-3.2, RAMP_O1 + 0.15)), NB1[2], YL - 0.02, Y0 + 0.2, 1, (1, 1, 1), 0, 0.66, 0.66)
# landing edge toward the forecourt (S, court-26 curb from the stair end to the door side): granite retaining face + cap
for L_ in (L_SOUTH,):
    wrg(L_[0], L_[1], YL - 0.3, Y0 + 0.15, 1)
    wrg(L_[1], L_[0], YL - 0.3, Y0 + 0.15, 1)
    flat_poly('granite', LineString(L_).buffer(0.12, cap_style='flat'), lambda x, z: Y0 + 0.15 + GB(x, z), lambda x, z: (x / 1.5, -z / 1.5))
# facade plinth (Curry/Blackman wall bottoms stop at y=0): granite face from the landing up to grade
# repair r4: gone - the buildings' walls are extended down to the landing instead (wall_extend_r4.py); a122 showed the
# light granite skirt as a white wall along the ramp
for i in ([] if True else range(20)):
    sa, sb = RAMP_S0 - 0.6 + (LAND_S1 + 0.9 - RAMP_S0) * i / 20, RAMP_S0 - 0.6 + (LAND_S1 + 0.9 - RAMP_S0) * (i + 1) / 20
    if sb > 3.55 and sa < 7.35: continue          # repair r4: not across the canopy doors (a122: block in front of the door)
    wall_run('granite', tuple(FP(sb, 0.02)), tuple(FP(sa, 0.02)), YL - 0.05, Y0 + 0.02, 1, (1, 1, 1), 0, 0.66, 0.66)

# rails (stainless, looped ends): 2 intermediate + both cheeks on the curved stair, ramp both sides, cheek top, NB1 edge, walk down
def stair_rail(a_deg, inset=0.0):
    a = math.radians(a_deg)
    p = [(SC[0] + r * math.cos(a), SC[1] + r * math.sin(a)) for r in (SR0 - 0.25, SR1 + 0.35)]
    yfn = lambda x, z: YL + (Y0 - YL) * min(1, max(0, (math.hypot(x - SC[0], z - SC[1]) - SR0) / (SR1 - SR0))) + GB(x, z)
    rail(p, yfn, 0.9)
    coll([p[0], p[1]], YL, Y0 + 1.0)
for ad in (SA0 + (SA1 - SA0) / 3, SA0 + 2 * (SA1 - SA0) / 3):
    stair_rail(ad)
stair_rail(SA1 - 3.0)
stair_rail(SA0 + 3.0)
rail([tuple(FP(RAMP_S0 + 0.2, RAMP_O0 - 0.07)), tuple(FP(RAMP_S1 - 0.2, RAMP_O0 - 0.07))], lambda x, z: ramp_y(x, z) + 0.12, 0.85, posts=[0.05, 0.35, 0.65, 0.95])
rail([tuple(FP(RAMP_S0 + 0.2, RAMP_O1 + 0.07)), tuple(FP(RAMP_S1 - 0.1, RAMP_O1 + 0.07))], lambda x, z: max(ramp_y(x, z), ramp_west_y(float(np.dot(np.array([x, z]) - FL0, FLT)))) + 0.12, 0.9, posts=[0.05, 0.3, 0.55, 0.8, 0.95])
# r5: NB1 north / west cheek over the corridor link, retaining edge Hayden -> NB1 (granite, cap, rail, collider)
# r6: gone - the corridor link is at the forecourt level now (NB1's own curb stays)
for a_, b_ in ([] if True else zip([NB1[2], NB1[1], NB1[0], NB1[9]], [NB1[1], NB1[0], NB1[9], NB1[8]])):
    wall_run('granite', a_, b_, YL - 0.02, Y0 + 0.2, 1, (1, 1, 1), 0, 0.66, 0.66)
    coll([a_, b_], YL, Y0 + 0.2)
if False:   # r6: no retaining edge Hayden -> NB1 (link and forecourt are one level)
    wall_run('granite', NTIP_EDGE[0], NTIP_EDGE[1], YL - 0.02, Y0 + 0.12, 1, (1, 1, 1), 0, 0.66, 0.66)
    wall_run('granite', NTIP_EDGE[1], NTIP_EDGE[0], YL - 0.02, Y0 + 0.12, 1, (1, 1, 1), 0, 0.66, 0.66)
    flat_poly('granite', LineString(NTIP_EDGE).buffer(0.12, cap_style='flat'), lambda x, z: Y0 + 0.12, lambda x, z: (x / 1.5, -z / 1.5))
    rail([(82.7, 58.5), (90.6, 58.5)], lambda x, z: Y0 + 0.12, 0.9, posts=[0.05, 0.5, 0.95])
    coll(NTIP_EDGE, YL, Y0 + 1.0)
for L_ in (L_SOUTH,):
    rail([tuple(np.array(L_[0]) + (np.array(L_[1]) - np.array(L_[0])) * 0.04), tuple(np.array(L_[0]) + (np.array(L_[1]) - np.array(L_[0])) * 0.96)], lambda x, z: Y0 + 0.15, 0.9, posts=[0.05, 0.5, 0.95])

# 3) planters and beds
soil = {}
soil['N_BED'] = None
# north bed: brick wall + granite cap round the rose (arc part), wide granite slab on a low wall along the island walk
nb = beds['N_BED']
def walk_soil(ring, above, step=0.5, power=3.0):
    # r4: raised-bed soil that keeps `above` over the walk right outside its wall all round (inverse-distance blend of the
    # walk heights sampled 0.4 m outside the ring), so the cap stays ~0.5 m over the rose plaza, the island-walk ramp, the
    # Snell-walk ramp and the low Curry walk alike
    P = Polygon(ring); ln = LineString(list(ring) + [ring[0]]); n = max(8, int(ln.length / step))
    S, H = [], []
    for k in range(n):
        q = ln.interpolate(k / n, normalized=True); a = ln.interpolate(max(0, (k - 0.5) / n), normalized=True); b = ln.interpolate(min(1, (k + 0.5) / n), normalized=True)
        tx, tz = b.x - a.x, b.y - a.y; L = math.hypot(tx, tz) or 1; nx_, nz_ = -tz / L, tx / L
        o = (q.x + nx_ * 0.4, q.y + nz_ * 0.4)
        if P.contains(Point(o)): o = (q.x - nx_ * 0.4, q.y - nz_ * 0.4)
        h = pocket_y(*o) if POCKET.buffer(0.3).contains(Point(o)) else Y0
        S.append((q.x, q.y)); H.append(h)
    S = np.array(S); H = np.array(H)
    def f(x, z):
        d = np.hypot(S[:, 0] - x, S[:, 1] - z) + 0.05; w = d ** -power
        return float((w * H).sum() / w.sum()) + above
    return f
nb_soil = walk_soil(N_BED, 0.42)
soil['N_BED'] = planter_slope(N_BED, 0.32, nb_soil, YC - 0.05)
soil['KIDNEY'] = planter(KIDNEY, 0.32, Y0 + 0.4, Y0 + 0.3)        # low wall + granite cap (snell-36)
se_soil = walk_soil(SE_BED, 0.42)   # r4 (court-29: cap ~0.5 m over the lowered Curry walk; rose side as before)
soil['SE_BED'] = planter_slope(SE_BED, 0.32, se_soil, YC - 0.02)
soil['HB'] = curb(HB, 0.17, yfn=lambda x, z: gnat(z), base=YC - 0.05)   # r6: the corridor link is at the forecourt level again
def island_y(x, z):
    # the island tilts with the walk beside it: rose level on its west side, following the falling east walk (court-28)
    # court-28: the island tilts with the walk beside it (curb ~0.17 above the walk on the east, rose level on the west);
    # where it drops below campus grade the JS depth cap covers it (plan key capExtra)
    # r4: the island rides on the island-walk ramp (west); its east curb is a granite retaining face down to the low walk
    # r5 round 4 (court-28): a low curb (0.15) over the walk right outside it all round, soil mounding up 0.35 inside
    return _isl_walk(x, z) - 0.05 + 0.35 * min(1.0, _isl_ring.distance(Point(x, z)) / 1.8) * (1.0 if Polygon(ISLAND).contains(Point(x, z)) else 0.0)
_isl_walk = walk_soil(ISLAND, 0.0); _isl_ring = LineString(ISLAND + [ISLAND[0]])
soil['ISLAND'] = curb(ISLAND, 0.2, w=0.3, yfn=island_y, lumpy=True)   # r5: low curb, no retaining face          # thick granite curb (court-28)
soil['NB1'] = curb(NB1, 0.2)   # r5 round 4: the stair moved to the door axis, NB1 is a plaza-level bed again
soil['NB3'] = curb(NB3, 0.15, w=0.25, yfn=lambda x, z: nb3_y(x, z) + GB(x, z), lumpy=True)   # r5 round 4: sloping liriope bank N of the stair
soil['NB2'] = curb(NB2, 0.18, yfn=lambda x, z: Y0, base=Y0 - 0.05)        # r6: NB2 stands on the corridor link (built Y0 = -0.53 final)
soil['CDB'] = curb(CDB, 0.18, yfn=lambda x, z: gnat(z), base=YL - 0.7)   # r5: faces the landing on its N / W sides (deep: the band shift)
# path across the SE planter (YP): 1 riser up from the rose side (west end), 5 risers up from the lowered Curry walk
# (east end, court-29 near stair), rails, granite edges
rp = LineString(RPATH); RL = rp.length
_SEG = [(np.array(RPATH[i]), np.array(RPATH[i + 1])) for i in range(len(RPATH) - 1)]
_SL = [float(np.linalg.norm(b - a)) for a, b in _SEG]
def RP(t, o, seg=None):
    """point at arc length t along the path, offset o (left normal); seg forces the frame of one leg (flights)"""
    if seg is None:
        seg, acc = 0, 0.0
        while seg < len(_SEG) - 1 and t > acc + _SL[seg]: acc += _SL[seg]; seg += 1
    acc = sum(_SL[:seg]); a, b = _SEG[seg]; d = (b - a) / _SL[seg]; n = np.array([-d[1], d[0]])
    return tuple(a + d * (t - acc) + n * o)
RP_ENDS = {0: (Y0, round((YP - Y0) / 0.15)), 1: (YC, math.ceil((YP - YC) / 0.17))}   # r7: east flight 11 risers x 0.157 (court-29, 0.15-0.17)
# was: RP_ENDS = {0: (Y0, round((YP - Y0) / 0.15)), 1: (YC, round((YP - YC) / 0.1875))}   # r5: east flight 4 risers (court-29)   # r4: east flight 10 risers (1.66 m)   # end -> (foot level, risers); east: 4 risers (court-29), 0.1875 m
RP_RISE = {e: (YP - yb) / n for e, (yb, n) in RP_ENDS.items()}
RP_SEG = {0: 0, 1: len(_SEG) - 1}
RP_T0, RP_T1 = RP_ENDS[0][1] / 3, RL - RP_ENDS[1][1] / 3                           # flat path between (treads 1/3 m)
_mid = shapely.ops.substring(rp, RP_T0, RP_T1)
RP_MID = _mid.buffer(RPATH_W / 2, cap_style='flat', join_style='mitre')
flat_poly('pave', RP_MID, lambda x, z: YP)
for end in (0, 1):
    yb, n = RP_ENDS[end]; sg = RP_SEG[end]; rise = RP_RISE[end]
    for k in range(n):
        t0, t1 = (k / 3, (k + 1) / 3) if end == 0 else (RL - (k + 1) / 3, RL - k / 3)
        yk = yb + (k + 1) * rise
        flat_poly('granite', Polygon([RP(t0, -1, sg), RP(t1, -1, sg), RP(t1, 1, sg), RP(t0, 1, sg)]), lambda x, z, yk=yk: yk, lambda x, z: (x / 1.5, -z / 1.5))
        tr = t0 if end == 0 else t1
        a, b = RP(tr, -1, sg), RP(tr, 1, sg)
        wall_run('granite', a, b, yk - rise, yk, 1, (1, 1, 1), 0, 0.66, 0.66)
        wall_run('granite', b, a, yk - rise, yk, 1, (1, 1, 1), 0, 0.66, 0.66)
    L = n / 3
    for o in (-1.05, 1.05):
        tA, tB = (0.05, L + 0.3) if end == 0 else (RL - L - 1.0, RL - 0.05)     # east: top runs ~1 m level on the landing
        rail([RP(tA, o * 0.9, sg), RP(tB, o * 0.9, sg)], lambda x, z, end=end, yb=yb, L=L: yb + (YP - yb) * min(1, max(0, (rp.project(Point(x, z)) if end == 0 else RL - rp.project(Point(x, z))) / L)), 0.9, double=(end == 1))   # east end: looped double rails (court-29)
# round granite drum at the east flight's near cheek (court-29), top at the cap
_ydr = YC + 0.52
prism('granite', RP_DRUM[0], RP_DRUM[1], 0.45, YC - 0.05, _ydr, 20, uvs_scale=0.66)
# path edge walls (the planting either side sits at the planter soil level)
def _offs(o):
    """offset polyline of the level path at o (mitred at the bend)"""
    pts = [RP(RP_T0, o, 0)]
    for i in range(1, len(RPATH) - 1):                  # mitre joint: intersect the two offset legs
        a0, a1 = _SEG[i - 1]; b0, b1 = _SEG[i]
        da = (a1 - a0) / np.linalg.norm(a1 - a0); db = (b1 - b0) / np.linalg.norm(b1 - b0)
        na, nb = np.array([-da[1], da[0]]), np.array([-db[1], db[0]])
        pa, pb = a1 + na * o, b0 + nb * o; M = np.array([da, -db]).T
        tt = np.linalg.solve(M, pb - pa); pts.append(tuple(pa + da * tt[0]))
    return pts + [RP(RP_T1, o, len(_SEG) - 1)]
for o in (-1.0, 1.0):
    _lo = lambda x, z: min(YP, se_soil(x, z)) - 0.05; _hi = lambda x, z: max(YP, se_soil(x, z) + 0.1)
    P_ = _offs(o)
    for a, b in zip(P_, P_[1:]):
        wall_run2('granite', a, b, _lo, _hi, 1 if o < 0 else -1, 0.66, 0.66)
        wall_run2('granite', b, a, _lo, _hi, 1 if o < 0 else -1, 0.66, 0.66)
for end in (0, 1):
    yb, n = RP_ENDS[end]
    for o in (-1.0, 1.0):
        t0, t1 = (0, RP_T0) if end == 0 else (RP_T1, RL)
        a, b = RP(t0, o, RP_SEG[end]), RP(t1, o, RP_SEG[end])
        _lo = lambda x, z, yb=yb: min(yb, se_soil(x, z)) - 0.05; _hi = lambda x, z: max(YP, se_soil(x, z) + 0.1)
        wall_run2('granite', a, b, _lo, _hi, 1 if o < 0 else -1, 0.66, 0.66)
        wall_run2('granite', b, a, _lo, _hi, 1 if o < 0 else -1, 0.66, 0.66)
# retaining faces where the beds meet the lowered walk / 4-step stair (hidden under the paving elsewhere)
def bed_skirt(ring, y_top, mat):
    pts = list(ring) + [ring[0]]; ccw = Polygon(ring).exterior.is_ccw
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        m = Point((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        if rpath.buffer(0.05).contains(m) or POCKET.union(STAIR2).buffer(1.2).disjoint(m): continue
        wall_run(mat, a, b, YC - 0.02, y_top, -1 if ccw else 1, (1, 1, 1), 0, 0.5 if mat == 'brickwall' else 0.66, 1.0 if mat == 'brickwall' else 0.66)
# 4-step stair rails (both sides, court-29 far stair)
_g = STAIR2.intersection(LineString([(ST2_X0 + 0.5, 90), (ST2_X0 + 0.5, 103)])); _zs = sorted(c[1] for g in getattr(_g, 'geoms', [_g]) for c in g.coords)
for zr in (_zs[0] + 0.3, _zs[-1] - 0.3):
    rail([(ST2_X0 - 0.3, zr), (ST2_X1 + 0.3, zr)], lambda x, z: Y0 - (Y0 - YC) * min(1, max(0, (x - ST2_X0 + RUN2 / 2) / (ST2_X1 - ST2_X0 + RUN2))), 0.9)
    coll([(ST2_X0 - 0.3, zr), (ST2_X1 + 0.3, zr)], YC, Y0 + 0.95)

# r4: retaining edge between the island-walk ramp (west, rising south) and the neck lane (east, YC): granite wall body on
# the lane side, cap 0.1 above the ramp, stainless rail on the cap; it runs into the island's north tip
_dvl = LineString(DV); _dvo = _dvl.offset_curve(0.25)
if _dvo.centroid.x < _dvl.centroid.x: _dvo = _dvl.offset_curve(-0.25)
_dvr = list(_dvo.coords)
if math.dist(_dvr[0], DV[0]) > math.dist(_dvr[-1], DV[0]): _dvr = _dvr[::-1]
_dvtop = lambda x, z: rn_y(x, z) + 0.1
for line in ([] if True else (list(_dvl.coords), _dvr)):   # r5 round 4: no DV curb (owner, court-26)
    for a, b in zip(line, line[1:]):
        wall_run2('granite', a, b, lambda x, z: YC - 0.02, _dvtop, 1, 0.66, 0.66, 0.5)
        wall_run2('granite', b, a, lambda x, z: YC - 0.02, _dvtop, 1, 0.66, 0.66, 0.5)
pass   # r5 round 4: DV curb cap dropped
_dvm = LineString([((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in zip(list(_dvl.coords), _dvr)])
if max(rn_y(*q) for q in _dvm.coords) - YC > 0.4:     # r5: the island walk is level with the lane along DV -> a 0.1 m curb only, no rail
    rail(list(shapely.ops.substring(_dvm, 0.4, _dvm.length - 0.3).coords), _dvtop, 0.9, posts=[0.05, 0.35, 0.65, 0.95])
    coll(list(_dvm.coords), YC, Y0 + 1.0)
# r4: Snell's north face along the Snell-walk ramp: its wall bottoms stand at 0, the ramp goes down to -1.44 at the east
# end -> granite base course on the face from the ramp up to 0.02 (Snell-team item: their own base / areaway may replace it)
_snf = LineString([(111.43, 112.66), (66.2, 131.9)])
_snf_u = lambda q: corr_u(q[0], q[1])
_t0, _t1 = sorted((_snf.project(Point(SNW(CORR_U0 - 0.6, 0.93))), _snf.project(Point(SNW(CORR_U1, 0.93)))))
_snfs = shapely.ops.substring(_snf, max(0.0, _t0), _t1)
_snfs = _snfs.offset_curve(0.03) if Polygon(AREA).buffer(0).contains(_snfs.offset_curve(0.03).centroid) else _snfs.offset_curve(-0.03)
_sc = list(_snfs.coords)
for a, b in ([] if True else zip(_sc, _sc[1:])):   # r5 round 4: removed - Snell r14's ramp (u 0.5-16.1) + mass granite to -2 cover the face
    wall_run2('granite', a, b, lambda x, z: corr_y(x, z) - 0.03, lambda x, z: 0.02, 1, 0.66, 0.66, 0.5)
    wall_run2('granite', b, a, lambda x, z: corr_y(x, z) - 0.03, lambda x, z: 0.02, 1, 0.66, 0.66, 0.5)

# boulders: island edge, SE planter's rose-facing edge, Curry door bed, kidney edge (court-27/28)
def boulders_along(ring, n, rmin, rmax, inset, yb, seed):
    r = random.Random(seed)
    ln = LineString(offset_ring(ring, -inset) + [offset_ring(ring, -inset)[0]])
    for i in range(n):
        p = ln.interpolate((i + r.uniform(-0.25, 0.25)) / n, normalized=True)
        rr = r.uniform(rmin, rmax)
        yb_ = yb(p.x, p.y) if callable(yb) else yb
        g = r.uniform(0.3, 0.4)
        boulder(p.x, p.y, yb_, rr * 2, r.random() < 0.3, seed * 100 + i)
def slab(cx, cz, y, L, W, H, ang, tilt, g, seed):
    """flat granite slab: L along ang (x-z radians), W across, H proud above y (0.12 buried), rolled by tilt about its long axis"""
    V, F = ICO1; r = random.Random(seed); ca, sa = math.cos(ang), math.sin(ang); ct, st = math.cos(tilt), math.sin(tilt)
    ry = (H + 0.12) / 0.9; pts, uvs = [], []
    for v in V:
        k = 1 + r.uniform(-0.12, 0.12)
        lx, ly, lz = v[0] * L / 2 * 1.15 * k, (min(max(v[1], -0.35), 0.55) + 0.35) * ry - 0.12, v[2] * W / 2 * 1.15 * k   # flat top + bottom
        ly, lz = ly * ct - lz * st, lz * ct + ly * st                         # roll: +lz (walk side) goes down
        pts.append((cx + lx * ca - lz * sa, y + ly, cz + lx * sa + lz * ca))
        uvs.append((0.05 + 0.9 * (0.5 + math.atan2(v[2], v[0]) / (2 * math.pi)), 0.05 + 0.9 * (0.5 + v[1] * 0.5)))
    add_tris('granite', pts, [tuple(f) for f in F], uvs, (g, g, g * 0.97))
def slab_band(ring, yfn, seed):
    """big flat pale slabs shoulder to shoulder just inside the curb, tilted down to the walk (court-28)"""
    r = random.Random(seed); P = Polygon(ring)
    ln = LineString(offset_ring(ring, -0.62) + [offset_ring(ring, -0.62)[0]]); d = 0.0; i = 0
    while d < ln.length - 0.3:
        L = r.uniform(0.7, 1.05); W = r.uniform(0.6, 0.85); H = r.uniform(0.22, 0.32)
        p = ln.interpolate(d + L / 2); a = ln.interpolate(max(0, d + L / 2 - 0.3)); b = ln.interpolate(min(ln.length, d + L / 2 + 0.3))
        ang = math.atan2(b.y - a.y, b.x - a.x); nx, nz = -math.sin(ang), math.cos(ang)
        if P.contains(Point(p.x + nx * 0.4, p.y + nz * 0.4)): ang += math.pi          # +local z must face the walk
        g = r.uniform(0.72, 0.88)
        slab(p.x, p.y, yfn(p.x, p.y), L, W, H, ang + r.uniform(-0.12, 0.12), r.uniform(0.45, 0.65), g, seed * 1000 + i)
        d += L * r.uniform(0.82, 0.95); i += 1
    return i
def _boulder_base(seed, prop, n_cuts, amp, cut):
    """one distinct boulder shape in a unit box: noisy icosphere, proportions, a few planar facets, flattened crown"""
    V, F = ICO2; r = random.Random(seed)
    waves = [(np.array([r.gauss(0, 1) for _ in range(3)]), r.uniform(1.2, 2.6), r.uniform(0, 6.3), amp * r.uniform(0.6, 1.0)) for _ in range(6)]
    planes = []
    for _ in range(n_cuts):
        nrm = np.array([r.gauss(0, 1), r.uniform(-0.2, 0.9), r.gauss(0, 1)]); nrm /= np.linalg.norm(nrm); planes.append((nrm, r.uniform(0.55, 0.8)))
    out = []
    for v in V:
        v = np.array(v); k = 1.0 + sum(a * math.sin(f * float(np.dot(v, w / (np.linalg.norm(w) + 1e-9))) * 3 + ph) for w, f, ph, a in waves)
        q = v * k
        for nrm, d in planes:                               # split faces: pull points beyond the plane back onto it
            e = float(np.dot(q, nrm)) - d
            if e > 0: q = q - nrm * e * 0.9
        q = q * np.array(prop)
        if q[1] > cut * prop[1]: q[1] = cut * prop[1] + (q[1] - cut * prop[1]) * 0.3
        out.append(q)
    return out
# round 9: four distinct base shapes (court-28 photo: loaf, split-faced block, tall egg, low wedge), instanced with random
# scale, mirror, yaw and a small tilt
BOULDER_BASES = [_boulder_base(11, (1.15, 0.72, 0.85), 0, 0.10, 0.85),     # rounded loaf
                 _boulder_base(23, (1.05, 0.70, 0.90), 4, 0.06, 0.80),     # split-faced block
                 _boulder_base(37, (0.95, 0.85, 0.80), 1, 0.12, 0.90),     # tall egg, one fracture face
                 _boulder_base(41, (1.25, 0.55, 0.95), 2, 0.08, 0.75)]     # low wedge
def boulder(cx, cz, y, size, flat, seed):
    """glacial boulder: one of BOULDER_BASES, random scale / mirror / yaw / tilt, sitting on the mulch"""
    V, F = ICO2; r = random.Random(seed)
    base = BOULDER_BASES[3 if flat and r.random() < 0.6 else r.randrange(4)]
    s_ = size / 2; sx, sy_, sz = s_ * r.uniform(0.9, 1.15), s_ * r.uniform(0.85, 1.15), s_ * r.uniform(0.85, 1.1) * (1 if r.random() < 0.5 else -1)
    yaw, tx, tz = r.uniform(0, 6.3), r.uniform(-0.2, 0.2), r.uniform(-0.2, 0.2)
    cy, sy = math.cos(yaw), math.sin(yaw)
    ymin = min(q[1] for q in base) * sy_
    ycen = y - ymin - sy_ * r.uniform(0.25, 0.4)                    # base hidden in the mulch
    pts, uvs = [], []
    for v, q in zip(V, base):
        lx, ly, lz = q[0] * sx, q[1] * sy_, q[2] * sz
        ly, lz = ly + lz * tz, lz - ly * tz; ly, lx = ly + lx * tx, lx - ly * tx    # small tilt
        pts.append((cx + lx * cy - lz * sy, ycen + ly, cz + lx * sy + lz * cy))
        uvs.append((0.5 + math.atan2(v[2], v[0]) / (2 * math.pi) + seed % 7 * 0.13, 0.5 + v[1] * 0.5))
    tris = [tuple(f) for f in F] if sz > 0 else [(f[0], f[2], f[1]) for f in F]   # mirrored: keep the winding outward
    g = r.uniform(0.92, 1.08); warm = r.uniform(0.05, 0.1)           # round 9: warm grey (court-28 ~#9c958a)
    add_tris('boulder', pts, tris, uvs, (g * (1 + warm), g, g * (1 - warm * 1.3)))
def flat_stone(cx, cz, ang, L, W, ytop, ybot, sx, sz, col, seed, mat='granite'):
    """round 12: one separate irregular flat stone: convex jittered outline (CCW in x-z), bevelled top on a plane
    ytop + sx*u + sz*v (u along ang, v across), straight sides down to ybot. Closed, outward normals."""
    r = random.Random(seed); n = r.choice((5, 6, 6, 7)); ca, sa = math.cos(ang), math.sin(ang)
    ths = sorted((2 * math.pi * (k + r.uniform(-0.35, 0.35)) / n) % (2 * math.pi) for k in range(n))
    loc = [(math.cos(t) * L / 2 * r.uniform(0.75, 1.08), math.sin(t) * W / 2 * r.uniform(0.75, 1.08)) for t in ths]
    loc = list(Polygon(loc).convex_hull.exterior.coords)[:-1]
    if not Polygon(loc).exterior.is_ccw: loc = loc[::-1]
    W2 = lambda u, v: (cx + u * ca - v * sa, cz + u * sa + v * ca)
    hy = lambda u, v, dy=0.0: ytop + sx * u + sz * v + dy
    outer = [(W2(u, v), hy(u, v, -0.018)) for u, v in loc]                 # bevel: rim a little lower than the top
    inner = [(W2(u * 0.78, v * 0.78), hy(u * 0.78, v * 0.78)) for u, v in loc]
    c = (W2(0, 0), hy(0, 0, 0.004)); m = len(loc)
    P = lambda q: (q[0][0], q[1], q[0][1])
    pts = [P(c)] + [P(q) for q in inner] + [P(q) for q in outer] + [(q[0][0], ybot, q[0][1]) for q in outer]
    uv = [(0.5, 0.5)] + [(0.5 + u / 1.5, 0.5 + v / 1.5) for u, v in loc] * 2 + [(0.5 + u / 1.5 + 0.11 * math.copysign(1, v), 0.5 + v / 1.5 + 0.11 * math.copysign(1, u)) for u, v in loc]   # sides get real texture height
    tris = []; sides = []
    for k in range(m):                     # ring CCW in x-z -> top triangles listed CW (see flat_poly) to face up
        k1 = (k + 1) % m
        tris.append((0, 1 + k1, 1 + k))
        tris += [(1 + k, 1 + k1, 1 + m + k1), (1 + k, 1 + m + k1, 1 + m + k)]          # bevel band
        sides += [(1 + m + k, 1 + m + k1, 1 + 2 * m + k1), (1 + m + k, 1 + 2 * m + k1, 1 + 2 * m + k)]  # side
    add_tris(mat, pts, tris, uv, col)      # bevel + sides wound like wall_run(side=-1) on a CCW ring: outward
    add_tris(mat, pts, sides, uv, tuple(c_ * 0.62 for c_ in col))   # darker edges: reads as a thin stone
def island_edge(ring, yfn, seed):
    """round 13: big mid-tone (#8f877a) flat stones along the curb, 0.7-1.1 m, 10-18 cm proud with dark thick edges, many
    leaning 10-22 deg outward onto the curb, overlapping each other irregularly in 2-3 ranks so the mulch shows only in
    small patches. Tops are tilted planes (never coplanar with each other, the curb or the mulch); the lowest rim always
    clears the curb top. Round boulders only at the stair end (z > 93)."""
    r = random.Random(seed); P = Polygon(ring); inner = P.buffer(-0.05)
    ln = LineString(offset_ring(ring, -0.4) + [offset_ring(ring, -0.4)[0]]); d = r.uniform(0, 0.3); ns = nb = 0
    def stone(cx, cz, ang, L, W, lean, proud, k):
        ca, sa = math.cos(ang), math.sin(ang); vx, vz = -sa, ca
        for _ in range(4):                                 # shrink until it lies inside the curb outline
            corners = [(cx + u * ca + v * vx, cz + u * sa + v * vz) for u in (-L / 2, L / 2) for v in (-W / 2, W / 2)]
            if all(inner.contains(Point(q)) for q in corners): break
            L *= 0.88; W *= 0.92
        else: return 0
        s_out = 1 if not P.buffer(-0.35).contains(Point(cx + vx * 0.3, cz + vz * 0.3)) else -1   # +v toward the curb?
        y0 = yfn(cx, cz); tl = math.tan(math.radians(lean)); sx = r.uniform(-0.04, 0.04)
        sz = -s_out * tl                                   # top falls toward the curb
        yc = max(y0 + 0.14 + proud, y0 + 0.215 + tl * W / 2 + abs(sx) * L / 2)   # mulch ~y0+0.14, curb top y0+0.2
        g = r.uniform(0.78, 0.92); m = r.random()
        col = (g * 1.0, g * 0.95, g * 0.84) if m < 0.6 else (g * 0.86, g * 0.93, g * 0.72) if m < 0.85 else (g * 0.92, g * 0.9, g * 0.86)   # beige-grey / moss / grey
        flat_stone(cx, cz, ang, L, W, yc, y0 + 0.04, sx, sz, col, seed * 1000 + k, mat='boulder')
        return 1
    while d < ln.length - 0.4:
        L = r.uniform(0.7, 1.1); W = r.uniform(0.42, 0.62)
        c = ln.interpolate(d + L / 2); a, b = ln.interpolate(max(0, d + L / 2 - 0.25)), ln.interpolate(min(ln.length, d + L / 2 + 0.25))
        if c.y > 93.0:                                    # stair end: a few round boulders (court-28 / court-29 far)
            boulder(c.x, c.y, yfn(c.x, c.y) + 0.16, min(0.9, max(0.6, r.gauss(0.75, 0.1))), r.random() < 0.3, seed * 1000 + 700 + nb); nb += 1
            d += r.uniform(0.7, 1.0); continue
        t = math.atan2(b.y - a.y, b.x - a.x); nx, nz = -math.sin(t), math.cos(t)
        if not P.contains(Point(c.x + nx * 0.4, c.y + nz * 0.4)): nx, nz = -nx, -nz      # (nx, nz) points into the bed
        o = r.uniform(-0.08, 0.1)
        lean = r.uniform(10, 22) if r.random() < 0.65 else r.uniform(2, 8)
        ns += stone(c.x + nx * o, c.y + nz * o, t + r.uniform(-0.45, 0.45), L, W, lean, r.uniform(0.1, 0.18), ns)
        for rank, (dd, pr) in enumerate(((0.55, 0.8), (0.95, 0.45))):   # ranks behind: cover the mulch, small patches only
            if r.random() > pr: continue
            q = (c.x + nx * (dd + r.uniform(-0.08, 0.08)) + (b.x - a.x) * r.uniform(-0.5, 0.5), c.y + nz * (dd + r.uniform(-0.08, 0.08)) + (b.y - a.y) * r.uniform(-0.5, 0.5))
            if not inner.buffer(-0.25).contains(Point(q)): continue
            ns += stone(q[0], q[1], t + r.uniform(-0.8, 0.8), L * r.uniform(0.6, 0.9), W * r.uniform(0.75, 1.0), r.uniform(0, 12), r.uniform(0.08, 0.14), ns + 50 * (rank + 1))
        d += L * r.uniform(0.62, 0.85)                     # overlap the next stone irregularly
    return ns, nb
print('island stones / boulders', island_edge(ISLAND, island_y, 5))
# brick band (soldier course) on the walk side of the island curb
_band = Polygon(ISLAND).buffer(0.3, join_style='mitre').difference(Polygon(ISLAND)).intersection(area).difference(STAIR2).difference(CHEEKS2).difference(bedU.difference(Polygon(ISLAND)))
_iring = LineString(ISLAND + [ISLAND[0]])
flat_poly_grid('brickwall', _band, lambda x, z: ground_y(x, z) + 0.006, 0.8,
               lambda x, z: (_iring.distance(Point(x, z)) * 0.5, _iring.project(Point(x, z)) * 0.65))   # bricks across the band
seg = Polygon(SE_BED[SE_ROSE0:] + SE_BED[:1])
boulders_along(list(seg.exterior.coords)[:-1], 10, 0.38, 0.55, 0.7, lambda x, z: se_soil(x, z), 2)
boulders_along(CDB, 5, 0.25, 0.4, 0.45, lambda x, z: gnat(z) + 0.14, 3)

# shrubs: treekit (tools/blender/treekit.py, built in gen_blend.py) - dense dark rhododendron masses, boxwood, yew,
# winter-bare shrubs; liriope groundcover stays a foliage-atlas blob (island edge, NB1, Curry ramp bed)
Q_LIRI = (0, 0, 0.5, 0.5)
lights = []
PLANTS = []          # {'t': 'shrub'|'tree'|'conifer', ...} -> gen_blend.py (treekit), game coords
def liri(poly, n, ytop, seed, rmin=0.35, rmax=0.6, edge=0.3):
    r = random.Random(seed); minx, minz, maxx, maxz = poly.bounds; k = 0; tries = 0; inner = poly.buffer(-edge)
    while k < n and tries < n * 60 and not inner.is_empty:
        tries += 1; x, z = r.uniform(minx, maxx), r.uniform(minz, maxz)
        if not inner.contains(Point(x, z)): continue
        rr = r.uniform(rmin, rmax)
        blob('foliage', x, (ytop(x, z) if callable(ytop) else ytop) - 0.02, z, rr, 0.22, rr, jitter=0.3, sub=0, uvq=Q_LIRI, seed=seed * 1000 + k); k += 1
def tufts(poly, n, yfn, seed):
    """liriope: fountains of thin strap leaves (foliage material, both faces)"""
    r = random.Random(seed); minx, minz, maxx, maxz = poly.bounds; k = 0; tries = 0; inner = poly.buffer(-0.15)
    while k < n and tries < n * 80 and not inner.is_empty:
        tries += 1; x, z = r.uniform(minx, maxx), r.uniform(minz, maxz)
        if not inner.contains(Point(x, z)): continue
        y = yfn(x, z) - 0.02; R = r.uniform(0.35, 0.5); k += 1
        for j in range(34):
            a = r.uniform(0, 2 * math.pi); h = r.uniform(0.2, 0.32); out = R * r.uniform(0.6, 1.1); w = 0.011
            ca, sa = math.cos(a), math.sin(a); px, pz = -sa * w, ca * w
            b0, b1 = (x + px, y, z + pz), (x - px, y, z - pz)
            m0, m1 = (x + ca * out * 0.45 + px * 0.8, y + h * 0.85, z + sa * out * 0.45 + pz * 0.8), (x + ca * out * 0.45 - px * 0.8, y + h * 0.85, z + sa * out * 0.45 - pz * 0.8)
            tip = (x + ca * out, y + h * 0.55, z + sa * out)
            g = r.uniform(0.75, 1.1); col = (0.55 * g, 0.75 * g, 0.42 * g)
            uv = [(0.1, 0.1), (0.4, 0.1), (0.4, 0.3), (0.1, 0.3), (0.25, 0.45)]
            P5 = [b0, b1, m1, m0, tip]
            add_tris('foliage', P5, [(0, 1, 2), (0, 2, 3), (3, 2, 4), (0, 2, 1), (0, 3, 2), (3, 4, 2)], uv, col)
def shrubs(poly, spacing, kind, ytop, seed, smin, smax, edge=0.5, lit=0.0, avoid=(), spread=0.6):
    """jittered grid fill -> touching masses (rhodo width ~1.6 x height)"""
    r = random.Random(seed); inner = poly.buffer(-edge)
    if inner.is_empty: return
    minx, minz, maxx, maxz = inner.bounds; k = 0
    z = minz
    while z <= maxz:
        x = minx + (r.random() * spacing * 0.5)
        while x <= maxx:
            px, pz = x + r.uniform(-0.3, 0.3) * spacing, z + r.uniform(-0.3, 0.3) * spacing
            if inner.contains(Point(px, pz)) and all(math.dist((px, pz), q) > d for q, d in avoid):
                size = r.uniform(smin, smax)
                if kind == 'rhodo':      # several overlapping irregular mounds per spot, open between (snell-36)
                    for m in range(r.choice((2, 3, 3))):
                        a = r.uniform(0, 6.3); o = r.uniform(0.25, 0.6) * size * spread / 0.6
                        PLANTS.append({'t': 'shrub', 'kind': 'rhodo', 'seed': seed * 1000 + k * 7 + m, 'size': round(size * r.uniform(0.62, 0.95), 2),
                                       'x': round(px + math.cos(a) * o, 2), 'y': round(ytop - 0.04, 3), 'z': round(pz + math.sin(a) * o, 2)})
                    if r.random() < 0.35:
                        PLANTS.append({'t': 'shrub', 'kind': 'winter_bare', 'seed': seed * 1000 + k * 7 + 5, 'size': round(size * 0.7, 2), 'x': round(px, 2), 'y': round(ytop - 0.04, 3), 'z': round(pz, 2)})
                else:
                    PLANTS.append({'t': 'shrub', 'kind': kind, 'seed': seed * 1000 + k, 'size': round(size, 2), 'x': round(px, 2), 'y': round(ytop - 0.04, 3), 'z': round(pz, 2)})
                if lit and r.random() < lit:
                    rx = size * 0.65 * 1.3
                    for j in range(16):
                        th, ph = r.uniform(0, 2 * math.pi), r.uniform(0.15, 1.2)
                        lights.append((px + math.cos(th) * math.cos(ph) * rx * 0.9, ytop + size * 0.15 + math.sin(ph) * size * 0.62, pz + math.sin(th) * math.cos(ph) * rx * 0.9))
                k += 1
            x += spacing
        z += spacing * 0.87
SE_SOIL = soil['SE_BED'].difference(rpath.buffer(0.3))
SOIL_Y = {'N_BED': Y0 + 0.42, 'KIDNEY': Y0 + 0.3, 'SE_BED': Y0 + 0.42, 'ISLAND': Y0 + 0.11, 'HB': Y0 + 0.13, 'NB1': Y0 + 0.16,
          'NB2': Y0 + 0.14, 'CDB': Y0 + 0.14, 'CB': Y0 + 0.11, 'NB3': Y0}
# trees: LiDAR crowns (greenery data: x, z, height, crown diameter) in / next to the beds, snapped into the nearest bed;
# species from the photos: birch clump in the island (court-27/28), conifers where the crown is narrow (d/h < 0.34:
# Hayden bed court-25/26, north planter snell-35), bare oval / vase deciduous trees elsewhere (winter, like the photos)
LIDAR_TREES = [(97.9, 103.6, 17.0, 16.2), (92.4, 111.9, 17.6, 10.7), (85.4, 108.6, 13.4, 4.8), (90.5, 48.6, 11.5, 4.2), (95.3, 53.7, 16.5, 11.0),
               (86.7, 56.6, 16.6, 7.4), (92.9, 62.2, 14.5, 10.7), (98.8, 70.6, 18.2, 12.3), (89.9, 73.0, 19.6, 5.6), (96.3, 77.2, 17.5, 7.6),
               (89.7, 82.1, 19.8, 10.5), (65.8, 90.9, 17.7, 8.5), (96.1, 86.8, 18.3, 8.9), (85.2, 86.2, 18.6, 6.2), (77.9, 90.2, 18.9, 11.7),
               (71.6, 88.6, 16.8, 5.1), (87.0, 91.5, 16.8, 7.2), (92.7, 91.4, 15.6, 5.0), (68.2, 92.4, 14.5, 6.3), (66.8, 101.8, 14.2, 11.3),
               (70.2, 109.4, 14.8, 8.5), (75.8, 113.0, 13.7, 9.0)]
BIRCH = {(85.4, 108.6): 9.0}
NOT_CONIFER = {(85.2, 86.2)}   # round 8: court-28/29 show bare deciduous trees there, no spruce
SKIP_LIDAR = {(92.7, 91.4), (96.1, 86.8)}      # island crowns: replaced by the slim birches below (court-27/28)          # white multistem clumps (court-27 island, court-28 SE-planter edge)
EXTRA_BIRCH = [(92.4, 90.9, 10.5), (91.5, 91.9, 9.5), (90.4, 89.8, 8.5)]   # 3 slim single-trunk birches (court-27/28)
tree_trunks = []
for i, (x, z, h, d) in enumerate(LIDAR_TREES):
    if (x, z) in SKIP_LIDAR: continue
    best, bd = None, 9e9
    for k, g in soil.items():
        if g is None or g.is_empty: continue
        dd = g.distance(Point(x, z))
        if dd < bd: best, bd = k, dd
    if bd > 3.5: continue
    g = soil[best]; P = Point(x, z)
    if not g.buffer(-0.6).contains(P):
        q = shapely.ops.nearest_points(g.buffer(-0.8), P)[0]; x, z = q.x, q.y
    y = SOIL_Y[best]
    if (x, z) in BIRCH or (round(LIDAR_TREES[i][0], 1), round(LIDAR_TREES[i][1], 1)) in BIRCH:
        hh = BIRCH.get((LIDAR_TREES[i][0], LIDAR_TREES[i][1]), 10.0)
        PLANTS.append({'t': 'tree', 'form': 'multistem', 'seed': 300 + i, 'h': hh, 'dbh': 0.12, 'bark': '#d8d4cc', 'x': round(x, 2), 'y': y, 'z': round(z, 2)})
        tree_trunks.append(((x, z), 1.0))
    elif d / h < 0.34 and (LIDAR_TREES[i][0], LIDAR_TREES[i][1]) not in NOT_CONIFER:
        PLANTS.append({'t': 'conifer', 'kind': 'spruce', 'seed': 300 + i, 'h': round(min(h, 16.0), 1), 'x': round(x, 2), 'y': y, 'z': round(z, 2)})
        tree_trunks.append(((x, z), 1.6))
    else:
        form = 'vase' if d > 12 else 'oval'
        dbh = round(min(0.6, 0.18 + h * 0.018 + d * 0.01), 2)
        PLANTS.append({'t': 'tree', 'form': form, 'seed': 300 + i, 'h': round(h * 0.92, 1), 'dbh': dbh, 'x': round(x, 2), 'y': y, 'z': round(z, 2),
                       'crown_base': round(h * 0.3, 1)})
        tree_trunks.append(((x, z), 0.8))
    PL['circles'].append({'x': round(x, 2), 'z': round(z, 2), 'r': 0.25, 'y0': 0, 'y1': 3.0})
for j, (x, z, hh) in enumerate(EXTRA_BIRCH):
    PLANTS.append({'t': 'tree', 'form': 'columnar', 'seed': 380 + j, 'h': hh, 'dbh': 0.09, 'bark': '#d8d4cc', 'x': x, 'y': SOIL_Y['ISLAND'], 'z': z, 'crown_base': 3.0})
    tree_trunks.append(((x, z), 0.7))
# round 8: second white birch (one upright + leaning stems) in the island's south half: court-28 trunks at u1255/1320
# (base v 770-790) intersected with court-27's near trunk (u800, base v845) -> (92.4, 86.3)
PLANTS.append({'t': 'tree', 'form': 'multistem', 'seed': 391, 'h': 9.0, 'dbh': 0.11, 'bark': '#d8d4cc', 'x': 92.45, 'y': SOIL_Y['ISLAND'], 'z': 86.45})
tree_trunks.append(((92.45, 86.45), 0.9))
PL['circles'].append({'x': 92.45, 'z': 86.45, 'r': 0.25, 'y0': 0, 'y1': 3.0})
# dense dark rhododendron masses (snell-35/36, court-27): touching, 1.6-2.4 m tall; string lights on some (court-25..28)
# round 11: east end (court-27/28 side) capped at 1.0-1.5 m and kept inside the wall; the west end stays 1.6-2.4 (snell-35/36)
_nb_e = soil['N_BED'].intersection(sbox(84.0, 70.0, 100.0, 95.0)); _nb_w = soil['N_BED'].difference(sbox(84.0, 70.0, 100.0, 95.0))
shrubs(_nb_w, 1.7, 'rhodo', SOIL_Y['N_BED'], 11, 1.6, 2.4, 0.45, lit=0.25, avoid=tree_trunks)
shrubs(_nb_e, 1.3, 'rhodo', SOIL_Y['N_BED'], 12, 1.0, 1.5, 1.6, lit=0.25, avoid=tree_trunks, spread=0.3)
shrubs(soil['KIDNEY'], 1.7, 'rhodo', SOIL_Y['KIDNEY'], 18, 1.6, 2.3, 0.45, lit=0.1, avoid=tree_trunks)
_se_w = SE_SOIL.intersection(sbox(80, 90, 97.5, 120)); _se_e = SE_SOIL.difference(sbox(80, 90, 97.5, 120))
shrubs(_se_w, 1.8, 'rhodo', SOIL_Y['SE_BED'], 16, 1.4, 2.1, 0.45, lit=0.15, avoid=tree_trunks)
# east end by Curry reads as open mulch with low bare shrubs and a few boxwood (court-29 foreground)
shrubs(_se_e, 2.4, 'winter_bare', SOIL_Y['SE_BED'], 17, 0.6, 1.0, 0.5, avoid=tree_trunks)
shrubs(_se_e.buffer(-1.2), 3.6, 'boxwood', SOIL_Y['SE_BED'], 19, 0.5, 0.8, 0.3, avoid=tree_trunks)
shrubs(soil['HB'], 1.7, 'rhodo', SOIL_Y['HB'], 13, 1.4, 2.0, 0.4, lit=0.3, avoid=tree_trunks)
shrubs(soil['NB2'], 1.6, 'rhodo', SOIL_Y['NB2'], 21, 1.2, 1.6, 0.4)
shrubs(soil['CDB'], 1.4, 'boxwood', SOIL_Y['CDB'], 23, 0.8, 1.1, 0.4)
# island: low and open (court-27/28): a few winter-bare shrubs and a yew between the boulders, liriope tufts along the curb
shrubs(soil['ISLAND'].buffer(-1.2), 3.4, 'winter_bare', SOIL_Y['ISLAND'], 14, 0.5, 0.8, 0.3, avoid=tree_trunks)
tufts(soil['ISLAND'].intersection(Point(95.4, 93.8).buffer(2.0)), 14, lambda x, z: island_y(x, z) + 0.16, 15)
liri(soil['NB1'], 16, SOIL_Y['NB1'], 20)
liri(soil['NB3'], 30, lambda x, z: nb3_y(x, z) + GB(x, z) + 0.11, 27, edge=0.15)
for (x, y, z) in lights:
    s = 0.035
    add_quad('lampGlow', (x - s, y - s, z), (x + s, y - s, z), (x + s, y + s, z), (x - s, y + s, z), (0, 0), (1, 0), (1, 1), (0, 1))
    add_quad('lampGlow', (x, y - s, z - s), (x, y - s, z + s), (x, y + s, z + s), (x, y + s, z - s), (0, 0), (1, 0), (1, 1), (0, 1))

# 4) furniture
LAMPS = [(86.2, 85.2), (68.6, 93.5),   # 1st: triangulated from the court-27 and court-28 pose_fit rays (12 m from both); 2nd: inside the north planter by the west walk (snell-35)
         (74.6, 108.6), (88.9, 117.0)]   # 3rd: snell-36 pose_fit ray at 18.7 m (from its pixel height); round 6: (93.9,78.0) and (97.7,86.5) deleted (contradicted by court-25/27/28)
assert Polygon(KIDNEY).buffer(-0.3).contains(Point(74.6, 108.6))
YELLOW, RED = (0.93, 0.74, 0.12), (0.74, 0.08, 0.1)
for i, (x, z) in enumerate(LAMPS):
    yl = Y0 + 0.42 if Polygon(N_BED).buffer(-0.3).contains(Point(x, z)) else SOIL_Y['KIDNEY'] if Polygon(KIDNEY).contains(Point(x, z)) else ground_y(x, z)
    acorn_lamp(x, z, y=yl, banners=[(math.radians(-150), YELLOW), (math.radians(30), RED)] if (x, z) == (88.9, 117.0) else None)
    PL['circles'].append({'x': x, 'z': z, 'r': 0.18, 'y0': 0, 'y1': 4.2})
BOLLARDS = [(89.9, 71.3), (86.6, 64.9), (84.6, 58.0), (91.0, 88.9), (94.4, 86.8), (95.9, 94.0), (96.0, 102.6), (101.3, 104.8), (102.0, 71.6), (63.2, 101.0)]
_STAIRZ = unary_union([STAIRBAND, LANDING, Polygon(NB3)]).buffer(0.35)
def _off_stair(x, z):   # r5 round 4: props the door-axis stair now covers move radially out past its top curb
    if not _STAIRZ.contains(Point(x, z)): return x, z
    a = math.atan2(z - SC[1], x - SC[0]); return round(SC[0] + (SR1 + 0.8) * math.cos(a), 2), round(SC[1] + (SR1 + 0.8) * math.sin(a), 2)
BOLLARDS = [_off_stair(x, z) for x, z in BOLLARDS]
for x, z in BOLLARDS:
    yb = island_y(x, z) + 0.16 if Polygon(ISLAND).contains(Point(x, z)) else gnat(z) + 0.16 if Polygon(HB).contains(Point(x, z)) or Polygon(CDB).contains(Point(x, z)) else ground_y(x, z)
    if Polygon(SE_BED).contains(Point(x, z)): yb = se_soil(x, z)
    if Polygon(KIDNEY).contains(Point(x, z)): yb = SOIL_Y['KIDNEY']
    bollard(x, z, yb)
# r5 round 4: the bin by the old stair (97.6, 69.4) is gone - the door-axis stair covers that spot and neither court-25/26 nor a122 shows one there
# r5 round 4 (Snell r14): the grey pair in front of Snell's 6-riser stair (92.6,119.8 / 93.3,119.4) is gone - Snell
# models the photo's Bigbelly pair itself
BINS = [(87.75, 94.3, 0.6), (88.45, 93.85, 0.6)]   # pair: court-27 pose_fit back-projection (88.1,94.1)
BINS = [(*_off_stair(x, z), a) for x, z, a in BINS]
for x, z, a in BINS:
    bigbelly(x, z, a, y=ground_y(x, z))
    PL['circles'].append({'x': x, 'z': z, 'r': 0.42, 'y0': 0, 'y1': 1.3})
# round granite seat drum at the SE planter tip (court-29, back-projected from the pose_fit pose: cap top 108.6,112.1)
# and granite block seat by the Curry door (court-26)
_DX, _DZ = 108.3, 112.05    # (r5 round 5: moved with the pulled planter tip below)  # round 11: drum top back-projects to (108.04-108.67, 111.56-111.96) at +0.52; round 8: court-29 drum top back-projects to (108.03,111.57) at +0.45
_DX, _DZ = _se_pull((_DX, _DZ))                      # r5 round 5: follows the planter's pulled south side
_dn = shapely.ops.nearest_points(SN_LW_RAMPS, Point(_DX, _DZ))[0]
if _dn.distance(Point(_DX, _DZ)) < 2.55 + 0.55:            # keep the 2.5 m walk clear of the drum too
    _k = (2.55 + 0.55) / _dn.distance(Point(_DX, _DZ)); _DX, _DZ = round(_dn.x + (_DX - _dn.x) * _k, 2), round(_dn.y + (_DZ - _dn.y) * _k, 2)
print('r5 round 5: SE drum at', _DX, _DZ)
_yd = YC + 0.06              # round 11: stands on the lowered walk (top YC+0.52 = the photo's back-projection height); was Y0-based (1.06 m tall)
def seat_drum(cx, cz, r, y0, y1, n=36, mat='granite'):
    """round 12: round granite seat: cylinder with a rounded (two-step bevel) top edge, so it reads as a drum, not a ledge"""
    rings = [(r, y1 - 0.07), (r - 0.012, y1 - 0.03), (r - 0.035, y1 - 0.008), (r - 0.07, y1)]
    R = lambda rr, y: [(cx + rr * math.cos(2 * math.pi * i / n), y, cz + rr * math.sin(2 * math.pi * i / n)) for i in range(n)]
    lo = R(r, y0)
    for k in range(len(rings) + 0):
        A = lo if k == 0 else R(*rings[k - 1]); Bt = R(*rings[k]) if k < len(rings) else None
        if Bt is None: break
        for i in range(n):
            j = (i + 1) % n; u0, u1 = i / n * 6.0, (i + 1) / n * 6.0
            add_quad(mat, A[j], A[i], Bt[i], Bt[j], (u1, A[j][1]), (u0, A[i][1]), (u0, Bt[i][1]), (u1, Bt[j][1]))
    top = [(cx + rings[-1][0] * math.cos(2 * math.pi * i / n), cz + rings[-1][0] * math.sin(2 * math.pi * i / n)) for i in range(n)]
    flat_poly(mat, Polygon(top), lambda x, z: y1, lambda x, z: (x * 0.66, -z * 0.66))
seat_drum(_DX, _DZ, 0.55, YC - 0.05, _yd + 0.48)   # top 2 cm above the planter cap next to it (no coplanar faces)
PL['circles'].append({'x': _DX, 'z': _DZ, 'r': 0.55, 'y0': min(0, _yd), 'y1': round(_yd + 0.48, 3)})
box('granite', 103.3, 73.9, 1.8, 0.55, gnat(73.9) - 0.02, gnat(73.9) + 0.45, math.atan2(FLT[1], FLT[0]))

# ------------------------------------------------------------------ logic data for the JS module
def ring_coll(ring, y0, y1, skip_building=None):
    pts = list(ring) + [ring[0]]
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        if skip_building and skip_building(a, b): continue
        coll([a, b], y0, y1)
on_hayden = lambda a, b: (a in ((91.7, 74.7), (61.3, 92.1), (58.5, 87.2), (82.0, 57.6))) and (b in ((91.7, 74.7), (61.3, 92.1), (58.5, 87.2), (82.0, 57.6), (82.6, 51.0)))
ring_coll(N_BED, YC, Y0 + 0.5, on_hayden)
ring_coll(KIDNEY, 0, Y0 + 0.4)
# r5 round 5 (W6): the ring was closed across both mouths of the raised path through the planter -> skip the edges the
# path (its own side walls / flight colliders keep the rest) crosses
_rp_open = LineString([RP(-1.5, 0, 0)] + list(RPATH)).buffer(RPATH_W / 2 - 0.05, cap_style='flat')
ring_coll(SE_BED, YC, Y0 + 0.6, lambda a, b: LineString([a, b]).intersects(_rp_open))
# sunken zone: retaining edges (only block a player standing below grade)
_s_land = DOOR_S - math.sqrt(SR0 ** 2 - (RAMP_O1 + 0.1 - _SC_O) ** 2)
coll([tuple(FP(RAMP_S0, RAMP_O1 + 0.1)), tuple(FP(_s_land, RAMP_O1 + 0.1))], YL, Y0 + 1.0)       # ramp west retaining wall + rail (r5: up to the landing)
coll([tuple(FP(RAMP_S0 - 0.6, 0.02)), tuple(FP(3.55, 0.02))], YL, 0.2)              # facade plinth below grade (r4: not across the doors)
for L_ in (L_SOUTH, NB3 + [NB3[0]], CDB + [CDB[0]]): coll(L_, YL, Y0 + 1.05)                                        # landing edges (retaining + rail)
# SE planter raised path: its walls are inside the SE_BED collider ring -> open the ring ends with walkables instead
PL['walk'].append({'kind': 'flat', 'p': [list(map(float, q)) for q in list(RP_MID.exterior.coords)[:-1]], 'y': YP})
for end in (0, 1):
    yb, n = RP_ENDS[end]
    for k in range(n):
        t0, t1 = (k / 3, (k + 1) / 3) if end == 0 else (RL - (k + 1) / 3, RL - k / 3)
        sg = RP_SEG[end]
        PL['walk'].append({'kind': 'flat', 'p': [list(RP(t0, -1, sg)), list(RP(t1, -1, sg)), list(RP(t1, 1, sg)), list(RP(t0, 1, sg))], 'y': round(yb + (k + 1) * RP_RISE[end], 3), 'pocket': end == 1})
    for o in (-1.0, 1.0):
        t0, t1 = (0, RP_T0) if end == 0 else (RP_T1, RL)
        coll([RP(t0, o * 0.9, RP_SEG[end]), RP(t1, o * 0.9, RP_SEG[end])], min(0, yb), YP + 1.0)
for o in (-1.0, 1.0):
    P_ = _offs(o)
    for a, b in zip(P_, P_[1:]): coll([a, b], YP - 0.1, Y0 + 0.62)
PL['circles'].append({'x': round(RP_DRUM[0], 2), 'z': round(RP_DRUM[1], 2), 'r': 0.45, 'y0': YC, 'y1': round(_ydr, 3)})
# r5 round 5 (W6): the west flight starts ~0.7 m inside the planter: a level approach at Y0 from the bed edge to its first
# riser (walkable + brick), so the bed's 0-height walkable no longer sits between the rose plaza and the step
_rp_app = Polygon([RP(-1.5, -1, 0), RP(0, -1, 0), RP(0, 1, 0), RP(-1.5, 1, 0)]).intersection(Polygon(SE_BED).buffer(0.05))
if not _rp_app.is_empty:
    PL['walk'].append({'kind': 'flat', 'p': [list(map(lambda v: round(float(v), 3), q)) for q in list(_rp_app.exterior.coords)[:-1]], 'y': Y0})
    flat_poly('pave', _rp_app, lambda x, z: Y0 + 0.004)
# beds facing the lowered walk: block a player standing below (skipped for players on the rose-level paving)
ring_coll(ISLAND, YC, Y0 + 0.2)
PL['rpath'] = {'p': [list(map(float, q)) for q in RPATH], 'w': RPATH_W}
# sunk zone for the JS height override + depth cap (outline incl. a small margin for the cap)
PL['sunk'] = {'poly': [list(map(lambda v: round(v, 3), q)) for q in list(SUNK.exterior.coords)[:-1]],
              'stair': {'c': SC, 'r0': SR0, 'r1': SR1, 'a0': SA0, 'a1': SA1, 'n': 6},
              'ramp': {'o': list(FL0), 't': list(FLT), 'n': list(FLN), 's0': RAMP_S0, 's1': RAMP_S1, 'o0': RAMP_O0 - 0.15, 'o1': RAMP_O1 + 0.15, 'down': True, 'flat': False},
              'path': [], 'pathW': 0.6}
PL['beds'] = {k: [list(map(lambda v: round(v, 3), q)) for q in list(v.exterior.coords)[:-1]] for k, v in beds.items()}
rr = lambda ring: [[round(x, 3), round(z, 3)] for x, z in list(ring)[:-1]]
PL['area'] = rr(area.exterior.coords)
PL['snellCut'] = [rr(g.exterior.coords) for g in getattr(SNELL_CUT, 'geoms', [SNELL_CUT])]
PL['snellTaper'] = SN_TAPER
_pk = POCKET.union(STAIR2).buffer(0.01).buffer(-0.01)
PL['pocket'] = {'polys': [{'o': rr(g.exterior.coords), 'h': [rr(h.coords) for h in g.interiors]} for g in getattr(_pk, 'geoms', [_pk]) if g.area > 0.5],
                'yc': YC, 'band': [BAND_Z0, BAND_Z1], 'ntip': {'poly': rr(NTIP.buffer(0.02).exterior.coords), 'y': Y0},
                'corr': {'o': list(SN_O), 'u': list(SN_U), 'u0': CORR_U0, 'u1': CORR_U1, 'poly': rr(CORRP.buffer(0.02).exterior.coords)},
                'rn': {'ramp': RN_RAMP, 'path': [list(q) for q in RN_PATH], 'poly': rr(RNP.buffer(0.02).exterior.coords) if isinstance(RNP, Polygon) else rr(max(RNP.geoms, key=lambda g: g.area).buffer(0.02).exterior.coords)},
                'stair': {'x0': ST2_X0, 'x1': ST2_X1, 'run': RUN2, 'rise': RISE2, 'poly': rr(STAIR2.exterior.coords)}}
# keep-outs over the whole paved court (streetscape scatter), as hole-free pieces so the flagged beds stay plantable
def holefree(g, out):
    for q in getattr(g, 'geoms', [g]):
        if not isinstance(q, Polygon) or q.area < 0.3: continue
        if not q.interiors: out.append(q); continue
        hx = q.interiors[0].centroid.x; x0, z0, x1, z1 = q.bounds
        for half in (Polygon([(x0 - 1, z0 - 1), (hx, z0 - 1), (hx, z1 + 1), (x0 - 1, z1 + 1)]), Polygon([(hx, z0 - 1), (x1 + 1, z0 - 1), (x1 + 1, z1 + 1), (hx, z1 + 1)])):
            holefree(q.intersection(half), out)
_ko = []; holefree(area.difference(bedU.buffer(0.05)), _ko)
PL['keepOutPave'] = [rr(q.simplify(0.05).exterior.coords) for q in _ko]
PL['rose'] = {'c': ROSE_C, 'r': ROSE_R}
PL['hiddenGrass'] = [[69.4, 105.0], [72.2, 87.2], [90.4, 108.6]]   # OSM landuse=grass centroids drawn by the legacy ground
os.makedirs(os.path.dirname(PLAN), exist_ok=True)
PL['capExtra'] = [rr(ISLAND + [ISLAND[0]]), rr(SE_BED + [SE_BED[0]]), rr(N_BED + [N_BED[0]]), rr(HB + [HB[0]]), rr(CDB + [CDB[0]])]   # beds whose soil dips below campus grade
json.dump(PL, open(PLAN, 'w'), separators=(',', ':'))

# ------------------------------------------------------------------ textures (procedural)
os.makedirs(TEX, exist_ok=True)
def tex_pave():   # red / charcoal clay pavers, running bond 0.2 x 0.1 m; 1024 px = 4 m
    W = 1024; S = W / 4.0; im = Image.new('RGB', (W, W), (120, 110, 100)); d = ImageDraw.Draw(im); r = random.Random(7)
    pal = [(140, 62, 50), (128, 55, 45), (150, 72, 58), (112, 50, 42), (96, 46, 42), (70, 62, 62), (84, 72, 70), (158, 82, 66)]
    bw, bh, j = 0.2 * S, 0.1 * S, max(1, int(0.008 * S))
    for row in range(int(W / bh) + 1):
        off = (row % 2) * bw / 2
        for c in range(-1, int(W / bw) + 2):
            x0, y0 = c * bw + off, row * bh
            col = r.choice(pal); v = r.uniform(0.88, 1.1)
            col = tuple(int(min(255, ch * v)) for ch in col)
            d.rectangle([x0 + j, y0 + j, x0 + bw - j, y0 + bh - j], fill=col)
    a = np.array(im).astype(float); a += np.random.default_rng(3).normal(0, 5, a.shape)
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(os.path.join(TEX, 'pave.jpg'), quality=88)
def tex_rose():   # small grey granite setts (~0.1 m) laid in concentric circles round the rose centre (snell-35/36)
    W = 2048; c = W / 2; S = c / ROSE_R                        # 1 cm / px
    yy, xx = np.mgrid[0:W, 0:W]; dx, dy = (xx - c) / S, (yy - c) / S; r = np.hypot(dx, dy); th = np.arctan2(dy, dx)
    SETT = 0.10
    ring = np.floor(r / SETT)
    nseg = np.maximum(4, np.round(2 * np.pi * (ring + 0.5)))   # ~0.1 m of arc per sett
    u = (th + np.pi) / (2 * np.pi) * nseg + np.mod(ring * 0.37, 1.0)   # offset per ring: joints never line up
    cell = np.floor(u)
    hsh = np.mod(np.sin(ring * 12.9898 + cell * 78.233) * 43758.5453, 1.0)
    hs2 = np.mod(np.sin(ring * 39.346 + cell * 11.135) * 24634.6345, 1.0)
    GREY = np.array([150, 149, 146], float)        # pale grey granite (snell-36)
    rt = 0.93 + 0.12 * np.mod(np.sin(ring * 3.17) * 917.3, 1.0)   # per-ring tone: the circles read even when mip-blurred
    base = GREY[None, None, :] * ((0.84 + 0.24 * hsh) * rt)[..., None]
    base[..., 2] += (hs2 - 0.5) * 10                          # some setts bluish, some warm grey (granite)
    base[..., 0] -= (hs2 - 0.5) * 6
    # granite speckle
    base += np.random.default_rng(3).normal(0, 9, (W, W, 1))
    # joints ~1 cm, darker grey; sett edges slightly rounded (darker rim)
    fr, fu = np.mod(r, SETT) / SETT, np.mod(u, 1.0)
    jr = (fr < 0.22); ju = (fu < 0.1 * (SETT / np.maximum(2 * np.pi * (ring + 0.5) * SETT / nseg, 0.05)))
    rim = (fr < 0.18) | (fr > 0.92)
    base[rim] *= 0.92
    base[ju] = base[ju] * 0.62 + 12
    base[jr] = base[jr] * 0.36 + 8                            # ring joints read strongest: concentric circles
    base[r < 0.3] = GREY * 0.95
    base[r > ROSE_R + 0.05] = GREY
    Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)).save(os.path.join(TEX, 'rose.jpg'), quality=90)
def tex_noise(fn, base, spots, size=512, blur=1.0, seed=1):
    rng = np.random.default_rng(seed); a = np.zeros((size, size, 3)); a[:] = base
    for col, n, rr in spots:
        for _ in range(n):
            x, y = rng.integers(0, size, 2); r = rng.uniform(rr * 0.5, rr)
            yy, xx = np.ogrid[-y:size - y, -x:size - x]; m = xx * xx + yy * yy <= r * r
            a[m] = col
    a += rng.normal(0, 7, a.shape)
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur)).save(os.path.join(TEX, fn), quality=85)
def tex_brickwall():   # red brick, running bond, 0.2 x 0.065 m; 512 px = 2 m x 1 m (v scaled 1:1 via us 0.5 / vs 1)
    W, H = 512, 512; im = Image.new('RGB', (W, H), (178, 168, 152)); d = ImageDraw.Draw(im); r = random.Random(9)
    sx, sy = W / 2.0, H / 1.0; bw, bh = 0.2 * sx, 0.065 * sy; j = 2
    pal = [(142, 70, 52), (130, 60, 46), (152, 78, 58), (120, 58, 46), (110, 52, 44)]
    for row in range(int(H / (bh + j)) + 1):
        off = (row % 2) * bw / 2
        for c in range(-1, int(W / bw) + 2):
            x0, y0 = c * bw + off, row * (bh + j)
            d.rectangle([x0 + j, y0 + j, x0 + bw - j, y0 + bh], fill=r.choice(pal))
    im.save(os.path.join(TEX, 'brickwall.jpg'), quality=88)
def tex_foliage():   # 2x2 atlas: liriope | yellow-green ; rhododendron | yew  (rows top->bottom in image = v high first)
    W = 1024; h = W // 2; out = Image.new('RGB', (W, W))
    def quad(base, spots, seed):
        rng = np.random.default_rng(seed); a = np.zeros((h, h, 3)); a[:] = base
        for col, n, rr in spots:
            for _ in range(n):
                x, y = rng.integers(0, h, 2); r = rng.uniform(rr * 0.5, rr)
                yy, xx = np.ogrid[-y:h - y, -x:h - x]; a[xx * xx + yy * yy <= r * r] = col
        a += rng.normal(0, 8, a.shape)
        return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    rh = quad((48, 72, 40), [((34, 52, 30), 900, 9), ((70, 98, 52), 700, 7), ((86, 112, 62), 250, 5)], 1)
    yw = quad((30, 48, 30), [((22, 36, 24), 1200, 6), ((44, 66, 40), 700, 5)], 2)
    li = quad((58, 84, 44), [((42, 64, 34), 1400, 4), ((84, 110, 58), 900, 3)], 3)
    ye = quad((128, 124, 58), [((104, 104, 46), 900, 7), ((154, 146, 70), 600, 6)], 4)
    # uv (0..0.5, 0.5..1) = image top-left (v up)
    out.paste(rh, (0, 0)); out.paste(yw, (h, 0)); out.paste(li, (0, h)); out.paste(ye, (h, h))
    out.save(os.path.join(TEX, 'foliage.jpg'), quality=85)
tex_pave(); tex_rose(); tex_brickwall(); tex_foliage()
tex_noise('granite.jpg', (184, 182, 176), [((150, 148, 144), 2600, 1.6), ((210, 208, 204), 1800, 1.4), ((96, 96, 96), 700, 1.0)], 512, 0.6, 11)
def tex_mulch():   # shredded red-brown bark chips with baked light / shadow edges (lumpy read), 1024 px = 1.5 m
    W = 1024; a = np.zeros((W, W, 3)); a[:] = (38, 24, 17); rng = np.random.default_rng(12)
    im = Image.fromarray(a.astype(np.uint8)); d = ImageDraw.Draw(im)
    pal = [(112, 62, 40), (96, 52, 34), (128, 76, 50), (82, 46, 30), (140, 92, 62), (70, 40, 28)]
    for _ in range(9000):
        x, y = rng.uniform(0, W, 2); L, w = rng.uniform(8, 26), rng.uniform(3, 8); t = rng.uniform(0, np.pi)
        c, s_ = np.cos(t), np.sin(t); col = np.array(pal[rng.integers(len(pal))]) * rng.uniform(0.8, 1.15)
        q = [(x - c * L - s_ * w, y - s_ * L + c * w), (x + c * L - s_ * w, y + s_ * L + c * w), (x + c * L + s_ * w, y + s_ * L - c * w), (x - c * L + s_ * w, y - s_ * L - c * w)]
        d.polygon([(px + 2, py + 3) for px, py in q], fill=(28, 18, 13))                       # shadow
        d.polygon(q, fill=tuple(int(v) for v in col))
        d.line([q[0], q[1]], fill=tuple(int(min(255, v * 1.3)) for v in col), width=1)           # lit edge
    a = np.asarray(im).astype(float) + rng.normal(0, 6, (W, W, 1))
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(os.path.join(TEX, 'mulch.jpg'), quality=88)
tex_mulch()
def tex_boulder():   # mottled grey / white granite: soft cloudy tone + dark mica and white feldspar specks
    W = 512; rng = np.random.default_rng(21); base = np.zeros((W, W)); 
    for sc, amp in ((64, 26), (16, 14), (4, 8)):
        n = rng.normal(0, 1, (W // sc + 2, W // sc + 2)); n = np.array(Image.fromarray(((n + 3) * 40).clip(0, 255).astype(np.uint8)).resize((W + 2 * sc, W + 2 * sc), Image.BICUBIC))[sc:sc + W, sc:sc + W]
        base += (n / 120.0 - 1.0) * amp
    a = np.zeros((W, W, 3)); a[:] = (170, 159, 143); a += base[..., None]          # round 9: warm grey granite (court-28 ~#9c958a)
    for col, n, rr in (((58, 54, 50), 5000, 1.6), ((190, 186, 176), 2200, 1.8), ((112, 102, 90), 3500, 1.5)):
        xs, ys = rng.integers(0, W, n), rng.integers(0, W, n)
        for x, y in zip(xs, ys):
            r_ = rng.uniform(0.5, rr); y0, y1, x0, x1 = max(0, int(y - r_)), min(W, int(y + r_) + 1), max(0, int(x - r_)), min(W, int(x + r_) + 1)
            a[y0:y1, x0:x1] = col
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6)).save(os.path.join(TEX, 'boulder.jpg'), quality=88)
tex_boulder()

os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(MATS, open(OUT, 'w'))
for q in PLANTS:
    if Polygon(ISLAND).contains(Point(q['x'], q['z'])): q['y'] = round(island_y(q['x'], q['z']) + 0.16 - (0.04 if q['t'] == 'shrub' else 0), 3)
    if Polygon(SE_BED).contains(Point(q['x'], q['z'])): q['y'] = round(se_soil(q['x'], q['z']) - (0.04 if q['t'] == 'shrub' else 0), 3)
# leaf colour (treekit leaf_tint): mid-dark olive evergreen with light jitter; one sun-yellowed rhododendron at the
# kidney planter's NE end (snell-36) and one in the north planter by the island walk (court-28)
OLIVE = (0.21, 0.26, 0.13)      # albedo; the court's shrubs are mostly seen on their shaded north side
for q in PLANTS:
    if q['t'] == 'shrub' and q['kind'] in ('rhodo', 'boxwood'): q['tint'] = [OLIVE, OLIVE, (0.29, 0.34, 0.18), (0.16, 0.2, 0.1)]
for tgt in ((71.5, 103.0), (88.0, 86.6)):
    qs = [q for q in PLANTS if q['t'] == 'shrub' and q['kind'] == 'rhodo']
    if qs:
        q = min(qs, key=lambda q: math.dist((q['x'], q['z']), tgt)); q['tint'] = [OLIVE, (0.4, 0.46, 0.25), (0.42, 0.42, 0.16), (0.48, 0.45, 0.17), (0.36, 0.38, 0.15)]
json.dump(PLANTS, open(os.path.join(os.path.dirname(OUT), 'plants.json'), 'w'))
print('plants', len(PLANTS), 'trees', sum(1 for q in PLANTS if q['t'] != 'shrub'))
tot = 0
for k, m in MATS.items():
    print(f'{k:12s} verts {len(m["v"]):6d} tris {len(m["f"]):6d}'); tot += len(m['f'])
print('total tris', tot, 'colliders', len(PL['colliders']), 'circles', len(PL['circles']))
