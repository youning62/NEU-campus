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
GL = K.mat('glass_teal', '#4f7779', 0.12, 0.2)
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


# ------------------------------------------------------------------ round 2 (lead review): sloped tops, east glazed volume, hall sweep
def lerp_poly(pts, u):
    """piecewise-linear profile [(u, y), ...] evaluated at u (clamped)"""
    if u <= pts[0][0]: return pts[0][1]
    for (u0, y0), (u1, y1) in zip(pts, pts[1:]):
        if u <= u1: return y0 + (y1 - y0) * (u - u0) / (u1 - u0)
    return pts[-1][1]


def wall_sloped(m, F, u0, u1, y0, prof, holes=(), jt=True):
    """wall from y0 up to a sloped top line prof [(u, y)] (u in this frame), with openings (u0, u1, y0, y1, recess, fill)
    below the top line; sliced vertically at profile knots and opening edges"""
    holes = list(holes)
    cuts = sorted({u0, u1, *[k[0] for k in prof if u0 < k[0] < u1], *[h[0] for h in holes if u0 < h[0] < u1], *[h[1] for h in holes if u0 < h[1] < u1]})
    for ua, ub in zip(cuts, cuts[1:]):
        ta, tb = lerp_poly(prof, ua), lerp_poly(prof, ub)
        cov = sorted([h for h in holes if h[0] <= ua + 1e-6 and h[1] >= ub - 1e-6], key=lambda h: h[2])
        y = y0
        for h in cov:
            if h[2] > y: K.quad(F, m, 'n', ua, ub, y, h[2], 0, 0)
            y = max(y, h[3])
        if min(ta, tb) > y:
            K.poly3(m, [F.L(ua, y, 0), F.L(ub, y, 0), F.L(ub, tb, 0), F.L(ua, ta, 0)], (F.n[0], 0, F.n[1]))
    for (a, b, ya, yb, r, fill) in holes:
        K.quad(F, m, 'r', a - 0.001, a, ya, yb, -r, 0); K.quad(F, m, 'l', b, b + 0.001, ya, yb, -r, 0)
        K.quad(F, m, 'd', a, b, yb, yb + 0.001, -r, 0)
        if ya > 0.05: K.quad(F, m, 'u', a, b, ya - 0.001, ya, -r, 0)
        if fill: K.quad(F, fill, 'n', a, b, ya, yb, -r, -r)
    if jt and m == P:   # 1 m joints up to the lowest point of the top line
        joints(F, u0, u1, y0, min(lerp_poly(prof, u) for u in (u0, u1, *[k[0] for k in prof if u0 < k[0] < u1])), holes)


def coping_sloped(F, u0, u1, prof, inner=True):
    """white coping (8 cm, 0.35 inward / 5 cm proud) and parapet inner face along a sloped top line"""
    cuts = sorted({u0, u1, *[k[0] for k in prof if u0 < k[0] < u1]})
    for ua, ub in zip(cuts, cuts[1:]):
        ta, tb = lerp_poly(prof, ua), lerp_poly(prof, ub)
        K.poly3(AL, [F.L(ua, ta, 0.05), F.L(ub, tb, 0.05), F.L(ub, tb + 0.08, 0.05), F.L(ua, ta + 0.08, 0.05)], (F.n[0], 0, F.n[1]))
        K.poly3(AL, [F.L(ua, ta + 0.08, 0.05), F.L(ub, tb + 0.08, 0.05), F.L(ub, tb + 0.08, -0.35), F.L(ua, ta + 0.08, -0.35)], (0, 1, 0))
        if inner:
            K.poly3(P, [F.L(ua, ta - PARA, -0.3), F.L(ub, tb - PARA, -0.3), F.L(ub, tb, -0.3), F.L(ua, ta, -0.3)], (-F.n[0], 0, -F.n[1]))


