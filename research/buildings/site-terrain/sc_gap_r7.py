"""Repair r7: slab at the r7 box level L -1.44 (owner decision), guard repair_r7_gap. Was:
Repair r4: sc_gap.py without the concrete plinths on Curry's two SW-tip faces (court-29: Curry's glass stands on the
walk; its base is lowered by curry_base_r4.py). Guard scene['repair_r4_gap'].
Original r3 notes:
Terrain r3: the brick passage between the Snell-Curry court pocket (x 112.4) and the sculpture court's NW notch, along
Curry's south-west tip (site-core-paths brick + an OSM footway at grade, in neither court's stencil pit) is lowered with
both courts: brick slab at -1.44 (paving top, flush with the pocket and the sculpture court) + concrete plinths on the two
Curry faces. Polygon GAP is also the sculpture court module's extra pit (site-sculpture-court.js, PLAN-independent).
usage: blender -b assets/blender/core/site-sculpture-court.blend --python research/buildings/site-terrain/sc_gap_r4.py"""
import bpy, bmesh, math
from mathutils import Vector
GAP = [(112.1, 102.9), (115.55, 101.07), (118.11, 105.58), (118.0, 106.0), (112.23, 110.33), (112.1, 110.4)]   # slab: up to the court / sculpture-court edges
# the walkable / stencil pit polygon (court-sc-delta.json 'gap') overlaps both neighbours a little
CURRY = [(112.1, 102.9), (115.55, 101.07), (118.11, 105.58)]
Y = -1.44          # r7: the box level L (ez_field_r7.py)
sc = bpy.context.scene
if sc.get('terrain_r3_gap') or sc.get('repair_r4_gap') or sc.get('repair_r7_gap'): raise SystemExit('sc_gap_r7: already applied')
def add(obj, polys, color=None, uvs=None):
    o = bpy.data.objects[obj]; mwi = o.matrix_world.inverted(); bm = bmesh.new(); bm.from_mesh(o.data)
    col = bm.loops.layers.color.active or bm.loops.layers.float_color.active; uv = bm.loops.layers.uv.active
    for q, up in polys:
        f = bm.faces.new([bm.verts.new(mwi @ Vector((x, -z, y))) for (x, z, y) in q]); f.normal_update()
        n = o.matrix_world.to_3x3() @ f.normal
        if (n.x * up[0] + n.y * up[1] + n.z * up[2]) < 0: f.normal_flip()
        for l in f.loops:
            w = o.matrix_world @ l.vert.co
            if col is not None and color: l[col] = color
            if uv is not None: l[uv].uv = uvs(w.x, -w.y, w.z)
    bm.normal_update(); bm.to_mesh(o.data); bm.free(); o.data.update()
# brick: copy the UV scale of the court brick (least squares over its top faces)
import numpy as np
o = bpy.data.objects['site-sculpture-court:brick']; me = o.data; uvl = me.uv_layers.active.data; A = []; U = []
for p in me.polygons:
    if p.normal.z < 0.9: continue
    for li in p.loop_indices:
        w = o.matrix_world @ me.vertices[me.loops[li].vertex_index].co; A.append([w.x, w.y, 1.0]); U.append(list(uvl[li].uv))
    if len(A) > 3000: break
M, *_ = np.linalg.lstsq(np.array(A), np.array(U), rcond=None)
add('site-sculpture-court:brick', [([(x, z, Y) for (x, z) in GAP], (0, 0, 1))], uvs=lambda x, z, y: tuple(np.array([x, -z, 1.0]) @ M))
pl = []
for a, b in zip(CURRY, CURRY[1:]):
    L = math.dist(a, b); ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L; nx, nz = -uz, ux          # GAP is on the +n side?
    mx, mz = (a[0] + b[0]) / 2 + nx * 0.5, (a[1] + b[1]) / 2 + nz * 0.5
    def pip(x, z, p=GAP):
        c = False
        for i in range(len(p)):
            ax, az = p[i]; bx, bz = p[i - 1]
            if (az > z) != (bz > z) and x < (bx - ax) * (z - az) / (bz - az) + ax: c = not c
        return c
    if not pip(mx, mz): nx, nz = -nx, -nz
    p = (a[0] + nx * 0.03, a[1] + nz * 0.03); q = (b[0] + nx * 0.03, b[1] + nz * 0.03)
    pl.append(([(p[0], p[1], Y - 0.3), (q[0], q[1], Y - 0.3), (q[0], q[1], 0.03), (p[0], p[1], 0.03)], (nx, -nz, 0)))
if False: add('site-sculpture-court:tint', pl, color=(0.50, 0.50, 0.48, 1.0), uvs=lambda x, z, y: ((x + z) * 0.5, y * 0.5))
sc['repair_r7_gap'] = 1
bpy.ops.wm.save_mainfile(); print('sc_gap_r4: saved')
