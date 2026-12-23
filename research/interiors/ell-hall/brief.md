# Ell Hall interior: building brief (lead: Ell Hall lead, lane B)

> **r3 (2026-12-22) in progress:** NU tunnel Curry → Ell, Ell Ground Floor, the two lobby ↔ tunnel stairs and the lobby
> rework from the user photos: see `r3-brief.md` (zones tunnel / ground / stairs / lobby, open user questions Q1–Q4).
> Level naming per the Ell directory (U9): the lobby is the **First Floor**, the tunnel level the **Ground Floor** ("B");
> the "level 2" wording below is r1/r2 text.

Scope: level 2, the entrance level reached from Krentzman Quad (main floor at y 1.75). It covers the **lobby** with King
Husky, the **Blackman Auditorium foyer** behind the lobby doors, and the **main corridors**.
Status: **ACCEPTED (r2, 2026-12-18): lobby, foyer, corridors and materials all ACCEPTED by the lead**; packet-constrained layout. The pipeline works end to end (georef → Blender → GLB → runtime →
build, no page errors), and the lobby shell is in place. The official Blackman venue packet was obtained, but it contains
**no drawing of Ell's lobby, foyer or corridors** (only a seating chart and a not-to-scale auditorium/stage schematic), so
there is still no metric plan of level 2. The lobby is fixed by the exterior + photo003; the foyer and corridors are
inferred, now constrained by the packet (topology) and the BPDA Blackman block (width, axis). Zone briefs are final (r1).

## 1. Sources
### Official plans (step 1)
| what | URL | result |
|---|---|---|
| Event Venues, Performance Spaces (lists Blackman, links its venue packet) | https://eventvenues.sites.northeastern.edu/performance-spaces/ (same text: `?p=14402`, `?p=14039`, `?p=14466`) | text only: Blackman in Ell Hall, 953 seats (614 orchestra, 335 balcony); "Sacred Space, Ell Hall, Floor 2" |
| **Blackman Venue Information Packet** (updated 10.21.24, 13 p.) | https://eventvenues.sites.northeastern.edu/files/2024/10/Blackman_Packet.pdf → `https://bpb-us-e1.wpmucdn.com/sites.northeastern.edu/dist/1/564/files/2024/10/Blackman_Packet.pdf` | **obtained** 2026-12-18 (1.98 MB, real PDF; the earlier copy was a 0-byte file). Local: `research/raw/interiors/ell-hall/Blackman_Packet.pdf`, pages `packet/p-NN.png`, embedded images `packet/img/` (reference only). p11 seating chart (orchestra A–V, balcony AA–JJ), p12 auditorium/stage schematic, p13 stage detail. **No Ell lobby/foyer/corridor drawing.** Schematic is NOT to scale (see §2) |
| Other Event Venues PDFs (WP media API, all 30 PDFs listed) | `https://eventvenues.sites.northeastern.edu/wp-json/wp/v2/media?mime_type=application/pdf` | none for Ell Hall (Ballroom, Afterhours, McLeod, Indoor Quad, West Addition, 2nd Floor Suites = Curry; Fenway Center, East Village, EXP, Egan, ISEC, Cabral, Alumni Center) |
| Event Venues images | `…/files/2025/03/Ell_For-Circle.jpeg` (exterior), `…/2024/11/Northeastern-Blackman-Auditorium-FPO-1.jpg`, `…/2022/07/blackman_auditorium-1.jpg` (hall, from the stage) | obtained, © Northeastern, reference only (`photos/ev_*`): renovated hall, red seats, light-wood slat walls. No lobby/foyer view |
| NEU digital repository: "Construction of Ell Hall and its auditorium" | https://repository.library.northeastern.edu/files/neu:169180 | HTTP 403 from the server (not the proxy) |
| NU History photo site (DRS front end) | https://nuhistory.library.northeastern.edu/item/neu:202964/ (King Husky, ca. 1962) | metadata only; search API returns "An unknown error occured.403" (DRS backend) |
| www.northeastern.edu campus map | https://www.northeastern.edu/campusmap/ → experience.arcgis.com | exterior map only (r0); host `experience.arcgis.com` is blocked by the proxy (2026-12-18), not pursued |
| Facilities | https://facilities.northeastern.edu/ → pref.northeastern.edu | no public floor plans found |
| Archives (Facilities Division records; "Blackman Auditorium, 1988, 2000") | https://archivesspace.library.northeastern.edu/repositories/2/resources/735 , …/archival_objects/262840 | finding aids for physical archives, not digitised |

