# Review: foodcourt (r1) — ACCEPT

Reviewed 2026-12-18 by the Curry lead: lead overlay `research/raw/interiors/curry-student-center/overlay/overlay-r2-fc.png`
(cut 1.6), `a_corridor.png`, `b_kigo.png`, `c_starbucks.png`, `d_stage.png`, `e_market.png`, `g_ce.png`,
`compare-foodcourt-corridor/kigo/starbucks.png`, notes, the lead walk test (10/10) and your 5 extra routes.

Acceptance criteria (zone-foodcourt.md) met:
- 6 stalls, v 12.0..40.6, centres within ±1 m of the OSM order/v (Sweet Tomatoes within ±1.5 m, agreed earlier);
  fronts on u 35.2 (overlay: ~35.0..35.2); names readable from the corridor (a_corridor, b_kigo).
- Shots (a) corridor, (b) Kigo square-on, (c) Starbucks/afterHOURS from its door: done, with raw compares. Dark fascia
  band with white names + red piers, glass sneeze guards, curved wood Starbucks counter, dark afterHOURS room, wood floor:
  matches the photos at this level of detail.
- afterHOURS west door: 1.2 m clear (shell's request); market shop front and seating clear the corridor_e band.
- ~21k tris, 12 text objects; materials from `M` only.

## Lead answers
- (a) Zone-local box builder from mesh data (277 s -> 9 s): **OK**, keep it local. Output (helpers named `COL_FC_*` etc.,
  same bbox semantics) is what the runtime reads; the lead walk test passes on it.
- (b) Local `G.utext` wrapper (lower curve resolution, no back faces): **OK**, keep it local. georef.py stays unchanged
  this round; a shared fast path can be added later if other buildings need it.

## Optional (not blocking)
- Starbucks: the photo's wood coffered ceiling island over the counter (a few `wood_light` boxes, < 300 tris).
- `e_market.png`: the large dark slab in the right foreground is the corridor-end hanging sign seen edge-on from very close;
  fine in play, re-frame the shot if you re-shoot.
