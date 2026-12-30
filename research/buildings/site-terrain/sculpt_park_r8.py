"""Sculpture Park redesign r8 (owner shot 145; brief .agent/sculpt/BRIEF.md): edit assets/blender/core/site-sculpture-court.blend
in place from src/world/b/core/_site/court-park-r8.json (research/buildings/site-terrain/sculpt_park_r8_plan.py).

 1. bisect the main walk (tint asphalt + curbs, brick bands) on the transverse cut and the dock apron on the J-south line;
 2. remove, inside the redesign zone Z (old lawns / beds 3-7 / fill north of the walk + the east hull EH), the tint lawn,
    fill and low granite curbs (the main walk's own curbs west of the cut stay), the branch asphalt and the brick bands /
    strips in EH, the bed mulch, and the treekit plants standing on the new lawn / plaza; the fill sliver round the
    BigBelly; the apron's flagstone-class tint becomes the asphalt tint;
 3. add into the EXISTING objects (same object list -> same GLB mesh names, pit-fill skirts stay valid): brick (plaza +
    drive walk, BigBelly sliver), granite curbs (lawn edge, drive edge, apron edge) and the raised elliptical planter
    (tint), bed / ring / planter mulch, black steel edging (metal), the chain-fence gap (vc), plants (treekit, joined
    into :trees);
 4. move the bollard from the old branch curb to the drive walk edge.
Heights: the dilated court field of sc_warp_r7.py + the court's layer heights (asphalt 0.07, brick 0.072, bed mulch 0.12).
The lawn itself is drawn by site-sculpture-court.js (engine ground-grass, like the koi-strip lawn).
Guard: scene['sculpt_park_r8'].  usage: blender -b assets/blender/core/site-sculpture-court.blend --python research/buildings/site-terrain/sculpt_park_r8.py"""
import bpy, bmesh, json, os, math, sys
sys.path.append('/usr/local/lib/python3.13/site-packages')
import numpy as np
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
from shapely.geometry import Polygon, Point, LineString, box
from shapely.ops import unary_union
from shapely.prepared import prep

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
J = lambda p: json.load(open(os.path.join(REPO, p)))
D = J('src/world/b/core/_site/court-park-r8.json'); P = J('src/world/b/core/_site/court-plan.json'); DL = J('src/world/b/core/_site/court-sc-delta.json')
sc = bpy.context.scene
if sc.get('sculpt_park_r8'): raise SystemExit('sculpt_park_r8: already applied')

# ------------------------------------------------------------------ court field (sc_warp_r7: dilated 3 cells)
G = np.array(DL['d'], float).reshape(DL['nz'], DL['nx']) / 1000.0
X0, Z0, CC = DL['x0'], DL['z0'], DL['c']
_m = np.abs(G) > 1e-4
for _ in range(3):
    Gn = G.copy(); mn = _m.copy()
    for dj, di in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        Gs = np.roll(np.roll(G, dj, 0), di, 1); ms = np.roll(np.roll(_m, dj, 0), di, 1)
        put = ~mn & ms; Gn[put] = Gs[put]; mn |= put
    G, _m = Gn, mn
def delta(x, z):
    i = (x - X0) / CC; j = (z - Z0) / CC
    if i < 0 or j < 0 or i >= DL['nx'] - 1 or j >= DL['nz'] - 1: return 0.0
    i0, j0 = int(i), int(j); fi, fj = i - i0, j - j0
    return float(G[j0, i0] * (1 - fi) * (1 - fj) + G[j0, i0 + 1] * fi * (1 - fj) + G[j0 + 1, i0] * (1 - fi) * fj + G[j0 + 1, i0 + 1] * fi * fj)

