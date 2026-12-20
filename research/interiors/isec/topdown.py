"""Top-down section of the ISEC interior over the plan (lead's review tool; specialists may use it on their scratch .blend).

python3 -I research/interiors/isec/topdown.py <out.png> [cut_y=3.0] [--blend=path] [--floor=y0] [--helpers] [--plan]
Plan orientation: +u to the right, +v DOWN (as the official drawing). 16 px/m. Faces with an up-facing normal and a top
at or below cut_y are painted in their material colour (painter's order); anything crossing cut_y is drawn dark (cut walls).
--floor=y0 ignores faces below y0 (e.g. --floor=5.0 with cut 7 shows level 2). --helpers draws WALK_ (green) and STAIR_
(orange) bboxes whose top is within [floor, cut], and COL_ (red) boxes spanning cut-1.0. --plan underlays the official
layout raster warped into plan coordinates (REFERENCE ONLY: output must then stay under research/raw/ or .agent/).
Overlays: exterior outline FULL (black), exterior ground glass GL0 (blue), IFACE (magenta), void edge (orange), plan
rooms (teal), exterior doors (red), helix (red circle).
"""
import json, math, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path[:0] = [str(ROOT / 'assets/blender/interiors/isec')]
import georef as G

args = sys.argv[1:]
out = args[0]
cut = float(next((a for a in args[1:] if not a.startswith('--')), 3.0))
opt = {a.split('=')[0]: (a.split('=', 1)[1] if '=' in a else True) for a in args[1:] if a.startswith('--')}
blend = opt.get('--blend', str(ROOT / 'assets/blender/interiors/isec.blend'))
y_floor = float(opt.get('--floor', -1))
if opt.get('--plan') and not (str(pathlib.Path(out).resolve()).startswith(str(ROOT / 'research/raw')) or '/.agent/' in str(pathlib.Path(out).resolve())):
    sys.exit('--plan output must stay under research/raw/ or .agent/ (the plan is reference only)')
PX = 16
U0, U1, V0, V1 = -9.0, 57.0, -7.0, 26.0
Wpx, Hpx = int((U1 - U0) * PX), int((V1 - V0) * PX)
P = lambda u, v: ((u - U0) * PX, (v - V0) * PX)

import bpy
from PIL import Image, ImageDraw
bpy.ops.wm.open_mainfile(filepath=blend)
im = Image.new('RGB', (Wpx, Hpx), (255, 255, 255))
if opt.get('--plan'):
    ov = ROOT / 'research/raw/interiors/isec/overlay/overlay-plan.png'   # 10 px/m, origin (-15, -8)
    if ov.exists():
        o = Image.open(ov).convert('RGB'); s = PX / 10.0
        o = o.resize((int(o.width * s), int(o.height * s)))
        im.paste(o, (int((-15 - U0) * PX), int((-8 - V0) * PX)))
        im = Image.blend(Image.new('RGB', im.size, 'white'), im, 0.55)
dr = ImageDraw.Draw(im)
faces = []; helpers = []
for o in bpy.data.objects:
    if o.type != 'MESH': continue
    me = o.data; mw = o.matrix_world
    if o.name.startswith(('COL_', 'WALK_', 'STAIR_')):
        vs = [mw @ v.co for v in me.vertices]
        if vs: helpers.append((o.name, vs))
        continue
    mats = list(me.materials)
    for f in me.polygons:
        pts = [mw @ me.vertices[i].co for i in f.vertices]
        zt = max(p.z for p in pts); zb = min(p.z for p in pts)
        if zt < y_floor: continue
        n = mw.to_3x3() @ f.normal
        cutface = zt > cut + 1e-3 and zb < cut
        if zb > cut + 1e-3: continue
        if not cutface and n.z < 0.2: continue
        m = mats[f.material_index] if mats and f.material_index < len(mats) else None
        col = (150, 150, 150)
        if m and m.use_nodes:
            c = m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value
            col = tuple(int(255 * ((x * 12.92) if x <= 0.0031308 else (1.055 * x ** (1 / 2.4) - 0.055))) for x in c[:3])
        if cutface: zt, col = cut + 1, (35, 35, 35)
        faces.append((zt, [G.UV(p.x, -p.y) for p in pts], col))
faces.sort(key=lambda t: t[0])
for zt, uv, col in faces:
    if len(uv) < 3: continue
    k = 0.75 + 0.25 * min(1, max(0, (zt - max(y_floor, 0)) / max(cut - max(y_floor, 0), 0.1)))
    dr.polygon([P(u, v) for u, v in uv], fill=tuple(int(c * k) for c in col))

def line(pts, col, w=2, close=False):
    q = [P(*p) for p in pts]
    if close: q = q + [q[0]]
    if len(q) > 1: dr.line(q, fill=col, width=w)

E = G.EXT; L = G.L
line(E['full_uv'], (0, 0, 0), 2, True)
line(E['drum_glass0_uv'], (0, 110, 255), 1)
line(E['iface_uv'], (220, 0, 220), 1)
line(L['void']['edge_default'], (255, 130, 0), 1)
for k, r in L['rooms'].items():
    if 'poly' in r: line(r['poly'], (0, 150, 150), 1, True)
for k in ('east_recess', 'west', 'cafe'):
    line(L['doors'][k]['frame'], (230, 0, 0), 4)
h = L['stairs']['helix']; cu, cv = h['centre']; r = h['r_outer']
dr.ellipse([P(cu - r, cv - r), P(cu + r, cv + r)], outline=(230, 0, 0), width=1)
if opt.get('--helpers'):
    for name, vs in helpers:
        top = max(v.z for v in vs); bot = min(v.z for v in vs)
        uv = [G.UV(v.x, -v.y) for v in vs]
        # bbox corners in plan: take convex hull of the projected vertices (8 -> 4 distinct)
        pts = sorted(set((round(a, 3), round(b, 3)) for a, b in uv))
        def hull(ps):
            ps = sorted(ps)
            def cr(o, a, b): return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
            lo, hi = [], []
            for p in ps:
                while len(lo) >= 2 and cr(lo[-2], lo[-1], p) <= 0: lo.pop()
                lo.append(p)
            for p in reversed(ps):
                while len(hi) >= 2 and cr(hi[-2], hi[-1], p) <= 0: hi.pop()
                hi.append(p)
            return lo[:-1] + hi[:-1]
        hp = hull(pts)
        if len(hp) < 3: continue
        if name.startswith('WALK_') and y_floor - 0.1 <= top <= cut: dr.polygon([P(*p) for p in hp], outline=(0, 170, 0))
        elif name.startswith('STAIR_') and top >= y_floor - 0.1 and bot <= cut: dr.polygon([P(*p) for p in hp], outline=(255, 140, 0))
        elif name.startswith('COL_') and bot <= cut - 1.0 <= top and top >= y_floor: dr.polygon([P(*p) for p in hp], outline=(230, 0, 0))
for u in range(-5, 56, 5):
    dr.text(P(u + 0.1, V0 + 0.2), f'u{u}', fill=(90, 90, 90)); dr.line([P(u, V0), P(u, V0 + 0.6)], fill=(90, 90, 90))
for v in range(-5, 26, 5):
    dr.text(P(U0 + 0.7, v - 0.4), f'v{v}', fill=(90, 90, 90)); dr.line([P(U0, v), P(U0 + 0.6, v)], fill=(90, 90, 90))
im.save(out); print(out, im.size)
