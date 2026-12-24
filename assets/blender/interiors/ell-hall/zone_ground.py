"""Ell Hall r3 zone GROUND. Owner: ground specialist (r3, with the tunnel). Brief: research/interiors/ell-hall/zone-ground.md;
notes (camera solves, positions, confidence, requests): research/interiors/ell-hall/ground-r3-notes.md.

Ell Ground Floor ("B") corridor from the tunnel junction east to the elevator / Stair 1 and on to the closed doors toward
Dodge / Mugar at Ell's east face, plus the short west vestibule toward Hayden / Richards (closed grey fire doors, U21).
Order and sides are from the user photos U28-U31 (all looking WEST, so left = south) and U21/U23; metres from camera solves
(notes): south: blue restroom panel, copy-center workroom door, red "<- NU REPROGRAPHICS COPY CENTER" panel, black glazed
copy-center door, service window, red accessible Men panel, held-open grey fire-door pair, teal "EL" elevator; north: grey smart-locker runs, Enabling Engineering 002 door, small locker unit, fire-door pair,
wood door ("MEN"), FedEx box, then the openings of the stairs zone's halls (Stair 1 hall u 42.24-46.04, west flight
u 0.6-2.2 off the vestibule). Every door is closed except the fire-door pair; north doors are fronts only (no rooms).
Frame: Ell plan along the OSM corridor axis (zone_tunnel.ground_frame: a = Ell u, b = n offset, + = south).
Floor y = LV['ground'] 0.15; ceiling CI 2.40 <= ground_ceiling_max 2.45. Object names: GND_*, COL_GND_*, WALK_GND_*.
r6.8 (curry-student-center/r6.8-brief.md §4 E1 / E3; notes research/interiors/ell-hall/r6.8-notes.md): every height here is
MODEL-LOCAL to the floor 0.15 (plan.json levels.sunk_local_floor); ell-hall.py (SUNK) builds this zone with LV ground = 0.15
and moves all of it by levels.ground - 0.15 = -2.29 (world floor -2.14, ceiling 0.11). The Ground elevator front (ELEVATOR)
moves with it; the L2 elevator (zone_lobby) stays. E3a: the Stair 1 hall reaches west to u 39.30 (STAIR1_HALL), its B opening
is u 40.30-41.56, FEDEX moves in front of the white half wall; E3b: the STAIR 2 B landing opening widens to u 0.60-3.22.
r7.0 (curry-student-center/r7.0-brief.md §2 / §4 E1 / E3): levels.ground = -0.85, so the zone moves by -1.00 (world floor
-0.85, ceiling CI 2.40 local = world 1.40); STAIR 2 is one straight flight again, the B opening is u 0.60-2.20 (STAIRW_OPEN).
"""
import pathlib, sys
HERE = pathlib.Path(__file__).resolve().parent
if str(HERE) not in sys.path: sys.path.insert(0, str(HERE))
import zone_tunnel as ZT   # noqa: E402  (shared r3 kit + corridor frame; both files are owned by the r3 tunnel/ground specialist)

GN, WT, CI = ZT.GN, ZT.WALL_GT, ZT.CI
# ---- positions along the corridor (Ell u). Method + error per item: ground-r3-notes.md section 2
ELEV_SHIFT = 3.20              # r3 integration I-9 (review-ground-r3 ruling 2, r3-integration.md I-9): the elevator moves to the
                               # SOUTH wall opposite the Stair 1 foot / B opening of the east lower ramp (u 43.10-44.78; U31: the
                               # elevator is on the right = south, directly beside the foot; U30: elevator on the left = south).
                               # ELEV_SHIFT = 43.10 - 39.90 replaces the ground specialist's U30_SHIFT (2.00) for the U30 items
                               # FIRE_U and locker unit C, as the I-9 list says. L
