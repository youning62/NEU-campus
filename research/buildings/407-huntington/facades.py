"""407 Huntington Avenue (OSM w29615859) - headless Blender generator. Re-runnable:
  blender -b assets/blender/westvillage/407-huntington.blend --python research/buildings/407-huntington/facades.py
  blender -b assets/blender/westvillage/407-huntington.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/407-huntington.glb
Reads facade-all.json (levels, colours, windows per facade, bays, towers, entrances, roof units); see spec.md.
Everything is geometry: rusticated limestone base (real joints), projecting string course and top sill course,
1-over-1 sash windows in reveals with frames, meeting rails and sills, arched ground windows, three-sided angled bays,
round corner towers (facetted, with windows, rings and the NE dome), red-brick frieze, stepped cornice + parapet,
arched / hooded / canopied entrances with steps, black fire escapes, roof screens, penthouse, bulkhead, skylight.
"""
import json
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bkit  # noqa: E402
from bkit import Frame  # noqa: E402

SPEC = json.load(open(os.path.join(HERE, 'facade-all.json')))
LV, COL = SPEC['levels'], SPEC['colours']

bkit.clear_scene()
M = bkit.Mesh()
BRICK = M.mat('brick_buff_407', COL['brick_buff'], rough=0.9)
LIME = M.mat('limestone_rustic_407', COL['limestone'], rough=0.85)
FRIEZE = M.mat('brick_frieze_red_407', COL['frieze_red'], rough=0.9)
TRIM = M.mat('cast_stone_trim_407', COL['trim'], rough=0.8)
DARK = M.mat('metal_dark_407', COL['frame'], rough=0.55, metal=0.3)
GLASS = M.mat('glass_407', COL['glass'], rough=0.08)
GLASSL = M.mat('glassLit_407', COL['glass'], rough=0.08)
ROOF = M.mat('roof_membrane_407', COL['roof'], rough=0.95)
MECH = M.mat('metal_grey_407', COL['mech'], rough=0.6, metal=0.4)
RED = M.mat('canopy_red_407', COL['canopy'], rough=0.8)
WOOD = M.mat('wood_brown_407', COL['wood'], rough=0.7)
LAMP = M.mat('lamp_407', '#fff2d0', emit='#fff2d0')

# footprint as the facade edges of mapillary.json (u positions in facade-all.json refer to these)
POLY = [(-209.1, 43.4), (-169.2, 22.3), (-190.8, 10.3), (-204.3, 35.1), (-214.4, 29.6), (-206.5, 27.1),
        (-196.2, 7.8), (-209.4, 1.8), (-226.2, 35.2)]
EDGE_ID = {0: 0, 1: 1, 2: 2, 3: 3, 4: None, 5: 4, 6: 5, 7: 6, 8: 7}   # polygon edge index -> facade id

GW, UW = LV['ground_win'], LV['upper_win']
SC0, SC1 = LV['string_course']
TS0, TS1 = LV['top_sill_course']
FLOORS = LV['floors']
UPPER_ROWS = [(4.7, 6.2), (7.4, 8.9), (10.1, 11.6), (12.9, 14.5)]     # measured on f6_0 (spec levels._measured)
GROUND_ROW = (GW['sill'], GW['sill'] + GW['h'])
BASE_ROW = tuple(LV['basement_win'])
WALL_TOP = LV['wall_top']
CO0, CO1, CO_D = LV['cornice']
PA0, PA1 = LV['parapet']
FR0, FR1 = LV['frieze'][0], LV['frieze'][1]
COURSE = 0.42           # rustication course height (base 0 .. string course)
R_UP, R_GR = 0.12, 0.16  # window reveal depths
lit = [0]


def is_lit():
    lit[0] = (lit[0] * 1103515245 + 12345) & 0x7fffffff
    return (lit[0] >> 8) % 100 < 30


def free_spans(u0, u1, ya, yb, holes):
    """u intervals of [u0,u1] not covered by holes overlapping the y band [ya, yb]."""
    cuts = sorted((h[0], h[1]) for h in holes if h[2] < yb - 1e-4 and h[3] > ya + 1e-4)
    out, u = [], u0
    for a, b in cuts:
        if a > u + 1e-4:
            out.append((u, min(a, u1)))
        u = max(u, b)
    if u1 > u + 1e-4:
        out.append((u, u1))
    return out


def rusticated(F, u0, u1, y0, y1, holes, m=LIME):
    """banded rustication: limestone courses at v=0 with 3 cm deep, 3 cm high horizontal joints."""
    g, gh = 0.03, 0.03
    joints = []
    y = y0 + COURSE
    while y < y1 - 0.15:
        joints.append(y)
        y += COURSE
    edges = [y0] + joints + [y1]
    for i in range(len(edges) - 1):
        ya = edges[i] + (gh / 2 if i > 0 else 0)
        yb = edges[i + 1] - (gh / 2 if i + 1 < len(edges) - 1 else 0)
        F.wall_holes(M, m, u0, u1, ya, yb, holes)
    for yj in joints:
        for a, b in free_spans(u0, u1, yj - gh / 2, yj + gh / 2, holes):
            F.wall(M, m, a, b, yj - gh / 2, yj + gh / 2, -g)
            F.reveal(M, m, a, b, yj - gh / 2, yj + gh / 2, g, sides='ud')   # joint lips


