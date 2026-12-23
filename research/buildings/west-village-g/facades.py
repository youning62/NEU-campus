"""West Village G (450 Parker St): every exterior facade as real geometry. Headless, re-runnable:
  blender -b assets/blender/westvillage/west-village-g.blend --python research/buildings/west-village-g/facades.py
  blender -b assets/blender/westvillage/west-village-g.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/west-village-g.glb
The script wipes the .blend and rebuilds it from the numbers below (spec.md, facade campaign section).

Massing: OSM w87905237 (curved, saw-toothed slab), 6 storeys: ground 4.8 + 5 x 3.1 = 20.3 m, cast-stone parapet to
21.45, light coping 21.45-21.55, thin dark metal cap to 21.7 (BPDA photogrammetric roof 21.3-21.9). Roof deck 20.95.
Facade vocabulary (Mapillary refs listed in spec.md):
  - salmon cast-stone wall; all windows punched and recessed 0.15 m (ground 0.18) with white frames, centre mullion on
    the wide 2-light windows, a low transom, light cast-stone sills;
  - bays 2.9 m alternating wide 1.5 m / narrow 0.8 m windows; NE end 7 columns of single 1.2 m windows;
  - SE face: wide corner column, light-grey 2-window bay group 6.0-9.8 m from the NE corner (floors 2-5), lobby
    storefront + recessed double entrance door under a dark canopy, storefront glazing along the east half;
  - west knee (f5/f6): ~10 m ribbon-glazed lounge stack, stone spandrels with a projecting light sill band per floor,
    glazed ground storey under a 0.7 m canopy band;
  - saw-tooth jogs < 4.5 m: solid stone (a narrow window column if >= 2.5 m)."""
import bpy, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib, wvkit
importlib.reload(wvkit)
from wvkit import Mesh, Frame, material, course_texture, reset_collection, tri_count, merge_collinear, edges_out, offset_poly

SLUG = 'west-village-g'
# OSM w87905237 (game metres)
FOOT = [(-188.8, 130.5), (-201.6, 137.3), (-204.4, 134.6), (-214.8, 143.9), (-216.8, 142.0), (-226.5, 153.1),
        (-228.0, 151.7), (-236.0, 163.8), (-237.3, 163.1), (-242.7, 176.4), (-243.8, 175.5), (-247.5, 190.1),
        (-248.6, 203.9), (-216.8, 219.3), (-209.3, 202.9), (-230.7, 193.1), (-227.8, 185.2), (-226.4, 182.0),
        (-224.0, 177.6), (-227.9, 175.3), (-225.1, 170.5), (-221.4, 173.0), (-213.6, 163.6), (-205.3, 157.0),
        (-175.5, 141.8), (-170.4, 139.2), (-177.0, 136.1)]

# ---- vertical rhythm
G, FH, NUP = 4.8, 3.1, 5
TOPF = G + NUP * FH            # 20.3
COPE, CAP0, CAP1 = 21.45, 21.55, 21.7
DECK = 20.95
PAR_IN = -0.3                  # parapet thickness (inner face)

NE = (-170.4, 139.2)
KNEE = (-247.5, 190.1)

col = reset_collection(SLUG)
M = {
    'wall': material('stone_salmon', '#c88f72', 0.86),
    'sill': material('precast_trim_light', '#d9cfc2', 0.8),
    'cap': material('metal_cap_dark', '#4e4a47', 0.6, 0.25),
    'roof': material('roof_membrane_dark', '#3f3f3e', 0.95),
    'frame': material('frame_white', '#eceae4', 0.55),
    'glass': material('glass_pale', '#7f939e', 0.12, 0.1),
    'glassLit': material('glassLit_pale', '#7f939e', 0.12, 0.1),
    'panel': material('panel_grey_light', '#c9c8c2', 0.7),
    'alu': material('metal_alu_storefront', '#c9cdcd', 0.4, 0.6),
    'mech': material('metal_mech_grey', '#9a9d9e', 0.6, 0.3),
    'lamp': material('lamp_downlight', '#fff4dc', 0.5, 0.0, '#fff4dc', 1.0),
}
course_texture(M['wall'], '#c88f72')   # 0.6 m cast-stone courses, 1.5 m half-bond joints
SF = dict(M, frame=M['alu'])   # storefront: aluminium frames
mesh = Mesh(seed=7)

