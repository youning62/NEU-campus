"""Zone F3: Snell Library 3rd floor (floor G.Y['F3'] = 9.3). Owner: F3 specialist, reviewed by the Snell lead.
Geometry comes from research/interiors/snell-library/plan_f3.json (official NEU 3rd-floor map traced in plan pixels),
transformed with georef (G.poly('F3', ...)). Perimeter = exterior shell (G.envelope) with the exterior's F3 windows / ribbon.
Partitions are clipped to the envelope and their ends near the perimeter are extended into the perimeter wall.
Main Stairwell 1 (whole enclosure, inside G.holes) and the emergency-stair / elevator door leaves belong to VC; furniture belongs to FU.
"""
import json, math, os
import numpy as np
import kit as K
from shapely.geometry import Polygon, LineString, Point
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

F = 'F3'


def _plan(G):
    return json.load(open(os.path.join(G.ROOT, 'research/interiors/snell-library/plan_f3.json')))


def _fit_line(env, pts, holes=None):
    """Clip a world polyline to the envelope (minus slab holes); extend ends that stop within 0.9 m of the perimeter into the perimeter wall."""
    area = env.buffer(0.12, join_style=2)
    if holes is not None: area = area.difference(holes)
    ln = LineString(pts).intersection(area)
    pieces = [g for g in getattr(ln, 'geoms', [ln]) if g.geom_type == 'LineString' and g.length > 0.05]
    bnd = env.exterior
    out = []
    for g in pieces:
        c = list(g.coords)
        for end in (0, -1):
            p = np.array(c[end]); q = np.array(c[1] if end == 0 else c[-2])
            if bnd.distance(Point(p)) > 0.9: continue
            d = p - q; L = np.linalg.norm(d)
            if L < 1e-6: continue
            d /= L
            ray = LineString([tuple(p - d * 0.01), tuple(p + d * 1.2)])
            hit = ray.intersection(bnd)
            if hit.is_empty: continue
            hs = [np.array(h.coords[0]) for h in getattr(hit, 'geoms', [hit]) if h.geom_type == 'Point']
            if not hs: continue
            t = min(float(np.dot(h - p, d)) for h in hs)
            c[end] = tuple(p + d * (max(t, 0.0) + 0.1))
        out.append(c)
    return out


