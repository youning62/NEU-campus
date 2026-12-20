"""ISEC zone 'atrium' (prefix A_): lab curtain wall on IFACE, upper plates L2..L6 (slab, fascia, wood soffit, glass rail),
balcony rooms / sofas / downlights / lime accents, wood ceiling 27.85 with 3 oval skylight wells, L2 WALK_ + COL_.
Brief: research/interiors/isec/zone-atrium.md. Notes: research/interiors/isec/atrium-notes.md.

Geometry is derived from plan.json only (G.L / G.EXT): the plate outline = drum_in_up + NW connector + IFACE (+0.26) + E
connector; the void = layout.void.edge_default, smoothed (Chaikin) and given a per-level sinuous offset (<= 0.8 m, tapered
to 0 where it meets the lab wall). Polygon booleans: shapely.
"""
import math
import bpy, bmesh
from mathutils import geometry, Vector
from shapely.geometry import Polygon, LineString, Point, MultiPolygon, box as sbox
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

# --- local constants (m) ------------------------------------------------------------------------------------------
LAB_OFF = 0.15        # lab glass plane: IFACE + 0.15 into the atrium
PLATE_OFF = 0.26      # plates start here (behind them: mullions 0.15..0.25)
RAIL_H = 1.07
SINU_A = 0.8          # per-level void-edge variation amplitude
HELIX_R = 2.9         # plate hole around the helix centre
WELL_SLACK = 0.0
LEVELS = ['L2', 'L3', 'L4', 'L5', 'L6']
# per level: (phase rad, period m) of the sinuous void-edge offset (+ = edge pushed toward the drum = bigger void)
SINU = {'L2': (0.0, 1e9), 'L3': (0.9, 34.0), 'L4': (2.6, 28.0), 'L5': (4.1, 38.0), 'L6': (5.3, 30.0)}
# helix landing gap in the void-edge rail (plan u, v centre on the edge is found automatically; width along the edge)
HELIX_GAP_W = 1.75   # circulation's bridge is 1.8 wide with its own side glass up to the edge
# room fronts along the S (drum) balconies: (s0, s1) fractions of the void-edge arc length, per level
ROOMS = {
    'L2': [(0.50, 0.59), (0.66, 0.78)],
    'L3': [(0.22, 0.33), (0.48, 0.55), (0.59, 0.67), (0.72, 0.84)],
    'L4': [(0.23, 0.33), (0.49, 0.57), (0.62, 0.70), (0.76, 0.86)],
    'L5': [(0.20, 0.31), (0.49, 0.60), (0.65, 0.73), (0.77, 0.85)],
    'L6': [(0.23, 0.33), (0.49, 0.56), (0.60, 0.68), (0.74, 0.86)],
}
ROOM_CLEAR = 4.0      # no room front within +-4.0 m (arc) of the helix bridge: >= 2 m clear in front of the bridge end
ROOM_DEPTH = 3.0      # room front line: void edge + 3.0 m toward the drum

# --- small geometry helpers ------------------------------------------------------------------------------------------
_G = None

def _bv(u, v, y):
    x, z = _G.W(u, v)
    return (x, -z, y)

def _parts(g):
    if g.is_empty: return []
    if isinstance(g, Polygon): return [g]
    if isinstance(g, MultiPolygon): return list(g.geoms)
    return [p for p in getattr(g, 'geoms', []) if isinstance(p, Polygon)]

def _new(name, mats):
    me = bpy.data.meshes.new(name); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for m in mats: me.materials.append(m)
    return o, me

def _loops(p):
    p = orient(p, 1.0)
    return [list(p.exterior.coords)[:-1]] + [list(r.coords)[:-1] for r in p.interiors]

def slab_mm(name, poly, y0, y1, mtop, mside, mbot):
    """Slab from a shapely polygon (holes ok): top face mtop, side faces mside, bottom face mbot (None = no bottom)."""
    objs = []
    for k, p in enumerate(_parts(poly)):
        if p.area < 0.05: continue
        p = p.simplify(0.01)
        loops = _loops(p)
        o, me = _new(f'{name}_{k}', [mtop, mside, mbot or mside])
        bm = bmesh.new()
        flat = [pt for lp in loops for pt in lp]
        tris = geometry.tessellate_polygon([[Vector(_bv(u, v, 0)) for u, v in lp] for lp in loops])
        top = [bm.verts.new(_bv(u, v, y1)) for u, v in flat]; bot = [bm.verts.new(_bv(u, v, y0)) for u, v in flat]
        for t in tris:
            try: f = bm.faces.new([top[i] for i in t]); f.material_index = 0
            except ValueError: pass
            if mbot is not None:
                try: f = bm.faces.new([bot[i] for i in t[::-1]]); f.material_index = 2
                except ValueError: pass
        s = 0
        for lp in loops:
            n = len(lp)
            for i in range(n):
                j = (i + 1) % n
                try: f = bm.faces.new((bot[s + i], bot[s + j], top[s + j], top[s + i])); f.material_index = 1
                except ValueError: pass
            s += n
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        objs.append(o)
    return objs

