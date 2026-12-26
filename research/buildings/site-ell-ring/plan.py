"""Sunken ring round Ell Hall + Curry Student Center: WEST and SOUTH part (integration QA "ring", 2026-12-20).

Owner grade map (green loop = lower than its surroundings; red arrows = stairs going DOWN; blue = ramp down).
The EAST side (Curry east lane, ramp + dock stair) is site-curry-east (curryeast team, .agent/curryeast/grade.json).
This plan sinks the rest:
  * NW red arrow  = the mural stair at Ell's west end (9 risers x 0.16 m, owner photo 9). It used to climb to a raised
    landing and drop back to grade with a second flight; the map shows the corridor is the LOW side, so the landing is
    now grade (the Richards-Ell passage) and the stair goes DOWN into the ring. Ring depth D = 9 x 0.16 = 1.44 m.
  * west side: the Hayden / Blackman corridor, Hayden's court, the Curry west entrance court (incl. the court under
    the cantilever), the strip along the Curry addition's west face to the Snell roundabout (compass-rose plaza).
  * the two red arrows by the roundabout: two 9-riser granite stairs from the compass-rose plaza down into the ring
    (A on the west edge descending ENE, B at the SW bend descending NE).
  * south side: between the Curry addition / Curry SW stub and Snell Library's NW wing, then along Curry's SE face
    (sunken lawn + brick walk). The floor climbs back to 0 (4.5 %) towards Curry's E corner, so the join with the
    rail-side service road / curry-east drive (both at y = 0 by z ~ 62-103) is at grade.
The already accepted sunken stairwells (blackman-path.json: 4a Ell west wall 1.05 m, 4b link door 0.85 m) and the
Curry west forecourt (curry-forecourt.json, 0.85 m) are kept RELATIVE to the corridor: their generators
(gen_path.py / gen_path_curry.py) now add RING_Y (-D) to everything inside the ring.
Game coords: x east, z south, y up. This file is pure python (also imported by Blender)."""
import math, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(REPO, 'src/world/b/core/_site-ell-ring/plan.json')

NR, RISE, RUN = 9, 0.16, 0.33          # mural stair (photo 9) -> ring depth
D = NR * RISE                           # 1.44
RING_Y = -D

# ------------------------------------------------------------------ small vector helpers
def add(a, b, k=1.0): return (a[0] + b[0] * k, a[1] + b[1] * k)
def sub(a, b): return (a[0] - b[0], a[1] - b[1])
def unit(a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz) or 1e-9
    return (dx / L, dz / L)
def lerp(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
def r3(p): return [round(p[0], 3), round(p[1], 3)]

def inside(p, poly):
    x, z = p; c = False; n = len(poly)
    for i in range(n):
        ax, az = poly[i]; bx, bz = poly[i - 1]
        if (az > z) != (bz > z) and x < (bx - ax) * (z - az) / (bz - az) + ax: c = not c
    return c

def seg_d(p, a, b):
    ex, ez = b[0] - a[0], b[1] - a[1]; L2 = ex * ex + ez * ez or 1e-9
    t = max(0.0, min(1.0, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ez) / L2))
    return math.hypot(p[0] - a[0] - ex * t, p[1] - a[1] - ez * t)

def isect(p, d, a, b):
    """line p + d*s with segment line a-b -> point"""
    ex, ez = b[0] - a[0], b[1] - a[1]
    den = d[0] * ez - d[1] * ex
    s = ((a[0] - p[0]) * ez - (a[1] - p[1]) * ex) / den
    return (p[0] + d[0] * s, p[1] + d[1] * s)

class Frame:
    """origin o, unit a; across c = (-a_z, a_x) (flip -> negated)"""
    def __init__(s, o, a, flip=False):
        L = math.hypot(*a); s.o = o; s.a = (a[0] / L, a[1] / L); s.c = (-s.a[1], s.a[0])
        if flip: s.c = (-s.c[0], -s.c[1])
    def xz(s, u, t): return (s.o[0] + s.a[0] * u + s.c[0] * t, s.o[1] + s.a[1] * u + s.c[1] * t)

