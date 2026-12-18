// 337 Huntington Avenue (NEU residence hall, corner Huntington Ave x Opera Place) — round-2 1:1 module.
// Spec: research/buildings/337-huntington/spec.md (+ facade-*.json). Massing: BPDA BOS-0E3V2-DPLAX-2TIH0 (roof 18.0 m).
// Basement + 5 floors: buff limestone base (smooth plinth + banded rustication with the arched entrance) under four
// floors of salmon-red brick, stone balconies on the paired-window bays (Huntington), sheet-metal cornice matched to 331's row profile
// (frieze 16.75-17.55, paired scroll brackets ~1.05 m, lip 17.75-18.0 projecting 0.82 m; 337 has no swell bays -> no raised crown).
import { M, PAL, Batch, edgesOf, Frame, wallWithOpenings, windowAt, archRing, archSpandrels, beltCourse, stoop, railing,
  lamp, flatRoof, roofBox, doorAt, collide, label, finish, osm, seed } from './_kit/index.js';

export const meta = {
  name: '337 Huntington Avenue', zh: '亨廷顿大道337号', region: 'north',
  sources: ['mapillary:3797375623758294', 'mapillary:1499203612104382', 'mapillary:1618406346153821', 'mapillary:1143516821715270',
    'mapillary:2401652343704737', 'mapillary:1458952498926278', 'mapillary:2708429382931344', 'mapillary:2261308061096140',
    'bpda:BOS-0E3V2-DPLAX-2TIH0'],
};
export const replaces = ['w88160454'];

const C = {
  brick: '#9e6552', brickRear: '#94604c', stone: '#cbb594', groove: '#9c8a6e', plinth: '#bfae90', trim: '#d6c6a6',
  cornice: '#d9d2c2', roof: '#d4d3cf', door: '#3a2a20', frame: '#e8e4da', iron: PAL.black, bulk: '#b9b6ae',
};
const H = 17.9, HR = 18.5;   // HR: BPDA rear NW strip roof
                              // roof deck; cornice lip top 18.0 (+cap 18.04), parapet coping 18.2
const BASE = 5.5, PLINTH = 1.5, COR_Y = 16.75, LIP = 17.75;   // row cornice profile shared with 331 Huntington
const SILLS = [5.95, 8.95, 11.95, 14.95];     // F2..F5 window sills (floor pitch 3.0 m)

// window columns (u from the facade's left end seen from outside), see spec.md
const COLS = {
  16: [1.59, 2.82, 5.11, 7.05, 8.28, 10.22, 12.5, 13.6, 15.7, 18.2, 20.4, 21.7, 24.3, 27.0, 28.4],   // Opera Place
  0: [2.1, 3.4, 6.1],                                                                                  // corner pavilion
  2: [1.2, 3.0, 4.3, 6.2, 8.2, 10.2, 12.0, 13.3, 15.2, 17.2, 19.4, 20.7],                             // Huntington main
};
const DOOR_U = 8.2;                            // arched entrance on edge 2
// balconies: [edge, pair centre u, floors]  (F2 = solid stone balustrade, higher = iron railing)
const BALC = [[0, 2.75, [2, 5]], [2, 3.65, [2, 3, 5]], [2, 12.65, [2, 3, 5]], [2, 20.05, [2, 5]]];

