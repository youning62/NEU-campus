"""Builds assets/blender/westvillage/site-ryder.blend from scratch: the Ryder Hall surroundings SITE model (stair from
Ruggles St to the busway walkway with its cheek wall, handrails and top fence; the busway retaining wall with its
glass-block screen and pier; the retaining walls and railings on the height field's creases; the Ryder Lot paint;
the island kerb; the NW shrub bed). Every number comes from src/world/b/westvillage/_site-ryder/plan.json, written by
research/buildings/site-ryder/plan.py (run that first; both are re-runnable).
usage:
  blender -b --factory-startup -P research/buildings/site-ryder/build_blend.py -- assets/blender/westvillage/site-ryder.blend
  blender -b assets/blender/westvillage/site-ryder.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/site-ryder.glb
Geometry is generated in game coordinates (x east, y up, z south) at true heights and converted to Blender
(X = x, Y = -z, Z = y). One merged mesh per material (draw calls = materials); every mesh has a UVMap (metres, box
projected; the glass-block screen in 2.0 x 3.2 m tiles). The only texture is generated here (tex/glass_block.png)."""
import bpy, math, os, sys, json, random
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
PLAN = json.load(open(os.path.join(ROOT, 'src', 'world', 'b', 'westvillage', '_site-ryder', 'plan.json')))
OUTBLEND = os.path.abspath(sys.argv[sys.argv.index('--') + 1]) if '--' in sys.argv else os.path.join(ROOT, 'assets', 'blender', 'westvillage', 'site-ryder.blend')
TEX = os.path.join(HERE, 'tex')

# ------------------------------------------------------------------ mesh accumulator (per material)
def sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def norm(a):
    l = math.sqrt(dot(a, a)) or 1.0; return (a[0] / l, a[1] / l, a[2] / l)
class MB:
    def __init__(s): s.v, s.f, s.uv = [], [], []
    def add(s, pts, uvs=None, want=None):
        """polygon (game xyz) with per-corner uvs (default: box projection in metres); flipped so that its normal
        points along `want`"""
        pts = [tuple(float(c) for c in p) for p in pts]
        n = (0.0, 0.0, 0.0)
        for k in range(1, len(pts) - 1):
            c = cross(sub(pts[k], pts[0]), sub(pts[k + 1], pts[0])); n = (n[0] + c[0], n[1] + c[1], n[2] + c[2])
        if dot(n, n) < 1e-14: return
        if want is not None and dot(n, want) < 0:
            pts = pts[::-1]; uvs = uvs[::-1] if uvs else None; n = (-n[0], -n[1], -n[2])
        if uvs is None: uvs = boxuv(pts, n)
        i0 = len(s.v); s.v += pts; s.f.append(tuple(range(i0, i0 + len(pts)))); s.uv.append(list(uvs))
def boxuv(pts, n):
    ax = max(range(3), key=lambda i: abs(n[i]))
    if ax == 1: return [(p[0], -p[2]) for p in pts]
    if ax == 0: return [(-p[2] if n[0] > 0 else p[2], p[1]) for p in pts]
    return [(p[0] if n[2] > 0 else -p[0], p[1]) for p in pts]
M = {}
def mb(name):
    if name not in M: M[name] = MB()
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
def prism(g):
    m = mb(g['mat']); P = [tuple(p) for p in g['poly']]; y0, y1 = g['y0'], g['y1']
    for (i, j, k) in ear(P):
        m.add([(P[i][0], y1, P[i][1]), (P[j][0], y1, P[j][1]), (P[k][0], y1, P[k][1])], want=UP)
        m.add([(P[i][0], y0, P[i][1]), (P[j][0], y0, P[j][1]), (P[k][0], y0, P[k][1])], want=DOWN)
    ccw = poly_area(P) > 0
    for a, b in zip(P, P[1:] + P[:1]):
        d = (b[0] - a[0], b[1] - a[1]); out = (d[1], 0, -d[0]) if ccw else (-d[1], 0, d[0])
        m.add([(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])], want=out)

