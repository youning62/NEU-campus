"""West Village A North (OSM r11777452, 510 Parker St): every exterior facade as real geometry.
Headless, re-runnable (rebuilds the whole building from scratch):
  blender -b assets/blender/westvillage/west-village-a-north.blend --python research/buildings/west-village-a-north/facades.py
  blender -b assets/blender/westvillage/west-village-a-north.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/west-village-a-north.glb
Numbers: spec.md (this folder). Toolkit: wvkit.py (this folder; shared with A South)."""
import bpy, math, os, sys, random
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, HERE)
import importlib, wvkit
importlib.reload(wvkit)
from wvkit import Geo, E, Run, chords, path_between, nearest_idx, make_mat, stripe_image, clear_scene, load_footprint

SLUG = 'west-village-a-north'
rnd = random.Random(11777452)

# ------------------------------------------------------------------------------------------- vertical rhythm
G, FH, NF = 4.46, 3.08, 14
Y = lambda f: 0.0 if f <= 0 else G + (f - 1) * FH          # base of storey f (0 = ground)
TOP = Y(NF)                                                  # 44.5 main roof (BPDA)
RIM, RIM_HI, PENT = 47.0, 47.6, 49.5
PH = 9.5                                                     # entrance portal head (pose-fitted f4_0: ~1.1 m below the storey-4 floor)
SF0, SF_H = 0.5, 3.7                                         # storefront kick / glazing head
LEDGES = [Y(7), Y(9), Y(11), Y(13)]                          # projecting ledges every 2 storeys (flanks)
BAND5 = Y(5)                                                 # deeper band at storey 5 (west flank)
WIN = dict(w=1.25, h=1.55, sill=0.85)                        # typical punched window (2 lights)
WIN_G = dict(w=1.3, h=2.2, sill=0.9)                         # ground-storey punched window

# ------------------------------------------------------------------------------------------- materials
clear_scene()
band_img = stripe_image('wva_caststone_courses', 1.36, [(0.68, '#d4a68c'), (0.68, '#c99b81')], '#a77a64', joint_px=3)
siding_img = stripe_image('wva_siding_lines', 1.2, [(0.15, '#c6c9c9')] * 8, '#8d9192', joint_px=4, h=256)
M = {
    'caststone_salmon': make_mat('caststone_salmon', '#ffffff', 0.85, image=band_img, uv=1.36),
    'caststone_ledge': make_mat('caststone_ledge', '#cdab96', 0.85),
    'metal_cap_brown': make_mat('metal_cap_brown', '#5b3b2f', 0.55, 0.25),
    'roof_membrane': make_mat('roof_membrane', '#4b4a47', 0.95),
    'paint_frame_white': make_mat('paint_frame_white', '#e9e8e3', 0.5, 0.0),
    'alu_storefront_white': make_mat('alu_storefront_white', '#e1e3e2', 0.45, 0.2),
    'glass_pale': make_mat('glass_pale', '#9cadb8', 0.08, 0.1),
    'glassLit_pale': make_mat('glassLit_pale', '#9cadb8', 0.08, 0.1),
    'glassLit_storefront': make_mat('glassLit_storefront', '#b0bfc6', 0.08, 0.1),
    'metal_siding_grey': make_mat('metal_siding_grey', '#ffffff', 0.6, 0.2, image=siding_img, uv=1.2),
    'metal_mech_grey': make_mat('metal_mech_grey', '#9a9d9f', 0.7, 0.2),
    'paint_white_band': make_mat('paint_white_band', '#e8e6e0', 0.7),
    'lamp_downlight': make_mat('lamp_downlight', '#fff2d8', 0.5, emit='#fff2d8'),
}
S, LEDGE, CAP, ROOF, FR, SFR = 'caststone_salmon', 'caststone_ledge', 'metal_cap_brown', 'roof_membrane', 'paint_frame_white', 'alu_storefront_white'
SIDING, MECH, WHITE, LAMP = 'metal_siding_grey', 'metal_mech_grey', 'paint_white_band', 'lamp_downlight'
glass = lambda p=0.35: 'glassLit_pale' if rnd.random() < p else 'glass_pale'

