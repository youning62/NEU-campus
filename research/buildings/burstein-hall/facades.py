"""Burstein Hall (444-452 Huntington Ave at Parker St): headless rebuild of every exterior facade as geometry.

run:  blender -b --python research/buildings/burstein-hall/facades.py
      (writes assets/blender/westvillage/burstein-hall.blend; then export with tools/blender/blend2glb.py)
Measurements: research/buildings/burstein-hall/spec.md + facade-huntington.json + facade-parker.json (metres).
Footprint must match POLY in src/world/b/westvillage/burstein-hall.js.
"""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import facadelib as fl
from facadelib import Geo, F

REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(REPO, 'assets', 'blender', 'westvillage', 'burstein-hall.blend')
HJ = json.load(open(os.path.join(HERE, 'facade-huntington.json')))
PJ = json.load(open(os.path.join(HERE, 'facade-parker.json')))

POLY = [(-309.6, 135.3), (-286.6, 122.6), (-285.3, 123.8), (-301.3, 155.6),
        (-302.9, 151.8), (-308.6, 154.7), (-311.5, 149.0), (-305.0, 145.7)]
ROOF, TOP = 4.4, 4.75
FRIEZE0, CORN0, CORN1, CAP1 = 3.75, 4.3, 4.5, 4.62

fl.reset_scene()
g = Geo(seed=444)
GREY = g.mat('paint_grey_charcoal', '#5c5b57', 0.85)
CREAM = g.mat('paint_cream_masonry', '#c4bdad', 0.85)
BOARD = g.mat('plywood_boards', '#565049', 0.9)
WOOD = g.mat('wood_stained_brown', '#4a3a30', 0.8)
WHITE = g.mat('paint_white', '#dedad2', 0.7)
GLASS = g.mat('glass_dark', '#23292e', 0.12, 0.2)
GLIT = g.mat('glassLit_shopfront', '#3a4248', 0.12, 0.2)
ROOFM = g.mat('roof_membrane', '#5a5a5c', 0.95)
MECH = g.mat('mech_equipment', '#a3a5a6', 0.6, 0.3)


def entablature(f, u0, u1, colour, frieze_out=0.12, ends=(True, True)):
    """frieze 3.75-4.3, cornice 4.3-4.5 (0.35 proud) + cap 4.5-4.62 (0.45), parapet to 4.75; mitred by overlap"""
    e0 = -0.45 if ends[0] else 0.0
    e1 = 0.45 if ends[1] else 0.0
    f.box(colour, u0, u1, FRIEZE0, CORN0, -0.05, frieze_out, skip=('back',))
    f.box(colour, u0 + e0 * 0.78, u1 + e1 * 0.78, CORN0, CORN1, -0.05, 0.35, skip=('back',))
    f.box(colour, u0 + e0, u1 + e1, CORN1, CAP1, -0.05, 0.45, skip=('back',))
    f.box(colour, u0, u1, CAP1, TOP, -0.30, 0.10, skip=('back',))
    f.quad(colour, u0 + 0.3, u1 - 0.3, ROOF, TOP, -0.30, -1)     # parapet inner face


def pilaster(f, c, w, proj, colour, base=(0.45, 0.65, 0.28), cap=(3.55, 3.75, 0.7, 0.3)):
    bh, bw, bp = base
    f.box(colour, c - bw / 2, c + bw / 2, 0, bh, -0.02, bp, skip=('back', 'bot'))
    f.box(colour, c - w / 2, c + w / 2, bh, cap[0], -0.02, proj, skip=('back', 'bot', 'top'))
    f.box(colour, c - cap[2] / 2, c + cap[2] / 2, cap[0], cap[1], -0.02, cap[3], skip=('back',))
    # thin necking mould under the capital
    f.box(colour, c - w / 2 - 0.03, c + w / 2 + 0.03, cap[0] - 0.12, cap[0] - 0.06, -0.02, proj + 0.03, skip=('back',))