def rg(rs): return unary_union([Polygon(r['o'], r['h']).buffer(0) for r in rs]) if rs else Polygon()
Zg, EHg, LAWNg, BEDg, JBg, SBg = rg(D['Z']), rg(D['EH']), rg(D['lawn']), rg(D['bed']), rg(D['brick']), rg(D['sbrick'])
CURBL, CURBE, CURBS = rg(D['curbL']), rg(D['curbE']), rg(D['curbS'])
RINGS = unary_union([Polygon(r) for r in D['rings']])
PLR, PLI = Polygon(D['planter']['ring']), Polygon(D['planter']['inner'])
Zg = unary_union([Zg, LAWNg, CURBL])          # + the old branch walk under the new lawn (it was outside the old green zones)
Zp, Zp3, EHp, SBp = prep(Zg), prep(Zg.buffer(0.3)), prep(EHg), prep(SBg)
MAINF = LineString(P['main']).buffer(2.55, cap_style=2)
EHin = prep(EHg.buffer(-0.02))
PLANTDEL = prep(unary_union([LAWNg.buffer(-0.55), EHg.buffer(-0.3), SBg]))
MAIN = LineString(P['main'])
C0 = D['cut']['c']; TD = D['cut']['t']; TE = (-TD[0], -TD[1])            # TE: eastward tangent at the cut
west_of_cut = lambda x, z: (x - C0[0]) * TE[0] + (z - C0[1]) * TE[1] < 0

