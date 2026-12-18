// Region `core` kit entry. Usage in src/world/b/core/<slug>.js:
//   import { Kit, bays, floors, PAL } from './_kit/index.js';
export { Kit, Mass, bays, floors, pickWin, place, frame, orient, cleanPoly, offsetPoly, boxGeom, cylGeom, M } from './building.js';
export { Bucket, frameBox, profileSweep } from './geo.js';
export { WIN, winUV, nightLit } from './mat.js';

/**
 * Region palette (sampled from reference photos; per-building agents should re-sample and may add their own,
 * but reuse these when the real material matches so the campus reads coherently).
 */
export const PAL = {
  // 1930s-50s "Northeastern" buff/grey brick (Ell, Richards, Hayden, Churchill, Dodge) — light warm grey
  neuBuff: '#cfcbc2', neuBuffMortar: '#d9d6cf',
  neuLimestone: '#d8d3c6',
  steelFrame: '#4d5660',
  // later red/brown brick (Snell Library, Curry, Egan, Snell Eng.) — re-sample per building
  red: '#8e4a36', brown: '#6e4334',
  precastTan: '#cbbfa6',
  granite: '#8d8a86',
  roof: '#8d8c87', roofWhite: '#d9d8d3',
  bronze: '#3a3a38', darkMetal: '#2f3133', aluminium: '#a9adb0',
  neuRed: '#c8102e',
};
