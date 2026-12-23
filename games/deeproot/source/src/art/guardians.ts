import type { Carve } from '../engine/carve';
import { part, type Build } from '../engine/rig';
import { GLOW } from '../engine/voxel';
import { grain, INK, limb, mottle } from './kit';

// The two that nobody has to wake: one under the sand, one under the ice.

const both = (key: string, x: number, y: number, z: number, make: (c: Carve, d: number) => Carve) => [1, -1].map((d) => part(`${key}${d}`, [x * d, y, z], (c) => make(c, d)));

/** A scorpion the size of a cart, with a lamp for a sting. */
export function stinger(): Build {
  const [S, L, P, D, K] = [0xc88a44, 0xeab868, 0xffe2a0, 0x94582c, 0x52302a];
  const HOT = 0xffb03a + GLOW;
  return {
    kind: 'beast', fill: 0.08, scale: 1.15,
    body: part('stinger', [0, 3, 0], (c) => {
      [[0, 9, -14, 11], [1, 11, -16, 13], [2, 12, -17, 14], [3, 12, -17, 14], [4, 12, -17, 14], [5, 12, -16, 13], [6, 11, -15, 12], [7, 10, -14, 10], [8, 8, -12, 7], [9, 6, -10, 4]].forEach(([y, w, a, b]) => c.slab(y, w, a, b, 5, y < 2 ? K : S));
      // Plates across the back, each with a pale edge.
      c.paint((x, y, z, k) => (k !== S ? null : y > 3 && (z + 60) % 6 === 0 ? D : y > 3 && (z + 60) % 6 === 5 ? L : grain(x, y, z) < 9 ? L : grain(x, y, z) > 88 ? D : null));
      for (const z of [-11, -5, 1]) c.pair(4, 8, z, 6, 10, z + 2, 0x2f9c96).pair(5, 11, z + 1, 5, 11, z + 1, 0x9af0dc + GLOW).box(-1, 10, z, 1, 11, z + 2, P);
      // Face: a row of eyes and working jaws.
      c.box(-7, 2, 14, 7, 7, 16, S).box(-7, 7, 13, 7, 8, 16, L).pair(2, 5, 17, 3, 6, 17, HOT).pair(5, 6, 17, 6, 7, 17, HOT).box(0, 7, 17, 0, 7, 17, HOT).pair(1, 1, 16, 4, 3, 19, D).pair(1, 0, 19, 2, 2, 21, P).box(-6, 4, 17, 6, 4, 17, K);
      // The tail climbs, curls over and hangs in front of you.
      const pts = [[0, 6, -15], [0, 12, -22], [0, 21, -25], [0, 30, -22], [0, 36, -14], [0, 37, -5]];
      for (let i = 0; i + 1 < pts.length; i++) limb(c, pts[i], pts[i + 1], 4.4 - i * 0.35, 4 - i * 0.35, (x, y, z) => ((y + z + 90) % 7 === 0 ? D : (x + y * 2 + z + 90) % 9 === 0 ? L : S));
      for (const [, y, z] of pts.slice(1)) c.box(-4, y - 1, z - 1, 4, y + 1, z + 1, L).box(-1, y + 3, z - 2, 1, y + 5, z, P);
      return limb(c, [0, 36, -1], [0, 30, 6], 4, 1, (x, y) => (y < 31 ? 0xfff0b0 + GLOW : (x + y + 40) % 3 ? HOT : 0xff7a22 + GLOW));
    }),
    legs: [
      ...both('stinger-claw', 6.6, 5, 7.4, (c, d) => {
        // Arm, then a pincer as broad as a door.
        const b = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, k: number) => c.box(Math.min(x0 * d, x1 * d), y0, z0, Math.max(x0 * d, x1 * d), y1, z1, k);
        b(0, -2, -2, 6, 2, 3, S); b(5, -2, 1, 10, 3, 8, L); b(2, -3, 8, 12, 4, 16, S); b(3, 5, 9, 11, 5, 15, L);
        b(9, -2, 17, 12, 3, 24, S); b(8, -1, 24, 10, 2, 27, P); b(2, -2, 17, 4, 2, 22, D); b(4, -1, 22, 5, 1, 25, P); b(5, 0, 16, 8, 1, 17, K);
        b(6, 6, 11, 8, 6, 13, 0x2f9c96); b(7, 7, 12, 7, 7, 12, 0x9af0dc + GLOW);
        return mottle(c, S, L, D, 10);
      }),
      ...[-6.4, -2.6, 1.6].flatMap((z) => both(`stinger-leg${z}`, 6.8, 5, z, (c, d) => {
        for (let k = 0; k <= 12; k++) { const y = k < 6 ? k >> 1 : 3 - (k - 6) * 1.7; c.box(k * d, Math.round(y) - 1, -1, k * d, Math.round(y) + 1, 1, k % 4 === 0 ? L : D); }
        return c.box(12 * d, -8, -1, 12 * d, -6, 1, K).box(13 * d, -8, 0, 13 * d, -7, 0, P);
      })),
    ],
  };
}