U29_CAM = 31.0                 # src: U29 camera station (solved: EE door 4.8-5.7 m ahead, h 1.45 m, f 1560 px) L (+-2.5)
BLUE_PANEL = (7.60, 9.60)      # src: U28 order (first panel east of the junction, 2.0 m wide by its pictogram) L
WORK_DOOR = (10.00, 10.90)     # src: U28 (open door with the yellow cart; modelled closed) L
REPRO_PANEL = (11.20, 13.80)   # src: U28 (red panel, 2.6 m: 1.3x the 0.9 m door beside it in image width at equal depth) L
COPY_DOOR = (14.00, 15.00)     # src: U29 solve: dark door base row 300/563 -> Z 17 m -> u 14 (+-2) L
SERVICE_WIN = (18.00, 20.80)   # src: U29 solve: window between the Men panel's far edge (Z 9.7) and Z ~13 L
MEN_PANEL = (21.30, 25.60)     # src: U29 solve: panel bottom edge Z 5.4..9.7 m from the camera L-M
LOCKERS = [(9.00, 18.50), (19.70, 24.50), (34.60 + ELEV_SHIFT, 35.80 + ELEV_SHIFT)]   # src: U29 solve run B Z 6.5..11.3; run A = U28 near-right run
                                                          # (8-10 m, tunnel-research 3); unit C = U30 right of the fire doors
                                                          # (I-9: 37.80-39.00, 0.10 clear of the fire-door stub at 39.10)
LOCKER_D, LOCKER_H, LOCKER_COL = 0.45, 2.10, 0.60   # src: U28 (deep smart lockers to ~2.1 m, ~0.6 m columns) M
LOCKER_ROWS = (0.62, 1.10, 1.58)                    # src: U28 (4 tiers of doors) R
EE_DOOR = (25.30, 26.20)       # src: U29 solve: door bottom corners Z 4.8 / 5.7 m (this pair also fixes f*h) M (relative)
FIRE_U = 36.00 + ELEV_SHIFT    # src: U30 solve: leaves' foot row 340/563 -> Z 4.3 m (ultrawide f ~750 px, h 1.45) from a
                               # camera ~1.9 m east of the elevator's west jamb -> 1.6 m west of it L-M (relative); r3 I-9:
                               # + ELEV_SHIFT (was + U30_SHIFT) -> 39.20; stubs u 39.10-39.30 clear of locker unit C (<= 39.00)
FIRE_STUB = 0.42               # src: U30 (wall stubs each side of the frame, the opening ~2.5 m) R
FIRE_LEAF = 1.00               # src: U30 (leaves ~1 m, held open ~90 deg toward the camera) R
ELEVATOR = (43.10, 44.70)      # r6.8: unchanged; the B opening moved west (40.30-41.56), so U31's "right of the foot" reads
                               # "ahead-right" from the new B landing (known deviation, r6.8-brief §4 E3a). The front moves
                               # down with the zone (-2.29): the shaft goes down to the sunken Ground (E3)
                               # r3 I-9 (review-ground-r3 ruling 2): SOUTH wall facing the B opening of the east lower ramp
                               # (u 43.10-44.78, zone_stairs E_LOW ramp); width 1.60 kept from the U30 solve (door jambs Z 1.9 /
                               # 2.8 m, was 39.90-41.50). Sources U30 (left = south) + U31 (right of the Stair 1 foot) L
MEN_DOOR = (39.30, 40.20)      # src: U30 solve: far jamb Z 3.3 -> 0.5 m west of the (old) elevator's west jamb L-M. r3 I-9: NOT
                               # moved by ELEV_SHIFT: it is a NORTH-wall front, and + 3.20 (42.50-43.40) would fall into the
                               # Stair 1 hall's B opening (no north wall at u 42.44-43.52); kept east of the fire doors and west
                               # of FedEx, i.e. the U30 order on the right (locker C, fire doors, MEN, FedEx) is unchanged.
                               # Its frame's west casing tucks 6 cm into the fire-door stub (hidden)
FEDEX = (42.60, 43.35)         # src: r6.8-brief §4 E3a -- in front of the Stair 1 white half wall (the old B opening u 42.44-
                               # 43.52), so U30's order on the right (locker C, fire doors, MEN, FedEx) is kept. L. Was 40.60-41.35
                               # (U30, r3 I-9: north wall west of the old hall wall 42.24), now the new B opening u 40.30-41.56
STAIR1_HALL = (39.30, 46.04)   # stairs zone (zone_stairs.py E_WU0..E_WU1): Stair 1 hall NORTH of the corridor, its west
                               # wall, corridor-side wall (behind MEN), B opening, half wall and bulkhead are the stairs zone's
                               # -> no ground north wall here. r6.8 E3a (L): hall lengthened west, 42.24 -> 39.30 (wall on the
                               # line of the fire-door stubs FIRE_U 39.10-39.30)
