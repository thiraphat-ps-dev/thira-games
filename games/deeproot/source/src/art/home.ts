import type { Carve } from '../engine/carve';
import { part, type Build } from '../engine/rig';
import { GLOW } from '../engine/voxel';
import { grain, INK, mottle } from './kit';

// What turns a dug-out room into somewhere to live: furniture, a garden, and small company.

type Draw = (c: Carve) => unknown;
const WOOD = 0xa87040, WLIT = 0xcc9458, WDIM = 0x6b4229;
const GOLD = 0xf0b04a, PALE = 0xffe09a, STEEL = 0xa9b8c8, IRON = 0x565b6c, LINEN = 0xfff0d4;
const LEAF = 0x5f9e40, LEAF_LIT = 0x9ad066, LEAF_DIM = 0x3f7434, EARTH = 0x5a3b2c;

const planks = (c: Carve) => c.paint((x, y, z, k) => (k !== WOOD ? null : (z + 21) % 5 === 0 ? WDIM : grain(x >> 2, y, z) < 12 ? WLIT : null));

/** A bed with proper legs, for someone who is not you. */
const cot: Draw = (c) => {
  const B = 0x4f7ab8, L = 0x8cb4e8, D = 0x34507e;
  c.box(-7, 2, -12, 7, 4, 9, WOOD).pair(6, 0, -12, 7, 12, -11, WDIM).pair(6, 0, 8, 7, 7, 9, WDIM).box(-7, 5, -12, 7, 11, -12, WOOD).box(-7, 11, -12, 7, 12, -11, WLIT);
  planks(c);
  c.box(-6, 5, -10, 6, 6, 7, LINEN).box(-7, 5, -3, 7, 7, 8, B).box(-7, 7, -4, 7, 8, -2, LINEN);
  c.paint((x, y, z, k) => (k !== B ? null : (x + 21) % 7 < 2 !== (z + 20) % 6 < 2 ? L : y === 5 ? D : null));
  c.box(-5, 7, -10, 5, 9, -6, 0xffffff).box(-5, 7, -10, 5, 7, -6, 0xd8c4a0);
  // A card on the headboard with nobody's name on it yet.
  return c.box(-2, 13, -11, 2, 15, -11, LINEN).box(-1, 14, -10, 1, 14, -10, WDIM);
};
const table: Draw = (c) => {
  for (const x of [-6, 5]) for (const z of [-6, 5]) c.box(x, 0, z, x + 1, 8, z + 1, WDIM);
  c.box(-8, 9, -8, 8, 10, 8, WOOD);
  planks(c);
  c.box(-3, 11, -8, 3, 11, 8, 0xd9584a).paint((x, y, z, k) => (y === 11 && k === 0xd9584a && (Math.abs(z) === 7 || Math.abs(x) === 3) ? LINEN : null));
  // A cup, half a loaf and a candle.
  c.box(4, 11, 2, 6, 13, 4, 0x2f9c96).box(5, 13, 3, 5, 13, 3, 0x6b3c26).box(-7, 11, -4, -4, 13, -1, 0xd8943c).box(-7, 13, -4, -4, 13, -2, 0xf0bc68);
  return c.box(-1, 12, -1, 1, 12, 1, GOLD).box(0, 13, 0, 0, 15, 0, LINEN).set(0, 16, 0, 0xffd070 + GLOW);
};
const chair: Draw = (c) => {
  for (const x of [-4, 3]) c.box(x, 0, -4, x + 1, 15, -3, WDIM).box(x, 0, 3, x + 1, 5, 4, WDIM);
  c.box(-5, 6, -4, 5, 7, 5, WOOD).box(-4, 10, -4, 4, 11, -3, WOOD).box(-5, 14, -4, 5, 16, -3, WLIT);
  return c.box(-4, 8, -2, 4, 8, 4, 0x2f9c96).box(-3, 9, -1, 3, 9, 3, 0x74d4c4);
};
const shelf: Draw = (c) => {
  c.box(-8, 0, -7, 8, 25, -2, WDIM).box(-7, 1, -4, 7, 24, -1, -1).box(-7, 1, -6, 7, 24, -5, 0x553322);
  for (const y of [0, 8, 16, 25]) c.box(-8, y, -7, 8, y, -1, WLIT);
  // Books, a jar with something in it, a skull that used to be on the floor.
  const spine = [0xc23a34, 0x2f9c96, 0xe8b02e, 0x7c54c4, 0x5c9a44, 0x4f7ab8, 0xe0682a];
  for (const y of [1, 17]) for (let x = -7, i = y; x < (y > 9 ? 7 : 2); i++) { const w = 1 + (grain(i, y, 1) % 2); const h = 4 + (grain(i, y, 2) % 3); c.box(x, y, -4, x + w - 1, y + h, -2, spine[grain(i, y, 3) % 7]).set(x, y + h - 1, -1, PALE); x += w; }
  c.box(3, 1, -4, 6, 5, -2, 0x74e6d0 + GLOW).box(3, 6, -4, 6, 6, -2, WDIM);
  return c.box(-6, 9, -4, -2, 12, -2, 0xe9e0c8).set(-5, 10, -1, INK).set(-3, 10, -1, INK).box(0, 9, -4, 1, 13, -2, 0xb86c44).box(4, 9, -4, 6, 11, -2, GOLD).set(5, 12, -3, 0xd9432f);
};
const rug: Draw = (c) => {
  c.box(-8, 0, -8, 8, 0, 8, 0xb03a48);
  c.paint((x, _y, z) => { const m = Math.max(Math.abs(x), Math.abs(z)), d = Math.abs(x) + Math.abs(z); return m === 8 ? ((x + z + 40) % 2 ? LINEN : 0xd8b488) : m === 7 ? 0x7c2436 : m === 6 ? GOLD : d === 5 ? LINEN : d < 3 ? GOLD : d < 5 ? 0x2f9c96 : (x * 2 + z * 3 + 60) % 7 === 0 ? 0xd05a60 : null; });
};
const planter: Draw = (c) => {
  [4, 5, 5, 6, 6, 6].forEach((w, y) => c.slab(y, w, -w, w, 2, y === 5 ? 0xe09a68 : 0xb86c44));
  c.slab(5, 5, -5, 5, 2, EARTH).paint((x, y, z, k) => (y === 2 && k === 0xb86c44 && (x + z + 40) % 4 < 2 ? LINEN : null));
  for (const [dx, dz, n, h] of [[1, 0, 8, 1.1], [-1, 0, 8, 1.2], [0, 1, 7, 1.3], [0, -1, 7, 1.5], [0.7, 0.7, 7, 1.7], [-0.7, -0.7, 7, 1.9], [0.7, -0.7, 6, 2.1], [-0.7, 0.7, 6, 1.6]]) for (let k = 0; k <= n; k++) {
    const y = 6 + Math.round(Math.sin((k / n) * 2.3) * n * h * 0.75);
    const [x, z] = [Math.round(dx * k), Math.round(dz * k)];
    c.box(x - (k > 2 && k < n ? 1 : 0), y, z, x, y, z + (k > 2 && k < n ? 1 : 0), k > n - 2 ? LEAF_LIT : k < 3 ? LEAF_DIM : LEAF);
  }
  return c.box(-1, 19, 0, 1, 21, 1, 0xff8aa8).set(0, 22, 0, PALE);
};
const tank: Draw = (c) => {
  c.box(-8, 0, -6, 8, 4, 6, WOOD).box(-8, 5, -6, 8, 5, 6, WLIT);
  planks(c);
  c.box(-7, 6, -5, 7, 17, 5, 0x2c7ca8).box(-7, 6, -5, 7, 7, 5, 0xe8c078).box(-7, 17, -5, 7, 17, 5, 0x9ae0f0 + GLOW);
  c.paint((x, y, z, k) => (k === 0x2c7ca8 ? (y > 15 ? 0x58b4d8 : (x + y + z + 60) % 11 === 0 ? 0x58b4d8 : null) : null));
  for (const x of [-8, 8]) for (const z of [-6, 6]) c.box(x, 6, z, x, 18, z, IRON);
  for (const z of [-6, 6]) c.box(-8, 18, z, 8, 18, z, IRON);
  for (const x of [-8, 8]) c.box(x, 18, -6, x, 18, 6, IRON);
  // Two fish at the glass, weed behind.
  const swim = (x: number, y: number, k: number, l: number) => c.box(x, y, 6, x + 3, y + 1, 6, k).box(x - 1, y, 6, x - 1, y + 1, 6, l).set(x - 2, y + 2, 6, l).set(x - 2, y - 1, 6, l).set(x + 3, y + 1, 6, INK);
  swim(-3, 12, 0xff8a34, 0xffd070); swim(2, 9, 0xe070dc, 0xffe2fc);
  for (let y = 8; y < 15; y++) c.set(8, y, -2 + (y % 3), LEAF_LIT).set(8, y - 1, 3 - (y % 2), LEAF).set(-5 + (y % 2), y - 1, 6, LEAF);
  return c.box(8, 11, -1, 8, 12, 1, 0x74e6d0 + GLOW).set(6, 15, 6, 0xe8faff).set(5, 13, 6, 0xe8faff);
};
const hearth: Draw = (c) => {
  const [B, L, D] = [0x8e93aa, 0xb8bccf, 0x5d6078];
  c.box(-8, 0, -7, 8, 15, 3, B).box(-8, 16, -7, 8, 17, 4, L).box(-5, 18, -7, 5, 27, -1, B).box(-8, 0, 4, 8, 1, 6, D);
  c.paint((x, y, z, k) => (k !== B ? null : y % 4 === 3 || (x + (y >> 2) * 4 + 40) % 7 === 0 || (Math.abs(x) === 8 && (z + (y >> 2) * 3 + 40) % 6 === 0) ? D : grain(x, y >> 1, z) < 12 ? L : null));
  c.box(-5, 2, -2, 5, 10, 3, -1).box(-4, 11, 0, 4, 11, 3, -1).box(-5, 2, -3, 5, 11, -3, 0x2a2029);
  c.box(-4, 2, -1, 4, 3, 1, WDIM).box(-3, 4, -1, 3, 5, 0, 0xd8501c + GLOW).box(-2, 4, 0, 2, 7, 1, 0xff8a2a + GLOW).box(-1, 5, 1, 0, 9, 1, 0xffd070 + GLOW).box(2, 5, 0, 2, 8, 0, 0xff8a2a + GLOW).set(-3, 7, 0, 0xff8a2a + GLOW);
  // On the mantel: a clock that is wrong and a small wooden mole.
  return c.box(-6, 18, 0, -3, 22, 3, WOOD).box(-5, 19, 4, -4, 21, 4, LINEN).set(-4, 20, 5, INK).box(4, 18, 1, 6, 20, 3, 0x6b4c4a).set(5, 18, 4, 0xff9ab0);
};