def clip_half(poly, f):
    """Sutherland-Hodgman: keep f(p) >= 0"""
    out = []
    for i in range(len(poly)):
        A, B = poly[i], poly[(i + 1) % len(poly)]
        fa, fb = f(A), f(B)
        if fa >= 0: out.append(A)
        if (fa >= 0) != (fb >= 0):
            k = fa / (fa - fb); out.append((A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k))
    return out


def deck(poly, ufun, knots, yfun):
    """roof deck over poly whose height is piecewise linear in ufun(p): split at knots, each piece planar"""
    bounds = [-1e9] + list(knots) + [1e9]
    for ua, ub in zip(bounds, bounds[1:]):
        piece = clip_half(clip_half(poly, lambda p: ufun(p) - ua), lambda p: ub - ufun(p))
        if len(piece) >= 3:
            K.poly3(ROOF, [(x, yfun(ufun((x, z))), z) for x, z in piece], (0, 1, 0))


# --- measured profiles (pose-solved Mapillary 2593308901093698 / 2219305359013298, see spec.md round 2)
FR = Frame((268.5, 208.2), (278.6, 204.0))     # entrance front (SSE), a = west end
FE1 = Frame((278.6, 204.0), (276.6, 197.4))    # east side, south part (a = SE corner)
FE2 = Frame((276.6, 197.4), (275.1, 191.4))    # east side, north part
FW = Frame((259.3, 199.8), (268.5, 208.2))     # alley side
FJ = Frame((261.5, 197.3), (259.3, 199.8))     # short jog
REC_F, REC_E = 2.5, 1.8
FRONT_TOP = [(0.0, 12.56), (2.07, 12.13), (5.07, 11.26), (7.61, 10.36), (10.94, 10.3)]   # front face top line (u along FR)
H_FW, H_FE = 12.56, 10.3
def u_fr(p): return (p[0] - FR.a[0]) * FR.t[0] + (p[1] - FR.a[1]) * FR.t[1]
# hall: east wall top profile vs z, back-projected from Mapillary 2219305359013298 (GPS pose) on the east wall plane:
# 19.3 in the north, falling to a low point ~7.6 near z 179, low to z 184.5, then a white SE box rising to ~18.2 at the corner.
# The roof behind slopes down to it over a 6 m strip (Esri: the hall roof reads continuous).
EAST_PROF = [(163.3, 19.3), (165.0, 19.3), (179.0, 7.6), (184.5, 7.6), (187.5, 15.5), (191.4, 18.2)]
def h_east(z): return lerp_poly(EAST_PROF, z)
EAST_H = [(271.83, 163.3), (271.9, 166.9), (272.3, 172.6), (272.9, 178.3), (273.8, 184.7), (275.1, 191.4)]
def x_on_east(z):
    for (x0, z0), (x1, z1) in zip(EAST_H, EAST_H[1:]):
        if z <= z1: return x0 + (x1 - x0) * (z - z0) / (z1 - z0)
    return EAST_H[-1][0]
ZS = sorted({163.3, 191.4, *[p_[1] for p_ in EAST_H], *[k[0] for k in EAST_PROF], *[163.3 + 1.0 * k for k in range(1, 28)]})
ZS = [z for z in ZS if 163.3 <= z <= 191.4]
EAST_PTS = [(x_on_east(z), z) for z in ZS]       # fine east curve, north -> south
VALLEY_W = 6.0
INNER = [(x - VALLEY_W, z) for x, z in EAST_PTS]
SE = (275.1, 191.4)
GL_EAST = (0.4, 8.9)                             # east glazed volume along the east side, metres from the SE corner
EG_OUT, EG_IN = 0.3, -1.3                        # its outer face (proud) and inner face (w along FE1/FE2)
EG_Y = (5.4, 5.9, 7.1, 13.2, 13.9)               # white base band, soffit, glass bottom, glass top, top

