# Snell stair fix (user feedback "the stair is not in a stairwell"), lead, 2026-12-19

> **Superseded by r3 (2026-12-20): `r3-notes.md`.** Open stair in a slab opening on every floor (LL..F4), no glass enclosure/door/frame anywhere,
> flights 2.2 m, well 1.4 m, front edge 3.7 m from the F1 elevators. The r2/r1 text below is kept as history.

## r2 (CURRENT): user answer "两侧是落地玻璃，但是正面完全敞开" (two sides floor-to-ceiling glass, front completely open)
- **Front = the n1 face (toward the main elevators).** The F1 map draws the Stair-1 box with lines on its lobby (west, plan x≈470–475) and
  passage (east, x≈517) sides, the café block at the south end, and leaves the north end open toward the elevators. You reach it from the gates by
  walking north along the lobby and turning right through the gap at plan x 468–475, y 440–458. It is also where flight A starts (the foot of the stair), so you walk straight in there.
  Sides = lobby (u0) and passage (u1) faces → full-height clear glass. The café end (n0) keeps the orange wall (café block behind it on the map).
  (If the user meant the lobby-facing west face as the "front", u0 and n1 swap roles; noted as the residual question.)
- `zone_vc.py` `open_f1()` r2: stone landing + WALK over the whole width from the stair foot to the front edge; `_glass_run` full-height glass
  (posts, sill, frit band) on both sides from the café wall to the front edge, with the full-height `COL_VC_w_` along them; slab-edge fascia above
  the F1 ceiling over the open front only. Removed vs r1: curb + waist-high balustrade and the glass guards on the flights (the glass sides now
  enclose the LL opening; no drop exists at the open front, so no extra guard).
- F2–F4 and LL: unchanged (glass on all sides + door). The 2022 photos (st_01–06) only show the glass sides with the etched loop and floor
  numerals I/II/III; none shows the front face, so they neither support nor contradict an open front there.
- Export: 157,675 visible tris, 21 materials, GLB 3215 KiB. Game build `.agent/snell-library-lead/stair-after2`.
- Shots: from the gates `stair-fix-f1-gates.png`; straight into the open front from the elevator lobby `stair-fix-f1-front.png`; before/after
  pairs `stair-fix-f1-lobby.png`, `stair-fix-f1-passage.png`, `stair-fix-f1-elevators.png`.
- Regression vs the pre-fix build: hub 0.00%, lobby_gates 0.00%, f2_stair 0.00%, doors_in 0.02%, lobby2 0.09%, st_gate_cafe 1.19%, st_lobby 1.24%,
  shaft_in 2.71%, st_pass 3.33%, elev_stair 57% (door/front glass removed: intended). No page errors.
- Walk test (`.agent/snell-library-lead/stairwalk.py`): F1 lobby → elevator lobby → open front → F1 flights → F2 → out of the F2 door PASS;
  reverse PASS; F1 landing → LL → out of the LL door PASS; elevator lobby → landing PASS; negative: lobby/passage into the opening or through the
  glass sides at the landing are stopped by `COL_VC_w_` (PASS). Max step 0.048 m/frame, never airborne.

---
## r1 (superseded): fully open on three sides, waist-high balustrade (details below kept for the evidence)

## Question
User (on site), about F1 by the entrance: "you put the stair inside a stairwell; there is no stairwell, the stair just stands there with no
enclosure around it." The previous fix (`zone-f1-fix.md`, `review-f1-fix.md`) had kept Stair 1 behind full-height clear glass on every floor.

## Which stair the user means
**Main Stairwell 1 on F1** (the stair between the elevators and the Equator café, right of the access gates). Evidence:
- The 2026/09 official maps (`research/raw/interiors/snell-library/plan-*.png`) draw exactly one public stair on every floor: "Main Stairwell 1"
  (LL→F4) in the spine next to the main elevators; on F1 it sits right of the gates, between the elevators and the café. Stairs 2/3/4 are
  emergency exits. No map draws any other stair, opening or balustrade near the entrance.
