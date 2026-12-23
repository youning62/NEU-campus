"""Mugar Life Sciences: facade round 5 (facade campaign, 2026-12-23). Re-runnable, headless:

    blender -b assets/blender/core/mugar-life-sciences.blend --python research/buildings/mugar-life-sciences/facades.py
    blender -b assets/blender/core/mugar-life-sciences.blend --python tools/blender/blend2glb.py -- assets/glb/core/mugar-life-sciences.glb

The model from rounds 2-4 (strips, louvres, sill band, plinth, coping, ground units, roof) stays as it is. This
script adds only elements that the 2019 lane photos show and the model lacked:
  * NE face (f3): the areaway well at the north end, under strip 1, with its concrete curb and its black steel
    pipe railing (top rail, mid rail, posts). Photos 3930253160384717 and 301354304901571; only one well on f3
    (470993570675797 shows the rest of the face without railings).
  * NE face (f3): window air-conditioner units, placed by back-projecting each unit through the solved photo pose
    onto the wall plane (research/buildings/mugar-life-sciences/spec.md, round 5 table). The same unit, seen from
    two photos, lands within 0.2 m.

How the script stays re-runnable: on first run it snapshots each merged export mesh (collection `mugar_export`)
into the hidden collection `mugar_export_base`. Every run restores the export meshes from that snapshot, rebuilds
the round-5 parts into the hidden collection `mugar_r5_src` (editable, not exported) and joins copies of them into
the export meshes by material, so the draw-call count stays the same.

Blender axes: X east, Y north, Z up (game z = -Y).
"""
import bpy, bmesh, math
from mathutils import Vector

# ---- materials already in the file (one export mesh per material) --------------------------------------------
M_RAIL = 'metal:#4a4e51:0.7:0.3'          # dark painted metal (coping): the black pipe railing
M_CURB = 'stone:#b3a891:1.2:0.28:0:null'  # cast stone / concrete: the well curb
M_AC = 'metal:#b4b7b9:0.5:0.4'            # light grey metal: AC unit casings
M_GRILLE = 'mugar-louvre-slat'            # dark slats: AC unit front grilles
M_FRAME = 'metal:#403d3a:0.6:0.35'        # bronze-painted steel: AC unit side filler panels

# ---- NE face f3 frame: s = metres from the north corner b toward the south corner a, out = metres outward ------
# game: b = (183.3, -45.0), a = (204.5, -5.2) -> Blender Y = -z
B = Vector((183.3, 45.0))
D = Vector((204.5 - 183.3, 5.2 - 45.0)).normalized()        # along the face, north -> south
N = Vector((-D.y, D.x))                                      # outward (compass az 62)
assert N.x > 0, N
STRIP_RECESS = 0.18   # glass plane behind the wall face (round 2 measurement)

def P(s, out, z):
    p = B + D * s + N * out
    return Vector((p.x, p.y, z))

# ---- round-5 measurements ---------------------------------------------------------------------------------------
# Areaway well under strip 1 (strip 1 spans s 2.46-4.68): railing front line spans ~1.47x the strip width in
# 3930253160384717 and is centred on it; projects 1.2 m.
WELL = dict(s0=1.95, s1=5.20, out=1.20)
RAIL_H, RAIL_MID, PIPE_R = 1.07, 0.55, 0.024
CURB_W, CURB_H = 0.20, 0.15
# AC units (light centre s, unit centre height y), back-projected through the solved poses; see spec.md.
AC_UNITS = [(9.92, 12.5), (14.47, 11.7), (37.52, 16.1), (37.52, 11.6), (40.97, 7.5)]
AC_W, AC_H, AC_OUT, AC_IN = 0.66, 0.42, 0.22, STRIP_RECESS  # front 0.22 m proud of the wall, back at the glass
LIGHT_W = 1.11        # one of the two lights of a wide strip (2.22 m)
# Ground-storey units (windows and brown panels under the strips). Back-projected through the poses of 3930253160384717
# and 470993570675797: heads at 1.26-1.37 m, sills 0.24-0.45 m (panels 0.45-1.37 m), on strips 2, 3, 4, 5 and 7.
# Rounds 2-4 had them 0.52-2.05 m. The unit vertices are rescaled about their sill so the head lands at UNIT_HEAD,
# and the top of each wall opening is closed with flush brick.
UNIT_HEAD, UNIT_HEAD_OLD = 1.35, 2.05
M_BRICK = 'brick:#bdb09f:#d3ccc0:0.1:running'


# ---- helpers -------------------------------------------------------------------------------------------------------
def coll(name, hidden=True):
    c = bpy.data.collections.get(name)
    if c is None:
        c = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(c)
    c.hide_viewport = hidden
    c.hide_render = hidden
    return c


