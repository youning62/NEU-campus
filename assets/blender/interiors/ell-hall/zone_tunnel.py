"""Ell Hall r3 zone TUNNEL. Owner: tunnel specialist. Brief: research/interiors/ell-hall/zone-tunnel.md; notes (positions,
methods, confidence, requests): research/interiors/ell-hall/tunnel-r3-notes.md.

The NU tunnel corridor from Curry's CSC portal (seam = the portal frame's north face, V_PORTAL = PLAN tunnel_r3.portal_v,
Curry v 63.05 since r6.7 (r6.2-r6.6 68.5, r3 66), parametric) north along Blackman's west face to the Ell Ground Floor junction:
- the portal throat (dark entrance mat, west nib u 3.10, east nib face u 5.57) and one grey double door at the door line
  VP + 2.14 .. 2.29 (head y 2.18, hinges 2.16 apart), 1.08 m leaves held open toward Curry flat on the post lines
  (r6.4: photos 27 / 26 / 8, review-r6.3; r6.5: photo 27 re-solve f 797, curry-student-center/review-o-r2.md #5 / #7 / #8;
  r6.6: h27 1.51, curry-student-center/review-r6.5.md H5 / H6 / H9);
- bookstore glass face on the east side (frameless glass + aluminium posts), an open store entrance with a shallow display
  nook (collider at the backdrop u 7.5), shallow display (<= 1.5 m) behind the glass (U22-U26);
- west wall from the outside walk (plan.json tunnel_r3.openings, SV): steel-stair window, red "EL -> Ell Hall" panel + bin,
  EXIT glazed door, windows + radiators, the recessed "Ell Hall" exterior glazed double door (transom letters, grate mat);
  inside Ell: the CMU pier at Ell's south wall, keypad door, stanchion, red "<- CSC" panel (U22, U23);
- ceiling 2.7 with 2x4 tile grid + linear LEDs, white cross soffits, a red beam along the store bulkhead (U24-U26);
  inside Ell the ceiling is 2.40 (<= ground_ceiling_max 2.45, under the foyer / r2 corridors);
- the junction (Ell frame): the red "BLACKMAN AUDITORIUM <- ->" end wall with the campus map and the oak door (U23) =
  the Ground corridor's north wall facing the tunnel.
r6.8 (curry-student-center/r6.8-brief.md §4 E1/E4/E5, notes research/interiors/ell-hall/r6.8-notes.md): this zone is modelled
at the model-local floor F = 0.15 (plan.json levels.sunk_local_floor; every literal height here is local to it) and moved
as a whole by levels.ground - 0.15 = -2.29 at export (ell-hall.py SUNK): world floor -2.14. STORE_OPEN is absolute 71.90-73.90.
r7.0 (curry-student-center/r7.0-brief.md §2 / §4 E1 / E2 / E4): levels.ground = levels.tunnel = -0.85 (= Curry L1, main's grade);
the export translate is -1.00 (world floor -0.85, ceiling CT 2.7 local = world 1.70). Seam: Curry L1 = tunnel = -0.85 at V_P, no
step. West wall: window sills F + SILL 1.10 = world 0.25 (0.25 above the Blackman west walk 0.00), door thresholds = F.
STORE_OPEN 71.90-73.90 stays as built. RE-SOURCE (r7.0-brief §5, no Google / Street View): the west-wall openings in
plan.json tunnel_r3.openings (steel-stair window, EXIT, window_a + WINDOW_A_SPLIT, "Ell Hall" door) and the STORE_OPEN anchor
(the SV steel-stair window) came from Street View; they stay until re-sourced from owner photos / Mapillary / BPDA, and nothing
new is built on them.
Frames: CURRY plan (u ENE, v NNW; G.cbox / G.ccol / G.cwalk) south of the Ground corridor; the junction end wall in the
Ell plan along the Ground corridor axis (helpers below, shared with zone_ground.py).
Object names: TUN_* (visible), COL_TUN_*, WALK_TUN_*.

This module also holds the small kit both r3 zones use (zone_ground imports it): flat lettering, wall plates (rings, arrows, panels), and the Ground corridor frame
(axis from OSM, width from the U29 solve). Every dimension that is not in plan.json is a constant with `# src:`.
Materials: materials.py only (r3 integration I-11 merged the former tn_/gr_ local keys there).
"""
import math, pathlib, sys

HERE = pathlib.Path(__file__).resolve().parent
if str(HERE) not in sys.path: sys.path.insert(0, str(HERE))

# ------------------------------------------------------------------ levels (plan.json levels, user 2026-12-22)
# F (floor) = LV['tunnel'] = LV['ground'] = 0.15 MODEL-LOCAL (r6.8: ell-hall.py builds this zone with LV ground/tunnel =
# sunk_local_floor 0.15 and moves it by ground - 0.15: r7.0 -1.00 -> world -0.85; r6.8 -2.29 -> -2.14); CT = LV['tunnel_ceiling'] 2.7; CI = ceiling inside Ell <= 2.45
CI = 2.40              # src: plan.json ground_ceiling_max 2.45 minus a 0.05 margin; U28/U29 solve: ceiling ~2.3-2.45 (notes)

# ------------------------------------------------------------------ tunnel band (Curry frame)
U_W = 2.70             # src: plan.json tunnel_r3.band_u (west inner face); U22 solve 2.5-2.7 (notes T2)
U_G = 6.00             # src: plan.json tunnel_r3.band_u (store glass line)
U_BACK = 7.50          # src: r3-brief section 5 (display backdrop at u ~7.5, shallow display <= 1.5 m)
WALL_T = 0.25          # west wall shell (inner face U_W; back face 2.45 stays 0.15 inside Blackman's face 2.30->2.05)
# r6.4 E4 (curry-student-center/review-r6.3.md section 2/3): the throat is a plain passage on a dark entrance mat from the
# portal frame (VP) to ONE held-open double door at the door line; its leaves swing south (toward Curry), flat on the side faces.
DOOR_V = (2.14, 2.29)  # src: review-r6.5 H9 -- door line VP + 2.14 (r-h-vp-research.md: threshold VP + 1.419 h at h27 1.51)
                       # -> VP + 2.14 .. + 2.29 = 70.64-70.79 at VP 68.5 (65.19-65.34 at r6.7 VP 63.05), frame 0.15 deep. M. r6.5 was (2.30, 2.45), from:
                       # review-o-r2 #7 -- VP-relative door frame (VP + 2.30 .. + 2.45 = 70.80-70.95, frame 0.15 deep):
                       # photo 27 re-solve (f 797, o-r2-photo27-research.md) threshold VP + 1.419 h = VP + 2.24 (2.13-2.47
                       # over h 1.50-1.74) +- 0.17; the steel-stair window (SV 71.8, its south end cut by the door frame)
                       # and photo 26 (camera north of the door line, no doors in view) are upper bounds only. M
                       # Was (3.05, 3.20) from the refuted f 1267 solve (r6.4, review-r6.3 section 2).
