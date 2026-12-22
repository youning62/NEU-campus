"""Mesh accumulation helpers (pure python; shapely for triangulation). Geometry is written in game coords
(x east, y up, z south) and converted to Blender (X=x, Y=-z, Z=y) when the accumulator is dumped."""
import math, random, json
import shapely
from shapely.geometry import Polygon, MultiPolygon, box as sbox, LineString, Point
from shapely.ops import unary_union

rnd = random.Random(20261222)


def lin(c):
    c /= 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def hexc(h, k=1.0):
    h = h.lstrip('#'); return (min(1, lin(int(h[0:2], 16)) * k), min(1, lin(int(h[2:4], 16)) * k), min(1, lin(int(h[4:6], 16)) * k), 1.0)
def jit(h, a=0.06, r=None):
    r = r or rnd; return hexc(h, 1 + r.uniform(-a, a))


class Acc:
    def __init__(s, name): s.name = name; s.v = []; s.f = []; s.col = []; s.uv = []; s.smooth = []
    def mesh(s, verts, faces, col, smooth=False, uv=None):
        i0 = len(s.v)
        for k, p in enumerate(verts):
            s.v.append((round(p[0], 4), round(-p[2], 4), round(p[1], 4)))
            s.col.append(col[k] if isinstance(col, list) else col)
            s.uv.append(uv[k] if uv else (p[0] * 0.5 + p[2] * 0.13, p[1] * 0.5 + p[2] * 0.37))
        for f in faces: s.f.append([i0 + i for i in f]); s.smooth.append(smooth)
    def tris(s): return sum(len(f) - 2 for f in s.f)
    def dump(s):
        return {'name': s.name, 'v': s.v, 'f': s.f, 'col': [[round(c, 4) for c in cc[:3]] for cc in s.col], 'uv': [[round(u, 4), round(v, 4)] for u, v in s.uv], 'smooth': s.smooth}

ACC = {}
def A(name):
    if name not in ACC: ACC[name] = Acc(name)
    return ACC[name]

def sub(a, b): return [a[i] - b[i] for i in range(3)]
def cross(a, b): return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
def dot(a, b): return sum(a[i] * b[i] for i in range(3))
def norm(a):
    l = math.sqrt(dot(a, a)) or 1; return [x / l for x in a]

def face(acc, pts, col, hint=None, uv=None):
    pts = list(pts)
    if hint is not None:
        n = [0, 0, 0]
        for i in range(1, len(pts) - 1):
            c = cross(sub(pts[i], pts[0]), sub(pts[i + 1], pts[0])); n = [n[k] + c[k] for k in range(3)]
        if dot(n, hint) < 0: pts = pts[::-1]; uv = uv[::-1] if uv else None
    acc.mesh(pts, [list(range(len(pts)))], col, uv=uv)

def area2(poly):
    return sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))

def polys_of(g):
    if g is None or g.is_empty: return []
    if isinstance(g, Polygon): return [g]
    if hasattr(g, 'geoms'): return [p for gg in g.geoms for p in polys_of(gg)]
    return []

def triangulate(g, cell=None):
    """triangles [(a,b,c)] (x,z tuples) covering polygon(s) g; cell: max triangle size via grid split"""
    out = []
    for p in polys_of(g):
        if p.area < 1e-4: continue
        pieces = [p]
        if cell:
            x0, z0, x1, z1 = p.bounds; pieces = []
            for i in range(int(math.floor(x0 / cell)), int(math.ceil(x1 / cell))):
                for j in range(int(math.floor(z0 / cell)), int(math.ceil(z1 / cell))):
                    q = p.intersection(sbox(i * cell, j * cell, (i + 1) * cell, (j + 1) * cell))
                    pieces += polys_of(q)
        for q in pieces:
            if q.area < 1e-5: continue
            t = shapely.constrained_delaunay_triangles(q.buffer(0))
            for tr in t.geoms:
                c = list(tr.exterior.coords)[:3]
                if Polygon(c).area > 1e-7: out.append(tuple(c))
    return out

