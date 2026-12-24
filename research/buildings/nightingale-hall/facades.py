"""Nightingale Hall: every exterior facade as real geometry (facade campaign, 2026-12-23).

  blender -b assets/blender/westvillage/nightingale-hall.blend --python research/buildings/nightingale-hall/facades.py

Idempotent: clears the .blend and rebuilds from the numbers below (spec.md lists sources and measurements).
Red-brown brick loft block: raised basement + 5 storeys, segmental-arched windows recessed 0.25 m in the brick with a
rowlock brick arch ring, cast-stone sills, dark bronze frames (centre mullion on the wide windows, a meeting rail),
NE corner pavilion with toothed cast-stone quoins, keystones and a cast-stone water table; continuous sill course
under the top storey, belt course over its heads, brick parapet with cast-stone coping; roof units from BPDA.
East side = one arc along Forsyth St (55.6 m) built as flat bay chords.
"""
import bpy, os, sys, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import importlib, fkit
importlib.reload(fkit)
from fkit import Builder, Frame, Rect, Arch, material, clear_scene, B
from mathutils import Vector

clear_scene()
rng = random.Random(11)

# ------------------------------------------------------------------ plan (OSM w88149479, game coords)
P = [(-98.7, 168.1), (-72.0, 158.9), (-71.2, 160.7), (-70.4, 162.5), (-69.6, 164.3), (-68.9, 166.1), (-68.2, 167.9),
     (-67.5, 169.8), (-66.9, 171.6), (-66.3, 173.5), (-65.7, 175.4), (-65.1, 177.3), (-64.6, 179.2), (-64.2, 181.1),
     (-63.7, 183.0), (-63.3, 184.9), (-62.9, 186.8), (-62.6, 188.8), (-62.3, 190.7), (-62.0, 192.7), (-61.8, 194.6),
     (-61.6, 196.6), (-61.4, 198.5), (-61.2, 200.5), (-61.1, 202.4), (-61.1, 204.4), (-61.0, 206.4), (-61.0, 208.3),
     (-61.1, 210.3), (-61.2, 212.9), (-84.1, 211.6), (-82.3, 181.6), (-99.6, 180.6)]
NE, SE, SW, IN, W1, NW = P[1], P[29], P[30], P[31], P[32], P[0]
ARC = P[1:30]                     # NE -> SE along Forsyth St

# ------------------------------------------------------------------ vertical rhythm (basement + 5 storeys)
FL1 = 1.5
ROWS = [(0, FL1), (FL1, 5.2), (5.2, 8.7), (8.7, 12.2), (12.2, 15.7), (15.7, 19.2)]
ROOF_Y, PAR, COPE = 19.2, 20.15, 20.3
SILL, WH = 0.7, 2.4                 # upper floors: sill above floor line, window height to the spring line
SILL1, WH1 = 0.55, 2.75             # first floor (taller, f6_0 / f8_3)
DEPTH = 0.25

M = {
    'brick': material('brick_red_brown', '#704a40', 0.92),
    'stone': material('cast_stone_buff', '#c4b9a5', 0.85),
    'frame': material('metal_frame_bronze', '#4a3e36', 0.5, 0.4),
    'glass': material('glassLitNightingale', '#5f717c', 0.12, 0.3),
    'shade': material('fabric_shade_brown', '#4b3d33', 0.9),
    'roof': material('roof_membrane_dark', '#4d4e4f', 0.95),
    'mech': material('metal_mech_grey', '#8e9294', 0.55, 0.5),
    'white': material('metal_portal_white', '#d9d9d4', 0.5, 0.3),
    'sign': material('panel_sign_charcoal', '#2f3133', 0.6, 0.2),
    'letters': material('paint_letters_white', '#f2f2f0', 0.6),
    'awning': material('fabric_awning_red', '#a7424d', 0.8),
    'dark': material('door_dark', '#24272a', 0.5, 0.3),
    'wood': material('wood_panel_plywood', '#9a6a43', 0.8),
    'lamp': material('lampNightingale', '#f0e6cf', 0.4, 0.0, emit='#ffd9a0', emit_strength=0.0),
}
bld = Builder('nightingale_hall')


