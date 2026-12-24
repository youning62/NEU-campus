# Marino Recreation Center — spec (`marino-center`, westvillage)

OSM `w29871354` (only id replaced). 369 Huntington Ave, SW corner at Gainsborough St, 1996. Module:
`src/world/b/westvillage/marino-center.js`. Frame used below: **u** along facade 0 (Huntington) from its west end
A0 = (-95.0,-24.4), **w** inward (NW). P(u,w) = A0 + T·u − N·w, T = (0.895,-0.446), N = (0.446,0.895).

## Massing (BPDA BOS-VNI5T-D8O6L-1GAK0, `bpda.png`)
- Podium / wing / corner block: roof 14.0 m, parapet to 14.5 m (BPDA 14.5, 1223 m²).
- Gym barrel vault over u 5→facade 1, w 6.6→facade 2. The vault axis runs perpendicular to Huntington, so the arch
  ends face facade 0 (set back 6.6 m, glazed clerestory) and facade 2 (stone gable). Springing 17.2 m, crest 19.0 m
  (BPDA 17.1–17.5 at the edges, 19.0 in the middle). Dark standing-seam roof `#464b4d`.
- Sloped skylight u −13.4…4.4, w 26.3–29.3, 14.6 → 16.7 m (BPDA 15–16.7).
- Rooftop units on the wing (Esri/BPDA, up to 17.7 m), see the module list `[u,w,lenU,lenW,h]`.

