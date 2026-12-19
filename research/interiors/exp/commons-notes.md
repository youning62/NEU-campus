# EXP commons zone (`C_`) — notes

## Requests / questions to the EXP lead (newest first)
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

## Status
Work in progress (r1 code written against the old plan; porting to the PNF plan).
