"""St Botolph Street pedestrian way + side courts (site-st-botolph-way): headless Blender generator.

usage: blender -b --python research/buildings/site-st-botolph-way/make_blend.py
  -> assets/blender/core/site-st-botolph-way.blend   (one object per material + one treekit object, textures packed)
  -> src/world/b/core/_site/st-botolph-way-plan.json  (colliders / walkables / pits / keep-outs / label for the JS module)
  -> research/buildings/site-st-botolph-way/sheet.json (plan-sheet data, read by plan_sheet.py)
then: blender -b assets/blender/core/site-st-botolph-way.blend --python tools/blender/blend2glb.py -- assets/glb/core/site-st-botolph-way.glb
      node tools/gen-registry.mjs

Sources: BPDA 2023 ortho (PDDL), OSM (ODbL: St Botolph St ways, Forsyth lane service way, footway to Ell Hall, Mugar
courtyard landuse=grass, natural=tree points), Mugar / Hastings / East Village / Cullinane module footprints, and the
owner's written description of his street views (late summer; rendered in winter). Everything here is procedural.

Frames (game x east, z south, metres; Blender = (x, -z, y)):
  WAY  origin (164.4, -34.9) = NW corner of Mugar's NE wing north face f4; u along f4 (ENE), v away from Mugar (NNW).
       Mugar f4 v = 0 (u 0..21.4); Hastings S face v 11.3 (u -13.5..7.6); East Village glass bay v 10.8 (u 10..29);
       Dodge SE face v 10.5..9.5 (u -18.6..-47.7); Mugar NW-wing bump: end face u -23.7 (v -1.15..3.95), N face v 3.9,
       Mugar U courtyard u -19.1..0, v -22.8..-1.1.
  LANE origin (183.3, -45.0) = Mugar NE corner; s along Mugar's east face f3 (SSE, toward the Science Quad), r east.
  CUL  origin (216.2, -59.5) = Cullinane NE corner; a along Cullinane's east face (SSE), b east.
"""
import bpy, json, math, os, random, subprocess, sys, tempfile
import numpy as np

bpy.ops.wm.read_factory_settings(use_empty=True)

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUTB = os.path.join(REPO, 'assets/blender/core/site-st-botolph-way.blend')
PLAN = os.path.join(REPO, 'src/world/b/core/_site/st-botolph-way-plan.json')
PFX = 'sbw'


def frame(o, t):
    L = math.hypot(*t); tx, tz = t[0] / L, t[1] / L
    nx, nz = tz, -tx
    return lambda u, v: (o[0] + u * tx + v * nx, o[1] + u * tz + v * nz), (tx, tz), (nx, nz)


WF, WT, WN = frame((164.4, -34.9), (18.9, -10.1))
LF, LT, LN = frame((183.3, -45.0), (21.2, 39.8))
CF, CT, CN = frame((216.2, -59.5), (15.96, 28.94))


def r2(p): return [round(p[0], 2), round(p[1], 2)]
def M(F, pts): return [F(*p) for p in pts]
def rect(u0, v0, u1, v1): return [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]


def lin(h):
    if isinstance(h, str):
        h = h.lstrip('#'); h = tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in h)


rnd = random.Random(2911)

# ============================================================================ geometry helpers (game coords)


def pip(x, z, p):
    c = False
    for i in range(len(p)):
        a, b = p[i], p[i - 1]
        if (a[1] > z) != (b[1] > z) and x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]: c = not c
    return c


def sarea(p): return sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2


def earclip(poly):
    """triangulate a simple polygon (x, z) -> index triples"""
    n = len(poly); idx = list(range(n))
    if sarea(poly) < 0: idx.reverse()
    out = []; guard = 0
    while len(idx) > 3 and guard < 5000:
        guard += 1; m = len(idx); done = False
        for i in range(m):
            a, b, c = idx[i - 1], idx[i], idx[(i + 1) % m]
            A, B, C = poly[a], poly[b], poly[c]
            cr = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])
            if cr <= 1e-9: continue
            ok = True
            for j in idx:
                if j in (a, b, c): continue
                P = poly[j]
                d1 = (B[0] - A[0]) * (P[1] - A[1]) - (B[1] - A[1]) * (P[0] - A[0])
                d2 = (C[0] - B[0]) * (P[1] - B[1]) - (C[1] - B[1]) * (P[0] - B[0])
                d3 = (A[0] - C[0]) * (P[1] - C[1]) - (A[1] - C[1]) * (P[0] - C[0])
                if d1 >= -1e-9 and d2 >= -1e-9 and d3 >= -1e-9: ok = False; break
            if ok:
                out.append((a, b, c)); idx.pop(i); done = True; break
        if not done: break
    if len(idx) == 3: out.append(tuple(idx))
    return out


class Acc:
    def __init__(self, key): self.key = key; self.V = []; self.F = []; self.UV = []; self.C = []

    def face(self, pts, uvs=None, col=(1, 1, 1), nh=None):
        n = [0.0, 0.0, 0.0]
        for i in range(len(pts)):
            a, b = pts[i], pts[(i + 1) % len(pts)]
            n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1])
        if uvs is None: uvs = [(0, 0)] * len(pts)
        if nh is not None and n[0] * nh[0] + n[1] * nh[1] + n[2] * nh[2] < 0: pts = pts[::-1]; uvs = uvs[::-1]
        b = len(self.V)
        self.V += [tuple(p) for p in pts]; self.UV += [tuple(t) for t in uvs]; self.C += [tuple(col)] * len(pts)
        self.F.append(tuple(range(b, b + len(pts))))

    @property
    def tris(self): return sum(len(f) - 2 for f in self.F)


A = {}
def acc(k): return A.setdefault(k, Acc(k))


def top(k, poly, y, col=(1, 1, 1), uvs=1.0, down=False):
    a = acc(k)
    for t in earclip(poly):
        pts = [(poly[i][0], y, poly[i][1]) for i in t]
        a.face(pts, [(p[0] * uvs, -p[2] * uvs) for p in pts], col, (0, -1, 0) if down else (0, 1, 0))


def sides(k, poly, y0, y1, col=(1, 1, 1), uvs=1.0, closed=True, inward=False, skip=()):
    a = acc(k); L0 = 0.0; n = len(poly)
    for i in range(n if closed else n - 1):
        if i in skip: continue
        p, q = poly[i], poly[(i + 1) % n]
        L = math.hypot(q[0] - p[0], q[1] - p[1])
        if L < 1e-4: continue
        nx, nz = (q[1] - p[1]) / L, -(q[0] - p[0]) / L
        mx, mz = (p[0] + q[0]) / 2 + nx * 0.01, (p[1] + q[1]) / 2 + nz * 0.01
        if closed and pip(mx, mz, poly) != inward: nx, nz = -nx, -nz
        yy0 = y0(p) if callable(y0) else y0; yy0b = y0(q) if callable(y0) else y0
        yy1 = y1(p) if callable(y1) else y1; yy1b = y1(q) if callable(y1) else y1
        f = [(p[0], yy0, p[1]), (q[0], yy0b, q[1]), (q[0], yy1b, q[1]), (p[0], yy1, p[1])]
        a.face(f, [(L0 * uvs, yy0 * uvs), ((L0 + L) * uvs, yy0b * uvs), ((L0 + L) * uvs, yy1b * uvs), (L0 * uvs, yy1 * uvs)], col, (nx, 0, nz))
        L0 += L


def prism(k, poly, y0, y1, col=(1, 1, 1), uvs=1.0, tcol=None, tk=None, has_top=True):
    if has_top: top(tk or k, poly, y1, tcol or col, uvs)
    sides(k, poly, y0, y1, col, uvs)


