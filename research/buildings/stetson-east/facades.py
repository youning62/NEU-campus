# Stetson East: headless Blender facade build (re-runnable).
#   blender -b assets/blender/north/stetson-east.blend --python research/buildings/stetson-east/facades.py [-- <js-export.glb>]
#   blender -b assets/blender/north/stetson-east.blend --python tools/blender/blend2glb.py -- assets/glb/north/stetson-east.glb
# Kept from the JS module (collection stetson-east_site_js, objects "stetson-east-site:*"): Hemenway fence, north and
# south (Eatery) court landscapes, connector entrance stair, "STETSON / HALL / EAST" letters, red N banner + bracket,
# Eatery sign, wall lamps. Everything else (two 5-storey wings, dining connector with its five roof monitors, roofs,
# bulkheads) is modelled here. Measurements: research/buildings/stetson-east/spec.md (+ facade-*.json).
# Shared kit: research/buildings/speare-hall/fkit.py.
import bpy, sys, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'speare-hall'))
import importlib, fkit; importlib.reload(fkit)
from fkit import Kit, Frame, edges_of

SLUG = 'stetson-east'
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(REPO, 'assets/blender/north/stetson-east.blend')
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
fkit.setup(SLUG, argv[0] if argv else None)
rnd = random.Random(10)

K = Kit(SLUG)
K.mat('brick_white_painted', '#d3d0c8', 0.9)          # painted white brick (shade-corrected)
K.mat('spandrel_charcoal', '#2b2d2f', 0.6, 0.2)
K.mat('frame_dark_bronze', '#1f1e1d', 0.45, 0.5)      # window frames, Eatery curtain-wall frame
K.mat('glassLit', '#1c2126', 0.12, 0.3, name='glassLit_stetsonEast')
K.mat('glass', '#171b1f', 0.12, 0.3, name='glass_stetsonEast')
K.mat('metal_coping_dark', '#2a2826', 0.5, 0.6)       # coping, skylight curbs, glazing bars
K.mat('concrete_light', '#bdb9b0', 0.85)              # connector north beam + fascia, monitor edges
K.mat('bronze_frame', '#3a2f28', 0.5, 0.4)            # connector south frame (posts, beam, fascia)
K.mat('roof_membrane_grey', '#a9a6a0', 0.95)
K.mat('roof_membrane_dark', '#6e6c67', 0.95)
K.mat('panel_lightgrey', '#c9c6bd', 0.7, 0.2)         # through-wall AC units

# ------------------------------------------------------------------ measurements (spec.md)
COP_H = 0.22; PITCH = 3.5; STRIP_W = 2.1; RECESS = 0.35
CONN_H = 6.4; MON_TOP = 8.5
W_NW, W_SW, W_SE, W_NE = (-120.7, -186.6), (-86.9, -123.9), (-70.9, -132.5), (-105.0, -195.1)
E_SW, E_SE, E_NE, E_NW = (-58.6, -156.6), (-41.8, -165.6), (-71.3, -220.3), (-88.2, -211.2)
C_SW, C_SE, C_NE, C_NW = (-86.6, -161.4), (-66.9, -172.1), (-80.5, -196.9), (-100.3, -186.2)
G = {}   # current wing levels


def glass_key():
    return 'glassLit' if rnd.random() < 0.45 else 'glass'


def zone(y):
    """detail zone by sill height (FACADE_CLOUD_BRIEF: A grade-8 m full, B 8-12 m frame + main mullion, C above 12 m
    one inset dark panel)"""
    return 'A' if y < 8.0 else 'B' if y < 12.0 else 'C'


def strip_window(F, a, b, y, h, wb, ac=False):
    """dark window (1-2 lights) in a strip: glass + frame standing on the back panel"""
    t, gw, fw = 0.045, wb + 0.03, wb + 0.075
    y1 = y + h; z = zone(y)
    K.quad(glass_key(), F, [(a, y, gw), (b, y, gw), (b, y1, gw), (a, y1, gw)])
    if ac:
        c = (a + b) / 2 + (-0.45 if rnd.random() < 0.5 else 0.45)
        K.box('panel_lightgrey', F, c - 0.33, c + 0.33, y + 0.05, y + 0.45, wb, wb + 0.22, 'fltr')
    if z == 'C':
        return
    K.box('frame_dark_bronze', F, a, b, y1 - t, y1, wb, fw, 'fd')
    K.box('frame_dark_bronze', F, a, b, y, y + t, wb, fw, 'ft')
    K.box('frame_dark_bronze', F, a, a + t, y + t, y1 - t, wb, fw, 'fr')
    K.box('frame_dark_bronze', F, b - t, b, y + t, y1 - t, wb, fw, 'fl')
    if b - a > 1.6:
        m = (a + b) / 2
        K.box('frame_dark_bronze', F, m - 0.03, m + 0.03, y + t, y1 - t, gw, fw, 'flr' if z == 'A' else 'f')
    if z == 'A':
        K.box('frame_dark_bronze', F, a + t, b - t, y + 0.5, y + 0.54, gw, fw - 0.01, 'ftd')     # hopper sash rail
        K.box('frame_dark_bronze', F, a - 0.02, b + 0.02, y - 0.05, y, wb, fw + 0.03, 'ftd')     # sill flashing


