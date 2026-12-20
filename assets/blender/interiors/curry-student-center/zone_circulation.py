"""zone 'circulation' (prefix VC_), r4: every stair of plan.json stairs[] (v4) and the glass elevator elevators[0].
Owner: circulation specialist. Brief: research/interiors/curry-student-center/zone-circulation.md (r4 delta), rules:
zone-common.md (r4), levels: stacking.md (r4).

r4.1 stairs (all from plan.json v4 / r4.1; counts / rise / going from G.riser(sid)):
  u_stair_1/_2     the user's two-flight 180-degree stair inside the canopy entrance (well room('u_stair_well')):
                   flight 1 L1 -> u_land 2.225, mid landing G.PLAN['u_stair_landing'], flight 2 -> F1 4.3; open, glass
                   balustrades, centre handrail per flight, 0.2 well, closed soffit under flight 2 + landing, F1 well guards
  step_nw_court    NW court door landing 0.6 -> 3 x 0.15 DOWN to L1 (podium landing + tile steps + 1.07 glass guards)
  curved_stair     L1 0.15 -> F1 4.3, 23 x 0.180, one open flight (P1/P2 + panorama): dark carpet treads, frameless glass
                   both sides on a white side fascia, stainless rails, closed (white) underside
  pit_stair        bleacher aisle L1 -> bleacher_top 1.75, 10 x 0.16, pale wood treads, a centre pair of handrails
  wa_tier_steps    WA 0.15 -> 0.6 (kept), wa_quad_n WA mid 0.6 -> L1 0.15 (rebuilt), wa_stair WA mid -> F1 (kept, r2)
  link_drop        Gallery 360 F1 4.3 -> Ell foyer 2.575 at the Ell end, tile treads, wall rails both sides
  elev_atrium      glazed shaft L1 -> NEU Floor 2 (the atrium zone continues it above), doors L1 (+u) and F1 (-u),
                   F1 bridge room('elev_bridge_f1')
Nothing from plan.json not_found is built (r4.1: the 0.75 door landings at the other 4 doors are withdrawn).

Geometry per stair is accumulated per material into ONE mesh object (VC_<id>_<material>) to stay merge-friendly.
Helpers:
  STAIR_VC_<id>            one ramp over the flight from its foot to the top tread's front edge, G.Y(y0) -> G.Y(y1)
                           (G.ubox_dir, local +X = rise_dir); the top tread is WALK_ at G.Y(y1)
  WALK_VC_<id>_top/_bot    the top tread (flush with the upper floor) + a strip onto the neighbouring floor; _bot only where
                           the lower level is not L1 (wa_stair 0.6, link_drop 2.575)
  WALK_VC_<id>_landing     door landings at 0.75 (whole landing rect + the top tread)
  COL_VC_<id>_L/_R/...     side guards inside the rect so nobody steps off an open side; landing guards
Straight flight frame: a = distance from the foot along rise_dir (0..L), t = across (left = +, rise_dir rotated +90 deg).
Tread k (0..N-1) spans a in [k g, (k+1) g] with top y0 + (k+1) h, so the top tread is flush with the upper floor.
"""
import math

RAIL_R = 0.025     # round steel handrail, 0.05 m diameter
RAIL_H = 0.92      # handrail centre above the nosing line
GUARD_H = 1.07     # glass balustrade / guard top above the nosing line / floor (brief: 1.07 rails)
GLASS_T = 0.016    # frameless glass panel thickness
STRINGER_T = 0.06  # side fascia band under a glass balustrade (inside the stair rect)
COL_UP = 1.1       # side COL tops = highest walkable of the flight + this
COL_SIZE = 0.85    # plan.json furniture.columns_doc: 0.85 m square columns
COL_CLEAR = 0.05   # r1 lead ruling: the column wins, the stair clears it by >= 0.05 m
SOFFIT_D = 0.42    # curved stair: closed underside this far (vertically) below the nosing line
UNDER_HEAD = 1.95  # curved stair: COL under the flight where the soffit is this low (no walking into the low part)


class Acc:
    """Boxes / prisms / tubes in plan coordinates (u, v, y) for one material, emitted as a single mesh object."""

    def __init__(self, G, name, mat):
        self.G, self.name, self.mat = G, name, mat
        self.verts, self.faces = [], []

    def _raw(self, x, by, y):
        self.verts.append((x, by, y)); return len(self.verts) - 1

    def _v(self, u, v, y):
        x, z = self.G.W(u, v); return self._raw(x, -z, y)

    def hexa(self, quad, yb, yt):
        """quad: 4 plan points in order; yb / yt: bottom / top heights (scalar or one per corner)."""
        yb = list(yb) if isinstance(yb, (list, tuple)) else [yb] * 4
        yt = list(yt) if isinstance(yt, (list, tuple)) else [yt] * 4
        b = [self._v(u, v, y) for (u, v), y in zip(quad, yb)]
        t = [self._v(u, v, y) for (u, v), y in zip(quad, yt)]
        self.faces += [b[::-1], t] + [(b[i], b[(i + 1) % 4], t[(i + 1) % 4], t[i]) for i in range(4)]

    def box(self, u0, u1, v0, v1, y0, y1):
        self.hexa([(u0, v0), (u1, v0), (u1, v1), (u0, v1)], y0, y1)

    def tube(self, p0, p1, r=RAIL_R, n=6):
        """Round bar between plan points p = (u, v, y)."""
        (x0, z0), (x1, z1) = self.G.W(p0[0], p0[1]), self.G.W(p1[0], p1[1])
        a = (x0, -z0, p0[2]); b = (x1, -z1, p1[2])
        d = [b[i] - a[i] for i in range(3)]; L = math.sqrt(sum(c * c for c in d)) or 1e-9
        d = [c / L for c in d]
        ref = (0, 0, 1) if abs(d[2]) < 0.9 else (1, 0, 0)
        e1 = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]]
        l1 = math.sqrt(sum(c * c for c in e1)); e1 = [c / l1 for c in e1]
        e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]]
        ring = lambda c: [self._raw(*[c[j] + r * (math.cos(2 * math.pi * i / n) * e1[j] + math.sin(2 * math.pi * i / n) * e2[j]) for j in range(3)]) for i in range(n)]
        ra, rb = ring(a), ring(b)
        self.faces += [ra[::-1], rb] + [(ra[i], ra[(i + 1) % n], rb[(i + 1) % n], rb[i]) for i in range(n)]

    def emit(self):
        if not self.faces: return None
        import bpy, bmesh
        me = bpy.data.meshes.new(self.name); me.from_pydata(self.verts, [], self.faces); me.update()
        bm = bmesh.new(); bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        o = bpy.data.objects.new(self.name, me); bpy.context.collection.objects.link(o)
        if self.mat is not None: me.materials.append(self.mat)
        return o


