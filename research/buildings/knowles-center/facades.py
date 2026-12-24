# Asa S. Knowles Center (NEU School of Law, 416 Huntington Ave) - facade geometry, headless Blender.
# usage (repo root): blender -b --python research/buildings/knowles-center/facades.py
#   -> assets/blender/westvillage/knowles-center.blend (then tools/blender/blend2glb.py -> assets/glb/westvillage/knowles-center.glb)
# Spec + measurements: research/buildings/knowles-center/spec.md. All facade elements are geometry (no image textures):
# full-height glazed-brick piers, window strips recessed 0.38 m with granite base, glass / light spandrel panels and
# frame bars, 3 m top band, parapet + metal coping, curtain-wall entrance bay with raised lettering and seal ring,
# limestone portal on Forsyth, granite landings / steps / ramp, railings, penthouse and exhaust stack.
import bpy, sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit
from bkit import Acc, Fr, mat, prism, ring, wbox, cyl, offset, G, parapet_inner, text, annulus
from mathutils import Vector

SLUG = 'knowles-center'
OUT = 'assets/blender/westvillage/knowles-center.blend'
random.seed(416)
bkit.reset_scene(SLUG)


def font(path):
    try: return bpy.data.fonts.load(path)
    except Exception: return None
SANS = font('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf')
SERIF = font('/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf')

M = dict(
    brick=mat('brick_glazed_grey', '#d6d5d0', 0.75),            # light grey mottled glazed brick (piers, bands)
    trim=mat('limestone_trim', '#d6d5cf', 0.8),                  # portal, white curtain-bay frames/bands, coping, seal
    granite=mat('granite_grey', '#8a8780', 0.7),                 # strip base panels, steps, landings, plinths
    panel=mat('panel_light_spandrel', '#aeb7bf', 0.6),           # light (shaded / frosted) strip panels
    frame=mat('metal_frame_dark', '#3a3e43', 0.5, 0.4),          # window frames, door frames, railings, letters
    glass=mat('glass_kc_vision', '#1f262c', 0.12, 0.3, night={'day': ['#8aa0b4', 0.05], 'night': ['#8aa0b4', 0.0]}),
    lit=mat('glassLit_kc_vision', '#1f262c', 0.12, 0.3, night={'day': ['#ffd59c', 0.0], 'night': ['#ffd59c', 1.0]}),
    bay=mat('glassLit_kc_curtain', '#6d8fae', 0.08, 0.15, night={'day': ['#ffd59c', 0.0], 'night': ['#ffd59c', 0.7]}),
    gf=mat('glassLit_kc_groundfloor', '#4b5a65', 0.1, 0.2,      # ground-floor lites: clear glass, interior lit (f1_0)
           night={'day': ['#c9d3da', 0.12], 'night': ['#ffd59c', 1.0]}),
    roof=mat('roof_membrane_grey', '#6f7173', 0.95),
    mech=mat('metal_mech_grey', '#8d9194', 0.6, 0.3),
    lamp=mat('lamp_kc', '#fff1d0', 0.4, night={'day': ['#ffe2a8', 0.05], 'night': ['#ffe2a8', 2.2]}),
)
A = Acc()

# ------------------------------------------------------------------ measured constants (spec.md)
Y_HEAD, ROOF, TOP, SILL, R = 16.8, 19.2, 19.8, 0.6, 0.38
BANDS_N = [(SILL, 3.2, 'g'), (3.2, 4.9, 'p'), (4.9, 7.0, 'g'), (7.0, 9.1, 'p'), (9.1, 11.1, 'g'), (11.1, 13.3, 'p'), (13.3, 15.35, 'g'), (15.35, Y_HEAD, 't')]
BANDS = [(SILL, 2.8, 'g'), (2.8, 4.9, 'p'), (4.9, 7.0, 'g'), (7.0, 9.1, 'p'), (9.1, 11.1, 'g'), (11.1, 13.3, 'p'), (13.3, 15.35, 'g'), (15.35, Y_HEAD, 't')]
CORNER, WIN, FLANK = 1.11, 0.91, 1.11
SW_, SE_, NE_, NW_ = (-148.4, 87.6), (-113.9, 69.2), (-126.8, 43.8), (-161.0, 62.3)
FP = [SW_, SE_, NE_, NW_]
PENT = [(-154.2, 68.2), (-127.0, 53.7), (-120.5, 65.9), (-147.8, 80.4)]; PENT_TOP = 22.6


