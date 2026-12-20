"""Zone LL_VC: Snell Library Lower Level vertical circulation.
Owner: LL VC specialist. Data: research/interiors/snell-library/plan_ll_vc.json (faces in plan px) + plan_vc.json (stair-1 shaft frame,
accepted VC zone, read only). Notes / requests: research/interiors/snell-library/ll-vc-notes.md.

- Main Stairwell 1, storey LL (-3.0) -> F1 (1.1): r3 (2026-12-20) built by zone_vc.stair1(['LL']): open U-stair in the slab opening
  plan_vc.json stair1_shaft_frame (no enclosure, door or plaques; orange wall at the back end, glass guards, under-stair closures, stone floor +
  WALK in the opening). plan_ll_vc.json "stair1_bottom": "LL" makes zone_f1 open the F1 slab over the opening.
- Elevators (visual): the two main cars (F1 world position), the service elevator by stair 4 (LL map), the "Lower Level Classroom Entrance"
  elevator: steel door on the LL corridor face of its shaft AND on the F1 kiosk (plan.json F1 solids.elev_LL) with a teal sign.
- Emergency stairs 2/3/4 on the LL: closed doors (VC style) + COL_.
Helpers (frect, obox, car, _text) are copies of zone_vc.py's; the stair itself is zone_vc.stair1.
"""
import json, math, os
import kit as K

NR, TREAD = 12, 0.27          # risers per flight, tread depth (as VC)
SLAB = 0.25
LVL = 'B'                     # the official map labels the lower level "B"


def build(bk, G, M):
    import bpy
    V = json.load(open(os.path.join(G.ROOT, 'research/interiors/snell-library/plan_vc.json')))
    D = json.load(open(os.path.join(G.ROOT, 'research/interiors/snell-library/plan_ll_vc.json')))
    U, N, ROT = G.U, G.N, G.ROT
    m_wall, m_stone, m_frame, m_wood = M.get('wall'), M.get('floor_stone'), M.get('frame'), M.get('wood')
    m_sign, m_white, m_light, m_core = M.get('sign'), M.get('desk_white'), M.get('light'), M.get('core')
    m_steel, m_glass, m_or = M.get('steel'), M.get('glass'), M.get('fab_orange')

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

    # ================================================================== Main Stairwell 1, storey LL -> F1
    # r3 (2026-12-20, user on site: no stairwell on any floor): the LL storey is built by zone_vc.stair1 (open stair standing in the LL lobby,
    # orange wall at the back end only, glass guards on the flights, under-stair closures, stone floor + WALK in the opening). No enclosure,
    # door, frame or plaques any more.
    y = G.Y['LL']
    from zone_vc import stair1
    stair1(bk, G, M, ['LL'])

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
