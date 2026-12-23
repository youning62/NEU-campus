# O-R2: photo 27 re-solved with the lens free (lane B research, 2026-12-23)

Source: `review-r6.4.md` §3 O-R2. Photos: `research/raw/interiors/ell-tunnel/user-2026-12-22/photo27.jpg` (= U27) and
`photo33.jpg` (= Curry "photo 8", md5-identical to `curry-student-center/user-2026-12-22/photo8-tunnel-portal.jpg`), both 2000 × 1125, no EXIF.
No git writes, no model/JS edits. Fit scripts and inputs: `research/raw/interiors/curry-student-center/o-r2/fit/` (git-ignored, local).
Annotated images (git-ignored): `research/raw/interiors/curry-student-center/o-r2/`
- `p27_fit_annot.jpg`: photo 27 with the fitted frame, walls, roundel, door line and leaves reprojected;
- `p8_xfer_annot.jpg`: photo 8 with the photo-27 geometry transferred through the shared CSC roundel;
- `game_u27_f800.png` / `cmp_p27_vs_game_r64_newpose.jpg`: the current r6.4 build (`node tools/build.mjs`, `dist`) at the new pose.

## 0. Result in one paragraph

Photo 27 is a **0.5× ultra-wide** shot: **f = 797 ± 15 px** (HFOV 103°, VFOV 70.4°), not 1267. With f 1267 the same data fit 2–20× worse.
The camera stands at **plan (4.88, 64.40), eye 1.58 m** (scale range below). It does **not** stand at (5.03, 61.33).
The camera sits almost exactly under the south edge of the red ceiling. So photo 27 alone no longer contradicts anything: its "all red top row" holds for the r6.4 step at V+8.4, and it holds for the step found here.
Joining photo 27 and photo 8 through the CSC roundel (both photos show it) gives the step itself. The red ceiling ends in a **low (~0.12 m) LED bulkhead**. The bulkhead meets the west wall at about **v 64.9 (V+7.5) ± 0.25**, about 0.9 m south of V+8.4. It does not run along u: it runs **diagonally at ~16° to u**, parallel to the lobby's floor stripes, and reaches further south toward the east.
Other photo-27 values:
- west jamb face **u 3.09 ± 0.03**, against 3.16 now (the CSC wall at 2.7 is the anchor);
- the east leaf is **not flat**: it stands **20 ± 4°** off the v axis, free edge toward +u (east).

The fit also moves several U27-derived r6.4 values that the lead treated as fixed (frame depth, door line, leaf length, ceiling heights; §6). They are listed as findings, not as changes I made.

## 1. Method

All solves use pinhole cameras with the principal point at the image centre. Points are 3D in the Curry grid (u, y above floor, v).
- Image lines come from sub-pixel gradient fits (`edge.py`, per-line sd 0.1–0.5 px).
- Structure is solved in units of the eye height h. The absolute scale is set afterwards (§4), so every ratio below does not depend on scale.

**Photo 27 control set (34 line-endpoint residuals + 340 roundel edge points):**

| element | lines used | 3D model |
|---|---|---|
| CSC wall (u = Uc) | baseboard top, floor line | v-lines at y b / 0 |
| CSC / portal-wall corner | vertical | (Uc, ·, Vf) |
| portal wall (v = Vf) | wall–ceiling line, baseboard top L and R of the frame, floor line | u-lines |
| red frame | header front (Vf) and back (Vb) soffit edges; both jambs' front and back vertical edges; both jamb baseboards; west jamb floor line | Ul, Ur, Vf, Vb, Hh |
| door head at the door line | direction only | u-line |
| CSC roundel | 340 white/red boundary points (text excluded) | circle on u = Uc: centre (rv, ry), radius rr |

**Finding f three independent ways:**

| method | f (px) | note |
|---|---|---|
| vanishing points only (3 Manhattan directions, 15 lines) | **805**, jackknife 770–835 | RMS 0.52 px. Fixed f 1267 → RMS 1.73 px |
| full line bundle, f free (no roundel) | 706 ± 43 | RMS 1.49 px. f 1267 → 3.69 px |
| roundel ellipse shape (circle on the CSC wall), f scanned | **795–800** (RMS 0.73 px on inliers) | 770 → 2.2 px, 830 → 2.5 px, 1000 → 13.8 px, **1267 → 28 px** |
| **joint fit (lines + roundel), adopted** | **797.3** | lines RMS 1.63 px (34 residuals), roundel RMS 1.49 px (all 340 points) |

