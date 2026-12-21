"""Ruggles Station zone 'circulation' (prefix VC_). Z2 vertical circulation: all stairs, escalators, elevators (+ wells, STAIR_ ramps).
Brief: research/interiors/ruggles-station/zone-circulation.md; notes: research/interiors/ruggles-station/circulation-notes.md.
Rules: every object name starts with VC_ (helpers: COL_VC_*, WALK_VC_*, STAIR_VC_*); positions from G (georef)
only (G.node / G.vert / G.area / G.Y); materials from M only; geometry helpers from K (kit).

Sources per element (details, photo readings and open questions in circulation-notes.md):
  tops           GTFS top / lobby node of every flight (G.node), +- 3 m; run direction = top -> GTFS bottom node
  rise           G.Y levels; riser count = round(rise / G.RISER); going 0.28; landing every <= 18 risers (brief)
  runs           extended AWAY from the top node when the game rise differs from the real one (brief, #34)
  widths         plan.json vertical records (G.vert(id)['width'])
  escalators     30 deg incline (brief), 0.8 m flat (2 flat steps + comb) at both ends, 1.6 m overall / 1.0 m step band
  elevators      GTFS lobby node; 2.4 x 2.4 m shaft (Z1 deck holes), stainless + glass (Orange Line elevator photos
                 July 2021), E728 tiled / concrete (Elevator 728 June 2025); doors from the OSM footways at each level
  wells          liners from the deck soffit (C - deck) down to the OL / CR hall ceiling (P + 4.0, Z3) on Z3's ceiling
                 HOLES rectangles (zone_below.py, lead update 2026-12-21), clipped at the deck SW edge U 1.5 (open there)
Forsyth order (lead update 2026-12-21, July 2021 photo, OSM ways 677137795 / 301735117): ESC138 SW (GTFS line), E851
middle (GTFS node), S_FORSYTH NE of E851. FORSYTH_STAIR 'photo' (default) | 'gtfs' (legacy GTFS stair line, rejected).
"""
import json, math, pathlib

FORSYTH_STAIR = __import__('os').environ.get('VC_FORSYTH', 'photo')   # env override for scratch compares only

GOING = 0.28          # brief: going 0.28-0.30
MAXR = 18             # brief: intermediate landing every <= 18 risers
LAND = 1.25           # straight-run landing depth (>= 48 in / 1.22 m, IBC 1011.6)
STRUCT = 0.35         # stair structure depth under the top nosing (visual)
HEAD = 2.1            # headroom used for well lengths
ESC_ANG = math.radians(30.0)
ESC_W = 1.6           # escalator overall width (balustrade to balustrade outside)
ESC_STEP = 1.0        # step band width
ESC_FLAT = 0.8        # flat steps + comb plate at each end
SHAFT = 2.4           # elevator shaft (matches Z1's deck holes)
CEIL_P = 4.0          # Z3 hall ceiling above P (zone-below.md)
U_SW_EDGE = 1.5       # main deck SW edge (lane A; G.area('main_deck'))
RAIL_H = 1.1          # guard COL height above the pitch line (brief)
# Z3's ceiling holes (zone_below.py HOLES, RUN_CP 16, printed by its build: '[zone below] ceiling holes'); Z3 is frozen
# lead 2026-12-21 (review-circulation r1): Z3 OLN hole opened +1.0 m to U 38.44
Z3_HOLES = {'OLN': (24.2, 38.44, 19.3, 24.2), 'OLS': (0.5, 12.1, 19.4, 24.5), 'CR': (0.5, 13.0, 35.35, 39.85)}

_G = _M = _K = None
_LOG = {}


# =================================================================== plan frame helpers
def unit(du, dv):
    L = math.hypot(du, dv); return (du / L, dv / L)

class Fr:
    """local frame: origin o (u, v), axis d (unit, run direction going DOWN), lateral n = (-d_v, d_u)"""
    def __init__(self, o, d):
        self.o = o; self.d = unit(*d); self.n = (-self.d[1], self.d[0])
    def p(self, s, l=0.0):
        return (self.o[0] + self.d[0] * s + self.n[0] * l, self.o[1] + self.d[1] * s + self.n[1] * l)
    def sl(self, uv):
        du, dv = uv[0] - self.o[0], uv[1] - self.o[1]
        return (du * self.d[0] + dv * self.d[1], du * self.n[0] + dv * self.n[1])


class MB:
    """mesh accumulator: plan (u, v, y) vertices; flush() makes one object"""
    def __init__(self):
        self.v = []; self.f = []
    def add(self, verts, faces):
        k = len(self.v); self.v += verts; self.f += [[k + i for i in fc] for fc in faces]
    def extrude(self, fr, prof, l0, l1):
        """closed (s, y) profile polygon extruded laterally l0..l1"""
        m = len(prof)
        vs = [(*fr.p(s, l0), y) for s, y in prof] + [(*fr.p(s, l1), y) for s, y in prof]
        fs = [list(range(m)), list(range(2 * m - 1, m - 1, -1))]
        for i in range(m):
            j = (i + 1) % m; fs.append([i, j, m + j, m + i])
        self.add(vs, fs)
    def box(self, fr, s0, s1, l0, l1, y0, y1):
        self.extrude(fr, [(s0, y0), (s1, y0), (s1, y1), (s0, y1)], l0, l1)
    def beam(self, a, b, w, h):
        """parallelepiped between plan points a, b = (u, v, y): w horizontal (perpendicular in plan), h vertical"""
        du, dv = b[0] - a[0], b[1] - a[1]; L = math.hypot(du, dv)
        nu, nv = (0.0, 1.0) if L < 1e-6 else (-dv / L, du / L)
        vs = []
        for P in (a, b):
            for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                vs.append((P[0] + nu * w / 2 * i, P[1] + nv * w / 2 * i, P[2] + h / 2 * j))
        fs = [[0, 1, 2, 3], [7, 6, 5, 4]] + [[k, (k + 1) % 4, 4 + (k + 1) % 4, 4 + k] for k in range(4)]
        self.add(vs, fs)
    def flush(self, name, mat):
        if not self.f: return None
        import bpy, bmesh
        me = bpy.data.meshes.new(name); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
        bm = bmesh.new(); bv = []
        for u, v, y in self.v:
            x, z = _G.W(u, v); bv.append(bm.verts.new((x, -z, y)))
        for fc in self.f:
            try: bm.faces.new([bv[i] for i in fc])
            except ValueError: pass
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me); bm.free()
        if mat is not None: me.materials.append(mat)
        self.v = []; self.f = []
        return o


