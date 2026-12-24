"""Rubenstein Hall (464 Huntington Ave): headless rebuild of every exterior facade as geometry.

run:  python3 -I research/buildings/rubenstein-hall/roof_prep.py      (only if facade-all.json changes; needs shapely)
      blender -b --python research/buildings/rubenstein-hall/facades.py
      (writes assets/blender/westvillage/rubenstein-hall.blend; then export with tools/blender/blend2glb.py)
Measurements: research/buildings/rubenstein-hall/spec.md + facade-all.json (edges, levels, axes, colours).
Three joined blocks: tan-brick U (basement + 4, parapet 14.0), grey limestone block (5 storeys, 17.0 / 17.3),
plain rear parts (cream 17.2 / red-brown 14.0 / white-painted Parker St 14.0). Edge numbering = facade-all.json.
"""
import os, sys, json, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import facadelib as fl
from facadelib import Geo, F

REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(REPO, 'assets', 'blender', 'westvillage', 'rubenstein-hall.blend')
J = json.load(open(os.path.join(HERE, 'facade-all.json')))
RP = json.load(open(os.path.join(HERE, 'roof_polys.json')))
RING, HOLE, C, LV, E = J['ring'], J['hole'], J['colours'], J['levels'], J['edges']

fl.reset_scene()
g = Geo(seed=464)
TAN = g.mat('brick_brown', '#9a8672', 0.88)   # round 2: f3_2 samples (brick / grey block = 0.80 0.71 0.62); C['tan'] #b9a084 read too light
GREY = g.mat('limestone_grey', '#bdbbb4', 0.8)          # C['grey'] #c9c4bc read too warm in game vs f5_1
RED = g.mat('brick_red', C['red'], 0.88)
CREAM = g.mat('brick_painted_cream', C['cream'], 0.85)
TAUPE = g.mat('brick_painted_taupe', '#958b7b', 0.88)
WHITE = g.mat('brick_painted_white', '#cdc9c0', 0.85)   # Parker St (f9_0/f9_1: grey-white, not cream)
BASE = g.mat('paint_base_grey', C['base'], 0.85)
TRIM = g.mat('cast_stone_trim', C['trim'], 0.8)
FRAME = g.mat('frame_dark', C['frame'], 0.6)
GLASS = g.mat('glass_rub', C['glass'], 0.12, 0.2)
GLIT = g.mat('glassLit_rub', '#46505a', 0.12, 0.2)
WOOD = g.mat('wood_door_red', C['wood'], 0.6)
ROOFM = g.mat('roof_membrane', '#77777a', 0.95)
STEEL = g.mat('steel_black', '#1c1c1e', 0.5, 0.6)
LAMP = g.mat('lamp_rub', '#fff1d6', 0.5, 0.0, emit='#ffd9a0', emit_strength=1.0)
LIT = 0.3


def rows(name):
    return [tuple(r) for r in LV[name]]


TAN_ROWS, HI_ROWS, GREY_ROWS = rows('tan_rows'), rows('hi_rows'), rows('grey_rows')
TC, GC = LV['tan_courses'], LV['grey_courses']
LOW_ROOF, LOW_TOP, HIGH_ROOF, HIGH_TOP, PAV_TOP, HI_PLAIN = (LV['low_roof'], LV['low_top'], LV['high_roof'],
                                                            LV['high_top'], LV['pav_top'], LV['hi_plain_top'])
