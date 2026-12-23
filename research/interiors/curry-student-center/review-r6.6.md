# r6.6 lead review (2026-12-23)

Inputs:
- `r6.6-notes.md` (Curry);
- `../ell-hall/r6.6-tunnel-notes.md` (Ell);
- task list `review-r6.5.md` §3.

**Verdict:** Curry and Ell are both **ACCEPTED**. I applied one small lead fix to Curry myself (§2: the portal's lobby face is now white with a thin red rim). I re-exported Curry, and all checks pass again.

## 1. Checks (re-run by the lead on the shared files)

| check | result |
|---|---|
| Ell GLB md5 | `5a3ba744…` (as reported) |
| Curry GLB md5 | specialist `d4277e73…` → after the §2 fix **`9994ed5b…`** (scratch `.agent/lead-r66` = shared) |
| `walktest_r5.py` (Curry, shared `.blend` after the fix) | **85 / 85** (portal passes u 3.4 / 4.35 / 5.2; both jamb guards) |
| Curry tris / materials | 50,673 → **50,697** (+24, ≤ 51,000) / **21** |
| `walktest_r3_int.py` (Ell, shared) | **63 / 63** |
| `walktest_tg.py` (Ell, shared) | **32 / 32** |
| `build.mjs --out=.agent/lead-r66/dist` + `walk_game_r3_int.mjs` (both final GLBs) | **14 / 17**, only the #44 set fails. **CROSS-SEAM ×2 OK.** **SEAM PROBE CLEAN.** At R 0.35, u 3.4 and u 5.2 show clearance pushes from the jambs / leaf colliders (0.245 / 0.185); floor 0.150 throughout; R 0.05 push 0. |

All r6.6 task items were done as specified: H3, H4 (Curry-only `LOBBY_CEIL`, Ell CT 2.7 kept), H5, H6 (`JAMB_E_U` 5.57 / `throat_nibE`), H7, H8 and H9.

Accepted self-decisions and deviations:
- **Curry:** the jamb display bodies now rise to `RED_CEIL`, with colliders only up to `LOBBY_CEIL`.
- **Curry:** `EN_portal_wall_up` was dropped because it had become empty. Its white face is restored by §2.
- **Curry:** the key panel now spans y 1.47–2.27.
- **Curry:** the portal-pass u is 4.35, to match Ell's probe.
- **Ell:** the old "east wall u 6.0" guard was really hitting the leaf; it is replaced by the `throat_nibE` guard.
- **Open (L):** the Ell door posts (0.155 wide) have no collider. A player can graze them visually at d0 … d1. They are outside the clear lane, so this is not fixed now.

## 2. Thin red rim: ACCEPTED, applied by the lead

The question was whether to keep the full red lintel or use a thin red border with white wall above it.

**Evidence: photo 27 / U27.**
- On the lobby side the portal is a **white wall** that runs from the floor to the red ceiling. It has a thin red rim round the opening: about 15 px against an opening height of about 320 px, so roughly 0.1 m. The rim has white wall above it and on both sides.
- The red **inner** faces (west jamb with the wayfinding / key panel, east jamb) and the red soffit are deep red surfaces seen through the frame.
- After r6.6 the model showed a solid red block 0.77 m tall over the opening, plus a 0.68 m red east jamb face. Neither is in the photo.

**Evidence: photo 8 / `photo33.jpg`.** It looks south from the tunnel side. The lobby face cannot be seen in it, so it does not contradict photo 27. Nothing on the north (V_P) face changes.

**The fix** (`zone_l1.py`, `# src: review-r6.6 §2`):
- New `PORTAL_RIM = 0.12`.
- `EN_portal_jambW_face` (white) now covers u 2.70 … 3.10 − rim, y floor … `PORTAL_HEAD` + rim.
- New `EN_portal_face` (wall_paint, 2 boxes, v `PORTAL_V0` − 0.01 … `PORTAL_V0`):
  - u 2.70 … 6.25, y `PORTAL_HEAD` + rim … `RED_CEIL`;
  - u 5.57 + rim … 6.25, y floor … `PORTAL_HEAD` + rim.
- The red boxes behind stay as they are, so the rim plus the inner faces and soffit remain red.
- No `COL_` changes. +24 tris. No new materials.

**Result:** `r66cmp_lead_rim_u27.jpg` (git-ignored, in `research/raw/interiors/curry-student-center/user-2026-12-22/`) shows photo 27 next to the game at the U27 pose. It now reads as in the photo: a white wall, a thin red rim, and red inside the opening.

## 3. Commit list (r6.6)

**Curry:**
- `assets/blender/interiors/curry-student-center/zone_l1.py` (includes the §2 lead fix)
- `assets/blender/interiors/curry-student-center.blend`
- `assets/glb/interiors/curry-student-center.glb`
- `src/world/interiors/_glb/curry-student-center.glb.js`
- `research/interiors/curry-student-center/tools/walktest_r5.py`
- `research/interiors/curry-student-center/r6.6-notes.md`

**Ell:**
- `assets/blender/interiors/ell-hall/zone_tunnel.py`
- `assets/blender/interiors/ell-hall.blend`
- `assets/glb/interiors/ell-hall.glb`
- `src/world/interiors/_glb/ell-hall.glb.js`
- `research/interiors/ell-hall/plan.json`
- `research/interiors/ell-hall/tools/{walktest_r3_int.py, walktest_tg.py, routes_r3_int.py, walk_game_r3_int.mjs}`
- `research/interiors/ell-hall/r6.6-tunnel-notes.md`

**Lead:** `research/interiors/curry-student-center/review-r6.6.md`

**Never commit:**
- `l2_quad.py`, `l2_shell.py`, `l2-notes.md` (untracked; Curry L2 is paused);
- `*.blend1`;
- `.agent/**`;
- `research/raw/**`.

## 4. Still open

The r6.7 candidates are not blocking:
- R-4: rescale photo 4 to h4 1.39 (vestibule, `VEST_CEIL`, outer doors);
- R-Ct: the tunnel ceiling height;
- one tape measurement from the user to close h;
- the T-bar grid orientation (L);
- colliders for the Ell door posts (L);
- whether the rim also runs on the Ell (north) face. Not observed, so it stays red.
