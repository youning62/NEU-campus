# West Village E (10 Leon St) - headless Blender facade generator (real modelled geometry, no photo textures).
# usage: blender -b assets/blender/westvillage/west-village-e.blend --python research/buildings/west-village-e/facades.py
# Then:  blender -b assets/blender/westvillage/west-village-e.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/west-village-e.glb
# Spec: research/buildings/west-village-e/spec.md. Layout = the reviewed round-2 module (src/world/b/westvillage/west-village-e.js),
# measured on Mapillary f1_0/f1_1 (S face), f2_0/f2_1 (SE corner, Leon St), f3_0/f3_1/f3_2 (NE block), BPDA heights.
import bpy, sys, os, math
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import importlib, wvgeo; importlib.reload(wvgeo)
from wvgeo import Edge, Geo, E_out, E_toward, edges, inset, orient_cw, material, make_image, reset_scene, brick_map

SLUG = 'west-village-e'
OUT = os.path.abspath('assets/blender/westvillage/west-village-e.blend')
reset_scene(SLUG)

# ------------------------------------------------------------------ materials (colours sampled, see spec.md)
def panel_map():
    """salmon cast-stone panels: 8 courses of 0.68 m per 5.44 m tile, staggered vertical joints, slight tone per panel"""
    N = 512; px = N / 5.44; rng = np.random.default_rng(5)
    base = np.array([0xd5, 0xa0, 0x7c]) / 255.0
    img = np.zeros((N, N, 3)); yy, xx = np.mgrid[0:N, 0:N]
    row = (yy / (0.68 * px)).astype(int)
    off = (row % 2) * 0.5 * 1.36 * px
    col = ((xx + off) / (1.36 * px)).astype(int)
    tone = rng.normal(1.0, 0.025, (20, 12))
    f = tone[row % 20, col % 12] * rng.normal(1.0, 0.01, (N, N))
    joint = ((yy % (0.68 * px)) < 1.4) | (((xx + off) % (1.36 * px)) < 1.2)
    f = np.where(joint, 0.86, f)
    for k in range(3): img[:, :, k] = base[k] * f
    return make_image('wve_caststone_map', img)

M = {
    # running-bond brick (f3_1 close-up 2017 + f3_0 / f2_0 2026): red-brown body, lighter orange brick in the recessed
    # base under the Leon St cantilever. Overcast reads #9a5a48 / #c58a63, low sun #b8705a / #d39a70.
    'wall':   material('wve_brick_salmonbuff', '#c8946e', 0.88, image=brick_map('wve_brick_map', '#c8946e'), uvscale=2.4),
    'wall2':  material('wve_caststone_salmon', '#d5a07c', 0.86, image=panel_map(), uvscale=5.44),   # smooth panels under the cantilever (f2_0)
    'band':   material('wve_caststone_band', '#c9a184', 0.82),     # cast-stone sills / copings / slab edges
    'grey':   material('wve_metal_mansard_grey', '#a7abab', 0.55, 0.25),
    'slope':  material('wve_metal_light', '#b3b9bc', 0.5, 0.3),
    'white':  material('wve_alu_white', '#e5e6e2', 0.6, 0.1),          # white frames, spandrels, bay columns
    'roof':   material('wve_roof_membrane', '#4e4d4a', 0.95),
    'soffit': material('wve_metal_soffit', '#5a5d5f', 0.6, 0.3),
    'mech':   material('wve_mech_units', '#b9bcbc', 0.6, 0.3),
    'door':   material('wve_door_alu', '#9a9d9e', 0.5, 0.4),
    'glass':  material('glassWve', '#92a5b1', 0.12, 0.2),
    'glassLit': material('glassLitWve', '#8fa2ae', 0.12, 0.2),
    'lamp':   material('lampWve', '#fff1d0', 0.4, emit='#ffd9a0'),
}
G_ = Geo(SLUG, M, seed=29611936)
g = G_

# ------------------------------------------------------------------ vertical rhythm (8 storeys, f3_0 count)
G, FH = 4.6, 3.15
def Y(f): return 0 if f <= 0 else G + (f - 1) * FH
EAVE = Y(6); CORN = 21.0; MANS, MTOP = 26.6, 28.3; TTOP, TPAR = Y(8), 27.9; GAR = 8.7; OVH = 2.8

