"""Davenport Commons B: Blender becomes the source of truth for the facades (facade campaign, 2026-12).
Headless, re-runnable (idempotent):
  blender -b assets/blender/columbus/davenport-b.blend --python research/buildings/davenport-b/facades.py
  blender -b assets/blender/columbus/davenport-b.blend --python tools/blender/blend2glb.py -- assets/glb/columbus/davenport-b.glb

The facade geometry in the .blend is the measured round-2 model (src/world/b/columbus/_davenport-b/spec.js, spec.md):
every opening is a 0.12-0.14 m recess with reveals, white double-hung sash frames + meeting rail, precast sills;
precast belt with drip, three-tier precast cornice, projecting rose-brick corner bays with sill bands, the light-grey
centre tower with its walk-in entrance recess, storefront, canopy and red tile frieze, oculus, garage and service
doors, louvred penthouse. Re-checked in this round against Mapillary f4_0 / f3_0 / f5_0 / f2_0 / f1_0 (compare/).
This script:
  * gives every material an honest name (phase-2 materials pass) and sets neuMapLinear on the textured ones
    (the loader can no longer match them to the JS materials by name; the kit's tiling brick/stone maps are
    procedural canvas data, not photos);
  * splits the single UV-switched glass material into `glass_davenport_b` (dims at night) and
    `glassLit_davenport_b` (warm at night) by the lit flag stored in the glass UVs (u 0.75 = lit), with neuNight;
  * names the objects after their material.
"""
import bpy

GL_DIM = '{"day":["#8ea3b4",0.2],"night":["#8ea3b4",0.03],"t0":0,"t1":1}'
GL_LIT = '{"day":["#8ea3b4",0.2],"night":["#ffd49a",1.0],"t0":0,"t1":1}'
RENAME = {
    'wall|#e2ac80|brick': 'brick_buff',            # floors 2-6
    'wall|#c49a8c|brick': 'brick_rose',            # corner bays
    'wall|#8f8077|brick': 'brick_grey_brown',      # ground storey
    'trim|#cbb995|limestone': 'cast_stone_buff',   # belt, sills, cornice, tower base
    'wall|#c3c8c8|precast': 'panel_light_grey',    # centre tower + penthouse cladding
    'frame|#dedcd4|': 'frame_white',               # double-hung sashes, service doors
    'frame|#3e4144|': 'metal_dark',                # canopy, storefront, louvres
    'roof|#4f5154|': 'roof_membrane',
    'Material_9': 'hedge_boxwood',
}
for old, new in RENAME.items():
    m = bpy.data.materials.get(old)
    if m is None:
        continue
    m.name = new
    if any(n.type == 'TEX_IMAGE' for n in m.node_tree.nodes):
        m['neuMapLinear'] = 1


def glass_mat(name, props):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in [n for n in nt.nodes if n.type == 'TEX_IMAGE']:
        nt.nodes.remove(n)
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (0.114, 0.175, 0.246, 1.0)    # #5f7488
    b.inputs['Roughness'].default_value = 0.22
    b.inputs['Metallic'].default_value = 0.15
    for k in list(m.keys()):
        del m[k]
    m['neuNight'] = props
    return m


GD, GL = glass_mat('glass_davenport_b', GL_DIM), glass_mat('glassLit_davenport_b', GL_LIT)
gob = bpy.data.objects.get('davenport-b:glass') or bpy.data.objects.get('db_glass')
if gob is not None:
    me = gob.data
    old = [m.name for m in me.materials]
    if 'glass_davenport_b' not in old:
        uv = me.uv_layers.active.data
        lit = [sum(uv[li].uv.x for li in p.loop_indices) / len(p.loop_indices) > 0.5 for p in me.polygons]
        me.materials.clear()
        me.materials.append(GD)
        me.materials.append(GL)
        for p, l in zip(me.polygons, lit):
            p.material_index = 1 if l else 0
        print('glass faces lit', sum(lit), 'of', len(lit))
    gob.name = 'db_glass'
    m0 = bpy.data.materials.get('davenport-b:glass')
    if m0 is not None and m0.users == 0:
        bpy.data.materials.remove(m0)

for ob in bpy.data.objects:
    if ob.type == 'MESH' and ob.name.startswith('davenport-b:') and ob.data.materials:
        ob.name = 'db_' + ob.data.materials[0].name
bpy.data.orphans_purge(do_recursive=True)
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
print('DAVB objects', [o.name for o in bpy.data.objects], 'tris', tris)
bpy.ops.wm.save_mainfile()