g = Geo()
P = load_footprint(REPO, 'r11777452')

# ------------------------------------------------------------------------------------------- runs
C_W, C_EO, C_EI, C_SW = (-317.1, 225.8), (-266.6, 213.9), (-275.1, 229.6), (-302.6, 241.0)
iW, iEO, iEI, iSW = (nearest_idx(P, c) for c in (C_W, C_EO, C_EI, C_SW))
outer = Run(path_between(P, iW, iEO, iEI))     # W corner -> E corner (convex; Parker St / plaza)
inner = Run(path_between(P, iEI, iSW, iW))     # E inner corner -> SW corner (concave; WV quad)
east = Run([P[iEO], P[iEI]])
sw = Run(path_between(P, iSW, iW, iEO))         # SW corner -> party wall -> W corner


# ------------------------------------------------------------------------------------------- facade pieces
def window_at(e, u_c, ybase, w, h, sill, mv=1, mh=(0.3,), depth=0.12, holes=None, gmat=None, fmat=FR):
    """punched window: white frame 0.10 m set 0.12 m back (reads nearly flush), centre mullion, sash rail at 30 %
    (lead review round 2: the photos show white frames)"""
    u0, u1 = u_c - w / 2, u_c + w / 2
    y0, y1 = ybase + sill, ybase + sill + h
    holes.append((u0, u1, y0, y1))
    mvs = [u0 + (u1 - u0) * k / (mv + 1) for k in range(1, mv + 1)]
    g.window(e, u0, u1, y0, y1, S, fmat, gmat or glass(), depth=depth, fw=0.10, fd=0.06, mv=mvs,
             mh=[y0 + h * f for f in mh], sill=dict(mat=LEDGE, h=0.07, out=0.05, ext=0.05))


def storefront(e, u0, u1, holes, left_end, right_end):
    holes.append((u0, u1, 0.0, SF_H))
    g.rect(MECH, e, u0, u1, 0.0, SF0, -0.15)                          # dark kick panel (recessed with the glass)
    g.reveal(S, e, u0, u1, 0.0, SF_H, 0.15, sides=('t',) + (('l',) if left_end else ()) + (('r',) if right_end else ()))
    n = max(1, round((u1 - u0) / 1.2))
    mv = [u0 + (u1 - u0) * k / n for k in range(1, n)]
    h = SF_H - SF0
    g.glazing(e, u0, u1, SF0, SF_H, -0.15, SFR, 'glassLit_storefront', fw=0.09, fd=0.08, mv=mv, mh=[SF0 + 0.13 * h, SF0 + 0.6 * h], mw=0.07)
    g.box(SFR, e, u0, u1, SF_H, SF_H + 0.12, -0.02, 0.08, skip=('back',))   # storefront head


def curtain_rows(e, u0, u1, f0, f1, holes, left_end, right_end, module=1.5, slab_out=0.35):
    """storeys f0..f1-1 fully glazed between floor slabs (white slab edge per floor)"""
    y0, y1 = Y(f0), Y(f1) if f1 < NF else TOP
    holes.append((u0, u1, y0, y1))
    g.reveal(S, e, u0, u1, y0, y1, 0.12, sides=(('l',) if left_end else ()) + (('r',) if right_end else ()))
    n = max(1, round((u1 - u0) / module))
    mv = [u0 + (u1 - u0) * k / n for k in range(1, n)]
    for f in range(f0, f1):
        ya, yb = Y(f), (Y(f + 1) if f + 1 < NF else TOP)
        g.glazing(e, u0, u1, ya + 0.2, yb, -0.12, FR, glass(0.4), fw=0.07, fd=0.06, mv=mv, mh=[ya + 0.2 + 0.9])
        g.box(WHITE, e, u0 - 0.02, u1 + 0.02, ya - 0.02, ya + 0.2, -0.12, slab_out, skip=('back',))
    g.box(WHITE, e, u0 - 0.02, u1 + 0.02, y1 - 0.2, y1, -0.12, slab_out, skip=('back',))


