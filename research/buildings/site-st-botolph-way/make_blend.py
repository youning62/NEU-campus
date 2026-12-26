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
    'gravel': '#6e604b', 'asph': '#3e3f41', 'lawn': '#bdb55a', 'soil': '#4d3a2b', 'yellow': '#d7b23a', 'red': '#a3242c',
    'pipe': '#8a7f72', 'unit': '#c8cccd', 'dark': '#2b2d2f', 'brickacc': '#7a4a3a', 'paintW': '#e9e6df',
}.items()}

C.update({k: lin(v) for k, v in {'stone': '#b3a891', 'stoneD': '#9d927c', 'bronze': '#3d3a36', 'galv': '#b4b9bc', 'galvD': '#8e9396'}.items()})

# ---------------------------------------------------------------- textures (numpy) computed up front: the asphalt vertex
# colour is solved so that texture x colour matches the legacy road (ground.js asphaltTexture: sRGB grey ~58, 9 m tile)
TS = 512
R = np.random.default_rng(11)


def noise(scale, oct=4, S=TS):
    out = np.zeros((S, S), np.float32)
    for o in range(oct):
        n = max(2, int(scale * 2 ** o))
        g = R.random((n + 1, n + 1)).astype(np.float32); g[-1] = g[0]; g[:, -1] = g[:, 0]
        ys = np.linspace(0, n, S, endpoint=False); i0 = ys.astype(int); f = ys - i0; f = f * f * (3 - 2 * f)
        a = g[i0][:, i0] * (1 - f)[None, :] + g[i0][:, i0 + 1] * f[None, :]
        b = g[i0 + 1][:, i0] * (1 - f)[None, :] + g[i0 + 1][:, i0 + 1] * f[None, :]
        out += (a * (1 - f)[:, None] + b * f[:, None]) / 2 ** o
    return out / out.max()


def s2l(a): a = np.clip(a, 0, 1); return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


# ground (asphalt / mulch / lawn) texture: legacy-asphalt statistics at 512 px per 4.5 m (same 9 mm texel as the road)
_n1, _n2 = noise(4, 5), noise(32, 2)
_g = 0.8 * (1 + (_n1 - _n1.mean()) * 0.45 + (_n2 - _n2.mean()) * 0.24 + (R.random((TS, TS)) - 0.5) * 0.38)
_sp = R.random((TS, TS))
_g = np.where(_sp > 0.99, np.minimum(1, _g * 1.65), np.where(_sp < 0.015, _g * 0.7, _g))
grd = np.clip(_g, 0, 1)[..., None] * np.ones(3)[None, None, :]
_m = float(s2l(grd[..., 0]).mean())
C['asph'] = (lin('#3a3a3a')[0] / _m * 1.04, lin('#3a3a3a')[1] / _m * 1.04, lin('#3c3c3c')[2] / _m * 1.04)   # +4 %: matEnhance wear
ASPH_UV = 1 / 4.5


# rock-garden pea gravel: tileable jittered-Voronoi pebbles (colour baked in) + height -> tangent-space normal map
def pebbles(S=512, G=44, seed=5):
    rr = np.random.default_rng(seed)
    jx, jy = rr.random((G, G)), rr.random((G, G))
    pal = np.array([[0.70, 0.62, 0.50], [0.58, 0.55, 0.50], [0.78, 0.71, 0.60], [0.50, 0.44, 0.36], [0.64, 0.58, 0.48], [0.45, 0.43, 0.41]])
    pid = rr.integers(0, len(pal), (G, G)); ptone = 0.82 + 0.3 * rr.random((G, G))
    yy_, xx_ = np.mgrid[0:S, 0:S].astype(np.float32) * G / S
    ci, cj = np.floor(yy_).astype(int), np.floor(xx_).astype(int)
    d1 = np.full((S, S), 9.0); d2 = np.full((S, S), 9.0); idi = np.zeros((S, S), int); idj = np.zeros((S, S), int)
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            ii, jj = (ci + di) % G, (cj + dj) % G
            py, px = ci + di + 0.15 + 0.7 * jy[ii, jj], cj + dj + 0.15 + 0.7 * jx[ii, jj]
            d = np.hypot(yy_ - py, xx_ - px)
            closer = d < d1
            d2 = np.where(closer, d1, np.minimum(d2, d)); idi = np.where(closer, ii, idi); idj = np.where(closer, jj, idj); d1 = np.where(closer, d, d1)
    edge = np.clip((d2 - d1) / 0.28, 0, 1)
    h = np.sqrt(np.clip(1 - (d1 / 0.85) ** 2, 0, 1)) * (edge ** 0.5)
    col = pal[pid[idi, idj]] * ptone[idi, idj][..., None]
    col = col * (0.62 + 0.38 * h[..., None]) * (0.92 + 0.16 * noise(64, 2, S)[..., None])
    col = np.where((edge < 0.12)[..., None], np.array([0.26, 0.23, 0.2]) * (0.8 + 0.4 * h[..., None]), col)
    k = 3.0                                                     # bump strength (height in texels)
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5 * k
    dv = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * 0.5 * k     # image v runs up = array rows down
    nrm = np.stack([-dx, -dv, np.ones_like(h)], -1); nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True)
    return np.clip(col, 0, 1), nrm * 0.5 + 0.5


GRAVEL_COL, GRAVEL_NRM = pebbles()
_gl = s2l(GRAVEL_COL); _gl = _gl * (np.array(C['gravel']) / _gl.reshape(-1, 3).mean(0))[None, None, :]   # mean = C['gravel'] (round 3: #6e604b, darker; sunlit it reads as tan-grey)
GRAVEL_COL = np.where(_gl <= 0.0031308, _gl * 12.92, 1.055 * np.clip(_gl, 0, 1) ** (1 / 2.4) - 0.055)
GRAVEL_UV = 0.75          # 1.33 m tile -> ~3 cm pebbles

Y_WAY, Y_ASPH, Y_SW, Y_COURT = 0.08, 0.07, 0.155, 0.07
PIT = -1.0                                         # areaway floor
SB = {'paths': [], 'pts': {}}                      # plan-sheet data

# ============================================================================ 1. the brick way (WAY frame)
RV0_ = -0.4                                        # ramp south edge (round 3)
EV_V = lambda u: 11.26 + 0.019 * (u - 28.8)        # East Village St Botolph face
WAY = [(-56.4, RV0_), (-52.5, RV0_), (-52.5, 1.2), (-33.0, 1.2), (-33.0, 3.9), (-23.5, 3.9), (-23.5, -1.15), (-19.1, -1.15),
       (0.0, 0.0), (0.6, 0.0), (0.6, 0.95), (20.8, 0.95), (20.8, 0.0), (21.4, 0.0), (26.0, 0.0), (26.0, 2.8)]
LOOP_ARC = [(14.9 + 2.1 * math.cos(math.radians(a)), 4.9 + 2.1 * math.sin(math.radians(a))) for a in range(270, 89, -15)]
WAY += LOOP_ARC + [(10.4, 7.0), (10.25, 10.85), (7.6, 11.2), (-13.5, 11.35), (-18.55, 10.45),
        (-42.5, 9.45 + 5.2 / 29.15), (-42.5, 8.45), (-47.4, 8.45), (-47.4, 9.46), (-47.7, 9.45), (-56.4, 9.3)]
