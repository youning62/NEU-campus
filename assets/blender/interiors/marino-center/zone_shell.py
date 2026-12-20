"""Marino Center interior zone: SHELL (prefix S_), plan r2. Brief: research/interiors/marino-center/zone-shell.md.

Floors (F1 atrium / lounge / stair_foot; F2 + F3 slabs with the void and stair openings) + WALK_, slab-edge fascias,
F1 walls with closed doors, check-in gates + desk, main entrance door line + reveal return, Forsyth slot glazing + door,
F2/F3 interior walls, inner skins on the exterior walls, ceilings with downlights, the skylight, the 5 round columns.
Every position comes from plan.json through G (no coordinate lists in this file); polygon algebra with shapely.
"""
import math

from shapely.geometry import Point, Polygon, box as sbox
from shapely.ops import unary_union

P = 'S_'
T_WALL = 0.15


def build(bk, G, M, K):
    Z = _Shell(bk, G, M, K)
    Z.f1_floor()
    Z.f1_walls()
    Z.checkin()
    Z.main_entrance()
    Z.forsyth()
    Z.upper_slabs()
    Z.upper_walls()
    Z.skins()
    Z.ceilings()
    Z.skylight()
    Z.columns()


# ---------------------------------------------------------------------- small plan helpers
def _dist(a, b): return math.hypot(b[0] - a[0], b[1] - a[1])
def _unit(a, b):
    L = _dist(a, b); return ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
def _R(u0, u1, v0, v1): return sbox(min(u0, u1), min(v0, v1), max(u0, u1), max(v0, v1))


def _parts(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g] if g.area > 1e-3 else []
    return [p for p in getattr(g, 'geoms', []) if p.geom_type == 'Polygon' and p.area > 1e-3]


def _ring(r): return [tuple(p) for p in list(r.coords)[:-1]]


def _abp_at_v(abp, v):
    """u of the first abp_wall segment at height v (plan)"""
    (u0, v0), (u1, v1) = abp[0], abp[1]
    return u0 + (u1 - u0) * (v - v0) / (v1 - v0)


