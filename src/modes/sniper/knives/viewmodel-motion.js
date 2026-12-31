// 狙击对局 Sniper Duel — shared first-person motion layer for the knives (spring-damper sway, walk / sprint bob, jump /
// land buffer, camera micro-punch). Shared, read-only for the knife owners; numbers live in viewmodelConfig.ts.
//
// Every spring is x'' = -w^2 (x - target) - 2 z w x' (w = 2 pi hz, z = damping ratio), sub-stepped, so it behaves the
// same at 30, 60 or 144 fps. Mouse motion is turned into a per-60 Hz-frame velocity first (frame-rate independent).
import { VIEWMODEL } from './viewmodelConfig.ts';

function spring(hz, damp) {
  return {
    x: 0, v: 0, hz, damp,
    step(target, dt) {
      const w = 2 * Math.PI * this.hz, z = this.damp;
      const n = Math.min(8, Math.max(1, Math.ceil(dt / (1 / 240))));
      for (let i = 0; i < n; i++) { const h = dt / n; this.v += (-w * w * (this.x - target) - 2 * z * w * this.v) * h; this.x += this.v * h; }
      return this.x;
    },
    kick(v) { this.v += v; },
    reset() { this.x = 0; this.v = 0; },
  };
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const D2R = Math.PI / 180;

export function createMotion(cfg = VIEWMODEL.motion, pcfg = VIEWMODEL.punch) {
  const sw = cfg.sway, ml = cfg.moveLag, jb = cfg.jump;
  const sx = spring(sw.hz, sw.damp), sy = spring(sw.hz, sw.damp), rx = spring(sw.hz, sw.damp), ry = spring(sw.hz, sw.damp);
  const lx = spring(ml.hz, ml.damp), lz = spring(ml.hz, ml.damp);
  const jy = spring(jb.hz, jb.damp);
  const pr = spring(pcfg.hz, pcfg.damp), pp = spring(pcfg.hz, pcfg.damp);
  const st = { phase: 0, amp: 0, sprint: 0, wasGround: true, t: 0 };
  const out = { pos: [0, 0, 0], rot: [0, 0, 0], punch: { pitch: 0, roll: 0 } };
  let rnd = 0x1234567;
  const rand = () => { rnd = (Math.imul(rnd, 1103515245) + 12345) >>> 0; return rnd / 4294967296; };

  return {
    out,
    /**
     * f = { dt, mouse: [dx, dy] (pixels this frame), speed (m/s), fwd, side (m/s, local), onGround, vy (m/s), landed
     *       (bool, this frame), landVy (m/s, < 0), sprint (0..1), t (s) }
     */
    step(f) {
      const dt = Math.max(1e-4, Math.min(0.1, f.dt || 0));
      st.t += dt;
      // sway: the weapon trails the look direction (turn right -> it lags left; look down -> it lags up)
      const k = 1 / 60 / Math.max(dt, 1 / 240); // pixels this frame -> pixels per 60 Hz frame
      const vx = (f.mouse?.[0] || 0) * k, vy = (f.mouse?.[1] || 0) * k;
      sx.step(clamp(-vx * sw.pos, -sw.maxPos, sw.maxPos), dt);
      sy.step(clamp(vy * sw.pos, -sw.maxPos, sw.maxPos), dt);
      ry.step(clamp(-vx * sw.rot, -sw.maxRot, sw.maxRot), dt);
      rx.step(clamp(-vy * sw.rot, -sw.maxRot, sw.maxRot), dt);
      // move lag: strafing / running shifts the weapon against the motion a little
      lx.step(clamp(-(f.side || 0) * ml.pos, -0.02, 0.02), dt);
      lz.step(clamp((f.fwd || 0) * ml.pos * 0.6, -0.015, 0.015), dt);
      // bob: two dips per stride, amplitude / rate follow the speed (walk -> sprint)
      const moving = f.onGround ? clamp((f.speed || 0) / 4.5, 0, 1.3) : 0;
      st.amp += (moving - st.amp) * (1 - Math.exp(-dt * 8));
      st.sprint += ((f.sprint ?? clamp(((f.speed || 0) - 4.5) / 2, 0, 1)) - st.sprint) * (1 - Math.exp(-dt * 6));
      const hz = cfg.bob.walkHz + (cfg.bob.sprintHz - cfg.bob.walkHz) * st.sprint;
      st.phase += dt * 2 * Math.PI * hz * (0.6 + 0.4 * Math.min(1, st.amp));
      const ax = (cfg.bob.walkAmp[0] + (cfg.bob.sprintAmp[0] - cfg.bob.walkAmp[0]) * st.sprint) * st.amp;
      const ay = (cfg.bob.walkAmp[1] + (cfg.bob.sprintAmp[1] - cfg.bob.walkAmp[1]) * st.sprint) * st.amp;
      const bx = Math.sin(st.phase) * ax, by = -Math.abs(Math.cos(st.phase)) * ay;
      // jump / land: lags against the vertical speed in the air, dips on landing and springs back
      if (f.landed) jy.kick(-jb.landK * Math.min(14, Math.abs(f.landVy || 6)) * 6);
      if (st.wasGround && !f.onGround && (f.vy || 0) > 1) jy.kick(jb.kick * 6);
      st.wasGround = !!f.onGround;
      const jt = f.onGround ? 0 : clamp(-(f.vy || 0) * jb.vyK, -jb.maxDip, jb.maxDip);
      jy.step(jt, dt);
      const jyc = clamp(jy.x, -jb.maxDip, jb.maxDip);
      // breathing
      const br = Math.sin(st.t * 2 * Math.PI * cfg.breath.hz) * cfg.breath.amp * (1 - st.amp * 0.6);
      out.pos[0] = sx.x + lx.x + bx;
      out.pos[1] = sy.x + by + jyc + br;
      out.pos[2] = lz.x;
      out.rot[0] = rx.x + jyc * 0.6 - st.sprint * st.amp * cfg.bob.sprintTilt;
      out.rot[1] = ry.x;
      out.rot[2] = -sx.x * 1.2 + Math.sin(st.phase) * 0.012 * st.amp;
      // camera micro-punch
      pr.step(0, dt); pp.step(0, dt);
      out.punch.roll = clamp(pr.x, -pcfg.max * D2R, pcfg.max * D2R);
      out.punch.pitch = clamp(pp.x, -pcfg.max * D2R, pcfg.max * D2R);
      return out;
    },
    /** kind: 'lock' | 'heavy' | 'hit' or a number (deg). Roll gets a random side, pitch kicks up. */
    punch(kind = 'lock') {
      const deg = typeof kind === 'number' ? kind : pcfg[kind] ?? pcfg.lock;
      const a = Math.min(pcfg.max, deg) * D2R;
      const w = 2 * Math.PI * pcfg.hz;
      pr.kick((rand() < 0.5 ? -1 : 1) * a * w * 1.1);
      pp.kick(a * 0.7 * w * 1.1);
    },
    reset() { for (const s of [sx, sy, rx, ry, lx, lz, jy, pr, pp]) s.reset(); st.amp = 0; st.sprint = 0; },
  };
}