DOOR_HEAD_Y = 2.18     # src: review-r6.5 H5 -- tunnel door head 1.345 h27 = 2.03 above the floor (6'8", r-h-vp-research.md
                       # cue 3, 1.99-2.08) -> y 2.18. M. Was 2.33 (photo 27 ~2.18 m above floor / U27 fit, review-r6.3 E4.2).
THROAT_W = 3.10        # src: review-o-r2 #5 -- photo 27 re-solve west jamb face 3.09 +- 0.03 (scale-limited 3.07-3.13),
                       # 3.10 mid-bracket, Curry and Ell alike -> west nib / jamb face from VP to the door line. M
                       # Was 3.16 (U27 fit .agent/ell-r63/u27fit.py, retired with the f 1267 solve).
THROAT_E = 5.57        # src: review-r6.5 H6 -- east jamb face u 5.57 at h27 1.51 (opening 2.47 = 3.10 .. 5.57; 6.0 would
                       # need h >= 1.73, excluded). The throat gets an east nib u 5.57 .. U_G 6.0 (mirror of the west nib);
                       # the plan.json band (OSM, u 2.7-6.0) and the east wall north of the door line stay at U_G 6.0. M
                       # Was 6.00 (r6.5: photo 8 flush wall + U27 floor points 5.73-5.95, superseded by R-h).
DOOR_POST = 0.155      # src: review-r6.5 H5 / H9 -- posts u 3.10-3.255 / 5.415-5.57: hinge-to-hinge 2.16 (r-h-vp-research.md
                       # cue 2, 1.432 h27 = 2.16 ~ 7'0" pair, 2.12-2.21). M
HINGE_W, HINGE_E = THROAT_W + DOOR_POST, THROAT_E - DOOR_POST   # 3.255 / 5.415 (inner post faces = leaf hinges)
LEAF_L = 1.08          # src: review-r6.5 H9 -- half of the 2.16 pair (1.01 measured at h27 1.51); free edges VP + 1.06
                       # (photo 8, camera VP + 2.0 looking south: leaves >= 58 deg off-axis, out of its view). M
                       # r6.5 was 1.10, src: review-o-r2 #8 -- photo 27 re-solve leaf 0.67 h = 1.06 (1.00-1.17) -> 1.10, free edges at
                       # VP + 1.20 (out of photo 8's view: its camera at VP + 1.32 h stands beside / behind them). Both
                       # leaves flat on the side faces: the west leaf's 9 deg is not modelled; east leaf flat = L (#9
                       # rejected, its 20 deg needs a recess no photo shows). M. Was 1.40 (r6.4, f 1267 solve).
LEAF_T = 0.05          # door leaf thickness (L)
STORE_OPEN = (71.90, 73.90)   # RE-SOURCE (r7.0-brief §5: SV anchor; kept as built, nothing new on it). src: r6.8-brief §1 / §4 E4 -- ABSOLUTE Curry v (was VP-relative 3.40-5.40 in r6.4-r6.7): the
                              # bookstore SIDE door (user r6.8 fact 1) of photo 26, anchored to the steel-stair window it
                              # faces (SV 71.8-72.9, plan.json tunnel_r3.openings), the r6.4 derivation "VP + 3.40 .. 5.40 at
                              # VP 68.5 = 71.90-73.90" written absolute. Width ~2 m from U26 (r3). nook_pierS / COL nook_S (the
                              # plain east wall) run from the door line d1 to 71.90. L-M
SILL, HEAD = 1.10, 2.35       # src: U25/U26 (window sills above the radiator cabinets, heads just under the soffit) M
                              # SILL is ABOVE F (r7.0 E4: world sill F + 1.10 = 0.25); HEAD is model-local (world 1.35)
                              # r7.0 E4 (r7.0-brief §2 / §4 E4): sill F + 1.10 = world 0.25 (r6.8 built it at local 1.10 =
                              # world -1.19; its comment's -1.04 was F + 1.10)
DOOR_H = 2.25                 # src: U24/U25 glazed doors, heads ~2.25 (transom above) M
# r6.8 E5 (r6.8-brief §4 E5 / §9 Q3, the user: "the steps are all OUTSIDE ... the door is at the same height as the tunnel"):
# the EXIT and "Ell Hall" west doors have their glass / mullions / grate mat from F, i.e. the threshold is the tunnel floor
# (world -2.14), no step or ramp inside. The 4-riser areaways outside are lane A's (request #47(d)). r7.0 E4: thresholds = F =
# world -0.85, the steps outside are lane A's (r7.0-brief §2, B-0002 (c)).
V_ELL = 105.45                # src: georef C_ELL_SOUTH_V (Ell's south face)
# west-wall openings: plan.json tunnel_r3.openings (SV, M/S) + infill windows on the U24-U26 rhythm (L)
EXTRA_WINDOWS = [(82.75, 83.85), (100.45, 101.55)]   # src: L -- under the SV upper-storey windows v 83.3 / 101.0
                                                      # (plan.json upper_windows_v_FYI); U25 shows one window between
                                                      # EXIT and window_a, U24 one north of the "Ell Hall" door
WINDOW_A_SPLIT = 0.30                                 # src: SV window_a 88.4-92.5 is 4.1 m: two units + mullion (U24) M
RADIATORS = [(71.65, 73.05), (75.4, 76.4), (79.6, 80.6), (82.6, 84.0), (85.6, 86.6), (88.5, 90.2), (90.7, 92.4),
             (100.4, 101.6)]   # src: U25 (cabinets below every window + 2 between EXIT and window_a), U26, U24 R
                               # r6.4 moved radiator 0 to 71.75 (out of the r6.4 door frame 71.55-71.70); r6.5: the door
                               # line is at 70.80-70.95 (review-o-r2 #7), so radiator 0 is back at its U25 value 71.65
                               # (0.70 north of DOOR_V[1], under the steel-stair window 71.8-72.9)
EL_PANEL = (73.30, 74.90)      # src: U26 (red "EL -> Ell Hall" panel just north of the steel-stair window) L-M
BIN_V = (74.95, 75.45)         # src: U26 (white recycling bin in front of the panel's north edge) R
SOFFITS = [75.9, 84.6, 93.2, 101.6]             # src: U24-U26 (4 white cross soffits seen between portal and Ell, ~8.6 m
                                                 # apart) R. r6.4: soffit 0 (VP + 1.6, "throat header") DROPPED -- no source
                                                 # in the photo-27 reading; the white band there is the door head at DOOR_V
SOFFIT_W, SOFFIT_Y = 0.60, 2.42                  # src: U25 (soffit ~2 tiles deep... drop ~0.3) R
BEAM_U = (5.00, 5.30)          # src: U24-U26 red beam along the store bulkhead R
BULK_U = 5.30                  # store bulkhead u 5.30..U_G, bottom 2.38 (U24/U25 white box above the glass) R
LED_U = (3.80, 3.95)           # src: U26/U22 (LED line left of centre, i.e. west of the axis) R
LED_L, LED_P = 1.20, 2.44      # src: U22 (1.2 m lights on the 2x4 ft grid, every second tile row) R
TILE = 0.6096                  # 2 ft
# inside Ell (Curry v 105.45 .. junction)
PIER = (104.90, 106.40, 3.00)  # src: U23 (CMU wall face nearly in the plane of the keypad door / CSC panel: all three are seen
                               # from beside it) -> 0.3 m proud. U22 suggested ~1.2 m (far, small, h-dependent); U23 wins L