SW, SE, NE, NM, N1 = (-254.6, 346.7), (-170.9, 392.2), (-169.1, 369.7), (-177.9, 365.3), (-185.0, 361.8)
N2, N3, N4, N5, NW = (-186.3, 364.7), (-229.9, 342.8), (-236.9, 336.2), (-245.0, 331.2), (-246.9, 330.2)
FP = [SW, SE, NE, NM, N1, N2, N3, N4, N5, NW]
def E(a, b): return E_out(a, b, FP)

# ------------------------------------------------------------------ window types (white aluminium, pale glass)
SILL = {'k': 'band', 'h': 0.07, 'out': 0.05, 'ext': 0.04}
W1 = dict(w=2.3, h=1.85, sill=0.7, rec=0.14, frame='white', fw=0.07, mv=[0.5], mh=[0.22], sill_=1)
WG = dict(w=2.5, h=2.1, sill=1.0, rec=0.14, frame='white', fw=0.07, mv=[0.5], mh=[0.2])
WN = dict(w=0.9, h=1.6, sill=0.85, rec=0.14, frame='white', fw=0.06, mh=[0.22])
for w in (W1, WG, WN): w['sill'] = w['sill']; w.pop('sill_', None)
def withsill(w): x = dict(w); x['sill'] = w['sill']; x['sill_k'] = True; return x

def punch(e, u0, u1, y0, y1, cols, rows, win, litP=0.35, wk='wall'):
    if u1 - u0 < 0.05 or y1 - y0 < 0.05: return
    if win is None:
        g.lquad(wk, e, u0, u1, y0, y1); return
    def wf(c, r):
        x = dict(win(c, r) if callable(win) else win)
        x['sill'] = x.get('sill', 0.8)
        return x
    # sill ledge: punched() reads w['sill'] as the sill height, the ledge spec goes under key 'sill' in window(),
    # so wrap: window() receives 'sillk'
    bw, fh = (u1 - u0) / cols, (y1 - y0) / rows
    for r in range(rows):
        for c in range(cols):
            w = wf(c, r)
            cu0, cu1, cy0, cy1 = u0 + c * bw, u0 + (c + 1) * bw, y0 + r * fh, y0 + (r + 1) * fh
            wu0 = cu0 + (bw - w['w']) / 2; wu1 = wu0 + w['w']; wy0 = cy0 + w['sill']; wy1 = min(cy1, wy0 + w['h'])
            g.lquad(wk, e, cu0, wu0, cy0, cy1); g.lquad(wk, e, wu1, cu1, cy0, cy1)
            g.lquad(wk, e, wu0, wu1, cy0, wy0); g.lquad(wk, e, wu0, wu1, wy1, cy1)
            spec = {k: v for k, v in w.items() if k not in ('w', 'h', 'sill')}
            spec['ledge'] = SILL; spec['wallk'] = wk
            g.window(e, wu0, wu1, wy0, wy1, spec, litP)

def slab(e, u0, u1, y0, y1, out, ins, k): g.slab(k, e, u0, u1, y0, y1, out, ins)
def cornice(e, u0, u1, y=EAVE, y1=CORN):
    g.lquad('wall', e, u0, u1, y, y1 - 0.15)
    g.slab('band', e, u0 - 0.03, u1 + 0.03, y1 - 0.25, y1, 0.14, 0.2)

