"""West Village B (460 Parker St, OSM w29842451): every exterior facade as real modelled geometry.
Headless, re-runnable (rebuilds the whole .blend from scratch, then exports the GLB):
  blender -b assets/blender/westvillage/west-village-b.blend --python research/buildings/west-village-b/facades.py
  blender -b assets/blender/westvillage/west-village-b.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/west-village-b.glb
Numbers: spec.md (Commons quad photo solve, BPDA BOS-SP8A4-QJFMG-NTQGS heights, BPDA 2023 ortho for the roof).
Game coords (x east, z south, y up); wvgeom converts to Blender axes."""
import bpy, os, sys, json, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import importlib, wvgeom
importlib.reload(wvgeom)
from wvgeom import (Geo, Edge, Run, edge_out, edge_away, chords, nearest_idx, path_between, offset_poly, pip, area2,
                    window, storefront, curtain, stripe_image, clear_scene, text_mesh)

REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OSM = json.load(open(os.path.join(REPO, 'src', 'data', 'osm.json')))
P = [tuple(p) for p in next(b for b in OSM['buildings'] if b['id'] == 'w29842451')['p']]

# ------------------------------------------------------------------ vertical rhythm (spec.md)
G, FH, NF = 4.6, 3.1, 6
TOPF = G + (NF - 1) * FH                         # 20.1
Y = lambda f: 0.0 if f <= 0 else G + (f - 1) * FH
COPE, FASC, EAVE, ROOF, RIDGE = 21.7, 21.9, 22.25, 22.3, 25.5
T_GLASS_TOP, T_TOP = 23.2, 28.2

V0, V1, V2, V3, V4 = (-241.5, 274.3), (-260.5, 272.2), (-250.7, 254.1), (-255.5, 238.6), (-263.6, 234.2)
V5, V6, V7, V8 = (-255.0, 218.3), (-216.8, 239.1), (-220.0, 245.1), (-232.3, 257.1)
T_W, T_E = (-255.4, 262.7), (-239.1, 270.0)
ZT = [(-249.5, 238.5), (-239.1, 234.6), (-224.0, 237.6), (-225.0, 245.0), (-227.6, 248.6), (-231.6, 252.9), (-234.7, 257.6),
      (-240.6, 268.0), (-250.3, 262.5), (-246.4, 254.0), (-245.9, 251.4), (-245.5, 248.4), (-246.0, 244.9), (-247.2, 241.7)]
NE_SCREEN = [(-217.4, 239.3), (-220.3, 244.7), (-224.0, 247.2), (-221.9, 236.9)]

clear_scene()
g = Geo('wvb')
# ------------------------------------------------------------------ materials (one per real surface type; sampled colours)
stone_img = stripe_image('wvb_castStone_courses', '#cd9378', '#bd8167', 0.45, 2.7, vjoint=1.5, seed=5)
g.mat('castStone_salmon', '#cd9378', rough=0.86, tile=2.7, image=stone_img)
g.mat('precast_grey', '#c9c5bb', rough=0.8)                 # window surrounds
g.mat('precast_trim', '#d8cfc0', rough=0.78)                # coping, sills, base course
g.mat('frame_white', '#ecebe5', rough=0.5)                  # window sashes / mullions
GLASS_NIGHT = {'day': ['#9fb4c8', 0.05], 'night': ['#16202a', 0.02], 't0': 0, 't1': 1}
LIT_NIGHT = {'day': ['#9fb4c8', 0.05], 'night': ['#ffd49a', 0.95], 't0': 0, 't1': 1}
g.mat('glass_window', '#4f626e', rough=0.1, metal=0.2, night=GLASS_NIGHT)
g.mat('glassLit_window', '#4f626e', rough=0.1, metal=0.2, night=LIT_NIGHT)
g.mat('metal_eave_darkbrown', '#57504b', rough=0.6, metal=0.3)
g.mat('roof_membrane', '#4b4a47', rough=0.95)
g.mat('alu_silver', '#d4d8d9', rough=0.4, metal=0.6)        # storefront / tower mullions
g.mat('glass_tower', '#a3b8bc', rough=0.1, metal=0.35, night={'day': ['#b8ccd4', 0.18], 'night': ['#ffd9a6', 0.45], 't0': 0, 't1': 1})
g.mat('glass_towerDark', '#5f7880', rough=0.1, metal=0.35, night={'day': ['#8fa3b4', 0.1], 'night': ['#ffd49a', 0.4], 't0': 0, 't1': 1})
g.mat('glass_towerUpper', '#93a9ad', rough=0.06, metal=0.55, night={'day': ['#c9d6d8', 0.12], 'night': ['#ffd9a6', 0.35], 't0': 0, 't1': 1})   # round-2 review: upper tower is glazing (was opaque frit)
g.mat('door_maroon', '#7a3f3c', rough=0.55, metal=0.2)
g.mat('mech_light', '#d6d8d5', rough=0.7, metal=0.1)        # rooftop units / screens
g.mat('lamp_warm', '#fff1d6', rough=0.5, emission='#ffe2a8')

