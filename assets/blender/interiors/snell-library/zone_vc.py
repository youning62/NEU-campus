"""Zone VC: Snell Library vertical circulation (Main Stairwell 1 F1->F4, elevator fronts, emergency-stair doors).
Owner: VC specialist. Data: research/interiors/snell-library/plan_vc.json (plan pixels of the official NEU maps + the
stair-1 shaft in the building frame). Notes, residuals and open requests: research/interiors/snell-library/vc-notes.md.

Main Stairwell 1 (r3, 2026-12-20): an OPEN U-stair in one slab opening (same world rectangle on every floor, LL..F4, so the flights
stack), see stair1() and research/interiors/snell-library/r3-notes.md. Per storey (4.1 m): flight A from the floor at the opening's front edge
to the mid landing at the back (orange) end, flight B back up to the next floor's front edge; 12 risers (0.171 m) x 11 treads (0.27 m).
Physics: STAIR_ ramps per flight + WALK_ mid landings, full-storey COL_ along the opening's long edges, the well and the front guard.
"""
import json, math, os
import kit as K

FLOORS = ['F1', 'F2', 'F3', 'F4']
NR, TREAD = 12, 0.27          # risers per flight, tread depth
SLAB = 0.25
# Stair r3 (2026-12-20, research/interiors/snell-library/r3-notes.md): user on site: "there is no stairwell on any floor; remove the front glass and
# the door frame". Main Stairwell 1 is an OPEN U-stair in a slab opening on every floor (LL..F4), like the r1 F1 preview: frameless waist-high
# (1.07 m) glass balustrade with a stainless top rail and a white curb on the opening's long edges, glass guards on the flights, the orange wall only
# at the back (cafe / room) end, no glass enclosure, door, door frame or plaque. The opening (plan_vc.json stair1_shaft_frame, published as
# G.holes(f)) is wider and shorter than the r2 shaft: flights 2.2 m (r2 2.05), well 1.4 m (r2 0.8), front edge 3.7 m from the F1 elevator doors
# (r2: 1.4 m from the stair door). Physics: invisible full-storey COL_ along both long edges (the balustrades; nobody jumps over them), the well
# COL_ per storey, a guard COL_ across the well at the front edge, STAIR_ ramps and WALK_ mid landings.