def strip(F, u0, u1, skip=0.0, bands=BANDS):
    """one recessed window strip between piers: granite base, glass / light panels, frame bars"""
    if skip <= 0:
        F.box(M['granite'], u0, u1, 0, SILL, -R, -R + 0.08, 'uf')
    for (y0, y1, k) in bands:
        if y1 <= skip: continue
        ya = max(y0, skip)
        if k == 'p': F.quad(M['panel'], u0, u1, ya, y1, -R + 0.02)
        elif k == 'G':   # ground-floor lite: clear lit glass + transom at 2.75
            F.quad(M['gf'], u0, u1, ya, y1, -R); F.box(M['frame'], u0, u1, 2.72, 2.78, -R, -R + 0.05, 'udf')
        else: F.quad(M['lit'] if random.random() < (0.5 if k == 't' else 0.38) else M['glass'], u0, u1, ya, y1, -R)
        if y0 >= skip: F.box(M['frame'], u0, u1, y0 - 0.03, y0 + 0.03, -R, -R + 0.05, 'udf')
    F.box(M['frame'], u0, u1, Y_HEAD - 0.05, Y_HEAD, -R, -R + 0.05, 'df')
    F.box(M['frame'], u0, u0 + 0.05, max(SILL, skip), Y_HEAD, -R, -R + 0.05, 'fr')
    F.box(M['frame'], u1 - 0.05, u1, max(SILL, skip), Y_HEAD, -R, -R + 0.05, 'fl')
    # a slim centre mullion in the vision lites (f1_0, f2_0): zones A/B only (to the floor-3 head, 11.1 m); above,
    # the strip reads as inset glass / panel with its frame bars (detail by height)
    F.box(M['frame'], (u0 + u1) / 2 - 0.02, (u0 + u1) / 2 + 0.02, max(SILL, skip), 11.1, -R, -R + 0.04, 'flr')


def pier_facade(F, centres, gaps=(), skip=lambda c: 0.0, bands=BANDS):
    holes = [(c - WIN / 2, c + WIN / 2, 0.0, Y_HEAD) for c in centres] + [(a, b, 0.0, Y_HEAD) for (a, b, *_) in gaps]
    # reveals only for the strips (bays do their own)
    if not gaps:
        F.wall(M['brick'], 0, F.len, 0, TOP, holes=holes, reveal=M['brick'], rdepth=R)
    else:
        F.wall(M['brick'], 0, F.len, 0, TOP, holes=holes, reveal=None, rdepth=0.0001)
        for c in centres:   # strip reveals
            a, b = c - WIN / 2, c + WIN / 2
            F.side(M['brick'], a, 0, Y_HEAD, -R, 0, +1); F.side(M['brick'], b, 0, Y_HEAD, -R, 0, -1)
            F.flat(M['brick'], a, b, Y_HEAD, -R, 0, -1)
    for c in centres: strip(F, c - WIN / 2, c + WIN / 2, skip(c), bands)


def run(u_start, n, pier):
    return [u_start + WIN / 2 + k * (WIN + pier) for k in range(n)]


