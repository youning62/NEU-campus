"""Builds assets/blender/core/site-curry-east.blend from scratch: the sunken Curry east lane (owner grade map + photos
cur1-cur6): pit floor (brick court / asphalt drive) following the grade field of plan.py, retaining walls and building
plinths, the plaza ramp (R1 + landing + R2) with black 5-rail pipe railings, the light well, the board fence + sett strip,
Blackman loading dock + stair, Curry east court (accessible pad, gravel bed + boulders, ivy columns, flower island, shrub
bed + planter, bollards, red-awning lower entrance), the Curry east entrance canopy with podium + stair, the Science Quad
tent pavilion, Sculpture Park egg sculpture + chain-and-post fence, blue guard booth. Trees come from greenery
(ctx.siteTrees in site-curry-east.js), not from here.
usage: blender -b --python research/buildings/site-curry-east/build_blend.py -- assets/blender/core/site-curry-east.blend
All objects are named pit_curryeast_* (never stencil-cut). Game coords (x east, y up, z south) -> Blender (x, -z, y)."""
import bpy, bmesh, math, os, sys, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import plan as P
OUTBLEND = os.path.abspath(sys.argv[sys.argv.index('--') + 1]) if '--' in sys.argv else os.path.join(HERE, 'site-curry-east.blend')
R = random.Random(20261220)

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

def auv(rect, s, t):
    x, y, w, h = rect; return ((x + s * w) / 2048.0, 1 - (y + t * h) / 256.0)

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
        uvs = [(p[0] / sc, -p[2] / sc) for p in pts]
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


# ================================================================== helpers
def pl(name): return 'p:' + name            # palette material key
def tri_sub(poly, maxe=1.4):
    out = []
    stack = [(poly[a], poly[b], poly[c]) for (a, b, c) in ear(poly)]
    while stack:
        a, b, c = stack.pop()
        e = [(math.dist(a, b), 0), (math.dist(b, c), 1), (math.dist(c, a), 2)]
        L_, k = max(e)
        if L_ <= maxe: out.append((a, b, c)); continue
        if k == 0: m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); stack += [(a, m, c), (m, b, c)]
        elif k == 1: m = ((b[0] + c[0]) / 2, (b[1] + c[1]) / 2); stack += [(a, b, m), (a, m, c)]
        else: m = ((c[0] + a[0]) / 2, (c[1] + a[1]) / 2); stack += [(a, b, m), (m, b, c)]
    return out

def surf(mat, poly, yfn, dy=0.0, sc=2.4, maxe=1.4):
    m = mb(mat)
    for (a, b, c) in tri_sub(poly, maxe):
        pts = [(q[0], yfn(*q) + dy, q[1]) for q in (a, b, c)]
        m.add(pts, [(q[0] / sc, -q[2] / sc) for q in pts], (0, 1, 0))

def vwall(mat, a, b, ybot, ytop, out, step=1.0, sc=2.0):
    fb = ybot if callable(ybot) else (lambda x, z: ybot)
    ft = ytop if callable(ytop) else (lambda x, z: ytop)
    L_ = math.dist(a, b); n = max(1, int(math.ceil(L_ / step)))
    m = mb(mat)
    for i in range(n):
        p0 = (a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)
        p1 = (a[0] + (b[0] - a[0]) * (i + 1) / n, a[1] + (b[1] - a[1]) * (i + 1) / n)
        y00, y10, y01, y11 = fb(*p0), fb(*p1), ft(*p0), ft(*p1)
        if y01 - y00 < 0.02 and y11 - y10 < 0.02: continue
        u0, u1 = L_ * i / n / sc, L_ * (i + 1) / n / sc
        m.add([(p0[0], y00, p0[1]), (p1[0], y10, p1[1]), (p1[0], y11, p1[1]), (p0[0], y01, p0[1])],
              [(u0, y00 / sc), (u1, y10 / sc), (u1, y11 / sc), (u0, y01 / sc)], (out[0], 0, out[1]))

def outn(poly, i):
    n = len(poly); a, b = poly[i], poly[(i + 1) % n]
    area = sum(poly[k][0] * poly[(k + 1) % n][1] - poly[(k + 1) % n][0] * poly[k][1] for k in range(n))
    dx, dz = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dz) or 1
    return (dz / l, -dx / l) if area > 0 else (-dz / l, dx / l)

def lerp2(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)

def rail5(a, b, ya, yb, h=1.07, n=5, posts=1.8):
    for k in range(n):
        yy = 0.18 + (h - 0.18) * k / (n - 1)
        beam('ce_steel', (a[0], ya + yy, a[1]), (b[0], yb + yy, b[1]), 0.045 if k == n - 1 else 0.035)
    L_ = math.dist(a, b); m = max(1, int(round(L_ / posts)))
    for i in range(m + 1):
        t = i / m; x, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t; y = ya + (yb - ya) * t
        beam('ce_steel', (x, y, z), (x, y + h + 0.02, z), 0.05)

def picket(a, b, ya, yb=None, h=1.1, gap=0.13):
    yb = ya if yb is None else yb
    for yy in (0.1, h - 0.06): beam('ce_steel', (a[0], ya + yy, a[1]), (b[0], yb + yy, b[1]), 0.03)
    L_ = math.dist(a, b); n = max(1, int(L_ / gap))
    for i in range(n + 1):
        t = i / n; x, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t; y = ya + (yb - ya) * t
        beam('ce_steel', (x, y, z), (x, y + h, z), 0.018)
    for p, y in ((a, ya), (b, yb)): beam('ce_steel', (p[0], y, p[1]), (p[0], y + h + 0.06, p[1]), 0.05)

def bollard(x, z, y, h=0.95, mat='ce_steel', r=0.09):
    cyl(mat, x, z, r, y, y + h, n=10)
    sphere(mat, (x, y + h, z), r, nu=10, nv=4, vmin=0.5, vmax=1.0)

def curb_ring(poly, y, h=0.15, w=0.15, mat=None):
    mat = mat or pl('granite'); n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]; o = outn(poly, i)
        ai = (a[0] - o[0] * w, a[1] - o[1] * w); bi = (b[0] - o[0] * w, b[1] - o[1] * w)
        prism(mat, [a, b, bi, ai], y - 0.05, y + h, top=True)

def ellipse(cx, cz, rx, rz, ang=0.0, n=20):
    ca, sa = math.cos(ang), math.sin(ang)
    return [(cx + rx * math.cos(2 * math.pi * k / n) * ca - rz * math.sin(2 * math.pi * k / n) * sa,
             cz + rx * math.cos(2 * math.pi * k / n) * sa + rz * math.sin(2 * math.pi * k / n) * ca) for k in range(n)]

def rrect(c, u, along, across, r, n=4):
    v = (-u[1], u[0]); pts = []
    for (cs, ct, a0) in [(along / 2 - r, -across / 2 + r, -90), (along / 2 - r, across / 2 - r, 0), (-along / 2 + r, across / 2 - r, 90), (-along / 2 + r, -across / 2 + r, 180)]:
        for k in range(n + 1):
            a = math.radians(a0 + 90 * k / n); s, t = cs + r * math.cos(a), ct + r * math.sin(a)
            pts.append((c[0] + u[0] * s + v[0] * t, c[1] + u[1] * s + v[1] * t))
    return pts

F = P.field
H = P.height
def HS(x, z): return P.height(x, z) if P.inside((x, z), P.MASK) else 0.0      # ground: pit floor inside the mask, 0 outside
def hedgecol(x, z, y, r, h, mat='hedge'):
    """clipped hedge-tree / juniper column (photo cur1 / cur2): leafy stacked blobs, species + size jitter"""
    k = int((x * 7.3 + z * 3.1) * 10) % 3
    tile = {'hedge': ['privet', 'privet2', 'privet'][k], 'rhodo': ['juniper', 'yew', 'juniper'][k]}.get(mat, 'privet')
    column(tile, x, y, z, r * (0.9 + 0.08 * k), h * (0.92 + 0.06 * k))
# ------------------------------------------------------------------ leafy shrubs (QA pass): one textured material (tex/leaf.jpg,
# 4 x 4 atlas of seamless leaf tiles), irregular lumpy blobs welded + smooth-shaded in Blender, several sizes / species
TILE = {'privet': 0, 'privet2': 1, 'rhodo': 2, 'rhodo2': 3, 'juniper': 4, 'yew': 5, 'hosta': 6, 'grass': 7, 'maple': 8,
        'maplered': 9, 'ivy': 10, 'flowers': 11, 'sedum': 12}
LEAFM = 'ce_leaf'
RS = random.Random(424242)
def _tuv(tile, u, v):
    c, r = tile % 4, tile // 4
    return ((c + 0.03 + 0.94 * u) / 4.0, 1 - (r + 0.03 + 0.94 * v) / 4.0)
def blob(tile, x, y, z, rx, rz, h, rough=0.22, nu=10, nv=6, ph1=2.3, ang=0.0):
    """irregular leafy dome: ellipsoid (rx, rz, ~h) with low-frequency lobes + jitter, bottom ring tucked in at the ground"""
    t = TILE[tile] if isinstance(tile, str) else tile
    rr = random.Random(RS.random())
    lobes = [(rr.randint(2, 4), rr.uniform(0, 6.283), rr.uniform(0.35, 1.0)) for _ in range(3)]
    sa = sum(a for _, _, a in lobes); jit = {}
    def f(i, j):
        if j == 0: return 1.0
        i %= nu
        if (i, j) not in jit: jit[(i, j)] = rr.uniform(-0.07, 0.07)
        th = 2 * math.pi * i / nu
        return 1 + rough * sum(a * math.sin(k * th + p + j * 0.8) for (k, p, a) in lobes) / sa + jit[(i, j)]
    ry = h * 0.58; cy = y + h * 0.42; ca, sn = math.cos(ang), math.sin(ang)
    def P(i, j):
        th = 2 * math.pi * i / nu; ph = ph1 * j / nv; r = f(i, j)
        lx, lz = rx * r * math.sin(ph) * math.cos(th), rz * r * math.sin(ph) * math.sin(th)
        yy = cy + ry * math.cos(ph) * (1 + (r - 1) * 0.6)
        return (x + lx * ca - lz * sn, max(y - 0.03, yy), z + lx * sn + lz * ca)
    ku = max(1, min(5, round(2 * math.pi * max(rx, rz) / 1.6)))
    while nu % ku: ku -= 1
    kv = max(1, min(3, round(h / 0.9)))
    while nv % kv: kv -= 1
    m = mb(LEAFM); C = (x, cy, z)
    for i in range(nu):
        ua, ub = i * ku / nu, (i + 1) * ku / nu; b0 = math.floor(ua + 1e-9); ua -= b0; ub = min(1.0, ub - b0)
        for j in range(nv):
            va, vb = j * kv / nv, (j + 1) * kv / nv; c0 = math.floor(va + 1e-9); va -= c0; vb = min(1.0, vb - c0)
            p00, p10, p11, p01 = P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)
            ctr = tuple((p00[k] + p11[k]) / 2 - C[k] for k in range(3))
            if j == 0: m.add([p00, p11, p01], [_tuv(t, (ua + ub) / 2, va), _tuv(t, ub, vb), _tuv(t, ua, vb)], ctr)
            else: m.add([p00, p10, p11, p01], [_tuv(t, ua, va), _tuv(t, ub, va), _tuv(t, ub, vb), _tuv(t, ua, vb)], ctr)