def sash(F, ua, ub, ya, yb, r, arched=False, mullion=False):
    """1-over-1 sash window in a reveal, dark frame + meeting rail; optional round head (ground floor)."""
    if not arched:
        F.window(M, BRICK if ya > SC1 else LIME, DARK, GLASSL if is_lit() else GLASS, ua, ub, ya, yb, recess=r,
                 fw=0.07, fd=0.05, mh=(0.5,), mv=(0.5,) if mullion else (), lod=lod_of(ya))
        return
    # segmental-headed (r3, portal6 view): rectangular part + arc of rise SEG_RISE; spandrels filled by arch_fill()
    ys = yb - SEG_RISE
    m = LIME
    F.reveal(M, m, ua, ub, ya, ys, r, sides='lrd')
    arc = arch_pts(ua, ub, ys, 10, SEG_RISE)
    for (u_a, y_a), (u_b, y_b) in zip(arc, arc[1:]):   # arch soffit
        M.quad(m, F.P(u_b, y_b, -r), F.P(u_b, y_b, 0), F.P(u_a, y_a, 0), F.P(u_a, y_a, -r))
    gm = GLASSL if is_lit() else GLASS
    F.wall(M, gm, ua, ub, ya, ys, -r)
    M.poly(gm, [F.P(u, y, -r) for (u, y) in arc][::-1])                          # arched head glass
    F.fbox(M, DARK, ua, ub, ya, ya + 0.07, -r, -r + 0.05, 'nu')
    F.fbox(M, DARK, ua, ub, ys - 0.04, ys + 0.04, -r, -r + 0.05, 'nud')
    F.fbox(M, DARK, ua, ub, (ya + ys) / 2 - 0.03, (ya + ys) / 2 + 0.03, -r, -r + 0.05, 'nud')
    for u in (ua + 0.035, ub - 0.035, (ua + ub) / 2):
        F.fbox(M, DARK, u - 0.035, u + 0.035, ya, ys, -r, -r + 0.05, 'nlr')