// --------------------------------------------------------------- the garden

const bed = (c: Carve) => c.slab(0, 7, -7, 7, 3, EARTH).paint((x, _y, z) => ((z + 21) % 4 === 0 ? 0x442a22 : grain(x, 0, z) < 8 ? 0x7a5238 : null));
const turnip = (ripe: boolean): Draw => (c) => {
  bed(c);
  for (const [x, z] of ripe ? [[-4, -3], [3, -4], [0, 3]] : [[-4, -3], [3, -4], [0, 3], [5, 3]]) {
    if (!ripe) { c.box(x, 1, z, x, 3, z, LEAF).set(x - 1, 4, z, LEAF_LIT).set(x + 1, 4, z, LEAF_LIT); continue; }
    c.box(x - 2, 1, z - 2, x + 2, 3, z + 2, 0xf4e4f0).box(x - 2, 4, z - 2, x + 2, 5, z + 2, 0xc060c8).pair(99, 0, 0, 99, 0, 0, -1).box(x - 1, 6, z - 1, x + 1, 6, z + 1, 0xe090ff + GLOW);
    for (const [a, b] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) for (let k = 0; k < 5; k++) c.set(x + a * (k >> 1), 7 + k, z + b * (k >> 1), k > 2 ? LEAF_LIT : LEAF);
  }
};
const pepper = (ripe: boolean): Draw => (c) => {
  bed(c);
  for (const [x, z, h] of ripe ? [[-4, -2, 11], [3, 3, 9], [4, -4, 12]] : [[-4, -2, 4], [3, 3, 3], [4, -4, 5]]) {
    c.box(x, 1, z, x, h, z, LEAF_DIM);
    for (let y = 3; y <= h; y += 3) c.box(x - 2, y, z, x + 2, y, z, LEAF).box(x, y + 1, z - 2, x, y + 1, z + 2, LEAF_LIT);
    if (ripe) for (const [a, b, y] of [[2, 1, h - 2], [-2, 1, h - 5], [1, -2, h - 4], [0, 3, h - 3]]) c.box(x + a, y - 2, z + b, x + a, y, z + b, 0xff5a1c + GLOW).set(x + a, y - 3, z + b, 0xffc860 + GLOW).set(x + a, y + 1, z + b, LEAF_DIM);
  }
};
const oats = (ripe: boolean): Draw => (c) => {
  bed(c);
  for (let i = 0; i < 16; i++) {
    const [x, z] = [((i * 5) % 13) - 6, ((i * 7) % 13) - 6];
    const h = (ripe ? 11 : 3) + (i % 4);
    const lean = (i % 3) - 1;
    for (let y = 1; y <= h; y++) c.set(x + (y > h * 0.6 ? lean : 0), y, z, ripe ? (y > h - 5 ? 0xf0c860 : 0xb8a04a) : y > h - 2 ? LEAF_LIT : LEAF);
    if (ripe) for (let y = h - 4; y <= h; y += 2) c.set(x + lean + 1, y, z, 0xffe8a0).set(x + lean - 1, y + 1, z, 0xd8a840);
  }
};
/** Dark, freshly watered ground, laid over whatever is there. */
const wet: Draw = (c) => { for (let x = -8; x <= 7; x++) for (let z = -8; z <= 7; z++) if ((x * 5 + z * 3 + 90) % 4 !== 0) c.set(x, 0, z, grain(x, 1, z) < 5 ? 0x9ad8f0 : 0x2c2430); };

