"""West Village H (440 Huntington Ave): every exterior facade as real geometry. Headless, re-runnable:
  blender -b assets/blender/westvillage/west-village-h.blend --python research/buildings/west-village-h/facades.py
  blender -b assets/blender/westvillage/west-village-h.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/west-village-h.glb
Wipes the .blend and rebuilds it from the numbers below (spec.md). Shared kit: research/buildings/west-village-g/wvkit.py.

Massing (BPDA BOS-49V8I-Y1CI3-3U42Z): glass blade along Huntington (OSM w1008206602) to 67.5 m; white precast body
(w1008206603) roof deck 62.0 with a precast screen wall to 67.4; 3-storey low wing on Parker St + podium strip
(w1008206604) 14.3 m with a clerestory to 16.5 m. Floor lines (rectified Huntington facade, Mapillary 1442449674624979):
5.6 / 10.1 / 14.3 / 18.6, then 13 x 3.338 m to 62.0 (17 storeys)."""
import bpy, math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'west-village-g'))
import importlib, wvkit
importlib.reload(wvkit)
from wvkit import Mesh, Frame, material, reset_collection, tri_count, pip

SLUG = 'west-village-h'
PODIUM = [5.6, 4.5, 4.2, 4.3]
TYPH = (62.0 - 18.6) / 13
FLOORS = PODIUM + [TYPH] * 13
LINES = [0.0]
for h in FLOORS:
    LINES.append(LINES[-1] + h)                     # 0, 5.6, 10.1, 14.3, 18.6, ... 62.0
TYP_LINES = [18.6 + i * TYPH for i in range(14)]   # 18.6 .. 62.0
ROOF, SCREEN, BLADE_TOP, LW, CLER = 62.0, 67.4, 67.5, 14.3, 16.5

BLADE = [(-235.7, 102.3), (-264.3, 117.6), (-262.0, 121.7), (-259.9, 120.7), (-236.9, 108.3), (-233.4, 106.4)]
BODY = [(-259.9, 120.7), (-258.6, 122.8), (-250.2, 138.3), (-230.7, 128.0), (-227.3, 126.2), (-236.9, 108.3)]
WING = [(-258.6, 122.8), (-267.3, 127.5), (-267.8, 127.4), (-281.2, 171.7), (-266.1, 176.5), (-265.0, 172.6),
        (-260.5, 174.1), (-251.8, 144.8), (-228.5, 132.5), (-230.7, 128.0), (-250.2, 138.3)]

col = reset_collection(SLUG)
M = {
    'glass': material('glass_teal', '#5f8a88', 0.08, 0.0),
    'glassLit': material('glassLit_teal', '#5f8a88', 0.08, 0.0),
    'frame': material('metal_frame_clear_anodised', '#c3c9cb', 0.4, 0.3),
    'wall': material('precast_white', '#d5d7d4', 0.75),
    'grey': material('metal_panel_grey', '#a9aeb0', 0.5, 0.4),
    'fin': material('glass_fin_frit_light', '#dfe6e7', 0.3, 0.0),
    'spandrel': material('glass_spandrel_light', '#8fa6ac', 0.2, 0.2),
    'dark': material('metal_soffit_dark', '#3e4245', 0.6, 0.3),
    'roof': material('roof_membrane', '#6c6e6e', 0.95),
    'mech': material('metal_mech_grey', '#9a9d9e', 0.6, 0.3),
    'lamp': material('lamp_downlight', '#fff4dc', 0.5, 0.0, '#fff4dc', 1.0),
}
M['sill'] = M['wall']
GREYM = dict(M, wall=M['grey'], sill=M['grey'])
mesh = Mesh(seed=11)


def fr(a, b, poly):
    F = Frame(a, b)
    mx, mz = F.xz(F.L / 2, 0.05)
    if pip(mx, mz, poly):
        F.n = (-F.n[0], -F.n[1])
    return F


def seg(a, b, u0, u1):
    L = math.hypot(b[0] - a[0], b[1] - a[1])
    lp = lambda t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
    return lp(u0 / L), lp(u1 / L)


