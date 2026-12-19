# Review: foodcourt (r4 fix 1): ACCEPT

Reviewed 2026-12-19. Budget fix: 21.5k → 14.3k tris (text front faces only, no hidden undersides); contact2.png reads
the same as the accepted shots; walk test 7/7. All r4 items are met.

---
# Review: foodcourt (r4): FIX LIST (1 item)

Reviewed 2026-12-19. Good: every FC height is now relative to L1 0.15 under the 3.9 ceiling (the build check shows max
3.900). The stall layout/OSM is unchanged and the afterHOURS door is clear. Your walk test is 7/7. The contact sheet and
the three compares read like the r1-accepted versions and are closer to photo 011 at the lower ceiling. Nothing invented
for the S3 ramp (correct). The grass seen under the lounge in g_ce.png is the empty pit hole of a build without quad; on
the integrated build `.agent/curry-student-center-lead/int/curry-student-center.{glb,blend}` (all 7 zones, 04:21) it is filled. Integrated lead walk test: 25/25.

## Fixes
1. **Budget.** The integrated GLB is **3.01 MB** (budget < 3 MB) at 85.7k visible tris. FC is the largest zone at
   **21.5k tris** (Q 21.3k, G 12.7k, WA 12.7k, A 7.4k, VC 6.8k, EL 3.2k). Cut **≥ 3k tris** without losing anything the
   compares show. Candidates: chair/stool/table segment counts in the seating hall, the kitchen-equipment boxes behind
   the counters (hidden faces), and bevel/cylinder sides on rods. Quad is asked for the same. Report the zone tris and a
   scratch GLB size.

---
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
