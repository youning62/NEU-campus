"""716 Columbus Avenue: every exterior facade as modelled geometry (facade campaign, 2026-12-23).
Headless, re-runnable, builds the .blend from scratch:
  blender -b --python research/buildings/columbus-716/facades.py
  blender -b assets/blender/columbus/columbus-716.blend --python tools/blender/blend2glb.py -- assets/glb/columbus/columbus-716.glb
Measurements and sources: spec.md (rectified Mapillary f0 2137180666881827 / 2366454187523994 at 30 px/m, f1 1695589658651212
and 525190791824574, f6 199193631894467, f2 195862305694537, BPDA BOS-HM1OW-OWA0P-0O05O heights).

Building: 1920s six-storey concrete loft on a U plan (court open to the SE).
- f0 Columbus Ave (NW), f1 Burke St (SW), f7 Benton St (NE): rusticated cast-stone ground storey with base cornice and
  sill course; buff brick floors 2-6; pavilion | 5-6 groups of three windows | pavilion; red brick spandrel panels under the
  group windows on floors 3-6; pavilion piers rise through the parapet with crenellations and a stone diamond.
- Arched main entrance on Columbus Ave (segmental arch with voussoirs + keystone, vestibule steps, lanterns, roundels).
- Carved frieze lettering NORTHEASTERN  UNIVERSITY (3D letters), 716 oval plaque.
- SE wing ends: cream EIFS panels with joints and louvres; court faces: buff brick, groups of three (no reference, assumed).
- Roof: membrane, BPDA penthouses / condensers / mechanical block / notch tower / sloped roof-light rows, court infill.
"""
import bpy, math, os, sys, random
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
sys.path.insert(0, os.path.join(REPO, 'research', 'buildings', 'columbus-716'))
import importlib, bkit; importlib.reload(bkit)
from bkit import Kit, Frame, orient_right, reset_scene

SLUG = 'columbus-716'
OUT = os.path.join(REPO, 'assets', 'blender', 'columbus', SLUG + '.blend')
reset_scene(SLUG)
K = Kit(SLUG)
rnd = random.Random(716)

# ------------------------------------------------------------------ materials (colours from spec.md)
BRICK = K.mat('brick_buff', '#cbb193', 0.9)
RED = K.mat('brick_red_spandrel', '#94604f', 0.9)
STONE = K.mat('castStone_pink', '#7f6a5d', 0.85)            # round 2: darker base (photo ratio ~0.6 of the brick)
TRIM = K.mat('castStone_light', '#c4ad92', 0.85)          # upper sills, frieze, coping, pier caps (light in the photos)
STONED = K.mat('castStone_dark', '#5d4f46', 0.85)          # voussoir ring, keystone, jamb bands
FRAME = K.mat('frame_steel_dkgreen', '#2c3a33', 0.55, 0.3)
GLASS = K.mat('glass_teal', '#4a7272', 0.12, 0.2)
LIT = K.mat('glassLit_teal', '#4a7272', 0.12, 0.2)
LOBBY = K.mat('glassLit_lobby_warm', '#7c6246', 0.3)
EIFS = K.mat('eifs_cream', '#d3c9b4', 0.85)
ROOF = K.mat('roof_membrane', '#d6d6d0', 0.9)

# ------------------------------------------------------------------ plan (OSM w29650867, outward on the right of a->b)
R = [(302.1, 241.6), (326.3, 274.5), (338.8, 265.3), (325.7, 247.5), (334.8, 240.9), (344.1, 253.5), (340.3, 256.3),
     (342.8, 259.6), (346.6, 256.8), (349.3, 260.5), (361.8, 251.2), (334.5, 214.1)]
NOTCH = [(344.1, 253.5), (340.3, 256.3), (342.8, 259.6), (346.6, 256.8)]
INFILL = [(334.8, 240.9), (339.0, 246.5), (329.7, 253.2), (325.7, 247.5)]
Y = dict(base=5.0, corn=5.6, course=5.85, frieze=23.15, top=25.1, roof=24.2, pier=26.1, pav=25.6)
SILLS = [5.85, 9.52, 13.19, 16.86, 20.53]
WH = 2.65
def wh(s): return min(WH, Y['frieze'] - 0.12 - s)
O, E1, E2 = (302.1, 241.6), (0.7624, -0.6471), (0.6471, 0.7624)
def W(u, v): return (O[0] + u * E1[0] + v * E2[0], O[1] + u * E1[1] + v * E2[1])

