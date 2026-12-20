"""Builds assets/blender/columbus/columbus-garage-footbridge.blend (headless):
   blender -b --python research/buildings/site-rail-service-road/build_footbridge.py -- <out.blend> <texdir>
Railway footbridge between the campus (behind Curry / Snell Library) and the Columbus Parking Garage's rail-side
stair/elevator tower, over the Orange Line + Northeast Corridor cut. Plan = OSM ways (bridge (195,114)->(216,133),
switchback ramp (193,112)->(218,87)->(220,89)->(195,114), stair (193,112)->(185,121)->(187,122)->(195,114), garage stair
(216,133)->(226,122), walkway (216,133)->(191,161) to the NE end of the Ruggles Track 2 platform). Owner photos rug8/rug9
(guard booth, mural ramp). No photo of the span exists: steel through-girder span with mesh screens over the catenary is
an assumption (see REPORT). Deck top y = 3.6 (clear of the NEC catenary, matches the ISEC bridge north landing)."""
import bpy, sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blib import G, Acc, reset, mat_vcol, mat_tex, mat_plain, save, hexcol, to_local, frange

argv = sys.argv[sys.argv.index('--') + 1:]
OUT, TEX = argv[0], argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
reset()
C = {k: hexcol(v) for k, v in dict(
    white='#e4e3de', walk='#bdbcb7', conc='#a9a7a1', girder='#4b5651', rail='#1f2224', post='#3a3f3f', dark='#141618',
    frame='#5e6466', landing='#b3b1ab', curbg='#a5a39d', mulch='#4a3426').items()}
mats = {
    'props': mat_vcol('fbProps', 0.7),
    'mesh': mat_tex('fbMesh', f'{TEX}/mesh.png', 0.6, 0.4, alpha_mask=True),
    'mural': mat_tex('fbMural', f'{TEX}/mural.png', 0.75),
    'lamp': mat_plain('lampFb', hexcol('#fff3d8'), 0.4, emit=hexcol('#ffe2b0'), emit_strength=1.0),
}
A = Acc()
GUARD = 1.07
# mural.png is a 2-band atlas (gen_textures.py): v 0.5..1 = the divider / SW-end mural (rug8, rug9), v 0..0.5 = the variant
# on the ramp's outer road-side face + NE end seen from the Robinson lane (rob6, rob7). Both are stylised impressions.
MV = lambda t: 0.5 + 0.5 * min(0.995, max(0.005, t))      # top band
MV2 = lambda t: 0.5 * min(0.995, max(0.005, t))           # bottom band

# ------------------------------------------------------------------ campus-side switchback (local metres)
PNW, L1, DV, L2, PSE = (214.3, 214.55), (214.55, 216.75), (216.75, 217.35), (217.35, 219.55), (219.55, 219.85)
A_SW, A_MID, A_ST, A_TOP, A_TURN, A_NE = 49.6, 51.6, 55.0, 59.5, 92.6, 95.6
HM, HT = 1.8, 3.6
BR_A0, BR_A1 = 56.0, 59.0                       # bridge deck along-range (OSM axis a = 57.3)
h1 = lambda a: HM * (a - A_TOP) / (A_TURN - A_TOP)              # first ramp leg, rising NE
h2 = lambda a: HT - HM * (a - A_TOP) / (A_TURN - A_TOP)         # second leg, rising SW to the bridge
hS1 = lambda a: HM * (A_ST - a) / (A_ST - A_MID)                # stair 1 rising SW (lane 1)
hS2 = lambda a: HM + HM * (a - A_MID) / (A_ST - A_MID)          # stair 2 rising NE (lane 2)
NR = 11


def solid_ramp(key, a0, a1, f, n0, n1, col):
    for a, b in zip(frange(a0, a1, 3.0)[:-1], frange(a0, a1, 3.0)[1:]):
        A.hexa(key, [(a, 0, n0), (b, 0, n0), (b, 0, n1), (a, 0, n1), (a, f(a), n0), (b, f(b), n0), (b, f(b), n1), (a, f(a), n1)], col, skip=('bottom',))


