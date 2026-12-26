# Snell Library west service drive + brick band at the west stairs (area2, 2026-12-24).
#   blender -b assets/blender/core/site-core-paths.blend --python research/buildings/site-core/court/snell_west_drive.py
# Evidence: owner photos snell-45 / snell-46 (private repo, snell-library-undercroft/): the west stair and corner stair foot
# have a red-brick band ~1.5-2 m deep, then an asphalt drive with faded white painted diagonal stripes. Extent: BPDA 2023
# ortho (PDDL), asphalt rectangle fitted on the image (min-area rect of the grey, low-red pixels between Snell Engineering and
# Snell Library): corners (47.97,138.65) (54.73,135.42) (66.62,160.25) (59.86,163.49) game x,z. The east edge is held at
# u 60.9 at the north end (ortho fit 60.2) so the band stays >= 1.5 m in front of the stair foot (u 59.3) as the photos
# show. Lane_A's drive polygon (fix_snell_plaza_site-asphalt-walk, x 40.8-75.6, z 135.6-185.6) sat ~3.5 m further west
# and ran 20 m further south than the ortho shows, so only its idea (asphalt, raised a few cm) is kept.
# Brick band: the bare ground strip (green-grey ground-base) between site-core-paths' brick and Snell's west / corner stairs,
# read from a 0.25 m top-surface raycast grid of the built game (.agent/area2/gridprobe.mjs) -> polygon in
# research/buildings/site-core/court/snell_west_band.json, grown 0.15 m under the neighbours (never into the Snell-Curry
# court). Stripes: positions are approximate (the photos only show faded diagonal pairs near the band).
# Re-runnable: objects named snell_west_* are replaced.
import bpy, bmesh, json, os
HERE = os.path.dirname(os.path.abspath(__file__))
O = (110.7, 112.0); U = (-0.8681, 0.4963); V = (0.4963, 0.8681)          # Snell NW-facade frame (snell-undercroft-plan.json)
def W(u, v): return (O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v)
Y_ASPH, Y_PAINT, Y_BAND = 0.09, 0.095, 0.045                              # brick layers below are 0.028 / 0.056

for o in [o for o in bpy.data.objects if o.name.startswith('snell_west_')]: bpy.data.objects.remove(o, do_unlink=True)
parent = bpy.data.objects['b-core-site-core-paths']
coll = bpy.data.objects['site-core-paths:site-brick-pave'].users_collection[0]
M_BRICK = bpy.data.materials['site-brick-pave']; M_ASPH = bpy.data.materials['site-asphalt-walk']
M_PAINT = bpy.data.materials.get('site-paint-faded') or bpy.data.materials.new('site-paint-faded')
M_PAINT.use_nodes = True
bs = M_PAINT.node_tree.nodes.get('Principled BSDF')
bs.inputs['Base Color'].default_value = (0.70, 0.70, 0.66, 1); bs.inputs['Roughness'].default_value = 0.9

def make(name, mat, polys, y, uvs='world'):
    """polys: list of rings of game (x, z); Blender X = x, Y = -z. UV = metres (x, 1 - Y) like the plaza brick."""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')
    for ring in polys:
        vs = [bm.verts.new((x, -z, y)) for x, z in ring]
        f = bm.faces.new(vs); f.normal_update()
        if f.normal.z < 0: f.normal_flip()
        for l in f.loops: l[uvl].uv = (l.vert.co.x, 1 - l.vert.co.y)
    ng = [f for f in bm.faces if len(f.verts) > 4]
    if ng: bmesh.ops.triangulate(bm, faces=ng, quad_method='BEAUTY', ngon_method='EAR_CLIP')
    bm.normal_update()
    for f in bm.faces:
        if f.normal.z < 0: f.normal_flip()
    bm.to_mesh(me); bm.free(); me.materials.append(mat)
    ob = bpy.data.objects.new(name, me); coll.objects.link(ob); ob.parent = parent
    ob.matrix_parent_inverse = parent.matrix_world.inverted()
    print(name, 'faces', len(me.polygons))
    return ob

# asphalt drive (uv corners: NE, SE, SW, NW)
drive = [W(60.9, -7.40), W(62.21, 20.01), W(69.69, 19.47), W(67.68, -8.00)]
make('snell_west_drive_asphalt', M_ASPH, [drive], Y_ASPH)

# faded diagonal stall stripes on the east half (0.1 m wide, 3.0 m long, 45 deg to the drive axis, 2.6 m apart)
import math
a0, a1 = drive[0], drive[1]; L = math.dist(a0, a1); ax = ((a1[0] - a0[0]) / L, (a1[1] - a0[1]) / L)
bx = (-ax[1], ax[0])                                                      # across, pointing west (into the drive)
if (drive[3][0] - drive[0][0]) * bx[0] + (drive[3][1] - drive[0][1]) * bx[1] < 0: bx = (-bx[0], -bx[1])
d45 = ((ax[0] + bx[0]) / math.sqrt(2), (ax[1] + bx[1]) / math.sqrt(2)); n45 = (-d45[1], d45[0])
stripes = []
for k in range(4):
    s = 7.0 + 2.6 * k
    p = (a0[0] + ax[0] * s + bx[0] * 0.6, a0[1] + ax[1] * s + bx[1] * 0.6)
    q = (p[0] + d45[0] * 3.0, p[1] + d45[1] * 3.0)
    h = 0.05
    stripes.append([(p[0] - n45[0] * h, p[1] - n45[1] * h), (q[0] - n45[0] * h, q[1] - n45[1] * h),
                    (q[0] + n45[0] * h, q[1] + n45[1] * h), (p[0] + n45[0] * h, p[1] + n45[1] * h)])
make('snell_west_drive_stripes', M_PAINT, stripes, Y_PAINT)

# brick band at the west / corner stair foot
band = json.load(open(os.path.join(HERE, 'snell_west_band.json')))
make('snell_west_band_brick', M_BRICK, [p['o'] for p in band], Y_BAND)

bpy.ops.wm.save_mainfile()
print('SAVED', bpy.data.filepath)
