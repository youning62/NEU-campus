"""Science Quad dining tents (site-hurtig-robinson): headless Blender generator.

usage: blender -b --python research/buildings/site-hurtig-robinson/make_blend.py
  -> assets/blender/core/site-hurtig-robinson.blend   (one object per material, procedural textures packed)
  -> src/world/b/core/_site/hurtig-robinson-plan.json (colliders / walkables / keep-out / label for the JS module)
then: blender -b assets/blender/core/site-hurtig-robinson.blend --python tools/blender/blend2glb.py -- assets/glb/core/site-hurtig-robinson.glb
      node tools/gen-registry.mjs

Sources: BPDA 2023 ortho (PDDL; tent roofs, round plaza, beds, tree trunks), OSM (ODbL; service lanes, footway, lawn),
2024 City of Boston LiDAR tree centroids (tree positions), written description of the owner's street views (late summer;
rendered in winter: deciduous trees bare, rhododendrons / pines green). Everything here is procedural.

Frame: all layout is in a local (u, v) frame centred on the round plaza C = (189.3, 33.9) (game x east, z south, m):
  u along the north lane / Robinson's NW face (ENE), v across it (SSE, toward Robinson). Game y up.
  Blender = (x, -z, y).
"""
import bpy, json, math, os, random, sys
import numpy as np

bpy.ops.wm.read_factory_settings(use_empty=True)

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUTB = os.path.join(REPO, 'assets/blender/core/site-hurtig-robinson.blend')
PLAN = os.path.join(REPO, 'src/world/b/core/_site/hurtig-robinson-plan.json')

C0 = (189.3, 33.9)
_l = math.hypot(0.885, -0.466)
UX, UZ = 0.885 / _l, -0.466 / _l          # u axis (game x, z)
VX, VZ = -UZ, UX                          # v axis
D2R = math.pi / 180


def G(u, v):
    """frame -> game (x, z)"""
    return (C0[0] + u * UX + v * VX, C0[1] + u * UZ + v * VZ)


def r2(p): return [round(p[0], 2), round(p[1], 2)]


def lin(h):
    """sRGB hex / tuple -> linear (r, g, b)"""
    if isinstance(h, str):
        h = h.lstrip('#'); h = tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in h)


def pol(r, a): return (r * math.cos(a * D2R), r * math.sin(a * D2R))


def arc(cu, cv, r, a0, a1, n):
    return [(cu + r * math.cos((a0 + (a1 - a0) * i / n) * D2R), cv + r * math.sin((a0 + (a1 - a0) * i / n) * D2R)) for i in range(n + 1)]


rnd = random.Random(1723)

# ============================================================================ mesh accumulator (game coords)


class Acc:
    def __init__(self, key):
        self.key = key; self.V = []; self.F = []; self.UV = []; self.C = []

    def face(self, pts, uvs=None, col=(1, 1, 1), nh=None):
        """pts: game (x, y, z). nh: desired normal direction (flip if the Newell normal disagrees)."""
        n = [0.0, 0.0, 0.0]
        for i in range(len(pts)):
            a, b = pts[i], pts[(i + 1) % len(pts)]
            n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1])
        if uvs is None: uvs = [(0, 0)] * len(pts)
        if nh is not None and n[0] * nh[0] + n[1] * nh[1] + n[2] * nh[2] < 0:
            pts = pts[::-1]; uvs = uvs[::-1]
        b = len(self.V)
        self.V += [tuple(p) for p in pts]; self.UV += [tuple(t) for t in uvs]; self.C += [tuple(col)] * len(pts)
        self.F.append(tuple(range(b, b + len(pts))))

    @property
    def tris(self): return sum(len(f) - 2 for f in self.F)


A = {}
def acc(k): return A.setdefault(k, Acc(k))


def P3(u, v, y):
    x, z = G(u, v); return (x, y, z)


def topuv(p, s=1.0): return (p[0] * s, -p[2] * s)


# ---------------------------------------------------------------- primitives (frame coords)

def slab(k, poly, y1, y0=None, col=(1, 1, 1), uvs=1.0, sides=True, side_col=None):
    """flat polygon (u, v) at y1 with vertical sides down to y0"""
    a = acc(k)
    top = [P3(u, v, y1) for u, v in poly]
    a.face(top, [topuv(p, uvs) for p in top], col, (0, 1, 0))
    if sides and y0 is not None:
        cu = sum(p[0] for p in poly) / len(poly); cv = sum(p[1] for p in poly) / len(poly)
        sa = signed_area(poly)
        acc_len = 0.0
        for i in range(len(poly)):
            p, q = poly[i], poly[(i + 1) % len(poly)]
            L = math.hypot(q[0] - p[0], q[1] - p[1])
            if L < 1e-4: continue
            # outward normal in (u, v): right of travel for CCW polygons
            nu, nv = (q[1] - p[1]) / L, -(q[0] - p[0]) / L
            if sa < 0: nu, nv = -nu, -nv
            nx, nz = nu * UX + nv * VX, nu * UZ + nv * VZ
            f = [P3(p[0], p[1], y0), P3(q[0], q[1], y0), P3(q[0], q[1], y1), P3(p[0], p[1], y1)]
            a.face(f, [(acc_len * uvs, y0 * uvs), ((acc_len + L) * uvs, y0 * uvs), ((acc_len + L) * uvs, y1 * uvs), (acc_len * uvs, y1 * uvs)],
                   side_col or col, (nx, 0, nz))
            acc_len += L


def signed_area(p):
    return sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2


def box(k, cu, cv, lu, lv, y0, y1, col=(1, 1, 1), rot=0.0, uvs=1.0, jit=0.0, top=True, bottom=False, bev=0.0):
    """box centred (cu, cv), size lu x lv (frame axes rotated by rot deg), y0..y1. bev: chamfer of the top edges."""
    c, s = math.cos(rot * D2R), math.sin(rot * D2R)
    def Q(du, dv): return (cu + du * c - dv * s, cv + du * s + dv * c)
    hu, hv = lu / 2, lv / 2
    J = lambda: (rnd.uniform(-jit, jit) if jit else 0.0)
    if bev > 0:
        b = min(bev, hu * 0.9, hv * 0.9, (y1 - y0) * 0.9)
        ring_lo = [Q(-hu, -hv), Q(hu, -hv), Q(hu, hv), Q(-hu, hv)]
        ring_hi = [Q(-hu + b, -hv + b), Q(hu - b, -hv + b), Q(hu - b, hv - b), Q(-hu + b, hv - b)]
        lo = [P3(u, v, y0) for u, v in ring_lo]; mid = [P3(u, v, y1 - b) for u, v in ring_lo]; hi = [P3(u, v, y1) for u, v in ring_hi]
        if jit:
            mid = [(p[0] + J(), p[1] + J(), p[2] + J()) for p in mid]; hi = [(p[0] + J(), p[1] + J() * 0.5, p[2] + J()) for p in hi]
        a = acc(k); cx, cz = G(cu, cv); cy = (y0 + y1) / 2
        for i in range(4):
            j = (i + 1) % 4
            for f in ([lo[i], lo[j], mid[j], mid[i]], [mid[i], mid[j], hi[j], hi[i]]):
                fc = [sum(p[t] for p in f) / 4 for t in range(3)]
                L = math.dist(f[0], f[1])
                a.face(f, [(0, f[0][1] * uvs), (L * uvs, f[1][1] * uvs), (L * uvs, f[2][1] * uvs), (0, f[3][1] * uvs)], col, (fc[0] - cx, fc[1] - cy, fc[2] - cz))
        if top: a.face(hi, [topuv(p, uvs) for p in hi], col, (0, 1, 0))
        return
    ring = [Q(-hu, -hv), Q(hu, -hv), Q(hu, hv), Q(-hu, hv)]
    lo = [P3(u, v, y0) for u, v in ring]; hi = [P3(u, v, y1) for u, v in ring]
    if jit:
        hi = [(p[0] + J(), p[1] + J() * 0.5, p[2] + J()) for p in hi]; lo = [(p[0] + J(), p[1], p[2] + J()) for p in lo]
    a = acc(k); cx, cz = G(cu, cv); cy = (y0 + y1) / 2
    for i in range(4):
        j = (i + 1) % 4
        f = [lo[i], lo[j], hi[j], hi[i]]
        fc = [sum(p[t] for p in f) / 4 for t in range(3)]
        L = math.dist(f[0], f[1])
        a.face(f, [(0, y0 * uvs), (L * uvs, y0 * uvs), (L * uvs, y1 * uvs), (0, y1 * uvs)], col, (fc[0] - cx, 0, fc[2] - cz))
    if top: a.face(hi, [topuv(p, uvs) for p in hi], col, (0, 1, 0))
    if bottom: a.face(lo, [topuv(p, uvs) for p in lo], col, (0, -1, 0))


def box3(k, p0, p1, w, h, col, up=(0, 1, 0)):
    """beam between two game points p0, p1 (x, y, z), cross-section w (horizontal) x h (vertical-ish)"""
    d = [p1[i] - p0[i] for i in range(3)]; L = math.sqrt(sum(x * x for x in d)) or 1e-6; d = [x / L for x in d]
    a_ = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]
    la = math.sqrt(sum(x * x for x in a_))
    if la < 1e-4: a_ = [1, 0, 0]; la = 1
    a_ = [x / la for x in a_]
    b_ = [a_[1] * d[2] - a_[2] * d[1], a_[2] * d[0] - a_[0] * d[2], a_[0] * d[1] - a_[1] * d[0]]
    cs = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
    R0 = [tuple(p0[i] + a_[i] * x + b_[i] * y for i in range(3)) for x, y in cs]
    R1 = [tuple(p1[i] + a_[i] * x + b_[i] * y for i in range(3)) for x, y in cs]
    ac = acc(k); mid = [(p0[i] + p1[i]) / 2 for i in range(3)]
    for i in range(4):
        j = (i + 1) % 4; f = [R0[i], R0[j], R1[j], R1[i]]
        fc = [sum(p[t] for p in f) / 4 for t in range(3)]
        ac.face(f, None, col, tuple(fc[t] - mid[t] for t in range(3)))
    ac.face(R1, None, col, tuple(d)); ac.face(R0, None, col, tuple(-x for x in d))


