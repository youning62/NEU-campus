# Region `columbus` — inventory, assignments, status

Region lead: columbus. Area: south/east of the Orange Line corridor around Ruggles, along Columbus Ave and Tremont St
(game x ≈ −60…500, z ≈ 150…620). Round-1 versions: `src/world/landmarks/campusSouth.js` (+ `src/world/campusSouth/`),
`src/world/greenline/` (Ruggles). Dispatch protocol: briefs in `research/dispatch/columbus/<slug>.md`; the main lead spawns
one agent per item; region lead reviews compare images and sends `fix <slug>: …` via main.

Shared:
- Region kit: `src/world/b/columbus/_kit/index.js` (lazy shared materials incl. all round-1 campusSouth keys + region styles
  `brickRow`, `brickRowDark`, `brownstone`, `brickHousing`, `metalPerfGrey`, plain `metalDark`, `metalGrey`, `aluminum`,
  `mbtaGreen`, `mbtaOrange`, `precastTan`, awnings, `glassClear`, `emissiveWarm/Cool`; `makeKit`, `signs`, `label`, `edgesOf`,
  `bpdaFor`, `curvedWall`, `extrude`, `nightGlow`).
- Research tools: `research/regions/columbus-tools/` — `bpda_prof.mjs` (BPDA roof levels per OSM id), `sheet.py` (contact sheets),
  `compare.py` (side-by-side compare images), `gen_briefs.py` + `brief_items.py` (brief generator).

Status legend: `brief` = brief written, `queued` = sent to main, `running`, `review`, `fix`, `done`.

## Tier 1 — NEU buildings & landmarks (per-building modules `src/world/b/columbus/<slug>.js`)
| slug | name | OSM ids (replaces) | BPDA | POIs claimed | status |
|---|---|---|---|---|---|
| isec | ISEC (atrium + lab block) | w604056696, w694280336 | BOS-AI0MX-XI3VR-YVDWE (≤40 m) | Caffé Strega | **done** (12 calls, ~72k tris; polish: skylight tint, NE panel tone) |
| isec-bridge | ISEC Pedestrian Bridge (Cor-Ten, 2019) | hidesRoads ×3 | – | – | **done** (8 calls, ~25k tris; polish: stair W parapet, night LED check) |
| exp | Northeastern EXP | w997766227 | BOS-V63SN-U44BI-473BL (lod3, 52 m) | – | **done** (12 calls, ~36k tris; compares research/buildings/exp/compare-*.png) |
| columbus-garage | Columbus Parking Garage | w29554852 | BOS-V1V6W-B4ZCE-O387S (shared) | – | **done** (10 calls, ~10.5k tris) |
| squashbusters | Badger & Rosen SquashBusters | w181014014 | BOS-V1V6W-B4ZCE-O387S (shared) | – | **done** (10 calls, ~3k tris) |
| renaissance-garage | Renaissance Parking Garage | w301680529 | BOS-PIYDC-YP7J2-0MC2Q (30/38 m) | – | **done** (9 calls, ~7.3k tris; glass polish done) |
| international-village | International Village | w181005838, w485216232, w485216234, w694277702, w694277703, w694277894 | BOS-DRAGL-54J4G-US4FV (72 m) | Cafe Crossing | **done** (11 calls, ~17k tris; polish: f3 white corner box mostly solid) |
| lightview | Lightview | w665636671, w694282103, w694282102, w830162726 | BOS-WYTYL-PXUAN-ZLU71 (77/80 m) | – | **done** (11 calls, ~25.6k tris) |
| davenport-a | Davenport Commons A | r63926, w29624725 | BOS-QMVG7-AMJYQ-0RIY4, BOS-UP52D-YQ981-PQ5AC | – | accepted r2 (~10 calls, ~28k tris) |
| davenport-b | Davenport Commons B | w29714352 | BOS-0MYHM-DMLNL-LNSSB (20/24 m) | – | **done** (10 calls, ~15.5k tris) |
| columbus-780 | 780 Columbus Ave | r15644103 | BOS-EI3Z3-FU70B-3SPNU (shared w/ Cunard rowhouses) | – | **done** (9 calls, ~8.8k tris; polish: lighter verdigris copper) |
| renaissance-park | Renaissance Park (1135 Tremont) | w29554005 | BOS-AXDQP-WRO9T-9JIXD (36/41 m) | – | accepted r1 (9 calls, 13.9k tris) |
| columbus-716 | 716 Columbus Ave | w29650867 | BOS-HM1OW-OWA0P-0O05O (25 m) | NEU ResMail | accepted r2 (10 calls, 35.3k tris) |
| ruggles-station | Ruggles Station headhouse + busway | w29803203, r20296998 | BOS-FACTE-YMDA6-9VYSX | Dunkin', Ruggles Pizza & Cafe, BoA ATMs ×2 | **done** (11 calls, ~15k tris; polish: mural portrait 2× larger) |