WIDE = dict(w=1.5, h=1.95, sill=0.7, mv=(0.5,), mh=(0.62,))
NARROW = dict(w=0.8, h=1.95, sill=0.7, mv=(), mh=(0.62,))
SINGLE = dict(w=1.2, h=2.0, sill=0.65, mv=(), mh=(0.62,))
GROUND = dict(w=1.5, h=2.9, sill=0.9, mv=(0.5,), mh=(0.85,))
D_UP, D_GR = 0.15, 0.18
SILL = (0.08, 0.06, 0.05)


class Face:
    """collects holes (cut from the stone wall) and infill callbacks for one footprint edge"""

    def __init__(self, F):
        self.F, self.holes, self.fill = F, [], []

    def punched(self, u0, u1, y, spec, d=D_UP):
        c = (u0 + u1) / 2
        a, b = c - spec['w'] / 2, c + spec['w'] / 2
        y0, y1 = y + spec['sill'], y + spec['sill'] + spec['h']
        self.holes.append((a, b, y0, y1))
        self.fill.append(lambda: mesh.window(self.F, a, b, y0, y1, d, M, fw=0.06, fd=0.05, mv=spec['mv'], mh=spec['mh'],
                                             sill=SILL))

    def upper(self, u0, u1, spec):
        for f in range(NUP):
            self.punched(u0, u1, G + f * FH, spec)

    def storefront(self, u0, u1, door=False):
        a, b = u0 + 0.12, u1 - 0.12
        self.holes.append((a, b, 0.0, 3.95))
        F = self.F
        def fill():
            mesh.reveal(M['wall'], F, a, b, 0.0, 3.95, 0.3, sides='lrt')
            if door:
                # recessed double door + transom, aluminium frame, kick plates
                mesh.window(F, a, b, 0.0, 3.95, 0.0, SF, fw=0.08, fd=0.08, mv=(0.5,), mh=(2.45,), v=-0.3, lit=True)
                mesh.box(M['alu'], F, a + 0.08, b - 0.08, 0.0, 0.25, -0.3, -0.26, 'k')
            else:
                n = max(1, round((b - a) / 1.3))
                mesh.window(F, a, b, 0.0, 3.95, 0.0, SF, fw=0.07, fd=0.07, mv=[i / n for i in range(1, n)],
                            mh=(0.35, 3.2), v=-0.3)
            mesh.box(M['alu'], F, a, b, 3.95, 4.08, -0.3, 0.06, 'k')     # head flashing
        self.fill.append(fill)

    def ground_punch(self, u0, u1):
        self.punched(u0, u1, 0.0, GROUND, D_GR)

    def emit(self, y_top=COPE):
        mesh.wall(M['wall'], self.F, 0, self.F.L, 0, y_top, self.holes)
        for f in self.fill:
            f()


def top(F):
    """parapet inner face, light coping, dark metal cap"""
    mesh.rect(M['wall'], F, 0, F.L, DECK, COPE, PAR_IN, -1)
    mesh.box(M['sill'], F, -0.03, F.L + 0.03, COPE, CAP0, PAR_IN, 0.08, 'k')
    mesh.box(M['cap'], F, -0.05, F.L + 0.05, CAP0, CAP1, PAR_IN - 0.02, 0.12, 'k')
    mesh.box(M['sill'], F, -0.02, F.L + 0.02, 0.0, 0.45, 0.0, 0.04, 'kt')       # low cast-stone water table
    mesh.flat(M['sill'], F, -0.02, F.L + 0.02, 0.45, 0.0, 0.04)


