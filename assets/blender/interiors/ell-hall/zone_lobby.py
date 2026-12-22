"""Zone LOBBY: entrance lobby behind the 3 north doors, King Husky, the full-width marble steps and the 3 Blackman door
bays (owner: lobby specialist; r0 shell by the Ell Hall lead). Brief: research/interiors/ell-hall/zone-lobby.md,
notes: research/interiors/ell-hall/lobby-notes.md.
All geometry in PLAN coordinates (G.pbox / G.pslab / G.pstair / G.pwalk / G.pcol, plus pmesh() below for the sloped
rails and the statue, whose vertices also go through G.T); object names start with LOBBY_ (visible) or COL_LOBBY_ /
WALK_LOBBY_ / STAIR_LOBBY_. Dimensions come from G.PLAN (plan.json); the few extra ones are the constants below.
"""
import math, os

# ---- extra dimensions (not in plan.json)
EMB = 0.01            # src: modelling rule -- trim pieces are embedded 1 cm into what they sit on (no coplanar faces)
PANEL_T = 0.03        # src: photo003 (panelling proud of the wall, ~2 cm shadow line at the pier edges)
PANEL_TOP = 3.6       # src: inferred -- side-wall mahogany panelling height above L2 (photo003 shows panelling at both
                      #      image edges up to the frame top, i.e. >= landing + 2.9 m); plaster above
SKIRT_H = 0.15        # src: photo003 (dark marble at the foot of the piers); inferred for the side walls
STILE_PITCH = 1.2     # src: inferred -- vertical panel joints on the side walls
JAMB = 0.05           # src: photo003 -- door frame jamb width (thin dark line between the leaves and the piers)
LEAF_STILE = 0.10     # src: photo003 -- leaf stile width (dark mahogany, ~15 px at 155 px/m)
LEAF_TOP = 0.12       # src: inferred -- leaf top rail
LEAF_T = 0.05         # src: standard door leaf thickness
LEAF_V = 0.10         # src: inferred -- leaf face set back 0.10 m behind the door-wall face
CASING_W = 0.35       # src: photo003 -- dark mahogany casing on the pier faces flanking the middle pair (55 px at 155 px/m)
VENT_W, VENT_H = 0.40, 0.05   # src: photo003 -- pier vent slots (~62 x 8 px)
PIER_BASE_W, PIER_BASE_IN = 0.40, 0.02   # src: photo003 compare -- dark pier base ~50 px wide, ~2 px in from the casing
PIER_BASE_UP = 0.14   # src: photo003 -- dark marble pier base rises ~20 px above the landing at the door wall
RAIL_H = 0.90         # src: photo003 -- rail post height above the tread (lower 0.94, upper 0.85 m back-projected)
RAIL_R = 0.022        # src: photo003 -- brass tube ~45 mm
RAIL_LO_TREAD, RAIL_HI_TREAD = 1, 4   # src: photo003 -- lower post stands on tread 1, upper post on tread 4
HEAD_YAW = math.radians(28)   # src: photo003 -- head turned ~30 deg to the dog's right (image left)
CAP_GAP, CAP_T = 0.6, 0.3   # src: render fix (see LOBBY_ceiling_cap), not architecture
BASE_SLAB = 0.05      # src: photo003 + lead review r1 -- thin rough bronze base, as wide as the plinth top

# ---- r3 (2026-12-22) lobby rework. Sources: user photos U9-U18 (research/raw/interiors/ell-tunnel/user-2026-12-22/,
# reference only). Metric values come from a pinhole solve of U15 (2000x1125; 9 plan points: 7 door-pair edges/heads
# on the door wall v 10.0 + the 2 front top corners of the plinth; rms 4.1 px) and back-projection onto the named
# plane -- method, residuals and error bars in research/interiors/ell-hall/lobby-r3-notes.md section "U15 solve".
TILE_Y = 5.40         # src: U15 -- suspended-tile ceiling meets the door wall 153 px above the landing vs 141 px for the
                      #      2.45 m door head -> landing + 2.66 = 5.24 (+-0.2: door_h is assumed); set to 5.40 (inside the
                      #      error) so the r2 FIXTURES EXIT signs over the entrances (top L2 + 3.61 = 5.36) stay below it
CEIL_T = 0.05         # tile ceiling slab thickness (hangs up from TILE_Y)
TILE = 0.61           # src: U15/U16 -- 2 x 2 ft lay-in tiles (square in both views), grid symmetric about the axis
TBAR_W, TBAR_H = 0.024, 0.008   # src: standard 15/16 in T-bar, 8 mm below the tile face
COF_N = ((21.50, 24.94), (1.00, 3.30))   # src: U15 back-projection at the tile plane: north coffer far edge u 21.56..25.00
                      #      (centre 23.28 = axis), far edge v 2.3 (plan-consistent solve) .. 4.2 (camera at v 1.0) -> 3.3
                      #      +-0.9; its near edge is out of frame -> 1.0 (0.6 m off the front lining); symmetric on 23.22
COF_S = ((18.32, 28.12), (4.30, 7.00))   # src: U15 -- transverse south coffer, near edge v 3.6..5.1 -> 4.3 +-0.8, far edge
                      #      (the lettered fascia) 6.5..7.4 -> 7.0 +-0.5; width 8.5 (near) .. 10.5 (far edge) -> 9.8, on the axis
COF_D1, COF_D2, COF_IN = 0.40, 0.18, 0.30   # src: U15 -- fascia ~0.55 m in image incl. the cove; tier 2 inset (U15/U16)
PEND = ((23.22, 2.15), (20.82, 5.65), (25.62, 5.65))   # src: U15/U16 -- 1 bowl in the north coffer (centre), 2 in the
                      #      south coffer at ~25 % / 75 % of its width (U15 px 785 / 1300 of the 555..1545 span)
PEND_R, PEND_D, PEND_DROP = 0.32, 0.22, 0.55   # src: U15 near bowl ~208 px wide at ~3 m -> ~0.65 m dia; rim 0.55 below tiles
LET_TEXT, LET_H = 'BLACKMAN AUDITORIUM', 0.22  # src: U15 -- gold caps on the south coffer fascia facing north; 16 px at
                      #      ~72 px/m -> 0.22 m cap height, 267 px -> ~3.7 m long (the font sets the length)
SLAT_V0, SLAT_V1 = 1.50, 6.15   # src: U15 back-projection onto the east wall plane: wedge foot (north) v 1.50, south end
                      #      v 6.15 (+-0.7, see notes); slats fill the triangle under the line (V0, floor) -> (V1, ceiling)
SLAT_D, SLAT_P, SLAT_H = 0.095, 0.12, 0.09   # src: U10 -- slat pitch 25.8 px vs the 0.35 m fire-alarm annunciator (70 px)
                      #      -> 0.12 m; 3 cm dark gap; slats ~9 cm proud of the panelling (U10 corner)
GRILLE_V, GRILLE_Y = (3.84, 4.78), (0.25, 0.70, 1.10, 1.53)   # src: U15 back-projection (v) + U10 (lattice / plain /
                      #      lattice rows above the floor: insert 1.28 m tall, ~0.1 m above the skirt)
FDC_V, FDC_Y = (4.92, 5.52), (0.90, 1.52)   # src: U15 (v 4.93..5.47, 0.82..1.55 above the floor) + U10 (0.6 x 0.62)
ANN_V, ANN_Y = (5.07, 5.37), (1.58, 1.88)   # src: U15 (v 5.08..5.36, 1.55..1.90) -- red fire-alarm annunciator
OFF_GV = (0.60, 2.50) # src: U15 -- office glass along the east wall line from the front lining to its right edge v 2.5
                      #      (top of the glass, x 310 px); a mullion at v 1.38