def cyl(k, cu, cv, r, y0, y1, n=12, col=(1, 1, 1), top=True, r1=None, uvs=1.0):
    r1 = r if r1 is None else r1
    a = acc(k); c = G(cu, cv)
    for i in range(n):
        t0, t1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        f = [(c[0] + r * math.cos(t0), y0, c[1] + r * math.sin(t0)), (c[0] + r * math.cos(t1), y0, c[1] + r * math.sin(t1)),
             (c[0] + r1 * math.cos(t1), y1, c[1] + r1 * math.sin(t1)), (c[0] + r1 * math.cos(t0), y1, c[1] + r1 * math.sin(t0))]
        tm = (t0 + t1) / 2
        a.face(f, [(r * t0 * uvs, y0 * uvs), (r * t1 * uvs, y0 * uvs), (r * t1 * uvs, y1 * uvs), (r * t0 * uvs, y1 * uvs)], col, (math.cos(tm), 0, math.sin(tm)))
    if top:
        f = [(c[0] + r1 * math.cos(2 * math.pi * i / n), y1, c[1] + r1 * math.sin(2 * math.pi * i / n)) for i in range(n)]
        a.face(f, [topuv(p, uvs) for p in f], col, (0, 1, 0))


def tube(k, pts, r, n=8, col=(1, 1, 1)):
    """tube along game points (x, y, z)"""
    a = acc(k); rings = []
    prev = None
    for i, p in enumerate(pts):
        q0, q1 = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        d = [q1[t] - q0[t] for t in range(3)]; L = math.sqrt(sum(x * x for x in d)) or 1e-6; d = [x / L for x in d]
        ref = prev if prev is not None else ([0, 1, 0] if abs(d[1]) < 0.9 else [1, 0, 0])
        e1 = [ref[1] * d[2] - ref[2] * d[1], ref[2] * d[0] - ref[0] * d[2], ref[0] * d[1] - ref[1] * d[0]]
        l1 = math.sqrt(sum(x * x for x in e1)) or 1e-6; e1 = [x / l1 for x in e1]
        e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]]
        prev = e2
        rings.append([tuple(p[t] + r * (math.cos(2 * math.pi * s / n) * e1[t] + math.sin(2 * math.pi * s / n) * e2[t]) for t in range(3)) for s in range(n)])
    for i in range(len(pts) - 1):
        for s in range(n):
            s2 = (s + 1) % n
            f = [rings[i][s], rings[i][s2], rings[i + 1][s2], rings[i + 1][s]]
            fc = [sum(p[t] for p in f) / 4 for t in range(3)]; m = [(pts[i][t] + pts[i + 1][t]) / 2 for t in range(3)]
            a.face(f, [(i * 0.5, s / n), (i * 0.5, s2 / n), ((i + 1) * 0.5, s2 / n), ((i + 1) * 0.5, s / n)], col, tuple(fc[t] - m[t] for t in range(3)))


def offset_line(pts, d, closed=False):
    """offset a (u, v) polyline by d to the LEFT of travel (miter, clamped)"""
    n = len(pts); out = []
    for i in range(n):
        p = pts[i]
        pa = pts[i - 1] if (i > 0 or closed) else None
        pb = pts[(i + 1) % n] if (i < n - 1 or closed) else None
        def nrm(a, b):
            L = math.hypot(b[0] - a[0], b[1] - a[1]) or 1e-9
            return (-(b[1] - a[1]) / L, (b[0] - a[0]) / L)
        if pa is None: m = nrm(p, pb); k = 1
        elif pb is None: m = nrm(pa, p); k = 1
        else:
            n1, n2 = nrm(pa, p), nrm(p, pb); m = (n1[0] + n2[0], n1[1] + n2[1]); L = math.hypot(*m) or 1e-9; m = (m[0] / L, m[1] / L)
            k = min(2.0, 1 / max(0.2, m[0] * n1[0] + m[1] * n1[1]))
        out.append((p[0] + m[0] * d * k, p[1] + m[1] * d * k))
    return out


def ribbon_wall(k, pts, w, y0, y1, col=(1, 1, 1), closed=False, side='left', uvs=1.0, ends=True, top_col=None):
    """wall of width w along a (u, v) polyline; side: 'left' = wall lies left of travel, 'right', 'center'"""
    if side == 'center': L_, R_ = offset_line(pts, w / 2, closed), offset_line(pts, -w / 2, closed)
    elif side == 'left': L_, R_ = offset_line(pts, w, closed), list(pts)
    else: L_, R_ = list(pts), offset_line(pts, -w, closed)
    a = acc(k); n = len(pts); segs = range(n if closed else n - 1)
    run = 0.0
    for i in segs:
        j = (i + 1) % n
        l0, l1, q0, q1 = L_[i], L_[j], R_[i], R_[j]
        L = math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1])
        tp = [P3(*q0, y1), P3(*q1, y1), P3(*l1, y1), P3(*l0, y1)]
        a.face(tp, [topuv(p, uvs) for p in tp], top_col or col, (0, 1, 0))
        for (p0, p1, sgn) in ((q0, q1, -1), (l0, l1, 1)):
            du, dv = pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]
            nu, nv = -dv * sgn, du * sgn
            f = [P3(*p0, y0), P3(*p1, y0), P3(*p1, y1), P3(*p0, y1)]
            a.face(f, [(run * uvs, y0 * uvs), ((run + L) * uvs, y0 * uvs), ((run + L) * uvs, y1 * uvs), (run * uvs, y1 * uvs)], col,
                   (nu * UX + nv * VX, 0, nu * UZ + nv * VZ))
        run += L
    if ends and not closed:
        for (i, i2) in ((0, 1), (n - 1, n - 2)):
            f = [P3(*R_[i], y0), P3(*L_[i], y0), P3(*L_[i], y1), P3(*R_[i], y1)]
            du, dv = pts[i][0] - pts[i2][0], pts[i][1] - pts[i2][1]
            a.face(f, [(0, y0), (w * uvs, y0), (w * uvs, y1), (0, y1)], col, (du * UX + dv * VX, 0, du * UZ + dv * VZ))


def annulus(k, cu, cv, r0, r1, a0, a1, y, n, col=(1, 1, 1), uvmode='planar', uvs=1.0, side_y0=None):
    a = acc(k)
    for i in range(n):
        t0, t1 = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n
        pts = [(cu + r0 * math.cos(t0 * D2R), cv + r0 * math.sin(t0 * D2R)), (cu + r1 * math.cos(t0 * D2R), cv + r1 * math.sin(t0 * D2R)),
               (cu + r1 * math.cos(t1 * D2R), cv + r1 * math.sin(t1 * D2R)), (cu + r0 * math.cos(t1 * D2R), cv + r0 * math.sin(t1 * D2R))]
        f = [P3(u, v, y) for u, v in pts]
        if uvmode == 'polar':       # u = arc length (m) at mid radius, v = 0..1 across the ring
            rm = (r0 + r1) / 2; s0, s1 = rm * t0 * D2R, rm * t1 * D2R
            uv = [(s0, 0), (s0, 1), (s1, 1), (s1, 0)]
        else: uv = [topuv(p, uvs) for p in f]
        a.face(f, uv, col, (0, 1, 0))
        if side_y0 is not None:
            q0, q1 = pts[1], pts[2]
            sf = [P3(*q0, side_y0), P3(*q1, side_y0), P3(*q1, y), P3(*q0, y)]
            tm = (t0 + t1) / 2 * D2R
            nu, nv = math.cos(tm), math.sin(tm)
            a.face(sf, [(r1 * t0 * D2R * uvs, side_y0), (r1 * t1 * D2R * uvs, side_y0), (r1 * t1 * D2R * uvs, y), (r1 * t0 * D2R * uvs, y)], col,
                   (nu * UX + nv * VX, 0, nu * UZ + nv * VZ))


# ============================================================================ plan data for the JS module
COL = {'polylines': [], 'polygons': [], 'circles': []}
WALK = {'flat': [], 'ramps': []}


def gpoly(poly): return [r2(G(u, v)) for u, v in poly]


def col_poly(poly, y0, y1): COL['polygons'].append({'p': gpoly(poly), 'y0': round(y0, 2), 'y1': round(y1, 2)})
def col_line(pts, y0, y1): COL['polylines'].append({'p': gpoly(pts), 'y0': round(y0, 2), 'y1': round(y1, 2)})
def col_circ(u, v, r, y0, y1): x, z = G(u, v); COL['circles'].append({'x': round(x, 2), 'z': round(z, 2), 'r': round(r, 2), 'y0': y0, 'y1': y1})


def col_box(cu, cv, lu, lv, y0, y1, rot=0.0):
    c, s = math.cos(rot * D2R), math.sin(rot * D2R)
    col_poly([(cu + du * c - dv * s, cv + du * s + dv * c) for du, dv in ((-lu / 2, -lv / 2), (lu / 2, -lv / 2), (lu / 2, lv / 2), (-lu / 2, lv / 2))], y0, y1)


def rect(u0, v0, u1, v1): return [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]


