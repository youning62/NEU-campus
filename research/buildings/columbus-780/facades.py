"""780 Columbus Avenue (NEU residence hall, c. 2002): every exterior facade as modelled geometry (facade campaign).
Headless, re-runnable, builds the .blend from scratch:
  blender -b --python research/buildings/columbus-780/facades.py
  blender -b assets/blender/columbus/columbus-780.blend --python tools/blender/blend2glb.py -- assets/glb/columbus/columbus-780.glb
Measurements: spec.md (rectified Mapillary f2_0 1156530107064964 at 30 px/m, f1 1820791735786569 / 327637648785976,
f3 1195442339819808, BPDA BOS-EI3Z3-FU70B-3SPNU).

Dark red brick, cream cast-stone flared lintels / sills / sill bands, recessed brick panels between piers (5.75-18.4 m),
corbel course, coping at 19.4 m, a projecting copper (verdigris) bay over the arched main entrance on Columbus Ave, a dark
green metal-panel bay (Cunard St) and green double door (St Cyprians Pl), basement lights with louvres, and a set-back
copper-clad attic storey to 22.0 m with BPDA rooftop units.
"""
import bpy, math, os, sys, random
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
sys.path.insert(0, os.path.join(REPO, 'research', 'buildings', 'columbus-716'))
import importlib, bkit; importlib.reload(bkit)
from bkit import Kit, Frame, orient_right, reset_scene

SLUG = 'columbus-780'
OUT = os.path.join(REPO, 'assets', 'blender', 'columbus', SLUG + '.blend')
reset_scene(SLUG)
K = Kit(SLUG)
rnd = random.Random(780)

BRICK = K.mat('brick_red_dark', '#925a4e', 0.9)
TRIM = K.mat('castStone_cream', '#d8cfb8', 0.85)
FRAME = K.mat('frame_putty', '#ddd6c3', 0.5)
GREEN = K.mat('metal_green_dark', '#2c3d3a', 0.5, 0.4)
COPPER = K.mat('copper_verdigris', '#6f9e9e', 0.55, 0.35)
ROOF = K.mat('roof_membrane_grey', '#7e7e7b', 0.9)
MECH = K.mat('metal_mech_grey', '#a2a39f', 0.5, 0.5)
GLASS = K.mat('glass_blue', '#52627a', 0.12, 0.2)
LIT = K.mat('glassLit_blue', '#52627a', 0.12, 0.2)

POLY = [(203.6, 344.8), (218.0, 334.2), (208.4, 321.1), (178.2, 343.2), (187.8, 356.3)]
BRICK_TOP, ROOFY, ATTIC_IN = 19.4, 22.0, 0.5
PANEL_Y0, PANEL_Y1, PANEL_D = 5.75, 18.4, 0.1
ROWS = [(3.0, 5.3), (7.5, 9.83), (11.33, 13.5), (15.17, 17.3)]
ATTIC_ROW = (19.85, 21.4)
BASEMENT = (0.35, 1.2)


def rng_(a, step, n): return [round(a + step * k, 3) for k in range(n)]


FACADES = {
    'columbus': dict(az=323.8, upper=rng_(1.0, 1.86, 6) + rng_(23.5, 2.0, 6), upperW=1.25, narrow=[12.17, 21.1], narrowW=0.6,
                     ground=[(u, 1.25) for u in rng_(1.6, 2.0, 5) + rng_(23.5, 2.0, 6)],
                     basement=rng_(1.6, 2.0, 5) + rng_(23.5, 2.0, 6), panels=[(0.3, 11.0), (22.2, 34.4)],
                     bay=dict(u0=13.17, u1=20.0, y0=7.0, out=0.3, wins=[(14.0, 16.17), (17.0, 19.27)]),
                     arch=dict(u0=13.0, u1=20.0), plaque=(21.1, 3.3), louvres=True),
    'cunard': dict(az=53.8, upper=[1.7, 3.4, 5.6, 7.9, 10.4, 12.4], upperW=1.2,
                   ground=[(0.65, 0.7), (1.9, 0.6), (10.45, 0.7), (12.25, 1.25)], basement=[1.9, 10.45, 12.25],
                   door=(0.65, 0.8, 2.4), panels=[(0.8, 13.2)],
                   green=dict(u0=3.6, u1=9.0, wins=[(4.0, 6.2), (6.4, 8.6)], kind='panel')),
    'stcyprian': dict(az=233.8, upper=[2.5, 4.67, 6.83, 9.0, 11.33, 13.67], upperW=1.2,
                      ground=[(2.07, 1.2), (4.27, 1.2), (11.0, 1.2), (13.17, 1.2)], basement=[2.07, 4.27, 11.0, 13.17],
                      panels=[(1.5, 14.8)], green=dict(u0=6.2, u1=9.0, wins=[(6.35, 7.55), (7.65, 8.85)], kind='door')),
    'rear': dict(az=143.8),
}