# ------------------------------------------------------------------ roofs
K.flat(ROOF, WING, H_WING - PARA)
HALL_FLAT = [(257.0, 163.3)] + INNER + [(259.0, 194.2)]
K.flat(ROOF, HALL_FLAT, H_HALL - PARA)
for (A, B), (Ai, Bi) in zip(zip(EAST_PTS, EAST_PTS[1:]), zip(INNER, INNER[1:])):   # valley roof strip
    K.poly3(ROOF, [(A[0], h_east(A[1]) - PARA, A[1]), (B[0], h_east(B[1]) - PARA, B[1]), (Bi[0], H_HALL - PARA, Bi[1]), (Ai[0], H_HALL - PARA, Ai[1])], (0, 1, 0))
deck([(259.0, 194.2), (275.1, 191.4), (276.6, 197.4), (278.6, 204.0), (268.5, 208.2), (259.3, 199.8), (261.5, 197.3)],
     u_fr, [k[0] for k in FRONT_TOP], lambda u: lerp_poly(FRONT_TOP, u) - PARA)

# ------------------------------------------------------------------ 14 m wing (north part + west wing)
def is_nw(F): return abs(F.s[0] - 237.4) < 0.2 and abs(F.e[0] - 263.3) < 0.2


for i, F in enumerate(ring(WING)):
    if i == 0:      # north wall (no imagery): service door, louvre, high strip window
        wall(P, F, 0, F.len, 0, H_WING, [(2.0, 3.8, 0, 2.6, 0.15, DK), (5.0, 7.6, 1.2, 2.8, 0.1, 'louver'), (1.5, 8.0, 10.6, 11.6, 0.15, GL)])
        mullions(DK, F, 1.5, 8.0, 10.6, 11.6, -0.15, 5, mw=0.05, md=0.06)
    elif i == 1:    # east wall of the north part (start of the curve): panels over the dark glazed band
        wall(P, F, 0, F.len, BAND, H_WING, [(3.0, 9.5, 4.2, 5.0, 0.15, GL), (6.2, 7.4, 8.6, 9.8, 0.15, GL)])
        mullions(DK, F, 3.0, 9.5, 4.2, 5.0, -0.15, 5, mw=0.05, md=0.06)
        mullions(DK, F, 6.2, 7.4, 8.6, 9.8, -0.15, 1, mw=0.05, md=0.06)
    elif i == 5:    # SW alley wall (no imagery): two service doors, louvres
        wall(P, F, 0, F.len, 0, H_WING, [(4.0, 5.8, 0, 2.6, 0.15, DK), (14.0, 17.0, 0, 3.2, 0.15, DK),
                                         (20.0, 23.0, 6.0, 7.8, 0.1, 'louver'), (8.0, 11.0, 6.0, 7.8, 0.1, 'louver')])
        for (a, b, hh) in ((4.0, 5.8, 2.6), (14.0, 17.0, 3.2)):
            fbox(DK, F, a - 0.15, b + 0.15, hh, hh + 0.12, 0, 0.6)
cap_ring(WING, H_WING, lambda F: is_nw(F) or F.s[0] in (271.83, 257.0, 259.0))

# ------------------------------------------------------------------ dark glazed ground band along the curved east side
EAST = [(272.7, 150.6), (271.8, 162.5), (271.9, 166.9), (272.3, 172.6), (272.9, 178.3), (273.8, 184.7), (275.1, 191.4)]
for i in range(len(EAST) - 1):
    F = Frame(EAST[i + 1], EAST[i])
    rect(IN, F, 0, F.len, 0, BAND, -0.5)
    horiz(P, F, 0, F.len, BAND, -0.5, 0, -1)
    mullions(DK, F, 0, F.len, 0, BAND, -0.5, max(1, round(F.len / 1.6)), [2.6], 0.08, 0.08)
    fbox(AL, F, 0, F.len, BAND - 0.04, BAND + 0.12, 0, 0.05)

