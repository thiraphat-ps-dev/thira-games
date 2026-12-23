import type { Carve } from '../engine/carve';
import { part, type Build } from '../engine/rig';
import { GLOW } from '../engine/voxel';
import { grain, INK, mottle } from './kit';

// What lives under the Great Root, where its last threads drink: pale things that
// never saw a lamp before, and one stair made of root.

type Draw = (c: Carve) => unknown;
const BONE = 0xe8dcc8, BONE_LIT = 0xfff6e6, BONE_DIM = 0xb4a090, BONE_DEEP = 0x7a6a68;
const STAR = 0x9adcff + GLOW, STAR_LIT = 0xf0fcff + GLOW;
const NIGHT = 0x2a3058, NIGHT_LIT = 0x4c5a94, NIGHT_DIM = 0x181c38;

/** A fat pale grub with a drill for a face. Mostly you see where it is about to be. */
export function gnaw(): Build {
  const [G, L, D] = [0xf0c8b4, 0xffe6d4, 0xc48c80];
  return {
    kind: 'beast', fill: 0.12, scale: 0.92,
    body: part('gnaw', [0, 2, 0], (c) => {
      // Four rolls of it, each a little higher than the last.
      [[-13, -9, 6, 7], [-8, -4, 8, 9], [-3, 2, 9, 11], [3, 8, 8, 10]].forEach(([a, b, w, h], n) => {
        for (let y = 0; y <= h; y++) c.slab(y, y === 0 || y === h ? w - 2 : y === h - 1 ? w - 1 : w, a, b, 1, n % 2 ? G : L);
        c.box(-w + 1, 1, b, w - 1, h - 1, b, D);
      });
      mottle(c, G, L, D, 8);
      // Plates down the back and a glow in the gaps.
      for (const [z, y] of [[-11, 8], [-6, 10], [0, 12], [6, 11]]) c.box(-4, y, z - 1, 4, y, z + 1, NIGHT).box(-3, y + 1, z - 1, 3, y + 1, z, NIGHT_LIT).box(-1, y + 2, z - 1, 1, y + 3, z - 1, NIGHT_LIT);
      for (const z of [-9, -4, 2]) c.pair(8, 4, z + 1, 9, 6, z + 1, STAR);
      // The drill: rings of teeth getting smaller.
      for (let k = 0; k <= 8; k++) { const w = Math.max(0, 6 - Math.round(k * 0.75)); c.box(-w, 5 - w, 9 + k, w, 5 + w, 9 + k, k % 2 ? NIGHT_LIT : NIGHT); if (w > 1) c.pair(w, 5 - w, 9 + k, w, 5 - w, 9 + k, -1).pair(w, 5 + w, 9 + k, w, 5 + w, 9 + k, -1); }
      c.box(0, 5, 18, 0, 5, 19, STAR_LIT);
      return c.pair(5, 8, 9, 6, 9, 9, INK).pair(6, 9, 9, 6, 9, 10, 0xffffff);
    }),
    legs: [-1, 1].flatMap((d) => [-4, 0, 3.4].map((z) => part(`gnaw-leg${d}`, [5 * d, 1.6, z], (c) => c.box(Math.min(0, 4 * d), 0, -1, Math.max(0, 4 * d), 1, 0, D).box(Math.min(3 * d, 4 * d), -3, -1, Math.max(3 * d, 4 * d), 0, 0, NIGHT)))),
  };
}

