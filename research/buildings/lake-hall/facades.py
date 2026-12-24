"""Lake Hall (43 Leon St, OSM w88149480): rebuild every exterior facade as modelled geometry.

Re-runnable, headless:
  blender -b --factory-startup --python research/buildings/lake-hall/facades.py
  blender -b assets/blender/westvillage/lake-hall.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/lake-hall.glb
Measurements: research/buildings/lake-hall/spec.md (+ facade-*.json). Kit: research/buildings/lake-hall/millkit.py.
"""
import bpy, math, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, HERE)
import millkit as mk
from millkit import Facade, Opening, seg_arch, round_arch

mk.reset_scene()
rng = random.Random('lake-hall')
B = mk.Builder('lake')

brick_img = mk.brick_image('brick_running_bond_lake', seed=7)
M = {}
M['brick'] = B.mat('brick', 'brick_red_lake', '#986553', 0.9, image=brick_img, tile=2.0)
M['stone'] = B.mat('stone', 'stone_trim_lake', '#c9c1ae', 0.8)
M['grille'] = M['stone']                                     # AC louvre panel (light grey)
M['frame'] = B.mat('frame', 'frame_bronze_lake', '#3b3532', 0.5, 0.3)
M['glass'] = B.mat('glass', 'glass_window_lake', '#3f4d5a', 0.08, 0.1, night='glass')
M['glassLit'] = B.mat('glassLit', 'glassLit_window_lake', '#3f4d5a', 0.08, 0.1, night='glassLit')
M['blind'] = B.mat('blind', 'fabric_blind_lake', '#a8a090', 0.9)
M['ac'] = B.mat('ac', 'metal_ac_unit_white', '#d8dad7', 0.6, 0.1)
M['roof'] = B.mat('roof', 'roof_membrane_grey_lake', '#6a6b6c', 0.95)
M['metal'] = B.mat('metal', 'metal_grey_lake', '#7a7d80', 0.45, 0.6)
M['lamp'] = B.mat('lamp', 'lamp_fixture_lake', '#f4ecd8', 0.4, emit=('#ffe2a8', 0.05), night='lamp')
M['door'] = B.mat('door', 'paint_door_dark_lake', '#2c2a29', 0.6)

# ---------------- plan (game x, z). The NW corner is a 4.6 m chamfer FN -> FW (on the extended face lines).
SWc, FW, FN, NEc = (-142.4, 202.0), (-139.60, 154.14), (-135.68, 151.75), (-98.7, 168.1)
E1, E2, E3, S = (-99.6, 180.6), (-118.9, 179.5), (-120.3, 204.0), (-124.5, 203.7)
P = [SWc, FW, FN, NEc, E1, E2, E3, S]
DECK, PAR = 19.3, 20.9
WEST = Facade(FW, SWc, (-1, 0), 'west')            # Leon St; spec u = WEST u - 1.67
NORTH = Facade(NEc, FN, (0, -1), 'north')          # Greenleaf St; spec u from the Nightingale corner
CORNER = Facade(FN, FW, (-1, -1), 'corner')
COURT_E = Facade(E3, E2, (1, 0), 'court_east')
COURT_S = Facade(E2, E1, (0, 1), 'court_south')
PARTY_E = Facade(E1, NEc, (1, 0), 'party_nightingale')
SOUTH_P = Facade(SWc, S, (0, 1), 'party_holmes')
SOUTH_R = Facade(S, E3, (0, 1), 'south_return')
UW = 1.67

FL = [1.40 + 3.55 * k for k in range(5)]
REC = 0.22
SILLBAND = (FL[4] + 0.37, FL[4] + 0.55)          # continuous stone sill band under the square-headed top storey
CORN = (19.55, 19.85, 0.14)                      # stone cornice band of the quoined parts


def column(c, w, rows=range(5), basement='arch', bw=None, flat_top=True):
    ops = []
    for r in rows:
        ys = FL[r] + 0.55
        yc = ys + 2.75
        if r == 4 and flat_top:
            o = Opening(c - w / 2, c + w / 2, ys, [(c - w / 2, ys + 2.45), (c + w / 2, ys + 2.45)], REC)
        else:
            o = Opening(c - w / 2, c + w / 2, ys, seg_arch(c - w / 2, c + w / 2, yc - 0.2, 0.2, 6), REC)
        o.kw['row'] = r + 1
        ops.append(o)
    if basement == 'arch':
        bw_ = bw or w
        o = Opening(c - bw_ / 2, c + bw_ / 2, 0.35, seg_arch(c - bw_ / 2, c + bw_ / 2, 1.22 - 0.18, 0.18, 6), REC)
        o.kw['row'] = 0; ops.append(o)
    elif basement == 'rect':
        bw_ = bw or 1.0
        o = Opening(c - bw_ / 2, c + bw_ / 2, 0.45, [(c - bw_ / 2, 1.10), (c + bw_ / 2, 1.10)], REC)
        o.kw['row'] = 0; ops.append(o)
    return ops