def shrub(tile, x, y, z, r, h, n=None, tile2=None, spread=0.55):
    """clipped shrub mass: a main blob plus 1-3 smaller satellites (irregular silhouette, mixed sizes)"""
    rr = random.Random(RS.random())
    n = rr.randint(1, 3) if n is None else n
    a0 = rr.uniform(0, 6.283)
    blob(tile, x, y, z, r * rr.uniform(0.9, 1.1), r * rr.uniform(0.8, 1.0), h, ang=rr.uniform(0, 3.14))
    for k in range(n):
        a = a0 + k * 2.1 + rr.uniform(-0.4, 0.4); d = r * spread * rr.uniform(0.8, 1.15); s = rr.uniform(0.5, 0.78)
        blob(tile2 if (tile2 and k % 2 == 0) else tile, x + math.cos(a) * d, y, z + math.sin(a) * d, r * s, r * s * rr.uniform(0.8, 1.0),
             h * rr.uniform(0.6, 0.85), nu=8, nv=4, ang=a)
def column(tile, x, y, z, r, h):
    """clipped hedge-tree / juniper column: three stacked lumpy blobs (photo cur1 / cur2)"""
    rr = random.Random(RS.random())
    blob(tile, x, y, z, r, r * 0.92, h * 0.5, rough=0.16)
    blob(tile, x + rr.uniform(-0.15, 0.15), y + h * 0.3, z + rr.uniform(-0.15, 0.15), r * 0.9, r * 0.84, h * 0.45, rough=0.2, nu=9)
    blob(tile, x + rr.uniform(-0.2, 0.2), y + h * 0.6, z + rr.uniform(-0.2, 0.2), r * 0.68, r * 0.64, h * 0.4, rough=0.22, nu=8, nv=4)
def galvrail(a, b, ya, yb, h=1.07, n=3, posts=2.0):
    for k in range(n):
        yy = 0.15 + (h - 0.15) * k / (n - 1)
        beam(pl('galv'), (a[0], ya + yy, a[1]), (b[0], yb + yy, b[1]), 0.05)
    L_ = math.dist(a, b); m = max(1, int(round(L_ / posts)))
    for i in range(m + 1):
        t = i / m; x, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t; y = ya + (yb - ya) * t
        beam(pl('galv'), (x, y, z), (x, y + h + 0.03, z), 0.055)

# ================================================================== 1. pit floor (brick) + asphalt overlays
MASK = [tuple(p) for p in P.MASK]; WELL = [tuple(p) for p in P.WELL]
FLOOR = MASK[:24] + [WELL[3], WELL[2], WELL[1], WELL[0]]   # QA: +1 vertex (BLK_NE)
surf('ce_brick', FLOOR, F, 0.0, sc=2.4)

def ribbon(pts, w):
    """polyline -> outline polygon of width w (mitred)"""
    L_, Rr = [], []
    for i, p in enumerate(pts):
        if i == 0: d = P.unit(pts[0], pts[1])
        elif i == len(pts) - 1: d = P.unit(pts[-2], pts[-1])
        else:
            d1, d2 = P.unit(pts[i - 1], p), P.unit(p, pts[i + 1]); d = P.unit((0, 0), (d1[0] + d2[0], d1[1] + d2[1]))
        n = (-d[1], d[0]); L_.append((p[0] + n[0] * w / 2, p[1] + n[1] * w / 2)); Rr.append((p[0] - n[0] * w / 2, p[1] - n[1] * w / 2))
    return L_ + Rr[::-1]
DRV = [tuple(p) for p in P.DRIVE[:-1]] + [(173.6, 61.0)]
surf('ce_asph', ribbon(DRV, P.DRIVE_W), F, 0.015, sc=4.0)
surf('ce_asph', ribbon([(163.6, 36.1), (182.3, 26.0)], 5.0), F, 0.015, sc=4.0)
surf('ce_asph', ribbon([(172.4, 55.8), (178.6, 52.5)], 5.0), F, 0.015, sc=4.0)
surf('ce_asph', [(171.0, 52.2), (174.5, 51.0), (176.0, 55.5), (172.5, 57.0)], F, 0.015, sc=4.0)   # QA: junction patch (brick gap between the ribbons)

# ================================================================== 2. retaining walls + building plinths along the pit edge
WALLCOL = {2: 'ell', 3: 'ell', 4: 'blackman', 5: 'curry', 6: 'curry', 7: 'curry', 8: 'curry', 9: 'curry', 10: 'curry',
           20: 'mugar', 21: 'mugar', 22: 'mugar', 23: 'mugar'}
for i in range(len(FLOOR)):
    if i in (0,) or i >= 24: continue
    a, b = FLOOR[i], FLOOR[(i + 1) % len(FLOOR)]
    o = outn(FLOOR, i); inw = (-o[0], -o[1])
    if i in WALLCOL:
        # building plinth: brick of the building from the pit floor up under its wall (+ a stone base band)
        vwall(pl(WALLCOL[i]), a, b, F, 0.03, inw)
        vwall(pl('conc'), (a[0] + inw[0] * 0.03, a[1] + inw[1] * 0.03), (b[0] + inw[0] * 0.03, b[1] + inw[1] * 0.03), F, lambda x, z: F(x, z) + 0.35, inw)
    else:
        vwall('ce_conc', a, b, F, 0.10, inw)
        # granite coping just outside the edge (lawn / plaza side)
        if max(-F(*a), -F(*b)) > 0.03:
            ao, bo = (a[0] + o[0] * 0.3, a[1] + o[1] * 0.3), (b[0] + o[0] * 0.3, b[1] + o[1] * 0.3)
            prism(pl('granite'), [a, b, bo, ao], -0.1, 0.10)
# lawn-side retaining walls taller than 0.45 m get a black picket on top (tent terrace side, photo cur4)
for i in (15, 16, 17):
    a, b = FLOOR[i], FLOOR[i + 1]
    if -F(*a) > 0.45 or -F(*b) > 0.45:
        o = outn(FLOOR, i); picket((a[0] + o[0] * 0.15, a[1] + o[1] * 0.15), (b[0] + o[0] * 0.15, b[1] + o[1] * 0.15), 0.10, 0.10, h=1.0)

# ================================================================== 3. ramp: R1 (east along the plaza edge) + landing + R2 (SSE into the yard)
R1 = [tuple(p) for p in P.R1]; LAND = [tuple(p) for p in P.LAND]; R2W = [tuple(p) for p in P.R2_WALK]
r1y, r2y = P.r1_y, P.r2_y
surf('ce_conc', R1, r1y, 0.0, sc=3.0)
surf('ce_conc', LAND, lambda x, z: P.Y_B, 0.0, sc=3.0)
surf('ce_conc', R2W, r2y, 0.0, sc=3.0)
# R1 sides: south side down to the yard floor, north side down to the light-well floor (east of the well's west edge)
r1s = (R1[3], R1[2]); r1n = (R1[0], R1[1])
vwall('ce_conc', r1s[0], r1s[1], F, lambda x, z: r1y(x, z) + 0.08, (-P.N1[0], -P.N1[1]))
vwall('ce_conc', WELL[0], R1[1], P.WELL_Y, lambda x, z: r1y(x, z) + 0.08, P.N1)
vwall('ce_conc', LAND[0], LAND[1], P.WELL_Y, P.Y_B + 0.08, P.N1)
vwall('ce_conc', LAND[3], LAND[0], F, P.Y_B + 0.08, (-P.U1[0], -P.U1[1]))
vwall('ce_conc', P.lerp(LAND[2], LAND[3], 0.72), LAND[3], F, P.Y_B + 0.08, (-P.N1[0], -P.N1[1]))   # QA: was a 0.13 m curb across R2's top
# R2 west side wall (to the yard) + R2 east bed (mulch, hedge-tree bed up to Mugar, photo cur2 left)
r2w = (R2W[0], R2W[3])
vwall('ce_conc', r2w[0], r2w[1], F, lambda x, z: r2y(x, z) + 0.08, P.W2)
BED2 = [tuple(P.R2[1]), tuple(P.R2[2]), tuple(P.R2[3]), tuple(P.R2[4]), R2W[1]]
surf(pl('mulch'), BED2, r2y, 0.06, maxe=2.0)
for k in range(10):
    t = (k + 0.5) / 10; c = P.lerp(P.B, P.C2, t); q = P.add(c, P.W2, -2.3)
    hedgecol(q[0], q[1], r2y(*q) + 0.05, 1.15, 5.2 + 0.4 * (k % 3))
# yard side of R2 (behind the board fence): a second row of hedge-trees (photo cur2 right)
for k in range(7):
    t = 0.08 + k * 0.13; c = P.lerp(P.B, P.C2, t); q = P.add(c, P.W2, P.RW + 1.9)
    hedgecol(q[0], q[1], F(*q), 1.35, 5.6 + 0.5 * (k % 2))
# sett strip on R2's west edge (photo cur2), outside the rail
SETT = [R2W[0], P.add(P.B, P.W2, P.RW - 0.6), P.add(P.C2, P.W2, P.RW - 0.6), R2W[3]]
surf(pl('sett'), SETT, r2y, 0.006)
# rails (black, 5 horizontal pipes): R1 both sides, landing north + east, R2 east side and west side (inside the setts)
def rails_on(a, b, fy, inset_n, inset):
    a2, b2 = P.add(a, inset_n, inset), P.add(b, inset_n, inset)
    n = max(1, int(math.ceil(math.dist(a, b) / 3.0)))
    for k in range(n):
        p0, p1 = lerp2(a2, b2, k / n), lerp2(a2, b2, (k + 1) / n)
        rail5(p0, p1, fy(*p0), fy(*p1))
rails_on(R1[0], R1[1], r1y, (-P.N1[0], -P.N1[1]), 0.1)
rails_on(R1[3], R1[2], r1y, P.N1, 0.1)
rails_on(LAND[0], LAND[1], lambda x, z: P.Y_B, (-P.N1[0], -P.N1[1]), 0.1)
rails_on(R2W[1], R2W[2], r2y, P.W2, 0.1)
rails_on(SETT[1], SETT[2], r2y, (0, 0), 0.0)
# board fence on R2's west edge (photo cur2 right: weathered vertical boards ~1.6 m), first 80 % of the ramp
for k in range(16):
    t0, t1 = 0.05 * k, 0.05 * (k + 1)
    a, b = P.lerp(r2w[0], r2w[1], t0), P.lerp(r2w[0], r2w[1], t1)
    ya, yb = r2y(*a), r2y(*b)
    m = mb(pl('wood' if k % 3 else 'wood_d'))
    for (p0, p1, y0, y1, side) in ((a, b, ya, yb, 1), (b, a, yb, ya, -1)):
        o = (P.W2[0] * side, P.W2[1] * side)
        q0, q1 = P.add(p0, P.W2, 0.03 * side), P.add(p1, P.W2, 0.03 * side)
        m.add([(q0[0], y0 + 0.05, q0[1]), (q1[0], y1 + 0.05, q1[1]), (q1[0], y1 + 1.65, q1[1]), (q0[0], y0 + 1.65, q0[1])],
              [(0, 0)] * 4, (o[0], 0, o[1]))
    beam(pl('wood_d'), (a[0], ya, a[1]), (a[0], ya + 1.7, a[1]), 0.1)
