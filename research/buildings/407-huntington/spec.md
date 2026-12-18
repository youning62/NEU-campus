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
