"""zone 'foodcourt' (prefix FC_): east wing of the Curry Student Center on L1 (r4: user 1st floor = NEU Ground, y 0.15).

Six vendor stalls along foodcourt.front_u (counters face +u, kitchens back onto the pit wall), the serving corridor with red
piers, seating toward the east windows, bins + queue stanchions, the Market, Starbucks + afterHOURS (one dark room with a
stage), Crossroads / corridor_e wayfinding signs.  Brief: research/interiors/curry-student-center/zone-foodcourt.md.
Every position comes from plan.json (rooms foodcourt / starbucks_afterhours / market / crossroads / corridor_e, vendors[]);
small local constants (counter depth, heights) are named below.
Photos (reference only, research/raw/...): news 002/005/011/014/015/016/017, img/afterHOURS.jpg, img/neu_87221.
"""
import math

# ---- local constants (metres) ------------------------------------------------------------------------------------------
CNT_D, CNT_H = 0.9, 1.0          # counter depth / height (brief)
PIER_W, PIER_D = 0.6, 0.6        # red piers on the counter line (photo 011)
PIER_PROUD = 0.35                # pier face stands proud of the counter front
# r4: heights are RELATIVE to the room floor (L1 0.15); L1 ceiling 3.9 (plan.json levels.L1_ceiling) -> every fixture
# top <= 3.85 above ground; only structure (piers, kitchen walls, the sign soffit) runs up to the ceiling plane 3.9.
BULK_DY = 2.85                   # underside of the sign bulkhead above the floor (world 3.0); sign panel 3.1..3.75
SIGN_DY0, SIGN_DY1 = 2.95, 3.6
FIX_TOP = 3.85                   # max world y of any fixture (brief r4 item 1)
STALL_START, STALL_END = 12.0, 40.6   # lead decision (zone-foodcourt.md): passage v 10.5..12, corridor_e from v 40.7
WALL_T = 0.15
SHELL_T = 0.2                    # shell perimeter walls: 0.2 thick on the inner side of the 0.3 inset
STALL_NAMES = {0: 'Choolaah'}    # 2026 photo 002 (OSM still says Chaat House); others from OSM vendors[]
TEXT_RES = 2                     # text curve resolution (Blender default 12 makes ~4x the vertices; GLB budget < 3 MB)