def ribbon(g):
    """closed solid along a polyline: rows [xin, zin, xout, zout, ybot, ytop]"""
    m = mb(g['mat']); R = g['rows']; screen = g.get('uv') == 'screen'
    cum = [0.0]
    for r0, r1 in zip(R[:-1], R[1:]): cum.append(cum[-1] + math.hypot(r1[0] - r0[0], r1[1] - r0[1]))
    def sv(y): return (y - 4.4) / 3.2
    for k in range(len(R) - 1):
        a, b = R[k], R[k + 1]
        ia0, ia1 = (a[0], a[4], a[1]), (a[0], a[5], a[1]); oa0, oa1 = (a[2], a[4], a[3]), (a[2], a[5], a[3])
        ib0, ib1 = (b[0], b[4], b[1]), (b[0], b[5], b[1]); ob0, ob1 = (b[2], b[4], b[3]), (b[2], b[5], b[3])
        win = norm(((a[0] - a[2]) + (b[0] - b[2]), 0, (a[1] - a[3]) + (b[1] - b[3])))
        wout = (-win[0], 0, -win[2])
        m.add([ia1, ib1, ob1, oa1], want=UP)
        m.add([ia0, ib0, ob0, oa0], want=DOWN)
        if screen:
            u0, u1 = cum[k] / 2.0, cum[k + 1] / 2.0
            m.add([ia0, ib0, ib1, ia1], [(u0, sv(a[4])), (u1, sv(b[4])), (u1, sv(b[5])), (u0, sv(a[5]))], want=win)
            m.add([oa0, ob0, ob1, oa1], [(u0, sv(a[4])), (u1, sv(b[4])), (u1, sv(b[5])), (u0, sv(a[5]))], want=wout)
        else:
            m.add([ia0, ib0, ib1, ia1], want=win); m.add([oa0, ob0, ob1, oa1], want=wout)
    for r, sgn in ((R[0], -1), (R[-1], 1)):      # end caps
        q = R[1] if sgn < 0 else R[-2]
        t = norm(((r[0] + r[2]) / 2 - (q[0] + q[2]) / 2, 0, (r[1] + r[3]) / 2 - (q[1] + q[3]) / 2))
        m.add([(r[0], r[4], r[1]), (r[2], r[4], r[3]), (r[2], r[5], r[3]), (r[0], r[5], r[1])], want=t)

def tube(g):
    """round tube along a polyline, mitred joints (ring = the previous segment's cylinder cut by the bisector plane)"""
    m = mb(g['mat']); r = g['r']; n = g.get('n', 8)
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
    L = 0.0
    for i in range(len(P) - 1):
        l = float(np.linalg.norm(P[i + 1] - P[i]))
        for k in range(n):
            k2 = (k + 1) % n
            q = [rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]]
            c = (q[0] + q[1] + q[2] + q[3]) / 4 - (P[i] + P[i + 1]) / 2
            uvs = [(k / n * 0.15, L), ((k + 1) / n * 0.15, L), ((k + 1) / n * 0.15, L + l), (k / n * 0.15, L + l)]
            m.add([tuple(x) for x in q], uvs, want=tuple(c))
        L += l
    m.add([tuple(x) for x in rings[0]], want=tuple(-T[0]))
    m.add([tuple(x) for x in rings[-1]], want=tuple(T[-1]))

def box(g):
    m = mb(g['mat']); cx, cy, cz = g['c']; sx, sy, sz = g['size']; yaw = g['yaw']
    ex = (math.cos(yaw), -math.sin(yaw)); ez = (math.sin(yaw), math.cos(yaw))   # local x, z in game (x, z)
    def P(i, j, k):
        x = cx + ex[0] * sx / 2 * i + ez[0] * sz / 2 * k; z = cz + ex[1] * sx / 2 * i + ez[1] * sz / 2 * k
        return (x, cy + sy * j, z)
    c = (cx, cy + sy / 2, cz)
    for face in ([(-1, 0, -1), (1, 0, -1), (1, 0, 1), (-1, 0, 1)], [(-1, 1, -1), (1, 1, -1), (1, 1, 1), (-1, 1, 1)],
                 [(-1, 0, -1), (1, 0, -1), (1, 1, -1), (-1, 1, -1)], [(-1, 0, 1), (1, 0, 1), (1, 1, 1), (-1, 1, 1)],
                 [(-1, 0, -1), (-1, 0, 1), (-1, 1, 1), (-1, 1, -1)], [(1, 0, -1), (1, 0, 1), (1, 1, 1), (1, 1, -1)]):
        pts = [P(*q) for q in face]
        fc = tuple(sum(p[i] for p in pts) / 4 for i in range(3))
        m.add(pts, want=sub(fc, c))