/** It was left to keep the door, and nobody told it to stop. */
export function warden(): Build {
  const [A, AL, AD, AK] = [0x5478ac, 0x8cb4dc, 0x3a5686, 0x223358];
  const [I, IL, ID] = [0xa4d4f4, 0xe8faff, 0x6aa4d8];
  const [F, FL, FD] = [0xdcE6f4, 0xffffff, 0xa8b8d8];
  const EYE = 0x8cf4ff + GLOW;
  return {
    kind: 'biped', fill: 0.1, scale: 1.75,
    body: part('warden', [0, 5, 0], (c) => {
      [[-3, 8], [-2, 9], [-1, 9], [0, 9], [1, 9], [2, 9], [3, 10], [4, 10], [5, 11], [6, 11], [7, 11], [8, 11], [9, 11], [10, 10], [11, 9]].forEach(([y, w]) => c.slab(y, w, -7, 7, 3, A));
      mottle(c, A, AL, AD, 8);
      // Skirt of plates, a belt with a frozen lock, and a broken seal on the chest.
      for (let x = -9; x <= 9; x++) c.box(x, -5 - (Math.abs(x) % 3), 6, x, -2, 7, x % 3 === 0 ? AK : AL).box(x, -5, -8, x, -2, -7, x % 3 === 0 ? AK : A);
      c.slab(0, 10, -8, 8, 3, AK).slab(1, 10, -8, 8, 3, 0xf0b04a).box(-2, -1, 9, 2, 3, 9, 0xf0b04a).box(-1, 0, 10, 1, 2, 10, EYE);
      c.box(-6, 4, 8, 6, 10, 8, AL).box(-5, 5, 9, 5, 9, 9, A).box(-1, 4, 9, 1, 10, 9, IL).box(-4, 6, 10, 4, 7, 10, EYE).box(0, 5, 10, 0, 9, 10, EYE).set(1, 7, 10, -1);
      // Fur at the neck, and ice that has been growing there a while.
      for (let y = 10; y <= 13; y++) c.slab(y, 11 - (y - 10), -8, 8, 3, F);
      c.paint((x, y, z, k) => (k !== F ? null : grain(x, y, z) < 24 ? FL : grain(x, y, z) > 74 ? FD : null));
      for (const [x, z, h] of [[-10, -3, 9], [-8, 1, 6], [10, -2, 8], [8, 2, 5], [-6, -7, 7], [5, -8, 10], [0, -8, 6]]) for (let y = 0; y < h; y++) c.box(x - (y < h / 2 ? 1 : 0), 11 + y, z, x + 1, 11 + y, z + (y < h / 2 ? 1 : 0), y > h - 3 ? IL : y % 3 ? I : ID);
      return c;
    }),
    head: part('warden-head', [0, 13.6, 1], (c) => {
      for (let y = 0; y <= 9; y++) c.slab(y, y < 2 ? 5 : 6, -5, y < 2 ? 5 : 6, 2, A);
      mottle(c, A, AL, AD, 8);
      // A visor with nothing behind it but light.
      c.box(-6, 6, 7, 6, 8, 7, AL).box(-1, 1, 7, 1, 8, 8, AL).stamp(5, ['KKKK.KKKK', 'KEEK.KEEK', 'KKEK.KEKK'], { K: INK, E: EYE }).pair(2, 1, 7, 5, 1, 7, INK).pair(2, 0, 7, 5, 0, 7, AD);
      for (const [x, n] of [[-5, 4], [-3, 6], [-1, 5], [1, 7], [3, 5], [5, 3]]) c.box(x, 0 - n, 6, x, 0, 7, F).set(x, -n, 7, -1);
      // The crown grew out of the helm.
      for (const [x, z, h] of [[-6, 2, 7], [-4, 5, 9], [0, 6, 12], [4, 5, 9], [6, 2, 7], [-6, -3, 6], [6, -3, 6], [0, -5, 8]]) for (let y = 0; y < h; y++) c.box(x, 9 + y, z - 1, x + (y < h - 3 ? 1 : 0), 9 + y, z, y > h - 4 ? EYE : y % 3 ? I : ID);
      return c.slab(10, 7, -6, 7, 2, 0xf0b04a).slab(10, 5, -4, 5, 2, AK);
    }),
    arm: part('warden-arm', [8, 10.4, 0], (c) => {
      c.box(-3, -8, -3, 3, 1, 3, A).box(-4, -2, -4, 5, 4, 4, AL).box(-4, -2, -4, 5, -2, 4, AK).box(-2, 5, -2, 4, 6, 2, I).box(0, 7, -1, 2, 9, 1, IL);
      c.box(-4, -15, -4, 4, -9, 4, A).box(-4, -9, -4, 4, -9, 4, 0xf0b04a).box(-3, -18, -3, 3, -16, 4, AK);
      return mottle(c, A, AL, AD, 8);
    }),
    weapon: part('warden-maul', [0, -5.6, 1], (c) => {
      // A gatepost with a glacier on the end.
      for (let y = -10; y <= 24; y++) c.box(-1, y, -1, 1, y, 1, y % 5 === 0 ? 0xf0b04a : 0x6b4229);
      c.box(-6, 22, -10, 6, 34, 10, I).box(-7, 24, -8, 7, 32, 8, I);
      mottle(c, I, IL, ID, 12);
      c.paint((x, y, z, k) => (k !== I ? null : Math.abs(z) > 8 ? IL : (x + y * 2 + z + 90) % 13 === 0 ? EYE : null));
      return c.box(-2, 21, -3, 2, 35, 3, AK).box(-3, 27, -4, 3, 29, 4, 0xf0b04a);
    }),
    legs: both('warden-leg', 3.6, 5, 0, (c) => mottle(c.box(-3, -5, -3, 3, 0, 3, A).box(-4, -9, -4, 4, -5, 5, A).box(-4, -9, 6, 4, -7, 7, AL).box(-4, -5, -4, 4, -4, 5, F), A, AL, AD, 8)),
    cloth: [{ lift: 0.6, rest: 0.12, wag: 0.15, parts: [part('warden-cape', [0, 11.4, -5.4], (c) => { for (let x = -10; x <= 10; x++) c.box(x, -18 - (grain(x, 3, 2) % 5), -1, x, 0, -1, (x + 20) % 5 === 0 ? 0x2c4270 : (x + 20) % 5 === 1 ? 0x5c80b8 : 0x3f6098); return c; })] }],
  };
}
