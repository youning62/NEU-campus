# Zone brief: vertical circulation: every stair + the glass elevator (`zone_circulation.py`, prefix `VC_`)

Read `zone-common.md` first. Owned file: `assets/blender/interiors/curry-student-center/zone_circulation.py` (create it).
Notes/questions: `circulation-notes.md`. Scratch: `.agent/curry-student-center-circulation/`.

## r4.1 delta (2026-12-19, user answers; overrides the r4 delta where they differ)
1. **Door landings + 4 steps withdrawn** (canopy steps are OUTSIDE per the user; "the other one is a slope", position NOT
   FOUND). Keep only the NW court: landing slab + WALK_ at 0.6 over `G.door('nw_court')['landing']` [7.0, 8.8, 41.8, 44.0] and
   `stairs[step_nw_court]` [8.8, 9.64, 41.8, 44.0], 3 × 0.15 down to L1 (rises −u), rails on its open sides.
2. **ADD the main U-stair** (user, QP footprint; layout = inference, stacking.md §5.1): `u_stair_1` [5.05, 7.3, 47.55, 50.91]
   L1 0.15 → `u_land` 2.225, rises −v, 12 × 0.1729, going 0.28; mid landing `G.PLAN['u_stair_landing']` [2.6, 7.3, 46.3, 47.55]
   at 2.225 (slab + WALK_); `u_stair_2` [2.6, 4.85, 47.55, 50.91] 2.225 → F1 4.3, rises +v. Open stair, NO enclosure: glass
   balustrades + stainless handrails on both flights and the landing, a 0.2 m well between the flights (glass both sides),
   COL_ on the outer sides and the well. QP shows 3 lanes with handrails: add one centre handrail on each 2.25 m flight.
   F1 well rails: along u 7.3 (v 46.3-50.91, east edge over flight 1) and along v 50.91 over u 4.85-7.3 (above flight 1's
   foot; flight 2 arrives at u 2.6-4.85 there, keep that open). Treads/finish: like the curved stair (dark carpet, nosings).
   Underside of flight 2 and the landing: closed soffit.

## r4 delta (2026-12-19, read FIRST; overrides r3.1, r3 and everything below where they disagree)
Read `zone-common.md` (r4 block) and `stacking.md` r4. User 1st floor = **L1 0.15** (NEU Ground), user 2nd floor = **F1 4.3** (NEU First); door landings 0.75 + 4 steps down; the 1.75 deck, f2 5.2 plate, U-stair and link_steps are withdrawn. All positions from plan.json v4; nothing from `plan.json not_found`.
KEPT: `wa_stair` (r2 single flight, glass treads, P3 compare accepted; shape/position = open user question), `wa_tier_steps`,
the glass elevator style.
REBUILT / ADDED (all from plan.json v4 + `G.riser()`):
1. **5 door landings + 4 steps**: for each door `G.door(id)['landing']` a slab top at `landing` 0.75 (WALK_ over the whole
   rect), and `stairs[step_<door>]` 4 × 0.15, going 0.28, rising toward the door (STAIR_ + visible treads, stone/tile);
   1.07 rails on the landing's and flight's open sides (not across the flight foot). The in-points (runtime module) stand
   1.2 m inside the door on the landing.
2. **`curved_stair`** [18.35, 21.52, 33.85, 40.29], L1 → F1, rises +v, 23 × 0.180, going 0.28: ONE open flight (P1/P2,
   panorama): dark carpet treads, frameless glass balustrade both sides, stainless handrails, a slight curve allowed in the
   visuals only (STAIR_ straight). Its top meets the F1 WALK_ at v 40.29; glass rails on both sides of
   `f1_plate.curved_stair_top` [18.35, 21.52, 38.98, 40.29]. Underside closed.
3. **`pit_stair`** (bleacher aisle) L1 → `bleacher_top` 1.75, rises −u, 10 × 0.16, with centre handrails.
4. **`wa_quad_n`** [0.3, 1.14, 38.6, 40.5]: WA middle tier 0.6 DOWN to L1 0.15, rises −u, 3 × 0.15.
5. **Elevator** `elev_atrium` (QP box): stops **L1** (door +u face) and **F1** (door −u face) only; F1 bridge
   `room('elev_bridge_f1')` [11.64, 13.98, 13.6, 15.6] at 4.3 (slab, glass rails both sides, WALK_). Keep it visual + bridge;
   no stops above F1.