UP = dict(recess=0.2, mv=1, mh=1, fw=0.07, fd=0.06)           # upper windows: 1 mullion, 1 transom (spec)
GR = dict(recess=0.22, mv=2, mh=2, fw=0.08, fd=0.06)          # ground windows: 2 mullions, 2 transoms


def glass_pick(p=0.35): return LIT if rnd.random() < p else GLASS


def win(F, ua, ub, ya, yb, o, reveal, sill=None, p=0.35, sill_depth=0.06):
    tr = [ya + (yb - ya) * 0.62] if o['mh'] == 1 else [ya + (yb - ya) * 0.36, ya + (yb - ya) * 0.72]
    K.window(F, ua, ub, ya, yb, reveal=reveal, glass=glass_pick(p), frame=FRAME, sill=sill, sill_depth=sill_depth,
             transom_at=tr, **{k: o[k] for k in ('recess', 'mv', 'fw', 'fd')})


def layout(segs, length):
    tot = sum(s['w'] * s.get('n', 1) for s in segs); k = length / tot
    cols, piers, parts = [], [], []
    u = 0.0
    for s in segs:
        for _ in range(s.get('n', 1)):
            u0, u1 = u, u + s['w'] * k; m = (u0 + u1) / 2
            if s['type'] == 'pav':
                cols += [dict(u=m + d, w=1.5, kind='pav') for d in (-0.8, 0.8)]
                piers += [(u0, u0 + 1.4), (u1 - 1.4, u1)]
            elif s['type'] == 'grp':
                cols += [dict(u=m + d, w=1.45, kind='grp') for d in (-1.62, 0, 1.62)]
            else:
                cols.append(dict(u=m, w=1.2, kind='end'))
            parts.append(dict(type=s['type'], u0=u0, u1=u1, m=m)); u = u1
    return cols, piers, parts