**Adopted error: f 797 ± 15 px**, i.e. a 13.8 mm-equivalent lens, the iPhone 0.5× module. The review's 0.5× hypothesis (≈ 730) is confirmed in kind. f 1267 is rejected.

## 2. Photo 27 camera (U27, new)

Joint-fit values in h units. The fit's formal σ is small; the ± values are realistic and include the f range 785–815.

| quantity | value | ± |
|---|---|---|
| yaw (plan, as in `u27fit.py`) | −4.31° → **world yaw 32.50°** (game convention, 0 = −z) | 0.3° |
| pitch / roll | −0.24° / −1.44° | 0.2° / 0.1° |
| f / HFOV / VFOV | **797 px / 102.9° / 70.4°** | 15 px |
| CSC wall Uc | −1.381 h (wall 1.381 h west of the camera) | 0.01 h |
| west jamb face Ul / east jamb face Ur | −1.135 h / +0.521 h | 0.01 h |
| frame front Vf / back Vb | 2.211 h / **2.598 h** ahead | 0.05 h |
| baseboard b / header underside Hh / ceiling line on the portal wall Hc | 0.066 h / **1.435 h** / **1.944 h** | 0.003 / 0.01 / 0.03 h |
| roundel centre (v, y), radius | 1.390 h, 0.988 h; r 0.376 h | 0.005 h |

**Absolute pose.** Anchors: CSC wall u 2.7, frame back Vb = V_P 68.5 (the seam convention), h = 1.58 (§4).
- **plan (4.88 ± 0.10, 64.40 ± 0.20)**, eye 1.58 above the floor (y 1.73);
- **world (101.28, 1.73, 54.44)**, yaw 32.50°, pitch −0.24°;
- `shot.mjs` vertical FOV **70.4**: `"101.28,1.73,54.44,32.50,-0.24,70.40"` (2000×1125). Shot: `game_u27_f800.png`.
- For h 1.50 / 1.74, the camera is at (4.79, 64.58) / (5.10, 63.98).
- The ±0.2 m on v covers h only. v also carries V_P's own ±1.3 (r6.2).

**Why the old solve went wrong.** `u27fit.py` fixed the frame depth at 1.1 m and the header at 2.45 m, then solved f from only the 8 frame corners. Frame depth and distance trade off against f: at f 1267 the bundle recovers exactly that old solution, depth 0.58 h ≈ 1.0 m and distance 3.48 h ≈ 6.1 m. That solution fails the vanishing-point and roundel tests above.

**Cross-validation (photo 8).** I re-solved photo 8 separately:
- f8 1423 (1×), yaw 202.7° world, pitch −3.9°, roll −1.7°;
- RMS 0.73 px over 11 lines (CSC wall lines, 5 verticals, jamb edges) and 0.87 px over the roundel.

Photo 27's structure was then mapped into photo 8 through the shared roundel. The map scales by h27/h8 = 1.060 and shifts to the roundel centre.

| check | predicted | observed in photo 8 |
|---|---|---|
| roundel centre height / radius | 2.632 (photo 27) | 2.651 (independent) |
| west jamb front edge (occluding corner), at row 984 / row 34 | x 1738 / 1801 | 1739 / 1805 |
| east jamb front edge | x 422 | x 425 |
| header soffit front edge | sloping line, rows 15–95 | the dark-red / lit-red boundary (overlay) |
| fire pull station | (1882, 741) | box centre ≈ (1858, 717); grazing view |
| east jamb back edge | x 287 | x 230. NOT explained. A ≈ 0.05 h red return at v = Vb, or a deeper east jamb. Photo 27 shows the east back edge on Vb (residual 3 px) |

Photo-8 camera from the transfer: plan (4.90, V_P + 1.32 h) = **(4.90, 70.59)**, eye 1.49 (h27 1.58). r6.2 independently had (5.1, 70.7).