def flat(name, mat, poly, y):
    for k, p in enumerate(_parts(poly)):
        loops = _loops(p.simplify(0.01))
        o, me = _new(f'{name}_{k}', [mat])
        bm = bmesh.new()
        flatp = [pt for lp in loops for pt in lp]
        vs = [bm.verts.new(_bv(u, v, y)) for u, v in flatp]
        for t in geometry.tessellate_polygon([[Vector(_bv(u, v, 0)) for u, v in lp] for lp in loops]):
            try: bm.faces.new([vs[i] for i in t])
            except ValueError: pass
        bm.to_mesh(me); bm.free()

def ribbon(name, mat, pts, y0, y1, closed=False):
    o, me = _new(name, [mat]); bm = bmesh.new()
    pts = list(pts) + ([pts[0]] if closed else [])
    lo = [bm.verts.new(_bv(u, v, y0)) for u, v in pts]; hi = [bm.verts.new(_bv(u, v, y1)) for u, v in pts]
    for i in range(len(pts) - 1):
        try: bm.faces.new((lo[i], lo[i + 1], hi[i + 1], hi[i]))
        except ValueError: pass
    bm.to_mesh(me); bm.free()
    return o

def normals(pts):
    """left normals (-dv, du) per vertex (averaged)"""
    out = []; n = len(pts)
    for i in range(n):
        a = pts[max(0, i - 1)]; b = pts[min(n - 1, i + 1)]
        du, dv = b[0] - a[0], b[1] - a[1]; L = math.hypot(du, dv) or 1
        out.append((-dv / L, du / L))
    return out

def offset(pts, d):
    return [(p[0] + n[0] * d, p[1] + n[1] * d) for p, n in zip(pts, normals(pts))]

def sweep(name, mat, pts, prof, closed_prof=True):
    """Sweep a cross-section prof = [(n, y), ...] (n along the left normal) along a plan polyline."""
    o, me = _new(name, [mat]); bm = bmesh.new()
    ns = normals(pts); rows = []
    for (u, v), (nu, nv) in zip(pts, ns):
        rows.append([bm.verts.new(_bv(u + nu * d, v + nv * d, y)) for d, y in prof])
    m = len(prof); kmax = m if closed_prof else m - 1
    for i in range(len(pts) - 1):
        for k in range(kmax):
            k2 = (k + 1) % m
            try: bm.faces.new((rows[i][k], rows[i + 1][k], rows[i + 1][k2], rows[i][k2]))
            except ValueError: pass
    bm.to_mesh(me); bm.free()
    return o

def resample(pts, step):
    out = [tuple(pts[0])]
    for a, b in zip(pts, pts[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(math.ceil(L / step)))
        for k in range(1, n + 1):
            t = k / n; out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return out

def chaikin(pts, it=3):
    for _ in range(it):
        out = [pts[0]]
        for a, b in zip(pts, pts[1:]):
            out += [(0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]), (0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1])]
        out.append(pts[-1]); pts = out
    return pts

def cumlen(pts):
    c = [0.0]
    for a, b in zip(pts, pts[1:]): c.append(c[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    return c

def at_s(pts, cum, s):
    for i in range(len(pts) - 1):
        if cum[i + 1] >= s:
            t = (s - cum[i]) / max(1e-9, cum[i + 1] - cum[i]); a, b = pts[i], pts[i + 1]
            return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), (b[0] - a[0], b[1] - a[1])
    a, b = pts[-2], pts[-1]
    return tuple(b), (b[0] - a[0], b[1] - a[1])

def sub(pts, cum, s0, s1, step=0.6):
    a, _ = at_s(pts, cum, s0); out = [a]
    for p, c in zip(pts, cum):
        if s0 < c < s1: out.append(tuple(p))
    b, _ = at_s(pts, cum, s1); out.append(b)
    return resample(out, step)

def lmesh(name, verts, faces, mat):
    """mesh data in plan-local coords (lu, lv, y) for linked duplicates (local +X = plan dir, local lv = its left normal)"""
    me = bpy.data.meshes.new(name)
    me.from_pydata([(a, -b, c) for a, b, c in verts], [], faces); me.update()
    me.materials.append(mat)
    return me

def inst(name, me, u, v, y, d=(1.0, 0.0)):
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    x, z = _G.W(u, v)
    dx = d[0] * _G.TU[0] + d[1] * _G.NV[0]; dz = d[0] * _G.TU[1] + d[1] * _G.NV[1]
    o.location = (x, -z, y); o.rotation_euler = (0, 0, math.atan2(-dz, dx))
    return o

def box_mesh(name, mat, lu0, lu1, lv0, lv1, y0, y1):
    vs = [(a, b, c) for a in (lu0, lu1) for b in (lv0, lv1) for c in (y0, y1)]
    fs = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return lmesh(name, vs, fs, mat)

def disc_mesh(name, mat, r, n=8, plane='uy'):
    if plane == 'uy': vs = [(r * math.cos(2 * math.pi * k / n), 0.0, r * math.sin(2 * math.pi * k / n)) for k in range(n)]
    else: vs = [(r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), 0.0) for k in range(n)]
    return lmesh(name, vs, [tuple(range(n))], mat)

