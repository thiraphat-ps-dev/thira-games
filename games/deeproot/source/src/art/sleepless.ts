import { part, type Build } from '../engine/rig';
import { GLOW } from '../engine/voxel';
import { grain, INK, limb, mottle } from './kit';

// The last one. Everything else down here only had bad nights; this is what gave them.

const BONE = 0xa89c90, LIT = 0xcabfb0, DIM = 0x7e7068, DEEP = 0x564a4c;
const NIGHT = 0x2a3058, NIGHT_LIT = 0x4c5a94, NIGHT_DIM = 0x181c38;
const ROSE = 0xff8ab4 + GLOW, ROSE_LIT = 0xffe0ec + GLOW, STAR = 0x9adcff + GLOW;

/** A stag's mask the size of a door, two hands that go where they like, and no body to speak of. */
export function sleepless(): Build {
  return {
    kind: 'flyer', fill: 0.14, scale: 1.7,
    body: part('sleepless', [0, 8, 0], (c) => {
      // The dark it wears: wide at the shoulders, torn at the hem.
      for (let y = -8; y <= 9; y++) c.slab(y, y < 0 ? 6 + ((y + 9) >> 1) : y > 6 ? 9 : 11, -8, y > 6 ? 3 : 5, 3, NIGHT);
      mottle(c, NIGHT, NIGHT_LIT, NIGHT_DIM, 9);
      c.paint((x, y, z, k) => (k === NIGHT && grain(x, y, z) > 95 ? 0xf0fcff + GLOW : null));
      for (let x = -10; x <= 10; x++) c.box(x, 7 - (Math.abs(x) >> 2), 5, x, 9 - (Math.abs(x) >> 2), 6, x % 3 === 0 ? DIM : BONE);
      // The mask: long, pale, cracked down one side.
      [[-6, 3], [-5, 4], [-4, 4], [-3, 5], [-2, 5], [-1, 5], [0, 6], [1, 6], [2, 7], [3, 8], [4, 8], [5, 8], [6, 8], [7, 8], [8, 7], [9, 7], [10, 6], [11, 4]].forEach(([y, w]) => c.slab(y, w, 4, y < 0 ? 12 : y < 3 ? 11 : 10, 2, BONE));
      c.paint((x, y, z, k) => (k !== BONE || z < 4 ? null : grain(x, y >> 1, z) < 12 ? LIT : grain(x, y >> 1, z) > 88 ? DIM : null));
      // Eyes that have been open too long.
      for (const d of [-1, 1]) {
        const b = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, k: number) => c.box(Math.min(x0 * d, x1 * d), y0, z0, Math.max(x0 * d, x1 * d), y1, z1, k);
        b(2, 3, 10, 7, 8, 11, INK); b(3, 4, 11, 6, 7, 12, ROSE); b(4, 5, 12, 5, 6, 13, ROSE_LIT); b(2, 9, 11, 7, 9, 11, DEEP); b(3, 2, 11, 6, 2, 11, 0xb85a84);
        b(4, 0, 11, 4, 1, 11, ROSE); b(1, -3, 12, 2, -2, 13, INK);
      }
      c.box(0, 0, 12, 0, 10, 12, LIT).box(-3, -5, 12, 3, -5, 12, DEEP);
      for (const [x, y] of [[-5, 10], [-6, 9], [-6, 8], [-7, 7], [-6, 6]]) c.box(x, y, 8, x, y, 11, INK);
      // Antlers, with a few stars it never gave back.
      for (const d of [-1, 1]) {
        const bark = (x: number, y: number, z: number) => ((x * d + y * 2 + z + 90) % 5 === 0 ? DIM : (x * d + y + 90) % 7 === 0 ? LIT : BONE);
        const p = (x: number, y: number, z: number) => [x * d, y, z];
        limb(c, p(5, 10, 6), p(12, 17, 3), 2.2, 1.9, bark); limb(c, p(12, 17, 3), p(15, 27, 1), 1.9, 1.4, bark); limb(c, p(15, 27, 1), p(11, 35, 0), 1.4, 0.7, bark);
        limb(c, p(12, 17, 3), p(20, 20, 4), 1.5, 0.8, bark); limb(c, p(15, 26, 1), p(22, 31, 1), 1.4, 0.7, bark); limb(c, p(9, 14, 4), p(7, 22, 5), 1.4, 0.7, bark);
        for (const [x, y, z] of [[20, 16, 4], [22, 27, 1], [11, 31, 1]]) c.box(x * d, y, z, x * d, y + 1, z, 0xf0b04a).box(x * d - 1, y - 3, z - 1, x * d + 1, y - 1, z + 1, STAR).set(x * d, y - 2, z + 2, 0xf0fcff + GLOW);
      }
      return c;
    }),
    arm: part('sleepless-hand', [17, 5, 6], (c) => {
      // Only the hand: a palm with an eye in it and four long fingers.
      c.slab(-2, 5, -4, 4, 2, BONE).slab(-1, 6, -5, 5, 2, BONE).slab(0, 6, -5, 5, 2, BONE).slab(1, 5, -4, 4, 2, BONE).slab(2, 3, -3, 2, 1, DIM);
      for (const x of [-5, -2, 1, 4]) {
        const far = x === -5 || x === 4 ? 0 : 2;
        c.box(x, -1, 5, x + 1, 1, 9 + far, BONE).box(x, -3, 9 + far, x + 1, 0, 11 + far, LIT).box(x, -6, 11 + far, x + 1, -3, 12 + far, BONE).box(x, -8, 12 + far, x, -6, 12 + far, INK);
      }
      c.box(-8, -2, -1, -6, 0, 2, BONE).box(-9, -4, 1, -8, -1, 4, LIT);
      mottle(c, BONE, LIT, DIM, 9);
      c.box(-2, 3, -2, 2, 3, 2, INK).box(-1, 3, -1, 1, 4, 1, ROSE).set(0, 5, 0, ROSE_LIT);
      return c.slab(-1, 4, -8, -5, 2, NIGHT).slab(0, 5, -9, -5, 2, NIGHT).slab(1, 4, -8, -5, 2, NIGHT_LIT);
    }),
    cloth: [{ lift: 0.45, rest: 0.08, wag: 0.4, parts: [part('sleepless-hem', [0, 0.6, -0.6], (c) => {
      for (let x = -9; x <= 9; x++) for (let z = -5; z <= 4; z++) if (Math.abs(x) * 0.5 + Math.abs(z) < 7) c.box(x, -5 - (grain(x >> 1, 2, z >> 1) >> 3), z, x, 0, z, NIGHT);
      mottle(c, NIGHT, NIGHT_LIT, NIGHT_DIM, 9);
      return c.paint((x, y, z, k) => (y < -11 && k !== NIGHT_LIT ? NIGHT_DIM : grain(x, y, z) > 96 ? 0xf0fcff + GLOW : null));
    })] }],
  };
}
