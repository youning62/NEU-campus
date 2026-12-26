"""Repair r4 (2026-12-25): court_warp3.py for the r4 court (gen_geom.py r4 + court_delta3.py): the court south of z 72 is
built at its final heights (DELTA 0), so the face plinths / entrance floor / entrance flight use the basin floor F directly;
no plinths on Curry's West Addition / SW tip (Curry's own base is lowered, curry_base_r4.py) nor on Snell's north face
(gen_geom.py r4 draws a base course along the Snell-walk ramp), and none across the canopy doors (a122: white plane).
Terrain r3 (2026-12-25): same as court_warp.py (r1) but run on a FRESH court blend built from the r3 gen_geom.py output,
with court_delta2.py's field; plinths also on Curry's SW tip and on Snell's north face (court geometry only).
Terrain r1: lower the owner-approved Snell-Curry court (r12) onto the terrain instead of clipping it.
Moves every vertex of assets/blender/core/site-snell-curry-court.blend down by DELTA(x,z) (court_delta.py ->
src/world/b/core/_site/court-delta.json; 0 on the plaza, -1.44 = the restored ring floor at the canopy landing and the
corridor tip). Tree parts move rigidly with their nearest trunk (no sheared crowns). Adds what the lowering needs and
nothing else: concrete plinths on the building faces where the court now sits below their wall bottoms (y 0), the floor
of the Curry court-entrance pocket under the cantilever (v1 ring sliver, now lowered with the court), the fill block
under Curry's entrance-box landing and a flight from its last step (0.15) down to that floor, with pipe rails.
Marks every object pit=1 (glTF extras -> userData.pit: the engine's ground stencil never cuts the court).
Idempotent guard: refuses to run twice (custom property terrain_r1 on the scene).
usage: blender -b assets/blender/core/site-snell-curry-court.blend --python research/buildings/site-terrain/court_warp.py
Game (x, y up, z south) = Blender (x, -y, z)."""
import bpy, bmesh, json, os, math, sys
sys.path.append('/usr/local/lib/python3.13/site-packages')
import numpy as np
from mathutils import Vector
from shapely.geometry import Polygon
from shapely import constrained_delaunay_triangles

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
J = lambda p: json.load(open(os.path.join(REPO, p)))
DL = J('src/world/b/core/_site/court-delta.json'); C = J('src/world/b/core/_site/snell-curry-court-plan.json')
G = np.array(DL['d'], float).reshape(DL['nz'], DL['nx']) / 1000.0
X0, Z0, CC = DL['x0'], DL['z0'], DL['c']
sc = bpy.context.scene
if sc.get('terrain_r1') or sc.get('terrain_r3'): raise SystemExit('court_warp3: already applied')

def delta(x, z):
    i = (x - X0) / CC; j = (z - Z0) / CC
    if i < 0 or j < 0 or i >= DL['nx'] - 1 or j >= DL['nz'] - 1: return 0.0
    i0, j0 = int(i), int(j); fi, fj = i - i0, j - j0
    return float(G[j0, i0] * (1 - fi) * (1 - fj) + G[j0, i0 + 1] * fi * (1 - fj) + G[j0 + 1, i0] * (1 - fi) * fj + G[j0 + 1, i0 + 1] * fi * fj)

def parts(bm):
    seen = set(); out = []
    for v in bm.verts:
        if v.index in seen: continue
        stack = [v]; comp = []; seen.add(v.index)
        while stack:
            a = stack.pop(); comp.append(a)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b.index not in seen: seen.add(b.index); stack.append(b)
        out.append(comp)
    return out

moved = 0
for o in list(bpy.data.objects):
    if o.type != 'MESH': continue
    mw = o.matrix_world; mwi = mw.inverted()
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
    if 'tree' in o.name.lower():
        info = []
        for comp in parts(bm):
            ws = [mw @ v.co for v in comp]; low = min(w.z for w in ws); hi = max(w.z for w in ws)
            base = [w for w in ws if w.z < low + 0.3]
            info.append((comp, low, hi - low, sum(w.x for w in ws) / len(ws), -sum(w.y for w in ws) / len(ws),
                         sum(w.x for w in base) / len(base), -sum(w.y for w in base) / len(base)))
        trunks = [(i[5], i[6]) for i in info if i[1] < 0.6 and i[2] > 1.2]
        for (comp, low, h, cx, cz, bx, bz) in info:
            if low < 0.6 and h > 1.2: tx, tz = bx, bz
            elif trunks:
                tx, tz = min(trunks, key=lambda t: (t[0] - cx) ** 2 + (t[1] - cz) ** 2)
                if math.hypot(tx - cx, tz - cz) > 9.0: tx, tz = cx, cz
            else: tx, tz = cx, cz
            d = delta(tx, tz)
            if abs(d) < 1e-4: continue
            for v in comp:
                w = mw @ v.co; w.z += d; v.co = mwi @ w
            moved += len(comp)
    else:
        for v in bm.verts:
            w = mw @ v.co; d = delta(w.x, -w.y)
            if abs(d) < 1e-4: continue
            w.z += d; v.co = mwi @ w; moved += 1
    bm.to_mesh(o.data); o.data.update(); bm.free()
    o['pit'] = 1
