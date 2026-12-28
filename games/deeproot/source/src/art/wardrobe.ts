import type { Carve } from '../engine/carve';
import { GLOW } from '../engine/voxel';
import { grain } from './kit';

// Things to wear besides mail and a hard hat, and the longer things to hold.
// Each is carved twice: once as it lies in the bag, once as it sits on the miner.

type Draw = (c: Carve) => unknown;
type Tones = [number, number, number, number];
const GOLD = 0xf0b04a, PALE = 0xffe09a, STEEL = 0xa9b8c8, WHITE = 0xf6faff, INK = 0x1f1a30;
const HAFT = 0x8a5a36, HAFT_LIT = 0xa87448, HAFT_DIM = 0x6b4229, WDIM = 0x6b3c26;
const STAR = 0xffe9a0 + GLOW;

/** What a dye does to cloth: base, lit, dim, deep. The first is what each thing was sewn in. */
export const DYES: Tones[] = [
  [0, 0, 0, 0],
  [0xc23a34, 0xe8685c, 0x8c2630, 0x5c1a28],
  [0xe8b02e, 0xffd868, 0xb07a1e, 0x7a4c18],
  [0x5c9a44, 0x8cc460, 0x3c7038, 0x28502e],
  [0x2f9c96, 0x74d4c4, 0x1c6468, 0x124650],
  [0x4f8fd0, 0x8cc0f0, 0x34669c, 0x24466e],
  [0x7c54c4, 0xa884e8, 0x573a94, 0x3a2868],
  [0xe07aa8, 0xffacc8, 0xa84e7c, 0x74345c],
  [0x4c4858, 0x6e6a7c, 0x343040, 0x221e2c],
  [0xe8dcc0, 0xfff8e4, 0xb8a684, 0x847458],
];
export const COAT: Tones = [0xb08650, 0xd4ac74, 0x84603a, 0x5a3e2a];
export const LEAF: Tones = [0x4f8648, 0x7cb45c, 0x36623c, 0x24462e];
export const NIGHT: Tones = [0x40489c, 0x6c78cc, 0x2c3070, 0x1e204c];

// ------------------------------------------------------------- on the miner

/** Over the overalls: a long coat, a cloak of leaves, a robe. */
export function overcoat(c: Carve, which: number, [B, L, D, K]: Tones) {
  const low = which === 7 ? -5 : -3;
  for (let y = low; y <= 9; y++) c.slab(y, y < 1 ? 7 : 6, y < 1 ? -5 : -5, y < 1 ? 6 : 5, 2, B);
  c.paint((x, y, z, k) => (k !== B ? null : y === low ? K : grain(x, y, z) < 9 ? L : (Math.abs(x) + z + 60) % 6 === 0 && y < 2 ? D : null));
  if (which === 5) {
    // Open down the front, with big pockets, a collar and a tape measure.
    c.box(-1, low, 6, 1, 8, 7, D).box(0, low, 7, 0, 8, 7, K).pair(3, -1, 6, 5, 2, 7, L).pair(3, 2, 7, 5, 2, 7, D).pair(2, 5, 6, 4, 7, 6, L).set(3, 6, 7, GOLD).box(-4, 3, 7, -3, 4, 7, 0xffd24a);
    for (const y of [1, 4, 7]) c.set(1, y, 8, GOLD);
    c.slab(2, 7, -6, 6, 2, HAFT_DIM).box(-1, 2, 7, 1, 2, 8, GOLD).pair(2, 8, 5, 5, 9, 6, L);
  } else if (which === 6) {
    // Leaves sewn in rows, each row over the next.
    c.paint((x, y, z, k) => (k === K || y > 8 ? null : (y + 30) % 3 === 0 ? ((x + z + 60) % 3 === 0 ? K : D) : (y + 30) % 3 === 2 && (x + z + 60) % 3 !== 0 ? L : null));
    c.pair(5, 8, -4, 8, 10, 4, B).pair(6, 11, -2, 8, 11, 2, L).pair(8, 7, -2, 9, 8, 2, D).box(-2, 8, 6, 2, 9, 7, HAFT).box(-1, 8, 8, 1, 9, 8, 0xffd24a).set(4, 9, 6, 0xff9ab0).set(-5, 5, 6, 0xffd6ea);
  } else {
    // A panel of night sky down the front, a sash, stars at the hem.
    c.box(-2, low, 6, 2, 8, 7, L).box(-1, low, 7, 1, 8, 8, D).slab(2, 7, -6, 6, 2, GOLD).box(-1, 1, 8, 1, 3, 9, PALE);
    for (const [x, y] of [[0, 6], [0, -3], [-5, -2], [5, 0], [-4, 6]]) c.set(x, y, x ? 6 : 9, STAR);
    c.paint((x, y, z, k) => (y === low + 1 && (k === B || k === L) ? GOLD : k === B && z < 0 && grain(x, y, z) > 93 ? STAR : null));
    c.pair(4, 8, -5, 7, 11, 5, L).pair(5, 12, -4, 6, 12, 3, GOLD);
  }
}
export function sleeve(c: Carve, which: number, [B, L, D]: Tones) {
  c.box(-3, -4, -3, 3, 1, 3, B).box(-3, 1, -2, 3, 1, 2, L).box(-3, which === 7 ? -7 : -5, -3, 3, -5, 3, which === 5 ? HAFT : which === 7 ? GOLD : L);
  c.paint((x, y, z, k) => (k === B ? (grain(x, y, z) < 9 ? L : (x + z + 30) % 5 === 0 ? D : null) : null));
}

