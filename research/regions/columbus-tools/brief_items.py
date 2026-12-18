# per-item data for gen_briefs.py (exec'd)

item('isec', 'Interdisciplinary Science & Engineering Complex (ISEC), 805 Columbus Ave',
     B('isec') + "\n- (do NOT build the pedestrian bridge — separate agent `isec-bridge`; just leave the bridge landing at ISEC's west side clear)",
     """- OSM: `w604056696` (whole footprint, name "Interdisciplinary Science & Engineering Complex", OSM h 23.1) and
  `w694280336` (lab-block part, OSM h 30.3). `replaces = ['w604056696', 'w694280336']`.
- BPDA: `BOS-AI0MX-XI3VR-YVDWE` (lod 1.5, covers both). BPDA roof levels (m): ~28 & 30 (atrium/lab roofs), 32.5–33, 35–36.5,
  38–40 (lab block top / mechanical penthouse). OSM heights are underestimates — trust BPDA.
- POI inside: `Caffé Strega` (cafe, ≈(180,255), ground floor on the Columbus Ave side) — you may claim it
  (`export const claimsPois = ['Caffé Strega']`) and give it a small glazed café frontage + sign.
- Architect: Payette, 2017. Two parts, as seen in the Mapillary refs already downloaded to
  `research/buildings/isec/mapillary/` (mapillary.json has facade list + game poses):
  * **Curved atrium** (west/south-west, the rounded "drum" facing Snell/Ruggles & the bridge): full-height curved glass
    behind a fine screen of dark charcoal vertical aluminium fins/mesh that follows the curve; the top edge rolls over in a
    rounded shoulder (the screen curves inward to the roof); horizontal floor-slab lines read through the screen. Interior:
    wood ceilings, white stair/slab edges visible through glass.
  * **Lab block** (east/north-east, toward Columbus Garage & Columbus Ave): faceted mid-grey perforated metal panel skin
    (panel joints vertical ~1.5 m, slightly folded planes), thin bright aluminium horizontal bands every floor (~4.5 m),
    **slanted ribbon windows** (blue glass strips that taper/slope across the NE facade — see f7), a large
    **rounded-corner glazed cut-out** on the SE (Columbus Ave) facade (f6: 2-storey glazed panel with a soft rounded
    aluminium frame, white frit panels at ground floor).
  * Ground floor: glazed entrances (main entry from the Columbus Ave plaza on the south and from the bridge/Ruggles side
    on the west), landscaped plaza with granite benches, bike racks.
- Round-1 version for reference only: `src/world/campusSouth/isec.js` (`buildISEC`) — too generic; do better.
- Good comparison poses: Mapillary `f3_0_2456770231798050` (south-west, atrium), `f6_0_4752248721670961` (SE lab block +
  rounded cut-out), `f7_0_912285621852033` (NE lab block with slanted ribbons), `f2_0_…` (atrium from SW).""",
     'w604056696', 'w604056696', 'BOS-AI0MX-XI3VR-YVDWE', dc=12, tris='150k', ncmp=4,
     mly_note="\n     (ISEC refs are already downloaded: `research/buildings/isec/mapillary/` — 12 images, 11 facades. Fetch more only if needed.)",
     commons='\n     Try `--cats "Category:Interdisciplinary Science and Engineering Complex"` / `"Category:Northeastern University"`.')

