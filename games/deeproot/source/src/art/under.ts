import type { Carve } from '../engine/carve';
import { GLOW } from '../engine/voxel';
import { grain, INK, limb, rock, shift } from './kit';

// What the rock was keeping: stones with a light inside, and the bones of things that dug here first.

type Draw = (c: Carve) => unknown;
const [B, L, D] = [0xc4b48c, 0xe6dab4, 0x86704e];
const bone = (x: number, y: number, z: number) => { const g = grain(x, y, z); return g < 16 ? L : g > 82 ? D : B; };

// ------------------------------------------------------------------ geodes

/** One for each country: rind, two bands of agate, then the crystals from root to tip. */
export const GEODE: number[][] = [
  [0x8a5a3c, 0xffe0a0, 0xc87830, 0xd88a20, 0xffc040, 0xfff0b0],
  [0x6c7088, 0xf4f0f8, 0x8a90a8, 0x9aa4c8, 0xd4def8, 0xffffff],
  [0x2c5a60, 0xc8f8e0, 0x2f8c78, 0x1f9c80, 0x54e8b8, 0xd0fff0],
  [0xa87a48, 0xffe4b8, 0xd86838, 0xd04a28, 0xff9050, 0xffe0a0],
  [0x5e78aa, 0xf4faff, 0x68aee0, 0x3a8ce0, 0x80d8ff, 0xf0fcff],
  [0x4b3676, 0xf4d8ff, 0x8450d0, 0xb03cc8, 0xf080f0, 0xffe0ff],
  [0x3e313d, 0xffb060, 0x8c2c1c, 0xd83014, 0xff7a24, 0xffe080],
  [0x8c7c84, 0xf0fcff, 0x3a4678, 0x4c70d8, 0xa0c8ff, 0xffffff],
];
const geode = (k: number): Draw => (c) => {
  const [rind, pale, band, root, mid, tip] = GEODE[k];
  const dark = shift(root, -70);
  for (let x = -10; x <= 10; x++) for (let y = 0; y <= 20; y++) for (let z = -10; z <= 10; z++) {
    const r = Math.hypot(x, (y - 9) * 1.05, z) + (grain(x >> 1, y >> 1, z >> 1) % 5) * 0.16;
    // Split across, and turned so the open side looks at you.
    const cut = (x + z) * 0.55 + (y - 9) * 0.62;
    if (r > 10 || cut > 0.6) continue;
    if (r > 8.2) c.set(x, y, z, grain(x, y, z) < 16 ? shift(rind, 24) : grain(x, y, z) > 80 ? shift(rind, -24) : rind);
    else if (r > 7.4) c.set(x, y, z, pale);
    else if (r > 6.6) c.set(x, y, z, band);
    else if (cut < -4) c.set(x, y, z, grain(x, y, z) < 30 ? root : dark);
  }
  // Six-sided points growing out of the back of it, each lit only at the end.
  const shard = (x: number, y: number, z: number, h: number, w: number, lx: number, ly: number, lz: number) => {
    for (let q = 0; q < h; q++) {
      const s = q > h - 3 ? w - 1 : w;
      const [X, Y, Z] = [x + q * lx, y + q * ly, z + q * lz].map(Math.round);
      for (let a = -s; a <= s; a++) for (let b = -s; b <= s; b++) for (let e = -s; e <= s; e++) if (Math.abs(a) + Math.abs(b) + Math.abs(e) <= s * 1.6) c.set(X + a, Y + b, Z + e, q > h - 3 ? tip + GLOW : a > e ? mid : a < e ? root : pale);
    }
  };
  shard(-3, 7, -3, 11 + (k % 3), 2, 0.42, 0.7, 0.42);
  shard(1, 5, -5, 9, 1, 0.6, 0.35, 0.62);
  shard(-5, 5, 1, 9 + (k % 2), 1, 0.62, 0.4, 0.55);
  shard(-1, 3, -1, 7, 1, 0.7, 0.1, 0.66);
  shard(-2, 11, -6, 6, 1, 0.3, 0.7, 0.5);
  shard(-7, 10, -1, 6, 1, 0.5, 0.75, 0.3);
};

// ------------------------------------------------------------------ bones

