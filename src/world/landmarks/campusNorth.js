// campusNorth — Northeastern's residence & admin buildings north of Huntington Ave (Speare, Stetson,
// the Fenway / Hemenway / St. Stephen St halls, YMCA, East Village …) plus the cultural neighbors:
// Symphony Hall, NEC Jordan Hall, Huntington Theatre, Horticulture Hall and the Museum of Fine Arts.
// Everything is merged per material per chunk (see campusNorth/kit.js).
import * as THREE from 'three';
import { Builder, makeMaterials } from '../campusNorth/kit.js';
import { SignAtlas } from '../campusNorth/signs.js';
import { makeEnv, building, relabel, yawTo } from '../campusNorth/facade.js';
import { SPECS, LANDMARK_IDS } from '../campusNorth/specs.js';
import { buildLandmarks } from '../campusNorth/landmarks.js';
import { centroid } from '../../core/util.js';

/** viewpoint in front of the main entrance / longest street facade */
export function autoView(info) {
  if (!info) return null;
  let E, u;
  if (info.entries && info.entries.length) { E = info.entries[0].E; u = info.entries[0].u; }
  else { E = info.edges.filter((e) => e.street).sort((a, b) => b.L - a.L)[0] || info.edges.slice().sort((a, b) => b.L - a.L)[0]; u = E.L / 2; }
  const d = Math.min(14, Math.max(6, (E.street ? E.street.dist : 12) * 0.75));
  return [E.ax + E.tx * u + E.nx * d, E.az + E.tz * u + E.nz * d];
}

const specIds = [];
for (const s of SPECS) for (const id of s.ids) specIds.push(id);
export const replaces = [...new Set([...specIds, ...LANDMARK_IDS])];

export async function build(ctx) {
  const M = makeMaterials();
  const signs = new SignAtlas(2048);
  const B = new Builder();
  const env = makeEnv(ctx, B, signs);
  // composite outlines whose interior is modeled by parts
  for (const id of ['w29865786', 'w485216231', 'w240474014']) env.ignore.add(id);
  const byId = new Map(ctx.data.buildings.map((b) => [b.id, b]));
  const chunkOf = (x) => (x < -250 ? 'w' : x < 120 ? 'm' : 'e');

  for (const s of SPECS) {
    for (const id of s.ids) {
      const b = byId.get(id);
      if (!b) continue;
      const [cx] = centroid(b.p);
      B.chunk = chunkOf(cx);
      const per = (s.per && s.per[id]) || {};
      const spec = { ...s, ...per, osm: b, name: s.name || b.name || id, seed: id };
      if (id !== s.ids[0] && !per.sign) spec.sign = null;
      if (id !== s.ids[0] && !per.entries && Array.isArray(spec.entries)) spec.entries = 'auto';
      spec.h = per.h || s.h || b.h;
      try { const info = building(env, per.poly || b.p, spec); if (id === s.ids[0]) s._info = info; } catch (e) { console.warn('[campusNorth] building failed', id, e); }
    }
    // ids taken over by per-building modules (src/world/b/**, via their `replaces`) are filtered out of
    // ctx.data before this module runs; label only specs whose primary building is still ours.
    if (s.label) {
      const b = byId.get(s.ids[0]);
      if (!b) continue;
      const c = centroid(b.p);
      const t = s.label.view || autoView(s._info);
      relabel(ctx, s.label.name || b.name, {
        zh: s.label.zh, priority: 2, kind: s.label.kind || 'NEU', poly: b.p, x: c[0], z: c[1],
        teleport: t ? { x: t[0], z: t[1], yaw: yawTo(t[0], t[1], c[0], c[1]) } : { x: c[0], z: c[1] },
      });
    }
  }

  buildLandmarks(ctx, env, byId, chunkOf);

  // signs
  const stex = signs.texture();
  M.sign = new THREE.MeshStandardMaterial({ map: stex, transparent: false, alphaTest: 0.4, roughness: 0.55, metalness: 0.2, side: THREE.DoubleSide });
  M.signGlow = new THREE.MeshStandardMaterial({ map: stex, alphaTest: 0.4, roughness: 0.5, emissive: 0xffffff, emissiveMap: stex, emissiveIntensity: 0.15, side: THREE.DoubleSide });
  const stats = B.flush(ctx.scene, M, { noShadow: new Set(['glassW', 'glassD', 'sign', 'signGlow', 'door', 'lampGlow']) });
  console.log(`[module campusNorth-stats] meshes ${stats.meshes}, tris ${(stats.tris / 1000).toFixed(0)}k ` + Object.entries(stats.byMat).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ':' + (v / 1000).toFixed(0)).join(' '));

  ctx.time.onChange((t) => {
    const n = t.night;
    M.glassW.emissiveIntensity = n * 0.9;
    M.glassD.emissiveIntensity = n * 0.9;
    M.curtain.emissiveIntensity = n * 0.8;
    M.curtainG.emissiveIntensity = n * 0.8;
    M.signGlow.emissiveIntensity = 0.15 + n * 1.2;
    M.lampGlow.emissiveIntensity = n * 2.0;
  });
}
