"""Headless Blender (terrain r1): build assets/blender/core/site-snell-west-plaza.blend from site-core-paths.blend.
Inside the lowered Snell W plaza mask (src/world/b/core/_site/snell-w-plaza.json, snell_w_plaza.py):
  * the flat paving of site-core-paths (hardscape brick, asphalt walks, Snell west brick band / drive / stripes) is copied,
    clipped to the mask, cut into <= 1 m cells and dropped by plazaY(x,z) -> objects pit_snellw_<material>
    (pit_* = never cut by the engine's stencil; the originals under them are cut by site-snell-west-plaza.js's pit)
  * an underlay (hardscape brick, plazaY - 0.015) fills the whole mask, so nothing of the cut ground layer shows through
  * site-core-paths props standing in the mask (curbs / stone, hedges, vc, vc-metal parts) move rigidly down by plazaY at
    their centre: they are removed from site-core-paths.blend (saved) and re-created in the new blend as pit_snellw_*
usage: blender -b assets/blender/core/site-core-paths.blend --python research/buildings/site-terrain/snell_w_plaza_blend.py
       (writes assets/blender/core/site-snell-west-plaza.blend; then export both GLBs with tools/blender/blend2glb.py)"""
import bpy, bmesh, json, os, sys, math
sys.path.append('/usr/local/lib/python3.13/site-packages')
import numpy as np
from mathutils import Vector
from shapely.geometry import Polygon, box
from shapely.ops import unary_union
from shapely import constrained_delaunay_triangles
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
PL = json.load(open(os.path.join(REPO, 'src/world/b/core/_site/snell-w-plaza.json')))
if any(o.name.startswith('pit_snellw_') for o in bpy.data.objects): raise SystemExit('already applied')
MASK = unary_union([Polygon(m).buffer(0) for m in PL['mask'] if Polygon(m).area > 2.0])
Yg = np.array(PL['y'], float).reshape(PL['nz'], PL['nx']) / 1000.0
ND = PL.get('nodata', -32768)
def plazaY(x, z):
    """bilinear over valid cells only (r2: nodata cells never blend in as 0)"""
    i = (x - PL['x0']) / PL['c']; j = (z - PL['z0']) / PL['c']; i0, j0 = int(math.floor(i)), int(math.floor(j))
    if not (0 <= i0 < PL['nx'] - 1 and 0 <= j0 < PL['nz'] - 1): return 0.0
    fi, fj = i - i0, j - j0; s = ws = 0.0
    for (jj, ii, w) in ((j0, i0, (1 - fi) * (1 - fj)), (j0, i0 + 1, fi * (1 - fj)), (j0 + 1, i0, (1 - fi) * fj), (j0 + 1, i0 + 1, fi * fj)):
        if Yg[jj, ii] * 1000 != ND: s += Yg[jj, ii] * w; ws += w
    return float(s / ws) if ws > 1e-6 else 0.0
def inmask(x, z): return MASK.contains(__import__('shapely.geometry', fromlist=['Point']).Point(x, z))
FLAT = ('site-core-paths:site-brick-pave', 'site-core-paths:site-asphalt-walk', 'snell_west_band_brick', 'snell_west_drive_asphalt', 'snell_west_drive_stripes')
PROPS = ('site-core-paths:stone', 'site-core-paths:site-hedge', 'site-core-paths:site-vc', 'site-core-paths:site-vc-metal')
x0, z0, x1, z1 = MASK.bounds
CELLS = [box(x, z, x + 1.0, z + 1.0) for x in np.arange(math.floor(x0), x1, 1.0) for z in np.arange(math.floor(z0), z1, 1.0)]
CELLS = [c.intersection(MASK) for c in CELLS if c.intersects(MASK)]

def new_obj(name, src_obj):
    me = bpy.data.meshes.new(name); o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    for m in src_obj.data.materials: me.materials.append(m)
    o['pit'] = 1
    return o