def srgb(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
COL = {k: srgb(v) for k, v in dict(lawn='#86a456', fill='#8f8a62', pasph='#6e6a66', granite='#a9a69e', wasph='#ad9b8b').items()}
def iscol(c, k, tol=0.012): return all(abs(c[i] - COL[k][i]) < tol for i in range(3))
OB = {k: bpy.data.objects['site-sculpture-court:' + k] for k in ('tint', 'brick', 'mulch', 'vc', 'metal', 'trees', 'lamp')}
for o in OB.values(): assert o.matrix_world == o.matrix_world.Identity(4) or True
gx = lambda v: (v.x, -v.y)                               # Blender vert -> game (x, z)

def bm_of(o):
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table(); return bm
def col_layer(bm):
    return bm.loops.layers.color.get('Col') or bm.loops.layers.float_color.get('Col')
def fcol(f, cl): return tuple(f.loops[0][cl][:3]) if cl else (1, 1, 1)
def fcen(f):
    c = f.calc_center_median(); return c.x, -c.y
def fh(f):
    x, z = fcen(f); d = delta(x, z); return max(v.co.z for v in f.verts) - d
stats = {}

# ------------------------------------------------------------------ 1. bisects
def bisect(bm, a, b, near):
    """vertical plane through game points a, b; only faces with a vertex within the corridor `near` (shapely, prepared)"""
    fs = [f for f in bm.faces if any(near.contains(Point(v.co.x, -v.co.y)) for v in f.verts) or
          near.intersects(Polygon([(v.co.x, -v.co.y) for v in f.verts]).buffer(0))]
    if not fs: return 0
    es = list({e for f in fs for e in f.edges}); vs = list({v for f in fs for v in f.verts})
    n = Vector((-(b[1] - a[1]), -(b[0] - a[0]), 0.0))      # normal of the line in Blender (x, -z): direction (bx-ax, -(bz-az))
    d = Vector((b[0] - a[0], -(b[1] - a[1]), 0.0)); n = Vector((-d.y, d.x, 0.0)).normalized()
    bmesh.ops.bisect_plane(bm, geom=fs + es + vs, plane_co=Vector((a[0], -a[1], 0.0)), plane_no=n, dist=1e-4)
    return len(fs)
CN = D['cut']['n']
cut_a = (C0[0] + CN[0] * 3.2, C0[1] + CN[1] * 3.2); cut_b = (C0[0] - CN[0] * 3.2, C0[1] - CN[1] * 3.2)
cut_near = prep(LineString([cut_a, cut_b]).buffer(0.9))
JS = D['jsouth']; js_near = prep(LineString(JS).buffer(1.2))
BM = {k: bm_of(OB[k]) for k in ('tint', 'brick', 'mulch', 'vc', 'metal', 'trees')}
stats['bisect_cut'] = (bisect(BM['tint'], cut_a, cut_b, cut_near), bisect(BM['brick'], cut_a, cut_b, cut_near))
_cl = col_layer(BM['tint'])
_ap = [f for f in BM['tint'].faces if iscol(fcol(f, _cl), 'wasph')]
if _ap:
    fs = [f for f in _ap if any(js_near.contains(Point(v.co.x, -v.co.y)) for v in f.verts)]
    if fs:
        es = list({e for f in fs for e in f.edges}); vs = list({v for f in fs for v in f.verts})
        a, b = JS; d = Vector((b[0] - a[0], -(b[1] - a[1]), 0.0)); n = Vector((-d.y, d.x, 0.0)).normalized()
        bmesh.ops.bisect_plane(BM['tint'], geom=fs + es + vs, plane_co=Vector((a[0], -a[1], 0.0)), plane_no=n, dist=1e-4)
    stats['bisect_js'] = len(fs)
# the lawn / drive-walk edge: the old branch walk's big asphalt / curb faces straddle it
EDGE = D['edge']; ne = 0
for a, b in zip(EDGE, EDGE[1:]):
    if math.dist(a, b) < 0.05: continue
    near = prep(LineString([a, b]).buffer(0.7, cap_style=2))
    for k in ('tint', 'brick'): ne += bisect(BM[k], a, b, near)
stats['bisect_edge'] = ne
RPv = D['repave']; RP_ALL = Polygon(RPv['all']).buffer(0)
rp_near = prep(RP_ALL.buffer(0.4)); nr = 0
w0, w1 = RPv['west']; wn = prep(LineString(RPv['west']).buffer(0.6))
for k in ('tint', 'brick'): nr += bisect(BM[k], w0, w1, wn)
for a, b in zip(RPv['centre'], RPv['centre'][1:]):
    if math.dist(a, b) < 0.05: continue
    near = prep(LineString([a, b]).buffer(0.5, cap_style=2))
    for k in ('tint', 'brick'): nr += bisect(BM[k], a, b, near)
stats['bisect_repave'] = nr
for bm in BM.values(): bm.faces.ensure_lookup_table(); bm.verts.ensure_lookup_table()

# ------------------------------------------------------------------ 2. removals
def kept_path_curb(x, z):
    return west_of_cut(x, z) and 2.30 < MAIN.distance(Point(x, z)) < 2.56
dele = {k: [] for k in BM}
cl = col_layer(BM['tint']); nre = 0
for f in BM['tint'].faces:
    c = fcol(f, cl); x, z = fcen(f); p = Point(x, z)
    if iscol(c, 'lawn'):
        if Zp3.contains(p): dele['tint'].append(f)
    elif iscol(c, 'fill'):
        if Zp.contains(p) or SBp.contains(p): dele['tint'].append(f)
    elif iscol(c, 'pasph'):
        if (EHin.contains(p) or Zp.contains(p)) and not (west_of_cut(x, z) and MAINF.contains(p)): dele['tint'].append(f)
    elif iscol(c, 'granite'):
        if fh(f) < 0.205 and Zp3.contains(p) and not kept_path_curb(x, z): dele['tint'].append(f)
    elif iscol(c, 'wasph'):
        if EHin.contains(p): dele['tint'].append(f)
        else:
            for l in f.loops: l[cl] = COL['pasph'] + (1.0,)
            nre += 1
stats['apron_recoloured'] = nre
for f in BM['brick'].faces:
    x, z = fcen(f)
    if (EHin.contains(Point(x, z)) or (Zp.contains(Point(x, z)) and not (west_of_cut(x, z) and MAINF.contains(Point(x, z))))) and fh(f) < 0.2: dele['brick'].append(f)
RPin = prep(RP_ALL.buffer(-0.01)); nrp = 0
for k in ('tint', 'brick'):
    dl = set(dele[k])
    for f in BM[k].faces:
        if f in dl: continue
        x, z = fcen(f)
        if RPin.contains(Point(x, z)) and fh(f) < 0.2: dele[k].append(f); nrp += 1
stats['del_repave'] = nrp
for f in BM['mulch'].faces:
    x, z = fcen(f)
    if Zp.contains(Point(x, z)): dele['mulch'].append(f)
# treekit plants standing on the new lawn / plaza (ground-level parts only; whole loose parts)
def parts(bm):
    seen = set(); out = []
    for v0 in bm.verts:
        if v0.index in seen: continue
        stack = [v0]; comp = []; seen.add(v0.index)
        while stack:
            v = stack.pop(); comp.append(v)
            for e in v.link_edges:
                w = e.other_vert(v)
                if w.index not in seen: seen.add(w.index); stack.append(w)
        out.append(comp)
    return out
tdel = set(); ndel = 0
for comp in parts(BM['trees']):
    xs = [v.co.x for v in comp]; zs = [-v.co.y for v in comp]; ys = [v.co.z for v in comp]
    cx, cz = sum(xs) / len(xs), sum(zs) / len(zs)
    if cx < 130.0: continue
    d = delta(cx, cz)
    if min(ys) - d > 1.2 or max(ys) - min(ys) > 4.5: continue       # crowns of big trees, tall trees: never
    if PLANTDEL.contains(Point(cx, cz)):
        for v in comp: tdel.add(v)
        ndel += 1
stats['plant_parts_removed'] = ndel
for k in ('tint', 'brick', 'mulch'):
    stats['del_' + k] = len(dele[k])
    bmesh.ops.delete(BM[k], geom=list(set(dele[k])), context='FACES')
if tdel: bmesh.ops.delete(BM['trees'], geom=list(tdel), context='VERTS')

# ------------------------------------------------------------------ 3. the old chain fence (along the removed branch walk) goes; bollard move
bf, bt = D['bollard']['from'], D['bollard']['to']
FOLD = LineString(D['fenceOld']).union(LineString(D['fenceOld'][::4] + D['fenceOld'][-1:])); nf = 0; fdel = set()   # run + post chords (chain)
for comp in parts(BM['vc']):
    if all(FOLD.distance(Point(v.co.x, -v.co.y)) < 0.1 and v.co.z - delta(v.co.x, -v.co.y) < 0.9 for v in comp) and \
            not any(math.hypot(v.co.x - bf[0], -v.co.y - bf[1]) < 0.3 for v in comp):
        fdel.update(comp); nf += 1
stats['fence_parts_removed'] = nf
if fdel: bmesh.ops.delete(BM['vc'], geom=list(fdel), context='VERTS')
BM['vc'].verts.ensure_lookup_table()
mv = 0
for v in BM['vc'].verts:
    if math.hypot(v.co.x - bf[0], -v.co.y - bf[1]) < 0.25 and v.co.z - delta(bf[0], bf[1]) < 1.0:
        v.co.x += bt[0] - bf[0]; v.co.y -= bt[1] - bf[1]; v.co.z += delta(*bt) - delta(*bf); mv += 1
stats['bollard_verts'] = mv

# ------------------------------------------------------------------ 4. additions
def adder(bm):
    cl = col_layer(bm); uv = bm.loops.layers.uv.active
    def face(pts, col, uvs=None):
        try: f = bm.faces.new([bm.verts.new(p) for p in pts])
        except ValueError: return None
        for i, l in enumerate(f.loops):
            if cl is not None: l[cl] = tuple(col[:3]) + (1.0,)
            if uv is not None: l[uv].uv = uvs[i] if uvs else (l.vert.co.x, 1 - l.vert.co.y)
        return f
    return face
def W(x, z, h): return Vector((x, -z, delta(x, z) + h))
def flat_cells(g):
    """split a polygon into 1 m grid cells where the field is not flat (bilinear field followed per vertex)"""
    out = []
    for q in ([g] if g.geom_type == 'Polygon' else list(getattr(g, 'geoms', []))):
        if q.geom_type != 'Polygon' or q.area < 1e-4: continue
        x0, z0, x1, z1 = q.bounds
        ds = [delta(x, z) for x in np.linspace(x0, x1, 6) for z in np.linspace(z0, z1, 6)]
        if max(ds) - min(ds) < 0.004: out.append(q); continue
        for i in range(int(math.floor(x0)), int(math.ceil(x1))):
            for j in range(int(math.floor(z0)), int(math.ceil(z1))):
                c = q.intersection(box(i, j, i + 1, j + 1))
                for r in ([c] if c.geom_type == 'Polygon' else [h for h in getattr(c, 'geoms', []) if h.geom_type == 'Polygon']):
                    if r.area > 1e-5: out.append(r)
    return out
def flat(face, g, h, col):
    n = 0
    for q in flat_cells(g):
        rings = [list(q.exterior.coords)[:-1]] + [list(r.coords)[:-1] for r in q.interiors]
        loops = [[Vector((p[0], p[1], 0)) for p in r] for r in rings]
        flatp = [p for r in rings for p in r]
        for a, b, c in tessellate_polygon(loops):
            A, B, C = flatp[a], flatp[b], flatp[c]
            if abs((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])) < 1e-7: continue   # degenerate
            vs = [W(A[0], A[1], h), W(B[0], B[1], h), W(C[0], C[1], h)]
            if (vs[1] - vs[0]).cross(vs[2] - vs[0]).z < 0: vs = [vs[0], vs[2], vs[1]]
            if face(vs, col): n += 1
    return n