# style: wall material, base band (h, mat), roof level, top (coping top), cornice layers, string courses, rows
STY = {
    'tan': dict(wall=TAN, base=(TC['base_band'], BASE), roof=LOW_ROOF, top=LOW_TOP, cornice=TC['cornice'],
                courses=[(TC['water_table'][0], TC['water_table'][1], 0.06), (TC['sill_course'][0], TC['sill_course'][1], 0.05)],
                rows=TAN_ROWS, lintel='stone', sill=True),
    'grey': dict(wall=GREY, base=(GC['plinth'][1], GREY), roof=HIGH_ROOF, top=HIGH_TOP, cornice=GC['cornice'],
                 courses=[(GC['belt'][0], GC['belt'][1], 0.10), (GC['sill_course'][0], GC['sill_course'][1], 0.06)],
                 rows=GREY_ROWS, lintel='surround', sill=True),
    'cream_hi': dict(wall=CREAM, base=None, roof=HIGH_ROOF, top=HI_PLAIN, cornice=[], courses=[], rows=HI_ROWS,
                     lintel=None, sill=True),
    'red': dict(wall=RED, base=None, roof=LOW_ROOF, top=LOW_TOP, cornice=[], courses=[], rows=TAN_ROWS,
                lintel='stone', sill=True),
    'cream_lo': dict(wall=WHITE, base=None, roof=LOW_ROOF, top=LOW_TOP, cornice=[], courses=[], rows=TAN_ROWS,
                     lintel=None, sill=True),
    'west': dict(wall=TAUPE, base=None, roof=HIGH_ROOF, top=HIGH_TOP, cornice=[], courses=[], rows=[], lintel=None, sill=False),
    'plain_lo': dict(wall=CREAM, base=None, roof=LOW_ROOF, top=LOW_TOP, cornice=[], courses=[], rows=[], lintel=None, sill=False),
    'plain_hi': dict(wall=CREAM, base=None, roof=HIGH_ROOF, top=HI_PLAIN, cornice=[], courses=[], rows=[], lintel=None, sill=False),
}


def edge(i, ring=RING, out=1):
    a, b = ring[i], ring[(i + 1) % len(ring)]
    return F(g, tuple(a), tuple(b), out)


def offset(f, d):
    """parallel frame d metres out of f (same u)"""
    a = (f.a[0] + f.n[0] * d, f.a[1] + f.n[1] * d)
    b = (a[0] + f.t[0] * f.L, a[1] + f.t[1] * f.L)
    o = F(g, a, b, 1)
    if o.n[0] * f.n[0] + o.n[1] * f.n[1] < 0:
        o = F(g, a, b, -1)
    return o


def sub(f, p, q):
    """frame on the segment p->q given in f's (u, d) coordinates, normal on the same side as f"""
    a, b = f.xz(*p), f.xz(*q)
    o = F(g, a, b, 1)
    if o.n[0] * f.n[0] + o.n[1] * f.n[1] < 0:
        o = F(g, a, b, -1)
    return o


# ------------------------------------------------------------------ openings
class Run:
    """one flat wall run (u0..u1 in its own frame f) of one style, with its openings and trims"""

    def __init__(self, f, u0, u1, st, top=None, y0=0.0, ext=(0.0, 0.0)):
        self.f, self.u0, self.u1, self.st = f, u0, u1, STY[st]
        self.name = st
        self.top = top or self.st['top']
        self.y0 = y0
        self.ext = ext                       # cornice extension at the ends (convex corners)
        self.ops = []                        # dicts: u0,u1,y0,y1,depth,arch,kind,...
        self.extra = []                      # callables run after the wall

    def win(self, c, w, sill, h, kind='dh', mull=0, arch=0.0, rec=0.12, lintel=None, sill_on=None, hood=False,
            surround=False, bal=False):
        if c - w / 2 < self.u0 - 1e-6 or c + w / 2 > self.u1 + 1e-6 or sill < self.y0:
            return
        self.ops.append(dict(u0=c - w / 2, u1=c + w / 2, y0=sill, y1=sill + h - arch, depth=rec, arch=arch,
                             kind=kind, mull=mull, sill_mat=TRIM if (self.st['sill'] if sill_on is None else sill_on) else self.st['wall'],
                             lintel=self.st['lintel'] if lintel is None else lintel, hood=hood, surround=surround, bal=bal,
                             sill_on=self.st['sill'] if sill_on is None else sill_on))

    def door(self, c, w, y0, h, arch, rec=0.35, leaf=WOOD, steps=0, step_h=0.3, surround=True, lantern=False):
        self.ops.append(dict(u0=c - w / 2, u1=c + w / 2, y0=y0, y1=y0 + h - arch, depth=rec, arch=arch, kind='door',
                             leaf=leaf, steps=steps, step_h=step_h, surround=surround, lantern=lantern, sill_mat=TRIM,
                             lintel=None, hood=False, bal=False, sill_on=False))

    def build(self):
        f, st, u0, u1 = self.f, self.st, self.u0, self.u1
        top = self.top
        cop = top - 0.08
        holes = [dict(o) for o in self.ops]
        # wall: base band + main wall (to the coping)
        yb = self.y0
        if st['base'] and st['base'][0] > yb:
            hb, mb = st['base']
            f.wall(mb, u0, u1, yb, hb, holes)
            yb = hb
        f.wall(st['wall'], u0, u1, yb, cop, holes)
        # coping (cast stone / metal) + parapet inner face
        f.box(TRIM, u0 - self.ext[0] * 0.3, u1 + self.ext[1] * 0.3, cop, top, -0.35, 0.05, skip=('back',))
        if top > st['roof'] + 0.05:
            f.quad(st['wall'], u0 + 0.3, u1 - 0.3, st['roof'], cop, -0.35, -1)
        # string courses (split around openings)
        for (y0, y1, pr) in st['courses']:
            hband(f, u0, u1, y0, y1, pr, TRIM if st['wall'] != GREY else GREY, holes)
        # cornice layers [y0, y1, projection]; extend over convex corners
        for (y0, y1, pr) in st['cornice']:
            f.box(TRIM if st['wall'] != GREY else GREY, u0 - self.ext[0] * pr, u1 + self.ext[1] * pr, y0, y1, -0.05, pr, skip=('back',))
        for o in self.ops:
            opening(f, o, st)
        for fn in self.extra:
            fn(self)