STONE, SURR, TRIM, FRAME, CAP, ROOFM, ALU = 'castStone_salmon', 'precast_grey', 'precast_trim', 'frame_white', 'metal_eave_darkbrown', 'roof_membrane', 'alu_silver'
WIN_ST = dict(surr=SURR, sw=0.15, sproj=0.05, depth=0.14, frame=FRAME, fw=0.06, fd=0.06, glass='glass_window',
              glassLit='glassLit_window', litp=0.32, mv=[0.5], mh=[0.72], mw=0.05,
              sill=dict(m=TRIM, h=0.08, proj=0.11, ext=0.04))
WIN_W, WIN_H, WIN_SILL = 1.35, 1.6, 0.9          # clear glass 1.35 x 1.6 inside a 0.15 m surround (1.65 x 1.9), sill 0.75
GWIN_W, GWIN_H, GWIN_SILL = 1.29, 2.24, 0.93     # ground windows (1.55 x 2.5 surround)
GWIN_ST = dict(WIN_ST, sw=0.13, mh=[0.7], litp=0.4)
SF_ST = dict(rev=ALU, depth=0.18, frame=ALU, fw=0.07, fd=0.08, glass='glass_window', glassLit='glassLit_window', litp=0.65, mw=0.07)
BAY_ST = dict(keep_mullions=True, rev=STONE, depth=0.08, frame=FRAME, fw=0.07, fd=0.07, glass='glass_window', glassLit='glassLit_window', litp=0.4, mw=0.07)


def top(e, u0=None, u1=None):
    """light coping + thin dark metal eave on a chord (the stone parapet is part of the wall plane up to COPE)"""
    u0 = -0.04 if u0 is None else u0; u1 = e.len + 0.04 if u1 is None else u1
    g.box(TRIM, e, u0, u1, COPE, FASC, -0.3, 0.1, 'fltrd')
    g.box(CAP, e, u0 - 0.02, u1 + 0.02, FASC, EAVE, -0.35, 0.18, 'fltrd')


def punched_chord(e, ground, upper, ground_fn=None):
    """one window column per chord: ground ('punch' | 'store' | 'door' | 'wall' | callable) + upper ('punch' | 'wall')"""
    L = e.len; uc = L / 2; holes = []
    y_wall0 = 0.0
    if ground == 'punch':
        holes.append(window(g, e, uc, GWIN_SILL, GWIN_W, GWIN_H, GWIN_ST))
    elif ground in ('store', 'door'):
        g.box(TRIM, e, 0, L, 0, 0.3, 0, 0.04, 'ft')
        if ground == 'door':
            storefront(g, e, 0.08, L - 0.08, 0.3, 3.7, SF_ST, mod=L, mh=[2.7], doors=[(L / 2, 1.8, 2.4)])
        else:
            storefront(g, e, 0.0, L, 0.3, 3.7, SF_ST, mod=1.25, mh=[2.8])
        g.box(ALU, e, -0.02, L + 0.02, 3.7, 3.85, -0.05, 0.08, 'ftd')
        y_wall0 = 3.85
    elif callable(ground):
        holes += ground(e)
    if upper == 'punch':
        for f in range(1, NF):
            holes.append(window(g, e, uc, Y(f) + WIN_SILL, WIN_W, WIN_H, WIN_ST))
    g.wall(STONE, e, 0, L, y_wall0, COPE, holes)
    top(e)


