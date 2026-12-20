"""Rectilinear view from an equirectangular panorama (reference-only images under research/raw).

usage: python3 -I pano_view.py <pano.jpg> <out.png> yaw pitch fov [W H]
  yaw   : degrees, 0 = pano centre column, +right
  pitch : degrees, +up
  fov   : horizontal field of view, degrees
Output is refused outside research/raw/ or .agent/ (panorama pixels are (c) YouVisit/NEU, never commit).
Also: --grid draws a 10-degree yaw/pitch grid with labels (helps measuring angles).
"""
import sys, os, math
import numpy as np
from PIL import Image, ImageDraw

def view(pano, yaw, pitch, fov, W=960, H=540):
    P = np.asarray(pano.convert('RGB'), dtype=np.float32)
    ph, pw = P.shape[:2]
    f = (W / 2) / math.tan(math.radians(fov) / 2)
    xs = np.arange(W) - (W - 1) / 2
    ys = (H - 1) / 2 - np.arange(H)
    X, Y = np.meshgrid(xs, ys)
    Z = np.full_like(X, f)
    # camera: x right, y up, z forward; rotate by pitch (about x) then yaw (about y)
    p, yw = math.radians(pitch), math.radians(yaw)
    y2 = Y * math.cos(p) + Z * math.sin(p)
    z2 = -Y * math.sin(p) + Z * math.cos(p)
    x3 = X * math.cos(yw) + z2 * math.sin(yw)
    z3 = -X * math.sin(yw) + z2 * math.cos(yw)
    lon = np.arctan2(x3, z3)
    lat = np.arctan2(y2, np.hypot(x3, z3))
    u = (lon / (2 * math.pi) + 0.5) * pw - 0.5
    v = (0.5 - lat / math.pi) * ph - 0.5
    # bilinear
    u0 = np.floor(u).astype(int); v0 = np.clip(np.floor(v).astype(int), 0, ph - 2)
    du = (u - u0)[..., None]; dv = np.clip(v - v0, 0, 1)[..., None]
    u0m = u0 % pw; u1m = (u0 + 1) % pw
    out = (P[v0, u0m] * (1 - du) * (1 - dv) + P[v0, u1m] * du * (1 - dv)
           + P[v0 + 1, u0m] * (1 - du) * dv + P[v0 + 1, u1m] * du * dv)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)), (lon, lat)

def main():
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    grid = '--grid' in sys.argv
    src, dst = a[0], a[1]
    yaw, pitch, fov = map(float, a[2:5])
    W, H = (int(a[5]), int(a[6])) if len(a) > 6 else (960, 540)
    ap = os.path.abspath(dst)
    if '/research/raw/' not in ap and '/.agent/' not in ap and '/scratchpad/' not in ap:
        sys.exit('refusing to write panorama pixels outside research/raw/, .agent/ or scratchpad')
    img, (lon, lat) = view(Image.open(src), yaw, pitch, fov, W, H)
    if grid:
        d = ImageDraw.Draw(img)
        L, T = np.degrees(lon), np.degrees(lat)
        for step_arr, col in ((L, (0, 255, 255)), (T, (255, 255, 0))):
            q = np.floor(step_arr / 10)
            edge = np.zeros_like(q, bool)
            edge[:, 1:] |= q[:, 1:] != q[:, :-1]
            edge[1:, :] |= q[1:, :] != q[:-1, :]
            ys, xs = np.nonzero(edge)
            for y, x in zip(ys[::1], xs[::1]):
                d.point((int(x), int(y)), fill=col)
        for x in range(0, W, 120):
            for y in range(0, H, 90):
                d.text((x + 2, y + 2), f'{L[y, x]:.0f},{T[y, x]:.0f}', fill=(255, 0, 255))
    img.save(dst)
    print(dst)

if __name__ == '__main__':
    main()