def zone(r, s0, s1, bw, ground='punch', upper='punch', upper_from=1, chord_hook=None, wall_top=TOP,
         ground_win=WIN_G, store_ends=(True, True)):
    es = chords(r, s0, s1, bw, P)
    for i, e in enumerate(es):
        L = e.len; holes = []
        if ground == 'store':
            storefront(e, 0.0, L, holes, i == 0 and store_ends[0], i == len(es) - 1 and store_ends[1])
        elif ground == 'punch' and L > ground_win['w'] + 0.4:
            window_at(e, L / 2, 0.0, ground_win['w'], ground_win['h'], ground_win['sill'], mv=1, mh=(0.68,), depth=0.15, holes=holes)
        if upper == 'punch' and L > WIN['w'] + 0.4:
            for f in range(max(1, upper_from), NF):
                window_at(e, L / 2, Y(f), WIN['w'], WIN['h'], WIN['sill'], holes=holes)
        elif upper == 'curtain':
            curtain_rows(e, 0.0, L, max(1, upper_from), NF, holes, i == 0, i == len(es) - 1)
        if chord_hook: chord_hook(e, i, holes)
        y_lo = 0.0 if ground != 'none' else PH
        g.wall(S, e, 0.0, L, y_lo, wall_top, holes)
    return es


def ledge_run(r, s0, s1, y, h=0.22, out=0.6, mat=LEDGE):
    pts = [r.at(s) for s in r.samples(s0, s1)]
    g.band(mat, pts, P, y - h, y, out, 0.02, faces=('front', 'top', 'bottom', 'ends'))


def cap_brown(r, s0, s1, top=RIM):
    pts = [r.at(s) for s in r.samples(s0, s1)]
    g.band(CAP, pts, P, TOP - 0.3, top, 0.5, 0.3, faces=('front', 'top', 'bottom', 'back', 'ends'))


def cap_stone(r, s0, s1):
    pts = [r.at(s) for s in r.samples(s0, s1)]
    g.band(S, pts, P, TOP, RIM - 0.15, 0.0, 0.3, faces=('back',))
    g.band(S, pts, P, TOP - 0.01, RIM - 0.15, 0.0, 0.0, faces=('front',))
    g.band(LEDGE, pts, P, RIM - 0.15, RIM + 0.05, 0.08, 0.38, faces=('front', 'top', 'bottom', 'back', 'ends'))


# ================================================================ OUTER ARC (main facade: Parker St / plaza)
WF1 = 18.2                       # end of the west-flank storefront
P0, PS, P1 = 18.6, 22.4, 29.0    # portal: west edge (glass stair), stair / recess joint, east jamb
BC0, BC1 = 22.0, 26.0            # bay-window column above the portal
DN1 = 37.0                       # end of the dense 2.0 m bay zone
PD = 4.5                         # portal depth

zone(outer, 0.0, WF1, 3.0, ground='store', store_ends=(False, True))
ledge_run(outer, 0.0, WF1, BAND5, h=0.45, out=0.5)
for y in LEDGES: ledge_run(outer, 0.0, BC0, y)          # flank ledges run on to the bay column (Mapillary 1640690657834239)
zone(outer, WF1, P0, 1.0, ground='wall', upper='wall')
# above the portal: one window column each side of the bay column
for s0, s1 in ((P0, BC0), (BC1, P1)):
    zone(outer, s0, s1, 3.0, ground='none', upper='punch', upper_from=3)