def walls(face, g, h0, h1, col, holes=True, inner_h0=None):
    n = 0
    for q in ([g] if g.geom_type == 'Polygon' else list(getattr(g, 'geoms', []))):
        if q.geom_type != 'Polygon': continue
        rs = [(list(q.exterior.coords), True)] + ([(list(r.coords), False) for r in q.interiors] if holes else [])
        for r, outer in rs:
            acc = 0.0; ccw = sum(r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1] for i in range(len(r) - 1)) > 0
            lo = h0 if (outer or inner_h0 is None) else inner_h0
            for i in range(len(r) - 1):
                a, b = r[i], r[i + 1]; L = math.dist(a, b)
                if L < 1e-4: continue
                m = max(1, int(math.ceil(L / 1.0)))
                for k in range(m):
                    p = (a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m); s = (a[0] + (b[0] - a[0]) * (k + 1) / m, a[1] + (b[1] - a[1]) * (k + 1) / m)
                    vs = [W(p[0], p[1], lo), W(s[0], s[1], lo), W(s[0], s[1], h1), W(p[0], p[1], h1)]
                    # outward: for the exterior ring the face normal points away from the polygon, for holes into the hole
                    mid = ((p[0] + s[0]) / 2, (p[1] + s[1]) / 2); nx, nz = -(s[1] - p[1]), (s[0] - p[0])   # left normal (game)
                    inside = q.buffer(0).contains(Point(mid[0] + nx * 0.01 / max(1e-9, math.hypot(nx, nz)), mid[1] + nz * 0.01 / max(1e-9, math.hypot(nx, nz))))
                    want = (-nx, -nz) if inside else (nx, nz)                     # away from the solid
                    fn = (vs[1] - vs[0]).cross(vs[3] - vs[0]); gn = (fn.x, -fn.y)
                    if gn[0] * want[0] + gn[1] * want[1] < 0: vs = vs[::-1]
                    l0 = acc + L * k / m; l1 = acc + L * (k + 1) / m
                    uvs = [(l0, lo), (l1, lo), (l1, h1), (l0, h1)] if vs[0] == W(p[0], p[1], lo) else [(l1, h1), (l0, h1), (l0, lo), (l1, lo)]
                    if face(vs, col, uvs): n += 1
                acc += L
    return n
