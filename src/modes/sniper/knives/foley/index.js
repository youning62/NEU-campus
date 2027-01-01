// 狙击对局 Sniper Duel — knife sound styles (v19): 10 per knife, the knife draw (切刀) and every other foley of that
// knife (inspect, lock-ins) play in the chosen style.
//   爪刀 karambit 'KB' and 刺刀 M9 'M9': the same ten, metal + the blade tearing the air, 1 crispest .. 10 dullest
//                                       (blade-sounds.js; the M9 plays them lower and heavier)
//   蝴蝶刀 butterfly 'BF':               ten crisp metal-on-metal clacks (butterfly-sounds.js)
// The choice: F7 sound panel (tabs 爪刀 / 蝴蝶刀 / M9, ▶ preview of the draw and the inspect, 选用 use), saved in
// localStorage under knifeSoundStorageKey(key); URL ?kbsound= / ?bfsound= / ?m9sound= (1..10 or a style id) for one
// visit. The engine (knife-audio-engine.js) keeps the index per knife: engine.setStyle(key, i).
import { BF_SOUND_STYLES, registerButterflySounds } from './butterfly-sounds.js';
import { BLADE_SOUND_STYLES, registerKarambitSounds, registerM9Sounds } from './blade-sounds.js';

export { registerButterflySounds, registerKarambitSounds, registerM9Sounds };

/** style lists per knife key: [{ id, zh, en, desc, p }] (order = ?kbsound=1..10 etc.) */
export const KNIFE_SOUND_STYLES = { KB: BLADE_SOUND_STYLES, BF: BF_SOUND_STYLES, M9: BLADE_SOUND_STYLES };
/** panel tab order and labels (the owner's order: karambit, butterfly, M9) */
export const KNIFE_SOUND_TABS = [
  { key: 'KB', zh: '爪刀', en: 'Karambit', note: '金属声 + 破风声，1 最清脆 → 10 最沉闷 · metal + the blade tearing the air, 1 crispest → 10 dullest' },
  { key: 'BF', zh: '蝴蝶刀', en: 'Butterfly', note: '清脆的金属碰撞声，十种 · ten crisp metal-on-metal clacks' },
  { key: 'M9', zh: 'M9', en: 'Bayonet', note: '和爪刀同一套十种（金属 + 破风，清脆 → 沉闷），M9 刀身更长更重，整体更低更沉 · the karambit\'s ten, played lower and heavier for the longer blade' },
];
/** default style id per knife */
export const KNIFE_SOUND_DEFAULTS = { KB: 'crisp', BF: 'crisp-steel', M9: 'crisp' };
/** URL parameter per knife */
export const KNIFE_SOUND_PARAMS = { KB: 'kbsound', BF: 'bfsound', M9: 'm9sound' };
export const knifeSoundStorageKey = (key) => `neu-sniper-knifesound-${key}`;

/** '3' (1-based, the URL form) or a style id -> index into KNIFE_SOUND_STYLES[key], -1 if unknown */
export function knifeSoundIndex(key, v) {
  const list = KNIFE_SOUND_STYLES[key];
  if (!list || v === null || v === undefined || v === '') return -1;
  const s = String(v).trim();
  if (/^\d+$/.test(s)) { const n = +s; return n >= 1 && n <= list.length ? n - 1 : -1; }
  return list.findIndex((x) => x.id === s);
}
