"""Ruggles Station zone 'shell' (prefix SH_). Z1 shell: upper-level (C) decks, edges, railings, ceilings, columns, Forsyth lobby room, SE stair landing.
Brief: research/interiors/ruggles-station/zone-shell.md; notes: research/interiors/ruggles-station/shell-notes.md.
Rules: every object name starts with SH_ (helpers: COL_SH_*, WALK_SH_*, STAIR_SH_*); positions from G (georef)
only (G.node / G.vert / G.area / G.Y); materials from M only; geometry helpers from K (kit).

Sources per element (details and open questions in shell-notes.md):
  decks          G.area('main_deck' | 'busway_landing' | 'bridge_over_busway' | 'se_extension'); Forsyth head = vault band
                 V 5.5 (lane A's fan end VA) .. 13 (Forsyth July 2021 / arches July 2025 photos; GTFS E851 top at C)
  wells          GTFS top/bottom nodes of every flight (G.vert), width from plan.json + 0.15 m margin (brief default)
  shafts         2.4 x 2.4 m on the GTFS elevator nodes (brief)
  vault          lane A's barrel (Uc(V) +- VH, springing / crest G.Y), ribs on lane A's rib stations (every 6 m in V)
  columns        twin columns at the vault rib feet (arches July 2025, Wind Tunnel 2015, main level 2012)
  lobby          brief: U 52..71.5, V 4.6..13, doors at lane A's bay U 68.3, ceiling 3.6
r2 (research/interiors/ruggles-station/r2-upper-brief.md §3 Z1; user photos upper-01..05, 2026-12-21): NO glass at C (open
blue-steel bays + bar guards), light corrugated vault skin with bracing and twin-globe pendants, clerestory skylight bands
(Commons International Village photo), fluorescent strips, no skin over the SE extension, mural band at the SE end.
"""
import math

try:
    from shapely.geometry import Polygon, LineString, MultiPolygon, Point
    from shapely.ops import unary_union
    from shapely import affinity
except ImportError:  # pragma: no cover
    raise SystemExit('zone_shell needs shapely (pip install shapely)')

# ---------------------------------------------------------------- constants derived from georef / plan (no literals for levels)
MARGIN = 0.15            # well = flight footprint + 0.15 m (brief default)
SHAFT = 2.4              # elevator shaft footprint (brief)
BAND = 7.0               # deck half width in the vault band (plan.json bridge_over_busway / se_extension = Uc(V) +- 7.0)
COL_OFF = 6.6            # vault column centre line: inside the deck edge so the 0.3 m column stays on the deck
COL_R = 0.3              # column radius (brief: diameter 0.6, 12 sides)
TWIN = 0.45              # twin columns: +- 0.45 m in V around the rib station (photos: pairs ~1 m apart)
RIB_STEP = 3.0           # a rib on every lane A 3 m section (lead review r1: March 2025 shows ~2x lane A's rib density)
COL_STEP = 6.0           # twin columns on every other rib (V = VA + 6 k), as the photos show
VA, VB = 5.5, 110.7      # lane A vault ends (src/world/b/columbus/ruggles-station.js VA / VB)
SE_END = 110.3           # SE extension end (brief / plan.json se_extension)
VRISE = 6.6              # lane A vault rise (crest - springing)
# r2 (user photos 2026-12-21; derivations in shell-notes.md "r2")
CLR_W = 4.3              # clerestory skylight band, U-width outside the vault band (Commons "Ruggles Station seen from
                         # International Village": the glazed band's cross member at V 48 spans 4.3 m in U, scaled with lane
                         # A's 7 m roof pyramid in the same photo; +-1 m)
LAMP_STEP = 7.5          # twin-globe pendants on the ridge every 7.5 m in V = 8.6 m along the axis (brief "about every 9 m";
                         # upper-01 shows ~2.5 rib bays between lamps)
MURAL_H = 1.4            # SE-end mural band height: upper-02 band / (band + portal opening) = 0.31 of the springing height
                         # above C, scaled into lane A's 4.4 m (request #33)

_G = _M = _K = _bk = None


# ---------------------------------------------------------------- small geometry helpers (plan (U, V) space)
def _unit(du, dv):
    L = math.hypot(du, dv); return du / L, dv / L

AX = None   # vault axis direction (toward +V), set in build()

def band(v0, v1, half):
    G = _G
    return Polygon([(G.Uc(v0) - half, v0), (G.Uc(v1) - half, v1), (G.Uc(v1) + half, v1), (G.Uc(v0) + half, v0)])

def orect(flights, margin=MARGIN):
    """Oriented rectangle around one or more parallel flights [(top_uv, bottom_uv, width)].
    Returns (polygon corners [top-left, bottom-left, bottom-right, top-right], direction)."""
    du = sum(b[0] - a[0] for a, b, w in flights); dv = sum(b[1] - a[1] for a, b, w in flights)
    d = _unit(du, dv); n = (-d[1], d[0])
    o = flights[0][0]
    pr = lambda p: ((p[0] - o[0]) * d[0] + (p[1] - o[1]) * d[1], (p[0] - o[0]) * n[0] + (p[1] - o[1]) * n[1])
    s0 = min(pr(a)[0] for a, b, w in flights) - margin
    s1 = max(pr(b)[0] for a, b, w in flights) + margin
    c0 = min(min(pr(a)[1], pr(b)[1]) - w / 2 for a, b, w in flights) - margin
    c1 = max(max(pr(a)[1], pr(b)[1]) + w / 2 for a, b, w in flights) + margin
    P = lambda s, c: (o[0] + d[0] * s + n[0] * c, o[1] + d[1] * s + n[1] * c)
    return [P(s0, c0), P(s1, c0), P(s1, c1), P(s0, c1)], d

def square(c, side):
    u, v = c; h = side / 2
    return [(u - h, v - h), (u + h, v - h), (u + h, v + h), (u - h, v + h)]

def lines_of(geom):
    if geom.is_empty: return []
    if geom.geom_type == 'LineString': return [list(geom.coords)]
    if hasattr(geom, 'geoms'):
        out = []
        for g in geom.geoms: out += lines_of(g)
        return out
    return []

def polys_of(geom):
    if geom.is_empty: return []
    if geom.geom_type == 'Polygon': return [geom]
    if hasattr(geom, 'geoms'):
        out = []
        for g in geom.geoms: out += polys_of(g)
        return out
    return []

def clip_line(pts, keep, min_len=0.3):
    """polyline pts clipped to geometry `keep`; returns list of polylines"""
    out = []
    for l in lines_of(LineString(pts).intersection(keep)):
        if LineString(l).length >= min_len: out.append(l)
    return out