# (round 3: west end to Ell Hall's east face u -56.6; the ramp / lawn / yard / stair block are cut out; Dodge areaway notch)
# (round 2: the brick is carved around the drop-off loop so the loop asphalt can sit at the drive level, no overlap)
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
paint_x(WF, -33.9, 6.2)                            # round 3: photo 89 (u~850, v~870) at the solved pose
SB['pts']['white X'] = r2(WF(-33.9, 6.2))

# ---------------------------------------------------------------- 1a. areaways (sunken, basement windows) + their rails
PITS = []
SIGNS = []   # (key, quad pts game xyz, normal) -> sign atlas material
def sign_quad(key, F, Fn, u0, u1, v, y0, y1, nv):
    """vertical sign quad on the line v (frame F, frame normal Fn), facing nv*Fn; text reads left-to-right for the viewer"""
    n = (Fn[0] * nv, Fn[1] * nv); right = (n[1], -n[0])
    a, b = F(u0, v), F(u1, v)
    if (b[0] - a[0]) * right[0] + (b[1] - a[1]) * right[1] < 0: a, b = b, a
    SIGNS.append((key, [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])], (n[0], 0, n[1])))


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

# ============================================================================ 2. Mugar entrance stair (round 3: perpendicular to the way)
# Round 3 (lead's description of the owner's Street View screenshots 87-91 + BPDA ortho; match/plan.json): the OSM bump
# C (133.5,-23.05) - D (141.9,-27.25) on Mugar's north side is NOT building but the entrance stair + landing in front of
# the Mugar wall A (135.9,-18.15) - B (144.0,-22.7) (BPDA). WAY frame: wall v -1.34 (u -33) .. -1.15 (u -23.74); bump
# front v 3.9. The stair rises from the way (v 3.9) toward the wall (-v = game (0.471, 0.882), SSE): 10 risers of 0.16,
# 9 treads of 0.30 (v 3.9 -> 1.2), 8.1 m between cheeks (u -32.4..-24.3); top landing v -1.3..1.2 (2.5 m) at 1.68,
# full block width u -33.0..-23.5. West cheek: stepped cast stone with granite cap; east cheek: three big stepped
# cast-stone blocks with dark granite-sett tops; 3 black handrails (two centre + one along the west cheek).
Y_TOP = Y_WAY + 1.6
NR, RISE, TREAD = 10, 0.16, 0.30
SU0, SU1 = -32.4, -24.3            # stair between the cheeks
BU0, BU1 = -33.0, -23.5            # stair block (OSM bump)
SV_TOP, SV_FOOT = 1.2, 3.9
WALL_V = lambda u: -1.34 + (u + 33.0) * (0.19 / 9.26)
for k in range(1, NR):
    va, vb = SV_TOP + (k - 1) * TREAD, SV_TOP + k * TREAD
    y = Y_TOP - k * RISE
    poly = M(WF, rect(SU0, va, SU1, vb))
    prism('granite', poly, Y_WAY - 0.02, y, C['granite'], 1.0)
    walk_flat(poly, y)
    top('paint', M(WF, rect(SU0, vb - 0.03, SU1, vb)), y + 0.002, C['graniteD'])     # nosing shadow line
LAND = [(BU0, WALL_V(BU0)), (BU1, WALL_V(BU1)), (BU1, SV_TOP), (BU0, SV_TOP)]
LANDW = M(WF, LAND)
prism('granite', LANDW, PIT, Y_TOP, C['conc'], 1.0, tcol=C['conc2'])
walk_flat(LANDW, Y_TOP)
SB['stair'] = [r2(p) for p in M(WF, rect(SU0, SV_TOP, SU1, SV_FOOT))]
SB['platform'] = [r2(p) for p in LANDW]
# west cheek: stepped blocks per tread (top 0.9 above the tread), granite cap, end pier at the foot
for k in range(1, NR):
    va, vb = SV_TOP + (k - 1) * TREAD, SV_TOP + k * TREAD
    y = Y_TOP - k * RISE + 0.9
    prism('paint', M(WF, rect(BU0, va, SU0, vb)), Y_WAY - 0.02, y, C['castst'])
    prism('granite', M(WF, rect(BU0 - 0.03, va - 0.02, SU0 + 0.03, vb + 0.02)), y, y + 0.1, C['graniteD'], 3.0)
col_line(M(WF, [(BU0 + 0.3, SV_TOP), (BU0 + 0.3, SV_FOOT)]), 0, 2.7)
# east cheek: three big stepped cast-stone blocks (sett tops) stepping down toward the way. Round 4: their outer (east)
# side splays out to WAY (-21.5, 4.0) at the foot -- the near end triangulated from photos 90 (x 620) and 91 (x 100).
ECH_U1 = -21.55
eu = lambda v: BU1 + (v - SV_TOP) / (SV_FOOT - SV_TOP) * (ECH_U1 - BU1)
ech = lambda va, vb, m=0.0, mv=0.0: [(SU1 - m, va - mv), (eu(va - mv) + m, va - mv), (eu(vb + mv) + m, vb + mv), (SU1 - m, vb + mv)]
for (va, vb, yt) in ((SV_TOP, 2.1, Y_TOP + 0.55), (2.1, 3.0, Y_WAY + 1.45), (3.0, SV_FOOT, Y_WAY + 0.8)):
    prism('paint', M(WF, ech(va, vb)), Y_WAY - 0.02, yt, C['castst'])
    prism('granite', M(WF, ech(va, vb, 0.03, 0.02)), yt, yt + 0.1, C['graniteD'], 3.0)
    col_poly(M(WF, ech(va, vb)), 0, yt + 0.1)
SB['cheeks'] = [[r2(p) for p in M(WF, rect(BU0, SV_TOP, SU0, SV_FOOT))], [r2(p) for p in M(WF, ech(SV_TOP, SV_FOOT))]]
# 3 black pipe handrails: along the west cheek + two centre rails (posts, sloped rail, returns)
yst = lambda v: Y_TOP if v <= SV_TOP else max(Y_WAY, Y_TOP - math.ceil((v - SV_TOP) / TREAD - 1e-6) * RISE)
for u in (SU0 + 0.25, -29.6, -27.1):
    pts = [(u, SV_TOP - 0.35), (u, SV_TOP + 0.1), (u, SV_FOOT - 0.1), (u, SV_FOOT + 0.35)]
    ys = [Y_TOP + 0.9, Y_TOP + 0.9, Y_WAY + 0.16 + 0.9, Y_WAY + 0.9]
    P3 = [(WF(*p)[0], y, WF(*p)[1]) for p, y in zip(pts, ys)]
    for i in range(3): bar('metal', P3[i], P3[i + 1], 0.045, col=C['black'])
    for p, y in zip(pts, ys):
        x, z = WF(*p); bar('metal', (x, yst(p[1]) - 0.02, z), (x, y, z), 0.045, col=C['black'])
    vm = (SV_TOP + SV_FOOT) / 2; x, z = WF(u, vm)
    bar('metal', (x, yst(vm), z), (x, (ys[1] + ys[2]) / 2, z), 0.045, col=C['black'])
    if u > SU0 + 0.3: col_circ(*WF(u, SV_FOOT + 0.35), 0.06, 0, 1.0)
