"""Holmes Hall (39 Leon St, OSM w88149478): rebuild every exterior facade as modelled geometry.

Re-runnable, headless:
  blender -b --factory-startup --python research/buildings/holmes-hall/facades.py
  blender -b assets/blender/westvillage/holmes-hall.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/holmes-hall.glb
Measurements: research/buildings/holmes-hall/spec.md (+ facade-*.json). Kit: research/buildings/lake-hall/millkit.py.
"""
import bpy, math, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(REPO, 'research', 'buildings', 'lake-hall'))
import millkit as mk
from millkit import Facade, Opening, seg_arch, round_arch

mk.reset_scene()
rng = random.Random('holmes-hall')
B = mk.Builder('holmes')

brick_img = mk.brick_image('brick_running_bond', seed=5)
M = {}
M['brick'] = B.mat('brick', 'brick_red_holmes', '#986553', 0.9, image=brick_img, tile=2.0)
M['buff'] = B.mat('buff', 'brick_buff_holmes', '#eedab0', 0.9, image=brick_img, tile=2.0)
M['stone'] = B.mat('stone', 'stone_trim_holmes', '#bdb6a6', 0.8)
M['grille'] = M['stone']                                     # AC louvre panel (light grey)
M['frame'] = B.mat('frame', 'frame_bronze_holmes', '#3b3532', 0.5, 0.3)
M['glass'] = B.mat('glass', 'glass_window_holmes', '#4a5d6e', 0.08, 0.1, night='glass')
M['glassLit'] = B.mat('glassLit', 'glassLit_window_holmes', '#4a5d6e', 0.08, 0.1, night='glassLit')
M['blind'] = B.mat('blind', 'fabric_blind_holmes', '#a39b8a', 0.9)
M['ac'] = B.mat('ac', 'metal_ac_unit_white', '#d8dad7', 0.6, 0.1)
M['roof'] = B.mat('roof', 'roof_membrane_white_holmes', '#cfcfca', 0.9)
M['metal'] = B.mat('metal', 'metal_grey_holmes', '#8a8d90', 0.45, 0.6)
M['lamp'] = B.mat('lamp', 'lamp_fixture_holmes', '#f4ecd8', 0.4, emit=('#ffe2a8', 0.05), night='lamp')

# ---------------- plan
NE, NW, SW, SEp, SE = (-124.5, 203.7), (-142.4, 202.0), (-143.6, 221.4), (-128.1, 222.6), (-125.6, 222.7)
P = [NE, NW, SW, SEp, SE]
DECK, PAR = 20.0, 21.42
WEST = Facade(NW, SW, (-1, 0), 'west')
SOUTH = Facade(SW, SE, (0, 1), 'south')
EAST = Facade(SE, NE, (1, 0), 'east')
NORTH = Facade(NE, NW, (0, -1), 'north')

F1, ST = 1.40, 3.55
FLOORS = [F1 + ST * k for k in range(5)]          # 1.40 4.95 8.50 12.05 15.60
BELT = (15.85, 16.05)
CORN = [(19.15, 19.30, 0.10), (19.30, 19.50, 0.22), (19.50, 19.65, 0.32)]
REC = 0.20


def win_rows(centres, w, rise, crown_top=None, basement=None, rows=range(5)):
    ops = []
    for r in rows:
        ys = FLOORS[r] + 0.55
        yc = ys + (2.95 if r < 4 else 2.55)
        for c in centres:
            o = Opening(c - w / 2, c + w / 2, ys, seg_arch(c - w / 2, c + w / 2, yc - rise, rise, 4), REC)
            o.kw['row'] = r + 1
            ops.append(o)
    for c in (basement or []):
        o = Opening(c - w / 2, c + w / 2, 0.30, seg_arch(c - w / 2, c + w / 2, 1.10 - 0.08, 0.08, 4), REC)
        o.kw['row'] = 0
        ops.append(o)
    return ops


