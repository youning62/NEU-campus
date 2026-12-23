"""Science Quad dining tents (site-hurtig-robinson): headless Blender generator.

usage: blender -b --python research/buildings/site-hurtig-robinson/make_blend.py
  -> assets/blender/core/site-hurtig-robinson.blend   (one object per material, procedural textures packed)
  -> src/world/b/core/_site/hurtig-robinson-plan.json (colliders / walkables / keep-out / label for the JS module)
then: blender -b assets/blender/core/site-hurtig-robinson.blend --python tools/blender/blend2glb.py -- assets/glb/core/site-hurtig-robinson.glb
      node tools/gen-registry.mjs

Sources: BPDA 2023 ortho (PDDL; tent roofs, round plaza, beds, tree trunks), OSM (ODbL; service lanes, footway, lawn),
2024 City of Boston LiDAR tree centroids (tree positions), written description of the owner's street views (late summer;
rendered in winter: deciduous trees bare, rhododendrons / pines green). Everything here is procedural.

Round 4 (owner Street View screenshots hr-76/77/78, described in text): plaza re-fit to uv (0.4, 0.7) with granite /
brick / granite rings, aprons + granite steps on the north half of each plaza gable, large crescent beds (seat wall,
drums) on the south half, brick bands on both lanes, fenced lawn beds to the south curb, west-end AC / duct / cabinets.

Frame: all layout is in a local (u, v) frame with origin C = (189.3, 33.9) (game x east, z south, m; the plaza centre
is plan.json plaza.uv):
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
BLOCK = lin('#bdbab2'); ROOF = lin('#d9dbda'); RAFTER = lin('#bfc3c3'); VALANCE = lin('#ecebe6'); TRIM = lin('#8e9394')
SEAM = lin('#d5d6d2'); WINFR = lin('#62686b'); VAN = lin('#e8e8e6'); VAN2 = lin('#5a6470'); CAR = lin('#7a1f24'); TYRE = lin('#1a1a1a'); ASPH = lin('#4b4c4e')

# ============================================================================ geometry
Y_PL = 0.075      # round plaza top
Y_T = 0.37        # tent floor / terrace (two 0.15 risers above the plaza)
# placement source of truth: match/plan.json (site-photo-match); positions below are read from it, not typed here
PLAN_SRC = json.load(open(os.path.join(HERE, 'match', 'plan.json')))
assert max(abs(PLAN_SRC['frame']['c'][i] - C0[i]) for i in (0, 1)) < 1e-6 and abs(PLAN_SRC['frame']['u'][0] - UX) < 1e-4, 'plan.json frame != C0/U'
_T = PLAN_SRC['tents']
EAVE, RIDGE = _T['eave'], _T['ridge']
TV0, TV1 = _T['v0'], _T['v1']           # tent long walls (v)
TC = (TV0 + TV1) / 2; TW = TV1 - TV0
T1 = (_T['t1']['u0'], _T['t1']['u1'], _T['t1']['bays'])     # tent 1: u0, u1, bays (3.0 m)
T2 = (_T['t2']['u0'], _T['t2']['u1'], _T['t2']['bays'])     # tent 2
DOOR_W, DOOR_H = 1.9, 2.25
LANE_S, LANE_N = PLAN_SRC['lane']['v_south_curb'], PLAN_SRC['lane']['v_north_curb']   # north lane curbs (v)


SL = PLAN_SRC['south_lane']                     # south lane (City curbs; asphalt = ground layer road)


def point_in(q, poly):
    c = False
    for i in range(len(poly)):
        (x1, y1), (x2, y2) = poly[i], poly[i - 1]
        if (y1 > q[1]) != (y2 > q[1]) and q[0] < (x2 - x1) * (q[1] - y1) / (y2 - y1) + x1: c = not c
    return c


def lane_hc(v):
    """centre of the Hurtig (Forsyth St) lane in u at v (OSM service way)"""
    return 31.56 + (v + 9.5) * (30.95 - 31.56) / 20.5


# ---------------------------------------------------------------- 1. round plaza: concentric granite setts in granite / brick / granite rings
# re-fit round 4: centre on the City planimetric walkway circle + BPDA ortho (plan.json plaza.uv), rings from hr-77
_P = PLAN_SRC['plaza']
PC = tuple(_P['uv'])
R_SETT, R_G1, R_BRK, R_RING = _P['r_setts'], _P['r_g1'], _P['r_brick'], _P['r_ring']
Y_PV = 0.06                                  # brick paving round the plaza, between the tents (lane curb to lane curb)


def pcp(r, a): return (PC[0] + r * math.cos(a * D2R), PC[1] + r * math.sin(a * D2R))


PAVE = rect(T2[1], LANE_S, T1[0], SL['v_tent_curb'])
slab('brick', PAVE, Y_PV, None, sides=False)
cyl('setts', PC[0], PC[1], 0.36, Y_PL - 0.02, Y_PL, 16, (1, 1, 1), uvs=1.0)
r = 0.36
while r < R_SETT - 1e-3:
    r1 = min(R_SETT, r + 0.36)
    annulus('setts', PC[0], PC[1], r, r1, 0, 360, Y_PL, max(20, min(96, int(2 * math.pi * r1 / 0.45))), uvmode='polar')
    r = r1
annulus('granite', PC[0], PC[1], R_SETT, R_G1, 0, 360, Y_PL + 0.004, 72, GRANITE)
annulus('brick', PC[0], PC[1], R_G1, R_BRK, 0, 360, Y_PL, 80)
annulus('granite', PC[0], PC[1], R_BRK, R_RING, 0, 360, Y_PL + 0.004, 88, GRANITE, side_y0=Y_PV - 0.01)
WALK['flat'].append({'p': gpoly(arc(PC[0], PC[1], R_RING, 0, 360, 32)[:-1]), 'y': Y_PL})

# ---------------------------------------------------------------- 2. aprons + granite steps at the plaza gables, crescent beds, seat walls, drums
# hr-77 / hr-78: each tent has a brick apron at floor level along its plaza gable, two granite steps up to it on the
# NORTH half, and a large raised crescent bed (dark mulch, granite curb, the big locust) filling the SOUTH half between
# the curved seat wall (low brick, thick rounded granite cap, concave to the plaza) and the apron; the wall ends at a
# drum seat by the south lane and at the steps by the tent.


def sweep(k, pts, prof, col=(1, 1, 1), caps=True, uvs=1.0):
    """sweep a closed section prof [(offset left of travel, y), ...] along a (u, v) polyline (mitred)"""
    n = len(pts); rings = []
    for i in range(n):
        p = pts[i]; pa = pts[max(0, i - 1)]; pb = pts[min(n - 1, i + 1)]
        du, dv = pb[0] - pa[0], pb[1] - pa[1]; L = math.hypot(du, dv) or 1e-9
        nu, nv = -dv / L, du / L
        rings.append([P3(p[0] + nu * o, p[1] + nv * o, y) for o, y in prof])
    m = len(prof); ac = acc(k); oc = sum(o for o, _ in prof) / m; yc = sum(y for _, y in prof) / m
    run = 0.0
    for i in range(n - 1):
        L = math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1])
        du, dv = (pts[i + 1][0] - pts[i][0]) / (L or 1), (pts[i + 1][1] - pts[i][1]) / (L or 1)
        for j in range(m):
            j2 = (j + 1) % m
            om, ym = (prof[j][0] + prof[j2][0]) / 2 - oc, (prof[j][1] + prof[j2][1]) / 2 - yc
            nh = (-dv * om * UX + du * om * VX, ym, -dv * om * UZ + du * om * VZ)
            ac.face([rings[i][j], rings[i + 1][j], rings[i + 1][j2], rings[i][j2]],
                    [(run * uvs, prof[j][1] * uvs), ((run + L) * uvs, prof[j][1] * uvs), ((run + L) * uvs, prof[j2][1] * uvs), (run * uvs, prof[j2][1] * uvs)], col, nh)
        run += L
    if caps:
        for i, i2 in ((0, 1), (n - 1, n - 2)):
            d = (pts[i][0] - pts[i2][0], pts[i][1] - pts[i2][1])
            ac.face(rings[i], [(o * uvs, y * uvs) for o, y in prof], col, (d[0] * UX + d[1] * VX, 0, d[0] * UZ + d[1] * VZ))


def rounded_prof(w, y0, y1, rr, n=4):
    """section w wide (centred), y0..y1, top corners rounded with radius rr"""
    pr = [(-w / 2, y0), (w / 2, y0)]
    for i in range(n + 1):
        t = math.pi / 2 * i / n; pr.append((w / 2 - rr + rr * math.cos(t), y1 - rr + rr * math.sin(t)))
    for i in range(n + 1):
        t = math.pi / 2 + math.pi / 2 * i / n; pr.append((-w / 2 + rr + rr * math.cos(t), y1 - rr + rr * math.sin(t)))
    return pr


def dome_end(k, cu, cv, r, y0, y1, rr, col, n=14):
    """vertical cylinder r, y0..y1 with a rounded top edge (radius rr): rounded wall ends, drum caps"""
    cyl(k, cu, cv, r, y0, y1 - rr, n, col, top=False)
    lay = 3
    for i in range(lay):
        t0, t1 = math.pi / 2 * i / lay, math.pi / 2 * (i + 1) / lay
        cyl(k, cu, cv, r - rr + rr * math.cos(t0), y1 - rr + rr * math.sin(t0), y1 - rr + rr * math.sin(t1), n, col,
            top=(i == lay - 1), r1=r - rr + rr * math.cos(t1))


# aprons (brick at tent-floor level, granite coping on the plaza edge)
APRONS = {}
for key, (tu0, tu1), edge_u in (('t1', (PLAN_SRC['aprons']['t1']['u0'], PLAN_SRC['aprons']['t1']['u1']), PLAN_SRC['aprons']['t1']['u0']),
                                ('t2', (PLAN_SRC['aprons']['t2']['u0'], PLAN_SRC['aprons']['t2']['u1']), PLAN_SRC['aprons']['t2']['u1'])):
    ap = rect(tu0, TV0, tu1, TV1)
    slab('brick', ap, Y_T, Y_PV - 0.01, (1, 1, 1))
    WALK['flat'].append({'p': gpoly(ap), 'y': Y_T})
    box('granite', edge_u, TC, 0.2, TW, Y_T - 0.05, Y_T + 0.008, GRANITE)                 # coping on the plaza edge
    APRONS[key] = ap
# two granite steps (bottom tread top 0.165, upper 0.27, apron 0.37), on the north half of each gable
STEPS = {}
_S = PLAN_SRC['steps']; TR = _S['tread']
for key, sg in (('t1', 1), ('t2', -1)):
    s_ = _S[key]; ub = s_['u_bottom']
    for k_, ytop in enumerate(_S['tops']):
        ua, ub_ = ub + sg * TR * k_, ub + sg * TR * (k_ + 1)
        box('granite', (ua + ub_) / 2, (s_['v0'] + s_['v1']) / 2, TR + 0.01, s_['v1'] - s_['v0'], Y_PV - 0.01, ytop, GRANITE_D, bev=0.015)
        WALK['flat'].append({'p': gpoly(rect(min(ua, ub_), s_['v0'], max(ua, ub_), s_['v1'])), 'y': ytop})
    eu = ub + sg * 2 * TR                                                                    # apron edge
    STEPS[key] = rect(min(ub, eu), s_['v0'], max(ub, eu), s_['v1'])
    # apron edge north of the steps is a 0.3 m step-up: collider
    col_line([(eu, TV0), (eu, s_['v0'])], 0, Y_T)

_B = PLAN_SRC['beds']; BED_Y, CURB_Y, WALL_Y = _B['y'], _B['curb_y'], _B['wall_y']
RW = R_RING + 0.27                                     # seat-wall centre line
BEDS, DRUMS, PEREN = {}, [], []
prr = random.Random(77)
for key in ('se', 'sw'):
    b = _B[key]; a0, a1 = b['wall_a']
    edge = [tuple(p) for p in b['edge']]
    # bed = curbed edge (steps corner -> apron -> island curb -> walkway edge -> drum) + the wall's outer face back to the steps
    wa = arc(PC[0], PC[1], RW + 0.25, a1, a0, 24) if key == 'se' else arc(PC[0], PC[1], RW + 0.25, a0, a1, 24)
    poly = edge + wa
    if signed_area(poly) < 0: poly = poly[::-1]
    slab('ground', poly, BED_Y, Y_PV - 0.01, MULCH, sides=False)
    ribbon_wall('granite', edge, 0.2, Y_PV - 0.01, CURB_Y, GRANITE, side='center', ends=True)   # granite curb
    col_poly(poly, 0, WALL_Y)
    BEDS[key] = poly
    # seat wall along the ring, rounded end at the steps, drum at the lane end
    sw = arc(PC[0], PC[1], RW, a0, a1, 18)
    sweep('brick', sw, rounded_prof(0.46, Y_PV - 0.01, 0.32, 0.06), (1, 1, 1), caps=False)
    sweep('granite', sw, rounded_prof(0.56, 0.30, WALL_Y, 0.08), GRANITE, caps=False)
    e_step = sw[0] if key == 'se' else sw[-1]
    dome_end('brick', e_step[0], e_step[1], 0.23, Y_PV - 0.01, 0.32, 0.06, (1, 1, 1))
    dome_end('granite', e_step[0], e_step[1], 0.28, 0.30, WALL_Y, 0.08, GRANITE)
    col_line(sw, 0, WALL_Y)
    dr = pcp(b['drum']['r'], b['drum']['a'])
    dome_end('brick', dr[0], dr[1], 0.36, Y_PV - 0.01, 0.33, 0.04, (1, 1, 1))
    dome_end('granite', dr[0], dr[1], 0.42, 0.31, 0.47, 0.08, GRANITE)
    col_circ(dr[0], dr[1], 0.42, 0, 0.47)
    DRUMS.append(dr)
    # low shaggy perennials scattered through the bed (clear of the tree and the curbs)
    tr = next(t['uv'] for t in PLAN_SRC['trees'] if t['name'] == b['tree']) if b['tree'] else (1e3, 1e3)
    if b.get('tree_pit'):                     # granite-curbed mulch pit in the paving (hr-78 tree, south of the bed)
        (tu, tv), ts = b['tree_pit']['uv'], b['tree_pit']['size']
        tp = rect(tu - ts / 2, tv - ts / 2, tu + ts / 2, tv + ts / 2)
        slab('ground', tp, Y_PV + 0.01, None, MULCH, sides=False)
        ribbon_wall('granite', tp + [tp[0]], 0.12, Y_PV - 0.01, Y_PV + 0.07, GRANITE, side='left', ends=False)
    us = [p[0] for p in poly]; vs = [p[1] for p in poly]
    n_ok, tries = 0, 0
    while n_ok < (11 if key == 'sw' else 7) and tries < 600:
        tries += 1
        q = (prr.uniform(min(us), max(us)), prr.uniform(min(vs), max(vs)))
        if not point_in(q, offset_line(poly, 0.45 if signed_area(poly) > 0 else -0.45, closed=True)): continue
        if math.dist(q, tr) < 1.0 or any(math.dist(q, p[:2]) < 0.75 for p in PEREN): continue
        PEREN.append((q[0], q[1], 0.36 + 0.12 * prr.random())); n_ok += 1
BED_TREES = {tuple(next(t['uv'] for t in PLAN_SRC['trees'] if t['name'] == _B[k]['tree'])) for k in ('se', 'sw') if _B[k]['tree']}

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
                pu, py = pu * 1.5, py * 1.5
                acc(met).face([qq(ua - pu, ya - py), qq(ub - pu, yb - py), qq(ub + pu, yb + py), qq(ua + pu, ya + py)], None, WINFR, nv)
            um = s0 + wm + ww / 2
            acc(met).face([qq(um - 0.025, sill), qq(um + 0.025, sill), qq(um + 0.025, spring + rise), qq(um - 0.025, spring + rise)], None, WINFR, nv)
            acc(met).face([qq(s0 + wm, spring - 0.025), qq(s1 - wm, spring - 0.025), qq(s1 - wm, spring + 0.025), qq(s0 + wm, spring + 0.025)], None, WINFR, nv)
            # zip-panel seams beside the window (fabric welds read as faint grey lines)
            for us_ in (s0 + wm * 0.5, s1 - wm * 0.5):
                acc(fab).face([qq(us_ - 0.012, Y_T + 0.05), qq(us_ + 0.012, Y_T + 0.05), qq(us_ + 0.012, EAVE - 0.05), qq(us_ - 0.012, EAVE - 0.05)], None, SEAM, nv)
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
        acc(fab).face([q(TV0, EAVE), q(TV1, EAVE), q(TC, RIDGE)], None, lin('#e2e3e1'), nu)
        acc(fab).face([P3(us + dn * 0.012, TV0, EAVE - 0.05), P3(us + dn * 0.012, TV1, EAVE - 0.05), P3(us + dn * 0.012, TV1, EAVE + 0.03), P3(us + dn * 0.012, TV0, EAVE + 0.03)], None, TRIM, nu)   # eave line strap
        # gable posts
        for vv in (TV0 + TW / 4, TV1 - TW / 4):
            box('metal', us, vv, 0.14, 0.12, Y_T, roofy(vv), ALU)
        # gable rafters along the pitched roof outline, outside the fabric, + rake valance band
        for vs, sg in ((TV0, -1), (TV1, 1)):
            box3('metal', P3(us + dn * 0.05, vs, EAVE), P3(us + dn * 0.05, TC, RIDGE), 0.1, 0.16, ALU)
            ve = vs + sg * 0.18; ye = EAVE - (RIDGE - EAVE) / (TW / 2) * 0.18
            ug = us + dn * 0.13
            acc(fab).face([P3(ug, ve, ye - 0.3), P3(ug, TC, RIDGE - 0.3), P3(ug, TC, RIDGE), P3(ug, ve, ye)], None, VALANCE, nu)
            acc(fab).face([P3(ug + dn * 0.003, ve, ye - 0.3), P3(ug + dn * 0.003, TC, RIDGE - 0.3), P3(ug + dn * 0.003, TC, RIDGE - 0.19), P3(ug + dn * 0.003, ve, ye - 0.19)], None, lin('#7d8283'), nu)
    # ---- roof (fabric) with a small overhang + eave valance
    ov = 0.18
    cuts = [u0 - 0.12]
    for b in range(bays + 1):
        s_ = u0 + b * bay
        cuts += [max(u0 - 0.12, s_ - 0.14), min(u1 + 0.12, s_ + 0.14)]
    cuts.append(u1 + 0.12); cuts = sorted(set(round(c, 4) for c in cuts))
    for vs in (TV0, TV1):
        sg = -1 if vs == TV0 else 1
        ve = vs + sg * ov; ye = EAVE - (RIDGE - EAVE) / (TW / 2) * ov
        nr = (sg * VX * 0.4, 1, sg * VZ * 0.4)
        for i in range(len(cuts) - 1):
            a_, b_ = cuts[i], cuts[i + 1]
            band = any(abs((a_ + b_) / 2 - (u0 + k * bay)) < 0.15 for k in range(bays + 1))
            acc(fab).face([P3(a_, ve, ye), P3(b_, ve, ye), P3(b_, TC, RIDGE), P3(a_, TC, RIDGE)], None, RAFTER if band else ROOF, nr)
        acc(fab).face([P3(u0 - 0.12, ve, ye - 0.42), P3(u1 + 0.12, ve, ye - 0.42), P3(u1 + 0.12, ve, ye), P3(u0 - 0.12, ve, ye)], None, VALANCE, (sg * VX, 0, sg * VZ))
        acc(fab).face([P3(u0 - 0.12, ve + sg * 0.003, ye - 0.42), P3(u1 + 0.12, ve + sg * 0.003, ye - 0.42), P3(u1 + 0.12, ve + sg * 0.003, ye - 0.36), P3(u0 - 0.12, ve + sg * 0.003, ye - 0.36)], None, TRIM, (sg * VX, 0, sg * VZ))
    box3('fabric', P3(u0 - 0.12, TC, RIDGE + 0.02), P3(u1 + 0.12, TC, RIDGE + 0.02), 0.3, 0.06, RAFTER)      # ridge cap
    # ---- frame: posts, eave beams, rafters, ridge
    for b in range(bays + 1):
        s = u0 + b * bay
        for vs in (TV0, TV1):
            box('metal', s, vs, 0.14, 0.16, Y_T, EAVE + 0.05, ALU)
            box('metal', s, vs, 0.3, 0.3, Y_T, Y_T + 0.02, GALV)                                   # base plate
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
    """grey concrete ballast (jersey) blocks at the tent posts, all on timber shims (hr-76)"""
    bay = (u1 - u0) / bays; k = 0
    spots = []
    for b in range(bays + 1):
        s = u0 + b * bay
        for vs, sg in ((TV0, -1), (TV1, 1)):
            spots.append((s, vs + sg * 0.45, 0.0, 1.2, 0.8))
    if gable_w:
        for vv in (TV0 + TW / 4, TV1 - TW / 4): spots.append((u0 - 0.5, vv, west_y, 0.8, 1.2))
    if gable_e:
        for vv in (TV0 + TW / 4, TV1 - TW / 4): spots.append((u1 + 0.5, vv, east_y, 0.8, 1.2))
    for (cu, cv, y0, lu, lv) in spots:
        sk = True; k += 1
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

# ---------------------------------------------------------------- 4. gravel / mulch strips, fenced beds, ramp, mechanical
for (u0, u1) in ((T1[0], T1[1]), (T2[0], T2[1])):
    slab('ground', rect(u0, LANE_S + 0.02, u1, TV0), 0.03, None, GRAVEL, sides=False)          # north gravel strip to the lane curb
    slab('ground', rect(u0, TV1, u1, TV1 + 0.85), 0.03, None, GRAVEL, sides=False)             # south gravel strip
slab('ground', rect(T2[0] - 0.95, LANE_S + 0.02, T2[0], TV1 + 0.85), 0.03, None, GRAVEL, sides=False)  # tent 2 west end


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


def fenced_bed(u0, v0, u1, v1, fence_sides, mulch_side='n', fence_h=0.9):
    poly = rect(u0, v0, u1, v1)
    slab('ground', poly, 0.025, None, LAWN, sides=False)
    if mulch_side == 'n': slab('ground', rect(u0, v0, u1, v0 + 0.6), 0.03, None, MULCH, sides=False)
    elif mulch_side == 'w': slab('ground', rect(u0, v0, u0 + 0.6, v1), 0.03, None, MULCH, sides=False)
    ribbon_wall('granite', poly + [poly[0]], 0.15, 0.0, 0.12, GRANITE, side='left' if signed_area(poly) > 0 else 'right', ends=False)
    for s in fence_sides:
        if s == 's': picket_fence([(u0 + 0.08, v1 - 0.075), (u1 - 0.08, v1 - 0.075)], h=fence_h)
        if s == 'n': picket_fence([(u0 + 0.08, v0 + 0.075), (u1 - 0.08, v0 + 0.075)], h=fence_h)
        if s == 'e': picket_fence([(u1 - 0.075, v0 + 0.08), (u1 - 0.075, v1 - 0.08)], h=fence_h)
        if s == 'w': picket_fence([(u0 + 0.075, v0 + 0.08), (u0 + 0.075, v1 - 0.08)], h=fence_h)


def smoke_sign(u, v, face_v=1, face_u=0):
    """red 'SMOKE-FREE CAMPUS' plate on the fence (blank red panel with a white band; the text is not modelled)"""
    if face_u:
        box('paint', u, v, 0.02, 0.46, 0.45, 0.76, lin('#b3262b'))
        box('paint', u + 0.012 * face_u, v, 0.005, 0.38, 0.56, 0.62, WHITE)
    else:
        box('paint', u, v, 0.46, 0.02, 0.45, 0.76, lin('#b3262b'))
        box('paint', u, v + 0.012 * face_v, 0.38, 0.005, 0.56, 0.62, WHITE)


# lawn + mulch beds in front of the tents out to the south-lane curb, ~1.1 m black picket fence on a granite curb (hr-76);
# tent 2's bed runs past the tent's west end round the quad-SW locust
_FB = PLAN_SRC['fenced_beds']; FB_V1, FB_H = _FB['v1'], _FB['fence_h']
FBEDS = [rect(T1[0] + 0.2, TV1 + 0.95, T1[1] - 0.2, FB_V1), rect(_FB['t2_u0'], TV1 + 0.95, T2[1] - 0.3, FB_V1)]
fenced_bed(T1[0] + 0.2, TV1 + 0.95, T1[1] - 0.2, FB_V1, 'swe', fence_h=FB_H)
fenced_bed(_FB['t2_u0'], TV1 + 0.95, T2[1] - 0.3, FB_V1, 'swe', fence_h=FB_H)
_EQ = PLAN_SRC['equipment']
for sm in _EQ['smoke_signs']:
    su, sv = sm['uv']
    if sm['face'] == 'w': smoke_sign(su - 0.02, sv, face_u=-1)
    else: smoke_sign(su, sv + 0.02, 1)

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
slab('ground', rect(T1[1], LANE_S + 0.02, lane_hc(-3) - 2.6, TC - 1.3), 0.03, None, GRAVEL, sides=False)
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

# west end of tent 1 (hr-78, left of the tent): grey AC / generator unit on the paving north of the steps, black flexible
# duct lying on the ground into the tent's north wall, three electrical cabinets on posts on the gravel strip
AW = tuple(_EQ['ac_west']['uv']); aw_l, aw_w, aw_h = _EQ['ac_west']['size']
box('paint', AW[0], AW[1], aw_l, aw_w, Y_PV, Y_PV + 0.12, DGREY)                                     # skid
box('paint', AW[0], AW[1], aw_l - 0.06, aw_w - 0.06, Y_PV + 0.12, Y_PV + aw_h, lin('#9a9d9c'), bev=0.04)
for k_ in range(5):                                                                                     # louvres on the long faces
    for sg in (-1, 1):
        box('paint', AW[0] - 0.45 + 0.22 * k_, AW[1] + sg * (aw_w / 2 - 0.02), 0.12, 0.02, Y_PV + 0.45, Y_PV + 1.0, DGREY)
cyl('paint', AW[0] - 0.3, AW[1], 0.3, Y_PV + aw_h, Y_PV + aw_h + 0.04, 12, DGREY)
col_box(AW[0], AW[1], aw_l, aw_w, 0, Y_PV + aw_h)
dw = [P3(AW[0] + aw_l / 2 - 0.05, AW[1] + 0.12, 0.5), P3(AW[0] + aw_l / 2 + 0.2, AW[1] + 0.2, 0.21), P3(7.55, -5.6, 0.2),
      P3(7.8, -5.45, 0.45), P3(7.9, -5.15, 0.95), P3(7.97, -4.95, 1.25)]
dpw = catmull(dw, 4)
tube('paint', dpw, 0.2, 10, lin('#202224'))
for i in range(1, len(dpw) - 1, 2):
    tube('paint', [dpw[i], tuple(dpw[i][j] + (dpw[i + 1][j] - dpw[i][j]) * 0.25 for j in range(3))], 0.215, 10, lin('#2c2e30'))
CW = tuple(_EQ['cabinets_west']['uv'])
for k_ in range(_EQ['cabinets_west']['n']):
    cu = CW[0] - 0.55 + 0.55 * k_
    for du in (-0.16, 0.16):
        box('metal', cu + du, CW[1] + 0.05, 0.05, 0.05, 0.0, 1.5, GALV)                               # posts
    box('paint', cu, CW[1] - 0.04, 0.44, 0.22, 0.75, 1.35, GREYPANEL, bev=0.01)
    box('paint', cu + 0.13, CW[1] - 0.16, 0.03, 0.03, 0.98, 1.12, DGREY)
    box('metal', cu, CW[1] + 0.02, 0.04, 0.04, 0.0, 0.75, DGREY)                                       # conduit down
col_box(CW[0], CW[1], 1.6, 0.4, 0, 1.5)

# ---------------------------------------------------------------- 5. north lane: brick bands, granite curbs, bulb-outs + tongues, crossing
HW = lambda v: lane_hc(v) - 2.5            # Hurtig lane west edge
LB, LG = PLAN_SRC['lane']['brick_tent'], PLAN_SRC['lane']['gutter']
for (ua, ub) in ((5.8, HW(-7.6)), (-21.5, -2.0)):
    # hr-76 (round 4): from the tent side out, granite curb, 1.5 m brick band, asphalt, 0.5 m brick gutter, granite curb
    slab('brick', rect(ua, LANE_S - LB, ub, LANE_S), 0.05, None, sides=False)
    slab('ground', rect(ua, LANE_N + LG, ub, LANE_S - LB), 0.045, None, ASPH, sides=False)
    slab('brick', rect(ua, LANE_N, ub, LANE_N + LG), 0.05, None, sides=False)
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
# south lane (hr-76): tent-side granite curb, 1.5 m brick band, the ground layer's asphalt, 0.5 m brick gutter; at the WSW
# junction with the cross street brick aprons fan out round both corners and the asphalt ends in a rounded tongue
SV0, SV1, SU0, SU1 = SL['v_tent_curb'], SL['v_far_curb'], SL['u0'], SL['u1']
FU = -19.5                                                 # bands run east of here; the fan apron west of it
slab('brick', rect(FU, SV0, SU1, SV0 + SL['brick_tent']), 0.045, None, sides=False)
slab('brick', rect(FU, SV1 - SL['gutter'], SU1, SV1), 0.045, None, sides=False)
ribbon_wall('granite', [(SU1, SV0), (SU0 + 0.9, SV0)] + arc(SU0 + 0.9, SV0 - 0.9, 0.9, 90, 180, 5)[1:], 0.16, 0.0, 0.15, GRANITE, side='left', ends=True)
FAN = [(FU, SV0), (SU0 + 0.9, SV0)] + arc(SU0 + 0.9, SV0 - 0.9, 0.9, 90, 180, 5)[1:] + \
      [(SU0 - 0.9, SV0 - 1.6), (SL['fan_u'] + 0.4, SV0 - 1.3), (SL['fan_u'], SV0 + 1.0), (SL['fan_u'] - 0.2, 12.0),
       (SL['fan_u'], SV1 - 0.6), (SL['fan_u'] + 0.9, SV1 + 0.35), (-22.8, SV1), (FU, SV1)]
slab('brick', FAN, 0.045, None, sides=False)
_TG = SL['tongue']; tr_ = (_TG['v1'] - _TG['v0']) / 2; tcu = _TG['u_end'] + tr_
TONGUE = [(FU + 0.02, _TG['v0']), (tcu, _TG['v0'])] + arc(tcu, (_TG['v0'] + _TG['v1']) / 2, tr_, -90, -270, 14)[1:-1] + [(tcu, _TG['v1']), (FU + 0.02, _TG['v1'])]
slab('ground', TONGUE, 0.05, None, ASPH, sides=False)
# Hurtig lane: brick bands + granite curbs on both edges
vv = [LANE_S + i * 1.0 for i in range(15)] + [8.45]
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
BR = PLAN_SRC['equipment']['benches_robinson']          # Robinson side of the south lane (hr-76 right, hr-77 left)
for u in BR['u']:
    bench(u, BR['v'], face=-1)

# ---------------------------------------------------------------- 7. parked vans / car at the north curb (simple)


def body(cu, cv, prof, W, col, c=0.07):
    """side profile prof [(s, y)] (CCW, s along +u) extruded across v (width W) with chamfered edges"""
    if signed_area(prof) < 0: prof = prof[::-1]
    inner = offset_line(prof, c, closed=True)          # left of travel = inward for CCW
    ac = acc('paint'); n = len(prof)
    Q = lambda p, w: P3(cu + p[0], cv + w, p[1])
    for i in range(n):
        j = (i + 1) % n
        ds, dy = prof[j][0] - prof[i][0], prof[j][1] - prof[i][1]
        nsx, nsy = dy, -ds                              # outward (right of travel)
        nh = (nsx * UX, nsy, nsx * UZ)
        hw = W / 2 - c
        ac.face([Q(prof[i], -hw), Q(prof[j], -hw), Q(prof[j], hw), Q(prof[i], hw)], None, col, nh)
        for sg in (-1, 1):
            ac.face([Q(prof[i], sg * hw), Q(prof[j], sg * hw), Q(inner[j], sg * W / 2), Q(inner[i], sg * W / 2)], None, col,
                    (nsx * UX + sg * VX, nsy, nsx * UZ + sg * VZ))
    for sg in (-1, 1):
        ac.face([Q(p, sg * W / 2) for p in inner], None, col, (sg * VX, 0, sg * VZ))


def flat_on_side(cu, cv, pts, w, col, sg):
    acc('paint').face([P3(cu + s_, cv + sg * w, y) for s_, y in pts], None, col, (sg * VX, 0, sg * VZ))


def wheels(cu, cv, L, W, fr, rr, rad=0.36):
    for s_ in (fr, rr):
        for sg in (-1, 1):
            wa, wb = sg * (W / 2 - 0.27), sg * (W / 2 + 0.005); ring = [(rad * math.cos(2 * math.pi * k / 14), rad * math.sin(2 * math.pi * k / 14)) for k in range(14)]
            for k in range(14):
                (a1, b1), (a2, b2) = ring[k], ring[(k + 1) % 14]
                acc('paint').face([P3(cu + s_ + a1, cv + wa, rad + b1), P3(cu + s_ + a2, cv + wa, rad + b2), P3(cu + s_ + a2, cv + wb, rad + b2), P3(cu + s_ + a1, cv + wb, rad + b1)],
                                  None, TYRE, ((a1 + a2) * UX, b1 + b2, (a1 + a2) * UZ))
            acc('paint').face([P3(cu + s_ + a, cv + wb, rad + b) for a, b in ring], None, TYRE, (sg * VX, 0, sg * VZ))
            cyl_v = [P3(cu + s_ + 0.2 * math.cos(2 * math.pi * k / 10), cv + sg * (W / 2 + 0.008), rad + 0.2 * math.sin(2 * math.pi * k / 10)) for k in range(10)]
            acc('paint').face(cyl_v, None, lin('#55595d'), (sg * VX, 0, sg * VZ))
            flat_on_side(cu, cv, [(s_ - rad - 0.12, 0.42), (s_ + rad + 0.12, 0.42), (s_ + rad + 0.05, rad + 0.32), (s_ - rad - 0.05, rad + 0.32)], W / 2 + 0.004, lin('#191b1d'), sg)


def van(cu, cv, col, L=5.95, W=2.05, H=2.55):
    """high-roof panel van (Ram ProMaster / Ford Transit type): sloped short hood, raked windscreen, black bumpers"""
    h = L / 2
    prof = [(-h, 0.42), (h, 0.42), (h, 0.98), (h - 0.14, 1.1), (h - 0.8, 1.3), (h - 1.42, H - 0.06), (h - 1.6, H)] + [(-h + 0.24 + 0.24 * math.cos(math.radians(a_)), H - 0.24 + 0.24 * math.sin(math.radians(a_))) for a_ in (90, 112.5, 135, 157.5, 180)]
    body(cu, cv, prof, W, col, 0.08)
    DG = lin('#1a1e22'); GL = lin('#46515a')
    # windscreen (on the raked face), cab side windows, rear door glazing + split
    ws = [(h - 0.83, 1.36, -W / 2 + 0.16), (h - 0.83, 1.36, W / 2 - 0.16), (h - 1.38, H - 0.14, W / 2 - 0.2), (h - 1.38, H - 0.14, -W / 2 + 0.2)]
    acc('paint').face([P3(cu + a_ + 0.01, cv + w_, y_ + 0.01) for a_, y_, w_ in ws], None, GL, (UX * 0.8, 0.6, UZ * 0.8))
    for sg in (-1, 1):
        flat_on_side(cu, cv, [(h - 2.05, 1.42), (h - 0.95, 1.42), (h - 1.45, H - 0.2), (h - 2.05, H - 0.2)], W / 2 + 0.003, GL, sg)
        flat_on_side(cu, cv, [(-h + 0.25, 0.95), (h - 0.25, 0.95), (h - 0.25, 1.0), (-h + 0.25, 1.0)], W / 2 + 0.003, lin('#141a26'), sg)   # body crease
        flat_on_side(cu, cv, [(h - 2.12, 0.5), (h - 2.09, 0.5), (h - 2.09, H - 0.1), (h - 2.12, H - 0.1)], W / 2 + 0.004, DG, sg)      # door seam
        flat_on_side(cu, cv, [(-0.4, 0.5), (-0.37, 0.5), (-0.37, H - 0.1), (-0.4, H - 0.1)], W / 2 + 0.004, DG, sg)                  # slider seam
        box('paint', cu + h - 1.75, cv + sg * (W / 2 + 0.12), 0.1, 0.22, 1.55, 1.95, DG)                                                # mirror
    for w_ in (-0.5, 0.5):
        acc('paint').face([P3(cu - h - 0.004, cv + w_ + d, y_) for d, y_ in ((-0.38, 1.6), (0.38, 1.6), (0.38, 2.2), (-0.38, 2.2))], None, GL, (-UX, 0, -UZ))
    acc('paint').face([P3(cu - h - 0.005, cv + d, y_) for d, y_ in ((-0.015, 0.5), (0.015, 0.5), (0.015, H - 0.28), (-0.015, H - 0.28))], None, DG, (-UX, 0, -UZ))
    box('paint', cu + h + 0.02, cv, 0.18, W + 0.04, 0.32, 0.62, DG)          # front bumper
    box('paint', cu - h - 0.02, cv, 0.16, W + 0.02, 0.32, 0.6, DG)           # rear bumper
    for sg in (-1, 1):                                                         # vertical tail-light strips at the rear corners
        for (ya, yb, tc) in ((0.72, 1.42, lin('#9c1616')), (1.42, 1.56, lin('#c9791c'))):
            acc('paint').face([P3(cu - h - 0.006, cv + sg * (W / 2 - 0.16), ya), P3(cu - h - 0.006, cv + sg * (W / 2 - 0.05), ya),
                               P3(cu - h - 0.006, cv + sg * (W / 2 - 0.05), yb), P3(cu - h - 0.006, cv + sg * (W / 2 - 0.16), yb)], None, tc, (-UX, 0, -UZ))
    box('paint', cu + h + 0.004, cv, 0.04, W - 0.5, 0.66, 0.95, DG)          # grille
    for sg in (-1, 1): box('paint', cu + h - 0.04, cv + sg * (W / 2 - 0.25), 0.1, 0.3, 0.95, 1.08, lin('#d8dadb'))   # headlights
    wheels(cu, cv, L, W, h - 0.95, -h + 1.15)
    col_box(cu, cv, L, W, 0, H)


def car(cu, cv, col, L=4.7, W=1.83):
    h = L / 2
    prof = [(-h, 0.36), (h, 0.36), (h, 0.74), (h - 0.95, 0.92), (h - 1.75, 1.42), (-h + 1.25, 1.45), (-h + 0.35, 1.0), (-h, 0.92)]
    body(cu, cv, prof, W, col, 0.09)
    DG = lin('#121519')
    for sg in (-1, 1):
        flat_on_side(cu, cv, [(-h + 0.5, 0.99), (h - 1.0, 0.96), (h - 1.7, 1.37), (-h + 1.28, 1.39)], W / 2 + 0.004, lin('#3c464e'), sg)
        flat_on_side(cu, cv, [(-0.12, 0.98), (-0.05, 0.98), (-0.05, 1.4), (-0.12, 1.4)], W / 2 + 0.006, col, sg)          # B pillar
    GLc = lin('#3c464e')
    for (sa, ya), (sb, yb), nu in (((h - 1.02, 0.97), (h - 1.7, 1.39), 1), ((-h + 0.42, 1.05), (-h + 1.2, 1.42), -1)):
        nn = (nu * UX * (yb - ya), abs(sb - sa), nu * UZ * (yb - ya))
        acc('paint').face([P3(cu + sa + nu * 0.01, cv - W / 2 + 0.17, ya + 0.01), P3(cu + sa + nu * 0.01, cv + W / 2 - 0.17, ya + 0.01),
                           P3(cu + sb + nu * 0.01, cv + W / 2 - 0.22, yb + 0.01), P3(cu + sb + nu * 0.01, cv - W / 2 + 0.22, yb + 0.01)], None, GLc, nn)
    box('paint', cu + h + 0.01, cv, 0.12, W, 0.3, 0.55, DG); box('paint', cu - h - 0.01, cv, 0.12, W, 0.3, 0.55, DG)
    wheels(cu, cv, L, W, h - 0.85, -h + 0.9, 0.33)
    col_box(cu, cv, L, W, 0, 1.45)


NAVY = lin('#27375a')
for vh in PLAN_SRC['vehicles']:
    (van if vh['kind'] == 'van' else car)(vh['uv'][0], vh['uv'][1], lin(vh['color']))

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

# ---------------------------------------------------------------- 9. twin solar compactor on the tent-1 apron by the steps; SW sign board + lamp
CP = tuple(_EQ['compactor']['uv'])
for dv in (-0.33, 0.33):
    box('paint', CP[0], CP[1] + dv, 0.66, 0.6, Y_T, Y_T + 1.05, COMPOST, bev=0.03)                    # green body
    box('paint', CP[0], CP[1] + dv, 0.68, 0.62, Y_T + 1.05, Y_T + 1.25, lin('#1b1d1f'), bev=0.02)     # black head
    box('paint', CP[0], CP[1] + dv, 0.6, 0.55, Y_T + 1.25, Y_T + 1.29, lin('#1c2230'))                # solar lid
    box('paint', CP[0] - 0.34, CP[1] + dv, 0.02, 0.4, Y_T + 0.8, Y_T + 1.0, lin('#1b1d1f'))           # hopper handle (plaza side)
col_box(CP[0], CP[1], 0.7, 1.3, Y_T, Y_T + 1.3)
SB2 = tuple(_EQ['signboard']['uv'])                       # two-panel information board facing the cross street (west)
for dv in (-0.85, 0.85):
    box('paint', SB2[0], SB2[1] + dv, 0.1, 0.1, 0.0, 2.4, SIGNGREEN)
for dv in (-0.42, 0.42):
    box('paint', SB2[0] - 0.02, SB2[1] + dv, 0.06, 0.78, 0.8, 2.2, SIGNGREEN, bev=0.01)
box('paint', SB2[0], SB2[1], 0.14, 1.9, 2.2, 2.3, SIGNGREEN)
col_box(SB2[0], SB2[1], 0.2, 1.9, 0, 2.4)
LP = tuple(_EQ['lamp']['uv'])                             # black lamp post
cyl('metal', LP[0], LP[1], 0.13, 0.0, 0.6, 10, BLACK, r1=0.08)
cyl('metal', LP[0], LP[1], 0.06, 0.6, 3.9, 8, BLACK)
cyl('metal', LP[0], LP[1], 0.12, 3.9, 4.3, 8, lin('#d9d4c4'), r1=0.18)
cyl('metal', LP[0], LP[1], 0.2, 4.3, 4.42, 8, BLACK, r1=0.05)
col_circ(LP[0], LP[1], 0.14, 0, 3.0)

# ---------------------------------------------------------------- 10. planting (treekit: bare honey locusts, pines, rhododendrons)
# heights = City of Boston 2024 LiDAR tree centroid (ft -> m) where one sits within 2 m of the trunk; the three marked
# "est." have no own centroid (their crowns merge with neighbours) and take the height of their nearest LiDAR neighbours.
# Crown spread = 0.92 x height (honey locust: about as wide as tall); dbh 0.45-0.6 m with height.
_HL = [(t['uv'][0], t['uv'][1], t['h'], t['fork'], t['stems'], t['seed']) for t in PLAN_SRC['trees']]   # u, v, height, fork, stems, seed
TREES = [(u, v, h, PLAN_SRC['trees'][i]['spread'], round(0.45 + 0.15 * max(0.0, min(1.0, (h - 11.0) / 7.0)), 2), fk, ns, sd)
         for i, (u, v, h, fk, ns, sd) in enumerate(_HL)]      # u, v, height, spread, dbh, fork, stems, seed
PINES = [(p['uv'][0], p['uv'][1], p['h'], p['seed']) for p in PLAN_SRC['pines']]       # LiDAR 221.8,10.7 / 227.3,20.6 (~4.5 m)
RHODO = [(38.5, -8.0, 1.5), (39.4, -7.2, 1.3), (38.6, -6.0, 1.6), (39.5, -2.9, 1.2), (38.7, -3.5, 1.4),
         (38.6, 3.4, 1.5), (39.5, 3.6, 1.3), (38.6, 5.0, 1.6), (39.4, 7.3, 1.4), (38.6, 8.8, 1.5),
         ]
YEWS = [(T1[0] + 1.5, 6.7, 0.9), (T1[1] - 1.5, 6.7, 0.9), (T2[0] + 1.5, 6.4, 0.9), (T2[1] - 1.5, 6.4, 0.9)]

sys.path.insert(0, os.path.join(REPO, 'tools', 'blender'))
import treekit


def bl(u, v, y): x, z = G(u, v); return (x, -z, y)


kb = treekit.Batch('hr_trees_shrubs_treekit', leaves=True)   # seasons: leaf layer (leaf_treekit)
BARK_RIDGE, BARK_FURROW, BARK_LIMB = treekit._lin('#786b60'), treekit._lin('#2b2622'), treekit._lin('#5a524b')


def resample(pts, radii, step):
    """subdivide a polyline (and its radii) into segments of about 'step' m (bark rings close enough for furrows)"""
    P, R = [pts[0]], [radii[0]]
    for i in range(len(pts) - 1):
        L = math.dist(pts[i], pts[i + 1]); n = max(1, int(round(L / step)))
        for k in range(1, n + 1):
            f = k / n
            P.append(tuple(pts[i][j] + (pts[i + 1][j] - pts[i][j]) * f for j in range(3))); R.append(radii[i] + (radii[i + 1] - radii[i]) * f)
    return P, R


def bark_tube(pts, radii, sides, twist, rr, step=0.4):
    """furrowed bark into the treekit batch (material 0 = treekit_bark, vertex coloured; treekit has no bark texture):
    ridge / furrow vertices alternate (radius ~1.1 / 0.84, grey-brown plates / near-black furrows), the pattern spirals
    by 'twist' radians over the tube and is broken up ring by ring (phase wobble, per-vertex plate colour and radius)"""
    pts, radii = resample(pts, radii, step)
    base = len(kb.V); prev = None; n = len(pts); ph = 0.0
    for i, p in enumerate(pts):
        d = treekit._n(tuple(pts[min(i + 1, n - 1)][k] - pts[max(i - 1, 0)][k] for k in range(3)))
        a, b = treekit._perp(d) if prev is None else prev
        a = treekit._n(treekit._cross(b, d)) if prev is not None else a; b = treekit._cross(d, a); prev = (a, b)
        ph += rr.uniform(-0.12, 0.12)
        tw = twist * i / max(1, n - 1) + ph; jr = 1 + rr.uniform(-0.035, 0.035)
        for k in range(sides):
            t = 2 * math.pi * k / sides + tw; ridge = k % 2 == 0
            if ridge:
                r = radii[i] * jr * rr.uniform(1.04, 1.15)
                c = tuple(x * rr.uniform(0.7, 1.25) for x in BARK_RIDGE)
            else:
                r = radii[i] * jr * rr.uniform(0.8, 0.88)
                c = tuple(x * rr.uniform(0.8, 1.1) for x in BARK_FURROW)
            kb.V.append(tuple(p[j] + (a[j] * math.cos(t) + b[j] * math.sin(t)) * r for j in range(3)))
            kb.UV.append((0.0, 0.0)); kb.C.append(c)
    for i in range(n - 1):
        for k in range(sides):
            k2 = (k + 1) % sides
            kb.F.append((base + i * sides + k, base + i * sides + k2, base + (i + 1) * sides + k2, base + (i + 1) * sides + k))
            kb.M.append(0); kb.tris += 2


def hl_stem(rr, loc, sd, h, r0, crown_r):
    """one leaning stem: gently bowed, twisting, tapering furrowed tube + treekit limbs / twig cards (vase settings)"""
    nseg = 7; pa, pb = treekit._perp(sd); ba = rr.uniform(0, 2 * math.pi); bow = rr.uniform(0.03, 0.06) * h
    bd = tuple(pa[j] * math.cos(ba) + pb[j] * math.sin(ba) for j in range(3))
    pts, rad = [], []
    for k in range(nseg + 1):
        t = k / nseg; z = h * 0.93 * t; o = math.sin(math.pi * t) * bow
        pts.append(tuple(loc[j] + sd[j] * z + bd[j] * o for j in range(3)))
        rad.append(max(0.014, r0 * (1 - t) ** 1.15 + 0.01))
    bark_tube(pts[:5], rad[:5], 12 if r0 > 0.1 else 10, rr.uniform(0.4, 0.7) * rr.choice((-1, 1)), rr, 0.5)
    kb._tube(pts[4:], rad[4:], 6, BARK_LIMB)                      # thin upper leader: plain treekit tube

    def at(t):
        x = t * nseg; i = min(nseg - 1, int(x)); f = x - i
        return (tuple(pts[i][j] + (pts[i + 1][j] - pts[i][j]) * f for j in range(3)), rad[i] + (rad[i + 1] - rad[i]) * f)
    tf, n1, spread = 0.12, 5, 44; ga = rr.uniform(0, 2 * math.pi)
    for k in range(n1):
        t = tf + (0.9 - tf) * (k + rr.uniform(0.1, 0.9)) / n1
        p, rt = at(min(1.0, t / 0.93))
        ga += 2.39996 + rr.uniform(-0.3, 0.3)
        el = math.radians(spread + rr.uniform(-8, 8)) * (1.0 - 0.45 * (t - tf) / (1 - tf))
        d = treekit._n((math.cos(ga) * math.sin(el), math.sin(ga) * math.sin(el), math.cos(el)))
        L = min(h * (1 - t) * 1.1, crown_r / max(0.25, math.sin(el))) * rr.uniform(0.75, 1.0)
        kb._limb(rr, p, d, L, max(0.012, rt * 0.55), 1, 0.5, 3, 1.15, BARK_LIMB)
    top, _ = at(1.0)
    kb._cross_cards(top, (0, 0, 1), min(1.4, h * 0.14) * 1.15, 'twig', rr)


def honeylocust(seed, loc, h, spread, dbh, fork, nst):
    """honey locust: short furrowed trunk forking low (~2.3-2.6 m) into 2-3 leaning, twisting stems, broad open crown.
    Uses treekit Batch internals (_limb, _cross_cards, _perp, _lin, materials) from here; treekit itself is unchanged."""
    rr = random.Random(seed * 31 + 7)
    r0 = dbh / 2
    fp = (loc[0] + rr.uniform(-0.08, 0.08), loc[1] + rr.uniform(-0.08, 0.08), loc[2] + fork)
    bark_tube([(loc[0], loc[1], loc[2] - 0.12), (loc[0], loc[1], loc[2] + 0.25), (loc[0], loc[1], loc[2] + 1.3),
               ((loc[0] + fp[0]) / 2, (loc[1] + fp[1]) / 2, loc[2] + fork * 0.8), (fp[0], fp[1], fp[2] - 0.25), (fp[0], fp[1], fp[2] + 0.1)],
              [r0 * 1.25, r0 * 1.08, r0, r0 * 0.97, r0 * 0.9, r0 * 0.7], 16, rr.uniform(0.3, 0.6), rr, 0.3)
    a0 = rr.uniform(0, 2 * math.pi)
    for k in range(nst):
        a = a0 + 2 * math.pi * k / nst + rr.uniform(-0.35, 0.35)
        lean = rr.uniform(0.36, 0.52)
        sd = treekit._n((math.cos(a) * lean, math.sin(a) * lean, 1.0))
        sh = (h - fork) * rr.uniform(0.92, 1.02) / sd[2]
        hl_stem(rr, (fp[0] - sd[0] * 0.45, fp[1] - sd[1] * 0.45, fp[2] - 0.45), sd, sh, r0 * (0.68 if nst == 2 else 0.58), spread / 2 * 0.72)


def flatten(i0, loc, sxy, sz):
    """squash the plant added since vertex i0 about its base: wider and lower"""
    for i in range(i0, len(kb.V)):
        x, y, z = kb.V[i]
        kb.V[i] = (loc[0] + (x - loc[0]) * sxy, loc[1] + (y - loc[1]) * sxy, loc[2] + (z - loc[2]) * sz)


TREE_TRIS = []
for (u, v, h, sp, dbh, fork, nst, seed) in TREES:
    y = BED_Y if (u, v) in BED_TREES else (Y_PV if (LANE_S < v < SL['v_tent_curb'] and T2[1] < u < T1[0]) else 0.04)
    t0 = kb.tris
    honeylocust(seed, bl(u, v, y), h, sp, dbh, fork, nst)
    TREE_TRIS.append(kb.tris - t0)
    col_circ(u, v, dbh / 2 + 0.06, 0, 4.0)
# low shaggy perennials (0.3-0.5 m) in the crescent bed, winter tan / olive: a flattened leafy mound + dry stems
WINTER = [(0.45, 0.4, 0.25), (0.38, 0.36, 0.22), (0.5, 0.43, 0.28), (0.32, 0.32, 0.19)]
for i, (u, v, s) in enumerate(PEREN):
    loc = bl(u, v, BED_Y)
    i0 = len(kb.V); kb.shrub(120 + i, 'boxwood', s * 1.45, loc, leaf_tint=WINTER); flatten(i0, loc, 1.6, 0.55)
    i0 = len(kb.V); kb.shrub(140 + i, 'winter_bare', s * 1.1, loc); flatten(i0, loc, 1.35, 0.85)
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
    'fabric':  ('hr-tent-fabric', 'hr_tent_fabric', None, None, 0.78, 0.0, True, True, 1.0),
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
print('TREE_TRIS', TREE_TRIS)
print('TRIS', json.dumps(TRIS), 'total', sum(TRIS.values()))

os.makedirs(os.path.dirname(OUTB), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUTB, compress=True)
print('SAVED', OUTB)

# ============================================================================ plan JSON for src/world/b/core/site-hurtig-robinson.js
_A = PLAN_SRC['area']
AREA = [(_A['u0'], _A['v0']), (_A['u1'], _A['v0']), (_A['u1'], 8.45), (SU1, 8.45), (SU1, _A['v1']), (SL['fan_u'] - 0.6, _A['v1']),
        (SL['fan_u'] - 0.6, 6.6), (_A['u0'], 6.6)]
plan = {
    'frame': {'c': list(C0), 'u': [round(UX, 5), round(UZ, 5)], 'v': [round(VX, 5), round(VZ, 5)]},
    'area': gpoly(AREA),
    'tents': [gpoly(rect(T1[0], TV0, T1[1], TV1)), gpoly(rect(T2[0], TV0, T2[1], TV1))],
    'plaza': {'c': r2(G(*PC)), 'r': R_RING},
    'colliders': COL, 'walk': WALK,
    'teleport': {'p': r2(G(-1.5, -10.4)), 'yaw': 0},
    'tris': TRIS,
}
with open(PLAN, 'w') as f: json.dump(plan, f, separators=(',', ':'))
print('PLAN', PLAN)

# plan-sheet data (research only: tools in this folder draw it over the BPDA ortho)
SHEET = {
    'area': gpoly(AREA), 'tents': plan['tents'], 'plaza': plan['plaza'], 'crescent': gpoly(BEDS['se']), 'crescent2': gpoly(BEDS['sw']),
    'terrace': gpoly(APRONS['t1']), 'apron2': gpoly(APRONS['t2']), 'crossing': gpoly(XB), 'landing': gpoly(LAND), 'ramp': gpoly(ramp_poly),
    'fan': gpoly(FAN), 'tongue': gpoly(TONGUE),
    'beds': [gpoly(b) for b in FBEDS] + [gpoly(rect(RA_U0 + 0.25, TC - 1.1, EB_U1, RV0 - 0.15))] + [gpoly(rect(*b)) for b in HB],
    'hvac': gpoly(rect(HV[0] - 1.15, HV[1] - 0.68, HV[0] + 1.15, HV[1] + 0.68)), 'panels': gpoly(rect(25.15, SF_V - 0.4, 27.75, SF_V + 0.05)),
    'hvac2': gpoly(rect(AW[0] - aw_l / 2, AW[1] - aw_w / 2, AW[0] + aw_l / 2, AW[1] + aw_w / 2)), 'panels2': gpoly(rect(CW[0] - 0.8, CW[1] - 0.3, CW[0] + 0.8, CW[1] + 0.1)),
    'compactor': gpoly(rect(CP[0] - 0.35, CP[1] - 0.65, CP[0] + 0.35, CP[1] + 0.65)),
    'trees': [r2(G(t[0], t[1])) + [t[3]] for t in TREES], 'pines': [r2(G(p[0], p[1])) for p in PINES],
    'benches': [r2(G(u, -13.05)) for u in (3.4, 8.6, 17.2, 21.6, -5.4, -9.8, -17.6)] + [r2(G(u, BR['v'])) for u in BR['u']],
    'vans': [gpoly(rect(vh['uv'][0] - 2.7, vh['uv'][1] - 1.0, vh['uv'][0] + 2.7, vh['uv'][1] + 1.0)) for vh in PLAN_SRC['vehicles']],
    'sign': r2(G(*SB)), 'sign2': r2(G(*SB2)), 'lamp': r2(G(*LP)), 'drum': r2(G(*DRUMS[0])), 'drums': [r2(G(*d)) for d in DRUMS],
    'steps': gpoly(STEPS['t1']), 'steps2': gpoly(STEPS['t2']),
}
with open(os.path.join(HERE, 'sheet.json'), 'w') as f: json.dump(SHEET, f)
