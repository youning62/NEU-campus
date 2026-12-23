// Fenway Center (芬威中心) — 77 St. Stephen St. Former Gothic Revival church, now NEU's event venue.
// GEOMETRY IS AUTHORED IN BLENDER: assets/blender/north/fenway-center.blend -> assets/glb/north/fenway-center.glb
// (window pass 2026-12-23: research/buildings/fenway-center/facades.py)
// (the GLB replaces the meshes built here; ?noglb shows the simple OSM-footprint massing below as a fallback).
// This module owns: replaces, colliders, label/teleport, night hookup. Research: research/buildings/fenway-center/spec.md.
// Massing: BPDA BOS-E3034-G31ML-BFHCR (aisle pent roofs 6.0-7.5 m, eaves 13.8 m, ridge 19.17 m).
import { M, Batch, shell, osm, label, finish } from './_kit/index.js';

export const meta = {
  name: 'Fenway Center', zh: '芬威中心', region: 'north',
  sources: [
    'mapillary:1607109350718071', 'mapillary:1622136152392912', 'mapillary:1142769168297951', 'mapillary:1718297856697655',
    'mapillary:781484252756431', 'mapillary:221461879372952', 'mapillary:380402936579281', 'mapillary:948532222352406',
    'mapillary:2679279649034795', 'mapillary:228842205603632', 'mapillary:203372834707033', 'mapillary:916079232490201',
    'bpda:BOS-E3034-G31ML-BFHCR', 'bpda:ortho-2023', 'esri:aerial (reference only)',
  ],
};
export const replaces = ['w212126995', 'w212127008'];

// nave frame used for the few logic-only positions below (same frame as the Blender model):
// origin = E corner of the SE front, s toward NW along the nave, n outward on the NE side.
const O = [134.1, -239.0], T = [-0.736, -0.677], N = [0.677, -0.736];
const at = (s, n) => [O[0] + T[0] * s + N[0] * n, O[1] + T[1] * s + N[1] * n];

export async function build(ctx) {
  const main = osm(ctx, 'w212126995'), annex = osm(ctx, 'w212127008');
  // colliders: main footprint up to the ridge, annex, the NE porch that projects 0.45 m beyond the OSM line
  ctx.colliders.addPolygon(main.p, 0, 19.2);
  ctx.colliders.addPolygon(annex.p, 0, 6.0);
  ctx.colliders.addPolygon([at(18.6, 0), at(22.0, 0), at(22.0, 0.45), at(18.6, 0.45)], 0, 7.5);
  // ?noglb fallback: plain massing from the OSM footprints (no hand-placed geometry)
  // r2 site edge: black iron picket fence (1.5 m on a granite curb) at the back of the sidewalk around the NE planted
  // beds, gate opposite the NE porch door (fence + beds are modelled in the .blend). siteKeepOut stops streetscape's 'ststephen-n' railing,
  // street trees and lamps from doubling it on the corner piece.
  // r3: SE narthex run (wall -> street edge -> 3.6 m step-out to the NE run's first point), one continuous line
  // open gap (paved) in front of the red narthex door: n -9.15..-6.35 on the SE run
  const fS = [[127.4, -231.6], [128.88, -230.26], at(-2.073, -9.15)];
  const fA = [at(-2.051, -6.35), [135.58, -237.66], at(1.6, 0), [133.4, -240.6], [138.4, -247.8], at(19.451, 8.624)];
  ctx.colliders.addPolyline(fS, 0, 1.5);
  const fB = [at(21.149, 8.546), [122.3, -261.3], at(23.8, 5.8)];
  ctx.colliders.addPolyline(fA, 0, 1.5);
  ctx.colliders.addPolyline(fB, 0, 1.5);
  ctx.siteKeepOut = ctx.siteKeepOut || [];
  ctx.siteKeepOut.push([[133.49, -239.68], [133.97, -240.2], [139.34, -247.93], [122.75, -261.84], [120.96, -259.92],
    at(23.8, 5.8), at(22.0, 5.8), at(22.0, 0), at(1.6, 0)]);
  ctx.siteKeepOut.push([at(1.6, 0), at(-2.7, 0), at(-2.7, -6.35), at(0.53, -6.35)],      // r3 SE bed, minus the door gap
    [at(0.06, -9.15), at(-2.7, -9.15), at(-2.7, -10.0), at(-0.08, -10.0)]);
  const B = new Batch();
  shell(B, ctx, main.p, { h: 13.8, mat: M.brick, color: '#c39a6c', roofColor: '#6e6d70', collide: false });
  shell(B, ctx, annex.p, { h: 4.2, mat: M.brick, color: '#c39a6c', roofColor: '#6e6d70', collide: false });
  label(ctx, { name: 'Fenway Center', zh: '芬威中心', poly: main.p, view: at(-6, -6), look: at(8, -5), kind: 'NEU', priority: 2 });
  finish(ctx, B, 'fenway-center');
}