def edges_of(poly):
    P = orient_right(poly)
    out = []
    for i in range(len(P)):
        a, b = P[i], P[(i + 1) % len(P)]
        F = Frame(a, b)
        az = (math.degrees(math.atan2(F.n[0], -F.n[1])) + 360) % 360
        out.append(dict(a=a, b=b, az=az))
    return out


def by_az(E, az):
    return min(E, key=lambda e: abs(((e['az'] - az + 540) % 360) - 180))


def shift(F, w):
    a = (F.a[0] + F.n[0] * w, F.a[1] + F.n[1] * w)
    return Frame(a, (a[0] + F.t[0] * F.len, a[1] + F.t[1] * F.len))


def lintel(F, ua, ub, y, h=0.36, d=0.05, flare=0.1, centre=True):
    """flared (trapezoid) cast-stone lintel, bottom at y"""
    b0, b1 = ua - 0.08, ub + 0.08; t0, t1 = b0 - flare, b1 + flare
    K.tri_f(F, TRIM, [(b0, y), (b1, y), (t1, y + h), (t0, y + h)], d)
    K.quad(F, TRIM, 'u', t0, t1, y, y + h, 0, d)
    K.quad(F, TRIM, 'd', b0, b1, y, y + h, 0, d)
    for (u0, u1) in ((b0, t0), (b1, t1)):
        K.poly3(TRIM, [F.L(u0, y, 0), F.L(u0, y, d), F.L(u1, y + h, d), F.L(u1, y + h, 0)])
    # keystone-like centre block (seen on the photos as a slightly raised centre)
    if centre:
        m = (ua + ub) / 2
        K.fbox(F, TRIM, m - 0.12, m + 0.12, y + 0.02, y + h + 0.03, d, d + 0.02, 'nlrud')


def put_win(F, ua, ub, ya, yb, recess=0.16, mv=0, with_lintel=True, reveal=None, sill=None):
    K.window(F, ua, ub, ya, yb, reveal=reveal or BRICK, glass=LIT if rnd.random() < 0.4 else GLASS, frame=FRAME,
             recess=recess, mv=mv, transom_at=[ya + (yb - ya) * 0.6], fw=0.07, fd=0.06,
             sill=sill or TRIM, sill_depth=0.07)
    z = bkit.zone_of(ya)
    if z == 'A':   # lower sash meeting rail (double-hung), pedestrian level only
        K.fbox(F, FRAME, ua + 0.07, ub - 0.07, ya + (yb - ya) * 0.6 - 0.07, ya + (yb - ya) * 0.6 - 0.03, -recess, -recess + 0.09, 'nud')
    if with_lintel:
        if z == 'C':   # zone C: lintel as a simple box of the same size
            K.fbox(F, TRIM, ua - 0.13, ub + 0.13, yb, yb + 0.36, 0, 0.05, 'nd')
        else:
            lintel(F, ua, ub, yb, centre=(z == 'A'))


def band(F, u0, u1, y, h=0.14, d=0.05):
    K.fbox(F, TRIM, u0, u1, y - h, y, 0, d, 'nudlr')


def recess_box(F, ua, ub, ya, yb, r, back):
    K.quad(F, BRICK, 'r', ua - 0.001, ua, ya, yb, -r, 0)
    K.quad(F, BRICK, 'l', ub, ub + 0.001, ya, yb, -r, 0)
    K.quad(F, BRICK, 'd', ua, ub, yb, yb + 0.001, -r, 0)
    if ya > 0.01: K.quad(F, BRICK, 'u', ua, ub, ya - 0.001, ya, -r, 0)
    K.quad(F, back, 'n', ua, ub, ya, yb, -r, -r)