def obox(k, cx, cz, t, lu, lv, y0, y1, col=(1, 1, 1), uvs=1.0, tcol=None, tk=None, has_top=True):
    tx, tz = t; L = math.hypot(tx, tz); tx, tz = tx / L, tz / L; nx, nz = tz, -tx
    p = [(cx + sx * lu / 2 * tx + sy * lv / 2 * nx, cz + sx * lu / 2 * tz + sy * lv / 2 * nz) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    prism(k, p, y0, y1, col, uvs, tcol, tk, has_top)
    return p


def bar(k, p0, p1, w, h=None, col=(1, 1, 1), caps=False):
    """square-ish beam along a 3D segment"""
    h = h or w
    d = (p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); L = math.sqrt(sum(c * c for c in d))
    if L < 1e-5: return
    dn = (d[0] / L, d[1] / L, d[2] / L)
    s = (dn[2], 0.0, -dn[0]); sl = math.hypot(s[0], s[2])
    s = (1.0, 0.0, 0.0) if sl < 1e-4 else (s[0] / sl, 0.0, s[2] / sl)
    u = (s[1] * dn[2] - s[2] * dn[1], s[2] * dn[0] - s[0] * dn[2], s[0] * dn[1] - s[1] * dn[0])
    cs = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
    ring = lambda P: [(P[0] + s[0] * a + u[0] * b, P[1] + s[1] * a + u[1] * b, P[2] + s[2] * a + u[2] * b) for a, b in cs]
    r0, r1 = ring(p0), ring(p1); ac = acc(k)
    for i in range(4):
        j = (i + 1) % 4
        mid = ((cs[i][0] + cs[j][0]) / 2, (cs[i][1] + cs[j][1]) / 2)
        nh = (s[0] * mid[0] + u[0] * mid[1], s[1] * mid[0] + u[1] * mid[1], s[2] * mid[0] + u[2] * mid[1])
        ac.face([r0[i], r0[j], r1[j], r1[i]], [(0, 0), (w, 0), (w, L), (0, L)], col, nh)
    if caps:
        ac.face(r1, None, col, dn); ac.face(r0[::-1], None, col, (-dn[0], -dn[1], -dn[2]))


def cyl(k, x, z, r, y0, y1, n=10, col=(1, 1, 1), has_top=True, r1=None):
    r1 = r if r1 is None else r1; a = acc(k)
    for i in range(n):
        a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        p = [(x + r * math.cos(a0), y0, z + r * math.sin(a0)), (x + r * math.cos(a1), y0, z + r * math.sin(a1)),
             (x + r1 * math.cos(a1), y1, z + r1 * math.sin(a1)), (x + r1 * math.cos(a0), y1, z + r1 * math.sin(a0))]
        a.face(p, [(i / n * 2 * math.pi * r, y0), ((i + 1) / n * 2 * math.pi * r, y0), ((i + 1) / n * 2 * math.pi * r, y1), (i / n * 2 * math.pi * r, y1)], col,
               (math.cos((a0 + a1) / 2), 0, math.sin((a0 + a1) / 2)))
    if has_top and r1 > 0: a.face([(x + r1 * math.cos(2 * math.pi * i / n), y1, z + r1 * math.sin(2 * math.pi * i / n)) for i in range(n)], None, col, (0, 1, 0))


def ywall(k, pts, y0, y1, col, uvs=1.0, nh=None):
    """open polyline wall (single faces); nh: normal hint (x, z) for all segments or None"""
    a = acc(k); L0 = 0.0
    for i in range(len(pts) - 1):
        p, q = pts[i], pts[i + 1]; L = math.hypot(q[0] - p[0], q[1] - p[1])
        f = [(p[0], y0, p[1]), (q[0], y0, q[1]), (q[0], y1, q[1]), (p[0], y1, p[1])]
        a.face(f, [(L0 * uvs, y0 * uvs), ((L0 + L) * uvs, y0 * uvs), ((L0 + L) * uvs, y1 * uvs), (L0 * uvs, y1 * uvs)], col, (nh[0], 0, nh[1]) if nh else None)
        L0 += L


def seg_pts(p, q, step):
    L = math.hypot(q[0] - p[0], q[1] - p[1]); n = max(1, int(round(L / step)))
    return [(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n) for i in range(n + 1)]


# ============================================================================ plan data for the JS module
COL = {'polylines': [], 'polygons': [], 'circles': [], 'boxes': []}
WALK = {'flat': [], 'ramps': []}
def col_line(pts, y0, y1): COL['polylines'].append({'p': [r2(p) for p in pts], 'y0': round(y0, 2), 'y1': round(y1, 2)})
def col_poly(pts, y0, y1): COL['polygons'].append({'p': [r2(p) for p in pts], 'y0': round(y0, 2), 'y1': round(y1, 2)})
def col_circ(x, z, r, y0, y1): COL['circles'].append({'x': round(x, 2), 'z': round(z, 2), 'r': round(r, 2), 'y0': round(y0, 2), 'y1': round(y1, 2)})
def walk_flat(pts, y): WALK['flat'].append({'p': [r2(p) for p in pts], 'y': round(y, 3)})
def walk_ramp(pts, a, b, ya, yb): WALK['ramps'].append({'p': [r2(p) for p in pts], 'a': r2(a), 'b': r2(b), 'ya': round(ya, 3), 'yb': round(yb, 3)})


# ============================================================================ colours
C = {k: lin(v) for k, v in {
    'white': '#ffffff', 'conc': '#bdb8ae', 'conc2': '#a9a49a', 'concD': '#8f8b84', 'granite': '#9c9a96', 'graniteD': '#4a4b4d',
    'castst': '#c9b8a2', 'pink': '#c99f8e', 'buff': '#c4bbaf', 'black': '#1d1f21', 'steel': '#b9bdc0', 'galv': '#a8adb0',
    'grey': '#7d8184', 'bin': '#8b9094', 'wood': '#7a5a3c', 'wood2': '#8d6b48', 'glassD': '#262b30', 'mulch': '#4a3426',
    'gravel': '#9a907f', 'asph': '#3e3f41', 'lawn': '#6d7046', 'soil': '#4d3a2b', 'yellow': '#d7b23a', 'red': '#a3242c',
    'pipe': '#8a7f72', 'unit': '#c8cccd', 'dark': '#2b2d2f', 'brickacc': '#7a4a3a', 'paintW': '#e9e6df',
}.items()}

Y_WAY, Y_ASPH, Y_SW, Y_COURT = 0.08, 0.095, 0.155, 0.07
PIT = -1.0                                         # areaway floor
SB = {'paths': [], 'pts': {}}                      # plan-sheet data

# ============================================================================ 1. the brick way (WAY frame)
EV_V = lambda u: 11.26 + 0.019 * (u - 28.8)        # East Village St Botolph face
WAY = [(-51.0, -1.3), (-32.9, -1.3), (-32.9, 4.75), (-25.4, 4.75), (-25.4, 3.9), (-23.7, 3.9), (-23.7, -1.15), (-19.1, -1.15),
       (0.0, 0.0), (0.6, 0.0), (0.6, 0.95), (20.8, 0.95), (20.8, 0.0), (21.4, 0.0), (31.5, 0.0), (31.5, EV_V(31.5) - 0.05),
       (10.25, 10.85), (7.6, 11.2), (-13.5, 11.35), (-18.55, 10.45), (-47.7, 9.45), (-51.0, 9.35)]
WAYW = M(WF, WAY)
top('brick', WAYW, Y_WAY, uvs=1.0)
SB['way'] = [r2(p) for p in WAYW]
walk_flat(WAYW, Y_WAY)
# darker accent bricks: a soldier band along the building edges is not visible on the ortho; scattered accent courses
for (u0, u1, v) in [(-12, 6, 6.2), (-44, -27, 8.1)]:
    for k in range(int((u1 - u0) / 0.6)):
        if rnd.random() < 0.5:
            uu = u0 + k * 0.6
            top('paint', M(WF, rect(uu, v, uu + 0.2, v + 0.1)), Y_WAY + 0.003, C['brickacc'])
# painted white X (cross of two 0.3 m strokes, 2.6 m)
def paint_x(F, cu, cv, L=2.6, w=0.3, y=Y_WAY + 0.004, col=C['paintW'], rot=0.0):
    for ang in (45 + rot, -45 + rot):
        a = math.radians(ang); du, dv = math.cos(a) * L / 2, math.sin(a) * L / 2; pu, pv = -math.sin(a) * w / 2, math.cos(a) * w / 2
        top('paint', M(F, [(cu - du - pu, cv - dv - pv), (cu + du - pu, cv + dv - pv), (cu + du + pu, cv + dv + pv), (cu - du + pu, cv - dv + pv)]), y, col)
paint_x(WF, -7.5, 6.0)
SB['pts']['white X'] = r2(WF(-7.5, 6.0))

# ---------------------------------------------------------------- 1a. areaways (sunken, basement windows) + their rails
PITS = []


def areaway(F, u0, u1, v0, v1, wall_side, rail_side=None, rail=True, rail_h=1.07, win_step=3.0):
    """rect pit u0..u1 x v0..v1 (frame F), floor PIT; wall_side 'v0'/'v1'/'u0'/'u1' = the building wall (buff plinth + windows)"""
    poly = M(F, rect(u0, v0, u1, v1)); PITS.append(poly)
    top('granite', poly, PIT, C['concD'], 0.5)
    sides('granite', poly, PIT, Y_WAY, C['conc2'], 0.5, inward=True)
    if wall_side[0] == 'v':
        wv = v0 if wall_side == 'v0' else v1; dv = 0.02 if wall_side == 'v0' else -0.02
        W = lambda s, o=0.0: F(s, wv + dv * (1 + o)); s0, s1 = u0, u1
    else:
        wu = u0 if wall_side == 'u0' else u1; du = 0.02 if wall_side == 'u0' else -0.02
        W = lambda s, o=0.0: F(wu + du * (1 + o), s); s0, s1 = v0, v1
    ywall('paint', [W(s0), W(s1)], PIT, 0.0, C['buff'])
    s = s0 + 0.9
    while s + 1.5 < s1:          # basement windows (dark glass, brown frame) on the building side
        ywall('paint', [W(s - 0.06, 0.5), W(s + 1.56, 0.5)], PIT + 0.29, -0.09, C['dark'])
        ywall('paint', [W(s, 1.0), W(s + 1.5, 1.0)], PIT + 0.35, -0.15, C['glassD'])
        s += win_step
    if rail:
        rv = v1 + 0.04 if rail_side == 'v1' else v0 - 0.04
        pipe_rail(M(F, [(u0, rv), (u1, rv)]), Y_WAY, rail_h)
        col_line(M(F, [(u0, rv), (u1, rv)]), 0, 1.2)
    return poly


def pipe_rail(pts, y, h=1.07, post=1.6, mid=True, col=C['black'], yfn=None):
    """black steel pipe rail: posts + top rail (+ mid rail) along a polyline at base height y (or yfn(x, z))"""
    Y = (lambda p: yfn(p)) if yfn else (lambda p: y)
    for i in range(len(pts) - 1):
        p, q = pts[i], pts[i + 1]
        for t in seg_pts(p, q, post):
            bar('metal', (t[0], Y(t), t[1]), (t[0], Y(t) + h, t[1]), 0.045, col=col)
        bar('metal', (p[0], Y(p) + h, p[1]), (q[0], Y(q) + h, q[1]), 0.05, col=col)
        if mid: bar('metal', (p[0], Y(p) + h * 0.5, p[1]), (q[0], Y(q) + h * 0.5, q[1]), 0.035, col=col)


# Mugar f4 areaway (2019 photos: basement windows in wells with black rails at the north end) + black steel fence + hedge
areaway(WF, 0.6, 20.8, 0.0, 0.95, 'v0', 'v1', rail=False)
FENCE_F4 = M(WF, [(0.6, 1.0), (20.8, 1.0)])


def picket_fence(pts, y, h=1.2, gap=0.12, col=C['black'], spear=False, rail_ys=None):
    for i in range(len(pts) - 1):
        p, q = pts[i], pts[i + 1]
        L = math.hypot(q[0] - p[0], q[1] - p[1]); n = max(1, int(L / gap))
        for j in range(n + 1):
            t = (p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n)
            bar('metal', (t[0], y, t[1]), (t[0], y + h, t[1]), 0.022 if not spear else 0.026, col=col)
            if spear:
                a = acc('metal'); s = 0.035; tp = (t[0], y + h + 0.11, t[1])
                bs = [(t[0] - s, y + h, t[1]), (t[0], y + h, t[1] - s), (t[0] + s, y + h, t[1]), (t[0], y + h, t[1] + s)]
                for k in range(4): a.face([bs[k], bs[(k + 1) % 4], tp], None, col, (bs[k][0] + bs[(k + 1) % 4][0] - 2 * t[0], 0.3, bs[k][2] + bs[(k + 1) % 4][2] - 2 * t[1]))
        for ry in (rail_ys or (0.12, h - 0.08)):
            bar('metal', (p[0], y + ry, p[1]), (q[0], y + ry, q[1]), 0.04, col=col)
        for t in seg_pts(p, q, 2.4):
            bar('metal', (t[0], y, t[1]), (t[0], y + h + 0.05, t[1]), 0.06, col=col)


picket_fence(FENCE_F4, Y_WAY, 1.1)
col_line(FENCE_F4, 0, 1.2)
HEDGE_F4 = M(WF, rect(0.6, 1.08, 20.8, 2.4))
prism('ground', HEDGE_F4, Y_WAY, 0.14, C['mulch'], 0.6)
CURB_F4 = M(WF, rect(0.6, 2.4, 20.8, 2.6))
prism('granite', CURB_F4, 0.0, 0.2, C['granite'], 1.0)
col_line(M(WF, [(0.6, 2.5), (20.8, 2.5)]), 0, 0.9)
SB['hedge'] = [r2(p) for p in HEDGE_F4]

# ============================================================================ 2. Mugar entrance stair (NW-wing end, faces ENE)
# landing u -23.7..-22.3 at Y_TOP; 10 risers of 0.16 down to the way (foot at u -19.42); flight v -0.8..3.95;
# cheek walls (cast stone, granite-sett cap) at v -1.15..-0.8 (against Mugar) and 3.95..4.35; 4 black pipe handrail lines.
Y_TOP = Y_WAY + 1.6
NR, RISE, TREAD = 10, 0.16, 0.32
U_L1 = -22.3                       # landing front edge
U_FOOT = U_L1 + (NR - 1) * TREAD   # -19.42
FV0, FV1 = -0.8, 3.95
for k in range(1, NR):
    ua, ub = U_L1 + (k - 1) * TREAD, U_L1 + k * TREAD
    y = Y_TOP - k * RISE
    poly = M(WF, rect(ua, FV0, ub, FV1))
    prism('granite', poly, Y_WAY - 0.02, y, C['granite'], 1.0)
    walk_flat(poly, y)
    # nosing shadow line
    top('paint', M(WF, rect(ua, FV0, ua + 0.03, FV1)), y + 0.002, C['graniteD'])
# platform (stair landing + ADA ramp landing), u -25.2..-22.3; concrete block on a granite face
PLAT = [(-23.7, -1.15), (U_L1, -1.15), (U_L1, 6.1), (-25.2, 6.1), (-25.2, 4.75), (-23.7, 4.75)]
PLATW = M(WF, PLAT)
prism('granite', PLATW, PIT, Y_TOP, C['conc'], 1.0, tcol=C['conc2'])
walk_flat(PLATW, Y_TOP)
SB['stair'] = [r2(p) for p in M(WF, rect(U_L1, FV0, U_FOOT, FV1))]
SB['platform'] = [r2(p) for p in PLATW]


def cheek(v0, v1):
    """stepped cheek wall: blocks per tread, top 0.95 above the tread, granite-sett cap"""
    for k in range(0, NR):
        ua = U_L1 + (k - 1) * TREAD if k > 0 else U_L1 - 0.01
        ub = U_L1 + k * TREAD if k > 0 else U_L1 + 0.0
        if k == 0: continue
        y = Y_TOP - k * RISE + 0.95
        poly = M(WF, rect(ua, v0, ub, v1))
        prism('paint', poly, Y_WAY - 0.02, y, C['castst'])
        prism('granite', M(WF, rect(ua - 0.02, v0 - 0.03, ub + 0.02, v1 + 0.03)), y, y + 0.1, C['graniteD'], 3.0)
    # end pier at the foot
    pp = M(WF, rect(U_FOOT, v0 - 0.05, U_FOOT + 0.45, v1 + 0.05))
    prism('paint', pp, Y_WAY - 0.02, Y_WAY + 0.75, C['castst'])
    prism('granite', M(WF, rect(U_FOOT - 0.02, v0 - 0.08, U_FOOT + 0.47, v1 + 0.08)), Y_WAY + 0.75, Y_WAY + 0.86, C['graniteD'], 3.0)
    return M(WF, [(U_L1, (v0 + v1) / 2), (U_FOOT + 0.45, (v0 + v1) / 2)])


col_line(cheek(-1.15, -0.8), 0, 2.7)
col_line(cheek(3.95, 4.35), 0, 2.7)
# handrails: 4 lines (two on the cheeks' inner faces, two intermediate), sloped, with returns at the top and bottom
yst = lambda u: Y_TOP if u <= U_L1 else max(Y_WAY, Y_TOP - (u - U_L1) / TREAD * RISE)
for v in (-0.62, 1.0, 2.45, 3.78):
    pts = [(U_L1 - 0.3, v), (U_L1 + 0.15, v), (U_FOOT - 0.15, v), (U_FOOT + 0.3, v)]
    ys = [Y_TOP + 0.9, Y_TOP + 0.9, Y_WAY + 0.16 + 0.9, Y_WAY + 0.9]
    P3 = [(WF(*p)[0], y, WF(*p)[1]) for p, y in zip(pts, ys)]
    for i in range(3): bar('metal', P3[i], P3[i + 1], 0.045, col=C['black'])
    for p, y in zip(pts, ys):
        x, z = WF(*p); bar('metal', (x, yst(p[0]) - 0.02, z), (x, y, z), 0.045, col=C['black'])
    um = (U_L1 + U_FOOT) / 2; x, z = WF(um, v)
    bar('metal', (x, yst(um), z), (x, (ys[1] + ys[2]) / 2, z), 0.045, col=C['black'])
    if v not in (-0.62, 3.78): col_circ(*WF(U_FOOT + 0.3, v), 0.06, 0, 1.0)
# platform guard rails (north edge, east edge north of the cheek)
PR_N = M(WF, [(-25.2, 6.05), (U_L1 - 0.05, 6.05), (U_L1 - 0.05, 4.35)])
pipe_rail(PR_N, Y_TOP, 1.07)
col_line(PR_N, 0, Y_TOP + 1.1)
# platform face toward the court corner is the Mugar wall; south edge of the stair landing is the wall too

# ============================================================================ 3. ADA ramp + ramp court + mechanical yard (WAY frame, west end)
R_U0, R_L0, R_L1, R_U1 = -46.5, -36.6, -35.1, -25.2
RV0, RV1 = 4.8, 6.1
SL = (Y_TOP - Y_WAY) / ((R_L0 - R_U0) + (R_U1 - R_L1))
Y_RL = Y_WAY + SL * (R_L0 - R_U0)


def ramp_y(u):
    if u <= R_L0: return Y_WAY + SL * max(0.0, u - R_U0)
    if u <= R_L1: return Y_RL
    return min(Y_TOP, Y_RL + SL * (u - R_L1))


for (ua, ub) in [(R_U0, R_L0), (R_L0, R_L1), (R_L1, R_U1)]:
    pts = [(ua, RV0), (ub, RV0), (ub, RV1), (ua, RV1)]
    W = M(WF, pts)
    a = acc('granite'); P = [(W[i][0], ramp_y(pts[i][0]), W[i][1]) for i in range(4)]
    a.face(P, [(p[0], -p[2]) for p in P], C['conc'], (0, 1, 0))
    # side faces (north: down to grade; south: down into the areaway where it runs along the bump)
    for (v, ybot, nsign) in [(RV1, lambda u: Y_WAY - 0.02, 1), (RV0, lambda u: PIT if u > -32.9 else Y_WAY - 0.02, -1)]:
        n_u = 8;
        for i in range(n_u):
            u_a, u_b = ua + (ub - ua) * i / n_u, ua + (ub - ua) * (i + 1) / n_u
            pa, pb = WF(u_a, v), WF(u_b, v)
            a.face([(pa[0], ybot(u_a), pa[1]), (pb[0], ybot(u_b), pb[1]), (pb[0], ramp_y(u_b), pb[1]), (pa[0], ramp_y(u_a), pa[1])],
                   [(u_a, 0), (u_b, 0), (u_b, 1), (u_a, 1)], C['conc2'], (WN[0] * nsign, 0, WN[1] * nsign))
    if ua == R_L0: walk_flat(W, Y_RL)
    else: walk_ramp(W, WF(ua, (RV0 + RV1) / 2), WF(ub, (RV0 + RV1) / 2), ramp_y(ua), ramp_y(ub))
SB['ramp'] = [r2(p) for p in M(WF, rect(R_U0, RV0, R_U1, RV1))]
# double black steel rails on both sides (top 0.9 + lower 0.7 handrail + bottom kick rail), returns at the foot
for v in (RV0 + 0.05, RV1 - 0.05):
    pts = [WF(u, v) for u in np.linspace(R_U0 + 0.1, R_U1, 14)]
    def yfn(p, v=v):
        dx, dz = p[0] - 164.4, p[1] + 34.9
        return ramp_y(dx * WT[0] + dz * WT[1])
    for t in pts:
        bar('metal', (t[0], yfn(t), t[1]), (t[0], yfn(t) + 1.0, t[1]), 0.05, col=C['black'])
    for hh in (0.92, 0.7, 0.12):
        for i in range(len(pts) - 1):
            p, q = pts[i], pts[i + 1]
            bar('metal', (p[0], yfn(p) + hh, p[1]), (q[0], yfn(q) + hh, q[1]), 0.045 if hh > 0.5 else 0.03, col=C['black'])
    col_line(pts, 0, Y_TOP + 1.2)
# areaway along the bump N face, between Mugar and the ramp
areaway(WF, -32.9, -25.4, 3.9, 4.75, 'v0', 'v1', rail=False)
# curbed lawn strip between the ramp and the way
LAWN_R = M(WF, rect(-45.0, 6.2, -25.4, 6.95))
prism('ground', LAWN_R, Y_WAY, 0.13, C['lawn'], 0.8)
prism('granite', M(WF, rect(-45.0, 6.95, -25.4, 7.12)), 0.0, 0.2, C['granite'])
col_line(M(WF, [(-45.0, 7.0), (-25.4, 7.0)]), 0, 0.6)
SB['lawn'] = [r2(p) for p in LAWN_R]
# mechanical yard (u -40.8..-32.9, v -1.3..4.7) behind a tall black wrought-iron spear fence (2.4 m)
YARD = M(WF, rect(-40.8, -1.3, -32.9, 4.7))
top('granite', YARD, Y_WAY + 0.02, C['concD'], 0.5)
SPEAR = M(WF, [(-32.9, 4.72), (-40.8, 4.72), (-40.8, -1.3)])
picket_fence(SPEAR, Y_WAY, 2.3, gap=0.14, spear=True, rail_ys=(0.15, 2.05))
col_line(SPEAR, 0, 2.6)
SB['yard'] = [r2(p) for p in YARD]; SB['spear'] = [r2(p) for p in SPEAR]
# yard contents: two condensers, a transformer box, pipe runs along the wall + risers, a panel
for (cu, cv, lu, lv, h, col) in [(-38.6, 1.4, 2.0, 1.2, 1.3, C['unit']), (-35.6, 1.4, 2.0, 1.2, 1.3, C['unit']), (-37.0, 3.6, 1.4, 1.0, 1.6, C['grey'])]:
    x, z = WF(cu, cv); obox('paint', x, z, WT, lu, lv, Y_WAY + 0.02, Y_WAY + h, col)
    cyl('metal', *WF(cu, cv), 0.45, Y_WAY + h, Y_WAY + h + 0.05, 10, C['dark']) if h < 1.5 else None
for (vy, r, col) in [(0.55, 0.09, C['pipe']), (1.1, 0.07, C['steel']), (1.6, 0.11, C['pipe'])]:
    pts = [WF(u, -1.05) for u in (-40.5, -33.2)]
    bar('metal', (pts[0][0], Y_WAY + vy, pts[0][1]), (pts[1][0], Y_WAY + vy, pts[1][1]), r * 2, col=col, caps=True)
for u in (-39.5, -36.8, -34.0):
    p = WF(u, -1.05); bar('metal', (p[0], Y_WAY, p[1]), (p[0], Y_WAY + 2.6, p[1]), 0.16, col=C['pipe'], caps=True)
    q = WF(u, 0.2); bar('metal', (p[0], Y_WAY + 0.55, p[1]), (q[0], Y_WAY + 0.55, q[1]), 0.14, col=C['pipe'], caps=True)
p = WF(-33.6, 2.6); obox('paint', p[0], p[1], (WN[0], WN[1]), 0.25, 0.9, Y_WAY + 0.4, Y_WAY + 1.6, C['grey'])
col_poly(YARD, 0, 2.6)


# ---------------------------------------------------------------- planters / bins / racks (shared props)
def planter(F, cu, cv, lu=1.5, lv=0.8, h=0.7, col=C['pink'], rot=None, label=None):
    x, z = F(cu, cv); t = rot or (F(1, 0)[0] - F(0, 0)[0], F(1, 0)[1] - F(0, 0)[1])
    p = obox('paint', x, z, t, lu, lv, Y_WAY - 0.01, Y_WAY + h, col, has_top=False)
    # rim + soil
    inner = obox('paint', x, z, t, lu - 0.14, lv - 0.14, Y_WAY + h - 0.12, Y_WAY + h, col, has_top=False)
    a = acc('paint')
    for i in range(4):
        j = (i + 1) % 4
        a.face([(p[i][0], Y_WAY + h, p[i][1]), (p[j][0], Y_WAY + h, p[j][1]), (inner[j][0], Y_WAY + h, inner[j][1]), (inner[i][0], Y_WAY + h, inner[i][1])], None, col, (0, 1, 0))
    top('ground', inner, Y_WAY + h - 0.08, C['soil'], 0.5)
    COL['boxes'].append({'x': round(x, 2), 'z': round(z, 2), 'w': lu, 'd': lv, 'a': round(math.atan2(t[1], t[0]), 4), 'y0': 0, 'y1': round(Y_WAY + h, 2)})
    SB.setdefault('planters', []).append([r2(q) for q in p])
    return (x, z, t, inner)


def compactor_pair(F, cu, cv):
    t = (F(1, 0)[0] - F(0, 0)[0], F(1, 0)[1] - F(0, 0)[1])
    for du in (-0.36, 0.36):
        x, z = F(cu + du, cv)
        obox('paint', x, z, t, 0.66, 0.7, Y_WAY, Y_WAY + 1.25, C['bin'], tcol=C['grey'])
        # solar panel lid (dark) + hopper slot
        obox('paint', x, z, t, 0.62, 0.62, Y_WAY + 1.25, Y_WAY + 1.29, C['dark'])
        q = F(cu + du, cv + 0.36); ywall('paint', [F(cu + du - 0.22, cv + 0.356), F(cu + du + 0.22, cv + 0.356)], Y_WAY + 0.85, Y_WAY + 1.05, C['dark'])
    x, z = F(cu, cv)
    COL['boxes'].append({'x': round(x, 2), 'z': round(z, 2), 'w': 1.45, 'd': 0.72, 'a': round(math.atan2(t[1], t[0]), 4), 'y0': 0, 'y1': 1.4})
    SB.setdefault('bins', []).append(r2((x, z)))


def hoop_racks(F, u0, v, n, pitch=1.0, along='v'):
    """stainless inverted-U hoops; along='v' -> hoops in the v direction (perpendicular to the row along u)"""
    for i in range(n):
        u = u0 + i * pitch
        a, b = (F(u, v - 0.4), F(u, v + 0.4)) if along == 'v' else (F(u - 0.4, v), F(u + 0.4, v))
        pts = []
        for k in range(9):
            th = math.pi * k / 8
            f = 0.5 - 0.5 * math.cos(th)
            yy = Y_WAY + 0.62 + 0.24 * math.sin(th)
            pts.append((a[0] + (b[0] - a[0]) * f, yy, a[1] + (b[1] - a[1]) * f))
        bar('metal', (a[0], Y_WAY, a[1]), pts[0], 0.05, col=C['steel']); bar('metal', (b[0], Y_WAY, b[1]), pts[-1], 0.05, col=C['steel'])
        for k in range(8): bar('metal', pts[k], pts[k + 1], 0.05, col=C['steel'])
        col_line([a, b], 0, 0.9)
        SB.setdefault('racks', []).append([r2(a), r2(b)])


# ramp court props: hoop racks, mulch bed with shrubs, pink planters, bins, the NO ENTRANCE planter at the junction
hoop_racks(WF, -50.2, 2.2, 4, 0.95)
BED_RC = M(WF, rect(-46.2, 0.2, -41.2, 4.5))
prism('granite', BED_RC, 0.0, 0.18, C['granite'], has_top=False)
top('ground', BED_RC, 0.15, C['mulch'], 0.6)
SB['beds'] = [[r2(p) for p in BED_RC]]
planter(WF, -47.6, 5.45)
planter(WF, -47.6, 8.6, rot=(WN[0], WN[1]))
NOENT = planter(WF, -50.2, 6.9, 1.5, 0.8, 0.7)
compactor_pair(WF, -46.0, -0.5)

# ============================================================================ 4. Mugar courtyard rock garden ("298 St Botolph St")
CU0, CU1, CV0, CVF, CVB = -19.1, 0.0, -1.15, -19.5, -22.8
COURT = [(CU0, CV0), (CU1, 0.0), (CU1, -1.6), (-0.9, -1.6), (-0.9, CVF), (CU1, CVF), (CU1, CVB), (CU0, CVB), (CU0, CVF), (-18.2, CVF), (-18.2, -1.6), (CU0, -1.6)]
COURTW = M(WF, COURT)
top('ground', COURTW, Y_COURT, C['gravel'], 0.7)
walk_flat(COURTW, Y_COURT)
SB['court'] = [r2(p) for p in COURTW]
prism('granite', M(WF, [(CU0, CV0), (CU1, 0.0), (CU1, -0.18), (CU0, CV0 - 0.18)]), 0.0, Y_WAY + 0.01, C['granite'])   # edge band at the opening
areaway(WF, CU0, -18.2, CVF, -1.6, 'u0', rail=False)
areaway(WF, -0.9, CU1, CVF, -1.6, 'u1', rail=False)
for uu in (-18.15, -0.95):
    pts = M(WF, [(uu, CVF), (uu, -1.6)])
    pipe_rail(pts, Y_COURT, 1.07); col_line(pts, 0, 1.2)
for (ua, ub) in [(CU0, -18.15), (-0.95, CU1)]:
    pts = M(WF, [(ua, -1.56), (ub, -1.56)]); pipe_rail(pts, Y_COURT, 1.07, post=0.9); col_line(pts, 0, 1.2)
# concrete path across the gravel (opening -> gate in the board fence)
PA, PB_, PW = (-9.0, -1.0), (-4.0, CVF + 0.05), 1.5
d = (PB_[0] - PA[0], PB_[1] - PA[1]); L = math.hypot(*d); pu, pv = -d[1] / L * PW / 2, d[0] / L * PW / 2
PATH = M(WF, [(PA[0] - pu, PA[1] - pv), (PB_[0] - pu, PB_[1] - pv), (PB_[0] + pu, PB_[1] + pv), (PA[0] + pu, PA[1] + pv)])
prism('granite', PATH, Y_COURT - 0.02, Y_COURT + 0.04, C['conc'], tcol=C['conc'])
SB['path'] = [r2(p) for p in PATH]
# tall wooden board fence + gate across the back
FP0, FP1 = WF(-18.2, CVF), WF(-0.9, CVF)
Lf = math.hypot(FP1[0] - FP0[0], FP1[1] - FP0[1]); nb = int(Lf / 0.15)
for i in range(nb):
    f0, f1 = i / nb, (i + 1) / nb - 0.012 / Lf
    a0 = (FP0[0] + (FP1[0] - FP0[0]) * f0, FP0[1] + (FP1[1] - FP0[1]) * f0); a1 = (FP0[0] + (FP1[0] - FP0[0]) * f1, FP0[1] + (FP1[1] - FP0[1]) * f1)
    h = 2.25 + 0.03 * math.sin(i * 1.7)
    obox('paint', (a0[0] + a1[0]) / 2, (a0[1] + a1[1]) / 2, WT, math.hypot(a1[0] - a0[0], a1[1] - a0[1]), 0.025, Y_COURT, Y_COURT + h, C['wood'] if i % 3 else C['wood2'])
for u in np.linspace(-18.2, -0.9, 8):
    x, z = WF(u, CVF - 0.06); obox('paint', x, z, WT, 0.09, 0.09, Y_COURT, Y_COURT + 2.3, C['wood'])
for vy in (0.35, 1.95):
    p0, p1 = WF(-18.2, CVF - 0.06), WF(-0.9, CVF - 0.06); bar('paint', (p0[0], Y_COURT + vy, p0[1]), (p1[0], Y_COURT + vy, p1[1]), 0.08, 0.04, C['wood2'])
col_line([FP0, FP1], 0, 2.4)
SB['fence'] = [r2(FP0), r2(FP1)]
# boulders (flat natural stones 1.5-2.5 m)
BOULDERS = [(-15.5, -4.5, 1.1), (-13.8, -11.2, 1.0), (-2.8, -6.5, 0.9), (-14.8, -16.2, 1.2), (-9.5, -15.8, 0.85), (-2.6, -12.0, 0.8), (-12.0, -8.8, 0.75)]


def boulder(x, z, r, seed):
    rr = random.Random(seed); n = 9; h = r * rr.uniform(0.42, 0.6); sx, sz = rr.uniform(0.85, 1.15), rr.uniform(0.7, 1.0); rot = rr.random() * 6.28
    rings = []
    for (f, yy) in ((1.0, Y_COURT - 0.05), (0.92, Y_COURT + h * 0.55), (0.62, Y_COURT + h)):
        ring = []
        for i in range(n):
            a = 2 * math.pi * i / n + rot; j = rr.uniform(0.85, 1.12)
            ring.append((x + math.cos(a) * r * sx * f * j, yy + rr.uniform(-0.05, 0.05) * h, z + math.sin(a) * r * sz * f * j))
        rings.append(ring)
    a = acc('granite'); col = tuple(c * rr.uniform(0.75, 1.0) for c in lin(rr.choice(['#9a9184', '#8c8478', '#a49a8a'])))
    for k in range(2):
        for i in range(n):
            j = (i + 1) % n
            p = [rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]]
            a.face(p, [(q[0] * 0.6, q[1] * 0.6 + q[2] * 0.6) for q in p], col, (p[0][0] - x, 0.4 * k, p[0][2] - z))
    a.face(rings[2], [(q[0] * 0.6, q[2] * 0.6) for q in rings[2]], col, (0, 1, 0))
    col_circ(x, z, r * 0.95, 0, Y_COURT + h)
    walk_flat([(x + math.cos(2 * math.pi * i / 8) * r * 0.6, z + math.sin(2 * math.pi * i / 8) * r * 0.6) for i in range(8)], Y_COURT + h)


