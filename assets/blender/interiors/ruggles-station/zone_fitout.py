"""Ruggles Station zone 'fitout' (prefix FX_). Z4 fit-out (pre-2025): OL fare gates, FVMs, shops, ATMs, police booth, signage, art, benches.
Brief: research/interiors/ruggles-station/zone-fitout.md; notes: research/interiors/ruggles-station/fitout-notes.md.
Rules: every object name starts with FX_ (helpers: COL_FX_*, WALK_FX_*, STAIR_FX_*); positions from G (georef)
only (G.node / G.vert / G.area / G.Y); materials from M only; geometry helpers from K (kit).

Every position below is read from G (GTFS nodes, plan.json shops / fare_gates / vertical) or is a documented offset from one;
the source of each is named next to it and in fitout-notes.md. Sizes (gate cabinets, FVMs, benches...) are generic
MBTA / street-furniture sizes read from the cited photos (no plan gives them).
Repeats (gate cabinets, paddles, FVMs, benches, bins, sculpture tubes) are linked duplicates of one prototype mesh.
"""
import math

# ----------------------------------------------------------------------------------------------------------------------
# module state (set in build)
bk = G = M = K = None
C = 0.0


def _pl(name, key):
    """plan.json shops / fare_gates record by (sub)name -> (U, V)"""
    for r in G.PLAN[key]:
        if name in r.get('name', r.get('id', '')) or name == r.get('id'):
            return tuple(r['uv'])
    raise KeyError(name)


def _unit(du, dv):
    L = math.hypot(du, dv)
    return du / L, dv / L


AX = None      # unit plan vector along the vault axis toward the SE (busway / Columbus end)
AXN = None     # unit plan vector across the vault toward +U side


def _vault_ceiling(u, v):
    """height of the ceiling above plan point (u, v): lane A's vault (ellipse spring..crest) inside the vault band,
    else Z1's main-deck truss ceiling (zone-shell.md: built at 7.7, just under lane A's 7.8 soffit)."""
    d = abs(u - G.Uc(v)) * abs(AX[1])          # perpendicular distance to the vault axis
    if 5.5 <= v <= 110.7 and d < G.VH:
        return G.Y('vault_spring') + (G.Y('vault_crest') - G.Y('vault_spring')) * math.sqrt(max(0.0, 1 - (d / G.VH) ** 2)) - 0.15
    return G.Y('roof_soffit') - 0.1


def _rod(name, u, v, y0, ceil=None):
    """thin hanger rod from y0 up to the ceiling above (u, v) (or to `ceil`)"""
    y1 = _vault_ceiling(u, v) if ceil is None else ceil
    if y1 > y0 + 0.05:
        G.ubox(name, M['stainless'], u - 0.015, u + 0.015, y0, y1, v - 0.015, v + 0.015)


def _panel(name, mat, c, wdir, w, y0, y1, t=0.06):
    """vertical panel centred on plan point c, width w along unit plan vector wdir, thickness t (centred)."""
    a = (c[0] - wdir[0] * w / 2 + wdir[1] * t / 2, c[1] - wdir[1] * w / 2 - wdir[0] * t / 2)
    b = (c[0] + wdir[0] * w / 2 + wdir[1] * t / 2, c[1] + wdir[1] * w / 2 - wdir[0] * t / 2)
    return G.useg(name, mat, a, b, t, y0, y1, side=1)


def _sign(name, c, face, lines, w, y0, panel_mat, text_mat, size=0.26, both=False, back_lines=None, hang=True, t=0.06, ceil=None):
    """hanging sign: panel centred at plan point c, readable from plan direction `face` (unit), `lines` top->bottom."""
    fu, fv = _unit(*face)
    wdir = (fv, -fu)                         # panel width direction (perpendicular to the facing)
    lh = size * 1.25
    h = lh * len(lines) + 0.12
    _panel(name, panel_mat, c, wdir, w, y0, y0 + h, t)
    def write(ls, f, tag):
        for i, s in enumerate(ls):
            yy = y0 + h - 0.06 - lh * (i + 1) + (lh - size * 0.72) / 2
            G.utext(f'{name}_{tag}{i}', text_mat, s, c[0] + f[0] * (t / 2 + 0.01), c[1] + f[1] * (t / 2 + 0.01), yy, f, size, depth=0)
    write(lines, (fu, fv), 'f')
    if both or back_lines:
        write(back_lines or lines, (-fu, -fv), 'b')
    if hang:
        for k, s in enumerate((-1, 1)):
            _rod(f'{name}_rod{k}', c[0] + wdir[0] * s * (w / 2 - 0.15), c[1] + wdir[1] * s * (w / 2 - 0.15), y0 + h, ceil)
    return h


