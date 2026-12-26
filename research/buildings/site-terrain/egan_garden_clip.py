"""Headless Blender (terrain r2, 2026-12-24): clip the Egan garden bed of site-core-paths.blend to the Snell keep-out.
The Egan garden (egan-plan.json `garden`, OSM outline) buried the right end of Snell's e3 lower flight, the upper ADA ramp
run and the elevator platform (owner, in game). The Snell agent cut the outline to two parts that clear the stair to its
foot line (u 66.78), the ramp's outer edge, the spruce planter pocket and the platform, +0.15-0.3 m
(.agent/snell/q/egan-garden-clipped.json -> egan-plan.json `garden` = list of parts, `garden0` = the old outline).
Here, in site-core-paths.blend:
  * the sloped bed top (site-vc component inside the old outline) is clipped to the new parts; within 1.2 m of a NEW cut
    edge its height eases down to the curb top (0.30), so no cliff faces Snell
  * the granite curb (stone component on the old outline, 0.2 m wide, 0..0.30) is rebuilt just inside the new parts' outlines
  * shrubs (site-hedge lumps) whose centre is not 0.15 m inside the new parts are deleted
  * pipe-rail pieces (site-vc-metal) whose centre is inside the Snell keep-out are deleted (the egan-plan rail polyline
    loses the same stub)
usage: blender -b assets/blender/core/site-core-paths.blend --python research/buildings/site-terrain/egan_garden_clip.py
       (saves the blend; export with tools/blender/blend2glb.py). Refuses to run twice (scene flag terrain_r2_egan)."""
import bpy, bmesh, json, os, sys, math
sys.path.append('/usr/local/lib/python3.13/site-packages')
import numpy as np
from mathutils import Vector
from shapely.geometry import Polygon, Point, LineString
from shapely.ops import unary_union
from shapely import constrained_delaunay_triangles
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
sc = bpy.context.scene
if sc.get('terrain_r2_egan'): raise SystemExit('already applied')
EP = json.load(open(os.path.join(REPO, 'src/world/b/core/_site/egan-plan.json')))
G0 = Polygon(EP.get('garden0') or EP['garden']).buffer(0)
CL = json.load(open(os.path.join(REPO, '.agent/snell/q/egan-garden-clipped.json')))
G2 = unary_union([Polygon(p).buffer(0) for p in CL['garden']])
KO = Polygon(CL['snellKeepout']).buffer(0)
NEW_EDGES = G2.boundary.difference(G0.exterior.buffer(0.05))     # cut lines that are not on the old outline
print('garden %.1f -> %.1f m2, new edge length %.1f m' % (G0.area, G2.area, NEW_EDGES.length))

def comps(bm):
    seen = set(); res = []
    for f in bm.faces:
        if f.index in seen: continue
        st = [f]; comp = []; seen.add(f.index)
        while st:
            a = st.pop(); comp.append(a)
            for e in a.edges:
                for g in e.link_faces:
                    if g.index not in seen: seen.add(g.index); st.append(g)
        res.append(comp)
    return res

def centre(comp, mw):
    vs = {v for f in comp for v in f.verts}; ws = [mw @ v.co for v in vs]
    return sum(w.x for w in ws) / len(ws), -sum(w.y for w in ws) / len(ws)

def edit(name, fn):
    o = bpy.data.objects[name]; mw = o.matrix_world
    bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
    r = fn(o, mw, bm)
    bm.to_mesh(o.data); bm.free(); o.data.update()
    return r

# ---- 1. bed top: clip to G2, ease down to 0.30 near the new cut edges
def ease(x, z, y):
    d = NEW_EDGES.distance(Point(x, z))
    if d >= 1.2 or y <= 0.30: return y
    t = d / 1.2; t = t * t * (3 - 2 * t)
    return 0.30 + (y - 0.30) * t

def bed(o, mw, bm):
    mwi = mw.inverted(); uvl = bm.loops.layers.uv.active
    cl = bm.loops.layers.color.get('Col')                            # the bed's colour is a corner colour attribute
    target = [c for c in comps(bm) if G0.buffer(0.3).contains(Point(*centre(c, mw)))]
    assert len(target) == 1, len(target)
    old = target[0]; n = 0
    global NV0; bm.verts.ensure_lookup_table(); NV0 = len(bm.verts)
    for f in old:
        ws = [mw @ v.co for v in f.verts]
        fp = Polygon([(w.x, -w.y) for w in ws]).buffer(0)
        if fp.is_empty or fp.area < 1e-6: continue
        A = np.array([[w.x, -w.y, 1.0] for w in ws])
        cy = np.linalg.lstsq(A, np.array([w.z for w in ws]), rcond=None)[0]
        M = np.linalg.lstsq(A, np.array([list(l[uvl].uv) for l in f.loops]), rcond=None)[0] if uvl else None
        col = None
        if cl is not None:
            cs = [l[cl] for l in f.loops]; col = tuple(sum(c[i] for c in cs) / len(cs) for i in range(4))
        g = fp.intersection(G2)
        for gg in getattr(g, 'geoms', [g]):
            if gg.geom_type != 'Polygon' or gg.area < 1e-5: continue
            # densify the cut so the ease has vertices to act on
            gg = gg.segmentize(0.4)
            for t in constrained_delaunay_triangles(gg).geoms:
                pts = list(t.exterior.coords)[:3]
                vs = [bm.verts.new(mwi @ Vector((x, -z, ease(x, z, cy[0] * x + cy[1] * z + cy[2])))) for (x, z) in pts]
                try: nf = bm.faces.new(vs)
                except ValueError: continue
                nf.material_index = f.material_index; nf.smooth = False; nf.normal_update()
                if (mw.to_3x3() @ nf.normal).z < 0: nf.normal_flip()
                if col is not None:
                    for lp in nf.loops: lp[cl] = col
                if M is not None:
                    for lp in nf.loops:
                        w = mw @ lp.vert.co; lp[uvl].uv = (M[0][0] * w.x + M[1][0] * -w.y + M[2][0], M[0][1] * w.x + M[1][1] * -w.y + M[2][1])
                n += 1
    oldv = {v for f in old for v in f.verts}
    bmesh.ops.delete(bm, geom=old, context='FACES')
    bm.verts.ensure_lookup_table()
    bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts if v.is_valid and v.index >= NV0], dist=1e-4)   # new verts only
    return len(old), n