# ------------------------------------------------------------------ court hall: curved east wall with the valley, south face, others
for N_, S_ in zip(EAST_PTS, EAST_PTS[1:]):
    F = Frame(S_, N_)                            # outward east; u = 0 at the south end
    prof = [(0.0, h_east(S_[1])), (F.len, h_east(N_[1]))]
    zm = (N_[1] + S_[1]) / 2
    holes = []
    if min(prof[0][1], prof[1][1]) >= H_HALL - 0.01: holes.append((0, F.len, 14.0, 18.6, 0.12, CL))
    if 166.5 < zm < 186.0 and min(prof[0][1], prof[1][1]) > 5.6: holes.append((0.0, F.len, 4.2, 5.0, 0.15, GL))   # long low strip window
    wall_sloped(P, F, 0, F.len, BAND, prof, holes)
    coping_sloped(F, -0.02, F.len + 0.02, prof)
    for h in holes:
        if h[5] is CL: mullions(AL, F, 0, F.len, 14.0, 18.6, -0.12, max(1, round(F.len / 1.8)), [16.3], 0.06, 0.06)
        else: mullions(DK, F, 0, F.len, 4.2, 5.0, -0.15, 1, [], 0.05, 0.06)
for F in ring(HALL):
    east = F.s[0] >= 271.8 and F.e[0] >= 271.8 and F.s[1] < F.e[1] and F.s[1] >= 163.3
    if east: continue
    if F.s[0] == 275.1:     # south face above the entrance block: clerestory band; top drops to the SE box (18.2) over the last 6 m
        uc = F.len - 6.1
        prof = [(0.0, H_HALL), (uc, H_HALL), (F.len, h_east(191.4))]
        wall_sloped(P, F, 0, F.len, H_FE - PARA, prof, [(0.6, uc - 0.4, 14.0, 18.6, 0.15, CL)])
        mullions(AL, F, 0.6, uc - 0.4, 14.0, 18.6, -0.15, round((uc - 1.0) / 1.8), [16.3], 0.07, 0.07)
        coping_sloped(F, -0.05, F.len + 0.05, prof)
    else:                   # north + west faces above the 14 m wing
        wall(P, F, 0, F.len, H_WING - PARA, H_HALL, [])
        fbox(AL, F, -0.05, F.len + 0.05, H_HALL, H_HALL + 0.08, -0.35, 0.05)
        rect(P, F, 0, F.len, H_HALL - PARA, H_HALL, -0.3, -1)

# ------------------------------------------------------------------ entrance block: sloped front, raised over the recessed lobby
# front face: curtain band 6.1-10.1 (7 modules, transom 7.5), stair slot, stair-head window; top line FRONT_TOP
wall_sloped(P, FR, 0, FR.len, SOFFIT, FRONT_TOP, [(1.1, 10.75, GLASS0, GLASS1, 0.18, GL), (0.4, 1.0, GLASS0, GLASS1, 0.18, IN),
                                                   (0.3, 1.4, 10.2, 11.95, 0.18, GL)])
coping_sloped(FR, -0.05, FR.len + 0.05, FRONT_TOP)
mullions(DK, FR, 1.1, 10.75, GLASS0, GLASS1, -0.18, 7, [TRANSOM], 0.05, 0.06)    # thin dark mullions (photo)
mullions(DK, FR, 0.4, 1.0, GLASS0, GLASS1, -0.18, 1, [GLASS0 + 0.5 * k for k in range(1, 8)], 0.04, 0.05)   # slot bars
mullions(DK, FR, 0.3, 1.4, 10.2, 11.95, -0.18, 2, [11.07], 0.05, 0.06)
fbox(P, FR, 0.25, FR.len, GLASS1, GLASS1 + 0.2, 0, 0.25)          # heavy surround head over the band
fbox(P, FR, 0.95, 1.1, GLASS0, GLASS1, 0, 0.12)                   # surround jamb between slot and band
fbox(P, FR, 0, FR.len, SOFFIT, GLASS0, 0, 0.12)                   # projecting fascia panel under the band
fbox(AL, FR, 0, FR.len, SOFFIT, SOFFIT + 0.12, 0.12, 0.16)        # fascia bottom lip
K.text(FR, DK, 'SquashBusters at Northeastern', 5.45, 4.95, 0.35, d=0.03, w=0.12, width=7.9)
# east side walls of the block (mostly behind the glazed volume), alley sides, copings
for Fe in (FE1, FE2):
    wall(P, Fe, 0, Fe.len, SOFFIT, H_FE, [])
    fbox(AL, Fe, 0, Fe.len, SOFFIT, SOFFIT + 0.18, 0, 0.06)
    fbox(AL, Fe, -0.05, Fe.len + 0.05, H_FE, H_FE + 0.08, -0.35, 0.05); rect(P, Fe, 0, Fe.len, H_FE - PARA, H_FE, -0.3, -1)
