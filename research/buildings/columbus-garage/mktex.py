# Generates the walk-route textures (atlas, palette, bridge mesh) for columbus-garage-walk / columbus-garage-bridge.
# Sign texts: only those readable in the owner's photos (garage-7..13).
import json, math, os, sys
from PIL import Image, ImageDraw, ImageFont
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
FB = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'
FS = '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf'
FR = '/usr/share/fonts/opentype/inter/Inter-Medium.otf'
FL = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'
def font(p, s): return ImageFont.truetype(p, s)

W = H = 2048
A = Image.new('RGBA', (W, H), (0, 0, 0, 0))
g = ImageDraw.Draw(A)
R = {}
BLUE = (52, 98, 170, 255); WHITE = (240, 240, 236, 255); YEL = (238, 190, 30, 255); RED = (180, 30, 36, 255)

def text_c(box, s, f, fill, dy=0):
    x0, y0, x1, y1 = box
    l, t, r, b = g.textbbox((0, 0), s, font=f)
    g.text(((x0 + x1 - (r - l)) / 2 - l, (y0 + y1 - (b - t)) / 2 - t + dy), s, font=f, fill=fill)

def fit_font(p, s, maxw, maxh):
    for size in range(int(maxh), 6, -1):
        f = font(p, size); l, t, r, b = g.textbbox((0, 0), s, font=f)
        if r - l <= maxw and b - t <= maxh: return f
    return font(p, 8)

def paw(cx, cy, sc, fill):
    # pad + 4 toes, toes towards +x (walking direction)
    g.ellipse([cx - 0.55 * sc, cy - 0.6 * sc, cx + 0.45 * sc, cy + 0.6 * sc], fill=fill)
    for (dx, dy, r) in [(0.75, -0.75, 0.26), (0.95, -0.25, 0.27), (0.95, 0.25, 0.27), (0.75, 0.75, 0.26)]:
        g.ellipse([cx + dx * sc - r * sc, cy + dy * sc - r * sc, cx + dx * sc + r * sc, cy + dy * sc + r * sc], fill=fill)

# walkway tiles: 1024 px (u) = 4 m along, 512 px (v) = 2 m across; white edge 0.1 m
for name, x0, withpaw in [('walk_paw', 0, True), ('walk_plain', 1024, False)]:
    g.rectangle([x0, 0, x0 + 1023, 511], fill=BLUE)
    for k in range(900):  # worn paint
        import random; random.seed(k * 7 + x0)
        px, py = x0 + random.random() * 1024, 30 + random.random() * 450
        g.rectangle([px, py, px + 3, py + 2], fill=(70, 110, 175, 255) if k % 2 else (44, 86, 156, 255))
    g.rectangle([x0, 0, x0 + 1023, 26], fill=WHITE); g.rectangle([x0, 485, x0 + 1023, 511], fill=WHITE)
    if withpaw: paw(x0 + 512, 256, 70, WHITE)
    R[name] = [x0, 0, 1024, 512]

# accessible symbol square (blue, white wheelchair figure, stylised) 512x512
x0, y0 = 0, 512
g.rectangle([x0, y0, x0 + 511, y0 + 511], fill=BLUE)
cx, cy = x0 + 256, y0 + 256
g.ellipse([cx - 40, cy - 190, cx + 30, cy - 120], fill=WHITE)                    # head
g.line([cx - 10, cy - 105, cx - 25, cy + 20], fill=WHITE, width=44)              # torso
g.line([cx - 25, cy + 20, cx + 90, cy + 20], fill=WHITE, width=40)               # thigh
g.line([cx + 90, cy + 20, cx + 130, cy + 140], fill=WHITE, width=38)             # shin
g.line([cx - 10, cy - 60, cx + 70, cy - 60], fill=WHITE, width=34)               # arm
g.arc([cx - 170, cy - 60, cx + 70, cy + 180], 60, 300, fill=WHITE, width=34)     # wheel
R['ada'] = [x0, y0, 512, 512]

# yellow arrows (transparent): L-shaped double arrow and straight arrow
x0, y0 = 512, 512
def arrow(pts, w, head):
    for a, b in zip(pts, pts[1:]): g.line([a, b], fill=YEL, width=w)
    (ax, ay), (bx, by) = pts[-2], pts[-1]
    ang = math.atan2(by - ay, bx - ax)
    tip = (bx + math.cos(ang) * head, by + math.sin(ang) * head)
    l = (bx + math.cos(ang + 1.9) * head * 0.8, by + math.sin(ang + 1.9) * head * 0.8)
    r = (bx + math.cos(ang - 1.9) * head * 0.8, by + math.sin(ang - 1.9) * head * 0.8)
    g.polygon([tip, l, r], fill=YEL)