# ---------------------------------------------------------------- mesh helpers (visible only)
def _beams(name, mat, segs, w=0.2, h=0.2):
    """one mesh of 4-sided box beams between 3D plan points ((u, v, y), (u, v, y)); w horizontal, h normal"""
    import bpy, bmesh
    G = _G
    me = bpy.data.meshes.new(name); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    bm = bmesh.new()
    for a, b in segs:
        ax, az = G.W(a[0], a[1]); bx, bz = G.W(b[0], b[1])
        A = (ax, -az, a[2]); B = (bx, -bz, b[2])          # Blender coords
        d = [B[i] - A[i] for i in range(3)]; L = math.sqrt(sum(c * c for c in d))
        if L < 1e-4: continue
        d = [c / L for c in d]
        s = (d[1], -d[0], 0.0); ls = math.hypot(s[0], s[1])
        s = (1.0, 0.0, 0.0) if ls < 1e-6 else (s[0] / ls, s[1] / ls, 0.0)
        up = (s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0])
        vs = []
        for P in (A, B):
            for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                vs.append(bm.verts.new(tuple(P[k] + s[k] * w / 2 * i + up[k] * h / 2 * j for k in range(3))))
        for k in range(4):
            q = (k + 1) % 4
            bm.faces.new((vs[k], vs[q], vs[4 + q], vs[4 + k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    if mat is not None: me.materials.append(mat)
    return o

def _strips(name, mat, segs, w, normal=None):
    """r2 budget helper: one flat quad (2 tris, double-sided material) per member instead of a 4-sided box (8 tris).
    Each member lies in the plane with normal `normal` (plan/height vector (du, dv, dy)); items may carry their own
    normal as a 3rd element. Used for truss webs, bars and other thin members seen roughly face-on."""
    import bpy, bmesh
    G = _G
    def bl(vec):                          # plan/height vector -> Blender vector
        du, dv, dy = vec
        dx = du * G.TU[0] + dv * G.NV[0]; dz = du * G.TU[1] + dv * G.NV[1]
        return (dx, -dz, dy)
    me = bpy.data.meshes.new(name); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    bm = bmesh.new()
    for it in segs:
        a, b = it[0], it[1]; n = bl(it[2] if len(it) > 2 else normal)
        ax, az = G.W(a[0], a[1]); bx, bz = G.W(b[0], b[1])
        A = (ax, -az, a[2]); B = (bx, -bz, b[2])
        d = [B[i] - A[i] for i in range(3)]
        sv = (d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0])
        L = math.sqrt(sum(c * c for c in sv))
        if L < 1e-6: continue
        sv = [c / L * w / 2 for c in sv]
        q = [bm.verts.new(tuple(P[k] + sg * sv[k] for k in range(3))) for P, sg in ((A, -1), (B, -1), (B, 1), (A, 1))]
        bm.faces.new(q)
    bm.to_mesh(me); bm.free()
    if mat is not None: me.materials.append(mat)
    return o

def _cyl(name, mat, u, v, y0, y1, r=COL_R, n=12):
    G = _G
    poly = [(u + r * math.cos(2 * math.pi * k / n), v + r * math.sin(2 * math.pi * k / n)) for k in range(n)]
    return G.uprism(name, mat, poly, y0, y1)

def _seg_c(name, mat, a, b, t, y0, y1):
    """box along a->b centred on the segment (thickness t split both sides)"""
    G = _G
    du, dv = _unit(b[0] - a[0], b[1] - a[1]); n = (-dv, du)
    a2 = (a[0] - n[0] * t / 2, a[1] - n[1] * t / 2); b2 = (b[0] - n[0] * t / 2, b[1] - n[1] * t / 2)
    return G.useg(name, mat, a2, b2, t, y0, y1, side=1)

def _col_c(name, a, b, t, y0, y1):
    return _seg_c('COL_' + name, None, a, b, t, y0, y1)

_FLOOR = [None]
def _guard_col(name, a, b, y0, y1, t=0.35):
    """edge collider whose inner face is the edge line, thickness t on the side away from the floor (no thin walls:
    a 0.1 m box between a column and the edge can be tunnelled by the player's 0.35 m circle push-out)"""
    G = _G
    du, dv = _unit(b[0] - a[0], b[1] - a[1]); n = (-dv, du)
    m = ((a[0] + b[0]) / 2 + n[0] * 0.25, (a[1] + b[1]) / 2 + n[1] * 0.25)
    side = -1 if (_FLOOR[0] is not None and _FLOOR[0].contains(Point(m))) else 1
    return G.useg('COL_' + name, None, a, b, t, y0, y1, side=side)


# ---------------------------------------------------------------- WALK_ strips along any plan direction
_walk_n = [0]
def walk_strips(name, geom, d, y, step=0.5, top_t=0.05, ov=0.03):
    """WALK_ boxes covering geom (shapely, plan UV) with strips parallel to direction d (unit plan vector)."""
    G = _G
    n = (-d[1], d[0])
    rot = affinity.affine_transform(geom, [d[0], d[1], n[0], n[1], 0, 0])   # (a, b) = (p.d, p.n)
    k = 0
    for poly in polys_of(rot):
        a0, b0, a1, b1 = poly.bounds
        ns = max(1, int(math.ceil((b1 - b0) / step)))
        for s in range(ns):
            lo = b0 + s * (b1 - b0) / ns; hi = b0 + (s + 1) * (b1 - b0) / ns; bm = (lo + hi) / 2
            cut = LineString([(a0 - 1, bm), (a1 + 1, bm)]).intersection(poly)
            for l in lines_of(cut):
                (pa, _), (pb, _) = l[0], l[-1]
                if pa > pb: pa, pb = pb, pa
                if pb - pa < 0.3: continue
                oa = ov if s > 0 else 0.0; ob = ov if s < ns - 1 else 0.0
                bs = lo - oa; wdt = (hi + ob) - bs
                A = (d[0] * pa + n[0] * bs, d[1] * pa + n[1] * bs)
                B = (d[0] * pb + n[0] * bs, d[1] * pb + n[1] * bs)
                G.useg(f'WALK_{name}_{k}', None, A, B, wdt, y - top_t, y, side=1); k += 1
    _walk_n[0] += k
    return k


# ---------------------------------------------------------------- slabs from shapely polygons
def slab_geom(name, mat, geom, y0, y1):
    K = _K
    for i, p in enumerate(polys_of(geom)):
        p = p.simplify(0.005)
        if p.area < 0.05: continue
        outer = list(p.exterior.coords)[:-1]
        holes = [list(r.coords)[:-1] for r in p.interiors]
        K.slab(f'{name}_{i}', mat, outer, holes, y0, y1)


# ---------------------------------------------------------------- open bays / guards (r2: NO glass anywhere at C)
def bars(name, pts, y, h=1.07, step=0.3):
    """vertical-bar balustrade (r2 brief §3 Z1.1): `grille` bars every ~0.3 m + bottom rail, stainless top rail; visible only"""
    M, K = _M, _K
    segs, tops = [], []
    for a, b in zip(pts, pts[1:]):
        if math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-3: continue
        n = (-(b[1] - a[1]), b[0] - a[0], 0.0)                     # the guard's vertical plane
        segs.append(((a[0], a[1], y + 0.1), (b[0], b[1], y + 0.1), n))
        tops.append(((a[0], a[1], y + h - 0.03), (b[0], b[1], y + h - 0.03)))
        for (u, v) in K.resample([a, b], step):
            segs.append(((u, v, y), (u, v, y + h - 0.05), n))
    if segs: _strips(f'{name}_bars', M['grille'], segs, 0.035)
    if tops: _beams(f'{name}_top', M['stainless'], tops, 0.07, 0.05)

def open_bays(name, pts, y0, y1, post=3.0, guard=True, col=True, col_h=None):
    """open bay frame: blue steel posts every `post` m + head beam at y1 (+ bar guard 1.07); COL_ along it as r1"""
    M, K = _M, _K
    segs = []
    for a, b in zip(pts, pts[1:]):
        segs.append(((a[0], a[1], y1 - 0.12), (b[0], b[1], y1 - 0.12)))
    for (u, v) in K.resample(pts, post):
        segs.append(((u, v, y0), (u, v, y1)))
    _beams(f'{name}_frame', M['steel_green'], segs, 0.2, 0.24)
    if guard: bars(f'{name}_guard', pts, y0)
    if col:
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            if math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-3: continue
            _guard_col(f'{name}_{i}', a, b, y0, col_h if col_h else y1)

def rail(name, pts, y, h=1.07, kind='bars'):
    """guards: 'bars' 1.07 m vertical-bar balustrade (r2, replaces r1's glass rails), 'grid' tall grid-framed bays on a low
    kerb (bridge sides, user photo upper-01; r1 had glass infill), 'parapet' solid dark-tile parapet (Forsyth well)"""
    M, K = _M, _K
    if kind == 'parapet':
        # solid parapet clad in dark tile with a stainless cap (Forsyth July 2021 photo; lead review r1)
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            if math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-3: continue
            _seg_c(f'{name}_wall_{i}', M['grille'], a, b, 0.2, y, y + h - 0.05)
            _seg_c(f'{name}_cap_{i}', M['stainless'], a, b, 0.26, y + h - 0.05, y + h)
    elif kind == 'bars':
        bars(name, pts, y, h)
    else:
        # bridge sides (user photo upper-01, Wind Tunnel 2015): light-grey kerb wall ~0.45 m, then a grid of dark bars
        # (verticals ~0.75 m, rails at 1.07 / 1.6 / 2.1 / top) up to h; blue posts every 3 m. Open: no panes.
        KERB = 0.45
        segs, posts = [], []
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            if math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-3: continue
            _seg_c(f'{name}_kerb_{i}', M['concrete'], a, b, 0.2, y, y + KERB)
            n = (-(b[1] - a[1]), b[0] - a[0], 0.0)
            for yy in (y + KERB, y + 1.07, y + 1.6, y + 2.1, y + h - 0.04):
                segs.append(((a[0], a[1], yy), (b[0], b[1], yy), n))
            for (u, v) in K.resample([a, b], 0.75):
                segs.append(((u, v, y + KERB), (u, v, y + h), n))
            for (u, v) in K.resample([a, b], 3.0):
                posts.append(((u, v, y + KERB), (u, v, y + h + 0.1)))
        _strips(f'{name}_grid', M['grille'], segs, 0.05)
        _beams(f'{name}_post', M['steel_green'], posts, 0.14, 0.14)
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        if math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-3: continue
        _guard_col(f'{name}_{i}', a, b, y, y + h)


# ================================================================ build
def build(bk, G, M, K):
    global _G, _M, _K, _bk, AX
    _G, _M, _K, _bk = G, M, K, bk
    AX = _unit(-0.5533, 1.0)          # d Uc / dV of georef.Uc: vault axis toward +V (SE)
    C = G.Y('C'); DECK = G.Y('deck'); F = G.Y('F')
    SPR = G.Y('vault_spring'); ROOF = G.Y('roof_soffit')
    CEIL = ROOF - 0.1                 # main-deck ceiling just under lane A's soffit (brief: 7.7)
    stats = {}

    # ------------------------------------------------------------ floor regions
    main = Polygon(G.area('main_deck'))
    land = Polygon(G.area('busway_landing'))
    bridge = Polygon(G.area('bridge_over_busway'))
    se = Polygon(G.area('se_extension'))
    head = band(VA, 13.0, BAND)       # Forsyth head under the fan window (see notes Q1)
    vb = G.vert
    n728 = G.node('node-728-lobby')
    # E728 sits just W of the bridge (GTFS): a 0.5 m stub links its door face to the deck edge
    stub = Polygon([(n728[0] + SHAFT / 2 - 0.1, n728[1] - SHAFT / 2), (G.Uc(n728[1]) - BAND + 0.3, n728[1] - SHAFT / 2),
                    (G.Uc(n728[1]) - BAND + 0.3, n728[1] + SHAFT / 2), (n728[0] + SHAFT / 2 - 0.1, n728[1] + SHAFT / 2)])
    floor0 = unary_union([main, land, bridge, se, head, stub])

    # ------------------------------------------------------------ wells (Z2 flights) and shafts
    # Z2's published flight / well geometry (research/interiors/ruggles-station/circulation-geometry.json) when present,
    # so the holes match its flights; otherwise the GTFS records (G.vert). Never required.
    z2 = _z2(G)
    def fl(vid):
        r = vb(vid); z = z2.get(vid, {})
        return (tuple(z.get('top_uv', r['uv_top'])), tuple(z.get('foot_uv', r['uv_bottom'])), z.get('width', r['width']))
    def zwell(key, flights):
        w = z2.get('well_' + key, {})
        if 'rect_uv' in w:
            p = [tuple(q) for q in w['rect_uv']]; return p, _unit(p[1][0] - p[0][0], p[1][1] - p[0][1])
        return orect(flights)
    wells = {
        'OLN': zwell('OLN', [fl('S_OLN'), fl('ESC137')]),
        'OLS': zwell('OLS', [fl('S_OLS'), fl('ESC136')]),
        'CR': zwell('CR', [fl('S_CR')]),
        'FOR': orect([fl('S_FORSYTH'), fl('ESC138')]),
    }
    # every other C-level flight Z2 publishes (r2: the bus and Columbus flights are being turned sideways by
    # circulation-r2 and may be renamed / split): a published well_<id> rect wins, else an oriented rect around the flight.
    # Holes are cut only where the rect overlaps the deck (a head eating the deck edge); the guards are clipped by the
    # whole footprint (`fp`) so every flight leaves its edge through a gap.
    grouped = {'S_OLN', 'ESC137', 'S_OLS', 'ESC136', 'S_CR', 'S_FORSYTH', 'ESC138', 'S_OLEXIT'}
    fp = []
    recs = {v['id']: {'top_uv': v['uv_top'], 'foot_uv': v['uv_bottom'], 'width': v['width']}
            for v in G.PLAN['vertical'] if v.get('uv_top') and v.get('uv_bottom')} if not z2 else {}
    recs.update(z2)
    for vid, r in sorted(recs.items()):
        if vid in grouped or not isinstance(r, dict) or 'top_uv' not in r or 'foot_uv' not in r: continue
        if floor0.distance(Point(r['top_uv'])) > 1.5: continue          # not a C-level head
        try: w = r.get('width') or vb(vid)['width']
        except StopIteration: w = 1.2                                   # escalator default (plan.json ESC widths)
        wrec = z2.get('well_' + vid) or z2.get('well_' + vid.replace('S_', '', 1)) or {}   # well_BUSA for S_BUSA ...
        rect = wrec.get('rect_uv')
        p = [tuple(q) for q in rect] if rect else orect([(tuple(r['top_uv']), tuple(r['foot_uv']), w)])[0]
        if Polygon(p).intersection(floor0.buffer(-0.3)).area > 0.5:    # (a 0.15 m top-margin sliver is not a hole)
            wells[vid] = (p, _unit(r['foot_uv'][0] - r['top_uv'][0], r['foot_uv'][1] - r['top_uv'][1]))
        else:
            fp.append(Polygon(p))
    stats['flights'] = sorted(k for k in wells) + ['(edge) %d' % len(fp)]
    shafts = {e: square(tuple(z2.get(e, {}).get('c', G.node(f'node-{e[1:]}-{"top" if e == "E851" else "lobby"}'))), SHAFT)
              for e in ('E850', 'E849', 'E848', 'E728', 'E851')}
    holes = unary_union([Polygon(p) for p, d in wells.values()] + [Polygon(p) for p in shafts.values()])
    floor = floor0.difference(holes)
    _FLOOR[0] = unary_union([floor, Polygon([(20.0, 11.5), (68.0, 11.5), (68.0, 13.0), (20.0, 13.0)])])  # + kerb
    vault_band = band(VA - 1, SE_END + 1, BAND + 0.01)
    warm = floor.intersection(vault_band)
    grey = floor.difference(vault_band)

    # visible deck slabs (soffit = C - deck, seen from the busway)
    slab_geom('SH_deck_paver', M['paver'], grey, C - DECK, C)
    slab_geom('SH_deck_warm', M['paver_warm'], warm, C - DECK, C)
    # the two strip families overlap 0.4 m across the band edge (same height): no sawtooth gaps between them
    nw = walk_strips('SH_deck', grey.buffer(0.4, join_style=2).intersection(floor), (1.0, 0.0), C, step=0.6)
    nw += walk_strips('SH_vault', warm.buffer(0.4, join_style=2).intersection(floor), AX, C, step=0.5)
    stats['walk_C'] = nw

    # where edge guards may stand: the plan polygons are ~0.05 m inside Uc +- 7.0 (rounded xz), holes cut the guards
    keep = floor0.buffer(0.1).difference(unary_union([holes] + fp).buffer(0.3, join_style=2))   # 0.3 m clear of flight tops (outward COL corners)

    # ------------------------------------------------------------ edges
    Uc = G.Uc
    # SW (U 1.5) and NE (U 68.1) faces of the main deck (r1: glass to 2.4 m; r2: open bays, user: no glass at C)
    (mu0, mv0), (mu1, _), (_, mv1) = (1.5, 13.0), (68.1, 13.0), (0, 48.0)
    md = G.area('main_deck'); mu0 = min(p[0] for p in md); mu1 = max(p[0] for p in md)
    mv0 = min(p[1] for p in md); mv1 = max(p[1] for p in md)
    # r2: open bays (blue posts every 3 m = every other r1 mullion, head beam at r1's C + 2.4) + bar guard; COL_ as r1
    for tag, u in (('sw', mu0), ('ne', mu1)):
        for i, l in enumerate(clip_line([(u, mv0), (u, mv1)], keep)):
            open_bays(f'SH_edge_{tag}_{i}', l, C, C + 2.4)
    # SE edge of the main deck outside the landing
    ld = G.area('busway_landing'); lu0 = min(p[0] for p in ld); lu1 = max(p[0] for p in ld); lv1 = max(p[1] for p in ld)
    for i, l in enumerate(clip_line([(mu0, mv1), (lu0, mv1)], keep) + clip_line([(lu1, mv1), (mu1, mv1)], keep)):
        rail(f'SH_rail_se_{i}', l, C)
    # landing ends and its SE edge outside the bridge
    edges = [[(lu0, mv1), (lu0, lv1)], [(lu1, mv1), (lu1, lv1)],
             [(lu0, lv1), (Uc(lv1) - BAND, lv1)], [(Uc(lv1) + BAND, lv1), (lu1, lv1)]]
    k = 0
    for e in edges:
        for l in clip_line(e, keep):
            rail(f'SH_rail_land_{k}', l, C); k += 1
    # bridge sides V lv1..89.8 (framed mesh panels, Wind Tunnel 2015), with a gap at E728 (SW side); S_BUSB clips itself
    bv1 = max(p[1] for p in G.area('bridge_over_busway'))
    gap728 = Polygon(square(n728, SHAFT)).buffer(0.0).union(stub).buffer(0.05)
    k = 0
    for sgn, tag in ((-1, 'sw'), (1, 'ne')):
        line = [(Uc(lv1) + sgn * BAND, lv1), (Uc(bv1) + sgn * BAND, bv1)]
        for l in clip_line(line, keep.difference(gap728) if sgn < 0 else keep):
            rail(f'SH_bridge_{tag}_{k}', l, C, h=2.6, kind='grid'); k += 1
    # E728 stub ends
    for vv in (n728[1] - SHAFT / 2, n728[1] + SHAFT / 2):
        _guard_col(f'SH_e728stub_{int(vv * 10)}', (n728[0] + SHAFT / 2 - 0.1, vv), (Uc(vv) - BAND + 0.3, vv), C, C + 1.1)
    # SE extension sides (lane A glazes them at +-7.35): colliders only, 2 m; SE end outside the stair (Uc +- 6)
    # r2: + visible bar guards (lane A's side glazing is request #36; drop to the plaza). Lines are clipped by every flight
    # footprint (`keep`), so sideways Columbus flights (circulation-r2) and the straight r1 one both get their gaps.
    k = 0
    for sgn in (-1, 1):
        for l in clip_line([(Uc(bv1) + sgn * BAND, bv1), (Uc(SE_END) + sgn * BAND, SE_END)], keep):
            bars(f'SH_se_side_{k}', l, C)
            for i, (a, b) in enumerate(zip(l, l[1:])): _guard_col(f'SH_se_side_{k}_{i}', a, b, C, C + 2.0)
            k += 1
    for l in clip_line([(Uc(SE_END) - BAND, SE_END), (Uc(SE_END) + BAND, SE_END)], keep):
        bars(f'SH_se_end_{k}', l, C)
        for i, (a, b) in enumerate(zip(l, l[1:])): _guard_col(f'SH_se_end_{k}_{i}', a, b, C, C + 2.0)
        k += 1
    # Forsyth head: glazed sides (photo Forsyth July 2021: glazing + mesh), collider at the fan window (lane A's)
    # r2: open bays + bar guard (no glass); COL_ as r1 (lane A's upper busway road lies outside)
    for sgn, tag in ((-1, 'sw'), (1, 'ne')):
        open_bays(f'SH_head_{tag}', [(Uc(VA) + sgn * BAND, VA), (Uc(13.0) + sgn * BAND, 13.0)], C, ROOF - 0.1)
    _guard_col('SH_head_fan', (Uc(VA) - BAND, VA), (Uc(VA) + BAND, VA), C, C + 2.5)

    # NW face V 13 toward the upper busway: glazing with a door pair at the upper-busway anchor (G.DOORS)
    du = G.DOORS['upper_busway']['in'][0]; DW = 2.0
    hu0, hu1 = Uc(13.0) - BAND, Uc(13.0) + BAND
    # r2: open bays (posts every 3 m, head beam under the ceiling) + bar guard, open door bay at the anchor; COL_ as r1
    for i, seg in enumerate([[(mu0, mv0), (du - DW / 2, mv0)], [(du + DW / 2, mv0), (hu0, mv0)], [(hu1, mv0), (mu1, mv0)]]):
        open_bays(f'SH_nw_{i}', seg, C, ROOF - 0.1)
    # door frame + transom above the pair
    _beams('SH_nw_door', M['stainless'], [((du - DW / 2, mv0, C), (du - DW / 2, mv0, C + 2.4)),
                                          ((du + DW / 2, mv0, C), (du + DW / 2, mv0, C + 2.4)),
                                          ((du - DW / 2, mv0, C + 2.4), (du + DW / 2, mv0, C + 2.4))], 0.15, 0.15)
    # kerb strip outside (V 11.5..13, U 20..68) minus the Forsyth head; COL_ at its outer edge
    kerb = Polygon([(20.0, 11.5), (68.0, 11.5), (68.0, mv0), (20.0, mv0)]).difference(head.buffer(0.05))
    slab_geom('SH_kerb', M['concrete'], kerb, C - DECK, C)
    walk_strips('SH_kerb', kerb.union(Polygon([(20.0, mv0 - 0.1), (68.0, mv0 - 0.1), (68.0, mv0 + 0.3), (20.0, mv0 + 0.3)])).intersection(
        unary_union([kerb, floor]).buffer(0.31, join_style=2)).difference(head), (1.0, 0.0), C, step=0.75)
    for i, p in enumerate(polys_of(kerb)):
        xs = sorted(c[0] for c in p.exterior.coords)
        u0, u1 = xs[0], xs[-1]
        hl = [c for c in clip_line([(u0, 11.5), (u1, 11.5)], p.buffer(0.01), 0.1)]
        for j, l in enumerate(hl): K.col_along(f'SH_kerb_out_{i}_{j}', l, C, C + 1.2, t=0.15)
    _col_c('SH_kerb_end_sw', (20.0, 11.5), (20.0, mv0), 0.15, C, C + 1.2)
    _col_c('SH_kerb_end_ne', (68.0, 11.5), (68.0, mv0), 0.15, C, C + 1.2)

    # ------------------------------------------------------------ well guards (3 sides; the top edge stays open) + shafts
    k = 0
    for wid, (p, d) in wells.items():
        others = unary_union([Polygon(q) for w2, (q, _) in wells.items() if w2 != wid] + [Polygon(q) for q in shafts.values()])
        for l in clip_line([p[0], p[1], p[2], p[3]], floor0.buffer(0.1).difference(others)):
            if wid == 'FOR': rail(f'SH_well_{wid}_{k}', l, C, h=1.1, kind='parapet')
            else: rail(f'SH_well_{wid}_{k}', l, C, kind='bars')
            k += 1
    for e, sq in shafts.items():
        others = unary_union([Polygon(q) for q, _ in wells.values()] + [Polygon(q) for e2, q in shafts.items() if e2 != e])
        for l in clip_line(sq + [sq[0]], floor0.buffer(0.1).difference(others)):
            for i, (a, b) in enumerate(zip(l, l[1:])):
                if math.hypot(b[0] - a[0], b[1] - a[1]) < 0.05: continue
                G.useg(f'COL_SH_shaft_{e}_{k}_{i}', None, a, b, 0.1, C, C + 2.5, side=1)
            k += 1

    # ------------------------------------------------------------ columns at the vault rib feet (twin), C .. springing
    ribs = []
    V = VA + RIB_STEP
    while V < VB - 0.5:
        ribs.append(V); V += RIB_STEP
    cstations = [V for V in ribs if abs(((V - VA) / COL_STEP) - round((V - VA) / COL_STEP)) < 1e-6]
    ncol = 0
    colk = floor.buffer(0.01)
    wellg = unary_union([Polygon(p) for p, d in wells.values()] + fp)
    for Vr in cstations:
        if Vr > bv1: continue                                   # SE extension: lane A's posts (notes)
        for sgn in (-1, 1):
            for dv in (-TWIN, TWIN):
                v = Vr + dv; u = Uc(v) + sgn * COL_OFF
                if not colk.contains(Point(u, v).buffer(COL_R)): continue
                if gap728.distance(Point(u, v)) < 0.9: continue        # keep the E728 door approach clear
                if wellg.distance(Point(u, v)) < COL_R + 0.6: continue  # keep flight tops / well edges passable
                nm = f'SH_col_{int(Vr)}_{"n" if sgn > 0 else "s"}{"a" if dv < 0 else "b"}'
                _cyl(nm, M['stainless'], u, v, C, SPR)
                G.ubox('COL_' + nm, None, u - COL_R, u + COL_R, C, SPR, v - COL_R, v + COL_R)
                ncol += 1
    stats['columns'] = ncol

    # longitudinal Warren truss along both vault column lines (Wind Tunnel 2015), VA .. bridge end
    segs = []
    for sgn in (-1, 1):
        L = (bv1 - VA) * math.hypot(0.5533, 1.0); n = int(L / 1.6)
        pts = [(Uc(VA + (bv1 - VA) * i / n) + sgn * COL_OFF, VA + (bv1 - VA) * i / n) for i in range(n + 1)]
        yt, yb = SPR - 0.05, SPR - 0.9
        for i in range(n):
            a, b = pts[i], pts[i + 1]
            segs.append(((a[0], a[1], yt), (b[0], b[1], yt)))
            segs.append(((a[0], a[1], yb), (b[0], b[1], yb)))
            if i % 2 == 0: segs.append(((a[0], a[1], yb), (b[0], b[1], yt)))
            else: segs.append(((a[0], a[1], yt), (b[0], b[1], yb)))
    _strips('SH_vault_truss', M['steel_green'], segs, 0.18, (1.0, 0.5533, 0.0))

    # fascia beams along the vault column lines over the main deck + landing (main level 2012, March 2025 2)
    for sgn, tag in ((-1, 's'), (1, 'n')):
        a = (Uc(mv0) + sgn * COL_OFF, mv0); b = (Uc(lv1) + sgn * COL_OFF, lv1)
        for i, l in enumerate(clip_line([a, b], keep)):
            for j, (p, q) in enumerate(zip(l, l[1:])):
                _seg_c(f'SH_fascia_{tag}_{i}_{j}', M['fascia'], p, q, 0.6, C + 2.9, C + 3.4)

    # ------------------------------------------------------------ vault ceiling: light corrugated skin + white arched truss ribs
    # r2: the skin stops at the bridge end V 89.8: the SE extension shows lane A's glazed vault (user photo upper-02)
    _vault_panels(G, M, SPR, bv1)
    _vault_r2(G, M, SPR, ribs, bv1)
    # r2: lighter ribs (user photos upper-01/03: a white arch member with a thin inner chord and web, not a deep truss)
    segs, thin = [], []
    NS = 16; Ro, Ri = G.VH - 0.2, G.VH - 0.6; ro, ri = VRISE - 0.2, VRISE - 0.6
    for Vr in ribs:
        po = [(Uc(Vr) + Ro * math.cos(math.pi * k / NS), Vr, SPR + ro * math.sin(math.pi * k / NS)) for k in range(NS + 1)]
        pi_ = [(Uc(Vr) + Ri * math.cos(math.pi * k / NS), Vr, SPR + ri * math.sin(math.pi * k / NS)) for k in range(NS + 1)]
        for k in range(NS):
            segs.append((po[k], po[k + 1])); thin.append((pi_[k], pi_[k + 1]))
            thin.append((po[k], pi_[k + 1]) if k % 2 == 0 else (pi_[k], po[k + 1]))
    _beams('SH_vault_ribs', M['steel_white'], segs, 0.2, 0.22)
    _strips('SH_vault_ribs_web', M['steel_white'], thin, 0.08, (0.0, 1.0, 0.0))

    # ------------------------------------------------------------ clerestory skylight bands along both vault sides (r2)
    rv0 = mv0                                                     # lane A's main roof RV0 = 13 = main-deck NW face
    _clerestory(G, M, SPR, CEIL, rv0, bv1, ribs)

    # ------------------------------------------------------------ main-deck truss ceiling (outside vault + clerestory band)
    ceil = main.difference(band(VA - 1, SE_END + 1, G.VH + CLR_W))
    _ceiling(G, M, ceil, CEIL, mu0, mu1, mv0, mv1)

    # ------------------------------------------------------------ SE end: mural band over the open portal (r2, upper-02)
    _mural(G, M, SPR)

    # ------------------------------------------------------------ Forsyth lobby (F)
    _lobby(G, M, K, F, wells['FOR'][0], shafts['E851'])
    print(f'[zone shell] walk strips {stats["walk_C"]}, columns {stats["columns"]}, ribs {len(ribs)}')


def _z2(G):
    import json
    try:
        return json.loads((G.RDIR / 'circulation-geometry.json').read_text())
    except Exception:
        return {}


def _vault_panels(G, M, SPR, vend):
    """light corrugated metal skin 0.1 m inside lane A's vault (sections at constant V like lane A), double-sided,
    VA .. vend (r2: the bridge end V 89.8; the SE extension is lane A's glazed vault, user photo upper-02)"""
    import bpy, bmesh
    NS = 16; R = G.VH - 0.1; rise = VRISE - 0.1
    Vs = []; V = VA + 0.1
    while V < vend - 0.1: Vs.append(V); V += 3.0
    Vs.append(vend)
    me = bpy.data.meshes.new('SH_vault_panels'); o = bpy.data.objects.new('SH_vault_panels', me)
    bpy.context.collection.objects.link(o)
    bm = bmesh.new(); rows = []
    for V in Vs:
        row = []
        for k in range(NS + 1):
            u = G.Uc(V) + R * math.cos(math.pi * k / NS); y = SPR + rise * math.sin(math.pi * k / NS)
            x, z = G.W(u, V); row.append(bm.verts.new((x, -z, y)))
        rows.append(row)
    for i in range(len(rows) - 1):
        for k in range(NS):
            q = (rows[i][k], rows[i + 1][k], rows[i + 1][k + 1], rows[i][k + 1])
            bm.faces.new(q)
    # duplicate with flipped winding (seen from inside and through lane A's glass from outside)
    for f in list(bm.faces):
        try: bm.faces.new(list(reversed(f.verts)))
        except ValueError: pass
    bm.to_mesh(me); bm.free()
    me.materials.append(M['vault_panel'])


def _globes(name, mat, centres, r):
    """low-poly spheres (icosphere, 1 subdivision = 80 tris) at plan/height centres (u, v, y)"""
    import bpy, bmesh
    from mathutils import Matrix
    G = _G
    me = bpy.data.meshes.new(name); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    bm = bmesh.new()
    for (u, v, y) in centres:
        x, z = G.W(u, v)
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r, matrix=Matrix.Translation((x, -z, y)))
    bm.to_mesh(me); bm.free()
    me.materials.append(mat)
    return o


def _vault_r2(G, M, SPR, ribs, vend):
    """r2 vault details (user photos upper-01 / upper-03): fine longitudinal corrugation lines on the light skin, thin white
    diagonal truss bracing between the ribs, twin-globe pendant lamps on the ridge."""
    Uc = G.Uc
    R = G.VH - 0.13; rise = VRISE - 0.13
    # corrugation: straight lines along the (skewed) barrel at fixed arc parameter (u = Uc(V) + R cos t is linear in V)
    segs = []
    NL = 40
    for i in range(1, NL):
        t = math.pi * i / NL
        a = (Uc(VA + 0.1) + R * math.cos(t), VA + 0.1, SPR + rise * math.sin(t))
        b = (Uc(vend) + R * math.cos(t), vend, SPR + rise * math.sin(t))
        segs.append((a, b, (math.cos(t), 0.0, math.sin(t))))
    _strips('SH_vault_corr', M['fascia'], segs, 0.05)
    # diagonal bracing in each skin bay (between consecutive ribs up to vend): zigzag of thin white tubes on the rib's
    # outer chord radius at every other arc station (upper-01: V / X tubes from rib to rib)
    NS = 16; Ro = G.VH - 0.25; ro = VRISE - 0.25
    P = lambda V, k: (Uc(V) + Ro * math.cos(math.pi * k / NS), V, SPR + ro * math.sin(math.pi * k / NS))
    segs = []
    rb = [VA + 0.1] + [V for V in ribs if V < vend] + [vend]
    for j, (v0, v1) in enumerate(zip(rb, rb[1:])):
        if v1 - v0 < 1.0: continue
        for k in range(2, NS - 1, 2):
            t = math.pi * (k + 0.5) / NS; nr = (math.cos(t), 0.0, math.sin(t))
            if (k // 2 + j) % 2: segs.append((P(v0, k), P(v1, k + 1), nr))
            else: segs.append((P(v0, k + 1), P(v1, k), nr))
    _strips('SH_vault_brace', M['steel_white'], segs, 0.08)
    # twin-globe pendants under the crest (stem + cross arm stainless, two `light` globes across the axis)
    crest = SPR + VRISE - 0.1
    stems, globes = [], []
    V = VA + LAMP_STEP / 2
    while V < VB - 1.0:                    # the pendants continue under the glazed SE extension (upper-02)
        u = Uc(V); yb = crest - 1.6
        stems.append(((u, V, crest), (u, V, yb)))
        stems.append(((u - 0.42, V, yb), (u + 0.42, V, yb)))
        globes += [(u - 0.42, V, yb - 0.35), (u + 0.42, V, yb - 0.35)]
        V += LAMP_STEP
    _beams('SH_lamp_stems', M['stainless'], stems, 0.06, 0.06)
    _globes('SH_lamp_globes', M['light'], globes, 0.35)


def _clerestory(G, M, SPR, CEIL, v0, v1, ribs):
    """sloped clerestory skylights along both vault sides (Commons International Village photo; user photos upper-01/03/05),
    fitted under lane A's roof (#33: the real band rises ~1.6 m from the flat roof to the vault springing; lane A's roof slab
    fills 7.8..9.0 outside the vault band, so the sloped glass would be hidden there):
      - a slightly raked light band in the 1.3 m gap between our ceiling (CEIL) and the springing at the band edge,
      - a flat light band CLR_W wide outside the band edge just under lane A's soffit,
      - blue steel trusses across it at every rib station, strutted to the column tops; blue mullions;
      - an edge girder with fluorescent strips where the band meets the flat truss ceiling (upper-05 junction).
    Skylight surfaces use `light` (emissive), never `glass` (r2 brief)."""
    K = _K
    Uc = G.Uc; VH = G.VH
    ysk = CEIL + 0.045                       # flat skylight plane (our flat ceiling plane is CEIL+0.02..+0.06)
    rows = [VH - 0.05 + CLR_W * f for f in (0.0, 0.25, 0.5, 0.75)]
    trus, mull, edge, strips = [], [], [], []
    for sgn, tag in ((-1, 's'), (1, 'n')):
        # raked band: bottom on the band edge just under lane A's soffit, top 0.1 m inside at the springing
        lo = [(Uc(v0) + sgn * VH, v0), (Uc(v1) + sgn * VH, v1)]
        hi = [(Uc(v0) + sgn * (VH - 0.1), v0), (Uc(v1) + sgn * (VH - 0.1), v1)]
        _raked(f'SH_clr_rake_{tag}', M['light'], lo, CEIL + 0.05, hi, SPR - 0.02)
        # flat band
        poly = [(Uc(v0) + sgn * VH, v0), (Uc(v1) + sgn * VH, v1), (Uc(v1) + sgn * (VH + CLR_W), v1), (Uc(v0) + sgn * (VH + CLR_W), v0)]
        K.slab(f'SH_clr_sky_{tag}', M['light'], poly, [], ysk - 0.01, ysk + 0.005)
        # mullions along the band (pane rows; Commons photo shows ~6 pane rows across) + rake mullions every 1.5 m
        for off in rows[1:]:
            mull.append(((Uc(v0) + sgn * off, v0, ysk - 0.03), (Uc(v1) + sgn * off, v1, ysk - 0.03), (0.0, 0.0, 1.0)))
        n = int((v1 - v0) / 1.5)
        for i in range(n + 1):
            V = v0 + (v1 - v0) * i / n
            mull.append(((Uc(V) + sgn * VH, V, CEIL + 0.05), (Uc(V) + sgn * (VH - 0.1), V, SPR - 0.02), (1.0, 0.5533, 0.0)))
        # trusses across the band at every rib station (constant V, like the ribs and lane A's sections)
        for V in ribs:
            if not (v0 + 0.3 < V < v1 - 0.3): continue
            u = lambda off: Uc(V) + sgn * off
            yt, yb = CEIL - 0.02, CEIL - 0.47
            trus.append(((u(COL_OFF), V, SPR - 0.1), (u(VH), V, yt)))          # strut from the column-line springing
            trus.append(((u(COL_OFF), V, SPR - 0.1), (u(VH), V, yb)))
            trus.append(((u(VH), V, yt), (u(VH + CLR_W), V, yt)))
            trus.append(((u(VH), V, yb), (u(VH + CLR_W), V, yb + 0.25)))
            m = 4
            for j in range(m):
                o0 = VH + CLR_W * j / m; o1 = VH + CLR_W * (j + 1) / m
                b0 = yb + 0.25 * j / m; b1 = yb + 0.25 * (j + 1) / m
                trus.append(((u(o0), V, b0), (u(o1), V, yt)) if j % 2 == 0 else ((u(o0), V, yt), (u(o1), V, b1)))
        # edge girder on the band's outer edge + fluorescent strips under it (upper-05: yellow strips along the junction)
        eo = VH + CLR_W
        edge.append(((Uc(v0) + sgn * eo, v0, CEIL - 0.22), (Uc(v1) + sgn * eo, v1, CEIL - 0.22)))
        L = (v1 - v0) * math.hypot(0.5533, 1.0); n = int(L / 3.0)
        for i in range(n):
            a = v0 + (v1 - v0) * (i + 0.1) / n; b = v0 + (v1 - v0) * (i + 0.9) / n
            strips.append(((Uc(a) + sgn * eo, a, CEIL - 0.49), (Uc(b) + sgn * eo, b, CEIL - 0.49)))
    _strips('SH_clr_truss', M['steel_green'], trus, 0.14, (0.0, 1.0, 0.0))
    _strips('SH_clr_mull', M['steel_green'], mull, 0.08)
    _beams('SH_clr_edge', M['steel_green'], edge, 0.3, 0.44)
    _beams('SH_clr_strips', M['light'], strips, 0.16, 0.06)


def _raked(name, mat, lo, ylo, hi, yhi):
    """quad strip between polyline lo at ylo and polyline hi at yhi (plan points)"""
    import bpy, bmesh
    G = _G
    me = bpy.data.meshes.new(name); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    bm = bmesh.new()
    A = [bm.verts.new((G.W(u, v)[0], -G.W(u, v)[1], ylo)) for u, v in lo]
    B = [bm.verts.new((G.W(u, v)[0], -G.W(u, v)[1], yhi)) for u, v in hi]
    for i in range(len(lo) - 1):
        bm.faces.new((A[i], A[i + 1], B[i + 1], B[i]))      # palette materials are double-sided in the GLB
    bm.to_mesh(me); bm.free()
    me.materials.append(mat)
    return o


def _mural(G, M, SPR):
    """SE end (V 110.7, lane A's end wall / fan lunette): a coloured relief band over the open portal (user photo upper-02:
    green / teal / red / yellow / white relief across the full portal width under the fan). Band height MURAL_H under the
    springing; the opening below stays open (lane A's SE-end glazing is request #36; no fake wall)."""
    Uc = G.Uc; VH = G.VH
    V = VB - 0.12; u0, u1 = Uc(V) - VH + 0.55, Uc(V) + VH - 0.55       # inside lane A's 1.0 m end piers
    y0, y1 = SPR - MURAL_H, SPR - 0.02
    _seg_c('SH_mural_back', M['concrete'], (u0, V), (u1, V), 0.12, y0, y1)
    _seg_c('SH_mural_lip', M['steel_green'], (u0, V - 0.1), (u1, V - 0.1), 0.08, y0 - 0.12, y0)
    # relief: a run of overlapping coloured blocks (fixed rhythm, not sampled positions: it is a texture stand-in)
    cols = ['cs_green', 'steel_green', 'sign_white', 'mbta_orange', 'cs_green', 'tactile', 'steel_green', 'dd_pink',
            'cs_green', 'sign_white', 'tactile', 'cs_green', 'mbta_orange', 'steel_green', 'cs_green', 'sign_white']
    n = 22; L = u1 - u0
    for i in range(n):
        f = (i + 0.5) / n; w = L / n * (1.3 + 0.4 * math.sin(i * 1.7))
        c = u0 + L * f; hb = MURAL_H * (0.45 + 0.35 * abs(math.sin(i * 2.3)))
        yb = y0 + 0.1 + (MURAL_H - 0.2 - hb) * (0.5 + 0.5 * math.sin(i * 0.9))
        d = 0.1 + 0.08 * (i % 3)
        _seg_c(f'SH_mural_{i}', M[cols[i % len(cols)]], (max(u0, c - w / 2), V - 0.06 - d / 2),
               (min(u1, c + w / 2), V - 0.06 - d / 2), d, yb, yb + hb)


def _ceiling(G, M, region, y, u0, u1, v0, v1):
    """flat ceiling plane with skylights at lane A's two roof pyramids, Warren girders along V with fluorescent strips under
    them (r2: user photos upper-04 / upper-05), purlins along U. r2 drops r1's illustrative 3 m skylight bands across the
    deck: upper-04/05 show an unlit flat truss ceiling there; the real skylights are the clerestory bands (_clerestory)."""
    K = _K
    sky = [Polygon(square(c, 7.0)) for c in ((17.3, 20.2), (17.1, 40.7))]   # lane A skylight pyramids (BPDA 13.5 m tops)
    skyg = unary_union(sky).intersection(region)
    slab_geom('SH_ceil', M['vault_panel'], region.difference(skyg), y + 0.02, y + 0.06)
    slab_geom('SH_ceil_sky', M['light'], skyg, y + 0.03, y + 0.05)
    segs, strips, web = [], [], []
    yb, yt = y - 0.5, y - 0.05            # r2: 0.45 m deep (r1 0.7): the deck is only 3.1 m under lane A's soffit (#33)
    U = u0 + 3.0
    while U < u1 - 1.0:                  # girders every 6 m (illustrative spacing, notes)
        for l in clip_line([(U, v0 + 0.2), (U, v1 - 0.2)], region, 1.0):
            a, b = l[0], l[-1]; L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(2, int(L / 1.5))
            ns = int(L / 3.0)               # fluorescent fixtures 2.4 m long every 3 m under the bottom chord
            for i in range(ns):
                p = (a[0] + (b[0] - a[0]) * (i + 0.1) / ns, a[1] + (b[1] - a[1]) * (i + 0.1) / ns)
                q = (a[0] + (b[0] - a[0]) * (i + 0.9) / ns, a[1] + (b[1] - a[1]) * (i + 0.9) / ns)
                strips.append(((p[0], p[1], yb - 0.08), (q[0], q[1], yb - 0.08)))
            pts = [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)]
            segs.append(((a[0], a[1], yt), (b[0], b[1], yt))); segs.append(((a[0], a[1], yb), (b[0], b[1], yb)))
            for i in range(n):
                p, q = pts[i], pts[i + 1]
                web.append(((p[0], p[1], yb), (q[0], q[1], yt)) if i % 2 == 0 else ((p[0], p[1], yt), (q[0], q[1], yb)))
        U += 6.0
    V = v0 + 2.5
    while V < v1 - 0.5:                  # purlins every 2.5 m
        for l in clip_line([(u0 + 0.2, V), (u1 - 0.2, V)], region, 1.0):
            segs.append(((l[0][0], l[0][1], yt - 0.02), (l[-1][0], l[-1][1], yt - 0.02)))
        V += 2.5
    _beams('SH_ceil_truss', M['steel_green'], segs, 0.16, 0.2)
    _strips('SH_ceil_web', M['steel_green'], web, 0.14, (1.0, 0.0, 0.0))
    if strips: _beams('SH_ceil_strips', M['light'], strips, 0.16, 0.06)


def _lobby(G, M, K, F, wfor, e851):
    """Forsyth St lobby at F: U 52..71.5, V 4.45 (lane A facade) .. 13; doors at lane A's bay U 68.3"""
    u0, u1, v0, v1 = 52.0, 71.5, 4.45, 13.0
    t = 0.15; H = 3.6
    vi = v0 + t                       # NW inner face V 4.6 (brief)
    room = Polygon([(u0 + t, vi), (u1 - t, vi), (u1 - t, v1 - t), (u0 + t, v1 - t)])
    G.ubox('SH_lobby_floor', M['paver'], u0, u1, F - 0.1, F + 0.05, v0, v1)   # visible top 0.05 over lane A's plaza paving; WALK_ 0.02
    walk_strips('SH_lobby', room, (1.0, 0.0), F + 0.02, step=0.8)
    # doors: lane A's glazed bay U 68.3 (6 m), 4.8 m clear gap
    dc = G.DOORS['forsyth']['out'][0]; gw = 4.8
    K.wall_along('SH_lobby_nw_a', M['concrete'], [(u0, v0), (dc - gw / 2, v0)], t, F, H, inside=(60, 8))
    K.wall_along('SH_lobby_nw_b', M['concrete'], [(dc + gw / 2, v0), (u1, v0)], t, F, H, inside=(60, 8))
    _beams('SH_lobby_door_head', M['stainless'], [((dc - gw / 2, vi - 0.05, F + 2.6), (dc + gw / 2, vi - 0.05, F + 2.6))], 0.15, 0.2)
    K.wall_along('SH_lobby_ne', M['concrete'], [(u1, v0), (u1, v1)], t, F, H, inside=(60, 8))
    K.wall_along('SH_lobby_se', M['concrete'], [(u0, v1), (u1, v1)], t, F, H, inside=(60, 8))
    K.wall_along('SH_lobby_sw', M['concrete'], [(u0, v0), (u0, v1)], t, F, H, inside=(60, 8))
    # closed door to the NU studio (no interior): shutter-grey panel on the SW wall
    vm = (vi + v1) / 2
    G.ubox('SH_lobby_studio_door', M['shutter'], u0 + t, u0 + t + 0.04, F, F + 2.2, vm - 0.9, vm + 0.9)
    # ceiling = underside of the upper-busway deck (3.6), holes for the Forsyth stair / escalator / E851
    ceil = Polygon([(u0, v0), (u1, v0), (u1, v1), (u0, v1)]).difference(unary_union([Polygon(wfor), Polygon(e851)]))
    slab_geom('SH_lobby_ceil', M['concrete'], ceil, H, H + 0.2)
