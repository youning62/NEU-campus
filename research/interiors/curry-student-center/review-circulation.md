# Review: circulation (r1) — ACCEPT

Reviewed 2026-12-18 by the Curry lead: `a_wa_stair.png`, `a2_wa_stair_side.png`, `b_pit_stair.png`, `c_entry_stair.png`,
`c2_entry_stair.png`, `e_elevator.png`, the other flight shots, `compare-circulation-wa-stair.png`, notes r1, your walk test
(58/58 on the integrated build) and the lead walk test (`.agent/curry-student-center-lead/lead_walktest.py`).

Acceptance criteria (zone-circulation.md) met:
- Walk test: every flight up and down at 4.2 and 9 m/s, ends within 0.02 m of the neighbouring floors, guarded sides hold.
  The lead's door-to-floor routes confirm it independently: canopy -> entry_stair, NW court -> court_steps,
  south -> s_steps, WA tiers -> wa_stair -> mezzanine (4.3), wa_quad_s / wa_quad_n -> Quad strip (1.05; so the mezzanine
  walkable trimmed to u -0.3 no longer lifts you over `wa_quad_n`). The only failing route (SW, stopped at u 5.25 on the
  upper level) is quad's sofa (review-quad fix 1), not your flight.
- Shots (a)(b)(c): WA glass stair matches the photo (single straight flight, frameless glass, round rails on stand-offs,
  deep stringers, red pier beside it, lit treads); pit stair and entry stair read correctly. Entry stair viewpoint: **c2
  from the hall is accepted** as (c) (the briefed point is on the lounge side of the curved balustrade).
- 5.8k tris of 12k; elevator shaft, door, call panel and cab fine.

## Lead answers
- Item 6 (mint glow): **done.** The unused `brick` key is replaced by `M['accent_mint']` ('#9fe3c0', emissive '#5fbf95');
  still 20 materials. Optional, small: switch the `wa_stair` tread edge / under-glow from `accent_green` to `accent_mint`
  (foodcourt keeps `accent_green` for the compost graphics). Not a condition of this ACCEPT.
- Requests 1-3: relayed (quad fix 1, addition done, shell done).

## Watch (no action unless it breaks)
- addition's review asks it to move its middle-tier tables; re-run your test once after its r3 to confirm `wa_tier_steps`
  and `wa_stair` still pass.
