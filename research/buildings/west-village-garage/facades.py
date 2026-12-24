"""West Village Parking Garage (Leon St): re-runnable export of the modelled facades. Headless:
  blender -b assets/blender/westvillage/west-village-garage.blend --python research/buildings/west-village-garage/facades.py
  blender -b assets/blender/westvillage/west-village-garage.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/west-village-garage.glb

The facades were modelled as geometry in round 2 (spec.md): 0.35 m brick walls with the vehicle openings cut through
(booleans baked), grey fascia, recessed vent-screen pockets with ribbed perforated-metal screens (Array modifiers),
frames and dividers, fluorescent tubes behind the screens, toll booth, gate arms, rate signs, "WEST VILLAGE GARAGE"
letters, open NE stair bay (lobby glass, door, canopy, landing, 19-riser flight, rails), concrete coping, exterior
stairs on the W / NW faces, roof deck and the herringbone forecourt apron. Those source objects live, editable, in the
collection `garage_src` of the .blend (hidden); their original build script was not kept in the repo.

This script is the kept, re-runnable step: it gives the materials honest names (phase-2 materials pass), applies the
modifiers of every `garage_src` object, joins them into the single export object `west-village-garage` (one draw call
per material) in `garage_export`, and saves. Edit the source objects, then re-run."""
import bpy

RENAME = {
    'wvgBrick': 'brick_tan', 'wvgDark': 'dark_interior', 'wvgConcrete': 'concrete_cast',
    'wvgPaving': 'paving_brick_herringbone', 'wvgFascia': 'metal_fascia_grey', 'wvgLetters': 'metal_letters_white',
    'wvgRed': 'sign_red', 'wvgScreen': 'metal_screen_ribbed',
    # night prefixes (glb.js): lamp... on at night, glassLit... glows warm at night
    'lampGarage': 'lampGarage', 'glassLitGarage': 'glassLitGarage',
}
for old, new in RENAME.items():
    m = bpy.data.materials.get(old)
    if m and old != new:
        m.name = new

src = bpy.data.collections['garage_src']
exp = bpy.data.collections.get('garage_export') or bpy.data.collections.new('garage_export')
if exp.name not in bpy.context.scene.collection.children:
    bpy.context.scene.collection.children.link(exp)
for o in list(exp.objects):
    me = o.data
    bpy.data.objects.remove(o, do_unlink=True)
    if me and me.users == 0:
        bpy.data.meshes.remove(me)

dg = bpy.context.evaluated_depsgraph_get()
parts = []
for o in src.objects:
    if o.type not in ('MESH', 'CURVE', 'FONT', 'SURFACE', 'META'):
        continue
    ev = o.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg)
    me.transform(o.matrix_world)
    if not me.uv_layers:
        me.uv_layers.new(name='UVMap')
    p = bpy.data.objects.new('_part_' + o.name, me)
    exp.objects.link(p)
    parts.append(p)

bpy.ops.object.select_all(action='DESELECT')
for p in parts:
    p.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
out = bpy.context.view_layer.objects.active
out.name = out.data.name = 'west-village-garage'
# the tiling brick / herringbone maps are 8 ft (2.4384 m) squares: planar metre projection per face
# (walls: along-face horizontal x height; flats: x, y), as the round-2 export had
import math
TILE = 2.4384
me = out.data
uvl = me.uv_layers.active
tiled = {i for i, m in enumerate(me.materials) if m.name in ('brick_tan', 'paving_brick_herringbone')}
for poly in me.polygons:
    if poly.material_index not in tiled:
        continue
    nx, ny, nz = poly.normal
    for li in poly.loop_indices:
        co = me.vertices[me.loops[li].vertex_index].co
        if abs(nz) > 0.7:
            uvl.data[li].uv = (co.x / TILE, co.y / TILE)
        else:
            h = math.hypot(nx, ny) or 1
            uvl.data[li].uv = ((co.x * (-ny / h) + co.y * (nx / h)) / TILE, co.z / TILE)
# keep the source hidden (render + viewport) so the GLB export (use_visible) takes only the joined object
for o in src.objects:
    o.hide_set(True)
    o.hide_render = True
tris = sum(len(p.vertices) - 2 for p in out.data.polygons)
print('WVGARAGE parts', len(parts), 'materials', [m.name for m in out.data.materials], 'tris', tris)
bpy.ops.wm.save_mainfile()