## Tier 2 — non-NEU / NEU-rowhouse blocks and shop blocks
| slug | kind | contents | status |
|---|---|---|---|
| columbus-cunard-rowhouses | building module | NEU rowhouse dorms Columbus 764–778, Cunard 31–41, 10 Coventry (11 ids) | accepted r1 (6 calls, 44.6k tris) |
| tremont-985-995 | building module | Tremont 985–999 + Columbus 748–752 | accepted (scope change 2026-12-19) |
| st-cyprians-church | building module | St. Cyprian's Church, Empire Insurance 1065 Tremont, 22/24 St Cyprians Pl | accepted r1 (12 calls, 56k tris) |
| roxse-homes | building module | Roxse Homes w29626021 + w29558322 | accepted r2 (10 calls, 31.9k tris) |
| tremont-west-1013-1055 | shop block (+fronts) — **done** (5 calls, 28.3k tris; new shops fafa hookah, Tandoori Tales, Ink Source, Bloom Theory; Elegance/iWorld/Streets closed) | 8 POIs (Sun rise Chinese, Ali's Roti, Elegance Salon, Bangkok Pinto, T&J Nails, iWorld, Streets Boutique, Peña's Market); 13 building ids | accepted r1 (5 calls, 28.3k tris) |
| tremont-971-981 | shop block (+fronts) | Papa John's, Quick Pick, Subway; r15643910–15 | accepted r1 (12 calls, 25.9k tris) |
| tremont-east-980-1012 | shop block (+fronts) | Ba Kala'O Kitchenette; 7 building ids | accepted (scope change 2026-12-19) |

## Tier 3 — left to the generic extruder for now (outside the core of the region)
Warwick / Greenwich / Sussex / Hammond St rowhouses (x 375–500, z 320–500), Cunard St 24–42 & St Cyprians Pl 19–23
(r15644094…r15644102), Madison Park / Raynor Circle / Brook Marshall Rd housing (z > 540), Whittier Choice, St. Katharine
Drexel Parish, Roxbury Head Start, Kendall St, Camden St, Tremont 950–961 (w29599812, w29650873). Can be briefed later if
capacity allows.

## Site elements
- ISEC plaza / Columbus Ave landscaping → part of `isec` (plaza) and `exp`.
- Ruggles bus platforms A/B, shelters (w1486700520, w1486700521 near ISEC) → `ruggles-station` / `isec`.
- Frederick Douglass memorial (artwork ≈ (451,290)) → optional in `tremont-971-981`.

## Requests to main lead (core)
1. DONE (main): `hidesRoads` export (name or `{name, near, r}`) hides roads from legacy modules → used by `isec-bridge`.
2. DONE (main): campusSouth skips overridden buildings quietly.

## Log
- 2026-12-16: inventory, kit, tools and 21 briefs written; briefs regenerated for the photo-to-model skill + facadeKit; isec launched by main, exp queued.
- Mapillary refs prefetched (research/buildings/<slug>/mapillary/): exp 10, ruggles-station 9, international-village 16,
  lightview 2 (relax flags / Commons needed), columbus-garage 2 (relax), squashbusters 6, renaissance-garage 8, isec 12.
