// 狙击对局 Sniper Duel — 皮肤 Skins: registry. 4 weapons x 21 looks (默认 Default + C01-C10, B01-B05, A01-A05).
// Data only (no three.js): weapons, tiers, part roles, the theme list, tier default effects, persistence, URL and the
// network code. Themes live in ./themes/ (one file per tier or per theme); add one by importing it below.
import C_TIER from './themes/c-tier.js';
import B01 from './themes/b01-neon-night.js';
import B02 from './themes/b02-glacier.js';
import B03 from './themes/b03-magma.js';
import B04 from './themes/b04-circuit.js';
import B05 from './themes/b05-aurora.js';
import A01 from './themes/a01-husky-spirit.js';
import A02 from './themes/a02-noreaster.js';
import A03 from './themes/a03-stellar-tide.js';
import A04 from './themes/a04-foundry.js';
import A05 from './themes/a05-hologram.js';

export const TIERS = {
  D: { zh: '默认', en: 'Default', color: '#ffffff' },
  C: { zh: 'C 级 经典', en: 'C · Classic', color: '#7f9cc6' },
  B: { zh: 'B 级 精品', en: 'B · Premium', color: '#a56bf0' },
  A: { zh: 'A 级 至臻', en: 'A · Elite', color: '#ffb545' },
};

/** the four skinnable weapons. knifeIdx: index in KNIFE_KEYS (knife-anim.js) */
export const WEAPONS = [
  { key: 'rifle', zh: '狙击枪', en: 'Sniper rifle', url: 'skin_rifle', knifeIdx: -1 },
  { key: 'M9', zh: 'M9 刺刀', en: 'M9 Bayonet', url: 'skin_m9', knifeIdx: 0 },
  { key: 'BF', zh: '蝴蝶刀', en: 'Butterfly', url: 'skin_bf', knifeIdx: 1 },
  { key: 'KB', zh: '爪刀', en: 'Karambit', url: 'skin_kb', knifeIdx: 2 },
];
export const WEAPON_KEYS = WEAPONS.map((w) => w.key);
export const knifeWeapon = (idx) => WEAPONS.find((w) => w.knifeIdx === idx)?.key || 'M9';

/**
 * part maps: a weapon's own material (rifle: weapons/sniper.js mats() keys; knives: their GLB material names; the
 * owner's butterfly GLB: its bones) -> theme layer role. null = keep the original (the scope lens stays glass).
 * Roles: primary (blade / rifle stock, handguard, receiver, scope body: the big surfaces), secondary (handle / barrel, rails),
 * accent (guard, inlays / rifle scope rings, bolt knob, magazine), trim (pommel, latch, finger ring / rifle chrome).
 */
export const PART_ROLES = {
  rifle: { wood: 'primary', woodDark: 'primary', guard: 'primary', metal: 'primary', scope: 'primary', dark: 'secondary', black: 'secondary', ring: 'accent', knob: 'accent', mag: 'accent', chrome: 'trim', lens: null },
  M9: { steel: 'primary', olive: 'secondary', black: 'accent', steelDark: 'trim' },
  KB: { steel: 'primary', red: 'secondary', black: 'trim' },
  BF: { steel: 'primary', steelDark: 'secondary', teal: 'accent', purple: 'accent', gold: 'trim' },
  BF_GLB: [[/navaja/i, 'primary'], [/mango/i, 'secondary'], [/seguro/i, 'trim']],
};
/** third-person weapon parts (characters.js skinPart attribute): 0 primary, 1 secondary, 2 accent, 3 keep */
export const TP_PART = { primary: 0, secondary: 1, accent: 2, keep: 3 };
/** texture density per weapon (x layer.scale, which is tiles per metre on a knife-sized part) */
export const TEX_MUL = { rifle: 0.45, M9: 1, BF: 1, KB: 1, tpRifle: 0.5, tpKnife: 1 };

const DEFAULT = { id: 'default', tier: 'D', zh: '默认', en: 'Default', swatch: '#c9ced6', desc: { zh: '出厂外观', en: 'The stock look' }, layers: null };
export const THEMES = [DEFAULT, ...C_TIER, B01, B02, B03, B04, B05, A01, A02, A03, A04, A05];
export const SKIN_IDS = THEMES.map((t) => t.id);
const BY_ID = Object.fromEntries(THEMES.map((t) => [t.id, t]));

