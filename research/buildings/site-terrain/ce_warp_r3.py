"""Terrain r3 (owner shot 124): apply ce_field.py's lane floor to assets/blender/core/site-curry-east.blend.
  1. every vertex inside the lane mask (outside the core) moves by NEW - OLD floor (OLD = Lane A field + r1 door apron,
     same formulas as the old site-curry-east.js): the entrance forecourt / drive junction becomes flat at -1.3;
  2. new paving for the two ramps DS / EL (0.5 m grid clipped to the polygons; asphalt where the game's ground road was,
     brick elsewhere; +0.02 over the floor), objects pit_curryeast_r3_*;
  3. retaining walls on the r3 'wall' edges (concrete face from the floor to 0.15, 0.3 m coping, galvanised pipe rail
     where the drop exceeds 0.4 m) and concrete plinths on the 'plinth' edges (Robinson's west / north faces).
Guard: scene['terrain_r3_ce'].
usage: blender -b assets/blender/core/site-curry-east.blend --python research/buildings/site-terrain/ce_warp_r3.py -- <cls.npy>"""
import bpy, bmesh, json, os, math, sys
sys.path.append('/usr/local/lib/python3.13/site-packages')
import numpy as np
from mathutils import Vector
from shapely.geometry import Polygon, box, Point
from shapely import constrained_delaunay_triangles
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
J = lambda p: json.load(open(os.path.join(REPO, p)))
CE = J('src/world/b/core/_site-curry-east/plan.json'); R3 = J('src/world/b/core/_site-curry-east/r3.json')
CLS = np.load(sys.argv[sys.argv.index('--') + 1]); CX0, CZ0, CC = 158.0, 30.0, 0.25
sc = bpy.context.scene
if sc.get('terrain_r3_ce'): raise SystemExit('ce_warp_r3: already applied')
G = np.array(R3['d'], float).reshape(R3['nz'], R3['nx']) / 1000.0
def pip(x, z, p):
    c = False
    for i in range(len(p)):
        ax, az = p[i]; bx, bz = p[i - 1]
        if (az > z) != (bz > z) and x < (bx - ax) * (z - az) / (bz - az) + ax: c = not c
    return c
def segd(x, z, a, b):
    ex, ez = b[0] - a[0], b[1] - a[1]; L2 = ex * ex + ez * ez or 1e-9
    t = max(0, min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / L2)); return math.hypot(x - a[0] - ex * t, z - a[1] - ez * t)
def grid(x, z):
    i = (x - R3['x0']) / R3['c']; j = (z - R3['z0']) / R3['c']
    i = min(max(i, 0), R3['nx'] - 1.001); j = min(max(j, 0), R3['nz'] - 1.001); i0, j0 = int(i), int(j); fi, fj = i - i0, j - j0
    return float(G[j0, i0] * (1 - fi) * (1 - fj) + G[j0, i0 + 1] * fi * (1 - fj) + G[j0 + 1, i0] * (1 - fi) * fj + G[j0 + 1, i0 + 1] * fi * fj)
def new_floor(x, z): return -CE['D'] if pip(x, z, CE['core']) else grid(x, z)
AP = CE['apron']
def old_floor(x, z):
    if pip(x, z, CE['core']): f = -CE['D']
    else:
        d = min(segd(x, z, CE['core'][i], CE['core'][(i + 1) % len(CE['core'])]) for i in range(len(CE['core'])))
        f = -CE['D'] * max(0, 1 - d / CE['L'])
    dx, dz = x - AP['o'][0], z - AP['o'][1]; s = dx * AP['u'][0] + dz * AP['u'][1]; t = dx * AP['n'][0] + dz * AP['n'][1]
    ds = max(AP['rect'][0] - s, 0, s - AP['rect'][1]); dt = max(AP['rect'][2] - t, 0, t - AP['rect'][3])
    u = min(1, math.hypot(ds, dt) / AP['blend']); w = 1 - (3 * u * u - 2 * u ** 3)
    return f + w * (AP['y'] - f) if w > 0 else f

