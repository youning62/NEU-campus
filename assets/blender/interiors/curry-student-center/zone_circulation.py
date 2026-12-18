"""zone 'circulation' (prefix VC_): every stair of plan.json stairs[] and the glass elevator elevators[0].
Owner: circulation specialist. Brief: research/interiors/curry-student-center/zone-circulation.md (rules: zone-common.md).

Everything is read from G.PLAN (rects, rise_dir, y0/y1 level names, elevator rect); only small local constants live here.
Geometry per stair is accumulated per material into ONE mesh object (VC_<id>_<material>) to stay merge-friendly.
Helpers:
  STAIR_VC_<id>            one ramp over the rect from G.Y(y0) to G.Y(y1) (straight flights; the curved stair has one per
                           tread segment, oriented along the arc tangent)
  WALK_VC_<id>_top/_bot    short landing strips overlapping the neighbouring floor (closes seams between rects)
  COL_VC_<id>_L/_R         side guards (inside the rect), so nobody steps off the open/sunken side of a flight
Straight flight frame: a = distance from the foot along rise_dir (0..L), t = across (left = +, rise_dir rotated +90 deg).
Tread k (0..N-1) spans a in [k g, (k+1) g] with top y0 + (k+1) h, so the top tread is flush with the upper floor.
"""
import math

RISER = 0.16       # target riser (brief 0.15-0.17): N = round(rise / RISER) unless plan.json gives 'treads'
RAIL_R = 0.025     # round steel handrail, 0.05 m diameter
RAIL_H = 0.92      # handrail centre above the nosing line
GUARD_H = 1.0      # glass balustrade / stairwell guard above the nosing line / floor
GLASS_T = 0.016    # frameless glass panel thickness
CHEEK_T = 0.12     # solid cheek wall / stairwell wall thickness (inside the stair rect)
STRINGER_T = 0.06  # side stringer band under a glass balustrade (inside the stair rect)
COL_UP = 1.1       # side COL tops = highest walkable of the flight + this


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

    def prism(self, poly, y0, y1):
        n = len(poly)
        b = [self._v(u, v, y0) for u, v in poly]; t = [self._v(u, v, y1) for u, v in poly]
        self.faces += [b[::-1], t] + [(b[i], b[(i + 1) % n], t[(i + 1) % n], t[i]) for i in range(n)]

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
def frame(s):
    """-> P(a, t) plan point, L (run along rise_dir), Wd (width)."""
    u0, u1, v0, v1 = s['rect']; e = tuple(s['rise_dir'])
    if e[1] == 0: L, Wd, B = u1 - u0, v1 - v0, (u0 if e[0] > 0 else u1, (v0 + v1) / 2)
    else: L, Wd, B = v1 - v0, u1 - u0, ((u0 + u1) / 2, v0 if e[1] > 0 else v1)
    n = (-e[1], e[0])
    return (lambda a, t: (B[0] + e[0] * a + n[0] * t, B[1] + e[1] * a + n[1] * t)), L, Wd


def lq(P, a0, a1, t0, t1):
    return [P(a0, t0), P(a1, t0), P(a1, t1), P(a0, t1)]


def ys(a0, a1, f):
    """per-corner heights for lq(P, a0, a1, ...) quads"""
    return [f(a0), f(a1), f(a1), f(a0)]


def risers(G, s):
    ya, yb = G.Y(s['y0']), G.Y(s['y1'])
    N = s.get('treads') or max(1, round((yb - ya) / RISER))
    return ya, yb, N, (yb - ya) / N