def steps(a_lo, a_hi, y_lo, y_hi, n0, n1, rising_to_hi, col, base=0.0):
    """solid steps between a_lo..a_hi; top rises from y_lo to y_hi towards a_hi (or a_lo)."""
    tr = (a_hi - a_lo) / NR
    for i in range(NR):
        y = y_lo + (y_hi - y_lo) * (i + 1) / NR
        if rising_to_hi:
            A.box('props', a_lo + i * tr, a_lo + (i + 1) * tr, base, y, n0, n1, col)
        else:
            A.box('props', a_hi - (i + 1) * tr, a_hi - i * tr, base, y, n0, n1, col)


# lanes
solid_ramp('props', A_TOP, A_TURN, h1, *L1, C['walk'])
solid_ramp('props', A_TOP, A_TURN, h2, *L2, C['walk'])
A.box('props', A_TURN, A_NE, 0, HM, L1[0], L2[1], C['walk'])                   # turn landing
A.box('props', A_ST, A_TOP, 0, HT, *L2, C['walk'])                           # top landing (bridge departs SE)
A.box('props', A_SW, A_MID, 0, HM, L1[0], L2[1], C['walk'])                  # mid landing
steps(A_MID, A_ST, 0.0, HM, *L1, False, C['walk'])                           # stair 1: grade at A_ST, up SW
for i in range(NR):                                                          # its risers start from grade at A_ST
    pass
steps(A_MID, A_ST, HM, HT, *L2, True, C['walk'])                             # stair 2: up NE to the top landing


def top_div(a):
    if a <= A_ST:
        return hS2(a) + GUARD
    if a <= A_TOP:
        return HT + GUARD
    return h2(a) + GUARD


def run(key, a0, a1, f, n0, n1, col, step=1.0, mural_face=None):
    pts = frange(a0, a1, step)
    for a, b in zip(pts[:-1], pts[1:]):
        A.hexa(key, [(a, 0, n0), (b, 0, n0), (b, 0, n1), (a, 0, n1), (a, f(a), n0), (b, f(b), n0), (b, f(b), n1), (a, f(a), n1)], col, skip=('bottom',))
        if mural_face is not None:   # mural quad on the n = mural_face side, slightly proud of the wall
            n = mural_face
            A.poly('mural', [(a, 0.0, n), (b, 0.0, n), (b, f(b), n), (a, f(a), n)],
                   [(a / 16.0, MV(0.0)), (b / 16.0, MV(0.0)), (b / 16.0, MV(f(b) / 4.2)), (a / 16.0, MV(f(a) / 4.2))], (1, 1, 1, 1), (0, 0, -1 if n < 217 else 1))


# divider (mural on its NW face, seen from the first leg, rug9) and parapets
run('props', A_MID, A_TURN, top_div, *DV, C['white'], mural_face=DV[0] - 0.02)
nw_top = lambda a: (hS1(a) if a < A_ST else (HM if a < A_MID else h1(a))) + GUARD
run('props', A_SW, A_MID, lambda a: HM + GUARD, *PNW, C['white'])
run('props', A_MID, A_ST, lambda a: hS1(a) + GUARD, *PNW, C['white'])
run('props', A_TOP, A_TURN, lambda a: h1(a) + GUARD, *PNW, C['white'])
run('props', A_TURN, A_NE, lambda a: HM + GUARD, *PNW, C['white'])
se_top = lambda a: (HM + GUARD) if a < A_MID else (hS2(a) + GUARD if a < A_ST else (HT + GUARD if a < A_TOP else (h2(a) + GUARD if a < A_TURN else HM + GUARD)))
run('props', A_SW, BR_A0 - 0.1, se_top, *PSE, C['white'])
run('props', BR_A1 + 0.1, A_NE, se_top, *PSE, C['white'])
# end walls (mural on the SW end, facing the guard booth, rug8)
A.box('props', A_SW - 0.25, A_SW, 0, HM + GUARD, PNW[0], PSE[1], C['white'])
A.poly('mural', [(A_SW - 0.27, 0, PSE[1]), (A_SW - 0.27, 0, PNW[0]), (A_SW - 0.27, HM + GUARD, PNW[0]), (A_SW - 0.27, HM + GUARD, PSE[1])],
       [(0.2, MV(0)), (0.55, MV(0)), (0.55, MV((HM + GUARD) / 4.2)), (0.2, MV((HM + GUARD) / 4.2))], (1, 1, 1, 1), (-1, 0, 0))
