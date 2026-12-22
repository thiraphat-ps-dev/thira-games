import { audio } from '../engine/audio';
import type { Foe, World } from './world';

type Script = Generator<number, void, unknown>;

/**
 * Boss behaviour reads top to bottom: every `yield n` waits n seconds.
 * Below half health a boss speeds up and mixes in its harder moves.
 */
export function bossScript(w: World, b: Foe): Script {
  if (b.id === 'rootjaw') return rootjaw(w, b);
  if (b.id === 'forgemaw') return forgemaw(w, b);
  return palelight(w, b);
}

const toHero = (w: World, b: Foe) => Math.atan2(w.hero.x - b.x, w.hero.z - b.z);
const angry = (b: Foe) => b.hp < b.max / 2;

function* windUp(b: Foe, t: number): Script {
  b.mode = 'hold';
  b.wind = b.windMax = t;
  yield t;
}
function ring(w: World, b: Foe, n: number, speed: number, color: number, turn = 0) {
  audio.play('shot');
  for (let i = 0; i < n; i++) w.foeShot(b, turn + (i / n) * Math.PI * 2, speed, color, 0.25, 0, b.r);
}
function* dash(w: World, b: Foe, color: number): Script {
  const a = toHero(w, b);
  b.face = a;
  b.ax = Math.sin(a);
  b.az = Math.cos(a);
  w.fx.lane(b.x, b.z, a, 10, b.r * 1.8, color, 0.6);
  audio.play('warn');
  yield* windUp(b, 0.6);
  b.mode = 'dash';
  yield 0.75;
  b.mode = 'hold';
}

function* rootjaw(w: World, b: Foe): Script {
  const pink = 0xff4fa0;
  for (;;) {
    b.mode = 'chase';
    yield angry(b) ? 0.9 : 1.5;
    for (let i = 0; i < (angry(b) ? 3 : 2); i++) {
      yield* dash(w, b, 0xff5a4a);
      ring(w, b, angry(b) ? 14 : 10, 4.6, pink, Math.random());
      yield 0.45;
    }
    b.mode = 'chase';
    yield 1;
    // Roots chase the player's footsteps.
    b.mode = 'hold';
    for (let i = 0; i < (angry(b) ? 9 : 6); i++) {
      w.strike(w.hero.x, w.hero.z, 1.5, b.dmg, 0xb8d84a, 0.75);
      yield 0.34;
    }
    yield 0.6;
    if (w.foes.length < 5) {
      yield* windUp(b, 0.7);
      audio.play('roar');
      for (let i = 0; i < (angry(b) ? 4 : 2); i++) {
        const p = w.freeSpot(w.active!, 3);
        w.summon('sproutling', p.x, p.z);
      }
    }
    b.mode = 'chase';
    yield 1.2;
    yield* windUp(b, 0.5);
    for (let i = 0; i < (angry(b) ? 5 : 3); i++) {
      const a = toHero(w, b);
      for (let k = -2; k <= 2; k++) w.foeShot(b, a + k * 0.2, 6.4, pink, 0.25, 0, b.r);
      audio.play('shot');
      yield 0.4;
    }
  }
}

function* forgemaw(w: World, b: Foe): Script {
  const fire = 0xff7a22;
  for (;;) {
    b.mode = 'chase';
    yield angry(b) ? 1 : 1.6;
    // Hammer slam: a close hit, then two rings with gaps out of step.
    w.strike(b.x, b.z, 3.1, b.dmg * 1.2, 0xff5a4a, 0.8);
    yield* windUp(b, 0.8);
    ring(w, b, 16, 5, fire);
    yield 0.35;
    ring(w, b, 16, 5, fire, Math.PI / 16);
    if (angry(b)) {
      yield 0.35;
      ring(w, b, 16, 5, fire);
    }
    yield 0.9;
    // Furnace sweep: walk through the moving gap.
    yield* windUp(b, 0.6);
    const from = toHero(w, b) - 1;
    for (let i = 0; i < 26; i++) {
      w.foeShot(b, from + (i / 26) * 2, 7.2, fire, 0.25, 0, b.r);
      if (angry(b)) w.foeShot(b, from + 2 - (i / 26) * 2, 5.4, 0xffc040, 0.22, 0, b.r);
      audio.play('shot', 0.09);
      yield 0.055;
    }
    b.mode = 'chase';
    yield 1.2;
    // Coal rain around the room, some of it aimed.
    b.mode = 'hold';
    for (let i = 0; i < (angry(b) ? 16 : 10); i++) {
      const aimed = i % 3 === 0;
      const p = aimed ? w.hero : w.freeSpot(w.active!, 0);
      w.strike(p.x, p.z, 1.6, b.dmg, fire, 0.95);
      yield 0.2;
    }
    yield 0.8;
    if (angry(b)) yield* dash(w, b, 0xff5a4a);
  }
}

function* palelight(w: World, b: Foe): Script {
  const ice = 0x5ad4ff;
  const gold = 0xffd45a;
  let turn = 0;
  for (;;) {
    b.mode = 'orbit';
    yield 0.8;
    for (let i = 0; i < 3; i++) {
      const a = toHero(w, b);
      for (const k of [-0.9, 0, 0.9]) w.foeShot(b, a + k, 5, ice, 0.26, 1.3, b.r);
      audio.play('shot');
      yield 0.55;
    }
    // Two-armed spiral, turning the other way every time.
    yield* windUp(b, 0.6);
    const dir = Math.random() < 0.5 ? 1 : -1;
    const arms = angry(b) ? 4 : 3;
    for (let i = 0; i < 44; i++) {
      turn += 0.17 * dir;
      for (let k = 0; k < arms; k++) w.foeShot(b, turn + (k / arms) * Math.PI * 2, 4.8, i % 2 ? ice : gold, 0.23, 0, b.r);
      audio.play('shot', 0.12);
      yield 0.085;
    }
    yield 0.7;
    // Blink out, come back somewhere else with a burst.
    for (let n = 0; n < (angry(b) ? 3 : 2); n++) {
      b.mode = 'hold';
      b.invulnerable = true;
      b.rig.root.visible = false;
      w.fx.burst(b.x, 1.2, b.z, ice, 30, 5, 0.16, 0, 1.8);
      audio.play('portal');
      const p = w.freeSpot(w.active!, 3.5);
      w.fx.warn(p.x, p.z, 1.6, ice, 0.7);
      yield 0.7;
      b.x = p.x;
      b.z = p.z;
      b.rig.root.visible = true;
      b.invulnerable = false;
      ring(w, b, 18, 5.4, gold, Math.random());
      w.fx.wave(b.x, b.z, 2.5, ice);
      yield 0.55;
    }
    b.mode = 'orbit';
    yield 0.6;
    for (let i = 0; i < 5; i++) {
      w.strike(w.hero.x, w.hero.z, 1.7, b.dmg, ice, 0.8);
      if (angry(b)) {
        const p = w.freeSpot(w.active!, 0);
        w.strike(p.x, p.z, 1.7, b.dmg, ice, 0.8);
      }
      yield 0.4;
    }
    if (angry(b) && w.foes.length < 4) {
      const p = w.freeSpot(w.active!, 3);
      w.summon('rimewisp', p.x, p.z);
    }
  }
}
