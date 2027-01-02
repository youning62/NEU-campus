"""Builds assets/blender/westvillage/site-leon-halls.blend from scratch: the Leon St halls SITE model (yard and plant
yard asphalt, the sunken alley with its stair, walls, skirts, kerbs, fences, rails, the yard's enclosure, bollards,
equipment box, shed, tank pad, paint, beds and shrubs). Every number comes from research/buildings/site-leon-halls/
geo.json, written by plan.py (run that first; both are re-runnable).
usage:
  blender -b --factory-startup -P research/buildings/site-leon-halls/build_blend.py -- assets/blender/westvillage/site-leon-halls.blend
  blender -b assets/blender/westvillage/site-leon-halls.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/site-leon-halls.glb
Geometry is in game coordinates (x east, y up, z south) at true heights, converted to Blender (X = x, Y = -z, Z = y).
One merged mesh per material (7 materials = 7 draw calls), objects named pit_eln_<material> (the engine's ground
stencil never cuts pit_* objects). Every mesh has a UVMap: metres, box projected (brick: 1.6 m texture tiles); the two
atlas materials (steel_fixtures, marking_paint) map each primitive to one flat colour cell, the accessible-stall
symbol to its own cell. The textures are generated here (tex/*.png: brick bond, colour atlases, the symbol)."""
import bpy, math, os, sys, json, random
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
GEO = json.load(open(os.path.join(HERE, 'geo.json')))['geo']
OUTBLEND = os.path.abspath(sys.argv[sys.argv.index('--') + 1]) if '--' in sys.argv else os.path.join(ROOT, 'assets', 'blender', 'westvillage', 'site-leon-halls.blend')
TEX = os.path.join(HERE, 'tex')

# ------------------------------------------------------------------ atlases (4 x 4 cells)
ATLAS_N = 4
ATLAS = {
    'steel_fixtures': {'galv': (0, 0, '#9a9e9d'), 'stainless': (1, 0, '#c3c7c9'), 'black': (2, 0, '#1e1f21'), 'darkgrey': (3, 0, '#4a4e51')},
    'marking_paint': {'yellow': (0, 0, '#d8a82c'), 'white': (1, 0, '#e9e8e1'), 'green': (2, 0, '#2e5a3d'), 'green_dark': (3, 0, '#22432d'),
                      'grey_light': (0, 1, '#c6c6c0'), 'isa': (1, 1, None)},
}
def cell_uv(mat, cell, u=0.5, v=0.5):
    i, j, _ = ATLAS[mat][cell]
    m = 0.08 if (u, v) != (0.5, 0.5) else 0.0
    return ((i + m + (1 - 2 * m) * u) / ATLAS_N, 1.0 - (j + m + (1 - 2 * m) * (1 - v)) / ATLAS_N)

# ------------------------------------------------------------------ mesh accumulator (per material)
def sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def norm(a):
    l = math.sqrt(dot(a, a)) or 1.0; return (a[0] / l, a[1] / l, a[2] / l)
UVSCALE = {'brick_foundation': 1 / 1.6}
class MB:
    def __init__(s, name): s.name, s.v, s.f, s.uv = name, [], [], []
    def add(s, pts, uvs=None, want=None, cell=None):
        pts = [tuple(float(c) for c in p) for p in pts]
        n = (0.0, 0.0, 0.0)
        for k in range(1, len(pts) - 1):
            c = cross(sub(pts[k], pts[0]), sub(pts[k + 1], pts[0])); n = (n[0] + c[0], n[1] + c[1], n[2] + c[2])
        if dot(n, n) < 1e-14: return
        if want is not None and dot(n, want) < 0:
            pts = pts[::-1]; uvs = uvs[::-1] if uvs else None; n = (-n[0], -n[1], -n[2])
        if cell: uvs = [cell_uv(s.name, cell)] * len(pts)
        elif uvs is None:
            k = UVSCALE.get(s.name, 1.0)
            uvs = [(a * k, b * k) for a, b in boxuv(pts, n)]
        i0 = len(s.v); s.v += pts; s.f.append(tuple(range(i0, i0 + len(pts)))); s.uv.append(list(uvs))