class Kit:
    """One Acc per (stair id, material key), created lazily."""

    def __init__(self, G, M):
        self.G, self.M, self.accs = G, M, {}

    def __call__(self, sid, key):
        k = (sid, key)
        if k not in self.accs: self.accs[k] = Acc(self.G, f'VC_{sid}_{key}', self.M[key])
        return self.accs[k]

    def emit(self):
        for a in self.accs.values(): a.emit()


# ---------------------------------------------------------------- straight flights
def frame(rect, rise_dir):
    """-> P(a, t) plan point, L (run along rise_dir), Wd (width)."""
    u0, u1, v0, v1 = rect; e = tuple(rise_dir)
    if e[1] == 0: L, Wd, B = u1 - u0, v1 - v0, (u0 if e[0] > 0 else u1, (v0 + v1) / 2)
    else: L, Wd, B = v1 - v0, u1 - u0, ((u0 + u1) / 2, v0 if e[1] > 0 else v1)
    n = (-e[1], e[0])
    return (lambda a, t: (B[0] + e[0] * a + n[0] * t, B[1] + e[1] * a + n[1] * t)), L, Wd


def lq(P, a0, a1, t0, t1):
    return [P(a0, t0), P(a1, t0), P(a1, t1), P(a0, t1)]


def ys(a0, a1, f):
    """per-corner heights for lq(P, a0, a1, ...) quads"""
    return [f(a0), f(a1), f(a1), f(a0)]


def bbox(q):
    us, vs = [p[0] for p in q], [p[1] for p in q]
    return min(us), max(us), min(vs), max(vs)