for i, (u, v, r) in enumerate(BOULDERS):
    boulder(*WF(u, v), r, 40 + i)
SB['boulders'] = [r2(WF(u, v)) + [r] for u, v, r in BOULDERS]


def bench(x, z, t, L=1.8):
    tx, tz = t; l = math.hypot(tx, tz); tx, tz = tx / l, tz / l; nx, nz = tz, -tx
    for s in (-L / 2 + 0.15, L / 2 - 0.15):       # black cast legs
        cx, cz = x + tx * s, z + tz * s
        obox('metal', cx, cz, (nx, nz), 0.55, 0.06, Y_COURT, Y_COURT + 0.43, C['black'])
        bar('metal', (cx - nx * 0.22, Y_COURT + 0.43, cz - nz * 0.22), (cx - nx * 0.3, Y_COURT + 0.85, cz - nz * 0.3), 0.06, col=C['black'])
    for k in range(4):                              # seat slats
        o = -0.2 + k * 0.13
        obox('paint', x + nx * o, z + nz * o, (tx, tz), L, 0.09, Y_COURT + 0.43, Y_COURT + 0.47, C['wood2'])
    for k in range(3):                              # back slats
        o = -0.24 - k * 0.025; yy = Y_COURT + 0.55 + k * 0.11
        obox('paint', x + nx * o, z + nz * o, (tx, tz), L, 0.03, yy, yy + 0.08, C['wood2'])
    COL['boxes'].append({'x': round(x, 2), 'z': round(z, 2), 'w': L, 'd': 0.6, 'a': round(math.atan2(tz, tx), 4), 'y0': 0, 'y1': 0.55})
    SB.setdefault('benches', []).append(r2((x, z)))


