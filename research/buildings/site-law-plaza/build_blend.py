"""Builds assets/blender/westvillage/site-law-plaza.blend from scratch (School of Law plaza: deck, sunken courtyard,
clock tower seating, stairs / ramp, sculptures, furniture, School of Law pavilion, Stearns / Volpe entrances,
Huntington Ave mouth). Layout: lawplan.py (same numbers as the JS module's plan.json).
usage: blender -b --python research/buildings/site-law-plaza/build_blend.py -- assets/blender/westvillage/site-law-plaza.blend
Geometry is generated in game coordinates (x east, y up, z south) and converted to Blender (X = x, Y = -z, Z = y).
One merged mesh per material (draw calls = materials); courtyard interior meshes are named pit_* (never stencil-cut)."""
import bpy, bmesh, math, os, sys, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import lawplan as L
from lawplan import P, DECK, WALK, PLAT, PIT, SW, RISE

OUTBLEND = os.path.abspath(sys.argv[sys.argv.index('--') + 1]) if '--' in sys.argv else os.path.join(HERE, 'site-law-plaza.blend')
R = random.Random(7)

# ------------------------------------------------------------------ mesh accumulator (per material)
class MB:
    def __init__(s): s.v, s.f, s.uv = [], [], []
    def add(s, pts, uvs, want=None):
        """polygon (3 or 4 pts, game xyz) with per-corner uvs; flipped so its normal points along `want`"""
        if want is not None:
            a, b, c = pts[0], pts[1], pts[2]
            n = cross(sub(b, a), sub(c, a))
            if len(pts) == 4 and dot(n, n) < 1e-12: n = cross(sub(c, a), sub(pts[3], a))
            if dot(n, want) < 0: pts, uvs = pts[::-1], uvs[::-1]
        i0 = len(s.v); s.v += [tuple(p) for p in pts]; s.f.append(tuple(range(i0, i0 + len(pts)))); s.uv.append(list(uvs))

def sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def norm(a):
    l = math.sqrt(dot(a, a)) or 1; return (a[0] / l, a[1] / l, a[2] / l)

M = {}   # material name -> MB
PITM = {}
def mb(name, pit=False):
    D = PITM if pit else M
    if name not in D: D[name] = MB()
    return D[name]

ATL = 1024.0 / 2048.0   # atlas was drawn at 2048 and saved at 1024: rects below are in 2048 px
def cell(name):
    i = ['heart', 'arch', 'capsule', 'ball', 'U', 'ivy', 'clock', 'figure'].index(name)
    return ((i % 4) * 512, (i // 4) * 512, 512, 512)
def sign_rect(i): return (0, 1024 + i * 128, 2048, 128)
def sw_rect(i): return (i * 128 + 16, 1408 + 16, 96, 96)
def auv(rect, s, t):
    x, y, w, h = rect; return ((x + s * w) / 2048.0, 1 - (y + t * h) / 2048.0)

# ------------------------------------------------------------------ primitives (game coords)
def uvm(p, axis='y', sc=1.0):
    if axis == 'y': return (p[0] / sc, -p[2] / sc)
    return (p[0] / sc, p[1] / sc)

def ear(poly):
    """ear clipping for a simple polygon [(x,z)] -> triangles (index triples)"""
    n = len(poly); idx = list(range(n))
    area = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n))
    sgn = 1 if area > 0 else -1
    tris, guard = [], 0
    def inside(p, a, b, c):
        def s(p1, p2, p3): return (p1[0] - p3[0]) * (p2[1] - p3[1]) - (p2[0] - p3[0]) * (p1[1] - p3[1])
        d1, d2, d3 = s(p, a, b), s(p, b, c), s(p, c, a)
        return not ((d1 < 0 or d2 < 0 or d3 < 0) and (d1 > 0 or d2 > 0 or d3 > 0))
    while len(idx) > 3 and guard < 10000:
        guard += 1
        for k in range(len(idx)):
            i0, i1, i2 = idx[k - 1], idx[k], idx[(k + 1) % len(idx)]
            a, b, c = poly[i0], poly[i1], poly[i2]
            cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
            if cr * sgn <= 1e-9: continue
            if any(inside(poly[j], a, b, c) for j in idx if j not in (i0, i1, i2)): continue
            tris.append((i0, i1, i2)); idx.pop(k); break
        else:
            break
    if len(idx) == 3: tris.append(tuple(idx))
    return tris

def flat(mat, poly, y, sc=3.0, down=False, pit=False):
    m = mb(mat, pit)
    for (a, b, c) in ear(poly):
        pts = [(poly[i][0], y, poly[i][1]) for i in (a, b, c)]
        if mat == 'lp_conc':   # slab grid aligned with the plaza frame (Knowles / Stearns faces)
            uvs = [(((p[0] - L.O[0]) * L.U[0] + (p[2] - L.O[1]) * L.U[1]) / sc, -((p[0] - L.O[0]) * L.V[0] + (p[2] - L.O[1]) * L.V[1]) / sc) for p in pts]
        else: uvs = [(p[0] / sc, -p[2] / sc) for p in pts]
        m.add(pts, uvs, (0, -1 if down else 1, 0))

def wall(mat, a, b, y0, y1, out, sc=2.0, pit=False, uvrect=None):
    """vertical quad a->b (x,z) from y0 to y1, normal toward `out` (x,z)"""
    m = mb(mat, pit)
    L_ = math.hypot(b[0] - a[0], b[1] - a[1])
    pts = [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])]
    if uvrect: uvs = [auv(uvrect, 0, 1), auv(uvrect, 1, 1), auv(uvrect, 1, 0), auv(uvrect, 0, 0)]
    else: uvs = [(0, y0 / sc), (L_ / sc, y0 / sc), (L_ / sc, y1 / sc), (0, y1 / sc)]
    m.add(pts, uvs, (out[0], 0, out[1]))

def prism(mat, poly, y0, y1, top=True, sc=2.0, topmat=None, pit=False, bottom=False):
    n = len(poly)
    if y1 - y0 < 0.01:
        if top: flat(topmat or mat, poly, y1, sc, pit=pit)
        return
    area = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n))
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        dx, dz = b[0] - a[0], b[1] - a[1]
        o = (dz, -dx) if area > 0 else (-dz, dx)
        wall(mat, a, b, y0, y1, o, sc, pit)
    if top: flat(topmat or mat, poly, y1, sc, pit=pit)
    if bottom: flat(topmat or mat, poly, y0, sc, down=True, pit=pit)

def box(mat, c, size, yaw=0.0, pit=False, uvrect=None, faces='all'):
    """c = (x, y0, z) bottom centre; size = (sx along local x, sy, sz along local z); yaw = rotation about y (rad)"""
    sx, sy, sz = size; cs, sn = math.cos(yaw), math.sin(yaw)
    def T(lx, ly, lz): return (c[0] + lx * cs + lz * sn, c[1] + ly, c[2] - lx * sn + lz * cs)
    hx, hz = sx / 2, sz / 2
    corners = [T(-hx, 0, -hz), T(hx, 0, -hz), T(hx, 0, hz), T(-hx, 0, hz), T(-hx, sy, -hz), T(hx, sy, -hz), T(hx, sy, hz), T(-hx, sy, hz)]
    m = mb(mat, pit)
    F = {'top': ([4, 5, 6, 7], (0, 1, 0)), 'bot': ([0, 1, 2, 3], (0, -1, 0)),
         'n': ([0, 1, 5, 4], (sn * -1 * 0 - 0, 0, 0)), }
    def nrm(i):
        return [(0, 1, 0), (0, -1, 0), (-sn * 0 + cs * 0, 0, 0)][0]
    quads = [([4, 5, 6, 7], (0, 1, 0)), ([0, 1, 2, 3], (0, -1, 0)),
             ([0, 1, 5, 4], (-sn, 0, -cs)), ([3, 2, 6, 7], (sn, 0, cs)), ([0, 3, 7, 4], (-cs, 0, sn)), ([1, 2, 6, 5], (cs, 0, -sn))]
    for k, (ids, n) in enumerate(quads):
        if faces != 'all' and k == 1: continue
        pts = [corners[i] for i in ids]
        if uvrect: uvs = [auv(uvrect, 0, 1), auv(uvrect, 1, 1), auv(uvrect, 1, 0), auv(uvrect, 0, 0)]
        else:
            if k < 2: uvs = [(p[0] / 2, -p[2] / 2) for p in pts]
            else:
                L_ = sx if k < 4 else sz
                uvs = [(0, pts[0][1] / 2), (L_ / 2, pts[1][1] / 2), (L_ / 2, pts[2][1] / 2), (0, pts[3][1] / 2)]
        m.add(pts, uvs, n)