# ---------------------------------------------------------------------------------------------- linked-duplicate prototypes
def _proto(name, parts):
    """one mesh from local boxes (mat, a0, a1, y0, y1, b0, b1): a = local width (plan +U when facing +V), b = depth,
    FRONT at +b; y up from the floor.  Blender local coords: bx = a, by = -b, bz = y (local -Y = plan +V under G.ROT)."""
    import bpy, bmesh
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    mats = []
    for (mt, a0, a1, y0, y1, b0, b1) in parts:
        if mt not in mats: mats.append(mt)
        mi = mats.index(mt)
        vs = [bm.verts.new((a, -b, y)) for a in (a0, a1) for b in (b0, b1) for y in (y0, y1)]
        # vertex index = ia*4 + ib*2 + iy
        for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            fc = bm.faces.new([vs[i] for i in f]); fc.material_index = mi
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    for mt in mats: me.materials.append(mt)
    return me


def _proto_cyl(name, mat, r, y0, y1, n=10, axis='y', L=None):
    """cylinder mesh: vertical (axis y, from y0 to y1) or along local a (axis 'a', length L centred)"""
    import bpy, bmesh
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    if axis == 'y':
        bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=y1 - y0)
        bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, (y0 + y1) / 2))
    else:
        from mathutils import Matrix
        bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=L,
                              matrix=Matrix.Rotation(math.pi / 2, 4, 'Y'))
    bm.to_mesh(me); bm.free()
    me.materials.append(mat)
    return me


def _inst(name, me, u, v, y, face=(0, 1), tilt=0.0):
    """linked duplicate of mesh `me` at plan (u, v), floor y; local front (+b) faces plan direction `face`;
    tilt = rotation about the local depth axis (radians, raises local +a)."""
    import bpy
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    fu, fv = _unit(*face)
    a = math.atan2(-fu, fv)
    x, z = G.W(u, v)
    o.location = (x, -z, y)
    o.rotation_euler = (0.0, -tilt, G.ROT - a)        # Blender Y = local depth axis: -tilt raises the local +a end
    return o


def _col_box(name, c, wdir, w, d, y0, y1):
    """COL_ oriented box centred on plan point c: width w along wdir, depth d across"""
    return _panel('COL_' + name, None, c, wdir, w, y0, y1, t=d)


# ------------------------------------------------------------------------------------------------------- 1. OL fare gates
GATE_AISLES = [0.9, 0.9, 0.6, 0.6, 0.6, 0.6, 0.6]   # 7 gates incl. 2 wide (MBTA notice; brief); wide at the SW end (E850 side)
CAB_W, CAB_D, CAB_H = 0.30, 1.60, 1.00               # stainless cabinet (CR-gate photos June 2026 show the same MBTA model)
GATE_V = None


def gates():
    gu, gv = G.node('node-rugg-farepaid')            # (29.0, 28.6) GTFS paid/unpaid node = centre of the line
    global GATE_V
    GATE_V = gv
    span = sum(GATE_AISLES) + CAB_W * (len(GATE_AISLES) + 1)
    u = gu - span / 2
    cab = _proto('FX_gate_cab', [
        (M['stainless'], -CAB_W / 2, CAB_W / 2, 0, CAB_H, -CAB_D / 2, CAB_D / 2),
        (M['sign_dark'], -0.12, 0.12, CAB_H, CAB_H + 0.02, CAB_D / 2 - 0.35, CAB_D / 2 - 0.05),    # reader top (unpaid end)
        (M['sign_dark'], -0.05, 0.05, CAB_H, CAB_H + 0.28, CAB_D / 2 - 0.55, CAB_D / 2 - 0.45),    # validator post
        (M['mbta_orange'], -CAB_W / 2 - 0.005, CAB_W / 2 + 0.005, CAB_H - 0.08, CAB_H - 0.02, -CAB_D / 2, CAB_D / 2),
    ])
    pads = {}
    edges = [u]
    for i, w in enumerate(GATE_AISLES):
        edges.append(edges[-1] + CAB_W + w)
    for i, cu in enumerate(e + CAB_W / 2 for e in edges):
        _inst(f'FX_gate_cab_{i}', cab, cu, gv, C, face=(0, 1))
        # COL_ narrower than the cabinet so a 0.6 m aisle stays > 2 x player radius (0.35) wide in the game
        G.ubox(f'COL_FX_gate_{i}', None, cu - 0.06, cu + 0.06, C, C + CAB_H, gv - CAB_D / 2, gv + CAB_D / 2)
    for i, w in enumerate(GATE_AISLES):
        if w not in pads:
            pw = w / 2 - 0.03
            pads[w] = _proto(f'FX_gate_pad_{int(w * 100)}', [
                (M['glass'], -w / 2, -w / 2 + pw, 0.35, 1.25, -0.02, 0.02),
                (M['glass'], w / 2 - pw, w / 2, 0.35, 1.25, -0.02, 0.02)])
        _inst(f'FX_gate_pad_{i}', pads[w], edges[i] + CAB_W + w / 2, gv, C)
    return u, u + span


def paid_fence(g0, g1):
    """Gate-closing end panels only (review-fitout r1 fix 1): one 1.5 m glass + stainless panel at each end of the
    8-cabinet array, in line with it. The paid-area extent is NOT FOUND (user Q1), so no further fence is invented."""
    gv = GATE_V
    kw = dict(h=1.1, glass=M['glass'], top=M['stainless'], post=M['stainless'], post_step=1.5)
    K.rail('FX_gate_end_sw', [(g0 - 1.5, gv), (g0, gv)], C, **kw)
    K.rail('FX_gate_end_ne', [(g1, gv), (g1 + 1.5, gv)], C, **kw)


