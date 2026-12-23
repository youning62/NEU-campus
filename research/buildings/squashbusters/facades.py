"""Badger & Rosen SquashBusters Center (2003, 795 Columbus Ave): every exterior facade as modelled geometry (facade campaign).
Headless, re-runnable, builds the .blend from scratch:
  blender -b --python research/buildings/squashbusters/facades.py
  blender -b assets/blender/columbus/squashbusters.blend --python tools/blender/blend2glb.py -- assets/glb/columbus/squashbusters.glb
Measurements and sources: spec.md (Mapillary 2593308901093698 / 1843198730169160 frontal panoramas of the entrance front,
2219305359013298 / 1765931001300311 / 2355062351947813 / 1388456596694661 curved east side, BPDA BOS-V1V6W-B4ZCE-O387S + 2023 ortho).

Massing: a 19.3 m squash-court hall with a translucent clerestory band on its south and east faces, an L-shaped 14 m wing
wrapping it to the north and west (garage party wall on the NW not built: the garage owns it), and a 12.6 m entrance block
raised on two round columns over a recessed glazed lobby. Silver metal panels (1 m horizontal / 4 m vertical joints, modelled
as proud joint strips), a 2-row curtain band wrapping the SE corner with a stair behind it, 3D fascia lettering
"SquashBusters at Northeastern", a canted blade at the SE top corner, a dark glazed ground band along the curved east side,
rooftop AHUs from the BPDA ortho. North and SW alley faces: no imagery (plain panels, service doors, louvres assumed).
"""
import bpy, math, os, sys
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
sys.path.insert(0, os.path.join(REPO, 'research', 'buildings', 'columbus-716'))
import importlib, bkit; importlib.reload(bkit)
from bkit import Kit, Frame, reset_scene, signed_area

SLUG = 'squashbusters'
OUT = os.path.join(REPO, 'assets', 'blender', 'columbus', SLUG + '.blend')
reset_scene(SLUG)
K = Kit(SLUG)

P = K.mat('metal_panel_silver', '#c2c7ca', 0.45, 0.25)
AL = K.mat('metal_aluminum_white', '#dadcdc', 0.4, 0.3)
DK = K.mat('metal_dark_grey', '#2e3236', 0.5, 0.4)
GL = K.mat('glass_teal', '#5e8a94', 0.12, 0.2)
IN = K.mat('glassLit_lobby_grey', '#3a4650', 0.1, 0.2)
CL = K.mat('glassLit_kalwall_translucent', '#dfe3e1', 0.6)
ROOF = K.mat('roof_membrane_grey', '#6c7174', 0.95)
SOFF = K.mat('concrete_soffit', '#b9b7b1', 0.9)
LOUV = K.mat('metal_louvre_grey', '#8a8f92', 0.5, 0.4)

FULL = [(263.3, 149.4), (272.7, 150.6), (271.8, 162.5), (271.9, 166.9), (272.3, 172.6), (272.9, 178.3), (273.8, 184.7),
        (275.1, 191.4), (276.6, 197.4), (278.6, 204.0), (268.5, 208.2), (259.3, 199.8), (261.5, 197.3), (237.4, 176.4)]
HALL = [(257.0, 163.3), (271.83, 163.3), (271.9, 166.9), (272.3, 172.6), (272.9, 178.3), (273.8, 184.7), (275.1, 191.4), (259.0, 194.2)]
FRONT = [(259.0, 194.2), (275.1, 191.4), (276.6, 197.4), (278.6, 204.0), (268.5, 208.2), (259.3, 199.8), (261.5, 197.3)]
WING = [(263.3, 149.4), (272.7, 150.6), (271.83, 163.3), (257.0, 163.3), (259.0, 194.2), (261.5, 197.3), (237.4, 176.4)]
H_WING, H_HALL, H_FRONT, PARA = 14.0, 19.3, 12.6, 0.55
SOFFIT, BAND = 4.0, 3.4
GLASS0, TRANSOM, GLASS1 = 6.1, 7.5, 10.1
ORIENT = 1 if signed_area(FULL) > 0 else -1


# ------------------------------------------------------------------ helpers (JS makeTools semantics)
def rect(m, F, u0, u1, y0, y1, w=0.0, d=1):
    K.quad(F, m, 'n' if d > 0 else 's', u0, u1, y0, y1, w, w)