def dress(F, ops, keystones=(), ac_rate=0.45, band_sills=True, stone_rings=False):
    for o in ops:
        r = o.kw['row']
        flat = len(o.top) == 2
        if not flat:
            B.arch_ring(F, o, M['stone'] if stone_rings else M['brick'], ring=0.22 if r else 0.18)
        elif r == 5:
            B.fbox(F, o.u0 - 0.05, o.u1 + 0.05, o.top[0][1], o.top[0][1] + 0.22, 0.0, 0.02, M['brick'], skip=('back',))
        if not (r == 5 and band_sills):
            B.sill(F, o, M['stone'], ext=0.08, h=0.12 if r else 0.15, proj=0.06)
        if r in keystones:
            B.keystone(F, o, M['stone'], h=0.40, w0=0.20, w1=0.30)
        if r == 0:
            B.window(F, o, M, rail=0.5, lit=rng.random() < 0.15)
        else:
            B.window(F, o, M, rail=0.44, blind=(rng.uniform(0.25, 0.6) if rng.random() < 0.3 else 0),
                     lit=rng.random() < 0.35, ac=(r <= 4 and rng.random() < ac_rate))


def quoin_strip(F, a, b, y0=1.40, y1=PAR - 0.02):
    """light stone quoin strip with toothed edges (Greenleaf St and Leon St quoined parts)."""
    B.fbox(F, a + 0.08, b - 0.08, y0, y1, 0.0, 0.04, M['stone'], skip=('back',))
    B.quoins(F, (a + b) / 2, y0, y1, M['stone'], long=b - a + 0.14, short=b - a - 0.02, course=0.40, proj=0.05)


def parapet_panels(F, a, b, n):
    w = (b - a) / n
    for k in range(n):
        u0, u1 = a + k * w + 0.25, a + (k + 1) * w - 0.25
        for (p, q, y0, y1) in ((u0, u1, 20.0, 20.08), (u0, u1, 20.62, 20.70), (u0, u0 + 0.08, 20.0, 20.70),
                               (u1 - 0.08, u1, 20.0, 20.70)):
            B.fbox(F, p, q, y0, y1, 0.0, 0.04, M['stone'], skip=('back',))


# =============== NORTH / Greenleaf St (u from the re-entrant corner with Nightingale)
n_ops = []
for k in range(6):                                         # plain part: 6 bays x 2.667, w 1.70, arched basement
    n_ops += column(1.333 + 2.667 * k, 1.70)
n_strip = column(17.75, 1.45, basement='rect')             # strip bay between two quoin strips
n_q = []
for k in range(7):                                         # quoined part: 7 bays x 2.6, w 1.65, rect basement
    n_q += column(20.8 + 2.6 * k, 1.65, basement='rect')
B.wall(NORTH, 0.0, PAR, n_ops + n_strip + n_q, M['brick'], reveals=True)
dress(NORTH, n_ops)
dress(NORTH, n_strip + n_q, keystones=(1, 2))
B.fbox(NORTH, 0.0, 16.0, *SILLBAND[:2], 0.0, 0.06, M['stone'], skip=('back',))
B.fbox(NORTH, 16.0, NORTH.L, *SILLBAND[:2], 0.0, 0.06, M['stone'], skip=('back',))
for (a, b) in ((16.0, 16.55), (18.95, 19.5)):
    quoin_strip(NORTH, a, b)
quoin_strip(NORTH, NORTH.L - 0.55, NORTH.L)
B.fbox(NORTH, 16.0, NORTH.L, 1.70, 1.93, 0.0, 0.08, M['stone'], skip=('back',))      # water table
B.fbox(NORTH, 16.0, NORTH.L + 0.14, CORN[0], CORN[1], 0.0, CORN[2], M['stone'], skip=('back',))
parapet_panels(NORTH, 19.5, NORTH.L - 0.55, 7)