# ------------------------------------------------------------------------------- 2. FVM wall + customer service + ATM 1
FENCE_U = 37.0
FVM_V0 = FVM_V1 = None


def fvm_wall():
    """Freestanding stainless wall unit (back at U = 37), unpaid face +U. OSM vending_machine (38.0, 19.4) = centre of the FVMs;
    BoA ATM n2296954633 (39.5, 16.5) projected onto the wall face (V 16.5); customer-service window at the NW end
    (2012 photo: window + phones at the left end of the stainless unit)."""
    global FVM_V0, FVM_V1
    fu, fv = _pl('vending', 'shops')
    au, av = _pl('Bank of America ATM', 'shops')     # first record = n2296954633
    n, w = 6, 0.9
    v_fvm0 = max(fv - n * w / 2, av + 0.5)            # FVMs start 0.5 m SE of the ATM (no overlap); centre 0.3 m off OSM
    FVM_V1 = v_fvm0 + n * w + 0.3
    FVM_V0 = min(av - 0.5, v_fvm0) - 1.9               # CS window 1.6 m + margin NW of the ATM
    d = 0.9; u0 = FENCE_U; u1 = FENCE_U + d
    G.ubox('FX_fvm_wall', M['stainless'], u0, u1, C, C + 2.6, FVM_V0, FVM_V1)
    G.ubox('FX_fvm_wall_cap', M['fascia'], u0 - 0.05, u1 + 0.05, C + 2.6, C + 2.75, FVM_V0 - 0.05, FVM_V1 + 0.05)
    G.ubox('COL_FX_fvm_wall', None, u0, u1 + 0.3, C, C + 2.6, FVM_V0, FVM_V1)   # freestanding unit: COL_ on its own outline
    fvm = _proto('FX_fvm', [
        (M['stainless'], -0.42, 0.42, 0.0, 1.85, 0.0, 0.28),
        (M['sign_dark'], -0.20, 0.20, 1.15, 1.50, 0.28, 0.30),       # touch screen
        (M['sign_dark'], -0.30, -0.10, 0.85, 1.00, 0.28, 0.32),      # card / cash slots
        (M['sign_dark'], 0.05, 0.30, 0.55, 0.75, 0.28, 0.31),        # ticket tray
        (M['mbta_orange'], -0.42, 0.42, 1.62, 1.80, 0.28, 0.30),     # header band
    ])
    for i in range(n):
        _inst(f'FX_fvm_{i}', fvm, u1, v_fvm0 + w * (i + 0.5), C, face=(1, 0))
    # ATM 1 in the wall face
    atm = _proto('FX_atm', [
        (M['sign_dark'], -0.36, 0.36, 0.0, 1.75, 0.0, 0.12),
        (M['glass'], -0.20, 0.20, 1.05, 1.40, 0.12, 0.13),
        (M['stainless'], -0.30, 0.30, 0.85, 0.95, 0.12, 0.30),       # keypad shelf
        (M['cr_purple'], -0.36, 0.36, 1.75, 2.05, 0.0, 0.12),        # header (BoA blue/red: nearest palette key)
    ])
    _inst('FX_atm_1', atm, u1, av, C, face=(1, 0))
    G.utext('FX_atm_1_t', M['sign_white'], 'ATM', u1 + 0.13, av, C + 1.81, (1, 0), 0.18, depth=0)
    # customer-service window
    cv = FVM_V0 + 0.95
    G.ubox('FX_cs_window', M['glass'], u1, u1 + 0.02, C + 0.95, C + 2.05, cv - 0.75, cv + 0.75)
    G.ubox('FX_cs_counter', M['stainless'], u1, u1 + 0.3, C + 0.95, C + 1.0, cv - 0.75, cv + 0.75)
    G.ubox('FX_cs_sign', M['sign_white'], u1, u1 + 0.03, C + 2.12, C + 2.48, cv - 0.85, cv + 0.85)
    G.utext('FX_cs_sign_t', M['sign_dark'], 'CUSTOMER SERVICE', u1 + 0.04, cv, C + 2.2, (1, 0), 0.17, depth=0)