def boarded(f, u0, u1, y1=3.75, rec=0.12):
    """bay boarded with dark plywood sheets (1.22 m) behind the opening, battens at the joints"""
    f.wall(BOARD, u0, u1, 0, y1, [], d=-rec)
    for s in [u0, u1]:
        f.squad(CREAM, s, 0, y1, -rec, 0, 1 if s == u0 else -1)
    f.hquad(CREAM, u0, u1, -rec, 0, y1, -1)
    n = max(2, round((u1 - u0) / 1.22))
    for k in range(1, n):
        u = u0 + (u1 - u0) * k / n
        f.box(BOARD, u - 0.04, u + 0.04, 0.05, y1 - 0.05, -rec, -rec + 0.025, skip=('back', 'top', 'bot'))
    f.box(BOARD, u0, u1, 2.4, 2.48, -rec, -rec + 0.025, skip=('back',))


# ------------------------------------------------------------------ Huntington Ave face (u from the W end)
H = F.auto(g, tuple(HJ['a']), tuple(HJ['b']), POLY)
P = HJ['pilasters']
pc = [P['first_centre'] + k * P['pitch'] for k in range(P['count'])]
for c in pc:
    pilaster(H, c, P['w'], P['proj'], CREAM, base=(P['base']['h'], P['base']['w'], P['base']['proj']),
             cap=(P['capital']['z'][0], P['capital']['z'][1], P['capital']['w'], P['capital']['proj']))
# wall plane behind the pilasters: only the strips at the pilaster backs and the bay heads exist
for k in range(len(pc) - 1):
    u0, u1 = pc[k] + P['w'] / 2, pc[k + 1] - P['w'] / 2
    bay = HJ['bays'][k]
    t = bay['type']
    if t == 'boarded':
        boarded(H, u0, u1)
    elif t == 'shopfront':
        # University Pizza: white kick plate, white storefront frames, door, transom bar, blank white fascia
        rec = 0.15
        H.wall(WHITE, u0, u1, 0, FRIEZE0, [dict(u0=u0 + 0.12, u1=u1 - 0.12, y0=bay['kick'], y1=bay['glass_top'], depth=0.10)], d=-rec)
        for s in [u0, u1]:
            H.squad(CREAM, s, 0, FRIEZE0, -rec, 0, 1 if s == u0 else -1)
        H.hquad(CREAM, u0, u1, -rec, 0, FRIEZE0, -1)
        g0, g1 = u0 + 0.12, u1 - 0.12
        d0, d1 = u0 + bay['door'][0], u0 + bay['door'][1]
        H.window(g0, g1, bay['kick'], bay['glass_top'], -rec - 0.10, WHITE, GLIT, fw=0.07, fd=0.08,
                 mull_u=[d0, d1], trans_y=[bay['door_h']], mw=0.07)
        H.box(WHITE, u0, u1, bay['fascia'][0], bay['fascia'][1], -rec, -rec + 0.06, skip=('back',))
        H.box(WHITE, d0 + 0.45, d0 + 0.5, 0.9, 1.1, -rec - 0.10, -rec - 0.05, skip=('back',))   # door pull
    else:
        # former Punter's Pub: brown boarded base, white panel cells with dark (boarded) glass, wood fascia/transom
        rec = 0.12
        base = bay['base']
        row0, row1 = bay['row']
        H.wall(WOOD, u0, u1, 0, FRIEZE0, [], d=-rec)
        for s in [u0, u1]:
            H.squad(CREAM, s, 0, FRIEZE0, -rec, 0, 1 if s == u0 else -1)
        H.hquad(CREAM, u0, u1, -rec, 0, FRIEZE0, -1)
        # vertical wainscot boards on the base
        for k2 in range(int((u1 - u0) / 0.15)):
            u = u0 + 0.075 + k2 * 0.15
            H.box(WOOD, u - 0.012, u + 0.012, 0.05, base - 0.05, -rec, -rec + 0.015, skip=('back', 'top', 'bot'))
        H.box(WOOD, u0, u1, base - 0.06, base, -rec, -rec + 0.07, skip=('back',))      # base cap rail
        cu0 = u0
        if t == 'pub_door':
            dd0, dd1 = u0 + bay['door'][0], u0 + bay['door'][1]
            H.box(WOOD, dd0 - 0.08, dd1 + 0.08, 0, 2.75, -rec, -rec + 0.05, skip=('back', 'bot'))   # door case
            H.box(BOARD, dd0, dd1, 0, 2.65, -rec - 0.05, -rec + 0.03, skip=('back', 'bot'))        # boarded leaf
            cu0 = dd1 + 0.1
        cells = bay['cells']
        cw = (u1 - 0.05 - cu0) / len(cells)
        for i, c in enumerate(cells):
            a, b = cu0 + i * cw, cu0 + (i + 1) * cw
            if c == 'white':
                H.box(WHITE, a + 0.04, b - 0.04, row0 + 0.04, row1 - 0.04, -rec, -rec + 0.03, skip=('back',))
            else:   # boarded window: dark sheet set back in a dark timber surround
                H.box(WOOD, a, b, row0, row1, -rec, -rec + 0.06, skip=('back',))
                H.box(BOARD, a + 0.09, b - 0.09, row0 + 0.09, row1 - 0.09, -rec, -rec + 0.065, skip=('back',))
        # dark timber framing (half-timber look): rails above/below the row, posts between cells
        H.box(WOOD, cu0, u1, row1, row1 + 0.1, -rec, -rec + 0.08, skip=('back',))
        if 'transom' in bay:
            t0, t1 = bay['transom']
            n = bay['transom_panels']
            tw = (u1 - u0 - 0.1) / n
            for i in range(n):
                a = u0 + 0.05 + i * tw
                H.box(WHITE, a + 0.06, a + tw - 0.06, t0 + 0.05, t1 - 0.05, -rec, -rec + 0.03, skip=('back',))
            H.box(WOOD, u0, u1, t1, t1 + 0.1, -rec, -rec + 0.08, skip=('back',))
        else:   # brown wood fascia board 2.8-3.7
            f0, f1 = bay['fascia']
            H.box(WOOD, u0, u1, f0, f1, -rec, -rec + 0.05, skip=('back',))
            for k2 in range(int((u1 - u0) / 0.2)):
                u = u0 + 0.1 + k2 * 0.2
                H.box(WOOD, u - 0.01, u + 0.01, f0, f1, -rec + 0.05, -rec + 0.065, skip=('back', 'top', 'bot'))
