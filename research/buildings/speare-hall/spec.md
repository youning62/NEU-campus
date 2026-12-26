# Speare Hall (斯皮尔楼) — spec (written before modelling)

OSM `w181033637` (E/U-shaped footprint, 12 vertices, 2046 m²). BPDA `BOS-IFB09-OZVWE-4WEEK` (341–345 Huntington Av, LOD 1.5).
Facade JSONs: `specs/end.json`, `specs/long.json`, `specs/arcade.json`.

## What the references show (correcting the brief)
- **Not red brick.** Speare is **white-painted / white glazed brick** (sunlit `#e3dbce`, overcast ~`#d0cdc8`) with a thin dark
  metal coping, **no cornice**. Every facade is composed of **recessed dark vertical window strips** running from grade to
  ~14 m: per floor a 1.75 m window over a dark (`#34322f`) spandrel panel.
- Massing = **two 5-storey wings** (≈18 × 42.8 m each, axis NNW–SSE) joined by a **low 1–2 storey commons block (7 m)** with a
  7-bay round-arched **arcade on both faces** (courtyard side towards Huntington, and the Speare Place side, which is
  recessed ≈4 m behind the wing ends and raised on a terrace with steps).
- BPDA vs OSM: BPDA/BPDA-ortho put the building ≈3.4 m W / 1.2 m S of the OSM outline; the Esri roofs fit OSM. Kept the
  OSM outline (consistent with the game world); BPDA roof items were translated by (+3.4, +1.2).
- 2026-12-21 BPDA check: the module now moves the whole OSM outline by (-3.0, -0.1) m onto BPDA (best-fit IoU 0.78 -> 0.94;
  `SHIFT` in speare-hall.js, mirrored as `SPEARE_SHIFT` in speare-stetson-quad.js); penthouses keep their place relative to the walls.

## Heights (BPDA)
- West wing roof 16.0 m, east wing 15.0–15.5 m → coping tops 16.0 / 15.6.
- Commons block 6–8.5 m → 7.0 m flat dark roof (`#3f3e3b`, Esri shows it black/dark grey).
- Penthouses (BPDA, translated): W wing long strip 4.5 m wide from BPDA (-67,-97)/(-63,-99) to (-59,-82)/(-55,-84), top 19.3;
  W small box (-52,-70)/(-51,-67)/(-48,-72)/(-47,-69) top 18.8; E wing strip (-30,-117)/(-26,-119) → (-22,-101)/(-18,-103) top 19.5;
  E box (-19,-100)/(-16,-98) top 20.4; E box (-15,-90)/(-10,-89) top 18.5. Colour light grey `#cfcac0`.

## Facades (edge indices = fetch_mapillary / edgesOf of the OSM ring)
| facade | len | floors | strips | notes |
|---|---|---|---|---|
| 1 W-wing S end (Huntington) | 18.08 | 5 | 3 × 2.23 m, pitch 3.42, centred | public main face; fence; no door |
| 5 E-wing S end (Huntington/Opera Pl) | 17.54 | 5 | 3 × 2.23 m | small illegible letter sign at ~1.6 m right of strip 3 (not modelled) |
| 7 wing N ends (Speare Place) | 18.08 / 17.54 | 5 | 3 × 2.23 m | as S ends |
| 6 E wing ENE (Opera Place) | 42.74 | 5 | 12 × 1.6 m, pitch 3.56 | AC sleeves beside strips |
| 0 W wing WSW (service lane vs Marino) | 42.83 | 5 | 12 × 1.6 m | as 6 |
| 2 / 4 wing inner sides | 42.8 | 5 | 12 × 1.6 m | below 7 m only where not covered by the commons block |
| 3 commons S face (courtyard) | 24.39 | 1 tall | 7 arches w 2.5, spring 4.1, rise 1.25, recess 1.6 | dark glazing behind |
| commons N face (recessed 4 m) | 24.3 | 1 tall | 7 arches on 0.9 m terrace | 5 steps (10 m wide), iron rails |

Floors: sills 0.5 / 3.4 / 6.3 / 9.2 / 12.1, window h 1.75, strip top 14.0, coping 0.4 m dark band at the top.
Window type: end strips 3-light fixed (narrow-wide-narrow), long strips 1960s steel 3-light; dark bronze frames `#2e2b28`.

## Entrances / signage
- Glass door with small flat white canopy at the foot of the E wing next to the S arcade (facade 4, u≈1.8) — seen in f4.
  Mirrored on facade 2 (u = len − 1.8) where the ResMail POI (-47,-81) lies inside; **no ResMail signage visible in any reference → none modelled**.
- Main public entrance = N arcade (commons / dining) on the Speare Place terrace.
- Sign on facade 5 is illegible in all references → not modelled (no invented text).

## Sources
Mapillary (CC-BY-SA 4.0): 1463261602569611, 1798955031189333, 1433904271788245, 1023919933312639, 1715580529935786,
1497837965524234, 1187126350541681, 527064248318455, 202921778104231. BPDA BOS-IFB09-OZVWE-4WEEK (PDDL). Esri aerial (reference only).

## Revision 2 (north lead review)
- Strips: charcoal spandrels `#2b2d2f`, dark glass (dark lower-middle sample of the glass atlas, no curtains), thin dark
  mullions `#212325` (ends: narrow-wide-narrow; long sides: centre mullion + transom). No light frame rings.
- Arcades: 7 semicircular arches on 0.62 m piers, cast-stone surround `#d3cdbf` (ring + jambs + imposts), soffit following
  the arc, dark bays with glazed double doors + glazing set back 1.0 m. S spring 4.3 m above court (0.2), N 4.0 m above terrace.
  Red "N" banners in N arches 3 and 6.
- N terrace: 5-riser stair (9 m) with 3 sloped steel handrails; ramp in front of the terrace rising E to a landing; steel rails.
- Black canopy/enclosure (3.4 m high, 3.2 m deep) at the foot of the E wing N end (Mapillary 527064248318455).
- U-court only (inside the wings): arcade walk + U path (concrete), lawn with rounded S end, planting beds + hedges along
  the walls, black iron fence 1.5 m S of the wing-end line from the W wing W corner to the E wing E corner, openings at both
  path legs (W one with an open gate leaf). `hidesAreas: ['Northeastern University Wiffle Ball Field']`.