def hband(f, u0, u1, y0, y1, pr, mat, holes):
    cuts = sorted((h['u0'], h['u1']) for h in holes if h['y0'] < y1 and h['y1'] + h.get('arch', 0) > y0)
    s = u0
    for (a, b) in cuts + [(u1, u1)]:
        if a - s > 0.02:
            f.box(mat, s, a, y0, y1, -0.02, pr, skip=('back',))
        s = max(s, b)


def opening(f, o, st):
    u0, u1, y0, y1, rec, arch = o['u0'], o['u1'], o['y0'], o['y1'], o['depth'], o['arch']
    if o['kind'] == 'strip':          # plain dark recess (west walls): back face added by the run
        return
    if o['kind'] == 'door':
        # recessed door leaves (double, with glazed upper panels), fanlight in the arch
        d = -rec
        mid = (u0 + u1) / 2
        lh = min(y1 - y0, 2.4)
        for (a, b) in [(u0, mid), (mid, u1)]:
            f.box(o['leaf'], a + 0.02, b - 0.02, y0, y0 + lh, d - 0.04, d + 0.02, skip=('back', 'bot'))
            f.quad(GLIT, a + 0.15, b - 0.15, y0 + lh * 0.55, y0 + lh - 0.15, d + 0.025)
        if y1 > y0 + lh + 0.05:
            f.box(o['leaf'], u0, u1, y0 + lh, y0 + lh + 0.1, d - 0.04, d + 0.03, skip=('back',))
            f.quad(GLIT, u0 + 0.05, u1 - 0.05, y0 + lh + 0.1, y1, d)
        if arch > 0:
            f.poly(GLIT, f.arch_pts(u0 + 0.05, u1 - 0.05, y1, arch - 0.05, 10), d)
        if o['surround']:
            sw, sp = 0.28, 0.10
            f.box(TRIM, u0 - sw, u0, y0, y1, -0.02, sp, skip=('back',))
            f.box(TRIM, u1, u1 + sw, y0, y1, -0.02, sp, skip=('back',))
            if arch > 0:
                pin = f.arch_pts(u0, u1, y1, arch, 10)
                pout = f.arch_pts(u0 - sw, u1 + sw, y1, arch + sw, 10)
                for i in range(10):
                    f.poly(TRIM, [pin[i], pin[i + 1], pout[i + 1], pout[i]], sp)
                c = (u0 + u1) / 2
                f.box(TRIM, c - 0.15, c + 0.15, y1 + arch - 0.15, y1 + arch + sw + 0.1, -0.02, sp + 0.06, skip=('back',))  # keystone
                ytop = y1 + arch + sw
            else:
                f.box(TRIM, u0 - sw, u1 + sw, y1, y1 + sw, -0.02, sp, skip=('back',))
                ytop = y1 + sw
            # consoles + a small cornice over the door
            for s in (u0 - sw - 0.05, u1 + sw - 0.25):
                f.box(TRIM, s, s + 0.3, ytop - 0.6, ytop, -0.02, 0.28, skip=('back',))
            f.box(TRIM, u0 - sw - 0.2, u1 + sw + 0.2, ytop, ytop + 0.22, -0.02, 0.38, skip=('back',))
        if o['steps']:
            n, sh = o['steps'], o['step_h']
            for k in range(n):
                depth = 0.33 * (n - k)
                f.box(TRIM, u0 - 0.15, u1 + 0.15, k * sh, (k + 1) * sh, -0.02, depth, skip=('back', 'bot'))
        if o['lantern']:
            c = (u0 + u1) / 2
            f.box(STEEL, c - 0.02, c + 0.02, y1 + arch - 0.05, y1 + arch + 0.35, 0.0, 0.5)
            f.box(LAMP, c - 0.12, c + 0.12, y1 + arch - 0.45, y1 + arch - 0.05, 0.38, 0.62)
        return
    # window unit
    mull = o['mull']
    mu = [u0 + (u1 - u0) * k / (mull + 1) for k in range(1, mull + 1)]
    h = y1 - y0
    tr = [y0 + h * 0.52] if o['kind'] == 'dh' and h > 0.8 else []
    f.window(u0, u1, y0, y1, -o['depth'], FRAME, GLASS, fw=0.07, fd=0.08, mull_u=mu, trans_y=tr,
             mw=0.11 if mull else 0.05, glass_lit=GLIT, lit_p=LIT, arch=arch)
    if o['sill_on']:
        f.sill(TRIM, u0, u1, y0, h=0.09, out=0.07, back=-0.02, ext=0.07)
    lt = o['lintel']
    if lt == 'stone' and arch <= 0:
        f.box(TRIM, u0 - 0.15, u1 + 0.15, y1, y1 + 0.3, -0.02, 0.035, skip=('back',))
    if o['surround'] or lt == 'surround':
        sw = 0.12
        f.box(GREY, u0 - sw, u0, y0, y1, -0.02, 0.05, skip=('back', 'bot'))
        f.box(GREY, u1, u1 + sw, y0, y1, -0.02, 0.05, skip=('back', 'bot'))
        if arch > 0:
            pin = f.arch_pts(u0, u1, y1, arch, 10)
            pout = f.arch_pts(u0 - sw, u1 + sw, y1, arch + sw, 10)
            for i in range(10):
                f.poly(GREY, [pin[i], pin[i + 1], pout[i + 1], pout[i]], 0.05)
            c = (u0 + u1) / 2
            f.box(GREY, c - 0.12, c + 0.12, y1 + arch - 0.1, y1 + arch + sw + 0.08, -0.02, 0.09, skip=('back',))
        else:
            f.box(GREY, u0 - sw, u1 + sw, y1, y1 + sw, -0.02, 0.05, skip=('back',))
    if o['hood']:
        f.box(GREY, u0 - 0.3, u1 + 0.3, y1 + 0.18, y1 + 0.42, -0.02, 0.16, skip=('back',))
        f.box(GREY, u0 - 0.38, u1 + 0.38, y1 + 0.42, y1 + 0.52, -0.02, 0.24, skip=('back',))
        for s in (u0 - 0.3, u1 + 0.12):
            f.box(GREY, s, s + 0.18, y1 - 0.25, y1 + 0.18, -0.02, 0.14, skip=('back',))
    if o['bal']:
        # iron balconette across the window at the sill
        f.box(STEEL, u0 - 0.05, u1 + 0.05, y0 + 0.85, y0 + 0.9, 0.0, 0.35)
        f.box(STEEL, u0 - 0.05, u1 + 0.05, y0 - 0.1, y0 - 0.02, 0.0, 0.35)
        n = int((u1 - u0) / 0.12)
        for k in range(n + 1):
            u = u0 + (u1 - u0) * k / n
            f.box(STEEL, u - 0.01, u + 0.01, y0 - 0.02, y0 + 0.85, 0.31, 0.33, skip=('top', 'bot'))


