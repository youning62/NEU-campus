// Mass Ave west side, Huntington–St Botolph: storefronts in the ground storey of Symphony Plaza West (333 Mass Ave).
// Overlay shop block on the accepted host module src/world/b/east/symphony-plaza-west.js (NOT edited): the host draws
// the storefront shells (glass 0.3 m behind the NW-wing face, dark fascia y 4.55–5.30, terrace at y 1.40); this module
// adds what belongs to the tenants.
//  - Ruby Nails (NW wing, lobby end, u 0.45–7.45): dark host fascia kept, door + transom AC unit, window vinyl,
//    red neon "NAILS", red LED border round the panes (2023 night pano shows the bay glowing red).
//  - Caffè Bene (NW wing u 7.45–21.73, wraps the NW corner onto the Huntington-side end): 2026 orange fascia board,
//    "B" emblem + cream rounded "caffè bene" lettering on both faces, "Café" window sign, door, terrace A-board.
//  - SE-wing colonnade: no retail signage in any reference (2023 / 2026) -> nothing added.
// Research: research/buildings/symphony-plaza-west-shops/spec.md (sources, measurements, uncertainties).
import { eastKit, edgeFrame, P3, cw } from '../b/east/_kit/index.js';

export const meta = {
  name: 'Mass Ave west side, Huntington–St Botolph (Symphony Plaza West)', zh: '交响广场西楼商铺', region: 'east',
  sources: ['mapillary:1128758986469705', 'mapillary:1823808235411123', 'mapillary:2330406781131664', 'mapillary:4591029281144564',
    'mapillary:1277924330272654', 'mapillary:2229929877216046', 'mapillary:836803161383188', 'mapillary:1087204962185299',
    'mapillary:357574043446952', 'mapillary:2220318688867593'],
};
export const claimsPois = ['Ruby Nails@373,-276', 'Caffé Bene@362,-286'];
export const replaces = [];

const SLUG = 'symphony-plaza-west-shops';
// ---- host profile (symphony-plaza-west.js / spec.md)
const TERR = 1.4, G1 = 4.55, FT = 5.3;      // terrace floor, glazing head / fascia bottom, fascia top
const GL = -0.3;                             // host glass plane (behind the face line)
const FAS = 0.06;                            // host fascia front (d)
const FALLBACK = [[361.0, -291.5], [355.3, -285.3], [355.7, -284.9], [354.3, -283.5], [353.6, -284.1], [350.0, -280.1], [351.7, -278.6], [349.6, -276.3], [368.6, -258.8], [373.7, -264.4], [392.0, -247.6], [397.8, -254.0], [396.9, -254.8], [401.9, -260.2], [400.3, -261.7], [402.1, -263.6], [381.9, -282.2], [377.0, -276.8]];

// ---- measured colours
const ORANGE = '#b0622f', CREAM = '#f3ead8', PIER = '#2c2d2f', FRAME = '#1f2022';
const RUBY_RED = '#d8344a';

