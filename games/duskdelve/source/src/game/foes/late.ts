import type { Carve } from '../../engine/carve';
import { GLOW } from '../../engine/voxel';
import { part } from '../heroes/gear';
import type { Build } from '../models';

// The fourth of each zone: they turn up from its second floor on.

const grain = (x: number, y: number, z: number) => (((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) >>> 0) % 97;
const INK = 0x1c1420;

/** A snail that has worked out its shell is also a weapon. */
export function dewshell(): Build {
  const SHELL = 0x7a5aa8;
  const BAND = 0xa684d0;
  const DEEP = 0x523a7c;
  const SKIN = 0xd8d078;
  const BELLY = 0xf0eab0;
  return {
    kind: 'beast',
    body: part('dewshell', [0, 0.6, -0.6], (c) => {
      // The foot, frilled at the edge, with a wet shine.
      c.slab(0, 6, -9, 6, 3, 0xa8a050).slab(1, 6, -8, 6, 3, SKIN).slab(2, 5, -7, 5, 2, SKIN);
      c.paint((x, y, z, k) => (y === 0 && (x + z + 40) % 3 === 0 ? BELLY : k === SKIN && grain(x, y, z) < 9 ? BELLY : null));
      // Shell: a squared-off spiral, wider than it is deep, with a step at each turn.
      for (let y = 3; y <= 17; y++) {
        const w = y < 5 ? 7 : y > 15 ? 5 : y > 13 ? 7 : 8;
        c.slab(y, w, -8, y > 15 ? 2 : y > 12 ? 4 : 5, 3, SHELL);
      }
      for (const s of [1, -1]) {
        c.box(s * 9, 5, -6, s * 9, 14, 3, SHELL);
        const ring = [[-5, 5, 2, 14, DEEP], [-4, 6, 1, 13, BAND], [-3, 7, 0, 12, DEEP], [-2, 8, -1, 11, BAND], [-2, 9, -2, 10, 0xe8d8ff]] as const;
        ring.forEach(([z0, y0, z1, y1, k]) => c.box(s * 10, y0, z0, s * 10, y1, z1, k));
      }
      c.paint((x, y, z, k) => (k !== SHELL ? null : (z + 40) % 5 === 0 ? DEEP : y === 9 ? BAND : grain(x, y, z) < 7 ? BAND : null));
      // Moss and a mushroom have moved in on top.
      c.paint((x, y, z) => (y >= 15 && grain(x >> 1, y, z >> 1) < 46 ? (grain(x, y, z) < 40 ? 0x9ad066 : 0x5f9444) : null));
      c.box(2, 18, -4, 3, 20, -3, 0xe6d3a8).slab(21, 0, 0, 0, 0, 0xe85a6a).box(0, 21, -6, 5, 22, -1, 0xe85a6a).box(1, 23, -5, 4, 23, -2, 0xff8a90).set(1, 22, -1, 0xfff0e0).set(4, 22, -1, 0xfff0e0).set(5, 22, -4, 0xfff0e0);
      return c.set(-4, 18, -2, 0xffd6ea).set(-3, 18, -2, 0xffc53a).set(-2, 18, -2, 0xffd6ea).set(-3, 18, -1, 0xffd6ea).set(-3, 18, -3, 0xffd6ea);
    }),
    head: part('dewshell-head', [0, 1.6, 3.4], (c) => {
      for (let y = 0; y <= 8; y++) c.slab(y, y > 6 ? 4 : 5, -3, y < 2 ? 4 : 5, 2, SKIN);
      c.paint((x, y, z) => (grain(x, y, z) < 9 ? BELLY : null)).box(-3, 0, 4, 3, 2, 5, BELLY);
      // A grumpy mouth, pink cheeks, two eyes up on stalks.
      c.stamp(3, ['.kkkkk.', 'k.....k'], { k: 0x6a4a30 }).pair(4, 3, 5, 5, 4, 5, 0xf0a08a);
      c.pair(2, 9, 1, 3, 13, 2, SKIN).pair(1, 14, 0, 4, 17, 3, 0xfffaf0).pair(2, 14, 4, 3, 16, 4, INK).pair(3, 16, 4, 3, 16, 4, 0xffffff).pair(1, 14, -1, 4, 18, 0, 0xa8a050);
      // Cross little brows, clear of the eyes from above.
      return c.pair(1, 18, 1, 3, 18, 1, 0xa8a050).pair(2, 13, 4, 3, 14, 4, INK);
    }),
  };
}

/** A clay oven that throws what it bakes. */
export function kilnkin(): Build {
  const CLAY = 0xb4683c;
  const LIT = 0xd88a54;
  const DARK = 0x7c4226;
  const GLAZE = 0x3f8f98;
  const HOT = 0xffb03a + GLOW;
  const ORANGE = 0xf2762a;
  const fired = (c: Carve) => c.paint((x, y, z, k) => (k !== CLAY ? null : grain(x, y, z) < 8 ? LIT : grain(x, y, z) > 89 ? DARK : null));
  return {
    kind: 'biped',
    body: part('kilnkin-body', [0, 2.6, 0], (c) => {
      const w = [5, 7, 8, 9, 9, 9, 9, 9, 9, 8, 8, 7, 6];
      w.forEach((n, y) => c.slab(y, n, -n + 1, n - 1, n > 7 ? 3 : 2, CLAY));
      // A band of glaze with a zigzag scratched through it.
      c.paint((x, y, z, k) => (k !== CLAY || y < 9 || y > 11 ? null : y === 10 && (x + z + 40) % 3 ? LIT : GLAZE));
      fired(c);
      // The oven door doubles as a face: fire inside, brick teeth in the sill.
      c.box(-6, 2, 6, 6, 8, 8, DARK).box(-5, 3, 5, 5, 7, 9, -1).box(-5, 3, 3, 5, 7, 4, 0x9e2f14);
      for (let x = -5; x <= 5; x++) c.box(x, 3, 5, x, 3 + (grain(x, 1, 5) % 3), 5, ORANGE).set(x, 3, 6, grain(x, 2, 2) < 55 ? HOT : ORANGE);
      c.box(-6, 8, 9, 6, 9, 9, LIT).box(-6, 2, 9, 6, 2, 9, LIT).set(-4, 3, 8, 0xf0e2cc).set(-1, 3, 8, 0xf0e2cc).set(2, 3, 8, 0xf0e2cc).set(4, 7, 8, 0xf0e2cc).set(-2, 7, 8, 0xf0e2cc).set(1, 7, 8, 0xf0e2cc);
      return c.pair(8, 1, -4, 8, 1, 4, DARK).box(-3, 3, -9, 3, 8, -8, DARK).box(-2, 4, -9, 2, 7, -9, 0x5a2c18);
    }),
    // The lid, with its own opinion.
    head: part('kilnkin-lid', [0, 11.4, 0], (c) => {
      c.slab(0, 8, -7, 7, 3, DARK).slab(1, 8, -7, 7, 3, CLAY).slab(2, 7, -6, 6, 3, CLAY).slab(3, 5, -4, 4, 2, GLAZE);
      fired(c);
      c.pair(2, 2, 6, 5, 5, 8, 0xfffaf0).pair(3, 2, 9, 4, 4, 9, INK).pair(2, 5, 7, 5, 6, 9, DARK).set(3, 4, 9, 0xffffff).set(-4, 4, 9, 0xffffff);
      c.box(-1, 4, -1, 1, 5, 1, CLAY).box(-2, 6, -2, 2, 8, 2, LIT).box(-1, 9, -1, 1, 9, 1, CLAY);
      // Steam holes.
      return c.pair(5, 3, -4, 6, 5, -3, SOOT).pair(5, 6, -4, 6, 6, -3, HOT);
    }),
    arm: part('kilnkin-arm', [6.4, 7.6, 0], (c) => c.box(-1, -5, -1, 2, 1, 2, DARK).box(-2, -1, -2, 3, 1, 3, CLAY).box(-2, -9, -2, 3, -5, 3, GLAZE).box(-2, -5, -2, 3, -5, 3, LIT).box(-1, -10, -1, 2, -10, 2, DARK)),
    weapon: part('kilnkin-coal', [0.4, -6.4, 1], (c) => {
      for (let y = -2; y <= 2; y++) c.slab(y, Math.abs(y) === 2 ? 1 : 2, Math.abs(y) === 2 ? -1 : -2, Math.abs(y) === 2 ? 1 : 2, 1, grain(1, y, 3) < 50 ? ORANGE : 0x3a2428);
      return c.paint((x, y, z) => (grain(x, y, z) < 28 ? HOT : grain(x, y, z) < 55 ? 0x3a2428 : null));
    }),
    legs: [1, -1].map((d) => part('kilnkin-leg', [2.4 * d, 2.6, 0], (c) => c.box(-2, -2, -2, 2, 1, 2, DARK).box(-3, -4, -3, 3, -3, 4, CLAY).box(-3, -4, 4, 3, -4, 5, LIT))),
  };
}
const SOOT = 0x41333a;

/** Rings, and something under the floor answers. */
export function gravebell(): Build {
  const ROBE = 0x3c4a78;
  const FOLD = 0x28335a;
  const TRIM = 0x8aa4d8;
  const GOLD = 0xd8b45a;
  const EYE = 0x9ff0ff + GLOW;
  const BONE = 0xe6e2d2;
  return {
    kind: 'biped',
    scale: 1.12,
    body: part('gravebell-body', [0, 2, 0], (c) => {
      for (let y = 0; y <= 13; y++) {
        const w = y < 2 ? 7 : y < 6 ? 6 : y < 11 ? 5 : 6;
        c.slab(y, w, 1 - w, w - 1, 2, ROBE);
      }
      c.paint((x, y, z, k) => (k !== ROBE ? null : y < 10 && (x + 60) % 4 === 0 ? FOLD : grain(x, y, z) < 5 ? 0x5264a0 : null));
      for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) if (c.get(x, 0, z) >= 0) c.set(x, 0, z, (x + z + 60) % 5 === 0 ? -1 : TRIM);
      // A long stole with grave marks, a rope belt, a string of finger bones.
      c.pair(1, 2, 6, 3, 12, 6, 0xd8dcec).pair(2, 4, 7, 2, 6, 7, FOLD).pair(1, 5, 7, 3, 5, 7, FOLD).pair(1, 2, 7, 3, 2, 7, GOLD).slab(7, 6, -5, 5, 2, GOLD);
      return c.box(0, 1, 6, 0, 6, 6, GOLD).slab(12, 7, -6, 6, 3, FOLD).slab(13, 6, -5, 5, 2, TRIM);
    }),
    head: part('gravebell-head', [0, 10.8, 0], (c) => {
      // A deep hood, a jawless skull a long way inside it.
      for (let y = 0; y <= 12; y++) c.slab(y, y > 11 ? 4 : y > 9 ? 6 : 7, y > 9 ? -6 : -7, y > 11 ? 3 : 6, y > 9 ? 3 : 2, ROBE);
      c.paint((x, y, z) => (grain(x, y, z) < 5 ? 0x5264a0 : (x + 60) % 5 === 0 && z < 0 ? FOLD : null));
      c.box(-5, 1, 3, 5, 9, 8, -1);
      for (let y = 1; y <= 9; y++) c.box(-5, y, 1, 5, y, 2, INK);
      c.box(-4, 2, 3, 4, 8, 4, BONE).pair(1, 4, 5, 3, 6, 5, INK).pair(2, 5, 5, 2, 5, 5, EYE).pair(1, 4, 4, 3, 6, 4, INK).box(0, 3, 5, 0, 3, 5, INK).box(-3, 1, 3, 3, 1, 4, DIM).pair(1, 2, 5, 1, 2, 5, INK).pair(3, 2, 5, 3, 2, 5, INK);
      c.pair(6, 0, 7, 6, 10, 7, TRIM).box(-5, 10, 7, 5, 10, 7, TRIM);
      // Candles on the crown, melted together.
      for (const [x, z, n] of [[-3, 0, 3], [0, 1, 5], [3, 0, 2], [1, -3, 3]]) c.box(x, 13, z, x + 1, 12 + n, z + 1, 0xf5ead0).set(x, 13 + n, z, INK).box(x, 14 + n, z, x, 15 + n, z, EYE);
      return c.slab(13, 3, -2, 2, 1, 0xd8cfba);
    }),
    arm: part('gravebell-arm', [4.4, 9.6, 0], (c) => c.slab(0, 3, -3, 3, 2, ROBE).slab(1, 2, -2, 2, 1, TRIM).box(-2, -6, -2, 2, -1, 2, ROBE).box(-3, -8, -3, 3, -7, 3, FOLD).box(-3, -8, -3, 3, -8, 3, TRIM).box(-1, -10, -1, 1, -9, 1, BONE)),
    weapon: part('gravebell-staff', [0, -6, 1], (c) => {
      // A crook with a bronze bell hung from it.
      for (let y = -9; y <= 14; y++) c.box(0, y, 0, 1, y, 1, y % 5 ? 0x5a4a44 : GOLD);
      c.box(0, 15, 0, 1, 17, 1, 0x5a4a44).box(0, 17, 1, 1, 18, 7, 0x5a4a44).box(0, 15, 6, 1, 17, 7, GOLD);
      const bell = [[14, 1], [13, 2], [12, 3], [11, 3], [10, 3], [9, 4]];
      bell.forEach(([y, w]) => {
        for (let a = -w; a <= w + 1; a++) for (let b = -w; b <= w + 1; b++) if (!((a === -w || a === w + 1) && (b === -w || b === w + 1))) c.set(a, y, b + 6, y === 9 || y === 12 ? 0xffdf96 : GOLD);
      });
      return c.box(0, 7, 6, 1, 8, 7, EYE);
    }),
    legs: [1, -1].map((d) => part('gravebell-leg', [1.6 * d, 2.4, 0], (c) => c.box(-1, -3, -1, 1, 1, 1, DIM).box(-2, -4, -2, 2, -3, 3, FOLD))),
    cloth: [
      {
        lift: 0.4,
        rest: 0.06,
        parts: [
          part('gravebell-train', [0, 8, -3.4], (c) => {
            c.box(-6, -12, -1, 6, 0, -1, FOLD).paint((x) => (Math.abs(x) % 4 === 2 ? ROBE : null)).box(-6, -12, -1, 6, -12, -1, TRIM);
            for (let x = -6; x <= 6; x++) if ((x + 60) % 3 === 0) c.box(x, -12, -1, x, -11 - (x % 2), -1, -1);
            return c;
          }),
        ],
      },
    ],
  };
}
const DIM = 0xb4ac9c;
