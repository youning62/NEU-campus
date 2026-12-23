"""Hurtig Hall: facade round 5 (facade campaign, 2026-12-23). Re-runnable, headless:

    blender -b assets/blender/core/hurtig-hall.blend --python research/buildings/hurtig-hall/facades.py
    blender -b assets/blender/core/hurtig-hall.blend --python tools/blender/blend2glb.py -- assets/glb/core/hurtig-hall.glb

Audit result (spec.md, round 5): with the photo pose solved from the three parapet corners (rms 0.27 %), the walls,
14 + 8 strips, strip heads, coping height, penthouse, screen box and NE roof unit all land on the photo. One
element is off: the galvanised exhaust stack at (u 35, v 23). Its top projects 21 px (2.8 m at that range) below
the photo, so the stack is raised from 27.5 m to 30.3 m above grade.

How the script stays re-runnable: on first run it snapshots each merged export mesh (collection `hurtig_export`)
into the hidden collection `hurtig_export_base`; every run restores the export meshes from it and then applies the
round-5 edits.
"""
import bpy
from mathutils import Vector

STACK_XY = Vector((255.6, 9.8))     # Blender X east, Y north (game z = -Y); BPDA/Esri position, round 2
STACK_R = 1.2                       # selection radius around the stack axis
STACK_TOP_OLD, STACK_TOP_NEW = 27.5, 30.3


def coll(name, hidden=True):
    c = bpy.data.collections.get(name)
    if c is None:
        c = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(c)
    c.hide_viewport = hidden
    c.hide_render = hidden
    return c


exp = bpy.data.collections['hurtig_export']
base = coll('hurtig_export_base')
for o in list(exp.objects):
    if o.type != 'MESH':
        continue
    snap = bpy.data.objects.get(o.name + '__base')
    if snap is None:
        snap = bpy.data.objects.new(o.name + '__base', o.data.copy())
        base.objects.link(snap)
    old = o.data
    o.data = snap.data.copy()
    o.data.name = old.name
    if old.users == 0:
        bpy.data.meshes.remove(old)

# raise the stack: move every vertex of the upper stack section (the shaft top ring and the cap) by the same dz
galv = bpy.data.objects['hurtig-hall:hurtig_galv']
assert galv.matrix_world.is_identity
dz = STACK_TOP_NEW - STACK_TOP_OLD
moved = 0
for v in galv.data.vertices:
    if (v.co.xy - STACK_XY).length < STACK_R and v.co.z > 24.0:
        v.co.z += dz
        moved += 1
galv.data.update()
print('R5 hurtig: stack verts moved', moved, 'new top', max(v.co.z for v in galv.data.vertices))
bpy.ops.wm.save_mainfile()
