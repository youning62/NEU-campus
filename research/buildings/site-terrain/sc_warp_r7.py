"""Repair r7 (owner decision: the red box at L -1.44, the east zone on ONE long gentle incline): sc_warp_r4.py with
  * DSC = the r7 court + east-zone field (ez_field_r7.py, 1 m grid, already non-zero over the whole east zone), dilated
    3 cells (3 m) instead of 6 x 0.5 m;
  * the truck-dock ramp (court-plan.json ramp) is stretched: y' = y + DSC * clamp(1 - y / DY) (rails / posts / signs /
    vehicles on it: y of the ramp surface under them) - its top meets the lowered drive, its foot stays on the
    (unchanged) pit floor DY; vehicles on the dock floor stay;
  * the r6 plinth edge along the east drive (185.81, 91.18)-(182.12, 84.0) is gone (no step there any more);
  * guard scene['repair_r7_sc']; apply to the pre-warp blend .agent/terrain/backup/r3b/site-sculpture-court.blend.
Repair r4 (owner shot 125 / a123: slanted green-grey bands and a dark plinth under Curry's SW glass) - sc_warp.py with:
  * the DSC grid dilated (each 0 cell outside the court polygon takes the nearest court value, up to 3 m) before the
    per-vertex warp, so edge vertices / long triangles that straddle the court outline are not pulled to a bilinear
    mix of F and 0 (the slanted bands along the seam with the Snell-Curry walk and Curry's SW tip);
  * no plinths on Curry's faces (curry_base_r4.py lowers Curry's own base to the walk, court-29); Snell's plinths stay
    (Snell Library is another agent's model - its walls still stop at y 0);
  * guard scene['repair_r4_sc']; apply to the pre-warp blend .agent/terrain/backup/r3b/site-sculpture-court.blend.
Original r3 notes:
Terrain r3 (2026-12-25, owner shot 123): lower the sculpture court (assets/blender/core/site-sculpture-court.blend) onto
DSC (sc_delta.py -> src/world/b/core/_site/court-sc-delta.json): F = -1.44 at the seam with the Snell-Curry court walk
(x 112) and on the west part, a gentle ramp (p95 4.4 %) back to 0 at the east drive edges.
  - every vertex outside the dock pit moves down by DSC(x, z); trees move rigidly with their trunk;
  - the dock pit (floor DY, ramp from the drive) is not lowered: within 1.6 m of its court-side rim (pitN) the rim walls /
    strip are stretched (y' = y + DSC * clamp((y - yf) / -yf)), the ramp and floor surfaces (y = yf) stay; vehicles,
    chillers and everything else inside the pit stay;
  - concrete plinths (tint object, granite vertex colour) on the Snell and Curry faces where the court now sits below their
    wall bottoms (y 0), with a gap at Curry's south door (lowered in the Curry blend by curry_s_door.py);
  - every object gets pit=1 (glTF extras -> userData.pit: the ground stencil never cuts the court).
Guard: scene['terrain_r3_sc'].
usage: blender -b assets/blender/core/site-sculpture-court.blend --python research/buildings/site-terrain/sc_warp_r4.py"""
import bpy, bmesh, json, os, math, sys
sys.path.append('/usr/local/lib/python3.13/site-packages')
import numpy as np
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
J = lambda p: json.load(open(os.path.join(REPO, p)))
DL = J('src/world/b/core/_site/court-sc-delta.json'); P = J('src/world/b/core/_site/court-plan.json')
G = np.array(DL['d'], float).reshape(DL['nz'], DL['nx']) / 1000.0
X0, Z0, CC = DL['x0'], DL['z0'], DL['c']
# r4: dilate - 0 cells within 6 cells (3 m) of the court take the nearest non-zero value
_m = np.abs(G) > 1e-4
for _ in range(3):   # r7: 1 m cells
    Gn = G.copy(); mn = _m.copy()
    for dj, di in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        Gs = np.roll(np.roll(G, dj, 0), di, 1); ms = np.roll(np.roll(_m, dj, 0), di, 1)
        put = ~mn & ms; Gn[put] = Gs[put]; mn |= put
    G, _m = Gn, mn
