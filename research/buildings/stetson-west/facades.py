# Stetson West: headless Blender facade build (re-runnable).
#   blender -b assets/blender/north/stetson-west.blend --python research/buildings/stetson-west/facades.py [-- <js-export.glb>]
#   blender -b assets/blender/north/stetson-west.blend --python tools/blender/blend2glb.py -- assets/glb/north/stetson-west.glb
# Kept from the JS module (collection stetson-west_site_js, objects "stetson-west-site:*"): W entry terrace + steps,
# grey timber pergolas, wall lamps, the "Northeastern | Stetson West" plate, "STETSON / HALL / WEST" letters, the
# Social House / outtakes signs and the "DREAM BIG" mural panel. Everything else (slab, entrance portal + lobby,
# dining pavilion with curtain wall, copper fascia and roof monitors, roofs, penthouses) is modelled here.
# Measurements: research/buildings/stetson-west/spec.md (+ facade-*.json). Shared kit: research/buildings/speare-hall/fkit.py.
import bpy, sys, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'speare-hall'))
import importlib, fkit; importlib.reload(fkit)
from fkit import Kit, Frame, edges_of

SLUG = 'stetson-west'
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(REPO, 'assets/blender/north/stetson-west.blend')
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
fkit.setup(SLUG, argv[0] if argv else None)
rnd = random.Random(5)