def fill_strip(F, u0, u1, yMin, yTop, depth, acRate=0.08):
    wb = -depth
    for f in G['floors']:
        sill = f + (0.9 if f == 0 else 0.75); h = 1.6
        if sill < yMin + 0.1 or sill + h > yTop: continue
        strip_window(F, u0 + 0.1, u1 - 0.1, sill, h, wb, f > 0 and rnd.random() < acRate)
    for f in G['floors'][1:]:   # spandrel panel joints at the floor lines
        if yMin < f < 8.0:
            K.box('frame_dark_bronze', F, u0, u1, f - 0.015, f + 0.015, wb, wb + 0.02, 'ftd')


def top_of(F, u0=0.0, u1=None):
    u1 = F.len if u1 is None else u1
    K.box('metal_coping_dark', F, u0, u1, G['top'] - COP_H, G['top'], -0.34, 0.05, 'fbtd')
    K.quad('brick_white_painted', F, [(u1, G['roof'], -0.3), (u0, G['roof'], -0.3), (u0, G['top'] - COP_H, -0.3), (u1, G['top'] - COP_H, -0.3)], (0, 0, -1))


def long_face(F, n, hide=None, party=None):
    """blank end zones, then n strips (2.1 m) between full-height white piers (1.4 m), pitch 3.5 m"""
    L = F.len; E = (L - (n * PITCH - (PITCH - STRIP_W))) / 2
    ops = []
    for k in range(n):
        s0 = E + k * PITCH; s1 = s0 + STRIP_W
        if party and s1 > party[0] and s0 < party[1]: continue
        y0 = hide[2] if hide and s1 > hide[0] and s0 < hide[1] else 0.0
        ops.append(dict(u0=s0, u1=s1, y0=y0, y1=G['strip_top'], depth=RECESS, back='spandrel_charcoal'))
        fill_strip(F, s0, s1, y0, G['strip_top'], RECESS)
    runs = [(0, party[0]), (party[1], L)] if party else [(0, L)]
    for a, b in runs:
        K.wall('brick_white_painted', F, a, b, 0, G['top'] - COP_H, ops)
    if party:   # party wall with Stetson West: plain, set 0.1 m behind its face
        K.quad('brick_white_painted', F, [(party[0], 0, -0.1), (party[1], 0, -0.1), (party[1], G['top'] - COP_H, -0.1), (party[0], G['top'] - COP_H, -0.1)])
        for u in party:
            K.quad_any('brick_white_painted', F, [(u, 0, 0), (u, 0, -0.1), (u, G['top'] - COP_H, -0.1), (u, G['top'] - COP_H, 0)], (1 if u == party[0] else -1, 0, 0))
    top_of(F)


def end_face(F, strips, door=None):
    ops = []
    for i, (u0, w) in enumerate(strips):
        yTop = G['strip_top'] - 0.1
        ops.append(dict(u0=u0, u1=u0 + w, y0=0, y1=yTop, depth=0.15, back='spandrel_charcoal'))
        fill_strip(F, u0, u0 + w, 2.4 if door == i else 0, yTop, 0.15, acRate=0)
        if door == i:   # dark glass exit door at the foot of the strip
            a, b = u0 + 0.25, u0 + w - 0.25
            K.quad('glass', F, [(a, 0.15, -0.12), (b, 0.15, -0.12), (b, 2.35, -0.12), (a, 2.35, -0.12)])
            for s in (a - 0.06, (a + b) / 2 - 0.03, b):
                K.box('frame_dark_bronze', F, s, s + 0.06, 0.15, 2.35, -0.15, -0.08, 'flr')
            K.box('frame_dark_bronze', F, a - 0.06, b + 0.06, 2.35, 2.43, -0.15, -0.08, 'fd')
    K.wall('brick_white_painted', F, 0, F.len, 0, G['top'] - COP_H, ops)
    top_of(F)