6. **`link_drop`** [7.4, 9.8, 101.42, 104.5]: F1 4.3 (v 101.42) down to 2.575 (v 104.5), rises −v, 11 × 0.157, going 0.28;
   tile treads like the corridor floor, handrails both walls (elllink builds the walls).
7. **Removed:** `sw_steps`, `s_steps`, `court_steps`, `entry_stair`, `lounge_stair`, `wa_quad_s`, `u_stair_a/b`,
   `link_steps`, the f2 elevator stop/bridge. Do NOT build the QP wide entry stair or any 180° stair (NOT FOUND).
Acceptance: lead walk test door → landing → steps → L1 for all 5 doors; L1 → curved_stair → F1 (19.9, 41.0); L1 → elevator →
F1; WA chain; F1 (8.6, 100.5) → link_drop → (8.6, 105.0) at 2.575. Compare the curved stair with the Curry-Atrium panorama
(yaw −110, pitch 5, fov 80).

## r3.1 delta (2026-12-19, read FIRST; overrides r3 and everything below where they disagree)
User answer: 1st → 2nd floor is **one full storey, two flights, 180° turn**. So the user's 2nd floor is **f2 = 5.2 (walkable)**; L2 1.75 is the Quad upper deck, a split level of the user's 1st floor. See stacking.md (r3.1) and plan.json v3.1.
KEEP: every r3 stair (pit, curved, entry, sw, s, court, lounge, WA stairs). REMOVE: the old r3 `link_steps` at
[7.4, 9.8, 102.0, 103.5].
ADD (all values from plan.json / `G.riser()`):
1. **Main U-turn stair** (user: 2 flights, 180°), open, no enclosure: `u_stair_a` [26.8, 28.5, 47.0, 51.2] L1 → 2.675,
   rises +v; landing [26.8, 30.4, 51.2, 53.0] at `u_land` 2.675; `u_stair_b` [28.7, 30.4, 47.0, 51.2] 2.675 → f2,
   rises −v. 15 × 0.168, going 0.28 each. Steel stringers, `floor_tile`/`accent_mint`-nosed treads, glass balustrade +
   handrails both flights, landing slab on 2 slim columns. STAIR_ per flight, WALK_ for the landing, COL_ along the
   outer sides and the 0.2 well between flights.
2. **`link_steps`** [7.4, 9.8, 52.6, 57.1]: f2 5.2 (v 52.6) down to 2.575 (v 57.1), rises −v, 16 × 0.164, going 0.281.
   Same detail as the U-stair; WALK_ at 2.575 from v 57.1 to 57.5 to meet elllink. Its underside must stay ≥ 2.2 above
   L1 (0.15).
3. **Elevator**: add the f2 door (−u face) and the f2 bridge `room('elev_bridge_f2')` [11.64, 13.98, 13.6, 15.6] at 5.2
   (slab, glass rails both sides, WALK_).

## r3 delta (2026-12-18, read first; overrides the sections below where they disagree)
Context: stacking.md. L1 0.15 ↔ L2 1.75 = 1.6 m. `G.riser(sid)` gives (risers, rise, going) for every stair.

**KEEP**
- The design language per stair type (pit stair dark treads + glass, curved fan, entry tile steps + middle rail, carpet
  steps, the WA glass stair), the helper scheme and the walk-test tool.

**REBUILD**
1. `pit_stair`, `curved_stair`, `entry_stair` (now v 45.8-48.6), `sw_steps`, `s_steps`: 10 × 0.16 each, L1 → L2.
   `court_steps`: 7 × 0.164 (u 8.6-10.6), 0.6 → 1.75. `wa_quad_s/_n`: 7 × 0.164 over u -1.7..0.3 (`wa_quad_n` v 38.6-40.5).
2. **New `lounge_stair`** [26.7, 29.5, 41.0, 43.4], rising -u, L1 (corridor_e) → L2 (north lounge). Use the tile + steel
   style, rails both sides, a 1.07 glass guard along its open long side.
3. **New `link_steps`** [7.4, 9.8, 102.0, 103.5], rising +v, L2 1.75 → Ell foyer 2.575 (5 × 0.165). It sits inside the
   Ell link corridor (elllink builds the walls); wall rails both sides.
4. **Elevator `elev_atrium`**: glazed shaft from L1 0.15 to f2 5.2 (atrium continues above). Doors: L1 on the +u face (pit
   side), L2 on the -u face (kiosk top). Cab parked at L2. The shaft COL runs from 0.15 to 5.2.
