# Dispatch tracker (main lead)
| slug | region | agent | status |
|---|---|---|---|
| mfa | fenway | afdc502a2b9b68010 | ACCEPTED (r3) |
| wit-525-huntington | fenway | a2b9c937625d7a751 | ACCEPTED |
| massart-tree-house | fenway | ae8b0b9bf3a58043e | ACCEPTED (r1) |
| isec | columbus | a9a2a36fbe587ada4 | ACCEPTED (r3) |
| snell-library | core | ae6f32f9f38969ecb | ACCEPTED (r2) |

| richards-hall | core | aec49f856d5e95e43 | ACCEPTED (r2) |
| exp | columbus | a05c458e2ee1add51 | ACCEPTED (r3) |
| isec-bridge | columbus | ae77d63ab6b94b3b8 | ACCEPTED (stair-head r2 + beds removed, 8 calls) |
| ruggles-station | columbus | aa4bc751daba1c3d3 | ACCEPTED (r2) |
| ell-hall | core | ac3a66e99d46dae41 | ACCEPTED (r4, lobby vestibule) |
| hayden-hall | core | a42295bed86046e99 | ACCEPTED (facades unverified) |
| site-core | core | a4183488aec86f95c | gateway, Centennial, paths, Egan surroundings ACCEPTED; husky-statue ACCEPTED r5 (in-lobby check after lane B Ell merge) |
| dodge-hall | core | a1e12ab4b39acdda3 | ACCEPTED (r2) |
| huntington-497 | fenway | ae4c50526e58143bb | ACCEPTED (r2) |
| wit-555-huntington | fenway | a513f37d4d58bee6a | ACCEPTED (r2) |
| wentworth-quad | fenway | a878708d4e440b534 | ACCEPTED (r2) |

| speare-hall | north | a2fbe79a30f44cfd8 | ACCEPTED (r2) |
| rotc-335-huntington | north | ae81328e75eec6be5 | ACCEPTED (r2) |
| stetson-west | north | ae00ee7edbd3ac070 | ACCEPTED |
| stetson-east | north | aac798e73ec6c0bd7 | ACCEPTED (r2) |

| international-village | columbus | a31364e490ee1fe8f | ACCEPTED (r2) |

| symphony-hall | east | ae56d9be0fa5b6a73 | ACCEPTED (r2) |
| horticulture-hall | east | a2165c2c3d2ddfc84 | ACCEPTED (r2+polish) |
| huntington-263-289-north | east | a2468d802b86eacca | ACCEPTED (polish pending seam) |

| 337-huntington | north | abd6a17b89afb77db | ACCEPTED (r2) |

| west-village-h | westvillage | aee8f967e68429c2e | ACCEPTED |
| marino-center | westvillage | a3c5a9a054cb21599 | ACCEPTED (r3) |

| west-village-a-north | westvillage | adc3642f7cd5b5b8f | ACCEPTED (r3 + party wall + wvBand) |

