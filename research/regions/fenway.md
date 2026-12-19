# Region `fenway` — inventory, assignments, status

Lead: fenway region lead. Scope: Huntington Ave west of Forsyth St to the data edge (x ≈ −704, near Evans Way /
Louis Prang St), both sides; MFA + Fenway edge; Evans Way; Back Bay Fens edge near campus.
Execution: region leads have no Agent tool → the region lead writes self-contained briefs to `research/dispatch/fenway/<slug>.md`;
main spawns one agent per building (≈1 at a time for this region) and forwards results here for review; corrections go back as `fix <slug>: …`.
Modules: `src/world/b/fenway/<slug>.js`; region kit `src/world/b/fenway/_kit/`; research `research/buildings/<slug>/`.

Status legend: brief ready · dispatched · review · done (compare images reviewed) · skip (out of data range / other region)

## Priority A — visible from Huntington Ave / campus
| # | slug | name | OSM ids | BPDA id(s) | h (BPDA) | status |
|---|------|------|---------|-----------|----------|--------|
| 1 | mfa | Museum of Fine Arts (Huntington granite facade, Evans Wing on the Fenway, Art of the Americas glass wing, Linde wing, "Appeal to the Great Spirit", forecourt) | r63938 | BOS-3E07U-O3HT3-8U178, BOS-PH17J-IAH3T-N1LR7 | 28.9 | **done** (r3 accepted; 12 draws / 70.6k; nits: portico attic band slightly tall, Americas cube granite a bit cool; statue patina via sign atlas = no shadow) |
| 2 | wit-525-huntington | Wentworth 525 Huntington Ave residence | w190324997 | BOS-Q2ME0-XRNWQ-8RY1K | 26.8 | **done** (r2 accepted; 11 draws / 9.0k tris; compares research/buildings/wit-525-huntington/compare-*.png) |
| 3 | wit-555-huntington | Wentworth 555 Huntington Ave residence | w29717955 | BOS-53V0X-3MTEO-QVX3F | 32.7 | **done** (r2 accepted; 12 draws / 15.8k tris) |
| 4 | huntington-497 | 491–497 Huntington Ave (apartments, north side) | r63753 | BOS-I1AUS-N517C-ZISGV / BOS-OIE9Z-4QBTH-4EED6 | 24.7 | **done** (r2 accepted; 10 draws / 45.8k; nit: red brick slightly too saturated) |
| 5 | wentworth-quad | Wentworth Hall, Williston, Dobbs, Watson, Rubenstein (WIT) + 2 unnamed wings | w1416997332, w1416997333, w1416997331, w1416997330, w1416997336, w1416997334, w1416997335 | BOS-8X39X-XJ7MJ-KYA1P | 35.4 | **done** (r3 accepted; 12 draws / 52.5k; nits: lamp posts black vs olive-bronze) |
| 6 | massart-tree-house | MassArt Tree House Residence Hall (578 Huntington) | w212128068 | BOS-UQT28-TENUP-287OC | 80.7 | **done** (r2 accepted; 10 draws / 2.7k; nit: copper hue slightly yellow vs orange-red) |
| 7 | edwards-rodgers | Edwards/Rodgers Halls (WIT) | w29650880 | BOS-98KZP-FZJHG-OBN2I | 21.2 | **done** (r2 accepted; 11 draws / 19.0k; nit: portal frontispieces slightly heavy) |
| 8 | engine-37 | BFD Engine 37 / Ladder 26 (560 Huntington) | w29801580 | BOS-TPAKP-MLTMZ-I3B57 | 17.6 | **done** r1 (10 calls, 5.1k) |
| 9 | fens-gatehouses | Fens Gatehouse #1 + Stony Brook Gatehouse (Shattuck Visitor Center) | w29650820, w29619230 | BOS-QRMXO-Z65VC-H7QF0, BOS-55FYL-SMSZ7-073N9 | 6.8/7.3 | **done** (r2 accepted; 11 draws / 14.5k; nits: GH1 windows small, stone slightly cool) |
| 10 | annunciation-cathedral | Annunciation Greek Orthodox Cathedral (514 Parker St) | w29559357 | BOS-EGHST-FJFIJ-YD1VF | 25.3 | **done** (r2 accepted; 10 draws / 33.0k; nit: towers slightly low from NW oblique) |

