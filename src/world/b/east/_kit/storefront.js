// Storefront parts for east shop blocks and ground floors (Huntington Ave, Gainsborough, Westland, Mass Ave).
// Overlay style: a storefront is drawn just in front of an existing wall (d >= 0.02), so a shop block can dress a
// building it does not own. If you own the building, leave a hole in your wall instead and pass recess: 0.
//
//   import { storefront, awning, bladeSign } from '../b/east/_kit/storefront.js';   // from src/world/shopblocks/
//   storefront(K, B, E, u0, u1, {
//     y0: 0.15,                 // sidewalk level (sidewalks are y = 0.15)
//     h: 3.3,                   // top of the glazing / bottom of the sign band (above y0)
//     bulkhead: 0.45,           // solid kick plate under the glass (0 = full-height glass)
//     frame: '#1d1d1d',         // mullion / frame paint colour; mullions every `mull` m
//     mull: 1.6,
//     doors: [{ u: 1.2, w: 1.0, h: 2.2, recess: 0.6 }],          // u = door centre relative to u0
//     sign: { text: 'BOSTON SHAWARMA', h: 0.75, bg: '#7b1c1c', fg: '#ffffff', font: 'bold 64px Arial', glow: true,
//             board: true, band: 0.9 },   // board=false -> letters only on the band / wall
//     awning: { color: '#1f5130', depth: 1.1, h: 0.9, type: 'shed' | 'box' | 'dome', text: 'WINGS OVER BOSTON',
//               textColor: '#ffffff', y: 2.9 },     // y = awning bottom (above y0); default h + 0.05 - h_awning
//     pilasters: '#5a3a2a',     // optional piers at both ends (paint colour) or material key e.g. 'brownstoneE'
//     grille: false,            // roll-up security grille box above the glass
//     hours: true,              // small door vinyl / OPEN sign (glow at night)
//   })
// Returns { top } (top of sign band).
import { P3 } from './index.js';