# ------------------------------------------------------------------ fixed geometry from the neighbours (read-only)
# mural stair frame (gen_path.py section 1): s up the stair (NNW), t east
S = Frame((68.7, 16.8), (67.1 - 68.7, 13.4 - 16.8))
S_TOP = (NR - 1) * RUN; HW = 2.2
# stairwell 4a (gen_path.py 4a) outline in frame S
SA, NRR, RUNR = -1.9, 6, 0.30; SL = SA + (NRR - 1) * RUNR; TE, TS0, TL0 = 5.12, 3.75, 2.5
# stairwell 4b (link door) frame
LF = Frame((59.9, 17.4), (62.3 - 59.9, 22.7 - 17.4), flip=True); U0, U1, VT = 2.75, 5.25, 4 * 0.30 + 1.3
ELL_W = [(67.4, 2.3), (76.6, 21.1)]
ELL_SW = (76.6, 21.1)
def _snap(p):
    E, Wp = (117.8, -1.2), (76.6, 21.1)
    tx, tz = Wp[0] - E[0], Wp[1] - E[1]; L2 = tx * tx + tz * tz
    t = ((p[0] - E[0]) * tx + (p[1] - E[1]) * tz) / L2
    return (E[0] + tx * t, E[1] + tz * t)
BW_NW, BW_SW = _snap((79.4, 19.6)), (102.3, 61.8)
# Blackman entrance vestibule (blackman-auditorium.js: v 25.6-30.1 on the west face, 2.3 m deep, door at y 0.15)
_BL = math.dist(BW_NW, BW_SW); _bu = unit(BW_NW, BW_SW); _bn = (-_bu[1], _bu[0])      # outward = WSW
assert _bn[0] < 0
VEST = [add(BW_NW, _bu, _BL * 25.6 / 48), add(BW_NW, _bu, _BL * 30.1 / 48)]
VEST = [VEST[0], add(VEST[0], _bn, 2.3), add(VEST[1], _bn, 2.3), VEST[1]]
HAYDEN = [(61.3, 92.1), (91.7, 74.7), (82.0, 57.6), (68.7, 65.1), (59.0, 47.9), (72.3, 40.4), (62.3, 22.7), (32.2, 39.0)]
# Curry (curry-student-center.js frame)
CO, CTU, CNV = (127.4, 113.5), (0.8813619, -0.47244174), (-0.47244174, -0.8813619)
def CW(u, v): return (CO[0] + CTU[0] * u + CNV[0] * v, CO[1] + CTU[1] * u + CNV[1] * v)
CURRY_SE = [CW(0, 0), CW(50.4, 0)]
PAV_W = [CW(-11.5, 41), CW(-11.5, 16.6)]
FORE = json.load(open(os.path.join(REPO, 'src/world/b/core/_site/curry-forecourt.json')))['pits'][0]['mask']
FORE = [tuple(p) for p in FORE]

# ------------------------------------------------------------------ ring floor (game y)
U_FLAT, U_ZERO = 12.0, 44.0            # along Curry's SE face from its SW corner: -D until U_FLAT, 0 at U_ZERO
def along_se(x, z): return (x - CO[0]) * CTU[0] + (z - CO[1]) * CTU[1]
def field(x, z):
    u = along_se(x, z)
    if u <= U_FLAT: return -D
    return -D * max(0.0, 1.0 - (u - U_FLAT) / (U_ZERO - U_FLAT))

# ------------------------------------------------------------------ stairs at the roundabout (red arrows)
def stair_on(fa, fb, into):
    """stair whose foot is the segment fa-fb (ring floor) and which climbs 2.64 m away from the ring (`into` = unit
    vector pointing into the ring = the descent direction)"""
    L = (NR - 1) * RUN
    ta, tb = add(fa, into, -L), add(fb, into, -L)
    return {'foot': [fa, fb], 'top': [ta, tb], 'dir': into, 'poly': [fa, ta, tb, fb]}

