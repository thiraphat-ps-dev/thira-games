import { audio } from '../engine/audio';
import { T_WALL } from './dungeon';
import type { Move } from './foe-motion';
import type { Foe, World } from './world';

type Script = Generator<number, void, unknown>;
type Act = (w: World, b: Foe) => Script;

/**
 * Boss behaviour reads top to bottom: every `yield n` waits n seconds.
 * Each boss goes round a list of moves. At half health it stops, changes, and
 * comes back with a longer list and harder versions of what it had.
 */
export function bossScript(w: World, b: Foe): Script {
  const moves: Act[] = {
    rootjaw: [charges, roots, brood, spray],
    forgemaw: [hammer, sweep, coalRain],
    palelight: [lances, spiral, blink, candles],
  }[b.id as 'rootjaw']!;
  return round(w, b, moves);
}
export function rageScript(w: World, b: Foe): Script {
  const moves: Act[] = {
    rootjaw: [leaps, spokes, charges, brood, leaps, spray, roots],
    forgemaw: [bellows, cracks, sweep, hammer, cracks, coalRain, charge],
    palelight: [beams, blink, spiral, beams, lances, candles],
  }[b.id as 'rootjaw']!;
  return rage(w, b, moves);
}
export const RAGE_LINE: Partial<Record<Foe['id'], string>> = {
  rootjaw: 'Old Rootjaw tears free',
  forgemaw: 'The furnace runs over',
  palelight: 'The other lights go out',
};

function* round(w: World, b: Foe, moves: Act[]): Script {
  for (;;) for (const m of moves) yield* m(w, b);
}
function* rage(w: World, b: Foe, moves: Act[]): Script {
  const color = { rootjaw: 0xb8d84a, forgemaw: 0xff7a22 }[b.id as string] ?? 0x5ad4ff;
  b.mode = 'hold';
  audio.play('roar');
  for (let i = 0; i < 3; i++) {
    b.move = 'rage';
    b.wind = b.windMax = 0.5;
    w.fx.wave(b.x, b.z, 2 + i * 1.6, color, 0.5);
    w.fx.burst(b.x, 1, b.z, color, 26, 6 + i * 2, 0.17, 5, 1.6);
    yield 0.45;
  }
  audio.play('roar');
  w.shove(b.x, b.z, 5, 2.4);
  w.fx.wave(b.x, b.z, 6, color, 0.5);
  b.invulnerable = false;
  yield* round(w, b, moves);
}

const toHero = (w: World, b: Foe) => Math.atan2(w.hero.x - b.x, w.hero.z - b.z);
const angry = (b: Foe) => b.phase > 1;

function* windUp(b: Foe, t: number, move: Move): Script {
  b.mode = 'hold';
  b.move = move;
  b.wind = b.windMax = t;
  yield t;
}
function ring(w: World, b: Foe, n: number, speed: number, color: number, turn = 0) {
  audio.play('shot');
  for (let i = 0; i < n; i++) w.foeShot(b, turn + (i / n) * Math.PI * 2, speed, color, 0.25, 0, b.r);
}
function* dash(w: World, b: Foe): Script {
  const a = toHero(w, b);
  b.face = a;
  b.ax = Math.sin(a);
  b.az = Math.cos(a);
  w.fx.lane(b.x, b.z, a, 10, b.r * 1.8, 0xff5a4a, 0.6);
  audio.play('warn');
  yield* windUp(b, 0.6, 'dash');
  b.mode = 'dash';
  yield 0.75;
  b.mode = 'hold';
}
function* walk(b: Foe, t: number): Script {
  b.mode = 'chase';
  yield t;
}

// ----------------------------------------------------------------- rootjaw