def d2(p, q):
    return math.hypot(p[0] - q[0], p[1] - q[1])


def same(F, a, b):
    return (d2(F.a, a) < 0.6 and d2(F.b, b) < 0.6) or (d2(F.a, b) < 0.6 and d2(F.b, a) < 0.6)


P = merge_collinear(FOOT, 4.0)
edges = edges_out(P)
entrance = None
stats = {}
for F in edges:
    L = F.L
    fc = Face(F)
    if L < 4.5:                                             # saw-tooth jogs / notch returns
        if L >= 2.5:
            fc.upper(0, L, NARROW)
        fc.emit(); top(F); stats.setdefault('jog', 0); stats['jog'] += 1
        continue
    if same(F, (-170.4, 139.2), (-188.8, 130.5)):           # NE end: 7 columns of single tall windows
        n, bw = 7, L / 7
        for c in range(n):
            fc.upper(c * bw, (c + 1) * bw, SINGLE)
            fc.ground_punch(c * bw, (c + 1) * bw)
        fc.emit(); top(F); stats['ne_end'] = L
        continue
    if same(F, (-205.3, 157.0), (-170.4, 139.2)):           # SE face toward the plaza
        neA = d2(F.a, NE) < 1
        toU = (lambda s0, s1: (s0, s1)) if neA else (lambda s0, s1: (L - s1, L - s0))
        u0, u1 = toU(0, 2.6); fc.upper(u0, u1, WIDE); fc.ground_punch(u0, u1)
        u0, u1 = toU(2.6, 6.0); fc.upper(u0, u1, NARROW); fc.storefront(u0, u1)
        # light-grey 2-window bay group (floors 2-5), wide window on the top floor
        u0, u1 = toU(6.0, 9.8); eu = (u0 + u1) / 2
        for f in range(NUP - 1):
            y0 = G + f * FH + 0.45; y1 = y0 + 2.35
            a, b = eu - 1.625, eu + 1.625
            fc.holes.append((a, b, y0, y1))
            def bay(a=a, b=b, y0=y0, y1=y1):
                mesh.reveal(M['panel'], F, a, b, y0, y1, 0.2)
                mesh.rect(M['panel'], F, eu - 0.275, eu + 0.275, y0, y1, -0.2)
                mesh.window(F, a, eu - 0.275, y0, y1, 0.0, M, fw=0.06, fd=0.05, mv=(0.5,), mh=(0.62,), v=-0.2)
                mesh.window(F, eu + 0.275, b, y0, y1, 0.0, M, fw=0.06, fd=0.05, mv=(0.5,), mh=(0.62,), v=-0.2)
                mesh.box(M['panel'], F, a - 0.1, b + 0.1, y0 - 0.25, y0, -0.1, 0.05, 'k')   # panel apron / sill
            fc.fill.append(bay)
        fc.punched(u0, u1, G + (NUP - 1) * FH, WIDE)
        fc.storefront(u0, u1)
        rest0 = 9.8; n = round((L - rest0) / 2.9); bw = (L - rest0) / n
        for c in range(n):
            a, b = toU(rest0 + c * bw, rest0 + (c + 1) * bw)
            fc.upper(a, b, WIDE if c % 2 else NARROW)
            if c == 0:
                fc.storefront(a, b, door=True); entrance = (F, (a + b) / 2)
            elif c < 7:
                fc.storefront(a, b)
            else:
                fc.ground_punch(a, b)
        fc.emit(); top(F); stats['se'] = L
        continue
    # everything else: 2.9 m bays alternating wide / narrow; ribbon lounge stack within 5.2 m of the west knee
    n = max(1, round(L / 2.9)); bw = L / n
    rib = None
    for c in range(n):
        a, b = c * bw, (c + 1) * bw
        if d2(F.xz((a + b) / 2), KNEE) < 5.2:
            rib = (a if rib is None else min(rib[0], a), b if rib is None else max(rib[1], b))
            continue
        fc.upper(a, b, NARROW if c % 2 else WIDE)
        fc.ground_punch(a, b)
    if rib:
        r0, r1 = rib
        a, b = r0 + 0.15, r1 - 0.15
        nm = max(1, round((b - a) / 1.45))
        for f in range(NUP):
            y = G + f * FH
            y0, y1 = y + 0.85, (y + FH if f < NUP - 1 else TOPF) - 0.12
            fc.holes.append((a, b, y0, y1))
            def ribbon(y=y, y0=y0, y1=y1):
                mesh.window(F, a, b, y0, y1, 0.12, M, fw=0.07, fd=0.06, mv=[i / nm for i in range(1, nm)],
                            mh=(0.6,))
                mesh.box(M['sill'], F, a - 0.15, b + 0.15, y + 0.72, y + 0.85, -0.05, 0.1, 'k')   # light sill band
            fc.fill.append(ribbon)
        fc.storefront(r0, r1)
        fc.fill.append(lambda: mesh.box(M['wall'], F, r0 - 0.3, r1 + 0.3, G - 0.55, G - 0.1, 0.0, 0.7, 'k'))
        stats['ribbon'] = stats.get('ribbon', 0) + (r1 - r0)
    fc.emit(); top(F)
    stats['typical'] = stats.get('typical', 0) + 1

