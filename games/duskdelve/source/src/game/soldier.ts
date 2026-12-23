import { GLOW } from '../engine/voxel';
import { part } from './heroes/gear';
import { assemble, type Rig } from './models';

const RED = 0xd9432f;
const DEEP = 0x9e2a30;
const NAVY = 0x2a3f74;
const TIN = 0xd4dce6;
const BRASS = 0xf0b54a;
const FACE = 0xffdcc0;
const INK = 0x1c1420;

/** Pim's tin soldier: tall hat, painted cheeks, a bayonet, and a key that is always turning. */
export function soldierRig(): Rig {
  return assemble({
    kind: 'biped',
    scale: 0.8,
    fill: 0.06,
    body: part('soldier-body', [0, 2.6, 0], (c) => {
      c.slab(0, 4, -3, 3, 1, NAVY).slab(1, 4, -3, 3, 1, 0xffffff);
      for (let y = 2; y <= 8; y++) c.slab(y, y > 6 ? 5 : 4, -3, 3, 1, RED);
      // White cross-belts, brass buttons, a chip where the paint has gone.
      c.stamp(8, ['w.......w', '.ww...ww.', '...wbw...', '.ww...ww.', 'w...b...w'], { w: 0xfff8ea, b: BRASS });
      c.stamp(8, ['w.......w', '.ww...ww.', '...www...', '.ww...ww.', 'w.......w'], { w: 0xfff8ea }, -1);
      return c.set(3, 3, 3, TIN).set(4, 5, 2, TIN).box(-4, 2, -3, -3, 2, 3, DEEP).box(3, 2, -3, 4, 2, 3, DEEP);
    }),
    head: part('soldier-head', [0, 8.6, 0], (c) => {
      for (let y = -1; y <= 6; y++) c.slab(y, 4, -3, 4, 1, FACE);
      c.stamp(4, ['.kk...kk.', '.kk...kk.', 'r.......r', '.kk.k.kk.', '..kkkkk..'], { k: INK, r: 0xf0705a });
      // Bearskin with a plume and a badge.
      c.slab(6, 4, -4, 4, 1, BRASS);
      for (let y = 7; y <= 14; y++) c.slab(y, y > 13 ? 3 : 4, -4, y > 13 ? 3 : 4, 1, NAVY);
      c.paint((x, y, z, k) => (k === NAVY && (x * 5 + y * 3 + z * 7 + 90) % 11 === 0 ? 0x4a66ac : null));
      c.stamp(11, ['..b..', '.bgb.', 'bgggb', '.bgb.', '..b..'], { b: BRASS, g: 0xffe08a + GLOW });
      return c.box(4, 9, 0, 5, 17, 1, RED).box(4, 16, 0, 5, 18, 1, 0xff8a6a).box(5, 8, 0, 5, 8, 1, BRASS);
    }),
    arm: part('soldier-arm', [3.8, 7.4, 0], (c) => c.slab(1, 2, -2, 2, 1, BRASS).box(-1, -4, -1, 1, 0, 1, RED).box(-1, -5, -1, 1, -5, 1, 0xffffff).box(-1, -6, -1, 1, -6, 1, FACE)),
    weapon: part('soldier-gun', [0, -3.6, 0.6], (c) => {
      for (let y = -5; y <= 8; y++) c.box(0, y, 0, 0, y, 1, y < 1 ? 0x8a5a36 : 0x6c7a8e);
      return c.box(0, -6, -1, 0, -4, 1, 0x6b4229).set(0, 1, 0, BRASS).set(0, 1, 1, BRASS).box(0, 9, 0, 0, 13, 0, 0xf4faff).set(0, 9, 1, BRASS).set(0, 14, 0, 0xffffff + GLOW);
    }),
    legs: [1, -1].map((d) => part('soldier-leg', [1.5 * d, 2.6, 0], (c) => c.box(-1, -2, -1, 1, 0, 1, 0xf4f0e6).box(-1, -4, -1, 1, -3, 2, INK))),
    cloth: [
      {
        lift: 0,
        rest: 0,
        spin: 5,
        parts: [part('soldier-key', [0, 6.2, -2.2], (c) => c.box(0, 0, -3, 0, 0, 0, 0x9a5f28).box(-3, -1, -4, 3, 1, -4, BRASS).pair(2, 0, -4, 2, 0, -4, -1).box(0, 1, -4, 0, 1, -4, -1).box(0, -1, -4, 0, -1, -4, -1))],
      },
    ],
  });
}