OFF_GH = 2.67         # src: U15 -- glass top 2.67 above the floor (back-projected on u 29.0)
OFF_U1, OFF_V1 = 31.47, 4.00   # src: ESTIMATE -- the office depth (2.4 m) and south wall are NOT in any photo (U15 sees a
                      #      back wall + door through the glass, U16 only its front); a shallow room so the glass is not
                      #      a hole. Lead: replace when a source exists
OFF_CH = 2.90         # src: ESTIMATE -- office ceiling above the floor (U15: the ceiling is above the glass head)
MAT_V1 = 1.90         # src: U15 -- the dark mat's south edge back-projects to v 1.1..2.0 -> 1.9; one mat wall to wall
                      #      across all 3 entrances (U15 foreground, U16)
MAT_T = 0.012
BORDER_GAP, BORDER_W = 0.18, 0.10   # src: U10/U17/U9 -- dark green-black band ~0.10 wide, ~0.18 off the wall base (light
                      #      strip between); U10 corner: band 13 px vs light strip 22 px vs slat pitch ~26 px (0.12 m)
END_RAIL_DU = 4.49    # src: U15 -- 2 more brass rails at the step ends: back-projected u 27.49 / 18.52 -> +-4.49 on the axis
SCREEN_E = ((27.70, 28.42), (0.80, 2.35))   # src: U15 -- east lit screen on the door wall (v 10.0), u 27.70..28.42,
                      #      0.78..2.36 above the landing (U10 / U13: portrait, aspect ~2.1). The WEST screen back-projects to
                      #      u ~13 (west of the lobby, the west passage, PENDING-USER Q3) -> not built
DIRECTORY_POS = None  # PENDING-USER Q3/Q4: the Ell Hall directory panels (U9 elevator lobby, U17 west passage south wall)
                      #      are both outside the lobby box -> kit only, not placed (lobby-r3-notes.md)


def pmesh(G, name, mat, verts, faces, smooth=False):
    """mesh from PLAN-space vertices (u, y, v) -> world through G.T (Blender: bx = x, by = -z, bz = y)"""
    import bpy
    me = bpy.data.meshes.new(name)
    wv = []
    for u, y, v in verts:
        x, z = G.T(u, v)
        wv.append((x, -z, y))
    me.from_pydata(wv, [], faces)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free(); me.update()
    if smooth:
        for poly in me.polygons: poly.use_smooth = True
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    if mat is not None: me.materials.append(mat)
    return o


