"""Repair r4 (owner shots 122 / 125: "plinths along the walls"): instead of the court's light granite skirt in front of a
building face where the court floor is lower than the building's wall bottom, the building's own wall is extended down:
every open bottom edge of a near-vertical wall face lying on one of the given face lines (within TOL) and higher than the
target floor is extruded straight down to Y_TO, with the same material and its UVs continued (planar fit of the adjacent
face's UV against world position), so brick / stone courses run on below the old wall bottom.
usage: blender -b <building.blend> --python research/buildings/site-terrain/wall_extend_r4.py -- <lines.json> <Y_TO> <guard> [ZLO ZHI]
(only bottom edges between ZLO and ZHI, default -0.1 .. 0.3 = wall bottoms at grade)
lines.json: [[[x, z], [x, z], ...], ...] game coords (polylines along the faces)."""
import bpy, bmesh, sys, json, math
import numpy as np
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]
LINES = json.load(open(A[0])); Y_TO = float(A[1]); GUARD = A[2]
ZLO, ZHI = (float(A[3]), float(A[4])) if len(A) > 4 else (-0.1, 0.3)
TOL = 0.35
sc = bpy.context.scene
if sc.get(GUARD): raise SystemExit('wall_extend_r4: %s already applied' % GUARD)
def segd(x, z, a, b):
    ex, ez = b[0] - a[0], b[1] - a[1]; L2 = ex * ex + ez * ez or 1e-9
    t = max(0, min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / L2)); return math.hypot(x - a[0] - ex * t, z - a[1] - ez * t)
def online(x, z): return any(segd(x, z, a, b) < TOL for L in LINES for a, b in zip(L, L[1:]))
tot = 0
for o in bpy.data.objects:
    if o.type != 'MESH': continue
    mw = o.matrix_world; mwi = mw.inverted(); m3 = mw.to_3x3()
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table()
    uvl = bm.loops.layers.uv.active
    new = 0
    for e in list(bm.edges):
        walls = [q for q in e.link_faces if abs((m3 @ q.normal).normalized().z) < 0.2]
        if len(walls) != 1 or len(e.link_faces) > 2: continue
        if len(e.link_faces) == 2 and abs((m3 @ [q for q in e.link_faces if q is not walls[0]][0].normal).normalized().z) < 0.8: continue
        f = walls[0]
        a, b = e.verts; wa, wb = mw @ a.co, mw @ b.co
        if abs(wa.z - wb.z) > 0.05 or min(wa.z, wb.z) <= Y_TO + 0.05 or not (ZLO <= wa.z <= ZHI): continue
        if min(w.z for w in (mw @ v.co for v in f.verts)) < min(wa.z, wb.z) - 0.02: continue   # not the face's bottom edge
        if not (online(wa.x, -wa.y) and online(wb.x, -wb.y)): continue
        # UV plane fit u,v = M [x y z 1] over the face's loops
        P = np.array([[*(mw @ l.vert.co), 1.0] for l in f.loops]); UV = np.array([tuple(l[uvl].uv) for l in f.loops]) if uvl else None
        va = bm.verts.new(mwi @ Vector((wa.x, wa.y, Y_TO))); vb = bm.verts.new(mwi @ Vector((wb.x, wb.y, Y_TO)))
        # keep the wall face's winding: the face lists a then b (or b then a) along its loop
        la = next(l for l in f.loops if l.vert == a)
        order = (b, a, va, vb) if la.link_loop_next.vert == b else (a, b, vb, va)
        try: nf = bm.faces.new(order)
        except ValueError: continue
        nf.material_index = f.material_index; nf.smooth = f.smooth
        if uvl is not None:
            M, *_ = np.linalg.lstsq(P, UV, rcond=None)
            for l in nf.loops:
                w = mw @ l.vert.co; l[uvl].uv = tuple(np.array([w.x, w.y, w.z, 1.0]) @ M)
        new += 1
    if new:
        bm.normal_update(); bm.to_mesh(o.data); o.data.update(); print('wall_extend_r4:', o.name, 'faces', new); tot += new
    bm.free()
sc[GUARD] = 1
bpy.ops.wm.save_mainfile()
print('wall_extend_r4: total', tot)
