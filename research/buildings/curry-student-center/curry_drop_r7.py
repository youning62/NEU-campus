"""Repair r7 (owner: lower the box round Curry so the Richards mural stair is 9 risers again; ring L = -1.44): the r6 Curry
(base at the r6 ring -0.53, canopy door group in its 6-riser pocket at -1.45) moves DOWN RIGIDLY by DY = -0.91 as a whole
(no stretching: door groups, glass, piers, canopy and plinths keep their shape) -> doors on L -1.44, pocket -2.36.
usage: blender -b <r6 curry.blend> --python curry_drop_r7.py   (guard: scene['repair_r7_drop'])"""
import bpy
DY = -0.91
sc = bpy.context.scene
if sc.get('repair_r7_drop'): raise SystemExit('already dropped')
n = 0
for o in bpy.data.objects:
    if o.parent is None:
        o.location.z += DY; n += 1
sc['repair_r7_drop'] = DY
bpy.ops.wm.save_mainfile()
print('curry_drop_r7: moved', n, 'root objects by', DY)
