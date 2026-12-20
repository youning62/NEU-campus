"""Builds assets/blender/core/site-ell-ring.blend from scratch: the sunken WEST + SOUTH ring round Ell / Curry (plan.py):
brick floor following the ring field, retaining walls with granite coping and black picket railings at grade, building
plinths (concrete) from the ring floor up to grade, the two 9-riser granite stairs from the Snell roundabout (red
arrows), stoops at the doors that sit at grade, the fill block under the Curry court entrance landing, the sunken lawn
along Curry's SE face, black lantern posts. Every object is named pit_ellring_* (never stencil-cut).
usage: blender -b --python research/buildings/site-ell-ring/build_blend.py -- assets/blender/core/site-ell-ring.blend
Game coords (x east, y up, z south) -> Blender (x, -z, y)."""
import bpy, math, os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import plan as P
from geom import M, MB, flat, wall, prism, box, beam, cyl, sphere, surf, vwall, tri_sub, outn, ear
OUTBLEND = os.path.abspath(sys.argv[sys.argv.index('--') + 1]) if '--' in sys.argv else os.path.join(HERE, 'site-ell-ring.blend')
PL = P.write()
F = P.field
D = P.D
COPE, COPE_W = 0.08, 0.32
MASK = [tuple(p) for p in P.MASK]; KIND = P.KIND; n = len(MASK)
STEEL, GRAN, CONC, BRICK, GRASS, MULCH = 'er_steel', 'er_granite', 'er_conc', 'er_brick', 'er_grass', 'er_mulch'

# ================================================================== 1. floor (brick) with the lawn panels cut out
import mathutils
def tess(outer, holes=()):
    loops = [[mathutils.Vector((p[0], p[1], 0)) for p in outer]] + [[mathutils.Vector((p[0], p[1], 0)) for p in h] for h in holes]
    pts = [p for L in loops for p in L]
    return [tuple((pts[i].x, pts[i].y) for i in t) for t in mathutils.geometry.tessellate_polygon(loops)]

def subdiv(tris, maxe=1.4):
    out, stack = [], list(tris)
    while stack:
        a, b, c = stack.pop()
        e = [(math.dist(a, b), 0), (math.dist(b, c), 1), (math.dist(c, a), 2)]
        L_, k = max(e)
        if L_ <= maxe: out.append((a, b, c)); continue
        if k == 0: m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); stack += [(a, m, c), (m, b, c)]
        elif k == 1: m = ((b[0] + c[0]) / 2, (b[1] + c[1]) / 2); stack += [(a, b, m), (a, m, c)]
        else: m = ((c[0] + a[0]) / 2, (c[1] + a[1]) / 2); stack += [(a, b, m), (m, b, c)]
    return out

def surf_tris(mat, tris, yfn, dy=0.0, sc=2.4):
    m = M.setdefault(mat, MB())
    for (a, b, c) in subdiv(tris):
        pts = [(q[0], yfn(*q) + dy, q[1]) for q in (a, b, c)]
        m.add(pts, [(q[0] / sc, -q[2] / sc) for q in pts], (0, 1, 0))

lawns = [[tuple(p) for p in L] for L in PL['lawns']]
surf_tris(BRICK, tess(MASK, lawns), F, 0.0)
for L in lawns:
    surf_tris(GRASS, tess(L), F, 0.03, sc=3.0)
    # granite edging round the lawn
    for i in range(len(L)):
        a, b = L[i], L[(i + 1) % len(L)]
        o = outn(L, i)
        q = [a, b, (b[0] - o[0] * 0.15, b[1] - o[1] * 0.15), (a[0] - o[0] * 0.15, a[1] - o[1] * 0.15)]
        for j in range(4):
            pass
        surf_tris(GRAN, tess(q), F, 0.08, sc=1.0)
        vwall(GRAN, a, b, lambda x, z: F(x, z) - 0.02, lambda x, z: F(x, z) + 0.08, o, step=1.0)

# ================================================================== 2. walls, coping, railings round the outline
def inward(i): return P.inward(i)