STAIRW_OPEN = (0.60, 2.20)     # stairs zone (W_U0 .. W_RED[1]): the STAIR 2 B landing u 0.60-2.00 + its red east wall 2.00-2.20
                               # off the vestibule's north face. r7.0 E3 (r7.0-brief §4 E3): back to the r3 / r6.7 single straight
                               # flight (r6.8 scissor: 0.60-3.22). wallN_W runs 2.20 .. UF + 0.1; the junction end wall starts at
                               # u 3.5 (U_JE 8.30 - tunnel end wall): clear
EAST_DOOR = (-0.90, 0.90)      # n span of the closed double door at the east face (Dodge / Mugar), OSM line n ~0 S (line)
WEST_DOOR = (-1.50, 0.30)      # src: U21 (fire-door pair north of the red wall; OSM branch line at Ell v 13.93 -> n -0.04) M
VEST_RED = (0.35, GN)          # src: U21 (red wall facing east, south of the passage to the old tunnel) M
BEAMS_U = (15.60, 30.40)       # src: U28 (white cross bulkhead over the camera), U29 (one more ahead) R
LED_P, LED_L = 2.44, 1.20      # src: U29 (1.2 m linear LEDs on the axis, every second 2x4 ft tile row) M


def build(bk, G, M):
    # r3 I-11: all materials come from materials.py (no local keys)
    K = ZT.Kit(bk, G, 'GND_')
    F = G.level('ground')
    f = ZT.ground_frame(G)
    UE = ZT.U_END_E; UW = ZT.U_END_W; UF = ZT.U_FRAME_W
    # where the tunnel's west wall and store glass meet the corridor's south face (Ell u)
    u_tw = G.ell_from_curry(ZT.U_W, ZT.v_north_end(G))[0]
    u_tg = G.ell_from_curry(ZT.U_G + 0.06, ZT.v_north_end(G))[0]
    U_JE = 8.30                    # east end of the tunnel-owned end wall (zone_tunnel: ue1 + 1.1)

    def box(name, mat, u0, u1, n0, n1, y0, y1):
        return K.qbox(name, mat, f, u0, u1, n0, n1, y0, y1)

    def col(name, u0, u1, n0, n1, y0=0.0, y1=CI):
        return K.col(name, f, u0, u1, n0, n1, y0, y1)

    # ---------------- floor, carpet inserts, walkables
    box('floor', M['tunnel_carpet'], UF, UE, -GN, GN, F - 0.03, F)
    box('vest_floor', M['step_marble'], UW, UF, -GN, GN, F - 0.03, F)      # U21/U20: sealed concrete
    K.walk('corr', f, UF - 0.1, UE, -GN, GN, F)
    K.walk('vest', f, UW, UF + 0.05, -GN, GN, F)
    u = 8.6; k = 0
    while u < UE - 2.0:            # src: U28/U29/U30 -- red planks on the axis, light-grey planks off it R
        box(f'ins_red_{k}', M['red_paint'], u, u + (2.0 if k % 3 == 0 else 1.0), -0.125 + 0.05 * (k % 2), 0.125 + 0.05 * (k % 2), F, F + 0.004)
        nb = -0.62 if k % 2 else 0.58
        box(f'ins_grey_{k}', M['grey'], u + 1.55, u + 2.75, nb - 0.125, nb + 0.125, F, F + 0.004)
        u += 3.0; k += 1
    box('ins_red_junction', M['red_paint'], 3.70, 8.20, -1.05, -0.80, F, F + 0.004)   # U23: red line across the end

    # ---------------- ceiling (2x4 ft tile, T-bars, linear LEDs on the axis, 2 cross bulkheads)
    box('ceil_vest', M['ceiling'], UW, UF, -GN, GN + WT, CI, CI + 0.03)              # stairs' B landing north of -GN
    box('ceil', M['ceiling'], UF, STAIR1_HALL[0], -GN - WT, GN + WT, CI, CI + 0.03)
    box('ceil_E', M['ceiling'], STAIR1_HALL[0], UE, -GN, GN + WT, CI, CI + 0.03)     # stairs' bulkhead over the hall side
    u = UF + 0.3; k = 0
    while u < UE:
        box(f'tbar_{k}', M['grey'], u, u + 0.025, -GN, GN, CI - 0.006, CI); u += 2 * ZT.TILE; k += 1
    for j, n in enumerate((-1.22, -0.61, 0.61, 1.22)):
        box(f'tbarL_{j}', M['grey'], UF + 0.3, UE, n, n + 0.025, CI - 0.006, CI)
    u = 8.0; k = 0
    while u + LED_L < UE - 0.3:
        if all(abs(u + LED_L / 2 - b) > 0.8 for b in BEAMS_U):
            box(f'led_{k}', M['downlight'], u, u + LED_L, -0.075, 0.075, CI - 0.012, CI); k += 1
        u += LED_P
    for j, b in enumerate(BEAMS_U):
        box(f'beam_{j}', M['plaster'], b - 0.18, b + 0.18, -GN, GN, CI - 0.25, CI)
    box('vest_light', M['downlight'], 1.4, 2.6, -0.3, 0.3, CI - 0.012, CI)    # U21 troffer

    # ---------------- north wall (the junction part u 3.5..8.3 is the tunnel's end wall)
    for tag, a0, a1 in (('W', STAIRW_OPEN[1], UF + 0.1), ('E', U_JE, STAIR1_HALL[0])):
        box(f'wallN_{tag}', M['plaster'], a0, a1, -GN - WT, -GN, F - 0.03, CI + 0.01)
        col(f'wallN_{tag}', a0, a1, -GN - WT - 0.1, -GN)
    # ---------------- south wall: closed except the tunnel mouth u_tw..u_tg (both stairs are north: stairs zone)
    box('wallS_frame', M['plaster'], UF - 0.1, u_tw + 0.05, GN, GN + WT, F - 0.03, CI + 0.01)
    col('wallS_frame', UF - 0.1, u_tw + 0.05, GN, GN + WT + 0.1)
    for tag, a0, a1 in (('vest', UW, UF - 0.1), ('E', u_tg - 0.05, UE)):
        box(f'wallS_{tag}', M['plaster'], a0, a1, GN, GN + WT, F - 0.03, CI + 0.01)
        col(f'wallS_{tag}', a0, a1, GN, GN + WT + 0.1)
    # ---------------- ends: east wall + closed double door; west vestibule wall + closed fire doors + red wall
    box('wallE', M['plaster'], UE - 0.02, UE + 0.15, -GN - WT, GN + WT, F - 0.03, CI + 0.01)
    col('wallE', UE - 0.1, UE + 0.2, -GN - WT, GN + WT)
    _double_door(K, box, M, F, 'eastdoor', UE - 0.02, -1, EAST_DOOR, closed=True)
    box('wallW', M['plaster'], UW - 0.15, UW + 0.02, -GN - WT, GN + WT, F - 0.03, CI + 0.01)
    col('wallW', UW - 0.2, UW + 0.1, -GN - WT, GN + WT)
    box('vest_red', M['red_paint'], UW + 0.02, UW + 0.04, VEST_RED[0], VEST_RED[1], F, CI - 0.01)
    _double_door(K, box, M, F, 'westdoor', UW + 0.02, +1, WEST_DOOR, closed=True)
    # grey door frame between the junction and the vestibule (U21: one leaf held open against the north wall)
    for j, (n0, n1) in enumerate(((-GN, -GN + 0.12), (GN - 0.12, GN))):
        box(f'frame_post{j}', M['grey'], UF - 0.1, UF + 0.1, n0, n1, F, CI)
        col(f'frame_post{j}', UF - 0.1, UF + 0.1, n0, n1)
    box('frame_head', M['grey'], UF - 0.1, UF + 0.1, -GN, GN, 2.18, CI)
    box('frame_leaf', M['grey'], UF - 1.02, UF - 0.12, -GN + 0.02, -GN + 0.07, F + 0.02, 2.14)
    box('frame_leaf_vision', M['store_glass'], UF - 0.45, UF - 0.30, -GN + 0.015, -GN + 0.075, 1.35, 1.9)

    # ---------------- south side fronts (wall faces at n = +GN, facing north: side -1)
    S = GN
    def panel(tag, mat, u0, u1, y0=F, y1=CI - 0.01, side=+1):
        n = S if side > 0 else -GN
        box(tag, mat, u0, u1, n - 0.02 if side > 0 else n, n if side > 0 else n + 0.02, y0, y1)
    def door(tag, u0, u1, leaf_mat, side, frame_mat=None, lite=None):
        n = S if side > 0 else -GN; d = -1 if side > 0 else +1          # d: into the corridor
        fm = frame_mat or M['grey']
        box(f'{tag}_frame', fm, u0 - 0.06, u1 + 0.06, n, n + d * 0.04, F, 2.22)
        box(f'{tag}_leaf', leaf_mat, u0, u1, n + d * 0.04, n + d * 0.07, F + 0.01, 2.16)
        if lite:
            box(f'{tag}_lite', lite, u0 + 0.15, u1 - 0.15, n + d * 0.07, n + d * 0.075, 1.15, 1.95)
        box(f'{tag}_handle', M['grey'], u1 - 0.16, u1 - 0.06, n + d * 0.07, n + d * 0.11, 0.98, 1.03)
    fs = -1          # wall plates on the south wall face north (-n)
    # blue restroom panel (U28): women / all-gender figures + arrow
    panel('blue', M['blue_paint'], *BLUE_PANEL)
    bc = sum(BLUE_PANEL) / 2
    K.plate('blue_figs', M['ceiling'], f, bc, S - 0.02, fs,
            Kit_figure(-0.35, 0.55, 1.45) + Kit_figure(0.25, 0.55, 1.45, skirt=True) + ZT.Kit.arrow(0.75, 1.10, 0.30, 0.045, d=+1), y=0)
    door('workdoor', *WORK_DOOR, M['ceiling'], +1)
    panel('repro', M['red_paint'], *REPRO_PANEL)
    rc = sum(REPRO_PANEL) / 2
    K.text('repro_txt', M['ceiling'], 'NU REPROGRAPHICS', f, rc + 0.12, S - 0.02, fs, 1.80, 0.13)
    K.text('repro_txt2', M['ceiling'], 'COPY CENTER', f, rc + 0.12, S - 0.02, fs, 1.58, 0.11)
    K.plate('repro_arrow', M['ceiling'], f, rc, S - 0.02, fs, ZT.Kit.arrow(-1.05, 1.86, 0.22, 0.03, d=-1), y=0)
    door('copydoor', *COPY_DOOR, M['dark_marble'], +1, frame_mat=M['dark_marble'], lite=M['glass'])
    panel('copydoor_sign', M['red_paint'], COPY_DOOR[0] + 0.3, COPY_DOOR[1] - 0.3, 1.45, 1.62)
    s0, s1 = SERVICE_WIN
    box('svc_frame', M['dark_marble'], s0, s1, S - 0.05, S, 0.92, 2.08)
    box('svc_glass', M['glass'], s0 + 0.05, s1 - 0.05, S - 0.06, S - 0.04, 0.97, 2.03)
    box('svc_sill', M['dark_marble'], s0 - 0.05, s1 + 0.05, S - 0.25, S, 0.90, 0.95)
    box('svc_sign', M['red_paint'], s0 + 0.2, s0 + 0.6, S - 0.065, S - 0.06, 1.55, 1.75)
    panel('men', M['red_paint'], *MEN_PANEL)
    mc = sum(MEN_PANEL) / 2
    K.plate('men_figs', M['ceiling'], f, mc, S - 0.02, fs,
            Kit_figure(-0.35, 0.45, 1.65) + Kit_wheelchair(0.45, 0.45, 1.55) + ZT.Kit.arrow(-1.35, 0.95, 0.45, 0.06, d=-1), y=0)
    # elevator "EL" (U30/U31): teal frame + doors, ring + EL + up arrow
    e0, e1 = ELEVATOR; ec = (e0 + e1) / 2
    box('elev_frame', M['teal_steel'], e0, e1, S - 0.05, S, F, 2.38)
    box('elev_doors', M['teal_steel'], e0 + 0.22, e1 - 0.22, S - 0.07, S - 0.05, F, 2.18)
    box('elev_split', M['grey'], ec - 0.008, ec + 0.008, S - 0.075, S - 0.07, F, 2.18)
    K.plate('elev_ring', M['ceiling'], f, ec, S - 0.075, fs, ZT.Kit.ring(0, 1.18, 0.34, 0.38), y=0)
    K.text('elev_txt', M['ceiling'], 'EL', f, ec, S - 0.075, fs, 1.06, 0.24)
    K.plate('elev_up', M['ceiling'], f, ec, S - 0.075, fs, [[(-0.02, 1.62), (0.02, 1.62), (0.02, 1.88), (-0.02, 1.88)],
                                                            [(-0.12, 1.84), (0.0, 1.98), (0.12, 1.84)]], y=0)
    box('elev_btn', M['grey'], e1 + 0.12, e1 + 0.24, S - 0.03, S, 0.95, 1.30)

    # ---------------- north side fronts (wall faces at n = -GN, facing south: side +1)
    door('eedoor', *EE_DOOR, M['door_wood'], -1, lite=M['glass'])
    box('ee_plate', M['dark_marble'], EE_DOOR[0] - 0.42, EE_DOOR[0] - 0.12, -GN, -GN + 0.02, 1.45, 1.68)
    box('ee_reader', M['grey'], EE_DOOR[1] + 0.1, EE_DOOR[1] + 0.18, -GN, -GN + 0.04, 1.0, 1.15)
    door('mendoor', *MEN_DOOR, M['door_wood'], -1)
    box('men_sign', M['dark_marble'], MEN_DOOR[0] + 0.15, MEN_DOOR[1] - 0.15, -GN, -GN + 0.02, 2.24, 2.36)
    K.text('men_sign_txt', M['ceiling'], 'MEN', f, sum(MEN_DOOR) / 2, -GN + 0.02, +1, 2.265, 0.07)
    x0, x1 = FEDEX
    box('fedex', M['ceiling'], x0, x1, -GN, -GN + 0.62, F, F + 1.08)
    box('fedex_top', M['blue_paint'], x0 - 0.02, x1 + 0.02, -GN, -GN + 0.66, F + 1.02, F + 1.16)
    K.text('fedex_txt', M['red_paint'], 'FedEx', f, (x0 + x1) / 2, -GN + 0.62, +1, F + 0.55, 0.13)
    col('fedex', x0, x1, -GN, -GN + 0.66, 0.0, 1.4)
    # lockers: one joined mesh (bodies, top fillers, door seams)
    parts = []
    for i, (l0, l1) in enumerate(LOCKERS):
        parts.append(box(f'lk{i}_body', M['grey'], l0, l1, -GN, -GN + LOCKER_D, F, F + LOCKER_H))
        n_face = -GN + LOCKER_D
        nc = max(1, round((l1 - l0) / LOCKER_COL))
        for c in range(1, nc):
            uu = l0 + (l1 - l0) * c / nc
            parts.append(box(f'lk{i}_v{c}', M['tunnel_carpet'], uu - 0.006, uu + 0.006, n_face, n_face + 0.004, F + 0.05, F + LOCKER_H - 0.03))
        for r in LOCKER_ROWS:
            parts.append(box(f'lk{i}_h{r}', M['tunnel_carpet'], l0 + 0.02, l1 - 0.02, n_face, n_face + 0.004, F + r - 0.006, F + r + 0.006))
        parts.append(box(f'lk{i}_kick', M['tunnel_carpet'], l0, l1, n_face - 0.03, n_face + 0.002, F, F + 0.08))
        col(f'lockers{i}', l0, l1, -GN, -GN + LOCKER_D + 0.02, 0.0, CI)
    K.join(parts, 'lockers')
    # held-open grey fire-door pair (U30): wall stubs, header, leaves open ~90 deg toward the east
    fu = FIRE_U
    for j, (n0, n1) in enumerate(((-GN, -GN + FIRE_STUB), (GN - FIRE_STUB, GN))):
        box(f'fire_stub{j}', M['plaster'], fu - 0.1, fu + 0.1, n0, n1, F - 0.03, CI + 0.01)
        col(f'fire_stub{j}', fu - 0.1, fu + 0.1, n0, n1)
    box('fire_head', M['plaster'], fu - 0.1, fu + 0.1, -GN, GN, 2.15, CI + 0.01)
    box('fire_frame', M['grey'], fu - 0.11, fu + 0.11, -GN + FIRE_STUB, GN - FIRE_STUB, 2.12, 2.16)
    for j, nh in enumerate((-GN + FIRE_STUB + 0.03, GN - FIRE_STUB - 0.03)):
        nn = (nh, nh + 0.05) if j == 0 else (nh - 0.05, nh)
        box(f'fire_leaf{j}', M['grey'], fu + 0.11, fu + 0.11 + FIRE_LEAF, nn[0], nn[1], F + 0.02, 2.10)
        box(f'fire_leaf{j}_vision', M['store_glass'], fu + 0.55, fu + 0.75, nn[0] - 0.005, nn[1] + 0.005, 1.2, 1.85)
        col(f'fire_leaf{j}', fu + 0.11, fu + 0.11 + FIRE_LEAF, nn[0], nn[1], 0.0, 2.1)
    # EXIT signs (U21/U25 style: white box, red letters) over the end doors
    for tag, uu, side in (('exitE', UE - 0.02, -1), ('exitW', UW + 0.02, +1)):
        nc = sum(EAST_DOOR if tag == 'exitE' else WEST_DOOR) / 2
        box(f'{tag}_box', M['ceiling'], uu + (0.0 if side > 0 else -0.08), uu + (0.08 if side > 0 else 0.0), nc - 0.17, nc + 0.17, 2.18, 2.36)
    ZT._strip_ceilings(K.p)
    print(f'[ground] corridor u {UF:.2f}..{UE:.2f} width {2 * GN:.2f}; tunnel mouth u {u_tw:.2f}..{u_tg:.2f}; visible tris ~{K.tris}')
    return []