def boxuv(pts, n):
    ax = max(range(3), key=lambda i: abs(n[i]))
    if ax == 1: return [(p[0], -p[2]) for p in pts]
    if ax == 0: return [(-p[2] if n[0] > 0 else p[2], p[1]) for p in pts]
    return [(p[0] if n[2] > 0 else -p[0], p[1]) for p in pts]
M = {}
def mb(name):
    if name not in M: M[name] = MB(name)
    return M[name]
UP, DOWN = (0, 1, 0), (0, -1, 0)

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
    while len(idx) > 3 and guard < 20000:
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
def poly_area(p): return 0.5 * sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p)))

# ------------------------------------------------------------------ primitives (game coords)
def tris(g):
    m = mb(g['mat']); V = g['v']; cell = g.get('cell')
    for f in g['f']:
        m.add([V[i] for i in f], want=UP, cell=cell)

def prism(g):
    m = mb(g['mat']); P = [tuple(p) for p in g['poly']]; y0, y1 = g['y0'], g['y1']; cell = g.get('cell')
    for (i, j, k) in ear(P):
        m.add([(P[i][0], y1, P[i][1]), (P[j][0], y1, P[j][1]), (P[k][0], y1, P[k][1])], want=UP, cell=cell)
    ccw = poly_area(P) > 0
    for a, b in zip(P, P[1:] + P[:1]):
        d = (b[0] - a[0], b[1] - a[1]); out = (d[1], 0, -d[0]) if ccw else (-d[1], 0, d[0])
        m.add([(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])], want=out, cell=cell)

def ribbon(g):
    """closed solid along a polyline: rows [xin, zin, xout, zout, ybot, ytop] (no bottom: it stands in the ground)"""
    m = mb(g['mat']); R = g['rows']; cell = g.get('cell')
    for k in range(len(R) - 1):
        a, b = R[k], R[k + 1]
        ia0, ia1 = (a[0], a[4], a[1]), (a[0], a[5], a[1]); oa0, oa1 = (a[2], a[4], a[3]), (a[2], a[5], a[3])
        ib0, ib1 = (b[0], b[4], b[1]), (b[0], b[5], b[1]); ob0, ob1 = (b[2], b[4], b[3]), (b[2], b[5], b[3])
        win = norm(((a[0] - a[2]) + (b[0] - b[2]), 0, (a[1] - a[3]) + (b[1] - b[3])))
        wout = (-win[0], 0, -win[2])
        m.add([ia1, ib1, ob1, oa1], want=UP, cell=cell)
        m.add([ia0, ib0, ib1, ia1], want=win, cell=cell); m.add([oa0, ob0, ob1, oa1], want=wout, cell=cell)
    for r, sgn in ((R[0], -1), (R[-1], 1)):      # end caps
        q = R[1] if sgn < 0 else R[-2]
        t = norm(((r[0] + r[2]) / 2 - (q[0] + q[2]) / 2, 0, (r[1] + r[3]) / 2 - (q[1] + q[3]) / 2))
        m.add([(r[0], r[4], r[1]), (r[2], r[4], r[3]), (r[2], r[5], r[3]), (r[0], r[5], r[1])], want=t, cell=cell)

def face(g):
    """one-sided vertical face along a polyline: rows [x, z, ybot, ytop], outward normal `want` (nx, nz)"""
    m = mb(g['mat']); R = g['rows']; w = (g['want'][0], 0.0, g['want'][1])
    for a, b in zip(R[:-1], R[1:]):
        m.add([(a[0], a[2], a[1]), (b[0], b[2], b[1]), (b[0], b[3], b[1]), (a[0], a[3], a[1])], want=w)

