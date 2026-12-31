// 狙击对局 Sniper Duel — knife state machine (gameplay side, fixed 60 Hz, host-authoritative, every actor).
//
// States (contract.js names): DEPLOY (anim 'draw', clip "deploy") -> IDLE, INSPECT, INSPECT_RETURN, ATTACK_LIGHT
// (light1 / light2, alternating), ATTACK_HEAVY. Clip lengths, hit events and flip windows come from each knife
// module's anim.json (registered by knives/registry.js); the clip time advances at tune timeScale x actor animSpeed
// (x flipSpeed inside flip windows), so the visual, the foley and the gameplay hit stay in step whatever the tuning.
// The viewmodel only watches (idx, anim, variant, seq, t): any change of seq starts a cross-fade from the current
// pose, using blendKind to pick the blend time (0.04-0.06 s).
//
// Interrupts (zero delay, input is never locked):
//   switch (1 / 2 / 3 / Q / wheel) at any moment; F inspect from DEPLOY (after the inspectGate, ~0.13 s of deploy:
//   an earlier F is buffered and fires at the gate), IDLE, INSPECT (restart) and INSPECT_RETURN (restart);
//   R during INSPECT -> INSPECT_RETURN (0.04 s blend into the knife's return clip; a knife without one blends to
//   IDLE); R during DEPLOY / after an attack's hit frame -> IDLE; attacks from any state once the cooldown allows.
import { CLIPS, TUNE, KNIFE_KEYS, clipName, hasClip, hasRare, advanceClip, hitTime, rollRare, rng32 } from '../knife-anim.js';
import '../knives/registry.js'; // registers the three knives' clip data

export function createKnifeSim({ KNIFE, rand = rng32(0x6b6e6966) } = {}) {
  const s = {
    idx: 0, anim: 'draw', variant: '', seq: 0, t: 0, age: 0, blendKind: 'switch', queued: null,
    lightSide: 0, cool: 0, hitPending: null, swings: 0, hits: 0, inspects: 0, returns: 0,
    /** current clip name, e.g. 'BF_deploy_rare' */
    get clip() { return clipName(s.idx, s.anim, s.variant); },
    /** draw knife i. fresh: no switch delay (spawn); otherwise the clip waits blend.switch while the old one stows */
    equip(i, fresh = false) {
      s.idx = i;
      s.variant = hasRare(i, 'draw') && rollRare(rand, TUNE, KNIFE_KEYS[i], 'draw') ? 'rare' : '';
      start('draw', fresh ? 0 : -TUNE.blend.switch, 'switch');
      s.cool = 0; s.hitPending = null;
    },
    attack(heavy) {
      if (s.cool > 0) return false;
      const A = heavy ? KNIFE.heavy : KNIFE.light;
      const name = heavy ? 'heavy' : (s.lightSide++ % 2 ? 'light2' : 'light1');
      s.variant = '';
      start(name, 0, 'attack');
      s.cool = A.next; s.hitPending = { at: hitTime(s.clip) || A.hitAt, heavy }; s.swings++;
      return true;
    },
    /** F: from deploy (after the gate; earlier presses are buffered), idle, inspect (restart) or the return */
    inspect() {
      if (s.anim === 'draw' && (s.t < 0 || s.age < TUNE.inspectGate)) { s.queued = 'inspect'; return true; }
      if (s.anim !== 'idle' && s.anim !== 'draw' && s.anim !== 'inspect' && s.anim !== 'inspect_return') return false;
      const restart = s.anim === 'inspect' || s.anim === 'inspect_return';
      s.variant = hasRare(s.idx, 'inspect') && rollRare(rand, TUNE, KNIFE_KEYS[s.idx], 'inspect') ? 'rare' : '';
      start('inspect', 0, restart ? 'restart' : 'inspect');
      s.inspects++;
      return true;
    },
    /** R with a knife: inspect -> its return clip; deploy / a finished swing -> straight back to idle */
    ret() {
      if (s.anim === 'inspect') {
        s.variant = '';
        if (hasClip(s.idx, 'inspect_return')) { start('inspect_return', 0, 'return'); s.returns++; }
        else start('idle', 0, 'cancel');
        return true;
      }
      return s.cancel();
    },
    /** blend back to idle (deploy, inspect, the return, a swing after its hit frame) */
    cancel() {
      if (s.anim === 'idle') { s.queued = null; return false; }
      if ((s.anim === 'heavy' || s.anim.startsWith('light')) && s.hitPending) return false;
      s.variant = ''; start('idle', 0, 'cancel');
      return true;
    },
    step(h, events, animSpeed = 1) {
      if (s.cool > 0) s.cool = Math.max(0, s.cool - h * animSpeed);
      const c = CLIPS[s.clip];
      const was = s.t;
      s.t = advanceClip(c, s.t, h, animSpeed);
      if (s.t >= 0) s.age += was < 0 ? Math.max(0, h - -was / animSpeed) : h; // real time since the deploy really started
      if (s.hitPending && s.t >= s.hitPending.at) { events?.push(s.hitPending.heavy ? 'melee-heavy' : 'melee-light'); s.hitPending = null; }
      if (s.queued === 'inspect' && s.anim === 'draw' && s.t >= 0 && s.age >= TUNE.inspectGate) { s.queued = null; s.inspect(); return; }
      if (!c.loop && s.t >= c.dur) { s.variant = ''; start('idle', 0, 'end'); }
    },
  };
  function start(anim, t0, kind) { s.anim = anim; s.t = t0; s.age = 0; s.seq++; s.blendKind = kind; s.queued = null; }
  return s;
}