## 3. Red 3.45 ceiling: south end (vs photo 8's V+8.4)

**What photo 8 shows** (overlay `p8_xfer_annot.jpg`), from the top of the image down:
- dark red: the portal header soffit (its front edge matches the transferred header);
- lit red: the red lobby ceiling, seen past the header;
- an LED strip;
- a red band 26–28 px high: the bulkhead's north face;
- the grey tile ceiling.

**Height of the step.** The bulkhead bottom (tile edge) sits at the grey-ceiling height Hw. Hw is fitted from the white-wall/ceiling junction: **1.977 h8 = 1.865 h27**. The red ceiling Hc is **1.944 h27**. So the step is only **≈ 0.08 h ≈ 0.12 m**. This fits the face height: 0.08 h at the bulkhead's distance is ≈ 28 px, and 26–28 px is observed. The face is **not** a 2.7 → 3.45 m step (0.75 m would be ≈ 250 px).

**Plan line of the bulkhead.** The tile edge was fitted at x 440 … 1400 and intersected with the plane y = Hw. It is a straight line at **164.3° (15.7° to u)**: v falls by 0.28 m per metre toward +u. The two black/red floor stripes in the same photo run at **163.4–164.0°**, so it is the same design axis. A u-parallel bulkhead at constant height would miss the observed edge by 30–50 px.

**West end (at the CSC wall, u 2.7).** Values relative to V_P and to the roundel. These do not depend on the anchor. D = roundel diameter = 0.751 h.

| cue in photo 8 | V_P − … | roundel centre − … |
|---|---|---|
| bulkhead bottom meets the wall-angle line (1408, 123) | 2.36 h | 1.53 D |
| red/white wall boundary at ceiling height (1432, 123) | 2.19 h | 1.31 D |
| red/white boundary at mid-height | 2.05 h | 1.12 D |
| red/white boundary at the floor (1446, 852) | 1.88 h | 0.90 D |

- The paint boundary is not plumb: it leans +0.019 px/px, while true verticals there lean −0.05.
- **The ceiling step at the west wall = V_P − 2.28 h ± 0.10 h.**
  - **v 64.90 ± 0.25 (V+7.5)** at h 1.58. The h range 1.50–1.74 gives 65.08–64.53.
  - Toward the east: v ≈ 64.90 − 0.28 (u − 2.7). Seen up to u ≈ 6.9 (v ≈ 63.7). **East of u ≈ 6.9: NOT FOUND** (the east jamb hides it in photo 8).
- **Photo 27 is consistent with this.** At the camera's u the step lies 0.06 h behind the camera. The low ceiling at 1.865 h stays above the top edge of the frame everywhere, so the top row is all red, as in the photo. Photo 27 alone only requires that the step be ≤ cam + 0.86 h (with the model's 2.55 ceiling), and V+8.4 would also pass. **The old "≤ 63.1" limit was an artefact of f 1267 / v 61.33.**

**Why V+8.4 (65.8) is too far north.** The roundel-relative values above are scale-free:
- in the model, only 0.18 m of red wall lies south of the roundel's south edge (65.98 → 65.8);
- photo 8 shows 0.40–0.81 D (0.5–1.0 m) of red there, plainly visible between the roundel and the white wall.

r6.2's §5.2 numbers came from:
- a −v vanishing point at x 815 (this fit: ≈ 866);
- h8 1.36 (this fit implies 1.42–1.64);
- reading x 1745 as the portal's south face, when it is the west jamb's front edge occluding the CSC wall (§2 overlay).

The roundel centre itself, V_P − 1.208 h = **66.59** at h 1.58, agrees with the model's V+9.2 = 66.6.

**Photo-27 downlights** (on Hc): plan (3.28, 66.62) and (4.17, 67.27) at h 1.58.

## 4. Absolute scale h (eye height of photo 27)

Everything in §2–3 and §5–6 scales with h. Each cue below is independent.

