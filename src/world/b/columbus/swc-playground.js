// Carter Playground tot lot: the children's playground of the William E. Carter Playground park (City of Boston, rebuilt
// with Northeastern 2017-18), on the Southwest Corridor side of Columbus Ave between SquashBusters, the Columbus Parking
// Garage and the Carter Field air dome. Plus the seasonal air dome itself (late Nov - Mar, 72 ft = 21.9 m), which
// covers the north turf field.
//
// Geometry is Blender-authored: assets/blender/columbus/swc-playground.blend (generated headless by
// research/buildings/swc-playground/make_blend.py) -> assets/glb/columbus/swc-playground.glb. This module only adds
// colliders, walkable surfaces (mound, stone stacks, deck), keep-outs and labels from _swc-playground/layout.json,
// which the same Blender script writes so the two never drift apart.
//
// What the references show (owner photos park-1..6, 2026-12; Mapillary panoramas along the Columbus Ave sidewalk;
// BPDA 2023 ortho; Esri aerial for reference only) and what is modelled:
//  - two yellow parabolic swing arches sharing a V foot, with nest swings, on lavender-blue rubber;
//  - an inclusive merry-go-round (steel disc flush with the surface, pink seat panels, steel rails);
//  - curved stacked-stone seat walls with granite caps, a stone bench, boulders and log stumps in a sand/gravel bed;
//  - a green rubber mound with stacked flat-stone steps and an orange slide;
//  - a navy/orange play structure (decks, panels, spiral slide, steel slide, rope-net ring) on green rubber;
//  - a concrete splash pad with blue spray bollards, benches, a navy hip shade canopy and a light-blue sail;
//  - a wooden deck with railings against SquashBusters; a hip-roof brick-pier pavilion and a brick-pier gateway on
//    Columbus Ave; black ring-band ornamental fencing (Columbus side) and black chain-link (dome side);
//  - post-top lamps and a tall field-light pole (lamp heads glow at night), the "Welcome" sign post (only text modelled);
//  - the air dome: ribbed white membrane over the OSM pitch footprint, entry vestibule on the playground side; it glows
//    faintly at night (lit from inside).
// Trees are not modelled: the site is a greenery keep-out flagged trees:'greenery' (LiDAR trees), with the hard play
// surfaces as blocking keep-outs.
import { label } from './_kit/index.js';
import LAYOUT from './_swc-playground/layout.json';

export const meta = {
  name: 'Carter Playground tot lot',
  zh: '卡特运动场儿童游乐场',
  region: 'columbus',
  sources: [
    'owner photos park-1..6 (2026-12, private, not committed)',
    'mapillary:2002216151152944', 'mapillary:1303870858539711', 'mapillary:1421309119795241', 'mapillary:2366454187523994', 'mapillary:1146332934555565',
    'osm:leisure=playground / leisure=pitch / leisure=park Carter Playground', 'bpda:ortho-2023 (PDDL)', 'esri:world-imagery (reference only)',
    'news.northeastern.edu (dome height 72 ft, tot lot facts; text only)',
  ],
};
export const replaces = [];
// the OSM playground polygon drew a brown speckle ground (and blocked greenery); this module owns the ground there now
export const hidesAreas = [{ k: 'leisure=playground', near: [291.0, 178.0], r: 15 }];

/** mound height (same formula as make_blend.py) */
function moundFn(m) {
  return (x, z) => {
    const dx = x - m.c[0], dz = z - m.c[1];
    const s = dx * m.C[0] + dz * m.C[1], t = dx * m.N[0] + dz * m.N[1];
    const d = Math.hypot(s / m.rx, t / m.rz);
    return d >= 1 ? m.y0 : m.y0 + m.h * 0.5 * (1 + Math.cos(Math.PI * d));
  };
}

export async function build(ctx) {
  const Lt = LAYOUT, C = Lt.colliders;
  for (const l of C.lines) ctx.colliders.addPolyline(l.p, l.y0, l.y1);
  for (const [x, z, r, y0, y1] of C.circles) ctx.colliders.addCircle(x, z, r, y0, y1);
  for (const p of C.polys) ctx.colliders.addPolygon(p.p, p.y0, p.y1);

  // walkable: the whole site sits ~0.07-0.11 m above grade; the deck, stone stacks / steps and the mound rise above it
  ctx.walkable.addFlat(Lt.outline, 0.07);
  for (const f of Lt.walk.flat) ctx.walkable.addFlat(f.poly, f.y);
  for (const f of Lt.walk.fn) ctx.walkable.addFn(f.poly, moundFn(f));

  // keep-outs: the whole site is planted park ground (greenery plants LiDAR trees there), the play surfaces, deck,
  // pavilion, shade canopy and dome block trees; every keep-out blocks streetscape scatter
  ctx.siteKeepOut = ctx.siteKeepOut || [];
  for (const p of Lt.keepout.flag) { const q = p.slice(); q.trees = 'greenery'; ctx.siteKeepOut.push(q); }
  for (const p of Lt.keepout.hard) ctx.siteKeepOut.push(p.slice());

  label(ctx, {
    name: meta.name, zh: meta.zh, poly: Lt.outline, kind: 'area', priority: 2,
    teleport: Lt.teleport,
  });
  label(ctx, { name: 'Carter Field air dome (seasonal)', zh: '卡特球场充气穹顶（冬季）', poly: Lt.dome.poly, kind: 'landmark', priority: 1 });
}