# =============== NW chamfer: entrance bay "43" (Commons, Piotrus 2008 / E. Orde)
C = CORNER; cu = C.L / 2
door43 = Opening(cu - 0.80, cu + 0.80, 0.75, round_arch(cu - 0.80, cu + 0.80, 2.90, 10), 0.45, 'door')
c_ops = [door43]
c_ops += column(cu, 1.45, rows=range(1, 5), basement=None)
B.wall(C, 0.0, PAR, c_ops, M['brick'])
dress(C, [o for o in c_ops if o.kind != 'door' and o.kw['row'] >= 3], keystones=(3, 4))
w2 = [o for o in c_ops if o.kind != 'door' and o.kw['row'] == 2][0]
B.window(C, w2, M, rail=0.44)
for (a, b) in ((w2.u0 - 0.18, w2.u0), (w2.u1, w2.u1 + 0.18)):            # stone architrave of the storey-2 window
    B.fbox(C, a, b, w2.ys, w2.top[0][1], 0.0, 0.05, M['stone'], skip=('back',))
B.arch_ring(C, w2, M['stone'], ring=0.18, proj=0.05, ext=0.18)
B.keystone(C, w2, M['stone'], h=0.45, w0=0.22, w1=0.32, proj=0.08)
B.fbox(C, w2.u0 - 0.30, w2.u1 + 0.30, w2.ys - 0.16, w2.ys + 0.02, -0.1, 0.12, M['stone'], skip=('back',))
for u in (w2.u0 - 0.15, w2.u1 + 0.15):                                    # brackets under the sill
    B.fbox(C, u - 0.09, u + 0.09, w2.ys - 0.55, w2.ys - 0.16, 0.0, 0.10, M['stone'], skip=('back',))
B.reveal(C, door43, M['stone'])
B.arch_ring(C, door43, M['stone'], ring=0.30, proj=0.08)
B.keystone(C, door43, M['stone'], h=0.50, w0=0.26, w1=0.36, proj=0.12)
for (a, b) in ((cu - 1.15, cu - 0.80), (cu + 0.80, cu + 1.15)):
    B.fbox(C, a, b, 0.0, 2.90, 0.0, 0.08, M['stone'], skip=('back',))
B.window(C, door43, M, glazed_door=True)
B.fbox(C, cu - 0.74, cu + 0.74, 2.86, 2.94, -0.45, -0.37, M['frame'])
B.fbox(C, cu - 0.74, cu + 0.74, 0.75, 2.86, -0.45, -0.40, M['door'], skip=('back',))
B.fbox(C, cu - 0.03, cu + 0.03, 0.75, 2.86, -0.40, -0.36, M['frame'])
B.text(C, '43', cu, 3.10, 0.28, M['ac'], d=-0.45, depth=0.01)
# cartouche + LAKE HALL plaque between the door arch and the storey-2 window
B.fbox(C, cu - 1.10, cu + 1.10, 4.10, 4.62, 0.0, 0.06, M['stone'], skip=('back',))
B.text(C, 'LAKE HALL', cu, 4.24, 0.24, M['door'], d=0.06, depth=0.01)
B.fbox(C, cu - 0.35, cu + 0.35, 4.62, 4.95, 0.0, 0.10, M['stone'], skip=('back',))
quoin_strip(C, 0.0, 0.55); quoin_strip(C, C.L - 0.55, C.L)
B.fbox(C, 0.0, C.L, SILLBAND[0], SILLBAND[1], 0.0, 0.06, M['stone'], skip=('back',))
B.fbox(C, -0.14, C.L + 0.14, CORN[0], CORN[1], 0.0, CORN[2], M['stone'], skip=('back',))
parapet_panels(C, 0.55, C.L - 0.55, 1)
# steps 3 x 0.20 in front of the door (matches the module's walkable steps, 0.9 m deep)
for k in range(3):     # tops 0.75 / 0.55 / 0.35 over a 0.15 sidewalk (module walkable: 3 x 0.3 m treads, 2 m wide)
    B.fbox(C, cu - 1.0, cu + 1.0, 0.0, 0.745 - 0.2 * k, -0.45 if k == 0 else 0.3 * k, 0.3 * (k + 1), M['stone'], skip=('back',))
B.fbox(C, cu + 1.20, cu + 1.40, 2.60, 2.95, 0.0, 0.20, M['lamp'])

# =============== WEST / Leon St (spec u from (-139.7,155.8); +UW in this facade)
wb = [2.9 + 3.05 * k for k in range(14)]
w_ops, w_keys, w_plain = [], [], []
special = {}
for i, c in enumerate(wb):
    u = c + UW
    quoined = i < 4 or i == 13
    if i == 5:                                             # bay 6: "41A" storefront door + raised storey-1 window
        col = column(u, 1.85, rows=range(1, 5), basement=None)
        special['41A'] = u
    elif i == 12:                                          # bay 13: main entrance, windows on storeys 2-5
        col = column(u, 1.85, rows=range(1, 5), basement=None)
        special['main'] = u
    else:
        col = column(u, 1.85, basement='rect' if quoined else 'arch')
    if i == 5:
        col = [o for o in col if o.kw['row'] != 1] + [Opening(u - 0.925, u + 0.925, 3.40, seg_arch(u - 0.925, u + 0.925, FL[0] + 0.55 + 2.55, 0.2, 6), REC, row=1)]
    (w_keys if quoined else w_plain).extend(col)