A.box('props', A_NE, A_NE + 0.25, 0, HM + GUARD, PNW[0], PSE[1], C['white'])
# QA rail pass: mural on the ramp's OUTER faces (rob6/rob7: seen from the Robinson lane): the NW (road-side) face of the
# NW parapet + ramp body (a 49.35..55 and 59.5..95.85; the stair entry gap a 55..59.5 stays white concrete) and the NE end.
MO = 0.02


def outer_mural(a0, a1, ftop):
    for a, b in zip(frange(a0, a1, 1.5)[:-1], frange(a0, a1, 1.5)[1:]):
        n = PNW[0] - MO
        A.poly('mural', [(a, 0.0, n), (b, 0.0, n), (b, ftop(b), n), (a, ftop(a), n)],
               [(-a / 14.0, MV2(0.0)), (-b / 14.0, MV2(0.0)), (-b / 14.0, MV2(ftop(b) / 3.2)), (-a / 14.0, MV2(ftop(a) / 3.2))], (1, 1, 1, 1), (0, 0, -1))


outer_mural(A_SW - 0.25, A_MID, lambda a: HM + GUARD)
outer_mural(A_MID, A_ST, lambda a: hS1(a) + GUARD)
outer_mural(A_TOP, A_TURN, lambda a: h1(a) + GUARD)
outer_mural(A_TURN, A_NE + 0.25, lambda a: HM + GUARD)
A.poly('mural', [(A_NE + 0.25 + MO, 0, PNW[0]), (A_NE + 0.25 + MO, 0, PSE[1]), (A_NE + 0.25 + MO, HM + GUARD, PSE[1]), (A_NE + 0.25 + MO, HM + GUARD, PNW[0])],
       [(0.1, MV2(0)), (0.1 + (PSE[1] - PNW[0]) / 14.0, MV2(0)), (0.1 + (PSE[1] - PNW[0]) / 14.0, MV2((HM + GUARD) / 3.2)), (0.1, MV2((HM + GUARD) / 3.2))], (1, 1, 1, 1), (1, 0, 0))
# curbed mulch bed in front of the mural's NE corner (rob6 left foreground), along the road-side face a 84..95.85
BED_A0, BED_A1, BED_N0 = 84.0, A_NE + 0.25, PNW[0] - 1.4
A.box('props', BED_A0, BED_A1, 0.0, 0.16, BED_N0, PNW[0] - MO - 0.01, C['curbg'])
A.box('props', BED_A0 + 0.15, BED_A1 - 0.01, 0.16, 0.17, BED_N0 + 0.15, PNW[0] - MO - 0.02, C['mulch'])
# black pipe handrails, two lines each side (rug9), on the first leg + stairs
RAIL_LINES = []


def rail(n, a0, a1, f, hs=(0.9, 0.35)):
    for hh in hs:
        pts = frange(a0, a1, 3.0)
        for a, b in zip(pts[:-1], pts[1:]):
            A.beam('props', (a, f(a) + hh, n), (b, f(b) + hh, n), 0.05, 0.05, C['rail'])
    RAIL_LINES.append((n, a0, a1))