dd = (d[0] / L, d[1] / L)
pdir = (WF(PB_[0], PB_[1])[0] - WF(*PA)[0], WF(PB_[0], PB_[1])[1] - WF(*PA)[1])
for (pv_, off) in [(-8.0, 1.3), (-14.0, -1.3)]:
    tpar = (pv_ - PA[1]) / d[1]; uu = PA[0] + d[0] * tpar
    bu, bv = uu + dd[1] * -off * -1, pv_ - dd[0] * off * -1
    bu, bv = uu + (-dd[1]) * off, pv_ + dd[0] * off
    x, z = WF(bu, bv)
    bench(x, z, pdir if off > 0 else (-pdir[0], -pdir[1]))


def lamp_post(x, z, y0, h=3.8):
    cyl('metal', x, z, 0.13, y0, y0 + 0.5, 8, C['black'], r1=0.08)
    cyl('metal', x, z, 0.055, y0 + 0.5, y0 + h, 8, C['black'])
    cyl('metal', x, z, 0.16, y0 + h, y0 + h + 0.45, 8, C['paintW'], r1=0.2)
    cyl('metal', x, z, 0.22, y0 + h + 0.45, y0 + h + 0.55, 8, C['black'], r1=0.05)
    col_circ(x, z, 0.15, 0, h)
    SB.setdefault('lamps', []).append(r2((x, z)))


