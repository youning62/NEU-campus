# O-R2 (photo 27 re-solve): lead rulings and the r6.5 task list (2026-12-23)

Source: `o-r2-photo27-research.md`; fit data in `research/raw/interiors/curry-student-center/o-r2/`. Cross-checked against
photo 27 / U27, photo 26 / U26, photo 33 (= photo 8), and `review-r6.3.md` / `review-r6.4.md`.

**Verdict: the research is ACCEPTED as method and data.** The f 797 lens and the new U27 pose stand. The old f 1267 / v 61.33 solve is retired.

I accept only the values that are robust to the open absolute scale h: those that are scale-free, anchored to the roundel, or move little across h 1.50–1.74. Everything that moves the model materially with h is **deferred** to one metric scale measurement (R-h below).

## 0. The scale question decides most items

Every metric value in the research is a ratio × h (eye height of photo 27), with h in 1.50–1.74 (adopted 1.58).

**The current model is not "wrong everywhere".** Its header (2.45 above floor) and red ceiling (3.30 above floor) already have the measured scale-free ratio, Hc/Hh = 1.355 (model 1.347). Taken alone, that corresponds to h ≈ 1.70.

At h ≈ 1.70, several other model values are already roughly right:
- east jamb 2.7 + 1.902 h = **5.93**, against 6.0 in the model;
- door head 2.29.

The fire-pull, strobe and band-width cues also lean to h ≥ 1.61.

The research adopted h 1.58 mainly from a person of assumed height and a door head assumed to be 84″. At 1.58 the header, both ceilings and the east jamb would all move, and Ell's tunnel would follow. Two scale-dependent chains already sit in the model and are not re-checked here: photo 4's h 1.45 (7′ leaf) and photo 8's h8 1.36. So a global re-scale now would trade one assumption for another.

**Ruling:** no absolute height or width that depends on h changes in r6.5. R-h comes first. Plan positions in the throat move now, because the solve they came from (f 1267) is refuted and leaving them is worse.

## 1. Rulings per item

