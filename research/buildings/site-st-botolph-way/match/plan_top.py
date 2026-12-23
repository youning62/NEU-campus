"""Round-3 plan plot: the modelled west end (from sheet.json, written by make_blend.py) over the BPDA 2023 ortho, with
the five photo cameras (87/88 from the lead's description, 89/90/91 from pose_fit) as view wedges.
usage: python3 -I plan_top.py   -> match/plan-top.png"""
import json, math, os
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); SB = json.load(open(os.path.join(HERE, '..', 'sheet.json')))
X0, Z0, RES, K = 106, -42, 0.05, 1.0
im = Image.open(os.path.join(HERE, 'aerial-bpda-west.jpg')).convert('RGB'); im = im.resize((int(im.width * K), int(im.height * K)))
d = ImageDraw.Draw(im, 'RGBA')
P = lambda p: ((p[0] - X0) / RES * K, (p[1] - Z0) / RES * K)
def poly(pts, out, fill=None, w=2): d.polygon([P(p) for p in pts], outline=out, fill=fill, width=w)
def line(pts, col, w=2): d.line([P(p) for p in pts], fill=col, width=w)
def lab(p, s, col=(255, 255, 255)):
    x, y = P(p); d.rectangle([x - 2, y - 7, x + 6 * len(s) + 2, y + 7], fill=(0, 0, 0, 150)); d.text((x, y - 6), s, fill=col)
poly([(135.9, -18.15), (144.0, -22.7), (141.9, -27.25), (133.5, -23.05)], (255, 255, 0), None, 1)
line([(135.9, -18.15), (144.0, -22.7)], (255, 60, 60), 4); lab((136.5, -17.2), 'Mugar wall A-B (BPDA)', (255, 120, 120))
poly(SB['way'], (200, 90, 60), None, 1)
poly(SB['platform'], (240, 240, 240), (240, 240, 240, 70)); lab(SB['platform'][0], 'landing 1.68')
poly(SB['stair'], (255, 255, 255), (255, 255, 255, 90))
for c in SB['cheeks']: poly(c, (230, 200, 150), (230, 200, 150, 120))
st = SB['stair']; lab(((st[2][0] + st[3][0]) / 2, (st[2][1] + st[3][1]) / 2 + 0.5), 'stair 10 risers, rises SSE')
a, b = SB['ramp_dir']; poly(SB['ramp'], (180, 180, 255), (180, 180, 255, 80)); line([a, b], (120, 120, 255), 2); lab(a, 'ramp foot 0.08')
lab(b, 'ramp top 1.68')
poly(SB['lawn'], (90, 200, 90), (90, 200, 90, 90)); line(SB['curb'], (220, 220, 220), 2)
poly(SB['yard'], (40, 40, 40), (60, 60, 60, 90)); line(SB['spear'], (0, 0, 0), 3); lab(SB['yard'][0], 'mech yard, spear fence')
for pt in SB['pits']: poly(pt, (0, 200, 255), (0, 200, 255, 60), 1)
for r in SB['racks']: line(r, (220, 220, 220), 3)
for pl in SB['planters']: poly(pl, (255, 150, 170), (255, 150, 170, 160), 1)
for bn in SB['bins']: x, y = P(bn); d.rectangle([x - 6, y - 4, x + 6, y + 4], fill=(10, 10, 10))
for be in SB['beds']: poly(be, (120, 60, 120), (120, 60, 120, 100), 1)
for k, v in SB['pts'].items():
    x, y = P(v); d.ellipse([x - 4, y - 4, x + 4, y + 4], fill=(255, 0, 255)); lab((v[0] + 0.3, v[1]), k, (255, 200, 255))
for l in SB['lamps'][-2:]: x, y = P(l); d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(255, 220, 0))
cams = json.load(open(os.path.join(HERE, 'plan.json'))).get('cameras', {})
for name, c in cams.items():
    x, z, yaw, hf = c['x'], c['z'], c['yaw'], c['hfov']; R = 16
    pts = [(x, z)]
    for k in range(13):
        a = math.radians(yaw - hf / 2 + hf * k / 12); pts.append((x - math.sin(a) * R, z - math.cos(a) * R))
    d.polygon([P(p) for p in pts], outline=(255, 140, 0), fill=(255, 140, 0, 35))
    lab((x + 0.4, z + 0.4), name, (255, 180, 80))
d.text((8, 8), 'site-st-botolph-way round 3 - west end on BPDA 2023 (PDDL); orange = photo cameras (89/90/91 pose_fit, 87/88 from text)', fill=(255, 255, 255))
im.save(os.path.join(HERE, 'plan-top.png')); print('wrote plan-top.png', im.size)