lamp_post(*WF(-6.0, -3.0), Y_COURT)

# ============================================================================ 5. Hastings Hall front: granite-curbed pad, bollard, red plaque
HP = rect(-13.4, 8.25, -1.4, 11.3)
HPW = M(WF, HP)
prism('granite', HPW, 0.0, Y_WAY + 0.03, C['conc2'], tcol=C['conc'])
prism('granite', M(WF, [(-13.4, 8.05), (-1.2, 8.05), (-1.2, 11.3), (-1.4, 11.3), (-1.4, 8.25), (-13.4, 8.25)]), 0.0, Y_WAY + 0.13, C['granite'])
walk_flat(HPW, Y_WAY + 0.03)
SB['hpad'] = [r2(p) for p in HPW]
bx, bz = WF(-0.7, 8.4)
cyl('metal', bx, bz, 0.11, Y_WAY, Y_WAY + 0.95, 10, C['black'])
cyl('metal', bx, bz, 0.12, Y_WAY + 0.95, Y_WAY + 1.02, 10, C['black'], r1=0.05)
col_circ(bx, bz, 0.13, 0, 1.0)
SB['pts']['bollard'] = r2((bx, bz))
# plaque on two posts (text "Hastings Hall" only)
PLQ = (-2.6, 8.65)
for du in (-0.42, 0.42):
    x, z = WF(PLQ[0] + du, PLQ[1]); bar('metal', (x, Y_WAY, z), (x, Y_WAY + 1.35, z), 0.05, col=C['black'])
x, z = WF(*PLQ); obox('paint', x, z, WT, 1.0, 0.05, Y_WAY + 0.75, Y_WAY + 1.3, C['red'])
col_line(M(WF, [(PLQ[0] - 0.5, PLQ[1]), (PLQ[0] + 0.5, PLQ[1])]), 0, 1.3)
SIGNS = []   # (key, quad pts game xyz, normal) -> sign atlas material
def sign_quad(key, F, Fn, u0, u1, v, y0, y1, nv):
    """vertical sign quad on the line v (frame F, frame normal Fn), facing nv*Fn; text reads left-to-right for the viewer"""
    n = (Fn[0] * nv, Fn[1] * nv); right = (n[1], -n[0])
    a, b = F(u0, v), F(u1, v)
    if (b[0] - a[0]) * right[0] + (b[1] - a[1]) * right[1] < 0: a, b = b, a
    SIGNS.append((key, [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])], (n[0], 0, n[1])))
sign_quad('hastings', WF, WN, PLQ[0] - 0.46, PLQ[0] + 0.46, PLQ[1] - 0.03, Y_WAY + 0.79, Y_WAY + 1.26, -1)
sign_quad('noentry', WF, WN, -50.2 - 0.7, -50.2 + 0.7, 6.9 - 0.405, Y_WAY + 0.18, Y_WAY + 0.6, -1)
sign_quad('noentry', WF, WN, -50.2 - 0.7, -50.2 + 0.7, 6.9 + 0.405, Y_WAY + 0.18, Y_WAY + 0.6, 1)
# pink cast-stone planters + twin compactors on the north side between the pad and East Village
planter(WF, 0.6, 10.15)
planter(WF, 3.6, 10.15)
compactor_pair(WF, 6.3, 10.0)
# stainless hoop racks on the Mugar side, west part of the court opening
hoop_racks(WF, -17.6, 0.75, 5, 1.05)