def arch_pts(ua, ub, ys, n, rise=None):
    """points of a segmental arch (semicircle if rise is None) from (ua, ys) over the crown (uc, ys+rise) to (ub, ys)."""
    c, uc = (ub - ua), (ua + ub) / 2
    rise = c / 2 if rise is None else rise
    Rr = (c * c / 4 + rise * rise) / (2 * rise)
    yc = ys + rise - Rr
    a0 = math.atan2(ys - yc, ua - uc)
    a1 = math.atan2(ys - yc, ub - uc)
    return [(uc + Rr * math.cos(a0 + (a1 - a0) * i / n), yc + Rr * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def arch_fill(F, m, ua, ub, ys, yb, v=0.0, rise=None):
    """wall pieces between a rectangular hole (ua..ub, up to yb) and its arched head springing at ys."""
    arc = arch_pts(ua, ub, ys, 10, rise)
    uc = (ua + ub) / 2
    for corner, part in (((ua, yb), arc[:6]), ((ub, yb), arc[5:])):
        for (u_a, y_a), (u_b, y_b) in zip(part, part[1:]):
            tri = [F.P(corner[0], corner[1], v), F.P(u_a, y_a, v), F.P(u_b, y_b, v)]
            # orient to face +n
            (x0, _, z0), (x1, _, z1), (x2, _, z2) = tri
            M.poly(m, tri if ((u_a - corner[0]) * (y_b - corner[1]) - (u_b - corner[0]) * (y_a - corner[1])) > 0 else tri[::-1])
    _ = uc


SEG_RISE = 0.22   # rise of the segmental window heads


def hood(F, ua, ub, ys, rise, t=0.14, proud=0.08, ears=True, m=LIME):
    """moulded hood following a segmental arch (front + top faces), with ear blocks at the springs."""
    inner = arch_pts(ua, ub, ys, 10, rise)
    outer = [(u, y + t) for (u, y) in inner]
    for (a0, b0), (a1, b1), (c0, d0), (c1, d1) in zip(inner, inner[1:], outer, outer[1:]):
        M.quad(m, F.P(a0, b0, proud), F.P(a1, b1, proud), F.P(c1, d1, proud), F.P(c0, d0, proud))
        M.quad(m, F.P(c0, d0, proud), F.P(c1, d1, proud), F.P(c1, d1, 0), F.P(c0, d0, 0))
        M.quad(m, F.P(a1, b1, 0), F.P(a1, b1, proud), F.P(a0, b0, proud), F.P(a0, b0, 0))
    if ears:
        for s0 in (ua - 0.16, ub + 0.02):
            F.fbox(M, m, s0, s0 + 0.14, ys - 0.22, ys + 0.06, -0.01, proud + 0.03, 'nlrud')


def lod_of(ya):
    """detail by height: floors 1-2 (rows up to 4.7) A, floor 3 (row 7.4) B, floors 4-5 (rows 10.1, 12.9) C."""
    return 'A' if ya < 7.0 else 'B' if ya < 9.5 else 'C'


def sill(F, ua, ub, y, proud=0.06, h=0.08, ov=0.06, m=TRIM):
    F.fbox(M, m, ua - ov, ub + ov, y - h, y, -0.02, proud, 'nlrud' if lod_of(y) != 'C' else 'nu')


def courses(F, u0, u1, frieze, ext0=0.0, ext1=0.0, drum=None):
    """string course, top sill course, frieze, cornice and parapet along u0..u1 of frame F (extended at the ends)."""
    a, b = u0 - ext0, u1 + ext1
    F.fbox(M, LIME, a - 0.12 * (ext0 > 0), b + 0.12 * (ext1 > 0), SC0, SC1, -0.02, 0.12, 'nlrud')          # string course
    F.fbox(M, TRIM, a - 0.05 * (ext0 > 0), b + 0.05 * (ext1 > 0), TS0, TS1, -0.02, 0.05, 'nlrud')          # top sill course
    if frieze:
        F.wall(M, FRIEZE, u0, u1, FR0, FR1, 0.005)
    # stepped cornice: bed mould, corona, cyma
    for (y0, y1, d) in ((CO0, CO0 + 0.1, 0.12), (CO0 + 0.1, CO1, CO_D)):     # zone C: simple extrusions
        F.fbox(M, TRIM, a - d * (ext0 > 0), b + d * (ext1 > 0), y0, y1, -0.02, d, 'nlrud' if (ext0 > 0 or ext1 > 0) else 'nud')
    if drum:   # bay rising above the cornice (r3, f6_0): brick drum + simple cap cornice
        F.wall(M, BRICK, a, b, CO1, drum - 0.25)
        F.fbox(M, TRIM, a - 0.15 * (ext0 > 0), b + 0.15 * (ext1 > 0), drum - 0.25, drum, -0.02, 0.15, 'nlrud')
        return
    F.fbox(M, BRICK, a, b, CO1, PA1, -0.3, 0.0, 'nsu')
    F.fbox(M, TRIM, a - 0.03, b + 0.03, PA1, PA1 + 0.05, -0.33, 0.03, 'nud')


def facade_face(F, u0, u1, windows, base='rustic', frieze=False, entrances=(), arched=(), paired=(), ground=True,
                courses_on=True, ext=(0.0, 0.0), top=WALL_TOP, narrow=1.0, drum=None):
    """one wall plane u0..u1: base (rusticated limestone or plain brick) to the string course, brick above, windows
    on axis list `windows` (u centres) on every floor; entrances replace the ground + basement window on their axis."""
    holes_b, holes_u, wins = [], [], []
    ent_axes = [e['u'] for e in entrances]
    for u in windows:
        w = UW['w'] * narrow
        pair = any(abs(u - p) < 0.05 for p in paired)
        for (ya, yb) in UPPER_ROWS:
            if pair:
                for s in (-1, 1):
                    c = u + s * 0.5 * narrow
                    holes_u.append((c - 0.42 * narrow, c + 0.42 * narrow, ya, yb)); wins.append(('u', holes_u[-1]))
            else:
                holes_u.append((u - w / 2, u + w / 2, ya, yb)); wins.append(('u', holes_u[-1]))
        if any(abs(u - e) < 0.3 for e in ent_axes):
            continue
        gw = GW['w'] * narrow
        if ground:
            arc = any(abs(u - a) < 0.3 for a in arched)
            holes_b.append((u - gw / 2, u + gw / 2, GROUND_ROW[0], GROUND_ROW[1] + (SEG_RISE if arc else 0)))
            wins.append(('ga' if arc else 'g', holes_b[-1]))
            holes_b.append((u - gw / 2, u + gw / 2, BASE_ROW[0], BASE_ROW[1])); wins.append(('b', holes_b[-1]))
    for e in entrances:
        y_t = e.get('step', 0.3)
        holes_b.append((e['u'] - e['w'] / 2, e['u'] + e['w'] / 2, y_t, y_t + e['h']))
    # walls
    if base == 'rustic':
        rusticated(F, u0, u1, 0, SC0, holes_b)
    else:
        F.wall_holes(M, BRICK, u0, u1, 0, SC0, holes_b)
    F.wall(M, LIME if base == 'rustic' else BRICK, u0, u1, SC0, SC1, -0.02)   # behind the string course
    F.wall_holes(M, BRICK, u0, u1, SC1, top, holes_u)
    # arched ground windows: fill the spandrels above the round heads
    for kind, h in wins:
        if kind == 'ga':
            arch_fill(F, LIME, h[0], h[1], h[3] - SEG_RISE, h[3], rise=SEG_RISE)
    for kind, h in wins:
        ua, ub, ya, yb = h
        if kind == 'u':
            sash(F, ua, ub, ya, yb, R_UP)
            sill(F, ua, ub, ya)
        elif kind == 'g':
            sash(F, ua, ub, ya, yb, R_GR)
            sill(F, ua, ub, ya, 0.08, 0.1, 0.08, LIME)
        elif kind == 'ga':
            sash(F, ua, ub, ya, yb, R_GR, arched=True)
            sill(F, ua, ub, ya, 0.08, 0.1, 0.08, LIME)
            # moulded segmental hood with ears + keystone (portal6 view)
            hood(F, ua - 0.1, ub + 0.1, yb - SEG_RISE + 0.02, SEG_RISE + 0.03)
            F.fbox(M, TRIM, (ua + ub) / 2 - 0.11, (ua + ub) / 2 + 0.11, yb - 0.04, yb + 0.22, -0.01, 0.12, 'nlrud')
        elif kind == 'b':
            F.window(M, LIME, DARK, GLASS, ua, ub, ya, yb, recess=0.15, fw=0.05, fd=0.04, mv=(0.5,))
    for e in entrances:
        entrance(F, e)
    if courses_on:
        courses(F, u0, u1, frieze, *ext, drum=drum)
    return F


def portal(F, e):
    """segmental-arched portal (f6, f7; r3 from portal6/portal7 views): opening between panelled pilasters with
    plinths and capitals, moulded hood over pilasters + opening, keystone, wooden double door + 3-light transom,
    limestone step; optional carved crest + architrave around the paired window above (f6)."""
    u, w, h, rise, pw = e['u'], e['w'], e['h'], e['rise'], e['pilaster']
    yt = e.get('step', 0.3)
    ua, ub = u - w / 2, u + w / 2
    yc = yt + h
    ys = yc - rise
    d = 0.5
    arc = arch_pts(ua, ub, ys, 12, rise)
    F.reveal(M, LIME, ua, ub, yt, ys, d, sides='lr')
    for (u_a, y_a), (u_b, y_b) in zip(arc, arc[1:]):                                # arch soffit
        M.quad(LIME, F.P(u_b, y_b, -d), F.P(u_b, y_b, 0), F.P(u_a, y_a, 0), F.P(u_a, y_a, -d))
    arch_fill(F, LIME, ua, ub, ys, yc, rise=rise)
    F.fbox(M, LIME, ua, ub, 0, yt, -d, 0, 'u')                                        # threshold
    # door: two panelled leaves, transom bar, 3-light transom under the arch
    yd = yt + 2.45
    F.wall(M, DARK, ua, ub, yt, yd, -d)                                              # near-black door (photo)
    F.fbox(M, DARK, u - 0.03, u + 0.03, yt, yd, -d, -d + 0.05, 'nlr')
    for s_ in (-1, 1):
        c = u + s_ * w / 4
        F.fbox(M, DARK, c - w / 4 + 0.12, c + w / 4 - 0.12, yt + 0.2, yt + 0.95, -d, -d + 0.035, 'nlrud')
        F.wall(M, GLASS, c - w / 4 + 0.16, c + w / 4 - 0.16, yt + 1.15, yd - 0.2, -d + 0.01)
        F.fbox(M, DARK, c - 0.12 * s_ - 0.02, c - 0.12 * s_ + 0.02, yt + 0.95, yt + 1.1, -d, -d + 0.07, 'nlrud')   # pulls
    F.fbox(M, DARK, ua, ub, yd, yd + 0.14, -d, -d + 0.08, 'nlrud')
    M.poly(GLASSL, [F.P(ua, yd + 0.14, -d + 0.01), F.P(ub, yd + 0.14, -d + 0.01)] +
           [F.P(uu, yy, -d + 0.01) for (uu, yy) in arc[::-1]])
    for k in (1, 2):
        uu = ua + w * k / 3
        top = max(y for (x_, y) in arc if abs(x_ - uu) < w / 10) if any(abs(x_ - uu) < w / 10 for (x_, y) in arc) else ys
        F.fbox(M, DARK, uu - 0.04, uu + 0.04, yd + 0.14, top, -d, -d + 0.06, 'nlr')
    # pilasters: plinth, shaft with a raised panel, capital
    for s0 in (ua - pw, ub):
        F.fbox(M, LIME, s0 - 0.04, s0 + pw + 0.04, 0, 0.5, -0.01, 0.22, 'nlru')
        F.fbox(M, TRIM, s0, s0 + pw, 0.5, ys - 0.36, -0.01, 0.16, 'nlr')
        F.fbox(M, TRIM, s0 + 0.1, s0 + pw - 0.1, 0.8, ys - 0.65, 0.16, 0.19, 'nlrud')
        F.fbox(M, TRIM, s0 - 0.06, s0 + pw + 0.06, ys - 0.36, ys, -0.01, 0.25, 'nlrud')
    # hood over the pilasters + opening, keystone
    hood(F, ua - pw - 0.06, ub + pw + 0.06, ys, rise + 0.12, t=0.3, proud=0.22, ears=False, m=TRIM)
    F.fbox(M, TRIM, u - 0.2, u + 0.2, yc - 0.06, min(SC0, yc + 0.75), -0.01, 0.27, 'nlrud')
    # limestone step
    F.fbox(M, LIME, ua - pw, ub + pw, 0, yt, 0, 0.7, 'nlru')
    if e.get('cartouche'):
        ya, yb = UPPER_ROWS[0]
        a0, b0 = u - 0.5 - 0.42 - 0.14, u + 0.5 + 0.42 + 0.14
        for (x0, x1, y0, y1) in ((a0, b0, ya - 0.12, ya), (a0, a0 + 0.14, ya, yb), (b0 - 0.14, b0, ya, yb)):   # architrave
            F.fbox(M, TRIM, x0, x1, y0, y1, -0.01, 0.08, 'nlrud')
        hood(F, a0 - 0.1, b0 + 0.1, yb + 0.05, 0.35, t=0.18, proud=0.14, ears=False, m=TRIM)              # segmental crest
        F.fbox(M, TRIM, u - 0.35, u + 0.35, yb + 0.05, yb + 0.85, -0.01, 0.16, 'nlrud')                   # carved cartouche
        F.fbox(M, TRIM, u - 0.22, u + 0.22, yb + 0.2, yb + 0.7, 0.16, 0.22, 'nlrud')


def entrance(F, e):
    if e['type'] == 'portal':
        portal(F, e)
        return
    u, w, h, t = e['u'], e['w'], e['h'], e['type']
    ua, ub, y0, yb = u - w / 2, u + w / 2, 0.3, 0.3 + h
    d = 0.45
    if t == 'arch':
        ys = yb - w / 2
        F.reveal(M, LIME, ua, ub, y0, ys, d, sides='lr')
        arc = arch_pts(ua, ub, ys, 12)
        for (u_a, y_a), (u_b, y_b) in zip(arc, arc[1:]):
            M.quad(LIME, F.P(u_b, y_b, -d), F.P(u_b, y_b, 0), F.P(u_a, y_a, 0), F.P(u_a, y_a, -d))
        arch_fill(F, LIME, ua, ub, ys, yb)
        F.wall(M, WOOD, ua, ub, y0, ys - 0.1, -d)                                   # double wooden door
        F.fbox(M, DARK, u - 0.03, u + 0.03, y0, ys - 0.1, -d, -d + 0.04, 'nlr')
        for s in (-1, 1):                                                            # door panels
            c = u + s * w / 4
            F.fbox(M, WOOD, c - w / 4 + 0.12, c + w / 4 - 0.12, y0 + 0.3, y0 + 1.0, -d, -d + 0.03, 'nlrud')
            F.wall(M, GLASS, c - w / 4 + 0.15, c + w / 4 - 0.15, y0 + 1.3, ys - 0.4, -d + 0.01)
        F.fbox(M, WOOD, ua, ub, ys - 0.1, ys, -d, -d + 0.06, 'nud')                  # transom bar
        M.poly(GLASSL, [F.P(uu, max(yy, ys), -d + 0.01) for (uu, yy) in arc][::-1])  # fanlight
        # surround: rusticated pilasters, archivolt, keystone, entablature
        for s in (ua - 0.45, ub):
            F.fbox(M, LIME, s, s + 0.45, 0, ys, 0, 0.15, 'nlr')
        for (u_a, y_a), (u_b, y_b) in zip(arch_pts(ua - 0.3, ub + 0.3, ys, 12), arch_pts(ua - 0.3, ub + 0.3, ys, 12)[1:]):
            M.quad(LIME, F.P(u_a, y_a, 0.15), F.P(u_b, y_b, 0.15), F.P(u_b, y_b + 0.3, 0.15), F.P(u_a, y_a + 0.3, 0.15))
        F.fbox(M, TRIM, u - 0.2, u + 0.2, yb - 0.05, yb + 0.55, -0.01, 0.22, 'nlrud')
        F.fbox(M, LIME, ua - 0.6, ub + 0.6, yb + 0.45, yb + 0.7, -0.01, 0.28, 'nlrud')
        if e.get('cartouche'):
            F.fbox(M, TRIM, u - 0.55, u + 0.55, yb + 0.7, yb + 1.35, -0.01, 0.14, 'nlrud')
    else:
        F.reveal(M, LIME, ua, ub, y0, yb, d, sides='lru')
        F.wall(M, WOOD, ua, ub, y0, yb, -d)
        F.wall(M, GLASS, ua + 0.2, ub - 0.2, y0 + 1.0, yb - 0.5, -d + 0.01)
        F.fbox(M, WOOD, ua, ub, yb - 0.45, yb - 0.38, -d, -d + 0.05, 'nud')
        F.fbox(M, LIME, ua - 0.3, ub + 0.3, yb, yb + 0.35, -0.01, 0.12, 'nlrud')      # lintel block
        for s in (ua - 0.3, ub):
            F.fbox(M, LIME, s, s + 0.3, y0, yb, -0.01, 0.1, 'nlr')
        if t == 'hood':                                                              # brown wooden door hood
            F.fbox(M, WOOD, ua - 0.4, ub + 0.4, yb + 0.35, yb + 0.6, 0, 0.9, 'nlrud')
            M.poly(WOOD, [F.P(ua - 0.4, yb + 0.6, 0.9), F.P(ub + 0.4, yb + 0.6, 0.9), F.P(u, yb + 1.1, 0.0)])
            for s in (ua - 0.3, ub + 0.3):
                F.fbox(M, WOOD, s - 0.06, s + 0.06, yb - 0.3, yb + 0.35, 0, 0.6, 'nlrd')
        if t == 'canopy':                                                            # red canopy on two posts
            F.fbox(M, RED, ua - 0.5, ub + 0.5, yb + 0.15, yb + 0.5, 0, 2.6, 'nlrud')
            for s in (ua - 0.3, ub + 0.3):
                p = F.P(s, 0, 2.5)
                M.cyl(DARK, p[0], p[2], 0.05, 0, yb + 0.15, seg=8)
            M.box(LAMP, F.P(u, yb + 0.13, 1.2), (0.4, 0.04, 0.4), F.rot, faces=('-y',))
    # limestone steps up to the raised ground floor
    F.fbox(M, LIME, ua - 0.4, ub + 0.4, 0, 0.15, 0, 0.9, 'nlru')
    F.fbox(M, LIME, ua - 0.2, ub + 0.2, 0.15, 0.3, 0, 0.5, 'nlru')
    F.fbox(M, LIME, ua, ub, 0.0, 0.3, -d, 0, 'u')


def fire_escape(F, ua, ub):
    dep = 1.0
    for yf in FLOORS:
        F.fbox(M, DARK, ua, ub, yf - 0.05, yf, 0, dep, 'nlrud')                      # grated platform
        F.fbox(M, DARK, ua, ub, yf + 0.95, yf + 1.0, dep - 0.04, dep, 'nlrud')        # top rail
        F.fbox(M, DARK, ua, ub, yf + 0.45, yf + 0.48, dep - 0.03, dep, 'nud')         # mid rail
        for s in (ua, ub - 0.04):
            F.fbox(M, DARK, s, s + 0.04, yf + 0.0, yf + 1.0, 0, dep, 'nlru')          # end rails
        for k in (range(int((ub - ua) / 0.6) + 1) if yf < 7.0 else ()):
            uu = ua + k * (ub - ua) / max(1, int((ub - ua) / 0.6))
            F.fbox(M, DARK, uu - 0.012, uu + 0.012, yf, yf + 0.95, dep - 0.03, dep - 0.006, 'nlr')
    for y0, y1 in zip(FLOORS, FLOORS[1:]):                                           # stairs between platforms
        a = F.P(ua + 0.25, y0, dep * 0.5)
        b = F.P(ub - 0.25, y1, dep * 0.5)
        for dv in (-0.3, 0.3):
            pa = F.P(ua + 0.25, y0, dep * 0.5 + dv)
            pb = F.P(ub - 0.25, y1, dep * 0.5 + dv)
            M.quad(DARK, pa, pb, (pb[0], pb[1] + 0.2, pb[2]), (pa[0], pa[1] + 0.2, pa[2]))
            M.quad(DARK, (pa[0], pa[1] + 0.2, pa[2]), (pb[0], pb[1] + 0.2, pb[2]), pb, pa)
        _ = (a, b)
    # drop ladder below the lowest platform
    for s in (ua + 0.2, ua + 0.6):
        F.fbox(M, DARK, s - 0.02, s + 0.02, FLOORS[0] - 2.3, FLOORS[0], dep - 0.3, dep - 0.26, 'nslr')


# ---------------------------------------------------------------- towers (shared by facades)
TOWERS = []
for t in SPEC['towers']:
    TOWERS.append(t)
JS_TOWERS = [(-209.14, 41.61), (-172.35, 22.27), (-208.66, 3.89), (-224.44, 34.6)]   # centres (must match the JS colliders)


def in_poly(p, poly):
    x, z = p
    c = False
    for i in range(len(poly)):
        (x0, z0), (x1, z1) = poly[i], poly[(i + 1) % len(poly)]
        if (z0 > z) != (z1 > z) and x < x0 + (z - z0) * (x1 - x0) / (z1 - z0):
            c = not c
    return c


def tower(t, centre, adj, vi):
    cx, cz = centre
    r, top = t['r'], t['top']
    n = 14
    pts = [(cx + r * math.cos(2 * math.pi * (i + 0.5) / n), cz + r * math.sin(2 * math.pi * (i + 0.5) / n)) for i in range(n)]
    area = sum(pts[i][0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * pts[i][1] for i in range(n))
    if area > 0:
        pts = pts[::-1]
    out_dir = (t['at'][0] - cx, t['at'][1] - cz)
    L = math.hypot(*out_dir)
    out_dir = (out_dir[0] / L, out_dir[1] / L)
    frames = []
    for i in range(n):
        a, b = pts[i], pts[(i + 1) % n]
        F = Frame(a, b)
        mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        cx0, cz0 = POLY[vi]
        dd = [(mid[0] - cx0) * nn[0] + (mid[1] - cz0) * nn[1] for nn in (normals[(vi - 1) % n_edges], normals[vi])]
        if max(dd) < -0.05:          # behind both adjacent walls: inside the building
            continue
        frames.append(F)
    # window facets: closest to the corner bisector and to each adjacent facade normal
    wf = set()
    for d in [out_dir] + adj:
        best = max(frames, key=lambda F: F.n[0] * d[0] + F.n[1] * d[1])
        if best.n[0] * d[0] + best.n[1] * d[1] > 0.8:
            wf.add(id(best))
    frieze = t['corner'] != 'NE (f0/f1)'
    for F in frames:
        win = [F.len / 2] if id(F) in wf else []
        facade_face(F, 0, F.len, win, base='rustic', frieze=frieze, courses_on=False, top=top - 0.25 if top > PA1 else WALL_TOP,
                    narrow=min(0.85, (F.len - 0.25) / 1.05))
        ext = (0.06, 0.06)
        courses(F, 0, F.len, frieze, *ext) if top <= PA1 else None
        if top > PA1:   # drum rising above the main cornice: courses at main levels, own cornice at the top
            F.fbox(M, LIME, -0.06, F.len + 0.06, SC0, SC1, -0.02, 0.12, 'nlrud')
            F.fbox(M, TRIM, -0.04, F.len + 0.04, TS0, TS1, -0.02, 0.05, 'nlrud')
            if frieze:
                F.wall(M, FRIEZE, 0, F.len, FR0, FR1, 0.005)
            for (y0, y1, dd) in ((CO0, CO0 + 0.1, 0.12), (CO0 + 0.1, CO1, CO_D)):
                F.fbox(M, TRIM, -dd * 0.3, F.len + dd * 0.3, y0, y1, -0.02, dd, 'nud')
            F.fbox(M, TRIM, -0.05, F.len + 0.05, top - 0.25, top, -0.02, 0.15, 'nlrud')
    if top > PA1:
        M.ngon_flat(ROOF if t.get('cap') != 'dome' else DARK, pts, top)
        if t.get('cap') == 'dome':
            ct = t['cap_top']
            k = 5
            for i in range(k):
                a0, a1 = math.pi / 2 * i / k, math.pi / 2 * (i + 1) / k
                M.cyl(DARK, cx, cz, (r + 0.1) * math.cos(a0), top + (ct - top) * math.sin(a0), top + (ct - top) * math.sin(a1),
                      seg=n, r1=max(0.02, (r + 0.1) * math.cos(a1)), top=False)
            M.cyl(DARK, cx, cz, 0.06, ct, ct + 0.5, seg=6)   # finial


# ---------------------------------------------------------------- main facades
def unit(v):
    L = math.hypot(*v)
    return (v[0] / L, v[1] / L)


n_edges = len(POLY)
normals = {}
for i in range(n_edges):
    F = Frame(POLY[i], POLY[(i + 1) % n_edges])
    normals[i] = F.n

TW = {}   # polygon vertex index -> (spec, centre)
for t, c in zip(SPEC['towers'], JS_TOWERS):
    vi = min(range(n_edges), key=lambda k: math.dist(POLY[k], tuple(t['at'])))
    TW[vi] = (t, c)


def circle_roots(F, c, r):
    uc = (c[0] - F.a[0]) * F.t[0] + (c[1] - F.a[1]) * F.t[1]
    dn = (c[0] - F.a[0]) * F.n[0] + (c[1] - F.a[1]) * F.n[1]
    h = math.sqrt(max(0.0, r * r - dn * dn))
    return uc - h, uc + h


SPAN = {}   # edge index -> (u_start, u_end) after trimming at the towers
for i in range(n_edges):
    F = Frame(POLY[i], POLY[(i + 1) % n_edges])
    us, ue = 0.0, F.len
    if i in TW:
        us = circle_roots(F, TW[i][1], TW[i][0]['r'] - 0.02)[1]
    if (i + 1) % n_edges in TW:
        j = (i + 1) % n_edges
        ue = circle_roots(F, TW[j][1], TW[j][0]['r'] - 0.02)[0]
    SPAN[i] = (us, ue)

for i in range(n_edges):
    a, b = POLY[i], POLY[(i + 1) % n_edges]
    F = Frame(a, b)
    US, UE = SPAN[i]
    EX0, EX1 = (0.0 if i in TW else 0.3), (0.0 if (i + 1) % n_edges in TW else 0.3)
    fid = EDGE_ID[i]
    fs = SPEC['facades'].get(str(fid)) if fid is not None else None
    if not fs:
        facade_face(F, US, UE, [], base='brick', ext=(EX0, EX1))
        continue
    if not fs.get('street', False):
        step = fs.get('windows_every', 2.4)
        k = int((F.len - 1.2) / step)
        wins = [1.2 + step * j + (F.len - 1.2 - step * k) / 2 for j in range(k + 1) if 1.0 < 1.2 + step * j + (F.len - 1.2 - step * k) / 2 < F.len - 1.0]
        facade_face(F, US, UE, wins, base='brick', ext=(EX0, EX1))
        continue
    bays = fs.get('bays', [])
    fr = fs.get('frieze')
    ents = fs.get('entrances', [])
    # wall pieces between bays
    cuts = [US] + [x for bb in bays for x in bb] + [UE]
    for j in range(0, len(cuts), 2):
        u0, u1 = cuts[j], cuts[j + 1]
        wins = [u for u in fs['windows'] + fs.get('paired', []) if u0 + 0.55 < u < u1 - 0.55]
        e_here = [e for e in ents if u0 < e['u'] < u1]
        in_fr = bool(fr) and fr[0] <= (u0 + u1) / 2 <= fr[1]
        facade_face(F, u0, u1, wins, base='rustic', frieze=in_fr, entrances=e_here, arched=fs.get('arched_ground', []),
                    paired=fs.get('paired', []), ext=(EX0 if j == 0 else 0.0, EX1 if j + 2 >= len(cuts) else 0.0))
    # three-sided angled bays, 0.9 m projection, 45 degree sides
    for (u0, u1) in bays:
        pj = 0.9
        A, B, C, D = F.P(u0, 0, 0), F.P(u0 + pj, 0, pj), F.P(u1 - pj, 0, pj), F.P(u1, 0, 0)
        in_fr = bool(fr) and fr[0] <= (u0 + u1) / 2 <= fr[1]
        for (p, q, w) in (((A[0], A[2]), (B[0], B[2]), 0.62), ((B[0], B[2]), (C[0], C[2]), None), ((C[0], C[2]), (D[0], D[2]), 0.62)):
            G = Frame(p, q)
            facade_face(G, 0, G.len, [G.len / 2], base='rustic', frieze=in_fr, narrow=(w or 1.0) if w else min(1.0, (G.len - 0.4) / 1.05),
                        ext=(0.15, 0.15), drum=SPEC['bay_drum']['top'])
        M.ngon_flat(ROOF, [(A[0], A[2]), (B[0], B[2]), (C[0], C[2]), (D[0], D[2])], SPEC['bay_drum']['top'])
    if fs.get('fire_escape'):
        fire_escape(F, *fs['fire_escape'])
    if fs.get('roof_screen'):
        rs = fs['roof_screen']
        su0, su1 = rs.get('u', [2.5, F.len - 2.5])
        F.fbox(M, MECH, su0, su1, rs['h'][0], rs['h'][1], -rs['setback'] - 0.08, -rs['setback'], 'nslrud')
        for k in range(int((su1 - su0) / 2.5) + 1):
            uu = su0 + k * (su1 - su0) / max(1, int((su1 - su0) / 2.5))
            F.fbox(M, MECH, uu - 0.04, uu + 0.04, rs['h'][0], rs['h'][1], -rs['setback'] - 0.04, -rs['setback'] + 0.04, 'nlr')

# towers
for vi, (t, c) in TW.items():
    tower(t, c, [normals[vi], normals[(vi - 1) % n_edges]], vi)
    n = 14
    M.ngon_flat(ROOF, [(c[0] + t['r'] * math.cos(2 * math.pi * (k + 0.5) / n), c[1] + t['r'] * math.sin(2 * math.pi * (k + 0.5) / n)) for k in range(n)], CO1 - 0.02)

# ---------------------------------------------------------------- roof (outline trimmed at the towers)
ROOF_RING = []
for i in range(n_edges):
    if i in TW:
        Fp, Fn = Frame(POLY[(i - 1) % n_edges], POLY[i]), Frame(POLY[i], POLY[(i + 1) % n_edges])
        p = Fp.P(SPAN[(i - 1) % n_edges][1], 0)
        q = Fn.P(SPAN[i][0], 0)
        ROOF_RING += [(p[0], p[2]), (q[0], q[2])]
    else:
        ROOF_RING.append(POLY[i])
M.ngon_flat(ROOF, ROOF_RING, CO1)
for u in SPEC['roof_units']:
    ring = [tuple(p) for p in u['poly']]
    if 'pyramid_top' in u:
        M.prism(BRICK, ring, CO1, u['top'] - 0.6, top=False)
        M.prism(TRIM, ring, u['top'] - 0.6, u['top'], top=False)
        cx = sum(p[0] for p in ring) / 4
        cz = sum(p[1] for p in ring) / 4
        area = sum(ring[i][0] * ring[(i + 1) % 4][1] - ring[(i + 1) % 4][0] * ring[i][1] for i in range(4))
        rr = ring if area < 0 else ring[::-1]
        for i in range(4):
            p, q = rr[i], rr[(i + 1) % 4]
            M.poly(GLASSL, [(p[0], u['top'], p[1]), (q[0], u['top'], q[1]), (cx, u['pyramid_top'], cz)])
    elif u['top'] > 21:
        M.prism(BRICK, ring, CO1, u['top'] - 0.3, mtop=ROOF)
        M.prism(TRIM, ring, u['top'] - 0.3, u['top'], mtop=ROOF)
        # louvred vent on the penthouse
        e = Frame(ring[0], ring[1])
        if e.len > 1.5:
            e.fbox(M, MECH, e.len / 2 - 0.6, e.len / 2 + 0.6, u['top'] - 1.6, u['top'] - 0.8, 0, 0.05, 'nlrud')
    else:
        M.prism(MECH, ring, CO1, u['top'], mtop=MECH)

ob = M.build('407_huntington')
print('407 TRIS', bkit.tris(ob), 'materials', len(ob.data.materials))
bpy.ops.wm.save_mainfile()