# ============================================================================ colours (sRGB -> linear vertex colours)
WHITE = lin('#f2f2ef'); ALU = lin('#d9dbd8'); GALV = lin('#a9adab'); BLACK = lin('#1d1e1f'); DGREY = lin('#3c3f41')
GREYPANEL = lin('#9c9f9e'); DUCT = lin('#8e9194'); WOOD = lin('#8a6a48'); SKID = lin('#7a6248'); DECK = lin('#9b8f80')
CONC = lin('#a8a49c'); TABLE = lin('#d6d3cc'); SIGNGREEN = lin('#1f3a2c'); BIGBELLY = lin('#8c9396'); COMPOST = lin('#2f6a3a')
GRAVEL = lin('#b9b5ab'); MULCH = lin('#5a4130'); LAWN = lin('#6d7a4c'); GRANITE = lin('#c4c2bc'); GRANITE_D = lin('#a7a6a1')
BLOCK = lin('#bdbab2'); VAN = lin('#e8e8e6'); VAN2 = lin('#5a6470'); CAR = lin('#7a1f24'); TYRE = lin('#1a1a1a')

# ============================================================================ geometry
Y_PL = 0.075      # round plaza top
Y_T = 0.37        # tent floor / terrace (two 0.15 risers above the plaza)
EAVE, RIDGE = 4.5, 7.0
TV0, TV1 = -5.6, 4.9                     # tent long walls (v)
TC = (TV0 + TV1) / 2; TW = TV1 - TV0
T1 = (8.0, 23.0, 5)                      # tent 1: u0, u1, bays (3.0 m)
T2 = (-18.5, -6.5, 4)                    # tent 2
DOOR_W, DOOR_H = 1.9, 2.25
LANE_S, LANE_N = -7.15, -12.15           # north lane curbs (v)


def lane_hc(v):
    """centre of the Hurtig (Forsyth St) lane in u at v (OSM service way)"""
    return 31.56 + (v + 9.5) * (30.95 - 31.56) / 20.5


# ---------------------------------------------------------------- 1. round plaza: concentric granite setts, granite band, brick ring
R_SETT, R_BAND, R_RING = 4.0, 4.3, 5.15
cyl('setts', 0, 0, 0.36, Y_PL - 0.02, Y_PL, 16, (1, 1, 1), uvs=1.0)
r = 0.36
while r < R_SETT - 1e-3:
    r1 = min(R_SETT, r + 0.36)
    annulus('setts', 0, 0, r, r1, 0, 360, Y_PL, max(20, min(96, int(2 * math.pi * r1 / 0.45))), uvmode='polar')
    r = r1
annulus('granite', 0, 0, R_SETT, R_BAND, 0, 360, Y_PL + 0.005, 72, GRANITE, side_y0=None)
annulus('brick', 0, 0, R_BAND, R_RING, 0, 360, Y_PL, 80, side_y0=0.0)
WALK['flat'].append({'p': gpoly(arc(0, 0, R_RING, 0, 360, 32)[:-1]), 'y': Y_PL})

# ---------------------------------------------------------------- 2. crescent raised bed (granite curb, mulch, big shade tree)
CR_A0, CR_A1, CR_AC, CR_T = -48.0, 22.0, -13.0, 2.2
half = (CR_A1 - CR_A0) / 2
_k = R_RING
_d = ((_k + CR_T) ** 2 - _k * _k) / (2 * (_k + CR_T) - 2 * _k * math.cos(half * D2R))
_R2 = _k + CR_T - _d
OC = pol(_d, CR_AC)
p1, p2 = pol(_k, CR_A0), pol(_k, CR_A1)
b1 = math.degrees(math.atan2(p1[1] - OC[1], p1[0] - OC[0])); b2 = math.degrees(math.atan2(p2[1] - OC[1], p2[0] - OC[0]))
# outer arc: from p2 around the far side (through angle CR_AC) to p1
while b1 < b2: b1 += 360
outer = arc(OC[0], OC[1], _R2, b2, b1, 28)
inner = arc(0, 0, _k, CR_A0, CR_A1, 22)
CRES = inner[:-1] + outer[:-1]          # CCW? (inner arc increasing angle, then outer back)
if signed_area(CRES) < 0: CRES = CRES[::-1]
slab('ground', CRES, 0.40, 0.0, MULCH, sides=False)
ribbon_wall('granite', CRES + [CRES[0]], 0.24, 0.0, 0.45, GRANITE, closed=False, side='left', ends=False)
col_poly(CRES, 0, 0.45)
TREE_CRES = pol(6.35, -8.0)
cyl('metal', TREE_CRES[0] - 0.55, TREE_CRES[1] + 0.35, 0.09, 0.40, 0.5, 8, BLACK)        # uplight in the bed

# seat wall at the crescent's south tip (rounded brick wall, thick rounded granite cap) + drum seat on the plaza ring
SW_A0, SW_A1 = CR_A1, 33.5
sw_mid = arc(0, 0, R_RING + 0.22, SW_A0, SW_A1, 8)
ribbon_wall('brick', sw_mid, 0.44, 0.0, 0.33, (1, 1, 1), side='center', ends=False)
ribbon_wall('granite', sw_mid, 0.52, 0.33, 0.41, GRANITE, side='center', ends=False)
ribbon_wall('granite', sw_mid, 0.36, 0.41, 0.46, GRANITE, side='center', ends=False)      # rounded cap: two chamfered tiers
endc = pol(R_RING + 0.22, SW_A1)
cyl('brick', endc[0], endc[1], 0.22, 0.0, 0.33, 10, (1, 1, 1), top=False)                   # rounded wall end
cyl('granite', endc[0], endc[1], 0.26, 0.33, 0.41, 12, GRANITE, top=False)
cyl('granite', endc[0], endc[1], 0.26, 0.41, 0.46, 12, GRANITE, r1=0.18)
col_line(sw_mid, 0, 0.46)
DRUM = pol(4.62, 27.5)
cyl('brick', DRUM[0], DRUM[1], 0.36, Y_PL, 0.33, 14, (1, 1, 1), top=False)
cyl('granite', DRUM[0], DRUM[1], 0.42, 0.33, 0.41, 16, GRANITE, top=False)
cyl('granite', DRUM[0], DRUM[1], 0.42, 0.41, 0.46, 16, GRANITE, r1=0.33)
col_circ(DRUM[0], DRUM[1], 0.42, 0, 0.46)

# two granite steps from the plaza up to the tent level
ST_A0, ST_A1 = 34.5, 50.0
annulus('granite', 0, 0, R_RING, R_RING + 0.36, ST_A0, ST_A1, 0.22, 10, GRANITE_D, side_y0=None)
annulus('granite', 0, 0, R_RING + 0.36, R_RING + 0.72, ST_A0, ST_A1, Y_T, 10, GRANITE_D, side_y0=None)
for rr, yy, y0 in ((R_RING, 0.22, 0.0), (R_RING + 0.36, Y_T, 0.22)):           # risers (facing the plaza)
    pts = arc(0, 0, rr, ST_A0, ST_A1, 10)
    for i in range(len(pts) - 1):
        f = [P3(*pts[i], y0), P3(*pts[i + 1], y0), P3(*pts[i + 1], yy), P3(*pts[i], yy)]
        am = (ST_A0 + (ST_A1 - ST_A0) * (i + 0.5) / 10) * D2R
        acc('granite').face(f, [(i * 0.3, y0), ((i + 1) * 0.3, y0), ((i + 1) * 0.3, yy), (i * 0.3, yy)], GRANITE_D, (-(math.cos(am) * UX + math.sin(am) * VX), 0, -(math.cos(am) * UZ + math.sin(am) * VZ)))
step1 = arc(0, 0, R_RING, ST_A0, ST_A1, 8) + arc(0, 0, R_RING + 0.36, ST_A1, ST_A0, 8)
WALK['flat'].append({'p': gpoly(step1), 'y': 0.22})

# low curved brick retaining wall with granite cap: plaza edge beyond the steps, then along the terrace's south side
RW_A0, RW_A1 = 50.0, 53.0
rw = arc(0, 0, R_RING + 0.15, RW_A0, RW_A1, 3) + [(8.0 - 0.15, TV1 + 0.2)]
ribbon_wall('brick', rw, 0.3, 0.0, 0.43, (1, 1, 1), side='center')
ribbon_wall('granite', rw, 0.38, 0.43, 0.51, GRANITE, side='center')
col_line(rw, 0, 0.51)

# terrace at tent level between the plaza and tent 1's west gable (brick)
TER = [(T1[0], TV0), (4.6, TV0), p1] + arc(0, 0, R_RING, CR_A0, ST_A0, 14)[1:] + arc(0, 0, R_RING + 0.72, ST_A0, ST_A1, 8) + \
      arc(0, 0, R_RING, ST_A1, RW_A1, 2) + [(T1[0], TV1 + 0.2)]
slab('brick', TER, Y_T, 0.0, (1, 1, 1))
WALK['flat'].append({'p': gpoly(TER), 'y': Y_T})
ribbon_wall('granite', [(T1[0], TV0 - 0.0), (4.6, TV0), p1], 0.2, 0.0, Y_T + 0.04, GRANITE, side='left')    # outer curb (north)

# ---------------------------------------------------------------- 3. the two frame tents