/** Instead of the hard hat. The head ends at y 9 and is 6 wide. */
export function headwear(c: Carve, which: string) {
  if (which === 'sou') {
    // A yellow rain hat, long at the back, and a beard to match no one.
    const [B, L, D] = [0xf0c030, 0xffe070, 0xb8841c];
    c.slab(9, 10, -12, 9, 4, D).slab(10, 9, -11, 8, 4, B);
    [[11, 8], [12, 8], [13, 8], [14, 7], [15, 6], [16, 4]].forEach(([y, w]) => c.slab(y, w, -w, w, 3, B));
    c.paint((x, y, z, k) => (k === B && ((x + 40) % 7 === 0 || y === 16) ? L : null)).box(-2, 12, 9, 2, 14, 9, 0x4f7ab8).set(0, 13, 10, 0xffffff);
    for (let x = -6; x <= 6; x++) c.box(x, -3 - (grain(x, 1, 1) % 3), 6, x, x < -3 || x > 3 ? 3 : 0, 7, (x + 20) % 3 ? 0xe8e4e0 : 0xb8b4bc);
    return c.box(-2, 1, 8, 2, 1, 8, 0xe8e4e0);
  }
  if (which === 'goggles') {
    // Two buns and a pair of welding goggles.
    const [B, L, D] = [0x5a4cc0, 0x8c80f0, 0x3a3080];
    c.paint((_x, _y, _z, k) => (k === 0x9a4526 ? B : k === 0xc8683a ? L : k === 0x6b2c1c ? D : null));
    for (const [y, w] of [[9, 7], [10, 7], [11, 6], [12, 4]]) c.slab(y, w, -w, w, 3, B);
    c.pair(5, 11, -4, 10, 16, 1, B).pair(6, 17, -3, 9, 17, 0, L).pair(6, 10, -3, 9, 10, 0, 0xffd060);
    c.paint((x, y, z, k) => (k === B && (x * 3 + z * 2 + y + 90) % 6 === 0 ? L : k === B && grain(x, y, z) > 86 ? D : null));
    for (let x = -7; x <= 7; x++) c.box(x, 9, 7, x, 9, 7, WDIM);
    return c.pair(1, 8, 7, 6, 12, 9, GOLD).pair(2, 9, 10, 5, 11, 10, 0x74f0e0 + GLOW).pair(3, 11, 10, 3, 11, 10, WHITE).pair(8, 9, -7, 8, 10, 7, WDIM);
  }
  if (which === 'straw') {
    const [B, L, D] = [0xe0bc68, 0xf8e0a0, 0xa8803c];
    c.paint((_x, _y, _z, k) => (k === 0x9a4526 ? 0x4a3a34 : k === 0xc8683a ? 0x7a6050 : k === 0x6b2c1c ? 0x2c2424 : null));
    c.slab(9, 13, -13, 13, 6, D).slab(10, 13, -13, 13, 6, B);
    [[11, 7], [12, 7], [13, 7], [14, 7], [15, 6]].forEach(([y, w]) => c.slab(y, w, -w, w, 3, y < 13 ? 0x5c9a44 : B));
    c.paint((x, y, z, k) => (k === B ? ((x + z + 60) % 3 === 0 ? L : (x - z + 60) % 5 === 0 ? D : null) : null));
    return c.box(5, 12, 6, 8, 15, 8, 0xff8aa8).set(6, 14, 9, PALE).box(3, 12, 8, 4, 14, 8, 0x8cc460);
  }
  if (which === 'hood') {
    const [B, L, D, K] = LEAF;
    for (let y = -1; y <= 15; y++) c.slab(y, y < 1 ? 8 : y > 13 ? (y > 14 ? 5 : 7) : 9, -9, y > 12 ? 5 : y > 10 ? 7 : 1, y > 12 ? 4 : 3, B);
    c.box(-7, 11, 7, 7, 12, 8, L).pair(7, 1, 2, 8, 11, 4, L).box(-6, 13, 6, 6, 13, 7, B);
    c.paint((x, y, z, k) => (k !== B ? null : (y + 30) % 4 === 0 ? D : (x + z + y * 2 + 90) % 5 === 0 ? L : grain(x, y, z) > 90 ? K : null));
    // Two leaves for ears, and a clasp under the chin.
    for (let k = 0; k < 7; k++) c.pair(6 + (k >> 1), 14 + k, -3 + (k >> 2), 8 + (k >> 1) - (k > 4 ? 1 : 0), 14 + k, 0, k > 4 ? L : B);
    return c.box(-1, 14, 7, 1, 15, 8, 0xffd24a).set(0, 16, 7, 0xfff0b0);
  }
  if (which === 'antlers') {
    // Dark hair in a long plait, and a pair of antlers somebody finished with.
    const [B, L, D] = [0x3c2a34, 0x6a4a54, 0x241a24];
    c.paint((_x, _y, _z, k) => (k === 0x9a4526 ? B : k === 0xc8683a ? L : k === 0x6b2c1c ? D : null));
    for (const [y, w] of [[9, 7], [10, 7], [11, 6], [12, 4]]) c.slab(y, w, -w, w, 3, B);
    c.paint((x, y, z, k) => (k === B && y > 7 && (x * 3 + z * 2 + y + 90) % 7 === 0 ? L : null));
    for (let y = 8; y >= -9; y--) c.box(7 - (y & 1), y, 2, 9 - (y & 1), y, 5, y % 4 === 0 ? D : (y + 20) % 3 ? B : L);
    c.box(6, -11, 2, 9, -10, 5, 0x40c8b8).box(7, -13, 3, 8, -12, 4, B);
    c.slab(9, 8, -8, 8, 4, 0x8a5a3a).pair(3, 9, 8, 4, 10, 8, GOLD);
    for (const s of [-1, 1]) {
      for (const [x0, y0, x1, y1] of [[4, 12, 5, 15], [5, 15, 8, 17], [8, 17, 9, 22], [9, 19, 12, 20], [12, 20, 12, 23], [5, 16, 5, 20]]) c.box(s > 0 ? x0 : -x1, y0, -1, s > 0 ? x1 : -x0, y1, 0, y0 > 18 ? 0xf4ead0 : 0xc8b088);
      c.set(s * 9, 23, 0, 0x9ad066).set(s * 12, 24, 0, 0x7cb84e);
    }
    return c;
  }
  if (which === 'mask') {
    // Pushed up on the forehead, so you can still see your own face.
    for (const [y, w] of [[9, 7], [10, 7], [11, 6], [12, 4]]) c.slab(y, w, -w, w, 3, 0x9a4526);
    c.paint((x, y, z, k) => (y > 8 && k === 0x9a4526 ? ((x * 3 + z * 2 + 90) % 5 === 0 ? 0x6b2c1c : (x * 5 + z * 3 + 90) % 7 === 0 ? 0xc8683a : null) : null));
    const [B, H, D] = [0xe8dcc8, 0xfff6e6, 0xb4a090];
    [[7, 3], [8, 5], [9, 6], [10, 7], [11, 7], [12, 7], [13, 6], [14, 5]].forEach(([y, w]) => c.box(-w, y, 7 - (y > 11 ? y - 11 : 0), w, y, 9 - (y > 11 ? y - 11 : 0), B));
    c.pair(2, 9, 10, 5, 11, 10, INK).pair(3, 10, 11, 4, 10, 11, 0xff8ab4 + GLOW).box(0, 7, 10, 0, 12, 10, H);
    for (let k = 0; k < 12; k++) c.pair(6 + (k < 6 ? k >> 1 : 3 - ((k - 6) >> 1)), 13 + k, 3, 7 + (k < 6 ? k >> 1 : 3 - ((k - 6) >> 1)), 13 + k, 4, k % 4 === 0 ? D : B);
    return c.pair(9, 17, 3, 12, 17, 4, H).pair(12, 18, 3, 12, 20, 3, B).pair(12, 14, 3, 12, 15, 4, 0x9adcff + GLOW);
  }
  if (which === 'crown') {
    // Hair on top, then a ring of ice that does not melt.
    for (const [y, w] of [[9, 7], [10, 7], [11, 6], [12, 4]]) c.slab(y, w, -w, w, 3, 0x9a4526);
    c.paint((x, y, z, k) => (y > 8 && k === 0x9a4526 ? ((x * 3 + z * 2 + 90) % 5 === 0 ? 0x6b2c1c : (x * 5 + z * 3 + 90) % 7 === 0 ? 0xc8683a : null) : null));
    for (const y of [9, 10, 11]) for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) if (Math.max(Math.abs(x), Math.abs(z)) === 8 && Math.abs(x) + Math.abs(z) < 14) c.set(x, y, z, y === 10 ? 0x8cb4dc : GOLD);
    for (const [x, z, h] of [[0, 8, 9], [5, 8, 6], [-5, 8, 6], [8, 3, 6], [-8, 3, 6], [8, -4, 7], [-8, -4, 7], [0, -8, 8], [5, -8, 5], [-5, -8, 5]]) for (let y = 0; y < h; y++) c.box(x - (y < h - 3 ? 1 : 0), 12 + y, z, x + (y < h - 3 ? 1 : 0), 12 + y, z, y > h - 3 ? 0x8cf4ff + GLOW : y % 2 ? 0xe8faff : 0xa4d4f4);
    return c.box(-1, 9, 9, 1, 11, 9, 0x8cf4ff + GLOW);
  }
  // A hat with a bent point and a brim wide enough to sleep under.
  const [B, L, D, K] = NIGHT;
  c.slab(9, 11, -11, 11, 5, K).slab(10, 12, -12, 12, 5, B).slab(11, 8, -8, 8, 3, GOLD).slab(12, 8, -8, 8, 3, GOLD);
  [8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1].forEach((w, i) => { const z = -Math.round((i * i) / 26); const x = Math.round((i * i) / 45); for (let a = -w; a <= w; a++) for (let b = -w; b <= w; b++) if (2 * w - Math.abs(a) - Math.abs(b) >= Math.min(w, 2)) c.set(a + x, 13 + i, b + z, B); });
  c.paint((x, y, z, k) => (k !== B ? null : y > 11 && (y * 2 + x + 60) % 9 === 0 ? D : grain(x, y, z) < 10 ? L : grain(x, y, z) > 94 ? STAR : null));
  c.box(-1, 11, 9, 1, 13, 9, PALE).set(0, 12, 10, STAR);
  return c.box(3, 27, -8, 5, 29, -6, STAR).set(4, 30, -7, STAR).set(4, 26, -7, STAR);
}

