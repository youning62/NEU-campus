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

# ---------------------------------------------------------------- round 3 (lead review): Leon St face widths / heights
# Solved pose of the frontal pano 1814786686234267 (match/1814786686234267-lm.json, rms 1.2 %), photo edges
# back-projected onto the face plane (match/leon-measure.md). Face frame: origin J (junction with WV E), u along the
# face toward the NE stair bay, y up. The round-2 model had the openings and the screen band too narrow and too low.
#               J   small opening   screen L  main L   main R  screen R  letters L  block end
U_MAP = [(0.0, 0.0), (1.15, 1.05), (4.30, 4.20), (5.25, 4.80), (5.40, 5.15), (12.70, 13.20), (12.85, 14.10),
         (13.15, 14.55), (16.30, 16.30)]
#               grade  opening head  fascia top  divider     screen top  parapet
Y_MAP = [(0.0, 0.0), (2.05, 2.55), (2.55, 2.80), (4.95, 5.35), (5.12, 5.50), (7.55, 7.85), (9.6, 9.6)]
LETTER_SHIFT = (1.40, 0.40)     # letters: photo 14.55-15.95 x 3.05-3.85 (model was 13.15-14.4 x 2.65-3.49)
J = (-177.9, 365.3); TE = (0.4065, -0.9137); NO = (0.9137, 0.4065)


def pl(m, t):
    if t <= m[0][0]:
        return t + (m[0][1] - m[0][0])
    for (a0, b0), (a1, b1) in zip(m, m[1:]):
        if t <= a1:
            return b0 + (t - a0) * (b1 - b0) / (a1 - a0)
    return t + (m[-1][1] - m[-1][0])


def w2f(co):     # blender world -> face (u, v, y)
    x, z = co[0] - J[0], -co[1] - J[1]
    return x * TE[0] + z * TE[1], x * NO[0] + z * NO[1], co[2]


def f2w(u, v, y):
    return (J[0] + TE[0] * u + NO[0] * v, -(J[1] + TE[1] * u + NO[1] * v), y)


LEON_STRETCH = {'wall_leon', 'fascia_band', 'screen_divider', 'interior_ground', 'interior_open_l_reveal',
                'scrE_hi_backing', 'scrE_hi_pocket', 'scrE_hi_frame0', 'scrE_hi_frame1',
                'scrE_lo_backing', 'scrE_lo_pocket', 'scrE_lo_frame0', 'scrE_lo_frame1'}
LEON_MOVE = {'scrE_hi_frame2', 'scrE_hi_frame3', 'scrE_lo_frame2', 'scrE_lo_frame3',
             'scrE_hi_tube0', 'scrE_hi_tube1', 'scrE_hi_tube2', 'scrE_lo_tube0', 'scrE_lo_tube1', 'scrE_lo_tube2',
             'ceiling_lamp_0', 'ceiling_lamp_1', 'ceiling_lamp_2', 'gate_arm_0', 'gate_arm_1', 'gate_arm_2',
             'gate_post_0', 'gate_post_1', 'gate_post_2', 'booth', 'booth_glass', 'booth_roof', 'rate_sign_0', 'rate_sign_1'}
UB = [a for a, _ in U_MAP]
YB = [a for a, _ in Y_MAP]


def anchor(lo, hi, bps):
    """the end of [lo, hi] that sits on a breakpoint (so frames keep their width), else the centre"""
    for e in (lo, hi):
        if any(abs(e - b) < 0.02 for b in bps):
            return e
    return (lo + hi) / 2


for o in list(src.objects):
    if o.get('leon_r3') or o.type != 'MESH':
        continue
    name = o.name
    if name in LEON_STRETCH or name in LEON_MOVE or name in ('scrE_hi_rib', 'scrE_lo_rib'):
        me = o.data
        M, Mi = o.matrix_world.copy(), o.matrix_world.inverted()
        F = [w2f(M @ v.co) for v in me.vertices]
        if name in LEON_STRETCH:
            new = [(pl(U_MAP, u), v, pl(Y_MAP, y)) for u, v, y in F]
        else:
            us = [f[0] for f in F]; ys = [f[2] for f in F]
            ua = anchor(min(us), max(us), UB)
            du = pl(U_MAP, ua) - ua
            if name.endswith('_rib'):
                new = [(u + du, v, pl(Y_MAP, y)) for u, v, y in F]
            else:
                ya = min(ys) if min(ys) < 0.1 else anchor(min(ys), max(ys), YB)
                dy = pl(Y_MAP, ya) - ya
                new = [(u + du, v, y + dy) for u, v, y in F]
        from mathutils import Vector
        for vert, (u, v, y) in zip(me.vertices, new):
            vert.co = Mi @ Vector(f2w(u, v, y))
        me.update()
        if name.endswith('_rib'):            # refill the screen with ribs at the same 0.12 m pitch
            arr = next(m for m in o.modifiers if m.type == 'ARRAY')
            us = [u for u, _, _ in new]
            w0 = max(us) - min(us)
            arr.count = int((pl(U_MAP, 12.85) - 0.22 - min(us) - w0) / 0.12) + 1
        o['leon_r3'] = 1
for o in list(src.objects):                     # letters (text objects): move to the photographed position
    if o.name.startswith('sign_') and not o.get('leon_r3'):
        o.location.x += TE[0] * LETTER_SHIFT[0]
        o.location.y += -TE[1] * LETTER_SHIFT[0]
        o.location.z += LETTER_SHIFT[1]
        o['leon_r3'] = 1

exp =bpy.data.collections.get('garage_export') or bpy.data.collections.new('garage_export')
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