def horiz(m, F, u0, u1, y, w0, w1, s):
    if s > 0: K.quad(F, m, 'u', u0, u1, y - 0.001, y, w0, w1)
    else: K.quad(F, m, 'd', u0, u1, y, y + 0.001, w0, w1)


def fbox(m, F, u0, u1, y0, y1, w0, w1):
    K.fbox(F, m, u0, u1, y0, y1, w0, w1, 'nslru' + ('d' if y0 > 0.05 else ''))


def joints(F, u0, u1, y0, y1, holes, dy=1.0, du=4.0):
    """panel joints as proud strips (1 m horizontal, 4 m vertical), broken at openings"""
    hs = [(h[0] - 0.02, h[1] + 0.02, h[2] - 0.02, h[3] + 0.02) for h in holes]
    y = math.floor(y0 / dy) * dy + dy
    while y < y1 - 0.2:
        K.strips(F, P, u0, u1, y - 0.015, y + 0.015, 0.012, hs)
        y += dy
    u = u0 + du
    while u < u1 - 0.5:
        ya = y0
        for (ha, hb, hy0, hy1) in sorted([h for h in hs if h[0] < u < h[1]], key=lambda h: h[2]):
            if hy0 > ya: K.fbox(F, P, u - 0.012, u + 0.012, ya, hy0, 0, 0.012, 'nlr')
            ya = max(ya, hy1)
        if y1 > ya: K.fbox(F, P, u - 0.012, u + 0.012, ya, y1, 0, 0.012, 'nlr')
        u += du


def wall(m, F, u0, u1, y0, y1, holes=(), jt=True):
    """wall plane with openings (u0, u1, y0, y1, recess, fill); reveals in the wall material"""
    holes = list(holes)
    K.wall_holes(F, m, u0, u1, y0, y1, [h[:4] for h in holes])
    for (a, b, ya, yb, r, fill) in holes:
        K.quad(F, m, 'r', a - 0.001, a, ya, yb, -r, 0); K.quad(F, m, 'l', b, b + 0.001, ya, yb, -r, 0)
        K.quad(F, m, 'd', a, b, yb, yb + 0.001, -r, 0)
        if ya > 0.05: K.quad(F, m, 'u', a, b, ya - 0.001, ya, -r, 0)
        if fill == 'louver':
            K.quad(F, DK, 'n', a, b, ya, yb, -r, -r)
            y = ya + 0.08
            while y < yb - 0.05:
                K.fbox(F, LOUV, a, b, y, y + 0.07, -r, -r + 0.08, 'nu'); y += 0.15
        elif fill:
            K.quad(F, fill, 'n', a, b, ya, yb, -r, -r)
    if jt and m == P: joints(F, u0, u1, y0, y1, holes)


def mullions(m, F, u0, u1, y0, y1, w, nV, hYs=(), mw=0.07, md=0.09):
    for i in range(nV + 1):
        u = u0 + (u1 - u0) * i / nV
        fbox(m, F, u - mw / 2, u + mw / 2, y0, y1, w, w + md)
    for y in hYs:
        fbox(m, F, u0, u1, y - mw / 2, y + mw / 2, w, w + md)


def ring(poly):
    out = []
    for i in range(len(poly)):
        a, b = poly[i], poly[(i + 1) % len(poly)]
        F = Frame(b, a); F.s, F.e = a, b
        out.append(F)
    return out


def offset_ring(Pr, offs):
    n = len(Pr); lines = []
    for i in range(n):
        F = Frame(Pr[i], Pr[(i + 1) % n]); d = offs[i] * ORIENT
        lines.append(dict(p=(Pr[i][0] + F.n[0] * d, Pr[i][1] + F.n[1] * d),
                          q=(Pr[(i + 1) % n][0] + F.n[0] * d, Pr[(i + 1) % n][1] + F.n[1] * d), t=F.t))
    out = []
    for i in range(n):
        A, B = lines[i - 1], lines[i]
        cr = A['t'][0] * B['t'][1] - A['t'][1] * B['t'][0]
        if abs(cr) < 0.2 and offs[i - 1] != offs[i]:
            out += [A['q'], B['p']]; continue
        if abs(cr) < 1e-6:
            out.append(B['p']); continue
        w = (B['p'][0] - A['p'][0], B['p'][1] - A['p'][1]); s = (w[0] * B['t'][1] - w[1] * B['t'][0]) / cr
        out.append((A['p'][0] + A['t'][0] * s, A['p'][1] + A['t'][1] * s))
    return out


