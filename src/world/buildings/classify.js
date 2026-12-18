// Building classification: picks an architectural style + estimated height for every generic OSM building.
import * as THREE from 'three';
import { T } from './atlas.js';

const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const pick = (R, arr) => arr[Math.floor(R() * arr.length) % arr.length];
const jitter = (R, c, a = 0.08) => { const f = 1 + (R() - 0.5) * a * 2; return [c[0] * f, c[1] * f, c[2] * f]; };

export const PAL = {
  brick: ['#9a4430', '#8a3a2a', '#a24e36', '#7e3628', '#a8563c', '#874434', '#73362a', '#944e3a', '#9e3e30'],
  brickTan: ['#c2a27c', '#b8956e', '#cdb08a', '#a88a68'],
  brownstone: ['#86634d', '#7a5844', '#8f6c54', '#6f513f'],
  neuBrick: ['#97432f', '#a14c36', '#8a3d2c', '#a65a42', '#8f4a36'],
  limestone: ['#d6cdb8', '#cfc5b0', '#ddd5c4', '#c9c0ac'],
  concrete: ['#b3afa6', '#a9a69e', '#bdb8ae', '#9d9a93', '#c4bfb4'],
  panel: ['#d9d9d6', '#c9ced2', '#a9b0b6', '#e0dcd2', '#b99c84', '#8e969c'],
  clap: ['#e3dccb', '#b8c6cc', '#cdb88e', '#a4b5a3', '#e6ddd0', '#b9a593', '#93a7b9', '#d6c2a8', '#c7cfc0'],
  stoneGray: ['#b4ada2', '#a59e93', '#c2bcb0', '#8f8a82'],
  roof: ['#5f5e5b', '#6d6c68', '#7d7c77', '#545454', '#8a857c', '#a8a7a2', '#c8c8c3', '#c4c6c4'],
  slate: ['#5c6068', '#4f535a', '#676a70', '#58524e'],
  cornice: ['#e9e5dc', '#3b3632', '#6f5a4a', '#e1dbcf', '#2f3134', '#8a6e58'],
};

function colorFromTag(c) {
  if (!c) return null;
  const map = { white: '#e8e6e0', silver: '#c0c4c8', grey: '#9a9a96', gray: '#9a9a96', red: '#a04a3a', brown: '#7a5a44', black: '#3a3a3a', beige: '#d8ccb0', yellow: '#d8c890', tan: '#c8b090' };
  const k = String(c).toLowerCase().trim();
  try { return map[k] ? lin(map[k]) : lin(k); } catch (e) { return null; }
}

/** ring stats */
export function stats(ring) {
  let A = 0, P = 0, cx = 0, cz = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, z1] = ring[i], [x2, z2] = ring[(i + 1) % ring.length];
    A += x1 * z2 - x2 * z1; P += Math.hypot(x2 - x1, z2 - z1); cx += x1; cz += z1;
  }
  A = Math.abs(A) / 2; cx /= ring.length; cz /= ring.length;
  const hp = P / 2, disc = hp * hp - 4 * A;
  const short = disc > 0 ? (hp - Math.sqrt(disc)) / 2 : Math.sqrt(A);
  return { A, P, cx, cz, short, long: A / Math.max(short, 0.5) };
}

function district(x, z) {
  if (x > 105 && z < 130 && z > -760 && !(x < 260 && z < -300)) return 'southend';
  if (z < -250 && x < 260) return 'fenway';
  if (x < -150 && z > 40) return 'missionhill';
  if (z > 130) return 'roxbury';
  return 'campus';
}

const GLASS_NAMES = /Lyra|Dalton|Viridian|Harlo|Trilogy|Pierce|Prudential|Hancock|1001 Boylston|Van Ness|Bower|citizenM|Boylston|Fenway Center|Lightview|Vertex|Belvidere|Mandarin|Avalon|Ruggles|Tower|Commons/i;
const CONC_NAMES = /Symphony Plaza|Church Park|Christian Science|Administration|Colonnade|Housing|Hospital|Garage|Center/i;

