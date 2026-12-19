"""Marino Center interior, zone GYM (prefix G_): courts, divider curtains, gym walls, suspended 3-lane track, vault.

Review r1 (review-gym.md): no backboards, steel_dark track fascia, ceiling_white vault deck.
Sources (research/interiors/marino-center/zone-gym.md):
  plan.json  rooms gym/track (EAP F2 COURT 3|2|1, EAP F3 WALKING/JOGGING TRACK), courts court3/2/1 (along v, long
             axis along u), inner_doors court3/court2 (F2, closed) + track_door (F3, open, inferred), levels.
  exterior   vault springing 17.2 / crest 19.0 across u, south arch glass above 14.0, north clerestory 13.95..16.05,
             transom 15.6 (src/world/b/westvillage/marino-center.js).
  px1        track colour + white lane lines, wood handrail on dark posts, maple courts, red key, translucent divider
             curtains, white CMU walls, curved light-steel trusses + deck, high-bay lights.
Small local constants only (court markings = NCAA dimensions, rail/door heights, member sizes).
"""
import math

P = 'G'


# ------------------------------------------------------------------ tiny multi-material mesh builder
class MB:
    """Collects boxes/beams/quads in PLAN coords (u, v, y). world=True: vertices go through G.W (final position);
    world=False: local frame (x = +u, y = +v, z = y) for objects placed later as linked duplicates."""

    def __init__(self, G, world=True):
        self.G, self.world = G, world
        self.verts, self.faces, self.fmat, self.mats = [], [], [], []

    def _v(self, u, v, y):
        if self.world:
            x, z = self.G.W(u, v)
            return (x, -z, y)
        return (u, v, y)

    def _mi(self, mat):
        if mat not in self.mats: self.mats.append(mat)
        return self.mats.index(mat)

    def poly(self, mat, pts):
        k = len(self.verts)
        self.verts += [self._v(*p) for p in pts]
        self.faces.append(tuple(range(k, k + len(pts)))); self.fmat.append(self._mi(mat))

    def hexa(self, mat, c):
        """8 corners: c[0..3] bottom loop, c[4..7] top loop (same order)."""
        k = len(self.verts); mi = self._mi(mat)
        self.verts += [self._v(*p) for p in c]
        for f in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
            self.faces.append(tuple(k + i for i in f)); self.fmat.append(mi)

    def beam(self, mat, p, q, w, h=None):
        """square-ish prism from p to q (u, v, y); w = horizontal width, h = the other side."""
        h = h or w
        d = [q[i] - p[i] for i in range(3)]; L = math.sqrt(sum(x * x for x in d))
        if L < 1e-4: return
        d = [x / L for x in d]
        hs = math.hypot(d[0], d[1])
        s = [-d[1] / hs, d[0] / hs, 0.0] if hs > 1e-6 else [1.0, 0.0, 0.0]
        n = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]]
        def at(o, a, b): return tuple(o[i] + s[i] * a + n[i] * b for i in range(3))
        c = [at(p, -w / 2, -h / 2), at(p, w / 2, -h / 2), at(p, w / 2, h / 2), at(p, -w / 2, h / 2)]
        c += [at(q, -w / 2, -h / 2), at(q, w / 2, -h / 2), at(q, w / 2, h / 2), at(q, -w / 2, h / 2)]
        k = len(self.verts); mi = self._mi(mat)
        self.verts += [self._v(*x) for x in c]
        for f in ((0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)):
            self.faces.append(tuple(k + i for i in f)); self.fmat.append(mi)

    def flat(self, mat, u0, u1, v0, v1, y0, y1):
        self.hexa(mat, [(u0, v0, y0), (u1, v0, y0), (u1, v1, y0), (u0, v1, y0),
                        (u0, v0, y1), (u1, v0, y1), (u1, v1, y1), (u0, v1, y1)])

    def disc(self, mat, cu, cv, r, y0, y1, n=12):
        ring = [(cu + r * math.cos(2 * math.pi * i / n), cv + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
        self.poly(mat, [(a, b, y1) for a, b in ring]); self.poly(mat, [(a, b, y0) for a, b in ring[::-1]])
        for i in range(n):
            (a, b), (c, d) = ring[i], ring[(i + 1) % n]
            self.poly(mat, [(a, b, y0), (c, d, y0), (c, d, y1), (a, b, y1)])

    def build(self, name):
        import bpy
        me = bpy.data.meshes.new(name); me.from_pydata(self.verts, [], self.faces); me.update()
        for m in self.mats: me.materials.append(m)
        for poly, mi in zip(me.polygons, self.fmat): poly.material_index = mi
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
        return o


def place(G, src, name, u, v, theta=0.0, sx=1.0):
    """linked duplicate of a local-frame object at plan (u, v), rotated theta (plan CCW from +u), scaled sx along its x."""
    import bpy
    o = src.copy(); o.name = name; bpy.context.collection.objects.link(o)
    x, z = G.W(u, v)
    o.location = (x, -z, 0.0); o.rotation_euler = (0, 0, G.ROT + theta); o.scale = (sx, 1, 1)
    return o


def put(G, o, u, v, theta=0.0, sx=1.0):
    x, z = G.W(u, v)
    o.location = (x, -z, 0.0); o.rotation_euler = (0, 0, G.ROT + theta); o.scale = (sx, 1, 1)
    return o


# ------------------------------------------------------------------ geometry helpers
def lerp(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def build(bk, G, M, K):
    import bpy
    Y = G.Y
    F, TR, SPR, CR = Y('gym_floor'), Y('track'), Y('spring'), Y('crest')    # 5.0, 9.5, 17.2, 19.0
    ROOF = Y('roof')                                                         # 14.0
    gym = G.L('gym')                     # SW, SE, NE, NW (CCW)
    SW, SE, NE, NW = gym
    inner = G.L('track_inner')           # SW, SE, NE, NW
    iSW, iSE, iNE, iNW = inner
    vy = lambda s: SPR + (CR - SPR) * (1 - (2 * s - 1) ** 2)

    def east_u(v, a=SE, b=NE): return a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1])
    def north_v(u, a=NW, b=NE): return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0])
    def ieast_u(v): return east_u(v, iSE, iNE)
    def inorth_v(u): return north_v(u, iNW, iNE)
    def VP(s, t):        # vault parametrisation: s across u (0 west .. 1 east), t along v (0 south .. 1 north)
        return lerp(lerp(SW, SE, s), lerp(NW, NE, s), t)

    doors = {d['id']: d for d in G.PLAN['inner_doors']}
    WU0, WU1 = 5.0, SW[0]                # gym west wall thickness u 5.0..5.35 (zone-common)
    WS = 6.6                             # exterior south arch wall line (v); the south wall is 6.6..6.95
    SK = 0.2                             # inner skin thickness outward of ui (east / north)
    DOOR_H_F2, DOOR_H_TR = 2.4, 2.2

    # ================================================================== 1. court floor + markings
    K.slab(f'{P}_court_floor', M['court_wood'], gym, [], F - 0.4, F)
    # WALK_ safety net (rectangles inside the gym poly)
    n = 6; v0s = [SW[1] + (NW[1] - SW[1]) * i / n for i in range(n + 1)]
    for i in range(n):
        a, b = v0s[i], v0s[i + 1]
        K.walk_rect(f'WALK_{P}_courts_{i}', SW[0], min(east_u(a), east_u(b)), a, b, F)

    # one court (local frame, centre 0,0, long axis x = u), placed 3x as linked duplicates
    CL, CW = 28.7, 15.2
    hl, hw = CL / 2, CW / 2
    lw, ly0, ly1 = 0.05, F + 0.004, F + 0.012
    ym = (ly0 + ly1) / 2
    cb = MB(G, world=False)
    white, red = M['wall_white'], M['court_red']
    def ln(a, b): cb.beam(white, (a[0], a[1], ym), (b[0], b[1], ym), lw, ly1 - ly0)
    def arc(cu, cv, r, f0, f1, n):
        pts = [(cu + r * math.cos(f0 + (f1 - f0) * i / n), cv + r * math.sin(f0 + (f1 - f0) * i / n)) for i in range(n + 1)]
        for i in range(n): ln(pts[i], pts[i + 1])
    for a, b in (((-hl, -hw), (hl, -hw)), ((hl, -hw), (hl, hw)), ((hl, hw), (-hl, hw)), ((-hl, hw), (-hl, -hw)),
                 ((0, -hw), (0, hw))):
        ln(a, b)
    arc(0, 0, 1.83, 0, 2 * math.pi, 24)
    cb.disc(red, 0, 0, 1.83, F, F + 0.006, 24)                  # red centre circle (px1, plain: no lettering)
    KEY_W, KEY_L, BASK, R3, C3 = 3.66, 5.79, 1.575, 6.75, 6.6     # NCAA lane, FT distance, basket, 3-pt arc + corners
    for e in (-1, 1):
        xb, xf = e * hl, e * (hl - KEY_L)
        cb.flat(red, min(xb, xf), max(xb, xf), -KEY_W / 2, KEY_W / 2, F, F + 0.006)   # red key (px1)
        ln((xb, -KEY_W / 2), (xf, -KEY_W / 2)); ln((xb, KEY_W / 2), (xf, KEY_W / 2)); ln((xf, -KEY_W / 2), (xf, KEY_W / 2))
        # free-throw semicircle on the court side of the FT line
        mid = math.pi if e == 1 else 0.0
        arc(xf, 0, 1.83, mid - math.pi / 2, mid + math.pi / 2, 12)
        # 3-point line: corners at |y| = C3, arc r R3 around the basket
        xk = e * (hl - BASK); phi = math.asin(C3 / R3); dx = R3 * math.cos(phi)
        for sgn in (-1, 1):
            ln((xb, sgn * C3), (xk - e * dx, sgn * C3))
        arc(xk, 0, R3, mid - phi, mid + phi, 20)
    court_src = cb.build(f'{P}_court_marks_src')
    for c in G.PLAN['courts']:
        u0, u1, cv0, cv1 = c['rect']
        cvc = (cv0 + cv1) / 2                              # centred in the official court rect (v)
        cuc = (iSW[0] + ieast_u(cvc)) / 2                  # centred between the track's inner edges (u)
        o = court_src if c['id'] == 'court3' else place(G, court_src, f'{P}_court_marks_{c["id"]}', 0, 0)
        if o is court_src: o.name = f'{P}_court_marks_{c["id"]}'
        put(G, o, cuc, cvc)

    # ================================================================== 2. divider curtains (px1)
    for c in G.PLAN['courts']:
        v = c['rect'][2]
        if v <= SW[1] + 0.5: continue                      # only on the court boundaries (24.43, 41.92)
        ua, ub = iSW[0] + 0.3, ieast_u(v) - 0.3
        G.ubox(f'{P}_curtain_{c["id"]}', M['net'], ua, ub, F + 1.0, 14.5, v - 0.01, v + 0.01)
        G.ubox(f'{P}_curtain_band_{c["id"]}', M['machine_black'], ua, ub, F, F + 1.0, v - 0.012, v + 0.012)
        G.ubox(f'{P}_curtain_pipe_{c["id"]}', M['steel_dark'], ua, ub, 14.5, 14.58, v - 0.03, v + 0.03)

    # ================================================================== 3. walls
    wb = MB(G)
    cmu = M['cmu_white']
    # --- west wall u 5.0..5.35, v from the south wall line to the north skin; openings = inner_doors
    vW0, vW1 = WS, NW[1] + SK
    def wall_band(y0, y1, gaps, u0=WU0, u1=WU1):
        cuts = [vW0] + [x for g in sorted(gaps) for x in g] + [vW1]
        for i in range(0, len(cuts), 2):
            if cuts[i + 1] - cuts[i] > 1e-3: wb.flat(cmu, u0, u1, cuts[i], cuts[i + 1], y0, y1)
    g2 = [(doors[k]['a'][1], doors[k]['b'][1]) for k in ('court3', 'court2')]
    g3 = [(doors['track_door']['a'][1], doors['track_door']['b'][1])]
    wall_band(F, F + DOOR_H_F2, g2)
    wall_band(F + DOOR_H_F2, TR, [])
    wall_band(TR, TR + DOOR_H_TR, g3)
    wall_band(TR + DOOR_H_TR, ROOF, [])
    wall_band(ROOF, SPR, [], u0=WU0 + 0.05)                # set back 5 cm: the exterior's own face is on u 5.0 above the roof
    # --- doors in the west wall
    sd = M['steel_dark']
    def frame(va, vb, y0, h):
        wb.flat(sd, WU0 - 0.02, WU1 + 0.02, va, va + 0.06, y0, y0 + h)
        wb.flat(sd, WU0 - 0.02, WU1 + 0.02, vb - 0.06, vb, y0, y0 + h)
        wb.flat(sd, WU0 - 0.02, WU1 + 0.02, va, vb, y0 + h - 0.06, y0 + h)
    for k in ('court3', 'court2'):                         # closed pairs (shell convention: wall_white leaf + steel_dark frame)
        va, vb = doors[k]['a'][1], doors[k]['b'][1]; vm = (va + vb) / 2
        frame(va, vb, F, DOOR_H_F2)
        wb.flat(M['wall_white'], WU0 + 0.04, WU1 - 0.04, va + 0.06, vm - 0.005, F, F + DOOR_H_F2 - 0.06)
        wb.flat(M['wall_white'], WU0 + 0.04, WU1 - 0.04, vm + 0.005, vb - 0.06, F, F + DOOR_H_F2 - 0.06)
        for uu in (WU0 - 0.03, WU1 + 0.01):               # push bars on both faces
            wb.flat(sd, uu, uu + 0.02, va + 0.2, vb - 0.2, F + 1.0, F + 1.06)
    ta, tb = doors['track_door']['a'][1], doors['track_door']['b'][1]
    frame(ta, tb, TR, DOOR_H_TR)                           # open track door (inferred position, plan.json)
    wb.flat(M['floor_grey'], WU0, WU1, ta, tb, TR - 0.4, TR)   # threshold between the F3 corridor and the track
    # --- south wall v 6.6..6.95 below the roof (partition to the Huntington strip), glazed arch end above 14.0
    wb.flat(cmu, WU0, SE[0] + SK, WS, SW[1], F, ROOF)
    NS = 24
    for i in range(NS):
        s0, s1 = i / NS, (i + 1) / NS
        a, b = lerp(SW, SE, s0), lerp(SW, SE, s1)
        wb.poly(M['glass'], [(a[0], a[1], ROOF), (b[0], b[1], ROOF), (b[0], b[1], vy(s1)), (a[0], a[1], vy(s0))])
    span_s = SE[0] - SW[0]
    uu = SW[0] + 1.5
    while uu < SE[0] - 0.4:                                # mullions every 1.5 m (exterior arch clerestory module)
        s = (uu - SW[0]) / span_s
        wb.beam(sd, (uu, SW[1] - 0.04, ROOF), (uu, SW[1] - 0.04, vy(s) - 0.05), 0.06, 0.1)
        uu += 1.5
    wb.flat(sd, SW[0], SE[0], SW[1] - 0.1, SW[1] + 0.02, 15.6, 15.66)     # transom (exterior 15.6)
    wb.flat(M['steel_light'], SW[0], SE[0], SW[1] - 0.05, SW[1] + 0.1, ROOF, ROOF + 0.1)   # sill
    for i in range(NS):                                    # head fascia along the arch
        s0, s1 = i / NS, (i + 1) / NS
        a, b = lerp(SW, SE, s0), lerp(SW, SE, s1)
        wb.poly(M['wall_white'], [(a[0], a[1] + 0.01, vy(s0) - 0.3), (b[0], b[1] + 0.01, vy(s1) - 0.3),
                                  (b[0], b[1] + 0.01, vy(s1)), (a[0], a[1] + 0.01, vy(s0))])
    wb.build(f'{P}_walls_w_s')

    # --- east wall: cmu skin on ui (outward 0.2) to the springing
    G.useg(f'{P}_wall_e', cmu, SE, NE, SK, F, SPR, side=-1)
    # --- north wall: cmu to 13.95, clerestory 13.95..16.05 (exterior facade 2), cmu to 17.2, gable to the vault
    G.useg(f'{P}_wall_n_lo', cmu, NE, NW, SK, F, 13.95, side=-1)
    K.glazing(f'{P}_nclere', M, [NW, NE], 13.95, 16.05, module=1.5)
    G.useg(f'{P}_wall_n_hi', cmu, NE, NW, SK, 16.05, SPR, side=-1)
    nb = MB(G)
    for i in range(NS):
        s0, s1 = i / NS, (i + 1) / NS
        a, b = lerp(NW, NE, s0), lerp(NW, NE, s1)
        nb.poly(cmu, [(a[0], a[1], SPR), (b[0], b[1], SPR), (b[0], b[1], vy(s1)), (a[0], a[1], vy(s0))])
    nb.build(f'{P}_wall_n_gable')
    # --- springing ledges on the long walls (steel_light)
    G.useg(f'{P}_ledge_w', M['steel_light'], NW, SW, 0.25, SPR - 0.2, SPR, side=1)
    G.useg(f'{P}_ledge_e', M['steel_light'], SE, NE, 0.25, SPR - 0.2, SPR, side=1)

    # ================================================================== 4. track (y 9.5)
    K.slab(f'{P}_track_slab', M['wall_white'], gym, [inner], TR - 0.4, TR - 0.02)   # white underside
    K.slab(f'{P}_track_top', M['track'], gym, [inner], TR - 0.02, TR)
    K.wall_loop(f'{P}_track_fascia', M['steel_dark'], inner, TR - 0.4, TR, t=0.02, closed=True)   # dark edge band (px1, review r1 #2)
    for k, d in enumerate((3.2 / 3, 6.4 / 3)):          # 3 lanes: 2 white divider lines 0.05 wide
        K.slab(f'{P}_track_line_{k}', M['wall_white'], G.inset_uv(inner, d + 0.025), [G.inset_uv(inner, d - 0.025)], TR, TR + 0.004)
    # WALK_ rects (rectangles only, never over the courts void; corners overlap, no gaps)
    K.walk_rect(f'WALK_{P}_track_s', SW[0], max(SE[0], east_u(iSW[1])), SW[1], iSW[1], TR)
    K.walk_rect(f'WALK_{P}_track_w', SW[0], iSW[0], SW[1], NW[1] + 0.12, TR)
    nseg = 6
    for i in range(nseg):                                 # north strip, u 8.55..inner NE corner
        ua = iNW[0] + (iNE[0] - iNW[0]) * i / nseg; ub = iNW[0] + (iNE[0] - iNW[0]) * (i + 1) / nseg
        K.walk_rect(f'WALK_{P}_track_n_{i}', ua, ub, max(inorth_v(ua), inorth_v(ub)), max(north_v(ua), north_v(ub)), TR)
    for i in range(nseg):                                 # east strip, v 10.15..inner NE corner
        va = iSE[1] + (iNE[1] - iSE[1]) * i / nseg; vb = iSE[1] + (iNE[1] - iSE[1]) * (i + 1) / nseg
        K.walk_rect(f'WALK_{P}_track_e_{i}', max(ieast_u(va), ieast_u(vb)), max(east_u(va), east_u(vb)), va, vb, TR)
    K.walk_rect(f'WALK_{P}_track_ne', iNE[0], max(NE[0], east_u(iNE[1])), iNE[1], NE[1], TR)
    K.walk_rect(f'WALK_{P}_trackdoor', 4.9, 5.45, ta, tb, TR)              # brief item 6
    # guard on the inner edge: wood rail on dark posts with cables (px1), COL_ included
    K.cable_rail(f'{P}_rail', M, inner + [inner[0]], TR)
    # brackets under the track to the walls (~6 m), one local-frame bracket as linked duplicates
    bb = MB(G, world=False)
    bb.beam(sd, (0.04, 0, TR - 1.2), (0.04, 0, TR - 0.4), 0.08)
    bb.beam(sd, (0.04, 0, TR - 1.2), (1.7, 0, TR - 0.42), 0.06)
    br_src = None; nbk = 0
    for i in range(4):
        a, b = gym[i], gym[(i + 1) % 4]
        L = math.hypot(b[0] - a[0], b[1] - a[1]); eu, ev = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        th = math.atan2(eu, -ev)                           # inward normal (-ev, eu)
        m = max(1, round(L / 6.0))
        for k in range(m):
            t = (k + 0.5) * L / m; pu, pv = a[0] + eu * t, a[1] + ev * t
            if i == 3 and ta - 0.8 < pv < tb + 0.8: continue
            if br_src is None:
                br_src = put(G, bb.build(f'{P}_bracket_0'), pu, pv, th)
            else:
                place(G, br_src, f'{P}_bracket_{nbk}', pu, pv, th)
            nbk += 1

    # ================================================================== 5. vault: deck, purlins, trusses, lights
    db = MB(G)
    for i in range(NS):
        s0, s1 = i / NS, (i + 1) / NS
        a0, b0, a1, b1 = VP(s0, 0), VP(s1, 0), VP(s0, 1), VP(s1, 1)
        db.poly(M['ceiling_white'], [(a0[0], a0[1], vy(s0) - 0.06), (a1[0], a1[1], vy(s0) - 0.06),
                                   (b1[0], b1[1], vy(s1) - 0.06), (b0[0], b0[1], vy(s1) - 0.06)])
    for k in range(1, 8):
        s = k / 8; a, b = VP(s, 0), VP(s, 1)
        db.beam(M['steel_light'], (a[0], a[1] + 0.05, vy(s) - 0.16), (b[0], b[1] - 0.05, vy(s) - 0.16), 0.1, 0.18)
    db.build(f'{P}_vault')
    # one truss in a local frame of reference span LREF along x (scaled per position)
    LREF = 36.0; DEP = 1.2; NT = 16
    tb_ = MB(G, world=False); stl = M['steel_light']
    top = [(LREF * i / NT, 0, vy(i / NT) - 0.2) for i in range(NT + 1)]
    bot = [(LREF * i / NT, 0, vy(i / NT) - 0.2 - DEP) for i in range(NT + 1)]
    for i in range(NT): tb_.beam(stl, top[i], top[i + 1], 0.16)
    for i in range(1, NT - 1): tb_.beam(stl, bot[i], bot[i + 1], 0.14)
    for i in range(1, NT): tb_.beam(stl, top[i], bot[i], 0.07)
    for i in range(NT):
        if i == 0: tb_.beam(stl, top[0], bot[1], 0.09)
        elif i == NT - 1: tb_.beam(stl, top[NT], bot[NT - 1], 0.09)
        elif i % 2: tb_.beam(stl, top[i], bot[i + 1], 0.07)
        else: tb_.beam(stl, bot[i], top[i + 1], 0.07)
    tr_src = tb_.build(f'{P}_truss_1')
    NTR = 9
    for k in range(1, NTR):
        t = k / NTR; a, b = VP(0, t), VP(1, t)
        span = math.hypot(b[0] - a[0], b[1] - a[1]); th = math.atan2(b[1] - a[1], b[0] - a[0])
        if k == 1: put(G, tr_src, a[0], a[1], th, span / LREF)
        else: place(G, tr_src, f'{P}_truss_{k}', a[0], a[1], th, span / LREF)
    # high-bay lamps: 2 rows (s 1/3, 2/3) in the 7 inner bays = 14 lamps (brief: 10-16, r 0.35, ~15.5)
    lb = MB(G, world=False)
    lb.disc(M['light'], 0, 0, 0.35, 15.42, 15.5, 12)
    lb.disc(sd, 0, 0, 0.38, 15.5, 15.75, 12)
    lb.beam(sd, (0, 0, 15.75), (0, 0, vy(1 / 3) - 0.06), 0.03)
    lamp_src = None; nl = 0
    for k in range(1, NTR - 1):
        t = (k + 0.5) / NTR
        for s in (1 / 3, 2 / 3):
            pu, pv = VP(s, t)
            if lamp_src is None: lamp_src = put(G, lb.build(f'{P}_lamp_0'), pu, pv)
            else: place(G, lamp_src, f'{P}_lamp_{nl}', pu, pv)
            nl += 1

    # 6. backboards: none (review r1 #1: px1 shows no backboard at either court end, none hanging or folded)

    # ================================================================== 7. colliders
    # gym walls at track level (except the open track door) and at F2 (the F2 corridor / Huntington strip side)
    for y0, y1 in ((F, F + 2.5), (TR, TR + 2.0)):
        K.col_seg(f'COL_{P}_wall_s_{y0:.0f}', SW, SE, y0, y1, 0.35, side=-1)
        K.col_seg(f'COL_{P}_wall_e_{y0:.0f}', SE, NE, y0, y1, 0.3, side=-1)
        K.col_seg(f'COL_{P}_wall_n_{y0:.0f}', NE, NW, y0, y1, 0.3, side=-1)
    K.col_seg(f'COL_{P}_wall_w_f2', NW, SW, F, F + 2.5, 0.35, side=-1)
    K.col_seg(f'COL_{P}_wall_w_tr_a', (SW[0], tb), NW, TR, TR + 2.0, 0.35, side=1)
    K.col_seg(f'COL_{P}_wall_w_tr_b', SW, (SW[0], ta), TR, TR + 2.0, 0.35, side=1)
    # door jambs of the track door
    K.col_seg(f'COL_{P}_trackdoor_ja', (WU0, ta), (WU1, ta), TR, TR + 2.0, 0.06, side=-1)
    K.col_seg(f'COL_{P}_trackdoor_jb', (WU0, tb), (WU1, tb), TR, TR + 2.0, 0.06, side=1)