def rail_run(pts, h=1.0, gap=0.13, post=1.6):
    """black picket railing at grade (pipe top rail + bottom rail + square balusters), pts on grade (y = COPE)"""
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        beam(STEEL, (a[0], COPE + h, a[1]), (b[0], COPE + h, b[1]), 0.05)
        beam(STEEL, (a[0], COPE + 0.1, a[1]), (b[0], COPE + 0.1, b[1]), 0.03)
        L_ = math.dist(a, b); k = max(1, int(L_ / gap)); pk = max(1, int(post / gap))
        for j in range(k + (1 if i == len(pts) - 2 else 0)):
            t = j / k; x, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            beam(STEEL, (x, COPE, z), (x, COPE + h, z), 0.05 if j % pk == 0 else 0.018)

RAILS = []          # polylines at grade (also colliders)
for i in range(n):
    k = KIND[i]
    if k == 'open': continue
    a, b = MASK[i], MASK[(i + 1) % n]
    nin = inward(i)
    if k == 'bldg':
        # concrete plinth 3 cm proud of the facade, floor -> grade
        off = 0.03
        a2, b2 = (a[0] + nin[0] * off, a[1] + nin[1] * off), (b[0] + nin[0] * off, b[1] + nin[1] * off)
        vwall(CONC, a2, b2, lambda x, z: F(x, z) - 0.02, 0.02, nin, step=1.0)
        continue
    # retaining wall (concrete) + granite coping on grade outside the edge
    if max(-F(*a), -F(*b)) < 0.05: continue
    vwall(CONC, a, b, lambda x, z: F(x, z) - 0.02, COPE, nin, step=1.0)
    o = (-nin[0], -nin[1])
    q = [a, b, (b[0] + o[0] * COPE_W, b[1] + o[1] * COPE_W), (a[0] + o[0] * COPE_W, a[1] + o[1] * COPE_W)]
    prism(GRAN, q, COPE - 0.25, COPE, top=True)
    # railing 0.12 m back from the edge where the drop is > 0.35 m
    L_ = math.dist(a, b); m = max(1, int(L_ / 1.0))
    run_, cur = [], []
    for j in range(m + 1):
        t = j / m; p = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        if -F(*p) > 0.35: cur.append((p[0] + o[0] * 0.12, p[1] + o[1] * 0.12))
        elif len(cur) > 1: run_.append(cur); cur = []
        else: cur = []
    if len(cur) > 1: run_.append(cur)
    for r in run_:
        rail_run(r); RAILS.append(r)

# north boundary west of the mural stair: railing up to the stair's west rail
RAILS_N = [tuple(P.T_W), tuple(PL['railW'][1])]
rail_run([(P.T_W[0] + P.S.a[0] * 0.12, P.T_W[1] + P.S.a[1] * 0.12), (PL['railW'][1][0] + P.S.a[0] * 0.12, PL['railW'][1][1] + P.S.a[1] * 0.12)]); RAILS.append(RAILS_N)