# -------------------------------------------------------------------------------------------------- 3. Dunkin'
def dunkin():
    """OSM n7176068705 (32.7, 44.5) = inside the shop. Front faces NW (-V) onto the concourse; the CR-gate photo (2) of
    June 2026 shows the stainless front + oval sign beside the (later) S gates at (32.3, 41.9), front parallel to the
    passage. Body to 0.4 m short of the main-deck SE edge."""
    du, dv = _pl("Dunkin", 'shops')
    v_se = max(p[1] for p in G.area('main_deck')) - 0.4
    v0 = G.node('node-rugg-crsouthgate-fareunpaid')[1] + 1.0   # front just SE of the (2026) CR S gate node, which stands
                                                               # in front of / beside the shop in CR-gates photo (2)
    u0, u1 = du - 3.5, du + 3.5
    H = 3.2
    G.ubox('FX_dunkin_body', M['stainless'], u0, u1, C, C + H, v0, v_se)
    G.ubox('FX_dunkin_band', M['shop_orange'], u0 - 0.02, u1 + 0.02, C + 2.75, C + 3.05, v0 - 0.03, v0)
    G.ubox('FX_dunkin_shop', M['sign_dark'], u0 + 0.3, u1 - 0.3, C + 0.05, C + 2.45, v0 - 0.02, v0)     # interior seen through glass
    G.ubox('FX_dunkin_glass', M['glass'], u0 + 0.3, u1 - 0.3, C + 0.05, C + 2.45, v0 - 0.08, v0 - 0.06)
    for k in range(5):
        mu = u0 + 0.3 + k * (u1 - u0 - 0.6) / 4
        G.ubox(f'FX_dunkin_mull_{k}', M['stainless'], mu - 0.04, mu + 0.04, C, C + 2.5, v0 - 0.1, v0)
    G.ubox('FX_dunkin_shutterbox', M['shutter'], u0 + 0.2, u1 - 0.2, C + 2.5, C + 2.72, v0 - 0.3, v0)
    G.ubox('FX_dunkin_sign', M['sign_white'], du - 1.3, du + 1.3, C + 2.2, C + 2.75, v0 - 0.42, v0 - 0.32)
    G.ubox('FX_dunkin_sign_rim', M['shop_orange'], du - 1.38, du + 1.38, C + 2.14, C + 2.81, v0 - 0.36, v0 - 0.3)
    G.utext('FX_dunkin_t', M['shop_orange'], "DUNKIN'", du, v0 - 0.44, C + 2.3, (0, -1), 0.34, depth=0)
    G.ubox('COL_FX_dunkin', None, u0, u1, C, C + H, v0 - 0.12, v_se)


# --------------------------------------------------------------------------------------------- 4. Ruggles Pizza + row
def shop_row():
    """OSM n2295057139 (62.0, 38.1) = inside Ruggles Pizza & Cafe. The shop fronts face SW (-U) toward the vault
    (2012 main-level photo looking NE: glazed convenience store front under the fascia). Unit 6 m wide centred on the OSM
    point, front 1.5 m SW of it, back to the main-deck NE face. One shuttered unit each side (interior March 2025 2:
    ribbed roll-down shutters along the row). Row extent NOT FOUND: see notes (Q to the lead)."""
    pu, pv = _pl('Ruggles Pizza', 'shops')
    u_ne = max(p[0] for p in G.area('main_deck')) - 0.3
    uf = pu - 1.5
    H = 3.0
    w = 6.0
    for k, s in enumerate((-1, 0, 1)):
        v0, v1 = pv + s * w - w / 2 + 0.05, pv + s * w + w / 2 - 0.05
        G.ubox(f'FX_shop_{k}_body', M['fascia'], uf, u_ne, C, C + H, v0, v1)
        if s == 0:
            G.ubox('FX_pizza_shop', M['sign_dark'], uf - 0.02, uf, C + 0.05, C + 2.5, v0 + 0.3, v1 - 0.3)
            G.ubox('FX_pizza_glass', M['glass'], uf - 0.08, uf - 0.06, C + 0.05, C + 2.5, v0 + 0.3, v1 - 0.3)
            for j in range(6):
                mv = v0 + 0.3 + j * (v1 - v0 - 0.6) / 5
                G.ubox(f'FX_pizza_mull_{j}', M['stainless'], uf - 0.1, uf, C, C + 2.55, mv - 0.04, mv + 0.04)
            G.ubox('FX_pizza_sign', M['shop_orange'], uf - 0.1, uf, C + 2.58, C + 2.95, v0 + 0.4, v1 - 0.4)
            G.utext('FX_pizza_t', M['sign_white'], 'RUGGLES PIZZA & CAFE', uf - 0.11, pv, C + 2.66, (-1, 0), 0.24, depth=0)
        else:
            G.ubox(f'FX_shop_{k}_shutter', M['shutter'], uf - 0.04, uf, C, C + 2.6, v0 + 0.2, v1 - 0.2)
            for j in range(13):
                G.ubox(f'FX_shop_{k}_rib_{j}', M['grille'], uf - 0.05, uf - 0.04, C + 0.2 * j + 0.1, C + 0.2 * j + 0.12, v0 + 0.2, v1 - 0.2)
        G.ubox(f'COL_FX_shop_{k}', None, uf - 0.12, u_ne, C, C + H, v0, v1)


# ----------------------------------------------------------------------------------------------- 5. ATM 2 (freestanding)
def atm2():
    """BoA ATM n2296954639 (55.8, 18.8): no wall at that point (vault floor SE of the Forsyth stair head), so a
    freestanding stainless ATM pylon facing SE along the vault (toward the concourse)."""
    recs = [r for r in G.PLAN['shops'] if r['name'].startswith('Bank of America')]
    u, v = recs[1]['uv']
    face = AX                 # face SE (+axis): riders walk up from the concourse
    wd = (face[1], -face[0])
    _col_box('FX_atm_2', (u, v), wd, 1.0, 0.8, C, C + 2.2)
    _panel('FX_atm_2_body', M['stainless'], (u, v), wd, 1.0, C, C + 2.2, t=0.8)
    atm = bk_mesh('FX_atm')
    _inst('FX_atm_2', atm, u + face[0] * 0.4, v + face[1] * 0.4, C, face=face)
    G.utext('FX_atm_2_t', M['sign_white'], 'ATM', u + face[0] * 0.53, v + face[1] * 0.53, C + 1.81, face, 0.18, depth=0)


