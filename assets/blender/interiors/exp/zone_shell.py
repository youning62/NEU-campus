"""EXP interior zone: SHELL (prefix S_). Owner: shell specialist. Brief: research/interiors/exp/zone-shell.md.

Ground public rooms (lobby + double-height lobby_void, link_n, corr_isec, corr_bus, 3 door vestibules, elevator lobby):
terrazzo floors + WALK_, inner glazing on Gi, walls to the back-of-house with closed doors, ceilings at ceil_g.
F2: slab (white structure + terrazzo top) with notches for stair_open and the elevator core, WALK_, enclosure walls,
makerspace glass wall + room behind it, gold slat ceiling with the white band around the spiral oval.
Round concrete columns, elevator core (both floors), signage.  Every position comes from plan.json (G.*).
"""
import math

P = 'S_'


def build(bk, G, M, K):
    Z = _Shell(bk, G, M, K)
    Z.floors()
    Z.facade()
    Z.vestibules()
    Z.ground_walls()
    Z.ground_ceilings()
    Z.lobby_void()
    Z.core()
    Z.columns()
    Z.signage()
    Z.f2_slab()
    Z.f2_enclosure()
    Z.f2_ceiling()


def _dist(a, b): return math.hypot(b[0] - a[0], b[1] - a[1])
def _add(a, d, k=1.0): return (a[0] + d[0] * k, a[1] + d[1] * k)
def _lerp(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


class _Shell:
    def __init__(self, bk, G, M, K):
        self.bk, self.G, self.M, self.K = bk, G, M, K
        self.Y0 = G.Y('ground'); self.CG = G.Y('ceil_g'); self.F2 = G.Y('f2'); self.CF2 = G.Y('ceil_f2')
        self.n = 0
        L = G.room('lobby'); lp = G.rpoly(L)
        self.RU = G.room('robotics')['poly'][0][0]                       # u 30.3: robotics glass wall line
        self.LU0 = min(p[0] for p in lp); self.LV0 = min(p[1] for p in lp); self.LV1 = max(p[1] for p in lp)
        self.LU1 = self.RU                                                # lobby floor runs up to the robotics wall
        self.VOID = G.void('lobby_void')['rect']                          # u0 u1 v0 v1
        self.SO = G.void('stair_open')['rect']
        self.LINK = list(G.room('link_n')['rect'])
        self.CORE = G.room('elev_g')['rect']
        self.LINK[0] = self.CORE[1]                                       # link_n floor reaches the core face (elevator doors)
        ci = G.rpoly(G.room('corr_isec')); cb = G.rpoly(G.room('corr_bus'))
        self.CI = ci; self.CB = cb
        self.CI_U0 = min(p[0] for p in ci); self.CI_V0 = min(p[1] for p in ci); self.CI_V1 = max(p[1] for p in ci)
        self.CB_U1 = max(p[0] for p in cb)
        self.F2R = G.room('f2_commons')['rect']
        self.MK = G.room('makerspace')['rect']
        self.SP = G.void('spiral')
        self.UI_V = G.RING_UV['Ui'][next(i for i, p in enumerate(G.RING_UV['Ui']) if abs(p[1] - G.RING_UV['Ui'][i + 1][1]) < 1e-6 and p[0] > 20)][1]
        self.GI_V = self.LV0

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
        return self.seg(f'COL_{P}{name}_{self.n}', None, a, b, t, y0, y1, toward) if _dist(a, b) > 0.02 else None

    def wall(self, name, mat, a, b, y0, y1, toward, t=0.15, doors=(), col=True, plates=True):
        """solid wall whose ROOM face is the line a-b (thickness toward `toward`), with closed recessed doors.
        doors: list of (s_centre, width, height, label)."""
        M, G = self.M, self.G
        L = _dist(a, b); e = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
        Pt = lambda s: _add(a, e, s)
        cuts = [0.0]
        for s, w, h, lab in sorted(doors):
            cuts += [s - w / 2, s + w / 2]
        cuts.append(L)
        for k in range(0, len(cuts), 2):
            if cuts[k + 1] - cuts[k] > 0.01:
                self.seg(self.nm(name), mat, Pt(cuts[k]), Pt(cuts[k + 1]), t, y0, y1, toward)
        back = (toward[0], toward[1])
        for s, w, h, lab in doors:
            p0, p1 = Pt(s - w / 2), Pt(s + w / 2)
            self.seg(self.nm(name + '_lintel'), mat, p0, p1, t, y0 + h, y1, toward)
            # leaf recessed 0.1 behind the room face
            self.seg(self.nm(name + '_leaf'), M['wall_dark'], _add(p0, back, 0.1), _add(p1, back, 0.1), t - 0.1, y0, y0 + h, toward)
            # frame (jambs + head) proud of the face by 0.02
            fr = 0.06
            for q0, q1 in ((Pt(s - w / 2 - fr), p0), (p1, Pt(s + w / 2 + fr))):
                self.seg(self.nm(name + '_jamb'), M['dark_metal'], _add(q0, back, -0.02), _add(q1, back, -0.02), 0.12, y0, y0 + h + fr, toward)
            self.seg(self.nm(name + '_head'), M['dark_metal'], _add(Pt(s - w / 2), back, -0.02), _add(Pt(s + w / 2), back, -0.02), 0.12, y0 + h, y0 + h + fr, toward)
            # handle
            hs = s + w / 2 - 0.12
            self.seg(self.nm(name + '_handle'), M['steel'], _add(Pt(hs - 0.02), back, 0.06), _add(Pt(hs + 0.02), back, 0.06), 0.1, y0 + 0.95, y0 + 1.15, (-back[0], -back[1]))
            if plates and lab:
                ps = s + w / 2 + 0.35
                if ps + 0.15 < L:
                    self.seg(self.nm(name + '_plate'), M['sign_dark'], _add(Pt(ps - 0.13), back, 0.0), _add(Pt(ps + 0.13), back, 0.0), 0.02, y0 + 1.4, y0 + 1.62, (-back[0], -back[1]))
                    c = _add(Pt(ps), back, -0.03)
                    G.utext(self.nm(name + '_num'), M['light'], lab, c[0], c[1], y0 + 1.45, (-back[0], -back[1]), 0.1 if len(lab) < 5 else 0.045, depth=0.004)
        if col:
            self.col(name, a, b, y0, y0 + 3.0, toward, max(t, 0.2))

    # ------------------------------------------------------------------ 1. ground floors + WALK_
    def floors(self):
        G, K, M = self.G, self.K, self.M
        lob = [(self.LU0, self.LV0), (self.LU1, self.LV0), (self.LU1, self.LV1), (self.LU0, self.LV1)]
        K.slab(f'{P}lobby_floor', M['terrazzo'], lob, [], -0.3, 0.0)
        u0, u1, v0, v1 = self.LINK
        K.slab(f'{P}link_floor', M['terrazzo'], G.rect((u0, u1, v0, v1)), [], -0.3, 0.0)
        K.slab(f'{P}corr_isec_floor', M['terrazzo'], self.CI, [], -0.3, 0.0)
        K.slab(f'{P}corr_bus_floor', M['terrazzo'], self.CB, [], -0.3, 0.0)
        # grey terrazzo band down the corridor centre lines (floor decal, 2 mm)
        cv = (self.CI_V0 + self.CI_V1) / 2
        G.ubox(f'{P}corr_isec_band', M['terrazzo_band'], self.CI_U0 + 1.0, self._gi_u(cv) - 3.6, 0.0, 0.002, cv - 0.25, cv + 0.25)
        K.walk_rect(f'WALK_{P}lobby', self.LU0, self.LU1, self.LV0, self.LV1, 0.0)
        K.walk_rect(f'WALK_{P}link', u0, u1, v0, v1, 0.0)
        K.walk_rect(f'WALK_{P}corr_isec', self.CI_U0, max(p[0] for p in self.CI), self.CI_V0, self.CI_V1, 0.0)
        K.walk_rect(f'WALK_{P}corr_bus', self.CI_U0, self.CB_U1, self.CI_V1, max(p[1] for p in self.CB), 0.0)

    def _gi_u(self, v):
        """u of the NE-face Gi line at plan v (corr_isec end)"""
        a, b = self.CI[0], self.CI[1]          # (38.66,41.5) -> (37.74,47.5): on Gi
        return a[0] + (v - a[1]) * (b[0] - a[0]) / (b[1] - a[1])

    # ------------------------------------------------------------------ 2. inner glazing on Gi
    def _gap(self, pts, d):
        """arc-length skip range of a door's glazing gap on a polyline"""
        g = d['glass']; t = d['t']; hw = d['opening_w'] / 2
        s = 0.0; out = []
        for i in range(len(pts) - 1):
            a, b = pts[i], pts[i + 1]; L = _dist(a, b)
            for k in range(41):
                q = _lerp(a, b, k / 40)
                if abs((q[0] - g[0]) * t[0] + (q[1] - g[1]) * t[1]) <= hw: out.append(s + L * k / 40)
            s += L
        return (min(out), max(out)) if out else None

    def _glaze(self, name, pts, d, inward, y1g=4.94, ceiling=True):
        """inner glazing 0..y1g along pts (left side = inward), door gap left open below the vestibule ceiling, glass
        transom over the gap, ceiling ledge 4.6..5.0, COL_ on the glass parts."""
        K, M, G = self.K, self.M, self.G
        gap = self._gap(pts, d) if d else None
        skip = [gap] if gap else []
        K.glazing(f'{P}{name}', M, pts, 0.0, y1g, module=1.5, transoms=(3.1,), skip=skip)
        if gap:   # glass transom over the door opening (vestibule ceiling 3.2 -> top)
            sub = self._sub(pts, gap[0], gap[1])
            K.glazing(f'{P}{name}_tr', M, sub, 3.2, y1g, module=1.5, transoms=())
        s = 0.0
        for i in range(len(pts) - 1):
            a, b = pts[i], pts[i + 1]; L = _dist(a, b)
            if L < 0.02: s += L; continue
            pieces = [(0, L)]
            if gap:
                g0, g1 = gap[0] - s, gap[1] - s
                pieces = [(x0, x1) for x0, x1 in ((0, min(L, g0)), (max(0, g1), L)) if x1 - x0 > 0.02]
            for x0, x1 in pieces:
                e = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
                self.col(name, _add(a, e, x0), _add(a, e, x1), 0.0, 3.0, inward(a, b))
            s += L
        if ceiling:   # ledge where the glazing meets the ceiling
            for i in range(len(pts) - 1):
                a, b = pts[i], pts[i + 1]
                if _dist(a, b) > 0.02:
                    self.seg(self.nm(name + '_ledge'), M['ceiling_white'], a, b, 0.35, self.CG, self.F2 - 0.04, inward(a, b))

    def _sub(self, pts, s0, s1):
        out = []; s = 0.0
        for i in range(len(pts) - 1):
            a, b = pts[i], pts[i + 1]; L = _dist(a, b)
            for k in range(21):
                ss = s + L * k / 20
                if s0 - 1e-6 <= ss <= s1 + 1e-6:
                    q = _lerp(a, b, k / 20)
                    if not out or _dist(out[-1], q) > 0.05: out.append(q)
            s += L
        return out

    def facade(self):
        G, K, M = self.G, self.K, self.M
        left = lambda a, b: (-(b[1] - a[1]), b[0] - a[0])
        # Columbus face of the lobby (all of it is under the lobby void: no ceiling ledge here, see lobby_void())
        self._glaze('glz_columbus', [(self.LU0, self.GI_V), (self.RU, self.GI_V)], G.door('columbus'), left, ceiling=False)
        # ISEC door bay: corr_isec end on Gi (the 6.7 m door gap is wider than the 6 m corridor: all open)
        isec = [self.CI[0], self.CI[1]]
        self._glaze('glz_isec', isec, G.door('isec'), lambda a, b: (-1, 0))
        # busway door bay: corr_bus north edge on Gi
        gi = K.ring_part(G.RING_UV['Gi'], (self.CI_U0, max(p[1] for p in self.CB if p[0] < self.CI_U0 + 0.01)), (self.CB_U1, max(p[1] for p in self.CB)))
        if gi[0][0] < gi[-1][0]: gi = gi[::-1]        # run east -> west so the LEFT side is inward (-v)
        self._glaze('glz_bus', gi, G.door('busway'), lambda a, b: (0, -1))

    # ------------------------------------------------------------------ 3. vestibules
    def vestibules(self):
        # (door, side walls opaque?, top-of-room height above the vestibule ceiling)
        self._vest(self.G.door('columbus'), opaque=(False, False), room_top=None)
        self._vest(self.G.door('isec'), opaque=(True, True), room_top=self.CG)
        self._vest(self.G.door('busway'), opaque=(True, False), room_top=self.CG)   # +t side (east) faces back-of-house

    def _vest(self, d, opaque, room_top):
        G, K, M = self.G, self.K, self.M
        D, t, n = d['door_line'], d['t'], d['n']; hw = d['opening_w'] / 2; dep = d['vestibule']['depth']
        nm = d['id']; mn = (-n[0], -n[1]); HC = 3.2
        gi_off = 0.55                                    # door_line (-2.5) -> Gi (-1.95)
        corners = []
        for sgn in (1, -1):
            o = _add(D, t, sgn * hw)
            corners.append((_add(o, n, -gi_off), _add(o, n, dep)))
        poly = [corners[0][0], corners[0][1], corners[1][1], corners[1][0]]
        K.slab(f'{P}vest_{nm}_floor', M['terrazzo'], poly, [], -0.3, -0.002)
        K.slab(f'{P}vest_{nm}_ceil', M['ceiling_white'], poly, [], HC, HC + 0.08)
        mat_in = [_add(_add(D, t, s * (hw - 0.35)), n, k) for s, k in ((1, 0.3), (1, dep - 0.3), (-1, dep - 0.3), (-1, 0.3))]
        K.slab(f'{P}vest_{nm}_mat', M['sign_dark'], mat_in, [], 0.0, 0.01)
        # downlights in the vestibule ceiling
        for k in (-1, 1):
            c = _add(_add(D, n, dep / 2), t, k * hw / 2)
            K.cyl(f'{P}vest_{nm}_dl{k}', M['light'], c[0], c[1], 0.18, HC - 0.02, HC, 10)
        for i, (sgn, opq) in enumerate(zip((1, -1), opaque)):
            a, b = corners[i]
            inward_side = _add((0, 0), t, -sgn)        # toward the vestibule centre
            outward = (-inward_side[0], -inward_side[1])
            if opq:
                top = room_top or HC
                self.seg(self.nm(f'vest_{nm}_side'), M['wall_white'], a, b, 0.15, 0.0, top, outward)
            else:
                self.seg(self.nm(f'vest_{nm}_glass'), M['glass'], a, b, 0.02, 0.0, HC, outward)
                for yy in (0.0, HC - 0.08, 2.4):
                    self.seg(self.nm(f'vest_{nm}_rail'), M['dark_metal'], a, b, 0.08, yy, yy + 0.08, outward)
                L = _dist(a, b); e = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
                for s in (0.0, L / 2, L - 0.08):
                    self.seg(self.nm(f'vest_{nm}_post'), M['dark_metal'], _add(a, e, s), _add(a, e, s + 0.08), 0.08, 0.0, HC, outward)
                if room_top:
                    self.seg(self.nm(f'vest_{nm}_bulk'), M['wall_white'], a, b, 0.15, HC, room_top, outward)
            self.col(f'vest_{nm}_side', a, b, 0.0, 3.0, outward, 0.15)
        # inner screen at depth `dep`: glass panels + open pair of doors (leaves swung inward, parallel to n)
        iw = 1.2                                          # half width of the door pair opening
        A, B = corners[0][1], corners[1][1]               # +t side, -t side (inner line)
        C = _add(D, n, dep)
        for s0, s1 in ((hw, iw), (-iw, -hw)):
            p0, p1 = _add(C, t, s0), _add(C, t, s1)
            self.seg(self.nm(f'vest_{nm}_scr'), M['glass'], p0, p1, 0.02, 0.0, HC, n)
            for yy in (0.0, 2.4, HC - 0.08):
                self.seg(self.nm(f'vest_{nm}_scrr'), M['dark_metal'], p0, p1, 0.08, yy, yy + 0.08, n)
        self.seg(self.nm(f'vest_{nm}_tr'), M['glass'], _add(C, t, iw), _add(C, t, -iw), 0.02, 2.4, HC, n)
        self.seg(self.nm(f'vest_{nm}_head'), M['dark_metal'], _add(C, t, iw), _add(C, t, -iw), 0.1, 2.32, 2.42, n)
        for s in (iw, -iw):
            self.seg(self.nm(f'vest_{nm}_jamb'), M['dark_metal'], _add(C, t, s - 0.04), _add(C, t, s + 0.04), 0.1, 0.0, HC, n)
            # open leaf (1.1 wide) hinged at the jamb, swung into the room along +n
            h0 = _add(_add(C, t, s - 0.06 * (1 if s > 0 else -1)), n, 0.08)
            h1 = _add(h0, n, 1.1)
            tw = _add((0, 0), t, 1 if s > 0 else -1)          # leaf thickness away from the opening centre
            self.seg(self.nm(f'vest_{nm}_leafg'), M['glass'], h0, h1, 0.02, 0.05, 2.3, tw)
            for yy in (0.0, 2.22):
                self.seg(self.nm(f'vest_{nm}_leafr'), M['dark_metal'], h0, h1, 0.05, yy, yy + 0.1, tw)
            for q in (h0, _add(h1, n, -0.06)):
                self.seg(self.nm(f'vest_{nm}_leafs'), M['dark_metal'], q, _add(q, n, 0.06), 0.05, 0.0, 2.32, tw)
            self.seg(self.nm(f'vest_{nm}_pull'), M['steel'], _add(h1, n, -0.2), _add(h1, n, -0.16), 0.14, 0.7, 1.5, tw)
        if room_top:   # bulkhead above the inner screen up to the corridor ceiling
            self.seg(self.nm(f'vest_{nm}_bulkscr'), M['wall_white'], A, B, 0.12, HC, room_top, n)
        # the exterior door (exp.js frames + glass at door_line) is closed: COL_ across it (exit = door mechanic)
        self.col(f'vest_{nm}_extdoor', _add(D, t, hw), _add(D, t, -hw), 0.0, 3.0, mn, 0.15)
        self.vest = getattr(self, 'vest', {}); self.vest[nm] = dict(corners=corners, inner=(A, B))
        bu = [p[0] for c in corners for p in c]; bv = [p[1] for c in corners for p in c]
        K.walk_rect(f'WALK_{P}vest_{nm}', min(bu), max(bu), min(bv), max(bv), 0.0)

    # ------------------------------------------------------------------ 4. ground walls + doors
    def ground_walls(self):
        G, M = self.G, self.M
        CG = self.CG; L0, L1 = self.LU0, self.LU1
        lu0, lu1, lv0, lv1 = self.LINK; cu0, cu1, cv0, cv1 = self.CORE
        ci0, ci1 = self.CI_V0, self.CI_V1; cx0 = self.CI_U0; cbx = self.CB_U1
        W, D = M['wall_white'], M['wall_dark']
        # lobby
        self.wall('lobby_w', W, (L0, self.GI_V), (L0, self.LV1), 0.0, CG, (-1, 0))
        self.wall('lobby_back_w', W, (L0, self.LV1), (cu1, self.LV1), 0.0, CG, (0, 1))
        self.wall('lobby_back_e', W, (lu1, self.LV1), (L1, self.LV1), 0.0, CG, (0, 1))
        rob_v1 = max(p[1] for p in G.room('robotics')['poly'] if p[0] < self.RU + 0.01)
        self.wall('lobby_e', W, (L1, rob_v1), (L1, self.LV1), 0.0, CG, (1, 0))
        # link_n
        self.wall('link_w', W, (lu0, lv0), (lu0, cv0), 0.0, CG, (-1, 0))
        self.wall('link_e', W, (lu1, lv0), (lu1, ci0), 0.0, CG, (1, 0),
                  doors=[(5.6, 1.0, 2.2, 'RESTROOM'), (8.3, 1.0, 2.2, 'RESTROOM')])
        # corr_isec (style photo 040: one charcoal wall, one white)
        vi = self.vest['isec']; inner_s = vi['inner'][0]; inner_n = vi['inner'][1]
        # inner screen line of the ISEC vestibule at v = ci0 / ci1
        A, B = inner_s, inner_n
        u_at = lambda v: A[0] + (v - A[1]) * (B[0] - A[0]) / (B[1] - A[1])
        self.wall('ci_s_w', D, (cx0, ci0), (cu0, ci0), 0.0, CG, (0, -1), doors=[(3.0, 1.0, 2.3, '1.210'), (7.0, 1.0, 2.3, '1.212')])
        self.wall('ci_s_e', D, (lu1, ci0), (u_at(ci0), ci0), 0.0, CG, (0, -1), doors=[(3.2, 1.8, 2.5, '1.230')])
        self.wall('ci_n', W, (cbx, ci1), (B[0], ci1), 0.0, CG, (0, 1),
                  doors=[(3.5, 1.0, 2.3, '1.221'), (8.5, 1.0, 2.3, '1.223'), (14.0, 1.8, 2.5, '1.225'), (19.5, 1.0, 2.3, '1.227')])
        if abs(B[1] - ci1) > 0.02:
            self.wall('ci_n_jog', W, (B[0], ci1), B, 0.0, CG, (1, 0), col=True)
        # corr_bus
        vb = self.vest['busway']; bA, bB = vb['inner']        # +t (east) end, -t (west) end
        cb_v1 = max(p[1] for p in self.CB if p[0] < cx0 + 0.01)
        bu_at = lambda u: bB[1] + (u - bB[0]) * (bA[1] - bB[1]) / (bA[0] - bB[0])
        self.wall('cb_w', D, (cx0, ci0), (cx0, cb_v1), 0.0, CG, (-1, 0), doors=[(3.0, 1.0, 2.3, '1.201'), (10.0, 1.0, 2.3, '1.203')])
        self.wall('cb_e', W, (cbx, ci1), (cbx, bu_at(cbx)), 0.0, CG, (1, 0), doors=[(3.0, 1.0, 2.3, '1.205')])
        # close the west sliver between the bus vestibule glass and the corridor wall (glass screen at the inner line)
        # (open: the sliver is part of the corridor floor)

    # ------------------------------------------------------------------ 5. ceilings + lights
    def ground_ceilings(self):
        G, K, M = self.G, self.K, self.M
        CG = self.CG
        # lobby + link_n: the F2 slab underside (white, see f2_slab); corridors: dark exposed-deck ceiling
        ci = [(p[0], p[1]) for p in self.CI]
        f2v1 = self.F2R[3]
        ci = [(self._gi_u(f2v1), f2v1) if abs(p[1] - self.CI_V0) < 1e-6 and p[0] > 30 else ((p[0], f2v1) if abs(p[1] - self.CI_V0) < 1e-6 else p) for p in ci]
        K.slab(f'{P}ci_ceil', M['ceiling_dark'], ci, [], CG - 0.1, CG)
        K.slab(f'{P}cb_ceil', M['ceiling_dark'], self.CB, [], CG - 0.1, CG)
        # linear light strips (pairs, like photo 022/034)
        cv = (self.CI_V0 + self.CI_V1) / 2
        for dv in (-1.2, 1.2):
            G.ubox(f'{P}ci_led{dv}', M['light'], self.CI_U0 + 0.8, self._gi_u(cv) - 3.8, CG - 0.13, CG - 0.1, cv + dv - 0.05, cv + dv + 0.05)
        cu = (self.CI_U0 + self.CB_U1) / 2
        G.ubox(f'{P}cb_led', M['light'], cu - 0.05, cu + 0.05, CG - 0.13, CG - 0.1, self.CI_V1 + 0.6, self.CI_V1 + 4.5)
        # link_n: 2 strips along v
        lu0, lu1, lv0, lv1 = self.LINK
        for uu in (lu0 + 2.3, lu1 - 2.3):
            G.ubox(f'{P}link_led{uu:.1f}', M['light'], uu - 0.05, uu + 0.05, CG - 0.025, CG - 0.002, lv0 + 0.8, f2v1 - 0.6)
        # lobby rear ceiling: 4 long curved LED arcs (centre north of the lobby; photo 022/034 curved lines)
        so = self.SO
        cc = (21.0, 46.0)
        for R in (17.5, 21.0, 24.5, 28.0):
            pts = []
            for k in range(81):
                a = math.radians(-125 + 70 * k / 80)
                q = (cc[0] + R * math.cos(a), cc[1] + R * math.sin(a))
                ok = (self.LU0 + 0.5 < q[0] < self.LU1 - 0.6 and self.VOID[3] + 0.6 < q[1] < self.LV1 - 0.6
                      and not (so[0] - 0.4 < q[0] < so[1] + 0.4 and q[1] < so[3] + 0.4))
                pts.append(q if ok else None)
            for k in range(0, 80, 2):
                a, b = pts[k], pts[k + 2] if k + 2 <= 80 else None
                if a and b:
                    self.seg(self.nm('lobby_led'), M['light'], a, b, 0.08, CG - 0.025, CG - 0.002, (0, 1))

    # ------------------------------------------------------------------ 6. lobby double height
    def lobby_void(self):
        G, K, M = self.G, self.K, self.M
        u0, u1, v0, v1 = self.VOID
        CG, F2, CF2 = self.CG, self.F2, self.CF2
        ui = self.UI_V; gi = self.GI_V
        # west side wall u 11.5 above the ground wall (0..4.6 is lobby_w): 4.6 .. 9.1 from Ui to v 12
        self.wall('void_w', M['wall_white'], (u0, ui), (u0, v1), CG, CF2, (-1, 0), col=False)
        # ledge Gi -> Ui: fascia inside Gi 4.6..5.0 + a cap above the exterior soffit (4.94) out to Ui
        G.ubox(f'{P}void_ledge_fascia', M['ceiling_white'], u0, self.RU, CG, F2, gi + 0.12, gi + 0.4)
        G.ubox(f'{P}void_ledge_cap', M['ceiling_white'], u0, self.RU, 4.97, F2 + 0.05, ui + 0.05, gi + 0.4)
        # inner curtain skin on Ui 5.0 .. 9.1, transom at 7.0
        K.glazing(f'{P}void_skin', M, [(u0, ui), (self.RU, ui)], F2 + 0.05, CF2, module=1.5, transoms=(7.0,))
        # top ceiling at 9.1 with round downlights
        G.ubox(f'{P}void_ceil', M['ceiling_white'], u0, self.RU, CF2, CF2 + 0.1, ui, v1)
        for uu in (14.5, 19.5, 24.5, 28.5):
            for vv in (4.0, 9.0):
                K.cyl(f'{P}void_dl_{uu}_{vv}', M['light'], uu, vv, 0.22, CF2 - 0.02, CF2, 12)
        # F2 glass guard on v 12 east of the stair opening, plus the stub between the void wall and stair_open
        so = self.SO
        K.guard(f'{P}f2_guard', M, [(so[1], v1), (self.RU, v1)], F2, kind='glass')
        K.guard(f'{P}f2_guard_w', M, [(u0, v1), (so[0], v1)], F2, kind='glass')

    # ------------------------------------------------------------------ 7. elevator core
    def core(self):
        G, K, M = self.G, self.K, self.M
        u0, u1, v0, v1 = self.CORE
        G.ubox(f'{P}core', M['wall_dark'], u0, u1, 0.0, self.CF2, v0, v1)
        el = G.PLAN['elevators'][0]
        for y in (0.0, self.F2):
            K.col_poly(f'COL_{P}core_{int(y)}', G.rect(self.CORE), y, y + 3.0)
            for i, c in enumerate(el['cars']):
                vc = (c[2] + c[3]) / 2
                G.ubox(f'{P}el_frame_{i}_{int(y)}', M['dark_metal'], u1, u1 + 0.04, y, y + 2.45, vc - 0.67, vc + 0.67)
                G.ubox(f'{P}el_door_{i}_{int(y)}', M['steel'], u1 + 0.04, u1 + 0.06, y, y + 2.3, vc - 0.55, vc + 0.55)
                G.ubox(f'{P}el_split_{i}_{int(y)}', M['dark_metal'], u1 + 0.06, u1 + 0.065, y, y + 2.3, vc - 0.008, vc + 0.008)
                G.ubox(f'{P}el_ind_{i}_{int(y)}', M['light'], u1, u1 + 0.05, y + 2.6, y + 2.68, vc - 0.45, vc + 0.45)
                G.ubox(f'{P}el_call_{i}_{int(y)}', M['steel'], u1, u1 + 0.03, y + 0.95, y + 1.3, vc + 0.85, vc + 0.97)
                G.ubox(f'{P}el_btn_{i}_{int(y)}', M['light'], u1 + 0.03, u1 + 0.04, y + 1.08, y + 1.16, vc + 0.88, vc + 0.94)

    # ------------------------------------------------------------------ 8. columns
    def columns(self):
        G, K, M = self.G, self.K, self.M
        e = 0.05
        inside = lambda q, r: r[0] - e <= q[0] <= r[1] + e and r[2] - e <= q[1] <= r[3] + e
        lob = (self.LU0, self.LU1, self.LV0, self.LV1)
        ground_rooms = [lob, tuple(self.LINK)]
        f2 = (self.F2R[0], self.RU, self.F2R[2], self.F2R[3])
        cu, cv = self.SP['center']
        for i, (u, v) in enumerate(G.PLAN['columns_round']):
            g = any(inside((u, v), r) for r in ground_rooms)
            ov = ((u - cu) / self.SP['ru']) ** 2 + ((v - cv) / self.SP['rv']) ** 2 < 1
            so = self.SO[0] < u < self.SO[1] and self.SO[2] < v < self.SO[3]
            f = inside((u, v), f2) and not ov and not so
            if g and f:   # one column through the slab (void-edge columns read as one shaft)
                K.cyl(f'{P}col_{i}', M['concrete_col'], u, v, 0.3, 0.0, self.CF2, 16)
            else:
                if g: K.cyl(f'{P}col_{i}_g', M['concrete_col'], u, v, 0.3, 0.0, self.CG, 16)
                if f: K.cyl(f'{P}col_{i}_f2', M['concrete_col'], u, v, 0.3, self.F2, self.CF2, 16)
            if g: G.ubox(f'COL_{P}col_{i}_g', None, u - 0.3, u + 0.3, 0.0, 3.0, v - 0.3, v + 0.3)
            if f: G.ubox(f'COL_{P}col_{i}_f2', None, u - 0.3, u + 0.3, self.F2, self.F2 + 3.0, v - 0.3, v + 0.3)

    # ------------------------------------------------------------------ 9. signage
    def signage(self):
        G, K, M = self.G, self.K, self.M
        # "EXP" letters on a charcoal feature wall at furniture.sign_exp_lobby, facing -v (toward the Columbus door)
        su, sv = G.F('sign_exp_lobby')[0]
        G.ubox(f'{P}exp_wall', M['wall_dark'], su - 3.2, su + 3.2, 0.0, self.CG, sv, sv + 0.3)
        G.ubox(f'COL_{P}exp_wall', None, su - 3.2, su + 3.2, 0.0, 3.0, sv, sv + 0.3)
        G.utext(f'{P}exp_letters', M['sign_dark'], 'EXP', su, sv - 0.06, 2.0, (0, -1), 1.68, depth=0.12)
        # thin light line under the letters
        G.ubox(f'{P}exp_line', M['light'], su - 1.6, su + 1.6, 1.8, 1.84, sv - 0.03, sv)
        # directory panel opposite the elevators (link_n east wall, facing -u)
        lu0, lu1, lv0, lv1 = self.LINK
        pv = lv0 + 2.6
        G.ubox(f'{P}dir_panel', M['sign_dark'], lu1 - 0.06, lu1, 0.9, 2.6, pv - 0.75, pv + 0.75)
        lines = [('EXP', 0.16), ('8  Multifunction', 0.07), ('3-7  Research labs', 0.07), ('2  Cafe · Ideation · Makerspace', 0.06),
                 ('1  Lobby · Robotics', 0.07)]
        y = 2.3
        for i, (txt, sz) in enumerate(lines):
            G.utext(f'{P}dir_txt{i}', M['light'], txt, lu1 - 0.08, pv, y, (-1, 0), sz, depth=0.004)
            y -= 0.3 if i == 0 else 0.2
        # wayfinding signs hung from the corridor ceilings: dark panel + light text
        ci0, ci1 = self.CI_V0, self.CI_V1
        # at the link_n / corr_isec junction, facing -v (seen when walking north from the lobby)
        mu = (lu0 + lu1) / 2
        self._hang('wf_link', (mu, ci0 - 0.2), (0, -1), 3.6, [('←  Ruggles · Busway', -0.85), ('ISEC  →', 1.2)])
        # corr_isec west end, facing +u (walking west): busway is to the right (+v)
        self._hang('wf_bus', (self.CB_U1 + 1.5, (ci0 + ci1) / 2), (1, 0), 3.0, [('Ruggles · Busway  →', 0.0)])
        # corr_bus, facing +v (walking south from the busway door): ISEC to the left (+u)
        self._hang('wf_isec', ((self.CI_U0 + self.CB_U1) / 2, ci1 + 1.0), (0, 1), 3.0, [('←  ISEC  ·  Lobby', 0.0)])

    def _hang(self, name, c, facing, w, texts):
        G, M = self.G, self.M
        f = facing; t = (-f[1], f[0])                 # viewer's right when reading the sign
        a, b = _add(c, t, -w / 2), _add(c, t, w / 2)
        self.seg(self.nm(name), M['sign_dark'], a, b, 0.06, 3.15, 3.55, f)
        for s in (-w / 2 + 0.3, w / 2 - 0.3):     # hangers
            q = _add(c, t, s)
            self.seg(self.nm(name + '_rod'), M['dark_metal'], q, _add(q, t, 0.03), 0.03, 3.55, self.CG - 0.1, f)
        for i, (txt, off) in enumerate(texts):
            q = _add(_add(c, f, 0.065), t, off)
            G.utext(self.nm(name + '_t'), M['light'], txt, q[0], q[1], 3.26, f, 0.17, depth=0.004)

    # ------------------------------------------------------------------ 10. F2 slab + WALK_
    def f2_slab(self):
        G, K, M = self.G, self.K, self.M
        u0, _, v0, v1 = self.F2R; u1 = self.RU
        so = self.SO; co = self.CORE
        poly = [(u0, v0), (so[0], v0), (so[0], so[3]), (so[1], so[3]), (so[1], v0), (u1, v0), (u1, v1),
                (co[1], v1), (co[1], co[2]), (co[0], co[2]), (co[0], v1), (u0, v1)]
        K.slab(f'{P}f2_slab', M['ceiling_white'], poly, [], self.CG, self.F2 - 0.03)
        K.slab(f'{P}f2_floor', M['terrazzo'], poly, [], self.F2 - 0.03, self.F2)
        y = self.F2
        K.walk_rect(f'WALK_{P}f2_a', u0, so[0], v0, v1, y)
        K.walk_rect(f'WALK_{P}f2_b', so[0], co[0], so[3], v1, y)
        K.walk_rect(f'WALK_{P}f2_c', co[0], so[1], so[3], co[2], y)
        K.walk_rect(f'WALK_{P}f2_d', so[1], co[1], v0, co[2], y)
        K.walk_rect(f'WALK_{P}f2_e', co[1], u1, v0, v1, y)

    # ------------------------------------------------------------------ 11. F2 enclosure + makerspace
    def f2_enclosure(self):
        G, K, M = self.G, self.K, self.M
        u0, _, v0, v1 = self.F2R; u1 = self.RU
        F2, CF2 = self.F2, self.CF2
        W = M['wall_white']
        self.wall('f2_w', W, (u0, v0), (u0, v1), F2, CF2, (-1, 0))
        self.wall('f2_s', W, (u0, v0), (self.VOID[0], v0), F2, CF2, (0, -1))
        rob_v1 = max(p[1] for p in G.room('robotics')['poly'] if p[0] < self.RU + 0.01)
        self.wall('f2_e', W, (u1, rob_v1), (u1, v1), F2, CF2, (1, 0),
                  doors=[(6.5, 1.0, 2.3, '2.230'), (14.0, 1.0, 2.3, '2.240')])
        # makerspace glass wall along v1 (core between)
        co = self.CORE
        K.glazing(f'{P}mk_glz', M, [(u0, v1), (u1, v1)], F2, CF2, module=1.5, transoms=(2.4 + F2,),
                  skip=[(co[0] - u0, co[1] - u0)])
        for a, b in (((u0, v1), (co[0], v1)), ((co[1], v1), (u1, v1))):
            self.col('mk_glz', a, b, F2, F2 + 3.0, (0, 1))
        # glass door into the makerspace (closed): dark frame on the glass
        for uu in (8.0, 26.0):
            G.ubox(f'{P}mk_door_{uu}', M['dark_metal'], uu - 0.9, uu + 0.9, F2 + 2.3, F2 + 2.38, v1 - 0.02, v1 + 0.14)
            G.ubox(f'{P}mk_door_pull_{uu}', M['steel'], uu - 0.05, uu + 0.05, F2 + 0.8, F2 + 1.6, v1 - 0.06, v1)
        # the room behind: polished concrete floor, dark deck ceiling, white back wall + side walls
        mv1 = min(self.MK[3], self.CI_V1 - 0.5)
        G.ubox(f'{P}mk_floor', M['concrete'], u0, u1, self.CG + 0.02, F2, v1 + 0.12, mv1)
        G.ubox(f'{P}mk_ceil', M['ceiling_dark'], u0, u1, CF2, CF2 + 0.1, v1, mv1)
        G.ubox(f'{P}mk_back', W, u0, u1, F2, CF2, mv1, mv1 + 0.15)
        G.ubox(f'{P}mk_tool_wall', M['sign_dark'], u0 + 3, u0 + 9, F2 + 1.0, F2 + 2.6, mv1 - 0.03, mv1)
        for uu, ww in ((u0, -0.15), (u1, 0.15)):
            G.ubox(f'{P}mk_side_{uu}', W, uu, uu + ww, F2, CF2, v1, mv1)
        for k in range(4):
            vv = v1 + 1.2 + k * (mv1 - v1 - 2.4) / 3
            G.ubox(f'{P}mk_led_{k}', M['light'], u0 + 1.0, u1 - 1.0, CF2 - 0.03, CF2, vv - 0.06, vv + 0.06)

    # ------------------------------------------------------------------ 12. F2 ceiling: gold slats + white band at the spiral
    def f2_ceiling(self):
        G, K, M = self.G, self.K, self.M
        u0, _, v0, v1 = self.F2R; u1 = self.RU
        CF2 = self.CF2
        cu, cv = self.SP['center']; ru, rv = self.SP['ru'], self.SP['rv']
        hole = K.ellipse(cu, cv, ru, rv, 48)
        K.slab(f'{P}f2_ceil', M['ceiling_dark'], G.rect((u0, u1, v0, v1)), [hole], CF2, CF2 + 0.1)
        # white gypsum band 1.2 m wide around the oval, 8.75 .. 9.1
        bw = 1.2; yb = 8.75
        K.slab(f'{P}f2_band', M['ceiling_white'], K.ellipse(cu, cv, ru + bw, rv + bw, 48), [hole], yb, CF2)
        # LED arcs in the band (two concentric rings, interrupted: arcs)
        for rr, a0, a1 in ((0.35, 10, 170), (0.35, 190, 350), (0.85, 30, 150), (0.85, 210, 330)):
            pts = [(cu + (ru + rr) * math.cos(math.radians(a)), cv + (rv + rr) * math.sin(math.radians(a))) for a in range(a0, a1 + 1, 10)]
            for k in range(len(pts) - 1):
                self.seg(self.nm('band_led'), M['light'], pts[k], pts[k + 1], 0.06, yb - 0.01, yb, (0, 1))
        # gold slats 0.04 x 0.12 at 0.15 m pitch running along u, hung at 8.8 .. 8.92
        pitch = 0.15; sw = 0.04; y0, y1 = 8.8, 8.92
        ero, erv = ru + bw, rv + bw
        co = self.CORE
        v = v0 + pitch / 2; k = 0
        while v < v1 - 0.02:
            cuts = [(u0 + 0.02, u1 - 0.02)]
            def minus(iv, a, b):
                out = []
                for x0, x1 in iv:
                    if b <= x0 or a >= x1: out.append((x0, x1)); continue
                    if a > x0: out.append((x0, a))
                    if b < x1: out.append((b, x1))
                return out
            if co[2] - 0.05 < v < co[3]:
                cuts = minus(cuts, co[0] - 0.02, co[1] + 0.02)
            dvv = (v - cv) / erv
            if abs(dvv) < 1:
                h = ero * math.sqrt(1 - dvv * dvv)
                cuts = minus(cuts, cu - h, cu + h)
            for j, (a, b) in enumerate(cuts):
                if b - a > 0.1:
                    G.ubox(f'{P}slat_{k}_{j}', M['slat_gold'], a, b, y0, y1, v - sw / 2, v + sw / 2)
            v += pitch; k += 1