item('isec-bridge', 'ISEC Pedestrian Bridge over the Orange Line / commuter rail corridor',
     B('isec-bridge'),
     """- OSM: footway `ISEC Pedestrian Bridge` (ctx.data.roads, `bridge: yes, layer 1`), polyline from (69.1,193.3) near
  Egan/Snell north of the tracks, curving to (122,250.1) then a ramp/spiral down toward ISEC ending ≈(162.2,220.5); plus a
  short spur footway bridge (143.1,230.5)→(140.2,226.2). No OSM building, so `export const replaces = [];` and
  `export const hidesRoads = ['ISEC Pedestrian Bridge', { name: undefined, near: [143.1, 230.5], r: 3 }];` — `hidesRoads` takes a
  road name or `{name, near:[x,z], r}` (matched against the road's FIRST point; `name: undefined` matches unnamed roads) to target one segment; it hides those roads from the legacy modules (ground's road
  ribbons and the round-1 bridge in `src/world/campusSouth/isec.js buildBridge`). Model the spur too.
- Real bridge (opened 2023, ~ 100 m span over the Orange Line + commuter rail tracks): white steel structure, concrete deck,
  glass/metal-mesh guard rails, lighting in the handrail, a long switch-back/curved ramp descending on the ISEC side
  (visible at left in `research/buildings/isec/mapillary/f2_0_1513821307467006.jpg` and `f3_0_2456770231798050.jpg`)
  and stairs/elevator connection at the north (Snell/Egan) landing. Find more refs: Mapillary along the bridge,
  Commons (search "ISEC bridge Northeastern"). Check deck height above the tracks (the greenline module owns the trench and
  trains — check clearance by building with `--only=ground,buildings,greenline,isec-bridge`).
- Must be **walkable**: register the deck and ramps with `ctx.walkable.addFn(poly, (x,z)=>y)` / `addFlat`, and colliders for
  guard rails (`ctx.colliders.addPolyline(pts, y0, y1)`) so the player can walk from the Snell side to ISEC.
- Label: name 'ISEC Pedestrian Bridge', zh '跨学科科学与工程大楼人行天桥', teleport onto the deck.""",
     '"Interdisciplinary Science & Engineering Complex"', 'w604056696', 'n/a (bridge not in BPDA buildings; use BPDA ortho/aerial + photos)',
     only='greenline,isec-bridge', dc=8, tris='60k', ncmp=3,
     mly_note="\n     For the bridge use Mapillary images near the bridge polyline: query the Graph API bbox yourself or reuse the ISEC set (facades 0/1 face the bridge).")

item('exp', 'Northeastern EXP (research building, 2023), Columbus Ave / Ruggles',
     B('exp'),
     """- OSM: `w997766227` "Northeastern EXP" (OSM h 56.7). `replaces = ['w997766227']`.
- BPDA: `BOS-V63SN-U44BI-473BL` (**lod 3**, 1792 tris — detailed!). Roof levels (m): 4.5–5, 9.5–10, 14–14.5, 18.5, 23, 27.5,
  34, 38.5–39, 51–52 → a stepped/terraced section; use the BPDA geometry as the massing truth (you may even render the BPDA
  walls via `splitWallsRoofs` as a base and add facade detail on top).
- Architect: Payette, completed 2023, 12 storeys incl. a terraced form toward the tracks/Ruggles. Facade: glass curtain wall
  wrapped by **horizontal anodized-aluminium sun-shade fins / louvers** in continuous bands that follow the **rounded
  corners** (see left side of `research/buildings/isec/mapillary/f2_0_1513821307467006.jpg` and `f3_…`), bluish glass,
  a dark recessed ground floor/plinth, terraces with planting. Entrances on Columbus Ave and toward the ISEC plaza/Ruggles.
  Signage: "Northeastern University" / "EXP".
- Round-1 version for reference only: `src/world/campusSouth/isec.js` (`buildEXP`).""",
     'w997766227', 'w997766227', 'BOS-V63SN-U44BI-473BL', dc=12, tris='150k', ncmp=4,
     commons='\n     Try Commons search for "Northeastern EXP" / Category:Northeastern University.')

item('columbus-garage', 'Columbus Parking Garage (NEU), Columbus Ave next to ISEC',
     B('columbus-garage'),
     """- OSM: `w29554852` "Columbus Parking Garage" (amenity parking, OSM h 26.7). `replaces = ['w29554852']`.
- BPDA: `BOS-V1V6W-B4ZCE-O387S` covers the garage **and** SquashBusters (`w181014014`, separate agent) — use only the part
  inside your footprint. Roof levels in that model: 13.5–14, 16–19.5 (sloped parking decks / ramps), 22.5 (stair/elevator towers).
- Look (see right side of `research/buildings/isec/mapillary/f6_…` and `f7_…`): buff/tan **precast concrete** spandrel
  bands and piers with long horizontal openings, ground floor with **red-painted metal grilles** and brick base,
  stair/elevator towers, "PARKING" / NEU signage, vehicle entrances (find them in refs/aerial). Top deck with light poles.
- Round-1 version: `src/world/campusSouth/isec.js` (`buildGarages`).""",
     'w29554852', 'w29554852', 'BOS-V1V6W-B4ZCE-O387S', dc=10, tris='60k', ncmp=3)