def axis_windows(r, c, rows, w, mull=0, skip_rows=(), lintel=None, bal_rows=(), wb=None):
    for (name, sill, h) in rows:
        if name in skip_rows:
            continue
        if name == 'base':
            r.win(c, wb or min(w, 0.95 if mull == 0 else w), sill, h, kind='case', mull=mull if mull and w > 1.5 else 0,
                  lintel=False, sill_on=False, rec=0.1)
        else:
            r.win(c, w, sill, h, mull=mull, lintel=lintel, bal=name in bal_rows)


def returns(f, u, dP, topP, dQ, topQ, facing, mat):
    """end face of a protruding run at u (facing +1 = +t): region [0,dP]x[0,topP] minus [0,dQ]x[0,topQ]"""
    if dP > dQ + 1e-6:
        f.squad(mat, u, 0, topP, dQ, dP, facing)
    if topP > topQ + 1e-6 and min(dP, dQ) > 1e-6:
        f.squad(mat, u, topQ, topP, 0, min(dP, dQ), facing)


RUNS = []


def pieces(f, plist, start_nb=None, end_nb=None):
    """plist: [(u0, u1, d, style, top)] on edge frame f; creates the runs and the returns between them"""
    out = []
    for k, (u0, u1, d, st, top) in enumerate(plist):
        fo = offset(f, d) if d else f
        top = top or STY[st]['top']
        prv = plist[k - 1] if k else start_nb
        nxt = plist[k + 1] if k + 1 < len(plist) else end_nb
        ext = (1.0 if (prv is None or prv[2] < d) else 0.0, 1.0 if (nxt is None or nxt[2] < d) else 0.0)
        r = Run(fo, u0, u1, st, top=top, ext=ext)
        out.append(r)
        RUNS.append(r)
        # returns at both ends against the neighbour (or the plain corner d=0, same top)
        for (u, nb, fac) in [(u0, prv, -1), (u1, nxt, 1)]:
            nd, ntop = (nb[2], nb[4] or STY[nb[3]]['top']) if nb else (0.0, top)
            if d > nd + 1e-6 or top > ntop + 1e-6:
                returns(f, u, d, top, nd, ntop, fac, STY[st]['wall'])
    return out