def street_facade(a, b, segs, entrance_part=None, glass_block=False, g_sill=2.0, has_service=False):
    F = Frame(a, b); L = F.len
    cols, piers, parts = layout(segs, L)
    ent = parts[entrance_part]['m'] if entrance_part is not None else None
    svc = dict(u=parts[0]['m'], w=1.6, h=2.7) if has_service else None
    # ---- ground storey: rusticated cast stone
    holes0 = []
    for c in cols:
        if ent is not None and abs(c['u'] - ent) < 3.2: continue
        if svc and abs(c['u'] - svc['u']) < 1.5: continue
        holes0.append((c['u'] - c['w'] / 2, c['u'] + c['w'] / 2, g_sill, 4.7, 'win'))
        if glass_block: holes0.append((c['u'] - c['w'] / 2, c['u'] + c['w'] / 2, 0.35, 1.45, 'block'))
        else: holes0.append((c['u'] - c['w'] / 2 + 0.08, c['u'] + c['w'] / 2 - 0.08, 0.3, 1.05, 'grille'))
    if ent is not None: holes0.append((ent - 1.75, ent + 1.75, 0, 5.0, 'ent'))
    if svc: holes0.append((svc['u'] - svc['w'] / 2, svc['u'] + svc['w'] / 2, 0, svc['h'], 'svc'))
    K.wall_holes(F, STONE, 0, L, 0, Y['base'], holes0)
    for (ua, ub, ya, yb, kind) in holes0:
        if kind == 'grille':        # basement grille: recessed dark back, vertical steel bars, mid rail
            K.panel(F, STONE, FRAME, ua, ub, ya, yb, 0.16)
            u = ua + 0.1
            while u < ub - 0.05:
                K.fbox(F, FRAME, u - 0.02, u + 0.02, ya, yb, -0.1, -0.05, 'nlr'); u += 0.14
            K.fbox(F, FRAME, ua, ub, (ya + yb) / 2 - 0.03, (ya + yb) / 2 + 0.03, -0.1, -0.04, 'nud')
        elif kind == 'block':       # glass-block basement lights: recessed glass with a 6 x 5 stone grid
            K.panel(F, STONE, GLASS, ua, ub, ya, yb, 0.12)
            for k in range(1, 6):
                u = ua + (ub - ua) * k / 6; K.fbox(F, STONE, u - 0.015, u + 0.015, ya, yb, -0.12, -0.09, 'nlr')
            for k in range(1, 5):
                y = ya + (yb - ya) * k / 5; K.fbox(F, STONE, ua, ub, y - 0.015, y + 0.015, -0.12, -0.09, 'nud')
        elif kind == 'win':
            win(F, ua, ub, ya, yb, GR, STONE, sill=STONE, p=0.4, sill_depth=0.08)
    # rustication courses (0.6 m, channel joints), water table, base cornice (2 steps), sill course
    y = 0.35
    while y < Y['base'] - 0.3:
        K.strips(F, STONE, -0.04, L + 0.04, y + 0.06, y + 0.6, 0.04, holes0); y += 0.6
    K.strips(F, STONE, -0.1, L + 0.1, 0, 0.35, 0.1, [h for h in holes0 if h[2] < 0.3])
    K.fbox(F, STONE, -0.22, L + 0.22, Y['base'], Y['base'] + 0.25, 0, 0.12, 'nud')
    K.fbox(F, STONE, -0.26, L + 0.26, Y['base'] + 0.25, Y['corn'], 0, 0.24, 'nud')
    K.fbox(F, STONE, -0.1, L + 0.1, Y['corn'], Y['course'], 0, 0.08, 'nud')
    if ent is not None: entrance(F, ent)
    if svc: service(F, svc)
    # ---- upper floors: buff brick, red spandrel panels under group windows on floors 3-6
    holes = []
    for c in cols:
        for f, s in enumerate(SILLS):
            holes.append((c['u'] - c['w'] / 2, c['u'] + c['w'] / 2, s, s + wh(s), 'win'))
            if c['kind'] == 'grp' and f > 0:
                holes.append((c['u'] - c['w'] / 2, c['u'] + c['w'] / 2, s - 0.85, s - 0.15, 'red'))
    K.wall_holes(F, BRICK, 0, L, Y['course'], Y['top'], holes)
    for (ua, ub, ya, yb, kind) in holes:
        if kind == 'red': K.panel(F, BRICK, RED, ua, ub, ya, yb, 0.03)
        else: win(F, ua, ub, ya, yb, UP, BRICK, sill=TRIM, p=0.35, sill_depth=0.05)
    # frieze moulding (2 steps), lettering band, coping; parapet back face
    K.fbox(F, TRIM, -0.06, L + 0.06, Y['frieze'], Y['frieze'] + 0.2, 0, 0.07, 'nud')
    K.fbox(F, TRIM, -0.03, L + 0.03, Y['frieze'] - 0.08, Y['frieze'], 0, 0.035, 'nd')
    K.fbox(F, BRICK, 0, L, Y['roof'], Y['top'], -0.3, 0, 's')
    K.fbox(F, TRIM, -0.05, L + 0.05, Y['top'] - 0.1, Y['top'] + 0.06, -0.35, 0.06, 'nud')
    # pavilion piers through the parapet, stone caps; crenellated pavilion parapet + diamond ornament
    for (p0, p1) in piers:
        K.fbox(F, BRICK, p0, p1, Y['corn'], Y['pier'], 0, 0.22, 'nlr')
        K.fbox(F, BRICK, p0, p1, Y['top'], Y['pier'], -0.3, 0, 's')
        K.fbox(F, TRIM, p0 - 0.05, p1 + 0.05, Y['pier'], Y['pier'] + 0.14, -0.35, 0.28, 'nlrud')
        K.fbox(F, TRIM, p0 - 0.04, p1 + 0.04, Y['frieze'], Y['frieze'] + 0.2, 0.22, 0.28, 'nlrud')
        K.fbox(F, TRIM, p0 - 0.04, p1 + 0.04, Y['corn'] - 0.35, Y['corn'], 0.22, 0.3, 'nlrud')   # pier base block
    for p in parts:
        if p['type'] != 'pav': continue
        i0, i1, m = p['u0'] + 1.4, p['u1'] - 1.4, p['m']
        K.fbox(F, BRICK, i0, i1, Y['top'], Y['pav'], -0.3, 0, 'nsu')
        K.fbox(F, TRIM, i0, i1, Y['pav'], Y['pav'] + 0.08, -0.32, 0.04, 'nud')
        for d in (-0.9, 0, 0.9):
            K.fbox(F, BRICK, m + d - 0.22, m + d + 0.22, Y['pav'] + 0.08, Y['pav'] + 0.42, -0.3, 0, 'nlrsu')
            K.fbox(F, TRIM, m + d - 0.25, m + d + 0.25, Y['pav'] + 0.42, Y['pav'] + 0.48, -0.33, 0.03, 'nlrud')
        dy, r = 24.25, 0.3
        K.fbox(F, TRIM, m - 0.02, m + 0.02, dy - 0.02, dy + 0.02, 0, 0.001, 'n')
        pts = [(m, dy - r), (m + r, dy), (m, dy + r), (m - r, dy)]
        K.tri_f(F, TRIM, pts, 0.05)
        for i in range(4):   # diamond edges (thickness)
            (u0, y0), (u1, y1) = pts[i], pts[(i + 1) % 4]
            A, B, C, D = F.L(u0, y0, 0), F.L(u1, y1, 0), F.L(u1, y1, 0.05), F.L(u0, y0, 0.05)
            K.poly3(TRIM, [A, B, C, D])
    return F, cols, parts


