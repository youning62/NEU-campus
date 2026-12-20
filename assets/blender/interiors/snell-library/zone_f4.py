"""Zone F4: Snell Library 4th floor (floor 13.4, ceiling 17.6; renovated 2023). Owner: F4 specialist, reviewer: Snell lead.
Partitions/pods/cores come from research/interiors/snell-library/plan_f4.json (official NEU map traced in plan pixels),
transformed with G.w('F4', ...). Perimeter = exterior shell (G.envelope) with the exterior's F4 window openings.
The F4 map also covers the NE, NW and SW wings, but the exterior wings top out at 15.6-16.0 m (roof deck 14.7-15.1 m), so
those parts are cut out of the F4 usable area and closed by solid walls on the MAIN party lines (see f4-notes.md).
Furniture is zone FU. Main Stairwell 1 is zone VC (we only leave its hole in slab/WALK/ceiling).
Env: SNELL_F4_NOCEIL=1 hides the F4 ceiling, baffles, lights and pod lids (top-down overlay checks only).
"""
import json, math, os
import kit as K
from shapely.geometry import Polygon, LineString, Point
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

F = 'F4'
POD_H = 3.0          # pod / booth wall height (glass boxes with a lid; the exposed ceiling continues above)
BAFFLE = (17.0, 17.35)   # suspended acoustic slat baffles (photo 4th-Floor-1): bottom/top
STRIP_Y = 16.9           # linear LED strips hang just below the baffles


def _mat(M, key, fallback):
    """Use a palette key if the lead has added it, otherwise a stand-in (see requests in f4-notes.md)."""
    return M.get(key) if key in M.PALETTE else M.get(fallback)