def green_bay(F, G):
    """dark-green metal-panel bay over basement + ground floor (Cunard) / green double door with transom (St Cyprians)"""
    r = 0.18
    recess_box(F, G['u0'], G['u1'], 0, 5.3, r, GREEN)
    for (a, b) in G['wins']:
        y0, y1 = (2.75 if G['kind'] == 'door' else 3.05), 5.05
        K.quad(F, LIT, 'n', a, b, y0, y1, -r + 0.02, -r + 0.02)
        fw, fd = 0.07, -r + 0.07
        K.fbox(F, FRAME, a, b, y0, y0 + fw, -r, fd, 'nu'); K.fbox(F, FRAME, a, b, y1 - fw, y1, -r, fd, 'nd')
        K.fbox(F, FRAME, a, a + fw, y0, y1, -r, fd, 'nr'); K.fbox(F, FRAME, b - fw, b, y0, y1, -r, fd, 'nl')
        K.fbox(F, FRAME, (a + b) / 2 - 0.03, (a + b) / 2 + 0.03, y0, y1, -r, fd, 'nlr')
        K.fbox(F, FRAME, a, b, (y0 + y1) / 2 - 0.03, (y0 + y1) / 2 + 0.03, -r, fd, 'nud')
        if G['kind'] == 'door':
            K.quad(F, LIT, 'n', a + 0.15, b - 0.15, 1.2, 2.4, -r + 0.02, -r + 0.02)
            K.fbox(F, FRAME, a + 0.08, b - 0.08, 1.0, 1.06, -r, -r + 0.06, 'nud')     # push bar
        else:
            K.quad(F, LIT, 'n', a + 0.1, b - 0.1, BASEMENT[0], BASEMENT[1], -r + 0.015, -r + 0.015)
    u = G['u0'] + 0.6
    while u < G['u1'] - 0.3:   # standing seams
        K.fbox(F, GREEN, u - 0.02, u + 0.02, 0, 5.3, -r, -r + 0.03, 'nlr'); u += 0.6
    K.fbox(F, TRIM, G['u0'] - 0.3, G['u1'] + 0.3, 5.3, 5.72, 0, 0.06, 'nudlr')   # stepped cast-stone lintel
    m, hw = (G['u0'] + G['u1']) / 2, (G['u1'] - G['u0']) * 0.22
    K.fbox(F, TRIM, m - hw, m + hw, 5.72, 5.95, 0, 0.06, 'nulr')
    K.fbox(F, TRIM, G['u0'] - 0.3, G['u0'] + 0.35, 5.72, 5.9, 0, 0.06, 'nulr')
    K.fbox(F, TRIM, G['u1'] - 0.35, G['u1'] + 0.3, 5.72, 5.9, 0, 0.06, 'nulr')