/** canonical id ('c03' -> 'C03', unknown -> 'default') */
export function normId(id) { const s = String(id ?? '').trim(); const u = s.toUpperCase(); return BY_ID[u] ? u : BY_ID[s] ? s : 'default'; }
export const getTheme = (id) => BY_ID[normId(id)];
export const skinIndex = (id) => Math.max(0, SKIN_IDS.indexOf(normId(id)));

/** tier default effects (a theme's fx overrides any field). Tier A also gets a generic draw, inspect and kill until a
 *  theme brings its own (see ./system.js genericA). */
export const TIER_FX = {
  D: null, C: null,
  B: { trail: true, tracer: true, flash: true, sweep: 0.55, sparks: 14, equipSound: 'shimmer', inspectRun: 1 },
  A: { trail: true, tracer: true, flash: true, sweep: 0.6, sparks: 18, equipSound: 'shimmer', inspectRun: 1.2, attack: 'A:swing', shot: 'A:shot' },
};
/** the resolved effect set of a theme: tier defaults + theme fx */
export function themeFx(t) {
  const base = TIER_FX[t.tier];
  if (!base) return null;
  const fx = { ...base, ...(t.fx || {}) };
  fx.color = fx.color || TIERS[t.tier].color; fx.color2 = fx.color2 || '#ffffff';
  if (fx.trail === true) fx.trail = [fx.color, fx.color2];
  if (fx.tracer === true) fx.tracer = fx.color;
  if (fx.flash === true) fx.flash = fx.color2;
  return fx;
}

/** the layer of role `role` for weapon w (theme.weapons[w][role] fields override theme.layers[role]); a missing role
 *  falls back trim -> accent -> secondary -> primary */
export function resolveLayer(t, w, role) {
  if (!t.layers || !role) return null;
  const chain = ['trim', 'accent', 'secondary', 'primary'];
  let r = role; while (!t.layers[r] && chain.indexOf(r) < chain.length - 1) r = chain[chain.indexOf(r) + 1];
  const L = t.layers[r]; if (!L) return null;
  const o = t.weapons?.[w]?.[role];
  return o ? { ...L, ...o, key: `${t.id}:${role}:${w}` } : { ...L, key: `${t.id}:${r}` };
}

// ---- selection: per weapon id; localStorage neu-sniper-skin-<rifle|M9|BF|KB>; URL ?skin_rifle=C03&skin_m9=A01 ...
export const storageKey = (w) => `neu-sniper-skin-${w}`;
export function loadSelection(q) {
  const sel = {};
  for (const w of WEAPONS) {
    let id = q?.get?.(w.url);
    if (!id) { try { id = localStorage.getItem(storageKey(w.key)); } catch { /* private mode */ } }
    sel[w.key] = normId(id);
  }
  return sel;
}
export function saveSelection(w, id) { try { localStorage.setItem(storageKey(w), normId(id)); } catch { /* private mode */ } }

/** network code: 4 x 5 bits (skin index 0..20 per weapon, WEAPONS order) */
export function packSkins(sel) { let p = 0; WEAPONS.forEach((w, i) => { p |= (skinIndex(sel?.[w.key]) & 31) << (i * 5); }); return p; }
export function unpackSkins(p) { const sel = {}; WEAPONS.forEach((w, i) => { sel[w.key] = SKIN_IDS[((p | 0) >> (i * 5)) & 31] || 'default'; }); return sel; }

/** a seeded random selection (bots): ~15 % default, 50 % C, 23 % B, 12 % A per weapon */
export function randomSelection(rand) {
  const by = (tier) => THEMES.filter((t) => t.tier === tier);
  const sel = {};
  for (const w of WEAPONS) {
    const r = rand(), pool = r < 0.15 ? [DEFAULT] : r < 0.65 ? by('C') : r < 0.88 ? by('B') : by('A');
    sel[w.key] = pool[Math.floor(rand() * pool.length) % pool.length].id;
  }
  return sel;
}