def entrance(F, u):
    """arched main entrance (Columbus Ave): segmental arch 3.5 m wide to 4.3 m, voussoir ring, keystone,
    vestibule 1.5 m deep with steps and lit glazed doors, lanterns and roundels each side"""
    c, crown, rise, D, RW, RP = 1.75, 4.45, 0.6, 1.5, 0.45, 0.15   # round 2: photo-measured crown / springing, ring width / projection
    Rr = (c * c + rise * rise) / (2 * rise); yc = crown - Rr; a0 = math.asin(c / Rr); seg = 14
    def arc(k, rad):
        a = -a0 + 2 * a0 * k / seg; return (u + math.sin(a) * rad, yc + math.cos(a) * rad)
    sp = yc + math.cos(a0) * Rr                  # springing (~3.85)
    WS = -0.3                                    # fanlight / transom screen depth
    for k in range(seg):
        p0, p1, q0, q1 = arc(k, Rr), arc(k + 1, Rr), arc(k, Rr + RW), arc(k + 1, Rr + RW)
        corner = (u - c, crown + RW + 0.1) if k < seg / 2 else (u + c, crown + RW + 0.1)
        K.tri_f(F, STONE, [corner, p0, p1], 0)   # wall infill between the opening box and the arch (behind the ring)
        K.tri_f(F, STONED, [p0, q0, q1, p1], RP)  # dark voussoir ring
        am = -a0 + 2 * a0 * (k + 0.5) / seg
        N = (-math.sin(am) * F.t[0], -math.cos(am), -math.sin(am) * F.t[1])
        A, B, C, Dd = F.L(p0[0], p0[1], RP), F.L(p1[0], p1[1], RP), F.L(p1[0], p1[1], WS), F.L(p0[0], p0[1], WS)
        K.tri(STONED, A, B, C, N); K.tri(STONED, A, C, Dd, N)          # intrados to the screen
        K.poly3(STONED, [F.L(q0[0], q0[1], 0), F.L(q1[0], q1[1], 0), F.L(q1[0], q1[1], RP), F.L(q0[0], q0[1], RP)])
        K.tri(LOBBY, F.L(u, sp, WS), F.L(p0[0], p0[1], WS), F.L(p1[0], p1[1], WS), (F.n[0], 0, F.n[1]))   # fanlight glass
        if k % 2 == 0 and 0 < k:                  # voussoir joints (shadow lines) + fanlight radial bars
            K.poly3(STONE, [F.L(p0[0], p0[1], RP + 0.002), F.L(q0[0], q0[1], RP + 0.002), F.L(q0[0] + 0.03, q0[1], RP + 0.002), F.L(p0[0] + 0.03, p0[1], RP + 0.002)])
    K.quad(F, LOBBY, 'n', u - c, u + c, 3.0, sp, WS, WS)
    for k in range(seg + 1):                      # white fanlight frame following the intrados
        if k < seg:
            p0, p1 = arc(k, Rr - 0.0), arc(k + 1, Rr)
            r0, r1 = arc(k, Rr - 0.1), arc(k + 1, Rr - 0.1)
            K.poly3(EIFS, [F.L(r0[0], r0[1], WS + 0.05), F.L(r1[0], r1[1], WS + 0.05), F.L(p1[0], p1[1], WS + 0.05), F.L(p0[0], p0[1], WS + 0.05)])
    for xx in (u - 0.9, u, u + 0.9):              # fanlight radial / vertical bars
        K.fbox(F, EIFS, xx - 0.03, xx + 0.03, 3.05, yc + math.sqrt(Rr * Rr - (xx - u) ** 2) - 0.05, WS, WS + 0.05, 'nlr')
    K.fbox(F, EIFS, u - c, u + c, 2.92, 3.08, WS - 0.05, WS + 0.08, 'nud')     # white transom bar
    K.fbox(F, EIFS, u - c, u - c + 0.08, 0.16, 3.0, WS - 0.05, WS + 0.05, 'nr')
    K.fbox(F, EIFS, u + c - 0.08, u + c, 0.16, 3.0, WS - 0.05, WS + 0.05, 'nl')
    K.fbox(F, STONED, u - 0.3, u + 0.3, crown - 0.1, crown + RW + 0.12, 0, RP + 0.06, 'nlrud')     # keystone
    K.quad(F, STONE, 'r', u - c - 0.001, u - c, 0, sp, -D, 0.0)
    K.quad(F, STONE, 'l', u + c, u + c + 0.001, 0, sp, -D, 0.0)
    for side in (-1, 1):                          # dark stone jamb bands under the springing
        x = u + side * c
        K.fbox(F, STONED, min(x, x + side * 0.16), max(x, x + side * 0.16), 0, sp, 0, RP * 0.6, 'nlr')
    K.quad(F, STONE, 'd', u - c, u + c, 2.92, 2.921, -D, WS)    # vestibule ceiling behind the transom
    K.quad(F, STONE, 'u', u - c, u + c, 0.159, 0.16, -D, 0)
    for s_ in range(3):                           # steps up inside the vestibule
        K.fbox(F, STONE, u - c, u + c, 0.16 + s_ * 0.15, 0.31 + s_ * 0.15, -D, -0.55 - s_ * 0.32, 'nu')
    yb = 0.61
    K.quad(F, LOBBY, 'n', u - c, u + c, yb, 2.92, -D, -D)                     # lit glazed doors at the back
    K.quad(F, FRAME, 'n', u - c, u + c, 0.16, yb, -D - 0.01, -D - 0.01)
    for k in range(5):
        x = u - c + 2 * c * k / 4; K.fbox(F, FRAME, x - 0.05, x + 0.05, yb, 2.92, -D, -D + 0.07, 'nlr')
    K.fbox(F, FRAME, u - c, u + c, yb + 2.2, yb + 2.3, -D, -D + 0.07, 'nud')
    for s in (-1, 1):   # lanterns on brackets + stone roundels with dark medallions
        x = u + s * 2.45
        K.fbox(F, LOBBY, x - 0.13, x + 0.13, 3.15, 3.6, 0.1, 0.36, 'nlrd')
        K.fbox(F, FRAME, x - 0.17, x + 0.17, 3.6, 3.72, 0.06, 0.4, 'nlrud')
        K.fbox(F, FRAME, x - 0.06, x + 0.06, 3.72, 3.85, 0.17, 0.29, 'nlrud')
        K.fbox(F, FRAME, x - 0.03, x + 0.03, 3.4, 3.5, 0, 0.1, 'nud')
        pts = [(x + math.cos(t) * 0.34, 2.05 + math.sin(t) * 0.34) for t in [2 * math.pi * k / 14 for k in range(14)]]
        K.tri_f(F, STONE, pts, 0.05)
        for i in range(len(pts)):
            (u0, y0), (u1, y1) = pts[i], pts[(i + 1) % len(pts)]
            K.poly3(STONE, [F.L(u0, y0, 0), F.L(u1, y1, 0), F.L(u1, y1, 0.05), F.L(u0, y0, 0.05)])
        K.tri_f(F, FRAME, [(x + (px - x) * 0.7, 2.05 + (py - 2.05) * 0.7) for px, py in pts], 0.052)
    # address / ResMail plaque right of the entrance: dark panel, cream lettering
    x = u + 2.45
    K.fbox(F, FRAME, x - 0.48, x + 0.48, 0.7, 1.32, 0, 0.03, 'nlrud')
    K.text(F, EIFS, 'NORTHEASTERN UNIVERSITY', x, 1.12, 0.06, d=0.006, w=0.03, width=0.86)
    K.text(F, EIFS, '716 Columbus Ave', x, 0.9, 0.06, d=0.006, w=0.03, width=0.8)