# yard-side juniper bed below R1 (photo cur1 right: tall junipers), mulch with granite curb
JB = [P.add(P.lerp(r1s[0], r1s[1], 0.15), (0, 0)), P.add(P.lerp(r1s[0], r1s[1], 0.92), (0, 0)),
      P.add(P.lerp(r1s[0], r1s[1], 0.92), P.N1, -2.4), P.add(P.lerp(r1s[0], r1s[1], 0.15), P.N1, -2.4)]
surf(pl('mulch'), JB, F, 0.08, maxe=2.0)
for k in range(5):
    q = P.add(P.lerp(r1s[0], r1s[1], 0.2 + 0.17 * k), P.N1, -1.5)
    hedgecol(q[0], q[1], F(*q), 1.25, 6.4 + 0.5 * (k % 2), 'rhodo')

# ================================================================== 4. Mugar basement green roof (photo cur1): sedum + grasses, galvanized pipe
# rails, steel stair from the plaza down to a basement door in Mugar's face
WY = P.WELL_Y
surf(pl('sedum'), WELL, lambda x, z: WY, 0.0, maxe=1.2)
for k in range(28):
    c = P.lerp(WELL[5], WELL[2], R.uniform(0.1, 0.9)); c = P.add(c, P.unit(WELL[5], WELL[4]), R.uniform(-2.5, 3.5))
    if P.inside(c, WELL) and not P.inside(c, P.WSTAIR['poly']):
        r_ = R.uniform(0.35, 0.75); blob(['sedum', 'grass', 'hosta'][k % 3], c[0], WY, c[1], r_, r_ * R.uniform(0.7, 1.0), R.uniform(0.15, 0.4), nu=8, nv=3)
for (i, top) in ((3, 0.03), (4, 0.10), (5, 0.10)):
    a, b = WELL[i], WELL[(i + 1) % len(WELL)]; o = outn(WELL, i); inw = (-o[0], -o[1])
    vwall(pl('mugar') if i == 3 else 'ce_conc', a, b, WY - 0.05, top, inw)
vwall('ce_conc', WELL[2], WELL[3], WY - 0.05, P.Y_B + 0.08, (-outn(WELL, 2)[0], -outn(WELL, 2)[1]))
# steel stair (galvanized stringers + treads) and the basement door at its foot
ws = P.WSTAIR; wa, wn, wo = tuple(ws['a']), tuple(ws['wn']), tuple(ws['o'])
for k in range(1, ws['n'] + 1):
    q0 = P.add(wo, wa, (k - 1) * ws['run']); yk = -ws['rise'] * k
    box(pl('galv'), (*P.add(P.add(q0, wa, ws['run'] / 2), wn, 0.5),)[:0] or (P.add(P.add(q0, wa, ws['run'] / 2), wn, 0.5)[0], yk - 0.04, P.add(P.add(q0, wa, ws['run'] / 2), wn, 0.5)[1]),
        (ws['run'], 0.04, 1.0), math.atan2(-wa[1], wa[0]))
endW = P.add(wo, wa, ws['n'] * ws['run'])
for t in (0.02, 0.98):
    s0, s1 = P.add(wo, wn, t), P.add(endW, wn, t)
    beam(pl('galv'), (s0[0], -0.05, s0[1]), (s1[0], WY - 0.05, s1[1]), 0.06)
galvrail(P.add(wo, wn, 1.02), P.add(endW, wn, 1.02), 0.0, WY)
dq = P.add(P.add(endW, wa, 0.9), wn, 0.03)
box(pl('door'), (dq[0], WY, dq[1]), (1.0, 2.15, 0.06), math.atan2(-wa[1], wa[0]))
box(pl('black'), (dq[0], WY + 2.15, dq[1]), (1.2, 0.12, 0.1), math.atan2(-wa[1], wa[0]))
# small white cabinet + rusty pipes on the roof
cw = P.lerp(WELL[5], WELL[0], 0.5); cw = P.add(cw, P.unit(WELL[5], WELL[1]), 1.4)
box(pl('unit'), (cw[0], WY, cw[1]), (0.8, 0.9, 0.6), 0.2)
for t in (0.3, 0.65):
    c = P.add(P.lerp(WELL[4], WELL[5], t), P.unit(WELL[4], WELL[1]), 0.18)
    beam(pl('rust'), (c[0], WY, c[1]), (c[0], 0.6, c[1]), 0.14)
    beam(pl('rust'), (c[0], 0.55, c[1]), (c[0] + 0.25, 0.55, c[1] + 0.25), 0.12)
# galvanized pipe rails on the plaza edges (gap at the stair head)
galvrail(P.add(WELL[4], P.unit(WELL[4], WELL[5]), 1.3), WELL[5], 0.10, 0.10); galvrail(WELL[5], WELL[0], 0.10, 0.10)

# ================================================================== 5. Blackman loading dock + stair, dumpsters
DOCK = [tuple(p) for p in P.DOCK]
prism('ce_conc', DOCK, -P.D - 0.05, 0.0, top=True)
beam(pl('black'), (DOCK[3][0], 0.0, DOCK[3][1]), (DOCK[2][0], 0.0, DOCK[2][1]), 0.08)
ds = P.DOCK_ST; n = ds['n']
for k in range(1, n + 1):
    q = [P.blk(P.DOCK_S0 - k * ds['run'], 0.2), P.blk(P.DOCK_S0 - (k - 1) * ds['run'], 0.2), P.blk(P.DOCK_S0 - (k - 1) * ds['run'], P.DOCK_W), P.blk(P.DOCK_S0 - k * ds['run'], P.DOCK_W)]
    prism('ce_conc', q, -P.D - 0.05, -P.D * k / n + 0.0, top=True)
rail5(P.blk(P.DOCK_S0 - n * ds['run'], P.DOCK_W - 0.1), P.blk(P.DOCK_S0, P.DOCK_W - 0.1), -P.D, -P.D / n, h=0.95, n=2)
rail5(P.blk(P.DOCK_S0, P.DOCK_W - 0.1), P.blk(P.DOCK_S0 + 5.0, P.DOCK_W - 0.1), 0.0, 0.0, h=0.95, n=2)
# QA: stoop + stair at Blackman's north east door (the yard now reaches the face north of the dock)
STP = [tuple(p) for p in P.STOOP]
prism('ce_conc', STP, -P.D - 0.05, 0.0, top=True)
sst = P.STAIRS[-1]
for k in range(1, sst['n'] + 1):
    q = [P.blk(P.ST_S1 + (k - 1) * 0.3, 0), P.blk(P.ST_S1 + k * 0.3, 0), P.blk(P.ST_S1 + k * 0.3, P.ST_T), P.blk(P.ST_S1 + (k - 1) * 0.3, P.ST_T)]
    prism('ce_conc', q, -P.D - 0.05, -sst['rise'] * k, top=True)
rail5(P.blk(P.ST_S0, P.ST_T - 0.1), P.blk(P.ST_S1, P.ST_T - 0.1), 0.0, 0.0, h=0.95, n=2)
rail5(P.blk(P.ST_S1, P.ST_T - 0.1), P.blk(P.ST_S1 + P.STAIRS[-1]['n'] * 0.3, P.ST_T - 0.1), 0.0, -P.D, h=0.95, n=2)
rail5(P.blk(P.ST_S0, 0.1), P.blk(P.ST_S0, P.ST_T - 0.1), 0.0, 0.0, h=0.95, n=2)
for s in (8.0, 10.2):
    c = P.blk(s, 1.6); box(pl('dumpster'), (c[0], -P.D, c[1]), (1.9, 1.25, 1.1), math.atan2(-P.BU[1], P.BU[0]))

# ================================================================== 6. Curry east court
u3 = P.unit(P.MUG_W2, P.MUG_W3); n3 = (-u3[1], u3[0])          # n3 = west (away from Mugar)
u1 = P.unit(P.MUG_W1, P.MUG_W2); n1 = (-u1[1], u1[0])
if n1[1] < 0: n1 = (-n1[0], -n1[1])
if n3[0] > 0: n3 = (-n3[0], -n3[1])
# QA pass (photo cur3, camera refit from 6 bearings to (155.75, 30.75)): Mugar's faces W1->W2 (south-facing, the tall
# angled windows) and W2->W3 (the plain white wall with AC units) are orthogonal. The gravel bed with boulders and the two
# ivy columns are on W1->W2; the accessible pad sits in the corner in front of the white wall W2->W3 (not 6.6 m out).
# local frame: origin W2, a along u3 (W2 -> W3), b along n3 (out of the white wall, west)
def cq(a_, b_): return P.add(P.add(P.MUG_W2, u3, a_), n3, b_)
GBW = 2.6                                   # gravel bed depth in front of the ivy face
GB = [P.MUG_W1, P.MUG_W2, P.MUG_W3, cq(11.63, 0.95), cq(GBW + 0.8, 0.95), cq(GBW, 1.75), cq(GBW, 9.98)]
surf('ce_gravel', GB, F, 0.06, sc=2.0, maxe=2.0)
for i in (2, 3, 4, 5):
    a, b = GB[i], GB[(i + 1) % len(GB)]; o = outn(GB, i); ai, bi = P.add(a, o, -0.16), P.add(b, o, -0.16)
    prism(pl('granite'), [a, b, bi, ai], -P.D - 0.05, -P.D + 0.15)
for (s, t, r) in ((0.22, 1.6, 0.55), (0.5, 2.0, 0.45), (0.74, 1.5, 0.42), (0.36, 1.1, 0.35), (0.62, 2.1, 0.3)):
    q = P.add(P.lerp(P.MUG_W1, P.MUG_W2, s), n1, t); lump(pl('boulder' if r > 0.4 else 'boulder2'), q[0], -P.D + 0.03, q[1], r, r * 0.7)
for (s, t, r, h, tl) in ((0.47, 0.9, 0.8, 1.3, 'rhodo2'), (0.93, 1.2, 0.7, 1.1, 'yew'), (0.08, 1.0, 0.5, 0.6, 'grass')):
    q = P.add(P.lerp(P.MUG_W1, P.MUG_W2, s), n1, t); shrub(tl, q[0], -P.D + 0.06, q[1], r, h)
# ivy columns climbing the angled-window face (photo cur3: two tall columns, ~10 m)
ya1 = math.atan2(-u1[1], u1[0])
for s in (0.27, 0.8):
    c = P.add(P.lerp(P.MUG_W1, P.MUG_W2, s), n1, 0.12)
    box(pl('ivy'), (c[0], -P.D, c[1]), (0.9, 10.0 + P.D, 0.18), ya1)
    for k in range(11):
        q = P.add(P.add(c, u1, R.uniform(-0.35, 0.35)), n1, 0.1)
        rr_ = 0.95 - 0.035 * k + R.uniform(-0.15, 0.15)
        blob('ivy', q[0], -P.D + k * 1.0 + R.uniform(-0.2, 0.2), q[1], rr_, 0.5, 2.0, rough=0.35, nu=9, nv=4, ang=math.atan2(u1[1], u1[0]))