def build(bk, G, M):
    pl = _plan(G)
    y0, yc = G.Y[F], G.CEIL[F]
    P = lambda pts: G.poly(F, pts)
    W = lambda p: G.w(F, p)
    env = orient(G.envelope(F), 1)
    U, N, ROT = G.U, G.N, G.ROT
    h3, h4 = G.holes(F), G.holes('F4') if 'F4' in G.Y else []
    hole3 = unary_union(h3).buffer(0.05) if h3 else None   # VC stair-1 shaft: keep every F3 solid/wall out of it

    # ---------------- floor, walkable, ceiling ----------------
    floor = env.difference(unary_union(h3)) if h3 else env
    K.slab_shape('F3_floor_', M.get('floor_carpet_blue'), floor, y0 - G.SLAB, y0)
    K.walk_tiles('F3_', floor, y0, U, N)
    if not os.environ.get('SNELL_NOCEIL'):
        ceil = env.difference(unary_union(h4)) if h4 else env
        K.slab_shape('F3_ceiling_', M.get('ceiling'), ceil, yc, yc + 0.12)

    # ---------------- perimeter: exterior shell inside face, F3 windows + ribbon ----------------
    c = list(env.exterior.coords)
    for a, b in zip(c, c[1:]):
        if math.hypot(b[0] - a[0], b[1] - a[1]) < 0.05: continue
        K.window_wall('F3_', M.get('wall'), M.get('window'), a, b, y0 - 0.1, yc + 0.1,
                      G.windows_for_edge(a, b, y0, yc), t=0.2, off=-0.1)
        # sill + head trims (dark frame) on each window opening, as on the renovated floors
        for (s0, s1, wy0, wy1) in G.windows_for_edge(a, b, y0, yc):
            pa, pb = K.along(a, b, s0), K.along(a, b, s1)
            K.seg_box(K.uid('F3_sill_'), M.get('frame'), pa, pb, wy0 - 0.04, wy0, 0.26, off=0.02)

    # ---------------- solid cores / shafts (closed volumes, colliders on every edge) ----------------
    solid_shp = {}
    for s in pl['solids']:
        shp = Polygon(P(s['poly'])).buffer(0).intersection(env.buffer(-0.01, join_style=2))
        if hole3 is not None: shp = shp.difference(hole3)
        if shp.is_empty: continue
        if shp.geom_type != 'Polygon': shp = max(shp.geoms, key=lambda g: g.area)
        shp = orient(shp.simplify(0.02), 1)
        solid_shp[s['id']] = shp
        K.slab(f"F3_solid_{s['id']}", M.get('wall'), list(shp.exterior.coords)[:-1], y0, yc)
        cc = list(shp.exterior.coords)
        for a, b in zip(cc, cc[1:]):
            K.seg_box(K.uid('F3_scol_'), None, a, b, y0, yc, 0.2, col=True, off=-0.1)
    # visual restroom doors on the cores (wood leaf + teal plaque). Stair 2/3/4 door leaves and elevator doors are VC's (plan_vc.json).
    for d in pl['solid_doors']:
        shp = solid_shp.get(d['solid'])
        if shp is None: continue
        a, b = W(d['a']), W(d['b'])
        L = math.hypot(b[0] - a[0], b[1] - a[1]); mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        nx, nz = -(b[1] - a[1]) / L, (b[0] - a[0]) / L
        sg = -1 if shp.contains(Point(mx + nx * 0.3, mz + nz * 0.3)) else 1    # outward side
        if d['kind'] == 'stair':   # VC mounts the emergency door leaf on this face; F3 adds only the teal exit sign above it
            K.seg_box(K.uid('F3_exit_'), M.get('sign'), K.along(a, b, L / 2 - 0.2), K.along(a, b, L / 2 + 0.2), y0 + 2.35, y0 + 2.55, 0.03, off=sg * 0.14)
            continue
        w = 1.0
        pa, pb = K.along(a, b, L / 2 - w / 2), K.along(a, b, L / 2 + w / 2)
        K.seg_box(K.uid('F3_cdf_'), M.get('frame'), K.along(a, b, L / 2 - w / 2 - 0.06), K.along(a, b, L / 2 + w / 2 + 0.06), y0, y0 + 2.2, 0.04, off=sg * 0.02)
        K.seg_box(K.uid('F3_cdl_'), M.get('wood'), pa, pb, y0, y0 + 2.12, 0.04, off=sg * 0.04)
        K.seg_box(K.uid('F3_wcs_'), M.get('sign'), K.along(a, b, L / 2 + w / 2 + 0.15), K.along(a, b, L / 2 + w / 2 + 0.4), y0 + 1.4, y0 + 1.65, 0.02, off=sg * 0.03)

    # ---------------- partitions (traced walls, clipped / snapped to the perimeter) ----------------
    for wdef in pl['walls']:
        for pts in _fit_line(env, P(wdef['pts']), hole3):
            K.wall('F3_p_', M.get('wall'), pts, y0, yc, t=0.15)

    # ---------------- doors in the partitions: dark frame, header above 2.2 m, leaf if the room is closed ----------------
    rooms = {k: W(v) for k, v in pl['rooms'].items()}
    for d in pl['doors']:
        a, b = W(d['a']), W(d['b'])
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        K.seg_box(K.uid('F3_dhead_'), M.get('wall'), K.along(a, b, -0.02), K.along(a, b, L + 0.02), y0 + 2.2, yc, 0.15)
        K.seg_box(K.uid('F3_dlin_'), M.get('frame'), a, b, y0 + 2.15, y0 + 2.2, 0.17)
        for s in (0.0, L - 0.05):
            K.seg_box(K.uid('F3_djmb_'), M.get('frame'), K.along(a, b, s), K.along(a, b, s + 0.05), y0, y0 + 2.2, 0.17)
        if d['kind'] == 'leaf':   # closed staff door (single or double leaf): wood with a collider
            K.seg_box(K.uid('F3_dleaf_'), M.get('wood'), K.along(a, b, 0.05), K.along(a, b, L - 0.05), y0, y0 + 2.15, 0.05, col=True)
            if L > 1.6:
                K.seg_box(K.uid('F3_dmid_'), M.get('frame'), K.along(a, b, L / 2 - 0.02), K.along(a, b, L / 2 + 0.02), y0, y0 + 2.15, 0.07)
        # teal room plaque beside the door on the side away from the room
        rc = rooms.get(d['room'])
        if rc and L > 0.6:
            nx, nz = -(b[1] - a[1]) / L, (b[0] - a[0]) / L
            mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            sg = -1 if (rc[0] - mx) * nx + (rc[1] - mz) * nz > 0 else 1
            K.seg_box(K.uid('F3_plq_'), M.get('sign'), K.along(a, b, L + 0.15), K.along(a, b, L + 0.4), y0 + 1.4, y0 + 1.65, 0.02, off=sg * 0.085)

    # ---------------- glass group-study rooms 320A-D (glass front toward 320 with a door at one end) ----------------
    for r in pl['glass_rooms']:
        pts = P(r['poly']); fi = r['front']; n = len(pts)
        for i in range(n):
            a, b = pts[i], pts[(i + 1) % n]
            L = math.hypot(b[0] - a[0], b[1] - a[1])
            if i == fi:
                K.seg_box(K.uid('F3_gl_'), M.get('glass'), a, K.along(a, b, L - 1.0), y0, yc, 0.03)
                K.seg_box(K.uid('F3_glc_'), None, a, K.along(a, b, L - 1.0), y0, yc, 0.15, col=True)
                for s in (0.0, L - 1.0, L - 0.08):
                    K.seg_box(K.uid('F3_glm_'), M.get('frame'), K.along(a, b, max(0, s)), K.along(a, b, min(L, s + 0.08)), y0, yc, 0.08)
                K.seg_box(K.uid('F3_glh_'), M.get('frame'), K.along(a, b, L - 1.0), b, y0 + 2.2, yc, 0.08)
                K.seg_box(K.uid('F3_glt_'), M.get('frame'), a, K.along(a, b, L - 1.0), y0 + 2.2, y0 + 2.26, 0.06)
            else:
                K.wall('F3_gw_', M.get('wall'), [a, b], y0, yc, t=0.12)
        cx = sum(p[0] for p in pts) / n; cz = sum(p[1] for p in pts) / n
        _box_rot('F3_grtab_', M.get('desk_white'), cx, cz, 1.4, 0.8, y0 + 0.72, y0 + 0.76, ROT, col=True)
        _box_rot('F3_grleg_', M.get('frame'), cx, cz, 0.2, 0.4, y0, y0 + 0.72, ROT)

    # ---------------- ceiling: linear LED strips on a 3 m grid (building frame), not over cores / holes ----------------
    blocked = unary_union([s.buffer(0.5) for s in solid_shp.values()] + [h.buffer(0.3) for h in h3])
    inner = env.buffer(-0.8)
    us = [p[0] * U[0] + p[1] * U[1] for p in env.exterior.coords]
    ns = [p[0] * N[0] + p[1] * N[1] for p in env.exterior.coords]
    for u in np.arange(min(us) + 1.5, max(us), 3.2):
        for nn in np.arange(min(ns) + 1.5, max(ns), 3.0):
            x, z = U[0] * u + N[0] * nn, U[1] * u + N[1] * nn
            pt = Point(x, z)
            if not inner.contains(pt) or blocked.contains(pt): continue
            _box_rot('F3_lt_', M.get('light'), x, z, 0.12, 2.2, yc - 0.04, yc, ROT)

    # ---------------- DSG 371 (Digital Scholarship Group staff/project room): 8 staff workstations ----------------
    # two rows of four desks (1.6 x 0.75 m, white top, dark legs), a monitor on each desk, a grey task chair; COL_ on each desk
    for px in (40, 62):
        for py in (300, 328, 356, 384):
            x, z = W((px, py))
            _box_rot('F3_dsgd_', M.get('desk_white'), x, z, 1.6, 0.75, y0 + 0.72, y0 + 0.75, ROT, col=True)
            for du in (-0.72, 0.72):
                _box_rot('F3_dsgl_', M.get('frame'), x + U[0] * du, z + U[1] * du, 0.05, 0.7, y0, y0 + 0.72, ROT)
            mx, mz = x + N[0] * -0.22, z + N[1] * -0.22
            _box_rot('F3_dsgm_', M.get('black'), mx, mz, 0.6, 0.03, y0 + 0.9, y0 + 1.25, ROT)
            _box_rot('F3_dsgm_', M.get('frame'), mx, mz, 0.06, 0.06, y0 + 0.75, y0 + 0.9, ROT)
            cx, cz = x + N[0] * 0.65, z + N[1] * 0.65
            _box_rot('F3_dsgc_', M.get('fab_grey'), cx, cz, 0.5, 0.5, y0 + 0.42, y0 + 0.5, ROT)
            _box_rot('F3_dsgc_', M.get('fab_grey'), cx + N[0] * 0.23, cz + N[1] * 0.23, 0.5, 0.06, y0 + 0.5, y0 + 1.0, ROT)
            _box_rot('F3_dsgc_', M.get('frame'), cx, cz, 0.06, 0.06, y0, y0 + 0.42, ROT)

    # ---------------- wayfinding: "Centers for Digital Scholarship" on the corridor face of the 367/368 wall ----------------
    a, b = W((265, 415)), W((167, 415)); tgt = W((216, 425))
    if (-(b[1] - a[1])) * (tgt[0] - a[0]) + (b[0] - a[0]) * (tgt[1] - a[1]) < 0: a, b = b, a
    K.text(K.uid('F3_txt_'), M.get('sign'), 'Centers for Digital Scholarship', a, b, y0 + 2.45, 0.28, off=0.09)


def _box_rot(prefix, mat, x, z, lu, ln, y0, y1, rot, col=False):
    o = K.box(K.uid(prefix), mat, x - lu / 2, x + lu / 2, y0, y1, z - ln / 2, z + ln / 2, rot_y=rot)
    if col: K.box('COL_' + K.uid(prefix), None, x - lu / 2, x + lu / 2, y0, y1, z - ln / 2, z + ln / 2, rot_y=rot)
    return o