def bk_mesh(name):
    import bpy
    return bpy.data.meshes[name]


# ------------------------------------------------------------------------------------------------- 6. police booth
def police_booth():
    """plan.json shops 'Transit Police booth' est. (50.0, 22.0) (photos only). Aligned with the vault (arches July 2025),
    windows + 'TRANSIT POLICE' fascia facing SE along the vault axis. White panels below/above a glazed band."""
    u, v = G.UV(-2.2, 332.7)     # lead calibration r2 (arches July 2025 photo, f 400 px): (57.0, 21.7), axis + 5.5
    face = AX
    # guard (review r2): booth footprint >= 1.5 m from the ATM 2 pylon; else shift SE along the vault axis
    au, av = [r['uv'] for r in G.PLAN['shops'] if r['name'].startswith('Bank of America')][1]
    def gap(cu, cv):
        def pts(c, w, d):
            out = []
            for i in range(21):
                for s1, s2 in ((i / 10 - 1, -1), (i / 10 - 1, 1), (-1, i / 10 - 1), (1, i / 10 - 1)):
                    out.append((c[0] + AXN[0] * s1 * w / 2 + AX[0] * s2 * d / 2, c[1] + AXN[1] * s1 * w / 2 + AX[1] * s2 * d / 2))
            return out
        A = pts((cu, cv), 2.4, 2.0); B = pts((au, av), 1.0, 0.8)
        return min(math.hypot(p[0] - q[0], p[1] - q[1]) for p in A for q in B)
    shift = 0.0
    while gap(u + AX[0] * shift, v + AX[1] * shift) < 1.5:
        shift += 0.1
    u, v = u + AX[0] * shift, v + AX[1] * shift
    print(f'[zone fitout] police booth shifted {shift:.1f} m SE along the vault axis to clear ATM 2 (gap 1.5 m)')
    wd = (face[1], -face[0])
    W_, D_ = 2.4, 2.0
    _panel('FX_booth_base', M['steel_white'], (u, v), wd, W_, C, C + 1.0, t=D_)
    _panel('FX_booth_glass', M['glass'], (u, v), wd, W_ - 0.04, C + 1.0, C + 2.1, t=D_ - 0.04)
    _panel('FX_booth_dark', M['sign_dark'], (u, v), wd, W_ - 0.5, C + 1.0, C + 2.1, t=D_ - 0.5)   # interior behind the glass
    _panel('FX_booth_top', M['steel_white'], (u, v), wd, W_, C + 2.1, C + 2.6, t=D_)
    for s in (-1, 1):
        for q in (-1, 1):
            pc = (u + wd[0] * s * (W_ / 2 - 0.04) + face[0] * q * (D_ / 2 - 0.04), v + wd[1] * s * (W_ / 2 - 0.04) + face[1] * q * (D_ / 2 - 0.04))
            _panel(f'FX_booth_post_{s}_{q}', M['steel_white'], pc, wd, 0.08, C + 1.0, C + 2.1, t=0.08)
    G.utext('FX_booth_t', M['sign_dark'], 'TRANSIT POLICE', u + face[0] * (D_ / 2 + 0.01), v + face[1] * (D_ / 2 + 0.01), C + 2.27, face, 0.17, depth=0)
    _col_box('FX_booth', (u, v), wd, W_, D_, C, C + 2.6)


