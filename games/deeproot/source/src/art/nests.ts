import type { Carve } from '../engine/carve';
import { GLOW } from '../engine/voxel';
import { grain, INK, limb, shift } from './kit';

// Where the creatures come from: one home for each country, all of them about a tile across.

type Draw = (c: Carve) => unknown;
type Ink = (x: number, y: number, z: number) => number;
const speck = (base: number, by = 22): Ink => (x, y, z) => { const g = grain(x, y, z); return g < 13 ? shift(base, by) : g > 84 ? shift(base, -by) : base; };
/** A rounded lump, sitting where it is told. */
const lump = (c: Carve, x: number, y: number, z: number, w: number, h: number, d: number, ink: Ink) => {
  for (let a = -w; a <= w; a++) for (let b = -h; b <= h; b++) for (let e = -d; e <= d; e++) if (y + b >= 0 && (a / (w + 0.4)) ** 2 + (b / (h + 0.4)) ** 2 + (e / (d + 0.4)) ** 2 <= 1) c.set(x + a, y + b, z + e, ink(a, b, e));
};
/** A round heap that narrows as it goes up. */
const heap = (c: Carve, r0: number, r1: number, h: number, ink: Ink, bow = 1) => {
  for (let y = 0; y < h; y++) {
    const r = r1 + (r0 - r1) * (1 - y / h) ** bow;
    for (let x = -12; x <= 12; x++) for (let z = -12; z <= 12; z++) if (Math.hypot(x, z) + (grain(x >> 1, y >> 1, z >> 1) % 4) * 0.22 <= r) c.set(x, y, z, ink(x, y, z));
  }
};
/** A six-sided point, lit along the edge that faces you. */
const spike = (c: Carve, a: number[], b: number[], r: number, dark: number, mid: number, tip: number) => {
  limb(c, a, b, r, 0.5, (x, y, z) => (y > b[1] - 3 ? tip : (x + z) & 1 ? mid : dark));
};

