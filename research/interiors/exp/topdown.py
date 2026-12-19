"""Top-down section render of the EXP interior with the plan.json outlines overlaid (lead's review tool; specialists may use it).
python3 -I research/interiors/exp/topdown.py <out.png> [cut_y=3.0] [--blend=path] [--floor=y]
Opens the exported .blend, keeps up-facing faces below cut_y (faces cut by the section plane are drawn black), paints them
in plan orientation (u right, v up), 16 px per metre, then overlays: exterior F (black), interior inner face Gi (grey),
ground rooms (blue) / F2 rooms (magenta), voids (orange), stairs (red), doors (red circles = glass, x = in-point).
--floor=y hides faces lower than y-0.3 (e.g. --floor=5 --cut=8 for the F2 plan)."""
import math, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path[:0] = [str(ROOT / 'assets/blender/interiors/exp')]
import georef as G

out = sys.argv[1]
cut = float(next((a for a in sys.argv[2:] if not a.startswith('--')), 3.0))
blend = next((a.split('=', 1)[1] for a in sys.argv[2:] if a.startswith('--blend=')), str(ROOT / 'assets/blender/interiors/exp.blend'))
floor = float(next((a.split('=', 1)[1] for a in sys.argv[2:] if a.startswith('--floor=')), -99))
PX = 16
U0, U1, V0, V1 = -30.0, 48.0, -8.0, 67.0
Wpx, Hpx = int((U1 - U0) * PX), int((V1 - V0) * PX)

import bpy
bpy.ops.wm.open_mainfile(filepath=blend)
from PIL import Image, ImageDraw
im = Image.new('RGB', (Wpx, Hpx), (255, 255, 255)); dr = ImageDraw.Draw(im)
faces = []
for o in bpy.data.objects:
    if o.type != 'MESH' or o.name.startswith(('COL_', 'WALK_', 'STAIR_')): continue
    me = o.data; mw = o.matrix_world; mats = list(me.materials)
    for f in me.polygons:
        pts = [mw @ me.vertices[i].co for i in f.vertices]
        zt = max(p.z for p in pts); zb = min(p.z for p in pts)
        if zb > cut or zt < floor - 0.3: continue
        n = mw.to_3x3() @ f.normal
        if n.z < 0.2: continue
        m = mats[f.material_index] if mats and f.material_index < len(mats) else None
        col = (150, 150, 150)
        if m and m.use_nodes:
            c = m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value
            col = tuple(int(255 * ((x * 12.92) if x <= 0.0031308 else (1.055 * x ** (1 / 2.4) - 0.055))) for x in c[:3])
        uv = [G.UV(p.x, -p.y) for p in pts]
        faces.append((zt, uv, col))
# vertical faces crossing the cut plane -> black section lines
for o in bpy.data.objects:
    if o.type != 'MESH' or o.name.startswith(('COL_', 'WALK_', 'STAIR_')): continue
    me = o.data; mw = o.matrix_world
    for f in me.polygons:
        pts = [mw @ me.vertices[i].co for i in f.vertices]
        if min(p.z for p in pts) < cut < max(p.z for p in pts) and max(p.z for p in pts) > floor:
            faces.append((cut + 1, [G.UV(p.x, -p.y) for p in pts], (30, 30, 30)))
faces.sort(key=lambda t: t[0])
for zt, uv, col in faces:
    k = 0.75 + 0.25 * min(1, max(0, zt / max(cut, 0.1)))
    if len(uv) >= 3:
        dr.polygon([((u - U0) * PX, (V1 - v) * PX) for u, v in uv], fill=tuple(int(c * k) for c in col))
    else:
        dr.line([((u - U0) * PX, (V1 - v) * PX) for u, v in uv], fill=col, width=2)

d = dr
P = lambda u, v: ((u - U0) * PX, (V1 - v) * PX)
def poly(pts, col, w=2):
    q = [P(*p) for p in pts]; d.line(q + [q[0]], fill=col, width=w)
poly(G.RING_UV['F'], (0, 0, 0), 2); poly(G.RING_UV['Gi'], (140, 140, 140), 1)
for r in G.PLAN['rooms']:
    pts = G.rpoly(r); c = (40, 90, 220) if r['level'] == 'ground' else (200, 40, 200)
    poly(pts, c, 1); d.text(P(*pts[0]), r['id'], fill=c)
for v in G.PLAN['voids']:
    if 'rect' in v: poly(G.rect(v['rect']), (240, 140, 0), 1)
    if 'center' in v:
        import kit
        poly(kit.ellipse(v['center'][0], v['center'][1], v['ru'], v['rv']), (240, 140, 0), 1)
for s in G.PLAN['stairs']:
    if 'rect' in s: poly(G.rect(s['rect']), (220, 0, 0), 2)
for dd in G.PLAN['doors']:
    x, y = P(*dd['glass']); d.ellipse((x - 6, y - 6, x + 6, y + 6), outline=(220, 0, 0), width=3); d.text((x + 8, y), dd['id'], fill=(220, 0, 0))
    x, y = P(*dd['in']); d.line((x - 5, y - 5, x + 5, y + 5), fill=(220, 0, 0), width=2); d.line((x - 5, y + 5, x + 5, y - 5), fill=(220, 0, 0), width=2)
for u in range(-30, 48, 10): d.text(P(u, V0 + 0.5), f'u{u}', fill=(90, 90, 90))
for v in range(0, 67, 10): d.text(P(U0 + 0.3, v), f'v{v}', fill=(90, 90, 90))
im.save(out); print(out, im.size)