def straight(G, K, s, tread_key, sides, rect=None, nose=True, base=None, soffit=None, open_treads=False,
             top_ext=0.3, walk_top=True, stringer='dark_metal', guard_h=GUARD_H, top_rail=True):
    """One straight flight. sides: {+1: kind, -1: kind} for the left (+t) / right (-t) side; kind in
    'glass' (fascia band + frameless glass + handrail on stand-offs), 'guard' (glass guard with a round top rail at guard_h,
    no band: door steps), 'rail' (round rail on posts), 'wall' (wall-mounted rail, walls built by another zone), 'none'.
    base: tread blocks go down to this height (default: the lower level); soffit: closed sloped underside instead
    (dark sawtooth + a white soffit plate `soffit` m below the nosing line)."""
    sid = s['id']; rect = rect or s['rect']
    P, L, Wd = frame(rect, s['rise_dir'])
    N, h, _ = G.riser(sid); ya, yb = G.Y(s['y0']), G.Y(s['y1']); g = L / N
    base = ya if base is None else base
    band = {'glass': STRINGER_T, 'guard': 0.0, 'rail': 0.0, 'wall': 0.0, 'none': 0.0}
    tl, tr = Wd / 2 - band[sides[1]], -Wd / 2 + band[sides[-1]]
    Yn = lambda a: min(yb, ya + h + a * h / g)          # nosing line (flat on the top tread)
    Ys = lambda a: max(ya, Yn(a) - soffit) if soffit else base   # underside line
    a_top = (N - 1) * g                                    # front edge of the top tread
    # treads / steps
    for k in range(N):
        top = ya + (k + 1) * h
        a0, a1 = k * g, (k + 1) * g
        if open_treads:
            K(sid, tread_key).hexa(lq(P, a0 - 0.01, a1, tr, tl), top - 0.045, top)
        elif soffit:
            # dark carpeted step block down to 0.18 under the nosing line; white soffit plate below it
            K(sid, tread_key).hexa(lq(P, a0, a1, tr, tl), ys(a0, a1, lambda a: max(ya, Yn(a) - 0.18)), top)
            if Yn(a1) - 0.18 > ya + 0.01:
                K(sid, 'trim_white').hexa(lq(P, a0, a1, tr, tl), ys(a0, a1, Ys), ys(a0, a1, lambda a: max(ya, Yn(a) - 0.18)))
        else:
            K(sid, tread_key).hexa(lq(P, a0, a1, tr, tl), base, top)
        if nose:
            K(sid, 'steel').hexa(lq(P, a0 - 0.006, a0 + 0.05, tr, tl), top - 0.03, top + 0.004)
    # sides
    for side in (1, -1):
        kind = sides[side]
        if kind == 'none': continue
        te = side * Wd / 2                  # rect edge
        ti = te - side * band[kind]         # inner face of the side band
        col_t = max(band[kind], 0.06)
        if kind == 'glass':
            tg = te - side * STRINGER_T / 2
            for a0, a1 in ((0.0, a_top), (a_top, L)):
                if a1 - a0 < 1e-3: continue
                bot = (lambda a: Yn(a) - 0.35) if open_treads else Ys
                K(sid, 'steel' if open_treads else stringer).hexa(
                    lq(P, a0, a1, ti, te), ys(a0, a1, bot), ys(a0, a1, lambda a: Yn(a) + 0.05))
                K(sid, 'glass').hexa(lq(P, a0, a1, tg - GLASS_T / 2, tg + GLASS_T / 2),
                                     ys(a0, a1, lambda a: Yn(a) + 0.05), ys(a0, a1, lambda a: Yn(a) + guard_h))
                if top_rail:
                    K(sid, 'steel').tube((*P(a0, tg), Yn(a0) + guard_h + RAIL_R), (*P(a1, tg), Yn(a1) + guard_h + RAIL_R), r=0.02)
                ur = ti - side * 0.06       # handrail on stand-offs inside the glass
                K(sid, 'steel').tube((*P(a0, ur), Yn(a0) + RAIL_H), (*P(a1, ur), Yn(a1) + RAIL_H))
            # handrail extensions at the foot: 0.3 m level run + drop post to the floor (photos P1, P3)
            ur = ti - side * 0.06
            (fu, fv), (gu, gv) = P(-0.3, ur), P(0.0, ur)
            K(sid, 'steel').tube((fu, fv, Yn(0) + RAIL_H), (gu, gv, Yn(0) + RAIL_H))
            K(sid, 'steel').tube((fu, fv, ya), (fu, fv, Yn(0) + RAIL_H + RAIL_R))
            nb = max(2, int(L / 1.2))       # stand-off brackets every ~1.2 m
            for i in range(nb + 1):
                a = i * L / nb
                K(sid, 'steel').tube((*P(a, ti), Yn(a) + RAIL_H), (*P(a, ur), Yn(a) + RAIL_H), r=0.012, n=4)
        elif kind == 'guard':
            # door steps: glass guard on the tread edge, round top rail at guard_h above the nosing line, end posts
            tg = te - side * 0.03
            for a0, a1 in ((0.0, a_top), (a_top, L)):
                if a1 - a0 < 1e-3: continue
                K(sid, 'glass').hexa(lq(P, a0, a1, tg - GLASS_T / 2, tg + GLASS_T / 2),
                                     ys(a0, a1, lambda a: Yn(a) - h + 0.02), ys(a0, a1, lambda a: Yn(a) + guard_h - 0.04))
                K(sid, 'steel').tube((*P(a0, tg), Yn(a0) + guard_h), (*P(a1, tg), Yn(a1) + guard_h))
            K(sid, 'steel').tube((*P(0.04, tg), ya), (*P(0.04, tg), Yn(0.04) + guard_h + RAIL_R), r=0.022)
        elif kind == 'rail':
            # open side over a lower floor (<= 0.45 m): round handrail on round posts, set 0.06 inside the edge
            ur = te - side * 0.06
            pa = [0.12] + ([L / 2] if L > 1.6 else []) + [L - 0.12]
            for a in pa:
                top = ya + (min(N - 1, int(a / g)) + 1) * h
                K(sid, 'steel').tube((*P(a, ur), top), (*P(a, ur), Yn(a) + RAIL_H + RAIL_R), r=0.022)
            for a0, a1 in ((0.0, a_top), (a_top, L)):
                if a1 - a0 < 1e-3: continue
                b0, b1 = max(a0, 0.12), min(a1, L - 0.12)
                K(sid, 'steel').tube((*P(b0, ur), Yn(b0) + RAIL_H), (*P(b1, ur), Yn(b1) + RAIL_H))
            col_t = 0.12
        elif kind == 'wall':
            # wall-mounted round handrail 0.07 inside the rect edge, brackets to the wall line, level runs 0.3 at both ends
            ur = te - side * 0.07
            pts = [(-0.3, Yn(0)), (0.0, Yn(0)), (a_top, yb), (L + 0.3, yb)]
            for (a0, y0), (a1, y1) in zip(pts, pts[1:]):
                K(sid, 'steel').tube((*P(a0, ur), y0 + RAIL_H), (*P(a1, ur), y1 + RAIL_H))
            for i in range(4):
                a = -0.2 + i * (L + 0.4) / 3
                yy = Yn(min(max(a, 0.0), L)) + RAIL_H
                K(sid, 'steel').tube((*P(a, te), yy), (*P(a, ur), yy), r=0.012, n=4)
        # side guard collider: the band inside the rect, from the lower floor to above the top
        G.useg(f'COL_VC_{sid}_{"L" if side > 0 else "R"}', None, P(0.0, te), P(L, te), col_t, min(base, ya), yb + COL_UP,
               side=-1 if side > 0 else 1)
    # walkable ramp over the whole rect + the top tread / landing strips that overlap the neighbouring floors
    # the ramp runs from the foot to the front edge of the top tread (ya -> yb), the top tread itself is WALK_ at yb: no
    # 'ramp below a flat top tread' step at the head (at 9 m/s that step + one frame of ramp exceeded the 0.25 snap)
    a, b, c, d = bbox(lq(P, 0.0, a_top, -Wd / 2, Wd / 2))
    G.ubox_dir(f'STAIR_VC_{sid}', None, a, b, ya, yb, c, d, rise=s['rise_dir'])
    if walk_top:
        a, b, c, d = bbox(lq(P, a_top, L + top_ext, -Wd / 2, Wd / 2))
        G.ubox(f'WALK_VC_{sid}_top', None, a, b, yb - 0.1, yb, c, d)
    if ya >= 0.3:
        a, b, c, d = bbox(lq(P, -0.3, 0.05, -Wd / 2, Wd / 2))
        G.ubox(f'WALK_VC_{sid}_bot', None, a, b, ya - 0.1, ya, c, d)
    return P, L, Wd, ya, yb, N, h, g