# lintel over every bay (bay heads at 3.75 carry the frieze)
entablature(H, 0, H.L, CREAM, ends=(False, True))
# pilaster backs are hidden; close the ends of the wall at the W party wall (Rubenstein covers it)

# ------------------------------------------------------------------ chamfer at the tip (plain grey)
C = F.auto(g, (-286.6, 122.6), (-285.3, 123.8), POLY)
C.wall(GREY, 0, C.L, 0, FRIEZE0, [])
C.box(GREY, -0.05, C.L + 0.05, 0, 0.4, -0.02, 0.08, skip=('back',))
entablature(C, 0, C.L, GREY, ends=(False, False))

# ------------------------------------------------------------------ Parker St face (u from the tip, south)
Pk = F.auto(g, tuple(PJ['a']), tuple(PJ['b']), POLY)
PP = PJ['pilasters']
R = PJ['recess']
DR = PJ['door']
OPS = [(R['u'][0], R['u'][1], R['z'][1]), (DR['u'][0], DR['u'][1], DR['h'])]     # openings: (u0, u1, head)
Pk.wall(GREY, 0, Pk.L, 0, FRIEZE0, [dict(u0=R['u'][0], u1=R['u'][1], y0=R['z'][0] + 0.001, y1=R['z'][1], depth=R['depth']),
                                    dict(u0=DR['u'][0], u1=DR['u'][1], y0=0.001, y1=DR['h'], depth=DR['rec'])])
Pk.quad(GREY, R['u'][0], R['u'][1], 0, R['z'][1], -R['depth'])        # infilled back of the former opening
# service door: dark steel double leaf in the opening, white sign panel above (sign text not legible -> blank)
mid = (DR['u'][0] + DR['u'][1]) / 2
for (a0, a1) in [(DR['u'][0], mid), (mid, DR['u'][1])]:
    Pk.box(BOARD, a0 + 0.03, a1 - 0.03, 0, DR['h'] - 0.05, -DR['rec'], -DR['rec'] + 0.04, skip=('back', 'bot'))
Pk.box(WHITE, DR['sign']['u'][0], DR['sign']['u'][1], DR['sign']['y'][0], DR['sign']['y'][1], 0, 0.04, skip=('back',))
# wall louvre (N part of the face)
LV = PJ['louvre']
Pk.box(MECH, LV['u'][0], LV['u'][1], LV['y'][0], LV['y'][1], -0.02, 0.05, skip=('back',))
for k in range(5):
    y = LV['y'][0] + 0.06 + k * (LV['y'][1] - LV['y'][0] - 0.1) / 5
    Pk.box(MECH, LV['u'][0] + 0.03, LV['u'][1] - 0.03, y, y + 0.03, 0.05, 0.08, skip=('back',))