def beam(mat, a, b, w, pit=False):
    """square member of width w between 3D points a and b"""
    d = sub(b, a); L_ = math.sqrt(dot(d, d))
    if L_ < 1e-6: return
    t = norm(d)
    up = (0, 1, 0) if abs(t[1]) < 0.9 else (1, 0, 0)
    s1 = norm(cross(t, up)); s2 = norm(cross(t, s1))
    h = w / 2
    ring = lambda p: [tuple(p[i] + (s1[i] * x + s2[i] * y) * h for i in range(3)) for (x, y) in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    A, B = ring(a), ring(b); m = mb(mat, pit)
    for i in range(4):
        j = (i + 1) % 4
        mid = tuple((A[i][k] + A[j][k]) / 2 - a[k] for k in range(3))
        m.add([A[i], A[j], B[j], B[i]], [(0, 0), (w, 0), (w, L_), (0, L_)], mid)
    m.add(A, [(0, 0)] * 4, tuple(-x for x in t)); m.add(B, [(0, 0)] * 4, t)

def cyl(mat, cx, cz, r, y0, y1, n=20, caps=True, uvrect=None, a0=0.0, a1=2 * math.pi, pit=False, r1=None, bottom=False):
    r1 = r if r1 is None else r1
    m = mb(mat, pit)
    for i in range(n):
        t0, t1 = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n
        p = [(cx + r * math.cos(t0), y0, cz + r * math.sin(t0)), (cx + r * math.cos(t1), y0, cz + r * math.sin(t1)),
             (cx + r1 * math.cos(t1), y1, cz + r1 * math.sin(t1)), (cx + r1 * math.cos(t0), y1, cz + r1 * math.sin(t0))]
        if uvrect: uvs = [auv(uvrect, i / n, 1), auv(uvrect, (i + 1) / n, 1), auv(uvrect, (i + 1) / n, 0), auv(uvrect, i / n, 0)]
        else:
            cu = 2 * math.pi * r / 2
            uvs = [(cu * i / n, y0 / 2), (cu * (i + 1) / n, y0 / 2), (cu * (i + 1) / n, y1 / 2), (cu * i / n, y1 / 2)]
        tm = (t0 + t1) / 2
        m.add(p, uvs, (math.cos(tm), 0, math.sin(tm)))
    if caps:
        for (yy, rr, up) in ((y1, r1, 1), (y0, r, -1)):
            if up < 0 and not bottom: continue
            for i in range(n):
                t0, t1 = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n
                p = [(cx, yy, cz), (cx + rr * math.cos(t0), yy, cz + rr * math.sin(t0)), (cx + rr * math.cos(t1), yy, cz + rr * math.sin(t1))]
                uvs = [auv(uvrect, 0.5, 0.5)] * 3 if uvrect else [(q[0] / 2, -q[2] / 2) for q in p]
                m.add(p, uvs, (0, up, 0))

def sphere(mat, c, r, nu=16, nv=10, uvrect=None, vmin=0.0, vmax=1.0, sy=1.0, pit=False):
    m = mb(mat, pit)
    def S(i, j):
        th = 2 * math.pi * i / nu; ph = math.pi * (vmin + (vmax - vmin) * j / nv)
        return (c[0] + r * math.sin(ph) * math.cos(th), c[1] - r * sy * math.cos(ph), c[2] + r * math.sin(ph) * math.sin(th))
    for i in range(nu):
        for j in range(nv):
            p = [S(i, j), S(i + 1, j), S(i + 1, j + 1), S(i, j + 1)]
            if uvrect: uvs = [auv(uvrect, i / nu, 1 - j / nv), auv(uvrect, (i + 1) / nu, 1 - j / nv), auv(uvrect, (i + 1) / nu, 1 - (j + 1) / nv), auv(uvrect, i / nu, 1 - (j + 1) / nv)]
            else: uvs = [(i / nu, j / nv)] * 4
            ctr = tuple(sum(q[k] for q in p) / 4 - c[k] for k in range(3))
            if dot(sub(p[1], p[0]), sub(p[1], p[0])) < 1e-12: p, uvs = [p[0], p[2], p[3]], [uvs[0], uvs[2], uvs[3]]
            elif dot(sub(p[3], p[2]), sub(p[3], p[2])) < 1e-12: p, uvs = p[:3], uvs[:3]
            m.add(p, uvs, ctr)

def lump(mat, x, y, z, r, h, pit=False):
    """low shrub / hosta / boulder: squashed half sphere"""
    sphere(mat, (x, y, z), r, nu=7, nv=3, vmin=0.5, vmax=1.0, sy=h / r, pit=pit)

def rail(a, b, y_a, y_b, h=1.0, posts=1.6, pit=False):
    """black pipe rail from a to b (x,z) whose foot follows y_a -> y_b"""
    L_ = math.hypot(b[0] - a[0], b[1] - a[1])
    beam('lp_steel', (a[0], y_a + h, a[1]), (b[0], y_b + h, b[1]), 0.05, pit)
    n = max(1, int(L_ / posts))
    for i in range(n + 1):
        t = i / n; x, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t; y = y_a + (y_b - y_a) * t
        beam('lp_steel', (x, y, z), (x, y + h, z), 0.045, pit)

def picket(a, b, y, h=1.0):
    L_ = math.hypot(b[0] - a[0], b[1] - a[1])
    for yy in (y + 0.12, y + h - 0.05): beam('lp_steel', (a[0], yy, a[1]), (b[0], yy, b[1]), 0.035)
    n = max(1, int(L_ / 0.13))
    for i in range(n + 1):
        t = i / n; x, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
        beam('lp_steel', (x, y, z), (x, y + h, z), 0.022)
    for p in (a, b): beam('lp_steel', (p[0], y, p[1]), (p[0], y + h + 0.08, p[1]), 0.06)

def Puv(u, v): return P(u, v)
YAW_U = math.atan2(L.U[1], L.U[0])   # not used directly
def yaw_of(du, dv):
    """rotation about y so that local +x points along plaza direction (du, dv)"""
    x = du * L.U[0] + dv * L.V[0]; z = du * L.U[1] + dv * L.V[1]
    return math.atan2(-z, x)

# ================================================================== DECK
for piece in L.deck_pieces():
    flat('lp_conc', [P(*q) for q in piece], DECK, sc=3.0)
flat('lp_conc', [P(*q) for q in L.WALK_POLY], WALK, sc=3.0)
D = L.DECK_POLY; n = len(D)
for i in range(n):
    if i in (1, 2, 21, 22): continue
    a, b = P(*D[i]), P(*D[(i + 1) % n])
    cu = (D[i][0] + D[(i + 1) % n][0]) / 2; cv = (D[i][1] + D[(i + 1) % n][1]) / 2
    # outward = away from the deck centroid-ish (point (0, 15))
    ox, oz = P(cu, cv)[0] - P(5, 15)[0], P(cu, cv)[1] - P(5, 15)[1]
    dx, dz = b[0] - a[0], b[1] - a[1]
    o = (dz, -dx) if dz * ox - dx * oz > 0 else (-dz, dx)
    wall('lp_wall', a, b, 0.0 if i != 0 else WALK - 0.02, DECK, o)
# walk north lip (sidewalk -> walk) and walk sides are buildings
wall('lp_wall', P(-17.0, -28.0), P(0.5, -28.0), 0.0, WALK, (-L.V[0], -L.V[1]))

# deck-edge parapets with a pipe rail (drops): Kariotis light well, SW edge, east end north of the stairs
def parapet_run(pts_uv, h=0.6, t=0.3, rail_h=0.45):
    for i in range(len(pts_uv) - 1):
        a, b = pts_uv[i], pts_uv[i + 1]
        A, B = P(*a), P(*b)
        L_ = math.hypot(B[0] - A[0], B[1] - A[1])
        box('lp_wall', ((A[0] + B[0]) / 2, DECK, (A[1] + B[1]) / 2), (L_ + t * 0.5, h, t), math.atan2(-(B[1] - A[1]), B[0] - A[0]))
        beam('lp_steel', (A[0], DECK + h + rail_h, A[1]), (B[0], DECK + h + rail_h, B[1]), 0.05)
        beam('lp_steel', (A[0], DECK + h, A[1]), (A[0], DECK + h + rail_h, A[1]), 0.04)
def inset(pts, d):
    """move a polyline of plaza (u,v) points d metres toward the deck interior (approx: toward (5,15))"""
    out = []
    for (u, v) in pts:
        du, dv = 5 - u, 15 - v; l = math.hypot(du, dv); out.append((u + du / l * d, v + dv / l * d))
    return out
parapet_run(inset([D[7]] + L.KAR_ARC, 0.2))
A_, B_ = L.SW_A, L.SW_B
ta, tb = L.SW_STAIR_T
parapet_run(inset([A_, L.lerp(B_, A_, tb)], 0.2)); parapet_run(inset([L.lerp(B_, A_, ta), B_, (-47.6, 0.0)], 0.2))
parapet_run([(L.DECK_E - 0.2, 0.3), (L.DECK_E - 0.2, L.E_STAIR[1])])

# ================================================================== sunken courtyard
cu0, cv0, cu1, cv1 = L.COURT
C4 = [(cu0, cv0), (cu1, cv0), (cu1, cv1), (cu0, cv1)]
CX = [P(*q) for q in C4]
ctr = P((cu0 + cu1) / 2, (cv0 + cv1) / 2)
# parapet ring (outer = courtyard rim) + green-grey coping
T_ = L.PAR_T
inner = [(cu0 + T_, cv0 + T_), (cu1 - T_, cv0 + T_), (cu1 - T_, cv1 - T_), (cu0 + T_, cv1 - T_)]
IX = [P(*q) for q in inner]
for i in range(4):
    a, b = CX[i], CX[(i + 1) % 4]
    mid = ((a[0] + b[0]) / 2 - ctr[0], (a[1] + b[1]) / 2 - ctr[1])
    wall('lp_wall', a, b, DECK, DECK + L.PAR_H - 0.08, mid)
    ai, bi = IX[i], IX[(i + 1) % 4]
    wall('lp_wall', ai, bi, PIT, DECK + L.PAR_H - 0.08, (-mid[0], -mid[1]), pit=True)
cop_o = [P(*q) for q in [(cu0 - 0.05, cv0 - 0.05), (cu1 + 0.05, cv0 - 0.05), (cu1 + 0.05, cv1 + 0.05), (cu0 - 0.05, cv1 + 0.05)]]
for i in range(4):
    a, b, c, d = cop_o[i], cop_o[(i + 1) % 4], IX[(i + 1) % 4], IX[i]
    yy = DECK + L.PAR_H
    mb('lp_coping').add([(a[0], yy, a[1]), (b[0], yy, b[1]), (c[0], yy, c[1]), (d[0], yy, d[1])], [(0, 0), (1, 0), (1, 1), (0, 1)], (0, 1, 0))
    mid = ((a[0] + b[0]) / 2 - ctr[0], (a[1] + b[1]) / 2 - ctr[1])
    wall('lp_coping', a, b, yy - 0.08, yy, mid)
# floor (gravel) + paver cross + round stone bench ring + shrubs
G_ = [(cu0 + T_, cv0 + T_), (cu1 - T_, cv0 + T_), (cu1 - T_, cv1 - T_), (cu0 + T_, cv1 - T_)]
flat('lp_gravel', [P(*q) for q in G_], PIT, sc=2.0, pit=True)
# lower level: sloped copper glazing on the north (v0) and east (u1) sides, glass wall below; windows on S / W walls
GI = L.GLAZE_IN
def slope_side(a_uv, b_uv, inward_uv):
    a_top, b_top = P(*a_uv), P(*b_uv)
    a_bot = P(a_uv[0] + inward_uv[0] * GI, a_uv[1] + inward_uv[1] * GI); b_bot = P(b_uv[0] + inward_uv[0] * GI, b_uv[1] + inward_uv[1] * GI)
    yt, yb = DECK + 0.1, PIT + 2.9
    pts = [(a_top[0], yt, a_top[1]), (b_top[0], yt, b_top[1]), (b_bot[0], yb, b_bot[1]), (a_bot[0], yb, a_bot[1])]
    mb('glass_lp_copper', True).add(pts, [(0, 0), (1, 0), (1, 1), (0, 1)], (ctr[0] - a_top[0], 3.0, ctr[1] - a_top[1]))
    Lr = math.hypot(b_top[0] - a_top[0], b_top[1] - a_top[1]); nmul = int(Lr / 1.6)
    for k in range(nmul + 1):
        t = k / nmul
        p0 = (a_top[0] + (b_top[0] - a_top[0]) * t, yt + 0.03, a_top[1] + (b_top[1] - a_top[1]) * t)
        p1 = (a_bot[0] + (b_bot[0] - a_bot[0]) * t, yb + 0.03, a_bot[1] + (b_bot[1] - a_bot[1]) * t)
        beam('lp_steel', p0, p1, 0.07, pit=True)
    beam('lp_steel', (a_bot[0], yb, a_bot[1]), (b_bot[0], yb, b_bot[1]), 0.12, pit=True)
    # glass wall below the slope
    pts = [(a_bot[0], PIT, a_bot[1]), (b_bot[0], PIT, b_bot[1]), (b_bot[0], yb, b_bot[1]), (a_bot[0], yb, a_bot[1])]
    mb('glass_lp_dark', True).add(pts, [(0, 0), (1, 0), (1, 1), (0, 1)], (ctr[0] - a_bot[0], 0, ctr[1] - a_bot[1]))
    for k in range(nmul * 2 + 1):
        t = k / (nmul * 2)
        q = (a_bot[0] + (b_bot[0] - a_bot[0]) * t, a_bot[1] + (b_bot[1] - a_bot[1]) * t)
        beam('lp_steel', (q[0], PIT, q[1]), (q[0], yb, q[1]), 0.06, pit=True)
# north side: from (u0+T, v0+T) to (u1-T, v0+T), inward +v ; east side: (u1-T, v0+T) -> (u1-T, v1-T), inward -u
slope_side((cu0 + T_, cv0 + T_), (cu1 - T_ - GI, cv0 + T_), (0, 1))
slope_side((cu1 - T_, cv0 + T_ + GI), (cu1 - T_, cv1 - T_), (-1, 0))
# corner piece (NE): a small flat glazed roof
cpts = [P(cu1 - T_ - GI, cv0 + T_), P(cu1 - T_, cv0 + T_), P(cu1 - T_, cv0 + T_ + GI), P(cu1 - T_ - GI, cv0 + T_ + GI)]
flat('glass_lp_copper', cpts, PIT + 2.9, pit=True)
# S and W walls: lower-level window band
for (a_uv, b_uv, o) in [((cu0 + T_, cv1 - T_ - 0.02), (cu1 - T_ - GI, cv1 - T_ - 0.02), (0, -1)), ((cu0 + T_ + 0.02, cv0 + T_ + GI), (cu0 + T_ + 0.02, cv1 - T_), (1, 0))]:
    A2, B2 = P(*a_uv), P(*b_uv)
    ox = o[0] * L.U[0] + o[1] * L.V[0]; oz = o[0] * L.U[1] + o[1] * L.V[1]
    Lw = math.hypot(B2[0] - A2[0], B2[1] - A2[1]); nw = int(Lw / 2.2)
    for k in range(nw):
        t0, t1 = (k + 0.12) / nw, (k + 0.88) / nw
        a = (A2[0] + (B2[0] - A2[0]) * t0, A2[1] + (B2[1] - A2[1]) * t0); b = (A2[0] + (B2[0] - A2[0]) * t1, A2[1] + (B2[1] - A2[1]) * t1)
        wall('glass_lp_dark', a, b, PIT + 0.4, PIT + 2.6, (ox, oz), pit=True)
# floor furniture: paver cross paths, round bench ring, shrubs, boulders
mcu, mcv = (cu0 + cu1 - GI) / 2 + 0.5, (cv0 + cv1 + GI) / 2 + 0.3
flat('lp_conc', [P(*q) for q in L.rect(cu0 + T_, mcv - 0.7, cu1 - T_ - GI, mcv + 0.7)], PIT + 0.02, pit=True)
flat('lp_conc', [P(*q) for q in L.rect(mcu - 0.7, cv0 + T_ + GI, mcu + 0.7, cv1 - T_)], PIT + 0.02, pit=True)
cx_, cz_ = P(mcu, mcv)
for k in range(10):
    a0 = k * 2 * math.pi / 10 + 0.1; a1 = a0 + 2 * math.pi / 10 - 0.25
    cyl('lp_wall', cx_, cz_, 2.4, PIT, PIT + 0.45, n=4, a0=a0, a1=a1, pit=True)
for k in range(60):
    u = R.uniform(cu0 + T_ + 0.6, cu1 - T_ - GI - 0.4); v = R.uniform(cv0 + T_ + GI + 0.4, cv1 - T_ - 0.5)
    if abs(v - mcv) < 1.2 or abs(u - mcu) < 1.2 or math.hypot(u - mcu, v - mcv) < 3.0: continue
    x, z = P(u, v); lump('lp_plant', x, PIT, z, R.uniform(0.5, 1.0), R.uniform(0.5, 1.1), pit=True)

# ================================================================== clock tower + stepped seating pyramid
cu, cv = L.CLOCK_C
yaw_p = yaw_of(1, 0)
for i in range(L.PYR_TIERS):
    half = L.PYR_TOP + (L.PYR_TIERS - 1 - i) * L.PYR_TREAD
    x, z = P(cu, cv)
    box('lp_wall', (x, DECK, z), (2 * half, (i + 1) * L.PYR_RISE, 2 * half), yaw_p, faces='nobottom')
# loungers on the east / south tiers (green wood), seat at tier tops
for (side, offs) in [((1, 0), [-3.0, -1.2, 0.8, 2.6]), ((0, 1), [-2.0, 0.2, 2.4])]:
    for j, o in enumerate(offs):
        tier = j % 3
        half = L.PYR_TOP + (L.PYR_TIERS - 1 - tier) * L.PYR_TREAD
        y = DECK + (tier + 1) * L.PYR_RISE
        du, dv = side
        u_, v_ = cu + du * (half - 0.45) + (0 if du else o), cv + dv * (half - 0.45) + (o if du else 0)
        x, z = P(u_, v_)
        yw = yaw_of(du, dv)
        box('lp_wood', (x, y, z), (0.55, 0.12, 0.62), yw)
        # back rest leaning toward the tower, legs
        bx, bz = P(u_ - du * 0.42, v_ - dv * 0.42)
        box('lp_wood', (bx, y + 0.1, bz), (0.5, 0.55, 0.62), yw)
# rail up the east face of the pyramid
x0, z0 = P(cu + L.PYR_TOP + 3 * L.PYR_TREAD + 0.1, cv + 1.4); x1, z1 = P(cu + L.PYR_TOP, cv + 1.4)
rail((x0, z0), (x1, z1), DECK, PLAT, h=0.95, posts=1.4)
# clock tower: black steel "house" frame with a clock box
S_ = 2.7; H1 = 7.2; APEX = 11.6
def TP(du, dv, y):
    x, z = P(cu + du, cv + dv); return (x, PLAT + y, z)
cs4 = [(-S_, -S_), (S_, -S_), (S_, S_), (-S_, S_)]
for (du, dv) in cs4:
    beam('lp_steel', TP(du, dv, 0), TP(du, dv, H1), 0.2)
    beam('lp_steel', TP(du, dv, H1), TP(0, 0, APEX), 0.12)
    box('lp_wall', (TP(du, dv, 0)[0], PLAT, TP(du, dv, 0)[2]), (0.45, 0.25, 0.45), yaw_p)
for yy in (0.25, 2.6, 4.9, H1):
    for i in range(4):
        a, b = cs4[i], cs4[(i + 1) % 4]
        beam('lp_steel', TP(a[0], a[1], yy), TP(b[0], b[1], yy), 0.12)
# diagonal braces on two faces, gable-ish sub frame (inner octagon) and clock box
for i in range(4):
    a, b = cs4[i], cs4[(i + 1) % 4]
    beam('lp_steel', TP(a[0], a[1], 2.6), TP(b[0], b[1], 4.9), 0.09)
oc = [(1.8 * math.cos(k * math.pi / 4 + math.pi / 8), 1.8 * math.sin(k * math.pi / 4 + math.pi / 8)) for k in range(8)]
for yy in (2.6, 5.2):
    for k in range(8): beam('lp_steel', TP(oc[k][0], oc[k][1], yy), TP(oc[(k + 1) % 8][0], oc[(k + 1) % 8][1], yy), 0.08)
for k in range(8): beam('lp_steel', TP(oc[k][0], oc[k][1], 2.6), TP(oc[k][0], oc[k][1], 5.2), 0.08)
BX = 1.15
for k in range(4):
    a, b = [(-BX, -BX), (BX, -BX), (BX, BX), (-BX, BX)][k], [(-BX, -BX), (BX, -BX), (BX, BX), (-BX, BX)][(k + 1) % 4]
    for yy in (6.4, 8.8): beam('lp_steel', TP(a[0], a[1], yy), TP(b[0], b[1], yy), 0.12)
    beam('lp_steel', TP(a[0], a[1], 5.2), TP(a[0], a[1], 8.8), 0.12)
# clock faces on the 4 sides of the box (atlas clock cell)
for (du, dv) in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
    cxu, cxv = cu + du * (BX + 0.02), cv + dv * (BX + 0.02)
    x, z = P(cxu, cxv)
    ox, oz = du * L.U[0] + dv * L.V[0], du * L.U[1] + dv * L.V[1]
    tx, tz = -oz, ox
    y0 = PLAT + 7.6; r = 0.98; nseg = 20
    m = mb('lp_atlas')
    for kk in range(nseg):
        t0, t1 = 2 * math.pi * kk / nseg, 2 * math.pi * (kk + 1) / nseg
        p = [(x, y0, z), (x + tx * r * math.cos(t0), y0 + r * math.sin(t0), z + tz * r * math.cos(t0)), (x + tx * r * math.cos(t1), y0 + r * math.sin(t1), z + tz * r * math.cos(t1))]
        uvs = [auv(cell('clock'), 0.5, 0.5), auv(cell('clock'), 0.5 + 0.47 * math.cos(t0), 0.5 - 0.47 * math.sin(t0)), auv(cell('clock'), 0.5 + 0.47 * math.cos(t1), 0.5 - 0.47 * math.sin(t1))]
        m.add(p, uvs, (ox, 0, oz))
# finial mast
beam('lp_steel', TP(0, 0, APEX), TP(0, 0, APEX + 1.2), 0.07)

# ================================================================== stairs
def stairs(mat, top_a, top_b, down_uv, n, tread, y_top, rise=RISE, rails=(), y_floor=0.0):
    """flight: top edge top_a-top_b (plaza uv), descending along down_uv, n risers"""
    du, dv = down_uv
    for k in range(n):
        y = y_top - k * rise
        a = (top_a[0] + du * k * tread, top_a[1] + dv * k * tread); b = (top_b[0] + du * k * tread, top_b[1] + dv * k * tread)
        c = (b[0] + du * tread, b[1] + dv * tread); d = (a[0] + du * tread, a[1] + dv * tread)
        poly = [P(*a), P(*b), P(*c), P(*d)]
        prism(mat, poly, y_floor, y - rise, top=True, sc=1.0)
    for t in rails:
        a = (top_a[0] + (top_b[0] - top_a[0]) * t, top_a[1] + (top_b[1] - top_a[1]) * t)
        b = (a[0] + du * n * tread, a[1] + dv * n * tread)
        rail(P(*a), P(*b), y_top, y_top - n * rise, h=0.9, posts=1.2)
# walk -> deck (rising south), Huntington mouth, east (Forsyth), SW (Leon St level), passage (Dockser / Kariotis)
u0, u1, v0, v1 = L.WALK_STEP
stairs('lp_granite', (u0, v1), (u1, v1), (0, -1), 4, 0.3, DECK, rails=(0.02, 0.98), y_floor=WALK - 0.02)
u0, u1, v0, v1 = L.HUNT_STEP
stairs('lp_granite', (u0, v1), (u1, v1), (0, -1), 4, 0.3, WALK, rails=(0.03, 0.97))
eu, ev0, ev1 = L.E_STAIR
stairs('lp_granite', (eu, ev0), (eu, ev1), (1, 0), 8, L.E_TREAD, DECK, rails=(0.02, 0.5, 0.98))
pa, pb = L.lerp(L.SW_B, L.SW_A, ta), L.lerp(L.SW_B, L.SW_A, tb)
eu_, ev_ = L.SW_A[0] - L.SW_B[0], L.SW_A[1] - L.SW_B[1]; ll = math.hypot(eu_, ev_)
nu, nv = -ev_ / ll, eu_ / ll
if nu > 0: nu, nv = -nu, -nv
stairs('lp_granite', pa, pb, (nu, nv), L.N_SW, L.SW_TREAD, DECK, rails=(0.02, 0.33, 0.66, 0.98))
stairs('lp_granite', (0.6, 34.4), (6.6, 34.4), (0, 1), L.N_SW, 0.3, DECK, rails=(0.04, 0.96))
# Stearns entrance: landing + steps down to the walk, rails, door, sign band
lu0, lv0, lu1, lv1 = L.STEARNS_LAND
prism('lp_granite', [P(*q) for q in L.rect(lu0, lv0, lu1, lv1)], WALK - 0.02, L.STEARNS_Y, sc=1.0)
stairs('lp_granite', (L.STEARNS_STEP[0], lv0), (L.STEARNS_STEP[0], lv1), (1, 0), 6, 0.3, L.STEARNS_Y, rails=(0.05, 0.38, 0.62, 0.95), y_floor=WALK - 0.02)
sx0 = -16.97
wall('glass_lp_dark', P(sx0, -21.2), P(sx0, -17.8), L.STEARNS_Y, L.STEARNS_Y + 2.7, (L.U[0], L.U[1]))
box('lp_lime', (P(sx0 + 0.15, -19.5)[0], L.STEARNS_Y + 2.7, P(sx0 + 0.15, -19.5)[1]), (0.3, 1.5, 7.5), yaw_of(1, 0))
wall('lp_atlas', P(sx0 + 0.31, -16.7), P(sx0 + 0.31, -22.3), L.STEARNS_Y + 3.15, L.STEARNS_Y + 3.65, (L.U[0], L.U[1]), uvrect=sign_rect(1))

# ================================================================== ramp along Dockser + hosta bed with zig-zag bench
r0, r1 = L.RAMP_U
def rp(u, off): return P(u, L.dock_v(u) - off)
N_R = 24
for k in range(N_R):
    ua, ub = r0 + (r1 - r0) * k / N_R, r0 + (r1 - r0) * (k + 1) / N_R
    ya, yb = DECK + (SW - DECK) * k / N_R, DECK + (SW - DECK) * (k + 1) / N_R
    a, b, c, d = rp(ua, L.RAMP_W), rp(ub, L.RAMP_W), rp(ub, 0.05), rp(ua, 0.05)
    mb('lp_conc').add([(a[0], ya, a[1]), (b[0], yb, b[1]), (c[0], yb, c[1]), (d[0], ya, d[1])], [(a[0] / 3, -a[1] / 3), (b[0] / 3, -b[1] / 3), (c[0] / 3, -c[1] / 3), (d[0] / 3, -d[1] / 3)], (0, 1, 0))
# ramp rails (wall-mounted on Dockser, freestanding on the bed side below the bed top)
rail(rp(r0 + 2, 0.15), rp(r1, 0.15), DECK + (SW - DECK) * 2 / (r1 - r0), SW, h=0.9, posts=3.0)
rail(rp(r1 - 9, L.RAMP_W - 0.1), rp(r1, L.RAMP_W - 0.1), DECK + (SW - DECK) * (r1 - 9 - r0) / (r1 - r0), SW, h=0.9, posts=1.5)
bed_poly_uv = [L.BED_S1, L.BED_S0, (L.DECK_E, L.dock_v(L.DECK_E) - L.RAMP_W), (L.BED_S1[0], L.dock_v(L.BED_S1[0]) - L.RAMP_W)]
BTOP = DECK + 0.45
prism('lp_wall', [P(*q) for q in bed_poly_uv], 0.0, BTOP, top=False)
flat('lp_soil', [P(*q) for q in bed_poly_uv], BTOP - 0.05, sc=2.0)
for k in range(110):
    t, s = R.random(), R.uniform(0.15, 0.85)
    a = L.lerp(bed_poly_uv[0], bed_poly_uv[1], t); b = L.lerp(bed_poly_uv[3], bed_poly_uv[2], t)
    u, v = L.lerp(a, b, s); x, z = P(u, v)
    lump('lp_hosta', x, BTOP - 0.05, z, R.uniform(0.35, 0.6), R.uniform(0.3, 0.5))
# zig-zag bench along the bed's north face: planks alternately 0.1 / 0.75 m off the wall
bu0, bu1 = L.BENCH_U
nz = int((bu1 - bu0) / 1.3)
pts = []
def bed_v(u): return L.BED_S1[1] + (u - L.BED_S1[0]) * (L.BED_S0[1] - L.BED_S1[1]) / (L.BED_S0[0] - L.BED_S1[0])
for k in range(nz + 1):
    u = bu0 + (bu1 - bu0) * k / nz; v = bed_v(u); off = 0.1 if k % 2 == 0 else 0.8
    pts.append(P(u, v - off))
for k in range(nz):
    a, b = pts[k], pts[k + 1]
    Lk = math.hypot(b[0] - a[0], b[1] - a[1])
    yw = math.atan2(-(b[1] - a[1]), b[0] - a[0])
    box('lp_wood', ((a[0] + b[0]) / 2, DECK + 0.3, (a[1] + b[1]) / 2), (Lk + 0.1, 0.16, 0.55), yw)
    box('lp_wood', ((a[0] + b[0]) / 2, DECK, (a[1] + b[1]) / 2), (Lk * 0.6, 0.3, 0.4), yw)

# ================================================================== drums (skylights), heart, ivy column
for d in L.DRUMS:
    x, z = P(*d['c']); y = DECK
    if d.get('base'):
        cyl('lp_wall', x, z, d['base'], y, y + d['baseh'], n=28); y += d['baseh']
    cyl('lp_wall', x, z, d['r'], y, y + d['h'], n=28)
    sphere('glass_lp_dome', (x, y + d['h'], z), d['dome'], nu=20, nv=6, vmin=0.5, vmax=1.0, sy=0.75)
    cyl('lp_steel', x, z, d['dome'] + 0.08, y + d['h'], y + d['h'] + 0.06, n=20)
    if d.get('figure'):
        # painted figure facing the deck centre-ish: arc of the drum side, atlas 'figure'
        cyl('lp_atlas', x, z, d['r'] + 0.012, DECK + 0.05, DECK + d['h'] - 0.05, n=8, caps=False, uvrect=cell('figure'), a0=-0.2, a1=1.1)
# heart: puffy 2D heart outline lofted through depth, yellow / blue waves
hc = P(*L.HEART['c']); hb = L.HEART
cyl('lp_atlas', hc[0], hc[1], hb['base_r'], DECK, DECK + hb['base_h'], n=28, uvrect=sw_rect(2))
def heart_xy(t):
    x = 16 * math.sin(t) ** 3; y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
    return x / 17.0, (y + 17) / 29.0   # x in [-1,1], y in [0,1] (point at bottom)
hyaw = yaw_of(0.64, 0.77)
hs = hb['h']; hwid = hs * 0.62; hdep = 0.8
ny_, nt_ = 10, 40
grid = []
for j in range(ny_ + 1):
    w = -1 + 2 * j / ny_; s = math.sqrt(max(0.0, 1 - w * w)) ** 0.3
    row = []
    for i in range(nt_ + 1):
        t = 2 * math.pi * i / nt_; hx, hy = heart_xy(t)
        cxh, cyh = 0.0, 0.55
        lx, ly = cxh + (hx - cxh) * s, cyh + (hy - cyh) * s
        lz = w * hdep
        X = lx * hwid; Y = DECK + hb['base_h'] + 0.05 + ly * hs
        cs, sn = math.cos(hyaw), math.sin(hyaw)
        row.append((hc[0] + X * cs + lz * sn, Y, hc[1] - X * sn + lz * cs))
    grid.append(row)
cH = (hc[0], DECK + hb['base_h'] + 0.05 + 0.55 * hs, hc[1])
for j in range(ny_):
    for i in range(nt_):
        p = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]]
        uvs = [auv(cell('heart'), i / nt_, j / ny_), auv(cell('heart'), (i + 1) / nt_, j / ny_), auv(cell('heart'), (i + 1) / nt_, (j + 1) / ny_), auv(cell('heart'), i / nt_, (j + 1) / ny_)]
        ctrp = tuple(sum(q[k] for q in p) / 4 for k in range(3))
        mb('lp_atlas').add(p, uvs, sub(ctrp, cH))