arrow([(x0 + 60, y0 + 420), (x0 + 60, y0 + 140)], 46, 70)
arrow([(x0 + 60, y0 + 420), (x0 + 380, y0 + 420)], 46, 70)
R['arrow2'] = [x0, y0, 512, 512]
x0 = 1024
arrow([(x0 + 256, y0 + 480), (x0 + 256, y0 + 120)], 60, 90)
R['arrow1'] = [x0, y0, 512, 512]
# four-point concave star (window graphic)
x0 = 1536
cx, cy, rr = x0 + 256, y0 + 256, 250
pts = []
for i in range(4):
    a0 = i * math.pi / 2
    tip = (cx + math.cos(a0) * rr, cy + math.sin(a0) * rr)
    pts.append(tip)
    # concave arc to next tip: sample a circle centred on the diagonal corner
    a1 = a0 + math.pi / 2
    corner = (cx + (math.cos(a0) + math.cos(a1)) * rr, cy + (math.sin(a0) + math.sin(a1)) * rr)
    for k in range(1, 16):
        t = a0 + math.pi + (k / 16) * (-math.pi / 2)
        t = math.atan2(cy + math.sin(a0) * rr - corner[1], cx + math.cos(a0) * rr - corner[0]) + (k / 16) * (-math.pi / 2) * (1 if True else -1)
        pts.append((corner[0] + math.cos(t) * rr, corner[1] + math.sin(t) * rr))
g.polygon(pts, fill=WHITE)
R['star'] = [x0, y0, 512, 512]

# ---- signs
def panel(box, bg, radius=10):
    g.rounded_rectangle(box, radius=radius, fill=bg)
# CAUTION / PEDESTRIAN WALKWAY (blue, white frame) 768x192
x0, y0 = 0, 1024
panel([x0, y0, x0 + 767, y0 + 191], (22, 72, 160, 255), 6)
g.rectangle([x0 + 8, y0 + 8, x0 + 759, y0 + 183], outline=WHITE, width=5)
text_c((x0 + 20, y0 + 20, x0 + 380, y0 + 172), 'CAUTION', fit_font(FB, 'CAUTION', 340, 90), WHITE)
g.line([x0 + 392, y0 + 30, x0 + 392, y0 + 162], fill=WHITE, width=4)
# walking figure pictogram
fx, fy = x0 + 440, y0 + 40
g.ellipse([fx - 12, fy, fx + 12, fy + 24], fill=WHITE)
g.line([fx, fy + 26, fx - 4, fy + 80], fill=WHITE, width=12); g.line([fx - 4, fy + 80, fx - 24, fy + 120], fill=WHITE, width=10)
g.line([fx - 4, fy + 80, fx + 18, fy + 118], fill=WHITE, width=10); g.line([fx - 20, fy + 50, fx + 20, fy + 44], fill=WHITE, width=9)
text_c((x0 + 480, y0 + 40, x0 + 750, y0 + 96), 'PEDESTRIAN', fit_font(FB, 'PEDESTRIAN', 260, 50), WHITE)
text_c((x0 + 480, y0 + 100, x0 + 750, y0 + 156), 'WALKWAY', fit_font(FB, 'WALKWAY', 260, 50), WHITE)
R['caution'] = [x0, y0, 768, 192]
# Electrical Vehicle Parking -> (green) 768x96
y0 = 1216
panel([x0, y0, x0 + 767, y0 + 95], (24, 120, 70, 255), 6)
f = fit_font(FS, 'Electrical Vehicle Parking', 600, 58)
g.text((x0 + 40, y0 + 18), 'Electrical Vehicle Parking', font=f, fill=WHITE)
arrow_w = [(x0 + 680, y0 + 48), (x0 + 720, y0 + 48)]
g.line(arrow_w, fill=WHITE, width=10); g.polygon([(x0 + 745, y0 + 48), (x0 + 718, y0 + 28), (x0 + 718, y0 + 68)], fill=WHITE)
R['ev'] = [x0, y0, 768, 96]
# Park (up arrow) / Out (right arrow), painted dark on the beam (transparent bg) 512x96 each
DARK = (40, 40, 42, 255)
def circ_arrow(cx, cy, r, ang):
    g.ellipse([cx - r, cy - r, cx + r, cy + r], fill=DARK)
    c, s = math.cos(ang), math.sin(ang)
    P = lambda u, v: (cx + u * c - v * s, cy + u * s + v * c)
    g.line([P(-r * 0.55, 0), P(r * 0.2, 0)], fill=WHITE, width=8)
    g.polygon([P(r * 0.65, 0), P(r * 0.1, -r * 0.45), P(r * 0.1, r * 0.45)], fill=WHITE)
