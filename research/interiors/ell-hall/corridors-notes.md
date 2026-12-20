# Ell Hall, zone CORRIDORS: specialist notes

**Status: READY FOR REVIEW (r1, 2026-12-18)**

## Requests
> **Lead (17:50) - EXTERIOR CHANGED:** lane A removed the placeholder vestibule (floor, ceiling, walls, panelling, back steps, doors) and re-exported `assets/glb/core/ell-hall.glb`; the building collider is now the plain outline with gaps at the 3 entrance doors. From now on, shoot compares/acceptance shots WITH the exterior: `node tools/build.mjs --out=.agent/ell-hall-<zone> --only=ground,buildings,ell-hall,blackman-auditorium` and shots WITHOUT `--q=noglb` (keep noglb only for top-down geometry checks).
> **Lead (17:35):** verdict ACCEPT, see `review-corridors.md`.
1. plan.json: nothing new needed. The facade constants (PITCH 3.85, strip 2.70, `cK(k) = L/2 + (k-5)·PITCH`) sit as named
   constants at the top of `zone_corridors.py` with `# src: ext ell-hall.js`. Move them to plan.json (`facade.strip_pitch`, `facade.strip_w`) if you want them shared.
2. Runtime lighting (not in my zone, FYI): direct sun reaches the interior floor and walls even with lane A's exterior loaded
   (`--only=ground,buildings,ell-hall`, see `int_mw.png`). The diagonal bright bands near the top of the corridor walls are sun
   and shadow-map banding, not z-fighting. The shell is not shadowing the interior. Lead/runtime to decide (e.g. interior meshes `receiveShadow=false` or exterior roof `castShadow`).
3. Fixtures: `zone_corridors.door_positions(G)` returns `(id, side, u, v_face, width)` for the 8 room doors and the 2 end
   doors. The fixtures zone already places plaques and EXIT signs at the right spots (seen in the shots).

## Report
**Files:** `assets/blender/interiors/ell-hall/zone_corridors.py` (only).
**Photos:** inferred, no photo. The lead's earlier Commons searches found no Ell interior. My re-check on 2026-12-18
(Commons search API + category listing) got "cirrussearch-too-busy" / non-JSON (rate-limited) replies, and nothing was downloaded.

### What is modelled (PLAN coordinates, all from plan.json + the constants at the top of the file)
- Corridors W u 4.2–11.1 and E u 35.34–42.24 × v 13.0–15.6. The floor is the exact zone poly at foyer + 0.01 = 2.585 (`corridor_floor`), the same
  level as the foyer carpet with no step. It starts exactly at the foyer side-wall plane (u 11.1 / 35.34) and does not overlap the foyer floor.
- Walls 0.2 m: N v 12.8–13.0, S v 15.6–15.8, plaster, over u 4.2–10.9 / 35.54–42.24 (the foyer owns u 10.9–11.1 / 35.34–35.54).
  They have a 0.1 m `dark_marble` base, 1 cm proud, interrupted at the door casings.
- Dropped ceiling at 5.4 (`ceiling`) sitting on the wall tops. 0.6 × 1.2 m `downlight` panels on the centre line, one per facade
  bay (at the door u, 3.85 m pitch).
- Room doors are computed from the exterior strip constants: pier centres `u = 46.44 − (3.97 + 3.85k) − 1.925`, kept if the whole
  frame fits in the corridor span. That gives **W: u 5.895, 9.745; E: u 36.695, 40.545**, on the N and S walls = 8 doors. Each is a
  0.95 × 2.2 m `door_wood` leaf, closed, with a `mahogany_dark` frame (jambs in the opening and 7 cm casings on both faces), a narrow `glass`
  vision lite on the latch side with a dark backer on the room side (no rooms behind), and a `brass` lever.
- End doors: double doors 1.8 × 2.2 m in the core walls at u 4.2 / 42.24, centred on v 14.3. Each leaf has a vision panel, and each has a
  `brass` push bar on the corridor side (egress direction into the stair). The EXIT signs above them come from the fixtures zone.
- Stair cores `stair_w` u 0.4–4.2 and `stair_e` u 42.24–46.04 × v 10.0–18.5 are enclosed plaster boxes (0.2 m walls) with a floor, a ceiling
  and 1 light panel (visible through the vision panels). There is no stair geometry.
- Colliders (0.2 m, y 0–5.4): both corridor walls over their full length (N, S × W, E), the corridor-end wall with the closed doors
  over its full length (`COL_CORRIDORS_{W,E}_end`), and all 4 walls of both cores.
- Walkables: `WALK_CORRIDORS_W` u 4.2–11.2 and `WALK_CORRIDORS_E` u 35.24–42.24 at 2.585. Each overlaps the foyer WALK by 0.1 m.
- Test-only switch: env `CORRIDORS_NOCEIL=1` skips the corridor/core ceilings, for top-down shots. It is never set in normal builds.

### Shots (scratch `.agent/ell-hall-corridors/`, 960×540, `--q=noglb` unless noted)
| shot | what |
|---|---|
| `fw.png` / `fe.png` | foyer centre (u 23.22, v 14.3), yaw 116.6 / 296.6: the corridor axis runs straight through the foyer side openings, the floor is continuous (carpet → corridor floor at the same level), and the end double doors and EXIT signs are visible |
| `mw_int.png` / `me.png` | inside W / E corridor looking at the end doors: doors, frames, base, light panels, plaques (fixtures) |
| `int_mw.png` | integration (`--only=ground,buildings,ell-hall`, with the exterior GLB): same as mw, with no clash |
| `topW_ov.png`, `topE_ov.png`, `topW_zoom.png` | top-down (pitch −90, fov 50, ceilings off). Overlay (`overlay_c.py`): red = facade window strips (2.70 m) extended across the corridor, green = doors, cyan/yellow = plan.json zones at floor level, magenta = wall outer faces / core walls at the wall top (y 5.4, which removes parallax) |

### Acceptance self-check
1. **Foyer-centre W/E shots: pass.** The corridor axis meets the side openings exactly, the floor is continuous and the end doors are visible (`fw`, `fe`).
2. **Top-down: pass.** Every door sits midway between two facade strips (on the piers) and none overlaps a strip. Wall tops sit on the
   plan.json lines (magenta) within about 1 px.
3. **Walk test: pass.** `walk.mjs` (Playwright, shared browser semaphore) steps a 0.35 m circle using the game's `walkable.heightAt`
   with a 0.55 m step and `colliders.resolve`. From the foyer centre along v 14.3 to both ends, the floor stays at 2.585 the whole way
   (no gap at the openings) and movement stops at u ≈ 4.5 / 41.9 (end wall). Along both corridors near each wall (v 13.4 / 15.2)
   the floor is continuous and nothing blocks. Walking toward each of the 8 doors stops about 0.3 m short of the wall face.
4. **Budget: pass.** About 2.1k visible tris in this zone (≤ 20k). It uses 9 palette materials only (plaster, dark_marble, corridor_floor, ceiling,
   downlight, door_wood, mahogany_dark, glass, brass) and creates no new materials. **z-fighting:** a coplanar-face scan of the .blend
   (`zfight.py`) found the door lintel soffit coplanar with the frame head, and I fixed it (lintel starts 1 cm up). What remains are
   bbox false positives on the rotated plan (floor/ceiling edges that only touch) and the frame-top faces, which only abut.

Known simplifications: the leaves are split around the vision lite, so faint seams show in grazing light. The corridor finishes
(plaster, no wainscot, VCT/terrazzo colour) are inferred.