# ---------------------------------------------------------------- 1. door landing + steps down to L1 (r4.1: NW court only)
def door_steps(G, K, s):
    """stacking.md r4.1 section 4: a landing at `landing` inside the door (podium, tile top), stairs[step_<door>] down to L1,
    glass guards 1.07 on the landing's open sides and on both sides of the flight (not across the flight foot)."""
    sid = s['id']; d = G.door(s['door'])
    lu0, lu1, lv0, lv1 = d['landing']; yl = G.Y('landing'); y1 = G.Y(s['y0'])
    assert abs(G.Y(s['y1']) - yl) < 1e-6
    P, L, Wd, ya, yb, N, h, g = straight(G, K, s, 'floor_tile', {1: 'guard', -1: 'guard'}, walk_top=False)
    # podium (tile) + steel edge where it meets the flight head
    K(sid, 'floor_tile').box(lu0, lu1, lv0, lv1, y1, yl)
    # WALK over the landing and the top tread (same width: plan landing width = flight width = door width + 0.4)
    a, b, c, e = bbox(lq(P, (N - 1) * g, L, -Wd / 2, Wd / 2))
    G.ubox(f'WALK_VC_{sid}_landing', None, min(a, lu0), max(b, lu1), yl - 0.1, yl, min(c, lv0), max(e, lv1))
    # landing guards on its two side edges: from the door wall line to the flight head (the flight's guards continue them)
    ex, ey = s['rise_dir']                                       # flight rises toward the door: landing lies at +rise_dir
    if ex:   # flight along u: landing sides are v = lv0 / lv1, running u lu0..lu1
        segs = [((lu0, lv0 + 0.03), (lu1, lv0 + 0.03), lv0), ((lu0, lv1 - 0.03), (lu1, lv1 - 0.03), lv1)]
    else:
        segs = [((lu0 + 0.03, lv0), (lu0 + 0.03, lv1), lu0), ((lu1 - 0.03, lv0), (lu1 - 0.03, lv1), lu1)]
    for i, (pa, pb, _) in enumerate(segs):
        (au, av), (bu, bv) = pa, pb
        if ex: q = [(au, av - GLASS_T / 2), (bu, bv - GLASS_T / 2), (bu, bv + GLASS_T / 2), (au, av + GLASS_T / 2)]
        else: q = [(au - GLASS_T / 2, av), (bu - GLASS_T / 2, bv), (bu + GLASS_T / 2, bv), (au + GLASS_T / 2, av)]
        K(sid, 'glass').hexa(q, yl + 0.02, yl + GUARD_H - 0.04)
        K(sid, 'steel').tube((au, av, yl + GUARD_H), (bu, bv, yl + GUARD_H))
        # post at the door-wall end (the flight-head end is shared with the flight's guard post line)
        far = max((pa, pb), key=lambda p: p[0] * ex + p[1] * ey)
        K(sid, 'steel').tube((far[0], far[1], yl), (far[0], far[1], yl + GUARD_H + RAIL_R), r=0.022)
        G.useg(f'COL_VC_{sid}_land{i}', None, pa, pb, 0.06, y1, yl + COL_UP)


def centre_rail(G, K, s, P, L, ya, yb, N, h, g):
    """Intermediate handrail on the flight axis (QP: the canopy stair has lanes split by handrails), end posts, thin COL."""
    sid = s['id']; Yn = lambda a: min(yb, ya + h + a * h / g)
    a0, a1 = 0.25, (N - 1) * g
    K(sid, 'steel').tube((*P(a0, 0.0), Yn(a0) + RAIL_H), (*P(a1, 0.0), Yn(a1) + RAIL_H))
    for a in (a0, (a0 + a1) / 2, a1):
        top = ya + (min(N - 1, int(a / g)) + 1) * h
        K(sid, 'steel').tube((*P(a, 0.0), top), (*P(a, 0.0), Yn(a) + RAIL_H + RAIL_R), r=0.022)
    G.useg(f'COL_VC_{sid}_mid', None, P(a0, -0.03), P(a1, -0.03), 0.06, ya, yb + COL_UP)