/**
 * Returns a style spec:
 * { key, up, bayW, fh, gnd, gBayW, gfH, blank, blankM, tint, gTint, roofTint, cornice:{h,o,tint}|null,
 *   parapet, topBand, topTile, roof, rh, rooftop, rowFront, bayP, mansard, h, minh }
 */
export function classify(b, st, ctx, R, opts) {
  const { shopNear } = opts;
  const dist = district(st.cx, st.cz);
  const type = b.type || 'yes';
  const name = b.name || '';
  const neu = /Northeastern/i.test(b.op || '') || (name && ctx.NEU_NAMES.test(name)) || type === 'university' || type === 'college' || type === 'dormitory';
  const est = !!b.est;
  const mat = (b.mat || '').toLowerCase();
  let S = null;
  const base = { blank: T.brickBlank, blankM: 3, cornice: null, parapet: 0.8, topBand: 0.9, topTile: null, roof: 'flat', rooftop: true, rowFront: false, bayP: 0, gTint: null, tm: 3 };

  const H0 = b.h, A = st.A;
  const isGarage = type === 'parking' || type === 'garage' && A > 300 || /garage|parking/i.test(name) || b.amenity === 'parking';
  const isChurch = type === 'church' || type === 'chapel' || type === 'cathedral' || b.amenity === 'place_of_worship';
  const tiny = type === 'shed' || (type === 'garage' && A < 300) || type === 'outbuilding' || type === 'container' || type === 'toilets' || type === 'service' || type === 'elevator' || (est && A < 30);

  const brickT = () => jitter(R, lin(pick(R, R() < 0.85 ? PAL.brick : PAL.brickTan)));

  const row = (variant) => {
    const brown = variant === 'brown';
    const S2 = {
      ...base, key: 'row', up: brown ? T.stoneWin : T.brickWin, bayW: 2.15, fh: 3.35,
      gnd: T.rowBase, gBayW: 2.15, gfH: 1.35,
      tint: brown ? jitter(R, lin(pick(R, PAL.brownstone))) : brickT(),
      blank: T.brickBlank, cornice: { h: 0.55, o: 0.4, tint: lin(pick(R, PAL.cornice)) },
      parapet: 0.35, topBand: 0.75, rooftop: false, rowFront: true, bayP: 0.72, chimneys: true,
    };
    if (brown) S2.gTint = S2.tint; else S2.gTint = jitter(R, lin(pick(R, PAL.brownstone)), 0.05);
    return S2;
  };

  if (tiny) {
    S = { ...base, key: 'shed', up: T.brickBlank, bayW: 3, fh: 3, gnd: null, gfH: 0, tint: R() < 0.5 ? brickT() : lin(pick(R, PAL.concrete)), blank: R() < 0.5 ? T.brickBlank : T.stoneBlank, parapet: 0.3, topBand: 0, rooftop: false };
    S.h = est ? 3.2 + R() * 1.5 : H0;
  } else if (isGarage) {
    S = { ...base, key: 'garage', up: T.garage, bayW: 7.5, fh: 3.05, gnd: T.garage, gBayW: 7.5, gfH: 3.4, tint: lin(pick(R, PAL.concrete)), blank: T.stoneBlank, parapet: 1.05, topBand: 1.05, topTile: T.stoneBlank, rooftop: false, roofTile: T.stoneBlank };
    S.h = est ? 3.4 + 3.05 * (3 + Math.floor(R() * 4)) + 1.05 : H0;
  } else if (isChurch) {
    const tint = jitter(R, lin(pick(R, R() < 0.5 ? PAL.stoneGray : PAL.brownstone)));
    S = { ...base, key: 'church', up: T.churchWin, bayW: 4.2, fh: 7, gnd: null, gfH: 0, tint, blank: T.stoneBlank, parapet: 0.4, topBand: 0.8, rooftop: false, roof: 'gabled', roofTint: lin(pick(R, PAL.slate)) };
    S.h = est ? 14 + R() * 6 : H0;
  } else if (H0 >= 32 && !est) {
    // towers
    let kind;
    if (mat === 'glass' || GLASS_NAMES.test(name)) kind = 'glass';
    else if (mat === 'concrete' || CONC_NAMES.test(name)) kind = 'concrete';
    else if (mat === 'brick' || (neu && R() < 0.75)) kind = 'neu';
    else { const r = R(); kind = r < 0.45 ? 'glass' : r < 0.72 ? 'panel' : 'concrete'; }
    S = tower(kind, R, base, neu);
    S.h = H0;
  } else if (neu || mat === 'brick' && !est) {
    if (mat === 'glass') S = tower('glass', R, base, true);
    else if (mat === 'concrete') S = tower('concrete', R, base, true);
    else {
      S = { ...base, key: 'neu', up: T.neuWin, bayW: 3.0, fh: 3.8, gnd: T.instG, gBayW: 3.0, gfH: 4.6, tint: jitter(R, lin(pick(R, PAL.neuBrick))), gTint: jitter(R, lin(pick(R, PAL.limestone)), 0.03), blank: T.brickBlank, parapet: 0.9, topBand: 1.3, topTile: T.stoneBlank, topTint: lin(pick(R, PAL.limestone)), cornice: R() < 0.5 ? { h: 0.4, o: 0.25, tint: lin(pick(R, PAL.limestone)) } : null };
    }
    S.h = est ? 4.6 + 3.8 * (3 + Math.floor(R() * 3)) + 1.3 : H0;
  } else if (mat === 'glass') { S = tower('glass', R, base, false); S.h = est ? 18 : H0; }
  else if (mat === 'concrete') { S = tower('concrete', R, base, false); S.h = est ? 16 : H0; }
  else if (mat === 'metal' || mat === 'steel') { S = tower('panel', R, base, false); S.h = est ? 12 : H0; }
  else if (type === 'retail' || type === 'commercial' || type === 'supermarket' || type === 'fuel' || (b.amenity && /restaurant|fast_food|cafe|fuel|bank/.test(b.amenity))) {
    S = commercial(R, base, brickT);
    S.h = est ? (A > 1500 ? 7 + R() * 3 : (R() < 0.5 ? 5 : 8.5 + R() * 2.5)) : H0;
  } else if (type === 'industrial' || type === 'warehouse') {
    S = { ...base, key: 'industrial', up: T.brickWin, bayW: 4.5, fh: 4.2, gnd: T.brickBlank, gBayW: 4, gfH: 4.5, tint: brickT(), blank: T.brickBlank, parapet: 0.8, topBand: 0.9 };
    S.h = est ? 9 + R() * 4 : H0;
  } else if (type === 'train_station' || type === 'stadium' || type === 'civic' || type === 'fire_station' || type === 'school' || type === 'hotel' || type === 'office') {
    S = tower(R() < 0.4 ? 'office' : (R() < 0.5 ? 'neu' : 'panel'), R, base, false);
    if (type === 'fire_station' || type === 'school') S = { ...S, ...{ up: T.brickWin, bayW: 2.8, tint: brickT(), gnd: T.instG, gTint: lin(pick(R, PAL.limestone)) } };
    S.h = est ? 10 + R() * 5 : H0;
  } else {
    // residential & generic
    const small = A < 430 && st.short < 13;
    if (dist === 'southend' && small) {
      S = row(R() < 0.33 ? 'brown' : 'brick');
      const nF = R() < 0.72 ? 3 : 2;
      S.mansard = R() < 0.5;
      S.h = est ? S.gfH + nF * S.fh + (S.mansard ? 3.2 : 0.5) : H0;
      if (!est) S.mansard = S.mansard && H0 > 11 && H0 < 18;
    } else if (dist === 'fenway' && A < 2200) {
      S = row(R() < 0.15 ? 'brown' : 'brick');
      S.key = 'apt';
      if (R() < 0.45) { S.up = T.brickWin2; S.bayW = 3.1; S.gBayW = 3.1; }
      S.fh = 3.2; S.bayP = A < 600 ? 0.45 : 0.25; S.parapet = 0.7; S.topBand = 1.0; S.chimneys = false; S.stoopLow = true;
      S.cornice = { h: 0.7, o: 0.5, tint: lin(pick(R, PAL.cornice)) };
      const nF = 4 + Math.floor(R() * 2.2);
      S.h = est ? S.gfH + nF * S.fh + 1.0 : H0;
    } else if ((dist === 'missionhill' || dist === 'roxbury') && A < 260) {
      S = {
        ...base, key: 'house', up: T.clapWin, bayW: 2.3, fh: 3.0, gnd: T.clapWin, gBayW: 2.3, gfH: 3.4,
        tint: jitter(R, lin(pick(R, PAL.clap)), 0.05), blank: T.clapWin, blankM: 2.3, parapet: 0.3, topBand: 0.6,
        cornice: { h: 0.45, o: 0.35, tint: lin(pick(R, ['#efece4', '#e6e2d8', '#5a5048'])) }, rooftop: false,
        rowFront: true, bayP: 0.5, stoopLow: true, bayAngled: true,
      };
      if (dist === 'roxbury' && R() < 0.5) { S = row('brick'); S.key = 'row'; S.bayP = 0.3; S.mansard = false; }
      const nF = dist === 'missionhill' ? (R() < 0.7 ? 2 : 1) : (R() < 0.5 ? 2 : 1);
      S.h = est ? S.gfH + nF * S.fh + 0.6 : H0;
      S.gable = R() < 0.45;
    } else if (small) {
      S = row(R() < 0.2 ? 'brown' : 'brick');
      S.bayP = dist === 'campus' ? 0.35 : 0.5; S.mansard = R() < 0.25;
      const nF = 2 + Math.floor(R() * 2);
      S.h = est ? S.gfH + nF * S.fh + (S.mansard ? 3.2 : 0.5) : H0;
      if (!est) S.mansard = false;
    } else {
      // larger residential / generic blocks
      const r = R();
      if (r < 0.45) {
        S = { ...base, key: 'aptblock', up: R() < 0.5 ? T.brickWin2 : T.brickWin, bayW: 2.8, fh: 3.1, gnd: T.instG, gBayW: 3.0, gfH: 3.8, tint: brickT(), gTint: lin(pick(R, PAL.limestone)), blank: T.brickBlank, parapet: 0.8, topBand: 1.0, cornice: R() < 0.5 ? { h: 0.5, o: 0.35, tint: lin(pick(R, PAL.cornice)) } : null };
      } else if (r < 0.7) S = tower('panel', R, base, false);
      else if (r < 0.85) S = tower('office', R, base, false);
      else S = tower('concrete', R, base, false);
      const nF = A > 3000 ? 3 + Math.floor(R() * 4) : 3 + Math.floor(R() * 3);
      S.h = est ? S.gfH + nF * S.fh + S.topBand : H0;
    }
  }
  S.h = Math.max(S.h, (b.minh || 0) + 2.5);
  S.minh = b.minh || 0;
  // tag colours
  const tc = colorFromTag(b.col);
  if (tc) {
    S.tint = tc;
    const lum = tc[0] * 0.3 + tc[1] * 0.55 + tc[2] * 0.15;
    if (lum > 0.35 && (S.up === T.brickWin || S.up === T.neuWin || S.up === T.brickWin2)) { S.up = T.officeWin; S.blank = T.stoneBlank; }
  }
  if (mat === 'stone' && S.up !== T.churchWin) { S.up = S.key === 'row' ? T.stoneWin : T.officeWin; S.blank = T.stoneBlank; if (!tc) S.tint = jitter(R, lin(pick(R, PAL.limestone))); }
  const rc = colorFromTag(b.rcol);
  S.roofTint = rc || S.roofTint || jitter(R, lin(pick(R, PAL.roof)), 0.06);
  if (b.roof && b.roof !== 'flat') S.roof = b.roof;
  S.rh = b.rh || null;
  if (shopNear && S.key !== 'garage' && S.key !== 'church' && S.key !== 'shed') S.shop = true;
  if (b.type === 'roof') S.canopy = true;
  return S;
}