wall(P, FW, 0, FW.len - REC_F * 1.1, 0, H_FW, [(3.0, 4.8, 0, 2.6, 0.15, DK)])
wall(P, FW, FW.len - REC_F * 1.1, FW.len, SOFFIT, H_FW, [])
wall(P, FJ, 0, FJ.len, 0, H_FW, [])
for Fa in (FW, FJ):
    fbox(AL, Fa, -0.05, Fa.len + 0.05, H_FW, H_FW + 0.08, -0.35, 0.05); rect(P, Fa, 0, Fa.len, H_FW - PARA, H_FW, -0.3, -1)

# ------------------------------------------------------------------ east glazed volume (white-framed glass box, 7.1-13.2)
segs = [(FE1, GL_EAST[0], FE1.len), (FE2, 0.0, GL_EAST[1] - FE1.len)]
for (Fe, ua, ub) in segs:
    y_band, y_sof, y_g0, y_g1, y_top = EG_Y
    Fo = Frame((Fe.a[0] + Fe.n[0] * EG_OUT, Fe.a[1] + Fe.n[1] * EG_OUT), (Fe.a[0] + Fe.n[0] * EG_OUT + Fe.t[0] * Fe.len, Fe.a[1] + Fe.n[1] * EG_OUT + Fe.t[1] * Fe.len))
    wall(AL, Fo, ua, ub, y_sof, y_top, [(ua + (0.25 if Fe is FE1 else 0.0), ub - (0.25 if Fe is FE2 else 0.0), y_g0, y_g1, 0.12, GL)], jt=False)
    ga, gb = ua + (0.25 if Fe is FE1 else 0.0), ub - (0.25 if Fe is FE2 else 0.0)
    mullions(DK, Fo, ga, gb, y_g0, y_g1, -0.12, max(1, round((gb - ga) / 1.35)), [10.15], 0.05, 0.06)
    K.quad(Fe, AL, 'd', ua, ub, y_sof, y_sof + 0.001, EG_IN, EG_OUT)                    # soffit
    fbox(AL, Fe, ua, ub, y_band, y_sof, EG_OUT - 0.05, EG_OUT + 0.12)                    # white base band
    K.quad(Fe, ROOF, 'u', ua, ub, y_top - 0.001, y_top, EG_IN, EG_OUT)                    # roof
    fbox(AL, Fe, ua - 0.03, ub + 0.03, y_top, y_top + 0.08, EG_IN, EG_OUT + 0.05)        # coping
    K.quad(Fe, AL, 's', ua, ub, H_FE, y_top, EG_IN, EG_IN)                                # inner face above the block roof
K.quad(FE1, P, 'l', GL_EAST[0], GL_EAST[0] + 0.001, EG_Y[1], EG_Y[4], EG_IN, EG_OUT)  # south end (seen over the front)
K.quad(FE1, IN, 'l', GL_EAST[0] - 0.01, GL_EAST[0] - 0.009, H_FE + 0.25, EG_Y[3], EG_IN + 0.15, EG_OUT - 0.15)
K.quad(FE2, AL, 'r', GL_EAST[1] - FE1.len - 0.001, GL_EAST[1] - FE1.len, EG_Y[1], EG_Y[4], EG_IN, EG_OUT)   # north end