KEYPAD_DOOR = (106.60, 107.50) # src: U22/U23 (white keypad door between pier and CSC panel) L
CSC_PANEL = (107.85, 110.05)   # src: U22/U23 (red panel ~2.2 m wide right of the keypad door, up to the ceiling) L
STANCHION_V = (107.25, 108.35) # src: U23 (2 black posts with a belt in front of the panel's south half) R
POST_W = 0.05                  # aluminium post / channel (U22)
GLASS_POST_P = 1.85            # src: U22/U24 (post spacing of the frameless glass ~1.8-1.9 m) R

# ------------------------------------------------------------------ Ground corridor frame (Ell plan), shared with ground
AX_U0, AX_V0, AX_U1, AX_V1 = 4.1, 13.97, 45.7, 14.63   # src: OSM footway layer -1 (r3-brief 3.2) S
GW = 3.40              # src: U29 solve: walls at -1.30 h / +1.38 h (h 1.45 from the 2.13 m EE door) -> 3.9 m incl. the
                       # door recess; U28 lockers face to the south wall 2.04 h; ceiling ~6 x 2 ft tiles -> 3.4 +- 0.3 M
GN = GW / 2
WALL_GT = 0.20         # partition (plan.json walls.partition)
U_END_E = 46.04        # Ell east face inner (46.44 - 0.4) (plan.json walls.exterior_inner_offset) S
U_END_W = 0.40         # Ell west face inner S
U_FRAME_W = 3.40       # src: U21 (grey door frame where the tunnel junction meets the west vestibule) / U23 (white
                       # door frame left of the end wall) M -- = the tunnel's west wall line inside Ell (u ~3.6)

def vax(u):
    """Ell plan v of the Ground corridor axis at Ell u"""
    return AX_V0 + (u - AX_U0) * (AX_V1 - AX_V0) / (AX_U1 - AX_U0)


# ------------------------------------------------------------------ materials
# r3 integration I-11: the former LOCAL_MATS (tn_glass, tn_grey, gr_blue_paint, gr_teal_steel) are merged into
# materials.py as store_glass, grey, blue_paint, teal_steel (sources kept there). No local materials here.


# ------------------------------------------------------------------ kit (frame-agnostic: f(a, b) -> world (x, z))
class Kit:
    def __init__(self, bk, G, prefix):
        self.bk, self.G, self.p = bk, G, prefix
        self.tris = 0

    def nm(self, name):
        for pre in ('COL_', 'WALK_'):
            if name.startswith(pre): return name if name.startswith(pre + self.p) else pre + self.p + name[len(pre):]
        return name if name.startswith(self.p) else self.p + name

    # visible prism on 4 corners of a frame rectangle (exact under any frame map, 12 tris)
    def qbox(self, name, mat, f, a0, a1, b0, b1, y0, y1):
        self.tris += 12
        return self.bk.prism(self.nm(name), mat, [f(a0, b0), f(a1, b0), f(a1, b1), f(a0, b1)], y0, y1)

    def _rbox(self, name, f, a0, a1, b0, b1, y0, y1):
        """rotated (oriented) box from a frame rectangle -- for helpers (glb.js reads their oriented bbox)"""
        am, bm = (a0 + a1) / 2, (b0 + b1) / 2
        xa0, za0 = f(a0, bm); xa1, za1 = f(a1, bm); xb0, zb0 = f(am, b0); xb1, zb1 = f(am, b1)
        la, lb = math.hypot(xa1 - xa0, za1 - za0), math.hypot(xb1 - xb0, zb1 - zb0)
        cx, cz = f(am, bm)
        r = -math.atan2(za1 - za0, xa1 - xa0)
        if a1 < a0: r += math.pi
        return self.bk.box(name, None, cx - la / 2, cx + la / 2, y0, y1, cz - lb / 2, cz + lb / 2, rot_y=r)

    def col(self, name, f, a0, a1, b0, b1, y0, y1):
        return self._rbox(self.nm('COL_' + name), f, min(a0, a1), max(a0, a1), min(b0, b1), max(b0, b1), y0, y1)

    def walk(self, name, f, a0, a1, b0, b1, y):
        return self._rbox(self.nm('WALK_' + name), f, min(a0, a1), max(a0, a1), min(b0, b1), max(b0, b1), y - 0.1, y)

    # wall-plane basis: point (a, b) on a wall whose face normal is side * d f/db ; local x = viewer's right
    def basis(self, f, a, b, side):
        x0, z0 = f(a, b); x1, z1 = f(a, b + 1.0)
        nx, nz = (x1 - x0) * side, (z1 - z0) * side; n = math.hypot(nx, nz); nx, nz = nx / n, nz / n
        return (x0, z0), (nz, -nx), (nx, nz)

    def plate(self, name, mat, f, a, b, side, polys, y=0.0, off=0.004):
        """flat polygons (local x right / y up, metres) on a wall plane at (a, b), `off` in front of it"""
        import bpy, bmesh
        (x0, z0), (rx, rz), (nx, nz) = self.basis(f, a, b, side)
        me = bpy.data.meshes.new(self.nm(name)); o = bpy.data.objects.new(self.nm(name), me); bpy.context.collection.objects.link(o)
        bm = bmesh.new()
        for poly in polys:
            vs = [bm.verts.new((x0 + rx * lx + nx * off, -(z0 + rz * lx + nz * off), y + ly)) for lx, ly in poly]
            bm.faces.new(vs); self.tris += len(poly) - 2
        bm.to_mesh(me); bm.free()
        if mat is not None: me.materials.append(mat)
        return o

    @staticmethod
    def ring(cx, cy, r0, r1, n=24):
        """annulus as n quads"""
        out = []
        for k in range(n):
            t0, t1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
            out.append([(cx + r1 * math.cos(t0), cy + r1 * math.sin(t0)), (cx + r1 * math.cos(t1), cy + r1 * math.sin(t1)),
                        (cx + r0 * math.cos(t1), cy + r0 * math.sin(t1)), (cx + r0 * math.cos(t0), cy + r0 * math.sin(t0))])
        return out

    @staticmethod
    def disc(cx, cy, r, n=20):
        return [[(cx + r * math.cos(2 * math.pi * k / n), cy + r * math.sin(2 * math.pi * k / n)) for k in range(n)]]

    @staticmethod
    def arrow(cx, cy, L, t, d=1, head=None):
        """horizontal arrow centred at (cx, cy), length L, stroke t, pointing right (d=+1) or left (d=-1)"""
        hl = head or 2.2 * t
        x0, x1 = cx - d * L / 2, cx + d * L / 2
        xs = x1 - d * hl
        return [[(x0, cy - t / 2), (xs, cy - t / 2), (xs, cy + t / 2), (x0, cy + t / 2)][::d],
                [(xs, cy - hl * 0.75), (x1, cy), (xs, cy + hl * 0.75)][::d]]

    @staticmethod
    def rect(x0, x1, y0, y1):
        return [[(x0, y0), (x1, y0), (x1, y1), (x0, y1)]]

    def text(self, name, mat, s, f, a, b, side, y, size, align='CENTER', res=2):
        """flat lettering (no extrusion, coarse curves; r6 Curry pattern) on a wall plane, baseline at height y"""
        import bpy
        (x0, z0), (rx, rz), (nx, nz) = self.basis(f, a, b, side)
        bpy.ops.object.text_add(location=(0, 0, 0))
        o = bpy.context.active_object
        o.data.body = s; o.data.size = size; o.data.extrude = 0.0; o.data.resolution_u = res
        o.data.align_x = align; o.data.align_y = 'BOTTOM'
        if mat is not None: o.data.materials.append(mat)
        bpy.ops.object.convert(target='MESH')
        o = bpy.context.active_object; o.name = self.nm(name)
        o.rotation_euler = (math.pi / 2, 0, math.atan2(nx, nz)); o.location = (x0 + nx * 0.006, -(z0 + nz * 0.006), y)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        self.tris += sum(len(p.vertices) - 2 for p in o.data.polygons)
        return o

    def join(self, objs, name):
        import bpy
        objs = [o for o in objs if o is not None]
        if len(objs) < 2: return objs[0] if objs else None
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = self.nm(name)
        return o