# bay-window column (Mapillary 1151522854154273): 4.0 m white-framed 4-light units, 2 storeys each
ebc = E(outer.at(BC0), outer.at(BC1), P)
holes = []
uc = ebc.len / 2
# 2-storey units from storey 4 (pose-fitted Mapillary 1151522854154273: 2 window rows per unit), single top unit
for g0, g1 in [(3, 4), (5, 6), (7, 8), (9, 10), (11, 12), (13, 13)]:
    y0 = Y(g0) + (0.75 if g0 == 3 else 0.6)
    y1 = (Y(g1 + 1) if g1 + 1 < NF else TOP) - 0.55
    u0, u1 = uc - 2.0, uc + 2.0
    holes.append((u0, u1, y0, y1))
    g.reveal(S, ebc, u0, u1, y0, y1, 0.12)
    mh = []
    for k in range(g0, g1 + 1):
        if k > g0: mh.append(Y(k))
        mh.append(Y(k) + 2.1)
    g.glazing(ebc, u0, u1, y0, y1, -0.12, FR, glass(0.5), fw=0.1, fd=0.08, mv=[u0 + 1.0, u0 + 2.0, u0 + 3.0], mh=[m for m in mh if y0 + 0.2 < m < y1 - 0.2], mw=0.09)
    # proud light-grey surround (Mapillary: frames stand off the wall)
    g.box(FR, ebc, u0 - 0.14, u1 + 0.14, y0 - 0.14, y0, -0.02, 0.16, skip=('back',))
    g.box(FR, ebc, u0 - 0.14, u1 + 0.14, y1, y1 + 0.14, -0.02, 0.16, skip=('back',))
    g.box(FR, ebc, u0 - 0.14, u0, y0, y1, -0.02, 0.16, skip=('back', 'top', 'bottom'))
    g.box(FR, ebc, u1, u1 + 0.14, y0, y1, -0.02, 0.16, skip=('back', 'top', 'bottom'))
g.wall(S, ebc, 0.0, ebc.len, PH, TOP, holes)

# ---- the portal itself (s 19.0-29.0, 3 storeys, 4.5 m deep): frame ep, u from the west edge
ep = E(outer.at(P0), outer.at(P1), P)
uS = outer.at(PS); uS = (uS[0] - ep.a[0]) * ep.t[0] + (uS[1] - ep.a[1]) * ep.t[1]
UL = ep.len
# soffit (underside of storey 4) from the facade line back to the recess wall
front = [outer.at(s) for s in outer.samples(P0, P1)]
soffit = front + [(ep.p(UL, 0, -PD)[0], ep.p(UL, 0, -PD)[2]), (ep.p(0, 0, -PD)[0], ep.p(0, 0, -PD)[2])]
g.flat(CAP, soffit, PH, up=False)                    # dark soffit (photos)
g.band(LEDGE, front, P, PH - 0.12, PH, 0.04, 0.0, faces=('front', 'bottom', 'ends'))   # drip edge of the soffit
for f in (0.4, 0.55, 0.7, 0.85):
    g.box(LAMP, ep, UL * f - 0.3, UL * f + 0.3, PH - 0.05, PH - 0.001, -PD * 0.5 - 0.3, -PD * 0.5 + 0.3, skip=('top',))

# glass stair (west, round 2 after the lead review): a quarter-round glazed volume standing INSIDE the portal. It
# curves from the west jamb on the facade line (u 0, w 0) back to the recess wall (u SR, w -PD), bulging into the
# recess (faces NE). Dense white grid: mullions about 0.75 m, rails at the floors and about every 1.2 m
# (Mapillary 1151522854154273 / 1640690657834239).
SR, NB = 3.4, 6
qa = [(SR * math.sin(math.pi / 2 * k / NB), -PD + PD * math.cos(math.pi / 2 * k / NB)) for k in range(NB + 1)]
qc = ep.p(0, 0, -PD)
rails = [1.2, 2.4, 3.4, G, G + 1.2, G + 2.2, Y(2), Y(2) + 1.2, Y(2) + 2.2]
for k in range(NB):
    a_, b_ = ep.p(qa[k][0], 0, qa[k][1]), ep.p(qa[k + 1][0], 0, qa[k + 1][1])
    mm = ep.p((qa[k][0] + qa[k + 1][0]) / 2, 0, (qa[k][1] + qa[k + 1][1]) / 2)
    es = E((a_[0], a_[2]), (b_[0], b_[2]), n=(mm[0] - qc[0], mm[2] - qc[2]))
    g.glazing(es, 0.0, es.len, 0.0, PH, 0.0, SFR, glass(0.6), fw=0.07, fd=0.07, mv=[es.len / 2],
              mh=rails, mw=0.07)
    g.box(SFR, es, -0.01, es.len + 0.01, 0.0, 0.35, -0.05, 0.1, skip=('back',))          # base rail
