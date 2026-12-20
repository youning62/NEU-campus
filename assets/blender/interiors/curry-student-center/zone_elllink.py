"""zone 'elllink' (prefix EL_), r4: Gallery 360, the indoor route from Curry's F1 (NEU First = user 2nd floor, north
side) to Ell Hall through Blackman Auditorium's west wing.

Brief: research/interiors/curry-student-center/zone-elllink.md (r4 delta); stacking.md section 6.
Every position comes from plan.json v4 via G:
  room('ell_link')        walk zone, flat at F1 4.3, ceiling link_ceiling 7.0
  room('gallery_display') display zone behind floor-to-ceiling glass (u 2.6-7.4), not walkable
  stair('link_drop')      game-only drop F1 -> ell_foyer at the Ell end (treads + STAIR_ = circulation, not built here)
  room('link_foot')       foot landing at ell_foyer 2.575 (WALK_ 0.3 m into Ell)
Finishes from the user's panorama ell-gallery360-512-2.jpg (reference only): dark speckled tile, white art walls on the
auditorium side, glass display wall with thin dark mullions, old cream wall with daylight windows and art behind it,
ribbed ceiling with track lights, one upholstered bench by the glass.
Spacings that no source measures (window / art / mullion / rib / track-head spacing) are EVEN by construction: see notes.
"""
import math
import bpy

WT = 0.2          # wall thickness (plan.json ell_link wall_t)
SLAB = 0.3        # floor slab thickness (visual)
CEIL_T = 0.1      # ceiling slab 7.0-7.1 (lead r4 fix 1: Blackman wing roof deck top is 7.2, avoid coplanar faces)
GLASS_T = 0.04    # display glass pane
MULL = 0.06       # mullion section
MULL_STEP = 1.5   # brief: thin mullions ~1.5 m apart
RIB_STEP = 1.2    # brief: ~1.2 m ceiling bays
RIB_W, RIB_D = 0.12, 0.18
TRACK_Y = 6.78    # track under the ribs
HEAD_STEP = 2.4   # track-light heads
# r4.1 fix 1 (coordinator): the old-wall windows sit behind lane A's 4 Blackman west-facade openings.
# Copied read-only from src/world/b/core/blackman-auditorium.js: footprint frame Q(u, v) (NW snapped onto Ell's south
# face, SW corner, VD 48), west-wing windows at Blackman v 8.5/12.5/16.5/20.5 ("wing windows" loop). The south end of the
# wall stays without windows (same file: blank brick per the Commons photo).
BM_ELL_E, BM_ELL_W = (117.8, -1.2), (76.6, 21.1)
BM_NW_RAW, BM_SW, BM_VD = (79.4, 19.6), (102.3, 61.8), 48.0
BM_WIN_V = (8.5, 12.5, 16.5, 20.5)
N_ART_S = 5       # art panels on the windowless south stretch of the old wall (even; positions NOT measured)
WIN_W, WIN_H = 1.2, 1.8
WIN_SILL = 0.75   # sill above the display floor (panorama: windows sit low, well under the vault)
ART_STEP = 3.9    # east-wall framed works, even
PORTAL_D = 0.5    # Curry portal depth v 57.1-57.6
BENCH = (0.5, 1.8, 0.45)   # depth (u), length (v), height


def join(objs, name):
    objs = [o for o in objs if o is not None]
    if not objs: return None
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = name
    return o


class Parts:
    """visible parts per material, joined into one object per material at the end (budget <= 60 visible objects)"""
    def __init__(self): self.d = {}
    def add(self, key, o): self.d.setdefault(key, []).append(o); return o
    def done(self):
        for k, objs in self.d.items(): join(objs, f'EL_{k}')