def tube(p0, p1, r, n=6):
    """n-sided tube between points p = (u, y, v); r = radius or (r0, r1) for a frustum; returns (verts, faces), capped"""
    r0, r1 = (r, r) if isinstance(r, (int, float)) else r
    d = [p1[i] - p0[i] for i in range(3)]
    ln = math.sqrt(sum(c * c for c in d)); d = [c / ln for c in d]
    a = (1.0, 0.0, 0.0) if abs(d[0]) < 0.9 else (0.0, 0.0, 1.0)
    e1 = [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]]
    l1 = math.sqrt(sum(c * c for c in e1)); e1 = [c / l1 for c in e1]
    e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]]
    vs = []
    for p, r in ((p0, r0), (p1, r1)):
        for k in range(n):
            t = 2 * math.pi * (k + 0.5) / n
            vs.append(tuple(p[i] + r * (math.cos(t) * e1[i] + math.sin(t) * e2[i]) for i in range(3)))
    fs = [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)]
    fs += [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    return vs, fs


def husky_parts(dog_h):
    """King Husky, seated, in statue-local metres: (x lateral = +u, y up from the base-slab top, z forward = north = -v).
    Each part: (kind, material key, centre, radii/size, extra). Proportions from photo003 (front) and photo009 (head);
    total height dog_h (plan.json statue.dog_h) at the ear tips. Low-poly ellipsoids/cones."""
    s = dog_h / 1.40                       # the layout below is drawn for a 1.40 m dog (photo003 at 337 px/m)
    P = [
        # torso, bib, haunches, neck ruff, head
        ('ell', 'bronze', (0.0, 0.62, -0.08), (0.21, 0.38, 0.22), 0.30),    # torso, top leaning forward
        ('ell', 'bronze', (0.0, 0.74, 0.07), (0.22, 0.30, 0.17), 0.0),      # chest bib (fluffy, photo003 x 575-700)
        ('ell', 'bronze', (0.16, 0.21, -0.06), (0.11, 0.16, 0.30), 0.35),   # haunch +u: long thigh oval sloping forward/down
        ('ell', 'bronze', (-0.16, 0.21, -0.06), (0.11, 0.16, 0.30), 0.35),  # haunch -u
        ('ell', 'bronze', (0.0, 1.00, 0.03), (0.23, 0.17, 0.18), 0.0),      # neck ruff (0.42 m wide)
        ('ell', 'bronze', (0.0, 1.20, 0.04), (0.14, 0.13, 0.15), 0.0),      # skull
        ('ell', 'bronze', (0.10, 1.13, 0.08), (0.08, 0.09, 0.08), 0.0),     # cheek ruff +u
        ('ell', 'bronze', (-0.10, 1.13, 0.08), (0.08, 0.09, 0.08), 0.0),    # cheek ruff -u
        ('ell', 'bronze', (0.0, 1.14, 0.17), (0.046, 0.044, 0.14), 0.12),  # snout: long narrow wedge
        ('ell', 'brass', (0.0, 1.128, 0.300), (0.032, 0.026, 0.032), 0.0),  # nose tip: the only polished part (photo003/009)
        ('cone', 'bronze', (0.075, 1.27, 0.03), (0.075, 0.18), (0.0, 0.0, -0.20)),   # ear +u (tilted outward)
        ('cone', 'bronze', (-0.075, 1.27, 0.03), (0.075, 0.18), (0.0, 0.0, 0.20)),   # ear -u
        # long straight front legs + paws (photo003: legs 0.1 m wide, 0.3 m apart)
        ('cyl', 'bronze', (0.08, 0.66, 0.11), (0.08, 0.04, 0.17), (0.056, 0.05)),
        ('cyl', 'bronze', (-0.08, 0.66, 0.11), (-0.08, 0.04, 0.17), (0.056, 0.05)),
        ('ell', 'bronze', (0.08, 0.02, 0.21), (0.05, 0.022, 0.085), 0.0),
        ('ell', 'bronze', (-0.08, 0.02, 0.21), (0.05, 0.022, 0.085), 0.0),
        # hind feet
        ('ell', 'bronze', (0.19, 0.02, 0.14), (0.045, 0.022, 0.09), 0.0),
        ('ell', 'bronze', (-0.19, 0.02, 0.14), (0.045, 0.022, 0.09), 0.0),
        # bushy tail curled forward along the +u side on the base (photo003: image left = east = +u)
        ('ell', 'bronze', (0.30, 0.08, -0.10), (0.065, 0.07, 0.15), 0.0),
        ('ell', 'bronze', (0.31, 0.08, 0.10), (0.055, 0.06, 0.10), 0.0),
    ]
    out = []
    for kind, m, c, r, x in P:
        out.append((kind, m, tuple(k * s for k in c), tuple(k * s for k in r), tuple(k * s for k in x) if kind == 'cyl' else x))
    return out


def ellipsoid(c, r, rot_x=0.0, nu=10, nv=7):
    vs, fs = [], []
    cr, sr = math.cos(rot_x), math.sin(rot_x)
    pts = [(0.0, -1.0, 0.0)]
    for i in range(1, nv):
        ph = -math.pi / 2 + math.pi * i / nv
        for j in range(nu):
            th = 2 * math.pi * j / nu
            pts.append((math.cos(ph) * math.cos(th), math.sin(ph), math.cos(ph) * math.sin(th)))
    pts.append((0.0, 1.0, 0.0))
    for px, py, pz in pts:
        x, y, z = px * r[0], py * r[1], pz * r[2]
        y, z = y * cr - z * sr, y * sr + z * cr          # rotate about local x (positive tilts the top backward)
        vs.append((c[0] + x, c[1] + y, c[2] + z))
    top = len(pts) - 1
    for j in range(nu):
        fs.append((0, 1 + (j + 1) % nu, 1 + j))
    for i in range(nv - 2):
        a, b = 1 + i * nu, 1 + (i + 1) * nu
        for j in range(nu):
            j1 = (j + 1) % nu
            fs.append((a + j, a + j1, b + j1, b + j))
    last = 1 + (nv - 2) * nu
    for j in range(nu):
        fs.append((last + j, last + (j + 1) % nu, top))
    return vs, fs


def cone(base, r, h, tilt, n=6):
    """cone from a base centre (radius r) to an apex at height h, tilted by tilt = (rx, ry, rz) (only rz used)"""
    rz = tilt[2]
    vs = []
    for k in range(n):
        t = 2 * math.pi * k / n
        vs.append((base[0] + r * math.cos(t), base[1], base[2] + r * 0.6 * math.sin(t)))   # flattened ear (front-back)
    ax, ay = -math.sin(rz) * h, math.cos(rz) * h
    vs.append((base[0] + ax, base[1] + ay, base[2]))
    fs = [tuple(range(n - 1, -1, -1))] + [(k, (k + 1) % n, n) for k in range(n)]
    return vs, fs


# ============================================================================ r3 (2026-12-22) lobby rework helpers

def _rects_minus(ua, ub, va, vb, holes):
    """rectangle [ua,ub]x[va,vb] minus axis-aligned holes (each fully inside, not overlapping in v) -> list of rects"""
    out, vcur = [], va
    for (ha, hb), (hv0, hv1) in sorted(holes, key=lambda h: h[1][0]):
        if hv0 > vcur: out.append((ua, ub, vcur, hv0))
        out += [(ua, ha, hv0, hv1), (hb, ub, hv0, hv1)]
        vcur = hv1
    if vcur < vb: out.append((ua, ub, vcur, vb))
    return out


def _grid_lines(a, b, origin, pitch):
    k0 = math.ceil((a - origin) / pitch + 1e-6)
    out = []
    while origin + k0 * pitch < b - 1e-6:
        out.append(origin + k0 * pitch); k0 += 1
    return out


def _oct(u, v, r):
    return [(u + r * math.cos(math.pi / 8 + k * math.pi / 4), v + r * math.sin(math.pi / 8 + k * math.pi / 4)) for k in range(8)]


def _quad(G, name, mat, a0, a1, y0, y1, b0, b1):
    G.pprism(name, mat, [(a0, b0), (a1, b0), (a1, b1), (a0, b1)], y0, y1)


def r3_ceiling(G, M, u0, u1, v0, v1):
    """suspended 2x2 ft tile ceiling at TILE_Y with T-bars + downlights, 2 stepped coffers on the axis (north: 1 bowl
    pendant; south: transverse, 2 pendants, the 'BLACKMAN AUDITORIUM' letters on its south fascia facing north)"""
    holes = [COF_N, COF_S]
    ug0 = 23.22 + TILE / 2                       # grid lines symmetric about the lobby axis; v from the front lining
    vg0 = v0
    tiles = _rects_minus(u0, u1, v0, v1, holes)
    nb = 0
    for k, (a, b, c, d) in enumerate(tiles):
        _quad(G, f'LOBBY_tiles_{k}', M['ceiling'], a, b, TILE_Y, TILE_Y + CEIL_T, c, d)
        for uu in _grid_lines(a, b, ug0, TILE):
            _quad(G, f'LOBBY_tbar_{nb}', M['plaster'], uu - TBAR_W / 2, uu + TBAR_W / 2, TILE_Y - TBAR_H, TILE_Y + 0.002, c, d); nb += 1
        for vv in _grid_lines(c, d, vg0, TILE):
            _quad(G, f'LOBBY_tbar_{nb}', M['plaster'], a, b, TILE_Y - TBAR_H, TILE_Y + 0.002, vv - TBAR_W / 2, vv + TBAR_W / 2); nb += 1
    # coffers: tier-1 fascia ring (with a 3 cm drop lip below the tiles), tier-1 flat ring, tier-2 fascia, top panel
    for tag, ((ua, ub), (va, vb)) in (('N', COF_N), ('S', COF_S)):
        y1, y2 = TILE_Y + COF_D1, TILE_Y + COF_D1 + COF_D2
        f, lip = 0.05, 0.03
        for nm, a, b, c, d in (('n', ua - f, ub + f, va - f, va), ('s', ua - f, ub + f, vb, vb + f),
                               ('w', ua - f, ua, va, vb), ('e', ub, ub + f, va, vb)):
            _quad(G, f'LOBBY_cof{tag}_f1{nm}', M['ceiling'], a, b, TILE_Y - lip, y1 + 0.01, c, d)
        ia, ib, ic, idd = ua + COF_IN, ub - COF_IN, va + COF_IN, vb - COF_IN
        for k, (a, b, c, d) in enumerate(_rects_minus(ua, ub, va, vb, [((ia, ib), (ic, idd))])):
            _quad(G, f'LOBBY_cof{tag}_ring{k}', M['ceiling'], a, b, y1, y1 + CEIL_T, c, d)
        for nm, a, b, c, d in (('n', ia - f, ib + f, ic - f, ic), ('s', ia - f, ib + f, idd, idd + f),
                               ('w', ia - f, ia, ic, idd), ('e', ib, ib + f, ic, idd)):
            # tier-2 fascia glows warm white (U15/U16: the coffers' inner step is lit -- cove lighting)
            _quad(G, f'LOBBY_cof{tag}_f2{nm}', M['downlight'], a, b, y1 - 0.01, y2 + 0.01, c, d)
        _quad(G, f'LOBBY_cof{tag}_top', M['ceiling'], ia - f, ib + f, y2, y2 + CEIL_T, ic - f, idd + f)
    r3_letters(G, M, COF_S[1][1], TILE_Y + COF_D1 / 2)
    # bowl pendants (brass rim + rods, warm glass bowl)
    for k, (pu, pv) in enumerate(PEND):
        inN = COF_N[0][0] < pu < COF_N[0][1] and COF_N[1][0] < pv < COF_N[1][1]
        ytop = TILE_Y + COF_D1 + COF_D2 if inN or (COF_S[1][0] + COF_IN < pv < COF_S[1][1] - COF_IN and
                                                  COF_S[0][0] + COF_IN < pu < COF_S[0][1] - COF_IN) else TILE_Y + COF_D1
        r3_pendant(G, M, k, pu, pv, TILE_Y - PEND_DROP, ytop)
    # recessed downlights on tile centres (U15/U16: rows in the flat tile bands, none inside the coffers)
    pts = [(19.4, 1.5), (27.0, 1.5), (19.4, 2.8), (27.0, 2.8), (19.4, 3.8), (23.22, 3.8), (27.0, 3.8)]
    pts += [(u, v) for v in (7.7, 9.3) for u in (18.7, 21.72, 24.72, 27.72)]
    for k, (u, v) in enumerate(pts):
        u = 23.22 + round((u - 23.22) / TILE) * TILE                # tile centres (grid lines at 23.22 +- TILE/2)
        v = vg0 + (math.floor((v - vg0) / TILE) + 0.5) * TILE
        G.pprism(f'LOBBY_downlight_{k}', M['downlight'], _oct(u, v, 0.11), TILE_Y - 0.012, TILE_Y + 0.003)


def r3_letters(G, M, v_face, yc):
    """gold 'BLACKMAN AUDITORIUM' caps on the north face of the south coffer fascia (plan v = v_face), centred on the
    axis, reading left -> right for a viewer facing south (text +x -> plan -u)"""
    import bpy
    cu = bpy.data.curves.new('LOBBY_letters_txt', 'FONT')
    cu.body = LET_TEXT; cu.align_x = 'CENTER'; cu.size = 1.0; cu.extrude = 0.5; cu.resolution_u = 2
    ob = bpy.data.objects.new('LOBBY_letters_tmp', cu); bpy.context.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob, do_unlink=True); bpy.data.curves.remove(cu)
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]; zs = [v.co.z for v in me.vertices]
    k = LET_H / (max(ys) - min(ys))
    xm, ym, z0, z1 = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2, min(zs), max(zs)
    V = [(23.22 - k * (v.co.x - xm), yc + k * (v.co.y - ym), v_face + 0.004 - 0.020 * (v.co.z - z0) / (z1 - z0))   # front (+z) -> north (-v)
         for v in me.vertices]
    F = [tuple(p.vertices) for p in me.polygons]
    bpy.data.meshes.remove(me)
    o = pmesh(G, 'LOBBY_letters', M['brass'], [(u, y, v) for u, y, v in V], F)
    print(f'[lobby r3] letters: cap height {LET_H} m, length {k * (max(xs) - min(xs)):.2f} m (U15 ~3.7), {len(F)} faces')
    return o


