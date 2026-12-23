import type { Carve } from '../../engine/carve';
import { GLOW } from '../../engine/voxel';
import { part } from '../heroes/gear';
import type { Build } from '../models';

// The first zone's creatures, in the same fine voxels as the heroes.

const INK = 0x1f1626;
const WHITE = 0xfff8ea;
const BONE = 0xf1e3bd;

/** One leaf arching out from the origin: direction, length, and how high it lifts. */
function leaf(c: Carve, dx: number, dz: number, len: number, lift: number, k: number, rib: number, dark: number) {
  for (let i = 0; i <= len; i++) {
    const t = i / len;
    const y = 2 + Math.round(Math.sin(t * 2.5) * lift);
    const w = Math.round(Math.sin(Math.min(1, t * 1.15) * Math.PI) * 2.2);
    for (let s = -w; s <= w; s++) {
      const x = Math.round(dx * i - dz * s);
      const z = Math.round(dz * i + dx * s);
      c.set(x, y, z, s === 0 ? rib : (i + Math.abs(s)) % 4 === 0 ? dark : k).set(x, y - 1, z, dark);
    }
  }
}

const foot = (key: string, x: number, skin: number, dark: number) =>
  [1, -1].map((d) => part(key, [x * d, 2, 0], (c) => c.box(-1, -1, -1, 1, 0, 1, skin).box(-2, -3, -2, 2, -2, 3, skin).box(-2, -3, -2, 2, -3, 3, dark).set(-1, -2, 4, dark).set(1, -2, 4, dark)));

/** A turnip pulled up too early, and furious about it. */
export function sproutling(): Build {
  const ROOT = 0xf3e6cc;
  const DIM = 0xd3bd96;
  const PINK = 0xc65aa4;
  const ROSE = 0xe48cc4;
  const WINE = 0x8a3478;
  return {
    kind: 'hopper',
    body: part('sproutling', [0, 1, 0], (c) => {
      [5, 6, 7, 8, 8, 8, 8, 8, 8, 8, 8, 7, 6, 4].forEach((w, y) => c.slab(y, w, 1 - w, w - 1, w > 6 ? 3 : 2, y < 10 ? ROOT : PINK));
      // Purple runs down into the white in uneven streaks; growth rings above.
      c.paint((x, y, z, k) => {
        const n = (x * 5 + z * 3 + 90) % 7;
        if (k === PINK) return y === 12 ? WINE : y === 10 && n < 3 ? ROSE : null;
        return y === 9 && n < 5 ? PINK : y === 8 && n < 3 ? PINK : y === 7 && n < 1 ? ROSE : (y === 2 || y === 5) && (x + z + 40) % 6 < 2 && z < 6 ? DIM : y === 0 ? DIM : null;
      });
      // Scowl: bloodshot whites, a snaggle-toothed mouth, heavy brows.
      c.stamp(9, [
        '.www...www.',
        '.wwkk.kkww.',
        '.wwkk.kkww.',
        '..ww...ww..',
        '...........',
        '..kkkkkkk..',
        '..ktkkktk..',
        '...krrrk...',
      ], { w: 0xffe9a8, k: INK, t: WHITE, r: 0xd9435a });
      c.stamp(11, ['bb.......bb', 'bbbb...bbbb', '..bbb.bbb..'], { b: WINE }, 1, 1);
      // Rootlets for fists and whiskers.
      c.pair(8, 4, -1, 10, 5, 1, ROOT).pair(10, 5, 0, 11, 8, 2, ROOT).pair(10, 8, 0, 11, 8, 2, DIM).pair(11, 9, 1, 11, 9, 1, DIM).pair(10, 9, 2, 10, 9, 2, DIM);
      c.pair(6, 0, 4, 7, 0, 5, DIM).pair(7, -1, 5, 7, -1, 5, DIM).box(0, 0, -8, 0, 1, -5, DIM).box(0, -1, -9, 0, 0, -9, DIM);
      return c.box(-2, 14, -2, 2, 14, 2, WINE);
    }),
    lids: part('sproutling-lids', [0, 1, 0], (c) => c.pair(1, 6, 8, 4, 9, 8, ROOT).pair(1, 7, 8, 4, 7, 8, WINE)),
    legs: foot('sproutling-leg', 2.4, ROOT, DIM),
    cloth: [
      {
        lift: -0.45,
        rest: -0.06,
        wag: 0.2,
        parts: [
          part('sproutling-leaves', [0, 10.4, 0], (c) => {
            leaf(c, 0.92, 0.38, 11, 6, 0x6fc04c, 0xb6e87a, 0x3f8a3c);
            leaf(c, -0.92, 0.38, 10, 5, 0x5fb046, 0xb6e87a, 0x3a7f38);
            leaf(c, 0.1, -1, 10, 6, 0x4f9a3e, 0x9ad066, 0x2f6e34);
            // A new shoot, still curled.
            return c.box(0, 0, 0, 1, 8, 1, 0x4f9a3e).box(0, 9, 0, 1, 11, 1, 0x8fd45c).box(2, 11, 0, 3, 12, 1, 0x8fd45c).box(3, 9, 0, 3, 10, 1, 0xb6e87a);
          }),
        ],
      },
    ],
  };
}