def straight(G, K, s, tread_key, sides, nose=True, base=0.0, open_treads=False, top_ext=0.3, stringer='dark_metal'):
    """sides: {+1: kind, -1: kind} for the left (+t) / right (-t) side; kind in 'glass', 'well', 'none'."""
    sid = s['id']; P, L, Wd = frame(s); ya, yb, N, h = risers(G, s); g = L / N
    band = {'glass': STRINGER_T, 'well': CHEEK_T, 'rail': 0.0, 'none': 0.0}
    tl, tr = Wd / 2 - band[sides[1]], -Wd / 2 + band[sides[-1]]
    Yn = lambda a: min(yb, ya + h + a * h / g)          # nosing line (flat on the top tread)
    a_top = (N - 1) * g                                    # front edge of the top tread
    # treads / steps
    for k in range(N):
        top = ya + (k + 1) * h
        if open_treads:
            K(sid, tread_key).hexa(lq(P, k * g - 0.01, (k + 1) * g, tr, tl), top - 0.045, top)
        else:
            K(sid, tread_key).hexa(lq(P, k * g, (k + 1) * g, tr, tl), base, top)
        if nose:
            K(sid, 'steel').hexa(lq(P, k * g - 0.006, k * g + 0.05, tr, tl), top - 0.03, top + 0.004)
    # sides
    for side in (1, -1):
        kind = sides[side]
        if kind == 'none': continue
        te = side * Wd / 2                  # rect edge
        ti = te - side * band[kind]         # inner face of the side band
        col_t = band[kind]
        if kind == 'glass':
            tg = te - side * STRINGER_T / 2
            for a0, a1 in ((0.0, a_top), (a_top, L)):
                if a1 - a0 < 1e-3: continue
                # stringer band (solid side of the flight) up to just above the nosing line
                bot = (lambda a: base) if not open_treads else (lambda a: Yn(a) - 0.35)
                K(sid, 'steel' if open_treads else stringer).hexa(
                    lq(P, a0, a1, ti, te), ys(a0, a1, bot), ys(a0, a1, lambda a: Yn(a) + 0.05))
                K(sid, 'glass').hexa(lq(P, a0, a1, tg - GLASS_T / 2, tg + GLASS_T / 2),
                                     [Yn(a0) + 0.05, Yn(a1) + 0.05, Yn(a1) + 0.05, Yn(a0) + 0.05],
                                     [Yn(a0) + GUARD_H, Yn(a1) + GUARD_H, Yn(a1) + GUARD_H, Yn(a0) + GUARD_H])
                ur = ti - side * 0.06       # handrail on stand-offs inside the glass
                (pu0, pv0), (pu1, pv1) = P(a0, ur), P(a1, ur)
                K(sid, 'steel').tube((pu0, pv0, Yn(a0) + RAIL_H), (pu1, pv1, Yn(a1) + RAIL_H))
            # handrail extensions at the foot: 0.3 m level run + drop post to the floor (photo, WA stair)
            ur = ti - side * 0.06
            (fu, fv), (gu, gv) = P(-0.3, ur), P(0.0, ur)
            K(sid, 'steel').tube((fu, fv, Yn(0) + RAIL_H), (gu, gv, Yn(0) + RAIL_H))
            K(sid, 'steel').tube((fu, fv, ya), (fu, fv, Yn(0) + RAIL_H + RAIL_R))
            # stand-off brackets every ~1.2 m
            nb = max(2, int(L / 1.2))
            for i in range(nb + 1):
                a = i * L / nb
                (b0u, b0v), (b1u, b1v) = P(a, ti), P(a, ur)
                K(sid, 'steel').tube((b0u, b0v, Yn(a) + RAIL_H), (b1u, b1v, Yn(a) + RAIL_H), r=0.012, n=4)
        elif kind == 'well':
            # stairwell side: solid cheek wall from the base to the upper floor, glass guard above it,
            # wall-mounted round handrail along the flight
            K(sid, 'wall_paint').hexa(lq(P, 0.0, L, ti, te), base, yb)
            K(sid, 'trim_white').hexa(lq(P, 0.0, L, ti, te), yb, yb + 0.03)
            tg = (ti + te) / 2
            K(sid, 'glass').hexa(lq(P, 0.0, L, tg - GLASS_T / 2, tg + GLASS_T / 2), yb + 0.03, yb + GUARD_H)
            (pu0, pv0), (pu1, pv1) = P(0.0, tg), P(L, tg)
            K(sid, 'steel').tube((pu0, pv0, yb + GUARD_H + RAIL_R), (pu1, pv1, yb + GUARD_H + RAIL_R))
            ur = ti - side * 0.07
            for a0, a1 in ((0.0, a_top), (a_top, L)):
                if a1 - a0 < 1e-3: continue
                (pu0, pv0), (pu1, pv1) = P(a0, ur), P(a1, ur)
                K(sid, 'steel').tube((pu0, pv0, Yn(a0) + RAIL_H), (pu1, pv1, Yn(a1) + RAIL_H))
            for a in (0.15, L / 2, L - 0.15):
                (b0u, b0v), (b1u, b1v) = P(a, ti), P(a, ur)
                K(sid, 'steel').tube((b0u, b0v, Yn(a) + RAIL_H), (b1u, b1v, Yn(a) + RAIL_H), r=0.012, n=4)
        elif kind == 'rail':
            # open side over a lower floor (<= 0.45 m): round handrail on round posts, set 0.06 inside the edge
            ur = te - side * 0.06
            pa = [0.12] + ([L / 2] if L > 1.6 else []) + [L - 0.12]
            for a in pa:
                pu, pv = P(a, ur); top = ya + (min(N - 1, int(a / g)) + 1) * h
                K(sid, 'steel').tube((pu, pv, top), (pu, pv, Yn(a) + RAIL_H + RAIL_R), r=0.022)
            for a0, a1 in ((0.0, a_top), (a_top, L)):
                if a1 - a0 < 1e-3: continue
                (pu0, pv0), (pu1, pv1) = P(max(a0, 0.12), ur), P(min(a1, L - 0.12), ur)
                K(sid, 'steel').tube((pu0, pv0, Yn(max(a0, 0.12)) + RAIL_H), (pu1, pv1, Yn(min(a1, L - 0.12)) + RAIL_H))
            col_t = 0.12
        # side guard collider: the band inside the rect, from the floor to above the top
        a_, b_ = P(0.0, te), P(L, te)
        G.useg(f'COL_VC_{sid}_{"L" if side > 0 else "R"}', None, a_, b_, max(col_t, 0.06), min(base, ya), yb + COL_UP,
               side=-1 if side > 0 else 1)
    # walkable ramp over the whole rect + landing strips that overlap the neighbouring floors
    u0, u1, v0, v1 = s['rect']
    G.ubox_dir(f'STAIR_VC_{sid}', None, u0, u1, ya, yb, v0, v1, rise=s['rise_dir'])
    q = lq(P, L - 0.05, L + top_ext, -Wd / 2, Wd / 2)
    us, vs = [p[0] for p in q], [p[1] for p in q]
    G.ubox(f'WALK_VC_{sid}_top', None, min(us), max(us), yb - 0.1, yb, min(vs), max(vs))
    if ya >= 0.3:
        q = lq(P, -0.3, 0.05, -Wd / 2, Wd / 2)
        us, vs = [p[0] for p in q], [p[1] for p in q]
        G.ubox(f'WALK_VC_{sid}_bot', None, min(us), max(us), ya - 0.1, ya, min(vs), max(vs))
    return P, L, Wd, ya, yb, N, h, g


