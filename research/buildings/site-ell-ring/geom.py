"""Mesh helpers copied from research/buildings/site-curry-east/build_blend.py (game coords; per-material accumulators)."""
import math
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