for c in L.IVY:
    x, z = P(*c['c'])
    for k, (rr, hh) in enumerate([(1.95, 0.2), (1.6, 0.2), (1.25, 0.2)]):
        cyl('lp_wall', x, z, rr, DECK + 0.2 * k, DECK + 0.2 * (k + 1), n=28)
    y0 = DECK + 0.6
    cyl('lp_atlas', x, z, 0.85, y0, y0 + 3.0, n=24, caps=False, uvrect=cell('ivy'))
    cyl('lp_steel', x, z, 0.9, y0 + 3.0, y0 + 3.12, n=24)
    sphere('lp_steel', (x, y0 + 3.12, z), 0.82, nu=20, nv=4, vmin=0.5, vmax=1.0, sy=0.3)

# ================================================================== School of Law pavilion (Knowles south entrance)
pv = L.PAVILION
pu0, pu1, pv1, ph = pv['u0'], pv['u1'], pv['v1'], pv['h']
prism('lp_pink', [P(*q) for q in L.rect(pu0, -0.3, pu1, pv1)], DECK - 0.02, DECK + ph, sc=1.2)
# rustication grooves: thin darker bands
for yy in (DECK + 1.0, DECK + 2.0):
    box('lp_granite', (P((pu0 + pu1) / 2, pv1 + 0.005)[0], yy, P((pu0 + pu1) / 2, pv1 + 0.005)[1]), (pu1 - pu0 + 0.02, 0.04, 0.03), yaw_of(1, 0))