def centre_rail(G, K, s, P, L, ya, yb, N, h, g):
    """Intermediate handrail on the stair axis (QP: the wide entry stair has intermediate rails), posts at both ends."""
    sid = s['id']; Yn = lambda a: min(yb, ya + h + a * h / g)
    a0, a1 = 0.25, (N - 1) * g
    (p0u, p0v), (p1u, p1v) = P(a0, 0.0), P(a1, 0.0)
    K(sid, 'steel').tube((p0u, p0v, Yn(a0) + RAIL_H), (p1u, p1v, Yn(a1) + RAIL_H))
    for a, (pu, pv) in ((a0, (p0u, p0v)), (a1, (p1u, p1v))):
        top = ya + (int(a / g) + 1) * h
        K(sid, 'steel').tube((pu, pv, top), (pu, pv, Yn(a) + RAIL_H + RAIL_R), r=0.022)
    a_, b_ = P(a0, -0.03), P(a1, -0.03)
    G.useg(f'COL_VC_{sid}_mid', None, a_, b_, 0.06, ya, yb + COL_UP)


# ---------------------------------------------------------------- curved stair (fan of treads on an arc)
# QP draws the stair at the pit's NW corner as a gentle arc. Fitting circles to the traced outer / inner edges
# (QP px -> plan) gives a centre at (rect.u0 + 11.68, rect.v1 + 1.32), outer radius 11.6, inner radius 9.6.
ARC_DC = (11.68, 1.32)
ARC_RO, ARC_RI = 11.6, 9.6