def tent(u0, u1, bays, doors=('w', 'e'), name='t'):
    bay = (u1 - u0) / bays
    deck = rect(u0, TV0, u1, TV1)
    slab('paint', deck, Y_T, 0.0, DECK, side_col=lin('#e6e4de'))
    WALK['flat'].append({'p': gpoly(deck), 'y': Y_T})
    roofy = lambda v: EAVE + (RIDGE - EAVE) * (1 - abs(v - TC) / (TW / 2))
    fab, vin, met = 'fabric', 'vinyl', 'metal'
    # ---- long walls with arched clear-vinyl windows
    for vside, nh in ((TV0, -1), (TV1, 1)):
        for b in range(bays):
            s0, s1 = u0 + b * bay, u0 + (b + 1) * bay
            wm = 0.42; ww = bay - 2 * wm; sill, spring, rise = 1.15, 3.15, 0.55
            nv = (nh * VX, 0, nh * VZ)
            q = lambda u, y: P3(u, vside, y)
            acc(fab).face([q(s0, Y_T), q(s1, Y_T), q(s1, sill), q(s0, sill)], None, WHITE, nv)
            acc(fab).face([q(s0, sill), q(s0 + wm, sill), q(s0 + wm, EAVE), q(s0, EAVE)], None, WHITE, nv)
            acc(fab).face([q(s1 - wm, sill), q(s1, sill), q(s1, EAVE), q(s1 - wm, EAVE)], None, WHITE, nv)
            # segmental arch head
            na = 10; Rr = (ww * ww / 4 + rise * rise) / (2 * rise); cyy = spring + rise - Rr
            ap = []
            for i in range(na + 1):
                x = -ww / 2 + ww * i / na
                ap.append((s0 + wm + ww / 2 + x, cyy + math.sqrt(max(0, Rr * Rr - x * x))))
            for i in range(na):
                acc(fab).face([q(ap[i][0], ap[i][1]), q(ap[i + 1][0], ap[i + 1][1]), q(ap[i + 1][0], EAVE), q(ap[i][0], EAVE)], None, WHITE, nv)
            win = [q(s0 + wm, sill), q(s1 - wm, sill)] + [q(x, y) for x, y in ap[::-1]]
            acc(vin).face(win, None, (1, 1, 1), nv)
            # zipper frame + centre muntin (thin dark strips just outside the vinyl)
            off = 0.012 * nh
            qq = lambda u, y: P3(u, vside + off, y)
            fr = [(s0 + wm, sill), (s1 - wm, sill)] + ap[::-1] + [(s0 + wm, sill)]
            for i in range(len(fr) - 1):
                (ua, ya), (ub, yb) = fr[i], fr[i + 1]
                du, dy = ub - ua, yb - ya; L = math.hypot(du, dy) or 1e-6; pu, py = -dy / L * 0.035, du / L * 0.035
                acc(met).face([qq(ua - pu, ya - py), qq(ub - pu, yb - py), qq(ub + pu, yb + py), qq(ua + pu, ya + py)], None, lin('#cfd1cf'), nv)
            um = s0 + wm + ww / 2
            acc(met).face([qq(um - 0.02, sill), qq(um + 0.02, sill), qq(um + 0.02, spring + rise), qq(um - 0.02, spring + rise)], None, lin('#cfd1cf'), nv)
    # ---- gable ends with glass double doors
    for us, dn, has_door in ((u0, -1, 'w' in doors), (u1, 1, 'e' in doors)):
        nu = (dn * UX, 0, dn * UZ)
        q = lambda v, y: P3(us, v, y)
        d0, d1 = TC - DOOR_W / 2, TC + DOOR_W / 2
        if has_door:
            acc(fab).face([q(TV0, Y_T), q(d0, Y_T), q(d0, EAVE), q(TV0, EAVE)], None, WHITE, nu)
            acc(fab).face([q(d1, Y_T), q(TV1, Y_T), q(TV1, EAVE), q(d1, EAVE)], None, WHITE, nu)
            acc(fab).face([q(d0, Y_T + DOOR_H + 0.08), q(d1, Y_T + DOOR_H + 0.08), q(d1, EAVE), q(d0, EAVE)], None, WHITE, nu)
            # aluminium door frame (jambs + head), leaves swung open outward against the gable
            fu = us + dn * 0.04
            for vv in (d0 - 0.05, d1 + 0.05):
                box('metal', fu, vv, 0.1, 0.1, Y_T, Y_T + DOOR_H + 0.08, DGREY)
            box('metal', fu, TC, 0.1, DOOR_W + 0.2, Y_T + DOOR_H, Y_T + DOOR_H + 0.1, DGREY)
            for vh, sg in ((d0, -1), (d1, 1)):
                # leaf: hinge at the jamb, open ~95 deg so it lies against the wall outside
                lw = DOOR_W / 2 - 0.02
                hv = vh; tip_u = us + dn * (lw * 0.996); tip_v = hv + sg * lw * 0.09
                lu0, lu1 = us + dn * 0.06, tip_u
                y0, y1 = Y_T + 0.02, Y_T + DOOR_H - 0.03
                fr = lambda uu, yy: P3(uu, hv + sg * 0.0 + (uu - lu0) / (lu1 - lu0 or 1) * (tip_v - hv), yy)
                acc('vinyl').face([fr(lu0 + dn * 0.06, y0 + 0.1), fr(lu1 - dn * 0.06, y0 + 0.1), fr(lu1 - dn * 0.06, y1 - 0.06), fr(lu0 + dn * 0.06, y1 - 0.06)], None, (1, 1, 1), (sg * VX, 0, sg * VZ))
                for (ua, ub, ya, yb) in ((lu0, lu1, y0, y0 + 0.1), (lu0, lu1, y1 - 0.06, y1), (lu0, lu0 + dn * 0.06, y0, y1), (lu1 - dn * 0.06, lu1, y0, y1)):
                    box3('metal', fr(ua, (ya + yb) / 2), fr(ub, (ya + yb) / 2), 0.04, yb - ya, DGREY)
        else:
            acc(fab).face([q(TV0, Y_T), q(TV1, Y_T), q(TV1, EAVE), q(TV0, EAVE)], None, WHITE, nu)
        # gable triangle
        acc(fab).face([q(TV0, EAVE), q(TV1, EAVE), q(TC, RIDGE)], None, WHITE, nu)
        # gable posts
        for vv in (TV0 + TW / 4, TV1 - TW / 4):
            box('metal', us + dn * 0.07, vv, 0.12, 0.1, Y_T, roofy(vv), ALU)
    # ---- roof (fabric) with a small overhang + eave valance
    ov = 0.18
    for vs in (TV0, TV1):
        sg = -1 if vs == TV0 else 1
        ve = vs + sg * ov; ye = EAVE - (RIDGE - EAVE) / (TW / 2) * ov
        acc(fab).face([P3(u0 - 0.12, ve, ye), P3(u1 + 0.12, ve, ye), P3(u1 + 0.12, TC, RIDGE), P3(u0 - 0.12, TC, RIDGE)], None, WHITE, (sg * VX * 0.4, 1, sg * VZ * 0.4))
        acc(fab).face([P3(u0 - 0.12, ve, ye - 0.32), P3(u1 + 0.12, ve, ye - 0.32), P3(u1 + 0.12, ve, ye), P3(u0 - 0.12, ve, ye)], None, WHITE, (sg * VX, 0, sg * VZ))
    # ---- frame: posts, eave beams, rafters, ridge
    for b in range(bays + 1):
        s = u0 + b * bay
        for vs in (TV0 + 0.07, TV1 - 0.07):
            box('metal', s, vs, 0.12, 0.12, Y_T, EAVE, ALU)
        box3('metal', P3(s, TV0 + 0.07, EAVE - 0.05), P3(s, TC, RIDGE - 0.12), 0.08, 0.16, ALU)
        box3('metal', P3(s, TV1 - 0.07, EAVE - 0.05), P3(s, TC, RIDGE - 0.12), 0.08, 0.16, ALU)
    for vs in (TV0 + 0.07, TV1 - 0.07):
        box3('metal', P3(u0, vs, EAVE - 0.06), P3(u1, vs, EAVE - 0.06), 0.1, 0.12, ALU)
    box3('metal', P3(u0, TC, RIDGE - 0.14), P3(u1, TC, RIDGE - 0.14), 0.1, 0.1, ALU)
    # ---- interior: two rows of tables with black chairs, a buffet table at the far end
    tabs = []
    for b in range(bays):
        sc = u0 + (b + 0.5) * bay
        for vt in (TC - 2.5, TC + 2.5):
            tabs.append((sc, vt))
            box('paint', sc, vt, 1.83, 0.76, Y_T + 0.71, Y_T + 0.75, TABLE)
            for du in (-0.75, 0.75):
                box('metal', sc + du, vt, 0.05, 0.6, Y_T, Y_T + 0.71, BLACK, top=False)
            col_box(sc, vt, 1.83, 0.76, Y_T, Y_T + 0.75)
            for du in (-0.45, 0.45):
                for dv in (-0.62, 0.62):
                    cu, cv = sc + du + rnd.uniform(-0.05, 0.05), vt + dv + rnd.uniform(-0.04, 0.06) * (1 if dv > 0 else -1)
                    sg = 1 if dv > 0 else -1
                    box('metal', cu, cv, 0.44, 0.42, Y_T + 0.43, Y_T + 0.47, BLACK)                        # seat
                    box('metal', cu, cv + sg * 0.2, 0.42, 0.04, Y_T + 0.47, Y_T + 0.86, BLACK)            # back
                    for ds in (-0.2, 0.2):
                        box('metal', cu + ds, cv, 0.03, 0.4, Y_T, Y_T + 0.43, BLACK, top=False)           # side frames
    return tabs