5. Stair sides that open onto a drop > 0.5 m get glass guards + COL_.

**Acceptance additions:** the walk test covers all 12 stairs both ways at 4.2 and 9 m/s, plus the side pushes.

## Geometry source
`plan.json stairs[]` (rect, `rise_dir`, `y0`/`y1` level names, `src`, `conf`) and `elevators[]`. Official QP plan for
`pit_stair` (straight, 8 tread lines), `curved_stair` (arc at the pit's NW corner), `entry_stair` (QP: 6.2 m wide, 3 lanes,
2 intermediate handrails; narrowed to u 7.3..9.6 by the exterior court, see `width_plan`), WP for `wa_tier_steps`;
the rest are lead decisions at the exterior doors. Photos: `img/neu_m041v018x.jpg` + `img/curry-sabo-...jpg` (glass
balustrades with a round steel handrail, dark treads; glazed elevator tower with white mullions),
`img/West_Addition_Curry-e1734502159188.png` (WA stair: **glass treads lit green**, frameless glass balustrades both
sides, steel side stringers, round steel handrails on posts).

## Scope
For every entry in `stairs[]`: treads + risers (count = round(rise / 0.15..0.17); tread depth = rect length / count),
side stringers or cheeks, handrails both sides (`M['steel']` round 0.05 m at 0.9-1.0 m) and glass balustrades where a
side is open (`M['glass']`). Helpers: one `STAIR_VC_<id>` ramp over the flight via `G.ubox_dir(..., rise=rise_dir)`
from `G.Y(y0)` to `G.Y(y1)`; a WALK_ landing at the top where there isn't already floor; COL_ on open sides (the
player must not step off the side of a flight onto a lower floor except at its foot).
1. `pit_stair` (pit 0.0 → upper 1.05, -u): straight, dark treads `M['floor_dark']` with `M['steel']` nosings, glass
   balustrades both sides (it cuts through the bleachers; the quad zone leaves its rect free).
2. `curved_stair` (pit → upper, +v): build it as a fan/arc of 7 treads inside its rect (QP draws an arc); glass
   balustrade on the outer curve, solid inner cheek.
3. `entry_stair` (sill 0.15 → upper 1.05, -v): wide flight with 2 intermediate handrails when wide enough (QP), treads
   `M['floor_tile']`.
4. `sw_steps` (+u), `s_steps` (+v), `court_steps` (court 0.6 → 1.05, +u): short flights, `M['floor_tile']`, handrails.
5b. `wa_quad_s` and `wa_quad_n` (wa_mid 0.6 → upper 1.05, +u, at the gaps of `edge('west_edge')`): 3 risers,
   `M['carpet']` treads, handrails both sides, they are the walk-through between the West Addition and the Indoor Quad.
5. `wa_tier_steps` (wa_low 0.15 → wa_mid 0.6, +u, full length of the tier edge): 3 carpeted risers (`M['carpet']`),
   with 2 handrail posts every ~6 m.
6. `wa_stair` (wa_mid 0.6 → floor1 4.3, +v): the photo's **glass stair**: glass treads (`M['glass']` with a thin
   `M['accent_green']` lit tread edge or a green under-glow strip), steel stringers `M['steel']`, frameless glass
   balustrades both sides with round handrails. Mid landing optional if the run allows (rect is 9.4 m long).
7. **Glass elevator** `elevators[0]` (rect inside the kiosk block): a glazed shaft 0.0..4.6 (`M['glass']` + white
   mullions `M['trim_white']`), cab `M['steel']`, doors facing the upper level, call panel. COL_ around it. The atrium
   zone continues the shaft above 4.6.

## Budget
<= 12k tris.

## Acceptance
- Walk test: every flight can be walked up and down at a normal pace, no snagging, no falling through, top and bottom meet
  the neighbouring floors within 0.02 m; you can't walk off the open side of any flight.
- Shots: (a) WA glass stair from the middle tier (u -1.8, v 26, eye 2.3, yaw 28 = +v), compare with
  `img/West_Addition_Curry...png` → raw `compare-circulation-wa-stair.png`; (b) pit stair from the pit floor (u 18, v 28.7,
  eye 1.7, yaw 118 = -u); (c) entry stair from the entry hall (u 8.4, v 52, eye 1.85, yaw 208 = -v).
