"""309A-311 Huntington Ave: Huntington (street) facade as real geometry, facade campaign 2026-12.
Headless, re-runnable from scratch (opens the .blend of the campaign base commit (JS import + the lead's 1.4 m shop
strip), cuts the old front out, rebuilds it, saves assets/blender/north/309-311-huntington.blend):
  blender -b --python research/buildings/309-311-huntington/facades.py
  blender -b assets/blender/north/309-311-huntington.blend --python tools/blender/blend2glb.py -- assets/glb/north/309-311-huntington.glb
Numbers: research/buildings/309-311-huntington/spec.md ("Revisions" section supersedes the tables). Shop strip 1.4 m
(north lead 2026-12-19). The "311-309" address sign is kept from the import. Slot walls behind the cut, party walls,
rear and roofs stay as imported (no imagery of the slot interior / rear)."""
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '303-307-huntington'))
import rowkit as K
from rowkit import Frame, Mat, Builder, wall, dh_window, door, strip

SLUG = '309-311-huntington'
path = K.open_pristine(SLUG)

west = Mat('brick_orange_buff', '#a8704f', 0.88, brick='#aa9480')         # 311 = east half of the 313 twin
westc = Mat('brick_corbel_light', '#d6a37c', 0.88)
accent = Mat('brick_dark_accent', '#ad6e50', 0.88)                       # 311 soldier heads + parapet panels
east = Mat('brick_redbrown', '#8a4c3c', 0.88, brick='#86766a')           # 309A
eastc = east
stone = Mat('stone_sill_coping', '#d8c3a4', 0.7)
tile = Mat('tile_glazed_cream', '#d9ccb0', 0.35)
inlay = Mat('tile_inlay_grey', '#9c978c', 0.4)
fascia = Mat('paint_dark_brown', '#433429', 0.6)
terra = Mat('terracotta_brown', '#93705c', 0.75)
frame = Mat('paint_frame_white', '#e2ded4', 0.6)
glass = Mat('glass_window', '#5b6873', 0.1, 0.35)
glass_lit = Mat('glassLit_window', '#5e6870', 0.1, 0.35)
blind = Mat('fabric_blind_offwhite', '#d9d4c8', 0.9)
shopf = Mat('metal_storefront_dark', '#2b2724', 0.5, 0.4)
galv = Mat('metal_galvanised', '#a9aaa6', 0.4, 0.6)
roofs = Mat('roof_tar_grey', '#8d8a84', 0.95)
WKW = K.Win(frame, glass, glass_lit, stone, lintel=accent, ac=galv, seed=311, blind=blind, blind_frac=0.45)
soldE = accent
WKE = K.Win(frame, glass, glass_lit, stone, lintel=soldE, ac=galv, seed=309, blind=blind, blind_frac=0.45)

A, Bp = (138.9, -141.7), (152.7, -150.2)
WA, EA = (143.6, -144.4), (146.2, -146.6)
F = Frame(A, Bp)
L = F.len
FW, FE = Frame(A, WA), Frame(EA, Bp)
EXT, SHOP, DECK = 1.4, 4.8, 17.95
SILLS, WH = [5.5, 8.6, 11.7, 14.75], 1.65
WCUT = -0.75
RING = [(138.9, -141.7), (125.2, -166.0), (139.3, -174.0), (144.0, -165.7), (146.0, -162.0), (152.7, -150.2), (146.2, -146.6),
        (137.9, -161.4), (135.0, -159.7), (143.6, -144.4), (141.6, -143.3)]

removed = K.cut_old(SLUG, [(F, WCUT)], keep_names=['mat'])
print('cut faces', removed, 'hidden undersides', K.strip_hidden_old(SLUG))
B = Builder(SLUG)


def house(G, segs, brick, corbel, WK, cor, top, acs, panel=None):
    line = []
    for (u0, u1, kind, wins) in segs:
        pts = K.bow_pts(G, u0, u1, 0.0, 1.0, 5) if kind == 'bow' else [G.g(u0), G.g(u1)]
        for i in range(len(pts) - 1):
            S = Frame(pts[i], pts[i + 1])
            us = ([S.len / 2] if i in wins else []) if kind == 'bow' else [u - u0 for u in wins]
            ops = []
            for u in us:
                for y in SILLS:
                    key = i if kind == 'bow' else round(u + u0, 2)
                    ops.append(dh_window(B, WK, S, u, y, 0.8 if kind == 'bow' else 0.85, WH, lintel_h=0.22, lintel_proj=0.015,
                                         lintel_ext=0.05, ac=(u0, key, y) in acs))
            wall(B, brick, S, 0, S.len, SHOP, top, ops, reveal=brick)
            if not line: line.append(pts[i])
            line.append(pts[i + 1])
        if kind == 'bow':
            B.face(roofs, [K.blend_pt(x, z, DECK) for x, z in pts], K.Vector((0, 0, 1)))
    K.corbel_crown(B, line, cor, top, corbel, stone, brick, DECK, panel=panel)