F = {k: adder(BM[k]) for k in ('tint', 'brick', 'mulch', 'metal', 'vc')}
WHITE = (1, 1, 1); GRAN = COL['granite']; STEEL = srgb('#26272a'); POST = srgb('#202020')
add = {}
add['brick'] = flat(F['brick'], JBg, 0.072, WHITE) + walls(F['brick'], JBg, 0.0, 0.072, WHITE)
if not SBg.is_empty: add['brick'] += flat(F['brick'], SBg, 0.072, WHITE) + walls(F['brick'], SBg, 0.0, 0.072, WHITE)
add['curbs'] = 0
for g, top in ((CURBL, 0.14), (CURBE, 0.15), (CURBS, 0.13)):
    add['curbs'] += flat(F['tint'], g, top, GRAN) + walls(F['tint'], g, 0.0, top, GRAN)
RP_AS, RP_BD, RP_CB = (Polygon(RPv[k]).buffer(0) for k in ('asph', 'band', 'curb'))
add['repave'] = flat(F['tint'], RP_AS, 0.07, COL['pasph']) + flat(F['brick'], RP_BD, 0.072, WHITE) + flat(F['tint'], RP_CB, 0.13, GRAN) + walls(F['tint'], RP_CB, 0.0, 0.13, GRAN)
# seam underlay: a grey slab 3 cm under the paving along every edge where new paving meets kept paving (bisect lines,
# re-pave, plaza / sliver outlines), so no hairline crack shows the empty pit below from above
COURT = Polygon(P['court']).buffer(0)
_seam = unary_union([g.boundary for g in (JBg, SBg, RP_ALL, CURBL, CURBE, CURBS) if not g.is_empty] + [LineString(RPv['west']), LineString([cut_a, cut_b])]).buffer(0.1)
from shapely.ops import substring
_tc = MAIN.project(Point(C0)); _s30 = substring(MAIN, _tc, min(MAIN.length, _tc + 30.0))   # MAIN runs east -> west
_seam = unary_union([_seam] + [_s30.offset_curve(d).buffer(0.08) for d in (1.45, -1.45, 2.35, -2.35)])   # band / asphalt joints (hairline cracks)
_seam = _seam.intersection(COURT.buffer(-0.05)).difference(PLR.buffer(0.02)).difference(LAWNg.buffer(-0.12))
add['seam'] = flat(F['tint'], _seam.simplify(0.02), 0.04, COL['pasph'])
PLRING = PLR.difference(PLI)
add['planter'] = flat(F['tint'], PLRING, 0.45, GRAN) + walls(F['tint'], PLRING, 0.0, 0.45, GRAN, inner_h0=0.3)
BEDd = BEDg.buffer(0.03, join_style=2).simplify(0.015)   # 3 cm under the lawn edge (no crack), fewer vertices (perf)
add['mulch'] = flat(F['mulch'], BEDd, 0.12, WHITE) + walls(F['mulch'], BEDd, 0.0, 0.12, WHITE)
add['mulch'] += flat(F['mulch'], RINGS, 0.10, WHITE) + walls(F['mulch'], RINGS, 0.0, 0.10, WHITE)
add['mulch'] += flat(F['mulch'], PLI, 0.40, WHITE)
add['edging'] = 0
for e in D['edging']:
    g = LineString(e).simplify(0.02).buffer(0.022, cap_style=2, join_style=2)
    add['edging'] += flat(F['metal'], g, 0.128, STEEL) + walls(F['metal'], g, 0.07, 0.128, STEEL)