def zone(run, s0, s1, bw, ground, upper, poly=P):
    es = chords(run, s0, s1, bw, poly)
    for i, e in enumerate(es):
        gr = ground(e, i) if callable(ground) and getattr(ground, 'per_chord', False) else ground
        punched_chord(e, gr, upper)
    return es


def service_door(e, uc=None):
    """maroon steel service door, recessed, small metal hood + wall lamp (Commons photo, quad face)"""
    uc = e.len / 2 if uc is None else uc
    u0, u1 = uc - 0.55, uc + 0.55
    g.reveal(STONE, e, u0, u1, 0.0, 2.3, -0.2, 0.0, bottom=False)
    g.quad('door_maroon', e, u0, u1, 0.0, 2.3, -0.2)
    g.box(TRIM, e, u0 - 0.12, u1 + 0.12, 2.3, 2.45, 0, 0.05, 'ftd')
    g.box(CAP, e, u0 - 0.25, u1 + 0.25, 2.62, 2.72, 0, 0.7, 'fltrd')
    g.box('lamp_warm', e, u0 - 0.53, u0 - 0.37, 2.0, 2.3, 0, 0.14)
    return [(u0 - 0.12, u1 + 0.12, 0.0, 2.45)]


# ------------------------------------------------------------------ runs
idx = lambda v: nearest_idx(P, v)
iV0, iV1, iV4, iV5, iV6, iV7, iV8 = idx(V0), idx(V1), idx(V4), idx(V5), idx(V6), idx(V7), idx(V8)
quad = Run(path_between(P, iV4, iV1, iV5))                       # W-end SW corner -> curve -> tower SW corner
sT = quad.len - math.hypot(V1[0] - T_W[0], V1[1] - T_W[1])
sArc = math.hypot(V3[0] - V4[0], V3[1] - V4[1])
west = Run([P[iV5], P[iV4]])
north = Run([P[iV6], P[iV5]])
neEnd = Run([P[iV7], P[iV6]])
east = Run(path_between(P, iV7, iV8, iV5) + [T_E])

# ================================================================ QUAD FACADE (Commons photo)
zone(quad, 0, 3.0, 3.0, 'punch', 'wall')                         # behind the corner glass bay
es = chords(quad, 3.0, sArc, 3.1, P)
for i, e in enumerate(es):
    punched_chord(e, (lambda ee: service_door(ee)) if i == 0 else 'punch', 'punch')
sDoor = sArc + 6.6; s1 = sT - 0.6
zone(quad, sArc, sDoor, 2.9, 'store', 'punch')
zone(quad, sDoor, sDoor + 2.0, 2.0, 'door', 'punch')
zone(quad, sDoor + 2.0, s1, 2.9, 'store', 'punch')
for e in chords(quad, s1, sT, 0.6, P):
    g.wall(STONE, e, 0, e.len, 0, COPE); top(e)
ed = edge_out(quad.at(sDoor), quad.at(sDoor + 2.0), P)
g.box('lamp_warm', ed, 0.75, 1.25, 3.82, 3.86, -0.5, 0.0, 'd')

# ---- corner glass bay at V4 (floors 2-6), chamfered, projects 0.75 m
d1 = ((V5[0] - V4[0]) / 18.08, (V5[1] - V4[1]) / 18.08); d2 = ((V3[0] - V4[0]) / sArc, (V3[1] - V4[1]) / sArc)
pb = lambda a, b: (V4[0] + d1[0] * a + d2[0] * b, V4[1] + d1[1] * a + d2[1] * b)
O = 0.75
ring = [pb(2.6, 0), pb(2.6, -O), pb(0.15, -O), pb(-O, 0.15), pb(-O, 3.0), pb(0, 3.0)]
bayPoly = ring + [pb(0, 0)]
for i in range(len(ring) - 1):
    e = edge_out(ring[i], ring[i + 1], bayPoly)
    holes = []
    if e.len > 0.35:
        narrow = e.len < 1.0
        w = max(0.4, e.len - (0.2 if narrow else 0.3)); n = max(1, round(w / 1.25))
        st = dict(BAY_ST, mv=[k / n for k in range(1, n)], mh=[0.11])
        for f in range(1, NF):
            holes.append(window(g, e, e.len / 2, Y(f) + 0.45, w, 2.3, st))
    g.wall(STONE, e, 0, e.len, G, COPE, holes)
    top(e)