made = {}
for o in [o for o in bpy.data.objects if o.type == 'MESH' and o.name in FLAT]:
    mw = o.matrix_world; me = o.data
    uvl = me.uv_layers.active
    out = new_obj('pit_snellw_' + o.name.split(':')[-1], o); bm = bmesh.new(); uvo = bm.loops.layers.uv.new('UVMap')
    n = 0
    for f in me.polygons:
        ws = [mw @ me.vertices[i].co for i in f.vertices]
        fp = Polygon([(w.x, -w.y) for w in ws]).buffer(0)
        if fp.is_empty or not fp.intersects(MASK): continue
        A = np.array([[w.x, -w.y, 1.0] for w in ws])
        cy = np.linalg.lstsq(A, np.array([w.z for w in ws]), rcond=None)[0]
        M = np.linalg.lstsq(A, np.array([list(uvl.data[li].uv) for li in f.loop_indices]), rcond=None)[0] if uvl else None
        for cell in CELLS:
            g = fp.intersection(cell)
            for gg in getattr(g, 'geoms', [g]):
                if gg.geom_type != 'Polygon' or gg.area < 1e-4: continue
                for t in constrained_delaunay_triangles(gg).geoms:
                    pts = list(t.exterior.coords)[:3]
                    vs = [bm.verts.new(Vector((x, -z, cy[0] * x + cy[1] * z + cy[2] + plazaY(x, z)))) for (x, z) in pts]
                    try: nf = bm.faces.new(vs)
                    except ValueError: continue
                    nf.material_index = f.material_index; nf.normal_update()
                    if nf.normal.z < 0: nf.normal_flip()
                    if M is not None:
                        for lp in nf.loops:
                            w = lp.vert.co; lp[uvo].uv = (M[0][0] * w.x + M[1][0] * -w.y + M[2][0], M[0][1] * w.x + M[1][1] * -w.y + M[2][1])
                    n += 1
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bm.to_mesh(out.data); bm.free(); made[out.name] = n
# underlay: hardscape brick over the whole mask, 1.5 cm under the copied paving
src = bpy.data.objects['site-core-paths:site-brick-pave']; uvl = src.data.uv_layers.active
f0 = max(src.data.polygons, key=lambda f: f.area)
ws = [src.matrix_world @ src.data.vertices[i].co for i in f0.vertices]
A = np.array([[w.x, -w.y, 1.0] for w in ws]); MU = np.linalg.lstsq(A, np.array([list(uvl.data[li].uv) for li in f0.loop_indices]), rcond=None)[0]
out = new_obj('pit_snellw_underlay', src); bm = bmesh.new(); uvo = bm.loops.layers.uv.new('UVMap'); n = 0
for cell in CELLS:
    for gg in getattr(cell, 'geoms', [cell]):
        if gg.geom_type != 'Polygon' or gg.area < 1e-4: continue
        for t in constrained_delaunay_triangles(gg).geoms:
            pts = list(t.exterior.coords)[:3]
            vs = [bm.verts.new(Vector((x, -z, 0.04 + plazaY(x, z) - 0.015))) for (x, z) in pts]
            try: nf = bm.faces.new(vs)
            except ValueError: continue
            nf.normal_update()
            if nf.normal.z < 0: nf.normal_flip()
            for lp in nf.loops:
                w = lp.vert.co; lp[uvo].uv = (MU[0][0] * w.x + MU[1][0] * -w.y + MU[2][0], MU[0][1] * w.x + MU[1][1] * -w.y + MU[2][1])
            n += 1
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bm.to_mesh(out.data); bm.free(); made[out.name] = n

# props standing in the mask: move connected parts (centre in the mask) rigidly by plazaY, out of site-core-paths
def parts(bm):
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
moved = {}
for o in [o for o in bpy.data.objects if o.type == 'MESH' and o.name in PROPS]:
    mw = o.matrix_world; mwi = mw.inverted()
    bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
    take = []
    for comp in parts(bm):
        vs = {v for f in comp for v in f.verts}; ws = [mw @ v.co for v in vs]
        cx = sum(w.x for w in ws) / len(ws); cz = -sum(w.y for w in ws) / len(ws)
        if inmask(cx, cz): take.append((comp, plazaY(cx, cz)))
    if not take: bm.free(); continue
    # copy the taken parts into a new object (shifted), delete them here
    cp = bmesh.new(); vmap = {}
    for comp, dy in take:
        for f in comp:
            nvs = []
            for v in f.verts:
                if v not in vmap: w = mw @ v.co; vmap[v] = cp.verts.new(Vector((w.x, w.y, w.z + dy)))
                nvs.append(vmap[v])
            try: nf = cp.faces.new(nvs)
            except ValueError: continue
            nf.material_index = f.material_index; nf.smooth = f.smooth
    # UVs: copy per loop
    uvs = bm.loops.layers.uv.active; cuv = cp.loops.layers.uv.new('UVMap') if uvs else None
    if uvs:
        fl = [f for comp, _ in take for f in comp]
        for f, nf in zip(fl, cp.faces):
            for a_, b_ in zip(f.loops, nf.loops): b_[cuv].uv = a_[uvs].uv
    out = new_obj('pit_snellw_' + o.name.split(':')[-1], o); cp.to_mesh(out.data); cp.free()
    bmesh.ops.delete(bm, geom=list({f for comp, _ in take for f in comp}), context='FACES')
    bm.to_mesh(o.data); bm.free(); o.data.update(); moved[o.name] = len(take)
print('made', made); print('moved parts', moved)
# r2: site-core-paths.blend is saved WITHOUT the new pit_snellw_* objects (r1 saved them into it by mistake)
keep = [o for o in bpy.data.objects if o.name.startswith('pit_snellw_')]
if moved:
    import tempfile; tmp = os.path.join(tempfile.mkdtemp(), 'scp.blend')
    bpy.ops.wm.save_as_mainfile(filepath=tmp, copy=True)       # keep a full copy, then strip the pit objects and save
    main = bpy.data.filepath
    for o in keep: bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.wm.save_mainfile(); bpy.ops.wm.open_mainfile(filepath=tmp)
    keep = [o for o in bpy.data.objects if o.name.startswith('pit_snellw_')]
for o in list(bpy.data.objects):
    if o not in keep: bpy.data.objects.remove(o, do_unlink=True)
try: bpy.ops.outliner.orphans_purge(do_recursive=True)
except Exception as e: print('purge skipped', e)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(REPO, 'assets/blender/core/site-snell-west-plaza.blend'), copy=True)
print('wrote site-snell-west-plaza.blend')
