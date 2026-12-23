# Ell Hall r3, zone TUNNEL: specialist brief

Owner: tunnel specialist. Reviewer: Ell Hall lead. Read first:
- `r3-brief.md`: §3.1 positions, §4 levels, §5 Curry seam, §6 lane A, §10 common rules;
- `tunnel-research.md` §2, §6;
- `../curry-student-center/bookstore-research.md` §4.

## Owned files
- `assets/blender/interiors/ell-hall/zone_tunnel.py` (stub now);
- `research/interiors/ell-hall/tunnel-notes.md` (requests at the top);
- scratch `.agent/ell-hall-tunnel/`.

Nothing else. The Curry side (portal frame, entry lobby, BOOKSTORE Curry door) belongs to the Curry lead (r3-brief §5).

## What
The public NU tunnel corridor from Curry's CSC portal (seam = the portal frame's north face, `V_PORTAL` ≈ Curry v 66, r3-brief §5) north along Blackman's west face to the Ell
Ground junction (OSM Ell (4.12, 13.97) = Curry (3.28, 112.38)), ≈ 55 m. It includes:
- the held-open grey double doors just north of the portal (U27);
- the **bookstore glass face** on the east side with a shallow display (≤ 1.5 m deep) and an opaque backdrop at u ≈ 7.5;
- the west wall with the "EL → Ell Hall" panel, windows + radiators, the EXIT glazed double door (U25), the "Ell Hall" glazed
  exterior double door with transom letters and a grate mat (U24), white CMU + keypad door + stanchion + "← CSC" panel
  (U22, U23);
- the red "BLACKMAN AUDITORIUM ← →" end wall with the campus map and the oak door (U23). It is the Ground corridor's north
  wall facing the tunnel; **tunnel owns it**, ground owns the corridor east and west of it. Boundary: Ell u 2.7–7.1 ×
  v ≈ 12.5–20.9 is tunnel (the junction square); the west stair's foot opens off it on the Richards (west) side (stairs zone).

## Geometry (r3-brief §3.1)
- **Frame.**
  - South of Ell's south face (Curry v ≤ 105.45): the Curry plan frame, `G.cbox / cprism / cslab / cwalk / ccol / cstair`.
  - North of it, inside Ell: the Ell frame (`G.pbox …`).
  - The two must meet on Curry v 105.45 = Ell v 20.9 (selftest: 20.903–20.917; use one overlapping WALK across it).
- **Levels.**
  - Floor `LV['tunnel']` 0.15 (user-confirmed: Ell Ground = Curry).
  - Ceiling `LV['tunnel_ceiling']` 2.7.
  - Inside Ell: ≤ `LV['ground_ceiling_max']` 2.45.
- **Band.**
  - West inner face u 2.7, i.e. ≥ 0.4 m inside Blackman's west face u 2.30 → 2.05.
  - Store glass line u ≈ 6.0 (width 3.3 ± 0.5; refine with the U22/U27 tile and carpet-plank count and note it in your notes).
- **Positions along v (from the outside walk, as the user asked; `G.PLAN['tunnel_r3']`, read them from there):**
  - south end / portal `V_PORTAL` = `tunnel_r3.portal_v` 66 (range 64–68, conf L–M; keep it one constant: the Curry lead may
    move it);
  - window at the steel-stair foot v 71.8–72.9, then the red "EL → Ell Hall" panel + bin (U26) and the store's glass door
    opposite;
  - EXIT glazed double door v 77.4–78.9 (U25);
  - window v 88.4–92.5; fill the other west-wall bays with windows + radiators on the U24–U26 rhythm (tag them L);
  - "Ell Hall" glazed double door + sidelights v 94.0–97.4 (U24; conf S);
  - Ell's south face v 105.45, then white CMU, keypad door, stanchion, "← CSC" panel (U22/U23) to the end wall at the junction.
  - Window/door heads: tunnel-side sills ~0.9, heads ~2.2; doors 0.15–2.3 (outside the real openings are sunken; in the game
    the walk is at grade).
- **Seam.** `WALK_TUN_` starts at `V_PORTAL` − 0.05. No visible face at v ≤ `V_PORTAL` (Curry owns the frame and its entry lobby).
- **Colliders.** West wall (with gaps only where doors are registered, R3-D1/D2), store glass (full length; the glass door is
  closed, or open with a collider behind it at the display backdrop), the end wall, and the closed doors.

## Photos (reference only, `research/raw/interiors/ell-tunnel/user-2026-12-22/`)

| photo | view |
|---|---|
| U22 | north end looking south |
| U23 | north end looking north (end wall) |
| U24 | "Ell Hall" door, jerseys |
| U25 | EXIT door, mannequins |
| U26 | window + "EL →" + store glass door |
| U27 | Curry entry lobby → portal + BOOKSTORE |
| U33 | from the portal looking south |

Also: store video frames `research/raw/interiors/curry-student-center/bookstore-video-2026-12-22/` (display content only).

## Acceptance (lead → `review-tunnel.md`)
1. **Plan check.** A top-down shot (`--q=noglb`, pitch −90) shows the corridor on the Curry u 2.7–6.0 band from `V_PORTAL` to the
   junction, inside Blackman's west face, meeting the ground zone without a gap or overlap.
2. **Photo compares** at the U22, U23, U24, U25, U26 poses (solve each pose against the positions above and note it): corridor proportions, soffit
   steps / red beams, carpet pattern and glass-face rhythm match within about 10 % in image space. Compares go to `research/raw/…`.
3. **Walk test.** Curry corridor → portal → full tunnel → Ell Ground junction at y 0.15, with no drop at the seam (`V_PORTAL`)
   or at Curry v 105.45. Guards: the store glass blocks, the closed doors block, and the west wall blocks except at registered
   doors.
4. **No z-fighting** with Curry's portal frame or with lane A's Blackman / Ell faces (after #37–#39).
5. **Budget.**
   - ≤ 25k visible tris and ≤ 650 KB GLB share.
   - Materials only from `M`. New keys go through the lead: `tunnel_carpet`, `red_paint`, `blue_paint`, `teal_steel`,
     `cherry_slat` come in r3.
   - Repeats are joined into one mesh per run.
