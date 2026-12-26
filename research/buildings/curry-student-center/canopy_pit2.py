"""Terrain r3 (owner 2026-12-25, shot 122): the curved stair now descends to a landing IN FRONT of the canopy door
(site-snell-curry-court gen_geom.py r3, landing -2.36 = F - 0.92), so the door goes down to the landing again (court-26:
threshold ~0.85 m below the plaza; v1 had it at -2.29). Moves canopy_pit.py's already-lowered door group (surround,
glass doors, canopy, soffit lights, sconce; faces inside u 0.85-2.7, v 51.5-57.2, y -1.6..3.0) and the canopy letters
(curry_court, y 3.6-4.2 over the same span) down by PIT2 = 0.95 -> threshold -2.31, and adds the brick patch above the
surround (v 51.87-57.17, y 0.99-1.94). Idempotent: does nothing when the door glass already starts below -2.0.
usage: blender -b assets/blender/core/curry-student-center.blend --python research/buildings/curry-student-center/canopy_pit2.py"""
import bpy, bmesh
import numpy as np
from mathutils import Vector
PIT2 = 0.95
O = (127.4, 113.5); TU = (0.8813619, -0.47244174); NV = (-0.47244174, -0.8813619)
U0, U1, V0, V1, Y0, Y1 = 0.85, 2.7, 51.5, 57.2, -1.6, 3.0
LU0, LU1, LY0, LY1 = -1.0, 2.8, 3.6, 4.2          # letters on the canopy fascia (curry_court)
SUR_V0, SUR_V1, SUR_TOP = 51.87, 57.17, 3.45 - 1.51
def uvy(co):
    x, z = co.x - O[0], -co.y - O[1]
    return x * TU[0] + z * TU[1], x * NV[0] + z * NV[1], co.z
def loc(u, v, y):
    return Vector((O[0] + TU[0] * u + NV[0] * v, -(O[1] + TU[1] * u + NV[1] * v), y))
inbox = lambda p: U0 - 1e-3 <= p[0] <= U1 + 1e-3 and V0 - 1e-3 <= p[1] <= V1 + 1e-3 and Y0 <= p[2] <= Y1
inlet = lambda p: LU0 <= p[0] <= LU1 and V0 - 1.5 <= p[1] <= V1 + 1.5 and LY0 <= p[2] <= LY1
g = bpy.data.objects['curry-student-center:core-glass']
low = min((g.matrix_world @ g.data.vertices[i].co).z for p in g.data.polygons for i in p.vertices if all(inbox(uvy(g.matrix_world @ g.data.vertices[j].co)) for j in p.vertices) or True)
done = any(all(inbox(uvy(g.matrix_world @ g.data.vertices[i].co)) for i in p.vertices) and min((g.matrix_world @ g.data.vertices[i].co).z for i in p.vertices) < -2.0 for p in g.data.polygons)
if done:
    print('canopy_pit2: already lowered, nothing to do')
else:
    moved = 0; brick = None
    for o in bpy.data.objects:
        if o.type != 'MESH': continue
        if o.name.startswith('curry-student-center:brick'): brick = o; continue
        test = inlet if o.name.startswith('curry_court') else inbox
        mw = o.matrix_world; mwi = mw.inverted()
        bm = bmesh.new(); bm.from_mesh(o.data); verts = set()
        for f in bm.faces:
            if all(test(uvy(mw @ v.co)) for v in f.verts): verts.update(f.verts)
        for v in verts:
            w = mw @ v.co; w.z -= PIT2; v.co = mwi @ w
        if verts: bm.to_mesh(o.data); o.data.update(); moved += len(verts); print('  lowered', o.name, len(verts))
        bm.free()
    me = brick.data; mw = brick.matrix_world; mwi = mw.inverted(); uvl = me.uv_layers.active; rows = []
    for p in me.polygons:
        for li in p.loop_indices:
            u, v, y = uvy(mw @ me.vertices[me.loops[li].vertex_index].co)
            if abs(u - 2.3) < 0.02 and 48.5 <= v <= 58: rows.append((v, y, uvl.data[li].uv.x, uvl.data[li].uv.y))
    A = np.array([[r[0], r[1], 1.0] for r in rows]); cx = np.linalg.lstsq(A, np.array([r[2] for r in rows]), rcond=None)[0]; cy = np.linalg.lstsq(A, np.array([r[3] for r in rows]), rcond=None)[0]
    bm = bmesh.new(); bm.from_mesh(me); uvb = bm.loops.layers.uv.active
    y0, y1 = SUR_TOP - PIT2, SUR_TOP
    corners = [(SUR_V1, y0), (SUR_V0, y0), (SUR_V0, y1), (SUR_V1, y1)]
    f = bm.faces.new([bm.verts.new(mwi @ loc(2.3, v, y)) for (v, y) in corners]); f.material_index = 0
    for lp, (v, y) in zip(f.loops, corners): lp[uvb].uv = (cx[0] * v + cx[1] * y + cx[2], cy[0] * v + cy[1] * y + cy[2])
    bm.normal_update()
    if (mw.to_3x3() @ f.normal).dot(Vector((-TU[0], TU[1], 0))) < 0: f.normal_flip()
    bm.to_mesh(me); me.update(); bm.free()
    print('canopy_pit2: moved', moved, 'verts by', -PIT2, '+ brick patch')
    bpy.ops.wm.save_mainfile()