sc = bpy.context.scene
if sc.get('terrain_r3_sc') or sc.get('repair_r4_sc') or sc.get('repair_r7_sc'): raise SystemExit('sc_warp_r7: already applied (needs the pre-warp blend)')
DY = P['DY']

def delta(x, z):
    i = (x - X0) / CC; j = (z - Z0) / CC
    if i < 0 or j < 0 or i >= DL['nx'] - 1 or j >= DL['nz'] - 1: return 0.0
    i0, j0 = int(i), int(j); fi, fj = i - i0, j - j0
    return float(G[j0, i0] * (1 - fi) * (1 - fj) + G[j0, i0 + 1] * fi * (1 - fj) + G[j0 + 1, i0] * (1 - fi) * fj + G[j0 + 1, i0 + 1] * fi * fj)

def pip(x, z, p):
    c = False
    for i in range(len(p)):
        ax, az = p[i]; bx, bz = p[i - 1]
        if (az > z) != (bz > z) and x < (bx - ax) * (z - az) / (bz - az) + ax: c = not c
    return c
def segd(x, z, a, b):
    ex, ez = b[0] - a[0], b[1] - a[1]; L2 = ex * ex + ez * ez or 1e-9
    t = max(0, min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / L2)); return math.hypot(x - a[0] - ex * t, z - a[1] - ez * t)
def sd(a, b, x, z, ref):
    nx, nz = -(b[1] - a[1]), b[0] - a[0]; L = math.hypot(nx, nz)
    v = ((x - a[0]) * nx + (z - a[1]) * nz) / L; r = (ref[0] - a[0]) * nx + (ref[1] - a[1]) * nz
    return v if r > 0 else -v
R = P['ramp']
def pitY(x, z):
    t0, t1 = R['top']; b0, b1 = R['bot']
    if pip(x, z, R['poly']):
        s1 = sd(t0, t1, x, z, b0); s2 = sd(b0, b1, x, z, t0)
        return DY * (0 if s1 <= 0 else 1 if s2 <= 0 else s1 / (s1 + s2))
    return DY
PIT = P['pit']; PITN = P['pitN']; CAP = P.get('cap') or PIT
def rimd(x, z): return min(segd(x, z, a, b) for a, b in zip(PITN, PITN[1:]))
def nearest_pit_y(x, z):
    best = None
    for a, b in zip(PIT, PIT[1:] + PIT[:1]):
        ex, ez = b[0] - a[0], b[1] - a[1]; L2 = ex * ex + ez * ez or 1e-9
        t = max(0, min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / L2)); px, pz = a[0] + ex * t, a[1] + ez * t
        d = math.hypot(x - px, z - pz)
        if best is None or d < best[0]: best = (d, px, pz)
    return pitY(best[1], best[2])

def warp_y(x, z, y, obj):
    """new y for a vertex of a non-tree object"""
    inpit = pip(x, z, PIT)
    d = delta(x, z)
    if abs(d) < 1e-4: return y
    if pip(x, z, R['poly']):          # r7: dock ramp stretched to the lowered drive
        # walls / paving: by their own height (a wall top at court level takes the full DSC); rails, posts, vehicles,
        # signs: by the ramp surface under them (so they stay seated on it)
        yr = pitY(x, z) if obj in ('metal', 'vc', 'lamp', 'signs') else y
        return y + d * max(0.0, min(1.0, 1.0 - yr / DY))
    near = rimd(x, z) < 1.6
    if inpit and (not near or obj in ('vc', 'lamp')): return y
    if inpit or (near and y < -0.05):
        yf = pitY(x, z) if inpit else nearest_pit_y(x, z)
        if yf > -0.05: return y + d
        w = max(0.0, min(1.0, (y - yf) / -yf))
        return y + d * w
    return y + d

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
    key = o.name.split(':')[-1]
    mw = o.matrix_world; mwi = mw.inverted()
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
    if key == 'trees':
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
            if pip(tx, tz, PIT): continue
            d = delta(tx, tz)
            if abs(d) < 1e-4: continue
            for v in comp:
                w = mw @ v.co; w.z += d; v.co = mwi @ w
            moved += len(comp)
    else:
        for v in bm.verts:
            w = mw @ v.co; ny = warp_y(w.x, -w.y, w.z, key)
            if abs(ny - w.z) < 1e-5: continue
            w.z = ny; v.co = mwi @ w; moved += 1
    bm.to_mesh(o.data); o.data.update(); bm.free()
    o['pit'] = 1