K = Kit(SLUG)
K.mat('brick_white_painted', '#d8d3ca', 0.9)          # painted brick (sunlit #ece4d6, shade #c0b7b0)
K.mat('spandrel_charcoal', '#2b2d2f', 0.6, 0.2)
K.mat('frame_dark_bronze', '#1f2122', 0.45, 0.5)
K.mat('glassLit', '#1c2126', 0.12, 0.3, name='glassLit_stetsonWest')
K.mat('glass', '#171b1f', 0.12, 0.3, name='glass_stetsonWest')
K.mat('metal_coping_dark', '#3a3b3c', 0.5, 0.6)
K.mat('copper_fascia', '#8a4f2e', 0.45, 0.8)          # pavilion fascia
K.mat('bronze_mullion', '#7a4a2c', 0.45, 0.6)         # pavilion curtain-wall mullions
K.mat('granite_light', '#cfcac4', 0.6)                # pavilion piers
K.mat('concrete_light', '#bdbab3', 0.85)              # entrance portal frame
K.mat('precast_white', '#e4e0d8', 0.85)               # roof-monitor slabs
K.mat('metal_orange_frame', '#c8642a', 0.45, 0.4)     # Social House / Outtakes storefront frames
K.mat('metal_door_grey', '#5a5e5b', 0.6, 0.4)         # service doors, roll-up door
K.mat('roof_membrane_grey', '#9d9b95', 0.95)
K.mat('roof_membrane_light', '#d2d0ca', 0.95)
K.mat('panel_lightgrey', '#bdb9b1', 0.7, 0.2)         # penthouses, AC units
lf = K.mat('lamp_yellow_fins', '#f2c230', 0.5)         # lit yellow fins in the Social House corner (on at night)
bsdf = next(n for n in lf.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
bsdf.inputs['Emission Color'].default_value = (1.0, 0.62, 0.05, 1); bsdf.inputs['Emission Strength'].default_value = 1.0

# ------------------------------------------------------------------ measurements (spec.md)
H, ROOF, LOW, MON = 15.5, 15.2, 7.5, 8.8
SY0, FH, NF, SPH = 0.3, 3.2, 4, 0.9
SW, NW, NE, SE = (-122.4, -96.8), (-143.6, -136.1), (-128.2, -144.3), (-107.4, -104.9)
SLAB = [SW, NW, NE, SE]
LOWP = [(-114.8, -118.4), (-113.5, -119.1), (-112.5, -119.7), (-111.2, -117.2), (-95.8, -125.5), (-94.4, -126.2),
        (-98.4, -133.5), (-96.0, -134.8), (-93.87, -137.17), (-103.77, -155.47), (-126.9, -141.8)]


def glass_key():
    return 'glassLit' if rnd.random() < 0.45 else 'glass'


def gpane(F, u0, u1, y0, y1, w, key=None):
    K.quad(key or glass_key(), F, [(u0, y0, w), (u1, y0, w), (u1, y1, w), (u0, y1, w)])


def strip(F, ops, u0, w, j0=0, ac=()):
    """continuous vertical strip: per floor a 0.9 m charcoal spandrel + 2-column window (fixed upper light over two hopper rows) (bronze/black frames,
    hopper sashes below the transom), recessed 0.15 m"""
    u1 = u0 + w; wb = -0.15; gw = wb + 0.03; fw = wb + 0.08
    y0, y1 = SY0 + j0 * FH, SY0 + NF * FH
    ops.append(dict(u0=u0, u1=u1, y0=y0, y1=y1, depth=0.15, back='spandrel_charcoal'))
    for j in range(j0, NF):
        yf = SY0 + j * FH; yg = yf + SPH; yt = yf + FH
        um = (u0 + u1) / 2; ym = yg + (yt - yg) * 0.62
        k = glass_key()
        z = 'A' if yg < 8.0 else 'B' if yg < 12.0 else 'C'      # FACADE_CLOUD_BRIEF detail zones by sill height
        gpane(F, u0 + 0.04, u1 - 0.04, yg, yt - 0.04, gw, k)
        if z != 'C':
            K.box('frame_dark_bronze', F, u0, u1, yt - 0.06, yt, wb, fw, 'fd')                         # head
            K.box('frame_dark_bronze', F, u0, u0 + 0.05, yg, yt, wb, fw, 'fr')
            K.box('frame_dark_bronze', F, u1 - 0.05, u1, yg, yt, wb, fw, 'fl')
            K.box('frame_dark_bronze', F, um - 0.03, um + 0.03, yg, yt, gw, fw, 'flr' if z == 'A' else 'f')
            K.box('frame_dark_bronze', F, u0, u1, ym - 0.025, ym + 0.025, gw, fw, 'ftd' if z == 'A' else 'f')
        if z == 'A':
            K.box('frame_dark_bronze', F, u0, u1, yg - 0.05, yg + 0.04, wb, fw + 0.02, 'ftd')         # sill rail
            yl = yg + (ym - yg) * 0.42                                                                  # hopper sash rail
            K.box('frame_dark_bronze', F, u0, u1, yl - 0.02, yl + 0.02, gw, fw - 0.01, 'ftd')
        if j in ac:
            K.box('panel_lightgrey', F, um - 0.75, um - 0.1, yg + 0.05, yg + 0.45, wb, 0.12, 'fltr')


def top(F):
    K.box('metal_coping_dark', F, -0.05, F.len + 0.05, H - 0.22, H + 0.02, -0.35, 0.06, 'fbtd')
    K.quad('brick_white_painted', F, [(F.len, ROOF, -0.3), (0, ROOF, -0.3), (0, H - 0.22, -0.3), (F.len, H - 0.22, -0.3)], (0, 0, -1))


# ================================================================== W facade (edge 7, main, 44.65 m)
FW = Frame(NW, SW)
ops = []
for k in range(12):
    strip(FW, ops, 1.225 + k * 3.66, 2.25, j0=1 if k in (2, 3) else 0, ac=(0,) if k in (0, 1, 7) else (1,) if k == 10 else ())
# entrance lobby (u 9.0..14.9): glazed front recessed 1.2 m behind a projecting light concrete portal frame
e0, e1, eT, ED, yb = 9.0, 14.9, 3.5, 1.2, 0.95
ops.append(dict(u0=e0, u1=e1, y0=0, y1=eT, depth=ED, back='spandrel_charcoal'))
q = (e1 - e0) / 4
for i in range(4):
    gpane(FW, e0 + i * q + 0.04, e0 + (i + 1) * q - 0.04, yb, eT - 0.1, -ED + 0.02, 'glassLit')
for i in range(5):
    u = e0 + i * q
    K.box('frame_dark_bronze', FW, u - 0.05, u + 0.05, yb, eT, -ED, -ED + 0.08, 'flr')
K.box('frame_dark_bronze', FW, e0, e1, yb + 2.35, yb + 2.45, -ED, -ED + 0.08, 'ftd')
K.box('metal_door_grey', FW, 11.0, 12.9, yb, yb + 2.35, -ED + 0.02, -ED + 0.07, 'f')
for a, b in ((11.08, 11.92), (11.98, 12.82)):
    gpane(FW, a, b, yb + 0.1, yb + 2.25, -ED + 0.08, 'glassLit')
    K.box('frame_dark_bronze', FW, b - 0.2, b - 0.17, yb + 0.8, yb + 1.5, -ED + 0.08, -ED + 0.14, 'flrt')   # pulls
K.quad_any('spandrel_charcoal', FW, [(e0, yb, -ED), (e1, yb, -ED), (e1, yb, 0), (e0, yb, 0)], (0, 1, 0))      # lobby floor
K.box('concrete_light', FW, e0 - 0.35, e0, 0, eT + 0.45, -0.05, 0.6, 'fblr')
K.box('concrete_light', FW, e1, e1 + 0.35, 0, eT + 0.45, -0.05, 0.6, 'fblr')
K.box('concrete_light', FW, e0 - 0.35, e1 + 0.35, eT, eT + 0.45, -0.05, 0.6, 'ftd')
K.wall('brick_white_painted', FW, 0, FW.len, 0, H - 0.22, ops)
top(FW)

# ================================================================== end facades S (edge 0) and N (edge 6)
for idx, F in enumerate((Frame(SW, SE), Frame(NE, NW))):
    ops = []
    cs = (4.2, 7.6, 11.0) if idx == 0 else (4.4, 7.8, 11.2)
    for k, u0 in enumerate(cs):
        strip(F, ops, u0, 2.5, j0=1 if k == 0 else 0, ac=(1,) if idx == 1 and k == 0 else ())
    u0 = cs[0]; u1 = u0 + 2.5
    ops.append(dict(u0=u0, u1=u1, y0=0, y1=SY0 + FH, depth=0.3))
    K.quad('spandrel_charcoal', F, [(u0, 2.45, -0.28), (u1, 2.45, -0.28), (u1, SY0 + FH, -0.28), (u0, SY0 + FH, -0.28)])
    K.quad('spandrel_charcoal', F, [(u0, 0, -0.3), (u1, 0, -0.3), (u1, 2.45, -0.3), (u0, 2.45, -0.3)])
    gpane(F, u0 + 0.05, u0 + 1.0, 0.15, 2.4, -0.27, 'glassLit')
    gpane(F, u0 + 1.05, u1 - 0.05, 0.15, 2.4, -0.27, 'glass')
    for s in (u0, u0 + 0.98, u1 - 0.06):
        K.box('frame_dark_bronze', F, s, s + 0.08, 0.1, 2.45, -0.3, -0.22, 'flr')
    K.box('frame_dark_bronze', F, u0, u1, 2.4, 2.48, -0.3, -0.22, 'ftd')
    K.wall('brick_white_painted', F, 0, F.len, 0, H - 0.22, ops)
    top(F)

# ================================================================== E facade of the slab (edge 1 + above the pavilion)
F = Frame(SE, NE)
ops = []; cut = 15.4
for k in range(12):
    u0 = 1.1 + k * 3.66
    strip(F, ops, u0 + 0.075, 2.25, j0=2 if u0 + 2.4 > cut else 0)
K.wall('brick_white_painted', F, 0, cut, 0, H - 0.22, ops)
K.wall('brick_white_painted', F, cut, F.len, LOW, H - 0.22, ops)
top(F)
K.hpoly('roof_membrane_grey', SLAB, ROOF)

# penthouses (BPDA): stair/mech bulkhead 12 x 4.7 m (top 17.3), elevator overrun (top 18.5), small vent box
al = ((SW[0] - NW[0]) / math.dist(SW, NW), (SW[1] - NW[1]) / math.dist(SW, NW))
c = ((-123 - 117.4 - 127.2 - 121.5) / 4, (-118.7 - 108.2 - 116.6 - 106.0) / 4)
for cx, cz, L, W, h in ((c[0], c[1], 12.0, 4.7, 17.3 - ROOF), (-126.6, -120.7, 3.0, 1.9, 18.5 - ROOF), (-131.5, -125.0, 1.6, 1.2, 0.9)):
    Fb = K.rot_box('panel_lightgrey', cx, cz, al, L, W, ROOF, ROOF + h - 0.12, 'fblr')
    K.box('metal_coping_dark', Fb, -0.04, L + 0.04, ROOF + h - 0.12, ROOF + h, -0.04, W + 0.04, 'fblrt')
    if L > 5:
        K.box('metal_door_grey', Fb, 1.0, 2.0, ROOF, ROOF + 2.1, W, W + 0.05, 'fblr')

# ================================================================== dining pavilion (Social House / Outtakes)
P = LOWP
# S courtyard face (edge 2, 19.06 m). Round-2 review: Mapillary 1696228172131316 (frontal) shows a near-black solid
# wall carrying the DREAM BIG mural (mural panel itself = site sign) between light grey piers, not a curtain wall;
# the only glazing is a pale glass door pair left of the mural (u ~6-8, estimated from the frontal photo).
F = Frame(P[3], P[5])
gw, gT = -0.12, 6.1
piers = [(0.3, 1.0), (3.9, 4.7), (14.8, 15.8), (18.1, F.len)]
cuts = [(6.2, 7.9, 0.15, 2.6)]
runs, prev = [], 0.0
for a0, b0 in piers:
    if a0 > prev: runs.append((prev, a0))
    prev = b0
for a0, b0 in runs:
    K.wall('spandrel_charcoal', F, a0, b0, 0, gT, [dict(u0=u0, u1=u1, y0=y0, y1=y1, depth=0.12) for u0, u1, y0, y1 in cuts], w=gw)
for u0, u1, y0, y1 in cuts:
    gpane(F, u0 + 0.05, (u0 + u1) / 2 - 0.02, y0, y1 - 0.05, gw - 0.1, 'glassLit')
    gpane(F, (u0 + u1) / 2 + 0.02, u1 - 0.05, y0, y1 - 0.05, gw - 0.1, 'glassLit')
    for m in (u0, (u0 + u1) / 2 - 0.03, u1 - 0.05):
        K.box('bronze_mullion', F, m, m + 0.05, y0, y1, gw - 0.12, gw - 0.04, 'flr')
    K.box('bronze_mullion', F, u0, u1, y1 - 0.05, y1, gw - 0.12, gw - 0.04, 'fd')
for a0, b0 in piers:
    K.box('granite_light', F, a0, b0, 0, LOW - 1.3, -0.2, 0.15, 'flr')
K.quad('brick_white_painted', F, [(0, gT, -0.15), (F.len, gT, -0.15), (F.len, LOW, -0.15), (0, LOW, -0.15)])
# copper fascia canopy, 1.4 m deep, running across the corner notch to the slab
K.box('copper_fascia', F, -2.75, F.len + 0.3, LOW - 1.3, LOW + 0.1, -3.0, 1.4, 'fdlr')
K.box('roof_membrane_light', F, -2.75, F.len + 0.3, LOW + 0.1, LOW + 0.1, -3.0, 1.4, 't')
# corner notch (Social House entrance): two short glazed faces with orange frames, yellow lit fins
for n, Fn in enumerate((Frame(P[0], P[2]), Frame(P[2], P[3]))):
    gpane(Fn, 0.05, Fn.len - 0.05, 0.15, LOW - 1.4, -0.05, 'glassLit')
    for u in (0.03, Fn.len / 2, Fn.len - 0.03):
        K.box('metal_orange_frame', Fn, u - 0.05, u + 0.05, 0.15, LOW - 1.3, -0.08, 0.02, 'flr')
    K.box('metal_orange_frame', Fn, 0, Fn.len, 2.45, 2.55, -0.08, 0.02, 'ftd')
    K.quad('brick_white_painted', Fn, [(0, LOW - 1.3, -0.1), (Fn.len, LOW - 1.3, -0.1), (Fn.len, LOW, -0.1), (0, LOW, -0.1)])
    if n == 0:
        gpane(Fn, 0.5, 2.1, 0.15, 2.4, -0.02, 'glass')
        K.box('metal_orange_frame', Fn, 0.45, 2.15, 2.38, 2.45, -0.05, 0.0, 'ftd')
    else:
        for i in range(3):
            K.box('lamp_yellow_fins', Fn, 0.5 + i * 0.8, 0.62 + i * 0.8, 0.6, 2.2, -0.12, -0.06, 'flr')
# E face (edge 3) with the Outtakes door + two short jogs
F = Frame(P[5], P[6])
ops = [dict(u0=0.45, u1=2.35, y0=0.15, y1=2.75, depth=0.25), dict(u0=2.6, u1=7.6, y0=0.6, y1=5.6, depth=0.15)]
gpane(F, 0.5, 1.4, 0.15, 2.65, -0.22, 'glassLit'); gpane(F, 1.4, 2.3, 0.15, 2.65, -0.22, 'glassLit')
for s in (0.45, 1.37, 2.29):
    K.box('metal_orange_frame', F, s, s + 0.06, 0.15, 2.75, -0.25, -0.17, 'flr')
K.box('metal_orange_frame', F, 0.45, 2.35, 2.65, 2.75, -0.25, -0.17, 'fd')
gpane(F, 2.65, 5.1, 0.65, 5.55, -0.12, 'glassLit'); gpane(F, 5.1, 7.55, 0.65, 5.55, -0.12, 'glassLit')
K.box('bronze_mullion', F, 5.05, 5.15, 0.6, 5.6, -0.13, -0.05, 'flr')
K.wall('brick_white_painted', F, 0, F.len, 0, LOW, ops)
K.box('copper_fascia', F, -0.3, F.len, LOW - 1.3, LOW + 0.1, -0.2, 0.35, 'fdlr')
K.box('roof_membrane_light', F, -0.3, F.len, LOW + 0.1, LOW + 0.1, -0.2, 0.35, 't')
for a, b in ((P[6], P[7]), (P[7], P[8])):
    Gf = Frame(a, b)
    K.wall('brick_white_painted', Gf, 0, Gf.len, 0, LOW)
    K.box('metal_coping_dark', Gf, -0.05, Gf.len + 0.05, LOW - 0.15, LOW + 0.1, -0.3, 0.05, 'ftd')
# N face (edge 5, service yard) with the five roof monitors
F = Frame(P[9], P[10])
ops = []
mons = [6.0 + k * 3.7 for k in range(5)]
for u0 in mons:   # tall dark glazed bays between white fins (reads as a colonnade from Hemenway St)
    ops.append(dict(u0=u0, u1=u0 + 3.0, y0=0.6, y1=LOW, depth=0.5))
    K.quad('spandrel_charcoal', F, [(u0, 0.15, -0.46), (u0 + 3.0, 0.15, -0.46), (u0 + 3.0, 0.6, -0.46), (u0, 0.6, -0.46)])
    for a, b in ((0.6, 4.4), (4.4, LOW)):
        gpane(F, u0, u0 + 1.5, a, b, -0.48); gpane(F, u0 + 1.5, u0 + 3.0, a, b, -0.48)
    K.box('frame_dark_bronze', F, u0, u0 + 3.0, 4.35, 4.45, -0.48, -0.42, 'ftd')
    K.box('frame_dark_bronze', F, u0 + 1.47, u0 + 1.53, 0.6, MON - 0.35, -0.48, -0.42, 'flr')
ops.append(dict(u0=1.2, u1=4.2, y0=0.15, y1=3.3, depth=0.2))
K.quad('metal_door_grey', F, [(1.2, 0.15, -0.18), (4.2, 0.15, -0.18), (4.2, 3.3, -0.18), (1.2, 3.3, -0.18)])
for j in range(1, 10):     # roll-up door slats
    K.box('metal_door_grey', F, 1.2, 4.2, 0.15 + j * 0.31, 0.15 + j * 0.31 + 0.03, -0.18, -0.16, 'ft')
for du, w in ((5.0, 0.9), (24.9, 1.0)):
    ops.append(dict(u0=du - w / 2, u1=du + w / 2, y0=0.15, y1=2.45, depth=0.12))
    K.quad('metal_door_grey', F, [(du - w / 2, 0.15, -0.12), (du + w / 2, 0.15, -0.12), (du + w / 2, 2.45, -0.12), (du - w / 2, 2.45, -0.12)])
K.wall('brick_white_painted', F, 0, F.len, 0, LOW, ops)
K.box('metal_coping_dark', F, -0.05, F.len + 0.05, LOW - 0.15, LOW + 0.1, -0.3, 0.05, 'ftd')
D = 13.0
for u0 in mons:   # monitors: glazed north end above the roof, white fins and slab, running 13 m back
    u1 = u0 + 3.0
    gpane(F, u0, u0 + 1.5, LOW, MON - 0.35, -0.48); gpane(F, u0 + 1.5, u1, LOW, MON - 0.35, -0.48)
    K.box('precast_white', F, u0 - 0.15, u1 + 0.15, MON - 0.35, MON, -D, 0.3, 'fdlrbt')
    K.box('brick_white_painted', F, u0 - 0.15, u0, 0.15, MON - 0.35, -D, 0.3, 'flr')
    K.box('brick_white_painted', F, u1, u1 + 0.15, 0.15, MON - 0.35, -D, 0.3, 'flr')
    K.quad('brick_white_painted', F, [(u1, LOW, -D), (u0, LOW, -D), (u0, MON - 0.35, -D), (u1, MON - 0.35, -D)], (0, 0, -1))
K.hpoly('roof_membrane_light', P, LOW)

K.flush()
fkit.save(OUT)