export function storefront(K, B, E, u0, u1, o = {}) {
  const y0 = o.y0 ?? 0.15, h = o.h ?? 3.2, bulk = o.bulkhead ?? 0.45, mullW = o.mull ?? 1.6;
  const fr = K.paint(o.frame || '#202020');
  const yG0 = y0 + bulk, yG1 = y0 + h, d0 = o.d ?? 0.03;
  const W = u1 - u0;
  // pilasters
  let a = u0, b = u1;
  if (o.pilasters) {
    const pw = o.pilasterW ?? 0.35;
    for (const [p0, p1] of [[u0, u0 + pw], [u1 - pw, u1]]) {
      if (K.M[o.pilasters]) B.boxE(o.pilasters, E, p0, p1, y0 - 0.15, yG1 + (o.sign?.band ?? 0.9), d0, d0 + 0.18, {});
      else K.pbox(B, K.paint(o.pilasters), E, p0, p1, y0 - 0.15, yG1 + (o.sign?.band ?? 0.9), d0, d0 + 0.18, {});
    }
    a += pw; b -= pw;
  }
  // bulkhead
  if (bulk > 0) K.pbox(B, fr, E, a, b, y0, yG0, d0, d0 + 0.08, { ends: false, bottom: false });
  // doors define gaps in the glass
  const doors = (o.doors || []).map((dd) => ({ w: 1.0, h: 2.2, recess: 0.0, ...dd, uc: u0 + dd.u }));
  // glass back plane (one quad; doors drawn over it)
  B.quad('shopGlass', P3(E, a, yG0, d0 + 0.02), P3(E, b, yG0, d0 + 0.02), P3(E, b, yG1, d0 + 0.02), P3(E, a, yG1, d0 + 0.02), [a, yG0], [b, yG0], [b, yG1], [a, yG1], [E.nx, 0, E.nz]);
  // frame: head, sill, mullions
  K.pbox(B, fr, E, a, b, yG1 - 0.08, yG1 + 0.04, d0, d0 + 0.1, { ends: false });
  K.pbox(B, fr, E, a, b, yG0 - 0.02, yG0 + 0.05, d0, d0 + 0.11, { ends: false });
  const nM = Math.max(1, Math.round((b - a) / mullW));
  for (let i = 0; i <= nM; i++) {
    const u = a + (b - a) * i / nM;
    if (doors.some((dd) => Math.abs(u - dd.uc) < dd.w / 2 + 0.05)) continue;
    K.pbox(B, fr, E, u - 0.04, u + 0.04, yG0, yG1, d0, d0 + 0.1, { top: false, bottom: false });
  }
  if (o.transom !== false && h > 2.9) K.pbox(B, fr, E, a, b, y0 + 2.35, y0 + 2.42, d0, d0 + 0.09, { ends: false });
  for (const dd of doors) {
    const ua = dd.uc - dd.w / 2, ub = dd.uc + dd.w / 2, rd = dd.recess;
    // door leaf (glass with frame)
    K.pbox(B, fr, E, ua - 0.06, ub + 0.06, y0, y0 + dd.h + 0.06, d0 - rd, d0 - rd + 0.06, { bottom: false });
    B.quad('shopGlass', P3(E, ua + 0.08, y0 + 0.25, d0 - rd + 0.07), P3(E, ub - 0.08, y0 + 0.25, d0 - rd + 0.07), P3(E, ub - 0.08, y0 + dd.h - 0.08, d0 - rd + 0.07), P3(E, ua + 0.08, y0 + dd.h - 0.08, d0 - rd + 0.07), [0, 0], [1, 0], [1, 2], [0, 2], [E.nx, 0, E.nz]);
    K.pbox(B, K.paint('#b8b8b0'), E, dd.uc + dd.w * 0.3, dd.uc + dd.w * 0.34, y0 + 0.9, y0 + 1.3, d0 - rd + 0.07, d0 - rd + 0.12, {}); // handle
    if (rd > 0.05) { // recess side returns + floor
      K.pbox(B, fr, E, ua - 0.1, ua - 0.04, y0, y0 + dd.h + 0.1, d0 - rd, d0 + 0.08, { top: false, bottom: false });
      K.pbox(B, fr, E, ub + 0.04, ub + 0.1, y0, y0 + dd.h + 0.1, d0 - rd, d0 + 0.08, { top: false, bottom: false });
    }
    if (o.hours) { const r = K.sign('OPEN', { font: 'bold 54px Arial', fg: '#ff3b30', bg: '#120606', h: 72, pad: 14 }); K.signAt(B, r, E, dd.uc + dd.w + 0.4, y0 + 1.6, 0.22, d0 + 0.05, true); }
  }
  // sign band
  let top = yG1;
  if (o.sign) {
    const s = { h: 0.7, band: 0.9, bg: '#222222', fg: '#ffffff', font: 'bold 64px Helvetica, Arial, sans-serif', board: true, glow: true, ...o.sign };
    const bandTop = yG1 + s.band;
    if (s.board) K.pbox(B, K.paint(s.bg), E, a, b, yG1 + 0.04, bandTop, d0, d0 + (s.boxDepth ?? 0.16), {}, s.glowBoard ? 'paintGlow' : 'paint');
    if (s.text) {
      const rect = K.sign(s.text, { font: s.font, fg: s.fg, bg: s.board ? s.bg : null, h: 96, pad: 18, sub: s.sub, subFont: s.subFont });
      const maxW = (b - a) * 0.92, hh = Math.min(s.h, maxW / rect.aspect);
      K.signAt(B, rect, E, s.u != null ? u0 + s.u : (a + b) / 2, yG1 + 0.04 + (s.band - hh) / 2, hh, d0 + (s.board ? (s.boxDepth ?? 0.16) + 0.005 : 0.03), s.glow);
    }
    top = bandTop;
  }
  if (o.grille) K.pbox(B, K.paint('#8d8f91'), E, a, b, yG1 - 0.32, yG1 - 0.08, d0 + 0.1, d0 + 0.3, {});
  if (o.awning) awning(K, B, E, a, b, { y: (o.awning.y ?? (h - (o.awning.h ?? 0.9) + 0.1)) + y0, ...o.awning, y0 });
  return { top };
}