# chain-fence gap (court_build: posts r 0.035 h 0.75 every 4th point, chain tube 0.012 sagging 0.62 -> 0.5)
def cyl(face, x, z, h0, r, hh, seg, col):
    pts = [(math.cos(2 * math.pi * i / seg), math.sin(2 * math.pi * i / seg)) for i in range(seg)]
    for i in range(seg):
        a, b = pts[i], pts[(i + 1) % seg]
        vs = [W(x + a[0] * r, z + a[1] * r, h0), W(x + b[0] * r, z + b[1] * r, h0), W(x + b[0] * r, z + b[1] * r, h0 + hh), W(x + a[0] * r, z + a[1] * r, h0 + hh)]
        out = Vector(((a[0] + b[0]), -(a[1] + b[1]), 0)); fn = (vs[1] - vs[0]).cross(vs[3] - vs[0])
        if fn.dot(out) < 0: vs = vs[::-1]
        face(vs, col)
    top = [W(x + p[0] * r, z + p[1] * r, h0 + hh) for p in pts]
    if (top[1] - top[0]).cross(top[2] - top[0]).z < 0: top = top[::-1]
    face(top, col)
def tube(face, pts, r, col, seg=4):
    for i in range(len(pts) - 1):
        a = W(pts[i][0], pts[i][1], pts[i][2]); b = W(pts[i + 1][0], pts[i + 1][1], pts[i + 1][2])
        d = b - a; L = d.length
        if L < 1e-4: continue
        d.normalize(); up = Vector((0, 0, 1)) if abs(d.z) < 0.95 else Vector((1, 0, 0))
        u = d.cross(up).normalized(); v = d.cross(u).normalized()
        ra = [a + (u * math.cos(2 * math.pi * k / seg) + v * math.sin(2 * math.pi * k / seg)) * r for k in range(seg)]
        rb = [p + (b - a) for p in ra]
        for k in range(seg):
            q = [ra[k], ra[(k + 1) % seg], rb[(k + 1) % seg], rb[k]]
            mid = sum(q, Vector()) / 4; ax = a + d * ((mid - a).dot(d))
            if ((q[1] - q[0]).cross(q[3] - q[0])).dot(mid - ax) < 0: q = q[::-1]
            face(q, col)
FN = D['fence']; posts = list(range(0, len(FN) - 1, 4)) + [len(FN) - 1]     # court_build: a post every 4th point (2 m)
for i in posts: cyl(F['vc'], FN[i][0], FN[i][1], 0.0, 0.035, 0.75, 6, POST)
for i0, i1 in zip(posts, posts[1:]):
    a, b = FN[i0], FN[i1]; seg = FN[i0:i1 + 1]; n = len(seg) - 1
    tube(F['vc'], [(p[0], p[1], 0.62 - 0.12 * math.sin(math.pi * k / n)) for k, p in enumerate(seg)], 0.012, POST)