export const HOME: Record<number, Draw> = { 53: cot, 54: turnip(false), 55: turnip(true), 56: pepper(false), 57: pepper(true), 58: oats(false), 59: oats(true), 60: table, 61: chair, 62: shelf, 63: rug, 64: planter, 65: tank, 66: hearth };
export const WET = wet;

// --------------------------------------------------------------- in the bag

const loafish = (A: number, B: number, C: number): Draw => (c) => {
  [6, 7, 8, 8].forEach((w, y) => c.slab(y, w, -w, w, 3, y === 3 ? 0xffd9a0 : 0xb87c48));
  c.slab(3, 7, -7, 7, 3, A).paint((x, y, z, k) => (k === A && grain(x >> 1, 1, z >> 1) < 22 ? B : null));
  c.box(-4, 4, -2, -1, 6, 1, C).box(1, 4, 1, 4, 5, 4, C).box(1, 4, -5, 3, 6, -3, B).box(-4, 4, 3, -2, 5, 5, B);
};
const bell = (A: number, B: number): Draw => (c) => {
  [7, 7, 6, 5, 5, 5, 4, 4, 3].forEach((w, y) => c.slab(y + 2, w, -w, w, 2, y === 0 ? B : y === 3 ? B : A));
  return c.box(-1, 0, -1, 1, 1, 1, IRON).box(-2, 11, 0, 2, 11, 0, GOLD).box(-2, 12, 0, -2, 14, 0, GOLD).box(2, 12, 0, 2, 14, 0, GOLD).box(-2, 15, 0, 2, 15, 0, GOLD).box(-4, 6, 5, -2, 8, 6, 0xffffff);
};
export const HOMELY: Record<string, Draw> = {
  turnip: (c) => { [2, 4, 5, 6, 6, 6, 5].forEach((w, y) => c.slab(y, w, -w, w, 2, y > 3 ? 0xc060c8 : 0xf4e4f0)); c.slab(7, 3, -3, 3, 1, 0xe090ff + GLOW); for (const [a, b] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) for (let k = 0; k < 7; k++) c.box(a * (k >> 1), 8 + k, b * (k >> 1), a * (k >> 1) + 1, 8 + k, b * (k >> 1) + 1, k > 4 ? LEAF_LIT : LEAF); },
  pepper: (c) => { for (let k = 0; k <= 14; k++) { const w = k < 2 ? 1 : k < 6 ? 2 : k < 12 ? 3 : 2; const x = Math.round(Math.sin(k * 0.25) * 4) - 2; c.box(x - w, k, -w, x + w, k, w, k < 3 ? 0xffc860 + GLOW : (k + x) % 5 === 0 ? 0xff8a3a + GLOW : 0xff4a1c + GLOW); } c.box(-5, 15, -2, -1, 15, 2, LEAF).box(-3, 16, 0, -2, 19, 1, LEAF_DIM); },
  oats: (c) => { for (let i = 0; i < 9; i++) { const x = (i % 3) * 3 - 3, z = Math.floor(i / 3) * 3 - 3; const o = Math.sign(x), q = Math.sign(z); for (let y = 0; y <= 17; y++) c.set(x + (y > 11 ? o * 2 : y > 8 ? o : 0), y, z + (y > 11 ? q * 2 : y > 8 ? q : 0), y > 11 ? (y % 2 ? 0xffe8a0 : 0xf0c860) : 0xb8a04a); for (let y = 12; y < 18; y += 2) c.box(x + o * 2 - 1, y, z + q * 2 - 1, x + o * 2 + 1, y, z + q * 2 + 1, 0xf0c860); } c.box(-4, 5, -4, 4, 7, 4, 0xd9432f); },
  can: (c) => { const A = 0x4f8fa8, L = 0x8cc8d8, D = 0x34607a; for (let y = 0; y <= 9; y++) c.slab(y, 5, -5, 5, 2, y % 4 === 0 ? D : A); c.paint((x, y, z, k) => (k === A && grain(x, y, z) < 12 ? L : null)); c.slab(9, 4, -4, 4, 2, 0x58b4d8); for (let k = 0; k < 8; k++) c.box(6 + k, 2 + k, -1, 7 + k, 4 + k, 1, k > 5 ? L : A); c.box(13, 10, -3, 14, 13, 3, L).box(15, 10, -3, 15, 13, 3, STEEL); for (let k = 0; k <= 10; k++) { const a = (k / 10) * Math.PI; c.box(Math.round(-6 - Math.sin(a) * 4), 1 + k, -1, Math.round(-5 - Math.sin(a) * 4), 1 + k, 1, GOLD); } },
  coin: (c) => { for (const [x, z, n] of [[-3, -2, 4], [4, 1, 2], [-1, 4, 1]]) for (let i = 0; i < n; i++) c.slab(i * 2, 4, 0, 0, 0, 0xc07820).paint((_a, _b, _c, k) => (k === 0xc07820 ? -1 : null)).box(x - 3, i * 2, z - 4, x + 3, i * 2, z + 4, 0xc07820).box(x - 4, i * 2, z - 3, x + 4, i * 2, z + 3, 0xc07820).box(x - 3, i * 2 + 1, z - 4, x + 3, i * 2 + 1, z + 4, GOLD).box(x - 4, i * 2 + 1, z - 3, x + 4, i * 2 + 1, z + 3, GOLD).box(x - 1, i * 2 + 1, z - 2, x + 1, i * 2 + 1, z + 2, PALE); },
  keg: (c) => { for (let y = 0; y <= 13; y++) c.slab(y, y < 2 || y > 11 ? 5 : 6, y < 2 || y > 11 ? -5 : -6, y < 2 || y > 11 ? 5 : 6, 2, 0xb84030); c.paint((x, y, z) => (y === 3 || y === 10 ? IRON : (x + z + 40) % 4 === 0 ? 0x842a24 : null)); c.box(-3, 5, 6, 3, 8, 7, LINEN).box(-1, 6, 8, 1, 7, 8, 0xff8a2a + GLOW).box(0, 14, 0, 0, 17, 0, LINEN).box(0, 18, 0, 1, 19, 0, 0xffd070 + GLOW); },
  bread: (c) => { for (let x = -8; x <= 8; x++) { const h = Math.round(Math.sqrt(1 - (x / 9) ** 2) * 6); c.box(x, 0, -h, x, h, h, 0xc8843c).box(x, h, -h + 1, x, h + 1, h - 1, (x + 20) % 5 === 0 ? 0xffe8b8 : 0xe0a458); } },
  chili: loafish(0xc83420, 0xff7a34, 0x4f9a54), soup: loafish(0xe0a8d8, 0xf8dcf0, 0xc060c8),
  pup: bell(0x5cba52, 0x92e06c), mole: bell(0x7a5a58, 0xc09a90), mothling: bell(0x7c54c4, 0xd8a0ff),
};