# ---------------------------------------------------------------------------------------------- 7. signage (hanging)
def signage():
    gu, gv = G.node('node-rugg-farepaid')
    Y0 = C + 2.45                                        # under Z1's fascia beam (C + 2.9..3.4)
    # ORANGE LINE over the gate line, read from the unpaid side (SE); back reads EXIT TO STREET for riders leaving
    _sign('FX_sign_ol', (gu, gv), (0, 1), ['ORANGE LINE'], 4.2, Y0, M['mbta_orange'], M['sign_white'], size=0.3,
          back_lines=['EXIT TO STREET'])
    # COMMUTER RAIL / ALL TRAINS over the head of S_CR (GTFS node-rugg-crstairs-lobby), read from the NE (approach side)
    cu, cv = G.node('node-rugg-crstairs-lobby')
    _sign('FX_sign_cr', (cu + 3.0, cv), (1, 0), ['COMMUTER RAIL', 'ALL TRAINS'], 3.4, Y0 - 0.3, M['cr_purple'], M['sign_white'], size=0.24)
    # NORTHEASTERN / FORSYTH ST over the vault axis SE of the Forsyth stair head (GTFS node-rugg-forsythstairs-top)
    fu, fv = G.node('node-rugg-forsythstairs-top')
    sv = fv + 4.5
    _sign('FX_sign_forsyth', (G.Uc(sv), sv), AX, ['NORTHEASTERN', 'FORSYTH ST'], 3.4, Y0 - 0.3,
          M['sign_white'], M['sign_dark'], size=0.24)
    # BUSES / ROUTES: vault over the busway landing, both sides (Wind Tunnel 2015), read from the NW (concourse side)
    bv = max(p[1] for p in G.area('main_deck')) + 3.0
    back = (-AX[0], -AX[1])
    for k, s in enumerate((-1, 1)):
        c = (G.Uc(bv) + AXN[0] * s * 5.0, bv + AXN[1] * s * 5.0)
        _sign(f'FX_sign_bus_{k}', c, back, ['BUSES', 'ROUTES'], 1.9, Y0 - 0.3, M['sign_white'], M['sign_dark'], size=0.24)
    # EXIT TO STREET / COLUMBUS AVE at the SE extension, before the S_COLUMBUS top landing
    tu, tv = G.node('node-rugg-columbusstairs-top')
    ev = tv - 10.0
    _sign('FX_sign_columbus', (G.Uc(ev), ev), back, ['EXIT TO STREET', 'COLUMBUS AVE'], 3.6, Y0 - 0.3, M['sign_white'], M['sign_dark'], size=0.24)
    # bus countdown screens: two over the busway landing on the vault axis, facing the concourse (NW)
    lv = bv - 1.5
    for k, s in enumerate((-1, 1)):
        c = (G.Uc(lv) + AXN[0] * s * 1.6, lv + AXN[1] * s * 1.6)
        wd = (back[1], -back[0])
        _panel(f'FX_busscreen_{k}', M['sign_dark'], c, wd, 1.3, C + 2.6, C + 3.35, t=0.12)
        _panel(f'FX_busscreen_{k}_face', M['light'], (c[0] + back[0] * 0.065, c[1] + back[1] * 0.065), wd, 1.15, C + 2.68, C + 3.27, t=0.005)
        _rod(f'FX_busscreen_{k}_rod', c[0], c[1], C + 3.35)


# ------------------------------------------------------------------------------------------------------- 8. sculpture
SCULPT_V = (30.0, 64.0)   # photo extent: overhead at the March 2025 camera (V~40) looking NW, ending ~V 30 ahead;
                           # from V~30 looking SE (Stony Brook Dance July 2021) the tubes continue far over the bridge
def sculpture():
    """John T. Scott 'Stony Brook Dance': 30 coloured tubes on 3 cables along the vault, scaled under lane A's vault (#33):
    cables at 12.8, tubes 2.4 m long tilted 25..60 deg, lowest point >= 9.6 (5 m over the floor)."""
    cols = [M['mbta_orange'], M['shop_orange'], M['cr_purple'], M['steel_white']]   # no blue/teal key: palette at its cap (r1)
    protos = [_proto_cyl(f'FX_tube_{i}', m, 0.06, 0, 0, n=6, axis='a', L=2.4) for i, m in enumerate(cols)]
    ycab = 12.8
    v0, v1 = SCULPT_V
    k = 0
    for ci, off in enumerate((-2.5, 0.0, 2.5)):
        a = (G.Uc(v0) + AXN[0] * off, v0 + AXN[1] * off)
        b = (G.Uc(v1) + AXN[0] * off, v1 + AXN[1] * off)
        G.useg(f'FX_cable_{ci}', M['grille'], a, b, 0.02, ycab - 0.01, ycab + 0.01)
        for j in range(10):
            t = (j + 0.5 + 0.33 * ci) / 10.33
            vv = v0 + (v1 - v0) * t
            p = (G.Uc(vv) + AXN[0] * off, vv + AXN[1] * off)
            tilt = math.radians(25 + (37 * (j * 3 + ci * 7)) % 35)
            yaw_face = (AXN[0], AXN[1]) if (j + ci) % 2 else AX
            yc = 11.0 + 0.3 * ((j + 2 * ci) % 3 - 1)
            _inst(f'FX_tube_{k}', protos[(j + ci) % 4], p[0], p[1], yc, face=yaw_face, tilt=tilt)
            # hanger wire from the tube's upper end to the cable
            fu, fv = yaw_face
            # local +a axis (tube axis) in plan = (fv, -fu) rotated; after tilt the upper end is at +a or -a
            hu, hv = fv * 1.2 * math.cos(tilt), -fu * 1.2 * math.cos(tilt)
            G.ubox(f'FX_tube_wire_{k}', M['grille'], p[0] + hu - 0.01, p[0] + hu + 0.01, yc + 1.2 * math.sin(tilt), ycab, p[1] + hv - 0.01, p[1] + hv + 0.01)
            k += 1


# --------------------------------------------------------------------------------------------------------- 9. monolith
def monolith():
    """'Harriet Tubman a.k.a. Moses' engraved stone, ~2.5 m, on the vault axis near V 30 (brief; arches July 2025).
    Inscribed face toward the SE (seen by riders walking toward Forsyth)."""
    c = G.UV(-1.2, 343.2)        # lead calibration r2 (arches July 2025 photo, f 400 px): (49.9, 29.5), axis + 3.0
    wd = (AXN[0], AXN[1])
    _panel('FX_monolith', M['concrete'], c, wd, 1.1, C, C + 2.5, t=0.5)
    _col_box('FX_monolith', c, wd, 1.1, 0.5, C, C + 2.5)