### Interior photos (step 3)
| id | URL | licence | room / viewpoint |
|---|---|---|---|
| photo003 | https://news.northeastern.edu/wp-content/uploads/2022/04/040122_MM_Ell_Hall_Husky_003.jpg (article https://news.northeastern.edu/2022/04/01/husky-statue-legend/) | © Northeastern (M. Modoono): **reference only, never commit** | lobby, standing about 4 m north of King Husky at about 1.2 m camera height, looking south at the steps and the 3 Blackman door bays. Local copy: `research/raw/interiors/ell-hall/photos/ngn_040122_MM_Ell_Hall_Husky_003.jpg` |
| photo009 | …/040122_MM_Ell_Hall_Husky_009.jpg | © Northeastern: reference only | King Husky head close-up (bronze, polished nose) |
| dethwench | https://commons.wikimedia.org/wiki/File:Blackman_Auditorium,_Northeastern_University,_Boston,_MA..jpg | CC BY-SA 3.0, DethWench | inside the auditorium (out of scope): red seats with light-wood arms, beige walls, balcony front with a brass rail, **green EXIT signs** |
| Commons search | `Ell Hall Northeastern`, `husky statue Northeastern`, `Blackman Auditorium`, Category:Buildings of Northeastern University | – | no other interior photo of Ell Hall found (exterior photos only). Commons often returns 429; searches run slowly in the background |

