"""Curry Student Center r5: the user's 1st floor (NEU Ground) rebuilt from the PCA ground-floor plan (user image 07).

Geometry source: research/interiors/curry-student-center/plan_l1_r5.json (hand trace + similarity fit, written by
research/interiors/curry-student-center/tools/trace_r5.py).  P(x, y) = plan px -> exterior (u, v); G.W(u, v) -> world.
Level table (r5-l1-notes.md):
  L1   0.15  1st floor: food court, hall, dining band, sunken dining pit (area 4), market, corridor, Starbucks lower floor
  RIM  0.75  street level inside (4 x 0.15 above L1): West Addition rims + bump (street doors), Starbucks bar platform
  CEIL 3.90  underside of the 2nd-floor slab (top 4.30) everywhere except the double-height void + West Addition (7.0)
Everything north/east of the shop counters inside the user's red outline (area 1) is closed by solid walls.
r6 (2026-12-22, review-r6-photos.md, notes r6-l1-notes.md): _join fix, Starbucks liner on the south storefront (r6 v 3.27; r7.0 C3: main's glass line, v 2.27),
WA 2 risers (WA_RIM 0.45) + wood ceiling, food-court grilles/signs, market + vestibule looks.
r6.2 (2026-12-22, r6.2-brief.md Task C, entrance-r6.2-research.md, notes r6.2-notes.md): red-canopy entrance rebuilt on
V_ENT 57.40 (outer doors 58.4-61.7, screen polyline of photo 4), lobby open east (Crossroads desk + purple wall, red backdrop
u 13), liner opening u 9.2-12.8, seam V_P 68.5; chairs 6 boxes (budget).
r6.7 (2026-12-23, r6.7-brief.md §3 Task C, notes r6.7-notes.md; the user's playtest g1-g3): the entry group is shifted
rigidly by -5.45 (V_ENT 51.95, V_P 63.05): the outer doors are on the corridor's west wall WL_e1 (v 52.92-56.22); the
party liner u 2.45-11.5 and the red backdrop EN_east are gone (Crossroads desk -> BOOKSTORE -> tunnel portal open to the
corridor); filler wall on v = V; the "Pickup" M station cube is gone (M counter folded into the market's NW corner);
market south wall moved to v 41.55 over u 11.8-16.35 (into the hall's north end).
r6.8 (2026-12-23, r6.8-brief.md §4 C1/C2, notes r6.8-notes.md): every height here stays MODEL-LOCAL (L1 0.15); the generator
(curry-student-center.py) translates the whole build by DY at export (r7.0: DY -1.00, world L1 -0.85 = NU tunnel = Ell Ground).
The BOOKSTORE main entrance (u 6.3-9.0) stands open into an L-shaped store foyer north of V_P (build_bk_foyer).
"""
import json, math, pathlib
import bpy

ROOT = pathlib.Path(__file__).resolve().parents[4]
J = json.loads((ROOT / 'research/interiors/curry-student-center/plan_l1_r5.json').read_text())
_A = complex(*J['transform']['a']); _B = complex(*J['transform']['b'])
SCALE = J['transform']['px_per_m']

L1, RIM, CEIL, SLAB, HIGH = 0.15, 0.75, 3.9, 4.3, 7.0
# r6 (review-r6-photos §5.1, photos 6/7): the West Addition bump/rims are 2 risers above the pit, not 4 -> WA_RIM 0.45.
# RIM 0.75 stays for the Starbucks bar platform.
WA_RIM = L1 + 2 * 0.15
WA_N = 2
# r6 (§6.1) put the south liner behind a 3.0 m arcade (storefront v 3.0). r7.0 C3 (r7.0-brief §3 C3): main's exterior
# (src/world/b/core/curry-student-center.js VG0 / courtColliders) has its ground-floor glass at v 2.0 for u 0-44.6 (SE brick
# volume at v 0.6 for u 44.6-48.9), so the liner moves 1.0 m south: centre SB_VL 2.27 (t 0.15, inner face SB_VS 2.35);
# nothing of the interior stands south of V_ARC 2.2 (floors and the 2nd-floor slab included). Piers u = 0.35 + k * 49.7 / 9
# are kept as the glazing bay rhythm (L).
V_ARC, SB_VL, SB_VS = 2.2, 2.27, 2.35   # src: r7.0-brief §3 C3 (main glass line v 2.0 + 0.2 / 0.27 / 0.35)
ARC_PIERS = [0.35 + k * 49.7 / 9 for k in range(10)]
# r6: WA wood-slat ceiling (photos 5-7) at 4.2; its north edge = the plan's pit line (photo 5: the north end by the ramp
# is double height, with the 2-storey north glass and the mezzanine balustrade seen above the red high tables)
WA_CEIL, WA_DH_V = 4.2, 35.36
FRONT_U0, FRONT_CEIL = 13.5, 3.5          # r6 §2.5: lower acoustic ceiling over the shop-front strip (photo 1, +-1 m)
GRILLE_U, GRILLE_TOP = 16.40, 3.1          # r6 §2.1: storefront grille line = plan row_e column line (u 16.37-16.45)
S_DOOR = (24.3, 26.5)                     # lane A S door glazing (u 25.4 +- 1.1)
# r6.9 (r6.9-brief §0/§2, the user's Q1 "outside up ~5, inside down ~10" + Q1b "the walk outside the Starbucks door = the walk
# west of the tunnel"): the S door sill is 10 risers above L1 (r6.9: x 0.15, world -0.64; r7.0: below); a landing inside the door, then a straight
# 10-riser flight on the door axis descending north into the lounge (option A; position NOT photographed -> L)
# r7.0 C2 (r7.0-brief §2 / §3 C2, owner Q1 "5 up, 10 down", B-0002 (a)): rise 0.15 -> 0.16, so the sill + landing are at
# local 1.75 = world 0.75 (walk 0.00 + 5 x 0.15 outside, lane A); L1 world -0.85 = 0.75 - 10 x 0.16.
S_N, S_RISE, S_GOING = 10, 0.16, 0.28    # src: r7.0-brief §3 C2 (S: owner Q1 riser count; rise S by the levels; going L)
S_SILL = L1 + S_N * S_RISE                # src: r7.0-brief §2 (local 1.75, world 0.75)
S_LAND_V = (SB_VS, SB_VS + 1.2)           # src: r7.0-brief §3 C3 (landing v 2.35-3.55, flight to 6.07; L depth 1.2)
S_HEAD = S_SILL + 2.06                    # src: r7.0-brief §3 C2 (door clear >= 2.05 above the sill; local 3.81 < CE_sb 3.86)
S_FLIGHT_U = (24.50, 26.50)               # src: r6.9-brief §2 S3 (width 2.0, clear of the TV column u <= 24.547; L)
VLIN, VF = 57.33, 57.255                 # north corridor liner centre / face (r5.1)
# r6.1 (review-r6.1 §1): the red-canopy entry group north of the party liner, parametric on ONE constant V_ENT = the
# vestibule's south wall. V_P = seam with Ell (north face of the CSC portal frame; Ell's WALK_TUN_ starts at V_P - 0.05);
# nothing of Curry stands north of V_P (r6.8 C2: except the bookstore foyer at u >= 6.15; never u 2.7-6.15 = Ell's tunnel band).
# r6.2 (r6.2-brief C1, entrance-r6.2-research.md = "report"): every entry position is relative to V_ENT.
# r6.7: the whole entry group (vestibule, lobby, portal) moves rigidly by -5.45 so the outer doors stand on the corridor's
# west wall WL_e1 (user g2: "the door belongs on the wall I face"); every V/V_P-relative relation of r6.2-r6.6 is kept.
V_ENT = 51.95                             # src: r6.7-brief §2 (user g1-g3; = NS_wall north face 52.0 - 0.05; was 57.40)
V_P = V_ENT + 11.10                       # src: r6.7-brief §2 (63.05; R-VP 11.26 +- 0.45; = Ell tunnel_r3.portal_v; was 68.5)
PORTAL_V0 = V_P - 0.58                    # src: review-r6.5 H8 (frame depth 0.387 h at h27 1.51 = 0.58; r6.5 0.65, r6.4 1.1); V_P unchanged (H2)
DOOR_V = (V_ENT + 0.97, V_ENT + 4.27)     # src: report §2.2/§3.2, brief R2: outer door group jamb to jamb (58.37-61.67)
SLIDE_V = (V_ENT + 1.94, V_ENT + 3.36)    # src: brief R2: outer sliding opening (SV leaf fractions 27.6/43.0/29.4 %)
PIER_S_V = (V_ENT, V_ENT + 0.97)          # src: brief R2 / C1: S pier (south edge = Curry/Blackman joint)
PIER_N_V = (V_ENT + 4.27, V_ENT + 5.1)    # src: brief C1: N pier (= NW stone pier box u 2.45-3.55)
# r6.7: the r6.2 liner opening OPEN_U and the east backdrop EAST_U are gone (the liner u 2.45-11.5 is deleted). The R8
# filler wall now stands on v = V (u 7.35-9.2, src: r6.7-brief §2 R8 / §3 C2); east of it (u 9.2 .. XR_U) the lobby is
# open to the strip in front of the stair-room door (v 50.2 .. V)
FILL_U = (7.35, 9.2)                      # src: r6.7-brief §3 C2 (R8 carried over: filler wall up to u 9.0-9.2)
XR_U = 11.5                               # src: report §4 / brief R10: purple Campus Crossroads wall face (faces -u)
XR_V0 = V_ENT + 5.6                       # src: report §4 (purple wall visible from V+5.6) / brief R9-R10 band split
PORTAL_U = (2.7, 6.0)                     # Ell's tunnel band (Ell plan.json tunnel_r3.band_u, OSM); NOT the opening's east edge since r6.6
JAMB_E_U = 5.57                           # src: review-r6.5 H6 (east jamb face u = 2.7 + 1.902 h27 at h 1.51; opening 3.10 .. 5.57 = 2.47; was 6.0)
# r6.6: LOBBY_CEIL is a Curry-only constant (grey entry-lobby ceiling); it is no longer tied to Ell's tunnel ceiling (Ell CT
# stays 2.7). Where the grey ceiling ends is NOT FOUND, so the whole entry-lobby ceiling moves (review-r6.5 H4).
LOBBY_CEIL = 2.97                         # src: review-r6.5 H4 (grey ceiling 2.82 above floor: 1.865 h27 / 1.98 h8; was 2.7)
VEST_CEIL = 3.3                           # vestibule (photo 4); brief R13: no change (H11 deferred)
PORTAL_HEAD = 2.32                        # src: review-r6.5 H3 (header underside 1.435 h27 = 2.17 above floor; was 2.6)
PORTAL_RIM = 0.12                         # src: review-r6.6 §2 (photo 27: red rim ~15 px of the ~320 px opening height round the opening; M)
JAMB_W_U = 3.10                           # src: review-o-r2 #5 (photo 27 f 797 re-solve: 3.09 +- 0.03; was 3.16 from the retired f 1267 fit)
RED_CEIL = 3.09                           # src: review-r6.5 H4 (red ceiling 1.944 h27 = 2.94 above floor; step to grey 0.12; was 3.45)
# r6.5: the red ceiling's south edge (LED bulkhead) is a plan polyline, not a u-line (src: review-o-r2 #2, o-r2 research §3):
# diagonal at 15.7 deg (v -0.28 per m of u, parallel to the floor stripes) from the CSC wall (2.7, V+7.4) (roundel - 1.53 D,
# anchored to the model roundel V+9.2) to u 6.9 (V+6.22, last point seen in photo 8); east of it NOT FOUND -> along u at
# V+6.22 to XR_U (L). Was a u-line at V+8.4 (r6.4).
RED_CEIL_PTS = ((2.7, V_ENT + 7.4), (6.9, V_ENT + 6.22), (XR_U, V_ENT + 6.22))   # src: review-o-r2 #2
def red_v0(u):
    """v of the red ceiling's south edge at u (src: review-o-r2 #2)"""
    (a0, b0), (a1, b1) = RED_CEIL_PTS[0], RED_CEIL_PTS[1]
    if u <= a0: return b0
    if u >= a1: return b1
    return b0 + (u - a0) * (b1 - b0) / (a1 - a0)
def red_u(v):
    """smallest u at which the red ceiling covers v (u-range of the grey ceiling at v is u < red_u(v))"""
    (a0, b0), (a1, b1) = RED_CEIL_PTS[0], RED_CEIL_PTS[1]
    if v >= b0: return a0
    if v <= b1: return float('inf')
    return a0 + (v - b0) * (a1 - a0) / (b1 - b0)
RED_WALL_V = V_ENT + 7.8                  # src: review-o-r2 #4: west-wall red/white split, vertical (roundel V+9.2 - 1.12 D; was V+8.4)
# src: report §3.3 / brief R3 + C1: inner screen polyline, SE -> NW (vestibule on its -u / south-west side)
SCR_PIER_SE = (6.95, 7.35, V_ENT, V_ENT + 0.3)          # SE stone pier box (centre (7.15, V))
SCR_ELEV = ((7.0, V_ENT + 0.3), (7.0, V_ENT + 1.70))    # fixed frontal ELEVATORS leaf (faces -u)
SCR_UNIT = ((7.02, V_ENT + 1.70), (4.71, V_ENT + 4.19)) # 4-leaf bi-part sliding unit, 3.40 m
SCR_OPEN_W = 1.70                                       # src: L (brief R3): clear opening of a 4-leaf 3.40 m unit, centred
SCR_FIX = ((4.71, V_ENT + 4.19), (4.30, V_ENT + 4.24), (3.52, V_ENT + 4.55))   # N fixed glass
SCR_PIER_NW = (2.45, 3.55, V_ENT + 4.27, V_ENT + 5.1)   # NW stone pier box
# r5.2 widened corridor: south (market) side moved from v 53.53 (plan x 73) to a wall centred on v 50.2 (face 50.3),
# just clear of the market column row (v 49.67 +- 0.375); clear width 3.62 -> 6.96 m between u 11.3 and 28.6. The plan's
# angled wall facing the canopy entrance (plan px (100,530)-(80,542)) is rebuilt at the new step back to the plan's corridor
# line v 52.33 (u 28.6 -> 30.0, just west of the NE stair room) and carries the Bank of America ATM.
VS2, U_W, U_A, U_B = 50.2, 11.3, 28.6, 30.0
# r6.7 M1 (user g3: "the Pickup cube does not exist"): the r6.1 "M" station cube (u 10.7-14.1, v 50.2-53.6) is deleted;
# its counter is folded into the market's NW corner, just west of the "IT'S GOOD TO SEE YOU" column (photo 2)
MC_U, MC_V = (11.9, 13.2), (48.0, 50.05)  # src: r6.7-brief §3 C4 M1
# r6.1 (user feedback on r6cmp_p2_market): market south wall moved from market_e (v ~45.05) to the plan's hall_w line
# v 43.33-43.36 (u 11.8-24.75); straight checkout (photo 2: its edge runs to the +u vanishing point) front at MK_CO_V
# r6.7 M2 (user: "widen it to the right, into the dining area"): west part u 11.8 .. MK_JOG_U moves to MK_VS_W = the
# north face of the red column row (v 40.55-41.42); the east part (u 16.68-24.75, shops behind it) stays on MK_VS. The
# checkout and the slatwall move south with it (-1.81)
MK_VS = 43.36
MK_VS_W = 41.55                           # src: r6.7-brief §3 C4 M2 (L)
MK_JOG_U = 16.25                          # src: r6.7-brief §3 C4 M2 (wall u 11.8-16.35: centre 16.25, east face 16.35, grille u 16.4)
MK_CO_V = 46.6 - (MK_VS - MK_VS_W)        # src: r6.7-brief §3 C4 M2 (44.79; was 46.6)
RISE, GOING = 0.15, 0.30

def P(x, y):
    q = _A * (x - 1j * y) + _B
    return (q.real, q.imag)

def Pl(pts): return [P(*p) for p in pts]

# ------------------------------------------------------------------ helpers (all in plan (u, v); y = world height)
bk = G = M = None
_n = [0]
def nm(s):
    _n[0] += 1; return f'{s}_{_n[0]}'

def box(name, mat, u0, u1, y0, y1, v0, v1):
    return G.ubox(nm(name), mat, u0, u1, y0, y1, v0, v1)

def seg(name, mat, a, b, t, y0, y1):
    """box centred on the plan segment a -> b (uv), thickness t"""
    (u0, v0), (u1, v1) = a, b
    L = math.hypot(u1 - u0, v1 - v0)
    if L < 1e-4: return None
    nu, nv = -(v1 - v0) / L, (u1 - u0) / L
    a2 = (u0 - nu * t / 2, v0 - nv * t / 2); b2 = (u1 - nu * t / 2, v1 - nv * t / 2)
    return G.useg(nm(name), mat, a2, b2, t, y0, y1, side=1)

def wall(name, mat, pts, y0=L1, y1=CEIL, t=0.2, col=True, colmat=None):
    for a, b in zip(pts, pts[1:]):
        seg(name, mat, a, b, t, y0, y1)
        if col: seg('COL_' + name, None, a, b, max(t, 0.2), y0, max(y1, y0 + 2.0))

def wall_gaps(name, mat, a, b, gaps, y0=L1, y1=CEIL, t=0.2, fill=None):
    """straight wall a -> b with openings gaps=[(s0, s1, y_top or None, fillmat)] in metres along the wall; an opening
    with fillmat gets a glass/panel infill (no collider unless fillmat is not glass-door)"""
    (u0, v0), (u1, v1) = a, b
    L = math.hypot(u1 - u0, v1 - v0); du, dv = (u1 - u0) / L, (v1 - v0) / L
    at = lambda s: (u0 + du * s, v0 + dv * s)
    s = 0.0
    for g0, g1, top, infill, solid in sorted(gaps):
        if g0 > s: wall(name, mat, [at(s), at(g0)], y0, y1, t)
        if top is not None and top < y1: seg(name, mat, at(g0), at(g1), t, top, y1)
        if infill is not None: seg(name + '_in', infill, at(g0), at(g1), 0.05, y0, top if top is not None else y1)
        if solid: seg('COL_' + name, None, at(g0), at(g1), 0.2, y0, y0 + 2.2)
        s = g1
    if s < L: wall(name, mat, [at(s), at(L)], y0, y1, t)

def cyl(name, mat, u, v, r, y0, y1, n=12):
    x, z = G.W(u, v)
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=y1 - y0, location=(x, -z, (y0 + y1) / 2), end_fill_type='NGON')
    o = bpy.context.active_object; o.name = nm(name)
    if mat is not None: o.data.materials.append(mat)
    return o

def walk(name, u0, u1, v0, v1, y):
    return box('WALK_' + name, None, u0, u1, y - 0.1, y, v0, v1)

def ramp(name, a, b, w, ya, yb):
    """STAIR_ ramp from plan point a (height ya) to b (yb), width w (rises toward the higher end)"""
    if yb < ya: a, b, ya, yb = b, a, yb, ya
    return seg('STAIR_' + name, None, a, b, w, ya, yb)