# landing guard rails: east edge (drop to the way) and west edge over the areaway
PR_E = M(WF, [(BU1 - 0.05, WALL_V(BU1) + 0.05), (BU1 - 0.05, SV_TOP)])
pipe_rail(PR_E, Y_TOP, 1.07); col_line(PR_E, 0, Y_TOP + 1.1)
PR_W = M(WF, [(BU0 + 0.05, WALL_V(BU0) + 0.05), (BU0 + 0.05, -0.4)])
pipe_rail(PR_W, Y_TOP, 1.07); col_line(PR_W, 0, Y_TOP + 1.1)

# ---------------------------------------------------------------- 2a. Mugar entrance on wall A-B (round 3)
# Tall limestone surround (3.0 m; the lead read ~3.6, pose fits of photos 89/90/91 prefer the sconces 1.75 m off the
# centre) the full height of the 2-storey glazed entry: bronze double glass doors + sidelight, a large transom window,
# a projecting header panel with "MUGAR" / "LIFE SCIENCES" / "BUILDING" (the only text), two black cast-iron lantern
# sconces at ~3.5 m. Centre u -28.0 on the wall (0.54 of A->B; pose fit). Proportions estimated.
UE = -28.0
VW = WALL_V(UE) + 0.01


def sbox(k, u0, u1, v0, v1, y0, y1, col, tcol=None, bottom=False, F=WF):
    poly = M(F, rect(u0, v0, u1, v1))
    prism(k, poly, y0, y1, col, 1.0, tcol=tcol)
    if bottom: top(k, poly, y0, col, 1.0, down=True)
    return poly


Y_HD0, Y_HD1 = 7.9, 9.1
for sgn in (-1, 1):
    ua, ub = sorted((UE + sgn * 1.1, UE + sgn * 1.5))
    col_poly(sbox('granite', ua, ub, VW, VW + 0.45, Y_TOP - 0.02, Y_HD0, C['stone']), 0, Y_HD0)                          # piers
    sbox('granite', ua - 0.03, ub + 0.03, VW, VW + 0.5, Y_TOP - 0.02, Y_TOP + 0.4, C['stoneD'])                         # plinths
sbox('granite', UE - 1.1, UE + 1.1, VW, VW + 0.45, Y_HD0 - 0.15, Y_HD0, C['stoneD'], bottom=True)                    # head soffit
sbox('granite', UE - 1.62, UE + 1.62, VW, VW + 0.62, Y_HD0, Y_HD1, C['stone'], bottom=True)                           # header panel
sbox('granite', UE - 1.72, UE + 1.72, VW, VW + 0.72, Y_HD1, Y_HD1 + 0.16, C['stoneD'], bottom=True)                   # cap / cornice
sign_quad('mugar', WF, WN, UE - 1.5, UE + 1.5, VW + 0.625, Y_HD0 + 0.1, Y_HD1 - 0.1, 1)
# glazing in the opening (wall plane): double doors (u UE-1.05..UE+0.6) + sidelight, transom bar, big transom window
GL = C['glassD']
for (ua, ub) in ((UE - 1.05, UE - 0.23), (UE - 0.21, UE + 0.6)):
    sbox('metal', ua, ub, VW, VW + 0.06, Y_TOP, Y_TOP + 2.4, C['bronze'])
    sbox('metal', ua + 0.1, ub - 0.1, VW + 0.06, VW + 0.065, Y_TOP + 0.2, Y_TOP + 2.28, GL)
    um = (ua + ub) / 2; xa, za = WF(um - 0.25, VW + 0.15); xb, zb = WF(um + 0.25, VW + 0.15)
    bar('metal', (xa, Y_TOP + 1.02, za), (xb, Y_TOP + 1.02, zb), 0.035, col=C['steel'])
sbox('metal', UE + 0.62, UE + 1.1, VW, VW + 0.05, Y_TOP, Y_TOP + 2.4, C['bronze'])
sbox('metal', UE + 0.7, UE + 1.02, VW + 0.05, VW + 0.055, Y_TOP + 0.1, Y_TOP + 2.3, GL)
sbox('metal', UE - 1.1, UE + 1.1, VW, VW + 0.08, Y_TOP + 2.4, Y_TOP + 2.55, C['bronze'])
sbox('metal', UE - 1.1, UE + 1.1, VW - 0.01, VW + 0.03, Y_TOP + 2.55, Y_HD0 - 0.15, C['bronze'])
for (ua, ub) in ((UE - 1.02, UE - 0.4), (UE - 0.34, UE + 0.34), (UE + 0.4, UE + 1.02)):
    for (ya, yb) in ((Y_TOP + 2.62, 5.9), (5.98, Y_HD0 - 0.22)):
        sbox('metal', ua, ub, VW + 0.03, VW + 0.035, ya, yb, GL)
sbox('granite', UE - 1.1, UE + 1.1, VW, VW + 0.4, Y_TOP - 0.02, Y_TOP + 0.02, C['graniteD'])                         # threshold
col_line([WF(UE - 1.1, VW + 0.05), WF(UE + 1.1, VW + 0.05)], 0, Y_TOP + 2.5)


def sconce(u, yc, F=WF, n=WN):
    """black cast-iron wall lantern: bracket out from the wall (v), hexagonal lit glass ('lamp' material), cap, finial"""
    xb0, zb0 = F(u, VW + 0.02); xc, zc = F(u, VW + 0.4)
    bar('metal', (xb0, yc + 0.42, zb0), (xc, yc + 0.42, zc), 0.04, col=C['black'])
    xm, zm = F(u, VW + 0.25); bar('metal', (xb0, yc + 0.1, zb0), (xm, yc + 0.4, zm), 0.03, col=C['black'])
    obox('metal', *F(u, VW + 0.03), (n[0], n[1]), 0.04, 0.16, yc + 0.02, yc + 0.5, C['black'])
    cyl('lamp', xc, zc, 0.11, yc - 0.2, yc + 0.24, 6, (1, 1, 1), has_top=False, r1=0.13)
    for i in range(6):
        a = 2 * math.pi * i / 6
        bar('metal', (xc + 0.112 * math.cos(a), yc - 0.2, zc + 0.112 * math.sin(a)), (xc + 0.132 * math.cos(a), yc + 0.24, zc + 0.132 * math.sin(a)), 0.014, col=C['black'])
    cyl('metal', xc, zc, 0.17, yc + 0.24, yc + 0.34, 6, C['black'], r1=0.06)
    cyl('metal', xc, zc, 0.02, yc + 0.34, yc + 0.46, 6, C['black'], has_top=False)
    cyl('metal', xc, zc, 0.06, yc + 0.46, yc + 0.5, 6, C['black'], r1=0.0)
    cyl('metal', xc, zc, 0.09, yc - 0.27, yc - 0.2, 6, C['black'], r1=0.12)
    cyl('metal', xc, zc, 0.02, yc - 0.36, yc - 0.27, 6, C['black'], r1=0.06)
    SB.setdefault('lamps', []).append(r2((xc, zc)))


for u in (UE - 1.75, UE + 1.75): sconce(u, 3.5)
SB['pts']['Mugar entrance'] = r2(WF(UE, VW))

