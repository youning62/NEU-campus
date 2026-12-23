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
pc = pl['uv']
pcp = lambda r, a: G(pc[0] + r * math.cos(math.radians(a)), pc[1] + r * math.sin(math.radians(a)))
for key in ('se', 'sw'):                                           # crescent beds: curbed edge + seat wall arc, drum
    b = P['beds'][key]; a0, a1 = b['wall_a']
    wall = [pcp(pl['r_ring'] + 0.5, a0 + (a1 - a0) * i / 24) for i in range(25)]
    pts = [G(*e) for e in b['edge']] + (wall[::-1] if key == 'se' else wall)
    poly(pts, (110, 70, 40, 120), (150, 90, 40, 255))
    q = px(*b['drum']['xz']); d.ellipse([q[0] - 6, q[1] - 6, q[0] + 6, q[1] + 6], outline=(255, 255, 255, 255), width=2)
for key, sg in (('t1', 1), ('t2', -1)):                           # aprons (red outline) + steps (white)
    ap = P['aprons'][key]; poly([G(ap['u0'], T['v0']), G(ap['u1'], T['v0']), G(ap['u1'], T['v1']), G(ap['u0'], T['v1'])], None, (255, 90, 90, 255), 1)
    st = P['steps'][key]; ub = st['u_bottom']; ue = ub + sg * 2 * P['steps']['tread']
    poly([G(ub, st['v0']), G(ue, st['v0']), G(ue, st['v1']), G(ub, st['v1'])], (255, 255, 255, 120), (255, 255, 255, 255), 1)
sl = P['south_lane']
for v in (sl['v_tent_curb'], sl['v_far_curb']):
    d.line([px(*G(sl['u0'], v)), px(*G(sl['u1'], v))], fill=(255, 220, 0, 255), width=2)
for k, e in P['equipment'].items():                               # equipment / furniture: small cyan squares
    for it in (e if isinstance(e, list) else [e]):
        if 'uv' not in it: continue
        q = px(*G(*it['uv'])); d.rectangle([q[0] - 4, q[1] - 4, q[0] + 4, q[1] + 4], fill=(0, 230, 255, 255), outline=(0, 0, 0, 255))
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