class Mats:
    """one MB per material for an element; flush all as <name>_<key>"""
    def __init__(self, name):
        self.name = name; self.b = {}
    def __getitem__(self, key):
        return self.b.setdefault(key, MB())
    def flush(self):
        for k, mb in self.b.items(): mb.flush(f'{self.name}_{k}', _M[k])


def col(name, fr, s0, s1, l, t, y0, y1, out):
    """COL_ box along the frame from s0 to s1 at lateral l, thickness t toward out (+1 = +n, -1 = -n)"""
    a, b = fr.p(s0, l), fr.p(s1, l)
    _G.useg(f'COL_{name}', None, a, b, t, y0, y1, side=out)

def walk(name, fr, s0, s1, l0, l1, y):
    _G.useg(f'WALK_{name}', None, fr.p(s0, l0), fr.p(s1, l0), l1 - l0, y - 0.05, y, side=1)

def ramp(name, fr, s_top, s_bot, l0, l1, y_top, y_bot):
    """STAIR_ ramp: rises from s_bot (y_bot) to s_top (y_top), width l0..l1"""
    lc = (l0 + l1) / 2
    _G.useg_dir(f'STAIR_{name}', None, fr.p(s_bot, lc), fr.p(s_top, lc), l1 - l0, y_bot, y_top)


# =================================================================== stairs
def split(n):
    k = max(1, math.ceil(n / MAXR)); base = n // k; extra = n - base * k
    return [base + (1 if i < extra else 0) for i in range(k)]

