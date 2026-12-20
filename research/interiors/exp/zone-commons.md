# Zone brief: commons fit-out (`zone_commons.py`, prefix `C_`) — r2 (official PNF plan fit)

Read `zone-common.md` first. Owned file: `assets/blender/interiors/exp/zone_commons.py`.
Notes/questions: `research/interiors/exp/commons-notes.md`. Scratch: `.agent/exp-commons/`.

## Geometry source (r2)
- F2 rooms: `ideation` (u 15.9..28.3, v 12.6..19.1, the open area on the robotics-void edge), `spiral_lounge`
  (u 12..28.3, v 24.3..33, around the spiral foot), `east_lounge` (along the NE face, u 28.3..Ui, v 19.1..62; PNF L2 shows
  lounge furniture there), `cafe` (u 29.5..37.5, v 24.3..31.5, inside the east lounge; inferred), `f2_walk_w`
  (u -5.4..-3.7; PNF L2 lounge chairs at its south end above the vestibule: `F('lounge_f2_south')`), `makerspace`
  (u -6..12, v 24.3..36, behind glass, not walkable). Ground: `lobby` = the stair hall u -5.4..0.54 (stair on
  u -2.1..0.3).
- Anchors: `G.F('cafe_counter' | 'ideation_clusters' | 'pendant_globes' | 'welcome_desk' | 'lobby_benches' | 'lounge_f2_south')`.
  Keep 1.0 m clear around the spiral stair oval (`G.stair('spiral')`), 1.5 m in front of every elevator door
  (`G.PLAN['elevators']`), and the F2 corridor (`f2_corridor`, v 19.1..24.3) free of furniture except benches on its edges.
- PNF L2 (`research/raw/interiors/exp/bpda/img/p-008.jpg`) shows the furniture layout of the east lounge and the
  south lounge; photos as before: `img/neu_4f214x760…jpg` (main), `img/082223_AS_EXP_Stock_1400.jpg`,
  `img2/090623_MM_EXP_Class_007/016/017.jpg`.

## Answers to commons-notes #1 (lead, r2)
(a) Cafe: straight 6 m counter on `cafe_counter` with a 1.5 m return at its east end (L), front facing -v (toward the
    corridor/stair arrivals); back bar along the cafe's north side v 31.5 (u 30..37), menu boards above it.
(b) TVs: one on the spiral_lounge north wall (v 33, u ~18-20), one in the east lounge on its inner wall (u ~30, v ~45).
(c) Stair hall: welcome desk straight along the west wall at `welcome_desk` (u -5.0..-3.6, v 15..18.5, front facing +u);
    the 2 benches at `lobby_benches` along the west wall; NO lounge chairs in the hall (no room between the stair and the
    robotics glass). Put the 4 navy lounge chairs at `lounge_f2_south` on F2 instead (2 + a side table) and the rest in the
    east lounge.
(d) Makerspace furniture: inside `makerspace` behind the glass on v 24.3 and u 12, as you propose.

## Scope
1. **Cafe** (F2, east lounge): counter (`wood` front, `terrazzo_band` top, 1.05 m), pastry case (`glass` + `steel`), 2
   espresso machines, back bar + open shelves (`wood`), 3 menu boards (`sign_dark` + `light` lines) at 7.2-8.2, "CAFE"
   sign; 4-6 bistro tables south of the counter. COL_ around counter + back bar.
2. **Lounges**: at each `ideation_clusters` point a cluster in the photo's style (curved navy sofa ring + round table;
   2 high-back navy sofas facing with 3 light-blue poufs; mesh-back curved bench + 2 round tables + yellow side table);
   ideation tables along the overlook glass (v ~13.5, u 16..28). Linked duplicates; COL_ per group; >= 1.2 m lanes.
3. **Pendants**: opal globes r 0.3 (`light`, 12x8 UV sphere) at `pendant_globes`, on `steel` rods from the slats (8.8) to 7.2-7.8.
4. **Wall TVs**: 2 (see (b)).
5. **Terrazzo bands** on F2 (`terrazzo_band`, 0.003 above the floor): 3-4 curved bands around the spiral foot and along the
   corridor toward the stair top; on the ground: one band from the main vestibule along the stair hall to corr_main.
6. **Stair hall** (ground): welcome desk (white, `terrazzo_band` top, 2 dark monitors), 2 benches, a free-standing digital
   directory near the vestibule (`sign_dark`). COL_ for each.
7. **Makerspace behind the glass** (cheap, <= 4k tris): long pale wood benches, blue stools, tool wall, 2 laser cutters,
   "MAKERSPACE" glass decal (`light`).

## Budget
<= 30k tris.

## Acceptance
- Compare `img/neu_4f214x760…jpg`: as built the photo shows the spiral stair at right, sofas in front, elevators behind.
  Camera approx F2 in the spiral_lounge south part (u 15, v 26, y 6.6) looking toward the spiral (yaw ≈ 330), pitch +8,
  fov 65; adjust to match -> `research/raw/interiors/exp/compare-commons-x760.png`.
- Walk test on F2: stair top (u -1, v 19.5) -> corridor -> ideation -> spiral foot -> cafe -> east lounge -> bridge door;
  f2_walk_w south end; nothing blocks a lane.
- Ground: main in-point -> stair foot -> corr_main without snagging the desk/benches.