def _strip_ceilings(prefix):
    """test only (TG_NOCEIL=1): drop ceiling-level parts for top-down plan shots"""
    import os, bpy
    if not os.environ.get('TG_NOCEIL'): return
    keys = ('ceil', 'tbar', 'soffit', 'beam', 'led_', 'bulkhead', 'header', 'head', 'throat_header', 'vest_light')
    for o in [o for o in bpy.data.objects if o.name.startswith(prefix) and any(k in o.name for k in keys)]:
        bpy.data.objects.remove(o, do_unlink=True)


def ground_frame(G):
    """f(a = Ell u, b = offset n from the Ground corridor axis, + = south) -> world (x, z)"""
    return lambda a, b: G.T(a, vax(a) + b)

def curry_frame(G):
    """f(a = Curry v, b = Curry u) -> world (x, z)"""
    return lambda a, b: G.CW(b, a)

def v_north_end(G):
    """Curry v where the tunnel meets the Ground corridor's south wall face (Ell v = vax + GN), at the band centre"""
    u_e = G.ell_from_curry((U_W + U_G) / 2, 110.0)[0]
    return G.curry_from_ell(u_e, vax(u_e) + GN)[1]


# ------------------------------------------------------------------ build
def build(bk, G, M):
    import bpy
    # r3 I-11: all materials come from materials.py (no local keys)
    K = Kit(bk, G, 'TUN_')
    F = G.level('tunnel'); CT = G.level('tunnel_ceiling')
    VP = G.PLAN['tunnel_r3']['portal_v']                    # V_PORTAL (Curry lead confirms; keep parametric)
    # r6.7 (curry-student-center/r6.7-brief.md §2 / §4 E1, notes research/interiors/ell-hall/r6.7-tunnel-notes.md): VP
    # 68.5 -> 63.05 (entry group rigid shift -5.45). Everything VP-relative follows (throat, door line 65.19-65.34, store
    # opening 66.45-68.45, nook pier, carpet, LEDs, T-bars, bulkhead, display start). KEPT ABSOLUTE: the SV west-wall
    # openings (plan.json tunnel_r3.openings), EXTRA_WINDOWS, EL_PANEL, BIN_V, RADIATORS (radiator 0 71.65), SOFFITS,
    # mannequins / slatwall: photo 26 / 27 relations to them are broken until R-SV (brief §6). Do not "fix" here.
    OP = {o['id']: o for o in G.PLAN['tunnel_r3']['openings']}
    VN = v_north_end(G)                                       # tunnel's north end (Ground corridor south face)
    fc = curry_frame(G)

    def cb(name, mat, u0, u1, v0, v1, y0, y1):               # visible Curry-frame box (a = v, b = u)
        return K.qbox(name, mat, fc, v0, v1, u0, u1, y0, y1)

    def ccol(name, u0, u1, v0, v1, y0=0.0, y1=None):
        return K.col(name, fc, v0, v1, u0, u1, y0, CT if y1 is None else y1)

    def ceil_at(v):
        return CT if v < V_ELL + 0.15 else CI

    # ---------------- floor + carpet inserts (U22-U26: dark plank carpet, red + light-grey plank inserts)
    cb('floor', M['tunnel_carpet'], U_W, U_G, VP + DOOR_V[0], VN + 0.02, F - 0.03, F)   # r6.4: carpet from the door line
                                                                                         # (south of it: throat_mat)
    K.walk('main', fc, VP - 0.05, VN + 0.35, U_W, U_G, F)              # 0.35 into the Ground corridor walkable
    v = VP + DOOR_V[1] + 0.3; k = 0   # r6.4: first insert north of the door line (was VP + 2.2, now on the mat)
    while v < VN - 1.5:          # src: U22/U25/U26 -- red 1x0.25 m planks near the centre line, grey planks off it R
        uc = 4.25 if k % 2 == 0 else 4.55
        cb(f'ins_red_{k}', M['red_paint'], uc - 0.125, uc + 0.125, v, v + (1.0 if k % 3 else 1.6), F, F + 0.004)
        ug = 3.35 if k % 2 == 0 else 5.25
        cb(f'ins_grey_{k}', M['grey'], ug - 0.125, ug + 0.125, v + 1.3, v + 2.3, F, F + 0.004)
        v += 3.05; k += 1

    # ---------------- west wall with the openings (Curry u U_W - WALL_T .. U_W)
    win = [(OP['steel_stair_window']['v'][0], OP['steel_stair_window']['v'][1])]
    a0, a1 = OP['window_a']['v']; mid = (a0 + a1) / 2
    win += [(a0, mid - WINDOW_A_SPLIT / 2), (mid + WINDOW_A_SPLIT / 2, a1)] + EXTRA_WINDOWS
    ex0, ex1 = OP['exit_door']['v']; ed0, ed1 = OP['ell_hall_door']['v']
    holes = sorted([(a, b, 'win') for a, b in win] + [(ex0, ex1, 'exit'), (ed0, ed1, 'ellhall')])
    uw0 = U_W - WALL_T
    cur = VP + 0.02                                            # no visible face at v <= V_PORTAL (Curry's frame)
    for i, (h0, h1, kind) in enumerate(holes):
        cb(f'wallW_{i}', M['plaster'], uw0, U_W, cur, h0, F - 0.03, ceil_at(cur) + 0.01)
        top = HEAD if kind == 'win' else DOOR_H
        if kind == 'ellhall': top = 2.62                      # door + transom (U24)
        SY = F + SILL                                         # r7.0 E4: sill F + 1.10 (world 0.25); r3-r6.8 used SILL as a
                                                              # model-local height (1.10 = F + 0.95)
        cb(f'wallW_{i}_head', M['plaster'], uw0, U_W, h0, h1, top, CT + 0.01)
        if kind == 'win':
            cb(f'wallW_{i}_sill', M['plaster'], uw0, U_W, h0, h1, F - 0.03, SY)
            cb(f'win_{i}_ledge', M['plaster'], U_W - 0.05, U_W + 0.10, h0 - 0.05, h1 + 0.05, SY - 0.04, SY)
            cb(f'win_{i}_glass', M['store_glass'], 2.50, 2.52, h0, h1, SY, top)
            for j, (q0, q1) in enumerate(((h0, h0 + POST_W), (h1 - POST_W, h1))):
                cb(f'win_{i}_jamb{j}', M['grey'], 2.47, 2.56, q0, q1, SY, top)
            cb(f'win_{i}_rail', M['grey'], 2.47, 2.56, h0, h1, (SY + top) / 2 + 0.15, (SY + top) / 2 + 0.2)
        cur = h1
    cb('wallW_end', M['plaster'], uw0, U_W, cur, VN + 0.02, F - 0.03, CT + 0.01)
    ccol('wallW', uw0 - 0.1, U_W, VP, VN + 0.3)                       # continuous: exterior doors are not walkable

    # EXIT glazed double door + sidelight (U25), red non-emissive EXIT letters on a white sign box
    for j, (q0, q1) in enumerate(((ex0, ex0 + 0.06), (ex0 + 0.34, ex0 + 0.40), ((ex0 + 0.40 + ex1) / 2 - 0.02, (ex0 + 0.40 + ex1) / 2 + 0.02), (ex1 - 0.06, ex1))):
        cb(f'exit_stile{j}', M['grey'], 2.46, 2.58, q0, q1, F, DOOR_H)
    cb('exit_head', M['grey'], 2.46, 2.58, ex0, ex1, DOOR_H - 0.06, DOOR_H)
    cb('exit_glass', M['store_glass'], 2.51, 2.53, ex0, ex1, F, DOOR_H)
    cb('exit_bar', M['grey'], 2.58, 2.64, ex0 + 0.42, ex1 - 0.08, 1.0, 1.05)
    cb('exit_sign', M['ceiling'], U_W, U_W + 0.08, (ex0 + ex1) / 2 - 0.17, (ex0 + ex1) / 2 + 0.17, DOOR_H + 0.08, DOOR_H + 0.28)
    K.text('exit_txt', M['red_paint'], 'EXIT', fc, (ex0 + ex1) / 2, U_W + 0.08, +1, DOOR_H + 0.12, 0.12)

    # "Ell Hall" exterior door (U24): recessed 0.25 (glass at u 2.5), sidelights + pair, transom letters, grate mat
    sl = 0.62
    for j, q in enumerate((ed0, ed0 + sl, (ed0 + ed1) / 2, ed1 - sl, ed1)):
        cb(f'ell_mull{j}', M['grey'], 2.46, 2.58, q - 0.03, q + 0.03, F, 2.62)
    cb('ell_head', M['grey'], 2.46, 2.58, ed0, ed1, DOOR_H - 0.04, DOOR_H + 0.04)
    cb('ell_glass', M['store_glass'], 2.51, 2.53, ed0, ed1, F, 2.62)
    for j, (q0, q1) in enumerate(((ed0 + sl + 0.08, (ed0 + ed1) / 2 - 0.1), ((ed0 + ed1) / 2 + 0.1, ed1 - sl - 0.08))):
        cb(f'ell_pull{j}', M['grey'], 2.58, 2.62, q0, q1, 0.98, 1.02)
    # letters on the transom read from outside: seen mirrored from the tunnel (double-sided material), as in U24
    K.text('ell_txt', M['red_paint'], 'Ell Hall', fc, (ed0 + ed1) / 2, 2.50, -1, DOOR_H + 0.08, 0.22)
    cb('ell_mat', M['dark_marble'], U_W - 0.25, U_W + 1.20, ed0, ed1, F - 0.01, F + 0.006)
    cb('ell_mat_floor', M['dark_marble'], 2.45, U_W, ed0, ed1, F - 0.03, F + 0.006)

    # radiator cabinets (white, dark grille top) U24-U26
    for i, (r0, r1) in enumerate(RADIATORS):
        cb(f'rad_{i}', M['ceiling'], U_W, U_W + 0.20, r0, r1, F, F + 0.68)
        cb(f'rad_{i}_grille', M['grey'], U_W + 0.02, U_W + 0.18, r0 + 0.05, r1 - 0.05, F + 0.68, F + 0.69)
        ccol(f'rad_{i}', U_W, U_W + 0.20, r0, r1, 0.0, F + 0.7)

    # red "EL -> Ell Hall" panel (U26) + recycling bin
    p0, p1 = EL_PANEL; pc = (p0 + p1) / 2; pw = p1 - p0
    cb('el_panel', M['red_paint'], U_W, U_W + 0.02, p0, p1, F + 0.0, CT - 0.02)
    K.plate('el_ring', M['ceiling'], fc, pc, U_W + 0.02, +1, Kit.ring(0.0, 1.55, 0.36, 0.40), y=0)
    K.text('el_txt', M['ceiling'], 'EL', fc, pc - 0.02, U_W + 0.02, +1, 1.43, 0.26)
    K.plate('el_arrow', M['ceiling'], fc, pc, U_W + 0.02, +1, Kit.arrow(0.52, 1.55, 0.22, 0.035, d=+1), y=0)
    K.text('el_sub', M['ceiling'], 'Ell Hall', fc, pc, U_W + 0.02, +1, 1.0, 0.07)
    b0, b1 = BIN_V
    cb('bin', M['ceiling'], U_W + 0.05, U_W + 0.45, b0, b1, F, F + 0.95)
    cb('bin_top', M['grey'], U_W + 0.05, U_W + 0.45, b0, b1, F + 0.95, F + 0.98)
    ccol('bin', U_W, U_W + 0.45, b0, b1, 0.0, 1.2)

    # ---------------- portal throat: held-open grey double doors (U27)
    # r6.3 O-E1 (curry-student-center/review-r6.2.md, notes curry-student-center/r6.3-notes.md): the 2.30 header
    # `throat_header` (VP+0.02..0.35) and its grey frame posts `throat_frameW/E` (VP+0.25..0.35) are REMOVED.
    # src: photo 8 (from the tunnel the nearest things on top are Curry's red header soffit + red LED line, underside 2.60;
    # no lower white header in front of them) + U27 re-solve (r6.3 notes §1: the strobe and the upper west wall are seen
    # directly behind the red frame, where the 2.30 header would stand; the white band under the red header is the door
    # head at the door line ~VP+3.4, not a header at VP). `throat_E` / the leaves: unchanged, see r6.3 notes §1 (U27 conflict).
    # r6.4 E4 (review-r6.3 section 2/3, notes research/interiors/ell-hall/r6.4-tunnel-notes.md): `throat_E` (u 5.6-6.1, from
    # the U27 r3 reading "east wall 0.4 proud") and the leaves at VP + 0.36 are REMOVED (superseded by photos 27 / 26 / 8).
    # Throat VP .. d0: plain passage on the dark entrance mat between the west nib (face u THROAT_W) and the east face (u
    # THROAT_E, flush with Curry's jamb); ceiling at CT, no header. Door frame at d0 .. d1 with the white head band (DOOR_HEAD_Y
    # .. CT); the two LEAF_L grey leaves held open toward Curry, flat on the side faces (east leaf flat = L, see notes).
    # r6.5 (review-o-r2 #5 / #7 / #8, notes research/interiors/ell-hall/r6.5-tunnel-notes.md): THROAT_W 3.10, DOOR_V VP + 2.30
    # .. 2.45, LEAF_L 1.10; everything below follows the constants (nib, posts, hinges, mat, bulkhead, beam, LEDs, nook pier).
    # r6.6 (review-r6.5 H5 / H6 / H9, notes research/interiors/ell-hall/r6.6-tunnel-notes.md): THROAT_E 5.57 -> east nib
    # `throat_nibE` u 5.57 .. 6.10 (replaces `throat_wallE` u 6.0-6.1); DOOR_V VP + 2.14 .. 2.29; DOOR_HEAD_Y 2.18; posts
    # 0.155 wide, leaves (LEAF_L 1.08) hinged at the inner post faces HINGE_W 3.255 / HINGE_E 5.415 (2.16 apart). CT unchanged.
    d0, d1 = VP + DOOR_V[0], VP + DOOR_V[1]
    cb('throat_nibW', M['plaster'], U_W, THROAT_W, VP + 0.02, d1, F - 0.03, CT + 0.01)        # u 2.45-2.70 = wallW behind it
    ccol('throat_nibW', U_W - 0.05, THROAT_W, VP - 0.05, d1)
    cb('throat_nibE', M['plaster'], THROAT_E, U_G + 0.10, VP + 0.02, d1, F - 0.03, CT + 0.01)   # src: review-r6.5 H6 (u 5.57-6.10)
    ccol('throat_nibE', THROAT_E, U_G + 0.15, VP - 0.05, d1)                                      # src: review-r6.5 H6 (u 5.57-6.15)
    cb('throat_mat', M['dark_marble'], THROAT_W, THROAT_E, VP + 0.01, d0, F - 0.03, F)     # dark entrance mat (photo 27)
    cb('throat_ceil', M['ceiling'], BULK_U, THROAT_E, VP + 0.02, d0, CT, CT + 0.02)       # `ceil` stops at BULK_U
    # door frame: grey posts (stops, 0.05 into the opening; no collider in u 3.2-5.95) + white head band
    cb('door_postW', M['grey'], THROAT_W, HINGE_W, d0, d1, F, DOOR_HEAD_Y)   # src: review-r6.5 H5 / H9 (u 3.10-3.255)
    cb('door_postE', M['grey'], HINGE_E, THROAT_E, d0, d1, F, DOOR_HEAD_Y)   # src: review-r6.5 H5 / H9 (u 5.415-5.57)
    cb('door_head', M['plaster'], THROAT_W, THROAT_E, d0, d1, DOOR_HEAD_Y, CT + 0.01)
    for j, (ua, ub) in enumerate(((HINGE_W + 0.10, HINGE_W + 0.50), (HINGE_E - 0.50, HINGE_E - 0.10))):   # r6.6: follow the posts
        cb(f'door_closer{j}', M['grey'], ua, ub, d0 - 0.07, d0, DOOR_HEAD_Y + 0.03, DOOR_HEAD_Y + 0.12)   # closers (photo 27)
    # leaves: hinged at (HINGE_W, d0) / (HINGE_E, d0), swung 90 deg south, flat against the posts' line; free edge d0 - LEAF_L
    lv0 = d0 - LEAF_L
    for j, (ua, ub) in enumerate(((HINGE_W, HINGE_W + LEAF_T), (HINGE_E - LEAF_T, HINGE_E))):
        cb(f'door_leaf{j}', M['grey'], ua, ub, lv0, d0 - 0.01, F + 0.02, DOOR_HEAD_Y - 0.03)
        q = lv0 + LEAF_L * 0.55
        cb(f'door_vision{j}', M['store_glass'], ua - 0.005, ub + 0.005, q - 0.09, q + 0.09, 1.30, 1.95)
        ui = (ub, ub + 0.04) if j == 0 else (ua - 0.04, ua)                                      # push bar near the free edge
        cb(f'door_bar{j}', M['grey'], ui[0], ui[1], lv0 + 0.08, lv0 + 0.95, 1.00, 1.05)
        cu0, cu1 = (HINGE_W, HINGE_W + 0.04) if j == 0 else (HINGE_E - 0.05, HINGE_E)              # thin; lane 3.295-5.365 = 2.07 (r6.6)
        ccol(f'door_leaf{j}', cu0, cu1, lv0, d0)

    # ---------------- store side: entrance nook (open, collider at the backdrop), glass face, display
    s0, s1 = STORE_OPEN                                        # r6.8 E4: absolute (was VP + 3.40 .. 5.40)
    cb('nook_floor', M['step_marble'], U_G, U_BACK, s0, s1, F - 0.03, F)
    K.walk('nook', fc, s0, s1, U_G - 0.1, U_BACK - 0.05, F)
    cb('nook_pierS', M['plaster'], U_G - 0.05, U_G + 0.15, d1, s0, F - 0.03, CT + 0.01)   # r6.8 E4: d1 65.34 .. s0 71.90 = 6.56 m
                                                                                           # plain east wall (review-r6.5 Ell 2)
    ccol('nook_back', U_BACK, U_BACK + 0.15, s0 - 0.1, s1 + 0.1)
    ccol('nook_S', U_G, U_BACK + 0.1, d1 - 0.05, s0)
    ccol('nook_N', U_G, U_BACK + 0.1, s1, s1 + 0.12)
    # glass door leaf folded open into the store at the nook's north side (U26)
    cb('door_leaf_glass', M['store_glass'], U_G + 0.05, U_G + 0.95, s1 - 0.03, s1 - 0.01, F + 0.02, 2.25)
    cb('door_leaf_stile', M['grey'], U_G + 0.90, U_G + 0.95, s1 - 0.05, s1, F + 0.02, 2.25)
    # glass face from the nook to the Ground corridor (U22-U26; U23: runs to the junction)
    g0 = s1
    cb('glass', M['store_glass'], U_G - 0.01, U_G + 0.01, g0, VN, F + 0.06, 2.33)
    cb('glass_sill', M['grey'], U_G - 0.03, U_G + 0.05, g0, VN, F, F + 0.06)
    cb('glass_head', M['grey'], U_G - 0.03, U_G + 0.05, g0, VN, 2.33, 2.38)
    n_posts = max(1, round((VN - g0) / GLASS_POST_P))
    for j in range(n_posts + 1):
        q = g0 + (VN - g0) * j / n_posts
        cb(f'glass_post{j}', M['grey'], U_G - 0.03, U_G + 0.04, q - 0.025, q + 0.025, F, 2.38)
    ccol('glass', U_G - 0.03, U_G + 0.06, g0, VN + 0.05)
    # bulkhead above the glass (white box, U24/U25) + red beam (south of Ell); inside Ell the ceiling is at CI
    # r6.4: one bulkhead from the door head north (was bulkhead_nook / nook_header from VP + 0.35 / the throat end); over
    # the nook opening and the store glass alike; none in the throat (review-r6.3 E4.3: ceiling at CT, no header)
    cb('bulkhead', M['plaster'], BULK_U, U_G + 0.06, d1, V_ELL + 0.15, 2.38, CT + 0.01)
    # display behind the glass (u U_G .. U_BACK): floor, backdrop, shallow fixtures (R, simple blocks)
    cb('disp_floor', M['step_marble'], U_G + 0.05, U_BACK, g0, VN, F - 0.03, F + 0.02)
    cb('disp_back', M['plaster'], U_BACK, U_BACK + 0.12, d1, VN, F - 0.03, CT + 0.01)
    cb('disp_ceiling', M['ceiling'], U_G + 0.05, U_BACK, d1, VN, 2.65, 2.67)
    _display(K, cb, M, F, g0, VN)

    # ---------------- ceiling: tiles + T-bar grid, cross soffits, red beam, linear LEDs
    sof = list(SOFFITS)                                  # r6.4: soffit 0 dropped (door head at d0..d1 instead)
    dh = (d0 + d1) / 2
    cb('ceil', M['ceiling'], U_W, BULK_U, VP + 0.02, V_ELL + 0.15, CT, CT + 0.02)
    cb('ceil_ell', M['ceiling'], U_W, U_G + 0.06, V_ELL + 0.15, VN + 0.02, CI, CT + 0.02)   # step down at Ell's wall line
    v = VP + 0.35; k = 0
    while v < V_ELL:
        cb(f'tbar_{k}', M['grey'], U_W, BEAM_U[0], v, v + 0.025, CT - 0.006, CT); v += 2 * TILE; k += 1
    for j, uu in enumerate((U_W + 0.66, U_W + 1.27)):
        cb(f'tbarL_{j}', M['grey'], uu, uu + 0.025, VP + 0.35, V_ELL + 0.15, CT - 0.006, CT)
    for j, s in enumerate(sof):
        cb(f'soffit_{j}', M['plaster'], U_W, BULK_U, s - SOFFIT_W / 2, s + SOFFIT_W / 2, SOFFIT_Y, CT + 0.01)
    edges = [d1 - SOFFIT_W / 2] + sof                    # r6.4: beam starts at the door head (none in the throat)
    for j in range(len(edges) - 1):     # red beam between consecutive soffits (U24-U26); none north of the last (U22/U23)
        cb(f'beam_{j}', M['red_paint'], BEAM_U[0], BEAM_U[1], edges[j] + SOFFIT_W / 2, edges[j + 1] - SOFFIT_W / 2, 2.45, CT + 0.01)
    v = VP + 1.0; k = 0
    while v + LED_L < VN - 0.3:
        if all(abs(v + LED_L / 2 - s) > SOFFIT_W / 2 + LED_L / 2 for s in sof + [dh]) and not (V_ELL - 1.0 < v < V_ELL + 0.4):
            y = ceil_at(v)
            cb(f'led_{k}', M['downlight'], LED_U[0], LED_U[1], v, v + LED_L, y - 0.012, y)
            k += 1
        v += LED_P

    # ---------------- inside Ell: CMU pier, keypad door, stanchion, "<- CSC" panel (U22/U23)
    pv0, pv1, pu = PIER
    cb('pier', M['plaster'], U_W - 0.02, pu, pv0, pv1, F - 0.03, CT + 0.01)
    ccol('pier', U_W, pu, pv0, pv1)
    for j in range(1, 12):              # CMU coursing (U22/U23: 8 in blocks), shallow grooves on the pier face
        cb(f'pier_course{j}', M['grey'], pu, pu + 0.004, pv0, pv1, F + j * 0.2032 - 0.006, F + j * 0.2032)
    k0, k1 = KEYPAD_DOOR
    cb('keypad_frame', M['grey'], U_W, U_W + 0.04, k0 - 0.06, k1 + 0.06, F, 2.22)
    cb('keypad_leaf', M['ceiling'], U_W + 0.04, U_W + 0.07, k0, k1, F + 0.01, 2.16)
    cb('keypad_pad', M['dark_marble'], U_W + 0.07, U_W + 0.10, k0 + 0.06, k0 + 0.14, 0.95, 1.20)
    c0, c1 = CSC_PANEL; cc = (c0 + c1) / 2
    cb('csc_panel', M['red_paint'], U_W, U_W + 0.02, c0, c1, F, CI - 0.01)
    K.plate('csc_ring', M['ceiling'], fc, cc, U_W + 0.02, +1, Kit.ring(0.18, 1.45, 0.58, 0.64), y=0)
    K.text('csc_txt', M['ceiling'], 'CSC', fc, cc + 0.18, U_W + 0.02, +1, 1.30, 0.40)
    K.plate('csc_arrow', M['ceiling'], fc, cc, U_W + 0.02, +1, Kit.arrow(-0.66, 1.45, 0.42, 0.04, d=-1), y=0)
    K.text('csc_sub', M['ceiling'], 'Curry Student\nCenter', fc, cc + 0.18, U_W + 0.02, +1, 0.52, 0.09)
    for j, q in enumerate(STANCHION_V):
        cb(f'stanchion{j}', M['dark_marble'], 3.12, 3.18, q - 0.03, q + 0.03, F, F + 0.95)
        cb(f'stanchion{j}_base', M['dark_marble'], 3.03, 3.27, q - 0.12, q + 0.12, F, F + 0.03)
        ccol(f'stanchion{j}', 3.00, 3.30, q - 0.15, q + 0.15, 0.0, 1.1)
    cb('stanchion_belt', M['dark_marble'], 3.14, 3.16, STANCHION_V[0], STANCHION_V[1], F + 0.84, F + 0.89)

    # ---------------- junction (Ell frame, Ground corridor axis): red end wall + campus map + oak door (U23)
    fg = ground_frame(G)
    ue0 = U_FRAME_W + 0.1; ue1 = 7.20                      # end wall span: west door frame .. oak door
    K.qbox('endwall', M['plaster'], fg, ue0 - 0.1, ue1 + 1.1, -GN - WALL_GT, -GN, F - 0.03, CI + 0.01)
    K.col('endwall', fg, ue0 - 0.1, ue1 + 1.1, -GN - WALL_GT - 0.1, -GN, 0.0, CI)
    r0u, r1u = 3.85, 5.90                                   # src: U23 solve (camera on the band centre u ~4.8; glass end
                                                            # u 6.95 at +100 px from the VP -> 46.5 px/m: panel -45..+50 px) M
    K.qbox('end_red', M['red_paint'], fg, r0u, r1u, -GN, -GN + 0.02, F, CI - 0.01)
    rc = (r0u + r1u) / 2
    K.text('end_txt', M['ceiling'], 'BLACKMAN AUDITORIUM', fg, rc, -GN + 0.02, +1, 1.98, 0.13)
    K.plate('end_arrowL', M['ceiling'], fg, rc, -GN + 0.02, +1, Kit.arrow(-0.95, 1.86, 0.30, 0.03, d=-1), y=0)
    K.plate('end_arrowR', M['ceiling'], fg, rc, -GN + 0.02, +1, Kit.arrow(0.95, 1.86, 0.30, 0.03, d=+1), y=0)
    K.plate('end_map_ring', M['ceiling'], fg, rc, -GN + 0.02, +1, Kit.ring(0, 1.22, 0.40, 0.45), y=0)
    K.plate('end_map', M['grey'], fg, rc, -GN + 0.025, +1, Kit.disc(0, 1.22, 0.40), y=0)
    K.plate('end_map_blocks', M['plaster'], fg, rc, -GN + 0.03, +1,
            Kit.rect(-0.22, -0.05, 1.05, 1.32) + Kit.rect(0.0, 0.25, 1.10, 1.25) + Kit.rect(-0.1, 0.12, 1.35, 1.48), y=0)
    K.text('end_sub', M['ceiling'], 'Ell Hall  ·  Curry Student Center', fg, rc, -GN + 0.02, +1, 0.62, 0.06)
    d0, d1 = 6.02, 6.88                                     # src: U23 solve: oak door +60..+95 px -> u 6.1-6.85 (glazed) M
    K.qbox('oak_frame', M['grey'], fg, d0 - 0.06, d1 + 0.06, -GN, -GN + 0.04, F, 2.22)
    K.qbox('oak_leaf', M['door_wood'], fg, d0, d1, -GN + 0.04, -GN + 0.07, F + 0.01, 2.16)
    K.qbox('oak_lite', M['ceiling'], fg, d0 + 0.18, d1 - 0.18, -GN + 0.07, -GN + 0.075, 1.0, 1.95)
    # junction ceiling (the Ground ceiling covers u >= ue0; the tunnel's last metres are under CI already)

    _strip_ceilings(K.p)
    print(f'[tunnel] V_PORTAL {VP}  north end v {VN:.2f}  visible tris ~{K.tris}')
    return []