def ballast(u0, u1, bays, west_y=0.0, east_y=0.0, gable_w=True, gable_e=True):
    """concrete / granite ballast blocks at the tent posts; every other one on timber skids"""
    bay = (u1 - u0) / bays; k = 0
    spots = []
    for b in range(bays + 1):
        s = u0 + b * bay
        for vs, sg in ((TV0, -1), (TV1, 1)):
            spots.append((s, vs + sg * 0.5, 0.0, 1.2, 0.8))
    if gable_w:
        for vv in (TV0 + TW / 4, TV1 - TW / 4): spots.append((u0 - 0.5, vv, west_y, 0.8, 1.2))
    if gable_e:
        for vv in (TV0 + TW / 4, TV1 - TW / 4): spots.append((u1 + 0.5, vv, east_y, 0.8, 1.2))
    for (cu, cv, y0, lu, lv) in spots:
        sk = (k % 2 == 0); k += 1
        yb = y0
        if sk:
            for d in (-0.32, 0.32):
                if lu > lv: box('paint', cu + d, cv, 0.1, lv + 0.3, y0, y0 + 0.1, SKID)
                else: box('paint', cu, cv + d, lu + 0.3, 0.1, y0, y0 + 0.1, SKID)
            yb = y0 + 0.1
        rot = rnd.uniform(-4, 4)
        box('granite', cu, cv, lu + rnd.uniform(-0.06, 0.06), lv + rnd.uniform(-0.05, 0.05), yb, yb + 0.7 + rnd.uniform(-0.04, 0.04),
            tuple(c * rnd.uniform(0.9, 1.05) for c in BLOCK), rot=rot, jit=0.03, bev=0.06)
        col_box(cu, cv, lu, lv, 0, yb + 0.7, rot)


tabs1 = tent(T1[0], T1[1], T1[2], doors=('w', 'e'))
tabs2 = tent(T2[0], T2[1], T2[2], doors=('e',))
ballast(T1[0], T1[1], T1[2], west_y=Y_T, east_y=0.0, gable_w=False, gable_e=True)
ballast(T2[0], T2[1], T2[2], gable_w=True, gable_e=False)


def tent_cols(u0, u1, doors):
    d0, d1 = TC - DOOR_W / 2, TC + DOOR_W / 2
    w = [(u0, d0), (u0, TV0), (u1, TV0), (u1, d0)] if 'e' in doors else [(u0, d0), (u0, TV0), (u1, TV0), (u1, TV1), (u0, TV1), (u0, d1)]
    if 'e' in doors and 'w' in doors:
        col_line([(u0, d0), (u0, TV0), (u1, TV0), (u1, d0)], 0, EAVE); col_line([(u1, d1), (u1, TV1), (u0, TV1), (u0, d1)], 0, EAVE)
    elif 'e' in doors:
        col_line([(u1, d0), (u1, TV0), (u0, TV0), (u0, TV1), (u1, TV1), (u1, d1)], 0, EAVE)
    else:
        col_line(w, 0, EAVE)


tent_cols(T1[0], T1[1], 'we'); tent_cols(T2[0], T2[1], 'e')
# tent 2: one granite step block at its plaza-side door
box('granite', T2[1] + 0.2, TC, 0.4, 2.4, 0.0, 0.22, GRANITE_D)
WALK['flat'].append({'p': gpoly(rect(T2[1], TC - 1.2, T2[1] + 0.4, TC + 1.2)), 'y': 0.22})

# ---------------------------------------------------------------- 4. gravel / mulch strips, fenced beds, ramp, mechanical
for (u0, u1) in ((T1[0], T1[1]), (T2[0], T2[1])):
    slab('ground', rect(u0, TV0 - 0.95, u1, TV0), 0.03, None, GRAVEL, sides=False)            # north gravel strip
    slab('ground', rect(u0, LANE_S + 0.02, u1, TV0 - 0.95), 0.035, None, MULCH, sides=False)    # mulch strip to the lane curb
    slab('ground', rect(u0, TV1, u1, TV1 + 0.85), 0.03, None, GRAVEL, sides=False)             # south gravel strip
slab('ground', rect(T2[0] - 0.95, TV0 - 0.95, T2[0], TV1 + 0.85), 0.03, None, GRAVEL, sides=False)  # tent 2 west end


def picket_fence(pts, h=0.9, y=0.12, gap_at=None):
    """low black steel picket fence (posts, two rails, 16 mm pickets at 0.12 m)"""
    for i in range(len(pts) - 1):
        (ua, va), (ub, vb) = pts[i], pts[i + 1]
        L = math.hypot(ub - ua, vb - va); n = max(1, int(L / 0.12))
        tu, tv = (ub - ua) / L, (vb - va) / L
        for k in range(n + 1):
            pu, pv = ua + tu * L * k / n, va + tv * L * k / n
            box('metal', pu, pv, 0.018, 0.018, y, y + h - 0.02, BLACK, top=True, rot=math.degrees(math.atan2(tv, tu)))
        for yy in (y + 0.12, y + h - 0.1):
            box3('metal', P3(ua, va, yy), P3(ub, vb, yy), 0.03, 0.03, BLACK)
        np_ = max(1, int(L / 2.4))
        for k in range(np_ + 1):
            pu, pv = ua + tu * L * k / np_, va + tv * L * k / np_
            box('metal', pu, pv, 0.05, 0.05, y, y + h + 0.04, BLACK)
    col_line(pts, 0, y + h)


def fenced_bed(u0, v0, u1, v1, fence_sides, mulch_side='n'):
    poly = rect(u0, v0, u1, v1)
    slab('ground', poly, 0.025, None, LAWN, sides=False)
    if mulch_side == 'n': slab('ground', rect(u0, v0, u1, v0 + 0.6), 0.03, None, MULCH, sides=False)
    elif mulch_side == 'w': slab('ground', rect(u0, v0, u0 + 0.6, v1), 0.03, None, MULCH, sides=False)
    ribbon_wall('granite', poly + [poly[0]], 0.15, 0.0, 0.12, GRANITE, side='left' if signed_area(poly) > 0 else 'right', ends=False)
    for s in fence_sides:
        if s == 's': picket_fence([(u0 + 0.08, v1 - 0.075), (u1 - 0.08, v1 - 0.075)])
        if s == 'n': picket_fence([(u0 + 0.08, v0 + 0.075), (u1 - 0.08, v0 + 0.075)])
        if s == 'e': picket_fence([(u1 - 0.075, v0 + 0.08), (u1 - 0.075, v1 - 0.08)])
        if s == 'w': picket_fence([(u0 + 0.075, v0 + 0.08), (u0 + 0.075, v1 - 0.08)])


def smoke_sign(u, v, face_v=1, face_u=0):
    """red 'SMOKE-FREE CAMPUS' plate on the fence (blank red panel with a white band; the text is not modelled)"""
    if face_u:
        box('paint', u, v, 0.02, 0.46, 0.45, 0.76, lin('#b3262b'))
        box('paint', u + 0.012 * face_u, v, 0.005, 0.38, 0.56, 0.62, WHITE)
    else:
        box('paint', u, v, 0.46, 0.02, 0.45, 0.76, lin('#b3262b'))
        box('paint', u, v + 0.012 * face_v, 0.38, 0.005, 0.56, 0.62, WHITE)


fenced_bed(T1[0] + 0.2, TV1 + 0.95, T1[1] - 0.2, 7.7, 'swe')
fenced_bed(T2[0] + 0.3, TV1 + 0.95, T2[1] - 0.3, 7.15, 'swe')
smoke_sign(15.4, 7.7 - 0.075 + 0.02, 1)

# east end of tent 1: landing at the east gable door + ADA ramp down to the Hurtig lane (galvanised pipe rails)
RA_U0 = T1[1] + 1.6
RA_U1 = lane_hc(6.2) - 2.5
LAND = rect(T1[1], TC - 1.3, RA_U0, 6.9)
slab('paint', LAND, Y_T, 0.0, CONC)
WALK['flat'].append({'p': gpoly(LAND), 'y': Y_T})
RV0, RV1 = 5.5, 6.9
ra = acc('paint')
c0 = [P3(RA_U0, RV0, Y_T), P3(RA_U1, RV0, 0.03), P3(RA_U1, RV1, 0.03), P3(RA_U0, RV1, Y_T)]
ra.face(c0, [topuv(p) for p in c0], CONC, (0, 1, 0))
for vv, sg in ((RV0, -1), (RV1, 1)):
    ra.face([P3(RA_U0, vv, 0), P3(RA_U1, vv, 0), P3(RA_U1, vv, 0.03), P3(RA_U0, vv, Y_T)], None, CONC, (sg * VX, 0, sg * VZ))
ramp_poly = rect(RA_U0, RV0, RA_U1, RV1)
o = G(RA_U0, RV0); o2 = G(RA_U1, RV0)
WALK['ramps'].append({'p': gpoly(ramp_poly), 'a': r2(o), 'b': r2(o2), 'ya': Y_T, 'yb': 0.03})


def pipe_rail(pts, yfn, h=0.9):
    """galvanised pipe rail along (u, v) points, top + mid rail, posts ~1.4 m"""
    for i in range(len(pts) - 1):
        (ua, va), (ub, vb) = pts[i], pts[i + 1]
        L = math.hypot(ub - ua, vb - va); n = max(1, int(math.ceil(L / 1.4)))
        for k in range(n + 1):
            pu, pv = ua + (ub - ua) * k / n, va + (vb - va) * k / n
            y0 = yfn(pu, pv)
            cyl('metal', pu, pv, 0.024, y0, y0 + h, 6, GALV, top=False)
        for hh in (h, h * 0.5):
            m = 8
            seg = [P3(ua + (ub - ua) * k / m, va + (vb - va) * k / m, yfn(ua + (ub - ua) * k / m, va + (vb - va) * k / m) + hh) for k in range(m + 1)]
            tube('metal', seg, 0.021, 6, GALV)
    col_line(pts, 0, 1.2)


ramp_y = lambda u, v: Y_T + (0.03 - Y_T) * max(0, min(1, (u - RA_U0) / (RA_U1 - RA_U0))) if u > RA_U0 - 1e-6 else Y_T
pipe_rail([(RA_U1 - 0.05, RV0 + 0.05), (RA_U0, RV0 + 0.05), (RA_U0, TC - 1.25), (T1[1] + 0.05, TC - 1.25)], ramp_y)
pipe_rail([(RA_U1 - 0.05, RV1 - 0.05), (T1[1] + 0.05, RV1 - 0.05)], ramp_y)

