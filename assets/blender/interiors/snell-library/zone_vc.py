"""Zone VC: Snell Library vertical circulation (Main Stairwell 1 F1->F4, elevator fronts, emergency-stair doors).
Owner: VC specialist. Data: research/interiors/snell-library/plan_vc.json (plan pixels of the official NEU maps + the
stair-1 shaft in the building frame). Notes, residuals and open requests: research/interiors/snell-library/vc-notes.md.

Main Stairwell 1 is one vertical shaft (same world rectangle on every floor, so the flights stack). The per-floor maps place
the stair box within ~0.6-1.3 m of each other (affine residual), so the shaft is a compromise rectangle in the building frame
(u along G.U, n along G.N). Per storey (4.1 m): U-shaped, two flights of 12 risers (0.171 m) x 11 treads (0.27 m), a floor
landing on the elevator side (door) and a mid landing at the far end. Physics: STAIR_ ramps per flight + WALK_ landings,
COL_ on the enclosure walls, the stair well and the top-floor guard.
"""
import json, math, os
import kit as K

FLOORS = ['F1', 'F2', 'F3', 'F4']
NR, TREAD = 12, 0.27          # risers per flight, tread depth
WT = 0.2                      # enclosure wall thickness
SLAB = 0.25
# Stair-fix (2026-12-19, research/interiors/snell-library/stair-fix-notes.md): on F1 the main stair stands OPEN in the lobby (user, on site:
# "no stairwell around it"). F1 keeps only the orange far wall at the cafe end; the lobby (u0), passage (u1) and elevator (n1) sides get no
# enclosure, the opening down to the LL storey gets a curb + 1.07 m glass balustrade, and the F1 flights get glass guards. F2-F4 and the LL
# storey keep the 2022 glass enclosure (NEU News 2022-09 photos). Only active when the LL storey exists (G.stair1_bottom() == 'LL').
OPEN_F1 = True

