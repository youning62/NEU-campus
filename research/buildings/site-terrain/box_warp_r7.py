"""Repair r7: box_warp_r6.py + cfg drop_zones (pieces at grade whose centre lies in a zone move rigidly by NEW - OLD at
that centre: the koi-garden chairs / pond / planting coming down to L) + move_zones ({objects, poly}: pieces move per vertex by DELTA, no top kept: a ramp floor that becomes level) + delete_zones ({"objects": regex, "poly": [...]}:
pieces of those objects whose centre lies in poly are deleted: retaining walls / coping / rails a level floor no longer needs)
+ shift_zones ([{"poly": [...], "dy": m}]: pieces whose centre lies in poly move rigidly by dy - props outside the plan grids).
Guard: scene['repair_r7_box_<tag>'].
--- r6 doc ---
Repair r6 (owner, v5 aerial: "everything in the red box round Curry is ONE height, lower than its surroundings"): generic
vertical warp of a site blend from an OLD floor field to a NEW floor field (field module
fields_*_r6.py: exact plan height functions old(x, z) / new(x, z), region(x, z)). Pieces = edge-connected vertex islands per mesh object (objects are merged per material).
  * a piece with no vertex inside the region is not touched;
  * pieces wholly sunken (top < -0.1: floors, treads, planters, bollards) and pieces of translate_objects (rails) move per
    vertex by DELTA(x, z); pieces reaching grade but not above 0.5 (retaining walls, ramps, curbs, stairs) are warped (below);
  * props standing in the low floor (top > 0.5, extent < rigid_max) and every piece whose centre lies in a rigid
    zone, move RIGIDLY by DELTA = NEW - OLD at their lowest vertex (bollards, lamps, benches, trunks, door frames, the
    entrance canopy group); pieces sitting above them (crowns, lanterns, awnings: xz bbox holds the rigid piece's centre,
    +0.3 m) take the same move;
  * every other piece below grade is warped per vertex with its own top T (stairs / walls keep their top, the bottom
    follows the floor):  y < OLD -> y + DELTA;  OLD <= y <= T -> NEW + (y - OLD) (T - NEW) / (T - OLD);  y > T unchanged;
    pieces wholly below grade (floors, treads, planters, ramps) and vertices where T is not above both floors simply move
    by DELTA(x, z) (the fields hold the stair / ramp / dock heights, so treads and ramps land on their new heights);
  * pieces of the cfg's translate_objects (rails, fences) below grade simply follow the floor (y + DELTA per vertex);
  * pieces entirely at / above grade (min y >= -0.05) are not touched.
Guard: scene['repair_r6_box_<tag>'].
usage: blender -b <site.blend> --python research/buildings/site-terrain/box_warp_r6.py -- <fields.py> <cfg.json>
cfg: {"tag": str, "objects": regex, "translate_objects": regex, "rigid_max": 4.0, "rigid_zones": [[[x,z]...]...], "tmax": 2.6, "skip_zones": [...]}"""
import bpy, bmesh, json, re, sys, math
import numpy as np
A = sys.argv[sys.argv.index('--') + 1:]
CFG = json.load(open(A[1])); FM = {}
exec(open(A[0]).read(), FM)          # field module: old(x, z), new(x, z), region(x, z) (exact plan functions)
sc = bpy.context.scene; G = 'repair_r7_box_' + CFG['tag']
if sc.get(G): raise SystemExit('box_warp_r6: already applied ' + G)
RX = re.compile(CFG.get('objects', '.*')); TRX = re.compile(CFG.get('translate_objects', '^$')); RMAX = CFG.get('rigid_max', 4.0); TMAX = CFG.get('tmax', 2.6)
def pip(x, z, p):
    c = False
    for i in range(len(p)):
        ax, az = p[i]; bx, bz = p[i - 1]
        if (az > z) != (bz > z) and x < (bx - ax) * (z - az) / (bz - az) + ax: c = not c
    return c
HZ = CFG.get('shift_zones', []); RZ = CFG.get('rigid_zones', []); SZ = CFG.get('skip_zones', []); DZ = CFG.get('drop_zones', []); XZ = CFG.get('delete_zones', []); MZ = CFG.get('move_zones', [])
OLD, NEW = 'old', 'new'
def samp(G_, x, z): return FM[G_](x, z)
_NB = [(0, 0), (0.3, 0), (-0.3, 0), (0, 0.3), (0, -0.3)]
def support(x, z, y):
    """(old, new) of the floor this vertex belongs to: of the floors within 0.3 m, the highest one not above y + 0.05
    (else the lowest) - walls / curbs between two levels follow the right side"""
    S = [(FM['old'](x + dx, z + dz), FM['new'](x + dx, z + dz)) for dx, dz in _NB]
    below = [q for q in S if q[0] <= y + 0.05]
    return max(below) if below else min(S)
def inreg(x, z): return FM['region'](x, z)
def warp(x, z, y, T):
    o, n = support(x, z, y); d = n - o
    if abs(d) < 1e-4: return y
    if T is not None and y >= T - 1e-3: return y           # the piece's top (coping at grade, stair top) stays
    if y >= o and T is not None and T > max(o, n) + 0.05: return n + (y - o) * (T - n) / (T - o)
    return min(y + d, T) if T is not None else y + d