def vpoly(G, name, mat, ua, ub, pts_vy):
    """Vertical slab in the plane u = const: polygon pts [(v, y)] extruded from u=ua to u=ub (for arched window heads)."""
    import bmesh
    me = bpy.data.meshes.new(name); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    bm = bmesh.new()
    def vert(u, v, y):
        x, z = G.W(u, v); return bm.verts.new((x, -z, y))
    a = [vert(ua, v, y) for v, y in pts_vy]; b = [vert(ub, v, y) for v, y in pts_vy]
    bm.faces.new(a); bm.faces.new(b[::-1])
    n = len(pts_vy)
    for i in range(n):
        j = (i + 1) % n; bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    me.materials.append(mat)
    return o


def plaque_text(G, name, mat, text, u, v, y, facing, size):
    """G.utext with a coarse curve resolution and flat glyphs (the stock call costs ~3k tris for 11 letters)."""
    bpy.ops.object.text_add(location=(0, 0, 0))
    o = bpy.context.active_object
    o.data.body = text; o.data.size = size; o.data.extrude = 0.0
    o.data.resolution_u = 2; o.data.fill_mode = 'BOTH'
    o.data.align_x = 'CENTER'; o.data.align_y = 'BOTTOM'
    o.data.materials.append(mat)
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.active_object; o.name = name
    fx = facing[0] * G.TU[0] + facing[1] * G.NV[0]; fz = facing[0] * G.TU[1] + facing[1] * G.NV[1]
    x, z = G.W(u, v)
    o.rotation_euler = (math.pi / 2, 0, math.atan2(fx, fz)); o.location = (x, -z, y)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return o


def blackman_window_vs(G):
    """Curry plan v of the centres of lane A's Blackman west-facade windows (south -> north)."""
    (ex, ez), (wx, wz) = BM_ELL_E, BM_ELL_W
    tx, tz = wx - ex, wz - ez; t = ((BM_NW_RAW[0] - ex) * tx + (BM_NW_RAW[1] - ez) * tz) / (tx * tx + tz * tz)
    nw = (ex + tx * t, ez + tz * t)
    vs = []
    for bv in BM_WIN_V:
        f = bv / BM_VD
        vs.append(G.UV(nw[0] + (BM_SW[0] - nw[0]) * f, nw[1] + (BM_SW[1] - nw[1]) * f)[1])
    return sorted(vs)


def even(a, b, n):
    """n centres spread evenly over [a, b] (equal bays, half bays at the ends)"""
    return [a + (b - a) * (i + 0.5) / n for i in range(n)]