/** A mushroom that spits spores and has a face for it. */
export function spitcap(): Build {
  const STALK = 0xf0dfb8;
  const SHADE = 0xcdb583;
  const CAP = 0x2f9c96;
  const LIT = 0x5ccfc0;
  const DEEP = 0x1c6468;
  const SPOT = 0x74dcbc + GLOW;
  return {
    kind: 'hopper',
    body: part('spitcap', [0, 1, 0], (c) => {
      [5, 6, 6, 6, 5, 5, 5, 5, 5, 5].forEach((w, y) => c.slab(y, w, -w, w, 2, STALK));
      c.paint((x, y, z) => (y === 0 ? SHADE : (x + z + 60) % 4 === 0 && z < 4 ? SHADE : null));
      // Sulky eyes, and cheeks puffed around a pursed mouth.
      c.stamp(7, ['bbb...bbb', 'wkk...kkw', 'wkk...kkw', '.kk...kk.', 'p..mmm..p', '..mrrrm..', '...mmm...'], { b: 0x8d6f48, w: WHITE, k: INK, p: 0xf0a08a, m: 0x9a3f5c, r: 0x4a1730 });
      c.box(-2, 1, 7, 2, 3, 7, 0xb8506e).box(-1, 1, 8, 1, 3, 8, 0xd9708a).box(0, 2, 8, 0, 2, 8, 0x4a1730).pair(4, 1, 6, 5, 3, 6, 0xf0b89a);
      // Moss round the foot, and a smaller cousin.
      c.pair(6, 0, -2, 7, 0, 2, 0x5a9440).box(-3, 0, -8, 2, 0, -7, 0x5a9440);
      c.box(7, 0, -4, 8, 4, -3, STALK).box(5, 5, -6, 10, 6, -1, 0xc65aa4).box(6, 7, -5, 9, 7, -2, 0xe48cc4).set(7, 7, -3, WHITE).set(10, 6, -2, WHITE);
      for (const x of [5, 10]) for (const z of [-6, -1]) c.box(x, 5, z, x, 6, z, -1);
      return c;
    }),
    lids: part('spitcap-lids', [0, 1, 0], (c) => c.pair(2, 4, 6, 4, 6, 6, STALK).pair(2, 5, 6, 4, 5, 6, SHADE)),
    legs: foot('spitcap-leg', 2.2, STALK, SHADE),
    cloth: [
      {
        lift: -0.2,
        rest: -0.12,
        wag: 0.05,
        parts: [
          part('spitcap-cap', [0, 7.4, -0.6], (c) => {
            // Gills, then a stepped dome with a dark lip.
            c.slab(0, 9, -9, 8, 5, SHADE).paint((x, _y, z) => ((x + 40) % 2 === 0 ? 0xa88a5c : z > 6 ? STALK : null));
            [[1, 10, 6], [2, 11, 7], [3, 11, 6], [4, 11, 6], [5, 10, 6], [6, 9, 5], [7, 8, 5], [8, 6, 4], [9, 4, 3]].forEach(([y, w, cut]) => c.slab(y, w, -w, w - 1, cut, y === 1 ? DEEP : y > 6 ? LIT : CAP));
            c.paint((x, y, z, k) => (k === CAP && (x * 3 + z * 5 + y * 2 + 120) % 11 === 0 ? DEEP : k === LIT && (x * 5 + z * 3 + 120) % 9 === 0 ? CAP : null));
            // Raised, glowing spots of every size.
            c.box(-5, 7, 3, -2, 8, 6, SPOT).box(4, 6, 5, 7, 7, 7, SPOT).box(-1, 10, -2, 2, 10, 1, SPOT).box(-9, 5, -3, -8, 6, 0, SPOT).box(8, 6, -4, 9, 7, -1, SPOT).box(-4, 8, -8, -1, 9, -6, SPOT).box(4, 9, -3, 5, 9, -2, SPOT);
            c.box(1, 3, 11, 3, 4, 11, SPOT).box(-9, 3, 5, -8, 4, 6, SPOT).box(10, 3, 2, 11, 4, 4, SPOT).box(-1, 4, -12, 1, 5, -11, SPOT);
            // Slime gathering at the rim.
            for (const [x, z, n] of [[-6, 9, 3], [6, 9, 2], [-10, 1, 3], [10, -2, 2]]) c.box(x, 1 - n, z, x, 1, z, 0x6fe8c0).set(x, -n, z, SPOT);
            return c;
          }),
        ],
      },
    ],
  };
}