item('squashbusters', 'Badger & Rosen SquashBusters Center',
     B('squashbusters'),
     """- OSM: `w181014014` "Badger & Rosen SquashBusters Center" (OSM h 15.9). `replaces = ['w181014014']`.
- BPDA: `BOS-V1V6W-B4ZCE-O387S` (shared with Columbus Parking Garage — separate agent `columbus-garage`); use the part over your footprint.
- Real building (2003, Columbus Ave by the garage): squash courts box, brick/metal panel with glazed lobby, signage
  "SquashBusters". Gather refs and model faithfully; coordinate the shared wall with the garage (don't double walls: stop your
  geometry at the shared footprint edge).""",
     'w181014014', 'w181014014', 'BOS-V1V6W-B4ZCE-O387S', dc=10, tris='60k', ncmp=2)

item('renaissance-garage', 'Renaissance Parking Garage, 835 Columbus Ave (by Ruggles)',
     B('renaissance-garage'),
     """- OSM: `w301680529` "Rennaissance Parking Garage" (sic, OSM h 37.5). `replaces = ['w301680529', 'Rennaissance Parking Garage']`.
- BPDA: `BOS-PIYDC-YP7J2-0MC2Q` (address 1125 Tremont). Roof levels: 27.5–30.5 (top deck, sloped), 36.5–38 (stair/elevator towers).
- Large precast parking structure next to Ruggles busway/Renaissance Park. Model decks/ramps visible through openings,
  spandrels, stair towers, entrances, signage. Ruggles station (separate agent) is adjacent: do not build the busway.""",
     'w301680529', 'w301680529', 'BOS-PIYDC-YP7J2-0MC2Q', dc=10, tris='60k', ncmp=3)

item('international-village', 'International Village (NEU residence hall + dining), 1155 Tremont St',
     B('international-village'),
     """- OSM: `w181005838` (outline "International Village", h 80.7), parts `w485216232` (tower, 80.7), `w485216234` (tower, 69.9),
  `w694277702` (33.9), `w694277703` (23.1), `w694277894` (podium, 8.7).
  `replaces = ['w181005838','w485216232','w485216234','w694277702','w694277703','w694277894']`.
- BPDA: `BOS-DRAGL-54J4G-US4FV` (covers all). Roof levels: 5–5.5 (podium), 21.5, 29.5, 34, 44.5, 59, 63, 66.5–67, 71.5.
  OSM heights are too tall; trust BPDA (max ≈ 71.8 m).
- POI: `Cafe Crossing` (≈(38,523)) — claim it (`claimsPois = ['Cafe Crossing']`) and model its frontage.
- Real building (2009, Kallmann McKinnell & Wood/ADD Inc.): stepped towers up to 22 storeys, buff precast + brick with
  green-tinted glass bands and glazed corners, Stetson-style dining podium on Tremont / Melnea Cass, NEU signage.
- Round-1: `src/world/campusSouth/southEnd.js` (International Village block).""",
     'w181005838', 'w485216232', 'BOS-DRAGL-54J4G-US4FV', dc=12, tris='60k', ncmp=4)

item('lightview', 'Lightview (NEU/American Campus Communities residence), 742–744 Columbus Ave',
     B('lightview'),
     """- OSM: `w665636671` (outline "Lightview", 77.1), parts `w694282103` (77.1), `w694282102` (59.1), `w830162726` (podium 8.7).
  `replaces = ['w665636671','w694282103','w694282102','w830162726']`.
- BPDA: `BOS-WYTYL-PXUAN-ZLU71` ("Columbus Avenue Student Housing"). Roof levels: 5.5, 28.5–30, 55 (lower tower top),
  71–72.5, 77 (tower top), up to 80.5 (penthouse/parapet).
- Real building (2018): two connected towers with a patterned facade of light/dark/terracotta panels and irregular
  windows; glazed retail/lobby base on Columbus Ave. Count real floors and panel pattern from photos.
- Round-1: `src/world/campusSouth/southEnd.js` (Lightview block).""",
     'w665636671', 'w665636671', 'BOS-WYTYL-PXUAN-ZLU71', dc=12, tris='60k', ncmp=4)

item('davenport-a', 'Davenport Commons A (NEU residence, courtyard block), 700 Columbus Ave',
     B('davenport-a'),
     """- OSM: `r63926` (multipolygon "Davenport Commons A", 23.1, with courtyard hole(s)) and `w29624725` (same outline as way).
  `replaces = ['r63926', 'w29624725']`.
- BPDA: `BOS-QMVG7-AMJYQ-0RIY4` (roof 8, 21–21.5, 24) and `BOS-UP52D-YQ981-PQ5AC` (19.5–20) — two models over the same block.
- Real (2001, Columbus Ave / Tremont St corner): red brick + tan/buff accent bands, gabled/bay corners, ground-floor
  entrances; part residential townhouses for the community. Count floors (5–6) and bays.
- Round-1: `src/world/campusSouth/southEnd.js` (Davenport block).""",
     'r63926', 'r63926', 'BOS-QMVG7-AMJYQ-0RIY4 + BOS-UP52D-YQ981-PQ5AC', dc=10, tris='60k', ncmp=3)

