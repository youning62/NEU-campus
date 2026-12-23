"""313-315 Huntington Ave: Huntington (street) facade as real geometry, facade campaign 2026-12.
Headless, re-runnable from scratch (opens the .blend of the campaign base commit (JS import + the lead's 1.4 m shop
strip), cuts the old front out, rebuilds it, saves assets/blender/north/313-315-huntington.blend):
  blender -b --python research/buildings/313-315-huntington/facades.py
  blender -b assets/blender/north/313-315-huntington.blend --python tools/blender/blend2glb.py -- assets/glb/north/313-315-huntington.glb
Numbers: research/buildings/313-315-huntington/spec.md (+ "Revision" section; frontal f0_0_964419523137878,
f4_0_4108764616096547, close-ups f0_2_2646988972431086 / f4_2_1783181236104881). Shop strip depth 1.4 m (north lead
2026-12-19). Court walls behind the mouth, party walls, rear and roof stay as imported (court/rear: no imagery)."""
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '303-307-huntington'))
import rowkit as K
from rowkit import Frame, Mat, Builder, wall, reveals, dh_window, door, strip

SLUG = '313-315-huntington'
path = K.open_pristine(SLUG)

brick = Mat('brick_orange_buff', '#bb7d58', 0.88, brick='#b8a28c')
corbel = Mat('brick_corbel_light', '#d6a37c', 0.88)
accent = Mat('brick_dark_accent', '#ad6e50', 0.88)               # soldier heads + parapet panels
panel = soldier = accent
court = brick
stone = Mat('stone_sill_coping', '#d8c3a4', 0.7)
tile = Mat('tile_glazed_cream', '#d9ccb0', 0.35)
fascia = Mat('paint_dark_brown', '#433429', 0.6)                  # sign fascia + residential door
terra = terradk = cart = Mat('terracotta_brown', '#93705c', 0.75)
frame = Mat('paint_frame_white', '#e8e4da', 0.6)
glass = Mat('glass_window', '#5b6873', 0.1, 0.35)
glass_lit = Mat('glassLit_window', '#5e6870', 0.1, 0.35)
blind = Mat('fabric_blind_offwhite', '#d9d4c8', 0.9)
shopf = Mat('metal_storefront_dark', '#2b2724', 0.5, 0.4)
doorm = fascia
ac = Mat('metal_ac_unit', '#c9c6bd', 0.5, 0.2)
roofs = Mat('roof_tar_grey', '#8d8a84', 0.95)
lampg = Mat('lamp_lantern', '#ffd9a0', 0.4, emit='#ffd9a0')
WK = K.Win(frame, glass, glass_lit, stone, lintel=soldier, ac=ac, seed=313, blind=blind, blind_frac=0.45)

A, BE = (119.9, -131.3), (138.9, -141.7)
F = Frame(A, BE)
L = F.len
C1, C2 = 8.14, 12.26                           # light-court mouth
EXT, SHOP = 1.4, 4.85                          # shop strip depth (lead) / top
SILLS, WW, WH = [5.5, 8.6, 11.7, 14.75], 0.85, 1.65
COR, TOP, DECK = 16.6, 18.0, 17.95
BOWS = [(0.35, 7.75, 0.9, 7, [1, 3, 5]), (12.41, 16.21, 1.0, 6, [1, 4])]
FLAT_WIN = [17.95, 20.45]
WCUT = -0.4
acAt = lambda k, y: (k * 7 + round(y * 3)) % 4 == 0

removed = K.cut_old(SLUG, [(F, WCUT)])
print('cut faces', removed, 'hidden undersides', K.strip_hidden_old(SLUG))
B = Builder(SLUG)


def piece(G, wins, k):
    ops = []
    for i, u in enumerate(wins):
        for y in SILLS:
            ops.append(dh_window(B, WK, G, u, y, WW if G.len > 1.2 else 0.8, WH, lintel_h=0.22, lintel_proj=0.015, lintel_ext=0.05,
                                 ac=acAt(k + i, y)))
    wall(B, brick, G, 0, G.len, SHOP, TOP, ops, reveal=brick)