# ============================================================================ 6. East Village drop-off loop + raised sidewalk (u 8..31.5)
# asphalt loop: v 2.8..7.0, round west end, joins the street (legacy road from u 28.2) and the Forsyth drive
LOOP = [(31.5, 2.8)] + [(14.9 + 2.1 * math.cos(math.radians(a)), 4.9 + 2.1 * math.sin(math.radians(a))) for a in range(270, 89, -15)] + [(31.5, 7.0)]
LOOP = [(31.9, -0.5), (26.0, -0.5), (26.0, 2.8)] + LOOP[1:-1] + [(31.9, 7.0)]
LOOPW = M(WF, LOOP)
top('ground', LOOPW, Y_ASPH, C['asph'], 0.9)
SB['loop'] = [r2(p) for p in LOOPW]
# EV sidewalk: granite curb v 7.0..7.2 (yellow striped u 12..28), brick band, concrete apron v 9.4..face
SW = [(10.4, 7.0), (31.5, 7.0), (31.5, EV_V(31.5) - 0.06), (10.25, 10.8)]
SWW = M(WF, SW)
prism('brick', M(WF, [(10.4, 7.2), (31.5, 7.2), (31.5, EV_V(31.5) - 0.06), (10.25, 10.8)]), 0.0, Y_SW, (1, 1, 1))
prism('granite', M(WF, rect(10.4, 7.0, 31.5, 7.2)), 0.0, Y_SW, C['granite'])
top('granite', M(WF, [(10.4, 9.4), (31.5, 9.4), (31.5, EV_V(31.5) - 0.06), (10.25, 10.8)]), Y_SW + 0.004, C['conc'])
walk_flat(SWW, Y_SW)
for k in range(int((28 - 12) / 0.6)):            # yellow curb striping (alternating)
    if k % 2 == 0:
        u = 12 + k * 0.6
        top('paint', M(WF, rect(u, 7.0, u + 0.6, 7.2)), Y_SW + 0.003, C['yellow'])
        ywall('paint', [WF(u, 6.995), WF(u + 0.6, 6.995)], Y_ASPH, Y_SW, C['yellow'], nh=(-WN[0], -WN[1]))
sign_quad('no', WF, WN, 20.0, 21.6, 6.99, Y_ASPH + 0.005, Y_SW - 0.005, -1)
# painted "NO" on the asphalt along the curb too (stencil, reads with its top toward the curb)
SIGNS.append(('no_flat', [(p[0], Y_ASPH + 0.004, p[1]) for p in [WF(20.0, 6.0), WF(21.8, 6.0), WF(21.8, 6.85), WF(20.0, 6.85)]], (0, 1, 0)))
SB['ev_sidewalk'] = [r2(p) for p in SWW]


def granite_planter(F, cu, cv, lu, lv, h, plant_list, seed):
    x, z = F(cu, cv); t = (F(1, 0)[0] - F(0, 0)[0], F(1, 0)[1] - F(0, 0)[1])
    yb = Y_SW
    p = obox('granite', x, z, t, lu, lv, yb - 0.02, yb + h, C['graniteD'], 1.5, has_top=False)
    inner = obox('granite', x, z, t, lu - 0.24, lv - 0.24, yb + h - 0.1, yb + h, C['graniteD'], 1.5, has_top=False)
    a = acc('granite')
    for i in range(4):
        j = (i + 1) % 4
        a.face([(p[i][0], yb + h, p[i][1]), (p[j][0], yb + h, p[j][1]), (inner[j][0], yb + h, inner[j][1]), (inner[i][0], yb + h, inner[i][1])], None, C['graniteD'], (0, 1, 0))
    top('ground', inner, yb + h - 0.06, C['mulch'], 0.5)
    COL['boxes'].append({'x': round(x, 2), 'z': round(z, 2), 'w': lu, 'd': lv, 'a': round(math.atan2(t[1], t[0]), 4), 'y0': 0, 'y1': round(yb + h, 2)})
    SB.setdefault('gplanters', []).append([r2(q) for q in p])
    rr = random.Random(seed)
    for k in range(int(lu / 0.55)):
        uu = cu - lu / 2 + 0.35 + k * 0.55 + rr.uniform(-0.1, 0.1)
        plant_list.append((F(uu, cv + rr.uniform(-0.15, 0.15)), yb + h - 0.06, rr.choice(['rhodo', 'winter_bare', 'rhodo', 'boxwood']), rr.uniform(0.7, 1.1), seed * 10 + k))


SHRUBS = []    # ((x, z), y, kind, size, seed[, tint])
granite_planter(WF, 13.6, 8.55, 2.4, 1.0, 0.6, SHRUBS, 11)
granite_planter(WF, 19.0, 8.55, 2.4, 1.0, 0.6, SHRUBS, 12)
compactor_pair_y = None

# ---------------------------------------------------------------- East Village front east of the loop (legacy street stays):
# concrete apron strip along the facade + dark granite raised planters + young street trees in grates (u 29..61.5)
for (ua, ub) in [(31.5, 61.5)]:
    top('granite', M(WF, [(ua, EV_V(ua) - 1.7), (ub, EV_V(ub) - 1.7), (ub, EV_V(ub) - 0.06), (ua, EV_V(ua) - 0.06)]), Y_SW + 0.006, C['conc'])
STREET_TREES = []
for u in (34.0, 41.0, 48.0, 55.0):
    granite_planter(WF, u, EV_V(u) - 2.75, 2.5, 1.05, 0.6, SHRUBS, int(u))
for u in (37.5, 44.5, 51.5, 58.5):
    v = EV_V(u) - 2.75; x, z = WF(u, v)
    top('paint', M(WF, rect(u - 0.6, v - 0.6, u + 0.6, v + 0.6)), Y_SW + 0.008, C['dark'])
    STREET_TREES.append((x, z, Y_SW + 0.01))
SB['ev_apron'] = [r2(p) for p in M(WF, [(31.5, EV_V(31.5) - 1.7), (61.5, EV_V(61.5) - 1.7), (61.5, EV_V(61.5)), (31.5, EV_V(31.5))])]

# ============================================================================ 7. Forsyth lane (LANE frame): Mugar bed + curbed walk, drive, curved planter, Cullinane walk
L_S0, L_S1 = -1.0, 44.0
BEDL = M(LF, [(1.0, 0.0), (34.0, 0.0), (34.0, 3.0), (1.0, 3.0)])
prism('granite', BEDL, 0.0, 0.16, C['granite'], has_top=False)
top('ground', BEDL, 0.14, C['mulch'], 0.6)
col_poly(BEDL, 0, 0.5)
WALKM = M(LF, [(L_S0, 3.2), (34.2, 3.2), (34.2, 0.0), (L_S1, 0.0), (L_S1, 4.8), (L_S0, 4.8)])
prism('brick', WALKM, 0.0, Y_SW, (1, 1, 1))
prism('granite', M(LF, [(L_S0, 4.8), (L_S1, 4.8), (L_S1, 5.0), (L_S0, 5.0)]), 0.0, Y_SW, C['granite'])
prism('granite', M(LF, [(1.0, 3.0), (34.0, 3.0), (34.0, 3.2), (1.0, 3.2)]), 0.0, 0.2, C['granite'])
walk_flat(WALKM, Y_SW)
DRIVE = M(LF, [(L_S0, 5.0), (L_S0, 10.4), (31.0, 10.4), (36.5, 8.0), (L_S1, 7.3), (L_S1, 5.0)])
top('ground', DRIVE, 0.07, C['asph'], 0.9)
SB['lane_drive'] = [r2(p) for p in DRIVE]; SB['lane_bed'] = [r2(p) for p in BEDL]; SB['lane_walk'] = [r2(p) for p in WALKM]
paint_x(LF, 19.0, 7.7, 2.6, 0.3, 0.074)
SB['pts']['white X (lane)'] = r2(LF(19.0, 7.7))
for k in range(int((29 - 7) / 1.2)):          # yellow no-standing hatch along the Mugar-side curb
    s = 7 + k * 1.2
    top('paint', M(LF, [(s, 5.05), (s + 0.12, 5.05), (s + 1.0, 6.3), (s + 0.88, 6.3)]), 0.074, C['yellow'])
top('paint', M(LF, [(7, 6.3), (29, 6.3), (29, 6.4), (7, 6.4)]), 0.074, C['yellow'])
# curved raised planter (granite wall, flowers / low shrubs, two trees at the OSM points)
def lens(s0, s1, r_in, r_out, bulge, n=16):
    inner = [(s0 + (s1 - s0) * i / n, r_in - bulge * math.sin(math.pi * i / n)) for i in range(n + 1)]
    outer = [(s1 - (s1 - s0) * i / n, r_out) for i in range(n + 1)]
    cap0 = [(s0 - 1.2 * math.sin(math.pi * k / 6), (r_in + r_out) / 2 - (r_out - r_in) / 2 * math.cos(math.pi * k / 6)) for k in range(1, 6)]
    cap1 = [(s1 + 1.2 * math.sin(math.pi * k / 6), (r_in + r_out) / 2 + (r_out - r_in) / 2 * math.cos(math.pi * k / 6)) for k in range(1, 6)]
    return inner + cap1 + outer + cap0
CPL = lens(4.0, 30.0, 11.4, 15.6, 0.9)
CPLW = M(LF, CPL)
prism('granite', CPLW, 0.0, 0.5, C['granite'], 1.0, has_top=False)
inner = M(LF, lens(4.0, 30.0, 11.65, 15.35, 0.9))
top('ground', CPLW, 0.5, C['granite'], 1.0)   # wall cap (under the soil)
top('ground', inner, 0.505, C['soil'], 0.5)
col_poly(CPLW, 0, 0.6)
SB['lane_planter'] = [r2(p) for p in CPLW]
rr = random.Random(77)
for k in range(30):
    s = rr.uniform(5.0, 29.0); r = rr.uniform(12.3, 14.9)
    SHRUBS.append((LF(s, r), 0.5, rr.choice(['boxwood', 'winter_bare', 'rhodo']), rr.uniform(0.65, 1.05), 300 + k,
                   [(0.55, 0.22, 0.3), (0.62, 0.5, 0.2), (0.25, 0.33, 0.17)] if k % 3 == 0 else None))
