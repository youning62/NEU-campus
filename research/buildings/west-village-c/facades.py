"""West Village C (480 Parker St, OSM w29621703): every exterior facade as real modelled geometry.
Headless, re-runnable (rebuilds the whole .blend from scratch):
  blender -b assets/blender/westvillage/west-village-c.blend --python research/buildings/west-village-c/facades.py
  blender -b assets/blender/westvillage/west-village-c.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/west-village-c.glb
Numbers: spec.md (Mapillary f6_0 rectification scaled to BPDA 19.0 m, f0_2 tip tower, f4_3 / f5 west corner, Commons
quad photo; BPDA BOS-3O828-9M0Z6-YLTSY heights; BPDA 2023 ortho for the roof). Uses the shared kit
research/buildings/west-village-b/wvgeom.py. Game coords (x east, z south, y up)."""
import bpy, os, sys, json, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'west-village-b'))
import importlib, wvgeom
importlib.reload(wvgeom)
from wvgeom import (Geo, Edge, Run, edge_out, edge_away, chords, nearest_idx, path_between, offset_poly, pip,
                    window, storefront, curtain, stripe_image, clear_scene, text_mesh)

REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OSM = json.load(open(os.path.join(REPO, 'src', 'data', 'osm.json')))
P = [tuple(p) for p in next(b for b in OSM['buildings'] if b['id'] == 'w29621703')['p']]

# ------------------------------------------------------------------ vertical rhythm (spec.md)
G, FH = 4.3, 3.45
Y = lambda f: 0.0 if f <= 0 else G + (f - 1) * FH
T5, T6, T7 = Y(5), Y(6), Y(7)                     # 18.1 / 21.55 / 25.0
SW_COPE, MANS, SPINE, TIP_TOP = 19.0, 22.5, 25.5, 25.5
COPE6, EAVE6, TOW_TOP, SCREEN_TOP, CANOPY_Y = 22.2, 22.5, 25.5, 28.0, 8.2
SW_SET = 2.5

TIP, WC, NWQ, CW, CE = (-266.3, 343.2), (-304.8, 322.7), (-296.7, 307.7), (-292.1, 310.1), (-275.3, 306.2)
NEI, NEO, E2 = (-267.9, 290.2), (-249.2, 292.8), (-262.4, 335.9)
TQ, TE = (-270.93, 296.73), (-254.34, 303.97)
T1, T2, T3 = (-272.04, 340.14), (-262.35, 332.5), (-268.3, 333.1)
SPINE_P = [(-285.7, 315.8), (-281.2, 315.4), (-276.9, 313.5), (-273.8, 311.2), (-271.6, 308.0), (-255.6, 303.6),
           (-260.3, 314.1), (-262.4, 319.3), (-264.0, 332.4), (-268.4, 333.0), (-281.7, 326.7)]

clear_scene()
g = Geo('wvc')
# ------------------------------------------------------------------ materials
# round-2 review: lighter (Commons quad photo in shade/sun ~#c48a6e / #d39a7c; same cast stone as WV B)
stone_img = stripe_image('wvc_castStone_courses', '#c88b6f', '#b5785e', 0.45, 2.7, vjoint=1.5, seed=11)
g.mat('castStone_salmon', '#c88b6f', rough=0.86, tile=2.7, image=stone_img)
g.mat('precast_grey', '#c9c5bb', rough=0.8)                 # window surrounds, bay fins
g.mat('precast_trim', '#e4dfd4', rough=0.75)                # coping, sills, ledges
g.mat('frame_white', '#ecebe5', rough=0.5)
GN = {'day': ['#9fb4c8', 0.05], 'night': ['#16202a', 0.02], 't0': 0, 't1': 1}
LN = {'day': ['#9fb4c8', 0.05], 'night': ['#ffd49a', 0.95], 't0': 0, 't1': 1}
g.mat('glass_window', '#55697a', rough=0.1, metal=0.2, night=GN)
g.mat('glassLit_window', '#55697a', rough=0.1, metal=0.2, night=LN)
g.mat('metal_frame_dark', '#3a4046', rough=0.5, metal=0.5)  # storefront / tower mullions (dark)
g.mat('metal_eave_darkbrown', '#57504b', rough=0.6, metal=0.3)
g.mat('roof_membrane', '#4b4a47', rough=0.95)
g.mat('alu_silver', '#c9cdce', rough=0.4, metal=0.6)
g.mat('glass_towerLight', '#8ea8b6', rough=0.06, metal=0.55, night={'day': ['#c3d3dc', 0.14], 'night': ['#ffd9a6', 0.45], 't0': 0, 't1': 1})   # round-2 review: light reflective tower glass (photo)
g.mat('door_maroon', '#8a4a48', rough=0.55, metal=0.2)
g.mat('mech_light', '#d6d8d5', rough=0.7, metal=0.1)
g.mat('lamp_warm', '#fff1d6', rough=0.5, emission='#ffe2a8')

