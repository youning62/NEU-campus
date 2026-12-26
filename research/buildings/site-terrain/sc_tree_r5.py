"""Repair r5 round 4 (court-13): the photo is taken from the path at (135.4, 109.9) with open views; the game had a spruce
standing on the camera. Moves every tree part (trunk + crown, grouped as in sc_warp.py) whose trunk is within 2.0 m of the
listed points 2.0 m further away from them, horizontally. usage: blender -b <site-sculpture-court.blend> --python sc_tree_r5.py"""
import bpy, bmesh, math
PTS = [(135.44, 109.93)]
R, SHIFT = 2.0, 2.0
sc = bpy.context.scene
if sc.get('repair_r5_tree'): raise SystemExit('sc_tree_r5: already applied')
o = bpy.data.objects['site-sculpture-court:trees']; mw = o.matrix_world; mwi = mw.inverted()
bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
seen = set(); parts = []
for v in bm.verts:
    if v.index in seen: continue
    st = [v]; c = []; seen.add(v.index)
    while st:
        a = st.pop(); c.append(a)
        for e in a.link_edges:
            b = e.other_vert(a)
            if b.index not in seen: seen.add(b.index); st.append(b)
    parts.append(c)
info = []
for c in parts:
    ws = [mw @ v.co for v in c]; low = min(w.z for w in ws); base = [w for w in ws if w.z < low + 0.3]
    info.append((c, low, max(w.z for w in ws) - low, sum(w.x for w in base) / len(base), -sum(w.y for w in base) / len(base), sum(w.x for w in ws) / len(ws), -sum(w.y for w in ws) / len(ws)))
trunks = [(i[3], i[4]) for i in info if i[2] > 1.2 and i[1] < 0.6]
moved = 0
for (c, low, h, bx, bz, cx, cz) in info:
    t = (bx, bz) if h > 1.2 and low < 0.6 else min(trunks, key=lambda q: (q[0] - cx) ** 2 + (q[1] - cz) ** 2)
    for px, pz in PTS:
        d = math.hypot(t[0] - px, t[1] - pz)
        if d < R:
            ux, uz = ((t[0] - px) / d, (t[1] - pz) / d) if d > 1e-3 else (1.0, 0.0)
            for v in c:
                w = mw @ v.co; w.x += ux * SHIFT; w.y -= uz * SHIFT; v.co = mwi @ w
            moved += 1
            break
bm.to_mesh(o.data); o.data.update(); bm.free()
sc['repair_r5_tree'] = 1
print('sc_tree_r5: moved parts', moved)
bpy.ops.wm.save_mainfile()