def column(e, u0, u1, f0, f1, out=0.6, bow=None, bow_d=0.9):
    """white projecting glazed bay over storeys f0..f1-1 (f1_0 / f1_1): front `out` m proud of the brick, solid white
    return walls, per storey a white spandrel (0-0.65 m), a 3-light window (0.65-3.07 m) recessed 8 cm with lower awning
    lights, white floor-edge lines, top/bottom caps. bow=(fa, fb): storeys fa..fb-1 are a bowed (segmental) bay whose
    crown stands bow_d m further out (f1_0 / f1_1, bay 10 at u ~45 m)."""
    s = e.sub(u0, u1, out); L = s.len
    def flat_storey(sf, y0, y1, L):
        g.lquad('white', sf, 0, L, y0, y0 + 0.65); g.lquad('white', sf, 0, L, y0 + 3.07, y1)
        g.lquad('white', sf, 0, 0.1, y0 + 0.65, y0 + 3.07); g.lquad('white', sf, L - 0.1, L, y0 + 0.65, y0 + 3.07)
        g.window(sf, 0.1, L - 0.1, y0 + 0.65, y0 + 3.07,
                 dict(rec=0.08, frame='white', fw=0.06, mv=[1 / 3, 2 / 3], mh=[0.2], wallk='white'), 0.4)
    NB = 6
    arc = [(u0 + (u1 - u0) * k / NB, out + bow_d * math.sin(math.pi * k / NB)) for k in range(NB + 1)] if bow else None
    for f in range(f0, f1):
        y0, y1 = Y(f), Y(f + 1)
        if bow and bow[0] <= f < bow[1]:
            for k in range(NB):
                (ua, da), (ub, db) = arc[k], arc[k + 1]
                fe = Edge(e.at(ua, da), e.at(ub, db))
                if fe.nx * e.nx + fe.nz * e.nz < 0: fe = fe.flipped()
                g.lquad('white', fe, 0, fe.len, y0, y0 + 0.65); g.lquad('white', fe, 0, fe.len, y0 + 3.07, y1)
                g.window(fe, 0.0, fe.len, y0 + 0.65, y0 + 3.07, dict(rec=0.05, frame='white', fw=0.05, wallk='white', reveal=None), 0.4)
            ring = [e.at(u0, out)] + [e.at(u, d) for (u, d) in arc] + [e.at(u1, out)]
            g.flat('white', orient_cw(ring), y1 + 0.02)              # bow floor/roof plate
            g.flat('white', orient_cw(ring), y0, down=True)
        elif f == 0:                                   # ground storey (4.6 m): window 0.6 .. 4.05, white head band
            g.lquad('white', s, 0, L, y0, y0 + 0.6); g.lquad('white', s, 0, L, y1 - 0.55, y1)
            g.lquad('white', s, 0, 0.1, y0 + 0.6, y1 - 0.55); g.lquad('white', s, L - 0.1, L, y0 + 0.6, y1 - 0.55)
            g.window(s, 0.1, L - 0.1, y0 + 0.6, y1 - 0.55,
                     dict(rec=0.08, frame='white', fw=0.07, mv=[1 / 3, 2 / 3], mh=[0.18], wallk='white'), 0.45)
            g.lbox('white', e, u0, u1, y1 - 0.06, y1 + 0.02, out, out + 0.04, skip=('back',))
        else:
            flat_storey(s, y0, y1, L)
            g.lbox('white', e, u0, u1, y1 - 0.06, y1 + 0.02, out, out + 0.04, skip=('back',))   # floor-edge line
    for u, dirn in ((u0, -1), (u1, 1)):                              # solid white returns, the full bay depth
        r = E_toward(e.at(u, 0), e.at(u, out), e.at(u + dirn * 5, out / 2))
        g.lquad('white', r, 0, r.len, Y(f0), Y(f1))
    g.slab('white', e, u0 - 0.04, u1 + 0.04, Y(f1), Y(f1) + 0.25, out + 0.06, 0)
    g.slab('white', e, u0 - 0.04, u1 + 0.04, Y(f0) - 0.25, Y(f0), out + 0.06, 0)

# ================================================================== SOUTH FACE (Ruggles St, 95.3 m; f1_0 / f1_1 / f1_2)
eS = E(SW, SE); LS = eS.len
uL = LS - 5.4
n = round(uL / 4.3); bw = uL / n
WG28 = dict(WG, w=2.8)
for i in range(n):
    u0, u1, colBay = i * bw, (i + 1) * bw, i % 2 == 0
    rib = u0 > 8 and u1 < 31
    if colBay and not rib:                         # white bays run from grade (f1_0: white surround on the ground floor)
        g.lquad('wall', eS, u0, u1, 0, EAVE)
        column(eS, u0 + (bw - 3.2) / 2, u0 + (bw + 3.2) / 2, 0, 6, 0.6, bow=(3, 6) if i == 10 else None)
    else:
        punch(eS, u0, u1, 0, G, 1, 1, WG28 if colBay else WG, 0.4)
    if colBay and not rib:
        pass
    elif rib:          # storey-2 ribbon (f1_0, west third): long recessed opening, 1.6 m lights
        g.lquad('wall', eS, u0, u1, G, G + 0.8); g.lquad('wall', eS, u0, u1, G + 2.3, Y(2))
        nl = round(bw / 1.6)
        g.window(eS, u0, u1, G + 0.8, G + 2.3, dict(rec=0.14, frame='white', fw=0.07, mv=[(k + 1) / nl for k in range(nl - 1)],
                 mh=[0.22], wallk='wall', reveal='wall', ledge=None), 0.4)
        if colBay:
            g.lquad('wall', eS, u0, u1, Y(2), EAVE)
            column(eS, u0 + (bw - 3.2) / 2, u0 + (bw + 3.2) / 2, 2, 6, 0.6)
        else:
            punch(eS, u0, u1, Y(2), EAVE, 1, 4, W1)
    else:
        punch(eS, u0, u1, G, EAVE, 1, 5, W1)