# ---- entrance canopy + downlights (sign text not legible in any reference: no lettering modelled)
if entrance:
    F, u = entrance
    mesh.box(M['cap'], F, u - 1.6, u + 1.6, 4.1, 4.3, 0.0, 1.4)
    for du in (-0.8, 0.8):
        mesh.box(M['lamp'], F, u + du - 0.17, u + du + 0.17, 4.07, 4.1, 0.73, 1.07, 't')

# ---- roof: deck inside the parapet, penthouse (BPDA box 26.2 m), white duct runs + vents (Esri / BPDA ortho)
deck = offset_poly(P, PAR_IN)
mesh.poly_flat(M['roof'], deck, DECK)
r7 = math.atan2(15.4, 31.8)
mesh.obox(M['mech'], -231.4, 200.3, 4.6, 4.6, DECK, 23.9, r7)
mesh.obox(M['panel'], -231.6, 200.5, 2.8, 2.8, 23.9, 26.2, r7)
mesh.obox(M['cap'], -231.6, 200.5, 3.0, 3.0, 26.2, 26.3, r7)
def duct(a, b, w=0.9, h=0.8):
    ang = math.atan2(b[1] - a[1], b[0] - a[0]); L = d2(a, b)
    mesh.obox(M['panel'], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, L, w, DECK + 0.3, DECK + 0.3 + h, ang)
    for t in (0.1, 0.9):        # duct stands
        mesh.obox(M['mech'], a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.15, w + 0.2, DECK, DECK + 0.3, ang)
duct((-207.5, 140.0), (-203.5, 141.8)); duct((-205.3, 141.0), (-202.5, 147.5))
duct((-237.2, 161.0), (-228.5, 164.6)); duct((-229.0, 164.2), (-227.8, 166.5))
duct((-240.0, 180.0), (-232.0, 181.5)); duct((-236.0, 180.8), (-236.6, 186.0))
for x, z in [(-196, 145), (-212, 151), (-222, 160), (-233, 172), (-240, 193), (-226, 207), (-218, 211), (-185, 137)]:
    mesh.obox(M['mech'], x, z, 0.7, 0.7, DECK, DECK + 0.6, 0.0)

objs = mesh.build(SLUG, col)
print('WVG', stats, 'zones', mesh.zones, 'objects', len(objs), 'tris', tri_count(objs))
bpy.ops.wm.save_mainfile()
