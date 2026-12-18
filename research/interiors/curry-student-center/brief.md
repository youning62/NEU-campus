# Curry Student Center — interior brief (lane B)

Lead: Curry lead (research, georeference, review). Modelling: zone specialists (spawned by the lane-B coordinator).
Scope: **ground floor** (Indoor Quad upper level + pit, food court, south/north lobbies, Starbucks) and the
**West Addition** hall with its mezzanine. Status: **r1 IN PROGRESS. The layout is partly provisional (official plans blocked).**

## 1. Sources
| # | Source | Used for | Status / licence |
|---|---|---|---|
| S1 | Exterior module `src/world/b/core/curry-student-center.js` + `research/buildings/curry-student-center/spec.md` | outline, entrances, heights (glass bands, slab band, deck) | lane A, read only |
| S2 | OpenStreetMap via `src/data/osm.json` (ODbL) | 8 vendor POIs inside Curry (the counter row), indoor footways (layer -1 tunnel to Ell/Blackman), SW steps | used |
| S3 | https://eventvenues.sites.northeastern.edu/multi-use-event-spaces/ , /performance-spaces/ | Indoor Quad = **Pit** (90 seats, 3 TVs) + **Upper Level** (140); West Addition = **first floor + Mezzanine** (mezz lecture 120, 12 tables); afterHOURS = **ground floor** (clear room 276); Campus Crossroads = ground floor by the bookstore; Roof Terrace = Floor 2; Ballroom = Floor 2 | text facts |
| S4 | Official venue packets, with setup diagrams/floor plans: `Indoor_Quad_Packet.pdf` (files/2026/02), `West_Addition_Packet.pdf` (2026/04), `Afterhours_Packet.pdf` (2024/10), `2nd_Floor_Suites_Packet.pdf`, `Ballroom_Packet.pdf`, `Indoor_Quad_Packet-no-setup-diagrams.pdf`, `Curry_General_Cost_Packet-including-Roof-Deck-events.pdf`, all under https://eventvenues.sites.northeastern.edu/files/... | **the official plan source** | **BLOCKED**: every URL 302-redirects to `bpb-us-e1.wpmucdn.com`, which the proxy rejects. Requested from the coordinator. |
| S5 | NEU News 2026-01-30 "Switching to reusable containers at Curry Student Center" (8 photos, Alyssa Stone/NU) https://news.northeastern.edu/2026/01/30/curry-student-center-reusable-containers/ | colours, materials, counters, red piers, floor tile, ceiling | © NU, reference only, under research/raw/ |
| S6 | NEU News 2024-08-06 "Through the glass" https://news.northeastern.edu/2024/08/06/through-the-glass-2/ | dining-hall glazing, pendant disc lights | © NU, reference only |
| S7 | Wikimedia Commons | interior photos | Category:Buildings_of_Northeastern_University has only the 3 exterior Curry photos. API search returned HTTP 429 (rate-limited) for ~30 min, so it's still unsearched by keyword. |
| — | curry.sites.northeastern.edu, studentlife.northeastern.edu, experience.arcgis.com (campus map) | building maps | blocked hosts (not requested; S4 is the better source) |
| — | repository.library.northeastern.edu (DRS) | historical plans | host allowed now, but the site answers HTTP 403 Forbidden to the search |

## 2. Georeference
- Plan coordinates = the exterior's local (u, v) frame: `W(u,v) = O + u·TU + v·NV`, O = (127.4, 113.5),
  TU = (0.8813619, −0.4724417), NV = (−0.4724417, −0.8813619). Rotation 28.19° (game rotY 0.4920 rad), scale 1.000,
  no shear. Implemented in `assets/blender/interiors/curry-student-center/georef.py`.
- Control points (plan → world vs exterior/OSM): SW corner (0,0) → (127.40,113.50), err 0.00 m; NE party-wall corner
  (48.9,58.1) → (143.05,39.19) vs OSM (143.1,39.2), err 0.05 m; NW corner (2.3,57.4) → (102.31,61.82) vs OSM
  (102.3,61.8), err 0.02 m. **Residual RMS 0.03 m against the exterior.**
- Honest caveat: no official plan raster has been fitted yet (S4 blocked). So the residual only proves the interior
  frame matches the exterior shell. The interior partitions are not yet verified against a real plan. When S4 arrives,
  the plan raster is fitted to the same outline with ≥ 3 corners (SW, SE, NE, W-addition NW). Then the residual is
  recorded here and the provisional entries in plan.json are re-traced.

