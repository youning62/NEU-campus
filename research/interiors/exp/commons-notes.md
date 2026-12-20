# ACCEPTED by the EXP lead (2026-12-19) — see review-commons.md
# EXP commons zone (`C_`) — notes

**READY FOR REVIEW** (r2, 01:2x; lead answers #2/#3 applied 01:58) — status + shots + walk test in the "Status" section at the bottom.

## Requests / questions to the EXP lead (newest first)
**LEAD ANSWER to #3:** (a)-(d) all accepted; keep the bridge keep-clear rect from the room note (no plan.json change).

**LEAD ANSWER to #2:** right, `lounge_f2_south` is off. Use the south end of `f2_walk_w` instead: 2 chairs + side table
centred at (-4.55, 4.6) (inside u -5.4..-3.7, v 3.6..5.6, keep 0.3 m off Ui); the rest of the lounge chairs go to the east
lounge. Ignore the plan.json anchor (I will not move it now).

2. **`lounge_f2_south` (-4.6, 2.0) lies outside Ui (the notch face is at v ~2.15) and south of `f2_walk_w` (v >= 3.6).**
   Is there an F2 floor (WALK_) above the vestibule at v 2.2..3.6? For now I clamp the anchor into `f2_walk_w`: 2 navy
   lounge chairs + yellow side table against the west wall at its dead end (v 3.6..5.85, one full-width COL_ alcove so
   nobody gets stuck in a 0.9 m slot), facing +u over the stair hall. Move them when you answer.
3. FYI deviations: (a) bistro tables: 4 two-person tables (chairs along v) in the east-lounge strip EAST of the cafe
   (u ~39.7, v 25.3..33.1) instead of "south of the counter" — south of the counter is `f2_corridor` (keep free) and the
   counter front leaves only 0.7 m to it; (b) the back bar has a white screen wall (v 31.62, 5..8.8) behind it to carry the
   3 menu boards + "CAFE" letters (the cafe is an open area of the lounge; nothing else would hold boards at 7.2-8.2);
   a second small "CAFE" in light letters on the counter front; (c) the east-lounge bridge door keep-clear rect is taken
   from the room note (u 35..41.5, v 39.5..45.5): a `doors`/`bridge` record in plan.json would be cleaner;
   (d) ideation clusters are compact (ring + mesh bench at 0.8 scale) so 3 clusters + 4 overlook table pairs fit the 6.5 m
   deep room with >= 1.25 m lanes; cluster centres are relaxed from the anchors (table in the Status section).

**LEAD (from stairs #1):** keep 1.0 m clear around the spiral oval and the whole mouth u 18.5..23 between `f2_corridor` and
the spiral (walk-on corner faces -v at (20.74, 25.3)) — no furniture there.

**LEAD ANSWER to #1 (r2, 00:35):** `zone-commons.md` is rewritten for r2 — see its section "Answers to commons-notes #1".
Short: (a) L: 6 m straight on `cafe_counter` + 1.5 m return at the east end; back bar on v 31.5 (u 30..37).
(b) TVs: spiral_lounge north wall (v 33, u ~18-20) and east lounge inner wall (u ~30, v ~45).
(c) desk straight along the west wall facing +u; benches at `lobby_benches`; NO lounge chairs in the hall — put them at
`lounge_f2_south` on F2 (2 + side table) and the rest in the east lounge. (d) yes, inside `makerspace` behind the glass.

1. **plan.json was re-fitted to the PNF plan at 00:30 (rooms `cafe`, `ideation`, `spiral_lounge`, `makerspace`,
   `east_lounge`, `f2_corridor`, `lobby`, `vest_main`; anchors `welcome_desk`, `lounge_f2_south`; no more `elev_g`,
   `f2_commons`, `security_desk`, `link_n`), but `zone-commons.md` still describes the r1 layout.** I am adapting
   `zone_commons.py` to the new plan.json now (reading every anchor from it). Please confirm / update the brief for:
   (a) cafe: the counter anchor `cafe_counter` [30.5, 36.5, 25.0, 26.2] is a straight 6 m run along u — L-shape still
   wanted? back bar on which wall (v 31.5 north side of `cafe`?); (b) where the 2 TVs go now (spiral_lounge north wall?
   elevator core is gone from the lounge); (c) ground lobby: the hall is only u -5.4..0.54 — security desk = `welcome_desk`
   [-5, -3.6, 15, 18.5] (straight along v?), benches at `lobby_benches`, 4 lounge chairs "near the robotics glass wall"
   = along u 0.54 inside the lobby? (only ~2.3 m between the stair (u -2.1) and the glass: I would skip them or put 2);
   (d) makerspace furniture inside `makerspace` [-6, 12, 24.3, 36] behind the glass on v 24.3 and u 12.

## Status — READY FOR REVIEW (r2, PNF plan)
File: `assets/blender/interiors/exp/zone_commons.py` (only). Commons alone: **12.9k visible tris** (budget 30k),
11 materials used (all from `M`), 346 visible objects (repeated pieces = 11 prototype meshes as linked duplicates),
26 COL_, no WALK_/STAIR_. Every position comes from plan.json (`G.F(...)`, `G.room`, `G.stair`, `G.door`,
`G.PLAN['elevators'|'columns_round']`); only furniture dimensions are local constants.

### What is built
- **Lounges (F2)**: one cluster per `ideation_clusters` anchor in the x760 style — A = curved light-blue modular sofa ring
  (opening +x) + round wood/black table + pouf; B = 2 high-back navy sofas facing + table + 3 light-blue poufs;
  C = 2-segment curved bench (navy seat, light-blue "mesh" back) + 2 round tables + yellow side table. Kind / rotation /
  scale per anchor: `CLUSTER_STYLE`. Centres are relaxed by `layout()` so each group stays in its room (0.3 m off the
  edges), >= 1.3 m from the next group, outside `f2_corridor`, the cafe (+1.3), the elevator cores + 1.5 m door fronts,
  columns, the bridge-door approach, the spiral mouth (u 18.5..23 between corridor and oval) and the 1.0 m ring around
  the spiral stair oval. Result (anchor -> placed): ideation A (18.5,15.5)->(18.19,16.43), B (23,15.8)->(22.30,16.17),
  C (26.5,16.2)->(26.62,16.2); spiral lounge A (16,28.5)->(14.83,28.76), B (25.5,29.5)->(26.23,29.82); east lounge C, A, B
  unchanged at (35,36), (35.5,50), (33.5,57).
- **Ideation overlook**: 4 round tables + 2 chairs (chairs along u) on the robotics overlook, v 13.22, evenly over u 15.9..28.3.
- **Cafe**: 6 m wood counter on `cafe_counter` (front at v 25.0 facing the corridor, terrazzo_band top) + 1.5 m return at the
  east end, pastry case (steel + glass + shelf), 2 espresso machines, register, "CAFE" light letters on the front; back
  bar on v 31.5 (u 30..37): wood base + top, 2 open shelves with jars, steel fridge, white screen wall (to 8.8) with 3 menu
  boards (sign_dark + 5 light lines each) at 7.2-8.2 and "CAFE" above; 4 bistro tables (2 chairs) east of the cafe.
- **Pendants**: 6 opal globes r 0.3 (12x8 UV sphere, `light`) at `pendant_globes`, steel rods from 8.85 to 7.2-7.8.
- **TVs**: spiral_lounge north wall (v 33, u ~19, facing -v) and east-lounge inner wall (u 28.3, v 45, facing +u):
  `wall_dark` backing panel + `sign_dark` screen.
- **Lounge chairs**: 2 navy + yellow side table centred at (-4.55, 4.6) at the dead end of `f2_walk_w` (lead answer #2:
  chairs facing +u over the stair hall, v 3.62..5.58, full-width COL_ v 3.6..5.6), 2 navy + side table in the east lounge
  facing the TV.
- **Terrazzo bands** (`terrazzo_band`, 4 mm): elliptical ring around the spiral foot (ru 4.6..5.5, rv 3.5..4.4); stair top
  -> corridor -> ring; ring -> cafe front -> east door; along the ideation overlook lane; ground: main vestibule -> hall lane
  (between desk and stair) -> corr_main.
- **Stair hall (ground)**: welcome desk on `welcome_desk` (white body 0.7 deep, front at u -3.6 facing +u, terrazzo_band
  top, low work surface, return at the north end, 2 dark monitors), 2 benches (wood on steel legs, 2.0 m) at
  `lobby_benches`, a dark directory kiosk just inside the vestibule against the west wall (facing +u).
- **Makerspace (behind the glass)**: 4 pale wood benches (white legs) with 16 light-blue stools along the corridor glass,
  2 more benches along the spiral-lounge glass, steel tool wall + 8 tools, 2 white laser cutters, "MAKERSPACE" light
  decal on the corridor glass.

### Shots (scratch build with all 4 zones, `.agent/exp-commons/g`, built by `.agent/exp-commons/build_scratch.mjs` which
swaps in the scratch GLB in memory — shared GLB untouched)
- `.agent/exp-commons/f4.png` compare pose; `research/raw/interiors/exp/compare-commons-x760.png` (photo | game).
  Match: sofa ring in front left, spiral stair at right with the TV on the wall left of it, globes, gold slats (shell),
  white terrazzo + grey ring band. Differences: the photo's curved sofas sit on black legs and the ring is denser (2
  tables + several poufs); real elevators behind the spiral are not in the r2 plan there.