# ribbon sill band
r0 = math.ceil(8 / bw) * bw; r1 = math.floor(31 / bw) * bw
g.slab('band', eS, r0, r1, G + 0.72, G + 0.8, 0.06, 0)
# SE corner: punched ground + storey 2; loggias storeys 3-6 (recess 1.5 m, projecting slab, light guard)
punch(eS, uL, LS, 0, G, 1, 1, WG, 0.4)
punch(eS, uL, LS, G, Y(2), 1, 1, W1)
l0, l1, D = uL + 0.2, LS - 1.0, 1.5
g.lquad('wall', eS, uL, l0, Y(2), EAVE); g.lquad('wall', eS, l1, LS, Y(2), EAVE)
back = eS.sub(l0, l1, -D)
for f in range(2, 6):
    y0, y1 = Y(f), Y(f + 1)
    g.curtain(back, 0, back.len, y0, y1 - 0.25, cols=2, trans=(0.32,), frame='white', litP=0.5, mw=0.08, md=0.1)
    g.lquad('wall', back, 0, back.len, y1 - 0.25, y1)
    slab(eS, l0, l1, y0 - 0.25, y0, 0.45, D, 'band')
    # guard: light metal top rail + posts + glass infill
    g.slab('slope', eS, l0, l1, y0 + 1.0, y0 + 1.07, 0.42, -0.36)
    for u in np.linspace(l0 + 0.05, l1 - 0.05, 4):
        g.lbox('slope', eS, u - 0.03, u + 0.03, y0, y0 + 1.0, 0.36, 0.42, skip=('back',))
    g.lquad('glass', eS, l0, l1, y0 + 0.1, y0 + 1.0, 0.39)
slab(eS, l0, l1, EAVE - 0.25, EAVE, 0.45, D, 'band')
ctr = eS.at((l0 + l1) / 2, -D / 2)
for u in (l0, l1):
    s = E_toward(eS.at(u, 0), eS.at(u, -D), ctr)
    g.lquad('wall', s, 0, s.len, Y(2), EAVE)
cornice(eS, 0, LS)

# ================================================================== EAST FACE (Leon St, 22.6 m): cantilever over a 2-storey base
eE = E(SE, NE); LE = eE.len
uT = LE * 5 / 6
cols = 6; bwE = LE / cols
for c in range(cols - 1):
    u0, u1 = c * bwE, (c + 1) * bwE
    top = EAVE if u1 <= uT + 0.01 else TTOP
    rows = 4 if u1 <= uT + 0.01 else 6
    punch(eE, u0, u1, Y(2), top, 1, rows, dict(W1, w=2.6) if c == 0 else W1)
# NE corner faceted projecting bay (trapezoid: 3.0 m on the wall, 1.5 m front, 0.8 m out), storeys 3-8
b0, b1, PR, FW = LE - 3.5, LE - 0.5, 0.8, 1.5
fm = (b0 + b1) / 2
g.lquad('wall', eE, LE - bwE, b0, Y(2), TTOP); g.lquad('wall', eE, b1, LE, Y(2), TTOP)
pts = [eE.at(b0, 0), eE.at(fm - FW / 2, PR), eE.at(fm + FW / 2, PR), eE.at(b1, 0)]
cin = eE.at(fm, -0.5)
for i in range(3):
    fe = Edge(pts[i], pts[i + 1])
    if (fe.mid[0] - cin[0]) * fe.nx + (fe.mid[1] - cin[1]) * fe.nz < 0: fe = fe.flipped()
    ww = max(0.5, fe.len - (0.25 if i == 1 else 0.2))
    punch(fe, 0, fe.len, Y(2), TTOP, 1, 6, dict(W1, w=ww, mv=[0.5] if i == 1 else [], rec=0.08))