STONE, SURR, TRIM, FRAME, CAP, ROOFM, ALU, DARK = ('castStone_salmon', 'precast_grey', 'precast_trim', 'frame_white',
                                                   'metal_eave_darkbrown', 'roof_membrane', 'alu_silver', 'metal_frame_dark')
WST = dict(surr=SURR, sw=0.13, sproj=0.05, depth=0.14, frame=FRAME, fw=0.06, fd=0.06, glass='glass_window',
           glassLit='glassLit_window', litp=0.32, mv=[0.5], mh=[0.62], mw=0.05, sill=dict(m=TRIM, h=0.1, proj=0.1, ext=0.12))
# window types: (clear w, clear h, sill above floor (clear), style)
W1 = (1.29, 1.74, 0.81, WST)
W2 = (1.84, 1.74, 0.81, WST)
W3 = (2.39, 1.74, 0.81, dict(WST, mv=[1 / 3, 2 / 3]))
WG = (1.34, 2.24, 1.13, dict(WST, mh=[0.5], toppanel=0.77, litp=0.4))
WB3 = (2.94, 2.24, 0.63, dict(WST, sw=0.08, depth=0.08, mv=[1 / 3, 2 / 3], mh=[0.3], sill=None))
SF = dict(rev=DARK, depth=0.15, frame=DARK, fw=0.07, fd=0.08, glass='glass_window', glassLit='glassLit_window', litp=0, mw=0.08)
CB = dict(keep_mullions=True, rev=STONE, depth=0.06, frame=FRAME, fw=0.07, fd=0.07, glass='glass_window', glassLit='glassLit_window', litp=0.4, mw=0.07)
PRIV = dict(glass='glass_window', mull=DARK, spandrel=DARK, litp=0)

# ------------------------------------------------------------------ wall accumulation: spans + holes per edge
WALLS = {}


def span(e, u0, u1, y0, y1, m=STONE):
    if u1 - u0 > 1e-3 and y1 - y0 > 1e-3:
        WALLS.setdefault(id(e), [e, [], []])[1].append((u0, u1, y0, y1, m))


def hole(e, h):
    WALLS.setdefault(id(e), [e, [], []])[2].append(h)


def flush_walls():
    for e, spans, holes in WALLS.values():
        for (u0, u1, y0, y1, m) in spans:
            g.wall(m, e, u0, u1, y0, y1, holes)


def win(e, uc, f, w):
    cw, ch, sill, st = w
    y0 = Y(f) + sill
    h = window(g, e, uc, y0, cw, ch, st)
    if st.get('toppanel'):            # pale panel in the top of the ground windows (f6_0)
        yp = y0 + ch * st['toppanel']
        g.quad(SURR, e, uc - cw / 2 + 0.06, uc + cw / 2 - 0.06, yp, y0 + ch - 0.06, -st['depth'] + 0.01)
    hole(e, h)


def strip(e, u0, u1, f0, f1, win_of, du=0.0):
    for f in range(f0, f1):
        span(e, u0, u1, Y(f), Y(f + 1))
        w = win_of(f)
        if w: win(e, (u0 + u1) / 2 + du, f, w)


def columns(e, u0, u1, nf, cols, f0=0):
    for i, c in enumerate(cols):
        a = u0 if i == 0 else (cols[i - 1]['u'] + c['u']) / 2
        b = u1 if i == len(cols) - 1 else (c['u'] + cols[i + 1]['u']) / 2
        strip(e, a, b, c.get('f0', f0), c.get('nf', nf), c['win'], c['u'] - (a + b) / 2)


