"""Headless Blender (terrain r1, owner 2026-12-24): Curry's back door = the EAST entrance on the annex east face (Robinson
side, canopy ~(163,45)). USGS 3DEP DEM: door -1.44, lane -1.5 NAVD88-3.6 -> the door is at LANE level, no stair up.
Lane A's site-curry-east had a +1.3 m podium (y 0) + 5-riser stair at the door. This script, on
assets/blender/core/site-curry-east.blend:
  - deletes the podium + stair (ce_conc) and their rails (ce_steel),
  - lowers the entrance (storefront s 0.5-12.1 frames ce_pal + glass_ce, canopy s -0.6..11.6 + 3 posts, sign) rigidly by
    H = 1.3 m (south of the door bay the storefront foot runs into the drive, which climbs out of the lane),
  - warps the ground in front of the door to the lane floor -1.3 (APRON rect in the annex frame, smoothstep 4 m blend;
    same function as site-curry-east.js apronY), and fills the old podium footprint with lane brick,
  - adds a ce_pal spandrel panel over the old storefront top (2.55 -> 3.85) so Curry's wall reads as before.
usage: blender -b assets/blender/core/site-curry-east.blend --python research/buildings/site-terrain/curry_east_door.py"""
import bpy, bmesh, sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'site-curry-east'))
import plan as CE                                    # plan.field(x, z): Lane A's lane floor

if bpy.context.scene.get('terrain_r1_door'):
    raise SystemExit('already applied')
H = 1.3
A = (160.6, 42.8); AU = (0.475517034365474, 0.8797065135761271); AN = (0.8797065135761271, -0.475517034365474)
APRON = (-1.5, 7.0, -0.5, 2.2); BLEND = 4.0           # s0, s1, t0, t1 (m) in the annex-east-face frame
def st(x, z): dx, dz = x - A[0], z - A[1]; return dx * AU[0] + dz * AU[1], dx * AN[0] + dz * AN[1]
def P(s, t): return (A[0] + AU[0] * s + AN[0] * t, A[1] + AU[1] * s + AN[1] * t)
def apron_w(s, t):
    ds = max(APRON[0] - s, 0, s - APRON[1]); dt = max(APRON[2] - t, 0, t - APRON[3])
    u = min(1.0, math.hypot(ds, dt) / BLEND); return 1 - (3 * u * u - 2 * u ** 3)

def in_box(s, t, s0, s1, t0, t1): return s0 <= s <= s1 and t0 <= t <= t1
stats = {}
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    mw = o.matrix_world; mi = mw.inverted()
    bm = bmesh.new(); bm.from_mesh(o.data)
    name = o.name
    # 1) delete podium + stair + their rails
    dele = []
    for f in bm.faces:
        c = mw @ f.calc_center_median(); s, t = st(c.x, -c.y)
        if 'ce_conc' in name and in_box(s, t, 0.9, 5.65, -0.1, 2.3): dele.append(f)
        if 'ce_steel' in name and in_box(s, t, 0.9, 5.65, 1.9, 2.3): dele.append(f)
    if dele: bmesh.ops.delete(bm, geom=dele, context='FACES')
    nd = len(dele); nl = nw = 0
    door_obj = any(k in name for k in ('ce_pal', 'glass_ce', 'ce_sign'))
    for v in bm.verts:
        p = mw @ v.co; x, z, y = p.x, -p.y, p.z; s, t = st(x, z)
        if door_obj and in_box(s, t, -1.5, 12.6, -0.6, 4.2) and y >= -0.01 and not (t < 0.15 and y < 0.1 and (s < 0.45 or s > 12.15)):
            p.z = y - H; nl += 1
        else:
            w = apron_w(s, t)
            if w <= 0: continue
            f1 = CE.field(x, z)
            dy = w * (-H - f1)
            if abs(dy) < 1e-4: continue
            p.z = y + dy; nw += 1
        v.co = mi @ p
    bm.to_mesh(o.data); bm.free(); o.data.update()
    if nd or nl or nw: stats[name] = (nd, nl, nw)
print('deleted / lowered / warped', stats)

def quad_obj(objname, matname, pts_y, uvfit=None, want=(0, 0, 1)):
    """append quads [(p0..p3 world (x,z,y))] to the object holding material matname"""
    o = next(o for o in bpy.data.objects if o.type == 'MESH' and any(m and m.name == matname for m in o.data.materials))
    mi = o.matrix_world.inverted(); bm = bmesh.new(); bm.from_mesh(o.data)
    uv = bm.loops.layers.uv.active
    midx = [i for i, m in enumerate(o.data.materials) if m and m.name == matname][0]
    for q in pts_y:
        vs = [bm.verts.new(mi @ __import__('mathutils').Vector((x, -z, y))) for (x, z, y) in q]
        f = bm.faces.new(vs); f.material_index = midx
        f.normal_update()
        n = o.matrix_world.to_3x3() @ f.normal
        if n.x * want[0] + n.y * want[1] + n.z * want[2] < 0: f.normal_flip()
        if uv is not None and uvfit:
            for l in f.loops:
                w = o.matrix_world @ l.vert.co; l[uv].uv = uvfit(w.x, -w.y, w.z)
    bm.normal_update(); bm.to_mesh(o.data); bm.free(); o.data.update()

def fit_uv(matname, s_box, vertical=False):
    """least-squares affine UV map from existing faces of matname near the door"""
    import numpy as np
    o = next(o for o in bpy.data.objects if o.type == 'MESH' and any(m and m.name == matname for m in o.data.materials))
    me = o.data; mw = o.matrix_world; uvl = me.uv_layers.active.data; rows = []; U = []
    for f in me.polygons:
        c = mw @ f.center; s, t = st(c.x, -c.y)
        if not in_box(s, t, *s_box): continue
        if vertical != (abs(f.normal.z) < 0.3): continue
        for li in f.loop_indices:
            p = mw @ me.vertices[me.loops[li].vertex_index].co; s2, t2 = st(p.x, -p.y)
            rows.append([s2, p.z if vertical else t2, 1.0]); U.append(list(uvl[li].uv))
    if len(rows) < 3: return None
    M, *_ = np.linalg.lstsq(np.array(rows), np.array(U), rcond=None)
    def f(x, z, y):
        s, t = st(x, z); a = np.array([s, y if vertical else t, 1.0]) @ M; return (float(a[0]), float(a[1]))
    return f

# 2) lane brick over the old podium + stair footprint (lane floor -1.3, +1 cm over the warped paving)
bf = fit_uv('ce_brick', (-6, 0.5, -1, 3))
Y = -H + 0.01
quad_obj('pit_curryeast_ce_brick', 'ce_brick', [[(*P(0.9, 0.02), Y), (*P(5.65, 0.02), Y), (*P(5.65, 2.3), Y), (*P(0.9, 2.3), Y)]], bf)
# 3) spandrel panel over the old storefront head (storefront now -1.3 .. 2.55): front face at t 0.1
pf = fit_uv('ce_pal', (0.5, 12.1, -0.05, 0.2), vertical=True)
y0, y1 = 3.85 - H, 3.85
quad_obj('pit_curryeast_ce_pal', 'ce_pal', [[(*P(0.5, 0.1), y0), (*P(0.5, 0.1), y1), (*P(12.1, 0.1), y1), (*P(12.1, 0.1), y0)]], pf, want=(AN[0], -AN[1], 0))
bpy.context.scene['terrain_r1_door'] = 1
bpy.ops.wm.save_mainfile()
print('saved')
