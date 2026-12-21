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


# ---------------------------------------------------------------- glazed walls / rails
def glazing(name, pts, y0, y1, mull=3.0, col=True, col_h=None):
    """glass ribbon + stainless mullions every `mull` m + sill / head members; COL_ along it"""
    G, M, K = _G, _M, _K
    K.ribbon(f'{name}_glass', M['glass'], pts, y0, y1)
    segs = []
    for a, b in zip(pts, pts[1:]):
        segs.append(((a[0], a[1], y0 + 0.05), (b[0], b[1], y0 + 0.05)))
        segs.append(((a[0], a[1], y1 - 0.05), (b[0], b[1], y1 - 0.05)))
    for (u, v) in K.resample(pts, mull):
        segs.append(((u, v, y0), (u, v, y1)))
    _beams(f'{name}_frame', M['stainless'], segs, 0.1, 0.1)
    if col:
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            if math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-3: continue
            _guard_col(f'{name}_{i}', a, b, y0, col_h if col_h else y1)

def rail(name, pts, y, h=1.07, kind='glass'):
    """1.07 m guard: glass infill + stainless top rail and posts (kind='glass'), or framed mesh panel (kind='mesh')"""
    M, K = _M, _K
    if kind == 'parapet':
        # solid parapet clad in dark tile with a stainless cap (Forsyth July 2021 photo; lead review r1)
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            if math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-3: continue
            _seg_c(f'{name}_wall_{i}', M['grille'], a, b, 0.2, y, y + h - 0.05)
            _seg_c(f'{name}_cap_{i}', M['stainless'], a, b, 0.26, y + h - 0.05, y + h)
            _guard_col(f'{name}_{i}', a, b, y, y + h)
        return
    if kind == 'glass':
        K.rail(name, pts, y, h=h, glass=M['glass'], top=M['stainless'], post=M['stainless'], post_step=1.5, col=False)
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            if math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-3: continue
            _guard_col(f'{name}_{i}', a, b, y, y + h)
    else:
        # bridge sides: framed panels (Wind Tunnel Feb 2015): dark frames, posts every 1.5 m, mid rails, see-through infill
        K.ribbon(f'{name}_mesh', M['glass'], pts, y + 0.1, y + h - 0.05)
        segs = []
        for a, b in zip(pts, pts[1:]):
            for yy in (y + 0.1, y + 1.07, y + h - 0.05):
                segs.append(((a[0], a[1], yy), (b[0], b[1], yy)))
        for (u, v) in K.resample(pts, 1.5):
            segs.append(((u, v, y), (u, v, y + h)))
        _beams(f'{name}_frame', M['grille'], segs, 0.08, 0.08)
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
        'ESC135': orect([fl('ESC135')]),
        'BUSA': orect([fl('S_BUSA')]),
        'BUSB': orect([fl('S_BUSB')]),
        'FOR': orect([fl('S_FORSYTH'), fl('ESC138')]),
    }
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
    keep = floor0.buffer(0.1).difference(holes.buffer(0.3, join_style=2))   # 0.3 m clear of flight tops (outward COL corners)

    # ------------------------------------------------------------ edges
    Uc = G.Uc
    # SW (U 1.5) and NE (U 68.1) faces of the main deck: glass to 2.4 m (Q3 open) above C
    (mu0, mv0), (mu1, _), (_, mv1) = (1.5, 13.0), (68.1, 13.0), (0, 48.0)
    md = G.area('main_deck'); mu0 = min(p[0] for p in md); mu1 = max(p[0] for p in md)
    mv0 = min(p[1] for p in md); mv1 = max(p[1] for p in md)
    for tag, u in (('sw', mu0), ('ne', mu1)):
        for i, l in enumerate(clip_line([(u, mv0), (u, mv1)], keep)):
            glazing(f'SH_edge_{tag}_{i}', l, C, C + 2.4, mull=1.5)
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
            rail(f'SH_bridge_{tag}_{k}', l, C, h=2.6, kind='mesh'); k += 1
    # E728 stub ends
    for vv in (n728[1] - SHAFT / 2, n728[1] + SHAFT / 2):
        _guard_col(f'SH_e728stub_{int(vv * 10)}', (n728[0] + SHAFT / 2 - 0.1, vv), (Uc(vv) - BAND + 0.3, vv), C, C + 1.1)
    # SE extension sides (lane A glazes them at +-7.35): colliders only, 2 m; SE end outside the stair (Uc +- 6)
    for sgn in (-1, 1):
        _guard_col(f'SH_se_side_{sgn + 1}', (Uc(bv1) + sgn * BAND, bv1), (Uc(SE_END) + sgn * BAND, SE_END), C, C + 2.0)
        _guard_col(f'SH_se_end_{sgn + 1}', (Uc(SE_END) + sgn * 6.0, SE_END), (Uc(SE_END) + sgn * BAND, SE_END), C, C + 2.0)
    # Forsyth head: glazed sides (photo Forsyth July 2021: glazing + mesh), collider at the fan window (lane A's)
    for sgn, tag in ((-1, 'sw'), (1, 'ne')):
        glazing(f'SH_head_{tag}', [(Uc(VA) + sgn * BAND, VA), (Uc(13.0) + sgn * BAND, 13.0)], C, ROOF - 0.1)
    _guard_col('SH_head_fan', (Uc(VA) - BAND, VA), (Uc(VA) + BAND, VA), C, C + 2.5)

    # NW face V 13 toward the upper busway: glazing with a door pair at the upper-busway anchor (G.DOORS)
    du = G.DOORS['upper_busway']['in'][0]; DW = 2.0
    hu0, hu1 = Uc(13.0) - BAND, Uc(13.0) + BAND
    for i, seg in enumerate([[(mu0, mv0), (du - DW / 2, mv0)], [(du + DW / 2, mv0), (hu0, mv0)], [(hu1, mv0), (mu1, mv0)]]):
        glazing(f'SH_nw_{i}', seg, C, ROOF - 0.1)
    # door frame + transom above the pair
    _beams('SH_nw_door', M['stainless'], [((du - DW / 2, mv0, C), (du - DW / 2, mv0, C + 2.4)),
                                          ((du + DW / 2, mv0, C), (du + DW / 2, mv0, C + 2.4)),
                                          ((du - DW / 2, mv0, C + 2.4), (du + DW / 2, mv0, C + 2.4))], 0.15, 0.15)
    K.ribbon('SH_nw_door_transom', M['glass'], [(du - DW / 2, mv0), (du + DW / 2, mv0)], C + 2.45, ROOF - 0.1)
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
            else: rail(f'SH_well_{wid}_{k}', l, C)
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
    wellg = unary_union([Polygon(p) for p, d in wells.values()])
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
    _beams('SH_vault_truss', M['steel_green'], segs, 0.18, 0.18)

    # fascia beams along the vault column lines over the main deck + landing (main level 2012, March 2025 2)
    for sgn, tag in ((-1, 's'), (1, 'n')):
        a = (Uc(mv0) + sgn * COL_OFF, mv0); b = (Uc(lv1) + sgn * COL_OFF, lv1)
        for i, l in enumerate(clip_line([a, b], keep)):
            for j, (p, q) in enumerate(zip(l, l[1:])):
                _seg_c(f'SH_fascia_{tag}_{i}_{j}', M['fascia'], p, q, 0.6, C + 2.9, C + 3.4)

    # ------------------------------------------------------------ vault ceiling: dark panels + white arched truss ribs
    _vault_panels(G, M, SPR)
    segs = []
    NS = 16; Ro, Ri = G.VH - 0.2, G.VH - 0.8; ro, ri = VRISE - 0.2, VRISE - 0.8
    for Vr in ribs:
        po = [(Uc(Vr) + Ro * math.cos(math.pi * k / NS), Vr, SPR + ro * math.sin(math.pi * k / NS)) for k in range(NS + 1)]
        pi_ = [(Uc(Vr) + Ri * math.cos(math.pi * k / NS), Vr, SPR + ri * math.sin(math.pi * k / NS)) for k in range(NS + 1)]
        for k in range(NS):
            segs.append((po[k], po[k + 1])); segs.append((pi_[k], pi_[k + 1]))
            segs.append((po[k], pi_[k + 1]) if k % 2 == 0 else (pi_[k], po[k + 1]))
    _beams('SH_vault_ribs', M['steel_white'], segs, 0.2, 0.22)

    # ------------------------------------------------------------ main-deck truss ceiling (outside the vault band)
    ceil = main.difference(band(VA - 1, SE_END + 1, G.VH))
    _ceiling(G, M, ceil, CEIL, mu0, mu1, mv0, mv1)

    # ------------------------------------------------------------ Forsyth lobby (F)
    _lobby(G, M, K, F, wells['FOR'][0], shafts['E851'])
    print(f'[zone shell] walk strips {stats["walk_C"]}, columns {stats["columns"]}, ribs {len(ribs)}')


