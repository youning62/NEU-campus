// St. Stephen St between Gainsborough St and Massachusetts Ave (圣斯蒂芬街23-57号及28-56号): both rows of 4-storey
// bow-front rowhouses (28–56 even, 37–57 odd) and the 5-storey apartment houses at 50, 57 and 23–27 near Symphony Rd.
// Low-detail rebuild (owner request 2026-12-20): OSM footprints + BPDA roof heights, brick / brownstone fronts with
// stoops. Geometry: assets/glb/north/st-stephen-23-57.glb (Blender, .agent/ststephen/build_blend.py).
// This module: replaces, colliders.
import { buildRow } from './_ststephen/common.js';

export const meta = {
  name: 'St. Stephen St 23–57 (Gainsborough to Mass Ave)', zh: '圣斯蒂芬街23-57号', region: 'north',
  sources: ['osm:r9667952-r9667976,r9668836-r9668838', 'bpda:BOS-1BNQY-366LK-6610B', 'bpda:BOS-U9U94-035OR-QUWSZ',
    'bpda:BOS-Z5LUU-U85WX-235BM'],
};
export const replaces = ['r9667952', 'r9667953', 'r9667954', 'r9667955', 'r9667956', 'r9667957', 'r9667958', 'r9667959',
  'r9667960', 'r9667961', 'r9667962', 'r9667963', 'r9667964', 'r9667965', 'r9667966', 'r9667967', 'r9667968', 'r9667969',
  'r9667970', 'r9667971', 'r9667972', 'r9667973', 'r9667974', 'r9667975', 'r9667976', 'r9668836', 'r9668837', 'r9668838'];

export async function build(ctx) {
  buildRow(ctx, 'st-stephen-23-57', []);
}