## Materials (sampled)
Ashlar precast warm buff/cream `#d6c8ad` (neutral #cac4b8, warm sun #d7be9c), 0.6 × 1.2 m courses; rock-faced base courses
`#c3b49d` to 4.0–4.6 m; light copings/columns `#ddd3c1`; dark teal-green glass (private material `#22383a`, day emissive 0.06; Gainsborough storefront glass `#1b2426` via vertex colours) with 5 cm silver-grey mullions `#9aa0a3`; dark steel (canopy, louvres, fins) `#2f363b`; granite `#8f8c86`;
white roof `#d4d5d1`.

## Facades
| facade | edge | content |
|---|---|---|
| 0 Huntington | 42.6 m, az 153 | u 0–4.6 corner glass; u 4.6–8.3 main entrance (recess 1.4, steel louvre canopy 4.3 m wide × 2.8 m, sign "MARINO RECREATION CENTER", house no. 369); u 8.3–10.4 stone pier (rock-face to 4.6 m); u 10.4–40.0 colonnade: storefront 0–4.6 m (module 1.31, transom 3.45) + curtain 4.6–14.0 m (8 rows), **6 round columns** r 0.34 at u 10.9 + 5.24k, 1.3 m in front, glass canopy at 13.65 m (2.5 m deep), dark fins between bays; u 40–42.6 stone end block. Above: gym arch clerestory. |
| 5 corner (curve) | 9 OSM segments | curtain 4.6–14.0 m, 1.5 m modules; ground floor storefront recessed 1.6 m; 5 round columns (r 0.26) set 0.65 m behind the glass line under the dark fascia band; dark fascia 4.3–4.6; buff top band 14.0–14.6; letters "NORTHEASTERN UNIVERSITY" (≈0.8 m caps, y 12.6–13.6) and "MARINO CENTER" below, white serif. |
| 4 Gainsborough sign wall | 18.55 m, az 266 | u 0–1 pylon to 17.15 m; u 1–3.6 full-height glass slot; u 3.6–17.95 blank ashlar wall, rock base 4.0 m, sign "ROGER M. AND MICHELLE S. MARINO" / "RECREATION CENTER" (dark bronze serif, caps 0.53 m, line 1 ≈10.4 m wide, caps at 5.1–5.6 and 4.45–5.0 m); u 17.95–18.55 dark glass slit. Short NNW edge E7 (3.45 m) = glass slot. |
| 3 Gainsborough wing | 21.8 + 8.5 m, az 242 | 3 storeys (5.0/4.5/4.5, recounted). Each upper floor has 3 continuous ribbon runs along the combined 30.3 m facade (s 0.6–9.85, 10.45–19.7, 20.3–29.7), recessed 0.4 m, with slim 5 cm mullions about every 1.5 m, at 8.0–9.3 and 12.2–13.4 m. Ground floor: full-height dark storefront glass 0–3.7 m recessed 0.6 m behind 0.8 m square precast piers (glass s 0.5–7.1, 7.9–14.5, 15.3–21.8, 22.6–29.8), with a plain sign/awning band from 3.7 to 5.0 m. |
| 2 rear | 53.2 m, az 332 | gym part (36.9 m) to 17.2 m + stone gable: base windows 1.1 m every 3.6 m at 1.5–2.6 m, clerestory band 13.95–16.05 m (1.5 m bays); wing part 14.0 m with base windows. |
| 1 east | 54.4 m, az 62 | gym side wall to 17.2 m, rock base, no openings (no usable reference: service yard, trees). |

## Shop-block alignment (`marino-huntington-shops`)
Awnings / storefront signs are NOT modelled here. Sign band free areas (y 3.6–4.6 m):
- Facade 0 colonnade storefront u 10.4–40.0 (5 bays between columns at u 10.9+5.24k; Anna's Taqueria etc.), glass plane w = 0, columns 1.3 m in front.
- Corner/Tatte: recessed storefront (1.2 m behind the curve line) from P(-119,-25.6) along the curve to facade 0 u 4.6; fascia 4.3–4.6 m.
- Facade 3 (Wollaston's): measure s along E5 from (-131.6,-72.5); E6 continues from s 21.8 to (-117.3,-45.8). Storefront glass at s 0.5–7.1, 7.9–14.5, 15.3–21.8 and 22.6–29.8 (0–3.7 m, recessed 0.6 m). The plain band for awnings/signs is 3.7–5.0 m.

## Forecourt (added on region-lead request)
A low curved granite wall (0.95 m + cap, 0.45 m thick) runs parallel to the glass curve about 7 m out, from the curve vertices 2–7 offset outward. Carved dark serif letters on its street face read "NORTHEASTERN" / "UNIVERSITY". In front of it is a 1.7 m planting bed with a 0.35 m granite curb. Colliders cover the wall and the curb.

## Sources
Mapillary (CC-BY-SA 4.0): 2345386932881120 / 2073486616648182 (f0, frontal 35 m, rectified), 29085997207737306 /
1188382810307830 (f0 close), 1778945129883495 / 1504006144922560 / 2415766989239422 (corner), 4750024205287145 (f4,
rectified), 1663060901927913 (f3, rectified — quad off, heights by proportion), 1114411698086787, 152844763484147 (rear).
Commons refs/: 00 entrance (Piotrus, CC BY-SA 2.5), 01 aerial view from SW (A. Szeremeta, CC BY-SA 4.0 — primary
for massing/letters), 02 Huntington colonnade (Beyond My Ken, GFDL). BPDA model + 2023 ortho (`aerial.jpg`), Esri
(`aerial_esri.jpg`, reference only).

## Open / unverified
Facade 1 and most of facade 2 have no close reference; arch-band glazing pattern and the corner lettering text
("MARINO CENTER" second line) read from distant photos.

## Facade campaign, Blender geometry (2026-12-23)
Source of truth is now `assets/blender/westvillage/marino-center.blend`, rebuilt by the re-runnable
`research/buildings/marino-center/facades.py` (helpers in `bkit.py`), exported to `assets/glb/westvillage/marino-center.glb`.
The JS module keeps colliders, label and teleport unchanged (same plan). Only the sign decals (`mr-signs`: corner
lettering, canopy, sign wall, forecourt wall) were kept from the JS import; everything else is modelled geometry.

### Measurements used (spec above; re-checked on f0_1, f0_2, f5_0/f5_1, f4_0, f3_0, 2026-11)
| element | value |
|---|---|
| ashlar | buff precast, 0.6 m courses modelled as 20 mm joints recessed 15 mm (geometry) |
| rock-faced base | 0.5 m courses, 0.07 m proud, 30 mm deep joints, sloped wash at the top; to 4.0 m (gym, sign wall, end block), 4.6 m (pier), 0.6 m (Gainsborough piers) |
| parapet / coping | to 14.5 m, light precast coping 0.12 m, projects 0.06 m |
| curved corner | curtain 4.6–14.0 m, 8 rows (1.175 m), modules ≤1.5 m, glass 0.10 m behind dark mullion caps (0.06 wide, 0.07 proud), heavy sill/head transoms; **slim dark cap 14.0–14.35 m** (f5_1: no buff band over the corner glass); storefront recessed 1.6 m (transom 3.45), dark fascia 4.3–4.62 + soffit, 5 round columns r 0.26 at 0.65 m behind the glass line, granite base |
| entrance u 4.6–8.3 | doors recessed 1.4 m (transom 2.4), dark canopy box 4.3–8.6 × 2.8 m, 7 louvre blades, 3 downlights, push bars |
| stone pier u 8.3–10.4 | 0.45 m proud, rock face to 4.6, ashlar to 14.8, cap |
| colonnade u 10.4–40.0 | storefront (module 1.31, transom 3.45) + curtain 4.6–14.0 (8 rows); 6 round columns r 0.34 at u 10.9 + 5.24k, 1.3 m out, base r 0.42 × 0.15, capital r 0.40 13.3–13.5, tan precast (f0_2); 5 dark fins; glass canopy at 13.65 m, 2.5 m deep, beams every 2.62 m, front edge beam |
| Gainsborough wing | storefronts 0–3.7 m recessed 0.6 m, mullions ~1.65 m, transom 2.875; ribbon runs at 8.0–9.3 and 12.2–13.4 m recessed 0.4 m, mullions ~1.5 m, sills 0.05 proud; 3 runs per floor |
| sign wall | pylon 1.0 m wide, 0.35 proud to 17.0 + cap; glass slots (0.9 m modules, transoms every 3.5 m) at E6–E7, u 1.0–3.6 and the last 0.6 m |
| rear (facade 2) | gym part 0–36.9 m to 17.2 m: base windows 1.1 × 1.1 m at 1.5–2.6 m every 3.6 m, clerestory 1.44 m bays at 13.95–16.05 m, reveals 0.18 m, sills; wing part base windows |
| roof | white membrane at 14.02; gym vault 17.2 → 19.0 m (24 facets) with seam ribs every ~1.5 m; arch clerestory glass + mullions every 1.5 m, transom 15.6, light arch fascia/eave; stone north gable with verge; sloped skylight 14.6 → 16.7 m with 11 glazing bars; 8 rooftop units |
| forecourt | granite wall 0.95 m + cap, planting bed 1.7 m + curb (as before) |

### Result
- Tris: 6,433 (JS) → 16,404 (GLB, detail-by-height pass; 17,136 before it). Budget 40k (medium) / 80k (large); fits either. Draw calls: 12 → 14 (13 materials + signs).
- **Detail by height (brief, 2026-12-23):** zone A (storefronts, entrance canopy, colonnade bases, pier, forecourt) at full
  detail. Curtain-wall caps and transoms above 12 m are single front faces. The top-floor ribbon windows (12.2–13.4 m) and the rear
  clerestory are one inset panel each with a perimeter frame and no intermediate mullions. Counts and colours are unchanged.
  Frame at the f5_0 pose: 203 calls / 1,137k tris before, 205 / 1,148k after.
- Compares (committed, captioned): `compare/compare-f0-huntington-*`, `compare-f0-colonnade-close-*`, `compare-f5-corner-*`,
  `compare-f4-sign-wall-*` (pose moved 8 m west for GPS), `compare-f3-gainsborough-*`.

### Facades WITHOUT a usable reference (not invented; please ask the owner)
- **Facade 1 (east gym side wall, 54 m, service yard)**: only far oblique views (f1_*). It is modelled as plain coursed ashlar with a rock base and no openings.
- **Facade 2 (rear, 53 m, facing the Stetson West side)**: the f2_* Mapillary picks show Stetson West in the foreground, not Marino. The base windows and clerestory still follow the earlier spec and are unverified.
- **Vertical joints of the ashlar** (blocks ~1.2 m): only horizontal courses are modelled; f4_0 also shows vertical joints. Check them in the materials pass.
- Gym vault / roof units: BPDA + ortho only.

## Round 2 (lead review, 2026-12-23)
- **Glass and mullions:** the curtain glass is now light blue-green reflective, `glass_bluegreen_reflective` / `glassLit_…` `#5f8f98`,
  with day sky tint `#8fc1d0` 0.30 (sampled on f0_1 #8fc1d0 / #86b1c1). The storefront and colonnade ground glazing is `glassLit_storefront_bluegreen` `#4a7077`.
  Mullions are white/silver `metal_mullion_silver` `#c9cfd2`. This was the lead's fix for compare-f0-huntington.
- **Solved compare poses** (pose_fit.py, `match/`; y = eye − 1.68; rendered from the `--only` build without traffic or people, f0 also without the Green Line props):
  - `compare-f0-huntington-*`: 7 landmarks (column tops, arch crest, end-block corner), rms 1.28 % OK → `-67.97,0.62,2.31,20.2,5.3,69.6`.
  - `compare-f4-sign-wall-*`: 5 landmarks (pylon top, wall top corners, wall foot, sign line), rms 1.05 % OK → `-139.13,0.62,-34.51,267.8,8.1,69.6`.
  - `compare-f3-gainsborough-*`: 7 landmarks (ribbon-window ends), rms 1.48 % OK → `-137.56,0.62,-52.01,294.1,15.0,69.6`.
- **Dropped compares f5 (corner) and f0_2 (colonnade close):** neither could be solved, so they are no longer committed as compares.
  - f5: the column, fascia, roofline and canopy landmarks fit no single pinhole pose (rms ≥ 3.7 %). Either the curve plan or column spacing differs from the photo, or I misidentified landmarks; this is photo request #1 (high).
  - f0_2: too oblique and fenced for reliable landmarks.
  - The corner glass is still visible, solved, in compare-f0-huntington.
- **Photo requests:** `photo-requests.json` + `photo-requests/<n>.png`.