pm = (pu0 + pu1) / 2
fo = (L.V[0], L.V[1])
wall('glass_lp_dark', P(pm - 1.3, pv1 + 0.02), P(pm + 1.3, pv1 + 0.02), DECK, DECK + 2.7, fo)
wall('glass_lp_dark', P(pu0 + 0.5, pv1 + 0.02), P(pu1 - 0.5, pv1 + 0.02), DECK + 2.95, DECK + 3.75, fo)
for (a_, b_) in [((pu0 - 0.02, 0.4), (pu0 - 0.02, pv1 - 0.5))]:
    wall('glass_lp_dark', P(*a_), P(*b_), DECK + 2.95, DECK + 3.75, (-L.U[0], -L.U[1]))
    wall('glass_lp_dark', P(pu1 + 0.02, a_[1]), P(pu1 + 0.02, b_[1]), DECK + 2.95, DECK + 3.75, (L.U[0], L.U[1]))
wall('lp_atlas', P(pm - 2.3, pv1 + 0.03), P(pm + 2.3, pv1 + 0.03), DECK + 3.95, DECK + 4.35, fo, uvrect=(560, 1024, 928, 128))
for cu_ in pv['cols_u']:
    x, z = P(cu_, pv['cols_v'])
    cyl('lp_pink', x, z, 0.33, DECK, DECK + 4.0, n=16)
    box('lp_pink', (x, DECK + 4.0, z), (0.85, 0.35, 0.85), yaw_of(1, 0))
    box('lp_pink', (x, DECK, z), (0.8, 0.25, 0.8), yaw_of(1, 0))
