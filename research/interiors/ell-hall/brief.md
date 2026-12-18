# Ell Hall interior: building brief (lead: Ell Hall lead, lane B)

Scope: level 2, the entrance level reached from Krentzman Quad (main floor at y 1.75). It covers the **lobby** with King
Husky, the **Blackman Auditorium foyer** behind the lobby doors, and the **main corridors**.
Status: **r0, inferred layout**. The pipeline works end to end (georef → Blender → GLB → runtime → build, no page
errors), and the lobby shell is in place. **No official floor plan has been obtained yet**, so the layout behind the lobby
is an assumption (see Open issues). Specialists model the zones (see "Team").

## 1. Sources
### Official plans (step 1)
| what | URL | result |
|---|---|---|
| Event Venues, Performance Spaces (lists Blackman, links its venue packet) | https://eventvenues.sites.northeastern.edu/performance-spaces/ (same text: `?p=14402`, `?p=14039`, `?p=14466`) | text only: Blackman in Ell Hall, 953 seats (614 orchestra, 335 balcony); "Sacred Space, Ell Hall, Floor 2" |
| **Blackman venue information packet** (most likely official plan) | https://eventvenues.sites.northeastern.edu/files/2024/10/Blackman_Packet.pdf → redirects to `https://bpb-us-e1.wpmucdn.com/sites.northeastern.edu/dist/1/564/files/2024/10/Blackman_Packet.pdf` | **BLOCKED**: host `bpb-us-e1.wpmucdn.com` is not allowed (asked the coordinator to allow it) |
| Venue photo | https://eventvenues.sites.northeastern.edu/files/2022/07/blackman_auditorium-1.jpg | blocked (same CDN) |
| NEU digital repository: "Construction of Ell Hall and its auditorium" | https://repository.library.northeastern.edu/files/neu:169180 | HTTP 403 from the server (not the proxy) |
| NU History photo site (DRS front end) | https://nuhistory.library.northeastern.edu/item/neu:202964/ (King Husky, ca. 1962) | metadata only; search API returns "An unknown error occured.403" (DRS backend) |
| www.northeastern.edu campus map | https://www.northeastern.edu/campusmap/ → experience.arcgis.com | exterior map only, no floor plans |
| Facilities | https://facilities.northeastern.edu/ → pref.northeastern.edu | no public floor plans found |
| Archives (Facilities Division records; "Blackman Auditorium, 1988, 2000") | https://archivesspace.library.northeastern.edu/repositories/2/resources/735 , …/archival_objects/262840 | finding aids for physical archives, not digitised |

### Interior photos (step 3)
| id | URL | licence | room / viewpoint |
|---|---|---|---|
| photo003 | https://news.northeastern.edu/wp-content/uploads/2022/04/040122_MM_Ell_Hall_Husky_003.jpg (article https://news.northeastern.edu/2022/04/01/husky-statue-legend/) | © Northeastern (M. Modoono): **reference only, never commit** | lobby, standing about 4 m north of King Husky at about 1.2 m camera height, looking south at the steps and the 3 Blackman door bays. Local copy: `research/raw/interiors/ell-hall/photos/ngn_040122_MM_Ell_Hall_Husky_003.jpg` |
| photo009 | …/040122_MM_Ell_Hall_Husky_009.jpg | © Northeastern: reference only | King Husky head close-up (bronze, polished nose) |
| dethwench | https://commons.wikimedia.org/wiki/File:Blackman_Auditorium,_Northeastern_University,_Boston,_MA..jpg | CC BY-SA 3.0, DethWench | inside the auditorium (out of scope): red seats with light-wood arms, beige walls, balcony front with a brass rail, **green EXIT signs** |
| Commons search | `Ell Hall Northeastern`, `husky statue Northeastern`, `Blackman Auditorium`, Category:Buildings of Northeastern University | – | no other interior photo of Ell Hall found (exterior photos only). Commons often returns 429; searches run slowly in the background |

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
- **Levels:** grade 0.15; L2 = 1.75 (exterior terrace TER); foyer 2.55 (5 risers × 0.16); lobby ceiling 6.4 (inferred).
- **Not yet possible:** "walls within ±0.3 m of the plan" cannot be checked until a plan is traced. Everything except
  the exterior shell and the entrances is inferred.

