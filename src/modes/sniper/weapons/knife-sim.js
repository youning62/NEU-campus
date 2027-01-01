// 狙击对局 Sniper Duel — knife state machine (gameplay side, fixed 60 Hz, host-authoritative, every actor).
//
// States (contract.js names): DEPLOY (anim 'draw', clip "deploy") -> IDLE, INSPECT, INSPECT_RETURN, ATTACK_LIGHT
// (light1 / light2, alternating), ATTACK_HEAVY. Clip lengths, hit events and flip windows come from each knife
// module's anim.json (registered by knives/registry.js); the clip time advances at tune timeScale x actor animSpeed
// (x flipSpeed inside flip windows), so the visual, the foley and the gameplay hit stay in step whatever the tuning.
// The viewmodel only watches (idx, anim, variant, seq, t): any change of seq starts a cross-fade from the current
// pose, using blendKind to pick the blend time (0.04-0.06 s).
//
// Interrupts (zero delay):
//   switch (1 / 2 / 3 / Q / wheel) at any moment; F inspect from DEPLOY (after the inspectGate, ~0.13 s of deploy:
//   an earlier F is buffered and fires at the gate), IDLE, INSPECT (restart) and INSPECT_RETURN (restart);
//   R during INSPECT -> INSPECT_RETURN (0.04 s blend into the knife's return clip; a knife without one blends to
//   IDLE); R after an attack's hit frame -> IDLE; attacks from any state once the draw's wind-up is over and the
//   cooldown allows.
// Draw wind-up (owner, v19b: "切刀有一个前摇"): a knife cannot attack until its deploy has played through, switch
//   delay included (M9 0.60 s, butterfly 0.67 s, karambit 0.86 s at speed 1). The wind-up keeps its own clock
//   (s.wind), so an F inspect started during the deploy does not shorten it, and R does nothing during the deploy.
//   An attack pressed during the wind-up is dropped, not saved for later (index.js: a held button only keeps
//   slashing after a press that started a slash).
import { CLIPS, TUNE, KNIFE_KEYS, clipName, hasClip, hasRare, advanceClip, hitTime, rollRare, rng32 } from '../knife-anim.js';
import '../knives/registry.js'; // registers the three knives' clip data

export function createKnifeSim({ KNIFE, rand = rng32(0x6b6e6966) } = {}) {
  const s = {
    idx: 0, anim: 'draw', variant: '', seq: 0, t: 0, age: 0, blendKind: 'switch', queued: null,
    lightSide: 0, cool: 0, hitPending: null, swings: 0, hits: 0, inspects: 0, returns: 0,
    wind: null, // the draw's wind-up still running: { clip, t, end } on its own clock; no attack until it is null
    /** current clip name, e.g. 'BF_deploy_rare' */
    get clip() { return clipName(s.idx, s.anim, s.variant); },
    /** true while the draw's wind-up still blocks attacks */
    get winding() { return !!s.wind; },
    /** the knife may start a swing now (wind-up over, cooldown done) */
    get canAttack() { return !s.wind && s.cool <= 0; },
    /** draw knife i. fresh: no switch delay (spawn); otherwise the clip waits blend.switch while the old one stows */
    equip(i, fresh = false) {
      s.idx = i;
      s.variant = hasRare(i, 'draw') && rollRare(rand, TUNE, KNIFE_KEYS[i], 'draw') ? 'rare' : '';
      start('draw', fresh ? 0 : -TUNE.blend.switch, 'switch');
      s.cool = 0; s.hitPending = null;
      // wind-up: the whole deploy clip (a knife without its own deploy: the switch delay only)
      s.wind = { clip: s.clip, t: s.t, end: hasClip(i, 'draw') ? CLIPS[s.clip].dur : 0 };
      if (s.wind.t >= s.wind.end) s.wind = null;
    },
    attack(heavy) {
      if (s.cool > 0 || s.wind) return false;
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
    /** R with a knife: inspect -> its return clip; a finished swing -> straight back to idle; the deploy always
     *  plays through (its wind-up), so R does nothing then */
    ret() {
      if (s.anim === 'draw' && s.wind) return false;
      if (s.anim === 'inspect') {
        s.variant = '';
        if (hasClip(s.idx, 'inspect_return')) { start('inspect_return', 0, 'return'); s.returns++; }
        else start('idle', 0, 'cancel');
        return true;
      }
      return s.cancel();
    },
    /** blend back to idle (inspect, the return, a swing after its hit frame; ret() keeps the deploy out of it) */
    cancel() {
      if (s.anim === 'idle') { s.queued = null; return false; }
      if ((s.anim === 'heavy' || s.anim.startsWith('light')) && s.hitPending) return false;
      s.variant = ''; start('idle', 0, 'cancel');
      return true;
    },
    step(h, events, animSpeed = 1) {
      if (s.cool > 0) s.cool = Math.max(0, s.cool - h * animSpeed);
      if (s.wind) { // same clock as the deploy clip itself (switch delay, timeScale, flip windows, animSpeed)
        s.wind.t = advanceClip(CLIPS[s.wind.clip], s.wind.t, h, animSpeed);
        if (s.wind.t >= s.wind.end - 1e-9) s.wind = null;
      }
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