# flagpoles + flags
for k, (fu, fv) in enumerate(L.FLAGS):
    x, z = P(fu, fv)
    cyl('lp_white', x, z, 0.08, DECK, DECK + 10.5, n=8, r1=0.05)
    sphere('lp_white', (x, DECK + 10.6, z), 0.1, nu=8, nv=4)
    box('lp_wall', (x, DECK, z), (0.6, 0.3, 0.6), yaw_of(1, 0))
    fx, fz = P(fu - 1.6, fv + 0.3)
    m = mb('lp_atlas'); y1, y0 = DECK + 10.4, DECK + 9.4
    rc = sw_rect([5, 9, 8][k])
    pts = [(x, y0, z), (fx, y0 - 0.2, fz), (fx, y1 - 0.15, fz), (x, y1, z)]
    m.add(pts, [auv(rc, 0, 1), auv(rc, 1, 1), auv(rc, 1, 0), auv(rc, 0, 0)], (L.V[0], 0, L.V[1]))
    m.add(pts[::-1], [auv(rc, 0, 0), auv(rc, 1, 0), auv(rc, 1, 1), auv(rc, 0, 1)])
# tensile canopy: 4 white posts, saddle membrane (both faces)
ca0, cb0, ca1, cb1 = L.CANOPY
corners = [(ca0, cb0, 4.6), (ca1, cb0, 3.4), (ca1, cb1, 4.6), (ca0, cb1, 3.4)]
for (u, v, h) in corners:
    x, z = P(u, v); cyl('lp_white', x, z, 0.12, DECK, DECK + h + 0.3, n=10)
