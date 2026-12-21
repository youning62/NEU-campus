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
r2 (r2-upper-brief.md, user 2026-12-21): S_BUSA / ESC135 / S_BUSB run perpendicular to the vault axis from the band's deck
edges (place(): nearest V to the GTFS top node that lands on the lane A platform, clears lane A's columns and Z3's girders);
S_COLUMBUS stays on the photo (Q-r2-C, VC_COLUMBUS=side option); OL / CR / Forsyth unchanged.
Forsyth order (lead update 2026-12-21, July 2021 photo, OSM ways 677137795 / 301735117): ESC138 SW (GTFS line), E851
middle (GTFS node), S_FORSYTH NE of E851. FORSYTH_STAIR 'photo' (default) | 'gtfs' (legacy GTFS stair line, rejected).
"""
import json, math, pathlib

FORSYTH_STAIR = __import__('os').environ.get('VC_FORSYTH', 'photo')   # env override for scratch compares only
COLUMBUS = __import__('os').environ.get('VC_COLUMBUS', 'photo')        # r2: 'photo' (default) | 'side' (Q-r2-C option)
COLUMBUS_SIDE_V = 104.0   # 'side' option only: head V on the SE extension's SW edge. NO SOURCE (placeholder, Q-r2-C)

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


# =================================================================== r2 sideways flights (vault frame, platforms)
def vault_frame(G):
    """vault axis unit vector toward the SE (from G.Uc), its NE / SW perpendiculars, and the deck edge offset in U
    (plan.json bridge_over_busway vertices: U - Uc(V) = +-6.95; lane A glass line +-7.35 stays outside it)"""
    ax = unit(G.Uc(1.0) - G.Uc(0.0), 1.0)
    ne = (ax[1], -ax[0]); sw = (-ne[0], -ne[1])
    offs = [u - G.Uc(v) for u, v in G.area('bridge_over_busway')]
    return ax, ne, sw, round((max(offs) - min(offs)) / 2, 3)

def edge_pt(G, v, off):
    return (G.Uc(v) + off, v)

def platform(G, key):
    """lane A bus platform polygons (plan.json 'platforms', the walk test's ENV floors at G.Y('B')) in (U, V)"""
    return [[G.UV(*q) for q in p['poly']] for p in G.PLAN['platforms'] if key in (p['name'] or '')]

def _margin(pt, polys):
    """distance inside the nearest containing polygon (negative = outside all)"""
    best = None
    for poly in polys:
        n = len(poly)
        d = min(_segd(pt, poly[i], poly[(i + 1) % n]) for i in range(n))
        if _G.pip(pt[0], pt[1], poly): best = d if best is None else max(best, d)
    if best is not None: return best
    return -min(min(_segd(pt, poly[i], poly[(i + 1) % len(poly)]) for i in range(len(poly))) for poly in polys)

def _segd(p, a, b):
    ex, ey = b[0] - a[0], b[1] - a[1]; L2 = ex * ex + ey * ey or 1e-9
    t = max(0.0, min(1.0, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / L2))
    return math.hypot(p[0] - a[0] - ex * t, p[1] - a[1] - ey * t)

def foot_margin(fr, s_a, length, hw, polys):
    """smallest inside-margin of the foot rectangle s_a .. s_a + length, lateral +-hw, on the platform polygons"""
    pts = [fr.p(s_a + length * i / 4, hw * j / 2) for i in range(5) for j in (-2, -1, 0, 1, 2)]
    return round(min(_margin(q, polys) for q in pts), 2)

LANE_A_COL_R = 0.45    # lane A's bus-level concrete columns: collider circle r 0.45 (cylinder r 0.42), 0 .. busway roof

def lane_a_columns(G):
    """lane A's round concrete columns on the bus platforms (READ ONLY source: src/world/b/columbus/ruggles-station.js
    'const cols = [[U, V], ...]'); they are solid in the game, so no flight may cross them"""
    import re
    try:
        js = (G.ROOT / 'src/world/b/columbus/ruggles-station.js').read_text()
        return [tuple(c) for c in json.loads(re.search(r'const cols = (\[\[.*?\]\]);', js).group(1))]
    except Exception as e:
        print('[zone circulation] WARNING lane A columns not read:', e); return []

def col_clear(fr, s_lo, s_hi, hw, cols):
    """smallest lateral clearance (m) between the flight band (s_lo..s_hi, +-hw) and a lane A column surface
    (negative = the column stands in the flight); columns outside the run (plus their radius) are ignored"""
    best = 99.0
    for c in cols:
        sq, lq = fr.sl(c)
        if s_lo - LANE_A_COL_R <= sq <= s_hi + LANE_A_COL_R:
            best = min(best, abs(lq) - hw - LANE_A_COL_R)
    return round(best, 2)

def solve_head_v(mk, v0, ok):
    """head V nearest to v0 (the GTFS top node's V), searched both ways in 0.05 m steps, for which ok(frame) holds"""
    for i in range(800):
        for v in ((v0,) if i == 0 else (v0 + 0.05 * i, v0 - 0.05 * i)):
            if ok(mk(v)): return round(v, 2)
    raise RuntimeError('no head V satisfies the platform / lane A column / headroom constraints')

def stair_pitch(y_top, y_bot):
    """pitch (feet) line of stair() for a C..B flight without building it: same riser count, flights and landings"""
    n = max(1, round((y_top - y_bot) / _G.RISER)); r = (y_top - y_bot) / n; segs = []; s = 0.0; y = y_top
    fl = split(n)
    for i, m in enumerate(fl):
        segs.append((s, s + (m - 1) * GOING, y, y - m * r)); s += (m - 1) * GOING; y -= m * r
        if i < len(fl) - 1: s += LAND
    def f(sq):
        for sa, sb, ya, yb in segs:
            if sq <= sb + GOING: return max(yb, ya - max(0.0, sq - sa) * r / GOING) if sq >= sa else ya
        return y_bot
    return f, s + GOING

def deck_girders(G):
    """Z3's downstand girders under the busway landing's free edges (zone_below.py 'g_land_*': GIRDER_D below the deck
    soffit, GIRDER_W wide, inside the edge); read-only. Returns [(band polygon (U, V), bottom y)]"""
    try:
        import zone_below as Z3; gd, gw = Z3.GIRDER_D, Z3.GIRDER_W
    except Exception:
        gd, gw = 0.6, 0.8
    yb = G.Y('C') - G.Y('deck') - gd
    land = G.area('busway_landing'); br = G.area('bridge_over_busway')
    lu0, lu1 = min(p[0] for p in land), max(p[0] for p in land); lv0, lv1 = min(p[1] for p in land), max(p[1] for p in land)
    offs = [u - G.Uc(v) for u, v in br]; bsw, bne = G.Uc(lv1) + min(offs), G.Uc(lv1) + max(offs)
    bands = [[(lu0, lv1 - gw), (bsw, lv1 - gw), (bsw, lv1), (lu0, lv1)], [(bne, lv1 - gw), (lu1, lv1 - gw), (lu1, lv1), (bne, lv1)],
             [(lu0, lv0), (lu0 + gw, lv0), (lu0 + gw, lv1), (lu0, lv1)], [(lu1 - gw, lv0), (lu1, lv0), (lu1, lv1), (lu1 - gw, lv1)]]
    return [(q, yb) for q in bands]

def head_clear(fr, pitch, s_end, hw, girders):
    """smallest headroom (m) under Z3's landing girders along the flight (99 if it passes under none)"""
    best = 99.0
    for i in range(int(s_end / 0.1) + 1):
        sq = i * 0.1
        for l in (-hw, 0.0, hw):
            q = fr.p(sq, l)
            for poly, yb in girders:
                if _G.pip(q[0], q[1], poly): best = min(best, yb - pitch(sq))
    return round(best, 2)

def well_rect(fr, s0, s1, hl):
    """deck hole / guard rect for Z1 (shell): [head -n, foot -n, foot +n, head +n]; the head edge p3 -> p0 stays open"""
    q = [fr.p(s0, -hl), fr.p(s1, -hl), fr.p(s1, hl), fr.p(s0, hl)]
    return {'rect_uv': [[round(c, 3) for c in p] for p in q], 'dir': [round(c, 4) for c in fr.d], 'open_edge': 'p3-p0 (head)'}

def head_wings(sid, fr, l_in, l_out, y):
    """short guards along the deck edge either side of a head (closes the gap to Z1's edge rail, cut 0.3 m past the
    well rect): COL_ 0.12 m thick on the outside of the edge + a visible stainless rail and end post"""
    mats = Mats(f'VC_{sid}_wing')
    for sg in (-1, 1):
        a, b = fr.p(0.0, sg * l_in), fr.p(0.0, sg * l_out)
        _G.useg(f'COL_VC_{sid}_wing_{sg + 1}', None, a, b, 0.12, y - 0.1, y + RAIL_H, side=-sg)
        mats['stainless'].beam((*fr.p(0.04, sg * l_in), y + 1.0), (*fr.p(0.04, sg * l_out), y + 1.0), 0.05, 0.05)
        mats['stainless'].beam((*fr.p(0.04, sg * l_out), y + 0.5), (*fr.p(0.041, sg * l_out), y + 0.5), 0.05, 1.0)
        mats['stainless'].beam((*fr.p(0.04, sg * l_in), y + 0.5), (*fr.p(0.041, sg * l_in), y + 0.5), 0.05, 1.0)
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

    # ---------------------------------------------------------------- busway (C -> B 0.25), r2: SIDEWAYS
    # User 2026-12-21 (r2-upper-brief.md 0.3 / 3 Z2): no flight on the upper level runs parallel to the vault walkway except
    # the OL pairs; the bus flights leave sideways, perpendicular to the vault axis (G.Uc), opening to both sides.
    # Bearing = vault axis +- 90 deg (lead table 2); positions: GTFS top nodes, plan.json deck polygons (bridge edge) and
    # lane A's bus platform polygons (plan.json 'platforms', the walk-test ENV floors). See circulation-notes.md r2.
    ax, ne, sw, edge_off = vault_frame(G)
    platA, platB = platform(G, 'Platform A'), platform(G, 'Platform B')
    cols = lane_a_columns(G)
    girders = deck_girders(G)
    NEED_FOOT, NEED_COL = 0.35, 0.1     # foot rectangle inside the platform by the player radius; 0.1 m past a column

    def place(sid, v0, off, d, run, foot_len, hw, plat, pitch):
        """head on the deck edge U = Uc(V) + off, descending along d; V nearest to the GTFS top node's V (v0) such that
        the foot rectangle is on the lane A platform, the run clears lane A's columns and has HEAD under Z3's girders"""
        ok = lambda fr: (foot_margin(fr, run, foot_len, hw, plat) >= NEED_FOOT and
                         col_clear(fr, 0.0, run + foot_len, hw, cols) >= NEED_COL and
                         head_clear(fr, pitch, run, hw, girders) >= HEAD)
        fr = Fr(edge_pt(G, solve_head_v(lambda v: Fr(edge_pt(G, v, off), d), v0, ok), off), d)
        return fr, {'foot_margin_m': foot_margin(fr, run, foot_len, hw, plat),
                    'laneA_col_clear_m': col_clear(fr, 0.0, run + foot_len, hw, cols),
                    'girder_headroom_m': head_clear(fr, pitch, run, hw, girders)}

    pst, run_st = stair_pitch(C, B)
    # S_BUSA: NE side, head on the NE deck edge of the vault band (inside the busway landing, plan.json U 12..50, V 48..56).
    # Nearest to GTFS node-rugg-bus2stairs-lobby V 50.8 is V ~50: lane A's column (46, 54) stands in the run for heads
    # V 50.1..53 and the 1.5 m foot landing leaves platform A for heads past V ~51.2.
    hwS = W('S_BUSA', 2.5) / 2
    frA, chkA = place('S_BUSA', node('node-rugg-bus2stairs-lobby')[1], edge_off, ne, run_st, 1.5, hwS, platA, pst)
    geo['S_BUSA'] = stair('S_BUSA', frA, 0.0, C, B, 2 * hwS, sides=('rail', 'rail'), tread='concrete')
    geo['S_BUSA'].update(chkA)
    geo['well_BUSA'] = well_rect(frA, 0.0, run_st + 0.15, hwS + 0.15)
    # ESC135: SW side, head on the SW deck edge. Nearest to GTFS node-135-lobby V 51.3: the foot walk-off (comb + 0.6 m,
    # 1.6 m wide) is on platform A only for heads V >= 56.95, lane A's column (17, 54) stands in the run up to V ~59, and
    # the run passes under Z3's girder on the landing SE edge (V 56) with HEAD only from V ~60.
    esc_run = ESC_FLAT + (C - B) / math.tan(ESC_ANG) + ESC_FLAT
    t30 = math.tan(ESC_ANG)
    pes = lambda sq: C if sq <= ESC_FLAT else max(B, C - (sq - ESC_FLAT) * t30)
    frE, chkE = place('ESC135', node('node-135-lobby')[1], -edge_off, sw, esc_run, 0.6, ESC_W / 2, platA, pes)
    geo['ESC135'] = escalator('ESC135', frE, 0.0, C, B)
    geo['ESC135'].update(chkE)
    geo['well_ESC135'] = well_rect(frE, 0.0, esc_run + 0.3, ESC_W / 2 + 0.15)
    head_wings('ESC135', frE, ESC_STEP / 2 + 0.15, ESC_W / 2 + 0.6, C)
    # S_BUSB: NE side of the bridge, head on the NE deck edge. Nearest to GTFS node-rugg-bus1stairs-lobby V 71.7: the
    # foot landing is on platform B only for heads V <= 70.55, and lane A's column (36, 72.4) stands in the run for
    # heads V ~68.2..71.3
    hwB = W('S_BUSB', 2.5) / 2
    frB, chkB = place('S_BUSB', node('node-rugg-bus1stairs-lobby')[1], edge_off, ne, run_st, 1.5, hwB, platB, pst)
    geo['S_BUSB'] = stair('S_BUSB', frB, 0.0, C, B, 2 * hwB, sides=('rail', 'rail'), tread='concrete')
    geo['S_BUSB'].update(chkB)
    geo['well_BUSB'] = well_rect(frB, 0.0, run_st + 0.15, hwB + 0.15)
    head_wings('S_BUSB', frB, hwB - 0.04, hwB + 0.6, C)
    for k in ('S_BUSA', 'ESC135', 'S_BUSB'):
        f = {'S_BUSA': frA, 'ESC135': frE, 'S_BUSB': frB}[k]
        geo[k]['rel_axis_deg'] = round(math.degrees(math.acos(abs(f.d[0] * ax[0] + f.d[1] * ax[1]))), 1)

    # ---------------------------------------------------------------- elevators C <-> P / B
    geo['E850'] = elevator('E850', node('node-850-lobby'), (1, 0), [P, C], {C: (0, 1), P: (-1, 0)})
    geo['E849'] = elevator('E849', node('node-849-lobby'), (1, 0), [P, C], {C: (1, 0), P: (1, 0)})
    geo['E848'] = elevator('E848', node('node-848-lobby'), (1, 0), [B, C], {C: (-1, 0), B: (0, 1)})
    geo['E728'] = elevator('E728', node('node-728-lobby'), (1, 0), [B, C], {C: (1, 0), B: (-1, 0)}, style='tile')

    # ---------------------------------------------------------------- S_COLUMBUS (grade -> C), SE extension end
    # r2: COLUMBUS='photo' (default) keeps the r1 flight: the South entrance July 2021 photo (Commons, CC BY-SA 4.0) shows
    # the pre-2025 stair descending straight out of the SE portal, and OSM has no pre-2025 steps at the SE end (only
    # the 2026 construction footway, again straight out along the axis). Turning it sideways has no source (Q-r2-C,
    # circulation-notes.md r2). COLUMBUS='side' (env VC_COLUMBUS=side, scratch only) builds the sideways option on the
    # SW side (the NE side is 8 m from the Renaissance garage, OSM way 301680529: too close for a 9.7 m run) at the
    # UNSOURCED head V COLUMBUS_SIDE_V, for the lead to compare.
    if COLUMBUS == 'side':
        ax, ne, sw, edge_off = vault_frame(G)
        frC = Fr(edge_pt(G, COLUMBUS_SIDE_V, -edge_off), sw)
        n_c = round((C - GR) / G.RISER)
        geo['S_COLUMBUS'] = stair('S_COLUMBUS', frC, 0.0, C, GR, 3.0, sides=('rail', 'rail'), tread='concrete',
                                  land=1.5, flights=[n_c // 2, n_c - n_c // 2], foot_pad=1.5)
        geo['well_COLUMBUS'] = well_rect(frC, 0.0, geo['S_COLUMBUS']['s_end'] + GOING + 0.15, 1.65)
        head_wings('S_COLUMBUS', frC, 1.46, 2.1, C)
        geo['S_COLUMBUS']['rel_axis_deg'] = round(math.degrees(math.acos(abs(frC.d[0] * ax[0] + frC.d[1] * ax[1]))), 1)
    else:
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
        ax = vault_frame(G)[0]
        geo['S_COLUMBUS']['rel_axis_deg'] = round(math.degrees(math.acos(abs(frC.d[0] * ax[0] + frC.d[1] * ax[1]))), 1)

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
    out['_variant'] = {'FORSYTH_STAIR': FORSYTH_STAIR, 'COLUMBUS': COLUMBUS}
    ax, ne, sw, edge_off = vault_frame(G)
    out['_frame'] = {'vault_axis_uv': [round(c, 4) for c in ax], 'perp_ne_uv': [round(c, 4) for c in ne],
                     'deck_edge_u_off': edge_off, 'note': 'r2: well_BUSA / well_ESC135 / well_BUSB rect_uv = Z1 deck holes'
                     ' + guard lines (p0-p1-p2-p3 guarded where deck exists, head edge p3-p0 open)'}
    # env-variant scratch builds (VC_FORSYTH / VC_COLUMBUS) must not overwrite the json Z1 reads
    variant = FORSYTH_STAIR != 'photo' or COLUMBUS != 'photo'
    p = pathlib.Path(G.RDIR) / ('circulation-geometry-variant.json' if variant else 'circulation-geometry.json')
    p.write_text(json.dumps(out, indent=1, default=lambda o: list(o) if isinstance(o, tuple) else str(o)))
    for k, v in out.items():
        if k.startswith('_'): continue
        print(f"[zone circulation] {k:11s} top {v.get('top_uv')} foot {v.get('foot_uv')} "
              f"d_node {v.get('top_vs_node_m')} risers {v.get('n')} flights {v.get('flights')}")