def curved(G, K, s):
    sid = s['id']; u0, u1, v0, v1 = s['rect']; ya, yb, N, h = risers(G, s)
    cu, cv = u0 + ARC_DC[0], v1 + ARC_DC[1]
    RO, RI = ARC_RO, ARC_RI; RC = RI + CHEEK_T
    pt = lambda r, ph: (cu + r * math.cos(ph), cv + r * math.sin(ph))
    # angles (points left of the centre, below it): top end where the inner edge reaches v1, foot where it reaches u1
    ph_top = math.pi - math.asin((v1 - cv) / RI)
    ph_bot = math.pi + math.acos((cu - u1) / RI)
    dph = (ph_bot - ph_top) / N
    ph = [ph_bot - k * dph for k in range(N + 1)]            # ph[k] = front edge of tread k, ph[N] = top end
    Yn = lambda j: min(yb, ya + (j + 1) * h)                   # nosing height at edge j
    pit_edge = G.room('pit')['poly'][-1][1]                    # pit north edge (v at its NW corner)
    for k in range(N):
        top = ya + (k + 1) * h
        q = [pt(RC, ph[k]), pt(RO, ph[k]), pt(RO, ph[k + 1]), pt(RC, ph[k + 1])]
        K(sid, 'floor_dark').hexa(q, 0.0, top)
        # steel nosing on the front (lower) edge
        dn = lambda r: 0.05 / r
        K(sid, 'steel').hexa([pt(RC, ph[k] + 0.006 / RC), pt(RO, ph[k] + 0.006 / RO), pt(RO, ph[k] - dn(RO)), pt(RC, ph[k] - dn(RC))],
                             top - 0.03, top + 0.004)
        # outer side: glass balustrade (set into the treads) + round handrail on it
        rg = RO - 0.03
        a, b = pt(rg - GLASS_T / 2, ph[k]), pt(rg - GLASS_T / 2, ph[k + 1])
        c, d = pt(rg + GLASS_T / 2, ph[k + 1]), pt(rg + GLASS_T / 2, ph[k])
        y0s = [Yn(k) - h, Yn(k + 1) - h, Yn(k + 1) - h, Yn(k) - h]
        y1s = [Yn(k) + GUARD_H, Yn(k + 1) + GUARD_H, Yn(k + 1) + GUARD_H, Yn(k) + GUARD_H]
        K(sid, 'glass').hexa([a, b, c, d], y0s, y1s)
        ra, rb = pt(rg - 0.07, ph[k]), pt(rg - 0.07, ph[k + 1])
        K(sid, 'steel').tube((*ra, Yn(k) + RAIL_H), (*rb, Yn(k + 1) + RAIL_H))
        # inner side: solid cheek (inside the annulus), white cap, wall-mounted handrail
        q = [pt(RI, ph[k]), pt(RC, ph[k]), pt(RC, ph[k + 1]), pt(RI, ph[k + 1])]
        K(sid, 'wall_paint').hexa(q, 0.0, [Yn(k) + GUARD_H, Yn(k) + GUARD_H, Yn(k + 1) + GUARD_H, Yn(k + 1) + GUARD_H])
        K(sid, 'trim_white').hexa(q, [Yn(k) + GUARD_H, Yn(k) + GUARD_H, Yn(k + 1) + GUARD_H, Yn(k + 1) + GUARD_H],
                                  [Yn(k) + GUARD_H + 0.03, Yn(k) + GUARD_H + 0.03, Yn(k + 1) + GUARD_H + 0.03, Yn(k + 1) + GUARD_H + 0.03])
        ra, rb = pt(RC + 0.07, ph[k]), pt(RC + 0.07, ph[k + 1])
        K(sid, 'steel').tube((*ra, Yn(k) + RAIL_H), (*rb, Yn(k + 1) + RAIL_H))
        # colliders: outer glass (thin, inward) and inner cheek (outward = into the annulus)
        G.useg(f'COL_VC_{sid}_out{k}', None, pt(RO, ph[k]), pt(RO, ph[k + 1]), 0.06, 0.0, yb + COL_UP, side=-1)
        G.useg(f'COL_VC_{sid}_in{k}', None, pt(RI, ph[k]), pt(RI, ph[k + 1]), CHEEK_T, 0.0, yb + COL_UP, side=1)
        # walkable: one short ramp per tread segment along the arc tangent (rises with decreasing angle)
        pm = (ph[k] + ph[k + 1]) / 2; rm = (RI + RO) / 2
        mx, mz = G.W(*pt(rm, pm))
        tu, tv = math.sin(pm), -math.cos(pm)
        dx = tu * G.TU[0] + tv * G.NV[0]; dz = tu * G.TU[1] + tv * G.NV[1]
        rot = math.atan2(-dz, dx); ln = RO * dph * 1.03; wd = RO - RI
        G._bk.box(f'STAIR_VC_{sid}_{k}', None, mx - ln / 2, mx + ln / 2, ya + k * h, ya + (k + 1) * h, mz - wd / 2, mz + wd / 2, rot_y=rot)
    # handrail returns at the foot (level run + post)
    for r, d in ((RO - 0.1, -1), (RC + 0.07, 1)):
        a, b = pt(r, ph[0]), pt(r, ph[0] + 0.3 / r)
        K(sid, 'steel').tube((*b, Yn(0) + RAIL_H), (*a, Yn(0) + RAIL_H))
        K(sid, 'steel').tube((*b, ya), (*b, Yn(0) + RAIL_H + RAIL_R))
    # --- the part of the rect north of the pit edge that the arc does not cover: upper-level floor fills
    sin_in = (pit_edge - cv) / RI
    ph_ie = math.pi - math.asin(sin_in)                    # inner arc at the pit edge
    ph_oe = math.pi - math.asin((pit_edge - cv) / RO)      # outer arc at the pit edge
    arc = lambda r, p0, p1, n=6: [pt(r, p0 + (p1 - p0) * i / n) for i in range(n + 1)]
    inner_fill = arc(RI, ph_ie, ph_top) + [(u1, v1), (u1, pit_edge)]
    outer_fill = [(u0, pit_edge)] + arc(RO, ph_oe, ph[N]) + [pt(RI, ph[N]), (u0, v1)]
    for nm, poly in (('in', inner_fill), ('out', outer_fill)):
        K(sid, 'carpet').prism(poly, yb - 0.1, yb)
    # closing wall between the inner cheek and the end of pit_wall_n (seals the pit at the pit edge), + COL
    a, b = pt(RI, ph_ie), (u1, pit_edge)
    K(sid, 'wall_paint').hexa([a, b, (b[0], b[1] - 0.15), (a[0], a[1] - 0.15)], 0.0, yb + GUARD_H)
    K(sid, 'trim_white').hexa([a, b, (b[0], b[1] - 0.15), (a[0], a[1] - 0.15)], yb + GUARD_H, yb + GUARD_H + 0.03)
    G.useg(f'COL_VC_{sid}_close', None, a, b, 0.15, 0.0, yb + COL_UP, side=-1)
    # WALK rectangles (rectangles only, never over treads 0..N-2)
    v_t = cv + RI * math.sin(ph[N - 1])                    # highest v of the top tread's front edge
    G.ubox(f'WALK_VC_{sid}_top', None, u0 - 0.05, u1 + 0.05, yb - 0.1, yb, v_t, v1 + 0.3)
    ui = cu + RI * math.cos(ph_ie)
    G.ubox(f'WALK_VC_{sid}_in', None, ui + 0.01, u1 + 0.05, yb - 0.1, yb, pit_edge, v_t + 0.01)
    v_hi = min(v_t, cv + RO * math.sin(ph[N]))
    uo = cu - math.sqrt(RO * RO - (v_hi - cv) ** 2)
    G.ubox(f'WALK_VC_{sid}_out', None, u0 - 0.05, uo - 0.01, yb - 0.1, yb, pit_edge, v_t + 0.01)