def r3_pendant(G, M, k, pu, pv, yrim, ytop, n=12):
    """bowl pendant: half-ellipsoid glass bowl (open top) under a brass rim band, 3 brass rods to a brass canopy"""
    V, F = [], []
    rings = [(PEND_R, 0.0), (PEND_R * 0.93, -PEND_D * 0.45), (PEND_R * 0.70, -PEND_D * 0.82), (PEND_R * 0.35, -PEND_D)]
    for r, dy in rings:
        for j in range(n):
            t = 2 * math.pi * j / n
            V.append((pu + r * math.cos(t), yrim + dy, pv + r * math.sin(t)))
    for i in range(len(rings) - 1):
        for j in range(n):
            a, b = i * n + j, i * n + (j + 1) % n
            F.append((a, b, b + n, a + n))
    F.append(tuple(range((len(rings) - 1) * n + n - 1, (len(rings) - 1) * n - 1, -1)))
    pmesh(G, f'LOBBY_pendant_{k}_bowl', M['downlight'], V, F, smooth=True)
    V, F = [], []
    for r0, r1, y0, y1 in ((PEND_R + 0.012, PEND_R + 0.012, yrim - 0.035, yrim + 0.012),):
        for j in range(n):
            t = 2 * math.pi * j / n
            V += [(pu + r0 * math.cos(t), y0, pv + r0 * math.sin(t))]
        for j in range(n):
            t = 2 * math.pi * j / n
            V += [(pu + r1 * math.cos(t), y1, pv + r1 * math.sin(t))]
        F += [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)]
    for j in range(3):                      # 3 rods from the rim to the canopy
        t = 2 * math.pi * j / 3 + 0.3
        vs, fs = tube((pu + PEND_R * math.cos(t), yrim + 0.01, pv + PEND_R * math.sin(t)), (pu, ytop - 0.06, pv), 0.006, n=4)
        F += [tuple(i + len(V) for i in f) for f in fs]; V += vs
    vs, fs = tube((pu, ytop - 0.07, pv), (pu, ytop + 0.01, pv), 0.06, n=8)   # canopy
    F += [tuple(i + len(V) for i in f) for f in fs]; V += vs
    pmesh(G, f'LOBBY_pendant_{k}_brass', M['brass'], V, F)


def r3_office(G, M, box, u1, v0, T, FL, YB, YT):
    """glass-walled office at the north end of the east wall (U15/U16): frameless glass on the wall line with a mullion,
    dark frame + sill; a shallow ESTIMATED room behind (OFF_U1/OFF_V1) with 3 red chairs facing the glass and a door"""
    ga, gb = OFF_GV
    yg = FL + OFF_GH
    gu0, gu1 = u1 - 0.006, u1 + 0.006
    box('LOBBY_office_glass', M['glass'], gu0, gu1, FL + 0.05, yg, ga, gb)
    box('LOBBY_office_mullion', M['step_marble'], gu0 - 0.004, gu1 + 0.004, FL + 0.05, yg, 1.375 - 0.01, 1.375 + 0.01)
    box('LOBBY_office_sill', M['dark_marble'], u1 - 0.03, u1 + 0.05, YB, FL + 0.05, ga, gb)
    box('LOBBY_office_head', M['mahogany_dark'], u1 - 0.035, u1 + 0.02, yg - 0.01, yg + 0.04, ga, gb)
    box('LOBBY_office_jambS', M['mahogany_dark'], u1 - 0.035, u1 + 0.02, FL, yg, gb - 0.02, gb + 0.03)
    # the room (estimate): floor, ceiling, walls (north = front lining extension), back door, light, chairs
    ua, ub = u1 + T, OFF_U1
    G.pslab('LOBBY_office_floor', M['corridor_floor'], [(u1 - 0.01, v0), (ub, v0), (ub, OFF_V1), (u1 - 0.01, OFF_V1)], FL)
    _quad(G, 'LOBBY_office_ceiling', M['ceiling'], u1, ub, FL + OFF_CH, FL + OFF_CH + 0.05, v0, OFF_V1)
    box('LOBBY_office_wallN', M['plaster'], u1 + T - 0.01, ub + T, YB, FL + OFF_CH + 0.06, v0, v0 + T)
    box('LOBBY_office_wallE', M['plaster'], ub, ub + T, YB, FL + OFF_CH + 0.06, v0, OFF_V1 + T)
    box('LOBBY_office_wallS', M['plaster'], u1 + T - 0.01, ub, YB, FL + OFF_CH + 0.06, OFF_V1, OFF_V1 + T)
    box('LOBBY_office_door', M['door_wood'], ub - 0.03, ub + EMB, FL, FL + 2.1, 1.20, 2.10)
    G.pprism('LOBBY_office_light', M['downlight'], [(30.0, 1.2), (30.6, 1.2), (30.6, 2.4), (30.0, 2.4)],
             FL + OFF_CH - 0.01, FL + OFF_CH + 0.002)
    for k, cv in enumerate((0.95, 1.55, 2.15)):             # U15: 3 red tub chairs in a row behind the glass
        cu = u1 + 0.75
        box(f'LOBBY_office_chair{k}_seat', M['red_paint'], cu - 0.25, cu + 0.25, FL + 0.38, FL + 0.48, cv - 0.25, cv + 0.25)
        box(f'LOBBY_office_chair{k}_back', M['red_paint'], cu + 0.17, cu + 0.27, FL + 0.48, FL + 0.82, cv - 0.25, cv + 0.25)
        for j, (du, dv) in enumerate(((-0.2, -0.2), (-0.2, 0.2), (0.2, -0.2), (0.2, 0.2))):
            box(f'LOBBY_office_chair{k}_leg{j}', M['door_wood'], cu + du - 0.015, cu + du + 0.015, FL, FL + 0.385,
                cv + dv - 0.015, cv + dv + 0.015)
    G.pcol('COL_LOBBY_office', u1, ub, v0, OFF_V1, 0, FL + OFF_CH)