# ------------------------------------------------------------------ the two house fronts (315 W, 313 E) above the shop strip
k = 0
for u0, u1, bows, flats in ((0, C1, [BOWS[0]], []), (C2, L, [BOWS[1]], FLAT_WIN)):
    line = [F.g(u0)]
    u = u0
    for (b0, b1, s, n, wf) in bows:
        if b0 > u + 0.01:
            G = Frame(F.g(u), F.g(b0)); piece(G, [x - u for x in flats if u < x < b0], k); k += 1
            line.append(F.g(b0))
        pts = K.bow_pts(F, b0, b1, 0.0, s, n)
        for j in range(n):
            G = Frame(pts[j], pts[j + 1]); piece(G, [G.len / 2] if j in wf else [], k); k += 1
        line += pts[1:]
        B.face(roofs, [K.blend_pt(x, z, DECK) for x, z in pts], K.Vector((0, 0, 1)))
        m = K.bow_pts(F, b0, b1, 0.0, s, 2)[1]                    # raised parapet block over the bow centre
        mu, mw = F.uw(m)
        Gm = Frame(F.g(mu - 0.6, mw), F.g(mu + 0.6, mw))
        B.box(brick, Gm, 0, 1.2, TOP + 0.2, TOP + 0.45, -0.3, 0.02, 'ftblr')
        B.box(stone, Gm, -0.05, 1.25, TOP + 0.45, TOP + 0.53, -0.33, 0.06, 'ftdlr')
        u = b1
    if u1 > u + 0.01:
        G = Frame(F.g(u), F.g(u1)); piece(G, [x - u for x in flats if u < x < u1], k); k += 1
        line.append(F.g(u1))
    if u0 == C2:
        for x in FLAT_WIN:                                           # raised blocks over 313's flat middle
            Gm = Frame(F.g(x - 0.5), F.g(x + 0.5))
            B.box(brick, Gm, 0, 1.0, TOP + 0.2, TOP + 0.4, -0.3, 0.02, 'ftblr')
            B.box(stone, Gm, -0.05, 1.05, TOP + 0.4, TOP + 0.48, -0.33, 0.06, 'ftdlr')
    K.corbel_crown(B, line, COR, TOP, corbel, stone, brick, DECK, panel=panel)

# court-mouth stubs (cream/orange glazed brick) between the cut and the front, painted corner strips
for uu, sg in ((C1, 1), (C2, -1)):
    G = Frame(F.g(uu, WCUT), F.g(uu, 0.0)) if sg < 0 else Frame(F.g(uu, 0.0), F.g(uu, WCUT))
    B.rect(court, G, 0, G.len, SHOP, TOP + 0.2, 0.0)
cf = K.clip_half([F.g(C1, 0), F.g(C2, 0), F.g(C2, -3), F.g(C1, -3)], F, WCUT)
B.face(roofs, [K.blend_pt(x, z, SHOP) for x, z in cf], K.Vector((0, 0, 1)))

# ------------------------------------------------------------------ one-storey shop strip (shells, no signs), front at EXT
Fx = Frame(F.g(0, EXT), F.g(L, EXT))
ops = []


def shop_win(a, b):
    ops.append(K.storefront(B, Fx, a, b, 0.65, 2.85, glass_lit, shopf, tile, depth=0.15, n=max(1, round((b - a) / 1.6)),
                            transom_y=2.3, riser=0.0))


def shop_door(a, b):
    ops.append({'u0': a, 'u1': b, 'y0': 0.15, 'y1': 2.85, 'depth': 0.6, 'noSill': True})
    B.rect(glass_lit, Fx, a + 0.08, b - 0.08, 0.25, 2.2, -0.58)
    B.box(shopf, Fx, a, b, 2.2, 2.28, -0.6, -0.55, 'ftd')
    B.rect(glass_lit, Fx, a, b, 2.28, 2.85, -0.6)
    for x in (a, (a + b) / 2, b):
        B.box(shopf, Fx, x - 0.04, x + 0.04, 0.15, 2.85, -0.6, -0.55, 'flr')
    B.box(tile, Fx, a, b, 0.0, 0.15, -0.6, 0.0, 't')


