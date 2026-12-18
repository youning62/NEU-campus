// West Village region: facade-spec presets for src/world/lib/facadeKit.js (spec schema: photo-to-model SKILL.md §4).
// These are STARTING POINTS for the region's recurring styles so colours/material keys are shared (facadeKit caches
// materials by role|colour|kind -> identical colours across buildings = shared materials = fewer GPU state changes).
// Always override with your own measurements:  const spec = wvMerge(WV_SPECS.wvStone, { bays: {...}, window: {...} });
// If your measured colour differs clearly from a preset (sampled in comparable light), use your colour.
import { PAL } from './palette.js';

export function wvMerge(base, over) {
  if (over === undefined) return structuredClone(base);
  if (Array.isArray(over) || typeof over !== 'object' || over === null) return over;
  const out = structuredClone(base || {});
  for (const [k, v] of Object.entries(over)) out[k] = (v && typeof v === 'object' && !Array.isArray(v)) ? wvMerge(out[k] || {}, v) : v;
  return out;
}

export const WV_SPECS = {
  // NOTE (review): WV A North is salmon cast stone (PAL.wvSalmon) with fine horizontal joints, WV H is white precast + teal glass.
  //   Override wall.color per building from your photos.
  // West Village A-H (1999-2004): buff cast-stone panels, punched windows with dark frames, glazed blue curtain bays
  wvStone: {
    wall: { color: PAL.wvStone, material: 'precast' },
    trim: { color: PAL.wvTrim },
    base: { h: 0.6, color: PAL.wvStoneDark, depth: 0.04 },
    ground_h: 4.2, floor_h: 3.05,
    window: { w: 1.6, sill: 0.8, head: 2.6, type: 'punched', recess: 0.18, frame: PAL.mullion, glass: '#4d6577', mullions: { v: 1, h: 0 }, sill_depth: 0.05 },
    cornice: { h: 0.5, depth: 0.25 }, parapet: { h: 0.9, coping: true },
    lit: 0.4,
  },
  wvCurtain: {
    wall: { color: PAL.glass, material: 'glass' },
    window: { type: 'curtain', glass: PAL.glass, frame: '#9aa3a8' },
    curtain: { module_w: 1.5, mullion_w: 0.07, transom_h: [0.9], spandrel: '#56708a', frame: '#9aa3a8' },
    lit: 0.4,
  },
  // classic NEU red brick + limestone trim (1950s-60s: Cabot, Leon St halls, law buildings) — verify colour per building
  neuBrick: {
    wall: { color: PAL.brickRed, material: 'brick' },
    trim: { color: PAL.limestone },
    base: { h: 1.0, color: PAL.limestone, depth: 0.05 },
    ground_h: 4.0, floor_h: 3.5,
    window: { w: 1.5, sill: 0.9, head: 2.6, type: 'punched', recess: 0.12, frame: '#d9d6cf', glass: '#3b4652', mullions: { v: 1, h: 1 }, sill_depth: 0.06 },
    cornice: { h: 0.4, depth: 0.2 }, parapet: { h: 0.8, coping: true },
    lit: 0.35,
  },
  // 1990s-2000s orange/red brick + precast (Behrakis, Shillman, Marino type) — verify
  modernBrick: {
    wall: { color: PAL.brickOrange, material: 'brick' },
    trim: { color: PAL.precast },
    base: { h: 0.8, color: PAL.precast, depth: 0.05 },
    ground_h: 4.5, floor_h: 3.7,
    window: { w: 1.8, sill: 0.8, head: 2.8, type: 'punched', recess: 0.15, frame: '#3a3d40', glass: '#41576a', mullions: { v: 1, h: 1 }, sill_depth: 0.06 },
    cornice: { h: 0.5, depth: 0.3 }, parapet: { h: 1.0, coping: true },
    lit: 0.35,
  },
};
