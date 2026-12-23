"""East Village (NEU, 291 St Botolph St) - facades as modelled geometry. Re-runnable, headless:
  blender -b assets/blender/east/east-village.blend --python research/buildings/east-village/facades.py
  blender -b assets/blender/east/east-village.blend --python tools/blender/blend2glb.py -- assets/glb/east/east-village.glb
The first run moved the round-1 objects (JS export: canvas-textured precast, window atlas, curtain-wall bitmaps) into the
hidden collection 'src'. Every run rebuilds the visible collection 'facades' from the measurements below; only the BPDA
penthouse mesh and the 'Northeastern University' fin lettering are copied from 'src'.
Measurements: research/buildings/east-village/spec.md (Mapillary 2019-12 St Botolph frames, 2026-11 Huntington panos,
2017-10 Gainsborough view; BPDA heights)."""
import bpy, math, os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib, geomkit; importlib.reload(geomkit)
from geomkit import Frame, Geo, material, fresh_collections, copy_src, count_tris

# ---------------------------------------------------------------- measured layout (metres)
G = 6.4            # ground storey
FH = 3.35          # typical floor (16 upper floors -> 60.0)
NUP = 16
TOP = 61.5         # tan parapet (BPDA 61.5-62)
SPINE = 65.5       # glass spine (BPDA 65.5)
BAY = 3.1          # window bay; alternate floors staggered by BAY/2
WW = 1.55          # window slot width
SP0, SP1 = 0.25, 0.95   # ribbed spandrel band in the slot, above floor line
WH, WH_TOP = 2.05, 2.6  # window height (top floor taller)
REC = 0.22         # slot reveal depth (to the window plane)
SPD = -0.10        # spandrel face depth
TRANSOM = 0.55     # low transom above the window bottom

# OSM parts (game x,z)
MAIN = [(182.5, -79.4), (181.8, -80.8), (182.2, -81.0), (181.9, -81.8), (181.4, -81.6), (157.4, -69.3), (154.6, -67.9), (159.4, -59.6), (159.6, -59.2), (160.5, -59.6), (160.3, -60.0), (161.8, -60.9), (166.3, -52.9), (182.6, -61.7), (183.9, -59.3), (183.5, -59.0), (184.0, -58.1), (184.5, -58.4), (226.1, -81.7), (222.0, -88.6), (221.8, -89.0), (221.0, -88.5), (221.2, -88.2), (219.1, -87.1), (214.8, -95.5)]
PARTS = [
    ('tan', TOP, [(182.5, -79.4), (181.8, -80.8), (182.2, -81.0), (181.9, -81.8), (181.4, -81.6), (157.4, -69.3), (154.6, -67.9), (159.4, -59.6), (159.6, -59.2), (160.5, -59.6), (160.3, -60.0), (161.8, -60.9), (174.0, -67.3), (170.9, -73.5)]),
    ('tan', TOP, [(180.5, -66.3), (182.6, -61.7), (183.9, -59.3), (183.5, -59.0), (184.0, -58.1), (184.5, -58.4), (226.1, -81.7), (222.0, -88.6), (221.8, -89.0), (221.0, -88.5), (221.2, -88.2), (219.1, -87.1)]),
    ('bay', TOP, [(161.8, -60.9), (166.3, -52.9), (182.6, -61.7), (180.5, -66.3), (175.8, -63.8), (174.0, -67.3)]),
    ('spine', SPINE, [(182.5, -79.4), (170.9, -73.5), (174.0, -67.3), (175.8, -63.8), (180.5, -66.3), (219.1, -87.1), (214.8, -95.5)]),
]

C = dict(tan='#e3a970', spand='#b47a45', white='#eeede6', base='#3b3f3e', granite='#6f7375', granite_dk='#55595b',
         alu='#c3c7ca', soffit='#dfe2e3', booth='#e2c79a', panel='#d5d9db', roof='#8d8b86', mech='#a7abad', fan='#2c2f31',
         coping='#d8cdb8')