g.flat(STONE, bayPoly, G - 0.02, up=False)
g.flat(ROOFM, bayPoly, ROOF)

# ================================================================ W END (18 m) / NORTH (43.5 m) / NE END / EAST
zone(west, 0, west.len - 2.6, 3.1, 'punch', 'punch')
zone(west, west.len - 2.6, west.len, 2.6, 'punch', 'wall')
zone(north, 0, north.len, 2.9, 'punch', 'punch')
zone(neEnd, 0, neEnd.len, 3.4, 'punch', 'punch')
sE = east.len - 9.5
zone(east, 0, sE - 2.9, 2.9, 'punch', 'punch')
zone(east, sE - 2.9, sE, 2.9, 'store', 'punch')
zone(east, sE, sE + 2.2, 2.2, 'door', 'punch')
zone(east, sE + 2.2, sE + 5.1, 2.9, 'store', 'punch')
zone(east, sE + 5.1, east.len, 2.9, 'punch', 'punch')
ee = edge_out(east.at(sE - 2.9), east.at(sE + 5.1), P)
g.box(CAP, ee, -0.3, ee.len + 0.3, 3.95, 4.25, 0, 2.2)          # canopy (Esri dark linear feature; inferred)
for u in (1.5, 4.0, 6.5):
    g.box('lamp_warm', ee, u - 0.2, u + 0.2, 3.9, 3.95, 0.9, 1.3, 'd')

# ================================================================ SOUTH GLASS TOWER
TWP = [T_W, V1, V0, T_E]
tw, ts, te, tn = edge_out(T_W, V1, TWP), edge_out(V1, V0, TWP), edge_out(V0, T_E, TWP), edge_out(T_E, T_W, TWP)
TG = dict(glass='glass_tower', mull=ALU, spandrel=ALU, litp=0.0)
TD = dict(TG, glass='glass_towerDark')
TF = dict(TG, glass='glass_towerUpper')


def floor_rows(y0, y1, fr):
    out = []
    f0 = y0
    while f0 < y1 - 0.05:
        for x in fr: out.append(f0 + FH * x)
        f0 += FH
        out.append(f0)
    return [y for y in out if y0 < y < y1]


uSplit = 4.6
FLOORS = [Y(f) for f in range(0, 9)]
twL, twR = tw.sub(0, uSplit), tw.sub(uSplit, tw.len)
for e_, mod, fr in ((twL, 1.15, [0.18, 0.36, 0.55, 0.74, 0.88]), (twR, 1.55, [0.28, 0.62, 0.9])):
    curtain(g, e_, 0, e_.len, G, Y(3), TD, mod=mod if e_ is twR else 1.15, rows=floor_rows(G, Y(3), [0.3, 0.9]), floors=FLOORS)
    curtain(g, e_, 0, e_.len, Y(3), Y(5), TG, mod=mod, rows=floor_rows(Y(3), Y(5), fr), floors=FLOORS)
    curtain(g, e_, 0, e_.len, Y(5), T_GLASS_TOP, TF, mod=mod, rows=floor_rows(Y(5), T_GLASS_TOP, fr), floors=FLOORS)
# ground lobby (W face): glazing with a double door at u 7.9-9.9
LOB = dict(rev=ALU, depth=0.12, frame=ALU, fw=0.07, fd=0.08, glass='glass_tower', glassLit='glass_tower', litp=0, mw=0.07)
storefront(g, tw, 0.0, 7.9, 0.0, G - 0.15, LOB, mod=1.35, mh=[2.5, 3.6])
storefront(g, tw, 7.9, 9.9, 0.0, G - 0.15, LOB, mod=2.0, mh=[2.5], doors=[(8.9, 1.8, 2.4)])
storefront(g, tw, 9.9, tw.len, 0.0, G - 0.15, LOB, mod=1.35, mh=[2.5, 3.6])
for e_ in (ts, te):
    storefront(g, e_, 0, e_.len, 0, G - 0.15, LOB, mod=1.35, mh=[2.5, 3.6])
    curtain(g, e_, 0, e_.len, G, Y(3), TD, mod=1.5, rows=floor_rows(G, Y(3), [0.3, 0.9]), floors=FLOORS)
    curtain(g, e_, 0, e_.len, Y(3), Y(5), TG, mod=1.5, rows=floor_rows(Y(3), Y(5), [0.28, 0.62, 0.9]), floors=FLOORS)
    curtain(g, e_, 0, e_.len, Y(5), T_GLASS_TOP, TF, mod=1.5, rows=floor_rows(Y(5), T_GLASS_TOP, [0.28, 0.62, 0.9]), floors=FLOORS)
