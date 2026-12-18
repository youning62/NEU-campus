# Review: MATERIALS / LIGHTING / SIGNAGE (Ell Hall lead), r1, 2026-12-18 17:35

**Verdict: FIX** (palette and documentation are good; the 4 points below must be fixed)

Checked: `materials-notes.md` (palette table, correction method), `research/raw/interiors/ell-hall/compare-materials-1.png`,
`corW_d.png`, `foy_d.png`, and the lead's own photo003-viewpoint compare after a full build,
`research/raw/interiors/ell-hall/compare-lead-lobby-r1.png` (photo | hours 14 | hours 22).

Request 1 (interior light): **done by the lead in `src/world/interiors/ell-hall.js`**. It adds no scene lights, because a
PointLight/AmbientLight would be paid by every material in the whole game. Instead, every non-emissive interior material gets a warm
self-light (`emissive = colour × (1.0, 0.86, 0.68)`, metals × 0.5), with intensity `0.06 + 0.22 × night`. The interior now reads at
hours 22 (it was black before). Request 4 (foyer north-wall EXIT signs): **no**, there is no evidence. Leave them out.

Fix list:
1. **LIGHT_COMP**: with the new warm fill, the day render is warmed twice. Set `LIGHT_COMP = (1, 1, 1)`, re-render the photo003
   view (camera `plan.json → photo_viewpoints.photo003`; game "88.03,1.76,-8.34,206.6,-8.3,27.2") at hours 14 and 22, and
   re-tune. If the balance needs it, propose new factors for the fill (`0.06` day / `0.22` night / tint) in your notes. The lead
   owns the JS and applies them.
2. **Brass reads olive and dull**: the rendered kick plates are #674e1f against the photo's #bd9245 (lit) and #8e5d13 (shade), and they
   are the most eye-catching element of photo003. Lower the metalness (≈ 0.6) and/or raise the value/roughness so that the kick plates
   render ≥ #9a7330 at hours 14 in the photo003 view. Show crop values before → after.
3. **EXIT signs wash out to pale mint** (corridor shots: the face reads ≈ #8fe0b0, near-white). Lower the emissive so that the face
   renders saturated green (G ≫ R, B; e.g. ≈ #2fbf6f..#3ddc84, matching the DethWench crops you sampled), by day and at night.
4. **Floor marble at night**: with the fill, check that the floor does not read flat orange at hours 22 (it is the biggest surface).
   Use one crop value in the report. If it does, correct it with the fill tint (fix 1), not with the base colour.

Deliver: an updated `compare-materials-2.png` (raw dir; photo | day | night) and the crop table (before → after) in your notes.

Addendum (17:55, after lane A removed the exterior vestibule; shots WITH the exterior, `.agent/ell-hall-lead/int/front_in.png`):
5. **Lobby floor renders olive** with the exterior present (crop #787554 at hours 14, #4d3b1a at 22, looking north from v 7.5). Now that the shell
   shadows the lobby, the sky-only light turns the honey marble green-grey. Re-tune the floor/step colours and the fill (fix 1) against
   shots WITH the exterior (no `--q=noglb`); the target is the corrected photo hue (R/G ≥ 1.1).

6. **Carpet too dark** (foyer request 3): `carpet` renders #2a0f12 and the foyer floor reads as a hole. Lighten it to ≈ #7a3038
   (still inferred) and verify the rendered crop in the foyer `south` shot (with the exterior).
7. FYI (no change): the red object seen through the middle door glass in photo003 is not a legible EXIT sign. Signs stay green.

---
## r2 review (lead): **ACCEPT**
I applied R2-1 in `src/world/interiors/ell-hall.js` (day tint (1, .55, .25) → night (1, .95, 1.0), intensity 0.20 + 0.34·night,
metals at half strength). I rebuilt and re-shot WITH the exterior (`.agent/ell-hall-lead/int/m_*.png`). My crops reproduce your table:
lobby floor #92815d (R/G 1.13) at hours 14, #756237 at hours 22; foyer carpet #480e18 against a wall at #81614c (luminance 26 %:
it no longer reads as a hole, and it passes the foyer check).
1. LIGHT_COMP off: OK. 2. Brass kick plates ≥ #9a7330: OK (#b9823d). 3. EXIT signs saturated green (#40bb74 by day / #2ab268 at night): OK.
4/5. Floor hue R/G ≥ 1.1 with the exterior, warm honey-brown at night (not flat orange): OK. 6. Carpet lightened: OK.
Extra bronze change (metal 0.5): accepted. 15 materials, emissive only on downlight/sign_exit, GLB 734 KiB.
Known and accepted: plain colours without veining or spot-lit scallops; the game is darker overall than the graded NGN photo.
