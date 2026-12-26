"""Curry NW canopy entrance (E1 west face u = 2.3, door v 52.92-56.22, lane B #46(a)) into the sunken forecourt.
The restored site-ell-ring + Curry forecourt (gen_path_curry.py, floor -2.29 = ring -1.44 - 0.85) put the canopy door
at the bottom of the forecourt, as in the owner-approved test/merge-a-b (Lane A build_blend.py PIT = 0.85 + 1.44).
This headless edit of assets/blender/core/curry-student-center.blend moves main's canopy door group (precast surround,
glass doors, red / silver canopy, soffit lights, sconce) down by PIT, so the threshold is 0.15 - 2.29 = -2.14
(lane B #47(a)), and fills the brick wall above the lowered surround (v 51.87-57.17, y 1.16-3.45).
Idempotent: does nothing when the door glass already starts below grade.
usage: blender -b assets/blender/core/curry-student-center.blend --python research/buildings/curry-student-center/canopy_pit.py
Then run court_facades.py (it moves the canopy letters with the same PIT)."""
import bpy, bmesh
from mathutils import Vector

PIT = 1.51          # terrain r1: the door stays at the top of the Snell-Curry court ramp (r12: door 0.15 on ramp top 0.07), court lowered by 1.51 there -> threshold -1.36
O = (127.4, 113.5); TU = (0.8813619, -0.47244174); NV = (-0.47244174, -0.8813619)
U0, U1, V0, V1, Y0, Y1 = 0.85, 2.7, 51.5, 57.2, -0.05, 4.5
SUR_V0, SUR_V1, SUR_TOP = 51.87, 57.17, 3.45


def uvy(co):
    x, z = co.x - O[0], -co.y - O[1]
    return x * TU[0] + z * TU[1], x * NV[0] + z * NV[1], co.z


def loc(u, v, y):
    return Vector((O[0] + TU[0] * u + NV[0] * v, -(O[1] + TU[1] * u + NV[1] * v), y))


def inbox(p):
    u, v, y = p
    return U0 - 1e-3 <= u <= U1 + 1e-3 and V0 - 1e-3 <= v <= V1 + 1e-3 and Y0 <= y <= Y1


glass = [o for o in bpy.data.objects if o.type == 'MESH' and o.name == 'curry-student-center:core-glass']
done = False
for o in glass:
    mw = o.matrix_world
    for p in o.data.polygons:
        vs = [uvy(mw @ o.data.vertices[i].co) for i in p.vertices]
        if all(inbox(q) for q in vs) and min(q[2] for q in vs) < -1.0: done = True
if done:
    print('canopy_pit: already lowered, nothing to do')
else:
    moved = 0
    brick = None
    for o in bpy.data.objects:
        if o.type != 'MESH' or o.name.startswith('curry_court'): continue
        if o.name.startswith('curry-student-center:brick'): brick = o; continue
        mw = o.matrix_world; mwi = mw.inverted()
        bm = bmesh.new(); bm.from_mesh(o.data)
        verts = set()
        for f in bm.faces:
            if all(inbox(uvy(mw @ v.co)) for v in f.verts): verts.update(f.verts)
        for v in verts:
            w = mw @ v.co; w.z -= PIT; v.co = mwi @ w
        if verts:
            bm.to_mesh(o.data); o.data.update(); moved += len(verts)
            print('  lowered', o.name, len(verts), 'verts')
        bm.free()
    # brick patch above the lowered surround, on the u = 2.3 wall plane, UVs fitted to the wall's own mapping
    if brick is not None:
        me = brick.data; mw = brick.matrix_world; mwi = mw.inverted()
        uvl = me.uv_layers.active
        rows = []
        for p in me.polygons:
            for li in p.loop_indices:
                vi = me.loops[li].vertex_index
                u, v, y = uvy(mw @ me.vertices[vi].co)
                if abs(u - 2.3) < 0.02 and 48.5 <= v <= 58: rows.append((v, y, uvl.data[li].uv.x, uvl.data[li].uv.y))
        import numpy as np
        A = np.array([[r[0], r[1], 1.0] for r in rows]); bx = np.array([r[2] for r in rows]); by = np.array([r[3] for r in rows])
        cx = np.linalg.lstsq(A, bx, rcond=None)[0]; cy = np.linalg.lstsq(A, by, rcond=None)[0]
        bm = bmesh.new(); bm.from_mesh(me)
        uvb = bm.loops.layers.uv.active
        y0, y1 = SUR_TOP - PIT, SUR_TOP
        corners = [(SUR_V1, y0), (SUR_V0, y0), (SUR_V0, y1), (SUR_V1, y1)]       # outward normal -u (west)
        vs = [bm.verts.new(mwi @ loc(2.3, v, y)) for (v, y) in corners]
        f = bm.faces.new(vs)
        mi = [i for i, m in enumerate(me.materials)][0]
        f.material_index = mi
        for lp, (v, y) in zip(f.loops, corners):
            lp[uvb].uv = (cx[0] * v + cx[1] * y + cx[2], cy[0] * v + cy[1] * y + cy[2])
        bm.normal_update()
        n = mw.to_3x3() @ f.normal
        if n.dot(Vector((-TU[0], TU[1], 0))) < 0: f.normal_flip()
        bm.to_mesh(me); me.update(); bm.free()
        print('  brick patch added, uv fit from', len(rows), 'loops')
    print('canopy_pit: moved', moved, 'verts by', -PIT)
    bpy.ops.wm.save_mainfile()