NG = 10
def cpt(s, t):
    a = L.lerp(corners[0][:2], corners[1][:2], s); b = L.lerp(corners[3][:2], corners[2][:2], s); u, v = L.lerp(a, b, t)
    h0 = corners[0][2] * (1 - s) * (1 - t) + corners[1][2] * s * (1 - t) + corners[2][2] * s * t + corners[3][2] * (1 - s) * t
    sag = 0.5 * math.sin(math.pi * s) * math.sin(math.pi * t)
    x, z = P(u, v); return (x, DECK + h0 - sag, z)
for i in range(NG):
    for j in range(NG):
        p = [cpt(i / NG, j / NG), cpt((i + 1) / NG, j / NG), cpt((i + 1) / NG, (j + 1) / NG), cpt(i / NG, (j + 1) / NG)]
        uvs = [(0, 0), (1, 0), (1, 1), (0, 1)]
        mb('lp_white').add(p, uvs, (0, 1, 0)); mb('lp_white').add(p[::-1], uvs[::-1], (0, -1, 0))

# ================================================================== Volpe Hall portal (Knowles west face)
def kw_u(v): return 0.8 - (v + 28.2) * 0.02837
vv0, vv1 = L.VOLPE['v0'], L.VOLPE['v1']
vm = (vv0 + vv1) / 2; uf = kw_u(vm)
box('lp_lime', (P(uf - 0.2, vm)[0], WALK, P(uf - 0.2, vm)[1]), (0.4, 4.3, vv1 - vv0 + 1.2), yaw_of(1, 0))
wall('glass_lp_dark', P(uf - 0.41, vm - 0.9), P(uf - 0.41, vm + 0.9), WALK + 0.3, WALK + 2.9, (-L.U[0], -L.U[1]))
wall('lp_atlas', P(uf - 0.42, vm - 1.7), P(uf - 0.42, vm + 1.7), WALK + 3.25, WALK + 3.6, (-L.U[0], -L.U[1]), uvrect=(200, 1024 + 256, 1648, 128))
prism('lp_granite', [P(*q) for q in L.rect(-1.6, vv0 - 0.3, uf - 0.4, vv1 + 0.3)], WALK - 0.02, WALK + 0.3, sc=1.0)