| # | item (research §) | ruling | reason |
|---|---|---|---|
| 1 | Photo 27 lens f 797 (0.5×), U27 pose (4.88, 64.40), eye 1.58, world (101.28, 1.73, 54.44), yaw 32.50°, pitch −0.24°, VFOV 70.4 | **ACCEPT** | Three independent methods agree (VP 805; bundle 706 ± 43; roundel 795–800). The roundel at f 1267 is off by 28 px RMS. This is the new U27 compare pose. `.agent/ell-r63/u27fit.py` is retired. |
| 2 | Red ceiling south edge: a diagonal bulkhead at 15.7° (−0.28 m in v per metre of u), west end V+7.5 ± 0.25, seen to u ≈ 6.9 | **ACCEPT the plan line, anchored to the roundel** | The angle is scale-free and matches the floor stripes. West end: research ROUNDEL − 1.53 D. With the model roundel at V+9.2 (research 66.59, agrees) and D 1.19–1.24, that gives **V+7.3 … V+7.4 → use V+7.4**. East of u 6.9 is NOT FOUND, so the line runs along u at its u 6.9 value (V+6.22) to `XR_U` (**L**). |
| 3 | Red-to-grey step only ≈ 0.12 m; red y 3.22, grey y 3.10 above floor at h 1.58 | **DEFER (R-h)** | The ratio Hw/Hh = 1.30 says the grey lobby ceiling is far higher than the model's 2.55 at any h in the bracket: 2.80–3.25 above floor. That is a global lobby change (screen head, walls, vestibule), and it rests on the same scale chain. The 0.75 m bulkhead face stays until R-h. It is known to be too tall. |
| 4 | West-wall red/white split: V+8.4 → leaning, V+7.6 (ceiling) … V+8.1 (floor) | **ACCEPT, as a vertical split at V+7.8** | Roundel-relative, mid-height value 1.12 D: V+9.2 − 1.12 × 1.24 = **V+7.81**. The lean (+0.019 px/px) is not modelled. |
| 5 | West jamb face 3.16 → 3.09 ± 0.03 | **ACCEPT 3.10**, Curry and Ell | Scale-limited range 3.07–3.13. 3.10 is mid-bracket. The change is small and safe. |
| 6 | Frame depth 1.1 → 0.387 h = 0.61 (0.58–0.67) | **ACCEPT 0.65** (`PORTAL_V0` = V_P − 0.65) | Photo 27 sees both jambs and the soffit directly. Every h in the bracket gives ≤ 0.67, far from 1.1. r6.2's 1.1 came from photo-8 x 230, which the new fit cannot explain. The seam V_P does not move. |
| 7 | Door line `DOOR_V` VP+3.05 → VP + 1.419 h = VP+2.24 (2.13–2.47) | **ACCEPT VP + 2.30 … VP + 2.45** (frame 0.15 deep), ± 0.17 | My 71.6 in review-r6.3 used the refuted f 1267 camera. The research's occlusion argument is right: the steel-stair window's visible south end is cut by the door frame, so the window only bounds the door line from above. **Photo 26** also gives only an upper bound: its camera, beside the window, is north of the door line with no doors in view. Both bounds hold at VP+2.3. So photo 27's threshold point is the only direct value. |
| 8 | `LEAF_L` 1.40 → 0.67 h = 1.06 (1.00–1.17) | **ACCEPT 1.10** | Goes with #7. Free edges at about VP+1.2 stay out of photo 8's view (camera at VP + 1.32 h, leaves beside or behind it). The west leaf's 9° off-v angle is not modelled; it stays flat. |
| 9 | East leaf swung 20 ± 4° toward +u | **REJECT for r6.5 (keep flat, L)** | It needs a ≥ 0.3 m east recess between about VP+1.2 and the door line. Its extent is NOT FOUND, and no photo sees it. |
| 10 | East jamb face 6.0 → 5.70 (5.55–6.01); opening 2.62 m | **DEFER (R-h)** | Fully h-dependent. At h 1.70 (see §0) it is 5.93. It would change the seam opening and Ell's throat east wall. |
| 11 | Header 2.45 → 2.27, red ceiling 3.30 → 3.07, door head 2.18 → 2.13, roundel Ø 1.24 → 1.19 | **DEFER (R-h)** | Scale-only. The model's ratios already match (§0). |
| 12 | `STORE_OPEN` (VP+3.40 … 5.40) | **KEEP** | Photo 26 (store entrance opposite the steel-stair window) is unaffected. Between the new door line (≈ VP+2.45) and the store opening, the east wall runs on at u 6.0. |
| 13 | Photo-27 downlights (3.28, 66.62), (4.17, 67.27) | **ACCEPT (L-M)** | Place them relative to V_P: (3.3, V_P − 1.88), (4.2, V_P − 1.23). Keep the east one at (8.2, V+9.0). |
| 14 | r6.2 photo-8 numbers carry systematic errors (VP x 815 → 866; h8 1.36 → 1.42–1.64; x 1745 = west-jamb occluding edge, not the portal south face) | **NOTED → R-VP** | r6.2's `V_P` derivation used the same photo-8 solve. Method (c) scales with h8. So R-VP re-derives v8 − V_ENT before anyone touches the seam constant. |

## 2. Research before the next geometry pass (not for the r6.5 modellers)

