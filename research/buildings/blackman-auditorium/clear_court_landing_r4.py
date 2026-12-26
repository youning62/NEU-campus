"""Repair r4: remove the Blackman site pieces (fix_path_* objects: a 7.8 m slab with pipe rails, an oval curbed bed with
its mulch / shrubs) that stand inside the Snell-Curry court's sunken landing / curved stair / ramp outline (they were laid
out for an earlier landing and now float over the BPDA landing at -2.36, owner shot 122: 'white plane in front of the
door'). Faces touching the court plan's sunk outline (+0.15 m) below 1.5 m are deleted.
usage: blender -b assets/blender/core/blackman-auditorium.blend --python research/buildings/blackman-auditorium/clear_court_landing_r4.py"""
import bpy, bmesh, json, os, sys
sys.path.append('/usr/local/lib/python3.13/site-packages')
from shapely.geometry import Polygon, Point, MultiPoint
from shapely.prepared import prep
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
C = json.load(open(os.path.join(REPO, 'src/world/b/core/_site/snell-curry-court-plan.json')))
S = prep(Polygon(C['sunk']['poly']).buffer(0.15))
n = 0
for o in bpy.data.objects:
    if o.type != 'MESH' or not o.name.startswith('fix_path'): continue
    mw = o.matrix_world
    bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
    def hit(f):
        P = [mw @ v.co for v in f.verts]
        if min(p.z for p in P) > 1.5: return False
        h = MultiPoint([(p.x, -p.y) for p in P]).convex_hull
        return S.intersects(h.buffer(0.01))
    kill = [f for f in bm.faces if hit(f)]
    if kill:
        bmesh.ops.delete(bm, geom=kill, context='FACES'); bm.to_mesh(o.data); o.data.update(); n += len(kill)
        print('clear_court_landing_r4:', o.name, len(kill))
    bm.free()
bpy.ops.wm.save_mainfile()
print('clear_court_landing_r4: deleted faces', n)