def stair(sid, fr, s0, y_top, y_bot, width, sides=('wall', 'wall'), tread='concrete', side_mat='concrete',
          land=LAND, nosing=True, flights=None, cheek_h=1.0, foot_pad=None):
    """Straight stair descending along +s from the top nosing at s0 (y_top) to y_bot. Returns geometry info.
    sides = (style at -n, style at +n): 'wall' (solid cheek to pitch + cheek_h, side_mat), 'rail' (posts + rails),
    'kerb' (low cheek 0.35 + rail), 'hand' (handrail only, shared with a neighbour)."""
    rise = y_top - y_bot
    n = max(1, round(rise / _G.RISER)); r = rise / n
    fl = flights or split(n)
    hw = width / 2; cw = hw - (0.15 if sides[0] in ('wall', 'kerb') else 0.05)   # clear half width (symmetric)
    mats = Mats(f'VC_{sid}')
    segs = []                                     # [(kind, sa, sb, ya, yb)] along the run
    s, y = s0, y_top
    for i, m in enumerate(fl):
        sa, ya = s, y
        sb = sa + (m - 1) * GOING; yb = ya - m * r
        segs.append(('flight', sa, sb, ya, yb, m))
        s, y = sb, yb
        if i < len(fl) - 1:
            segs.append(('land', s, s + land, y, y, 0)); s += land
    s_end = s                                     # last riser (foot) position
    # ---- visual treads (stepped profile per flight) + landings + nosings
    for kind, sa, sb, ya, yb, m in segs:
        if kind == 'flight':
            prof = []
            for i in range(1, m):
                prof += [(sa + (i - 1) * GOING, ya - i * r), (sa + i * GOING, ya - i * r)]
            prof += [(sa + (m - 1) * GOING, ya - m * r), (sa, ya - STRUCT)]
            if len(prof) >= 3: mats[tread].extrude(fr, prof, -hw, hw)
            if nosing:
                for i in range(1, m):
                    mats['tactile'].box(fr, sa + i * GOING - 0.07, sa + i * GOING, -cw, cw, ya - i * r, ya - i * r + 0.008)   # down-edge nosing
        else:
            mats[tread].box(fr, sa, sb, -hw, hw, ya - 0.3, ya)
    # ---- pitch line (feet height) along s
    def pitch(sq):
        for kind, sa, sb, ya, yb, m in segs:
            if kind == 'land' and sa <= sq <= sb: return ya
            if kind == 'flight' and sa - 1e-6 <= sq <= sb + GOING + 1e-6:
                return max(yb, ya - (sq - sa) * r / GOING)
        return y_bot if sq > s0 else y_top
    def soffit(sq):
        for kind, sa, sb, ya, yb, m in segs:
            if kind == 'land' and sa <= sq <= sb: return ya - 0.3
            if kind == 'flight' and sa - 1e-6 <= sq <= sb + 1e-6:
                return ya - STRUCT + (sq - sa) / max(sb - sa, 1e-6) * (yb - (ya - STRUCT))
        return y_bot
    # ---- sides (visual)
    for side_i, (style, sg) in enumerate(zip(sides, (-1, 1))):
        l_in, l_out = (sg * (hw - 0.15), sg * hw) if style in ('wall', 'kerb') else (sg * hw, sg * hw)
        hcheek = cheek_h if style == 'wall' else 0.35
        if style in ('wall', 'kerb'):
            for kind, sa, sb, ya, yb, m in segs:
                se = sb if kind == 'land' else sb
                prof = [(sa, pitch(sa) + hcheek), (se, pitch(se) + hcheek), (se, soffit(se) if kind == 'flight' else ya - 0.3),
                        (sa, soffit(sa) if kind == 'flight' else ya - 0.3)]
                if kind == 'flight':   # cheek follows the pitch (nosing) line, top end flush with the flight start
                    prof = [(sa, ya + hcheek), (sb, pitch(sb) + hcheek), (sb, yb - 0.02), (sa, ya - STRUCT)]
                mats[side_mat].extrude(fr, prof, min(l_in, l_out), max(l_in, l_out))
        # handrail (stainless) at pitch + 0.9 (on posts for 'rail'/'kerb'; on the wall face for 'wall'/'hand')
        lh = sg * (hw - 0.22) if style in ('wall',) else sg * (hw - 0.08)
        hh = 0.9
        for kind, sa, sb, ya, yb, m in segs:
            se = sb + (GOING if kind == 'flight' else 0.0)
            a = (*fr.p(sa, lh), pitch(sa) + hh); b = (*fr.p(se, lh), pitch(se) + hh)
            mats['stainless'].beam(a, b, 0.05, 0.05)
            if style in ('rail', 'kerb'):
                L = se - sa; k = max(1, round(L / 1.5)); yb0 = 0.35 if style == 'kerb' else 0.0
                for j in range(k + 1):
                    sq = sa + L * j / k; yq = pitch(sq)
                    mats['stainless'].beam((*fr.p(sq, lh), yq + (yb0 + hh) / 2), (*fr.p(sq + 0.001, lh), yq + (yb0 + hh) / 2),
                                           0.05, hh - yb0)
                if style == 'rail':   # mid rail
                    mats['stainless'].beam((a[0], a[1], a[2] - 0.45), (b[0], b[1], b[2] - 0.45), 0.03, 0.03)
    mats.flush()
    # ---- helpers: ramps (one per flight), landings, top strip, side COL
    for i, (kind, sa, sb, ya, yb, m) in enumerate(segs):
        if kind == 'flight':
            ramp(f'VC_{sid}_{i}', fr, sa, sb + GOING, -cw, cw, ya, yb)
        else:
            walk(f'VC_{sid}_land_{i}', fr, sa - 0.03, sb + 0.03, -cw, cw, ya)
    walk(f'VC_{sid}_top', fr, s0 - 0.6, s0 + 0.03, -cw, cw, y_top)
    if foot_pad:
        walk(f'VC_{sid}_foot', fr, s_end + GOING - 0.03, s_end + GOING + foot_pad, -cw, cw, y_bot)
    ncol = 0
    for kind, sa, sb, ya, yb, m in segs:
        se = sb + (GOING if kind == 'flight' else 0.0)
        parts = 1 if kind == 'land' else (3 if se - sa > 3.5 else 2)
        for j in range(parts):
            qa = sa + (se - sa) * j / parts; qb = sa + (se - sa) * (j + 1) / parts
            ytop = max(pitch(qa), pitch(qb)) + RAIL_H
            ylo = min(pitch(qa), pitch(qb))
            ybot = y_bot - 0.1 if abs(ylo - y_bot) < 0.6 else ylo - 1.0
            for sg in (-1, 1):
                col(f'VC_{sid}_side_{ncol}', fr, qa, qb, sg * (cw + 0.01), 0.12, ybot, ytop, sg)
                ncol += 1
    info = {'n': n, 'r': round(r, 4), 'flights': fl, 's0': s0, 's_end': s_end, 's_ramp_end': s_end + GOING,
            'top_uv': [round(c, 2) for c in fr.p(s0)], 'foot_uv': [round(c, 2) for c in fr.p(s_end)],
            'width': width, 'pitch': pitch, 'segs': segs}
    return info


