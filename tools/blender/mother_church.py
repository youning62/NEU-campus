"""The Mother Church (First Church of Christ, Scientist), Christian Science Plaza: procedural headless-Blender model.

  blender -b --factory-startup --python tools/blender/mother_church.py -- [--out assets/blender/skyline/mother-church.blend]

Writes the .blend (source of truth for the GLB). Then: bash tools/blender/pbr/apply.sh skyline mother-church
(PBR UVs + Cycles AO + export -> assets/glb/skyline/mother-church.glb), loaded by src/world/skyline/csplaza.js.

Design brief / sources: .agent/church/BRIEF.md (BLC 2018 lighting submission plan + section, BLC study report: dome
82 ft, 224 ft above grade; 1894 granite church, 126 ft tower). Authored in a LOCAL frame (X = u, ENE; Y = v, NNW;
Z = up, metres), then rotated / moved onto the OSM footprint: origin = game (349.2, -515.8), u = (0.953, -0.303).
Objects: mc_mass_<mat> (LOD2 = massing), mc_mid_<mat> (LOD1 adds mouldings, surrounds, rustication, ribs, drum columns)
and mc_fine_<mat> (LOD0 adds balusters, glazing bars, sills, urns, coffers, corbels). Material names drive the PBR library
(tools/blender/pbr/apply.py rules) and the night floodlight shader in csplaza.js.
"""
import bpy, bmesh, math, sys, os
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def opt(k, d=None):
    return argv[argv.index(k) + 1] if k in argv else d
REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.abspath(opt('--out', os.path.join(REPO, 'assets', 'blender', 'skyline', 'mother-church.blend')))

# ------------------------------------------------------------------------------------------------ frame
GO = (349.2, -515.8)                       # game x, z of the local origin (square centre / dome axis)
GU = (0.953, -0.303); GV = (-0.303, -0.953)
def L(x, z):                               # game (x, z) -> local (u, v)
    dx, dz = x - GO[0], z - GO[1]
    return (dx * GU[0] + dz * GU[1], dx * GV[0] + dz * GV[1])
ROT = math.atan2(-GU[1], GU[0])            # local X -> blender (x, -z): rotation about Z

# ------------------------------------------------------------------------------------------------ geometry store
TAU = math.pi * 2
class Buf:
    def __init__(s): s.v = []; s.f = []; s.uv = []; s.col = []; s.smooth = []
STORE = {}
FIX = []      # night fixtures for tools/blender/mother_church_night.py (local frame), stored in the .blend
def buf(lod, mat):
    k = (lod, mat)
    if k not in STORE: STORE[k] = Buf()
    return STORE[k]

CUR = {'lod': 'mass', 'tint': 1.0, 'coarse': False}
# coarse pass (LOD2 'far' set, built by a second build() run): massing only, mouldings dropped, openings as flush panes,
# half the lathe segments, fewer arch segments
def V3(p): return Vector((p[0], p[1], p[2]))

def face(mat, pts, hint=None, uvs=None, tints=None, smooth=False, lod=None):
    """Polygon (convex, planar-ish) -> fan triangles. hint: desired normal direction (flip if opposite)."""
    pts = [V3(p) for p in pts]
    if len(pts) < 3: return
    n = Vector((0, 0, 0))
    for i in range(len(pts)):
        a, b = pts[i], pts[(i + 1) % len(pts)]
        n += Vector(((a.y - b.y) * (a.z + b.z), (a.z - b.z) * (a.x + b.x), (a.x - b.x) * (a.y + b.y)))
    if n.length < 1e-9: return
    idx = list(range(len(pts)))
    if hint is not None and n.dot(V3(hint)) < 0: idx.reverse()
    L = lod or CUR['lod']
    if CUR['coarse']:
        if L in ('mid', 'fine'): return
        L = 'far'
    B = buf(L, mat)
    base = len(B.v)
    t0 = CUR['tint']
    for j, i in enumerate(idx):
        B.v.append(pts[i])
        B.uv.append(uvs[i] if uvs else (0.0, 0.0))
        t = tints[i] if tints else (t0 if not callable(t0) else t0(pts[i]))
        B.col.append(t)
    for k in range(1, len(idx) - 1):
        B.f.append((base, base + k, base + k + 1)); B.smooth.append(smooth)

def quad(mat, a, b, c, d, hint=None, **kw): face(mat, [a, b, c, d], hint, **kw)

def box(mat, c, size, rot=0.0, hint_out=True, faces='all', lod=None):
    """Axis box centred at c (x, y, z-centre), size (sx, sy, sz), rotated about Z by rot."""
    cx, cy, cz = c; sx, sy, sz = size[0] / 2, size[1] / 2, size[2] / 2
    co, si = math.cos(rot), math.sin(rot)
    def P(x, y, z): return (cx + x * co - y * si, cy + x * si + y * co, cz + z)
    C = Vector(c)
    F = {'b': [P(-sx, -sy, -sz), P(sx, -sy, -sz), P(sx, sy, -sz), P(-sx, sy, -sz)],
         't': [P(-sx, -sy, sz), P(sx, -sy, sz), P(sx, sy, sz), P(-sx, sy, sz)],
         'xn': [P(-sx, -sy, -sz), P(-sx, sy, -sz), P(-sx, sy, sz), P(-sx, -sy, sz)],
         'xp': [P(sx, -sy, -sz), P(sx, sy, -sz), P(sx, sy, sz), P(sx, -sy, sz)],
         'yn': [P(-sx, -sy, -sz), P(sx, -sy, -sz), P(sx, -sy, sz), P(-sx, -sy, sz)],
         'yp': [P(-sx, sy, -sz), P(sx, sy, -sz), P(sx, sy, sz), P(-sx, sy, sz)]}
    for k, pts in F.items():
        if faces != 'all' and k not in faces: continue
        ctr = sum((Vector(p) for p in pts), Vector()) / 4
        face(mat, pts, ctr - C, lod=lod)

def oriented_box(mat, o, T, N, s0, s1, y0, y1, d0, d1, faces='all', lod=None):
    """Box in a wall frame: s along T, y up, d along N (outward); o = wall point (y=0, s=0, d=0)."""
    o = Vector(o); T = Vector(T); N = Vector(N); Z = Vector((0, 0, 1))
    def P(s, y, d): return o + T * s + Z * y + N * d
    c = P((s0 + s1) / 2, (y0 + y1) / 2, (d0 + d1) / 2)
    F = {'b': [P(s0, y0, d0), P(s1, y0, d0), P(s1, y0, d1), P(s0, y0, d1)],
         't': [P(s0, y1, d0), P(s1, y1, d0), P(s1, y1, d1), P(s0, y1, d1)],
         'l': [P(s0, y0, d0), P(s0, y1, d0), P(s0, y1, d1), P(s0, y0, d1)],
         'r': [P(s1, y0, d0), P(s1, y1, d0), P(s1, y1, d1), P(s1, y0, d1)],
         'f': [P(s0, y0, d1), P(s1, y0, d1), P(s1, y1, d1), P(s0, y1, d1)],
         'k': [P(s0, y0, d0), P(s1, y0, d0), P(s1, y1, d0), P(s0, y1, d0)]}
    for k, pts in F.items():
        if faces != 'all' and k not in faces: continue
        ctr = sum(pts, Vector()) / 4
        face(mat, pts, ctr - c, lod=lod)

def lathe(mat, cen, prof, segs, a0=0.0, a1=TAU, smooth=True, cap_top=False, lod=None, phase=0.0, tints=None):
    """Surface of revolution about the vertical axis through cen=(x, y). prof = [(r, z), ...] walking along the outer
    surface (outside on the right): outward normal = (dz, -dr)."""
    full = abs(a1 - a0 - TAU) < 1e-6
    n = max(4, segs // 2) if CUR['coarse'] else segs
    angs = [a0 + (a1 - a0) * i / n + phase for i in range(n + 1)]
    cx, cy = cen
    for k in range(len(prof) - 1):
        (r0, z0), (r1, z1) = prof[k], prof[k + 1]
        dr, dz = r1 - r0, z1 - z0
        if abs(dr) < 1e-9 and abs(dz) < 1e-9: continue
        for i in range(n):
            a, b = angs[i], angs[i + 1]
            am = (a + b) / 2
            hint = (math.cos(am) * dz, math.sin(am) * dz, -dr)
            P = lambda r, z, t: (cx + r * math.cos(t), cy + r * math.sin(t), z)
            pts = [P(r0, z0, a), P(r0, z0, b), P(r1, z1, b), P(r1, z1, a)]
            if r0 < 1e-6: pts = [pts[0], pts[2], pts[3]]
            elif r1 < 1e-6: pts = pts[:3]
            tt = None
            if tints: tt = [tints[k], tints[k], tints[k + 1], tints[k + 1]][:len(pts)]
            face(mat, pts, hint, smooth=smooth, lod=lod, tints=tt)
    if cap_top and full and prof[-1][0] > 1e-6:
        r, z = prof[-1]
        face(mat, [(cx + r * math.cos(t), cy + r * math.sin(t), z) for t in angs[:-1]], (0, 0, 1), lod=lod)

def offset_path(path, d, closed):
    """Offset a plan polyline to the RIGHT (outside of a CCW loop) by d, mitred."""
    n = len(path); out = []
    def nrm(a, b):
        dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy) or 1
        return (dy / l, -dx / l)
    for i in range(n):
        if closed or 0 < i < n - 1:
            n1 = nrm(path[i - 1], path[i]); n2 = nrm(path[i], path[(i + 1) % n])
            mx, my = n1[0] + n2[0], n1[1] + n2[1]; ml = math.hypot(mx, my) or 1
            mx, my = mx / ml, my / ml
            k = mx * n1[0] + my * n1[1]; k = max(k, 0.3)
            out.append((path[i][0] + mx * d / k, path[i][1] + my * d / k))
        else:
            nn = nrm(path[0], path[1]) if i == 0 else nrm(path[-2], path[-1])
            out.append((path[i][0] + nn[0] * d, path[i][1] + nn[1] * d))
    return out

def sweep(mat, path, prof, closed=True, smooth=False, lod=None, caps=True, tint_under=0.85):
    """Moulding along a plan path. prof = [(d, z)] (d = outward offset, z = height), walking bottom->out->top so the
    outward normal of a profile segment is (dz, -dd). Open paths get end caps."""
    if CUR['coarse'] and len(prof) > 4:   # far set: bottom, the outermost point (lowest of ties), top
        km = max(range(1, len(prof) - 1), key=lambda i: (prof[i][0], -i))
        prof = [prof[0], (prof[km][0], prof[km][1] - 0.0), (prof[km][0], prof[-1][1]), prof[-1]]
        prof = [p for i, p in enumerate(prof) if i == 0 or p != prof[i - 1]]
    rings = [offset_path(path, d, closed) for d, _ in prof]
    n = len(path)
    segs = range(n if closed else n - 1)
    for k in range(len(prof) - 1):
        (d0, z0), (d1, z1) = prof[k], prof[k + 1]
        dd, dz = d1 - d0, z1 - z0
        tk = tint_under if dz == 0 and dd > 0 else 1.0
        for i in segs:
            j = (i + 1) % n
            a, b = path[i], path[j]
            ex, ey = b[0] - a[0], b[1] - a[1]; el = math.hypot(ex, ey) or 1
            nx, ny = ey / el, -ex / el
            hint = (nx * dz, ny * dz, -dd)
            pts = [(rings[k][i][0], rings[k][i][1], z0), (rings[k][j][0], rings[k][j][1], z0),
                   (rings[k + 1][j][0], rings[k + 1][j][1], z1), (rings[k + 1][i][0], rings[k + 1][i][1], z1)]
            face(mat, pts, hint, smooth=smooth, lod=lod, tints=[tk] * 4 if tk != 1.0 else None)
    if not closed and caps:
        for end, (i, i2) in ((0, (0, 1)), (1, (n - 1, n - 2))):
            tx, ty = path[i][0] - path[i2][0], path[i][1] - path[i2][1]
            pts = [(rings[k][i][0], rings[k][i][1], prof[k][1]) for k in range(len(prof))]
            face(mat, pts, (tx, ty, 0), lod=lod)

def poly_ccw(p):
    a = sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p)))
    return p if a > 0 else p[::-1]

def prism(mat, poly, z0, z1, top=True, bottom=False, lod=None, wall_tint=None):
    poly = poly_ccw(poly); n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        ex, ey = b[0] - a[0], b[1] - a[1]
        face(mat, [(a[0], a[1], z0), (b[0], b[1], z0), (b[0], b[1], z1), (a[0], a[1], z1)], (ey, -ex, 0), lod=lod,
             tints=[1.0, 1.0, wall_tint, wall_tint] if wall_tint else None)
    if top: face(mat, [(p[0], p[1], z1) for p in poly], (0, 0, 1), lod=lod)
    if bottom: face(mat, [(p[0], p[1], z0) for p in poly], (0, 0, -1), lod=lod)

