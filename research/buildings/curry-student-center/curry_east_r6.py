"""Repair r6 (owner: the whole box round Curry is one level, -0.53): the Curry east entrance ("back door", annex east face)
was put at the old lane level by curry_east_threshold.py (wall base and door / overhead-door thresholds 1.3 m down, sill
-1.15). The east lane is now -0.53 (box_fields_r6.py, 0.77 higher): the same vertices (annex east face, s -0.1..12.75,
|t| <= 0.3, below -0.05) go back up 0.77, so the sill is 0.15 above the new lane again. Run on the r3b Curry blend before
curry_base_r4.py (which skips vertices below -0.05). Guard scene['repair_r6_east'].
usage: blender -b <curry.blend> --python research/buildings/curry-student-center/curry_east_r6.py"""
import bpy, bmesh
if bpy.context.scene.get('repair_r6_east'): raise SystemExit('curry_east_r6: already applied')
UP = 1.30 - 0.53; S0, S1 = -0.1, 12.75
A = (160.6, 42.8); AU = (0.475517034365474, 0.8797065135761271); AN = (0.8797065135761271, -0.475517034365474)
def st(x, z): dx, dz = x - A[0], z - A[1]; return dx * AU[0] + dz * AU[1], dx * AN[0] + dz * AN[1]
tot = 0
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    mw = o.matrix_world; mi = mw.inverted(); bm = bmesh.new(); bm.from_mesh(o.data); n = 0
    for v in bm.verts:
        p = mw @ v.co; s, t = st(p.x, -p.y)
        if S0 - 1e-3 <= s <= S1 + 1e-3 and -0.3 <= t <= 0.3 and p.z < -0.05:
            p.z += UP; v.co = mi @ p; n += 1
    bm.to_mesh(o.data); bm.free(); o.data.update(); tot += n
print('curry_east_r6: moved', tot)
bpy.context.scene['repair_r6_east'] = 1
bpy.ops.wm.save_mainfile()