# fenced lawn / mulch bed between the landing and the Hurtig lane, smoke-free sign on its lane-side fence
EB_U1 = lane_hc(2.0) - 2.6
fenced_bed(RA_U0 + 0.25, TC - 1.1, EB_U1, RV0 - 0.15, 'ne', mulch_side='w')
smoke_sign(EB_U1 - 0.075 + 0.02, 1.6, face_u=1)

# gravel pad north of the landing: HVAC unit + flexible duct into the gable, disconnect panels on a strut frame
slab('ground', rect(T1[1], TV0 - 0.95, lane_hc(-3) - 2.6, TC - 1.3), 0.03, None, GRAVEL, sides=False)
HV = (26.15, -3.1)
box('paint', HV[0], HV[1], 2.3, 1.35, 0.06, 0.16, DGREY)                                             # rails
box('paint', HV[0], HV[1], 2.3, 1.35, 0.16, 1.42, lin('#eceae4'), bev=0.03)                          # cabinet
cyl('paint', HV[0] + 0.45, HV[1], 0.42, 1.42, 1.47, 14, DGREY)                                     # condenser fan grille
box('paint', HV[0] - 0.5, HV[1], 0.9, 1.2, 1.42, 1.5, lin('#d8d6cf'))
col_box(HV[0], HV[1], 2.3, 1.35, 0, 1.5)
duct = [P3(HV[0] - 1.15, HV[1] + 0.1, 0.75), P3(24.65, -2.75, 0.42), P3(24.15, -3.35, 0.34), P3(23.75, -2.65, 0.4),
        P3(23.45, -2.2, 0.9), P3(23.2, -2.35, 1.6), P3(23.02, -2.35, 1.95)]


def catmull(pts, n=5):
    out = []
    for i in range(len(pts) - 1):
        p0, p1, p2, p3 = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t +
                                    (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t ** 3) for j in range(3)))
    out.append(pts[-1]); return out


dpts = catmull(duct, 5)
tube('paint', dpts, 0.27, 12, DUCT)
for i in range(1, len(dpts) - 1, 2):            # corrugation rings
    tube('paint', [dpts[i], tuple(dpts[i][j] + (dpts[i + 1][j] - dpts[i][j]) * 0.25 for j in range(3))], 0.29, 12, lin('#7f8285'))
# strut frame (3 m) with grey disconnect boxes, facing the north lane
SF_V = TV0 + 0.25
for uu in (25.3, 26.45, 27.6):
    box('metal', uu, SF_V, 0.042, 0.042, 0.0, 3.0, GALV)
for yy in (0.55, 1.45, 2.45, 2.95):
    box3('metal', P3(25.15, SF_V - 0.03, yy), P3(27.75, SF_V - 0.03, yy), 0.042, 0.042, GALV)
for (uu, yy, w, h) in ((25.65, 1.3, 0.45, 0.62), (26.2, 1.3, 0.45, 0.62), (26.85, 1.3, 0.45, 0.62), (27.35, 1.25, 0.38, 0.5), (26.45, 2.05, 0.75, 0.62)):
    box('paint', uu, SF_V - 0.17, w, 0.22, yy - h / 2, yy + h / 2, GREYPANEL, bev=0.01)
    box('paint', uu + w * 0.32, SF_V - 0.29, 0.04, 0.03, yy - 0.08, yy + 0.08, DGREY)                # handle
for uu in (25.65, 26.2, 26.85, 27.35):
    box('metal', uu, SF_V - 0.12, 0.035, 0.035, 0.0, 0.99, GALV)                                     # conduits down
box3('metal', P3(26.45, SF_V - 0.12, 2.36), P3(26.45, SF_V - 0.12, 3.0), 0.035, 0.035, GALV)
box3('metal', P3(25.0, SF_V - 0.1, 0.06), P3(24.0, -2.1, 0.06), 0.06, 0.04, DGREY)                  # cable ramp to the tent
col_box(26.45, SF_V - 0.1, 2.6, 0.5, 0, 3.0)

# ---------------------------------------------------------------- 5. north lane: brick bands, granite curbs, bulb-outs + tongues, crossing
HW = lambda v: lane_hc(v) - 2.5            # Hurtig lane west edge
for (ua, ub) in ((5.8, HW(-7.6)), (-21.5, -2.0)):
    slab('brick', rect(ua, LANE_S - 1.0, ub, LANE_S), 0.065, None, sides=False)
    slab('brick', rect(ua, LANE_N, ub, LANE_N + 1.0), 0.065, None, sides=False)
    ribbon_wall('granite', [(ua, LANE_S), (ub, LANE_S)], 0.16, 0.0, 0.15, GRANITE, side='left', ends=True)
    ribbon_wall('granite', [(ua, LANE_N), (ub, LANE_N)], 0.16, 0.0, 0.13, GRANITE, side='right', ends=True)
# brick crossing on the quad's N-S walk with bulb-outs either side; the lane asphalt ends in rounded tongues
TG = 0.75
XB = [(-2.0, LANE_S), (5.8, LANE_S), (5.8, -8.9), (3.8, -8.9)] + arc(3.8, -9.65, TG, 90, 270, 10)[1:-1] + \
     [(3.8, -10.4), (5.8, -10.4), (5.8, LANE_N), (-2.0, LANE_N), (-2.0, -10.4), (-0.2, -10.4)] + arc(-0.2, -9.65, TG, -90, 90, 10)[1:-1] + \
     [(-0.2, -8.9), (-2.0, -8.9)]
slab('brick', XB, 0.07, None, sides=False)
for seg in ([(5.8, -8.9), (3.8, -8.9)], [(3.8, -10.4), (5.8, -10.4)], [(-2.0, -8.9), (-0.2, -8.9)], [(-0.2, -10.4), (-2.0, -10.4)]):
    ribbon_wall('granite', seg, 0.14, 0.0, 0.12, GRANITE, side='center')
# tree pit in the south bulb-out
slab('ground', rect(4.25, -8.75, 5.55, LANE_S - 0.1), 0.075, None, MULCH, sides=False)
# Hurtig lane: brick bands + granite curbs on both edges
vv = [-7.15 + i * 1.0 for i in range(16)] + [8.45]
west = [(lane_hc(v) - 2.5, v) for v in vv]
slab('brick', west + [(u + 1.0, v) for u, v in west[::-1]], 0.065, None, sides=False)
ribbon_wall('granite', west, 0.16, 0.0, 0.15, GRANITE, side='left')
ve = [-12.15 + i * 1.0 for i in range(23)] + [11.0]
east = [(lane_hc(v) + 2.5, v) for v in ve]
slab('brick', east + [(u - 1.0, v) for u, v in east[::-1]], 0.065, None, sides=False)
ribbon_wall('granite', east, 0.16, 0.0, 0.13, GRANITE, side='right')

# ---------------------------------------------------------------- 6. benches (cast iron + wood slats) on the north sidewalk


def bench(cu, cv, face=1, L=1.8):
    """face: +1 = sitter looks toward +v"""
    sg = face
    for du in (-L / 2 + 0.12, L / 2 - 0.12):
        box('metal', cu + du, cv, 0.05, 0.62, 0.0, 0.43, BLACK, top=True)                                 # cast-iron end frames
        box3('metal', P3(cu + du, cv - sg * 0.3, 0.4), P3(cu + du, cv - sg * 0.38, 0.82), 0.05, 0.06, BLACK)
        box('metal', cu + du, cv + sg * 0.05, 0.06, 0.55, 0.55, 0.6, BLACK)                               # armrest
    for k in range(4):
        box('paint', cu, cv - sg * 0.22 + sg * 0.15 * k, L, 0.1, 0.4, 0.44, WOOD)
    for k in range(3):
        yy = 0.52 + 0.11 * k
        box3('paint', P3(cu - L / 2, cv - sg * (0.31 + 0.025 * k), yy), P3(cu + L / 2, cv - sg * (0.31 + 0.025 * k), yy), 0.025, 0.085, WOOD)
    col_box(cu, cv, L, 0.65, 0, 0.6)


for u in (3.4, 8.6, 17.2, 21.6, -5.4, -9.8, -17.6):
    bench(u, -13.05, face=1)

# ---------------------------------------------------------------- 7. parked vans / car at the north curb (simple)


def vehicle(cu, cv, L, W, H, col, van=True):
    hb = 0.32
    box('paint', cu, cv, L, W, hb, H * (0.55 if not van else 0.9), col, bev=0.08)
    if van:
        box('paint', cu - 0.25, cv, L - 0.5, W - 0.04, H * 0.9, H, col, bev=0.12)
        box('paint', cu + L / 2 - 0.42, cv, 0.5, W - 0.08, H * 0.6, H * 0.9, col, bev=0.18)
        for sg in (-1, 1):
            acc('vinyl').face([P3(cu - L / 2 + 1.4, cv + sg * (W / 2 + 0.005), H * 0.62), P3(cu + L / 2 - 0.75, cv + sg * (W / 2 + 0.005), H * 0.62),
                               P3(cu + L / 2 - 0.75, cv + sg * (W / 2 + 0.005), H * 0.86), P3(cu - L / 2 + 1.4, cv + sg * (W / 2 + 0.005), H * 0.86)], None, (1, 1, 1), (sg * VX, 0, sg * VZ))
        acc('vinyl').face([P3(cu + L / 2 + 0.005, cv - W / 2 + 0.12, H * 0.62), P3(cu + L / 2 + 0.005, cv + W / 2 - 0.12, H * 0.62),
                           P3(cu + L / 2 - 0.25, cv + W / 2 - 0.15, H * 0.86), P3(cu + L / 2 - 0.25, cv - W / 2 + 0.15, H * 0.86)], None, (1, 1, 1), (UX, 0.4, UZ))
    else:
        box('paint', cu - 0.2, cv, L * 0.5, W - 0.12, H * 0.55, H, col, bev=0.15)
        for sg in (-1, 1):
            acc('vinyl').face([P3(cu - 0.2 - L * 0.23, cv + sg * (W / 2 - 0.055), H * 0.6), P3(cu - 0.2 + L * 0.23, cv + sg * (W / 2 - 0.055), H * 0.6),
                               P3(cu - 0.2 + L * 0.21, cv + sg * (W / 2 - 0.055), H * 0.95), P3(cu - 0.2 - L * 0.21, cv + sg * (W / 2 - 0.055), H * 0.95)], None, (1, 1, 1), (sg * VX, 0, sg * VZ))
    for du in (-L / 2 + 0.75, L / 2 - 0.8):
        for sg in (-1, 1):
            c = G(cu + du, cv + sg * (W / 2 - 0.12))
            ac = acc('paint'); n = 10; rw = 0.36
            for i in range(n):
                t0, t1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
                for side in (-0.11, 0.11):
                    pass
            # wheel as a short cylinder along v
            pts = [P3(cu + du, cv + sg * (W / 2 - 0.25), 0.36), P3(cu + du, cv + sg * (W / 2 + 0.01), 0.36)]
            tube('paint', pts, 0.35, 10, TYRE)
    col_box(cu, cv, L, W, 0, H)