def tube(g):
    """round tube along a polyline, mitred joints"""
    m = mb(g['mat']); r = g['r']; n = g.get('n', 8); cell = g.get('cell')
    P = []
    for p in g['pts']:
        p = np.asarray(p, float)
        if not P or np.linalg.norm(p - P[-1]) > 1e-4: P.append(p)
    if len(P) < 2: return
    T = [(P[i + 1] - P[i]) / np.linalg.norm(P[i + 1] - P[i]) for i in range(len(P) - 1)]
    ref = np.array([0, 1.0, 0]) if abs(T[0][1]) < 0.9 else np.array([1.0, 0, 0])
    u = np.cross(T[0], ref); u /= np.linalg.norm(u)
    rings = []
    for i, p in enumerate(P):
        ts = T[i - 1] if i > 0 else T[0]
        u = u - ts * np.dot(u, ts); u /= np.linalg.norm(u); v = np.cross(ts, u)
        D = [u * math.cos(2 * math.pi * k / n) * r + v * math.sin(2 * math.pi * k / n) * r for k in range(n)]
        if 0 < i < len(P) - 1:
            tm = T[i - 1] + T[i]
            if np.linalg.norm(tm) < 1e-6: tm = T[i]
            tm = tm / np.linalg.norm(tm); c = float(np.dot(T[i - 1], tm))
            rings.append([p + d - T[i - 1] * (float(np.dot(d, tm)) / max(c, 0.2)) for d in D])
        else:
            rings.append([p + d for d in D])
    for i in range(len(P) - 1):
        for k in range(n):
            k2 = (k + 1) % n
            q = [rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]]
            c = (q[0] + q[1] + q[2] + q[3]) / 4 - (P[i] + P[i + 1]) / 2
            m.add([tuple(x) for x in q], want=tuple(c), cell=cell)
    m.add([tuple(x) for x in rings[0]], want=tuple(-T[0]), cell=cell)
    m.add([tuple(x) for x in rings[-1]], want=tuple(T[-1]), cell=cell)

def box(g):
    m = mb(g['mat']); cx, cy, cz = g['c']; sx, sy, sz = g['size']; yaw = g['yaw']; cell = g.get('cell')
    ex = (math.cos(yaw), math.sin(yaw)); ez = (-math.sin(yaw), math.cos(yaw))   # local x, z axes in game (x, z)
    def P(i, j, k):
        x = cx + ex[0] * sx / 2 * i + ez[0] * sz / 2 * k; z = cz + ex[1] * sx / 2 * i + ez[1] * sz / 2 * k
        return (x, cy + sy * j, z)
    c = (cx, cy + sy / 2, cz)
    for fc in ([(-1, 1, -1), (1, 1, -1), (1, 1, 1), (-1, 1, 1)],
               [(-1, 0, -1), (1, 0, -1), (1, 1, -1), (-1, 1, -1)], [(-1, 0, 1), (1, 0, 1), (1, 1, 1), (-1, 1, 1)],
               [(-1, 0, -1), (-1, 0, 1), (-1, 1, 1), (-1, 1, -1)], [(1, 0, -1), (1, 0, 1), (1, 1, 1), (1, 1, -1)]):
        pts = [P(*q) for q in fc]
        fcn = tuple(sum(p[i] for p in pts) / 4 for i in range(3))
        m.add(pts, want=sub(fcn, c), cell=cell)

def wedge(g):
    """dumpster lid: box whose top slopes down toward +z (front) by 60 % of its height"""
    m = mb(g['mat']); cx, cy, cz = g['c']; sx, sy, sz = g['size']; cell = g.get('cell')
    x0, x1, z0, z1 = cx - sx / 2, cx + sx / 2, cz - sz / 2, cz + sz / 2
    yb, yt, yf = cy, cy + sy, cy + sy * 0.4
    m.add([(x0, yt, z0), (x1, yt, z0), (x1, yf, z1), (x0, yf, z1)], want=UP, cell=cell)
    m.add([(x0, yb, z0), (x1, yb, z0), (x1, yt, z0), (x0, yt, z0)], want=(0, 0, -1), cell=cell)
    m.add([(x0, yb, z1), (x1, yb, z1), (x1, yf, z1), (x0, yf, z1)], want=(0, 0, 1), cell=cell)
    m.add([(x0, yb, z0), (x0, yb, z1), (x0, yf, z1), (x0, yt, z0)], want=(-1, 0, 0), cell=cell)
    m.add([(x1, yb, z0), (x1, yb, z1), (x1, yf, z1), (x1, yt, z0)], want=(1, 0, 0), cell=cell)
    m.add([(x0, yb, z0), (x1, yb, z0), (x1, yb, z1), (x0, yb, z1)], want=DOWN, cell=cell)

