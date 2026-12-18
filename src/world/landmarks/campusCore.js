// Central NEU academic core: Ell Hall (+ Blackman Auditorium & the Huntington Ave portico), Richards, Hayden,
// Churchill, Dodge, Curry Student Center, Snell Library, Snell Engineering, Mugar, Dana, Egan (+ Raytheon
// Amphitheater), Forsyth Building, Robinson, Hurtig, Cullinane, Latinx Student Cultural Center, plus
// Krentzman Quad (Husky statue, gateway signage), the Husky plaza and Centennial Common furniture.
import { pointInPoly } from '../../core/util.js';
import { SPECS } from '../campusCore/specs.js';
import { Buckets } from '../campusCore/geo.js';
import { createMaterials } from '../campusCore/textures.js';
import { createSignAtlas } from '../campusCore/signs.js';
import { buildBuilding, computeH } from '../campusCore/facade.js';
import { ellPortico, wallSigns } from '../campusCore/specials.js';
import { buildSite } from '../campusCore/site.js';

export const replaces = [...new Set(SPECS.flatMap((s) => s.ids))];

export async function build(ctx) {
  const byId = new Map(ctx.data.buildings.map((b) => [b.id, b]));
  const mats = createMaterials();
  const signs = createSignAtlas();
  mats.signs = signs.material;
  const bk = new Buckets();

  // heights of everything we model (for shared-wall detection)
  const myH = new Map();
  const specs = [];
  for (const sp of SPECS) {
    const b = byId.get(sp.ids[0]);
    if (!b && !sp.poly) { console.warn('campusCore: missing', sp.ids[0]); continue; }
    const spec = { ...sp, poly: sp.poly || b.p };
    if (sp.bandsFn) spec.bands = sp.bandsFn(spec);
    spec.H = computeH(spec);
    myH.set(sp.ids[0], spec.H);
    specs.push(spec);
  }
  const heightOf = (x, z, ignore) => {
    let h = 0;
    for (const b of ctx.footprints.near(x, z, 0)) {
      if (b.far || ignore.includes(b.id) || (b.minh || 0) > 2 || b.type === 'roof') continue;
      if (!pointInPoly(x, z, b.p)) continue;
      const hh = myH.has(b.id) ? myH.get(b.id) : (ctx.isReplaced(b) ? 0 : b.h);
      if (hh > h) h = hh;
    }
    return h;
  };

  const env = { ctx, bk, signs, mats, heightOf };
  const results = [];
  for (const spec of specs) {
    try {
      const res = buildBuilding(spec, env);
      if (spec.portico) ellPortico(res, env);
      if (spec.signs) wallSigns(res, env);
      results.push(res);
    } catch (e) { console.error('campusCore building', spec.key, e); }
  }
  // Round 2: site items (husky, gateway, plaza, benches, lamps, markers) are owned by b/core/site-* + husky-statue.
  if (!ctx.registry || !ctx.registry.some?.((m) => /^site-|husky-statue/.test(m.slug || ''))) {
    if (ctx.legacyCoreSite) { try { buildSite(env); } catch (e) { console.error('campusCore site', e); } }
  }

  bk.flush(ctx.scene, mats, { noShadow: ['signs', 'glass', 'medallion', 'paving', 'brickPave', 'banner', 'lampGlow'] });

  // ---------- labels (upgrade the auto labels: zh name, priority, teleport viewpoint) ----------
  for (const res of results) {
    const S = res.S;
    if (!S.name) continue;
    let tp = null;
    const e = (res.ents || []).find((q) => q.F) || null;
    const vAt = S.view ? S.view.at : null;
    if (e) {
      const dist = (S.view && S.view.dist) || 24;
      const p = e.F.P(e.s, 0, dist);
      tp = { x: p[0], z: p[2], yaw: Math.atan2(e.F.n[0], e.F.n[1]) };
    }
    void vAt;
    const existing = ctx.labels.list.find((l) => l.name === S.name && !l.part);
    const info = { zh: S.zh, priority: 2, kind: 'landmark', neu: true };
    if (tp) info.teleport = tp;
    if (existing) Object.assign(existing, info);
    else ctx.labels.add({ name: S.name, poly: S.poly, ...info });
  }
  if (ctx.legacyCoreSite) for (const [name, zh, tp] of [
    ['Krentzman Quadrangle', '克伦茨曼广场', { x: 60, z: -78, yaw: Math.atan2(-(74.5 - 60), -(-33.8 + 78)) }],
    ['Centennial Common', '百年草坪', { x: -60, z: 250, yaw: Math.atan2(-(-100 + 60), -(300 - 250)) }],
  ]) {
    const a = ctx.data.areas.find((q) => q.name === name && q.k.startsWith('leisure'));
    if (a) ctx.labels.add({ name, zh, poly: a.p, kind: 'area', priority: 2, teleport: tp });
  }
  // short alias so the menu shows the common name
  const egan = ctx.labels.list.find((l) => l.name && l.name.startsWith('Maureen and Richard J. Egan'));
  if (egan) egan.name = 'Egan Research Center';

  // ---------- night lighting ----------
  ctx.time.onChange((t) => {
    mats.glass.emissiveIntensity = t.night * 0.6;
    mats.curtain.emissiveIntensity = t.night * 0.5;
    mats.lampGlow.emissiveIntensity = 0.15 + t.night * 3.2;
    mats.signs.emissiveIntensity = 0;
  });
}