/** Hands: the mitt ends at y -10. `left` is the side without the tool. */
export function handwear(c: Carve, which: string, left: boolean) {
  if (which === 'ring') return left ? c.box(-2, -9, -2, 3, -9, 4, GOLD).box(0, -10, 4, 2, -8, 5, 0xd9432f).set(0, -8, 5, WHITE) : c;
  if (which === 'gloves') return c.box(-2, -8, -2, 3, -6, 3, 0x6f9c94).box(-2, -6, -2, 3, -6, 3, GOLD).box(-2, -10, -2, 3, -9, 3, HAFT).box(0, -9, 4, 1, -8, 4, STEEL);
  if (which === 'band') return c.box(-2, -7, -2, 3, -5, 3, 0xeab868).box(-2, -6, -2, 3, -6, 3, 0x94582c).box(0, -7, 4, 1, -5, 4, 0xffb03a + GLOW).set(3, -6, 0, 0x2f9c96);
  return c.box(-3, -10, -3, 4, -7, 4, 0x8cb4dc).box(-3, -6, -3, 4, -5, 4, WHITE).box(-3, -10, -3, 4, -10, 4, 0x5478ac).box(0, -8, 5, 1, -7, 5, 0x8cf4ff + GLOW);
}
/** Feet: the sole is at y -5. */
export function footwear(c: Carve, which: string) {
  if (which === 'boots') {
    // Sky-blue, white at the cuff, a feather at each heel.
    c.box(-2, -5, -2, 2, -3, 2, 0x4f8fc4).box(-3, -3, -3, 3, -2, 3, 0xfff4e0).box(-2, -5, 3, 2, -4, 5, 0x4f8fc4).box(-2, -5, -2, 2, -5, 5, 0x2c4a78);
    return c.box(-1, -4, 5, 1, -4, 5, GOLD).pair(3, -4, -4, 3, -3, -1, 0xffffff).pair(3, -2, -5, 3, -2, -3, 0xd8ecff);
  }
  if (which === 'toes') return c.box(-3, -5, -2, 3, -3, 3, 0x7a4a2c).box(-3, -3, -3, 3, -2, 3, 0xa87448).box(-3, -5, 4, 3, -3, 6, STEEL).box(-2, -3, 4, 2, -3, 5, WHITE).box(-3, -5, -3, 3, -5, 3, 0x33201c).box(-1, -2, 4, 1, -2, 4, GOLD);
  return c.box(-3, -5, -3, 3, -3, 4, 0x5478ac).box(-3, -3, -3, 3, -2, 3, WHITE).box(-2, -4, 5, 2, -4, 5, 0x8cb4dc).pair(2, -5, 5, 2, -5, 7, 0xe8faff).box(0, -5, 5, 0, -5, 7, 0xe8faff).box(0, -4, 5, 0, -4, 5, 0x8cf4ff + GLOW);
}