P_N0 = CW(-11.5, 41); P_S0 = CW(-11.5, 16.6)          # Curry addition west face (N, S end)
wdir = unit(P_N0, P_S0)                                 # SSE along the addition's west face
w_in = (wdir[1], -wdir[0])                              # ENE: into the ring (towards the addition)
assert w_in[0] > 0
OFF_W = 6.0
P_N = add(P_N0, w_in, -OFF_W); P_S = add(P_S0, w_in, -OFF_W)
# south edge: Curry SE face offset 9 m (SSW)
se_dir = unit(*CURRY_SE); se_out = (-se_dir[1], se_dir[0])
if se_out[1] < 0: se_out = (-se_out[0], -se_out[1])
S_E0 = add(CURRY_SE[0], se_out, 9.0); S_E1 = add(CURRY_SE[1], se_out, 9.0)
sdir = unit(P_S, S_E0)
# stair A on the west edge 3..7 m south of P_N, stair B on the SW bend
A = stair_on(add(P_N, wdir, 7.0), add(P_N, wdir, 3.0), w_in)
Wb, Sb = add(P_S, wdir, -2.2), add(P_S, sdir, 2.2)
bdir = unit(Wb, Sb); b_in = (bdir[1], -bdir[0])
if b_in[1] > 0: b_in = (-b_in[0], -b_in[1])            # NE (z decreasing)
B = stair_on(Sb, Wb, b_in)

# ------------------------------------------------------------------ the ring outline (mask)
# each vertex carries the type of the edge that STARTS at it:
#   bldg = building face (plinth from the floor up to grade), ret = retaining edge (wall + coping + railing at grade),
#   open = no wall (stair / stairwell walls exist, or the floor is at grade)
N1 = isect(S.xz(S_TOP, 0), S.c, (59.9, 17.4), (62.3, 22.7))
N2 = isect(S.xz(S_TOP, 0), S.c, *ELL_W)
T_W = S.xz(S_TOP, -3.0)                                  # west end of the (now grade-level) mural-stair landing
P4a = [S.xz(S_TOP, TL0), S.xz(SL, TL0), S.xz(SL, TS0), S.xz(SA, TS0), S.xz(SA, TE)]
E4a = isect(S.xz(SA, TE), S.c, *ELL_W)                  # Ell's wall at the stairwell's south edge
P4b = [LF.xz(U1, 0), LF.xz(U1, VT), LF.xz(U0, VT), LF.xz(U0, 0)]
# Curry forecourt notch: from the E1 face corner round the fan to the court
fi0 = FORE.index(min(FORE, key=lambda p: math.dist(p, (103.726, 64.467))))
fi1 = FORE.index(min(FORE, key=lambda p: math.dist(p, (108.356, 73.105))))
fore_walk = [FORE[(fi0 + k) % len(FORE)] for k in range(1, len(FORE) + 1)]
# FORE order: ..., (108.356,73.105) [fi1], (103.726,64.467) [fi0], (98.791,67.113), ..., (106.417,74.144)
fore_path = []
k = fi0
while True:
    fore_path.append(FORE[k])
    if k == fi1: break
    k = (k + 1) % len(FORE)
assert math.dist(fore_path[0], (103.726, 64.467)) < 0.01 and math.dist(fore_path[-1], (108.356, 73.105)) < 0.01