def quad(g):
    m = mb(g['mat']); ys = g.get('ys') or [g['y']] * len(g['pts'])
    m.add([(p[0], y, p[1]) for p, y in zip(g['pts'], ys)], want=UP)

def blob(g):
    """shrub mass: low-poly ellipsoid with a seeded wobble, flattened bottom"""
    m = mb(g['mat']); cx, cy, cz = g['c']; rx, ry, rz = g['r']; rnd = random.Random(g['seed'] * 31 + 7)
    nu, nv = 12, 6
    wob = [[1 + 0.16 * (rnd.random() - 0.5) for _ in range(nu)] for _ in range(nv + 1)]
    def V(i, j):
        th = 2 * math.pi * (i % nu) / nu; ph = math.pi * j / nv
        w = wob[j][i % nu] if 0 < j < nv else 1.0
        y = math.cos(ph); s = math.sin(ph)
        yy = cy + ry * y * (0.75 if y < 0 else 1.0)
        return (cx + rx * s * math.cos(th) * w, yy, cz + rz * s * math.sin(th) * w)
    c = (cx, cy, cz)
    for j in range(nv):
        for i in range(nu):
            pts = [V(i, j), V(i + 1, j), V(i + 1, j + 1), V(i, j + 1)]
            if j == 0: pts = [V(i, 0), V(i + 1, 1), V(i, 1)]
            elif j == nv - 1: pts = [V(i, j), V(i + 1, j), V(i, nv)]
            fc = tuple(sum(p[k] for p in pts) / len(pts) for k in range(3))
            m.add(pts, want=sub(fc, c))

def profile(g):
    """side profile [(a, y)] in the frame (o, A, R) extruded across s from s0(a) to s1(a) (linear in a over aR)"""
    o, A, R = g['o'], g['A'], g['R']; pr = [tuple(p) for p in g['prof']]
    a0r, a1r = g['aR']
    def S(lim, a): return lim[0] + (lim[1] - lim[0]) * (a - a0r) / (a1r - a0r)
    def P(a, s, y): return (o[0] + A[0] * a + R[0] * s, y, o[1] + A[1] * a + R[1] * s)
    mat = g['mat']; mtop = g.get('matTop', mat); mfirst = g.get('matTopFirst', mtop)
    ccw = poly_area(pr) > 0       # in the (a, y) plane
    # side caps (s0: normal -R, s1: +R)
    for (i, j, k) in ear(pr):
        for lim, sgn in ((g['s0'], -1), (g['s1'], 1)):
            mb(mat).add([P(pr[q][0], S(lim, pr[q][0]), pr[q][1]) for q in (i, j, k)], want=(R[0] * sgn, 0, R[1] * sgn))
    first = True
    for p, q in zip(pr, pr[1:] + pr[:1]):
        da, dy = q[0] - p[0], q[1] - p[1]
        na, ny = (dy, -da) if ccw else (-dy, da)       # outward normal in (a, y)
        l = math.hypot(na, ny); na, ny = na / l, ny / l
        want = (A[0] * na, ny, A[1] * na)
        if ny > 0.7:
            mm = mfirst if first else mtop; first = False
        else: mm = mat
        mb(mm).add([P(p[0], S(g['s0'], p[0]), p[1]), P(q[0], S(g['s0'], q[0]), q[1]), P(q[0], S(g['s1'], q[0]), q[1]), P(p[0], S(g['s1'], p[0]), p[1])], want=want)

KIND = dict(prism=prism, ribbon=ribbon, tube=tube, box=box, quad=quad, blob=blob, profile=profile)
for g in PLAN['geo']: KIND[g['t']](g)

