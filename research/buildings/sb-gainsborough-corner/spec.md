# sb-gainsborough-corner: Huntington/Gainsborough corner & Gainsborough St 50–58 shops (亨廷顿/盖恩斯伯勒街转角商铺): spec

Written before modelling. This is a shop block only: awnings, sign boards, letters, window decals, lit signs and
labels. It mounts on two hosts, and neither host module is edited:
- `src/world/b/north/huntington-gainsborough-corner.js` (accepted). Its storefront shells are recessed 0.35 m, with the
  glass at w −0.32. The sign band runs 3.9–4.4 (a band box to w 0.06), the brick belt 4.4–4.75 (projects 0.14), and the
  piers project 0.08 up to 4.4.
- `gainsborough-50-58` (OSM r15661298–r15661301). Another agent is building it now. I build against the OSM face,
  with every element ≤ 0.6 m proud of it, and re-check the module before the final shots.

Huntington Wine & Spirits (#301), Sal's Barber Shop and A4 ("Fresh Pani…") belong to sb-huntington-303-315 and are
not touched here.

## References (Mapillary, CC-BY-SA 4.0)
The fetcher was run as `fetch_mapillary.py --building w88160866 --slug sb-gainsborough-corner --per 4 --since 2023`,
then for r15661298…301 with `--min-len 4 --max-dist 120 --max-oblique 75 --no-los --keep-old`. The per-run JSONs are
in `mapillary/mapillary-*.json`. The targeted pano crops and single photos in `mapillary/x_*.jpg` (list in
`mapillary/extra.json`) were pulled with the fetcher's own functions: same proxy, no auth.
**There is no 2023–2026 coverage along Gainsborough St itself.** The 2026-11 panoramas stand only at the
Huntington/Gainsborough and St. Stephen/Gainsborough intersections, so the 50–56 fronts are seen from 25–40 m at a
grazing angle. A 2021-04-10 handheld sequence driven down Gainsborough (GPS badly offset) gives the 50–58 layout.
- `2195335518025965` (2026-11-23, corner, sunlit). Corner box awning "Symphony Market"; Huntington B awnings; red door posters.
- `2416605779087345` (2026-11-22, corner, overcast). The same corner, plus the G1/G2 awnings in perspective.
- `1865021128009725` (2026-11-22). Down Gainsborough: G1–G4 black awnings, the G5 white sign board (Pavement), the
  pavilion door.
- `2006949083320017`, `1404731608148472` (2026-11-22/23, across Gainsborough). G1–G4 awnings all read "Symphony
  Market" in white script; the window posters (beige figure, red cup/cone, red ring decal).
- `2975889342794079` (2026-11-18, frontal Huntington). B1 awning "Symphony", B2 awning "Symphony Market", B1 lit
  window signs plus red/green neon, B2 green window graphic, and the blue "Office Available For Lease" banner on the
  upper floors.
- `1617757742904355`, `1607109350718071`, `1622136152392912` (2026-11-22, St. Stephen corner). 58 Gainsborough is
  now a **real-estate office**: a blue LED sign behind the glass ("RealEstate Boston…" plus a 617 phone line; only
  partly legible), 4×5 grids of blue listing cards on the St. Stephen window and the Gainsborough window, a black door
  "58" at the corner, and a black cornice fascia over a brick stall riser. **No Kang's Corner sign in 2026.**
- `169449551780598`, `516823729462199`, `762312227980002`, `327966375386310`, `178406660858891` (2021-04-10). The row
  has a continuous one-storey shopfront with a heavy dark cornice. **"TWO SAINTS"** black shed awning with a US flag
  on a bracket (52 Gainsborough, the former Our House East), a 2021 parklet with teal umbrellas (seasonal, gone in
  2026), a "KANG'S CORNER" blue transom sign (56), and the realty listings window (58). A plain black awning edge at 50.

## Host geometry used
Corner block frontage (from the host module): P2 (191.7,-177.5) → P3 (202.6,-188.5) → P4 (202.6,-193.8) → P5 (179.8,-214.6).
| frame | run | storefront spans (u from frame start) | door panel |
|---|---|---|---|
| FB | P2→P3 (15.49, faces SE, Huntington) | B1 0.9–6.0, B2 7.3–13.6 | B1 3.45–4.73, B2 9.82–11.08 |
| FC | P3→P4 (5.30, faces E, corner) | 0.55–4.75 | 1.95–3.35 |
| FG | P4→P5 (30.86, faces NE, Gainsborough) | G1 0.6–4.4, G2 6.6–9.6, G3 10.6–13.6, G4 14.6–17.9, G5 23.6–30.2 | G1 1.87–3.13, G2 8.1–9.6, G3 12.1–13.6, G4 15.7–16.8, G5 26.2–27.6 |

50–58 row: the main OSM wall line is ROW (176.1,-216.2) → (156.8,-233.6), length 26.0, facing NE. The OSM bays stand
0.68–0.90 m proud at u 0.9–3.0 (50), 9.3–11.6 (52) and 12.9–16.2 (54). The lots are 50 u 0–6.0, 52 6.0–12.9,
54 12.9–19.6, 56/58 19.6–26.0. St. Stephen face of 56/58: SS (156.8,-233.6) → (147.8,-223.7), length 13.4, facing NW.

## Storefronts (current = 2026-11)
### Symphony Market (convenience store; wraps the corner: B1, B2, the corner face, G1–G4). OSM POI `Symphony Market`
- **Corner face:** black box awning. Top 4.35 at the wall, front face 3.30–4.15 at w 0.75, closed sides. Front face
  carries "Symphony Market" in bold white rounded sans, about 0.42 m caps. Two red posters (white "SYMPHONY MARKET"
  plus a skyline) sit low on the door leaves, y 0.45–1.05.
- **B1 (Huntington):** black shed awning, wall top 4.35 at w 0.07, front 3.35 at w 1.05, valance 0.22. White script
  "Symphony" on the slope. In the window: a lit white sign panel (2 lines, illegible) and a small red/green neon at the
  right, near the door.
- **B2:** the same awning, with "Symphony Market" in script. The window has a large green graphic on the left 2/3 and a
  red/white vertical banner at the right end.
- **G1–G4 (Gainsborough):** the same black shed awnings, each with "Symphony Market" in white script. On the narrower
  G3/G4 the text is smaller. Window posters: G1 a beige figure poster plus a red/pink cone poster; G2 a red ring decal
  plus a red/white poster; G3/G4 small red posters.
- Colours: awning `#1a1a1c`, valance hem `#101012`, letters `#f2f2f0`, poster red `#c8282e`, green graphic `#5f9a3c`.
### Pavement Coffeehouse (G5, u 23.6–30.2). OSM POI `Pavement Coffeehouse`
- A white sign board over the shopfront, y 3.86–4.40, u 24.3–29.5, w 0.06–0.10, with black "PAVEMENT" in heavy caps
  and "COFFEEHOUSE" small. It reads as a white panel with dark lettering from 35 m. A small white blade sign at u 23.3,
  y 3.0–3.6, 0.55 m out. Confidence is moderate: only far views exist, and the lettering style is taken from the
  chain's usual wordmark.
### Office leasing banner (building signage on the corner block, Huntington B range)
- A blue `#2f6fc4` banner, "Office Available For Lease" in white serif, u 0.9–12.3, y 7.95–8.65, w 0.15. A white
  tail u 12.3–15.0 carries the blue phone digits (illegible, drawn as blurred strokes).
### 50 Gainsborough: unidentified tenant
- A plain black shed awning (2021 edge; 2026 far view) over 50 main u 3.2–5.8, depth 0.6, no legible text, so no
  label and no claim.
### Two Saints Tavern (52 Gainsborough, the former Our House East). OSM POI `Our House East` is claimed and relabelled
- A black shed awning u 6.3–9.2, wall top 3.55, front 3.0, depth 0.6 (≤ 0.6 rule). White serif "TWO SAINTS" on the
  slope plus a small "TAVERN" on the valance. A US flag on a 1.6 m bracket pole at u 6.2, y 3.2.
- In 2026 a dark awning is visible at about this position, but the text is unreadable. The text comes from 2021.
### 54 Gainsborough: no shop signage visible (residential door + window). Nothing is placed.
### 56 Gainsborough: Kang's Corner closed
- The 2021 blue "KANG'S CORNER" transom sign is absent in 2026-11, and the windows show no shop dressing. The POI is
  claimed so the legacy shop disappears, and no label is added.
### 58 Gainsborough (corner of St. Stephen): real-estate office (unmapped in OSM, added)
- St. Stephen window SS u 1.3–4.4: two 4×5 grids of blue listing cards (each 0.30 × 0.24 m, lit) at y 1.0–2.45, and a
  blue LED text sign y 2.55–2.95 behind the glass. Gainsborough window (ROW u 24.0–25.8): one 4×5 grid plus a small
  blue transom strip. A white "58" over the corner door.
- Label "RealEstateBoston (58 Gainsborough)", zh 房地产中介. The name is only partly legible, so it is noted as
  uncertain.

## Budget plan
One Batch: M.smooth (awning fabric, boards, valances), M.metal (frames, flag pole, bracket), and one private atlas
material (1024×512: colour plus emissive canvases; letters, posters, listings, LED sign). That is 3 draw calls and
well under 10k tris. Night: the atlas emissive rises with t.night. The LED/listing/neon regions are bright, awning
letters dim and boards medium.

## Notes (hand-written, after modelling)
- **Pavement changed from the plan above.** The 2026 imagery shows the G5 sign only from 35 m+ and at a steep angle.
  The 2017 close-up `141200047991745` shows a dark board (#1d1c1a) with cream condensed "PAVEMENT" and a stacked
  "COFFEE / HOUSE" beside a tulip logo disc. It also shows six globe lamps on arms below the board and a round cream
  blade with the tulip. So the board is built dark (u 23.75–30.05, y 3.74–4.38, w 0.07–0.15). The globes sit at
  w 0.42, y 3.38 and the blade at u 23.25. The bright patch in the 2026 photo is the window glow, not a white board.
- **Row positions:** placed on the delivered gainsborough-50-58 house frames, annex front and chamfer (re-checked
  against its module), not on a generic OSM line. All row awnings are ≤ 0.6 m deep.
  - 50: unidentified plain black shed.
  - 52: Two Saints shed u 2.3–4.65.
  - 54 and 56: nothing (Kang's Corner is closed; its POI is claimed, with no label).
  - 58: realty listings, LED sign and "58".
- **Blender pipeline (after the project switch).** Source: `assets/blender/shopblocks/sb-gainsborough-corner.blend`.
  Re-runnable script: `.agent/sb-gainsborough-corner/model.py`.
  - The atlas sign/decal mesh is kept from the JS export.
  - Awnings are rebuilt as real fabric (Solidify + Bevel) with tube frames: head rail, front rail, arms, struts.
  - The corner box awning is a beveled prism.
  - Pavement board, metal cap, globes with arms/collars, and blade bracket are modelled.
  - Lease banner backing has standoffs.
  - Everything is joined per material into 5 objects: `signs_atlas`, `awnings_fabric`, `frames_metal`,
    `boards_dark`, `globes_lamp`. The `lampGlobe` material keeps `neuNight`.
  - GLB: `assets/glb/shopblocks/sb-gainsborough-corner.glb`, about 237 KB.
  - The JS geometry stays as the `?noglb` fallback (4 calls / 1140 tris). The JS still owns labels, claimsPois and
    the night hook.
- **Deviations:**
  - No script font is available, so awning script is italic bold DejaVu Serif.
  - Pavement lettering is approximated from 2017.
  - The LED sign digits are illegible in every frame, so they are left blurred.
  - 50–56 have no close 2023+ coverage (Gainsborough has only 2026 pano frames from the two intersections). The 50
    awning has no legible text and is left plain.