def rail(F, u0, u1, w, y0, y1, post=1.5):
    n = max(1, round((u1 - u0) / post))
    for i in range(n + 1):
        u = u0 + (u1 - u0) * i / n; y = y0 + (y1 - y0) * i / n
        F.box(M['frame'], u - 0.025, u + 0.025, y, y + 0.95, w - 0.025, w + 0.025, 'flrb')
    for i in range(n):
        ua, ub = u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n
        ya, yb = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n
        P = F.P
        for hh in (0.95, 0.5):
            A.face(M['frame'], [P(ua, ya + hh, w + 0.025), P(ub, yb + hh, w + 0.025), P(ub, yb + hh + 0.05, w + 0.025), P(ua, ya + hh + 0.05, w + 0.025)], F.n)
            A.face(M['frame'], [P(ua, ya + hh + 0.05, w - 0.025), P(ub, yb + hh + 0.05, w - 0.025), P(ub, yb + hh + 0.05, w + 0.025), P(ua, ya + hh + 0.05, w + 0.025)], Vector((0, 0, 1)))
            A.face(M['frame'], [P(ua, ya + hh, w - 0.025), P(ub, yb + hh, w - 0.025), P(ub, yb + hh + 0.05, w - 0.025), P(ua, ya + hh + 0.05, w - 0.025)], -F.n)


def steps(F, u0, u1, LD, H, n, tread=0.35):
    F.box(M['granite'], u0, u1, 0, H, 0, LD, 'uflr')
    for s in range(n):
        h = H - (s + 1) * H / (n + 1); w0 = LD + s * tread
        F.box(M['granite'], u0, u1, 0, h, w0, w0 + tread, 'uflr')


# ================================================================== N - Huntington Ave (main)
F = Fr(A, NE_, NW_); L = F.len
GW = 5.97; gu0 = (L - GW) / 2; gu1 = gu0 + GW
pier = (gu0 - CORNER - FLANK - 8 * WIN) / 7
left = run(CORNER, 8, pier); right = [L - c for c in left]
pier_facade(F, left + right, gaps=[(gu0, gu1)], bands=BANDS_N)
cu0, cu1, wc, ws = gu0 + 1.1, gu1 - 1.1, -0.12, -0.55
# bay reveals
F.side(M['brick'], gu0, 0, Y_HEAD, ws, 0, +1); F.side(M['brick'], gu1, 0, Y_HEAD, ws, 0, -1); F.flat(M['brick'], gu0, gu1, Y_HEAD, ws, 0, -1)
lvl = [0.6, 2.95, 3.6, 4.3, 5.0, 6.4, 7.3, 7.85, 9.0, 10.3, 11.5, 12.1, 13.0, 14.4, 15.6, 16.3, Y_HEAD]
for (a, b) in [(gu0, cu0), (cu1, gu1)]:            # recessed side lights
    F.quad(M['bay'], a, b, 0.6, Y_HEAD, ws)
    for y in lvl: F.box(M['trim'], a, b, y - 0.03, y + 0.03, ws, ws + 0.06, 'udf')
    F.box(M['trim'], a, a + 0.06, 0.6, Y_HEAD, ws, ws + 0.06, 'flr'); F.box(M['trim'], b - 0.06, b, 0.6, Y_HEAD, ws, ws + 0.06, 'flr')
F.box(M['granite'], gu0, gu1, 0, 0.6, ws, ws + 0.05, 'uf')
# projecting centre section: glass between white floor bands, white side frames, light mullion grid
bands = [(3.6, 4.3), (7.3, 7.85), (11.5, 12.1), (15.6, 16.3)]
yb = 0.6
for (y0, y1) in bands + [(Y_HEAD, Y_HEAD)]:
    if y0 > yb: F.quad(M['bay'], cu0, cu1, yb, y0, wc)
    if y1 > y0: F.box(M['trim'], cu0 - 0.08, cu1 + 0.08, y0, y1, wc, wc + 0.18, 'udflr')
    yb = y1
F.box(M['trim'], cu0 - 0.12, cu0, 0.6, Y_HEAD, ws, wc + 0.18, 'flr'); F.box(M['trim'], cu1, cu1 + 0.12, 0.6, Y_HEAD, ws, wc + 0.18, 'flr')
DT = 2.95
for k in (1, 2, 3):
    u = cu0 + (cu1 - cu0) * k / 4; F.box(M['trim'], u - 0.05, u + 0.05, DT, Y_HEAD, wc, wc + 0.1, 'flr')