# =================================================================== escalators
def escalator(eid, fr, s0, y_top, y_bot):
    """escalator descending along +s from its top comb at s0; walkable both ways (STAIR_ + WALK_ flats)"""
    rise = y_top - y_bot; t = math.tan(ESC_ANG)
    sa = s0 + ESC_FLAT; sb = sa + rise / t; se = sb + ESC_FLAT
    def Y(s):
        return y_top if s <= sa else (y_bot if s >= sb else y_top - (s - sa) * t)
    mats = Mats(f'VC_{eid}')
    hs = ESC_STEP / 2; hw = ESC_W / 2
    # step band (stepped at 0.4 m going on the incline)
    nst = max(1, round((sb - sa) / 0.4)); g = (sb - sa) / nst; rr = rise / nst
    prof = [(s0 - 0.3, y_top + 0.01), (sa, y_top + 0.01)]
    for i in range(1, nst + 1):
        prof += [(sa + (i - 1) * g + 0.0, y_top - (i - 1) * rr - rr + 0.01), (sa + i * g, y_top - i * rr + 0.01)]
    top_edge = prof[:2 + 2 * nst] + [(se + 0.3, y_bot + 0.01)]
    under = [(se + 0.3, y_bot - 0.3), (sb, y_bot - 0.3), (sa, y_top - 0.3), (s0 - 0.3, y_top - 0.3)]
    mats['grille'].extrude(fr, top_edge + under, -hs, hs)
    # truss / cladding below the step band, both sides out to the balustrade line (stainless)
    tr = [(s0 - 0.3, y_top - 0.02), (sa, y_top - 0.02), (sb, y_bot - 0.02), (se + 0.3, y_bot - 0.02),
          (se + 0.3, y_bot - 1.0), (sb + 0.6, y_bot - 1.0), (sa + 0.6, y_top - 1.0 - 0.6 * t), (s0 - 0.3, y_top - 1.0)]
    for sg in (-1, 1):
        mats['stainless'].extrude(fr, tr, min(sg * hs, sg * hw), max(sg * hs, sg * hw))
    # comb / floor plates
    for (p0, p1, yy) in ((s0 - 0.3, sa, y_top), (sb, se + 0.3, y_bot)):
        mats['stainless'].box(fr, p0, p1, -hw, hw, yy - 0.02, yy + 0.012)
    # balustrade panels (stainless, solid: Forsyth July 2021) and black handrails
    path = [s0 - 0.1, sa, sb, se + 0.1]
    for sg in (-1, 1):
        l0, l1 = sorted((sg * (hs + 0.04), sg * (hs + 0.14)))
        up = [(s, Y(s) + 0.95) for s in path]; lo = [(s, Y(s) + 0.01) for s in reversed(path)]
        mats['stainless'].extrude(fr, up + lo, l0, l1)
        lh = sg * (hs + 0.09)
        for a, b in zip(path, path[1:]):
            mats['grille'].beam((*fr.p(a, lh), Y(a) + 1.0), (*fr.p(b, lh), Y(b) + 1.0), 0.09, 0.09)
        # newel ends (half discs approximated by a short block)
        for s_, yy in ((s0 - 0.1, y_top), (se + 0.1, y_bot)):
            mats['grille'].box(fr, s_ - 0.25 if s_ < sa else s_, s_ if s_ < sa else s_ + 0.25, l0, l1, yy + 0.05, yy + 1.0)
    mats.flush()
    # helpers
    cw = hs
    walk(f'VC_{eid}_top', fr, s0 - 0.6, sa + 0.03, -cw, cw, y_top)
    ramp(f'VC_{eid}_inc', fr, sa, sb, -cw, cw, y_top, y_bot)
    walk(f'VC_{eid}_bot', fr, sb - 0.03, se + 0.6, -cw, cw, y_bot)
    k = 0
    for qa, qb in ((s0 - 0.4, sa), (sa, sa + (sb - sa) / 3), (sa + (sb - sa) / 3, sa + 2 * (sb - sa) / 3), (sa + 2 * (sb - sa) / 3, sb),
                   (sb, se + 0.35)):
        ytop = max(Y(qa), Y(qb)) + RAIL_H; ybot = min(Y(qa), Y(qb)) - (0.1 if min(Y(qa), Y(qb)) <= y_bot + 0.6 else 1.0)
        for sg in (-1, 1):
            col(f'VC_{eid}_bal_{k}', fr, qa, qb, sg * (hs + 0.03), 0.12, ybot, ytop, sg); k += 1
    return {'s0': s0, 's_inc0': sa, 's_inc1': sb, 's_end': se, 'top_uv': [round(c, 2) for c in fr.p(s0)],
            'foot_uv': [round(c, 2) for c in fr.p(se)], 'Y': Y}


