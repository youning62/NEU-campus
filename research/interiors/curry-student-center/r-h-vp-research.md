# R-h (absolute scale of photo 27) and R-VP (seam v_P): lane B research, 2026-12-23

Source task: `review-o-r2.md` §2 (R-h, R-VP). Inputs: `o-r2-photo27-research.md`, the O-R2 fit
(`research/raw/interiors/curry-student-center/o-r2/fit/`, p27.npy / p8.npy unchanged), photo 27 and photo 33 (= photo 8) in
`research/raw/interiors/ell-tunnel/user-2026-12-22/`.
No git writes, no model/JS edits. The scripts are in `research/raw/interiors/curry-student-center/r-h/fit/` (git-ignored, local). Run them from that folder:
- `ba8g.py` / `variants.py`: the photo-8 bundle plus the ceiling grid;
- `door8.py`: the slider head;
- `vp.py`: R-VP;
- `annot_rh.py`: the overlay.

Overlays (also git-ignored), in `research/raw/interiors/curry-student-center/r-h/`:
- `p8_rh_grid_annot.jpg`: the measured T-bars in yellow, the fitted 4 ft × 2 ft grid in green/blue, the CSC-wall ceiling junction in magenta, and the slider and brick points;
- `ceil_rect.png`: photo 8 rectified onto the grey ceiling plane.

Notation:
- h = eye height of photo 27; h8 = eye height of photo 8.
- k = h27 / h8 = 1.061 (the roundel radius in both fits; 1.061–1.071 over the variants below; the roundel centre height gives 1.068).
- "above floor" is metric height over the L1 floor. Model y = above floor + 0.15.

## 0. Result

- **h = 1.51 m** (1σ ± 0.03; 95 % 1.46–1.57).
  - The primary cue is the 2′ × 4′ T-bar grid in photo 8.
  - Corroborating cues: the door-standard set (tunnel pair 7′0″ wide × 6′8″ head; the storefront and slider heads also 6′8″) and the 4″ base.
  - **The O-R2 value 1.58 and the review's h ≈ 1.70 are both rejected.**
    - h 1.70 needs a 54″ ceiling module, 4.4″ base and 7′6″ door heads.
    - h 1.585 (all doors 7′0″) needs a 4.7 % error in the grid and a non-standard 7′5″ door pair. It is the only alternative left, at about 2.5 σ.
- **Every deferred height moves down, and the east jamb moves west.** See §3: header 2.17, red ceiling 2.94, grey ceiling 2.82, step 0.12, door head 2.03, roundel Ø 1.13, east jamb 5.57.
- **v_P: no change needed.** The new photo-8 solve gives v_P − V_ENT = 11.26 (was 11.1), so v_P = 68.66 ± 0.65.
  - The shift of +0.16 m is below the 0.5 m threshold. **Keep 68.5.**
  - The uncertainty falls from ±1.3 to ±0.65.
  - This only flips if h turns out ≥ 1.56 (§4).

## 1. Cues for h

All ratios are from the O-R2 fits: p27 (f 797) and p8 (f 1423, pitch −3.87°, roll −1.71°). Where I re-measured, the row says so.