function tower(kind, R, base, neu) {
  if (kind === 'glass') {
    const g2 = R() < 0.4;
    return { ...base, key: 'glass', up: g2 ? T.glassCW2 : T.glassCW, bayW: 1.55, fh: 3.9, gnd: T.lobbyG, gBayW: 3.2, gfH: 5.5, tint: jitter(R, lin(pick(R, ['#b8c4cc', '#9fb0bc', '#c8ccd0', '#8c9aa4'])), 0.05), blank: T.metal, blankM: 2, parapet: 1.4, topBand: 1.6, topTile: T.metal, topTint: lin(pick(R, ['#c4c8cc', '#9aa2a8', '#e0e2e4'])), crown: R() < 0.7 };
  }
  if (kind === 'panel') {
    return { ...base, key: 'panel', up: T.panelWin, bayW: 2.8, fh: 3.4, gnd: T.lobbyG, gBayW: 3.0, gfH: 4.6, tint: jitter(R, lin(pick(R, PAL.panel)), 0.05), blank: T.metal, blankM: 2, parapet: 1.0, topBand: 1.2, topTile: T.metal, crown: R() < 0.3 };
  }
  if (kind === 'concrete') {
    return { ...base, key: 'concrete', up: T.concWin, bayW: 3.0, fh: 3.5, gnd: R() < 0.5 ? T.lobbyG : T.instG, gBayW: 3.0, gfH: 4.5, tint: jitter(R, lin(pick(R, PAL.concrete)), 0.05), gTint: lin(pick(R, PAL.concrete)), blank: T.stoneBlank, parapet: 1.0, topBand: 1.4, topTile: T.stoneBlank, crown: R() < 0.3 };
  }
  if (kind === 'office') {
    return { ...base, key: 'office', up: T.officeWin, bayW: 2.6, fh: 3.7, gnd: T.instG, gBayW: 3.0, gfH: 4.8, tint: jitter(R, lin(pick(R, PAL.limestone)), 0.05), gTint: lin(pick(R, PAL.limestone)), blank: T.stoneBlank, parapet: 0.9, topBand: 1.2, cornice: R() < 0.4 ? { h: 0.6, o: 0.4, tint: lin(pick(R, PAL.limestone)) } : null };
  }
  // neu brick tower
  return { ...base, key: 'neu', up: T.neuWin, bayW: 3.0, fh: 3.6, gnd: T.instG, gBayW: 3.0, gfH: 4.8, tint: jitter(R, lin(pick(R, PAL.neuBrick))), gTint: lin(pick(R, PAL.limestone)), blank: T.brickBlank, parapet: 1.0, topBand: 1.5, topTile: T.stoneBlank, topTint: lin(pick(R, PAL.limestone)) };
}

function commercial(R, base, brickT) {
  const brick = R() < 0.6;
  return {
    ...base, key: 'commercial', up: brick ? T.brickWin : T.officeWin, bayW: brick ? 2.6 : 2.8, fh: 3.5,
    gnd: T.shopG, gBayW: 4.2, gfH: 4.2, tint: brick ? brickT() : jitter(R, lin(pick(R, PAL.limestone.concat(PAL.concrete)))),
    blank: brick ? T.brickBlank : T.stoneBlank, parapet: 0.8, topBand: 0.9, shop: true,
    cornice: R() < 0.4 ? { h: 0.45, o: 0.3, tint: lin(pick(R, PAL.cornice)) } : null,
  };
}