def service(F, s):
    """Benton St end bay: steel service door in a deep opening + exhaust hood and duct (f6_0)"""
    ua, ub = s['u'] - s['w'] / 2, s['u'] + s['w'] / 2
    K.panel(F, STONE, FRAME, ua, ub, 0.15, s['h'], 0.5)
    K.quad(F, STONE, 'u', ua, ub, 0.149, 0.15, -0.5, 0)
    K.fbox(F, FRAME, s['u'] - 0.02, s['u'] + 0.02, 0.15, s['h'] - 0.1, -0.5, -0.46, 'nlr')
    K.fbox(F, ROOF, ub + 0.6, ub + 1.9, 3.7, 4.5, 0, 0.75, 'nlrud')
    K.fbox(F, ROOF, ub + 1.1, ub + 1.4, 0.4, 3.7, 0, 0.3, 'nlr')


# ------------------------------------------------------------------ the three street facades
edges = [(R[i], R[(i + 1) % len(R)]) for i in range(len(R))]
street_facade(*edges[0], [dict(type='pav', w=6.0), dict(type='grp', w=5.768, n=5), dict(type='pav', w=6.0)])   # f1 Burke
street_facade(*edges[10], [dict(type='end', w=5.5), dict(type='grp', w=5.618, n=6), dict(type='pav', w=6.85)],
              glass_block=True, g_sill=1.9, has_service=True)                                                        # f7 Benton