| # | cue (standard) | measured ratio | h27 | error / note |
|---|---|---|---|---|
| 1 | **Ceiling T-bar grid, photo 8** (lay-in 24″ × 48″ module; T-bar centres 1.2192 m along u) | v-parallel T-bars at u = −0.558 / +0.293 / +1.145 h8. Spacings 0.856 / 0.852, **Su = 0.8562 ± 0.0023 h8** (bundle: the 11 O-R2 lines + roundel + 9 grid segments, RMS 0.73 / 0.87 / 1.27 px) | **1.512** (h8 1.424) | **± 0.03.** Variants 1.483–1.513 (table 1a). Su is a lateral measure: it scales with the wall distance Uc (from the CSC-wall floor line), not with pitch. Metric 600 × 1200 would give 1.487. |
| 2 | Tunnel door pair, hinge-to-hinge floor points (862, 757) → (1150, 764) (pair widths 6′0″ / 7′0″ / 7′6″ / 8′0″) | 1.432 h (lateral, robust) | 7′0″ (84″) → **1.49**; 7′6″ → 1.60; 8′0″ → 1.70 | ±1.5 % px |
| 3 | Tunnel door head at the door line (6′8″ / 7′0″) | 1.345 h (O-R2) | 80″ → **1.51**; 84″ → 1.587 | ±1 % |
| 4 | Bookstore storefront frame, inner head over the left stile's floor contact (1378, 962) → (1392, 432); re-measured | 1.347 h (frame top 1.395 h). The floor point is 0.12 h in front of the portal wall. | 80″ → 1.51; 84″ → 1.585 | ±1.5 % |
| 5 | Photo 8 automatic sliding unit: panel top over the meeting-stile floor contact (740, 655) → (740, 371); 3 other stiles give 1.41–1.48 h8; re-measured | 1.438 h8 = 1.357 h27 | 80″ → 1.50; 84″ → 1.574 | ±1.5 % |
| 6 | Rubber base 4″ (0.102) | b = 0.0660 h (p27); 0.0678 h8 (p8) | 1.54 (p27); 1.59 (p8 via k) | ±0.06 each (≈1 px; carpet seating) |
| 7 | Fire pull, operable part 42–48″ (NFPA 72 / ADA). Re-measured: box 0.63–0.725 h on the west jamb face, handle ≈ 0.70–0.72 h | handle 0.70–0.72 h | **bound only: 1.49 ≤ h ≤ 1.74** | at 1.51 the handle is 1.06–1.09 m (41.7–42.9″), at the legal minimum |
| 8 | Strobe: lens ≥ 80″ unless the ceiling is low; then within 6″ of the ceiling | bottom 1.256 h; top ≈ 0.1 h under the header soffit | not used | Consistent with the low-ceiling exception (header 85″ at h 1.51). Not decisive. |
| 9 | Exit signs (6″ letters), photo 8 | – | **NOT FOUND** | too small, depth unknown |
| – | Street View | – | not used | an SV pano's camera height is unknown, so it gives no interior scale |
| – | person (excluded by the brief, consistency only) | 1.055 h | – | 1.59 m tall at h 1.51 |

**1a. Grid bundle variants** (`variants.py`). The grid lies on the CSC-wall ceiling-junction plane y = Hw.

| variant | Su / Sv | line / roundel / grid RMS px | h8 | k | **h27** |
|---|---|---|---|---|---|
| free | 1.834 | 0.73 / 0.87 / 1.27 | 1.424 | 1.062 | **1.512** |
| Su = 2 Sv forced | 2 | 0.87 / 0.99 / 1.55 (f → 1394) | 1.401 | 1.068 | 1.497 |
| forced, f 1423 fixed | 2 | 0.89 / 0.87 / 1.85 | 1.411 | 1.071 | 1.511 |
| without the far u-line UC, free | 1.900 | 0.73 / 0.87 / 1.26 | 1.426 | 1.061 | 1.513 |
| without UC, forced | 2 | 0.75 / 0.87 / 1.32 | 1.421 | 1.063 | 1.510 |
| v-lines only | – | 0.73 / 0.87 / 0.97 | 1.425 | 1.062 | 1.513 |
| grid weight × 3, free / forced | 1.854 / 2 | … / 1.35 | 1.413 / 1.386 | 1.068 / 1.070 | 1.508 / 1.483 |

Notes on the grid:
- The grid is aligned to u/v within 0.25° (phi 0.0044 rad). The **4′ side runs along u** (lines parallel to v, 1.22 m apart in u); the cross tees run along u every 2′ in v.
  - The model's `EN_tbar` has the opposite orientation (rows along u every 1.22 m in v). This is a cosmetic finding (L).
- **Residual inconsistency.** The free Su/Sv is 1.83–1.90, not 2.00. The 2′ spacing Sv depends on depth, so it is twice as pitch-sensitive as Su. It also leans on a far line (UC) that may be the tile edge at the far red soffit. Dropping UC brings the ratio to 1.90, and forcing 2.00 then costs only 0.05 px.
- **I found no reading that raises h27 above 1.52.** Every variant moves h down or keeps it, because k compensates.
- **Lens.** Long straight lines near the top of photo 8 (the LED strip and the bulkhead edge, x 450–1400) sag by 3.5 px, which points to a mild pincushion (k1 ≈ +0.07). Its effect on Su is ≤ 1 % (estimated, not modelled).

**Combination.**
- Continuous cues: the grid, 1.51 ± 0.03, and the base, 1.565 ± 0.045 (mean of the two photos), give **1.527 ± 0.025**.
- Discrete door sets: all three door heads sit at the same 1.345–1.357 h27, so they share one standard.
  - **Pair 7′0″ wide / 6′8″ head:** h 1.49–1.51, inside 1σ.
  - Pair 7′5″ (non-standard) / 7′0″ head: h 1.585–1.60, 2.3–3 σ.
  - Pair 8′0″ / 7′6″ head: h 1.70, about 7 σ, rejected.
  - The scale-free width-to-height ratio of the tunnel pair is 1.065. It does not decide between the sets by itself (1.050 / 1.071 / 1.067).
