#!/usr/bin/env python3
"""Photo locator sheet: BPDA 2023 ortho (left) with the camera position + view wedge marked, the photo (right).

Every owner-photo compare must start with one of these, so the camera pose is fixed from the aerial BEFORE
shooting the game. Output that embeds an owner photo must go to a gitignored refs/ folder.

usage:
  python3 tools/photo-locate.py --photo refs/user-2026-12/court-15.jpg --cam 112,118,300,75 \
      --out research/buildings/site-core/refs/locate-court-15.png [--extent 70] \
      [--mark 120.5,110,"brick drum"] [--mark ...] [--title "court-15"]

  --cam x,z,yawDeg[,hfovDeg]   game coords (x east, z south, m); yaw as shot.mjs (0 = north, 90 = west); hfov default 70
  --extent M                   half-width of the aerial crop in metres (default 60)
  --mark x,z,label             extra labelled points (landmarks you matched in the photo), repeatable
  --no-photo                   aerial only (committable if nothing else private is drawn)
"""
import argparse, glob, math, os, sys
from PIL import Image, ImageDraw, ImageFont
from pyproj import Transformer

Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORTHO_DIR = os.path.join(ROOT, 'research/raw/bpda/ortho')
ORIGIN_LAT, ORIGIN_LON = 42.3398, -71.0892            # same projection as tools/osm2json.py
R = 6378137.0
KX = math.cos(math.radians(ORIGIN_LAT)) * R * math.pi / 180
KZ = R * math.pi / 180
FT = 0.3048006096012192                                # US survey foot
T = Transformer.from_crs('EPSG:4326', 'EPSG:2249', always_xy=True)


def game_to_sp(x, z):
    lon = ORIGIN_LON + x / KX
    lat = ORIGIN_LAT - z / KZ
    return T.transform(lon, lat)                       # state plane feet (E, N)


def tiles():
    out = []
    for jgw in glob.glob(os.path.join(ORTHO_DIR, '*', '*.jgw')):
        a, _, _, e, c, f = [float(v) for v in open(jgw).read().split()]
        jpg = jgw[:-4] + '.jpg'
        with Image.open(jpg) as im:
            w, h = im.size
        out.append(dict(jpg=jpg, a=a, e=e, c=c, f=f, w=w, h=h))
    if not out:
        sys.exit('no ortho tiles under research/raw/bpda/ortho (unzip research/raw/bpda/*_ortho.zip there)')
    return out


def crop(cx, cz, ext, px_per_m):
    """North-up crop centred on game (cx, cz), half-width ext metres, resampled to px_per_m."""
    E0, N0 = game_to_sp(cx - ext, cz + ext)            # SW corner
    E1, N1 = game_to_sp(cx + ext, cz - ext)            # NE corner
    size = int(2 * ext * px_per_m)
    ft_w, ft_h = E1 - E0, N1 - N0
    canvas = Image.new('RGB', (int(round(ft_w)), int(round(ft_h))), (40, 40, 40))
    for t in tiles():
        # tile pixel of the crop's NW corner
        px0 = (E0 - t['c']) / t['a']; py0 = (N1 - t['f']) / t['e']
        bx0, by0 = max(0, int(px0)), max(0, int(py0))
        bx1, by1 = min(t['w'], int(px0 + ft_w / t['a']) + 1), min(t['h'], int(py0 + ft_h / -t['e']) + 1)
        if bx1 <= bx0 or by1 <= by0:
            continue
        with Image.open(t['jpg']) as im:
            part = im.crop((bx0, by0, bx1, by1))
        canvas.paste(part, (int(round(bx0 - px0)), int(round(by0 - py0))))
    return canvas.resize((size, size), Image.LANCZOS)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--photo')
    ap.add_argument('--cam', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--extent', type=float, default=60)
    ap.add_argument('--mark', action='append', default=[])
    ap.add_argument('--title', default='')
    ap.add_argument('--no-photo', action='store_true')
    a = ap.parse_args()
    cam = [float(v) for v in a.cam.split(',')]
    cx, cz, yaw = cam[:3]
    fov = cam[3] if len(cam) > 3 else 70.0
    H = 900
    ppm = H / (2 * a.extent)
    img = crop(cx, cz, a.extent, ppm)
    d = ImageDraw.Draw(img, 'RGBA')
    try:
        font = ImageFont.truetype('DejaVuSans-Bold.ttf', 18)
        small = ImageFont.truetype('DejaVuSans.ttf', 15)
    except OSError:
        font = small = ImageFont.load_default()

    def to_px(x, z):
        return ((x - cx) * ppm + H / 2, (z - cz) * ppm + H / 2)

    # view wedge: yaw 0 = north (-z), 90 = west (-x)
    L = a.extent * 0.9 * ppm
    p0 = to_px(cx, cz)
    pts = [p0]
    for k in range(21):
        ang = math.radians(yaw - fov / 2 + fov * k / 20)
        pts.append((p0[0] - math.sin(ang) * L, p0[1] - math.cos(ang) * L))
    d.polygon(pts, fill=(255, 220, 0, 60), outline=(255, 220, 0, 230))
    axis = math.radians(yaw)
    d.line([p0, (p0[0] - math.sin(axis) * L, p0[1] - math.cos(axis) * L)], fill=(255, 220, 0, 255), width=2)
    d.ellipse([p0[0] - 9, p0[1] - 9, p0[0] + 9, p0[1] + 9], fill=(255, 40, 40, 255), outline=(255, 255, 255, 255), width=2)
    d.text((p0[0] + 12, p0[1] - 10), 'CAMERA', fill=(255, 255, 255, 255), font=font, stroke_width=3, stroke_fill=(0, 0, 0, 255))
    for m in a.mark:
        mx, mz, label = m.split(',', 2)
        q = to_px(float(mx), float(mz))
        d.ellipse([q[0] - 6, q[1] - 6, q[0] + 6, q[1] + 6], fill=(0, 200, 255, 255), outline=(0, 0, 0, 255))
        d.text((q[0] + 9, q[1] - 9), label, fill=(255, 255, 255, 255), font=small, stroke_width=3, stroke_fill=(0, 0, 0, 255))
    # scale bar + north arrow + caption
    bar = 20 * ppm
    d.rectangle([20, H - 40, 20 + bar, H - 32], fill=(255, 255, 255, 255), outline=(0, 0, 0, 255))
    d.text((20, H - 62), '20 m', fill=(255, 255, 255, 255), font=small, stroke_width=3, stroke_fill=(0, 0, 0, 255))
    d.polygon([(H - 40, 20), (H - 50, 50), (H - 30, 50)], fill=(255, 255, 255, 255), outline=(0, 0, 0, 255))
    d.text((H - 46, 54), 'N', fill=(255, 255, 255, 255), font=font, stroke_width=3, stroke_fill=(0, 0, 0, 255))
    cap = f'BPDA 2023 ortho (PDDL)   cam x={cx:g} z={cz:g} yaw={yaw:g} hfov={fov:g}'
    d.text((10, 8), (a.title + '   ' if a.title else '') + cap, fill=(255, 255, 255, 255), font=small, stroke_width=3, stroke_fill=(0, 0, 0, 255))

    if a.no_photo or not a.photo:
        out = img
    else:
        ph = Image.open(a.photo).convert('RGB')
        ph = ph.resize((int(ph.width * H / ph.height), H), Image.LANCZOS)
        out = Image.new('RGB', (H + 10 + ph.width, H), (0, 0, 0))
        out.paste(img, (0, 0)); out.paste(ph, (H + 10, 0))
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    out.save(a.out)
    print('wrote', a.out)


if __name__ == '__main__':
    main()