print('bed faces old/new', edit('site-core-paths:site-vc', bed))
_me = bpy.data.objects['site-core-paths:site-vc'].data
if _me.has_custom_normals:                                         # new faces: flat (their face normal), others unchanged
    cn = [tuple(c.vector) for c in _me.corner_normals]
    for p in _me.polygons:
        if not p.use_smooth:
            for li in p.loop_indices: cn[li] = tuple(p.normal)
    _me.normals_split_custom_set(cn)

# ---- 2. curb: replace the old outline's curb with one on each new part
def curb(o, mw, bm):
    mwi = mw.inverted(); uvl = bm.loops.layers.uv.active or bm.loops.layers.uv.new('UVMap')
    old = [c for c in comps(bm) if G0.buffer(0.3).contains(Point(*centre(c, mw)))]
    assert len(old) == 1, len(old)
    mi = old[0][0].material_index
    bmesh.ops.delete(bm, geom=old[0], context='FACES')
    def quad(ps, want):
        vs = [bm.verts.new(mwi @ Vector((x, -z, y))) for (x, z, y) in ps]
        try: f = bm.faces.new(vs)
        except ValueError: return
        f.material_index = mi; f.normal_update()
        nw = mw.to_3x3() @ f.normal
        if nw.x * want[0] + nw.y * -want[1] + nw.z * want[2] < 0: f.normal_flip()
        nx, ny = abs(f.normal.x), abs(f.normal.y)
        for lp in f.loops:
            w = mw @ lp.vert.co
            lp[uvl].uv = (w.x, -w.y) if abs(f.normal.z) > 0.5 else ((-w.y if nx > ny else w.x), w.z)
    n = 0
    def outn(a, b, c, sgn):                                           # horizontal normal of edge a-b, pointing away from c
        ex, ez = b[0] - a[0], b[1] - a[1]; nx_, nz_ = ez, -ex; mx, mz = (a[0] + b[0]) / 2 - c[0], (a[1] + b[1]) / 2 - c[1]
        k = 1 if nx_ * mx + nz_ * mz > 0 else -1
        return (nx_ * k * sgn, nz_ * k * sgn, 0.0)
    for part in getattr(G2, 'geoms', [G2]):
        cc = (part.centroid.x, part.centroid.y)
        out = part.exterior; inn = part.buffer(-0.2, join_style=2)      # curb inside the part: nothing enters the keep-out margin
        inn = max(getattr(inn, 'geoms', [inn]), key=lambda g: g.area).exterior
        po = list(out.coords); pi = list(inn.coords)
        for i in range(len(po) - 1):                                  # outer wall
            (ax, az), (bx, bz) = po[i], po[i + 1]
            quad([(ax, az, 0.0), (bx, bz, 0.0), (bx, bz, 0.30), (ax, az, 0.30)], outn(po[i], po[i + 1], cc, 1)); n += 1
        for i in range(len(pi) - 1):                                  # inner wall (down to below the bed edge)
            (ax, az), (bx, bz) = pi[i], pi[i + 1]
            quad([(ax, az, 0.30), (bx, bz, 0.30), (bx, bz, 0.0), (ax, az, 0.0)], outn(pi[i], pi[i + 1], cc, -1)); n += 1
        ring = Polygon(po, [pi]).buffer(0)                            # top
        for t in constrained_delaunay_triangles(ring).geoms:
            quad([(x, z, 0.30) for (x, z) in list(t.exterior.coords)[:3]], (0, 0, 1)); n += 1
    return n
print('curb faces', edit('site-core-paths:stone', curb))

# ---- 3. shrubs outside the new parts, 4. rail pieces in the keep-out
def drop(test):
    def f(o, mw, bm):
        kill = [c for c in comps(bm) if test(Point(*centre(c, mw)))]
        bmesh.ops.delete(bm, geom=list({ff for c in kill for ff in c}), context='FACES')
        return len(kill)
    return f
G2in = G2.buffer(-0.15)
print('shrubs dropped', edit('site-core-paths:site-hedge', drop(lambda p: G0.buffer(0.5).contains(p) and not G2in.contains(p))))
print('rail pieces dropped', edit('site-core-paths:site-vc-metal', drop(lambda p: KO.buffer(0.05).contains(p))))

# ---- report anything of this blend still above 0.07 whose part centre is inside the keep-out
for o in bpy.data.objects:
    if o.type != 'MESH': continue
    bm = bmesh.new(); bm.from_mesh(o.data); mw = o.matrix_world
    for c in comps(bm):
        x, z = centre(c, mw)
        if KO.buffer(-0.02).contains(Point(x, z)):
            top = max((mw @ v.co).z for f in c for v in f.verts)
            if top > 0.07: print('  STILL IN KEEP-OUT', o.name, '(%.1f, %.1f) top %.2f' % (x, z, top))
    bm.free()
sc['terrain_r2_egan'] = 1
bpy.ops.wm.save_mainfile()
print('saved')
