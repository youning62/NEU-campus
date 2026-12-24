# r12 (Curry court facades rebuilt, a3a29c1): (1) drop the old keep-out boolean skirt (vertical faces from z -1 to +1) that
# site-brick-pave carries along Curry's OSM outline - it showed as a red-brown band at the base of the new glass bays and behind
# the west-end door; (2) brick paving under Curry's new overhang up to the recessed glass line (Curry spec "Court & east
# facades (round 7)": ground glass at v 2.0 along u 0-44.6, brick volume wall at v 0.6 along u 44.6-48.9).
import bpy, bmesh
t = (0.8814, -0.4724); n = (-0.4724, -0.8814); O = (127.4, 113.5)
def uv(x, z): dx, dz = x - O[0], z - O[1]; return dx * t[0] + dz * t[1], dx * n[0] + dz * n[1]
def W(u, v): return (O[0] + u * t[0] + v * n[0], O[1] + u * t[1] + v * n[1])
ob = bpy.data.objects['site-core-paths:site-brick-pave']; me = ob.data
bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
kill = []
for f in bm.faces:
    if abs(f.normal.z) > 0.3: continue
    zs = [v.co.z for v in f.verts]
    if max(zs) < 0.9 and min(zs) > -0.9: continue
    U = [uv(v.co.x, -v.co.y) for v in f.verts]
    if all(-16 < a < 64 and -3 < b < 60 for a, b in U): kill.append(f)
print('skirt faces dropped', len(kill))
bmesh.ops.delete(bm, geom=kill, context='FACES')
Y = 0.06
uvl = bm.loops.layers.uv.active
new = []
for quad in ([(0, 0), (44.6, 0), (44.6, 2.0), (0, 2.0)], [(44.6, 0), (48.9, 0), (48.9, 0.6), (44.6, 0.6)]):
    vs = [bm.verts.new((W(a, b)[0], -W(a, b)[1], Y)) for a, b in quad]
    f = bm.faces.new(vs); f.material_index = 0
    if f.normal.z < 0: f.normal_flip()
    for l in f.loops: l[uvl].uv = (l.vert.co.x, 1 - l.vert.co.y)
    new.append(f)
bm.to_mesh(me)
cn = me.attributes.get('custom_normal')
if cn is not None:
    print('custom_normal domain', cn.domain, cn.data_type)
    k = len(me.polygons)
    ref = next(p for p in me.polygons[:k - 2] if p.normal.z > 0.99)
    val = tuple(cn.data[ref.loop_indices[0]].value); print('copy up-normal code', val)
    for p in me.polygons[k - 2:]:
        for li in p.loop_indices: cn.data[li].value = val
print('faces now', len(me.polygons))
bpy.ops.wm.save_mainfile()
