"""Repair r4 (owner: "Curry 的红色雨棚，那现在都改成什么样了？", shot 122 / court-26): canopy_pit.py + canopy_pit2.py lowered
the canopy-door group by 1.51 + 0.95 = 2.46 face by face, so pieces that straddled their y windows were torn: the red canopy
box kept its top at 4.45 and its bottom went to 0.89 (a 3.6 m tall red block instead of court-26's slim fascia over the
doors). This makes every connected piece in the canopy-door area rigid again: a piece lying in the canopy-door area with some
vertices lowered by ~2.46 (relative to the approved v4 blend) and some not is moved down by 2.46 as a whole, so the canopy, its letters and the
surround sit over the lowered doors exactly as v4 had them over its doors (court-26: fascia ~3.1-4.3 m above the threshold).
usage: blender -b assets/blender/core/curry-student-center.blend --python research/buildings/curry-student-center/canopy_rigid_r4.py -- <v4 curry blend>"""
import bpy, bmesh, sys
from mathutils import Vector
REF = sys.argv[sys.argv.index('--') + 1]
PIT = 2.46
O = (127.4, 113.5); TU = (0.8813619, -0.47244174); NV = (-0.47244174, -0.8813619)
def uv(w):
    x, z = w.x - O[0], -w.y - O[1]; return x * TU[0] + z * TU[1], x * NV[0] + z * NV[1]
inarea = lambda w: -1.5 <= uv(w)[0] <= 3.5 and 48.5 <= uv(w)[1] <= 59.5
sc = bpy.context.scene
if sc.get('repair_r4_canopy'): raise SystemExit('canopy_rigid_r4: already applied')
names = [o.name for o in bpy.data.objects if o.type == 'MESH']
with bpy.data.libraries.load(REF) as (fr, to): to.objects = [n for n in fr.objects]; want = list(to.objects)
refobj = {n: o for n, o in zip(want, to.objects) if o}   # appended copies get .001 names: key by the v4 name
tot = 0
for n in names:
    o = bpy.data.objects[n]; me = o.data
    ro = refobj.get(n); r = ro.data if ro else None          # the v4 object of the same name (linked from REF)
    if r is None or len(r.vertices) != len(me.vertices): continue
    mw = o.matrix_world; mwi = mw.inverted()
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
    # pieces = vertices joined by edges or sharing a v4 position (the boxes are unwelded quads)
    par = list(range(len(bm.verts)))
    def fd(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for e in bm.edges: par[fd(e.verts[0].index)] = fd(e.verts[1].index)
    key = {}
    for v in bm.verts:
        k = tuple(round(c, 3) for c in r.vertices[v.index].co)
        if k in key: par[fd(v.index)] = fd(key[k])
        else: key[k] = v.index
    groups = {}
    for v in bm.verts: groups.setdefault(fd(v.index), []).append(v)
    moved = 0
    for comp in groups.values():
        ws = [mw @ v.co for v in comp]
        if not all(inarea(w) for w in ws): continue
        ds = [w.z - (ro.matrix_world @ r.vertices[v.index].co).z for v, w in zip(comp, ws)]
        low = [abs(d + PIT) < 0.05 for d in ds]
        if any(low) and not all(low):      # torn piece (some verts at -2.46, others left or moved by curry_base's fade band)
            for v in comp:
                w = ro.matrix_world @ r.vertices[v.index].co; w.z -= PIT; v.co = mwi @ w
            moved += len(comp)
    if moved: bm.to_mesh(me); me.update(); print('canopy_rigid_r4:', n, moved); tot += moved
    bm.free()
for o in set(refobj.values()):
    me = o.data; bpy.data.objects.remove(o)
    if me and me.users == 0: bpy.data.meshes.remove(me)
sc['repair_r4_canopy'] = 1
print('canopy_rigid_r4: total', tot)
bpy.ops.wm.save_mainfile()