def u_stair(G, K, s1, s2):
    """r4.1 canopy U-stair (stacking.md 5.1; user: two flights, 180 deg, one storey; QP footprint): flight 1 (open outer side
    + well side), mid landing at u_land against the court wall, flight 2 back to F1 along the canopy-block wall."""
    L1, F1, ceil = G.Y('L1'), G.Y('F1'), G.Y('L1_ceiling')
    def sides(s):
        """open outer side -> glass; side on the well -> glass; side on the well room's wall line -> wall rail"""
        P, L, Wd = frame(s['rect'], s['rise_dir']); wu0, wu1, wv0, wv1 = G.room('u_stair_well')['rect']; out = {}
        for sd in (1, -1):
            pu, pv = P(L / 2, sd * Wd / 2)
            out[sd] = 'wall' if (abs(pu - wu0) < 0.01 or abs(pv - wv0) < 0.01 or abs(pv - wv1) < 0.01) else 'glass'
        return out
    r1 = straight(G, K, s1, 'floor_dark', sides(s1), stringer='trim_white', top_ext=0.35)
    centre_rail(G, K, s1, *r1[:2], *r1[3:])
    r2 = straight(G, K, s2, 'floor_dark', sides(s2), soffit=SOFFIT_D, stringer='trim_white', top_ext=0.35)
    centre_rail(G, K, s2, *r2[:2], *r2[3:])
    # mid landing: slab (white soffit, dark carpet top), WALK_, glass guard + rail on its open end, COL
    lu0, lu1, lv0, lv1 = G.PLAN['u_stair_landing']['rect']; yl = G.Y(G.PLAN['u_stair_landing']['y'])
    sid = 'u_stair_landing'; ysof = yl - 0.3
    K(sid, 'trim_white').box(lu0, lu1, lv0, lv1, ysof, yl - 0.02)
    K(sid, 'floor_dark').box(lu0, lu1, lv0, lv1, yl - 0.02, yl)
    G.ubox(f'WALK_VC_{sid}', None, lu0, lu1, yl - 0.1, yl, lv0, lv1)
    wu0, wu1, wv0, wv1 = G.room('u_stair_well')['rect']
    for uu in (lu0, lu1):
        if abs(uu - wu1) > 0.01 or uu == lu0: continue      # only the end that is open (east, u = well u1 = lounge side)
        K(sid, 'glass').box(uu - 0.03 - GLASS_T, uu - 0.03, lv0, lv1, yl + 0.02, yl + GUARD_H - 0.04)
        K(sid, 'steel').tube((uu - 0.03, lv0, yl + GUARD_H), (uu - 0.03, lv1, yl + GUARD_H))
        K(sid, 'steel').tube((uu - 0.09, lv0, yl + RAIL_H), (uu - 0.09, lv1, yl + RAIL_H))
        G.ubox(f'COL_VC_{sid}_e', None, uu - 0.06, uu, ysof, yl + COL_UP, lv0, lv1)
        # no walking under the landing from the L1 side (soffit 1.9): COL below it on the open end
        G.ubox(f'COL_VC_{sid}_under', None, uu - 0.06, uu, L1, ysof, lv0, lv1)
    # under flight 2 (closed soffit, low near its foot): stop L1 walkers coming from the hall where the soffit is ~2 m
    P2, L2, W2 = r2[0], r2[1], r2[2]
    G.useg(f'COL_VC_{s2["id"]}_under', None, P2(0.05, -W2 / 2), P2(0.05, W2 / 2), 0.1, L1, yl - 0.1)
    # F1 guards round the well where F1 floor meets it: east edge (lounge, u = well u1) and the north edge above flight 1's
    # foot (f1_arrival, v = well v1, from the well gap to u1). Glass + rail on the slab edge, COL, WALK strip (the shell's
    # F1 WALK_ stops 0.3 short of the void)
    f2u = max(s2['rect'][0], s2['rect'][1]) if s2['rect'][1] < s1['rect'][0] else s2['rect'][0]   # east edge of flight 2
    gap_u = min(s1['rect'][0], s1['rect'][1])                                                    # west edge of flight 1
    gu0 = (f2u + gap_u) / 2 - 0.1                                                                 # well gap start
    sid = 'u_stair_well'
    for nm, (a, b), q in (('e', ((wu1, wv0), (wu1, wv1)), [wu1 + 0.03, wu1 + 0.03 + GLASS_T, wv0, wv1 + 0.03]),
                          ('n', ((f2u, wv1), (wu1, wv1)), [f2u, wu1 + 0.03, wv1 + 0.03, wv1 + 0.03 + GLASS_T])):
        K(sid, 'glass').box(q[0], q[1], q[2], q[3], F1 + 0.02, F1 + GUARD_H - 0.04)
        c = ((q[0] + q[1]) / 2, q[2], q[3]) if nm == 'e' else (q[0], q[1], (q[2] + q[3]) / 2)
        if nm == 'e': K(sid, 'steel').tube((c[0], c[1], F1 + GUARD_H), (c[0], c[2], F1 + GUARD_H))
        else: K(sid, 'steel').tube((c[0], c[2], F1 + GUARD_H), (c[1], c[2], F1 + GUARD_H))
        K(sid, 'trim_white').box(*( [wu1, wu1 + 0.03, wv0, wv1 + 0.03] if nm == 'e' else [f2u, wu1 + 0.03, wv1, wv1 + 0.03]),
                                 ceil, F1)    # slab edge fascia
        G.useg(f'COL_VC_{sid}_{nm}', None, a, b, 0.08, ceil, F1 + COL_UP, side=-1 if nm == 'e' else 1)
    G.ubox(f'WALK_VC_{sid}_e', None, wu1, wu1 + 0.35, F1 - 0.1, F1, wv0, wv1 + 0.35)
    G.ubox(f'WALK_VC_{sid}_n', None, f2u, wu1 + 0.35, F1 - 0.1, F1, wv1, wv1 + 0.35)


# ---------------------------------------------------------------- 2. curved_stair: one open flight L1 -> F1
def column_trim(G, rect):
    """Trim the flight's long sides so it clears every 0.85 m column (plan.json columns_sq) by COL_CLEAR (r1 lead ruling:
    the column wins). Returns (rect, [columns hit])."""
    u0, u1, v0, v1 = rect; hit = []
    r = COL_SIZE / 2
    for cu, cv in G.F('columns_sq'):
        if cu + r <= u0 or cu - r >= u1 or cv + r <= v0 or cv - r >= v1: continue
        hit.append((cu, cv))
        if cu > (u0 + u1) / 2: u1 = min(u1, cu - r - COL_CLEAR)
        else: u0 = max(u0, cu + r + COL_CLEAR)
    return [u0, u1, v0, v1], hit