- Review 1: isec → fix (drum lathe profile + recessed base, bronze see-through fins, NE slanted ribbons/folds, asymmetric SE cut-out, interior slabs). international-village → fix (cantilevered glass bay + green fin, white corner box, recessed red slot, recessed glazed base + columns, reveals, mid-rise setback, night ground floor).
- Review 1: isec-bridge → fix (deck paver colour, weathering texture, warped/leaning parapet plates, stair cheek walls + perforated parapets, loop ramp visibility + hide legacy loop footway, extend 3 m to ISEC).
- Review 1: exp → fix (5–6 thin mirror-aluminium fins/floor, bluer glass, recessed dark ground floor, redo f3 posefix compare, terraces).
- Review 2: isec → minor fix (f6 glass/mullion tone, f7b unobstructed NE shot); drum now faithful. 12 calls / 72k tris.
- Review 1: ruggles-station → minor fix (11 calls, ~15k tris). Main patched greenline/corridor.js to skip legacy Ruggles hall when overridden. Open (main/greenline): trench too wide, SW edge covered.
- Review 2: exp → minor fix (ground floor glazing/soffit tone & height). 12 calls / 36k tris.
- exp ACCEPTED.
- Review 2: isec-bridge → fix (mostly re-shoots; walls/deck/rust now good). 8 calls / ~25k tris.
- international-village ACCEPTED (round 2).
- ruggles-station ACCEPTED (round 2).
- Integration check 1: build `--only=ground,buildings,greenline,streetscape,region:columbus,shopblocks` OK, no module errors; wide aerial 177 calls / 1.23M tris.
  Shots: research/regions/columbus-integration/aerial-south-1.png, aerial-isec-1.png. Found: ISEC skylights too domed, lab roof grey (sent to isec pending fix).
  Modules present: isec, isec-bridge, exp, international-village, ruggles-station, lightview, columbus-garage, squashbusters (latter three in progress).