rail(L1[0] + 0.08, A_TOP, A_TURN, h1)
rail(L1[1] - 0.08, A_TOP, A_TURN, h1)
rail(L2[0] + 0.08, A_TOP, A_TURN, h2)
rail(L2[1] - 0.08, A_TOP, A_TURN, h2)
rail(L1[0] + 0.08, A_MID, A_ST, hS1, (0.9,))
rail(L2[1] - 0.08, A_MID, A_ST, hS2, (0.9,))
# light poles on the SE parapet (rug9)
POLES = []
for a in (64.0, 78.0, 90.0):
    y0 = se_top(a)
    A.cyl('props', a, PSE[1] + 0.12, y0, y0 + 5.2, 0.08, C['dark'])
    A.beam('props', (a, y0 + 5.15, PSE[1] + 0.12), (a, y0 + 5.15, PSE[0] - 1.0), 0.08, 0.08, C['dark'])
    A.box('props', a - 0.22, a + 0.22, y0 + 4.95, y0 + 5.12, PSE[0] - 1.25, PSE[0] - 0.65, C['dark'])
    A.box('lamp', a - 0.18, a + 0.18, y0 + 4.92, y0 + 4.95, PSE[0] - 1.2, PSE[0] - 0.7)
    POLES.append(a)

# ------------------------------------------------------------------ the span (steel through-girder, deck at 3.6)
N0, N1 = PSE[1] - 0.3, 247.5
GA, GB = (BR_A0 - 0.3, BR_A0), (BR_A1, BR_A1 + 0.3)
A.box('props', BR_A0, BR_A1, HT - 0.3, HT, N0, N1, C['conc'])                         # deck slab
for g in (GA, GB):
    A.box('props', g[0], g[1], 2.0, 4.65, N0, N1 + 0.3, C['girder'])                    # web (as a thick plate)
    A.box('props', g[0] - 0.15, g[1] + 0.15, 1.92, 2.0, N0, N1 + 0.3, C['girder'])      # bottom flange
    A.box('props', g[0] - 0.08, g[1] + 0.08, 4.65, 4.73, N0, N1 + 0.3, C['girder'])     # top flange
    side = -1 if g is GA else 1
    for n in frange(N0 + 0.6, N1 - 0.3, 1.6):                                           # outside stiffeners
        A.box('props', (g[0] if side < 0 else g[1]) - (0.08 if side < 0 else 0), (g[0] if side < 0 else g[1]) + (0 if side < 0 else 0.08), 2.05, 4.6, n - 0.04, n + 0.04, C['girder'])
for n in frange(N0 + 1.0, N1 - 1.0, 3.0):                                               # floor beams
    A.box('props', GA[0], GB[1], 3.0, HT - 0.3, n - 0.12, n + 0.12, C['girder'])
# screens: posts + mesh panels above the girders, curving inwards over the deck (catenary protection)
SCR = []
for (ap, sgn) in ((GA[0] + 0.15, 1), (GB[1] - 0.15, -1)):
    for n in frange(N0, N1, 2.4):
        A.box('props', ap - 0.04, ap + 0.04, 4.73, 6.3, n - 0.04, n + 0.04, C['post'])
        A.beam('props', (ap, 6.3, n), (ap + sgn * 0.55, 6.75, n), 0.06, 0.06, C['post'])
    A.beam('props', (ap, 6.3, N0), (ap, 6.3, N1), 0.05, 0.05, C['post'])
    A.beam('props', (ap + sgn * 0.55, 6.75, N0), (ap + sgn * 0.55, 6.75, N1), 0.05, 0.05, C['post'])
    hint = (sgn * -1, 0, 0)
    A.poly('mesh', [(ap, 4.73, N0), (ap, 4.73, N1), (ap, 6.3, N1), (ap, 6.3, N0)], [(N0 / 0.5, 4.73 / 0.5), (N1 / 0.5, 4.73 / 0.5), (N1 / 0.5, 6.3 / 0.5), (N0 / 0.5, 6.3 / 0.5)], (1, 1, 1, 1), hint)
    A.poly('mesh', [(ap, 6.3, N0), (ap, 6.3, N1), (ap + sgn * 0.55, 6.75, N1), (ap + sgn * 0.55, 6.75, N0)], [(N0 / 0.5, 0), (N1 / 0.5, 0), (N1 / 0.5, 1.4), (N0 / 0.5, 1.4)], (1, 1, 1, 1), hint)
    SCR.append(ap)