d41 = Opening(special['41A'] - 0.85, special['41A'] + 0.85, 0.05, [(special['41A'] - 0.85, 3.0), (special['41A'] + 0.85, 3.0)], 0.30, 'door')
dsv = Opening(19.20 + UW, 19.95 + UW, 0.05, round_arch(19.20 + UW, 19.95 + UW, 2.30, 6), 0.35, 'door')
um = special['main']
dmain = Opening(um - 0.80, um + 0.80, 0.95, [(um - 0.80, 3.55), (um + 0.80, 3.55)], 0.60, 'door')
B.wall(WEST, 0.0, PAR, w_keys + w_plain + [d41, dsv, dmain], M['brick'])
dress(WEST, w_plain, ac_rate=0.5)
dress(WEST, w_keys, keystones=(1, 2), ac_rate=0.4)
B.fbox(WEST, 0.0, WEST.L, SILLBAND[0], SILLBAND[1], 0.0, 0.06, M['stone'], skip=('back',))
# quoined NW part: corner quoin, 3 keystone bays, quoin, 1 bay, quoin; water table + cornice band + parapet panels
qa = [(0.0, 0.55), (10.05 + UW, 11.0 + UW), (13.1 + UW, 14.05 + UW), (44.45 + UW, 45.4 + UW)]
for (a, b) in qa:
    quoin_strip(WEST, a, b)
B.fbox(WEST, 0.0, 14.05 + UW, 1.70, 1.93, 0.0, 0.08, M['stone'], skip=('back',))
B.fbox(WEST, 41.0 + UW, 45.4 + UW, 1.70, 1.93, 0.0, 0.08, M['stone'], skip=('back',))
B.fbox(WEST, -0.14, 14.05 + UW, CORN[0], CORN[1], 0.0, CORN[2], M['stone'], skip=('back',))
B.fbox(WEST, 41.0 + UW, 45.4 + UW, CORN[0], CORN[1], 0.0, CORN[2], M['stone'], skip=('back',))
parapet_panels(WEST, 0.55, 10.05 + UW, 3)
parapet_panels(WEST, 11.0 + UW, 13.1 + UW, 1)
# "41A": aluminium storefront door + transom with white numerals, wall lamp, dark service door beside it
B.window(WEST, d41, M, glazed_door=True)
B.fbox(WEST, d41.u0 + 0.06, d41.u1 - 0.06, 2.30, 2.38, -0.30, -0.22, M['frame'])
B.fbox(WEST, d41.u0 + 0.06, d41.u1 - 0.06, 0.05, 0.30, -0.30, -0.23, M['frame'])
B.fbox(WEST, special['41A'] - 0.03, special['41A'] + 0.03, 0.05, 2.30, -0.30, -0.22, M['frame'])
B.text(WEST, '41A', special['41A'] - 0.35, 2.50, 0.30, M['ac'], d=-0.30, depth=0.01)
B.fbox(WEST, d41.u0 - 0.1, d41.u1 + 0.1, 3.0, 3.18, -0.02, 0.05, M['stone'], skip=('back',))
B.fbox(WEST, d41.u0 - 0.45, d41.u0 - 0.25, 3.30, 3.45, 0.0, 0.35, M['lamp'])
B.fbox(WEST, dsv.u0 + 0.02, dsv.u1 - 0.02, 0.05, 2.60, -0.35, -0.30, M['door'], skip=('back',))
B.arch_ring(WEST, dsv, M['brick'], ring=0.18)
# main entrance (bay 13): stone pilasters, blank frieze (text privacy-blurred), 4 steps with cheek blocks
B.reveal(WEST, dmain, M['stone'])
for (a, b) in ((um - 1.30, um - 0.80), (um + 0.80, um + 1.30)):
    B.fbox(WEST, a, b, 0.0, 3.90, 0.0, 0.12, M['stone'], skip=('back',))