item('davenport-b', 'Davenport Commons B (NEU residence), 696 Columbus Ave',
     B('davenport-b'),
     """- OSM: `w29714352` "Davenport Commons B" (OSM h 12 est). `replaces = ['w29714352']`.
- BPDA: `BOS-0MYHM-DMLNL-LNSSB`: roof 20–20.5 (main), 24 (towers/gables).
- Sibling of Davenport A (same architecture). Columbus Ave at Camden St.""",
     'w29714352', 'w29714352', 'BOS-0MYHM-DMLNL-LNSSB', dc=10, tris='60k', ncmp=2)

item('columbus-780', '780 Columbus Avenue (NEU residence hall)',
     B('columbus-780'),
     """- OSM: `r15644103` "780 Columbus Avenue" (dormitory, num 788). `replaces = ['r15644103']`.
- BPDA: `BOS-EI3Z3-FU70B-3SPNU` is one model spanning 780 Columbus **and** the Cunard St / St Cyprians Pl rowhouses
  (r15644096, r15644099, r15644100, r15644102 — not yours); use only the part over your footprint (roof ≈ 22 m).
- Real (2002, Columbus Ave at Cunard St, by Ruggles): brick + cast-stone residence hall, ground-floor retail/lobby.""",
     'r15644103', 'r15644103', 'BOS-EI3Z3-FU70B-3SPNU', dc=10, tris='60k', ncmp=2)

item('renaissance-park', 'Renaissance Park (NEU offices), 1135 Tremont St',
     B('renaissance-park'),
     """- OSM: `w29554005` "Rennaissance Park" (sic, office, 33.9). `replaces = ['w29554005', 'Rennaissance Park']`.
- BPDA: `BOS-AXDQP-WRO9T-9JIXD`: roof 36 (main), 40–41 (penthouse), low wing 9.
- Real (~1990s office block on Tremont St by Ruggles/IV): brick + precast with strip windows, entrance on Tremont, NEU offices.""",
     'w29554005', 'w29554005', 'BOS-AXDQP-WRO9T-9JIXD', dc=10, tris='60k', ncmp=2)

item('columbus-716', '716 Columbus Avenue (NEU offices / ResMail)',
     B('columbus-716'),
     """- OSM: `w29650867` (Columbus Ave 716, OSM h 23.1). `replaces = ['w29650867']`.
- BPDA: `BOS-HM1OW-OWA0P-0O05O` ("724 COLUMBUS AV"): roof 25 (main), 26.5–29 (penthouses), low part 5.
- POI: `Northeastern University ResMail` (post office, ≈(324,238)) — claim it and model its entrance/sign.
- Real: former industrial/commercial brick building converted to NEU offices at Columbus Ave & Tremont.""",
     'w29650867', 'w29650867', 'BOS-HM1OW-OWA0P-0O05O', dc=10, tris='60k', ncmp=2)

item('ruggles-station', 'Ruggles Station (MBTA Orange Line / commuter rail / busway) — headhouse + busway canopy',
     B('ruggles-station'),
     """- OSM: `w29803203` "Ruggles" (train_station building, 8.7) and `r20296998` (train_station). `replaces = ['w29803203', 'r20296998']`.
  Currently built by the round-1 `greenline` module (`src/world/greenline/headhouses.js`, `stations.js`) — read-only reference.
  **Keep the Orange Line / commuter rail trench, tracks, platforms below grade and the trains to the greenline module**:
  build only the headhouse, concourse, busway canopies, stairs/escalator enclosures, entrances on Columbus Ave and Tremont/
  Ruggles St side, signage ("Ruggles" MBTA T logo, Orange Line / Commuter Rail), and the bus platforms A/B (OSM rails `platform`
  "Ruggles - Bus - Platform A/B").
- BPDA: `BOS-FACTE-YMDA6-9VYSX` (bbox x −95..83, z 264..441): roof levels 2 (low canopies), 5.5–9.5 (busway canopy /
  concourse roofs, the big ~8–9 m long-span canopy), 13.5–14.5 (headhouse high roof). Also the small `BOS-WUIWB-2TSEX-AHKF6` (2.5 m).
- POIs to claim (inside the station): `Dunkin'` (−2,366), `Ruggles Pizza & Cafe` (13,340), `Bank of America` ATMs
  (`Bank of America@-5,332`, `Bank of America@-18,342`). Bus shelter `w1486700520` (36,335) can be added to replaces if you model it.
- Real (1987, Stull & Lee): long-span barrel/steel-truss canopies over the busway, brick and green-painted steel, glass,
  clock tower/headhouse element. Verify clearance with the greenline module: build with `--only=ground,buildings,greenline,ruggles-station`.""",
     'w29803203', 'w29803203', 'BOS-FACTE-YMDA6-9VYSX', only='greenline,ruggles-station', dc=12, tris='60k', ncmp=3)