def _z2(G):
    import json
    try:
        return json.loads((G.RDIR / 'circulation-geometry.json').read_text())
    except Exception:
        return {}


def _vault_panels(G, M, SPR):
    """dark perforated panels 0.1 m inside lane A's vault (sections at constant V like lane A), double-sided"""
    import bpy, bmesh
    NS = 16; R = G.VH - 0.1; rise = VRISE - 0.1
    Vs = []; V = VA + 0.1
    while V < VB - 0.1: Vs.append(V); V += 3.0
    Vs.append(VB - 0.1)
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


def _ceiling(G, M, region, y, u0, u1, v0, v1):
    """dark ceiling plane with skylights at lane A's two roof pyramids, Warren girders along V, purlins along U"""
    K = _K
    sky = [Polygon(square(c, 7.0)) for c in ((17.3, 20.2), (17.1, 40.7))]   # lane A skylight pyramids (BPDA 13.5 m tops)
    # skylight bands between the girders (main level 2012 / March 2025 2 photos: glazed roof strips between trusses)
    U = u0 + 6.0
    while U < u1 - 1.0:
        sky.append(Polygon([(U - 1.5, v0), (U + 1.5, v0), (U + 1.5, v1), (U - 1.5, v1)])); U += 6.0
    skyg = unary_union(sky).intersection(region)
    slab_geom('SH_ceil', M['vault_panel'], region.difference(skyg), y + 0.02, y + 0.06)
    slab_geom('SH_ceil_sky', M['light'], skyg, y + 0.03, y + 0.05)
    segs = []
    yb, yt = y - 0.75, y - 0.05
    U = u0 + 3.0
    while U < u1 - 1.0:                  # girders every 6 m (illustrative spacing, notes)
        for l in clip_line([(U, v0 + 0.2), (U, v1 - 0.2)], region, 1.0):
            a, b = l[0], l[-1]; L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(2, int(L / 1.5))
            pts = [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)]
            segs.append(((a[0], a[1], yt), (b[0], b[1], yt))); segs.append(((a[0], a[1], yb), (b[0], b[1], yb)))
            for i in range(n):
                p, q = pts[i], pts[i + 1]
                segs.append(((p[0], p[1], yb), (q[0], q[1], yt)) if i % 2 == 0 else ((p[0], p[1], yt), (q[0], q[1], yb)))
        U += 6.0
    V = v0 + 2.5
    while V < v1 - 0.5:                  # purlins every 2.5 m
        for l in clip_line([(u0 + 0.2, V), (u1 - 0.2, V)], region, 1.0):
            segs.append(((l[0][0], l[0][1], yt - 0.02), (l[-1][0], l[-1][1], yt - 0.02)))
        V += 2.5
    _beams('SH_ceil_truss', M['steel_green'], segs, 0.16, 0.2)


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