# -------------------------------------------------------------------------------------------- 10. benches, bins
def _bridge_half(v):
    """half width (perpendicular to the vault axis) of plan.json 'bridge_over_busway' at V = v"""
    poly = G.area('bridge_over_busway'); xs = []
    for i in range(len(poly)):
        (a, b), (c, d) = poly[i], poly[(i + 1) % len(poly)]
        if (b <= v < d) or (d <= v < b):
            xs.append(a + (c - a) * (v - b) / (d - b))
    return (max(xs) - min(xs)) / 2 * abs(AX[1])


def furniture():
    bench = _proto('FX_bench', [
        (M['wood'], -0.9, 0.9, 0.42, 0.47, -0.22, 0.22),
        (M['wood'], -0.9, 0.9, 0.55, 0.90, -0.25, -0.20),
        (M['stainless'], -0.8, -0.72, 0.0, 0.42, -0.2, 0.2),
        (M['stainless'], 0.72, 0.8, 0.0, 0.42, -0.2, 0.2),
    ])
    bin_ = _proto_cyl('FX_bin', M['stainless'], 0.26, 0.0, 1.0, n=10)
    # benches along both sides of the vault over the busway (Wind Tunnel Feb 2015: one per bay, backs to the side
    # glazing, facing the axis). Kept > 1.5 m from the S_BUSB top (30.1, 71.7) and E728 (14.5, 71.5).
    sb = G.node('node-rugg-bus1stairs-lobby')[1]
    for k, dv in enumerate((-12.0, -6.5, 7.5, 13.0)):
        v = sb + dv
        for q, s in enumerate((-1, 1)):
            off = _bridge_half(v) - 0.55          # bench back 0.3 m inside Z1's bridge edge (plan.json bridge_over_busway)
            u = G.Uc(v) + AXN[0] * s * off; vv = v + AXN[1] * s * off
            face = (-AXN[0] * s, -AXN[1] * s)
            _inst(f'FX_bench_{k}_{q}', bench, u, vv, C, face=face)
            wd = (face[1], -face[0])
            _col_box(f'FX_bench_{k}_{q}', (u, vv), wd, 1.8, 0.5, C, C + 0.9)
    # bins: by the gate line (unpaid), by Dunkin', by the shop row, on the bridge
    gu, gv = G.node('node-rugg-farepaid')
    du, dv = _pl('Dunkin', 'shops')
    pu, pv = _pl('Ruggles Pizza', 'shops')
    spots = [(gu + 5.5, gv + 2.0), (du - 4.5, dv - 2.0), (pu - 3.0, pv - 4.0)]
    for s in (-1, 1):
        v = sb - 9.25                              # between the two NW bench bays, clear of E728 / S_BUSB
        off = _bridge_half(v) - 0.6
        spots.append((G.Uc(v) + AXN[0] * s * off, v + AXN[1] * s * off))
    for i, (u, v) in enumerate(spots):
        _inst(f'FX_bin_{i}', bin_, u, v, C)
        G.ubox(f'COL_FX_bin_{i}', None, u - 0.26, u + 0.26, C, C + 1.0, v - 0.26, v + 0.26)


# ------------------------------------------------------------------------------------ 11. OL platform signs + shelter
def platform():
    P = G.Y('P')
    Y0 = P + 2.35                                       # under greenline's soffit (-0.9, #30)
    # hanging sign pairs in front of each stair + escalator foot (OL platform (1) 2018): orange 'ORANGE LINE' header
    # over a white 'COMMUTER RAIL / EXIT TO STREET / BUSES' panel, read by riders walking toward the stairs.
    feet = [(G.node('node-rugg-olnstairs-platform'), (1, 0)), (G.node('node-rugg-olsstairs-platform'), (-1, 0))]
    for k, ((u, v), f) in enumerate(feet):
        c = (u + f[0] * 3.0, v + 0.6)
        h = _sign(f'FX_plat_sign_w_{k}', c, f, ['COMMUTER RAIL - ALL TRAINS', 'EXIT TO STREET - BUSES'], 3.0, Y0,
                  M['sign_white'], M['sign_dark'], size=0.17, hang=False, both=True)
        _sign(f'FX_plat_sign_o_{k}', c, f, ['ORANGE LINE'], 3.0, Y0 + h, M['mbta_orange'], M['sign_white'], size=0.2,
              hang=True, both=True, ceil=G.Y('soffit_gl'))
    # 'RUGGLES' panel on Z3's shelter frame (BD_shelter*) if it exists, else at the brief's position (45, 21)
    import bpy
    sh = [o for o in bpy.data.objects if o.name.startswith('BD_shelter')]
    if sh:
        xs = [(o.matrix_world @ v.co) for o in sh for v in o.data.vertices] if all(o.type == 'MESH' for o in sh) else []
        if xs:
            x = sum(p.x for p in xs) / len(xs); z = -sum(p.y for p in xs) / len(xs)
            su, sv = G.UV(x, z)
        else:
            su, sv = 45.0, 21.0
    else:
        su, sv = 45.0, 21.0
    for f in ((0, 1), (0, -1)):
        c = (su, sv + f[1] * 0.06)
        _panel(f'FX_shelter_panel_{f[1]}', M['sign_white'], c, (1, 0), 1.5, P + 0.6, P + 2.2, t=0.02)
        _panel(f'FX_shelter_band_{f[1]}', M['mbta_orange'], (su, sv + f[1] * 0.075), (1, 0), 1.5, P + 0.6, P + 0.9, t=0.01)
        G.utext(f'FX_shelter_t_{f[1]}', M['sign_white'], 'RUGGLES', su, sv + f[1] * 0.085, P + 0.65, f, 0.2, depth=0)
    G.ubox('COL_FX_shelter_panel', None, su - 0.75, su + 0.75, P, P + 2.2, sv - 0.1, sv + 0.1)