class _Shell:
    def __init__(self, bk, G, M, K):
        self.bk, self.G, self.M, self.K = bk, G, M, K
        self.n = 0
        Y = G.Y
        self.f1, self.c1, self.f2, self.c2, self.f3, self.c3, self.roof = (Y('f1'), Y('ceil_f1'), Y('f2'), Y('ceil_f2'),
                                                                            Y('f3'), Y('ceil_f3'), Y('roof'))
        self.slab_t = Y('slab')
        self.void = Polygon(G.void('atrium')['poly'])
        su0, su1, sv0, sv1 = G.void('skylight')['rect']
        self.sky = _R(su0, su1, sv0, sv1)
        self.op12 = _R(*G.stair('f1f2')['rect'])
        self.op23 = _R(*G.stair('f2f3')['rect'])
        self.f2poly = Polygon(G.rpoly(G.room('f2'))).buffer(0)
        self.f3poly = Polygon(G.rpoly(G.room('f3'))).buffer(0)
        self.holes2 = unary_union([self.void, self.op12])
        self.holes3 = unary_union([self.void, self.op23])       # the f2f3 opening touches the void edge: one hole
        self.idoors = {d['id']: d for d in G.PLAN['inner_doors']}

    def nm(self, s):
        self.n += 1
        return f'{s}_{self.n}'

    # ------------------------------------------------------------------ generic builders
    def slab(self, name, mat, geom, y0, y1):
        for i, p in enumerate(_parts(geom.simplify(0.002))):
            self.K.slab(f'{name}_{i}', mat, _ring(p.exterior), [_ring(h) for h in p.interiors], y0, y1)

    def ob(self, name, mat, a, b, side, s0, s1, o0, o1, y0, y1):
        """oriented box along wall line a->b: arc s0..s1, offsets o0..o1 on the wall's thickness side (side as useg)"""
        e = _unit(a, b); n = (-e[1] * side, e[0] * side)
        p0 = (a[0] + e[0] * s0 + n[0] * o0, a[1] + e[1] * s0 + n[1] * o0)
        p1 = (a[0] + e[0] * s1 + n[0] * o0, a[1] + e[1] * s1 + n[1] * o0)
        if s1 - s0 < 0.005 or o1 - o0 < 0.001 or y1 - y0 < 0.001: return None
        return self.G.useg(name, mat, p0, p1, o1 - o0, y0, y1, side)

    def side_away(self, a, b, room_pt):
        """useg side whose thickness points AWAY from room_pt"""
        e = _unit(a, b); left = (-e[1], e[0])
        return -1 if (room_pt[0] - a[0]) * left[0] + (room_pt[1] - a[1]) * left[1] > 0 else 1

    def proj(self, a, b, p):
        e = _unit(a, b); return (p[0] - a[0]) * e[0] + (p[1] - a[1]) * e[1]

    def wall(self, name, mat, a, b, y0, y1, room_pt, t=T_WALL, doors=(), openings=(), ext0=0.0, ext1=0.0,
             col=True, leaf_h=2.4):
        """straight wall a->b, thickness t away from room_pt, from y0 to y1.
        doors = closed-door ids (projected onto the line; leaf + steel frame recessed in the wall; COL_ continuous);
        openings = (s0, s1, top) arc ranges left open below `top` (COL_ split there). ext0/ext1 extend the ends."""
        G, M = self.G, self.M
        side = self.side_away(a, b, room_pt)
        L = _dist(a, b); e = _unit(a, b)
        a2 = (a[0] - e[0] * ext0, a[1] - e[1] * ext0); L2 = L + ext0 + ext1
        dr = []
        for did in doors:
            d = self.idoors[did]
            s = sorted((self.proj(a2, b, d['a']), self.proj(a2, b, d['b'])))
            dr.append((max(0.0, s[0]), min(L2, s[1])))
        op = [(s0 + ext0, s1 + ext0, top) for s0, s1, top in openings]
        cuts = sorted(set([0.0, L2] + [x for r in dr for x in r[:2]] + [x for r in op for x in r[:2]]))
        for j in range(len(cuts) - 1):
            s0, s1 = cuts[j], cuts[j + 1]; mid = (s0 + s1) / 2
            o = next((r for r in op if r[0] <= mid <= r[1]), None)
            d = next((r for r in dr if r[0] <= mid <= r[1]), None)
            if o is not None:
                self.ob(self.nm(name + '_hd'), mat, a2, b, side, s0, s1, 0, t, o[2], y1)
            elif d is not None:
                top = y0 + leaf_h
                self.ob(self.nm(name + '_li'), mat, a2, b, side, s0, s1, 0, t, top, y1)
                self.ob(self.nm(name + '_lf'), M['wall_white'], a2, b, side, s0 + 0.06, s1 - 0.06, 0.04, t - 0.04, y0, top - 0.06)
                for q0, q1 in ((s0, s0 + 0.06), (s1 - 0.06, s1)):
                    self.ob(self.nm(name + '_fj'), M['steel_dark'], a2, b, side, q0, q1, -0.015, t + 0.015, y0, top)
                self.ob(self.nm(name + '_fh'), M['steel_dark'], a2, b, side, s0, s1, -0.015, t + 0.015, top - 0.06, top)
            else:
                self.ob(self.nm(name), mat, a2, b, side, s0, s1, 0, t, y0, y1)
        if col:
            ccuts = sorted(set([0.0, L2] + [x for r in op for x in r[:2]]))
            for j in range(len(ccuts) - 1):
                s0, s1 = ccuts[j], ccuts[j + 1]
                if any(r[0] <= (s0 + s1) / 2 <= r[1] for r in op): continue
                self.ob(self.nm('COL_' + name), None, a2, b, side, s0, s1, 0, t, y0, y1)

    def chain(self, name, mat, pts, y0, y1, room_pt, t=T_WALL, doors=(), col=True):
        for i in range(len(pts) - 1):
            ds = [d for d in doors if self._door_on(pts[i], pts[i + 1], d)]
            self.wall(f'{name}{i}', mat, pts[i], pts[i + 1], y0, y1, room_pt, t, doors=ds, col=col)

    def _door_on(self, a, b, did):
        d = self.idoors[did]; L = _dist(a, b)
        m = ((d['a'][0] + d['b'][0]) / 2, (d['a'][1] + d['b'][1]) / 2)
        s = self.proj(a, b, m); e = _unit(a, b)
        off = abs((m[0] - a[0]) * -e[1] + (m[1] - a[1]) * e[0])
        return 0 < s < L and off < 0.8

    def skin(self, name, mat, pts, y0, y1, side, t=0.12, col=(None, None)):
        """inner skin along an exterior polyline (thickness to `side` = inward), + optional COL_ y-range col"""
        out = []
        for i in range(len(pts) - 1):
            if _dist(pts[i], pts[i + 1]) < 0.02: continue
            out.append(self.G.useg(self.nm(name), mat, pts[i], pts[i + 1], t, y0, y1, side))
            if col[0] is not None:
                self.K.col_seg(self.nm('COL_' + name), pts[i], pts[i + 1], col[0], col[1], 0.2, side)
        return out

    def walk_cover(self, name, region, y, hole_geom=None):
        """WALK_ rects covering `region` (shapely, may have holes). v-bands between vertex heights (subdivided where an
        edge is slanted); per band the u-extent of each region piece (outer boundary may overreach: walls/skins carry
        COL_), minus the FULL u-extent of every hole piece in the band (never under a hole). Rotated WALK_ strips
        along slanted hole edges close the small triangles the bands leave next to a slanted hole edge."""
        G, K = self.G, self.K
        parts = _parts(region)
        outer = unary_union([Polygon(p.exterior) for p in parts])
        holes = unary_union([Polygon(h) for p in parts for h in p.interiors] + ([hole_geom] if hole_geom is not None else []))
        vs = set(); slant_h, slant_o = [], []
        for p in parts:
            rings = [(p.exterior, slant_o)] + [(h, slant_h) for h in p.interiors]
            for r, lst in rings:
                c = _ring(r)
                for i in range(len(c)):
                    a, b = c[i], c[(i + 1) % len(c)]
                    vs.add(round(a[1], 4))
                    if abs(b[0] - a[0]) > 0.02 and abs(b[1] - a[1]) > 0.02: lst.append((a, b))
        vs = sorted(vs)
        bands = []
        for a, b in zip(vs, vs[1:]):
            if b - a < 0.01: continue
            step = None
            if any(min(p[1], q[1]) < b - 1e-6 and max(p[1], q[1]) > a + 1e-6 for p, q in slant_h): step = 0.5
            elif any(min(p[1], q[1]) < b - 1e-6 and max(p[1], q[1]) > a + 1e-6 for p, q in slant_o): step = 1.0
            n = max(1, math.ceil((b - a) / step)) if step else 1
            for k in range(n): bands.append((a + (b - a) * k / n, a + (b - a) * (k + 1) / n))
        rects = []
        for a, b in bands:
            bb = _R(-1e3, 1e3, a, b)
            pieces = [q.bounds for q in _parts(outer.intersection(bb))]
            hs = [q.bounds for q in _parts(holes.intersection(bb))] if not holes.is_empty else []
            for (u0, _, u1, _) in pieces:
                iv = [(u0, u1)]
                for (h0, _, h1, _) in hs:
                    nxt = []
                    for (x0, x1) in iv:
                        if h1 <= x0 or h0 >= x1: nxt.append((x0, x1)); continue
                        if h0 > x0: nxt.append((x0, h0))
                        if h1 < x1: nxt.append((h1, x1))
                    iv = nxt
                for x0, x1 in iv:
                    if x1 - x0 > 0.05: rects.append([x0, x1, a, b])
        # merge vertically identical neighbours
        rects.sort(key=lambda r: (round(r[0], 3), round(r[1], 3), r[2]))
        merged = []
        for r in rects:
            m = merged[-1] if merged else None
            if m and abs(m[0] - r[0]) < 1e-3 and abs(m[1] - r[1]) < 1e-3 and abs(m[3] - r[2]) < 1e-4: m[3] = r[3]
            else: merged.append(list(r))
        for k, (u0, u1, v0, v1) in enumerate(merged):
            r = [u0, u1, v0, v1]          # grow each side by 1 cm (no seams between rects) unless it touches a hole
            for i, d in ((0, -0.01), (1, 0.01), (2, -0.01), (3, 0.01)):
                g = list(r); g[i] += d
                if holes.is_empty or holes.intersection(_R(*g)).area < 1e-7: r = g
            K.walk_rect(f'WALK_{name}_{k}', *r, y)
        # strips along slanted hole edges (outside the hole, shortened at the ends, kept inside the region)
        ns = 0
        for p in parts:
            for h in p.interiors:
                c = _ring(h); hp = Polygon(c)
                for i in range(len(c)):
                    a, b = c[i], c[(i + 1) % len(c)]
                    if not (abs(b[0] - a[0]) > 0.02 and abs(b[1] - a[1]) > 0.02) or _dist(a, b) < 0.8: continue
                    e = _unit(a, b); left = (-e[1], e[0])
                    m = ((a[0] + b[0]) / 2 + left[0] * 0.05, (a[1] + b[1]) / 2 + left[1] * 0.05)
                    side = -1 if hp.contains(Point(m)) else 1
                    nrm = (left[0] * side, left[1] * side)
                    found = None
                    for sh in (0.05, 0.15, 0.3):
                        a2 = (a[0] + e[0] * sh, a[1] + e[1] * sh); b2 = (b[0] - e[0] * sh, b[1] - e[1] * sh)
                        for w in (0.6, 0.4, 0.25):
                            strip = Polygon([a2, b2, (b2[0] + nrm[0] * w, b2[1] + nrm[1] * w), (a2[0] + nrm[0] * w, a2[1] + nrm[1] * w)])
                            if strip.difference(region.buffer(0.005)).area < 2e-4: found = (a2, b2, w); break
                        if found: break
                    if not found: continue
                    a2, b2, w = found
                    G.useg(f'WALK_{name}_s{ns}', None, a2, b2, w, y - 0.1, y, side); ns += 1
        return len(merged) + ns

    def lights(self, name, region, y, grid=3.0, size=0.3, inset=0.7):
        """flat square downlights (one mesh) on a plan-aligned grid inside region, facing down at y"""
        reg = region.buffer(-inset)
        if reg.is_empty: return
        u0, v0, u1, v1 = reg.bounds
        verts, faces = [], []
        u = math.floor(u0 / grid) * grid + grid / 2
        while u < u1:
            v = math.floor(v0 / grid) * grid + grid / 2
            while v < v1:
                if reg.contains(Point(u, v)):
                    k = len(verts); h = size / 2
                    verts += [self.K._bv(u - h, v - h, y), self.K._bv(u + h, v - h, y), self.K._bv(u + h, v + h, y), self.K._bv(u - h, v + h, y)]
                    faces.append((k, k + 1, k + 2, k + 3))
                v += grid
            u += grid
        if faces: self.K._mesh(name, self.M['light'], verts, faces)

    def fascia(self, name, hole_geom, ytop, depth=0.6, t=0.03):
        """wall_white fascia ytop-depth..ytop on every edge of the hole(s), inside the hole (no overlap with the slab)"""
        for p in _parts(hole_geom):
            c = _ring(p.exterior)
            for i in range(len(c)):
                a, b = c[i], c[(i + 1) % len(c)]
                if _dist(a, b) < 0.02: continue
                e = _unit(a, b); left = (-e[1], e[0])
                m = ((a[0] + b[0]) / 2 + left[0] * 0.02, (a[1] + b[1]) / 2 + left[1] * 0.02)
                side = 1 if p.contains(Point(m)) else -1
                self.G.useg(self.nm(name), self.M['wall_white'], a, b, t, ytop - depth, ytop, side)

    # ------------------------------------------------------------------ F1
    def f1_geom(self):
        G = self.G
        abp = G.L('abp_wall')
        atr = Polygon(G.rpoly(G.room('atrium_f1'))).buffer(0)
        lounge = Polygon(G.rpoly(G.room('lounge')))
        foot = Polygon(G.rpoly(G.room('stair_foot')))
        mu0, mu1 = 4.6, 8.3                                  # entrance bay (= atrium_f1 vertices on v 1.45)
        self.sf_v = 1.62                                     # exterior corner storefront glass (recessed 1.6) + 0.02
        u_sf = _abp_at_v(abp, self.sf_v)
        # west of the bay the exterior storefront is recessed to v 1.6: the atrium stops just inside it; its edge toward
        # the shop follows the abp_wall line (the polygon edge is ~0.5 m off it near v 1.45)
        wedge = Polygon([(u_sf, self.sf_v), (mu0, self.sf_v), (mu0, abp[1][1]), tuple(abp[1])])
        atr = atr.union(wedge).difference(_R(-50, mu0, -1, self.sf_v)).buffer(0)
        # east nook behind the stone pier (pier back = v 0.45) up to the colonnade wall u 10.6
        colo = G.room('atrium_f1')['poly'][2][0]             # 10.6
        nook = _R(mu1 - 0.15, colo, 0.45, 1.45)
        tri = _R(3.4, G.L('gate')[0][0], 29.5, 30.7)         # corner between the slanted wall and the lounge
        self.f1_region = unary_union([atr, nook, lounge, foot, tri.difference(atr)]).buffer(0).simplify(0.002)
        self.u_sf = u_sf
        return atr, lounge, foot, nook

    def f1_floor(self):
        G, M, K = self.G, self.M, self.K
        atr, lounge, foot, nook = self.f1_geom()
        reg = self.f1_region
        carpet = reg.intersection(_R(-50, 4.6, -1, 31.0))     # F1 under the F2 corner + void: dark carpet (px2)
        grey = reg.difference(carpet)
        self.slab(P + 'f1_carpet', M['carpet'], carpet, self.f1 - 0.25, self.f1)
        self.slab(P + 'f1_grey', M['floor_grey'], grey, self.f1 - 0.25, self.f1)
        self.walk_cover('S_f1', reg, self.f1)

    def f1_walls(self):
        G, M = self.G, self.M
        y0, y1 = self.f1, self.c1
        abp = G.L('abp_wall')
        atr_pt = (8.0, 20.0)
        poly = G.room('atrium_f1')['poly']
        # corner shop (Au Bon Pain / Tatte) wall, from the storefront line inward
        pts = [(self.u_sf, self.sf_v)] + [tuple(p) for p in abp[1:]]
        self.chain(P + 'w_abp', M['wall_white'], pts, y0, y1, atr_pt, doors=['abp'])
        # colonnade side u 10.6 (Boloco / Anna's door), v 8.5, u 19.2 (restrooms, admin, equip) to the lounge end
        c10 = poly[2][0]; v85 = poly[3][1]; u192 = poly[4][0]
        lv1 = G.room('lounge')['rect'][3]
        self.wall(P + 'w_colo', M['wall_white'], (c10, 0.45), (c10, v85), y0, y1, (8, 4), doors=['boloco'])
        self.wall(P + 'w_v85', M['wall_white'], (c10, v85), (u192, v85), y0, y1, (15, 15), ext1=T_WALL)
        self.wall(P + 'w_u192', M['wall_white'], (u192, v85), (u192, lv1), y0, y1, (15, 20), doors=['restrooms', 'admin', 'equip'], ext1=T_WALL)
        # Wollaston's wall v 29.5 from the wing to u 3.4, then along the polygon to the gate start
        wing_u, v295 = poly[8]
        u34 = poly[7][0]; g0 = poly[6]
        self.wall(P + 'w_woll', M['wall_white'], (wing_u, v295), (u34, v295), y0, y1, (0, 20), doors=['wollaston'])
        self.wall(P + 'w_woll_b', M['wall_white'], (u34, v295), tuple(g0), y0, y1, (8, 25))
        # lounge: u 3.4 (elevator, opening to stair_foot), v 46
        sf = G.room('stair_foot')['rect']
        self.wall(P + 'w_lu34', M['wall_white'], (u34, v295), (u34, lv1), y0, y1, (10, 40), doors=['elev1'],
                  openings=[(sf[2] - v295, sf[3] - v295, y1)], ext1=T_WALL)
        self.wall(P + 'w_l46', M['wall_white'], (u34, lv1), (u192, lv1), y0, y1, (10, 40), ext0=T_WALL, ext1=T_WALL)
        # stair_foot side walls
        for v in (sf[2], sf[3]):
            self.wall(P + 'w_sf', M['wall_white'], (sf[0], v), (sf[1], v), y0, y1, (sf[0] + 0.4, (sf[2] + sf[3]) / 2))

    def checkin(self):
        G, M, K = self.G, self.M, self.K
        a, b = G.L('gate'); L = _dist(a, b); e = _unit(a, b)
        n = max(1, round(L / 0.9))
        for k in range(n + 1):
            s = L * k / n
            c = (a[0] + e[0] * s, a[1] + e[1] * s)
            p0 = (c[0] - e[0] * 0.075, c[1] - e[1] * 0.075); p1 = (c[0] + e[0] * 0.075, c[1] + e[1] * 0.075)
            # post 0.15 x 0.4 across the line, 1.0 high
            q0 = (p0[0] + e[1] * 0.2, p0[1] - e[0] * 0.2); q1 = (p1[0] + e[1] * 0.2, p1[1] - e[0] * 0.2)
            G.useg(self.nm(P + 'gate_post'), M['steel_light'], q0, q1, 0.4, self.f1, self.f1 + 1.0, 1)
            K.col_seg(self.nm('COL_S_gate_post'), q0, q1, self.f1, self.f1 + 1.0, 0.4, 1)
            if k < n:   # glass flap (not a collider)
                f0 = (c[0] + e[0] * 0.08, c[1] + e[1] * 0.08); f1 = (c[0] + e[0] * 0.33, c[1] + e[1] * 0.33)
                G.useg(self.nm(P + 'gate_flap'), M['glass'], (f0[0] + e[1] * 0.01, f0[1] - e[0] * 0.01),
                       (f1[0] + e[1] * 0.01, f1[1] - e[0] * 0.01), 0.02, self.f1 + 0.4, self.f1 + 0.95, 1)
        a, b = G.L('checkin_desk')
        e = _unit(a, b); nrm = (-e[1], e[0])
        a0 = (a[0] - nrm[0] * 0.4, a[1] - nrm[1] * 0.4); b0 = (b[0] - nrm[0] * 0.4, b[1] - nrm[1] * 0.4)
        G.useg(P + 'desk_body', M['wall_white'], a0, b0, 0.8, self.f1, self.f1 + 1.0, 1)
        a1 = (a[0] - e[0] * 0.03 - nrm[0] * 0.43, a[1] - e[1] * 0.03 - nrm[1] * 0.43)
        b1 = (b[0] + e[0] * 0.03 - nrm[0] * 0.43, b[1] + e[1] * 0.03 - nrm[1] * 0.43)
        G.useg(P + 'desk_top', M['wood_light'], a1, b1, 0.86, self.f1 + 1.0, self.f1 + 1.05, 1)
        K.col_seg('COL_S_desk', a0, b0, self.f1, self.f1 + 1.05, 0.8, 1)

    def main_entrance(self):
        G, M, K = self.G, self.M, self.K
        y0 = self.f1
        gv = 1.45
        u0, u1 = 4.75, 8.15                                   # glass door line (brief), jambs 4.6..4.75 / 8.15..8.3
        K.glazing(P + 'main_door', M, [(u0, gv), (u1, gv)], y0, 4.3, module=(u1 - u0) / 4, transoms=(3.0,))
        G.ubox(P + 'main_bulk', M['wall_white'], 4.6, 8.3, 4.3, self.c1, gv, gv + 0.15)
        G.ubox(P + 'main_jamb_w', M['steel_dark'], 4.6, u0, y0, 4.3, gv, self.sf_v + T_WALL)
        G.ubox(P + 'main_jamb_e', M['steel_dark'], u1, 8.3, y0, 4.3, gv, gv + 0.15)
        G.ubox('COL_S_main_jamb_w', None, 4.6, u0, y0, 4.3, gv, self.sf_v + T_WALL)
        G.ubox('COL_S_main_jamb_e', None, u1, 8.3, y0, 4.3, gv, gv + 0.15)
        # exterior reveal gap (lane-A request #21a): ashlar return wall u 8.15..8.3, v 0.45..1.45, 0..4.3
        G.ubox(P + 'main_reveal_e', M['ashlar'], 8.15, 8.3, 0.0, 4.3, 0.45, gv)
        G.ubox('COL_S_main_reveal_e', None, 8.15, 8.3, 0.0, 4.3, 0.45, gv)

    def forsyth(self):
        G, M, K = self.G, self.M, self.K
        pts = G.L('slot_glass') + G.L('sign_glass')[1:]
        d = G.door('forsyth')
        a, b = G.L('slot_glass')
        sc = self.proj(a, b, (d['glass'][0], a[1]))                # door centre u -12.1 on slot_glass
        w = d['opening_w']
        s0, s1 = sc - w / 2, sc + w / 2
        K.glazing(P + 'slot_hi', M, pts, 2.6, self.roof, module=1.2, transoms=(self.c1, self.c2, self.f3 - 0.08, self.c3))
        K.glazing(P + 'slot_lo', M, pts, self.f1, 2.6, module=1.2, skip=[(s0, s1)])
        # door group: 2 glass leaves in a steel frame
        e = _unit(a, b)
        P0 = lambda s: (a[0] + e[0] * s, a[1] + e[1] * s)
        for q0, q1 in ((s0, s0 + 0.08), (s1 - 0.08, s1), (sc - 0.03, sc + 0.03)):
            G.useg(self.nm(P + 'slot_door_f'), M['steel_dark'], P0(q0), P0(q1), 0.14, self.f1, 2.6, 1)
        G.useg(P + 'slot_door_head', M['steel_dark'], P0(s0), P0(s1), 0.14, 2.52, 2.6, 1)
        for q0, q1 in ((s0 + 0.08, sc - 0.03), (sc + 0.03, s1 - 0.08)):
            G.useg(self.nm(P + 'slot_door_g'), M['glass'], P0(q0), P0(q1), 0.03, self.f1 + 0.02, 2.52, 1)
            G.useg(self.nm(P + 'slot_door_bar'), M['steel_light'], P0(q0 + 0.1), P0(q1 - 0.1), 0.06, 1.0, 1.04, 1)
        # COL_: slot + sign glass full height except the door opening below 2.6
        K.col_seg('COL_S_slot_a', P0(0.0), P0(s0), self.f1, self.roof, 0.2, -1)
        K.col_seg('COL_S_slot_b', P0(s1), b, self.f1, self.roof, 0.2, -1)
        K.col_seg('COL_S_slot_c', P0(s0), P0(s1), 2.6, self.roof, 0.2, -1)
        sg = G.L('sign_glass')
        K.col_seg('COL_S_sign_glass', sg[0], sg[1], self.f1, self.roof, 0.2, -1)

    # ------------------------------------------------------------------ F2 / F3
    def upper_slabs(self):
        G, M = self.G, self.M
        for lvl, poly, holes, cor_u0, land_v1, top in (
                ('f2', self.f2poly, self.holes2, -0.46, 33.6, self.f2),
                ('f3', self.f3poly, self.holes3, 0.0, 34.1, self.f3)):
            reg = poly.difference(holes).buffer(0)
            # floor_grey: corridor (u cor_u0..5.0 north of the Huntington strip) + stair landing; rubber_dark elsewhere
            strip_v1 = 6.6
            grey_zone = unary_union([_R(cor_u0, 5.0, strip_v1, 60), _R(-10.056, cor_u0, G.stair('f2f3')['rect'][2], land_v1)])
            grey = reg.intersection(grey_zone); rub = reg.difference(grey_zone)
            self.slab(P + lvl + '_body', M['soffit'], reg, top - self.slab_t, top - 0.05)
            self.slab(P + lvl + '_grey', M['floor_grey'], grey, top - 0.05, top)
            self.slab(P + lvl + '_rub', M['rubber_dark'], rub, top - 0.05, top)
            self.fascia(P + lvl + '_fa', holes, top)
            self.walk_cover('S_' + lvl, reg, top)
            setattr(self, 'reg_' + lvl, reg)

    def upper_walls(self):
        G, M = self.G, self.M
        f2, c2, f3, c3 = self.f2, self.c2, self.f3, self.c3
        sa = G.room('studio_a')['rect']                          # [-10.06, -0.46, 33.6, 47.7]
        wr = G.room('weight_room')['rect']                       # [-10.06, 0, 34.1, 59.07]
        cn = G.room('studio_b')['rect'][3]                       # corridor north end v 59.0
        # F2 studio wall u -0.46 (studio A/B, elevator), the landing wall v 33.6 (ashlar face), corridor north end
        self.wall(P + 'w2_stu', M['wall_white'], (sa[1], sa[2] + T_WALL), (sa[1], cn), f2, c2, (2, 45), doors=['elev2', 'studio_a', 'studio_b'])
        self.wall(P + 'w2_land', M['ashlar'], (sa[0], sa[2]), (sa[1], sa[2]), f2, c2, (-5, 31))
        self.wall(P + 'w2_north', M['wall_white'], (sa[1], cn), (5.0, cn), f2, c2, (2, 50), ext0=T_WALL)
        # F3: v 34.1 wall with the wide weight-room opening (EAP), header above the 13.4 ceiling up to the roof
        op = (-8.9, -2.5)
        self.wall(P + 'w3_wr', M['wall_white'], (wr[0], wr[2]), (wr[1], wr[2]), f3, self.roof, (-5, 31),
                  openings=[(op[0] - wr[0], op[1] - wr[0], c3)])
        self.wall(P + 'w3_north', M['wall_white'], (wr[1], cn), (5.0, cn), f3, c3, (2, 50))
        # elevator elev3 door on the corridor face of the u 0 wall (the wall itself belongs to fitness)
        d = self.idoors['elev3']; v0, v1 = sorted((d['a'][1], d['b'][1])); u = d['a'][0]
        G.ubox(P + 'e3_leaf', M['wall_white'], u, u + 0.03, f3, f3 + 2.34, v0 + 0.06, v1 - 0.06)
        for q0, q1 in ((v0, v0 + 0.06), (v1 - 0.06, v1)):
            G.ubox(self.nm(P + 'e3_fj'), M['steel_dark'], u, u + 0.05, f3, f3 + 2.4, q0, q1)
        G.ubox(P + 'e3_fh', M['steel_dark'], u, u + 0.05, f3 + 2.34, f3 + 2.4, v0, v1)
        # (the wall between the Huntington strip and the gym, v 6.6..6.95, belongs to gym: review-shell r1 #2)
        fp = G.room('f2')['poly']
        ue, vs = fp[1][0], fp[1][1]
        # east end of the strip (f2/f3 poly edge u 42.2)
        self.wall(P + 'w_east', M['wall_white'], (ue, 0.35), (ue, vs), self.c1, self.roof, (20, 3), t=0.12)

    def skins(self):
        G, M, K = self.G, self.M, self.K
        f1, c1, f2, c2, f3, c3, roof = self.f1, self.c1, self.f2, self.c2, self.f3, self.c3, self.roof
        # F2 + F3 glazing along the corner curve and the Huntington face (to u 42.2), transoms at the F3 slab
        run = G.L('corner_ui') + G.L('huntington_ui')[1:]
        K.glazing(P + 'cw', M, run, f2, roof, module=1.5, transoms=(c2, f3 - 0.08))
        for i in range(len(run) - 1):
            a, b = run[i], run[i + 1]; e = _unit(a, b); o = (-e[1] * 0.03, e[0] * 0.03)   # 0.03 inside the glass plane
            G.useg(self.nm(P + 'cw_spandrel'), M['wall_white'], (a[0] + o[0], a[1] + o[1]), (b[0] + o[0], b[1] + o[1]), 0.06, c2, f3, 1)
            K.col_seg(self.nm('COL_S_cw'), run[i], run[i + 1], c1, roof, 0.2, -1)
        # F1: ashlar skin in the nook behind the stone pier (east of the entrance bay) up to the colonnade wall
        colo = G.room('atrium_f1')['poly'][2][0]
        G.ubox(P + 'f1_nook_skin', M['ashlar'], 8.3, colo, f1, c1, 0.35, 0.5)
        # F1 west of the bay: storefront line (exterior glass recessed 1.6): ashlar skin from the shop wall to the bay
        G.ubox(P + 'f1_sf_skin', M['ashlar'], self.u_sf, 4.6, f1, c1, self.sf_v, self.sf_v + T_WALL)
        G.ubox('COL_S_f1_sf_skin', None, self.u_sf, 4.6, f1, c1, self.sf_v, self.sf_v + T_WALL)
        # sign wall beyond the sign glass: ashlar full height
        sg = G.L('sign_glass'); su = G.L('sign_ui')
        self.skin(P + 'sign', M['ashlar'], [sg[1], su[1]], f1, roof, 1, col=(f1, roof))
        # wing face (Forsyth wing, beside the slot): F1 up to Wollaston's wall, F2 beside the landing, F3 to v 34.1
        wu = G.L('wing_ui')
        v295 = G.room('atrium_f1')['poly'][8][1]
        for lvl, v1, y0, y1 in (('1', v295, f1, c1), ('2', G.room('studio_a')['rect'][2], c1, c2),
                                ('3', G.room('weight_room')['rect'][2], c2, roof)):
            a = wu[0]; b = (wu[0][0] + (wu[1][0] - wu[0][0]) * (v1 - wu[0][1]) / (wu[1][1] - wu[0][1]), v1)
            self.skin(P + 'wing' + lvl, M['ashlar'], [a, b], y0, y1, -1, col=(y0, y1))
        # strip east end skin + COL handled by w_east

    def ceilings(self):
        G, M, K = self.G, self.M, self.K
        c1, c2, c3, roof = self.c1, self.c2, self.c3, self.roof
        # F1: the F2 slab body is the soffit; plates only where no F2 slab is above (under the gym / lounge)
        f2_fill = Polygon(self.f2poly.exterior)
        plate1 = self.f1_region.difference(f2_fill)
        self.slab(P + 'c1_plate', M['soffit'], plate1, c1 - 0.04, c1)
        self.lights(P + 'c1_lights', self.f1_region.difference(self.void), c1 - 0.01)
        # F2: the F3 slab body is the soffit; a plate where F2 is not under F3 (corridor strip under the weight room)
        f3_fill = Polygon(self.f3poly.exterior)
        self.slab(P + 'c2_plate', M['soffit'], self.f2poly.difference(f3_fill), c2 - 0.04, c2)
        self.lights(P + 'c2_lights', self.f2poly.difference(unary_union([self.void, self.op23])), c2 - 0.01)
        # F3 ceiling 13.4 except the void + skylight well; the well ceiling at the roof (14.0) with the skylight hole
        well = unary_union([self.void, self.sky.intersection(f3_fill)]).buffer(0)
        self.slab(P + 'c3_plate', M['soffit'], f3_fill.difference(well), c3, c3 + 0.04)
        self.lights(P + 'c3_lights', f3_fill.difference(well), c3 - 0.01)
        self.slab(P + 'c3_well', M['soffit'], self.void.difference(self.sky), roof, roof + 0.05)
        for p in _parts(well):
            K.wall_loop(self.nm(P + 'c3_drop'), M['soffit'], _ring(p.exterior), c3, roof + 0.05, t=0.03, closed=True,
                        side=1 if p.exterior.is_ccw else -1)
        self.lights(P + 'c4_lights', self.void.difference(self.sky.buffer(0.5)), roof - 0.01, grid=4.0)

    def skylight(self):
        G, M, K = self.G, self.M, self.K
        u0, u1, v0, v1 = self.G.void('skylight')['rect']
        r, ylo, yhi = self.roof, self.G.Y('skylight_lo'), self.G.Y('skylight_hi')
        t = 0.15
        G.ubox(P + 'sky_up_s', M['wall_white'], u0 - t, u1 + t, r, ylo, v0 - t, v0)
        G.ubox(P + 'sky_up_n', M['wall_white'], u0 - t, u1 + t, r, yhi, v1, v1 + t)
        bv = K._bv
        # side upstands (trapezoids) at u0 and u1
        verts, faces = [], []
        for uu in (u0 - t, u0, u1, u1 + t):
            k = len(verts)
            verts += [bv(uu, v0, r), bv(uu, v1, r), bv(uu, v1, yhi), bv(uu, v0, ylo)]
            faces.append((k, k + 1, k + 2, k + 3))
        for ua, ub in ((u0 - t, u0), (u1, u1 + t)):     # tops of the side upstands
            k = len(verts)
            verts += [bv(ua, v0, ylo), bv(ub, v0, ylo), bv(ub, v1, yhi), bv(ua, v1, yhi)]
            faces.append((k, k + 1, k + 2, k + 3))
        K._mesh(P + 'sky_sides', M['wall_white'], verts, faces)
        # sloped glass
        K._mesh(P + 'sky_glass', M['glass'], [bv(u0, v0, ylo), bv(u1, v0, ylo), bv(u1, v1, yhi), bv(u0, v1, yhi)], [(0, 1, 2, 3)])
        # mullions every 1.8 m along u (sloped bars, 0.06 wide, 0.1 deep) + a mid rail
        verts, faces = [], []
        def bar(pa, pb, wdir, w=0.06, dpt=0.1):
            k = len(verts)
            (ua, va, ya), (ub, vb, yb) = pa, pb
            for dw in (-w / 2, w / 2):
                for dy in (-dpt, 0.0):
                    verts.append(bv(ua + wdir[0] * dw, va + wdir[1] * dw, ya + dy))
                    verts.append(bv(ub + wdir[0] * dw, vb + wdir[1] * dw, yb + dy))
            # vertices: 0 a(-w,-d) 1 b(-w,-d) 2 a(-w,0) 3 b(-w,0) 4 a(+w,-d) 5 b(+w,-d) 6 a(+w,0) 7 b(+w,0)
            for q in ((0, 1, 3, 2), (4, 6, 7, 5), (2, 3, 7, 6), (0, 4, 5, 1)):
                faces.append(tuple(k + i for i in q))
        n = max(1, round((u1 - u0) / 1.8))
        for i in range(n + 1):
            uu = u0 + (u1 - u0) * i / n
            bar((uu, v0, ylo + 0.01), (uu, v1, yhi + 0.01), (1, 0))
        bar((u0, (v0 + v1) / 2, (ylo + yhi) / 2 + 0.01), (u1, (v0 + v1) / 2, (ylo + yhi) / 2 + 0.01), (0, 1))
        K._mesh(P + 'sky_mullions', M['steel_dark'], verts, faces)

    def columns(self):
        G, M, K = self.G, self.M, self.K
        # the exterior draws these columns 0..4.3 outside the recessed F1 storefront (plan.json levels f2, f3):
        # inside they start at the F2 slab soffit (4.6) and run to the roof
        for i, c in enumerate(G.PLAN['columns_round']):
            (cu, cv), r = c['uv'], c['r']
            K.cyl(f'{P}col_{i}', M['wall_white'], cu, cv, r, self.c1, self.roof, 16)
            G.ubox(f'COL_S_col_{i}', None, cu - r, cu + r, self.c1, self.roof, cv - r, cv + r)