const stick = (c: Carve, a: number[], b: number[], ra = 1, rb = ra) => limb(c, a, b, ra, rb, bone);
const chain = (c: Carve, pts: number[][], ra = 1, rb = ra) => pts.slice(1).forEach((p, i) => stick(c, pts[i], p, ra + ((rb - ra) * i) / (pts.length - 1), ra + ((rb - ra) * (i + 1)) / (pts.length - 1)));
/** Knobs along a line of spine. */
const knobs = (c: Carve, a: number[], b: number[], n: number, h: number) => {
  for (let i = 0; i <= n; i++) {
    const [x, y, z] = [0, 1, 2].map((k) => Math.round(a[k] + ((b[k] - a[k]) * i) / n));
    c.box(x, y, z, x, y + h, z, i % 2 ? L : B);
  }
};
/** One pair of ribs, hung from the spine and curling in at the bottom. */
const ribs = (c: Carve, x: number, y: number, w: number, h: number) => {
  for (const s of [1, -1]) for (let q = 0; q <= 14; q++) {
    const a = (q / 14) * 2.7;
    c.box(x, Math.round(y - h / 2 + (Math.cos(a) * h) / 2), Math.round(Math.sin(a) * w * s), x + 1, Math.round(y - h / 2 + (Math.cos(a) * h) / 2), Math.round(Math.sin(a) * w * s), q > 11 ? D : B);
  }
};
const leg = (c: Carve, x: number, z: number, y: number, bend: number, foot = 2) => {
  const k = Math.round(y * 0.52);
  chain(c, [[x, y, z], [x + bend, k, z + Math.sign(z)], [x, 4, z + Math.sign(z)]], 1.3, 1);
  c.box(x - 1, 3, z + Math.sign(z) - 1, x + foot, 4, z + Math.sign(z) + 1, B);
};

// Skulls look along +x. `o` is where the back of the jaw sits.
const skulls: ((c: Carve, o: number[]) => void)[] = [
  // Broad and blunt, with two great digging teeth.
  (c, [x, y, z]) => {
    c.box(x, y, z - 4, x + 5, y + 6, z + 4, B).box(x + 1, y + 7, z - 3, x + 4, y + 7, z + 3, L).box(x + 6, y, z - 3, x + 9, y + 4, z + 3, B).box(x + 6, y + 5, z - 2, x + 8, y + 5, z + 2, L).box(x + 10, y + 1, z - 2, x + 10, y + 3, z + 2, INK);
    c.box(x + 9, y - 3, z - 2, x + 10, y, z - 1, L).box(x + 9, y - 3, z + 1, x + 10, y, z + 2, L).box(x + 1, y - 3, z - 3, x + 7, y - 2, z + 3, D);
    for (const s of [-4, 4]) c.box(x + 3, y + 2, z + s, x + 5, y + 4, z + s, INK).box(x, y + 1, z + s, x + 1, y + 2, z + s, D);
  },
  // Small, long and gentle.
  (c, [x, y, z]) => {
    c.box(x, y, z - 2, x + 3, y + 4, z + 2, B).box(x + 1, y + 5, z - 1, x + 3, y + 5, z + 1, L).box(x + 4, y, z - 2, x + 9, y + 2, z + 2, B).box(x + 4, y + 3, z - 1, x + 7, y + 3, z + 1, L).box(x + 1, y - 2, z - 1, x + 8, y - 2, z + 1, D);
    for (const s of [-2, 2]) c.box(x + 2, y + 2, z + s, x + 3, y + 3, z + s, INK).set(x + 8, y + 2, z + s, INK).set(x + 5, y - 1, z + s, L).set(x + 7, y - 1, z + s, L);
  },
  // All beak in front and all crest behind.
  (c, [x, y, z]) => {
    c.box(x, y, z - 2, x + 5, y + 5, z + 2, B);
    for (let q = 0; q <= 12; q++) c.box(x + 6 + q, y + 1 - (q >> 2), z - (q < 7 ? 1 : 0), x + 6 + q, y + 3 - (q >> 2), z + (q < 7 ? 1 : 0), q > 9 ? 0xd8903c : B).set(x + 5 + q, y - 2 - (q >> 2), z, D);
    for (let q = 0; q <= 11; q++) c.box(x - q, y + 4 + (q >> 1), z, x - q + 1, y + 6 + (q >> 1), z, q > 8 ? 0xd8903c : q % 3 ? B : L);
    for (const s of [-2, 2]) c.box(x + 2, y + 2, z + s, x + 4, y + 4, z + s, INK);
  },
  // A shield of bone, and three good reasons to leave it alone.
  (c, [x, y, z]) => {
    for (let a = -8; a <= 8; a++) for (let b = -3; b <= 11; b++) {
      const r = Math.hypot(a, (b - 3) * 0.95);
      if (r > 8.4) continue;
      c.box(x - 1 - (b >> 2), y + b, z + a, x - (b >> 2), y + b, z + a, r > 7 ? L : (Math.abs(a) === 4 || Math.abs(a) === 5) && b > 4 && b < 8 ? INK : grain(a, b, 3) < 20 ? D : B);
    }
    c.box(x + 1, y - 1, z - 3, x + 7, y + 4, z + 3, B).box(x + 8, y - 2, z - 2, x + 11, y + 2, z + 2, B).box(x + 12, y - 3, z - 1, x + 13, y + 1, z + 1, D).box(x + 2, y - 4, z - 2, x + 9, y - 3, z + 2, D);
    for (const s of [-1, 1]) {
      c.box(x + 5, y + 2, z + s * 3, x + 6, y + 3, z + s * 3, INK);
      chain(c, [[x + 4, y + 5, z + s * 3], [x + 9, y + 10, z + s * 5], [x + 15, y + 12, z + s * 5]], 1.4, 0.4);
    }
    chain(c, [[x + 10, y + 3, z], [x + 13, y + 7, z]], 1, 0.4);
  },
];