def r3_slats(G, M, box, u1, FL, YB):
    """east wall: horizontal cherry slats in a right triangle under the line (SLAT_V0, floor) -> (SLAT_V1, ceiling),
    a diagonal fascia board along that line, dark marble base, and the inserts (2 lattice grilles + plain panel, fire
    hose valve cabinet, fire-alarm annunciator with its red label) cut into the slats (U10, U15)"""
    ub, uf = u1 - 0.005, u1 - 0.005 - SLAT_D          # slat back (in the panelling) / slat face
    ybase = FL + SKIRT_H
    box('LOBBY_slat_base', M['dark_marble'], uf - 0.02, ub, YB, ybase, SLAT_V0 - 0.02, SLAT_V1)
    # dark backing in the slat triangle: the 3 cm gaps read dark (U10), not as the mahogany panelling behind
    tri = [(SLAT_V0, FL), (SLAT_V1, FL), (SLAT_V1, TILE_Y)]
    bu0, bu1 = u1 - 0.05, u1 - 0.036          # in front of the panelling (29.04) and the stiles (29.03)
    V = [(uu, y, v) for uu in (bu0, bu1) for v, y in tri]
    pmesh(G, 'LOBBY_slat_backing', M['mahogany_dark'], V, [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)])
    inserts = [(GRILLE_V, (GRILLE_Y[0], GRILLE_Y[3])), (FDC_V, FDC_Y), (ANN_V, ANN_Y)]
    def vstart(y):
        return SLAT_V0 + (y - FL) / (TILE_Y - FL) * (SLAT_V1 - SLAT_V0)
    k, y = 0, ybase + (SLAT_P - SLAT_H)
    while y + SLAT_H <= TILE_Y + 1e-6:
        va = vstart(y + SLAT_H / 2)
        segs = [(va, SLAT_V1)]
        for (iv0, iv1), (iy0, iy1) in inserts:
            if y < FL + iy1 and y + SLAT_H > FL + iy0:
                nsegs = []
                for a, b in segs:
                    if iv1 <= a or iv0 >= b: nsegs.append((a, b)); continue
                    if iv0 > a: nsegs.append((a, iv0))
                    if iv1 < b: nsegs.append((iv1, b))
                segs = nsegs
        for j, (a, b) in enumerate(segs):
            if b - a > 0.03: box(f'LOBBY_slat_{k}_{j}', M['cherry_slat'], uf, ub, y, y + SLAT_H, a, b)
        k += 1; y += SLAT_P
    # diagonal fascia board over the slat ends (U15: a thick cherry board along the slope)
    th, wd = 0.05, 0.11
    dv, dy = SLAT_V1 - SLAT_V0, TILE_Y - FL
    ln = math.hypot(dv, dy); nv, ny = -dy / ln, dv / ln            # unit normal (up/north side) in the (v, y) plane
    p0, p1 = (SLAT_V0 - 0.02, FL), (SLAT_V1, TILE_Y)
    V, F = [], []
    for (pv, py) in (p0, p1):
        for s_ in (-0.5, 0.5):
            for uu in (ub, ub - wd):
                V.append((uu, py + s_ * th * ny, pv + s_ * th * nv))
    F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 2, 6, 4), (1, 5, 7, 3), (0, 4, 5, 1), (2, 3, 7, 6)]
    pmesh(G, 'LOBBY_slat_fascia', M['cherry_slat'], [(u, max(y, FL - 0.005), v) for u, y, v in V], F)
    # inserts (faces 5 mm behind the slat face)
    fi = uf + 0.005
    (g0, g1), (y0, y1, y2, y3) = GRILLE_V, GRILLE_Y
    box('LOBBY_grille_frame', M['mahogany_dark'], fi, ub, FL + y0, FL + y3, g0, g1)
    box('LOBBY_grille_panel', M['cherry_slat'], fi - 0.004, fi + 0.01, FL + y1 + 0.03, FL + y2 - 0.03, g0 + 0.04, g1 - 0.04)
    nb = 0
    for ya, yb in ((y0, y1), (y2, y3)):
        box(f'LOBBY_grille_back{nb}', M['dark_marble'], fi - 0.002, fi + 0.02, FL + ya + 0.04, FL + yb - 0.04, g0 + 0.04, g1 - 0.04)
        for vv in [g0 + 0.04 + i * (g1 - g0 - 0.08) / 13 for i in range(1, 13)]:
            box(f'LOBBY_grille_bar{nb}', M['cherry_slat'], fi - 0.008, fi + 0.004, FL + ya + 0.04, FL + yb - 0.04, vv - 0.012, vv + 0.012); nb += 1
        for yy in [ya + 0.04 + i * (yb - ya - 0.08) / 5 for i in range(1, 5)]:
            box(f'LOBBY_grille_bar{nb}', M['cherry_slat'], fi - 0.008, fi + 0.004, FL + yy - 0.012, FL + yy + 0.012, g0 + 0.04, g1 - 0.04); nb += 1
    (f0, f1), (fy0, fy1) = FDC_V, FDC_Y
    box('LOBBY_fdc_frame', M['step_marble'], fi - 0.01, ub, FL + fy0, FL + fy1, f0, f1)
    box('LOBBY_fdc_glass', M['glass'], fi - 0.016, fi - 0.008, FL + fy0 + 0.06, FL + fy1 - 0.06, f0 + 0.06, f1 - 0.06)
    box('LOBBY_fdc_valve', M['red_paint'], fi - 0.008, fi + 0.0, FL + fy0 + 0.25, FL + fy0 + 0.36, (f0 + f1) / 2 - 0.08, (f0 + f1) / 2 + 0.08)
    (a0, a1), (ay0, ay1) = ANN_V, ANN_Y
    box('LOBBY_annunciator', M['red_paint'], fi - 0.02, ub, FL + ay0, FL + ay1, a0, a1)
    box('LOBBY_annunciator_lcd', M['dark_marble'], fi - 0.026, fi - 0.018, FL + ay0 + 0.12, FL + ay1 - 0.05, a0 + 0.06, a1 - 0.06)
    box('LOBBY_firealarm_label', M['red_paint'], fi - 0.012, ub, FL + ay1 + 0.04, FL + ay1 + 0.11, (a0 + a1) / 2 - 0.09, (a0 + a1) / 2 + 0.09)
    G.pcol('COL_LOBBY_slats', u1 - 0.17, u1, SLAT_V0, SLAT_V1, 0, TILE_Y)


