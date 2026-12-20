"""Zone LOBBY: entrance lobby behind the 3 north doors, King Husky, the full-width marble steps and the 3 Blackman door
bays (owner: lobby specialist; r0 shell by the Ell Hall lead). Brief: research/interiors/ell-hall/zone-lobby.md,
notes: research/interiors/ell-hall/lobby-notes.md.
All geometry in PLAN coordinates (G.pbox / G.pslab / G.pstair / G.pwalk / G.pcol, plus pmesh() below for the sloped
rails and the statue, whose vertices also go through G.T); object names start with LOBBY_ (visible) or COL_LOBBY_ /
WALK_LOBBY_ / STAIR_LOBBY_. Dimensions come from G.PLAN (plan.json); the few extra ones are the constants below.
"""
import math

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
    G.pslab('LOBBY_floor', M['floor_marble'], Z['poly'], FL)
    G.pslab('LOBBY_ceiling', M['ceiling'], Z['poly'], YC, t=-0.05)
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

    # ---------------- side walls (closed; brief) with mahogany panelling, skirting, cap rail and panel joints
    vw0, vw1 = v0 + T, v1 + 0.25              # wall runs into the door-wall corner (foyer north wall starts at 10.1)
    yp = L2 + PANEL_TOP
    for side, uw, sg in (('W', u0, +1), ('E', u1, -1)):
        a, b = sorted((uw, uw - sg * T))
        box(f'LOBBY_side{side}', M['plaster'], a, b, YB, YT, v0, vw1)
        G.pcol(f'COL_LOBBY_side{side}', a, b, v0, vw1, 0, YC)
        def strip(nm, mat, t_in, y0, y1, va, vb):
            p, q = sorted((uw - sg * EMB, uw + sg * t_in))
            box(f'LOBBY_{nm}_{side}', mat, p, q, y0, y1, va, vb)
        strip('panel', M['mahogany'], PANEL_T, YB, yp, vw0 - 0.05, v1 + 0.05)
        strip('cap', M['mahogany_dark'], PANEL_T + 0.03, yp - 0.05, yp + 0.03, vw0 - 0.05, v1 + 0.05)
        strip('skirt', M['dark_marble'], PANEL_T + 0.015, YB, FL + SKIRT_H, vw0 - 0.05, v1 + 0.05)
        n_st = int((v1 - vw0) / STILE_PITCH)
        for k in range(1, n_st + 1):
            vv = vw0 + k * (v1 - vw0) / (n_st + 1)
            strip(f'stile{k}', M['mahogany_dark'], PANEL_T + 0.01, FL + SKIRT_H, yp - 0.05, vv - 0.025, vv + 0.025)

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
    for k, ru in enumerate(S['rails_u']):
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
