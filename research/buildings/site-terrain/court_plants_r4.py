"""Repair r4: carry the court's treekit plants (clipfix moves + the terrain-r3 deletions) from the previous court blend into
the rebuilt r4 one. The r4 beds changed shape vertically (north-bed tip and island ride the island-walk ramp, the SE planter
soil follows the 1.51 m drop to the lowered Curry walk), so each plant is re-seated rigidly by the change of the bed soil
(mulch top) right under its base: dz = new mulch - old mulch (both blends warped, i.e. final game heights). A plant with
no mulch under it any more (paving / sunken zone) is deleted if it is a shrub (< 3 m), trees keep the old height change
of the surface under them.
Also deleted, as terrain r3 did: the Hayden-bed shrubs along the rainbow steel stair and the stray spruce (owner, shot 122).
usage: blender -b <new court.blend> --python research/buildings/site-terrain/court_plants_r4.py -- <old court.blend>"""
import bpy, sys, os, json
sys.path.append('/usr/local/lib/python3.13/site-packages')
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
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
OLD = sys.argv[sys.argv.index('--') + 1]
OBJ = 'court_trees_shrubs_treekit'
assert OBJ not in bpy.data.objects, 'plants already present'
new_mulch = bpy.data.objects['court_bed_mulch']
with bpy.data.libraries.load(OLD, link=False) as (src, dst):
    dst.objects = [OBJ, 'court_bed_mulch', 'court_paving_brick']
ob, old_mulch, old_pave = dst.objects
for o in dst.objects: bpy.context.scene.collection.objects.link(o)
dg = bpy.context.evaluated_depsgraph_get()
T = {'nm': BVHTree.FromObject(new_mulch, dg), 'om': BVHTree.FromObject(old_mulch, dg), 'op': BVHTree.FromObject(old_pave, dg),
     'np': BVHTree.FromObject(bpy.data.objects['court_paving_brick'], dg)}
def top(k, x, y, z0):
    hit = T[k].ray_cast(Vector((x, y, z0 + 2.5)), Vector((0, 0, -1)), 6.0)
    return None if hit[0] is None else hit[0].z
PLAN = json.load(open(os.path.join(REPO, 'src/world/b/core/_site/snell-curry-court-plan.json')))
SUNK = Path(np.array(PLAN['sunk']['poly']))
HEDGE = Path(np.array([(83.0, 56.8), (87.6, 56.3), (93.9, 66.8), (94.0, 72.6), (90.2, 72.6), (83.6, 62.2)]))
SPRUCE = (95.38, 71.45)
co, ed = mesh_arrays(ob)
vpid, P = plants(ob, co, ed)
newco = co.copy(); kill = np.zeros(len(co), bool); log = {'hedge': 0, 'spruce': 0, 'sunk': 0, 'nomulch': 0, 'moved': 0, 'tree_pave': 0}
for p in P:
    bx, by, bz = p['base']; x, z = bx, -by; idx = p['verts']
    h = float(np.ptp(co[idx, 2]))
    if HEDGE.contains_point((x, z)) and h < 3.0: kill[idx] = True; log['hedge'] += 1; continue
    if np.hypot(x - SPRUCE[0], z - SPRUCE[1]) < 0.9 and h > 3.0: kill[idx] = True; log['spruce'] += 1; continue
    if SUNK.contains_point((x, z)): kill[idx] = True; log['sunk'] += 1; continue
    a, b = top('om', bx, by, bz), top('nm', bx, by, bz)
    if a is not None and b is not None:
        d = b - a
    elif h < 3.0:
        kill[idx] = True; log['nomulch'] += 1; continue
    else:
        a2 = a if a is not None else top('op', bx, by, bz); b2 = b if b is not None else top('np', bx, by, bz)
        d = (b2 - a2) if (a2 is not None and b2 is not None) else 0.0; log['tree_pave'] += 1
    if abs(d) > 1e-4: newco[idx, 2] += d; log['moved'] += 1
me = ob.data
me.vertices.foreach_set('co', newco.ravel())
import bmesh
bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.flatnonzero(kill)], context='VERTS')
bm.to_mesh(me); me.update(); bm.free()
ob['pit'] = 1
for o in (old_mulch, old_pave):
    m = o.data; bpy.data.objects.remove(o, do_unlink=True); bpy.data.meshes.remove(m)
print('court_plants_r4:', len(P), 'plants', log, 'verts deleted', int(kill.sum()))
bpy.ops.wm.save_mainfile()