def _double_door(K, box, M, F, tag, u_face, d, span, closed=True):
    """grey steel double door on an end wall (face at u_face, leaves proud toward +d u), with wired-glass vision panels"""
    n0, n1 = span; nm = (n0 + n1) / 2
    box(f'{tag}_frame', M['grey'], *sorted((u_face, u_face + d * 0.04)), n0 - 0.06, n1 + 0.06, F, 2.22)
    for j, (a, b) in enumerate(((n0, nm - 0.005), (nm + 0.005, n1))):
        box(f'{tag}_leaf{j}', M['grey'], *sorted((u_face + d * 0.04, u_face + d * 0.08)), a, b, F + 0.01, 2.16)
        c = (a + b) / 2
        box(f'{tag}_vision{j}', M['store_glass'], *sorted((u_face + d * 0.08, u_face + d * 0.085)), c - 0.1, c + 0.1, 1.25, 1.85)
        box(f'{tag}_bar{j}', M['grey'], *sorted((u_face + d * 0.08, u_face + d * 0.13)), a + 0.08, b - 0.08, 0.98, 1.04)


def Kit_figure(cx, y0, h, skirt=False):
    """restroom pictogram (outline-free flat figure): head disc + body (+ skirt trapezoid) + legs, height h from y0"""
    r = 0.09 * h
    out = ZT.Kit.disc(cx, y0 + h - r, r, n=12)
    if skirt:
        out += [[(cx - 0.20 * h, y0 + 0.30 * h), (cx + 0.20 * h, y0 + 0.30 * h), (cx + 0.08 * h, y0 + 0.78 * h), (cx - 0.08 * h, y0 + 0.78 * h)]]
    else:
        out += ZT.Kit.rect(cx - 0.11 * h, cx + 0.11 * h, y0 + 0.42 * h, y0 + 0.78 * h)
    out += ZT.Kit.rect(cx - 0.09 * h, cx - 0.02 * h, y0, y0 + 0.42 * h) + ZT.Kit.rect(cx + 0.02 * h, cx + 0.09 * h, y0, y0 + 0.42 * h)
    return out


def Kit_wheelchair(cx, y0, h):
    """accessible pictogram: head, seat/back strokes and a wheel ring"""
    r = 0.09 * h
    return (ZT.Kit.disc(cx, y0 + h - r, r, n=12) + ZT.Kit.ring(cx + 0.02 * h, y0 + 0.24 * h, 0.20 * h, 0.25 * h, n=16)
            + ZT.Kit.rect(cx - 0.05 * h, cx + 0.03 * h, y0 + 0.35 * h, y0 + 0.78 * h)
            + ZT.Kit.rect(cx - 0.05 * h, cx + 0.30 * h, y0 + 0.35 * h, y0 + 0.42 * h))