for c in PP['u']:
    c = min(max(c, PP['w'] / 2), Pk.L - PP['w'] / 2)
    pilaster(Pk, c, PP['w'], PP['proj'], GREY, base=(0.4, 0.7, 0.25), cap=(3.45, 3.6, 0.72, 0.27))
M = PJ['panel_mouldings']
mw, mp = M['w'], M['proj']
edges = [min(max(c, PP['w'] / 2), Pk.L - PP['w'] / 2) for c in PP['u']]


def cut(segs, y):
    """split a horizontal moulding run around the openings it crosses"""
    for (o0, o1, oh) in OPS:
        if y < oh + 0.1:
            nxt = []
            for (s0, s1) in segs:
                if o1 + 0.15 <= s0 or o0 - 0.15 >= s1:
                    nxt.append((s0, s1))
                else:
                    nxt += [(s0, o0 - 0.15), (o1 + 0.15, s1)]
            segs = nxt
    return [(a, b) for (a, b) in segs if b - a > 0.1]


for k in range(len(edges) - 1):
    a, b = edges[k] + PP['w'] / 2 + 0.25, edges[k + 1] - PP['w'] / 2 - 0.25
    if b - a < 0.6:
        continue
    grid = a < R['u'][0] < b
    hl = M['h_lines'] if grid else [M['h_lines'][0], M['h_lines'][-1]]
    for y in hl:
        for (s0, s1) in cut([(a, b)], y):
            Pk.box(GREY, s0, s1, y - mw / 2, y + mw / 2, 0, mp, skip=('back',))
    vs = [a, b]
    if grid:
        n = round((b - a) / M['v_pitch'])
        vs = [a + (b - a) * i / n for i in range(n + 1)]
    for u in vs:
        hit = [o for o in OPS if o[0] - 0.2 < u < o[1] + 0.2]
        y0 = (hit[0][2] + 0.15) if hit else hl[0]
        if y0 < hl[-1]:
            Pk.box(GREY, u - mw / 2, u + mw / 2, y0, hl[-1], 0, mp, skip=('back', 'top', 'bot'))
# heads: a lintel band over the former opening and over the door
for (o0, o1, oh) in OPS:
    Pk.box(GREY, o0 - 0.12, o1 + 0.12, oh, oh + 0.12, 0, 0.04, skip=('back',))
entablature(Pk, 0, Pk.L, GREY, ends=(False, False))

# ------------------------------------------------------------------ roof
g.prism(ROOFM, POLY, ROOF - 0.02, ROOF, top=True, sides=False)
# packaged rooftop unit (BPDA ortho) + two vents
cx, cz = -296.0, 136.0
g.prism(MECH, [(cx - 1.5, cz - 1.1), (cx + 1.5, cz - 1.1), (cx + 1.5, cz + 1.1), (cx - 1.5, cz + 1.1)], ROOF, ROOF + 1.3)
g.prism(MECH, [(cx - 1.55, cz - 1.15), (cx + 1.55, cz - 1.15), (cx + 1.55, cz + 1.15), (cx - 1.55, cz + 1.15)], ROOF, ROOF + 0.15)
g.cylinder(MECH, -300.5, 141.5, 0.25, ROOF, ROOF + 0.7, n=8)
g.cylinder(MECH, -292.0, 133.0, 0.2, ROOF, ROOF + 0.6, n=8)

# Round 2: the solved poses (match/f1_0s.json Parker, match/f2_2.json Huntington) put the parapet top at ~4.3-4.4 m,
# not BPDA's 4.75 (which includes the roof unit). All the JSON heights are scaled together to a 4.40 m parapet.
SY = 4.40 / TOP
g.verts = [(x, y, z * SY) for (x, y, z) in g.verts]
ob, used = g.build('burstein_hall')
ob = fl.join_and_save([ob], 'burstein_hall', OUT)
tris, mats = fl.stats(ob)
print('BURSTEIN tris', tris, 'materials', mats)