def walk_fill_ov(G, K, name, poly, y, holes=(), step=0.6, ov=0.03, top_t=0.05):
    """= K.walk_fill, but neighbouring u-strips overlap by `ov` (the walk test found a float crack at a shared strip edge)"""
    us = [p[0] for p in poly]; u0, u1 = min(us), max(us); k = 0
    nst = max(1, int(math.ceil((u1 - u0) / step)))
    for s_ in range(nst):
        a = u0 + s_ * (u1 - u0) / nst; b = u0 + (s_ + 1) * (u1 - u0) / nst; um = (a + b) / 2
        iv = K._intervals(poly, um)
        for h in holes:
            hv = K._intervals(h, um); new = []
            for (p0, p1) in iv:
                cur = [(p0, p1)]
                for (h0, h1) in hv:
                    nxt = []
                    for (q0, q1) in cur:
                        if h1 <= q0 or h0 >= q1: nxt.append((q0, q1))
                        else:
                            if h0 > q0: nxt.append((q0, h0))
                            if h1 < q1: nxt.append((h1, q1))
                    cur = nxt
                new += cur
            iv = new
        for (p0, p1) in iv:
            if p1 - p0 < 0.3: continue
            G.ubox(f'WALK_{name}_{k}', None, a - (ov if s_ > 0 else 0), b + (ov if s_ < nst - 1 else 0), y - top_t, y, p0, p1); k += 1
    return k

