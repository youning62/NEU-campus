"""Matthews Arena site (construction lot, 238-262 St Botolph St): re-runnable headless pass on the existing model.
  blender -b assets/blender/east/matthews-arena-site.blend --python research/buildings/matthews-arena-site/site.py
  blender -b assets/blender/east/matthews-arena-site.blend --python tools/blender/blend2glb.py -- assets/glb/east/matthews-arena-site.glb

There is NO building facade here: the arena was taken down from 25 Feb 2026, with completion targeted for the end of
April (NU News 2026-02-25 and 2026-03-02). The new athletics facility is delayed to 2029 (Boston Globe 2026-08-25).
The lot is fenced, and every 2026 street image of it is blocked by 351-367 Mass Ave (spec.md, match/).
The round-1 geometry (built by an uncommitted .agent script) is kept as the source:
  * first run: the joined object 'matthews_site' moves into the hidden collection 'site_r1' (not exported);
  * every run: 'facades' is rebuilt as a copy of it in which:
    - the single 'paint' swatch-atlas material is split into honest, plain-colour materials, by sampling the swatch
      under each face (galvanised steel, dark steel, white paint, safety orange, equipment yellow, timber lagging,
      green windscreen, blue plastic);
    - the procedural tiling maps get honest names: soil_spoil_berm, soil_pit_floor, gravel_haul_road,
      chainlink_mesh_galvanised (an alpha-tested diamond-mesh tile, not a photo).
"""
import bpy, os, sys, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geomkit import material, count_tris

sc = bpy.context.scene
keep = bpy.data.collections.get('site_r1')
if keep is None:
    keep = bpy.data.collections.new('site_r1'); sc.collection.children.link(keep)
    ob = bpy.data.objects['matthews_site']
    for c in list(ob.users_collection): c.objects.unlink(ob)
    keep.objects.link(ob)
keep.hide_render = True; keep.hide_viewport = True
src = keep.objects['matthews_site']
oc = bpy.data.collections.get('facades')
if oc is None:
    oc = bpy.data.collections.new('facades'); sc.collection.children.link(oc)
for o in list(oc.objects): bpy.data.objects.remove(o, do_unlink=True)

# swatch -> honest material (plain colours = the swatches themselves; one per real surface type)
GROUPS = {
    'steel_galvanised': ('#9b9ea0', 0.45, 0.8, ['#9b9ea0']),
    'steel_dark': ('#3c3f42', 0.6, 0.5, ['#232323', '#4a4d50', '#6d7175']),
    'paint_white': ('#e4e4df', 0.6, 0.0, ['#e6e6e2', '#a8a59e']),
    'plastic_safety_orange': ('#e0611d', 0.55, 0.0, ['#e0611d', '#c0221c', '#9e1f1a']),
    'paint_equipment_yellow': ('#e3a70e', 0.5, 0.1, ['#e3a70e']),
    'timber_lagging': ('#7d5e3e', 0.9, 0.0, ['#8a6a44', '#6b4a33']),
    'fabric_windscreen_green': ('#26452f', 0.9, 0.0, ['#2f5d3a', '#1f3327']),
    'plastic_blue': ('#2b5ca6', 0.5, 0.0, ['#2b5ca6']),
}
RENAME = {'soil': 'soil_spoil_berm', 'soil_pit': 'soil_pit_floor', 'gravel': 'gravel_haul_road', 'chainlink': 'chainlink_mesh_galvanised'}


def hx(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


SW = [(hx(c), name) for name, (_, _, _, cs) in GROUPS.items() for c in cs]

ob = src.copy(); ob.data = src.data.copy(); ob.name = 'matthews_site'; ob.hide_render = False
oc.objects.link(ob); ob.hide_set(False)
me = ob.data
mats = list(me.materials)
pi = [m.name for m in mats].index('paint')
img = next(n.image for n in mats[pi].node_tree.nodes if n.type == 'TEX_IMAGE' and n.image)
W, H = img.size; px = img.pixels[:]
uvl = me.uv_layers.active.data

newm = {}
for name, (hex_, r, m, _) in GROUPS.items():
    newm[name] = material(name, hex_, r, m)
for old, new in RENAME.items():
    o = bpy.data.materials.get(old)
    c = bpy.data.materials.get(new) or o.copy(); c.name = new
    newm[new] = c
# rebuild the slot list: renamed maps + glass/lamp + the new plain materials
slots = []
def slot(mat):
    if mat.name not in [s.name for s in slots]: slots.append(mat)
    return [s.name for s in slots].index(mat.name)
remap = {}
for i, m0 in enumerate(mats):
    if i == pi: continue
    remap[i] = slot(newm.get(RENAME.get(m0.name, ''), m0))
cnt = collections.Counter()
assign = []
for p in me.polygons:
    if p.material_index == pi:
        uu = sum(uvl[l].uv[0] for l in p.loop_indices) / p.loop_total
        vv = sum(uvl[l].uv[1] for l in p.loop_indices) / p.loop_total
        ix = min(W - 1, max(0, int((uu % 1) * W))); iy = min(H - 1, max(0, int((vv % 1) * H)))
        k = (iy * W + ix) * 4
        c = tuple(int(px[k + j] * 255) for j in range(3))
        name = min(SW, key=lambda s: sum((s[0][j] - c[j]) ** 2 for j in range(3)))[1]
        cnt[name] += 1
        assign.append(slot(newm[name]))
    else:
        assign.append(remap[p.material_index])
me.materials.clear()
for s in slots: me.materials.append(s)
for p, a in zip(me.polygons, assign): p.material_index = a
me.update()
print('MS_SITE split', dict(cnt))
print('MS_SITE materials', len(me.materials), [m.name for m in me.materials], 'tris', count_tris([ob]))
bpy.ops.wm.save_mainfile()