/** A cloak with a lantern in it, and the lantern is looking at you. */
export function shade(): Build {
  return {
    kind: 'flyer', fill: 0.16, scale: 0.92,
    body: part('shade', [0, 0, 0], (c) => {
      for (let y = -6; y <= 10; y++) c.slab(y, y < 0 ? 5 + ((y + 7) >> 2) : y > 7 ? 5 : 7, -5, y > 7 ? 3 : 4, 3, NIGHT);
      mottle(c, NIGHT, NIGHT_LIT, NIGHT_DIM, 9);
      // Collar of bone fingers round an open hood.
      c.box(-5, 0, 4, 5, 8, 5, NIGHT_DIM).box(-4, 1, 5, 4, 7, 6, -1).box(-4, 1, 3, 4, 7, 3, 0x0c0e20);
      for (const x of [-6, -3, 3, 6]) c.box(x, 8, 4, x, 12 + (Math.abs(x) === 3 ? 2 : 0), 4, BONE).set(x, 13 + (Math.abs(x) === 3 ? 2 : 0), 3, BONE_LIT);
      // The one bright eye, with a slit, and rays scratched round it.
      c.box(-2, 2, 4, 2, 6, 5, STAR).box(-1, 3, 6, 1, 5, 6, STAR_LIT).box(0, 2, 7, 0, 6, 7, INK).pair(4, 4, 5, 4, 4, 5, STAR);
      c.pair(7, 7, -3, 9, 10, 2, NIGHT_LIT).pair(8, 11, -2, 9, 13, 0, BONE).pair(9, 14, -1, 9, 15, -1, BONE_LIT);
      return c.box(-1, -3, 6, 1, -1, 7, 0xf0b04a);
    }),
    arm: part('shade-arm', [5.6, -0.4, 0.6], (c) => c.box(-1, -1, -2, 3, 2, 2, NIGHT).box(3, -2, -2, 4, 3, 3, NIGHT_LIT).box(5, 0, -1, 7, 0, -1, BONE).box(5, 0, 1, 8, 0, 1, BONE).box(5, 1, 3, 7, 1, 3, BONE)),
    cloth: [{ lift: 0.5, rest: 0.1, wag: 0.5, parts: [part('shade-t1', [0, -4.2, -0.3], (c) => { for (let y = 0; y > -8; y--) c.slab(y, 6 + (y >> 1), -4 - (y >> 2), 3 + (y >> 2), 2, y < -5 ? NIGHT_DIM : NIGHT); return mottle(c, NIGHT, NIGHT_LIT, NIGHT_DIM, 12); })] }],
  };
}

/** Pale root that stood up. It has been holding the ceiling and would like to put it down. */
export function thorn(): Build {
  const bark = (c: Carve) => c.paint((x, y, z, k) => (k !== BONE ? null : (x * 5 + z * 7 + (y >> 2) + 90) % 7 === 0 ? BONE_DIM : (x * 3 + z * 5 + 90) % 9 === 0 ? BONE_LIT : grain(x, y >> 1, z) < 4 ? BONE_DEEP : null));
  return {
    kind: 'biped', fill: 0.06, scale: 1.12,
    body: part('thorn', [0, 10 / 3, 0], (c) => {
      for (let y = -3; y <= 11; y++) c.slab(y, y < 0 ? 5 : y < 4 ? 4 : y < 9 ? 7 : 6, y < 4 ? -3 : -4, y < 4 ? 3 : 4, 2, BONE);
      // A cage of ribs with a star caught in it.
      c.box(-4, 3, 2, 4, 8, 6, -1).box(-2, 4, 0, 2, 8, 3, STAR).box(-1, 5, 4, 1, 7, 4, STAR_LIT);
      for (const x of [-5, -2, 2, 5]) c.box(x, 2, 5, x, 9, 5, BONE).set(x, 5, 6, BONE_LIT);
      bark(c);
      // Thorns over the shoulders, moss that glows underneath.
      for (const [x, y, z, h] of [[7, 10, 0, 5], [5, 11, -3, 6], [8, 8, 2, 3]]) for (let k = 0; k < h; k++) c.pair(x + (k >> 1), y + k, z, x + (k >> 1) + (k < 2 ? 1 : 0), y + k, z, k > h - 2 ? BONE_LIT : BONE_DEEP);
      c.pair(3, 1, 4, 5, 2, 4, 0x2fa8a0).pair(4, 0, 4, 4, 0, 4, 0x74e6d0 + GLOW);
      return c.box(-5, 11, -4, 5, 12, 4, BONE_DIM);
    }),
    head: part('thorn-head', [0, 11, 0.4], (c) => {
      for (let y = 0; y <= 9; y++) c.slab(y, y < 2 ? 4 : 5, -4, y < 2 ? 3 : 4, 2, BONE);
      bark(c);
      c.box(-4, 4, 5, 4, 5, 5, BONE_DEEP).pair(1, 4, 6, 3, 5, 6, STAR).pair(2, 5, 7, 2, 5, 7, STAR_LIT).box(-2, 1, 5, 2, 1, 5, INK).set(-1, 2, 5, INK).set(1, 2, 5, INK);
      // Antlers, because the root had some to spare.
      for (let k = 0; k <= 9; k++) c.pair(3 + (k >> 1), 9 + k, -1, 4 + (k >> 1), 9 + k, 0, k > 6 ? BONE_LIT : BONE_DIM);
      return c.pair(8, 13, -1, 9, 14, -1, BONE_DIM).pair(9, 15, -1, 9, 16, -1, BONE_LIT).pair(3, 14, 0, 3, 16, 0, BONE_LIT);
    }),
    arm: part('thorn-arm', [5.4, 9, 0], (c) => {
      c.box(-1, -9, -2, 3, 1, 2, BONE).box(-2, -15, -3, 4, -9, 3, BONE);
      bark(c);
      for (const [x, y, z] of [[5, -11, 0], [5, -14, 2], [1, -12, 4], [1, -15, 4], [3, -4, 3]]) c.box(x, y, z, x, y + 1, z, BONE_LIT);
      return c.pair(1, -16, -2, 2, -16, 2, BONE_DEEP);
    }),
    legs: [1, -1].map((d) => part('thorn-leg', [2 * d, 3.2, 0], (c) => bark(c.box(-2, -6, -2, 2, 0, 2, BONE).box(-3, -7, -2, 3, -5, 4, BONE)))),
  };
}