// --------------------------------------------------------------- in the bag

const garment = (which: number, tones: Tones): Draw => (c) => {
  c.pair(6, 5, -3, 10, 9, 3, tones[0]).pair(6, 9, -3, 9, 10, 3, tones[1]).pair(8, 2, -3, 11, 5, 3, tones[0]).pair(9, 1, -3, 12, 2, 3, which === 7 ? GOLD : tones[2]);
  overcoat(c, which, tones);
  c.box(-3, 9, -3, 3, 9, 3, -1).box(-3, 8, -3, 3, 8, 3, tones[3]);
};
const pairOf = (make: (c: Carve, s: number) => void): Draw => (c) => { for (const s of [-1, 1]) make(c, s); };
const spear = (m: Tones, grade: number): Draw => (c) => {
  for (let y = -10; y <= 20; y++) c.box(0, y, 0, 1, y, 1, y % 7 === 0 ? HAFT_DIM : HAFT).set(1, y, 1, HAFT_LIT);
  const wrap = [0x2f9c96, 0xd9432f, 0xfff0d4, 0x8a2420][grade - 1];
  for (let y = 0; y <= 5; y++) c.box(0, y, 0, 1, y, 1, y % 2 ? wrap : 0x3a2430);
  c.box(-1, -12, -1, 2, -10, 2, m[0]).box(0, -14, 0, 1, -13, 1, m[1]).box(-1, 18, -1, 2, 20, 2, GOLD);
  // A leaf of metal, broader with every step, with barbs on the better ones.
  const w = [2, 3, 3, 3, 3, 2, 2, 2, 1, 1, 0, 0];
  w.forEach((r, i) => { for (let z = -r; z <= r + 1; z++) c.box(0, 21 + i, z, 1, 21 + i, z, z === -r || z === r + 1 ? m[2] : z === 0 || z === 1 ? m[3] : m[1]); });
  if (grade > 1) c.box(0, 20, -4, 1, 22, -3, m[0]).box(0, 20, 4, 1, 22, 5, m[0]).box(0, 23, -5, 1, 23, -5, m[2]).box(0, 23, 6, 1, 23, 6, m[2]);
  if (grade === 3) c.box(-1, 22, 0, 2, 24, 1, 0xff8a2a + GLOW);
  if (grade === 4) c.paint((x, y, z, k) => (y > 21 && k === m[3] ? 0xff7a22 + GLOW : y > 21 && k === m[2] ? 0xffd070 + GLOW : null)).box(-1, 19, -1, 2, 19, 2, 0xff7a22 + GLOW);
  // A strip of cloth to keep the hands dry.
  c.box(0, 14, 2, 0, 17, 2, wrap).box(0, 12, 3, 0, 15, 3, wrap);
};
const staff = (grade: number): Draw => (c) => {
  const [A, AL] = grade === 1 ? [0x40c8d8 + GLOW, 0xc8fff8 + GLOW] : grade === 2 ? [0xffc83c + GLOW, 0xfff6c4 + GLOW] : grade === 4 ? [0x8a7cff + GLOW, 0xf0ecff + GLOW] : [0xff6a20 + GLOW, 0xffd8a0 + GLOW];
  const [B, BL, BD] = grade === 1 ? [HAFT, HAFT_LIT, HAFT_DIM] : grade === 2 ? [0x40489c, 0x6c78cc, 0x2c3070] : grade === 4 ? [0x4c5c78, 0xa8bcd8, 0x2c364a] : [0x4a3b48, 0x75626e, 0x2a2029];
  for (let y = -11; y <= 15; y++) { const s = Math.round(Math.sin(y * 0.4) * 0.6); c.box(0, y, s, 1, y, s + 1, y % 6 === 0 ? BD : B).set(1, y, s + 1, BL); }
  c.box(-1, -12, -1, 2, -11, 2, GOLD).box(-1, 4, -1, 2, 5, 2, GOLD).box(-1, 13, -1, 2, 14, 2, GOLD);
  // Two arms that nearly close round a light.
  for (let k = 0; k <= 9; k++) { const z = Math.round(Math.sin((k / 9) * 2.7 + 0.15) * 5); c.box(0, 15 + k, z, 1, 15 + k, z + 1, k > 7 ? BL : B).box(0, 15 + k, -z, 1, 15 + k, 1 - z, k > 7 ? BL : B); }
  const r = grade === 1 ? 2 : 3;
  for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) if (Math.abs(x) + Math.abs(y) + Math.abs(z) <= r + 1) c.set(x, 20 + y, z, x + y + z > 0 ? AL : A);
  if (grade > 1) for (const [y, z] of [[27, 0], [24, 6], [24, -5]]) c.box(0, y, z, 1, y + 1, z + 1, AL);
};
const COPPER: Tones = [0xe08848, 0xffb478, 0xffe0bc, 0x964a28], IRONS: Tones = [0xa9b8c8, 0xd4deea, 0xf6faff, 0x66758c], SUN: Tones = [0xf6b834, 0xffdc6c, 0xfff6c4, 0xb06e1c], EMBER: Tones = [0x5c4854, 0x8a7280, 0xffd070, 0x2a2029];