x0, y0 = 768, 1024
circ_arrow(x0 + 50, y0 + 48, 36, -math.pi / 2)
g.text((x0 + 100, y0 + 8), 'Park', font=font(FS, 70), fill=DARK)
R['park'] = [x0, y0, 512, 96]
y0 = 1120
g.text((x0 + 20, y0 + 8), 'Out', font=font(FS, 70), fill=DARK)
circ_arrow(x0 + 190, y0 + 48, 36, 0)
R['out'] = [x0, y0, 512, 96]
# EXIT RIGHT A-frame panel 256x384
x0, y0 = 1280, 1024
panel([x0, y0, x0 + 255, y0 + 383], (196, 36, 40, 255), 8)
g.rectangle([x0 + 10, y0 + 10, x0 + 245, y0 + 373], outline=WHITE, width=4)
text_c((x0, y0 + 40, x0 + 256, y0 + 130), 'EXIT', font(FB, 74), WHITE)
text_c((x0, y0 + 135, x0 + 256, y0 + 225), 'RIGHT', fit_font(FB, 'RIGHT', 220, 74), WHITE)
g.line([(x0 + 50, y0 + 290), (x0 + 170, y0 + 290)], fill=WHITE, width=26)
g.polygon([(x0 + 215, y0 + 290), (x0 + 160, y0 + 245), (x0 + 160, y0 + 335)], fill=WHITE)
R['exit'] = [x0, y0, 256, 384]
# DO NOT ENTER 512x512
x0, y0 = 1536, 1024
g.rounded_rectangle([x0 + 4, y0 + 4, x0 + 507, y0 + 507], radius=20, fill=WHITE)
g.ellipse([x0 + 30, y0 + 30, x0 + 481, y0 + 481], fill=(200, 28, 34, 255))
g.rectangle([x0 + 70, y0 + 215, x0 + 441, y0 + 296], fill=WHITE)
text_c((x0 + 60, y0 + 110, x0 + 452, y0 + 205), 'DO NOT', fit_font(FB, 'DO NOT', 330, 80), WHITE)
text_c((x0 + 60, y0 + 305, x0 + 452, y0 + 400), 'ENTER', fit_font(FB, 'ENTER', 330, 80), WHITE)
R['dne'] = [x0, y0, 512, 512]
# DRY STANDPIPE / CONTROL VALVE 512x256
x0, y0 = 0, 1312
panel([x0, y0, x0 + 511, y0 + 255], (200, 30, 36, 255), 6)
text_c((x0 + 20, y0 + 20, x0 + 492, y0 + 125), 'DRY STANDPIPE', fit_font(FL, 'DRY STANDPIPE', 460, 90), WHITE)
text_c((x0 + 20, y0 + 132, x0 + 492, y0 + 236), 'CONTROL VALVE', fit_font(FL, 'CONTROL VALVE', 460, 90), WHITE)
R['dry'] = [x0, y0, 512, 256]
# yield triangle (no text) 256x256
x0 = 512
g.polygon([(x0 + 8, y0 + 16), (x0 + 248, y0 + 16), (x0 + 128, y0 + 240)], fill=(206, 30, 36, 255))
g.polygon([(x0 + 52, y0 + 40), (x0 + 204, y0 + 40), (x0 + 128, y0 + 182)], fill=WHITE)
R['yield'] = [x0, y0, 256, 256]
# FIRE ALARM panel 384x384
x0 = 768
g.rectangle([x0, y0, x0 + 383, y0 + 383], fill=(176, 28, 34, 255))
g.rectangle([x0 + 26, y0 + 26, x0 + 357, y0 + 290], fill=(236, 236, 230, 255))
for i in range(4):
    for j in range(4):
        g.rectangle([x0 + 40 + i * 80, y0 + 40 + j * 62, x0 + 108 + i * 80, y0 + 90 + j * 62], outline=(120, 120, 120, 255), width=2)
        g.line([x0 + 48 + i * 80, y0 + 60 + j * 62, x0 + 100 + i * 80, y0 + 60 + j * 62], fill=(150, 150, 150, 255), width=3)