# ---------------------------------------------------------------- West Addition glass stair
def wa_glass_stair(G, K, s):
    """Photo West_Addition_Curry: glass treads lit green, deep steel side stringers, frameless glass balustrades both
    sides, round steel handrails on stand-offs, single straight flight to the mezzanine."""
    sid = s['id']
    P, L, Wd, ya, yb, N, h, g = straight(G, K, s, 'glass', {1: 'glass', -1: 'glass'}, nose=False, open_treads=True)
    tl, tr = Wd / 2 - STRINGER_T, -Wd / 2 + STRINGER_T
    for k in range(N):
        top = ya + (k + 1) * h
        # lit front edge (green LED strip) + a faint green under-glow bar at the back of the tread
        K(sid, 'accent_green').hexa(lq(P, k * g - 0.012, k * g + 0.05, tr, tl), top - 0.05, top + 0.003)
        K(sid, 'accent_green').hexa(lq(P, (k + 1) * g - 0.06, (k + 1) * g - 0.02, tr + 0.02, tl - 0.02), top - 0.06, top - 0.045)
    # stringers: deeper steel beams outside the glass treads (photo), centre support post at ~55 % of the run
    a = 0.55 * L; y_under = ya + h + a * h / g - 0.45
    (pu, pv) = P(a, 0.0)
    K(sid, 'steel').box(pu - 0.07, pu + 0.07, pv - 0.07, pv + 0.07, ya, y_under)
    K(sid, 'steel').hexa(lq(P, a - 0.08, a + 0.08, tr, tl), y_under, y_under + 0.12)