CWALK = M(LF, [(3.0, 15.4), (2.8, 19.2), (33.0, 18.75), (30.5, 15.4)])
prism('brick', CWALK, 0.0, Y_SW, (1, 1, 1))
walk_flat(CWALK, Y_SW)
SB['lane_cwalk'] = [r2(p) for p in CWALK]

# ============================================================================ 8. Cullinane east yard: ramp down to the garage + loading dock with dark canopy (CUL frame)
G_A0, G_A1, G_A2, GB0, GB1, G_Y = 2.0, 14.0, 17.5, 1.3, 5.3, -1.5
def garage_y(a): return 0.07 if a <= G_A0 else (G_Y if a >= G_A1 else 0.07 + (G_Y - 0.07) * (a - G_A0) / (G_A1 - G_A0))
GR = M(CF, [(G_A0, GB0), (G_A2, GB0), (G_A2, GB1), (G_A0, GB1)])
# ramp surface (subdivided) + floor
ag = acc('granite')
steps_a = list(np.linspace(G_A0, G_A1, 9)) + [G_A2]
for i in range(len(steps_a) - 1):
    a0, a1 = steps_a[i], steps_a[i + 1]
    P = [CF(a0, GB0), CF(a1, GB0), CF(a1, GB1), CF(a0, GB1)]
    ys = [garage_y(a0), garage_y(a1), garage_y(a1), garage_y(a0)]
    ag.face([(p[0], y, p[1]) for p, y in zip(P, ys)], [(p[0], -p[1]) for p in P], C['conc2'], (0, 1, 0))
# retaining side walls (0.25 thick, top 0.15 above grade -> 1.05 with the rail) + headwall with garage door
for (b0, b1) in [(GB0 - 0.25, GB0), (GB1, GB1 + 0.25)]:
    wpoly = M(CF, [(G_A0, b0), (G_A2 + 0.3, b0), (G_A2 + 0.3, b1), (G_A0, b1)])
    prism('granite', wpoly, G_Y, 0.2, C['conc'], 0.5)
HEAD = M(CF, [(G_A2, GB0 - 0.25), (G_A2 + 0.3, GB0 - 0.25), (G_A2 + 0.3, GB1 + 0.25), (G_A2, GB1 + 0.25)])
prism('granite', HEAD, G_Y, 1.2, C['conc'], 0.5)
ywall('paint', [CF(G_A2 - 0.01, GB0 + 0.4), CF(G_A2 - 0.01, GB1 - 0.4)], G_Y, G_Y + 2.45, C['dark'], nh=(-CT[0], -CT[1]))
for k in range(8):   # door panel ribs
    yy = G_Y + 0.3 * k + 0.2
    ywall('paint', [CF(G_A2 - 0.02, GB0 + 0.4), CF(G_A2 - 0.02, GB1 - 0.4)], yy, yy + 0.03, C['grey'], nh=(-CT[0], -CT[1]))
for b in (GB0 - 0.12, GB1 + 0.12):
    pts = [CF(a, b) for a in (G_A0 + 3.0, G_A2 + 0.15)]
    pipe_rail(pts, 0.2, 0.9)
pts = [CF(G_A2 + 0.15, GB0 - 0.12), CF(G_A2 + 0.15, GB1 + 0.12)]; pipe_rail(pts, 1.2, 0.9)
GPIT = M(CF, [(G_A0, GB0), (G_A2, GB0), (G_A2, GB1), (G_A0, GB1)])
SB['garage_ramp'] = [r2(p) for p in GPIT]
# side walls as colliders (from below the floor to the rail top); the open end at a = G_A0 is the entry
col_line(M(CF, [(G_A0, GB0 - 0.12), (G_A2, GB0 - 0.12)]), -2.0, 1.1)
col_line(M(CF, [(G_A0, GB1 + 0.12), (G_A2, GB1 + 0.12)]), -2.0, 1.1)
col_line(M(CF, [(G_A2, GB0), (G_A2, GB1)]), -2.0, 2.1)
# dark steel canopy over the loading dock on Cullinane's east wall (posts + deck), dock apron + bumpers
DK0, DK1 = 18.6, 24.6
apron = M(CF, [(DK0 - 0.5, 0.0), (DK1 + 0.5, 0.0), (DK1 + 0.5, 4.2), (DK0 - 0.5, 4.2)])
top('granite', apron, 0.075, C['conc'], 0.8)
for (a, b) in [(DK0, 3.1), (DK1, 3.1)]:
    x, z = CF(a, b); obox('metal', x, z, CT, 0.15, 0.15, 0.07, 3.4, C['dark']); col_circ(x, z, 0.12, 0, 3.4)
cpy = M(CF, [(DK0 - 0.3, 0.05), (DK1 + 0.3, 0.05), (DK1 + 0.3, 3.3), (DK0 - 0.3, 3.3)])
prism('metal', cpy, 3.4, 3.65, C['dark'])
top('metal', cpy, 3.399, C['dark'], down=True)
for a in (DK0 + 1.8, DK1 - 1.8):
    x, z = CF(a, 0.1); obox('paint', x, z, CT, 0.25, 0.2, 0.9, 1.4, C['black'])
SB['dock'] = [r2(p) for p in apron]

# ============================================================================ 9. planting (treekit, winter): courtyard shade tree, columnar
# trees along Mugar's east face, young street trees at East Village, lane-planter trees, rhododendrons, hedge, liriope
sys.path.insert(0, os.path.join(REPO, 'tools', 'blender'))
import treekit


def bl(x, z, y): return (x, -z, y)


kb = treekit.Batch(PFX + '_trees_shrubs_treekit')
TREES = []
TRUNK = WF(-10.4, -6.25)
kb.bare_tree(901, 15.0, 0.42, 'multistem', bl(*TRUNK, Y_COURT)); TREES.append((*TRUNK, 15.0, 0.6))
for i, (s, r) in enumerate([(7.4, 1.5), (11.5, 1.8), (15.9, 1.95), (20.3, 1.66), (25.3, 1.94), (29.8, 1.8)]):
    x, z = LF(s, r); kb.bare_tree(910 + i, 7.0 + 0.4 * (i % 3), 0.12, 'columnar', bl(x, z, 0.14)); TREES.append((x, z, 7.0, 0.12))
for i, (x, z, y) in enumerate(STREET_TREES):
    kb.bare_tree(930 + i, 6.5, 0.1, 'oval', bl(x, z, y)); TREES.append((x, z, 6.5, 0.1))
for i, (s, r) in enumerate([(10.4, 14.5), (24.8, 14.7)]):
    x, z = LF(s, r); kb.bare_tree(940 + i, 9.0, 0.22, 'oval', bl(x, z, 0.5)); TREES.append((x, z, 9.0, 0.22))
for (x, z, h, dbh) in TREES: col_circ(x, z, max(0.12, dbh / 2 + 0.06), 0, 4.0)
SB['trees'] = [[round(x, 2), round(z, 2), h] for x, z, h, _ in TREES]
RHODO = (0.21, 0.29, 0.15)
# rhododendrons in the Mugar lane bed (between the columnar trees)
for k in range(12):
    s = 3.0 + k * 2.6; x, z = LF(s, 0.9 + (k % 2) * 0.9)
    SHRUBS.append(((x, z), 0.14, 'rhodo', 1.1 + 0.3 * (k % 3), 500 + k, [RHODO] * 5 + [(0.3, 0.33, 0.17)]))
# boxwood hedge behind the f4 fence
for k in range(int(20.0 / 0.75)):
    x, z = WF(1.0 + k * 0.75, 1.75)
    SHRUBS.append(((x, z), 0.14, 'boxwood', 0.95, 600 + k, (0.17, 0.25, 0.13)))