def curved_stair(G, K, s):
    sid = s['id']
    rect, hit = column_trim(G, s['rect'])
    P, L, Wd, ya, yb, N, h, g = straight(G, K, s, 'floor_dark', {1: 'glass', -1: 'glass'}, rect=rect, nose=False,
                                         soffit=SOFFIT_D, stringer='trim_white', top_ext=0.45)
    # no walking into the low part of the closed underside (entry only possible from the head end, under the F1 slab)
    a_c = (UNDER_HEAD + SOFFIT_D - ya - h) * g / h
    G.useg(f'COL_VC_{sid}_under', None, P(a_c, -Wd / 2), P(a_c, Wd / 2), 0.1, ya, UNDER_HEAD)
    # F1 hole f1_plate.curved_stair_top: the flight's glass closes its west side; where the column trim left a strip of the
    # hole east of the flight (between the void edge v 38.98 and the column), fill it with slab + guard it on the void edge
    hu0, hu1, hv0, hv1 = G.room('f1_plate')['curved_stair_top']
    f1 = G.Y('F1'); ceil = G.Y('L1_ceiling')
    # the shell's F1 WALK_ stops 0.3 short of the hole (zone-shell r4 #3): the hole's guard owner fills that strip, else a
    # player pressed against the 0.06 glass COL (centre 0.35 + 0.06 from the edge) stands off the shell's walkable
    G.ubox(f'WALK_VC_{sid}_hole_w', None, hu0 - 0.35, hu0, f1 - 0.1, f1, hv0, hv1 + 0.35)
    G.ubox(f'WALK_VC_{sid}_hole_e', None, hu1, hu1 + 0.35, f1 - 0.1, f1, hv0, hv1 + 0.35)
    for cu, cv in hit:
        fu0, fu1 = rect[1], hu1                          # east strip of the hole
        fv1 = min(hv1, cv - COL_SIZE / 2)
        if fu1 - fu0 < 0.02 or fv1 - hv0 < 0.02: continue
        K(sid, 'trim_white').box(fu0, fu1, hv0, fv1, ceil, f1 - 0.02)
        K(sid, 'carpet').box(fu0, fu1, hv0, fv1, f1 - 0.02, f1)
        K(sid, 'glass').box(fu0, fu1, hv0 + 0.03, hv0 + 0.03 + GLASS_T, f1 + 0.02, f1 + GUARD_H - 0.04)
        K(sid, 'steel').tube((fu0, hv0 + 0.04, f1 + GUARD_H), (fu1, hv0 + 0.04, f1 + GUARD_H))
        G.ubox(f'COL_VC_{sid}_fill', None, fu0, fu1, ceil, f1 + COL_UP, hv0, hv0 + 0.08)
        G.ubox(f'WALK_VC_{sid}_fill', None, fu0, fu1, f1 - 0.1, f1, hv0, fv1)


# ---------------------------------------------------------------- 3. pit_stair: bleacher aisle with a centre pair of rails
def pit_stair(G, K, s):
    sid = s['id']
    P, L, Wd, ya, yb, N, h, g = straight(G, K, s, 'wood_light', {1: 'none', -1: 'none'}, nose=False, top_ext=0.07)
    Yn = lambda a: min(yb, ya + h + a * h / g)
    a0, a1 = 0.2, (N - 1) * g + 0.1
    for t in (-0.2, 0.2):
        K(sid, 'steel').tube((*P(a0, t), Yn(a0) + RAIL_H), (*P(a1, t), Yn(a1) + RAIL_H))
        for a in (a0, L / 2, a1):
            top = ya + (min(N - 1, int(a / g)) + 1) * h
            K(sid, 'steel').tube((*P(a, t), top), (*P(a, t), Yn(a) + RAIL_H + RAIL_R), r=0.02)
    # aisle step lights (photo P1: small lights in the aisle risers): a thin lit strip in every second riser
    for k in range(1, N, 2):
        y = ya + k * h
        K(sid, 'light').hexa(lq(P, k * g - 0.004, k * g + 0.002, -0.5, 0.5), y + 0.04, y + 0.07)
    G.useg(f'COL_VC_{sid}_mid', None, P(a0, -0.25), P(a1, -0.25), 0.5, ya, yb + COL_UP)


# ---------------------------------------------------------------- West Addition glass stair (kept from r2)
def wa_glass_stair(G, K, s):
    """Photo P3 (West_Addition_Curry): glass treads lit mint, deep steel side stringers, frameless glass balustrades both
    sides, round steel handrails on stand-offs, single straight flight to the mezzanine (r2 geometry, accepted)."""
    sid = s['id']
    P, L, Wd, ya, yb, N, h, g = straight(G, K, s, 'glass', {1: 'glass', -1: 'glass'}, nose=False, open_treads=True,
                                         guard_h=1.0, top_rail=False)
    tl, tr = Wd / 2 - STRINGER_T, -Wd / 2 + STRINGER_T
    for k in range(N):
        top = ya + (k + 1) * h
        K(sid, 'accent_mint').hexa(lq(P, k * g - 0.012, k * g + 0.05, tr, tl), top - 0.05, top + 0.003)
        K(sid, 'accent_mint').hexa(lq(P, (k + 1) * g - 0.06, (k + 1) * g - 0.02, tr + 0.02, tl - 0.02), top - 0.06, top - 0.045)
    a = 0.55 * L; y_under = ya + h + a * h / g - 0.45
    (pu, pv) = P(a, 0.0)
    K(sid, 'steel').box(pu - 0.07, pu + 0.07, pv - 0.07, pv + 0.07, ya, y_under)
    K(sid, 'steel').hexa(lq(P, a - 0.08, a + 0.08, tr, tl), y_under, y_under + 0.12)


def tier_steps(G, K, s):
    """WA tier edge (kept): 3 carpeted risers along the whole edge, short handrails between the mid-house columns."""
    sid = s['id']
    P, L, Wd, ya, yb, N, h, g = straight(G, K, s, 'carpet', {1: 'none', -1: 'none'}, nose=False, top_ext=0.0)
    u0, u1, v0, v1 = s['rect']
    cols = sorted(c[1] for c in G.F('wa_columns_mid'))
    stops = [v0] + cols + [v1]
    Yn = lambda a: min(yb, ya + h + a * h / g)
    for i, (va, vb) in enumerate(zip(stops, stops[1:])):
        if vb - va < 3.0: continue
        vm = (va + vb) / 2
        a0, a1 = 0.08, L - 0.08
        (pu0, _), (pu1, _) = P(a0, 0.0), P(a1, 0.0)
        K(sid, 'steel').tube((pu0, vm, ya + h), (pu0, vm, Yn(a0) + RAIL_H + RAIL_R), r=0.022)
        K(sid, 'steel').tube((pu1, vm, yb), (pu1, vm, Yn(a1) + RAIL_H + RAIL_R), r=0.022)
        K(sid, 'steel').tube((pu0, vm, Yn(a0) + RAIL_H), (pu1, vm, Yn(a1) + RAIL_H))
        G.useg(f'COL_VC_{sid}_rail{i}', None, (min(pu0, pu1), vm - 0.03), (max(pu0, pu1), vm - 0.03), 0.06, ya, yb + COL_UP)