# AC condensers + black service pipes on the strip in front of the white wall
for a_ in (5.6, 6.6):
    q = cq(a_, 0.5); box(pl('unit'), (q[0], -P.D, q[1]), (0.85, 0.8, 0.6), math.atan2(-u3[1], u3[0]))
for a_ in (8.6, 9.0):
    q0 = cq(a_, 0.15); q1 = cq(a_, 0.55)
    beam(pl('black'), (q0[0], -P.D + 1.6, q0[1]), (q1[0], -P.D + 1.3, q1[1]), 0.16); beam(pl('black'), (q1[0], -P.D + 1.3, q1[1]), (q1[0], -P.D, q1[1]), 0.16)
# accessible parking pad: rounded asphalt in the corner, yellow hatch by the wall, blue symbols, striped bollard
PC = cq(8.05, 3.7)
PAD = rrect(PC, u3, 10.4, 5.2, 2.3)
surf('ce_asph', PAD, F, 0.015, sc=4.0)
v3 = n3
for k in range(6):
    a = cq(7.4 + k * 0.75, 1.45); b = cq(6.6 + k * 0.75, 3.75)
    beam(pl('yellow'), (a[0], -P.D + 0.025, a[1]), (b[0], -P.D + 0.025, b[1]), 0.1)
for (p0, p1) in ((cq(7.0, 3.8), cq(11.3, 3.8)), (cq(6.9, 1.4), cq(11.3, 1.4)), (cq(11.3, 1.4), cq(11.3, 3.8))):
    beam(pl('yellow'), (p0[0], -P.D + 0.025, p0[1]), (p1[0], -P.D + 0.025, p1[1]), 0.1)
for (a_, b_, sz) in ((11.6, 4.9, 1.3), (3.8, 2.3, 0.9)):
    c = cq(a_, b_); box(pl('blue'), (c[0], -P.D + 0.02, c[1]), (sz, 0.01, sz), math.atan2(-u3[1], u3[0]))
c = cq(10.7, 1.75); BOLL = c; cyl(pl('yellow'), c[0], c[1], 0.12, -P.D, -P.D + 1.0, n=10)
for k in range(4): cyl(pl('black'), c[0], c[1], 0.125, -P.D + 0.15 + k * 0.24, -P.D + 0.27 + k * 0.24, n=10)

# red-awning lower entrance in Curry's NE face (photo cur3) + bollards
uN = P.unit(P.CUR_N1, P.CUR_NE); nN = (uN[1], -uN[0])
if nN[0] < 0: nN = (-nN[0], -nN[1])
dc = P.lerp(P.CUR_N1, P.CUR_NE, 0.55)
ya = math.atan2(-uN[1], uN[0])
for (w, y0, y1, d, mat) in ((2.8, -P.D, 1.05, 0.03, pl('black')), (2.5, -P.D + 0.05, 0.95, 0.06, 'glass_ce')):
    q = P.add(dc, nN, d); box(mat, (q[0], y0, q[1]), (w, y1 - y0, 0.04), ya)
q = P.add(dc, nN, 0.55); box(pl('red'), (q[0], 1.1, q[1]), (3.2, 0.55, 1.0), ya)
for s in range(5):
    q = P.add(P.lerp(P.CUR_N1, P.CUR_NE, 0.15 + s * 0.17), nN, 3.6); bollard(q[0], q[1], -P.D)
# shrub bed + lawn with a low concrete planter wall along the annex north face (photo cur3)
uA = P.unit(P.ANX_NW, P.ANX_NE); nA = (uA[1], -uA[0])
if nA[1] > 0: nA = (-nA[0], -nA[1])
SB = [P.add(P.ANX_NW, uA, 1.0), P.add(P.ANX_NW, uA, 9.6), P.add(P.add(P.ANX_NW, uA, 9.6), nA, 2.8), P.add(P.add(P.ANX_NW, uA, 1.0), nA, 2.8)]
prism('ce_conc', SB, -P.D - 0.05, -P.D + 0.5, top=False)
surf(pl('lawn'), SB, lambda x, z: -P.D + 0.42, 0.0, maxe=2.0)
for k in range(6):
    q = P.add(P.add(P.ANX_NW, uA, 2.0 + k * 1.4), nA, 0.9 + (k % 2) * 0.6)
    shrub(['rhodo', 'yew', 'rhodo2', 'privet', 'rhodo', 'yew'][k], q[0], -P.D + 0.42, q[1], 0.7 + 0.12 * (k % 3), 1.0 + 0.25 * ((k + 1) % 3))
# flower island (oval, granite curb, flowers) north of the canopy
FC = P.add(P.ANX_NE, nA, 3.4); FI = ellipse(FC[0], FC[1], 2.6, 1.25, math.atan2(uA[1], uA[0]), 22)
prism(pl('granite'), FI, -P.D - 0.05, -P.D + 0.3, top=False)
surf(pl('mulch'), FI, lambda x, z: -P.D + 0.25, 0.0, maxe=1.2)
for k in range(14):
    a = k * 2.4; r = 0.4 + (k % 3) * 0.55
    q = (FC[0] + math.cos(a) * r * 1.6, FC[1] + math.sin(a) * r * 0.7)
    blob(['flowers', 'flowers', 'hosta', 'flowers'][k % 4], q[0], -P.D + 0.25, q[1], 0.42 + 0.08 * (k % 2), 0.38, 0.4 + 0.1 * (k % 3), nu=8, nv=3)
column('juniper', FC[0], -P.D + 0.25, FC[1], 0.42, 1.7)   # small conifer in the island
# lamp posts (black, lantern)
def lamp(x, z, y):
    cyl(pl('black'), x, z, 0.09, y, y + 0.5, n=10); cyl(pl('black'), x, z, 0.055, y + 0.5, y + 3.4, n=8)
    cyl(pl('lamp'), x, z, 0.17, y + 3.4, y + 3.95, n=8, r1=0.21); cyl(pl('black'), x, z, 0.24, y + 3.95, y + 4.1, n=8, r1=0.05)
lamp(150.0, 30.8, -P.D)

# ================================================================== 7. Curry east entrance: glazed front, podium, stair, canopy
uE = P.AU; nE = P.AN; yE = math.atan2(-uE[1], uE[0])
gl = P.anx(6.3, 0.05); box('glass_ce', (gl[0], 0.0, gl[1]), (11.4, 3.7, 0.04), yE)
for s in (0.6, 3.2, 6.3, 9.4, 12.0):
    q = P.anx(s, 0.07); box(pl('bronze'), (q[0], 0.0, q[1]), (0.12, 3.75, 0.08), yE)
q = P.anx(6.3, 0.07); box(pl('bronze'), (q[0], 3.7, q[1]), (11.6, 0.15, 0.1), yE)
POD = [tuple(p) for p in P.PODIUMS[0]['poly']]
prism('ce_conc', POD, -P.D - 0.05, 0.0, top=True)
st = P.STAIRS[0]
for k in range(1, st['n'] + 1):
    q = [P.anx(P.POD_S1 + (k - 1) * st['run'], 0), P.anx(P.POD_S1 + k * st['run'], 0), P.anx(P.POD_S1 + k * st['run'], P.POD_T), P.anx(P.POD_S1 + (k - 1) * st['run'], P.POD_T)]
    prism('ce_conc', q, -P.D - 0.05, -st['rise'] * k, top=True)
endS = P.POD_S1 + st['n'] * st['run']
rail5(P.anx(P.POD_S1 - 0.2, P.POD_T - 0.1), P.anx(endS, P.POD_T - 0.1), 0.0, -st['rise'] * st['n'], h=0.95, n=2)
rail5(P.anx(P.POD_S0, P.POD_T - 0.1), P.anx(P.POD_S1 - 0.2, P.POD_T - 0.1), 0.0, 0.0, h=0.95, n=2)
# canopy slab on square piers; fascia lettering (readable in photos cur3 / cur4)
CY0, CY1 = 4.3, 4.78; S0, S1, T0, T1 = -0.6, 11.6, -0.05, 3.6
CAN = [P.anx(S0, T0), P.anx(S1, T0), P.anx(S1, T1), P.anx(S0, T1)]
prism(pl('bronze'), CAN, CY0, CY1, top=False)
flat(pl('white'), CAN, CY0 - 0.001, down=True)
flat(pl('conc_d'), CAN, CY1)
for s in (0.2, 5.6, 10.8):
    q = P.anx(s, 2.9); y0 = H(*P.anx(s, 3.2)) if s > P.POD_S1 else 0.0
    box(pl('curry'), (q[0], min(y0, F(*q)) - 0.05, q[1]), (0.55, CY0 - min(y0, F(*q)) + 0.05, 0.55), yE)
# sign texture rows: 0 'Northeastern University' (north end), 1 'John and Marcia Curry Student Center' (east face)
def sign(a, b, y0, y1, out, row, frac=1.0):
    rgt = (out[1], -out[0])                       # viewer's right when facing the sign (forward = -out)
    if (b[0] - a[0]) * rgt[0] + (b[1] - a[1]) * rgt[1] < 0: a, b = b, a
    m = mb('ce_sign'); c = P.lerp(a, b, 0.5); u = P.unit(a, b); L_ = math.dist(a, b) * frac
    a2, b2 = P.add(c, u, -L_ / 2), P.add(c, u, L_ / 2)
    a2, b2 = P.add(a2, out, 0.012), P.add(b2, out, 0.012)
    r = (0, row * 128, 2048, 128)
    m.add([(a2[0], y0, a2[1]), (b2[0], y0, b2[1]), (b2[0], y1, b2[1]), (a2[0], y1, a2[1])],
          [auv(r, 0, 1), auv(r, 1, 1), auv(r, 1, 0), auv(r, 0, 0)], (out[0], 0, out[1]))
sign(P.anx(S0, T1), P.anx(S1, T1), CY0 + 0.04, CY1 - 0.04, nE, 1, 0.98)
sign(P.anx(S0, T0), P.anx(S0, T1), CY0 + 0.06, CY1 - 0.06, (-uE[0], -uE[1]), 0, 1.0)
sign(P.anx(S1, T0), P.anx(S1, T1), CY0 + 0.06, CY1 - 0.06, uE, 0, 1.0)   # QA: south end also reads 'Northeastern University' (photo cur4)
# QA: the lamp at anx(14, 3) was removed: it stood 2 m from the cur4 camera spot where the photo shows none

