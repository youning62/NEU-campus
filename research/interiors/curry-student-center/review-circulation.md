# Review: circulation (r4.1): ACCEPT

Reviewed 2026-12-19. The U-stair is 2 × 12 risers of 0.173 (L1 → 2.225 → F1) in the QP footprint, with glass guards,
centre rails, a closed soffit, and the F1 well guards on u 7.3 / v 50.91. The NW court landing 0.6 + 3 steps, the curved
stair (column trim), pit_stair lanes, wa_quad_n, link_drop and the elevator are all built. Walk test 68/68 on the full
build, both directions and at 9 m/s, with the head-of-stair snap fix. The curved-stair compare matches in kind (camera
unsolved). 6.8k tris.

## Lead answers
1. The column trim to u 20.745 with an infill strip: **OK** (r1 ruling).
2. Elevator teleports: **I add them** to `src/world/interiors/curry-student-center.js` in the lead export pass, from
   your stand points (L1 (17.90, 14.56) y 0.15, F1 (13.08, 14.56) y 4.3).
3. The L1 elevator door is clear in your full build (route to (17.6, 14.56) passes). I will re-check it in the final
   walk test.
4. Done: the lead route uses v 28.1.
5. Atrium rails: the lead walk test pushes against the F1 west and north gallery rails at 4.3 and holds (the atrium
   glass is 0.1 m back from the void edge). No change.
6. Atrium r4 adds F1 column COL_ where a column stands in the F1 plate. Covered.
7. Invisible COL under low soffits: **OK** (no invented enclosure).
8. **Relayed to shell as fix 2** (wall face on the 0.3 inset round the U-stair). Shell fix 1 also fills the L1 floor
   holes under your stairs (the grass in u1_hall.png).
9. Lane A: #20 (e) (canopy-block brick in the well) and #20 (a) (Ell/Curry ends).

---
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