## 3. Rooms, layout (r0, plan.json) and photo list
| zone | plan extent (u, v) | evidence | photos |
|---|---|---|---|
| lobby | 17.37–29.07 × 0.40–10.0, floor 1.75, ceiling 6.4 | width = the 3 entrance bays (exterior); full-width steps and 3 door bays at v 8.1–10 (photo003) | photo003, photo009 |
| Blackman steps and doors | 5 risers × 0.165, treads 0.33, landing 0.6; 3 double doors 2.0 m at u 20.22 / 23.22 / 26.22 (pitch 3.0), 1.0 m mahogany piers, brass rails at u 21.48 / 24.96 | photo003 measured: Nikon D5 at 42 mm (EXIF), 0.91 m door leaf = 155 px at the door wall | photo003 |
| Blackman foyer | 13.0–33.44 × 10.3–20.5, floor 2.55 | **inferred** | none (photo003 shows a lit ceiling with downlights through the door glass) |
| corridors W / E | 4.2–13.0 / 33.44–42.24 × 13.0–15.6, foyer level | **inferred**: placed over OSM's NEU tunnel footway (layer -1), which runs E–W through Ell at v 14.1–14.5 and turns south at u 4.0 / 45.6 | none |
| stairs W / E | 0.4–4.2 / 42.24–46.04 × 10.0–18.5 | **inferred** (where the tunnel turns south) | none |

## 4. Team (zone files under `assets/blender/interiors/ell-hall/`)
| zone | specialist brief | files |
|---|---|---|
| lobby | `research/interiors/ell-hall/zone-lobby.md` | `zone_lobby.py` |
| foyer | `research/interiors/ell-hall/zone-foyer.md` | `zone_foyer.py` |
| corridors | `research/interiors/ell-hall/zone-corridors.md` | `zone_corridors.py` |
| materials, lighting, signage | `research/interiors/ell-hall/zone-materials.md` | `materials.py`, `zone_fixtures.py` |
The lead owns `georef.py`, `assets/blender/interiors/ell-hall.py`, `plan.json`, `src/world/interiors/ell-hall.js` and this brief.

## 5. Compares and verdicts
| compare | verdict |
|---|---|
| `research/raw/interiors/ell-hall/compare-lobby-r0.png` (photo003 vs the r0 shell; NGN photo, so not committed) | **FIX** (lobby specialist): viewpoint not solved yet (game camera too far and too high); door bays were at the 3.85 m exterior pitch in that render, now corrected to 3.0 m in plan.json; statue is a block placeholder; mahogany panelling, brass, kick plates, rails and the dark first riser are missing; colours are still flat |
| `research/interiors/ell-hall/topdown-plan-overlay.png` (interior-only build, top-down, OSM footprint + plan.json zones drawn) | **ACCEPT as georef check**: the lobby shell sits exactly on the front edge between the 3 entrances, inside the footprint. Zones other than the lobby are outlines only (not modelled yet) |
| integration (`--only=ground,buildings,ell-hall`, inside the lobby) | builds, **no page errors**; the lane-A placeholder vestibule overlaps the lobby (request 2) |

## 6. Open issues
1. **No official plan yet.** The Blackman packet is behind `bpb-us-e1.wpmucdn.com` (blocked), and the DRS repository
   returns 403. The foyer, corridor and stair layout is an assumption: the corridors follow the OSM tunnel spine, and the
   foyer fills the space between the lobby doors and the south wall.
4. The level numbering (entrance = level 2) comes from text sources only, not from a plan.
5. Only one door pair is registered (the centre entrance). The two side entrance doors also open in the geometry.
2. **Exterior placeholder vestibule** (lane A) overlaps the lobby, and its collider notch blocks the lobby→corridor
   openings. Logged as request 2 in `research/interiors/requests.md`. Until it is resolved, interior-only checks use
   `--only=ground`; interiors are never stubbed, while the exterior and the generic buildings are.
3. The only lobby photo is NGN (not openly licensed), so the lobby compare cannot be committed. It stays under
   `research/raw/interiors/ell-hall/`.

## 7. Next step
1. Once `bpb-us-e1.wpmucdn.com` is allowed, download `Blackman_Packet.pdf` into `research/raw/interiors/ell-hall/`.
   Trace the foyer, lobby and corridors into plan.json in plan coordinates, adding ≥ 3 control points on the plan
   (front corners, entrance doors) and reporting the plan→footprint residual here. Update the zone briefs.
2. In parallel, the specialists model their zones against plan.json: lobby first (photo003 viewpoint solve plus compare),
   then materials, foyer and corridors. The lead reviews each compare with ACCEPT or a fix list.
3. Lane A: request 2 (remove the placeholder vestibule and its collider notch).