# ---------------------------------------------------------------- glass elevator + F1 bridge
def elevator(G, K, e):
    eid = 'elev'
    u0, u1, v0, v1 = e['rect']
    ybot, ytop = G.Y('L1'), G.Y('f2')          # the atrium zone continues the shaft above NEU Floor 2
    T, MW = 0.1, 0.08                          # mullion sections
    gi = 0.04                                  # glass plane inset from the rect edge
    vc = (v0 + v1) / 2
    dw, dh = 1.1, 2.15
    dv0, dv1 = vc - dw / 2, vc + dw / 2
    # door per stop: face u (u0 for -u, u1 for +u), sill height, outward normal sign
    doors = []
    for lev, (nu, nv) in e['doors'].items():
        doors.append((u1 if nu > 0 else u0, G.Y(lev), nu))
    # glass faces (v faces full height; u faces split around their doors)
    K(eid, 'glass').box(u0 + gi, u1 - gi, v0 + gi, v0 + gi + GLASS_T, ybot, ytop)
    K(eid, 'glass').box(u0 + gi, u1 - gi, v1 - gi - GLASS_T, v1 - gi, ybot, ytop)
    for uf in (u0, u1):
        gu0 = u0 + gi if uf == u0 else u1 - gi - GLASS_T
        dys = sorted(y for (fu, y, _) in doors if fu == uf)
        K(eid, 'glass').box(gu0, gu0 + GLASS_T, v0 + gi, dv0 - 0.06, ybot, ytop)
        K(eid, 'glass').box(gu0, gu0 + GLASS_T, dv1 + 0.06, v1 - gi, ybot, ytop)
        lo = ybot
        for y in dys:
            if y - lo > 0.01: K(eid, 'glass').box(gu0, gu0 + GLASS_T, dv0 - 0.06, dv1 + 0.06, lo, y)
            lo = y + dh + 0.08
        K(eid, 'glass').box(gu0, gu0 + GLASS_T, dv0 - 0.06, dv1 + 0.06, lo, ytop)
    # white mullions: corners, intermediates <= 1.6 m on the v faces, transoms at the base, F1 slab line and the top
    for uu in (u0, u1):
        for vv in (v0, v1):
            K(eid, 'trim_white').box(uu - T / 2, uu + T / 2, vv - T / 2, vv + T / 2, ybot, ytop)
    for fixed in (v0, v1):
        n = max(1, math.ceil((u1 - u0) / 1.6))
        for i in range(1, n):
            c = u0 + (u1 - u0) * i / n
            K(eid, 'trim_white').box(c - MW / 2, c + MW / 2, fixed - MW / 2, fixed + MW / 2, ybot, ytop)
    for uf in (u0, u1):   # door jamb mullions on the u faces
        for c in (dv0 - 0.06, dv1 + 0.06):
            K(eid, 'trim_white').box(uf - MW / 2, uf + MW / 2, c - MW / 2, c + MW / 2, ybot, ytop)
    f1 = G.Y('F1')
    for y0, y1 in ((ybot, ybot + 0.1), (f1 - 0.4, f1 + 0.02), (ytop - 0.12, ytop)):
        K(eid, 'trim_white').box(u0 - T / 2, u1 + T / 2, v0 - T / 2, v0 + T / 2, y0, y1)
        K(eid, 'trim_white').box(u0 - T / 2, u1 + T / 2, v1 - T / 2, v1 + T / 2, y0, y1)
        for uf in (u0, u1):
            for a, b in ((v0, dv0 - 0.06), (dv1 + 0.06, v1)):
                K(eid, 'trim_white').box(uf - T / 2, uf + T / 2, a, b, y0, y1)
            if not any(fu == uf and y0 < y + 0.1 and y1 > y - 0.1 for fu, y, _ in doors):
                K(eid, 'trim_white').box(uf - T / 2, uf + T / 2, dv0 - 0.06, dv1 + 0.06, y0, y1)
    # shaft doors: steel frame + two closed leaves + sill, call panel with a lit button pair on the outside
    for uf, yf, nu in doors:
        o = nu * 0.06
        K(eid, 'steel').box(uf - 0.06, uf + 0.06, dv0 - 0.08, dv0, yf, yf + dh + 0.08)
        K(eid, 'steel').box(uf - 0.06, uf + 0.06, dv1, dv1 + 0.08, yf, yf + dh + 0.08)
        K(eid, 'steel').box(uf - 0.06, uf + 0.06, dv0 - 0.08, dv1 + 0.08, yf + dh, yf + dh + 0.08)
        K(eid, 'steel').box(uf - 0.02, uf + 0.02, dv0, vc - 0.005, yf, yf + dh)
        K(eid, 'steel').box(uf - 0.02, uf + 0.02, vc + 0.005, dv1, yf, yf + dh)
        K(eid, 'dark_metal').box(uf - 0.06, uf + 0.06, dv0 - 0.08, dv1 + 0.08, yf - 0.02, yf + 0.005)
        pv = dv1 + 0.3; pu = uf + o
        K(eid, 'steel').box(min(pu, pu + nu * 0.02), max(pu, pu + nu * 0.02), pv - 0.07, pv + 0.07, yf + 0.95, yf + 1.3)
        for yb in (1.06, 1.17):
            K(eid, 'light').box(min(pu + nu * 0.02, pu + nu * 0.035), max(pu + nu * 0.02, pu + nu * 0.035),
                                pv - 0.025, pv + 0.025, yf + yb, yf + yb + 0.04)
    # cab parked at L1: steel floor + roof, glass sides, steel corner posts, steel door fronts on both u faces
    yc = ybot
    cu0, cu1 = u0 + 0.14, u1 - 0.14
    cv0, cv1 = vc - 1.1, vc + 1.1
    ch = 2.45
    K(eid, 'steel').box(cu0, cu1, cv0, cv1, yc + 0.02, yc + 0.06)
    K(eid, 'steel').box(cu0, cu1, cv0, cv1, yc + ch, yc + ch + 0.15)
    K(eid, 'dark_metal').box(cu0 + 0.3, cu1 - 0.3, cv0 + 0.3, cv1 - 0.3, yc + ch + 0.15, yc + ch + 0.5)
    for uu in (cu0, cu1 - 0.04):
        for vv in (cv0, cv1 - 0.04):
            K(eid, 'steel').box(uu, uu + 0.04, vv, vv + 0.04, yc, yc + ch)
    K(eid, 'glass').box(cu0 + 0.04, cu1 - 0.04, cv0 + 0.01, cv0 + 0.03, yc, yc + ch)
    K(eid, 'glass').box(cu0 + 0.04, cu1 - 0.04, cv1 - 0.03, cv1 - 0.01, yc, yc + ch)
    for uf in (cu0 + 0.01, cu1 - 0.03):
        K(eid, 'steel').box(uf, uf + 0.02, cv0 + 0.04, cv1 - 0.04, yc, yc + ch)
    K(eid, 'steel').box(cu0 + 0.3, cu1 - 0.3, cv0 + 0.05, cv0 + 0.07, yc + 0.9, yc + 0.95)   # cab handrails
    K(eid, 'steel').box(cu0 + 0.3, cu1 - 0.3, cv1 - 0.07, cv1 - 0.05, yc + 0.9, yc + 0.95)
    for vv in (cv0 - 0.12, cv1 + 0.04):   # guide rails
        K(eid, 'dark_metal').box((u0 + u1) / 2 - 0.05, (u0 + u1) / 2 + 0.05, vv, vv + 0.08, ybot, ytop)
    K(eid, 'dark_metal').box(u0, u1, v0, v1, ybot - 0.01, ybot + 0.02)
    G.ubox('COL_VC_elev', None, u0 - 0.06, u1 + 0.06, ybot, ytop, v0 - 0.05, v1 + 0.05)
    # F1 bridge room(e['bridge']) from the west gallery edge to the shaft door: slab, glass rails both sides, WALK_
    if e.get('bridge'):
        b = G.room(e['bridge']); bu0, bu1, bv0, bv1 = b['rect']; yb = G.Y(b['floor']); ys_ = G.Y('L1_ceiling')
        bid = 'elev_bridge'
        K(bid, 'trim_white').box(bu0, bu1, bv0, bv1, ys_, yb - 0.02)
        K(bid, 'carpet').box(bu0, bu1, bv0, bv1, yb - 0.02, yb)
        for vg, sd in ((bv0 + 0.03, 1), (bv1 - 0.03, -1)):
            K(bid, 'glass').box(bu0, bu1 - 0.07, vg - GLASS_T / 2, vg + GLASS_T / 2, yb + 0.02, yb + GUARD_H - 0.04)
            K(bid, 'steel').tube((bu0, vg, yb + GUARD_H), (bu1 - 0.07, vg, yb + GUARD_H))
            K(bid, 'steel').tube((bu0, vg, yb + RAIL_H - 0.05), (bu1 - 0.07, vg, yb + RAIL_H - 0.05), r=0.02)
            G.ubox(f'COL_VC_{bid}_{"s" if sd > 0 else "n"}', None, bu0 - 0.05, bu1, ys_, yb + COL_UP,
                   vg - 0.04, vg + 0.04)
        # WALK: overlaps the shell's F1 WALK_ (which stops 0.3 short of the void edge u 11.64) and runs to the shaft
        G.ubox(f'WALK_VC_{bid}', None, bu0 - 0.4, bu1, yb - 0.1, yb, bv0, bv1)