// Row cornice (same profile as 331 Huntington): bed band at the frieze bottom, paired scroll brackets on the brick frieze
// 16.75-17.55, moulding 17.55-17.75 (proj 0.32), projecting lip 17.75-18.0 (proj 0.82) + thin cap.
function rowCornice(B, F, u0, u1, pairsN) {
  const col = C.cornice, yb = COR_Y, yl = LIP;
  B.box(M.smooth, col, F, u0, u1, yb, yb + 0.16, -0.01, 0.12, 'ftdlr');
  B.box(M.smooth, col, F, u0, u1, yl - 0.2, yl, -0.01, 0.32, 'ftdlr');
  B.box(M.smooth, col, F, u0, u1, yl, yl + 0.25, -0.01, 0.82, 'ftdlr');
  B.box(M.smooth, '#e6dfcc', F, u0, u1, yl + 0.25, yl + 0.29, -0.01, 0.86, 'ftdlr');
  const n = pairsN ?? Math.max(1, Math.round((u1 - u0) / 1.05));
  for (let j = 0; j < n; j++) {
    const uc = u0 + ((u1 - u0) * (j + 0.5)) / n;
    for (const s of [-0.12, 0.12]) {
      const a = uc + s - 0.05, b = uc + s + 0.05;
      B.box(M.smooth, col, F, a, b, yb + 0.25, yl - 0.2, 0.0, 0.2, 'flr');      // scroll stem
      B.box(M.smooth, col, F, a, b, yl - 0.55, yl - 0.2, 0.2, 0.62, 'fdlr');    // upper scroll
      B.box(M.smooth, col, F, a, b, yb + 0.1, yb + 0.4, 0.0, 0.28, 'fdlr');     // lower scroll / drop
    }
  }
}

const acAt = (u, y) => ((Math.round(u * 37) + Math.round(y * 11)) % 4) === 0;   // ~25 % through-window AC units (f0 / f2_2)