def resid(F, u0, u1, module=1.62, caps=True):
    """residential curtain wall 18.6-62: light spandrel panel per floor (0.75 m) + thin floor band"""
    tr = []
    for y in TYP_LINES[:-1]:
        tr += [y + 0.65]
    mesh.curtain(F, u0, u1, 18.6, ROOF, M, module=module, transoms=tr + TYP_LINES[1:-1], lit_p=0.4, caps=caps,
                 spandrel=[(y - 0.1, y + 0.65) for y in TYP_LINES[:-1]],
                 floor_bands=(M['fin'], 0.1, 0.24, TYP_LINES))


# ======================================================================== 1. glass blade along Huntington
P1, P2, P3, P4, P5, P6 = BLADE
for a, b in [(P1, P2), (P2, P3), (P3, P4), (P5, P6), (P6, P1)]:
    F = fr(a, b, BLADE)
    if a == P1:
        OUT = 0.6
        mesh.curtain(F, 0, F.L, 0, 5.6, M, module=1.62, transoms=[3.6], lit_p=0.7, v=-0.3)   # ground storey, set back
        mesh.box(M['dark'], F, 0, F.L, 5.45, 5.6, -0.3, OUT, 'k')                               # soffit
        Fo = F.shifted(OUT)
        mesh.curtain(Fo, 0, F.L, 5.6, LW, M, module=1.62, transoms=[6.7, 10.1, 11.2], lit_p=0.5)   # projecting lounges
        mesh.box(M['fin'], Fo, 0, F.L, 10.0, 10.2, 0, 0.08, 'k')                                   # slab edge band
        for y in (6.6, 11.1):                                                                     # guard rails
            mesh.box(M['fin'], Fo, 0.2, F.L - 0.2, y, y + 0.08, -0.12, -0.04, 'k')
        mesh.side(M['glass'], F, 0, 5.6, LW, 0, OUT, -1)                                         # base end returns
        mesh.side(M['glass'], F, F.L, 5.6, LW, 0, OUT, 1)
        mesh.box(M['fin'], F, -0.15, F.L + 0.15, LW, LW + 0.35, -0.1, OUT + 0.35)               # fascia
        mesh.curtain(F, 0, F.L, LW, 18.6, M, module=1.62, transoms=[15.4], lit_p=0.5)
    else:
        mesh.curtain(F, 0, F.L, 0, 18.6, M, module=1.62, transoms=[1.0, 5.6, 6.7, 10.1, 11.2, 14.3, 15.4], lit_p=0.5)
    resid(F, 0, F.L)
    mesh.curtain(F, 0, F.L, ROOF, BLADE_TOP, M, module=1.62, transoms=[64.7], lit_p=0.0)          # crown screen
    mesh.box(M['frame'], F, -0.05, F.L + 0.05, BLADE_TOP - 0.25, BLADE_TOP, -0.2, 0.15, 'k')     # crown cap
mesh.poly_flat(M['roof'], BLADE, BLADE_TOP)

# ======================================================================== 2. white precast tower body
WIN = dict(w=1.35, sill=0.85, head=2.65, mv=(0.5,), mh=())
POD_WIN = dict(w=1.5, sill=0.9, mv=(0.5,))


def precast(F, u0, u1, y0, floors, bays, stagger=None, podium=0, top=SCREEN):
    count, width, first = bays
    holes, fills = [], []
    y = y0
    for fi, fh in enumerate(floors):
        st = stagger[fi % len(stagger)] if stagger else 0.0
        for k in range(count):
            if fi < podium:
                w, s, hd, mh = POD_WIN['w'], POD_WIN['sill'], min(3.6, fh - 0.6), (1.0,)
            else:
                w, s, hd, mh = WIN['w'], WIN['sill'], WIN['head'], ()
            c = u0 + first + width * (k + 0.5) + st
            c = min(max(c, u0 + w / 2 + 0.25), u1 - w / 2 - 0.25)
            a, b, ya, yb = c - w / 2, c + w / 2, y + s, y + hd
            holes.append((a, b, ya, yb))
            fills.append((a, b, ya, yb, mh))
        y += fh
    mesh.wall(M['wall'], F, u0, u1, y0, top, holes)
    for a, b, ya, yb, mh in fills:
        mesh.window(F, a, b, ya, yb, 0.18, M, fw=0.05, fd=0.05, mv=(0.5,), mh=mh, sill=None)
    return y