def conn_face(F, us, frame, beamY, fascia0, door=None, doorW=2.4, plinthTop=0.0, pw=0.35, post=None):
    """connector curtain face: posts, beam, fascia, two-light glass bays (door bay with glazed double door)"""
    post = post or frame
    gw = -0.08
    for i in range(len(us) - 1):
        a, b = us[i] + pw / 2, us[i + 1] - pw / 2
        if door is not None and a < door < b:
            d0, d1 = door - doorW / 2, door + doorW / 2
            if d0 > a: K.quad('glassLit', F, [(a, plinthTop, gw), (d0, plinthTop, gw), (d0, beamY, gw), (a, beamY, gw)])
            if b > d1: K.quad('glassLit', F, [(d1, plinthTop, gw), (b, plinthTop, gw), (b, beamY, gw), (d1, beamY, gw)])
            K.quad('glassLit', F, [(d0, plinthTop, -0.25), (d1, plinthTop, -0.25), (d1, plinthTop + 2.5, -0.25), (d0, plinthTop + 2.5, -0.25)])
            K.quad('glass', F, [(d0, plinthTop + 2.6, gw), (d1, plinthTop + 2.6, gw), (d1, beamY, gw), (d0, beamY, gw)])
            K.box(frame, F, d0 - 0.06, d1 + 0.06, plinthTop + 2.5, plinthTop + 2.6, -0.25, 0.0, 'fdt')
            for s in (d0, door, d1):
                K.box(frame, F, s - 0.06, s + 0.06, plinthTop, plinthTop + 2.6, -0.25, 0.0 if s != door else -0.2, 'flr')
            # door recess side returns
            for s, nrm in ((d0, 1), (d1, -1)):
                K.quad_any(frame, F, [(s, plinthTop, 0), (s, plinthTop, -0.25), (s, plinthTop + 2.5, -0.25), (s, plinthTop + 2.5, 0)], (nrm, 0, 0))
        else:
            K.quad('glassLit' if rnd.random() < 0.6 else 'glass', F, [(a, plinthTop, gw), (b, plinthTop, gw), (b, beamY, gw), (a, beamY, gw)])
        K.quad('glass', F, [(a, beamY + 0.4, gw), (b, beamY + 0.4, gw), (b, fascia0, gw), (a, fascia0, gw)])
        m = (a + b) / 2
        K.box(frame, F, m - 0.05, m + 0.05, plinthTop, fascia0, gw, 0.02, 'flr')
        K.box(frame, F, a, b, plinthTop, plinthTop + 0.08, gw, 0.0, 'ft')               # bottom rail
    if plinthTop > 0:
        K.box(frame, F, us[0], us[-1], 0, plinthTop, -0.08, 0.05, 'ft')
    for u in us:
        K.box(post, F, max(0, u - pw / 2), min(F.len, u + pw / 2), 0, fascia0, -0.08, 0.3, 'flr')
        K.quad(post, F, [(max(0, u - pw / 2), 0, 0.3), (min(F.len, u + pw / 2), 0, 0.3), (min(F.len, u + pw / 2), fascia0, 0.3), (max(0, u - pw / 2), fascia0, 0.3)])
    K.box(frame, F, 0, F.len, beamY, beamY + 0.4, -0.08, 0.25, 'ftd')
    K.box(frame, F, 0, F.len, fascia0, CONN_H, -0.08, 0.32, 'ftdb')


# ================================================================== west wing (roof 15.2, parapet 16.0)
G.update(floors=[0, 3.3, 6.2, 9.1, 12.0], roof=15.2, top=16.0, strip_top=14.5)
w0, w1, w2, w3 = Frame(W_NE, W_NW), Frame(W_NW, W_SW), Frame(W_SW, W_SE), Frame(W_SE, W_NE)
end_face(w0, [(4.2, 2.1), (8.2, 1.5), (11.0, 2.1)], door=2)          # Hemenway end (f0 rect)
long_face(w1, 19, party=(35.4, 56.2))                                  # Stetson West party wall
end_face(w2, [(4.96, 2.1), (8.4, 1.5), (11.9, 2.1)])                   # Speare Pl end
cw0, cw1 = math.dist(C_SW, W_SE), math.dist(C_NW, W_SE)
long_face(w3, 19, hide=(cw0, cw1, CONN_H))
K.hpoly('roof_membrane_grey', [W_NE, W_NW, W_SW, W_SE], 15.2)