# ================================================================== 3. roundabout stairs (red arrows): 9 risers, granite
GRAN_T = 'er_granite'
for s in PL['stairs']:
    poly = [tuple(p) for p in s['poly']]          # foot a, top a, top b, foot b
    fa, ta, tb, fb = poly
    up = (s['a'][0], s['a'][1])                   # climbing direction (away from the ring)
    L = (s['nr'] - 1) * s['run']
    for k in range(1, s['nr']):
        d0, d1 = (k - 1) * s['run'], k * s['run']
        y = -D + k * s['rise']
        q = [(fa[0] + up[0] * d0, fa[1] + up[1] * d0), (fb[0] + up[0] * d0, fb[1] + up[1] * d0),
             (fb[0] + up[0] * d1, fb[1] + up[1] * d1), (fa[0] + up[0] * d1, fa[1] + up[1] * d1)]
        prism(GRAN, q, -D - 0.02, y, top=True)
        # darker nosing strip
        qn = [q[0], q[1], (q[1][0] + up[0] * 0.05, q[1][1] + up[1] * 0.05), (q[0][0] + up[0] * 0.05, q[0][1] + up[1] * 0.05)]
        prism(STEEL, qn, y, y + 0.004, top=True)
    # top riser up to grade
    q = [(fa[0] + up[0] * L, fa[1] + up[1] * L), (fb[0] + up[0] * L, fb[1] + up[1] * L), tb, ta]
    # (the top edge is the grade line, no extra slab)
    # handrails: both sides (wall-mounted on the notch walls) + a centre rail
    w = (fb[0] - fa[0], fb[1] - fa[1]); W_ = math.hypot(*w); wu = (w[0] / W_, w[1] / W_)
    for off in (0.18, W_ / 2, W_ - 0.18):
        p0 = (fa[0] + wu[0] * off - up[0] * 0.3, fa[1] + wu[1] * off - up[1] * 0.3)
        p1 = (fa[0] + wu[0] * off + up[0] * (L + 0.3), fa[1] + wu[1] * off + up[1] * (L + 0.3))
        y0, y1 = -D + 0.92, 0.0 + 0.92
        pa = (fa[0] + wu[0] * off + up[0] * 0.1, fa[1] + wu[1] * off + up[1] * 0.1)
        pb = (fa[0] + wu[0] * off + up[0] * (L - 0.1), fa[1] + wu[1] * off + up[1] * (L - 0.1))
        beam(STEEL, (p0[0], y0, p0[1]), (pa[0], y0 + 0.05, pa[1]), 0.045)
        beam(STEEL, (pa[0], y0 + 0.05, pa[1]), (pb[0], y1 - 0.05, pb[1]), 0.045)
        beam(STEEL, (pb[0], y1 - 0.05, pb[1]), (p1[0], y1, p1[1]), 0.045)
        if off == W_ / 2:
            for (pp, yy) in ((p0, -D), (p1, 0.0), (((pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2), -D / 2)):
                beam(STEEL, (pp[0], yy, pp[1]), (pp[0], yy + 0.95, pp[1]), 0.05)

# ================================================================== 4. stoops (door landings + steps down to the floor)
for s in PL['stoops']:
    o, nn, u = s['o'], s['n'], s['u']; w2 = s['w'] / 2
    def Q(a_, d_): return (o[0] + u[0] * a_ + nn[0] * d_, o[1] + u[1] * a_ + nn[1] * d_)
    fy = s['floor']
    prism(CONC, [Q(-w2, 0), Q(w2, 0), Q(w2, s['land']), Q(-w2, s['land'])], fy - 0.02, s['top'], top=True)
    for k in range(1, s['nr']):
        d0 = s['land'] + (k - 1) * s['run']; d1 = d0 + s['run']
        y = s['top'] - k * s['rise']
        prism(CONC, [Q(-w2, d0), Q(w2, d0), Q(w2, d1), Q(-w2, d1)], fy - 0.02, y, top=True)
    # pipe rails both sides
    L = s['L']
    for a_ in (-w2 + 0.1, w2 - 0.1):
        pts = [(Q(a_, 0.05), s['top']), (Q(a_, s['land']), s['top']), (Q(a_, L), fy + s['rise'])]
        for j in range(len(pts) - 1):
            (p0, y0), (p1, y1) = pts[j], pts[j + 1]
            beam(STEEL, (p0[0], y0 + 0.9, p0[1]), (p1[0], y1 + 0.9, p1[1]), 0.045)
        for (p, y) in pts: beam(STEEL, (p[0], y, p[1]), (p[0], y + 0.92, p[1]), 0.05)

# fill block under the Curry court entrance landing (its granite landing + steps start at grade)
blk = [tuple(p) for p in PL['block']]
prism(CONC, blk, -D - 0.02, 0.0, top=False)

# ================================================================== 5. extra plinths over the accepted stairwells / forecourt
for (a, b, gaps, y0, y1) in P.PLINTHS:
    L_ = math.dist(a, b); u = ((b[0] - a[0]) / L_, (b[1] - a[1]) / L_)
    # inward = side of the ring (test a point 1 m off)
    nn = (u[1], -u[0]); mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    import plan as _p
    if not (_p.inside((mid[0] + nn[0] * 1.0, mid[1] + nn[1] * 1.0), _p.MASK) or _p.inside((mid[0] + nn[0] * 1.0, mid[1] + nn[1] * 1.0), P.FORE)):
        nn = (-nn[0], -nn[1])
    spans, s0 = [], 0.0
    for (g0, g1) in sorted(gaps):
        if g0 > s0: spans.append((s0, g0))
        s0 = max(s0, g1)
    if s0 < L_: spans.append((s0, L_))
    for (s_a, s_b) in spans:
        pa = (a[0] + u[0] * s_a + nn[0] * 0.03, a[1] + u[1] * s_a + nn[1] * 0.03)
        pb = (a[0] + u[0] * s_b + nn[0] * 0.03, a[1] + u[1] * s_b + nn[1] * 0.03)
        wall(CONC, pa, pb, y0, y1, nn)
wa, wb, wy0, wy1 = P.WINDOW_4A
u = ((wb[0] - wa[0]), (wb[1] - wa[1]))
nn = P.S.c; nn = (-nn[0], -nn[1])          # Ell's wall faces west (-t)
wall(CONC, (wa[0] + nn[0] * 0.035, wa[1] + nn[1] * 0.035), (wb[0] + nn[0] * 0.035, wb[1] + nn[1] * 0.035), wy0, wy1, nn)

# ================================================================== 6. lantern posts (black, NEU acorn-ish)
for (x, z) in PL['lamps']:
    y = F(x, z)
    cyl(STEEL, x, z, 0.16, y, y + 0.5, n=10)
    cyl(STEEL, x, z, 0.06, y + 0.5, y + 3.6, n=8)
    cyl(STEEL, x, z, 0.14, y + 3.6, y + 3.72, n=10)
    cyl('er_lamp', x, z, 0.17, y + 3.72, y + 4.2, n=10, r1=0.2)
    cyl(STEEL, x, z, 0.22, y + 4.2, y + 4.32, n=10, r1=0.05)

# ================================================================== write the .blend
bpy.ops.wm.read_factory_settings(use_empty=True)
TEX = os.path.join(HERE, 'tex')
def material(name, color, rough=0.8, metal=0.0, image=None, emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    c = tuple(int(color[i:i + 2], 16) / 255.0 for i in (1, 3, 5))
    b.inputs['Base Color'].default_value = (c[0] ** 2.2, c[1] ** 2.2, c[2] ** 2.2, 1)
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if image:
        img = bpy.data.images.load(os.path.join(TEX, image)); img.pack()
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    return m
MATS = {
    BRICK: material(BRICK, '#ffffff', 0.9, image='brick.png'),
    CONC: material(CONC, '#ffffff', 0.9, image='concrete.png'),
    GRAN: material(GRAN, '#aeaca6', 0.75),
    STEEL: material(STEEL, '#1b1c1e', 0.45, 0.6),
    GRASS: material(GRASS, '#5f7d3f', 0.95),
    'er_lamp': material('er_lamp', '#efe7d2', 0.4),
}
col = bpy.data.collections.new('site-ell-ring'); bpy.context.scene.collection.children.link(col)
tot = 0
for name, m in M.items():
    if not m.f: continue
    me = bpy.data.meshes.new('pit_ellring_' + name)
    me.from_pydata([(p[0], -p[2], p[1]) for p in m.v], [], m.f)
    uvl = me.uv_layers.new(name='UVMap')
    for fi, poly in enumerate(me.polygons):
        for li, loop in enumerate(poly.loop_indices):
            uvl.data[loop].uv = m.uv[fi][li]
    me.validate(); me.update()
    me.materials.append(MATS[name])
    ob = bpy.data.objects.new('pit_ellring_' + name, me); col.objects.link(ob)
    ob['pit'] = 1
    tot += len(me.polygons)
    print('  ', name, len(me.polygons))
os.makedirs(os.path.dirname(OUTBLEND), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUTBLEND)
print('SAVED', OUTBLEND, 'objects', len(col.objects), 'faces', tot)
json.dump({'rails': [[[round(p[0], 3), round(p[1], 3)] for p in r] for r in RAILS]}, open(os.path.join(P.REPO, 'src/world/b/core/_site-ell-ring/rails.json'), 'w'))