def build(bk, G, M):
    K = Kit(G, M)
    us = {s['id']: s for s in G.PLAN['stairs'] if s['id'].startswith('u_stair_')}
    if us: u_stair(G, K, us['u_stair_1'], us['u_stair_2'])
    for s in G.PLAN['stairs']:
        sid = s['id']
        if sid in us: continue
        if s.get('door'):
            door_steps(G, K, s)
        elif sid == 'curved_stair':
            curved_stair(G, K, s)
        elif sid == 'pit_stair':
            pit_stair(G, K, s)
        elif sid == 'wa_tier_steps':
            tier_steps(G, K, s)
        elif sid == 'wa_quad_n':
            # WA middle tier 0.6 down to L1 at the N end of the tier edge (WP dash-dot route): carpet, rails both sides
            straight(G, K, s, 'carpet', {1: 'rail', -1: 'rail'})
        elif sid == 'wa_stair':
            wa_glass_stair(G, K, s)
        elif sid == 'link_drop':
            # Gallery 360 F1 -> Ell foyer (game artifact): tile treads like the corridor floor, wall rails both sides
            # (elllink builds the walls); solid steps down to 0.2 under the foot landing
            straight(G, K, s, 'floor_tile', {1: 'wall', -1: 'wall'}, base=G.Y(s['y0']) - 0.2, top_ext=0.3)
        else:
            print(f'[circulation] stairs[{sid}] has no builder: skipped')
    for e in G.PLAN.get('elevators', []):
        elevator(G, K, e)
    K.emit()