def top(e, u0, u1, y_wall, y_cope, eave=True):
    if y_cope - 0.1 > y_wall: span(e, u0, u1, y_wall, y_cope - 0.1)
    g.box(TRIM, e, u0 - 0.03, u1 + 0.03, y_cope - 0.1, y_cope + 0.02, -0.3, 0.1, 'fltrd')
    if eave: g.box(CAP, e, u0 - 0.05, u1 + 0.05, y_cope + 0.02, y_cope + 0.3, -0.35, 0.18, 'fltrd')


def bands(e, u0, u1, f0, f1):
    """glazed corner bands: glass ribbon per floor, stone spandrels, light ledge under each band"""
    n = max(1, round((u1 - u0) / 1.35))
    for f in range(f0, f1):
        ya, yb = Y(f) + 0.85, Y(f + 1) - 0.3
        span(e, u0, u1, Y(f), Y(f + 1))
        hole(e, storefront(g, e, u0 + 0.02, u1 - 0.02, ya, yb, CB, mod=(u1 - u0) / n, mh=[ya + (yb - ya) * 0.22]))
        g.box(TRIM, e, u0, u1, ya - 0.12, ya, -0.06, 0.16, 'fltrd')


def shopfront(e, u0, u1, mod=1.3, mh=(2.8,), y0=0.35, y1=3.75):
    """ground storefront: dark private glass, dark mullions, light base course, alu band"""
    g.box(TRIM, e, u0, u1, 0, y0, 0, 0.04, 'ft')
    hole(e, storefront(g, e, u0, u1, y0, y1, SF, mod=mod, mh=list(mh)))
    g.box(ALU, e, u0, u1, y1, y1 + 0.12, -0.05, 0.08, 'ftd')
    span(e, u0, u1, y1 + 0.12, G)


LAMPS = []


def recess(e, uc, w, h, d, wall_m, y_top=None, door_w=1.8):
    """recessed entrance: jambs + soffit in wall_m, glazed door pair at the back, downlight"""
    u0, u1 = uc - w / 2, uc + w / 2
    g.reveal(wall_m, e, u0, u1, 0.0, h, -d, 0.0, bottom=False)
    storefront(g, e.sub(0, e.len, -d), u0, u1, 0.0, h, dict(SF, depth=0.0), mod=w, mh=[h - 0.6], doors=[(uc, door_w, h - 0.6)])
    g.box('lamp_warm', e, uc - 0.2, uc + 0.2, h - 0.06, h - 0.01, -d / 2 - 0.2, -d / 2 + 0.2, 'd')
    hole(e, (u0, u1, 0.0, h))
    if y_top is not None: span(e, u0, u1, h, y_top, wall_m)


TOWER = dict(PRIV, glass='glass_towerLight', mull=ALU)      # Commons photo: light glass, silver-grey mullions


def glass_run(e, u0, u1, y0, y1, mod, rows=(), floors=None):
    curtain(g, e, u0, u1, y0, y1, TOWER, mod=mod, rows=list(rows), mw=0.12, mproj=0.1, floors=floors)


# ================================================================ SW FACE (Ruggles St; f6_0 rectified)
sw = edge_out(WC, TIP, P)                                    # a = west corner
U_TIP, U_BLK = 37.1, 4.85
c = lambda u, upper, f0=0: dict(u=u, win=(lambda f: WG if f == 0 else upper(f)), f0=f0)
strip(sw, 0, U_BLK, 0, 1, lambda f: WG, 0.4)
bands(sw, 0, 4.7, 1, 5)
span(sw, 4.7, U_BLK, Y(1), Y(5)); span(sw, 0, U_BLK, Y(5), T6)
columns(sw, U_BLK, 12.8, 5, [c(6.7, lambda f: W1), c(10.7, lambda f: W1)])
strip(sw, 12.8, 16.9, 0, 2, lambda f: WG if f == 0 else W1)
# tall glazed bay u 12.9-16.8 over floors 3-5: grey precast surround 0.25, gridded glazing
span(sw, 12.8, 16.9, Y(2), T5)
hole(sw, window(g, sw, 14.85, Y(2) + 0.4, 3.5, 9.1, dict(WST, sw=0.25, sproj=0.08, depth=0.16, mv=[0.25, 0.5, 0.75],
                                                             mh=[k / 8 for k in range(1, 8)], litp=0.25, keep_grid=True, sill=dict(m=TRIM, h=0.1, proj=0.12, ext=0.05))))
