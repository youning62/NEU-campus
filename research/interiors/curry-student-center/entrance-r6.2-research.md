# Curry L1 r6.2: red-canopy entrance re-measurement (`V_ENT`, lobby east side, `v_P`)

Lane B researcher, 2026-12-22. This answers open points O1 and O2 in `review-r6.1-result.md`. No model or JS file was changed.

Frame: plan (u, v) from `georef.py`: u runs ENE, v runs NNW, and `W(u, v)` gives world coordinates. In this note, **V** means `V_ENT`, the inner face of the vestibule's beige-brick south wall (the wall with the plaque).

Reference images are in `research/raw/interiors/curry-student-center/entrance-r6.2/` (git-ignored):
- `sv_*.jpg`: Street View crops;
- `p4_measure.jpg` and `p8_measure.jpg`: the measured points and the vanishing lines.

## 0. Results

| item | now (r6.1) | **recommended** | error (1σ) | main sources |
|---|---|---|---|---|
| `V_ENT`: inner face of the brick south wall | 57.9 | **57.40**: the brick face sits on the north face of the party liner (VLIN 57.33 + 0.075) | ±0.5 (measured range 56.7–57.6) | SV joint and piers (§2), OSM joint vertex, photo 4 (§3) |
| Outer door group (west face, jamb to jamb) | V … V+3.1 | **V+0.97 … V+4.27** = 58.4–61.7. The sliding opening is V+1.94 … V+3.36. | ±0.3 relative to V | photo 4 + SV leaf fractions |
| Piers of the canopy box | — | S pier 57.4–58.4 (its south edge = the Curry/Blackman joint); N pier 61.7–≈62.5 | ±0.4 | SV h65/h75/h24 |
| Inner screen | (5.8, V) → (2.7, V+3.1), one diagonal | SE pier (7.15, V)<br>fixed ELEVATORS leaf along u ≈ 7.0, v V+0.3 … V+1.70<br>4-leaf sliding unit (7.02, V+1.70) → (4.71, V+4.19)<br>fixed glass to (3.5, V+4.55), then NW pier | depth (u) ±0.5, v ±0.2 | photo 4 floor contacts (§3.3); cross-checked in photo 8 |
| Plaque | centre u 4.6 | centre **u 4.95** (4.56–5.33), y 1.3–2.6 above the floor | ±0.4 | photo 4 |
| **Lobby east side** | white wall at u 9.5, v V … 66 (no source) | **No wall at u 9.5.** Floor continues to at least **u 10.3**. Campus Crossroads **info desk**: front u 8.9–10.0, v ≥ V+5.1. **Purple Crossroads wall** faces −u at u **11.5 ± 1.5**, v ≳ V+5.6. Between v ≈ V+1 and V+5 the view stays **open eastward** past u ≈ 11; where it ends is NOT FOUND. | see §4 | photo 4 (§4) |
| `v_P`: north face of the CSC portal frame | 66.0 | **68.5** (south face 67.4, frame ≈ 1.1 deep) | ±1.3 absolute; v_P − V_ENT = **11.1 ± 1.0** | photo 8 + photo 4 (§5) |

**v_P must move. Flag for the Ell lead:** the portal sits ≈ 2.5 m further north than r6.1 has it (66.0). Ell's `WALK_TUN_` currently starts at **65.95**. It should start at v_P − 0.05 ≈ **68.45**, or the Ell lead confirms a different seam. The change is about 2σ, so it is outside the lead's "66 ± 1.5" band. Section 5.4 lists everything that moves with it.

## 1. Sources