## Queue
- westvillage: west-village-a-south, west-village-c, west-village-e, west-village-g, west-village-f, knowles-center, cabot-center, shillman-hall, ryder-hall, nightingale-hall, lake-hall, 407-huntington, rubenstein-hall, west-village-garage, holmes-hall, meserve-hall, kariotis-hall, dockser-hall, stearns-center, cargill-hall, barletta-natatorium, heating-plant, burstein-hall, westvillage-landscape, westvillage-campus-shops (last)
- east: ymca, huntington-avenue-theatre, the-lyra, symphony-plaza-west, symphony-plaza-west-shops, symphony-plaza-east, symphony-plaza-east-shops, matthews-arena-site, then rest per research/regions/east.md
- north: 319-huntington, 313-315-huntington, 309-311-huntington, 303-307-huntington, speare-stetson-quad, sb-huntington-317-331, sb-huntington-303-315, huntington-gainsborough-corner, gainsborough-50-58, sb-gainsborough-corner, levine-hall, st-stephen-97-115, st-stephen-87, light-hall, fenway-center, st-stephen-72-88, hillel, catholic-center, kerr, melvin, cushing, cahners, 114-fenway, 140-the-fenway, smith, kennedy, hemenway-115, asian-american-center, 142-148-hemenway, hemenway-141-149, 153-hemenway, loftman, jefferson, burton, reynolds, chandler, 204-hemenway, gainsborough-88-98, hemenway-114-128, fenway-80-84, fenway-60-74
- fenway: engine-37, fens-gatehouses, annunciation-cathedral, mfa-garage, smfa, evans-way-tudbury, louis-prang-row, gardner-museum, wit-ceis, wit-beatty, wit-annex, wit-ira-allen, wit-tansey, ward-st-headworks
- columbus: renaissance-garage, davenport-a, davenport-b, columbus-780, renaissance-park, columbus-716, tremont-west-1013-1055, tremont-971-981, tremont-east-980-1012, columbus-cunard-rowhouses, tremont-985-995, st-cyprians-church, roxse-homes
- core: curry-student-center, blackman-auditorium, egan-research-center, raytheon-amphitheater, snell-engineering-center, dana-research-center, mugar-life-sciences, forsyth-building, latinx-student-cultural-center, robinson-hall, hurtig-hall, cullinane-hall

Region leads (resume for reviews): core a6dee6a51b7a3806f, fenway a2a4a91e4ead5b476, columbus ad329504abae87ce6, north adf7fe3f0bdd393eb, westvillage a0294eacd096ea766, east adc7b5fbcdde52b54; model lead a09708f9bc49165e6
Policy: up to 4 building agents per ready region (user asked for more parallelism).

HOLD (id overlap fixes pending): east items on Huntington north side / Gainsborough corner (east dropping); north dropped gainsborough-88-98, hemenway-114-128. Run tools/check-overlaps.py before launching.
- model lead a09708f9bc49165e6: interim report in; batch_specs still running (~41/140). Re-run batch_specs later for east/north/westvillage briefs.
- PROMPT NOTE: tell building agents: re-running fetch_mapillary.py deletes the previous raw images; use --keep-old when re-fetching. batch_specs now only creates new folders.
- Spec packs complete for all briefs with OSM ids (model lead batch 2 DONE). No-id briefs (shop blocks/sites: mass-ave-church-park-shops, mass-ave-stbotolph-columbus-shops, matthews-arena-site, symphony-plaza-east-shops, westland-ave-shops, sb-gainsborough-corner, sb-huntington-303-315, sb-huntington-317-331, westvillage-landscape): tell agent to run fetch_mapillary.py on a neighbour id or aerial.py --rect. Zero-photo packs: symphony-plaza-west-shops, symphony-rd-south, symphony-station-headhouses (use Commons).
- core: hidesAreas export added to main.js (2026-12-16)

| lightview | columbus | a4fd98c903ef824db | ACCEPTED |
| columbus-garage | columbus | a42f0c98041920c59 | ACCEPTED (r1) |
| 331-huntington | north | acd91f38f019830f4 | ACCEPTED (r2) |
| edwards-rodgers | fenway | a1819bf9d1eae5211 | ACCEPTED (r1) |
| west-village-b | westvillage | a56b5fe78ad69c82f | ACCEPTED (r2) |
| marino-huntington-shops | westvillage | a6be7383611c148ff | ACCEPTED (r1, auto) |
- NOTE: CPU load ~40; holding total at ~30 agents. TODO after westvillage-landscape lands: disable campusSouth/landscape.js scatter in westvillage region.
| nec-jordan-hall | east | a7b1a2cdf972b3791 | ACCEPTED (r1) |
| squashbusters | columbus | aff2fbbd33fae5b92 | ACCEPTED (r1) |
- LATER (greenline pass): track cut ~30 m too wide on the Snell side near the ISEC bridge (greenline/corridor.js).
- 10:15 shot.mjs global browser semaphore (4 slots) added; broadcast to all agents. Machine: load 75, RAM 14/15 GB. HOLD new launches until load < 40.
| churchill-hall | core | ad1b60656e2c513da | ACCEPTED |
| east-village | east | a54234860f7429e7c | ACCEPTED (Blender; nit: tower glass paler) |
| willis-hall | westvillage | a0cb11e084cc75122 | ACCEPTED (r1) |
- 10:17 load back to ~11 / RAM 5 GB after the semaphore; launches resumed.
| behrakis-center | westvillage | a9177514f85fdd0bc | ACCEPTED (r2, auto) |
| 327-huntington | north | aafbb287bc75c8ddf | ACCEPTED (r1) |
| engine-37 | fenway | aa35cff88cfa0950e | ACCEPTED |
| fens-gatehouses | fenway | adda26960e18ed669 | ACCEPTED (r2) |
| curry-student-center | core | a93dd38fdac08d78a | ACCEPTED (r2) |
| blackman-auditorium | core | ac2e88d9fd1e75ab7 | ACCEPTED (facades unverified) |