/** fabric awning from u0..u1. type 'shed' (sloped, with valance), 'box' (boxy, flat top) or 'dome' (quarter-round). */
export function awning(K, B, E, u0, u1, { y, h = 0.9, depth = 1.1, color = '#1f4f2e', type = 'shed', text = null, textColor = '#ffffff', font = 'bold 60px Helvetica, Arial, sans-serif', valance = 0.25, glow = false } = {}) {
  const sw = K.paint(color), n = [E.nx, 0, E.nz];
  const yT = y + h;
  if (type === 'dome') {
    const seg = 6;
    for (let i = 0; i < seg; i++) {
      const t0 = (Math.PI / 2) * i / seg, t1 = (Math.PI / 2) * (i + 1) / seg;
      const p = (u, t) => P3(E, u, y + Math.sin(t) * h, 0.02 + Math.cos(t) * depth);
      K.pq(B, sw, p(u0, t0), p(u1, t0), p(u1, t1), p(u0, t1), [E.nx, 1, E.nz]);
    }
  } else {
    // sloped top
    K.pq(B, sw, P3(E, u0, y + valance, depth), P3(E, u1, y + valance, depth), P3(E, u1, type === 'box' ? y + valance + 0.05 : yT, type === 'box' ? 0.02 : 0.02), P3(E, u0, type === 'box' ? y + valance + 0.05 : yT, 0.02), [E.nx, 1, E.nz]);
    if (type === 'box') K.pq(B, sw, P3(E, u0, y + valance + 0.05, 0.02), P3(E, u1, y + valance + 0.05, 0.02), P3(E, u1, yT, 0.02), P3(E, u0, yT, 0.02), n);
    // valance (front skirt)
    K.pq(B, sw, P3(E, u0, y, depth), P3(E, u1, y, depth), P3(E, u1, y + valance, depth), P3(E, u0, y + valance, depth), n);
    // side cheeks
    for (const u of [u0, u1]) {
      const side = [u === u0 ? -E.tx : E.tx, 0, u === u0 ? -E.tz : E.tz];
      B.tri('paint', P3(E, u, y + valance, depth), P3(E, u, yT, 0.02), P3(E, u, y + valance, 0.02), [sw.u, sw.v], [sw.u, sw.v], [sw.u, sw.v], side);
      K.pq(B, sw, P3(E, u, y, 0.02), P3(E, u, y, depth), P3(E, u, y + valance, depth), P3(E, u, y + valance, 0.02), side);
    }
  }
  if (text) {
    const rect = K.sign(text, { font, fg: textColor, h: 80, pad: 10 });
    const hh = Math.min(valance * 0.8, ((u1 - u0) * 0.9) / rect.aspect);
    if (type === 'dome') K.signAt(B, rect, E, (u0 + u1) / 2, y + 0.08, Math.min(0.32, hh * 1.6), depth + 0.03, glow);
    else K.signAt(B, rect, E, (u0 + u1) / 2, y + (valance - hh) / 2, hh, depth + 0.01, glow);
  }
}

/** projecting blade sign perpendicular to the wall at u, bottom y, size w (out from wall) x h; two-sided text */
export function bladeSign(K, B, E, u, y, { w = 0.8, h = 0.8, text = '', bg = '#222', fg = '#fff', font = 'bold 60px Arial', glow = true, bracket = '#1a1a1a' } = {}) {
  const sb = K.paint(bracket);
  K.pbox(B, sb, E, u - 0.03, u + 0.03, y + h, y + h + 0.05, 0, w + 0.15, {});
  const S = { ax: E.ax + E.tx * u, az: E.az + E.tz * u, tx: E.nx, tz: E.nz, nx: -E.tx, nz: -E.tz, L: 0 }; // frame facing along the street
  K.pbox(B, K.paint(bg), S, 0.15, 0.15 + w, y, y + h, -0.03, 0.03, {}, glow ? 'paintGlow' : 'paint');
  if (text) {
    const r = K.sign(text, { font, fg, bg, h: 96, pad: 10 });
    const hh = Math.min(h * 0.8, (w * 0.9) / r.aspect);
    K.signAt(B, r, S, 0.15 + w / 2, y + (h - hh) / 2, hh, 0.035, glow);
    const S2 = { ax: S.ax, az: S.az, tx: -S.tx, tz: -S.tz, nx: -S.nx, nz: -S.nz, L: 0 };
    K.signAt(B, r, S2, -(0.15 + w / 2), y + (h - hh) / 2, hh, 0.035, glow);
  }
}