const pink = 0xff4fa0;
const sap = 0xb8d84a;
function* charges(w: World, b: Foe): Script {
  yield* walk(b, angry(b) ? 0.7 : 1.5);
  for (let i = 0; i < (angry(b) ? 3 : 2); i++) {
    yield* dash(w, b);
    ring(w, b, angry(b) ? 14 : 10, 4.6, pink, Math.random());
    yield 0.45;
  }
  yield* walk(b, 0.9);
}
/** Roots chase the player's footsteps. */
function* roots(w: World, b: Foe): Script {
  const n = angry(b) ? 9 : 6;
  yield* windUp(b, 0.4, 'cast');
  for (let i = 0; i < n; i++) {
    w.strike(w.hero.x, w.hero.z, 1.5, b.dmg, sap, 0.75);
    yield* windUp(b, 0.34, 'cast');
  }
  yield 0.6;
}
function* brood(w: World, b: Foe): Script {
  if (w.foes.length >= 5) return;
  yield* windUp(b, 0.7, 'cast');
  audio.play('roar');
  for (let i = 0; i < (angry(b) ? 4 : 2); i++) {
    const p = w.freeSpot(w.active!, 3);
    w.summon('sproutling', p.x, p.z);
  }
  yield* walk(b, 1.2);
}
function* spray(w: World, b: Foe): Script {
  yield* windUp(b, 0.5, 'spit');
  for (let i = 0; i < (angry(b) ? 5 : 3); i++) {
    const a = toHero(w, b);
    for (let k = -2; k <= 2; k++) w.foeShot(b, a + k * 0.2, 6.4, pink, 0.25, 0, b.r);
    audio.play('shot');
    b.recover = 0.3;
    yield 0.4;
  }
}
/** Up, out of sight, and down where you were standing. */
function* leaps(w: World, b: Foe): Script {
  for (let i = 0; i < 2; i++) {
    yield* windUp(b, 0.45, 'spit');
    const p = w.clampTo(w.active!, w.hero.x, w.hero.z, 1.5);
    audio.play('dodge');
    b.leap = { x0: b.x, z0: b.z, x1: p.x, z1: p.z, t: 0, len: 0.95 };
    w.strike(p.x, p.z, 2.5, b.dmg * 1.2, 0xff5a4a, 0.95);
    yield 0.97;
    ring(w, b, 12, 4.8, pink, (i * Math.PI) / 12);
    yield 0.55;
  }
  yield 0.5;
}
/** Roots burst out in a star, then in the gaps of that star. */
function* spokes(w: World, b: Foe): Script {
  const from = toHero(w, b);
  for (let i = 0; i < 2; i++) {
    audio.play('warn');
    for (let k = 0; k < 6; k++) w.lash(b.x, b.z, from + ((k + (i % 2) / 2) / 6) * Math.PI * 2, 9, 1.25, b.dmg, sap, 0.85);
    yield* windUp(b, 0.85, 'cast');
    yield 0.2;
  }
  yield 0.7;
}

// ---------------------------------------------------------------- forgemaw