def quad(g):
    m = mb(g['mat']); ys = g.get('ys') or [g['y']] * len(g['pts'])
    pts = [(p[0], y, p[1]) for p, y in zip(g['pts'], ys)]
    if g.get('uvq'):
        uvs = [cell_uv(g['mat'], g['cell'], u, v) for u, v in ((0, 0), (1, 0), (1, 1), (0, 1))]
        m.add(pts, uvs, want=UP)
    else:
        m.add(pts, want=UP, cell=g.get('cell'))

def blob(g):
    """shrub mass: low-poly ellipsoid with a seeded wobble, flattened bottom"""
    m = mb(g['mat']); cx, cy, cz = g['c']; rx, ry, rz = g['r']; rnd = random.Random(g['seed'] * 31 + 7)
    nu, nv = 10, 5
    wob = [[1 + 0.18 * (rnd.random() - 0.5) for _ in range(nu)] for _ in range(nv + 1)]
    def V(i, j):
        th = 2 * math.pi * (i % nu) / nu; ph = math.pi * j / nv
        w = wob[j][i % nu] if 0 < j < nv else 1.0
        y = math.cos(ph); s = math.sin(ph)
        yy = cy + ry * y * (0.72 if y < 0 else 1.0)
        return (cx + rx * s * math.cos(th) * w, yy, cz + rz * s * math.sin(th) * w)
    c = (cx, cy, cz)
    for j in range(nv):
        for i in range(nu):
            pts = [V(i, j), V(i + 1, j), V(i + 1, j + 1), V(i, j + 1)]
            if j == 0: pts = [V(i, 0), V(i + 1, 1), V(i, 1)]
            elif j == nv - 1: pts = [V(i, j), V(i + 1, j), V(i, nv)]
            fc = tuple(sum(p[k] for p in pts) / len(pts) for k in range(3))
            m.add(pts, want=sub(fc, c))

KIND = dict(tris=tris, prism=prism, ribbon=ribbon, face=face, tube=tube, box=box, wedge=wedge, quad=quad, blob=blob)
for g in GEO: KIND[g['t']](g)