qring = [(p[0], p[2]) for p in (ep.p(u, 0, w) for u, w in qa)]
g.band(SFR, qring, None, PH - 0.35, PH, 0.08, 0.0, faces=('front', 'bottom'),
       normals=[((qring[k][0] + qring[k + 1][0]) / 2 - qc[0], (qring[k][1] + qring[k + 1][1]) / 2 - qc[2]) for k in range(NB)])
# siding drum segment (east jamb): quarter ellipse from the facade (u UL, w 0) back to the recess wall (u UL-3, w -PD)
RU, NS, JR = 2.2, 8, 0.8          # siding volume starts JR behind the facade (salmon jamb return, Mapillary 1640690657834239)
arc = [(UL - RU * math.sin(math.pi / 2 * k / NS), -PD + (PD - JR) * math.cos(math.pi / 2 * k / NS)) for k in range(NS + 1)]
ej = E(ep.p(UL, 0, 0.0)[::2], ep.p(UL, 0, -JR)[::2], n=(-ep.t[0], -ep.t[1]))
g.rect(S, ej, 0.0, JR, 0.0, PH)
for k in range(NS):
    a, b = ep.p(arc[k][0], 0, arc[k][1]), ep.p(arc[k + 1][0], 0, arc[k + 1][1])
    mid = ((arc[k][0] + arc[k + 1][0]) / 2, (arc[k][1] + arc[k + 1][1]) / 2)
    # outward = away from the ellipse centre (u UL, w -PD) -> toward the recess
    ctr = ep.p(UL, 0, -PD); mm = ep.p(mid[0], 0, mid[1])
    es = E((a[0], a[2]), (b[0], b[2]), n=(mm[0] - ctr[0], mm[2] - ctr[2]))
    holes = []
    if k in (3, 4):     # small punched windows in the siding (storeys 2-3)
        for f in (1, 2):
            holes.append((es.len / 2 - 0.5, es.len / 2 + 0.5, Y(f) + 0.9, Y(f) + 2.3))
            g.window(es, es.len / 2 - 0.5, es.len / 2 + 0.5, Y(f) + 0.9, Y(f) + 2.3, SIDING, FR, glass(), depth=0.12, fw=0.06, fd=0.05)
    g.wall(SIDING, es, 0.0, es.len, 0.3, PH, holes)
    g.rect(MECH, es, 0.0, es.len, 0.0, 0.3, 0.03)
    g.box(MECH, es, 0, es.len, 0.27, 0.3, 0.0, 0.03, skip=('back', 'bottom', 'left', 'right'))

# recess back wall between the glass stair and the siding volume: glazed doors, a solid grey balcony band at
# storey 2 (projecting 0.6 m), dark lobby glazing above (Mapillary 1151522854154273)
eb = E(ep.p(SR, 0, -PD)[::2], ep.p(UL - RU, 0, -PD)[::2], n=ep.n)
LB = eb.len
nd = max(2, round(LB / 1.1))
g.glazing(eb, 0.0, LB, 0.0, 3.6, 0.0, SFR, 'glassLit_storefront', fw=0.09, fd=0.08, mv=[LB * k / nd for k in range(1, nd)], mh=[2.5], mw=0.07)
g.rect(MECH, eb, 0.0, LB, 3.6, G, 0.0)
g.box(MECH, eb, 0.0, LB, G, G + 1.15, 0.0, 0.6, skip=('back',))
g.rect(MECH, eb, 0.0, LB, G, G + 1.15, 0.0)
g.glazing(eb, 0.0, LB, G + 1.15, PH, 0.0, SFR, glass(0.7), fw=0.08, fd=0.07, mv=[LB * k / nd for k in range(1, nd)], mh=[Y(2) + 0.2], mw=0.07)

# dense zone and east flank
zone(outer, P1, DN1, 2.0)
zone(outer, DN1, outer.len, 2.6)
for y in [BAND5] + LEDGES: ledge_run(outer, DN1, outer.len, y, h=0.22 if y != BAND5 else 0.3)
cap_brown(outer, 0.0, BC0)
cap_brown(outer, BC0, BC1, RIM_HI)
cap_brown(outer, BC1, outer.len)