def top_surface(acc, g, yf, col, cell=None, colf=None, uvs=1.0):
    """horizontal / height-field surface over polygon g; yf(x,z) -> y; colf(x,z) -> colour (per triangle centroid)"""
    for a, b, c in triangulate(g, cell):
        cx, cz = (a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3
        cc = colf(cx, cz) if colf else col
        pts = [(p[0], yf(p[0], p[1]), p[1]) for p in (a, b, c)]
        face(acc, pts, cc, hint=[0, 1, 0], uv=[(p[0] * uvs, p[1] * uvs) for p in (a, b, c)])

def bottom_surface(acc, g, y, col):
    for a, b, c in triangulate(g):
        face(acc, [(p[0], y, p[1]) for p in (a, b, c)], col, hint=[0, -1, 0])

def ring_walls(acc, ring, y0f, y1f, col, step=1.5, outward=True, colf=None):
    """vertical walls along a closed ring (x,z list), outward faces (exterior ring of a CCW-on-map polygon)"""
    P = list(ring)
    if P[0] == P[-1]: P = P[:-1]
    for i in range(len(P)):
        a, b = P[i], P[(i + 1) % len(P)]
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < 1e-5: continue
        n = max(1, math.ceil(L / step))
        for k in range(n):
            p = (a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)
            q = (a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n)
            y0p, y0q, y1p, y1q = y0f(*p), y0f(*q), y1f(*p), y1f(*q)
            if y1p - y0p < 0.002 and y1q - y0q < 0.002: continue
            dx, dz = q[0] - p[0], q[1] - p[1]
            cc = colf((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) if colf else col
            u0 = (k / n) * L; u1 = ((k + 1) / n) * L
            face(acc, [(p[0], y0p, p[1]), (q[0], y0q, q[1]), (q[0], y1q, q[1]), (p[0], y1p, p[1])], cc,
                 hint=[dz, 0, -dx] if outward else [-dz, 0, dx], uv=[(u0, y0p), (u1, y0q), (u1, y1q), (u0, y1p)])

def solid(acc, g, y0f, y1f, col, cell=None, colTop=None, colf=None, top=True, sides=True, bottom=False):
    """prism over polygon(s) g with height-field top y1f and bottom y0f (shapely orientation fixed per ring)"""
    if isinstance(y0f, (int, float)): v0 = y0f; y0f = lambda x, z: v0
    if isinstance(y1f, (int, float)): v1 = y1f; y1f = lambda x, z: v1
    for p in polys_of(g):
        p = shapely.geometry.polygon.orient(p, 1.0)       # exterior CCW in (x, z) math sense
        if top: top_surface(acc, p, y1f, colTop or col, cell, colf)
        if bottom: bottom_surface(acc, p, y0f(*p.representative_point().coords[0]), col)
        if sides:
            # exterior CCW in x/z (z south) => outward normal of edge (dx,dz) is (dz,-dx)? CCW math (x right, z up) has
            # outward (dz,-dx); our z axis points south (screen-down) but orientation is defined on the raw numbers, so the
            # same formula holds.
            ring_walls(acc, p.exterior.coords, y0f, y1f, col, outward=True)
            for h in p.interiors: ring_walls(acc, h.coords, y0f, y1f, col, outward=True)

def rect(cx, cz, w, d, ang=0.0):
    c, s = math.cos(ang), math.sin(ang)
    return [(cx + c * u - s * v, cz + s * u + c * v) for u, v in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2))]

def box(acc, cx, y0, cz, w, h, d, ang, col, bottom=False):
    solid(acc, Polygon(rect(cx, cz, w, d, ang)), y0, y0 + h, col, bottom=bottom)

def obox(acc, c, u, v, w, h, d, col):
    """oriented box: centre c (x,y,z) base centre, unit u (along w) and v (along d) horizontal axes"""
    pts = []
    for su, sv in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        pts.append((c[0] + u[0] * su * w / 2 + v[0] * sv * d / 2, c[2] + u[1] * su * w / 2 + v[1] * sv * d / 2))
    solid(acc, Polygon(pts), c[1], c[1] + h, col)

def ellipse(cx, cz, rx, rz, ang=0.0, n=40, wob=0.0, seed=0):
    r = random.Random(seed); ph = [r.uniform(0, 6.28) for _ in range(3)]
    c, s = math.cos(ang), math.sin(ang); out = []
    for i in range(n):
        t = 2 * math.pi * i / n
        k = 1 + wob * (0.5 * math.sin(2 * t + ph[0]) + 0.3 * math.sin(3 * t + ph[1]) + 0.2 * math.sin(5 * t + ph[2]))
        u, v = rx * math.cos(t) * k, rz * math.sin(t) * k
        out.append((cx + c * u - s * v, cz + s * u + c * v))
    return out

def frame_of(p0, p1):
    t = norm(sub(p1, p0)); ref = [0, 1, 0] if abs(t[1]) < 0.9 else [1, 0, 0]
    a = norm(cross(t, ref)); b = cross(a, t); return t, a, b

