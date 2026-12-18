import { M, PAL, Batch, edgesOf, describeEdges, wallWithOpenings, windowAt, doorAt, cornice, beltCourse, plinth, stoop, flatRoof, roofBox, parapet, balcony, archRing, fireEscape, chimney, label, collide, Signs, finish, osm, bpdaInfo, bays, lamp } from './index.js';
export const meta = { name: 'kit test', region: 'north' };
export const replaces = ['w29806084'];   // EXAMPLE ONLY — this file lives in _kit and is never loaded as an entry
export async function build(ctx) {
  const b = osm(ctx, 'w29806084');
  const info = await bpdaInfo('w29806084');
  const H = info.h || 20;
  console.log('[kit-test] bpda h', H, '\n' + describeEdges(b.p));
  const B = new Batch();
  const S = new Signs(512, 128);
  const sr = S.text('KIT TEST HALL', { font: '600 60px Georgia', fg: '#efe7d2' });
  for (const F of edgesOf(b.p)) {
    const ops = [];
    const n = Math.max(1, Math.round(F.len / 2.6));
    for (let f = 0; f < 6; f++) for (const u of bays(F, n, 0.6)) if (!(f === 0 && F.len > 15 && Math.abs(u - F.len / 2) < 1.5)) ops.push(windowAt(B, F, u, 1.2 + f * 3.2, { w: 1.0, h: 1.75, lintel: f === 1 ? 'key' : 'flat', style: f % 2 ? 'dh' : 'twoTwo', ac: f === 3 }));
    if (F.len > 15) { ops.push(doorAt(B, F, F.len / 2, 0.15, { w: 1.8, h: 2.8, transom: 0.5, surround: {}, lamp: true })); stoop(B, F, F.len / 2, { y0: 0.15, top: 0.75, wb: 2.2, ctx }); }
    wallWithOpenings(B, F, 0, F.len, 0, H, ops, { mat: M.brick, color: PAL.brickBrown });
    plinth(B, F, 0, F.len, { h: 1.0 });
    beltCourse(B, F, 0, F.len, 3.95, { h: 0.3 });
    cornice(B, F, 0, F.len, H - 1, { h: 1, proj: 0.6 });
    if (F.len > 15) { balcony(B, F, F.len / 2 - 3, F.len / 2 + 3, 4.35); S.quad(B, F, F.len / 2, 3.1, 0.45, sr, { w: 0.15 }); }
  }
  flatRoof(B, b.p, H - 0.1);
  roofBox(B, b.p[0][0] - 5, b.p[0][1] + 5, H, 3, 2, 2.4);
  collide(ctx, b.p, H);
  label(ctx, { name: 'Kerr Hall', zh: '克尔楼', poly: b.p, view: [-150, -225] });
  finish(ctx, B, 'zz-kit-test');
}