def cap_ring(poly, h, skip=lambda F: False):
    for F in ring(poly):
        if skip(F): continue
        fbox(AL, F, -0.05, F.len + 0.05, h, h + 0.08, -0.35, 0.05)   # white coping (reads in the aerial)
        rect(P, F, 0, F.len, h - PARA, h, -0.3, -1)                  # parapet inner face


# ------------------------------------------------------------------ roofs
for poly, h in ((WING, H_WING), (HALL, H_HALL), (FRONT, H_FRONT)):
    K.flat(ROOF, poly, h - PARA)

# ------------------------------------------------------------------ 14 m wing (north part + west wing)
def is_nw(F): return abs(F.s[0] - 237.4) < 0.2 and abs(F.e[0] - 263.3) < 0.2


for i, F in enumerate(ring(WING)):
    if i == 0:      # north wall (no imagery): service door, louvre, high strip window
        wall(P, F, 0, F.len, 0, H_WING, [(2.0, 3.8, 0, 2.6, 0.15, DK), (5.0, 7.6, 1.2, 2.8, 0.1, 'louver'), (1.5, 8.0, 10.6, 11.6, 0.15, GL)])
        mullions(AL, F, 1.5, 8.0, 10.6, 11.6, -0.15, 5)
    elif i == 1:    # east wall of the north part (start of the curve): panels over the dark glazed band
        wall(P, F, 0, F.len, BAND, H_WING, [(3.0, 9.5, 4.2, 5.0, 0.15, GL), (6.2, 7.4, 8.6, 9.8, 0.15, GL)])
        mullions(AL, F, 3.0, 9.5, 4.2, 5.0, -0.15, 5, mw=0.05, md=0.06)
        mullions(AL, F, 6.2, 7.4, 8.6, 9.8, -0.15, 1, mw=0.05, md=0.06)
    elif i == 5:    # SW alley wall (no imagery): two service doors, louvres
        wall(P, F, 0, F.len, 0, H_WING, [(4.0, 5.8, 0, 2.6, 0.15, DK), (14.0, 17.0, 0, 3.2, 0.15, DK),
                                         (20.0, 23.0, 6.0, 7.8, 0.1, 'louver'), (8.0, 11.0, 6.0, 7.8, 0.1, 'louver')])
        for (a, b, hh) in ((4.0, 5.8, 2.6), (14.0, 17.0, 3.2)):   # door canopies / frames
            fbox(DK, F, a - 0.15, b + 0.15, hh, hh + 0.12, 0, 0.6)
cap_ring(WING, H_WING, lambda F: is_nw(F) or F.s[0] in (271.83, 257.0, 259.0))

# ------------------------------------------------------------------ dark glazed ground band along the curved east side
EAST = [(272.7, 150.6), (271.8, 162.5), (271.9, 166.9), (272.3, 172.6), (272.9, 178.3), (273.8, 184.7), (275.1, 191.4)]
for i in range(len(EAST) - 1):
    F = Frame(EAST[i + 1], EAST[i])
    rect(IN, F, 0, F.len, 0, BAND, -0.5)
    horiz(P, F, 0, F.len, BAND, -0.5, 0, -1)
    n = max(1, round(F.len / 1.6))
    mullions(DK, F, 0, F.len, 0, BAND, -0.5, n, [2.6], 0.08, 0.08)
    fbox(AL, F, 0, F.len, BAND - 0.04, BAND + 0.12, 0, 0.05)      # band fascia flashing

# ------------------------------------------------------------------ court hall (19.3 m)
U = 0.0
for F in ring(HALL):
    east = F.s[0] >= 271.8 and F.e[0] >= 271.8 and F.s[1] < F.e[1] and F.s[1] >= 163.3
    if east:        # curved east face: panels above the ground band, clerestory band at the top, small square window
        holes = [(0, F.len, 16.8, 18.6, 0.12, CL)]
        mid = U + F.len / 2
        if abs(mid - 14.5) < F.len / 2: holes.append((F.len / 2 - 0.6, F.len / 2 + 0.6, 9.4, 10.6, 0.2, GL))
        wall(P, F, 0, F.len, BAND, H_HALL, holes)
        mullions(AL, F, 0, F.len, 16.8, 18.6, -0.12, max(1, round(F.len / 1.8)), [], 0.06, 0.06)
        U += F.len
    elif F.s[0] == 275.1:   # south face above the entrance block: clerestory band
        wall(P, F, 0, F.len, H_FRONT - PARA, H_HALL, [(0.6, F.len - 0.6, 14.0, 18.6, 0.15, CL)])
        mullions(AL, F, 0.6, F.len - 0.6, 14.0, 18.6, -0.15, round((F.len - 1.2) / 1.8), [16.3], 0.07, 0.07)
    else:           # north + west faces above the 14 m wing
        wall(P, F, 0, F.len, H_WING - PARA, H_HALL, [])