# recessed ground floor: lobby glazing with mullions + entrance doors
G = offset_ring(FULL, [0, 0, 0, 0, 0, 0, 0, REC_E, REC_E, REC_F, 0, 0, 0, 0])
lobby = G[8:12]
for i in range(len(lobby) - 1):
    F = Frame(lobby[i + 1], lobby[i])
    rect(IN, F, 0, F.len, 0, SOFFIT, 0)
    mullions(DK, F, 0, F.len, 0, SOFFIT, 0, max(1, round(F.len / 1.5)), [2.7], 0.08, 0.08)
F = Frame(lobby[-1], lobby[-2]); uc = F.len * 0.55
fbox(DK, F, uc - 1.0, uc + 1.0, 2.45, 2.7, 0, 0.14)
for u in (uc - 1.0, uc, uc + 1.0): fbox(DK, F, u - 0.06, u + 0.06, 0, 2.45, 0, 0.14)
for s_ in (-1, 1):
    fbox(DK, F, uc + s_ * 0.5 - 0.45, uc + s_ * 0.5 + 0.45, 0, 0.25, 0, 0.1)
    fbox(AL, F, uc + s_ * 0.14 - 0.025, uc + s_ * 0.14 + 0.025, 0.8, 1.6, 0.12, 0.18)
outer = [(268.5, 208.2), (278.6, 204.0), (276.6, 197.4), (275.1, 191.4)]
K.flat(SOFF, list(lobby) + outer, SOFFIT, up=False)
# round columns under the front edge + SE corner, canted blade springing from the SE corner at the block top
for u in (2.1, 8.6):
    p = FR.L(u, 0, -0.45); K.cyl(AL, p[0], p[2], 0.22, 0, SOFFIT, seg=14, top=False)
p = FE1.L(1.0, 0, -0.45); K.cyl(AL, p[0], p[2], 0.22, 0, SOFFIT, seg=14, top=False)
c = FR.L(FR.len - 0.3, H_FE, -0.5); d = FE1.n; a = 0.8
X = (math.cos(a) * d[0], math.sin(a), math.cos(a) * d[1]); Yv = (-math.sin(a) * d[0], math.cos(a), -math.sin(a) * d[1]); Z = (-d[1], 0, d[0])
K.obox(AL, c, X, Yv, Z, 0, 3.4, -0.15, 0.15, -0.5, 0.5)

# ------------------------------------------------------------------ rooftop equipment (BPDA ortho): 3 AHUs on the west wing
t, nrm, o2 = (0.69, -0.72), (0.72, 0.69), (237.4, 176.4)
ang = math.atan2(nrm[1], nrm[0])   # box long side along nrm (JS rotY = atan2(-nz, nx))
for along in (4.4, 9.2, 13.8):
    x, z = o2[0] + t[0] * along + nrm[0] * 5.2, o2[1] + t[1] * along + nrm[1] * 5.2
    y0 = H_WING - PARA
    K.box(AL, x, z, 7.2, 2.9, y0, y0 + 2.3, ang=ang)
    K.box(AL, x, z, 7.4, 3.1, y0 + 2.3, y0 + 2.42, ang=ang)
K.box(AL, 260.6, 153.6, 1.2, 1.6, H_WING - PARA, H_WING - PARA + 1.0, ang=-0.75)
for (x, z) in ((264.5, 172), (266.5, 182), (263.0, 188)):
    K.box(AL, x, z, 0.6, 0.6, H_HALL - PARA, H_HALL - PARA + 0.5)

rep = K.flush()
print('MATERIALS', rep, 'TRIS', sum(rep.values()))
bpy.ops.wm.save_as_mainfile(filepath=OUT)
print('SAVED', OUT)