vehicle(12.2, -10.25, 5.4, 2.0, 2.45, VAN, van=True)
vehicle(19.3, -10.3, 4.5, 1.8, 1.45, CAR, van=False)
vehicle(-13.3, -10.25, 5.2, 2.0, 2.3, VAN2, van=True)

# ---------------------------------------------------------------- 8. Hurtig frontage: raised beds with rhododendrons, small pines, boulders; sign board
HB = [(37.8, -8.5, 40.2, -2.6), (37.8, 3.0, 40.2, 9.4)]
for (u0, v0, u1, v1) in HB:
    poly = rect(u0, v0, u1, v1)
    slab('ground', poly, 0.26, None, MULCH, sides=False)
    ribbon_wall('granite', poly + [poly[0]], 0.2, 0.0, 0.32, GRANITE, side='left' if signed_area(poly) > 0 else 'right', ends=False)
    col_poly(poly, 0, 0.32)


def boulder(cu, cv, r, y=0.0, seed=0):
    rr = random.Random(seed)
    n, m = 7, 4
    rings = []
    for j in range(m + 1):
        ph = -0.15 + (math.pi / 2 + 0.15) * j / m
        rs = []
        for i in range(n):
            t = 2 * math.pi * i / n + rr.uniform(-0.15, 0.15)
            k = r * rr.uniform(0.8, 1.15)
            rs.append(P3(cu + math.cos(t) * math.cos(ph) * k * 1.2, cv + math.sin(t) * math.cos(ph) * k, y + math.sin(ph) * k * 0.75))
        rings.append(rs)
    ac = acc('granite'); c = P3(cu, cv, y + r * 0.2)
    colr = tuple(x * rr.uniform(0.75, 0.92) for x in GRANITE)
    for j in range(m):
        for i in range(n):
            i2 = (i + 1) % n
            f = [rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]]
            fc = [sum(p[t] for p in f) / 4 for t in range(3)]
            ac.face(f, [(i * 0.3, j * 0.3), (i2 * 0.3, j * 0.3), (i2 * 0.3, (j + 1) * 0.3), (i * 0.3, (j + 1) * 0.3)], colr, tuple(fc[t] - c[t] for t in range(3)))
    ac.face(rings[-1], None, colr, (0, 1, 0))


for i, (cu, cv, rr_) in enumerate([(38.4, -7.6, 0.45), (39.4, -3.6, 0.38), (38.5, -4.6, 0.3), (38.5, 4.0, 0.42), (39.5, 8.2, 0.5), (38.4, 7.0, 0.3)]):
    boulder(cu, cv, rr_, 0.24, 40 + i)
SB = (36.9, -1.9)
for dv in (-0.85, 0.85):
    box('paint', SB[0], SB[1] + dv, 0.1, 0.1, 0.0, 2.9, SIGNGREEN)
for dv in (-0.42, 0.42):
    box('paint', SB[0] - 0.02, SB[1] + dv, 0.06, 0.78, 1.05, 2.65, SIGNGREEN, bev=0.01)
box('paint', SB[0], SB[1], 0.14, 1.9, 2.65, 2.76, SIGNGREEN)
col_box(SB[0], SB[1], 0.2, 1.9, 0, 2.9)

# ---------------------------------------------------------------- 9. bins at the crescent curb (solar compactors + compost)
for a_, colr, h in ((8.0, BIGBELLY, 1.27), (15.0, BIGBELLY, 1.27), (0.5, COMPOST, 1.08)):
    p = pol(4.72, a_)
    rot = a_ + 90
    box('paint', p[0], p[1], 0.66, 0.62, Y_PL, Y_PL + h, colr, rot=rot, bev=0.03)
    if colr == BIGBELLY:
        box('paint', p[0], p[1], 0.6, 0.56, Y_PL + h, Y_PL + h + 0.05, lin('#1c2230'), rot=rot)          # solar panel lid
        box('paint', p[0] + math.cos(a_ * D2R) * -0.32, p[1] + math.sin(a_ * D2R) * -0.32, 0.4, 0.02, Y_PL + 0.75, Y_PL + 1.0, DGREY, rot=rot)
    col_circ(p[0], p[1], 0.42, 0, h)

# ---------------------------------------------------------------- 10. planting (treekit: bare honey locusts, pines, rhododendrons)
TREES = [   # u, v, height, dbh, crown base, seed  (positions: BPDA ortho trunks / 2024 LiDAR crowns)
    (TREE_CRES[0], TREE_CRES[1], 16.5, 0.58, 2.8, 11),     # crescent bed
    (4.9, -8.0, 17.5, 0.6, 2.6, 12),                       # south bulb-out
    (13.1, -13.6, 19.0, 0.66, 2.4, 13),                    # north sidewalk (LiDAR 195.5,17.5)
    (0.4, -14.1, 17.0, 0.58, 2.6, 14),
    (-13.3, -14.0, 17.5, 0.6, 2.5, 15),                    # LiDAR 171.0,27.7
    (24.9, -6.65, 15.5, 0.52, 2.7, 16),                    # NE corner (LiDAR 208.4,16.8)
    (24.7, 8.05, 13.5, 0.46, 2.6, 17),                     # SE corner (LiDAR 214.9,29.5)
    (-3.8, -5.6, 13.5, 0.46, 2.4, 18),                     # NW of the plaza (LiDAR 183.6,31.3)
    (3.9, 7.7, 12.5, 0.42, 2.4, 19),                       # S of the plaza (LiDAR 194.5,39.9)
    (-20.4, -4.3, 12.0, 0.42, 2.3, 20),                    # quad west tip (LiDAR 169.1,38.7)
    (-19.9, 7.6, 12.0, 0.42, 2.3, 21),                     # (LiDAR 175.2,50.0)
]
PINES = [(39.6, -5.4, 4.6, 31), (39.8, 5.9, 4.2, 32)]       # LiDAR 221.8,10.7 / 227.3,20.6 (~4.5 m)
RHODO = [(38.5, -8.0, 1.5), (39.4, -7.2, 1.3), (38.6, -6.0, 1.6), (39.5, -2.9, 1.2), (38.7, -3.5, 1.4),
         (38.6, 3.4, 1.5), (39.5, 3.6, 1.3), (38.6, 5.0, 1.6), (39.4, 7.3, 1.4), (38.6, 8.8, 1.5),
         (5.5, -3.0, 1.1), (5.9, 0.9, 1.0), (6.4, -2.3, 0.9)]
YEWS = [(T1[0] + 1.5, 6.7, 0.9), (T1[1] - 1.5, 6.7, 0.9), (T2[0] + 1.5, 6.4, 0.9), (T2[1] - 1.5, 6.4, 0.9)]

sys.path.insert(0, os.path.join(REPO, 'tools', 'blender'))
import treekit


def bl(u, v, y): x, z = G(u, v); return (x, -z, y)


kb = treekit.Batch('hr_trees_shrubs_treekit')
for (u, v, h, dbh, cb, seed) in TREES:
    y = 0.40 if (u, v) == TREE_CRES else (0.075 if v < LANE_S and v > LANE_N else 0.04)
    kb.bare_tree(seed, h, dbh, 'vase', bl(u, v, y), crown_base=cb)
    col_circ(u, v, dbh / 2 + 0.06, 0, 4.0)
for (u, v, h, seed) in PINES:
    kb.conifer(seed, h, 'fir', bl(u, v, 0.26), leaf_tint=(0.16, 0.24, 0.13))
for i, (u, v, s) in enumerate(RHODO):
    y = 0.26 if u > 30 else 0.40
    kb.shrub(60 + i, 'rhodo', s, bl(u, v, y), leaf_tint=[(0.22, 0.29, 0.15)] * 5 + [(0.3, 0.33, 0.17)])
for i, (u, v, s) in enumerate(YEWS):
    kb.shrub(80 + i, 'boxwood', s, bl(u, v, 0.03), leaf_tint=(0.17, 0.25, 0.13))

# ============================================================================ textures (numpy -> packed PNGs)
TS = 512


def img(name, arr):
    im = bpy.data.images.get(name) or bpy.data.images.new(name, TS, TS, alpha=False)
    a = np.ones((TS, TS, 4), np.float32); a[..., :3] = np.clip(arr, 0, 1)
    im.pixels.foreach_set(a[::-1].ravel())          # rows bottom-up
    im.file_format = 'PNG'; im.pack()
    return im


