// Building-specific features: Ell Hall's columned Huntington Ave portico, free-standing wall signs.
import * as THREE from 'three';
import { edgeFrame, frameBox, closestEdge, orient, cleanPoly } from './geo.js';
import { signOnFrame } from './signs.js';

function frameAt(poly, at) {
  const p = orient(cleanPoly(poly));
  const ce = closestEdge(p, at[0], at[1]);
  return { F: edgeFrame(ce.a, ce.b), s: ce.s };
}

/** Ell Hall portico: podium, steps, six limestone columns, entablature with NORTHEASTERN UNIVERSITY. */
export function ellPortico(res, env) {
  const { bk, signs, ctx } = env;
  const S = res.S;
  const { F, s } = frameAt(S.poly, S.portico.at);
  const y0 = S.floor0;             // podium / lobby floor
  const W = 19.5, D = 4.4;         // portico width / depth
  const colTop = S.floorY(2) - 0.4; // columns span ground + 2nd floor
  const st = bk.get('stone'), gr = bk.get('granite');
  // podium
  frameBox(gr, F, s - W / 2, s + W / 2, 0, y0, 0, D, { bottom: false });
  frameBox(st, F, s - W / 2 - 0.05, s + W / 2 + 0.05, y0 - 0.12, y0 + 0.02, D - 0.05, D + 0.06);
  // steps across the front
  const nSt = Math.ceil((y0 - 0.15) / 0.16), rise = (y0 - 0.15) / nSt, tread = 0.36;
  const SW = 15;
  for (let k = 0; k < nSt - 1; k++) frameBox(gr, F, s - SW / 2, s + SW / 2, 0, 0.15 + rise * (k + 1), D, D + tread * (nSt - 1 - k), { bottom: false });
  const run = D + tread * (nSt - 1);
  // cheek blocks flanking the steps
  for (const sgn of [-1, 1]) {
    const a = s + sgn * (SW / 2), b = s + sgn * (SW / 2 + 1.1);
    frameBox(st, F, Math.min(a, b), Math.max(a, b), 0, y0 + 0.5, D, run, { bottom: false });
  }
  // walkable: podium + steps
  const A = F.P(0, 0, 0);
  const rect = (s0, s1, d0, d1) => [F.P(s0, 0, d0), F.P(s1, 0, d0), F.P(s1, 0, d1), F.P(s0, 0, d1)].map((p) => [p[0], p[2]]);
  ctx.walkable.addFlat(rect(s - W / 2, s + W / 2, 0, D), y0);
  ctx.walkable.addFn(rect(s - SW / 2, s + SW / 2, D - 0.01, run), (x, z) => {
    const d = (x - A[0]) * F.n[0] + (z - A[2]) * F.n[1];
    const k = Math.floor((d - D) / tread);
    return Math.max(0.15, 0.15 + rise * (nSt - 1 - k));
  });
  // podium side colliders (front edge outside the steps too)
  const c = (s0, d0, s1, d1) => ctx.colliders.addPolyline([[F.P(s0, 0, d0)[0], F.P(s0, 0, d0)[2]], [F.P(s1, 0, d1)[0], F.P(s1, 0, d1)[2]]], 0, y0 - 0.2);
  c(s - W / 2, 0, s - W / 2, D); c(s + W / 2, 0, s + W / 2, D);
  c(s - W / 2, D, s - SW / 2 - 1.1, D); c(s + SW / 2 + 1.1, D, s + W / 2, D);
  c(s - SW / 2 - 1.1, D, s - SW / 2 - 1.1, run); c(s + SW / 2 + 1.1, D, s + SW / 2 + 1.1, run);

  // columns
  const cols = [-7.8, -4.68, -1.56, 1.56, 4.68, 7.8];
  const dC = D - 0.9;
  for (const o of cols) {
    const p = F.P(s + o, 0, dC);
    st.add(new THREE.BoxGeometry(1.25, 0.35, 1.25).rotateY(F.angle).translate(p[0], y0 + 0.175, p[2]).toNonIndexed());
    st.add(new THREE.CylinderGeometry(0.5, 0.5, 0.18, 20).translate(p[0], y0 + 0.44, p[2]).toNonIndexed());
    const hShaft = colTop - 0.55 - (y0 + 0.53);
    st.add(new THREE.CylinderGeometry(0.4, 0.45, hShaft, 20).translate(p[0], y0 + 0.53 + hShaft / 2, p[2]).toNonIndexed());
    st.add(new THREE.CylinderGeometry(0.55, 0.42, 0.3, 20).translate(p[0], colTop - 0.4, p[2]).toNonIndexed());
    st.add(new THREE.BoxGeometry(1.2, 0.25, 1.2).rotateY(F.angle).translate(p[0], colTop - 0.125, p[2]).toNonIndexed());
    ctx.colliders.addCircle(p[0], p[2], 0.5, y0 - 0.1, colTop);
    // pilaster on the wall behind
    frameBox(st, F, s + o - 0.45, s + o + 0.45, y0, colTop, 0, 0.18);
  }
  // entablature: architrave, frieze (inscription), cornice, attic
  const eY = colTop;
  frameBox(st, F, s - W / 2 + 0.3, s + W / 2 - 0.3, eY, eY + 0.6, 0, D - 0.3);
  frameBox(st, F, s - W / 2 + 0.2, s + W / 2 - 0.2, eY + 0.6, eY + 1.75, 0, D - 0.25);
  frameBox(st, F, s - W / 2, s + W / 2, eY + 1.75, eY + 2.05, 0, D + 0.05);
  frameBox(st, F, s - W / 2 + 0.4, s + W / 2 - 0.4, eY + 2.05, eY + 2.9, 0, D - 0.5);
  signOnFrame(bk.get('signs'), signs, F, 'NORTHEASTERN UNIVERSITY', s, eY + 1.17, D - 0.24, 0.72, 'carve', W - 3);
  // ELL HALL over the doors (stone panel)
  signOnFrame(bk.get('signs'), signs, F, 'ELL HALL', s, eY + 2.47, D - 0.495, 0.5, 'carve', 8);
  const dTop = y0 + 3.8;
  frameBox(st, F, s - 4.5, s + 4.5, dTop + 0.1, dTop + 0.6, 0, 0.12);
  // lanterns flanking the doors
  for (const o of [-4.9, 4.9]) {
    const p = F.P(s + o, 0, 0.35);
    bk.get('darkMetal').add(new THREE.BoxGeometry(0.34, 0.6, 0.34).translate(p[0], y0 + 2.6, p[2]).toNonIndexed());
    bk.get('lampGlow').add(new THREE.BoxGeometry(0.26, 0.42, 0.36).translate(p[0], y0 + 2.6, p[2]).toNonIndexed());
  }
}

/** extra wall-mounted signs: {at, text, y, hgt, style, d?, plaque?} */
export function wallSigns(res, env) {
  const { bk, signs } = env;
  for (const sg of res.S.signs || []) {
    const { F, s } = frameAt(res.S.poly, sg.at);
    if (sg.plaque) {
      // free-standing post sign in front of the building
      const d = sg.d || 2;
      const w = signs.get(sg.text, sg.style).aspect * sg.hgt;
      frameBox(bk.get('darkMetal'), F, s - w / 2 - 0.1, s + w / 2 + 0.1, 0.15, sg.y + sg.hgt / 2 + 0.08, d - 0.03, d + 0.03);
      signOnFrame(bk.get('signs'), signs, F, sg.text, s, sg.y, d + 0.035, sg.hgt, sg.style);
      continue;
    }
    signOnFrame(bk.get('signs'), signs, F, sg.text, s, sg.y, 0.03 + (sg.d || 0), sg.hgt, sg.style);
  }
}