house(FW, [(0, 0.45, 'flat', []), (0.45, 4.95, 'bow', [1, 2, 3]), (4.95, FW.len, 'flat', [])], west, westc, WKW, 16.6, 18.0,
      {(0.45, 1, 14.75)}, panel=accent)
house(FE, [(0, 0.15, 'flat', []), (0.15, 4.35, 'bow', [1, 2, 3]), (4.35, FE.len, 'flat', [5.85])], east, eastc, WKE, 16.75, 18.3,
      {(4.35, 5.85, 5.5)})

# ------------------------------------------------------------------ shop strip front at EXT (shells; signs belong to the shop block)
FS = Frame(F.g(0, EXT), F.g(L, EXT))
ops = []


def shop_glass(u0, u1, y0, y1):
    ops.append(K.storefront(B, FS, u0, u1, y0, y1, glass_lit, shopf, tile, depth=0.16, n=max(1, round((u1 - u0) / 1.6)),
                            transom_y=y1 - 0.59, riser=0.0))


def glass_door(u0, u1, rec):
    ops.append({'u0': u0, 'u1': u1, 'y0': 0.15, 'y1': 2.75, 'depth': rec, 'noSill': True})
    B.rect(glass_lit, FS, u0 + 0.08, u1 - 0.08, 0.25, 2.1, -rec + 0.02)
    B.box(shopf, FS, u0, u1, 2.1, 2.18, -rec, -rec + 0.05, 'ftd')
    B.rect(glass_lit, FS, u0, u1, 2.18, 2.75, -rec)
    for x in (u0 + 0.04, u1 - 0.04):
        B.box(shopf, FS, x - 0.04, x + 0.04, 0.15, 2.75, -rec, -rec + 0.05, 'flr')
    B.box(tile, FS, u0, u1, 0.0, 0.15, -rec, 0.0, 't')


glass_door(0.45, 1.45, 0.3)                                   # Boston Vape & Smoke (2026-11)
shop_glass(1.6, 4.55, 0.6, 3.0)
ops.append(door(B, FS, 6.55, 0.15, 1.3, 2.6, fascia, fascia, glass, depth=1.0, leaves=1, transom=0.45))   # 311-309 residential
B.box(tile, FS, 5.9, 7.2, 0.0, 0.15, -1.0, 0.0, 't')
shop_glass(8.2, 9.8, 0.7, 3.0)                                # Amelia's Cluck & Smash (309)
glass_door(10.3, 11.5, 0.6)
shop_glass(12.2, 15.65, 0.75, 3.0)
wall(B, tile, FS, 0, L, 0, 3.1, ops, reveal=tile)
solid = [(0, 0.45), (1.45, 1.6), (4.55, 5.9), (7.2, 8.2), (9.8, 10.3), (11.5, 12.2), (15.65, L)]
for a, b in solid:                                            # grey square inlays on piers (staggered)
    y, r = 0.45, 0
    while y < 2.9:
        u = a + 0.12 + (r % 2) * 0.3
        while u + 0.26 < b - 0.05:
            B.box(inlay, FS, u, u + 0.26, y, y + 0.26, 0.0, 0.012, 'f'); u += 0.6
        y += 0.62; r += 1
for a, b, y1 in ((1.6, 4.55, 0.6), (8.2, 9.8, 0.7), (12.2, 15.65, 0.75)):
    u = a + 0.2
    while u + 0.26 < b - 0.1:
        B.box(inlay, FS, u, u + 0.26, y1 / 2 - 0.08, y1 / 2 + 0.18, 0.0, 0.012, 'f'); u += 0.6
B.box(tile, FS, 0, L, 3.0, 3.1, 0.0, 0.05, 'ftd')
B.rect(fascia, FS, 0, L, 3.1, 4.05, 0.02)
B.box(terra, FS, 0, L, 4.05, 4.2, 0.0, 0.1, 'ftd')
B.box(terra, FS, 0, L, 4.2, 4.6, 0.0, 0.12, 'f')
u = 0.15
while u < L - 0.2:
    B.box(terra, FS, u, u + 0.16, 4.3, 4.5, 0.12, 0.2, 'ftdlr'); u += 0.4