# ================================================================== 8. Science Quad tent pavilion (photos cur3 / cur4)
uT = P.unit((176.0, 50.0), (217.0, 28.0)); vT = (uT[1], -uT[0])            # vT = into the quad (north)
TC = (178.6, 44.6)
def T(s, t): return (TC[0] + uT[0] * s + vT[0] * t, TC[1] + uT[1] * s + vT[1] * t)
TER = [T(-6.2, -3.6), T(6.2, -3.6), T(6.2, 4.6), T(-6.2, 4.6)]
TY = 0.2
prism(pl('granite'), TER, min(HS(*p) for p in TER) - 0.08, TY, top=False)   # QA: SW corner sits on the -0.12 drive edge
surf(pl('mulch'), TER, lambda x, z: TY, 0.0, maxe=3.0)
TW = [T(-4.6, -2.4), T(4.6, -2.4), T(4.6, 3.4), T(-4.6, 3.4)]
surf(pl('conc'), TW, lambda x, z: TY + 0.03, 0.0, maxe=3.0)
yT = math.atan2(-uT[1], uT[0])
EH, RH = 2.7, 4.3
for i in range(4):
    a, b = TW[i], TW[(i + 1) % 4]; o = outn(TW, i)
    m = mb('glass_ce_tent')
    m.add([(a[0], TY + 0.03, a[1]), (b[0], TY + 0.03, b[1]), (b[0], TY + EH, b[1]), (a[0], TY + EH, a[1])], [(0, 0)] * 4, (o[0], 0, o[1]))
    n = max(1, int(round(math.dist(a, b) / 1.55)))
    for k in range(n + 1):
        q = P.lerp(a, b, k / n); beam(pl('tentframe'), (q[0], TY, q[1]), (q[0], TY + EH, q[1]), 0.08)
    beam(pl('tentframe'), (a[0], TY + EH, a[1]), (b[0], TY + EH, b[1]), 0.1)
    beam(pl('tentframe'), (a[0], TY + 0.9, a[1]), (b[0], TY + 0.9, b[1]), 0.05)
# gable roof along uT (ridge at t = 0.5)
tm = 0.5
r0, r1 = T(-4.75, tm), T(4.75, tm)
for (e0, e1) in ((T(-4.75, -2.55), T(4.75, -2.55)), (T(-4.75, 3.55), T(4.75, 3.55))):
    for want in (1, -1):
        mb(pl('tent')).add([(e0[0], TY + EH, e0[1]), (e1[0], TY + EH, e1[1]), (r1[0], TY + RH, r1[1]), (r0[0], TY + RH, r0[1])], [(0, 0)] * 4, (0, want, 0))
for (e0, e1, rr) in ((T(-4.75, -2.55), T(-4.75, 3.55), r0), (T(4.75, -2.55), T(4.75, 3.55), r1)):
    for want in (uT, (-uT[0], -uT[1])):
        mb(pl('tent')).add([(e0[0], TY + EH, e0[1]), (e1[0], TY + EH, e1[1]), (rr[0], TY + RH, rr[1])], [(0, 0)] * 3, (want[0], 0, want[1]))
# picket fence round the terrace (photo cur4) except the ramp gap; ramp with handrails down to the west walk
for i in range(4):
    a, b = TER[i], TER[(i + 1) % 4]; o = outn(TER, i)
    a2, b2 = P.add(a, o, -0.25), P.add(b, o, -0.25)
    if i == 3: b2 = P.lerp(a2, b2, 0.55)
    picket(a2, b2, TY, TY, h=1.0)
RA0, RA1 = T(-6.2, 1.2), T(-6.2, 2.6)
ru = (-uT[0], -uT[1]); rlen = TY / 0.08
RP = [RA0, RA1, P.add(RA1, ru, rlen), P.add(RA0, ru, rlen)]
surf('ce_conc', RP, lambda x, z: max(0.0, TY - ((x - RA0[0]) * ru[0] + (z - RA0[1]) * ru[1]) * 0.08) + 0.01, 0.0, maxe=1.0)
for (p0, p1) in ((RA0, P.add(RA0, ru, rlen)), (RA1, P.add(RA1, ru, rlen))):
    rail5(p0, p1, TY, 0.0, h=0.95, n=2)
lamp(*T(-6.8, -3.2), HS(*T(-6.8, -3.2)))   # QA: was floating 0.17 m above the drive

# ================================================================== 9. Sculpture Park: egg sculpture, chain-and-post fence, red chairs
# QA pass (photo cur5 refit, camera (185.5, 92.2) at the lawn nose): the dark egg stands WSW of the nose on the big lawn
# north of the diagonal brick path, ~16 m away (bearing -58 deg from the lane axis), not in the middle of the lawn strip
# curryrear pass (owner photo curryrear1 from the footbridge + aerial): it is a black granite SPHERE (~2 m) on a low dark
# round pedestal, on the big lawn in front of Curry's south face near the SE corner -> built in section 12 (RR['sphere'])
import json as _json
RR = _json.load(open(os.path.join(HERE, 'rear.json')))
EGG = tuple(RR['sphere']['c'])
for k in range(13):
    z0 = 63.5 + k * 2.0; z1 = z0 + 2.0
    a = (P.sp_x(z0) - 0.7, z0); b = (P.sp_x(z1) - 0.7, z1)
    beam(pl('black'), (a[0], 0.0, a[1]), (a[0], 0.62, a[1]), 0.08)
    mid = P.lerp(a, b, 0.5)
    beam(pl('black'), (a[0], 0.52, a[1]), (mid[0], 0.38, mid[1]), 0.03); beam(pl('black'), (mid[0], 0.38, mid[1]), (b[0], 0.52, b[1]), 0.03)
b = (P.sp_x(89.5) - 0.7, 89.5); beam(pl('black'), (b[0], 0.0, b[1]), (b[0], 0.62, b[1]), 0.08)
def chair(x, z, yaw):
    box(pl('chair'), (x, 0.0, z), (0.7, 0.42, 0.75), yaw)
    box(pl('chair'), (x + math.sin(yaw) * 0.42, 0.35, z + math.cos(yaw) * 0.42), (0.7, 0.75, 0.1), yaw)
# curryrear r2: the two chairs that stood in the strip south end (173.4, 84.6) / (174.6, 83.9) were in what is really the
# koi pond -> removed; the pond's Adirondack chairs (+ fire pit) on its east bank are built in section 13
CHAIRS = [(167.4, 61.6, 0.6), (168.6, 61.0, 0.2)]
for (x_, z_, a_) in CHAIRS: chair(x_, z_, a_)


# ================================================================== 10. planting beds: Robinson's quad corner (cur4), plaza by Ell (cur6)
# QA pass (photo cur4, camera refit to (171.75, 53.5)): a big granite-curbed mulch bed wrapping Robinson's NW corner, right
# beside the drive: dense rhododendron masses, a green layered Japanese maple, a lamp post IN the bed at the nose and a
# small accessible-parking sign on the drive-side curb; brick band between the curb and the asphalt.
RC = (177.6, 61.8); RU = (0.8818, -0.4715); RN = (-0.4715, -0.8818)
def rb(s_, t_): return (RC[0] + RU[0] * s_ + RN[0] * t_, RC[1] + RU[1] * s_ + RN[1] * t_)
RB_ST = [(11.5, 0.15), (11.5, 3.3), (10.2, 4.2), (2.0, 4.5), (0.4, 4.35), (-0.9, 3.8), (-1.8, 2.8), (-2.25, 1.5), (-2.3, -1.3),
         (-0.15, -1.3), (-0.15, 0.15)]
RBED = [rb(*q) for q in RB_ST]
RBY = max(HS(*p) for p in RBED)
BAND = [rb(*q) for q in [(11.5, 3.3), (11.5, 4.6), (10.4, 5.4), (2.0, 5.7), (0.0, 5.5), (-1.7, 4.7), (-2.9, 3.4), (-3.4, 1.7),
                          (-3.5, -1.3), (-2.3, -1.3), (-2.25, 1.5), (-1.8, 2.8), (-0.9, 3.8), (0.4, 4.35), (2.0, 4.5), (10.2, 4.2)]]
surf('ce_brick', BAND, lambda x, z: HS(x, z), 0.03, sc=2.4, maxe=1.5)
surf(pl('mulch'), RBED, lambda x, z: RBY + 0.12, 0.0, maxe=2.0)
for i in range(1, 9):   # granite curb on the drive / lane sides (not against the building)
    a, b = RBED[i], RBED[i + 1]; o = outn(RBED, i); ai, bi = P.add(a, o, -0.16), P.add(b, o, -0.16)
    prism(pl('granite'), [a, b, bi, ai], RBY - 0.1, RBY + 0.16)
prism(pl('conc'), [rb(-0.15, 0.15), rb(11.5, 0.15), rb(11.5, -0.02), rb(-0.15, -0.02)], RBY - 0.1, RBY + 0.55)   # building plinth
prism(pl('conc'), [rb(-0.15, -1.3), rb(-0.15, 0.15), rb(0.02, 0.15), rb(0.02, -1.3)], RBY - 0.1, RBY + 0.55)
for (s_, t_, r_, h_, tl) in ((1.5, 2.4, 1.3, 1.9, 'rhodo'), (3.4, 3.1, 1.15, 1.6, 'rhodo2'), (3.0, 1.1, 1.1, 2.1, 'rhodo'),
                             (5.0, 3.4, 1.0, 1.4, 'rhodo2'), (7.0, 2.6, 1.25, 1.8, 'rhodo'), (8.9, 3.2, 1.0, 1.45, 'yew'),
                             (10.4, 1.4, 1.0, 1.7, 'rhodo2'), (-1.0, 2.0, 0.9, 1.3, 'rhodo'), (-1.3, -0.4, 0.75, 1.1, 'yew'),
                             (6.5, 0.8, 1.0, 1.9, 'rhodo2'), (8.6, 1.2, 0.9, 1.6, 'rhodo')):
    q = rb(s_, t_); shrub(tl, q[0], RBY + 0.1, q[1], r_, h_, tile2='rhodo2' if tl == 'rhodo' else 'rhodo')
for k in range(8):
    q = rb(2.3 + k * 1.1, 4.0 - 0.15 * (k % 2)); blob('hosta' if k % 3 else 'privet2', q[0], RBY + 0.1, q[1], 0.42, 0.36, 0.42, nu=8, nv=3)
def jmaple(x, y, z, sc=1.0):
    """green Japanese maple: low multi-stem trunk, flat layered leafy tiers"""
    for (dx, dz, tx, tz) in ((0, 0, 0.5, 0.2), (0.1, 0.1, -0.5, 0.4), (-0.1, 0, 0.1, -0.6)):
        beam(pl('wood_d'), (x + dx, y, z + dz), (x + tx * sc, y + 1.6 * sc, z + tz * sc), 0.11 * sc)
    for (dx, dz, dy, r, h) in ((0, 0, 1.4, 2.1, 1.2), (1.0, 0.6, 2.0, 1.5, 1.1), (-1.0, -0.4, 2.1, 1.5, 1.1), (0.3, -0.8, 2.5, 1.4, 1.0),
                               (-0.2, 0.4, 2.9, 1.2, 1.0)):
        blob('maple', x + dx * sc, y + dy * sc, z + dz * sc, r * sc, r * 0.85 * sc, h * sc, rough=0.35, nu=10, nv=4, ph1=2.6)