B.fbox(WEST, um - 1.40, um + 1.40, 3.90, 4.65, 0.0, 0.16, M['stone'], skip=('back',))
B.fbox(WEST, um - 1.50, um + 1.50, 4.65, 4.80, 0.0, 0.24, M['stone'], skip=('back',))
B.fbox(WEST, um - 0.74, um + 0.74, 0.95, 3.10, -0.60, -0.55, M['door'], skip=('back',))
B.fbox(WEST, um - 0.03, um + 0.03, 0.95, 3.10, -0.55, -0.52, M['frame'])
B.fbox(WEST, um - 0.74, um + 0.74, 3.10, 3.55, -0.61, -0.60, M['glass'])
B.fbox(WEST, um - 0.74, um + 0.74, 3.08, 3.14, -0.60, -0.54, M['frame'])
# landing + 4 risers (0.95 -> sidewalk 0.15) and stone cheek blocks, matching the module's walkable and colliders
B.fbox(WEST, um - 0.83, um + 0.83, 0.0, 0.945, -0.60, 0.30, M['stone'], skip=('back',))
for k in range(3):
    B.fbox(WEST, um - 0.83, um + 0.83, 0.0, 0.75 - 0.2 * k, 0.30 + 0.3 * k, 0.60 + 0.3 * k, M['stone'], skip=('back',))
for s in (-1, 1):
    B.fbox(WEST, um + s * 1.05 - 0.22, um + s * 1.05 + 0.22, 0.0, 1.20, 0.0, 1.30, M['stone'], skip=('back',))
B.fbox(WEST, um - 0.3, um + 0.3, 3.50, 3.54, -0.58, -0.30, M['lamp'])

# =============== courtyard faces (no street photo; Esri oblique shows 5 rows of punched windows - see spec.md)
for F, n in ((COURT_E, 9), (COURT_S, 7)):
    w = F.L / n
    ops = []
    for k in range(n):
        ops += column(w * (k + 0.5), 1.60)
    B.wall(F, 0.0, PAR, ops, M['brick'])
    dress(F, ops, ac_rate=0.35)
    B.fbox(F, 0.0, F.L, SILLBAND[0], SILLBAND[1], 0.0, 0.06, M['stone'], skip=('back',))
ops = column(SOUTH_R.L / 2, 1.60)
B.wall(SOUTH_R, 0.0, PAR, ops, M['brick'])
dress(SOUTH_R, ops, ac_rate=0.3)

# =============== party walls (Nightingale east, Holmes south): plain brick
B.wall(PARTY_E, 0.0, PAR, [], M['brick'])
B.wall(SOUTH_P, 0.0, PAR, [], M['brick'])

# =============== roof (BPDA + ortho): deck 19.3, parapet 20.9, monitor, penthouses, skylight strip, units
B.roof(P, DECK, PAR, M['roof'], M['brick'], M['metal'], inset=0.40, cope_over=0.05, cope_h=0.10)
B.wbox(-130.4, -127.6, 177.0, 197.0, DECK, 21.5, M['brick'])                 # roof monitor
B.wbox(-130.6, -127.4, 176.8, 197.2, 21.5, 21.65, M['metal'])
for z in range(178, 197, 2):
    B.wbox(-130.45, -130.40, z + 0.2, z + 1.6, 20.0, 21.3, M['glass'])
    B.wbox(-127.60, -127.55, z + 0.2, z + 1.6, 20.0, 21.3, M['glass'])
B.wbox(-118.6, -115.4, 175.0, 179.0, DECK, 23.2, M['brick'])                 # stair / elevator penthouse
B.wbox(-118.7, -115.3, 174.9, 179.1, 23.2, 23.32, M['metal'])
B.wbox(-137.4, -134.8, 178.5, 181.4, DECK, 23.5, M['brick'])                 # stair head
B.wbox(-137.5, -134.7, 178.4, 181.5, 23.5, 23.62, M['metal'])
B.wbox(-132.4, -128.8, 161.8, 165.4, DECK, 21.7, M['metal'])                 # NW roof structure
B.wbox(-138.8, -135.2, 187.2, 196.7, DECK, DECK + 0.7, M['stone'])           # pale skylight / hatch strip
for (x, z, w, d, h) in ((-124.0, 170.5, 1.6, 1.2, 1.0), (-110.0, 172.0, 1.2, 1.2, 0.8), (-133.0, 198.0, 1.4, 1.0, 0.9),
                        (-123.0, 188.0, 1.0, 1.0, 0.7)):
    B.wbox(x - w / 2, x + w / 2, z - d / 2, z + d / 2, DECK, DECK + h, M['metal'])

ob = B.finish('lake_hall')
blend = os.path.join(REPO, 'assets', 'blender', 'westvillage', 'lake-hall.blend')
bpy.ops.wm.save_as_mainfile(filepath=blend, compress=True)
print('SAVED', blend)
