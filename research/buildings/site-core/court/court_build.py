"""Headless: build assets/blender/core/site-sculpture-court.blend from src/world/b/core/_site/court-plan.json.
blender -b --python research/buildings/site-core/court/court_build.py
Game coords (x east, z south, y up) -> Blender (x, -z, y)."""
import bpy, bmesh, json, math, random, sys
sys.path.append("/usr/local/lib/python3.13/site-packages")
import numpy as np
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

import os
REPO = os.environ.get('NEU_REPO') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../..'))   # area 1: the checkout the script lives in
P = json.load(open(REPO + '/src/world/b/core/_site/court-plan.json'))
OUT = REPO + '/assets/blender/core/site-sculpture-court.blend'
SRC = REPO + '/assets/blender/core/site-core-paths.blend'
DY = P['DY']
rnd = random.Random(11)

bpy.ops.wm.read_factory_settings(use_empty=True)
# ------------------------------------------------------------------ materials
with bpy.data.libraries.load(SRC, link=False) as (src, dst):
    dst.materials = ['site-brick-pave', 'site-asphalt-walk', 'stone:#b3b0a8:1.5:0.35:0.8:null']
MB, MA, MG = [bpy.data.materials[n] for n in ('site-brick-pave', 'site-asphalt-walk', 'stone:#b3b0a8:1.5:0.35:0.8:null')]

def srgb2lin(c):
    c = c / 255.0 if c > 1 else c
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def hexcol(h):
    h = h.lstrip('#'); return tuple(srgb2lin(int(h[i:i + 2], 16)) for i in (0, 2, 4)) + (1.0,)