item('columbus-cunard-rowhouses', 'NEU rowhouse residences: Columbus Ave 764–778, Cunard St 31–41, 10 Coventry St',
     B('columbus-cunard-rowhouses'),
     """- OSM (all `building=dormitory`): `w405512608` (Columbus 764;768), `w405512616` (772), `w29650876` (774), `w405512613` (776;778),
  `w405512615` (Cunard 41), `w405512611` (39), `w405512610` (37), `w405512609` (35), `w405512614` (33), `w405512612` (31),
  `w181011202` (10 Coventry St). replaces = all of them.
- BPDA: `BOS-N2E3F-DUSNG-T12G6` (774 Columbus, 18.2 m), `BOS-ZWTUI-579IF-ZNYLJ` (10 Coventry, 24.9 m), plus models listed
  by `bpda_prof.mjs` for each id (some rowhouses are only in BPDA as part of larger models — check per id).
- 19th-c. South End bow-front brick/brownstone rowhouses (4–5 storeys, mansard or flat roofs, stoops) used as NEU housing.
  Use the kit's `brickRow` / `brownstone` styles or better private textures; model bow fronts, stoops, cornices, mansards,
  per-house colour variation exactly as photographed.
- HEIGHTS: OSM says 12 m (est) — WRONG. BPDA (`BOS-EI3Z3…` slice / per-id `bpda_info.py`) gives ≈17–17.5 m for the Cunard
  rowhouses; use BPDA per house. Neighbour 780 Columbus (r15644103, done) sits at the Columbus/Cunard corner — match its
  party walls; see `research/buildings/columbus-780/compare-f1-cunard-1820791735786569.png` for a view down Cunard St.""",
     'w405512608', 'w405512608 w405512616 w29650876 w405512613 w181011202 w405512615', 'see bpda_prof.mjs per id', dc=12, tris='60k', ncmp=3)

item('tremont-west-1013-1055', 'Shop block: Tremont St west side 1013–1055 (between Burke St and Cunard/St Cyprians)',
     S('tremont-west-1013-1055'),
     """- Shop block module (see ARCHITECTURE.md "Shop block module"). `meta = { name: 'Tremont St 1013–1055 (west side)', region: 'columbus' }`.
- `claimsPois`: `Sun rise Chinese Food`, `Ali's Roti`, `Elegance Salon`, `Bangkok Pinto`, `T&J Nails Design`, `iWorld Accessories`,
  `Streets Boutique`, `Peña's Market` (all ≈ x 274–314, z 345–375). Add real unmapped shops seen in imagery.
- This block also rebuilds the building fronts (`replaces`): `w405512908` (1013;1015), `w405513101` (1017), `w29619170` (1021),
  `w405512802` (1023;1025), `w405512818` (1027), `w405512787` (1029), `w405512643` (1031;1033), `w29616760` (1035;1039),
  `w405513075` (1041;1043), `w405513126` (1045;1047), `w405512915` (1049;1051), `w405512753` (1053;1055), `w405512702` (4 Burke St).
  BPDA: `BOS-LIWXS-JBUEM-8VKPT` (1035–1039, 19.7 m), `BOS-M50DT-9BJKW-LRUA3` (1023–1025, 15.6 m), `BOS-ZUDC9-9D4XT-MESDD`
  (1045–1047, 17.5 m) — check others per id.
- Model each storefront 1:1: sign text/colours, awnings, glazing, doors, upper-floor brick rowhouse facades, roofline.
  Night: lit signs & shop interiors.""",
     'w29616760', 'w29616760 w405512802 w405513126', 'see bpda_prof.mjs per id', only='tremont-west-1013-1055', dc=12, tris='60k', ncmp=3)

