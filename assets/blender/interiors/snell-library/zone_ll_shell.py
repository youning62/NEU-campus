"""Zone LL_SHELL: Snell Library Lower Level shell, partitions, rooms, solids, floor/ceiling, WALK, room/corridor lights.
Owner: LL shell specialist (lane B). Brief: research/interiors/snell-library/zone-ll-shell.md.
Geometry: research/interiors/snell-library/plan_ll.json (official LL map traced in plan px, wall centre lines), transformed with
G.poly('LL', ...). Perimeter = G.envelope('LL') (below grade: no windows). Elevator core = F1 core_N world polygon (vertical shafts).
Nothing is built inside the stair-1 shaft (unary_union(G.holes('F1')).buffer(0.05)): zone ll_vc owns it.
Env: SNELL_NOCEIL=1 -> no ceiling and no ceiling lights (top-down diagnostic builds).
"""
import json, math, os
import kit as K
from shapely.geometry import Polygon, LineString, Point
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

F = 'LL'
HERE = os.path.dirname(os.path.abspath(__file__))
PLAN = os.path.join(HERE, '..', '..', '..', '..', 'research/interiors/snell-library/plan_ll.json')

DOOR_MIN = 1.0      # m: every open door gap is at least this wide (player r 0.35)
DOOR_H = 2.2        # m: head height of door openings