print('court_warp4: moved', moved, 'vertices')

# ------------------------------------------------------------------ additions
MATS = {m.name: m for m in bpy.data.materials}
col = bpy.data.objects['court_paving_brick'].users_collection[0]
def mk(name, mat, V, F, UV=None):
    me = bpy.data.meshes.new(name); me.from_pydata([(x, -z, y) for (x, y, z) in V], [], F)
    if UV:
        uvl = me.uv_layers.new(name='UVMap')
        for poly in me.polygons:
            for li in poly.loop_indices: uvl.data[li].uv = UV[me.loops[li].vertex_index]
    me.validate(); me.update(); me.materials.append(MATS[mat])
    ob = bpy.data.objects.new(name, me); col.objects.link(ob); ob['pit'] = 1
    print('  added', name, len(me.polygons)); return ob

CO, CTU, CNV = (127.4, 113.5), (0.8813619, -0.47244174), (-0.47244174, -0.8813619)
CW = lambda u, v: (CO[0] + CTU[0] * u + CNV[0] * v, CO[1] + CTU[1] * u + CNV[1] * v)
# 1. plinths on building faces (court side) wherever the court is lowered: from 0.95 below the lowered grade to 0.02
F_ = json.load(open(os.path.join(REPO, 'src/world/b/core/_site/snell-curry-court-plan.json')))['pocket']['yc']   # r5: Curry walk ring -0.53
FL0, FLT = (102.3, 61.8), (0.4712, 0.8820)
DOOR = (3.55, 7.35)                                   # canopy doors along the facade line (s): no plinth in front of them
# repair r4 (owner shot 122: "white wall" in front of Blackman / Curry along the ramp): the facade-line faces (Blackman W,
# Curry canopy side) and Hayden's E face are no longer skirted - the buildings' own walls are extended down to -2.46
# (wall_extend_r4.py); plinths stay only on Blackman's short S return and Curry's entrance box
FACES = [[(86.0, 48.0), (94.8, 48.0)],                                                  # Blackman S return (court tip)
         [CW(2.3, 49), CW(2.3, 46), CW(7, 46), CW(7, 41), CW(0, 41)]]                   # Curry entrance box
dom = Polygon(DL['domain']).buffer(0.6)
V, F = [], []
for L in FACES:
    for a, b in zip(L, L[1:]):
        n = max(1, int(math.dist(a, b) / 0.5)); ux, uz = (b[0] - a[0]) / math.dist(a, b), (b[1] - a[1]) / math.dist(a, b)
        # outward from the building = side where the domain is
        mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; nx_, nz_ = -uz, ux
        from shapely.geometry import Point
        if not dom.contains(Point(mx + nx_ * 0.4, mz + nz_ * 0.4)): nx_, nz_ = -nx_, -nz_
        for k in range(n):
            p = (a[0] + (b[0] - a[0]) * k / n + nx_ * 0.03, a[1] + (b[1] - a[1]) * k / n + nz_ * 0.03)
            q = (a[0] + (b[0] - a[0]) * (k + 1) / n + nx_ * 0.03, a[1] + (b[1] - a[1]) * (k + 1) / n + nz_ * 0.03)
            sm = ((p[0] + q[0]) / 2 - FL0[0]) * FLT[0] + ((p[1] + q[1]) / 2 - FL0[1]) * FLT[1]
            on_fl = abs(((p[0] + q[0]) / 2 - FL0[0]) * -FLT[1] + ((p[1] + q[1]) / 2 - FL0[1]) * FLT[0]) < 0.3
            if on_fl and DOOR[0] < sm < DOOR[1]: continue
            dp = dq = F_ - 0.07
            i = len(V); V += [(p[0], dp - 0.95, p[1]), (q[0], dq - 0.95, q[1]), (q[0], 0.02, q[1]), (p[0], 0.02, p[1])]
            F.append((i, i + 1, i + 2, i + 3) if True else ())
mk('court_terrain_plinths', 'scc-granite', V, F)
# 2. Curry court-entrance pocket floor (brick) at delta + 0.07
FORE = J('src/world/b/core/_site/curry-forecourt.json')['pits'][0]['mask']
SLIVER = [[108.03, 77.36], [114.2, 74.06], [111.84, 69.65], [107.69, 71.87], [108.36, 73.11], [106.42, 74.14], [106.98, 75.2],
          [105.22, 76.15], [104.66, 75.09], [102.88, 74.48], [100.6, 75.7], [97.9, 82.79]]