R = np.random.default_rng(7)


def noise(scale, oct=4):
    out = np.zeros((TS, TS), np.float32)
    for o in range(oct):
        n = max(2, int(scale * 2 ** o))
        g = R.random((n + 1, n + 1)).astype(np.float32); g[-1] = g[0]; g[:, -1] = g[:, 0]
        ys = np.linspace(0, n, TS, endpoint=False); i0 = ys.astype(int); f = ys - i0
        f = f * f * (3 - 2 * f)
        a = g[i0][:, i0] * (1 - f)[None, :] + g[i0][:, i0 + 1] * f[None, :]
        b = g[i0 + 1][:, i0] * (1 - f)[None, :] + g[i0 + 1][:, i0 + 1] * f[None, :]
        out += (a * (1 - f)[:, None] + b * f[:, None]) / 2 ** o
    return out / out.max()


yy, xx = np.mgrid[0:TS, 0:TS].astype(np.float32) / TS
# brick pavers 0.2 x 0.1 m, running bond (1 m tile)
row = np.floor(yy * 10); off = (row % 2) * 0.5
bx = (xx * 5 + off) % 1.0; by = (yy * 10) % 1.0
bid = (np.floor(xx * 5 + off) + row * 7) % 37
tone = (R.random(64)[bid.astype(int)] * 0.22 + 0.78)[..., None]
base = np.array([0.56, 0.27, 0.21])[None, None, :] * tone * (0.9 + 0.2 * noise(24, 3)[..., None])
mort = ((bx < 0.035) | (by < 0.07))[..., None]
brick = np.where(mort, np.array([0.55, 0.53, 0.5]) * (0.85 + 0.2 * noise(40, 2)[..., None]), base)
# granite: speckled light grey (x vertex colour)
sp = R.random((TS, TS)).astype(np.float32)
gran = (0.82 + 0.1 * noise(12, 4))[..., None] * np.ones(3)[None, None, :]
gran = np.where((sp > 0.93)[..., None], gran * 0.55, gran); gran = np.where((sp < 0.05)[..., None], np.minimum(1, gran * 1.18), gran)
# ground: gravel / mulch / lawn speckle (x vertex colour)
grd = (0.72 + 0.3 * noise(48, 3) + 0.25 * (R.random((TS, TS)) - 0.5))[..., None] * np.ones(3)[None, None, :]
# setts: 3 rows per tile height (0.12 m), ~0.11 m stones along 1 m, staggered; grey with dark joints
srow = np.floor(yy * 3); soff = (srow % 2) * 0.5
sx = (xx * 9 + soff) % 1.0; sy = (yy * 3) % 1.0
sid = (np.floor(xx * 9 + soff) + srow * 11) % 53
stone = (R.random(64)[sid.astype(int)] * 0.18 + 0.72)[..., None] * np.array([0.62, 0.61, 0.6])[None, None, :] * (0.9 + 0.15 * noise(30, 3)[..., None])
joint = ((sx < 0.06) | (sx > 0.97) | (sy < 0.06) | (sy > 0.96))[..., None]
setts = np.where(joint, np.array([0.27, 0.26, 0.25]), stone)

TEX = {'brick': img('hr_brick', brick), 'granite': img('hr_granite', gran), 'ground': img('hr_ground', grd), 'setts': img('hr_setts', setts)}

# ============================================================================ materials + objects
SPEC = {  # key: (material name, object name, tex, base, rough, metal, vcol, double, alpha)
    'fabric':  ('hr-tent-fabric', 'hr_tent_fabric', None, lin('#f1f0ec'), 0.78, 0.0, False, True, 1.0),
    'vinyl':   ('glassHR-tent-vinyl', 'hr_vinyl_windows_glass_doors', None, lin('#dfe7ea'), 0.06, 0.0, False, True, 0.3),
    'metal':   ('hr-metal', 'hr_frames_rails_fences_chairs', None, None, 0.42, 0.55, True, False, 1.0),
    'paint':   ('hr-paint', 'hr_decks_wood_hvac_ducts_vehicles', None, None, 0.72, 0.0, True, False, 1.0),
    'granite': ('hr-granite', 'hr_granite_blocks_curbs_steps', 'granite', None, 0.78, 0.0, True, False, 1.0),
    'brick':   ('hr-brick', 'hr_brick_paving_walls', 'brick', None, 0.9, 0.0, False, False, 1.0),
    'ground':  ('hr-ground', 'hr_gravel_mulch_lawn', 'ground', None, 0.97, 0.0, True, False, 1.0),
    'setts':   ('hr-setts', 'hr_plaza_setts', 'setts', None, 0.86, 0.0, False, False, 1.0),
}

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
scene = bpy.context.scene


def make_mat(key):
    mname, _, tex, base, rough, metal, vcol, dbl, alpha = SPEC[key]
    m = bpy.data.materials.get(mname) or bpy.data.materials.new(mname)
    m.use_nodes = True; nt = m.node_tree; bs = nt.nodes['Principled BSDF']
    bs.inputs['Roughness'].default_value = rough; bs.inputs['Metallic'].default_value = metal
    src = None
    if tex:
        tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = TEX[tex]; src = tn.outputs['Color']
    if vcol:
        cn = nt.nodes.new('ShaderNodeVertexColor'); cn.layer_name = 'Col'
        if src is not None:
            mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1.0
            nt.links.new(src, mx.inputs['A']); nt.links.new(cn.outputs['Color'], mx.inputs['B']); src = mx.outputs['Result']
        else: src = cn.outputs['Color']
    if src is not None: nt.links.new(src, bs.inputs['Base Color'])
    else: bs.inputs['Base Color'].default_value = (*base, 1)
    if alpha < 1:
        bs.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: m.blend_method = 'BLEND'
    m.use_backface_culling = not dbl
    return m


TRIS = {}
for key, a in A.items():
    if not a.F: continue
    mname, oname = SPEC[key][0], SPEC[key][1]
    me = bpy.data.meshes.new(oname)
    me.from_pydata([(p[0], -p[2], p[1]) for p in a.V], [], a.F)
    me.update()
    uvl = me.uv_layers.new(name='UVMap')
    uvf = []
    for poly in me.polygons:
        for li in poly.loop_indices: uvf += a.UV[me.loops[li].vertex_index]
    uvl.data.foreach_set('uv', uvf)
    if SPEC[key][6]:
        ca = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='POINT')
        cf = []
        for c in a.C: cf += (c[0], c[1], c[2], 1.0)
        ca.data.foreach_set('color', cf)
    me.materials.append(make_mat(key))
    ob = bpy.data.objects.new(oname, me); scene.collection.objects.link(ob)
    TRIS[oname] = a.tris
tob = kb.build(name='hr_trees_shrubs_treekit')
TRIS['hr_trees_shrubs_treekit'] = kb.tris
print('TRIS', json.dumps(TRIS), 'total', sum(TRIS.values()))

os.makedirs(os.path.dirname(OUTB), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUTB, compress=True)
print('SAVED', OUTB)

# ============================================================================ plan JSON for src/world/b/core/site-hurtig-robinson.js
AREA = rect(-21.6, -14.8, 43.8, 8.45)
plan = {
    'frame': {'c': list(C0), 'u': [round(UX, 5), round(UZ, 5)], 'v': [round(VX, 5), round(VZ, 5)]},
    'area': gpoly(AREA),
    'tents': [gpoly(rect(T1[0], TV0, T1[1], TV1)), gpoly(rect(T2[0], TV0, T2[1], TV1))],
    'plaza': {'c': r2(G(0, 0)), 'r': R_RING},
    'colliders': COL, 'walk': WALK,
    'teleport': {'p': r2(G(-1.5, -10.4)), 'yaw': 0},
    'tris': TRIS,
}
with open(PLAN, 'w') as f: json.dump(plan, f, separators=(',', ':'))
print('PLAN', PLAN)

# plan-sheet data (research only: tools in this folder draw it over the BPDA ortho)
SHEET = {
    'area': gpoly(AREA), 'tents': plan['tents'], 'plaza': plan['plaza'], 'crescent': gpoly(CRES), 'terrace': gpoly(TER),
    'crossing': gpoly(XB), 'landing': gpoly(LAND), 'ramp': gpoly(ramp_poly),
    'beds': [gpoly(rect(T1[0] + 0.2, TV1 + 0.95, T1[1] - 0.2, 7.7)), gpoly(rect(T2[0] + 0.3, TV1 + 0.95, T2[1] - 0.3, 7.15)),
             gpoly(rect(RA_U0 + 0.25, TC - 1.1, EB_U1, RV0 - 0.15))] + [gpoly(rect(*b)) for b in HB],
    'hvac': gpoly(rect(HV[0] - 1.15, HV[1] - 0.68, HV[0] + 1.15, HV[1] + 0.68)), 'panels': gpoly(rect(25.15, SF_V - 0.4, 27.75, SF_V + 0.05)),
    'trees': [r2(G(t[0], t[1])) + [t[2]] for t in TREES], 'pines': [r2(G(p[0], p[1])) for p in PINES],
    'benches': [r2(G(u, -13.05)) for u in (3.4, 8.6, 17.2, 21.6, -5.4, -9.8, -17.6)],
    'vans': [gpoly(rect(12.2 - 2.7, -11.25, 12.2 + 2.7, -9.25)), gpoly(rect(19.3 - 2.25, -11.2, 19.3 + 2.25, -9.4)), gpoly(rect(-13.3 - 2.6, -11.25, -13.3 + 2.6, -9.25))],
    'sign': r2(G(*SB)), 'drum': r2(G(*DRUM)), 'steps': gpoly(step1),
}
with open(os.path.join(HERE, 'sheet.json'), 'w') as f: json.dump(SHEET, f)