export const WARDROBE: Record<string, Draw> = {
  coat: garment(5, COAT), cloak: garment(6, LEAF), robe: garment(7, NIGHT),
  hood: (c) => { headwear(c, 'hood'); return c.paint((x, y) => (y < 0 ? -1 : null)).box(-6, 0, 0, 6, 10, 0, INK); },
  hat: (c) => headwear(c, 'hat'),
  mitts: pairOf((c, s) => { const b = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, k: number) => c.box(Math.min(x0 * s, x1 * s), y0, z0, Math.max(x0 * s, x1 * s), y1, z1, k); b(1, 0, -3, 8, 3, 4, WHITE); b(2, 4, -2, 8, 11, 3, 0x8cb4dc); b(3, 12, -2, 7, 12, 3, 0xb4d8f0); b(0, 6, 0, 1, 9, 3, 0x8cb4dc); b(4, 6, 4, 6, 8, 4, 0x8cf4ff + GLOW); }),
  toes: pairOf((c, s) => { const b = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, k: number) => c.box(Math.min(x0 * s, x1 * s), y0, z0, Math.max(x0 * s, x1 * s), y1, z1, k); b(1, 0, -5, 7, 9, 1, 0x7a4a2c); b(1, 9, -6, 7, 11, 2, 0xa87448); b(1, 0, 2, 7, 4, 4, 0x7a4a2c); b(1, 0, 5, 7, 4, 8, STEEL); b(2, 5, 4, 6, 5, 7, WHITE); b(1, 0, -5, 7, 0, 8, 0x33201c); b(3, 6, 2, 5, 8, 2, GOLD); }),
  treads: pairOf((c, s) => { const b = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, k: number) => c.box(Math.min(x0 * s, x1 * s), y0, z0, Math.max(x0 * s, x1 * s), y1, z1, k); b(1, 1, -5, 7, 9, 1, 0x5478ac); b(1, 9, -6, 7, 11, 2, WHITE); b(1, 1, 2, 7, 5, 6, 0x8cb4dc); b(3, 3, 7, 5, 4, 7, 0x8cf4ff + GLOW); for (const z of [-4, 0, 4]) for (const x of [1, 4, 7]) b(x, -1, z, x, 0, z, 0xe8faff); }),
  spear1: spear(COPPER, 1), spear2: spear(IRONS, 2), spear3: spear(SUN, 3), spear4: spear(EMBER, 4),
  staff1: staff(1), staff2: staff(2), staff3: staff(3), staff4: staff(4),
};