def arch_entrance(F, A):
    """segmental cast-stone arch over a green storefront with arched transom (Columbus Ave main entrance)"""
    cx, yc, rIn, rOut, r = (A['u0'] + A['u1']) / 2, -2.0, 7.55, 8.0, 0.28
    def y_arc(u, rr): return yc + math.sqrt(max(0, rr * rr - (u - cx) ** 2))
    a0 = math.acos((A['u1'] - cx) / rIn); a1 = math.pi - a0; seg = 14
    y_top = y_arc(A['u0'], rIn)
    K.quad(F, BRICK, 'r', A['u0'] - 0.001, A['u0'], 0, y_top, -r, 0)
    K.quad(F, BRICK, 'l', A['u1'], A['u1'] + 0.001, 0, y_top, -r, 0)
    def P(ang, rr, w): return F.L(cx + math.cos(ang) * rr, yc + math.sin(ang) * rr, w)
    N = (F.n[0], 0, F.n[1])
    for k in range(seg):
        p, q = a0 + (a1 - a0) * k / seg, a0 + (a1 - a0) * (k + 1) / seg
        uP, uQ = cx + math.cos(p) * rIn, cx + math.cos(q) * rIn
        K.poly3(BRICK, [P(p, rIn, 0), F.L(uP, PANEL_Y0, 0), F.L(uQ, PANEL_Y0, 0), P(q, rIn, 0)], N)
        mid = (p + q) / 2
        sn = (-math.cos(mid) * F.t[0], -math.sin(mid), -math.cos(mid) * F.t[1])
        A1, B1, C1, D1 = P(p, rIn, 0.08), P(q, rIn, 0.08), P(q, rIn, -r), P(p, rIn, -r)
        K.tri(TRIM, A1, B1, C1, sn); K.tri(TRIM, A1, C1, D1, sn)
        K.poly3(TRIM, [P(p, rIn, 0.08), P(p, rOut, 0.08), P(q, rOut, 0.08), P(q, rIn, 0.08)], N)
        on = (math.cos(mid) * F.t[0], math.sin(mid), math.cos(mid) * F.t[1])
        A1, B1, C1, D1 = P(p, rOut, 0), P(q, rOut, 0), P(q, rOut, 0.08), P(p, rOut, 0.08)
        K.tri(TRIM, A1, B1, C1, on); K.tri(TRIM, A1, C1, D1, on)
        K.tri(LIT, F.L(cx, 3.25, -r), P(p, rIn, -r), P(q, rIn, -r), N)
    K.fbox(F, TRIM, cx - 0.22, cx + 0.22, y_arc(cx, rIn) - 0.1, y_arc(cx, rOut) + 0.12, 0, 0.14, 'nlrud')   # keystone
    K.poly3(LIT, [F.L(A['u0'], 3.25, -r), F.L(A['u1'], 3.25, -r), F.L(A['u1'], y_top, -r), F.L(A['u0'], y_top, -r)], N)
    # storefront: white roll-down grille (left), green posts, glazed double door (right)
    K.quad(F, TRIM, 'n', A['u0'], 16.1, 0, 3.0, -r - 0.02, -r - 0.02)
    y = 0.25
    while y < 3.0:
        K.fbox(F, FRAME, A['u0'], 16.1, y - 0.015, y + 0.015, -r - 0.02, -r, 'nu'); y += 0.25
    K.quad(F, LIT, 'n', 16.45, A['u1'], 0, 3.0, -r - 0.02, -r - 0.02)
    fd = -r + 0.08
    for (u0, u1) in ((A['u0'], A['u0'] + 0.2), (16.1, 16.45), (A['u1'] - 0.2, A['u1']), (18.15, 18.25)):
        K.fbox(F, GREEN, u0, u1, 0, 3.25, -r, fd, 'nlr')
    K.fbox(F, GREEN, A['u0'], A['u1'], 3.0, 3.3, -r, fd, 'nud')
    K.fbox(F, GREEN, 16.45, A['u1'], 2.25, 2.33, -r, fd, 'nud')
    K.fbox(F, GREEN, 16.45, A['u1'], 0.0, 0.25, -r, fd, 'nu')
    for u in (14.2, 15.35, cx, 17.65, 18.8):
        top, wd = y_arc(u, rIn) - 0.02, (0.12 if u == cx else 0.06)
        K.fbox(F, GREEN, u - wd / 2, u + wd / 2, 3.3, top, -r, fd, 'nlr')
    K.fbox(F, GREEN, A['u0'], A['u1'], 4.15, 4.21, -r, fd, 'nud')
    K.fbox(F, TRIM, A['u0'], A['u1'], 0, 0.16, -r, 0.35, 'nu')