TODO kit: facadeKit glass role day-emissive (0.32 toward #9fb4c8) washes out dark glass (westvillage lead); consider a per-material emissive override.
| west-village-a-south | westvillage | a3edbd46364064b48 | ACCEPTED (r2, auto) |

NOTE 10:30Z: ALL agents hit 5h usage limit (resets 14:50 UTC). Resume every non-accepted agent via SendMessage after reset; pending reviews: isec r2 -> columbus lead, rotc-335 -> north lead (reveal kit fix already live; tell agent private wallW optional).
NOTE 17:15Z: limit reset; all agents resumed.
DONE 17:20Z: greenline/corridor.js skips legacy Ruggles hall+busway canopy when w29803203 overridden. Still TODO: trench width / SW open cut at Ruggles; cut too wide near ISEC bridge.
| annunciation-cathedral | fenway | aff51cb821ad84c00 | ACCEPTED (r2) |
| robinson-hall | core | a76ba5a99615969ea | ACCEPTED (r2, NW/NE unverified) |
| renaissance-garage | columbus | a5084be3db16ac7c6 | ACCEPTED |
| ymca | east | a14a42fb5fce02edb | ACCEPTED (r2) |
| the-lyra | east | a76d36029475e3f2d | ACCEPTED (r2) |
| smfa | fenway | a0b8dc52cbcfd0cbd | ACCEPTED |
| davenport-a | columbus | acdb9edb212480ee9 | ACCEPTED (Blender r2) |
| davenport-b | columbus | a90ba5cfeeff7a75d | ACCEPTED (r2) |
TODO east: 271 Huntington roof 8.5 m (BPDA) vs Cohen Wing parapet 9.4 m at seam; photo shows no step -> east lead to resolve.
DONE 17:30Z: streetscape honors ctx.siteKeepOut (park trees, open-campus trees, path furniture); legacy campusCore buildSite + Krentzman/Centennial labels disabled (ctx.legacyCoreSite to re-enable).
| 319-huntington | north | a3e204f756868ed70 | ACCEPTED |
NOTE: ell-hall agent reopened (accepted) to add lobby vestibule for King Husky.
| west-village-c | westvillage | aa591a38b7be264b6 | ACCEPTED (r2) |
| 313-315-huntington | north | a46a3532b9532c8b9 | ACCEPTED (r2) |
| 309-311-huntington | north | af9e2144dfa9ec4c5 | ACCEPTED |
| west-village-e | westvillage | a1e18adbb65cc6fa1 | ACCEPTED (r2, auto) |
| columbus-780 | columbus | a2c157e696c167f69 | ACCEPTED |
- POLISH later lightview: white floor bands thinner (~0.35 m); SW face of low block brick tone may be lighter/buff in sun.
| 303-307-huntington | north | aad4bf74f6294314a | ACCEPTED |
| west-village-g | westvillage | aa970a25906ee84bf | ACCEPTED |
- NOTE: launch sb-huntington-317-331 once 319-huntington lands (north lead).
- POLISH later edwards-rodgers: portal frontispieces slightly heavy/tall.
| gardner-museum | fenway | af519913a6112a6e2 | ACCEPTED r2 (12 calls, 12.8k) |
- 2026-12-17 00:12 UTC: machine restarted after 5h limit (reset 22:10). All agents resumed via SendMessage.
- speare-hall, isec-bridge, edwards-rodgers, rotc-335 housekeeping/polish DONE (agents finished). speare: compare-f2/f7 predate reveal fix (minor).
- POLISH later wentworth-quad: lamp posts olive-bronze not black; ground-floor windows by entrance slightly small.
| egan-research-center | core | a40424e76928ce725 | ACCEPTED (r2) |
| huntington-avenue-theatre | east | ab2f1fe518c824708 | ACCEPTED (r2) |
| renaissance-park | columbus | a3e7aa0d2dc34c09c | ACCEPTED r1 (polish: brick #b07262) |
| mfa-garage | fenway | aea9ca2916cb32413 | ACCEPTED (nit: brick lighter/less red) |
| columbus-716 | columbus | a1ea3e1323a63a233 | ACCEPTED (Blender r2; opt: Benton base stone) |
| raytheon-amphitheater | core | a77e108894e6c4c35 | ACCEPTED |
| symphony-plaza-west | east | af79d21b29b5490af | ACCEPTED |
- POLISH later massart-tree-house: copper hue R:G +10% (more orange-red). Fenway lead: mfa-garage is running (aea9ca2916cb32413).
| evans-way-tudbury | fenway | ae4a21edf16cbd863 | ACCEPTED r3 (Blender) |
- core lead changed core _kit glass atlas (mix of reflections/dark interiors/blinds) 2026-12-17; affects all core buildings.
- POLISH later isec: NE face still reads dark slate in shade vs light warm grey (#a9a6a0-ish) in f7 sun; blue ribbons too saturated (target ~#3c5f8a). f7b compare is a rooftop oblique, not the street pose.
| west-village-f | westvillage | a38e892db35a62cdc | ACCEPTED |
| knowles-center | westvillage | a7bed22bde363568b | ACCEPTED (r2) |
| symphony-plaza-east | east | a140d33464e6b9fbe | ACCEPTED (Blender r3) |
| nec-gainsborough-33 | east | a2b90e889af746798 | ACCEPTED r2 (Blender) |
| tremont-west-1013-1055 | columbus | a34b966fcf1fbb2a9 | ACCEPTED |
| speare-stetson-quad | north | a33c9b3f3a29c08ef | ACCEPTED |
- sb-huntington-303-315 brief note: centre shop at 303-307 is 'sprout' (Nov 2026); Huntington Wine & Spirits is #301 in corner bldg.
| huntington-gainsborough-corner | north | a60d95e2456754381 | ACCEPTED |
| snell-engineering-center | core | a7dd7b01dfc5a8693 | ACCEPTED r2 |
| louis-prang-row | fenway | a89ec615c37aa5a56 | ACCEPTED (r2) |
| st-cyprians-church | columbus | a29c62388832fa857 | ACCEPTED (Blender r1) |
| dana-research-center | core | a651c7389ce8120ee | ACCEPTED (r2) |
| cabot-center | westvillage | a19d238bc1a8ecd41 | ACCEPTED (Blender) |
- POLISH fens-gatehouses: GH1 barred windows ~30-40% too small (wider, heavy lintels right under eaves); rubble slightly warmer orange-brown.
- POLISH annunciation-cathedral: corner tower stages read slightly low from NW oblique. Tip: raise AT1 (18.2 m) in tower block; already 21.6 m vs BPDA 20.1–20.9, so prefer leaving.
| hastings-hall | east | aa996c526a896bd05 | ACCEPTED r2 (11 calls, 18.7k) |
| ss-roads-markings | streetscape | a98c9b6b24b49d458 | accepted r3 |
| ss-greenery | streetscape | ad80b33ee8e8fd4a2 | accepted r3 |
| ss-signals-signs | streetscape | a437545989fd07bcf | accepted r3 |
| ss-lamps-furniture | streetscape | a96ac9576ab045d2c | accepted r3 |
| ss-greenline-track | streetscape | aea26efe4dadd4cca | accepted |
| ss-fences-railings | streetscape | afee7216fe6978169 | accepted |
| ss-bus-stops | streetscape | ac1c6a96062cd20c9 | accepted |
- streetscape lead: a2db5f8de06dab8e8
| shillman-hall | westvillage | a932872040a5689ec | ACCEPTED (Blender; glass+brick tweak done) |
| huntington-270-280 | east | a409ad02144809205 | ACCEPTED (Blender) |
| columbus-cunard-rowhouses | columbus | a7687fea1707a753a | ACCEPTED (Blender r1) |
| ryder-hall | westvillage | abae4051ba76f8a41 | ACCEPTED (Blender; mat follow-up: pyramid glass, brick recheck) |
| wit-ceis | fenway | aed5f2fdfbf5ac799 | accepted |
- TOOL: compare-aerial game half often rotated/scaled vs ortho (319, 313-315). Curry agent got it right by shooting top-down over aerial.py rect and resizing — fix compare tool or document in SKILL.md.
- TOOL: compare.py --slug renders 1280x720 (violates 960x540 rule); agents use --ref/--game.
| nightingale-hall | westvillage | a129ea07594cbc827 | ACCEPTED (z-fight trim fix) |
- POLISH west-village-f: lawn-face glass too pale/blue (~#2a3742), windows staggered not regular.
| mugar-life-sciences | core | abae0942ad5398049 | ACCEPTED (10 calls, 34.3k) |
| sb-huntington-317-331 | north | af5e6a8e26ba484d8 | ACCEPTED |
| lake-hall | westvillage | adaff8ce4c5e0181b | ACCEPTED (z-fight was a stub+GLB pipeline artifact, fixed) |
- LATER: sign-only addition on ROTC-335/337 stretch (black '...ngton ... shop' panel + vertical realty sign), per north lead.
| sb-huntington-303-315 | north | a8b4339be4293d123 | ACCEPTED (Blender) |
| gainsborough-50-58 | north | a5d2795ed5e149d1b | ACCEPTED (Blender; polish: rear-yard lawn hidesAreas) |
| sb-gainsborough-corner | north | aad9fedcb3b8187ef | ACCEPTED (Blender; reshoot two-saints/realty with context next touch) |
- LATER east: South End rows queued last (st-botolph-east-row, albemarle-blackwood, wellington-st, claremont-park). Cumberland St 17-31, Greenwich Park 20-40, Columbus Ave 537-569 stay legacy for now; revisit after all queues are done.
| forsyth-building | core | a8cb8e960975f0064 | ACCEPTED (12 calls, 26.3k) |
- POLISH dana-research-center: canopy fascia thicker (~0.5-0.6 m box); SW slot glass ~1.3 m wide.
| 407-huntington | westvillage | a1969bbf5fb0064aa | ACCEPTED (12 calls, 34.1k) |
| fenway-center | north | a7dd2c963ce9e0153 | accepted r3 (SE fence + door gap) |
| wit-beatty | fenway | ae7ff2c52b1a3efd8 | accepted |
- 2026-12-18 16:00Z: ALL agents resumed with the Blender switch (research/dispatch/BLENDER_SWITCH.md).
- QUEUED fenway (dispatch when load allows, <~25 running): wit-annex, wit-ira-allen, wit-tansey, ward-st-headworks (briefs have Blender notes).
- NOTE speare-stetson-quad: .blend predates the sign-atlas fix (JS canvas). Re-import (BLENDER_SWITCH steps 1-3) before the first Blender edit. POLISH rotc-335: areaway railing at the basement doors (Blender).
- NOTE cabot: JS door already at u≈15.7 (dr0 14.75 / dr1 16.65); the Blender annex door must match. westvillage nits fixable per material when touched: Knowles strip glass, F lawn glass, Marino/C/H dark glass.
- QUEUED east: huntington-263-289-north seam fix (Blender shopblocks/huntington-263-289-north.blend): Huntington-front parapet to 9.4 m plus Cohen cream band #ece6d6 (7.75-9.4) over the last 2 NE bays; roof deck stays 8.5 m; compare-seam. symphony-hall unchanged.
- POLISH isec: skylight tint, NE panel tone (Blender). QUEUED columbus: tremont-985-995, roxse-homes, shopblocks tremont-971-981, tremont-east-980-1012 (Blender briefs ready).
- DONE 2026-12-18 laneB requests: ell-hall vestibule removed (outline colliders, 3 door gaps open); snell-library party walls hidden and not colliders (upper parts kept); curry main|West Addition (u=0, v 10.6..41) and main|E1 colliders removed. .blends re-imported.
- streetscape/POI TODO: red 'Northeastern University / Renaissance Park' pylon at the Tremont/Melnea corner (freestanding).
- 20:58Z: 35 agents hit the 5h limit (~19:xx); all resumed after the 20:00Z reset; shot queue cleared.
- TODO tools: .claude/skills/photo-to-model compare.py --slug shoots 1280x720; should be 960x540.
- 2026-12-18 GLB colour-space fix (glb.js restore()): linear kit maps + north brick shader patch restored by stamp/name/Material_<i>. Agents: keep material names, never compensate colours in Blender; maps re-encoded to sRGB in Blender need custom prop neuMapSRGB=1.
- Kit TODO (from gainsborough-50-58): profiled-cornice part (north kit); glb2blend option to split objects into named parts.
| wit-annex | fenway | ae004e0bcff0454eb | accepted r1 |
| wit-ira-allen | fenway | a55e05d7d355ee025 | ACCEPTED (9 calls, 23.8k) |
| tremont-985-995 | columbus | ae1b0d2fe6138412e | accepted (scope cut: non-NEU simple) |
| roxse-homes | columbus | a5383e6c46ae8c7fe | accepted (recess polish pending) |
- Tools TODO: shared multi-pose shot script (see .agent/fenway-center/multi.mjs) to cut shot-queue CPU.
| wit-tansey | fenway | a8762d6efdbbebe3c | accepted r1 |
| symphony-plaza-east-shops | east | ac4ce0a5443610ba4 | ACCEPTED (2 calls) |
| huntington-263-289-north (seam fix) | east | acd2d76911ba38104 | ACCEPTED (opt: parapet return 1 bay on Gainsborough) |
| tremont-east-980-1012 | columbus | af2c3ad40c8e56c54 | accepted (scope cut: simple) |
| rubenstein-hall | westvillage | a04238db19bf5607f | accepted |
| holmes-hall | westvillage | a1b658d86186cfe07 | accepted r2 |
| hurtig-hall | core | a9f8ab1bbbec78eb7 | ACCEPTED (10 calls, 27.7k) |
| meserve-hall | westvillage | a73f657bfd556f377 | accepted |
| west-village-garage | westvillage | a2b9ed70e96a4acda | accepted r2 |
| nec-slpc | east | ab34dec66744fbf6b | accepted (simple scope) |
| latinx-student-cultural-center | core | a7454ff47d4dd5acf | accepted r2 |
| mass-ave-352-374 | east | abf914b55c897f6df | accepted (simple scope) |

## POLISH notes (non-blocking)
- husky-statue (core lead, r5): gold nose -> small rounded wedge with nostrils tapering into ridge strip; shallow almond eye sockets at the stop; flatten ruff cheek lumps so jaw line shows; muzzle +5–10% length. Do when a real reference photo is available or with the Ell interior check.
- east-village: tower glass paler silvery-grey with light mullions.
- fences-railings: underpass ring band sits just under the top rail, not at the bottom.
| cullinane-hall | core | adeeaec49509446b4 | accepted r2 |
| levine-hall | north | a83e2fcb4dbc84360 | accepted |
- gardner-museum: Y slightly stronger; projecting white porch at north entrance; banner to current purple/yellow art; better Evans Way pose.
| ward-st-headworks | fenway | a22282368e4ecbb4e | accepted (simple scope) |
| tremont-971-981 | columbus | ab54bf5f4599fd199 | ACCEPTED (12 calls, 25.9k) |
- wit-ira-allen: browner brick; horizontal channel rustication on basement; ground-floor windows slightly smaller.
- POLISH fenway palette: wit-annex + wit-ira-allen brick → darker brown-red; annex Gothic frontispiece relief; tansey upper panels → greyer taupe #8f8274; ground lawn (not brick) around tansey.
- POLISH fenway: wit-beatty pavilion glass slightly milky, upper spandrels read flat; wit-ceis west frame panels cream → silver-grey.
- FOCUS 2026-12-19 (user): render/realism only for core NEU campus (Snell–main gate–Curry loop + quad). Fenway queue on hold (ward-st-headworks, annex-porch-block).
- SCOPE 2026-12-19 (user): fine detail ONLY for NEU main-campus buildings. Everything else (shop blocks, Mass Ave, Tremont, Columbus non-NEU, Fenway, NEC, hotels) = simple: correct massing/height/colour/basic window rhythm, 1 compare, no fix rounds for detail.
| kariotis-hall | westvillage | a2282af09113a7d7b | accepted |
| dockser-hall | westvillage | a2e058221f3b36b8a | accepted |
| matthews-arena-site | east | a60e12d90831f5f1b | accepted (simple scope) |
| stearns-center | westvillage | a5f8b8c9b5a363a11 | ACCEPTED |
| cargill-hall | westvillage | ab308ba05c8871f59 | ACCEPTED |
| barletta-natatorium | westvillage | — | PAUSED (partial WIP on main; resume) |
| burstein-hall | westvillage | — | BUILT, awaiting lead review (identity unconfirmed: 444-452 Huntington shop block) |
| heating-plant | westvillage | — | PAUSED (partial WIP on main; resume) |
| westvillage-landscape | westvillage | — | OPEN (not started) |
| westvillage-campus-shops | westvillage | — | OPEN (barely started; simple scope) |
- HANDOFF 2026-12-20: lane A main session stopped; see LANE_A_HANDOFF.md.
| columbus-garage-walk | columbus | a3ce0a97723b3f39d | IN PROGRESS: walkable route from the 795 Columbus door to the mesh-caged rail footbridge; vehicle entrance sealed (owner photos 2026-12, gitignored refs) |
| swc-playground | columbus | a3cbd0c8adab4794c | ACCEPTED 2026-12-22 (90b0e2f) |
| egan-court-truckdock | core | a4183488aec86f95c | IN PROGRESS: courtyard behind Curry/Snell gets one winding path (no stairs), sunken truck dock with trucks, sculptures and pond (owner photos 2026-12, gitignored) |
| snell-curry-court | core | a9cdf385d677d0887 | IN PROGRESS: courtyard between the Snell entrance and the Curry entrance (curved granite stairs, ADA ramp, planters, islands); owner photos 2026-12, gitignored |
| snell-undercroft | core | ad324195e2771237b | IN PROGRESS: open Snell Library's undercroft (it is solid now), entrance steps, ramp, #LIKEAHUSKY column, Lower Level classroom door (the interior stays lane B's); owner photos 2026-12, gitignored |
| isec-exp-landscape | columbus | af5013c05e0497ff6 | IN PROGRESS 2026-12-22 (owner photos: EXP terrace, bridge link, ISEC planting, Columbus frontage) |