- The user's sentence came with the café and side-passage remarks, i.e. the F1 lobby right of the gates, which is where Stair 1 is.

## Evidence on "open or enclosed"
| source | date | what it shows |
|---|---|---|
| NEU News "Snell Library's new look" (`news/st_*.jpg`, text in `news/snell-librarys-new-look.json`) | 2022-09-09 | Stair 1 renovated: "newly encased in glass", "orange with glass on each floor". st_01/st_03: floor-to-ceiling glass with etched loop graphic between the orange elevator lobby and the flights; floor is dark vinyl, not today's F1 stone. st_12: a stacked U-stair, several storeys, from the top |
| NEU News 2023 renovations (`news/snell-library-renovations-2023.json`) | 2023 | F1 main entrance "bumped out and enclosed in glass", walls coming down, "connect both entrances" (the F1 renovation came AFTER the stair photos) |
| NEU News Equator Coffees (`news/eq_004.jpg`) | 2024-10 | today's F1: light stone floor, café right of the gates; the stair is not in frame |
| YouVisit 360 panoramas (`yv360/`, 512×256) | **pre-2022, est. ~2016–2019** | see below |

Panorama dating (all five share one era): `snell-5121` shows the old café (orange wall, round counter with menu screens; replaced by Equator, 2024);
`snell-5124` shows F4 with book stacks, wood chairs and a solid white parapet around the skylight void (the 2023 F4 photo `neu/2023_10_4th-Floor-2`
shows the renovated void with a glass balustrade on that parapet and no stacks); `snell-5122`/`512`/`5123` have the same red curved sofas,
fluorescent drop ceilings and computer rows, and none shows the 2022 orange stair. So the panoramas predate every renovation since 2022 and say
nothing about today's state.

`snell-5122` (tools: `tools/pano_view.py` rectilinear views, `tools/pano_floor.py` floor-plane reprojection; outputs under
`research/raw/interiors/snell-library/yv360/5122_*.png`): behind the camera is a rectangular floor opening, ≈ 5 m wide, near edge 1.3 m and far edge
≈ 6.0 m from the camera (≈ 5 × 4.7 m, assuming a 1.6 m camera height), white curb, frameless ~1.1 m glass balustrade with a steel top rail on all four
sides, a stair going **down** inside it to a walled landing, and a **closed ceiling** over it (`5122_view_up.png`: recessed panel with downlights).
Around it: carpet, red curved sofas, a help desk with a screen wall and a red header, computer rows, two wood-panelled doors beyond the opening.
- Its size matches the Stair 1 shaft (5.3 × 6.1 m) and Stair 1 is the only stair that reaches the LL, so it is most likely the top of the
  LL→F1 run of Stair 1 seen from the pre-2022 F1. Because the ceiling over it is closed, the floor cannot be one where the same stair continues
  upward through that opening; its floor cannot be proven from a 512 px panorama (no signage readable).
- It shows the stair as an **open stair in a floor opening with glass balustrades and no enclosure**, i.e. what the user describes, but in the
  pre-2022 state.

**Conclusion.** The 2022 photos prove a glass enclosure on the upper floors (and on whatever floor st_01/st_03 were shot, with dark vinyl floors),
but they predate the 2023–24 F1 renovation, which removed walls and rebuilt the entrance; nothing dated after 2024 shows Stair 1 on F1. The user's
on-site statement is the most recent evidence for F1, and the pre-2022 panorama shows the same open-opening type. Evidence for today's F1 is
therefore ambiguous → per the brief, **F1 is made open; F2–F4 and the LL keep the 2022 glass enclosure** (the photos show "glass on each floor" there
and the user did not comment on the upper floors).

No other open stair is built. Lead for later: the 2023 F4 photo shows a wood handrail descending along the F4 skylight void (an open stair F4→F3?),
but its position is not on any map (see vc-notes.md "Void / atrium"), so it stays unbuilt (no guessed positions).