| cue | ratio measured | assumption | h |
|---|---|---|---|
| person (standing, feet at floor point (0.81, 1.50) h) | height 1.055 h (±0.02 h) | adult woman 1.62 ± 0.07 | 1.535 ± 0.07 |
| rubber base | 0.066 h (photo 27), 0.064 h (photo 8) | 4″ (0.102) | 1.54–1.59 |
| tunnel door head at the door line | 1.345 h | 84″ (2.134). ≥ 80″ code minimum → h ≥ 1.51 | 1.59 |
| panic bars (both leaves) | 0.61–0.64 h | ≈ 39–40″ | 1.54–1.63 |
| fire pull box centre (west jamb face) | 0.664 h | handle 42–48″ | 1.61–1.84 |
| strobe bottom (throat west wall) | 1.256 h | ≥ 80″ if the ceiling allows | ≥ 1.62 |
| r6.2 photo-8 eye h8 1.36 ± 0.06 | h27 = 1.060 h8 | – | 1.44 ± 0.07 (gives a 1.94 m door head, below code: rejected) |
| Ell band width u 2.7 … 6.0 (R ± 0.5) | CSC wall → east jamb 1.902 h | 3.3 | 1.73 (± 0.26) |
| tunnel carpet accent tiles | dimensions inconsistent at grazing view | – | unusable |

**Adopted: h = 1.58, range 1.50–1.74.** Every metric value below is quoted at 1.58, with the 1.50 / 1.74 values where they matter.

## 5. Values the lead asked for

| item | now (r6.4) | O-R2 value | error / dependence | src |
|---|---|---|---|---|
| U27 camera | (5.03, 61.33), eye 1.77, f 1267 | **(4.88, 64.40), eye 1.58, f 797, world yaw 32.50°, pitch −0.24°, roll −1.44°** | v ± 0.2 (h) + V_P ± 1.3. RMS 1.63 px lines / 1.49 px roundel | §1–2 |
| red ceiling south end (`RED_CEIL_V0`) | V+8.4 = 65.8, along u | **diagonal bulkhead: 64.90 at u 2.7, v = 64.90 − 0.28 (u − 2.7)** (15.7°), seen to u ≈ 6.9 | ± 0.25 (h 1.50–1.74 → 65.08–64.53). East of u 6.9 NOT FOUND | §3 |
| west jamb face u (`JAMB_W_U` / `THROAT_W`) | 3.16 | **3.09** (= 2.7 + 0.246 h) | ± 0.03 with the CSC wall at 2.7 (h range 3.07–3.13). The white strip is 0.39 m, not 0.46 | §2 |
| east leaf | flat ("L") along v | **swung 20 ± 4° off v, free edge toward +u (SSE)** | angle is scale-free (floor points; ± 3 px at the occlusion end). Hinge (CSC wall + 1.852 h) ≈ u 5.63. Free end ≈ 0.19 h (0.3 m) east of the east-jamb plane | §2 |

The east leaf needs a recess on the east side of the throat:
- If the leaf is as long as the west one (0.67–0.71 h), its free end is at ≈ Vb + 0.78 h.
- So there must be a recess ≥ 0.3 m east of the jamb plane, about 1.2–2.2 m north of V_P.
- Photo 8 sees the throat's east wall only within ~0.3 h of Vb; it stands ≈ 0.05 h east of the jamb face.
- **The extent of the recess is NOT FOUND.** No photo sees it.

## 6. Other U27-derived values this moves (findings, not acted on)

These use the same fit. All are ratios × h, at h 1.58 (range 1.50–1.74).