columns(sw, 16.9, U_TIP, 5, [c(18.9, lambda f: W2), c(22.9, lambda f: W2), c(26.8, lambda f: W2), c(30.7, lambda f: W3), c(34.5, lambda f: W3)])
top(sw, 0, U_BLK, T6, COPE6)
top(sw, U_BLK, U_TIP, T5, SW_COPE, eave=False)
# mansard 19.0 -> 22.5, set back 2.5 m (dark), end wall of the raised corner block
yA = SW_COPE + 0.02
pA0, pA1, pB0, pB1 = sw.xz(U_BLK, -0.25), sw.xz(U_TIP, -0.25), sw.xz(U_BLK, -SW_SET), sw.xz(U_TIP, -SW_SET)
g.face(ROOFM, [(pA0[0], yA, pA0[1]), (pA1[0], yA, pA1[1]), (pB1[0], MANS, pB1[1]), (pB0[0], MANS, pB0[1])],
       [sw.n[0], 0.8, sw.n[1]])
ew = edge_away(sw.xz(U_BLK, 0), sw.xz(U_BLK, -SW_SET), sw.xz(U_BLK - 1, -1))
span(ew, 0, SW_SET, T5, COPE6 - 0.1)
g.box(TRIM, ew, -0.03, SW_SET, COPE6 - 0.1, COPE6 + 0.02, 0, 0.1, 'fltr')
g.flat(ROOFM, [sw.xz(0, 0), sw.xz(U_BLK, 0), sw.xz(U_BLK, -SW_SET), sw.xz(0, -SW_SET)], COPE6 - 0.05)
# south tip tower on the SW face: wide window column + glazed corner bands; ground storefront
columns(sw, U_TIP, 39.6, 7, [c(38.3, lambda f: W2)])
bands(sw, 39.6, sw.len, 1, 7)
shopfront(sw, 39.6, sw.len)
top(sw, U_TIP, sw.len, T7, TIP_TOP)

# ================================================================ SE FACE (tip, 8.3 m; f0_2 / f1_0)
se = edge_out(TIP, E2, P)
bands(se, 0, 5.5, 1, 7)
shopfront(se, 0, 5.5)
strip(se, 5.5, se.len, 1, 7, lambda f: W1, 0.15)
span(se, 5.5, se.len, 0, G)
# grey louvred service door + wall lamp
hole(se, (6.2, 7.7, 0, 3.2))
g.reveal(STONE, se, 6.2, 7.7, 0, 3.2, -0.15, 0.0, bottom=False)
g.quad(ALU, se, 6.2, 7.7, 0, 3.2, -0.15)
for k in range(8):
    y = 2.45 + k * 0.09
    g.box(DARK, se, 6.3, 7.6, y, y + 0.03, -0.15, -0.08, 'ftd')
LAMPS.append((se, 5.9, 2.9, 0.16))
top(se, 0, se.len, T7, TIP_TOP)

# ================================================================ E FACE (Field St footway: no imagery -> inferred grid)
east = Run(path_between(P, nearest_idx(P, E2), nearest_idx(P, NEO), nearest_idx(P, WC)))
sTip, sTow = east.s_of(T2), east.len - 12.3
for e in chords(east, 0, sTip, 3.4, P):
    strip(e, 0, e.len, 0, 7, lambda f: WG if f == 0 else W1); top(e, 0, e.len, T7, TIP_TOP)
for e in chords(east, sTip, sTow, 3.0, P):
    strip(e, 0, e.len, 0, 6, lambda f: WG if f == 0 else W1); top(e, 0, e.len, T6, COPE6)

# ================================================================ NE GLASS TOWER (Commons photo; Esri)
TW = [NEI, NEO, TE, TQ]
tq, tn, te, ti = edge_away(NEI, TQ, TE), edge_away(NEO, NEI, TE), edge_away(TE, NEO, TQ), edge_away(TQ, TE, NEO)
tHs = [y for f in range(1, 6) for y in (Y(f) + 1.15, Y(f) + 2.3, Y(f + 1))]
FRIT = dict(glass='glass_towerLight', mull=ALU, spandrel=ALU, litp=0)
for e in (tq, tn, te):
    glass_run(e, 0, e.len, G, Y(6), 1.5, [y for y in tHs if y < Y(6) - 0.1], floors=[Y(f) for f in range(8)])
    curtain(g, e, 0, e.len, Y(6), TOW_TOP, FRIT, mod=1.5, rows=[Y(6) + 3.95 * 0.5], mw=0.08, mproj=0.08)
    g.box(CAP, e, -0.04, e.len + 0.04, Y(6) - 0.08, Y(6) + 0.06, -0.1, 0.12, 'fltrd')