- **Adopted h = 1.51**: the grid value, which is also the door-standard set closest to the continuous mean. 1σ ± 0.03, 95 % 1.46–1.57.

**Photo 4 check (R-h c).** Photo 4's h4 1.45 assumed a 7′0″ inner sliding leaf. That leaf is the photo-8 slider, measured here at 1.438 h8 = 2.05 m (80.6″) at h8 1.424. Photo 4's leaf = 1.471 h4, so **h4 = 1.39**, not 1.45. All photo-4 lateral distances scale by 0.96. §4 uses this. I did not re-check the other photo-4 values.

## 2. Poses at the adopted h

| photo | plan | eye | world (x, y, z) | rest unchanged |
|---|---|---|---|---|
| 27 | (4.79, 64.58) | 1.51 | **(101.11, 1.66, 54.32)** | yaw 32.50, pitch −0.24, VFOV 70.40 |
| 8 | (4.80, 70.50) | 1.42 | **(98.32, 1.57, 49.10)** | yaw 202.7, pitch −3.9, VFOV 43.1 |

Both use V_P 68.5. The photo-27 shot string is `"101.11,1.66,54.32,32.50,-0.24,70.40"`. At h 1.48 / 1.55, photo 27 is at (4.74, 64.65) / (4.84, 64.47).

## 3. Deferred items: recommended values

Each value = ratio (O-R2 fit) × h. Errors come from h ± 0.03 (1.48–1.54) combined with the ratio's own error.