# ramp court bed shrubs + pink-planter winter greens + NO ENTRANCE planter
for k in range(6):
    x, z = WF(-45.6 + (k % 3) * 1.7, 1.2 + (k // 3) * 2.0); SHRUBS.append(((x, z), 0.15, 'rhodo' if k % 2 else 'boxwood', 0.9, 700 + k, RHODO))
for i, (x, z, t, inn) in enumerate([]):
    pass
# evergreen shrubs along the court's board fence + liriope / grass clumps around the boulders
for k in range(10):
    u = -16.8 + k * 1.6
    if abs(u - (-4.0)) < 1.0: continue
    x, z = WF(u, CVF + 0.8); SHRUBS.append(((x, z), Y_COURT, 'rhodo' if k % 2 else 'boxwood', 1.4 + 0.2 * (k % 3), 800 + k, RHODO))
for i, (u, v, r) in enumerate(BOULDERS):
    for j in range(3):
        a = random.Random(i * 7 + j).uniform(0, 6.28)
        x, z = WF(u + math.cos(a) * (r + 0.35), v + math.sin(a) * (r + 0.35))
        SHRUBS.append(((x, z), Y_COURT, 'boxwood', 0.42, 850 + i * 3 + j, (0.26, 0.31, 0.17)))
# planters' soil gets small evergreens / winter-bare stems
for i, pp in enumerate(SB.get('planters', [])):
    cx = sum(p[0] for p in pp) / 4; cz = sum(p[1] for p in pp) / 4
    for j in (-0.4, 0.4):
        SHRUBS.append(((cx + WT[0] * j, cz + WT[1] * j), Y_WAY + 0.62, 'boxwood' if j < 0 else 'winter_bare', 0.45, 900 + i * 2 + int(j > 0), (0.2, 0.28, 0.15)))
for sh in SHRUBS:
    (x, z), y, kind, size, seed = sh[:5]; tint = sh[5] if len(sh) > 5 else None
    kb.shrub(seed, kind, size, bl(x, z, y), leaf_tint=tint if kind != 'winter_bare' else None)

# ============================================================================ textures (numpy -> packed PNGs) + sign atlas
TS = 512


def img(name, arr):
    h, w = arr.shape[:2]
    im = bpy.data.images.get(name) or bpy.data.images.new(name, w, h, alpha=False)
    a = np.ones((h, w, 4), np.float32); a[..., :3] = np.clip(arr[..., :3], 0, 1)
    im.pixels.foreach_set(a[::-1].ravel()); im.file_format = 'PNG'; im.pack()
    return im


R = np.random.default_rng(11)


def noise(scale, oct=4):
    out = np.zeros((TS, TS), np.float32)
    for o in range(oct):
        n = max(2, int(scale * 2 ** o))
        g = R.random((n + 1, n + 1)).astype(np.float32); g[-1] = g[0]; g[:, -1] = g[:, 0]
        ys = np.linspace(0, n, TS, endpoint=False); i0 = ys.astype(int); f = ys - i0; f = f * f * (3 - 2 * f)
        a = g[i0][:, i0] * (1 - f)[None, :] + g[i0][:, i0 + 1] * f[None, :]
        b = g[i0 + 1][:, i0] * (1 - f)[None, :] + g[i0 + 1][:, i0 + 1] * f[None, :]
        out += (a * (1 - f)[:, None] + b * f[:, None]) / 2 ** o
    return out / out.max()


yy, xx = np.mgrid[0:TS, 0:TS].astype(np.float32) / TS
# herringbone red pavers 0.2 x 0.1 m (1 m tile = 10 x 10 units of 0.1 m), a few darker accent bricks
U = xx * 10; V = yy * 10
k = np.floor((U + V) / 2) % 2          # two orientations along diagonals
iu, iv = np.floor(U), np.floor(V)
s = (iu - iv) % 4
horiz = s < 2
bidx = np.where(horiz, np.floor((U - (s % 2)) / 2) * 13 + iv * 7, iu * 13 + np.floor((V - ((s - 2) % 2)) / 2) * 7) % 97
fx, fy = U - iu, V - iv
edge_h = np.where(horiz, ((s % 2 == 0) & (fx < 0.06)) | (fy < 0.08), (fx < 0.08) | (((s - 2) % 2 == 0) & (fy < 0.06)))
tone = R.random(128)[bidx.astype(int) % 128]
acc_b = (tone > 0.9)[..., None]
base = np.array([0.55, 0.26, 0.2])[None, None, :] * (tone * 0.25 + 0.78)[..., None] * (0.9 + 0.18 * noise(24, 3)[..., None])
base = np.where(acc_b, base * np.array([0.62, 0.6, 0.62]), base)
brick = np.where(edge_h[..., None], np.array([0.5, 0.48, 0.45]) * (0.85 + 0.2 * noise(40, 2)[..., None]), base)
sp = R.random((TS, TS)).astype(np.float32)
gran = (0.82 + 0.1 * noise(12, 4))[..., None] * np.ones(3)[None, None, :]
gran = np.where((sp > 0.93)[..., None], gran * 0.55, gran); gran = np.where((sp < 0.05)[..., None], np.minimum(1, gran * 1.18), gran)
grd = (0.72 + 0.3 * noise(48, 3) + 0.3 * (R.random((TS, TS)) - 0.5))[..., None] * np.ones(3)[None, None, :]

# sign atlas (PIL via the system python; Blender's python has no PIL)
ATLAS = {'hastings': (0, 0, 512, 256), 'noentry': (512, 0, 1024, 256), 'no': (0, 256, 512, 512), 'no_flat': (512, 256, 1024, 512)}
tmp = os.path.join(tempfile.gettempdir(), 'sbw_signs.png')
code = r'''
from PIL import Image, ImageDraw, ImageFont
import sys
im = Image.new("RGB", (1024, 512), (255, 255, 255)); d = ImageDraw.Draw(im)
def F(s, b=True):
    try: return ImageFont.truetype("DejaVuSans-Bold.ttf" if b else "DejaVuSans.ttf", s)
    except OSError: return ImageFont.load_default()
d.rectangle([0, 0, 511, 255], fill=(150, 30, 38)); d.rectangle([10, 10, 501, 245], outline=(235, 225, 210), width=5)
d.text((256, 128), "Hastings Hall", fill=(245, 238, 225), font=F(66), anchor="mm")
d.rectangle([512, 0, 1023, 255], fill=(236, 232, 222))
d.text((768, 78), "NO ENTRANCE", fill=(170, 25, 30), font=F(62), anchor="mm")
d.text((768, 172), "EMERGENCY VEHICLES ONLY", fill=(25, 25, 25), font=F(36), anchor="mm")
d.rectangle([0, 256, 511, 511], fill=(215, 178, 58)); d.text((256, 384), "NO", fill=(240, 240, 235), font=F(190), anchor="mm")
d.rectangle([512, 256, 1023, 511], fill=(62, 63, 65)); d.text((768, 384), "NO", fill=(230, 228, 220), font=F(200), anchor="mm")
im.save(sys.argv[1])
'''
subprocess.run(['python3', '-c', code, tmp], check=True)
sim = bpy.data.images.load(tmp); sim.name = PFX + '_signs'; sim.pack()
for key, P, nrm in SIGNS:
    x0, y0, x1, y1 = ATLAS[key]
    uv = [(x0 / 1024, 1 - y1 / 512), (x1 / 1024, 1 - y1 / 512), (x1 / 1024, 1 - y0 / 512), (x0 / 1024, 1 - y0 / 512)]
    acc('sign').face(P, uv, (1, 1, 1), nrm)

TEX = {'brick': img(PFX + '_brick', brick), 'granite': img(PFX + '_granite', gran), 'ground': img(PFX + '_ground', grd)}

# ============================================================================ materials + objects
SPEC = {  # key: (material, object, tex, base, rough, metal, vcol, double)
    'brick':   (PFX + '-brick', PFX + '_brick_way_walks', 'brick', None, 0.9, 0.0, False, False),
    'granite': (PFX + '-granite', PFX + '_granite_concrete_stairs_ramps', 'granite', None, 0.8, 0.0, True, False),
    'ground':  (PFX + '-ground', PFX + '_gravel_mulch_asphalt_lawn', 'ground', None, 0.97, 0.0, True, False),
    'paint':   (PFX + '-paint', PFX + '_planters_bins_fence_paint', None, None, 0.7, 0.0, True, True),
    'metal':   (PFX + '-metal', PFX + '_rails_fences_racks_lamps', None, None, 0.45, 0.6, True, False),
    'sign':    (PFX + '-signs', PFX + '_signs', 'sign', None, 0.6, 0.0, False, False),
}
TEX['sign'] = sim
scene = bpy.context.scene


def make_mat(key):
    mname, _, tex, base, rough, metal, vcol, dbl = SPEC[key]
    m = bpy.data.materials.new(mname); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes['Principled BSDF']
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
    m.use_backface_culling = not dbl
    return m


TRIS = {}
for key, a in A.items():
    if not a.F: continue
    mname, oname = SPEC[key][0], SPEC[key][1]
    me = bpy.data.meshes.new(oname)
    me.from_pydata([(p[0], -p[2], p[1]) for p in a.V], [], a.F); me.update()
    uvl = me.uv_layers.new(name='UVMap'); uvf = []
    for poly in me.polygons:
        for li in poly.loop_indices: uvf += a.UV[me.loops[li].vertex_index]
    uvl.data.foreach_set('uv', uvf)
    if SPEC[key][6]:
        ca = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='POINT'); cf = []
        for c in a.C: cf += (c[0], c[1], c[2], 1.0)
        ca.data.foreach_set('color', cf)
    me.materials.append(make_mat(key))
    ob = bpy.data.objects.new(oname, me); scene.collection.objects.link(ob)
    TRIS[oname] = a.tris
kb.build(name=PFX + '_trees_shrubs_treekit')
TRIS[PFX + '_trees_shrubs_treekit'] = kb.tris
print('TRIS', json.dumps(TRIS), 'total', sum(TRIS.values()))
os.makedirs(os.path.dirname(OUTB), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUTB, compress=True)
print('SAVED', OUTB)

# ============================================================================ plan JSON (JS module) + sheet JSON
AREA_WAY = M(WF, [(-51.5, -23.2), (0.4, -23.2), (0.4, -0.3), (21.4, -0.3), (31.8, -0.6), (31.8, 11.6), (10.2, 11.2), (-13.5, 11.6), (-18.6, 10.7), (-47.7, 9.7), (-51.5, 9.6)])
AREA_EV = M(WF, [(31.5, EV_V(31.5) - 3.6), (61.8, EV_V(61.8) - 3.6), (61.8, EV_V(61.8)), (31.5, EV_V(31.5))])
AREA_LANE = M(LF, [(-0.6, 0.0), (44.0, 0.0), (44.0, 7.3), (36.5, 8.1), (33.4, 18.8), (2.8, 19.3), (-0.6, 10.6)])
AREA_CUL = M(CF, [(1.5, 0.0), (DK1 + 0.6, 0.0), (DK1 + 0.6, 5.8), (1.5, 5.8)])
SINK = {'poly': [r2(p) for p in GPIT], 'a': r2(CF(G_A0, 0)), 'b': r2(CF(G_A1, 0)), 'ya': 0.07, 'yb': G_Y}
plan = {
    'frames': {'way': [164.4, -34.9, round(WT[0], 5), round(WT[1], 5)], 'lane': [183.3, -45.0, round(LT[0], 5), round(LT[1], 5)], 'cul': [216.2, -59.5, round(CT[0], 5), round(CT[1], 5)]},
    'areas': {'way': [r2(p) for p in AREA_WAY], 'ev': [r2(p) for p in AREA_EV], 'lane': [r2(p) for p in AREA_LANE], 'cul': [r2(p) for p in AREA_CUL]},
    'court': [r2(p) for p in COURTW],
    'pits': [[r2(p) for p in P] for P in PITS] + [[r2(p) for p in GPIT]],
    'sink': SINK,
    'colliders': COL, 'walk': WALK,
    'teleport': {'p': r2(WF(-10.0, 5.6)), 'yaw': 118},
    'tris': TRIS,
}
with open(PLAN, 'w') as f: json.dump(plan, f, separators=(',', ':'))
print('PLAN', PLAN)
SB['areas'] = plan['areas']; SB['pits'] = plan['pits']
with open(os.path.join(HERE, 'sheet.json'), 'w') as f: json.dump(SB, f)