# =================================================================== elevators
def elevator(eid, c, axis, levels, doors, style='glass', size=(SHAFT, SHAFT), top_extra=3.0):
    """shaft centred at c (u, v), local frame axis (s along `axis`), lateral size[0] x along size[1].
    levels: served floor y's (low..high); doors: {y: (ds, dl)} door face direction per level in the local frame."""
    fr = Fr(c, axis)
    la, sa = size[0] / 2, size[1] / 2
    y0, y1 = min(levels), max(levels) + top_extra
    mats = Mats(f'VC_{eid}')
    pw = 0.22
    wallmat = 'stainless' if style == 'glass' else 'concrete'
    if style == 'glass':
        # corner piers
        for cs in (-sa, sa - pw):
            for cl in (-la, la - pw):
                mats['stainless'].box(fr, cs, cs + pw, cl, cl + pw, y0, y1)
        # glazing (inset) + stainless kick bands at each served level + top cap
        mats['glass'].box(fr, -sa + 0.06, sa - 0.06, -la + 0.06, la - 0.06, y0, y1 - 0.5)
        for yl in levels:
            mats['stainless'].box(fr, -sa + 0.02, sa - 0.02, -la + 0.02, la - 0.02, yl, yl + 1.1)
        mats['stainless'].box(fr, -sa, sa, -la, la, y1 - 0.5, y1)
    else:
        mats['concrete'].box(fr, -sa, sa, -la, la, y0, max(levels) + 2.5)
        mats['glass'].box(fr, -sa + 0.06, sa - 0.06, -la + 0.06, la - 0.06, max(levels) + 2.5, y1 - 0.3)
        mats['concrete'].box(fr, -sa, sa, -la, la, y1 - 0.3, y1)
    # doors: frame + two leaves (glass with stainless edges) on the given face, at each served level
    for yl, (ds, dl) in doors.items():
        if ds:   # face at s = ds * sa, door spans lateral +-0.55
            s_face = ds * (sa + 0.01); off = ds * 0.03
            mats['stainless'].box(fr, min(s_face, s_face + off), max(s_face, s_face + off), -0.75, 0.75, yl + 2.1, yl + 2.45)
            for jl in (-0.75, 0.6):
                mats['stainless'].box(fr, min(s_face, s_face + off), max(s_face, s_face + off), jl, jl + 0.15, yl, yl + 2.1)
            mats['stainless'].box(fr, min(s_face, s_face + off * 0.5), max(s_face, s_face + off * 0.5), -0.6, 0.6, yl, yl + 2.1)
            for gl in (-0.42, 0.18):   # vision panels in the two leaves (Orange Line elevator photos July 2021)
                mats['glass'].box(fr, min(s_face, s_face + off * 1.2), max(s_face, s_face + off * 1.2), gl, gl + 0.24, yl + 0.25, yl + 1.95)
            mats['sign_dark'].box(fr, min(s_face, s_face + off * 0.8), max(s_face, s_face + off * 0.8), -0.01, 0.01, yl, yl + 2.1)
        else:
            l_face = dl * (la + 0.01); off = dl * 0.03
            lo_, hi_ = min(l_face, l_face + off), max(l_face, l_face + off)
            mats['stainless'].box(fr, -0.75, 0.75, lo_, hi_, yl + 2.1, yl + 2.45)
            for js in (-0.75, 0.6):
                mats['stainless'].box(fr, js, js + 0.15, lo_, hi_, yl, yl + 2.1)
            mats['stainless'].box(fr, -0.6, 0.6, min(l_face, l_face + off * 0.5), max(l_face, l_face + off * 0.5), yl, yl + 2.1)
            for gs in (-0.42, 0.18):
                mats['glass'].box(fr, gs, gs + 0.24, min(l_face, l_face + off * 1.2), max(l_face, l_face + off * 1.2), yl + 0.25, yl + 1.95)
            mats['sign_dark'].box(fr, -0.01, 0.01, min(l_face, l_face + off * 0.8), max(l_face, l_face + off * 0.8), yl, yl + 2.1)
    # cab parked at the top level (closed doors): stainless floor, back and side walls, ceiling
    yc = max(levels)
    mats['stainless'].box(fr, -sa + 0.25, sa - 0.25, -la + 0.25, la - 0.25, yc - 0.15, yc + 0.02)
    mats['stainless'].box(fr, -sa + 0.25, sa - 0.25, -la + 0.25, la - 0.25, yc + 2.3, yc + 2.45)
    mats.flush()
    # COL on 4 sides, full height (visual-only elevator: no way in)
    corners = [(-sa, -la), (sa, -la), (sa, la), (-sa, la)]
    for i in range(4):
        a, b = corners[i], corners[(i + 1) % 4]
        _G.useg(f'COL_VC_{eid}_{i}', None, fr.p(*a), fr.p(*b), 0.1, y0 - 0.1, y1, side=-1)
    return {'c': [round(x, 2) for x in c], 'y': [y0, y1]}


# =================================================================== well liners (plenum between C deck soffit and the hall ceiling)
def liner(wid, fr, s0, s1, l0, l1, y0, y1, ends=(True, True)):
    mats = Mats(f'VC_well_{wid}')
    t = 0.2
    mats['concrete'].box(fr, s0, s1, l0 - t, l0, y0, y1)
    mats['concrete'].box(fr, s0, s1, l1, l1 + t, y0, y1)
    if ends[0]: mats['concrete'].box(fr, s0 - t, s0, l0 - t, l1 + t, y0, y1)
    if ends[1]: mats['concrete'].box(fr, s1, s1 + t, l0 - t, l1 + t, y0, y1)
    mats.flush()