export async function build(ctx) {
  const b = osm(ctx, 'w88160454');
  if (!b) return;
  seed(337);
  const poly = b.p;
  const B = new Batch();
  const E = edgesOf(poly);
  const byI = (i) => E.find((F) => F.i === i);

  // ---------------------------------------------------------------- public facades (Opera Place + Huntington)
  for (const i of [16, 0, 2]) {
    const F = byI(i);
    const ops = [];
    for (const u of COLS[i]) {
      const isDoor = i === 2 && Math.abs(u - DOOR_U) < 0.1;
      if (!isDoor) {
        ops.push(windowAt(B, F, u, 0.45, { w: 0.95, h: 0.8, style: 'dh', frame: C.frame, lintel: 'none', sill: false, depth: 0.22 }));
        ops.push(windowAt(B, F, u, 2.9, { w: 0.95, h: 1.75, style: 'dh', frame: C.frame, lintel: 'none', trimColor: C.trim, depth: 0.25 }));
      }
      for (const y of SILLS) ops.push(windowAt(B, F, u, y, { w: 0.95, h: 1.65, style: 'dh', frame: C.frame, lintel: y === SILLS[3] ? 'none' : 'flat', lintelH: 0.22, trimColor: C.trim, ac: acAt(u, y) }));   // F5 heads tuck under the cornice bed band
    }
    if (i === 2) ops.push({ u0: DOOR_U - 0.85, u1: DOOR_U + 0.85, y0: 0.9, y1: 3.6 + 0.85, depth: 0.45, noSill: true });
    // smooth plinth, banded rustication (projecting courses over a darker groove plane), brick body
    wallWithOpenings(B, F, 0, F.len, 0, PLINTH, ops, { mat: M.smooth, color: C.plinth, depth: 0.22 });
    wallWithOpenings(B, F, 0, F.len, PLINTH, BASE, ops, { mat: M.smooth, color: C.groove, depth: 0.25 });
    for (let y = PLINTH; y < BASE - 0.1; y += 0.5) {
      wallWithOpenings(B, F, 0, F.len, y + 0.05, Math.min(BASE, y + 0.5), ops, { mat: M.smooth, color: C.stone, w: 0.05, reveal: false });
    }
    wallWithOpenings(B, F, 0, F.len, BASE, H, ops, { mat: M.brick, color: C.brick });
    B.box(M.smooth, C.plinth, F, 0, F.len, PLINTH - 0.12, PLINTH, -0.01, 0.08, 'ftlr');           // water table
    beltCourse(B, F, 0, F.len, BASE, { h: 0.35, proj: 0.12, mat: M.smooth, color: C.trim });
    for (const y of SILLS.slice(1)) beltCourse(B, F, 0, F.len, y - 0.1, { h: 0.1, proj: 0.04, mat: M.smooth, color: C.trim });
    // cornice: return around the convex Opera/Huntington corner
    const ext0 = i === 0 ? 0.82 : 0, ext1 = i === 16 ? 0.82 : (i === 0 ? 0.3 : 0);
    rowCornice(B, F, -ext0, F.len + ext1);

    if (i === 2) {
      // arched entrance: limestone ring + keystone, jambs, fanlight, double door, stoop with iron rails, lantern
      const u = DOOR_U;
      archSpandrels(B, F, u, 3.6, 0.85, 0.85, { mat: M.smooth, color: C.stone, w: 0.05 });
      archRing(B, F, u, 3.6, 0.85, { mat: M.smooth, color: C.trim, t: 0.38, w: 0.09, key: true });
      for (const s of [-1, 1]) B.box(M.smooth, C.trim, F, u + s * 0.85 - (s < 0 ? 0.38 : 0), u + s * 0.85 + (s > 0 ? 0.38 : 0), 0.9, 3.6, -0.01, 0.09);
      doorAt(B, F, u, 0.9, { w: 1.7, h: 2.7, leaves: 2, color: C.door, depth: 0.45 });
      B.box(M.dark, '#141210', F, u - 0.85, u + 0.85, 3.6, 4.45, -0.44, -0.42, 'f');                 // vestibule behind fanlight
      stoop(B, F, u, { y0: 0.15, top: 0.9, wb: 2.4, land: 1.0, tread: 0.32, mat: M.smooth, color: C.plinth, rail: C.iron, ctx });
      lamp(B, F, u + 1.55, 3.2);
    }
  }
  // the 1.1 m jog between the recessed corner pavilion (edge 0) and the main front (edge 2)
  {
    const F = byI(1);
    B.box(M.smooth, C.plinth, F, 0, F.len, 0, PLINTH, -0.01, 0.0, 'f');
    B.quad(M.smooth, C.stone, F, [[0, PLINTH, 0], [F.len, PLINTH, 0], [F.len, BASE, 0], [0, BASE, 0]]);
    B.quad(M.brick, C.brick, F, [[0, BASE, 0], [F.len, BASE, 0], [F.len, H, 0], [0, H, 0]]);
    rowCornice(B, F, 0, F.len, 0);
  }

  // ---------------------------------------------------------------- balconies (Huntington paired bays)
  const floorSill = { 2: SILLS[0], 3: SILLS[1], 4: SILLS[2], 5: SILLS[3] };
  for (const [ei, uc, floors] of BALC) {
    const F = byI(ei);
    for (const f of floors) {
      const y = floorSill[f] - 0.05;
      B.box(M.smooth, C.trim, F, uc - 1.5, uc + 1.5, y - 0.2, y, 0, 0.8);                              // slab
      for (const s of [-1.1, 1.1]) B.box(M.smooth, C.trim, F, uc + s - 0.12, uc + s + 0.12, y - 0.65, y - 0.2, 0, 0.62); // consoles
      if (f === 2) {
        B.box(M.smooth, C.trim, F, uc - 1.45, uc + 1.45, y, y + 0.9, 0.62, 0.76);                        // solid balustrade
        for (const s of [-1, 1]) B.box(M.smooth, C.trim, F, uc + s * 1.45 - 0.07, uc + s * 1.45 + 0.07, y, y + 0.9, 0, 0.76, 'lrt');
        B.box(M.smooth, C.cornice, F, uc - 1.5, uc + 1.5, y + 0.9, y + 0.98, 0, 0.8);                    // coping
      } else {
        railing(B, F, uc - 1.42, uc + 1.42, y, { w: 0.72, h: 0.95, color: C.iron, step: 0.14, returns: true });
      }
    }
  }

  // ---------------------------------------------------------------- basement areaways: black iron railings on the sidewalk
  for (const i of [16, 0, 2]) {
    const F = byI(i);
    const runs = i === 2 ? [[0.3, DOOR_U - 1.45], [DOOR_U + 1.45, F.len - 0.3]] : [[0.4, F.len - (i === 16 ? 0.4 : 0.3)]];
    for (const [a, b] of runs) {
      B.box(M.dark, '#2a2724', F, a, b, 0.15, 0.17, 0.0, 0.95, 't');                                 // sunken areaway (dark)
      railing(B, F, a, b, 0.15, { w: 0.95, h: 0.95, color: C.iron, step: 0.13, returns: true });
      for (const u of [a, b]) ctx.colliders.addPolyline([F.xz(u, 0), F.xz(u, 0.95)], 0, 1.1);
      ctx.colliders.addPolyline([F.xz(a, 0.95), F.xz(b, 0.95)], 0, 1.1);
    }
  }
  // light-well floor (dark gravel roof) between the court walls and ROTC 335
  flatRoof(B, [[27.3, -105.3], [31.1, -98.2], [35.9, -100.7], [35.4, -101.7], [43.8, -106.4], [44.3, -105.3], [48.1, -107.4], [49.2, -105.3],
    [51.3, -106.4], [45.2, -118.5], [42.5, -117.0], [42.5, -111.9], [31.3, -105.9], [30.6, -107.1]], 0.3, { color: '#4a4844' });

  // ---------------------------------------------------------------- party wall, rear & light-court facades
  for (const F of E) {
    if ([16, 0, 1, 2].includes(F.i)) continue;
    if (F.i === 3) { B.quad(M.brick, C.brickRear, F, [[0, 0, -0.06], [F.len, 0, -0.06], [F.len, H, -0.06], [0, H, -0.06]]); continue; } // ROTC party wall
    const ops = [];
    if (F.len >= 3) {
      const n = Math.max(1, Math.round((F.len - 1.2) / 2.7));
      const step = (F.len - 1.6) / n;
      for (let k = 0; k < n; k++) {
        const u = 0.8 + step * (k + 0.5);
        for (const y of [2.9, ...SILLS]) ops.push(windowAt(B, F, u, y, { w: 0.95, h: 1.6, style: 'dh', frame: C.frame, lintel: 'soldier', brickColor: C.brickRear, sill: { color: C.trim }, ac: acAt(u, y + F.i) }));
      }
    }
    wallWithOpenings(B, F, 0, F.len, 0, F.i === 15 ? HR : H, ops, { mat: M.brick, color: C.brickRear });
  }
  // rear NW strip (BPDA 18.5 m, ~7.2 m deep along edge 15): attic rises on edges 16 / 14 + step wall over the main roof
  const SA = [14.6, -103.3], SB = [39.9, -116.9];
  B.quad(M.brick, C.brick, byI(16), [[0, H, 0], [7.2, H, 0], [7.2, HR, 0], [0, HR, 0]]);
  { const F = byI(14); B.quad(M.brick, C.brickRear, F, [[5.67, H, 0], [F.len, H, 0], [F.len, HR, 0], [5.67, HR, 0]]); }
  { const F = new Frame(SA, SB); B.quad(M.brick, C.brickRear, F, [[0, H, 0], [F.len, H, 0], [F.len, HR + 0.3, 0], [0, HR + 0.3, 0]]);
    B.box(M.smooth, C.trim, F, 0, F.len, HR + 0.3, HR + 0.36, -0.05, 0.05); }
  flatRoof(B, [[36.5, -123.2], [11.2, -109.6], SA, SB], HR, { color: C.roof });

  // ---------------------------------------------------------------- parapet coping + roof + bulkheads
  for (const F of E) {
    if (F.i === 3) continue;
    const y = F.i === 15 ? HR : H;
    B.box(M.smooth, C.trim, F, 0, F.len, y, y + 0.3, -0.25, 0.02, 'ftb');
  }
  flatRoof(B, poly, H, { color: C.roof });
  const F2 = byI(2), rot = Math.atan2(-F2.tz, F2.tx);
  roofBox(B, 26.3, -99.5, H, 3.6, 3.0, 2.6, { rot, color: C.bulk });
  roofBox(B, 37.0, -97.2, H, 4.0, 3.6, 3.1, { rot, color: C.bulk });
  roofBox(B, 23.0, -106.0, H, 1.8, 1.8, 4.6, { rot, color: C.bulk });
  roofBox(B, 33.0, -112.0, H, 1.6, 1.0, 0.9, { rot, color: '#8f8d88' });

  collide(ctx, poly, H + 0.3);
  label(ctx, { name: '337 Huntington Avenue', zh: '亨廷顿大道337号', poly, view: F2.xz(DOOR_U, 8) });
  finish(ctx, B, '337-huntington');
}