F0, _, _ = street_facade(*edges[11], [dict(type='pav', w=6.85), dict(type='grp', w=5.76, n=5), dict(type='pav', w=6.85)],
                         entrance_part=3)                                                                        # f0 Columbus
# carved frieze lettering (3D letters set into the band; dark = the shadowed cut) + 716 oval
K.fbox(F0, TRIM, 0.3, F0.len - 0.3, 23.45, 24.55, 0, 0.025, 'nud')   # raised lettering band
K.text(F0, FRAME, 'NORTHEASTERN', 12.0, 23.78, 0.5, d=0.012, w=0.02, width=7.4)
K.text(F0, FRAME, 'UNIVERSITY', 30.5, 23.78, 0.5, d=0.012, w=0.02, width=6.2)
ov = [(F0.len - 0.7 + 0.25 * math.cos(t), 1.55 + 0.16 * math.sin(t)) for t in [2 * math.pi * k / 16 for k in range(16)]]
K.tri_f(F0, EIFS, ov, 0.05)
K.text(F0, FRAME, '716', F0.len - 0.7, 1.48, 0.15, d=0.01, w=0.05)

# ------------------------------------------------------------------ court faces (no reference: buff brick, groups of 3)
for i in (2, 3, 4):
    F = Frame(*edges[i]); n = max(1, round(F.len / 5.6)); gw = F.len / n
    holes = []
    for g in range(n):
        for d in (-1.62, 0, 1.62):
            u = (g + 0.5) * gw + d
            for s in SILLS: holes.append((u - 0.72, u + 0.72, s, s + wh(s)))
    K.wall_holes(F, BRICK, 0, F.len, 0, Y['top'], holes)
    for (ua, ub, ya, yb) in holes: win(F, ua, ub, ya, yb, dict(UP, recess=0.15), BRICK, sill=TRIM, p=0.3)
    K.fbox(F, BRICK, 0, F.len, Y['roof'], Y['top'], -0.3, 0, 's')
    K.fbox(F, TRIM, -0.05, F.len + 0.05, Y['top'] - 0.1, Y['top'] + 0.06, -0.35, 0.06, 'nud')