const plinth = (c: Carve, w: number, d: number) => {
  c.box(-w, 0, -d, w, 1, d, 0x6b3f28).box(-w + 1, 2, -d + 1, w - 1, 2, d - 1, 0x9a6238).paint((x, y, z, k) => (k === 0x9a6238 && (x + 60) % 7 === 0 ? 0x6b3f28 : k === 0x9a6238 && grain(x, 1, z) < 12 ? 0xc08a50 : null));
  c.box(-4, 0, d + 1, 4, 1, d + 1, 0xf0b04a).box(-3, 1, d + 1, 3, 1, d + 1, 0xffe09a);
  rock(c, -w + 3, 2, 3, 2, 2, 0x8e93aa, 0xb4b8c8, 0x5c6078, 3);
};
const rod = (c: Carve, x: number, y: number) => c.box(x, 3, 0, x, y, 0, 0xb87c34);

const beasts: Draw[] = [
  // The digger: low, wide, and mostly hands.
  (c) => {
    plinth(c, 17, 8);
    rod(c, -6, 14); rod(c, 5, 16);
    chain(c, [[-19, 6, 0], [-13, 11, 0], [-6, 15, 0], [3, 17, 0], [9, 16, 0]], 0.9, 1.6);
    knobs(c, [-11, 13, 0], [7, 18, 0], 8, 2);
    [[-7, 5, 8], [-4, 6, 10], [-1, 7, 11], [2, 7, 11], [5, 6, 9]].forEach(([x, w, h]) => ribs(c, x, 16 + (x >> 2), w, h));
    for (const s of [-1, 1]) {
      leg(c, -11, 5 * s, 11, -2);
      chain(c, [[8, 15, 4 * s], [11, 9, 8 * s], [13, 5, 7 * s]], 1.8, 1.5);
      for (const q of [-2, 0, 2]) chain(c, [[13, 5, 7 * s + q], [17, 4, 7 * s + q], [19, 3, 7 * s + q]], 0.9, 0.4);
    }
    skulls[0](c, [10, 15, 0]);
  },
  // The longneck: it could look over any wall down here.
  (c) => {
    plinth(c, 15, 7);
    rod(c, -5, 16); rod(c, 6, 17);
    chain(c, [[-23, 6, 0], [-18, 9, 0], [-12, 15, 0], [-5, 18, 0], [4, 18, 0], [9, 22, 0], [12, 29, 0], [13, 36, 0]], 0.5, 1.4);
    knobs(c, [-11, 17, 0], [5, 19, 0], 7, 2);
    knobs(c, [10, 24, 0], [12, 35, 0], 5, 0);
    [[-7, 4, 8], [-4, 5, 10], [-1, 6, 11], [2, 5, 10], [5, 4, 8]].forEach(([x, w, h]) => ribs(c, x, 18, w, h));
    for (const s of [-1, 1]) leg(c, -9, 4 * s, 16, 2), leg(c, 6, 4 * s, 16, -2);
    skulls[1](c, [12, 37, 0]);
  },
  // The sailwing, hung as if it had just let go of the ceiling.
  (c) => {
    plinth(c, 11, 7);
    c.box(0, 3, -2, 0, 20, -2, 0xb87c34);
    chain(c, [[0, 12, 0], [0, 18, 0], [0, 25, 1], [-1, 31, 2]], 1.1, 1.4);
    for (const [y, w] of [[23, 5], [20, 5], [17, 4], [14, 3]]) for (const s of [-1, 1]) for (let q = 0; q <= 10; q++) {
      const a = (q / 10) * 2.6;
      c.box(Math.round(Math.sin(a) * w) * s, y - (q >> 2), Math.round(2 - Math.cos(a) * 3), Math.round(Math.sin(a) * w) * s, y - (q >> 2), Math.round(2 - Math.cos(a) * 3), B);
    }
    for (const s of [-1, 1]) {
      chain(c, [[s, 26, 0], [9 * s, 30, 0], [14 * s, 37, 0]], 1.5, 1.1);
      chain(c, [[14 * s, 37, 0], [21 * s, 29, 0], [25 * s, 17, 0]], 0.9, 0.4);
      chain(c, [[14 * s, 37, 0], [16 * s, 26, 0], [16 * s, 15, 0]], 0.7, 0.4);
      chain(c, [[14 * s, 37, 0], [10 * s, 26, 0], [8 * s, 17, 0]], 0.7, 0.4);
      for (const q of [0, 1]) c.box(14 * s + q, 38, 1, 14 * s + q, 40, 1, L);
      chain(c, [[2 * s, 12, 0], [4 * s, 8, 2], [3 * s, 4, 1]], 1, 0.6);
    }
    skulls[2](c, [-2, 32, 2]);
  },
  // The threehorn: it did not dig round things.
  (c) => {
    plinth(c, 17, 9);
    rod(c, -7, 17); rod(c, 3, 17);
    chain(c, [[-21, 7, 0], [-15, 14, 0], [-8, 19, 0], [1, 19, 0], [7, 17, 0]], 0.8, 1.9);
    knobs(c, [-13, 17, 0], [4, 21, 0], 7, 3);
    [[-10, 6, 10], [-7, 7, 12], [-4, 8, 13], [-1, 8, 13], [2, 7, 11]].forEach(([x, w, h]) => ribs(c, x, 19, w, h));
    for (const s of [-1, 1]) leg(c, -12, 5 * s, 15, 2, 3), leg(c, 4, 6 * s, 15, -2, 3);
    skulls[3](c, [8, 14, 0]);
  },
];