## Priority B — Fenway / Evans Way / Museum Rd
| # | slug | name | OSM ids | BPDA | h | status |
|---|------|------|---------|------|---|--------|
| 11 | mfa-garage | MFA Garage (20 Museum Rd) | w29863834 | BOS-C61Z8-9BNT3-BPZIW | 23.4 | **done** (r1 accepted; 10 draws / 10.0k; nit: brick slightly red/dark) |
| 12 | smfa | SMFA at Tufts, 230 The Fenway (+ Van Alan Clark library) | w29650850 | BOS-MLCJS-3WZ0V-XP0M2 | 19.0 | **done** r1 (11 calls, 15.5k) |
| 13 | gardner-museum | Isabella Stewart Gardner Museum (palace + Piano wing) | w29650851 | BOS-G4BFZ-…, BOS-IAPA9-…, BOS-1SRE1-…, BOS-5EXLX-… | 26.0 | **done** r2 (Blender, 12 calls, 12.8k) |
| 14 | evans-way-tudbury | MassArt Evans Way / Tudbury residence | w29614453 | BOS-AK5EP-QBLTA-65THE | 23.7 | **done** r3 (Blender GLB 1.04 MB, 12 objects, 39.6k); owner = Wentworth |
| 15 | louis-prang-row | 64 Louis Prang St, 7 Vancouver St, dorm w29650869 | w29616550, w29947325, w29650869 | BOS-DC0JW-…, BOS-D9Y8C-… | 14–17 | **done** r2 (7 calls, 35.4k) |

