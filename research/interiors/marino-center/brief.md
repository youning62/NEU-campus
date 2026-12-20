# Marino Recreation Center — interior brief (lane B, `marino-center`) — r2

Lead: Marino lead (research, georeference, review). Modelling: 4 zone specialists (shell, stairs, gym, fitness).
Building: Roger M. and Michelle S. Marino Recreation Center, 369 Huntington Ave (Forsyth St corner), opened 1996,
3 storeys + a gym under a barrel vault.

**Status r2:** the official floor diagrams are found (University Recreation Emergency Action Plan, F1/F2/F3), fitted to
the exterior footprint, and `plan.json` is rebuilt from them. The r1 layout, which was based on the panoramas only, is
superseded. Every record in plan.json carries `conf` and `src`.

## 1. Sources
| # | Source | Used for | Status / licence |
|---|---|---|---|
| S1 | **Official EAP floor diagrams**: University Recreation "Emergency Action Plan", Marino Center, 2024 edition, `https://recreation.northeastern.edu/files/2024/10/Marino-EAP.pdf`, p.10 (F1, F2, F3 diagrams), p.11 (pull stations), p.28-31 (evacuation zones). Also the older edition `.../files/2023/04/Marino-EAP.pdf` ("Updated November 2012"), which has the same layout. | room layout on all 3 floors: Huntington ENTRANCE, ATRIUM, Au Bon Pain (now Tatte) corner shop, Boloco (now Anna's Taqueria) + ATMs, Forsyth ENTRANCE, CHECK IN gates, LOUNGE, stair, elevator, Wollaston's, locker rooms / equip desk (closed); F2 WEIGHTS & FITNESS, Studio A/B, COURT 3/2/1; F3 WEIGHTS & FITNESS, P.T. AREA, FREE WEIGHT ROOM, WALKING/JOGGING TRACK; atrium void trapezoid; stairs | (c) Northeastern University. Raw files only in `research/raw/interiors/marino-center/rec/` (never commit) |
| S2 | Exterior `src/world/b/westvillage/marino-center.js` + `research/buildings/marino-center/spec.md` | footprint (OSM w29871354), storeys 5.0/4.5/4.5, gym vault (springing 17.2, crest 19.0), sloped skylight u -13.4..4.4 v 26.3..29.3 at 14.6-16.7, entrance bay u 4.6-8.3 (recessed 1.4), full-height glass slot E6-E7, wing ribbon windows, 5 round corner columns | lane A, read only |
| S3 | recreation.northeastern.edu Marino page (official text) | F1: atrium, two cafes, food market, ATMs, rec office, locker rooms. F2: fitness floor with a Treadwall, 3,800 sf multipurpose room, gym with 3 courts. F3: 42 free-weight stations, 40 selectorized machines, free weight room, **three-lane suspended track** | text |
| S4 | **YouVisit Northeastern tour 360 panoramas** (https://www.youvisit.com/tour/northeastern/80086), 512 px previews supplied by the user, `research/raw/interiors/marino-center/yv360/` | **px1** = track + courts, **px2** = atrium + open stair, **px4** = free weight room (the user confirmed only these three show Marino) | (c) YouVisit/NEU, reference only, never commit or embed |
| S5 | NEU News photo `marino_1400.jpg` (2025-03, M. Modoono) | atrium balconies: F2 treadmills along the windows, F3 machines + red rack, round white columns, white fascias, wood handrail on steel posts with horizontal cables | (c) NU, reference only |
| S6 | NEU News photo `092024_AS_Kristen-Puntier_001.jpg` (2024-09, A. Stone) | fitness floor: dark rubber floor with red accents, dense round downlights | (c) NU, reference only |
| S7 | NEU News 2023-05-03 renovation article | 2023 renovation (fitness areas, locker rooms, weight room, atrium); members enter by the main entrance on Huntington Ave | text |
| S8 | `recreation.northeastern.edu/files/.../Marino-Lobby-Rendering_NEW.jpg` (2023) | lobby check-in rendering (raw only; not yet used for geometry) | (c) NU, raw only |

**Blocked or unavailable hosts:**
- Proxy 403 / DNS failure: `recreation.sites.northeastern.edu`. Its media files are reachable through `recreation.northeastern.edu/files/<yyyy>/<mm>/<file>`.
- Also proxy 403 / DNS failure: `huskypedia.miraheze.org`, `huntnewsnu.com`, `sah-archipedia.org`, `campusrecmag.com`, `archipediavm.upress.virginia.edu`, `athletics.northeastern.edu`, `nuathletics.com`, `campusrec.northeastern.edu`.
- `repository.library.northeastern.edu` returns 403 from the site itself.
- The Commons API search returned "too busy".
- `nuhistory.northeastern.edu`: the admin-ajax search POST was denied by the permission system and not retried.

**Not Marino** (the user, from on-site knowledge): `Marino-360-512px.jpg` (indoor turf), `Marino-360-512px3.jpg`
(basketball gym) and `Marino-360-512px5.jpg` (pool) show other buildings. They are not modelled and not used as
evidence. They are kept for a later round (other buildings). The turf field is out of scope.

## 2. Georeference
- Plan coords (u, v) are **exactly the exterior module's facade-0 frame**: A0 = (-95.0, -24.4), T = (0.89489646, -0.44627382),
  N = (0.44627382, 0.89489646), W(u, v) = A0 + u T - v N (`assets/blender/interiors/marino-center/georef.py`).
  +u runs along Huntington Ave (ENE, screenshot yaw 296.5°). +v runs into the building (NNW, yaw 26.5°).
  Exterior round-trip residual: **< 1e-6 m** (rotation only).
- EAP fit (`research/interiors/marino-center/fit_eap.py`): the diagrams are **schematic, not to scale**.
  - A global affine fit to 8 exterior control points per floor gives RMS **2.38 m (F1, max 4.14)**, **3.10 m (F2)** and **2.85 m (F3)**.
  - So the plan uses a **piecewise-affine (Delaunay) warp** that is exact at the control points: the footprint corners E0, E3, E4, E6, E7, E8, A0 or the entrance jambs, and the gym corners.
  - Interior positions carry roughly ±1-2 m between control points. The F2 and F3 fits of the atrium void agree within 0.6 m.
  - Warped overlays: `.agent/marino-center-lead/eap_f{1,2,3}.png`.
- Orientation of the diagrams: x → v (left = Huntington, "Huntington Exit"), y → u (top = Forsyth side, "Forsyth Exit").
  This is confirmed by Boloco on the colonnade, Wollaston's in the wing, and the 3 courts side by side along v.
- The inner face of the outer walls is the footprint inset 0.35 m (`lines.ui`). The exterior is single-sided, so every
  visible room touching an exterior wall needs its own inner skin.
- Street naming: OSM puts **Forsyth St** on the curve/sign-wall side. The exterior spec calls it "Gainsborough", which
  is wrong (requests.md #21c).

## 3. Levels
f1 0.15 · ceil_f1 4.6 · **f2 5.0** · ceil_f2 9.1 · **f3 9.5** · ceil_f3 13.4 · roof 14.0 · slab 0.4 ·
gym floor 5.0 (courts on F2) · track 9.5 (F3) · vault springing 17.2 / crest 19.0 · skylight 14.6 → 16.7.

## 4. Scope and room list (plan.json; figure `.agent/marino-center-lead/plan.png`)
**Public route:**
1. Huntington main door (or the Forsyth door in the glass slot) → atrium F1 → check-in gate line (v 30.7).
2. Lounge → stair_foot → stair `f1f2` (rises -u) → F2 landing → stair `f2f3` (rises +u) → F3 corridor.
3. From the F3 corridor: `track_door` → walkable 3-lane track ringing the courts, or the free weight room (opening at v 34.1).
4. F2 and F3 "weights & fitness" floors along the curve and the Huntington strip are walkable around the void.
5. Courts are visible only, from the track.
6. Shops, restrooms, admin, locker rooms, studios, elevators and court doors are closed doors.

| record | conf | evidence |
|---|---|---|
| `atrium_f1` (Huntington door → gates, incl. the Forsyth slot) | official | EAP F1 ATRIUM; shop walls `abp_wall`, Boloco door on u 10.6, closed doors on u 19.2 |
| `lines.gate` (5.1..17.4 at v 30.7), `lines.checkin_desk` (15.6..18.6 at v 28.6) | official | EAP F1 "CHECK IN" gate line and desk. Turnstile count and desk shape are NOT FOUND, so model them plain |
| `lounge` u 3.4..19.2 v 30.7..46 | official | EAP F1 LOUNGE (stair, elevator, equip desk) |
| `stair_foot` u 2.6..3.4 v 31.6..33.5 | official + inferred | F1 stair icon in a recess off the lounge wall |
| stair `f1f2` u -4.96..2.6 v 31.6..33.5, rise -u, 27 risers | official + **inferred run** | F1 icon (u -0.7..3.35, v 32.2..34.9) = foot. Run shape NOT FOUND: modelled straight to the F2 landing |
| stair `f2f3` u -7.76..-0.2 v 28.5..30.3, rise +u, 27 risers | official + pano | EAP F2/F3 stair; width 1.8 from px2 (icon 2.9); px2: open steel stair, wood handrail, ashlar wall on +v side |
| void `atrium` (F2 + F3), skylight above | official | EAP trapezoid; px2 + S5 balconies |
| `f2`, `f3` floors (curve, Huntington strip u 5..42.2, corridor u -0.46/0..5.0, landing) | official | EAP WEIGHTS & FITNESS, P.T. AREA (F3) |
| `studio_a`, `studio_b` (F2 wing) | official | closed |
| `weight_room` (F3 wing, u -10.06..0, v 34.1..59.07) | official + px4 | EAP FREE WEIGHT ROOM; px4 interior |
| `gym` + `courts` 3/2/1 (along v), `track` 3.2 m on F3 | official + px1 | EAP COURT 3/2/1, WALKING/JOGGING TRACK; text "three-lane" |
| `track_door` (u 5.0, v 29.6..31.4) | **inferred** | EAP F3 draws no opening; placed opposite the stair top |
| 5 round columns r 0.26 | exterior + photo | exterior corner columns; S5 |

**NOT FOUND** (closed, plain, or not modelled):
- scale-true plans;
- the F1→F2 run shape and its landing;
- the exact track door;
- turnstile count and desk details;
- furniture positions beyond "weights & fitness" / lounge;
- F1 rooms beyond the closed doors.

**px2 open question (for the stairs zone):** the down view (yaw 180, pitch -50) shows the camera on a narrow walkway,
~1.5 m wide. It has a void guard on the left, the F2→F3 stair on the right, and an ashlar end wall about 4 m ahead.
plan.json cannot fully match this until on-site photos arrive. Model plan.json and flag the differences in the notes.

## 5. Zones
| zone | prefix | brief | budget |
|---|---|---|---|
| shell | `S_` | `zone-shell.md` | 35k tris |
| stairs | `V_` | `zone-stairs.md` | 20k |
| gym | `G_` | `zone-gym.md` | 35k |
| fitness | `F_` | `zone-fitness.md` | 50k |

Common rules: `zone-common.md`.

## 6. Entrances (runtime `src/world/interiors/marino-center.js`)
| door | plan glass centre | out (world) | in (world) | yaw (rad) |
|---|---|---|---|---|
| main (Huntington, canopy) | (6.45, 1.4) | (-88.34, 0.15, -25.49) | (-90.66, 0.15, -30.14) | 0.463 (NNW, into the atrium) |
| forsyth (glass slot) | (-12.1, 29.0) | (-119.75, 0.15, -46.92) | (-117.79, 0.15, -42.98) | -2.679 (SSE, into the atrium) |

The Forsyth door has no frame on the exterior (request #21c). The interior shell builds the door frame on its inner skin.

## 7. Open issues
- On-site photos are requested from the user via the coordinator: evacuation plans by the elevators and stairs on each floor, plus the lobby, atrium, stairs and corridors. They would fix the F1→F2 run, the track door and the check-in details.
- Requests to lane A: #21 in `research/interiors/requests.md`. (a) the entrance reveal; (b) clerestory FYI; (c) the Forsyth door and the street name.