for ar in (BR_A0 + 0.06, BR_A1 - 0.06):                                                  # inside handrails
    A.beam('props', (ar, HT + 0.9, N0), (ar, HT + 0.9, N1), 0.05, 0.05, C['rail'])
for n in (N0 + 7.0, N1 - 7.0):                                                           # deck lights under the screens
    A.box('lamp', BR_A0 + 0.1, BR_A0 + 0.5, 6.25, 6.28, n - 0.4, n + 0.4)
    A.box('lamp', BR_A1 - 0.5, BR_A1 - 0.1, 6.25, 6.28, n - 0.4, n + 0.4)

# ------------------------------------------------------------------ garage end: landing at the stair/elevator tower
GL_A0, GL_A1, GL_N0, GL_N1 = 52.0, 64.5, 247.5, 252.8
A.box('props', GL_A0, GL_A1, HT - 0.3, HT, GL_N0, GL_N1, C['landing'])
for a, n in ((GL_A0 + 0.3, GL_N0 + 0.3), (GL_A1 - 0.3, GL_N0 + 0.3), (GL_A0 + 0.3, GL_N1 - 0.3), (GL_A1 - 0.3, GL_N1 - 0.3), (BR_A0 - 0.2, GL_N0 + 0.3), (BR_A1 + 0.2, GL_N0 + 0.3)):
    A.box('props', a - 0.22, a + 0.22, 0, HT - 0.3, n - 0.22, n + 0.22, C['conc'])
A.box('props', GL_A0, GL_A1, 2.95, HT - 0.3, GL_N0, GL_N0 + 0.5, C['girder'])          # edge beam
# door into the tower (dark glass in an aluminium frame) + canopy
A.box('props', 56.5, 58.9, HT, HT + 2.6, GL_N1 + 0.02, GL_N1 + 0.12, C['frame'])
A.box('props', 56.7, 58.7, HT, HT + 2.35, GL_N1 - 0.01, GL_N1 + 0.03, C['dark'])
A.box('props', 56.0, 59.4, HT + 2.7, HT + 2.85, GL_N1 - 1.2, GL_N1 + 0.1, C['frame'])


def guard_rail(p, q, y0, mesh=True):
    """posts every ~1.5 m, top rail 1.07, mid rail, optional mesh infill. p, q = (a, n)."""
    L = math.hypot(q[0] - p[0], q[1] - p[1]); k = max(1, int(L / 1.5))
    for i in range(k + 1):
        t = i / k; a = p[0] + (q[0] - p[0]) * t; n = p[1] + (q[1] - p[1]) * t
        A.box('props', a - 0.03, a + 0.03, y0, y0 + GUARD, n - 0.03, n + 0.03, C['rail'])
    A.beam('props', (p[0], y0 + GUARD, p[1]), (q[0], y0 + GUARD, q[1]), 0.05, 0.05, C['rail'])
    A.beam('props', (p[0], y0 + 0.1, p[1]), (q[0], y0 + 0.1, q[1]), 0.04, 0.04, C['rail'])
    if mesh:
        da, dn = q[0] - p[0], q[1] - p[1]
        A.poly('mesh', [(p[0], y0 + 0.1, p[1]), (q[0], y0 + 0.1, q[1]), (q[0], y0 + GUARD, q[1]), (p[0], y0 + GUARD, p[1])],
               [(0, 0.2), (L / 0.5, 0.2), (L / 0.5, (GUARD + 0.1) / 0.5), (0, (GUARD + 0.1) / 0.5)], (1, 1, 1, 1), (dn, 0, -da))


GR = []
for seg in [((GL_A0 + 0.1 if False else 52.0 - 0.0, GL_N0 + 0.05), (GA[0], GL_N0 + 0.05)), ((GB[1], GL_N0 + 0.05), (GL_A1, GL_N0 + 0.05))]:
    pass