NE_A, NE_B = (-227.3, 126.2), (-236.9, 108.3)
Fne = fr(NE_A, NE_B, BODY)
precast(Fne, 0, 15.7, 0, FLOORS, (5, 3.14, 0.0), podium=4)
mesh.box(M['wall'], Fne, 0, 15.7, SCREEN - 0.2, SCREEN, -0.25, 0.05, 'k')                          # screen coping
# SE (above the podium strip) and SW (above the low wing): staggered windows
up = [4.3] + [TYPH] * 13
Fse = fr((-250.2, 138.3), (-227.3, 126.2), BODY)
precast(Fse, 0, Fse.L, LW, up, (8, Fse.L / 8, 0.0), stagger=[0, 0.9, -0.7])
Fsw = fr((-258.6, 122.8), (-250.2, 138.3), BODY)
precast(Fsw, 0, Fsw.L, LW, up, (6, Fsw.L / 6, 0.0), stagger=[0.4, -0.5, 0.8])
for F in (Fse, Fsw):
    mesh.box(M['wall'], F, 0, F.L, SCREEN - 0.2, SCREEN, -0.25, 0.05, 'k')
    mesh.rect(M['wall'], F, 0, F.L, ROOF, SCREEN - 0.2, -0.25, -1)
mesh.rect(M['wall'], Fne, 0, 15.7, ROOF, SCREEN - 0.2, -0.25, -1)

# glass connector (lounge stack between blade and body): NE face u 15.7-20.3 + short west face
Fcn = Fne.sub(15.7, Fne.L)
resid(Fcn, 0, Fcn.L, module=1.55, caps=False)
mesh.curtain(Fcn, 0, Fcn.L, 5.6, 18.6, M, module=1.55, transoms=[6.7, 10.1, 11.2, 14.3, 15.4], lit_p=0.5, caps=False)
Fw = fr((-259.9, 120.7), (-258.6, 122.8), BODY)
resid(Fw, 0, Fw.L, module=1.25)
mesh.curtain(Fw, 0, Fw.L, 0, 18.6, M, module=1.25, transoms=[2.6, 5.6, 6.7, 10.1, 11.2, 14.3, 15.4], lit_p=0.5)
# main entrance: lobby glass recessed 1.2 m under a white portal frame, double doors, soffit downlights
W = Fcn.L
mesh.curtain(Fcn, 0.45, W - 0.5, 0, 4.9, M, module=1.15, transoms=[2.5], lit_p=1.0, v=-1.2)
mesh.box(M['wall'], Fcn, 0, 0.45, 0, 5.6, -1.2, 0.0, 'kb')                 # pier against the white body
mesh.box(M['wall'], Fcn, W - 0.5, W, 0, 5.6, -1.2, 0.05, 'kb')             # corner column under the blade
mesh.box(M['wall'], Fcn, 0.45, W - 0.5, 4.9, 5.6, -1.2, 0.05, 'k')          # portal lintel / soffit
for u in (1.6, 2.6, 3.6):
    mesh.box(M['frame'], Fcn, u - 0.05, u + 0.05, 0, 2.5, -1.2, -1.08, 'kb')  # door stiles
mesh.box(M['frame'], Fcn, 1.6, 3.6, 1.0, 1.04, -1.2, -1.1, 'k')               # push bars
for u in (1.9, 3.3):
    mesh.box(M['lamp'], Fcn, u - 0.17, u + 0.17, 4.87, 4.9, -0.77, -0.43, 't')
# roof deck, inner screen wall (north), rooftop mechanical (BPDA blocks 63.2-67.4 m)
mesh.poly_flat(M['roof'], BODY, ROOF)
sA, sB = (-234.72, 112.36), (-257.62, 124.61)
Fs = Frame(sA, sB)
mesh.box(M['wall'], Fs, 0, Fs.L, ROOF, SCREEN, -0.15, 0.15, 'lr')
r = math.atan2(0.467, 0.884)
for x, z, w, d, h in [(-247.4, 117.1, 6.9, 3.4, 1.4), (-243.9, 123.2, 7.2, 7.4, 2.6), (-240.8, 129.6, 7.4, 4.6, 3.7),
                      (-235.2, 123.9, 2.8, 6.8, 3.6), (-235.6, 116.7, 2.3, 5.5, 4.0), (-250.3, 129.4, 3.4, 14.0, 5.2)]:
    mesh.obox(M['mech'], x, z, w, d, ROOF, ROOF + h, -r)