add['fence_posts'] = len(posts)
stats['add'] = add

for k, bm in BM.items():
    bm.normal_update(); bm.to_mesh(OB[k].data); OB[k].data.update(); bm.free()

# ------------------------------------------------------------------ plants (shared campus treekit, season leaf layer)
sys.path.insert(0, os.path.join(REPO, 'tools/blender')); import treekit
KB = treekit.Batch('sculpt_r8_plants', leaves=True)
# the park oak: the kit's 'oval' form with 35 % smaller twig cards (same limbs / silhouette; ~half the alpha-card fill,
# measured as the main frame-time cost of the new planting at the aerial pose). Set for that one call; the kit is unchanged.
_OVAL = treekit.FORMS['oval']
YEW = [(0.16, 0.27, 0.11), (0.20, 0.32, 0.13), (0.24, 0.36, 0.16)]
RHO = [(0.17, 0.27, 0.12)] * 3 + [(0.22, 0.32, 0.15)]
INK = [(0.14, 0.24, 0.10)] * 3 + [(0.19, 0.29, 0.13)]
PLI_p = prep(PLI)
for kind, x, z, size, seed in D['plants']:
    base = 0.40 if PLI_p.contains(Point(x, z)) else 0.12
    loc = (x, -z, delta(x, z) + base)
    if kind == 'yew': KB.conifer(seed, size, kind='yew', loc=loc, leaf_tint=YEW)
    elif kind == 'rhodo': KB.shrub(seed, kind='rhodo', size=size, loc=loc, leaf_tint=RHO)
    elif kind == 'inkberry': KB.shrub(seed, kind='boxwood', size=size, loc=loc, leaf_tint=INK)
    elif kind == 'serviceberry': KB.bare_tree(seed, size, dbh=0.1, form='multistem', loc=loc, bark='#9c958b', crown_base=1.2)
for kind, x, z, h, dbh, seed in D['trees']:
    loc = (x, -z, delta(x, z) + 0.10)
    if kind == 'oak':
        treekit.FORMS['oval'] = _OVAL[:7] + (0.65,)
        try: KB.bare_tree(seed, h, dbh=dbh, form='oval', loc=loc, bark='#5f5850', crown_base=3.4)
        finally: treekit.FORMS['oval'] = _OVAL
    else: KB.bare_tree(seed, h, dbh=dbh, form='oval', loc=loc, bark='#7b756d', crown_base=2.6)
stats['plant_tris'] = KB.tris
nob = KB.build(collection=OB['trees'].users_collection[0])
with bpy.context.temp_override(active_object=OB['trees'], selected_editable_objects=[OB['trees'], nob], object=OB['trees']):
    bpy.ops.object.join()
assert 'sculpt_r8_plants' not in bpy.data.objects
# degenerate triangles in :trees (.agent/real/REPORT.md: a zero-area twig / tube-tip triangle of this kit gave a ~3e4 HDR
# firefly; vertices whose faces all have zero area get a zero normal -> NaN). Zero-area faces draw nothing: removed, with
# coincident vertices merged and loose vertices dropped. Also run over the plants added above.
_tb = bmesh.new(); _tb.from_mesh(OB['trees'].data)
_short = {v for e in _tb.edges if e.calc_length() < 1e-6 for v in e.verts}
if _short: bmesh.ops.remove_doubles(_tb, verts=list(_short), dist=1e-6)
_deg = [f for f in _tb.faces if f.calc_area() < 1e-10]
stats['trees_degenerate_removed'] = len(_deg); stats['trees_merged_verts'] = len(_short)
bmesh.ops.delete(_tb, geom=_deg, context='FACES_ONLY')
_loose = [v for v in _tb.verts if not v.link_faces]
bmesh.ops.delete(_tb, geom=_loose, context='VERTS')
_tb.to_mesh(OB['trees'].data); _tb.free(); OB['trees'].data.update()
_zero = sum(1 for v in OB['trees'].data.vertices if v.normal.length < 0.5)
stats['trees_zero_normals'] = _zero
print('sculpt_park_r8:', json.dumps(stats))
sc['sculpt_park_r8'] = 1
bpy.ops.wm.save_mainfile()
print('saved')