# 1. warp the lane inside the mask
MASK = CE['mask']; moved = 0
def medge(x, z): return min(segd(x, z, MASK[i], MASK[(i + 1) % len(MASK)]) for i in range(len(MASK)))
for o in bpy.data.objects:
    if o.type != 'MESH': continue
    mw = o.matrix_world; mwi = mw.inverted(); me = o.data; n = 0
    for v in me.vertices:
        w = mw @ v.co; x, z = w.x, -w.y
        key = o.name.replace('pit_curryeast_', '')
        if pip(x, z, CE['core']): continue
        if not pip(x, z, MASK):
            # ground faces reaching out of the mask (into DS / EL, or <= 1 m under the lawn / behind the new walls) were at
            # grade: they follow the new floor, so no sloping slivers poke out (the r3 walls cover the planter / lawn edges)
            if key not in ('ce_asph', 'ce_brick', 'ce_gravel'): continue
            if not (pip(x, z, R3['DS']) or pip(x, z, R3['EL']) or medge(x, z) <= 1.0): continue
            d = new_floor(x, z)
            if d > -1e-4: continue
            w.z += d; v.co = mwi @ w; n += 1
            continue
        of = old_floor(x, z); d = new_floor(x, z) - of
        if abs(d) < 1e-4: continue
        if key in ('ce_conc', 'ce_steel') and w.z > -0.1 and medge(x, z) < 0.5: continue          # wall tops / rails at grade
        if key in ('ce_pal', 'glass_ce', 'ce_sign'):
            dx, dz = x - AP['o'][0], z - AP['o'][1]; s_ = dx * AP['u'][0] + dz * AP['u'][1]; t_ = dx * AP['n'][0] + dz * AP['n'][1]
            if -2.0 <= s_ <= 14.0 and t_ <= 1.0:                                                     # entrance storefront: stretch the foot only
                d *= max(0.0, min(1.0, (of + 1.0 - w.z) / 0.6))
                if abs(d) < 1e-4: continue
        w.z += d; v.co = mwi @ w; n += 1
    if n: me.update(); moved += n; print('  warped', o.name, n)
print('ce_warp_r3: warped', moved)

def obj_of(mat):
    return next(o for o in bpy.data.objects if o.type == 'MESH' and any(m and m.name == mat for m in o.data.materials))
def uvfit(mat, vertical=False):
    o = obj_of(mat); me = o.data; mw = o.matrix_world; uvl = me.uv_layers.active.data; A = []; U = []
    for p in me.polygons:
        if vertical != (abs(p.normal.z) < 0.3): continue
        for li in p.loop_indices:
            q = mw @ me.vertices[me.loops[li].vertex_index].co
            A.append([q.x, q.y, q.z, 1.0]); U.append(list(uvl[li].uv))
        if len(A) > 4000: break
    if len(A) < 4: return lambda x, z, y: (x * 0.5, z * 0.5)
    A = np.array(A); U = np.array(U)
    if not vertical:
        M, *_ = np.linalg.lstsq(A[:, [0, 1, 3]], U, rcond=None); return lambda x, z, y: tuple(np.array([x, -z, 1.0]) @ M)
    return lambda x, z, y: ((x - z) * 0.5, y * 0.5)
def add_faces(name, mat, polys, uvf):
    """polys: list of [(x, z, y), ...] world game coords; new object name"""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')
    for q in polys:
        vs = [bm.verts.new((x, -z, y)) for (x, z, y) in q]
        try: f = bm.faces.new(vs)
        except ValueError: continue
        for l in f.loops: co = l.vert.co; l[uvl].uv = uvf(co.x, -co.y, co.z)
    bm.normal_update(); bm.to_mesh(me); bm.free(); me.materials.append(bpy.data.materials[mat])
    for p in me.polygons: p.use_smooth = False
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); ob['pit'] = 1
    print('  added', name, len(me.polygons)); return ob

# 2. ramp paving DS / EL
def cls(x, z):
    i = int((x - CX0) / CC); j = int((z - CZ0) / CC)
    return int(CLS[j, i]) if 0 <= j < CLS.shape[0] and 0 <= i < CLS.shape[1] else 4
tri = {'ce_asph': [], 'ce_brick': []}
from shapely.geometry import shape
ROAD = shape(json.load(open(os.path.join(REPO, '.agent/terrain/ce/road.json')))).buffer(0)   # game ground-road footprint
def emit(mat, gg):
    if gg.is_empty: return
    for g in getattr(gg, 'geoms', [gg]):
        if g.geom_type != 'Polygon' or g.area < 1e-4: continue
        for t in constrained_delaunay_triangles(g).geoms:
            ring = list(t.exterior.coords)[:-1]
            if Polygon(ring).exterior.is_ccw: ring = ring[::-1]
            tri[mat].append([(x, z, new_floor(x, z) + 0.02) for (x, z) in ring])
for key in ('DS', 'EL'):
    P = Polygon(R3[key]).buffer(0); PR = P.intersection(ROAD); PB = P.difference(ROAD)
    x0, z0, x1, z1 = P.bounds; S = 0.5
    for i in range(int(x0 / S) - 1, int(x1 / S) + 2):
        for j in range(int(z0 / S) - 1, int(z1 / S) + 2):
            cell = box(i * S, j * S, (i + 1) * S, (j + 1) * S)
            if not cell.intersects(P): continue
            emit('ce_asph', cell.intersection(PR)); emit('ce_brick', cell.intersection(PB))
for mat, polys in tri.items():
    add_faces('pit_curryeast_r3_' + mat.split('_')[1], mat, polys, uvfit(mat))

