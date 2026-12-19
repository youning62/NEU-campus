"""EXP interior zone: SHELL (prefix S_), plan r2 (BPDA PNF 2019 L1/L2 fit). Brief: research/interiors/exp/zone-shell.md.

Ground public rooms (vest_main, lobby = stair hall, corr_main, elev_hall) + the 3 door groups (main / east / west):
terrazzo floors + WALK_, inner glazing on Gi, walls to the closed rooms (labs_s glass fronts with a cheap lab behind,
makerspace_g + restroom doors), dark ceilings at ceil_g with LED lines.  Stair-hall double height (lobby_void): ledge +
Ui skin over the notch, F2 guards, top ceiling.  F2 slab (white structure on the Gi outline + terrazzo top on the Ui
outline, cut around lobby_void + robotics + both cores) with WALK_ over the F2 public rooms; F2 walls/glass (seminar
fronts, makerspace glass + cheap room behind, east-lounge skin + ISEC bridge door); F2 ceiling (dark backing, gold slats
over ideation / spiral_lounge / east_lounge, white band round the spiral oval).  Columns, both elevator cores, signage.
Every position comes from plan.json through G (no coordinate lists in this file).
"""
import math

P = 'S_'


def build(bk, G, M, K):
    Z = _Shell(bk, G, M, K)
    Z.floors()
    Z.door_groups()
    Z.facade()
    Z.ground_walls()
    Z.labs_behind_glass()
    Z.ground_ceilings()
    Z.lobby_void()
    Z.cores()
    Z.columns()
    Z.signage()
    Z.f2_slab()
    Z.f2_walls()
    Z.f2_ceiling()


# ---------------------------------------------------------------------- plan geometry helpers
def _dist(a, b): return math.hypot(b[0] - a[0], b[1] - a[1])
def _add(a, d, k=1.0): return (a[0] + d[0] * k, a[1] + d[1] * k)
def _lerp(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
def _unit(a, b):
    L = _dist(a, b); return ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
def _neg(d): return (-d[0], -d[1])


def _seg_x(p1, p2, p3, p4):
    """intersection point of segments p1p2 and p3p4 (proper crossing only) or None"""
    d = (p2[0] - p1[0]) * (p4[1] - p3[1]) - (p2[1] - p1[1]) * (p4[0] - p3[0])
    if abs(d) < 1e-12: return None
    t = ((p3[0] - p1[0]) * (p4[1] - p3[1]) - (p3[1] - p1[1]) * (p4[0] - p3[0])) / d
    s = ((p3[0] - p1[0]) * (p2[1] - p1[1]) - (p3[1] - p1[1]) * (p2[0] - p1[0])) / d
    if 1e-9 < t < 1 - 1e-9 and 1e-9 < s < 1 - 1e-9: return _lerp(p1, p2, t)
    return None


def _clean_ring(R):
    """remove the small self-intersection loops ('swallowtails') the exterior offset leaves at tight notches"""
    R = [tuple(p) for p in R]
    changed = True
    while changed:
        changed = False; n = len(R)
        for i in range(n):
            for j in range(i + 2, min(n, i + 8)):
                if (j + 1) % n == i: continue
                x = _seg_x(R[i], R[(i + 1) % n], R[j], R[(j + 1) % n])
                if x:
                    R = R[:i + 1] + [x] + R[j + 1:]; changed = True; break
            if changed: break
    return R


def _proj(R, q):
    """(segment index, point, distance) of the projection of q on closed ring R"""
    best = None
    for i in range(len(R)):
        a, b = R[i], R[(i + 1) % len(R)]
        du, dv = b[0] - a[0], b[1] - a[1]; L2 = du * du + dv * dv
        if L2 < 1e-12: continue
        t = max(0.0, min(1.0, ((q[0] - a[0]) * du + (q[1] - a[1]) * dv) / L2))
        p = (a[0] + du * t, a[1] + dv * t); d = _dist(p, q)
        if best is None or d < best[2]: best = (i, p, d)
    return best


def _cut_ring(R, pa, pb, path):
    """polygon = the LONGER way round ring R from proj(pb) to proj(pa), then `path` (pa -> ... -> pb)"""
    n = len(R)
    ia, qa, _ = _proj(R, pa); ib, qb, _ = _proj(R, pb)
    def walk(step):
        out = [qb]; i = ib if step == -1 else (ib + 1) % n
        if step == -1:
            while True:
                if i == ia: break
                out.append(R[i]); i = (i - 1) % n
        else:
            while True:
                out.append(R[i])
                if i == ia: break
                i = (i + 1) % n
        return out + [qa]
    L = lambda pts: sum(_dist(pts[k], pts[k + 1]) for k in range(len(pts) - 1))
    w1, w2 = walk(1), walk(-1)
    keep = w1 if L(w1) > L(w2) else w2
    poly = keep + list(path[1:-1])
    return [p for k, p in enumerate(poly) if _dist(p, poly[k - 1]) > 1e-3]


def _scan(poly, v):
    """sorted u-intervals of the polygon at plan v (even-odd)"""
    xs = []
    n = len(poly)
    for i in range(n):
        (a, b), (c, d) = poly[i], poly[(i + 1) % n]
        if (b > v) != (d > v):
            xs.append(a + (v - b) * (c - a) / (d - b))
    xs.sort()
    return [(xs[k], xs[k + 1]) for k in range(0, len(xs) - 1, 2)]


def _minus(iv, a, b):
    out = []
    for x0, x1 in iv:
        if b <= x0 or a >= x1: out.append((x0, x1)); continue
        if a > x0: out.append((x0, a))
        if b < x1: out.append((b, x1))
    return out


def _arc_len(pts):
    return sum(_dist(pts[k], pts[k + 1]) for k in range(len(pts) - 1))


def _sub(pts, s0, s1):
    """sub-polyline between arc lengths s0..s1"""
    out = []; s = 0.0
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]; L = _dist(a, b)
        if L < 1e-9: continue
        if s + L >= s0 and s <= s1:
            t0 = max(0.0, (s0 - s) / L); t1 = min(1.0, (s1 - s) / L)
            p0, p1 = _lerp(a, b, t0), _lerp(a, b, t1)
            if not out or _dist(out[-1], p0) > 1e-4: out.append(p0)
            if _dist(out[-1], p1) > 1e-4: out.append(p1)
        s += L
    return out


def _at(pts, s):
    """point at arc length s"""
    acc = 0.0
    for i in range(len(pts) - 1):
        L = _dist(pts[i], pts[i + 1])
        if acc + L >= s: return _lerp(pts[i], pts[i + 1], (s - acc) / L if L else 0)
        acc += L
    return pts[-1]


