# 407 Huntington Avenue — spec (written before modelling)

OSM `w29615859`, NEU residence hall on the NORTH side of Huntington Ave, west of the Fenway/Forsyth Way
corner (west street = Fencourt St side, park lawn to the SW). BPDA `BOS-FTFZ3-ESNQT-K6UBH` (409 Huntington Av).
Pipeline: Blender (BLENDER_SWITCH.md) — generator `.agent/407-huntington/build_blend.py` reads `facade-all.json`.

## Massing (BPDA + OSM)
- U-plan opening north: west wing (f4–f6), east wedge wing (f0 east part, f1, f2), joined along Huntington (f0) and
  the SW corner face (f7). Narrow court between the wings + a small light well (f3 / notch).
- Main roof **17.5 m** BPDA (1155 m²) → wall top 16.95, cornice 16.95–17.3, low parapet to 17.55.
- Corner towers (round, bulging ~0.8 m past the OSM corners; BPDA vertices there reach 19.0–19.5 m):
  S corner (f7/f0), NE acute corner (f0/f1, dark dome cap, BPDA 19.2), NW corner (f5/f6); SW corner f6/f7 is a
  smaller rounded corner.
- Roof: elevator penthouse to 24.5 m (BPDA, 4×5 m at the SW court corner), stair/mech bulkhead to 21.5 m,
  hipped/pyramid skylight on the west wing (20.1→21.7), two units on the east wing roof (20.4, 20.0) — all
  from BPDA vertices, confirmed by the BPDA/Esri aerial (pyramid skylight, two light boxes on the east roof).

## Floors (counted on f6_0, f7_0, f1_1, f0_2)
Raised basement (windows 0.35–1.0 m) + **5 storeys**: ground storey 1.3–4.95 in rusticated limestone,
string course 4.95–5.25; storeys 2–5 buff brick at 2.9 m (5.25, 8.15, 11.05, 13.95); sill course under the
top storey; west-wing façades (f5, f6, f7 and f0 u 0–11.4) carry a **red-brick frieze** 16.35–16.95 under the
cornice (the east part of f0 and f1 do not). Windows 1-over-1 sash, dark brown/black frames, ~1.0×1.65 m
(upper), 1.05×2.25 (ground storey).

## Facades (u from end a, seen from outside; positions from pose-fitted Mapillary projections, ±0.5 m)
| f | len | refs | bays / windows | entrances |
|---|---|---|---|---|
| 0 Huntington | 45.1 | f0_0 (frontal pano 31 m), f0_2 (8.9 m), f0_5, f0_6, f7_2 | 3 angled 3-sided bays (11.4–14.8, 21.75–24.95, 33.6–36.6) full height incl. rusticated base; 16 flat-wall window axes | door u 7.0; door with brown wooden hood u 30.75 |
| 1 NE end | 24.7 | f1_1, f1_2, f1_0 | NE tower at a; 9 single axes ~2 m; black fire escape u 13–16 | entrance u 4.7 with red NEU canopy on posts |
| 5 N end W wing | 14.5 | f5_0, f5_2 | 5 axes, fire escape, NW tower at b | – |
| 6 west street | 37.4 | f6_0 (frontal 21.7 m) | NW tower; 8 axes; 2 angled bays 19.2–22.9, 23.9–27.4; 4 axes | pediment entrance u 11.05, paired windows above |
| 7 SW face | 19.0 | f7_0, f7_1, f7_4 | 3 + 3 axes, paired windows on the entrance axis, S tower at b | round-arched entrance u 9.6 |
| 2,3,4 court | – | none (not public) | plain brick, regular 2.4 m axes | – |

## Colours (sampled; sunlit f0_5, overcast f6_0/f7_1 scaled)
buff brick sunlit #cdc19e / #c0b38e → **#c4b292**; limestone base sunlit #d7d3b3 → **#cdc3ab**;
frieze (overcast ratio vs brick 0.85/0.72/0.73) → **#a8705a**; trim/cornice **#d6cdb7**; frames **#2e2b28**;
glass **#3b4650**; NE dome cap dark metal; canopy red **#b0182c**; door hood wood **#7a4a30**.

## Not verified
Canopy lettering (illegible in all refs → plain canopy), court façades (no public view), exact window count on
the washed-out sunlit part of f0 (0_0 overexposed), roof-equipment detail.

## Facade campaign 2026-12-23 (Blender pipeline)
The generator is now committed: `facades.py` (helper `bkit.py`) reads `facade-all.json` and writes
`assets/blender/westvillage/407-huntington.blend`; export with `tools/blender/blend2glb.py`. Geometry per element:
- **rusticated limestone base** 0 -> 4.35 m: 0.42 m courses with real 30 x 30 mm joints; string course 4.35-4.6 (0.12 proud),
  top sill course 12.62-12.8, red-brick frieze, stepped cornice 16.95-17.3 (bed mould, 0.38 m corona, cyma), parapet + coping;
- **1-over-1 sash windows** in reveals (0.12 upper, 0.16 ground), dark frames + meeting rail, cast-stone sills;
  basement windows 0.3-1.0 under every ground window; **round-headed ground windows** on f6 (u 8.4, 13.2) with archivolt
  and keystone; paired windows on the f6 and f7 entrance axes;
