# r6.5 lead review, R-h / R-VP rulings, and the r6.6 task list (2026-12-23)

Inputs:
- `r6.5-notes.md` (Curry);
- `../ell-hall/r6.5-tunnel-notes.md` (Ell);
- `r-h-vp-research.md` (commit 3835dc0);
- task list `review-o-r2.md` §3.

**Verdict: r6.5 ACCEPT (Curry and Ell), no fixes. R-h ACCEPTED with h27 = 1.51. R-VP ACCEPTED: V_P stays 68.5.**

The r6.6 task list (§3) applies every deferred height and the east jamb at h 1.51. It also re-states the r6.5 plan values at that same h, so the model sits on one scale.

## 1. r6.5 review

### 1.1 What I re-ran

All checks were on the shared files, in this lane's checkout.

| check | result |
|---|---|
| GLB md5 | Curry `5b4a25a6…`, Ell `4682d80e…`. These are the md5s both notes report. The Ell in-game run used the same Curry GLB, md5 5b4a25a6. |
| `walktest_r5.py` on the shared Curry `.blend` | **84 / 84** |
| `walktest_r3_int.py` on the shared Ell `.blend` | **63 / 63** (part C: 0) |
| `walktest_tg.py` on the shared Ell `.blend` | **32 / 32** |
| `node tools/build.mjs --out=.agent/lead-r65/dist` + `walk_game_r3_int.mjs` | **14 / 17**. The only failures are the #44 set: END-TO-END ×2 at (81.58, 18.80) / (81.32, 18.15), and N2 → foyer C. Both **CROSS-SEAM routes OK**. **SEAM PROBE CLEAN**: u 3.4 R 0.35 \|u\| 0.090 is wall clearance from the jamb at 3.10; u 4.35 and u 5.6 have no push. |

Compares checked:
- `r65cmp_c_u27_portal`, `r65cmp_c_p8_portal`, `r65cmp_e_u27_throat`.
- The red ceiling now shows overhead from U27, with a downlight.
- From photo 8, the diagonal bulkhead shows with its kink.
- The frame is shallower.
- The door line and the shorter leaves sit close to the frame, as in photo 27.
- The remaining differences are all heights and the east jamb, which are §2 items.

### 1.2 Deviations (all accepted)

- **Ell: carpet starts at DOOR_V[0] instead of [1].** Accepted. The carpet runs under the frame, so there is no hole at the threshold.
- **Ell: radiator 0 starts at 71.65.** Accepted. That is its U25 value, now that the old frame is gone.
- **Ell: one throat LED fewer.** Accepted. It is a consequence of the existing door-head skip rule.
- **Curry: `shot_eye.mjs` scratch copy with `--eye=`.** Accepted.
  - `tools/shot.mjs` pins the eye at floor + 1.68, so the photo poses (eye 1.51 / 1.42) cannot be reproduced with it.
  - The scratch tool stays in `.agent/curry-r65/` for r6.6 compares.
  - Promoting `--eye=` into `tools/shot.mjs` is the coordinator's call, because that is a shared tool.

### 1.3 Commit list for r6.5

- **Curry:**
  - `assets/blender/interiors/curry-student-center/zone_l1.py`
  - `assets/blender/interiors/curry-student-center.blend`
  - `assets/glb/interiors/curry-student-center.glb`
  - `src/world/interiors/_glb/curry-student-center.glb.js`
  - `research/interiors/curry-student-center/tools/walktest_r5.py`
  - `research/interiors/curry-student-center/r6.5-notes.md`
- **Ell:**
  - `assets/blender/interiors/ell-hall/zone_tunnel.py`
  - `assets/blender/interiors/ell-hall.blend`
  - `assets/glb/interiors/ell-hall.glb`
  - `src/world/interiors/_glb/ell-hall.glb.js`
  - `research/interiors/ell-hall/plan.json`
  - `research/interiors/ell-hall/tools/{walktest_r3_int.py, walktest_tg.py, routes_r3_int.py, walk_game_r3_int.mjs}`
  - `research/interiors/ell-hall/r6.5-tunnel-notes.md`