def build(bk, G, M):
    P = Parts(); ub = G.ubox
    F1, FOOT, CEIL = G.Y('F1'), G.Y('ell_foyer'), G.Y('link_ceiling')
    lu0, lu1, lv0, lv1 = G.room('ell_link')['rect']            # 7.4, 9.8, 57.1, 101.42
    du0, du1, dv0, dv1 = G.room('gallery_display')['rect']     # 2.6, 7.4, 58.0, 101.0
    fu0, fu1, fv0, fv1 = G.room('link_foot')['rect']           # 7.4, 9.8, 104.5, 105.45
    s = G.stair('link_drop'); sv0, sv1 = s['rect'][2], s['rect'][3]   # 101.42, 104.5
    assert abs(sv0 - lv1) < 1e-6 and abs(sv1 - fv0) < 1e-6, 'link_drop must sit between ell_link and link_foot'
    SOFFIT = 5.4      # brief: Ell south-face opening y 2.575-5.4 -> ceiling steps down at the foot
    um = (lu0 + lu1) / 2

    # ---------------- floors
    P.add('floor_dark', ub('EL_floor', M['floor_dark'], lu0, lu1, F1 - SLAB, F1, lv0, lv1))
    P.add('floor_dark', ub('EL_disp_floor', M['floor_dark'], du0 + WT, lu0 - GLASS_T, F1 - SLAB, F1, dv0, dv1))
    P.add('floor_dark', ub('EL_foot_floor', M['floor_dark'], fu0, fu1, FOOT - SLAB, FOOT, fv0, fv1))
    # WALK_: corridor at F1 in <= 12 m pieces; the first overlaps the shell's F1 WALK_ by 0.3 m
    a0 = lv0 - 0.3; n = math.ceil((lv1 - a0) / 12.0); L = (lv1 - a0) / n
    for i in range(n):
        ub(f'WALK_EL_link_{i}', None, lu0, lu1, F1 - 0.1, F1, a0 + i * L, a0 + (i + 1) * L)
    ub('WALK_EL_foot', None, fu0, fu1, FOOT - 0.1, FOOT, fv0, fv1 + 0.3)

    # ---------------- east wall (auditorium side, u 9.8-10.0): white art wall, full length, down to the foot level
    P.add('wall_paint', ub('EL_wall_e', M['wall_paint'], lu1, lu1 + WT, FOOT, CEIL, lv0, fv1))
    ub('COL_EL_wall_e', None, lu1, lu1 + WT, FOOT, CEIL, lv0, fv1)
    # west side: solid return between the portal and the display (v 57.1-58.0), and along the drop + foot (v 101.0-105.45)
    P.add('wall_paint', ub('EL_wall_w_s', M['wall_paint'], lu0 - WT, lu0, F1 - SLAB, CEIL, lv0, dv0))
    P.add('wall_paint', ub('EL_wall_w_n', M['wall_paint'], lu0 - WT, lu0, FOOT, CEIL, dv1, fv1))
    ub('COL_EL_wall_w', None, lu0 - WT, lu0, FOOT, CEIL, lv0, fv1)     # glass + solid returns, one obstacle line
    # display zone end walls (short solid returns to u 7.4) and the old wall on u 2.6 (pale cream, = Blackman west facade)
    P.add('wall_paint', ub('EL_disp_end_s', M['wall_paint'], du0, lu0 - WT, F1 - SLAB, CEIL, dv0 - 0.4, dv0))
    P.add('wall_paint', ub('EL_disp_end_n', M['wall_paint'], du0, lu0 - WT, F1 - SLAB, CEIL, dv1, dv1 + WT))
    P.add('wall_paint', ub('EL_oldwall', M['wall_paint'], du0, du0 + WT, F1 - SLAB, CEIL, dv0, dv1))

    # ---------------- floor-to-ceiling display glass on u 7.4 (v 58.0-101.0), thin dark mullions, lit base line
    gu0, gu1 = lu0 - GLASS_T, lu0
    P.add('glass', ub('EL_glass', M['glass'], gu0, gu1, F1, CEIL, dv0, dv1))
    P.add('dark_metal', ub('EL_glass_shoe', M['dark_metal'], gu0 - 0.02, gu1, F1, F1 + 0.06, dv0, dv1))
    P.add('dark_metal', ub('EL_glass_head', M['dark_metal'], gu0 - 0.02, gu1, CEIL - 0.08, CEIL, dv0, dv1))
    P.add('light', ub('EL_glass_baseglow', M['light'], gu0 - 0.08, gu0 - 0.02, F1, F1 + 0.025, dv0, dv1))   # panorama: lit line at the glass foot
    nm = max(1, round((dv1 - dv0) / MULL_STEP)); st = (dv1 - dv0) / nm
    for i in range(nm + 1):
        v = dv0 + i * st
        P.add('dark_metal', ub(f'EL_mull_{i}', M['dark_metal'], gu0 - 0.01, gu1 + 0.01, F1, CEIL,
                               max(dv0, v - MULL / 2), min(dv1, v + MULL / 2)))

    # ---------------- old wall: windows (light panel, segmental head, white muntins) and art panels between them
    wu = du0 + WT                                  # old-wall inner face
    wins = blackman_window_vs(G)                   # ~84.94 / 88.94 / 92.94 / 96.95
    assert all(dv0 + 1 < c < dv1 - 1 for c in wins)
    y0, y1 = F1 + WIN_SILL, F1 + WIN_SILL + WIN_H - 0.3
    for i, c in enumerate(wins):
        head = [(c + WIN_W / 2 * math.cos(math.pi * k / 6), y1 + 0.3 * math.sin(math.pi * k / 6)) for k in range(7)]
        pts = [(c - WIN_W / 2, y0), (c + WIN_W / 2, y0)] + head          # head runs from v+ to v- (CCW in v,y)
        P.add('light', vpoly(G, f'EL_win_{i}', M['light'], wu, wu + 0.02, pts))
        P.add('trim_white', vpoly(G, f'EL_win_surr_{i}', M['trim_white'], wu, wu + 0.015,
                                  [(c - WIN_W / 2 - 0.08, y0 - 0.08), (c + WIN_W / 2 + 0.08, y0 - 0.08)] +
                                  [(c + (WIN_W / 2 + 0.08) * math.cos(math.pi * k / 6), y1 + 0.38 * math.sin(math.pi * k / 6))
                                   for k in range(7)]))
        P.add('trim_white', ub(f'EL_win_mv_{i}', M['trim_white'], wu, wu + 0.04, y0, y1 + 0.3, c - 0.025, c + 0.025))
        for j, yy in enumerate((y0 + (y1 - y0) / 3, y0 + 2 * (y1 - y0) / 3)):
            P.add('trim_white', ub(f'EL_win_mh_{i}_{j}', M['trim_white'], wu, wu + 0.04, yy - 0.02, yy + 0.02,
                                   c - WIN_W / 2, c + WIN_W / 2))
    arts_w = [(wins[i] + wins[i + 1]) / 2 for i in range(len(wins) - 1)]          # one between each pair of windows
    arts_w += even(dv0 + 0.5, wins[0] - WIN_W / 2 - 1.0, N_ART_S)                   # windowless south stretch
    for i, c in enumerate(arts_w):
        P.add('wood', ub(f'EL_dart_fr_{i}', M['wood'], wu, wu + 0.04, F1 + 1.2, F1 + 2.2, c - 0.75, c + 0.75))
        P.add('screen', ub(f'EL_dart_{i}', M['screen'], wu + 0.04, wu + 0.05, F1 + 1.26, F1 + 2.14, c - 0.69, c + 0.69))

    # ---------------- east wall: framed works with picture lights (even spacing, sizes alternate)
    eu = lu1                                       # east wall inner face
    sizes = [(1.0, 1.3), (1.4, 1.0), (1.5, 1.8), (0.8, 1.0)]   # (width along v, height)
    arts = [v for v in [dv0 + 2.0 + i * ART_STEP for i in range(20)] if v < dv1 - 1.0]
    for i, c in enumerate(arts):
        w, h = sizes[i % len(sizes)]
        yc = F1 + 1.6
        fr, fill = ('dark_metal', 'screen') if i % 2 else ('wood', 'sign_bg')
        P.add(fr, ub(f'EL_eart_fr_{i}', M[fr], eu - 0.04, eu, yc - h / 2, yc + h / 2, c - w / 2, c + w / 2))
        P.add(fill, ub(f'EL_eart_{i}', M[fill], eu - 0.05, eu - 0.04, yc - h / 2 + 0.05, yc + h / 2 - 0.05,
                       c - w / 2 + 0.05, c + w / 2 - 0.05))
        P.add('light', ub(f'EL_eart_lamp_{i}', M['light'], eu - 0.16, eu, yc + h / 2 + 0.12, yc + h / 2 + 0.18,
                          c - 0.3, c + 0.3))

    # ---------------- ceiling: slab 7.0-7.2 over corridor + display + drop, ribbed (1.2 m bays), soffit down to 5.4 at the foot
    cv0, cv1 = lv0, fv0
    P.add('ceiling', ub('EL_ceil', M['ceiling'], du0, lu1 + WT, CEIL, CEIL + CEIL_T, cv0, cv1))
    nr = max(1, round((cv1 - dv0) / RIB_STEP)); rs = (cv1 - dv0) / nr
    for i in range(nr + 1):
        v = dv0 + i * rs
        P.add('ceiling', ub(f'EL_rib_t_{i}', M['ceiling'], du0 + WT, lu1, CEIL - RIB_D, CEIL,
                            max(cv0, v - RIB_W / 2), min(cv1, v + RIB_W / 2)))
    for k, u in enumerate([du0 + WT + RIB_STEP * j for j in range(1, 5)] + [um]):
        if u >= lu0 - 0.3 and u < lu0 + 0.3: continue    # the glass head is the rib on u 7.4
        P.add('ceiling', ub(f'EL_rib_l_{k}', M['ceiling'], u - RIB_W / 2, u + RIB_W / 2, CEIL - RIB_D, CEIL, dv0, cv1))
    P.add('ceiling', ub('EL_soffit', M['ceiling'], fu0, fu1, SOFFIT, CEIL, fv0, fv0 + 0.2))
    P.add('ceiling', ub('EL_foot_ceil', M['ceiling'], fu0, fu1, SOFFIT, SOFFIT + 0.2, fv0 + 0.2, fv1))
    P.add('light', ub('EL_foot_downlight', M['light'], um - 0.2, um + 0.2, SOFFIT - 0.02, SOFFIT, (fv0 + fv1) / 2 - 0.2, (fv0 + fv1) / 2 + 0.2))

    # ---------------- track lights: one track down the corridor, one over the display (aimed at the old wall)
    for name, u, a, b in (('cor', um, lv0 + 0.6, sv1 - 0.3), ('disp', du0 + WT + 2.0, dv0 + 0.4, dv1 - 0.4)):
        P.add('steel', ub(f'EL_track_{name}', M['steel'], u - 0.025, u + 0.025, TRACK_Y - 0.04, TRACK_Y, a, b))
        nh = max(1, round((b - a) / HEAD_STEP))
        for i, v in enumerate(even(a, b, nh)):
            P.add('steel', ub(f'EL_head_{name}_{i}', M['steel'], u - 0.05, u + 0.05, TRACK_Y - 0.2, TRACK_Y - 0.04, v - 0.07, v + 0.07))
            P.add('light', ub(f'EL_lens_{name}_{i}', M['light'], u - 0.04, u + 0.04, TRACK_Y - 0.22, TRACK_Y - 0.2, v - 0.05, v + 0.05))

    # ---------------- bench by the glass, middle of the corridor (panorama: one upholstered bench)
    bd, bl, bh = BENCH; bv = (lv0 + lv1) / 2
    P.add('wood', ub('EL_bench', M['wood'], lu0 + 0.05, lu0 + 0.05 + bd, F1 + 0.1, F1 + bh, bv - bl / 2, bv + bl / 2))
    P.add('chair', ub('EL_bench_base', M['chair'], lu0 + 0.1, lu0 + bd, F1, F1 + 0.1, bv - bl / 2 + 0.05, bv + bl / 2 - 0.05))
    ub('COL_EL_bench', None, lu0 + 0.05, lu0 + 0.05 + bd, F1, F1 + bh, bv - bl / 2, bv + bl / 2)

    # ---------------- Curry portal: dark steel frame lining the party-wall opening (u 7.4-9.8, y 4.3-7.0)
    pv0, pv1 = lv0, lv0 + PORTAL_D
    P.add('dark_metal', ub('EL_portal_jw', M['dark_metal'], lu0, lu0 + 0.08, F1, CEIL, pv0, pv1))
    P.add('dark_metal', ub('EL_portal_je', M['dark_metal'], lu1 - 0.08, lu1, F1, CEIL, pv0, pv1))
    P.add('dark_metal', ub('EL_portal_head', M['dark_metal'], lu0, lu1, CEIL - 0.1, CEIL, pv0, pv1))
    # "Gallery 360" plaque on the east wall just past the portal (exact position NOT FOUND: kept small)
    P.add('dark_metal', plaque_text(G, 'EL_plaque', M['dark_metal'], 'Gallery 360', lu1 - 0.005, pv1 + 0.9, F1 + 1.55, (-1, 0), 0.16))

    P.done()