ring = orient_cw(pts)
g.flat('soffit', ring, Y(2), down=True); g.flat('roof', ring, TTOP)
cornice(eE, 0, uT)
# cantilever soffit: dark grey metal, 0.45 m fascia + recessed plane
SD = 0.45
qa, qb, qc, qd = eE.at(4.47, 0), eE.at(LE, 0), eE.at(LE, -OVH), eE.at(4.47, -OVH)
g.flat('soffit', [qa, qb, qc, qd], Y(2) - SD, down=True)
g.lbox('soffit', eE, -0.02, LE + 0.02, Y(2) - SD, Y(2) + 0.05, -0.3, 0.04, skip=('back', 'top'))
for u in (LE,):
    s = E_toward(eE.at(u, 0), eE.at(u, -OVH), eE.at(LE / 2 if u == LE else -5, -OVH / 2) if u == 0 else eE.at(LE + 5, -OVH / 2))
    g.lquad('soffit', s, 0, s.len, Y(2) - SD, Y(2))
# SE end: 2-storey brick block flush with the cantilever (u 0..4.47, one tall window per storey, f2_0), then the
# recessed 2-storey base in smooth salmon panels (5 -> 4 window columns, f2_0 / f3_1) with its brick returns
UB = 4.47
punch(eE, 0, UB, 0, Y(2), 1, 2, dict(W1, w=1.3, h=1.95, sill=0.9, mv=[], mh=[0.25]), 0.4)
base = eE.sub(UB, LE - OVH * 0.4, -OVH)
punch(base, 0, base.len, 0, Y(2) - SD, 4, 2, dict(WG, h=1.8, sill=0.8), 0.4, wk='wall2')
for u, far in ((UB, LE + 5.0), (LE - OVH * 0.4, -5.0)):
    s_ = E_toward(eE.at(u, 0), eE.at(u, -OVH), eE.at(far, -OVH / 2))
    g.lquad('wall', s_, 0, s_.len, 0, Y(2) - SD)
for f in (0.35, 0.6, 0.85):
    x, z = eE.at(LE * f, -OVH * 0.45)
    g.cyl('lamp', x, Y(2) - SD - 0.05, z, 0.18, 0.05, 10)

# ================================================================== NE BLOCK north face (17.75 m; f3_0 / f3_1) + jog
eN = E(NE, N1); LN = eN.len
uG = math.dist(NM, NE)
for c in range(3):
    u0 = OVH * 0.4 + c * (uG - OVH * 0.4) / 3; u1 = OVH * 0.4 + (c + 1) * (uG - OVH * 0.4) / 3
    punch(eN, u0, u1, 0, G, 1, 1, dict(WN, h=2.0, sill=1.0) if c == 2 else dict(WG, w=1.9), 0.4)
    punch(eN, u0, u1, G, TTOP, 1, 7, WN if c == 2 else dict(W1, w=1.9))
punch(eN, 0, OVH * 0.4, Y(2), TTOP, 1, 6, dict(WN, w=0.7))
g.lquad('wall', eN, 0, OVH * 0.4, 0, Y(2))
gl0, gl1 = uG + 0.2, uG + 2.8
g.lquad('wall', eN, uG, LN, 0, Y(2))
ls = eN.sub(gl0, gl1, 0.15)
g.curtain(ls, 0, ls.len, Y(2), TTOP, rows=6, cols=2, trans=(0.32,), frame='white', litP=0.4, mw=0.07, md=0.1)
for u in (gl0, gl1):   # returns of the projecting strip
    g.lbox('white', eN, u - 0.05, u + 0.05, Y(2), TTOP, 0, 0.15, skip=('back',))
for f in range(2, 9):
    g.slab('white', eN, gl0 - 0.05, gl1 + 0.05, Y(f) - 0.25, Y(f), 0.3, 0)
g.lquad('wall', eN, uG, gl0, Y(2), TTOP)
punch(eN, gl1, LN, Y(2), TTOP, 1, 6, WN)
eJ = E(N1, N2)
g.lquad('wall', eJ, 0, eJ.len, 0, GAR); g.lquad('wall', eJ, 0, eJ.len, GAR, EAVE)
cornice(eJ, 0, eJ.len)