for y in [DT, 5.0, 6.4, 9.0, 10.3, 13.0, 14.4]: F.box(M['trim'], cu0, cu1, y - 0.045, y + 0.045, wc, wc + 0.09, 'udf')
for u in (gu0, gu1): F.box(M['trim'], u - 0.07, u + 0.07, 0.6, Y_HEAD, ws, 0.16, 'udflr')       # light fins framing the bay
cm = (cu0 + cu1) / 2
for u in [cu0 + 0.05, cm - 0.9, cm, cm + 0.9, cu1 - 0.05]: F.box(M['frame'], u - 0.05, u + 0.05, 0.6, DT, wc, wc + 0.08, 'flr')
F.box(M['frame'], cm - 0.9, cm + 0.9, 2.45, 2.52, wc, wc + 0.08, 'udf')
for u in (cm - 0.12, cm + 0.12): F.box(M['frame'], u - 0.02, u + 0.02, 1.3, 1.9, wc + 0.08, wc + 0.13, 'flr')   # pulls
# seal ring between the sign bands + pen/column, lettering on the white bands (raised, dark)
annulus(A, M['trim'], F, cm, 5.95, 0.85, 0.95, wc, 28, 0.03)
annulus(A, M['trim'], F, cm, 5.95, 0.55, 0.6, wc, 20, 0.03)
F.box(M['trim'], cm - 0.06, cm + 0.06, 5.35, 6.55, wc, wc + 0.03, 'f')
text(A, M['frame'], F, 'ASA S. KNOWLES CENTER', cm, 7.43, 0.28, wc + 0.18, 0.02, font=SANS)
text(A, M['frame'], F, 'NORTHEASTERN UNIVERSITY', cm, 4.07, 0.15, wc + 0.18, 0.02, font=SANS)
text(A, M['frame'], F, 'SCHOOL OF LAW', cm, 3.68, 0.3, wc + 0.18, 0.02, font=SANS)
# landing + 3 steps, ADA ramp along the facade to the east, black railings, wall lights
lw0, lw1, LD, H = gu0 - 0.6, gu1 + 0.6, 2.6, 0.6
F.box(M['granite'], lw0, lw1, 0, H, 0, LD, 'uflr')
for s in range(3):
    h = H - (s + 1) * 0.15; w0 = LD + s * 0.35
    F.box(M['granite'], cu0 - 0.5, cu1 + 0.5, 0, h, w0, w0 + 0.35, 'uflr')
r0 = lw0 - 7.4
P = F.P
A.face(M['granite'], [P(r0, 0, 0.6), P(lw0, H, 0.6), P(lw0, H, 2.0), P(r0, 0, 2.0)], Vector((0, 0, 1)))   # ramp slab
A.face(M['granite'], [P(r0, 0, 2.0), P(lw0, 0, 2.0), P(lw0, H, 2.0)], F.n)
for w in (2.05, 0.6): rail(F, r0, lw0, w, 0, H)
rail(F, lw0, cu0 - 0.5, LD, H, H); rail(F, cu1 + 0.5, lw1, LD, H, H)
for u in (gu0 - 0.5, gu1 + 0.5):
    F.box(M['frame'], u - 0.11, u + 0.11, 2.62, 2.98, 0, 0.16, 'udflr'); F.box(M['lamp'], u - 0.09, u + 0.09, 2.6, 2.62, 0.01, 0.15, 'd')

# ================================================================== E - Forsyth St (Gryzmish Hall entrance)
F = Fr(A, SE_, NE_); L = F.len
pier = (L - 2 * CORNER - 14 * WIN) / 13
cs = run(CORNER, 14, pier)
c = cs[6]; EW, DH, PH = 1.2, 4.2, 5.6          # entrance half-width, opening head, sign panel top (f1_0)
BANDS_E = [(SILL, 3.9, 'G'), (3.9, 4.9, 'p')] + BANDS[2:]
holes = [(cc - WIN / 2, cc + WIN / 2, 0.0, Y_HEAD) for cc in cs if cc != c]
holes += [(c - WIN / 2, c + WIN / 2, PH, Y_HEAD), (c - EW, c + EW, 0.0, DH)]
F.wall(M['brick'], 0, L, 0, TOP, holes=holes, reveal=M['brick'], rdepth=R)
for cc in cs:
    if cc == c: strip(F, c - WIN / 2, c + WIN / 2, skip=PH)
    else: strip(F, cc - WIN / 2, cc + WIN / 2, bands=BANDS_E)