def tier_steps(G, K, M, s):
    """WA tier edge: 3 carpeted risers along the whole edge, short handrails (2 posts each) between the mid-house columns."""
    sid = s['id']
    P, L, Wd, ya, yb, N, h, g = straight(G, K, s, 'carpet', {1: 'none', -1: 'none'}, nose=False, base=0.0, top_ext=0.0)
    u0, u1, v0, v1 = s['rect']
    cols = sorted(c[1] for c in G.F('wa_columns_mid'))
    stops = [v0] + cols + [v1]
    Yn = lambda a: min(yb, ya + h + a * h / g)
    for i, (va, vb) in enumerate(zip(stops, stops[1:])):
        if vb - va < 3.0: continue
        vm = (va + vb) / 2
        # local frame: rise along +u for this stair (rise_dir from plan), rail runs across the flight along the rise
        a0, a1 = 0.08, L - 0.08
        p0, p1 = P(a0, 0.0), P(a1, 0.0)
        (pu0, _), (pu1, _) = p0, p1
        K(sid, 'steel').tube((pu0, vm, ya + h), (pu0, vm, Yn(a0) + RAIL_H + RAIL_R), r=0.022)
        K(sid, 'steel').tube((pu1, vm, yb), (pu1, vm, Yn(a1) + RAIL_H + RAIL_R), r=0.022)
        K(sid, 'steel').tube((pu0, vm, Yn(a0) + RAIL_H), (pu1, vm, Yn(a1) + RAIL_H))
        G.useg(f'COL_VC_{sid}_rail{i}', None, (min(pu0, pu1), vm - 0.03), (max(pu0, pu1), vm - 0.03), 0.06, 0.0, yb + COL_UP)