# ================================================================== NORTH SIDE above the garage (no public imagery: UNVERIFIED)
for a, b in ((N2, N3), (N3, N4), (N4, N5), (N5, NW)):
    e = E(a, b); L = e.len
    g.lquad('wall', e, 0, L, 0, Y(2))
    if L > 3: punch(e, 0, L, Y(2), EAVE, max(1, round(L / 3.33)), 4, W1)
    else: g.lquad('wall', e, 0, L, Y(2), EAVE)
    cornice(e, 0, L)

# ================================================================== WEST END (18.2 m; f0_0): glazed column, door
eW = E(NW, SW); L = eW.len
c0, c1 = L / 2 - 1.6, L / 2 + 1.6
punch(eW, 0, c0, 0, G, 2, 1, WG, 0.4)
punch(eW, c1, L, 0, G, 2, 1, WG, 0.4)
g.lquad('wall', eW, c0, c1, 3.0, G)
g.lquad('wall', eW, c0, c0 + 0.3, 0, 3.0); g.lquad('wall', eW, c1 - 0.3, c1, 0, 3.0)
# recessed entrance: door pair + transom, 0.25 m deep
g.reveal('wall', eW, c0 + 0.3, c1 - 0.3, 0, 3.0, 0.25, sides='lrt')
dE = eW.sub(c0 + 0.3, c1 - 0.3, -0.25); dl = dE.len
g.lquad('door', dE, 0, dl, 2.3, 3.0)
g.window(dE, 0.1, dl - 0.1, 2.4, 2.9, dict(rec=0.0, frame='door', fw=0.05, mv=[0.5], reveal=None), 0.9)
g.window(dE, 0.1, dl - 0.1, 0.0, 2.3, dict(rec=0.0, frame='door', fw=0.08, mv=[0.5], mh=[0.45], reveal=None), 0.9)
g.lquad('door', dE, 0, 0.1, 0, 2.3); g.lquad('door', dE, dl - 0.1, dl, 0, 2.3)
g.slab('slope', eW, c0 - 0.3, c1 + 0.3, 3.05, 3.25, 1.4, 0, )
for u in (c0 - 0.2, c1 + 0.2):
    g.lbox('lamp', eW, u - 0.08, u + 0.08, 2.3, 2.6, 0, 0.14, skip=('back',))
g.text('white', eW, 'E', c1 + 0.9, 2.4, 0.55, d=0.0)
g.text('white', eW, '10 Leon Street', c0 - 1.6, 2.3, 0.16, d=0.0)
punch(eW, 0, c0, G, EAVE, 2, 5, W1)
punch(eW, c1, L, G, EAVE, 2, 5, W1)
g.lquad('wall', eW, c0, c1, G, EAVE)
column(eW, c0, c1, 1, 6)
cornice(eW, 0, L)

# ================================================================== MANSARD (storeys 7-8) over the bar + SE corner
T1 = eE.at(uT, 0)
TD = LE - uT
T2 = (N2[0] - 0.449 * TD, N2[1] + 0.894 * TD)
bar = orient_cw([SW, SE, T1, T2, N2, N3, N4, N5, NW])
tower = orient_cw([T1, NE, NM, N1, N2, T2])
m0, m1 = inset(bar, 0.6), inset(bar, 2.1)
g.flat('roof', bar, CORN, holes=[m0])
WM = dict(w=1.5, h=1.5, rec=0.12, frame='slope', fw=0.06, mv=[0.5])
tmid = ((T1[0] + T2[0]) / 2, (T1[1] + T2[1]) / 2)
for e in edges(m0):
    L = e.len
    nearT = math.dist(e.mid, tmid) < 3 and L > 15
    if L < 2.5 or nearT:
        g.lquad('grey', e, 0, L, CORN, MANS); continue
    cols = max(1, round(L / 4.3))
    bwm, fh = L / cols, (MANS - CORN) / 2
    for r in range(2):
        for c in range(cols):
            cu0, cy0 = c * bwm, CORN + r * fh
            wu0 = cu0 + (bwm - 1.5) / 2; wy0 = cy0 + (0.55 if r == 0 else 0.5); wy1 = wy0 + 1.5
            g.lquad('grey', e, cu0, wu0, cy0, cy0 + fh); g.lquad('grey', e, wu0 + 1.5, cu0 + bwm, cy0, cy0 + fh)
            g.lquad('grey', e, wu0, wu0 + 1.5, cy0, wy0); g.lquad('grey', e, wu0, wu0 + 1.5, wy1, cy0 + fh)
            g.window(e, wu0, wu0 + 1.5, wy0, wy1, dict(WM, wallk='grey'), 0.3)
    g.slab('slope', e, -0.02, L + 0.02, MANS - 0.12, MANS, 0.1, 0.1)