# the SW walkway joins the landing at its SW edge (a 52, n 248.3..250.5); the NE stair leaves at (a 64.5, n 248..250.2)
GR.append(((GB[1], GL_N0 + 0.05), (GL_A1, GL_N0 + 0.05)))
GR.append(((GL_A1, 250.3), (GL_A1, GL_N1)))
GR.append(((GL_A0, 250.6), (GL_A0, GL_N1)))
# ------------------------------------------------------------------ garage-side stair down NE to grade (OSM (216,133)->(226,122))
GS_N = (248.0, 250.2)
F1 = (64.5, 67.9); LD = (67.9, 69.6); F2 = (69.6, 73.0)
steps(F1[0], F1[1], HM, HT, *GS_N, False, C['conc'])
A.box('props', LD[0], LD[1], 0, HM, GS_N[0], GS_N[1], C['conc'])
steps(F2[0], F2[1], 0.0, HM, *GS_N, False, C['conc'])
for n in (GS_N[0] - 0.03, GS_N[1] + 0.03):
    A.beam('props', (F1[0], HT + 0.9, n), (F1[1], HM + 0.9, n), 0.05, 0.05, C['rail'])
    A.beam('props', (LD[0], HM + 0.9, n), (LD[1], HM + 0.9, n), 0.05, 0.05, C['rail'])
    A.beam('props', (F2[0], HM + 0.9, n), (F2[1], 0.9, n), 0.05, 0.05, C['rail'])
    for a, y in ((F1[0], HT), (F1[1], HM), (LD[1], HM), (F2[1], 0.0)):
        A.box('props', a - 0.03, a + 0.03, y, y + 0.95, n - 0.03, n + 0.03, C['rail'])
# ------------------------------------------------------------------ SW walkway along the cut to the Track 2 platform end
WK_N = (248.3, 250.5)
WK_A0, WK_A1 = 37.5, GL_A0
A.box('props', WK_A0, WK_A1, HT - 0.3, HT, *WK_N, C['landing'])
A.box('props', WK_A0, WK_A1, 2.95, HT - 0.3, WK_N[0], WK_N[0] + 0.4, C['girder'])
for a in frange(WK_A0 + 0.3, WK_A1 - 0.3, 4.5):
    A.box('props', a - 0.18, a + 0.18, 0, HT - 0.3, WK_N[1] - 0.4, WK_N[1] - 0.04, C['conc'])
GR.append(((WK_A0, WK_N[0]), (WK_A1, WK_N[0])))
GR.append(((WK_A0, WK_N[1]), (WK_A1, WK_N[1])))
# landing over the cut wall, then two flights down inside the cut to the platform (top -4.45)
CS_N = (244.0, 246.2)
L3 = (35.5, 37.5)
A.box('props', L3[0], L3[1], HT - 0.3, HT, CS_N[0], WK_N[1], C['landing'])
A.box('props', L3[0] + 0.2, L3[1] - 0.2, -6.05, HT - 0.3, CS_N[0] + 0.2, CS_N[0] + 0.6, C['conc'])
FA, L4, FB = (28.8, 35.5), (26.8, 28.8), (20.1, 26.8)
YM, YP = -0.43, -4.45
NR_SAVE = NR
NR = 23
steps(FA[0], FA[1], YM, HT, *CS_N, True, C['conc'], base=-6.05)
A.box('props', L4[0], L4[1], -6.05, YM, *CS_N, C['conc'])
steps(FB[0], FB[1], YP, YM, *CS_N, True, C['conc'], base=-6.05)
NR = NR_SAVE
GR.append(((L3[0], CS_N[0]), (L3[1], CS_N[0])))
GR.append(((L3[0], CS_N[1]), (L3[0], WK_N[1])))   # QA rail: was from CS_N[0] -> rail + collider across the stair head
GR.append(((L3[1], WK_N[1]), (WK_A0, WK_N[1])))
for n in (CS_N[0] + 0.04,):
    for (a0, y0, a1, y1) in ((FA[0], YM, FA[1], HT), (L4[0], YM, L4[1], YM), (FB[0], YP, FB[1], YM)):
        A.beam('props', (a0, y0 + 1.0, n), (a1, y1 + 1.0, n), 0.05, 0.05, C['rail'])
        for a, y in ((a0, y0), (a1, y1)):
            A.box('props', a - 0.03, a + 0.03, y, y + 1.05, n - 0.03, n + 0.03, C['rail'])