class _Shell:
    def __init__(self, bk, G, M, K):
        self.bk, self.G, self.M, self.K = bk, G, M, K
        self.Y0 = G.Y('ground'); self.CG = G.Y('ceil_g'); self.F2 = G.Y('f2'); self.CF2 = G.Y('ceil_f2')
        self.n = 0
        self.GI = _clean_ring(G.RING_UV['Gi']); self.UI = _clean_ring(G.RING_UV['Ui'])
        r = lambda rid: G.room(rid)
        self.VM = G.rpoly(r('vest_main'))
        self.LOB = r('lobby')['rect']
        self.CM = G.rpoly(r('corr_main'))
        self.EH = G.rpoly(r('elev_hall'))
        self.LABS = r('labs_s')['rect']
        self.MKG = r('makerspace_g')['rect']
        self.RR = r('restrooms_g')['rect']
        self.ROB = G.rpoly(r('robotics'))
        self.WW = r('f2_walk_w')['rect']
        self.FC = G.rpoly(r('f2_corridor'))
        self.IDE = r('ideation')['rect']
        self.SPL = r('spiral_lounge')['rect']
        self.EL = G.rpoly(r('east_lounge'))
        self.SEM = r('seminar_f2')['rect']
        self.MK = r('makerspace')['rect']
        self.VOID = G.void('lobby_void')['rect']
        self.SO = G.void('stair_open')['rect']
        self.ST = G.stair('front_stair')['rect']
        self.SP = G.void('spiral')
        self.EL_S, self.EL_N = G.PLAN['elevators'][0], G.PLAN['elevators'][1]
        self.CM_V0 = min(p[1] for p in self.CM); self.CM_V1 = max(p[1] for p in self.CM)
        self.ROB_V1 = max(p[1] for p in self.ROB)          # 12.6: robotics north wall
        self.ROB_U0 = min(p[0] for p in self.ROB)          # 0.54: robotics glass wall to the stair hall
        self.FC_U0 = min(p[0] for p in self.FC); self.FC_U1 = max(p[0] for p in self.FC)
        self.FC_V0 = min(p[1] for p in self.FC); self.FC_V1 = max(p[1] for p in self.FC)
        self.EL_U0 = min(p[0] for p in self.EL)
        self.vest = {}

    # ------------------------------------------------------------------ small helpers
    def nm(self, s):
        self.n += 1
        return f'{P}{s}_{self.n}'

    def seg(self, name, mat, a, b, t, y0, y1, toward):
        """oriented box along a->b, thickness t on the side of plan vector `toward`"""
        du, dv = b[0] - a[0], b[1] - a[1]
        side = 1 if (-dv * toward[0] + du * toward[1]) >= 0 else -1
        return self.G.useg(name, mat, a, b, t, y0, y1, side)

    def col(self, name, a, b, y0, y1, toward, t=0.2):
        if _dist(a, b) < 0.02: return None
        self.n += 1
        return self.seg(f'COL_{P}{name}_{self.n}', None, a, b, t, y0, y1, toward)

    def gi_v_at(self, u, near_v):
        """v of the Gi ring at plan u (crossing nearest to near_v)"""
        best = None
        for i in range(len(self.GI)):
            a, b = self.GI[i], self.GI[(i + 1) % len(self.GI)]
            if (a[0] - u) * (b[0] - u) <= 0 and abs(b[0] - a[0]) > 1e-9:
                v = a[1] + (u - a[0]) * (b[1] - a[1]) / (b[0] - a[0])
                if best is None or abs(v - near_v) < abs(best - near_v): best = v
        return best

    def ring_v_at(self, R, u, near_v):
        best = None
        for i in range(len(R)):
            a, b = R[i], R[(i + 1) % len(R)]
            if (a[0] - u) * (b[0] - u) <= 0 and abs(b[0] - a[0]) > 1e-9:
                v = a[1] + (u - a[0]) * (b[1] - a[1]) / (b[0] - a[0])
                if best is None or abs(v - near_v) < abs(best - near_v): best = v
        return best

    def ring_u_at(self, R, v, near_u):
        best = None
        for i in range(len(R)):
            a, b = R[i], R[(i + 1) % len(R)]
            if (a[1] - v) * (b[1] - v) <= 0 and abs(b[1] - a[1]) > 1e-9:
                u = a[0] + (v - a[1]) * (b[0] - a[0]) / (b[1] - a[1])
                if best is None or abs(u - near_u) < abs(best - near_u): best = u
        return best

    def ring_path(self, R, p0, p1):
        """sub-polyline of a (cleaned) ring from proj(p0) to proj(p1), shorter way"""
        return self.K.ring_part(R, p0, p1)

    def wall(self, name, mat, a, b, y0, y1, toward, t=0.15, doors=(), col=True, plate=True):
        """solid wall whose ROOM face is the line a-b (thickness toward `toward`) with closed recessed doors.
        doors: list of (s_centre, width, height)."""
        M = self.M
        L = _dist(a, b)
        if L < 0.02: return
        e = _unit(a, b)
        Pt = lambda s: _add(a, e, s)
        cuts = [0.0]
        for s, w, h in sorted(doors):
            cuts += [s - w / 2, s + w / 2]
        cuts.append(L)
        for k in range(0, len(cuts), 2):
            if cuts[k + 1] - cuts[k] > 0.01:
                self.seg(self.nm(name), mat, Pt(cuts[k]), Pt(cuts[k + 1]), t, y0, y1, toward)
        bk = toward; fr = _neg(toward)
        for s, w, h in doors:
            p0, p1 = Pt(s - w / 2), Pt(s + w / 2)
            self.seg(self.nm(name + '_lintel'), mat, p0, p1, t, y0 + h, y1, toward)
            self.seg(self.nm(name + '_leaf'), M['wall_dark'], _add(p0, bk, 0.1), _add(p1, bk, 0.1), max(t - 0.1, 0.03), y0, y0 + h, toward)
            if w > 1.4:    # double door: meeting stile
                self.seg(self.nm(name + '_mstile'), M['dark_metal'], _add(Pt(s - 0.02), bk, 0.09), _add(Pt(s + 0.02), bk, 0.09), 0.02, y0, y0 + h, fr)
            f = 0.06
            for q0, q1 in ((Pt(s - w / 2 - f), p0), (p1, Pt(s + w / 2 + f))):
                self.seg(self.nm(name + '_jamb'), M['dark_metal'], _add(q0, bk, -0.02), _add(q1, bk, -0.02), t + 0.04, y0, y0 + h + f, toward)
            self.seg(self.nm(name + '_head'), M['dark_metal'], _add(p0, bk, -0.02), _add(p1, bk, -0.02), t + 0.04, y0 + h, y0 + h + f, toward)
            for hs in ((s - 0.12, s + 0.12) if w > 1.4 else (s + w / 2 - 0.15,)):
                self.seg(self.nm(name + '_pull'), M['steel'], _add(Pt(hs - 0.02), bk, 0.09), _add(Pt(hs + 0.02), bk, 0.09), 0.06, y0 + 0.9, y0 + 1.3, fr)
            if plate:
                ps = s + w / 2 + 0.3
                if ps + 0.15 < L:
                    self.seg(self.nm(name + '_plate'), M['sign_dark'], Pt(ps - 0.11), Pt(ps + 0.11), 0.015, y0 + 1.4, y0 + 1.62, fr)
                    self.seg(self.nm(name + '_plnum'), M['light'], _add(Pt(ps - 0.07), fr, 0.015), _add(Pt(ps + 0.07), fr, 0.015), 0.004, y0 + 1.47, y0 + 1.52, fr)
        if col:
            self.col(name, a, b, y0, y0 + 3.0, toward, max(t, 0.2))

    def glaze(self, name, pts, y0, y1, inward, transoms=(), skip=(), col=True, ledge=False):
        """K.glazing along pts; `inward` is a plan vector that must be on the LEFT of the run (asserted by reversing)"""
        K, M = self.K, self.M
        a, b = pts[0], pts[1]
        left = (-(b[1] - a[1]), b[0] - a[0])
        if left[0] * inward[0] + left[1] * inward[1] < 0:
            L = _arc_len(pts); pts = pts[::-1]; skip = [(L - s1, L - s0) for s0, s1 in skip]
        K.glazing(f'{P}{name}', M, pts, y0, y1, module=1.5, transoms=transoms, skip=skip)
        if col:
            s = 0.0
            for i in range(len(pts) - 1):
                a, b = pts[i], pts[i + 1]; L = _dist(a, b)
                if L < 0.02: s += L; continue
                pieces = [(0.0, L)]
                for s0, s1 in skip:
                    pieces = [q for x0, x1 in pieces for q in _minus([(x0, x1)], s0 - s, s1 - s)]
                e = _unit(a, b)
                for x0, x1 in pieces:
                    if x1 - x0 > 0.05:
                        self.col(name, _add(a, e, x0), _add(a, e, x1), y0, y0 + 3.0, (-e[1], e[0]))
                s += L
        if ledge:   # where the glazing meets the ceiling at 4.6: fascia 4.6..5.0 inside the glass
            for i in range(len(pts) - 1):
                a, b = pts[i], pts[i + 1]
                if _dist(a, b) > 0.02:
                    e = _unit(a, b)
                    self.seg(self.nm(name + '_ledge'), M['ceiling_white'], a, b, 0.35, self.CG, self.F2 - 0.04, (-e[1], e[0]))
        return pts

    def text(self, name, mat, txt, u, v, y, facing, size, depth=0.006, res=2):
        """G.utext with a low curve resolution (the default 12 makes ~1k tris per word)"""
        return _utext(self.G, self.nm(name), mat, txt, u, v, y, facing, size, depth, res)

    # ------------------------------------------------------------------ 1. ground floors + WALK_
    def floors(self):
        G, K, M = self.G, self.K, self.M
        u0, u1, v0, v1 = self.LOB
        vm = self.VM
        K.slab(f'{P}vest_floor', M['terrazzo'], vm, [], -0.3, 0.0)
        K.slab(f'{P}lobby_floor', M['terrazzo'], G.rect(self.LOB), [], -0.3, 0.0)
        K.slab(f'{P}corr_floor', M['terrazzo'], self.CM, [], -0.3, 0.0)
        K.slab(f'{P}elev_hall_floor', M['terrazzo'], self.EH, [], -0.3, 0.0)
        # grey terrazzo band down the corridor (floor inlay, 2 mm)
        cv = (self.CM_V0 + self.CM_V1) / 2
        G.ubox(f'{P}corr_band', M['terrazzo_band'], min(p[0] for p in self.CM) + 3.5, max(p[0] for p in self.CM) - 4.5, 0.0, 0.002, cv - 0.3, cv + 0.3)
        # WALK_: vestibule, stair hall minus the stair footprint, corridor, elevator hall
        vmv0 = min(p[1] for p in vm)
        K.walk_rect(f'WALK_{P}vest', u0, u1, vmv0, v0, 0.0)
        su0, su1, sv0, sv1 = self.ST
        K.walk_rect(f'WALK_{P}lobby_w', u0, su0, v0, v1, 0.0)
        K.walk_rect(f'WALK_{P}lobby_s', su0, u1, v0, sv0, 0.0)
        cu = [p[0] for p in self.CM]
        K.walk_rect(f'WALK_{P}corr', min(cu), max(cu), self.CM_V0, self.CM_V1, 0.0)
        eu = [p[0] for p in self.EH]; ev = [p[1] for p in self.EH]
        K.walk_rect(f'WALK_{P}elev_hall', min(eu), max(eu), min(ev), max(ev), 0.0)

    # ------------------------------------------------------------------ 2. door groups on Gi + vestibules
    def _door_span(self, d):
        """(s_lo, s_hi) along door['t'] from door_line where the door line is inside the Gi polygon (east door: the
        6.7 m group of the plan pokes out of the EN notch: clipped, see notes)"""
        D, t, hw = d['door_line'], d['t'], d['opening_w'] / 2
        ins = []
        for k in range(-60, 61):
            s = hw * k / 60; q = _add(D, t, s)
            R = self.G.RING_UV['Gi']          # raw ring: the cleaned one loses the EN-notch corner the door sits in
            if self.G.pip(q[0], q[1], R) or _proj(R, q)[2] < 0.02: ins.append(s)
        lo, hi = min(ins), max(ins)
        if lo > -hw + 0.05: lo += 0.05
        if hi < hw - 0.05: hi -= 0.05
        return lo, hi

    def door_groups(self):
        G = self.G
        self._group(G.door('main'), pairs=2, top=self.CG, vest=None)
        self._group(G.door('east'), pairs=2, top=self.CG, vest='opq_neg')
        self._group(G.door('west'), pairs=1, top=self.CG, vest='glass')
        self._vest_main()

    def _group(self, d, pairs, top, vest):
        K, M, G = self.K, self.M, self.G
        D, t, n = d['door_line'], d['t'], d['n']
        lo, hi = self._door_span(d)
        W = hi - lo
        pairs = max(1, min(pairs, int(W / 1.6)))
        A, B = _add(D, t, lo), _add(D, t, hi)
        e = _unit(A, B); Pt = lambda s: _add(A, e, s)
        HD = 2.45                                        # leaf height; transom above
        fr = 0.1
        nid = d['id']
        # jambs at both ends and between pairs, head, transom glass + top rail
        cols = [0.0] + [W * k / pairs for k in range(1, pairs)] + [W]
        for s in cols:
            s0 = min(max(s - fr / 2, 0.0), W - fr)
            self.seg(self.nm(f'dg_{nid}_jamb'), M['dark_metal'], Pt(s0), Pt(s0 + fr), 0.14, 0.0, top, n)
        self.seg(self.nm(f'dg_{nid}_head'), M['dark_metal'], A, B, 0.14, HD, HD + fr, n)
        self.seg(self.nm(f'dg_{nid}_tglass'), M['glass'], A, B, 0.02, HD + fr, top, n)
        self.seg(self.nm(f'dg_{nid}_top'), M['dark_metal'], A, B, 0.14, top - 0.08, top, n)
        # leaves (closed look; no COL_: the player walks through to trigger the door)
        for k in range(pairs):
            c0, c1 = cols[k] + fr / 2, cols[k + 1] - fr / 2
            mid = (c0 + c1) / 2
            for l0, l1 in ((c0, mid), (mid, c1)):
                q0, q1 = Pt(l0), Pt(l1)
                self.seg(self.nm(f'dg_{nid}_leaf'), M['glass'], q0, q1, 0.02, 0.0, HD, n)
                for yy in (0.0, HD - 0.1):
                    self.seg(self.nm(f'dg_{nid}_lrail'), M['dark_metal'], q0, q1, 0.05, yy, yy + 0.1, n)
                for ss in (l0, l1 - 0.06):
                    self.seg(self.nm(f'dg_{nid}_lstile'), M['dark_metal'], Pt(ss), Pt(ss + 0.06), 0.05, 0.0, HD, n)
            for ss in (mid - 0.1, mid + 0.07):     # pull handles at the meeting stiles, inside face
                self.seg(self.nm(f'dg_{nid}_pull'), M['steel'], _add(Pt(ss), n, 0.05), _add(Pt(ss + 0.03), n, 0.05), 0.06, 0.8, 1.6, n)
        self.groups = getattr(self, 'groups', {}); self.groups[nid] = (A, B, lo, hi)
        if vest:
            self._vest(d, A, B, vest, top)

    def _vest(self, d, A, B, kind, top):
        """2.6 m vestibule inside a side door: glass side walls (or one opaque side), ceiling 3.2, mat, header to `top`"""
        K, M, G = self.K, self.M, self.G
        n = d['n']; dep = d['vestibule']['depth']; nid = d['id']; HC = 3.2
        Ai, Bi = _add(A, n, dep), _add(B, n, dep)
        poly = [A, B, Bi, Ai]
        K.slab(f'{P}vest_{nid}_floor', M['terrazzo'], poly, [], -0.3, -0.003)
        K.slab(f'{P}vest_{nid}_ceil', M['ceiling_white'], poly, [], HC, HC + 0.08)
        e = _unit(A, B); W = _dist(A, B)
        mt = [_add(_add(A, e, 0.25), n, 0.3), _add(_add(B, e, -0.25), n, 0.3), _add(_add(B, e, -0.25), n, dep - 0.3), _add(_add(A, e, 0.25), n, dep - 0.3)]
        K.slab(f'{P}vest_{nid}_mat', M['sign_dark'], mt, [], 0.0, 0.01)
        c = _add(_lerp(A, B, 0.5), n, dep / 2)
        K.cyl(f'{P}vest_{nid}_dl', M['light'], c[0], c[1], 0.2, HC - 0.02, HC, 10)
        for side, (p, q) in enumerate(((A, Ai), (B, Bi))):
            out = _neg(e) if side == 0 else e               # away from the vestibule centre
            opaque = (kind == 'opq_neg' and side == 0) or (kind == 'opq_pos' and side == 1)
            if opaque:
                self.seg(self.nm(f'vest_{nid}_wall'), M['wall_white'], p, q, 0.15, 0.0, top, out)
            else:
                self.seg(self.nm(f'vest_{nid}_glass'), M['glass'], p, q, 0.02, 0.0, HC, out)
                for yy in (0.0, 2.4, HC - 0.08):
                    self.seg(self.nm(f'vest_{nid}_rail'), M['dark_metal'], p, q, 0.08, yy, yy + 0.08, out)
                for s in (0.0, dep / 2 - 0.04, dep - 0.08):
                    self.seg(self.nm(f'vest_{nid}_post'), M['dark_metal'], _add(p, n, s), _add(p, n, s + 0.08), 0.08, 0.0, HC, out)
                self.seg(self.nm(f'vest_{nid}_bulk'), M['wall_white'], p, q, 0.15, HC, top, out)
            self.col(f'vest_{nid}_side', p, q, 0.0, 3.0, out, 0.15)
        self.seg(self.nm(f'vest_{nid}_hdr'), M['wall_white'], Ai, Bi, 0.15, HC, top, n)
        self.vest[nid] = (A, B, Ai, Bi)

    def _vest_main(self):
        """vest_main: the room between the main door group (Gi, notch) and the stair hall; inner glass screen on v0 of
        the lobby with an open pair of doors (frames + leaves swung in), ceiling 3.2"""
        K, M, G = self.K, self.M, self.G
        d = G.door('main'); HC = 3.2
        u0, u1, v0, v1 = self.LOB
        vm = self.VM
        K.slab(f'{P}vest_main_ceil', M['ceiling_white'], vm, [], HC, HC + 0.08)
        bu = [p[0] for p in vm]; bv = [p[1] for p in vm]
        mt = G.rect((d['door_line'][0] - 2.0, d['door_line'][0] + 2.0, max(bv[0], 3.6) + 0.2, v0 - 0.3))
        K.slab(f'{P}vest_main_mat', M['sign_dark'], mt, [], 0.0, 0.01)
        for du in (-1.5, 1.5):
            K.cyl(f'{P}vest_main_dl{du}', M['light'], d['door_line'][0] + du, (bv[0] + v0) / 2 + 0.3, 0.2, HC - 0.02, HC, 10)
        # inner screen along v = v0 (lobby south edge)
        dc = d['door_line'][0]; iw = 1.2
        for a, b in (((u0, v0), (dc - iw, v0)), ((dc + iw, v0), (u1, v0))):
            self.seg(self.nm('vm_scr'), M['glass'], a, b, 0.02, 0.0, HC, (0, 1))
            for yy in (0.0, 2.4, HC - 0.08):
                self.seg(self.nm('vm_scrr'), M['dark_metal'], a, b, 0.08, yy, yy + 0.08, (0, 1))
            L = _dist(a, b); e = _unit(a, b)
            k = 1.5
            while k < L - 0.3:
                self.seg(self.nm('vm_scrm'), M['dark_metal'], _add(a, e, k - 0.035), _add(a, e, k + 0.035), 0.08, 0.0, HC, (0, 1))
                k += 1.5
            self.col('vm_scr', a, b, 0.0, 3.0, (0, 1), 0.12)
        self.seg(self.nm('vm_tr'), M['glass'], (dc - iw, v0), (dc + iw, v0), 0.02, 2.4, HC, (0, 1))
        self.seg(self.nm('vm_head'), M['dark_metal'], (dc - iw, v0), (dc + iw, v0), 0.1, 2.32, 2.42, (0, 1))
        for sgn in (-1, 1):
            j = (dc + sgn * iw, v0)
            self.seg(self.nm('vm_jamb'), M['dark_metal'], _add(j, (sgn, 0), -0.04), _add(j, (sgn, 0), 0.04), 0.1, 0.0, HC, (0, 1))
            h0 = (dc + sgn * (iw - 0.06), v0 + 0.1); h1 = (h0[0], h0[1] + 1.1)
            out = (sgn, 0)
            self.seg(self.nm('vm_leaf'), M['glass'], h0, h1, 0.02, 0.05, 2.3, out)
            for yy in (0.0, 2.22):
                self.seg(self.nm('vm_leafr'), M['dark_metal'], h0, h1, 0.05, yy, yy + 0.1, out)
            for q in (h0, (h1[0], h1[1] - 0.06)):
                self.seg(self.nm('vm_leafs'), M['dark_metal'], q, (q[0], q[1] + 0.06), 0.05, 0.0, 2.32, out)
        # bulkhead above the screen where the stair hall has a ceiling (u0 .. void)
        self.seg(self.nm('vm_bulk'), M['wall_white'], (u0, v0), (self.VOID[0], v0), 0.12, HC, self.CG, (0, 1))

    # ------------------------------------------------------------------ 3. inner glazing on Gi (not under door groups)
    def facade(self):
        G, K = self.G, self.K
        gr = self.groups
        def run(name, p0, p1, groups, inward, ledge=True, y1=4.94):
            pts = self.ring_path(self.GI, p0, p1)
            L = _arc_len(pts); skip = []
            for gid in groups:
                A, B = gr[gid][0], gr[gid][1]
                sa = _proj_s(pts, A); sb = _proj_s(pts, B)
                skip.append((min(sa, sb) - 0.02, max(sa, sb) + 0.02))
            self.glaze(name, pts, 0.0, y1, inward, transoms=(3.1,), skip=skip, ledge=ledge)
        # vest_main: the notch face, outside the main door group (the void above: ledge in lobby_void())
        vm = self.VM
        west = min(vm, key=lambda p: (p[0], p[1])); east = (self.ROB_U0, self.gi_v_at(self.ROB_U0, 3.3))
        run('glz_main', (west[0], self.gi_v_at(west[0] + 0.01, 3.3)), east, ['main'], (0, 1), ledge=False)
        # east end of corr_main: Gi from the corridor's south corner up to the door group (the notch north of the group
        # is closed by the vestibule wall)
        A, B = gr['east'][0], gr['east'][1]
        cm_se = max((p for p in self.CM if abs(p[1] - self.CM_V0) < 1e-6), key=lambda p: p[0])
        low = A if A[1] < B[1] else B
        if _dist(cm_se, low) > 0.1:
            self.glaze('glz_east', [cm_se, low], 0.0, 4.94, (-1, 0), transoms=(3.1,), ledge=True)
        # west face: elev_hall + corr_main west end, with the west door group
        eh_s = min(self.EH, key=lambda p: (p[1], p[0]))
        cm_nw = min((p for p in self.CM if abs(p[1] - self.CM_V1) < 1e-6), key=lambda p: p[0])
        run('glz_west', eh_s, cm_nw, ['west'], (1, 0))

    # ------------------------------------------------------------------ 4. ground walls + doors
    def ground_walls(self):
        G, M = self.G, self.M
        CG = self.CG; Wh, Dk = M['wall_white'], M['wall_dark']
        u0, u1, v0, v1 = self.LOB
        cv0, cv1 = self.CM_V0, self.CM_V1
        # stair hall west wall (EXP sign) from the notch Gi to the corridor
        vg = self.gi_v_at(u0 + 0.01, 3.3)
        self.wall('lobby_w', Wh, (u0, vg), (u0, v1), 0.0, CG, (-1, 0))
        # stair hall east wall behind the stair (labs_s west wall), up to the F2 ceiling (void side wall)
        self.wall('lobby_e', Wh, (u1, self.ROB_V1), (u1, v1), 0.0, self.CF2, (1, 0), col=True)
        # corr_main south side: back rooms (dark, doors) | stair hall opening | labs_s glass fronts | back (dark)
        eh_u1 = max(p[0] for p in self.EH)
        self.wall('cs_w', Dk, (eh_u1, cv0), (u0, cv0), 0.0, CG, (0, -1), doors=[(3.0, 1.0, 2.3), (8.5, 1.8, 2.5), (12.4, 1.0, 2.3)])
        la0, la1 = self.LABS[0], self.LABS[1]
        cm_se = max((p for p in self.CM if abs(p[1] - cv0) < 1e-6), key=lambda p: p[0])
        self.wall('cs_e', Dk, (la1, cv0), cm_se, 0.0, CG, (0, -1), doors=[(3.0, 1.0, 2.3)])
        # labs_s glass fronts: glass 0..3.0 + white wall above, glass doors (dark frames) per lab
        self.glaze('lab_glz', [(la0, cv0), (la1, cv0)], 0.0, 3.0, (0, -1), transoms=(), col=True)
        self.seg(self.nm('lab_above'), Wh, (la0, cv0), (la1, cv0), 0.15, 3.0, CG, (0, -1))
        self.lab_doors = []
        nl = 4; W = la1 - la0
        for k in range(nl):
            uc = la0 + W * (k + 0.5) / nl + 1.2
            self.lab_doors.append(uc)
            for du in (-0.55, 0.49):
                G.ubox(self.nm('lab_dfr'), M['dark_metal'], uc + du, uc + du + 0.06, 0.0, 2.3, cv0 - 0.14, cv0 + 0.02)
            G.ubox(self.nm('lab_dhd'), M['dark_metal'], uc - 0.55, uc + 0.55, 2.24, 2.3, cv0 - 0.14, cv0 + 0.02)
            G.ubox(self.nm('lab_dpull'), M['steel'], uc + 0.3, uc + 0.34, 0.9, 1.3, cv0 + 0.02, cv0 + 0.06)
        # corr_main north side
        cm_nw = min((p for p in self.CM if abs(p[1] - cv1) < 1e-6), key=lambda p: p[0])
        cm_ne = max((p for p in self.CM if abs(p[1] - cv1) < 1e-6), key=lambda p: p[0])
        cn0, cn1 = self.EL_N['core'][0], self.EL_N['core'][1]
        rr0, rr1 = self.RR[0], self.RR[1]
        self.wall('cn_w', Wh, cm_nw, (cn0, cv1), 0.0, CG, (0, 1),
                  doors=[((rr0 + 1.6) - cm_nw[0], 1.0, 2.3), ((rr1 - 1.6) - cm_nw[0], 1.0, 2.3)])
        mk0 = self.MKG[0]
        mkd = [(uu - cn1, 1.8, 2.5) for uu in (1.0, 11.0, 18.0)]                 # makerspace_g double doors (PNF L1)
        ne_d = [(uu - cn1, 1.0, 2.3) for uu in (self.MKG[1] + 4.0, self.MKG[1] + 10.5, self.MKG[1] + 15.5)]
        self.wall('cn_e', Wh, (cn1, cv1), cm_ne, 0.0, CG, (0, 1), doors=mkd + [x for x in ne_d if x[0] < cm_ne[0] - cn1 - 1.0])
        # east end: wall from the east vestibule's north inner corner up to the corridor NE corner (closes the notch)
        if 'east' in self.vest:
            A, B, Ai, Bi = self.vest['east']
            nin = Ai if Ai[1] > Bi[1] else Bi
            self.wall('ce_end', Wh, nin, cm_ne, 0.0, CG, (1, 0))
        # elev_hall: south wall, east wall around elev_s
        eh = self.EH
        ehv0 = min(p[1] for p in eh)
        sw = min((p for p in eh if abs(p[1] - ehv0) < 1e-6), key=lambda p: p[0])
        cs0, cs1, csv0, csv1 = self.EL_S['core']
        self.wall('eh_s', Wh, sw, (eh_u1, ehv0), 0.0, CG, (0, -1), doors=[(2.5, 1.0, 2.3)])
        self.wall('eh_e1', Dk, (eh_u1, ehv0), (eh_u1, csv0), 0.0, CG, (1, 0))
        self.wall('eh_e2', Dk, (eh_u1, csv1), (eh_u1, cv0), 0.0, CG, (1, 0), plate=False)

    def labs_behind_glass(self):
        """cheap lab interior behind the labs_s glass (seen from the corridor): floor, ceiling at 3.0, partitions,
        benches; the robotics north wall at v 12.6 closes it (robotics zone)"""
        G, K, M = self.G, self.K, self.M
        u0, u1, v0, v1 = self.LABS
        G.ubox(f'{P}lab_floor', M['terrazzo_band'], u0, u1, -0.2, 0.0, v0, v1)
        G.ubox(f'{P}lab_ceil', M['ceiling_white'], u0, u1, 3.0, 3.1, v0, v1)
        nl = len(self.lab_doors); W = u1 - u0
        for k in range(1, nl):
            uu = u0 + W * k / nl
            G.ubox(self.nm('lab_part'), M['wall_white'], uu - 0.06, uu + 0.06, 0.0, 3.0, v0, v1 - 0.16)
        for k in range(nl):
            a = u0 + W * k / nl + 0.6; b = u0 + W * (k + 1) / nl - 0.6
            for vv in (v0 + 1.2, v0 + 3.3):
                G.ubox(self.nm('lab_bench'), M['wood'], a, b - 2.0, 0.86, 0.92, vv - 0.45, vv + 0.45)
                G.ubox(self.nm('lab_bbase'), M['steel'], a + 0.1, b - 2.1, 0.0, 0.86, vv - 0.4, vv + 0.4)
                G.ubox(self.nm('lab_shelf'), M['steel'], a + 0.3, b - 2.3, 1.4, 1.45, vv - 0.15, vv + 0.15)
            G.ubox(self.nm('lab_led'), M['light'], a, b, 2.97, 3.0, (v0 + v1) / 2 - 0.05, (v0 + v1) / 2 + 0.05)

    # ------------------------------------------------------------------ 5. ground ceilings + LED lines
    def ground_ceilings(self):
        G, K, M = self.G, self.K, self.M
        CG = self.CG; y0 = CG - 0.1
        u0, u1, v0, v1 = self.LOB
        vg = self.gi_v_at(u0 + 0.01, 3.3)
        K.slab(f'{P}corr_ceil', M['ceiling_dark'], self.CM, [], y0, CG)
        K.slab(f'{P}eh_ceil', M['ceiling_dark'], self.EH, [], y0, CG)
        K.slab(f'{P}lobby_ceil', M['ceiling_dark'], G.rect((u0, self.VOID[0], vg, v1)), [], y0, CG)
        ly0, ly1 = y0 - 0.03, y0
        # corridor: two LED lines with a gentle wave (photo 034), skipping the stair-hall opening
        cu0 = min(p[0] for p in self.CM) + 1.5; cu1 = max(p[0] for p in self.CM) - 3.5
        for k, vv in enumerate((self.CM_V0 + 1.1, self.CM_V1 - 1.1)):
            N = int((cu1 - cu0) / 2.4)
            pts = [(cu0 + (cu1 - cu0) * i / N, vv + 0.35 * math.sin((cu0 + (cu1 - cu0) * i / N) / 6.0 + k * math.pi)) for i in range(N + 1)]
            for i in range(N):
                self.seg(self.nm('corr_led'), M['light'], pts[i], pts[i + 1], 0.07, ly0, ly1, (0, 1))
        # elevator hall: two lines along v
        eu0 = max(min(p[0] for p in self.EH), self.ring_u_at(self.GI, self.CM_V0, -24) or -24) + 1.2
        eu1 = max(p[0] for p in self.EH) - 1.0
        ev0 = min(p[1] for p in self.EH) + 0.8
        for uu in (eu0 + 0.3, eu1):
            G.ubox(self.nm('eh_led'), M['light'], uu - 0.035, uu + 0.035, ly0, ly1, ev0, self.CM_V0 - 0.6)
        # stair-hall west strip
        uc = (u0 + self.VOID[0]) / 2
        G.ubox(f'{P}lobby_led', M['light'], uc - 0.035, uc + 0.035, ly0, ly1, v0 + 0.5, v1 - 0.5)

    # ------------------------------------------------------------------ 6. stair hall double height
    def lobby_void(self):
        G, K, M = self.G, self.K, self.M
        u0, u1, v0, v1 = self.VOID
        CG, F2, CF2 = self.CG, self.F2, self.CF2
        # ledge over the notch facade (void part): fascia inside Gi 4.6..5.0 + cap out to Ui above the soffit (4.94)
        gi_pts = self.ring_path(self.GI, (u0, 3.4), (u1, 3.3))
        ui_pts = self.ring_path(self.UI, (u0, 2.2), (u1, 2.0))
        for i in range(len(gi_pts) - 1):
            a, b = gi_pts[i], gi_pts[i + 1]
            if _dist(a, b) > 0.02:
                self.seg(self.nm('void_fascia'), M['ceiling_white'], _add(a, (0, 1), 0.14), _add(b, (0, 1), 0.14), 0.3, CG, F2, (0, 1))
        cap = ui_pts + [(p[0], p[1] + 0.44) for p in gi_pts[::-1]]
        K.slab(f'{P}void_cap', M['ceiling_white'], [(p[0], p[1]) for p in cap], [], 4.97, F2 + 0.04)
        # inner skin on Ui above (5.0..9.1), whole notch width incl. the f2_walk_w end (u -5.4)
        ww0 = self.WW[0]
        skin = self.ring_path(self.UI, (ww0, 2.2), (u1, 2.0))
        self.glaze('void_skin', skin, F2 + 0.04, CF2, (0, 1), transoms=(7.0,), col=False)
        self.col('void_skin_f2', skin[0], skin[-1], F2, F2 + 3.0, (0, 1))
        # top ceiling at 9.1 with downlights
        vu = self.ring_v_at(self.UI, (u0 + u1) / 2, 2.2)
        G.ubox(f'{P}void_ceil', M['ceiling_white'], u0, u1, CF2, CF2 + 0.1, vu - 0.1, v1)
        for vv in (5.0, 9.5, 14.0, 17.8):
            K.cyl(f'{P}void_dl_{vv}', M['light'], (u0 + u1) / 2, vv, 0.22, CF2 - 0.02, CF2, 12)
        # F2 guards: along u0 (f2_walk_w side) and along v1 west of the stair (corridor side) + east stub
        vw0 = self.ring_v_at(self.UI, u0, 2.2) + 0.25
        K.guard(f'{P}g_void_w', M, [(u0, vw0), (u0, v1)], F2, kind='glass')
        su0, su1 = self.ST[0], self.ST[1]
        K.guard(f'{P}g_void_n', M, [(u0, v1), (su0, v1)], F2, kind='glass')
        if u1 - su1 > 0.05:
            K.guard(f'{P}g_void_ne', M, [(su1, v1), (u1, v1)], F2, kind='glass')

    # ------------------------------------------------------------------ 7. elevator cores
    def cores(self):
        G, K, M = self.G, self.K, self.M
        for el in (self.EL_S, self.EL_N):
            u0, u1, v0, v1 = el['core']; eid = el['id']
            G.ubox(f'{P}core_{eid}', M['wall_dark'], u0, u1, 0.0, self.CF2, v0, v1)
            fu, fv = el['door_face']
            for y in (0.0, self.F2):
                K.col_poly(f'COL_{P}core_{eid}_{int(y)}', G.rect(el['core']), y, y + 3.0)
                for i, c in enumerate(el['cars']):
                    cu, cv = (c[0] + c[1]) / 2, (c[2] + c[3]) / 2
                    if fu:   # doors on the u-face (fu = -1: u0 face)
                        fx = u0 if fu < 0 else u1; s = fu
                        b = lambda name, mat, d0, d1, ya, yb, w0, w1: G.ubox(self.nm(name), mat, fx + s * d0, fx + s * d1, y + ya, y + yb, cv + w0, cv + w1)
                    else:
                        fx = v0 if fv < 0 else v1; s = fv
                        b = lambda name, mat, d0, d1, ya, yb, w0, w1: G.ubox(self.nm(name), mat, cu + w0, cu + w1, y + ya, y + yb, fx + s * d0, fx + s * d1)
                    b('el_frame', M['dark_metal'], 0.0, 0.04, 0.0, 2.45, -0.67, 0.67)
                    b('el_door', M['steel'], 0.04, 0.06, 0.0, 2.3, -0.55, 0.55)
                    b('el_split', M['dark_metal'], 0.06, 0.065, 0.0, 2.3, -0.008, 0.008)
                    b('el_ind', M['light'], 0.0, 0.05, 2.6, 2.68, -0.45, 0.45)
                    b('el_call', M['steel'], 0.0, 0.03, 0.95, 1.3, 0.8, 0.92)
                    b('el_btn', M['light'], 0.03, 0.04, 1.08, 1.16, 0.83, 0.89)

    # ------------------------------------------------------------------ 8. columns
    def columns(self):
        G, K, M = self.G, self.K, self.M
        tol = 0.06
        def inside(q, poly):
            if G.pip(q[0], q[1], poly): return True
            return _proj(poly, q)[2] < tol
        ground = [self.VM, G.rect(self.LOB), self.CM, self.EH]
        f2 = [G.rect(self.WW), self.FC, G.rect(self.IDE), G.rect(self.SPL), self.EL]
        cu, cv = self.SP['center']
        for i, (u, v) in enumerate(G.PLAN['columns_round']):
            g = any(inside((u, v), p) for p in ground)
            ov = ((u - cu) / self.SP['ru']) ** 2 + ((v - cv) / self.SP['rv']) ** 2 < 1
            f = any(inside((u, v), p) for p in f2) and not ov
            if g and f:
                K.cyl(f'{P}col_{i}', M['concrete_col'], u, v, 0.3, 0.0, self.CF2, 16)
            else:
                if g: K.cyl(f'{P}col_{i}_g', M['concrete_col'], u, v, 0.3, 0.0, self.CG, 16)
                if f: K.cyl(f'{P}col_{i}_f2', M['concrete_col'], u, v, 0.3, self.F2, self.CF2, 16)
            if g: G.ubox(f'COL_{P}col_{i}_g', None, u - 0.3, u + 0.3, 0.0, 3.0, v - 0.3, v + 0.3)
            if f: G.ubox(f'COL_{P}col_{i}_f2', None, u - 0.3, u + 0.3, self.F2, self.F2 + 3.0, v - 0.3, v + 0.3)

    # ------------------------------------------------------------------ 9. signage
    def signage(self):
        G, K, M = self.G, self.K, self.M
        # "EXP" (h 1.0) on the stair-hall west wall, facing +u
        su, sv = G.F('sign_exp_lobby')[0]
        wall_u = self.LOB[0]
        _utext(G, f'{P}exp_letters', M['sign_dark'], 'EXP', wall_u + 0.06, sv, 2.1, (1, 0), 1.4, 0.1, 3)
        G.ubox(f'{P}exp_line', M['light'], wall_u, wall_u + 0.03, 1.95, 1.99, sv - 1.6, sv + 1.6)
        # directory panel in the elevator hall (east wall, north of elev_s, facing -u)
        eh_u1 = max(p[0] for p in self.EH)
        pv = (self.EL_S['core'][3] + self.CM_V0) / 2
        G.ubox(f'{P}dir_panel', M['sign_dark'], eh_u1 - 0.05, eh_u1, 0.9, 2.5, pv - 0.65, pv + 0.65)
        lines = [('EXP', 0.15), ('8  Event space', 0.065), ('3-7  Research', 0.065), ('2  Cafe  Ideation', 0.065), ('1  Lobby  Robotics', 0.065)]
        y = 2.2
        for txt, sz in lines:
            self.text('dir_txt', M['light'], txt, eh_u1 - 0.07, pv, y, (-1, 0), sz, depth=0.004)
            y -= 0.28 if sz > 0.1 else 0.2
        # hanging corridor signs (dark panel, light text)
        cv = (self.CM_V0 + self.CM_V1) / 2
        u0, u1 = self.LOB[0], self.LOB[1]
        self._hang('wf_hall', ((u0 + u1) / 2, cv + 0.6), (0, -1), 4.2, [('←  Ruggles · Busway', -1.0), ('ISEC  →', 1.4)])
        cm_u1 = max(p[0] for p in self.CM); cm_u0 = min(p[0] for p in self.CM)
        self._hang('wf_isec', (cm_u1 - 9.0, cv), (-1, 0), 2.4, [('ISEC  ↑', 0.0)])
        self._hang('wf_bus', (cm_u0 + 8.0, cv), (1, 0), 3.4, [('Ruggles · Busway  ↑', 0.0)])

    def _hang(self, name, c, facing, w, texts):
        G, M = self.G, self.M
        f = facing; t = (-f[1], f[0])                 # viewer's right when reading the sign
        a, b = _add(c, t, -w / 2), _add(c, t, w / 2)
        self.seg(self.nm(name), M['sign_dark'], a, b, 0.06, 3.15, 3.55, f)
        for s in (-w / 2 + 0.3, w / 2 - 0.3):
            q = _add(c, t, s)
            self.seg(self.nm(name + '_rod'), M['dark_metal'], q, _add(q, t, 0.03), 0.03, 3.55, self.CG - 0.1, f)
        for txt, off in texts:
            q = _add(_add(c, f, 0.065), t, off)
            self.text(name + '_t', M['light'], txt, q[0], q[1], 3.26, f, 0.17, depth=0.004)

    # ------------------------------------------------------------------ 10. F2 slab + WALK_
    def f2_outline(self, R, a_v_near_u, notch_v):
        """ring R with the lobby_void + robotics region cut out (path along the void / robotics north edge)"""
        u0, u1, v0, v1 = self.VOID
        rv1 = self.ROB_V1
        pa = (self.ring_u_at(R, rv1, a_v_near_u), rv1)
        pb = (u0, self.ring_v_at(R, u0, notch_v))
        path = [pa, (self.ROB_U0, rv1), (self.ROB_U0, v1), (u0, v1), pb]
        return _cut_ring(R, pa, pb, path)

    def f2_slab(self):
        G, K, M = self.G, self.K, self.M
        holes = [G.rect(e['core']) for e in (self.EL_S, self.EL_N)]
        gi = self.f2_outline(self.GI, 42.0, 3.4)
        ui = self.f2_outline(self.UI, 43.5, 2.2)
        self.f2_ui = ui
        K.slab(f'{P}f2_slab', M['ceiling_white'], gi, holes, self.CG, self.F2 - 0.04)
        K.slab(f'{P}f2_floor', M['terrazzo'], ui, holes, self.F2 - 0.04, self.F2)
        # makerspace: polished concrete top (seen through the glass)
        mu0, mu1, mv0, mv1 = self.MK
        G.ubox(f'{P}mk_floor', M['concrete'], mu0, mu1, self.F2, self.F2 + 0.004, mv0, min(mv1, self.SPL[3]))
        # WALK_ over the F2 public rooms only
        y = self.F2
        w0, w1, wv0, wv1 = self.WW
        vu = self.ring_v_at(self.UI, (w0 + w1) / 2, 2.2) + 0.15
        K.walk_rect(f'WALK_{P}f2_walk_w', w0, w1, min(vu, wv0), wv1, y)
        cn0, cn1, cnv0, _ = self.EL_N['core']
        fu0, fu1, fv0, fv1 = self.FC_U0, self.FC_U1, self.FC_V0, self.FC_V1
        K.walk_rect(f'WALK_{P}f2_corr_a', fu0, cn0, fv0, fv1, y)
        K.walk_rect(f'WALK_{P}f2_corr_b', cn0, cn1, fv0, cnv0, y)
        K.walk_rect(f'WALK_{P}f2_corr_c', cn1, fu1, fv0, fv1, y)
        K.walk_rect(f'WALK_{P}f2_ideation', *self.IDE, y)
        K.walk_rect(f'WALK_{P}f2_spiral', *self.SPL, y)
        # east lounge: 1 m scan slices of its polygon
        ev0 = min(p[1] for p in self.EL); ev1 = max(p[1] for p in self.EL)
        v = ev0; k = 0
        while v < ev1 - 0.05:
            vb = min(v + 1.0, ev1)
            ivs = [_scan(self.EL, vv) for vv in (v + 0.01, (v + vb) / 2, vb - 0.01)]
            if all(ivs):
                a = max(iv[0][0] for iv in ivs); b = min(iv[-1][1] for iv in ivs)
                if b - a > 0.3:
                    K.walk_rect(f'WALK_{P}f2_east_{k}', a, b, v, vb, y); k += 1
            v = vb

    # ------------------------------------------------------------------ 11. F2 walls, glass fronts, makerspace, skins
    def f2_walls(self):
        G, K, M = self.G, self.K, self.M
        F2, CF2 = self.F2, self.CF2
        Wh = M['wall_white']
        w0, w1, wv0, wv1 = self.WW
        fu0, fu1, fv0, fv1 = self.FC_U0, self.FC_U1, self.FC_V0, self.FC_V1
        vu = self.ring_v_at(self.UI, w0, 2.2)
        # f2_walk_w west wall (Ui -> corridor)
        self.wall('f2_ww', Wh, (w0, vu), (w0, fv0), F2, CF2, (-1, 0))
        # corridor south wall west of the walkway, west end, north wall (restrooms) up to elev_n
        self.wall('f2_cs_w', Wh, (fu0, fv0), (w0, fv0), F2, CF2, (0, -1), doors=[(4.0, 1.0, 2.3), (10.0, 1.0, 2.3)])
        self.wall('f2_cw', Wh, (fu0, fv0), (fu0, fv1), F2, CF2, (-1, 0))
        cn0, cn1, cnv0, cnv1 = self.EL_N['core']
        rr0, rr1 = self.RR[0], self.RR[1]
        self.wall('f2_cn_w', Wh, (fu0, fv1), (cn0, fv1), F2, CF2, (0, 1),
                  doors=[(rr0 + 1.6 - fu0, 1.0, 2.3), (rr1 - 1.6 - fu0, 1.0, 2.3)])
        mk0, mk1, mkv0, mkv1 = self.MK
        if mk0 - cn1 > 0.02:
            self.wall('f2_cn_m', Wh, (cn1, fv1), (mk0, fv1), F2, CF2, (0, 1))
        # makerspace glass: along v = mkv0 (u mk0..mk1) and u = mk1 (v mkv0 .. spiral lounge north edge)
        spv1 = self.SPL[3]
        pts = [(mk0, mkv0), (mk1, mkv0), (mk1, spv1)]
        self.glaze('mk_glz', pts, F2, CF2, (0, 1), transoms=(F2 + 2.4,), col=True)
        for uu in ((mk0 + mk1) / 2 + 4.0,):      # closed glass double door (frame on the glass)
            G.ubox(self.nm('mk_door'), M['dark_metal'], uu - 0.95, uu + 0.95, F2 + 2.3, F2 + 2.38, mkv0 - 0.02, mkv0 + 0.14)
            for du in (-0.95, -0.03, 0.89):
                G.ubox(self.nm('mk_dst'), M['dark_metal'], uu + du, uu + du + 0.06, F2, F2 + 2.3, mkv0 - 0.02, mkv0 + 0.14)
        # makerspace room behind: back walls, ceiling lights (floor = mk_floor, ceiling = F2 backing)
        G.ubox(f'{P}mk_back', Wh, mk0, mk1, F2, CF2, spv1, spv1 + 0.15)
        G.ubox(f'{P}mk_side', Wh, mk0 - 0.15, mk0, F2, CF2, mkv0, spv1)
        G.ubox(f'{P}mk_toolwall', M['sign_dark'], mk0 + 2.0, mk0 + 9.0, F2 + 1.0, F2 + 2.6, spv1 - 0.03, spv1)
        for k in range(3):
            vv = mkv0 + 1.5 + k * (spv1 - mkv0 - 3.0) / 2
            G.ubox(self.nm('mk_led'), M['light'], mk0 + 1.0, mk1 - 1.0, CF2 - 0.03, CF2, vv - 0.06, vv + 0.06)
        # spiral lounge north wall, east lounge west wall (classrooms, doors), corridor/lounge south wall east of ideation
        sp0, sp1, spv0, _ = self.SPL
        self.wall('f2_spn', Wh, (mk1, spv1), (sp1, spv1), F2, CF2, (0, 1))
        el_top_v = self.ring_v_at(self.UI, self.EL_U0, 62.5)
        self.wall('f2_elw', Wh, (self.EL_U0, spv1), (self.EL_U0, el_top_v), F2, CF2, (-1, 0),
                  doors=[(3.0, 1.0, 2.3), (9.5, 1.0, 2.3), (17.0, 1.0, 2.3), (25.0, 1.0, 2.3)])
        i0, i1, iv0, iv1 = self.IDE
        east_u = self.ring_u_at(self.UI, iv1, 44.5)
        self.wall('f2_es', Wh, (i1, iv1), (east_u, iv1), F2, CF2, (0, -1), doors=[(8.0, 1.0, 2.3)])
        self.wall('f2_ie', Wh, (i1, iv0), (i1, iv1), F2, CF2, (1, 0))
        # seminar_f2: glass fronts along v = iv1 (u sem0..sem1) + white above 8.0, east wall = ideation west edge
        s0, s1, sv0, sv1 = self.SEM
        self.wall('f2_iw', Wh, (i0, iv0), (i0, iv1), F2, CF2, (-1, 0))
        self.glaze('sem_glz', [(s0, sv1), (s1, sv1)], F2, F2 + 3.0, (0, -1), col=True)
        self.seg(self.nm('sem_above'), Wh, (s0, sv1), (s1, sv1), 0.15, F2 + 3.0, CF2, (0, -1))
        G.ubox(f'{P}sem_ceil', M['ceiling_white'], s0, s1, F2 + 3.0, F2 + 3.08, sv0, sv1)
        ns = 4
        for k in range(ns):
            a = s0 + (s1 - s0) * k / ns; b = s0 + (s1 - s0) * (k + 1) / ns
            if k: G.ubox(self.nm('sem_part'), Wh, a - 0.06, a + 0.06, F2, F2 + 3.0, sv0, sv1 - 0.16)
            G.ubox(self.nm('sem_table'), M['wood'], a + 0.8, b - 0.8, F2 + 0.72, F2 + 0.76, sv0 + 1.6, sv1 - 1.6)
            G.ubox(self.nm('sem_tbase'), M['dark_metal'], (a + b) / 2 - 0.1, (a + b) / 2 + 0.1, F2, F2 + 0.72, (sv0 + sv1) / 2 - 0.1, (sv0 + sv1) / 2 + 0.1)
            G.ubox(self.nm('sem_tv'), M['sign_dark'], a + 0.8, b - 0.8, F2 + 1.0, F2 + 2.2, sv0 + 0.0, sv0 + 0.06)
            G.ubox(self.nm('sem_led'), M['light'], a + 0.6, b - 0.6, F2 + 2.97, F2 + 3.0, (sv0 + sv1) / 2 - 0.05, (sv0 + sv1) / 2 + 0.05)
            uc = (a + b) / 2 + 1.0
            for du in (-0.5, 0.44):
                G.ubox(self.nm('sem_dfr'), M['dark_metal'], uc + du, uc + du + 0.06, F2, F2 + 2.3, sv1 - 0.14, sv1 + 0.02)
            G.ubox(self.nm('sem_dhd'), M['dark_metal'], uc - 0.5, uc + 0.5, F2 + 2.24, F2 + 2.3, sv1 - 0.14, sv1 + 0.02)
        # east lounge: inner skin on Ui along the NE face (5.0..9.1) with the ISEC bridge door
        skin = self.ring_path(self.UI, (east_u, iv1), (self.EL_U0, el_top_v))
        bv0, bv1 = 40.5, 44.0                      # PNF L2 bridge bump (lead brief: v 40..44.5)
        L = _arc_len(skin)
        sa = min(range(200), key=lambda k: abs(_at(skin, L * k / 199)[1] - bv0)) * L / 199
        sb = min(range(200), key=lambda k: abs(_at(skin, L * k / 199)[1] - bv1)) * L / 199
        sk = (min(sa, sb), max(sa, sb))
        skin = self.glaze('el_skin', skin, F2, CF2, (-1, 0), transoms=(F2 + 2.7,), skip=[sk], col=True)
        Ls = _arc_len(skin)          # find the door span on the (possibly reversed) skin by v
        ds = [k * Ls / 199 for k in range(200) if bv0 - 0.02 <= _at(skin, k * Ls / 199)[1] <= bv1 + 0.02]
        A, B = _at(skin, min(ds)), _at(skin, max(ds))
        e = _unit(A, B); nI = (-e[1], e[0])
        W = _dist(A, B)
        for s in (0.0, W / 2 - 0.04, W - 0.08):
            self.seg(self.nm('br_jamb'), M['dark_metal'], _add(A, e, s), _add(A, e, s + 0.08), 0.14, F2, F2 + 2.5, nI)
        self.seg(self.nm('br_glass'), M['glass'], A, B, 0.02, F2, F2 + 2.4, nI)
        self.seg(self.nm('br_head'), M['dark_metal'], A, B, 0.14, F2 + 2.4, F2 + 2.5, nI)
        self.seg(self.nm('br_tr'), M['glass'], A, B, 0.02, F2 + 2.5, CF2, nI)
        for s in (W / 2 - 0.2, W / 2 + 0.16):
            q = _add(_add(A, e, s), nI, 0.06)
            self.seg(self.nm('br_pull'), M['steel'], q, _add(q, e, 0.04), 0.05, F2 + 0.8, F2 + 1.7, nI)
        self.col('br_door', A, B, F2, F2 + 3.0, nI, 0.15)
        c = _add(_lerp(A, B, 0.5), nI, 0.2)
        self.seg(self.nm('br_sign'), M['sign_dark'], _add(c, e, -1.1), _add(c, e, 1.1), 0.05, F2 + 2.75, F2 + 3.2, nI)
        q = _add(c, nI, 0.07)
        self.text('br_txt', M['light'], 'To ISEC  →', q[0], q[1], F2 + 2.86, nI, 0.2)

    # ------------------------------------------------------------------ 12. F2 ceiling
    def f2_ceiling(self):
        G, K, M = self.G, self.K, self.M
        CF2 = self.CF2
        cu, cv = self.SP['center']; ru, rv = self.SP['ru'], self.SP['rv']
        hole = K.ellipse(cu, cv, ru, rv, 48)
        holes = [hole] + [G.rect(e['core']) for e in (self.EL_S, self.EL_N)]
        K.slab(f'{P}f2_ceil', M['ceiling_dark'], self.f2_ui, holes, CF2, CF2 + 0.1)
        bw = 1.2; yb = 8.8
        K.slab(f'{P}f2_band', M['ceiling_white'], K.ellipse(cu, cv, ru + bw, rv + bw, 48), [hole], yb, CF2)
        for rr, a0, a1 in ((0.3, 10, 170), (0.3, 190, 350), (0.85, 25, 155), (0.85, 205, 335)):
            pts = [(cu + (ru + rr) * math.cos(math.radians(a)), cv + (rv + rr) * math.sin(math.radians(a))) for a in range(a0, a1 + 1, 10)]
            for k in range(len(pts) - 1):
                self.seg(self.nm('band_led'), M['light'], pts[k], pts[k + 1], 0.06, yb - 0.012, yb, (0, 1))
        # gold slats 0.04 x 0.12 at 0.3 m pitch along u over ideation, spiral_lounge, east_lounge
        pitch, sw, y0, y1 = 0.3, 0.04, 8.8, 8.92
        ero, erv = ru + bw, rv + bw
        # + the open part of f2_corridor between them (u from the makerspace glass / spiral lounge west edge on; photo x760:
        #   the slats run continuously up to the white band); west of it the corridor keeps the black deck + LED lines
        slat_u0 = self.SPL[0]
        rooms = [G.rect(self.IDE), G.rect(self.SPL), self.EL, G.rect((slat_u0, self.FC_U1, self.FC_V0, self.FC_V1))]
        vs = sorted({round(p[1], 3) for r in rooms for p in r})
        v = min(vs) + pitch / 2; k = 0
        vmax = max(vs)
        cores = [e['core'] for e in (self.EL_S, self.EL_N)]
        while v < vmax:
            ivs = []
            for r in rooms:
                ivs += [(a + 0.05, b - 0.05) for a, b in _scan(r, v)]
            # merge touching intervals
            ivs.sort(); merged = []
            for a, b in ivs:
                if merged and a <= merged[-1][1] + 0.15: merged[-1] = (merged[-1][0], max(merged[-1][1], b))
                else: merged.append((a, b))
            dvv = (v - cv) / erv
            if abs(dvv) < 1:
                h = ero * math.sqrt(1 - dvv * dvv); merged = _minus(merged, cu - h, cu + h)
            for c in cores:
                if c[2] - 0.05 < v < c[3] + 0.05: merged = _minus(merged, c[0] - 0.05, c[1] + 0.05)
            for j, (a, b) in enumerate(merged):
                if b - a > 0.15:
                    G.ubox(f'{P}slat_{k}_{j}', M['slat_gold'], a, b, y0, y1, v - sw / 2, v + sw / 2)
            v += pitch; k += 1
        # corridor + west walkway: LED lines under the dark backing
        ly0, ly1 = CF2 - 0.03, CF2
        fu0, fu1, fv0, fv1 = self.FC_U0, self.FC_U1, self.FC_V0, self.FC_V1
        cn = self.EL_N['core']
        for vv in (fv0 + 1.2, fv1 - 1.4):
            ivs = [(fu0 + 1.0, slat_u0 - 0.5)]
            dvv = (vv - cv) / erv
            if abs(dvv) < 1:
                h = ero * math.sqrt(1 - dvv * dvv); ivs = _minus(ivs, cu - h - 0.3, cu + h + 0.3)
            if cn[2] - 0.3 < vv: ivs = _minus(ivs, cn[0] - 0.3, cn[1] + 0.3)
            for a, b in ivs:
                if b - a > 0.5: G.ubox(self.nm('f2c_led'), M['light'], a, b, ly0, ly1, vv - 0.035, vv + 0.035)
        w0, w1, wv0, wv1 = self.WW
        G.ubox(f'{P}f2w_led', M['light'], (w0 + w1) / 2 - 0.035, (w0 + w1) / 2 + 0.035, ly0, ly1, wv0, wv1 - 0.5)


