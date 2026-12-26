# Stitch 6 cube faces (f r b l u d, fov 90, square) into a 2:1 equirectangular panorama.
import sys, numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
W = int(sys.argv[3]) if len(sys.argv) > 3 else 2000; H = W // 2
F = {n: np.asarray(Image.open(f'{src}/{n}.png').convert('RGB')) for n in 'frbldu'}
S = F['f'].shape[0]
lon = (np.arange(W) + 0.5) / W * 2 * np.pi - np.pi          # 0 = forward, + = right
lat = np.pi / 2 - (np.arange(H) + 0.5) / H * np.pi          # + = up
lon, lat = np.meshgrid(lon, lat)
# camera space: x right, y up, z forward
x = np.cos(lat) * np.sin(lon); y = np.sin(lat); z = np.cos(lat) * np.cos(lon)
img = np.zeros((H, W, 3), np.uint8)
ax = np.abs(np.stack([x, y, z]))
m = ax.argmax(0)
def put(mask, face, u, v):
    px = np.clip(((u + 1) / 2 * S).astype(int), 0, S - 1); py = np.clip(((1 - (v + 1) / 2) * S).astype(int), 0, S - 1)
    img[mask] = F[face][py[mask], px[mask]]
with np.errstate(divide='ignore', invalid='ignore'):
    put((m == 2) & (z > 0), 'f', x / z, y / z)
    put((m == 2) & (z < 0), 'b', x / z, -y / z)
    put((m == 0) & (x > 0), 'r', -z / x, y / x)
    put((m == 0) & (x < 0), 'l', -z / x, -y / x)
    put((m == 1) & (y > 0), 'u', x / y, -z / y)   # up face: top of image = forward... adjusted below if needed
    put((m == 1) & (y < 0), 'd', x / y, -z / y)
Image.fromarray(img).save(out)