def build(bk, G, M):
    root = G.ROOT
    tr = json.load(open(os.path.join(root, 'research/interiors/snell-library/plan_f4.json')))['trace']
    y0, yc = G.Y[F], G.CEIL[F]                   # 13.4 .. 17.6
    P = lambda pts: G.poly(F, pts)
    U, N, ROT = G.U, G.N, G.ROT
    noceil = bool(os.environ.get('SNELL_F4_NOCEIL'))

    m_wall, m_core, m_glass, m_frame = M.get('wall'), M.get('core'), M.get('glass'), M.get('frame')
    m_carpet = _mat(M, 'floor_carpet_blue', 'floor_carpet')   # blue-grey loop carpet (photos 4th-Floor-1/3)
    m_felt = _mat(M, 'felt_mauve', 'wall')           # pod back wall: mauve felt (Group-Study-Room-1)
    m_baffle = _mat(M, 'baffle', 'core')                    # grey-brown felt slat baffles

    # ---------------- usable area: envelope minus the low exterior wings ----------------
    wings = unary_union([Polygon(G.FOOT[k]).buffer(0) for k in ('NE_WING', 'NW_WING', 'SW_WING')]).buffer(G.INSET, join_style=2)
    env = G.envelope(F).difference(wings)
    if env.geom_type == 'MultiPolygon':
        env = max(env.geoms, key=lambda g: g.area)
    env = orient(env.simplify(0.03), 1)
    holes = unary_union(G.holes(F)) if G.holes(F) else Polygon()
    floor_area = env.difference(holes).buffer(0)

    # ---------------- floor slab, walkables, ceiling ----------------
    K.slab_shape('F4_floor_', m_carpet, floor_area, y0 - G.SLAB, y0)
    K.walk_tiles('F4_', floor_area, y0, U, N)
    if not noceil:
        K.slab_shape('F4_ceiling_', M.get('ceiling'), env.difference(holes.buffer(0.05)).buffer(0), yc, yc + 0.12)

    # ---------------- perimeter: exterior shell inside face with the F4 windows (14.8-16.1, slots, clerestory) ----------------
    c = list(env.exterior.coords)
    for a, b in zip(c, c[1:]):
        if math.hypot(b[0] - a[0], b[1] - a[1]) < 0.05: continue
        wins = G.windows_for_edge(a, b, y0, yc)
        K.window_wall('F4_', m_wall, M.get('window'), a, b, y0 - 0.1, yc + 0.1, wins, t=0.2, off=-0.1)
        for (s0, s1, wy0, wy1) in wins:      # deep white sill (photo 4th-Floor-3) on punched windows
            if wy0 > y0 + 0.3 and s1 - s0 < 3.0:
                K.seg_box(K.uid('F4_sill_'), m_wall, K.along(a, b, s0 - 0.05), K.along(a, b, s1 + 0.05), wy0 - 0.04, wy0, 0.3, off=0.05)
    # dark baseboard along the perimeter (photo 4th-Floor-3)
    for a, b in zip(c, c[1:]):
        if math.hypot(b[0] - a[0], b[1] - a[1]) > 0.3:
            K.seg_box(K.uid('F4_base_'), m_frame, a, b, y0, y0 + 0.1, 0.02, off=0.011)

    inner = env.buffer(-0.05).difference(holes.buffer(0.05))   # nothing of F4 enters the stair-1 shaft (VC owns it)

    def clip_line(a, b, ext=(0, 0)):
        """Extend a->b by up to 1 m at flagged ends, clip to the usable area. Returns list of (a, b) pieces."""
        L = math.hypot(b[0] - a[0], b[1] - a[1]); ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        a2 = (a[0] - ux * ext[0], a[1] - uz * ext[0]); b2 = (b[0] + ux * ext[1], b[1] + uz * ext[1])
        g = LineString([a2, b2]).intersection(inner)
        out = []
        for s in getattr(g, 'geoms', [g]):
            if s.is_empty or s.geom_type != 'LineString' or s.length < 0.1: continue
            cc = list(s.coords); out.append((cc[0], cc[-1]))
        return out

    # ---------------- free partitions (Silent Study 490) ----------------
    for wd in tr['walls']:
        pts = P(wd['pts']); ext = wd.get('ext', [0, 0])
        for i in range(len(pts) - 1):
            e = (1.0 if (i == 0 and ext[0]) else 0, 1.0 if (i == len(pts) - 2 and ext[1]) else 0)
            for a, b in clip_line(pts[i], pts[i + 1], e):
                if wd['kind'] == 'glass': _glass(M, a, b, y0, yc, [], col=True)
                else: K.wall('F4_p_', m_wall, [a, b], y0, yc, t=0.15)

    # ---------------- solid cores / shafts ----------------
    solids = []
    for s in tr['solids']:
        shp = Polygon(P(s['poly'])).buffer(0).intersection(inner)
        if shp.geom_type != 'Polygon': shp = max(getattr(shp, 'geoms', []), key=lambda g: g.area, default=Polygon())
        if shp.is_empty or shp.area < 0.2: continue
        shp = orient(shp, 1); solids.append(shp)
        mat = m_core if s['mat'] == 'core' else m_wall
        _slab_poly(f"F4_solid_{s['id']}", mat, shp, y0, yc)
        cc = list(shp.exterior.coords)
        for a, b in zip(cc, cc[1:]):
            K.seg_box(K.uid('F4_scol_'), None, a, b, y0, yc, 0.2, col=True)
        for (pt, out) in s.get('doors', []):          # visual door leaves (restrooms, lactation), closed
            q = G.w(F, pt); q2 = G.w(F, (pt[0] + out[0] * 10, pt[1] + out[1] * 10))
            nx, nz = q2[0] - q[0], q2[1] - q[1]; L = math.hypot(nx, nz); nx, nz = nx / L, nz / L
            tx, tz = -nz, nx
            a, b = (q[0] - tx * 0.45 + nx * 0.03, q[1] - tz * 0.45 + nz * 0.03), (q[0] + tx * 0.45 + nx * 0.03, q[1] + tz * 0.45 + nz * 0.03)
            K.seg_box(K.uid('F4_door_'), m_frame, a, b, y0, y0 + 2.15, 0.04)
            K.seg_box(K.uid('F4_dsg_'), M.get('sign'), K.along(a, b, 0.97), K.along(a, b, 1.17), y0 + 1.45, y0 + 1.65, 0.05)

    # ---------------- emergency stair enclosures 2/3/4 (VC hangs the door leaves on the faces in plan_vc.json) ----------------
    for s in tr['stairs']:
        shp = orient(Polygon(P(s['poly'])).buffer(0).intersection(inner), 1)
        if shp.is_empty: continue
        solids.append(shp)
        cc = list(shp.exterior.coords)
        for a, b in zip(cc, cc[1:]):
            if math.hypot(b[0] - a[0], b[1] - a[1]) > 0.1:
                K.wall('F4_st_', m_wall, [a, b], y0, yc, t=0.2)
        if not noceil: _slab_poly(f"F4_stlid_{s['id']}", m_wall, shp, yc - 0.02, yc)

    # ---------------- glass group-study pods and booths ----------------
    pods = []
    for r in tr['pods']:
        pts = P(r['poly']); n = len(pts); gi = r['glass']
        top = y0 + (2.6 if r.get('booth') else POD_H)
        shp = orient(Polygon(pts).buffer(0), 1); pods.append(shp)
        for i in range(n):
            a, b = pts[i], pts[(i + 1) % n]
            L = math.hypot(b[0] - a[0], b[1] - a[1])
            if L < 0.1: continue
            if i == gi:
                gaps = []
                for d in r['doors']:
                    q = G.w(F, d)
                    s = ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / L
                    s = min(max(s, 0.65), L - 0.65); gaps.append((s - 0.55, s + 0.55))   # 1.1 m: player radius 0.35 needs > 0.7 m
                _glass(M, a, b, y0, top, gaps, col=True)
            else:
                K.wall('F4_pw_', m_wall, [a, b], y0, top, t=0.12)
                if i == r.get('back'):   # mauve felt lining on the INSIDE face of the back wall only (photo Group-Study-Room-1)
                    cx0, cz0 = sum(p[0] for p in pts) / n, sum(p[1] for p in pts) / n
                    nx0, nz0 = -(b[1] - a[1]) / L, (b[0] - a[0]) / L
                    sg0 = 1 if (cx0 - a[0]) * nx0 + (cz0 - a[1]) * nz0 > 0 else -1
                    K.seg_box(K.uid('F4_felt_'), m_felt, K.along(a, b, 0.07), K.along(a, b, L - 0.07), y0 + 0.02, top - 0.05, 0.02, off=sg0 * 0.07)
                if i == r.get('back') and not r.get('booth') and L > 2.2:   # wall TV (photo Group-Study-Room-1)
                    cx, cz = sum(p[0] for p in pts) / n, sum(p[1] for p in pts) / n
                    nx, nz = -(b[1] - a[1]) / L, (b[0] - a[0]) / L
                    sg = 1 if (cx - a[0]) * nx + (cz - a[1]) * nz > 0 else -1
                    cuts = [0.0, L]   # one TV per room: split the back wall where the dividers meet it
                    for (dp, dq) in r.get('dividers', []):
                        for e in P([dp, dq]):
                            se = ((e[0] - a[0]) * (b[0] - a[0]) + (e[1] - a[1]) * (b[1] - a[1])) / L
                            if 0.3 < se < L - 0.3 and abs((e[0] - a[0]) * nx + (e[1] - a[1]) * nz) < 0.5: cuts.append(se)
                    cuts.sort()
                    for s0, s1 in zip(cuts, cuts[1:]):
                        if s1 - s0 < 2.0: continue
                        m = (s0 + s1) / 2
                        K.seg_box(K.uid('F4_tv_'), M.get('black'), K.along(a, b, m - 0.7), K.along(a, b, m + 0.7), y0 + 1.1, y0 + 1.9, 0.05, off=sg * 0.1)
        for (p, q) in r.get('dividers', []):
            K.wall('F4_pd_', m_wall, P([p, q]), y0, top, t=0.1)
        if not noceil:   # pod lid + one light panel inside
            _slab_poly(K.uid('F4_podlid_'), M.get('ceiling_lt'), shp, top, top + 0.08)
            cx, cz = shp.centroid.x, shp.centroid.y
            _box_rot('F4_podlt_', M.get('light'), cx, cz, 0.6, 0.6, top - 0.03, top, ROT)
    pods_u = unary_union(pods)

    # ---------------- floor: teal carpet band (photo 4th-Floor-1) around the lounge under the ring light ----------------
    for rl in tr.get('ring_lights', []):
        cx, cz = G.w(F, rl['c'])
        band = _ellipse(cx, cz, 7.5, 5.2).difference(_ellipse(cx, cz, 6.3, 4.1)).intersection(env.buffer(-0.3))
        band = band.difference(pods_u.buffer(0.1)).difference(unary_union(solids).buffer(0.1) if solids else Polygon())
        for j, g in enumerate(_split_simple(band)):
            _slab_poly(K.uid('F4_band_'), M.get('fab_teal'), g, y0, y0 + 0.006)

    if noceil: return

    # ---------------- ceiling: suspended slat baffles along U, every 0.5 m, clear of cores ----------------
    blocked = unary_union(solids + [holes]).buffer(0.15)
    area = env.buffer(-0.25).difference(blocked)
    rings = unary_union([Point(G.w(F, rl['c'])).buffer(rl['r_m'] + 0.65) for rl in tr.get('ring_lights', [])]) if tr.get('ring_lights') else Polygon()
    area = area.difference(rings)
    # baffles only over the lounge zone of photo 4th-Floor-1 (radius ~14 m around the ring); photos 4th-Floor-5 / -3 show the bare
    # black deck with linear fixtures elsewhere
    if tr.get('ring_lights'):
        area = area.intersection(unary_union([Point(G.w(F, rl['c'])).buffer(14.0) for rl in tr['ring_lights']]))
    # white perimeter bulkhead (photos 4th-Floor-3/-5): 0.6 m deep, 16.9 m up to the deck, not over clerestory windows
    for a, b in zip(c, c[1:]):
        if math.hypot(b[0] - a[0], b[1] - a[1]) < 0.3: continue
        if any(wy1 > 16.95 for (_, _, _, wy1) in G.windows_for_edge(a, b, y0, yc)): continue
        K.seg_box(K.uid('F4_soffit_'), m_wall, a, b, 16.9, yc, 0.6, off=0.3)
    ns = [p[0] * N[0] + p[1] * N[1] for p in env.exterior.coords]
    us = [p[0] * U[0] + p[1] * U[1] for p in env.exterior.coords]
    nn = min(ns) + 0.3
    while nn < max(ns):
        a = (U[0] * (min(us) - 1) + N[0] * nn, U[1] * (min(us) - 1) + N[1] * nn)
        b = (U[0] * (max(us) + 1) + N[0] * nn, U[1] * (max(us) + 1) + N[1] * nn)
        g = LineString([a, b]).intersection(area)
        for s in getattr(g, 'geoms', [g]):
            if s.is_empty or s.geom_type != 'LineString' or s.length < 0.4: continue
            cc = list(s.coords)
            K.seg_box(K.uid('F4_baf_'), m_baffle, cc[0], cc[-1], BAFFLE[0], BAFFLE[1], 0.05)
        nn += 0.5
    # hangers are omitted (too small to read)

    # ---------------- linear LED strips (photos: long strips across the open floor), 3.2 m pitch along N ----------------
    strip_area = env.buffer(-0.8).difference(blocked).difference(rings).difference(pods_u.buffer(0.3))
    nn = min(ns) + 1.6
    k = 0
    while nn < max(ns):
        a = (U[0] * (min(us) - 1) + N[0] * nn, U[1] * (min(us) - 1) + N[1] * nn)
        b = (U[0] * (max(us) + 1) + N[0] * nn, U[1] * (max(us) + 1) + N[1] * nn)
        g = LineString([a, b]).intersection(strip_area)
        for s in getattr(g, 'geoms', [g]):
            if s.is_empty or s.geom_type != 'LineString' or s.length < 1.2: continue
            cc = list(s.coords)
            K.seg_box(K.uid('F4_led_'), M.get('light'), cc[0], cc[-1], STRIP_Y, STRIP_Y + 0.05, 0.08)
            K.seg_box(K.uid('F4_ledh_'), m_frame, cc[0], cc[-1], STRIP_Y + 0.05, BAFFLE[0], 0.01)   # suspension (thin line)
        nn += 3.2; k += 1

    # ---------------- circular ring light (photo 4th-Floor-1): white disc with a recessed cove + LED ring ----------------
    for rl in tr.get('ring_lights', []):
        cx, cz = G.w(F, rl['c']); r = rl['r_m']
        _annulus('F4_ringdisc', M.get('desk_white'), cx, cz, r - 1.3, r + 0.6, 16.55, 16.7, 48)
        _annulus('F4_ringled', M.get('light'), cx, cz, r - 0.12, r + 0.12, 16.53, 16.55, 48)
        _annulus('F4_ringcove', M.get('desk_white'), cx, cz, r - 1.35, r - 1.25, 16.7, 17.3, 48)
        _annulus('F4_ringcap', M.get('light'), cx, cz, 0.0, r - 1.3, 17.28, 17.3, 32)   # glowing cove ceiling