// ------------------------------------------------------------- what stands there

/** The end of the Great Root: it hangs down out of the dark and drinks. Rungs are cut in it. */
const taproot: Draw = (c) => {
  for (let y = 0; y <= 44; y++) {
    const w = y < 3 ? 8 : y < 6 ? 6 : 5 + (y > 30 ? (y - 30) >> 2 : 0);
    c.slab(y, w, -w, w, 3, 0x9a6c48);
  }
  c.paint((x, y, z) => { const n = (x * 5 + z * 7 + (y >> 2) + 900) % 7; return n === 0 ? 0x6b4632 : n === 3 ? 0xc89060 : null; });
  for (const [dx, dz, n] of [[1, 0, 12], [-1, 1, 10], [0, -1, 11], [-1, -1, 9], [1, 1, 10]]) for (let k = 6; k <= n; k++) c.box(dx * k - 1, 0, dz * k - 1, dx * k + 1, Math.max(0, 7 - (k - 5)), dz * k + 1, 0x85583a);
  // Sap runs down it, green as the leaves it feeds.
  for (let y = 1; y <= 44; y++) { const a = Math.round(Math.sin(y * 0.35) * 2); c.set(a - 1, y, 6 + (y > 30 ? (y - 30) >> 2 : y < 6 ? 6 - y : 0), 0xa9f060 + GLOW).set(6 + (y > 30 ? (y - 30) >> 2 : y < 6 ? 6 - y : 0), y, a + 1, 0xa9f060 + GLOW); }
  for (let y = 5; y <= 40; y += 5) c.box(2, y, 6 + (y > 30 ? (y - 30) >> 2 : 0), 5, y + 1, 7 + (y > 30 ? (y - 30) >> 2 : 0), 0xe0b47c);
};
const moonbell: Draw = (c) => {
  for (const [x, z, h] of [[-3, -1, 11], [3, 2, 8], [1, -4, 14]]) {
    for (let y = 0; y <= h; y++) c.set(x, y, z, 0x3a6c78);
    c.box(x - 2, 1, z, x - 1, 3, z, 0x4f8f94).box(x + 1, 2, z, x + 2, 4, z, 0x4f8f94);
    // Heads hang down and hold a little light each.
    c.box(x + 1, h, z, x + 2, h, z, 0x3a6c78).box(x + 1, h - 4, z - 1, x + 3, h - 1, z + 1, 0x6ca8f0 + GLOW).box(x, h - 4, z - 2, x + 4, h - 4, z + 2, 0xb8e4ff + GLOW).set(x + 2, h - 5, z, STAR_LIT);
  }
};
export const BELOW: Record<number, Draw> = { 70: taproot, 71: moonbell };