cap_ring(HALL, H_HALL)

# ------------------------------------------------------------------ entrance block (raised box over the recessed lobby)
FR = Frame((268.5, 208.2), (278.6, 204.0))     # entrance front (SSE), a = west end
FE1 = Frame((278.6, 204.0), (276.6, 197.4))    # east side, south part
FE2 = Frame((276.6, 197.4), (275.1, 191.4))    # east side, north part
FW = Frame((259.3, 199.8), (268.5, 208.2))     # alley side
FJ = Frame((261.5, 197.3), (259.3, 199.8))     # short jog
REC_F, REC_E = 2.5, 1.8
wall(P, FR, 0, FR.len, SOFFIT, H_FRONT, [(1.1, 10.75, GLASS0, GLASS1, 0.18, GL), (0.4, 1.0, GLASS0, GLASS1, 0.18, GL),
                                         (0.4, 1.6, 10.6, 12.1, 0.18, GL)])
mullions(AL, FR, 1.1, 10.75, GLASS0, GLASS1, -0.18, 7, [TRANSOM])
mullions(AL, FR, 0.4, 1.0, GLASS0, GLASS1, -0.18, 1, [TRANSOM])
mullions(AL, FR, 0.4, 1.6, 10.6, 12.1, -0.18, 2, [11.35])
# stair behind the west end of the curtain: stringers + treads read through the glass
for (ua, ya, ub, yb) in ((1.15, 6.1, 3.6, 7.9), (3.6, 7.9, 1.15, 9.7), (1.15, 9.7, 1.8, 10.1)):
    n = 10
    for k in range(n):
        u = ua + (ub - ua) * (k + 0.5) / n; y = ya + (yb - ya) * (k + 0.5) / n; hw = abs(ub - ua) / n / 2
        fbox(AL, FR, u - hw - 0.02, u + hw + 0.02, y - 0.05, y + 0.05, -0.6, -0.15)
    L = math.hypot(ub - ua, yb - ya)
    # stringer as a thin slanted plate (tri strip in the facade frame)
    K.poly3(DK, [FR.L(ua, ya - 0.18, -0.2), FR.L(ub, yb - 0.18, -0.2), FR.L(ub, yb - 0.02, -0.2), FR.L(ua, ya - 0.02, -0.2)])
fbox(AL, FR, 0, FR.len, GLASS1 + 0.05, GLASS1 + 0.25, 0, 0.08)
fbox(AL, FR, 0, FR.len, SOFFIT, SOFFIT + 0.18, 0, 0.06)
# fascia lettering: "SquashBusters at Northeastern", dark letters ~0.35 m caps spanning u 1.5-9.4 (photos)
K.text(FR, DK, 'SquashBusters at Northeastern', 5.45, 4.95, 0.35, d=0.03, w=0.0, width=7.9)
# east side: curtain band wraps the corner, then panels; overhanging top slab
wall(P, FE1, 0, FE1.len, SOFFIT, H_FRONT, [(0.0, 5.6, GLASS0, GLASS1, 0.18, GL)])
mullions(AL, FE1, 0.0, 5.6, GLASS0, GLASS1, -0.18, 4, [TRANSOM])
fbox(AL, FE1, 0, FE1.len, SOFFIT, SOFFIT + 0.18, 0, 0.06)
wall(P, FE2, 0, FE2.len, SOFFIT, H_FRONT, [])
fbox(AL, FE2, 0, FE2.len, SOFFIT, SOFFIT + 0.18, 0, 0.06)
fbox(AL, FE1, -0.6, FE1.len, H_FRONT - 0.05, H_FRONT + 0.25, 0, 0.7)
# alley sides (no imagery): full height, service door
wall(P, FW, 0, FW.len - REC_F * 1.1, 0, H_FRONT, [(3.0, 4.8, 0, 2.6, 0.15, DK)])
wall(P, FW, FW.len - REC_F * 1.1, FW.len, SOFFIT, H_FRONT, [])
wall(P, FJ, 0, FJ.len, 0, H_FRONT, [])
cap_ring(FRONT, H_FRONT, lambda F: F.s[0] == 259.0)