B.box(terra, FS, 0, L, 4.6, 4.85, 0.0, 0.32, 'ftdlr')
cu = 6.75                                                     # cartouche over the residential entrance
B.box(terra, FS, cu - 0.75, cu + 0.75, 4.85, 5.2, 0.02, 0.26, 'ftlr')
B.box(terra, FS, cu - 0.45, cu + 0.45, 4.95, 5.6, 0.1, 0.3, 'ftlr')
B.box(fascia, FS, cu - 0.22, cu + 0.22, 5.05, 5.45, 0.3, 0.36, 'ftlr')
for s in (-1, 1):
    B.box(terra, FS, cu + s * 0.62 - 0.12, cu + s * 0.62 + 0.12, 4.85, 5.4, 0.05, 0.24, 'ftlr')
Fr = Frame(F.g(L, EXT), F.g(L, 0))                            # east return of the strip (visible against 307)
B.rect(tile, Fr, 0, Fr.len, 0, 4.05, 0.0)
B.box(terra, Fr, 0, Fr.len, 4.05, 4.6, 0.0, 0.12, 'f')
B.box(terra, Fr, -0.32, Fr.len, 4.6, 4.85, 0.0, 0.32, 'ftdlr')
B.face(roofs, [K.blend_pt(x, z, SHOP) for x, z in (F.g(0, WCUT), F.g(L, WCUT), F.g(L, EXT), F.g(0, EXT))], K.Vector((0, 0, 1)))
rot_t = F.t
for uu in (13.4, 15.0):                                       # condensers + kitchen exhaust on the shop roof
    G = Frame(F.g(uu - 0.45, 0.5), F.g(uu + 0.45, 0.5))
    B.box(galv, G, 0, 0.9, SHOP, SHOP + 0.7, 0.0, 0.6, 'ftlrb')
G = Frame(F.g(9.6, 0.7), F.g(10.2, 0.7))
B.box(galv, G, 0, 0.6, SHOP, SHOP + 0.6, 0.0, 0.6, 'ftlrb')
x, z = F.g(9.9, 1.0)
K.column(B, galv, Frame((x - 1, z), (x + 1, z)), 1.0, 0.0, SHOP + 0.6, SHOP + 1.6, r=0.22, seg=8, cap=False, base=False)
x, z = FW.g(FW.len - 0.15, 0.14)                              # galvanised downpipe at the slot corner
K.column(B, galv, Frame((x - 1, z), (x + 1, z)), 1.0, 0.0, SHOP, 18.2, r=0.08, seg=6, cap=False, base=False)

# slot-wall stubs, deck strips, party stubs in the cut zone
def cut_pt(a, b):
    """point of segment a-b on the cut line"""
    t = (WCUT - F.uw(a)[1]) / (F.uw(b)[1] - F.uw(a)[1])
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


S = Frame(WA, cut_pt(WA, (135.0, -159.7)))                    # west slot wall stub, faces E into the slot
B.rect(west, S, 0, S.len, SHOP, 18.0, 0.0)
S = Frame(cut_pt(EA, (137.9, -161.4)), EA)                    # east slot wall stub, faces W into the slot
B.rect(east, S, 0, S.len, SHOP, 18.3, 0.0)
zone = K.clip_half(RING, F, WCUT)
dW = K.clip_half(zone, Frame(WA, (135.0, -159.7)), 0.0, keep_front=False)
dE = K.clip_half(zone, Frame((137.9, -161.4), EA), 0.0, keep_front=False)
for d in (dW, dE):
    if len(d) >= 3: B.face(roofs, [K.blend_pt(x, z, DECK) for x, z in d], K.Vector((0, 0, 1)))
slot = K.clip_half([WA, (135.0, -159.7), (137.9, -161.4), EA], F, WCUT)
if len(slot) >= 3: B.face(roofs, [K.blend_pt(x, z, SHOP) for x, z in slot], K.Vector((0, 0, 1)))
party = east
K.side_stubs(B, party, RING, F, WCUT, 18.5, inset=0.08,
             skip=lambda a, b: (F.uw(a)[1] > WCUT + 0.3 and F.uw(b)[1] > WCUT + 0.3) or
             any(abs(a[0] - p[0]) < 0.1 and abs(a[1] - p[1]) < 0.1 for p in (WA, EA, (135.0, -159.7), (137.9, -161.4))) and
             any(abs(b[0] - p[0]) < 0.1 and abs(b[1] - p[1]) < 0.1 for p in (WA, EA, (135.0, -159.7), (137.9, -161.4))))

B.flush()
K.report(SLUG)
K.save(path)