def copper_bay(F, Bay):
    """projecting copper bay (2 windows wide) from above the arch to the roof, continuous with the attic"""
    Fo = shift(F, Bay['out'])
    holes = [(a, b, row[0], row[1], row is ATTIC_ROW) for row in list(ROWS[1:]) + [ATTIC_ROW] for (a, b) in Bay['wins']]
    K.wall_holes(Fo, COPPER, Bay['u0'], Bay['u1'], Bay['y0'], ROOFY, holes)
    for (a, b, ya, yb, att) in holes:
        K.window(Fo, a, b, ya, yb, reveal=COPPER, glass=LIT if rnd.random() < 0.45 else GLASS, frame=FRAME, recess=0.14,
                 mv=1, mh=0 if att else 1, transom_at=[] if att else [ya + (yb - ya) * 0.6], sill=COPPER, sill_depth=0.04)
    K.quad(F, COPPER, 'l', Bay['u0'] - 0.001, Bay['u0'], Bay['y0'], ROOFY, -ATTIC_IN, Bay['out'])
    K.quad(F, COPPER, 'r', Bay['u1'], Bay['u1'] + 0.001, Bay['y0'], ROOFY, -ATTIC_IN, Bay['out'])
    K.quad(F, COPPER, 'd', Bay['u0'], Bay['u1'], Bay['y0'], Bay['y0'] + 0.001, 0, Bay['out'])
    K.quad(F, ROOF, 'u', Bay['u0'], Bay['u1'], ROOFY - 0.001, ROOFY + 0.005, -ATTIC_IN, Bay['out'])
    for y in (Bay['y0'] + 0.12, 10.58, 14.33, 18.5, ROOFY - 0.12):   # seam ribs / spandrel bands
        K.fbox(Fo, COPPER, Bay['u0'] - 0.02, Bay['u1'] + 0.02, y - 0.09, y + 0.09, 0, 0.05, 'nudlr')
    for (a, b) in Bay['wins']:
        for row in ROWS[1:]:
            K.fbox(Fo, COPPER, a - 0.1, b + 0.1, row[0] - 0.4, row[0] - 0.32, 0, 0.03, 'nud')
    u = Bay['u0'] + 0.57   # vertical standing seams in the spandrels
    while u < Bay['u1'] - 0.2:
        for (ya, yb) in ((Bay['y0'], ROWS[1][0]), (ROWS[1][1], ROWS[2][0]), (ROWS[2][1], ROWS[3][0]), (ROWS[3][1], ATTIC_ROW[0])):
            K.fbox(Fo, COPPER, u - 0.015, u + 0.015, ya, yb, 0, 0.02, 'nlr')
        u += 0.57