def _proj_s(pts, q):
    """arc length along polyline pts of the projection of q"""
    best = None; s = 0.0
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        du, dv = b[0] - a[0], b[1] - a[1]; L2 = du * du + dv * dv; L = math.sqrt(L2)
        if L2 < 1e-12: continue
        t = max(0.0, min(1.0, ((q[0] - a[0]) * du + (q[1] - a[1]) * dv) / L2))
        d = _dist((a[0] + du * t, a[1] + dv * t), q)
        if best is None or d < best[0]: best = (d, s + L * t)
        s += L
    return best[1]


def _utext(G, name, mat, text, u, v, y, facing, size, depth, res):
    """copy of georef.utext with a curve resolution (res) set before the mesh conversion"""
    import bpy
    bpy.ops.object.text_add(location=(0, 0, 0))
    o = bpy.context.active_object
    o.data.body = text; o.data.size = size; o.data.extrude = depth / 2
    o.data.resolution_u = res
    o.data.align_x = 'CENTER'; o.data.align_y = 'BOTTOM'
    if mat is not None: o.data.materials.append(mat)
    o.rotation_euler = (math.pi / 2, 0, 0)
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.active_object; o.name = name
    fx = facing[0] * G.TU[0] + facing[1] * G.NV[0]; fz = facing[0] * G.TU[1] + facing[1] * G.NV[1]
    r = math.atan2(fx, fz); x, z = G.W(u, v)
    o.rotation_euler = (math.pi / 2, 0, r); o.location = (x, -z, y)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return o