# ================================================================== write the .blend
bpy.ops.wm.read_factory_settings(use_empty=True)
os.makedirs(TEX, exist_ok=True)
def glass_block_png(path):
    """2.0 x 3.2 m tile of 0.2 m glass blocks (10 x 16), the ruggles-station wing's canvas recipe (textures.js gbDraw):
    joints #8fa39d, block tone rgb(150 + 40v, 172 + 34v, 166 + 30v), a soft highlight in each block's upper left.
    The wing's mullions / transom painted into its texture are geometry here."""
    W, Hh = 320, 512
    bx, by = W // 10, Hh // 16
    rnd = np.random.default_rng(4)
    img = np.zeros((Hh, W, 3), float); img[:] = np.array([0x8f, 0xa3, 0x9d]) / 255.0
    for j in range(16):
        for i in range(10):
            v = rnd.random()
            c = np.array([150 + v * 40, 172 + v * 34, 166 + v * 30]) / 255.0
            x0, y0 = i * bx, j * by
            img[y0 + 2:y0 + by - 2, x0 + 2:x0 + bx - 2] = c
            hx, hy = int(bx * 0.35), int(by * 0.3)
            img[y0 + 4:y0 + 4 + hy, x0 + 4:x0 + 4 + hx] = img[y0 + 4:y0 + 4 + hy, x0 + 4:x0 + 4 + hx] * 0.82 + 0.18
    im = bpy.data.images.new('glass_block', W, Hh, alpha=False)
    px = np.concatenate([img[::-1], np.ones((Hh, W, 1))], axis=2).astype(np.float32).ravel()   # canvas rows top-down
    im.pixels.foreach_set(px)
    im.filepath_raw = path; im.file_format = 'PNG'; im.save()
    return im
def material(name, color, rough=0.8, metal=0.0, image=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    c = tuple(int(color[i:i + 2], 16) / 255.0 for i in (1, 3, 5))
    b.inputs['Base Color'].default_value = (c[0] ** 2.2, c[1] ** 2.2, c[2] ** 2.2, 1)
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if image:
        img = bpy.data.images.load(image); img.pack()
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    return m
gb_path = os.path.join(TEX, 'glass_block.png')
glass_block_png(gb_path)
MATS = {
    # cast-in-place concrete: the ruggles-station wing's concreteLight (#c9c5bb)
    'concrete_cast': material('concrete_cast', '#c9c5bb', 0.9),
    'concrete_tread': material('concrete_tread', '#c3bfb5', 0.9), 'concrete_step_face': material('concrete_step_face', '#aca89f', 0.9),
    'concrete_slab_dark': material('concrete_slab_dark', '#8f8d87', 0.9),   # top landing (photo: darker, weathered)
    'concrete_kerb': material('concrete_kerb', '#bcb8ae', 0.85),
    'glassLit_block': material('glassLit_block', '#a9bdb5', 0.25, 0.1, image=gb_path),
    'aluminium_mullion': material('aluminium_mullion', '#c6cacb', 0.4, 0.6), 'aluminium_cap': material('aluminium_cap', '#b9bdbe', 0.45, 0.6),
    'steel_stainless': material('steel_stainless', '#b8bcbf', 0.3, 0.85), 'steel_galvanised': material('steel_galvanised', '#9a9e9d', 0.55, 0.6),
    'iron_black': material('iron_black', '#1d1e20', 0.55, 0.4),
    'paint_yellow': material('paint_yellow', '#d9b02e', 0.75), 'paint_blue': material('paint_blue', '#2d5ba3', 0.7),
    'mulch_bark': material('mulch_bark', '#4a3527', 1.0), 'shrub_evergreen': material('shrub_evergreen', '#2f4a27', 0.9),
}
col = bpy.data.collections.new('site-ryder'); bpy.context.scene.collection.children.link(col)
tot = 0
for name, m in M.items():
    if not m.f: continue
    me = bpy.data.meshes.new('ryder_' + name)
    me.from_pydata([(p[0], -p[2], p[1]) for p in m.v], [], m.f)
    uvl = me.uv_layers.new(name='UVMap')
    for fi, poly in enumerate(me.polygons):
        for li, loop in enumerate(poly.loop_indices):
            uvl.data[loop].uv = m.uv[fi][li]
    me.validate(); me.update()
    me.materials.append(MATS[name])
    ob = bpy.data.objects.new('ryder_' + name, me); col.objects.link(ob)
    nt = sum(len(p.vertices) - 2 for p in me.polygons); tot += nt
    print('  ryder_%-22s %6d tris' % (name, nt))
os.makedirs(os.path.dirname(OUTBLEND), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUTBLEND)
print('SAVED', OUTBLEND, 'objects', len(col.objects), 'tris', tot)