V = []
def v(p, kind): V.append((tuple(p), kind))
v(N1, 'ret'); v(T_W, 'open')
for p in P4a: v(p, 'open')
v(E4a, 'bldg'); v(ELL_SW, 'bldg'); v(BW_NW, 'bldg')
v(VEST[0], 'bldg'); v(VEST[1], 'bldg'); v(VEST[2], 'bldg'); v(VEST[3], 'bldg')
# terrain r1 (2026-12-24): the ring is cut back to the Hayden / Blackman CORRIDOR. South of the court's north edge the
# owner-approved Snell-Curry court (site-snell-curry-court r12) is the ground: it is lowered onto the terrain there
# (research/buildings/site-terrain/court_warp.py) instead of being clipped, so the edge to it is open (same level).
v((94.8, 48.0), 'open'); v((86.0, 48.0), 'open')
v((82.0, 57.6), 'bldg'); v((68.7, 65.1), 'bldg'); v((59.0, 47.9), 'bldg'); v((72.3, 40.4), 'bldg')
v((62.3, 22.7), 'bldg')
for p in P4b: v(p, 'open')
V[-1] = (V[-1][0], 'bldg')
MASK = [p for p, _ in V]
KIND = [k for _, k in V]
# the edge (102.3,61.8)->(103.726,64.467) is Curry E1's face (fore_path[0] starts at 103.726)
# (terrain r1: BW_SW is no longer on the mask; the court continues south of (94.8, 48))

# ------------------------------------------------------------------ sanity
def simple(poly):
    n = len(poly)
    def cross(o, a, b): return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    def inter(p1, p2, p3, p4):
        d1, d2, d3, d4 = cross(p3, p4, p1), cross(p3, p4, p2), cross(p1, p2, p3), cross(p1, p2, p4)
        return ((d1 > 1e-9 and d2 < -1e-9) or (d1 < -1e-9 and d2 > 1e-9)) and ((d3 > 1e-9 and d4 < -1e-9) or (d3 < -1e-9 and d4 > 1e-9))
    bad = []
    for i in range(n):
        for j in range(i + 2, n):
            if i == 0 and j == n - 1: continue
            if inter(poly[i], poly[(i + 1) % n], poly[j], poly[(j + 1) % n]): bad.append((i, j))
    return bad

def area2(poly): return sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))

def inward(i):
    """unit normal of mask edge i pointing INTO the ring"""
    a, b = MASK[i], MASK[(i + 1) % len(MASK)]
    d = unit(a, b); n = (-d[1], d[0])
    s = 1 if area2(MASK) > 0 else -1
    return (n[0] * s, n[1] * s)

# ------------------------------------------------------------------ stoops in front of doors on ring faces (door at grade)
def stoop(mid, n, u, width, top, land=1.2, run=0.30):
    """landing at `top` (door threshold) in front of a door at `mid` (n = outward unit, u = along the face), then steps
    down to the ring floor"""
    fy = field(*add(mid, n, land + 2.0))
    nr = max(1, round((top - fy) / 0.16)); rise = (top - fy) / nr
    L = land + (nr - 1) * run
    o, o2 = add(mid, u, -width / 2), add(mid, u, width / 2)
    poly = [o, o2, add(o2, n, L), add(o, n, L)]
    return {'poly': [r3(p) for p in poly], 'o': r3(mid), 'n': [round(n[0], 4), round(n[1], 4)], 'u': [round(u[0], 4), round(u[1], 4)],
            'w': width, 'land': land, 'run': run, 'rise': round(rise, 4), 'nr': nr, 'top': top, 'floor': round(fy, 3), 'L': round(L, 3)}

def face_stoop(fa, fb, s_mid, width, top, land=1.2, off=0.0):
    u = unit(fa, fb); n = (u[1], -u[0])
    mid = add(fa, u, s_mid)
    if not inside(add(mid, n, 0.5), MASK): n = (-n[0], -n[1])
    return stoop(add(mid, n, off), n, u, width, top, land)