def bay(f, u0, u1, deep, st, rows, w_front=1.1, w_side=0.6):
    """3-sided angled bay from (u0,0) out to depth `deep` and back to (u1,0) on edge frame f"""
    pts = [(u0, 0.0), (u0 + deep, deep), (u1 - deep, deep), (u1, 0.0)]
    rr = []
    for k in range(3):
        s = sub(f, pts[k], pts[k + 1])
        r = Run(s, 0, s.L, st, ext=(0.6, 0.6))
        c = s.L / 2
        axis_windows(r, c, rows, w_side if k != 1 else w_front, wb=w_side if k != 1 else 0.9)
        RUNS.append(r)
        rr.append(r)
    return rr


# ------------------------------------------------------------------ the tan U: edges 1-5 (Huntington + court)
def tan_axes(r, e, skip_f1=(), skip_base=()):
    for c in e.get('single', []):
        axis_windows(r, c, [x for x in TAN_ROWS if not ((x[0] == 'f1' and c in skip_f1) or (x[0] == 'base' and c in skip_base))], 1.0)
    for c in e.get('triple', []):
        axis_windows(r, c, TAN_ROWS, 2.7, mull=2, wb=2.0)


# edge 1: E wing front. pavilion 0-4.4 (triple 2.2), singles, entrance at 6.075 (drops f1 5.4 / 6.75), bay 10.7-14.9
e = E['1']; f1 = edge(1)
dr = [x for ent in e['entrance'] for x in ent['drop']]
p1 = pieces(f1, [(0.0, 4.4, 0.3, 'tan', None), (4.4, 10.7, 0.0, 'tan', None)], end_nb=(10.7, 14.9, 0.0, 'tan', None))
tan_axes(p1[0], e)
tan_axes(p1[1], e, skip_f1=dr, skip_base=dr)
for ent in e['entrance']:
    p1[1].door(ent['u'], 1.5, 0.9, 3.1, 0.75, steps=3)
