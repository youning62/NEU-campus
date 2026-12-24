#!/usr/bin/env python3
"""Plan sheet for site-st-botolph-way: BPDA 2023 ortho (PDDL) | the modelled plan over the ortho | game top-down render.
Reads sheet.json (written by make_blend.py). Committable: no owner photos, no Esri / Google imagery.
usage: python3 research/buildings/site-st-botolph-way/plan_sheet.py [game_topdown.png] [out.png]
  game_topdown.png: node tools/shot.mjs <png> "178,300,-49,0,-90,26.27" 11 980 980 --dir=<build>  (same centre / extent)
"""
import importlib.util, json, os, sys
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
spec = importlib.util.spec_from_file_location('pl', os.path.join(REPO, 'tools/photo-locate.py'))
pl = importlib.util.module_from_spec(spec); spec.loader.exec_module(pl)
S = json.load(open(os.path.join(HERE, 'sheet.json')))
game = sys.argv[1] if len(sys.argv) > 1 else None
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, 'plan-ortho.png')

CX, CZ, EXT, PPM = 178.0, -49.0, 70.0, 7.0
base = pl.crop(CX, CZ, EXT, PPM)
N = base.size[0]
P = lambda x, z: ((x - CX + EXT) * PPM, (z - CZ + EXT) * PPM)
try:
    F = ImageFont.truetype('DejaVuSans-Bold.ttf', 15); Fs = ImageFont.truetype('DejaVuSans.ttf', 12)
except OSError:
    F = Fs = ImageFont.load_default()
ov = base.copy()
d = ImageDraw.Draw(ov, 'RGBA')


def poly(p, fill=None, line=(255, 255, 255, 255), w=2):
    q = [P(*c) for c in p]
    if fill: d.polygon(q, fill=fill)
    d.line(q + [q[0]], fill=line, width=w)


def label(x, z, t, col=(255, 255, 255, 255)):
    px, pz = P(x, z)
    d.text((px, pz), t, fill=col, font=Fs, stroke_width=3, stroke_fill=(0, 0, 0, 255), anchor='mm')


for a in S['areas'].values(): poly(a, None, (255, 230, 0, 255), 2)
poly(S['way'], (190, 80, 60, 90), (255, 140, 110, 255), 1)
poly(S['court'], (200, 190, 160, 110), (255, 255, 255, 255), 2)
poly(S['path'], (230, 230, 230, 160), (60, 60, 60, 255), 1)
poly(S['loop'], (40, 40, 40, 150), (255, 255, 255, 255), 1)
poly(S['lane_drive'], (40, 40, 40, 150), (255, 255, 255, 255), 1)
for k in ('ev_sidewalk', 'lane_walk', 'lane_cwalk', 'ev_apron', 'hpad'): poly(S[k], (210, 200, 190, 110), (230, 230, 230, 255), 1)
for k in ('lane_bed', 'lane_planter', 'hedge', 'lawn'): poly(S[k], (90, 150, 60, 120), (30, 60, 20, 255), 2)
for b in S['beds']: poly(b, (90, 150, 60, 120), (30, 60, 20, 255), 2)
for p in S['pits']: poly(p, (20, 20, 60, 170), (120, 160, 255, 255), 1)
poly(S['stair'], (240, 240, 240, 170), (0, 220, 255, 255), 2)
poly(S['platform'], (200, 200, 200, 170), (0, 220, 255, 255), 2)
poly(S['ramp'], (200, 200, 200, 170), (0, 220, 255, 255), 2)
poly(S['yard'], (120, 120, 120, 120), (0, 0, 0, 255), 1)
d.line([P(*c) for c in S['spear']], fill=(0, 0, 0, 255), width=4)
d.line([P(*c) for c in S['fence']], fill=(150, 100, 60, 255), width=4)
poly(S['garage_ramp'], (20, 20, 60, 170), (120, 160, 255, 255), 2)
poly(S['dock'], (90, 90, 90, 150), (20, 20, 20, 255), 1)
for p in S.get('planters', []): poly(p, (220, 160, 140, 230), (60, 30, 20, 255), 1)
for p in S.get('gplanters', []): poly(p, (60, 60, 65, 230), (230, 230, 230, 255), 1)
for x, z, r in S['boulders']:
    q = P(x, z); rr = r * PPM; d.ellipse([q[0] - rr, q[1] - rr, q[0] + rr, q[1] + rr], fill=(160, 150, 135, 230), outline=(0, 0, 0, 255))
for x, z, h in S['trees']:
    q = P(x, z); rr = 0.25 * h * PPM
    d.ellipse([q[0] - rr, q[1] - rr, q[0] + rr, q[1] + rr], outline=(140, 255, 120, 220), width=1)
    d.ellipse([q[0] - 3, q[1] - 3, q[0] + 3, q[1] + 3], fill=(140, 255, 120, 255), outline=(0, 0, 0, 255))
for x, z in S.get('bins', []) + S.get('benches', []) + S.get('lamps', []):
    q = P(x, z); d.rectangle([q[0] - 3, q[1] - 3, q[0] + 3, q[1] + 3], fill=(255, 255, 255, 255), outline=(0, 0, 0, 255))
for a, b in S.get('racks', []): d.line([P(*a), P(*b)], fill=(220, 220, 255, 255), width=2)
for name, (x, z) in S['pts'].items(): label(x, z + 1.5, name)
label(119, -12, 'ramp court'); label(147, -29, 'Mugar stair'); label(161, -16, 'rock garden (Mugar courtyard)')
label(153, -40, 'Hastings pad'); label(178, -57, 'EV drop-off loop'); label(205, -77, 'East Village front')
label(203, -22, 'Forsyth lane'); label(232, -54, 'garage ramp / dock'); label(131, -21, 'mech yard')
panels = [(base, 'BPDA 2023 ortho (PDDL)'), (ov, 'site-st-botolph-way plan over the BPDA ortho')]
if game and os.path.exists(game):
    g = Image.open(game).convert('RGB').resize((N, N))
    panels.append((g, 'game top-down (this build)'))
for im, title in panels:
    dd = ImageDraw.Draw(im)
    dd.text((10, 8), title, fill=(255, 255, 255), font=F, stroke_width=3, stroke_fill=(0, 0, 0))
    bar = 20 * PPM
    dd.rectangle([20, N - 30, 20 + bar, N - 24], fill=(255, 255, 255), outline=(0, 0, 0))
    dd.text((20, N - 50), '20 m', fill=(255, 255, 255), font=Fs, stroke_width=3, stroke_fill=(0, 0, 0))
    dd.polygon([(N - 30, 14), (N - 38, 36), (N - 22, 36)], fill=(255, 255, 255), outline=(0, 0, 0))
    dd.text((N - 35, 38), 'N', fill=(255, 255, 255), font=F, stroke_width=3, stroke_fill=(0, 0, 0))
sheet = Image.new('RGB', (len(panels) * (N + 10) - 10, N), (0, 0, 0))
for i, (im, _) in enumerate(panels): sheet.paste(im, (i * (N + 10), 0))
sheet.save(out)
print('wrote', out)