# ================================================================== east wing (0.6 m lower)
G.update(floors=[0, 3.2, 6.0, 8.8, 11.6], roof=14.6, top=15.4, strip_top=14.1)
e6, e7, e8, e9 = Frame(E_SW, E_SE), Frame(E_SE, E_NE), Frame(E_NE, E_NW), Frame(E_NW, E_SW)
end_face(e6, [(4.9, 2.3), (8.6, 2.3)])                                 # Speare Pl end (f6 frontal)
long_face(e7, 16)                                                      # parking-lot face (no reference: copied rhythm)
end_face(e8, [(8.3, 2.3), (12.0, 2.3)])                                # Hemenway-side end
ce0, ce1 = math.dist(C_NE, E_NW), math.dist(C_SE, E_NW)
long_face(e9, 16, hide=(ce0, ce1, CONN_H))
K.hpoly('roof_membrane_grey', [E_SW, E_SE, E_NE, E_NW], 14.6)

# rooftop bulkheads (BPDA 17.2-17.9 m), painted brick with dark coping, long axis along the wings
al = (w3.tx, w3.tz)
for cx, cz, base, L, W, h in ((-107.9, -179.1, 15.2, 11.7, 4.7, 2.7), (-85.9, -137.7, 15.2, 12.1, 4.7, 2.6), (-72.8, -201.6, 14.6, 15.7, 5.0, 2.6)):
    Fb = K.rot_box('brick_white_painted', cx, cz, al, L, W, base, base + h - 0.15, 'fblr')
    K.box('metal_coping_dark', Fb, -0.04, L + 0.04, base + h - 0.15, base + h, -0.04, W + 0.04, 'fblrt')

# ================================================================== connector (The Eatery)
cs, cn = Frame(C_SW, C_SE), Frame(C_NE, C_NW)
nUs = [cn.len * i / 5 for i in range(6)]
stairU = (nUs[2] + nUs[3]) / 2
conn_face(cn, nUs, 'concrete_light', 3.9, 5.7, door=stairU, doorW=1.9, plinthTop=1.2, pw=0.26, post='frame_dark_bronze')   # dark posts (f10 crop)
sUs = [cs.len * i / 4 for i in range(5)]
conn_face(cs, sUs, 'bronze_frame', 4.0, 5.7, door=15.5, doorW=2.4)
K.hpoly('roof_membrane_dark', [C_SW, C_SE, C_NE, C_NW], CONN_H)
# five clerestory roof monitors over the northern 17 m (BPDA 8.5 m tops / 7.5 m between; Mapillary 1130083589873861
# shows them from Hemenway St as flat-topped boxes with dark glazed north ends and light concrete edges, one per bay)
RL, MW = 17.0, 3.4
for k in range(5):
    uc = (nUs[k] + nUs[k + 1]) / 2; a, b = uc - MW / 2, uc + MW / 2
    wf = -0.6                                                              # set back behind the fascia
    K.box('metal_coping_dark', cn, a, b, CONN_H, MON_TOP - 0.3, wf - RL, wf, 'lr')      # dark metal side walls
    K.box('concrete_light', cn, a - 0.08, b + 0.08, MON_TOP - 0.3, MON_TOP, wf - RL, wf + 0.08, 'fblrt')   # light top band
    K.box('concrete_light', cn, a, a + 0.15, CONN_H, MON_TOP - 0.3, wf - 0.1, wf + 0.05, 'flr')           # corner posts
    K.box('concrete_light', cn, b - 0.15, b, CONN_H, MON_TOP - 0.3, wf - 0.1, wf + 0.05, 'flr')
    K.quad('glass', cn, [(a + 0.15, CONN_H, wf - 0.05), (b - 0.15, CONN_H, wf - 0.05), (b - 0.15, MON_TOP - 0.3, wf - 0.05), (a + 0.15, MON_TOP - 0.3, wf - 0.05)])
    for m in (uc - 0.03,):
        K.box('metal_coping_dark', cn, m, m + 0.06, CONN_H, MON_TOP - 0.3, wf - 0.05, wf, 'flr')
    K.quad('metal_coping_dark', cn, [(b, CONN_H, wf - RL), (a, CONN_H, wf - RL), (a, MON_TOP - 0.3, wf - RL), (b, MON_TOP - 0.3, wf - RL)], (0, 0, -1))
    # clerestory glazing strip along both long sides
    for u, nrm in ((a - 0.005, -1), (b + 0.005, 1)):
        K.quad_any('glass', cn, [(u, CONN_H + 0.5, wf - 0.4), (u, CONN_H + 0.5, wf - RL + 0.4), (u, MON_TOP - 0.45, wf - RL + 0.4), (u, MON_TOP - 0.45, wf - 0.4)], (nrm, 0, 0))

K.flush()
fkit.save(OUT)