def stair1(bk, G, M, floors):
    """Build the storeys of Main Stairwell 1 that START at each floor of `floors` (e.g. ['LL'] or ['F1','F2','F3','F4']).
    The storey at the top floor (F4) has no flights: only the slab-edge balustrades, the front guard over flight A/well and the ceiling cap."""
    import bpy
    D = json.load(open(os.path.join(G.ROOT, 'research/interiors/snell-library/plan_vc.json')))
    U, N, ROT = G.U, G.N, G.ROT
    S = D['stair1_shaft_frame']
    ORDER = ['LL', 'F1', 'F2', 'F3', 'F4']
    BOTTOM = G.stair1_bottom()
    u0, u1, n0, n1 = S['u0'], S['u1'], S['n0'], S['n1']
    E, WELL = S.get('edge', 0.05), S.get('well', 1.4)
    iu0, iu1 = u0 + E, u1 - E                                          # flights inside the opening
    RUN = (NR - 1) * TREAD                                            # 2.97 m
    nF = n1                                                           # front edge = foot of flight A = top of flight B
    nM = nF - RUN                                                     # mid landing n range [n0, nM]
    fw = (iu1 - iu0 - WELL) / 2                                       # flight width (2.2 m)
    A_u = (iu0, iu0 + fw)                                             # flight A: floor -> mid (toward -n), passage side
    B_u = (iu1 - fw, iu1)                                             # flight B: mid -> next floor (toward +n), lobby side
    W_u = (A_u[1], B_u[0])                                            # stair well
    H = 4.1 / 2 / NR

    m_wall, m_stone, m_frame = M.get('wall'), M.get('floor_stone'), M.get('frame')
    m_white, m_light, m_steel, m_glass = M.get('desk_white'), M.get('light'), M.get('steel'), M.get('glass')
    m_ceil, m_or = M.get('ceiling_lt'), M.get('fab_orange')

    def fr(u, n):
        return (U[0] * u + N[0] * n, U[1] * u + N[1] * n)

    def frect(name, mat, ua, ub, na, nb, y0, y1):
        cx, cz = fr((ua + ub) / 2, (na + nb) / 2); lu, ln = abs(ub - ua), abs(nb - na)
        return K.box(name, mat, cx - lu / 2, cx + lu / 2, y0, y1, cz - ln / 2, cz + ln / 2, rot_y=ROT)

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

    def loops(uc, na, nb, y, yt):
        """Stylised etched loop graphic (NEU News 2022 photos, photo 4): two white looping lines (prolate trochoids) along the glass plane
        u = uc, as thin double-sided quad ribbons (2 tris per segment)."""
        V, F_ = [], []
        L = nb - na
        for (ym, r, k, ph) in ((y + 1.0, 0.45, 3, 0.0), (y + 2.2, 0.6, 2, 1.7)):
            ym = min(ym, yt - r - 0.1)
            if ym - r < y + 0.2: continue
            m = 15 * k
            v = L / (2 * math.pi * k + 2 * r)        # advance per radian so the curve spans na..nb
            prev = None
            for j in range(m + 1):
                t = 2 * math.pi * k * j / m + ph
                n_ = na + r + v * (t - ph) - r * math.sin(t) * 1.4
                yy = ym + r * math.cos(t)
                n_ = min(max(n_, na), nb)
                b = len(V)
                V += [P3(uc, n_, yy - 0.015), P3(uc, n_, yy + 0.015)]
                if prev is not None: F_.append((prev, prev + 1, b + 1, b))
                prev = b
        if F_: mesh(K.uid('VC_loop_'), m_white, V, F_)

    def flight(tag, ua, ub, n_start, sgn, y0):
        """Visible flight (solid stepped profile, sloped soffit), nosings, STAIR_ ramp. sgn=-1 runs towards -n."""
        pr = [(0.0, y0 - 0.22)]
        for i in range(NR):
            pr += [(i * TREAD, y0 + i * H), (i * TREAD, y0 + (i + 1) * H)]
        pr.append((RUN, y0 + NR * H - 0.3))
        k = len(pr)
        V = [P3(ua, n_start + sgn * s, y) for s, y in pr] + [P3(ub, n_start + sgn * s, y) for s, y in pr]
        F = [tuple(range(k))[::-1], tuple(range(k, 2 * k))]
        F += [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)]
        o = mesh(K.uid(f'VC_fl{tag}_'), m_stone, V, F)
        import bmesh
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
        dn = (N[0] * sgn, N[1] * sgn)
        for i in range(NR - 1):
            c = fr((ua + ub) / 2, n_start + sgn * (i * TREAD + 0.02))
            obox(K.uid('VC_nose_'), m_frame, c, dn, 0.05, ub - ua, y0 + (i + 1) * H - 0.035, y0 + (i + 1) * H + 0.004)
        c = fr((ua + ub) / 2, n_start + sgn * RUN / 2)
        obox(K.uid('STAIR_VC_'), None, c, dn, RUN, ub - ua, y0, y0 + NR * H)

    def pitch_panel(name, mat, u, n_start, sgn, y0, lo, hi, t):
        """Sloped panel along a flight at lateral u (thickness t across u): from pitch+lo to pitch+hi."""
        yA, yB = y0 + H, y0 + NR * H
        pts = []
        for uu in (u - t / 2, u + t / 2):
            pts.append([P3(uu, n_start, yA + lo), P3(uu, n_start + sgn * RUN, yB + lo),
                        P3(uu, n_start + sgn * RUN, yB + hi), P3(uu, n_start, yA + hi)])
        V = pts[0] + pts[1]
        F = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
        return mesh(name, mat, V, F)

    def flight_guards(ua, ub, ns, sg, y0):
        """Both sides of a flight: white stringer, frameless glass guard, stainless rail (r1: glass guards with a stainless cap)."""
        for uu in (ua + 0.03, ub - 0.03):
            pitch_panel(K.uid('VC_st_'), m_wall, uu, ns, sg, y0, -0.42, 0.04, 0.05)
            pitch_panel(K.uid('VC_og_'), m_glass, uu, ns, sg, y0, 0.04, 0.95, 0.02)
            pitch_panel(K.uid('VC_or_'), m_steel, uu, ns, sg, y0, 0.95, 1.0, 0.05)

    def glass_guard(ua, ub, na, nb, y, col_h=None):
        """Flat frameless glass guard + stainless rail on a landing edge (box u ua..ub x n na..nb)."""
        frect(K.uid('VC_og_'), m_glass, ua, ub, na, nb, y, y + 1.02)
        frect(K.uid('VC_or_'), m_steel, ua - (0.015 if ub - ua < 0.1 else 0), ub + (0.015 if ub - ua < 0.1 else 0),
              na - (0.015 if nb - na < 0.1 else 0), nb + (0.015 if nb - na < 0.1 else 0), y + 1.02, y + 1.07)
        if col_h: frect(K.uid('COL_VC_g_'), None, ua, ub, na, nb, y - 0.2, y + col_h)

    for f in floors:
        i = ORDER.index(f)
        y = G.Y[f]; yb = y - SLAB
        top_floor = (f == ORDER[-1])
        top = G.CEIL['F4'] if top_floor else G.Y[ORDER[i + 1]] - SLAB
        bottom = (f == BOTTOM)
        # ---- back end (n0): the orange wall (cafe block on F1, rooms behind on the other floors; 2022 photos "orange with glass")
        frect(K.uid('VC_w_'), m_or, u0 - 0.15, u1 + 0.15, n0 - 0.15, n0, yb, top)
        frect(K.uid('COL_VC_w_'), None, u0 - 0.15, u1 + 0.15, n0 - 0.15, n0, yb, top)
        # ---- long edges: invisible full-storey COL_ (balustrade + stair side), so nobody enters or leaves the stair sideways
        frect(K.uid('COL_VC_e_'), None, u0 - 0.12, u0, n0, nF, yb, top)
        frect(K.uid('COL_VC_e_'), None, u1, u1 + 0.12, n0, nF, yb, top)
        # r3.1 (user 2026-12-20: "both sides floor-to-ceiling glass, front fully open"; the white curves in photo 4 are the pattern on the
        # stair's side glass = the 2022 etched loop): full-height clear glass on both long sides from the floor to the ceiling line of this
        # storey (the slab-edge fascia above is the next floor's), with a stylised white loop line on it. The COL_VC_e_ above is its collider.
        yg = top if top_floor else G.Y[ORDER[i + 1]] - 0.76
        for (c, sd) in ((u0, -1), (u1, +1)):
            frect(K.uid('VC_sg_'), m_glass, c + sd * 0.03, c + sd * 0.06, n0, nF, y - 0.005, yg)
            loops(c + sd * 0.025, n0 + 0.1, nF - 0.1, y, yg)
        if bottom:
            # bottom of the stair: stone floor + WALK over the opening (the floor zone stops 0.05 short of G.holes)
            frect(K.uid('VC_ld_'), m_stone, u0 - 0.06, u1 + 0.06, n0, nF + 0.06, yb, y + 0.004)
            frect(K.uid('WALK_VC_'), None, u0, u1, n0, nF + 0.1, y - 0.1, y)
        else:
            # slab opening on this floor: balustrades on both long edges, slab-edge fascia (ceiling below -> floor) on the open edges
            # r3.1: the long sides are full-height glass (side_glass below), so no waist-high balustrade on them
            yc = y - 0.76
            frect(K.uid('VC_fa_'), m_wall, u0 - 0.06, u0 + 0.04, n0, nF, yc, y - 0.005)
            frect(K.uid('VC_fa_'), m_wall, u1 - 0.04, u1 + 0.06, n0, nF, yc, y - 0.005)
            # front slab edge over flight A/well (flight B arrives there): same finish as the ceiling of the floor below, so it reads as the
            # ceiling's edge and not as a header beam between the two glass sides (user: front fully open, no door frame)
            m_fc = m_ceil if ORDER[i - 1] in ('LL', 'F1') else M.get('ceiling')
            frect(K.uid('VC_fa_'), m_fc, u0, W_u[1], nF - 0.04, nF + 0.06, yc, y - 0.005)
            # front guard across the well (top floor: across flight A + well, the F3 flights below have no floor to step onto)
            ua = iu0 if top_floor else W_u[0]
            frect(K.uid('VC_oc_'), m_white, ua, W_u[1], nF, nF + 0.12, y - 0.005, y + 0.10)
            glass_guard(ua, W_u[1], nF + 0.05, nF + 0.07, y + 0.10)
            frect(K.uid('COL_VC_g_'), None, ua, W_u[1], nF - 0.05, nF + 0.12, y - 0.2, y + 2.2)
        if top_floor:
            frect(K.uid('VC_cap_'), m_ceil, u0 - 0.05, u1 + 0.05, n0, nF + 0.05, top, top + 0.12)
            frect(K.uid('VC_lt_'), m_light, iu0 + 0.6, iu1 - 0.6, (n0 + nF) / 2 - 0.05, (n0 + nF) / 2 + 0.05, top - 0.04, top)
            continue

        ym = y + 2.05
        # ---- mid landing (against the orange wall), glass guards on its open sides
        frect(K.uid('VC_ml_'), m_stone, iu0, iu1, n0, nM, ym - SLAB, ym)
        frect(K.uid('WALK_VC_'), None, iu0, iu1, n0, nM, ym - 0.1, ym)
        glass_guard(iu0, iu0 + 0.02, n0, nM, ym)
        glass_guard(iu1 - 0.02, iu1, n0, nM, ym)
        glass_guard(W_u[0], W_u[1], nM, nM + 0.02, ym)
        frect(K.uid('VC_lt_'), m_light, iu0 + 0.6, iu1 - 0.6, n0 + 0.02, n0 + 0.12, ym + 2.6, ym + 2.7)
        # ---- flights + guards
        flight('A', A_u[0], A_u[1], nF, -1, y)
        flight('B', B_u[0], B_u[1], nM, +1, ym)
        flight_guards(A_u[0], A_u[1], nF, -1, y)
        flight_guards(B_u[0], B_u[1], nM, +1, ym)
        # well collider (the whole storey: nobody falls into the 1.4 m well)
        frect(K.uid('COL_VC_well_'), None, W_u[0] + 0.03, W_u[1] - 0.03, nM, nF, y - 0.2, y + 4.1)
        if bottom:
            # close the low space under the stair: across flight B + well where flight B's soffit is 2.2 m above the floor, and across
            # flight A + well at the mid-landing end (the mid landing soffit is only 1.8 m above the floor)
            s_cl = ((y + 2.2) - (ym - 0.22)) / ((ym + NR * H - 0.3) - (ym - 0.22)) * RUN
            ncl = nM + s_cl
            soff = (ym - 0.22) + s_cl / RUN * ((ym + NR * H - 0.3) - (ym - 0.22))
            frect(K.uid('VC_us_'), m_wall, W_u[0], iu1, ncl - 0.08, ncl, y, soff + 0.02)
            frect(K.uid('COL_VC_us_'), None, B_u[0] - 0.03, iu1, ncl - 0.2, ncl, y, soff)
            frect(K.uid('VC_us_'), m_wall, A_u[0], W_u[1], nM - 0.08, nM, y, ym - SLAB)
            frect(K.uid('COL_VC_us_'), None, A_u[0], W_u[1], nM - 0.2, nM, y, ym - SLAB)
        # "falling lights that illuminate each flight through the center" (NEU News 2022): vertical tube pendants in the well
        uc = (W_u[0] + W_u[1]) / 2
        for (nn, drop) in [(nM + 0.45, 1.3), ((nM + nF) / 2, 2.0), (nF - 0.45, 1.6)]:
            yt = top - 0.05
            frect(K.uid('VC_pw_'), m_steel, uc - 0.006, uc + 0.006, nn - 0.006, nn + 0.006, yt - drop + 1.1, yt)
            frect(K.uid('VC_pt_'), m_light, uc - 0.03, uc + 0.03, nn - 0.03, nn + 0.03, yt - drop, yt - drop + 1.1)


def build(bk, G, M):
    import bpy
    D = json.load(open(os.path.join(G.ROOT, 'research/interiors/snell-library/plan_vc.json')))
    U, N, ROT = G.U, G.N, G.ROT
    m_wall, m_frame = M.get('wall'), M.get('frame')
    m_sign, m_white, m_light, m_core = M.get('sign'), M.get('desk_white'), M.get('light'), M.get('core')
    m_steel = M.get('steel')

    def obox(name, mat, c, d, a, b, y0, y1):
        """Box centred at c (x,z), size a along unit direction d (its local +X), b across."""
        r = math.atan2(-d[1], d[0])
        return K.box(name, mat, c[0] - a / 2, c[0] + a / 2, y0, y1, c[1] - b / 2, c[1] + b / 2, rot_y=r)

    # ------------------------------------------------------------------ Main Stairwell 1 (open stair, r3), storeys F1..F4
    stair1(bk, G, M, FLOORS)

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
