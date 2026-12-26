"""Headless Blender (terrain r1, owner 2026-12-24): Curry's east entrance ("back door", annex east face, Robinson side)
is at lane level (DEM -1.44 -> game lane -1.3). site-curry-east's storefront + canopy were lowered 1.3 m
(curry_east_door.py); here, on assets/blender/core/curry-student-center.blend, ONLY the annex east face behind that
storefront (the annex east face, corner to corner) changes: the wall base and the door / overhead-door thresholds (y <= 0.16)
move down 1.3 m, so the wall reaches the lane floor behind the glass and the east door's sill is at -1.15 (0.15 above
the lane, as before above grade). Nothing else of Curry is touched.
usage: blender -b assets/blender/core/curry-student-center.blend --python research/buildings/site-terrain/curry_east_threshold.py"""
import bpy, bmesh
from mathutils import Vector
if bpy.context.scene.get('terrain_r1_east_threshold'):
    raise SystemExit('already applied')
H = 1.3; S0, S1 = -0.1, 12.75          # the whole annex east face (corner to corner)
A = (160.6, 42.8); AU = (0.475517034365474, 0.8797065135761271); AN = (0.8797065135761271, -0.475517034365474)
def st(x, z): dx, dz = x - A[0], z - A[1]; return dx * AU[0] + dz * AU[1], dx * AN[0] + dz * AN[1]
tot = 0
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    mw = o.matrix_world; mi = mw.inverted()
    bm = bmesh.new(); bm.from_mesh(o.data)
    n = 0
    for v in bm.verts:
        p = mw @ v.co; s, t = st(p.x, -p.y)
        if S0 - 1e-3 <= s <= S1 + 1e-3 and -0.3 <= t <= 0.3 and p.z <= 0.16 + 1e-4:
            p.z -= H; v.co = mi @ p; n += 1
    bm.to_mesh(o.data); bm.free(); o.data.update()
    if n: print(o.name, 'moved', n); tot += n
print('total', tot)
bpy.context.scene['terrain_r1_east_threshold'] = 1
bpy.ops.wm.save_mainfile()