glass_run(tn, 0, tn.len, 0, G, 1.35, [2.6]); glass_run(te, 0, te.len, 0, G, 1.35, [2.6])
uDoor = 3.1                       # round 2: from the solved Commons pose (door spans u 2.2-4.0)
glass_run(tq, 0, uDoor - 1.15, 0, G, 1.25, [2.6]); glass_run(tq, uDoor + 1.15, tq.len, 0, G, 1.25, [2.6])
glass_run(tq, uDoor - 1.15, uDoor + 1.15, 3.15, G, 2.3, [])
recess(tq, uDoor, 2.0, 3.0, 0.9, ALU)
g.box(ALU, tq, uDoor - 1.15, uDoor - 1.0, 0, 3.15, 0, 0.1); g.box(ALU, tq, uDoor + 1.0, uDoor + 1.15, 0, 3.15, 0, 0.1)
g.box(ALU, tq, uDoor - 1.15, uDoor + 1.15, 3.0, 3.15, 0, 0.1)
# signage: white "C" on a dark square right of the door, plaque "480 Parker Street Rear" (Commons photo)
# photo (solved pose): "C" LEFT of the door at u 1.25, plaque right of it at u 5.9
g.box(DARK, tq, 0.98, 1.52, 1.95, 2.5, 0.1, 0.14)
text_mesh(g, FRAME, 'C', tq, 1.25, 2.05, 0.36, v=0.14)
g.box(DARK, tq, 5.4, 6.4, 2.05, 2.4, 0.1, 0.12)
text_mesh(g, FRAME, '480 Parker', tq, 5.9, 2.25, 0.08, v=0.12, extrude=0.003)
text_mesh(g, FRAME, 'Street Rear', tq, 5.9, 2.11, 0.08, v=0.12, extrude=0.003)
curtain(g, ti, 0, ti.len, COPE6 - 0.6, TOW_TOP, FRIT, mod=1.5, rows=[], mw=0.08, mproj=0.08)
for e in (tq, tn, te, ti):
    curtain(g, e, 0, e.len, TOW_TOP, SCREEN_TOP, FRIT, mod=1.7, rows=[], mw=0.1, mproj=0.1)
    g.quad(ROOFM, e, 0, e.len, TOW_TOP, SCREEN_TOP, -0.8)
    g.box('mech_light', e, -0.06, e.len + 0.06, TOW_TOP - 0.15, TOW_TOP + 0.1, -0.2, 0.12, 'fltrd')
    g.box('mech_light', e, -0.06, e.len + 0.06, SCREEN_TOP - 0.18, SCREEN_TOP, -0.25, 0.1, 'fltrd')
g.flat(ROOFM, TW, TOW_TOP)
ang = math.atan2(tn.t[1], tn.t[0])
g.gbox('mech_light', -259.5, 296.5, 3.2, 2.2, TOW_TOP, TOW_TOP + 1.6, ang)
g.gbox('mech_light', -264.5, 296.0, 2.0, 1.6, TOW_TOP, TOW_TOP + 1.2, ang)
# canopy 8.2-8.5 m wrapping the NW corner (BPDA 8.5 m block)
D = 2.3
can = [tq.xz(5.6, 0), tq.xz(5.6, D), tq.xz(-D, D), tn.xz(tn.len + D, D), tn.xz(tn.len - 7.5, D), tn.xz(tn.len - 7.5, 0), NEI]
g.prism(CAP, can, CANOPY_Y, CANOPY_Y + 0.3, top=True, bottom=True)
for u in (1.2, 3.2, 5.0): LAMPS.append((tq, u, CANOPY_Y - 0.06, 0.45, 1.2))
for u in (2.0, 4.5, 7.0): LAMPS.append((tn, tn.len - u, CANOPY_Y - 0.06, 0.45, 1.2))

