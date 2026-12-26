"""Repair r4 (owner, shot 125 / a123; court-29): replaces curry_base_r3.py. Where the ground beside Curry is the lowered
floor (G from the terrain-r3 grid .agent/terrain/sc/curry_g.npy: -1.44 along the West Addition, the SW glass corner and the
south arcade, ramping back toward the east drive), Curry's base comes down to the ground the way court-29 shows it: the
glass, round granite piers, doors and floor stand ON the walk (no granite / concrete skirt in front of them).
  * every vertex below YCUT 2.6 m moves down rigidly by G (door heights, sills, transoms, floor slabs keep their shape);
  * between YCUT and YTOP 3.75 (top of the ground-floor glass / spandrel band underside) the move fades out, so only the
    top pane of the ground-floor glass and the pier shafts grow; nothing above 3.75 m moves;
  * the canopy door group (Curry frame u 0.6-3.0, v 51.2-57.6: already lowered by canopy_pit2.py) is not touched.
Apply to the pre-r3-stretch blend (.agent/terrain/backup/r3b/curry-student-center.blend = after canopy_pit2.py).
Guard: scene['repair_r4_base'] (and refuses a blend that already has terrain_r3_base).
usage: blender -b <curry.blend> --python research/buildings/curry-student-center/curry_base_r4.py -- <curry_g.npy> <curry_g.json>"""
import bpy, bmesh, sys, json
import numpy as np
A = sys.argv[sys.argv.index('--') + 1:]
G = np.load(A[0]); M = json.load(open(A[1]))
sc = bpy.context.scene
if sc.get('repair_r4_base') or sc.get('terrain_r3_base'): raise SystemExit('curry_base_r4: base already lowered')
YCUT, YTOP = 2.6, 3.75
CO, TU, NV = (127.4, 113.5), (0.8813619, -0.47244174), (-0.47244174, -0.8813619)
def g(x, z):
    i = (x - M['x0']) / M['step']; j = (z - M['z0']) / M['step']
    if i < 0 or j < 0 or i >= G.shape[1] - 1 or j >= G.shape[0] - 1: return 0.0
    i0, j0 = int(i), int(j); fi, fj = i - i0, j - j0
    return float(G[j0, i0] * (1 - fi) * (1 - fj) + G[j0, i0 + 1] * fi * (1 - fj) + G[j0 + 1, i0] * (1 - fi) * fj + G[j0 + 1, i0 + 1] * fi * fj)
tot = 0
for o in bpy.data.objects:
    if o.type != 'MESH' or 'lamp' in o.name or 'roof' in o.name: continue
    mw = o.matrix_world; mwi = mw.inverted()
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
    def dv(w):
        if w.z >= YTOP or w.z < -0.05: return 0.0     # (below -0.05: already lowered, canopy pit / r1 east threshold)
        x, z = w.x, -w.y
        vv = (x - CO[0]) * NV[0] + (z - CO[1]) * NV[1]; uu = (x - CO[0]) * TU[0] + (z - CO[1]) * TU[1]
        if 0.6 < uu < 3.0 and 51.2 < vv < 57.6: return None   # canopy door group (canopy_pit2.py moved it already)
        d = g(x, z)
        if d > -0.02: return 0.0
        return d * ((YTOP - w.z) / (YTOP - YCUT) if w.z > YCUT else 1.0)
    # connected pieces: a flat slab (floor / sill / step, all below 0.5 m, < 0.5 m thick) moves as ONE piece (no tilted
    # floors where it runs out of the lowered ground or into the canopy-door group); everything else per vertex
    seen = set(); n = 0
    for v0 in bm.verts:
        if v0.index in seen: continue
        st = [v0]; comp = []; seen.add(v0.index)
        while st:
            a = st.pop(); comp.append(a)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b.index not in seen: seen.add(b.index); st.append(b)
        W = [mw @ v.co for v in comp]; D = [dv(w) for w in W]
        ys = [w.z for w in W]
        slab = max(ys) < 0.5 and max(ys) - min(ys) < 0.5 and min(ys) > -0.05
        if slab:
            dd = 0.0 if any(d is None for d in D) else min(D)
            D = [dd] * len(D)
        for v, w, d in zip(comp, W, D):
            if not d: continue
            w.z += d; v.co = mwi @ w; n += 1
    bm.normal_update(); bm.to_mesh(o.data); bm.free(); o.data.update()
    if n: print('curry_base_r4:', o.name, 'verts moved', n)
    tot += n
sc['repair_r4_base'] = 1
bpy.ops.wm.save_mainfile()
print('curry_base_r4: saved', tot)