area = Polygon(C['area']).buffer(0)
fl = Polygon(SLIVER).buffer(0).union(Polygon(FORE).buffer(0)).difference(area).buffer(0)
V, F, UV = [], [], {}
def subdiv(t, maxe=1.0):
    out, st = [], [t]
    while st:
        a, b, c = st.pop(); e = [(math.dist(a, b), 0), (math.dist(b, c), 1), (math.dist(c, a), 2)]; L_, k = max(e)
        if L_ <= maxe: out.append((a, b, c)); continue
        if k == 0: m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); st += [(a, m, c), (m, b, c)]
        elif k == 1: m = ((b[0] + c[0]) / 2, (b[1] + c[1]) / 2); st += [(a, b, m), (a, m, c)]
        else: m = ((c[0] + a[0]) / 2, (c[1] + a[1]) / 2); st += [(a, b, m), (m, b, c)]
    return out
for g in getattr(fl, 'geoms', [fl]):
    if g.area < 0.05: continue
    for t in constrained_delaunay_triangles(g).geoms:
        for tri in subdiv(tuple(t.exterior.coords)[:3]):
            i = len(V)
            for (x, z) in tri: V.append((x, F_, z)); UV[len(V) - 1] = (x / 2.4, -z / 2.4)
            # upward normal: game (x,z) counter-clockwise seen from +y means clockwise in x-z with z south
            a, b, c = tri; cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
            F.append((i, i + 1, i + 2) if cr < 0 else (i, i + 2, i + 1))
mk('court_terrain_entrance_floor', 'scc-brick-pave', V, F, UV)
# 3. Curry entrance-box landing: fill block under it + flight 0.15 -> pocket floor (u decreasing), pipe rails
B0, B1 = 40.95, 44.9                                 # entrance box v span (curry-student-center.js: landing b0-0.4..b1+0.4)
fy = F_
nr = max(1, round((0.15 - fy) / 0.165)); rise = (0.15 - fy) / nr; run = 0.30
def box(V, F, quad, y0, y1):
    i = len(V)
    for (x, z) in quad: V.append((x, y0, z))
    for (x, z) in quad: V.append((x, y1, z))
    F += [(i + 4, i + 5, i + 6, i + 7)[::-1], (i, i + 1, i + 5, i + 4), (i + 1, i + 2, i + 6, i + 5), (i + 2, i + 3, i + 7, i + 6), (i + 3, i, i + 4, i + 7)]
V, F = [], []
box(V, F, [CW(4.6, B0 - 0.4), CW(7.0, B0 - 0.4), CW(7.0, B1 + 0.4), CW(4.6, B1 + 0.4)], fy - 0.05, 0.15)
for k in range(1, nr):
    u1, u0 = 4.6 - (k - 1) * run, 4.6 - k * run
    box(V, F, [CW(u0, B0 - 0.4), CW(u1, B0 - 0.4), CW(u1, B1 + 0.4), CW(u0, B1 + 0.4)], fy - 0.05, 0.15 - k * rise)
mk('court_terrain_entrance_flight', 'scc-granite', V, F)
V, F = [], []
def beam(a, b, r=0.025):
    ax, ay, az = a; bx, by, bz = b; d = Vector((bx - ax, by - ay, bz - az)); L = d.length
    if L < 1e-6: return
    d.normalize(); up = Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((1, 0, 0)); s = d.cross(up).normalized() * r; t = d.cross(s).normalized() * r
    i = len(V)
    for (p) in (a, b):
        for (ss, tt) in ((1, 1), (-1, 1), (-1, -1), (1, -1)): V.append((p[0] + s.x * ss + t.x * tt, p[1] + s.y * ss + t.y * tt, p[2] + s.z * ss + t.z * tt))
    for k in range(4): F.append((i + k, i + (k + 1) % 4, i + 4 + (k + 1) % 4, i + 4 + k))
uE = 4.6 - (nr - 1) * run
for vv in (B0 - 0.2, B1 + 0.2):
    a, b = CW(4.6, vv), CW(uE - 0.3, vv)
    beam((a[0], 0.15 + 0.9, a[1]), (b[0], fy + 0.9, b[1]), 0.022)
    for (p, y) in ((a, 0.15), (b, fy), (CW((4.6 + uE) / 2, vv), (0.15 + fy) / 2)): beam((p[0], y, p[1]), (p[0], y + 0.92, p[1]), 0.025)
mk('court_terrain_entrance_rails', 'scc-metal', V, F)
sc['terrain_r1'] = 1; sc['terrain_r3'] = 1
json.dump({'entrance': {'fy': round(fy, 3), 'nr': nr, 'rise': round(rise, 4), 'run': run, 'b0': B0, 'b1': B1}},
          open(os.path.join(REPO, 'src/world/b/core/_site/court-terrain-extra.json'), 'w'))
bpy.ops.wm.save_mainfile()
print('court_warp4: saved; entrance flight', nr, 'risers to', round(fy, 2))