# --- build -----------------------------------------------------------------------------------------------------------
def build(bk, G, M, K):
    global _G
    _G = G
    P = G.L['perimeter']
    up = [tuple(p) for p in P['drum_in_up']['pts']]
    nw = [tuple(p) for p in P['nw_connector_in']['pts']]
    ec = [tuple(p) for p in P['east_connector_in']['pts']]
    ifc = [tuple(p) for p in G.EXT['iface_uv']]
    in0 = [tuple(p) for p in P['drum_in0']['pts']]
    lab = offset(ifc, LAB_OFF)                      # lab glass plane line (W -> E), left normal = +v side (atrium)
    labn = normals(ifc)

    # whole interior outline (drum + connectors), cut back to IFACE + PLATE_OFF
    O0 = Polygon(up + nw + ec[:-1]).buffer(0)
    north = Polygon(offset(ifc, PLATE_OFF) + [(ifc[-1][0] + 5, -15), (ifc[0][0] - 15, -15)]).buffer(0)
    O = max(_parts(O0.difference(north)), key=lambda p: p.area)
    I0 = Polygon(in0 + [(0.5, -6), (53.5, -6)]).buffer(0)       # inside the ground-floor glass (drum_in0)

    hc = tuple(G.L['stairs']['helix']['centre'])
    helix_hole = Point(hc).buffer(HELIX_R, 32)
    ws = G.L['rooms']['west_stair']['poly']
    wu0, wu1 = min(p[0] for p in ws), max(p[0] for p in ws)
    wv1 = max(p[1] for p in ws)                     # 7.6 = stair S side = void face of shell's board-formed wall
    well = sbox(wu0, 3.3, wu1, wv1)                 # brief: u 8.1 .. 18.9, v 3.3 .. 7.8 -> S edge stops on the wall face
    # shell's board-formed concrete wall (top L2 + 1.1 = 6.95): same line as zone_shell (stair S side + plan curve),
    # 0.4 m thick toward the SW. At L2 the plate runs up to its void face and the wall top is the parapet (no rail).
    conc = [tuple(p) for p in G.PU['concrete_wall']]
    conc_line = [(wu0, wv1), (conc[0][0], wv1)] + conc[1:]
    conc_band = Polygon(conc_line + offset(conc_line, 0.4)[::-1]).buffer(0)
    conc_fill = Polygon(conc_line + offset(conc_line, 8.0)[::-1]).buffer(0)

    # void edge per level
    e0 = [tuple(p) for p in G.L['void']['edge_default']]
    e0 = resample(chaikin(e0, 3), 0.5)
    ecum = cumlen(e0); Ltot = ecum[-1]
    en = normals(e0)                                 # left normal = toward the drum (away from the void)
    # helix bridge ray (same rule as zone_circulation: nearest point of the RAW default edge to the helix centre)
    eraw = [tuple(p) for p in G.L['void']['edge_default']]; best = None
    for a, b in zip(eraw, eraw[1:]):
        d = (b[0] - a[0], b[1] - a[1]); l2 = d[0] ** 2 + d[1] ** 2
        t = max(0.0, min(1.0, ((hc[0] - a[0]) * d[0] + (hc[1] - a[1]) * d[1]) / l2))
        q = (a[0] + d[0] * t, a[1] + d[1] * t); r = math.hypot(q[0] - hc[0], q[1] - hc[1])
        if best is None or r < best[0]: best = (r, q)
    r_edge, p_edge = best
    ray = ((p_edge[0] - hc[0]) / r_edge, (p_edge[1] - hc[1]) / r_edge)
    def on_bridge(p, half=HELIX_GAP_W / 2):
        du, dv = p[0] - hc[0], p[1] - hc[1]; along = du * ray[0] + dv * ray[1]
        return along > 0 and along < r_edge + 2.5 and abs(-du * ray[1] + dv * ray[0]) < half
    s_br = min(range(len(e0)), key=lambda i: math.hypot(e0[i][0] - p_edge[0], e0[i][1] - p_edge[1]))
    s_br = ecum[s_br]
    edges = {}
    for lv in LEVELS:
        ph, per = SINU[lv]; pts = []
        for (u, v), (nu, nv), s in zip(e0, en, ecum):
            taper = min(1.0, s / 5.0, (Ltot - s) / 5.0, max(0.0, abs(s - s_br) - 1.5) / 4.0)   # 0 at the helix bridge
            d = SINU_A * math.sin(2 * math.pi * s / per + ph) * taper if per < 1e8 else 0.0
            pu, pv = u + nu * d, v + nv * d
            r = math.hypot(pu - hc[0], pv - hc[1])
            if r < HELIX_R + 0.15:                   # never closer to the helix than its hole
                k = (HELIX_R + 0.15) / r; pu, pv = hc[0] + (pu - hc[0]) * k, hc[1] + (pv - hc[1]) * k
            pts.append((pu, pv))
        edges[lv] = pts

    def void_poly(pts):
        return Polygon(pts + [(pts[-1][0], -15), (pts[0][0], -15)]).buffer(0)

    print('[atrium] outline area %.0f m2, overhang %.0f m2, edge %.1f m' % (O.area, O.difference(I0).area, Ltot))

    # ---------------- plates ----------------
    plates = {}
    for i, lv in enumerate(LEVELS):
        y1 = G.Y(lv); y0 = y1 - G.Y('slab')
        pl = O.difference(void_poly(edges[lv])).difference(helix_hole)
        if lv == 'L2':
            pl = pl.union(conc_fill.intersection(O)).difference(well).difference(helix_hole)
        pl = unary_union([p for p in _parts(pl) if p.area > 1.0])
        plates[lv] = pl
        top = M['floor'] if lv == 'L2' else M['white']
        if lv == 'L2':
            # inside the ground glass: full depth; over the drum overhang: bottom >= 5.40 (exterior wood soffit at 5.35)
            slab_mm('A_L2_plate', pl.intersection(I0), y0, y1, top, M['white'], M['wood'])
            slab_mm('A_L2_plate_ovh', pl.difference(I0), 5.40, y1, top, M['white'], M['white'])
        else:
            slab_mm(f'A_{lv}_plate', pl, y0, y1, top, M['white'], M['wood'])

    # ---------------- void-edge rails (+ L2 colliders) ----------------
    def free_edges(pl, lv):
        """polylines of plate boundary segments that are NOT on the outline (= void / well / helix edges)"""
        runs = []
        outline = O.exterior
        for p in _parts(pl):
            for ring in _loops(p):
                n = len(ring); keep = []
                for i in range(n):
                    a, b = ring[i], ring[(i + 1) % n]
                    m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
                    on_out = outline.distance(Point(m)) < 0.06
                    arrival = lv == 'L2' and abs(m[0] - wu0) < 0.06 and 3.3 <= m[1] <= 7.8
                    on_wall = lv == 'L2' and conc_band.distance(Point(m)) < 0.05
                    keep.append(not on_out and not arrival and not on_wall)
                if all(keep):
                    runs.append(ring + [ring[0]]); continue
                # rotate so the ring starts at a dropped segment
                st = keep.index(False); cur = []
                for k in range(1, n + 1):
                    i = (st + k) % n
                    if keep[i]:
                        if not cur: cur = [ring[i]]
                        cur.append(ring[(i + 1) % n])
                    elif cur:
                        runs.append(cur); cur = []
                if cur: runs.append(cur)
        return runs

    for lv in LEVELS:
        y = G.Y(lv)
        for r, run in enumerate(free_edges(plates[lv], lv)):
            # split out the helix bridge opening (zone_circulation BRIDGE_W 1.8 along the ray)
            segs = []; cur = []
            for p in resample(run, 0.35):
                if on_bridge(p) or (lv == 'L2' and conc_band.distance(Point(p)) < 0.12):   # rail stops on the wall
                    if len(cur) > 1: segs.append(cur)
                    cur = []
                else: cur.append(p)
            if len(cur) > 1: segs.append(cur)
            for k, s in enumerate(segs):
                if sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(s, s[1:])) < 0.3: continue
                s = list(LineString(s).simplify(0.02).coords)
                s = resample(s, 0.9)                 # keep the sweep normals smooth on long straight runs
                line = offset(s, 0.06)              # rings have the plate on their left
                ribbon(f'A_{lv}_rail_{r}_{k}_glass', M['glass'], line, y + 0.03, y + RAIL_H - 0.04)
                sweep(f'A_{lv}_rail_{r}_{k}_top', M['steel'], line,
                      [(-0.025, y + RAIL_H - 0.05), (0.025, y + RAIL_H - 0.05), (0.025, y + RAIL_H), (-0.025, y + RAIL_H)])
                if lv == 'L2':
                    for i, (a, b) in enumerate(zip(s, s[1:])):
                        if math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-3: continue
                        G.useg(f'COL_A_L2_rail_{r}_{k}_{i}', None, a, b, 0.18, y, y + RAIL_H + 0.05, side=1)

    # ---------------- L2 walkable + outline colliders ----------------
    y2 = G.Y('L2')
    # strips are sampled at their u-midline: over-cover by 0.35 m (outline, rails and well edges all have COL_)
    wpl = plates["L2"].buffer(0.3).intersection(O0.buffer(0.3)).difference(well.buffer(-0.35))
    wpl = wpl.difference(sbox(8.66, 3.45, wu1 + 1.0, 7.6))     # never over the stair treads (circulation landing <= 8.55)
    # fill W and E of u 8.66 separately so no strip straddles the stair top (strips are exact at a piece's u-extent)
    UCUT = 8.66
    pieces = _parts(wpl.intersection(sbox(-50, -50, UCUT, 50))) + _parts(wpl.intersection(sbox(UCUT, -50, 100, 50)))
    for k, p in enumerate(pieces):
        loops = _loops(p.simplify(0.05))
        walk_fill_ov(G, K, f'A_L2_{k}', loops[0], y2, holes=loops[1:], step=0.6)
    # the concrete wall is the L2 parapet along the stair S side and the curve: COL_ at L2 height (shell's stop at 3.0)
    for i, (a, b) in enumerate(zip(conc_line, conc_line[1:])):
        G.useg(f'COL_A_L2_conc_{i}', None, a, b, 0.4, y2 - 0.1, 6.95 + 0.1, side=1)
    ring = list(orient(O, 1.0).simplify(0.08).exterior.coords)
    for i, (a, b) in enumerate(zip(ring, ring[1:])):
        if math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-3: continue
        G.useg(f'COL_A_L2_out_{i}', None, a, b, 0.2, y2 - 0.1, y2 + 1.2, side=-1)   # outward of the plate

    # ---------------- lab curtain wall ----------------
    # spandrel band 4.6 .. 5.20 everywhere (under the end plates the wood soffit is at 5.25), up to 5.85 over the void
    sweep('A_lab_spandrel', M['white'], resample(ifc, 2.0),
          [(LAB_OFF, 4.6), (0.42, 4.6), (0.42, 5.2), (LAB_OFF, 5.2)])
    p2 = plates['L2']; open_pts = [p for p in resample(ifc, 0.5)]
    span = [p for p, q in zip(open_pts, offset(open_pts, 0.6)) if not p2.buffer(0.02).contains(Point(q))]
    s_u0, s_u1 = min(p[0] for p in span), max(p[0] for p in span)
    icum = cumlen(ifc)
    def ifc_at_u(uu):
        for i in range(len(ifc) - 1):
            if ifc[i][0] <= uu <= ifc[i + 1][0]:
                t = (uu - ifc[i][0]) / (ifc[i + 1][0] - ifc[i][0]); return icum[i] + t * (icum[i + 1] - icum[i])
        return 0 if uu < ifc[0][0] else icum[-1]
    sp0, sp1 = ifc_at_u(s_u0) - 0.3, ifc_at_u(s_u1) + 0.3
    sp = sub(ifc, icum, sp0, sp1, 1.5)
    sweep('A_lab_spandrel_up', M['white'], sp,
          [(LAB_OFF, 5.2), (0.42, 5.2), (0.42, y2), (LAB_OFF, y2)])
    # nozzles (round dark discs with a white ring) every ~3 m on the band, over the void span
    noz = disc_mesh('A_noz_mesh', M['dark_metal'], 0.18, 10)
    ring_me = disc_mesh('A_noz_ring_mesh', M['steel'], 0.26, 10)
    cnt = 0; s = sp0 + 1.5
    while s < sp1 - 1.0:
        (u, v), (du, dv) = at_s(ifc, icum, s); L = math.hypot(du, dv); nu, nv = -dv / L, du / L
        inst(f'A_noz_ring_{cnt}', ring_me, u + nu * 0.425, v + nv * 0.425, 5.22, (du / L, dv / L))
        inst(f'A_noz_{cnt}', noz, u + nu * 0.432, v + nv * 0.432, 5.22, (du / L, dv / L))
        cnt += 1; s += 3.0
    # opaque lab glass 5.85 .. 27.85
    # lab glass is transparent (photos: lit labs behind it) -> clear `glass` + a closed "lab set" per storey 3 m behind it
    ribbon('A_lab_glass', M['glass'], lab, y2, G.Y('ceiling'))
    LAB_D = 3.0; yC = G.Y('ceiling')
    lr = resample(ifc, 3.0)
    g_in = offset(lr, LAB_OFF - 0.05); back = offset(lr, LAB_OFF - LAB_D)
    ribbon('A_labset_back', M['wall_paint'], back, y2, yC)
    for e, k in enumerate((0, -1)):
        ribbon(f'A_labset_end{e}', M['wall_paint'], [back[k], g_in[k]], y2, yC)
    deck = Polygon(g_in + back[::-1]).buffer(0)
    bench = box_mesh('A_lab_bench_mesh', M['white'], -0.9, 0.9, -0.3, 0.3, 0.0, 0.9)
    lab_dl = disc_mesh('A_lab_dl_mesh', M['light'], 0.22, 8, plane='uv')
    lc = cumlen(lr); nb = nl = 0
    for i, lv in enumerate(LEVELS):
        y = G.Y(lv); ytop = min(y + 3.6, yC - 0.05)
        flat(f'A_labset_{lv}_floor', M['floor'], deck, y)
        flat(f'A_labset_{lv}_ceil', M['white'], deck, ytop)
        s = 0.75
        while s < lc[-1] - 0.5:
            (u, v), (du, dv) = at_s(lr, lc, s); L = math.hypot(du, dv); tu, tv = du / L, dv / L; nu, nv = -tv, tu
            for dback in (1.0, 2.2):
                o = LAB_OFF - dback
                inst(f'A_lab_dl_{nl}', lab_dl, u + nu * o, v + nv * o, ytop - 0.01); nl += 1
            if int(round((s - 0.75) / 1.5)) % 2 == 0 and 1.5 < s < lc[-1] - 1.5:
                o = LAB_OFF - 1.0
                inst(f'A_lab_bench_{nb}', bench, u + nu * o, v + nv * o, y, (tu, tv)); nb += 1
            s += 1.5
    print('[atrium] lab set: lights', nl, 'benches', nb)
    # mullions every 1.5 m (one linked mesh)
    mul = box_mesh('A_mullion_mesh', M['steel'], -0.03, 0.03, 0.0, 0.1, y2, G.Y('ceiling'))
    s = 0.75; cnt = 0
    while s < icum[-1] - 0.3:
        (u, v), (du, dv) = at_s(ifc, icum, s); L = math.hypot(du, dv); nu, nv = -dv / L, du / L
        inst(f'A_mullion_{cnt}', mul, u + nu * LAB_OFF, v + nv * LAB_OFF, 0, (du / L, dv / L))
        cnt += 1; s += 1.5
    # floor-edge bands L3..L6 + lit-ceiling strips 0.4 m below each band (and under the ceiling)
    lab_r = resample(ifc, 3.0)
    for lv in ['L3', 'L4', 'L5', 'L6']:
        y = G.Y(lv)
        sweep(f'A_lab_band_{lv}', M['white'], lab_r, [(LAB_OFF, y - 0.35), (0.28, y - 0.35), (0.28, y), (LAB_OFF, y)])
    for k, yb in enumerate([G.Y('L3') - 0.35, G.Y('L4') - 0.35, G.Y('L5') - 0.35, G.Y('L6') - 0.35, G.Y('ceiling')]):
        yt = yb - 0.4
        sweep(f'A_lab_light_{k}', M['light'], lab_r, [(LAB_OFF + 0.005, yt - 0.08), (0.175, yt - 0.08), (0.175, yt), (LAB_OFF + 0.005, yt)])

    # ---------------- downlights in the plate soffits ----------------
    dl = disc_mesh('A_downlight_mesh', M['light'], 0.2, 8, plane='uv')
    cnt = 0
    for lv in LEVELS:
        yb = G.Y(lv) - G.Y('slab') - 0.01
        pl = plates[lv].buffer(-0.35)
        for d_in in (1.1, 2.6):
            line = offset(edges[lv], d_in); lc = cumlen(line); s = 1.5
            while s < lc[-1]:
                (u, v), _ = at_s(line, lc, s)
                if pl.contains(Point(u, v)) and (lv != 'L2' or I0.buffer(-0.3).contains(Point(u, v))):
                    inst(f'A_dl_{cnt}', dl, u, v, yb); cnt += 1
                s += 3.0
    print('[atrium] downlights', cnt)

    # ---------------- balcony rooms (glass fronts, lime doors, end walls) ----------------
    post = {}
    for lv in LEVELS:
        y = G.Y(lv)
        nxt = LEVELS.index(lv) + 1
        yc = (G.Y(LEVELS[nxt]) - G.Y('slab')) if nxt < len(LEVELS) else G.Y('ceiling')
        hd = y + 2.75
        ed = edges[lv]; cum = cumlen(ed)
        for r, (f0, f1) in enumerate(ROOMS[lv]):
            a0, a1 = f0 * cum[-1], f1 * cum[-1]
            if a1 > s_br - ROOM_CLEAR and a0 < s_br + ROOM_CLEAR:          # trim away from the helix bridge
                a0, a1 = (a0, s_br - ROOM_CLEAR) if a0 < s_br - ROOM_CLEAR else (s_br + ROOM_CLEAR, a1)
                if a1 - a0 < 2.0: continue
            f0, f1 = a0 / cum[-1], a1 / cum[-1]
            front = offset(sub(ed, cum, f0 * cum[-1], f1 * cum[-1], 1.0), ROOM_DEPTH)
            if not all(plates[lv].buffer(-0.2).contains(Point(p)) for p in front): continue
            nm = f'A_{lv}_room{r}'
            K.wall_along(f'{nm}_glass', M['glass'], front, 0.04, y, hd, inside=None, col=(lv == 'L2'))
            sweep(f'{nm}_head', M['white'], front, [(0.0, hd), (0.12, hd), (0.12, yc), (0.0, yc)])
            if 'm' not in post or post.get('h') != hd - y:
                post = {'m': box_mesh(f'A_post_mesh_{lv}', M['white'], -0.04, 0.04, -0.02, 0.06, 0.0, hd - y), 'h': hd - y}
            fc = cumlen(front); s = 0.0; k = 0
            while s <= fc[-1] + 1e-6:
                (u, v), (du, dv) = at_s(front, fc, s)
                inst(f'{nm}_post_{k}', post['m'], u, v, y, (du, dv)); k += 1; s += 1.5
            # lime door panel near the first third, on the void side of the glass
            (u, v), (du, dv) = at_s(front, fc, fc[-1] * 0.3); L = math.hypot(du, dv); tu, tv = du / L, dv / L
            G.useg(f'{nm}_door', M['accent_lime'], (u - tu * 0.5, v - tv * 0.5), (u + tu * 0.5, v + tv * 0.5), 0.04, y, y + 2.3, side=-1)
            # end walls to the drum glass
            upl = LineString(up)
            fn = normals(front)
            for e, (p, n) in enumerate(((front[0], fn[0]), (front[-1], fn[-1]))):
                hit = LineString([p, (p[0] + n[0] * 15, p[1] + n[1] * 15)]).intersection(upl)
                if hit.is_empty: continue
                hp = min(([hit] if hit.geom_type == 'Point' else list(getattr(hit, 'geoms', []))),
                         key=lambda g: g.distance(Point(p)))
                qq = (hp.x, hp.y)
                dd = math.hypot(qq[0] - p[0], qq[1] - p[1])
                if dd < 0.5: continue
                qq = (p[0] + (qq[0] - p[0]) * (dd - 0.08) / dd, p[1] + (qq[1] - p[1]) * (dd - 0.08) / dd)
                K.wall_along(f'{nm}_end{e}', M['wall_paint'], [p, qq], 0.15, y, yc, inside=None, col=(lv == 'L2'))
            plates[lv + '_rooms'] = plates.get(lv + '_rooms', []) + [Polygon(front + [ (p[0], p[1]) for p in offset(front, ROOM_DEPTH + 3)[::-1]]).buffer(0)]

    # ---------------- magenta seating along the drum glass (one linked sofa mesh) ----------------
    sv = [(-1.0, 0.0, 0.0), (1.0, 0.0, 0.0), (-1.0, 0.85, 0.0), (1.0, 0.85, 0.0)]
    sofa_vs = []; sofa_fs = []
    def addbox(a0, a1, b0, b1, c0, c1):
        o = len(sofa_vs)
        sofa_vs.extend([(a, b, c) for a in (a0, a1) for b in (b0, b1) for c in (c0, c1)])
        sofa_fs.extend([tuple(o + i for i in f) for f in [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (1, 5, 7, 3)]])
    addbox(-1.0, 1.0, 0.0, 0.85, 0.0, 0.42)          # seat (front at lv 0.85 faces the void)
    addbox(-1.0, 1.0, 0.0, 0.22, 0.42, 0.85)         # back (toward the drum glass)
    sofa = lmesh('A_sofa_mesh', sofa_vs, sofa_fs, M['magenta'])
    upl = LineString(up); ns = 0
    for lv in LEVELS:
        y = G.Y(lv); rooms = unary_union(plates.get(lv + '_rooms', [])) if plates.get(lv + '_rooms') else None
        line = [p for p in resample(up, 0.5)]
        # drum_in_up runs E -> NW; its left normal points INTO the building: back of the sofa 0.75 m off the glass
        inner = offset(line, 0.75); ic = cumlen(inner)
        for k in range(6):
            s = ic[-1] * (0.18 + 0.13 * k + 0.03 * LEVELS.index(lv))
            (u, v), (du, dv) = at_s(inner, ic, s); L = math.hypot(du, dv); tu, tv = du / L, dv / L
            if not plates[lv].buffer(-0.6).contains(Point(u, v)): continue
            if rooms is not None and rooms.buffer(0.8).contains(Point(u, v)): continue
            # sofa local +X along t (local +lv = left normal of t = inward): back on the glass side, seat facing in
            d = (tu, tv)
            inst(f'A_{lv}_sofa_{k}', sofa, u, v, y, d); ns += 1
            if lv == 'L2':
                a = (u - d[0] * 1.0, v - d[1] * 1.0); b = (u + d[0] * 1.0, v + d[1] * 1.0)
                G.useg(f'COL_A_L2_sofa_{k}', None, a, b, 0.85, y, y + 0.85, side=1)
            if ns >= 30: break
    print('[atrium] sofas', ns)

    # ---------------- lime accent panels at balcony ends (on the lab wall, beside the junction) ----------------
    na = 0
    for lv, end in [('L3', 0), ('L4', 0), ('L5', 0), ('L6', 0), ('L3', 1), ('L5', 1)]:
        y = G.Y(lv); nxt = LEVELS.index(lv) + 1
        yc = (G.Y(LEVELS[nxt]) - G.Y('slab')) if nxt < len(LEVELS) else G.Y('ceiling')
        ed = edges[lv]; jp = ed[0] if end == 0 else ed[-1]
        uu = jp[0] - 1.4 if end == 0 else jp[0] + 1.4
        # point on IFACE at u = uu
        for i in range(len(ifc) - 1):
            if ifc[i][0] <= uu <= ifc[i + 1][0]:
                t = (uu - ifc[i][0]) / (ifc[i + 1][0] - ifc[i][0])
                a = (ifc[i][0] + (ifc[i + 1][0] - ifc[i][0]) * t, ifc[i][1] + (ifc[i + 1][1] - ifc[i][1]) * t)
                du, dv = ifc[i + 1][0] - ifc[i][0], ifc[i + 1][1] - ifc[i][1]; L = math.hypot(du, dv)
                tu, tv = du / L, dv / L; nu, nv = -tv, tu
                c = (a[0] + nu * (PLATE_OFF + 0.01), a[1] + nv * (PLATE_OFF + 0.01))
                G.useg(f'A_lime_{na}', M['accent_lime'], (c[0] - tu * 0.15, c[1] - tv * 0.15), (c[0] + tu * 0.15, c[1] + tv * 0.15),
                       0.04, y, yc, side=1)
                na += 1; break

    # ---------------- ceiling 27.85 with 3 oval skylight wells ----------------
    yc = G.Y('ceiling')
    wells = []
    for (cu, cv, a, b) in G.EXT['skylights_uv']:
        ov = Polygon(K.oval(cu, cv, a, b, 0.0, 32)).intersection(O)
        wells.append(max(_parts(ov), key=lambda p: p.area))
    ceil = O
    for w in wells: ceil = ceil.difference(w)
    slab_mm('A_ceiling', ceil, yc, yc + 0.06, M['wood'], M['wood'], M['wood'])
    for k, w in enumerate(wells):
        ring = list(orient(w, 1.0).exterior.coords)[:-1]
        ribbon(f'A_well_{k}', M['white'], ring, yc, 28.35, closed=True)
        flat(f'A_well_{k}_sky', M['light'], w, 28.35)
    # white bulkhead where the drum glass meets the ceiling
    ribbon('A_drum_bulkhead', M['white'], resample(up, 1.0), yc - 0.55, yc)