# ---------------------------------------------------------------- helpers ----------------------------------------------------------------
def _slab_poly(name, mat, shp, ya, yb):
    shp = orient(shp, 1)
    pts = list(shp.exterior.coords)
    if shp.interiors:   # prism() takes a simple polygon: split polygons with holes
        for j, g in enumerate(_split_simple(shp)):
            _slab_poly(f'{name}_{j}', mat, g, ya, yb)
        return None
    return K.slab(name, mat, pts, ya, yb)


def _split_simple(shp):
    """Split a (Multi)Polygon into hole-free polygons (cut through each hole's centroid along x)."""
    from shapely.geometry import box as sbox
    out = []
    for g in getattr(shp, 'geoms', [shp]):
        if g.is_empty or g.geom_type != 'Polygon' or g.area < 0.05: continue
        if not g.interiors:
            out.append(g); continue
        cx = g.interiors[0].centroid.x
        x0, z0, x1, z1 = g.bounds
        for half in (sbox(x0 - 1, z0 - 1, cx, z1 + 1), sbox(cx, z0 - 1, x1 + 1, z1 + 1)):
            out += _split_simple(g.intersection(half))
    return out


def _ellipse(cx, cz, ru, rn, seg=48):
    from shapely.geometry import Polygon as Pg
    import georef as G
    pts = []
    for k in range(seg):
        t = 2 * math.pi * k / seg
        u, n = ru * math.cos(t), rn * math.sin(t)
        pts.append((cx + G.U[0] * u + G.N[0] * n, cz + G.U[1] * u + G.N[1] * n))
    return Pg(pts)


