"""Ruggles Station zone 'fitout' (prefix FX_). Z4 fit-out (pre-2025): OL fare gates, FVMs, shops, ATMs, police booth, signage, art, benches.
r2 (2026-12-21, r2-upper-brief.md §3 Z4, user photos upper-01..05): Dunkin' kiosk, freestanding FVMs + round customer-service
booth, hanging oars, shuttered shops, OL map totems, display boards, photo signs. Poses and back-projections: fitout-notes.md "r2".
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


def _sign(name, c, face, lines, w, y0, panel_mat, text_mat, size=0.26, both=True, back_lines=None, hang=True, t=0.06, ceil=None):
    """hanging sign: panel centred at plan point c, readable from plan direction `face` (unit), `lines` top->bottom.
    Lead r2.1: double-sided by default (MBTA hanging signs are; a blank white back read as a missing sign)."""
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


# ===================================================================================== r2 (fitout-r2, user photos 2026-12-21)
# research/interiors/ruggles-station/r2-upper-brief.md §3 Z4. Every r2 position below is either a plan / OSM / GTFS record
# or a floor point back-projected from a user photo at the solved camera pose (fitout-notes.md "r2": pose, pixel, result).
# Photos (reference only): research/raw/interiors/ruggles-station/user-2026-12-21/upper-0N.webp.

def _heads():
    """C-level points that fit-out must keep >= 1.5 m clear of: every Z2 flight top / elevator centre published in
    circulation-geometry.json (read at build time, so circulation-r2's re-oriented bus / Columbus heads are honoured) and
    the C-level door anchors."""
    import json
    pts = []
    try:
        z2 = json.loads((G.RDIR / 'circulation-geometry.json').read_text())
    except Exception:
        z2 = {}
    for k, r in z2.items():
        if not isinstance(r, dict): continue
        if 'top_uv' in r: pts.append((k, tuple(r['top_uv'])))
        for kk, vv in r.items():           # extra heads (e.g. a Columbus flight to each side) published as *top_uv lists
            if kk.endswith('top_uv') and kk != 'top_uv' and isinstance(vv, list) and vv and isinstance(vv[0], (int, float)):
                pts.append((k + '.' + kk, tuple(vv)))
        if 'c' in r and k.startswith('E'): pts.append((k, tuple(r['c'])))
    for k, d in G.DOORS.items():
        u, v, y = d['in']
        if abs(y - C) < 0.1: pts.append(('door:' + k, (u, v)))
    return pts


def _clear(name, foot, need=1.5):
    """min distance from a footprint polygon (list of (u, v)) to the protected heads; prints it; returns ok"""
    def dseg(p, a, b):
        du, dv = b[0] - a[0], b[1] - a[1]; L2 = du * du + dv * dv or 1e-9
        t = max(0.0, min(1.0, ((p[0] - a[0]) * du + (p[1] - a[1]) * dv) / L2))
        return math.hypot(p[0] - a[0] - t * du, p[1] - a[1] - t * dv)
    best = (1e9, '')
    for k, p in HEADS:
        inside = G.pip(p[0], p[1], foot)
        d = 0.0 if inside else min(dseg(p, foot[i], foot[(i + 1) % len(foot)]) for i in range(len(foot)))
        best = min(best, (d, k))
    ok = best[0] >= need
    if not ok: print(f'[zone fitout] CLEARANCE {name}: {best[0]:.2f} m from {best[1]} (< {need})')
    return ok, best


def _rect(c, wdir, w, d):
    """footprint polygon of an oriented rect centred at c (width w along wdir, depth d across)"""
    nu, nv = wdir[1], -wdir[0]
    return [(c[0] + s * wdir[0] * w / 2 + q * nu * d / 2, c[1] + s * wdir[1] * w / 2 + q * nv * d / 2)
            for s, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


def _cyl_at(name, mat, u, v, r, y0, y1, n=16):
    import bpy
    me = _proto_cyl(name, mat, r, y0, y1, n=n)
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    x, z = G.W(u, v); o.location = (x, -z, 0.0)
    return o


# --------------------------------------------------------------------------------------- 2. Dunkin' kiosk (photo 01)
# r2.1: P01_DU = lateral re-calibration of the photo-01 camera. The NE bench in photo 01 back-projects to (39.84, 56.01),
# i.e. axis + 8.08 U, but that bench stands against the plan.json bridge edge (axis + 6.95 - 0.55 - 0.25 = + 6.15 ... + 6.4);
# a camera translation shifts every back-projected floor point by the same vector, so every photo-01 point moves by
# -1.70 U (the bench offset 8.08 -> 6.38). This is also what the user saw: the walkway left of the boards was too narrow.
P01_DU = -1.70
DD_FRONT_U = 35.6 + P01_DU   # photo 01: kiosk base line back-projects to U 35.57 / 35.56 at V 44.31 / 42.75 (+ P01_DU)
                    # (constant U: the kiosk is square to the main-deck grid, its front faces +U = NE onto the walkway)
DD_V1 = 44.5        # SE end: far corner of the front at V 44.3 in photo 01; OSM n7176068705 V 44.5
DD_DEPTH = 4.0      # NOT FOUND (back not visible in any photo): 4 m puts OSM n7176068705 (U 32.7) inside the kiosk
DD_LEN = 6.0        # NOT FOUND exactly: photo 01 shows the front from V 44.5 to past the frame edge (V < 42.0);
                    # 6 m keeps the NW face (sign seen face-on in photos 03 / 05) NW of every photo-01 front point
DD_H = 3.0
QUEUE = [(u + P01_DU, v) for u, v in ((38.53, 42.81), (37.56, 42.69), (37.24, 41.55), (37.0, 40.3))]   # photo 01 st1..st3 (+1 NW)


def dunkin():
    u1 = DD_FRONT_U; u0 = u1 - DD_DEPTH; v1 = DD_V1; v0 = v1 - DD_LEN
    G.ubox('FX_dd_body', M['steel_white'], u0, u1, C, C + DD_H, v0, v1)
    G.ubox('FX_dd_cap', M['fascia'], u0 - 0.05, u1 + 0.05, C + DD_H, C + DD_H + 0.12, v0 - 0.05, v1 + 0.05)
    # SE corner pilaster (photo 01: white return at V 44.25, U to 36.26)
    G.ubox('FX_dd_pilaster', M['steel_white'], u1, u1 + 0.6, C, C + DD_H, v1 - 0.45, v1)
    # front (+U): stainless kick, window band (dark interior behind small panes), sill
    wv0, wv1 = v0 + 0.5, v1 - 0.8
    G.ubox('FX_dd_kick', M['stainless'], u1, u1 + 0.03, C, C + 0.25, v0, v1 - 0.45)
    G.ubox('FX_dd_shop', M['sign_dark'], u1, u1 + 0.02, C + 0.95, C + 2.2, wv0, wv1)
    G.ubox('FX_dd_glass', M['glass'], u1 + 0.05, u1 + 0.07, C + 0.95, C + 2.2, wv0, wv1)
    G.ubox('FX_dd_sill', M['stainless'], u1, u1 + 0.18, C + 0.9, C + 0.95, wv0, wv1)
    for k in range(4):
        mv = wv0 + k * (wv1 - wv0) / 3
        G.ubox(f'FX_dd_mull_{k}', M['steel_white'], u1, u1 + 0.08, C + 0.95, C + 2.2, mv - 0.04, mv + 0.04)
    # lit sign boxes: orange rim, white face, orange DUNKIN' over pink DONUTS, cup logo (front +U and NW face -V)
    def ddsign(tag, c, face, w=2.7, y0=C + 2.3, h=0.75):
        f = _unit(*face); wd = (f[1], -f[0])
        _panel(f'FX_dd_sign_{tag}_rim', M['mbta_orange'], (c[0] + f[0] * 0.12, c[1] + f[1] * 0.12), wd, w, y0, y0 + h, t=0.24)
        _panel(f'FX_dd_sign_{tag}_face', M['sign_white'], (c[0] + f[0] * 0.245, c[1] + f[1] * 0.245), wd, w - 0.14, y0 + 0.07, y0 + h - 0.07, t=0.01)
        tc = (c[0] + f[0] * 0.26 + wd[0] * 0.3, c[1] + f[1] * 0.26 + wd[1] * 0.3)
        G.utext(f'FX_dd_sign_{tag}_t0', M['mbta_orange'], "DUNKIN'", tc[0], tc[1], y0 + h / 2 + 0.02, f, 0.24, depth=0)
        G.utext(f'FX_dd_sign_{tag}_t1', M['dd_pink'], 'DONUTS', tc[0], tc[1], y0 + 0.1, f, 0.24, depth=0)
        lc = (c[0] + f[0] * 0.26 - wd[0] * (w / 2 - 0.4), c[1] + f[1] * 0.26 - wd[1] * (w / 2 - 0.4))
        _panel(f'FX_dd_sign_{tag}_cup0', M['mbta_orange'], (lc[0] - wd[0] * 0.09, lc[1] - wd[1] * 0.09), wd, 0.18, y0 + 0.14, y0 + h - 0.14, t=0.01)
        _panel(f'FX_dd_sign_{tag}_cup1', M['dd_pink'], (lc[0] + wd[0] * 0.09, lc[1] + wd[1] * 0.09), wd, 0.18, y0 + 0.14, y0 + h - 0.14, t=0.01)
    ddsign('ne', (u1, v1 - 0.45 - 1.6), (1, 0))
    ddsign('nw', ((u0 + u1) / 2, v0), (0, -1), w=2.4)
    G.ubox('COL_FX_dunkin', None, u0, u1 + 0.1, C, C + DD_H, v0, v1)
    G.ubox('COL_FX_dunkin_pil', None, u1, u1 + 0.6, C, C + DD_H, v1 - 0.45, v1)
    _clear('dunkin', [(u0, v0), (u1 + 0.6, v0), (u1 + 0.6, v1), (u0, v1)])
    # queue stanchions + belts (photo 01) and the WELCOME TO THE BAKERY sign on the outer stanchion
    post = _proto('FX_stanchion', [(M['sign_dark'], -0.03, 0.03, 0.0, 0.95, -0.03, 0.03),
                                   (M['sign_dark'], -0.17, 0.17, 0.0, 0.03, -0.17, 0.17)])
    for i, (u, v) in enumerate(QUEUE):
        _inst(f'FX_stanchion_{i}', post, u, v, C)
    belts = list(zip(QUEUE, QUEUE[1:])) + [(QUEUE[1], (u1 + 0.08, QUEUE[1][1] + 0.6))]
    for i, (a, b) in enumerate(belts):
        G.useg(f'FX_belt_{i}', M['mbta_orange'], a, b, 0.01, C + 0.86, C + 0.93)
        # no COL_: the photo-01 queue line crosses the lead's shell walkway routes (C: head -> ... SE end, main deck
        # tour); belts are 0.07 m tapes, kept visual-only like the hanging signs (coordinator 2026-12-21)
    su, sv = QUEUE[0]
    G.ubox('FX_welcome_post', M['sign_dark'], su - 0.02, su + 0.02, C + 0.95, C + 1.0, sv - 0.02, sv + 0.02)
    back = (-AX[0], -AX[1]); wdb = (back[1], -back[0])
    _panel('FX_welcome', M['sign_dark'], (su, sv), wdb, 0.42, C + 0.98, C + 1.5, t=0.03)
    _panel('FX_welcome_pic', M['dd_pink'], (su + back[0] * 0.02, sv + back[1] * 0.02), wdb, 0.3, C + 1.02, C + 1.22, t=0.01)
    G.utext('FX_welcome_t0', M['sign_white'], 'WELCOME', su + back[0] * 0.03, sv + back[1] * 0.03, C + 1.38, back, 0.07, depth=0)
    G.utext('FX_welcome_t1', M['sign_white'], 'TO THE BAKERY!', su + back[0] * 0.03, sv + back[1] * 0.03, C + 1.28, back, 0.05, depth=0)


# ------------------------------------------------------------- 3. fare vending machines + round customer-service booth (photo 04)
# r2.1: the r2 row (U 38.5, V 24-30, facing +U) stood where photo 04 / Commons 'Ruggles station interior March 2025 2'
# show open floor. Both photos put the bank and the round booth SW of the SW vault column row, between the OL gates and
# Dunkin' (booth ~33 deg right of the view, nearer than the Dunkin' sign; ENTER signs behind the booth in photo 04).
FVM_V0 = 27.5       # back line V 27.5-32.6: behind the twin columns at V 29.05 / 29.95 (0.3 m clear), ending 0.9 m NW of the
                    # lead's main-deck tour crossing of the column row at V 33.5 (shell-routes.json); photo 04: the row
                    # starts beyond the OLN well end (V 24.2) and recedes SE toward the booth and Dunkin'
FVM_OFF = -7.3      # back line at axis - 7.3 U: 0.6 m behind the SW column row (axis - 6.6), the machines face SW onto
                    # the unpaid gate-approach floor (reachable from the vault through the V 24-30 and V 35.5-38.5 gaps)
CS_C = (33.0, 35.4) # round booth at the SE end of the bank, between the gates and Dunkin' (photo 04: beyond the machines,
                    # ENTER signs behind it, Dunkin' sign beyond it; March 2025 2: nearer than the Dunkin' sign, right of
                    # the view); 1.9 m from Dunkin's NW face, 0.7 m clear of the tour line V 33.5, 5.6 m from the gate line
FVM_N, FVM_W, FVM_GAP, FVM_D, FVM_H = 6, 0.9, 0.08, 0.7, 1.95


def fvm_cs():
    fvm = _proto('FX_fvm', [
        (M['stainless'], -FVM_W / 2, FVM_W / 2, 0.0, FVM_H, -FVM_D / 2, FVM_D / 2),
        (M['fascia'], -FVM_W / 2 + 0.04, FVM_W / 2 - 0.04, 0.05, 0.62, FVM_D / 2, FVM_D / 2 + 0.03),       # lower door
        (M['cs_green'], -0.26, 0.08, 1.0, 1.28, FVM_D / 2, FVM_D / 2 + 0.02),                             # screen
        (M['sign_dark'], -0.32, 0.14, 0.92, 1.0, FVM_D / 2, FVM_D / 2 + 0.06),                            # screen sill
        (M['sign_dark'], 0.2, 0.34, 0.8, 1.32, FVM_D / 2, FVM_D / 2 + 0.03),                              # card / cash
        (M['sign_white'], -0.4, 0.4, 1.4, 1.66, FVM_D / 2, FVM_D / 2 + 0.01),                             # fare chart
        (M['light'], -0.4, 0.4, 1.76, 1.84, FVM_D / 2 - 0.08, FVM_D / 2 + 0.01),                          # light strip
    ])
    p = FVM_W + FVM_GAP
    face = (-AXN[0], -AXN[1])
    back0 = (G.Uc(FVM_V0) + FVM_OFF, FVM_V0)
    def at(t, d):                       # t along the row (m, SE), d in front of the back line (m, SW)
        return (back0[0] + AX[0] * t + face[0] * d, back0[1] + AX[1] * t + face[1] * d)
    for i in range(FVM_N):
        c = at(FVM_W / 2 + i * p, FVM_D / 2)
        _inst(f'FX_fvm_{i}', fvm, c[0], c[1], C, face=face)
        t = at(FVM_W / 2 + i * p - 0.12, FVM_D + 0.015)
        G.utext(f'FX_fvm_{i}_t', M['sign_dark'], 'T Tickets', t[0], t[1], C + 1.68, face, 0.06, depth=0)
    L = FVM_N * p - FVM_GAP
    rc = at(L / 2, FVM_D / 2)
    _col_box('FX_fvm_row', rc, AX, L, FVM_D, C, C + FVM_H)
    _clear('fvm row', _rect(rc, AX, L, FVM_D))
    print(f'[zone fitout] fvm row centre {rc[0]:.2f},{rc[1]:.2f} ends {at(0, 0)} {at(L, 0)}')
    # round booth (photo 04): r 1.2, H 2.6, white, cs_green base band, sign band, one window facing the vault (NE)
    R = 1.2; bu, bv = CS_C
    _cyl_at('FX_cs_booth', M['steel_white'], bu, bv, R, C, C + 2.6)
    _cyl_at('FX_cs_band', M['cs_green'], bu, bv, R + 0.01, C + 0.12, C + 0.3)
    _cyl_at('FX_cs_roof', M['stainless'], bu, bv, R + 0.06, C + 2.6, C + 2.72)
    f = (AXN[0], AXN[1]); wd = (f[1], -f[0])
    def o(d): return (bu + f[0] * d, bv + f[1] * d)
    _panel('FX_cs_sign', M['cs_green'], o(R + 0.02), wd, 1.7, C + 2.12, C + 2.48, t=0.04)
    G.utext('FX_cs_sign_t', M['sign_white'], 'CUSTOMER SERVICE', *o(R + 0.05), C + 2.22, f, 0.14, depth=0)
    _panel('FX_cs_window', M['sign_dark'], o(R - 0.05), wd, 0.9, C + 1.0, C + 1.95, t=0.12)
    _panel('FX_cs_glass', M['glass'], o(R + 0.03), wd, 0.9, C + 1.0, C + 1.95, t=0.01)
    G.utext('FX_cs_t1', M['sign_dark'], 'RUGGLES INFORMATION CENTER', *o(R + 0.02), C + 0.6, f, 0.07, depth=0)
    _col_box('FX_cs_booth', (bu, bv), (0, 1), 2 * R, 2 * R, C, C + 2.72)
    _clear('cs booth', _rect((bu, bv), (0, 1), 2 * R, 2 * R))
    # "ENTER" signs over the gate array (photo 04: dark panel, white ENTER, behind the booth)
    gu, gv = G.node('node-rugg-farepaid')
    for k, s in enumerate((-1, 1)):
        _sign(f'FX_sign_enter_{k}', (gu + s * 3.15, gv), (0, 1), ['> ENTER'], 1.3, C + 2.5, M['sign_dark'], M['sign_white'], size=0.22)
    # ATM 1: BoA n2296954633 (39.5, 16.5) lost its host wall -> freestanding pylon facing +U, like ATM 2
    au, av = [r['uv'] for r in G.PLAN['shops'] if r['name'].startswith('Bank of America')][0]
    atm_pylon('FX_atm_1', (au, av), (1.0, 0.0))


def _atm_proto():
    import bpy
    if 'FX_atm' in bpy.data.meshes: return bpy.data.meshes['FX_atm']
    return _proto('FX_atm', [
        (M['sign_dark'], -0.36, 0.36, 0.0, 1.75, 0.0, 0.12),
        (M['glass'], -0.20, 0.20, 1.05, 1.40, 0.12, 0.13),
        (M['stainless'], -0.30, 0.30, 0.85, 0.95, 0.12, 0.30),
        (M['cr_purple'], -0.36, 0.36, 1.75, 2.05, 0.0, 0.12),
    ])


def atm_pylon(name, c, face):
    u, v = c; wd = (face[1], -face[0])
    _col_box(name, (u, v), wd, 1.0, 0.8, C, C + 2.2)
    _panel(name + '_body', M['stainless'], (u, v), wd, 1.0, C, C + 2.2, t=0.8)
    _inst(name, _atm_proto(), u + face[0] * 0.4, v + face[1] * 0.4, C, face=face)
    G.utext(name + '_t', M['sign_white'], 'ATM', u + face[0] * 0.53, v + face[1] * 0.53, C + 1.81, face, 0.18, depth=0)


# ------------------------------------------------------------------------- 4. shuttered shops (photos 03 / 05) + NE row
ARC_V = (24.5, 38.0)   # NE arcade along the vault (photo 05: 3 shutters behind the NE column row, the monolith (V 29.5)
                       # in front of them; photo 03: shutters under a low soffit on the NE side). Starts SE of the police booth.
ARC_OFF = 8.2          # front line at Uc(V) + 8.2 (U): behind the NE column row (Uc + 6.6) and the police booth back
ARC_DEPTH = 2.0       # NOT FOUND (only the shutter fronts are in the photos); 2 m keeps the lead's main-deck tour route open


def _shutter_unit(name, c, wdir, face, w, H=3.2, depth=ARC_DEPTH, sign=None):
    """unit body + rolled-down shutter (fascia with horizontal ribs) under a low soffit beam, front at c facing `face`"""
    bc = (c[0] - face[0] * depth / 2, c[1] - face[1] * depth / 2)
    _panel(name + '_body', M['fascia'], bc, wdir, w, C, C + H, t=depth)
    _panel(name + '_shutter', M['fascia'], (c[0] + face[0] * 0.03, c[1] + face[1] * 0.03), wdir, w - 0.3, C, C + 2.55, t=0.06)
    for j in range(8):
        y = C + 0.15 + 0.3 * j
        _panel(f'{name}_rib_{j}', M['grille'], (c[0] + face[0] * 0.065, c[1] + face[1] * 0.065), wdir, w - 0.3, y, y + 0.025, t=0.01)
    _panel(name + '_soffit', M['concrete'], (c[0] + face[0] * 0.3, c[1] + face[1] * 0.3), wdir, w, C + 2.55, C + 3.2, t=0.6)
    if sign:
        txt, pm, tm = sign
        _panel(name + '_sign', pm, (c[0] + face[0] * 0.61, c[1] + face[1] * 0.61), wdir, w - 0.8, C + 2.65, C + 3.05, t=0.02)
        G.utext(name + '_sign_t', tm, txt, c[0] + face[0] * 0.63, c[1] + face[1] * 0.63, C + 2.72, face, 0.22, depth=0)
    foot = _rect(bc, wdir, w, depth + 0.7)
    _panel('COL_' + name, None, (bc[0] + face[0] * 0.35, bc[1] + face[1] * 0.35), wdir, w, C, C + H, t=depth + 0.7)
    return foot


def shops():
    # NE arcade: three equal units along the axis between ARC_V
    n = 3
    s0 = ARC_V[0] / AX[1]; s1 = ARC_V[1] / AX[1]     # axis parameter (V = s * AX[1]) is linear in V
    L = (s1 - s0) / n
    face = (-AXN[0], -AXN[1])                        # fronts face SW, into the vault walkway
    for k in range(n):
        vm = ARC_V[0] + (k + 0.5) * (ARC_V[1] - ARC_V[0]) / n
        c = (G.Uc(vm) + ARC_OFF, vm)
        foot = _shutter_unit(f'FX_arc_{k}', c, AX, face, L - 0.25)
        _clear(f'arcade {k}', foot)
    # NE shop row (r1 extents, OSM n2295057139 Ruggles Pizza & Cafe): all units shuttered (brief r2 item 4)
    pu, pv = _pl('Ruggles Pizza', 'shops')
    u_ne = max(p[0] for p in G.area('main_deck')) - 0.3
    uf = pu - 1.5
    w = 6.0
    for k, s in enumerate((-1, 0, 1)):
        v0, v1 = pv + s * w - w / 2 + 0.05, pv + s * w + w / 2 - 0.05
        c = (uf, (v0 + v1) / 2)
        sign = ('RUGGLES PIZZA & CAFE', M['mbta_orange'], M['sign_white']) if s == 0 else None
        _shutter_unit(f'FX_shop_{k}', c, (0, 1), (-1, 0), v1 - v0, H=3.0, depth=u_ne - uf, sign=sign)


# ------------------------------------------------------------------------------- 5. hanging oars / paddles (photos 03 / 05)
OAR_V = (10.0, 50.0)   # photo 03: from the Forsyth end; photo 01: none past the bridge; brief: "to past Dunkin'" (V 44.5)
OAR_N = 56
OAR_L = 3.6


def oars():
    """Coloured oars at many angles under the vault (replaces r1's tubes). Shaft 3.6 m (0.1 square), blade 1.0 x 0.24 (photo 03 proportions; brief 0.8 x 0.15 read too thin in the game).
    Palette mapping (brief): blue / teal -> steel_green (now blue), orange -> mbta_orange, red -> dd_pink (nearest red-ish
    key), white -> steel_white, black-and-white striped -> grille / steel_white."""
    h = OAR_L / 2
    def proto(name, shaft, blade, stripes=None):
        parts = []
        if stripes:
            n = 8
            for i in range(n):
                a0 = -h + i * (OAR_L - 1.0) / n; a1 = a0 + (OAR_L - 1.0) / n
                parts.append((stripes[i % 2], a0, a1, -0.05, 0.05, -0.05, 0.05))
        else:
            parts.append((shaft, -h, h - 1.0, -0.05, 0.05, -0.05, 0.05))
        parts.append((blade, h - 1.0, h, -0.02, 0.02, -0.12, 0.12))
        return _proto(name, parts)
    protos = [proto('FX_oar_blue', M['steel_green'], M['steel_green']),
              proto('FX_oar_orange', M['mbta_orange'], M['mbta_orange']),
              proto('FX_oar_red', M['dd_pink'], M['steel_green']),
              proto('FX_oar_white', M['steel_white'], M['mbta_orange']),
              proto('FX_oar_stripe', None, M['steel_white'], stripes=(M['grille'], M['steel_white'])),
              proto('FX_oar_teal', M['steel_green'], M['steel_white'])]
    lo = C + 4.0
    for k in range(OAR_N):
        v = OAR_V[0] + (OAR_V[1] - OAR_V[0]) * (k + 0.5) / OAR_N
        off = ((k * 37) % 11 - 5) * 0.8                      # -4.0 .. +4.0 m across the axis
        p = (G.Uc(v) + AXN[0] * off, v + AXN[1] * off)
        th = math.radians((k * 67) % 180)                    # plan direction of the shaft
        face = (AX[0] * math.cos(th) + AXN[0] * math.sin(th), AX[1] * math.cos(th) + AXN[1] * math.sin(th))
        tilt = math.radians(15 + (k * 29) % 40) * (1 if k % 3 else -1)
        yc = 9.9 + ((k * 13) % 7) * 0.25
        dz = h * abs(math.sin(tilt))
        yc = max(yc, lo + dz + 0.05)
        # local +a lies along plan (fv, -fu) for a front facing `face` (see _inst); its upper end gets the hanger
        fu, fv = _unit(*face)
        au, av = fv, -fu
        sgn = 1 if tilt > 0 else -1
        top = (p[0] + au * sgn * h * math.cos(tilt), p[1] + av * sgn * h * math.cos(tilt))
        ceil = _vault_ceiling(*top)
        yc = min(yc, ceil - dz - 0.3)
        _inst(f'FX_oar_{k}', protos[k % len(protos)], p[0], p[1], yc, face=face, tilt=tilt)
        _rod(f'FX_oar_wire_{k}', top[0], top[1], yc + dz)


# --------------------------------------------------------------------------- 6. Orange Line map totems (photos 01 / 02)
def _totem(name, c, face):
    f = _unit(*face); wd = (f[1], -f[0])
    W_, H_ = 2.4, 2.35          # photo 01: two map panels side by side
    for s in (-1, 1):
        pc = (c[0] + wd[0] * s * W_ / 2, c[1] + wd[1] * s * W_ / 2)
        _panel(f'{name}_post{s + 1}', M['grille'], pc, wd, 0.1, C, C + H_, t=0.12)
    _panel(name + '_top', M['grille'], c, wd, W_ + 0.1, C + H_, C + H_ + 0.1, t=0.12)
    _panel(name + '_map', M['sign_white'], c, wd, W_ - 0.1, C + 0.55, C + 1.95, t=0.04)
    _panel(name + '_band_t', M['mbta_orange'], c, wd, W_ - 0.1, C + 1.95, C + 2.3, t=0.05)
    _panel(name + '_band_b', M['mbta_orange'], c, wd, W_ - 0.1, C + 0.2, C + 0.55, t=0.05)
    for q, ff in enumerate((f, (-f[0], -f[1]))):
        o = (c[0] + ff[0] * 0.03, c[1] + ff[1] * 0.03)
        G.utext(f'{name}_t{q}a', M['sign_white'], 'ORANGE LINE', o[0], o[1], C + 2.03, ff, 0.18, depth=0)
        G.utext(f'{name}_t{q}b', M['sign_white'], 'RUGGLES', o[0], o[1], C + 0.27, ff, 0.2, depth=0)
    _col_box(name, c, wd, W_ + 0.1, 0.2, C, C + H_)
    _clear(name, _rect(c, wd, W_ + 0.1, 0.2))


def totems():
    # photo 01: far post base back-projects to (41.34, 44.80); panel parallel to the vault axis, face toward the walkway (SW);
    # centre 0.8 m nearer the camera (NW) along the axis
    far = (41.34 + P01_DU, 44.80)      # r2.1: + P01_DU (photo-01 camera re-calibration)
    _totem('FX_totem_1', (far[0] - AX[0] * 0.85, far[1] - AX[1] * 0.85), (-AXN[0], -AXN[1]))
    # photo 02: right foreground, panel square to the view (faces NW); 6 m ahead and 1.8 m right of the pose P02
    # (pose P02 unsolved, pitch 20-25: the rough fix (9.92, 96.38) is axis + 0.5; the brief reads the photo as the SW side,
    # which also keeps the shell's SE-extension route open -> axis - 3.5 at the same V)
    # r2.1 (user): broadside it blocked the extension -> turned 90 deg, face parallel to the walkway, against the SW side
    # rail (plan.json se_extension edge axis - 6.95 U): centre axis - 6.55 U, map facing the walkway (NE). Moved along the
    # axis to V 98.5 so it stands between the twin columns at V 95.95 / 101.05 (the 2.4 m panel spans V 97.45-99.55)
    _totem('FX_totem_2', (G.Uc(98.5) - 6.55, 98.5), (AXN[0], AXN[1]))


# ----------------------------------------------------------------------------- 7. freestanding display boards (photo 01)
# r2.1 (user: "the walkway either side of the boards should be the same width"): photo 01 shows the boards in the middle
# of the bridge walkway. The bridge (plan.json bridge_over_busway) is symmetric about the vault axis (+- 6.95 U), the
# re-calibrated photo-01 base points sit at axis + 0.35 ... + 1.16 U and the image-row ratio method gives axis - 0.5 ... - 0.9
# -> the boards stand ON the axis; their along-axis positions (V of the photo-01 base points) are kept.
BOARDS_V = [(48.49, 52.70),     # photo 01 board 1 (V of both posts)
            (55.65, 59.70),     # board 2 (both posts)
            (66.65, None)]      # board 3 (near post only; 4.5 m along the axis)


def boards():
    for k, (va, vb) in enumerate(BOARDS_V):
        a = (G.Uc(va), va); b = None if vb is None else (G.Uc(vb), vb)
        if b is None:
            b = (a[0] + AX[0] * 4.5, a[1] + AX[1] * 4.5)
        c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        L = min(math.hypot(b[0] - a[0], b[1] - a[1]), 4.5)
        wd = AX
        _panel(f'FX_board_{k}', M['concrete'], c, wd, L - 0.1, C + 0.45, C + 2.6, t=0.06)
        _panel(f'FX_board_{k}_frame', M['grille'], c, wd, L, C + 0.4, C + 2.7, t=0.03)
        for s in (-1, 1):
            pc = (c[0] + wd[0] * s * L / 2, c[1] + wd[1] * s * L / 2)
            _panel(f'FX_board_{k}_post{s + 1}', M['grille'], pc, wd, 0.08, C, C + 2.7, t=0.08)
        _col_box(f'FX_board_{k}', c, wd, L, 0.15, C, C + 2.7)
        _clear(f'board {k}', _rect(c, wd, L, 0.15))


# ---------------------------------------------------------------------------------------- 8. signage (hanging, r2)
def signage():
    gu, gv = G.node('node-rugg-farepaid')
    Y0 = C + 2.45
    back = (-AX[0], -AX[1])                          # read by riders walking SE (toward the busway / Columbus)
    _sign('FX_sign_ol', (gu, gv), (0, 1), ['ORANGE LINE'], 4.2, Y0, M['mbta_orange'], M['sign_white'], size=0.3,
          back_lines=['EXIT TO STREET'])
    cu, cv = G.node('node-rugg-crstairs-lobby')
    _sign('FX_sign_cr', (cu + 3.0, cv), (1, 0), ['COMMUTER RAIL', 'ALL TRAINS'], 3.4, Y0 - 0.3, M['cr_purple'], M['sign_white'], size=0.24)
    fu, fv = G.node('node-rugg-forsythstairs-top')
    sv = fv + 4.5
    _sign('FX_sign_forsyth', (G.Uc(sv), sv), AX, ['NORTHEASTERN', 'FORSYTH ST'], 3.4, Y0 - 0.3, M['sign_white'], M['sign_dark'], size=0.24)
    # photo 01: white "COLUMBUS AVE. / BUSES" with down arrows, back-projected (12.6 m, sign 2.2 m wide) to (33.93, 48.58)
    c = (33.93 + P01_DU, 48.58)     # r2.1: + P01_DU (photo-01 camera re-calibration)
    _sign('FX_sign_columbus', c, back, ['  COLUMBUS AVE.', '  BUSES'], 2.3, YCOL, M['sign_white'], M['sign_dark'], size=0.22)
    wd = (back[1], -back[0])
    for i in range(2):
        a = (c[0] + wd[0] * 0.95 + back[0] * 0.04, c[1] + wd[1] * 0.95 + back[1] * 0.04)
        _panel(f'FX_sign_columbus_arrow{i}', M['sign_dark'], a, wd, 0.18, YCOL + 0.1 + 0.275 * (1 - i), YCOL + 0.28 + 0.275 * (1 - i), t=0.01)
    # photo 01: yellow "BUSES / ROUTES" (tactile), back-projected with a 1.9 m sign width: NE one (42.93, 49.41) at
    # C + 3.42, SW one (31.34, 53.12) at C + 3.87 (hung at C + 3.4 under lane A's low vault, #33)
    for k, (u, v) in enumerate(((42.93, 49.41), (31.34, 53.12))):
        _sign(f'FX_sign_bus_{k}', (u, v), back, ['BUSES', 'ROUTES'], 1.9, C + 3.4, M['tactile'], M['sign_dark'], size=0.22)
    # photo 05: long sign on the SW fascia (column line Uc - 6.6, Z1 fascia C + 2.9..3.4), facing SW (toward the gates)
    vs = SIGN05_V
    fsw = (-AXN[0], -AXN[1]); wsw = (fsw[1], -fsw[0])
    c = (G.Uc(vs) - 6.6 + fsw[0] * 0.36, vs + fsw[1] * 0.36)
    Lg = 6.4
    _panel('FX_sign05', M['sign_white'], c, wsw, Lg, C + 2.55, C + 3.45, t=0.08)
    o = (c[0] + fsw[0] * 0.05, c[1] + fsw[1] * 0.05)
    def at(x): return (o[0] + wsw[0] * x, o[1] + wsw[1] * x)
    G.utext('FX_sign05_t0', M['sign_dark'], '<  NORTHEASTERN UNIV', *at(-0.6), C + 3.08, fsw, 0.24, depth=0)
    p = at(-1.75); _panel('FX_sign05_cr', M['cr_purple'], (p[0] - fsw[0] * 0.02, p[1] - fsw[1] * 0.02), wsw, 2.2, C + 2.65, C + 2.98, t=0.01)
    G.utext('FX_sign05_t1', M['sign_white'], 'COMMUTER RAIL', *at(-1.75), C + 2.72, fsw, 0.19, depth=0)
    p = at(0.55); _panel('FX_sign05_ol', M['mbta_orange'], (p[0] - fsw[0] * 0.02, p[1] - fsw[1] * 0.02), wsw, 2.0, C + 2.65, C + 2.98, t=0.01)
    G.utext('FX_sign05_t2', M['sign_white'], 'ORANGE LINE', *at(0.55), C + 2.72, fsw, 0.19, depth=0)
    G.utext('FX_sign05_t3', M['sign_dark'], 'BUSWAY  >', *at(2.35), C + 2.72, fsw, 0.19, depth=0)
    # bus countdown screens (r1, Wind Tunnel 2015) over the busway landing
    bv = max(p[1] for p in G.area('main_deck')) + 3.0
    lv = bv - 1.5
    for k, s in enumerate((-1, 1)):
        c = (G.Uc(lv) + AXN[0] * s * 1.6, lv + AXN[1] * s * 1.6)
        wd = (back[1], -back[0])
        _panel(f'FX_busscreen_{k}', M['sign_dark'], c, wd, 1.3, C + 2.6, C + 3.35, t=0.12)
        # lead r2.1 "makes sense" fix: a blank emissive white face read as an empty light box -> dark screen with amber rows
        for j, txt in enumerate(('22  ASHMONT   3 min', '28  MATTAPAN  6 min', '15  KANE SQ  11 min')):
            G.utext(f'FX_busscreen_{k}_t{j}', M['tactile'], txt, c[0] + back[0] * 0.07, c[1] + back[1] * 0.07,
                    C + 3.12 - 0.17 * j, back, 0.11, depth=0)
        _rod(f'FX_busscreen_{k}_rod', c[0], c[1], C + 3.35)


SIGN05_V = 30.0
YCOL = None


# ----------------------------------------------------------------------------------------------- ATM 2 (freestanding)
def atm2():
    """BoA ATM n2296954639 (55.8, 18.8): no wall at that point, so a freestanding pylon facing SE along the vault."""
    recs = [r for r in G.PLAN['shops'] if r['name'].startswith('Bank of America')]
    atm_pylon('FX_atm_2', tuple(recs[1]['uv']), AX)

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
    # r2: the first bay moves to V 56.0, where photo 01 shows the NE bench (floor back-projection (39.84, 56.01))
    for k, dv in enumerate((56.0 - sb, -6.5, 7.5, 13.0)):
        v = sb + dv
        for q, s in enumerate((-1, 1)):
            off = _bridge_half(v) - 0.55          # bench back 0.3 m inside Z1's bridge edge (plan.json bridge_over_busway)
            u = G.Uc(v) + AXN[0] * s * off; vv = v + AXN[1] * s * off
            face = (-AXN[0] * s, -AXN[1] * s)
            wd = (face[1], -face[0])
            if not _clear(f'bench {k}{q}', _rect((u, vv), wd, 1.8, 0.5))[0]:
                print(f'[zone fitout] bench {k}_{q} skipped (flight head / door within 1.5 m)'); continue
            _inst(f'FX_bench_{k}_{q}', bench, u, vv, C, face=face)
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
        if not _clear(f'bin {i}', _rect((u, v), (1, 0), 0.52, 0.52))[0]: continue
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
HEADS = []


def build(bk_, G_, M_, K_):
    global bk, G, M, K, C, AX, AXN, HEADS
    bk, G, M, K = bk_, G_, M_, K_
    C = G.Y('C')
    AX = _unit(-0.5533, 1.0)                 # dUc/dV = -0.5533: vault axis toward the SE
    AXN = (AX[1], -AX[0])                    # across the vault toward +U
    if AXN[0] < 0: AXN = (-AXN[0], -AXN[1])
    HEADS = _heads()
    global YCOL
    YCOL = C + 3.8                           # photo 01: COLUMBUS AVE. sign bottom back-projects to C + 4.27 (lane A vault #33)
    g0, g1 = gates()
    paid_fence(g0, g1)
    fvm_cs()
    dunkin()
    shops()
    atm2()
    police_booth()
    signage()
    oars()
    monolith()
    totems()
    boards()
    furniture()
    platform()
    ol_exit()
    print('[zone fitout] built (r2)')
