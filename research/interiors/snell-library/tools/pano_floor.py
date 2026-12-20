"""Top-down floor-plane reprojection of an equirectangular panorama (camera at height h above a flat floor).
usage: python3 -I pano_floor.py IN.jpg OUT.png [h=1.6] [half_extent_m=8] [px_per_m=40]
Output: +x right = yaw 90, up = yaw 0 (image centre). Grid lines every 1 m, camera at centre."""
import sys, numpy as np
from PIL import Image
inp, out = sys.argv[1], sys.argv[2]
h = float(sys.argv[3]) if len(sys.argv) > 3 else 1.6
E = float(sys.argv[4]) if len(sys.argv) > 4 else 8.0
ppm = int(sys.argv[5]) if len(sys.argv) > 5 else 40
img = np.asarray(Image.open(inp).convert('RGB')).astype(np.float32)
H, W, _ = img.shape
n = int(2 * E * ppm)
xs, zs = np.meshgrid(np.linspace(-E, E, n), np.linspace(E, -E, n))
lon = np.arctan2(xs, zs); lat = np.arctan2(-h, np.hypot(xs, zs))
u = ((lon / (2 * np.pi) + 0.5) * W).astype(int) % W
v = np.clip(((0.5 - lat / np.pi) * H).astype(int), 0, H - 1)
o = img[v, u]
g = (np.abs((xs + 1e-6) % 1.0) < 1.0 / ppm) | (np.abs((zs + 1e-6) % 1.0) < 1.0 / ppm)
o[g] = o[g] * 0.5 + np.array([0, 255, 255]) * 0.5
Image.fromarray(o.clip(0, 255).astype(np.uint8)).save(out)