def vcol(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)) + (1.0,)   # bmesh byte colours take sRGB
def mat_vc(name, met, rough, tex=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = nt.nodes['Principled BSDF']; b.inputs['Metallic'].default_value = met; b.inputs['Roughness'].default_value = rough
    ca = nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name = 'Col'
    if tex is None:
        nt.links.new(ca.outputs['Color'], b.inputs['Base Color'])
    else:
        ti = nt.nodes.new('ShaderNodeTexImage'); ti.image = tex
        mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1.0
        nt.links.new(ti.outputs['Color'], mx.inputs['A']); nt.links.new(ca.outputs['Color'], mx.inputs['B'])
        nt.links.new(mx.outputs['Result'], b.inputs['Base Color'])
    return m
# speckle texture (neutral, mean ~0.85) for the tinted ground / planting / concrete material
N = 256
g = np.random.default_rng(5)
base = 0.95 + 0.06 * g.standard_normal((N, N))
for k in (4, 16):
    lo = g.standard_normal((N // k, N // k)); base += 0.05 * np.kron(lo, np.ones((k, k)))
base = np.clip(base, 0.55, 1.0)
img = bpy.data.images.new('court_speckle', N, N, alpha=False)
px = np.dstack([base, base, base, np.ones_like(base)]).astype(np.float32)
img.pixels.foreach_set(px.ravel()); img.pack()
MT = mat_vc('court-tint', 0.0, 0.92, img)
MV = mat_vc('court-vc', 0.0, 0.7)
# round 8: coarse shredded-bark mulch texture (1 m tile on the world UVs): dark brown chips, varied tones, dark gaps
NB = 512; gb = np.random.default_rng(23)
bk_ = np.zeros((NB, NB, 3), np.float32) + np.array([0.13, 0.09, 0.065], np.float32)   # shadowed gaps between chips
yy, xx = np.mgrid[0:NB, 0:NB]
for _ in range(4000):   # elongated chips 1.5-5 cm (8-26 px), random orientation, wrap-around
    cx, cy = gb.uniform(0, NB, 2); L = gb.uniform(8, 26); Wd = L * gb.uniform(0.25, 0.5); a = gb.uniform(0, np.pi)
    tone = np.array([0.36, 0.25, 0.17]) * gb.uniform(0.55, 1.35) + gb.normal(0, 0.015, 3)
    if gb.random() < 0.12: tone = np.array([0.52, 0.40, 0.30]) * gb.uniform(0.8, 1.1)    # a few pale weathered chips
    x0, x1, y0, y1 = int(cx - L) - 1, int(cx + L) + 2, int(cy - L) - 1, int(cy + L) + 2
    sx_ = np.arange(x0, x1) % NB; sy_ = np.arange(y0, y1) % NB
    dx = np.arange(x0, x1)[None, :] - cx; dy = np.arange(y0, y1)[:, None] - cy
    u = dx * np.cos(a) + dy * np.sin(a); v = -dx * np.sin(a) + dy * np.cos(a)
    m = (u / L) ** 2 + (v / Wd) ** 2 < 0.25
    shade = (0.85 + 0.3 * (v / Wd))[..., None]                       # a little relief across each chip
    patch = bk_[np.ix_(sy_, sx_)]; patch[m] = np.clip(tone * shade[m], 0, 1); bk_[np.ix_(sy_, sx_)] = patch
bimg = bpy.data.images.new('court_barkmulch', NB, NB, alpha=False)
bimg.pixels.foreach_set(np.dstack([bk_, np.ones((NB, NB), np.float32)]).astype(np.float32).ravel()); bimg.pack()
MMU = mat_vc('court-mulch', 0.0, 1.0, bimg)   # bed mulch: own mesh so the JS can turn off its shadow casting
MMU15 = mat_vc('court-mulch-i15', 0.0, 1.0, bimg)   # island 15 alone: receive-shadow acne grid there (JS turns its receiving off)
MM = mat_vc('court-metal', 0.75, 0.35)
ML = bpy.data.materials.new('lamp-court'); ML.use_nodes = True
lb = ML.node_tree.nodes['Principled BSDF']; lb.inputs['Base Color'].default_value = hexcol('#f6efdc'); lb.inputs['Emission Color'].default_value = hexcol('#ffd9a0'); lb.inputs['Emission Strength'].default_value = 1.0; lb.inputs['Roughness'].default_value = 0.3
simg = bpy.data.images.load(REPO + '/research/buildings/site-core/court/court_signs.png'); simg.pack()
MS = bpy.data.materials.new('court-signs'); MS.use_nodes = True
sb = MS.node_tree.nodes['Principled BSDF']; st = MS.node_tree.nodes.new('ShaderNodeTexImage'); st.image = simg
MS.node_tree.links.new(st.outputs['Color'], sb.inputs['Base Color']); sb.inputs['Roughness'].default_value = 0.8

# ------------------------------------------------------------------ mesh buckets
class Bucket:
    def __init__(s, name, mat, uvmode='world'):
        s.name, s.mat, s.uvmode = name, mat, uvmode
        s.bm = bmesh.new(); s.col = s.bm.loops.layers.color.new('Col'); s.uv = s.bm.loops.layers.uv.new('UVMap')
    def face(s, vs, col, uvs=None):
        bv = [s.bm.verts.new(v) for v in vs]
        try: f = s.bm.faces.new(bv)
        except ValueError: return None
        for i, l in enumerate(f.loops):
            l[s.col] = col
            if uvs is not None: l[s.uv].uv = uvs[i]
            elif s.uvmode == 'world':
                co = l.vert.co
                # walls: use the horizontal run + height
                l[s.uv].uv = (co.x, 1 - co.y)
        return f
    def finish(s, coll):
        bmesh.ops.remove_doubles(s.bm, verts=s.bm.verts, dist=0.0005)
        me = bpy.data.meshes.new(s.name); s.bm.to_mesh(me); me.materials.append(s.mat)
        ob = bpy.data.objects.new(s.name, me); coll.objects.link(ob)
        if me.color_attributes:
            me.color_attributes.active_color = me.color_attributes['Col']; me.color_attributes.render_color_index = me.color_attributes.find('Col')
        return ob

BK = {k: Bucket('site-sculpture-court:' + k, m) for k, m in (('brick', MB), ('asphalt', MA), ('tint', MT), ('vc', MV), ('mulch', MMU), ('mulch15', MMU15), ('metal', MM), ('lamp', ML), ('signs', MS))}
# round 12: the treekit leaf layer (season system) adds a 13th material; to stay at 12 the granite curbs / plinths go into the
# tint bucket with a granite vertex colour instead of the shared textured stone material
class _Recol:
    def __init__(s, b, col): s.b, s.c = b, col
    def face(s, vs, col, uvs=None): return s.b.face(vs, s.c if col == WHITE else col, uvs)
    def finish(s, coll): return None
BK['granite'] = _Recol(BK['tint'], vcol('#a9a69e'))
W = lambda x, z, y: Vector((x, -z, y))
WHITE = (1, 1, 1, 1)

def tris_of(rings):
    """rings: list of [ [x,z],... ] (outer first, holes after) -> list of triangles (each 3 [x,z])"""
    loops = [[Vector((p[0], p[1], 0)) for p in r] for r in rings]
    T = tessellate_polygon(loops)
    flat = [p for r in rings for p in r]
    return [(flat[a], flat[b], flat[c]) for a, b, c in T]
def area2(r): return sum(r[i][0] * r[(i + 1) % len(r)][1] - r[(i + 1) % len(r)][0] * r[i][1] for i in range(len(r))) / 2
def flat(bk, rings, y, col=WHITE):
    for a, b, c in tris_of(rings):
        va, vb, vc = W(a[0], a[1], y), W(b[0], b[1], y), W(c[0], c[1], y)
        n = (vb - va).cross(vc - va)
        bk.face([va, vb, vc] if n.z > 0 else [va, vc, vb], col)
def walls(bk, r, y0, y1, col=WHITE, outward=True, uvw=True):
    """vertical faces along closed ring r, normals outward (ring orientation-independent)"""
    s = 1 if area2(r) > 0 else -1     # game xz area>0 means clockwise in Blender(x,-z)? handle via normal check
    n = len(r); acc = 0.0
    for i in range(n):
        a, b = r[i], r[(i + 1) % n]
        L = math.dist(a, b)
        if L < 1e-4: continue
        vs = [W(a[0], a[1], y0), W(b[0], b[1], y0), W(b[0], b[1], y1), W(a[0], a[1], y1)]
        nrm = (vs[1] - vs[0]).cross(vs[3] - vs[0])
        # outward test: centroid side
        cx = sum(p[0] for p in r) / n; cz = sum(p[1] for p in r) / n
        mid = W((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0); cen = W(cx, cz, 0)
        out = (mid - cen); out.z = 0
        want_out = outward
        if (nrm.dot(out) > 0) != want_out: vs = vs[::-1]
        uvs = [(acc, y0), (acc + L, y0), (acc + L, y1), (acc, y1)] if vs[0] == W(a[0], a[1], y0) else [(acc, y1), (acc + L, y1), (acc + L, y0), (acc, y0)]
        bk.face(vs, col, uvs if uvw else None); acc += L
def slab(bk, poly, y0, y1, col=WHITE, sides=True):
    rings = [poly['o']] + poly.get('h', []) if isinstance(poly, dict) else [poly]
    flat(bk, rings, y1, col)
    if sides:
        walls(bk, rings[0], y0, y1, col, True)
        for h in rings[1:]: walls(bk, h, y0, y1, col, False)
def box(bk, cx, cz, y0, w, d, h, yaw=0.0, col=WHITE, uv=None, faces='all'):
    c, s = math.cos(yaw), math.sin(yaw)
    def P(u, v, y): return W(cx + u * c - v * s, cz + u * s + v * c, y)
    hw, hd = w / 2, d / 2
    v = [P(-hw, -hd, y0), P(hw, -hd, y0), P(hw, hd, y0), P(-hw, hd, y0), P(-hw, -hd, y0 + h), P(hw, -hd, y0 + h), P(hw, hd, y0 + h), P(-hw, hd, y0 + h)]
    F = {'bottom': (0, 1, 2, 3), 'top': (4, 7, 6, 5), 'f0': (0, 4, 5, 1), 'f1': (1, 5, 6, 2), 'f2': (2, 6, 7, 3), 'f3': (3, 7, 4, 0)}
    for k, q in F.items():
        if faces != 'all' and k not in faces: continue
        vs = [v[i] for i in q]
        nrm = (vs[1] - vs[0]).cross(vs[2] - vs[0]); ctr = sum(v, Vector()) / 8; fc = sum(vs, Vector()) / 4
        if nrm.dot(fc - ctr) < 0: vs = vs[::-1]
        bk.face(vs, col, uv[k] if (uv and k in uv) else None)
def cyl(bk, cx, cz, y0, r0, r1, h, seg=12, col=WHITE, top=True, bottom=False, sx=1.0):
    pts = [(math.cos(2 * math.pi * i / seg), math.sin(2 * math.pi * i / seg)) for i in range(seg)]
    for i in range(seg):
        a, b = pts[i], pts[(i + 1) % seg]
        vs = [W(cx + a[0] * r0 * sx, cz + a[1] * r0, y0), W(cx + b[0] * r0 * sx, cz + b[1] * r0, y0), W(cx + b[0] * r1 * sx, cz + b[1] * r1, y0 + h), W(cx + a[0] * r1 * sx, cz + a[1] * r1, y0 + h)]
        nrm = (vs[1] - vs[0]).cross(vs[3] - vs[0]); out = W(cx + (a[0] + b[0]) / 2, cz + (a[1] + b[1]) / 2, 0) - W(cx, cz, 0); out.z = 0
        if nrm.dot(out) < 0: vs = vs[::-1]
        bk.face(vs, col)
    if top and r1 > 0:
        vs = [W(cx + p[0] * r1 * sx, cz + p[1] * r1, y0 + h) for p in pts]
        if ((vs[1] - vs[0]).cross(vs[2] - vs[0])).z < 0: vs = vs[::-1]
        bk.face(vs, col)
    if bottom:
        vs = [W(cx + p[0] * r0 * sx, cz + p[1] * r0, y0) for p in pts]
        if ((vs[1] - vs[0]).cross(vs[2] - vs[0])).z > 0: vs = vs[::-1]
        bk.face(vs, col)
def sphere(bk, cx, cz, cy, r, seg=12, rings=8, col=WHITE, sy=1.0, jitter=0.0, sx=1.0, sz=1.0):
    V = []
    for j in range(rings + 1):
        t = math.pi * j / rings; row = []
        for i in range(seg):
            p = 2 * math.pi * i / seg; k = 1 + (rnd.uniform(-jitter, jitter) if 0 < j < rings else 0)
            row.append(W(cx + r * k * sx * math.sin(t) * math.cos(p), cz + r * k * sz * math.sin(t) * math.sin(p), cy + r * k * sy * math.cos(t)))
        V.append(row)
    ctr = W(cx, cz, cy)
    for j in range(rings):
        for i in range(seg):
            q = [V[j][i], V[j][(i + 1) % seg], V[j + 1][(i + 1) % seg], V[j + 1][i]]
            if j == 0: q = [V[0][i], V[1][(i + 1) % seg], V[1][i]]
            elif j == rings - 1: q = [V[j][i], V[j][(i + 1) % seg], V[j + 1][i]]
            nrm = (q[1] - q[0]).cross(q[2] - q[0])
            if nrm.dot(sum(q, Vector()) / len(q) - ctr) < 0: q = q[::-1]
            bk.face(q, col)
def tube(bk, pts, r, col=WHITE, seg=6):
    """polyline of (x,z,y) -> thin prism segments"""
    for i in range(len(pts) - 1):
        a, b = Vector(W(*pts[i][:2], pts[i][2])), Vector(W(*pts[i + 1][:2], pts[i + 1][2]))
        d = (b - a); L = d.length
        if L < 1e-4: continue
        d.normalize(); up = Vector((0, 0, 1)) if abs(d.z) < 0.95 else Vector((1, 0, 0))
        u = d.cross(up).normalized(); v = d.cross(u).normalized()
        ring_a = [a + (u * math.cos(2 * math.pi * k / seg) + v * math.sin(2 * math.pi * k / seg)) * r for k in range(seg)]
        ring_b = [p + (b - a) for p in ring_a]
        for k in range(seg):
            q = [ring_a[k], ring_a[(k + 1) % seg], ring_b[(k + 1) % seg], ring_b[k]]
            mid = sum(q, Vector()) / 4; ax = a + d * ((mid - a).dot(d))
            if ((q[1] - q[0]).cross(q[3] - q[0])).dot(mid - ax) < 0: q = q[::-1]
            bk.face(q, col)
def shapely_ring_offset(r, w):
    from shapely.geometry import Polygon
    g = Polygon(r).buffer(w, join_style=2, mitre_limit=3)
    if g.geom_type != 'Polygon': g = max(g.geoms, key=lambda q: q.area)
    return [list(p) for p in list(g.exterior.coords)[:-1]]
def curb_ring(bk, r, w, y0, y1, outward=True, col=WHITE, cut=None):
    """granite curb band hugging ring r (outside if outward), top y1; cut: rings the band is clipped off (no curb there)"""
    from shapely.geometry import Polygon
    A = Polygon(r).buffer(0)
    B = A.buffer(w, join_style=2, mitre_limit=3) if outward else A
    C = A if outward else A.buffer(-w, join_style=2, mitre_limit=3)
    band = B.difference(C)
    for cr in cut or []: band = band.difference(Polygon(cr).buffer(0.03))
    band = band.buffer(0)
    if band.is_empty: return
    band = [g for g in getattr(band, 'geoms', [band]) if g.geom_type == 'Polygon' and g.area > 0.02]
    band = band[0] if len(band) == 1 else __import__('shapely.geometry', fromlist=['MultiPolygon']).MultiPolygon(band)
    for q in ([band] if band.geom_type == 'Polygon' else list(band.geoms)):
        rings = [[list(p) for p in list(q.exterior.coords)[:-1]]] + [[list(p) for p in list(h.coords)[:-1]] for h in q.interiors]
        flat(bk, rings, y1, col)
        walls(bk, rings[0], y0, y1, col, True)
        for h in rings[1:]: walls(bk, h, y0, y1, col, False)
def curb_line(bk, pts, w, y0, y1, side=0.0, col=WHITE):
    from shapely.geometry import LineString
    L = LineString(pts)
    if side: L = L.parallel_offset(abs(side), 'left' if side > 0 else 'right', join_style=2)
    g = L.buffer(w / 2, cap_style=2, join_style=2)
    if g.is_empty: return
    for q in ([g] if g.geom_type == 'Polygon' else list(g.geoms)):
        r = [list(p) for p in list(q.exterior.coords)[:-1]]
        flat(bk, [r], y1, col); walls(bk, r, y0, y1, col, True)

C = {k: vcol(v) for k, v in dict(lawn='#86a456', mulch='#ffffff', fill='#8f8a62', conc='#dedbd3', flag='#b5b0a5', shrub='#4b6e3c', yew='#3d5e32',
     rock='#a59f94', rock2='#8a847a', black='#1c1d1e', white='#e8e8e4', bench='#eeeeea', bronze='#5f8f78', bronze2='#4f7c66', red='#b4262c',
     sphere='#1a1a1b', ped='#e6e4de', basin='#3a3936', booth='#a3a7a9', slate='#4a4d52', orange='#f06a14', truck='#f2f2ef', cab='#e9e9e5',
     glass='#2a3038', tyre='#151515', dockwall='#d0cdc4', wasph='#ad9b8b', rasph='#77736f', pasph='#6e6a66', bark='#5a524a', birchb='#dcd8cf', needle='#2f4a2e', needle2='#3a5636', rbark='#7a5a44', door='#6e7072', bumper='#141414', chill='#efefec', fan='#2c2e30', frame='#dcdcd6',
     scrim='#202022', wood='#7a5a3a', water='#203a3a', galv='#a6aaad', stain='#c9ccd0', post='#202020', pond_edge='#7d776c', bigbelly='#2b3440').items()}

# ================================================================== court surfaces (at grade)
YA, YB, YP, YL, YBED, YCURB = 0.07, 0.072, 0.072, 0.08, 0.12, 0.17
for p in P['asphalt']: slab(BK['tint'], p, 0.0, YA, C['pasph'])   # worn grey asphalt (owner photos: grey, not black)
for p in P.get('landing', []): slab(BK['asphalt'], p, 0.0, YA)   # bridge-stair landing (drive -> rail cut)
for p in P['bands']: slab(BK['brick'], p, 0.0, YB)
for p in P['plaza']: slab(BK['brick'], p, 0.0, YP)
for p in P['apron']: slab(BK['tint'], p, 0.0, YA, C['wasph'])   # worn light-grey asphalt (court-22 foreground)
for p in P['fill']: slab(BK['tint'], p, 0.0, 0.09, C['fill'])
# area 1 (court-17 / court-13 / court-14): the Curry-side planting (beds 5 ivy, 6 plinth bed, 7 Curry strip) is one bed with
# no granite inside it, and the grass meets the plinth-bed mulch directly (court-17: no curb between them); the lawn curb
# toward the brick / walk and the bed curbs toward the brick stay
CURB_CUT = {('lawn', 2): [6], ('bed', 5): [6, 7], ('bed', 6): [5, 7, ('lawn', 2)], ('bed', 7): [5, 6]}
def _cut(key):
    return [P['lawns'][c[1]] if isinstance(c, tuple) else P['beds'][c] for c in CURB_CUT.get(key, [])]
for li_, r in enumerate(P['lawns']):
    slab(BK['tint'], r, 0.0, YL, C['lawn']); curb_ring(BK['granite'], r, 0.15, 0.0, YCURB - 0.03, True, cut=_cut(('lawn', li_)))
GRAN = vcol('#85827b')   # round 7: granite grey (the stone material under WHITE read as a white slab in court-15)
for bi_, r in enumerate(P['beds']):
    if bi_ == 0:   # island 15 (court-15): bold granite curb ~0.3 x 0.3 m, mulch mounded inside it
        slab(BK['mulch15'], r, 0.0, 0.24, C['mulch'], sides=False); curb_ring(BK['tint'], r, 0.3, 0.0, 0.3, False, GRAN)   # r12: curb inside the footprint (its outer edge = the island outline)
    else:
        slab(BK['mulch'], r, 0.0, YBED, C['mulch'], sides=False); curb_ring(BK['granite'], r, 0.2, 0.0, YCURB, True, cut=_cut(('bed', bi_)))
# path curbs (granite, both edges of the brick bands)
# area 1 (court-13 / 14 / 15 / 17): where a band runs into brick plaza the brick is continuous (no granite strip between
# band and plaza); the curbs stay only where the band meets beds / lawns
from shapely.geometry import LineString as _LS
from shapely.ops import unary_union as _UU
from shapely.geometry import Polygon as _PG0
_PLAZA = _UU([_PG0(p['o'] if isinstance(p, dict) else p, (p.get('h') or []) if isinstance(p, dict) else []).buffer(0) for p in P['plaza']]).buffer(0.12)
for key in ('main', 'branch'):
    off = P['AW'] / 2 + P['BW'] + 0.1
    for sd in (1, -1):
        L = _LS(P[key]).parallel_offset(off, 'left' if sd > 0 else 'right', join_style=1)
        segs = [L] if L.geom_type == 'LineString' else list(L.geoms)
        for sg in segs:
            from shapely.geometry import Polygon as _PG
            g = sg.buffer(0.1, cap_style=2).intersection(_PG(P['court'])).difference(_PG(P['pit']).buffer(0.3)).difference(_PLAZA)
            for q in ([g] if g.geom_type == 'Polygon' else [h for h in getattr(g, 'geoms', []) if h.geom_type == 'Polygon']):
                if q.area < 0.05: continue
                r = [list(p) for p in list(q.exterior.coords)[:-1]]
                flat(BK['granite'], [r], YCURB - 0.04, WHITE); walls(BK['granite'], r, 0.0, YCURB - 0.04, WHITE, True)
# pond: dark water below a stacked-stone edge, patio flagstones
pond = P['pond']
slab(BK['metal'], pond, 0.0, 0.02, C['water'], sides=False)
for i, (x, z) in enumerate(pond):
    if i % 1 == 0:
        sphere(BK['tint'], x, z, 0.12, 0.32 + rnd.uniform(-0.06, 0.1), 7, 4, C['pond_edge'] if i % 3 else C['rock2'], sy=0.55, jitter=0.15)
for x, z in [(pond[i][0] * 0.82 + sum(p[0] for p in pond) / len(pond) * 0.18 + rnd.uniform(-0.3, 0.3), pond[i][1] * 0.82 + sum(p[1] for p in pond) / len(pond) * 0.18) for i in range(0, len(pond), 3)]:
    sphere(BK['tint'], x, z, 0.32, 0.28, 7, 4, C['rock'], sy=0.5, jitter=0.18)
pat = P['patio']; slab(BK['tint'], pat, 0.0, 0.095, C['flag'])
pcx, pcz = sum(p[0] for p in pat) / len(pat), sum(p[1] for p in pat) / len(pat)
for k in range(9):   # flagstone joints: slightly darker irregular stones
    a = rnd.uniform(0, 6.28); rr = rnd.uniform(0.2, 1.4); x, z = pcx + math.cos(a) * rr * 1.2, pcz + math.sin(a) * rr * 0.9
    cyl(BK['tint'], x, z, 0.095, 0.42, 0.42, 0.006, 7, vcol('#a39e92'), top=True)
for x, z, r in P['props']['boulders']: sphere(BK['tint'], x, z, r * 0.3, r, 8, 5, C['rock'], sy=0.62, jitter=0.2)

# ================================================================== props (at grade)
pr = P['props']
# bollard lights: black ribbed column 0.95 m, lens band + cap
for x, z in pr['bollards']:
    # round 8 (court-22 / court-24): plain dark-grey cylinder, no white lens band, slightly darker cap
    cyl(BK['vc'], x, z, 0.0, 0.11, 0.11, 0.84, 12, vcol('#4b4e51'), top=False)
    cyl(BK['vc'], x, z, 0.84, 0.115, 0.10, 0.07, 12, vcol('#36383a'))
# round black perforated-steel tables with four attached round seats on curved arms (court-15 dining area)
for x, z in pr['tables']:
    cyl(BK['vc'], x, z, 0.72, 0.48, 0.48, 0.025, 16, C['black'])
    cyl(BK['vc'], x, z, 0.0, 0.05, 0.05, 0.72, 6, C['black'], top=False)
    for k in range(4):
        a = k * math.pi / 2 + 0.4; ca, sa = math.cos(a), math.sin(a)
        tube(BK['vc'], [(x + ca * 0.05, z + sa * 0.05, 0.12), (x + ca * 0.45, z + sa * 0.45, 0.08), (x + ca * 0.78, z + sa * 0.78, 0.2), (x + ca * 0.8, z + sa * 0.8, 0.43)], 0.025, C['black'], 4)
        cyl(BK['vc'], x + ca * 0.8, z + sa * 0.8, 0.43, 0.19, 0.19, 0.025, 12, C['black'])
# brick drums with granite caps
for x, z, r in pr['drums']:   # round 7 (court-15): fat red-brick drum with a thick domed granite cap (~0.25 m)
    # round 8 (court-15 crop): almost a cylinder, ~0.88 m: red brick body to 0.60, thick grey granite cap (0.60-0.78 band,
    # rounded shoulder, low dome to 0.88)
    cyl(BK['brick'], x, z, 0.0, r, r, 0.60, 28, WHITE, top=False)
    cyl(BK['tint'], x, z, 0.60, r + 0.04, r + 0.04, 0.18, 28, GRAN, top=False)
    cyl(BK['tint'], x, z, 0.78, r + 0.04, r * 0.88, 0.05, 28, GRAN, top=False)
    cyl(BK['tint'], x, z, 0.83, r * 0.88, r * 0.5, 0.04, 28, GRAN, top=False)
    cyl(BK['tint'], x, z, 0.87, r * 0.5, r * 0.15, 0.01, 28, GRAN, top=True)
for x, z, r, h, k in pr.get('piers', []):
    cyl(BK['granite'] if k == 'g' else BK['tint'], x, z, 0.0, r, r * 0.96, h, 16, WHITE if k == 'g' else vcol('#b9b3aa'))
# BigBelly bins (pairs)
for (x, z), a in pr['bigbelly']:
    for k in (-0.36, 0.36):
        bx, bz = x + math.cos(a) * k, z + math.sin(a) * k
        box(BK['vc'], bx, bz, 0.0, 0.64, 0.66, 1.25, a, C['bigbelly'])
        box(BK['vc'], bx, bz, 1.25, 0.6, 0.62, 0.05, a, C['black'])
# white slatted metal benches
for (x, z), a in pr['benches']:
    for k in range(5): box(BK['vc'], x - math.sin(a) * (0.05 * k - 0.1) * 0 + 0, z, 0.0, 0, 0, 0, a, C['bench'], faces=())
    c, s = math.cos(a), math.sin(a)
    for k in range(5):   # seat slats
        dv = -0.2 + k * 0.1; box(BK['vc'], x - s * dv, z + c * dv, 0.44, 1.8, 0.06, 0.03, a, C['bench'])
    for k in range(4):   # back slats (leaning)
        dv = 0.3 + k * 0.012; box(BK['vc'], x - s * dv, z + c * dv, 0.52 + k * 0.1, 1.8, 0.04, 0.06, a, C['bench'])
    for du in (-0.8, 0.8):
        box(BK['vc'], x + c * du, z + s * du, 0.0, 0.05, 0.55, 0.44, a, C['bench']); box(BK['vc'], x + c * du + (-s) * 0.32, z + s * du + c * 0.32, 0.0, 0.05, 0.05, 0.9, a, C['bench'])
        box(BK['vc'], x + c * du - s * 0.05, z + s * du + c * 0.05, 0.62, 0.05, 0.5, 0.04, a, C['bench'])
# curved granite seat wall (plaza B)
sw = pr['seatwall']
if 'pts' in sw:   # smooth the measured points (Chaikin) -> curved wall closing island 15 on the plaza side
    arc = [tuple(p) for p in sw['pts']]
    for _ in range(3):
        arc = [arc[0]] + [q for i in range(len(arc) - 1) for q in ((arc[i][0] * 0.75 + arc[i + 1][0] * 0.25, arc[i][1] * 0.75 + arc[i + 1][1] * 0.25), (arc[i][0] * 0.25 + arc[i + 1][0] * 0.75, arc[i][1] * 0.25 + arc[i + 1][1] * 0.75))] + [arc[-1]]
else:
    cx, cz = sw['c']; n = 18
    arc = [(cx + math.cos(sw['a0'] + (sw['a1'] - sw['a0']) * i / n) * sw['r'], cz + math.sin(sw['a0'] + (sw['a1'] - sw['a0']) * i / n) * sw['r']) for i in range(n + 1)]
curb_line(BK['brick'], arc, 0.46, 0.0, 0.45)                 # red brick seat-wall body (court-15), same height as the drum
curb_line(BK['tint'], arc, 0.60, 0.45, 0.58, col=GRAN)         # thick grey granite cap (~0.25 m) overhanging the brick ...
curb_line(BK['tint'], arc, 0.52, 0.58, 0.65, col=GRAN)         # ... rounded off in two steps
curb_line(BK['tint'], arc, 0.36, 0.65, 0.70, col=GRAN)
from shapely.geometry import Polygon as _SP, Point as SPt
# ------------------------------------------------------------------ tall trees (hand-modelled; bare in winter, conifers)
trnd = random.Random(11)
def branch(bk, x, z, y, ang, elev, L, r, col, depth, nkids=3):
    # tapered tube from (x,z,y) along azimuth ang / elevation elev, recursing into thinner kids
    ce = math.cos(elev); ex, ez, ey = x + math.cos(ang) * ce * L, z + math.sin(ang) * ce * L, y + math.sin(elev) * L
    mx, mz, my = (x + ex) / 2 + trnd.uniform(-0.08, 0.08) * L, (z + ez) / 2 + trnd.uniform(-0.08, 0.08) * L, (y + ey) / 2
    tube(bk, [(x, z, y), (mx, mz, my)], r, col, seg=5); tube(bk, [(mx, mz, my), (ex, ez, ey)], r * 0.7, col, seg=5)
    if depth <= 0 or r < 0.012: return
    for k in range(nkids):
        t = trnd.uniform(0.45, 1.0); px, pz, py = x + (ex - x) * t, z + (ez - z) * t, y + (ey - y) * t
        branch(bk, px, pz, py, ang + trnd.uniform(-0.9, 0.9), max(0.15, elev + trnd.uniform(-0.35, 0.2)), L * trnd.uniform(0.45, 0.6), r * 0.5, col, depth - 1, 2 if depth <= 2 else nkids)
def decid(x, z, y0, h, r, col):
    tb = 0.38 * h                                                     # clear trunk, then a crown of 5-6 leaders
    tube(BK['vc'], [(x, z, y0), (x, z, y0 + tb)], r, col, seg=7); tube(BK['vc'], [(x, z, y0 + tb), (x + 0.1, z, y0 + 0.62 * h)], r * 0.75, col, seg=6)
    for k in range(6):
        a = k * 1.05 + trnd.uniform(-0.3, 0.3); yb = y0 + tb + trnd.uniform(0, 0.25 * h)
        branch(BK['vc'], x, z, yb, a, trnd.uniform(0.75, 1.15), (h - (yb - y0)) * 0.72, r * 0.38, col, 3)
def multi(x, z, y0, h, r, col):
    for k in range(4):                                                # 4 stems leaning out from one base
        a = k * 1.57 + trnd.uniform(-0.4, 0.4)
        branch(BK['vc'], x + math.cos(a) * 0.15, z + math.sin(a) * 0.15, y0, a, 1.35 + trnd.uniform(-0.08, 0.06), h * 0.78, r * 0.8, col, 3)
def conifer(x, z, y0, h, rad):
    tube(BK['vc'], [(x, z, y0), (x, z, y0 + h * 0.25)], max(0.06, rad * 0.06), C['bark'], seg=6)
    n = int(h / 0.9) + 3
    for k in range(n):                                                # many overlapping, jittered, drooping tiers
        f = k / n; yb = y0 + h * (0.1 + 0.78 * f); rr = rad * (1 - f * 0.9) ** 0.9 * trnd.uniform(0.82, 1.12)
        cyl(BK['vc'], x + trnd.uniform(-0.08, 0.08) * rad, z + trnd.uniform(-0.08, 0.08) * rad, yb, rr, rr * 0.08, h * 0.2, 10, C['needle'] if k % 3 else C['needle2'], top=True, bottom=True)
    cyl(BK['vc'], x, z, y0 + h * 0.86, rad * 0.12, 0.0, h * 0.14, 6, C['needle'], top=False, bottom=False)
def redwood(x, z, y0, h, r):
    tube(BK['vc'], [(x, z, y0), (x, z, y0 + h)], r, C['rbark'], seg=6)
    n = 14
    for k in range(n):                                                # short level branches, shorter towards the top
        f = k / n; yb = y0 + h * (0.25 + 0.72 * f); L = (1 - f) * h * 0.28 + 0.4
        for j in range(3):
            a = k * 2.4 + j * 2.09
            branch(BK['vc'], x, z, yb, a, 0.12, L, 0.045 * (1 - f) + 0.012, C['rbark'], 1, 2)
# round 3: shared campus tree kit (tools/blender/treekit.py): fine twig-card crowns, drooping conifer cards, rhodo /
# boxwood shrubs; one object, two materials (bark + alpha-clipped twig atlas)
sys.path.insert(0, REPO + '/tools/blender'); import treekit
KB = treekit.Batch('site-sculpture-court:trees', leaves=True)   # r12: season leaf layer (src/world/lib/seasonal.js recolours / hides 'leaf_*')
for ti, (k, x, z, h, r) in enumerate(pr.get('trees', [])):
    y0 = YBED if any(_SP(b).contains(SPt(x, z)) for b in P['beds']) else 0.0
    if k == 'pconifer': y0 = P['DY']   # r13: rooted on the dock floor (pit NW corner, court-15)
    loc = (x, -z, y0); sd = 100 + ti
    if k == 'decid' and r >= 0.33: KB.bare_tree(sd, h, dbh=0.5, form='vase', loc=loc, crown_base=5.5, bark='#675d53')   # round 8: grey-brown bark, ~0.6 m at the base (court-22 / court-24 pale trunk)   # round 6b: dark grey-brown, broad spreading crown   # court-22 mature trunk ~0.7 m dbh   # court-22 mature trunk: clear to ~8 m
    elif k == 'decid': KB.bare_tree(sd, h, dbh=min(0.7, 2 * r * 1.1), form='oval', loc=loc)
    elif k == 'multi':   # court-15 / court-17: clump of 5 separate light-barked stems splaying from one root (r11d: treekit's
        # 'multistem' form leans its stems only 0.12-0.3, so they read as one trunk at court distance; 5 single stems instead)
        for i5 in range(5):
            a5 = 2 * math.pi * i5 / 5 + 0.4; o5 = 0.28
            KB.bare_tree(sd + 17 * i5, h * (0.8 + 0.05 * i5), dbh=0.11, form='vase', loc=(loc[0] + math.cos(a5) * o5, loc[1] + math.sin(a5) * o5, loc[2]), bark='#b3aca0', crown_base=2.2)
    elif k == 'birch': KB.bare_tree(sd, h, dbh=0.1, form='multistem', loc=loc, bark='#d8d4cc')
    elif k == 'conifer' and h < 2.0:   # r11d: court-15 small conifer in island 15, ~1.5 m, fresh mid green
        KB.conifer(sd, h * 1.1, kind='spruce', loc=loc, leaf_tint=[(0.42, 0.60, 0.27), (0.48, 0.65, 0.31)])   # pointed top
        KB.conifer(sd + 41, h * 0.95, kind='yew', loc=loc, leaf_tint=[(0.40, 0.58, 0.26), (0.46, 0.63, 0.30)])   # dense light core (the spruce alone reads as a sprig)
    elif k == 'conifer': KB.conifer(sd, h, kind='yew' if h < 3.5 else ('fir' if ti % 2 else 'spruce'), loc=loc)
    elif k == 'pconifer': KB.conifer(sd, h, kind='spruce' if ti % 2 else 'fir', loc=loc)
    elif k == 'juniper':   # r13 (court-17 right): dense dark-green juniper / yew masses in the Curry strip
        KB.conifer(sd, h, kind='yew', loc=loc, leaf_tint=[(0.16, 0.27, 0.11), (0.20, 0.32, 0.13), (0.24, 0.36, 0.16)])
    elif k == 'redwood': KB.conifer(sd, h, kind='dawn_redwood', loc=loc)
    elif k == 'dconifer':   # court-22: dense conical evergreen at the island tip (two overlapping spruce card sets)
        KB.conifer(sd, h * 1.05, kind='spruce', loc=loc); KB.conifer(sd + 37, h * 0.85, kind='yew', loc=loc, leaf_tint=[(0.20, 0.33, 0.15), (0.24, 0.37, 0.17)])   # round 8: dense compact ~3 m (pointed spruce + a dense yew-card core); round 9: lighter green core
# sculptures (stylised impressions)
s_ = pr['sphere']; x, z = s_['c']
cyl(BK['tint'], x, z, 0.0, s_['basin'], s_['basin'], 0.22, 32, C['basin']); cyl(BK['metal'], x, z, 0.22, s_['basin'] - 0.18, s_['basin'] - 0.18, 0.005, 32, C['water'])
cyl(BK['vc'], x, z, 0.2, 0.5, 0.42, 0.3, 16, C['basin'])
sphere(BK['vc'], x, z, 0.3 + s_['r'] * 0.98, s_['r'], 24, 14, C['sphere'])
for x, z, a in pr['plaques']:
    box(BK['granite'], x, z, 0.0, 0.5, 0.35, 0.32, a, WHITE); box(BK['vc'], x, z + 0.0, 0.32, 0.36, 0.22, 0.012, a, C['bronze2'])
x, z, a = pr['red_steel']   # red steel: disc + struts + spikes
c, s = math.cos(a), math.sin(a)
tube(BK['vc'], [(x, z, 0.0), (x + c * 0.3, z + s * 0.3, 2.6)], 0.035, C['red']); tube(BK['vc'], [(x - c * 0.4, z - s * 0.2, 0.0), (x + c * 0.1, z + s * 0.1, 2.0)], 0.035, C['red'])
tube(BK['vc'], [(x + c * 0.4, z + s * 0.1, 0.0), (x + c * 0.25, z + s * 0.2, 2.3)], 0.03, C['red'])
for k in range(10):
    t = 2 * math.pi * k / 10; dx, dy = math.cos(t) * 0.55, math.sin(t) * 0.55
    nx, ny = math.cos(t + 2 * math.pi / 10) * 0.55, math.sin(t + 2 * math.pi / 10) * 0.55
    ctr = W(x - c * 0.25, z - s * 0.25, 1.45)
    va = ctr + Vector((dx * -s * 0 + dx * c * 0.15, dx * s * 0.15 + dx * c * 0, dy)) ; va = W(x - c * 0.25 + dx * (-s), z - s * 0.25 + dx * c, 1.45 + dy)
    vb = W(x - c * 0.25 + nx * (-s), z - s * 0.25 + nx * c, 1.45 + ny)
    BK['vc'].face([ctr, va, vb], C['red']); BK['vc'].face([ctr, vb, va], C['red'])
tube(BK['vc'], [(x + c * 0.3, z + s * 0.3, 2.6), (x + c * 0.1, z + s * 0.4, 2.95)], 0.05, C['red'])
x, z, a = pr['harp']    # green bronze figure with harp on a round white pedestal
cyl(BK['vc'], x, z, 0.0, 0.62, 0.62, 0.75, 20, C['ped']); cyl(BK['vc'], x, z, 0.75, 0.66, 0.66, 0.06, 20, C['ped'])
cyl(BK['vc'], x, z, 0.81, 0.32, 0.22, 0.55, 10, C['bronze'])                 # seated lap / drape
sphere(BK['vc'], x, z, 1.55, 0.2, 10, 6, C['bronze'], sy=1.6); sphere(BK['vc'], x + 0.03, z, 1.95, 0.11, 8, 6, C['bronze'])
hx, hz = x + math.cos(a) * 0.35, z + math.sin(a) * 0.35
tube(BK['vc'], [(hx, hz, 0.85), (hx + 0.05, hz, 1.75), (hx - math.cos(a) * 0.3, hz - math.sin(a) * 0.3, 1.9)], 0.035, C['bronze2'])
tube(BK['vc'], [(hx, hz, 0.85), (hx - math.cos(a) * 0.35, hz - math.sin(a) * 0.35, 1.0), (hx - math.cos(a) * 0.3, hz - math.sin(a) * 0.3, 1.9)], 0.03, C['bronze2'])
x, z, a = pr['reclining']   # reclining figure on the lawn
c, s = math.cos(a), math.sin(a)
sphere(BK['vc'], x, z, 0.28, 0.42, 12, 7, C['bronze'], sy=0.55, sx=1.9, sz=0.8)
sphere(BK['vc'], x + c * 0.75, z + s * 0.75, 0.55, 0.16, 8, 6, C['bronze']); sphere(BK['vc'], x - c * 0.55, z - s * 0.55, 0.4, 0.22, 8, 6, C['bronze2'], sy=1.4)
x, z, a = pr['twist']   # stainless twisted piece on a black plinth
box(BK['vc'], x, z, 0.0, 0.7, 0.7, 1.1, 0.3, C['black'])
pts = [(x + 0.18 * math.cos(t * 2.4), z + 0.18 * math.sin(t * 2.4), 1.1 + t * 0.32) for t in [k * 0.25 for k in range(9)]]
tube(BK['metal'], pts, 0.07, C['stain'], 8); tube(BK['metal'], [(x - p[0] + x, z - p[1] + z, p[2]) for p in pts], 0.06, C['stain'], 8)
# Adirondack chairs
for (x, z), a, col in pr['adirondack']:
    cc = vcol(col); c, s = math.cos(a), math.sin(a)
    for k in range(5): box(BK['vc'], x + c * (-0.3 + k * 0.15) * 0, z, 0, 0, 0, 0, a, cc, faces=())
    box(BK['vc'], x, z, 0.32, 0.72, 0.62, 0.04, a, cc)                                         # seat
    box(BK['vc'], x - s * -0.36, z + c * -0.36, 0.36, 0.72, 0.05, 0.7, a, cc)                  # back (towards -v)
    for du in (-0.4, 0.4): box(BK['vc'], x + c * du, z + s * du, 0.58, 0.12, 0.8, 0.03, a, cc); box(BK['vc'], x + c * du, z + s * du, 0.0, 0.05, 0.7, 0.58, a, cc)
# chain-post fence (black posts every ~2 m, chain as thin tube) along the branch walk
cp = pr['chainfence']
for i in range(0, len(cp), 4): cyl(BK['vc'], cp[i][0], cp[i][1], 0.0, 0.035, 0.035, 0.75, 6, C['post'])
for i in range(0, len(cp) - 4, 4):
    a, b = cp[i], cp[i + 4]
    tube(BK['vc'], [(a[0], a[1], 0.62), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.5), (b[0], b[1], 0.62)], 0.012, C['post'], 4)
# shrubs (yews / rhododendrons; some with string lights)
for si, sh in enumerate(pr['shrubs']):
    x, z, r, h, lit = sh[:5]
    if len(sh) > 5 and sh[5] == 'low':   # low shrubs in the court-15 crescent mulch
        KB.shrub(500 + si, kind='boxwood', size=0.6, loc=(x, -z, YBED)); continue
    if len(sh) > 5 and sh[5] == 'bare':  # round 8: low bare twiggy shrubs in the island-22 tip mulch (court-22)
        KB.shrub(500 + si, kind='winter_bare', size=h, loc=(x, -z, YBED)); continue
    if len(sh) > 5 and sh[5] == 'rhodo_n':   # r13 (court-17): rhododendron right of the plinth, no string lights
        KB.shrub(500 + si, kind='rhodo', size=h, loc=(x, -z, YBED), leaf_tint=[(0.17, 0.27, 0.12)] * 3 + [(0.22, 0.32, 0.15)]); continue
    if len(sh) > 5 and sh[5] == 'rhodo':   # round 8 (court-15): one big rhododendron, string lights
        kind, size = 'rhodo', h
        KB.shrub(500 + si, kind=kind, size=size, loc=(x, -z, YBED), leaf_tint=[(0.19, 0.29, 0.13)] * 3 + [(0.26, 0.35, 0.17)])   # round 9: lifted from the stock dark green
        rx = size * 0.8
        for k in range(40):
            t, p = rnd.uniform(0.3, 1.5), rnd.uniform(0, 6.28)
            box(BK['lamp'], x + rx * math.sin(t) * math.cos(p), z + rx * math.sin(t) * math.sin(p), YBED + size * 0.45 + size * 0.5 * math.cos(t), 0.04, 0.04, 0.04, 0, WHITE)
        continue
    kind = 'rhodo' if (lit or rnd.random() < 0.4) else 'boxwood'
    size = max(0.8, h * (1.25 if kind == 'rhodo' else 1.0))
    KB.shrub(500 + si, kind=kind, size=size, loc=(x, -z, YBED))
    if lit:   # warm string-light dots on the outside of the mass
        rx = size * 0.75
        for k in range(16):
            t, p = rnd.uniform(0.35, 1.45), rnd.uniform(0, 6.28)
            lx, lz, ly = x + rx * math.sin(t) * math.cos(p), z + rx * math.sin(t) * math.sin(p), YBED + size * 0.5 + size * 0.5 * math.cos(t)
            box(BK['lamp'], lx, lz, ly, 0.04, 0.04, 0.04, 0, WHITE)

# ================================================================== guard booth + ramp-top dressing (at grade)
x, z, a = pr['booth']; c, s = math.cos(a), math.sin(a)
# round 6: small guard booth from photo court-24: 2.2 x 2.2 m on a concrete pad, grey horizontal clapboard, white corner
# trim, dark shingled hip roof with a small overhang, large sliding window on the stair (-v, ENE) side with a red/white
# plaque under it, door on the +u side
def BP(u, v): return (x + c * u - s * v, z + s * u + c * v)
YP = 0.15
box(BK['vc'], x, z, 0.0, 2.7, 2.7, YP, a, C['conc'])                                   # concrete pad
box(BK['tint'], x, z, YP, 2.2, 2.2, 2.3, a, vcol('#9da2a5'))                          # siding body
for k in range(14):                                                                   # clapboard shadow lines
    yk = YP + 0.12 + k * 0.155
    box(BK['vc'], x, z, yk, 2.215, 2.215, 0.018, a, vcol('#7f8487'), faces=('f0', 'f1', 'f2', 'f3'))
for su in (-1, 1):
    for sv in (-1, 1):
        px_, pz_ = BP(su * 1.08, sv * 1.08); box(BK['vc'], px_, pz_, YP, 0.1, 0.1, 2.3, a, WHITE)   # corner trim
box(BK['vc'], x, z, YP + 2.22, 2.26, 2.26, 0.1, a, WHITE)                               # fascia
px_, pz_ = BP(0.0, -1.105)                                                            # stair side: big sliding window
box(BK['vc'], px_, pz_, YP + 0.95, 1.5, 0.03, 1.0, a, C['glass'])
for du in (-0.78, 0.0, 0.78): box(BK['vc'], *BP(du, -1.12), YP + 0.9, 0.07, 0.04, 1.1, a, WHITE)
for dy in (0.9, 1.97): box(BK['vc'], *BP(0.0, -1.12), YP + dy, 1.62, 0.05, 0.07, a, WHITE)
box(BK['vc'], *BP(0.0, -1.14), YP + 0.86, 1.7, 0.12, 0.04, a, WHITE)                   # sill
box(BK['vc'], *BP(0.15, -1.125), YP + 0.42, 0.32, 0.02, 0.3, a, WHITE)                 # plaque (white) ...
box(BK['vc'], *BP(0.15, -1.13), YP + 0.62, 0.32, 0.02, 0.08, a, vcol('#c8202a'))       # ... with a red band (no text)
box(BK['vc'], *BP(1.115, 0.0), YP, 0.03, 0.85, 2.0, a, C['door'])                      # door (+u)
for sv in (-1, 1): box(BK['vc'], *BP(0.3 * sv, 1.105), YP + 1.1, 0.7, 0.03, 0.7, a, C['glass'])   # small back windows
box(BK['lamp'], x, z, YP + 2.2, 0.5, 0.3, 0.02, a, WHITE)
# round 6b: smooth hip (pyramid on the square plan) roof, ~25 deg, 0.6 m eave overhang, shingle courses as colour bands
_ry0, _re, _rh = YP + 2.32, 1.7, 0.8   # court-24 pose fit (garage agent): eave ~1.7 m half-width from centre
_apex = W(x, z, _ry0 + _rh)
_cn = [BP(su * _re, sv * _re) for su, sv in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
for i in range(4):
    pa, pb = _cn[i], _cn[(i + 1) % 4]
    for k in range(6):
        t0, t1 = k / 6, (k + 1) / 6
        def L_(p, t): return Vector((p[0] + (x - p[0]) * t, -(p[1] + (z - p[1]) * t), _ry0 + _rh * t))
        quad = [L_(pa, t0), L_(pb, t0), L_(pb, t1), L_(pa, t1)] if k < 5 else [L_(pa, t0), L_(pb, t0), _apex]
        n_ = (quad[1] - quad[0]).cross(quad[2] - quad[0])
        if n_.z < 0: quad = quad[::-1]
        BK['vc'].face(quad, vcol('#3d3b3a' if k % 2 else '#4b4846'))
    eq = [W(pa[0], pa[1], _ry0), W(pb[0], pb[1], _ry0), W(pb[0], pb[1], _ry0 - 0.06), W(pa[0], pa[1], _ry0 - 0.06)]
    if ((eq[1] - eq[0]).cross(eq[2] - eq[0])).dot(sum(eq, Vector()) / 4 - W(x, z, _ry0)) < 0: eq = eq[::-1]
    BK['vc'].face(eq, vcol('#333130'))   # eave edge
sq = [W(*_cn[k], _ry0 - 0.06) for k in range(4)]
if ((sq[1] - sq[0]).cross(sq[2] - sq[0])).z > 0: sq = sq[::-1]
BK['vc'].face(sq, vcol('#2e2d2c'))   # soffit
for x, z in pr['delineators']:
    cyl(BK['vc'], x, z, 0.0, 0.16, 0.16, 0.05, 8, C['black']); cyl(BK['vc'], x, z, 0.05, 0.05, 0.04, 1.0, 8, C['orange'])
    cyl(BK['vc'], x, z, 0.75, 0.052, 0.052, 0.08, 8, C['white'], top=False)
(bx0, bz0), (bx1, bz1) = pr['barrier']   # round 6b: open mesh panels in orange tube frames on black feet (court-24)
L = math.dist((bx0, bz0), (bx1, bz1)); a = math.atan2(bz1 - bz0, bx1 - bx0); npn = max(1, round(L / 2.1))
MESH = vcol('#3b3b3a')
for k in range(npn):
    p0 = (bx0 + (bx1 - bx0) * k / npn, bz0 + (bz1 - bz0) * k / npn); p1 = (bx0 + (bx1 - bx0) * (k + 1) / npn, bz0 + (bz1 - bz0) * (k + 1) / npn)
    e0 = (p0[0] + (p1[0] - p0[0]) * 0.02, p0[1] + (p1[1] - p0[1]) * 0.02); e1 = (p1[0] - (p1[0] - p0[0]) * 0.02, p1[1] - (p1[1] - p0[1]) * 0.02)
    tube(BK['vc'], [(e0[0], e0[1], 0.1), (e0[0], e0[1], 1.1), (e1[0], e1[1], 1.1), (e1[0], e1[1], 0.1), (e0[0], e0[1], 0.1)], 0.022, C['orange'], seg=5)
    for j in range(1, 10):
        t = j / 10; q_ = (e0[0] + (e1[0] - e0[0]) * t, e0[1] + (e1[1] - e0[1]) * t)
        box(BK['vc'], q_[0], q_[1], 0.12, 0.008, 0.008, 0.96, a, MESH, faces=('f0', 'f1', 'f2', 'f3'))
    for yy in (0.35, 0.6, 0.85):
        box(BK['vc'], (e0[0] + e1[0]) / 2, (e0[1] + e1[1]) / 2, yy, math.dist(e0, e1), 0.008, 0.008, a, MESH, faces=('f0', 'f1', 'top', 'bottom'))
    for e in (e0, e1): box(BK['vc'], e[0], e[1], 0.0, 0.08, 0.55, 0.1, a, C['black'])
x, z, a = pr['roadsign']   # ROAD CLOSED AHEAD diamond on a stand
c, s = math.cos(a), math.sin(a)
SY = 0.62   # round 6c: diamond centre height (court-24 pose fit: the sign projected ~104 px / ~1 m too high)
tube(BK['vc'], [(x, z, 0.0), (x, z, SY + 0.05)], 0.025, C['black'])
for k in (-1, 1): tube(BK['vc'], [(x, z, 0.15), (x + c * 0.4 * k, z + s * 0.4 * k, 0.0)], 0.02, C['black'])
h = 0.9 / 2
q = [W(x - s * 0.0 + c * -h, z + s * -h, SY + h), W(x + c * -h, z + s * -h, SY - h), W(x + c * h, z + s * h, SY - h), W(x + c * h, z + s * h, SY + h)]
uvf = [(0.0, 0.5), (0.0, 0.0), (0.25, 0.0), (0.25, 0.5)]
BK['signs'].face(q, WHITE, uvf); BK['signs'].face(q[::-1], WHITE, [(0.52, 0.1)] * 4)

# ================================================================== the sunken dock (floor at DY), ramp, walls, rails, fences
ramp = P['ramp']; floor = P['floor']; pit = P['pit']
(t0, t1), (b0, b1) = ramp['top'], ramp['bot']
def _sd(a, b, p, ref):
    nx_, nz_ = -(b[1] - a[1]), b[0] - a[0]; L = math.hypot(nx_, nz_)
    v = ((p[0] - a[0]) * nx_ + (p[1] - a[1]) * nz_) / L; r = ((ref[0] - a[0]) * nx_ + (ref[1] - a[1]) * nz_)
    return v if r > 0 else -v
def ramp_y(x, z):
    """ruled surface: 0 on the drive-edge chord t0-t1, DY on the bottom line b0-b1 (same formula as court_plan / JS pitY)"""
    s1 = _sd(t0, t1, (x, z), b0); s2 = _sd(b0, b1, (x, z), t0)
    t = 0.0 if s1 <= 0 else 1.0 if s2 <= 0 else s1 / (s1 + s2)
    return DY * t
# dock floor + ramp: worn light-grey asphalt (owner: court-22 is asphalt, not concrete / turf)
flat(BK['tint'], [floor], DY, C['rasph'])
NI, NJ = 16, 4
G = [[None] * (NJ + 1) for _ in range(NI + 1)]
for i in range(NI + 1):
    f = i / NI
    na = (t0[0] + (b0[0] - t0[0]) * f, t0[1] + (b0[1] - t0[1]) * f); sa = (t1[0] + (b1[0] - t1[0]) * f, t1[1] + (b1[1] - t1[1]) * f)
    for j in range(NJ + 1):
        k = j / NJ; x, z = na[0] + (sa[0] - na[0]) * k, na[1] + (sa[1] - na[1]) * k
        G[i][j] = W(x, z, ramp_y(x, z))
for i in range(NI):
    for j in range(NJ):
        for tri in ((G[i][j], G[i + 1][j], G[i + 1][j + 1]), (G[i][j], G[i + 1][j + 1], G[i][j + 1])):
            vs = list(tri)
            if ((vs[1] - vs[0]).cross(vs[2] - vs[0])).z < 0: vs = vs[::-1]
            BK['tint'].face(vs, C['rasph'])
# flat sliver between the chord and the (curved) drive edge
from shapely.geometry import Polygon as _SP
_sl = _SP(ramp['poly']).difference(_SP([t0, t1, b1, b0]).buffer(0.003))
for q in ([_sl] if _sl.geom_type == 'Polygon' else list(getattr(_sl, 'geoms', []))):
    if q.geom_type == 'Polygon' and q.area > 0.01: flat(BK['tint'], [[list(p) for p in list(q.exterior.coords)[:-1]]], 0.0, C['rasph'])
# retaining walls: inner faces of the pit perimeter from the local floor/ramp level up to grade, + coping
from shapely.geometry import Polygon as SP, Point as SPt, LineString as SL
PIT = SP(pit); SNELLF = SL([(139.7, 132.5), (149.5, 151.7)])
NEL = SL([(p[0], p[1]) for p in P['nwall']])
pr_ = pit + [pit[0]]
for i in range(len(pit)):
    a, b = pr_[i], pr_[i + 1]
    mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    if SL([t0, t1]).distance(SPt(mid)) < 0.05: continue                     # ramp top: open
    if NEL.distance(SPt(a)) < 0.03 and NEL.distance(SPt(b)) < 0.03: continue   # court side: stepped wall + grass strip (below)
    _ra = SP(ramp['poly']).buffer(0.05)
    if _ra.contains(SPt(a)) and _ra.contains(SPt(b)) and ramp_y(*a) > -0.03 and ramp_y(*b) > -0.03: continue   # drive edge / zero-height
    on_facade = SNELLF.distance(SPt(mid)) < 0.3
    n = max(1, int(math.dist(a, b) / 1.0))
    for k in range(n):
        p0 = (a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); p1 = (a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n)
        y0a, y0b = (ramp_y(*p0) if SP(ramp['poly']).buffer(0.05).contains(SPt(p0)) else DY), (ramp_y(*p1) if SP(ramp['poly']).buffer(0.05).contains(SPt(p1)) else DY)
        q = [W(p0[0], p0[1], y0a), W(p1[0], p1[1], y0b), W(p1[0], p1[1], 0.0), W(p0[0], p0[1], 0.0)]
        # face must point into the pit
        cen = SP(pit).representative_point(); inside = W(mid[0], mid[1], 0) + (W(cen.x, cen.y, 0) - W(mid[0], mid[1], 0)).normalized() * 0.1
        nrm = (q[1] - q[0]).cross(q[3] - q[0]); toward = W(cen.x, cen.y, 0) - W(mid[0], mid[1], 0); toward.z = 0
        if nrm.dot(toward) < 0: q = q[::-1]
        BK['tint'].face(q, C['dockwall'] if on_facade else vcol('#d0cdc4'))
    if not on_facade:   # coping (granite) on the wall top, outside the pit edge
        dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz) or 1
        nx, nz = dz / L, -dx / L
        if PIT.contains(SPt(mid[0] + nx * 0.2, mid[1] + nz * 0.2)): nx, nz = -nx, -nz
        q = [W(a[0], a[1], 0.15), W(b[0], b[1], 0.15), W(b[0] + nx * 0.3, b[1] + nz * 0.3, 0.15), W(a[0] + nx * 0.3, a[1] + nz * 0.3, 0.15)]
        if ((q[1] - q[0]).cross(q[2] - q[0])).z < 0: q = q[::-1]
        BK['granite'].face(q, WHITE)
        q2 = [W(a[0], a[1], 0.0), W(b[0], b[1], 0.0), W(b[0], b[1], 0.15), W(a[0], a[1], 0.15)]
        nrm = (q2[1] - q2[0]).cross(q2[3] - q2[0]); tw = W(-nx, -nz, 0) - W(0, 0, 0)
        if nrm.dot(Vector((-nx, nz, 0))) < 0: q2 = q2[::-1]
        BK['granite'].face(q2, WHITE)
# loading-dock wall on the Snell facade: concrete, 3 dark roll-up doors with black bumpers
fa = P['props']['facade']['a']; fu = P['props']['facade']['u']; fp = P['props']['facade']['p']
def Fp(s_, t_): return (fa[0] + fu[0] * s_ + fp[0] * t_, fa[1] + fu[1] * s_ + fp[1] * t_)
fyaw = math.atan2(fu[1], fu[0])
DT = P['props'].get('dockx', {}).get('t', 0.0)
# round 6: one-storey dock extension in front of Snell's facade (doors on its face; BPDA ortho: dark low roof)
if 'dockx' in P['props']:
    dx_ = P['props']['dockx']; s0_, s1_, top_ = dx_['s0'], dx_['s1'], dx_['top']
    mx_, mz_ = Fp((s0_ + s1_) / 2, (DT - 0.3) / 2)
    box(BK['tint'], mx_, mz_, DY, s1_ - s0_, DT + 0.3, top_ - DY, fyaw, vcol('#cdc9c0'), faces=('f0', 'f1', 'f2', 'f3'))
    box(BK['vc'], mx_, mz_, top_, s1_ - s0_ + 0.1, DT + 0.4, 0.06, fyaw, vcol('#3b3c3e'))                       # dark membrane roof
    box(BK['vc'], *Fp((s0_ + s1_) / 2, DT + 0.03), top_ - 0.25, s1_ - s0_ + 0.1, 0.1, 0.25, fyaw, vcol('#bdb9b0'))   # coping band
    box(BK['vc'], *Fp((s0_ + s1_) / 2, DT + 0.02), DY + 2.95, s1_ - s0_ - 0.2, 0.06, 0.55, fyaw, vcol('#2c2e30'))  # louvre band over the doors
    for k_ in range(int((s1_ - s0_) / 0.12)):
        box(BK['vc'], *Fp(s0_ + 0.1 + k_ * 0.12, DT + 0.055), DY + 2.97, 0.03, 0.02, 0.5, fyaw, vcol('#55585a'))
for s_ in P['props']['dockdoors']:
    cx_, cz_ = Fp(s_, DT + 0.03)
    box(BK['vc'], cx_, cz_, DY + 0.0, 3.0, 0.04, 2.75, fyaw, C['door'])
    for k in range(10): box(BK['vc'], cx_, cz_, DY + 0.25 + k * 0.27, 3.0, 0.06, 0.02, fyaw, vcol('#5c5e60'))
    for sd in (-1.7, 1.7):
        bx_, bz_ = Fp(s_ + sd, DT + 0.15); box(BK['vc'], bx_, bz_, DY + 0.3, 0.25, 0.3, 0.6, fyaw, C['bumper'])
    lx, lz = Fp(s_, DT + 0.15); box(BK['lamp'], lx, lz, DY + 2.85, 0.35, 0.12, 0.1, fyaw, WHITE)
# box trucks (white cab-over), compactor, chiller block on a steel stand, temporary banner fence
def truck(x, z, a, DY, bk):
    """white cab-over box truck (owner photos court-22/24: Isuzu-type cab, tall white box backed into the dock)"""
    c, s = math.cos(a), math.sin(a)
    def T(u, v): return (x + c * u - s * v, z + s * u + c * v)
    def B(u, v, y0, lu, wv, h, col, faces='all'):
        px, pz = T(u, v); box(bk, px, pz, DY + y0, lu, wv, h, a, col, faces=faces)
    # u along the truck (front = +u, up the ramp), v across; box 5.4 m, cab 1.9 m
    B(-1.15, 0, 0.98, 5.4, 2.46, 2.32, C['truck'])                       # box body (top ~3.3 m)
    B(-1.15, 0, 3.27, 5.44, 2.5, 0.05, vcol('#d8d8d4'))                  # roof rim
    B(-1.15, 0, 0.92, 5.3, 2.3, 0.08, vcol('#3a3b3c'))                   # box sill / floor rails
    for sd in (-1, 1): B(-1.15, sd * 1.235, 1.02, 5.36, 0.02, 0.05, vcol('#9a9c9e'))   # rub rails
    B(1.62, 0, 0.62, 0.08, 2.2, 0.36, C['black'])                        # back of cab / gap shadow
    B(2.62, 0, 0.55, 1.9, 2.08, 1.15, C['cab'])                          # cab lower
    B(2.55, 0, 1.70, 1.72, 2.0, 0.92, C['cab'])                          # cab upper (slightly set back)
    B(2.55, 0, 2.62, 1.6, 1.9, 0.06, C['cab'])                           # cab roof
    B(3.42, 0, 1.72, 0.03, 1.86, 0.82, C['glass'])                       # windscreen
    for sd in (-1, 1):
        B(2.7, sd * 1.005, 1.78, 0.95, 0.02, 0.7, C['glass'])            # door windows
        B(3.0, sd * 1.045, 0.62, 0.02, 0.02, 1.0, vcol('#8c8e90'))       # door seam
        B(3.6, sd * 0.78, 0.86, 0.04, 0.32, 0.16, vcol('#e8e4cf'))       # headlight
        B(3.0, sd * 1.22, 1.75, 0.08, 0.06, 0.42, C['black'])            # mirror
        B(3.0, sd * 1.12, 2.05, 0.05, 0.24, 0.03, C['black'])            # mirror arm
    B(3.6, 0, 0.62, 0.05, 1.3, 0.42, vcol('#1a1b1c'))                    # grille
    B(3.64, 0, 0.32, 0.14, 2.06, 0.28, vcol('#4a4c4e'))                  # bumper
    B(0.6, 0, 0.42, 6.6, 0.9, 0.36, C['black'])                          # chassis rails
    B(0.9, -0.95, 0.5, 0.9, 0.35, 0.4, vcol('#6a6c6e'))                  # fuel tank
    for u in (2.55, -1.35, -2.3):
        for sd in (-1, 1):
            r = 0.42; v0 = sd * 0.97
            ring_o = [(math.cos(2 * math.pi * k / 12) * r, math.sin(2 * math.pi * k / 12) * r) for k in range(12)]
            for k in range(12):
                p0, p1 = ring_o[k], ring_o[(k + 1) % 12]
                vv = [W(*T(u + p0[0], v0 - 0.15), DY + r + p0[1]), W(*T(u + p1[0], v0 - 0.15), DY + r + p1[1]),
                      W(*T(u + p1[0], v0 + 0.15), DY + r + p1[1]), W(*T(u + p0[0], v0 + 0.15), DY + r + p0[1])]
                ctr = W(*T(u, v0), DY + r)
                if ((vv[1] - vv[0]).cross(vv[3] - vv[0])).dot(sum(vv, Vector()) / 4 - ctr) < 0: vv = vv[::-1]
                bk.face(vv, C['tyre'])
            vo = v0 + sd * 0.15
            ring_ = [W(*T(u + q[0], vo), DY + r + q[1]) for q in ring_o]
            if ((ring_[1] - ring_[0]).cross(ring_[2] - ring_[0])).dot(W(*T(0, sd), 0) - W(*T(0, 0), 0)) < 0: ring_ = ring_[::-1]
            bk.face(ring_, C['tyre'])
            hub = [W(*T(u + q[0] * 0.55, vo + sd * 0.005), DY + r + q[1] * 0.55) for q in ring_o]
            if ((hub[1] - hub[0]).cross(hub[2] - hub[0])).dot(W(*T(0, sd), 0) - W(*T(0, 0), 0)) < 0: hub = hub[::-1]
            bk.face(hub, vcol('#b4b6b8'))
            B(u, sd * 1.0, 0.86, 1.05, 0.32, 0.06, C['black'])           # wheel arch / mudguard top
class Tilt:
    """forwards faces to a bucket after pitching them nose-up by `pitch` about the pivot (vehicle on the ramp)"""
    def __init__(self, bk, x, z, y, yaw, pitch):
        from mathutils import Matrix
        self.bk = bk; self.o = W(x, z, y); c, s = math.cos(yaw), math.sin(yaw)
        f = W(c, s, 0) - W(0, 0, 0); ax = f.cross(Vector((0, 0, 1))).normalized()
        self.M = Matrix.Rotation(pitch, 3, ax)
    def face(self, vs, col, uv=None):
        self.bk.face([self.o + self.M @ (v - self.o) for v in vs], col, uv)
for x, z, a, by, pitch in P['props']['trucks']:
    truck(x, z, a, by, Tilt(BK['vc'], x, z, by, a, pitch))
x, z, a, by, pitch = P['props']['compactor']; tb = Tilt(BK['vc'], x, z, by, a, pitch)
box(tb, x, z, by, 3.6, 2.1, 1.75, a, vcol('#18191a')); box(tb, x, z, by + 1.75, 3.2, 1.9, 0.25, a, vcol('#222324'))
c, s = math.cos(a), math.sin(a); box(tb, x - c * 1.2, z - s * 1.2, by + 1.75, 1.0, 2.0, 0.7, a, vcol('#1d1e1f'))
for x, z, a, *_r in P['props']['chillers']:
    by, pch = (list(_r) + [DY, 0.0])[:2]; tb = Tilt(BK['vc'], x, z, by, a, pch)   # round 7: on the upper ramp, pitched with it
    c, s_ = math.cos(a), math.sin(a)
    box(tb, x, z, by + 0.25, 7.2, 2.3, 0.55, a, vcol('#2a2b2d'))                  # trailer chassis
    for du in (-2.6, 2.4):
        for dv in (-0.95, 0.95):
            cyl(tb, x + c * du - s_ * dv, z + s_ * du + c * dv, by, 0.4, 0.4, 0.3, 10, C['tyre'], top=False)
    box(tb, x, z, by + 0.8, 7.2, 2.5, 0.12, a, C['frame'])                        # deck
    box(tb, x, z, by + 0.92, 7.0, 2.45, 2.55, a, C['chill'])                     # white chiller housing
    for sd in (-1, 1):
        box(tb, x - s_ * sd * 1.235, z + c * sd * 1.235, by + 1.25, 6.4, 0.03, 1.7, a, C['fan'])   # side coil louvres
        for k in range(4): box(tb, x + c * (-2.6 + k * 1.7) - s_ * sd * 1.24, z + s_ * (-2.6 + k * 1.7) + c * sd * 1.24, by + 1.0, 0.06, 0.03, 2.4, a, vcol('#d6d6d2'))
    for k in range(4): cyl(tb, x + c * (-2.55 + k * 1.7), z + s_ * (-2.55 + k * 1.7), by + 3.47, 0.55, 0.55, 0.12, 12, C['fan'])   # top fans
    ex, ez = x + c * 3.51, z + s_ * 3.51                                                  # plain end panel facing up the ramp
    box(tb, ex, ez, by + 1.0, 0.02, 2.2, 2.3, a, vcol('#f7f7f4'))
# temporary scrim fence + banner in front of the chillers (faces the ramp)
(fx0, fz0), (fx1, fz1) = P['props']['scrim']
SY = sum(P['props'].get('scrimY', [DY, DY])) / 2; L = math.dist((fx0, fz0), (fx1, fz1)); a = math.atan2(fz1 - fz0, fx1 - fx0)
box(BK['vc'], (fx0 + fx1) / 2, (fz0 + fz1) / 2, SY, L, 0.03, 2.0, a, C['scrim'])
for t in (0, 0.5, 1): cyl(BK['vc'], fx0 + (fx1 - fx0) * t, fz0 + (fz1 - fz0) * t, SY, 0.03, 0.03, 2.05, 6, vcol('#808284'))
c, s = math.cos(a), math.sin(a); nx, nz = s, -c                  # banner on the ramp side (+x)
if nx < 0: nx, nz = -nx, -nz
q = [W(fx0 + nx * 0.03, fz0 + nz * 0.03, SY + 0.3), W(fx1 + nx * 0.03, fz1 + nz * 0.03, SY + 0.3), W(fx1 + nx * 0.03, fz1 + nz * 0.03, SY + 1.8), W(fx0 + nx * 0.03, fz0 + nz * 0.03, SY + 1.8)]
uvb = [(0.68, 0.5), (0.0, 0.5), (0.0, 1.0), (0.68, 1.0)]   # u runs right-to-left along fx0->fx1 (text read from the ramp)
if ((q[1] - q[0]).cross(q[3] - q[0])).dot(Vector((nx, -nz, 0))) < 0: q = [q[1], q[0], q[3], q[2]]; uvb = [uvb[1], uvb[0], uvb[3], uvb[2]]
BK['signs'].face(q, WHITE, uvb)
# galvanised pipe rails on top of the ramp side walls; black picket fence on the floor edges at grade
def rail_line(pts):
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]; L = math.dist(a, b); n = max(1, int(L / 1.8))
        for k in range(n + 1):
            p = (a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); tube(BK['metal'], [(p[0], p[1], 0.15), (p[0], p[1], 1.07)], 0.024, C['galv'])
        for y in (1.07, 0.6): tube(BK['metal'], [(a[0], a[1], y), (b[0], b[1], y)], 0.024, C['galv'])
def picket(pts, h=1.2):
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]; L = math.dist(a, b); n = max(1, int(L / 0.13))
        for k in range(n + 1):
            p = (a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)
            box(BK['vc'], p[0], p[1], 0.15, 0.018, 0.018, h, 0, C['black'], faces=('f0', 'f1', 'f2', 'f3', 'top'))
        for y in (0.3, h + 0.05):
            aa = math.atan2(b[1] - a[1], b[0] - a[0]); box(BK['vc'], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, y, L, 0.03, 0.04, aa, C['black'])
        if i % 3 == 0: box(BK['vc'], a[0], a[1], 0.15, 0.06, 0.06, h + 0.15, 0, C['black'])
pN, pS = P['pitN'], P['pitS']
rampN = [p for p in pN if SP(ramp['poly']).buffer(0.05).contains(SPt(p))]
floorN = [p for p in pN if not SP(ramp['poly']).buffer(0.05).contains(SPt(p)) or p == pN[1]]
for run_ in pr['drivefence']:   # round 6b: drive-edge picket on a granite curb
    for i in range(len(run_) - 1):
        (ax_, az_), (bx_, bz_) = run_[i], run_[i + 1]
        box(BK['granite'], (ax_ + bx_) / 2, (az_ + bz_) / 2, 0.0, math.dist((ax_, az_), (bx_, bz_)) + 0.3, 0.3, 0.15, math.atan2(bz_ - az_, bx_ - ax_), vcol('#b9b6ae'))
    picket(run_)
picket(P['tipfence'])   # black picket on island 22's south curb between the mouth's north bollard and the tip (court-22)
# round 6: black picket along the island's ramp edge (court-22) = the island curb above the court-side grass strip
picket([(p[4], p[5]) for p in P['nwall'] if p[3] > -0.85])   # where the wall is shallow (court-22 view); cable rail below
# ---- court side (round 5): stepped concrete retaining wall (top ~1 m above the ramp, stepping down 0.45 m at a time,
# flush with grade near the mouth), concrete wall cap, grass strip sloping from the island curb to the wall top, and a
# galvanised pipe + cable rail on the wall top that follows it down
NW = P['nwall']
CONC = vcol('#c9c5bc'); CAPC = vcol('#d6d2c9')
def _q(bk, vs, col, up=None, inward=None):
    n = (vs[1] - vs[0]).cross(vs[2] - vs[0])
    if up is not None and n.dot(up) < 0: vs = vs[::-1]
    bk.face(vs, col)
for i in range(len(NW) - 1):
    a, b = NW[i], NW[i + 1]
    xa, za, ysa, yta, oxa, oza, nxa, nza = a; xb, zb, ysb, ytb, oxb, ozb, nxb, nzb = b
    yt = max(yta, ytb) if abs(yta - ytb) > 1e-3 else yta                        # a step falls at the segment end
    inward = Vector((-(nxa + nxb) / 2, (nza + nzb) / 2, 0))                    # Blender xy of the pit-ward normal
    # wall face (pit side) from the surface up to the wall top
    _q(BK['tint'], [W(xa, za, ysa), W(xb, zb, ysb), W(xb, zb, yt), W(xa, za, yt)], CONC, up=-inward * -1)
    # wall cap 0.25 m
    ca, cb = (xa + nxa * 0.25, za + nza * 0.25), (xb + nxb * 0.25, zb + nzb * 0.25)
    _q(BK['tint'], [W(xa, za, yt), W(xb, zb, yt), W(*cb, yt), W(*ca, yt)], CAPC, up=Vector((0, 0, 1)))
    if abs(yta - ytb) > 1e-3:   # riser where the wall top steps down
        lo = min(yta, ytb)
        _q(BK['tint'], [W(xb, zb, lo), W(*cb, lo), W(*cb, yt), W(xb, zb, yt)], CAPC, up=Vector((xb - xa, -(zb - za), 0)) * (1 if yta > ytb else -1))
    # grass strip from the cap's back edge (wall top) up to the island curb at grade
    if yt < -1e-3 or yta < -1e-3 or ytb < -1e-3:
        _q(BK['tint'], [W(*ca, yt), W(*cb, yt), W(oxb, ozb, 0.0), W(oxa, oza, 0.0)], C['lawn'], up=Vector((0, 0, 1)))
# pipe + cable rail on the wall top (posts every ~1.8 m, top pipe 1.07 m above the wall top, 3 cables)
rp = []
acc = 9.0
for i, p_ in enumerate(NW):
    if i > 0: acc += math.dist(NW[i - 1][:2], p_[:2])
    if p_[3] > -0.85: acc = 9.0; continue          # cable rail only where the wall top is >= 0.9 m down (picket above)
    if acc >= 1.75 or i == len(NW) - 1:
        rp.append((p_[0] + p_[6] * 0.12, p_[1] + p_[7] * 0.12, p_[3])); acc = 0.0
for x, z, yt in rp: tube(BK['metal'], [(x, z, yt), (x, z, yt + 1.07)], 0.024, C['galv'])
for i in range(len(rp) - 1):
    (xa, za, ya), (xb, zb, yb) = rp[i], rp[i + 1]
    tube(BK['metal'], [(xa, za, ya + 1.07), (xb, zb, yb + 1.07)], 0.024, C['galv'])
    for h in (0.3, 0.55, 0.8): tube(BK['metal'], [(xa, za, ya + h), (xb, zb, yb + h)], 0.006, vcol('#8d9194'), 4)
# steel trench grate across the ramp mouth
(gx0, gz0), (gx1, gz1) = pr['grate']
gl = math.dist((gx0, gz0), (gx1, gz1)); ga = math.atan2(gz1 - gz0, gx1 - gx0)
gy = ramp_y((gx0 + gx1) / 2, (gz0 + gz1) / 2)
box(BK['vc'], (gx0 + gx1) / 2, (gz0 + gz1) / 2, gy - 0.02, gl, 0.42, 0.035, ga, vcol('#2b2d2f'))
for k in range(int(gl / 0.1)):
    t_ = (k + 0.5) / int(gl / 0.1); box(BK['vc'], gx0 + (gx1 - gx0) * t_, gz0 + (gz1 - gz0) * t_, gy + 0.012, 0.03, 0.38, 0.01, ga, vcol('#505356'))
rampS = [p for p in pS if SP(ramp['poly']).buffer(0.05).contains(SPt(p))]
rail_line(rampS if len(rampS) >= 2 else pS[-2:])
picket([p for p in pS if not SP(ramp['poly']).buffer(0.05).contains(SPt(p))] + ([rampS[0]] if rampS else []))

# ------------------------------------------------------------------ finish + save
coll = bpy.context.scene.collection
for k, b in BK.items(): b.finish(coll)
KB.build(coll); print('treekit tris', KB.tris)
# MB/MA/MG keep the site-core-paths material names: glb.js restores their texture colour space from the JS fallback
tot = 0
for o in coll.objects:
    o.data.calc_loop_triangles(); t = len(o.data.loop_triangles); tot += t; print('OBJ', o.name, t)
print('TOTAL tris', tot)
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True)