## Priority C — Wentworth south of Huntington (Parker / Ward / Ruggles side)
| # | slug | name | OSM ids | BPDA | status |
|---|------|------|---------|------|--------|
| 16 | wit-ceis | Center for Engineering, Innovation & Sciences | w835089778 | BOS-JR2EV-F3E6N-5Y4DH | **done** r2 (Blender, 12 draws, 6.75k) |
| 17 | wit-beatty | Beatty Hall (+ Alumni Library, Dunkin') | w29717385 | BOS-UP94R-DJUUZ-PMGUP | **done** r2 (Blender, 12 draws, 29.1k) |
| 18 | wit-annex | Annex Central / Annex South / Annex North | w29650905, w29650915, w29628092 | BOS-LNZEN-772XJ-D70M5 | **done** r1 (Blender, 10 calls, 28.6k, 735 KB); also claims w29741647 (BPDA corridor/sheds 3–4 m) |
| 19 | wit-ira-allen | Ira Allen / Center for Sciences & Biomedical Eng. | w29628415 | BOS-YEB97-6S30K-M5PYV | **done** r1 (Blender, 9 calls, 23.8k, 806 KB) |
| 20 | wit-tansey | Tansey Gymnasium | w29611938 | BOS-8N5HW-1VR0K-1NM3P | **done** r1 (Blender, 11 calls, 2.6k, 474 KB) |
| 21 | ward-st-headworks | Ward Street Headworks | w29555018 | BOS-DSEUJ-BOR3S-TA266 | ON HOLD (focus narrowed to core NEU) |
| 22 | annex-porch-block | small grey block by Annex porch (Parker St), low priority | w212127841 | (BPDA match tbd) | ON HOLD (focus narrowed to core NEU) |

## Out of range / other regions
- MassArt main campus (621 Huntington: Kennedy, Tower, Design & Media Center) — BPDA BOS-Q84GB-1QFBK-8CVZB etc. at x ≈ −840; **no OSM roads/ground there** (extract ends at x ≈ −704) → skip unless ground is extended.
- NEU West Village A–H, Burstein/Rubenstein Halls (444–464 Huntington, University Pizza), 407 Huntington, Cargill, Stearns, Behrakis, Willis → region `westvillage`; 140 The Fenway → region `north` (confirmed by main).
- Green Line Museum of Fine Arts stop & tracks — greenline module.
- Simmons, Park Drive / Queensberry residential — far from campus views, legacy extruder.

## Shop blocks
None real along this stretch (MFA shop/cafés are interior; University Pizza is in NEU's Burstein Hall; Dunkin' is inside Beatty Hall).

## Log
- Region kit `_kit/index.js` written and smoke-tested (shared materials, night driver, flush with budget log).
- All 21 briefs written (`research/dispatch/fenway/`). Dispatch order sent to main: mfa → wit-525-huntington → huntington-497 → wit-555-huntington → wentworth-quad → massart-tree-house → edwards-rodgers → engine-37 → fens-gatehouses → annunciation-cathedral → mfa-garage → smfa → evans-way-tudbury → louis-prang-row → gardner-museum → wit-ceis → wit-beatty → wit-annex → wit-ira-allen → wit-tansey → ward-st-headworks.

## Palette (sampled; update as agents report)
See `PALETTE` in `src/world/b/fenway/_kit/index.js`.
- wit-525-huntington round 1 reviewed: 10 draws / 7.2k tris, massing OK; fix list sent via main.
- mfa r1 reviewed (12 draws / 55.9k tris) → fix list; kit PALETTE mfaGranite darkened to [186,180,168].
- wit-555 r1 reviewed (10 draws / 15.3k) → minor fixes.
- wit-525 r2 accepted.
- wentworth-quad r1 reviewed (12 draws / 33.2k) → fix list; kit PALETTE witBrick=[122,88,72], witTrim=[189,183,169] adopted from its sampling.
- wit-555 r2 accepted. huntington-497 r1 (10 draws / 37.2k) → fix. massart-tree-house r1 (10 draws / 2.5k) → fix.
- mfa r2 reviewed (12 draws / 58.7k): forecourt, Evans, roofs accepted; final fix list sent. Kit mfaGranite warmed to [182,174,160].
- huntington-497 r2 accepted.
- mfa r3 accepted. wentworth-quad r2: compare-huntington was stale; lead shot research/regions/fenway/review-wentworth-quad-r2-lead-shot.png → fix #2.
- edwards-rodgers r1 reviewed → fix.
- edwards-rodgers r2 accepted.
- wentworth-quad r3 accepted.
- massart-tree-house r2 accepted.
- fens-gatehouses r1 reviewed → fix.
- Integration check 02 (after restart): 14 fenway modules load with no errors, all ≤12 draws / ≤60k tris (mfa 70.6k ≤150k); frame 202 calls / 1.16M tris incl. ground/buildings/streetscape. Shot: research/regions/fenway/integration-02-huntington-sw.png
- annunciation-cathedral r1 reviewed (style corrected to Cram neoclassical) → minor fix.
- fens-gatehouses r2 accepted.
- annunciation-cathedral r2 accepted.
- mfa-garage r1 accepted.
- evans-way-tudbury r1 reviewed → fix.
- smfa accepted r1 (11 calls, 15.5k). Nits: crude poster-window figures on Louis Prang; SE pavilion +1 m per BPDA vs equal heights in photos. Compares in research/buildings/smfa/.
- louis-prang-row fix #1: arched stone-surround entries at 66/68 Louis Prang, aligned under bays; optional legible relieving arches at 7 Vancouver.
- louis-prang-row accepted r2 (7 calls, 35.4k). Nits: entry surrounds slightly bright; glass lighter than ref (by rule).
- engine-37 accepted r1 (10 calls, 5.1k). Nits: cast stone slightly white; 3rd door text inferred; apron sidewalk lip → streetscape.
- 2026-12-18: Blender switch. Geometry source is now assets/blender/fenway/<slug>.blend → assets/glb/fenway/<slug>.glb. Briefs and _common.md updated. Resumed: evans-way-tudbury (r1 fixes), gardner-museum, wit-ceis, wit-beatty.
- evans-way-tudbury r2 (Blender GLB 1.09 MB, 39.6k): fix #2 sent. Brick still red/light; juniper teal too light; black mulch. Garden layout OK.
- evans-way-tudbury accepted r3. Nits: shaded M darker than ref (game shade light); M cream trim strong; flat foliage; light curbs; no street trees.
- gardner-museum r1 (Blender, 12 calls, 12.5k, 0.79 MB): fix #1 sent. Y outline too wide/solid; N entrance box; flat oriel; Piano copper too dark, lobby glass opaque, banner white, stair; greenhouse size; re-shoot Piano compares.
- wit-annex, wit-ira-allen dispatched (Blender). gardner r2 fixes relayed. Queue: wit-tansey, ward-st-headworks.
- engine-37 follow-up: the roads-markings curb cut makes the JS apron float (13 cm lip). Fix agent approved: remove the apron quads (L174–187) and drop the lane lines to y≈0.03.
- wit-beatty r1: fix #1 sent. Pavilion glass opaque; WENTWORTH navy panel sign; concrete lighter with recessed ribbon windows; re-shoot drone compare.
- wit-ceis r1: fix #1 sent. W face too blue and flat (needs silver fins); roof screen too dark and small; ground glass opaque; E blades black.
- gardner-museum accepted r2. Nits: Y faint; real N entrance has a projecting white porch (lead spec said flush); banner generic blue; Evans Way compare weak pose; no courtyard.
- engine-37 apron follow-up closed (ebfaf7c): raised apron removed, lane lines at y 0.03, no lip. wit-tansey dispatched (Blender). ward-st-headworks is next.
- wit-ira-allen accepted r1. Nits: brick slightly red; basement banding flat; E face guessed. Ground N of building is grass where a fenced parking lot should be (ground/streetscape issue).
- wit-annex accepted r1. w29741647 claimed (modelled per BPDA, not OSM 12 m). Nits: brick bright red (palette pass with ira-allen); Gothic frontispiece flat; Annex South guessed. Open: w212127841 grey block in front of porch, ownership unknown.
- wit-tansey accepted r1. Nits: upper panels warm tan vs grey taupe; W face copied; 2.5 m BPDA shed omitted; ground brick-to-wall where photo shows lawn (ground layer).
- w212127841 added to the inventory as annex-porch-block (low priority; brief written; queued after ward-st-headworks). wit-annex and wit-tansey committed 999aadf.
- Queue HOLD: user narrowed focus to core NEU campus. No new fenway dispatches (ward-st-headworks, annex-porch-block on hold). Still reviewing wit-beatty r2, wit-ceis r2.
- wit-beatty accepted r2. Nits: pavilion glass slightly milky in lawn view; brutalist spandrel depth flatter than photo; W/E faces unverified.
- wit-ceis accepted r2. Nits: W end panels still cream (should be silver-grey); fins faint at distance. Region: 20/22 done, 2 on hold.
