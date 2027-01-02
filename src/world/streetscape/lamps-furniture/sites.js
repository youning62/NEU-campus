// lamps-furniture: site furniture, the site-integration API of the west campus rebuild.
//
// A site module (src/world/b/**, built before the streetscape) declares
//   masks  areas inside which lamps-furniture drops its own items: always the rule-placed ones (walk lamps, benches,
//          bins, bollards, hitches, news / utility boxes); on request also its photo lists, the City street lights and
//          the dataset items (racks, phones, hydrants, meters, City BigBelly bins, Bluebikes docks);
//   items  typed furniture the site wants, drawn by lamps-furniture in its batched meshes (all furniture one draw call,
//          all lamp glass one more), with colliders, and for lamps the night glow, halo, point light and lamp pool.
// Two ways in, both optional, both read once when the streetscape builds (after every site module has built):
//   (a) a data file  research/buildings/<module name>/furniture.json   <module name> = its src/world/b/_registry.js
//       name, e.g. site-west-village-south; bundled automatically, nothing to register. Read when the module put
//       something in the scene (main.js tags it 'b/<module name>'), i.e. a site that is off leaves its list off too;
//   (b) at build time  (ctx.siteFurniture ||= []).push({ id, masks, items })  from the site module's build().
// Schema (file or object; game metres, x east, z south, y up):
//   { "id": "site-west-village-south",                       optional (default: the module name)
//     "masks": [ { "id": "court", "poly": [[x, z], ...],     >= 3 points; or "rings": [[[x, z], ...], ...] with
//                  "rule": "even-odd" (inside = inside an odd number of rings) or "union" (default)
//                  "suppress": ["generic"] } ],               any of generic | photo | lamps | dataset (default generic)
//     or "masks": { "rings": [...], "rule": "even-odd", "deck": [ring, ...], "deck_y": 8.75, "suppress": [...] }
//     "items": [ { "type": "bench", "x": -200.1, "z": 280.4,
//                  "y": 0.35,              base height (deck, terrace, planter top); omitted: "base": "deck" -> deck_y,
//                                          else the ground there (site walkable, street region surface, sidewalk)
//                  "heading_deg": 180,     compass bearing the front faces (0 north, 90 east); or "yaw" (game yaw in
//                                          degrees: 0 north, 90 west) or "ry" (radians, three.js rotation.y);
//                                          omitted: faces the nearest walk (racks: along the nearest wall)
//                  "count": 3, "gap": 2.4, optional row of count units gap m apart along the item's left-right axis
//                  "evidence": [...] }      free text (kept in the debug export, not drawn)
//              ],
//     "sightings": [ same as items, + "accuracy_m" ] }   photo-only positions: placed when accuracy_m <= 5, the
//                                                         evidence has a year >= 2019 (or none) and it is not marked
//                                                         "place": false or "may be gone"
//   types: lamp-acorn lamp-acorn2 (twin acorn) lamp-lantern lamp-goose lamp-led lamp-cobra bollard-light bollard
//          bench bench-white bench-metal can can-round bigbelly-pair bigbelly-black planter rack-hoop rack-wave
//          rack-grid rack-hitch adirondack phone-tower phone-wall; plain words are understood too (lamp + subtype
//          "acorn" / "double acorn", bike rack + "wave" / "U", litter bin + "solar" / "round", emergency phone +
//          "mount": "wall", bollard light, movable chair + "Adirondack" ...). "spaces" in a rack's subtype sets its units.
// Merging: a site item within 2.5 m of a City light / dataset item of the same class is the same object: drawn once,
// at the site's base height (lamps keep the region table's photo-checked type where it has one; racks take the
// site's heading and size; phones keep the dataset placement).
// Placement: lamps stand where listed. Other furniture steps up to 1 m (0.25 m rings) off a carriageway / kerb / ramp
// (the street region surface, else the road model), a tree trunk (site tree claims, BPRD inventory, west campus LiDAR
// trunks; greenery trees a claim polygon hides do not count), a building or another item, else it is skipped and
// listed; a moved item takes the ground height there.
// Racks are laid unit by unit with the dataset racks' rules (units inside a building, on a carriageway, at the tracks
// or on a trunk are left out); a row listed on a wall line steps out from the wall (<= 1.5 m) if that lays more units.
// Wall phones go on the nearest wall within 4 m.
// Rules: only the west campus region is touched (region.js core(): items and mask effects outside it, within 0.3 m + the
// item's reach of its edge, or near the Snell exclusion X are ignored and listed in the debug export); unknown types
// and items without finite x / z are skipped; nothing here throws.
import sampleList from '../../../../research/streets/lamps-furniture/sites/sample.json';
import { pip } from './region.js';