# ============================================================================ 3. ADA ramp + deck over the areaway + lawn + mechanical yard (round 3)
# Ramp along Mugar's north face west of the stair: foot (u -52.5, y 0.08) -> landing west side (u -33.0, y 1.68),
# 1:12.2, v -0.4..1.2. Its upper part (u > -40.8) is a deck over the open areaway along Mugar (dark basement windows),
# guarded by black steel rails (top + mid, posts 1.8 m). Double black rails both sides. Lawn with a curved granite curb
# between the deck and the way (curb sweeps from the stair foot to the west). Tall black spear fence on a granite curb
# round the mechanical yard south of the lower ramp (west of Mugar's west face): red pipes, standpipe, condensers.
R0, R1, RV0, RV1 = -52.5, BU0, -0.4, 1.2
ramp_y = lambda u: Y_WAY + (Y_TOP - Y_WAY) * min(1.0, max(0.0, (u - R0) / (R1 - R0)))
areaway(WF, -40.8, BU0, -1.31, RV0, 'v0', rail=False, win_step=2.6)
NB = 10
a = acc('granite')
for i in range(NB):
    ua, ub = R0 + (R1 - R0) * i / NB, R0 + (R1 - R0) * (i + 1) / NB
    pts = [(ua, RV0), (ub, RV0), (ub, RV1), (ua, RV1)]; W = M(WF, pts)
    a.face([(W[j][0], ramp_y(pts[j][0]), W[j][1]) for j in range(4)], [(p[0], -p[1]) for p in W], C['conc'], (0, 1, 0))
    for (v, ybot, nsign) in [(RV1, lambda u: Y_WAY - 0.02, 1), (RV0, lambda u: PIT if u > -40.8 else Y_WAY - 0.02, -1)]:
        pa, pb = WF(ua, v), WF(ub, v)
        a.face([(pa[0], ybot(ua + 0.01), pa[1]), (pb[0], ybot(ub - 0.01), pb[1]), (pb[0], ramp_y(ub), pb[1]), (pa[0], ramp_y(ua), pa[1])],
               [(ua, 0), (ub, 0), (ub, 1), (ua, 1)], C['conc2'], (WN[0] * nsign, 0, WN[1] * nsign))
walk_ramp(M(WF, rect(R0, RV0, R1, RV1)), WF(R0, 0.4), WF(R1, 0.4), Y_WAY, Y_TOP)
SB['ramp'] = [r2(p) for p in M(WF, rect(R0, RV0, R1, RV1))]
SB['ramp_dir'] = [r2(WF(R0, 0.4)), r2(WF(R1, 0.4))]


def rail_y(p):
    dx, dz = p[0] - 164.4, p[1] + 34.9
    return ramp_y(dx * WT[0] + dz * WT[1])


for v in (RV0 + 0.05, RV1 - 0.05):        # double black rails (0.92 + 0.7 handrails, 0.12 kick rail), posts 1.8 m
    pts = [WF(u, v) for u in np.linspace(R0 + 0.1, R1, 12)]
    for t in pts: bar('metal', (t[0], rail_y(t), t[1]), (t[0], rail_y(t) + 1.0, t[1]), 0.05, col=C['black'])
    for hh in (0.92, 0.7, 0.12):
        for i in range(len(pts) - 1):
            p, q = pts[i], pts[i + 1]
            bar('metal', (p[0], rail_y(p) + hh, p[1]), (q[0], rail_y(q) + hh, q[1]), 0.045 if hh > 0.5 else 0.03, col=C['black'])
    col_line(pts, 0, Y_TOP + 1.2)
for v in (RV0 + 0.05, RV1 - 0.05):        # returns at the foot
    p = WF(R0 + 0.1, v); q = WF(R0 - 0.25, v)
    bar('metal', (p[0], Y_WAY + 0.92, p[1]), (q[0], Y_WAY + 0.92, q[1]), 0.045, col=C['black'])
    bar('metal', (q[0], Y_WAY, q[1]), (q[0], Y_WAY + 0.92, q[1]), 0.045, col=C['black'])
# lawn + curved granite curb (stair foot -> west along the deck). Round 4: light olive vcol -- the strip lies in Mugar's
# shadow all day (19 m wall to the south), where the old #6d7046 rendered near-black teal
CURB = [(BU0, SV_FOOT - 0.05), (-34.5, 3.3), (-36.0, 2.85), (-38.0, 2.45), (-41.0, 2.1), (-44.0, 1.85), (-47.0, 1.62), (-48.6, 1.42), (-49.3, RV1)]
LAWN = [(-49.3, RV1), (BU0, RV1)] + CURB[:-1]
LAWNW = M(WF, LAWN)
prism('ground', LAWNW, Y_WAY - 0.02, 0.14, C['lawn'], 0.8)
walk_flat(LAWNW, 0.14)
for i in range(len(CURB) - 1):
    (ua, va), (ub, vb) = CURB[i], CURB[i + 1]
    L = math.hypot(ub - ua, vb - va); nu, nv = -(vb - va) / L, (ub - ua) / L
    if nv < 0: nu, nv = -nu, -nv
    prism('granite', M(WF, [(ua, va), (ub, vb), (ub + nu * 0.15, vb + nv * 0.15), (ua + nu * 0.15, va + nv * 0.15)]), Y_WAY - 0.02, 0.2, C['granite'], 1.0)