def _display(K, cb, M, F, g0, gn):
    """shallow display behind the glass (U22-U26, store video V2-V4): blocks only, R (visual). u U_G+0.1 .. U_BACK-0.05"""
    # Snoopy cut-out + merch table (U26, near the nook)
    cb('disp_snoopy', M['ceiling'], 6.25, 6.30, g0 + 0.8, g0 + 1.3, F, F + 1.25)
    cb('disp_table0', M['door_wood'], 6.5, 7.3, g0 + 1.6, g0 + 3.2, F + 0.70, F + 0.76)
    cb('disp_table0_base', M['dark_marble'], 6.8, 7.0, g0 + 2.2, g0 + 2.6, F, F + 0.70)
    for j in range(3):
        cb(f'disp_stack0_{j}', (M['red_paint'], M['grey'], M['ceiling'])[j], 6.6, 7.2, g0 + 1.7 + j * 0.5, g0 + 2.1 + j * 0.5, F + 0.76, F + 0.88)
    # mannequins (U25, v ~77-81)
    for j, v in enumerate((77.4, 78.3, 79.6)):
        cb(f'mann{j}_legs', M['grey'], 6.55, 6.85, v - 0.13, v + 0.13, F + 0.05, F + 0.95)
        cb(f'mann{j}_body', (M['dark_marble'], M['red_paint'], M['dark_marble'])[j], 6.50, 6.90, v - 0.22, v + 0.22, F + 0.95, F + 1.55)
        cb(f'mann{j}_head', M['plaster'], 6.60, 6.80, v - 0.09, v + 0.09, F + 1.6, F + 1.84)
        cb(f'mann{j}_cap', M['red_paint'] if j else M['ceiling'], 6.58, 6.82, v - 0.11, v + 0.11, F + 1.80, F + 1.88)
        cb(f'mann{j}_base', M['dark_marble'], 6.55, 6.85, v - 0.15, v + 0.15, F, F + 0.05)
    # folded-sweatshirt tables (v ~84-90)
    for j, v in enumerate((84.5, 87.6)):
        cb(f'disp_table{j + 1}', M['door_wood'], 6.4, 7.3, v, v + 1.8, F + 0.70, F + 0.76)
        cb(f'disp_table{j + 1}_legs', M['door_wood'], 6.5, 7.2, v + 0.1, v + 1.7, F, F + 0.70)
        for i in range(3):
            cb(f'disp_stack{j + 1}_{i}', (M['red_paint'], M['grey'], M['dark_marble'])[(i + j) % 3], 6.5, 7.2, v + 0.1 + i * 0.58, v + 0.55 + i * 0.58, F + 0.76, F + 0.92)
    # jersey wood-slat wall with hockey jerseys (U24, v ~93-100)
    cb('slatwall', M['door_wood'], U_BACK - 0.08, U_BACK - 0.02, 92.8, 100.2, F, 2.45)
    for j in range(8):
        cb(f'slat_{j}', M['mahogany'] if 'cherry_slat' in M else M['door_wood'], U_BACK - 0.12, U_BACK - 0.08, 92.8, 100.2, F + 0.35 + j * 0.27, F + 0.39 + j * 0.27)
    for j, v in enumerate((93.3, 94.3, 95.3, 96.3, 97.3, 98.3, 99.3)):
        col = (M['red_paint'], M['grey'], M['ceiling'], M['red_paint'], M['dark_marble'], M['grey'], M['red_paint'])[j]
        cb(f'jersey{j}', col, U_BACK - 0.20, U_BACK - 0.13, v, v + 0.72, F + (0.55 if j % 2 else 1.25), F + (1.25 if j % 2 else 2.0))
    # Windsor chairs (red seats) + plush shelving (U22/U23, v ~101-110)
    for j, v in enumerate((102.0, 103.4, 106.2)):
        cb(f'chair{j}_seat', M['red_paint'], 6.4, 6.85, v, v + 0.45, F + 0.43, F + 0.48)
        cb(f'chair{j}_legs', M['door_wood'], 6.45, 6.8, v + 0.05, v + 0.4, F, F + 0.43)
        cb(f'chair{j}_back', M['door_wood'], 6.75, 6.85, v, v + 0.45, F + 0.48, F + 1.0)
    cb('shelf', M['door_wood'], U_BACK - 0.45, U_BACK - 0.05, 107.0, gn - 0.2, F, 2.0)
    for j in range(4):
        cb(f'shelf_goods{j}', (M['red_paint'], M['ceiling'])[j % 2], U_BACK - 0.48, U_BACK - 0.44, 107.1, gn - 0.3, F + 0.3 + j * 0.45, F + 0.55 + j * 0.45)