def dress(F, ops, keystones=True, ac_rate=0.33):
    for o in ops:
        r = o.kw['row']
        top = r == 5
        B.reveal(F, o, M['buff' if top else 'brick'])
        B.arch_ring(F, o, M['buff' if top else 'brick'], ring=0.22 if r else 0.18)
        B.sill(F, o, M['stone'], ext=0.06, h=0.10)
        if r == 1 and keystones:
            B.keystone(F, o, M['stone'], h=0.34, w0=0.16, w1=0.24)
        if r == 0:
            B.window(F, o, M, rail=0.5, lit=rng.random() < 0.15)
        else:
            B.window(F, o, M, rail=0.44, blind=(rng.uniform(0.25, 0.6) if rng.random() < 0.25 else 0),
                     lit=rng.random() < 0.35, ac=(r <= 4 and rng.random() < ac_rate))


def layered_wall(F, ops, u0=0.0, u1=None, parapet_bands=True, red_to=BELT[0]):
    """red brick up to the belt, buff brick storey 5 and parapet (with two red bands)."""
    B.wall(F, 0.0, red_to, ops, M['brick'], u0, u1, reveals=False)
    if not parapet_bands:
        B.wall(F, red_to, PAR, ops, M['buff'], u0, u1, reveals=False); return
    B.wall(F, red_to, 20.55, ops, M['buff'], u0, u1, reveals=False)
    B.wall(F, 20.55, 20.75, [], M['brick'], u0, u1)
    B.wall(F, 20.75, 20.95, [], M['buff'], u0, u1)
    B.wall(F, 20.95, 21.05, [], M['brick'], u0, u1)
    B.wall(F, 21.05, PAR, [], M['buff'], u0, u1)


def bands(F, u0, u1, gaps=()):
    """stone water table, belt under storey 5 and the 3-tier stone cornice."""
    segs = [(u0, u1)]
    for g0, g1 in gaps:
        segs = [s for a, b in segs for s in ((a, min(b, g0)), (max(a, g1), b)) if s[1] - s[0] > 0.01]
    for a, b in segs:
        B.fbox(F, a, b, 1.25, 1.50, 0.0, 0.08, M['stone'], skip=('back',))
    B.fbox(F, u0, u1, BELT[0], BELT[1], 0.0, 0.06, M['stone'], skip=('back',))
    for (y0, y1, dd) in CORN:
        B.fbox(F, u0 - dd, u1 + dd, y0, y1, 0.0, dd, M['stone'], skip=('back',))


# ---------------- WEST / Leon St (u from the Lake Hall end)
PANELS = [(0.45, 5.0, [0, 2]), (5.55, 10.1, [1, 3]), (10.65, 15.2, [0, 2])]
w_ops = []
for (a, b, bsm) in PANELS:
    c = (a + b) / 2
    cs = [c - 1.68, c - 0.56, c + 0.56, c + 1.68]
    w_ops += win_rows(cs, 0.78, 0.06, basement=[cs[i] for i in bsm])
EU = 17.32                                     # entrance centre
w_ops += win_rows([EU - 0.56, EU + 0.56], 0.78, 0.06, rows=range(1, 5))
door = Opening(EU - 0.70, EU + 0.70, 0.60, [(EU - 0.70, 3.60), (EU + 0.70, 3.60)], 0.60, 'door')
# segmental relieving arch over the entablature (tympanum recessed 4 cm), Mapillary 320000429522241
tymp = Opening(EU - 1.05, EU + 1.05, 4.35, seg_arch(EU - 1.05, EU + 1.05, 4.35, 0.45, 8), 0.04, 'tympanum')
layered_wall(WEST, w_ops + [door, tymp])
B.reveal(WEST, door, M['stone'])
B.reveal(WEST, tymp, M['buff'])
B.fpoly(WEST, [(EU + 1.05, 4.35, -0.04)] + [(u, y, -0.04) for (u, y) in reversed(tymp.top)] + [(EU - 1.05, 4.35, -0.04)],
        M['buff'], (0, 0, 1))
