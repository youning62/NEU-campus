"""Top-down review render of the Curry interior with the plan.json outlines overlaid (lead's review tool).
python3 -I research/interiors/curry-student-center/topdown.py <out.png> [cut_y=3.0] [--blend=path]
Renders the exported .blend in plan orientation (u to the right, v up), orthographic, everything above cut_y removed
(ceilings), Workbench flat colours; then draws: exterior outlines (black), inset line (grey), rooms (blue),
doors (red), vendors (green dots), stairs (orange). 20 px per metre."""
import math, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path[:0] = [str(ROOT / 'assets/blender/interiors/curry-student-center')]
import georef as G

out = sys.argv[1]
cut = float(next((a for a in sys.argv[2:] if not a.startswith('--')), 3.0))
blend = next((a.split('=', 1)[1] for a in sys.argv[2:] if a.startswith('--blend=')), str(ROOT / 'assets/blender/interiors/curry-student-center.blend'))
PX = 20
U0, U1, V0, V1 = -14.0, 53.0, -3.0, 61.0
Wpx, Hpx = int((U1 - U0) * PX), int((V1 - V0) * PX)

import bpy, bmesh
bpy.ops.wm.open_mainfile(filepath=blend)
for o in list(bpy.data.objects):
    if o.type != 'MESH' or o.name.startswith(('COL_', 'WALK_', 'STAIR_')):
        bpy.data.objects.remove(o); continue
    # drop objects entirely above the cut, clip the rest by removing faces whose centre is above it
    zs = [ (o.matrix_world @ v.co).z for v in o.data.vertices ]
    if zs and min(zs) > cut: bpy.data.objects.remove(o)
# software raster: painter's algorithm over faces below the cut, flat material colour shaded by height
from PIL import Image, ImageDraw
im = Image.new('RGB', (Wpx, Hpx), (255, 255, 255)); dr = ImageDraw.Draw(im)
faces = []
for o in bpy.data.objects:
    me = o.data; mw = o.matrix_world
    mats = [m for m in me.materials]
    for f in me.polygons:
        pts = [mw @ me.vertices[i].co for i in f.vertices]
        zt = max(p.z for p in pts)
        cutface = zt > cut + 1e-3
        n = (mw.to_3x3() @ f.normal)
        if n.z < 0.2: continue   # only up-facing faces (floors, tops of walls/furniture)
        m = mats[f.material_index] if mats and f.material_index < len(mats) else None
        col = (150, 150, 150)
        if m and m.use_nodes:
            c = m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value
            col = tuple(int(255 * ((x * 12.92) if x <= 0.0031308 else (1.055 * x ** (1 / 2.4) - 0.055))) for x in c[:3])
        uv = [G.UV(p.x, -p.y) for p in pts]
        if cutface: zt, col = cut + 1, (35, 35, 35)   # walls / tall objects cut at the section plane: drawn black
        faces.append((zt, uv, col))
faces.sort(key=lambda t: t[0])
for zt, uv, col in faces:
    k = 0.75 + 0.25 * min(1, max(0, zt / max(cut, 0.1)))
    dr.polygon([((u - U0) * PX, (V1 - v) * PX) for u, v in uv], fill=tuple(int(c * k) for c in col))
im.save(out)

from PIL import Image, ImageDraw
im = Image.open(out).convert('RGB'); d = ImageDraw.Draw(im)
P = lambda u, v: ((u - U0) * PX, (V1 - v) * PX)
def poly(pts, col, w=2):
    q = [P(*p) for p in pts]; d.line(q + [q[0]], fill=col, width=w)
S = G.PLAN['shell']
for k in ('main_outline', 'canopy_block', 'addition_outline'): poly(S[k]['poly'], (0, 0, 0), 3)
R4 = lambda a: [(a[0], a[2]), (a[1], a[2]), (a[1], a[3]), (a[0], a[3])]
for r in G.PLAN['rooms']:   # r4: rooms may carry poly, rect or rects (f1_plate, ground_under_f1)
    shapes = [r['poly']] if r.get('poly') else [R4(r['rect'])] if r.get('rect') else [R4(a) for a in r.get('rects', [])]
    for pts in shapes:
        poly(pts, (40, 90, 220), 1); d.text(P(*pts[0]), r['id'], fill=(40, 90, 220))
for s in G.PLAN['stairs']:
    a = s['rect']; poly([(a[0], a[2]), (a[1], a[2]), (a[1], a[3]), (a[0], a[3])], (240, 140, 0), 2)
for v in G.PLAN['vendors']:
    x, y = P(20.0, v['v']); d.ellipse((x - 5, y - 5, x + 5, y + 5), fill=(0, 170, 0)); d.text((x + 7, y - 6), v['name'], fill=(0, 120, 0))
for dd in G.PLAN['doors']:
    x, y = P(dd['u'], dd['v']); d.ellipse((x - 7, y - 7, x + 7, y + 7), outline=(220, 0, 0), width=3); d.text((x + 9, y), dd['id'], fill=(220, 0, 0))
for u in range(0, 51, 10): d.text(P(u, V0 + 0.5), f'u{u}', fill=(90, 90, 90))
for v in range(0, 61, 10): d.text(P(U0 + 0.3, v), f'v{v}', fill=(90, 90, 90))
im.save(out); print(out, im.size)