mq = rb(5.5, 1.8); jmaple(mq[0], RBY + 0.1, mq[1], 1.05)
mq2 = rb(10.0, 2.6); jmaple(mq2[0], RBY + 0.1, mq2[1], 0.8)
# lamp post in the bed at the nose (photo cur4)
LQ = rb(1.0, 3.5); lamp(LQ[0], LQ[1], RBY + 0.1)
# accessible-parking sign (blue) with a small yellow plate above, at the drive-side curb
sq = rb(5.0, 4.1); sy0 = RBY + 0.1
beam(pl('black'), (sq[0], sy0, sq[1]), (sq[0], sy0 + 2.3, sq[1]), 0.05)
box(pl('signblue'), (sq[0] + RN[0] * 0.04, sy0 + 1.55, sq[1] + RN[1] * 0.04), (0.3, 0.38, 0.02), math.atan2(-RU[1], RU[0]))
box(pl('yellow'), (sq[0] + RN[0] * 0.04, sy0 + 1.98, sq[1] + RN[1] * 0.04), (0.3, 0.28, 0.02), math.atan2(-RU[1], RU[0]))
# plaza beds north of the ramp top (cur6): curbed bed with shrubs, hostas and grasses round a tree; shrub strip on Ell's east face
PB = rrect((120.4, -9.9), P.U1, 5.0, 2.8, 0.6)
surf(pl('mulch'), PB, lambda x, z: 0.14, 0.0, maxe=1.5); curb_ring(PB, 0.0, h=0.18)
for k in range(12):
    a = k * 2.4; rr = 0.6 + (k % 3) * 0.5
    q = P.add(P.add((120.4, -9.9), P.U1, math.cos(a) * rr * 1.5), P.N1, math.sin(a) * rr * 0.65)
    shrub(['privet', 'hosta', 'grass', 'rhodo', 'yew', 'privet2'][k % 6], q[0], 0.14, q[1], 0.42 + 0.17 * (k % 3), 0.45 + 0.35 * (k % 3), n=k % 3)
def ellx(z): return P.ell_x(z)
EB = [(ellx(-7.6) + 0.25, -7.6), (ellx(-7.6) + 2.0, -7.6), (ellx(-16.5) + 2.0, -16.5), (ellx(-16.5) + 0.25, -16.5)]
surf(pl('mulch'), EB, lambda x, z: 0.14, 0.0, maxe=1.5); curb_ring(EB, 0.0, h=0.18)
for k in range(9):
    z = -8.3 - k * 0.95; q = (ellx(z) + 1.05 + 0.3 * (k % 2), z)
    shrub(['rhodo', 'privet', 'hosta', 'grass', 'privet2', 'yew'][k % 6], q[0], 0.14, q[1], 0.55 + 0.18 * (k % 2), 0.6 + 0.5 * ((k + 1) % 3), n=(k + 1) % 3)

# ================================================================== 11. guard booth beside the lane (cur5): blue cab, white trim, windows
GB0 = (188.3, 85.0); gy = math.atan2(-RU[1], RU[0])
box(pl('booth_w'), (GB0[0], 0.0, GB0[1]), (2.1, 0.35, 2.1), gy)
box(pl('booth'), (GB0[0], 0.35, GB0[1]), (1.9, 2.25, 1.9), gy)
for (su, sv) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
    d = (RU[0] * su + RN[0] * sv, RU[1] * su + RN[1] * sv); c = P.add(GB0, d, 0.955)
    yaw = math.atan2(-RU[1], RU[0]) + (math.pi / 2 if su else 0)
    box('glass_ce', (c[0], 1.25, c[1]), (1.4, 0.95, 0.02), yaw)
    box(pl('booth_w'), (c[0], 1.15, c[1]), (1.55, 0.1, 0.04), yaw); box(pl('booth_w'), (c[0], 2.2, c[1]), (1.55, 0.1, 0.04), yaw)
box(pl('booth_w'), (GB0[0], 2.6, GB0[1]), (2.4, 0.22, 2.4), gy)


# ================================================================== 12. Curry rear quad from the footbridge (owner photo curryrear1)
# Layout from rear.py (photo back-projection snapped to OSM + aerial): brick plaza + curving brick walks with granite curbs,
# the raised big lawn (sphere sculpture, two small white signs), the round lawn island with a tree, the long fenced planted
# bed with a black iron fence, the asphalt drive end + the asphalt apron / brick crosswalk on the rail-side service road,
# and many short black bollard path lights. All at grade (this corner of the ring is at y 0, see grade.json / site-ell-ring).
YP, YL, YB = RR['yPave'], RR['yLawn'], RR['yBed']
def tri_list(mat, ts, y, sc=2.4):
    m = mb(mat)
    for t in ts:
        pts = [(p[0], y, p[1]) for p in t]
        if (pts[1][0] - pts[0][0]) * (pts[2][2] - pts[0][2]) - (pts[1][2] - pts[0][2]) * (pts[2][0] - pts[0][0]) < 0: pts = [pts[0], pts[2], pts[1]]
        m.add(pts, [(p[0] / sc, -p[2] / sc) for p in pts], (0, 1, 0))
tri_list('ce_brick', RR['brick'], YP)
tri_list('ce_asph', RR['asph'], YP - 0.004, sc=4.0)
tri_list('ce_lawn', RR['lawn'], YL, sc=4.0)
tri_list('ce_lawn', RR['bed'], YB, sc=4.0)
tri_list('ce_lawn', RR['isl'], YB, sc=4.0)
# skirts: close the 2-7 cm step where the new paving meets the older ground layers
for group in RR['zoneOutline']:
    for poly in group:
        n_ = len(poly)
        for i in range(n_):
            a, b = poly[i], poly[(i + 1) % n_]; o = outn(poly, i)
            wall(pl('granite_d'), a, b, -0.02, YP, o)
# granite curbs: lawn front / east edge (open polyline), island + bed rings (closed)
def curb_line(pts, ytop, ybot=0.0, w=0.16, inner=1):
    for a, b in zip(pts[:-1], pts[1:]):
        dx, dz = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dz) or 1
        nx, nz = -dz / l * w * inner, dx / l * w * inner
        prism(pl('granite'), [a, b, (b[0] + nx, b[1] + nz), (a[0] + nx, a[1] + nz)], ybot, ytop, top=True)
LC = [tuple(p) for p in RR['lawnCurb']]
# the lawn lies to the left or right of the curb polyline: put the curb strip on the lawn side
_lp = RR['lawnPoly']
def _pin(p, poly):
    c = False
    for i in range(len(poly)):
        a, b = poly[i], poly[i - 1]
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]: c = not c
    return c
