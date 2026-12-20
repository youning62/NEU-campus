# Brief: `annex-porch-block` — small grey block in front of the Wentworth Annex porch (region `fenway`, LOW PRIORITY)

You are the building agent for a small unnamed structure in a 1:1 rebuild of Northeastern University's Boston campus (three.js game at `/home/user/neu-campus`). It is a simple job: BPDA-height massing plus photo-matched materials.

- **Blender source:** `assets/blender/fenway/annex-porch-block.blend` (new: model at real-world coordinates, with X east, Y north = −game z, Z up, in metres) → export `assets/glb/fenway/annex-porch-block.glb`. Follow `research/dispatch/BLENDER_SWITCH.md`, `.claude/skills/blender-model/SKILL.md` and `_common.md` → "Blender workflow".
- **JS module:** `src/world/b/fenway/annex-porch-block.js`, containing only `meta`, `replaces`, collider and (optional) label. No JS geometry.
- **meta:** `{ name: 'Wentworth Annex porch block', zh: '温特沃斯附楼门廊小楼', region: 'fenway', sources: [...] }`
- **replaces:** `["w212127841"]`
- **OSM:** `w212127841`, 4 pts: (-413.0, 457.9), (-410.2, 452.8), (-407.7, 454.1), (-410.5, 459.3) game x,z. That is about 2.8 × 5.8 m. OSM h = 12.0 is an *estimate* and almost certainly wrong.
- **Height:** use BPDA (`loadBpda().forOsm('w212127841')`, or `bpda_export.py`). In the wit-annex compare (Mapillary 806094155642069), it reads as a low grey concrete/stone block (about 3–4 m) beside the arched porch on Parker St, partly hidden by shrubs.
- **Materials:** match the photo: grey board-formed concrete or stone, coping, any door or vent visible. Check the Mapillary images around the Annex porch facing the block.
- **Budget:** ≤ 4 draw calls, ≤ 5k tris, GLB < 200 KB.
- **Neighbours:** wit-annex (accepted; do not touch its .blend). Make sure the block doesn't intersect the wit-annex porch/terrace.

## Compares required
- `research/buildings/annex-porch-block/compare-parker.png` (street view of the block with the Annex porch) and one aerial crop.

Only edit your own files (module, .blend, .glb, research folder); append attribution to `research/ATTRIBUTION.md`. Never use Google imagery. Do not run git.