def new_obj(name, bm, mat, c, recalc=True):
    if recalc:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    old = bpy.data.objects.get(name)
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    me = bpy.data.meshes.new(name)
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:                       # metre box-projection UVs (kit maps tile in metres)
        nrm = f.normal
        ax = max(range(3), key=lambda i: abs(nrm[i]))
        for l in f.loops:
            co = l.vert.co
            l[uv].uv = (co.y, co.z) if ax == 0 else ((co.x, co.z) if ax == 1 else (co.x, co.y))
    bm.to_mesh(me)
    bm.free()
    me.uv_layers[0].name = 'Float2'
    me.materials.append(bpy.data.materials[mat])
    o = bpy.data.objects.new(name, me)
    c.objects.link(o)
    return o


def box(bm, center, axis_u, axis_v, su, sv, sz):
    """Oriented box: centre (Vector 3), horizontal unit axes u, v (Vector 2/3), sizes along u, v, z."""
    u = Vector((axis_u.x, axis_u.y, 0)) * (su / 2)
    v = Vector((axis_v.x, axis_v.y, 0)) * (sv / 2)
    w = Vector((0, 0, sz / 2))
    vs = [bm.verts.new(center + a * u + b * v + c * w) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
    for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
        bm.faces.new([vs[i] for i in q])
    return vs


def pipe(bm, p0, p1, r=PIPE_R, seg=6):
    """Open-ended prism tube between two points (railing pipe)."""
    d = (p1 - p0)
    L = d.length
    d.normalize()
    a = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
    e1 = d.cross(a).normalized()
    e2 = d.cross(e1).normalized()
    r0, r1 = [], []
    for k in range(seg):
        t = 2 * math.pi * k / seg
        o = e1 * math.cos(t) * r + e2 * math.sin(t) * r
        r0.append(bm.verts.new(p0 + o))
        r1.append(bm.verts.new(p1 + o))
    for k in range(seg):
        j = (k + 1) % seg
        bm.faces.new((r0[k], r0[j], r1[j], r1[k]))


# ---- 1. snapshot / restore the export meshes ---------------------------------------------------------------------
exp = bpy.data.collections['mugar_export']
base = coll('mugar_export_base')
for o in list(exp.objects):
    if o.type != 'MESH':
        continue
    snap_name = o.name + '__base'
    snap = bpy.data.objects.get(snap_name)
    if snap is None:                                    # first run: keep the round-4 mesh
        snap = bpy.data.objects.new(snap_name, o.data.copy())
        base.objects.link(snap)
    old = o.data
    o.data = snap.data.copy()
    o.data.name = old.name
    if old.users == 0:
        bpy.data.meshes.remove(old)

# ---- 2. round-5 parts (editable sources) ---------------------------------------------------------------------------
src = coll('mugar_r5_src')
for o in list(src.objects):
    bpy.data.objects.remove(o, do_unlink=True)
parts = []

# 2a. areaway well: curb (U around the well, open to the wall) + pipe railing
s0, s1, out = WELL['s0'], WELL['s1'], WELL['out']
bm = bmesh.new()
box(bm, P((s0 + s1) / 2, out + CURB_W / 2, CURB_H / 2), D, N, s1 - s0 + 2 * CURB_W, CURB_W, CURB_H)          # front
for s in (s0 - CURB_W / 2, s1 + CURB_W / 2):                                                                 # returns
    box(bm, P(s, out / 2, CURB_H / 2), D, N, CURB_W, out, CURB_H)
parts.append(new_obj('r5_f3_well_curb', bm, M_CURB, src))

bm = bmesh.new()
y0 = CURB_H
ro = out + CURB_W / 2
corners = [P(s0 - CURB_W / 2, 0.05, 0), P(s0 - CURB_W / 2, ro, 0), P(s1 + CURB_W / 2, ro, 0), P(s1 + CURB_W / 2, 0.05, 0)]
for hgt in (RAIL_H, RAIL_MID):                                       # top rail and mid rail, U-shaped run
    pts = [c + Vector((0, 0, hgt)) for c in corners]
    for a_, b_ in zip(pts, pts[1:]):
        pipe(bm, a_, b_)
posts = [corners[1], corners[2], (corners[1] + corners[2]) / 2, corners[0], corners[3]]
for p in posts:                                                       # posts from the curb top to the top rail
    pipe(bm, p + Vector((0, 0, y0)), p + Vector((0, 0, RAIL_H + PIPE_R)))
parts.append(new_obj('r5_f3_well_railing', bm, M_RAIL, src, recalc=False))

# 2b. window AC units in the strips
bm_case, bm_grille, bm_fill = bmesh.new(), bmesh.new(), bmesh.new()
depth = AC_OUT + AC_IN
for (s, y) in AC_UNITS:
    c = P(s, AC_OUT - depth / 2, y)
    box(bm_case, c, D, N, AC_W, depth, AC_H)
    box(bm_grille, P(s, AC_OUT + 0.005, y - 0.02), D, N, AC_W - 0.08, 0.01, AC_H - 0.14)   # front grille
    fw = (LIGHT_W - AC_W) / 2                               # filler panels closing the rest of the light width
    for side in (-1, 1):
        box(bm_fill, P(s + side * (AC_W / 2 + fw / 2), -AC_IN + 0.03, y), D, N, fw, 0.03, AC_H)
parts.append(new_obj('r5_f3_ac_case', bm_case, M_AC, src))
parts.append(new_obj('r5_f3_ac_grille', bm_grille, M_GRILLE, src))
parts.append(new_obj('r5_f3_ac_filler', bm_fill, M_FRAME, src))

# 2c. ground-storey units: lower the heads to the measured height, close the top of the openings with brick
units = [o for o in bpy.data.objects if o.type == 'MESH' and '_ground' in o.name and o.name.startswith('f')
         and o.data.name.startswith('unit_ground')]
for u in units:                          # a re-run starts from the round-4 transforms
    if 'r5_orig_z' in u:
        u.location.z, u.scale.z = u['r5_orig_z']


def world(o):                            # objects in hidden collections are not evaluated: build matrix_world by hand
    m = o.matrix_basis.copy()
    while o.parent is not None:
        m = o.parent.matrix_basis @ o.matrix_parent_inverse @ m
        o = o.parent
    return m


unit_mats = {'core-glass', 'stone:#b3a891:1.2:0.28:0:null', 'metal:#403d3a:0.6:0.35'}
frames = []
for u in units:
    lo = [min(c[i] for c in u.bound_box) for i in range(3)]
    hi = [max(c[i] for c in u.bound_box) for i in range(3)]
    mw = world(u)
    frames.append((mw, mw.inverted(), lo, hi))
moved = 0
for o in exp.objects:
    if o.type != 'MESH' or o.data.materials[0].name not in unit_mats:
        continue
    for v in o.data.vertices:
        for (mw, inv, lo, hi) in frames:
            l = inv @ v.co
            if all(lo[i] - 0.005 <= l[i] <= hi[i] + 0.005 for i in range(3)):
                zb = lo[2]
                l.z = zb + (l.z - zb) * (UNIT_HEAD - zb) / (hi[2] - zb)
                v.co = mw @ l
                moved += 1
                break
    o.data.update()
bm = bmesh.new()
for (mw, inv, lo, hi) in frames:      # brick infill over the old opening top: flush with the wall face, 0.25 m deep
    vs = [bm.verts.new(mw @ Vector((x, y, z))) for x in (lo[0] - 0.01, hi[0] + 0.01) for y in (0.0, 0.25)
          for z in (UNIT_HEAD, UNIT_HEAD_OLD + 0.005)]
    for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
        bm.faces.new([vs[i] for i in q])
parts.append(new_obj('r5_ground_unit_infill', bm, M_BRICK, src))
# keep the editable source units in step (linked duplicates: object transform only; originals kept in a property)
for u in units:
    if 'r5_orig_z' not in u:
        u['r5_orig_z'] = (u.location.z, u.scale.z)
    z0, sz = u['r5_orig_z']
    zb = 0.52 if 'panel' not in u.data.name else 0.45
    k = (UNIT_HEAD - zb) / (UNIT_HEAD_OLD - zb)
    u.scale.z = sz * k
    u.location.z = z0 + zb * (1 - k)
print('R5 ground units:', len(units), 'verts moved', moved)

# ---- 3. join copies into the export mesh of the same material ------------------------------------------------------
by_mat = {o.data.materials[0].name: o for o in exp.objects if o.type == 'MESH' and o.data.materials}
for p in parts:
    tgt = by_mat[p.data.materials[0].name]
    bm_tmp = bmesh.new()
    bm_tmp.from_mesh(tgt.data)
    other = p.data.copy()
    other.transform(p.matrix_world)
    bm_tmp.from_mesh(other)              # appends; same UV layer name ('Float2') and single material slot
    bm_tmp.to_mesh(tgt.data)
    bm_tmp.free()
    bpy.data.meshes.remove(other)

tris = sum(sum(len(f.vertices) - 2 for f in o.data.polygons) for o in exp.objects if o.type == 'MESH')
print('R5 parts:', [p.name for p in parts], 'export tris (incl. signs/lamps meshes outside this collection):', tris)
bpy.ops.wm.save_mainfile()
