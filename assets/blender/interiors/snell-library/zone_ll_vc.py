"""Zone LL_VC: Snell Library Lower Level vertical circulation.
Owner: LL VC specialist. Data: research/interiors/snell-library/plan_ll_vc.json (faces in plan px) + plan_vc.json (stair-1 shaft frame,
accepted VC zone, read only). Notes / requests: research/interiors/snell-library/ll-vc-notes.md.

- Main Stairwell 1, storey LL (-3.0) -> F1 (1.1): the accepted VC storey one floor down, in the same shaft rectangle (building frame
  u in [-9.0,-3.7], n in [174.6,180.7]): U-stair, flight A (LL floor landing -> mid landing at -0.95, toward -n), flight B (mid -> F1 floor
  landing, toward +n), 12 risers x 0.171 m, treads 0.27 m, well 0.8 m, enclosure walls 0.2 m from -3.25 to G.Y['F1'] - 0.25 (VC's F1 walls start
  there), door in the n1 wall at VC's u. Shaft bottom: stone floor + WALK over the whole shaft, under-stair closures. plan_ll_vc.json
  "stair1_bottom": "LL" makes zone_vc build a normal F1 landing and zone_f1 open the F1 slab over the shaft.
- Elevators (visual): the two main cars (F1 world position), the service elevator by stair 4 (LL map), the "Lower Level Classroom Entrance"
  elevator: steel door on the LL corridor face of its shaft AND on the F1 kiosk (plan.json F1 solids.elev_LL) with a teal sign.
- Emergency stairs 2/3/4 on the LL: closed doors (VC style) + COL_.
Helpers (frect, obox, flight, pitch_panel, car, _text) are copies of zone_vc.py's (accepted, not imported so VC stays untouched).
"""
import json, math, os
import kit as K

NR, TREAD = 12, 0.27          # risers per flight, tread depth (as VC)
WT = 0.2                      # enclosure wall thickness
SLAB = 0.25
LVL = 'B'                     # the official map labels the lower level "B"