# ======================================================================== 3. low wing on Parker St + podium strip
# north end (f2): white precast, 3 floors x 3 punched windows (v + h mullion)
Fn = fr((-258.6, 122.8), (-267.3, 127.5), WING)
holes, fl = [], []
for fi, (y, fh) in enumerate(zip((0.0, 4.7, 9.3), (4.7, 4.6, 5.0))):
    for k in range(3):
        c = 1.6 + 2.6 * (k + 0.5)
        s = 0.7 if fi == 0 else 0.9
        holes.append((c - 0.8, c + 0.8, y + s, y + 2.9)); fl.append(holes[-1])
mesh.wall(M['wall'], Fn, 0, Fn.L, 0, LW + 0.35, holes)
for a, b, ya, yb in fl:
    mesh.window(Fn, a, b, ya, yb, 0.18, M, fw=0.05, fd=0.05, mv=(0.5,), mh=(1.0,))
Fn2 = fr((-267.3, 127.5), (-267.8, 127.4), WING)
mesh.rect(M['wall'], Fn2, 0, Fn2.L, 0, LW + 0.35)

# Parker St face (f3) + west 8 m of the south end (f4): recessed storefront, dark soffit band, glass with frit fins
PA, PB, SEND = (-267.8, 127.4), (-281.2, 171.7), (-266.1, 176.5)
sgA, sgB = seg(PB, SEND, 0, 8.0)
nfin = 0
for a, b in [(PA, PB), (sgA, sgB)]:
    F = fr(a, b, WING)
    mesh.curtain(F, 0, F.L, 0, 5.0, M, module=1.55, transoms=[3.4], lit_p=0.6, v=-0.8)            # storefront
    mesh.box(M['dark'], F, 0, F.L, 5.0, 5.7, -0.8, 0.15, 'k')                                     # soffit band
    for k in range(int(F.L / 0.5)):                                                               # slatted soffit
        mesh.box(M['fin'], F, k * 0.5 + 0.2, k * 0.5 + 0.28, 4.88, 5.0, -0.75, 0.1, 'kt')
    mesh.curtain(F, 0, F.L, 5.7, 13.9, M, module=1.55, transoms=[6.7, 8.6, 9.8, 10.9, 12.7], lit_p=0.5)
    mesh.box(M['fin'], F, -0.1, F.L + 0.1, 13.9, 14.45, -0.1, 0.5, 'k')                           # metal coping
    n = round(F.L / 0.775); du = F.L / n
    ang = math.atan2(F.n[1], F.n[0]) + 0.35
    for k in range(1, n):
        cx, cz = F.xz(k * du, 0.28)
        mesh.obox(M['fin'], cx, cz, 0.5, 0.05, 5.7, 14.0, ang, 'bt')
        nfin += 1
Fpk = fr(PA, PB, WING)
mesh.box(M['wall'], Fpk, -0.3, 0.0, 0, 5.0, -0.8, 0.0, 'kb')                                     # recess end return

# south end east part (u 8-15.84) + returns: grey metal panels, tall glass slot, service door
geA = seg(PB, SEND, 8.0, 15.84)[0]
Fg = fr(geA, SEND, WING)
slot = (1.2, 2.05, 0.4, 12.8)
door = (4.2, 6.0, 0.0, 2.6)
mesh.wall(M['grey'], Fg, 0, Fg.L, 0, LW + 0.35, [slot, door])
mesh.window(Fg, *slot, 0.15, GREYM, fw=0.05, fd=0.05, mh=[2.1 * i for i in range(1, 6)])
mesh.reveal(M['grey'], Fg, *door, 0.1, sides='lrt')
mesh.rect(M['frame'], Fg, door[0], door[1], 0, 2.6, -0.1)
mesh.box(M['dark'], Fg, door[0] + 0.9, door[0] + 0.92, 0.05, 2.5, -0.1, -0.08, 'k')
for a, b in [(SEND, (-265.0, 172.6)), ((-265.0, 172.6), (-260.5, 174.1))]:
    F = fr(a, b, WING)
    mesh.rect(M['grey'], F, 0, F.L, 0, LW + 0.35)
    for y in (5.0, 9.6):
        mesh.box(M['grey'], F, 0, F.L, y - 0.04, y + 0.04, 0, 0.03, 'k')      # panel joints