def build(bk, G, M):
    D = json.load(open(PLAN))
    y0, yc = G.Y[F], G.CEIL[F]                       # -3.0 .. 0.35
    P = lambda pts: G.poly(F, pts)
    W1 = lambda p: G.w(F, p)
    env = orient(G.envelope(F), 1)
    shaft = unary_union(G.holes('F1'))
    shaftB = shaft.buffer(0.05)
    m_wall, m_frame, m_glass, m_light = M.get('wall'), M.get('frame'), M.get('glass'), M.get('light')
    noceil = bool(os.environ.get('SNELL_NOCEIL'))

    # ---------------- solids (closed volumes): traced dark blocks + offices + restrooms + elevator core ----------------
    core = Polygon(G.poly('F1', [s for s in G.trace('F1')['solids'] if s['id'] == 'core_N'][0]['poly'])).buffer(0)
    parts = [Polygon(P(s['poly'])).buffer(0).intersection(env) for s in D['solids']] + [core]
    sol = unary_union(parts).buffer(0.03, join_style=2).buffer(-0.03, join_style=2).difference(shaftB)
    sol_parts = [g for g in getattr(sol, 'geoms', [sol]) if g.geom_type == 'Polygon' and g.area > 0.3]
    for g in sol_parts:
        g = orient(g.simplify(0.02), 1)
        if g.interiors: print('[ll_shell] WARNING solid with a hole (closed pocket)', round(g.area, 1))
        K.slab(K.uid('LL_solid_'), m_wall, list(g.exterior.coords), y0, yc)
        cc = list(g.exterior.coords)
        for a, b in zip(cc, cc[1:]):
            K.seg_box(K.uid('LL_scol_'), None, a, b, y0, yc, 0.2, col=True, off=0.1)   # CCW -> left normal = inward: collider inside the solid
    sol = unary_union(sol_parts)
    solB = sol.buffer(0.04)

    # ---------------- door cut-outs (widened to DOOR_MIN) ----------------
    def door_ab(line):
        a, b = P(line)
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < DOOR_MIN:
            e = (DOOR_MIN - L) / 2; ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
            a, b = (a[0] - ux * e, a[1] - uz * e), (b[0] + ux * e, b[1] + uz * e)
        return a, b
    doors = [(d, *door_ab(d['line'])) for d in D['doors']]
    cuts = unary_union([LineString([a, b]).buffer(0.3, cap_style=2) for _, a, b in doors])

    def clip(line_world):
        g = LineString(line_world).intersection(env).difference(shaftB).difference(solB).difference(cuts)
        return [list(s.coords) for s in getattr(g, 'geoms', [g]) if s.geom_type == 'LineString' and s.length > 0.12]

    def toward(a, b, pt):
        """order a,b so the left normal of a->b points at pt (world)"""
        dx, dz = b[0] - a[0], b[1] - a[1]
        return (a, b) if (-dz) * (pt[0] - a[0]) + dx * (pt[1] - a[1]) > 0 else (b, a)

    # ---------------- floor (carpet / stone), WALK, ceiling ----------------
    stone = unary_union([Polygon(P(p)).buffer(0) for p in D['stone']]).intersection(env)
    carpet = env.difference(stone)
    K.slab_shape('LL_floor_c', M.get('floor_carpet'), carpet.difference(shaftB), y0 - G.SLAB, y0, min_area=0.3)
    K.slab_shape('LL_floor_s', M.get('floor_stone'), stone.difference(shaftB), y0 - G.SLAB, y0 + 0.004, min_area=0.3)
    K.walk_tiles('LL_', env.difference(sol).difference(shaft), y0, G.U, G.N)
    if not noceil:
        K.slab_shape('LL_ceil_', M.get('ceiling_lt'), env.difference(shaftB), yc, yc + 0.12)

    # ---------------- perimeter walls (no windows below grade), skipped where a solid already closes the facade ----------------
    c = list(env.exterior.coords)
    for a, b in zip(c, c[1:]):
        if math.hypot(b[0] - a[0], b[1] - a[1]) < 0.05: continue
        g = LineString([a, b]).difference(sol.buffer(0.08))
        for s in getattr(g, 'geoms', [g]):
            if s.geom_type != 'LineString' or s.length < 0.1: continue
            q = list(s.coords)
            K.window_wall('LL_', m_wall, m_wall, q[0], q[-1], y0 - 0.1, yc + 0.1, [], t=0.2, off=-0.1)

    # ---------------- partitions ----------------
    for wd in D['walls']:
        for q in clip(P(wd['pts'])):
            for a, b in zip(q, q[1:]):
                K.wall('LL_p_', m_wall, [a, b], y0, yc, t=wd.get('t', 0.15))

    # ---------------- open doors: lintel + dark frame (jambs, head) ----------------
    def frame_opening(a, b, t=0.15):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if LineString([a, b]).intersects(shaftB): return
        K.seg_box(K.uid('LL_lin_'), m_wall, a, b, y0 + DOOR_H, yc, t)
        for s in (0.0, L - 0.05):
            K.seg_box(K.uid('LL_dj_'), m_frame, K.along(a, b, max(0.0, s)), K.along(a, b, min(L, s + 0.05)), y0, y0 + DOOR_H, t + 0.04)
        K.seg_box(K.uid('LL_dh_'), m_frame, a, b, y0 + DOOR_H - 0.05, y0 + DOOR_H, t + 0.04)
    for d, a, b in doors:
        frame_opening(a, b)

    # ---------------- room-number plaques (teal, white digits) on the corridor side, beside each room door ----------------
    rooms_px = D['rooms']
    for d, a, b in doors:
        rk = d.get('room')
        if not rk or rk not in rooms_px or rk in ('077', '079', '091', '092'): continue
        rc = Polygon(P(rooms_px[rk])).centroid
        L = math.hypot(b[0] - a[0], b[1] - a[1]); t = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
        pa, pb = K.along(a, b, L + 0.2), K.along(a, b, L + 0.5)          # 0.2-0.5 m beyond the door end, on the wall
        if math.hypot(pb[0] - rc.x, pb[1] - rc.y) > 50: continue
        pa, pb = toward(pa, pb, (2 * pa[0] - rc.x, 2 * pa[1] - rc.y))   # left normal away from the room = corridor side
        K.seg_box(K.uid('LL_rn_'), M.get('sign'), pa, pb, y0 + 1.42, y0 + 1.72, 0.02, off=0.085)
        _text(K.uid('LL_rnt_'), M.get('desk_white'), rk, pa, pb, y0 + 1.52, 0.13, off=0.1)

    # ---------------- glass fronts (Archives 002, study rooms 072/091/092) ----------------
    def glass_seg(a, b, pitch=1.5, transom=True):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < 0.1: return
        K.seg_box(K.uid('LL_gl_'), m_glass, a, b, y0, yc, 0.03)
        K.seg_box(K.uid('LL_glc_'), None, a, b, y0, yc, 0.15, col=True)
        n = max(1, round(L / pitch))
        for k in range(n + 1):
            s = L * k / n
            K.seg_box(K.uid('LL_glm_'), m_frame, K.along(a, b, max(0.0, s - 0.03)), K.along(a, b, min(L, s + 0.03)), y0, yc, 0.08)
        K.seg_box(K.uid('LL_glb_'), m_frame, a, b, y0, y0 + 0.08, 0.08)          # base shoe
        if transom: K.seg_box(K.uid('LL_glh_'), m_frame, a, b, y0 + DOOR_H, y0 + DOOR_H + 0.06, 0.08)   # transom rail

    for gd in D['glass']:
        pts = P(gd['pts'])
        segs = list(zip(pts, pts[1:]))
        dseg = gd.get('door_seg')
        for i, (a, b) in enumerate(segs):
            L = math.hypot(b[0] - a[0], b[1] - a[1])
            if gd.get('door'):                                   # door given as a px line on this front
                da, db = P(gd['door'])
                s0 = math.hypot(da[0] - a[0], da[1] - a[1]); s1 = math.hypot(db[0] - a[0], db[1] - a[1])
                s0, s1 = min(s0, s1), max(s0, s1)
                if s1 - s0 < DOOR_MIN: e = (DOOR_MIN - (s1 - s0)) / 2; s0, s1 = s0 - e, s1 + e
                tr = not gd.get('lettering')                          # Archives front: full-height panes, no transom (photo)
                glass_seg(a, K.along(a, b, s0), transom=tr); glass_seg(K.along(a, b, s1), b, transom=tr)
                frame_opening(K.along(a, b, s0), K.along(a, b, s1), t=0.08)
            elif dseg is not None and i == dseg:                 # 1.0 m door at one end of this segment
                if gd.get('door_end') == 'b':
                    glass_seg(a, K.along(a, b, L - DOOR_MIN - 0.1)); frame_opening(K.along(a, b, L - DOOR_MIN - 0.1), K.along(a, b, L - 0.1), t=0.08)
                else:
                    glass_seg(K.along(a, b, 0.1 + DOOR_MIN), b); frame_opening(K.along(a, b, 0.1), K.along(a, b, 0.1 + DOOR_MIN), t=0.08)
            else:
                glass_seg(a, b)
        if gd.get('lettering'):
            # gold lowercase lettering on the corridor side of the glass, centred on the glazed part (photo neu_4f233p611)
            # photo: two large lines ("archives &" / "special collections", x-height ~0.2 m) on the panes beside the door
            a, b = segs[0]
            if gd.get('door'):
                da, db = P(gd['door'])
                de = da if math.hypot(da[0] - a[0], da[1] - a[1]) < math.hypot(db[0] - a[0], db[1] - a[1]) else db   # door edge toward a
                sd = math.hypot(de[0] - a[0], de[1] - a[1])
                ta, tb = K.along(a, b, max(0.3, sd - 4.8)), K.along(a, b, sd - 0.4)
            else:
                ta, tb = a, b
            ta, tb = toward(ta, tb, W1(gd['face_toward']))
            words = gd['lettering'].split(' ')
            l1, l2 = ' '.join(words[:2]), ' '.join(words[2:])        # "archives &" / "special collections"
            _text(K.uid('LL_arch_txt_'), M.get('fab_yellow'), l1, ta, tb, y0 + 1.55, 0.5, off=0.05)
            _text(K.uid('LL_arch_txt_'), M.get('fab_yellow'), l2, ta, tb, y0 + 1.12, 0.36, off=0.05)

    # ---------------- closed doors on solids (offices, restrooms, staff) ----------------
    for sd in D['solid_doors']:
        a, b = P(sd['line'])
        L = math.hypot(b[0] - a[0], b[1] - a[1]); w = max(0.9, min(1.0, L))
        cpx = ((sd['line'][0][0] + sd['line'][1][0]) / 2, (sd['line'][0][1] + sd['line'][1][1]) / 2)
        cw = W1(cpx); ow = W1((cpx[0] + sd['out'][0], cpx[1] + sd['out'][1]))
        a, b = toward(a, b, ow)                                  # left normal = outward (into the room / corridor)
        t = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
        a2, b2 = (cw[0] - t[0] * w / 2, cw[1] - t[1] * w / 2), (cw[0] + t[0] * w / 2, cw[1] + t[1] * w / 2)
        leaf = M.get('wood') if sd['kind'] in ('office', 'staff') else M.get('core')
        K.seg_box(K.uid('LL_leaf_'), leaf, a2, b2, y0, y0 + 2.1, 0.04, off=0.03)
        K.seg_box(K.uid('LL_lfj_'), m_frame, K.along(a2, b2, -0.06), K.along(a2, b2, 0.0), y0, y0 + 2.16, 0.08, off=0.03)
        K.seg_box(K.uid('LL_lfj_'), m_frame, K.along(a2, b2, w), K.along(a2, b2, w + 0.06), y0, y0 + 2.16, 0.08, off=0.03)
        K.seg_box(K.uid('LL_lfh_'), m_frame, K.along(a2, b2, -0.06), K.along(a2, b2, w + 0.06), y0 + 2.1, y0 + 2.16, 0.08, off=0.03)
        K.seg_box(K.uid('LL_lfk_'), m_frame, K.along(a2, b2, w - 0.16), K.along(a2, b2, w - 0.08), y0 + 0.98, y0 + 1.04, 0.04, off=0.07)   # handle
        if sd['kind'] in ('restroom', 'office'):                 # teal room plaque beside the leaf
            K.seg_box(K.uid('LL_plq_'), M.get('sign'), K.along(a2, b2, w + 0.15), K.along(a2, b2, w + 0.4), y0 + 1.4, y0 + 1.65, 0.02, off=0.02)

    # ---------------- lights: troffers in rooms / open library area, strips in corridors (none in stacks_area or 002) ----------------
    if not noceil:
        ex = _unit(W1((1, 0)), W1((0, 0)))                       # plan +x, plan +y in world
        ey = _unit(W1((0, 1)), W1((0, 0)))
        quads = []
        stacks = Polygon(P(D['stacks_area'])).buffer(0)
        rooms = {k: Polygon(P(v)).buffer(0).intersection(env) for k, v in D['rooms'].items()}
        corr = unary_union([Polygon(P(p)).buffer(0) for p in D['stone'][:3]])
        keep_out = unary_union([sol.buffer(0.5), shaft.buffer(0.6)])

        def grid(region, sp=2.4):
            r = region.buffer(-0.7)
            if r.is_empty: return
            cx, cz = region.centroid.x, region.centroid.y
            n = int(30 / sp) + 2
            for i in range(-n, n + 1):
                for j in range(-n, n + 1):
                    x = cx + ex[0] * i * sp + ey[0] * j * sp; z = cz + ex[1] * i * sp + ey[1] * j * sp
                    if r.contains(Point(x, z)) and not keep_out.contains(Point(x, z)):
                        quads.append(((x, z), ey, 0.6, 1.2))
        for k, g in rooms.items():
            if k == '002': continue                              # Archives LED strips: ll_stacks
            grid(g)
        open_area = env.difference(stacks).difference(unary_union(list(rooms.values()))).difference(corr)
        for g in getattr(open_area, 'geoms', [open_area]):
            if g.geom_type == 'Polygon' and g.area > 6: grid(g, 2.7)
        for ln in D['corridor_lines']:
            a, b = P(ln); L = math.hypot(b[0] - a[0], b[1] - a[1])
            t = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
            n = max(1, round(L / 3.0))
            for k in range(n):
                p = K.along(a, b, L * (k + 0.5) / n)
                if not keep_out.contains(Point(p)): quads.append((p, t, 0.25, 1.2))
        _quads_down('LL_lights', m_light, quads, yc - 0.01)