def build(bk, G, M):
    import bpy
    V = json.load(open(os.path.join(G.ROOT, 'research/interiors/snell-library/plan_vc.json')))
    D = json.load(open(os.path.join(G.ROOT, 'research/interiors/snell-library/plan_ll_vc.json')))
    U, N, ROT = G.U, G.N, G.ROT
    S = V['stair1_shaft_frame']
    u0, u1, n0, n1 = S['u0'], S['u1'], S['n0'], S['n1']
    iu0, iu1, in0, in1 = u0 + WT, u1 - WT, n0 + WT, n1 - WT
    RUN = (NR - 1) * TREAD
    nL = in1 - 1.4
    nM = nL - RUN
    WELL = 0.8
    fw = (iu1 - iu0 - WELL) / 2
    A_u = (iu0, iu0 + fw)
    B_u = (iu1 - fw, iu1)
    W_u = (A_u[1], B_u[0])
    DOOR = (iu0 + 0.3, iu0 + 1.5)

    m_wall, m_stone, m_frame, m_wood = M.get('wall'), M.get('floor_stone'), M.get('frame'), M.get('wood')
    m_sign, m_white, m_light, m_core = M.get('sign'), M.get('desk_white'), M.get('light'), M.get('core')
    m_steel, m_glass, m_or = M.get('steel'), M.get('glass'), M.get('fab_orange')

    def fr(u, n):
        return (U[0] * u + N[0] * n, U[1] * u + N[1] * n)

    def frect(name, mat, ua, ub, na, nb, y0, y1):
        cx, cz = fr((ua + ub) / 2, (na + nb) / 2); lu, ln = abs(ub - ua), abs(nb - na)
        return K.box(name, mat, cx - lu / 2, cx + lu / 2, y0, y1, cz - ln / 2, cz + ln / 2, rot_y=ROT)

    def _glass_run(axis, c, a0, a1, y0, y1, yfl, posts=True):
        """Copy of zone_vc._glass_run: full-height glass on the line axis='n' (u = c, n a0..a1) or 'u' (n = c, u a0..a1), stainless posts
        <= 1.5 m apart, sill rail, white frit band at 0.95-1.10 m above the floor yfl."""
        L = a1 - a0
        if L < 0.02: return
        def R(name, mat, s0, s1, t, ya, yb_):
            if axis == 'n': frect(name, mat, c - t / 2, c + t / 2, s0, s1, ya, yb_)
            else: frect(name, mat, s0, s1, c - t / 2, c + t / 2, ya, yb_)
        R(K.uid('LLVC_gl_'), m_glass, a0, a1, 0.03, y0, y1)
        if posts:
            n = max(1, int(math.ceil(L / 1.5)))
            for k in range(n + 1):
                sp = a0 + L * k / n
                R(K.uid('LLVC_gp_'), m_steel, max(a0, sp - 0.025), min(a1, sp + 0.025), 0.06, y0, y1)
            R(K.uid('LLVC_gs_'), m_steel, a0, a1, 0.06, y0, (yfl if yfl is not None else y0) + 0.05)
        if yfl is not None:
            R(K.uid('LLVC_gf_'), m_white, a0, a1, 0.035, yfl + 0.95, yfl + 1.10)

    def obox(name, mat, c, d, a, b, y0, y1):
        r = math.atan2(-d[1], d[0])
        return K.box(name, mat, c[0] - a / 2, c[0] + a / 2, y0, y1, c[1] - b / 2, c[1] + b / 2, rot_y=r)

    def mesh(name, mat, verts, faces):
        me = bpy.data.meshes.new(name)
        me.from_pydata([(x, -z, y) for (x, y, z) in verts], [], faces); me.update()
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
        if mat is not None: me.materials.append(mat)
        return o

    def P3(u, n, y):
        x, z = fr(u, n); return (x, y, z)

    H = 4.1 / 2 / NR                                                   # riser 0.171

    def flight(tag, ua, ub, n_start, sgn, y0):
        """Solid stepped flight with sloped soffit, dark nosings, STAIR_ ramp (local +X = up-run). sgn=-1 runs toward -n."""
        pr = [(0.0, y0 - 0.22)]
        for i in range(NR):
            pr += [(i * TREAD, y0 + i * H), (i * TREAD, y0 + (i + 1) * H)]
        pr.append((RUN, y0 + NR * H - 0.3))
        k = len(pr)
        Vv = [P3(ua, n_start + sgn * s, y) for s, y in pr] + [P3(ub, n_start + sgn * s, y) for s, y in pr]
        F = [tuple(range(k))[::-1], tuple(range(k, 2 * k))]
        F += [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)]
        o = mesh(K.uid(f'LLVC_fl{tag}_'), m_stone, Vv, F)
        import bmesh
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
        dn = (N[0] * sgn, N[1] * sgn)
        for i in range(NR - 1):
            c = fr((ua + ub) / 2, n_start + sgn * (i * TREAD + 0.02))
            obox(K.uid('LLVC_nose_'), m_frame, c, dn, 0.05, ub - ua, y0 + (i + 1) * H - 0.035, y0 + (i + 1) * H + 0.004)
        c = fr((ua + ub) / 2, n_start + sgn * RUN / 2)
        obox(K.uid('STAIR_LLVC_'), None, c, dn, RUN, ub - ua, y0, y0 + NR * H)

    def pitch_panel(name, mat, u, n_start, sgn, y0, lo, hi, t):
        yA, yB = y0 + H, y0 + NR * H
        pts = []
        for uu in (u - t / 2, u + t / 2):
            pts.append([P3(uu, n_start, yA + lo), P3(uu, n_start + sgn * RUN, yB + lo),
                        P3(uu, n_start + sgn * RUN, yB + hi), P3(uu, n_start, yA + hi)])
        Vv = pts[0] + pts[1]
        F = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
        return mesh(name, mat, Vv, F)

    # ================================================================== Main Stairwell 1, storey LL -> F1
    y = G.Y['LL']                       # -3.0
    yb = y - SLAB                       # -3.25
    top = G.Y['F1'] - SLAB              # 0.85 = bottom of VC's F1 walls
    ym = y + 2.05                       # mid landing -0.95
    # enclosure (lead F1-fix notice, zone-f1-fix.md: stair 1 stands behind full-height clear glass, orange far wall): glass on the u0/u1/n1
    # sides (stainless posts <= 1.5 m, sill/head rails, white frit band), fab_orange on the n0 (cafe-block) side, COL_ unchanged.
    # Between the LL ceiling (0.35) and VC's F1 walls (0.85) the glass sides get an opaque slab-edge band (the plenum behind it holds the
    # terrain plane and the underside of the F1 slab, which must not show through the glass).
    yc = G.CEIL['LL']
    frect(K.uid('LLVC_w_'), m_or, u0, u1, n0, in0, yb, top)
    frect(K.uid('COL_LLVC_w_'), None, u0, u1, n0, in0, yb, top)
    for (ua, ub) in [(u0, iu0), (iu1, u1)]:
        _glass_run('n', (ua + ub) / 2, in0, in1, yb, yc, y)
        frect(K.uid('LLVC_band_'), m_wall, ua, ub, in0, in1, yc, top)
        frect(K.uid('COL_LLVC_w_'), None, ua, ub, in0, in1, yb, top)
    for (ua, ub) in [(u0, DOOR[0]), (DOOR[1], u1)]:
        _glass_run('u', (in1 + n1) / 2, ua, ub, yb, yc, y)
        frect(K.uid('COL_LLVC_w_'), None, ua, ub, in1, n1, yb, top)
    _glass_run('u', (in1 + n1) / 2, DOOR[0], DOOR[1], y + 2.25, yc, None, posts=False)
    frect(K.uid('LLVC_band_'), m_wall, u0, u1, in1, n1, yc, top)
    # door frame, glass leaf held open against the inside face, vision panel, threshold
    for uu in (DOOR[0], DOOR[1]):
        frect(K.uid('LLVC_dj_'), m_frame, uu - 0.05, uu + 0.05, in1 - 0.03, n1 + 0.03, y, y + 2.25)
    frect(K.uid('LLVC_dh_'), m_frame, DOOR[0] - 0.05, DOOR[1] + 0.05, in1 - 0.03, n1 + 0.03, y + 2.15, y + 2.25)
    frect(K.uid('LLVC_leaf_'), m_glass, DOOR[1] + 0.06, DOOR[1] + 0.06 + (DOOR[1] - DOOR[0]), in1 - 0.06, in1 - 0.01, y + 0.01, y + 2.13)
    frect(K.uid('LLVC_vis_'), m_glass, DOOR[1] + 0.3, DOOR[1] + 0.5, in1 - 0.065, in1 - 0.055, y + 1.2, y + 1.9)
    frect(K.uid('LLVC_th_'), m_stone, DOOR[0], DOOR[1], in1, n1, yb, y + 0.006)
    # plaques: outside "STAIR 1" + "B", inside "B" on the landing wall
    a, b = fr(DOOR[1] + 0.25, n1), fr(DOOR[1] + 0.75, n1)
    frect(K.uid('LLVC_sg_'), m_sign, DOOR[1] + 0.2, DOOR[1] + 0.8, n1, n1 + 0.02, y + 1.35, y + 1.85)
    _text(K.uid('LLVC_sgt_'), m_white, 'STAIR 1', a, b, y + 1.68, 0.1, off=0.03)
    _text(K.uid('LLVC_sgt_'), m_white, LVL, a, b, y + 1.4, 0.24, off=0.03)
    a2, b2 = fr(DOOR[1] + 2.35, in1), fr(DOOR[1] + 1.45, in1)
    frect(K.uid('LLVC_sg_'), m_sign, DOOR[1] + 1.4, DOOR[1] + 2.4, in1 - 0.02, in1, y + 1.4, y + 2.2)
    _text(K.uid('LLVC_sgt_'), m_white, LVL, a2, b2, y + 1.55, 0.55, off=0.03)
    # light strips: over the floor landing, at the mid landing
    frect(K.uid('LLVC_lt_'), m_light, iu0 + 0.6, iu1 - 0.6, in1 - 0.12, in1 - 0.02, y + 2.75, y + 2.85)
    frect(K.uid('LLVC_lt_'), m_light, iu0 + 0.6, iu1 - 0.6, in0 + 0.02, in0 + 0.12, ym + 2.6, ym + 2.7)
    # shaft bottom: stone floor + WALK over the whole shaft (WALK reaches 0.1 m past the door into the LL lobby)
    frect(K.uid('LLVC_ld_'), m_stone, iu0, iu1, in0, in1, yb, y)
    frect(K.uid('WALK_LLVC_'), None, iu0, iu1, in0, n1 + 0.1, y - 0.1, y)
    # mid landing (-0.95)
    frect(K.uid('LLVC_ml_'), m_stone, iu0, iu1, in0, nM, ym - SLAB, ym)
    frect(K.uid('WALK_LLVC_'), None, iu0, iu1, in0, nM, ym - 0.1, ym)
    # flights: A LL landing -> mid (toward -n), B mid -> F1 landing (toward +n; VC's F1 landing WALK starts at nL)
    flight('A', A_u[0], A_u[1], nL, -1, y)
    flight('B', B_u[0], B_u[1], nM, +1, ym)
    # well side: sloped solid guard + stainless handrail (F1-fix); wall side: steel handrail
    for (uu, ns, sg, y0, side) in [(A_u[1], nL, -1, y, +1), (B_u[0], nM, +1, ym, -1)]:
        pitch_panel(K.uid('LLVC_wg_'), m_wall, uu + side * 0.03, ns, sg, y0, -0.45, 0.95, 0.06)
        pitch_panel(K.uid('LLVC_hr_'), m_steel, uu + side * 0.03, ns, sg, y0, 0.95, 1.0, 0.09)
    for (uu, ns, sg, y0) in [(iu0 + 0.06, nL, -1, y), (iu1 - 0.06, nM, +1, ym)]:
        pitch_panel(K.uid('LLVC_hw_'), m_steel, uu, ns, sg, y0, 0.86, 0.9, 0.045)
    # well guards across both well ends
    frect(K.uid('LLVC_we_'), m_wall, W_u[0], W_u[1], nL - 0.06, nL, y, y + 1.0)
    frect(K.uid('LLVC_we_'), m_wall, W_u[0], W_u[1], nM, nM + 0.06, ym, ym + 1.0)
    # "falling lights" (NEU News 2022, as VC F1-F4): vertical tube pendants hanging in the well from the F1 slab
    uc = (W_u[0] + W_u[1]) / 2
    for (nn, drop) in [(nM + 0.45, 1.3), ((nM + nL) / 2, 2.0), (nL - 0.45, 1.6)]:
        yt = top - 0.05
        frect(K.uid('LLVC_pw_'), m_steel, uc - 0.006, uc + 0.006, nn - 0.006, nn + 0.006, yt - drop + 1.1, yt)
        frect(K.uid('LLVC_pt_'), m_light, uc - 0.03, uc + 0.03, nn - 0.03, nn + 0.03, yt - drop, yt - drop + 1.1)
    # well collider over the whole storey (VC's F1 well collider starts at 0.9)
    frect(K.uid('COL_LLVC_well_'), None, W_u[0] + 0.03, W_u[1] - 0.03, nM, nL, y - 0.2, G.Y['F1'] + 0.1)
    # under-stair closures. The space under flight B and the mid landing is < 2.1 m high (mid landing soffit -1.2 = 1.8 m above
    # the floor): close it with a wall across flight B + well where flight B's soffit is 2.2 m above the LL floor, and, as on VC's
    # old F1 bottom, across flight A + well at the mid-landing end (foot of the space under flight A).
    s_cl = ((y + 2.2) - (ym - 0.22)) / ((ym + NR * H - 0.3) - (ym - 0.22)) * RUN      # along flight B from nM
    ncl = nM + s_cl
    soff = (ym - 0.22) + s_cl / RUN * ((ym + NR * H - 0.3) - (ym - 0.22))
    frect(K.uid('LLVC_us_'), m_wall, W_u[0], iu1, ncl - 0.08, ncl, y, soff + 0.02)
    frect(K.uid('COL_LLVC_us_'), None, B_u[0] - 0.03, iu1, ncl - 0.2, ncl, y, soff)   # the well part is COL_LLVC_well_
    frect(K.uid('LLVC_us_'), m_wall, A_u[0], W_u[1], nM - 0.08, nM, y, ym - SLAB)
    frect(K.uid('COL_LLVC_us_'), None, A_u[0], W_u[1], nM - 0.2, nM, y, ym - SLAB)

    # ================================================================== elevators (visual)
    def face(f, a_px, b_px, out_px):
        a, b = G.w(f, a_px), G.w(f, b_px)
        L = math.hypot(b[0] - a[0], b[1] - a[1]); t = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
        o0 = G.w(f, (a_px[0] + out_px[0], a_px[1] + out_px[1])); ov = (o0[0] - a[0], o0[1] - a[1]); ol = math.hypot(*ov)
        o = (ov[0] / ol, ov[1] / ol)
        o = _perp(t, o)
        if -t[1] * o[0] + t[0] * o[1] < 0: t = (-t[0], -t[1]); a, b = b, a   # left normal of t == outward
        return a, b, t, o

    def text_on(name, mat, s, c, t, o, yy, size, off):
        a = (c[0] - t[0] * 0.5, c[1] - t[1] * 0.5); b = (c[0] + t[0] * 0.5, c[1] + t[1] * 0.5)
        return _text(name, mat, s, a, b, yy, size, off=off)

    def car(c, t, o, yy):
        at = lambda d, s=0.0: (c[0] + o[0] * d + t[0] * s, c[1] + o[1] * d + t[1] * s)
        obox(K.uid('LLVC_el_'), m_steel, at(0.07), t, 1.1, 0.04, yy, yy + 2.15)
        obox(K.uid('LLVC_els_'), m_frame, at(0.092), t, 0.015, 0.005, yy, yy + 2.15)
        for s in (-0.6, 0.6):
            obox(K.uid('LLVC_elj_'), m_steel, at(0.08, s), t, 0.1, 0.1, yy, yy + 2.25)
        obox(K.uid('LLVC_elh_'), m_steel, at(0.08), t, 1.3, 0.1, yy + 2.15, yy + 2.3)
        obox(K.uid('LLVC_elsill_'), m_steel, at(0.1), t, 1.1, 0.12, yy, yy + 0.01)
        obox('COL_' + K.uid('LLVC_el_'), None, at(0.0), t, 1.3, 0.2, yy, yy + 2.3)

    def call_plate(c, t, o, yy, s=0.0, n_btn=1):
        at = lambda d, ss=0.0: (c[0] + o[0] * d + t[0] * ss, c[1] + o[1] * d + t[1] * ss)
        obox(K.uid('LLVC_cb_'), m_steel, at(0.07, s), t, 0.14 if n_btn > 1 else 0.12, 0.03, yy + 0.95, yy + 1.3 if n_btn > 1 else yy + 1.25)
        for k in range(n_btn):
            obox(K.uid('LLVC_cbb_'), m_light, at(0.09, s), t, 0.05, 0.02, yy + 1.07 + k * 0.13, yy + 1.12 + k * 0.13)

    # main cars: same world position as F1 (vertical shafts), on the core S face
    e = D['elevators_main_LL']
    a, b, t, o = face(e['plan_floor'], e['face'][0], e['face'][1], e['out'])
    py = e['face'][0][1]
    cs = [G.w(e['plan_floor'], (cx, py)) for cx in e['cars']]
    for c in cs: car(c, t, o, y)
    mid = ((cs[0][0] + cs[1][0]) / 2, (cs[0][1] + cs[1][1]) / 2)
    call_plate(mid, t, o, y, n_btn=1)                       # bottom floor: "up" only
    at = lambda d, s=0.0: (mid[0] + o[0] * d + t[0] * s, mid[1] + o[1] * d + t[1] * s)
    obox(K.uid('LLVC_fs_'), m_sign, at(0.07), t, 0.5, 0.03, y + 2.45, y + 2.95)
    text_on(K.uid('LLVC_fst_'), m_white, LVL, at(0.0), t, o, y + 2.55, 0.32, 0.09)

    # service elevator by stair 4 (LL map position, inside the staff strip)
    e = D['elevator_service_LL']
    a, b, t, o = face(e['plan_floor'], e['face'][0], e['face'][1], e['out'])
    c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    car(c, t, o, y)
    call_plate(c, t, o, y, s=0.85)

    # "Lower Level Classroom Entrance" elevator: LL corridor face + F1 kiosk face, teal signs
    for fl, sign_txt in (('LL', None), ('F1', ('Lower Level', 'Classrooms'))):
        e = D['elevator_classroom'][fl]
        yy = G.Y[fl]
        a, b, t, o = face(e['plan_floor'], e['face'][0], e['face'][1], e['out'])
        c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        car(c, t, o, yy)
        Lf = math.hypot(b[0] - a[0], b[1] - a[1])
        call_plate(c, t, o, yy, s=min(0.85, Lf / 2 - 0.1))
        at = lambda d, s=0.0: (c[0] + o[0] * d + t[0] * s, c[1] + o[1] * d + t[1] * s)
        if sign_txt is None:
            obox(K.uid('LLVC_fs_'), m_sign, at(0.07), t, 0.5, 0.03, yy + 2.45, yy + 2.95)
            text_on(K.uid('LLVC_fst_'), m_white, LVL, at(0.0), t, o, yy + 2.55, 0.32, 0.09)
        else:
            obox(K.uid('LLVC_fs_'), m_sign, at(0.07), t, 2.0, 0.03, yy + 2.45, yy + 3.15)
            text_on(K.uid('LLVC_fst_'), m_white, sign_txt[0], at(0.0), t, o, yy + 2.84, 0.2, 0.09)
            text_on(K.uid('LLVC_fst_'), m_white, sign_txt[1], at(0.0), t, o, yy + 2.56, 0.2, 0.09)

    # ================================================================== emergency stairs 2/3/4: closed doors
    for sid, dd in D['emergency_stair_doors_LL'].items():
        a, b, t, o = face('LL', dd['line'][0], dd['line'][1], dd['out'])
        c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        at = lambda d, s=0.0: (c[0] + o[0] * d + t[0] * s, c[1] + o[1] * d + t[1] * s)
        w = 1.0
        obox(K.uid('LLVC_ed_'), m_core, at(0.06), t, w, 0.05, y, y + 2.13)
        obox('COL_' + K.uid('LLVC_ed_'), None, at(0.0), t, w + 0.2, 0.2, y, y + 2.2)
        for s in (-(w / 2 + 0.04), w / 2 + 0.04):
            obox(K.uid('LLVC_edj_'), m_frame, at(0.06, s), t, 0.08, 0.1, y, y + 2.2)
        obox(K.uid('LLVC_edh_'), m_frame, at(0.06), t, w + 0.16, 0.1, y + 2.13, y + 2.2)
        obox(K.uid('LLVC_edb_'), m_frame, at(0.09, 0.0), t, w * 0.8, 0.04, y + 0.98, y + 1.04)   # panic bar
        ss = dd.get('sign_side', 1) * (w / 2 + 0.45)            # plaque beside the door (side away from a nearby corner)
        obox(K.uid('LLVC_eds_'), m_sign, at(0.07, ss), t, 0.4, 0.02, y + 1.35, y + 1.75)
        text_on(K.uid('LLVC_edt_'), m_white, sid, at(0.0, ss), t, o, y + 1.42, 0.26, 0.085)
        obox(K.uid('LLVC_exit_'), m_light, at(0.08), t, 0.36, 0.06, y + 2.3, y + 2.48)


