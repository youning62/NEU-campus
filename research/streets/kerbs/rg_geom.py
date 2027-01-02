"""Geometry helpers for the west-campus ground generator (shapely 2)."""
import math, re, json
from shapely.geometry import Polygon, MultiPolygon, LineString, Point, box, GeometryCollection, LinearRing
from shapely.ops import unary_union, substring
import shapely

EMPTY = Polygon()


def polys(g):
    """iterate the polygons of any geometry"""
    if g is None or g.is_empty:
        return
    if isinstance(g, Polygon):
        yield g
    elif hasattr(g, 'geoms'):
        for q in g.geoms:
            yield from polys(q)


def P(g, min_area=0.01):
    """clean polygonal geometry: valid, polygons only, drop crumbs"""
    if g is None or g.is_empty:
        return EMPTY
    if not g.is_valid:
        g = shapely.make_valid(g)
    ps = [p for p in polys(g) if p.area >= min_area]
    if not ps:
        return EMPTY
    return unary_union(ps) if len(ps) > 1 else ps[0]


def U(gs):
    gs = [g for g in gs if g is not None and not g.is_empty]
    return P(unary_union(gs)) if gs else EMPTY


def expoly(e):
    try:
        return P(Polygon(e['outer'], [h for h in e['holes'] if len(h) >= 3]).buffer(0))
    except Exception:
        return EMPTY


def desliver(g, w=0.06):
    """remove slivers narrower than ~2w (open then close)"""
    if g.is_empty:
        return g
    return P(g.buffer(-w, join_style='mitre', mitre_limit=3).buffer(w, join_style='mitre', mitre_limit=3).intersection(g.buffer(1e-6)))


def snap_round(g, nd=2):
    """round coordinates to 1 cm, re-validate"""
    if g.is_empty:
        return g
    out = []
    for p in polys(g):
        ext = [(round(x, nd), round(z, nd)) for x, z in p.exterior.coords]
        ints = [[(round(x, nd), round(z, nd)) for x, z in r.coords] for r in p.interiors]
        q = Polygon(ext, [r for r in ints if len(r) >= 4])
        if not q.is_valid:
            q = shapely.make_valid(q)
        out.extend(polys(q))
    return U(out)


def ring_ccw(coords, ccw=True):
    """coords list (closed or not) -> open list oriented CCW (math orientation, x right, z up) if ccw"""
    c = list(coords)
    if len(c) > 1 and c[0] == c[-1]:
        c = c[:-1]
    a = 0.0
    for i in range(len(c)):
        x0, z0 = c[i]; x1, z1 = c[(i + 1) % len(c)]
        a += x0 * z1 - x1 * z0
    if (a > 0) != ccw:
        c.reverse()
    return c


def to_ex(g, nd=2):
    """geometry -> list of {o: outer (CCW), h: [holes (CW)]} with rounded coords"""
    out = []
    for p in polys(g):
        o = [[round(x, nd), round(z, nd)] for x, z in ring_ccw(p.exterior.coords, True)]
        hs = [[[round(x, nd), round(z, nd)] for x, z in ring_ccw(r.coords, False)] for r in p.interiors]
        if len(o) >= 3:
            out.append({'o': o, 'h': [h for h in hs if len(h) >= 3]})
    return out


def side_zone(line, d0, d1, side):
    """area between offsets d0..d1 (d0<d1, metres) on one side of a polyline: side +1 = right (game 'R'), -1 = left.
    Game right normal = (-uz, ux) in (x, z); shapely single-sided positive buffers go to the LEFT in math orientation
    (x right, y up) which, with z as y, is the game's RIGHT normal (-uz, ux)."""
    sgn = 1 if side > 0 else -1
    outer = line.buffer(sgn * d1, single_sided=True, cap_style='flat', join_style='round')
    if d0 > 0:
        inner = line.buffer(sgn * d0, single_sided=True, cap_style='flat', join_style='round')
        outer = outer.difference(inner)
    return P(outer)


def seg_normal(line, s):
    """unit tangent (tx,tz) and game-right normal (nx,nz) at arc length s"""
    s = max(0.0, min(line.length, s))
    a = line.interpolate(max(0.0, s - 0.5)); b = line.interpolate(min(line.length, s + 0.5))
    tx, tz = b.x - a.x, b.y - a.y; n = math.hypot(tx, tz) or 1.0
    tx /= n; tz /= n
    return (tx, tz), (-tz, tx)


def js_array(src, name):
    """extract a JS array literal `const NAME = [...]` from source and return list of [x,z] pairs found in it"""
    m = re.search(r'const ' + re.escape(name) + r'\s*=', src)
    if not m:
        return []
    i = src.index('=', m.start()) + 1
    depth = 0; j = i
    while j < len(src):
        c = src[j]
        if c in '[{': depth += 1
        elif c in ']}':
            depth -= 1
            if depth == 0:
                j += 1; break
        j += 1
    txt = src[i:j]
    return [[float(a), float(b)] for a, b in re.findall(r'\[\s*(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)\s*\]', txt)]


def js_polys(src, name):
    """`const NAME = [[x,z],...]` or `[[[x,z]...], ...]` -> list of rings"""
    m = re.search(r'const ' + re.escape(name) + r'\s*=', src)
    if not m:
        return []
    i = src.index('=', m.start()) + 1
    depth = 0; j = i
    while j < len(src):
        c = src[j]
        if c in '[{': depth += 1
        elif c in ']}':
            depth -= 1
            if depth == 0:
                j += 1; break
        j += 1
    txt = src[i:j]
    txt = re.sub(r'//[^\n]*', '', txt)
    txt = re.sub(r'\b([A-Za-z_]\w*)\s*:', r'"\1":', txt)
    txt = re.sub(r',\s*([\]}])', r'\1', txt)
    try:
        v = json.loads(txt)
    except Exception:
        return []
    rings = []
    def walk(x):
        if isinstance(x, list) and x and isinstance(x[0], list) and x[0] and isinstance(x[0][0], (int, float)):
            rings.append(x)
        elif isinstance(x, list):
            for y in x: walk(y)
        elif isinstance(x, dict):
            for y in x.values(): walk(y)
    walk(v)
    return rings