# ------------------------------------------------------------------------------- 12. OL exit-only turnstiles (Ruggles St)
def ol_exit():
    """GTFS node-rugg-olexit-farepaid (-78.2, 21.7) = top of S_OLEXIT. Cage across the path 1.5 m beyond the stair top
    and 1.5 m before the door anchor (G.DOORS['ol_exit'] out U -82.5): concrete frame, orange 'RUGGLES STATION' header
    facing the street, 'NOT AN ENTRANCE', two full-height turnstiles (2012 photo). Gaps stay open (game: both ways)."""
    tu, tv = G.node('node-rugg-olexit-farepaid')
    ou = G.DOORS['ol_exit']['out'][0]
    u1, u0 = tu - 1.5, ou + 1.5                       # paid side / street side faces of the cage
    y = G.Y('grade')
    hw = G.vert('S_OLEXIT')['width'] / 2 + 0.1
    H = 2.4
    for k, s in enumerate((-1, 1)):
        G.ubox(f'FX_olx_post_{k}', M['concrete'], u0, u1, y, y + 3.1, tv + s * hw, tv + s * (hw + 0.4))
        G.ubox(f'COL_FX_olx_post_{k}', None, u0, u1, y, y + 3.1, tv + s * hw, tv + s * (hw + 0.4))
    G.ubox('FX_olx_header', M['concrete'], u0, u1, y + H + 0.1, y + 3.1, tv - hw, tv + hw)
    G.ubox('FX_olx_roof', M['grille'], u0, u1, y + H, y + H + 0.1, tv - hw, tv + hw)
    G.ubox('FX_olx_sign_o', M['mbta_orange'], u0 - 0.06, u0, y + 3.15, y + 3.55, tv - hw - 0.3, tv + hw + 0.3)
    G.ubox('FX_olx_sign_w', M['sign_white'], u0 - 0.06, u0, y + 3.1, y + 3.15, tv - hw - 0.3, tv + hw + 0.3)
    G.utext('FX_olx_t0', M['sign_white'], 'RUGGLES STATION', u0 - 0.07, tv, y + 3.22, (-1, 0), 0.24, depth=0)
    G.ubox('FX_olx_ne', M['sign_white'], u0 - 0.04, u0, y + 2.6, y + 2.95, tv - hw + 0.2, tv + hw - 0.2)
    G.utext('FX_olx_t1', M['sign_dark'], 'NOT AN ENTRANCE', u0 - 0.05, tv, y + 2.68, (-1, 0), 0.2, depth=0)
    # divider (comb wall) + two turnstile rotors with three wing planes each
    G.ubox('FX_olx_div', M['grille'], u0, u1, y, y + H, tv - 0.05, tv + 0.05)
    G.ubox('COL_FX_olx_div', None, u0, u1, y, y + H, tv - 0.05, tv + 0.05)
    rot = _proto('FX_olx_rotor', [
        (M['grille'], -0.05, 0.05, 0.0, 2.3, -0.05, 0.05),
        (M['grille'], 0.05, 0.7, 0.1, 2.2, -0.015, 0.015),
        (M['grille'], -0.7, -0.05, 0.1, 2.2, -0.015, 0.015),
        (M['grille'], -0.015, 0.015, 0.1, 2.2, 0.05, 0.7),
    ])
    for k, s in enumerate((-1, 1)):
        _inst(f'FX_olx_rotor_{k}', rot, (u0 + u1) / 2, tv + s * 0.12, y, face=(0, 1) if s > 0 else (0, -1))


# ---------------------------------------------------------------------------------------------------------------- build
def build(bk_, G_, M_, K_):
    global bk, G, M, K, C, AX, AXN
    bk, G, M, K = bk_, G_, M_, K_
    C = G.Y('C')
    AX = _unit(-0.5533, 1.0)                 # dUc/dV = -0.5533: vault axis toward the SE
    AXN = (AX[1], -AX[0])                    # across the vault toward +U
    if AXN[0] < 0: AXN = (-AXN[0], -AXN[1])
    g0, g1 = gates()
    fvm_wall()
    paid_fence(g0, g1)
    dunkin()
    shop_row()
    atm2()
    police_booth()
    signage()
    sculpture()
    monolith()
    furniture()
    platform()
    ol_exit()
    print('[zone fitout] built')
