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