# ================================================================== beds (Stearns boulders, Volpe hostas, Huntington mouth)
for (poly, top, kind) in L.BEDS:
    PP = [P(*q) for q in poly]
    y0 = {'stearns': WALK - 0.02, 'volpe': WALK - 0.02, 'volpe_n': WALK - 0.02}.get(kind, DECK - 0.02 if kind.startswith('deck') else 0.0)
    prism('lp_wall' if kind.startswith('deck') else 'lp_granite', PP, y0, top, top=False, sc=1.0)
    flat('lp_soil', PP, top - 0.06, sc=2.0)
    u0_, v0_ = poly[0]; u1_, v1_ = poly[2]
    dens = {'volpe_n': 2.2, 'deck_grass': 2.6, 'deck_shrub': 2.0, 'deck_maple': 1.6}.get(kind, 1.5)
    for k in range(int(abs((u1_ - u0_) * (v1_ - v0_)) * dens)):
        u, v = R.uniform(u0_ + 0.3, u1_ - 0.3), R.uniform(v0_ + 0.3, v1_ - 0.3); x, z = P(u, v)
        if kind in ('stearns', 'deck_shrub') and k % 5 == 0: lump('lp_wall', x, top - 0.06, z, R.uniform(0.35, 0.65), R.uniform(0.3, 0.55))
        elif kind == 'volpe_n': lump('lp_plant', x, top - 0.06, z, R.uniform(0.5, 0.9), R.uniform(0.5, 1.2))       # junipers
        elif kind == 'deck_grass': lump('lp_hosta' if k % 3 else 'lp_plant', x, top - 0.06, z, R.uniform(0.2, 0.35), R.uniform(0.5, 1.1))
        elif kind == 'deck_shrub': lump('lp_plant' if k % 2 else 'lp_hosta', x, top - 0.06, z, R.uniform(0.4, 0.75), R.uniform(0.35, 0.8))
        else: lump('lp_hosta' if kind in ('volpe', 'deck_maple') else 'lp_plant', x, top - 0.06, z, R.uniform(0.3, 0.6), R.uniform(0.3, 0.7))
# Huntington mouth: black picket fences around the outer sides of both beds
for (poly, top, kind) in L.BEDS:
    if not kind.startswith('hunt'): continue
    (u0_, v0_), (u1_, _), (_, v1_) = poly[0], poly[1], poly[2]
    pts_ = [(u0_, v1_), (u0_, v0_), (u1_, v0_), (u1_, v1_)] if kind == 'hunt_e' else [(u1_, v1_), (u1_, v0_), (u0_, v0_)]
    for i in range(len(pts_) - 1): picket(P(*pts_[i]), P(*pts_[i + 1]), SW, 1.0)
# law6: black picket fence along the walk side of the juniper strip north of the Volpe door
for (poly, top, kind) in L.BEDS:
    if kind != 'volpe_n': continue
    (u0_, v0_), (u1_, _), (_, v1_) = poly[0], poly[1], poly[2]
    picket(P(u0_ - 0.15, v0_ + 0.2), P(u0_ - 0.15, v1_ + 0.1), WALK, 0.95)
    picket(P(u0_ - 0.15, v1_ + 0.1), P(u1_ - 0.1, v1_ + 0.1), WALK, 0.95)

# ================================================================== walk sculptures (law6 / law7): stylised
au, av, _ = L.SCULPT['arch']
ac = P(au, av); ayaw = yaw_of(1, 0)
box('lp_atlas', (ac[0], WALK, ac[1]), (4.4, 0.18, 1.4), ayaw, uvrect=sw_rect(4))
RA, RT = 1.65, 0.42
na, nr = 18, 10
for i in range(na):
    for j in range(nr):
        def A(ii, jj):
            th = math.pi * ii / na; ph = 2 * math.pi * jj / nr
            rr = RA + RT * math.cos(ph)
            lx, ly, lz = rr * math.cos(th), 0.5 + RT + (RA - 0.5 + RT * 0) * 0 + rr * math.sin(th) * 1.05, RT * math.sin(ph)
            du_, dv_ = lx, lz
            x, z = P(au + du_, av + dv_); return (x, WALK + 0.18 + rr * math.sin(th) * 1.05, z)
        p = [A(i, j), A(i + 1, j), A(i + 1, j + 1), A(i, j + 1)]
        cc = A(i + 0.5, j + 0.5); th = math.pi * (i + 0.5) / na
        x0_, z0_ = P(au + RA * math.cos(th), av)
        mb('lp_atlas').add(p, [auv(cell('arch'), j / nr, i / na), auv(cell('arch'), (j + 1) / nr, i / na), auv(cell('arch'), (j + 1) / nr, (i + 1) / na), auv(cell('arch'), j / nr, (i + 1) / na)],
                            sub(cc, (x0_, WALK + 0.18 + RA * math.sin(th) * 1.05, z0_)))
for (du_, hh) in [(-RA, 0.3), (RA, 0.3)]:
    x, z = P(au + du_, av); cyl('lp_atlas', x, z, RT, WALK + 0.18, WALK + 0.5, n=12, uvrect=cell('arch'))
for (du_, yy) in [(-1.1, 1.55), (0.0, 2.15), (1.2, 1.45), (-1.9, 0.75), (1.95, 0.9)]:
    x, z = P(au + du_, av); sphere('lp_atlas', (x, WALK + 0.18 + yy + 0.25, z), 0.3, nu=10, nv=6, uvrect=sw_rect(0))
# capsule (orange / green) on a green ring
cu_, cv_ = L.SCULPT['capsule']; x, z = P(cu_, cv_)
cyl('lp_atlas', x, z, 0.6, WALK, WALK + 0.25, n=18, uvrect=sw_rect(11))
cyl('lp_atlas', x, z, 0.5, WALK + 0.25, WALK + 1.75, n=18, caps=False, uvrect=cell('capsule'))
sphere('lp_atlas', (x, WALK + 1.75, z), 0.5, nu=18, nv=5, vmin=0.5, vmax=1.0, uvrect=cell('capsule'))
sphere('lp_atlas', (x, WALK + 2.3, z), 0.12, nu=8, nv=4, uvrect=sw_rect(4))
# ball on lilac base
bu_, bv_ = L.SCULPT['ball']; x, z = P(bu_, bv_)
cyl('lp_atlas', x, z, 0.95, WALK, WALK + 0.35, n=24, uvrect=sw_rect(1))
sphere('lp_atlas', (x, WALK + 0.35 + 0.95, z), 1.0, nu=22, nv=12, uvrect=cell('ball'))
# pale green lollipop pole with two balls
pu_, pv_ = L.SCULPT['pole']; x, z = P(pu_, pv_)
cyl('lp_atlas', x, z, 0.5, WALK, WALK + 0.12, n=14, uvrect=sw_rect(3))
cyl('lp_atlas', x, z, 0.13, WALK + 0.12, WALK + 4.0, n=10, uvrect=sw_rect(3))
for du_ in (-0.35, 0.45):
    x2, z2 = P(pu_ + du_, pv_); sphere('lp_atlas', (x2, WALK + 4.1 + (0.25 if du_ > 0 else 0), z2), 0.42, nu=12, nv=8, uvrect=sw_rect(3))