# =================================================================== build
def build(bk, G, M, K):
    global _G, _M, _K
    _G, _M, _K = G, M, K
    C, F, B, P, GR = G.Y('C'), G.Y('F'), G.Y('B'), G.Y('P'), G.Y('grade')
    soffit = C - G.Y('deck'); y_ceil = P + CEIL_P
    node = G.node
    W = lambda vid, d: float(G.vert(vid).get('width') or d)
    geo = {}

    def pair_dir(*pairs):
        du = sum(node(b)[0] - node(a)[0] for a, b in pairs); dv = sum(node(b)[1] - node(a)[1] for a, b in pairs)
        return unit(du, dv)

    def well(wid, need_u):
        """line Z3's ceiling hole (U0, U1, V0, V1) from y_ceil to the deck soffit; open (no wall) beyond the deck SW edge"""
        u0, u1, v0, v1 = Z3_HOLES[wid]
        a = max(u0, U_SW_EDGE)
        liner(wid, Fr((0.0, 0.0), (1.0, 0.0)), a, u1, v0, v1, y_ceil, soffit, ends=(a == u0, True))
        down = wid != 'OLN'   # OLS / CR flights run toward -U, OLN toward +U (GTFS)
        short = (min(need_u) - u0) if down else (u1 - max(need_u))
        if down and u0 <= U_SW_EDGE - 0.9: short = 0.0   # the hole runs out past the hall ceiling's SW end: open
        rect = [(u1, v0), (u0, v0), (u0, v1), (u1, v1)] if down else [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
        return {'rect_uv': [list(q) for q in rect], 'z3_hole_uv': [u0, u1, v0, v1], 'lined_u': [round(a, 2), u1],
                'headroom_end_u': [round(n, 2) for n in need_u], 'hole_short_by_m': round(max(0.0, -short), 2)}

    # ---------------------------------------------------------------- Forsyth: S_FORSYTH, ESC138, E851 (F 0 -> C)
    dF = pair_dir(('node-rugg-forsythstairs-top', 'node-rugg-forsythstairs-bottom'), ('node-138-top', 'node-138-bottom'))
    frE = Fr(node('node-138-top'), dF)
    # escalator: real rise = game rise (4.6): keep both GTFS ends -> top flat so the bottom comb lands on node-138-bottom
    e138_len = frE.sl(node('node-138-bottom'))[0]
    inc = (C - F) / math.tan(ESC_ANG)
    flat_top = max(0.3, e138_len - inc - ESC_FLAT)
    geo['ESC138'] = escalator('ESC138', Fr(frE.p(flat_top - ESC_FLAT), dF), 0.0, C, F)
    geo['ESC138']['flat_top_used'] = round(flat_top, 2)
    e851 = node('node-851-top')
    s_e, l_e = frE.sl(e851)
    if FORSYTH_STAIR == 'gtfs':   # legacy, rejected by the lead (GTFS order: stair SW of the escalator)
        frS = Fr(node('node-rugg-forsythstairs-top'), dF)
        # E851 sits 1.95 m from the escalator axis (GTFS): 2.0 m wide shaft, centre moved 0.1 m off the escalator
        e851c = frE.p(s_e, l_e + 0.1)
    else:
        # 'photo' (default; lead update 2026-12-21 'Forsyth flight order'): OSM ways 677137795 (escalator, W) /
        # 301735117 (steps, E) with the elevator node between them, and the Forsyth July 2021 photo (escalator left,
        # E851 middle, stair right). ESC138 and E851 stay on their GTFS nodes; the stair goes parallel, NE of E851.
        e851c = frE.p(s_e, l_e + 0.1)
        l_st = l_e + 0.1 + 1.0 + 0.35 + W('S_FORSYTH', 2.5) / 2
        # along the run: the head at the V of the GTFS stair head (13.8), so the flight passes Z1's lobby SE wall (V 13,
        # top 3.6) in its first treads (and its foot lands at V ~6.6, beside ESC138's foot, inside the lobby V >= 4.6)
        v_head = node('node-rugg-forsythstairs-top')[1]
        p0 = frE.p(0.0, l_st)
        frS = Fr(frE.p((v_head - p0[1]) / dF[1], l_st), dF)
    geo['S_FORSYTH'] = stair('S_FORSYTH', frS, 0.0, C, F, W('S_FORSYTH', 2.5), sides=('wall', 'wall'), tread='paver',
                             side_mat='concrete')
    geo['E851'] = elevator('E851', e851c, dF, [F, C], {F: (1, 0), C: (-1, 0)}, size=(2.0, SHAFT))
    if FORSYTH_STAIR != 'gtfs':
        # C landing in front of E851 and onto the stair head. Z1 cuts ONE well rect around both Forsyth flights (orect,
        # margin 0.15, from the higher head), but the stair head lies 4 m down-run of the escalator head and E851 stands
        # between them (photo: the deck runs from the escalator head past the elevator door to the stair head). A: full
        # width NE of the escalator up to the stair head; B: between the escalator and the stair up to the E851 door.
        s_eh = frE.sl(geo['ESC138']['top_uv'])[0] - 0.15 - 0.02
        s_sh = frE.sl(frS.o)[0]
        hw = W('S_FORSYTH', 2.5) / 2
        lA = (ESC_W / 2, l_st + hw + 0.15 + 0.02); lB = (ESC_W / 2, l_st - hw - STRUCT)
        sB = s_e - SHAFT / 2 + 0.02
        mats = Mats('VC_forsyth_landing')
        mats['paver_warm'].box(frE, s_eh, s_sh, lA[0], lA[1], C - G.Y('deck'), C - 0.003)
        mats['paver_warm'].box(frE, s_sh - 0.01, sB, lB[0], lB[1], C - G.Y('deck'), C - 0.003)
        mats.flush()
        walk('VC_forsyth_landing_a', frE, s_eh, s_sh + 0.05, lA[0], lA[1], C)
        walk('VC_forsyth_landing_b', frE, s_sh - 0.05, sB, lB[0], lB[1], C)
        geo['forsyth_landing'] = {'A_s_l': [round(s_eh, 2), round(s_sh, 2), *[round(x, 2) for x in lA]],
                                  'B_s_l': [round(s_sh, 2), round(sB, 2), *[round(x, 2) for x in lB]], 'frame': 'ESC138 GTFS line'}

    # ---------------------------------------------------------------- OL pairs (C -> P): stairs + up escalators
    for sid, eid, ts, bs, te, be, wid in (
            ('S_OLN', 'ESC137', 'node-rugg-olnstairs-lobby', 'node-rugg-olnstairs-platform', 'node-137-lobby', 'node-137-platform', 'OLN'),
            ('S_OLS', 'ESC136', 'node-rugg-olsstairs-lobby', 'node-rugg-olsstairs-platform', 'node-136-lobby', 'node-136-platform', 'OLS')):
        d = pair_dir((ts, bs), (te, be))
        frS = Fr(node(ts), d); frE = Fr(node(te), d)
        st = stair(sid, frS, 0.0, C, P, W(sid, 2.5), sides=('wall', 'wall'), tread='concrete', side_mat='concrete')
        es = escalator(eid, frE, 0.0, C, P)
        geo[sid] = st; geo[eid] = es
        # where the flights are HEAD under the hall ceiling (reported to the lead; Z3's hole is what is lined)
        s_st = next(sq / 20 for sq in range(0, 2000) if st['pitch'](sq / 20) <= y_ceil - HEAD)
        s_es = next(sq / 20 for sq in range(0, 2000) if es['Y'](sq / 20) <= y_ceil - HEAD)
        need_u = [frS.p(s_st, 0)[0], frE.p(s_es, 0)[0]]
        geo[f'well_{wid}'] = well(wid, need_u)

    # ---------------------------------------------------------------- CR (C -> P)
    d = pair_dir(('node-rugg-crstairs-lobby', 'node-rugg-crstairs-platform'))
    frS = Fr(node('node-rugg-crstairs-lobby'), d)
    st = stair('S_CR', frS, 0.0, C, P, W('S_CR', 3.0), sides=('wall', 'wall'), tread='concrete', side_mat='grille')
    geo['S_CR'] = st
    s_st = next(sq / 20 for sq in range(0, 2000) if st['pitch'](sq / 20) <= y_ceil - HEAD)
    geo['well_CR'] = well('CR', [frS.p(s_st, 0)[0]])

    # ---------------------------------------------------------------- busway (C -> B 0.25)
    # S_BUSA: straight, 2 flights, descending +U along platform A's NW edge (lane A polygon edge V 50.9 at U 44..52);
    # centre moved +0.5 m (max allowed) toward platform A; the strip still outside the platform gets a WALK_ pad at B
    d = pair_dir(('node-rugg-bus2stairs-lobby', 'node-rugg-bus2stairs-busway'))
    t = node('node-rugg-bus2stairs-lobby'); frS = Fr((t[0], t[1] + 0.5), d)
    geo['S_BUSA'] = stair('S_BUSA', frS, 0.0, C, B, W('S_BUSA', 2.5), sides=('wall', 'rail'), tread='concrete', side_mat='concrete',
                          foot_pad=1.2)
    pad = Mats('VC_S_BUSA_pad'); se_ = geo['S_BUSA']['s_end']; hwa = W('S_BUSA', 2.5) / 2
    pad['concrete'].box(frS, se_, se_ + GOING + 1.2, -hwa, hwa, GR, B)
    pad.flush()
    # ESC135: centre +0.5 m toward platform A (the step band then lands on it)
    d = pair_dir(('node-135-lobby', 'node-135-busway'))
    t = node('node-135-lobby'); geo['ESC135'] = escalator('ESC135', Fr((t[0], t[1] + 0.5), d), 0.0, C, B)
    d = pair_dir(('node-rugg-bus1stairs-lobby', 'node-rugg-bus1stairs-busway'))
    geo['S_BUSB'] = stair('S_BUSB', Fr(node('node-rugg-bus1stairs-lobby'), d), 0.0, C, B, W('S_BUSB', 2.5), sides=('rail', 'rail'),
                          tread='concrete')

    # ---------------------------------------------------------------- elevators C <-> P / B
    geo['E850'] = elevator('E850', node('node-850-lobby'), (1, 0), [P, C], {C: (0, 1), P: (-1, 0)})
    geo['E849'] = elevator('E849', node('node-849-lobby'), (1, 0), [P, C], {C: (1, 0), P: (1, 0)})
    geo['E848'] = elevator('E848', node('node-848-lobby'), (1, 0), [B, C], {C: (-1, 0), B: (0, 1)})
    geo['E728'] = elevator('E728', node('node-728-lobby'), (1, 0), [B, C], {C: (1, 0), B: (-1, 0)}, style='tile')

    # ---------------------------------------------------------------- S_COLUMBUS (grade -> C), SE extension end
    v_end = max(p[1] for p in G.area('se_extension'))
    u_top = G.Uc(v_end)
    frC = Fr((u_top, v_end), (0.0, 1.0))
    # photo (South entrance July 2021): upper flight ~8 + landing + lower ~9 real risers -> 13 + 14 in the game
    n_c = round((C - GR) / G.RISER)
    geo['S_COLUMBUS'] = stair('S_COLUMBUS', frC, 0.0, C, GR, 12.0, sides=('kerb', 'kerb'), tread='concrete', side_mat='concrete',
                              land=2.4, flights=[n_c // 2, n_c - n_c // 2], nosing=False)
    # centre handrail (visual only; no COL so the 12 m flight stays one walkway)
    cmat = Mats('VC_S_COLUMBUS_mid'); pc = geo['S_COLUMBUS']['pitch']
    for kind, sa, sb, ya, yb, m in geo['S_COLUMBUS']['segs']:
        if kind != 'flight': continue
        se = sb + GOING
        cmat['stainless'].beam((*frC.p(sa + 0.15), pc(sa + 0.15) + 0.9), (*frC.p(se - 0.15), pc(se - 0.15) + 0.9), 0.05, 0.05)
        for sq in (sa + 0.15, se - 0.15):
            cmat['stainless'].beam((*frC.p(sq), pc(sq) + 0.45), (*frC.p(sq + 0.001), pc(sq) + 0.45), 0.05, 0.9)
    cmat.flush()

    # ---------------------------------------------------------------- S_OLEXIT (P -> grade at Ruggles St), outside the station
    top = node('node-rugg-olexit-farepaid'); bot = node('node-rugg-olexit-platform')
    d = unit(bot[0] - top[0], bot[1] - top[1]); frX = Fr(top, d)
    s0x = 0.5                                       # top nosing 0.5 m inside the gate line (Z4 turnstiles at the node)
    st = stair('S_OLEXIT', frX, s0x, GR, P, W('S_OLEXIT', 3.0), sides=('wall', 'rail'), tread='concrete', side_mat='grille',
               land=1.5)
    geo['S_OLEXIT'] = st
    hwx = W('S_OLEXIT', 3.0) / 2
    s_plat = frX.sl(bot)[0]                         # GTFS bottom node = OL platform SW end (greenline polygon U -56.9)
    xm = Mats('VC_olexit')
    # platform-level walkway from the stair foot to the platform end (no platform there in greenline: OSM ends at U -56.9)
    xm['platform'].box(frX, st['s_end'], s_plat + 0.3, -hwx, hwx, P - 0.06, P)
    xm['concrete'].box(frX, st['s_end'], s_plat + 0.3, -hwx, hwx, G.Y('T') - 0.4, P - 0.06)
    # top landing at grade over the cut, from the gate line to the portal (greenline sPortal, U -80.4)
    xm['paver'].box(frX, -2.2, s0x, -hwx, hwx, GR - 0.4, GR)
    # enclosure (Ruggles St exit April 2025): mesh screen posts + grille ceiling following the flights
    pf = st['pitch']
    for sg in (-1, 1):
        L = s_plat - (-2.2); k = max(1, round(L / 2.5))
        for j in range(k + 1):
            sq = -2.2 + L * j / k; yq = pf(sq) if sq >= s0x else GR
            xm['grille'].beam((*frX.p(sq, sg * (hwx + 0.05)), yq + 1.35), (*frX.p(sq + 0.001, sg * (hwx + 0.05)), yq + 1.35), 0.08, 2.7)
    path = [-2.2, s0x] + [x for k_, sa, sb, ya, yb, m in st['segs'] for x in (sa, sb + (GOING if k_ == 'flight' else 0))] + [s_plat]
    path = sorted(set(round(x, 3) for x in path))
    for a, b in zip(path, path[1:]):
        ya = pf(a) if a >= s0x else GR; yb = pf(b) if b >= s0x else GR
        lc = 0.0
        xm['grille'].beam((*frX.p(a, lc), ya + 2.75), (*frX.p(b, lc), yb + 2.75), 2 * hwx + 0.2, 0.05)
        for sg in (-1, 1):
            xm['grille'].beam((*frX.p(a, sg * (hwx + 0.05)), ya + 2.7), (*frX.p(b, sg * (hwx + 0.05)), yb + 2.7), 0.08, 0.08)
    xm.flush()
    walk('VC_olexit_walk', frX, st['s_end'] + GOING - 0.03, s_plat + 0.3, -hwx + 0.05, hwx - 0.05, P)
    walk('VC_olexit_toplanding', frX, -2.2, s0x + 0.03, -hwx + 0.05, hwx - 0.05, GR)
    col('VC_olexit_walk_a', frX, st['s_end'], s_plat, -hwx, 0.12, P - 0.1, P + RAIL_H, -1)
    col('VC_olexit_walk_b', frX, st['s_end'], s_plat, hwx, 0.12, P - 0.1, P + RAIL_H, 1)
    col('VC_olexit_top_a', frX, -2.2, s0x, -hwx, 0.12, GR - 0.1, GR + RAIL_H, -1)
    col('VC_olexit_top_b', frX, -2.2, s0x, hwx, 0.12, GR - 0.1, GR + RAIL_H, 1)

    # ---------------------------------------------------------------- log (notes / lead checks), JSON next to the notes
    out = {}
    for k, v in geo.items():
        out[k] = {kk: vv for kk, vv in v.items() if kk not in ('pitch', 'Y', 'segs')}
        for kk in ('s0', 's_end', 's_inc0', 's_inc1', 's_ramp_end'):
            if kk in out[k]: out[k][kk] = round(out[k][kk], 3)
    tops = {'S_FORSYTH': 'node-rugg-forsythstairs-top', 'ESC138': 'node-138-top', 'S_OLN': 'node-rugg-olnstairs-lobby',
            'ESC137': 'node-137-lobby', 'S_OLS': 'node-rugg-olsstairs-lobby', 'ESC136': 'node-136-lobby',
            'S_CR': 'node-rugg-crstairs-lobby', 'S_BUSA': 'node-rugg-bus2stairs-lobby', 'ESC135': 'node-135-lobby',
            'S_BUSB': 'node-rugg-bus1stairs-lobby', 'S_COLUMBUS': 'node-rugg-columbusstairs-top',
            'S_OLEXIT': 'node-rugg-olexit-farepaid'}
    for k, nid in tops.items():
        t = out[k]['top_uv']; nn = node(nid)
        out[k]['top_vs_node_m'] = round(math.hypot(t[0] - nn[0], t[1] - nn[1]), 2)
    out['_variant'] = {'FORSYTH_STAIR': FORSYTH_STAIR}
    p = pathlib.Path(G.RDIR) / 'circulation-geometry.json'
    p.write_text(json.dumps(out, indent=1, default=lambda o: list(o) if isinstance(o, tuple) else str(o)))
    for k, v in out.items():
        if k.startswith('_'): continue
        print(f"[zone circulation] {k:11s} top {v.get('top_uv')} foot {v.get('foot_uv')} "
              f"d_node {v.get('top_vs_node_m')} risers {v.get('n')} flights {v.get('flights')}")
