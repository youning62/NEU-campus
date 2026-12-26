"""Terrain r3: carry the court's treekit plants (with the clipfix 2a/2e/6 moves) from the previous court blend into the
rebuilt one, re-seated on the r3 field: each plant moves rigidly by DELTA_r3(base) - DELTA_r1(base).
Deleted (owner 2026-12-25, shot 122: "the planting on the right has grown out onto the paving; there is a stair there,
delete it"): the shrubs of the Hayden bed along the rainbow steel stair (x 83-94, z 57-72, plants under 3 m) and the
spruce the clipfix pass had moved out of that stair onto the paving (base ~(95.4, 71.5)); plus any plant standing in the
re-sited sunken landing / curved stair / ramp (it would be buried or float).
usage: blender -b <new court.blend> --python research/buildings/site-terrain/court_plants_r3.py -- <old court.blend> <delta_r1.json>"""
import bpy, sys, os, json
sys.path.append('/usr/local/lib/python3.13/site-packages')
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(REPO, '.agent/clipfix/scripts'))
from cliplib import plants, mesh_arrays
class Path:
    def __init__(self, p): self.p = [tuple(map(float, q)) for q in p]
    def contains_point(self, q):
        x, z = q; c = False; p = self.p
        for i in range(len(p)):
            ax, az = p[i]; bx, bz = p[i - 1]
            if (az > z) != (bz > z) and x < (bx - ax) * (z - az) / (bz - az) + ax: c = not c
        return c
A = sys.argv[sys.argv.index('--') + 1:]
OLD, D1P = A[0], A[1]
OBJ = 'court_trees_shrubs_treekit'
assert OBJ not in bpy.data.objects, 'plants already present'
with bpy.data.libraries.load(OLD, link=False) as (src, dst):
    dst.objects = [OBJ]
ob = dst.objects[0]
bpy.context.scene.collection.objects.link(ob)
def grid(p):
    d = json.load(open(p)); G = np.array(d['d'], float).reshape(d['nz'], d['nx']) / 1000.0
    def f(x, z):
        i = (x - d['x0']) / d['c']; j = (z - d['z0']) / d['c']
        if i < 0 or j < 0 or i >= d['nx'] - 1 or j >= d['nz'] - 1: return 0.0
        i0, j0 = int(i), int(j); fi, fj = i - i0, j - j0
        return float(G[j0, i0] * (1 - fi) * (1 - fj) + G[j0, i0 + 1] * fi * (1 - fj) + G[j0 + 1, i0] * (1 - fi) * fj + G[j0 + 1, i0 + 1] * fi * fj)
    return f
D1 = grid(D1P); D2 = grid(os.path.join(REPO, 'src/world/b/core/_site/court-delta.json'))
PLAN = json.load(open(os.path.join(REPO, 'src/world/b/core/_site/snell-curry-court-plan.json')))
SUNK = Path(np.array(PLAN['sunk']['poly']))
HEDGE = Path(np.array([(83.0, 56.8), (87.6, 56.3), (93.9, 66.8), (94.0, 72.6), (90.2, 72.6), (83.6, 62.2)]))
SPRUCE = (95.38, 71.45)
co, ed = mesh_arrays(ob)
vpid, P = plants(ob, co, ed)
mw = ob.matrix_world; assert all(abs(mw[i][j] - (1 if i == j else 0)) < 1e-6 for i in range(4) for j in range(4)), 'expects identity transform'
newco = co.copy(); kill = np.zeros(len(co), bool); log = {'hedge': 0, 'spruce': 0, 'sunk': 0, 'moved': 0}
for p in P:
    bx, by, bz = p['base']; x, z = bx, -by; idx = p['verts']
    h = float(np.ptp(co[idx, 2]))
    if HEDGE.contains_point((x, z)) and h < 3.0: kill[idx] = True; log['hedge'] += 1; continue
    if np.hypot(x - SPRUCE[0], z - SPRUCE[1]) < 0.9 and h > 3.0: kill[idx] = True; log['spruce'] += 1; continue
    if SUNK.contains_point((x, z)): kill[idx] = True; log['sunk'] += 1; continue
    d = D2(x, z) - D1(x, z)
    if abs(d) > 1e-4: newco[idx, 2] += d; log['moved'] += 1
me = ob.data
me.vertices.foreach_set('co', newco.ravel())
import bmesh
bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.flatnonzero(kill)], context='VERTS')
bm.to_mesh(me); me.update(); bm.free()
ob['pit'] = 1
print('court_plants_r3:', len(P), 'plants', log, 'verts deleted', int(kill.sum()))
bpy.ops.wm.save_mainfile()