## What changed (`assets/blender/interiors/snell-library/zone_vc.py`)
- `OPEN_F1 = True` (module constant). Active only when the LL storey exists (`G.stair1_bottom() == 'LL'`), so F1 has the opening down to the LL.
- F1 storey of Stair 1 (`open_f1()`):
  - removed: the glass runs on the lobby (u0), passage (u1) and elevator (n1) sides, the glass door with frame/leaf/vision panel/threshold, the
    "STAIR 1" plaque and the landing floor-number sign; the full-height COL_ on the n1 side and on the landing part of the side bands.
  - kept: the orange far wall + its COL_ at the café end (it backs onto the café block), flights, mid landing, well guards, pendants, light strip.
  - added: stone landing over the whole shaft width from the stair foot to the elevator lobby (`VC_ld_`, `WALK_VC_` u0..u1 × nL..n1+0.1), so the
    stair is entered straight from the lobby, the passage or the elevator lobby; white curb + frameless 1.07 m glass balustrade + stainless top rail
    on the lobby and passage edges of the opening to the LL (`VC_oc_/VC_bg_/VC_br_`), with the former full-height `COL_VC_w_` kept on those bands
    (n0..nL only); slab-edge fascia from the F1 ceiling to the F2 slab on the three open sides (`VC_fa_`); glass guards with a stainless cap on the
    outer sides of both F1 flights and both sides of the F1 mid landing (`VC_og_/VC_or_`).
- No change to zone_ll_vc.py (its LL storey already ends at 0.85 under the F1 landing; the curb and landing cover 0.85–1.1), zone_f1.py (F1 slab,
  ceiling and WALK already exclude `G.holes('F1')`), F2–F4.

## Verification
- Full export: 9 zones, **157,675 visible tris**, 21 materials, GLB **3215 KiB** (budget ≤ 170k / 3.5 MB). glb2js done. Game build
  `.agent/snell-library-lead/stair-after` (before: `stair-before`, same cams in `.agent/snell-library-lead/stair-cams.txt`).
- Before/after (game only): `stair-fix-f1-lobby.png`, `stair-fix-f1-passage.png`, `stair-fix-f1-elevators.png`.
  Pano vs game (raw, not for commit): `research/raw/interiors/snell-library/yv360/compare-5122-open-stair.png`.
- Regression (pixel share changed > 24/255, `.agent/snell-library-lead/ll/regcams.txt` + extra): hub 0.00%, lobby_gates 0.00%, f2_stair 0.00%,
  doors_in 0.33% and lobby2 0.76% (only the stair now visible behind the café), st_gate_cafe 2.93%, st_lobby 4.26% (stair), elev_stair 68%,
  shaft_in 18%, st_pass 26% (the stair itself, intended). No page errors.
- Walk test (runtime replica `.agent/snell-ll-vc/walksim.py`, script `.agent/snell-library-lead/stairwalk.py`, on the exported GLB): F1 lobby →
  open landing → F1 flights → F2 → out of the F2 stair door: PASS; reverse F2 → F1 lobby: PASS; F1 passage side → F2: PASS; F1 landing → LL flights →
  out of the LL door: PASS; elevator lobby → landing: PASS. Max step 0.048 m/frame, never airborne, no collider hit. Negative: walking from the lobby,
  the passage or along the balustrade band into the opening stops at `COL_VC_w_` (PASS).

## Open question for the user
On F1 today, standing at the gates and looking right at the main stair next to the elevators: (a) are there floor-to-ceiling glass panels (with
white curvy line graphics) between the lobby and the stair, or only a waist-high glass railing around the opening down to the basement?
(b) On floors 2–4, is the stair still behind floor-to-ceiling glass (the 2022 photos), or open there too? A phone photo of the F1 stair from the gates
and one from the 2nd-floor landing would settle both.
