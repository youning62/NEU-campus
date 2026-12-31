// First-person walker / flyer with pointer lock.
import * as THREE from 'three';

export function createPlayer(ctx) {
  const { camera, renderer, colliders, walkable } = ctx;
  const pos = new THREE.Vector3(0, 0, 0); // feet position
  const vel = new THREE.Vector3();
  let yaw = 0, pitch = 0;
  let fly = false, onGround = true, noclip = false;
  const keys = new Set();
  const EYE = 1.68, RADIUS = 0.35;

  const el = renderer.domElement;
  el.addEventListener('click', () => { if (!ctx.ui?.modalOpen) el.requestPointerLock?.(); });
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement !== el) return;
    yaw -= e.movementX * 0.0022;
    pitch -= e.movementY * 0.0022;
    pitch = Math.max(-1.55, Math.min(1.55, pitch));
  });
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    keys.add(e.code);
    if (ctx.mode) return; // a game mode (kart) owns the controls
    if (e.code === 'KeyF') { fly = !fly; vel.y = 0; ctx.ui?.toast(fly ? '飞行模式 Fly: ON (Space 上升 / C 下降)' : '飞行模式 Fly: OFF'); }
    if (e.code === 'KeyN') { noclip = !noclip; ctx.ui?.toast(noclip ? '穿墙 Noclip: ON' : '穿墙 Noclip: OFF'); }
    if (e.code === 'Space' && !fly && onGround) { vel.y = 5.2; onGround = false; }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  // touch: simple virtual joystick (left half) + look (right half)
  const touch = { move: null, look: null };
  el.addEventListener('touchstart', (e) => {
    for (const t of e.changedTouches) {
      if (t.clientX < window.innerWidth / 2 && !touch.move) touch.move = { id: t.identifier, x0: t.clientX, y0: t.clientY, dx: 0, dy: 0 };
      else if (!touch.look) touch.look = { id: t.identifier, x: t.clientX, y: t.clientY };
    }
  }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (touch.move && t.identifier === touch.move.id) { touch.move.dx = t.clientX - touch.move.x0; touch.move.dy = t.clientY - touch.move.y0; }
      if (touch.look && t.identifier === touch.look.id) {
        yaw -= (t.clientX - touch.look.x) * 0.005; pitch -= (t.clientY - touch.look.y) * 0.005;
        pitch = Math.max(-1.5, Math.min(1.5, pitch));
        touch.look.x = t.clientX; touch.look.y = t.clientY;
      }
    }
  }, { passive: true });
  el.addEventListener('touchend', (e) => {
    for (const t of e.changedTouches) {
      if (touch.move && t.identifier === touch.move.id) touch.move = null;
      if (touch.look && t.identifier === touch.look.id) touch.look = null;
    }
  }, { passive: true });

  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), wish = new THREE.Vector3();

  function update(dt) {
    dt = Math.min(dt, 0.05);
    const run = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const speed = fly ? (run ? 60 : 18) : (run ? 9 : 4.2);
    fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    right.set(Math.cos(yaw), 0, -Math.sin(yaw));
    wish.set(0, 0, 0);
    if (keys.has('KeyW') || keys.has('ArrowUp')) wish.add(fwd);
    if (keys.has('KeyS') || keys.has('ArrowDown')) wish.sub(fwd);
    if (keys.has('KeyD') || keys.has('ArrowRight')) wish.add(right);
    if (keys.has('KeyA') || keys.has('ArrowLeft')) wish.sub(right);
    if (touch.move) {
      wish.addScaledVector(fwd, -touch.move.dy / 60);
      wish.addScaledVector(right, touch.move.dx / 60);
    }
    if (wish.lengthSq() > 1) wish.normalize();

    if (fly) {
      if (keys.has('Space')) wish.y += 1;
      if (keys.has('KeyC')) wish.y -= 1; // no Ctrl: Ctrl+W closes the browser tab on Windows
      vel.lerp(wish.multiplyScalar(speed), 1 - Math.exp(-dt * 6));
      pos.addScaledVector(vel, dt);
      const floor = walkable.heightAt(pos.x, pos.z, pos.y + 0.5);
      if (pos.y < floor && !noclip) pos.y = floor;
    } else {
      const target = wish.multiplyScalar(speed);
      const k = 1 - Math.exp(-dt * (onGround ? 12 : 2));
      vel.x += (target.x - vel.x) * k; vel.z += (target.z - vel.z) * k;
      vel.y -= 14 * dt;
      pos.x += vel.x * dt; pos.z += vel.z * dt; pos.y += vel.y * dt;
      const floor = walkable.heightAt(pos.x, pos.z, pos.y + 0.55); // step up to 0.55 m
      if (pos.y <= floor) { pos.y = floor; vel.y = 0; onGround = true; }
      else if (pos.y - floor < 0.25 && vel.y <= 0) { pos.y = floor; vel.y = 0; onGround = true; } // walk down stairs
      else onGround = false;
    }
    if (!noclip) colliders.resolve(pos, RADIUS, 1.8);

    camera.position.set(pos.x, pos.y + EYE, pos.z);
    camera.rotation.set(pitch, yaw, 0);
  }

  return {
    pos, update,
    get yaw() { return yaw; }, set yaw(v) { yaw = v; },
    get pitch() { return pitch; }, set pitch(v) { pitch = v; },
    get fly() { return fly; }, set fly(v) { fly = v; },
    get noclip() { return noclip; }, set noclip(v) { noclip = v; },
    teleport(x, z, y = null, yw = null) {
      pos.set(x, y ?? walkable.heightAt(x, z), z); vel.set(0, 0, 0);
      if (yw !== null) yaw = yw;
      if (y !== null && y > 3) fly = true;
    },
  };
}