# recessed glazed entrance: light stone jamb liners, door pair + sidelights + transom, lit glass
for (a_, b_) in [(c - EW, c - EW + 0.12), (c + EW - 0.12, c + EW)]: F.box(M['trim'], a_, b_, 0.0, DH, -R, 0.0, 'flr')
F.box(M['trim'], c - EW, c + EW, DH - 0.12, DH, -R, 0.0, 'df')
F.box(M['granite'], c - EW, c + EW, 0, SILL, -R, 0.0, 'uf')
F.window(c - EW + 0.12, c + EW - 0.12, SILL, DH - 0.12, R, M['frame'], M['gf'], vpos=[c - 0.9, c, c + 0.9], hpos=[2.85],
         fw=0.07, mw=0.07, fd=0.08)
for u in (c - 0.12, c + 0.12): F.box(M['frame'], u - 0.02, u + 0.02, 1.4, 2.1, -R + 0.08, -R + 0.13, 'flr')   # pulls
# flush limestone sign panel over the entrance (DH..PH), lettering
F.box(M['trim'], c - EW - 0.05, c + EW + 0.05, DH, PH, 0.0, 0.04, 'udflr')
text(A, M['frame'], F, 'ETHEL & REUBEN', c, 5.05, 0.17, 0.04, 0.015, font=SERIF)
text(A, M['frame'], F, 'GRYZMISH HALL', c, 4.7, 0.22, 0.04, 0.015, font=SERIF)
F.box(M['lamp'], c - 0.15, c + 0.15, DH - 0.14, DH - 0.12, -R + 0.1, -0.05, 'd')
s0, s1 = c - 5.5, c + 5.5
F.box(M['granite'], s0, s1, 0, 0.6, 0, 2.0, 'uflr')
for s in range(3):
    h = 0.6 - (s + 1) * 0.15; w0 = 2.0 + s * 0.36
    F.box(M['granite'], s0, s1, 0, h, w0, w0 + 0.36, 'uflr')
for u in (s0 - 0.1, s1 + 0.1):
    F.box(M['frame'], u - 0.03, u + 0.03, 0.6 + 0.95, 0.6 + 1.0, 0, 3.1, 'udflr')
    for w in (0.3, 1.6, 3.0): F.box(M['frame'], u - 0.025, u + 0.025, 0.0 if w > 2 else 0.6, 1.6, w - 0.025, w + 0.025, 'flr')

# ================================================================== S - courtyard side (Esri oblique only: UNVERIFIED detail)
F = Fr(A, SW_, SE_); L = F.len
gu0 = (L - GW) / 2; gu1 = gu0 + GW
pier = (gu0 - CORNER - FLANK - 8 * WIN) / 7
left = run(CORNER, 8, pier); right = [L - c for c in left]
pier_facade(F, left + right, gaps=[(gu0, gu1)])
F.side(M['brick'], gu0, 0, Y_HEAD, -0.4, 0, +1); F.side(M['brick'], gu1, 0, Y_HEAD, -0.4, 0, -1); F.flat(M['brick'], gu0, gu1, Y_HEAD, -0.4, 0, -1)
fl = [0, 4.0, 7.6, 11.8, 15.8, Y_HEAD]; nm = 4; mw = GW / nm
for i in range(len(fl) - 1):
    for k in range(nm):
        F.quad(M['lit'] if random.random() < 0.4 else M['glass'], gu0 + k * mw, gu0 + (k + 1) * mw, fl[i], fl[i + 1], -0.4)