def point_in(x, z, poly):
    c = False
    for i in range(len(poly)):
        (x0, z0), (x1, z1) = poly[i - 1], poly[i]
        if (z0 > z) != (z1 > z) and x < x0 + (x1 - x0) * (z - z0) / (z1 - z0):
            c = not c
    return c


def frame(p, q):
    """frame on p-q whose outward normal points out of the footprint."""
    F = Frame(bld, p, q)
    mx, mz = (p[0] + q[0]) / 2 + F.nx * 0.2, (p[1] + q[1]) / 2 + F.nz * 0.2
    if point_in(mx, mz, P):
        F = Frame(bld, q, p)
    return F


class Run:
    def __init__(self, pts):
        self.p = pts
        self.L = [0.0]
        for a, b in zip(pts, pts[1:]):
            self.L.append(self.L[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
        self.len = self.L[-1]

    def at(self, s):
        for i in range(1, len(self.p)):
            if self.L[i] >= s or i == len(self.p) - 1:
                t = (s - self.L[i - 1]) / ((self.L[i] - self.L[i - 1]) or 1)
                a, b = self.p[i - 1], self.p[i]
                return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def ucent(F, p):
    """u of a game point on frame F"""
    return (p[0] - F.a[0]) * F.tx + (p[1] - F.a[1]) * F.tz


# ------------------------------------------------------------------ elements
def arch_ring(F, sh, t=0.23, proud=0.025, m=None):
    """rowlock brick arch over a segmental head: band between the head arc (R) and R + t, from spring to spring."""
    m = m or M['brick']
    cu, cy, R, half = sh._circle(0.0)
    a0 = math.atan2(sh.y1 - cy, half)               # spring angle (right)
    a1 = math.pi - a0
    n = sh.n
    inner = [(cu + R * math.cos(a0 + (a1 - a0) * i / n), cy + R * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
    outer = [(cu + (R + t) * math.cos(a0 + (a1 - a0) * i / n), cy + (R + t) * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
    for i in range(n):
        F.face([inner[i], outer[i], outer[i + 1], inner[i + 1]], proud, m)
        F.bld.poly([F.P(*outer[i], 0), F.P(*outer[i + 1], 0), F.P(*outer[i + 1], proud), F.P(*outer[i], proud)], m,
                   F.T * (outer[i][0] + outer[i + 1][0] - 2 * cu) + Vector((0, 0, outer[i][1] + outer[i + 1][1] - 2 * cy)))
    for (pi, po) in ((inner[0], outer[0]), (inner[-1], outer[-1])):
        F.bld.poly([F.P(*pi, 0), F.P(*po, 0), F.P(*po, proud), F.P(*pi, proud)], m, (0, 0, -1))
    return cy + R + t


def window(F, uc, w, ys, h, rise=None, key=False, base=False, rails=None):
    """segmental-arched punched window; returns its outline (hole for the wall)."""
    rise = rise if rise is not None else min(0.22, w * 0.07)
    zone = 'A' if ys < 8.0 else ('B' if ys < 12.0 else 'C')     # detail by height (FACADE_CLOUD_BRIEF, 2026-12-23)
    if zone == 'C':
        # floors 4-5: one inset panel at the reveal depth, dark glass, shade colour, simple box sill, keystone kept
        sh = Arch(uc - w / 2, uc + w / 2, ys, ys + h, rise, n=4)
        F.reveal(sh.pts(), 0.0, -DEPTH, M['brick'])
        F.face(sh.pts(), -DEPTH, M['glass'])
        frac = rng.choice([0.0, 0.15, 0.3, 0.3, 0.5, 0.65])
        if frac:
            y0 = ys + h * (1 - frac)
            F.face([(uc - w / 2, y0), (uc + w / 2, y0), (uc + w / 2, ys + h), (uc, sh.top(uc)), (uc - w / 2, ys + h)],
                   -DEPTH + 0.01, M['shade'])
        F.box(uc - w / 2 - 0.08, uc + w / 2 + 0.08, ys - 0.1, ys, -0.05, 0.07, M['stone'], skip='kb')
        if key:
            top = sh.top(uc) + 0.23
            F.box(uc - 0.21, uc + 0.21, top - 0.42, top + 0.08, 0.0, 0.1, M['stone'], skip='kb')
        return sh.pts()
    sh = Arch(uc - w / 2, uc + w / 2, ys, ys + h, rise, n=8 if zone == 'A' else 6)
    mu = [uc] if (w >= 2.5 or base) and w >= 1.5 else []
    my = (rails if rails is not None else [ys + 0.32 * h]) if not base else []
    F.window(sh, DEPTH if not base else 0.22, M['brick'], M['frame'], M['glass'], fw=0.07, fd=0.09,
             mull_u=mu, mull_y=my, mw=0.06,
             sill=(M['stone'], 0.1 if not base else 0.08, 0.07, 0.08))
    if not base and w >= 1.6 and not mu and zone == 'A':
        # lower sash split in two (f8_3, f6_0)
        F.box(uc - 0.03, uc + 0.03, ys + 0.07, ys + 0.32 * h, -DEPTH + 0.04, -DEPTH + 0.09, M['frame'], skip='k')
    if not base:
        frac = rng.choice([0.0, 0.15, 0.3, 0.3, 0.5, 0.65])
        if frac:
            y0 = ys + h * (1 - frac)
            F.face([(uc - w / 2 + 0.07, y0), (uc + w / 2 - 0.07, y0), (uc + w / 2 - 0.07, sh.top(uc + w / 2 - 0.07, 0.07)),
                    (uc, sh.top(uc, 0.07)), (uc - w / 2 + 0.07, sh.top(uc - w / 2 + 0.07, 0.07))], -DEPTH + 0.045, M['shade'])
    top = arch_ring(F, sh) if zone == 'A' else sh.top(uc) + 0.23
    if key:
        F.box(uc - 0.21, uc + 0.21, top - 0.42, top + 0.08, 0.0, 0.1, M['stone'])
    return sh.pts()


def bay(F, u0, u1, o):
    """one bay on frame F between u0..u1: o = {w, base (basement window width or 0), key, door: {...}}"""
    uc = (u0 + u1) / 2
    holes = []
    outline = None
    r0 = 1
    if o.get('door'):
        d = o['door']
        r0 = 2
        dh = d['h']
        if d.get('arch'):
            sh = Arch(uc - d['w'] / 2, uc + d['w'] / 2, 0.0, dh, d['arch'], n=8)
        else:
            sh = Rect(uc - d['w'] / 2, uc + d['w'] / 2, 0.0, dh)
        dp = [p for p in sh.pts()][2:]          # head points, right -> left
        # wall outline with the door notch (left jamb up, head, right jamb down)
        head = sorted(dp, key=lambda q: q[0])
        outline = [(u0, -0.3), (uc - d['w'] / 2, -0.3)] + head + [(uc + d['w'] / 2, -0.3), (u1, -0.3), (u1, PAR), (u0, PAR)]
        F.reveal(sh.pts(), 0.0, -d.get('depth', 0.35), M['brick'])
        F.face(sh.pts(0.06), -d.get('depth', 0.35) + 0.02, d.get('m', M['dark']))
        F.ring(sh, 0.06, -d.get('depth', 0.35), -d.get('depth', 0.35) + 0.08, M['frame'])
        if d.get('glass'):
            F.box(uc - 0.03, uc + 0.03, 0.0, dh - 0.06, -d.get('depth', 0.35), -d.get('depth', 0.35) + 0.09, M['frame'], skip='k')
            F.box(uc - d['w'] / 2, uc + d['w'] / 2, dh * 0.78, dh * 0.78 + 0.06, -d.get('depth', 0.35), -d.get('depth', 0.35) + 0.09, M['frame'], skip='k')
        if d.get('arch'):
            arch_ring(F, sh)
    else:
        if o.get('base') and not o.get('f1'):
            holes.append(window(F, uc, o['base'], 0.28, 0.85, rise=0.16, base=True))
    for r in range(r0, len(ROWS)):
        y0, y1 = ROWS[r]
        s, h = (SILL1, WH1) if r == 1 else (SILL, WH)
        if r == 1 and o.get('f1'):
            # Forsyth arc: tall F1 window from 0.8 m to a 4.0 m spring line, no basement row (f6_0 pose fit)
            ys1, sp1 = o['f1']
            holes.append(window(F, uc, o['w'], ys1, sp1 - ys1, rise=o.get('rise'), rails=[1.55, 3.0]))
            continue
        holes.append(window(F, uc, o['w'], y0 + s, h, rise=o.get('rise'), key=o.get('key', False)))
    F.wall(u0, u1, -0.3, PAR, M['brick'], holes=holes, outline=outline)


def plain(F, u0, u1, y0=-0.3, y1=PAR):
    if u1 - u0 > 1e-3:
        F.wall(u0, u1, y0, y1, M['brick'])


def quoin_strip(F, uc, y0=2.0, y1=PAR, wide=0.62, narrow=0.4, corner=None):
    """toothed cast-stone quoin strip centred at uc (or at a corner: corner = 'a' or 'b' end, blocks flush with it)."""
    n = round((y1 - y0) / 0.42)
    bh = (y1 - y0) / n
    for i in range(n):
        w = narrow if i % 2 else wide
        if corner == 'a':
            ua, ub = 0.0, w
        elif corner == 'b':
            ua, ub = F.L - w, F.L
        else:
            ua, ub = uc - w / 2, uc + w / 2
        F.box(ua, ub, y0 + i * bh, y0 + (i + 1) * bh - 0.025, 0.0, 0.035, M['stone'], skip='k')


# ================================================================== EAST ARC (Forsyth St), s = 0 at NE
A = Run(ARC)


def chord(s0, s1):
    return frame(A.at(s0), A.at(s1))


def chord_bay(s0, s1, o):
    F = chord(s0, s1)
    bay(F, 0.0, F.L, o)
    return F


PV = dict(A=(0.45, 4.45), C=(5.15, 7.75), end=8.45)
FA = chord_bay(*PV['A'], dict(w=2.8, key=True, base=2.4, rise=0.2))
FC = chord_bay(*PV['C'], dict(w=1.7, key=True, base=1.5))
for s0, s1 in ((0, PV['A'][0]), (PV['A'][1], PV['C'][0]), (PV['C'][1], PV['end'])):
    F = chord(s0, s1)
    plain(F, 0, F.L)
# quoins (Forsyth side) and water table over the basement (pavilion only)
for s0, s1 in ((PV['A'][1], PV['C'][0]), (PV['C'][1], PV['end'])):
    F = chord(s0, s1)
    quoin_strip(F, F.L / 2)
Fpav = chord(0, PV['end'])
Fpav.box(-0.05, Fpav.L, FL1, 2.0, -0.1, 0.09, M['stone'], skip='k')
Fc_e = chord(0, 0.7)
quoin_strip(Fc_e, 0, corner='a' if ucent(Fc_e, NE) < 0.1 else 'b')

ARC_F1 = (0.8, 4.0)               # F1 sill / spring on the Forsyth arc (solved pose f6_0, rms 1.1 %)
NREG = 13
NARROW = 4.6                      # SE corner bay (awning door): 1.2 m corner pier + 2.2 m window (f4_0 fit, match/fit_se_bay.py)
BW = (A.len - PV['end'] - NARROW) / (NREG - 1)
arc_frames = []
for i in range(NREG):
    s0 = PV['end'] + i * BW
    o = dict(w=2.2, f1=ARC_F1)
    if i == 2:
        o['door'] = dict(w=2.2, h=3.0, depth=0.3, m=M['dark'], glass=True)      # deep dark vestibule behind the portal (f6_0)
    if i == 9:                    # dark arched doorway, 3rd bay north of the awning bay (f4_1, f4_0)
        o['door'] = dict(w=1.4, h=3.4, arch=0.3, depth=0.45)
    if i == 12:
        o['door'] = dict(w=1.5, h=2.7, depth=0.35, m=M['glass'], glass=True)
    arc_frames.append(chord_bay(s0, s0 + (BW if i < NREG - 1 else NARROW), o))

# ---- portal (bay 2), from the solved f6_0 pose: white metal box frame 3.4 m wide, 4.0 m tall, projecting 1.3 m,
# 0.65 m deep head, 0.3 m jambs, white inner faces and soffit with two downlights; glazed door set in the wall.
# A plywood panel stands against the wall just south of it; the "Nightingale Hall" panel is above, 0.5 m south.
F = arc_frames[2]
m, D, HW, TOPP, HEAD, JW = F.L / 2, 1.3, 1.7, 4.0, 0.65, 0.3
south = 1 if F.T.dot(Vector((0, -1, 0))) > 0 else -1          # +u points south (game +z) when T . (-Y) > 0
F.box(m - HW, m - HW + JW, -0.05, TOPP, 0.0, D, M['white'])
F.box(m + HW - JW, m + HW, -0.05, TOPP, 0.0, D, M['white'])
F.box(m - HW, m + HW, TOPP - HEAD, TOPP, 0.0, D, M['white'])
F.box(m - HW - 0.03, m + HW + 0.03, TOPP, TOPP + 0.06, -0.02, D + 0.03, M['frame'], skip='b')   # cap flashing
for du in (-0.6, 0.6):
    F.box(m + du - 0.12, m + du + 0.12, TOPP - HEAD - 0.03, TOPP - HEAD, D * 0.45, D * 0.45 + 0.24, M['lamp'], skip='t')
ws = m + south * 2.05
F.box(ws - 0.2, ws + 0.2, 1.3, 3.95, 0.0, 0.06, M['wood'])
sgn_u = m + south * 0.5
F.box(sgn_u - 1.1, sgn_u + 1.1, 4.35, 4.75, 0.0, 0.05, M['sign'])
F.box(sgn_u - south * 0.85 - 0.12, sgn_u - south * 0.85 + 0.12, 4.43, 4.67, 0.05, 0.056, M['awning'])   # red logo mark
bld.text('Nightingale Hall', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 0.13, F.P(sgn_u + 0.15, 4.58, 0.051),
         F.T, (0, 0, 1), M['letters'], depth=0.004)

# ---- awning door (bay 12, SE corner bay): red quarter-barrel awning, two dark banners on brackets, lamp
F = arc_frames[12]
m = F.L / 2
AW, ATOP, AH, AP = 2.3, 4.6, 1.5, 0.95
prof = [(AP * math.sin(math.pi / 2 * k / 8), ATOP - AH + AH * math.cos(math.pi / 2 * k / 8)) for k in range(9)]
for (w0, y0), (w1, y1) in zip(prof, prof[1:]):
    F.bld.poly([F.P(m - AW / 2, y0, w0), F.P(m + AW / 2, y0, w0), F.P(m + AW / 2, y1, w1), F.P(m - AW / 2, y1, w1)], M['awning'],
               F.N * (w0 + w1) + Vector((0, 0, (y0 + y1) / 2 - (ATOP - AH))))
for uu, sgn in ((m - AW / 2, -1), (m + AW / 2, 1)):
    F.bld.fill([F.P(uu, y, w) for w, y in prof] + [F.P(uu, ATOP - AH, 0)], M['awning'], F.T * sgn)
F.box(m - AW / 2, m + AW / 2, ATOP - AH - 0.22, ATOP - AH, AP - 0.02, AP, M['awning'])        # valance
for du in (-1.55, 1.55):
    F.box(m + du - 0.275, m + du + 0.275, 2.3, 4.9, 0.33, 0.36, M['sign'])
    F.box(m + du - 0.025, m + du + 0.025, 4.85, 4.9, 0.0, 0.36, M['frame'])
F.box(m - 0.12, m + 0.12, 2.75, 2.95, 0.0, 0.15, M['lamp'])

# ================================================================== NORTH facade (Greenleaf St), u from NE
FN = frame(NE, NW)
u_ne = 0.0 if ucent(FN, NE) < 0.1 else FN.L
sgnN = 1 if u_ne == 0.0 else -1
def un(x):
    return u_ne + sgnN * x
def nbay(x0, x1, o):
    a, b = sorted((un(x0), un(x1)))
    bay(FN, a, b, o)
def nplain(x0, x1):
    a, b = sorted((un(x0), un(x1)))
    plain(FN, a, b)
# Greenleaf pavilion (f8_2, f8_3, f8_0): corner quoin | 1.75 m window with keystones | quoin | two 1.7 m windows |
# quoin | one 1.7 m window with keystones | quoin; then 7 closely spaced regular bays (1.2 m windows) to Lake Hall.
# Quoin centres 3.84 / 10.14 / 13.52 m from the NE corner (match/fit_greenleaf_1d.py on f8_2, rms 3.9 px).
PN = dict(A=(0.45, 3.49), B=(4.19, 9.79), C=(10.49, 13.17), end=13.87)
nbay(*PN['A'], dict(w=1.75, key=True, base=1.5))
half = (PN['B'][1] - PN['B'][0]) / 2
nbay(PN['B'][0], PN['B'][0] + half, dict(w=1.7, base=1.5))
nbay(PN['B'][0] + half, PN['B'][1], dict(w=1.7, base=1.5))
nbay(*PN['C'], dict(w=1.7, key=True, base=1.5))
for x0, x1 in ((0, PN['A'][0]), (PN['A'][1], PN['B'][0]), (PN['B'][1], PN['C'][0]), (PN['C'][1], PN['end'])):
    nplain(x0, x1)
NB = 7
bw = (FN.L - PN['end']) / NB
for i in range(NB):
    nbay(PN['end'] + i * bw, PN['end'] + (i + 1) * bw, dict(w=1.2, base=1.0))
for x in ((PN['A'][1] + PN['B'][0]) / 2, (PN['B'][1] + PN['C'][0]) / 2, (PN['C'][1] + PN['end']) / 2):
    quoin_strip(FN, un(x))
a, b = sorted((un(0), un(PN['end'])))
FN.box(a - (0.05 if u_ne == a else 0), b + (0.05 if u_ne == b else 0), FL1, 2.0, -0.1, 0.09, M['stone'], skip='k')
quoin_strip(FN, 0, corner='a' if u_ne == 0.0 else 'b')
# pavilion parapet plaques (cast-stone panels between the quoins)
for Fp, uc, w in ((FA, FA.L / 2, 2.2), (FC, FC.L / 2, 1.6)):
    Fp.box(uc - w / 2, uc + w / 2, ROOF_Y + 0.3, ROOF_Y + 0.75, 0.0, 0.05, M['stone'])
for x0, x1 in (PN['A'], PN['B'], PN['C']):
    uc = un((x0 + x1) / 2)
    w = min(2.2, x1 - x0 - 0.6)
    FN.box(uc - w / 2, uc + w / 2, ROOF_Y + 0.3, ROOF_Y + 0.75, 0.0, 0.05, M['stone'])

# ================================================================== inferred facades (no usable photos; see spec.md)
F = frame(SE, SW)                     # S, toward Shillman: 6 bays like the arc
for i in range(6):
    bay(F, i * F.L / 6, (i + 1) * F.L / 6, dict(w=2.2, f1=ARC_F1))
F = frame(SW, IN)                     # courtyard W face: 11 narrow bays
for i in range(11):
    bay(F, i * F.L / 11, (i + 1) * F.L / 11, dict(w=1.4, base=1.2))
F = frame(IN, W1)                     # courtyard S face: 6 narrow bays
for i in range(6):
    bay(F, i * F.L / 6, (i + 1) * F.L / 6, dict(w=1.4, base=1.2))
F = frame(W1, NW)                     # party wall with Lake Hall
plain(F, 0, F.L)

# ================================================================== bands, parapet, coping, roof
EDGES = [(P[i], P[(i + 1) % len(P)]) for i in range(len(P))]
for p, q in EDGES:
    if {p, q} == {W1, NW}:
        continue
    F = frame(p, q)
    F.box(-0.05, F.L + 0.05, 16.28, 16.4, -0.1, 0.05, M['stone'], skip='k')        # sill course under the top storey
    F.box(-0.05, F.L + 0.05, ROOF_Y + 0.05, ROOF_Y + 0.25, -0.1, 0.05, M['stone'], skip='k')   # belt course over its heads
    F.box(-0.08, F.L + 0.08, PAR, COPE, -0.38, 0.08, M['stone'], skip='')          # coping
    F.quad(0.3, F.L - 0.3, ROOF_Y, PAR, -0.3, M['brick'], facing=-1)               # parapet inner face


def inset(poly, d):
    out = []
    n = len(poly)
    for i in range(n):
        a, p, b = poly[i - 1], poly[i], poly[(i + 1) % n]
        def nrm(u, v):
            tx, tz = v[0] - u[0], v[1] - u[1]; l = math.hypot(tx, tz)
            return (-tz / l, tx / l)
        n1, n2 = nrm(a, p), nrm(p, b)
        mx, mz = n1[0] + n2[0], n1[1] + n2[1]
        k = 1.0 / max(0.3, mx * n1[0] + mz * n1[1])
        out.append((p[0] + mx * k * d, p[1] + mz * k * d))
    # make sure it went inward
    if not point_in(out[len(out) // 2][0], out[len(out) // 2][1], P):
        return inset(poly, -d)
    return out


IP = inset(P, 0.3)
if not point_in(*IP[5], P):
    IP = inset(P, -0.3)
bld.fill([B(x, z, ROOF_Y) for x, z in IP], M['roof'], (0, 0, 1))

# rooftop units (BPDA superstructures 21-24 m + Esri): cx, cz, sx, sz, h, rot
for cxu, czu, sx, sz, hh, rot in [
        (-91.5, 174.4, 7.5, 1.8, 2.2, -0.33), (-81.6, 177.6, 1.5, 3.0, 2.6, 0), (-79.0, 182.6, 2.4, 4.4, 3.2, -0.06),
        (-74.4, 192.6, 2.0, 6.6, 4.6, -0.12), (-70.2, 192.2, 1.5, 4.0, 3.6, -0.12), (-74.6, 203.4, 2.0, 6.4, 4.2, -0.06),
        (-70.6, 204.0, 1.7, 4.4, 3.6, -0.06), (-76.0, 168.0, 0.9, 12.0, 0.9, -0.38), (-77.3, 186.0, 0.9, 30.0, 0.9, -0.06)]:
    bld.box(B(cxu, czu, ROOF_Y), (sx, sz, hh), M['mech'], rotz=rot, skip='b')
    bld.box(B(cxu, czu, ROOF_Y + hh), (sx + 0.1, sz + 0.1, 0.08), M['frame'], rotz=rot, skip='b')

ob = bld.build()
print('NIGHTINGALE tris', bld.tris(), 'materials', len(bld.mats))
bpy.ops.wm.save_mainfile()