E = edges_of(POLY)
for key, S in FACADES.items():
    e = by_az(E, S['az']); F = Frame(e['a'], e['b']); L = F.len
    if key == 'rear':   # party wall to the rowhouses (~17.5 m): plain brick, no imagery
        K.quad(F, BRICK, 'n', 0, L, 0, BRICK_TOP, 0, 0)
        K.fbox(F, TRIM, -0.05, L + 0.05, BRICK_TOP, BRICK_TOP + 0.14, -0.35, 0.05, 'nud')
        continue
    low, mid = [], []
    for u in S.get('basement', []): low.append(('base', u - 0.55, u + 0.55, *BASEMENT))
    for (u, w) in S.get('ground', []): low.append(('win', u - w / 2, u + w / 2, *ROWS[0]))
    if 'door' in S: d = S['door']; low.append(('door', d[0] - d[1] / 2, d[0] + d[1] / 2, 0, d[2]))
    if 'green' in S: low.append(('green', S['green']['u0'], S['green']['u1'], 0, 5.3))
    if 'arch' in S: low.append(('arch', S['arch']['u0'], S['arch']['u1'], 0, PANEL_Y0))
    for r in range(1, 4):
        for u in S['upper']: mid.append((u - S['upperW'] / 2, u + S['upperW'] / 2, *ROWS[r]))
        for u in S.get('narrow', []): mid.append((u - S['narrowW'] / 2, u + S['narrowW'] / 2, *ROWS[r]))
    # zone 1: grade .. 5.75 (flush brick)
    K.wall_holes(F, BRICK, 0, L, 0, PANEL_Y0, [h[1:] for h in low])
    for h in low:
        kind, ua, ub, ya, yb = h
        if kind == 'win': put_win(F, ua, ub, ya, yb)
        elif kind == 'base':
            if S.get('louvres'):
                recess_box(F, ua, ub, ya, yb, 0.12, TRIM)
                y = ya + 0.12
                while y < yb - 0.05:
                    K.fbox(F, FRAME, ua, ub, y - 0.02, y + 0.02, -0.12, -0.07, 'nu'); y += 0.14
            else:
                recess_box(F, ua, ub, ya, yb, 0.12, GREEN)
                K.fbox(F, GREEN, (ua + ub) / 2 - 0.03, (ua + ub) / 2 + 0.03, ya, yb, -0.12, -0.08, 'nlr')
            K.fbox(F, TRIM, ua - 0.12, ub + 0.12, yb, yb + 0.26, 0, 0.05, 'nudlr')
            K.fbox(F, TRIM, ua - 0.05, ub + 0.05, ya - 0.06, ya, -0.12, 0.04, 'nu')
        elif kind == 'door': recess_box(F, ua, ub, ya, yb, 0.2, GREEN)
        elif kind == 'green': green_bay(F, S['green'])
        elif kind == 'arch': arch_entrance(F, S['arch'])
    # ground-floor sill band, interrupted by bays / arch / door
    gaps = []
    if 'green' in S: gaps.append((S['green']['u0'] - 0.15, S['green']['u1'] + 0.15))
    if 'arch' in S: gaps.append((S['arch']['u0'] - 0.4, S['arch']['u1'] + 0.4))
    if 'door' in S: d = S['door']; gaps.append((d[0] - d[1] / 2, d[0] + d[1] / 2))
    u = 0
    for g0, g1 in sorted(gaps):
        if g0 > u: band(F, u, g0, ROWS[0][0])
        u = max(u, g1)
    if u < L: band(F, u, L, ROWS[0][0])
    # water table (cast-stone base course)
    K.strips(F, TRIM, 0, L, 0, 0.3, 0.04, [(h[1], h[2], h[3], h[4]) for h in low if h[3] < 0.3])
    # zone 2: recessed brick panels between piers, windows with flared lintels, sill bands per row
    cuts = [0] + [c for p in S['panels'] for c in p] + [L]
    for i in range(len(cuts) - 1):
        u0, u1, is_panel = cuts[i], cuts[i + 1], i % 2 == 1
        if u1 - u0 < 0.01: continue
        Fz = shift(F, -PANEL_D) if is_panel else F
        hs = [h for h in mid if h[0] >= u0 - 0.01 and h[1] <= u1 + 0.01]
        K.wall_holes(Fz, BRICK, u0, u1, PANEL_Y0, PANEL_Y1, hs)
        for h in hs: put_win(Fz, *h)
        if is_panel:
            K.quad(F, BRICK, 'r', u0 - 0.001, u0, PANEL_Y0, PANEL_Y1, -PANEL_D, 0)
            K.quad(F, BRICK, 'l', u1, u1 + 0.001, PANEL_Y0, PANEL_Y1, -PANEL_D, 0)
            K.quad(F, BRICK, 'u', u0, u1, PANEL_Y0 - 0.001, PANEL_Y0, -PANEL_D, 0)
            K.quad(F, BRICK, 'd', u0, u1, PANEL_Y1, PANEL_Y1 + 0.001, -PANEL_D, 0)
        for r in range(1, 4):
            bay = S.get('bay')
            segs = [(u0, bay['u0']), (bay['u1'], u1)] if (bay and not is_panel and bay['u0'] > u0 and bay['u1'] < u1) else [(u0, u1)]
            for (s0, s1) in segs: band(Fz, s0, s1, ROWS[r][0])
    # zone 3: frieze, corbel course (3 stepped courses), coping
    K.quad(F, BRICK, 'n', 0, L, PANEL_Y1, BRICK_TOP, 0, 0)
    K.fbox(F, BRICK, 0, L, PANEL_Y1 + 0.45, PANEL_Y1 + 0.55, 0, 0.03, 'nud')
    K.fbox(F, BRICK, 0, L, PANEL_Y1 + 0.55, PANEL_Y1 + 0.65, 0, 0.06, 'nud')
    K.fbox(F, BRICK, 0, L, PANEL_Y1 + 0.65, PANEL_Y1 + 0.75, 0, 0.09, 'nud')
    K.fbox(F, BRICK, 0, L, BRICK_TOP - 0.6, BRICK_TOP, -0.35, 0, 's')
    K.fbox(F, TRIM, -0.05, L + 0.05, BRICK_TOP, BRICK_TOP + 0.14, -0.35, 0.05, 'nud')
    if 'bay' in S: copper_bay(F, S['bay'])
    if 'plaque' in S:
        pu, py = S['plaque']; K.fbox(F, TRIM, pu - 0.3, pu + 0.3, py - 0.2, py + 0.2, 0, 0.03, 'nudlr')