# ------------------------------------------------------------------ SE wing ends + notch faces: cream EIFS, panel joints, louvres
for i in (1, 5, 6, 7, 8, 9):
    F = Frame(*edges[i]); L = F.len
    K.quad(F, EIFS, 'n', 0, L, 0, Y['top'], 0, 0)
    y = 3.67
    while y < Y['top'] - 1:
        K.fbox(F, EIFS, 0, L, y - 0.03, y + 0.03, -0.02, 0.0, 'nud'); y += 3.67   # recessed joints (shadow lines)
    u = 4.0
    while u < L - 1:
        K.fbox(F, EIFS, u - 0.03, u + 0.03, 0, Y['top'], -0.02, 0.0, 'nlr'); u += 4.0
    K.fbox(F, EIFS, 0, L, Y['roof'], Y['top'], -0.3, 0, 's')
    K.fbox(F, TRIM, -0.05, L + 0.05, Y['top'] - 0.1, Y['top'] + 0.06, -0.35, 0.06, 'nud')
    if i in (1, 9):   # louvres on the court-side third (f2_4), stone plinth
        u0 = L - 3.4 if i == 1 else 0.5; u1 = u0 + 2.8
        for y in (9.6, 13.3, 17.0):
            K.panel(F, EIFS, FRAME, u0, u1, y, y + 1.1, 0.12)
            for k in range(6):
                K.fbox(F, ROOF, u0 + 0.03, u1 - 0.03, y + 0.1 + k * 0.17, y + 0.16 + k * 0.17, -0.1, -0.02, 'nu')
        K.fbox(F, TRIM, -0.05, L + 0.05, 0, 0.6, 0, 0.05, 'nu')

# ------------------------------------------------------------------ roof, notch tower, infill, superstructures (BPDA)
K.flat(ROOF, R, Y['roof'])
K.prism_walls(EIFS, NOTCH, Y['roof'], 28.8); K.flat(ROOF, NOTCH, 28.8)
Fi = Frame(INFILL[2], INFILL[1])
K.quad(Fi, EIFS, 'n', 0, Fi.len, 0, 5.0, 0, 0)
K.panel(Fi, EIFS, FRAME, Fi.len / 2 - 0.5, Fi.len / 2 + 0.5, 0.15, 2.3, 0.1)
K.fbox(Fi, TRIM, -0.05, Fi.len + 0.05, 4.9, 5.08, -0.3, 0.06, 'nud')
K.flat(ROOF, INFILL, 4.95)


def box_uv(u0, u1, v0, v1, y0, y1, m, top=ROOF, coping=True):
    q = [W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)]
    ring = orient_right(q)
    K.prism_walls(m, ring, y0, y1); K.flat(top, q, y1)
    if coping:   # metal cap flashing
        for i in range(4):
            F = Frame(ring[i], ring[(i + 1) % 4]); K.fbox(F, FRAME, -0.04, F.len + 0.04, y1 - 0.12, y1, 0, 0.04, 'nd')


box_uv(2.75, 8.45, 25.7, 28.4, Y['roof'], 28.2, EIFS)      # condensers (W wing)
box_uv(2.45, 8.15, 29.9, 32.3, Y['roof'], 28.2, EIFS)
box_uv(22.75, 24.65, 5.7, 10.1, Y['roof'], 27.68, EIFS)    # elevator overrun near Columbus Ave
box_uv(-2.6, 3.45, 37.9, 41.3, Y['roof'], 27.77, EIFS)     # stair penthouse, SW wing end
box_uv(17.35, 26.15, 14.4, 20.0, Y['roof'], 27.4, EIFS)    # mechanical block
box_uv(32.55, 38.6, 42.7, 46.0, Y['roof'], 27.72, EIFS)    # stair penthouse, E corner
for (v0, v1) in ((15.3, 18.7), (20.0, 23.4), (24.8, 28.2), (29.4, 32.7), (34.3, 37.6)):   # sloped roof-light / PV rows
    u0, u1 = 26.0, 39.0 - (v0 - 15) * 0.07
    p = [(W(u, v)[0], y, W(u, v)[1]) for (u, v, y) in ((u0, v0, 26.9), (u1, v0, 26.9), (u1, v1, 25.0), (u0, v1, 25.0))]
    nn = bkit.newell(p); nn = nn if nn[1] > 0 else tuple(-c for c in nn)
    K.poly3(GLASS, p, nn)
    K.poly3(FRAME, p, tuple(-c for c in nn))
    for u in (u0 + 0.3, (u0 + u1) / 2, u1 - 0.3):
        q = [W(u - 0.06, v0 + 0.1), W(u + 0.06, v0 + 0.1), W(u + 0.06, v0 + 0.22), W(u - 0.06, v0 + 0.22)]
        K.prism(FRAME, orient_right(q), Y['roof'], 26.85)

rep = K.flush()
print('MATERIALS', rep, 'TRIS', sum(rep.values()))
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUT)
print('SAVED', OUT)