for y in fl[1:-1]: F.box(M['frame'], gu0, gu1, y - 0.05, y + 0.05, -0.4, -0.32, 'udf')
for k in range(nm + 1): F.box(M['frame'], gu0 + k * mw - 0.04, gu0 + k * mw + 0.04, 0, Y_HEAD, -0.4, -0.3, 'flr')
# low vestibule (BPDA 4.4 m level south of the bay): brick sides, glazed front, flat roof
vu0, vu1, VD, VH = gu0 + 0.2, gu1 - 0.2, 4.2, 4.4
F.box(M['brick'], vu0, vu0 + 0.3, 0, VH, 0, VD, 'luf'); F.box(M['brick'], vu1 - 0.3, vu1, 0, VH, 0, VD, 'ruf')
pa, pb = F.P(vu0, 0, VD), F.P(vu1, 0, VD)
Fv = Fr(A, (pa.x, -pa.y), (pb.x, -pb.y))
Fv.wall(M['brick'], 0.3, Fv.len - 0.3, 0, VH, holes=[(0.5, Fv.len - 0.5, 0.0, 3.2)], reveal=M['brick'], rdepth=0.15)
Fv.window(0.5, Fv.len - 0.5, 0.0, 3.2, 0.15, M['frame'], M['lit'], vpos=[0.5 + (Fv.len - 1.0) * k / 4 for k in (1, 2, 3)], hpos=[2.5])
Fv.box(M['trim'], -0.05, Fv.len + 0.05, VH, VH + 0.1, -VD, 0.05, 'uflr')
A.face(M['roof'], [F.P(vu0, VH + 0.1, 0), F.P(vu1, VH + 0.1, 0), F.P(vu1, VH + 0.1, VD), F.P(vu0, VH + 0.1, VD)], Vector((0, 0, 1)))
Fv.box(M['lamp'], Fv.len / 2 - 0.15, Fv.len / 2 + 0.15, 3.35, 3.4, 0, 0.3, 'd')

# ================================================================== W - towards Stearns Center
F = Fr(A, NW_, SW_); L = F.len
pier = (L - 2 * CORNER - 14 * WIN) / 13
pier_facade(F, run(CORNER, 14, pier))

# ================================================================== parapet, coping, roof, penthouse, stack
parapet_inner(A, M['brick'], FP, 0.3, ROOF, TOP)
ring(A, M['trim'], FP, TOP, TOP + 0.08, out=0.04, inn=0.34)
prism(A, M['roof'], [tuple(p) for p in offset(FP, -0.3)], ROOF, ROOF, sides=False)
prism(A, M['mech'], PENT, ROOF, PENT_TOP, top=False)
prism(A, M['roof'], PENT, PENT_TOP, PENT_TOP, sides=False)
ring(A, M['mech'], PENT, PENT_TOP - 0.15, PENT_TOP + 0.05, out=0.05, inn=0.05)
# vertical seams on the penthouse panels (every ~1.5 m)
for k in range(4):
    a, b = PENT[k], PENT[(k + 1) % 4]
    Fp = Fr(A, a, b)
    if Fp.n.dot(G(((PENT[0][0] + PENT[2][0]) / 2, (PENT[0][1] + PENT[2][1]) / 2)) - Fp.a) > 0: Fp = Fr(A, b, a)
    nn = int(Fp.len / 1.5)
    for j in range(1, nn): Fp.box(M['mech'], j * Fp.len / nn - 0.03, j * Fp.len / nn + 0.03, ROOF, PENT_TOP - 0.15, 0, 0.04, 'flr')
cyl(A, M['mech'], -139.6, 62.9, 0.8, PENT_TOP, PENT_TOP + 1.3, 16)
cyl(A, M['mech'], -139.6, 62.9, 0.55, PENT_TOP + 1.3, PENT_TOP + 1.6, 16)
for (x, z, w, d, h, y0) in [(-134.7, 70.2, 2.2, 1.8, 1.1, PENT_TOP), (-129.0, 62.0, 1.4, 1.4, 0.6, PENT_TOP), (-145.0, 72.5, 1.2, 1.2, 0.5, PENT_TOP),
                            (-118.8, 59.0, 0.9, 0.9, 0.7, ROOF), (-155.5, 76.0, 0.9, 0.9, 0.7, ROOF)]:
    wbox(A, M['mech'], x, z, w, d, y0, y0 + h, rot=math.radians(28.0), faces='ubflr')

bkit.bake(A, SLUG, 'knowles_export')
bkit.save(OUT)