# 3. walls + coping + rails, plinths
REG = [Polygon(R3['lobe']).buffer(0), Polygon(R3['DS']).buffer(0), Polygon(R3['EL']).buffer(0), Polygon(MASK).buffer(0)]
LOW = REG[0].union(REG[1]).union(REG[2]).union(REG[3])
wallF, capF, railF = [], [], []
def tube(a, b, r=0.025):
    (ax, az, ay), (bx, bz, by) = a, b
    d = np.array([bx - ax, bz - az, by - ay]); L = np.linalg.norm(d); d /= L
    up = np.array([0, 0, 1.0]) if abs(d[2]) < 0.9 else np.array([1.0, 0, 0])
    u = np.cross(d, up); u /= np.linalg.norm(u); v = np.cross(d, u)
    ring = lambda p: [tuple(np.array(p) + r * (math.cos(k * math.pi / 3) * u + math.sin(k * math.pi / 3) * v)) for k in range(6)]
    A = ring((ax, az, ay)); B = ring((bx, bz, by))
    return [[A[k], A[(k + 1) % 6], B[(k + 1) % 6], B[k]] for k in range(6)]
for line, kind in R3['walls']:
    for a, b in zip(line, line[1:]):
        L = math.dist(a, b); ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L; nx_, nz_ = -uz, ux
        mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        if not LOW.contains(Point(mx + nx_ * 0.4, mz + nz_ * 0.4)): nx_, nz_ = -nx_, -nz_      # n points to the low side
        n = max(1, int(L / 0.5))
        top = 0.15 if kind == 'wall' else 0.03
        for k in range(n):
            p = (a[0] + (b[0] - a[0]) * k / n + nx_ * 0.02, a[1] + (b[1] - a[1]) * k / n + nz_ * 0.02)
            q = (a[0] + (b[0] - a[0]) * (k + 1) / n + nx_ * 0.02, a[1] + (b[1] - a[1]) * (k + 1) / n + nz_ * 0.02)
            fp, fq = new_floor(p[0] + nx_ * 0.4, p[1] + nz_ * 0.4), new_floor(q[0] + nx_ * 0.4, q[1] + nz_ * 0.4)
            if min(fp, fq) > -0.03: continue
            wallF.append([(p[0], p[1], fp - 0.3), (q[0], q[1], fq - 0.3), (q[0], q[1], top), (p[0], p[1], top)])
            if kind == 'wall':
                p2 = (p[0] - nx_ * 0.3, p[1] - nz_ * 0.3); q2 = (q[0] - nx_ * 0.3, q[1] - nz_ * 0.3)
                capF.append([(p[0], p[1], top), (q[0], q[1], top), (q2[0], q2[1], top), (p2[0], p2[1], top)])
                capF.append([(p2[0], p2[1], top), (q2[0], q2[1], top), (q2[0], q2[1], -0.05), (p2[0], p2[1], -0.05)])
        if kind == 'wall':
            drop = [-new_floor(a[0] + (b[0] - a[0]) * t + nx_ * 0.4, a[1] + (b[1] - a[1]) * t + nz_ * 0.4) for t in np.linspace(0, 1, 9)]
            if max(drop) < 0.4: continue
            ra = (a[0] - nx_ * 0.15, a[1] - nz_ * 0.15); rb = (b[0] - nx_ * 0.15, b[1] - nz_ * 0.15)
            for h in (0.55, 1.05): railF += tube((ra[0], ra[1], 0.15 + h), (rb[0], rb[1], 0.15 + h))
            m = max(1, int(L / 1.8))
            for k in range(m + 1):
                pp = (ra[0] + (rb[0] - ra[0]) * k / m, ra[1] + (rb[1] - ra[1]) * k / m)
                railF += tube((pp[0], pp[1], 0.15), (pp[0], pp[1], 1.22), 0.03)
fix = lambda F: [[(x, z, y) for (x, z, y) in q] for q in F]
add_faces('pit_curryeast_r3_walls', 'ce_conc', wallF + capF, uvfit('ce_conc', True))
add_faces('pit_curryeast_r3_rails', 'ce_steel', [[(x, z, y) for (x, z, y) in q] for q in railF], lambda x, z, y: (0, 0))
# normals: walls face the low side (bmesh order may flip): recalc outward per face from the side test
for nm in ('pit_curryeast_r3_walls',):
    ob = bpy.data.objects[nm]; bm = bmesh.new(); bm.from_mesh(ob.data)
    for f in bm.faces:
        c = f.calc_center_median(); nrm = f.normal
        if abs(nrm.z) > 0.5:
            if nrm.z < 0: f.normal_flip()
            continue
        x, z = c.x, -c.y
        if not LOW.contains(Point(x + nrm.x * 0.35, z - nrm.y * 0.35)) and LOW.contains(Point(x - nrm.x * 0.35, z + nrm.y * 0.35)): f.normal_flip()
    bm.to_mesh(ob.data); bm.free(); ob.data.update()
for nm in ('pit_curryeast_r3_asph', 'pit_curryeast_r3_brick'):
    ob = bpy.data.objects[nm]
    for p in ob.data.polygons:
        if p.normal.z < 0: p.flip()
    ob.data.update()
sc['terrain_r3_ce'] = 1
bpy.ops.wm.save_mainfile()
print('saved')