print('sc_warp_r7: moved', moved, 'vertices')

# ------------------------------------------------------------------ plinths on the building faces (court side)
# Snell NE / E faces and Curry's S face, SW corner and the west-addition return (court polygon edges along buildings)
FACES = [[(112.04, 114.28), (125.92, 140.03), (139.68, 132.46)],                       # Snell
         ]   # r4: no Curry plinths (Curry's base is lowered, curry_base_r4.py)
DOOR = json.load(open(os.path.join(REPO, '.agent/terrain/sc/curry_s_door.json'))) if os.path.exists(os.path.join(REPO, '.agent/terrain/sc/curry_s_door.json')) else None
court = P['court']
o = bpy.data.objects['site-sculpture-court:tint']
mwi = o.matrix_world.inverted()
bm = bmesh.new(); bm.from_mesh(o.data)
col = bm.loops.layers.color.active or bm.loops.layers.float_color.active
uv = bm.loops.layers.uv.active
nf = 0
for L in FACES:
    for a, b in zip(L, L[1:]):
        Ls = math.dist(a, b); n = max(1, int(Ls / 0.5)); ux, uz = (b[0] - a[0]) / Ls, (b[1] - a[1]) / Ls
        mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; nx_, nz_ = -uz, ux
        if not pip(mx + nx_ * 0.4, mz + nz_ * 0.4, court): nx_, nz_ = -nx_, -nz_
        for k in range(n):
            p = (a[0] + (b[0] - a[0]) * k / n + nx_ * 0.04, a[1] + (b[1] - a[1]) * k / n + nz_ * 0.04)
            q = (a[0] + (b[0] - a[0]) * (k + 1) / n + nx_ * 0.04, a[1] + (b[1] - a[1]) * (k + 1) / n + nz_ * 0.04)
            if DOOR and any(segd((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, D['a'], D['b']) < 0.05 for D in DOOR['gaps']): continue
            dp, dq = delta(p[0] + nx_ * 0.4, p[1] + nz_ * 0.4), delta(q[0] + nx_ * 0.4, q[1] + nz_ * 0.4)
            if min(dp, dq) > -0.02: continue
            vs = [bm.verts.new(mwi @ Vector((x, -z, y))) for (x, z, y) in [(p[0], p[1], dp - 0.3), (q[0], q[1], dq - 0.3), (q[0], q[1], 0.03), (p[0], p[1], 0.03)]]
            f = bm.faces.new(vs); f.normal_update()
            if (f.normal.x * nx_ - f.normal.y * nz_) < 0: f.normal_flip()
            for l in f.loops:
                if col is not None: l[col] = (0.50, 0.50, 0.48, 1.0)
                if uv is not None: w = o.matrix_world @ l.vert.co; l[uv].uv = ((w.x * ux - w.y * -uz) * 0.5 if False else (w.x + w.y) * 0.5, w.z * 0.5)
            nf += 1
bm.normal_update(); bm.to_mesh(o.data); bm.free(); o.data.update()
print('sc_warp_r7: plinth faces', nf, 'colour layer', col is not None)
sc['repair_r7_sc'] = 1
bpy.ops.wm.save_mainfile()
print('saved')