dress(WEST, w_ops)
# pilasters (buff, plain) and toothed buff quoins, water table to belt
for (a, b) in ((0.0, 0.45), (5.0, 5.55), (10.1, 10.65)):
    B.fbox(WEST, a, b, 1.50, BELT[0], 0.0, 0.06, M['buff'], skip=('back',))
for (a, b) in ((15.2, 15.95), (18.69, 19.44)):
    B.fbox(WEST, a + 0.06, b - 0.06, 1.50, BELT[0], 0.0, 0.03, M['buff'], skip=('back',))
    B.quoins(WEST, (a + b) / 2, 1.50, BELT[0], M['buff'], long=b - a + 0.16, short=b - a - 0.12, course=0.34, proj=0.05)
bands(WEST, 0.0, WEST.L, gaps=[(EU - 1.1, EU + 1.1)])
# entrance: stone surround (pilasters, capitals, entablature with the name, pediment, arch ring + keystone)
for (a, b) in ((EU - 1.05, EU - 0.70), (EU + 0.70, EU + 1.05)):
    B.fbox(WEST, a, b, 0.60, 3.60, 0.0, 0.10, M['buff'], skip=('back',))
    B.fbox(WEST, a - 0.03, b + 0.03, 0.60, 0.90, 0.0, 0.13, M['stone'], skip=('back',))
B.arch_ring(WEST, tymp, M['buff'], ring=0.30, proj=0.06, ext=0.0)
B.keystone(WEST, tymp, M['stone'], h=0.42, w0=0.24, w1=0.34, proj=0.10)
B.fbox(WEST, EU - 1.10, EU + 1.10, 3.75, 4.25, 0.0, 0.12, M['stone'], skip=('back',))
B.fbox(WEST, EU - 1.18, EU + 1.18, 4.25, 4.35, 0.0, 0.20, M['stone'], skip=('back',))
B.fbox(WEST, EU - 1.10, EU + 1.10, 3.60, 3.75, 0.0, 0.06, M['stone'], skip=('back',))
# "MESERVE HALL" letters on the frieze and "39" on the transom (Mapillary 320000429522241, 2017)
B.text(WEST, 'MESERVE HALL', EU, 3.88, 0.24, M['metal'], d=0.12, depth=0.02)
# door: glazed aluminium pair + transom (lit soffit), landing at 0.60, 3 steps, pipe railings, wall lantern
B.window(WEST, door, M, glazed_door=True)
B.fbox(WEST, EU - 0.64, EU + 0.64, 2.70, 2.78, -0.60, -0.52, M['frame'])
B.fbox(WEST, EU - 0.035, EU + 0.035, 0.60, 2.70, -0.60, -0.52, M['frame'])
B.fbox(WEST, EU - 0.64, EU + 0.64, 0.60, 0.85, -0.60, -0.53, M['frame'])
B.text(WEST, '39', EU, 3.05, 0.22, M['ac'], d=-0.60, depth=0.01)
B.fbox(WEST, EU - 0.25, EU + 0.25, 3.56, 3.60, -0.58, -0.30, M['lamp'])
# landing + 2 steps, matching the module's walkable (sill 0.6, treads 0.3, 1.6 m wide) and railing colliders (+-0.75)
B.fbox(WEST, EU - 0.80, EU + 0.80, 0.0, 0.595, -0.60, 0.30, M['stone'], skip=('back',))
for k in range(2):
    B.fbox(WEST, EU - 0.80, EU + 0.80, 0.0, 0.40 - 0.2 * k, 0.30 + 0.3 * k, 0.60 + 0.3 * k, M['stone'], skip=('back',))