def _perp(t, o):
    """Outward unit vector made exactly perpendicular to the face direction t (the plan affine is not conformal)."""
    nx, nz = -t[1], t[0]
    if nx * o[0] + nz * o[1] < 0: nx, nz = -nx, -nz
    return (nx, nz)


def _text(name, mat, s, a, b, y, size, off=0.0):
    """kit.text keeping only the front faces of the glyphs (copy of zone_vc._text). Front = left normal of a->b."""
    import bmesh
    from mathutils import Vector, Matrix
    o = K.text(name, mat, s, a, b, y, size, off=off)
    dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz)
    front = Vector((-dz / L, -(dx / L), 0.0))
    Mw = Matrix.Translation(o.location) @ o.rotation_euler.to_matrix().to_4x4()
    bm = bmesh.new(); bm.from_mesh(o.data)
    dist = {v: (Mw @ v.co).dot(front) for v in bm.verts}
    top = max(dist.values())
    bad = [f for f in bm.faces if min(dist[v] for v in f.verts) < top - 1e-4]
    bmesh.ops.delete(bm, geom=bad, context='FACES')
    rot = Mw.to_3x3()
    for f in bm.faces:
        f.normal_update()
        if (rot @ f.normal).dot(front) < 0: f.normal_flip()
    bm.to_mesh(o.data); bm.free()
    return o