# ------------------------------------------------------------------ set-back copper attic 19.4 .. 22.0
def inset(P, d):
    lines = []
    for i in range(len(P)):
        F = Frame(P[i], P[(i + 1) % len(P)])
        lines.append(((P[i][0] - F.n[0] * d, P[i][1] - F.n[1] * d), F.t))
    out = []
    for i in range(len(lines)):
        (pa, ta), (pb, tb) = lines[i - 1], lines[i]
        den = ta[0] * tb[1] - ta[1] * tb[0]
        s = ((pb[0] - pa[0]) * tb[1] - (pb[1] - pa[1]) * tb[0]) / den
        out.append((pa[0] + ta[0] * s, pa[1] + ta[1] * s))
    return out


RING = orient_right(POLY)
ATT = inset(RING, ATTIC_IN)
EA = edges_of(ATT)
for key, S in FACADES.items():
    ea = by_az(EA, S['az']); F = Frame(ea['a'], ea['b']); L = F.len
    holes = []
    if key != 'rear':
        for u in S['upper'] + S.get('narrow', []):
            ua, w = u - ATTIC_IN, (0.6 if u in S.get('narrow', []) else 1.05)
            if 'bay' in S and S['bay']['u0'] - 0.6 < u < S['bay']['u1'] + 0.6: continue
            if ua - w / 2 < 0.2 or ua + w / 2 > L - 0.2: continue
            holes.append((ua - w / 2, ua + w / 2, *ATTIC_ROW))
    K.wall_holes(F, COPPER, 0, L, BRICK_TOP, ROOFY, holes)
    for h in holes:
        K.window(F, *h, reveal=COPPER, glass=LIT if rnd.random() < 0.4 else GLASS, frame=FRAME, recess=0.1, mv=0, mh=0,
                 transom_at=[], sill=COPPER, sill_depth=0.03)
    K.fbox(F, COPPER, -0.06, L + 0.06, ROOFY - 0.22, ROOFY, 0, 0.06, 'nud')
    u = 0.6   # vertical standing seams of the attic cladding
    while u < L - 0.3:
        if not any(h[0] - 0.05 < u < h[1] + 0.05 for h in holes):
            K.fbox(F, COPPER, u - 0.015, u + 0.015, BRICK_TOP + 0.15, ROOFY - 0.22, 0, 0.02, 'nlr')
        u += 0.6

# roofs: low ring between parapet and attic, main roof on the attic; BPDA rooftop units (23.4-23.5 m)
import bmesh
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
outer = [Vector((x, z, 0)) for x, z in RING]; inner = [Vector((x, z, 0)) for x, z in ATT]
for i in range(len(RING)):   # ring between parapet and attic as quads
    a, b, c, d = RING[i], RING[(i + 1) % len(RING)], ATT[(i + 1) % len(ATT)], ATT[i]
    K.poly3(ROOF, [(p[0], BRICK_TOP + 0.02, p[1]) for p in (a, b, c, d)], (0, 1, 0))
K.flat(ROOF, ATT, ROOFY)
MECHS = [
    [(192.8, 337.3), (194.4, 336.1), (195.9, 338.1), (194.3, 339.3)],
    [(193.4, 344.9), (196.1, 343.0), (197.1, 344.4), (194.4, 346.3)],
    [(194.0, 348.0), (197.6, 345.5), (198.5, 346.8), (194.9, 349.3)],
    [(197.9, 342.7), (200.0, 341.3), (201.8, 344.0), (199.7, 345.5)],
    [(210.8, 336.1), (216.0, 332.2), (217.8, 334.6), (212.5, 338.4)],
]
for i, q in enumerate(MECHS):
    ring = orient_right(q); top = 23.5 if i == 4 else 23.4
    K.prism(MECH, ring, ROOFY, top)

rep = K.flush()
print('MATERIALS', rep, 'TRIS', sum(rep.values()))
bpy.ops.wm.save_as_mainfile(filepath=OUT)
print('SAVED', OUT)