- **three-sided angled bays** (0.9 m projection, 45 deg sides; f0 x3, f6 x2) with windows on every face and floor;
- **round corner towers** (14 facets, windows on the facets facing the corner and both streets): walls are trimmed where
  they meet the tower circle, so the towers read as cylinders; drums above the cornice on S / NW, dark dome + finial on NE;
- entrances: arched f6 (cartouche) and f7 entrances with rusticated pilasters, archivolt, keystone, entablature, wooden
  double doors and fanlight; f0 door with stone surround, f0 door with brown wooden hood on brackets, f1 door with red
  canopy on two posts + soffit light; limestone steps at all of them;
- black **fire escapes** on f1 and f5 (platforms, rails, balusters, stairs, drop ladder); light-grey roof screens on f0/f1;
  elevator penthouse, bulkhead, pyramid skylight, east-wing units.

Detail by height (lead update 2026-12-23): rusticated base, ground + floor-2 windows, entrances, steps, canopy, lowest
fire-escape platform in full detail; floor 3 windows frame + no meeting rail; floors 4-5 one inset panel per window,
sills as simple boxes, cornice as two extrusions, upper fire-escape platforms without balusters.

Budget: before 12 draw calls (12 materials), 34.1k tris. After 12 draw calls, 34.6k tris (large building, limit 80k).

Compares (`compare/`): f0 `compare-f0-2678149132644661.png` (frontal) and `compare-f0-1614849194013003.png` (close),
f1 `compare-f1-29682248004799599.png`, f5 `compare-f5-1162951218809777.png`, f6 `compare-f6-816655991232465.png`,
f7 `compare-f7-1696213638840980.png`.

### Facades without a usable reference (ask the owner for photos)
Court faces **f2, f3, f4** and the short light-well return: no public view (regular 2.4 m window axes assumed, brick to grade).
Photo position: from the rear court / parking off the NE side street, facing south-west into the U.
Also unverified: canopy lettering (not legible), roof equipment detail, the true projection of the NE tower (spec bulge 0.8 m;
in f1_1 it looks deeper).

## Round 3 (lead review 2026-12-23)
**Stone colour (too warm/yellow -> grey).** Re-sampled at the solved poses: limestone f0_2 #7c7773, f7 #74685f; brick
f0_2 #918c85, f1_1 #7e7264, f6 #7b6b5a; frieze f6 #64463d (overcast). New colours (scaled to sunlit level, then -10 %
after the game compares): limestone `#aea9a1`, brick `#a89f90`, trim `#c2beb6`, frieze `#956a5c` (facade-all.json).

**Portals, modelled properly** (zoomed views `mapillary/portal6_816655991232465.jpg`, `portal7_1696213638840980.jpg`):
f6 and f7 are segmental-arched portals, not round arches: opening 1.9 x 3.3 m (f6) / 2.4 x 3.1 m (f7) above a 0.35 / 0.3 m
limestone step, 0.5 m reveal with arch soffit, near-black double door with panels, pulls and glazed upper panels, transom
bar and 3-light transom under the arch, panelled pilasters (0.55 / 0.5 m) with plinths and capitals, a moulded
segmental hood spanning pilasters + opening, keystone up to the string course; on f6 an architrave around the paired
window above with a segmental crest and carved cartouche. Detail view: `compare/detail-f6-portal-816655991232465.png`.
The f6 ground windows beside the portal have segmental heads (rise 0.22) with hood mouldings, ears and keystones.

**Also from the solved views:** the angled bays rise ~1 m above the main cornice as drums (to 18.4 m) like the towers;
the SW tower is a full drum (r 2.2, top 18.7), as large as the NW one (JS collider updated).

**Poses** (pose_fit, eye 2.3, hfov 102.4; f6 de-rolled -1.49 deg):
| compare | landmarks | game cam | rms |
|---|---|---|---|
| `compare/compare-f6-816655991232465.png` | 4 window axes (floor 3), portal crown + sill | `-235.78,0.62,6.92,245.0,11.0,70` | 1.02 % OK |
| `compare/compare-f0-1614849194013003.png` | bay B junctions + front corners at the string course, 3 ground sills | `-185.38,0.62,39.39,12.4,22.6,70` | 1.05 % OK |
| `compare/compare-f1-29682248004799599.png` | NE tower window column (6 rows), canopy, fire escape | `-156.53,0.62,20.89,85.2,11.8,70` | 0.62 % OK |
| `compare/compare-f7-1696213638840980.png` | 4 ground windows, portal crown, 2 floor-4 windows | solved `-233.56,0.62,55.20,320.9,15.1,70`, shot 1.2 m forward (a game street tree stands on the solved spot) | 0.39 % OK |
The f0_0 frontal pano is too sun-washed to place landmarks; f0 is covered by f0_2 (close, bays + ground floor).
Fit findings: bay B projects a little more than 0.9 m (left junction +25 px); the f6 ground storey reads ~0.3 m taller
in the photo than the 4.35 m string course (residuals within OK).

Budget: 12 draw calls, 34.9k tris. Photo requests: `photo-requests.json` (court faces, NE end + tower close-up,
Huntington front east half).