def pip(x, z, poly):
    c = False
    for i in range(len(poly)):
        (x1, z1), (x2, z2) = poly[i], poly[i - 1]
        if (z1 > z) != (z2 > z) and x < (x2 - x1) * (z - z1) / (z2 - z1) + x1: c = not c
    return c


def d_out(x, z):
    bd = 1e9
    for i in range(len(MAIN)):
        a, b = MAIN[i], MAIN[(i + 1) % len(MAIN)]
        dx, dz = b[0] - a[0], b[1] - a[1]; L2 = dx * dx + dz * dz or 1
        t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2))
        bd = min(bd, math.hypot(a[0] + dx * t - x, a[1] + dz * t - z))
    return bd


def outward(poly):
    """reorder so Frame(a,b) normals point outward."""
    a, b = poly[0], poly[1]
    E = Frame(a, b); m = E.xz(E.L / 2, 0.3)
    return poly if not pip(m[0], m[1], poly) else poly[::-1]


g = Geo()
rng = random.Random(8101)
floorY = lambda k: G + k * FH
WIN_LIT, WIN_DARK = 'glassLitRoomWindows', 'glassRoomWindowsDark'


def window(E, a, b, y0, y1, dglass=-0.19, dfront=-0.15, fw=0.06, mats=('frame_white', None), transom=TRANSOM, mullion=True):
    """white-framed 2-light window with a low transom (East Village type)."""
    fm = mats[0]
    gm = mats[1] or (WIN_LIT if rng.random() < 0.5 else WIN_DARK)
    g.quad(gm, E.P(a, y0, dglass), E.P(b, y0, dglass), E.P(b, y1, dglass), E.P(a, y1, dglass), E.N())
    g.ring(fm, E, a, b, y0, y1, fw, dfront, dglass)
    if mullion:
        m = (a + b) / 2; g.bar(fm, E, m - 0.03, m + 0.03, y0 + fw, y1 - fw, dglass, dfront - 0.005)
    if transom:
        g.bar(fm, E, a + fw, b - fw, y0 + transom - 0.03, y0 + transom + 0.03, dglass, dfront - 0.005)


def slot(E, u, yb, top=False, zone='A'):
    """recessed slot: spandrel + window. Returns the hole rect for the wall.
    Detail by height (brief 2026-12-23): zone A (floor 2, <= 9.75 m) full detail; zone B (floor 3) frame + main
    mullion/transom, plain spandrel; zone C (floor 4+) one inset panel: reveal, plain spandrel colour, glass, simple frame."""
    a, b = u - WW / 2, u + WW / 2
    y0 = yb + SP0; ws = yb + SP1; we = ws + (WH_TOP if top else WH)
    g.reveal('precast_tan', E, a, b, y0, we, -REC, 0.0, ('l', 'r', 't'))
    g.reveal('precast_tan', E, a, b, y0, ws, SPD, 0.0, ('b',))
    g.quad('spandrel_ribbed', E.P(a, y0, SPD), E.P(b, y0, SPD), E.P(b, ws, SPD), E.P(a, ws, SPD), E.N())
    if zone == 'A':   # 5 horizontal ribs (photo: striated orange panel)
        for i in range(5):
            yr = y0 + 0.07 + i * 0.13
            g.box('spandrel_ribbed', E, a, b, yr, yr + 0.05, SPD, SPD + 0.035, ('front', 'top', 'bottom'))
    if zone == 'C':
        g.quad('frame_white', E.P(a, ws, -REC), E.P(b, ws, -REC), E.P(b, ws, SPD), E.P(a, ws, SPD), (0, 1, 0))
        gm = WIN_LIT if rng.random() < 0.5 else WIN_DARK
        g.quad(gm, E.P(a, ws, -0.19), E.P(b, ws, -0.19), E.P(b, we, -0.19), E.P(a, we, -0.19), E.N())
        g.ring('frame_white', E, a, b, ws, we, 0.07, -0.15, -0.19)
        return (a, b, y0, we)
    g.box('frame_white', E, a, b, ws - 0.02, ws + 0.03, -REC, SPD + 0.02, ('front', 'top'))
    window(E, a + 0.02, b - 0.02, ws + 0.03, we)
    return (a, b, y0, we)