# ================================================================ QUAD FACADE (Commons photo)
quad = Run(path_between(P, nearest_idx(P, NEI), nearest_idx(P, NWQ), nearest_idx(P, TIP)))
sT, sCE, sCW, L = quad.s_of(TQ), quad.s_of(CE), quad.s_of(CW), quad.len
sDoor, sSF1, sBay = (sCE + sCW) / 2 - 1.5, L - 6.6, L - 2.7


def upper(e):
    strip(e, 0, e.len, 1, 6, lambda f: W1); top(e, 0, e.len, T6, COPE6)


for e in chords(quad, sT, sT + 2.2, 2.2, P):
    span(e, 0, e.len, 0, G); upper(e); LAMPS.append((e, e.len / 2, 3.0, 0.16))
for e in chords(quad, sT + 2.2, sDoor - 1.2, 2.9, P):
    shopfront(e, 0, e.len, mod=1.25, mh=(2.75,), y0=0.3, y1=3.7); upper(e)
e = edge_out(quad.at(sDoor - 1.2), quad.at(sDoor + 1.2), P)
span(e, 0, 0.2, 0, G); span(e, e.len - 0.2, e.len, 0, G)
recess(e, e.len / 2, 2.0, 3.0, 1.2, TRIM, y_top=G)
upper(e)
for e in chords(quad, sDoor + 1.2, sSF1, 2.9, P):
    shopfront(e, 0, e.len, mod=1.25, mh=(2.75,), y0=0.3, y1=3.7); upper(e)
for i, e in enumerate(chords(quad, sSF1, sBay - 1.7, 2.9, P)):
    if i == 0:      # maroon door + hood + lamp
        u0 = (e.len - 1.4) / 2
        span(e, 0, e.len, 0, G); hole(e, (u0, u0 + 1.4, 0, 2.6))
        g.ring_frame(SURR, e, u0 + 0.12, u0 + 1.28, 0.0, 2.45, 0.12, 0, 0.05, bottom=False)
        g.reveal(SURR, e, u0 + 0.12, u0 + 1.28, 0.0, 2.45, -0.15, 0.05, bottom=False)
        g.quad('door_maroon', e, u0 + 0.12, u0 + 1.28, 0.0, 2.45, -0.15)
        g.box(ALU, e, u0 - 0.15, u0 + 1.55, 2.62, 2.72, 0, 0.5)
        LAMPS.append((e, u0 - 0.4, 2.1, 0.16))
    else:
        strip(e, 0, e.len, 0, 1, lambda f: WG)
    upper(e)
e = edge_out(quad.at(sBay - 1.7), quad.at(L), P)
strip(e, 0, e.len, 0, 1, lambda f: WG)
uc = e.len / 2 - 0.3
strip(e, 0, e.len, 1, 6, lambda f: WB3, uc - e.len / 2)
for f in range(1, 7):            # projecting bay frame: precast ledges + fins, 0.45 m out
    g.box(SURR, e, uc - 1.75, uc + 1.75, Y(f) + 0.35, Y(f) + 0.55, 0, 0.45)
for s in (-1, 1):
    g.box(SURR, e, uc + s * 1.65 - 0.1, uc + s * 1.65 + 0.1, Y(1) + 0.35, Y(6) + 0.55, 0, 0.45)
top(e, 0, e.len, T6, COPE6)

# ================================================================ NW FACE (Tavern Way; oblique views f4_3 / f5)
nw = edge_out(NWQ, WC, P)
cc = lambda u, up: dict(u=u, win=(lambda f: WG if f == 0 else up(f)))
columns(nw, 0, 12.4, 6, [cc(1.9, lambda f: WB3), cc(5.3, lambda f: W1), cc(7.9, lambda f: W1), cc(10.4, lambda f: W1)])
uB = nw.len - 2.6
strip(nw, 12.4, nw.len, 0, 1, lambda f: WG, 0.6)
span(nw, 12.4, uB, Y(1), Y(5)); bands(nw, uB, nw.len, 1, 5); span(nw, 12.4, nw.len, Y(5), T6)
for f in range(1, 7):
    g.box(SURR, nw, 0.1, 3.7, Y(f) + 0.35, Y(f) + 0.55, 0, 0.45)
g.box(SURR, nw, 3.5, 3.7, Y(1) + 0.35, Y(6) + 0.55, 0, 0.45)
top(nw, 0, nw.len, T6, COPE6)