curtain(g, tn, 0, tn.len, ROOF - 0.3, T_GLASS_TOP, TF, mod=1.5, rows=[])
for e_ in (tw, ts, te):
    g.box(ALU, e_, 0, e_.len, G - 0.15, G + 0.05, 0, 0.1, 'ftd')       # floor-line slab edge over the lobby
for e_ in (tw, ts, te, tn):
    # open-top rooftop screen 23.2 -> 28.2: frit glass panels in a light frame (seen from both sides)
    # top glazed screen (Commons photo: glazing with dense horizontal rails up to the top), dark backing 0.8 m behind
    curtain(g, e_, 0, e_.len, T_GLASS_TOP, T_TOP, TF, mod=1.5, rows=[T_GLASS_TOP + 1.25 * k for k in (1, 2, 3)], mproj=0.1)
    g.quad(ROOFM, e_, 0, e_.len, T_GLASS_TOP, T_TOP, -0.8)
    g.box(ALU, e_, -0.05, e_.len + 0.05, T_GLASS_TOP - 0.15, T_GLASS_TOP + 0.1, -0.2, 0.12, 'fltrd')
    g.box(ALU, e_, -0.05, e_.len + 0.05, T_TOP - 0.15, T_TOP, -0.2, 0.08, 'fltrd')
g.flat(ROOFM, TWP, T_GLASS_TOP)
g.gbox('mech_light', -249.5, 270.0, 3.2, 2.2, T_GLASS_TOP, T_GLASS_TOP + 1.8, math.atan2(tw.t[1], tw.t[0]))
g.gbox('mech_light', -244.0, 271.0, 2.4, 2.0, T_GLASS_TOP, T_GLASS_TOP + 1.5, math.atan2(tw.t[1], tw.t[0]))
# entrance canopy ~8 m (dark, wraps past the SW corner) + small canopy on the S face, downlights
g.box(ROOFM, tw, 5.2, tw.len + 2.0, 7.85, 8.15, 0, 2.6)
g.box(ROOFM, ts, 0, 2.6, 4.1, 4.3, 0, 1.3)
for u in (7.0, 9.0, 11.0):
    g.box('lamp_warm', tw, u - 0.2, u + 0.2, 7.8, 7.85, 1.0, 1.4, 'd')
# signage: white "B" beside the door, plaque "460 Parker Street Rear" (Commons photo)
text_mesh(g, FRAME, 'B', tw, 10.35, 2.6, 0.55, v=0.02)
g.box('roof_membrane', tw, 6.3, 8.1, 2.22, 2.58, 0, 0.02, 'f')
text_mesh(g, FRAME, '460 Parker Street Rear', tw, 7.2, 2.33, 0.12, v=0.02, extrude=0.004)

# ================================================================ ROOF
g.flat(ROOFM, P, ROOF)
# set-back mansard 22.3 -> 25.5 (BPDA inner roof ZT, inset 1 m). The Commons quad photo shows open sky right above the
# quad eave, so the part of ZT within 8 m of the quad facade (the line-of-sight limit from the quad) is dropped:
# ZT_VIS = (ZT buffered -1 m) minus (quad run buffered 8 m), simplified 0.3 m (shapely, computed once).
ZT_VIS = [(-241.0, 266.6), (-232.4, 252.3), (-228.4, 248.0), (-226.0, 244.6), (-225.1, 238.4), (-239.0, 235.6), (-243.9, 237.5),
          (-241.1, 243.3), (-240.5, 246.9), (-240.6, 250.0), (-241.2, 253.0), (-242.5, 256.0), (-246.6, 263.4)]