for (p, q) in GR:
    guard_rail(p, q, HT)
# lamps on the garage landing
for a in (GL_A0 + 0.4, GL_A1 - 0.4):
    A.cyl('props', a, GL_N1 - 0.4, HT, HT + 4.2, 0.07, C['dark'])
    A.box('props', a - 0.2, a + 0.2, HT + 4.05, HT + 4.25, GL_N1 - 1.1, GL_N1 - 0.3, C['dark'])
    A.box('lamp', a - 0.16, a + 0.16, HT + 4.02, HT + 4.05, GL_N1 - 1.05, GL_N1 - 0.35)

A.box('props', FB[0] - 1.5, FB[0], -6.05, YP, *CS_N, C['conc'])   # QA rail: landing at the platform end (pit floor)
objs = A.flush(mats, 'fb')
save(OUT)


# ------------------------------------------------------------------ colliders / walkables (game x, z) for the JS module
def rect(a0, a1, n0, n1):
    return [G((a0, n0)), G((a1, n0)), G((a1, n1)), G((a0, n1))]


def line(pts):
    return [G(p) for p in pts]


coll = {'polys': [], 'lines': [], 'circles': [], 'walkA': [], 'walkFlat': []}
wa = lambda poly, a0, a1, y0, y1: coll['walkA'].append({'poly': poly, 'a0': a0, 'a1': a1, 'y0': y0, 'y1': y1})
wa(rect(A_TOP, A_TURN, *L1), A_TOP, A_TURN, 0.0, HM)
wa(rect(A_TOP, A_TURN, *L2), A_TOP, A_TURN, HT, HM)
wa(rect(A_MID, A_ST, *L1), A_MID, A_ST, HM, 0.0)
wa(rect(A_MID, A_ST, *L2), A_MID, A_ST, HM, HT)
wa(rect(F1[0], F1[1], *GS_N), F1[0], F1[1], HT, HM)
wa(rect(F2[0], F2[1], *GS_N), F2[0], F2[1], HM, 0.0)
wa(rect(FA[0], FA[1], *CS_N), FA[0], FA[1], YM, HT)
wa(rect(FB[0], FB[1], *CS_N), FB[0], FB[1], YP, YM)
for poly, y in [(rect(A_SW, A_MID, L1[0], L2[1]), HM), (rect(A_ST, A_TOP, *L2), HT), (rect(A_TURN, A_NE, L1[0], L2[1]), HM),
                (rect(BR_A0, BR_A1, L2[1] - 0.2, N1), HT), (rect(GL_A0, GL_A1, GL_N0, GL_N1), HT), (rect(WK_A0, WK_A1, *WK_N), HT),
                (rect(L3[0], L3[1], CS_N[0], WK_N[1]), HT), (rect(L4[0], L4[1], *CS_N), YM), (rect(LD[0], LD[1], *GS_N), HM)]:
    coll['walkFlat'].append([poly, y])