item('tremont-971-981', 'Shop block: Tremont St 971–981 (Papa John\'s, Quick Pick, Subway) near Davenport Commons',
     S('tremont-971-981'),
     """- `claimsPois`: `Papa John's` (427,256), `Quick Pick` (420,262), `Subway` (401,280, Tremont St 981).
- Buildings (rebuild fronts, `replaces`): `r15643915` (971), `r15643914` (973), `r15643913` (975), `r15643912` (977), `r15643911` (979),
  `r15643910` (981). BPDA: `BOS-N7CFN-TFZZF-J5TNC` (977–979B, 16.1 m) and per-id via bpda_prof.mjs.
- Optional site element: Frederick Douglass statue/memorial (OSM artwork ≈(451,290), Frederick Douglass Square at Tremont/Hammond)
  if it sits on your block face; otherwise note it in your report.""",
     'r15643912', 'r15643910 r15643912 r15643915', 'see bpda_prof.mjs per id', only='tremont-971-981', dc=12, tris='60k', ncmp=2)

item('tremont-east-980-1012', 'Shop block: Tremont St east side 980–1012 (Ba Kala\'O Kitchenette …)',
     S('tremont-east-980-1012'),
     """- `claimsPois`: `Ba Kala'O Kitchenette` (382,334, Tremont 1002). Add real shops seen in imagery.
- Buildings (rebuild fronts, `replaces`): `w29738083` (980–984), `w830470853` (988), `w407834029` (990;992), `w29611472` (994;996),
  `w407833902` (998), `w29716534` (1002), `w813966377` (1008;1012). BPDA: `BOS-T4TLU-2E4Q1-VADQO` (980, 11.1 m),
  `BOS-MNCV0-HDNS1-C0CWL` (994–996, 17.3), `BOS-0DHGS-1ERHT-4YSL7` (1002–1004, 12), `BOS-KMZUJ-AW970-6PZBN` (1008–1012, 15.8).""",
     'w29716534', 'w29738083 w29611472 w29716534 w813966377', 'see bpda_prof.mjs per id', only='tremont-east-980-1012', dc=12, tris='60k', ncmp=2)

item('tremont-985-995', 'Tremont St 985–999 block (west side, Coventry St to Burke St) + 748–752 Columbus Ave',
     B('tremont-985-995'),
     """- OSM: `w29942163` (Tremont 985–995), `w29739508` (Columbus 748), `w405513085` (750), `w405512918` (752).
- BPDA: `BOS-OY6WW-75ZT7-BE5CK` (985–999 Tremont, 14.6 m), `BOS-YHMLE-X1WHL-0AYE3` (750 Columbus, 14.4 m).
- Model faithfully (commercial/residential brick; check imagery for storefronts and claim any POIs you find via `claimsPois`).""",
     'w29942163', 'w29942163 w29739508', 'BOS-OY6WW-75ZT7-BE5CK + BOS-YHMLE-X1WHL-0AYE3', dc=12, tris='60k', ncmp=2)

item('st-cyprians-church', "St. Cyprian's Episcopal Church + St Cyprians Pl / Empire Insurance (1065 Tremont) block",
     B('st-cyprians-church'),
     """- OSM: `w29742290` St. Cyprian's Episcopal Church (BPDA `BOS-R19WQ-NHZN9-XJAPQ`, 12.1 m), `r15644098` Empire Insurance
  office 1065–1067 Tremont (BPDA `BOS-U45BP-G2T6E-4RIIO`, 23.5 m), `w29861347` + `w405513143` (22/24 St Cyprians Pl, BPDA
  `BOS-P20QQ-P93LL-C3VQY`, 9.8 m), `w1157241769` (164,360). replaces = all.
- Church (1924, Gothic Revival, brick/stone with tower) — model the tower, tracery windows, entrance.""",
     'w29742290', 'w29742290 r15644098 w29861347', 'BOS-R19WQ-NHZN9-XJAPQ', dc=12, tris='60k', ncmp=2)

item('roxse-homes', 'Roxse Homes (1030–1070 Tremont St) affordable-housing complex',
     B('roxse-homes'),
     """- OSM: `w29626021` "Roxse Homes" (30.3), `w29558322` (low wing). BPDA: `BOS-6W1H0-JF9GP-W346T` (26.8 m), `BOS-9D6PB-VTCHX-696UD`
  (10 m), `BOS-RXMBO-G87JU-9O35D` (9.1 m). replaces = ['w29626021','w29558322'].""",
     'w29626021', 'w29626021 w29558322', 'BOS-6W1H0-JF9GP-W346T', dc=10, tris='60k', ncmp=2)