def build(bk, G, M):
    import bpy
    D = json.load(open(os.path.join(G.ROOT, 'research/interiors/snell-library/plan_vc.json')))
    U, N, ROT = G.U, G.N, G.ROT
    S = D['stair1_shaft_frame']
    BOTTOM = G.stair1_bottom()   # lead, LL round: 'F1' (default) or 'LL' (plan_ll_vc.json), see georef.stair1_bottom
    u0, u1, n0, n1 = S['u0'], S['u1'], S['n0'], S['n1']
    iu0, iu1, in0, in1 = u0 + WT, u1 - WT, n0 + WT, n1 - WT            # shaft interior
    RUN = (NR - 1) * TREAD                                            # 2.97 m
    nL = in1 - 1.4                                                    # floor landing n range [nL, in1]
    nM = nL - RUN                                                     # mid landing n range [in0, nM]
    WELL = 0.8
    fw = (iu1 - iu0 - WELL) / 2                                       # flight width
    A_u = (iu0, iu0 + fw)                                             # flight A: floor landing -> mid (towards -n)
    B_u = (iu1 - fw, iu1)                                             # flight B: mid -> next floor landing (towards +n)
    W_u = (A_u[1], B_u[0])                                            # stair well
    DOOR = (iu0 + 0.3, iu0 + 1.5)                                     # door in the n1 wall, at the foot of flight A

    m_wall, m_stone, m_frame, m_wood = M.get('wall'), M.get('floor_stone'), M.get('frame'), M.get('wood')
    m_sign, m_white, m_light, m_core = M.get('sign'), M.get('desk_white'), M.get('light'), M.get('core')
    m_steel = M.get('steel')
    m_ceil = M.get('ceiling_lt')

    def fr(u, n):
        return (U[0] * u + N[0] * n, U[1] * u + N[1] * n)

    def frect(name, mat, ua, ub, na, nb, y0, y1):
        """Box aligned to the building frame: u in [ua,ub], n in [na,nb]."""
        cx, cz = fr((ua + ub) / 2, (na + nb) / 2); lu, ln = abs(ub - ua), abs(nb - na)
        return K.box(name, mat, cx - lu / 2, cx + lu / 2, y0, y1, cz - ln / 2, cz + ln / 2, rot_y=ROT)

    def _glass_run(axis, c, a0, a1, y0, y1, yfl, posts=True):
        """Full-height glass panel on the line axis='n' (u = c, from n a0..a1) or axis='u' (n = c, from u a0..a1): 30 mm pane, stainless
        posts <= 1.5 m apart, head/sill rails, a white frit band at 0.95-1.10 m above the floor yfl (the photos' manifestation)."""
        L = a1 - a0
        if L < 0.02: return
        def R(name, mat, s0, s1, t, ya, yb_):
            if axis == 'n': frect(name, mat, c - t / 2, c + t / 2, s0, s1, ya, yb_)
            else: frect(name, mat, s0, s1, c - t / 2, c + t / 2, ya, yb_)
        R(K.uid('VC_gl_'), M.get('glass'), a0, a1, 0.03, y0, y1)
        if posts:
            n = max(1, int(math.ceil(L / 1.5)))
            for k in range(n + 1):
                sp = a0 + L * k / n
                R(K.uid('VC_gp_'), m_steel, max(a0, sp - 0.025), min(a1, sp + 0.025), 0.06, y0, y1)
            R(K.uid('VC_gs_'), m_steel, a0, a1, 0.06, y0, (yfl if yfl is not None else y0) + 0.05)
        if yfl is not None:
            R(K.uid('VC_gf_'), m_white, a0, a1, 0.035, yfl + 0.95, yfl + 1.10)

    def obox(name, mat, c, d, a, b, y0, y1):
        """Box centred at c (x,z), size a along unit direction d (its local +X), b across."""
        r = math.atan2(-d[1], d[0])
        return K.box(name, mat, c[0] - a / 2, c[0] + a / 2, y0, y1, c[1] - b / 2, c[1] + b / 2, rot_y=r)

    def mesh(name, mat, verts, faces):
        me = bpy.data.meshes.new(name)
        me.from_pydata([(x, -z, y) for (x, y, z) in verts], [], faces); me.update()
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
        if mat is not None: me.materials.append(mat)
        return o

    def slab3(name, mat, pts):
        """Prism-like solid from 8 world points (x,y,z): 4 bottom then 4 top, same winding."""
        f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        return mesh(name, mat, pts, f)

    def P3(u, n, y):
        x, z = fr(u, n); return (x, y, z)

    def open_f1(y, yb, top):
        """F1 storey without enclosure (OPEN_F1): landing over the whole shaft width at the elevator end, curb + glass balustrade along the
        opening down to the LL on the lobby (u0) and passage (u1) sides, slab-edge fascia above the F1 ceiling. COL_ stays on the balustrade
        bands (full storey height, as the former glass walls), so nobody falls into the opening or climbs onto the flights' outer sides."""
        m_gl = M.get('glass')
        cF1 = G.CEIL['F1']
        # landing, flush with the lobby floor, the whole shaft width from the stair foot to the elevator lobby
        frect(K.uid('VC_ld_'), m_stone, u0, u1, nL, n1, yb, y)
        frect(K.uid('WALK_VC_'), None, u0, u1, nL, n1 + 0.1, y - 0.1, y)
        for (ua, ub) in [(u0, iu0), (iu1, u1)]:
            c = (ua + ub) / 2
            frect(K.uid('VC_oc_'), m_white, ua, ub, in0, nL, yb, y + 0.10)                    # white curb (YouVisit pano: white rim)
            frect(K.uid('VC_bg_'), m_gl, c - 0.015, c + 0.015, in0, nL, y + 0.10, y + 1.07)    # frameless glass balustrade
            frect(K.uid('VC_br_'), m_steel, c - 0.03, c + 0.03, in0, nL, y + 1.07, y + 1.11)   # stainless top rail
            frect(K.uid('COL_VC_w_'), None, ua, ub, in0, nL, yb, top)
            frect(K.uid('VC_fa_'), m_wall, ua, ub, in0, n1, cF1, top)                          # slab edge above the F1 ceiling
        frect(K.uid('VC_fa_'), m_wall, iu0, iu1, in1, n1, cF1, top)

    # ------------------------------------------------------------------ Main Stairwell 1
    def flight(tag, ua, ub, n_start, sgn, y0):
        """Visible flight (solid stepped profile, sloped soffit), nosings, STAIR_ ramp. sgn=-1 runs towards -n."""
        h = (4.1 / 2) / NR
        pr = [(0.0, y0 - 0.22)]                                      # (s, y) along the run: stepped top, sloped soffit
        for i in range(NR):
            pr += [(i * TREAD, y0 + i * h), (i * TREAD, y0 + (i + 1) * h)]
        pr.append((RUN, y0 + NR * h - 0.3))
        k = len(pr)
        V = [P3(ua, n_start + sgn * s, y) for s, y in pr] + [P3(ub, n_start + sgn * s, y) for s, y in pr]
        F = [tuple(range(k))[::-1], tuple(range(k, 2 * k))]
        F += [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)]
        o = mesh(K.uid(f'VC_fl{tag}_'), m_stone, V, F)
        # make normals consistent (outward)
        import bmesh
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
        # dark nosing strips (make each riser readable)
        dn = (N[0] * sgn, N[1] * sgn)
        for i in range(NR - 1):
            c = fr((ua + ub) / 2, n_start + sgn * (i * TREAD + 0.02))
            obox(K.uid('VC_nose_'), m_frame, c, dn, 0.05, ub - ua, y0 + (i + 1) * h - 0.035, y0 + (i + 1) * h + 0.004)
        # physics ramp, rising along local +X = run direction
        c = fr((ua + ub) / 2, n_start + sgn * RUN / 2)
        obox(K.uid('STAIR_VC_'), None, c, dn, RUN, ub - ua, y0, y0 + NR * h)
        return h

    def pitch_panel(name, mat, u, n_start, sgn, y0, lo, hi, t):
        """Sloped panel along a flight at lateral u (thickness t across u): from pitch+lo to pitch+hi."""
        h = 4.1 / 2 / NR
        sA, sB = 0.0, RUN
        yA, yB = y0 + h, y0 + NR * h          # nosing line
        pts = []
        for uu in (u - t / 2, u + t / 2):
            pts.append([P3(uu, n_start + sgn * sA, yA + lo), P3(uu, n_start + sgn * sB, yB + lo),
                        P3(uu, n_start + sgn * sB, yB + hi), P3(uu, n_start + sgn * sA, yA + hi)])
        V = pts[0] + pts[1]
        F = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
        return mesh(name, mat, V, F)

    for fi, f in enumerate(FLOORS):
        y = G.Y[f]
        top = G.Y[FLOORS[fi + 1]] - SLAB if fi < 3 else G.CEIL['F4']
        yb = y - SLAB
        # ---- enclosure (one storey), door in the n1 wall.
        # F1-fix (lead, 2026-12-19, zone-f1-fix.md): the renovated main stair (NEU News 2022-09-14 photos) is NOT an opaque stairwell: it stands
        # behind full-height clear glass on the lobby, elevator and passage sides (stainless posts, a white frit band), with an orange wall at the far
        # (cafe) end. The COL_ boxes are unchanged (glass is still a wall), only the visible walls changed.
        m_or = M.get('fab_orange')
        frect(K.uid('VC_w_'), m_or, u0, u1, n0, in0, yb, top)
        frect(K.uid('COL_VC_w_'), None, u0, u1, n0, in0, yb, top)
        op = (f == 'F1' and OPEN_F1 and BOTTOM == 'LL')
        if op:
            open_f1(y, yb, top)
        for (ua, ub) in ([] if op else [(u0, iu0), (iu1, u1)]):
            _glass_run('n', (ua + ub) / 2, in0, in1, yb, top, y)
            frect(K.uid('COL_VC_w_'), None, ua, ub, in0, in1, yb, top)
        if not op:   # F1 open (OPEN_F1): no n1 glass, door or plaques, the stair stands open in the lobby (stair-fix-notes.md)
            for (ua, ub) in [(u0, DOOR[0]), (DOOR[1], u1)]:
                _glass_run('u', (in1 + n1) / 2, ua, ub, yb, top, y)
                frect(K.uid('COL_VC_w_'), None, ua, ub, in1, n1, yb, top)
            _glass_run('u', (in1 + n1) / 2, DOOR[0], DOOR[1], y + 2.25, top, None, posts=False)
            # door frame (both faces), leaf held open flat against the inside wall, threshold
            for uu in (DOOR[0], DOOR[1]):
                frect(K.uid('VC_dj_'), m_frame, uu - 0.05, uu + 0.05, in1 - 0.03, n1 + 0.03, y, y + 2.25)
            frect(K.uid('VC_dh_'), m_frame, DOOR[0] - 0.05, DOOR[1] + 0.05, in1 - 0.03, n1 + 0.03, y + 2.15, y + 2.25)
            frect(K.uid('VC_leaf_'), M.get('glass'), DOOR[1] + 0.06, DOOR[1] + 0.06 + (DOOR[1] - DOOR[0]), in1 - 0.06, in1 - 0.01, y + 0.01, y + 2.13)
            frect(K.uid('VC_vis_'), M.get('glass'), DOOR[1] + 0.3, DOOR[1] + 0.5, in1 - 0.065, in1 - 0.055, y + 1.2, y + 1.9)
            # signs: corridor side "1" plaque next to the door + floor number on the landing inside
            a, b = fr(DOOR[1] + 0.25, n1), fr(DOOR[1] + 0.75, n1)
            frect(K.uid('VC_sg_'), m_sign, DOOR[1] + 0.2, DOOR[1] + 0.8, n1, n1 + 0.02, y + 1.35, y + 1.85)
            _text(K.uid('VC_sgt_'), m_white, 'STAIR 1', a, b, y + 1.68, 0.1, off=0.03)
            _text(K.uid('VC_sgt_'), m_white, f[1], a, b, y + 1.4, 0.24, off=0.03)
            lvl = f[1]
            a2, b2 = fr(DOOR[1] + 2.35, in1), fr(DOOR[1] + 1.45, in1)     # along -U -> faces -n (into the shaft)
            frect(K.uid('VC_sg_'), m_sign, DOOR[1] + 1.4, DOOR[1] + 2.4, in1 - 0.02, in1, y + 1.4, y + 2.2)
            _text(K.uid('VC_sgt_'), m_white, lvl, a2, b2, y + 1.55, 0.55, off=0.03)
        # light strip over the landing and over the mid landing
        frect(K.uid('VC_lt_'), m_light, iu0 + 0.6, iu1 - 0.6, in1 - 0.12, in1 - 0.02, y + 2.75, y + 2.85)

        # ---- floor landing (stone) + WALK (to the corridor side of the door so the step-over is seamless)
        if op:
            pass          # landing + WALK over the whole shaft width are built by open_f1()
        elif f == BOTTOM:   # LL round (lead): BOTTOM = G.stair1_bottom(); 'LL' once zone_ll_vc builds the LL storey, then F1 is a normal landing
            # bottom of the shaft: stone floor over the F1 slab (F1 WALK tiles exclude G.holes), walkable everywhere inside
            frect(K.uid('VC_ld_'), m_stone, iu0, iu1, in0, in1, y - 0.02, y + 0.008)
            frect(K.uid('WALK_VC_'), None, iu0, iu1, in0, n1 + 0.1, y - 0.1, y)
        else:
            frect(K.uid('VC_ld_'), m_stone, iu0, iu1, nL, in1, yb, y)
            frect(K.uid('WALK_VC_'), None, iu0, iu1, nL, n1 + 0.1, y - 0.1, y)
        if not op:
            frect(K.uid('VC_th_'), m_stone, DOOR[0], DOOR[1], in1, n1, yb, y + 0.006)

        if f == 'F4':
            # top floor: guard along the landing edge over flight A / well, ceiling cap, flights end here
            frect(K.uid('VC_g_'), m_wall, iu0, W_u[1] + 0.03, nL - 0.06, nL, y, y + 1.0)
            frect(K.uid('VC_gr_'), m_steel, iu0, W_u[1] + 0.05, nL - 0.08, nL + 0.02, y + 1.0, y + 1.06)
            frect(K.uid('COL_VC_g_'), None, iu0, W_u[1] + 0.03, nL - 0.15, nL, y, y + 1.1)
            frect(K.uid('VC_cap_'), m_ceil, iu0, iu1, in0, in1, top, top + 0.12)
            frect(K.uid('VC_lt_'), m_light, iu0 + 0.6, iu1 - 0.6, (in0 + in1) / 2 - 0.05, (in0 + in1) / 2 + 0.05, top - 0.04, top)
            continue

        ym = y + 2.05
        # ---- mid landing
        frect(K.uid('VC_ml_'), m_stone, iu0, iu1, in0, nM, ym - SLAB, ym)
        frect(K.uid('WALK_VC_'), None, iu0, iu1, in0, nM, ym - 0.1, ym)
        frect(K.uid('VC_lt_'), m_light, iu0 + 0.6, iu1 - 0.6, in0 + 0.02, in0 + 0.12, ym + 2.6, ym + 2.7)
        # ---- flights
        flight('A', A_u[0], A_u[1], nL, -1, y)
        flight('B', B_u[0], B_u[1], nM, +1, ym)
        # ---- well side: sloped solid guard + wood handrail on both flights; wall-side steel handrail
        for (uu, ns, sg, y0, side) in [(A_u[1], nL, -1, y, +1), (B_u[0], nM, +1, ym, -1)]:
            pitch_panel(K.uid('VC_wg_'), m_wall, uu + side * 0.03, ns, sg, y0, -0.45, 0.95, 0.06)
            pitch_panel(K.uid('VC_hr_'), m_steel, uu + side * 0.03, ns, sg, y0, 0.95, 1.0, 0.09)
        for (uu, ns, sg, y0) in [(iu0 + 0.06, nL, -1, y), (iu1 - 0.06, nM, +1, ym)]:
            pitch_panel(K.uid('VC_hw_'), m_steel, uu, ns, sg, y0, 0.86, 0.9, 0.045)
        if op:   # open F1: glass guards on the flights' outer sides and along the mid landing (no wall behind them any more)
            for (uu, ns, sg, y0) in [(iu0 - 0.02, nL, -1, y), (iu1 + 0.02, nM, +1, ym)]:
                pitch_panel(K.uid('VC_og_'), M.get('glass'), uu, ns, sg, y0, -0.25, 0.95, 0.03)
                pitch_panel(K.uid('VC_or_'), m_steel, uu, ns, sg, y0, 0.95, 0.99, 0.05)
            for uu in (iu0 - 0.02, iu1 + 0.02):
                frect(K.uid('VC_og_'), M.get('glass'), uu - 0.015, uu + 0.015, in0, nM, ym - SLAB, ym + 1.07)
                frect(K.uid('VC_or_'), m_steel, uu - 0.025, uu + 0.025, in0, nM, ym + 1.07, ym + 1.11)
        # well guards across the well ends (at the floor landing and the mid landing)
        frect(K.uid('VC_we_'), m_wall, W_u[0], W_u[1], nL - 0.06, nL, y, y + 1.0)
        frect(K.uid('VC_we_'), m_wall, W_u[0], W_u[1], nM, nM + 0.06, ym, ym + 1.0)
        if f == BOTTOM:   # close the low space under the first flight (only reachable from the mid-landing end on F1)
            frect(K.uid('VC_us_'), m_wall, A_u[0], W_u[1], nM - 0.08, nM, y, ym - SLAB)
            frect(K.uid('COL_VC_us_'), None, A_u[0], W_u[1], nM - 0.2, nM, y, ym - SLAB)
        # well collider (the whole storey: nobody falls into the 0.8 m well)
        frect(K.uid('COL_VC_well_'), None, W_u[0] + 0.03, W_u[1] - 0.03, nM, nL, y - 0.2, y + 4.1)
        # F1-fix: "falling lights that illuminate each flight through the center" (NEU News 2022): vertical tube pendants in the well
        uc = (W_u[0] + W_u[1]) / 2
        for k, (nn, drop) in enumerate([(nM + 0.45, 1.3), ((nM + nL) / 2, 2.0), (nL - 0.45, 1.6)]):
            yt = top - 0.05
            frect(K.uid('VC_pw_'), m_steel, uc - 0.006, uc + 0.006, nn - 0.006, nn + 0.006, yt - drop + 1.1, yt)
            frect(K.uid('VC_pt_'), m_light, uc - 0.03, uc + 0.03, nn - 0.03, nn + 0.03, yt - drop, yt - drop + 1.1)

    # ------------------------------------------------------------------ elevator fronts
    steel = m_steel

    def face(f, a_px, b_px, out_px):
        a, b = G.w(f, a_px), G.w(f, b_px)
        L = math.hypot(b[0] - a[0], b[1] - a[1]); t = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
        o0 = G.w(f, (a_px[0] + out_px[0], a_px[1] + out_px[1])); ov = (o0[0] - a[0], o0[1] - a[1]); ol = math.hypot(*ov)
        o = (ov[0] / ol, ov[1] / ol)
        if -t[1] * o[0] + t[0] * o[1] < 0: t = (-t[0], -t[1]); a, b = b, a   # left normal of t == outward
        return a, b, t, o

    def text_on(name, mat, s, c, t, o, y, size, off):
        a = (c[0] - t[0] * 0.5, c[1] - t[1] * 0.5); b = (c[0] + t[0] * 0.5, c[1] + t[1] * 0.5)
        return _text(name, mat, s, a, b, y, size, off=off)

    def car(f, c, t, o, y):
        """One elevator door (two steel leaves) on a face, centre c, tangent t, outward o."""
        at = lambda d, s=0.0: (c[0] + o[0] * d + t[0] * s, c[1] + o[1] * d + t[1] * s)
        obox(K.uid('VC_el_'), steel, at(0.07), t, 1.1, 0.04, y, y + 2.15)
        obox(K.uid('VC_els_'), M.get('black'), at(0.092), t, 0.015, 0.005, y, y + 2.15)
        for s in (-0.6, 0.6):
            obox(K.uid('VC_elj_'), steel, at(0.08, s), t, 0.1, 0.1, y, y + 2.25)
        obox(K.uid('VC_elh_'), steel, at(0.08), t, 1.3, 0.1, y + 2.15, y + 2.3)
        obox(K.uid('VC_elsill_'), steel, at(0.1), t, 1.1, 0.12, y, y + 0.01)

    for f in FLOORS:
        y = G.Y[f]; e = D['elevators_main'][f]
        a, b, t, o = face(f, e['face'][0], e['face'][1], e['out'])
        py = e['face'][0][1]
        cs = [G.w(f, (cx, py)) for cx in e['cars']]
        for c in cs: car(f, c, t, o, y)
        mid = ((cs[0][0] + cs[1][0]) / 2, (cs[0][1] + cs[1][1]) / 2)
        at = lambda d, s=0.0: (mid[0] + o[0] * d + t[0] * s, mid[1] + o[1] * d + t[1] * s)
        obox(K.uid('VC_cb_'), steel, at(0.07), t, 0.14, 0.03, y + 0.95, y + 1.3)          # call button plate
        for yy in (y + 1.05, y + 1.18):
            obox(K.uid('VC_cbb_'), m_light, at(0.09), t, 0.05, 0.02, yy, yy + 0.05)
        obox(K.uid('VC_fs_'), m_sign, at(0.07), t, 0.5, 0.03, y + 2.45, y + 2.95)           # floor sign
        text_on(K.uid('VC_fst_'), m_white, f[1], at(0.0), t, o, y + 2.55, 0.32, 0.09)
        # stair-4 elevator (one car)
        e4 = D['elevator_stair4'].get(f)
        if e4:
            a, b, t, o = face(f, e4['face'][0], e4['face'][1], e4['out'])
            c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
            car(f, c, t, o, y)
            at = lambda d, s=0.0: (c[0] + o[0] * d + t[0] * s, c[1] + o[1] * d + t[1] * s)
            obox(K.uid('VC_cb_'), steel, at(0.07, 0.85), t, 0.12, 0.03, y + 0.95, y + 1.25)
            obox(K.uid('VC_cbb_'), m_light, at(0.09, 0.85), t, 0.05, 0.02, y + 1.07, y + 1.12)

    # ------------------------------------------------------------------ emergency stairs 2/3/4: closed doors
    def floor_has_stair_doors(f):
        """A floor zone that already hangs its own stair doors (plan_<f>.json solid_doors kind 'stair') -> VC skips them."""
        p = os.path.join(G.ROOT, f'research/interiors/snell-library/plan_{f.lower()}.json')
        try: d = json.load(open(p))
        except Exception: return False
        t = d.get('trace', d)
        return any(sd.get('kind') == 'stair' for sd in t.get('solid_doors', []))

    for f in FLOORS:
        y = G.Y[f]
        if floor_has_stair_doors(f): continue
        for sid, dd in D['emergency_stair_doors'].get(f, {}).items():
            a, b, t, o = face(f, dd['line'][0], dd['line'][1], dd['out'])
            c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
            at = lambda d, s=0.0: (c[0] + o[0] * d + t[0] * s, c[1] + o[1] * d + t[1] * s)
            w = 1.0
            obox(K.uid('VC_ed_'), m_core, at(0.06), t, w, 0.05, y, y + 2.13)
            obox('COL_' + K.uid('VC_ed_'), None, at(0.0), t, w + 0.2, 0.2, y, y + 2.2)
            for s in (-(w / 2 + 0.04), w / 2 + 0.04):
                obox(K.uid('VC_edj_'), m_frame, at(0.06, s), t, 0.08, 0.1, y, y + 2.2)
            obox(K.uid('VC_edh_'), m_frame, at(0.06), t, w + 0.16, 0.1, y + 2.13, y + 2.2)
            obox(K.uid('VC_edb_'), m_frame, at(0.09, 0.0), t, w * 0.8, 0.04, y + 0.98, y + 1.04)   # panic bar
            obox(K.uid('VC_eds_'), m_sign, at(0.07, w / 2 + 0.45), t, 0.4, 0.02, y + 1.35, y + 1.75)
            text_on(K.uid('VC_edt_'), m_white, sid, at(0.0, w / 2 + 0.45), t, o, y + 1.42, 0.26, 0.085)
            obox(K.uid('VC_exit_'), m_light, at(0.08), t, 0.36, 0.06, y + 2.3, y + 2.48)     # lit EXIT box