for s_ in (-1, 1):
    u = EU + s_ * 0.75
    B.fbox(WEST, u - 0.02, u + 0.02, 0.60, 1.55, 0.03, 0.07, M['frame'])
    B.fbox(WEST, u - 0.02, u + 0.02, 0.20, 1.15, 0.83, 0.87, M['frame'])
    B.fpoly(WEST, [(u, 1.57, 0.05), (u, 1.53, 0.05), (u, 1.13, 0.85), (u, 1.17, 0.85)], M['frame'], (1, 0, 0))
    B.fpoly(WEST, [(u, 1.57, 0.05), (u, 1.53, 0.05), (u, 1.13, 0.85), (u, 1.17, 0.85)], M['frame'], (-1, 0, 0))
B.fbox(WEST, EU + 1.10, EU + 1.30, 2.70, 3.05, 0.0, 0.20, M['lamp'])
B.fbox(WEST, EU - 1.55, EU - 1.25, 1.55, 1.85, 0.0, 0.02, M['metal'])            # small plaque left of the door

# ---------------- SOUTH: party wall with Meserve to u 15.55 (only the part above Meserve's 16.5 m shows),
# then the 2.5 m return to the alley (no reference: plain brick)
layered_wall(SOUTH, [])
B.fbox(SOUTH, 0.0, SOUTH.L, BELT[0], BELT[1], 0.0, 0.06, M['stone'], skip=('back',))
for (y0, y1, dd) in CORN:
    B.fbox(SOUTH, -dd, SOUTH.L + dd, y0, y1, 0.0, dd, M['stone'], skip=('back',))

# ---------------- EAST / alley: 7 plain bays at 2.72 m, segmental sash windows w 1.5, basement windows
# (only seen end-on from Forsyth St: window type and parapet confirmed, count inferred - see spec.md)
ec = [1.36 + 2.72 * k for k in range(7)]
e_ops = win_rows(ec, 1.50, 0.12, basement=ec)
B.wall(EAST, 0.0, PAR, e_ops, M['brick'], reveals=False)
dress(EAST, e_ops, keystones=False, ac_rate=0.3)
B.fbox(EAST, -0.1, EAST.L + 0.1, 19.15, 19.35, 0.0, 0.08, M['stone'], skip=('back',))

# ---------------- NORTH: party wall with Lake Hall (Lake coping 20.9; the top 0.5 m of Holmes shows)
B.wall(NORTH, 0.0, PAR, [], M['brick'])

# ---------------- roof: deck 20.0, parapet + coping 21.4-21.5, SW penthouse 22.5, NE stair head 24.1,
# N fan curb with 2 x 3 fans (22.0), duct, hatch
B.roof(P, DECK, PAR, M['roof'], M['buff'], M['metal'], inset=0.40, cope_over=0.05, cope_h=0.10)
B.wbox(-140.3, -134.6, 217.4, 221.0, DECK, 22.5, M['brick'])
B.wbox(-140.4, -134.5, 217.3, 221.1, 22.5, 22.6, M['metal'])
B.wbox(-128.6, -125.4, 204.0, 206.8, DECK, 24.1, M['brick'])
B.wbox(-128.7, -125.3, 203.9, 206.9, 24.1, 24.22, M['metal'])
B.wbox(-136.3, -133.1, 204.2, 206.4, DECK, 21.3, M['metal'])
for i in range(3):
    for j in range(2):
        B.cyl(-135.8 + i * 1.05, 204.75 + j * 1.1, 21.3, 22.0, 0.38, M['metal'], n=10)
B.wbox(-134.6, -131.0, 218.6, 219.4, DECK, DECK + 0.8, M['metal'])
B.wbox(-131.0, -130.2, 215.0, 219.4, DECK, DECK + 0.8, M['metal'])
B.wbox(-131.5, -130.5, 210.5, 211.5, DECK, DECK + 0.6, M['metal'])
B.wbox(-138.0, -136.4, 208.5, 209.7, DECK, DECK + 1.1, M['metal'])

ob = B.finish('holmes_hall')
blend = os.path.join(REPO, 'assets', 'blender', 'westvillage', 'holmes-hall.blend')
bpy.ops.wm.save_as_mainfile(filepath=blend, compress=True)
print('SAVED', blend)