g.rectangle([x0 + 60, y0 + 300, x0 + 323, y0 + 360], fill=WHITE)
text_c((x0 + 60, y0 + 300, x0 + 323, y0 + 360), 'FIRE ALARM', fit_font(FL, 'FIRE ALARM', 250, 48), (176, 28, 34, 255))
R['fire'] = [x0, y0, 384, 384]
# YOU MATTER | THERE IS HELP ... MAKE THE CALL 384x256
x0, y0 = 1152, 1408
g.rectangle([x0, y0, x0 + 383, y0 + 255], fill=(246, 246, 244, 255))
g.rectangle([x0, y0 + 20, x0 + 120, y0 + 235], fill=(60, 170, 226, 255))
text_c((x0, y0 + 80, x0 + 120, y0 + 126), 'YOU', fit_font(FR, 'YOU', 100, 36), WHITE)
text_c((x0, y0 + 126, x0 + 120, y0 + 172), 'MATTER', fit_font(FR, 'MATTER', 108, 36), WHITE)
g.text((x0 + 134, y0 + 26), 'THERE IS HELP', font=fit_font(FR, 'THERE IS HELP', 236, 34), fill=(30, 30, 30, 255))
for k in range(4): g.rectangle([x0 + 134, y0 + 80 + k * 22, x0 + 134 + (200 if k % 2 else 230), y0 + 88 + k * 22], fill=(150, 150, 150, 255))   # small print (unreadable)
g.text((x0 + 134, y0 + 186), 'MAKE THE CALL', font=fit_font(FR, 'MAKE THE CALL', 236, 34), fill=(30, 30, 30, 255))
R['help'] = [x0, y0, 384, 256]
# Route to 716 Columbus Place (red) 256x384
x0, y0 = 0, 1568
g.rectangle([x0, y0, x0 + 255, y0 + 383], fill=(178, 24, 40, 255))
g.rectangle([x0 + 8, y0 + 8, x0 + 247, y0 + 375], outline=WHITE, width=3)
for k, s in enumerate(['Route to', '716', 'Columbus', 'Place']):
    g.text((x0 + 26, y0 + 30 + k * 52), s, font=font(FB, 40), fill=WHITE)
R['route'] = [x0, y0, 256, 384]
# 795 512x256 (white, transparent)
x0 = 256
text_c((x0, y0, x0 + 512, y0 + 256), '795', font(FS, 200), WHITE)
R['795'] = [x0, y0, 512, 256]
# LVX VERITAS VIRTVS 768x352
x0, y0 = 768, 1696
for k, s in enumerate(['LVX', 'VERITAS', 'VIRTVS']):
    text_c((x0, y0 + 10 + k * 112, x0 + 768, y0 + 110 + k * 112), s, font(FS, 96), WHITE)
R['lvx'] = [x0, y0, 768, 352]
A.save(os.path.join(OUT, 'cgw_atlas.png'))

# ---- palette 512x512, 8x8 swatches
PAL = ['#9c9a94', '#bdb9b0', '#b8a08c', '#8c7260', '#b8232b', '#8a2a26', '#c6c9cb', '#1c1c1e',
       '#8b9196', '#f0c000', '#1f6fd1', '#ececea', '#a7a49c', '#262d33', '#141414', '#dcdcdc',
       '#9ea3a7', '#1f2124', '#4a4d52', '#741c1f', '#2a426c', '#2f4a3c', '#b6a98d', '#b9b5ac',
       '#a8acaf', '#2b2d30', '#e6e6e2', '#3b7bff', '#efe2bc', '#8f1d1d', '#c8c4bb', '#5d6166',
       '#76756f', '#4a4946']   # 32 concG weathered grey concrete (far stair), 33 nosing line
P = Image.new('RGB', (512, 512), (128, 128, 128))
pg = ImageDraw.Draw(P)
for i, c in enumerate(PAL):
    x, y = (i % 8) * 64, (i // 8) * 64
    pg.rectangle([x, y, x + 63, y + 63], fill=c)
P.save(os.path.join(OUT, 'cgw_palette.png'))

# ---- bridge mesh: galvanised welded wire mesh, tile = 0.6 m, 12 cells
M = Image.new('RGBA', (512, 512), (0, 0, 0, 0))
mg = ImageDraw.Draw(M)
n = 12; cw = 512 / n
for k in range(n):
    x = int(k * cw)
    mg.rectangle([x, 0, x + 9, 511], fill=(176, 180, 182, 255)); mg.rectangle([x + 1, 0, x + 2, 511], fill=(214, 218, 220, 255))
    mg.rectangle([0, x, 511, x + 9], fill=(160, 164, 166, 255)); mg.rectangle([0, x + 1, 511, x + 2], fill=(205, 209, 211, 255))
M.save(os.path.join(OUT, 'cgb_mesh.png'))
json.dump({'atlas': R, 'atlasSize': [W, H], 'palette': PAL}, open(os.path.join(OUT, 'tex.json'), 'w'), indent=1)
print('ok', len(R))