## 3. Levels (plan.json `levels`)
grade 0.0 · door sill 0.15 (S, SW, W-addition, canopy) · **upper level 0.6** (= NW court landing L1, provisional
for the whole main floor) · pit 0.0 (provisional depth 0.6) · ceiling 4.0 · floor 1 / mezzanine 4.3 (= addition slab
band top) · addition ceiling 7.0 (deck 7.4 = "Floor 2" roof terrace).

## 4. Entrances (all at real exterior doors; see src/world/interiors/curry-student-center.js)
| door | plan (u,v) | out (world) | in (world) | note |
|---|---|---|---|---|
| nw_canopy (main, red canopy) | (2.3, 52.0) | (103.71, 0.15, 67.20) | (108.12, 0.6, 64.83) | `in` placed past u = 4.8 because of the exterior collider (request #2) |
| nw_court (entrance box) | (5.84, 42.9) | (111.13, 0.6, 73.54) | (114.36, 0.6, 71.82) | landing 0.6 |
| south (Snell side) | (25.4, 0) | (150.40, 0.15, 102.65) | (149.22, 0.6, 100.44) | |
| southwest | (0, 6.0) | (123.42, 0.15, 108.83) | (125.62, 0.6, 107.64) | OSM steps |
| west_addition | (−11.5, 27.6) | (103.08, 0.15, 95.22) | (105.28, 0.15, 94.04) | addition is a separate collider cell (request #2) |

## 5. Rooms and photo list
| room (plan.json id) | conf | photos (viewpoint guess) |
|---|---|---|
| food court counters (`foodcourt`, 7 stalls from OSM) | osm | S5-011 corridor along the counters, looking along the row (≈ u 17, v 12 → +v); S5-002 Choolaah counter square-on; S5-016/017 Kigo Kitchen serving line; S5-005 counter top close-up |
| Indoor Quad upper level (`quad`) + pit (`pit`) | provisional | S5-015 seating beyond the bins, big windows (probably toward the West Addition); S6 dining-hall glass |
| South lobby (`lobby_s`), Starbucks | provisional / osm | none yet |
| North lobby + main stair (`lobby_n`) | provisional | none yet |
| West Addition ground + mezzanine | exterior + venue text | Commons `File:Curry Student West Addition.jpg` (exterior, CC BY-SA 4.0); the venue photo `West_Addition_Curry.png` is blocked (CDN) |
| afterHOURS, back of house, Crossroads | provisional | none (closed rooms; signs only) |

Colours (S5, warm light corrected): red pier cladding #b5121b with white reveal strips, grey tile floor #9a9893,
warm-white ceiling #dcd6cb with recessed downlights and cove lights, light stone counters #c9c7c2, stainless steel,
white kitchen tile. Full palette: `materials.py`.

## 6. Pipeline / files
plan.json → `georef.py` → zones `zone_{shell,quad,foodcourt,addition}.py` (one specialist each; briefs
`zone-*.md`, common rules `zone-common.md`) → `assets/blender/interiors/curry-student-center.py` → .blend + GLB →
`src/world/interiors/_glb/curry-student-center.glb.js` → `src/world/interiors/curry-student-center.js`.
Review tool: `python3 -I research/interiors/curry-student-center/topdown.py <out.png> [cut_y]`. It does a plan-aligned
software section render of the .blend, with plan.json outlines, rooms, doors, vendors and stairs overlaid.

## 7. Compares / review log
(filled in during review: one row per compare, verdict ACCEPT / fix list)

## 8. Requests / blockers
- Coordinator: allow host **bpb-us-e1.wpmucdn.com** (official Curry floor plans, S4).
- Lane A (research/interiors/requests.md #2): the internal collider edges u = 0 (main | West Addition) and u = 4.8
  (main | canopy block) block interior passage.
- Wikimedia Commons API: HTTP 429 for this session's IP (shared with other leads).

## 9. Next step
Get S4 (needs the host), fit the Indoor Quad / West Addition / afterHOURS plans to the outline (record the residual
here), re-trace plan.json (pit, stairs, partitions, vendor stalls, mezzanine), then review the zone specialists'
compares against S5 photos and the plan.