export const SUPPRESS = ['generic', 'photo', 'lamps', 'dataset'];
export const TYPES = ['lamp-acorn', 'lamp-acorn2', 'lamp-lantern', 'lamp-goose', 'lamp-led', 'lamp-cobra', 'bollard-light', 'bollard',
  'bench', 'bench-white', 'bench-metal', 'can', 'can-round', 'bigbelly-pair', 'bigbelly-black', 'planter', 'rack-hoop', 'rack-wave',
  'rack-grid', 'rack-hitch', 'adirondack', 'phone-tower', 'phone-wall'];
const KNOWN = new Set(TYPES);

const num = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(+v) ? null : +v);
const ringOf = (r) => (Array.isArray(r) ? r.filter((p) => Array.isArray(p) && num(p[0]) !== null && num(p[1]) !== null).map((p) => [+p[0], +p[1]]) : []);
const bbOf = (rings) => rings.flat().reduce((b, [x, z]) => [Math.min(b[0], x), Math.min(b[1], z), Math.max(b[2], x), Math.max(b[3], z)], [1e9, 1e9, -1e9, -1e9]);

/** plain words -> a TYPES name (null = not furniture lamps-furniture draws) */
export function siteType(it) {
  const t = String(it?.type || '').toLowerCase().trim(), s = String(it?.subtype || '').toLowerCase();
  if (KNOWN.has(t) && t !== 'bench' && t !== 'can') return t; // plain 'bench' / 'can' are refined by the subtype below
  if (/^(lamp|light|street ?light|lamp ?post|post-top lamp)$/.test(t)) {
    if (/double|twin|two globes|2 globes/.test(s)) return 'lamp-acorn2';
    if (/lantern/.test(s)) return 'lamp-lantern';
    if (/cobra/.test(s)) return 'lamp-cobra';
    if (/pendant|goose|crook/.test(s)) return 'lamp-goose';
    if (/led|shoebox|steel pole/.test(s) && !/acorn/.test(s)) return 'lamp-led';
    return 'lamp-acorn';
  }
  if (/bollard ?light|light ?bollard/.test(t)) return 'bollard-light';
  if (t === 'bollard') return 'bollard';
  if (t === 'bench') return /white/.test(s) ? 'bench-white' : /alumin|steel|metal/.test(s) ? 'bench-metal' : 'bench';
  if (/bin|trash|litter|^can$|compactor/.test(t)) {
    if (/solar|compactor|big ?belly/.test(s)) return /black/.test(s) && !/blue/.test(s) ? 'bigbelly-black' : 'bigbelly-pair';
    if (/recycl/.test(s)) return 'bigbelly-pair';
    return /round/.test(s) ? 'can-round' : 'can';
  }
  if (/rack/.test(t)) return /wave/.test(s) ? 'rack-wave' : /grid/.test(s) ? 'rack-grid' : /hitch|ring/.test(s) ? 'rack-hitch' : 'rack-hoop';
  if (/phone|blue ?light/.test(t)) return it?.mount === 'wall' || /wall/.test(s) ? 'phone-wall' : 'phone-tower';
  if (/chair/.test(t) && /adirondack/.test(s)) return 'adirondack';
  if (t === 'planter') return 'planter';
  return null;
}

/** front yaw in radians (three.js rotation.y, model front = local +z) or null */
function ryOf(it) {
  const r = num(it?.ry); if (r !== null) return r;
  const y = num(it?.yaw); if (y !== null) return (y * Math.PI) / 180 + Math.PI;
  const h = num(it?.heading_deg ?? it?.heading); if (h !== null) return Math.PI - (h * Math.PI) / 180;
  return null;
}