def _text(name, mat, s, a, b, y, size, off=0.0):
    """kit.text, keeping only the front faces of the glyphs (the extruded sides/back of font outlines are tri-heavy and
    invisible on a sign plaque). Front = left normal of a->b."""
    import bmesh
    from mathutils import Vector
    o = K.text(name, mat, s, a, b, y, size, off=off)
    dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz)
    front = Vector((-dz / L, -(dx / L), 0.0))          # world left normal (-dz, dx) -> blender (x, -z, y)
    from mathutils import Matrix
    Mw = Matrix.Translation(o.location) @ o.rotation_euler.to_matrix().to_4x4()   # matrix_world is stale until a depsgraph update
    bm = bmesh.new(); bm.from_mesh(o.data)
    dist = {v: (Mw @ v.co).dot(front) for v in bm.verts}
    top = max(dist.values())
    bad = [f for f in bm.faces if min(dist[v] for v in f.verts) < top - 1e-4]     # keep the front cap only
    bmesh.ops.delete(bm, geom=bad, context='FACES')
    rot = Mw.to_3x3()
    for f in bm.faces:                                 # the cap must face the reader (single-sided materials)
        f.normal_update()
        if (rot @ f.normal).dot(front) < 0: f.normal_flip()
    bm.to_mesh(o.data); bm.free()
    return o