# ================================================================ TIP TOWER inner walls (above the roofs)
tipPoly = [T1, TIP, E2, T2, T3]
for a, b in ((T1, T3), (T3, T2)):
    e = edge_out(a, b, tipPoly)
    span(e, 0, e.len, T5, T7); top(e, 0, e.len, T7, TIP_TOP)
g.flat(ROOFM, tipPoly, TIP_TOP - 0.1)
g.gbox('mech_light', -266.2, 338.2, 2.0, 1.6, TIP_TOP - 0.1, TIP_TOP + 1.1, math.atan2(sw.t[1], sw.t[0]))

# ================================================================ ROOFS


def clip_half(poly, nx, nz, c):
    """keep the part with nx*x + nz*z <= c"""
    out = []
    for i in range(len(poly)):
        a, b = poly[i], poly[(i + 1) % len(poly)]
        da, db = nx * a[0] + nz * a[1] - c, nx * b[0] + nz * b[1] - c
        if da <= 0: out.append(a)
        if (da < 0 < db) or (db < 0 < da):
            t = da / (da - db); out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return out


roof = clip_half(P, sw.n[0], sw.n[1], sw.n[0] * WC[0] + sw.n[1] * WC[1] - SW_SET)
g.flat(ROOFM, roof, COPE6 - 0.05)
# round 2: the solved Commons quad photo shows sky right above the curve eave -> the spine base is kept >= 6 m behind the
# quad facade: SPINE_VIS = SPINE_P minus (quad run buffered 6 m), simplified 0.3 m (shapely, computed once)
SPINE_VIS = [(-281.7, 326.7), (-268.4, 333.0), (-264.0, 332.4), (-262.4, 319.3), (-255.6, 303.6), (-269.2, 307.3), (-271.9, 311.9),
             (-275.6, 315.3), (-280.0, 317.5), (-284.8, 318.4)]
top_s = offset_poly(SPINE_VIS, -1.1)
g.slope_ring(CAP, SPINE_VIS, top_s, COPE6 - 0.05, SPINE)
g.flat(ROOFM, top_s, SPINE)
for (x, z, w, d, h, a, y) in ((-264.9, 307.0, 2.2, 3.0, 2.0, 0.35, SPINE), (-268.6, 317.4, 2.7, 3.2, 2.3, 0.4, SPINE),
                              (-279.5, 322.5, 1.6, 1.6, 1.0, 0.45, SPINE), (-276.0, 319.5, 1.2, 1.2, 0.9, 0.45, SPINE),
                              (-272.5, 323.5, 1.0, 1.0, 0.8, 0.45, SPINE), (-283.3, 324.5, 2.0, 1.8, 1.2, 0.5, COPE6 - 0.05),
                              (-292.0, 316.5, 1.0, 1.0, 0.8, 0.5, COPE6 - 0.05), (-297.0, 313.0, 1.2, 1.0, 0.8, 0.5, COPE6 - 0.05),
                              (-288.5, 315.0, 0.9, 0.9, 0.7, 0.5, COPE6 - 0.05)):
    if y == SPINE and not pip(x, z, top_s):     # off the (clipped) spine roof: on the 22.5 roof, kept low (photo)
        y, h = COPE6 - 0.05, min(h, 0.9)
    g.gbox('mech_light', x, z, w, d, y, y + h, a)


def walk(a, b):
    e = Edge(a, b)
    g.flat(TRIM, [e.xz(0, 0.45), e.xz(e.len, 0.45), e.xz(e.len, -0.45), e.xz(0, -0.45)], COPE6 - 0.02)


walk((-295.5, 309.8), (-298.2, 319.8)); walk((-298.2, 319.8), (-287.5, 321.5)); walk((-287.5, 321.5), (-283.0, 319.8))

# ---- lamps (night): (edge, u, y, size[, out])
for L_ in LAMPS:
    e, u, y, s = L_[:4]; out = L_[4] if len(L_) > 4 else 0.0
    if s > 0.3: g.box('lamp_warm', e, u - s / 2, u + s / 2, y, y + 0.05, out - s / 2, out + s / 2, 'd')
    else: g.box('lamp_warm', e, u - s / 2, u + s / 2, y, y + 0.28, 0, 0.12)

flush_walls()
stats = g.build('west-village-c')
print('WVC STATS', json.dumps(stats), 'TOTAL', sum(stats.values()), 'MATS', len(stats))
bpy.ops.wm.save_mainfile()