bay(f1, 10.7, 14.9, 0.9, 'tan', TAN_ROWS)

# edge 2 / 4: court side walls, 7 single axes each
for i in ('2', '4'):
    fi = edge(int(i))
    (r,) = pieces(fi, [(0.0, fi.L, 0.0, 'tan', None)])
    tan_axes(r, E[i])

# edge 3: court back wall: central entrance (lit lantern) under triples with iron balconettes, 2 singles
e = E['3']; f3 = edge(3)
(r3,) = pieces(f3, [(0.0, f3.L, 0.0, 'tan', None)])
for c in e['single']:
    axis_windows(r3, c, TAN_ROWS, 1.0)
for c in e['triple_bal']:
    axis_windows(r3, c, TAN_ROWS, 2.7, mull=2, skip_rows=('base', 'f1'), bal_rows=('f2', 'f3', 'f4'))
for ent in e['entrance']:
    r3.door(ent['u'], 1.8, 0.6, 2.9, 0.9, steps=2, lantern=True)

# edge 5: W wing front (tan, 0-14.6) + grey limestone block (14.6-36.45)
e = E['5']; f5 = edge(5); gy = e['grey']
dr = [x for ent in e['entrance'] for x in ent['drop']]
bay(f5, 0.0, 4.2, 0.9, 'tan', TAN_ROWS)
p5 = pieces(f5, [(4.2, 10.2, 0.0, 'tan', None), (10.2, 14.6, 0.3, 'tan', None), (14.6, 19.4, 0.3, 'grey', PAV_TOP),
                 (19.4, 31.65, 0.0, 'grey', None), (31.65, 36.45, 0.3, 'grey', PAV_TOP)],
            start_nb=(0, 4.2, 0.0, 'tan', None))
tan_axes(p5[0], e, skip_f1=dr, skip_base=dr)
tan_axes(p5[1], e)
for ent in e['entrance']:
    p5[0].door(ent['u'], 1.5, 0.9, 3.1, 0.75, steps=3)
GR = {n: (s, h) for (n, s, h) in GREY_ROWS}
door_c = gy['door']
centre = gy['centre']
for r in p5[2:]:
    for c in gy['triples']:                                   # pavilion triples (hoods on f2 and f4)
        s, h = GR['g']; r.win(c, 2.6, s, h, mull=2, arch=0.45, surround=True)
        for n in ('f2', 'f3', 'f4'):
            s, h = GR[n]; r.win(c, 2.6, s, h, mull=2, surround=True, hood=n in ('f2', 'f4'))
        s, h = GR['f5']; r.win(c, 2.6, s, h, mull=2, surround=True)
    for c in gy['narrow']:
        for n in ('g', 'f2', 'f3', 'f4', 'f5'):
            s, h = GR[n]; r.win(c, 0.6, s, h, kind='case', surround=True)
    for c in centre:
        near_door = abs(c - door_c) < 1.0
        if not near_door:
            s, h = GR['g']; r.win(c, 1.0, s, h, arch=0.5, surround=True)
        for n in ('f2', 'f4'):
            s, h = GR[n]; r.win(c, 1.0, s, h, surround=True)
        s, h = GR['f3']; r.win(c, 1.0, s, h, arch=0.5 if near_door else 0.0, surround=True)
        s, h = GR['f5']; r.win(c, 1.0, s, h + 0.43, arch=0.5, surround=True)
pg = p5[3]
pg.door(door_c, 1.9, 0.3, 4.25, 0.95, rec=0.45, steps=1, step_h=0.3)


def rustication(r):
    """horizontal rusticated joints on the grey ground storey (plinth 0.6 to the belt at 5.0)"""
    y = GC['plinth'][1] + 0.55
    while y < GC['belt'][0] - 0.1:
        hband(r.f, r.u0, r.u1, y, y + 0.05, 0.03, GREY, r.ops)
        y += 0.55
    r.f.box(GREY, r.u0, r.u1, 0.0, GC['plinth'][1], -0.02, 0.08, skip=('back',))