- **R-h, absolute scale (blocks #3, #10, #11).** In order of preference:
  - (a) ask the user for one tape-measured dimension: the portal opening width, the tunnel door head height, or the roundel diameter;
  - (b) otherwise solve h from the **ceiling-tile module** (2′ × 4′ = 0.61 × 1.22 m T-bar grid) visible in photos 8 and 27. It is a manufactured standard, unlike the person or door cues;
  - (c) cross-check photo 4's h 1.45 (7′ leaf) and the lobby ceiling height against the result.
- **R-VP (seam).** Re-derive v8 − V_ENT with the new photo-8 solve (f 1423, VP x 866), using r6.2 methods (a) leaf ratio, (b) leaf height and (c) brick base. Report whether V_P moves by more than 0.5 m. If it does, it is a one-value change in both zones and the next review rules on it.

## 3. r6.5 task list (accepted items only; 2 specialists in parallel)

**Rules:**
- Blender: `flock /tmp/neu-blender.lock python3 -I …`; scratch first (`.agent/curry-r65`, `.agent/ell-r65`).
- Shots: `SHOT_SLOTS=1`.
- No git writes. No new materials.
- Every changed value gets a `# src: review-o-r2 #n` comment.

### Curry (`zone_l1.py`, `walktest_r5.py`; notes `r6.5-notes.md`)

1. **#6 Frame depth.**
   - `PORTAL_V0 = V_P - 0.65`. The jambs, header, header LEDs (one at each face), the portal wall above the header, and `COL_EN_portal_jamb*` all follow.
   - The red west wall now runs on to PORTAL_V0.
   - The tunnels key and fire pull must fit on the 0.65 m jamb face: key panel ≤ 0.5 m, pull below it or beside it.
2. **#5 Jamb face.** `JAMB_W_U = 3.10`. The white −v strip becomes u 2.7–3.10.
3. **#2 Red ceiling south edge (plan only; heights unchanged, #3 deferred).**
   - `RED_CEIL_V0` becomes a polyline: (2.7, V+7.4) → (6.9, V+6.22) → (`XR_U`, V+6.22).
   - Grey `EN_lobby_ceil` clipped to it.
   - `EN_lobby_ceil_red` filled north of it (prism).
   - `EN_red_bulk` (2.7 → 3.45) along it.
   - T-bars / LEDs: grid only under grey. Remove the V+8.35 LED line. Check that the V+6.0 line stays south of the polyline over u 3.0–8.6; clip it if not.
   - Raise the walls inside the red zone (west white/red wall, purple wall north part) to 3.45 north of the polyline.
4. **#4 Paint split.** West wall red/white at **V+7.8**, vertical.
5. **#13 Downlights** as ruled.
6. **Tests.**
   - "Portal passes" at u 3.4 / 4.3 / 5.6 (v to 68.5).
   - West jamb guard (from u 3.6 toward −u, end u > 3.10).
   - All other checks unchanged.
7. **Acceptance.**
   - `walktest_r5` all pass.
   - ≤ 51,000 tris; 21 materials.
   - Max v ≤ 68.5; no COL in u 3.10–6.0 × v PORTAL_V0 … V_P.
   - Compares:
     - `r65cmp_c_u27_portal` at the **new** U27 pose `"101.28,1.73,54.44,32.50,-0.24,70.40"`;
     - `r65cmp_c_p8_portal` at the re-solved photo-8 pose: plan (4.90, 70.59), eye 1.49 → world (98.37, 1.64, 48.97), world yaw 202.7° (= −157.3), pitch −3.9, VFOV 43.1.

### Ell (`zone_tunnel.py`, the `tunnel_r3.throat_r64` notes in `plan.json` (update the values and srcs), walk tests; notes `r6.5-tunnel-notes.md`)

1. **#5** `THROAT_W = 3.10`: nib u 2.70–3.10, its collider, the west door post, and the west leaf hinge.
2. **#7** `DOOR_V = (VP + 2.30, VP + 2.45)`. Mat from VP+0.01 to DOOR_V[0]; carpet and inlays from DOOR_V[1].
   - Re-check that the bulkhead, red beam, LEDs, radiator 0 and `nook_pierS` / `COL nook_S` now start at DOOR_V[1].
   - `nook_pierS` / `COL nook_S` run from DOOR_V[1] to `STORE_OPEN[0]` (VP+3.40), i.e. about 0.95 m of plain east wall at u 6.0.
3. **#8** `LEAF_L = 1.10`, hinged at DOOR_V[0], both flat (east flat = L, #9). Thin colliders; clear lane ≥ 2.6 m.
4. **#12** `STORE_OPEN` unchanged.
5. **Tests.**
   - `walktest_r3_int.py` / `walktest_tg.py`: the leaf guards and routes follow DOOR_V and LEAF_L; the nib guard uses 3.10.
   - Seam probe u {3.4, 4.35, 5.6}, v 67.0–72.0: must stay CLEAN.
6. **Acceptance.**
   - `walktest_r3_int`, `walktest_tg` all pass.
   - 20 materials; tris within ±150 of 26,441.
   - In-game `walk_game_r3_int.mjs` (full build with both r6.5 GLBs, run by whoever finishes second): 14 / 17, only the #44 set; both CROSS-SEAM routes OK; SEAM PROBE CLEAN.
   - Compares `r65cmp_u27_portal` (new U27 pose) and `r65cmp_p8_tunnel` (re-solved photo-8 pose above).

**Not in r6.5 (deferred or rejected):**
- #3 and #11 (all heights), #10 (east jamb / opening width): wait for R-h;
- #9 (east leaf angle): rejected until the recess is seen;
- any `V_P` change: wait for R-VP.