def build(bk, G, M):
    import bpy
    P = G.PLAN
    fc = G.room('foodcourt'); sb = G.room('starbucks_afterhours'); mk = G.room('market')
    cr = G.room('crossroads'); ce = G.room('corridor_e')
    # r4: the whole east wing is on the user's 1st floor = NEU Ground = L1 0.15 (each room carries its floor key)
    lv = {G.Y(r['floor']) for r in (fc, sb, mk, cr, ce)}
    assert len(lv) == 1, f'east-wing rooms on different levels {lv}'
    FL, CL = lv.pop(), G.Y('L1_ceiling')
    BULK_Y0, SIGN_Y0, SIGN_Y1 = FL + BULK_DY, FL + SIGN_DY0, FL + SIGN_DY1
    FU = fc['front_u']; KU0, KU1 = fc['kitchen_u']
    ins = P['shell']['inset']['d'] + SHELL_T                      # 0.5: wall face inside the exterior outline
    U_E = max(p[0] for p in P['shell']['main_outline']['poly'][:2]) - ins   # east wall face (49.9)
    V_S = ins                                                      # south wall face (0.5)
    n_text = [0]

    # Fast boxes: same result as bkit.box / G.ubox / G.useg (object at the box centre, rotation about the vertical, local
    # axis-aligned verts, so COL_/WALK_ oriented bboxes read the same), but built from mesh data instead of bpy.ops:
    # bpy.ops cost ~0.07 s per call once the other zones have filled the scene (profiled: 65 s for this zone).
    coll = bpy.context.collection
    CUBE_F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]

    def wbox(name, mat, cx, cz, cy, w, d, h, rot):
        me = bpy.data.meshes.new(name)
        me.from_pydata([(sx * w / 2, sy * d / 2, sz * h / 2) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)], [], CUBE_F)
        me.update()
        if mat is not None: me.materials.append(mat)
        o = bpy.data.objects.new(name, me); coll.objects.link(o)
        o.location = (cx, -cz, cy); o.rotation_euler = (0, 0, rot)
        return o

    def ubox(name, mat, u0, u1, y0, y1, v0, v1):
        u0, u1 = min(u0, u1), max(u0, u1); v0, v1 = min(v0, v1), max(v0, v1)
        cx, cz = G.W((u0 + u1) / 2, (v0 + v1) / 2)
        return wbox(name, mat, cx, cz, (y0 + y1) / 2, u1 - u0, v1 - v0, y1 - y0, G.ROT)

    def useg(name, mat, a, b, t, y0, y1, side=1):
        (u0, v0), (u1, v1) = a, b
        du, dv = u1 - u0, v1 - v0; L = math.hypot(du, dv)
        ex, ev = du / L, dv / L; nu, nv = -ev * side, ex * side
        cx, cz = G.W((u0 + u1) / 2 + nu * t / 2, (v0 + v1) / 2 + nv * t / 2)
        dx = ex * G.TU[0] + ev * G.NV[0]; dz = ex * G.TU[1] + ev * G.NV[1]
        return wbox(name, mat, cx, cz, (y0 + y1) / 2, L, t, y1 - y0, math.atan2(-dz, dx))

    def box(name, key, u0, u1, y0, y1, v0, v1):
        return ubox(name, M[key] if key else None, u0, u1, y0, y1, v0, v1)

    def col(name, u0, u1, y0, y1, v0, v1):
        return ubox('COL_' + name, None, u0, u1, y0, y1, v0, v1)

    def text(name, body, u, v, yc, facing, avail_w, avail_h, sizes=(0.45, 0.4, 0.35, 0.3), rot=0.0):
        """G.utext fitted into avail_w x avail_h (tries sizes, then a 2-line split), vertically centred on yc,
        optionally rotated `rot` rad in its own plane (blade signs).  Low curve resolution (TEXT_RES)."""
        ops = bpy.ops.object

        class _LowRes:                 # G.utext calls bpy.ops.object.text_add: lower the new curve's resolution
            def __getattr__(self, k):
                if k != 'text_add': return getattr(ops, k)
                def f(*a, **kw):
                    r = ops.text_add(*a, **kw); bpy.context.active_object.data.resolution_u = TEXT_RES; return r
                return f
        bpy.ops.object = _LowRes()
        try:
            return _text(name, body, u, v, yc, facing, avail_w, avail_h, sizes, rot)
        finally:
            bpy.ops.object = ops

    def _text(name, body, u, v, yc, facing, avail_w, avail_h, sizes, rot):
        from mathutils import Matrix, Vector
        cands = [body] + ([body.rsplit(' ', 1)[0] + '\n' + body.rsplit(' ', 1)[1]] if ' ' in body and '\n' not in body else [])
        best = None
        for b in cands:
            for s in sizes:
                o = G.utext(name, M['sign_text'], b, u, v, 0.0, facing, s, depth=0.03)
                xs = [vv.co.x for vv in o.data.vertices]; ys = [vv.co.y for vv in o.data.vertices]; zs = [vv.co.z for vv in o.data.vertices]
                w = math.hypot(max(xs) - min(xs), max(ys) - min(ys)); h = max(zs) - min(zs)
                lw, lh = (h, w) if rot else (w, h)
                if (lw <= avail_w and lh <= avail_h) or (b is cands[-1] and s == sizes[-1]):
                    best = o; break
                bpy.data.objects.remove(o, do_unlink=True)
            if best: break
        o = best
        zs = [vv.co.z for vv in o.data.vertices]
        x, z = G.W(u, v)
        if rot:
            fx = facing[0] * G.TU[0] + facing[1] * G.NV[0]; fz = facing[0] * G.TU[1] + facing[1] * G.NV[1]
            axis = Vector((fx, -fz, 0.0))
            piv = Vector((0.0, 0.0, (min(zs) + max(zs)) / 2))   # mesh data is local (object origin at W(u,v), y 0)
            o.data.transform(Matrix.Translation(piv) @ Matrix.Rotation(rot, 4, axis) @ Matrix.Translation(-piv))
            zs = [vv.co.z for vv in o.data.vertices]
        dz = yc - (min(zs) + max(zs)) / 2
        o.data.transform(Matrix.Translation((0, 0, dz)))
        # keep only the front faces (r4 budget fix): the back is always against a sign panel / wall and the 3 cm extrusion
        # sides are not readable at play distance (they were ~half of the text triangles)
        import bmesh
        fx = facing[0] * G.TU[0] + facing[1] * G.NV[0]; fz = facing[0] * G.TU[1] + facing[1] * G.NV[1]
        bm = bmesh.new(); bm.from_mesh(o.data)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.x * fx - f.normal.y * fz < 0.5], context='FACES_ONLY')
        bm.to_mesh(o.data); bm.free()
        n_text[0] += 1
        return o

    def join(objs, name):
        """no-op: the main script joins single-user visible objects at export (zone-common 'Export compaction')"""
        return objs

    def join_ops(objs, name):
        objs = [o for o in objs if o is not None]
        if len(objs) == 1:
            objs[0].name = name; return objs[0]
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.join()
        o = bpy.context.active_object; o.name = name
        return o

    # =====================================================================================================================
    # 1. STALLS
    vend = [d for d in P['vendors'] if d['name'] != 'the Market'][:6]
    cs = [d['v'] for d in vend]
    bnd = [STALL_START] + [(a + b) / 2 for a, b in zip(cs, cs[1:])] + [STALL_END]
    # the last stall is squeezed by corridor_e: move its south boundary down so the stall is as wide as possible while its
    # centre stays within 1.4 m of the OSM point (acceptance: +-1.5 m for the last one)
    bnd[-2] = min(bnd[-2], 2 * (cs[-1] - 1.4) - STALL_END)
    stalls = [(STALL_NAMES.get(i, d['name']), bnd[i], bnd[i + 1]) for i, d in enumerate(vend)]
    END_WALL = STALL_END - 0.03     # last kitchen wall stays clear of the shell's corridor_e wall (v 40.74)

    # piers: at every internal boundary (centred) + the south end (inside); the north end is the corridor_e wall
    piers = [(STALL_START, STALL_START + PIER_W)] + [(b - PIER_W / 2, b + PIER_W / 2) for b in bnd[1:-1]]
    pu0, pu1 = FU + PIER_PROUD - PIER_D, FU + PIER_PROUD
    red, white = [], []
    for k, (a, b) in enumerate(piers):
        red.append(box(f'FC_pier_{k}', 'neu_red', pu0, pu1, FL, CL, a, b))
        for j, yy in enumerate((FL + (CL - FL) / 3, FL + 2 * (CL - FL) / 3)):     # white reveal lines (photo 011)
            white.append(box(f'FC_pier_{k}_rev{j}', 'trim_white', pu0 - 0.012, pu1 + 0.012, yy, yy + 0.04, a - 0.012, b + 0.012))
        col(f'FC_pier_{k}', pu0, pu1, FL, CL, a, b)
    join(red, 'FC_piers'); join(white, 'FC_pier_reveals')

    # continuous sign bulkhead over the counter line + cove light strip under its front edge (photo 011)
    box('FC_bulkhead', 'wall_paint', KU1 - 1.2, FU + 0.1, BULK_Y0, CL, STALL_START, END_WALL)
    box('FC_bulk_cove', 'light', FU - 0.25, FU + 0.08, BULK_Y0 - 0.02, BULK_Y0, STALL_START + PIER_W, END_WALL)

    tile, steel, glass, dark, topm, scr, base_d, base_w, sbg = ([] for _ in range(9))
    # kitchen side walls at every boundary (between kitchens) + the two ends
    walls = [(STALL_START, STALL_START + WALL_T)] + [(b - WALL_T / 2, b + WALL_T / 2) for b in bnd[1:-1]] + [(END_WALL - WALL_T, END_WALL)]
    for k, (a, b) in enumerate(walls):
        tile.append(box(f'FC_kwall_{k}', 'wall_paint', KU0, FU - CNT_D + 0.05, FL, CL, a, b))
        col(f'FC_kwall_{k}', KU0, FU - CNT_D + 0.05, FL, CL, a, b)
    for i, (name, v0, v1) in enumerate(stalls):
        a = v0 + (PIER_W if i == 0 else PIER_W / 2)          # clear width between piers / end wall
        b = v1 - (PIER_W / 2 if i < len(stalls) - 1 else WALL_T)
        # white tile back wall (photo 016) on the kitchen side of the pit wall
        tile.append(box(f'FC_kback_{i}', 'wall_paint', KU0, KU0 + 0.08, FL, CL, v0, v1))
        # counter: dark base (wood on alternating stalls), stone top, steel wells, sneeze guard
        bkey = 'sign_bg' if i % 2 == 0 else 'wood'
        (base_d if i % 2 == 0 else base_w).append(box(f'FC_counter_{i}', bkey, FU - CNT_D, FU, FL, FL + CNT_H - 0.05, a, b))
        topm.append(box(f'FC_counter_{i}_top', 'counter_top', FU - CNT_D - 0.02, FU + 0.05, FL + CNT_H - 0.05, FL + CNT_H, a - 0.02, b + 0.02))
        col(f'FC_counter_{i}', FU - CNT_D, FU, FL, FL + CNT_H + 0.5, a, b)
        steel.append(box(f'FC_wells_{i}', 'steel', FU - 0.75, FU - 0.35, FL + CNT_H, FL + CNT_H + 0.01, a + 0.3, b - 0.3))
        gu = FU - 0.28
        glass.append(box(f'FC_guard_{i}', 'glass', gu - 0.01, gu + 0.01, FL + CNT_H, FL + CNT_H + 0.5, a + 0.1, b - 0.1))
        glass.append(box(f'FC_guard_{i}_shelf', 'glass', gu - 0.25, gu + 0.2, FL + CNT_H + 0.5, FL + CNT_H + 0.52, a + 0.1, b - 0.1))
        for j, pv in enumerate((a + 0.12, (a + b) / 2, b - 0.12)):
            steel.append(box(f'FC_guard_{i}_post{j}', 'steel', gu - 0.02, gu + 0.02, FL + CNT_H, FL + CNT_H + 0.52, pv - 0.02, pv + 0.02))
        # kitchen: equipment line on the back wall + hood, a prep table behind the counter (photos 002, 016)
        L = b - a; nb = 3 if L > 3.5 else 2
        for j in range(nb):
            e0 = a + 0.2 + j * (L - 0.4) / nb; e1 = e0 + (L - 0.4) / nb - 0.1
            steel.append(box(f'FC_equip_{i}_{j}', 'steel', KU0 + 0.08, KU0 + 0.9, FL, FL + (0.9 if j % 2 == 0 else 1.6), e0, e1))
        steel.append(box(f'FC_hood_{i}', 'steel', KU0 + 0.08, KU0 + 1.2, FL + 2.55, FL + 3.15, a + 0.2, b - 0.2))
        steel.append(box(f'FC_prep_{i}', 'steel', FU - CNT_D - 0.95, FU - CNT_D - 0.25, FL + 0.85, FL + 0.9, a + 0.3, b - 0.3))
        dark.append(box(f'FC_prep_{i}_leg', 'dark_metal', FU - CNT_D - 0.9, FU - CNT_D - 0.3, FL, FL + 0.85, a + 0.35, b - 0.35))
        # menu boards hung under the bulkhead (photo 002: 3 screens + "Pickup" screen)
        nsc = 3 if L > 3.0 else 2; sw = (L - 0.4) / nsc
        for j in range(nsc):
            s0 = a + 0.2 + j * sw
            scr.append(box(f'FC_menu_{i}_{j}', 'screen', KU1 - 1.25, KU1 - 1.2, BULK_Y0 - 0.6, BULK_Y0 - 0.05, s0 + 0.05, s0 + sw - 0.05))
        # lit sign panel on the bulkhead + the name
        sbg.append(box(f'FC_sign_{i}', 'sign_bg', FU + 0.1, FU + 0.13, SIGN_Y0, SIGN_Y1, a + 0.05, b - 0.05))
        text(f'FC_sign_{i}_text', name, FU + 0.13, (a + b) / 2, (SIGN_Y0 + SIGN_Y1) / 2, (1, 0), L - 0.3, SIGN_Y1 - SIGN_Y0 - 0.1)
    # Choolaah wall graphic (photo 002: "REAL PEOPLE. REAL GOOD." on the kitchen wall)
    n0, a0, b0 = stalls[0]
    text('FC_choolaah_graphic', 'REAL PEOPLE.\nREAL GOOD.', KU0 + 0.09, (a0 + b0) / 2 + 0.6, FL + 2.0, (1, 0), 2.6, 1.2, sizes=(0.35, 0.3))

    # =====================================================================================================================
    # 2. SEATING (u ~37..50 toward the east windows), bins at 2 piers, queue stanchions at 3 stalls
    def template(prefix, parts):
        """parts: [(key, u0, u1, y0, y1, v0, v1)] relative to plan (0,0) -> one object per material, origin at W(0,0)."""
        ox, oz = G.W(0, 0)
        out = {}
        for key in dict.fromkeys(p[0] for p in parts):
            objs = [box(f'{prefix}_{key}_{n}', key, *p[1:]) for n, p in enumerate(parts) if p[0] == key]
            o = join_ops(objs, f'{prefix}_{key}')
            # r4 budget fix: furniture is only ever seen from above eye level 1.85 or from the side: drop every
            # downward-facing face (undersides of table tops, seats, feet)
            import bmesh
            bm = bmesh.new(); bm.from_mesh(o.data)
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -0.9], context='FACES_ONLY')
            bm.to_mesh(o.data); bm.free()
            bpy.context.scene.cursor.location = (ox, -oz, 0.0)
            bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
            bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
            out[key] = o
        return out

    def place(tpl, name, u, v):
        x, z = G.W(u, v)
        for key, o in tpl.items():
            c = o.copy(); c.name = f'{name}_{key}'
            bpy.context.collection.objects.link(c)
            c.location = (x, -z, 0.0)
        col(name, u - 0.42, u + 0.42, FL, FL + 0.75, v - 0.42, v + 0.42)

    def chair(du, dv):     # seat 0.42 square at 0.45, back on the far side from the table
        s = 0.21
        p = [('chair', du - s, du + s, FL + 0.42, FL + 0.47, dv - s, dv + s)]
        bu, bv = (1 if du > 0.01 else -1 if du < -0.01 else 0), (1 if dv > 0.01 else -1 if dv < -0.01 else 0)
        if bu: p.append(('chair', du + bu * s - 0.03, du + bu * s + 0.03, FL + 0.47, FL + 0.9, dv - s, dv + s))
        else: p.append(('chair', du - s, du + s, FL + 0.47, FL + 0.9, dv + bv * s - 0.03, dv + bv * s + 0.03))
        p.append(('dark_metal', du - 0.03, du + 0.03, FL, FL + 0.42, dv - 0.03, dv + 0.03))
        return p

    t4 = [('wood', -0.4, 0.4, FL + 0.72, FL + 0.75, -0.4, 0.4), ('dark_metal', -0.05, 0.05, FL, FL + 0.72, -0.05, 0.05)]
    for du, dv in ((0, 0.6), (0, -0.6), (0.6, 0), (-0.6, 0)): t4 += chair(du, dv)
    t2 = [('wood', -0.35, 0.35, FL + 0.72, FL + 0.75, -0.35, 0.35), ('dark_metal', -0.05, 0.05, FL, FL + 0.72, -0.05, 0.05)]
    for dv in (0.55, -0.55): t2 += chair(0, dv)
    hi = [('wood', -0.3, 0.3, FL + 1.02, FL + 1.05, -0.7, 0.7), ('dark_metal', -0.04, 0.04, FL, FL + 1.02, -0.04, 0.04)]
    for dv in (-0.45, 0.45):
        hi += [('chair', -0.75, -0.43, FL + 0.72, FL + 0.76, dv - 0.16, dv + 0.16), ('dark_metal', -0.62, -0.56, FL, FL + 0.72, dv - 0.03, dv + 0.03)]
    T4 = template('FC_tpl_t4', t4); T2 = template('FC_tpl_t2', t2); TH = template('FC_tpl_hi', hi)
    su0 = FU + 3.0                    # seating starts 3.0 m east of the counter fronts (serving corridor + queue)
    cols_u = [su0 + 0.9 + k * 2.5 for k in range(int((U_E - 1.6 - su0) / 2.5))]
    rows_v = [fc['rect'][2] + 1.6 + k * 2.5 for k in range(int((fc['rect'][3] - fc['rect'][2] - 2.0) / 2.5) + 1)]
    win_v = [11.6, 16.8, 22.0]        # east facade windows in this room (zone-shell.md 4)
    nt = 0
    for v in rows_v:
        if abs(v - (fc['rect'][2] + fc['rect'][3]) / 2) < 1.0: continue          # cross aisle mid-room
        for k, u in enumerate(cols_u):
            if v > ce['rect'][2] - 1.0 and u < ce['rect'][1] + 4.5: continue     # keep the corridor_e mouth free
            if v > fc['rect'][3] - 1.1: continue
            place(T2 if k == 0 else T4, f'FC_table_{nt}', u, v); nt += 1
    hu = U_E - 0.75                   # high tables along the windows
    for j, v in enumerate(win_v):
        place(TH, f'FC_hitable_{j}', hu, v)
    # bins at two piers (photos 011/014/015): black trash, compost (green band), Re:Dish (white)
    bins = []
    for k in (2, 5):                  # piers clear of the queue lines (stalls 0, 3, 4)
        a, b = piers[k]
        bu = pu1 + 0.05
        for j, (key, dv) in enumerate((('dark_metal', -0.85), ('trim_white', 0.0), ('trim_white', 0.65))):
            c = (a + b) / 2 + dv
            bins.append((key, box(f'FC_bin_{k}_{j}', key, bu, bu + 0.55, FL, FL + (1.05 if j != 1 else 0.95), c - 0.27, c + 0.27)))
            col(f'FC_bin_{k}_{j}', bu, bu + 0.55, FL, FL + 1.05, c - 0.27, c + 0.27)
        c = (a + b) / 2
        bins.append(('accent_green', box(f'FC_bin_{k}_green', 'accent_green', bu + 0.55, bu + 0.56, FL + 0.55, FL + 0.85, c - 0.26, c + 0.26)))
        bins.append(('accent_green', box(f'FC_bin_{k}_rd', 'accent_green', bu + 0.55, bu + 0.56, FL + 0.3, FL + 0.7, c + 0.65 - 0.12, c + 0.65 + 0.12)))
        bins.append(('steel', box(f'FC_bin_{k}_lid', 'steel', bu - 0.01, bu + 0.56, FL + 0.95, FL + 0.97, c - 0.28, c + 0.28)))
    for key in dict.fromkeys(k for k, _ in bins):
        join([o for kk, o in bins if kk == key], f'FC_bins_{key}')

    # queue stanchions in front of 3 stalls: posts + belts parallel to the counter (photo 011 background)
    qs, qb = [], []
    qu = FU + 1.25
    for i in (0, 3, 4):
        _, v0, v1 = stalls[i]
        ps = [v0 + 0.9 + j * (v1 - v0 - 1.8) / 3 for j in range(4)]
        for j, pv in enumerate(ps):
            qs.append(box(f'FC_q_{i}_{j}', 'steel', qu - 0.03, qu + 0.03, FL, FL + 0.95, pv - 0.03, pv + 0.03))
            qs.append(box(f'FC_q_{i}_{j}_base', 'steel', qu - 0.16, qu + 0.16, FL, FL + 0.02, pv - 0.16, pv + 0.16))
        qb.append(box(f'FC_q_{i}_belt', 'sign_bg', qu - 0.01, qu + 0.01, FL + 0.82, FL + 0.9, ps[0], ps[-1]))
        col(f'FC_q_{i}', qu - 0.05, qu + 0.05, FL, FL + 0.95, ps[0], ps[-1])
    join(qs, 'FC_stanchions'); join(qb, 'FC_stanchion_belts')

    # =====================================================================================================================
    # 3. THE MARKET: glazed shop front on the crossroads side (u = market u0), entrance gap, shelves, checkout, sign
    mu0, mu1, mv0, mv1 = mk['rect']
    gu = mu0 + 0.1                                     # just inside the shell's crossroads wall line
    gap = (mv0 + 0.6, mv0 + 2.4)
    mg, mf = [], []
    for k, (a, b) in enumerate(((mv0 + 0.1, gap[0]), (gap[1], mv1 - 0.1))):
        mg.append(box(f'FC_mk_glass_{k}', 'glass', gu, gu + 0.03, FL + 0.1, FL + 2.85, a, b))
        col(f'FC_mk_front_{k}', gu - 0.03, gu + 0.06, FL, FL + 2.85, a, b)
        n = max(1, int((b - a) / 1.5))
        for j in range(n + 1):
            pv = a + j * (b - a) / n
            mf.append(box(f'FC_mk_mull_{k}_{j}', 'dark_metal', gu - 0.02, gu + 0.05, FL, FL + 2.85, pv - 0.03, pv + 0.03))
        mf.append(box(f'FC_mk_sill_{k}', 'dark_metal', gu - 0.02, gu + 0.05, FL, FL + 0.1, a, b))
    mf.append(box('FC_mk_head', 'dark_metal', gu - 0.02, gu + 0.05, FL + 2.85, FL + 2.95, mv0 + 0.1, mv1 - 0.1))
    join(mg, 'FC_mk_glass'); join(mf, 'FC_mk_frame')
    box('FC_mk_signband', 'sign_bg', gu - 0.06, gu - 0.02, FL + 2.95, FL + 3.6, mv0 + 0.3, mv1 - 0.3)
    text('FC_mk_sign', 'the Market', gu - 0.065, (mv0 + mv1) / 2, FL + 3.275, (-1, 0), mv1 - mv0 - 1.0, 0.55)
    sh, shw = [], []
    for k, sv in enumerate((mv0 + 1.6, mv0 + 3.2)):         # two gondola rows running along u
        sh.append(box(f'FC_mk_gondola_{k}', 'wood', mu0 + 2.4, mu1 - 1.0, FL, FL + 1.5, sv - 0.35, sv + 0.35))
        col(f'FC_mk_gondola_{k}', mu0 + 2.4, mu1 - 1.0, FL, FL + 1.5, sv - 0.35, sv + 0.35)
        for j, yy in enumerate((FL + 0.45, FL + 0.9, FL + 1.35)):
            shw.append(box(f'FC_mk_g{k}_shelf{j}', 'trim_white', mu0 + 2.35, mu1 - 0.95, yy, yy + 0.03, sv - 0.4, sv + 0.4))
    sh.append(box('FC_mk_wallshelf', 'wood', mu0 + 2.0, mu1 - 0.3, FL, FL + 2.0, mv1 - 0.75, mv1 - 0.3))
    col('FC_mk_wallshelf', mu0 + 2.0, mu1 - 0.3, FL, FL + 2.0, mv1 - 0.75, mv1 - 0.3)
    for j, yy in enumerate((FL + 0.5, FL + 1.0, FL + 1.5)):
        shw.append(box(f'FC_mk_w_shelf{j}', 'trim_white', mu0 + 2.0, mu1 - 0.3, yy, yy + 0.03, mv1 - 0.8, mv1 - 0.3))
    # drinks coolers on the east wall (glass doors, steel body)
    box('FC_mk_cooler', 'steel', mu1 - 0.8, mu1 - 0.3, FL, FL + 2.1, mv0 + 0.6, mv1 - 1.0)
    mg2 = box('FC_mk_cooler_glass', 'glass', mu1 - 0.83, mu1 - 0.8, FL + 0.1, FL + 2.0, mv0 + 0.7, mv1 - 1.1)
    col('FC_mk_cooler', mu1 - 0.83, mu1 - 0.3, FL, FL + 2.1, mv0 + 0.6, mv1 - 1.0)
    box('FC_mk_checkout', 'wood', mu0 + 0.8, mu0 + 1.4, FL, FL + 0.95, gap[1] + 0.4, gap[1] + 2.2)
    box('FC_mk_checkout_top', 'counter_top', mu0 + 0.75, mu0 + 1.45, FL + 0.95, FL + 1.0, gap[1] + 0.35, gap[1] + 2.25)
    box('FC_mk_register', 'screen', mu0 + 1.05, mu0 + 1.1, FL + 1.0, FL + 1.35, gap[1] + 1.0, gap[1] + 1.4)
    col('FC_mk_checkout', mu0 + 0.75, mu0 + 1.45, FL, FL + 1.0, gap[1] + 0.35, gap[1] + 2.25)
    join(sh, 'FC_mk_shelves'); join(shw, 'FC_mk_shelf_boards')

    # =====================================================================================================================
    # 4. STARBUCKS + afterHOURS (one dark room)
    su0_, su1_, sv0_, sv1_ = sb['rect']
    ru0, ru1, rv0, rv1 = su0_ + 0.05, U_E, V_S, sv1_ - 0.1
    # dark ceiling + dark wall panels (sign_bg) around the shell's windows; a few downlights under the dark ceiling
    box('FC_sb_ceiling', 'sign_bg', ru0 - 0.15, ru1, CL - 0.08, CL - 0.05, rv0, rv1)
    lights = []
    for lu in [ru0 + 2.0 + 3.0 * k for k in range(int((ru1 - ru0 - 2.0) / 3.0) + 1)]:
        for lv in (rv0 + 2.5, rv1 - 2.5):
            lights.append(box(f'FC_sb_dl_{len(lights)}', 'light', lu - 0.12, lu + 0.12, CL - 0.1, CL - 0.08, lv - 0.12, lv + 0.12))
    join(lights, 'FC_sb_lights')
    pan = []
    s_win = [25.2 + (k - 8) * 2.6 for k in range(0, 17, 2) if k != 8]           # south windows (zone-shell.md 4)
    s_win = [c for c in s_win if ru0 < c < ru1]
    e_win = [c for c in (6.4, 11.6, 16.8, 22.0) if rv0 < c < rv1]
    # r4 (ceiling 3.9): the afterHOURS neon no longer fits over the window head (3.3); it goes on the solid east wall
    # SOUTH of the first east window, behind the stage, at mid height; the third siren disc moves north of the window
    W2 = 0.95
    NEON_V0 = rv0 + 0.9; NEON_V1 = (e_win[0] - W2 - 0.15) if e_win else rv1 - 0.9
    W2, SILL, HEAD = 0.95, max(1.0, FL + 0.05), 3.3

    def panels(along, lo, hi, wins, mk_box):
        edges = [lo] + [x for c in wins for x in (c - W2, c + W2)] + [hi]
        for j in range(0, len(edges), 2):
            if edges[j + 1] - edges[j] > 0.05: pan.append(mk_box(f'FC_sb_pan_{along}{j}', edges[j], edges[j + 1], FL, CL - 0.08))
        for c in wins:
            pan.append(mk_box(f'FC_sb_pan_{along}h{c:.0f}', c - W2, c + W2, HEAD + 0.05, CL - 0.08))
            pan.append(mk_box(f'FC_sb_pan_{along}s{c:.0f}', c - W2, c + W2, FL, SILL - 0.05))
    panels('s', ru0, ru1, s_win, lambda n, a, b, y0, y1: box(n, 'sign_bg', a, b, y0, y1, rv0, rv0 + 0.03))
    panels('e', rv0, rv1, e_win, lambda n, a, b, y0, y1: box(n, 'sign_bg', ru1 - 0.03, ru1, y0, y1, a, b))
    # west side (lead reply 2): shell glazed screen + door on SB_W, solid from ~v 4.6 north; darken the solid part and the
    # header above the openings (shell head FL + 2.6), never the glass
    sbw = (G.room('lobby_s')['rect'][1] + su0_) / 2 - 0.05 + 0.1
    w_solid = rv0 + 4.12                     # end of the shell's glazed/door run (s 0.15..4.1 from its south face)
    pan.append(box('FC_sb_pan_w_solid', 'sign_bg', sbw, sbw + 0.03, FL, CL - 0.08, w_solid, rv1))
    pan.append(box('FC_sb_pan_w_head', 'sign_bg', sbw, sbw + 0.03, FL + 2.65, CL - 0.08, rv0, w_solid))
    join(pan, 'FC_sb_panels')

    # Starbucks curved counter near the POI (photo: curved wood-slat front, dark top), opening toward the back bar
    pu, pv = sb['poi']
    cc = (pu + 0.4, rv0 + 1.6); R = 2.7
    segs, tops, slats = [], [], []
    a0, a1, N = math.radians(12), math.radians(180), 10
    for k in range(N):
        t0, t1 = a0 + (a1 - a0) * k / N, a0 + (a1 - a0) * (k + 1) / N
        A = (cc[0] + R * math.cos(t0), cc[1] + R * math.sin(t0)); B = (cc[0] + R * math.cos(t1), cc[1] + R * math.sin(t1))
        segs.append(useg(f'FC_sb_counter_{k}', M['wood'], A, B, 0.6, FL, FL + 1.0))
        useg(f'COL_FC_sb_counter_{k}', None, A, B, 0.6, FL, FL + 1.1)
        A2 = (cc[0] + (R + 0.04) * math.cos(t0), cc[1] + (R + 0.04) * math.sin(t0)); B2 = (cc[0] + (R + 0.04) * math.cos(t1), cc[1] + (R + 0.04) * math.sin(t1))
        tops.append(useg(f'FC_sb_counter_{k}_top', M['sign_bg'], A2, B2, 0.7, FL + 1.0, FL + 1.05))
        # toe-kick band (dark) at the base of the slatted front
        slats.append(useg(f'FC_sb_counter_{k}_kick', M['chair'], A2, B2, 0.05, FL, FL + 0.12))
    join(segs, 'FC_sb_counter'); join(tops, 'FC_sb_counter_top'); join(slats, 'FC_sb_counter_kick')
    # back bar on the south wall with espresso machines + pastry case on the counter
    bb0, bb1 = cc[0] - R + 0.3, cc[0] + R - 0.3
    box('FC_sb_backbar', 'wood', bb0, bb1, FL, FL + 0.95, rv0 + 0.03, rv0 + 0.7)
    box('FC_sb_backbar_top', 'sign_bg', bb0 - 0.02, bb1 + 0.02, FL + 0.95, FL + 1.0, rv0 + 0.03, rv0 + 0.72)
    col('FC_sb_backbar', bb0, bb1, FL, FL + 1.0, rv0 + 0.03, rv0 + 0.7)
    esp = [box(f'FC_sb_espresso_{k}', 'steel', eu - 0.35, eu + 0.35, FL + 1.0, FL + 1.45, rv0 + 0.15, rv0 + 0.6)
           for k, eu in enumerate((bb0 + 1.0, bb0 + 2.2, bb1 - 1.0))]
    # pastry case on the counter's west arc (glass box + steel base)
    t = math.radians(150); pcu, pcv = cc[0] + (R - 0.3) * math.cos(t), cc[1] + (R - 0.3) * math.sin(t)
    esp.append(box('FC_sb_pastry_base', 'steel', pcu - 0.45, pcu + 0.45, FL + 1.05, FL + 1.1, pcv - 0.3, pcv + 0.3))
    join(esp, 'FC_sb_steel')
    box('FC_sb_pastry_glass', 'glass', pcu - 0.45, pcu + 0.45, FL + 1.1, FL + 1.55, pcv - 0.3, pcv + 0.3)
    # menu boards hung over the back bar (facing +v), dark frame band
    box('FC_sb_menuband', 'sign_bg', bb0, bb1, FL + 2.4, FL + 3.2, rv0 + 1.0, rv0 + 1.05)
    nm = 5; mw = (bb1 - bb0 - 0.3) / nm
    box_m = [box(f'FC_sb_menu_{k}', 'screen', bb0 + 0.15 + k * mw + 0.05, bb0 + 0.15 + (k + 1) * mw - 0.05, FL + 2.47, FL + 3.13, rv0 + 1.05, rv0 + 1.07) for k in range(nm)]
    join(box_m, 'FC_sb_menus')
    # coffered wood ceiling over the counter (photo: stepped wood panels)
    cof = []
    for i in range(5):
        for j in range(4):
            u0 = cc[0] - R - 0.2 + i * (2 * R + 0.4) / 5; v0 = rv0 + 0.4 + j * 1.15
            drop = 0.15 if (i + j) % 2 else 0.0
            cof.append(box(f'FC_sb_coffer_{i}_{j}', 'wood', u0 + 0.06, u0 + (2 * R + 0.4) / 5 - 0.06, CL - 0.35 - drop, CL - 0.25 - drop, v0 + 0.06, v0 + 1.09))
    join(cof, 'FC_sb_coffers')
    # vertical STARBUCKS blade sign at the counter's west end (photo), green siren discs
    bu_, bv_ = cc[0] - R - 0.6, cc[1] + 0.6
    box('FC_sb_blade', 'sign_bg', bu_ - 0.2, bu_ + 0.2, FL, CL - 0.08, bv_ - 0.35, bv_ + 0.35)
    col('FC_sb_blade', bu_ - 0.2, bu_ + 0.2, FL, CL - 0.08, bv_ - 0.35, bv_ + 0.35)
    text('FC_sb_blade_text', 'STARBUCKS', bu_, bv_ + 0.36, FL + 1.85, (0, 1), 0.36, 2.5, sizes=(0.4, 0.35, 0.3), rot=-math.pi / 2)

    def disc(name, u, v, y, facing, r=0.32):
        x, z = G.W(u, v)
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=r, depth=0.02, location=(x, -z, y))
        o = bpy.context.active_object; o.name = name
        fx = facing[0] * G.TU[0] + facing[1] * G.NV[0]; fz = facing[0] * G.TU[1] + facing[1] * G.NV[1]
        o.rotation_euler = (math.pi / 2, 0, math.atan2(fx, fz))
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        o.data.materials.append(M['accent_green'])
        return o
    join([disc('FC_sb_siren_0', cc[0], rv0 + 1.08, FL + 2.8, (0, 1), 0.25),
          disc('FC_sb_siren_1', bu_, bv_ + 0.37, FL + 3.35, (0, 1), 0.17),
          disc('FC_sb_siren_2', ru1 - 0.04, (e_win[0] + W2 + 0.8) if e_win else rv1 - 1.0, FL + 2.3, (-1, 0), 0.4)], 'FC_sb_sirens')
    # purple-ish banquettes (chair) along the south wall west of the back bar + cube seats at the counter (photo)
    bq = []
    bq.append(box('FC_sb_banq_seat', 'chair', ru0 + 0.4, bb0 - 1.0, FL, FL + 0.45, rv0 + 0.03, rv0 + 0.6))
    bq.append(box('FC_sb_banq_back', 'chair', ru0 + 0.4, bb0 - 1.0, FL + 0.45, FL + 1.0, rv0 + 0.03, rv0 + 0.18))
    col('FC_sb_banq', ru0 + 0.4, bb0 - 1.0, FL, FL + 1.0, rv0 + 0.03, rv0 + 0.6)
    for k, t in enumerate((math.radians(110), math.radians(140))):
        qu_, qv_ = cc[0] + (R + 0.75) * math.cos(t), cc[1] + (R + 0.75) * math.sin(t)
        bq.append(box(f'FC_sb_cube_{k}', 'chair', qu_ - 0.45, qu_ + 0.45, FL, FL + 0.45, qv_ - 0.25, qv_ + 0.25))
    join(bq, 'FC_sb_banquettes')
    # cafe tables: small 2-tops in the room west of the counter (template copies)
    # west door (shell, v ~1.8..3.6): keep >= 1.2 m clear inside it (lead walk test)
    for k, (tu, tv) in enumerate(((ru0 + 1.5, rv0 + 5.0), (ru0 + 1.5, rv0 + 7.6), (ru0 + 3.9, rv0 + 6.3), (ru0 + 4.0, rv0 + 3.2),
                                  (cc[0] + 1.0, rv1 - 1.6), (cc[0] + 3.4, rv1 - 1.6))):
        place(T2, f'FC_sb_table_{k}', tu, tv)
    for tpl in (T4, T2, TH):            # template originals sit at plan (0,0): drop them (copies keep the mesh data)
        for o in tpl.values(): bpy.data.objects.remove(o, do_unlink=True)
    # afterHOURS stage at the east end (0.45 m, WALK_) + LED edge + neon sign with crescent moon (photo neu_87221)
    st0, sv0s, sv1s = ru1 - 3.4, rv0 + 1.2, rv1 - 1.2
    SY = FL + 0.45
    box('FC_ah_stage', 'sign_bg', st0, ru1 - 0.03, FL, SY, sv0s, sv1s)
    ubox('WALK_FC_ah_stage', None, st0, ru1 - 0.03, SY - 0.1, SY, sv0s, sv1s)
    box('FC_ah_stage_led', 'light', st0 - 0.01, st0, SY - 0.06, SY - 0.02, sv0s, sv1s)
    NY = FL + 2.25                    # neon centre height (stage top FL + 0.45; clear of performers' heads)
    mr = 0.3
    tv1 = NEON_V1 - 2 * mr - 0.35     # text ends here; the crescent sits between the text and the window
    text('FC_ah_neon', 'afterHOURS', ru1 - 0.08, (NEON_V0 + tv1) / 2, NY, (-1, 0), tv1 - NEON_V0, 0.55, sizes=(0.5, 0.45, 0.4))
    moon = []
    mc = (NEON_V1 - mr - 0.05, NY + 0.05)
    for k in range(9):            # crescent: arc of thin boxes opening toward the text (photo: moon left of the word)
        t = math.radians(-120 + k * 30)
        cv, cy = mc[0] + mr * math.cos(t), mc[1] + mr * math.sin(t)
        moon.append(box(f'FC_ah_moon_{k}', 'sign_text', ru1 - 0.08, ru1 - 0.05, cy - 0.05, cy + 0.05, cv - 0.05, cv + 0.05))
    for k, (dv, dy) in enumerate(((-0.55, 0.3), (0.6, 0.05), (-0.2, -0.1))):
        moon.append(box(f'FC_ah_star_{k}', 'sign_text', ru1 - 0.08, ru1 - 0.05, mc[1] + dy - 0.04, mc[1] + dy + 0.04, mc[0] + dv - 0.04, mc[0] + dv + 0.04))
    join(moon, 'FC_ah_moon')

    # =====================================================================================================================
    # 5. WAYFINDING: Crossroads corridor (hanging, readable from the food court) + sign over the corridor_e doors
    cu0, cu1, cv0, cv1 = cr['rect']
    hv = cv0 + 1.0
    box('FC_cr_sign', 'sign_bg', cu0 + 0.6, cu1 - 0.6, FL + 2.9, FL + 3.65, hv, hv + 0.04)
    box('FC_cr_sign_rod', 'dark_metal', (cu0 + cu1) / 2 - 0.02, (cu0 + cu1) / 2 + 0.02, FL + 3.65, CL, hv, hv + 0.04)
    text('FC_cr_sign_text', 'Campus Crossroads\n\u2192 Ell Hall \u00b7 Bookstore', (cu0 + cu1) / 2, hv - 0.005, FL + 3.275,
         (0, -1), cu1 - cu0 - 1.6, 0.68, sizes=(0.32, 0.3))
    # hanging at the lounge end of corridor_e (the shell already puts a small 'Food Court' plate over the end doors)
    eu = ce['rect'][0] + 0.8
    box('FC_ce_rod', 'dark_metal', eu - 0.04, eu, FL + 3.6, CL, (ce['rect'][2] + ce['rect'][3]) / 2 - 0.02, (ce['rect'][2] + ce['rect'][3]) / 2 + 0.02)
    box('FC_ce_sign', 'sign_bg', eu - 0.04, eu, FL + 2.95, FL + 3.6, ce['rect'][2] + 0.8, ce['rect'][3] - 0.8)
    text('FC_ce_sign_text', 'Food Court \u00b7 afterHOURS', eu - 0.045, (ce['rect'][2] + ce['rect'][3]) / 2, FL + 3.275, (-1, 0),
         ce['rect'][3] - ce['rect'][2] - 2.0, 0.55, sizes=(0.4, 0.35, 0.3))
    # r4 check: no FC object above the L1 ceiling, no fixture above FIX_TOP (structure may touch the ceiling plane)
    from mathutils import Vector
    STRUCT = ('FC_pier_', 'FC_kwall_', 'FC_kback_', 'FC_bulkhead', 'COL_FC_pier_', 'COL_FC_kwall_', 'FC_ce_rod', 'FC_cr_sign_rod')
    top, bad = 0.0, []
    for o in bpy.data.objects:
        nm_ = o.name
        if not (nm_.startswith('FC_') or nm_[nm_.find('_') + 1:].startswith('FC_')): continue
        y = max((o.matrix_world @ Vector(c)).z for c in o.bound_box)
        top = max(top, y)
        lim = CL if nm_.startswith(STRUCT) else FIX_TOP
        if y > lim + 1e-3: bad.append((nm_, round(y, 3)))
    print(f'[foodcourt] r4 height check: floor {FL}, ceiling {CL}, highest FC object {top:.3f}, over limit {bad[:8]}')
    if bad: print('[foodcourt] WARN r4 height limits exceeded:', bad)
    print(f'[foodcourt] stalls {[(n, round(a, 2), round(b, 2), round((a + b) / 2, 2)) for n, a, b in stalls]}, tables {nt}, texts {n_text[0]}')