def dentils(r):
    y0 = GC['cornice'][1][0]
    n = int((r.u1 - r.u0) / 0.45)
    for k in range(n):
        u = r.u0 + 0.2 + k * 0.45
        r.f.box(GREY, u, u + 0.2, y0 - 0.22, y0, -0.02, 0.22, skip=('back', 'top'))


def cartouche(r):
    c = door_c
    r.f.box(GREY, c - 0.75, c + 0.75, GC['belt'][1], GC['belt'][1] + 0.45, -0.02, 0.22, skip=('back',))
    r.f.box(GREY, c - 0.4, c + 0.4, GC['belt'][1] + 0.45, GC['belt'][1] + 0.75, -0.02, 0.16, skip=('back',))


for r in p5[2:]:
    r.extra += [rustication]          # dentils dropped: zone C (cornice at 16 m) reads as a plain extrusion
    if r.top > HIGH_TOP:            # raised pavilion parapet panel
        r.extra.append(lambda r: r.f.box(GREY, r.u0 + 0.4, r.u1 - 0.4, 16.75, 17.1, -0.02, 0.06, skip=('back',)))
pg.extra.append(cartouche)

# ------------------------------------------------------------------ west end walls (6, 7): blank, dark recessed strip
f6 = edge(6)
s0, s1 = E['6']['strip']
r6 = Run(f6, 0, f6.L, 'west', ext=(1, 0)); RUNS.append(r6)
r6.ops.append(dict(u0=s0, u1=s1, y0=0.0, y1=HIGH_TOP - 0.6, depth=0.3, arch=0, kind='strip', sill_mat=FRAME))
r6.extra.append(lambda r: r.f.quad(FRAME, s0, s1, 0, HIGH_TOP - 0.6, -0.3))
f7 = edge(7)
RUNS.append(Run(f7, 0, f7.L, 'west', ext=(0, 1)))

# ------------------------------------------------------------------ south (8): cream high block 0-23.0, red 23.0-47.4
e = E['8']; f8 = edge(8)
r8a = Run(f8, 0, e['red']['u0'], 'cream_hi', ext=(1, 0)); RUNS.append(r8a)
r8b = Run(f8, e['red']['u0'], f8.L, 'red', ext=(0, 1)); RUNS.append(r8b)
for c in e['axes']:
    axis_windows(r8a, c, HI_ROWS, 0.95)
for c in e['red']['axes']:
    axis_windows(r8b, c, TAN_ROWS, 0.95)


FE = tuple(E['8']['fire_escape'])


def fire_escape(r):
    f = r.f
    a, b = FE
    lv = [s - 0.75 for (n, s, h) in HI_ROWS if n != 'base']
    for k, y in enumerate(lv):
        f.box(STEEL, a, b, y - 0.06, y, 0.0, 1.1)                                   # platform
        f.box(STEEL, a, b, y + 0.95, y + 1.0, 1.05, 1.12)                           # rail
        for s in (a, b - 0.05):
            f.box(STEEL, s, s + 0.05, y + 0.95, y + 1.0, 0.0, 1.1)
        n = int((b - a) / 0.3)
        for j in range(n + 1):
            u = a + (b - a) * j / n
            f.box(STEEL, u - 0.012, u + 0.012, y, y + 0.95, 1.07, 1.1, skip=('top', 'bot'))
        f.box(STEEL, a - 0.06, a, y - 0.2, y + 1.0, 0.0, 0.08)                      # brackets
        f.box(STEEL, b, b + 0.06, y - 0.2, y + 1.0, 0.0, 0.08)
        if k + 1 < len(lv):                                                         # inclined stair to the next level
            y2 = lv[k + 1]
            for dd in (0.35, 0.95):
                f.poly(STEEL, [(a + 0.3, y), (b - 0.3, y2), (b - 0.3, y2 + 0.18), (a + 0.3, y + 0.18)], dd)


r8a.extra.append(fire_escape)

