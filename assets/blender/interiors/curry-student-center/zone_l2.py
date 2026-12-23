"""Curry Student Center: the user's 2nd floor "L2" (= NEU "First Floor": Indoor Quad upper floor, West Addition mezzanine).
SKELETON by the Curry L2 lead (2026-12-22). Brief: research/interiors/curry-student-center/l2-brief.md + zone-l2.md.

Not in ZONES yet. Test it alone into scratch (never the shared GLB):
  flock /tmp/neu-blender.lock python3 -I assets/blender/interiors/curry-student-center.py l2 --out=.agent/curry-l2
The coordinator adds 'l2' to ZONES in curry-student-center.py when the specialist's work is accepted.

Frames: plan (u, v) = georef.py (u ENE along the south facade, v NNW); G.W(u, v) -> world (x, z).
Geometry sources (official Northeastern event-venue packets, reference only, git-ignored under
research/raw/interiors/curry-student-center/l2/src/):
  QP  Indoor_Quad_Packet.pdf (eventvenues.sites.northeastern.edu/files/2026/02/), p8 "existing set-up", image 1227x827
      (pdfimages -> IQ-000.png).  Fitted to the r5 PCA column grid (plan_l1_r5.json): 9 columns, RMS 0.05 m to the PCA
      trace (which itself sits 0.61 m RMS on lane A's exterior).  Check: the QP box (897-972 x 590-662) lands 0.05 m from
      the PCA kiosk = the glass elevator (r6 review 2.6).
  WM  West_Addition_Packet.pdf (files/2026/04/), p11 "Mezzanine - existing setup", image 1074x621 (WA-003.png).
      Schematic: 4-point fit, RMS 0.67 m, 4 deg skew -> LOW/MEDIUM.  Shares the double door with QP (0.15 m).
Rules: positions only from QP/WM/r5; anything else is in NOT_FOUND / ASK (l2-brief.md section 6), never guessed.

Object names: every object starts with 'L2_' (helpers: 'COL_L2_', 'WALK_L2_', 'STAIR_L2_').
Materials: reuse materials.py keys only (the GLB is at 21-22 of <= 22 materials). Budget for this zone (GLB < 3 MB total,
Curry is 1.85 MB now): <= 28k visible tris, <= 0.95 MB added, COL <= 150, WALK <= 30, STAIR <= 10.
"""
import math

# ------------------------------------------------------------------ levels (l2-brief.md section 3)
L1 = 0.15          # user 1st floor (r5)
SLAB = 4.30        # top of the 2nd-floor slab built by zone_l1 (CE_slab 3.90-4.30); every r5 stair ends here
L2 = 4.31          # L2 finish top = WALK height (1 cm over the L1 slab top: no z-fighting)
L2_CEIL = 7.0      # L2 ceiling: = the void / WA ceiling height zone_l1 already builds (7.0). PROVISIONAL (no source measures it)
WA_SOFFIT = 4.2    # r6 review 5.2: wood-slat WA ceiling ~4.2 above L1 (owned by zone_l1); the WA mezz slab body is 4.2-4.31 (L2)

# ------------------------------------------------------------------ plan fits (image px -> plan u, v)
def _sim(pts):
    """least-squares similarity f(x, y) = (a x + b y + tx, b x - a y + ty) (image y down -> proper rotation), closed form"""
    n = len(pts)
    mx = sum(p[0][0] for p in pts) / n; my = sum(p[0][1] for p in pts) / n
    mu = sum(p[1][0] for p in pts) / n; mv = sum(p[1][1] for p in pts) / n
    sxx = sum((x - mx) ** 2 + (y - my) ** 2 for (x, y), _ in pts)
    a = sum((x - mx) * (u - mu) - (y - my) * (v - mv) for (x, y), (u, v) in pts) / sxx
    b = sum((y - my) * (u - mu) + (x - mx) * (v - mv) for (x, y), (u, v) in pts) / sxx
    tx = mu - a * mx - b * my; ty = mv - b * mx + a * my
    f = lambda x, y: (a * x + b * y + tx, b * x - a * y + ty)
    return f, [math.dist(f(*p), q) for p, q in pts]

# QP control: column centres (pixel-detected) -> r5 PCA column uv (plan_l1_r5.json columns.row_m / row_e / market)
QP_CTRL = [((238.5, 737), (8.661, 40.996)), ((394, 737), (8.646, 34.972)), ((547, 737), (8.630, 28.993)),
           ((700, 737), (8.614, 22.969)), ((854, 737), (8.598, 16.945)),                    # row_m (u 8.6)
           ((238.5, 536), (16.452, 40.976)), ((1008, 536), (16.372, 10.856)),               # row_e (u 16.4)
           ((83.5, 535), (16.5, 47.0)), ((84.5, 336.5), (24.2, 47.0))]                      # market columns
QP, QP_RES = _sim(QP_CTRL)          # 25.61 px/m, rotation -90.09 deg, RMS 0.05 m