export async function build(ctx) {
  const K = eastKit(ctx);
  const B = K.builder();
  const osm = K.osm('w181035322');
  const poly = cw(osm ? osm.p : FALLBACK);
  const edgeFrom = (pt) => {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      if (Math.hypot(a[0] - pt[0], a[1] - pt[1]) < 0.6) return edgeFrame(a, poly[(i + 1) % poly.length]);
    }
    return null;
  };
  const E = edgeFrom([377.0, -276.8]) || edgeFrame([377.0, -276.8], [361.0, -291.5]);   // NW wing, Mass Ave
  const N = edgeFrom([361.0, -291.5]) || edgeFrame([361.0, -291.5], [355.3, -285.3]);   // NW end, Huntington side
  const L = E.L;
  const P = (c) => K.paint(c);

  /** flat quad on the glass (vinyl / poster) at depth d */
  const decal = (F, u0, u1, y0, y1, d, hex, glow = false) =>
    K.pq(B, P(hex), P3(F, u0, y0, d), P3(F, u1, y0, d), P3(F, u1, y1, d), P3(F, u0, y1, d), [F.nx, 0, F.nz], glow ? 'paintGlow' : 'paint');
  /** glass door overlay in a storefront line (frame + dark leaf + push bar) */
  const door = (F, uc, w, d) => {
    const fr = P(FRAME);
    K.pbox(B, fr, F, uc - w / 2 - 0.06, uc + w / 2 + 0.06, TERR, TERR + 2.3, d, d + 0.05, { bottom: false });
    decal(F, uc - w / 2 + 0.05, uc + w / 2 - 0.05, TERR + 0.12, TERR + 2.2, d + 0.052, '#2b3136');
    K.pbox(B, fr, F, uc - 0.02, uc + 0.02, TERR, TERR + 2.25, d + 0.05, d + 0.07, { bottom: false });   // meeting stile
    K.pbox(B, P('#b9bbb8'), F, uc - w / 2 + 0.12, uc + w / 2 - 0.12, TERR + 1.0, TERR + 1.04, d + 0.07, d + 0.11);
  };
  /** caffè bene emblem: dark rounded square with a cream "B" */
  const emblem = K.sign('caffebene-B', {
    h: 96, w: 96, pad: 0,
    draw: (g, x, y, w, h) => {
      g.fillStyle = '#26302a'; const r = 14;
      g.beginPath(); g.moveTo(x + r, y + 4); g.arcTo(x + w - 4, y + 4, x + w - 4, y + h - 4, r); g.arcTo(x + w - 4, y + h - 4, x + 4, y + h - 4, r);
      g.arcTo(x + 4, y + h - 4, x + 4, y + 4, r); g.arcTo(x + 4, y + 4, x + w - 4, y + 4, r); g.closePath(); g.fill();
      g.fillStyle = CREAM; g.font = 'bold 66px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('B', x + w / 2, y + h / 2 + 4);
    },
  });
  const word = K.sign('caffè bene', { font: 'bold 72px "Comic Sans MS", "Trebuchet MS", "Verdana", sans-serif', fg: CREAM, h: 96, pad: 12 });

  // ================================================================ Ruby Nails (u 0.45–7.45)
  {
    const u0 = 0.45, u1 = 7.3, dG = GL + 0.012;
    door(E, 1.6, 1.0, GL + 0.01);
    // through-wall AC unit in the transom above the door (f8_3 / f7_0)
    K.pbox(B, P('#d9d8d2'), E, 1.15, 2.05, TERR + 2.45, TERR + 2.95, GL - 0.05, GL + 0.18);
    for (let k = 0; k < 6; k++) K.pbox(B, P('#9fa09c'), E, 1.2, 2.0, TERR + 2.5 + k * 0.07, TERR + 2.52 + k * 0.07, GL + 0.18, GL + 0.19, { ends: false });
    // red LED border round the panes + neon "NAILS" + OPEN; window vinyl in the transom
    const led = (a, b, y0, y1) => {
      decal(E, a, b, y1 - 0.035, y1, dG, RUBY_RED, true); decal(E, a, b, y0, y0 + 0.035, dG, RUBY_RED, true);
      decal(E, a, a + 0.035, y0, y1, dG, RUBY_RED, true); decal(E, b - 0.035, b, y0, y1, dG, RUBY_RED, true);
    };
    led(2.25, u1 - 0.1, TERR + 0.25, TERR + 2.4);
    led(u0 + 0.05, 1.0, TERR + 0.25, TERR + 2.4);
    const neon = K.sign('Nails', { font: 'italic bold 80px "Brush Script MT", "Comic Sans MS", cursive', fg: '#ff3a4c', h: 96, pad: 10 });
    K.signAt(B, neon, E, 4.9, TERR + 1.45, 0.55, dG + 0.004, true);
    const open = K.sign('OPEN', { font: 'bold 54px Arial', fg: '#ff3b30', bg: '#120606', h: 72, pad: 14 });
    K.signAt(B, open, E, 2.75, TERR + 1.6, 0.24, dG + 0.004, true);
    const vinyl = K.sign('RUBY NAILS', { font: '600 64px Helvetica, Arial, sans-serif', fg: '#f4f1ec', h: 80, pad: 10, letterSpacing: 4 });
    K.signAt(B, vinyl, E, 4.8, TERR + 2.6, 0.32, dG + 0.004, false);
    const sub = K.sign('MANICURE · PEDICURE · SPA', { font: '600 48px Helvetica, Arial, sans-serif', fg: '#f4f1ec', h: 64, pad: 10 });
    K.signAt(B, sub, E, 4.8, TERR + 2.42, 0.13, dG + 0.004, false);
    // pink interior hint (reception counter / chairs read pink-red through the glass at night)
    decal(E, 2.4, u1 - 0.25, TERR + 0.3, TERR + 0.75, dG - 0.004, '#b0485a', true);
    // pier between Ruby Nails and Caffè Bene
    K.pbox(B, P(PIER), E, 7.3, 7.6, TERR, G1 + 0.02, GL, 0.0, { bottom: false });
    ctx.labels.add({ name: 'Ruby Nails', zh: '红宝石美甲店', kind: 'shop', x: P3(E, 3.9, 0, 1.5)[0], z: P3(E, 3.9, 0, 1.5)[2], radius: 6,
      teleport: (() => { const c = P3(E, 4.0, 0, 9.5), t = P3(E, 4.0, 0, 0); return { x: c[0], z: c[2], yaw: Math.atan2(c[0] - t[0], c[2] - t[2]) }; })() });
  }

  // ================================================================ Caffè Bene (u 7.45–21.73 + NW end)
  {
    const or = P(ORANGE), d0 = FAS, d1 = FAS + 0.05;
    // orange fascia board over the host band, Mass Ave face to the corner, then round onto the NW end
    K.pbox(B, or, E, 7.45, L + d1, G1 - 0.02, FT + 0.02, d0, d1, { bottom: true });
    K.pbox(B, or, N, -d1, N.L - 0.05, G1 - 0.02, FT + 0.02, d0, d1, { bottom: true });
    K.pbox(B, P('#8a4a24'), E, 7.45, L + d1, FT + 0.02, FT + 0.05, d0 - 0.01, d1 + 0.01);   // cap flashing
    K.pbox(B, P('#8a4a24'), N, -d1, N.L - 0.05, FT + 0.02, FT + 0.05, d0 - 0.01, d1 + 0.01);
    // lettering: B emblem + "caffè bene" (Mass Ave copy centred u 17.5, NW-end copy centred 4.1 m from the corner)
    const lh = 0.52, yl = G1 + (FT - G1 - lh) / 2;
    const ww = lh * 0.92 * word.aspect;
    const put = (F, uc) => {
      const eu = uc - ww / 2 - 0.42;
      K.signAt(B, emblem, F, eu, yl - 0.02, lh + 0.04, d1 + 0.006, true);
      K.signAt(B, word, F, uc + 0.05, yl, lh * 0.92, d1 + 0.006, true);
    };
    put(E, 17.6);
    put(N, 4.1);
    // dark pier between the two café bays
    K.pbox(B, P(PIER), E, 14.3, 14.6, TERR, G1 + 0.02, GL, 0.0, { bottom: false });
    // doors: Mass Ave near the corner, plus the terrace door on the lobby side bay
    door(E, 19.3, 1.0, GL + 0.01);
    door(E, 8.4, 0.95, GL + 0.01);
    // white "Café" sign in the window (2026 f8_0) + small hours vinyl by the door
    const cafe = K.sign('Café', { font: 'bold 80px "Comic Sans MS", "Trebuchet MS", sans-serif', fg: '#fbf6ea', h: 96, pad: 10 });
    K.signAt(B, cafe, E, 10.2, TERR + 1.75, 0.42, GL + 0.02, true);
    const hrs = K.sign('COFFEE · BUBBLE TEA · DESSERT', { font: '600 44px Helvetica, Arial, sans-serif', fg: '#f3ead8', h: 60, pad: 10 });
    K.signAt(B, hrs, E, 11.5, TERR + 2.5, 0.12, GL + 0.02, false);
    // poster panels on the NW-end glass and a framed menu by the Mass Ave door
    decal(N, 1.2, 2.0, TERR + 0.9, TERR + 2.0, GL + 0.02, '#e9e2d0');
    decal(N, 1.28, 1.92, TERR + 1.2, TERR + 1.85, GL + 0.025, '#7a4a2c');
    decal(E, 20.3, 21.0, TERR + 0.9, TERR + 1.9, GL + 0.02, '#f0ece2');
    // warm pendant-light strip seen in the café windows at night
    for (const [a, b] of [[9.2, 14.1], [14.8, 18.6], [20.0, 21.1]]) decal(E, a, b, TERR + 2.75, TERR + 2.8, GL + 0.015, '#ffd9a0', true);
    for (const [a, b] of [[0.6, 7.6]]) decal(N, a, b, TERR + 2.75, TERR + 2.8, GL + 0.015, '#ffd9a0', true);
    // A-frame menu board on the terrace near the Mass Ave door
    {
      const c = P3(E, 20.6, 0, 0.9), t = [E.tx, E.tz], n = [E.nx, E.nz];
      for (const s of [1, -1]) {
        const F = { ax: c[0] + n[0] * 0.02 * s, az: c[2] + n[1] * 0.02 * s, tx: s > 0 ? t[0] : -t[0], tz: s > 0 ? t[1] : -t[1], nx: n[0] * s, nz: n[1] * s, L: 0 };
        K.pq(B, P('#2a2522'), P3(F, -0.3, TERR, 0.2), P3(F, 0.3, TERR, 0.2), P3(F, 0.3, TERR + 0.95, 0), P3(F, -0.3, TERR + 0.95, 0), [F.nx, 0.2, F.nz]);
        K.pq(B, P(ORANGE), P3(F, -0.24, TERR + 0.62, 0.064), P3(F, 0.24, TERR + 0.62, 0.064), P3(F, 0.24, TERR + 0.86, 0.01), P3(F, -0.24, TERR + 0.86, 0.01), [F.nx, 0.2, F.nz]);
      }
      ctx.colliders.addCircle(c[0], c[2], 0.3, TERR, TERR + 1);
    }
    const lp = P3(E, 16.0, 0, 1.5);
    const cam = P3(E, 15.0, 0, 10.0), tg = P3(E, 16.0, 0, 0);
    ctx.labels.add({ name: 'Caffè Bene', zh: '咖啡陪你', kind: 'shop', x: lp[0], z: lp[2], radius: 8,
      teleport: { x: cam[0], z: cam[2], yaw: Math.atan2(cam[0] - tg[0], cam[2] - tg[2]) } });
  }

  K.flush(B, SLUG, { maxDraws: 10, maxTris: 40000 });
}