**Packet facts used (r1):** (1) "Ell Hall Lobby and Blackman's inner lobby are main egress points": two distinct spaces,
lobby (King Husky) and the **inner lobby** behind the mahogany doors (= our foyer); registration tables and sales may go
only in the inner lobby, so it is an open hall. (2) "Ell Concourse … by Gallery 360": load-in double doors 83.5 × 63.75 in.
(3) p12 orientation: the stage is at the Curry (south) end (freight elevator from Curry's ground floor to backstage), so
sheet-left = south and sheet-top = **west**: "To GALLERY HALLWAY" + "WHEELCHAIR ACCESS" (west, at the stage = low end of
the raked orchestra), "To CAVE"; sheet-bottom = east: "To COSTUME SHOP", "To DRESSING ROOMS", "WHEELCHAIR RAMP". The
Gallery hallway / Ell Concourse is therefore along the auditorium's west side, below the level-2 foyer. (4) Dimensions:
edge of stage → stage back wall 30'10" (9.40 m), edge of stage → first row 12'5" (3.78 m), proscenium 34'10" × 19'4",
22 orchestra rows with a cross aisle after row M → stage back wall → orchestra rear wall ≈ 36 m.

Facts from the text sources: King Husky has stood in the Ell Hall lobby since 1962 (NGN 2022). Blackman has an orchestra
level and a balcony; the commencement page names "Level 2 Orchestra, Level 3 Dress Circle, Level 4 Balcony"
(https://commencement.northeastern.edu/venues-and-travel-information/). Ell has a Floor 2 "open lobby" soft space
(Event Venues), so the Krentzman Quad entrance level is **level 2**, and level 1 is the semi-basement (Frost Lounge 101).

## 2. Georeference (step 2)
Code: `assets/blender/interiors/ell-hall/georef.py` (run it to print everything below). Plan data:
`research/interiors/ell-hall/plan.json`.
- **Plan frame:** u runs along the north front from the NW exterior corner toward the NE corner; v runs inward (south)
  from the outer face of the front.
- **Anchor:** the OSM footprint w88150272, the same polygon the exterior module uses: NW (67.4, 2.3), NE (108.3, -19.7),
  SE (117.8, -1.2), SW (76.6, 21.1). The footprint is not a true rectangle (front 46.44 m, rear 46.85 m, sides
  20.93 / 20.80 m).
- **Transform used:** a bilinear map of the plan rectangle [0, 46.44] × [0, 20.9] onto the 4 corners. Residual is
  **0.000 m at all 4 control points**, and the map is exact along every exterior edge, so interior doors land exactly on
  the exterior's front-face frame.
- **Similarity diagnostic** (least squares over the 4 corners): scale 1.0033, rotation of +u = -28.06° (from +x toward
  +z, i.e. rot_y 0.4898 rad), plan origin at world (67.035, 2.332). Residual **0.31 m rms, 0.40 m max**, which measures
  how far the footprint is from a rectangle.
- **Entrance check:** the 3 entrance doors are at u 19.37 / 23.22 / 27.07, from the exterior's `cK(6..4)` with
  u = 46.44 − s. At v 0.3 they map to world (84.59, -6.61), (87.98, -8.43) and (91.38, -10.26), identical to the
  exterior's `FN.P(s, d = -0.3)` (checked numerically).
- **Levels:** grade 0.15; L2 = 1.75 (exterior terrace TER); foyer 2.575 (5 risers × 0.165, photo003); lobby ceiling 6.4, foyer and corridor ceilings 5.4 (inferred).
- **Entrance check (independent, r1):** `georef.entrance_residuals()` compares T(u, 0.3) with a perpendicular offset of
  the exterior's NE→NW front frame (FN.P(s, d=-0.3), s = 46.44 − u): **0.010 / 0.009 / 0.009 m** for N1/N2/N3.
- **Plan → footprint (r1): no metric transform is possible.** The only official plan (packet p12) shows the auditorium and
  stage only, none of Ell's exterior walls or entrances, so it has no control point in common with the footprint. It is
  also not to scale: the labelled electrics offsets from the cyclorama (1'7", 5', 10', 17'4" at x 122/245/350/517 px on the
  2923 px image) give 118, 69 and 75 px/m between consecutive pairs. The **±0.3 m target therefore cannot be measured** for
  any wall behind the lobby. What is checked: control points = 4 OSM corners (bilinear, 0.000 m) + 3 entrances (0.01 m)
  + the lobby axis against the BPDA auditorium block: Blackman's main block u 7.5..32.8 maps to Ell u 10.58..35.66
  (`georef.blackman_u`), axis **23.12 vs 23.22 (0.10 m)** → the auditorium, the 3 Blackman doors and King Husky share one
  axis, which supports the symmetric layout.
- **Level numbering:** unchanged and still text-based: the packet does not number floors. Entrance/lobby level = **level 2**
  ("Sacred Space, Ell Hall, Floor 2" with the Floor 2 "open lobby", Event Venues; "Level 2 Orchestra, Level 3 Dress Circle,
  Level 4 Balcony", Commencement). The foyer (inner lobby) at 2.575 is the orchestra's rear level, also level 2; the Ell
  Concourse/Gallery hallway is lower (packet: wheelchair access at the stage end), i.e. around level 1.

## 3. Rooms, layout (r1, plan.json) and photo list
| zone | plan extent (u, v) | evidence | photos |
|---|---|---|---|
| lobby | 17.37–29.07 × 0.40–10.0, floor 1.75, ceiling 6.4 | width = the 3 entrance bays (exterior); full-width steps and 3 door bays at v 8.1–10 (photo003) | photo003, photo009 |
| Blackman steps and doors | 5 risers × 0.165, treads 0.33, landing 0.6; 3 double doors 2.0 m at u 20.22 / 23.22 / 26.22 (pitch 3.0), 1.0 m mahogany piers, brass rails at u 21.48 / 24.96 | photo003 measured: Nikon D5 at 42 mm (EXIF), 0.91 m door leaf = 155 px at the door wall | photo003 |
| Blackman inner lobby (foyer) | **11.1–35.34** × 10.3–20.5, floor 2.575; 4 door pairs in the south wall at u 13.0 / 18.1 / 28.34 / 33.44 | packet: exists, open hall, directly behind the lobby doors. Width = BPDA auditorium block (Ell u 10.58..35.66) inner faces, symmetric about 23.22. Depth/doors **inferred**; the inner lobby continues south into Blackman's link (estimated orchestra rear wall at v ≈ 31 ± 2.5, out of scope) | none of the foyer (photo003 through the door glass only) |
| corridors W / E | 4.2–**11.1** / **35.34**–42.24 × 13.0–15.6, foyer level | **inferred**: over OSM's NEU tunnel footway (layer -1), E–W through Ell at v 14.1–14.5, turning south at u 4.0 (= Blackman's west wing, Ell u 3.15–10.58, where the packet puts the Gallery hallway) / 45.6 | none |
| stairs W / E | 0.4–4.2 / 42.24–46.04 × 10.0–18.5 | **inferred** (where the tunnel turns south; W = assumed way down to the Ell Concourse) | none |

## 4. Team (zone files under `assets/blender/interiors/ell-hall/`)
| zone | specialist brief | files | notes / requests | lead verdict |
|---|---|---|---|---|
| lobby | `research/interiors/ell-hall/zone-lobby.md` | `zone_lobby.py` | `lobby-notes.md` | `review-lobby.md` |
| foyer | `research/interiors/ell-hall/zone-foyer.md` | `zone_foyer.py` | `foyer-notes.md` | `review-foyer.md` |
| corridors | `research/interiors/ell-hall/zone-corridors.md` | `zone_corridors.py` | `corridors-notes.md` | `review-corridors.md` |
| materials, lighting, signage | `research/interiors/ell-hall/zone-materials.md` | `materials.py`, `zone_fixtures.py` | `materials-notes.md` | `review-materials.md` |
Specialists run in parallel; exports are serialised (shared .blend/.glb). Order of dependency: foyer and corridors only
share the side-opening planes u 11.1 / 35.34 (foyer owns the walls); materials names are stable.
The lead owns `georef.py`, `assets/blender/interiors/ell-hall.py`, `plan.json`, `src/world/interiors/ell-hall.js` and this brief.

Vertical circulation: the packet shows only the stage stairs (inside the auditorium), so there is no separate stair zone;
the 2 enclosed cores belong to the corridors brief (closed doors only).

## 5. Compares and verdicts
| compare | verdict |
|---|---|
| `research/raw/interiors/ell-hall/compare-lobby-r0.png` (photo003 vs the r0 shell; NGN photo, so not committed) | **FIX** (lobby specialist): viewpoint not solved yet (game camera too far and too high); door bays were at the 3.85 m exterior pitch in that render, now corrected to 3.0 m in plan.json; statue is a block placeholder; mahogany panelling, brass, kick plates, rails and the dark first riser are missing; colours are still flat |
| `research/interiors/ell-hall/topdown-plan-overlay.png` (r1: `--only=ground` + `?noglb`, camera (93, 75, 2) pitch -90 fov 40; OSM footprint + plan.json r1 zones + door bays + BPDA Blackman block and axis drawn with the exact camera projection; script `.agent/ell-hall-lead/overlay.py`) | **ACCEPT as georef check**: the modelled lobby ceiling edge (white, drawn at y 6.4) lies on the rendered ceiling within ~1 px (≈ 0.1 m); the lobby sits on the front edge between the 3 entrances; the Blackman axis line runs through the centre entrance and the middle Blackman door. No plan imagery in it (none is to scale) |
| integration (`--only=ground,buildings,ell-hall`, inside the lobby) | builds, **no page errors**; the lane-A placeholder vestibule overlaps the lobby (request 2) |
| note (r1) | `--only=ground` no longer removes Ell's exterior: lane A's baked `assets/glb/core/ell-hall.glb` (src/world/b/_glb.js) is loaded by main.js regardless of the stub; add `?noglb` (`--q=noglb` in shot.mjs) for interior-only shots. Zone briefs updated |
| integration r1 (17:55, lane A request 2 done: vestibule removed, collider = outline + 3 door gaps, GLB re-exported) | build `--only=ground,buildings,ell-hall,blackman-auditorium` **with** the exterior GLB, no page errors. `.agent/ell-hall-lead/int/front_in.png` (lobby looking north): the front wall lining and the 3 openings line up with the exterior doors, **no z-fighting** at the front wall; `front_out.png` (terrace): the lobby reads through the centre door. Walk test (`.agent/ell-hall-lead/int/walk.mjs`, game walkable + colliders): foyer → W/E corridor ends OK (2.585 throughout); the lobby W wall and the front pier block correctly; terrace → lobby initially FAILED (the player dropped to y 0 at the threshold: the terrace walkable ends at v 0, `WALK_LOBBY_floor` starts at v 0.1). The lead fixed it with `WALK_LOBBY_threshold_N1..N3` (v -0.3..0.5). Re-run: terrace 1.75 → lobby 1.76 → steps → landing/foyer 2.585 → both corridor ends, no drop and no false block (the centre path stops only at the statue) All 3 entrances are now registered doors (radius 1.8) in `src/world/interiors/ell-hall.js`. The specialists were told to shoot compares WITH the exterior from now on |
| specialist verdicts (round 1) | lobby **FIX** (`review-lobby.md`: threshold walkable blocking, statue muzzle/base/haunches, sun band, re-shoot with the exterior); foyer **FIX minor** (`review-foyer.md`: re-shoots with the exterior, carpet check); corridors **ACCEPT** (`review-corridors.md`); materials **FIX** (`review-materials.md`: LIGHT_COMP vs the new fill, brass, EXIT saturation, floor olive with the exterior, carpet). photo003's red object behind the middle door glass is not a legible EXIT sign: the signs stay green |
| **final (r2)** | lobby **ACCEPTED** (r2), foyer **ACCEPTED** (r2; carpet at 15–26 % of wall luminance accepted, reads as carpet), corridors **ACCEPTED** (+ lead fix: hidden ceiling caps, no sun band at h 10/14/17), materials **ACCEPTED** (r2; the R2-1 day/night fill is in ell-hall.js). Final full export: 15 materials, 8000 visible tris, GLB 740 KiB. Full build (all modules, with the exterior) has no page errors from Ell; the walk test terrace → lobby → steps → foyer → both corridor ends passes. Unrelated console errors in campusSouth (ISEC, EXP) and campusNorth (`reading 'p'`). Open (lane A): requests #4 (sun inside, now masked by the caps) and #11 (duplicate King Husky from husky-statue.js at v ≈ 7.5) |

## 6. Open issues
1. **No metric plan of level 2.** The Blackman packet (now obtained) has no Ell lobby/foyer/corridor drawing and its
   auditorium schematic is not to scale. The foyer depth/doors and the corridor/stair layout remain inferred (tagged
   `src` in plan.json). The DRS repository item neu:169180 ("Construction of Ell Hall and its auditorium") still returns
   HTTP 403 from the server, and the campus map host `experience.arcgis.com` is blocked by the proxy.
2. ~~Exterior placeholder vestibule~~: removed by lane A (request 2 done, merged). Remaining integration item: the lobby
   walkable must overlap the terrace: done (threshold walkables, §5).
3. Level numbering (entrance = level 2) comes from text sources only (the packet does not number floors).
4. All 3 entrance doors are registered (r1).
5. The only lobby photo is NGN (not openly licensed), so the lobby compare cannot be committed; it stays under
   `research/raw/interiors/ell-hall/`.

## 7. Next step
1. Specialists model against the r1 zone briefs: lobby (photo003 viewpoint solve + compare), materials/fixtures, foyer,
   corridors. They post requests at the top of `<zone>-notes.md`; the lead answers there and writes `review-<zone>.md`.
2. If a metric source turns up (DRS neu:169180 when reachable, an archive plan, an accessibility map), trace it into
   plan.json with ≥ 3 control points (front corners + entrance doors) and report the residual here.
3. Lane A request 2 is done. Runtime note for the coordinator: sun/shadow acne bands on interior walls, and sun reaching interior floors (shadow casting of the shell), are lane-B `glb.js` / lane-A matters, not Ell zone defects.