| value | model now | O-R2 | note |
|---|---|---|---|
| frame depth (`PORTAL_V0` = V_P − …) | 1.1 | **0.387 h = 0.61** (0.58–0.67) → PORTAL_V0 ≈ 67.9 | direct in photo 27 (both jambs + soffit). r6.2's 1.1 came from photo 8 x 230, which is the unexplained edge in §2 |
| east jamb face | 6.0 (Ell band) | **2.7 + 1.902 h = 5.70** (5.55–6.01) | opening 1.656 h = 2.62 m (2.48–2.88) |
| header underside above floor | 2.45 | **1.435 h = 2.27** (2.15–2.50) | |
| red ceiling above floor | 3.30 (y 3.45) | **1.944 h = 3.07** (2.92–3.38) | Hc/Hh = 1.355 is scale-free |
| grey lobby ceiling above floor (photo 8) | 2.55 (y 2.7) | **1.865 h = 2.95** (2.80–3.25) | red-to-grey step only ≈ 0.12 m. The model's 2.7 → 3.45 bulkhead is 0.75 m |
| door line (`DOOR_V`) | V_P + 3.05 … 3.20 | **V_P + 1.419 h = V_P + 2.24** (2.13–2.47) ± 0.1 h | threshold floor point, row 757. The steel-stair window is **not** "right at the door line": its visible south end at x 863 is where the door frame occludes it. On the wall plane it lies 0.5 h (u = Ul) or 1.5 h (u = Uc) north of the threshold, so it bounds the door line only from above. SV 71.8 is consistent if V_P ≥ ~68.8 (wall at Ul) or ≥ 67.2 (wall at Uc) |
| tunnel leaf length (`LEAF_L`) | 1.40 | **0.67 h = 1.06** (west leaf hinge → free edge). Hinge-to-hinge 1.427 h = 2.25 | west leaf at 9° to v, free edge 0.07 h off the west wall |
| door head above floor | 2.33 − 0.15 = 2.18 | 1.345 h = 2.13 | |
| roundel | Ø 1.24, centre y 1.50 above floor | Ø 0.751 h = 1.19, centre 0.988 h = 1.56 | |
| fire pull (jamb face) | 0.90–1.15 above floor | centre 0.664 h = 1.05 | agrees |

## 7. NOT FOUND

- The absolute scale h, beyond the 1.50–1.74 bracket. Needs one tape-measured dimension: door head, frame opening, or roundel Ø.
- V_P absolute (± 1.3, unchanged from r6.2). Every v above is relative to it, except the roundel/D relations, which are anchor-free.
- The red ceiling / bulkhead east of u ≈ 6.9, and whether the bulkhead line bends.
- The east recess of the throat (u extent, v extent).
- The east jamb's red edge at photo-8 x 230 (§2).
- Why the west-wall red/white paint boundary is not plumb.

## 8. Suggested changes (for the lead to rule on; nothing was edited)

1. **`RED_CEIL_V0` / bulkhead (Curry `zone_l1.py`):**
   - Replace the u-parallel step at V+8.4 with a diagonal line at 15.7°: v = (V_ENT + 7.5) − 0.28 (u − 2.7), ± 0.25, at least over u 2.7–6.9. The east end is NOT FOUND, so either continue the line or square it off at a measured-free (L) end.
   - Move the west-wall red/white split with it: from V+8.4 to ≈ V+7.6 (ceiling) … V+8.1 (floor), i.e. V_P − 2.19 h … − 1.88 h. The floor end is further north than the ceiling end.
   - Optional, if the lead accepts §6: lower the step to ≈ 0.12 m (red ≈ 1.04 × grey).
2. **`JAMB_W_U` / `THROAT_W` (Curry and Ell): 3.16 → 3.09** (± 0.03). Small. Consistent with the CSC wall at 2.7.
3. **East leaf (Ell `zone_tunnel.py`): rotate 20° about its hinge, free edge toward +u.**
   - This only works if the throat's east side is recessed by ≥ 0.3 m between ≈ V_P + 1.2 and the door line. That recess is NOT FOUND.
   - Fallback: keep it flat, since L is honest given the unknown recess, and note the photo angle.
4. **Re-open the U27-derived constants in §6** before any further U27 compares:
   - frame depth 1.1 → 0.6;
   - DOOR_V (V_P + 3.05 → ≈ V_P + 2.2);
   - LEAF_L 1.40 → ≈ 1.06;
   - header 2.45 → ≈ 2.27;
   - the two ceiling heights.
   
   These go together with one metric measurement on site, which closes the h bracket.
5. **Compare pose for photo 27:**
   - `"101.28,1.73,54.44,32.50,-0.24,70.40"`, 2000×1125 or 16:9. Shot of r6.4 at this pose: `game_u27_f800.png`. The model's frame is visibly deeper and wider than the photo's, and it shows the grey ceiling overhead.
   - Retire `.agent/ell-r63/u27fit.py`'s pose.
