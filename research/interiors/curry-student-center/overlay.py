"""Lead's plan-overlay check: warp the official plan images (fit from plan.json 'fit') into plan coordinates and blend them
with a top-down section render of the interior and the plan.json outlines.
  python3 -I research/interiors/curry-student-center/overlay.py <out.png> [--blend=path] [--cut=3.0] [--plans=QP,WP]
The output contains official plan imagery: write it ONLY under research/raw/interiors/curry-student-center/ (git-ignored).
Colours: plan linework = red (QP, first floor) / blue (WP, West Addition); render = grey; exterior outline = black;
plan.json rooms = green, stairs = orange, doors = magenta."""
import pathlib, subprocess, sys, tempfile
ROOT = pathlib.Path(__file__).resolve().parents[3]
HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(ROOT / 'assets/blender/interiors/curry-student-center')]
import georef as G
import numpy as np
from PIL import Image, ImageDraw

out = sys.argv[1]
if 'research/raw/' not in str(pathlib.Path(out).resolve()):
    sys.exit('refusing: overlay contains official plan imagery, write it under research/raw/')
opt = {a.split('=', 1)[0]: a.split('=', 1)[1] for a in sys.argv[2:] if '=' in a}
blend = opt.get('--blend', str(ROOT / 'assets/blender/interiors/curry-student-center.blend'))
cut = opt.get('--cut', '3.0')
plans = opt.get('--plans', 'QP,WP').split(',')
RAW = ROOT / 'research/raw/interiors/curry-student-center/plans/img'
IMG = {'QP': RAW / 'Indoor_Quad_Packet-000.png', 'WP': RAW / 'West_Addition_Packet-002.png'}
PX = 20; U0, U1, V0, V1 = -14.0, 53.0, -3.0, 61.0
Wpx, Hpx = int((U1 - U0) * PX), int((V1 - V0) * PX)

with tempfile.TemporaryDirectory() as td:
    base = pathlib.Path(td) / 'top.png'
    subprocess.run([sys.executable, '-I', str(HERE / 'topdown.py'), str(base), cut, f'--blend={blend}'], check=True, capture_output=True)
    render = np.asarray(Image.open(base).convert('L').resize((Wpx, Hpx))).astype(float)

canvas = np.dstack([render * 0.55 + 255 * 0.45] * 3)
for k in plans:
    a, b, tx, ty = G.PLAN['fit'][k]['params_a_b_tx_ty']
    # inverse of (u, v) = (a x + b y + tx, b x - a y + ty): reflection-similarity, M = [[a, b], [b, -a]], M^-1 = M / (a^2 + b^2)
    src = np.asarray(Image.open(IMG[k]).convert('L')).astype(float)
    jj, ii = np.meshgrid(np.arange(Wpx), np.arange(Hpx))
    u = U0 + (jj + 0.5) / PX; v = V1 - (ii + 0.5) / PX
    du, dv = u - tx, v - ty; d = a * a + b * b
    x = (a * du + b * dv) / d; y = (b * du - a * dv) / d
    ok = (x >= 0) & (y >= 0) & (x < src.shape[1] - 1) & (y < src.shape[0] - 1)
    val = np.full(u.shape, 255.0); val[ok] = src[y[ok].astype(int), x[ok].astype(int)]
    ink = val < 110
    col = (220, 30, 30) if k == 'QP' else (30, 60, 230)
    for c in range(3): canvas[..., c][ink] = col[c]
im = Image.fromarray(canvas.clip(0, 255).astype(np.uint8)); dr = ImageDraw.Draw(im)
P = lambda u, v: ((u - U0) * PX, (V1 - v) * PX)
def poly(pts, col, w=2):
    q = [P(*p) for p in pts]; dr.line(q + [q[0]], fill=col, width=w)
S = G.PLAN['shell']
for kk in ('main_outline', 'canopy_block', 'addition_outline'): poly(S[kk]['poly'], (0, 0, 0), 2)
for r in G.PLAN['rooms']:
    pts = G.rpoly(r); poly(pts, (0, 150, 60), 1); dr.text(P(*pts[0]), r['id'], fill=(0, 120, 40))
for s in G.PLAN['stairs']:
    poly(G.rect(s['rect']), (240, 140, 0), 2)
for dd in G.PLAN['doors']:
    x, y = P(dd['u'], dd['v']); dr.ellipse((x - 6, y - 6, x + 6, y + 6), outline=(200, 0, 200), width=3)
for u in range(-10, 51, 10): dr.text(P(u, V0 + 0.5), f'u{u}', fill=(60, 60, 60))
for v in range(0, 61, 10): dr.text(P(U0 + 0.3, v), f'v{v}', fill=(60, 60, 60))
im.save(out); print(out, im.size)