# WM control (schematic): mezz rectangle west corners -> WA bump glass corners (PCA bump), straight flight -> green stair
# flight 2 (r5), double door (WM 34,46) -> QP double door (QP(156, 742))
WM_CTRL = [((313, 580), (-11.92, 36.05)), ((895, 580), (-11.92, 16.0)), ((230, 177.5), (3.95, 37.6)), ((34, 46), (8.43, 44.21))]
WM, WM_RES = _sim(WM_CTRL)          # 28.62 px/m, rotation -94.07 deg (4 deg skew), RMS 0.67 m

# ------------------------------------------------------------------ rooms (plan rects [u0, u1, v0, v1]); status:
#   build = walkable at L2 now; ask = waits for a user answer (l2-brief.md Q#); closed = NOT FOUND -> closing wall only
ROOMS = {
    # QP (Indoor Quad upper floor)
    'quad_w':   dict(rect=[7.0, 17.08, 10.6, 41.5], st='build', src='QP: gallery edge y757 (u 7.84; r5 void edge 7.0) .. pit wall y520 (u 17.08); 21 four-tops, 2-tops on the gallery edge'),
    'quad_sw':  dict(rect=[7.7, 17.08, 6.96, 10.6], st='build', src='QP SW corner x1005-1110: red sofas, door to the SW stair (u 7.08-7.66, v 6.96-8.92); right glass line x1110 = v 6.96'),
    'quad_c':   dict(rect=[17.08, 24.5, 34.28, 41.5], st='build', src='QP north of the pit: curved stair top (u 21.96-24.5, v 31.15-35.05; level Q1), columns row_e / u 24.2'),
    'quad_nw':  dict(rect=[8.71, 16.3, 41.5, 48.35], st='build', src='QP x50-240 / y540-735: curved bench, wide stair (Q3), red + dark sofas'),
    'quad_n':   dict(rect=[16.3, 30.0, 41.5, 48.5], st='build', src='QP x30-240 / y190-540: north lounge, red + dark sofa groups'),
    'quad_e':   dict(rect=[24.5, 30.44, 10.84, 41.5], st='build', src='QP y178-330: 24 four-tops, red sofa pods at the columns (376,200/303), (1025,303)'),
    'quad_pit': dict(rect=[17.08, 24.5, 10.84, 34.28], st='ask', src='QP pit (Q1: level). Default until answered: fenced, not walkable, no pit floor built'),
    'nw_lobby': dict(rect=[7.3, 8.71, 44.45, 50.0], st='build', src='QP vestibule u 7.84-8.71 + r5 NW stair top door (u 7.2, v 48.4-49.75); north end v 50.0 = closing wall (beyond: NOT FOUND)'),
    # bridges round the dining-band void: r5 as built (zone_l1 slab + MZ fascia/glass at u 2.6 / 7.0, v 12.4 / 39.0)
    'bridge_n': dict(rect=[2.6, 7.0, 39.0, 41.0], st='build', src='r5 slab; green stair arrives at v 39.0, u 3.3-4.6 (PCA flight2 top v 39.42; WM 39.1)'),
    'bridge_s': dict(rect=[2.6, 7.0, 10.6, 12.4], st='build', src='r5 slab; WM south piece v 8.6-10.6 (1.5 m off, LOW)'),
    'strip_w':  dict(rect=[0.0, 2.6, 10.6, 41.0], st='build', src='r5 slab (west strip); WM strip u -1.1..0.8 -> joins the WA mezz (Q2)'),
    # WM (West Addition mezzanine): over the WA bump; needs Q2 + the zone_l1 follow-up (WA ceiling 4.2, drop the u 0 balustrade)
    'wa_mezz':  dict(rect=[-11.9, 0.0, 15.7, 36.0], st='ask', src='WM rectangle (65 x 40 ft packet) + strip; exterior slab band 4.3 on the WA glass; r6 review 5.2 (WA ceiling ~4.2); YouVisit WA pano yaw 180'),
    'wa_sw':    dict(rect=[-4.3, 0.0, 10.7, 15.7], st='ask', src='WA south return (PCA rim_r) under WM strip/south piece; LOW'),
    # closed / NOT FOUND
    'court_stair': dict(rect=[0.9, 7.84, 41.5, 47.6], st='closed', src='WM switchback + PCA switchback room: inside lane A open NW court (requests #24) -> not built'),
    'east':     dict(rect=[30.44, 50.4, 0.0, 57.3], st='closed', src='beyond QP y178 / protrusion doors u 36.0 (WRBB? CIE 144?): NOT FOUND'),
    'north':    dict(rect=[8.71, 50.4, 48.5, 57.3], st='closed', src='beyond QP x30-50 (v 48.4-49.1): LGBTQA 101 / offices: NOT FOUND; NE stair top lands here -> stays closed'),
    'south':    dict(rect=[7.0, 30.0, 0.0, 6.96], st='closed', src='beyond QP right glass line x1110 (v 6.96): NOT FOUND'),
}

