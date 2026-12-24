"""Davenport Commons A: facade source in Blender (facade campaign, 2026-12). Headless, re-runnable (idempotent):
  blender -b assets/blender/columbus/davenport-a.blend --python research/buildings/davenport-a/facades.py
  blender -b assets/blender/columbus/davenport-a.blend --python tools/blender/blend2glb.py -- assets/glb/columbus/davenport-a.glb

The facade geometry in the .blend is the measured round-2 / r1-fix model (spec.md, facades/*.json): recessed
double-hung windows (0.13 m reveals, white sash frames + meeting rail, buff sills), paired ground-floor windows,
buff cast-stone plinth, belt course with lip, three-tier cornice + parapet coping, the curved bow over the entrance
bay (buff piers, sill + head bands, corbel), 0.3 m corner pavilions with triple windows, Columbus storefront and lobby
recess with canopy, white service doors, penthouse. Re-checked in this round against Mapillary f2_0 / f2_1 (compare/).
This script only gives every material an honest name for the phase-2 materials pass (custom props such as
neuMapLinear / neuNight are kept; `glass…` / `glassLit…` prefixes are kept for the loader) and names the objects
after their material.
"""
import bpy

RENAME = {
    'wall|#c49a8c|brick': 'brick_red',
    'wall|#8f8077|brick': 'brick_grey_brown',
    'wall|#cdbb9c|limestone': 'cast_stone_buff_base',
    'trim|#cbb995|limestone': 'cast_stone_buff',
    'wall|#a8aaa7|': 'metal_panel_penthouse',
    'frame|#dedcd4|': 'frame_white',
    'frame|#3e4144|': 'storefront_frame_dark',
    'roof|#5c5e60|': 'roof_membrane',
    'glass|#5e7387|': 'glass_davenport_a',
    'glassLit|#5e7387|': 'glassLit_davenport_a',
}
for old, new in RENAME.items():
    m = bpy.data.materials.get(old)
    if m is None:
        continue
    m.name = new
    if any(n.type == 'TEX_IMAGE' for n in m.node_tree.nodes) and 'neuMapLinear' not in m and 'neuMapSRGB' not in m:
        m['neuMapLinear'] = 1
for ob in bpy.data.objects:
    if ob.type == 'MESH' and ob.data.materials and not ob.name.startswith('da_'):
        ob.name = 'da_' + ob.name
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
print('DAVA objects', [(o.name, o.data.materials[0].name) for o in bpy.data.objects if o.type == 'MESH'], 'tris', tris)
bpy.ops.wm.save_mainfile()
