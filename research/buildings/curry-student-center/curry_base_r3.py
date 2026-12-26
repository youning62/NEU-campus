"""Terrain r3 (owner shot 123): the ground along Curry's south arcade (sculpture court) and its south-west corner arcade
(Snell-Curry walk) is now the low basin (-1.44, ramping back to 0 toward the east drive). The arcade floors (curry-concrete
slabs at y 0-0.15 in curry_court / curry_sw_detail / curry_sw_corner2) would hang 1.44 m over the court: they are lowered
to the adjacent ground G (nearest lowered ground within 9 m, from the r3 height grid .agent/terrain/sc/curry_g.npy) and
the arcade (pilotis, frames, glazing) is stretched y' = y + G * (1 - y / 3.5) below 3.5 m; skirt faces close the floor
slabs' outer edges back up to their old height (no see-through gaps under the glass line).
Guard: scene['terrain_r3_base'].
usage: blender -b assets/blender/core/curry-student-center.blend --python research/buildings/curry-student-center/curry_base_r3.py -- <curry_g.npy> <curry_g.json>"""
import bpy, bmesh, sys, json
import numpy as np
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]
G = np.load(A[0]); M = json.load(open(A[1]))
sc = bpy.context.scene
if sc.get('terrain_r3_base'): raise SystemExit('curry_base_r3: already applied')
HS = 3.5
def g(x, z):
    i = (x - M['x0']) / M['step']; j = (z - M['z0']) / M['step']
    if i < 0 or j < 0 or i >= G.shape[1] - 1 or j >= G.shape[0] - 1: return 0.0
    i0, j0 = int(i), int(j); fi, fj = i - i0, j - j0
    return float(G[j0, i0] * (1 - fi) * (1 - fj) + G[j0, i0 + 1] * fi * (1 - fj) + G[j0 + 1, i0] * (1 - fi) * fj + G[j0 + 1, i0 + 1] * fi * fj)
tot = 0
for name in ('curry_court', 'curry_sw_detail', 'curry_sw_corner2'):
    o = bpy.data.objects.get(name)
    if o is None: continue
    mw = o.matrix_world; mwi = mw.inverted()
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table()
    floor = set()
    for f in bm.faces:
        c = mw @ f.calc_center_median(); n = mw.to_3x3() @ f.normal
        mat = o.data.materials[f.material_index].name if o.data.materials else ''
        if n.z > 0.9 and -0.05 < c.z < 0.2 and 'concrete' in mat and g(c.x, -c.y) < -0.05: floor.add(f)
    # boundary edges of the floor slabs (before moving): edges with exactly one floor face
    bedges = [e for e in {e for f in floor for e in f.edges} if sum(1 for lf in e.link_faces if lf in floor) == 1]
    old = {v.index: (mw @ v.co).z for v in bm.verts}
    n = 0
    for v in bm.verts:
        w = mw @ v.co
        if w.z >= HS: continue
        d = g(w.x, -w.y)
        if d > -0.02: continue
        w.z += d * (1 - max(w.z, 0) / HS); v.co = mwi @ w; n += 1
    # skirts
    sk = 0
    for e in bedges:
        a, b = e.verts
        wa, wb = mw @ a.co, mw @ b.co
        if old[a.index] - wa.z < 0.05 and old[b.index] - wb.z < 0.05: continue
        va = bm.verts.new(mwi @ Vector((wa.x, wa.y, old[a.index]))); vb = bm.verts.new(mwi @ Vector((wb.x, wb.y, old[b.index])))
        try:
            f = bm.faces.new((a, b, vb, va)); f.material_index = next(iter(e.link_faces)).material_index; sk += 1
        except ValueError: pass
    bm.normal_update(); bm.to_mesh(o.data); bm.free(); o.data.update()
    print('curry_base_r3:', name, 'floor faces', len(floor), 'verts moved', n, 'skirts', sk); tot += n
sc['terrain_r3_base'] = 1
bpy.ops.wm.save_mainfile()
print('saved', tot)