def frac(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
def seglen(a, b): return math.hypot(b[0] - a[0], b[1] - a[1])
def unit(a, b):
    L = seglen(a, b); return ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
def left(a, b, d):
    """offset vector d metres to the left of a -> b"""
    eu, ev = unit(a, b); return (-ev * d, eu * d)
def add(p, q, k=1.0): return (p[0] + q[0] * k, p[1] + q[1] * k)

def subtract(rect, holes):
    """axis-aligned rect minus holes -> list of rects (grid decomposition, merged along v)"""
    u0, u1, v0, v1 = rect
    us = sorted({u0, u1, *[c for h in holes for c in h[:2] if u0 < c < u1]})
    vs = sorted({v0, v1, *[c for h in holes for c in h[2:] if v0 < c < v1]})
    out = []
    for i in range(len(us) - 1):
        run = None
        for j in range(len(vs) - 1):
            cu, cv = (us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2
            free = not any(h[0] <= cu <= h[1] and h[2] <= cv <= h[3] for h in holes)
            if free:
                run = [us[i], us[i + 1], run[2] if run else vs[j], vs[j + 1]]
            elif run:
                out.append(run); run = None
        if run: out.append(run)
    return out

def steps(name, u_top, u_dir, v0, v1, mat, top=RIM, n=4, rails=True, lit=False):
    """n risers going down from `top` at u_top in direction u_dir (+1/-1); tread k (0..n-1) at top - (k+1)*RISE, the last
    tread is the lower floor. WALK per raised tread + visible treads; steel handrails at both sides (v0, v1).
    lit (r6 §5.4, photo 7): stainless nosing + light strip on every riser, incl. the top edge."""
    if lit:
        for k in range(n):
            uk = u_top + u_dir * GOING * k; yk = top - RISE * k
            box(name + '_nose', M['steel'], min(uk, uk + u_dir * 0.04), max(uk, uk + u_dir * 0.04), yk - 0.03, yk + 0.004, v0, v1)
            box(name + '_glow', M['light'], min(uk + u_dir * 0.003, uk + u_dir * 0.01), max(uk + u_dir * 0.003, uk + u_dir * 0.01), yk - 0.07, yk - 0.035, v0, v1)
    for k in range(n - 1):
        ua = u_top + u_dir * GOING * k; ub = ua + u_dir * GOING
        y = top - RISE * (k + 1)
        walk(name, min(ua, ub), max(ua, ub), v0, v1, y)
        box(name, mat, min(ua, ub), max(ua, ub), L1, y, v0, v1)
        e = ua if u_dir > 0 else ua - 0.03
        box(name + '_nose', M['steel'], min(ua, ua + u_dir * 0.03), max(ua, ua + u_dir * 0.03), y - 0.01, y + 0.004, v0, v1)
    if rails:
        uend = u_top + u_dir * GOING * n
        for v in (v0 + 0.08, v1 - 0.08):
            for k in range(-1, n + 1):
                ua = u_top + u_dir * GOING * k; ub = ua + u_dir * GOING
                yk = top - RISE * max(0, min(n, k + 0.5)) + 0.9
                box(name + '_rail', M['steel'], min(ua, ub), max(ua, ub), yk - 0.04, yk, v - 0.025, v + 0.025)
            for uu, yb in ((u_top - u_dir * 0.25, top), (uend + u_dir * 0.25, top - RISE * n)):
                box(name + '_post', M['steel'], uu - 0.025, uu + 0.025, yb, yb + 0.9, v - 0.025, v + 0.025)

def wdisc(name, mat, u, v, y, r, facing, off=0.0, n=16):
    """flat disc on a wall: axis along plan direction `facing`, centre (u, v) + facing*off"""
    fu, fv = facing
    o = cyl(name, mat, u + fu * off, v + fv * off, r, y - 0.005, y + 0.005, n)
    fx = fu * G.TU[0] + fv * G.NV[0]; fz = fu * G.TU[1] + fv * G.NV[1]
    o.rotation_euler = (math.pi / 2, 0, math.atan2(fx, fz))
    return o

def guard(name, a, b, y0, h=1.05, glass=False):
    """guard rail (steel posts + rails or glass panel) along a -> b at floor y0, with collider"""
    L = seglen(a, b); n = max(1, int(L / 1.5))
    if glass:
        seg(name, M['glass'], a, b, 0.03, y0, y0 + h)
    else:
        seg(name, M['steel'], a, b, 0.04, y0 + 0.5, y0 + 0.54)
    seg(name + '_top', M['steel'], a, b, 0.06, y0 + h - 0.05, y0 + h)
    for k in range(n + 1):
        p = frac(a, b, k / n); box(name + '_post', M['steel'], p[0] - 0.03, p[0] + 0.03, y0, y0 + h, p[1] - 0.03, p[1] + 0.03)
    seg('COL_' + name, None, a, b, 0.2, y0 - 0.6, y0 + 1.8)

def text(name, mat, s, uv, y, facing, size, depth=0.03):
    """r6: same placement as G.utext, but FLAT (no extrusion) and with a coarse curve resolution: lettering sits on panels,
    and extruded 12-step glyphs cost ~13x the triangles (GLB budget)"""
    bpy.ops.object.text_add(location=(0, 0, 0))
    o = bpy.context.active_object
    o.data.body = s; o.data.size = size; o.data.extrude = 0.0; o.data.resolution_u = 3
    o.data.align_x = 'CENTER'; o.data.align_y = 'BOTTOM'
    if mat is not None: o.data.materials.append(mat)
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.active_object; o.name = nm(name)
    fx = facing[0] * G.TU[0] + facing[1] * G.NV[0]; fz = facing[0] * G.TU[1] + facing[1] * G.NV[1]
    x, z = G.W(uv[0], uv[1])
    o.rotation_euler = (math.pi / 2, 0, math.atan2(fx, fz)); o.location = (x, -z, y)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return o

# ------------------------------------------------------------------ prototypes (linked duplicates, one mesh each)
PROTO = {}
def _join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join(); o = bpy.context.view_layer.objects.active
    # r6 (review-r6-photos §1): the joined object keeps the FIRST part's origin (e.g. a tabletop at y 0.72); bake the
    # transform into the vertices so the mesh is in proto-local coordinates (feet at y = 0) before the object is dropped
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    me = o.data; me.name = name
    bpy.data.objects.remove(o, do_unlink=True)
    return me

def _pbox(mat, x0, x1, y0, y1, z0, z1):
    return bk.box('proto_part', mat, x0, x1, y0, y1, z0, z1)
def _pcyl(mat, r, y0, y1, n=12, x=0.0, z=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=y1 - y0, location=(x, -z, (y0 + y1) / 2), end_fill_type='NGON')
    o = bpy.context.active_object; o.data.materials.append(mat); return o

def _chair(mat, x, z, out):
    """chair at (x, z) whose back is on the side `out` (angle in the xz plane, away from the table): thin seat, one back
    panel, four steel legs (r5.1: reads as a chair, not a box). r6.2 C0(a): the two back posts are merged into the back
    panel (one box y 0.47-0.88): 8 -> 6 boxes, -24 tris per chair (~194 chairs)"""
    r = -out
    B = lambda m, x0, x1, y0, y1, z0, z1: bk.box('proto_part', m, x0, x1, y0, y1, z0, z1, rot_y=r, pivot=(x, z))
    S = M['steel']
    parts = [B(mat, x - 0.22, x + 0.2, 0.43, 0.47, z - 0.21, z + 0.21),
             B(mat, x + 0.17, x + 0.21, 0.47, 0.88, z - 0.21, z + 0.21)]
    for dx in (-0.2, 0.16):
        for dz in (-0.19, 0.17):
            parts.append(B(S, x + dx, x + dx + 0.025, 0.0, 0.43, z + dz, z + dz + 0.025))
    return parts

def build_protos():
    D, S, R = M['dark_metal'], M['steel'], M['neu_red']
    def setp(name, table, chairs):
        objs = table()
        for (x, z, f) in chairs:
            for o in _chair(D, x, z, f): objs.append(o)
        PROTO[name] = _join(objs, name)
    # red round table + 4 chairs (photos 02-05)
    setp('round4', lambda: [_pcyl(R, 0.6, 0.72, 0.75, 16), _pcyl(S, 0.05, 0.0, 0.72, 6), _pcyl(S, 0.3, 0.0, 0.03, 8)],
         [(0.95, 0, 0), (-0.95, 0, math.pi), (0, 0.95, math.pi / 2), (0, -0.95, -math.pi / 2)])
    # lime long table (2.4 x 0.9) + 6 chairs (photo 02), long axis = local x
    setp('long6', lambda: [_pbox(M['accent_green'], -1.2, 1.2, 0.72, 0.76, -0.45, 0.45), _pbox(M['steel'], -1.1, -1.0, 0.0, 0.72, -0.4, 0.4),
                           _pbox(M['steel'], 1.0, 1.1, 0.0, 0.72, -0.4, 0.4)],
         [(x, z, math.copysign(math.pi / 2, z)) for x in (-0.8, 0, 0.8) for z in (-0.75, 0.75)])
    # high round red table + 3 stools (photo 06)
    def high():
        objs = [_pcyl(R, 0.42, 1.02, 1.05, 14), _pcyl(S, 0.04, 0.0, 1.02, 6), _pcyl(S, 0.28, 0.0, 0.03, 8)]
        for k in range(3):
            a = k * 2 * math.pi / 3; x, z = 0.75 * math.cos(a), 0.75 * math.sin(a)
            objs += [_pcyl(D, 0.2, 0.72, 0.77, 10, x, z), _pcyl(S, 0.025, 0.0, 0.72, 5, x, z),
                     _pbox(D, x - 0.18, x + 0.18, 0.77, 1.15, z - 0.02, z + 0.02)]
        return objs
    PROTO['high3'] = _join(high(), 'high3')
    # Starbucks: high white table + 2 navy mesh stools (photo 10)
    def sbhigh():
        objs = [_pcyl(M['trim_white'], 0.38, 1.0, 1.03, 14), _pcyl(S, 0.035, 0.0, 1.0, 6), _pcyl(S, 0.25, 0.0, 0.03, 8)]
        for x in (-0.65, 0.65):
            objs += [_pbox(M['navy'], x - 0.2, x + 0.2, 0.7, 0.75, -0.2, 0.2),
                     _pbox(M['navy'], (x - 0.2) if x < 0 else (x + 0.17), (x - 0.17) if x < 0 else (x + 0.2), 0.75, 1.1, -0.2, 0.2),
                     _pbox(S, x - 0.025, x + 0.025, 0.0, 0.7, -0.025, 0.025)]
        return objs
    PROTO['sbhigh2'] = _join(sbhigh(), 'sbhigh2')
    # Starbucks low round table + 2 black mesh chairs (photo 11)
    setp('sblow2', lambda: [_pcyl(M['wall_paint'], 0.4, 0.72, 0.75, 14), _pcyl(S, 0.04, 0.0, 0.72, 6), _pcyl(S, 0.25, 0.0, 0.03, 8)],
         [(0.75, 0, 0), (-0.75, 0, math.pi)])
    # olive armchair (photo 11)
    PROTO['armchair'] = _join([_pbox(M['floor_dark'], -0.4, 0.4, 0.0, 0.45, -0.4, 0.4), _pbox(M['floor_dark'], -0.4, -0.22, 0.45, 0.85, -0.4, 0.4),
                               _pbox(M['wood_light'], -0.42, 0.42, 0.0, 0.06, -0.42, 0.42)], 'armchair')
    # r6 §5.2 (photos 5-7): flush round ceiling light Ø 1.2 (lit face + white rim), hangs DOWN from y = 0 (the ceiling)
    PROTO['flush'] = _join([_pcyl(M['trim_white'], 0.62, -0.15, 0.0, 20), _pcyl(M['light'], 0.56, -0.152, -0.14, 20)], 'flush')
    PROTO['cyl_dl'] = _join([_pcyl(M['trim_white'], 0.1, -0.2, 0.0, 8), _pcyl(M['light'], 0.08, -0.202, -0.19, 8)], 'cyl_dl')
    # r6 §5.3 (photos 5-7): long white table (2 x 1.6 x 0.8 joined, long axis local x) + 8 black shell chairs
    setp('wlong', lambda: [_pbox(M['trim_white'], -1.6, 1.6, 0.72, 0.76, -0.4, 0.4)] +
         [_pbox(S, x - 0.03, x + 0.03, 0.0, 0.72, z - 0.03, z + 0.03) for x in (-1.5, -0.05, 0.05, 1.5) for z in (-0.33, 0.33)],
         [(x, z, math.copysign(math.pi / 2, z)) for x in (-1.2, -0.4, 0.4, 1.2) for z in (-0.72, 0.72)])
    # white square 4-top (0.8 x 0.8) + 4 black chairs (bump, near the glass)
    setp('wsq4', lambda: [_pbox(M['trim_white'], -0.4, 0.4, 0.72, 0.76, -0.4, 0.4), _pcyl(S, 0.04, 0.0, 0.72, 6), _pcyl(S, 0.25, 0.0, 0.03, 8)],
         [(0.68, 0, 0), (-0.68, 0, math.pi), (0, 0.68, math.pi / 2), (0, -0.68, -math.pi / 2)])
    # white round table + 4 red chairs (bump middle, photo 6)
    def setr(name, table, chairs, cm):
        objs = table()
        for (x, z, f) in chairs:
            objs += _chair(cm, x, z, f)
        PROTO[name] = _join(objs, name)
    setr('wround_red', lambda: [_pcyl(M['trim_white'], 0.55, 0.72, 0.75, 16), _pcyl(S, 0.05, 0.0, 0.72, 6), _pcyl(S, 0.3, 0.0, 0.03, 8)],
         [(0.9, 0, 0), (-0.9, 0, math.pi), (0, 0.9, math.pi / 2), (0, -0.9, -math.pi / 2)], M['neu_red'])
    # downlight
    PROTO['dl'] = _join([_pcyl(M['light'], 0.1, 0.0, 0.02, 8)], 'dl')
    # market shelf unit 1.2 x 0.5 x 1.6
    # r6 §3.4 (photos 2/3): dark gondola: black back panel + uprights + base, wood shelves, a strip of goods per shelf
    DM = M['dark_metal']
    PROTO['shelf'] = _join([_pbox(DM, -0.6, 0.6, 0.0, 1.6, -0.03, 0.03), _pbox(DM, -0.6, -0.56, 0.0, 1.6, -0.3, 0.3), _pbox(DM, 0.56, 0.6, 0.0, 1.6, -0.3, 0.3),
                            _pbox(DM, -0.6, 0.6, 0.0, 0.12, -0.3, 0.3)] +
                           [_pbox(M['wood'], -0.56, 0.56, y, y + 0.03, -0.3, 0.3) for y in (0.4, 0.85, 1.3)] +
                           [_pbox(M[c], -0.52, 0.52, y + 0.03, y + 0.25, -0.25, 0.25) for y, c in ((0.12, 'neu_red'), (0.4, 'teal'), (0.85, 'trim_white'), (1.3, 'accent_green'))], 'shelf')

def inst(proto, u, v, y=L1, yaw_uv=0.0):
    """instance of a prototype at plan (u, v), floor y; yaw_uv = angle of the proto's local +x in the plan (rad, from +u to +v)"""
    me = PROTO[proto]
    o = bpy.data.objects.new(nm('F_' + proto), me); bpy.context.collection.objects.link(o)
    x, z = G.W(u, v)
    o.location = (x, -z, y)
    o.rotation_euler = (0, 0, G.ROT + yaw_uv)
    return o

# ------------------------------------------------------------------ the build
def build(bk_, G_, M_):
    global bk, G, M
    bk, G, M = bk_, G_, M_
    build_protos()
    W = J['walls']; Dn = J['dining']
    wuv = lambda k: [tuple(p) for p in W[k]['uv']]

    # ---------------- envelope pieces from the exterior (lane A, READ ONLY): holes = open court + outside west of E1
    MAIN = (0.0, 50.4, V_ARC, 57.3)        # r7.0 C3: starts behind main's ground glass v 2.0 (r6: 3.2)
    # r7.0 C5 (door probe, r7.0-notes.md): + main's NE notch (MAIN outline W(50.4, 46.5) -> W(48.9, 46.5) -> (143.1, 39.2) =
    # u 48.9 face for v 46.5-58.07, src/world/b/core/curry-student-center.js): our floor + slab stood outside it (east door out)
    HOLES = [(-0.1, 7.05, 41.0, 46.05), (-0.1, 2.35, 46.0, 58.0), (48.9, 50.5, 46.5, 58.0)]
    # floors: tile base over the main block, WA walkable L-shape at L1 (the pit) and rims at RIM
    for r in subtract(MAIN, HOLES):
        box('FL_tile', M['floor_tile'], r[0], r[1], L1 - 0.1, L1, r[2], r[3]); walk('l1', r[0], r[1], r[2], r[3], L1)
    WA = [(-11.4, 0.0, 16.6, 40.85), (-4.3, 0.0, 10.7, 16.6)]
    for r in WA:
        walk('wa', r[0], r[1], r[2], r[3], L1)

    # ---------------- ceilings: 2nd-floor slab (3.9-4.3) minus the void, the open court and the canopy stair shaft
    VOID = (2.6, 7.0, 12.4, 39.0)
    STAIR_NW = (2.3, 7.3, 48.1, 51.9)
    for r in subtract(MAIN, HOLES + [VOID, STAIR_NW]):
        box('CE_slab', M['ceiling'], r[0], r[1], CEIL, SLAB, r[2], r[3])
    # double height: the void over the dining band only (ceiling 7.0). r6: the West Addition gets its own wood-slat
    # ceiling at 4.2 (build_wa_ceiling, photos 5-7)
    box('CE_high', M['ceiling'], 0.0, 7.0, HIGH, HIGH + 0.15, 10.6, 41.0)
    box('CE_high', M['ceiling'], -11.5, 0.0, HIGH, HIGH + 0.15, WA_DH_V, 41.0)   # WA north end: double height (photo 5)
    # mezzanine (plan dashed rects: U of strips round the void) = slab pieces above; grey wood soffit + glass balustrade
    for r in ((0.0, 2.6, 10.6, 41.0), (2.6, 7.0, 39.0, 41.0), (2.6, 7.0, 10.6, 12.4)):
        box('CE_mezz_soffit', M['floor_tile'], r[0], r[1], CEIL - 0.03, CEIL, r[2], r[3])
    for a, b in (((7.0, 12.4), (7.0, 39.0)), ((2.6, 12.4), (2.6, 39.0)), ((2.6, 12.4), (7.0, 12.4)), ((2.6, 39.0), (7.0, 39.0)),
                 ((0.0, 10.7), (0.0, 40.9))):
        seg('MZ_fascia', M['trim_white'], a, b, 0.12, CEIL - 0.05, SLAB + 0.05)
        if a[0] == 0.0 and b[0] == 0.0:       # r6: WA side. South of WA_DH_V the WA has its 4.2 wood ceiling -> the
            # WA's upper storey above it is closed; the north end stays double height and sees the balustrade (photo 5)
            seg('MZ_wa_upper', M['wall_paint'], (-0.12, a[1]), (-0.12, WA_DH_V), 0.1, SLAB, HIGH)
            a = (0.0, WA_DH_V)
        seg('MZ_glass', M['glass'], a, b, 0.03, SLAB, SLAB + 1.05)
        seg('MZ_rail', M['steel'], a, b, 0.07, SLAB + 1.0, SLAB + 1.06)
    # Starbucks open black ceiling (photos 10-12)
    box('CE_sb', M['dark_metal'], P(1022, 740)[0], P(1022, 228)[0], CEIL - 0.04, CEIL - 0.01, SB_VS, P(1022, 0)[1])
    box('CE_sb', M['dark_metal'], SB_UR, P(1022, 228)[0], CEIL - 0.04, CEIL - 0.01, P(1022, 0)[1], SB_VN2 - 0.1)   # r6.1 §2 option A

    # ---------------- columns
    for key, c in J['columns'].items():
        su, sv = c['size_m']
        for ci, (u, v) in enumerate(c['uv']):
            top = HIGH if key == 'row_H' else CEIL
            mat = M['neu_red'] if key in ('row_e', 'row_m', 'row_H') else (M['wall_paint'] if key == 'market' else M['wood_light'])
            if key == 'starbucks':          # r6: moved with the Starbucks re-layout (see build_starbucks / SB_COLS)
                u, v = SB_COLS[ci]
                if ci == 0: mat = M['navy']
            if key == 'market' and u > 12.0:  # r6 §3.1 (photos 2/3): black square columns with white slogans
                mat = M['sign_bg']
            box('COLUMN', mat, u - su / 2, u + su / 2, L1, top, v - sv / 2, v + sv / 2)
            box('COL_column', None, u - su / 2, u + su / 2, L1, top, v - sv / 2, v + sv / 2)
            if mat is M['sign_bg']:
                market_slogan((u, v), su)
            if mat is M['neu_red']:   # thin silver joints of the cladding (photo 02)
                for yy in (1.4, 2.65) + ((4.6, 5.85) if top > 4 else ()):
                    if key == 'row_e' and yy < 3.1: continue        # hidden in the black drape
                    box('COLUMN_joint', M['steel'], u - su / 2 - 0.01, u + su / 2 + 0.01, yy, yy + 0.02, v - sv / 2 - 0.01, v + sv / 2 + 0.01)
                if key == 'row_H':   # white bin cabinet at the base (render 13, photo 06)
                    box('BIN', M['trim_white'], u - su / 2 - 0.55, u - su / 2, L1, L1 + 1.0, v - 0.6, v + 0.6)
                    box('COL_bin', None, u - su / 2 - 0.55, u - su / 2, L1, L1 + 1.0, v - 0.6, v + 0.6)
                if key == 'row_m' and not 34.0 < v < 36.5:   # r6 §2.4 (photo 1): bins on the aisle (+u) side of the
                    # row_m columns, N logo (not at the green stair's foot, v 34.7-36.2)
                    b0, b1 = u + su / 2 + 0.01, u + su / 2 + 0.56
                    box('BIN', M['trim_white'], b0, b1, L1, L1 + 1.0, v - 0.6, v + 0.6)
                    box('BIN_slot', M['sign_bg'], b1, b1 + 0.01, L1 + 0.85, L1 + 0.92, v - 0.45, v + 0.45)
                    box('BIN_logo', M['neu_red'], b1, b1 + 0.012, L1 + 0.45, L1 + 0.75, v - 0.15, v + 0.15)
                    text('BIN_N', M['sign_text'], 'N', (b1 + 0.016, v), L1 + 0.5, (1, 0), 0.2, 0.01)
                    box('COL_bin', None, b0, b1, L1, L1 + 1.0, v - 0.6, v + 0.6)
                if key == 'row_e':   # r6 §2.1 (photo 1): black drape wrapped round the column, floor to 3.1, folds
                    h = 0.55
                    box('FC_drape', M['sign_bg'], u - h, u + h, L1, GRILLE_TOP, v - h, v + h)
                    box('COL_drape', None, u - h, u + h, L1, GRILLE_TOP, v - h, v + h)
                    for dv in (-0.33, 0.0, 0.33):
                        box('FC_drape_fold', M['sign_bg'], u - h - 0.05, u - h, L1, GRILLE_TOP, v + dv - 0.07, v + dv + 0.07)

    # ---------------- closed walls (area 1 boundary, market, corridor, Starbucks, SE corner)
    # r5.2: corridor south side (market west wall) + market north wall clipped; corr_e_info shortened (see VS2)
    # r6.1 §3: the "M" station (u M_U0-M_U1, v VS2-M_VN) takes the corridor's widened south part back to the plan line
    # r6.7 M1: the M station is gone -> the corridor south wall runs west to U_W (src: r6.7-brief §3 C4 M1)
    wall('WL_corr_s', M['wall_paint'], [(U_W, VS2), (U_A, VS2)])
    wall('WL_corr_e_info', M['wall_paint'], [(U_B, 52.33), wuv('corr_e_info')[0]])
    wall('WL_market_n', M['wall_paint'], [(wuv('market_n')[0][0], VS2 - 0.1), wuv('market_n')[1]])
    # (r6.1: the r5.2 market west-end stub (11.3, 50.2)-(11.13, 50.82) lies inside the M station -> dropped)
    # r6.1 (user, r6cmp_p2_market): the market is widened toward the checkout side (photo 2 right): its south wall is the
    # plan's hall_w line (v 43.33) extended west to u 11.8 (replaces market_e v ~45.05 and hall_w; see build_market)
    # r6.7 M2: west part u 11.8 .. MK_JOG_U on MK_VS_W, jog north at MK_JOG_U (just west of the grille u 16.4) back to the
    # r6.1 line (src: r6.7-brief §3 C4 M2)
    wall('WL_market_s', M['wall_paint'], [(11.8, MK_VS_W), (MK_JOG_U, MK_VS_W), (MK_JOG_U, 43.33), (16.68, 43.33), (24.75, 43.31), (24.75, 45.35)])
    for k in ('corr_ne', 'shops_back_a', 'shops_back_b', 'shops_mid', 'shops_end',
              'hall_se', 'sw_vest_w'):
        wall('WL_' + k, M['wall_paint'], wuv(k))
    # r6 §6.1 / r7.0 C3: the plan's south facade (v ~0.1) lies south of main's ground glass (v 2.0) -> clip the SE /
    # restroom-block walls at SB_VL and close the unmodelled block behind the exterior's lit glazing (u 0.3-15.7) with a plain liner
    st = wuv('sb_top'); wall('WL_sb_top', M['wall_paint'], [(st[0][0], SB_VN2), (st[1][0], SB_VL)])   # r6.1: to the new north wall
    ss = wuv('sb_s'); wall('WL_sb_s', M['wall_paint'], ss[:-1] + [(ss[-1][0], SB_VL)])
    wall('WL_arc_w', M['wall_paint'], [(0.3, 5.65), (0.3, SB_VL), (ss[-1][0], SB_VL)], t=0.15)
    # north party liner (r5.1): straight at v 57.33 (face 57.255), inside the exterior's north wall (v 57.41-57.83).
    # r6.1 §1.1/1.2: the r5.1 portal (u 6.6-10.0) and BOOKSTORE front (u 11.0-16.2) are gone (plain liner); one open
    # gap u 6.0-9.5 up to the lobby ceiling LOBBY_CEIL (r6.6: 2.97, review-r6.5 H4) = the entry lobby <-> corridor opening (#42(b), photos 4/8)
    # r6.7 C2 (user g1/g2: "the grey wall / the right wall should not exist"): the liner u 2.45-11.5 (incl. the r6.2
    # opening u 9.2-12.8) is deleted; it stays solid from the purple wall XR_U east (src: r6.7-brief §3 C2)
    wall('WL_party', M['wall_paint'], [(XR_U, VLIN), (30.99, VLIN)], t=0.15)
    # Starbucks north ("west") wall: purple in the lounge (photo 11). r6.1 §2 option A: east of the return wall u SB_UR the
    # wall moves out to v SB_VN2 = 13.5 (plan's 10.45 m depth kept behind lane A's storefront); the western leg u 13.88 ..
    # SB_UR stays on the plan line (v ~10.6, next to shops_back_b) -> an L-shaped room
    a, b = wuv('sb_w')
    vr = a[1] + (b[1] - a[1]) * (SB_UR - a[0]) / (b[0] - a[0])            # plan line at u SB_UR
    wall('WL_sbw', M['wall_paint'], [(a[0], SB_VN2), (SB_UR, SB_VN2), (SB_UR, vr), b])
    seg('WL_sbw_face', M['purple'], (b[0], b[1] - 0.11), (SB_UR + 0.1, vr - 0.11), 0.02, L1, CEIL)
    seg('WL_sbw_face', M['purple'], (SB_UR + 0.11, vr - 0.1), (SB_UR + 0.11, SB_VN2 - 0.1), 0.02, L1, CEIL)
    seg('WL_sbw_face', M['purple'], (SB_UR + 0.1, SB_VN2 - 0.11), (33.5, SB_VN2 - 0.11), 0.02, L1, CEIL)
    # diagonal wall hall -> Starbucks with the double doorway (open)
    a, b = wuv('sb_diag'); L = seglen(a, b)
    d0 = seglen(a, P(1035, 795)); d1 = seglen(a, P(1070, 836))
    wall_gaps('WL_sbdiag', M['wall_paint'], a, b, [(d0, d1, 2.6, None, False)])
    # band south wall toward the NW court (plan y 893) with the plan's two double doors (closed glass)
    bs = wuv('band_s'); wall('WL_band_s', M['wall_paint'], bs[:3])
    gaps = []
    for x0, x1 in W['band_s']['doors_px_x']:
        g0, g1 = sorted([seglen(bs[2], P(x0, 893)), seglen(bs[2], P(x1, 893))])
        gaps.append((g0, g1, 2.4, M['glass'], True))
    wall_gaps('WL_band_s', M['wall_paint'], bs[2], bs[3], gaps)
    wall('WL_wa_n', M['wall_paint'], wuv('wa_n_liner'))
    # r6 §2.6 (photo 1, r4 elev_atrium): the plan kiosk is the glass elevator: glazed shaft to the ceiling, aluminium
    # mullions (2 bays per face + transom at 2.6), dark cab inside; collider as before
    k = wuv('kiosk'); us = [p[0] for p in k]; vs = [p[1] for p in k]
    u0, u1, v0, v1 = min(us), max(us), min(vs), max(vs)
    box('COL_kiosk', None, u0, u1, L1, L1 + 2.6, v0, v1)
    box('ELV_cab', M['dark_metal'], u0 + 0.35, u1 - 0.35, L1, L1 + 2.5, v0 + 0.35, v1 - 0.35)
    box('ELV_cab_light', M['light'], u0 + 0.4, u1 - 0.4, L1 + 2.5, L1 + 2.53, v0 + 0.4, v1 - 0.4)
    box('ELV_pit', M['floor_dark'], u0, u1, L1, L1 + 0.012, v0, v1)
    for a_, b_ in (((u0, v0), (u1, v0)), ((u1, v0), (u1, v1)), ((u1, v1), (u0, v1)), ((u0, v1), (u0, v0))):
        seg('ELV_glass', M['glass'], a_, b_, 0.03, L1, CEIL)
        for t_ in (0.0, 0.5, 1.0):
            p_ = frac(a_, b_, t_)
            box('ELV_mull', M['steel'], p_[0] - 0.05, p_[0] + 0.05, L1, CEIL, p_[1] - 0.05, p_[1] + 0.05)
        for y_ in (L1, L1 + 2.6, CEIL - 0.06):
            seg('ELV_rail', M['steel'], a_, b_, 0.08, y_, y_ + 0.06)

    build_shops(wuv)
    build_dining(Dn)
    build_nw(wuv)
    build_atm()
    build_market()
    build_mcounter()
    build_starbucks()
    build_sw()
    build_furniture()

# ------------------------------------------------------------------ r6 §3.1 market column slogans (photos 2/3)
SLOGANS = [((13.67, 49.68), (0, -1), ("IT'S GOOD", 'TO SEE', 'YOU')),
           ((17.06, 49.67), (0, -1), ('GOOD FOOD,', 'GOOD VIBES')),
           ((16.47, 46.95), (0, 1), ('NOURISH', 'TO', 'FLOURISH'))]
def market_slogan(c, size):
    """white lettering + white rules on the aisle face of a black market column (plan positions; (20.23, 49.66) plain)"""
    for (pu, pv), f, lines in SLOGANS:
        if math.hypot(c[0] - pu, c[1] - pv) > 0.2: continue
        h = size / 2; fv = f[1]; vf = c[1] + fv * (h + 0.004)
        ytop = 2.35
        for y in (ytop + 0.08, ytop - 0.2 * len(lines) - 0.1):
            box('MK_rule', M['trim_white'], c[0] - h + 0.08, c[0] + h - 0.08, y, y + 0.025, vf, vf + fv * 0.008)
        for k, ln in enumerate(lines):
            text('MK_slogan', M['sign_text'], ln, (c[0], vf + fv * 0.006), ytop - 0.2 * (k + 1), f, 0.11, 0.008)

# ------------------------------------------------------------------ food-court shops (photo 06)
SHOPS_A = [('TACO BELL', 1, 2), ('UBURGER', 3, 4), ('boost', 4, 4.5), ('KITCHEN', 4.5, 5), ('POPEYES', 5, 6), (None, 6, 7)]
def build_shops(wuv):
    F = wuv('shops_front_a'); B = wuv('shops_back_a')
    Fb = wuv('shops_front_b'); Bb = wuv('shops_back_b')
    def pt(L, t):
        i = int(t); f = t - i
        return L[i] if i >= len(L) - 1 else frac(L[i], L[i + 1], f)
    # counters along every front segment (red front, steel top) + fascia above + menu boards
    for Fl, Bl in ((F, B), (Fb, Bb)):
        for i in range(len(Fl) - 1):
            a, b = Fl[i], Fl[i + 1]
            if Fl is F and i == 0:      # (300,612)-(345,612): return wall, closed
                wall('SH_return', M['wall_paint'], [a, b]); continue
            off = left(a, b, 0.35)      # counter body sits just behind the front line (toward the kitchen)
            seg('SH_counter', M['neu_red'], add(a, off), add(b, off), 0.6, L1, L1 + 1.0)
            seg('SH_top', M['steel'], add(a, off), add(b, off), 0.66, L1 + 1.0, L1 + 1.05)
            seg('SH_kick', M['floor_dark'], add(a, off, 0.17), add(b, off, 0.17), 0.06, L1, L1 + 0.25)
            seg('COL_SH_counter', None, add(a, off), add(b, off), 0.6, L1, L1 + 2.0)
            seg('SH_fascia', M['wall_paint'], add(a, off), add(b, off), 0.25, 2.75, CEIL)
            seg('SH_cove', M['light'], add(a, off, 1.4), add(b, off, 1.4), 0.05, 2.72, 2.75)
            # menu boards hang behind the counter (photo 06)
            L = seglen(a, b); n = max(1, int(L / 1.6))
            for k in range(n):
                p0 = frac(a, b, (k + 0.15) / n); p1 = frac(a, b, (k + 0.85) / n)
                seg('SH_menu', M['sign_bg'], add(p0, off, 4.0), add(p1, off, 4.0), 0.05, 2.0, 2.6)
                seg('SH_menu_glow', M['light'], add(p0, off, 3.9), add(p1, off, 3.9), 0.02, 2.4, 2.55)
            # kitchen: dark back wall face + steel equipment line
            pa, pb = Bl[i], Bl[i + 1]
            seg('SH_kitchen', M['floor_dark'], add(pa, left(pa, pb, -0.12)), add(pb, left(pa, pb, -0.12)), 0.03, L1, 2.75)
            seg('SH_equip', M['steel'], frac(a, pa, 0.72), frac(b, pb, 0.72), 0.6, L1, L1 + 0.95)
        # dividers between shops (each front vertex to its back vertex)
        for i in range(1, len(Fl) - 1):
            wall('SH_div', M['wall_paint'], [Fl[i], Bl[i]])
        wall('SH_div', M['wall_paint'], [Fl[-1], Bl[-1]])
        if Fl is Fb: wall('SH_div', M['wall_paint'], [Fl[0], Bl[0]])
    # extra dividers inside the long segment 488->606 (boost | Kitchen) and the right group (3 shops)
    m = frac(F[4], F[5], 0.5); mb = frac(B[4], B[5], 0.5); wall('SH_div', M['wall_paint'], [m, mb])
    for t in (1 / 3, 2 / 3): wall('SH_div', M['wall_paint'], [frac(Fb[0], Fb[1], t), frac(Bb[0], Bb[1], t)])
    # r6 §2.2: the r5 names (TACO BELL, UBURGER, boost, KITCHEN, POPEYES; older photos) are gone; the current tenants
    # are on the storefront sign band (build_storefront)
    build_storefront()

# r6 §2.1-2.3 (photo 1): one straight storefront on the row_e column line: roll-down steel grilles between the columns
# (black drapes round the columns, see the column loop), a lit sign band per bay above 3.1, a lower acoustic ceiling
# over the shop-front strip, queue stanchions in front, the plan's counters stay behind the grille.
# Bays between the row_e columns (v): only the names readable in photo 1 are written; the others are plain dark bands.
BAY_SIGNS = {(34.95, 40.98): [("Sal's PIZZA", 'trim_white', 'neu_red', 0.5)],
             (28.97, 34.95): [('JUICYGREENS', 'teal', 'sign_text', 0.72), ("d'angelo", 'sb_green', 'sign_text', 0.25)],
             # r6.1 §4: the next three bays south, plain dark band + white letters (no logos). Sources: OSM POIs Kigo
             # Kitchen (21.1, 25.7), Popeyes (22.0, 21.6), "Chaat House" (22.7, 16.2); NEU News 2026-01-30 ("Kigo Kitchen
             # next to Popeyes"; Choolaah Indian BBQ replaced Chaat House)
             (22.95, 28.97): [('KIGO KITCHEN', 'sign_bg', 'sign_text', 0.5)],
             (16.93, 22.95): [('POPEYES', 'sign_bg', 'sign_text', 0.5)],
             (10.86, 16.93): [('CHOOLAAH', 'sign_bg', 'sign_text', 0.5)]}
def build_storefront():
    rows = sorted(v for _, v in J['columns']['row_e']['uv'])
    gu = GRILLE_U; h = 0.55; S = M['steel']
    spans = [(rows[i], rows[i + 1]) for i in range(len(rows) - 1)] + [(rows[-1], 43.43)]
    for (va, vb) in spans:
        if vb > 43.0: continue    # r6.7 M2: the north bay (40.98-43.43) is behind the market's jog wall (src: r6.7-brief §3 C4 M2)
        g0, g1 = va + h, (vb - h if vb < 43.0 else vb)
        L = g1 - g0; n = int(L / 0.15)
        for k in range(n + 1):        # vertical bars (0.15 m pitch)
            vv = g0 + L * k / n
            box('FC_grille_bar', S, gu - 0.015, gu + 0.015, L1, GRILLE_TOP - 0.12, vv - 0.012, vv + 0.012)
        for y in (L1, L1 + 1.0, L1 + 2.0):
            box('FC_grille_rail', S, gu - 0.02, gu + 0.02, y, y + 0.04, g0, g1)
        box('FC_grille_box', M['dark_metal'], gu - 0.12, gu + 0.12, GRILLE_TOP - 0.12, GRILLE_TOP, g0, g1)
        seg('COL_grille', None, (gu, g0), (gu, g1), 0.1, L1, L1 + 2.2)
        # sign band (3.1 .. 3.5) per bay; lit strip under it
        e0, e1 = (va + 0.05, vb - 0.05) if vb < 43.0 else (va, vb)
        signs = next((v_ for k_, v_ in BAY_SIGNS.items() if abs(k_[0] - va) < 0.1 and abs(k_[1] - vb) < 0.1), [])
        box('FC_band', M['sign_bg'], gu - 0.06, gu + 0.06, GRILLE_TOP, FRONT_CEIL, e0, e1)
        box('FC_band_glow', M['light'], gu - 0.08, gu - 0.06, GRILLE_TOP, GRILLE_TOP + 0.03, e0, e1)
        for (name, bg, fg, t) in signs:
            vc = va + (vb - va) * t
            w = 2.6 if len(name) > 9 else 2.0
            box('FC_sign', M[bg], gu - 0.1, gu - 0.06, GRILLE_TOP + 0.04, FRONT_CEIL - 0.04, vc - w / 2, vc + w / 2)
            text('FC_sign_name', M[fg], name, (gu - 0.105, vc), GRILLE_TOP + 0.1, (-1, 0), 0.22 if len(name) < 12 else 0.2, 0.01)
    # lower white acoustic ceiling over the shop-front strip (u 13.5 .. grille) + its edge drop with a cove light (§2.5)
    vlo, vhi = rows[0] - 0.4, MK_VS_W - 0.1     # r6.7 M2: ends at the market's moved south wall (was 43.43)
    box('CE_front', M['ceiling'], FRONT_U0, gu + 0.06, FRONT_CEIL, FRONT_CEIL + 0.03, vlo, vhi)
    box('CE_front_edge', M['ceiling'], FRONT_U0 - 0.04, FRONT_U0, FRONT_CEIL, CEIL, vlo, vhi)
    box('CE_front_cove', M['light'], FRONT_U0 - 0.08, FRONT_U0 - 0.04, CEIL - 0.06, CEIL - 0.04, vlo, vhi)
    box('FC_band_back', M['wall_paint'], gu + 0.06, gu + 0.1, FRONT_CEIL, CEIL, vlo, vhi)
    for k in range(int((vhi - vlo) / 3.0)):
        inst('dl', (FRONT_U0 + gu) / 2, vlo + 1.5 + 3.0 * k, FRONT_CEIL - 0.02)
    # queue stanchions (steel posts 1.0 m, black belts) 2.1 m in front of the grille; not in the bay with the elevator
    su = gu - 2.1
    for (va, vb) in spans[1:-1]:
        posts = [va + 1.3 + (vb - va - 2.6) * k / 4 for k in range(5)]
        for vv in posts:
            cyl('FC_stanchion', S, su, vv, 0.03, L1, L1 + 1.0, 6)
            cyl('FC_stanchion_base', S, su, vv, 0.17, L1, L1 + 0.03, 8)
        box('FC_belt', M['sign_bg'], su - 0.01, su + 0.01, L1 + 0.86, L1 + 0.93, posts[0], posts[-1])
        seg('COL_stanchions', None, (su, posts[0]), (su, posts[-1]), 0.1, L1, L1 + 1.0)
    # A-frame sign at Sal's, in front of the first drape (photo 1)
    au, av = gu - 1.0, 35.0
    for d in (-1, 1):
        box('FC_aframe', M['sign_bg'], au + d * 0.12 - 0.02, au + d * 0.12 + 0.02, L1, L1 + 1.05, av - 0.3, av + 0.3)
    box('FC_aframe_poster', M['trim_white'], au - 0.16, au - 0.14, L1 + 0.25, L1 + 0.95, av - 0.25, av + 0.25)
    box('COL_aframe', None, au - 0.2, au + 0.2, L1, L1 + 1.0, av - 0.3, av + 0.3)

# ------------------------------------------------------------------ dining (area 4), West Addition, green stair
def build_dining(Dn):
    C = M['carpet']
    pu = lambda k, i: Dn[k]['uv'][i]
    # carpet: band between row_m and row_H + the WA
    u_band0 = P(0, 897)[0] - 0.5
    for r in ((0.0, u_band0, 10.6, 41.0),):
        box('FL_carpet', C, r[0], r[1], L1, L1 + 0.006, r[2], r[3])
    for r in ((-11.4, 0.0, 16.6, 40.85), (-4.3, 0.0, 10.7, 16.6)):
        box('FL_carpet', C, r[0], r[1], L1 - 0.1, L1 + 0.006, r[2], r[3])
    # levels from the plan: pit (dashed rect) + band at L1; rims + bump at RIM (street doors)
    (pu0, pv0), (pu1, pv1) = pu('pit_px', 0), pu('pit_px', 1)       # px (477,1097) -> (892,1192)
    pit_u_top, pit_u_bot = pu0, pu1                                   # ~ -0.9, ~ -5.2
    pit_v_n, pit_v_s = pv0, pv1                                       # ~ 35.0 (north side), ~ 16.3 (south side)
    ramp_v1, ramp_v0 = P(362, 0)[1], P(385, 0)[1]                     # ramp lane (plan 'DN' along the north glass)
    ramp_u_hi, ramp_u_lo = P(0, 1028)[0], P(0, 1170)[0]
    U_STEP_TOP = pit_u_bot                                            # bump steps: top edge at the 'DN' line y 1192
    # r6 §5.1 (photos 6/7): the WA is 2 risers (WA_RIM 0.45) above the pit, not 4
    U_RIMR_TOP = -0.9 - WA_N * GOING                                  # right-rim steps end at the band edge u -0.9
    # raised zones (WA_RIM): bump + rims, clipped to the exterior's WA glass
    vbump0, vbump1 = 16.6, P(462, 0)[1]
    RIMS = [('bump', -11.4, U_STEP_TOP, vbump0, vbump1),
            ('rim_l_s', -11.4, -4.2, pit_v_n, 40.85),
            ('rim_l_n', -4.2, pit_u_top, pit_v_n, ramp_v0 - 0.1),
            ('rim_r', -4.3, U_RIMR_TOP, 10.75, pit_v_s)]
    for n, u0, u1, v0, v1 in RIMS:
        walk(n, u0, u1, v0, v1, WA_RIM)
        box('FL_rim', C, u0, u1, L1, WA_RIM, v0, v1)
    # bump steps DN into the pit (plan line y 1192, x 485-913); r6 §5.4: light stone treads, lit stainless nosings
    steps('ST_bump', U_STEP_TOP, +1, vbump0 + 0.05, pit_v_n - 0.05, M['floor_tile'], top=WA_RIM, n=WA_N, lit=True)
    # right rim: steps DN toward the band (photo 02 riser + rail at H column 883)
    steps('ST_rimr', U_RIMR_TOP, +1, 10.8, pit_v_s - 0.05, M['floor_tile'], top=WA_RIM, n=WA_N, lit=True)
    # (r5.1: the r5 left-rim steps were inferred, not drawn on the plan -> removed; the north rim is reached by the WA
    #  ramp and from the bump)
    guard('GR_riml_e', (pit_u_top, pit_v_n), (U_STEP_TOP + 0.05, pit_v_n), WA_RIM)
    guard('GR_riml_n', (pit_u_top, pit_v_n), (pit_u_top, ramp_v0 - 0.1), WA_RIM)
    guard('GR_ramp_e', (-4.2, ramp_v0 - 0.05), (ramp_u_hi, ramp_v0 - 0.05), L1 + 0.0)
    guard('GR_rimr_w', (U_RIMR_TOP, pit_v_s), (-4.3, pit_v_s), WA_RIM)
    guard('GR_bump_n', (U_STEP_TOP, vbump0), (-4.3, vbump0), WA_RIM)
    # ramp along the north glass (plan 'DN', px 362-385 x 1028-1170): L1 at the hall end -> WA_RIM at the WA end
    ramp('ramp_wa', (ramp_u_hi, (ramp_v0 + ramp_v1) / 2), (ramp_u_lo, (ramp_v0 + ramp_v1) / 2), ramp_v1 - ramp_v0, L1, WA_RIM)
    walk('ramp_end', -4.2 - 0.0, ramp_u_lo + 0.01, ramp_v0, 40.85, WA_RIM)
    n = 8
    for k in range(n):
        ua = ramp_u_hi + (ramp_u_lo - ramp_u_hi) * k / n; ub = ramp_u_hi + (ramp_u_lo - ramp_u_hi) * (k + 1) / n
        box('RAMP', M['wall_paint'], min(ua, ub), max(ua, ub), L1, L1 + (WA_RIM - L1) * (k + 1) / n, ramp_v0, ramp_v1)
    seg('COL_ramp_glassside', None, (ramp_u_hi, 40.95), (-11.4, 40.95), 0.2, L1, 3.0)
    for v in (ramp_v1 + 0.05,):
        for k in range(n):
            ua = ramp_u_hi + (ramp_u_lo - ramp_u_hi) * k / n; ub = ramp_u_hi + (ramp_u_lo - ramp_u_hi) * (k + 1) / n
            yk = L1 + (WA_RIM - L1) * (k + 0.5) / n + 0.9
            box('RAMP_rail', M['steel'], min(ua, ub), max(ua, ub), yk - 0.04, yk, v - 0.025, v + 0.025)
    # r6 §5.2: the r5 hanging disc pendants are replaced by the flush lights of the wood ceiling
    build_wa_ceiling()
    # green glass stair (photo 03): flight 1 (foot at the plan 'UP', px 455,880) rising west to the landing, then
    # flight 2 north to the left mezzanine strip (slab edge v 39.0); flight 2 is visual + gated (2nd floor out of scope)
    f1_u0, f1_u1 = 9.0, 5.1; sv0, sv1 = 34.7, 36.2
    land_u0, land_u1 = 3.3, 5.1; Y1 = 2.30
    ramp('gs_f1', (f1_u0, (sv0 + sv1) / 2), (f1_u1, (sv0 + sv1) / 2), sv1 - sv0, L1, Y1)
    walk('gs_landing', land_u0, land_u1, sv0, sv1, Y1)
    nr = 13
    for k in range(nr):
        ua = f1_u0 - (f1_u0 - f1_u1) * k / nr; ub = f1_u0 - (f1_u0 - f1_u1) * (k + 1) / nr
        yk = L1 + (Y1 - L1) * (k + 1) / nr
        box('GS_tread', M['glass'], ub, ua, yk - 0.05, yk, sv0, sv1)
        box('GS_tread_glow', M['accent_mint'], ub, ub + 0.03, yk - 0.05, yk - 0.01, sv0, sv1)
    box('GS_landing', M['glass'], land_u0, land_u1, Y1 - 0.08, Y1, sv0, sv1)
    box('GS_landing_glow', M['accent_mint'], land_u0, land_u1, Y1 - 0.11, Y1 - 0.08, sv0, sv1)
    nr2 = 12; f2_v0, f2_v1 = sv1, 39.0
    for k in range(nr2):
        va = f2_v0 + (f2_v1 - f2_v0) * k / nr2; vb = f2_v0 + (f2_v1 - f2_v0) * (k + 1) / nr2
        yk = Y1 + (SLAB - Y1) * (k + 1) / nr2
        box('GS_tread', M['glass'], land_u0, 4.6, yk - 0.05, yk, va, vb)
        box('GS_tread_glow', M['accent_mint'], land_u0, 4.6, yk - 0.05, yk - 0.01, va, va + 0.03)
    # stringers + glass balustrades
    for v in (sv0 - 0.05, sv1 + 0.05):
        for k in range(nr):
            ua = f1_u0 - (f1_u0 - f1_u1) * k / nr; ub = f1_u0 - (f1_u0 - f1_u1) * (k + 1) / nr; yk = L1 + (Y1 - L1) * (k + 1) / nr
            box('GS_stringer', M['steel'], ub, ua, yk - 0.3, yk - 0.05, v - 0.04, v + 0.04)
            box('GS_balus', M['glass'], ub, ua, yk, yk + 1.0, v - 0.015, v + 0.015)
            box('GS_hand', M['steel'], ub, ua, yk + 0.95, yk + 1.0, v - 0.03, v + 0.03)
        seg('COL_gs_side', None, (f1_u0 + 0.3, v), (land_u0, v), 0.15, L1, Y1 + 1.8)
    for u in (land_u0 - 0.05, 4.65):
        for k in range(nr2):
            va = f2_v0 + (f2_v1 - f2_v0) * k / nr2; vb = f2_v0 + (f2_v1 - f2_v0) * (k + 1) / nr2; yk = Y1 + (SLAB - Y1) * (k + 1) / nr2
            box('GS_stringer', M['steel'], u - 0.04, u + 0.04, yk - 0.3, yk - 0.05, va, vb)
            box('GS_balus', M['glass'], u - 0.015, u + 0.015, yk, yk + 1.0, va, vb)
    box('GS_under', M['steel'], land_u0, land_u1, Y1 - 0.4, Y1 - 0.11, sv0 + 0.1, sv1 - 0.1)
    seg('COL_gs_landing_w', None, (land_u0 - 0.1, sv0), (land_u0 - 0.1, sv1), 0.15, Y1 - 0.5, Y1 + 1.8)
    # closed glass gate at the foot of flight 2 (2nd floor not built in r5)
    seg('GS_gate', M['glass'], (land_u0, sv1 + 0.02), (4.6, sv1 + 0.02), 0.04, Y1, Y1 + 1.05)
    seg('GS_gate_frame', M['steel'], (land_u0, sv1 + 0.02), (4.6, sv1 + 0.02), 0.06, Y1 + 1.0, Y1 + 1.06)
    seg('COL_gs_gate', None, (land_u0 - 0.1, sv1 + 0.05), (land_u1, sv1 + 0.05), 0.15, Y1 - 0.5, Y1 + 1.8)
    # block walking under flight 1's high end / landing
    seg('COL_gs_under', None, (f1_u1 + 0.8, sv0 + 0.2), (land_u0, sv0 + 0.2), 0.1, L1, Y1 - 0.6)
    seg('COL_gs_under2', None, (f1_u1 + 0.8, sv1 - 0.2), (land_u0, sv1 - 0.2), 0.1, L1, Y1 - 0.6)
    seg('COL_gs_under3', None, (land_u0, sv0 + 0.2), (land_u0, 39.0), 0.1, L1, 2.0)

# ------------------------------------------------------------------ NW: corridor (08/09), canopy vestibule, 180-deg stair
def W_doors(key):
    return J['walls'][key].get('doors_px_y', [])

def build_nw(wuv):
    """r5.1 corridor, after the user's walk-through: enter at the red-canopy 'diamond' (steps down inside) -> on the LEFT
    (north wall): NU tunnel portal to Ell Hall, Campus Store (BOOKSTORE, photo 08), info desk + map walls (photos 08/09)
    -> exit vestibule at the east end (plan px 25-100 x 232-405), exterior glass facing Mugar Life Sciences."""
    D = M['floor_dark']
    cu0 = P(0, 1027)[0]
    ui, uo = P(0, 405)[0], P(0, 232)[0]                   # exit vestibule inner glass ~31.0, outer glass ~38.8
    cv0 = P(100, 0)[1]                                     # 52.3
    vxn = P(25, 0)[1]                                      # vestibule north wall ~55.7
    # r6.1 §1.1: the r5 canopy vestibule (plan diamond u 2.45-4.81, v 51.95-57.255) is now the corridor's west end (the
    # canopy door moved north, #42(a)): dark corridor floor/ceiling from the E1 liner u 2.45; §3: M station u M_U0-M_U1
    # r6.7 C2/C4: west of XR_U and north of V_ENT the entry lobby / vestibule floors take over (no double floors); the M1
    # area (u 10.7-14.1, v 50.2-53.6) is corridor again; the strip south of V (stair-room door) is corridor floor to VS2
    box('FL_corr', D, 7.4, XR_U, L1, L1 + 0.006, VS2, V_ENT)                 # src: r6.7-brief §3 C2 (strip south of V)
    box('FL_corr', D, XR_U, U_B, L1, L1 + 0.006, VS2 + 0.1, VF)             # src: r6.7-brief §3 C2/C4 M1
    box('FL_corr', D, U_B, ui, L1, L1 + 0.006, cv0, VF)
    box('FL_exit', M['floor_tile'], ui, uo, L1, L1 + 0.006, cv0, vxn)
    # (r6.7: the two west stripes u 4.0-9.25 lay in the new vestibule / lobby -> dropped; the lobby has its own carpet strips)
    for k, (u, v, lu, mat) in enumerate([(12.5, 55.6, 1.6, 'floor_tile'), (15.0, 54.6, 3.0, 'neu_red'),
                                         (17.5, 51.4, 2.2, 'neu_red'), (19.5, 53.0, 2.2, 'floor_tile'), (22.5, 55.2, 2.8, 'neu_red'),
                                         (24.0, 51.2, 2.5, 'floor_tile'), (26.0, 53.4, 2.5, 'neu_red'), (29.0, 55.0, 1.6, 'floor_tile')]):
        box('FL_stripe', M[mat], u - lu / 2, u + lu / 2, L1, L1 + 0.009, v - 0.2, v + 0.2)
    # dropped white ceiling + red bands along both sides (photos 08/09), following the r5.2 width and the M station
    # r6.7 C2: corridor ceiling + red bulkheads clipped to u >= XR_U (the entry ceilings cover u < XR_U, v > V); the
    # E1 bulkhead (u 2.45-3.45) is gone; the strip south of V gets the corridor ceiling, a white fascia closes its open
    # south edge (VS2, toward the band) up to the slab; the M1 area is plain corridor ceiling
    box('CE_corr', M['ceiling'], 7.4, XR_U, 3.3, 3.35, VS2, V_ENT)                           # src: r6.7-brief §3 C2
    box('CE_corr', M['ceiling'], XR_U, U_B, 3.3, 3.35, VS2, VLIN)                            # src: r6.7-brief §3 C2/C4 M1
    box('CE_corr', M['ceiling'], U_B, ui, 3.3, 3.35, cv0 - 1.0, VLIN)
    box('CE_corr_fascia', M['wall_paint'], 7.4, U_W, 3.0, CEIL, VS2 - 0.02, VS2)              # src: r6.7-brief §3 C2 (L)
    box('CE_corr_red', M['neu_red'], XR_U, ui, 3.0, 3.3, VF - 1.0, VF)                        # src: r6.7-brief §3 C2
    for u0_, u1_, v0_ in ((XR_U, U_A, VS2 + 0.1), (U_B, ui, cv0)):                           # src: r6.7-brief §3 C2/C4 M1
        box('CE_corr_red', M['neu_red'], u0_, u1_, 3.0, 3.3, v0_, v0_ + 1.0)
    # white fascia at u = XR_U over v V .. the liner face, lobby ceiling LOBBY_CEIL up to the corridor ceiling 3.30
    box('CE_corr_fascia', M['wall_paint'], XR_U, XR_U + 0.02, LOBBY_CEIL, 3.3, V_ENT, VF)      # src: r6.7-brief §3 C2
    for k in range(2, 6):                      # r6.7: the two western strips (u 4.35-11.55) were over the new lobby
        u = 2.45 + 3.4 + k * 4.2
        rows = (52.6, 55.2) if u < U_A - 1.5 else (54.6,)
        for vr in rows:
            box('CE_corr_strip', M['light'], u - 1.5, u + 1.5, 3.28, 3.3, vr, vr + 0.12)
    box('CE_exit', M['ceiling'], ui, uo, 3.0, 3.05, cv0, vxn)
    # ---- north wall, west -> east (left-hand side walking east from the entry lobby opening, u 6.0-9.5)
    # (1)/(2) r6.1 §1.1: the r5.1 tunnel portal (TUN_*, u 6.6-10.0) and BOOKSTORE front (BK_*, u 11.0-16.2) are removed;
    #     the portal now stands north of the lobby (build_entry) and the BOOKSTORE Curry door in the lobby's north wall.
    # (3) teal "i" pillar + white info desk (photos 08/09)
    pi0, pi1 = 16.6, 17.5
    box('INFO_pillar', M['teal'], pi0, pi1, L1, 3.3, VF - 0.9, VF)
    box('COL_info_pillar', None, pi0, pi1, L1, 3.0, VF - 0.9, VF)
    wdisc('INFO_i_disc', M['trim_white'], (pi0 + pi1) / 2, VF - 0.9, 1.85, 0.36, (0, -1), 0.01)
    box('INFO_i', M['teal'], (pi0 + pi1) / 2 - 0.05, (pi0 + pi1) / 2 + 0.05, 1.55, 1.95, VF - 0.93, VF - 0.91)
    box('INFO_i', M['teal'], (pi0 + pi1) / 2 - 0.05, (pi0 + pi1) / 2 + 0.05, 2.02, 2.12, VF - 0.93, VF - 0.91)
    d0, d1, dv0, dv1 = 17.9, 22.6, VF - 1.75, VF - 1.05
    box('INFO_desk', M['trim_white'], d0, d1, L1, L1 + 1.1, dv0, dv1)
    cyl('INFO_desk_end', M['trim_white'], d0, (dv0 + dv1) / 2, 0.35, L1, L1 + 1.1, 12)
    box('INFO_desk_cove', M['light'], d0, d1, L1 + 0.02, L1 + 0.06, dv0 - 0.02, dv0)
    box('COL_info_desk', None, d0 - 0.35, d1, L1, L1 + 1.1, dv0, dv1)
    # (4) teal patterned map wall with a red column (photo 08)
    m0, m1 = pi1, 23.2
    # r6.2 (brief R16, report §4): r6's purple "Campus Crossroads" here (u 17.5-20.4) is refuted by the photo-4 re-solve;
    # this part returns to the teal map wall (photos 08/09; material swap only). The "Campus / Crossroads" letters moved to
    # the lobby's purple wall (build_entry)
    mc0 = 21.0
    box('MAP_xroads', M['teal'], m0, 20.4, L1, 3.0, VF - 0.03, VF)
    box('MAP_wall', M['teal'], mc0, m1, L1, 3.0, VF - 0.03, VF)
    for k in range(4):
        uu = mc0 + 0.3 + k * (m1 - mc0 - 0.6) / 3
        box('MAP_street', M['wall_paint'], uu - 0.03, uu + 0.03, 0.9 + 0.1 * (k % 3), 2.8, VF - 0.045, VF - 0.03)
    for y in (1.2, 1.7, 2.3):
        box('MAP_street', M['wall_paint'], mc0 + 0.2, m1 - 0.2, y, y + 0.04, VF - 0.045, VF - 0.03)
    box('MAP_col', M['neu_red'], 20.4, 21.0, L1, 3.3, VF - 0.35, VF)
    box('COL_map_col', None, 20.4, 21.0, L1, 3.0, VF - 0.35, VF)
    # (5) dark circles wall above a maple counter + wood panel (photo 09)
    g0, g1 = 23.4, 27.2
    box('INFO_circles', D, g0, g1, L1 + 1.0, 3.0, VF - 0.03, VF)
    for k in range(6):
        u = g0 + 0.5 + (g1 - g0 - 1.0) * k / 5; y = 1.6 + 0.5 * (k % 3)
        wdisc('INFO_ring', M['wall_paint'], u, VF, y, 0.42, (0, -1), 0.035, 12)
        wdisc('INFO_ring', D, u, VF, y, 0.36, (0, -1), 0.045, 12)
    box('INFO_counter', M['wood_light'], g0, g1, L1, L1 + 1.0, VF - 0.65, VF)
    box('COL_info_counter', None, g0, g1, L1, L1 + 1.0, VF - 0.65, VF)
    box('INFO_woodpanel', M['wood_light'], g1, g1 + 0.6, L1, 3.0, VF - 0.05, VF)
    # (6) big circular campus map on teal (photo 09; stylised impression only)
    b0, b1 = 27.8, 30.8
    box('MAP2_wall', M['teal'], b0, b1, L1, 3.0, VF - 0.03, VF)
    mc = (b0 + b1) / 2
    wdisc('MAP2_disc', M['sign_bg'], mc, VF, 1.6, 1.25, (0, -1), 0.04, 20)
    for y in (1.0, 1.35, 1.7, 2.05):
        w = math.sqrt(max(0.0, 1.2 ** 2 - (y - 1.6) ** 2))
        box('MAP2_street', M['wall_paint'], mc - w, mc + w, y, y + 0.03, VF - 0.06, VF - 0.045)
    for du in (-0.7, 0.0, 0.7):
        h = math.sqrt(max(0.0, 1.2 ** 2 - du ** 2))
        box('MAP2_street', M['wall_paint'], mc + du - 0.015, mc + du + 0.015, 1.6 - h, 1.6 + h, VF - 0.06, VF - 0.045)
    # ---- exit vestibule (plan px 25-100 x 232-405): inner glass screen with a doorway, exterior glass + exit door
    #      (faces east = Mugar Life Sciences; Dodge Hall's ramp on its left). Daylight panel behind the exterior glass
    #      (the exterior module continues the building there, see requests.md).
    a, b = wuv('exit_inner')            # (ui, 55.75) -> (ui, 52.35)
    wall_gaps('VX_inner', M['steel'], a, b, [(0.0, 1.4, None, M['glass'], True), (1.4, 2.6, 2.6, None, False), (2.6, seglen(a, b), None, M['glass'], True)], y1=3.0, t=0.08)
    a, b = wuv('exit_outer')
    wall_gaps('VX_outer', M['steel'], a, b, [(0.0, 1.0, None, M['glass'], True), (1.0, 2.6, 2.4, M['glass'], True), (2.6, seglen(a, b), None, M['glass'], True)], y1=3.0, t=0.08)
    pd = frac(a, b, 1.8 / seglen(a, b))
    box('VX_door_bar', M['steel'], pd[0] - 0.1, pd[0] - 0.06, 1.0, 1.05, pd[1] - 0.7, pd[1] + 0.7)
    box('VX_daylight', M['light'], uo + 0.5, uo + 0.55, L1, 3.0, cv0, vxn)
    box('VX_exit_sign', M['accent_green'], ui - 0.1, ui - 0.05, 2.65, 2.9, (cv0 + vxn) / 2 - 0.3, (cv0 + vxn) / 2 + 0.3)
    for key, mat in (('exit_vest_n', M['wood']), ('exit_vest_s', M['wood'])):
        a, b = wuv(key); L = seglen(a, b)
        gaps = []
        for y0_, y1_ in W_doors(key):
            g = sorted([abs(P(0, y0_)[0] - a[0]), abs(P(0, y1_)[0] - a[0])])
            gaps.append((g[0], g[1], 2.2, mat, True))
        wall_gaps('WL_' + key, M['wall_paint'], a, b, gaps, y1=3.0)
    # ---- canopy vestibule (plan 'diamond', clipped to the exterior E1 face u 2.3). r5.3: flat at L1 (the user: no stairs
    #      inside the canopy door; lane A handles that entrance), glass screen with the 2.4 m opening into the corridor
    # r6.1 §1.1: E1 inner liner closed (plain; lane A's canopy door at v 52 moves north, #42(a)); the vestibule, its
    # screen, brick + plaque and mat moved north of the party liner (build_entry)
    # r6.7 C3: WL_e1 is the frame of the outer door group again: gap DOOR_V (52.92-56.22), pieces S and N of it stay
    wall_gaps('WL_e1', M['wall_paint'], (2.45, 51.9), (2.45, VLIN), [(DOOR_V[0] - 51.9, DOOR_V[1] - 51.9, None, None, False)], t=0.15)
    build_entry()
    # 180-deg two-flight stair next to the canopy entrance (plan grey stair, px 100-185 x 917-1090; clipped to u >= 2.3)
    u0, u1, v0, v1 = 2.35, 7.3, 48.1, 51.9
    wall('NS_wall', M['wall_paint'], [(u1, v0), (u0, v0)], y1=6.6)
    wall('NS_wall', M['wall_paint'], [(u0, v1), (u1, v1)], y1=6.6)
    wall('NS_wall', M['wall_paint'], [(u0 + 0.1, v0), (u0 + 0.1, v1)], y1=6.6)
    dv0, dv1 = P(137, 0)[1], P(117, 0)[1]
    wall_gaps('NS_front', M['wall_paint'], (u1, v0), (u1, v1), [(dv0 - v0, dv1 - v0, 2.4, None, False)], y1=6.6)
    box('NS_ceiling', M['ceiling'], u0, u1, 6.6, 6.7, v0, v1)
    vm = (v0 + v1) / 2
    YM = 2.15
    # flight A (entry side, v vm..v1): rises -u from u 6.3 (L1) to 3.5 (YM); mid landing u 2.45..3.5; flight B (v v0..vm)
    # rises +u to the upper landing at F1 4.3 with a closed door (2nd floor out of scope)
    ramp('ns_a', (6.3, (vm + v1) / 2), (3.5, (vm + v1) / 2), v1 - vm - 0.15, L1, YM)
    walk('ns_mid', 2.45, 3.5, v0 + 0.1, v1 - 0.1, YM)
    ramp('ns_b', (3.5, (v0 + vm) / 2), (6.3, (v0 + vm) / 2), vm - v0 - 0.15, YM, SLAB)
    walk('ns_top', 6.3, u1 - 0.1, v0 + 0.1, vm - 0.05, SLAB)
    for (ua, ub, ya, yb, va, vb) in ((6.3, 3.5, L1, YM, vm + 0.08, v1 - 0.1), (3.5, 6.3, YM, SLAB, v0 + 0.1, vm - 0.08)):
        nrr = 10
        for k in range(nrr):
            pa = ua + (ub - ua) * k / nrr; pb = ua + (ub - ua) * (k + 1) / nrr; yk = ya + (yb - ya) * (k + 1) / nrr
            box('NS_tread', M['floor_tile'], min(pa, pb), max(pa, pb), yk - 0.2, yk, va, vb)
    box('NS_mid', M['floor_tile'], 2.45, 3.5, YM - 0.25, YM, v0 + 0.1, v1 - 0.1)
    box('NS_top', M['floor_tile'], 6.3, u1 - 0.1, SLAB - 0.3, SLAB, v0 + 0.1, vm - 0.05)
    box('NS_div', M['wall_paint'], 3.5, 6.3, L1, SLAB + 1.0, vm - 0.06, vm + 0.06)
    seg('COL_ns_div', None, (3.5, vm), (6.3, vm), 0.12, L1, SLAB + 1.8)
    seg('COL_ns_div2', None, (6.3, vm), (u1, vm), 0.12, SLAB - 0.4, SLAB + 1.8)
    guard('GR_ns_top', (6.3, vm - 0.05), (u1 - 0.15, vm - 0.05), SLAB)
    box('NS_door', M['wood'], u1 - 0.2, u1 - 0.12, SLAB, SLAB + 2.1, v0 + 0.3, vm - 0.3)    # closed door to the 2nd floor
    box('NS_rail', M['steel'], 3.5, 6.3, SLAB + 0.15, SLAB + 0.2, vm - 0.1, vm - 0.07)
    seg('COL_ns_div3', None, (6.3, vm), (u1, vm), 0.12, L1, 2.6)                             # no walking under the top landing

# ------------------------------------------------------------------ r6.1 §1 red-canopy entry group (photos 4, 8) — IF-1
def prism(name, mat, poly, y0, y1):
    return G.uprism(nm(name), mat, poly, y0, y1)

def build_entry():
    """Red-canopy entrance north of the party liner, r6.2 (r6.2-brief Task C; entrance-r6.2-research.md = "report"). All
    positions relative to V_ENT (57.40 = the party liner's north face): vestibule (outer doors DOOR_V on the west face between
    a S and a N stone pier; beige brick south wall + plaque on v = V_ENT; ribbed mat) -> inner screen polyline (SE pier,
    frontal ELEVATORS leaf, 4-leaf sliding unit with a 1.70 m opening, N fixed glass, NW pier; report §3.3) -> entry lobby
    (band A u ..EAST_U for v V..V+5.6 open east to a red backdrop; band B u ..XR_U to V_P) with the Campus Crossroads desk
    and purple wall (report §4), the CSC west wall (report §5.2) and the open red CSC portal frame PORTAL_V0..V_P (no
    collider across u 2.7-6.0). Lobby <-> corridor through the liner opening OPEN_U; bottle filler on the liner's north face.
    r6.7 (r6.7-brief §2/§3): V_ENT 51.95 (= the stair room NS_wall), so the vestibule is the corridor's west end; the
    lobby is open to the corridor (no liner u < XR_U, no east backdrop); the filler wall stands on v = V, u FILL_U."""
    e = V_ENT; S = M['steel']
    bv = e + 0.05                              # r6.7: brick face on the NS_wall north face (v 52.0; src: r6.7-brief §3 C2)
    # ---- (r6.2 C2: the r6.1 south mass + stub and its EN_filler are gone: the brick is on the liner's north face)
    # beige brick face u 2.45-6.95 on v = V (src: report §3.3, photo 4 right wall up to the SE pier) + joints every 0.3
    # (C0 reserve (c) not needed: (a) alone pays for r6.2)
    box('EN_brick', M['wood_light'], 2.45, SCR_PIER_SE[0], L1, VEST_CEIL, bv, bv + 0.03)
    for k in range(int((VEST_CEIL - L1) / 0.3)):
        y = L1 + 0.3 * (k + 1)
        box('EN_brick_joint', M['wall_paint'], 2.45, SCR_PIER_SE[0], y - 0.012, y, bv + 0.03, bv + 0.036)
    pu = 4.95                                  # src: report §3.3 / brief R4: bronze-framed plaque centre u 4.95, y 1.3-2.6
    box('EN_plaque_frame', M['wood'], pu - 0.39, pu + 0.39, 1.3, 2.6, bv + 0.03, bv + 0.07)
    box('EN_plaque', M['wall_paint'], pu - 0.32, pu + 0.32, 1.38, 2.52, bv + 0.07, bv + 0.075)
    for k in range(7):
        y = 2.35 - 0.12 * k
        box('EN_plaque_line', M['floor_dark'], pu - 0.24 + 0.04 * (k % 2), pu + 0.24 - 0.04 * (k % 2), y, y + 0.025, bv + 0.075, bv + 0.078)
    # ---- inner screen (src: report §3.3, brief R3/C1) incl. the SE + NW stone piers
    build_screen()
    # ---- vestibule floor (dark brown ribbed mat, photo 4) + ceiling 3.3: polygon brick -> screen vestibule side -> NW pier
    (eu0, ev0), (eu1, ev1) = SCR_ELEV
    vest = [(2.45, e), (SCR_PIER_SE[0], e), (SCR_PIER_SE[0], ev0), (eu0 - 0.03, ev0), (eu1 - 0.03, ev1),
            SCR_UNIT[1], SCR_FIX[1], SCR_FIX[2], (SCR_PIER_NW[1], SCR_PIER_NW[2]), (2.45, SCR_PIER_NW[2])]
    prism('EN_mat', M['wood'], vest, L1 - 0.05, L1 + 0.006)
    def vmax(u):                               # vestibule north edge (screen vestibule side) at u
        if u >= SCR_UNIT[1][0]:
            (a0, b0), (a1, b1) = SCR_UNIT[0], SCR_UNIT[1]; return b0 + (u - a0) * (b1 - b0) / (a1 - a0)
        if u >= SCR_FIX[1][0]:
            (a0, b0), (a1, b1) = SCR_FIX[0], SCR_FIX[1]; return b0 + (u - a0) * (b1 - b0) / (a1 - a0)
        if u >= SCR_PIER_NW[1]:
            (a0, b0), (a1, b1) = SCR_FIX[1], SCR_FIX[2]; return b0 + (u - a0) * (b1 - b0) / (a1 - a0)
        return SCR_PIER_NW[2]
    uu = 2.55
    while uu < SCR_ELEV[0][0] - 0.1:           # ribs every 0.2 (photo 4; C0 reserve (b) not needed)
        box('EN_mat_rib', M['floor_dark'], uu - 0.03, uu + 0.03, L1, L1 + 0.012, e + 0.05, min(vmax(uu - 0.03), vmax(uu + 0.03)) - 0.08)
        uu += 0.2
    prism('EN_vest_ceil', M['ceiling'], vest, VEST_CEIL, VEST_CEIL + 0.05)
    # src: report §3.3 downlights (Z, X) from the photo-4 camera (1.19, V+2.94) -> plan (1.19 + Z, V + 2.94 - X)
    for (Z, X) in ((3.4, 1.9), (4.5, 1.9), (3.6, 0.3)):
        inst('dl', 1.19 + Z, e + 2.94 - X, VEST_CEIL - 0.02)
    # ---- west wall: S pier (stone) | outer door group DOOR_V (glass) | N pier = the NW pier box (src: brief R2, C1/C2)
    ow = 2.42
    box('EN_pier_s', M['floor_tile'], 2.38, 2.55, L1, VEST_CEIL, PIER_S_V[0], PIER_S_V[1])
    box('EN_out_glass', M['glass'], ow - 0.02, ow + 0.02, L1, VEST_CEIL, DOOR_V[0], DOOR_V[1])
    for v in (DOOR_V[0] + 0.05, SLIDE_V[0], (SLIDE_V[0] + SLIDE_V[1]) / 2, SLIDE_V[1], DOOR_V[1] - 0.05):
        box('EN_out_mull', S, ow - 0.05, ow + 0.05, L1, VEST_CEIL, v - 0.05, v + 0.05)
    for y in (L1, 2.45):
        box('EN_out_rail', S, ow - 0.05, ow + 0.05, y, y + 0.1, DOOR_V[0], DOOR_V[1])
    lw = (SLIDE_V[1] - SLIDE_V[0]) / 2
    for v in (SLIDE_V[0] + lw / 2, SLIDE_V[1] - lw / 2):   # STANLEY caution decals + push bars on the two sliding leaves
        wdisc('EN_decal', M['wood_light'], ow, v, 1.55, 0.17, (1, 0), 0.025, 12)
        box('EN_out_bar', S, ow + 0.03, ow + 0.07, 1.0, 1.04, v - 0.25, v + 0.25)
    seg('COL_EN_outer', None, (2.45, e - 0.05), (2.45, PIER_N_V[1]), 0.2, L1, VEST_CEIL)
    # ---- lobby floor (dark-grey plank carpet, photo 8) + ceiling: band A u screen..EAST_U, v V..XR_V0 (open east, src:
    #      report §4 + L R9); band B u 2.7..XR_U, v XR_V0..V_P (src: L R10); liner-opening strip u OPEN_U, v VF..V
    # r6.7 C2: one band u screen .. XR_U, v V .. V_P (the corridor floor starts at XR_U; src: r6.7-brief §3 C2)
    lob = [(SCR_PIER_SE[1], e), (XR_U, e), (XR_U, V_P), (PORTAL_U[0], V_P),
           (PORTAL_U[0], SCR_PIER_NW[3]), SCR_FIX[2], SCR_FIX[1], SCR_UNIT[1], SCR_UNIT[0], (SCR_ELEV[0][0], SCR_PIER_SE[3]),
           (SCR_PIER_SE[1], SCR_PIER_SE[3])]
    prism('EN_lobby_floor', M['floor_dark'], lob, L1 - 0.05, L1 + 0.006)
    # carpet strips (photo 8): the r6.1 strips kept relative to V, clipped to the new lobby outline
    for (u0, u1, v0, v1, m) in ((5.3, 6.4, e + 3.75, e + 3.95, 'neu_red'), (3.6, 5.6, e + 5.1, e + 5.3, 'sign_bg'),
                                (7.1, 8.9, e + 1.2, e + 1.4, 'neu_red'), (4.3, 4.5, e + 6.0, V_P - 0.05, 'neu_red'),
                                (7.0, 8.6, e + 6.6, e + 6.8, 'sign_bg')):
        box('EN_carpet_strip', M[m], u0, u1, L1, L1 + 0.009, v0, v1)
    # walkable rectangles (may run under walls: colliders decide); band B reaches v = V_P exactly (seam, Ell from V_P - 0.05)
    walk('lobby', 2.45, XR_U + 0.2, e, V_P, L1)        # r6.7: one rectangle, joins WALK_l1 (v <= 57.3) with overlap
    # r6.5: the grey ceiling (r6.6: LOBBY_CEIL 2.97, review-r6.5 H4) stops at the red-ceiling polyline RED_CEIL_PTS (src: review-o-r2 #2)
    i_ = lob.index((XR_U, V_P))
    assert lob[i_ + 1] == (PORTAL_U[0], V_P)
    lob_c = lob[:i_] + list(RED_CEIL_PTS[::-1]) + lob[i_ + 2:]
    prism('EN_lobby_ceil', M['ceiling'], lob_c, LOBBY_CEIL, LOBBY_CEIL + 0.05)
    # T-bar grid (2 x 4 ft tiles) re-spaced over the longer lobby: rows along u every 1.22 m, two cross bars per band
    def u_screen(v):                           # lobby-side u of the screen at v (band A west edge)
        if v <= SCR_UNIT[0][1]: return SCR_ELEV[0][0]
        if v <= SCR_UNIT[1][1]:
            (a0, b0), (a1, b1) = SCR_UNIT[0], SCR_UNIT[1]; return a0 + (v - b0) * (a1 - a0) / (b1 - b0)
        return PORTAL_U[0]
    for k in range(1, 9):
        v = e + 1.22 * k
        u0 = u_screen(v) + 0.05 if v < SCR_PIER_NW[3] else PORTAL_U[0]
        u1 = min(XR_U, red_u(v + 0.012) - 0.05)        # r6.5: grid only under grey (review-o-r2 #2); r6.7: no EAST_U
        if u1 - u0 < 0.3: continue
        box('EN_tbar', M['floor_tile'], u0, u1, LOBBY_CEIL - 0.006, LOBBY_CEIL, v - 0.012, v + 0.012)
    for (u, v0, v1) in ((9.6, e, red_v0(9.612) - 0.05), (5.14, e + 4.6, red_v0(5.152) - 0.05), (7.58, e + 2.2, red_v0(7.592) - 0.05)):   # r6.7: u 12.0 bar was east of XR_U
        box('EN_tbar', M['floor_tile'], u - 0.012, u + 0.012, LOBBY_CEIL - 0.006, LOBBY_CEIL, v0, v1)
    # linear LED lights (photo 8): cross lines along u. r6.5: the V+8.35 line is removed (review-o-r2 #2); the V+6.0 line
    # (v +- 0.05 -> max V+6.05) stays south of the polyline (min V+6.22) over u 3.0-8.6
    for (u0, u1, v) in ((7.6, XR_U - 0.1, e + 2.9), (3.0, 8.6, e + 6.0)):     # r6.7: first line clipped at XR_U (was u 12.8)
        assert v + 0.05 < min(red_v0(u0), red_v0(u1))
        box('EN_led', M['light'], u0, u1, LOBBY_CEIL - 0.02, LOBBY_CEIL - 0.006, v - 0.05, v + 0.05)
    # ---- red ceiling at RED_CEIL (r6.6 y 3.09, neu_red) north of the polyline RED_CEIL_PTS to V_P, u 2.7 .. XR_U + 0.2
    #      (plan: review-o-r2 #2; height src: review-r6.5 H4) + the red bulkhead face LOBBY_CEIL -> RED_CEIL (2.97 -> 3.09,
    #      0.12 = H4 step) along the polyline (0.02 thick, on its north side)
    (pa, pb, pc) = RED_CEIL_PTS
    prism('EN_lobby_ceil_red', M['neu_red'], [pa, pb, (XR_U + 0.2, pc[1]), (XR_U + 0.2, V_P), (PORTAL_U[0], V_P)], RED_CEIL, RED_CEIL + 0.05)
    for (a_, b_) in ((pa, pb), (pb, pc)):
        n_ = unit(a_, b_); off = (-n_[1] * 0.01, n_[0] * 0.01)   # left normal of a -> b (+u -> +v side): north
        if off[1] < 0: off = (-off[0], -off[1])
        seg('EN_red_bulk', M['neu_red'], add(a_, off), add(b_, off), 0.02, LOBBY_CEIL, RED_CEIL)
    # downlights in the red ceiling (src: review-o-r2 #13): photo-27 pair relative to V_P + the east one (8.2, V+9.0) kept
    for (u, v) in ((3.3, V_P - 1.88), (4.2, V_P - 1.23), (8.2, e + 9.0)):
        assert v > red_v0(u) + 0.2
        inst('dl', u, v, RED_CEIL - 0.02)
    # ---- r6.7 filler wall (R8 carried over): white wall on v = V (V - 0.15 .. V), u FILL_U, floor to LOBBY_CEIL, + a
    #      header over FILL_U[0] .. XR_U from LOBBY_CEIL to the strip's corridor ceiling (src: r6.7-brief §3 C2)
    box('EN_fill_wall', M['wall_paint'], FILL_U[0], FILL_U[1], L1, LOBBY_CEIL, e - 0.15, e)
    box('COL_EN_fill_wall', None, FILL_U[0], FILL_U[1], L1, LOBBY_CEIL, e - 0.15, e)
    box('EN_fill_head', M['wall_paint'], FILL_U[0], XR_U, LOBBY_CEIL, 3.35, e - 0.15, e)
    # ---- bottle filler on the filler wall's north face (v = V), centred u 8.05, facing +v (src: brief R8; same parts as r6.1)
    fu = 8.05
    box('EN_filler', M['navy'], fu - 0.2, fu + 0.2, L1 + 0.75, L1 + 1.85, e, e + 0.14)
    box('EN_filler_basin', M['dark_metal'], fu - 0.18, fu + 0.18, L1 + 0.75, L1 + 0.82, e + 0.14, e + 0.3)
    box('EN_filler_screen', M['light'], fu - 0.1, fu + 0.1, L1 + 1.45, L1 + 1.7, e + 0.14, e + 0.145)
    # (r6.7 C2: the r6.2 east backdrop EN_east / COL_EN_east (u 13) is deleted: the open view east is the corridor)
    # ---- Campus Crossroads (src: report §4 desk front points + brief R10 L north end V+7.6 / depth 0.7 / h 1.05)
    front = [(9.97, e + 5.14), (9.09, e + 5.39), (8.86, e + 5.66), (8.86, e + 7.6)]
    desk = front + [(u + 0.7, v) for (u, v) in front[::-1]]
    prism('EN_xr_desk', M['trim_white'], desk, L1, L1 + 1.05)
    box('EN_xr_desk_cove', M['light'], 8.84, 8.86, L1 + 0.02, L1 + 0.06, e + 5.66, e + 7.6)
    box('COL_EN_xr_desk', None, 8.86, 9.56, L1, L1 + 1.05, e + 5.5, e + 7.6)
    for a, b in zip(front, front[1:3]):
        seg('COL_EN_xr_desk', None, a, b, 0.2, L1, L1 + 1.05)
    seg('COL_EN_xr_desk', None, (9.97, e + 5.24), (10.67, e + 5.24), 0.2, L1, L1 + 1.05)
    # purple wall u XR_U..+0.2, v XR_V0 .. V_P - 0.2 (src: report §4 u 11.5 +- 1.5, brief R10 L ends), faces -u
    # r6.7 C5: south end extended from XR_V0 to the liner centre VLIN (closes the 0.14 m gap; src: r6.7-brief §3 C5)
    box('EN_xr_wall', M['purple'], XR_U, XR_U + 0.2, L1, LOBBY_CEIL, VLIN, V_P - 0.2)
    box('COL_EN_xr_wall', None, XR_U, XR_U + 0.2, L1, LOBBY_CEIL, VLIN, V_P - 0.2)
    box('EN_xr_wall', M['purple'], XR_U, XR_U + 0.2, LOBBY_CEIL, RED_CEIL, red_v0(XR_U), V_P - 0.2)   # up to the red ceiling north of the polyline (review-o-r2 #2)
    xc = (front[0][1] + front[3][1]) / 2        # centred over the desk (brief C3); the r6 letters moved here (R16)
    text('MAP_xroads_t', M['sign_text'], 'Campus', (XR_U - 0.01, xc), 2.25, (-1, 0), 0.24, 0.015)
    text('MAP_xroads_t', M['sign_text'], 'Crossroads', (XR_U - 0.01, xc), 1.95, (-1, 0), 0.24, 0.015)
    # ---- lobby west wall (CSC wall, faces +u at u 2.7; src: report §5.2/§5.3, brief R12)
    uf = PORTAL_U[0]
    w_st, w_wh, w_rd = e + 5.1, e + 5.85, RED_WALL_V   # r6.5: red/white split V+7.8, vertical (review-o-r2 #4)
    w_rc = red_v0(uf)                                  # V+7.4: red ceiling starts here on the west wall (review-o-r2 #2)
    box('EN_wall_w', M['floor_tile'], 2.45, uf, L1, LOBBY_CEIL, w_st, w_wh)        # NW stone pier face V+5.1 .. V+5.85
    box('EN_wall_w', M['wall_paint'], 2.45, uf, L1, LOBBY_CEIL, w_wh, w_rc)        # white V+5.85 .. V+7.4 under the grey ceiling
    box('EN_wall_w', M['wall_paint'], 2.45, uf, L1, RED_CEIL, w_rc, w_rd)          # white V+7.4 .. V+7.8 up to the red ceiling
    box('EN_wall_w', M['neu_red'], 2.45, uf, L1, RED_CEIL, w_rd, PORTAL_V0)        # red V+7.8 .. PORTAL_V0, up to the red ceiling
    box('EN_wall_w_base', M['sign_bg'], uf, uf + 0.015, L1, L1 + 0.1, w_wh, PORTAL_V0)
    box('COL_EN_wall_w', None, 2.45, uf, L1, LOBBY_CEIL, SCR_PIER_NW[3] - 0.05, V_P)
    p0, p1 = e + 5.95, e + 7.7                 # painting (src: report §5.2): white field + tall framed canvas, abstract
    box('EN_paint_frame', M['dark_metal'], uf, uf + 0.03, 0.85, 2.6, p0, p1)
    box('EN_paint_canvas', M['trim_white'], uf + 0.03, uf + 0.04, 0.9, 2.55, p0 + 0.05, p1 - 0.05)
    for (y0, y1, w0, w1, m) in ((1.0, 1.55, 0.6, 0.85, 'sign_bg'), (1.55, 2.1, 0.45, 1.05, 'neu_red'),
                                (1.75, 2.0, 0.8, 1.35, 'teal'), (2.1, 2.4, 0.55, 0.95, 'sign_bg'), (1.3, 1.5, 0.9, 1.2, 'accent_green')):
        box('EN_paint_mark', M[m], uf + 0.04, uf + 0.045, y0, y1, p0 + w0, p0 + w1)
    rc = e + 9.2                               # CSC roundel centre v V+9.2 (src: brief R12; kept by review-r6.5 H7)
    # r6.6: Ø 1.13, centre 1.49 above floor = y 1.64 (src: review-r6.5 H7; was Ø 1.24 at y 1.65). Text and sub lines are
    # the r6.5 layout scaled by 0.91 (= 1.13 / 1.24) about the old centre y 1.65 and moved onto the new centre
    CSC_Y, CSC_K = 1.64, 0.91                  # src: review-r6.5 H7
    cy = lambda y: CSC_Y + (y - 1.65) * CSC_K
    wdisc('EN_csc_disc', M['trim_white'], uf, rc, CSC_Y, 0.565, (1, 0), 0.01, 24)
    text('EN_csc', M['neu_red'], 'CSC', (uf + 0.025, rc), cy(1.48), (1, 0), 0.36 * CSC_K)
    for (y, w) in ((0.88, 0.22), (0.76, 0.5)):   # "You are in / Curry Student Center" (small: white lines, budget)
        box('EN_csc_sub', M['sign_text'], uf, uf + 0.012, cy(y), cy(y) + 0.05 * CSC_K, rc - w * CSC_K, rc + w * CSC_K)
    # tunnels key + fire pull on the west jamb's inner face u JAMB_W_U, facing +u (photo 27). r6.6: the face is 0.58 deep
    # (review-r6.5 H8) -> key panel 0.5 m (PORTAL_V0 + 0.04 .. + 0.54); it must stay under the header (top <= PORTAL_HEAD
    # - 0.05 = 2.27, review-r6.5 §3 C2): the r6.5 panel (bars 1.465 .. head 2.46) is rescaled into 1.47 .. 2.27 (x 0.804;
    # bottom kept 0.02 above the pull's top 1.45). The pull stays below the panel's north end at y 1.20-1.45 (1.05-1.30
    # above floor; handle 1.06-1.09 at h 1.51 = R-h cue 7)
    k0 = PORTAL_V0 + 0.04                                              # src: review-r6.5 §3 C2 / H8
    uf = JAMB_W_U
    KEY_Y0, KEY_S = 1.47, 0.80 / 0.995                                 # src: review-r6.5 §3 C2 (top <= PORTAL_HEAD - 0.05)
    ky = lambda y: KEY_Y0 + (y - 1.465) * KEY_S                        # r6.5 panel y -> r6.6 y
    assert ky(2.46) <= PORTAL_HEAD - 0.05 + 1e-6
    box('EN_key_head', M['trim_white'], uf, uf + 0.012, ky(2.4), ky(2.46), k0, k0 + 0.5)
    for k in range(11):
        y = 2.3 - 0.085 * k
        box('EN_key_bar', M['trim_white'], uf, uf + 0.012, ky(y + 0.015), ky(y + 0.035), k0 + 0.06, k0 + 0.26 + 0.08 * (k % 3))
    box('EN_firepull', M['neu_red'], uf, uf + 0.08, L1 + 1.05, L1 + 1.3, k0 + 0.35, k0 + 0.5)
    box('EN_firepull_label', M['trim_white'], uf + 0.08, uf + 0.085, L1 + 1.18, L1 + 1.26, k0 + 0.37, k0 + 0.48)
    # ---- bins (src: L, brief R15): white N bin + black bin on the lobby side of the N fixed glass, >= 0.15 m clear of
    #      glass and pier, outside the opening's 0.6 m approach zone; oriented with the glass. + optional black bin (report §4)
    ga, gb = SCR_FIX[1], SCR_FIX[2]; ge = unit(ga, gb); gn = (-ge[1], ge[0])
    if gn[1] < 0: gn = (-gn[0], -gn[1])
    for (s_, m) in ((0.07, 'trim_white'), (0.48, 'sign_bg')):
        c = add(add(ga, ge, s_), gn, 0.42)
        a_, b_ = add(c, ge, -0.2), add(c, ge, 0.2)
        seg('EN_bin', M[m], a_, b_, 0.4, L1, L1 + 1.0)
        seg('COL_EN_bin', None, a_, b_, 0.4, L1, L1 + 1.0)
        if m == 'trim_white':                  # slot + red N logo on the lobby face
            f = add(c, gn, 0.205)
            seg('EN_bin_slot', M['sign_bg'], add(f, ge, -0.15), add(f, ge, 0.15), 0.01, L1 + 0.85, L1 + 0.9)
            seg('EN_bin_logo', M['neu_red'], add(f, ge, -0.12), add(f, ge, 0.12), 0.01, L1 + 0.4, L1 + 0.7)
    box('EN_bin', M['sign_bg'], 7.1, 7.5, L1, L1 + 1.0, e + 0.9, e + 1.3)       # src: report §4 (7.3, V+1.1), optional
    box('COL_EN_bin', None, 7.1, 7.5, L1, L1 + 1.0, e + 0.9, e + 1.3)
    # ---- red CSC portal frame PORTAL_V0..V_P (photo 8): east jamb + header (red LED strips); open, no collider across it
    # r6.4 C4 west jamb u 2.7 .. JAMB_W_U (src: review-r6.3 §2 / C4.1, U27 fit, M); its -v face is the white strip of the
    # portal wall between the CSC wall corner and the opening (wall_paint plate at PORTAL_V0)
    box('EN_portal_jambW', M['neu_red'], PORTAL_U[0], JAMB_W_U, L1, RED_CEIL, PORTAL_V0 + 0.01, V_P)   # r6.6: to the red ceiling (review-r6.5 H4)
    # review-r6.6 §2 (lead fix, photo 27): the lobby (-v) face of the frame is white wall with only a thin red rim PORTAL_RIM
    # round the opening (white above the header up to the red ceiling and beside both jambs); the red boxes stay behind it
    box('EN_portal_jambW_face', M['wall_paint'], PORTAL_U[0], JAMB_W_U - PORTAL_RIM, L1, PORTAL_HEAD + PORTAL_RIM, PORTAL_V0, PORTAL_V0 + 0.01)
    box('COL_EN_portal_jambW', None, PORTAL_U[0], JAMB_W_U, L1, LOBBY_CEIL, PORTAL_V0, V_P)
    # r6.6: both jambs rise to RED_CEIL (they stand in the red zone; their colliders stay at LOBBY_CEIL). East jamb
    # u JAMB_E_U .. PORTAL_U[1] + 0.25 (src: review-r6.5 H6; was u 6.0 .. 6.25); EN_wall_n still starts at u 6.25
    ju = PORTAL_U[1]
    box('EN_portal_jamb', M['neu_red'], JAMB_E_U, ju + 0.25, L1, RED_CEIL, PORTAL_V0, V_P)          # src: review-r6.5 H6/H4
    box('COL_EN_portal_jamb', None, JAMB_E_U, ju + 0.25, L1, LOBBY_CEIL, PORTAL_V0, V_P)           # src: review-r6.5 H6
    # header over the opening u JAMB_W_U .. JAMB_E_U, PORTAL_HEAD .. RED_CEIL (src: review-r6.5 H3/H4/H6: it sits in the
    # red zone, so it runs up to the red ceiling; the r6.4 white EN_portal_wall_up above it is now empty -> dropped)
    box('EN_portal_head', M['neu_red'], JAMB_W_U, JAMB_E_U, PORTAL_HEAD, RED_CEIL, PORTAL_V0, V_P)
    box('EN_portal_face', M['wall_paint'], PORTAL_U[0], ju + 0.25, PORTAL_HEAD + PORTAL_RIM, RED_CEIL - 0.005, PORTAL_V0 - 0.01, PORTAL_V0)   # src: review-r6.6 §2
    box('EN_portal_face', M['wall_paint'], JAMB_E_U + PORTAL_RIM, ju + 0.25, L1, PORTAL_HEAD + PORTAL_RIM, PORTAL_V0 - 0.01, PORTAL_V0)    # src: review-r6.6 §2
    box('EN_portal_led', M['light'], JAMB_W_U + 0.05, JAMB_E_U - 0.05, PORTAL_HEAD - 0.012, PORTAL_HEAD, PORTAL_V0 + 0.08, PORTAL_V0 + 0.14)
    box('EN_portal_led', M['light'], JAMB_W_U + 0.05, JAMB_E_U - 0.05, PORTAL_HEAD - 0.012, PORTAL_HEAD, V_P - 0.14, V_P - 0.08)
    # ---- lobby north wall (south face V_P - 0.2), u 6.25 .. purple wall (11.7), BOOKSTORE Curry door u 6.3-9.0
    # r6.8 C2 (r6.8-brief §0 fact 1 / §4 C2, the user: photo 27's BOOKSTORE opening is the store's MAIN entrance and stands
    # open): the closed front (back panel, glass, pulls, middle mullion) is gone; frame + head + fascia + BOOKSTORE sign are
    # kept; the opening u b0..b1 has no glass and no collider; the wall and its collider are split round it
    nf = V_P - 0.2
    b0, b1 = 6.3, 9.0; bm = (b0 + b1) / 2
    for (u0, u1) in ((ju + 0.25, b0), (b1, XR_U + 0.2)):                                # src: r6.8-brief §4 C2
        box('EN_wall_n', M['wall_paint'], u0, u1, L1, RED_CEIL, nf, V_P)
        box('COL_EN_wall_n', None, u0, u1, L1, LOBBY_CEIL, nf, V_P)
    box('EN_wall_n', M['wall_paint'], b0, b1, 2.3, RED_CEIL, nf, V_P)                    # head over the opening (soffit at 2.3)
    for u in (b0 + 0.04, b1 - 0.04):
        box('EN_bk_frame', S, u - 0.04, u + 0.04, L1, 2.3, nf - 0.09, nf - 0.03)
    box('EN_bk_frame', S, b0, b1, 2.24, 2.3, nf - 0.09, nf - 0.03)
    box('EN_bk_sill', S, b0 + 0.08, b1 - 0.08, L1, L1 + 0.006, nf - 0.05, V_P)           # flush threshold strip (visual only)
    box('EN_bk_fascia', M['wall_paint'], b0 - 0.1, b1 + 0.1, 2.3, LOBBY_CEIL, nf - 0.05, nf)
    text('EN_bk_name', M['sign_bg'], 'BOOKSTORE', (bm, nf - 0.055), 2.38, (0, -1), 0.22)
    build_bk_foyer(b0, b1, nf, ju)
    # (r6.2: the r6.1 lobby east wall EN_wall_e / COL_EN_wall_e at u 9.5 is removed: brief R6, report §4)

# r6.8 C2: Campus Store (bookstore) foyer behind the open main entrance (r6.8-brief §4 C2; photo 27: wood counter on the
# right, dark gondolas, open dark ceiling). L-shaped: (i) u BK_U0..BK_U1 x v V_P..V_P+2.2, (ii) u BK_UL..BK_U1 x
# v V_P+2.2..V_P+4.5. The "nothing north of V_P" rule is amended to allow u >= 6.15 (never u 2.7-6.15 = Ell's tunnel band).
BK_U0, BK_UL, BK_U1 = 6.25, 7.65, 11.7          # src: r6.8-brief §4 C2
BK_D1, BK_D2 = 2.2, 4.5                         # src: r6.8-brief §4 C2 (v offsets from V_P)
BK_CEIL = 3.3                                   # src: r6.8-brief §4 C2 (ceiling at local 3.3)
BK_WALL_U0 = 6.15                               # src: r6.8-brief §4 C2 (amended rule: u >= 6.15)
def build_bk_foyer(b0, b1, nf, ju):
    S = M['steel']; p = V_P; t = 0.2
    v1, v2 = p + BK_D1, p + BK_D2
    # floor + walkable (overlaps the lobby's WALK by 0.05 at the seam)
    prism('BK_floor', M['floor_tile'], [(BK_U0, p), (BK_U1, p), (BK_U1, v2), (BK_UL, v2), (BK_UL, v1), (BK_U0, v1)], L1 - 0.1, L1)
    walk('bk_a', BK_U0, BK_U1, p - 0.05, v1, L1)
    walk('bk_b', BK_UL, BK_U1, v1 - 0.05, v2, L1)
    # ceiling (dark open ceiling, photo 27) + a dark duct band (src: r6.8-brief §4 C2)
    prism('BK_ceil', M['dark_metal'], [(BK_U0, p), (BK_U1, p), (BK_U1, v2), (BK_UL, v2), (BK_UL, v1), (BK_U0, v1)], BK_CEIL, BK_CEIL + 0.05)
    box('BK_duct', M['floor_dark'], BK_U0, BK_U1, BK_CEIL - 0.35, BK_CEIL, p + 1.0, p + 1.45)
    # walls (wall_paint backdrop) round the L, outside the outline except the west wall (u >= 6.15)
    for (n_, u0, u1, v0_, v1_) in (('w', BK_WALL_U0, BK_U0, p, v1 + t),           # west of (i)
                                   ('n1', BK_U0, BK_UL, v1, v1 + t),               # north of (i)
                                   ('w2', BK_UL - t, BK_UL, v1, v2 + t),           # west of (ii)
                                   ('n2', BK_UL - t, BK_U1 + t, v2, v2 + t),       # north of (ii)
                                   ('e', BK_U1, BK_U1 + t, p, v2 + t)):            # east (behind the purple wall line)
        box('BK_wall_' + n_, M['wall_paint'], u0, u1, L1, BK_CEIL, v0_, v1_)
        box('COL_BK_wall_' + n_, None, u0, u1, L1, BK_CEIL, v0_, v1_)
    # red column at the L's inner corner (photo 27: red column cladding, palette neu_red; L)
    box('BK_col', M['neu_red'], BK_UL - 0.4, BK_UL, L1, BK_CEIL, v1 - 0.2, v1 + 0.2)
    box('COL_BK_col', None, BK_UL - 0.4, BK_UL, L1, BK_CEIL, v1 - 0.2, v1 + 0.2)
    # wood counter on the east side (photo 27, right of the door; src: r6.8-brief §4 C2)
    cu0, cu1, cv0, cv1 = BK_U1 - 1.25, BK_U1 - 0.55, p + 0.6, p + 2.3
    box('BK_counter', M['wood'], cu0, cu1, L1, L1 + 1.0, cv0, cv1)
    box('BK_counter_top', M['wood_light'], cu0 - 0.05, cu1 + 0.05, L1 + 1.0, L1 + 1.05, cv0 - 0.05, cv1 + 0.05)
    box('COL_BK_counter', None, cu0 - 0.05, cu1 + 0.05, L1, L1 + 1.05, cv0 - 0.05, cv1 + 0.05)
    # 4 dark gondolas (F_shelf, src: r6.8-brief §4 C2: 3-4)
    for (u, v, yaw) in ((6.95, v1 - 0.35, 0.0), (8.55, v2 - 0.35, 0.0), (9.8, v2 - 0.35, 0.0), (BK_UL + 0.35, v1 + 1.05, math.pi / 2)):
        inst('shelf', u, v, L1, yaw)
        if yaw == 0.0: box('COL_BK_shelf', None, u - 0.6, u + 0.6, L1, 1.8, v - 0.3, v + 0.3)
        else: box('COL_BK_shelf', None, u - 0.3, u + 0.3, L1, 1.8, v - 0.6, v + 0.6)
    # door leaves (1.35 m each, glass in a steel frame), both swung clear of the opening:
    # west leaf open into the lobby, hinged at b0 (photo 27, the leaf in front of the store); east leaf open into the
    # foyer, hinged at b1 (photo 27, right edge; L)
    lw = (b1 - b0) / 2
    for (n_, u0, u1, v0_, v1_) in (('w', b0 + 0.02, b0 + 0.08, nf - lw, nf - 0.03), ('e', b1 - 0.08, b1 - 0.02, p + 0.02, p + lw)):
        box('EN_bk_leaf', M['glass'], u0 + 0.02, u1 - 0.02, L1 + 0.1, 2.15, v0_, v1_)
        box('EN_bk_leaf_frame', S, u0, u1, L1 + 0.05, L1 + 0.12, v0_, v1_)
        box('EN_bk_leaf_frame', S, u0, u1, 2.12, 2.2, v0_, v1_)
        box('EN_bk_leaf_frame', S, u0, u1, L1 + 0.05, 2.2, v0_, v0_ + 0.06)
        box('EN_bk_leaf_frame', S, u0, u1, L1 + 0.05, 2.2, v1_ - 0.06, v1_)
        box('COL_EN_bk_leaf_' + n_, None, u0 - 0.03, u1 + 0.03, L1, 2.2, v0_, v1_)
    # two downlights (light) in the dark ceiling
    for (u, v) in ((9.6, p + 0.7), (9.6, p + 3.4)):
        cyl('BK_dl', M['light'], u, v, 0.15, BK_CEIL - 0.02, BK_CEIL, n=8)

def ribbon(name, mat, pts, off, y0, y1):
    """vertical one-quad-per-segment band along the plan polyline pts, offset `off` to the RIGHT of travel (lobby side of
    the SE -> NW screen polyline), faces turned toward the vestibule (-u side), y0 .. y1. 2 tris per segment."""
    import bmesh
    n = len(pts); q = []
    for i, p in enumerate(pts):    # mitred offset
        a, b = pts[max(i - 1, 0)], pts[min(i + 1, n - 1)]
        eu, ev = unit(a, b); q.append((p[0] + ev * off, p[1] - eu * off))
    me = bpy.data.meshes.new(nm(name)); o = bpy.data.objects.new(me.name, me); bpy.context.collection.objects.link(o)
    bm = bmesh.new()
    lo = [bm.verts.new((x, -z, y0)) for x, z in (G.W(u, v) for u, v in q)]
    hi = [bm.verts.new((x, -z, y1)) for x, z in (G.W(u, v) for u, v in q)]
    for i in range(n - 1):
        bm.faces.new((lo[i], lo[i + 1], hi[i + 1], hi[i]))
    bm.normal_update()
    cu, cv = sum(p[0] for p in pts) / n - 1.0, sum(p[1] for p in pts) / n - 1.0    # a point on the vestibule side
    cx, cz = G.W(cu, cv)
    for f in bm.faces:
        c = f.calc_center_median(); d = (cx - c.x, -cz - c.y)
        if f.normal.x * d[0] + f.normal.y * d[1] < 0: f.normal_flip()
    bm.to_mesh(me); bm.free()
    if mat is not None: me.materials.append(mat)
    return o

def build_screen():
    """Inner glass screen (r6.2, report §3.3): SE stone pier | frontal ELEVATORS leaf along u 7.0 | 4-leaf bi-part sliding
    unit SCR_UNIT (2 fixed end leaves + 2 sliding leaves drawn OPEN, parked 0.1 m in front of the fixed ones on the
    vestibule side; 1.70 m clear opening centred, no collider in it) | N fixed glass SCR_FIX | NW stone pier. Colliders on
    every fixed leaf and both piers; operator head + transom + red exit sign over the opening; blue ELEVATORS sign on the
    frontal leaf facing -u (photo 4: "ELEVATORS / Student Center -> / Ell Building & Blackman Auditorium <-")."""
    S = M['steel']; HEAD = 2.3
    for nmx, (u0, u1, v0, v1) in (('se', SCR_PIER_SE), ('nw', SCR_PIER_NW)):
        box('EN_pier', M['floor_tile'], u0, u1, L1, VEST_CEIL, v0, v1)
        box('COL_EN_pier', None, u0, u1, L1, VEST_CEIL, v0, v1)
    def fixed(a, b):
        seg('VS_glass', M['glass'], a, b, 0.04, L1, 3.0)
        seg('COL_VS', None, a, b, 0.15, L1, 2.5)
        seg('VS_frame', S, a, b, 0.1, L1, L1 + 0.1)
    def post(p):
        box('VS_frame', S, p[0] - 0.04, p[0] + 0.04, L1, 3.0, p[1] - 0.04, p[1] + 0.04)
    # frontal ELEVATORS leaf
    a, b = SCR_ELEV
    fixed(a, b); post(b)
    sv = (a[1] + b[1]) / 2; su = a[0] - 0.03
    box('VS_elev_sign', M['navy'], su - 0.01, su, 1.45, 1.85, sv - 0.2, sv + 0.2)
    text('VS_elev_t', M['sign_text'], 'ELEVATORS', (su - 0.012, sv), 1.75, (-1, 0), 0.07, 0.005)
    box('VS_elev_icon', M['sign_text'], su - 0.012, su - 0.011, 1.5, 1.68, sv - 0.06, sv + 0.06)
    # sliding unit
    a, b = SCR_UNIT; L = seglen(a, b); eu = unit(a, b); nrm = (-eu[1], eu[0])   # nrm -> vestibule side (-u)
    if nrm[0] > 0: nrm = (-nrm[0], -nrm[1])
    at = lambda s, off=0.0: add(add(a, eu, s), nrm, off)
    s0, s1 = L / 2 - SCR_OPEN_W / 2, L / 2 + SCR_OPEN_W / 2
    for (f0, f1) in ((0.0, s0), (s1, L)):
        fixed(at(f0), at(f1)); post(at(f1 if f0 == 0.0 else f0))
    w = SCR_OPEN_W / 2
    for (q0, q1) in ((s0 - w + 0.05, s0 + 0.05), (s1 - 0.05, s1 + w - 0.05)):
        seg('VS_slide', M['glass'], at(q0, 0.1), at(q1, 0.1), 0.03, L1 + 0.02, HEAD)
        for qq in (q0 + 0.02, q1 - 0.02):
            seg('VS_slide_frame', S, at(qq - 0.02, 0.1), at(qq + 0.02, 0.1), 0.05, L1 + 0.02, HEAD)
        seg('VS_slide_frame', S, at(q0, 0.1), at(q1, 0.1), 0.05, HEAD - 0.06, HEAD)
        seg('VS_slide_frame', S, at(q0, 0.1), at(q1, 0.1), 0.05, L1 + 0.02, L1 + 0.1)
    seg('VS_operator', S, at(0.0), at(L), 0.2, HEAD, HEAD + 0.2)
    seg('VS_transom', M['glass'], at(s0), at(s1), 0.04, HEAD + 0.2, 3.0)
    seg('VS_exit', M['neu_red'], at(L / 2 - 0.14, 0.06), at(L / 2 + 0.14, 0.06), 0.03, HEAD + 0.35, HEAD + 0.55)
    # N fixed glass
    for p, q in zip(SCR_FIX, SCR_FIX[1:]):
        fixed(p, q)
    post(SCR_FIX[1])
    # head band over the whole polyline
    for p, q in zip((SCR_ELEV[0], SCR_ELEV[1]) + SCR_FIX[:-1], (SCR_ELEV[1], SCR_UNIT[0]) + SCR_FIX[1:]):
        if seglen(p, q) > 1e-3: seg('VS_head', S, p, q, 0.08, 3.0, VEST_CEIL)
    seg('VS_head', S, SCR_UNIT[0], SCR_UNIT[1], 0.08, 3.0, VEST_CEIL)
    # r6.3 O-C1 (review-r6.2 §open points) closed the 2.7 .. 3.0 void between the old lobby ceiling and the glass top.
    # r6.6: with LOBBY_CEIL 2.97 the ceiling closes it (glass top 3.0), so the white ribbon is deleted; the red ribbon is the
    # red line at the lobby ceiling line seen through the transom in photo 4, LOBBY_CEIL - 0.10 .. LOBBY_CEIL, on the LOBBY
    # side of the whole polyline (src: review-r6.5 §3 C1 / H4; one quad per segment)
    band = [SCR_ELEV[0], SCR_ELEV[1], SCR_UNIT[1], SCR_FIX[1], SCR_FIX[2]]   # SCR_UNIT[0] is 2 cm from SCR_ELEV[1]
    ribbon('VS_band', M['neu_red'], band, 0.05, LOBBY_CEIL - 0.10, LOBBY_CEIL)   # src: review-r6.5 §3 C1

# ------------------------------------------------------------------ market (area 5)
def wuv_market_n_face():
    """inner (west) face of the market's east wall (plan market_n, u ~24.76, t 0.2)"""
    m = J['walls']['market_n']['uv']
    return (m[0][0] + m[1][0]) / 2 - 0.1

def build_market():
    MF = J['market_fix']
    f = lambda k: [tuple(p) for p in MF[k]['uv']]
    a, b = f('shelf_long')
    a = frac(a, b, (a[1] - (VS2 - 1.0)) / (a[1] - b[1]))        # r5.2: clipped behind the moved corridor wall
    L = seglen(a, b); n = int(L / 1.25)
    for k in range(n):
        p = frac(a, b, (k + 0.5) / n); e = unit(a, b)
        inst('shelf', p[0], p[1], L1, math.atan2(e[1], e[0]))
    seg('COL_mk_shelf', None, a, b, 0.6, L1, 1.8)
    MOVED = {'display_c1': ((19.5, 47.4), (20.9, 48.9)), 'display_c2': ((17.2, 46.2), (18.6, 47.1)),
             'counter_l': ((14.2, 48.3), (16.0, 49.1))}          # r5.2: shifted out of the widened corridor
    # r6: the r5.2 copy of the plan's small counter 'counter_l' is dropped: on the plan it belongs to the "M" station strip
    # (review-r6-photos §3.5, Q3) and with the plan checkout line it closed the market's west aisle
    for key in ('display_c1', 'display_c2'):
        (ua, va), (ub, vb) = MOVED[key]
        box('MK_' + key, M['wood'] if key != 'counter_l' else M['wall_paint'], min(ua, ub), max(ua, ub), L1, L1 + 0.95, min(va, vb), max(va, vb))
        box('MK_top', M['steel'], min(ua, ub), max(ua, ub), L1 + 0.95, L1 + 0.98, min(va, vb), max(va, vb))
        box('COL_mk', None, min(ua, ub), max(ua, ub), L1, L1 + 1.0, min(va, vb), max(va, vb))
    # r6.1 (photo 2 re-solved, user feedback): the checkout is STRAIGHT along u (its top edge runs to the +u vanishing
    # point), ending at the NOURISH column (16.47, 46.95); aisle-side face MK_CO_V 46.6 (photo solve 46.0-47.2: aisle
    # 2.7 m to the black column row, 3 tiles wide); body 0.7 m; staff aisle ~1.95 m behind it to the slatwall on the new
    # south wall (photo 2: shelving well behind the registers). POS terminals + candy on the counter top (photo 2)
    c0, c1 = 11.9, 15.85
    cv0, cv1 = MK_CO_V - 0.7, MK_CO_V
    box('MK_checkout', M['floor_dark'], c0, c1, L1, L1 + 0.95, cv0, cv1)
    for k in range(1, 5):
        u = c0 + (c1 - c0) * k / 5
        box('MK_checkout_joint', M['sign_bg'], u - 0.01, u + 0.01, L1, L1 + 0.95, cv1, cv1 + 0.005)
    for y in (0.35, 0.65):
        box('MK_checkout_joint', M['wall_paint'], c0, c1, L1 + y, L1 + y + 0.015, cv1, cv1 + 0.005)
    box('MK_checkout_top', M['wall_paint'], c0 - 0.04, c1 + 0.04, L1 + 0.95, L1 + 1.0, cv0 - 0.04, cv1 + 0.06)
    box('COL_mk_checkout', None, c0, c1, L1, L1 + 1.0, cv0, cv1)
    for u in (12.6, 13.9, 15.2):
        box('MK_pos', M['sign_bg'], u - 0.18, u + 0.18, L1 + 1.0, L1 + 1.3, cv0 + 0.2, cv0 + 0.28)
        box('MK_pos_screen', M['accent_mint'], u - 0.15, u + 0.15, L1 + 1.05, L1 + 1.26, cv0 + 0.28, cv0 + 0.285)
    for (u, m) in ((12.1, 'neu_red'), (13.25, 'accent_green'), (14.55, 'teal'), (15.55, 'neu_red')):
        box('MK_candy', M['dark_metal'], u - 0.25, u + 0.25, L1 + 1.0, L1 + 1.12, cv1 - 0.3, cv1 - 0.02)
        box('MK_candy_goods', M[m], u - 0.22, u + 0.22, L1 + 1.12, L1 + 1.22, cv1 - 0.28, cv1 - 0.05)
    # black slatwall shelving behind the checkout, on the new south wall (photo 2 right)
    # r6.7 M2: on the moved west part MK_VS_W, east end clipped at the jog wall face MK_JOG_U - 0.1 (was u 16.5)
    sv = MK_VS_W + 0.1; se = MK_JOG_U - 0.12                          # src: r6.7-brief §3 C4 M2
    box('MK_slatwall', M['sign_bg'], 11.95, se, L1, 2.4, sv, sv + 0.04)
    for y in (0.6, 1.0, 1.4, 1.8):
        box('MK_slat_shelf', M['dark_metal'], 12.1, se - 0.05, L1 + y, L1 + y + 0.03, sv + 0.04, sv + 0.45)
        for k in range(2):
            u = 13.1 + k * 1.95
            box('MK_slat_goods', M[('neu_red', 'teal', 'accent_green', 'trim_white', 'neu_red')[(k + int(y * 5)) % 5]], u - 0.9, u + 0.9, L1 + y + 0.03, L1 + y + 0.25, sv + 0.1, sv + 0.4)
    box('COL_mk_slatwall', None, 11.95, se, L1, 2.4, sv, sv + 0.45)
    # widened east part (u 17-24.6, v 43.4-46): a row of dark gondolas along the new south wall
    for u in (17.9, 19.15, 20.4, 21.65):
        inst('shelf', u, 44.6, L1, 0.0)
    seg('COL_mk_srow', None, (17.3, 44.6), (22.25, 44.6), 0.6, L1, 1.8)
    # wall shelving along the market's inner west wall (r5.2: against the new wall, between the columns)
    for u in (15.37, 18.65, 21.75):
        inst('shelf', u, VS2 - 0.45, L1, 0.0)
        box('COL_mk_wshelf', None, u - 0.6, u + 0.6, L1, 1.8, VS2 - 0.75, VS2 - 0.1)
    # r6 §3.3 (photo 2): cooler bank on the east wall (inner face of market_n, u 24.65): glass doors with lit backs in
    # black frames (the wall column at v 47.0 stands in front), MARKET header, white subway tile above to 3.0
    uf = wuv_market_n_face()
    box('MK_tile', M['trim_white'], uf - 0.02, uf, L1, 3.0, MK_VS + 0.1, VS2 - 0.15)
    for k in range(12):
        y = 2.2 + 0.07 * k
        box('MK_tile_joint', M['wall_paint'], uf - 0.024, uf - 0.02, y, y + 0.008, MK_VS + 0.1, VS2 - 0.15)
    for (dv0, dv1) in ((43.98, 44.7), (44.74, 45.46), (45.5, 46.22), (47.45, 48.17), (48.21, 48.93), (48.97, 49.69)):
        box('MK_cooler', M['dark_metal'], uf - 0.12, uf - 0.02, L1, L1 + 2.1, dv0 - 0.02, dv1 + 0.02)
        box('MK_cooler_back', M['light'], uf - 0.13, uf - 0.12, L1 + 0.1, L1 + 2.0, dv0 + 0.04, dv1 - 0.04)
        box('MK_cooler_glass', M['glass'], uf - 0.15, uf - 0.13, L1 + 0.08, L1 + 2.02, dv0 + 0.02, dv1 - 0.02)
        for y in (0.5, 0.9, 1.3, 1.7):
            box('MK_cooler_goods', M['neu_red'] if y < 0.8 else M['teal'], uf - 0.125, uf - 0.121, L1 + y, L1 + y + 0.2, dv0 + 0.08, dv1 - 0.08)
    box('COL_mk_cooler', None, uf - 0.2, uf, L1, 2.0, MK_VS + 0.1, VS2 - 0.15)
    box('MK_header', M['sign_bg'], uf - 0.06, uf - 0.02, L1 + 2.15, L1 + 2.45, 47.3, 49.8)
    text('MK_header_t', M['sign_text'], 'MARKET', (uf - 0.065, 48.55), L1 + 2.2, (-1, 0), 0.2, 0.01)

# ------------------------------------------------------------------ r6.7 M1: the "M" counter in the market's NW corner
def build_mcounter():
    """r6.7 M1 (r6.7-brief §3 C4; user g3: the "Pickup" cube in the corridor does not exist). The r6.1 M station (MS_*,
    u 10.7-14.1, v 50.2-53.6, incl. MS_wall, the Pickup shelf + sign and its downlights) is deleted. Its counter is folded
    into the market as in photo 2 (the M counter left of the aisle, just west of the "IT'S GOOD TO SEE YOU" column
    COLUMN_207 u 13.29-14.04): one black counter with a glass guard, u MC_U x v MC_V, against the corridor wall; the red
    back panel with the white M ring on the corridor wall's south face (face VS2 - 0.1). MS_ materials reused; objects are named MK_mc_* (market)."""
    (u0, u1), (v0, v1) = MC_U, MC_V                                  # src: r6.7-brief §3 C4 M1
    wf = VS2 - 0.1                                                   # WL_corr_s south face
    box('MK_mc_back', M['neu_red'], u0 - 0.3, u1 + 0.05, L1 + 0.95, 3.3, wf - 0.02, wf)
    wdisc('MK_mc_ring', M['trim_white'], (u0 + u1) / 2, wf - 0.02, 2.15, 0.55, (0, -1), 0.005, 24)
    wdisc('MK_mc_ring_in', M['neu_red'], (u0 + u1) / 2, wf - 0.02, 2.15, 0.47, (0, -1), 0.01, 24)
    text('MK_mc_M', M['trim_white'], 'M', ((u0 + u1) / 2, wf - 0.035), 1.83, (0, -1), 0.6)
    box('MK_mc_counter', M['sign_bg'], u0, u1, L1, L1 + 0.92, v0, v1)
    box('COL_mk_mc_counter', None, u0, u1, L1, L1 + 1.0, v0, v1)
    for k in range(1, 4):                      # faceted black front (photos 2/3): thin light-grey lines, west + south faces
        v = v0 + (v1 - v0) * k / 4
        box('MK_mc_facet', M['floor_dark'], u0 - 0.008, u0 - 0.002, L1 + 0.05, L1 + 0.88, v - 0.015, v + 0.015)
    for u in (u0 + 0.45, u1 - 0.45):
        box('MK_mc_facet', M['floor_dark'], u - 0.015, u + 0.015, L1 + 0.05, L1 + 0.88, v0 - 0.008, v0 - 0.002)
    box('MK_mc_top', M['wall_paint'], u0 - 0.03, u1 + 0.03, L1 + 0.92, L1 + 0.97, v0 - 0.03, v1)
    box('MK_mc_well', M['steel'], u0 + 0.35, u1 - 0.25, L1 + 0.97, L1 + 0.99, v0 + 0.3, v1 - 0.3)
    box('MK_mc_case_goods', M['accent_green'], u0 + 0.4, u1 - 0.3, L1 + 0.99, L1 + 1.12, v0 + 0.5, v1 - 0.6)
    # glass guard on the customer sides (west + south edge) up to 1.55, steel posts
    box('MK_mc_glass', M['glass'], u0 + 0.03, u0 + 0.06, L1 + 0.97, L1 + 1.55, v0 + 0.03, v1 - 0.05)
    box('MK_mc_glass', M['glass'], u0 + 0.03, u1 - 0.05, L1 + 0.97, L1 + 1.55, v0 + 0.03, v0 + 0.06)
    for (u, v) in ((u0 + 0.045, v0 + 0.045), (u0 + 0.045, v1 - 0.07), (u1 - 0.07, v0 + 0.045)):
        box('MK_mc_glass_post', M['steel'], u - 0.02, u + 0.02, L1 + 0.97, L1 + 1.55, v - 0.02, v + 0.02)
    inst('dl', (u0 + u1) / 2, (v0 + v1) / 2, CEIL - 0.02)

# ------------------------------------------------------------------ Starbucks (light-green area; photos 10-12)
# r6.1 §2 option A (review-r6.1): the south liner face is SB_VS (r6.1 3.35; r7.0 C3 2.35, main's glass v 2.0); the room keeps the
# PCA plan's interior depth behind it: the north wall moves out to v SB_VN2 = 13.5 for u SB_UR (24.6) .. 38.9 (L-shaped
# room; the western leg keeps the plan line v ~10.6). The r6 compression (SQ) is undone; the plan fit-out is TRANSLATED by
# SB_DV = +2.9: ring centre (31.58, 6.47 + 2.9), the plan radii (sb_ring r_counter_px / r_ramp_out_px), platform, stair,
# back bar + service counter, menus, coffers, pendants, the navy pillar and the tan TV column. The lounge (booths along the
# liner, tables, armchairs) is laid out for a 1.5 m clear path from the S door to the ramp foot and to the hall doorway.
SB_DV = 2.9
SB_C = (J['sb_ring']['c_uv'][0], J['sb_ring']['c_uv'][1] + SB_DV)          # (31.58, 9.37)
SB_R = J['sb_ring']['r_counter_px'] / SCALE                                 # 2.265
SB_RIN, SB_ROUT = SB_R + 0.15, J['sb_ring']['r_ramp_out_px'] / SCALE - 0.1  # ramp 2.415 .. 3.523 (outer wall face 3.62)
SB_UR, SB_VN2 = 24.6, 13.5                 # return wall u / new north wall centre v (face 13.4)
SB_VN = SB_VN2 - 0.1 - 1.0                 # platform + stair north edge: 1.0 m clear before the north wall (12.4)
SB_UE = 35.4                               # platform west edge north of the ring (plan sb_platform edge u 35.2-35.6 at v 10.9-12.2 after +2.9)
SB_COLS = [(31.892, 4.881 + SB_DV),        # navy STARBUCKS pillar (plan columns.starbucks[0]) -> inside the ring disc
           (24.147, 4.901 + SB_DV)]        # tan TV column (plan columns.starbucks[1]); clear of the booths (r7.0: v 2.4-3.0)

def build_starbucks():
    S = J['sb_ring']
    uA, uB = P(0, 228)[0], P(0, 740)[0]
    vW = P(1022, 0)[1]
    vS = SB_VS
    vWood = P(1150, 0)[1] + SB_DV               # plan wood / carpet line + 2.9
    box('FL_sb_carpet', M['wood_light'], uB, uA, L1, L1 + 0.006, vWood, vW)
    box('FL_sb_carpet', M['wood_light'], SB_UR, uA, L1, L1 + 0.006, vW, SB_VN2 - 0.1)
    box('FL_sb_wood', M['wood'], uB, uA, L1, L1 + 0.006, vS, vWood)
    # bar platform (RIM) behind the ring; ring = the platform's curved parapet (photo 10); LEFT of the ring (north, seen
    # from the lounge) a straight stair; RIGHT (south) the accessible curved ramp between the ring and an outer wall
    cu, cv = SB_C; R = SB_R
    uE = SB_UE                                   # platform west edge north of the ring (south of it: the ramp wall at cu)
    vN_ = SB_VN
    kR = R / 2.0
    def pol(r, phi):                             # uv polar around the ring centre (phi deg: 0 = +u, 90 = +v)
        return (cu + r * math.cos(math.radians(phi)), cv + r * math.sin(math.radians(phi)))
    pe = pol(R, 25)                              # north-east end of the parapet
    plat = [(uE, uA - 0.05, vS, vN_), (cu, uE, vS, cv - R + 0.15), (cu + 0.6, uE, cv - R, pe[1]),
            (cu - 1.4 * kR, cu + 1.4 * kR, cv - 1.4 * kR, cv + 1.4 * kR), (cu - 1.8 * kR, cu + 0.6, cv - 0.6, cv + 0.6),
            (cu - 0.6, cu + 0.6, cv - 1.8 * kR, cv + 1.8 * kR)]
    for k, (u0, u1, v0, v1) in enumerate(plat):
        walk('sb_plat', u0, u1, v0, v1, RIM)
        if k < 3: box('FL_sb_plat', M['floor_tile'], u0, u1, L1, RIM, v0, v1)
    cyl('FL_sb_disc', M['floor_tile'], cu, cv, R, L1, RIM, 24)
    # ring parapet: phi 25 -> 270 (the half facing the lounge, the stair and the ramp); tan stucco, black cap, tile base
    N = 16
    for k in range(N):
        f0, f1 = 25 + 245 * k / N, 25 + 245 * (k + 1) / N
        p0, p1 = pol(R, f0), pol(R, f1)
        seg('SB_ring', M['wood_light'], p0, p1, 0.25, L1, RIM + 0.45)
        seg('SB_ring_cap', M['dark_metal'], p0, p1, 0.32, RIM + 0.45, RIM + 0.51)
        seg('SB_ring_base', M['floor_dark'], p0, p1, 0.29, L1, L1 + 0.2)
        seg('COL_sb_ring', None, p0, p1, 0.25, L1, RIM + 1.8)
    # r6.1: the stair north of the ring starts at the parapet's NE end (plan platform edge u ~35.4); guard along the
    # platform's north edge between the ring and the stair top, and along the stair + platform north edge (v SB_VN)
    st_v0 = pe[1] + 0.06
    guard('GR_sb_n', (pe[0] + 0.1, pe[1] + 0.02), (uE, pe[1] + 0.02), RIM)
    guard('GR_sb_nn', (uE, vN_), (uA - 0.05, vN_), RIM)
    # ramp: phi 180 (foot, L1, facing the lounge) -> 270 (top, RIM, onto the platform south of the ring)
    r_in, r_out = SB_RIN, SB_ROUT
    rm_, wr = (r_in + r_out) / 2, r_out - r_in
    NR = 18
    for k in range(NR):
        f0, f1 = 180 + 90 * k / NR, 180 + 90 * (k + 1) / NR
        y0, y1 = L1 + (RIM - L1) * k / NR, L1 + (RIM - L1) * (k + 1) / NR
        ramp('sb_ramp', pol(rm_, f0 - 1.5), pol(rm_, f1 + 1.5), wr + 0.1, y0, y1)
        seg('SB_ramp', M['floor_tile'], pol(rm_, f0), pol(rm_, f1), wr + 0.1, L1, y1)
        q0, q1 = pol(r_out + 0.1, f0), pol(r_out + 0.1, f1)
        seg('SB_ramp_wall', M['wood_light'], q0, q1, 0.2, L1, y1 + 0.5)
        seg('SB_ramp_wall_cap', M['dark_metal'], q0, q1, 0.24, y1 + 0.5, y1 + 0.53)
        seg('COL_sb_ramp_wall', None, q0, q1, 0.2, L1, y1 + 1.9)
        for r in (r_in + 0.05, r_out - 0.05):
            seg('SB_hand', M['dark_metal'], pol(r, f0), pol(r, f1), 0.04, (y0 + y1) / 2 + 0.85, (y0 + y1) / 2 + 0.9)
    # outer wall continues as the platform's west edge to the south liner (plan right arc)
    q0, q1 = pol(r_out + 0.1, 270), (cu - 0.05, vS)
    seg('SB_ramp_wall', M['wood_light'], q0, q1, 0.2, L1, RIM + 0.5)
    seg('SB_ramp_wall_cap', M['dark_metal'], q0, q1, 0.24, RIM + 0.5, RIM + 0.55)
    seg('COL_sb_platform_w', None, q0, q1, 0.2, L1, RIM + 1.8)
    # r7.0 owner (2026-12-24, on the r70_sb shot): "Starbucks 里面…没有[楼梯]…这一侧完全就是窗户什么的和墙" -> the r5 plan
    # stair north of the ring (ST_sb, 4 risers lounge -> platform) is removed; the platform is reached by the curved ramp
    # only. Its west edge u = uE between the parapet end and the north edge is closed with a guard on the platform.
    guard('GR_sb_w', (uE, st_v0 - 0.04), (uE, vN_), RIM)
    # back bar + menu boards (photos 10-12): plan geometry + SB_DV
    BB = J['sb_bar']
    sh = lambda q: (q[0], q[1] + SB_DV)
    (ua, va), (ub, vb) = [sh(p) for p in BB['back_bar']['uv']]
    va, vb = max(va, vS + 0.05), max(vb, vS + 0.05)           # r6.1: the plan's south end lies under the liner -> clipped
    box('SB_backbar', M['wood'], min(ua, ub), max(ua, ub), RIM, RIM + 0.95, min(va, vb), max(va, vb))
    box('SB_backbar_top', M['dark_metal'], min(ua, ub), max(ua, ub), RIM + 0.95, RIM + 0.99, min(va, vb), max(va, vb))
    box('COL_sb_backbar', None, min(ua, ub), max(ua, ub), RIM, RIM + 1.0, min(va, vb), max(va, vb))
    for k in range(5):
        v = min(va, vb) + 0.5 + k * (abs(vb - va) - 1.0) / 4
        box('SB_menu', M['sign_bg'], uA - 0.25, uA - 0.2, RIM + 1.7, RIM + 2.5, v - 0.45, v + 0.45)
        box('SB_menu_glow', M['light'], uA - 0.27, uA - 0.25, RIM + 2.3, RIM + 2.45, v - 0.35, v + 0.35)
    (ua, va), (ub, vb) = [sh(p) for p in BB['service']['uv']]
    if vb < vS + 0.4:                                          # r6.1: clip the south end 0.4 m off the liner
        (ub, vb) = frac((ua, va), (ub, vb), (va - vS - 0.4) / (va - vb))
    seg('SB_service', M['wood'], (ua, va), (ub, vb), 0.7, RIM, RIM + 0.95)
    seg('SB_service_top', M['dark_metal'], (ua, va), (ub, vb), 0.76, RIM + 0.95, RIM + 0.99)
    seg('COL_sb_service', None, (ua, va), (ub, vb), 0.7, RIM, RIM + 1.0)
    pc = frac((ua, va), (ub, vb), 0.72)
    box('SB_pastry', M['glass'], pc[0] - 0.35, pc[0] + 0.35, RIM + 0.99, RIM + 1.5, pc[1] - 0.6, pc[1] + 0.6)
    pf = frac((ua, va), (ub, vb), 0.9)
    box('SB_fridge', M['steel'], pf[0] - 0.4, pf[0] + 0.4, RIM, RIM + 2.0, pf[1] - 0.45, pf[1] + 0.35)
    box('SB_fridge_glow', M['light'], pf[0] - 0.42, pf[0] - 0.4, RIM + 0.2, RIM + 1.8, pf[1] - 0.35, pf[1] + 0.25)
    for t in (0.15, 0.35):
        pm = frac((ua, va), (ub, vb), t)
        box('SB_machine', M['steel'], pm[0] - 0.3, pm[0] + 0.3, RIM + 0.99, RIM + 1.45, pm[1] - 0.35, pm[1] + 0.35)
    # siren logos: back wall + on the door bay's glass above the door (flat discs: green, white ring, green centre)
    for r, m, d in ((0.55, M['sb_green'], 0.04), (0.45, M['trim_white'], 0.05), (0.33, M['sb_green'], 0.06)):
        wdisc('SB_siren', m, uA - 0.12, P(1120, 0)[1] + SB_DV, 2.6, r, (-1, 0), d)
    for r, m, d in ((0.36, M['sb_green'], 0.0), (0.29, M['trim_white'], 0.01), (0.21, M['sb_green'], 0.02)):
        wdisc('SB_siren', m, 25.4, SB_VL + 0.11, 3.0, r, (0, 1), d)
    # STARBUCKS pillar (navy column SB_COLS[0]) with vertical letters facing the hall side (-u)
    pu, pv = SB_COLS[0]
    for k, ch in enumerate('STARBUCKS'):
        text('SB_letter', M['sign_text'], ch, (pu - 0.45, pv), 2.88 - k * 0.19, (-1, 0), 0.16, 0.02)
    # coffered light-wood canopy over the round counter (photos 10, 12)
    for i in range(3):
        for j in range(3):
            du, dv = (i - 1) * 1.5, (j - 1) * 1.5
            box('SB_coffer', M['wood'], cu + du - 0.7, cu + du + 0.7, 3.15 + 0.12 * ((i + j) % 2), 3.3 + 0.12 * ((i + j) % 2), cv + dv - 0.7, cv + dv + 0.7)
            inst('dl', cu + du, cv + dv, 3.13 + 0.12 * ((i + j) % 2))
    # cylinder pendants elsewhere (black ceiling); plan positions + SB_DV (r6.1), only those inside the L-shaped room
    for (x, y) in ((1100, 520), (1180, 520), (1100, 640), (1200, 640), (1060, 700), (1200, 450)):
        u, v = P(x, y); v += SB_DV
        if v > (SB_VN2 - 0.6 if u > SB_UR + 0.3 else vW - 0.6): continue
        # r6.9 S4 (r6.9-brief §2 S4): no pendant whose bottom (2.88) is lower than tread + 2.10 over the landing / flight
        if any(S_DOOR[0] - 0.12 - 0.14 < u < S_DOOR[1] + 0.12 + 0.14 and S_LAND_V[0] - 0.14 < vv < S_LAND_V[0] + 0.14 + 1.2 + S_N * S_GOING
               and 2.88 < s_tread(vv) + 2.10 for vv in (v - 0.14, v, v + 0.14)):
            print('[r6.9] pendant dropped over the S stair', round(u, 2), round(v, 2)); continue
        cyl('SB_pendant', M['dark_metal'], u, v, 0.14, 2.9, 3.25, 8); cyl('SB_pendant_lamp', M['light'], u, v, 0.12, 2.88, 2.9, 8)
    # south liner (r6 §6.1; r7.0 C3: main's glass line v 2.0): liner centre v SB_VL 2.27; glass between the brick piers
    # (pier +- 0.35 + 0.25 reveal), 0.15-3.5; lane A's S door u 24.3-26.5 (glass door, collider)
    gaps = []
    for pa_, pb_ in zip(ARC_PIERS, ARC_PIERS[1:]):
        g0, g1 = max(pa_ + 0.6, uB), min(pb_ - 0.6, uA - 0.2)
        if g1 - g0 < 0.3: continue
        if g0 < S_DOOR[0] < g1:
            # r6.9 S6: the door gap is open from S_SILL up (glass door + COL built below); wall_paint infill under the sill
            gaps += [(g0 - uB, S_DOOR[0] - uB, 3.5, M['glass'], True), (S_DOOR[0] - uB, S_DOOR[1] - uB, S_HEAD + 0.05, None, False),
                     (S_DOOR[1] - uB, g1 - uB, 3.5, M['glass'], True)]
        else:
            gaps.append((g0 - uB, g1 - uB, 3.5, M['glass'], True))
    wall_gaps('WL_sb_south', M['wall_paint'], (uB, SB_VL), (uA, SB_VL), gaps, t=0.15)
    # r6.9 S6: sill at S_SILL: wall_paint infill L1 .. S_SILL (behind the landing), glass door + COL from the sill.
    # r7.0 C2: sill local 1.75; the door head rises 3.5 -> S_HEAD 3.81 (clear 2.06 >= 2.05; frame top 3.86 = CE_sb underside)
    seg('WL_sb_south_sill', M['wall_paint'], (S_DOOR[0], SB_VL), (S_DOOR[1], SB_VL), 0.15, L1, S_SILL)
    seg('WL_sb_south_in', M['glass'], (S_DOOR[0], SB_VL), (S_DOOR[1], SB_VL), 0.05, S_SILL, S_HEAD)
    seg('COL_WL_sb_south_door', None, (S_DOOR[0], SB_VL), (S_DOOR[1], SB_VL), 0.2, L1, S_SILL + 2.2)
    for u in S_DOOR + (25.4,):               # door frame (dark aluminium) + push bar
        box('SB_door_frame', M['dark_metal'], u - 0.04, u + 0.04, S_SILL, S_HEAD, SB_VL - 0.04, SB_VL + 0.04)
    box('SB_door_frame', M['dark_metal'], S_DOOR[0], S_DOOR[1], S_HEAD, S_HEAD + 0.05, SB_VL - 0.04, SB_VL + 0.04)
    box('SB_door_bar', M['steel'], 24.7, 26.1, S_SILL + 0.9, S_SILL + 0.94, SB_VL + 0.04, SB_VL + 0.09)
    # lounge (photo 11): purple wall decor (red velvet curtain, TV, frames), olive armchairs, poufs, low tables.
    # r6.1 §2: the western leg's wall did not move, so the plan's armchairs / poufs / curtain / TV stay at plan positions;
    # the frames move to the new north wall (v 13.4) east of the return wall; low tables spread over v 4.5-9.0 west of
    # the ring and in the western leg + one group in the new north-west corner, keeping a >= 1.5 m path S door ->
    # (north along u ~25.5-27) -> ramp foot (28.6, 9.4) and S door -> (west along v ~5.5-7.5) -> hall doorway (12.3, 9.3)
    vw = vW - 0.12
    c0, c1 = P(0, 700)[0], P(0, 760)[0]
    box('SB_curtain', M['neu_red'], c1, c0, L1, 3.3, vw - 0.12, vw)
    tv = P(0, 600)[0]
    box('SB_tv', M['sign_bg'], tv - 0.8, tv + 0.8, 2.0, 2.9, vw - 0.06, vw)
    vn2 = SB_VN2 - 0.12
    for k in range(5):
        u = SB_UR + 0.9 + k * 0.55
        box('SB_frame', M['wood_light'], u - 0.2, u + 0.2, 1.7 + 0.2 * (k % 2), 2.2 + 0.2 * (k % 2), vn2 - 0.04, vn2)
    for (x, y) in ((1040, 560), (1040, 610), (1040, 660)):
        u, v = P(x, y)
        if (x, y) == (1040, 560): v += 0.1   # r6.9 S5 (L): 1.27 m clear between the TV column and this armchair
        inst('armchair', u, v, L1, -math.pi / 2)
    for (x, y, m) in ((1075, 585, 'wood_light'), (1075, 635, 'wood')):
        u, v = P(x, y)
        if (x, y) == (1075, 585): v -= 0.6   # r6.9 S5 (L): clears the stair-foot -> hall-doorway path north of the TV column
        cyl('SB_pouf', M[m], u, v, 0.4, L1, L1 + 0.42, 12)
    for (u, v) in ((17.2, 5.0), (18.0, 8.0), (26.9, 12.6)):
        inst('sblow2', u, v, L1, 0.0)
    for v in (11.2, 12.4):                     # 2 armchairs against the return wall, facing +u
        inst('armchair', SB_UR + 0.55, v, L1, 0.0)
    # TV on the tan column (photo 11)
    cu2, cv2 = SB_COLS[1]
    box('SB_tv2', M['sign_bg'], cu2 - 0.6, cu2 + 0.6, 2.2, 2.9, cv2 + 0.4, cv2 + 0.46)
    # purple booths along the new liner + high white tables with navy stools (photo 10), split at the S door
    # r6.9 S4: the booths end 0.10 m short of the landing walls (outer faces S_DOOR -/+ 0.12)
    for k, (e0, e1) in enumerate(((19.4, S_DOOR[0] - 0.12 - 0.10), (S_DOOR[1] + 0.12 + 0.10, 29.4))):
        box('SB_booth', M['purple'], e0, e1, L1, L1 + 0.45, vS + 0.05, vS + 0.65)
        box('SB_booth_back', M['purple'], e0, e1, L1 + 0.45, L1 + 1.2, vS + 0.05, vS + 0.25)
        box('COL_sb_booth%d' % k, None, e0, e1, L1, L1 + 1.2, vS + 0.05, vS + 0.65)
    for u in (20.4, 22.6, 28.6):   # r6.9 S4: 27.7 -> 28.6 (stools 27.75: >= 0.9 m from the flight's east wall 26.62; L)
        inst('sbhigh2', u, vS + 1.6, L1, 0.0)
    build_sdoor_stair()
    # purple wedge ottomans in front of the ring (north-west quadrant)
    for phi in (140, 125):
        p = pol(R + 0.4, phi)
        box('SB_ottoman', M['purple'], p[0] - 0.35, p[0] + 0.35, L1, L1 + 0.42, p[1] - 0.35, p[1] + 0.35)

# ------------------------------------------------------------------ r6.9 Starbucks S door: landing + 10-riser stair
def s_tread(v):
    """local height of the S door landing / flight tread at plan v (L1 north of the last riser); r6.9-brief §2 S2/S3"""
    v0 = S_LAND_V[1]
    if v <= v0: return S_SILL
    k = min(S_N, int((v - v0) / S_GOING) + 1)
    return S_SILL - S_RISE * k

def vprof(name, mat, u0, u1, prof):
    """r6.9: visible prism = a (v, y) profile polygon extruded along u from u0 to u1 (sloped stair walls, caps, rails)"""
    import bmesh
    me = bpy.data.meshes.new(nm(name)); o = bpy.data.objects.new(me.name, me); bpy.context.collection.objects.link(o)
    bm = bmesh.new()
    def V(u, v, y):
        x, z = G.W(u, v); return bm.verts.new((x, -z, y))
    a = [V(u0, v, y) for v, y in prof]; b = [V(u1, v, y) for v, y in prof]
    bm.faces.new(a); bm.faces.new(b[::-1])
    n = len(prof)
    for i in range(n):
        j = (i + 1) % n; bm.faces.new((a[i], b[i], b[j], a[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if mat is not None: me.materials.append(mat)
    return o

def build_sdoor_stair():
    """r6.9-brief §2 S2/S3 option A (L): landing u S_DOOR x v S_LAND_V at S_SILL inside the S door; 10 risers x S_RISE going
    0.28 on the door axis descending north (+v) from the landing edge (r7.0: v 3.55, last riser v 6.07; rise 0.16) to L1; solid wall_paint
    stringer walls both sides (also closing the landing's west / east sides, 1.5 m above the lounge) with a dark_metal cap
    and a steel handrail at 0.9 above the nosing line; the space under the flight is closed (treads are solid from L1).
    Helpers: WALK_sb_sland (landing) and one sloped STAIR_sb_sflight on the tread-centre line, overlapping the landing and
    the L1 floor by 0.06 (r6.8 Ell lesson + the sunken.js seam guard). COL along both sides of the landing and the flight."""
    ua, ub = S_DOOR                       # landing u 24.30-26.50
    fa, fb = S_FLIGHT_U                   # flight u 24.50-26.50
    lv0, lv1 = S_LAND_V
    vend = lv1 + (S_N - 1) * S_GOING      # last riser (r7.0: 6.07)
    T, H = 0.12, 0.9                      # wall thickness, rail height above the nosing (src: r6.9-brief §2 S3, L)
    nose = lambda v: S_SILL - S_RISE * (v - lv1) / S_GOING          # nosing line (riser k at v lv1 + 0.28 (k-1))
    # landing (solid block L1 .. S_SILL) + treads 1..9 (solid from L1: no space under the flight)
    box('SB_sland', M['floor_tile'], ua, ub, L1, S_SILL, lv0, lv1)
    for k in range(1, S_N):
        va = lv1 + (k - 1) * S_GOING; y = S_SILL - S_RISE * k
        box('SB_stread', M['floor_tile'], fa, fb, L1, y, va, va + S_GOING)
    for k in range(S_N):                  # steel nosing on every riser edge (landing edge + 9 treads)
        va = lv1 + k * S_GOING; y = S_SILL - S_RISE * k
        box('SB_snose', M['steel'], fa, fb, y - 0.02, y + 0.004, va - 0.004, va + 0.03)
    # stringer walls: east = landing + flight (one profile), west = landing piece + jog at the landing edge + flight piece
    ytop0, ytop1 = S_SILL + H, nose(vend) + H
    east = [(lv0, L1), (vend, L1), (vend, ytop1), (lv1, ytop0), (lv0, ytop0)]
    vprof('SB_swall', M['wall_paint'], ub, ub + T, east)
    vprof('SB_swall', M['wall_paint'], ua - T, ua, [(lv0, L1), (lv1 + T, L1), (lv1 + T, ytop0), (lv0, ytop0)])
    vprof('SB_swall', M['wall_paint'], ua, fa, [(lv1, L1), (lv1 + T, L1), (lv1 + T, ytop0), (lv1, ytop0)])
    vprof('SB_swall', M['wall_paint'], fa - T, fa, [(lv1 + T, L1), (vend, L1), (vend, ytop1), (lv1 + T, nose(lv1 + T) + H)])
    # dark_metal caps (on the wall tops) + steel handrails on the inner faces
    def cap(u0, u1, va, vb):
        ya, yb = (ytop0 if va <= lv1 else nose(va) + H), (ytop0 if vb <= lv1 else nose(vb) + H)
        vprof('SB_scap', M['dark_metal'], u0, u1, [(va, ya), (vb, yb), (vb, yb + 0.04), (va, ya + 0.04)])
    for (u0, u1) in ((ub - 0.01, ub + T + 0.01),):
        cap(u0, u1, lv0, lv1); cap(u0, u1, lv1, vend)
    cap(ua - T - 0.01, ua + 0.01, lv0, lv1 + T); cap(ua, fa, lv1, lv1 + T); cap(fa - T - 0.01, fa + 0.01, lv1 + T, vend)
    for (u0, u1, va) in ((ub - 0.05, ub, lv0 + 0.1), (fa, fa + 0.05, lv1 + T)):
        ya = (S_SILL if va <= lv1 else nose(va)) + H - 0.08
        vprof('SB_shand', M['steel'], u0, u1, [(va, S_SILL + H - 0.08), (lv1, S_SILL + H - 0.08), (vend, nose(vend) + H - 0.08),
                                               (vend, nose(vend) + H - 0.04), (lv1, S_SILL + H - 0.04), (va, S_SILL + H - 0.04)]
              if va < lv1 else [(va, ya), (vend, nose(vend) + H - 0.08), (vend, nose(vend) + H - 0.04), (va, ya + 0.04)])
    vprof('SB_shand', M['steel'], ua, ua + 0.05, [(lv0 + 0.1, S_SILL + H - 0.08), (lv1, S_SILL + H - 0.08),
                                                  (lv1, S_SILL + H - 0.04), (lv0 + 0.1, S_SILL + H - 0.04)])
    # colliders (box AABBs: L1 .. S_SILL + 1.2, so they block from the lounge and from the landing / treads alike)
    yc = S_SILL + 1.2
    box('COL_sb_swall_e', None, ub, ub + T, L1, yc, lv0, vend)
    box('COL_sb_swall_w', None, ua - T, ua, L1, yc, lv0, lv1 + T)
    box('COL_sb_swall_j', None, ua - T, fa, L1, yc, lv1, lv1 + T)
    box('COL_sb_swall_wf', None, fa - T, fa, L1, yc, lv1, vend)
    # walkables: landing (overlaps the liner face 0.08 and the flight 0.06) + sloped flight on the tread-centre line
    walk('sb_sland', ua, ub, lv0 - 0.08, lv1 + 0.06, S_SILL)
    yc_ = lambda v: S_SILL - S_RISE * ((v - lv1) / S_GOING + 0.5)   # tread-centre line (= L1 at v lv1 + 9.5 x 0.28; r7.0: 6.21)
    va_, vb_ = lv1 - 0.06, lv1 + (S_N - 0.5) * S_GOING + 0.06
    ramp('sb_sflight', ((fa + fb) / 2, vb_), ((fa + fb) / 2, va_), fb - fa, yc_(vb_), yc_(va_))
    print(f'[r6.9] S stair: landing {ua}-{ub} x {lv0}-{lv1} at {S_SILL:.2f}, flight {fa}-{fb} x {lv1}-{vend:.2f}, '
          f'STAIR_ v {va_:.2f}-{vb_:.2f} y {yc_(va_):.3f}..{yc_(vb_):.3f}')

# ------------------------------------------------------------------ SW door route: stair enclosure + vestibule
def build_atm():
    """r5.2: angled wall at the corridor's east end facing back toward the red-canopy entrance (plan px (100,530)-(80,542),
    rebuilt at the widened corridor's step-back) with a Bank of America ATM (user request): recessed niche, stainless frame,
    screen, keypad shelf, card slot, navy/red header with the name and a simple flag-like mark."""
    A, B = (U_A, VS2), (U_B, 52.33)
    L = seglen(A, B); d = unit(A, B); n = (-d[1], d[0])          # n points into the corridor (-u, +v: toward the canopy)
    if n[0] > 0: n = (-n[0], -n[1])
    pt = lambda sx, dn: (A[0] + d[0] * sx + n[0] * dn, A[1] + d[1] * sx + n[1] * dn)
    def pbox(name, mat, s0, s1, d0, d1, y0, y1):                  # box aligned with the wall: along s, across d
        return seg(name, mat, pt(s0, (d0 + d1) / 2), pt(s1, (d0 + d1) / 2), d1 - d0, y0, y1)
    sc = L / 2; s0, s1 = sc - 0.5, sc + 0.5
    wall_gaps('WL_atm', M['wall_paint'], A, B, [(s0, s1, 2.45, None, False)])
    pbox('COL_atm', None, s0, s1, -0.35, 0.05, L1, 2.45)
    # niche: back, sides, floor plate, stainless frame
    pbox('ATM_niche', M['steel'], s0, s1, -0.36, -0.32, L1, 2.45)
    for sx in (s0, s1 - 0.04):
        pbox('ATM_niche', M['steel'], sx, sx + 0.04, -0.36, 0.1, L1, 2.45)
    pbox('ATM_niche', M['steel'], s0, s1, -0.36, 0.1, 2.41, 2.45)
    for (a0, a1, y0, y1) in ((s0 - 0.08, s0, L1, 2.53), (s1, s1 + 0.08, L1, 2.53), (s0 - 0.08, s1 + 0.08, 2.45, 2.53)):
        pbox('ATM_frame', M['steel'], a0, a1, 0.1, 0.14, y0, y1)
    # ATM: lower cabinet, upper fascia, screen, keypad shelf + pad, card slot
    pbox('ATM_body', M['dark_metal'], s0 + 0.06, s1 - 0.06, -0.32, -0.05, L1, 1.0)
    pbox('ATM_body', M['steel'], s0 + 0.06, s1 - 0.06, -0.32, -0.15, 1.0, 2.1)
    pbox('ATM_screen', M['accent_mint'], sc - 0.25, sc + 0.25, -0.15, -0.13, 1.38, 1.76)
    pbox('ATM_screen_bezel', M['sign_bg'], sc - 0.3, sc + 0.3, -0.16, -0.15, 1.33, 1.81)
    pbox('ATM_shelf', M['steel'], s0 + 0.08, s1 - 0.08, -0.32, 0.08, 1.0, 1.05)
    pbox('ATM_keypad', M['sign_bg'], sc - 0.13, sc + 0.13, -0.12, 0.04, 1.05, 1.07)
    pbox('ATM_slot', M['dark_metal'], sc + 0.18, sc + 0.34, -0.15, -0.12, 1.2, 1.25)
    pbox('ATM_slot_light', M['accent_green'], sc + 0.18, sc + 0.34, -0.12, -0.115, 1.255, 1.27)
    pbox('ATM_cash', M['sign_bg'], sc - 0.2, sc + 0.2, -0.15, -0.13, 1.12, 1.16)
    # header: navy panel with a red stripe, the name (given by the user) and a simple flag-like mark (stacked bars)
    pbox('ATM_header', M['navy'], s0 - 0.25, s1 + 0.25, 0.1, 0.16, 2.55, 3.0)
    pbox('ATM_header_red', M['neu_red'], s0 - 0.25, s1 + 0.25, 0.1, 0.17, 2.55, 2.61)
    for k, mat in enumerate(('neu_red', 'trim_white', 'neu_red')):
        pbox('ATM_flag', M[mat], s0 - 0.18, s0 + 0.02, 0.16, 0.175, 2.7 + k * 0.07, 2.75 + k * 0.07)
    text('ATM_name', M['sign_text'], 'Bank of America', pt(sc + 0.12, 0.18), 2.7, n, 0.12)

def build_sw():
    u0, u1, v0, v1 = 0.3, P(0, 920)[0], P(1130, 0)[1], P(1025, 0)[1]
    vd0, vd1 = 8.9, v1 - 0.2
    wall('SW_wall', M['wall_paint'], [(u0, v0), (u1, v0)])
    wall_gaps('SW_front', M['wall_paint'], (u1, v0), (u1, v1), [(vd0 - v0, vd1 - v0, 2.4, None, False)])
    # exterior west face liner with the exterior SW doorway (v 5.0-7.0)
    wall_gaps('SW_liner', M['wall_paint'], (u0, v0), (u0, v1), [(0.0, 7.0 - v0, 2.75, M['glass'], False)], t=0.15)
    # vestibule toward the hall
    vu1 = P(0, 885)[0]
    wall('SW_vest', M['wall_paint'], [(u1, vd0), (vu1, vd0)])
    # grey stair (visual only, gated): flight rising -u toward the facade, px 1060-1125 x 995-1050
    sa, sb = P(0, 1050)[0], P(0, 995)[0]
    for k in range(9):
        pa = sb - (sb - sa) * k / 9; pb = sb - (sb - sa) * (k + 1) / 9; yk = L1 + 0.18 * (k + 1)
        box('SW_tread', M['floor_tile'], min(pa, pb), max(pa, pb), L1, yk, v0 + 0.15, 8.6)
    box('SW_gate', M['steel'], sb, sb + 0.05, L1, L1 + 1.0, v0 + 0.15, 8.6)
    box('COL_sw_stair', None, sa - 0.05, sb + 0.1, L1, 2.5, v0, 8.7)

# ------------------------------------------------------------------ furniture (photos 02-06, render 13)
def build_furniture():
    # r6 §2.3 (photo 1): the food-court aisle is empty -> the r5 high tables in front of the counters and the two rows of
    # red round tables between the column rows are removed (queue stanchions instead, build_storefront)
    # dining band (carpet): lime long tables + red round tables (photo 02)
    for x in (551, 683, 816, 950):
        for y in (945, 1040):
            u, v = P(x, y); inst('long6', u, v, L1, math.pi / 2)
        u, v = P(x, 992); inst('round4', u, v)
    u, v = P(420, 1040); inst('round4', u, v)
    # r6 §5.3 West Addition (photos 5/6/7):
    #  pit (lower, along the red row_H columns): rows of long white tables (2 x 1.6 x 0.8 joined) across the pit, black
    #  shell chairs; a clear cross aisle at the WA street door (v 26.6-28.6)
    for v in (17.7, 19.8, 21.9, 24.0, 26.1, 29.1, 31.2, 33.3):
        inst('wlong', -2.35, v, L1, 0.0)
    #  bump (raised, glass side): white square 4-tops with black chairs near the glass, white round tables with red
    #  chairs in the middle; the door lane v 26.4-28.8 stays clear
    for v in (18.2, 20.6, 23.0, 25.3, 30.3, 32.6, 34.9):
        inst('wsq4', -10.0, v, WA_RIM, 0.0)
    for v in (18.6, 21.7, 24.8, 30.6, 33.7):
        inst('wround_red', -6.9, v, WA_RIM, 0.0)
    #  south wing (rim_r): white round tables, red chairs (same set as the bump middle)
    for v in (11.9, 15.3):
        inst('wround_red', -3.0, v, WA_RIM, 0.0)
    #  north raised end (rim_l, by the ramp): red round high tables + black high stools (photo 5)
    for (u, v) in ((-9.7, 37.7), (-5.5, 37.7), (-2.4, 37.3), (-9.7, 39.6)):
        inst('high3', u, v, WA_RIM)
    # downlights in the hall ceilings (r6: the row over the shop-front strip moved under its lower ceiling)
    for x in range(380, 1000, 66):
        for y in (620 + 0, 830):
            u, v = P(x, y)
            if y == 620 and x < 760: continue
            inst('dl', u, v, CEIL - 0.02)
    # linear diffusers (photos 02, 06)
    for y in (812, 905):
        (ua, va), (ub, vb) = P(360, y), P(1000, y)
        box('CE_diffuser', M['dark_metal'], ua - 0.04, ua + 0.04, CEIL - 0.02, CEIL - 0.01, min(va, vb), max(va, vb))
    # r6 §2.8 (photos 1/2): dark charcoal stripe tiles scattered along the food-court aisle (running bond)
    k = 0
    for v in [11.6 + 1.9 * i for i in range(16)]:
        for u in ((9.9, 12.3, 14.7) if k % 2 else (11.1, 13.5)):
            if 11.4 < u < 14.6 and 11.8 < v < 15.8: continue   # elevator
            box('FL_tile_dark', M['floor_dark'], u - 0.6, u + 0.6, L1, L1 + 0.004, v - 0.15, v + 0.15)
        k += 1

# ------------------------------------------------------------------ r6 §5.2 West Addition wood-slat ceiling (photos 5-7)
def build_wa_ceiling():
    """wood-slat ceiling at WA_CEIL over the WA L (south of the double-height north end WA_DH_V), flush round lights
    (Ø 1.2) on a ~3.5 x 4 m grid, small cylinder downlights between them, grey fascia band along the glass"""
    regions = [(-11.4, 0.0, 16.6, WA_DH_V), (-4.3, 0.0, 10.7, 16.6)]
    for (u0, u1, v0, v1) in regions:
        box('WA_ceil', M['wood'], u0, u1, WA_CEIL, WA_CEIL + 0.1, v0, v1)
        n = int((u1 - u0) / 1.2)
        for k in range(1, n + 1):                  # panel joints along v
            uu = u0 + (u1 - u0) * k / (n + 1)
            box('WA_ceil_joint', M['floor_dark'], uu - 0.012, uu + 0.012, WA_CEIL - 0.006, WA_CEIL, v0, v1)
    # edge toward the double-height north end: white fascia
    box('WA_ceil_edge', M['trim_white'], -11.4, 0.0, WA_CEIL - 0.25, HIGH, WA_DH_V - 0.05, WA_DH_V)
    # grey soffit / fascia band where the ceiling meets the glass (photo 6, above the door head)
    for (u0, u1, v0, v1) in ((-11.4, -10.9, 16.6, WA_DH_V), (-11.4, -4.3, 16.6, 17.1), (-4.3, -3.8, 10.7, 16.6), (-4.3, 0.0, 10.7, 11.2)):
        box('WA_soffit', M['floor_tile'], u0, u1, WA_CEIL - 0.45, WA_CEIL, v0, v1)
    lights = []
    for u in (-9.5, -6.0, -2.5):
        for v in (18.8, 22.8, 26.8, 30.8, 34.2):
            lights.append((u, v))
    lights += [(-2.3, 12.4), (-2.3, 15.2)]
    for (u, v) in lights:
        inst('flush', u, v, WA_CEIL)
    for (u, v) in lights:
        for du, dv in ((1.75, 2.0), (-1.75, 2.0)):
            uu, vv = u + du, v + dv
            if -11.0 < uu < -0.3 and (16.9 < vv < WA_DH_V - 0.3 or (uu > -4.0 and 11.0 < vv < 16.9)):
                inst('cyl_dl', uu, vv, WA_CEIL)