| id | source | used for |
|---|---|---|
| P4 | User photo 4, `user-2026-12-22/photo4.jpg`, 2000 × 1125, no EXIF | vestibule geometry, deep view east, camera pose |
| P8 | User photo 8, `photo8-tunnel-portal.jpg` (= Ell U33) | lobby length, portal position |
| P27, P26 | Ell `research/raw/interiors/ell-tunnel/user-2026-12-22/photo27.jpg` and `photo26.jpg` | portal frame proportions; BOOKSTORE door; check only |
| SV | Google Street View metadata + Static API, trekker 2024-09. Panos AaDcbz (−8.20, 60.12), 6yKnWO (−10.06, 50.29), yLthAM (−7.28, 70.00), with positions from `ell-hall/sv-r3/panos.json`; the v positions are calibrated on Ell's SW corner (+0.36 m). New crops: h65/h75/h55 fov 40, h66 fov 20 (AaDcbz); h24/h40 (6yKnWO); h100/h112 (yLthAM). | canopy box, piers, door group, Curry/Blackman joint |
| SV-in | Metadata scan of 196 points on a 4 m grid over u −6…50, v 2…70 | The only indoor pano is Threshold 360 CAoSHENJQU at (20.27, 49.71), already known to be outdoor-only (bookstore-research SV-T). **There is no indoor Street View of the lobby.** |
| OSM | Overpass, live 2026-12-22: Curry w88150271, Blackman w88153153, entrance n2297137065, tunnel ways w385064992/3, POIs | joint vertex (2.31, 57.38); entrance vertex (2.30, 58.72); indoor path; bookstore node (15.50, 67.38) |
| PCA | `plan_l1_r5.json` (trace + fit; the image itself is not in this container) | diamond px (0–100, 983–1087) → u 0.09–4.81, v 52.42–56.96 |
| QP | `trace.py` CTRL, Indoor Quad packet p8 | fit control "canopy double door" = (2.3, 52.0) |

## 2. Exterior: Street View + OSM

### 2.1 Canopy box and joint

I intersected bearings measured in the fov 40 crops (f = 879 px) from 2 or 3 panos:

| feature | pano pair | (u, v) |
|---|---|---|
| Curry/Blackman joint (a vertical brick seam; Blackman's lower parapet stops there) | Aa–6y / Aa–yL / 6y–yL | (0.85, 57.22) / (2.66, 56.65) / (1.79, 57.82) |
| SW (south) pier, outer edge | Aa–6y | (0.71, 57.25) |
| NW pier, outer edge | Aa–yL | (2.31, 61.72) |

- **The south edge of the box coincides with the joint** in every view:
  - AaDcbz h75 x 388–390;
  - 6yKnWO h24 x 395;
  - yLthAM h100 x 558, where the canopy runs just past the joint.
- Joint, mean of the 3 intersections: **v 57.2 ± 0.6**. OSM has the shared Curry/Blackman vertex at **(2.31, 57.38)**.
- The u of the face is poorly fixed by these rays (0.7–2.7). Neither 6yKnWO h24 nor yLthAM h100 shows a side face on the box, so it projects by less than ≈ 0.3 m. I take the door face at **u 2.3** (OSM and the exterior west face).

### 2.2 Door group from AaDcbz h66 fov 20 (f = 1815)

These are angles from the face normal, positive toward −v:

| edge | angle |
|---|---|
| north jamb | −4.57° |
| left sidelite / sliding boundary | +0.42° |
| sliding / right sidelite boundary | +8.14° |
| south jamb | +13.28° |

- In fractions of the jamb-to-jamb width: left sidelite 27.6 %, sliding opening 43.0 %, right sidelite 29.4 %.
- At a face distance of 10.5 m the width is **3.3 m**, so the sliding opening is 1.42 m.
- The south pier is 0.83 ± 0.1 m wide at the face (h65: 0.79 m; h75: 0.87 m).
- With the raw pano position, the jambs fall at v 57.6–57.8 and 60.9–61.0 (this is the old "57.9–61.0").
- Anchoring on the joint instead (joint + pier) gives south jamb 58.2, north jamb 61.5.
- The difference, ≈ 0.6 m, is the pano-position error; the Ell sv-r3 doc gives ±0.6.

### 2.3 OSM

- The entrance node n2297137065 is at **(2.30, 58.72)**, inside the door group 58.4–61.7 that I recommend.
- The indoor path w385064993/2 runs (2.30, 58.72) → (3.45, 58.74) → (3.46, 51.92).
- So the mapper routes the entrance east and then south into Curry. This is only a weak hint.
- OSM also has the bookstore node at (15.50, 67.38): the store lies NE of the lobby.

## 3. Photo 4: camera solve

### 3.1 Intrinsics and horizon

**+u vanishing point: (976, 516).**
- It is the intersection of the brick wall's floor line, (1430, 740)–(1740, 893), and its ceiling line, (1440, 250)–(1780, 55).
- The brick south wall runs along u, so the camera looks along +u.
- The optical axis (x 1000) is 1.5° to the right, toward −v.
- The camera is pitched up 2.9° (the horizon is 46 px above centre).

**Focal length f = 920 ± 40 px**, so HFOV ≈ 95°. This is not the 1× lens (f ≈ 1430). Three independent estimates:
1. **Vertical vanishing point.** I fitted edge lines to the door-frame verticals. Right frame: dx/dy −0.048 at x 1808. Left frame: +0.025 at x 628. Inner leaf: +0.017 at x 773. The vertical VP is ≈ (1030, 16 600), and f² = (distance to the vertical VP) × (distance to the horizon) gives f ≈ 865–905.
2. **Cross-check with photo 8.** The sliding unit's u-extent is lateral in photo 8 (2.37–2.39 m, independent of f8) and depth in photo 4 (2.30 m × f4/900), so f4 ≈ 930.
3. **Screen angle.** A 45° "diamond" screen would mean f ≈ 950.

**Eye height h = 1.45 ± 0.08 m:**
- The inner sliding leaf is 462 px tall over a floor contact at y 830, so leaf = 1.471 h. A standard 7′0″ (2.13 m) leaf gives h = 1.45.
- The woman at the desk has her head on the horizon, so she is ≈ h tall.
- The man is 1.228 h, i.e. 1.78 m.

Formulas for floor points: depth Z = f·h/(y − 516); lateral X = (x − 976)·h/(y − 516), positive to the right, i.e. toward −v. Lateral values do not depend on f.

### 3.2 Camera position (answers O2)

- **The brick wall is 2.94 m to the right** of the camera. Its floor line gives X/h = 2.03. The ceiling line gives (H − h) = X/1.708, so the vestibule ceiling is H ≈ 3.15.
- **Outer door line.** The leading edges of the open sliding leaves are at x 628 and 1809, i.e. X/Z −0.38 and +0.91. Together they span 1.42 m (SV), so the door line is **Z = 1.11 m ahead of the camera**.
  - Cross-check: the outer leaf's caution decal is 135 px; the inner leaf's decal of the same type is 38 px at a known 4.3 m. This puts the outer leaf at ≈ 1.2 m.
- With the SV fractions, the jambs are at X = +1.97 (south) and −1.33 (north). So **the brick wall is 0.97 ± 0.25 m south of the south jamb.**
  - The vestibule is wider than the door group. It extends behind the 0.83 m south pier.
  - So the brick face lies at the joint, within ±0.35 m.
- **The camera stands under the canopy, outside the door line:**

  | | value |
  |---|---|
  | plan | (**1.19 ± 0.3, V + 2.94 ± 0.16**); with V 57.4 → (1.19, 60.34) |
  | world | (99.94, 59.76) |
  | eye height | y = L1 0.15 + 1.45 = **1.60** |
  | yaw (`georef.door_world` convention) | **−1.105 rad** (pure +u = −1.079) |
  | pitch | +2.9° |
  | HFOV / VFOV | ≈ 95° / ≈ 63° |

  - For compares, this pose needs lane A's outer glass to be see-through.
  - If the shot tool cannot stand outside, use u ≈ 2.0 with the same yaw and HFOV. You lose the outer frames at the edges, but the rest of the composition holds.

### 3.3 Vestibule points (f 920, h 1.45, door face u 2.3, u_c = 1.19)

| point | image px | Z, X | plan (u, v) |
|---|---|---|---|
| SE pier at the brick corner | (1430, 740) | 5.96, 2.94 | (7.15, V) |
| ELEVATORS fixed leaf / sliding unit, E end | (1172, 745) | 5.83, 1.24 | (7.02, V+1.70) |
| sliding unit, W end (left fixed leaf) | (650, 895) | 3.52, −1.25 | (4.71, V+4.19) |
| N fixed glass | (590, 945) / (340, 1090) | 3.11, −1.30 / 2.32, −1.61 | (4.30, V+4.24) / (3.52, V+4.55) |
| plaque | x 1630–1780 on the wall | — | u 4.56–5.33, y 1.3–2.6 |
| downlights | (1462, 78) / (1350, 185) / (1045, 105) | — | Z 3.4/4.5/3.6, X 1.9/1.9/0.3 |

- The ELEVATORS leaf has a floor line at constant y (≈ 738–745), so it is **frontal**, i.e. it runs along v. The sliding unit (2 fixed + 2 sliding leaves, 3.4 m) is angled ≈ 47° to u.
- The ELEVATORS sign reads "ELEVATORS / Student Center → / Ell Building & Blackman Auditorium ←". So Curry is to the right (S/E), and the tunnel is to the left (N).
- The r6.1 screen, (5.8, V) → (2.7, V+3.1), is ≈ 1.2 m too far west, and it lacks the frontal SE leaf. Depth error is ±0.5.

## 4. Lobby east side (answers O1)

These are the floor contacts seen through the sliding leaves, same solve as §3:

| object | px | plan |
|---|---|---|
| Info desk, front base (it recedes to the right; the front is angled or curved) | (650, 690) / (690, 685) / (745, 668) | (8.86, V+5.66) / (9.09, V+5.39) / (9.97, V+5.14) |
| Woman at the desk, feet | (788, 683) | (9.18, V+4.57) |
| Man, feet | (858, 662) | (**10.33**, V+4.11) |

Depth error ±0.7 m (f·h ±7 %, u_c ±0.3); lateral error ±0.3.

- **Purple "Campus Crossroads" wall:**
  - The lettering baseline and the panel's top edge are flat. A u-parallel edge there would slope by ≈ 40 px. So the wall **faces −u (west)**.
  - Its base is hidden by the desk.
  - Its depth comes from two things: the desk plus a staff zone in front (≥ 1.5 m), and its top edge at y 397, which is 2.7–3.0 m high at Z 9.5–11.7.
  - Result: **u ≈ 11.5 ± 1.5**.
  - The visible part is v ≈ V+5.6 … V+6.8 (ray X/Z −0.37…−0.25). The left (north) part is hidden by the outer jamb. **Its north end is NOT FOUND.**
- **Open to the east between v ≈ V+1 and V+5.** Behind the man there are orange, red and pink-lit walls and a purple "N" column at ray X/Z ≈ 0, i.e. v ≈ V+2.9 at any depth. These are farther than 12 m, so **u > ≈13**. The far end is **NOT FOUND**.
- **Behind the ELEVATORS leaf** (rays X/Z 0.22–0.44):
  - a white wall face with a framed notice and a blue-lit appliance, depth not measurable;
  - left of it (X/Z 0.11–0.22), a **long corridor** with a red ceiling band and lit display shelving. At u 15 it lies at v ≈ V−0.1 … V+1.4, i.e. along the party wall, which agrees with the liner opening u 6.0–9.5. Its length is NOT FOUND.
- **The r6 Crossroads is in the wrong place.** r6 has it on the corridor's north wall (u 17.5–20.4, facing −v). Photo 4 puts the desk ≈ 8 m from the camera on the **left (+v)** side, with the purple wall **facing west**. A wall on the corridor's north face would appear on the right and facing sideways.
  - This holds for any V_ENT: the u values do not depend on V.
  - It also holds even with a 1× lens, which would put the desk at u ≈ 13.
  - The r5 photos 08/09 of an info desk are not in this container, so I could not check whether that is the same desk seen from the corridor (open question).
- **Recommendation:**
  - Remove `EN_wall_e` and `COL_EN_wall_e` at u 9.5.
  - Extend the lobby floor and `WALK_lobby` east to at least u 10.3 (measured).
  - Put the Crossroads desk at front u ≈ 9.0, from v ≈ V+5.1 north (north end NOT FOUND, ≤ v_P), with the purple Crossroads wall behind it at u ≈ 11.5 facing −u.
  - For v ≈ V+1 … V+5, keep the space visually open to u ≥ 13. Closing it beyond is a lead decision because it is not measured: for example, a dark or backdrop card.
  - The north wall with the BOOKSTORE door stays at v_P (§5).
- **Photo 8 check (left background):**
  - The white wall with the blue bottle filler faces +v. Its base is at y ≈ 600 → Z 15.1 → **v ≈ V − 1.6 ± 1.2, u 7.8–9.0**. The black bin is at ≈ (7.3, V+1.1).
  - So past the SE pier the lobby opens **south** through the liner opening; the filler is not on a stub at v = V.
  - r6.1 has the filler at u 6.0–6.6, v V.

## 5. Photo 8: portal and v_P

### 5.1 Solve

| quantity | value | how |
|---|---|---|
| −v vanishing point | **(815, 470)** | floor line of the right wall (1260, 750)–(1720, 1040); top line (1250, 235)–(1430, 128) |
| lens | 1× | the leaf-height and Δv ratio methods below both give f8 ≈ 1400–1430 (HFOV ≈ 70°) |
| eye height h8 | **1.36 ± 0.06** | the sliding unit's lateral extent in photo 8 (2.37 m at h8 1.37) must equal its depth extent in photo 4 (2.31 m) |
| ceiling | 2.56 | right wall: X/h = 1.588 → wall 2.16 m to the right; top line gives H |
| LED bulkhead | 2.64 | at Z 4.9 |
| camera | u ≈ 5.1 ± 0.3 | sliding-unit ends (5.31 / 5.37); the west-wall offset gives 4.9 if that wall is at u 2.7 |

Camera v, by three methods:

| method | v8 − V |
|---|---|
| (a) Δv ratio: the photo-4 lateral Δv between the unit's ends (2.47 m) against the floor y of those ends in photo 8 (638 / 685) | 13.0 |
| (b) leaf height: 276 px for 2.13 m at f 1430 → 11.0 m to the unit's middle (V+2.94) | 13.9 |
| (c) brick base through the glass at y 608: Z = 1430·1.36/138 | 14.1 |

**v8 = V + 13.3 ± 0.9.** The r6 review's "10–11 m to the doors" agrees with (b). The step "portal 5–7 m north of the doors" contradicts it.

### 5.2 Positions along the right (west) wall, at Z = 1430·2.16/(x − 815)

| x | object | Z | v |
|---|---|---|---|
| 1745 | the TU-key jamb face ends; the CSC red wall starts | 3.32 | **portal S face ≈ V+10.0** |
| 1440 | red/white boundary, directly under the LED bulkhead's end (so the bulkhead is a lobby ceiling feature, not the portal head) | 4.94 | V+8.4 |
| 1365 / 1235 | painting | 5.6 / 7.35 | V+7.7 … V+5.95 |
| 1230 / 1150 | NW stone pier | 7.45 / 9.2 | V+5.85 … V+4.1; agrees with photo 4's N glass/pier at V+4.2…4.6 |

**Left jamb:**
- At Z 3.32, its far edge (x 425) gives X = −0.905, i.e. **u 6.0**. This matches Ell's band, u 2.7–6.0.
- Its near edge (x 230) is at Z 2.21. So the frame is ≈ 1.1 deep (r6.1: 1.2).
- **Portal N face v_P = V + 11.1.**

### 5.3 Absolute values (V = 57.4)

| element | v |
|---|---|
| NW pier | ≈ 61.5–63.2 |
| white wall with the painting | 63.2–65.8; painting ≈ 63.4–65.1 |
| red CSC wall | 65.8–67.4 |
| **portal frame** | **67.4–68.5** |

Compare r6.1: white 61–63, red 63–66, painting 61.3–62.8, portal 64.8–66.0.

Errors: v_P − V = 11.1 ± 1.0; v_P absolute ± 1.3 (it includes V ± 0.5). Measured range ≈ 67.2–69.8. Every value in that range lies outside r6.1's 66 ± 1.5 except its very bottom. **I recommend v_P = 68.5.**

Ell's openings are consistent with this: the steel-stair window is at 71.8–72.9, which is 3.3 m north of the frame (U26: "just north of the portal").

### 5.4 What moves with v_P

| item | change |
|---|---|
| `V_P` | 66.0 → 68.5; with V 57.4, `V_P − V_ENT` = 11.1 |
| `PORTAL_V0` | V_P − 1.1 |
| `WALK_lobby` | must reach 68.5 |
| Ell `WALK_TUN_` | starts at **68.45** (was 65.95): **tell the Ell lead** (seam, r3-brief §5; `tunnel_r3.portal_v`) |
| lane A request #42/#43, party-wall/Blackman base exclusion | v 57.4 → 66 becomes **57.4 → 68.5** |
| west-wall red/white split, painting, CSC roundel | shift with §5.3 |

## 6. The PCA "diamond" (v 52.4–57.0)

The diamond cannot outweigh the three independent sources (SV, OSM and photo 4), which agree that the vestibule spans V = 57.4 to ≈ 61.9:
- **No nearby control point.** The r5 PCA fit has no control point north of v 41.4; the north band is extrapolated.
- **The north-band checks are off.** They show u errors of ≈ 2.2 m: the diamond's outer glass is at u 0.09 against the façade at 2.3, and the NW court door is at 9.21 against 7.0. That fits a rotation error of ≈ 2.3°. But a rotation error barely moves v there.
- **A scale error is ruled out.** A 5 m v shift would need a ≈ 9 % scale error, which the 0.3–0.6 m residuals over 41 m rule out.
- **The diamond is incomplete.** Its north edge is the image's cut edge (v 56.96).
- **The QP fit is circular here.** QP's `CTRL` uses lane A's canopy door (2.3, 52.0) as a control point, so QP positions near the canopy assume the old door.
- **Open question.** What the diamond is (a design-stage layout, or a different element) is NOT FOUND. The image is not in this container.

## 7. Constants (for the lead; I made no edits)

| constant | change |
|---|---|
| `V_ENT` | 57.9 → **57.40**. The "south mass + stub" (liner → V_ENT) disappears: the brick and plaque go on the liner's north face. |
| Outer doors | V+0.97 … V+4.27 (was V … V+3.1) |
| `SCREEN` | as in §3.3 (an IF-1 shape change) |
| plaque | u 4.95 |
| `LOBBY_U1` and the u 9.5 wall | replaced as in §4 |
| `V_P` | **68.5**: tell Ell |
| photo-4 shot pose | §3.2 |
| photo-8 shot pose | plan (5.1, V+13.3) = (5.1, 70.7), world (98.49, 48.78), eye y 1.51, yaw −2.779 (−v turned 7.4° toward −u), HFOV 70°. This pose is inside Ell's tunnel. |

## 8. NOT FOUND / open

- North end of the Crossroads desk and wall.
- The east end of the open view at v V+1 … V+5.
- The depth of the white wall behind the ELEVATORS leaf.
- Whether the r5 photos 08/09 desk is the same desk.
- What the PCA diamond is.
- The portal opening width: photo 27's frontal frame reads ≈ 1.07 × the head height, i.e. ≈ 2.6–2.8 m. Photo 8 gives 3.1 m if the jamb face is in the CSC wall plane. Keep u 2.7–6.0 (Ell) until measured.