STOOPS = [
    face_stoop(VEST[1], VEST[2], math.dist(VEST[1], VEST[2]) / 2, 3.4, 0.15),        # Blackman vestibule front door
    face_stoop(P_N0, P_S0, 13.4, 3.0, 0.15),                                          # Curry addition west door
    face_stoop(CW(0, 10.6), CW(0, 0), 4.6, 3.4, 0.15),                                # Curry SW stub door (v 6.0)
    face_stoop(CURRY_SE[0], CURRY_SE[1], 25.4, 3.4, 0.15),                            # Curry S door
]
# Curry court entrance box (curry-student-center.js, u = 7 face, v 40.9-44.9): its granite landing + 2 steps stop at
# grade 2.4 m out (u 4.6); a solid block fills under them and a flight continues down to the ring floor
COURT_BLOCK = [CW(4.6, 40.95), CW(7.0, 40.95), CW(7.0, 44.9), CW(4.6, 44.9)]
_cu = unit(CW(4.6, 40.95), CW(4.6, 44.9)); _cn = (-CTU[0], -CTU[1])
STOOPS.append(stoop(lerp(CW(4.6, 40.95), CW(4.6, 44.9), 0.5), _cn, _cu, 3.95, 0.15, land=0.3))
# terrain r1: only the Blackman vestibule stoop is in the (corridor-only) ring; the Curry doors face the Snell-Curry court
# (lowered by research/buildings/site-terrain/court_warp.py, which also builds the entrance-box flight) or stay at grade
STOOPS = STOOPS[:1]
COURT_BLOCK = []
# plinths not on the mask outline: building faces above the accepted stairwells / forecourt (their own walls stop at
# ring floor + 0.08): [a, b, gaps (along-face metre spans with the door / window), y0, y1]
PLINTHS = [
    [S.xz(SA, 5.166), S.xz(S_TOP, 5.166), [], -D, 0.0],
    [LF.xz(U0, 0), LF.xz(U1, 0), [[(U1 - U0) / 2 - 1.32, (U1 - U0) / 2 + 1.32]], -D, 0.0],
]
WINDOW_4A = [S.xz(-0.17, 5.166), S.xz(1.97, 5.166), -0.47, 0.0]      # strip over the 4a basement window (its frame top)

# ------------------------------------------------------------------ lawn panel on the south strip (sunken lawn)
LAWN = [add(CW(14.0, 0), se_out, 0.8), add(CW(43.0, 0), se_out, 0.8), add(CW(43.0, 0), se_out, 5.0), add(CW(14.0, 0), se_out, 5.0)]
# keep the S door stoop clear of the lawn: split it
LAWN_A = [add(CW(12.5, 0), se_out, 0.8), add(CW(22.6, 0), se_out, 0.8), add(CW(22.6, 0), se_out, 5.2), add(CW(12.5, 0), se_out, 5.2)]
LAWN_B = [add(CW(28.6, 0), se_out, 0.8), add(CW(44.0, 0), se_out, 0.8), add(CW(44.0, 0), se_out, 5.2), add(CW(28.6, 0), se_out, 5.2)]

# ------------------------------------------------------------------ trees: LiDAR crowns inside the ring -> ctx.siteTrees at the floor
def lidar():
    src = open(os.path.join(REPO, 'src/world/streetscape/greenery/data.js')).read()
    m = re.search(r'export const LIDAR = \[([^\]]*)\]', src)
    a = [int(x) for x in m.group(1).split(',') if x.strip()]
    return [(a[i] / 10, a[i + 1] / 10, a[i + 2] / 10, a[i + 3] / 10) for i in range(0, len(a), 4)]

WALK_LINES = [[(72.1, 24.2), (86.2, 50.4), (95.0, 68.8)]]      # corridor main walk (OSM footway) - trunks off it
BLDGS = [HAYDEN, [(67.4, 2.3), (108.3, -19.7), (117.8, -1.2), (76.6, 21.1)], [BW_NW, _snap((115.0, 0.5)), (138.1, 41.9), BW_SW],
         [CW(0, 0), CW(50.4, 0), CW(50.4, 46.5), (143.1, 39.2), CW(4.8, 57.4), BW_SW, CW(0, 41)],
         [CW(-4.4, 10.6), CW(0, 10.6), CW(0, 41), CW(-11.5, 41), CW(-11.5, 16.6), CW(-4.5, 16.6)], VEST]