- **Lead:** `research/interiors/curry-student-center/review-r6.5.md`
- **Never commit:**
  - `l2_quad.py`, `l2_shell.py`, `l2-notes.md` (Curry L2 is paused; these are untracked);
  - `*.blend1`, `.agent/**`, `research/raw/**`.

## 2. R-h / R-VP rulings

| # | item | ruling | reason |
|---|---|---|---|
| H1 | **h27 = 1.51 ± 0.03** (h8 1.424, k 1.061) | **ACCEPT** | The 2′ × 4′ lay-in grid is a manufactured module. It is the first cue in this chain that does not assume a person's height or a door standard. The door evidence agrees: three independent heads (tunnel pair, storefront, slider) at 1.345–1.357 h, all = 6′8″, plus the 7′0″ pair width. The 4″ base also agrees, at 1.54–1.59. No variant raises h above 1.52. My review-o-r2 §0 argument for h ≈ 1.70 assumed the model's header and red ceiling were right; R-h shows that needs a 54″ module. I **withdraw it**. |
| H2 | V_P = 68.66 ± 0.65; keep **68.5** | **ACCEPT** | +0.16 is below the 0.5 threshold. The error is now ±0.65. It flips only if h ≥ 1.56, which is about 1.7 σ. |
| H3 | Header underside 2.17 above floor (y **2.32**) | **ACCEPT** → r6.6 C | |
| H4 | Red ceiling 2.94 (y **3.09**); grey lobby ceiling 2.82 (y **2.97**); step 0.12 | **ACCEPT** → r6.6 C | The grey value has two independent routes: 1.865 h27, and directly 1.98 h8. **Split:** Curry's `LOBBY_CEIL` is a Curry-only constant. It only equalled Ell's `tunnel_ceiling` 2.7 by agreement. Ell's CT stays 2.7, because the tunnel ceiling is NOT FOUND. Where the grey ceiling ends is also NOT FOUND, so the whole entry-lobby ceiling moves (L). |
| H5 | Tunnel door head 2.03 (y **2.18**); pair hinge-to-hinge 2.16 | **ACCEPT** → r6.6 E | |
| H6 | East jamb face u **5.57**; opening 2.47 (3.10 … 5.57) | **ACCEPT** → r6.6 C + E | 6.0 would need h ≥ 1.73, which is excluded. Ell's band (OSM, u 2.7–6.0) does **not** move. The throat gets an east nib u 5.57–6.0, mirroring the west nib. |
| H7 | Roundel Ø **1.13**, centre 1.49 above floor (y 1.64) | **ACCEPT** → r6.6 C | The centre v stays at V+9.2. The roundel-anchored plan values (#2 bulkhead V+7.4, #4 split V+7.8) would move by +0.07 / +0.13 at D 1.13. That is inside their ±0.25 / lean range, so they are **kept**. |
| H8 | Frame depth 0.58 (was 0.65) | **ACCEPT** → r6.6 C | The header is rebuilt anyway; one scale throughout. |
| H9 | Door line VP + 2.14 (was VP + 2.30 … 2.45); `LEAF_L` 1.08 (half of the 2.16 pair; 1.01 measured) | **ACCEPT** → r6.6 E | Photo-8 check: its camera is at VP + 2.0, looking south. The leaves lie at VP + 1.06 … 2.14, at u 3.3 / 5.4. Those are ≥ 58° off-axis, outside its horizontal half-FOV of 36°. So "no leaves in photo 8" still holds. |
| H10 | `JAMB_W_U` 3.07 | **REJECT (keep 3.10)** | 0.03 is inside the ±0.03 error. Not worth the churn. |
| H11 | Photo 4's h4 1.45 → 1.39 (lateral × 0.96) | **DEFER → R-4 (research)** | It touches the outer doors, desk, `VEST_CEIL` 3.3 and the vestibule screen. None of those values were re-checked. Not for modellers yet. |
| H12 | T-bar grid orientation (4′ mains along v, every 1.22 m in u) | **DEFER (L, cosmetic)** | Rotating the grid would raise the cross-tee count. Do it only if a later pass has tri headroom. |
| H13 | Exit-sign scale, strobe lens height | **NOT FOUND** | Recorded only. |

New compare poses at h 1.51:
- **U27:** `"101.11,1.66,54.32,32.50,-0.24,70.40"`.
- **Photo 8:** (98.32, 1.57, 49.10), yaw 202.7, pitch −3.9, VFOV 43.1.
- Use them with `.agent/curry-r65/shot_eye.mjs --eye=`.

## 3. r6.6 task list (2 specialists in parallel)

**Rules:**
- Blender only via `flock /tmp/neu-blender.lock python3 -I`; work in scratch first (`.agent/curry-r66`, `.agent/ell-r66`).
- `SHOT_SLOTS=1`.
- No git writes; no new materials.
- Every changed value gets `# src: review-r6.5 H#`.
- Do not touch `l2_*` or lane A files.

### Curry (`zone_l1.py`, `walktest_r5.py`; notes `r6.6-notes.md`)

1. **H4 Ceilings.**
   - `LOBBY_CEIL = 2.97`. Rewrite its comment: the constant is Curry-only and no longer "= Ell tunnel ceiling".
   - `RED_CEIL = 3.09`. `EN_red_bulk` then becomes 0.12 tall by itself.
   - Everything topped at `LOBBY_CEIL` / `RED_CEIL` follows: the walls, `EN_east`, `EN_xr_wall` (both pieces), `EN_wall_w`, `EN_wall_n`, the T-bars, the LEDs, the downlights, `EN_bk_fascia` and the jamb boxes. Their colliders follow too.
   - **Liner opening** `OPEN_U`: its head follows `LOBBY_CEIL`, so the opening stays floor-to-ceiling, as in photos 4 and 8.
   - **`VS_band` (O-C1).** Glass top 3.0 against a 2.97 ceiling closes the old void. Change the red ribbon to `LOBBY_CEIL − 0.10 … LOBBY_CEIL`, which is the red line at the ceiling line seen in photo 4. **Delete** the white ribbon. The vestibule's own ceiling and screen stay as they are (H11 deferred).
2. **H3 / H8 Portal.**
   - `PORTAL_HEAD = 2.32`; `PORTAL_V0 = V_P − 0.58`.
   - The header box runs from `PORTAL_HEAD` up to `RED_CEIL`, because it sits in the red zone. Drop `EN_portal_wall_up` if it becomes empty. Header LEDs follow.
   - **Key panel:** it must stay below the header, top ≤ `PORTAL_HEAD − 0.05`. Today `EN_key_head` sits at y 2.40–2.46, which is above the new header. Rescale the bars into roughly 1.4 … 2.25. The panel runs `PORTAL_V0 + 0.04 … + 0.54`.
   - **Fire pull:** stays below the panel's north end at y 1.20–1.45, which is 1.05–1.30 above floor. The handle lands at 1.06–1.09 (R-h cue 7).
3. **H6 East jamb.**
   - New `JAMB_E_U = 5.57`. Decouple it from `PORTAL_U[1]`, which keeps meaning "Ell band 6.0".
   - `EN_portal_jamb` / `COL_EN_portal_jamb` run u 5.57 … 6.25. `EN_wall_n` keeps starting at 6.25.
   - Header and LEDs span 3.10 … 5.57.
4. **H7 Roundel.**
   - `EN_csc_disc`: radius 0.565, centre y 1.64.
   - `EN_csc` text and `EN_csc_sub` lines scale by 0.91 about the centre.
   - Centre v stays V+9.2.
5. **Tests.**
   - Portal passes at u **3.4 / 4.3 / 5.2** (5.6 is now inside the jamb).
   - New guard: the east jamb blocks (start u 5.2 at v 68.2, push +u, end u < 5.57).
   - West jamb guard unchanged.
6. **Acceptance.**
   - `walktest_r5` all pass.
   - Tris ≤ 51,000 (deleting the white ribbon should offset the header and jamb changes).
   - 21 materials.
   - Max v ≤ 68.5.
   - No `COL_` in u 3.10 … 5.57 × v `PORTAL_V0` … `V_P`.
   - Compares `r66cmp_c_u27_portal` and `r66cmp_c_p8_portal` at the §2 poses.

### Ell (`zone_tunnel.py`, `plan.json` `tunnel_r3.throat_r64`, walk tests; notes `r6.6-tunnel-notes.md`)

1. **H6 East nib.**
   - `THROAT_E = 5.57`.
   - New `throat_nibE`, u 5.57 … 6.0 (+0.10 to the wall), v VP+0.02 … d1. Its collider is `COL_TUN_throat_nibE`, u 5.57 … 6.15, v VP − 0.05 … d1.
   - North of d1 the east wall stays at u 6.0 (`nook_pierS`, store opening).
   - `throat_mat` / `throat_ceil` end at 5.57. Check that `BULK_U` 5.30 still sits west of 5.57.
   - The `plan.json` band (2.7–6.0) is **not** changed.
2. **H9 Door line.** `DOOR_V = (VP + 2.14, VP + 2.29)`. Everything keyed to d0 / d1 follows: mat, carpet, inserts, bulkhead, red beam, displays, LEDs, `nook_pierS` / `COL_TUN_nook_S`, which now start at d1. `STORE_OPEN` is unchanged. The east wall between d1 and the store opening is now about 1.11 m.
3. **H5 / H9 Pair.**
   - `DOOR_HEAD_Y = 2.18`.
   - Door posts: `door_postW` u 3.10 … 3.255, `door_postE` u 5.415 … 5.57. Hinge to hinge = 2.16.
   - `LEAF_L = 1.08`. Leaves are hinged at the inner post faces and stay flat (east #9 still rejected).
   - Leaf colliders thin, as now.
   - Clear lane between the leaf colliders ≥ **2.0** (the ≥ 2.6 rule is withdrawn: the measured pair is 2.16).
   - Closers follow the posts.
4. **Tests.**
   - `walktest_r3_int.py` / `walktest_tg.py`: the leaf guards follow `ZT`; the nib guard now covers both nibs (`throat_nibE` blocks, end u < 5.57).
   - **Seam probe u {3.4, 4.35, 5.2}**, v 67–72, in `routes_r3_int.py` / `walk_game_r3_int.mjs`. Must stay CLEAN: floor 0.150, R 0.05 push 0.
   - CROSS-SEAM routes: check that their u stays inside 3.4 … 5.2.
5. **Acceptance.**
   - `walktest_r3_int` and `walktest_tg` all pass.
   - 20 materials; tris within ±150 of 26,429.
   - **In-game:** whoever finishes second builds with both r6.6 GLBs and runs `walk_game_r3_int.mjs`. Pass = 14 / 17 with only the #44 set failing, CROSS-SEAM ×2 OK, SEAM PROBE CLEAN.
   - Compares `r66cmp_e_u27_throat` / `_portal` at the new U27 pose.

### Research (optional, one researcher; not blocking r6.6)

- **R-4:** re-scale photo 4 to h4 1.39 and list which Curry values it moves: outer doors, desk, `VEST_CEIL`, vestibule screen, `V_ENT`. Report only those that move by ≥ 0.15 m.
- **R-Ct:** tunnel ceiling height from photo 27 / U25 at h 1.51 (Ell CT, still 2.7).
- **One tape measurement from the user** would close h for good: tunnel door head, pair opening, or roundel Ø. Ask if the coordinator can.