def _annulus(name, mat, cx, cz, r0, r1, ya, yb, seg=48):
    """Flat ring (r0..r1) between ya and yb, built directly as a mesh (r0 = 0 -> disc)."""
    import bpy, bmesh
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    ang = [2 * math.pi * k / seg for k in range(seg)]
    if r0 <= 0:
        bot = [bm.verts.new((cx + r1 * math.cos(t), -(cz + r1 * math.sin(t)), ya)) for t in ang]
        top = [bm.verts.new((cx + r1 * math.cos(t), -(cz + r1 * math.sin(t)), yb)) for t in ang]
        bm.faces.new(bot[::-1]); bm.faces.new(top)
        for i in range(seg):
            j = (i + 1) % seg; bm.faces.new((bot[i], bot[j], top[j], top[i]))
    else:
        V = {}
        for key, r, y in (('ob', r1, ya), ('ot', r1, yb), ('ib', r0, ya), ('it', r0, yb)):
            V[key] = [bm.verts.new((cx + r * math.cos(t), -(cz + r * math.sin(t)), y)) for t in ang]
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((V['ob'][i], V['ob'][j], V['ot'][j], V['ot'][i]))
            bm.faces.new((V['it'][i], V['it'][j], V['ib'][j], V['ib'][i]))
            bm.faces.new((V['ot'][i], V['ot'][j], V['it'][j], V['it'][i]))
            bm.faces.new((V['ib'][i], V['ib'][j], V['ob'][j], V['ob'][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(K.uid(name + '_'), me); bpy.context.collection.objects.link(o)
    if mat is not None: me.materials.append(mat)
    return o


def _glass(M, a, b, y0, y1, gaps, col=True):
    """Glass partition a->b (to y1) with dark frame (sill, head, mullions every ~1.2 m) and door openings `gaps` [(s0,s1)].
    Doors: open 0.95 m, framed, with a transom panel above 2.2 m."""
    L = math.hypot(b[0] - a[0], b[1] - a[1])
    fr = M.get('frame')
    s = 0.0
    pieces = []
    for (g0, g1) in sorted(gaps) + [(L, L)]:
        g0, g1 = max(0.0, g0), min(L, g1)
        if g0 - s > 0.05: pieces.append((s, g0))
        s = max(s, g1)
    for (s0, s1) in pieces:
        pa, pb = K.along(a, b, s0), K.along(a, b, s1)
        K.seg_box(K.uid('F4_gl_'), M.get('glass'), pa, pb, y0 + 0.05, y1 - 0.05, 0.02)
        if col: K.seg_box(K.uid('F4_glc_'), None, pa, pb, y0, y1, 0.15, col=True)
        nm = max(1, round((s1 - s0) / 1.2))
        for k in range(nm + 1):
            sm = s0 + (s1 - s0) * k / nm
            K.seg_box(K.uid('F4_glm_'), fr, K.along(a, b, max(0, sm - 0.03)), K.along(a, b, min(L, sm + 0.03)), y0, y1, 0.06)
        K.seg_box(K.uid('F4_gls_'), fr, pa, pb, y0, y0 + 0.05, 0.06)
        K.seg_box(K.uid('F4_glh_'), fr, pa, pb, y1 - 0.05, y1, 0.06)
    for (g0, g1) in gaps:
        g0, g1 = max(0.0, g0), min(L, g1)
        if g1 - g0 < 0.1: continue
        pa, pb = K.along(a, b, g0), K.along(a, b, g1)
        if y1 - y0 > 2.3:
            K.seg_box(K.uid('F4_gtr_'), M.get('glass'), pa, pb, y0 + 2.25, y1 - 0.05, 0.02)
            K.seg_box(K.uid('F4_gdh_'), fr, pa, pb, y0 + 2.2, y0 + 2.25, 0.08)
            K.seg_box(K.uid('F4_gdh_'), fr, pa, pb, y1 - 0.05, y1, 0.06)
        for sm in (g0, g1):
            K.seg_box(K.uid('F4_gdp_'), fr, K.along(a, b, max(0, sm - 0.04)), K.along(a, b, min(L, sm + 0.04)), y0, y1, 0.08)


def _box_rot(prefix, mat, x, z, lu, ln, ya, yb, rot, col=False):
    o = K.box(K.uid(prefix), mat, x - lu / 2, x + lu / 2, ya, yb, z - ln / 2, z + ln / 2, rot_y=rot)
    if col: K.box('COL_' + K.uid(prefix), None, x - lu / 2, x + lu / 2, ya, yb, z - ln / 2, z + ln / 2, rot_y=rot)
    return o