/** A rhinoceros beetle the size of a dog, horn first. */
export function burrower(): Build {
  const SHELL = 0x5f7d3c;
  const LIT = 0x93b84e;
  const DARK = 0x3a5228;
  const BELLY = 0x33281f;
  const HIDE = 0x5a4230;
  const PLATE = 0x7a5a3a;
  const EYE = 0xff3b3b + GLOW;
  return {
    kind: 'beast',
    body: part('burrower', [0, 2, 0], (c) => {
      c.slab(0, 8, -9, 8, 4, BELLY).slab(1, 9, -10, 8, 5, DARK);
      [[2, 9, -11, 8, 5], [3, 9, -11, 8, 5], [4, 9, -10, 7, 5], [5, 8, -10, 7, 4], [6, 8, -9, 6, 4], [7, 7, -8, 5, 3], [8, 5, -7, 4, 3], [9, 3, -5, 2, 2]].forEach(([y, w, a, b, cut]) => c.slab(y, w, a, b, cut, SHELL));
      // Two wing cases: a dark seam, ridges, a shine on each, a pale rim.
      c.paint((x, y, z, k) => {
        if (k !== SHELL) return null;
        const a = Math.abs(x);
        return a === 0 ? DARK : y === 2 ? 0xc9a24e : a === 4 ? DARK : (a === 2 || a === 6) && z > -6 && z < 3 && y > 4 ? LIT : (a * 3 + z * 5 + 90) % 13 === 0 ? DARK : null;
      });
      // Collar plate behind the head, with studs.
      for (let y = 1; y <= 7; y++) c.slab(y, y > 5 ? 5 : 7, 5, 9, 2, y === 7 ? 0xa67c4a : PLATE);
      c.pair(3, 7, 9, 3, 7, 9, 0xc9a24e).pair(5, 5, 9, 6, 5, 9, 0xc9a24e).box(0, 8, 6, 0, 8, 8, 0xa67c4a);
      // Head, brow, eyes and jaws.
      c.box(-4, -1, 9, 4, 4, 13, HIDE).box(-3, 5, 9, 3, 5, 12, PLATE).pair(4, -1, 13, 4, 4, 13, -1);
      c.pair(2, 2, 13, 4, 3, 14, EYE).pair(1, 4, 13, 4, 4, 14, BELLY).box(-2, -1, 14, 2, 0, 14, INK);
      c.pair(4, -1, 13, 5, 0, 16, BONE).pair(3, -1, 16, 4, 0, 18, BONE).pair(2, -1, 18, 2, 0, 19, WHITE);
      // The horn: thick at the root, sweeping up to a fork.
      [[13, 2, 2], [14, 2, 2], [15, 3, 1], [16, 4, 1], [17, 5, 1], [18, 7, 1], [18, 9, 0]].forEach(([z, y, w], i) => c.box(-w, y, z, w, y + (i > 3 ? 2 : 3), z, i < 2 ? PLATE : i % 2 ? BONE : 0xd6c08c));
      c.pair(1, 11, 17, 2, 13, 18, WHITE).box(-1, 10, 17, 1, 11, 18, BONE);
      // Antennae, and what grows on an old shell.
      c.pair(3, 6, 12, 3, 8, 12, BELLY).pair(4, 9, 12, 5, 9, 13, BELLY).pair(6, 10, 13, 6, 10, 13, 0xc9a24e);
      c.box(3, 8, -5, 6, 8, -2, 0x74b04c).box(4, 9, -4, 5, 9, -3, 0x9ad066).box(-7, 6, -8, -4, 7, -6, 0x74b04c).box(-6, 8, -7, -6, 9, -7, BONE).box(-7, 10, -8, -5, 10, -6, 0xe48cc4);
      return c;
    }),
    legs: [1, -1].flatMap((d) =>
      [4.4, 0.2, -4].map((z, i) =>
        part(`burrower-leg${d}${i}`, [5.2 * d, 2.4, z], (c) => {
          const out = (x0: number, y0: number, x1: number, y1: number, k: number) => c.box(Math.min(x0 * d, x1 * d), y0, -1, Math.max(x0 * d, x1 * d), y1, 0, k);
          out(0, 0, 3, 1, HIDE);
          out(3, -2, 5, 1, PLATE);
          out(4, -4, 5, -2, HIDE);
          return out(5, -4, 6, -4, BONE);
        }),
      ),
    ),
  };
}