# ================================================================== textures, materials, the .blend
bpy.ops.wm.read_factory_settings(use_empty=True)
os.makedirs(TEX, exist_ok=True)
def hexc(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255.0
def save_png(name, img):
    Hh, W = img.shape[:2]
    im = bpy.data.images.new(name, W, Hh, alpha=False)
    px = np.concatenate([img[::-1], np.ones((Hh, W, 1))], axis=2).astype(np.float32).ravel()   # rows top-down
    im.pixels.foreach_set(px)
    path = os.path.join(TEX, name + '.png')
    im.filepath_raw = path; im.file_format = 'PNG'; im.save()
    return path
def brick_png():
    """1.6 x 1.6 m tile of common-bond brick: 8 bricks (0.19 + 0.01 joint) x 24 courses (0.057 + 0.0097 joint), a
    header course every 6th; face tones around the halls' foundation brick, light mortar"""
    W = Hh = 512; px_m = W / 1.6
    rnd = np.random.default_rng(11)
    img = np.zeros((Hh, W, 3)); img[:] = hexc('#a79d8f')
    ch = Hh / 24.0
    for j in range(24):
        y0, y1 = int(round(j * ch)), int(round((j + 1) * ch - 0.0097 * px_m))
        header = (j % 6 == 5)
        bl = 0.095 if header else 0.19
        n = int(round(1.6 / (bl + 0.01)))
        off = (0.5 if (j % 2) else 0.0) * (bl + 0.01)
        for i in range(-1, n + 1):
            x0 = (i * (bl + 0.01) + off) * px_m; x1 = x0 + bl * px_m
            xa, xb = int(round(max(0, x0))), int(round(min(W, x1)))
            if xb <= xa: continue
            v = rnd.normal(0, 1)
            c = hexc('#7a4434') * (1 + 0.09 * v) + np.array([0.02, 0.0, -0.01]) * rnd.normal()
            img[y0:y1, xa:xb] = np.clip(c, 0, 1)
    img *= (1 + 0.05 * rnd.normal(0, 1, (Hh, W, 1)))
    return save_png('brick_bond', np.clip(img, 0, 1))
def atlas_png(mat):
    S = 64; W = S * ATLAS_N
    img = np.zeros((W, W, 3)); img[:] = 0.5
    for cell, (i, j, col) in ATLAS[mat].items():
        if col: img[j * S:(j + 1) * S, i * S:(i + 1) * S] = hexc(col)
    if mat == 'marking_paint':
        i, j, _ = ATLAS[mat]['isa']
        img[j * S:(j + 1) * S, i * S:(i + 1) * S] = isa_cell(S)
    return save_png('atlas_' + mat, img)
def isa_cell(S):
    """the accessible-stall pictogram as painted (ortho 2023: white symbols on the asphalt): seated figure, wheel"""
    bg = hexc('#4a4c4e'); fg = hexc('#e9e8e1')
    c = np.zeros((S, S, 3)); c[:] = bg
    yy, xx = np.mgrid[0:S, 0:S] / S                       # x right, y down (image)
    m = 0.08; u = (xx - m) / (1 - 2 * m); v = (yy - m) / (1 - 2 * m)
    head = (u - 0.42) ** 2 + (v - 0.13) ** 2 < 0.075 ** 2
    torso = (abs(u - 0.40) < 0.055) & (v > 0.24) & (v < 0.56)
    seat = (u > 0.40) & (u < 0.70) & (abs(v - 0.56) < 0.045)
    shin = (abs(u - 0.70) < 0.045) & (v > 0.56) & (v < 0.84)
    foot = (u > 0.70) & (u < 0.84) & (abs(v - 0.84) < 0.04)
    arm = (u > 0.40) & (u < 0.62) & (abs(v - 0.36) < 0.04)
    r = np.sqrt((u - 0.42) ** 2 + (v - 0.66) ** 2)
    wheel = (r > 0.22) & (r < 0.29) & ~((u > 0.42) & (v < 0.66) & (u - 0.42 > -(v - 0.66)))
    msk = head | torso | seat | shin | foot | arm | wheel
    c[msk] = fg
    return c
def material(name, color, rough=0.8, metal=0.0, image=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    c = hexc(color)
    b.inputs['Base Color'].default_value = (c[0] ** 2.2, c[1] ** 2.2, c[2] ** 2.2, 1)
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if image:
        img = bpy.data.images.load(image); img.pack()
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img
        if name in ('steel_fixtures', 'marking_paint'): t.interpolation = 'Closest'
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    return m
MATS = {
    # asphalt: the yard's worn grey (ortho 2023 / photos); swapped at runtime for the ground's road material
    'asphalt_yard': material('asphalt_yard', '#56585a', 0.92),
    # cast-in-place concrete walls, floors, kerbs, pads (weathered, photo mly 1294989616135745)
    'concrete_cast': material('concrete_cast', '#b3afa6', 0.9),
    'brick_foundation': material('brick_foundation', '#7a4434', 0.88, image=brick_png()),
    'steel_fixtures': material('steel_fixtures', '#ffffff', 0.45, 0.55, image=atlas_png('steel_fixtures')),
    'marking_paint': material('marking_paint', '#ffffff', 0.75, image=atlas_png('marking_paint')),
    'mulch_bed': material('mulch_bed', '#3f2f24', 1.0),
    'shrub_evergreen': material('shrub_evergreen', '#2f4a27', 0.9),
}
col = bpy.data.collections.new('site-leon-halls'); bpy.context.scene.collection.children.link(col)
tot = 0
for name, m in M.items():
    if not m.f: continue
    me = bpy.data.meshes.new('pit_eln_' + name)
    me.from_pydata([(p[0], -p[2], p[1]) for p in m.v], [], m.f)
    uvl = me.uv_layers.new(name='UVMap')
    for fi, poly in enumerate(me.polygons):
        for li, loop in enumerate(poly.loop_indices):
            uvl.data[loop].uv = m.uv[fi][li]
    me.validate(); me.update()
    me.materials.append(MATS[name])
    ob = bpy.data.objects.new('pit_eln_' + name, me); col.objects.link(ob)
    nt = sum(len(p.vertices) - 2 for p in me.polygons); tot += nt
    print('  pit_eln_%-20s %7d tris' % (name, nt))
os.makedirs(os.path.dirname(OUTBLEND), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUTBLEND)
print('SAVED', OUTBLEND, 'objects', len(col.objects), 'tris', tot)
