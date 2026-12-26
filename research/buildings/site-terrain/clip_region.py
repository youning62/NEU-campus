"""Terrain r1: delete a blend's geometry inside a region (faces crossing the edge are clipped to their outside part; tree
parts go with their nearest trunk). Generalised from the 2026-12-24 reconcile_courts.py (same algorithm).
Used to take Lane A's rear quad (curryrear r2) out of site-curry-east where the owner-approved sculpture court is the
ground, and to clip site-hurtig-robinson / site-st-botolph-way where Lane A's restored curry-east lane wins (owner 2026-12-24).
usage: blender -b <in.blend> --python research/buildings/site-terrain/clip_region.py -- <regions.json: [[[x,z],...],...]>
Game coords (x east, z south) = Blender (x, -y)."""
import bpy, bmesh, json, os, math, sys
sys.path.append('/usr/local/lib/python3.13/site-packages')
import numpy as np
from mathutils import Vector
from shapely.geometry import Polygon
from shapely.ops import unary_union
from shapely import constrained_delaunay_triangles
REG = json.load(open(sys.argv[sys.argv.index('--') + 1]))
MODE = os.path.basename(sys.argv[sys.argv.index('--') + 1])
RING = unary_union([Polygon(r).buffer(0) for r in REG])
BB = [(min(p[0] for p in r), min(p[1] for p in r), max(p[0] for p in r), max(p[1] for p in r)) for r in REG]

def pip(x, z, p):
    c = False; n = len(p)
    for i in range(n):
        ax, az = p[i]; bx, bz = p[i - 1]
        if (az > z) != (bz > z) and x < (bx - ax) * (z - az) / (bz - az) + ax: c = not c
    return c


def in_ring(x, z):
    for r, b in zip(REG, BB):
        if b[0] <= x <= b[2] and b[1] <= z <= b[3] and pip(x, z, r): return True
    return False


def parts(bm):
    seen = set(); out = []
    for f in bm.faces:
        if f.index in seen: continue
        stack = [f]; comp = []; seen.add(f.index)
        while stack:
            a = stack.pop(); comp.append(a)
            for e in a.edges:
                for g in e.link_faces:
                    if g.index not in seen: seen.add(g.index); stack.append(g)
        out.append(comp)
    return out


total = 0
for o in list(bpy.data.objects):
    if o.type != 'MESH': continue
    mw = o.matrix_world
    bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
    W = lambda v: mw @ v.co
    mwi = mw.inverted()
    dead = []; clip = []
    if 'tree' in o.name.lower():
        P = parts(bm)
        info = []
        for comp in P:
            vs = {v for f in comp for v in f.verts}
            ws = [W(v) for v in vs]
            ys = [w.z for w in ws]
            low = min(ys)
            cx = sum(w.x for w in ws) / len(ws); cz = -sum(w.y for w in ws) / len(ws)
            # trunk base = lowest vertices of a part that reaches the ground
            base = [w for w in ws if w.z < low + 0.3]
            bx = sum(w.x for w in base) / len(base); bz = -sum(w.y for w in base) / len(base)
            info.append((comp, low, max(ys) - low, cx, cz, bx, bz))
        trunks = [(i[5], i[6]) for i in info if i[1] < 0.6 and i[2] > 1.2]
        for (comp, low, h, cx, cz, bx, bz) in info:
            if low < 0.6 and h > 1.2: tx, tz = bx, bz                        # a trunk itself
            elif trunks:
                tx, tz = min(trunks, key=lambda t: (t[0] - cx) ** 2 + (t[1] - cz) ** 2)
                if math.hypot(tx - cx, tz - cz) > 9.0: tx, tz = cx, cz        # shrub / ground cover: its own position
            else: tx, tz = cx, cz
            if in_ring(tx, tz): dead += comp
    else:
        for f in bm.faces:
            c = mw @ f.calc_center_median()
            ws = [mw @ v.co for v in f.verts]
            ins = [in_ring(w.x, -w.y) for w in ws]
            nz = (mw.to_3x3() @ f.normal).normalized().z
            if all(ins) and in_ring(c.x, -c.y): dead.append(f); continue
            if abs(nz) > 0.7 and len(ws) >= 3:
                fp = Polygon([(w.x, -w.y) for w in ws]).buffer(0)
                if fp.is_empty or not fp.intersects(RING): continue
                if fp.within(RING): dead.append(f); continue
                clip.append((f, fp.difference(RING)))
            elif in_ring(c.x, -c.y): dead.append(f)
    # faces crossing the region edge: replace by their part outside it (plane, UVs and colours fitted to the face)
    nclip = 0
    for (f, rest) in clip:
        ws = [mw @ v.co for v in f.verts]
        A = np.array([[w.x, -w.y, 1.0] for w in ws])
        cy = np.linalg.lstsq(A, np.array([w.z for w in ws]), rcond=None)[0]
        uvfits = []
        for L in bm.loops.layers.uv.values():
            U = np.array([[lp[L].uv.x, lp[L].uv.y] for lp in f.loops])
            uvfits.append((L, np.linalg.lstsq(A, U, rcond=None)[0]))
        cols = [(L, [sum(lp[L][i] for lp in f.loops) / len(f.loops) for i in range(4)]) for L in bm.loops.layers.color.values()]
        cols += [(L, [sum(lp[L][i] for lp in f.loops) / len(f.loops) for i in range(4)]) for L in bm.loops.layers.float_color.values()]
        geoms = [] if rest.is_empty else (list(rest.geoms) if hasattr(rest, 'geoms') else [rest])
        for g in geoms:
            if g.geom_type != 'Polygon' or g.area < 1e-4: continue
            for t in constrained_delaunay_triangles(g).geoms:
                pts = list(t.exterior.coords)[:3]
                vs = [bm.verts.new(mwi @ Vector((x, -z, cy[0] * x + cy[1] * z + cy[2]))) for (x, z) in pts]
                try: nf = bm.faces.new(vs)
                except ValueError: continue
                nf.material_index = f.material_index; nf.smooth = f.smooth
                nf.normal_update()
                if (nf.normal.dot(f.normal)) < 0: nf.normal_flip()
                for lp in nf.loops:
                    w = mw @ lp.vert.co; x, z = w.x, -w.y
                    for (L, M) in uvfits: lp[L].uv = (M[0][0] * x + M[1][0] * z + M[2][0], M[0][1] * x + M[1][1] * z + M[2][1])
                    for (L, c) in cols: lp[L] = c
                nclip += 1
        dead.append(f)
    if clip: print('  %-50s clipped %d faces at the region edge -> %d triangles' % (o.name, len(clip), nclip))
    if dead:
        bmesh.ops.delete(bm, geom=list(set(dead)), context='FACES')
        bm.to_mesh(o.data); o.data.update()
        print('  %-50s deleted %6d faces, kept %6d' % (o.name, len(set(dead)), len(o.data.polygons)))
        total += len(set(dead))
    bm.free()
# drop meshes left empty
for o in list(bpy.data.objects):
    if o.type == 'MESH' and len(o.data.polygons) == 0:
        print('  removing empty', o.name); bpy.data.objects.remove(o, do_unlink=True)
print('clip_region (%s): deleted' % MODE, total, 'faces inside the region')
bpy.ops.wm.save_mainfile()