const fire = 0xff7a22;
/** A close hit, then rings with gaps out of step. */
function* hammer(w: World, b: Foe): Script {
  yield* walk(b, angry(b) ? 1 : 1.6);
  w.strike(b.x, b.z, 3.1, b.dmg * 1.2, 0xff5a4a, 0.8);
  yield* windUp(b, 0.8, 'slam');
  ring(w, b, 16, 5, fire);
  yield 0.35;
  ring(w, b, 16, 5, fire, Math.PI / 16);
  if (angry(b)) {
    yield 0.35;
    ring(w, b, 16, 5, fire);
  }
  yield 0.9;
}
/** Walk through the moving gap. */
function* sweep(w: World, b: Foe): Script {
  yield* windUp(b, 0.6, 'sweep');
  const from = toHero(w, b) - 1;
  for (let i = 0; i < 26; i++) {
    w.foeShot(b, from + (i / 26) * 2, 7.2, fire, 0.25, 0, b.r);
    if (angry(b)) w.foeShot(b, from + 2 - (i / 26) * 2, 5.4, 0xffc040, 0.22, 0, b.r);
    audio.play('shot', 0.09);
    b.recover = 0.35;
    yield 0.055;
  }
  yield* walk(b, 1.2);
}
/** Coal around the room, some of it aimed. */
function* coalRain(w: World, b: Foe): Script {
  yield* windUp(b, 0.4, 'pull');
  for (let i = 0; i < (angry(b) ? 16 : 10); i++) {
    const p = i % 3 === 0 ? w.hero : w.freeSpot(w.active!, 0);
    w.strike(p.x, p.z, 1.6, b.dmg, fire, 0.95);
    yield* windUp(b, 0.2, 'pull');
  }
  yield 0.8;
}
const charge: Act = (w, b) => dash(w, b);
/** Breathes the whole room in, then breathes it out. */
function* bellows(w: World, b: Foe): Script {
  yield* windUp(b, 0.5, 'pull');
  audio.play('portal');
  b.pull = 1.9;
  w.strike(b.x, b.z, 3.9, b.dmg * 1.5, 0xff5a4a, 1.9);
  yield* windUp(b, 1.9, 'pull');
  ring(w, b, 20, 5.6, fire);
  yield 1;
}
/** The hammer splits the floor: four cracks run out, then four between them, and they stay hot. */
function* cracks(w: World, b: Foe): Script {
  const from = toHero(w, b);
  for (let i = 0; i < 2; i++) {
    yield* windUp(b, 0.65, 'slam');
    w.shakeBy(0.5);
    audio.play('slam');
    for (let k = 0; k < 4; k++) {
      const a = from + ((k + i / 2) / 4) * Math.PI * 2;
      for (let n = 0; n < 6; n++) {
        const x = b.x + Math.sin(a) * (b.r + 0.9 + n * 1.5);
        const z = b.z + Math.cos(a) * (b.r + 0.9 + n * 1.5);
        if (w.dungeon.at(Math.round(x), Math.round(z)) === T_WALL) break;
        w.after(n * 0.09, () => w.strike(x, z, 0.85, b.dmg, fire, 0.5, 2.4));
      }
    }
    yield 0.75;
  }
  yield 0.9;
}

// --------------------------------------------------------------- palelight

const ice = 0x5ad4ff;
const gold = 0xffd45a;
function* lances(w: World, b: Foe): Script {
  b.mode = 'orbit';
  yield 0.8;
  for (let i = 0; i < 3; i++) {
    const a = toHero(w, b);
    for (const k of [-0.9, 0, 0.9]) w.foeShot(b, a + k, 5, ice, 0.26, 1.3, b.r);
    audio.play('shot');
    b.move = 'cast';
    b.recover = 0.35;
    yield 0.55;
  }
}
/** Turning the other way every time. */
function* spiral(w: World, b: Foe): Script {
  yield* windUp(b, 0.6, 'cast');
  let turn = Math.random() * 6;
  const dir = Math.random() < 0.5 ? 1 : -1;
  const n = angry(b) ? 4 : 3;
  for (let i = 0; i < 44; i++) {
    turn += 0.17 * dir;
    for (let k = 0; k < n; k++) w.foeShot(b, turn + (k / n) * Math.PI * 2, 4.8, i % 2 ? ice : gold, 0.23, 0, b.r);
    audio.play('shot', 0.12);
    yield 0.085;
  }
  yield 0.7;
}
/** Out, and back somewhere else with a burst. */
function* blink(w: World, b: Foe): Script {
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
    b.move = 'cast';
    b.recover = 0.35;
    ring(w, b, 18, 5.4, gold, Math.random());
    w.fx.wave(b.x, b.z, 2.5, ice);
    yield 0.55;
  }
}
function* candles(w: World, b: Foe): Script {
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
/** Two bars of light sweep the dark like a lighthouse; keep walking, or roll through. */
function* beams(w: World, b: Foe): Script {
  const dir = Math.random() < 0.5 ? 1 : -1;
  const from = toHero(w, b) + Math.PI / 2;
  audio.play('warn');
  for (let k = 0; k < 2; k++) w.beam(b, from + k * Math.PI, dir * 0.62, 0.9, 4.6, ice);
  yield* windUp(b, 0.9, 'beam');
  for (let i = 0; i < 9; i++) {
    b.move = 'beam';
    b.recover = 0.35;
    if (i % 3 === 2) ring(w, b, 8, 4, gold, Math.random());
    yield 0.5;
  }
  yield 0.8;
}