# ================================================================ INNER ARC (WV quad; aerial + far obliques only)
zone(inner, 0.0, 11.0, 2.6, upper='curtain')
zone(inner, 11.0, 28.0, 2.0)
zone(inner, 28.0, inner.len, 2.2, upper='curtain')
cap_stone(inner, 0.0, inner.len)

# ================================================================ EAST END (aerial only)
L3 = east.len
zone(east, 0.0, L3 * 0.25, 2.2)
zone(east, L3 * 0.25, L3 * 0.75, 9.0, upper='curtain')
zone(east, L3 * 0.75, L3, 2.2)
cap_brown(east, 0.0, L3)

# ================================================================ SW SIDE (party wall with A South + exposed stub)
stub0 = sw.len - math.dist(C_W, sw.pts[-2])
zone(sw, 0.0, stub0, 2.6, ground='wall', upper='punch', upper_from=7)
es_stub = zone(sw, stub0, sw.len, 3.3, ground='store', upper='curtain', upper_from=5,
               chord_hook=lambda e, i, holes: [window_at(e, e.len / 2, Y(f), WIN['w'], WIN['h'], WIN['sill'], holes=holes) for f in range(1, 5)])
ledge_run(sw, stub0, sw.len, BAND5, h=0.45, out=0.5)
cap_stone(sw, 0.0, sw.len)

# ================================================================ ROOF
g.flat(ROOF, P, TOP)
pen = [(-302.1, 220.3), (-297.2, 228.0), (-303.5, 233.6), (-310.6, 227.5)]
g.prism(S, pen, TOP, PENT - 0.1, top_mat=ROOF)
cx, cz = sum(p[0] for p in pen) / 4, sum(p[1] for p in pen) / 4
for i in range(4):
    a, b = pen[i], pen[(i + 1) % 4]
    e = E(a, b, n=((a[0] + b[0]) / 2 - cx, (a[1] + b[1]) / 2 - cz))
    g.box(MECH, e, 0.4, e.len - 0.4, PENT - 1.6, PENT - 0.6, 0.0, 0.04, skip=('back',))          # louvre band
    g.box(LEDGE, e, -0.08, e.len + 0.08, PENT - 0.1, PENT + 0.1, -0.3, 0.08, skip=('back',))      # coping
for (x, z, w, d, h, rot) in [(-304.5, 227.0, 2.4, 1.6, 1.4, 0.7), (-301.5, 226.5, 1.4, 1.4, 1.0, 0.7)]:
    e = E((x, z), (x + math.cos(rot), z + math.sin(rot)), n=(-math.sin(rot), math.cos(rot)))
    g.box(MECH, e, -w / 2, w / 2, PENT + 0.1, PENT + 0.1 + h, -d / 2, d / 2, skip=('bottom',))
for (x, z, w, d, h, rot) in [(-286.5, 217.5, 3.0, 2.0, 1.6, 0.35), (-280.0, 219.0, 2.2, 1.6, 1.3, 0.2), (-292.0, 220.5, 1.4, 1.4, 1.1, 0.5),
                             (-274.0, 220.0, 1.2, 1.2, 0.9, 0.0), (-296.0, 216.0, 1.0, 1.0, 0.8, 0.6), (-284.0, 224.0, 0.8, 0.8, 0.7, 0.0)]:
    e = E((x, z), (x + math.cos(rot), z + math.sin(rot)), n=(-math.sin(rot), math.cos(rot)))
    g.box(MECH, e, -w / 2, w / 2, TOP, TOP + h, -d / 2, d / 2, skip=('bottom',))
g.cyl(WHITE, -281.0, 214.5, 1.1, TOP, TOP + 1.8, 14)

# ------------------------------------------------------------------------------------------- output
objs = g.emit('wvaN', M)
print('TRIS', SLUG, g.tris(), 'objects', len(objs))
bpy.ops.wm.save_mainfile()