# courtyard faces (no public imagery: UNVERIFIED): glazed ground floor + grey panels with wide punched windows
for a, b in [((-260.5, 174.1), (-251.8, 144.8)), ((-251.8, 144.8), (-228.5, 132.5)), ((-228.5, 132.5), (-230.7, 128.0))]:
    F = fr(a, b, WING)
    n = max(1, round(F.L / 3.1)); bw = F.L / n
    holes, fl = [], []
    for k in range(n):
        c = bw * (k + 0.5)
        h0 = (c - (bw - 0.35) / 2, c + (bw - 0.35) / 2, 0.15, 3.9); holes.append(h0); fl.append((h0, (0.5,), (2.6,)))
        for y in (5.0, 9.6):
            h1 = (c - 1.2, c + 1.2, y + 0.9, y + 3.0); holes.append(h1); fl.append((h1, (0.5,), ()))
    mesh.wall(M['grey'], F, 0, F.L, 0, LW + 0.35, holes)
    for h, mv, mh in fl:
        mesh.window(F, *h, 0.15, GREYM, fw=0.05, fd=0.05, mv=mv, mh=mh)

# coping along all low-wing parapets
for i in range(len(WING)):
    a, b = WING[i], WING[(i + 1) % len(WING)]
    if {a, b} <= {(-258.6, 122.8), (-250.2, 138.3), (-230.7, 128.0)}:
        continue                                                      # against the tower body
    F = fr(a, b, WING)
    if F.L < 0.3:
        continue
    mesh.rect(M['grey'], F, 0, F.L, LW, LW + 0.35, -0.25, -1)
    mesh.box(M['frame'], F, -0.02, F.L + 0.02, LW + 0.35, LW + 0.45, -0.27, 0.04, 'k')

# roofs: main 14.3, clerestory / skylight 16.5 (BPDA), north roof yard with condensers + louvred screen
mesh.poly_flat(M['roof'], WING, LW)
Fp = Frame(PA, PB)          # default normal = west (outward on Parker)
cl = [Fp.xz(8, -2.0), Fp.xz(36, -2.0), Fp.xz(36, -8.5), Fp.xz(8, -8.5)]
CL = [cl[3], cl[2], cl[1], cl[0]]
for i in range(4):
    a, b = cl[i], cl[(i + 1) % 4]
    F = fr(a, b, cl)
    mesh.wall(M['grey'], F, 0, F.L, LW, CLER, [(0.3, F.L - 0.3, LW + 0.35, CLER - 0.25)])
    mesh.curtain(F, 0.3, F.L - 0.3, LW + 0.35, CLER - 0.25, M, module=1.55, lit_p=0.6, v=-0.05)
mesh.poly_flat(M['glass'], cl, CLER)
ang = math.atan2(Fp.t[1], Fp.t[0])
for u in (2.3, 3.9, 5.5):
    for w in (-3.1, -5.0, -6.9):
        x, z = Fp.xz(u, w)
        mesh.obox(M['mech'], x, z, 1.2, 1.1, LW, LW + 1.2, ang)
sc = [Fp.xz(1.2, -2.2), Fp.xz(6.6, -2.2), Fp.xz(6.6, -7.9), Fp.xz(1.2, -7.9)]
for i in range(4):
    F = Frame(sc[i], sc[(i + 1) % 4])
    mesh.box(M['fin'], F, 0, F.L, LW, LW + 2.0, -0.04, 0.04, 'b')
for x, z, w, d, h in [(-276.4, 165.8, 2.4, 1.6, 1.3), (-275.2, 169.2, 2.4, 1.6, 1.3), (-262.0, 160.0, 3.0, 2.0, 1.6)]:
    mesh.obox(M['mech'], x, z, w, d, LW, LW + h, ang)

objs = mesh.build(SLUG, col)
print('WVH fins', nfin, 'zones', mesh.zones, 'objects', len(objs), 'tris', tri_count(objs))
bpy.ops.wm.save_mainfile()