def circle(c, r, n, a0=0.0):
    return [(c[0] + r * math.cos(a0 + TAU * i / n), c[1] + r * math.sin(a0 + TAU * i / n)) for i in range(n)]

# ------------------------------------------------------------------------------------------------ materials
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
MATS = {
    # name: (hex, roughness, metallic)
    'mc-limestone': ('#cdc5b4', 0.82, 0.0),       # Bedford limestone, warm off-white (lit ~#d6cfbf)
    'mc-limestone-dome': ('#d3cfc6', 0.78, 0.0),  # dome cladding, a shade cooler / lighter
    'mc-granite-rock': ('#a29f99', 0.9, 0.0),     # rock-faced NH granite (1894 church)
    'mc-granite-polished': ('#bcb5ab', 0.38, 0.0),# 1975 portico columns
    'mc-slate': ('#5a615e', 0.72, 0.0),           # grey-green slate (original church roofs, spire)
    'mc-roof-lead': ('#7b7d7c', 0.65, 0.15),      # flat roofs / lead
    'mc-leaded': ('#24282b', 0.5, 0.0),         # leaded / stained glass (glows at night: csplaza.js)
    'mc-recess': ('#3a3632', 0.95, 0.0),          # dark loggia interiors
    'mc-belfry': ('#3f3a35', 0.95, 0.0),          # belfry interiors (lit from inside at night, Lam S15)
    'mc-lantern-core': ('#6d655a', 0.9, 0.0),     # inside of the lantern arcade (lit at night)
    'mc-bronze': ('#3d3329', 0.5, 0.55),          # doors
    'mc-gilt': ('#a8925c', 0.38, 0.85),           # finial
}
def make_material(name):
    hexc, rough, metal = MATS[name]
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for nd in list(nt.nodes): nt.nodes.remove(nd)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    c = lin(hexc)
    b.inputs['Base Color'].default_value = (c[0], c[1], c[2], 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    # vertex tint (grime under ledges) multiplies the base colour -> exported as COLOR_0
    ca = nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name = 'Col'
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = 1.0
    mix.inputs[6].default_value = (c[0], c[1], c[2], 1)
    nt.links.new(ca.outputs['Color'], mix.inputs[7])
    nt.links.new(mix.outputs[2], b.inputs['Base Color'])
    nt.links.new(b.outputs['BSDF'], out.inputs['Surface'])
    m.use_backface_culling = True
    return m

# ------------------------------------------------------------------------------------------------ wall panels
Z = Vector((0, 0, 1))
def arch_pts(a, b, spring, n=10):
    r = (b - a) / 2; c = (a + b) / 2
    return [(c - r * math.cos(math.pi * i / n), spring + r * math.sin(math.pi * i / n)) for i in range(n + 1)]

def arch_n(o):
    if CUR['coarse']: return 6 if o['w'] > 2.6 else 4
    return 10 if o['w'] > 2.6 else 8 if o['w'] > 1.4 else 6

def op_outline(o, n=10):
    """Opening outline in (s, y), CCW seen from the front, starting bottom-left."""
    if o.get('kind', 'arch') == 'arch': n = arch_n(o)
    a, b = o['s'] - o['w'] / 2, o['s'] + o['w'] / 2
    if o.get('kind') == 'round':
        r = o['w'] / 2; cy = o['cy']
        return [(o['s'] + r * math.cos(-math.pi / 2 + TAU * i / (2 * n)), cy + r * math.sin(-math.pi / 2 + TAU * i / (2 * n))) for i in range(2 * n)]
    if o.get('kind') == 'rect':
        return [(a, o['sill']), (b, o['sill']), (b, o['top']), (a, o['top'])]
    pts = arch_pts(a, b, o['spring'], n)
    return [(a, o['sill']), (b, o['sill'])] + pts[::-1]

def op_top(o):
    if o.get('kind') == 'round': return o['cy'] + o['w'] / 2
    if o.get('kind') == 'rect': return o['top']
    return o['spring'] + o['w'] / 2
def op_bot(o):
    return o['cy'] - o['w'] / 2 if o.get('kind') == 'round' else o['sill']

def panel(mat, o0, T, s0, s1, y0, y1, ops=(), tint=(1.0, 1.0), lod=None):
    """Planar wall between s0..s1, y0..y1 with openings. Wall plane through o0, tangent T (horizontal), normal N = T x Z.
    Each opening: dict(s, w, kind='arch'|'rect'|'round', sill, spring|top|cy, depth, back='glass'|'recess'|None,
    surround=(w, p), key=True, sillbox=True, hood=None|'cornice'|'pediment', mull=n, transom=bool, tracery=bool)."""
    T = Vector((T[0], T[1], 0)).normalized(); N = T.cross(Z)
    o0 = Vector(o0)
    P = lambda s, y, d=0.0: o0 + T * s + Z * y + N * d
    tb, tt = tint
    def tf(p):  # linear tint with height inside the band
        y = p.z; k = (y - y0) / max(1e-6, (y1 - y0)); return tb + (tt - tb) * max(0, min(1, k))
    old = CUR['tint']; CUR['tint'] = tf
    ops = sorted(ops, key=lambda o: o['s'])
    cur = s0
    for o in ops:
        a, b = o['s'] - o['w'] / 2, o['s'] + o['w'] / 2
        if a > cur + 1e-6: face(mat, [P(cur, y0), P(a, y0), P(a, y1), P(cur, y1)], N, lod=lod)
        bot, top = op_bot(o), op_top(o)
        if bot > y0 + 1e-6: face(mat, [P(a, y0), P(b, y0), P(b, bot), P(a, bot)], N, lod=lod)
        kind = o.get('kind', 'arch')
        if kind == 'rect':
            if top < y1 - 1e-6: face(mat, [P(a, top), P(b, top), P(b, y1), P(a, y1)], N, lod=lod)
        elif kind == 'arch':
            na = arch_n(o)
            pts = arch_pts(a, b, o['spring'], na)
            TL, TR = P(a, y1), P(b, y1)
            for i in range(na):
                p, q = P(*pts[i]), P(*pts[i + 1])
                face(mat, [p, q, TL if i < na // 2 else TR], N, lod=lod)
            face(mat, [P(*pts[na // 2]), TR, TL], N, lod=lod)
        else:  # round: square around the circle, 4 corner fans
            cy, r = o['cy'], o['w'] / 2
            if top < y1 - 1e-6: face(mat, [P(a, top), P(b, top), P(b, y1), P(a, y1)], N, lod=lod)
            circ = op_outline(o, 12)  # 24 pts from bottom, CCW
            corners = [P(b, bot), P(b, top), P(a, top), P(a, bot)]
            m = len(circ)
            for i in range(m):
                p, q = circ[i], circ[(i + 1) % m]
                qd = int(((i + 0.5) / m) * 4) % 4  # quadrant -> corner (bottom-right first)
                face(mat, [P(*p), P(*q), corners[qd]], N, lod=lod)
            for qd in range(4):
                face(mat, [P(*circ[(qd * m // 4) % m]), corners[qd], corners[qd - 1]], N, lod=lod)
        cur = b
    if s1 > cur + 1e-6: face(mat, [P(cur, y0), P(s1, y0), P(s1, y1), P(cur, y1)], N, lod=lod)
    CUR['tint'] = old
    for o in ops: opening(o, P, T, N, lod)

def opening(o, P, T, N, lod=None):
    d = o.get('depth', 0.45)
    out = op_outline(o, 10 if o.get('kind') != 'round' else 12)
    m = len(out)
    if CUR['coarse']:      # flush pane just behind the wall plane (no reveals / tracery / surrounds)
        back = o.get('back', 'glass')
        if back:
            bm = 'mc-leaded' if back == 'glass' else back if back.startswith('mc-') else 'mc-recess'
            a, b = o['s'] - o['w'] / 2, o['s'] + o['w'] / 2; bot, top = op_bot(o), op_top(o)
            uvs = [((p[0] - a) / (b - a), (p[1] - bot) / max(1e-6, top - bot)) for p in out]
            face(bm, [P(p[0], p[1], -0.04) for p in out], N, uvs=uvs, lod=lod)
        return
    closed_bottom = True
    old = CUR['tint']; CUR['tint'] = 0.9
    # reveals
    for i in range(m):
        p, q = out[i], out[(i + 1) % m]
        ds, dy = q[0] - p[0], q[1] - p[1]
        hint = T * (-dy) + Z * ds
        face(o.get('rmat', 'mc-limestone'), [P(p[0], p[1]), P(q[0], q[1]), P(q[0], q[1], -d), P(p[0], p[1], -d)], hint, lod=lod)
    CUR['tint'] = old
    back = o.get('back', 'glass')
    a, b = o['s'] - o['w'] / 2, o['s'] + o['w'] / 2
    bot, top = op_bot(o), op_top(o)
    if not CUR['coarse']: FIX.append(dict(k='win', p=list(P(o['s'], bot, 0.0)), n=list(N.normalized()), t=list(T.normalized()), w=o['w'], h=top - bot,
                    d=d, kind=o.get('kind', 'arch'), back=back or '', rmat=o.get('rmat', 'mc-limestone')))
    if back:
        bm = 'mc-leaded' if back == 'glass' else back if back.startswith('mc-') else 'mc-recess'
        uvs = [((p[0] - a) / (b - a), (p[1] - bot) / max(1e-6, top - bot)) for p in out]
        face(bm, [P(p[0], p[1], -d) for p in out], N, uvs=uvs, lod=lod)
    # glazing bars
    gl = 'fine'
    if o.get('mull'):
        n = o['mull']; yt = o.get('spring', o.get('top', top))
        for k in range(1, n + 1):
            s = a + (b - a) * k / (n + 1)
            oriented_box('mc-limestone', P(0, 0), T, N, s - 0.06, s + 0.06, bot, yt if o.get('kind') != 'rect' else top, -d + 0.02, -d + 0.16, faces='lrf', lod=gl)
    if o.get('transom') and o.get('kind', 'arch') == 'arch':
        oriented_box('mc-limestone', P(0, 0), T, N, a, b, o['spring'] - 0.07, o['spring'] + 0.07, -d + 0.02, -d + 0.16, faces='tbf', lod=gl)
    if o.get('tracery') and o.get('kind') == 'round':
        rose(o, P, T, N, d)
    # surround (architrave), keystone, sill, hood
    sw, sp = o.get('surround', (0, 0))
    if sw > 0:
        surround(o, P, T, N, sw, sp)
    if o.get('key') and o.get('kind', 'arch') == 'arch':
        yk = o['spring'] + o['w'] / 2
        oriented_box('mc-limestone', P(0, 0), T, N, o['s'] - 0.28, o['s'] + 0.28, yk - 0.15, yk + sw + 0.35, 0, sp + 0.1, faces='lrtbf', lod='mid')
    if o.get('sillbox', True) and o.get('kind') != 'round':
        oriented_box('mc-limestone', P(0, 0), T, N, a - sw - 0.12, b + sw + 0.12, bot - 0.2, bot, 0, max(sp, 0.08) + 0.14, faces='lrtbf', lod='fine')
    hood = o.get('hood')
    if hood:
        yh = top + sw
        oriented_box('mc-limestone', P(0, 0), T, N, a - sw - 0.25, b + sw + 0.25, yh, yh + 0.3, 0, sp + 0.3, faces='lrtbf', lod='mid')
        if hood == 'pediment':
            hw = (b - a) / 2 + sw + 0.25; c = o['s']; y2 = yh + 0.3
            pts = [P(c - hw, y2, 0), P(c + hw, y2, 0), P(c, y2 + 0.75, 0)]
            ptsf = [P(c - hw, y2, sp + 0.3), P(c + hw, y2, sp + 0.3), P(c, y2 + 0.75, sp + 0.3)]
            face('mc-limestone', ptsf, N, lod='mid')
            L_ = (P(c - hw, y2, 0) - P(c, y2 + 0.75, 0)).cross(N)
            face('mc-limestone', [pts[0], pts[2], ptsf[2], ptsf[0]], (ptsf[0] - ptsf[1]).cross(N) * -1 + Z * 0.0 + (Z - T * 1.0), lod='mid')
            face('mc-limestone', [pts[1], pts[2], ptsf[2], ptsf[1]], (Z + T * 1.0), lod='mid')

def surround(o, P, T, N, sw, sp):
    """Moulded architrave: a raised band of width sw, projecting sp, around the opening (open at the sill)."""
    kind = o.get('kind', 'arch')
    a, b = o['s'] - o['w'] / 2, o['s'] + o['w'] / 2
    if kind == 'round':
        inner = op_outline(o, 12); c = (o['s'], o['cy']); r = o['w'] / 2
        outer = [(c[0] + (p[0] - c[0]) * (r + sw) / r, c[1] + (p[1] - c[1]) * (r + sw) / r) for p in inner]
        closed = True
    elif kind == 'rect':
        inner = [(a, o['sill']), (a, o['top']), (b, o['top']), (b, o['sill'])]
        outer = [(a - sw, o['sill']), (a - sw, o['top'] + sw), (b + sw, o['top'] + sw), (b + sw, o['sill'])]
        closed = False
    else:
        ap = arch_pts(a, b, o['spring'], arch_n(o))
        inner = [(a, o['sill'])] + ap + [(b, o['sill'])]
        r = (b - a) / 2; c = (a + b) / 2
        outer = [(a - sw, o['sill'])] + [(c + (p[0] - c) * (r + sw) / r, o['spring'] + (p[1] - o['spring']) * (r + sw) / r) for p in ap] + [(b + sw, o['sill'])]
        closed = False
    n = len(inner)
    rng = range(n) if closed else range(n - 1)
    for i in rng:
        j = (i + 1) % n
        fi, fj, gi, gj = inner[i], inner[j], outer[i], outer[j]
        face('mc-limestone', [P(fi[0], fi[1], sp), P(fj[0], fj[1], sp), P(gj[0], gj[1], sp), P(gi[0], gi[1], sp)], N, lod='mid')
        # outer side
        ds, dy = gj[0] - gi[0], gj[1] - gi[1]
        face('mc-limestone', [P(gi[0], gi[1], 0), P(gj[0], gj[1], 0), P(gj[0], gj[1], sp), P(gi[0], gi[1], sp)], None, lod='mid')
        fix_last_hint(P(gi[0], gi[1], sp / 2) - P((fi[0] + gi[0]) / 2, (fi[1] + gi[1]) / 2, sp / 2))
        # inner side (continues the reveal to the raised face)
        face('mc-limestone', [P(fi[0], fi[1], 0), P(fj[0], fj[1], 0), P(fj[0], fj[1], sp), P(fi[0], fi[1], sp)], None, lod='mid')
        fix_last_hint(P(fi[0], fi[1], sp / 2) - P((fi[0] + gi[0]) / 2, (fi[1] + gi[1]) / 2, sp / 2))

def fix_last_hint(h):
    """Re-orient the polygon emitted last (fan of len-2 triangles) towards h."""
    if CUR['coarse']: return
    B = buf('mid', 'mc-limestone')
    if not B.f: return
    # last polygon = last 2 triangles (quad)
    tri = B.f[-1]
    a, b, c = B.v[tri[0]], B.v[tri[1]], B.v[tri[2]]
    if (b - a).cross(c - a).dot(h) < 0:
        B.f[-1] = (tri[0], tri[2], tri[1])
        t2 = B.f[-2]; B.f[-2] = (t2[0], t2[2], t2[1])

def rose(o, P, T, N, d):
    """Rose window tracery: outer ring, 8 (or 12) spokes, inner ring, set inside the reveal."""
    c = (o['s'], o['cy']); r = o['w'] / 2
    dd = -d + 0.05
    nsp = o.get('spokes', 12)
    def ring(r0, r1, n=24):
        for i in range(n):
            t0, t1 = TAU * i / n, TAU * (i + 1) / n
            p = [P(c[0] + r0 * math.cos(t0), c[1] + r0 * math.sin(t0), dd + 0.14), P(c[0] + r0 * math.cos(t1), c[1] + r0 * math.sin(t1), dd + 0.14),
                 P(c[0] + r1 * math.cos(t1), c[1] + r1 * math.sin(t1), dd + 0.14), P(c[0] + r1 * math.cos(t0), c[1] + r1 * math.sin(t0), dd + 0.14)]
            face(o.get('tmat', 'mc-limestone'), p, N, lod='mid')
    ring(r * 0.18, r * 0.30); ring(r * 0.62, r * 0.70)
    for i in range(nsp):
        t = TAU * i / nsp
        u = (math.cos(t), math.sin(t))
        w = 0.07
        q = [(c[0] + u[0] * r * 0.3 - u[1] * w, c[1] + u[1] * r * 0.3 + u[0] * w), (c[0] + u[0] * r * 0.99 - u[1] * w, c[1] + u[1] * r * 0.99 + u[0] * w),
             (c[0] + u[0] * r * 0.99 + u[1] * w, c[1] + u[1] * r * 0.99 - u[0] * w), (c[0] + u[0] * r * 0.3 + u[1] * w, c[1] + u[1] * r * 0.3 - u[0] * w)]
        face(o.get('tmat', 'mc-limestone'), [P(x, y, dd + 0.14) for x, y in q], N, lod='mid')
        # small roundels between spokes
        tm = t + math.pi / nsp; rr = r * 0.84; rs = r * 0.11
        cc = (c[0] + math.cos(tm) * rr, c[1] + math.sin(tm) * rr)
        for k in range(8):
            a0, a1 = TAU * k / 8, TAU * (k + 1) / 8
            face(o.get('tmat', 'mc-limestone'), [P(cc[0] + rs * math.cos(a0), cc[1] + rs * math.sin(a0), dd + 0.14), P(cc[0] + rs * math.cos(a1), cc[1] + rs * math.sin(a1), dd + 0.14),
                 P(cc[0] + (rs + 0.07) * math.cos(a1), cc[1] + (rs + 0.07) * math.sin(a1), dd + 0.14), P(cc[0] + (rs + 0.07) * math.cos(a0), cc[1] + (rs + 0.07) * math.sin(a0), dd + 0.14)], N, lod='mid')

def rustication(mat, o0, T, s0, s1, y0, y1, ops=(), course=0.72, groove=0.07, proj=0.08, lod='mid'):
    """Channelled rustication: one block band per course, interrupted at openings; voussoirs round the arches."""
    T = Vector((T[0], T[1], 0)).normalized(); N = T.cross(Z)
    spans = []
    for o in ops:
        a, b = o['s'] - o['w'] / 2, o['s'] + o['w'] / 2
        spans.append((a - 0.02, b + 0.02, op_bot(o), op_top(o), o))
    y = y0
    while y + course * 0.6 < y1:
        ya, yb = y + groove / 2, min(y + course - groove / 2, y1 - 0.01)
        cuts = []
        for a, b, bot, top, o in spans:
            if yb > bot and ya < top: cuts.append((a, b))
        cuts.sort()
        cur = s0
        for a, b in cuts + [(s1, s1)]:
            if a - cur > 0.15: oriented_box(mat, o0, T, N, cur, a, ya, yb, 0, proj, faces='tbf', lod=lod)
            cur = max(cur, b)
        y += course
    for a, b, bot, top, o in spans:
        if o.get('kind', 'arch') != 'arch': continue
        r = (b - a) / 2 - 0.02; c = (a + b) / 2; ys = o['spring']; nv = 7
        for i in range(nv):
            t0, t1 = math.pi * i / nv + 0.012, math.pi * (i + 1) / nv - 0.012
            r0, r1 = r, r + 0.85
            def Q(rr, t, dd): return Vector(o0) + T * (c - rr * math.cos(t)) + Z * (ys + rr * math.sin(t)) + N * dd
            fr = [Q(r0, t0, proj), Q(r0, t1, proj), Q(r1, t1, proj), Q(r1, t0, proj)]
            face(mat, fr, N, lod=lod)
            bk = [Q(r0, t0, 0), Q(r0, t1, 0), Q(r1, t1, 0), Q(r1, t0, 0)]
            for k in range(4):
                face(mat, [bk[k], bk[(k + 1) % 4], fr[(k + 1) % 4], fr[k]], (fr[k] + fr[(k + 1) % 4]) / 2 - (sum(fr, Vector()) / 4), lod=lod)

def balustrade(path, y0, closed=False, h=1.05, spacing=0.48, posts=3.2, lod='fine', mat='mc-limestone'):
    """Plinth + balusters + rail along a plan path (centre line)."""
    w = 0.42
    if CUR['coarse']:   # far set: a solid parapet of the same envelope
        sweep(mat, path, [(-w / 2, y0), (w / 2, y0), (w / 2, y0 + h), (-w / 2, y0 + h), (-w / 2, y0)], closed, lod='mass')
        return
    sweep(mat, path, [(-w / 2, y0), (w / 2, y0), (w / 2, y0 + 0.2), (-w / 2, y0 + 0.2), (-w / 2, y0)], closed, lod='mass')
    sweep(mat, path, [(-w / 2 - 0.04, y0 + h - 0.16), (w / 2 + 0.04, y0 + h - 0.16), (w / 2 + 0.04, y0 + h), (-w / 2 - 0.04, y0 + h), (-w / 2 - 0.04, y0 + h - 0.16)], closed, lod='mass')
    n = len(path); segs = range(n if closed else n - 1)
    bh = h - 0.36
    prof = [(0.11, 0), (0.13, 0.24), (0.06, 0.46), (0.10, bh)]
    for i in segs:
        a, b = path[i], path[(i + 1) % n]
        L_ = math.hypot(b[0] - a[0], b[1] - a[1])
        k = max(1, int(L_ / spacing))
        ang = math.atan2(b[1] - a[1], b[0] - a[0])
        for j in range(k):
            t = (j + 0.5) / k
            x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            lathe(mat, (x, y), [(r, y0 + 0.2 + z) for r, z in prof], 4, smooth=False, lod=lod, phase=ang + math.pi / 4)
        npst = int(L_ / posts)
        for j in range(npst + 1 if not closed else npst):
            t = j / max(1, npst)
            x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            box(mat, (x, y, y0 + h / 2), (0.5, 0.5, h - 0.02), ang, lod='mass')

def column(mat, c, r, z0, z1, segs=12, cap='tuscan', lod='mass', base=True):
    """Column with plinth, torus base, tapered shaft (entasis), capital and abacus."""
    x, y = c
    ht = z1 - z0
    zb = z0 + (0.6 * r if base else 0)
    if base:
        box(mat, (x, y, z0 + 0.15 * r), (2.5 * r, 2.5 * r, 0.3 * r), 0, lod=lod)
        lathe(mat, (x, y), [(1.22 * r, z0 + 0.3 * r), (1.22 * r, z0 + 0.42 * r), (1.08 * r, z0 + 0.55 * r), (r, zb)], segs, lod=lod)
    zc = z1 - (1.1 * r if cap == 'corinthian' else 0.75 * r)
    lathe(mat, (x, y), [(r, zb), (r * 0.985, zb + (zc - zb) * 0.33), (r * 0.86, zc)], segs, lod=lod)
    if cap == 'corinthian':   # bell with leaf tiers (stepped) + flared abacus
        lathe(mat, (x, y), [(r * 0.86, zc), (r * 0.95, zc + 0.2 * r), (r * 1.02, zc + 0.25 * r), (r * 1.0, zc + 0.5 * r), (r * 1.12, zc + 0.56 * r), (r * 1.2, zc + 0.8 * r)], segs, lod=lod)
        box(mat, (x, y, z1 - 0.15 * r), (2.7 * r, 2.7 * r, 0.3 * r), 0, lod=lod)
    else:
        lathe(mat, (x, y), [(r * 0.86, zc), (r * 0.95, zc + 0.12 * r), (r * 1.15, zc + 0.4 * r)], segs, lod=lod)
        box(mat, (x, y, z1 - 0.17 * r), (2.5 * r, 2.5 * r, 0.34 * r), 0, lod=lod)

# ================================================================================================ the building
H = 18.3            # half side of the Extension square
TW = 8.0            # corner tower width
TP = 0.4            # tower projection beyond the face
PAV = 8.0           # half width of the pediment pavilion (WSW / ENE)
Y_PL, Y_RUS, Y_SC1, Y_SC1T, Y_PN, Y_SC2, Y_SC2T, Y_UP, Y_FR, Y_CO, Y_CT = 0.0, 0.9, 7.2, 7.2, 7.8, 14.5, 14.5, 15.1, 23.8, 25.3, 27.0

def faces_of_body():
    """The four faces of the square, as (o0, T, normal-axis, sign). o0 at the face plane, s measured along T from the face
    centre. Local faces: +u ENE, -u WSW, -v SSE, +v NNW."""
    return {
        'ENE': (Vector((H, 0, 0)), Vector((0, 1, 0))),
        'NNW': (Vector((0, H, 0)), Vector((-1, 0, 0))),
        'WSW': (Vector((-H, 0, 0)), Vector((0, -1, 0))),
        'SSE': (Vector((0, -H, 0)), Vector((1, 0, 0))),
    }

def string_course(path, y, closed=True, big=False, lod='mass'):
    if big:
        sweep('mc-limestone', path, [(0, y), (0.2, y), (0.24, y + 0.12), (0.34, y + 0.2), (0.38, y + 0.45), (0.32, y + 0.6), (0, y + 0.6)], closed, lod=lod)
    else:
        sweep('mc-limestone', path, [(0, y), (0.14, y), (0.22, y + 0.12), (0.22, y + 0.38), (0, y + 0.45)], closed, lod=lod)

def main_cornice(path, y=Y_CO, closed=True, scale=1.0, lod='mass'):
    s = scale
    prof = [(0, y), (0.08 * s, y), (0.08 * s, y + 0.3 * s), (0.2 * s, y + 0.42 * s), (0.22 * s, y + 0.6 * s), (0.42 * s, y + 0.72 * s),
            (0.95 * s, y + 0.86 * s), (0.98 * s, y + 1.22 * s), (1.12 * s, y + 1.36 * s), (1.12 * s, y + 1.6 * s), (0, y + 1.7 * s)]
    sweep('mc-limestone', path, prof, closed, lod=lod)

def body_face_ops(name, s0, s1):
    """Openings for a flat stretch of the body face between s0 and s1 (tower faces / flanks)."""
    pass

def tower_faces(cx, cy):
    """The two outward faces of the corner tower centred (cx, cy)."""
    sx, sy = (1 if cx > 0 else -1), (1 if cy > 0 else -1)
    half = TW / 2
    out = []
    # face normal +-u
    out.append((Vector((cx + sx * half, cy, 0)), Vector((0, sx, 0)) * 1.0))
    out.append((Vector((cx, cy + sy * half, 0)), Vector((-sy, 0, 0)) * 1.0))
    return out

def flat_bay(o0, T, s0, s1, scale_w=1.0, ground='window', piano=True, upper=True, rust=True, upper_kind='arch', door=False):
    """One flat facade bay (limestone), full height 0..Y_CO, with its storeys. s0..s1 along T from o0."""
    c = (s0 + s1) / 2; w = (s1 - s0)
    T = Vector(T)
    # ground (rusticated) storey
    g_ops = []
    if door:
        g_ops.append(dict(s=c, w=min(3.0, w * 0.5), kind='arch', sill=Y_RUS, spring=Y_RUS + 3.9, depth=0.9, back='mc-bronze', surround=(0, 0), key=True, sillbox=False))
    elif ground == 'window':
        g_ops.append(dict(s=c, w=min(1.5, w * 0.36), kind='arch', sill=2.6, spring=4.9, depth=0.55, mull=1, transom=True, key=True))
    panel('mc-limestone', o0, T, s0, s1, Y_RUS, Y_SC1, g_ops, tint=(0.95, 0.9))
    if rust: rustication('mc-limestone', o0, T, s0, s1, Y_RUS, Y_SC1, g_ops)
    # piano nobile
    p_ops = []
    if piano:
        p_ops.append(dict(s=c, w=min(1.7, w * 0.4), kind='rect', sill=9.0, top=12.6, depth=0.5, surround=(0.28, 0.1), mull=1, hood='pediment'))
    panel('mc-limestone', o0, T, s0, s1, Y_SC1T, Y_SC2, p_ops, tint=(1.0, 0.88))
    # upper storey
    u_ops = []
    if upper:
        ww = min(2.0, w * 0.45)
        u_ops.append(dict(s=c, w=ww, kind='arch', sill=16.4, spring=21.0, depth=0.55, surround=(0.3, 0.12), key=True, mull=1, transom=True))
    panel('mc-limestone', o0, T, s0, s1, Y_SC2T, Y_FR, u_ops, tint=(1.0, 0.92))
    panel('mc-limestone', o0, T, s0, s1, Y_FR, Y_CO, (), tint=(0.95, 0.78))
    # plinth
    oriented_box('mc-granite-rock', o0, T, T.cross(Z), s0, s1, 0, Y_RUS, -0.01, 0.22, faces='ft')

def build_extension():
    F = faces_of_body()
    corners = [(H - TW / 2 + TP, H - TW / 2 + TP), (-(H - TW / 2 + TP), H - TW / 2 + TP), (-(H - TW / 2 + TP), -(H - TW / 2 + TP)), (H - TW / 2 + TP, -(H - TW / 2 + TP))]
    # ---- corner towers (0..33.6)
    for cx, cy in corners:
        half = TW / 2
        sx, sy = (1 if cx > 0 else -1), (1 if cy > 0 else -1)
        # the two outward faces: (wall point at s=0 = tower corner side, tangent)
        fu = (Vector((cx + sx * half, cy - sy * half * 1, 0)), Vector((0, sy, 0)))      # face normal ~ +-u: T x Z
        fv = (Vector((cx + sx * half, cy + sy * half, 0)), Vector((-sx, 0, 0)))         # face normal ~ +-v
        for o0, T in (fu, fv):
            if T.cross(Z).dot(Vector((cx, cy, 0))) < 0: T = -T; o0 = o0 + T * -TW  # make N point outwards
            # check orientation: N must point away from the tower centre
            N = T.cross(Z)
            mid = o0 + T * (TW / 2)
            if N.dot(mid - Vector((cx, cy, 0))) < 0:
                o0 = o0 + T * TW; T = -T
            flat_bay(o0, T, 0, TW)
            # belfry stage 27..31.6 with triple arches
            b_ops = [dict(s=TW / 2 + k * 2.0, w=1.25, kind='arch', sill=27.9, spring=30.0, depth=1.2, back='mc-belfry', surround=(0.18, 0.08), key=False, sillbox=True) for k in (-1, 0, 1)]
            panel('mc-limestone', o0, T, 0, TW, Y_CT, 31.6, b_ops, tint=(1.0, 0.85))
            # colonnettes between the arches
            for k in (-0.5, 0.5):
                p = o0 + T * (TW / 2 + k * 2.0) + T.cross(Z) * 0.2
                column('mc-limestone', (p.x, p.y), 0.16, 27.9, 30.0, segs=8, cap='tuscan', lod='mid')
        # tower cornices
        sq = [(cx - TW / 2, cy - TW / 2), (cx + TW / 2, cy - TW / 2), (cx + TW / 2, cy + TW / 2), (cx - TW / 2, cy + TW / 2)]
        main_cornice(sq, 31.6, scale=0.62)
        balustrade(offset_path(sq, 0.4, True) + [], 32.66, closed=True, h=0.95)
        face('mc-roof-lead', [(p[0], p[1], 32.66) for p in sq], (0, 0, 1))
        # urns on the corners
        for p in offset_path(sq, 0.4, True):
            lathe('mc-limestone', p, [(0.28, 33.6), (0.34, 33.7), (0.18, 33.9), (0.32, 34.3), (0.22, 34.65), (0.08, 34.8), (0.12, 35.0), (0.0, 35.15)], 8, lod='fine')
        # the towers' inner faces above the body roof (27..32.66) toward the attic
        prism('mc-limestone', sq, Y_CT, 32.66, top=False)
    # ---- face stretches between towers
    inner = H - TW + TP   # tower inner edge (distance from centre)
    for name, (o0, T) in F.items():
        N = T.cross(Z)
        if name in ('ENE', 'WSW'):
            # flanks between tower and pavilion, then the pavilion (projecting 0.6)
            for s0, s1 in ((-inner, -PAV), (PAV, inner)):
                flat_bay(o0, T, s0, s1, upper_kind='arch', door=False, piano=(name == 'ENE'))
            pav = o0 + N * 0.6
            build_pavilion(name, pav, T, N)
            # side returns of the pavilion projection
            for s in (-PAV, PAV):
                p = o0 + T * s
                face('mc-limestone', [p, p + N * 0.6, p + N * 0.6 + Z * Y_CO, p + Z * Y_CO], T * (1 if s > 0 else -1))
        else:
            # apse faces: short flat stretches beside the apse (the apse spans -10.6..10.6 at chord v = +-16.4)
            for s0, s1 in ((-inner, -10.62), (10.62, inner)):
                panel('mc-limestone', o0, T, s0, s1, 0, Y_CO, (), tint=(1.0, 0.82))
    # ---- body cornice + balustrade along the whole outline (towers project, pavilions project)
    outline = body_outline()
    string_course(outline, Y_SC1, big=True)
    string_course(outline, Y_SC2)
    main_cornice(outline)
    roof_edge = offset_path(outline, -0.25, True)
    # roof (flat, lead) at Y_CT inside
    face('mc-roof-lead', [(p[0], p[1], Y_CT) for p in poly_ccw(outline)], (0, 0, 1))
    for i in range(len(roof_edge)):
        pass
    # balustrade on the face stretches between the towers (not on the pavilions: pediments sit there)
    for name, (o0, T) in F.items():
        N = T.cross(Z)
        segs = [(-inner + 0.3, -PAV - 0.3), (PAV + 0.3, inner - 0.3)] if name in ('ENE', 'WSW') else [(-inner + 0.3, inner - 0.3)]
        if name in ('NNW', 'SSE'): continue  # the apse half-domes rise here; parapet only
        for s0, s1 in segs:
            a = o0 + T * s0 + N * 0.45; b = o0 + T * s1 + N * 0.45
            balustrade([(a.x, a.y), (b.x, b.y)], Y_CT, h=1.0)
    # ---- the square attic under the drum
    A = 16.4
    att = [(-A, -A), (A, -A), (A, A), (-A, A)]
    for i in range(4):
        a, b = Vector((*att[i], 0)), Vector((*att[(i + 1) % 4], 0))
        T = (b - a).normalized()
        # blind arcade: 7 shallow arched niches per side
        ops = [dict(s=(k + 0.5) * (2 * A) / 7, w=1.6, kind='arch', sill=28.2, spring=30.1, depth=0.25, back='mc-limestone', sillbox=False) for k in range(7)]
        panel('mc-limestone', a, T, 0, 2 * A, Y_CT, 31.4, ops, tint=(1.0, 0.85))
    main_cornice(att, 31.4, scale=0.55)
    face('mc-roof-lead', [(p[0], p[1], 32.33) for p in att], (0, 0, 1))
    balustrade(offset_path(att, 0.3, True), 32.33, closed=True, h=0.95)

def body_outline():
    """Plan outline of the body at the cornice: square with projecting corner towers and pavilions (CCW)."""
    h, t, inner = H, H + TP, H - TW + TP
    p = 0.6
    pts = []
    # start SSE face, go CCW (SSE -> ENE -> NNW -> WSW)
    pts += [(-inner, -h), (inner, -h), (inner, -t), (t, -t), (t, -inner)]
    pts += [(h, -inner), (h, -PAV), (h + p, -PAV), (h + p, PAV), (h, PAV), (h, inner)]
    pts += [(t, inner), (t, t), (inner, t), (inner, h)]
    pts += [(-inner, h), (-inner, t), (-t, t), (-t, inner)]
    pts += [(-h, inner), (-h, PAV), (-h - p, PAV), (-h - p, -PAV), (-h, -PAV), (-h, -inner)]
    pts += [(-t, -inner), (-t, -t), (-inner, -t)]
    return pts

def build_pavilion(name, o0, T, N):
    """Pediment pavilion (16 m): rusticated base, giant arch recess with rose window, pediment with oculus."""
    o0 = Vector(o0)
    lower = (name == 'ENE')   # ENE lower storeys are hidden behind the 1894 church; WSW behind the portico
    # ground + piano storeys
    if name == 'WSW':
        g_ops = [dict(s=0, w=3.2, kind='arch', sill=0.9, spring=5.4, depth=1.1, back='mc-bronze', key=True, sillbox=False, surround=(0.35, 0.12))]
        for s in (-5.0, 5.0):
            g_ops.append(dict(s=s, w=2.2, kind='arch', sill=0.9, spring=4.4, depth=0.9, back='mc-bronze', key=True, sillbox=False, surround=(0.3, 0.1)))
    else:
        g_ops = []
    panel('mc-limestone', o0, T, -PAV, PAV, Y_RUS, Y_SC1, g_ops, tint=(0.95, 0.9))
    rustication('mc-limestone', o0, T, -PAV, PAV, Y_RUS, Y_SC1, g_ops)
    oriented_box('mc-granite-rock', o0, T, N, -PAV, PAV, 0, Y_RUS, -0.01, 0.22, faces='ft')
    p_ops = [dict(s=s, w=1.6, kind='rect', sill=9.0, top=12.6, depth=0.5, surround=(0.28, 0.1), mull=1, hood='cornice') for s in (-5.0, 0.0, 5.0)]
    panel('mc-limestone', o0, T, -PAV, PAV, Y_SC1T, Y_SC2, p_ops, tint=(1.0, 0.88))
    # giant arch recess 15.1 .. 25.0 (spring 19.6, radius 5.4)
    R = 5.4; ys = Y_CO - 0.25 - R
    gop = dict(s=0, w=2 * R, kind='arch', sill=Y_SC2T, spring=ys, depth=1.1, back=None, surround=(0.55, 0.16), key=True, sillbox=False)
    panel('mc-limestone', o0, T, -PAV, PAV, Y_SC2T, Y_CO, [gop], tint=(1.0, 0.8))
    # back wall of the recess with rose window + two arched lights below
    back = o0 - N * 1.1
    rose_o = dict(s=0, w=4.6, kind='round', cy=ys + 0.4, depth=0.35, surround=(0.32, 0.12), tracery=True, spokes=12)
    lights = [dict(s=s, w=1.2, kind='arch', sill=Y_SC2T + 0.4, spring=Y_SC2T + 2.4, depth=0.3, mull=0, surround=(0.12, 0.06)) for s in (-3.2, -1.1, 1.1, 3.2)]
    # recess back: two bands (lights band, rose band)
    yb = Y_SC2T + 3.4
    panel('mc-limestone', back, T, -R, R, Y_SC2T, yb, lights, tint=(0.9, 0.85))
    archback(back, T, N, R, yb, ys, [rose_o])
    # pilasters flanking the pavilion (giant order, 7.8 .. 25.3)
    for s in (-PAV + 0.55, PAV - 0.55):
        oriented_box('mc-limestone', o0, T, N, s - 0.5, s + 0.5, Y_SC1 + 0.6, Y_CO, 0, 0.32, faces='lrf', lod='mass')
        oriented_box('mc-limestone', o0, T, N, s - 0.62, s + 0.62, Y_CO - 1.0, Y_CO, 0, 0.42, faces='lrfb', lod='mid')
    # pediment 27..33
    pediment(o0, T, N, PAV + 0.55, Y_CT, 32.9)

def archback(o0, T, N, R, y0, ys, ops):
    """Back wall of the giant arch recess: rectangle y0..ys plus a semicircle above, with a round window."""
    T = Vector(T); Pp = lambda s, y, d=0.0: Vector(o0) + T * s + Z * y + N * d
    o = ops[0]
    # rectangle band y0 .. (cy + r) and the semicircle above handled by a fan around the circle
    cy, r = o['cy'], o['w'] / 2
    top = ys
    panel('mc-limestone', o0, T, -R, R, y0, cy + r + 0.01 if cy + r > ys else ys, [o] if cy + r <= ys + 1e-6 else [], tint=(0.88, 0.85))
    if cy + r > ys:
        # emit rose in a square band then the arch head
        pass
    # semicircle head (fan from centre-bottom), no openings
    n = 16
    yb = max(ys, cy + r + 0.01)
    pts = [Pp(-R * math.cos(math.pi * i / n), ys + R * math.sin(math.pi * i / n)) for i in range(n + 1)]
    pts = [Pp(-R, yb)] + [p for p in pts if p.z >= yb] + [Pp(R, yb)]
    face('mc-limestone', pts, N, tints=[0.82] * len(pts))

def pediment(o0, T, N, hw, y0, y1, depth=2.8):
    """Triangular pediment on the face: tympanum (recessed) with an oculus, raking cornices, gable roof behind."""
    o0 = Vector(o0); T = Vector(T)
    P = lambda s, y, d=0.0: o0 + T * s + Z * y + N * d
    # horizontal cornice already runs below (main cornice). Tympanum face, recessed 0.25 behind the cornice face
    d0 = 0.0
    tri = [P(-hw, y0, d0), P(hw, y0, d0), P(0, y1, d0)]
    # oculus in the tympanum: build tympanum as fan around a circle
    c = (0, y0 + (y1 - y0) * 0.36); r = 1.0
    n = 20
    circ = [(c[0] + r * math.cos(TAU * i / n), c[1] + r * math.sin(TAU * i / n)) for i in range(n)]
    tri2 = [(-hw, y0), (hw, y0), (0, y1)]
    # assign each circle segment to the nearest triangle vertex fan
    def nearest(p):
        best = None
        for k, q in enumerate(tri2):
            dd = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2
            if best is None or dd < best[0]: best = (dd, k)
        return best[1]
    for i in range(n):
        p, q = circ[i], circ[(i + 1) % n]
        mid = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
        k = nearest(mid)
        face('mc-limestone', [P(*p), P(*q), P(*tri2[k])], N, tints=[0.9] * 3)
    for k in range(3):
        # triangle between corner k, corner k+1, and the circle point closest to the edge between them
        a, b = tri2[k], tri2[(k + 1) % 3]
        best = None
        for i, p in enumerate(circ):
            if nearest(p) in (k, (k + 1) % 3):
                pass
        # boundary circle points where fan switches from k to k+1
        for i in range(n):
            p, q = circ[i], circ[(i + 1) % n]
            if nearest(((circ[i - 1][0] + p[0]) / 2, (circ[i - 1][1] + p[1]) / 2)) == (k + 1) % 3 and nearest(((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) == k:
                face('mc-limestone', [P(*p), P(*b), P(*a)], N, tints=[0.9] * 3)
            if nearest(((circ[i - 1][0] + p[0]) / 2, (circ[i - 1][1] + p[1]) / 2)) == k and nearest(((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) == (k + 1) % 3:
                face('mc-limestone', [P(*p), P(*a), P(*b)], N, tints=[0.9] * 3)
    oc = dict(s=0, w=2 * r, kind='round', cy=c[1], depth=0.4, back='glass', surround=(0.22, 0.1))
    opening(oc, P, T, N)
    # raking cornices (sweeps along the two slopes, outward = N)
    slope = math.atan2(y1 - y0, hw)
    for sgn in (-1, 1):
        a = P(sgn * (hw + 0.5), y0 - 0.0, 0); b = P(0, y1 + 0.35, 0)
        # moulding as an extruded profile perpendicular to the slope
        L_ = (b - a); Ld = L_.normalized()
        up = N.cross(Ld) * (-sgn)   # in-plane normal pointing up/out of the slope
        if up.z < 0: up = -up
        prof = [(0.0, 0.0), (0.0, 0.5), (0.7, 0.62), (0.75, 0.9), (0.0, 1.0)]  # (proj along N, height along up)
        rings = [[a + N * d + up * hh, b + N * d + up * hh] for d, hh in prof]
        for k in range(len(prof) - 1):
            (d0_, h0), (d1, h1) = prof[k], prof[k + 1]
            hint = N * (h1 - h0) - up * (d1 - d0_)
            face('mc-limestone', [rings[k][0], rings[k][1], rings[k + 1][1], rings[k + 1][0]], hint)
        # end cap at the eave
        face('mc-limestone', [r_[0] for r_ in rings], -Ld)
    # gable roof behind the pediment back to the attic (slopes)
    for sgn in (-1, 1):
        face('mc-roof-lead', [P(sgn * hw, y0 + 0.1, -0.05), P(0, y1 + 0.1, -0.05), P(0, y1 + 0.1, -depth), P(sgn * hw, y0 + 0.1, -depth)], Z + T * sgn * 0.8)
    # acroteria (plinths with urns) at apex and eaves
    for s, y in ((0, y1 + 1.2), (-hw - 0.2, y0 + 0.9), (hw + 0.2, y0 + 0.9)):
        p = P(s, y, 0.3)
        box('mc-limestone', (p.x, p.y, y + 0.35), (0.7, 0.7, 0.7), math.atan2(T.y, T.x), lod='fine')
        lathe('mc-limestone', (p.x, p.y), [(0.25, y + 0.7), (0.3, y + 0.8), (0.16, y + 1.0), (0.3, y + 1.4), (0.2, y + 1.7), (0.0, y + 1.9)], 8, lod='fine')

# ------------------------------------------------------------------------------------------------ apses
def build_apse(sign):
    """Semicircular apse on the SSE (sign=-1) or NNW (sign=+1) face: R 10.6 centred 1.9 m inside the face."""
    R = 10.6; c = (0.0, sign * 16.4); nb = 7
    a0 = 0.0 if sign > 0 else math.pi           # sweep the half circle on the outside
    angs = [a0 + math.pi * i / nb for i in range(nb + 1)]
    pts = [(c[0] + R * math.cos(t), c[1] + R * math.sin(t)) for t in angs]
    if sign < 0: pass
    # bays (planar chords). Make sure the tangent runs so that N points outwards
    Y_POD = 4.6
    for i in range(nb):
        a, b = Vector((*pts[i], 0)), Vector((*pts[i + 1], 0))
        T = (b - a).normalized()
        if T.cross(Z).dot(((a + b) / 2) - Vector((*c, 0))) < 0: a, b = b, a; T = -T
        w = (b - a).length; m = w / 2
        # storey above the podium: plain rusticated 4.6..7.2
        panel('mc-limestone', a, T, 0, w, Y_POD, Y_SC1, (), tint=(0.95, 0.9))
        rustication('mc-limestone', a, T, 0, w, Y_POD, Y_SC1)
        panel('mc-limestone', a, T, 0, w, Y_SC1T, Y_SC2, [dict(s=m, w=1.45, kind='rect', sill=9.0, top=12.4, depth=0.45, surround=(0.25, 0.1), mull=1, hood='cornice')], tint=(1.0, 0.88))
        panel('mc-limestone', a, T, 0, w, Y_SC2T, 19.4, [dict(s=m, w=1.5, kind='arch', sill=15.9, spring=17.9, depth=0.45, surround=(0.24, 0.1), key=True, mull=1)], tint=(1.0, 0.8))
        # pilasters at the bay joints
        if i > 0:
            oriented_box('mc-limestone', a, T, T.cross(Z), -0.45, 0.45, Y_SC1 + 0.6, 19.4, 0, 0.28, faces='lrf', lod='mass')
    path = pts if sign < 0 else pts
    # mouldings along the apse polygon (open path; ends die into the body face)
    pth = pts[:]
    # ensure outward = right side of travel
    t0 = Vector((pth[1][0] - pth[0][0], pth[1][1] - pth[0][1], 0))
    if Vector((t0.y, -t0.x, 0)).dot(Vector(((pth[0][0] + pth[1][0]) / 2 - c[0], (pth[0][1] + pth[1][1]) / 2 - c[1], 0))) < 0: pth = pth[::-1]
    string_course(pth, Y_SC1, closed=False, big=True)
    string_course(pth, Y_SC2, closed=False)
    main_cornice(pth, 19.4, closed=False, scale=0.75)
    # flat lead roof ring on top of the apse cornice + balustrade
    bal = offset_path(pth, 0.35, False)
    balustrade(bal, 20.67, closed=False, h=0.95)
    # half dome (ribbed), springs at 20.7 behind the balustrade
    Rd = R - 0.6; zs = 20.7; hd = 7.2
    prof = []
    for k in range(13):
        t = (math.pi / 2) * k / 12
        prof.append((Rd * math.cos(t), zs + 0.5 + hd * math.sin(t)))
    prof = [(Rd + 0.25, zs), (Rd + 0.25, zs + 0.5)] + prof
    face('mc-roof-lead', [(c[0] + (R - 0.05) * math.cos(t), c[1] + (R - 0.05) * math.sin(t), zs) for t in [a0 + math.pi * i / 16 for i in range(17)]], (0, 0, 1))
    lathe('mc-limestone-dome', c, prof, 24, a0, a0 + math.pi)
    # ribs: 7 meridians (bay joints)
    for i in range(1, nb):
        t = angs[i]
        rib = [(c[0] + (r + 0.05) * math.cos(t), c[1] + (r + 0.05) * math.sin(t)) for r, z in prof[2:]]
        zs_ = [z for r, z in prof[2:]]
        for k in range(len(rib) - 1):
            p0, p1 = Vector((*rib[k], zs_[k])), Vector((*rib[k + 1], zs_[k + 1]))
            tang = (p1 - p0).normalized(); side = tang.cross(Vector((math.cos(t), math.sin(t), 0))).normalized() * 0.18
            outw = Vector((math.cos(t), math.sin(t), 0)) * 0.0 + tang.cross(side).normalized() * -0.16
            if outw.dot(Vector((math.cos(t), math.sin(t), 0.3))) < 0: outw = -outw
            q = [p0 - side, p1 - side, p1 + side, p0 + side]
            qo = [x + outw for x in q]
            face('mc-limestone-dome', qo, outw, lod='mid')
            face('mc-limestone-dome', [q[0], q[1], qo[1], qo[0]], -side, lod='mid')
            face('mc-limestone-dome', [q[3], q[2], qo[2], qo[3]], side, lod='mid')
    # three round dormers (oculi) at the base of the half dome
    for t in (a0 + math.pi * 0.25, a0 + math.pi * 0.5, a0 + math.pi * 0.75):
        u = Vector((math.cos(t), math.sin(t), 0)); T = Vector((-u.y, u.x, 0))
        if T.cross(Z).dot(u) < 0: T = -T
        p = Vector((c[0], c[1], 0)) + u * (Rd - 0.3)
        oriented_box('mc-limestone', p, T, T.cross(Z), -0.9, 0.9, zs + 0.4, zs + 2.4, -1.2, 0.35, faces='lrft', lod='mass')
        o = dict(s=0, w=1.1, kind='round', cy=zs + 1.35, depth=0.3, surround=(0.14, 0.06))
        Pp = lambda s, y, d=0.0, p=p, T=T: p + T * s + Z * y + T.cross(Z) * (d + 0.351)
        face('mc-leaded', [Pp(0.55 * math.cos(TAU * k / 12), zs + 1.35 + 0.55 * math.sin(TAU * k / 12), 0.0) for k in range(12)], T.cross(Z), lod='mass')
        # hood (small curved cap)
        oriented_box('mc-limestone-dome', p, T, T.cross(Z), -1.0, 1.0, zs + 2.4, zs + 2.65, -1.3, 0.45, faces='lrftb', lod='mass')
    # the 5 m granite podium (OSM wedge) around the apse: arcaded loggia on its outer face, balustrade on top
    pod = PODIUM_S if sign < 0 else PODIUM_N
    podium(pod, Y_POD)
    # the apse wall below the podium roof is inside the podium; close the chord wall behind the half dome above the body
    # roof (between the apse ends and the attic)
    for t in (angs[0], angs[-1]):
        p = (c[0] + R * math.cos(t), c[1] + R * math.sin(t))

def podium(poly, h):
    """Low granite/limestone podium with an arcade on its long outer edges and a balustrade on top."""
    poly = poly_ccw(poly)
    n = len(poly)
    for i in range(n):
        a, b = Vector((*poly[i], 0)), Vector((*poly[(i + 1) % n], 0))
        T = (b - a); w = T.length; T = T.normalized()
        if w < 0.5: continue
        inner_edge = abs(T.cross(Z).dot(Vector((0, 0, 0)) - a)) < 0.5
        nar = int(w / 3.2)
        ops = []
        if nar >= 2 and w > 6:
            sp = w / nar
            ops = [dict(s=sp * (k + 0.5), w=min(1.9, sp * 0.55), kind='arch', sill=0.5, spring=2.9, depth=1.3, back='mc-recess', key=True, sillbox=False, rmat='mc-limestone') for k in range(nar)]
        panel('mc-limestone', a, T, 0, w, 0.45, h - 0.55, ops, tint=(0.92, 0.9))
        rustication('mc-limestone', a, T, 0, w, 0.45, h - 0.55, ops, course=0.62)
        oriented_box('mc-granite-rock', a, T, T.cross(Z), 0, w, 0, 0.45, -0.01, 0.2, faces='ft')
        panel('mc-limestone', a, T, 0, w, h - 0.55, h, (), tint=(0.85, 0.85))
    sweep('mc-limestone', poly, [(0, h - 0.05), (0.25, h - 0.05), (0.3, h + 0.15), (0, h + 0.2)], True)
    face('mc-roof-lead', [(p[0], p[1], h + 0.2) for p in poly], (0, 0, 1))
    balustrade(offset_path(poly, -0.3, True), h + 0.2, closed=True, h=0.95)

# ------------------------------------------------------------------------------------------------ drum, dome, lantern
def build_dome():
    c = (0.0, 0.0)
    # drum plinth 32.33 .. 34.0
    lathe('mc-limestone', c, [(14.6, 32.33), (14.6, 33.4), (14.35, 33.55), (14.35, 34.0), (13.0, 34.0)], 48, smooth=False)
    # 16 bays: planar wall panels at radius 12.9 with arched windows
    nb = 16; Rw = 12.9
    angs = [TAU * (i + 0.5) / nb for i in range(nb + 1)]
    for i in range(nb):
        a = Vector((Rw * math.cos(angs[i]), Rw * math.sin(angs[i]), 0)); b = Vector((Rw * math.cos(angs[i + 1]), Rw * math.sin(angs[i + 1]), 0))
        T = (b - a); w = T.length; T = T.normalized()
        if T.cross(Z).dot((a + b) / 2) < 0: a, b = b, a; T = -T
        ops = [dict(s=w / 2, w=2.05, kind='arch', sill=35.4, spring=39.5, depth=0.6, surround=(0.22, 0.08), key=True, mull=1, transom=True)]
        panel('mc-limestone', a, T, 0, w, 34.0, 42.0, ops, tint=(1.0, 0.78))
        # pier + paired columns at the bay start
        ang = angs[i] if T.dot(Vector((-math.sin(angs[i]), math.cos(angs[i]), 0))) > 0 else angs[i + 1]
    for i in range(nb):
        t = TAU * i / nb   # pier axis (between bays)
        u = Vector((math.cos(t), math.sin(t), 0)); tv = Vector((-u.y, u.x, 0))
        o = u * 12.9
        oriented_box('mc-limestone', o, tv, u, -1.2, 1.2, 34.0, 42.0, -0.2, 0.55, faces='lrf', lod='mass')   # pier
        for sgn in (-1, 1):
            p = u * 13.85 + tv * (sgn * 0.62)
            column('mc-limestone', (p.x, p.y), 0.38, 34.0, 42.0, segs=8, cap='corinthian', lod='mid')
    # entablature over the columns (ring), frieze, cornice
    lathe('mc-limestone', c, [(12.9, 42.0), (14.35, 42.0), (14.4, 42.45), (14.3, 42.5), (14.3, 43.0), (14.6, 43.1), (14.95, 43.3), (15.0, 43.6), (13.6, 43.6)], 48, smooth=False,
          tints=[0.8, 0.85, 0.9, 0.9, 1, 1, 1, 1, 1])
    # attic ring with panels 43.6 .. 45.0
    lathe('mc-limestone', c, [(13.45, 43.6), (13.45, 44.75), (13.6, 44.85), (13.6, 45.05), (13.15, 45.05), (13.15, 45.45), (12.9, 45.45), (12.9, 45.85), (12.7, 45.85)], 48, smooth=False)
    for i in range(32):
        t = TAU * (i + 0.5) / 32
        u = Vector((math.cos(t), math.sin(t), 0)); tv = Vector((-u.y, u.x, 0))
        oriented_box('mc-limestone', u * 13.45, tv, u, -0.4, 0.4, 43.7, 44.7, 0, 0.12, faces='lrftb', lod='fine')
    # outer dome: R 12.7 at 45.85 -> R 2.95 at 56.4 (Lam/BLC section), 48 segments, 16 rings
    R0, z0, zt = 12.7, 45.85, 56.4
    tmax = math.acos(2.95 / R0)
    prof = []
    for k in range(17):
        t = tmax * k / 16
        prof.append((R0 * math.cos(t), z0 + (zt - z0) * math.sin(t) / math.sin(tmax)))
    lathe('mc-limestone-dome', c, prof, 48)
    # 24 ribs
    for i in range(24):
        t = TAU * i / 24
        u = Vector((math.cos(t), math.sin(t), 0)); tv = Vector((-u.y, u.x, 0))
        for k in range(len(prof) - 1):
            (r0, h0), (r1, h1) = prof[k], prof[k + 1]
            p0 = u * r0 + Z * h0; p1 = u * r1 + Z * h1
            tang = (p1 - p0).normalized(); nrm = tang.cross(tv).normalized()
            if nrm.dot(u + Z * 0.2) < 0: nrm = -nrm
            w0 = 0.26 * (0.6 + 0.4 * r0 / R0); w1 = 0.26 * (0.6 + 0.4 * r1 / R0)
            q = [p0 - tv * w0, p1 - tv * w1, p1 + tv * w1, p0 + tv * w0]
            qo = [q[0] + nrm * 0.17, q[1] + nrm * 0.17, q[2] + nrm * 0.17, q[3] + nrm * 0.17]
            face('mc-limestone-dome', qo, nrm, lod='mid')
            face('mc-limestone-dome', [q[0], q[1], qo[1], qo[0]], -tv, lod='mid')
            face('mc-limestone-dome', [q[3], q[2], qo[2], qo[3]], tv, lod='mid')
    # two horizontal course bands on the dome
    for kk in (4, 9):
        r, h = prof[kk]
        lathe('mc-limestone-dome', c, [(r + 0.02, h - 0.12), (r + 0.14, h - 0.06), (r + 0.14, h + 0.08), (r - 0.05, h + 0.2)], 48, smooth=False, lod='fine')
    # ---- lantern
    lathe('mc-limestone', c, [(3.5, 56.1), (3.5, 56.9), (3.0, 56.9)], 24, smooth=False)
    nl = 8; Rl = 2.75
    for i in range(nl):
        a = Vector((Rl * math.cos(TAU * i / nl), Rl * math.sin(TAU * i / nl), 0)); b = Vector((Rl * math.cos(TAU * (i + 1) / nl), Rl * math.sin(TAU * (i + 1) / nl), 0))
        T = (b - a); w = T.length; T = T.normalized()
        if T.cross(Z).dot((a + b) / 2) < 0: a, b = b, a; T = -T
        ops = [dict(s=w / 2, w=1.25, kind='arch', sill=57.2, spring=59.9, depth=0.55, back=None, surround=(0.12, 0.06), key=False, sillbox=False)]
        panel('mc-limestone', a, T, 0, w, 56.9, 61.3, ops, tint=(1.0, 0.85))
    for i in range(nl):
        t = TAU * i / nl
        u = Vector((math.cos(t), math.sin(t), 0))
        p = u * 3.05
        column('mc-limestone', (p.x, p.y), 0.17, 56.9, 60.9, segs=8, cap='corinthian', lod='mass')
    # lit core (seen through the arches)
    lathe('mc-lantern-core', c, [(2.15, 56.9), (2.15, 61.3)], 16, smooth=True)
    face('mc-lantern-core', [(2.15 * math.cos(TAU * i / 16), 2.15 * math.sin(TAU * i / 16), 61.25) for i in range(16)], (0, 0, -1))
    lathe('mc-limestone', c, [(3.35, 61.3), (3.4, 61.75), (3.6, 61.9), (3.6, 62.15), (2.6, 62.2)], 24, smooth=False)
    # cupola + finial
    cup = [(2.6, 62.2)] + [(2.55 * math.cos(t), 62.3 + 2.3 * math.sin(t)) for t in [math.pi / 2 * k / 8 for k in range(1, 9)]]
    cup[-1] = (0.35, cup[-1][1])
    lathe('mc-limestone-dome', c, [(2.55, 62.2), (2.55, 62.3)] + [(max(0.35, 2.55 * math.cos(t)), 62.3 + 2.25 * math.sin(t)) for t in [math.pi / 2 * k / 8 for k in range(1, 8)]] + [(0.35, 64.55)], 24)
    lathe('mc-gilt', c, [(0.42, 64.55), (0.42, 64.8), (0.25, 64.95), (0.5, 65.35), (0.55, 65.6), (0.45, 65.9), (0.12, 66.1), (0.1, 67.5), (0.0, 68.3)], 12)

# ------------------------------------------------------------------------------------------------ 1975 portico
def build_portico():
    cu, R = -27.2, 10.9      # semicircle centre (u) and column radius; straight sides from the face (-18.9) to cu
    face_u = -H - 0.6
    # plan path of the column line (U shape, CCW seen from above, outward to the right)
    arc = [(cu + R * math.cos(math.pi / 2 + math.pi * k / 24), R * math.sin(math.pi / 2 + math.pi * k / 24)) for k in range(25)]
    path = [(face_u, R)] + arc + [(face_u, -R)]
    # steps: 4 risers around the U (outer edge at R + 2.2 .. R + 0.9)
    for k in range(4):
        rr = R + 2.1 - k * 0.42; zz = 0.22 * (k + 1)
        ring = [(face_u, rr)] + [(cu + rr * math.cos(math.pi / 2 + math.pi * j / 24), rr * math.sin(math.pi / 2 + math.pi * j / 24)) for j in range(25)] + [(face_u, -rr)]
        sweep('mc-granite-rock', ring, [(0, zz - 0.22), (0.0, zz)], closed=False, caps=False)
        poly = ring[:]  # top tread
        face('mc-granite-rock', [(p[0], p[1], zz) for p in poly_ccw(poly)], (0, 0, 1))
        sweep('mc-granite-rock', ring, [(0, 0.0), (0, zz - 0.22)], closed=False, caps=False) if k == 0 else None
    zf = 0.88
    # columns: 11 on the half circle + 2 on each straight side
    cols = [(cu + R * math.cos(math.pi / 2 + math.pi * k / 10), R * math.sin(math.pi / 2 + math.pi * k / 10)) for k in range(11)]
    for s in (1, -1):
        for uu in (face_u - 2.6, cu + 0.2 - 0.0 + (face_u - cu) * 0.0 - 2.9 * 0 + (-0.0)):
            pass
    cols += [(face_u - 3.0, R), (face_u - 3.0, -R)]
    zc = 13.0
    for p in cols:
        column('mc-granite-polished', p, 0.78, zf, zc, segs=12, cap='corinthian', lod='mass')
        if not CUR['coarse']: FIX.append(dict(k='col', p=[p[0], p[1], zf], c=[cu, 0.0], r=0.78, top=zc))
    # entablature on the U: architrave + frieze + cornice (outer side), soffit inside, roof
    ent_out = offset_path(path, 0.95, False)
    ent_in = offset_path(path, -0.95, False)
    sweep('mc-limestone', ent_out, [(0, zc), (0.05, zc), (0.05, zc + 0.55), (0.12, zc + 0.62), (0.12, zc + 1.45), (0.3, zc + 1.6), (0.75, zc + 1.8), (0.8, zc + 2.15), (0.0, zc + 2.2)], closed=False, caps=False)
    # inner face of the entablature (toward the facade)
    sweep('mc-limestone', ent_in[::-1], [(0, zc), (0, zc + 2.2)], closed=False, caps=False)
    # soffit between ent_out and the facade, with coffers: underside at zc, made as a grid of coffered cells
    # outer ring soffit under the entablature beam
    for i in range(len(path) - 1):
        a, b = ent_out[i], ent_out[i + 1]; c_, d = ent_in[i + 1], ent_in[i]
        face('mc-limestone', [(a[0], a[1], zc), (b[0], b[1], zc), (c_[0], c_[1], zc), (d[0], d[1], zc)], (0, 0, -1), tints=[0.85] * 4)
    # coffered ceiling inside the U (cells 1.7 m)
    zs = zc + 0.35
    inside = ent_in
    cell = 1.75
    umin = min(p[0] for p in inside); umax = face_u
    import itertools
    def inside_u(x, y):
        # point within the inner path region (U)?
        if x > face_u - 0.05: return False
        if x >= cu: return abs(y) < R - 0.95
        return math.hypot(x - cu, y) < R - 0.95
    nu = int((umax - umin) / cell) + 1; nv = int(2 * R / cell) + 1
    face('mc-limestone', [(face_u, R - 0.95, zs + 0.45), (face_u, -(R - 0.95), zs + 0.45), (cu - (R - 0.95), -(R - 0.95), zs + 0.45), (cu - (R - 0.95), R - 0.95, zs + 0.45)], (0, 0, -1), tints=[0.7] * 4)
    for iu in range(nu):
        for iv in range(nv):
            x0 = umax - (iu + 1) * cell; y0 = -nv * cell / 2 + iv * cell
            corners = [(x0, y0), (x0 + cell, y0), (x0 + cell, y0 + cell), (x0, y0 + cell)]
            if not all(inside_u(*p) for p in corners): continue
            # rib grid at zc .. zs (beams), coffer recess to zs+0.45
            g = 0.22
            inner_ = [(x0 + g, y0 + g), (x0 + cell - g, y0 + g), (x0 + cell - g, y0 + cell - g), (x0 + g, y0 + cell - g)]
            # beam underside ring (4 quads)
            for k in range(4):
                a, b = corners[k], corners[(k + 1) % 4]; ai, bi = inner_[k], inner_[(k + 1) % 4]
                face('mc-limestone', [(a[0], a[1], zs), (b[0], b[1], zs), (bi[0], bi[1], zs), (ai[0], ai[1], zs)], (0, 0, -1), tints=[0.8] * 4)
                # coffer sides (sloped)
                aj, bj = ((ai[0] + (x0 + cell / 2)) / 2 * 0 + ai[0], ai[1]), (bi[0], bi[1])
                cxm, cym = x0 + cell / 2, y0 + cell / 2
                ai2 = (ai[0] + (cxm - ai[0]) * 0.18, ai[1] + (cym - ai[1]) * 0.18); bi2 = (bi[0] + (cxm - bi[0]) * 0.18, bi[1] + (cym - bi[1]) * 0.18)
                face('mc-limestone', [(ai[0], ai[1], zs), (bi[0], bi[1], zs), (bi2[0], bi2[1], zs + 0.42), (ai2[0], ai2[1], zs + 0.42)], (cxm - (ai[0] + bi[0]) / 2, cym - (ai[1] + bi[1]) / 2, -0.6), tints=[0.75] * 4, lod='fine')
            # the beam grid sits below the deck: close it with the deck at zs+0.45 (already) and drop faces zc..zs at the
            # cell edges are omitted (the deck reads as a coffered slab)
    # roof and balustrade on top of the entablature
    roofp = [(face_u, R + 0.95)] + ent_out[1:-1] + [(face_u, -(R + 0.95))]
    face('mc-roof-lead', [(p[0], p[1], zc + 2.2) for p in poly_ccw(roofp)], (0, 0, 1))
    balustrade(offset_path(path, 0.65, False), zc + 2.2, closed=False, h=1.1)
    # deck soffit band between the column line and the coffer field (flat)
    # portico floor
    face('mc-granite-rock', [(p[0], p[1], zf) for p in poly_ccw([(face_u, R + 0.9)] + offset_path(path, 0.9, False)[1:-1] + [(face_u, -(R + 0.9))])], (0, 0, 1))
    # coffer deck underside drop between zc and zs at the field's outer boundary: a vertical band
    sweep('mc-limestone', ent_in[::-1], [(0.0, zc), (0.0, zs)], closed=False, caps=False)

# ------------------------------------------------------------------------------------------------ annexes
def build_annexes():
    # SW annex block (OSM w240255429 part), 12 m
    box_poly = [(-18.25, -36.45), (-10.95, -36.45), (-10.95, -18.3), (-18.25, -18.3)]
    annex(box_poly, 12.0)
    # NW: connecting block + octagonal pavilion (BLC plan), 12.5 m
    annex([(-18.6, 18.3), (-10.95, 18.3), (-10.95, 26.0), (-18.6, 26.0)], 11.0)
    oc = (-14.4, 30.6); r = 5.0
    oct_ = circle(oc, r, 8, math.pi / 8)
    annex(oct_, 12.5, roof='pyramid')

def annex(poly, h, roof='flat'):
    poly = poly_ccw(poly); n = len(poly)
    for i in range(n):
        a, b = Vector((*poly[i], 0)), Vector((*poly[(i + 1) % n], 0))
        T = (b - a); w = T.length; T = T.normalized()
        nw = max(1, int(w / 3.3))
        sp = w / nw
        g = [dict(s=sp * (k + 0.5), w=1.2, kind='arch', sill=1.6, spring=3.4, depth=0.4, mull=0, key=True) for k in range(nw)] if w > 2.5 else []
        u = [dict(s=sp * (k + 0.5), w=1.3, kind='rect', sill=6.6, top=9.4, depth=0.4, surround=(0.2, 0.08), hood='cornice') for k in range(nw)] if w > 2.5 else []
        panel('mc-limestone', a, T, 0, w, 0.6, 5.2, g, tint=(0.95, 0.88))
        rustication('mc-limestone', a, T, 0, w, 0.6, 5.2, g)
        panel('mc-limestone', a, T, 0, w, 5.2, h - 1.2, u, tint=(1.0, 0.85))
        panel('mc-limestone', a, T, 0, w, h - 1.2, h, (), tint=(0.85, 0.8))
        oriented_box('mc-granite-rock', a, T, T.cross(Z), 0, w, 0, 0.6, -0.01, 0.2, faces='ft')
    string_course(poly, 5.2)
    main_cornice(poly, h - 0.3, scale=0.5)
    zt = h - 0.3 + 0.85
    if roof == 'flat':
        face('mc-roof-lead', [(p[0], p[1], zt) for p in poly], (0, 0, 1))
        balustrade(offset_path(poly, -0.25, True), zt, closed=True, h=0.9)
    else:
        c = (sum(p[0] for p in poly) / n, sum(p[1] for p in poly) / n)
        for i in range(n):
            a, b = poly[i], poly[(i + 1) % n]
            face('mc-roof-lead', [(a[0], a[1], zt), (b[0], b[1], zt), (c[0], c[1], zt + 3.0)], ((a[0] + b[0]) / 2 - c[0], (a[1] + b[1]) / 2 - c[1], 1.5))
        lathe('mc-gilt', c, [(0.15, zt + 2.9), (0.2, zt + 3.2), (0.0, zt + 3.6)], 8)

# ------------------------------------------------------------------------------------------------ 1894 church (granite)
def gwall(a, b, y0, y1, ops=(), tint=(0.95, 0.9)):
    a, b = Vector((*a, 0)), Vector((*b, 0))
    T = (b - a); w = T.length; T = T.normalized()
    for o in ops:
        o.setdefault('rmat', 'mc-granite-rock'); o.setdefault('tmat', 'mc-granite-rock')
    panel('mc-granite-rock', a, T, 0, w, y0, y1, ops, tint=tint)
    return a, T, w

def granite_band(path, y, closed=True):
    sweep('mc-granite-rock', path, [(0, y), (0.22, y), (0.22, y + 0.28), (0, y + 0.34)], closed)

def build_original():
    # plan polygons (local, from OSM w240255396 / w240255436 / w240255489 / w240255483 / w240255425)
    main = [(21.25, -12.25), (29.25, -12.25), (32.95, -10.05), (34.35, -9.25), (36.75, -7.95), (36.65, 7.15),
            (34.75, 8.35), (33.45, 9.15), (29.15, 11.95), (21.25, 11.95)]
    main = poly_ccw(main)
    EAVE = 15.0
    # walls with Romanesque windows: each edge
    n = len(main)
    for i in range(n):
        a, b = main[i], main[(i + 1) % n]
        w = math.hypot(b[0] - a[0], b[1] - a[1])
        if abs(a[0] - 21.25) < 0.01 and abs(b[0] - 21.25) < 0.01: continue   # against the connector
        ops = []
        is_gable = abs(a[1] - b[1]) < 0.01 and w > 7   # the SSE / NNW auditorium gables (rose windows)
        if is_gable:
            # lower: 3 arched windows; then a row of 5 small arcaded lights under the rose
            ops = [dict(s=w * f, w=1.3, kind='arch', sill=1.8, spring=4.0, depth=0.5, mull=1, key=False, sillbox=True) for f in (0.2, 0.5, 0.8)]
            gwall(a, b, 0.0, 5.6, ops)
            lights = [dict(s=w * (0.5 + (k - 2) * 0.13), w=0.7, kind='arch', sill=6.2, spring=7.6, depth=0.35, sillbox=False) for k in range(5)]
            gwall(a, b, 5.6, 8.4, lights)
            rose_o = dict(s=w / 2, w=4.4, kind='round', cy=11.2, depth=0.5, surround=(0.42, 0.14), tracery=True, spokes=12)
            gwall(a, b, 8.4, EAVE, [rose_o])
        elif w > 3:
            nw = max(1, int(w / 3.0)); sp = w / nw
            ops = [dict(s=sp * (k + 0.5), w=1.1, kind='arch', sill=2.0, spring=4.4, depth=0.45, mull=0) for k in range(nw)]
            gwall(a, b, 0.0, 6.0, ops)
            ops2 = [dict(s=sp * (k + 0.5), w=1.25, kind='arch', sill=7.6, spring=11.2, depth=0.45, mull=1, transom=True) for k in range(nw)]
            gwall(a, b, 6.0, EAVE - 0.7, ops2)
            gwall(a, b, EAVE - 0.7, EAVE, (), tint=(0.85, 0.8))
        else:
            gwall(a, b, 0.0, EAVE, ())
    granite_band(main, 6.0, True)
    sweep('mc-granite-rock', main, [(0, EAVE - 0.1), (0.35, EAVE - 0.05), (0.45, EAVE + 0.25), (0.0, EAVE + 0.3)], True)
    # hipped roof over the whole polygon (ridge along u), cross gables over the auditorium (ridge along v)
    hip_roof(main, EAVE + 0.3, ((24.6, 0.0), (31.2, -0.1)), 20.6, 'mc-slate')
    gab = [(21.25, -12.6), (29.25, -12.6), (29.25, 12.3), (21.25, 12.3)]
    gable_roof(gab, EAVE + 0.3, 21.6, axis='v', mat='mc-slate', walls='mc-granite-rock')
    # connector against the Extension: u 18.7 .. 21.25, gabled (ridge along v at 23.0)
    con = [(18.3, -12.25), (21.25, -12.25), (21.25, 11.95), (18.3, 11.95)]
    for a, b in ((con[0], con[1]), (con[2], con[3])):
        gwall(a, b, 0, 19.4, [dict(s=1.3, w=0.9, kind='arch', sill=12.0, spring=14.2, depth=0.4)])
    gable_roof([(18.4, -12.45), (21.45, -12.45), (21.45, 12.15), (18.4, 12.15)], 19.4, 21.3, axis='v', mat='mc-slate', walls='mc-granite-rock')
    # buttress turrets at the chamfer corners (OSM 15 m bits)
    for c in ((33.95, 8.6), (33.6, -8.6)):
        lathe('mc-granite-rock', c, [(0.85, 0), (0.85, 15.6)], 8, smooth=False)
        lathe('mc-slate', c, [(1.0, 15.6), (0.0, 18.4)], 8, smooth=False)
    # lean-tos at the tower foot (OSM 5 m skillions)
    for poly in ([(36.65, -4.15), (36.75, -7.95), (43.65, -4.15)], [(36.65, 2.95), (36.65, 7.15), (43.55, 3.05)]):
        prism('mc-granite-rock', poly, 0, 4.4, top=False)
        cc = (sum(p[0] for p in poly) / 3, sum(p[1] for p in poly) / 3)
        face('mc-slate', [(p[0], p[1], 4.4 + (0.9 if abs(p[1]) < 4.2 else 0)) for p in poly], (0, 0, 1))
    build_tower()

def hip_roof(poly, ze, ridge, zr, mat):
    """Hip roof over a convex polygon: each eave vertex rises to the nearer ridge end."""
    poly = poly_ccw(poly); n = len(poly)
    A, B = ridge
    ax, ay = B[0] - A[0], B[1] - A[1]; L2 = ax * ax + ay * ay
    def end(p):
        t = ((p[0] - A[0]) * ax + (p[1] - A[1]) * ay) / L2
        return A if t < 0.5 else B
    ov = 0.45
    eav = offset_path(poly, ov, True)
    for i in range(n):
        p, q = eav[i], eav[(i + 1) % n]
        rp, rq = end(poly[i]), end(poly[(i + 1) % n])
        mx, my = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2
        hint = (mx - (A[0] + B[0]) / 2, my - (A[1] + B[1]) / 2, 2.0)
        if rp == rq:
            face(mat, [(p[0], p[1], ze), (q[0], q[1], ze), (rp[0], rp[1], zr)], hint)
        else:
            face(mat, [(p[0], p[1], ze), (q[0], q[1], ze), (rq[0], rq[1], zr), (rp[0], rp[1], zr)], hint)
    # soffit ring under the overhang
    for i in range(n):
        p, q = poly[i], poly[(i + 1) % n]; pe, qe = eav[i], eav[(i + 1) % n]
        face(mat, [(p[0], p[1], ze), (q[0], q[1], ze), (qe[0], qe[1], ze), (pe[0], pe[1], ze)], (0, 0, -1), tints=[0.7] * 4)

def gable_roof(rect, ze, zr, axis='v', mat='mc-slate', walls=None, ov=0.4):
    """Gable roof over an axis rectangle (local u/v); ridge along `axis`; gable-end walls filled with `walls`."""
    u0, u1 = min(p[0] for p in rect), max(p[0] for p in rect); v0, v1 = min(p[1] for p in rect), max(p[1] for p in rect)
    if axis == 'v':
        um = (u0 + u1) / 2
        for sgn, ue in ((-1, u0 - ov), (1, u1 + ov)):
            face(mat, [(ue, v0 - ov, ze - 0.25), (ue, v1 + ov, ze - 0.25), (um, v1 + ov, zr), (um, v0 - ov, zr)], (sgn, 0, 1.0))
            face(mat, [(ue, v0 - ov, ze - 0.25), (ue, v1 + ov, ze - 0.25), (ue + sgn * -0.0, v1 + ov, ze - 0.45), (ue, v0 - ov, ze - 0.45)], (sgn, 0, 0))
        if walls:
            for v, s in ((v0, -1), (v1, 1)):
                face(walls, [(u0, v, ze), (u1, v, ze), (um, v, zr - 0.2)], (0, s, 0), tints=[0.95, 0.95, 0.9])
                # barge boards / verge stones
                for ue, sg in ((u0 - ov, -1), (u1 + ov, 1)):
                    a = Vector((ue, v + s * ov, ze - 0.25)); b = Vector((um, v + s * ov, zr))
                    face('mc-granite-rock', [a, b, b + Vector((0, 0, 0.35)), a + Vector((0, 0, 0.35))], (0, s, 0))
                    face('mc-granite-rock', [a + Vector((0, -s * 0.5, 0.35)), b + Vector((0, -s * 0.5, 0.35)), b + Vector((0, 0, 0.35)), a + Vector((0, 0, 0.35))], (sg * 0.6, 0, 1))
    else:
        vm = (v0 + v1) / 2
        for sgn, ve in ((-1, v0 - ov), (1, v1 + ov)):
            face(mat, [(u0 - ov, ve, ze - 0.25), (u1 + ov, ve, ze - 0.25), (u1 + ov, vm, zr), (u0 - ov, vm, zr)], (0, sgn, 1.0))

def build_tower():
    tc = (40.15, -0.55); hw = 3.55
    sq = [(tc[0] - hw, tc[1] - hw), (tc[0] + hw, tc[1] - hw), (tc[0] + hw, tc[1] + hw), (tc[0] - hw, tc[1] + hw)]
    # stair turret (round, on the east face), R 3.1, 12 m, conical cap
    trc = (43.85, -0.55)
    lathe('mc-granite-rock', trc, [(3.25, 0), (3.25, 0.7), (3.1, 0.8), (3.1, 11.4)], 20, smooth=True)
    for k in range(6):   # slit windows
        t = -math.pi / 2 + math.pi * (k + 0.5) / 6
        u = Vector((math.cos(t), math.sin(t), 0))
        p = Vector((*trc, 0)) + u * 3.12
        oriented_box('mc-leaded', p, Vector((-u.y, u.x, 0)), u, -0.22, 0.22, 3.0 + (k % 3) * 2.6, 4.6 + (k % 3) * 2.6, -0.1, 0.02, faces='f')
    sweep('mc-granite-rock', circle(trc, 3.1, 20), [(0, 11.4), (0.3, 11.5), (0.3, 11.85), (0, 11.9)], True)
    lathe('mc-slate', trc, [(3.55, 11.85), (2.9, 12.6), (0.0, 16.2)], 20, smooth=True)
    lathe('mc-gilt', trc, [(0.08, 16.1), (0.12, 16.5), (0.0, 17.0)], 6)
    # shaft 0..19.6 with windows; belfry 19.6..25 with three arches per face
    for i in range(4):
        a, b = sq[i], sq[(i + 1) % 4]
        A_, T, w = gwall(a, b, 0.0, 8.6, [dict(s=w2, w=1.0, kind='arch', sill=3.8, spring=5.9, depth=0.5) for w2 in [3.55]] if i != 1 else [], tint=(0.95, 0.92))
        gwall(a, b, 8.6, 19.6, [dict(s=3.55, w=0.9, kind='arch', sill=12.0, spring=14.6, depth=0.5, mull=0)], tint=(0.95, 0.85))
        bel = [dict(s=3.55 + k * 1.85, w=1.3, kind='arch', sill=20.3, spring=23.0, depth=1.6, back='mc-belfry', rmat='mc-granite-rock', sillbox=False) for k in (-1, 0, 1)]
        gwall(a, b, 19.6, 25.0, bel, tint=(1.0, 0.85))
        for k in (-0.5, 0.5):
            p = Vector((*a, 0)) + T * (3.55 + k * 1.85) + T.cross(Z) * -0.25
            column('mc-granite-rock', (p.x, p.y), 0.17, 20.3, 23.0, segs=8, cap='tuscan', lod='mid', base=True)
    granite_band(sq, 8.6); granite_band(sq, 19.6)
    sweep('mc-granite-rock', sq, [(0, 0.0), (0.3, 0.0), (0.3, 0.9), (0, 1.1)], True)
    # corbel table + cornice 25..26.3
    sweep('mc-granite-rock', sq, [(0, 25.0), (0.2, 25.0), (0.25, 25.4), (0.45, 25.6), (0.5, 26.1), (0.0, 26.3)], True)
    for i in range(4):
        a, b = Vector((*sq[i], 0)), Vector((*sq[(i + 1) % 4], 0)); T = (b - a).normalized(); N = T.cross(Z)
        for k in range(9):
            s = 0.4 + k * (7.1 - 0.8) / 8
            oriented_box('mc-granite-rock', a, T, N, s - 0.14, s + 0.14, 24.55, 25.0, 0, 0.22, faces='lrfb', lod='fine')
    # spire: square pyramid with a bell-cast eave, 26.3 -> 38.4
    e = offset_path(sq, 0.35, True); ap = (tc[0], tc[1], 38.4)
    mid = offset_path(sq, -0.7, True)
    for i in range(4):
        p, q = e[i], e[(i + 1) % 4]; pm, qm = mid[i], mid[(i + 1) % 4]
        h = ((p[0] + q[0]) / 2 - tc[0], (p[1] + q[1]) / 2 - tc[1], 1.0)
        face('mc-slate', [(p[0], p[1], 26.25), (q[0], q[1], 26.25), (qm[0], qm[1], 28.2), (pm[0], pm[1], 28.2)], h)
        face('mc-slate', [(pm[0], pm[1], 28.2), (qm[0], qm[1], 28.2), ap], h)
    lathe('mc-gilt', tc, [(0.09, 38.2), (0.13, 38.7), (0.0, 39.4)], 6)
    # lucarnes (gabled dormers) on the spire faces
    for i in range(4):
        a, b = Vector((*sq[i], 0)), Vector((*sq[(i + 1) % 4], 0)); T = (b - a).normalized(); N = T.cross(Z)
        m = (a + b) / 2 - N * 0.9
        oriented_box('mc-granite-rock', m, T, N, -0.55, 0.55, 28.3, 29.8, -0.8, 0.0, faces='lrf')
        oriented_box('mc-recess', m, T, N, -0.3, 0.3, 28.6, 29.5, -0.8, 0.02, faces='f')
        P = lambda s, y, d: m + T * s + Z * y + N * d
        face('mc-slate', [P(-0.7, 29.75, 0.15), P(0, 30.6, 0.15), P(0, 30.6, -1.2), P(-0.7, 29.75, -1.2)], Z - T)
        face('mc-slate', [P(0.7, 29.75, 0.15), P(0, 30.6, 0.15), P(0, 30.6, -1.2), P(0.7, 29.75, -1.2)], Z + T)
        face('mc-granite-rock', [P(-0.55, 29.8, 0.0), P(0.55, 29.8, 0.0), P(0, 30.5, 0.0)], N)
    # corner turrets (round, with conical caps)
    for p in sq:
        q = (p[0] + (0.25 if p[0] > tc[0] else -0.25), p[1] + (0.25 if p[1] > tc[1] else -0.25))
        lathe('mc-granite-rock', q, [(0.62, 24.2), (0.75, 24.6), (0.75, 27.4), (0.85, 27.6)], 10, smooth=True)
        for k in range(4):   # tiny arched lights
            t = TAU * k / 4 + math.pi / 4
        lathe('mc-slate', q, [(0.9, 27.6), (0.0, 30.4)], 10, smooth=True)
        lathe('mc-gilt', q, [(0.05, 30.3), (0.07, 30.6), (0.0, 30.9)], 5)

# ------------------------------------------------------------------------------------------------ podium polygons (OSM)
PODIUM_S = [(-10.95, -18.3), (18.35, -18.3), (18.35, -19.75), (-10.95, -36.45)]
PODIUM_N = [(-10.95, 18.3), (-10.95, 35.75), (18.25, 18.3)]

# ================================================================================================ run
def build():
    def tally():
        return {k: sum(len(B.f) for (l, m), B in STORE.items() if l == k) for k in ('mass', 'mid', 'fine', 'far')}
    prev = tally()
    for name, fn in (('extension', build_extension), ('apses', lambda: (build_apse(-1), build_apse(1))), ('dome', build_dome),
                     ('portico', build_portico), ('annexes', build_annexes), ('original', build_original)):
        fn(); now = tally()
        print('[mc] part %-10s' % name, {k: now[k] - prev[k] for k in now}); prev = now
    CUR['coarse'] = True
    for fn in (build_extension, lambda: (build_apse(-1), build_apse(1)), build_dome, build_portico, build_annexes, build_original):
        fn()
    CUR['coarse'] = False
    print('[mc] far (LOD2) set', tally()['far'])

def to_blender(out, lods):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for name in MATS: make_material(name)
    col = bpy.data.collections.new('mother-church'); bpy.context.scene.collection.children.link(col)
    total = 0; report = []
    for (lod, mat), B in sorted(STORE.items()):
        if not B.f or lod not in lods: continue
        me = bpy.data.meshes.new(f'mc_{lod}_{mat}')
        me.from_pydata([tuple(v) for v in B.v], [], B.f)
        me.update()
        # weld coincident verts (keeps per-corner attributes), smooth by angle
        bm = bmesh.new(); bm.from_mesh(me)
        uvl = bm.loops.layers.uv.new('UVMap')
        coll = bm.loops.layers.color.new('Col')
        for f in bm.faces:
            for lp in f.loops:
                i = lp.vert.index
                lp[uvl].uv = B.uv[i]
                t = B.col[i]
                lp[coll] = (t, t, t, 1.0)
            f.smooth = True
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
        bm.to_mesh(me); bm.free()
        try: me.set_sharp_from_angle(angle=math.radians(38))
        except Exception: pass
        me.materials.append(bpy.data.materials[mat])
        ob = bpy.data.objects.new(f'mc_{lod}_{mat}', me)
        ob.rotation_euler = (0, 0, ROT)
        ob.location = (GO[0], -GO[1], 0.0)
        ob['neuLod'] = lod
        col.objects.link(ob)
        nt = len(me.polygons)
        total += nt; report.append((lod, mat, nt))
    for r in report: print(f'[mc] {r[0]:6s} {r[1]:22s} {r[2]:7d} tris')
    print(f'[mc] total {total} tris; mass {sum(r[2] for r in report if r[0] == "mass")}')
    # apply the transform so the GLB vertices are in world space (as the other building GLBs)
    for ob in col.objects:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = col.objects[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    import json
    bpy.context.scene['mc_fix'] = json.dumps(FIX)
    bpy.context.scene['mc_frame'] = json.dumps(dict(rot=ROT, loc=[GO[0], -GO[1]]))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=out, compress=True)
    print('[mc] wrote', out)

build()
to_blender(OUT, ('mass', 'mid', 'fine'))
# LOD2 (far) set: its own .blend / GLB, so its AO bake does not see the coincident full-detail surfaces
to_blender(OUT.replace('.blend', '-far.blend'), ('far',))