| item (review-o-r2 #) | ratio | **recommended, above floor** | 1σ range | model now (above floor / y) | new model y |
|---|---|---|---|---|---|
| Header underside, `PORTAL_HEAD` (#11, "2.27") | 1.435 h | **2.17** | 2.12–2.22 | 2.45 / 2.60 | **2.32** |
| Red ceiling, `RED_CEIL` (#3 / #11) | 1.944 h | **2.94** | 2.88–2.99 | 3.30 / 3.45 | **3.09** |
| Grey lobby ceiling, `LOBBY_CEIL` (#3) | 1.865 h27; direct 1.98 h8 × 1.424 = 2.82 | **2.82** | 2.76–2.89 | 2.55 / 2.70 | **2.97** |
| Red-to-grey step (bulkhead face) (#3) | 0.079 h; face 26–28 px in photo 8 | **0.12** | 0.09–0.15 | 0.75 | (grey 2.97 → red 3.09) |
| Tunnel door head (#11) | 1.345 h | **2.03** (= 6′8″) | 1.99–2.08 | 2.18 | – |
| Tunnel door pair, hinge-to-hinge | 1.432 h | **2.16** (≈ 7′0″ pair) | 2.12–2.21 | – | – |
| Roundel Ø / centre height (#11) | 0.751 h / 0.988 h | **1.13 / 1.49** | 1.11–1.16 / 1.46–1.53 | 1.24 / 1.50 | – |
| East jamb face u (#10) | 2.7 + 1.902 h | **5.57** | 5.51–5.65 (5.72 at 1.585) | 6.0 | – |
| Portal opening width | 1.656 h | **2.50** | 2.45–2.55 | 3.3 | – |

Notes on the table:
- **The grey ceiling and the red step.**
  - The grey and red ceilings are only 0.12 apart. The grey lobby ceiling is 0.27 *higher* than the model's, while the red ceiling is 0.36 *lower*.
  - `LOBBY_CEIL` is currently shared with Ell's tunnel ceiling ("lobby = Ell tunnel ceiling"). Changing it needs a split. **This note does not measure the tunnel ceiling: NOT FOUND.**
- **East jamb.** The 6.0 in the model needs h ≥ 1.73, which is excluded. The Ell band and the throat's east wall follow it.
- **h-dependent values already accepted for r6.5** (from review-o-r2). Each is a ratio × 1.51; I list them for the lead and changed nothing:

  | item | ratio | value at 1.51 | accepted | status |
  |---|---|---|---|---|
  | frame depth (#6) | 0.387 h | 0.58 | 0.65 | below the accepted value; at the bottom of O-R2's 0.58–0.67 range |
  | `JAMB_W_U` (#5) | 2.7 + 0.246 h | 3.07 | 3.10 | within ±0.03 |
  | door threshold (#7) | VP + 1.419 h | VP + 2.14 | VP + 2.30 … 2.45 | below the accepted range; at the edge of its ±0.17 |
  | `LEAF_L` (#8) | 0.67 h measured; 0.716 h as half the pair | 1.01 / 1.08 | 1.10 | below the accepted value |

## 4. R-VP: v_P with the new photo-8 solve

Same three methods as r6.2 §5.1. The photo-8 camera is f 1423, and the photo-8 camera sits at V_P + 1.323 h27 (O-R2 roundel transfer). Photo-4 relative positions are rescaled with h4 = 1.438 h8 / 1.471. Floor depths are in h8 units, from `vp.py`:
- slider E end (609, 633) at v −8.117;
- slider W end (913, 683) at v −6.458;
- brick base through the glass (800, 613) at v −9.375 (±3 px → −9.19 … −9.56); this line is constant in v across u, so the wall is u-parallel.

| h27 | (a) Δv ratio (ends, photo-4 V+1.70 / V+4.19) | (b) unit middle (V+2.94) | (c) brick base | **v_P − V_ENT** (mean) | v_P (V_ENT 57.40) | Δ vs 68.5 |
|---|---|---|---|---|---|---|
| 1.48 | 10.99 | 10.98 | 11.13 | 11.03 | 68.43 | −0.07 |
| **1.51** | **11.21** | **11.21** | **11.36** | **11.26** | **68.66** | **+0.16** |
| 1.55 | 11.51 | 11.50 | 11.66 | 11.56 | 68.96 | +0.46 |
| 1.585 (alternative) | 11.77 | 11.76 | 11.92 | 11.82 | 69.22 | +0.72 |

(b′) The slider's angular height alone, with H = 80″, gives 11.13; with 84″, 11.69.

**Error budget at h 1.51:**
- method spread ±0.2;
- photo-4 relative positions ±0.3;
- h ± 0.03 → ±0.23;
- brick base ±3 px → ±0.27;
- so v_P − V_ENT = 11.26 ± 0.45, and with V_ENT ± 0.5, **v_P = 68.66 ± 0.65**. r6.2 had ± 1.3.

**Ruling input.** At the adopted h the seam moves +0.16 m. That is below the 0.5 m threshold, so **V_P stays 68.5**.

**Cross-check (steel-stair window).** The SV window south end at 71.8 is consistent if it is no further north than the occlusion point.
- If the window wall is at u = Ul (0.5 h north of the threshold), that needs v_P ≥ 71.8 − 1.919 h = **68.90**.
- If it is at u = Uc, v_P ≥ 67.4.
- 68.66 ± 0.65 is consistent with both. The SV value's own error was not re-checked.

**If V_P is ever moved** (needs h ≥ 1.56 or a new V_ENT), these are the places it lives.

Curry:
- `zone_l1.py` `V_P` (l. 46). `PORTAL_V0` = V_P − 0.65, the lobby polygon / `WALK_lobby` to V_P, `EN_lobby_ceil_red` to V_P and the downlights (V_P − 1.88 / − 1.23) all follow it.
- `walktest_r5.py`: the portal-pass guard hard-codes `(pu_, 68.5)` and `v > 68.35` (l. 185–187). The max-v ≤ 68.5 acceptance check also follows.

Ell:
- `research/interiors/ell-hall/plan.json` `tunnel_r3.portal_v` (+ `portal_v_range` [67.2, 69.8] → [68.0, 69.3], `portal_src`).
- `zone_tunnel.py` reads it as VP, so `DOOR_V`, `STORE_OPEN`, carpet and inserts follow.
- `walktest_r3_int.py`, `walktest_tg.py` and `routes_r3_int.py` read the plan. Their comments say 68.5.

Both:
- the U27 and photo-8 compare poses (§2; v shifts 1:1).

## 5. NOT FOUND / open

- Whether Curry's doors are the 6′8″ set (h 1.51) or the 7′0″ set (h 1.585) is not observed directly. The grid decides it at about 2.5 σ only. One tape measurement would close it: the tunnel door head, the pair opening, or the roundel Ø (1.13 vs 1.19).
- The cause of the grid's Su/Sv = 1.83–1.90 (expected 2.00).
- The tunnel ceiling height and where the 2.82 grey lobby ceiling ends.
- Exit-sign scale; strobe lens heights.
- Photo-4 values other than h4.