# ---------------------------------------------------------------- glass elevator
def elevator(G, K, e):
    eid = 'elev'
    u0, u1, v0, v1 = e['rect']
    yt = G.Y('f2'); yf = G.Y('upper')
    T, MW = 0.1, 0.08                       # mullion section
    gi = 0.04                               # glass plane inset from the rect edge
    vc = (v0 + v1) / 2
    dw, dh = 1.1, 2.15                      # shaft door (faces -u = the upper level)
    dv0, dv1 = vc - dw / 2, vc + dw / 2
    # glass walls (west face split around the door)
    K(eid, 'glass').box(u1 - gi - GLASS_T, u1 - gi, v0 + gi, v1 - gi, 0.0, yt)
    K(eid, 'glass').box(u0 + gi, u1 - gi, v0 + gi, v0 + gi + GLASS_T, 0.0, yt)
    K(eid, 'glass').box(u0 + gi, u1 - gi, v1 - gi - GLASS_T, v1 - gi, 0.0, yt)
    for a, b, y0, y1 in ((v0 + gi, dv0 - 0.06, 0.0, yt), (dv1 + 0.06, v1 - gi, 0.0, yt), (dv0 - 0.06, dv1 + 0.06, yf + dh + 0.08, yt),
                         (dv0 - 0.06, dv1 + 0.06, 0.0, yf)):
        K(eid, 'glass').box(u0 + gi, u0 + gi + GLASS_T, a, b, y0, y1)
    # white mullions: corners, intermediates <= 1.6 m, transoms at the base, the upper floor, 3.4 and the top
    for uu in (u0, u1):
        for vv in (v0, v1):
            K(eid, 'trim_white').box(uu - T / 2, uu + T / 2, vv - T / 2, vv + T / 2, 0.0, yt)
    for (a0, a1, fixed, along_u) in ((u0, u1, v0, True), (u0, u1, v1, True), (v0, v1, u1, False)):
        n = max(1, math.ceil((a1 - a0) / 1.6))
        for i in range(1, n):
            c = a0 + (a1 - a0) * i / n
            if along_u: K(eid, 'trim_white').box(c - MW / 2, c + MW / 2, fixed - MW / 2, fixed + MW / 2, 0.0, yt)
            else: K(eid, 'trim_white').box(fixed - MW / 2, fixed + MW / 2, c - MW / 2, c + MW / 2, 0.0, yt)
    for y0, y1 in ((0.0, 0.1), (yf - 0.1, yf + 0.02), (3.35, 3.45), (yt - 0.12, yt)):
        K(eid, 'trim_white').box(u0 - T / 2, u1 + T / 2, v0 - T / 2, v0 + T / 2, y0, y1)
        K(eid, 'trim_white').box(u0 - T / 2, u1 + T / 2, v1 - T / 2, v1 + T / 2, y0, y1)
        K(eid, 'trim_white').box(u1 - T / 2, u1 + T / 2, v0, v1, y0, y1)
        for a, b in ((v0, dv0 - 0.06), (dv1 + 0.06, v1)):
            K(eid, 'trim_white').box(u0 - T / 2, u0 + T / 2, a, b, y0, y1)
    K(eid, 'trim_white').box(u0 - T / 2, u0 + T / 2, dv0 - 0.06, dv1 + 0.06, yt - 0.12, yt)
    K(eid, 'trim_white').box(u0 - T / 2, u0 + T / 2, dv0 - 0.06, dv1 + 0.06, 3.35, 3.45)
    # shaft door: steel frame + two closed leaves, at the upper level
    K(eid, 'steel').box(u0 - 0.06, u0 + 0.06, dv0 - 0.08, dv0, yf, yf + dh + 0.08)
    K(eid, 'steel').box(u0 - 0.06, u0 + 0.06, dv1, dv1 + 0.08, yf, yf + dh + 0.08)
    K(eid, 'steel').box(u0 - 0.06, u0 + 0.06, dv0 - 0.08, dv1 + 0.08, yf + dh, yf + dh + 0.08)
    K(eid, 'steel').box(u0 - 0.02, u0 + 0.02, dv0, vc - 0.005, yf, yf + dh)
    K(eid, 'steel').box(u0 - 0.02, u0 + 0.02, vc + 0.005, dv1, yf, yf + dh)
    K(eid, 'dark_metal').box(u0 - 0.06, u0 + 0.06, dv0 - 0.08, dv1 + 0.08, yf - 0.02, yf + 0.005)   # sill
    # call panel beside the door (outside face) with a lit button pair
    pv = dv1 + 0.3
    K(eid, 'steel').box(u0 - 0.08, u0 - 0.06, pv - 0.07, pv + 0.07, yf + 0.95, yf + 1.3)
    K(eid, 'light').box(u0 - 0.095, u0 - 0.08, pv - 0.025, pv + 0.025, yf + 1.17, yf + 1.21)
    K(eid, 'light').box(u0 - 0.095, u0 - 0.08, pv - 0.025, pv + 0.025, yf + 1.06, yf + 1.10)
    # cab (parked at the upper level): steel floor + roof, glass sides, steel corner posts, steel front with doors
    cu0, cu1 = u0 + 0.12, u0 + 0.12 + 2.0
    cv0, cv1 = vc - 1.1, vc + 1.1
    ch = 2.45
    K(eid, 'steel').box(cu0, cu1, cv0, cv1, yf - 0.25, yf - 0.01)
    K(eid, 'dark_metal').box(cu0 + 0.3, cu1 - 0.3, cv0 + 0.3, cv1 - 0.3, yf - 0.6, yf - 0.25)
    K(eid, 'steel').box(cu0, cu1, cv0, cv1, yf + ch, yf + ch + 0.15)
    for uu in (cu0, cu1):
        for vv in (cv0, cv1):
            K(eid, 'steel').box(uu - 0.04 if uu == cu1 else uu, uu if uu == cu1 else uu + 0.04,
                                vv - 0.04 if vv == cv1 else vv, vv if vv == cv1 else vv + 0.04, yf, yf + ch)
    K(eid, 'glass').box(cu1 - 0.03, cu1 - 0.01, cv0 + 0.04, cv1 - 0.04, yf, yf + ch)
    K(eid, 'glass').box(cu0 + 0.04, cu1 - 0.04, cv0 + 0.01, cv0 + 0.03, yf, yf + ch)
    K(eid, 'glass').box(cu0 + 0.04, cu1 - 0.04, cv1 - 0.03, cv1 - 0.01, yf, yf + ch)
    K(eid, 'steel').box(cu0 + 0.01, cu0 + 0.03, cv0 + 0.04, cv1 - 0.04, yf, yf + ch)          # cab front + doors
    K(eid, 'steel').box(cu0 + 0.3, cu1 - 0.3, cv0 + 0.05, cv0 + 0.07, yf + 0.9, yf + 0.95)    # cab handrails
    K(eid, 'steel').box(cu0 + 0.3, cu1 - 0.3, cv1 - 0.07, cv1 - 0.05, yf + 0.9, yf + 0.95)
    # guide rails + pit floor
    for vv in (cv0 - 0.12, cv1 + 0.04):
        K(eid, 'dark_metal').box(cu0 + 0.9, cu0 + 1.0, vv, vv + 0.08, 0.0, yt)
    K(eid, 'dark_metal').box(u0, u1, v0, v1, 0.0, 0.02)
    G.ubox('COL_VC_elev', None, u0 - 0.06, u1 + 0.05, 0.0, yt, v0 - 0.05, v1 + 0.05)


