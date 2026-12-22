"""r5 plan check: top-down section of the exported .blend (cut at y, ceilings removed) rasterised into PCA-plan pixel space
and blended with the plan image, plus the exterior module's outline (black) and door points (red).
  python3 -I research/interiors/curry-student-center/tools/overlay_r5.py <out.png> [--cut=2.0] [--blend=path] [--alpha=0.55]
The output contains the user's plan image: write it ONLY under research/raw/ (git-ignored)."""
import json, math, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parents[4]
sys.path[:0] = [str(ROOT / 'assets/blender/interiors/curry-student-center')]
import georef as G
out = sys.argv[1]
if 'research/raw/' not in str(pathlib.Path(out).resolve()): sys.exit('refusing: write under research/raw/')
opt = {a.split('=', 1)[0]: a.split('=', 1)[1] for a in sys.argv[2:] if '=' in a}
cut = float(opt.get('--cut', '2.0')); alpha = float(opt.get('--alpha', '0.55'))
blend = opt.get('--blend', str(ROOT / 'assets/blender/interiors/curry-student-center.blend'))
J = json.loads((ROOT / 'research/interiors/curry-student-center/plan_l1_r5.json').read_text())
A = complex(*J['transform']['a']); B = complex(*J['transform']['b'])
def px(u, v):          # inverse of u + i v = A (x - i y) + B
    z = ((u + 1j * v) - B) / A
    return (z.real, -z.imag)
import bpy
from PIL import Image, ImageDraw
bpy.ops.wm.open_mainfile(filepath=blend)
plan = Image.open(ROOT / J['image']).convert('RGB')
W0, H0 = plan.size; PAD = 420
im = Image.new('RGB', (W0 + 2 * 60, H0 + PAD), (255, 255, 255)); dr = ImageDraw.Draw(im)
OX, OY = 60, 0
faces = []
for o in bpy.data.objects:
    if o.type != 'MESH' or o.name.startswith(('COL_', 'WALK_', 'STAIR_')): continue
    me = o.data; mw = o.matrix_world; mats = list(me.materials)
    for f in me.polygons:
        pts = [mw @ me.vertices[i].co for i in f.vertices]
        zt = max(p.z for p in pts); zb = min(p.z for p in pts)
        if zb > cut: continue
        n = mw.to_3x3() @ f.normal
        if n.z < 0.2: continue
        m = mats[f.material_index] if mats and f.material_index < len(mats) else None
        col = (150, 150, 150)
        if m and m.use_nodes:
            c = m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value
            col = tuple(int(255 * ((x * 12.92) if x <= 0.0031308 else (1.055 * x ** (1 / 2.4) - 0.055))) for x in c[:3])
        if zt > cut + 1e-3: zt, col = cut + 1, (30, 30, 30)
        faces.append((zt, [px(*G.UV(p.x, -p.y)) for p in pts], col))
faces.sort(key=lambda t: t[0])
for zt, q, col in faces:
    k = 0.8 + 0.2 * min(1, max(0, zt / max(cut, 0.1)))
    dr.polygon([(x + OX, y + OY) for x, y in q], fill=tuple(int(c * k) for c in col))
pl = Image.new('RGB', im.size, (255, 255, 255)); pl.paste(plan, (OX, OY))
im = Image.blend(im, pl, alpha); d = ImageDraw.Draw(im)
vN = lambda u: 57.4 + (u - 2.3) * 0.7 / 46.6
EXT = {'main': [(0, 0), (50.4, 0), (50.4, 46.5), (48.9, 46.5), (48.9, vN(48.9)), (4.8, vN(4.8)), (4.8, 49), (2.3, 49), (2.3, 46), (7, 46), (7, 41), (0, 41)],
       'E1': [(2.3, 49), (4.8, 49), (4.8, vN(4.8)), (2.3, vN(2.3))],
       'WA': [(-4.4, 10.6), (0, 10.6), (0, 41), (-11.5, 41), (-11.5, 16.6), (-4.5, 16.6)]}
for k, p in EXT.items():
    q = [px(*a) for a in p]; q = [(x + OX, y + OY) for x, y in q]; d.line(q + [q[0]], fill=(0, 0, 0), width=2)
sys.path.insert(0, str(ROOT / 'research/interiors/curry-student-center/tools'))
import re
js = (ROOT / 'src/world/interiors/curry-student-center.js').read_text()
for m in re.finditer(r"(out|in): \{ x: ([\d.\-]+), y: [^,]+, z: ([\d.\-]+)", js):
    x, y = px(*G.UV(float(m.group(2)), float(m.group(3)))); x += OX; y += OY
    col = (220, 0, 0) if m.group(1) == 'out' else (0, 150, 0)
    d.ellipse((x - 6, y - 6, x + 6, y + 6), outline=col, width=3)
im.save(out); print(out, im.size)