function normSet(src, idDefault, origin) {
  const out = { id: String(src?.id || src?.site || idDefault), origin, masks: [], items: [], skipped: [], bad: 0, deckY: null };
  const supOf = (m) => new Set(Array.isArray(m?.suppress) ? m.suppress.filter((s) => SUPPRESS.includes(s)) : ['generic']);
  const addMask = (id, rings, rule, sup, deck = false) => {
    rings = rings.map(ringOf).filter((r) => r.length >= 3);
    if (!rings.length) { out.bad++; return; }
    out.masks.push({ id: String(id), rings, rule: rule === 'even-odd' ? 'even-odd' : 'union', sup, bb: bbOf(rings), bbs: rings.map((r) => bbOf([r])), deck });
  };
  const M = src?.masks;
  if (Array.isArray(M)) {
    M.forEach((m, i) => addMask(m?.id ?? i, m?.rings || (m?.poly ? [m.poly] : []), m?.rule, supOf(m)));
  } else if (M && typeof M === 'object') {
    const sup = supOf(M);
    if (Array.isArray(M.rings)) addMask('site', M.rings, M.rule, sup);
    if (Array.isArray(M.deck) && M.deck.length) addMask('deck', M.deck, 'union', sup, true);
    out.deckY = num(M.deck_y);
  }
  const take = (it, sighting) => {
    const x = num(it?.x), z = num(it?.z), type = siteType(it);
    const tag = String(it?.id || it?.type || '?').slice(0, 60);
    if (x === null || z === null) { out.bad++; return; }
    if (!type) { out.skipped.push([tag, x, z, 'type not drawn: ' + String(it?.type || '?').slice(0, 40)]); return; }
    if (sighting) {
      const acc = num(it.accuracy_m);
      const years = (String(Array.isArray(it.evidence) ? it.evidence.join(' ') : it.evidence ?? '').match(/\b(19|20)\d\d\b/g) || []).map(Number);
      const old = years.length > 0 && Math.max(...years) < 2019;
      if (it.place === false || (acc !== null && acc > 5) || old || /may be gone/i.test(String(it.where || '') + ' ' + String(it.note || ''))) {
        out.skipped.push([tag, x, z, 'sighting not placed (' + (acc !== null && acc > 5 ? 'accuracy ' + acc + ' m' : old ? 'evidence before 2019' : 'may be gone / place false') + ')']);
        return;
      }
    }
    const base = String(it.base || '').toLowerCase();
    let y = num(it.y);
    if (y === null && base === 'deck' && out.deckY !== null) y = out.deckY;
    const count = Math.max(1, Math.min(40, Math.round(num(it.count ?? it.n) || 1)));
    const gap = num(it.gap) > 0 ? num(it.gap) : null;
    const sp = /(\d+)\s*spaces/i.exec(String(it.subtype || '')), spaces = num(it.spaces) ?? (sp ? +sp[1] : null);
    const ev = Array.isArray(it.evidence) ? it.evidence.map(String).join('; ') : it.evidence ?? it.ev;
    out.items.push({ set: out.id, id: tag, type, x, z, y, ry: ryOf(it), count, gap, spaces, base, sighting, mount: it.mount || null,
      ev: ev == null ? null : String(ev).slice(0, 240) });
  };
  for (const it of Array.isArray(src?.items) ? src.items : []) try { take(it, false); } catch { out.bad++; }
  for (const it of Array.isArray(src?.sightings) ? src.sightings : []) try { take(it, true); } catch { out.bad++; }
  return out;
}

function inMask(m, x, z) {
  if (x < m.bb[0] || x > m.bb[2] || z < m.bb[1] || z > m.bb[3]) return false;
  let n = 0;
  for (let i = 0; i < m.rings.length; i++) {
    const b = m.bbs[i];
    if (x < b[0] || x > b[2] || z < b[1] || z > b[3] || !pip(x, z, m.rings[i])) continue;
    if (m.rule === 'union') return true;
    n++;
  }
  return n % 2 === 1;
}

/** -> { sets, masks, masked(x, z, what) -> mask | null, items, summary } ; never throws */
export async function loadSiteFurniture(ctx) {
  const sets = [];
  try {
    const names = new Set();
    for (const o of ctx?.scene?.children || []) {
      const m = o?.userData?.module;
      if (typeof m === 'string' && m.startsWith('b/')) names.add(m.slice(2));
    }
    for (const n of names) {
      if (!/^[\w.-]+$/.test(n)) continue;
      let j = null;
      try { j = (await import(`../../../../research/buildings/${n}/furniture.json`)).default; } catch { continue; } // no list in the bundle
      if (j && typeof j === 'object') sets.push(normSet(j, n, 'research/buildings/' + n + '/furniture.json'));
    }
  } catch (e) { console.warn('[lamps-furniture] site furniture files:', e?.message || e); }
  try {
    for (const s of Array.isArray(ctx?.siteFurniture) ? ctx.siteFurniture : []) if (s && typeof s === 'object') sets.push(normSet(s, 'ctx-' + sets.length, 'ctx.siteFurniture'));
  } catch (e) { console.warn('[lamps-furniture] ctx.siteFurniture:', e?.message || e); }
  try { // the API's own test list, only with ?lfsitetest
    if (typeof location !== 'undefined' && /[?&]lfsitetest/.test(location.search)) sets.push(normSet(sampleList, 'lf-sample', 'research/streets/lamps-furniture/sites/sample.json'));
  } catch { /* ignore */ }
  const masks = sets.flatMap((s) => s.masks.map((m) => ({ ...m, set: s.id })));
  const masked = (x, z, what) => {
    for (const m of masks) if (m.sup.has(what) && inMask(m, x, z)) return m;
    return null;
  };
  const items = sets.flatMap((s) => s.items);
  const summary = sets.map((s) => ({ id: s.id, origin: s.origin, masks: s.masks.map((m) => `${m.id}:${m.rule}:${m.rings.length}:${[...m.sup].join('+')}`), items: s.items.length, skipped: s.skipped, bad: s.bad }));
  return { sets, masks, masked, items, summary };
}