# ------------------------------------------------------------------ Parker St (9): white-painted brick, steel door
e = E['9']; f9 = edge(9)
r9 = Run(f9, 0, f9.L, 'cream_lo', ext=(1, 1)); RUNS.append(r9)
for c in e['axes']:
    axis_windows(r9, c, TAN_ROWS, 0.95)
r9.door(e['door'], 1.0, 0.0, 2.2, 0.0, rec=0.12, leaf=STEEL, steps=0, surround=False)

# ------------------------------------------------------------------ party wall (0) and the east notch above Burstein
BY = 4.0                                                         # Burstein roof: below this the walls are hidden
f0 = edge(0)
RUNS.append(Run(f0, 0, f0.L, 'plain_lo', ext=(0, 0)))
RUNS[-1].y0 = BY
for i in (10, 11, 12, 13):
    fi = edge(i)
    r = Run(fi, 0, fi.L, 'plain_lo', ext=(0, 0)); r.y0 = BY; RUNS.append(r)
    for c in E[str(i)].get('axes', []):
        axis_windows(r, c, [x for x in TAN_ROWS if x[1] > BY + 0.3], 0.95)

# ------------------------------------------------------------------ light well (OSM hole): plain painted brick
hc = (sum(p[0] for p in HOLE) / 4, sum(p[1] for p in HOLE) / 4)
for i in range(4):
    a, b = HOLE[i], HOLE[(i + 1) % 4]
    fh = F(g, tuple(a), tuple(b), 1)
    m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    if (hc[0] - m[0]) * fh.n[0] + (hc[1] - m[1]) * fh.n[1] < 0:
        fh = F(g, tuple(a), tuple(b), -1)
    west = abs(a[0] - (-340.9)) < 0.01 and abs(b[0] - (-343.8)) < 0.01
    RUNS.append(Run(fh, 0, fh.L, 'plain_hi' if west else 'plain_lo', ext=(0, 0)))

# ------------------------------------------------------------------ high block walls facing the low roof (split line)
for (a, b, top) in [((-344.51, 153.52), (-343.8, 165.7), HIGH_TOP), ((-340.9, 171.3), (-335.69, 179.71), HI_PLAIN)]:
    fs = F(g, a, b, 1)
    # the low part lies to the east: make the normal point east
    if fs.n[0] < 0:
        fs = F(g, a, b, -1)
    r = Run(fs, 0, fs.L, 'plain_hi', top=top, ext=(0, 0)); r.y0 = LOW_ROOF; RUNS.append(r)

for r in RUNS:
    r.build()

# ------------------------------------------------------------------ roofs + roof units
for p in RP['low']:
    g.prism(ROOFM, p, LOW_ROOF - 0.02, LOW_ROOF, top=True, sides=False)
for p in RP['high']:
    g.prism(ROOFM, p, HIGH_ROOF - 0.02, HIGH_ROOF, top=True, sides=False)
for u in J['roof_units']:
    poly = u['poly']
    xs = [q[0] for q in poly]; zs = [q[1] for q in poly]
    base = HIGH_ROOF if u['name'] == 'penthouse' else LOW_ROOF
    g.prism(CREAM, poly, base, u['top'], top='cap' not in u, top_mat=ROOFM)
    if 'cap' in u:                                 # pyramid cap on the penthouse
        cx, cz = sum(xs) / 4, sum(zs) / 4
        q = poly if fl.signed_area(poly) < 0 else poly[::-1]
        for i in range(4):
            (ax, az), (bx, bz) = q[i], q[(i + 1) % 4]
            g.face(ROOFM, [(bx, u['top'], bz), (ax, u['top'], az), (cx, u['cap'], cz)])
for (x, z) in J['vents']:
    base = HIGH_ROOF if x < -340 else LOW_ROOF
    g.cylinder(TRIM, x, z, 0.25, base, base + 0.8, n=8)

ob, used = g.build('rubenstein_hall')
ob = fl.join_and_save([ob], 'rubenstein_hall', OUT)
tris, mats = fl.stats(ob)
print('RUBENSTEIN tris', tris, 'materials', mats)