const cage = (n: number, w: number, h: number): Draw => (c) => {
  stick(c, [-n * 2, h + 1, 0], [n * 2, h + 2, 0], 1.3);
  for (let i = 0; i < n; i++) ribs(c, -n * 2 + 1 + i * 4, h + 1, w - Math.abs(i - (n >> 1)), h - (i === 0 ? 2 : 0));
};
const thirds: Draw[] = [
  (c) => { for (const q of [-5, 0, 5]) chain(c, [[-6, 6, q], [1, 7, q], [7, 4, q], [10, 0, q]], 1.6, 0.4); c.box(-10, 3, -6, -6, 8, 6, B).box(-10, 8, -5, -7, 9, 5, L); },
  (c) => { chain(c, [[-9, 1, -5], [-4, 2, 3], [2, 5, 4], [7, 9, 0], [9, 14, -3]], 0.6, 2); for (const [x, y, z] of [[-4, 4, 3], [2, 7, 4], [6, 11, 1]]) c.box(x, y, z, x, y + 2, z, L); },
  (c) => { for (const [x, y] of [[9, 0], [2, 1], [-5, 4]]) chain(c, [[-7, 15, 0], [x - 2, 9 + (y >> 1), 0], [x, y, 0]], 1.1, 0.4); c.box(-9, 14, -1, -6, 17, 1, L); },
  (c) => { chain(c, [[-6, 2, 0], [-1, 4, 0], [4, 9, 0], [6, 17, 0]], 3, 0.4); c.box(-10, 0, -3, -7, 5, 3, D); },
];

/** A lump of roof on its way down. */
export const chunk: Draw = (c) => rock(c, 0, 0, 6, 5, 9, 0x7d8199, 0xb8bccf, 0x5d6078);

/** By tile number, for whatever stands on the floor. */
export const UNEARTHED: Record<number, Draw> = {};
/** By name, for the bag. */
export const RELICS: Record<string, Draw> = {};
beasts.forEach((d, k) => {
  UNEARTHED[78 + k] = RELICS[`beast${k}`] = d;
  RELICS[`bone${k}0`] = (c) => skulls[k](c, [-5, 4, 0]);
  RELICS[`bone${k}1`] = cage([4, 5, 3, 4][k], [6, 5, 5, 7][k], [9, 11, 8, 12][k]);
  RELICS[`bone${k}2`] = thirds[k];
});
GEODE.forEach((_, k) => (UNEARTHED[82 + k] = RELICS[`geo${k}`] = geode(k)));
