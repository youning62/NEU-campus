"""Rectilinear views from an equirectangular panorama (numpy + PIL, bilinear). Reference panoramas are NOT committed.
usage:
  python3 -I pano.py view IN.jpg OUT.png yaw pitch hfov [W H]     one view (yaw 0 = pano centre column, + = right; pitch + = up)
  python3 -I pano.py sheet IN.jpg OUT.png [pitch] [hfov]          8 views yaw -180..135 step 45, labelled, 4x2 grid
  python3 -I pano.py grid IN.jpg OUT.png                          the equirect upscaled x2 with a yaw/pitch grid every 30 deg
"""
import sys
import numpy as np
from PIL import Image, ImageDraw


def view(img, yaw, pitch, hfov, W=640, H=480):
    yaw, pitch, hfov = np.radians([yaw, pitch, hfov])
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
    lon = np.arctan2(x3, z3)
    lat = np.arcsin(np.clip(y2, -1, 1))
    u = (lon / (2 * np.pi) + 0.5) * w - 0.5
    v = (0.5 - lat / np.pi) * h - 0.5
    u0 = np.floor(u).astype(int)
    v0 = np.clip(np.floor(v).astype(int), 0, h - 2)
    fu = (u - u0)[..., None]
    fv = np.clip(v - v0, 0, 1)[..., None]
    u1 = (u0 + 1) % w
    u0 %= w
    p = (img[v0, u0] * (1 - fu) + img[v0, u1] * fu) * (1 - fv) + (img[v0 + 1, u0] * (1 - fu) + img[v0 + 1, u1] * fu) * fv
    return Image.fromarray(p.clip(0, 255).astype(np.uint8))


def main():
    mode, inp, out = sys.argv[1:4]
    a = [float(x) for x in sys.argv[4:]]
    img = np.asarray(Image.open(inp).convert('RGB')).astype(np.float32)
    if mode == 'view':
        W, H = (int(a[3]), int(a[4])) if len(a) > 4 else (640, 480)
        view(img, a[0], a[1], a[2], W, H).save(out)
    elif mode == 'sheet':
        pitch = a[0] if a else 0
        hfov = a[1] if len(a) > 1 else 90
        W, H = 400, 300
        sheet = Image.new('RGB', (W * 4, H * 2))
        for k, yaw in enumerate(range(-180, 180, 45)):
            v = view(img, yaw, pitch, hfov, W, H)
            ImageDraw.Draw(v).text((6, 4), f'yaw {yaw} pitch {pitch:g}', fill=(255, 255, 0))
            sheet.paste(v, ((k % 4) * W, (k // 4) * H))
        sheet.save(out)
    elif mode == 'grid':
        im = Image.fromarray(img.astype(np.uint8)).resize((img.shape[1] * 2, img.shape[0] * 2))
        dr = ImageDraw.Draw(im)
        W, H = im.size
        for yaw in range(-180, 181, 30):
            x = (yaw / 360 + 0.5) * W
            dr.line([(x, 0), (x, H)], fill=(255, 255, 0))
            dr.text((x + 2, 2), str(yaw), fill=(255, 255, 0))
        for p in range(-60, 61, 30):
            y = (0.5 - p / 180) * H
            dr.line([(0, y), (W, y)], fill=(0, 255, 255))
            dr.text((2, y + 2), str(p), fill=(0, 255, 255))
        im.save(out)


if __name__ == '__main__':
    main()