SB['lawn'] = [r2(p) for p in LAWNW]; SB['curb'] = [r2(WF(*p)) for p in CURB]
# mechanical yard + spear fence on a granite curb
YU0, YU1, YV0, YV1 = -52.0, -40.85, -5.5, -0.7
YARD = M(WF, rect(YU0, YV0, YU1, YV1))
top('granite', YARD, Y_WAY + 0.02, C['concD'], 0.5)
SPEAR = M(WF, [(YU1, YV1), (YU0, YV1), (YU0, YV0), (YU1, YV0)])
for i in range(3):
    p, q = SPEAR[i], SPEAR[i + 1]; L = math.hypot(q[0] - p[0], q[1] - p[1]); tx, tz = (q[0] - p[0]) / L, (q[1] - p[1]) / L
    obox('granite', (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (tx, tz), L + 0.3, 0.3, Y_WAY - 0.02, 0.28, C['granite'])
picket_fence(SPEAR, 0.28, 2.15, gap=0.14, spear=True, rail_ys=(0.12, 1.95))
col_line(SPEAR, 0, 2.6)
SB['yard'] = [r2(p) for p in YARD]; SB['spear'] = [r2(p) for p in SPEAR]
for (cu, cv, lu, lv, h, col) in [(-49.6, -3.6, 2.0, 1.2, 1.3, C['unit']), (-46.8, -3.6, 2.0, 1.2, 1.3, C['unit']), (-43.6, -4.2, 1.4, 1.0, 1.6, C['grey'])]:
    x, z = WF(cu, cv); obox('paint', x, z, WT, lu, lv, Y_WAY + 0.02, Y_WAY + h, col)
    if h < 1.5: cyl('metal', x, z, 0.45, Y_WAY + h, Y_WAY + h + 0.05, 10, C['dark'])
for (vy, r) in [(0.55, 0.09), (1.1, 0.07), (1.6, 0.11)]:          # red pipe runs along Mugar's west face + risers
    p, q = WF(-41.1, -5.2), WF(-41.1, -1.2)
    bar('metal', (p[0], Y_WAY + vy, p[1]), (q[0], Y_WAY + vy, q[1]), r * 2, col=C['red'], caps=True)
for v in (-4.6, -2.9, -1.4):
    p = WF(-41.1, v); bar('metal', (p[0], Y_WAY, p[1]), (p[0], Y_WAY + 2.6, p[1]), 0.16, col=C['red'], caps=True)
    q = WF(-43.0, v); bar('metal', (p[0], Y_WAY + 0.55, p[1]), (q[0], Y_WAY + 0.55, q[1]), 0.14, col=C['red'], caps=True)
sx, sz = WF(-51.2, -1.4)                                             # red standpipe (Siamese) inside the fence
cyl('metal', sx, sz, 0.09, Y_WAY, Y_WAY + 0.75, 8, C['red']); bar('metal', (sx - 0.18, Y_WAY + 0.7, sz), (sx + 0.18, Y_WAY + 0.7, sz), 0.1, col=C['red'], caps=True)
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


def compactor_pair(F, cu, cv, flip=False, col=None):
    t = (F(1, 0)[0] - F(0, 0)[0], F(1, 0)[1] - F(0, 0)[1]); sv = -1 if flip else 1
    for du in (-0.36, 0.36):
        x, z = F(cu + du, cv)
        obox('paint', x, z, t, 0.66, 0.7, Y_WAY, Y_WAY + 1.25, col or C['bin'], tcol=C['grey'])
        # solar panel lid (dark) + hopper slot (on the side facing the way)
        obox('paint', x, z, t, 0.62, 0.62, Y_WAY + 1.25, Y_WAY + 1.29, C['dark'])
        ywall('paint', [F(cu + du - 0.22, cv + 0.356 * sv), F(cu + du + 0.22, cv + 0.356 * sv)], Y_WAY + 0.85, Y_WAY + 1.05, C['grey'] if col else C['dark'])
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


# ramp-foot props (round 3): concrete pad + hoop racks left (north) of the ramp foot, pink planters at the deck foot,
# the NO ENTRANCE planter (2019 Mapillary) kept on the way
top('granite', M(WF, rect(-56.2, RV0 - 0.3, R0, 4.4)), Y_WAY + 0.008, C['conc'], 0.8)
hoop_racks(WF, -55.7, 3.1, 4, 0.9)
planter(WF, -51.7, 2.05)
planter(WF, -50.0, 1.95)
NOENT = planter(WF, -50.2, 6.9, 1.5, 0.8, 0.7)
# north side of the way (Dodge's buff-brick base): areaway + black picket fence at the west end, twin black compactors,
# pink planters + a young columnar tree, rhododendron bed with a granite curb further east
DV = lambda u: 9.45 + (u + 47.7) / 29.15
areaway(WF, -47.4, -42.5, 8.45, 9.6, 'v1', rail=False, win_step=2.4)
FN = M(WF, [(-47.4, DV(-47.4)), (-47.4, 8.4), (-42.5, 8.4), (-42.5, DV(-42.5))])
picket_fence(FN, Y_WAY, 1.1); col_line(FN, 0, 1.2)
# positions: projections at the solved poses of photos 89 (compactors u 320-575, planter 575-710) and 91 (bed u 1500-2000)
compactor_pair(WF, -34.5, DV(-34.5) - 1.95, flip=True, col=C['black'])
# round 4: planters forward of the bed line (v DV-1.1) and the bed shortened to u -27.0, so both stay visible from the
# photo-89 camera (x 651 / 665 of 575-710) and the bed starts at photo-91 x ~1510 (photo 1500)
planter(WF, -25.0, DV(-25.0) - 1.1)
planter(WF, -23.4, DV(-23.4) - 1.1)
NORTH_TREES = [WF(-21.5, DV(-21.5) - 0.8)]
gx0, gz0 = WF(-24.3, 6.9); gx1, gz1 = WF(-24.3, 8.25)               # trench drain grate: north end = photo 91 (1440, 970) on the ground
bar('metal', (gx0, Y_WAY + 0.004, gz0), (gx1, Y_WAY + 0.004, gz1), 0.16, 0.006, col=C['dark'])
bx_, bz_ = WF(-22.9, 4.4)                                             # bollard east of the stair foot (photo 90 u~625)
cyl('metal', bx_, bz_, 0.11, Y_WAY, Y_WAY + 0.95, 10, C['black']); cyl('metal', bx_, bz_, 0.12, Y_WAY + 0.95, Y_WAY + 1.02, 10, C['black'], r1=0.05)
col_circ(bx_, bz_, 0.13, 0, 1.0)
for (x, z) in NORTH_TREES: top('metal', [(x + dx, z + dz) for dx, dz in ((-0.6, -0.6), (0.6, -0.6), (0.6, 0.6), (-0.6, 0.6))], Y_WAY + 0.006, C['dark'])
RB_U1 = -27.0
RB = [(-34.5, DV(-34.5) - 0.05), (RB_U1, DV(RB_U1) - 0.05), (RB_U1, DV(RB_U1) - 1.4), (-34.5, DV(-34.5) - 1.4)]
RBW = M(WF, RB)
prism('granite', RBW, Y_WAY - 0.02, 0.24, C['granite'], has_top=False)
top('ground', M(WF, [(-34.35, DV(-34.35) - 0.1), (RB_U1 - 0.15, DV(RB_U1 - 0.15) - 0.1), (RB_U1 - 0.15, DV(RB_U1 - 0.15) - 1.25), (-34.35, DV(-34.35) - 1.25)]), 0.2, C['mulch'], 0.6)
col_poly(RBW, 0, 0.5)
# west end, by Dodge's SW corner (photos 87 / 88): curbed bed with a rhododendron + a small ornamental cherry
RB2 = M(WF, rect(-51.6, 7.9, -48.0, 9.3))
prism('granite', RB2, Y_WAY - 0.02, 0.24, C['granite'], has_top=False)
top('ground', M(WF, rect(-51.45, 8.05, -48.15, 9.15)), 0.2, C['mulch'], 0.6)
col_poly(RB2, 0, 0.5)
NORTH_TREES.append(WF(-50.6, 8.6))
SB['beds'] = [[r2(p) for p in RBW], [r2(p) for p in RB2]]

# ============================================================================ 4. Mugar courtyard rock garden ("298 St Botolph St")
CU0, CU1, CV0, CVF, CVB = -19.1, 0.0, -1.15, -19.5, -22.8
COURT = [(CU0, CV0), (CU1, 0.0), (CU1, -1.6), (-0.9, -1.6), (-0.9, CVF), (CU1, CVF), (CU1, CVB), (CU0, CVB), (CU0, CVF), (-18.2, CVF), (-18.2, -1.6), (CU0, -1.6)]
COURTW = M(WF, COURT)
top('gravel', COURTW, Y_COURT, (1, 1, 1), GRAVEL_UV)   # round 2: own material, pebble colour + normal map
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
sign_quad('hastings', WF, WN, PLQ[0] - 0.46, PLQ[0] + 0.46, PLQ[1] - 0.03, Y_WAY + 0.79, Y_WAY + 1.26, -1)
sign_quad('noentry', WF, WN, -50.2 - 0.7, -50.2 + 0.7, 6.9 - 0.405, Y_WAY + 0.18, Y_WAY + 0.6, -1)
sign_quad('noentry', WF, WN, -50.2 - 0.7, -50.2 + 0.7, 6.9 + 0.405, Y_WAY + 0.18, Y_WAY + 0.6, 1)
# pink cast-stone planters + twin compactors on the north side between the pad and East Village
planter(WF, 0.6, 10.15)
planter(WF, 3.6, 10.15)
compactor_pair(WF, 6.3, 10.0)
# stainless hoop racks on the Mugar side, west part of the court opening
hoop_racks(WF, -17.6, 0.75, 5, 1.05)

# ---------------------------------------------------------------- 5a. Hastings entrance: galvanised ramp + landing + steps
# (round 2, owner: galvanised metal with picket rails). Hastings frame ES (hastings-hall.js: edgeFrame(PC, PD), a from the
# west corner, d out from the wall). It encloses the module's concrete ramp (a 0.4..6.46, d 0.05..1.3, y 0.16 -> 0.7),
# landing (a 6.46..8.86, d 0..1.3, y 0.7) and 3 steps (to d 2.2; treads 0.69 / 0.51 / 0.33) with >= 3 cm clearance.
# NOT hidden: the module's black rail panel (quad at d 1.25, y 0.45..1.35) -- it has to go in hastings-hall.js.
HF, HT, HN = frame((147.1, -38.6), (18.7, -9.8))
HEP = lambda a, d: HF(a, -d)                      # HN points into Hastings; d is outward
RA0, RA1, RD0, RD1 = 0.35, 6.43, 0.09, 1.36      # ramp deck
LA1, LD1 = 8.89, 1.63                            # landing
Y_RB, Y_RT, Y_PAD = 0.19, 0.75, Y_WAY + 0.03
yR = lambda a: Y_RB + (Y_RT - Y_RB) * (a - RA0) / (RA1 - RA0)
HB = lambda pts: [HEP(a, d) for a, d in pts]
_ga = acc('metal')
def _quad3(P, col, nh):
    _ga.face(P, [(0, 0), (1, 0), (1, 1), (0, 1)], col, nh)
# toe plate (pad -> deck)
p0, p1, p2, p3 = HEP(0.0, RD0), HEP(RA0, RD0), HEP(RA0, RD1), HEP(0.0, RD1)
_quad3([(p0[0], Y_PAD + 0.005, p0[1]), (p1[0], Y_RB, p1[1]), (p2[0], Y_RB, p2[1]), (p3[0], Y_PAD + 0.005, p3[1])], C['galv'], (0, 1, 0))
walk_ramp(HB([(0.0, RD0), (RA0, RD0), (RA0, RD1), (0.0, RD1)]), HEP(0.0, 0.7), HEP(RA0, 0.7), Y_PAD, Y_RB)
# sloped deck in 6 bays (diamond-plate seams), outer skirt, wall-side return
NB = 6
for i in range(NB):
    a0, a1 = RA0 + (RA1 - RA0) * i / NB, RA0 + (RA1 - RA0) * (i + 1) / NB
    q = [HEP(a0, RD0), HEP(a1, RD0), HEP(a1, RD1), HEP(a0, RD1)]
    _quad3([(q[0][0], yR(a0), q[0][1]), (q[1][0], yR(a1), q[1][1]), (q[2][0], yR(a1), q[2][1]), (q[3][0], yR(a0), q[3][1])], C['galv'], (0, 1, 0))
    s0, s1 = HEP(a0, RD1), HEP(a1, RD1)
    _quad3([(s0[0], Y_PAD - 0.03, s0[1]), (s1[0], Y_PAD - 0.03, s1[1]), (s1[0], yR(a1), s1[1]), (s0[0], yR(a0), s0[1])], C['galvD'], (-HN[0], 0, -HN[1]))
    sm = HEP(a1 - 0.02, RD0); se = HEP(a1 - 0.02, RD1)
    bar('paint', (sm[0], yR(a1) + 0.004, sm[1]), (se[0], yR(a1) + 0.004, se[1]), 0.03, 0.006, col=C['galvD'])
    for k in range(3):                                   # skirt stiffener ribs
        aa = a0 + (a1 - a0) * (k + 0.5) / 3; rp = HEP(aa, RD1 + 0.01)
        bar('metal', (rp[0], Y_PAD, rp[1]), (rp[0], yR(aa) - 0.01, rp[1]), 0.04, 0.02, col=C['galvD'])
walk_ramp(HB([(RA0, RD0), (RA1, RD0), (RA1, RD1), (RA0, RD1)]), HEP(RA0, 0.7), HEP(RA1, 0.7), Y_RB, Y_RT)
# landing + two steps (galvanised boxes with darker nosings)
LAND_H = HB([(RA1, 0.01), (LA1, 0.01), (LA1, LD1), (RA1, LD1)])
prism('metal', LAND_H, Y_PAD - 0.03, Y_RT, C['galvD'], tcol=C['galv'])
walk_flat(LAND_H, Y_RT)
for (d0, d1, y) in ((LD1, LD1 + 0.3, 0.555), (LD1 + 0.3, LD1 + 0.6, 0.36)):
    st = HB([(RA1, d0), (LA1, d0), (LA1, d1), (RA1, d1)])
    prism('metal', st, Y_PAD - 0.03, y, C['galvD'], tcol=C['galv']); walk_flat(st, y)
    na, nb = HEP(RA1, d1 - 0.03), HEP(LA1, d1 - 0.03)
    bar('paint', (na[0], y + 0.004, na[1]), (nb[0], y + 0.004, nb[1]), 0.05, 0.006, col=C['dark'])
na, nb = HEP(RA1, LD1 - 0.03), HEP(LA1, LD1 - 0.03)
bar('paint', (na[0], Y_RT + 0.004, na[1]), (nb[0], Y_RT + 0.004, nb[1]), 0.05, 0.006, col=C['dark'])
SB['hastings_ramp'] = [r2(p) for p in HB([(0.0, RD0), (LA1, 0.0), (LA1, LD1 + 0.6), (RA1, LD1 + 0.6), (RA1, RD1), (0.0, RD1)])]


def picket_rail3(P, h=0.95, pitch=0.12, post_every=1.6, col=C['galv']):
    """galvanised picket guard rail along 3D base points [(x, ybase, z)]: posts, top + bottom rails, square pickets"""
    for i in range(len(P) - 1):
        p, q = P[i], P[i + 1]; L = math.hypot(q[0] - p[0], q[2] - p[2])
        bar('metal', (p[0], p[1] + h, p[2]), (q[0], q[1] + h, q[2]), 0.045, 0.035, col=col)
        bar('metal', (p[0], p[1] + 0.1, p[2]), (q[0], q[1] + 0.1, q[2]), 0.035, 0.025, col=col)
        n = max(1, int(L / pitch))
        for k in range(1, n):
            t = k / n; x, yb, z = p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t
            bar('metal', (x, yb + 0.1, z), (x, yb + h, z), 0.016, col=col)
        m = max(1, int(round(L / post_every)))
        for k in range(m + 1):
            if k == m and i < len(P) - 2: continue
            t = k / m; x, yb, z = p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t
            bar('metal', (x, yb - 0.02, z), (x, yb + h + 0.04, z), 0.05, col=col)


def hp3(a, d, y): x, z = HEP(a, d); return (x, y, z)


# ramp outer rail, turning down the steps' west side; east rail along the landing edge and down the steps
picket_rail3([hp3(RA0, 1.3, Y_RB), hp3(RA1 + 0.04, 1.3, Y_RT), hp3(RA1 + 0.04, LD1 + 0.05, Y_RT), hp3(RA1 + 0.04, LD1 + 0.55, 0.36)])
picket_rail3([hp3(LA1 - 0.04, 0.05, Y_RT), hp3(LA1 - 0.04, LD1 + 0.05, Y_RT), hp3(LA1 - 0.04, LD1 + 0.55, 0.36)])
col_line([HEP(RA0, 1.3), HEP(RA1 + 0.04, 1.3), HEP(RA1 + 0.04, LD1 + 0.6)], 0, 1.9)
col_line([HEP(LA1 - 0.04, 0.0), HEP(LA1 - 0.04, LD1 + 0.6)], 0, 1.9)
# wall-side handrail (pipe on brackets) up the ramp
for a in (RA0 + 0.2, (RA0 + RA1) / 2, RA1 - 0.2):
    w0, w1 = hp3(a, 0.03, yR(a) + 0.86), hp3(a, 0.16, yR(a) + 0.86); bar('metal', w0, w1, 0.025, col=C['galv'])
bar('metal', hp3(RA0 - 0.1, 0.16, Y_RB + 0.86), hp3(RA1 + 0.3, 0.16, Y_RT + 0.86 + 0.3 * (Y_RT - Y_RB) / (RA1 - RA0)), 0.04, col=C['galv'])

# ============================================================================ 6. East Village drop-off loop + raised sidewalk (u 8..31.5)
# asphalt loop: v 2.8..7.0, round west end, joins the street and the Forsyth drive. Round 2 (seam fix): flat at the drive
# level (0.07) to u 26, then eased down to 0.024 at a cut square to the legacy road segment (187.3,-51.9)->(219.5,-70.9),
# 0.25 m past its start, so the legacy road (y 0.02) continues it with a 4 mm step and only a 0.25 m overlap; colour and
# texel size match ground.js's asphaltTexture (see C['asph'] / ASPH_UV)
def to_way(p): dx, dz = p[0] - 164.4, p[1] + 34.9; return (dx * WT[0] + dz * WT[1], dx * WN[0] + dz * WN[1])
_rd = (219.5 - 187.3, -70.9 + 51.9); _rl = math.hypot(*_rd); _rd = (_rd[0] / _rl, _rd[1] / _rl)
_rc = (187.3 + _rd[0] * 0.25, -51.9 + _rd[1] * 0.25)
def _cut(v):   # point on the cut line (perpendicular to the road) at WAY v
    a, b = to_way((_rc[0] + _rd[1] * 6, _rc[1] - _rd[0] * 6)), to_way((_rc[0] - _rd[1] * 6, _rc[1] + _rd[0] * 6))
    t = (v - a[1]) / (b[1] - a[1]); return (a[0] + (b[0] - a[0]) * t, v)
Y_LEND = 0.024
LOOP_A = [(26.0, 2.8)] + LOOP_ARC + [(26.0, 7.0)]
LOOP_B = [(26.0, -0.5), _cut(-0.5), _cut(7.0), (26.0, 7.0), (26.0, 2.8)]
top('ground', M(WF, LOOP_A), Y_ASPH, C['asph'], ASPH_UV)
_ub = max(LOOP_B[1][0], LOOP_B[2][0])
_ly = lambda u: Y_ASPH + (Y_LEND - Y_ASPH) * min(1, max(0, (u - 26.0) / (_ub - 26.0))) ** 0.8
_pb = M(WF, LOOP_B)
acc('ground').face([(q[0], _ly(uv[0]), q[1]) for q, uv in zip(_pb, LOOP_B)], [(q[0] * ASPH_UV, -q[1] * ASPH_UV) for q in _pb], C['asph'], (0, 1, 0))
# brick edge around the loop: 1 cm granite lip face
_lip = M(WF, [(26.0, 0.0), (26.0, 2.8)] + LOOP_ARC + [(10.4, 7.0)])
sides('granite', _lip, Y_ASPH - 0.01, Y_WAY, C['granite'], closed=False); sides('granite', _lip[::-1], Y_ASPH - 0.01, Y_WAY, C['granite'], closed=False)
LOOP = [LOOP_B[0], LOOP_B[1], LOOP_B[2]] + [(26.0, 7.0)] + LOOP_ARC[::-1] + [(26.0, 2.8)]
LOOPW = M(WF, LOOP)
SB['loop'] = [r2(p) for p in LOOPW]
# EV sidewalk: granite curb v 7.0..7.2 (yellow striped u 12..28), brick band, concrete apron v 9.4..face
# round 4 (curb notch): the curb swings out from u 29.4 to the legacy sidewalk curb at u 31.5 (v 7.85 = St Botolph
# centreline + 3.5 m), so the raised sidewalk no longer ends in a 0.85 m step face standing in the legacy roadway
SW_K = (29.4, 31.5, 7.85)
SW = [(10.4, 7.0), (SW_K[0], 7.0), (SW_K[1], SW_K[2]), (31.5, EV_V(31.5) - 0.06), (10.25, 10.8)]
SWW = M(WF, SW)
prism('brick', M(WF, [(10.4, 7.2), (SW_K[0] - 0.08, 7.2), (SW_K[1], SW_K[2] + 0.2), (31.5, EV_V(31.5) - 0.06), (10.25, 10.8)]), 0.0, Y_SW, (1, 1, 1))
prism('granite', M(WF, rect(10.4, 7.0, SW_K[0], 7.2)), 0.0, Y_SW, C['granite'])
prism('granite', M(WF, [(SW_K[0], 7.0), (SW_K[1], SW_K[2]), (SW_K[1], SW_K[2] + 0.2), (SW_K[0] - 0.08, 7.2)]), 0.0, Y_SW, C['granite'])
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
top('ground', DRIVE, 0.07, C['asph'], ASPH_UV)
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


kb = treekit.Batch(PFX + '_trees_shrubs_treekit', leaves=True)   # seasons: leaf layer (leaf_treekit)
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
# north-side rhododendron bed (round 3) + the young columnar tree by the pink planters
for k in range(6):   # round 4: kept low (0.8-1.0) so the pink planters read over / in front of them from the photo-89 camera
    u = -33.7 + k * 1.2; x, z = WF(u, DV(u) - 0.65 + 0.1 * (k % 2)); SHRUBS.append(((x, z), 0.2, 'rhodo', 0.8 + 0.1 * (k % 3), 700 + k, RHODO))
for i, (x, z) in enumerate(NORTH_TREES):
    kb.bare_tree(960 + i, 6.0 if i == 0 else 5.0, 0.1 if i == 0 else 0.14, 'columnar' if i == 0 else 'vase', bl(x, z, Y_WAY if i == 0 else 0.2))
    col_circ(x, z, 0.12, 0, 4.0)
for k, (u, v) in enumerate(((-49.2, 8.4), (-48.7, 8.9))):
    x, z = WF(u, v); SHRUBS.append(((x, z), 0.2, 'rhodo', 1.3, 720 + k, RHODO))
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
    for j, tint in ((-0.15, (0.55, 0.12, 0.25)), (0.15, (0.62, 0.32, 0.08))):     # flowers (owner's views: late summer)
        SHRUBS.append(((cx + WT[0] * j, cz + WT[1] * j), Y_WAY + 0.62, 'rhodo', 0.35, 950 + i * 2 + int(j > 0), tint))
for sh in SHRUBS:
    (x, z), y, kind, size, seed = sh[:5]; tint = sh[5] if len(sh) > 5 else None
    kb.shrub(seed, kind, size, bl(x, z, y), leaf_tint=tint if kind != 'winter_bare' else None)

# ============================================================================ textures (numpy -> packed PNGs) + sign atlas
def img(name, arr, noncolor=False):
    h, w = arr.shape[:2]
    im = bpy.data.images.get(name) or bpy.data.images.new(name, w, h, alpha=False)
    if noncolor: im.colorspace_settings.name = 'Non-Color'
    a = np.ones((h, w, 4), np.float32); a[..., :3] = np.clip(arr[..., :3], 0, 1)
    im.pixels.foreach_set(a[::-1].ravel()); im.file_format = 'PNG'; im.pack()
    return im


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

# sign atlas (PIL via the system python; Blender's python has no PIL)
ATLAS = {'hastings': (0, 0, 512, 256), 'noentry': (512, 0, 1024, 256), 'no': (0, 256, 512, 512), 'no_flat': (512, 256, 1024, 512),
         'mugar': (0, 512, 1024, 853)}
AW, AH = 1024, 1024
tmp = os.path.join(tempfile.gettempdir(), 'sbw_signs.png')
code = r'''
from PIL import Image, ImageDraw, ImageFont
import sys
im = Image.new("RGB", (1024, 1024), (255, 255, 255)); d = ImageDraw.Draw(im)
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
# carved name panel (Mugar entrance header): stone ground, incised letters in three lines
import random
rr = random.Random(7)
d.rectangle([0, 512, 1023, 853], fill=(168, 158, 138))
for k in range(7000):
    x, y = rr.randrange(1024), rr.randrange(512, 853); c = rr.choice([(150, 141, 123), (182, 172, 152), (160, 150, 131)])
    d.point((x, y), fill=c)
d.rectangle([6, 518, 1017, 847], outline=(146, 137, 120), width=3)
for (T, yc) in (("MUGAR", 600), ("LIFE SCIENCES", 684), ("BUILDING", 766)):
    sz = 74
    while True:
        f = F(sz); w = d.textlength(T, font=f) + 0.12 * sz * (len(T) - 1)
        if w <= 900 or sz < 20: break
        sz -= 1
    x = 512 - w / 2
    for ch in T:
        d.text((x, yc + 2), ch, fill=(196, 187, 167), font=f, anchor="lm")
        d.text((x, yc - 1), ch, fill=(118, 110, 95), font=f, anchor="lm")
        d.text((x, yc), ch, fill=(84, 78, 67), font=f, anchor="lm")
        x += d.textlength(ch, font=f) + 0.12 * sz
im.save(sys.argv[1])
'''
subprocess.run(['python3', '-c', code, tmp], check=True)
sim = bpy.data.images.load(tmp); sim.name = PFX + '_signs'; sim.pack()
for key, P, nrm in SIGNS:
    x0, y0, x1, y1 = ATLAS[key]
    uv = [(x0 / AW, 1 - y1 / AH), (x1 / AW, 1 - y1 / AH), (x1 / AW, 1 - y0 / AH), (x0 / AW, 1 - y0 / AH)]
    acc('sign').face(P, uv, (1, 1, 1), nrm)

TEX = {'brick': img(PFX + '_brick', brick), 'granite': img(PFX + '_granite', gran), 'ground': img(PFX + '_ground', grd),
       'gravel': img(PFX + '_gravel', GRAVEL_COL), 'gravel_n': img(PFX + '_gravel_normal', GRAVEL_NRM, noncolor=True)}

# ============================================================================ materials + objects
SPEC = {  # key: (material, object, tex, base, rough, metal, vcol, double)
    'brick':   (PFX + '-brick', PFX + '_brick_way_walks', 'brick', None, 0.9, 0.0, False, False),
    'granite': (PFX + '-granite', PFX + '_granite_concrete_stairs_ramps', 'granite', None, 0.8, 0.0, True, False),
    'ground':  (PFX + '-ground', PFX + '_gravel_mulch_asphalt_lawn', 'ground', None, 0.97, 0.0, True, False),
    'paint':   (PFX + '-paint', PFX + '_planters_bins_fence_paint', None, None, 0.7, 0.0, True, True),
    'metal':   (PFX + '-metal', PFX + '_rails_fences_racks_lamps', None, None, 0.45, 0.6, True, False),
    'sign':    (PFX + '-signs', PFX + '_signs', 'sign', None, 0.6, 0.0, False, False),
    'gravel':  (PFX + '-gravel', PFX + '_rock_garden_gravel', 'gravel', None, 0.95, 0.0, False, False),   # + normal map
    'lamp':    ('lamp-' + PFX + '-sconce', PFX + '_lamp_sconce_glass', None, '#f2e6cc', 0.3, 0.0, False, False),  # glb.js: lit at night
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
    elif base: bs.inputs['Base Color'].default_value = (*lin(base), 1.0)
    if key == 'gravel':
        nn = nt.nodes.new('ShaderNodeTexImage'); nn.image = TEX['gravel_n']; nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = 1.0
        nt.links.new(nn.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], bs.inputs['Normal'])
    if key == 'lamp':
        bs.inputs['Emission Color'].default_value = (*lin('#ffd9a0'), 1.0); bs.inputs['Emission Strength'].default_value = 1.0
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
AREA_WAY = M(WF, [(-56.5, -23.2), (0.4, -23.2), (0.4, -0.3), (21.4, -0.3), (31.8, -0.6), (31.8, 11.6), (10.2, 11.2), (-13.5, 11.6), (-18.6, 10.7), (-47.7, 9.7), (-56.5, 9.6)])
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
    'unverified': [
        {'id': 'cullinane-garage-ramp-dock', 'status': 'unverified', 'area': [r2(p) for p in AREA_CUL],
         'note': 'Garage ramp down to a door in Cullinane east yard + loading dock with dark canopy: a guess from the BPDA ortho '
                 'and OSM only (no street photo). Owner photo requested by the coordinator (round 2).'},
        {'id': 'mugar-entrance-and-stair', 'status': 'pose-fitted (photos 89/90/91, text description only)',
         'note': 'Round 3: stair + landing in the OSM bump, entrance on BPDA wall A-B; positions from match/plan.json and '
                 'pose_fit; heights / proportions estimated. Round 4: the Mugar module dropped the OSM bump (wall A-B).'},
    ],
    'tris': TRIS,
}
with open(PLAN, 'w') as f: json.dump(plan, f, separators=(',', ':'))
print('PLAN', PLAN)
SB['areas'] = plan['areas']; SB['pits'] = plan['pits']
with open(os.path.join(HERE, 'sheet.json'), 'w') as f: json.dump(SB, f)
