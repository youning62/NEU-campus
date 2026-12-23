#!/usr/bin/env python3
"""Draw match/plan.json over the BPDA 2023 ortho crop (match/aerial-bpda.jpg) with every shot pose's view wedge.

usage: python3 -I research/buildings/site-hurtig-robinson/match/plan_top.py   ->  match/plan-top.png
"""
import json, math, os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
P = json.load(open(os.path.join(HERE, 'plan.json')))
X0, Z0, X1, Z1 = P['aerial']['rect']; RES = P['aerial']['res']; K = 2           # upscale for legible lines
im = Image.open(os.path.join(HERE, 'aerial-bpda.jpg')).convert('RGBA')
im = im.resize((im.width * K, im.height * K), Image.LANCZOS)
ov = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
c, U, V = P['frame']['c'], P['frame']['u'], P['frame']['v']


def px(x, z): return ((x - X0) / RES * K, (z - Z0) / RES * K)
def G(u, v): return (c[0] + u * U[0] + v * V[0], c[1] + u * U[1] + v * V[1])
def poly(pts, fill, line, w=2): d.polygon([px(*p) for p in pts], fill=fill, outline=line, width=w)


# lane curbs
for v in (P['lane']['v_south_curb'], P['lane']['v_north_curb']):
    d.line([px(*G(-22, v)), px(*G(28, v))], fill=(255, 220, 0, 255), width=2)
T = P['tents']
for k in ('t1', 't2'): poly(T[k]['xz'], (255, 255, 255, 60), (255, 40, 40, 255))
pl = P['plaza']; cx, cz = pl['xz']
for r, col in ((pl['r_setts'], (200, 200, 200, 255)), (pl['r_ring'], (0, 230, 120, 255))):
    a, b = px(cx - r, cz - r), px(cx + r, cz + r); d.ellipse([a, b], outline=col, width=2)
cr = P['crescent']
pts = [G((pl['r_ring'] + 1.2) * math.cos(math.radians(a)), (pl['r_ring'] + 1.2) * math.sin(math.radians(a)))
       for a in [cr['a0'] + (cr['a1'] - cr['a0']) * i / 24 for i in range(25)]]
d.line([px(*p) for p in pts], fill=(150, 90, 40, 255), width=int(1.6 / RES * K / 2))
for t in P['trees']:
    q = px(*t['xz']); rr = t['spread'] / 2 / RES * K
    d.ellipse([q[0] - rr, q[1] - rr, q[0] + rr, q[1] + rr], outline=(140, 255, 120, 220), width=1)
    d.ellipse([q[0] - 5, q[1] - 5, q[0] + 5, q[1] + 5], fill=(140, 255, 120, 255), outline=(0, 0, 0, 255))
    d.text((q[0] + 7, q[1] - 6), '%.1f m' % t['h'] + ('*' if t.get('lidar_xz') is None else ''), fill=(255, 255, 255, 255))
    if t.get('lidar_xz'):
        l = px(*t['lidar_xz']); d.line([l[0] - 5, l[1] - 5, l[0] + 5, l[1] + 5], fill=(255, 0, 255, 255), width=2)
        d.line([l[0] - 5, l[1] + 5, l[0] + 5, l[1] - 5], fill=(255, 0, 255, 255), width=2)
for p in P['pines']:
    q = px(*p['xz']); d.ellipse([q[0] - 5, q[1] - 5, q[0] + 5, q[1] + 5], fill=(20, 120, 40, 255), outline=(255, 255, 255, 255))
for vh in P['vehicles']:
    u, v = vh['uv']; L, W = (5.95, 2.05) if vh['kind'] == 'van' else (4.7, 1.83)
    poly([G(u - L / 2, v - W / 2), G(u + L / 2, v - W / 2), G(u + L / 2, v + W / 2), G(u - L / 2, v + W / 2)], (40, 55, 95, 220), (0, 0, 0, 255), 1)
# shot poses: camera dot + view wedge (horizontal fov from the vertical fov and the frame aspect)
for name, ps in P['poses'].items():
    x, _, z, yaw, pitch, vfov = ps['cam']; w, h = ps['size']
    if pitch < -60: continue                                        # top-down checks: no wedge
    hf = 2 * math.degrees(math.atan(math.tan(math.radians(vfov) / 2) * w / h))
    q = px(x, z); L = 14 / RES * K
    wedge = [q]
    for a in (yaw - hf / 2, yaw + hf / 2):
        r = math.radians(a); wedge.append((q[0] - math.sin(r) * L, q[1] - math.cos(r) * L))
    d.polygon(wedge, fill=(255, 150, 0, 45), outline=(255, 150, 0, 255), width=2)
    d.ellipse([q[0] - 5, q[1] - 5, q[0] + 5, q[1] + 5], fill=(255, 150, 0, 255), outline=(0, 0, 0, 255))
    d.rectangle([q[0] + 6, q[1] + 3, q[0] + 10 + 6 * len(name), q[1] + 15], fill=(0, 0, 0, 200)); d.text((q[0] + 8, q[1] + 4), name, fill=(255, 170, 40, 255))
d.rectangle([0, 0, 1000, 22], fill=(0, 0, 0, 200)); d.text((8, 6), 'site-hurtig-robinson match/plan.json over BPDA 2023 ortho (PDDL) + OSM. Trees: LiDAR height (* = est.), '
       'magenta x = LiDAR centroid; orange = shot poses (cyan = OSM)', fill=(255, 255, 255, 255))
Image.alpha_composite(im, ov).convert('RGB').save(os.path.join(HERE, 'plan-top.png'))
print('wrote', os.path.join(HERE, 'plan-top.png'))