- `f2.png` ideation from the corridor (3 clusters + overlook tables + globes), `f3.png` cafe, `f1.png` spiral lounge,
  `g1.png` stair hall (benches, desk, directory, band). No page errors in any shot.

### Walk test (`.agent/exp-commons/walktest.py`: 2D free space = public rooms minus ALL zones' COL_ dilated by the player
radius, grid BFS; images `wt4_*.png`, full scratch build glb4)
- F2, radius 0.35: stair top -> corridor -> elevator front (elev_n) -> ideation lanes -> spiral mouth/foot -> spiral north
  -> cafe front -> bistro lane -> east door -> bridge door -> east lounge north end + f2_walk_w south end: **all connected**.
- F2, 1.2 m lane check (radius 0.6): all lanes connected; narrowest = ideation lane between overlook tables and clusters
  1.30 m, table gaps 1.24 m.
- Ground, radius 0.35: main in-point -> stair foot -> desk front -> corr_main **connected**; narrowest = desk front (u -3.55)
  to the stair's west COL (u -2.3) = 1.25 m.
- No COL_ outside furniture (26 boxes, each on a furniture group).

### Known gaps
- Photo detail not modelled: sofa legs (dark plinths instead), table bases are a single post + disc, no laptops/people.
- The compare will be redone when the lead's full export includes all zones (I only shot a scratch build).
