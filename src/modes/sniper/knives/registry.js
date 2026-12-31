// 狙击对局 Sniper Duel — knife module registry (shared). Network order: 0 M9 bayonet, 1 butterfly, 2 karambit.
// Importing this file registers every knife's static clip data (knife-anim.js CLIPS / TUNE) for the gameplay state
// machine; the GLBs are only parsed when the knife manager calls load() at mode start.
import { registerKnifeMeta } from '../knife-anim.js';
import { createM9Bayonet, meta as m9Meta } from './m9Bayonet.js';
import { createButterflyKnife, meta as bfMeta } from './butterflyKnife.js';
import { createKarambit, meta as kbMeta } from './karambit.js';

export const KNIFE_FACTORIES = [createM9Bayonet, createButterflyKnife, createKarambit];
export const KNIFE_METAS = [m9Meta, bfMeta, kbMeta];
for (const m of KNIFE_METAS) registerKnifeMeta(m);

/** fresh module instances (one set per viewmodel) */
export function createKnifeModules() { return KNIFE_FACTORIES.map((f) => f()); }