def joints(E, u0, u1, ys):
    """horizontal precast joints: 3 cm groove, 2 cm deep, at each floor line."""
    for y in ys:
        g.quad('precast_joint', E.P(u0, y - 0.015, -0.02), E.P(u1, y - 0.015, -0.02), E.P(u1, y + 0.015, -0.02), E.P(u0, y + 0.015, -0.02), E.N())
        g.quad('precast_joint', E.P(u0, y + 0.015, -0.02), E.P(u1, y + 0.015, -0.02), E.P(u1, y + 0.015, 0), E.P(u0, y + 0.015, 0), (0, -1, 0))


def coping(E, u0, u1, y):
    g.box('precast_coping', E, u0, u1, y - 0.12, y + 0.08, -0.05, 0.12)


def tan_facade(E, ground='plain', cols=None, u0=0.0, u1=None):
    u1 = E.L if u1 is None else u1
    L = u1 - u0
    for k in range(NUP):
        yb = floorY(k); yt = TOP if k == NUP - 1 else floorY(k + 1)
        us = []
        if cols:
            us = [u0 + c for c in cols]
        elif L >= 4.5:
            nb = max(1, int((L - 1.2) // BAY)); first = u0 + (L - nb * BAY) / 2 + BAY / 2
            off = (BAY / 2) * (k % 2) - (BAY / 4 if nb > 1 else 0)
            for i in range(-1, nb + 1):
                u = first + i * BAY + off
                if u - WW / 2 > u0 + 0.45 and u + WW / 2 < u1 - 0.45: us.append(u)
        holes = [slot(E, u, yb, top=(k == NUP - 1), zone='A' if k == 0 else 'B' if k == 1 else 'C') for u in us]
        g.wall('precast_tan', E, u0, u1, yb + 0.015, yt - (0.015 if k < NUP - 1 else 0), holes)
    joints(E, u0, u1, [floorY(k) for k in range(NUP)])
    if cols and len(cols) == 2:   # cream strip between the two aligned end columns (Gainsborough view 2017)
        a = u0 + cols[0] + WW / 2 + 0.25; b = u0 + cols[1] - WW / 2 - 0.25
        g.box('precast_cream', E, a, b, G, TOP - 1.0, 0, 0.03, ('front', 'left', 'right', 'top'))
    coping(E, u0, u1, TOP)
    if ground == 'plain':
        holes = []
        if L > 6:
            nb = int(L // 4.6)
            for i in range(nb):
                u = u0 + (L - nb * 4.6) / 2 + 2.3 + i * 4.6; holes.append((u - 0.9, u + 0.9, 1.2, 4.4))
        g.wall('precast_tan', E, u0, u1, 0.55, G - 0.015, holes)
        for (a, b, c, e) in holes:
            g.reveal('precast_tan', E, a, b, c, e, -0.18)
            window(E, a, b, c, e, dglass=-0.16, dfront=-0.12, fw=0.07, mats=('alu_mullion', 'glassLitStorefront'), transom=2.4)
        g.box('base_dark', E, u0, u1, 0, 0.55, -0.02, 0.06, ('front', 'top', 'left', 'right'))


def curtain(E, y0, y1, glass='glassLitCurtain', mod=1.5, u0=0.0, u1=None, opaque=0.25, band=True):
    """curtain wall: vision glass + light opaque panels, extruded aluminium mullions and transoms."""
    u1 = E.L if u1 is None else u1
    nm = max(1, round((u1 - u0) / mod)); w = (u1 - u0) / nm
    N = E.N()
    floors = [y0] + [floorY(k) for k in range(NUP + 1) if y0 + 0.3 < floorY(k) < y1 - 0.3] + [y1]
    for i in range(nm):
        a, b = u0 + i * w, u0 + (i + 1) * w
        op_col = rng.random() < opaque
        for ya, yb in zip(floors, floors[1:]):
            if op_col and ya >= G - 0.01:
                g.quad('curtain_panel', E.P(a, ya, -0.06), E.P(b, ya, -0.06), E.P(b, yb, -0.06), E.P(a, yb, -0.06), N); continue
            ys = ya + (0.9 if band and ya >= G - 0.01 and yb - ya > 2 else 0)
            if ys > ya: g.quad('curtain_panel', E.P(a, ya, -0.06), E.P(b, ya, -0.06), E.P(b, ys, -0.06), E.P(a, ys, -0.06), N)
            g.quad(glass, E.P(a, ys, -0.06), E.P(b, ys, -0.06), E.P(b, yb, -0.06), E.P(a, yb, -0.06), N)
    for i in range(nm + 1):
        u = u0 + i * w; g.bar('alu_mullion', E, u - 0.04, u + 0.04, y0, y1, -0.06, 0.09)
    for y in floors[1:-1]:
        g.bar('alu_mullion', E, u0, u1, y - 0.05, y + 0.05, -0.06, 0.08)
        if band and y >= G and y < y1 - 2: g.bar('alu_mullion', E, u0, u1, y + 0.87, y + 0.92, -0.06, 0.05)
    g.box('alu_mullion', E, u0 - 0.05, u1 + 0.05, y1 - 0.5, y1, -0.05, 0.12)


F4 = Frame((184.5, -58.4), (226.1, -81.7))
BAYF, BAYY = 4.2, 5.6


def st_botolph_ground(E):
    L = E.L; ARC0, DEP, CEIL = 33.0, 4.4, 5.4
    holes = []; u = 0.6
    while u + 3.1 < ARC0 - 0.6: holes.append((u, u + 3.1, 0.5, 4.95)); u += 4.6
    g.wall('precast_tan', E, 0, ARC0, 0.5, G - 0.3, holes)
    for (a, b, c, e) in holes:
        g.reveal('precast_tan', E, a, b, c, e, -0.25)
        g.quad('glassLitStorefront', E.P(a, c, -0.22), E.P(b, c, -0.22), E.P(b, e, -0.22), E.P(a, e, -0.22), E.N())
        for m in (a, (a + b) / 2, b): g.bar('alu_mullion', E, max(a, m - 0.05), min(b, m + 0.05), c, e, -0.25, -0.15)
        for y in (c, 3.95, e - 0.08): g.bar('alu_mullion', E, a, b, y, y + 0.08, -0.25, -0.16)
        g.box('alu_mullion', E, (a + b) / 2 - 0.75, (a + b) / 2 + 0.75, c, 2.6, -0.22, -0.2, ('front',))  # door leaf frame tint
    g.box('base_dark', E, 0, ARC0, 0, 0.5, -0.02, 0.06, ('front', 'top', 'left'))
    g.box('precast_band', E, -0.02, L + 0.02, G - 0.3, G, 0, 0.1)          # band over the ground storey
    PW = 1.2
    g.box('precast_tan', E, ARC0, ARC0 + PW, 0.5, CEIL, -DEP, 0, ('front', 'right'))
    g.box('precast_tan', E, L - 1.5, L, 0.5, CEIL, -DEP, 0, ('front', 'left', 'right'))
    for p, q in ((ARC0, ARC0 + PW), (L - 1.5, L)): g.box('base_dark', E, p - 0.02, q + 0.02, 0, 0.5, -DEP, 0.06, ('front', 'top', 'left', 'right'))
    for uc in (43.4,):   # ONE deep granite-clad pier (photo 520159972730081: dark stone, galvanised angle on the street edge)
        g.box('granite', E, uc - 0.75, uc + 0.75, 0.45, CEIL, -3.2, -0.1, ('front', 'back', 'left', 'right'))
        g.box('granite_base', E, uc - 0.79, uc + 0.79, 0, 0.45, -3.24, -0.06, ('front', 'back', 'left', 'right', 'top'))
        for s in (-1, 1):
            uu = uc + s * 0.75
            g.box('alu_mullion', E, uu - 0.05, uu + 0.05, 0.45, CEIL, -0.2, -0.06)
    back = E.shifted(-DEP); bu0, bu1 = ARC0 + PW, L - 1.5
    g.wall('precast_tan', back, bu0, bu1, 0, CEIL, [(bu0 + 0.4, bu1 - 0.4, 0.45, 4.6)])
    g.quad('glassLitStorefront', back.P(bu0 + 0.4, 0.45, -0.1), back.P(bu1 - 0.4, 0.45, -0.1), back.P(bu1 - 0.4, 4.6, -0.1), back.P(bu0 + 0.4, 4.6, -0.1), back.N())
    n = 6; st = (bu1 - bu0 - 0.8) / n
    for i in range(n + 1):
        m = bu0 + 0.4 + i * st; g.bar('alu_mullion', back, m - 0.05, m + 0.05, 0.45, 4.6, -0.1, -0.02)
    for y in (0.45, 3.7, 4.54): g.bar('alu_mullion', back, bu0 + 0.4, bu1 - 0.4, y, y + 0.07, -0.1, -0.02)
    g.quad('soffit_white', E.P(ARC0, CEIL, -DEP), E.P(L, CEIL, -DEP), E.P(L, CEIL, 0), E.P(ARC0, CEIL, 0), (0, -1, 0))
    u = ARC0 + 2.5
    while u < L - 1.5:
        g.quad('lampSoffit', E.P(u - 0.3, CEIL - 0.01, -DEP + 0.6), E.P(u + 0.3, CEIL - 0.01, -DEP + 0.6), E.P(u + 0.3, CEIL - 0.01, -0.6), E.P(u - 0.3, CEIL - 0.01, -0.6), (0, -1, 0)); u += 2.5
    g.box('precast_tan', E, ARC0, L, CEIL, G - 0.3, -0.4, 0, ('front', 'bottom'))
    # guard booth (photo: cream clapboard hut, white trim, grey gable roof, door facing the street)
    ub, d = 41.0, -2.6
    g.box('booth_cream', E, ub - 0.8, ub + 0.8, 0.0, 2.5, d - 0.8, d + 0.8, ('front', 'back', 'left', 'right'))
    for y in [0.3 + 0.18 * i for i in range(12)]:   # clapboard lap lines
        g.box('booth_cream', E, ub - 0.8, ub + 0.8, y, y + 0.03, d + 0.8, d + 0.815, ('front', 'top'))
    g.box('frame_white', E, ub - 0.9, ub + 0.9, 2.5, 2.65, d - 0.9, d + 0.9)
    for s in (-1, 1):
        g.quad('roof_shingle', E.P(ub - 0.95, 2.65, d + s * 0.95), E.P(ub + 0.95, 2.65, d + s * 0.95), E.P(ub + 0.95, 3.1, d), E.P(ub - 0.95, 3.1, d), (E.nx * s, 0.7, E.nz * s))
    for uu in (ub - 0.95, ub + 0.95):
        g.poly('frame_white', [E.P(uu, 2.65, d - 0.95), E.P(uu, 2.65, d + 0.95), E.P(uu, 3.1, d)], (E.tx if uu > ub else -E.tx, 0, E.tz if uu > ub else -E.tz))
    g.box('door_dark', E, ub - 0.35, ub + 0.35, 0.1, 2.1, d + 0.8, d + 0.84)
    g.quad('glassLitStorefront', E.P(ub - 0.25, 1.2, d + 0.845), E.P(ub + 0.25, 1.2, d + 0.845), E.P(ub + 0.25, 1.95, d + 0.845), E.P(ub - 0.25, 1.95, d + 0.845), E.N())


# ---------------------------------------------------------------- walls per part
for kind, h, poly in PARTS:
    poly = outward(poly)
    n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        E = Frame(a, b)
        if E.L < 0.3: continue
        mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        ext = d_out(mx, mz) < 0.08 and d_out(*a) < 0.08 and d_out(*b) < 0.08
        if not ext:
            if kind == 'spine': curtain(E, TOP - 0.6, SPINE)
            continue
        if kind == 'spine':
            curtain(E, 0.0, SPINE); g.box('base_dark', E, 0, E.L, 0, 0.5, 0, 0.12, ('front', 'top')); continue
        if kind == 'bay':
            if abs(E.tx - F4.tx) < 0.05 and abs(E.tz - F4.tz) < 0.05:
                curtain(E, 0.0, BAYY, 'glassLitEntryBay', 1.5, opaque=0, band=False); continue
            W = Frame(a, (b[0] + F4.nx * BAYF, b[1] + F4.nz * BAYF))
            if W.nx * E.nx + W.nz * E.nz < 0: W = Frame(a, W.b, (E.nx, E.nz))
            curtain(W, 0.0, TOP, 'glassLitEntryBay', 1.5, opaque=0.1); continue
        isF4 = abs(E.tx - F4.tx) < 0.02 and abs(E.tz - F4.tz) < 0.02 and E.L > 30
        if isF4: tan_facade(E, ground='none'); st_botolph_ground(E); continue
        if E.L < 2.6:
            g.box('precast_tan', E, 0, E.L, 0, TOP, -0.01, 0, ('front',)); coping(E, 0, E.L, TOP); continue
        if 7.5 < E.L < 9.0: tan_facade(E, cols=[E.L / 2 - 1.75, E.L / 2 + 1.75]); continue
        tan_facade(E)
    rh = h - (0.7 if kind == 'tan' else 0.4)
    g.flat('roof_gravel', poly, rh)
    if kind == 'tan':   # parapet inner face
        for i in range(n):
            a, b = poly[i], poly[(i + 1) % n]; E = Frame(a, b)
            if E.L > 0.3 and d_out((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) < 0.08:
                g.quad('precast_tan', E.P(0, rh, -0.12), E.P(E.L, rh, -0.12), E.P(E.L, TOP, -0.12), E.P(0, TOP, -0.12), (-E.nx, 0, -E.nz))

# ---------------------------------------------------------------- entry: fin sign, canopy, brought-forward glass bay, doors
E = F4
g.box('fin_white', E, -0.75, -0.3, 5.2, 22.5, -0.4, 2.7)
cu0, cu1, cd0, cd1, cy = -17.6, -0.75, -4.1, 4.3, 5.0
g.box('fin_white', E, cu0, cu1, cy + 0.06, cy + 0.55, cd0, cd1, ('front', 'left', 'right', 'top'))
g.box('soffit_white', E, cu0, cu1, cy, cy + 0.06, cd0, cd1, ('bottom', 'front', 'left', 'right'))
g.box('door_dark', E, cu0, cu1, cy + 0.55, cy + 0.7, cd1 - 0.25, cd1)
for uu in [cu0 + 1.6 + 2.0 * i for i in range(8)]:   # recessed downlights in the canopy soffit
    g.quad('lampSoffit', E.P(uu - 0.2, cy - 0.005, 0.0), E.P(uu + 0.2, cy - 0.005, 0.0), E.P(uu + 0.2, cy - 0.005, 0.4), E.P(uu - 0.2, cy - 0.005, 0.4), (0, -1, 0))
cx, _, cz = E.P(-3.2, 0, 3.6)
g.cyl('alu_mullion', cx, cz, 0.15, cy, 0.34, 16, top=False)
g.cyl('granite_base', cx, cz, 0.0, 0.15, 0.42, 16)
u0, u1, d = -18.56, -0.05, 0.1
FE = Frame(E.xz(u0, d), E.xz(u1, d), (E.nx, E.nz))
curtain(FE, BAYY, TOP, 'glassLitEntryBay', 1.5, opaque=0.1)
g.quad('soffit_white', E.P(u0, BAYY, -4.1), E.P(u1, BAYY, -4.1), E.P(u1, BAYY, d), E.P(u0, BAYY, d), (0, -1, 0))
g.flat('roof_gravel', [E.xz(u0, -4.1), E.xz(u1, -4.1), E.xz(u1, d), E.xz(u0, d)], TOP - 0.4)
for i in range(3):   # entrance doors in the lobby glass
    u = -10.5 + i * 2.6
    g.ring('door_dark', E, u - 1.0, u + 1.0, 0.0, 2.7, 0.1, -4.04, -4.10)
    g.bar('door_dark', E, u - 0.03, u + 0.03, 0.1, 2.6, -4.10, -4.04)
    for s in (-1, 1): g.bar('alu_mullion', E, u + s * 0.25 - 0.015, u + s * 0.25 + 0.015, 0.9, 1.3, -4.04, -3.98)

# ---------------------------------------------------------------- rooftop (zone C, rough massing): mechanical screen, twin cooling towers, ducts, AHUs
E7 = Frame((214.8, -95.5), (182.5, -79.4))
if pip(*E7.xz(5, 0.5), MAIN): E7 = E7.flipped()
y0 = SPINE - 0.4; y1 = y0 + 2.8; ua, ub, da, db = 1.2, 30.5, -8.4, -1.0
for (p, q, r, s) in ((ua, ub, db - 0.15, db), (ua, ub, da, da + 0.15), (ua, ua + 0.15, da, db), (ub - 0.15, ub, da, db)):
    g.box('mech_screen', E7, p, q, y0, y1, r, s, ('front', 'back', 'left', 'right', 'top'))
for u in (4.2, 9.0):
    g.box('mech_metal', E7, u - 2.3, u + 2.3, y0, y0 + 3.4, -7.0, -2.4, ('front', 'back', 'left', 'right', 'top'))
    x, _, z = E7.P(u, 0, -4.7)
    g.cyl('mech_metal', x, z, y0 + 3.4, y0 + 4.2, 1.85, 12, top=False)   # zone C: rough massing only
    g.cyl('fan_dark', x, z, y0 + 3.4, y0 + 3.5, 1.8, 12)
for (p, q, hh0, hh1, r, s) in ((11.3, 27.0, 0.4, 1.3, -2.2, -1.4), (15.0, 15.9, 0.4, 1.3, -3.0, -2.2), (23.5, 24.4, 0.4, 1.3, -2.5, -2.2), (12, 19, 0, 2.1, -7.5, -3.0), (21, 27.5, 0, 1.8, -6.5, -2.5)):
    g.box('mech_metal', E7, p, q, y0 + hh0, y0 + hh1, r, s, ('front', 'back', 'left', 'right', 'top'))

# ---------------------------------------------------------------- materials (plain colours sampled from the references)
lit = lambda i: {'neuNight': "{'day': ['#ffffff', 0], 'night': ['#ffd9a0', %s], 't0': 0, 't1': 1}" % i}
M = {
    'precast_tan': material('precast_tan', C['tan'], 0.85),
    'precast_joint': material('precast_joint', '#9a6c43', 0.9),
    'precast_band': material('precast_band', '#d4a670', 0.85),
    'precast_cream': material('precast_cream', '#efe1c4', 0.85),
    'precast_coping': material('precast_coping', C['coping'], 0.8),
    'spandrel_ribbed': material('spandrel_ribbed', C['spand'], 0.75),
    'frame_white': material('frame_white', C['white'], 0.5),
    'fin_white': material('fin_white', '#e9ebeb', 0.55),
    'soffit_white': material('soffit_white', C['soffit'], 0.7),
    WIN_LIT: material(WIN_LIT, '#6d8ea6', 0.12, 0.3, lit(0.9)),
    WIN_DARK: material(WIN_DARK, '#5f7d93', 0.12, 0.3),
    'glassLitCurtain': material('glassLitCurtain', '#9fb2bf', 0.08, 0.45, lit(0.7)),
    'curtain_panel': material('curtain_panel', C['panel'], 0.5, 0.2),
    'glassLitEntryBay': material('glassLitEntryBay', '#81b0cd', 0.06, 0.5, lit(0.8)),
    'glassLitStorefront': material('glassLitStorefront', '#4d6372', 0.1, 0.3, lit(1.1)),
    'alu_mullion': material('alu_mullion', C['alu'], 0.35, 0.8),
    'base_dark': material('base_dark', C['base'], 0.8),
    'granite': material('granite', C['granite'], 0.35),
    'granite_base': material('granite_base', C['granite_dk'], 0.5),
    'booth_cream': material('booth_cream', C['booth'], 0.8),
    'roof_shingle': material('roof_shingle', '#6a6e72', 0.9),
    'door_dark': material('door_dark', '#2c3134', 0.5, 0.3),
    'roof_gravel': material('roof_gravel', C['roof'], 0.95),
    'mech_metal': material('mech_metal', C['mech'], 0.5, 0.5),
    'mech_screen': material('mech_screen', '#c3c6c6', 0.55, 0.4),
    'fan_dark': material('fan_dark', C['fan'], 0.7),
    'lampSoffit': material('lampSoffit', '#f4f1e6', 0.6, 0.0, {'neuNight': "{'day': ['#ffffff', 0], 'night': ['#fff2d8', 1.6], 't0': 0, 't1': 1}"}),
}
# draw-call budget: fold tiny trims into their nearest real surface type
ALIAS = {'precast_joint': 'precast_joint', 'precast_band': 'precast_tan', 'precast_cream': 'precast_coping', 'fin_white': 'frame_white',
         'soffit_white': 'frame_white', 'granite_base': 'granite', 'roof_shingle': 'base_dark', 'door_dark': 'base_dark',
         'booth_cream': 'precast_coping', 'mech_screen': 'mech_metal', 'fan_dark': 'base_dark'}
for k, v in ALIAS.items():
    if k in g.acc and k != v:
        A = g.acc.pop(k); B = g._a(v); off = len(B['v'])
        B['v'] += A['v']; B['uv'] += A['uv']; B['f'] += [tuple(i + off for i in f) for f in A['f']]
for k in list(M):
    if k in ALIAS and ALIAS[k] != k: bpy.data.materials.remove(M.pop(k))

src, oc = fresh_collections()
names = {'precast_tan': 'facade_precast_tan', 'spandrel_ribbed': 'spandrels_ribbed', 'frame_white': 'window_frames_fin_canopy',
         WIN_LIT: 'windows_glass_lit', WIN_DARK: 'windows_glass_dark', 'glassLitCurtain': 'curtainwall_glass', 'curtain_panel': 'curtainwall_panels',
         'glassLitEntryBay': 'entry_bay_glass', 'glassLitStorefront': 'storefronts_glass', 'alu_mullion': 'mullions_aluminium',
         'base_dark': 'plinth_doors_dark', 'granite': 'arcade_piers_granite', 'roof_gravel': 'roofs_gravel', 'mech_metal': 'roof_mechanical',
         'lampSoffit': 'soffit_lights', 'precast_coping': 'coping_cream', 'precast_joint': 'precast_joints'}
objs = g.build(oc, M, names)
# kept from the round-1 export: BPDA penthouse mesh (re-materialed) and the fin lettering
objs.append(copy_src(src, 'penthouse_bpda', oc, 'penthouse_mech_bpda', M['mech_metal']))
objs.append(copy_src(src, 'sign_northeastern_university', oc, 'fin_lettering_northeastern'))
objs = [o for o in objs if o]
print('EV_FACADES objects', len(objs), 'tris', count_tris(objs))
for o in sorted(objs, key=lambda o: o.name): print('  ', o.name, count_tris([o]), [m.name for m in o.data.materials])
bpy.ops.wm.save_mainfile()