# recessed ground floor: lobby glazing with mullions + entrance doors
G = offset_ring(FULL, [0, 0, 0, 0, 0, 0, 0, REC_E, REC_E, REC_F, 0, 0, 0, 0])
lobby = G[8:12]
for i in range(len(lobby) - 1):
    F = Frame(lobby[i + 1], lobby[i])
    rect(IN, F, 0, F.len, 0, SOFFIT, 0)
    n = max(1, round(F.len / 1.5))
    mullions(DK, F, 0, F.len, 0, SOFFIT, 0, n, [2.7], 0.08, 0.08)
F = Frame(lobby[-1], lobby[-2]); uc = F.len * 0.55
fbox(DK, F, uc - 1.0, uc + 1.0, 2.45, 2.7, 0, 0.14)
for u in (uc - 1.0, uc, uc + 1.0): fbox(DK, F, u - 0.06, u + 0.06, 0, 2.45, 0, 0.14)
for s in (-1, 1):
    fbox(DK, F, uc + s * 0.5 - 0.45, uc + s * 0.5 + 0.45, 0, 0.25, 0, 0.1)
    fbox(AL, F, uc + s * 0.14 - 0.025, uc + s * 0.14 + 0.025, 0.8, 1.6, 0.12, 0.18)
# soffit over the recess
outer = [(268.5, 208.2), (278.6, 204.0), (276.6, 197.4), (275.1, 191.4)]
K.flat(SOFF, list(lobby) + outer, SOFFIT, up=False)
# round columns under the front edge + SE corner, corner mast, canted blade
for u in (2.1, 8.6):
    p = FR.L(u, 0, -0.45); K.cyl(AL, p[0], p[2], 0.22, 0, SOFFIT, seg=14, top=False)
p = FE1.L(1.0, 0, -0.45); K.cyl(AL, p[0], p[2], 0.22, 0, SOFFIT, seg=14, top=False)
p = FR.L(FR.len - 0.1, 0, 0.1); K.box(AL, p[0], p[2], 0.22, 0.22, SOFFIT, H_FRONT + 1.0, ang=math.atan2(FR.t[1], FR.t[0]))
c = FR.L(FR.len, H_FRONT, 0); d = FE1.n; a = 0.6
o = (c[0] - FR.t[0] * 0.65, c[1] - 0.2, c[2] - FR.t[1] * 0.65)
X = (math.cos(a) * d[0], math.sin(a), math.cos(a) * d[1]); Yv = (-math.sin(a) * d[0], math.cos(a), -math.sin(a) * d[1]); Z = (-d[1], 0, d[0])
K.obox(AL, o, X, Yv, Z, 0, 2.6, -0.15, 0.15, -0.65, 0.65)

# ------------------------------------------------------------------ rooftop equipment (BPDA ortho): 3 AHUs on the west wing
t, nrm, o2 = (0.69, -0.72), (0.72, 0.69), (237.4, 176.4)
ang = math.atan2(nrm[1], nrm[0])   # box long side along nrm (JS rotY = atan2(-nz, nx))
for along in (4.4, 9.2, 13.8):
    x, z = o2[0] + t[0] * along + nrm[0] * 5.2, o2[1] + t[1] * along + nrm[1] * 5.2
    y0 = H_WING - PARA
    K.box(AL, x, z, 7.2, 2.9, y0, y0 + 2.3, ang=ang)
    K.box(AL, x, z, 7.4, 3.1, y0 + 2.3, y0 + 2.42, ang=ang)
    for s in (-1.8, 1.8): K.cyl(DK, x + nrm[0] * s, z + nrm[1] * s, 0.6, y0 + 2.42, y0 + 2.72, seg=12)
K.box(AL, 260.6, 153.6, 1.2, 1.6, H_WING - PARA, H_WING - PARA + 1.0, ang=-0.75)
for (x, z) in ((264.5, 172), (266.5, 182), (263.0, 188)):
    K.box(AL, x, z, 0.6, 0.6, H_HALL - PARA, H_HALL - PARA + 0.5)

rep = K.flush()
print('MATERIALS', rep, 'TRIS', sum(rep.values()))
bpy.ops.wm.save_as_mainfile(filepath=OUT)
print('SAVED', OUT)
