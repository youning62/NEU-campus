"""Repair r5 (photos win, court-25 / court-26): the canopy-door landing is 6 risers below the Curry walk ring (-0.53), i.e.
-1.45, not -2.36. Raises the canopy-door group (pieces in the door area that canopy_pit.py + canopy_pit2.py lowered by 2.46
vs the approved v4 blend; run canopy_rigid_r4.py first so none is torn) to v4 - 1.54 (threshold ~ -1.40), with the canopy band
(silver 'Curry' box + red 'Student Center' fascia, v4 layout = court-26) at v4 height over the raised doors.
usage: blender -b assets/blender/core/curry-student-center.blend --python research/buildings/curry-student-center/canopy_r5.py -- <v4 curry blend>"""
import bpy, bmesh, sys
REF = sys.argv[sys.argv.index('--') + 1]
PIT, NEW = 2.46, 1.54
RED = 'curry-student-center:flat:#cf3b2c:0.7:0'
V_OLD = V_NEW = (49.0, 51.9)   # v4's band is right (court-26: silver 'Curry' box + red 'Student Center' fascia side by side over the entrance); only raised
SHIFT = (V_NEW[0] + V_NEW[1]) / 2 - (V_OLD[0] + V_OLD[1]) / 2
O = (127.4, 113.5); TU = (0.8813619, -0.47244174); NV = (-0.47244174, -0.8813619)
def uv(w):
    x, z = w.x - O[0], -w.y - O[1]; return x * TU[0] + z * TU[1], x * NV[0] + z * NV[1]
def fromuv(u, v, y):
    from mathutils import Vector
    return Vector((O[0] + TU[0] * u + NV[0] * v, -(O[1] + TU[1] * u + NV[1] * v), y))
inarea = lambda w: -1.5 <= uv(w)[0] <= 3.5 and 48.5 <= uv(w)[1] <= 59.5
sc = bpy.context.scene
if sc.get('repair_r5_canopy'): raise SystemExit('canopy_r5: already applied')
names = [o.name for o in bpy.data.objects if o.type == 'MESH']
with bpy.data.libraries.load(REF) as (fr, to): to.objects = [n for n in fr.objects]; want = list(to.objects)
refobj = {n: o for n, o in zip(want, to.objects) if o}
tot = 0
for n in names:
    o = bpy.data.objects[n]; me = o.data; ro = refobj.get(n); r = ro.data if ro else None
    if r is None or len(r.vertices) != len(me.vertices): continue
    mw = o.matrix_world; mwi = mw.inverted(); rmw = ro.matrix_world
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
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
        refw = [rmw @ r.vertices[v.index].co for v in comp]
        if not all(abs(w.z - q.z + PIT) < 0.05 for w, q in zip(ws, refw)): continue
        letters = n.startswith('curry_court')
        for v, q in zip(comp, refw):
            u_, v_ = uv(q); y = q.z - NEW
            if n == RED: v_ = V_NEW[0] + (v_ - V_OLD[0]) * (V_NEW[1] - V_NEW[0]) / (V_OLD[1] - V_OLD[0])
            elif letters and y > 1.5: v_ += SHIFT
            v.co = mwi @ fromuv(u_, v_, y)
        moved += len(comp)
    if moved: bm.to_mesh(me); me.update(); print('canopy_r5:', n, moved); tot += moved
    bm.free()
for o in set(refobj.values()):
    me = o.data; bpy.data.objects.remove(o)
    if me and me.users == 0: bpy.data.meshes.remove(me)
sc['repair_r5_canopy'] = 1
print('canopy_r5: total', tot)
bpy.ops.wm.save_mainfile()