def _unit(p, q):
    dx, dz = p[0] - q[0], p[1] - q[1]; L = math.hypot(dx, dz)
    return (dx / L, dz / L)


def _quads_down(name, mat, quads, y):
    """One mesh of downward-facing light panels: quads = [((cx,cz), long-axis unit, width, length)] (2 tris each)."""
    import bpy
    V, Fc = [], []
    for (cx, cz), t, w, l in quads:
        nx, nz = -t[1], t[0]
        pts = [(cx + t[0] * sl * l / 2 + nx * sw * w / 2, cz + t[1] * sl * l / 2 + nz * sw * w / 2) for sl, sw in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        bv = [(x, -z, y) for x, z in pts]
        e1 = (bv[1][0] - bv[0][0], bv[1][1] - bv[0][1]); e2 = (bv[2][0] - bv[0][0], bv[2][1] - bv[0][1])
        i = len(V); V += bv
        f = (i, i + 1, i + 2, i + 3)
        if e1[0] * e2[1] - e1[1] * e2[0] > 0: f = f[::-1]          # normal must point down (-Z blender)
        Fc.append(f)
    if not V: return
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], Fc); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    me.materials.append(mat)
    print(f'[ll_shell] light panels {len(quads)}')


def _text(name, mat, s, a, b, y, size, off=0.0):
    """kit.text keeping only the front faces of the glyphs (copied from zone_vc._text, accepted). Front = left normal of a->b."""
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