shop_win(0.6, 3.6); shop_door(3.8, 5.1); shop_win(5.3, 8.25)          # A - 315 (Boston Shawarma in 2026 imagery)
shop_win(10.3, 13.4); shop_door(13.6, 15.0); shop_win(15.2, 21.1)     # B - 313 (Poke Station)
ops.append(door(B, Fx, 9.25, 0.15, 0.95, 2.6, doorm, doorm, glass, depth=0.3, leaves=1, transom=0.4))   # residential "313"
K.lamp(B, shopf, lampg, Fx, 9.25, 3.0, w=0.0, s=0.7)
wall(B, tile, Fx, 0, L, 0, 2.95, ops, reveal=tile)
for u in [x * 0.6 + 0.3 for x in range(int(L / 0.6))]:                 # tile joints (raised grout lines)
    if not any(o['u0'] - 0.02 < u < o['u1'] + 0.02 and o['y0'] < 1.0 for o in ops):
        B.rect(stone, Fx, u - 0.006, u + 0.006, 0.15, 2.95, 0.004)
B.box(fascia, Fx, 0, L, 2.95, 4.0, -0.01, 0.04, 'ftd')                    # sign band (plain; signs = shop block)
B.box(terra, Fx, 0, L, 4.0, 4.6, -0.01, 0.07, 'f')
u = 0.2
while u < L - 0.2:                                                     # pressed relief panels in the frieze
    B.box(terradk, Fx, u, u + 0.2, 4.15, 4.45, 0.07, 0.1, 'ftdlr')
    u += 0.36
B.box(terradk, Fx, -0.05, L + 0.05, 4.6, 4.72, -0.01, 0.2, 'ftdlr')
B.box(terradk, Fx, -0.05, L + 0.05, 4.72, SHOP, -0.01, 0.3, 'ftdlr')
cu = 9.25                                                              # cartouche over the residential door
B.box(cart, Fx, cu - 0.45, cu + 0.45, 4.15, 5.35, 0.1, 0.32, 'ftdlr')
B.box(cart, Fx, cu - 0.3, cu + 0.3, 4.35, 5.15, 0.32, 0.42, 'ftdlr')
for s in (-1, 1):
    B.box(cart, Fx, min(cu + s * 0.45, cu + s * 0.8), max(cu + s * 0.45, cu + s * 0.8), 4.5, 5.0, 0.1, 0.26, 'ftdlr')
    B.box(cart, Fx, cu + s * 0.8 - 0.1, cu + s * 0.8 + 0.1, 4.6, 5.15, 0.1, 0.3, 'ftdlr')
B.box(cart, Fx, cu - 0.2, cu + 0.2, 5.35, 5.6, 0.12, 0.3, 'ftdlr')
B.box(tile, F, 0.02, L - 0.02, 0, SHOP, 0.0, EXT, 'lr')                 # strip side returns
B.face(roofs, [K.blend_pt(x, z, SHOP - 0.1) for x, z in (F.g(0, WCUT), F.g(L, WCUT), F.g(L, EXT), F.g(0, EXT))], K.Vector((0, 0, 1)))
for uu, ww in ((15.6, 0.7), (17.2, 0.7), (20.3, 0.7), (2.2, 0.6)):        # condensers on the shop roof (f0_0)
    x, z = F.g(uu, ww)
    G = Frame(F.g(uu - 0.45, ww - 0.35), F.g(uu + 0.45, ww - 0.35))
    B.box(ac, G, 0, 0.9, SHOP - 0.1, SHOP + 0.65, 0.0, 0.7, 'ftlrb')

# deck strip + party stubs in the cut zone
deck = K.clip_half([A, BE, (125.2, -166.0), (106.5, -156.8)], F, WCUT)
for a_, b_ in ((0, C1), (C2, L)):
    q = K.clip_half(K.clip_half(deck, Frame(F.g(a_, 0), F.g(a_, -1)), 0.0), Frame(F.g(b_, -1), F.g(b_, 0)), 0.0)
    if len(q) >= 3: B.face(roofs, [K.blend_pt(x, z, DECK) for x, z in q], K.Vector((0, 0, 1)))
K.side_stubs(B, brick, [(115.7, -139.4), A, BE, (125.2, -166.0)], F, WCUT, TOP + 0.2, inset=0.05,
             skip=lambda a, b: abs(a[0] - A[0]) < 0.1 and abs(b[0] - BE[0]) < 0.1)

B.flush()
K.report(SLUG)
K.save(path)