# stair arrivals at L2 (plan uv; see l2-brief.md section 4 for the L1-side changes)
ARRIVALS = {
    'green': dict(at=(3.95, 39.0), w=1.3, face=(0, 1), st='open after L1 follow-up F1 (drop GS_gate, add STAIR_ for flight 2, gap in MZ glass v 39.0 u 3.25-4.65)'),
    'nw180': dict(at=(7.3, 49.07), w=1.35, face=(1, 0), st='open after L1 follow-up F2 (NS_door -> opening u 7.3, v 48.4-49.75, y 4.3-6.4)'),
    'sw':    dict(at=(7.66, 7.95), w=1.9, face=(1, 0), st='QP door u 7.08-7.66, v 6.96-8.92; flight layout inside the PCA enclosure NOT FOUND -> Q4'),
    'ne':    dict(at=(29.7, 50.5), w=1.0, face=(-1, 0), st='closed (lands north of QP, NOT FOUND)'),
    'elev':  dict(at=(12.9, 13.8), w=2.8, face=(-1, 0), st='glass elevator shaft QP (11.5-14.3, 12.35-15.27) = PCA kiosk; door side NOT FOUND -> Q5'),
}

# dining-band void (opening in L2) as zone_l1 builds it (r5): guards here are COL only (zone_l1 owns MZ_glass / MZ_rail)
VOID = (2.6, 7.0, 12.4, 39.0)
GREEN_GAP = (3.25, 4.65)            # along v 39.0

WA_MEZZ = False                     # set True only after the user's Q2 answer AND the zone_l1 follow-up F5

bk = G = M = None
_n = [0]
def nm(s):
    _n[0] += 1; return f'{s}_{_n[0]}'

def box(name, mat, u0, u1, y0, y1, v0, v1):
    return G.ubox(nm(name), mat, u0, u1, y0, y1, v0, v1)

def seg(name, mat, a, b, t, y0, y1):
    (u0, v0), (u1, v1) = a, b
    L = math.hypot(u1 - u0, v1 - v0)
    if L < 1e-4: return None
    nu, nv = -(v1 - v0) / L, (u1 - u0) / L
    a2 = (u0 - nu * t / 2, v0 - nv * t / 2); b2 = (u1 - nu * t / 2, v1 - nv * t / 2)
    return G.useg(nm(name), mat, a2, b2, t, y0, y1, side=1)

def walk(name, u0, u1, v0, v1, y=L2):
    return box('WALK_L2_' + name, None, u0, u1, y - 0.1, y, v0, v1)

def floor(name, mat, u0, u1, v0, v1):
    """finish 4.30-4.31 on top of zone_l1's slab + its walkable"""
    box('L2_FL_' + name, mat, u0, u1, SLAB, L2, v0, v1)
    walk(name, u0, u1, v0, v1)

def build(bk_, G_, M_):
    global bk, G, M
    bk, G, M = bk_, G_, M_
    print('[l2] QP fit RMS %.3f m, WM fit RMS %.2f m' % (math.sqrt(sum(r * r for r in QP_RES) / len(QP_RES)),
                                                       math.sqrt(sum(r * r for r in WM_RES) / len(WM_RES))))
    import importlib, pathlib, sys
    here = pathlib.Path(__file__).resolve().parent
    parts = [p for p in PARTS if (here / f'l2_{p}.py').exists()]
    if 'shell' not in parts:
        skeleton()                  # part A replaces the skeleton floors / pit fence / void guards
    for p in parts:                 # specialist part modules (zone-l2.md): build(bk, G, M, Z)
        importlib.import_module(f'l2_{p}').build(bk, G, M, sys.modules[__name__])
        print(f'[l2] part {p} built')

PARTS = ['shell', 'quad', 'wa']     # l2_shell.py (A), l2_quad.py (B), l2_wa.py (C, blocked on Q2 + L1 F5)

def skeleton():
    """walkable floors of the 'build' rooms (carpet), the pit fence + void guards (COL only); nothing else"""
    for rid, r in ROOMS.items():
        if r['st'] != 'build': continue
        u0, u1, v0, v1 = r['rect']
        floor(rid, M['carpet'], u0, u1, v0, v1)
    if WA_MEZZ:
        for rid in ('wa_mezz', 'wa_sw'):
            u0, u1, v0, v1 = ROOMS[rid]['rect']
            box('L2_WA_slab', M['ceiling'], u0, u1, WA_SOFFIT, SLAB, v0, v1)
            floor(rid, M['carpet'], u0, u1, v0, v1)
    # pit (Q1): plain finish over the L1 slab, NOT walkable, fenced (COL) on the QP pit edge until the user answers
    u0, u1, v0, v1 = ROOMS['quad_pit']['rect']
    box('L2_FL_pit', M['carpet'], u0, u1, SLAB, L2, v0, v1)
    for a, b in (((u0, v0), (u1, v0)), ((u1, v0), (u1, v1)), ((u1, v1), (u0, v1)), ((u0, v1), (u0, v0))):
        seg('COL_L2_pit', None, a, b, 0.12, L2, L2 + 1.8)
    u0, u1, v0, v1 = VOID
    for a, b in (((u0, v0), (u1, v0)), ((u1, v0), (u1, v1)), ((u0, v1), (GREEN_GAP[0], v1)), ((GREEN_GAP[1], v1), (u1, v1)), ((u0, v0), (u0, v1))):
        seg('COL_L2_void', None, a, b, 0.12, L2, L2 + 1.8)