top_r = ZT_VIS
base_r = offset_poly(top_r, 1.4)
g.slope_ring(CAP, base_r, top_r, ROOF, RIDGE)
g.flat(ROOFM, top_r, RIDGE)
YR = lambda x, z: RIDGE if pip(x, z, top_r) else ROOF
# NW mech penthouse: light louvred screen ~10 x 7.2 m around a core box (BPDA 28.3)
r = math.atan2(20.8, 38.2)
c = (-248.3, 230.6); ax = (math.cos(r), math.sin(r)); az = (-math.sin(r), math.cos(r))
q = lambda u, v: (c[0] + ax[0] * u + az[0] * v, c[1] + ax[1] * u + az[1] * v)
scr = [q(-5, -3.6), q(5, -3.6), q(5, 3.6), q(-5, 3.6)]
for i in range(4):
    e = edge_out(scr[i], scr[(i + 1) % 4], scr)
    g.quad('mech_light', e, 0, e.len, ROOF, ROOF + 2.6, 0)
    g.quad('mech_light', e, 0, e.len, ROOF, ROOF + 2.6, -0.02, facing=-1)
    for k in range(1, 4):                                         # louvre blades (rough massing)
        y = ROOF + 2.6 * k / 4
        g.box(ALU, e, 0, e.len, y - 0.03, y + 0.03, 0, 0.08, 'ftd')
g.gbox('mech_light', c[0], c[1], 3.4, 3.4, ROOF, ROOF + 6.0, r)
for (u, v, w, d, h) in ((-2.6, 1.2, 2.6, 2.2, 1.6), (2.8, 1.0, 2.4, 3.0, 1.8)):
    pc = q(u, v); g.gbox(ALU, pc[0], pc[1], w, d, ROOF, ROOF + h, r)
for (x, z, w, d, h, a, y) in ((-234.5, 233.9, 5.0, 3.4, 2.9, -r, ROOF), (-228.6, 235.8, 5.2, 3.4, 1.5, -r, ROOF),
                              (-240.3, 243.6, 8.0, 2.8, 0.7, -r, None), (-238.0, 250.2, 3.6, 3.4, 2.6, 0.4, None),
                              (-244.0, 259.0, 4.8, 4.6, 2.2, 0.5, None)):
    if y is None:            # BPDA unit on the inner roof; off it (near the quad) keep it low: not seen in the quad photo
        y = YR(x, z); h = h if y == RIDGE else min(h, 0.9)
    g.gbox('mech_light', x, z, w, d, y, y + h, a)
for (x, z, w, d, h, a) in ((-242.0, 241.0, 1.2, 1.2, 0.9, 0), (-236.0, 246.5, 1.0, 1.0, 0.8, 0), (-247.5, 252.0, 1.6, 1.2, 1.0, 0.5)):
    g.gbox(ALU, x, z, w, d, YR(x, z), YR(x, z) + h, a)


def walk(a, b, y):
    e = Edge(a, b)
    g.flat(TRIM, [e.xz(0, 0.45), e.xz(e.len, 0.45), e.xz(e.len, -0.45), e.xz(0, -0.45)], y)


walk((-243.0, 235.5), (-241.5, 239.0), ROOF + 0.03)
walk((-236.0, 238.0), (-235.5, 247.5), RIDGE + 0.03); walk((-235.5, 247.5), (-227.5, 241.0), RIDGE + 0.03)
walk((-235.5, 247.5), (-241.5, 262.0), RIDGE + 0.03)
# NE-end rooftop screen 22.3 -> 25.5
for i in range(4):
    e = edge_out(NE_SCREEN[i], NE_SCREEN[(i + 1) % 4], NE_SCREEN)
    g.quad('mech_light', e, 0, e.len, ROOF, RIDGE, 0)
    for k in range(1, 4):
        y = ROOF + (RIDGE - ROOF) * k / 4
        g.box(ALU, e, 0, e.len, y - 0.03, y + 0.03, 0, 0.08, 'ftd')
g.flat('mech_light', NE_SCREEN, ROOF + 1.2)

stats = g.build('west-village-b')
tot = sum(stats.values())
print('WVB STATS', json.dumps(stats), 'TOTAL', tot, 'MATS', len(stats))
bpy.ops.wm.save_mainfile()
