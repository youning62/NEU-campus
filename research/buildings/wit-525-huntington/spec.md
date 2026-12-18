# 525 Huntington Avenue — Wentworth student apartments (spec)

Module: `src/world/b/fenway/wit-525-huntington.js` (+ `_wit-525-huntington/mats.js`). Replaces OSM `w190324997`.

## Massing (BPDA BOS-Q2ME0-XRNWQ-8RY1K + OSM footprint)
- V/L-shaped plan: west wing along Vancouver St, east wing along Louis Prang St, open plaza/courtyard toward Huntington Ave (SSE).
- Main roof 23.0 m (BPDA, 1352 m²); mechanical penthouse ~26.0 m over the NW junction of the wings
  (approx. quad (-600,222.6) (-595.4,213.3) (-584.6,228.2) (-588.4,234.2)); small RTUs 24.5–26.7 m.
- 7 storeys: ground floor 0–4.1 m brick + grey metal band 4.1–4.6 m; floors 2–7 at 4.6 + k·3.0 m; parapet/coping 23.0–23.12 m.
- "WENTWORTH" cast-stone parapet band raised to ~24.1 m over the brick centre of the east wing's Huntington end (BPDA 24.0).

## Materials / colours (sampled from Mapillary, overcast and sunlit)
- Brick (lead review): pale cream / buff, body rgb(214,200,170), light units #e0d4ba (~22 %), darker units #b8a484 (<3 %),
  ±3 % per-brick variation, mortar #cec6b4 (close to brick) -> sunlit average ≈ #ddd3bb.
- Water table (0–0.5 m): dark brown brick (kit `brickBrown`).
- Windows: light sea-green aluminium (#b4cbc1 frame, #a9c3b8 pale spandrel panel). Opening 2.0 × 2.2 m from floor+0.55: lower 21 % panel,
  upper two lites (fixed + casement). Recess 0.13 m. Bay pitch ≈ 2.85 m (counted 8+4 bays on Louis Prang, 4 on the Huntington east end).
- Glass stacks / box bays: light sky-reflecting blue-grey glass (#e0eaf0 -> #93a7b2), light mullions (#e4e7e7), 1.25 m modules, per floor a short lower lite + tall lite, grey slab spandrels;
  metal slab-edge bands at every floor, metal cap at the roof.
- Band, coping, soffits, posts, NW-corner ground-floor cladding: light grey metal (kit `metal`). Roof: white membrane (BPDA ortho).
- Storefronts: private `w525Store`, light glass, 1.5 m mullion modules aligned to each opening, transom at 3.0 m.

## Facades (edge index i = OSM vertex i -> i+1; u from the left end seen from outside)
| edge | street | length | layout |
|---|---|---|---|
| 0 | Vancouver St (N part) | 17.7 | NW corner glass stack 0–3.6 over grey metal-panel ground floor, brick bays, glass stack 14.4–end (wraps jog e1) |
| 2 | Vancouver St | 20.0 | brick bays, projecting (0.6 m) glass box bay 9.4–15.3 (rect f1_0 9.1–15.0, f1_1 10.5–16.5; width 5.9 consistent) |
| 3 | Vancouver St (S part) | 25.7 | full-height stack 6.6–11.4 over glazed entrance, box bay 17.3–23.2 (metre ticks projected into f2_0; 2 bays between = 2.95 m pitch check) |
| 4–6 | SW tip | 3.4/5.9/1.5 | full-height glass corner, glazed ground floor |
| 7 | Huntington (west wing end) | 21.2 | glass 0–2.4, 7 brick bays, brick piers every 2 bays |
| 8 | courtyard (ESE) | 21.2 | central glass stack 8.3–12.8 (rect f4_0 8.0–13.3, f4_1 8.4–12.7), brick bays, piers |
| 9–12 | courtyard (SSW) | 12.1+jogs | storefront + dark entrance canopy 0.6–5.6, glass stack 5.9–end wrapping the corner (rect f5_0 5.4, f5_2 6.4) |
| 13 | Huntington (east wing end) | 15.2 | glass stack 0–2.6, 4 brick bays + lobby storefront, glass corner 12.5–end (+e14), WENTWORTH parapet |
| 15,17 | Louis Prang St | 8.5 + 35.3 | brick bays; 0.25 m glass bay 15.2–20.7; ground: 5 storefronts, 2 light grey roll-up garage doors 19.6–22.6 / 24.1–27.1 with striped louvre vents; NW glass corner 30.8–end over metal cladding with one storefront 32.3–34.5 |

Plaza: light-granite "WENTWORTH" ring monument (300° wall, r 2.05 m) at (-583.2, 242.8) — centre of the white ring in the BPDA ortho at
0.07 m/px (`court.jpg`), 1.3 m inside the courtyard front line; Mapillary 2351744662226942 bearing agrees within ~1.5 m (1116315434525469
was ~6 m off: pano GPS).
Courtyard landscaping (lead review): granite-curbed planting bed along the west-wing courtyard wall (dark planted area in ortho) and a
bed in front of the courtyard glass stack; groundcover, shrubs, 3 small trees; black iron picket fence 1.1 m along the Huntington side
and walk side of the beds, all inside the lot line.

## Sources
- BPDA 3D model BOS-Q2ME0-XRNWQ-8RY1K (`bpda.obj`, `bpda.png`), BPDA 2023 ortho (`aerial.jpg`).
- Mapillary (CC-BY-SA 4.0): 2400819714064709, 1586287239935595, 1828910095023154, 29207183982280128, 2351744662226942,
  1116315434525469, 989135620900773, 28993754140246292, 1199606252390349, 1203524342006571, 29134414959585888,
  29485233737752865, 2981662038734784, 745492202726861 (all in `mapillary/`, rectified views `*_rect.jpg`).

## Known deviations
- Rectification vertical scale was ~10 % off (pano GPS); floor heights fixed from BPDA roof 23.0 m + 7 storey count.
- Glass-stack widths now from rectified / tick-projected panoramas; two views disagree by 0.4–1.4 m in position (pano GPS), so the
  ±0.3 m target is met for widths but positions are only ~±0.7 m (e2, e9) and the e3 values rest on a single close-range image.
- Brick piers (shadow lines) on the Huntington wings are approximations of the subtle vertical brick recesses.
- Ground-floor storefront mullion patterns use the shared kit `storeGlass`; interior lobby details not modelled.