def tube(acc, path, r, col, n=8, caps=False, smooth=True):
    rings = []
    t0, a, b = frame_of(path[0], path[1])
    for i, p in enumerate(path):
        if i == 0: t = t0
        elif i == len(path) - 1: t = norm(sub(path[i], path[i - 1]))
        else: t = norm([norm(sub(path[i + 1], p))[k] + norm(sub(p, path[i - 1]))[k] for k in range(3)])
        a = norm([a[k] - dot(a, t) * t[k] for k in range(3)]); b = cross(a, t)
        rr = r(i) if callable(r) else r
        rings.append([[p[k] + rr * (math.cos(2 * math.pi * j / n) * a[k] + math.sin(2 * math.pi * j / n) * b[k]) for k in range(3)] for j in range(n)])
    verts = [v for ring in rings for v in ring]; faces = []
    for i in range(len(rings) - 1):
        for j in range(n):
            j2 = (j + 1) % n
            faces.append([i * n + j, i * n + j2, (i + 1) * n + j2, (i + 1) * n + j])
    q = faces[0]; nn = cross(sub(verts[q[1]], verts[q[0]]), sub(verts[q[2]], verts[q[0]]))
    if dot(nn, sub(verts[q[0]], path[0])) < 0: faces = [f[::-1] for f in faces]
    acc.mesh(verts, faces, col, smooth=smooth)
    if caps:
        for ring, p, sg in ((rings[0], path[0], -1), (rings[-1], path[-1], 1)):
            d = norm(sub(path[1], path[0])) if sg < 0 else norm(sub(path[-1], path[-2]))
            face(acc, ring, col, hint=[d[0] * sg, d[1] * sg, d[2] * sg])

def cyl(acc, p0, p1, r, col, n=8, caps=True):
    tube(acc, [p0, p1], r, col, n=n, caps=caps, smooth=True)

def quad_strip(acc, A, B, col, double=False, uvf=None):
    """strip between two equal-length 3D polylines A (bottom) and B (top)"""
    for i in range(len(A) - 1):
        pts = [A[i], A[i + 1], B[i + 1], B[i]]
        uv = uvf(i) if uvf else None
        acc.mesh(pts, [[0, 1, 2, 3]], col, uv=uv)
        if double: acc.mesh(pts, [[3, 2, 1, 0]], col, uv=uv)

def blob(acc, cx, y0, cz, rx, ry, rz, col, seg=7, rings=4, seed=0, squash=0.0):
    """low-poly ellipsoid shrub (upper hemisphere + a little skirt)"""
    r = random.Random(seed); V = []; F = []
    for i in range(rings + 1):
        ph = -0.25 + (math.pi / 2 + 0.25) * i / rings
        for j in range(seg):
            th = 2 * math.pi * j / seg + i * 0.4
            k = 1 + r.uniform(-0.12, 0.12) if i < rings else 1
            V.append((cx + rx * math.cos(ph) * math.cos(th) * k, y0 + ry * (math.sin(ph) + 0.25) * k, cz + rz * math.cos(ph) * math.sin(th) * k))
    top = len(V); V.append((cx, y0 + ry * 1.25, cz))
    for i in range(rings):
        for j in range(seg):
            j2 = (j + 1) % seg
            F.append([i * seg + j, (i + 1) * seg + j, (i + 1) * seg + j2, i * seg + j2])
    for j in range(seg): F.append([rings * seg + j, top, rings * seg + (j + 1) % seg])
    q = F[0]; nn = cross(sub(V[q[1]], V[q[0]]), sub(V[q[2]], V[q[0]]))
    if dot(nn, sub(V[q[0]], (cx, y0 + ry * 0.3, cz))) < 0: F = [f[::-1] for f in F]
    acc.mesh(V, F, col, smooth=True)

def tuft(acc, cx, y0, cz, r, h, col, seed=0, blades=5):
    """ornamental grass tuft: a few thin leaning blades (narrow triangles, double sided)"""
    rr = random.Random(seed)
    for k in range(blades):
        a = 2 * math.pi * k / blades + rr.uniform(-0.3, 0.3)
        lean = rr.uniform(0.25, 0.6) * r
        bx, bz = cx + math.cos(a) * r * 0.25, cz + math.sin(a) * r * 0.25
        tx, tz = cx + math.cos(a) * (r * 0.25 + lean), cz + math.sin(a) * (r * 0.25 + lean)
        w = r * 0.45; px, pz = -math.sin(a) * w, math.cos(a) * w
        hh = h * rr.uniform(0.75, 1.15)
        pts = [(bx - px, y0, bz - pz), (bx + px, y0, bz + pz), (tx, y0 + hh, tz)]
        c2 = col if isinstance(col, tuple) else col
        acc.mesh(pts, [[0, 1, 2], [2, 1, 0]], c2)