# sloped top m0 (MANS) -> m1 (MTOP)
nn = len(m0)
for i in range(nn):
    j = (i + 1) % nn
    e = Edge(m0[i], m0[j])
    g.poly('slope', [(m0[i][0], MANS, m0[i][1]), (m0[j][0], MANS, m0[j][1]), (m1[j][0], MTOP, m1[j][1]), (m1[i][0], MTOP, m1[i][1])],
           (e.nx, 1.0, e.nz))
g.flat('roof', m1, MTOP)

# ================================================================== NE BLOCK top: parapet + coping
for e in edges(tower):
    g.lquad('wall', e, 0, e.len, TTOP, TPAR - 0.2)
    g.slab('band', e, -0.03, e.len + 0.03, TPAR - 0.25, TPAR, 0.12, 0.3)
# its S face above the bar cornice (behind the mansard top)
eT = E_toward(T2, T1, (T1[0] - 5 * 0.449, T1[1] + 5 * 0.894))
g.lquad('wall', eT, 0, eT.len, CORN, TTOP)
g.flat('roof', tower, TTOP + 0.6)
rS = -math.atan2(eS.tz, eS.tx)
for (x, z, w, d, h) in ((-180.5, 374.5, 3.2, 2.2, 1.4), (-176.5, 378.0, 2.4, 1.8, 1.1), (-186.0, 377.5, 1.4, 1.4, 1.0)):
    g.box('mech', x, MTOP, z, w, h, d, rS)

# ================================================================== ROOF: NW louvred mech enclosure (BPDA 31-35.9 m)
ax, az = (eS.tx, eS.tz), (eS.nx, eS.nz)
c = (-234.5, 348.5)
def q(u, v): return (c[0] + ax[0] * u + az[0] * v, c[1] + ax[1] * u + az[1] * v)
ringS = orient_cw([q(-5, -4.5), q(5, -4.5), q(5, 4.5), q(-5, 4.5)])
for e in edges(ringS):
    L = e.len; npost = max(1, round(L / 1.6))
    for k in range(npost + 1):                              # posts
        u = min(L - 0.06, max(0.06, k * L / npost))
        g.lbox('mech', e, u - 0.06, u + 0.06, MTOP, MTOP + 3.0, -0.12, 0.0, skip=('back', 'bot'))
    for k in range(10):                                     # louvre blades (tilted look: front lip + top)
        y = MTOP + 0.2 + k * 0.28
        g.lbox('slope', e, 0, L, y, y + 0.16, -0.1, -0.02, skip=('back', 'bot', 'l', 'r'))
    g.lquad('soffit', e, 0, L, MTOP, MTOP + 3.0, -0.11)     # dark back plane seen between the blades
    g.slab('mech', e, 0, L, MTOP + 2.95, MTOP + 3.05, 0.02, 0.1)
g.box('mech', c[0], MTOP, c[1], 4.6, 7.4, 5.6, rS)
for (u, v, w, d, h) in ((-3.0, 2.6, 2.2, 2.0, 1.8), (3.0, -2.6, 2.4, 2.0, 2.0)):
    x, z = q(u, v); g.box('mech', x, MTOP, z, w, h, d, rS)
for (x, z, w, d, h) in ((-212.0, 362.0, 2.0, 1.6, 1.2), (-196.0, 370.0, 2.6, 1.8, 1.4), (-222.0, 356.0, 1.2, 1.2, 0.9)):
    g.box('mech', x, MTOP, z, w, h, d, rS)

# ================================================================== output
n, tris = g.build()
print('EXPORT meshes', n, 'tris', tris)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True)
print('SAVED', OUT)