stats = dict(rigid=0, follow=0, warped=0, moved=0, objs=0, dropped=0, deleted=0)
OBJS = []; moved = []
for ob in [o for o in bpy.data.objects if o.type == 'MESH' and RX.search(o.name)]:
    mw = ob.matrix_world
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table()
    W = [mw @ v.co for v in bm.verts]
    par = list(range(len(bm.verts)))
    def fd(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for e in bm.edges: par[fd(e.verts[0].index)] = fd(e.verts[1].index)
    key = {}
    for v in bm.verts:              # coincident vertices (split normals / UV seams) join too
        k = (round(W[v.index].x, 3), round(W[v.index].y, 3), round(W[v.index].z, 3))
        if k in key: par[fd(v.index)] = fd(key[k])
        else: key[k] = v.index
    comps = {}
    for v in bm.verts: comps.setdefault(fd(v.index), []).append(v.index)
    info = []
    for k, ids in comps.items():
        xs = [W[i].x for i in ids]; zs = [-W[i].y for i in ids]; ys = [W[i].z for i in ids]
        cx, cz = (min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2
        info.append(dict(ids=ids, bb=(min(xs), max(xs), min(zs), max(zs)), c=(cx, cz), y0=min(ys), y1=max(ys),
                         ext=max(max(xs) - min(xs), max(zs) - min(zs)),
                         inr=any(inreg(W[i].x, -W[i].y) for i in ids[::max(1, len(ids) // 200)]) or inreg(cx, cz)))
    for p in info:
        if any(re.search(z['objects'], ob.name) and pip(*p['c'], z['poly']) for z in XZ):
            p['mode'] = 'delete'; stats['deleted'] += 1; continue
        if any(re.search(z['objects'], ob.name) and pip(*p['c'], z['poly']) for z in MZ):
            p['mode'] = 'move'; stats['moved'] += 1; continue
        hz = [z for z in HZ if pip(*p['c'], z['poly'])]
        if hz:                                                   # r7b: fixed rigid shift (props outside the plan fields)
            p['mode'] = 'rigid'; p['d'] = hz[0]['dy']; moved.append(p); stats['dropped'] += 1; continue
        if any(pip(*p['c'], q) for q in DZ):
            p['mode'] = 'rigid'; p['d'] = FM['new'](*p['c']) - FM['old'](*p['c']); moved.append(p); stats['dropped'] += 1; continue
        if not p['inr'] or any(pip(*p['c'], q) for q in SZ): p['mode'] = None; continue
        rz = any(pip(*p['c'], q) for q in RZ)
        lo = min(p['ids'], key=lambda i: W[i].z)
        def rigid():
            o_, n_ = support(W[lo].x, -W[lo].y, W[lo].z); d = n_ - o_
            p['mode'] = 'rigid'; p['d'] = d; moved.append(p); stats['rigid'] += 1
        if rz and p['y1'] > 0.5: rigid()
        elif p['y0'] >= -0.05: p['mode'] = None                                   # at / above grade (maybe 'follow' below)
        elif p['y1'] > 0.5 and p['ext'] < RMAX: rigid()                          # props standing in the low floor (posts, lamps, frames)
        elif TRX.search(ob.name) or p['y1'] < -0.1: p['mode'] = 'move'; stats['moved'] += 1   # sunken: floors, treads, planters, rails
        else: p['mode'] = 'warp'; stats['warped'] += 1                            # floor-to-grade walls, ramps, curbs, stairs
    OBJS.append((ob, bm, W, info))
for ob, bm, W, info in OBJS:          # pieces above a rigid prop (crowns, lanterns, awnings; any object) take its move
    for p in info:
        if p['mode'] is not None or not p['inr'] or (TRX.search(ob.name) and p['ext'] > 2.5): continue
        x0, x1, z0, z1 = p['bb']
        for r in moved:
            if x0 - 0.3 <= r['c'][0] <= x1 + 0.3 and z0 - 0.3 <= r['c'][1] <= z1 + 0.3 and r['y1'] >= p['y0'] - 0.3 and p['ext'] < 9:
                p['mode'] = 'rigid'; p['d'] = r['d']; stats['follow'] += 1; break
for ob, bm, W, info in OBJS:
    mwi = ob.matrix_world.inverted()
    for p in info:
        if p['mode'] == 'rigid':
            for i in p['ids']: W[i].z += p['d']
        elif p['mode'] == 'move':
            for i in p['ids']:
                o_, n_ = support(W[i].x, -W[i].y, W[i].z); W[i].z += n_ - o_
        elif p['mode'] == 'warp':
            T = min(TMAX, p['y1'])
            for i in p['ids']: W[i].z = warp(W[i].x, -W[i].y, W[i].z, T)
    for v in bm.verts: v.co = mwi @ W[v.index]
    dv = [bm.verts[i] for p in info if p['mode'] == 'delete' for i in p['ids']]
    if dv: bmesh.ops.delete(bm, geom=dv, context='VERTS')
    bm.normal_update(); bm.to_mesh(ob.data); bm.free(); ob.data.update(); stats['objs'] += 1
sc[G] = 1
bpy.ops.wm.save_mainfile()
print('box_warp_r7', CFG['tag'], stats)