export const NESTS: Draw[] = [
  // A clutch of jelly eggs, each with somebody small asleep in it.
  (c) => {
    for (let x = -11; x <= 11; x++) for (let z = -11; z <= 11; z++) if (Math.hypot(x, z) + (grain(x >> 1, 0, z >> 1) % 5) * 0.5 < 11) c.set(x, 0, z, grain(x, 0, z) < 20 ? 0x5cba52 : 0x2c7048);
    for (const [x, z, r, h] of [[-5, -3, 5, 7], [4, -5, 5, 6], [5, 3, 4, 5], [-4, 5, 4, 5], [0, 0, 5, 9], [9, -1, 2, 3], [-9, 2, 2, 3]]) {
      lump(c, x, h - 1, z, r, h - 1, r, (a, b, e) => (b > h * 0.45 && a <= 0 ? 0xdcffb0 : a + e > r * 0.9 ? 0x6fd058 : speck(0x5cba52)(a, b, e)));
      if (r > 3) c.paint((X, Y, Z, k) => (Math.hypot(X - x - 1, (Y - h + 1) * 0.8, Z - z - r + 1) < r * 0.5 ? 0x246044 : k === -2 ? null : null)).set(x, h, z + r, 0xffd24a + GLOW).set(x + 2, h, z + r, 0xffd24a + GLOW);
    }
  },
  // Sticks leaned together over a hole, and two of them looking out.
  (c) => {
    heap(c, 10, 7, 4, speck(0x5a4030));
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2;
      const top = 19 + (grain(k, 1, 1) % 7);
      limb(c, [Math.round(Math.sin(a) * 9), 1, Math.round(Math.cos(a) * 9)], [Math.round(-Math.sin(a) * 2), top, Math.round(-Math.cos(a) * 2)], 1.2, 0.6, speck(k % 3 ? 0x8a6a4a : 0xb08c62));
    }
    c.box(-3, 1, 5, 3, 8, 10, -1).box(-3, 1, 4, 3, 8, 5, INK).box(-4, 9, 7, 4, 10, 8, 0x5f4632);
    c.box(-2, 5, 6, -1, 6, 6, 0xffd24a + GLOW).box(1, 5, 6, 2, 6, 6, 0xffd24a + GLOW);
    for (const [x, y, z, h] of [[-7, 9, 4, 6], [6, 11, 3, 7], [4, 15, 3, 4]]) c.box(x, y - h, z + 1, x + 2, y, z + 1, 0xa83c34).box(x, y - h, z + 1, x, y - h, z + 1, -1).box(x, y, z + 1, x + 2, y, z + 1, 0x7a2a28);
    c.box(-2, 23, -1, -1, 27, -1, 0xefe4c8).box(1, 23, -1, 2, 29, -1, 0xefe4c8).box(3, 26, -1, 4, 26, -1, 0xbfae8a);
  },
  // One old cap with sacs hanging under it.
  (c) => {
    heap(c, 6, 3, 13, (x, y, z) => ((x + z + 40) % 4 ? speck(0xd8e4d0)(x, y, z) : 0xa4bcae), 1.6);
    for (let y = 12; y <= 21; y++) { const r = Math.sqrt(Math.max(0, 1 - ((y - 12) / 10) ** 2)) * 11.5; for (let x = -12; x <= 12; x++) for (let z = -12; z <= 12; z++) if (Math.hypot(x, z) <= r) c.set(x, y, z, y === 12 ? 0x1c5a5a : speck(0x2f8c88)(x, y, z)); }
    for (const [x, y, z, r] of [[-5, 19, 5, 2], [4, 20, 4, 2], [8, 16, 1, 1], [-9, 16, -1, 1], [0, 17, 9, 1], [0, 21, -2, 2]]) lump(c, x, y, z, r, 1, r, () => 0xb8fff0);
    for (const [x, z, y, r] of [[-7, 5, 7, 3], [6, 6, 6, 3], [8, -4, 8, 2], [-8, -4, 8, 2]]) { c.box(x, y + r, z, x, 12, z, 0x1c5a5a); lump(c, x, y, z, r, r + 1, r, (a, b) => (b < 0 ? 0x40f0e0 + GLOW : a < 0 ? 0x54c8c0 : 0x2f9c98)); }
  },
  // Sand, spit and a great deal of rolling.
  (c) => {
    heap(c, 11.5, 3, 17, (x, y, z) => ((y + (grain(x >> 2, 0, z >> 2) % 3)) % 5 === 0 ? 0xb8904c : speck(0xe0c07c, 16)(x, y, z)), 0.75);
    for (const [x, y, z, r] of [[0, 5, 10, 3], [-7, 9, 4, 2], [6, 11, 3, 2], [9, 4, 3, 2]]) lump(c, x, y, z, r, r, 3, (a, b) => (b > r - 1 ? 0x8a6432 : 0x3a2618));
    c.set(-1, 5, 7, 0xff9a3c + GLOW).set(1, 5, 7, 0xff9a3c + GLOW);
    lump(c, -8, 3, 9, 3, 3, 3, speck(0x7a5230)); lump(c, 9, 2, 9, 2, 2, 2, speck(0x8f6438));
    for (const s of [-1, 1]) limb(c, [s * 2, 16, 0], [s * 6, 23, 1], 1.3, 0.5, (x, y) => (y > 20 ? 0x6fd8c8 : 0x2f7c88));
  },
  // A round house of ice blocks with the cold coming out of the door.
  (c) => {
    lump(c, 0, 0, 0, 11, 14, 11, (x, y, z) => (y % 4 === 0 || (Math.round(Math.atan2(x, z) * 5) + (y >> 2)) % 4 === 0 ? 0x86b4dc : speck(0xd4ecfc, 14)(x, y, z)));
    c.box(-4, 0, 7, 4, 8, 12, -1);
    for (let y = 0; y <= 9; y++) c.pair(4, y, 8, 5, y, 13, 0xb4d8f4);
    c.box(-5, 8, 8, 5, 10, 13, 0xe8f6ff).box(-3, 0, 6, 3, 7, 7, 0x223358).box(-2, 4, 7, -1, 5, 7, 0x8cf4ff + GLOW).box(1, 4, 7, 2, 5, 7, 0x8cf4ff + GLOW);
    for (const [x, n] of [[-5, 4], [-3, 2], [3, 3], [5, 5]]) c.box(x, 8 - n, 13, x, 8, 13, 0xf4fcff);
    for (const [a, b] of [[[-4, 11, -2], [-9, 21, -3]], [[2, 13, -3], [3, 25, -5]], [[6, 9, 0], [12, 17, 0]]]) spike(c, a, b, 2, 0x68aee0, 0xa8dcff, 0xf4fcff);
  },
  // Crystal grown into a comb, and every cell lived in.
  (c) => {
    heap(c, 9, 7, 3, speck(0x4b3676));
    for (const [x, z, h, w] of [[0, -2, 24, 4], [-7, 0, 16, 3], [7, -1, 18, 3], [-3, 6, 12, 3], [4, 6, 9, 3], [-6, -7, 13, 3], [6, -7, 11, 3]]) {
      for (let y = 1; y <= h; y++) { const r = y > h - 4 ? w - (y - h + 4) : w; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.abs(a) + Math.abs(b) * 0.6 <= r) c.set(x + a, y, z + b, y > h - 2 ? 0xf4d8ff : a < 0 ? speck(0x8450d0)(a, y, b) : speck(0x6238a8)(a, y, b)); }
      for (let y = 3; y < h - 4; y += 4) c.paint((X, Y, Z, k) => (Math.abs(X - x) <= 1 && (Y === y || Y === y + 1) && Z >= z + w - 2 && k !== 0xf4d8ff ? 0xf080f0 + GLOW : null));
    }
  },
  // A chimney for the fire underneath.
  (c) => {
    heap(c, 11.5, 5, 16, (x, y, z) => (Math.abs(Math.sin(Math.atan2(x, z) * 2.5 + y * 0.28)) < 0.16 && y < 14 ? 0xff7a24 + GLOW : speck(0x4a3a44, 14)(x, y, z)), 0.8);
    c.paint((x, y, z) => (y > 11 && Math.hypot(x, z) < 3.6 ? -1 : null));
    for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (Math.hypot(x, z) < 3.7) c.box(x, 10, z, x, 11, z, (x + z) % 3 ? 0xffb040 + GLOW : 0xff6a1c + GLOW);
    for (const [a, b] of [[[-9, 1, 6], [-13, 9, 8]], [[9, 1, 4], [14, 11, 5]], [[3, 1, 10], [4, 7, 13]], [[-6, 1, -9], [-9, 10, -11]]]) spike(c, a, b, 2, 0x2c2230, 0x4a3a44, 0xd83014);
  },
  // A mouth in the floor, with teeth all the way round.
  (c) => {
    for (let x = -12; x <= 12; x++) for (let z = -12; z <= 12; z++) {
      const r = Math.hypot(x, z);
      if (r > 11.6) continue;
      const h = r > 6 ? Math.round(6 - Math.abs(r - 8.6) * 1.7) : 0;
      for (let y = 0; y <= h; y++) c.set(x, y, z, r < 6 ? 0x5a1c30 : r < 7.6 ? 0xc8606c : speck(0xe0a898, 16)(x, y, z));
      if (r < 3) c.set(x, 0, z, INK);
    }
    // The teeth lean out, so the camera can look down the throat.
    for (let k = 0; k < 8; k++) {
      const a = ((k + 0.5) / 8) * Math.PI * 2;
      const far = Math.cos(a) < 0;
      limb(c, [Math.round(Math.sin(a) * 8), 4, Math.round(Math.cos(a) * 8)], [Math.round(Math.sin(a) * 10), far ? 15 : 9, Math.round(Math.cos(a) * 10)], 1.6, 0.4, (_, y) => (y > (far ? 11 : 6) ? 0xfff6e0 : 0xc8ac80));
    }
    lump(c, 0, 1, 2, 2, 1, 4, speck(0xd9435a));
  },
  // A standing stone, broken down the middle, with night in the crack.
  (c) => {
    heap(c, 10, 8, 3, speck(0x2c3664));
    for (let y = 2; y <= 27; y++) {
      const w = 7 - (y >> 3), gap = 1 + Math.round(Math.abs(Math.sin(y * 0.45)) * 1.6);
      for (let x = -w; x <= w; x++) for (let z = -4; z <= 4; z++) {
        if (y > 24 + (x < 0 ? -4 : 2) - (Math.abs(x) >> 1)) continue;
        c.set(x, y, z, Math.abs(x) < gap ? (z > 2 ? -1 : (grain(x, y, z) < 18 ? 0xffffff : 0x4c70d8) + GLOW) : Math.abs(x) === gap && z > 2 ? 0xa0c8ff : speck(0x3a4678, 14)(x, y, z));
      }
    }
    for (const [x, y] of [[-5, 8], [-4, 14], [5, 10], [4, 17]]) c.box(x, y, 4, x, y + 2, 4, 0xa0c8ff + GLOW).set(x + Math.sign(x) * -1, y + 1, 4, 0xa0c8ff + GLOW);
    lump(c, -9, 2, 6, 2, 2, 2, speck(0x3a4678)); lump(c, 9, 2, 4, 3, 2, 2, speck(0x3a4678));
  },
];
