#!/usr/bin/env python3
"""Plan sheet for site-hurtig-robinson: BPDA 2023 ortho (PDDL) | same ortho with the modelled plan drawn over it.
Reads sheet.json (written by make_blend.py). Committable: no owner photos, no Esri / Google imagery.
usage: python3 research/buildings/site-hurtig-robinson/plan_sheet.py [out.png]
"""
import importlib.util, json, os, sys
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
spec = importlib.util.spec_from_file_location('pl', os.path.join(REPO, 'tools/photo-locate.py'))
pl = importlib.util.module_from_spec(spec); spec.loader.exec_module(pl)
S = json.load(open(os.path.join(HERE, 'sheet.json')))
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'plan-ortho.png')

CX, CZ, EXT, PPM = 203.0, 24.0, 40.0, 12.0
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
    d.polygon(q, fill=fill)
    d.line(q + [q[0]], fill=line, width=w)


def label(x, z, t, col=(255, 255, 255, 255)):
    px, pz = P(x, z)
    d.text((px, pz), t, fill=col, font=Fs, stroke_width=3, stroke_fill=(0, 0, 0, 255), anchor='mm')


poly(S['area'], None, (255, 230, 0, 255), 3)
for t in S['tents']: poly(t, (255, 255, 255, 70), (255, 60, 60, 255), 3)
poly(S['terrace'], (200, 90, 60, 80), (230, 120, 90, 255), 1)
if 'apron2' in S: poly(S['apron2'], (200, 90, 60, 80), (230, 120, 90, 255), 1)
poly(S['crescent'], (110, 70, 40, 140), (220, 220, 210, 255), 2)
if 'crescent2' in S: poly(S['crescent2'], (110, 70, 40, 140), (220, 220, 210, 255), 2)
for k in ('fan', 'tongue'):
    if k in S: poly(S[k], None, (255, 200, 120, 255), 1)
c, r = S['plaza']['c'], S['plaza']['r']
a, b = P(c[0] - r, c[1] - r), P(c[0] + r, c[1] + r)
d.ellipse([a, b], fill=(160, 160, 160, 90), outline=(0, 255, 120, 255), width=3)
poly(S['steps'], None, (255, 255, 255, 255), 2)
if 'steps2' in S: poly(S['steps2'], None, (255, 255, 255, 255), 2)
poly(S['crossing'], (190, 80, 60, 110), (255, 140, 110, 255), 1)
for bd in S['beds']: poly(bd, (90, 150, 60, 110), (40, 20, 20, 255), 2)
poly(S['landing'], (170, 170, 170, 140), (40, 200, 255, 255), 2)
poly(S['ramp'], (170, 170, 170, 140), (40, 200, 255, 255), 2)
poly(S['hvac'], (240, 240, 240, 200), (40, 40, 40, 255), 1)
poly(S['panels'], (130, 130, 130, 220), (40, 40, 40, 255), 1)
for v in S['vans']: poly(v, (40, 55, 95, 200), (0, 0, 0, 255), 1)
for x, z, sp in S['trees']:   # sp = crown spread (m)
    q = P(x, z); rr = sp / 2 * PPM
    d.ellipse([q[0] - rr, q[1] - rr, q[0] + rr, q[1] + rr], outline=(140, 255, 120, 200), width=1)
    d.ellipse([q[0] - 4, q[1] - 4, q[0] + 4, q[1] + 4], fill=(140, 255, 120, 255), outline=(0, 0, 0, 255))
for x, z in S['pines']:
    q = P(x, z); d.ellipse([q[0] - 5, q[1] - 5, q[0] + 5, q[1] + 5], fill=(20, 120, 40, 255), outline=(255, 255, 255, 255))
for x, z in S['benches']:
    q = P(x, z); d.rectangle([q[0] - 6, q[1] - 2, q[0] + 6, q[1] + 2], fill=(90, 60, 30, 255), outline=(255, 255, 255, 255))
q = P(*S['sign']); d.rectangle([q[0] - 3, q[1] - 10, q[0] + 3, q[1] + 10], fill=(30, 90, 50, 255), outline=(255, 255, 255, 255))
for dd in S.get('drums', [S['drum']]):
    q = P(*dd); d.ellipse([q[0] - 5, q[1] - 5, q[0] + 5, q[1] + 5], fill=(200, 80, 60, 255), outline=(255, 255, 255, 255))
t1, t2 = S['tents']
label(sum(p[0] for p in t1) / 4, sum(p[1] for p in t1) / 4, 'TENT 1 (15 x 10.5 m)')
label(sum(p[0] for p in t2) / 4, sum(p[1] for p in t2) / 4, 'TENT 2 (12 x 10.5 m)')
label(c[0] - 2, c[1] + 1, 'round plaza')
label(193, 15, 'north lane (one-way)')
label(222, 30, 'ramp')
label(226, 12, 'Hurtig beds')
label(214, 4, 'Hurtig lane')

for im, title in ((base, 'BPDA 2023 ortho (PDDL)'), (ov, 'site-hurtig-robinson plan over the BPDA ortho')):
    dd = ImageDraw.Draw(im)
    dd.text((10, 8), title, fill=(255, 255, 255), font=F, stroke_width=3, stroke_fill=(0, 0, 0))
    bar = 10 * PPM
    dd.rectangle([20, N - 30, 20 + bar, N - 24], fill=(255, 255, 255), outline=(0, 0, 0))
    dd.text((20, N - 50), '10 m', fill=(255, 255, 255), font=Fs, stroke_width=3, stroke_fill=(0, 0, 0))
    dd.polygon([(N - 30, 14), (N - 38, 36), (N - 22, 36)], fill=(255, 255, 255), outline=(0, 0, 0))
    dd.text((N - 35, 38), 'N', fill=(255, 255, 255), font=F, stroke_width=3, stroke_fill=(0, 0, 0))
sheet = Image.new('RGB', (2 * N + 10, N), (0, 0, 0))
sheet.paste(base, (0, 0)); sheet.paste(ov, (N + 10, 0))
sheet.save(out)
print('wrote', out)