# U sculpture (blue / orange spots) in the west Huntington bed
uu_, uv_ = L.SCULPT['U']
for du_ in (-0.45, 0.45):
    x, z = P(uu_ + du_, uv_); cyl('lp_atlas', x, z, 0.28, WALK + 0.4, WALK + 1.9, n=12, uvrect=cell('U'))
    sphere('lp_atlas', (x, WALK + 2.08, z), 0.2, nu=10, nv=6, uvrect=sw_rect(5))
x, z = P(uu_, uv_); box('lp_atlas', (x, WALK - 0.05, z), (1.2, 0.5, 0.56), yaw_of(1, 0), uvrect=cell('U'))

# ================================================================== furniture
for (u, v, yw, red) in L.PLANTERS:
    x, z = P(u, v); yr = yaw_of(1, 0) + math.radians(yw)
    for (dx_, dz_) in [(-0.5, -0.5), (0.5, -0.5), (0.5, 0.5), (-0.5, 0.5)]:
        cx2, cz2 = x + dx_ * math.cos(yr) + dz_ * math.sin(yr), z - dx_ * math.sin(yr) + dz_ * math.cos(yr)
        box('lp_steel', (cx2, DECK, cz2), (0.1, 0.12, 0.1), yr)
    box('lp_wood', (x, DECK + 0.12, z), (1.25, 0.75, 1.25), yr)
    flat('lp_soil', [(x + a * math.cos(yr) + b * math.sin(yr), z - a * math.sin(yr) + b * math.cos(yr)) for (a, b) in [(-0.55, -0.55), (0.55, -0.55), (0.55, 0.55), (-0.55, 0.55)]], DECK + 0.88)
    # attached bench on one side
    bx, bz = x + 1.05 * math.cos(yr), z - 1.05 * math.sin(yr)
    box('lp_wood', (bx, DECK + 0.12, bz), (0.85, 0.36, 1.25), yr)
def chair(x, z, yw):
    box('lp_chair', (x, DECK + 0.42, z), (0.46, 0.04, 0.44), yw)
    bx, bz = x - 0.22 * math.cos(yw), z + 0.22 * math.sin(yw)
    box('lp_chair', (bx, DECK + 0.45, bz), (0.04, 0.42, 0.44), yw)
    for (a, b) in [(-0.2, -0.19), (0.2, -0.19), (0.2, 0.19), (-0.2, 0.19)]:
        lx, lz = x + a * math.cos(yw) + b * math.sin(yw), z - a * math.sin(yw) + b * math.cos(yw)
        beam('lp_chair', (lx, DECK, lz), (lx, DECK + 0.42, lz), 0.03)
for (u, v, yw) in L.CHAIRS:
    x, z = P(u, v); chair(x, z, math.radians(yw))
for (u, v) in L.TABLES:
    x, z = P(u, v); cyl('lp_chair', x, z, 0.38, DECK + 0.72, DECK + 0.75, n=14); beam('lp_chair', (x, DECK, z), (x, DECK + 0.72, z), 0.05)
for b_ in L.BINS:
    u, v, kind = b_[:3]; yb_ = b_[3] if len(b_) > 3 else DECK
    x, z = P(u, v)
    if kind == 'compost': box('lp_turq', (x, yb_, z), (0.62, 1.25, 0.62), yaw_of(1, 0))
    else: box('lp_steel', (x, yb_, z), (0.66, 1.28, 0.66), yaw_of(1, 0))
# teal round picnic tables with four attached round seats (law6)
for (u, v, y) in L.PICNIC:
    x, z = P(u, v)
    cyl('lp_turq', x, z, 0.62, y + 0.72, y + 0.76, n=18)
    beam('lp_turq', (x, y, z), (x, y + 0.72, z), 0.09)
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2; sx, sz = x + 0.85 * math.cos(a), z + 0.85 * math.sin(a)
        cyl('lp_turq', sx, sz, 0.2, y + 0.42, y + 0.46, n=10)
        beam('lp_turq', (x, y + 0.05, z), (sx, y + 0.42, sz), 0.04)
for (u, v, yw) in L.SBENCH:
    x, z = P(u, v); cyl('lp_wall', x, z, 0.9, DECK, DECK + 0.38, n=20)
    yr = yaw_of(1, 0) + math.radians(yw)
    for (a, b, h) in [(-0.25, -0.25, 0.45), (0.25, 0.25, 0.45)]:
        box('lp_turq', (x + a * math.cos(yr) + b * math.sin(yr), DECK + 0.38, z - a * math.sin(yr) + b * math.cos(yr)), (0.75, h, 0.45), yr)
    box('lp_turq', (x + 0.3 * math.sin(yr), DECK + 0.83, z + 0.3 * math.cos(yr)), (0.75, 0.4, 0.12), yr)

# ================================================================== write the .blend
bpy.ops.wm.read_factory_settings(use_empty=True)
TEX = os.path.join(HERE, 'tex')
def material(name, color, rough=0.8, metal=0.0, image=None, alpha=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    c = tuple(int(color[i:i + 2], 16) / 255.0 for i in (1, 3, 5))
    b.inputs['Base Color'].default_value = (c[0] ** 2.2, c[1] ** 2.2, c[2] ** 2.2, 1)
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if image:
        img = bpy.data.images.load(os.path.join(TEX, image)); img.pack()
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if alpha is not None:
        b.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: pass
    return m
MATS = {
    'lp_conc': material('lp_conc', '#c4c0b7', 0.9, image='paving.png'),
    'lp_wall': material('lp_wall', '#9b958a', 0.9), 'lp_coping': material('lp_coping', '#66706b', 0.45, 0.4),
    'lp_granite': material('lp_granite', '#9a968e', 0.75), 'lp_pink': material('lp_pink', '#9b6b5f', 0.55),
    'lp_lime': material('lp_lime', '#d2cbbb', 0.8),
    'glass_lp_dark': material('glass_lp_dark', '#243038', 0.1, 0.3), 'glass_lp_copper': material('glass_lp_copper', '#5d3a2c', 0.25, 0.4),
    'glass_lp_dome': material('glass_lp_dome', '#d8e2e6', 0.05, 0.1),
    'lp_steel': material('lp_steel', '#1d1f21', 0.45, 0.6), 'lp_wood': material('lp_wood', '#3f6a4f', 0.8),
    'lp_chair': material('lp_chair', '#8fb08a', 0.55, 0.3), 'lp_turq': material('lp_turq', '#4fc1c4', 0.5),
    'lp_white': material('lp_white', '#efeee9', 0.6), 'lp_soil': material('lp_soil', '#3a2d23', 1.0),
    'lp_plant': material('lp_plant', '#3f6b33', 0.9), 'lp_hosta': material('lp_hosta', '#6f9a45', 0.85),
    'lp_gravel': material('lp_gravel', '#9c9385', 1.0), 'lp_atlas': material('lp_atlas', '#ffffff', 0.6, image='atlas.png'),
}
col = bpy.data.collections.new('site-law-plaza'); bpy.context.scene.collection.children.link(col)
tot = 0
for (D_, prefix) in ((M, 'lawplaza_'), (PITM, 'pit_lawplaza_')):
    for name, m in D_.items():
        if not m.f: continue
        me = bpy.data.meshes.new(prefix + name)
        verts = [(p[0], -p[2], p[1]) for p in m.v]
        me.from_pydata(verts, [], m.f)
        uvl = me.uv_layers.new(name='UVMap')
        k = 0
        for fi, poly in enumerate(me.polygons):
            for li, loop in enumerate(poly.loop_indices):
                uvl.data[loop].uv = m.uv[fi][li]
        me.validate(); me.update()
        me.materials.append(MATS[name])
        ob = bpy.data.objects.new(prefix + name, me); col.objects.link(ob)
        tot += len(me.polygons)
        print('  ', prefix + name, len(me.polygons))
os.makedirs(os.path.dirname(OUTBLEND), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUTBLEND)
print('SAVED', OUTBLEND, 'objects', len(col.objects), 'faces', tot)