def r3_directory(G, M, box, u, v_face, y_floor, into=-1):
    """Ell Hall directory (U9 look): navy 'Welcome' header sign over a pale frosted-glass panel on stand-offs with dark
    text lines (no real text). Centred at plan u on a wall whose room-side face is v_face; into = -1 if the room is on the
    -v side. Placed only when DIRECTORY_POS is set (PENDING-USER Q3/Q4) or for the scratch preview."""
    W, yh0, yh1, yp0, yp1 = 0.95, 2.10, 2.42, 0.75, 2.02     # src: U9 -- header ~0.95 x 0.32, panel ~0.95 x 1.27
    def wb(nm, m, a, b, y0, y1, d0, d1):
        p_, q_ = sorted((v_face + into * d0, v_face + into * d1))
        box(f'LOBBY_dir_{nm}', m, u - W / 2 + a, u - W / 2 + b, y_floor + y0, y_floor + y1, p_, q_)
    wb('header', M['dark_marble'], 0, W, yh0, yh1, -0.005, 0.02)
    wb('panel', M['plaster'], 0, W, yp0, yp1, 0.02, 0.032)
    wb('glass', M['glass'], -0.01, W + 0.01, yp0 - 0.01, yp1 + 0.01, 0.034, 0.042)
    for k in range(4):
        wb(f'so{k}', M['brass'], 0.04 + (k % 2) * (W - 0.10), 0.06 + (k % 2) * (W - 0.10),
           yp0 + 0.04 + (k // 2) * (yp1 - yp0 - 0.10), yp0 + 0.06 + (k // 2) * (yp1 - yp0 - 0.10), -0.005, 0.046)
    wb('title', M['mahogany_dark'], 0.25, W - 0.25, yp1 - 0.12, yp1 - 0.08, 0.030, 0.0335)
    for k in range(14):                                       # floor headings + listing lines (U9: 5 floors)
        y = yp1 - 0.20 - k * 0.07
        wb(f'line{k}', M['mahogany_dark'], 0.08, 0.08 + (0.55 if k % 3 == 0 else 0.75), y, y + 0.018, 0.030, 0.0335)
    wb('hdrtext', M['plaster'], 0.30, W - 0.10, yh0 + 0.12, yh0 + 0.17, -0.008, 0.0)


def build(bk, G, M):
    Z = G.PLAN['zones']['lobby']
    S = G.PLAN['zones']['blackman_steps']
    DR = G.PLAN['zones']['blackman_doors']
    L2, YC = G.level('L2'), G.level('lobby_ceiling')
    (u0, v0), (u1, _), (_, v1) = Z['poly'][0], Z['poly'][1], Z['poly'][2]
    T = G.PLAN['walls']['partition']         # 0.2
    YT = YC + 0.03                           # wall tops tuck into the ceiling slab (no coplanar top faces)
    YB = L2 - 0.005                          # wall/step bottoms start inside the floor slab
    FL = L2 + 0.01                           # finished floor (1 cm above the exterior vestibule floor)

    def box(name, mat, a0, a1, y0, y1, b0, b1):
        # exact plan box: corners mapped through the bilinear G.T (a rigid G.pbox drifts ~5 cm over 10 m because the
        # footprint is skewed, which opened the panelling/door-wall corners)
        G.pprism(name, mat, [(a0, b0), (a1, b0), (a1, b1), (a0, b1)], y0, y1)

    # ---------------- floor + ceiling
    # r3: limestone field + green-black border bands along both side walls (U9/U10/U17), split into adjacent slabs
    # (no overlapping coplanar faces); the bands run from the front to the foot of the steps
    S0 = G.PLAN['zones']['blackman_steps']
    vst = S0['v_top'] - S0['landing'] - (S0['risers'] - 1) * S0['tread']
    bw0 = u0 + PANEL_T + 0.015 + BORDER_GAP                  # west band (from the r2 skirt face)
    be1 = u1 - 0.005 - SLAT_D - 0.02 - BORDER_GAP            # east band (from the slat base face)
    cuts_u = [(u0, bw0, 'floor_marble'), (bw0, bw0 + BORDER_W, 'dark_marble'), (bw0 + BORDER_W, be1 - BORDER_W, 'floor_marble'),
              (be1 - BORDER_W, be1, 'dark_marble'), (be1, u1, 'floor_marble')]
    for k, (a, b, m) in enumerate(cuts_u):
        if m == 'dark_marble':
            G.pslab(f'LOBBY_border_{k}', M[m], [(a, v0), (b, v0), (b, vst), (a, vst)], FL)
            G.pslab(f'LOBBY_floor_{k}b', M['floor_marble'], [(a, vst), (b, vst), (b, v1), (a, v1)], FL)
        else:
            G.pslab(f'LOBBY_floor_{k}', M[m], [(a, v0), (b, v0), (b, v1), (a, v1)], FL)
    r3_ceiling(G, M, u0, u1, v0, v1)
    # hidden shadow cap above the ceiling (render fix, as FOYER_ceiling_cap): three.js shadow maps store the casters'
    # back faces, so the thin ceiling let the sun light a band under it; a thick slab higher up moves that depth
    box('LOBBY_ceiling_cap', M['ceiling'], u0 - T, u1 + T, YC + CAP_GAP, YC + CAP_GAP + CAP_T, v0, v1 + 0.2)

    # ---------------- front wall lining (inside face at v0) with the 3 entrance openings (= the exterior doors)
    ents = sorted(G.PLAN['entrances'], key=lambda e: e['u'])
    xs = [u0 - T]
    for e in ents: xs += [e['u'] - e['w'] / 2 - 0.06, e['u'] + e['w'] / 2 + 0.06]
    xs.append(u1 + T)
    for i in range(0, len(xs), 2):
        box(f'LOBBY_front_{i}', M['plaster'], xs[i], xs[i + 1], YB, YT, v0, v0 + T)
        G.pcol(f'COL_LOBBY_front_{i}', xs[i], xs[i + 1], v0 - 0.1, v0 + T, 0, YC)
    for i in range(1, len(xs) - 1, 2):
        box(f'LOBBY_front_head_{i}', M['plaster'], xs[i], xs[i + 1], L2 + ents[0]['h'] + 0.06, YT, v0, v0 + T)
    # r3: mahogany panelling + dark skirt on the inside face of the front wall, up to the tile ceiling (U16: mahogany
    # panels between and above the 3 entrance bays; r2 had plain plaster here)
    vf = v0 + T
    ya = L2 + ents[0]['h'] + 0.06
    for i in range(0, len(xs), 2):
        a, b = max(xs[i], u0 + PANEL_T), min(xs[i + 1], u1 - 0.04)
        box(f'LOBBY_front_panel_{i}', M['mahogany'], a, b, YB, TILE_Y + 0.02, vf - EMB, vf + PANEL_T)
        box(f'LOBBY_front_skirt_{i}', M['dark_marble'], a, b, YB, FL + SKIRT_H, vf - EMB, vf + PANEL_T + 0.015)
    for i in range(1, len(xs) - 1, 2):
        box(f'LOBBY_front_panelhead_{i}', M['mahogany'], xs[i], xs[i + 1], ya, TILE_Y + 0.02, vf - EMB, vf + PANEL_T)
        box(f'LOBBY_front_transom_{i}', M['mahogany_dark'], xs[i], xs[i + 1], ya, ya + 0.06, vf - EMB, vf + PANEL_T + 0.01)

    # ---------------- side walls (closed; brief) with mahogany panelling, skirting, cap rail and panel joints
    vw0, vw1 = v0 + T, v1 + 0.25              # wall runs into the door-wall corner (foyer north wall starts at 10.1)
    yp = L2 + PANEL_TOP
    yg = FL + OFF_GH                          # r3: office glass head (east wall only)
    for side, uw, sg in (('W', u0, +1), ('E', u1, -1)):
        a, b = sorted((uw, uw - sg * T))
        if side == 'W':
            box(f'LOBBY_side{side}', M['plaster'], a, b, YB, YT, v0, vw1)
        else:   # r3: the wall is open below the glass head for the office front (U15/U16)
            box('LOBBY_sideE_n', M['plaster'], a, b, YB, YT, v0, OFF_GV[0])
            box('LOBBY_sideE_head', M['plaster'], a, b, yg, YT, OFF_GV[0], OFF_GV[1])
            box('LOBBY_sideE_s', M['plaster'], a, b, YB, YT, OFF_GV[1], vw1)
        G.pcol(f'COL_LOBBY_side{side}', a, b, v0, vw1, 0, YC)
        def strip(nm, mat, t_in, y0, y1, va, vb, glass_cut=False):
            p, q = sorted((uw - sg * EMB, uw + sg * t_in))
            if side == 'E' and glass_cut and va < OFF_GV[1] and vb > OFF_GV[0]:
                if va < OFF_GV[0]: box(f'LOBBY_{nm}_{side}', mat, p, q, y0, y1, va, OFF_GV[0])
                if y1 > yg: box(f'LOBBY_{nm}_{side}_g', mat, p, q, max(y0, yg), y1, OFF_GV[0], OFF_GV[1])
                if vb > OFF_GV[1]: box(f'LOBBY_{nm}_{side}_s', mat, p, q, y0, y1, OFF_GV[1], vb)
                return
            box(f'LOBBY_{nm}_{side}', mat, p, q, y0, y1, va, vb)
        strip('panel', M['mahogany'], PANEL_T, YB, yp, vw0 - 0.05, v1 + 0.05, True)
        strip('cap', M['mahogany_dark'], PANEL_T + 0.03, yp - 0.05, yp + 0.03, vw0 - 0.05, v1 + 0.05)
        strip('skirt', M['dark_marble'], PANEL_T + 0.015, YB, FL + SKIRT_H, vw0 - 0.05, v1 + 0.05, True)
        n_st = int((v1 - vw0) / STILE_PITCH)
        for k in range(1, n_st + 1):
            vv = vw0 + k * (v1 - vw0) / (n_st + 1)
            if side == 'E' and OFF_GV[0] - 0.05 < vv < OFF_GV[1] + 0.05:
                strip(f'stile{k}', M['mahogany_dark'], PANEL_T + 0.01, yg, yp - 0.05, vv - 0.025, vv + 0.025)
                continue
            strip(f'stile{k}', M['mahogany_dark'], PANEL_T + 0.01, FL + SKIRT_H, yp - 0.05, vv - 0.025, vv + 0.025)
    r3_office(G, M, box, u1, v0, T, FL, YB, YT)
    r3_slats(G, M, box, u1, FL, YB)
    if DIRECTORY_POS is not None:
        r3_directory(G, M, box, DIRECTORY_POS[0], DIRECTORY_POS[1], FL, DIRECTORY_POS[2])
    elif os.environ.get('ELL_LOBBY_PREVIEW_DIRECTORY'):     # scratch preview only (never in the shared export)
        r3_directory(G, M, box, 17.95, v0 + T + PANEL_T, FL, +1)
    # r3: one dark entrance mat wall to wall inside the 3 doors (U15 foreground, U16)
    box('LOBBY_mat', M['tunnel_carpet'], u0 + PANEL_T + 0.02, u1 - 0.05, FL - 0.005, FL + MAT_T, v0, MAT_V1)

    # ---------------- marble steps up to the Blackman doors (full lobby width, ends tucked into the side walls)
    n, rise, tread, land = S['risers'], S['rise'], S['tread'], S['landing']
    vtop = S['v_top']
    vstart = vtop - land - (n - 1) * tread
    ua, ub = u0 - 0.05, u1 + 0.05
    dark_d = 0.03                                     # the dark first riser is a 3 cm marble facing on step 1
    for j in range(1, n + 1):
        va = vstart + (j - 1) * tread + (dark_d if j == 1 else 0.0)
        vb = vstart + j * tread + 0.01 if j < n else vtop   # 1 cm under the next step (hidden), last one to the wall
        box(f'LOBBY_step_{j}', M['step_marble'], ua, ub, YB, L2 + j * rise + 0.01, va, vb)
    box('LOBBY_riser_1', M['dark_marble'], ua, ub, YB, L2 + rise + 0.01, vstart, vstart + dark_d)
    G.pstair('STAIR_LOBBY_steps', u0, u1, vstart - 0.05, vtop - land, FL, L2 + n * rise + 0.01, up='+v')
    G.pwalk('WALK_LOBBY_landing', u0, u1, vtop - land, vtop + 0.25, L2 + n * rise + 0.01)
    G.pwalk('WALK_LOBBY_floor', u0, u1, v0 - 0.3, vstart, FL)
    # thresholds through the 3 entrance openings onto the exterior terrace (lane A's vestibule floor is gone; the terrace
    # walkable ends at the facade plane v 0). Added by the lead for the integration walk test (review-lobby.md fix 1).
    for e in G.PLAN['entrances']:
        G.pwalk(f"WALK_LOBBY_threshold_{e['id']}", e['u'] - e['w'] / 2 - 0.05, e['u'] + e['w'] / 2 + 0.05, -0.3, v0 + 0.1, FL)

    # ---------------- Blackman door wall: mahogany wall with 3 openings, dark casings, piers with vents and marble bases
    yl = L2 + n * rise                        # landing structural level (finished +0.01)
    pw, dh, wt = DR['pair_w'], DR['door_h'], DR['wall_t']
    cuts = [u0] + sum(([c - pw / 2, c + pw / 2] for c in DR['pairs_u']), []) + [u1]
    for i in range(0, len(cuts), 2):
        box(f'LOBBY_doorwall_{i}', M['mahogany'], cuts[i], cuts[i + 1], yl - 0.05, YT, vtop, vtop + wt)
        G.pcol(f'COL_LOBBY_doorwall_{i}', cuts[i], cuts[i + 1], vtop, vtop + wt, 0, YC)
    for i in range(1, len(cuts) - 1, 2):
        box(f'LOBBY_doorwall_head_{i}', M['mahogany'], cuts[i], cuts[i + 1], yl + 0.01 + dh, YT, vtop, vtop + wt)
    # piers between the pairs (between consecutive openings)
    mid = sorted(DR['pairs_u'])[len(DR['pairs_u']) // 2]
    for k in range(len(DR['pairs_u']) - 1):
        pa, pb = cuts[2 * k + 2], cuts[2 * k + 3]      # pier u range
        # dark casing on the side facing the middle pair (photo003: 55 px band next to the middle doors)
        ca, cb = (pb - CASING_W, pb) if pb <= mid else (pa, pa + CASING_W)
        box(f'LOBBY_casing_{k}', M['mahogany_dark'], ca, cb, yl, yl + 0.01 + dh, vtop - 0.02, vtop + EMB)
        la, lb = (pa, ca) if pb <= mid else (cb, pb)      # light panel part of the pier
        lc = (la + lb) / 2
        for vy in DR['pier_vents_y']:
            box(f'LOBBY_vent_{k}_{vy:.2f}', M['dark_marble'], lc - VENT_W / 2, lc + VENT_W / 2,
                   yl + vy - VENT_H / 2, yl + vy + VENT_H / 2, vtop - 0.006, vtop + EMB)
        # dark marble pier base: from tread (n-1) up to just above the landing, front flush 2 cm before the top riser
        ba, bb = (lb - PIER_BASE_IN - PIER_BASE_W, lb - PIER_BASE_IN) if pb <= mid else (la + PIER_BASE_IN, la + PIER_BASE_IN + PIER_BASE_W)
        box(f'LOBBY_pierbase_{k}', M['dark_marble'], ba, bb, L2 + (n - 1) * rise,
               yl + PIER_BASE_UP, vtop - land - 0.02, vtop + EMB)
        G.pcol(f'COL_LOBBY_pierbase_{k}', ba, bb, vtop - land - 0.02, vtop, 0, yl + 1.0)
    # head casing over the middle pair
    box('LOBBY_casing_head', M['mahogany_dark'], mid - pw / 2 - CASING_W, mid + pw / 2 + CASING_W,
           yl + 0.01 + dh, yl + 0.01 + dh + 0.25, vtop - 0.02 - 0.001, vtop + EMB)

    # r3: lit digital screen on the east end of the door wall (U10, U15); the west one is PENDING (see SCREEN_E)
    (sa, sb), (sy0, sy1) = SCREEN_E
    box('LOBBY_screenE_bezel', M['dark_marble'], sa, sb, yl + sy0, yl + sy1, vtop - 0.05, vtop + EMB)
    box('LOBBY_screenE_face', M['downlight'], sa + 0.03, sb - 0.03, yl + sy0 + 0.03, yl + sy1 - 0.03, vtop - 0.056, vtop - 0.04)
    for k, (f0, f1) in enumerate(((0.06, 0.62), (0.68, 0.80), (0.86, 0.97))):   # red layout blocks (U15 "OUR IMPACT")
        h0, h1 = yl + sy0 + 0.03 + f0 * (sy1 - sy0 - 0.06), yl + sy0 + 0.03 + f1 * (sy1 - sy0 - 0.06)
        box(f'LOBBY_screenE_red{k}', M['red_paint'], sa + 0.06, sb - 0.06, h0, h1, vtop - 0.060, vtop - 0.050)

    # ---------------- the 6 glazed leaves (closed, passable: no collider in the openings)
    yf = yl + 0.01                           # finished landing / foyer threshold
    lv0, lv1 = vtop + LEAF_V, vtop + LEAF_V + LEAF_T
    kick, pbar, pull = DR['kick_plate_h'], DR['push_bar_y'], DR['pull_y']
    for i, c in enumerate(DR['pairs_u']):
        o0, o1 = c - pw / 2, c + pw / 2
        for nm, a, b in (('L', o0 - EMB, o0 + JAMB), ('R', o1 - JAMB, o1 + EMB)):
            box(f'LOBBY_jamb_{i}{nm}', M['mahogany_dark'], a, b, yf - 0.005, yf + dh, vtop - 0.015, vtop + wt - 0.01)
        box(f'LOBBY_jamb_{i}T', M['mahogany_dark'], o0 + JAMB - EMB, o1 - JAMB + EMB, yf + dh - JAMB, yf + dh + EMB,
               vtop - 0.015, vtop + wt - 0.01)
        lw = (pw - 2 * JAMB) / 2
        for side, a in (('a', o0 + JAMB), ('b', o0 + JAMB + lw)):
            b = a + lw
            meet_left = side == 'b'                 # meeting stile: right edge of leaf a, left edge of leaf b
            tag = f'{i}{side}'
            box(f'LOBBY_kick_{tag}', M['brass'], a + 0.003, b - 0.003, yf + 0.005, yf + kick, lv0 - 0.004, lv1 + 0.004)
            box(f'LOBBY_stileA_{tag}', M['mahogany_dark'], a, a + LEAF_STILE, yf + kick - EMB, yf + dh - JAMB, lv0, lv1)
            box(f'LOBBY_stileB_{tag}', M['mahogany_dark'], b - LEAF_STILE, b, yf + kick - EMB, yf + dh - JAMB, lv0, lv1)
            box(f'LOBBY_rail_{tag}', M['mahogany_dark'], a + LEAF_STILE - EMB, b - LEAF_STILE + EMB,
                   yf + dh - JAMB - LEAF_TOP, yf + dh - JAMB, lv0, lv1)
            box(f'LOBBY_glass_{tag}', M['glass'], a + LEAF_STILE - EMB, b - LEAF_STILE + EMB,
                   yf + kick - EMB, yf + dh - JAMB - LEAF_TOP + EMB, lv0 + 0.02, lv1 - 0.02)
            # push bar across the leaf (lobby face) and the vertical pull on the meeting stile
            box(f'LOBBY_pushbar_{tag}', M['brass'], a + 0.04, b - 0.04, yf + pbar - 0.02, yf + pbar + 0.02,
                   lv0 - 0.05, lv0 - 0.02)
            for sgn, x in ((+1, a + 0.04), (-1, b - 0.04)):
                box(f'LOBBY_barpost_{tag}{sgn}', M['brass'], x - 0.012, x + 0.012, yf + pbar - 0.012, yf + pbar + 0.012,
                       lv0 - 0.03, lv0 + EMB)
            pu = (a + 0.05) if meet_left else (b - 0.05)
            box(f'LOBBY_pull_{tag}', M['brass'], pu - 0.015, pu + 0.015, yf + pull[0], yf + pull[1],
                   lv0 - 0.045, lv0 - 0.015)

    # ---------------- brass handrails down the steps (2 posts + sloped rail)
    rails = list(S['rails_u']) + [23.22 - END_RAIL_DU, 23.22 + END_RAIL_DU]   # r3: + the 2 step-end rails (U15)
    for k, ru in enumerate(rails):
        def tread_mid(j): return vstart + (j - 0.5) * tread   # middle of tread j (tread j is the top of step j)
        vlo, vhi = tread_mid(RAIL_LO_TREAD), tread_mid(RAIL_HI_TREAD)
        ylo, yhi = L2 + RAIL_LO_TREAD * rise + 0.01, L2 + RAIL_HI_TREAD * rise + 0.01
        parts = [((ru, ylo - EMB, vlo), (ru, ylo + RAIL_H, vlo)),
                 ((ru, yhi - EMB, vhi), (ru, yhi + RAIL_H, vhi)),
                 ((ru, ylo + RAIL_H, vlo - 0.04), (ru, yhi + RAIL_H + 0.02, vhi + 0.03))]
        V, F = [], []
        for p0, p1 in parts:
            vs, fs = tube(p0, p1, RAIL_R)
            F += [tuple(i + len(V) for i in f) for f in fs]; V += vs
        pmesh(G, f'LOBBY_handrail_{k}', M['brass'], V, F)
        G.pcol(f'COL_LOBBY_handrail_{k}', ru - 0.08, ru + 0.08, vlo - 0.08, vtop - land, 0, yhi + RAIL_H)

    # ---------------- King Husky on its plinth (faces north, toward the entrance)
    st = Z['statue']
    dog_h = st['dog_h']
    pu_, pv_, ph = st['plinth'][0] / 2, st['plinth'][1] / 2, st['plinth'][2]
    box('LOBBY_husky_plinth', M['dark_marble'], st['u'] - pu_, st['u'] + pu_, YB, L2 + ph, st['v'] - pv_, st['v'] + pv_)
    yb0 = L2 + ph
    box('LOBBY_husky_base', M['bronze'], st['u'] - pu_ + EMB, st['u'] + pu_ - EMB, yb0 - EMB, yb0 + BASE_SLAB,
           st['v'] - pv_ + EMB, st['v'] + pv_ - EMB)
    ys = yb0 + BASE_SLAB
    geo = {'bronze': ([], []), 'brass': ([], [])}
    for kind, m, c, r, x in husky_parts(dog_h):
        if kind == 'ell': vs, fs = ellipsoid(c, r, x)
        elif kind == 'cyl': vs, fs = tube(c, r, x, n=8)
        else: vs, fs = cone(c, r[0], r[1], x)
        if c[1] >= 1.08 * dog_h / 1.40:      # head parts: turned toward the dog's right (+u), photo003
            ch, sh = math.cos(HEAD_YAW), math.sin(HEAD_YAW)
            vs = [(px * ch + (pz - 0.03) * sh, py, -px * sh + (pz - 0.03) * ch + 0.03) for px, py, pz in vs]
        V, F = geo[m]
        F += [tuple(i + len(V) for i in f) for f in fs]
        # statue-local (x, y, z) -> plan (u, y, v): forward (+z) is north = -v
        V += [(st['u'] + px, ys - EMB + py, st['v'] - pz) for px, py, pz in vs]
    pmesh(G, 'LOBBY_husky', M['bronze'], *geo['bronze'], smooth=True)
    pmesh(G, 'LOBBY_husky_muzzle', M['brass'], *geo['brass'], smooth=True)
    G.pcol('COL_LOBBY_husky', st['u'] - pu_, st['u'] + pu_, st['v'] - pv_, st['v'] + pv_, 0, ys + dog_h)