// ----------------------------------------------------------- small company

/** Digs up whatever you dropped, and is very pleased about it. */
export function mole(): Build {
  const [F, L, D] = [0x6b4c4a, 0x92706a, 0x4a3438];
  const P = 0xff9ab0;
  return {
    kind: 'hopper', fill: 0.12, scale: 0.62,
    body: part('mole', [0, 1, 0], (c) => {
      [6, 7, 8, 8, 8, 8, 8, 7, 7, 6, 5, 3].forEach((w, y) => c.slab(y, w, -w - 1, w, 3, F));
      mottle(c, F, L, D, 10);
      c.box(-4, 0, 7, 4, 5, 8, 0xd8b8a0);
      // A long nose, two dots, a tiny hard hat with a tiny lamp.
      c.box(-3, 5, 8, 3, 8, 11, L).box(-1, 6, 12, 1, 8, 14, P).pair(4, 8, 7, 5, 9, 8, INK).pair(5, 9, 8, 5, 9, 8, 0xffffff).pair(2, 4, 11, 5, 4, 11, D);
      c.slab(11, 6, -7, 5, 2, 0xcc8420).slab(12, 5, -6, 4, 2, 0xf6b82e).slab(13, 5, -6, 4, 2, 0xf6b82e).slab(14, 3, -4, 2, 1, 0xffdc6a).box(-1, 12, 5, 1, 14, 6, 0xffe9a0 + GLOW);
      // Hands like shovels.
      c.pair(7, 1, 3, 11, 3, 8, P).pair(8, 1, 9, 8, 2, 11, LINEN).pair(10, 1, 9, 10, 2, 11, LINEN);
      return c.box(-1, 2, -11, 1, 3, -9, P);
    }),
    legs: [1, -1].map((d) => part('mole-leg', [2.6 * d, 1.2, 0], (c) => c.box(-2, -2, -2, 2, 0, 5, P))),
  };
}
/** A moth no bigger than a loaf, and as bright as a lamp. */
export function mothling(): Build {
  const [F, L] = [0xb8a0dc, 0xe8dcff];
  return {
    kind: 'flyer', fill: 0.35, scale: 0.6,
    body: part('mothling', [0, 0, 0], (c) => {
      [4, 5, 6, 6, 6, 6, 5, 4].forEach((w, y) => c.slab(y, w, -w, w, 2, F));
      c.paint((x, y, z) => (grain(x, y, z) < 26 ? L : null)).box(-4, 0, -9, 4, 5, -6, 0xffc8f0 + GLOW).box(-3, 1, -13, 3, 4, -10, 0xff8af0 + GLOW);
      c.pair(2, 3, 6, 5, 7, 7, 0x3a1c70).pair(3, 5, 8, 4, 7, 8, 0xd070ff + GLOW).pair(4, 7, 9, 4, 7, 9, 0xffffff + GLOW);
      for (let k = 0; k < 7; k++) c.pair(2 + (k >> 1), 8 + k, 3 + (k >> 2), 2 + (k >> 1), 8 + k, 3 + (k >> 2), L);
      return c.pair(5, 15, 4, 7, 16, 5, 0xff8af0 + GLOW);
    }),
    arm: part('mothling-wing', [3, 3, 0], (c) => { for (let x = 0; x <= 15; x++) { const h = Math.round(9 * Math.sin(Math.min(1, x / 15 + 0.25) * 2.4)); for (let z = -h; z <= h * 0.6; z++) { const e = Math.max(Math.abs(x - 9), Math.abs(z + 2)); c.set(x, 0, z, x > 13 || z === -h ? L : e < 2 ? 0xff8af0 + GLOW : e < 3 ? 0x2a1848 : 0x8a5cd8); } } return c; }),
    legs: [],
  };
}
