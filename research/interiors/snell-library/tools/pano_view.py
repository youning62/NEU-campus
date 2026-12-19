"""Rectilinear view from an equirectangular panorama (numpy + PIL, bilinear).
usage: python3 -I pano_view.py IN.jpg OUT.png yaw_deg pitch_deg hfov_deg [W H]
yaw 0 = image centre column, +yaw = to the right; pitch + = up."""
import sys, numpy as np
from PIL import Image
inp, out = sys.argv[1], sys.argv[2]
yaw, pitch, hfov = (np.radians(float(a)) for a in sys.argv[3:6])
W = int(sys.argv[6]) if len(sys.argv) > 6 else 800
H = int(sys.argv[7]) if len(sys.argv) > 7 else 600
img = np.asarray(Image.open(inp).convert('RGB')).astype(np.float32)
h, w, _ = img.shape
f = (W / 2) / np.tan(hfov / 2)
xs, ys = np.meshgrid(np.arange(W) - W / 2 + 0.5, H / 2 - np.arange(H) - 0.5)
d = np.stack([xs, ys, np.full_like(xs, f)], -1)
d /= np.linalg.norm(d, axis=-1, keepdims=True)
cp, sp = np.cos(pitch), np.sin(pitch)
y2 = d[..., 1] * cp + d[..., 2] * sp
z2 = -d[..., 1] * sp + d[..., 2] * cp
x2 = d[..., 0]
cy, sy = np.cos(yaw), np.sin(yaw)
x3 = x2 * cy + z2 * sy
z3 = -x2 * sy + z2 * cy
lon = np.arctan2(x3, z3); lat = np.arcsin(np.clip(y2, -1, 1))
u = (lon / (2 * np.pi) + 0.5) * w - 0.5
v = (0.5 - lat / np.pi) * h - 0.5
u0 = np.floor(u).astype(int); v0 = np.clip(np.floor(v).astype(int), 0, h - 2)
fu = (u - u0)[..., None]; fv = np.clip(v - v0, 0, 1)[..., None]
u1 = (u0 + 1) % w; u0 %= w
p = (img[v0, u0] * (1 - fu) + img[v0, u1] * fu) * (1 - fv) + (img[v0 + 1, u0] * (1 - fu) + img[v0 + 1, u1] * fu) * fv
Image.fromarray(p.clip(0, 255).astype(np.uint8)).save(out)