# parapets / divider / ends (full height: they also stop players at grade walking into the solid ramp body)
coll['lines'].append([line([(A_SW, sum(PNW) / 2), (A_ST, sum(PNW) / 2)]), -0.2, 3.0])
coll['lines'].append([line([(A_TOP, sum(PNW) / 2), (A_NE, sum(PNW) / 2)]), -0.2, 3.0])
coll['lines'].append([line([(A_MID, sum(DV) / 2), (A_TURN, sum(DV) / 2)]), -0.2, HT + GUARD + 0.1])
coll['lines'].append([line([(A_SW, sum(PSE) / 2), (BR_A0 - 0.1, sum(PSE) / 2)]), -0.2, HT + GUARD + 0.1])
coll['lines'].append([line([(BR_A1 + 0.1, sum(PSE) / 2), (A_NE, sum(PSE) / 2)]), -0.2, HT + GUARD + 0.1])
coll['lines'].append([line([(A_SW - 0.12, PNW[0]), (A_SW - 0.12, PSE[1])]), -0.2, HM + GUARD])
coll['lines'].append([line([(A_NE + 0.12, PNW[0]), (A_NE + 0.12, PSE[1])]), -0.2, HM + GUARD])
# solid body under the top landing / ramp leg 2 seen from the entry lane 1 (a 55..59.5): the lane-2 side face
coll['lines'].append([line([(A_ST, L2[0]), (A_TOP, L2[0])]), -0.2, HT])
coll['lines'].append([line([(A_ST, L1[0] + 0.01), (A_ST, L1[1])]), -0.2, 0.05])
# bridge girders / screens
for g in (GA, GB):
    coll['lines'].append([line([((g[0] + g[1]) / 2, N0), ((g[0] + g[1]) / 2, N1 + 0.3)]), 1.9, 6.8])
for (p, q) in GR:
    coll['lines'].append([line([p, q]), HT - 0.3, HT + GUARD + 0.1])
for n in (GS_N[0] - 0.03, GS_N[1] + 0.03):
    coll['lines'].append([line([(F1[0], n), (F2[1], n)]), 0.0, HT + 1.0])
coll['lines'].append([line([(FB[0], CS_N[0]), (L3[0], CS_N[0])]), -6.1, HT + 1.0])
# QA rail pass: the two flights go down INTO the cut, below grade: without a pit the walker stayed at y 0 (floating over the
# flights). Pit = flights + a 1.5 m landing at the platform end (the platform itself is greenline's, not walkable), with
# colliders on its open sides so the player cannot leave it below grade.
PIT_A0 = FB[0] - 1.5
coll['pits'] = [{'poly': rect(PIT_A0, L3[0], CS_N[0], CS_N[1]), 'prof': [[PIT_A0, YP], [FB[0], YP], [FB[1], YM], [L4[0], YM], [FA[0], YM], [FA[1], HT]]}]
coll['lines'].append([line([(PIT_A0 + 0.05, CS_N[0]), (PIT_A0 + 0.05, CS_N[1]), (L3[0], CS_N[1])]), -6.1, HT + 1.0])
coll['lines'].append([line([(PIT_A0, CS_N[0]), (FB[0], CS_N[0])]), -6.1, 0.25])
# columns / piers at grade
for a, n in ((GL_A0 + 0.3, GL_N0 + 0.3), (GL_A1 - 0.3, GL_N0 + 0.3), (GL_A0 + 0.3, GL_N1 - 0.3), (GL_A1 - 0.3, GL_N1 - 0.3), (BR_A0 - 0.2, GL_N0 + 0.3), (BR_A1 + 0.2, GL_N0 + 0.3)):
    coll['circles'].append([G((a, n)), 0.3, 0, HT - 0.3])
for a in frange(WK_A0 + 0.3, WK_A1 - 0.3, 4.5):
    coll['circles'].append([G((a, WK_N[1] - 0.22)), 0.25, 0, HT - 0.3])
os.makedirs(os.path.join(HERE, '../../../src/world/b/columbus/_columbus-garage-footbridge'), exist_ok=True)
json.dump(coll, open(os.path.join(HERE, '../../../src/world/b/columbus/_columbus-garage-footbridge/coll.json'), 'w'), separators=(',', ':'))
json.dump({'deck': [G((BR_A0, N0)), G((BR_A1, N1))], 'top': G((57.5, 218.5)), 'garage': G((58.0, 250.0))}, open(os.path.join(HERE, 'built_footbridge.json'), 'w'))
print('OBJECTS', [(o.name, len(o.data.polygons)) for o in objs])