- lightview ACCEPTED (round 1).
- isec-bridge ACCEPTED (round 3).
- 2026-12-17: isec ACCEPTED (round 3). squashbusters → minor fix (lobby glazing). isec-bridge polish done.
- columbus-garage → fix (precast hue, glass stair tower transparency/frame, re-shoot f1 & f0-3252).
- 2026-12-17: main reports running: renaissance-garage, davenport-a, davenport-b, columbus-780, renaissance-park, columbus-716; queued: 3 Tremont shop blocks, cunard rowhouses, tremont-985-995, st-cyprians-church, roxse-homes.
- squashbusters ACCEPTED (round 2).
- columbus-garage ACCEPTED (round 2). tremont-west-1013-1055 running.
- Integration check 2 (after restart): OK, no module errors; 222 calls / 1.30M tris (aerial over Columbus Ave, all modules incl. generic). Garage–SquashBusters junction clean. Shot: research/regions/columbus-integration/aerial-columbus-ave-2.png
- renaissance-garage ACCEPTED (round 1).
- Integration check 3: Ruggles vault / Renaissance garage drum seam clean (research/regions/columbus-integration/ruggles-garage-seam-3.png); 258 calls / 1.65M tris for that wide view incl. generic + other regions' shopblocks. Note for ground owner: large bare dirt area SW of the garage (≈(20,440)) — check against ortho.
- columbus-780 ACCEPTED (round 1). Brief columbus-cunard-rowhouses updated (BPDA ≈17.5 m heights). st-cyprians agent told: w1157241769 is 1-storey.
- davenport-b → minor fix (ground floor grey-brown brick not charcoal; red bays lighter).
- davenport-b ACCEPTED (round 2). Davenport A told to adopt base #8f8077 / bays #c49a8c.
- columbus-716 → fix (windows wider/teal/dark frames, Benton grid). tremont-west-1013-1055 ACCEPTED. Narrow Burke/Benton roads → streetscape (main).
- davenport-a → fix (bow as brick w/ buff bands + white windows; buff cast-stone base on Columbus face; recount floors on f2).
- 2026-12-18: Blender switch — queued briefs (tremont-971-981, tremont-east-980-1012 [assets/*/shopblocks/], tremont-985-995, roxse-homes) regenerated with the Blender workflow section.
- 2026-12-18: renaissance-park r1 ACCEPTED (Blender GLB, 9 calls, 13.9k tris). Polish (material only, no re-review): brick to salmon ~#b07262, SW ground floor glazing fine. Freestanding red NEU sign → streetscape/POI owner.
- 2026-12-18: columbus-cunard-rowhouses r1 ACCEPTED (Blender GLB, 6 calls, 44.6k tris). Height decision: 41–37 Cunard stay at BPDA 11.6–11.8 m (4 storeys, photos agree); the 17–17.5 m note applied to 35–31 (16.7 m OK). Lead's earlier note was over-broad.
- 2026-12-18: st-cyprians-church r1 ACCEPTED (Blender GLB, 12 calls, 56k tris). No tower confirmed (4-side Mapillary + BPDA 12.1 m). Neighbours (Empire, 22/24, hall, w1157241769) OK.
- 2026-12-18: davenport-a r2 ACCEPTED (Blender). Floor count confirmed 5 upper + ground (my '6 upper?' was wrong). Brightness to be judged on post-neuMapSRGB re-shoot only if visibly off.
- 2026-12-18: columbus-716 r2 ACCEPTED (Blender, 10 calls, 35.3k tris). Optional polish: taller/darker Benton base stone.
- 2026-12-19: roxse-homes r1 → fix: ground storey must read recessed/dark behind piers; top-floor strip windows as continuous dark ribbon under deep fascia; NE end wall needs its window column + salmon panels (blank now). Wing OK. Re-shoot f2, f1.
- 2026-12-19: tremont-971-981 r1 ACCEPTED (Blender shopblock, 12 calls, 25.9k tris). 971 corner = liquor/convenience (Papa John's closed).
- 2026-12-19: tremont-985-995 r1 → fix: Tremont row brick is buff/tan (~#c4975f) not orange-red; 750 bow (and corner bay) windows render as hollow outlines (missing/flipped glass), bow should be lighter brownstone. Tower width deviation OK. Re-shoot f0 + columbus-front.
- 2026-12-19: roxse-homes r2 ACCEPTED. Polish (material only, no re-review): recess now reads black — soffit/back wall mid-grey (~#7a7d78), storefront glass in glass material with #3a3f3c frames visible.
- 2026-12-19: tremont-east-980-1012 r1 → fix: walls need brick image texture like tremont-971-981 (#b4684b base family; 1002/1008 lighter warm orange-red than current maroon). JayCutz: photo f3_0_3331556707037098 reads 'Jay Cu?s | Barber…' — keep 'JayCutz' (Booksy only resolves one letter), cite photo id in spec.
- 2026-12-19: SCOPE CHANGE (user via main): fine detail only for NEU main-campus buildings. tremont-985-995 accepted as-is (buff brick + bow glass done, no re-shoot). tremont-east-980-1012: brick-texture round cancelled; accepted once 1002/1008 colour lightened + JayCutz photo citation. roxse-homes recess polish optional. Region-wide integration pass for non-NEU blocks dropped; final check limited to NEU items (ISEC, EXP, IV, Ruggles, Columbus/Renaissance garages, SquashBusters) for gaps/overlaps.
- 2026-12-19: Integration check 4 (NEU items only, build --only=ground,roads,region:columbus): no module errors; 108–163 calls / 0.18–0.41M tris per view. EXP + bridge landing, ISEC / Columbus garage / SquashBusters, Ruggles / Renaissance garage, International Village: no overlaps or gaps between NEU modules, footprints sit on their lots. Shots: research/regions/columbus-integration/neu-a-isec-exp.png, neu-b-garage-isec.png, neu-c-ruggles-garage.png, neu-d-iv.png (+ overview neu-*-4.png without ground). Note: white streaks in neu-b are the weather/particle layer, not geometry.