def bld_d(p):
    best = 1e9
    for b in BLDGS:
        if inside(p, b): return -1
        for i in range(len(b)): best = min(best, seg_d(p, b[i], b[(i + 1) % len(b)]))
    return best

def trees():
    out = []
    SP = ['linden', 'honeylocust', 'londonplane', 'zelkova', 'oak', 'pinoak']
    blocked = [s['poly'] for s in STOOPS] + [A['poly'], B['poly']]
    for (x, z, h, d) in lidar():
        if d < 4 or not inside((x, z), MASK): continue
        p = (x, z)
        # trunk >= 1.6 m off walls, 1.4 m off the corridor walk centre, not on stairs / stoops
        for _ in range(8):
            moved = False
            for L in WALK_LINES:
                for i in range(len(L) - 1):
                    dd = seg_d(p, L[i], L[i + 1])
                    if dd < 1.4:
                        u = unit(L[i], L[i + 1]); n = (-u[1], u[0])
                        side = 1 if (p[0] - L[i][0]) * n[0] + (p[1] - L[i][1]) * n[1] >= 0 else -1
                        p = add(p, n, side * (1.5 - dd)); moved = True
            if not moved: break
        if bld_d(p) < 1.6 or not inside(p, MASK) or any(inside(p, q) for q in blocked): continue
        if any(math.dist(p, (t['x'], t['z'])) < max(3.0, d * 0.3) for t in out): continue
        hsh = (int(x * 10) * 73856093 ^ int(z * 10) * 19349663) & 0xffff
        out.append({'x': round(p[0], 2), 'z': round(p[1], 2), 'y': round(field(*p) + 0.02, 2), 'a': SP[hsh % len(SP)],
                    'h': round(min(h, 22), 1), 'd': round(min(d * 1.12, 20), 1)})
    return out

LAMPS = []          # black post-top lanterns (streetscape keeps out of the ring), along the corridor + south strip
for (s_, t_) in ((6.0, -3.6), (18.0, 3.4), (30.0, -3.4), (42.0, 3.3)):
    o, a = (72.1, 24.2), unit((72.1, 24.2), (95.0, 68.8)); c = (a[1], -a[0])     # t > 0 east
    LAMPS.append(add(add(o, a, s_), c, t_))
for f in (0.15, 0.55):
    LAMPS.append(add(lerp(S_E0, S_E1, f), se_out, -1.0))
LAMPS.append(add(lerp(P_N, P_S, 0.62), w_in, 0.8))
LAMPS = [p for p in LAMPS if inside(p, MASK)]       # terrain r1: corridor-only ring


def write():
    bad = simple(MASK)
    assert not bad, ('self-intersecting mask', bad)
    T = trees()
    plan = {
        'D': D, 'uFlat': U_FLAT, 'uZero': U_ZERO, 'co': list(CO), 'ctu': list(CTU),
        'mask': [r3(p) for p in MASK], 'kind': KIND,
        'stairs': [{'poly': [r3(p) for p in s['poly']], 'o': r3(s['foot'][0]), 'a': [round(s['dir'][0], 4) * -1, round(s['dir'][1], 4) * -1],
                    'rise': RISE, 'run': RUN, 'nr': NR} for s in ()],          # terrain r1: the roundabout stairs are gone with the court strips
        'stoops': STOOPS, 'block': [r3(p) for p in COURT_BLOCK], 'lawns': [],
        'trees': T, 'lamps': [r3(p) for p in LAMPS],
        'mural': {'o': r3(S.o), 'a': [round(S.a[0], 5), round(S.a[1], 5)], 'c': [round(S.c[0], 5), round(S.c[1], 5)], 'top': S_TOP, 'hw': HW},
        'railW': [r3(N1), r3(S.xz(S_TOP, -HW + 0.1))],
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(plan, open(OUT, 'w'), separators=(',', ':'))
    print('ring plan:', len(MASK), 'pts, area', round(abs(area2(MASK)) / 2), 'm2, trees', len(T), '->', OUT)
    return plan

if __name__ == '__main__':
    write()