def build(bk, G, M):
    K = Kit(G, M)
    for s in G.PLAN['stairs']:
        sid = s['id']
        if sid == 'pit_stair':
            straight(G, K, s, 'floor_dark', {1: 'glass', -1: 'glass'},
                     top_ext=max(0.3, s['rect'][0] - G.room('atrium')['rect'][0]))
        elif sid == 'curved_stair' or s.get('curved'):
            curved(G, K, s)
        elif sid == 'entry_stair':
            # hall side (open, west) = glass balustrade; lounge side = stairwell wall + guard; 1 intermediate rail
            # (QP: 3 lanes / 2 rails on 6.2 m; the stair is 2.3 m wide here, so one rail on the axis)
            sides = {}
            P, L, Wd = frame(s)
            for side in (1, -1):
                pu, _ = P(L / 2, side * Wd / 2)
                sides[side] = 'glass' if pu < (s['rect'][0] + s['rect'][1]) / 2 else 'well'
            r = straight(G, K, s, 'floor_tile', sides, base=0.0, stringer='wall_paint')
            if Wd >= 2.2: centre_rail(G, K, s, *r[:2], *r[3:])
        elif sid == 'wa_tier_steps':
            tier_steps(G, K, M, s)
        elif sid.startswith('wa_quad'):
            # West Addition middle tier -> Quad strip walk-through (open old-wall line): carpeted, rails both sides
            straight(G, K, s, 'carpet', {1: 'rail', -1: 'rail'}, base=0.0)
        elif sid == 'wa_stair':
            wa_glass_stair(G, K, s)
        else:   # sw_steps, s_steps, court_steps: short flights sunk into the upper floor
            straight(G, K, s, 'floor_tile', {1: 'well', -1: 'well'}, base=0.0)
    for e in G.PLAN.get('elevators', []):
        elevator(G, K, e)
    K.emit()
