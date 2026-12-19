# 50–58 Gainsborough St (盖恩斯伯勒街50-58号): spec, written before modelling

OSM: r15661301 (50/50A), r15661300 (52/52A), r15661299 (54/54A), r15661298 (56/58, corner of St. Stephen St).
BPDA: BOS-4ETQ3-8982E-K95O3 (CyberCity LOD 1.5; one model for the whole row plus its one-storey annexes).
References: `b50/ b52/ b54/ b58/mapillary/` (fetch_mapillary.py per house, `--per 4 --min-len 4 --max-dist 120
--max-oblique 75 --no-los`), `aerial.jpg` (BPDA ortho + OSM/BPDA overlay), `aerial_esri.jpg` (reference only),
`bpda_r*.png`.

## Orientation (game coords, x east, z south)
Gainsborough St runs NW–SE here. The row stands on its SW side, fronts face NE (az ≈ 42°). Order from SE (the
Huntington end, beside Private Alley 234 and the corner block) to NW: 50, 52, 54, 56/58. 58 is the corner at
St. Stephen St (its NW side faces St. Stephen). The rears face SW onto yards and the alley.

## What the photos show
One Queen Anne commercial row (c. 1890), red brick, 3 storeys:
- **Ground storey:** shopfronts under a continuous weathered brownstone sign band capped by a projecting
  sheet-metal (copper-green/dark) cornice. 2019 tenant "Two Saints" (now Our House East), 2026 corner tenant at 58
  = a realty office with blue listing posters (Kang's Corner POI). Carriage lamps on the piers.
  Signs and awnings belong to sb-gainsborough-corner.
- **Floors 2–3:** each of 50/52/54 has a **two-storey canted bay** (3 facets) rising from the shop cornice. The bay
  has dark brown frames, brownstone sills and lintels, a small **copper pediment hood** over the centre window of
  floor 2, and a dark cornice cap at the bay top. Beside the bay is a flat bay with one 1/1 window per floor and a
  black **fire-escape balcony at floor 3**.
- **58:** a one-storey **oriel** at floor 2 (NW half of the front) with a hipped dark roof. Floor 3 has 2 flat windows.
  A **brick front gable / pediment** rises above the cornice (apex ≈ 14.3 m), with a chimney at its NW foot.
- **Roofline:** corbelled brick frieze with a brownstone band, then a crenellated row of brick blocks (castellated
  parapet) along the whole front. Coping at 12.15.
- **St. Stephen side (58 NW wall):** a **one-storey brick annex** (BPDA 5.4–5.75 m, not in OSM) runs along the whole
  wall, 2.4 m wide, and continues ≈ 5 m past the rear. It has a dark flat coping, a few small high windows and a
  door. Its Gainsborough end continues the 58 shopfront. A **timber roof deck with a railing** sits on the annex
  roof at the front, outside floor 2 of 58. Above the annex, the 58 side wall has 4 windows per floor and 2
  chimney piers rising above the roof.
- **Rear:** two one-storey rear additions from BPDA (behind 54: 4.7 m; behind 52: 5.9 m), plus plain brick rear
  walls with 2 windows per floor. The alley side of 50 (13.5 m, faces SE toward the corner block) is blank brick
  with 3 windows per upper floor and a fire escape.
- **Roof:** flat deck at 12.0 (BPDA 11.9–12.4). Two small hipped rooftop bulkheads/skylights (BPDA top 15.35,
  base ≈ 2.4 m square, eaves 14.2) on the 50/52 and 54/56 party lines. Tan in the Esri image.

## Footprints and front layout (u from the SE end, as seen from the street)
| house | front a → b | len | bay (OSM bump) | content |
|---|---|---|---|---|
| 50 | (176.1,-216.2) → (171.6,-220.2) | 6.0 | u 0.85–3.0, OSM depth 0.64 | bay left, flat right (fire escape); shop + residential door u 5.3 |
| 52 | (171.6,-220.2) → (166.4,-224.7) | 6.9 | u 3.3–5.5, depth 0.92 | flat left (fire escape), bay right; pub front |
| 54 | (166.4,-224.7) → (161.5,-229.3) | 6.7 | u 0.0–3.2, depth 1.06 | bay left, flat right (fire escape) |
| 58 | (161.5,-229.3) → (156.8,-233.6) | 6.4 | none in OSM | oriel u 3.4–5.6 (floor 2 only), gable over the full front |
Bays are modelled as canted (3 facets) at a uniform depth of 0.8 m, so they sit on the continuous shop cornice.

## Heights (m)
| item | y |
|---|---|
| shopfront glazing | 0.15 – 4.0 (transom from 3.3) |
| brownstone sign band | 4.0 – 4.9 |
| shop cornice (sheet metal) | 4.9 – 5.35, projects 0.9 |
| floor 2 windows | sill 6.0, head 7.9 |
| copper hood (bay centre, floor 2) | 8.0 – 8.55 |
| floor 3 windows | sill 8.85, head 10.55 |
| bay cap cornice | 10.75 – 11.0 |
| corbel frieze | 10.95 – 11.55 (brownstone band 10.95–11.1) |
| crenellated parapet | 11.55 – 12.0, coping 12.0 – 12.15 |
| main roof deck | 12.0 |
| 58 front gable apex | 14.3 |
| annex (St. Stephen) | coping 5.55; deck railing 5.55 – 6.55 |
| rear additions | 4.7 (behind 54), 5.9 (behind 52) |
| rooftop bulkheads | box 12.0 – 14.2, hip to 15.35 |

## Colours (sunlit 2019 f1_3 / 2026 overcast panos, corrected)
Brick `#9a4e3c`; rear and annex brick `#8f4a3a`; brownstone band and sills `#8a7563` (weathered); window frames and bay
trim `#33261f`; shop cornice `#4a5a50` (dark weathered copper); copper hoods `#5f8a76`; shopfront frames `#1f1d1b`;
iron `#1f1e1c`; roof `#3d3b38`; bulkheads `#b8ab8c`; deck timber `#7a6650`.

## Sources
Mapillary (CC-BY-SA 4.0): 1179772841397395 (2026 pano, whole row from St. Stephen/Gainsborough), 1653779189817698
(2026 pano, annex on St. Stephen), 951016305441905 (58 corner, gable, deck), 314631596704801 (front, sunlit close-up:
bays, hoods, fire escapes, sign band), 581708492744598 (front from the SE end), 141200047991745 (50 beside Pavement),
1117342202102619, 137952241642549, 1184301172010461, 753921148505240, 2208856716398641. BPDA BOS-4ETQ3-8982E-K95O3.

## Notes (hand-written, after modelling)
- Pipeline: the JS module (kit parts, per spec above) was imported to `assets/blender/north/gainsborough-50-58.blend`
  (15:20Z export). Blender edits (headless bpy): (1) the kit's brick data-mask texture rendered olive in the GLB, so it
  was replaced by a baked 512 px colour brick texture (bricks #a65842 ± variation, mortar #b9b3a8, 2.556 m tile) with
  the vertex-colour multiply removed (material `g58_brick`); (2) a real profiled sheet-metal shop cornice (ogee crown,
  fascia, bed mould, 1.0 m projection) swept with mitred joints along the whole Gainsborough front, its 1 m return on the
  alley side, and the annex front and chamfer (`shop_cornice_*`, material `g58_cornice`).
  GLB: `assets/glb/north/gainsborough-50-58.glb` (1.68 MB), 8 materials = 8 draw calls, 8.7k tris.
- Compares: compare-front-1179772841397395, compare-corner58-951016305441905, compare-ststephen-1653779189817698,
  compare-rear-2208856716398641, compare-aerial (BPDA ortho, top-down at roof scale), night-front.png.
- Deviations: bays use a uniform 0.8 m depth (OSM bumps are 0.64 / 0.92 / 1.06 m) so they sit on the shop cornice;
  shop-storey and floor heights come from the photos, scaled to the BPDA 12.0 m roof (no rectified measurement,
  because no frontal unobstructed photo exists); the alley side of 50 and the rear walls were never photographed
  clearly (generic window rhythm); the rear brick shares the front colour now (one baked texture); the 2017–2021
  perspective images from Gainsborough have GPS poses that are off by about one block, so they were used for
  details only, not for posed compares. The annex is 2.4 m outside the OSM footprint (BPDA), so it comes within
  about 0.6 m of the OSM-derived St. Stephen curb.