_m = P.lerp(LC[len(LC) // 2], LC[len(LC) // 2 + 1], 0.5); _d = P.unit(LC[len(LC) // 2], LC[len(LC) // 2 + 1])
_side = 1 if _pin((_m[0] - _d[1] * 0.4, _m[1] + _d[0] * 0.4), _lp) else -1
curb_line(LC, YL + 0.05, 0.0, inner=_side)
for key in ('islPoly', 'bedPoly'):
    poly = [tuple(p) for p in RR[key]]
    curb_ring(poly, YB, h=0.04, w=0.16)
    for i in range(len(poly)):
        a, b = poly[i], poly[(i + 1) % len(poly)]; o = outn(poly, i)
        wall(pl('granite'), a, b, 0.0, YB + 0.04, o)
# lawn sides where there is no curb strip (ell-ring strip edge, north seam): granite edge face, as the photo's curbs
lp = [tuple(p) for p in _lp]
for i in range(len(lp)):
    a, b = lp[i], lp[(i + 1) % len(lp)]
    wall(pl('granite'), a, b, 0.0, YL, outn(lp, i))
# flush granite strips framing the crosswalk
for a, b in RR['flushCurbs']:
    dx, dz = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dz); nx, nz = -dz / l * 0.09, dx / l * 0.09
    flat(pl('granite'), [(a[0] - nx, a[1] - nz), (b[0] - nx, b[1] - nz), (b[0] + nx, b[1] + nz), (a[0] + nx, a[1] + nz)], YP + 0.006)
# the sphere: black granite ball ~2 m on a low dark pedestal (photo)
S_ = RR['sphere']; sc_ = S_['c']
cyl(pl('black'), sc_[0], sc_[1], S_['ped_r'], YL - 0.02, YL + S_['ped_h'], n=28)
cyl(pl('egg'), sc_[0], sc_[1], S_['ped_r'] * 0.8, YL + S_['ped_h'], YL + S_['ped_h'] + 0.04, n=24)
sphere(pl('egg'), (sc_[0], YL + S_['ped_h'] + S_['r'] * 0.97, sc_[1]), S_['r'], nu=28, nv=16)
# short black bollard path lights: post + lit lens band + cap
def path_light(x, z, y, h=0.8, r=0.1):
    cyl(pl('black'), x, z, r, y, y + h - 0.2, n=10)
    cyl(pl('lamp'), x, z, r * 0.92, y + h - 0.2, y + h - 0.06, n=10)
    cyl(pl('black'), x, z, r * 1.05, y + h - 0.06, y + h, n=10)
for (x, z, y) in RR['bollards']: path_light(x, z, y)
# black iron picket fence around the bed (1.0 m, posts every ~2 m)
FP = [tuple(p) for p in RR['fence']]
segs = []; acc = 0.0; last = FP[0]
for p in FP[1:]:
    acc += math.dist(last, p); last = p
    if acc >= 1.9: segs.append(p); acc = 0.0
pts_ = [FP[0]] + segs + ([FP[-1]] if segs and segs[-1] != FP[-1] else [])
for a, b in zip(pts_[:-1], pts_[1:]): picket(a, b, YB, YB, h=1.0, gap=0.14)
# two small white signs on the lawn (text not readable in the photo: blank panels on dark posts)
sn = RR['signN']; st_ = (-sn[1], sn[0]); syaw = math.atan2(-st_[1], st_[0])
for (x, z) in RR['signs']:
    for k in (-0.32, 0.32): beam(pl('black'), (x + st_[0] * k, YL, z + st_[1] * k), (x + st_[0] * k, YL + 0.85, z + st_[1] * k), 0.035)
    box(pl('white'), (x + sn[0] * 0.03, YL + 0.3, z + sn[1] * 0.03), (0.9, 0.55, 0.03), syaw)


# ================================================================== 13. the koi pond (curryrear r2, owner: the strip is a pond with fish)
# rear.json['pond'] (rear.py): sunken basin (dark walls + bed), translucent water surface (material ce_water -- NOT
# 'glass*', so the GLB loader gives it no emissive wash), Goshen-stone coping slab ring, a small boulder waterfall at the
# north end, waterlilies / lotus, 13 low-poly koi just under the surface, bank plantings (moss, horsetail, perennials),
# Adirondack chairs + a fire pit + two stone sitting slabs on the east bank. Everything is named pit_* (never stencil-cut).
PD = RR['pond']; WAT = [tuple(p) for p in PD['water']]; YW, YPB, YC = PD['yWater'], PD['yBed'], PD['yCope']
# basin: walls from the coping underside down to the bed, bed, water surface
for i in range(len(WAT)):
    a, b = WAT[i], WAT[(i + 1) % len(WAT)]; o = outn(WAT, i)
    wall(pl('pondwall'), a, b, YPB, YC - 0.12, (-o[0], -o[1]))
flat(pl('pondbed'), WAT, YPB)
surf('ce_water', WAT, lambda x, z: YW, sc=3.0, maxe=2.5)
# a few dark rocks on the bed
RPD = random.Random(515)
for k in range(14):
    q = (RPD.uniform(159, 174), RPD.uniform(61, 85))
    if _pin(q, WAT): lump(pl('boulder2'), q[0], YPB, q[1], RPD.uniform(0.18, 0.4), RPD.uniform(0.12, 0.25))
# coping: Goshen-stone flagstones (dry-laid, ~15 cm thick, overhanging the water by 10 cm)
for sl in PD['slabs']:
    prism(pl(sl['c']), [tuple(p) for p in sl['p']], YW + 0.04, sl['y'])
# waterfall: stacked boulders on the bank + two falling sheets (water material) + foam where they land
wf = PD['falls']; fd = PD['fallDir']; ux, uz = PD['n']
for (dd, du, r, h, yb) in ((0.9, 0.0, 0.75, 0.55, 0.0), (1.5, -0.6, 0.6, 0.45, 0.0), (1.4, 0.7, 0.55, 0.5, 0.0), (1.2, 0.1, 0.5, 0.45, 0.45),
                           (0.3, -0.9, 0.45, 0.35, -0.05), (0.35, 0.95, 0.45, 0.3, -0.05), (1.8, 0.0, 0.5, 0.6, 0.0)):
    x_, z_ = wf[0] - fd[0] * dd + ux * du, wf[1] - fd[1] * dd + uz * du
    lump(pl('goshen2' if dd > 1 else 'goshen'), x_, yb, z_, r, h)
for (dd, w_, ytop) in ((0.55, 0.55, 0.42), (0.05, 0.75, 0.12)):
    x_, z_ = wf[0] - fd[0] * dd, wf[1] - fd[1] * dd
    a, b = (x_ - ux * w_ / 2, z_ - uz * w_ / 2), (x_ + ux * w_ / 2, z_ + uz * w_ / 2)
    wall('ce_water', a, b, YW, ytop, fd)
    wall(pl('foam'), (a[0] + fd[0] * 0.02, a[1] + fd[1] * 0.02), (b[0] + fd[0] * 0.02, b[1] + fd[1] * 0.02), YW + 0.005, YW + 0.06, fd)
for k in range(6):
    x_, z_ = wf[0] + fd[0] * (0.15 + 0.12 * k) + ux * RPD.uniform(-0.35, 0.35), wf[1] + fd[1] * (0.15 + 0.12 * k) + uz * RPD.uniform(-0.35, 0.35)
    cyl(pl('foam'), x_, z_, RPD.uniform(0.12, 0.22), YW, YW + 0.012, n=8)
# waterlilies (notched round pads, a few pink-white flowers) and two lotus leaves standing above the water
for (x_, z_, r_, a_, fl) in PD['lilies']:
    cyl(pl('lily' if r_ < 0.26 else 'lily2'), x_, z_, r_, YW + 0.004, YW + 0.012, n=10, a0=a_, a1=a_ + 5.8, caps=True)
    if fl:
        for k in range(5):
            t = a_ + k * 1.2566
            beam(pl('lilyfl'), (x_, YW + 0.03, z_), (x_ + 0.09 * math.cos(t), YW + 0.1, z_ + 0.09 * math.sin(t)), 0.05)
for (x_, z_, r_, a_, fl) in PD['lilies'][:: 7]:
    beam(pl('horsetail'), (x_ + 0.3, YW, z_), (x_ + 0.3, YW + 0.55, z_), 0.02)
    cyl(pl('lily2'), x_ + 0.3, z_, 0.3, YW + 0.53, YW + 0.6, n=10, r1=0.36)
# koi: low-poly spindle body (6 rings x 6 sides, colour per ring section) + forked tail + two pectoral fins
def koi(x, z, yaw, L, y, cols, bend):
    fx, fz = math.sin(yaw), math.cos(yaw); sx, sz = fz, -fx
    rings = [(-0.5, 0.0), (-0.38, 0.06), (-0.12, 0.11), (0.12, 0.12), (0.34, 0.09), (0.5, 0.0)]   # (s along L, radius / L)
    def P(sv, ang, rr):
        b = bend * (sv + 0.5) ** 2 * L * 0.25          # body curve (swimming pose)
        return (x + fx * sv * L + sx * (math.cos(ang) * rr * L * 0.85 + b), y + math.sin(ang) * rr * L * 0.75, z + fz * sv * L + sz * (math.cos(ang) * rr * L * 0.85 + b))
    n_ = 6
    for i in range(len(rings) - 1):
        col_ = cols[min(len(cols) - 1, i * len(cols) // (len(rings) - 1))]
        (s0, r0), (s1, r1) = rings[i], rings[i + 1]
        for j in range(n_):
            a0_, a1_ = 2 * math.pi * j / n_, 2 * math.pi * (j + 1) / n_
            ctr = P((s0 + s1) / 2, (a0_ + a1_) / 2, 0.2)
            mid = P((s0 + s1) / 2, (a0_ + a1_) / 2, 0.0)
            pts = [P(s0, a0_, r0), P(s0, a1_, r0), P(s1, a1_, r1), P(s1, a0_, r1)]
            if r0 == 0: pts = [pts[0], pts[2], pts[3]]
            elif r1 == 0: pts = pts[:3]
            mb(col_).add(pts, [(0, 0)] * len(pts), sub(ctr, mid))
    tail = cols[0]; tb = P(-0.5, 0, 0.0)
    for side in (1, -1):
        t1 = (tb[0] - fx * L * 0.22 + sx * side * L * 0.13, y + side * 0.002, tb[2] - fz * L * 0.22 + sz * side * L * 0.13)
        t2 = (tb[0] - fx * L * 0.12, y, tb[2] - fz * L * 0.12)
        mb(tail).add([tb, t1, t2], [(0, 0)] * 3, (0, 1, 0)); mb(tail).add([tb, t2, t1], [(0, 0)] * 3, (0, -1, 0))
    for side in (1, -1):
        pa = P(0.18, 0, 0.0); pb = (pa[0] + sx * side * L * 0.16 - fx * L * 0.08, y - 0.01, pa[2] + sz * side * L * 0.16 - fz * L * 0.08)
        pc = (pa[0] - fx * L * 0.1, y - 0.005, pa[2] - fz * L * 0.1)
        mb(cols[0]).add([pa, pb, pc], [(0, 0)] * 3, (0, 1, 0)); mb(cols[0]).add([pa, pc, pb], [(0, 0)] * 3, (0, -1, 0))
for (x_, z_, yaw_, L_, y_, ci, bend_) in PD['fish']:
    koi(x_, z_, yaw_, L_, y_, [pl(c) for c in PD['fishCols'][ci]], bend_)
# bank plantings: moss cushions, low perennials (leaf blobs), horsetail clumps (thin upright stems)
RB = random.Random(616)
for (x_, z_, kind) in PD['bank']:
    if kind == 'moss': lump(pl('moss'), x_, 0.0, z_, RB.uniform(0.35, 0.55), 0.12)
    elif kind == 'herb': shrub(RB.choice(['hosta', 'grass', 'flowers', 'hosta']), x_, 0.0, z_, RB.uniform(0.35, 0.55), RB.uniform(0.35, 0.6), n=1)
    else:
        for k in range(16):
            a = RB.uniform(0, 6.283); rr = RB.uniform(0, 0.35); h_ = RB.uniform(0.45, 0.85)
            bx, bz = x_ + math.cos(a) * rr, z_ + math.sin(a) * rr
            beam(pl('horsetail'), (bx, 0.0, bz), (bx + RB.uniform(-0.05, 0.05), h_, bz + RB.uniform(-0.05, 0.05)), 0.018)
# Adirondack chairs (red, slatted sloped back, wide flat arms) facing the water + fire pit + Goshen sitting slabs
def adirondack(x, z, yaw):
    fx, fz = -math.sin(yaw), -math.cos(yaw)         # facing (back is toward +(sin, cos) as in chair())
    sxx, szz = fz, -fx
    L = lambda f, s_, y: (x + fx * f + sxx * s_, y, z + fz * f + szz * s_)
    for s_ in (-0.3, 0.3):                            # side rails / legs
        beam(pl('adirondack'), L(0.35, s_, 0.0), L(0.35, s_, 0.55), 0.05)
        beam(pl('adirondack'), L(-0.3, s_, 0.0), L(-0.3, s_, 0.3), 0.05)
        beam(pl('adirondack'), L(0.4, s_ * 1.15, 0.58), L(-0.25, s_ * 1.15, 0.58), 0.13)     # arm
    for k in range(5):                                # seat slats (sloping back)
        f = 0.32 - k * 0.12
        beam(pl('adirondack'), L(f, -0.3, 0.36 - k * 0.02), L(f, 0.3, 0.36 - k * 0.02), 0.07)
    for k in range(6):                                # back slats, reclined
        s_ = -0.27 + k * 0.108
        beam(pl('adirondack'), L(-0.22, s_, 0.3), L(-0.58, s_ * 1.1, 1.0), 0.075)
    beam(pl('adirondack'), L(-0.42, -0.34, 0.66), L(-0.42, 0.34, 0.66), 0.05)
for (x_, z_, yaw_) in PD['chairs']: adirondack(x_, z_, yaw_)
for (x_, z_) in PD['firepits']:
    cyl(pl('firepit'), x_, z_, 0.52, 0.0, 0.38, n=16, r1=0.58)
    cyl(pl('black'), x_, z_, 0.42, 0.3, 0.385, n=16)
    for k in range(5):
        a = k * 1.2566; lump(pl('wood_d'), x_ + 0.15 * math.cos(a), 0.36, z_ + 0.15 * math.sin(a), 0.13, 0.08)
for (x_, z_, yaw_, w_) in PD['seats']:
    box(pl('goshen2'), (x_, 0.0, z_), (w_, 0.42, 0.62), yaw_)
    box(pl('goshen'), (x_, 0.42, z_), (w_ + 0.12, 0.06, 0.7), yaw_)

# ================================================================== colliders / trees / labels -> props.json (JS reads it)
import json
COL = []
def cline(pts, y0, y1): COL.append({'line': [[round(a, 3), round(b, 3)] for (a, b) in pts], 'y': [round(y0, 2), round(y1, 2)]})
def cpoly(pts, y0, y1): COL.append({'poly': [[round(a, 3), round(b, 3)] for (a, b) in pts], 'y': [round(y0, 2), round(y1, 2)]})
def ccirc(x, z, r, y0, y1): COL.append({'circle': [round(x, 3), round(z, 3), r], 'y': [round(y0, 2), round(y1, 2)]})
# pit edge: block climbing out where the drop is > ~0.6 m (walking off the top edge still drops you in)
for i in range(1, 24):
    a, b = FLOOR[i], FLOOR[i + 1]
    if min(F(*a), F(*b)) < -0.55: cline([a, b], -3.0, -0.3)
for i in (15, 16, 17):
    a, b = FLOOR[i], FLOOR[i + 1]
    if -F(*a) > 0.45 or -F(*b) > 0.45: cline([a, b], -3.0, 1.1)
# light well: plaza edges (picket), Mugar wall, landing / bed edge
cline([WELL[3], WELL[4]], -3.0, 0.0); cline([P.add(WELL[4], P.unit(WELL[4], WELL[5]), 1.3), WELL[5]], -3.0, 1.1); cline([WELL[5], WELL[0]], -3.0, 1.1)
cline([P.add(wo, wn, 1.02), P.add(endW, wn, 1.02)], -3.0, 1.0)
cpoly([P.add(P.add(GB0, RU, s1), RN, s2) for (s1, s2) in ((-1.05, -1.05), (1.05, -1.05), (1.05, 1.05), (-1.05, 1.05))], -0.5, 2.8)
cpoly(RBED, -0.5, 0.9); cpoly(EB, -0.5, 0.9); cpoly(PB, -0.5, 0.9)
cline([WELL[0], R1[1]], -3.0, 1.0); cline([LAND[0], LAND[1]], -3.0, 0.9); cline([LAND[1], WELL[3]], -3.0, 1.0)
# ramp rails / sides
cline([R1[0], R1[1]], -3.0, 1.0); cline([R1[3], R1[2]], -3.0, 1.0)
cline([P.lerp(LAND[2], LAND[3], 0.72), LAND[3]], -3.0, 0.9)   # QA: R2 enters the landing here (was blocked walking up); cline([R2W[1], R2W[2]], -3.0, 0.0); cline([SETT[1], SETT[2]], -3.0, 0.0)
cline([r2w[0], P.lerp(r2w[0], r2w[1], 0.8)], -3.0, 1.5)
# Blackman dock + stair
cline([DOCK[1], DOCK[2], DOCK[3]], -3.0, -0.3)
cline([P.blk(P.ST_S0, 0.1), P.blk(P.ST_S0, P.ST_T - 0.1), P.blk(P.ST_S1 + 7 * 0.3, P.ST_T - 0.1)], -3.0, 1.0)   # QA stoop rails
cline([P.blk(P.DOCK_S0 - n * ds['run'], P.DOCK_W - 0.1), P.blk(P.DOCK_S0 + 5.0, P.DOCK_W - 0.1)], -3.0, 1.0)
for s in (8.0, 10.2):
    c = P.blk(s, 1.6); u = P.BU; v = P.BN
    cpoly([P.add(P.add(c, u, -0.95), v, -0.55), P.add(P.add(c, u, 0.95), v, -0.55), P.add(P.add(c, u, 0.95), v, 0.55), P.add(P.add(c, u, -0.95), v, 0.55)], -3.0, -0.05)
ccirc(cw[0], cw[1], 0.6, -3.0, -1.3)
# court: pad bollard, gravel-bed curb, Curry NE bollards, shrub planter, flower island, lamps
ccirc(BOLL[0], BOLL[1], 0.15, -1.3, -0.3)
cline([GB[3], GB[4], GB[5], GB[6]], -1.5, -1.0)
for a_ in (5.6, 6.6): q = cq(a_, 0.5); ccirc(q[0], q[1], 0.45, -1.5, -0.5)
for s in range(5):
    q = P.add(P.lerp(P.CUR_N1, P.CUR_NE, 0.15 + s * 0.17), nN, 3.6); ccirc(q[0], q[1], 0.12, -1.5, -0.35)
cpoly(SB, -1.5, -0.8)
cpoly(FI, -1.5, -0.95)
ccirc(150.0, 30.8, 0.15, -1.5, 2.6)
# canopy entrance: podium north edge (1.3 m face), podium / stair rail, canopy piers
cline([POD[0], POD[3]], -3.0, -0.3)
cline([P.anx(P.POD_S0, P.POD_T - 0.1), P.anx(endS, P.POD_T - 0.1)], -3.0, 1.0)
for s in (0.2, 5.6, 10.8):
    q = P.anx(s, 2.9); cpoly([P.add(P.add(q, uE, -0.3), nE, -0.3), P.add(P.add(q, uE, 0.3), nE, -0.3), P.add(P.add(q, uE, 0.3), nE, 0.3), P.add(P.add(q, uE, -0.3), nE, 0.3)], -3.0, 4.3)
# tent: terrace picket (ramp gap on the west side), glass walls with a door gap facing the ramp
for i in range(4):
    a, b = TER[i], TER[(i + 1) % 4]; o = outn(TER, i)
    a2, b2 = P.add(a, o, -0.25), P.add(b, o, -0.25)
    if i == 3: b2 = P.lerp(a2, b2, 0.55)
    cline([a2, b2], -0.5, TY + 1.0)
for i in range(4):
    a, b = TW[i], TW[(i + 1) % 4]
    if i == 3: cline([a, P.lerp(a, b, 0.35)], 0.0, TY + EH); cline([P.lerp(a, b, 0.65), b], 0.0, TY + EH)
    else: cline([a, b], 0.0, TY + EH)
for (p0, p1) in ((RA0, P.add(RA0, ru, rlen)), (RA1, P.add(RA1, ru, rlen))): cline([p0, p1], -0.5, 1.2)
q = T(-6.8, -3.2); ccirc(q[0], q[1], 0.15, -0.5, 3.0)
# Sculpture Park: egg, chain fence, chairs
ccirc(EGG[0], EGG[1], RR['sphere']['ped_r'], 0.0, 2.6)
# curryrear: bed fence, bollard lights, signs
cline([tuple(p) for p in RR['fence']], 0.0, 1.15)
for (x_, z_, y_) in RR['bollards']: ccirc(x_, z_, 0.13, 0.0, y_ + 0.8)
for (x_, z_) in RR['signs']: ccirc(x_, z_, 0.45, 0.0, 0.95)
cline([(P.sp_x(63.5) - 0.7, 63.5), (P.sp_x(89.5) - 0.7, 89.5)], 0.0, 0.62)
for (x, z, _a) in CHAIRS: ccirc(x, z, 0.4, 0.0, 0.8)
ccirc(LQ[0], LQ[1], 0.15, -0.5, 3.0); ccirc(sq[0], sq[1], 0.08, -0.5, 2.3)
# curryrear r2: koi pond -- a closed wall just inside the coping (you can stand on the stones, not step into the water),
# waterfall boulders, chairs, fire pit, sitting slabs
cline([tuple(p) for p in PD['coll']], -1.5, 1.1)
ccirc(wf[0] - fd[0] * 1.2, wf[1] - fd[1] * 1.2, 1.3, -0.5, 1.0)
for (x_, z_, _y) in PD['chairs']: ccirc(x_, z_, 0.42, 0.0, 0.9)
for (x_, z_) in PD['firepits']: ccirc(x_, z_, 0.6, 0.0, 0.45)
for (x_, z_, _y, w_) in PD['seats']: ccirc(x_, z_, 0.4, 0.0, 0.25)
# walkables outside the pit: tent terrace + its ramp
WALK = {'terrace': [[round(a, 3), round(b, 3)] for (a, b) in TER], 'terraceY': TY,
        'ramp': [[round(a, 3), round(b, 3)] for (a, b) in RP], 'rampO': [round(RA0[0], 3), round(RA0[1], 3)], 'rampDir': [round(ru[0], 4), round(ru[1], 4)], 'rampSlope': 0.08}
# trees (planted by greenery via ctx.siteTrees, at the pit floor height)
TREES = []
def tree(x, z, a, h, d, y=None):
    TREES.append({'x': round(x, 2), 'z': round(z, 2), 'y': round(F(x, z) if y is None else y, 2), 'a': a, 'h': h, 'd': d})
tree(120.4, -9.9, 'zelkova', 9.0, 7.0, 0.14)
q = cq(9.8, 0.5); tree(q[0], q[1], 'linden', 12.0, 9.0, -P.D + 0.06)   # cur3: big tree at the white wall behind the pad
tree(169.8, 43.0, 'honeylocust', 15.0, 14.0)
for t_ in RR['trees']: tree(t_['x'], t_['z'], t_['a'], t_['h'], t_['d'], t_['y'])
WALK['rear'] = RR['walk']
WALK['pond'] = {'water': PD['water'], 'mask': PD['mask'], 'yBed': YPB, 'cope': PD['cope'], 'yCope': YC}
props = {'colliders': COL, 'walk': WALK, 'trees': TREES, 'keepOut': [[[round(a, 3), round(b, 3)] for (a, b) in RBED], RR['zone'], PD['cope']],
         'labels': {'court': [154.5, 31.0], 'entrance': [round(P.anx(6.0, 4.5)[0], 2), round(P.anx(6.0, 4.5)[1], 2)], 'ramp': [127.0, -3.5], 'tent': [round(TC[0], 2), round(TC[1], 2)]}}
OUTP = os.path.join(P.REPO, 'src', 'world', 'b', 'core', '_site-curry-east', 'props.json')
json.dump(props, open(OUTP, 'w'), separators=(',', ':'))
print('props', OUTP, len(COL), 'colliders', len(TREES), 'trees')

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
        if image == 'palette.png':
            try: t.interpolation = 'Closest'
            except Exception: pass
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if alpha is not None:
        b.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: pass
    return m
MATS = {
    'ce_brick': material('ce_brick', '#ffffff', 0.9, image='brick.png'),
    'ce_asph': material('ce_asph', '#ffffff', 0.95, image='asphalt.png'),
    'ce_conc': material('ce_conc', '#ffffff', 0.9, image='concrete.png'),
    'ce_gravel': material('ce_gravel', '#ffffff', 1.0, image='gravel.png'),
    'ce_sign': material('ce_sign', '#ffffff', 0.5, image='signs.png'),
    'ce_pal': material('ce_pal', '#ffffff', 0.8, image='palette.png'),
    'ce_steel': material('ce_steel', '#1b1c1e', 0.45, 0.6),
    'glass_ce': material('glass_ce', '#2c3a42', 0.08, 0.3),
    'glass_ce_tent': material('glass_ce_tent', '#e9ecea', 0.3, 0.0, alpha=0.55),
    'ce_leaf': material('ce_leaf', '#ffffff', 0.85, image='leaf.jpg'),
    'ce_lawn': material('ce_lawn', '#ffffff', 0.95, image='lawn.png'),
    # pond water: dark green, glossy, see-through to the koi (not 'glass*': no emissive wash from the loader)
    'ce_water': material('ce_water', '#2b4436', 0.06, 0.0, alpha=0.4),
}
# merge every palette colour into one mesh with uvs on its swatch
pal = MB()
for name, m in list(M.items()):
    if not name.startswith('p:'): continue
    uv = P.pal_uv(name[2:])
    for fi, f in enumerate(m.f):
        pal.add([m.v[i] for i in f], [uv] * len(f))
    del M[name]
M['ce_pal'] = pal
col = bpy.data.collections.new('site-curry-east'); bpy.context.scene.collection.children.link(col)
tot = 0
for name, m in M.items():
    if not m.f: continue
    me = bpy.data.meshes.new('pit_curryeast_' + name)
    me.from_pydata([(p[0], -p[2], p[1]) for p in m.v], [], m.f)
    uvl = me.uv_layers.new(name='UVMap')
    for fi, poly in enumerate(me.polygons):
        for li, loop in enumerate(poly.loop_indices):
            uvl.data[loop].uv = m.uv[fi][li]
    me.validate(); me.update()
    if name == LEAFM:   # weld the blob grids and smooth-shade them (no faceted look)
        bm = bmesh.new(); bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
        for fc in bm.faces: fc.smooth = True
        bm.to_mesh(me); bm.free(); me.update()
    me.materials.append(MATS[name])
    ob = bpy.data.objects.new('pit_curryeast_' + name, me); col.objects.link(ob)
    tot += len(me.polygons)
    print('  ', name, len(me.polygons))
os.makedirs(os.path.dirname(OUTBLEND), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUTBLEND)
print('SAVED', OUTBLEND, 'objects', len(col.objects), 'faces', tot)
