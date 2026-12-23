import type { Carve } from '../engine/carve';
import { GLOW } from '../engine/voxel';
import { grain, INK } from './kit';

// What comes out of the water, what it is caught with, and what is made of it.

type Draw = (c: Carve) => unknown;
const GOLD = 0xf0b04a, PALE = 0xffe09a, IRON = 0x565b6c, STEEL = 0xa9b8c8;

interface Fish {
  /** Half the height of the body, nose first. */
  shape: number[];
  back: number;
  side: number;
  belly: number;
  fin: number;
  /** Scales that shine. */
  spark?: number;
  eye?: number;
  /** How thick, against its height. */
  fat?: number;
}
/** Swims along x with its nose at +x, and lies on its belly fins. */
const fish = (f: Fish, more?: Draw): Draw => (c) => {
  const n = f.shape.length;
  const mid = Math.max(...f.shape) + 1;
  const x0 = Math.floor(n / 2);
  f.shape.forEach((h, i) => {
    const w = Math.max(0, Math.round(h * (f.fat ?? 0.6)));
    for (let y = -h; y <= h; y++) for (let z = -w; z <= w; z++) {
      if (h > 1 && Math.abs(y) === h && Math.abs(z) === w) continue;
      const k = y > h * 0.35 ? f.back : y < -h * 0.4 ? f.belly : f.side;
      const scale = (i * 2 + y + 40) % 4 === 0 && Math.abs(y) < h && i > 3;
      c.set(x0 - i, mid + y, z, scale ? (f.spark ?? f.back) : k);
    }
  });
  const e = 2;
  const w = Math.round(f.shape[e] * (f.fat ?? 0.6));
  c.pair(0, 0, 0, 0, 0, 0, -1);
  for (const s of [-1, 1]) c.box(x0 - e - 1, mid, s * (w + 1), x0 - e, mid + 1, s * (w + 1), f.eye ?? 0xffffff).set(x0 - e, mid, s * (w + 1), INK);
  // Tail, top fin, and one fin on each side.
  const t = x0 - n;
  for (let i = 0; i < 4; i++) c.box(t - i, mid + (i > 1 ? 1 : 0), 0, t - i, mid + 1 + i, 0, i === 3 ? f.side : f.fin).box(t - i, mid - 1 - i, 0, t - i, mid - (i > 1 ? 1 : 0), 0, i === 3 ? f.side : f.fin);
  const top = f.shape.indexOf(Math.max(...f.shape));
  for (let i = 0; i < 5; i++) c.box(x0 - top - i, mid + f.shape[Math.min(n - 1, top + i)] + 1, 0, x0 - top - i, mid + f.shape[Math.min(n - 1, top + i)] + 3 - (i >> 1), 0, f.fin);
  const b = Math.round(f.shape[top] * (f.fat ?? 0.6)) + 1;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) c.box(x0 - top - i, mid - 1 - i, s * b, x0 - top - i, mid - 1, s * b, f.fin).set(x0 - top - i, mid - 1 - i, s * (b + 1), f.fin);
  more?.(c);
};

const rod = (iron: boolean): Draw => (c) => {
  const [A, B, D] = iron ? [STEEL, 0xf6faff, 0x66758c] : [0xc8ae5e, 0xe6d284, 0x8a6a34];
  // The grip, then a whip that bends forward toward its tip.
  for (let y = -8; y <= 3; y++) c.box(0, y, 0, 1, y, 1, y % 3 === 0 ? 0x4e2d24 : 0x8a5230);
  c.box(-1, -9, -1, 2, -8, 2, iron ? GOLD : 0x4e2d24).box(-1, 4, -1, 2, 4, 2, iron ? GOLD : 0xd9432f);
  const bend = (y: number) => Math.round((Math.max(0, y - 6) / 20) ** 2 * 6);
  for (let y = 5; y <= 26; y++) c.box(0, y, bend(y), y < 17 ? 1 : 0, y, bend(y) + (y < 17 ? 1 : 0), y % 6 === 0 ? D : y % 6 === 1 ? B : A);
  for (const y of [10, 18, 26]) c.box(0, y, bend(y) + 1, 0, y, bend(y) + 2, iron ? GOLD : 0xd9432f);
  // A reel on the side, with line on it and a handle.
  c.box(2, 0, -1, 4, 4, 3, iron ? 0x3f5fa8 : 0xa87040).box(2, 1, 0, 4, 3, 2, 0xfff4e0).box(5, 2, 1, 5, 2, 1, GOLD).box(5, 2, 1, 6, 4, 1, iron ? GOLD : IRON).set(6, 5, 1, 0xd9432f);
  for (let y = 8; y <= 25; y += 1) if (y % 2) c.set(0, y, bend(y) + 2, 0xfff4e0);
};

/** Bobs on the water with its red half up. */
export const bobber: Draw = (c) => {
  [2, 3, 3].forEach((w, y) => c.slab(y, w, -w, w, 2, 0xfff4e0));
  [3, 3, 2].forEach((w, y) => c.slab(y + 3, w, -w, w, 2, y === 0 ? 0x8e2c38 : 0xe8483c));
  return c.box(-1, 6, 0, 0, 9, 0, GOLD).box(-2, 4, 2, -1, 5, 3, 0xffb0a0);
};

/** Something served in a turned wooden bowl. */
const bowl = (soup: number, lit: number, more: Draw): Draw => (c) => {
  [4, 6, 7, 8, 8].forEach((w, y) => c.slab(y, w, -w, w, 3, y === 4 ? 0xe0a868 : y === 0 ? 0x6b3f28 : 0xb0703c));
  c.paint((x, y, z, k) => (k === 0xb0703c && (y === 2 || (x + z * 2 + 60) % 7 === 0) ? 0x8a5230 : null));
  c.slab(4, 7, -7, 7, 3, soup).slab(5, 8, -8, 8, 3, 0xe0a868).slab(5, 7, -7, 7, 3, soup);
  c.paint((x, y, z, k) => (y === 5 && k === soup && grain(x >> 1, 3, z >> 1) < 22 ? lit : null));
  more(c);
};
const plate = (rim: number, more: Draw): Draw => (c) => {
  c.slab(0, 5, -5, 5, 2, 0x8c93ac).slab(1, 9, -7, 7, 4, 0xf4ecd8).slab(2, 9, -7, 7, 4, rim).slab(2, 8, -6, 6, 4, 0xfff8ea);
  more(c);
};
const leaf = (c: Carve, x: number, y: number, z: number) => c.box(x, y, z, x + 2, y, z + 1, 0x8cc65a).set(x + 1, y, z, 0x5f9e40).set(x + 3, y, z, 0x5f9e40);

export const LARDER: Record<string, Draw> = {
  rod1: rod(false),
  rod2: rod(true),
  minnow: fish({ shape: [1, 2, 3, 3, 3, 3, 2, 2, 1, 1, 1], back: 0x6f8a4a, side: 0xb4c46a, belly: 0xfff0cc, fin: 0xe08848, spark: 0x8fa656 }),
  glowfin: fish({ shape: [2, 4, 5, 5, 5, 4, 3, 2, 1, 1], back: 0x1f5a68, side: 0x2f9c96, belly: 0x9be8d4, fin: 0x74e6d0 + GLOW, spark: 0xb8fff0 + GLOW, eye: 0xfff0a0 + GLOW }, (c) => {
    // A lamp of its own, on a stalk.
    c.box(3, 12, 0, 3, 14, 0, 0x1f5a68).box(4, 15, 0, 6, 15, 0, 0x1f5a68).box(7, 13, -1, 8, 14, 1, 0xd4fff0 + GLOW);
  }),
  char: fish({ shape: [2, 3, 4, 4, 4, 4, 4, 3, 3, 2, 1, 1], back: 0x4f7ab8, side: 0xa8d4f4, belly: 0xffffff, fin: 0xe06a7c, spark: 0x7fb0e0 }, (c) => {
    for (const [x, h] of [[-3, 2], [-1, 4], [1, 3]]) c.box(x, 9, 0, x, 9 + h, 0, 0xe4f8ff + GLOW);
  }),
  moonray: (c) => {
    // Flat and wide: two wings, a pale crescent on its back and a long whip.
    for (let x = -7; x <= 7; x++) for (let z = -9; z <= 9; z++) {
      const d = Math.abs(x) * 1.2 + Math.abs(z);
      if (d > 10) continue;
      const lift = Math.abs(z) > 6 ? 2 : Math.abs(z) > 3 ? 1 : 0;
      c.box(x, 2 + lift, z, x, (d < 5 ? 5 : 3) + lift, z, d > 8.5 ? 0xd8a0ff : 0x6a4ab0).set(x, 2 + lift, z, 0xe8dcff);
      const r = Math.hypot(x + 1, z), q = Math.hypot(x - 1, z);
      if (r < 4.2 && q > 3.2) c.set(x, (d < 5 ? 5 : 3) + lift, z, 0xfff4ff + GLOW);
    }
    for (let i = 0; i < 9; i++) c.box(-8 - i, 3 + (i >> 2), Math.round(Math.sin(i * 0.8)), -8 - i, 3 + (i >> 2), Math.round(Math.sin(i * 0.8)), i > 6 ? 0xff9cf0 + GLOW : 0x4c3488);
    c.pair(0, 0, 0, 0, 0, 0, -1);
    for (const z of [-2, 2]) c.box(6, 5, z, 6, 6, z, 0xffffff).set(7, 5, z, INK);
  },
  eel: (c) => {
    // Coiled like something still thinking about biting.
    for (let k = 0; k <= 46; k++) {
      const a = k * 0.17;
      const x = Math.round(Math.cos(a) * (8 - k * 0.06)), z = Math.round(Math.sin(a) * (7 - k * 0.06));
      const y = Math.round(k * 0.17);
      const w = k < 6 ? 0 : k > 40 ? 2 : 1;
      c.box(x - w, y, z - w, x + w, y + 1 + w, z + w, k % 5 === 0 ? 0xff8a2a + GLOW : 0x4a2c34).box(x, y + 2 + w, z, x, y + 2 + w, z, k % 5 === 0 ? 0xffd070 + GLOW : 0xc0402a);
    }
    c.box(1, 8, 4, 6, 11, 8, 0x5c3840).box(2, 8, 9, 5, 9, 9, 0xff7a22 + GLOW).set(2, 11, 9, 0xffe6b0 + GLOW).set(5, 11, 9, 0xffe6b0 + GLOW);
  },
  king: fish({ shape: [2, 4, 5, 6, 6, 6, 6, 5, 4, 3, 2, 2, 1], back: 0xb06e1c, side: 0xf6b834, belly: 0xfff6c4, fin: 0xd9432f, spark: 0xffec90 + GLOW, eye: 0xfff4e0 }, (c) => {
    // It is blind, and it has a crown.
    c.box(1, 13, -2, 5, 14, 2, GOLD).box(2, 13, -1, 4, 15, 1, -1);
    for (const [x, z] of [[1, -2], [5, -2], [1, 2], [5, 2], [3, 2], [3, -2]]) c.box(x, 15, z, x, 16, z, PALE);
    c.set(3, 14, 3, 0xff5a80 + GLOW).set(5, 14, 2, 0x74f0e0 + GLOW);
  }),
  stew: bowl(0xb8642c, 0xe08a40, (c) => {
    c.box(-4, 6, -3, -1, 7, 0, 0x2fa8a0).box(-3, 8, -2, -2, 8, -1, 0xd4fff0 + GLOW).box(2, 6, 1, 5, 7, 3, 0xfff0cc).box(2, 8, 1, 4, 8, 2, 0xb4c46a).box(1, 6, -5, 3, 6, -3, 0xf59450);
    leaf(c, -5, 6, 3);
  }),
  broth: bowl(0x2f9c96, 0x74e6d0 + GLOW, (c) => {
    c.box(-3, 6, -2, 2, 7, 1, 0x9be8d4).box(-3, 8, -2, 1, 8, 0, 0xb8fff0 + GLOW).box(3, 6, 2, 5, 7, 4, 0xffb42a).set(4, 8, 3, 0xfff6c0 + GLOW).box(-5, 6, 3, -3, 6, 5, 0xffdc60);
    leaf(c, 0, 6, 4);
  }),
  roast: plate(0x4f7ab8, (c) => {
    c.box(-6, 3, -2, 4, 5, 2, 0xe8a87c).box(-6, 6, -1, 4, 6, 1, 0xa8d4f4).box(5, 3, -1, 7, 5, 1, 0xd8845c).box(-8, 3, -3, -7, 5, 3, 0xe06a7c);
    c.paint((x, y, _z, k) => (k === 0xe8a87c && (x + y + 30) % 4 === 0 ? 0x9c5434 : null)).set(6, 5, 2, INK);
    c.box(-3, 3, 4, 2, 4, 5, 0x4f9a54).box(3, 3, 3, 5, 4, 5, 0x86cc72).box(-1, 7, -1, 1, 7, 1, 0xffffff);
  }),
  pie: (c) => {
    c.slab(0, 7, -7, 7, 3, 0x8c5a30).slab(1, 8, -8, 8, 3, 0xb87c40).slab(2, 9, -9, 9, 4, 0xd8a058).slab(3, 9, -9, 9, 4, 0xf0c078).slab(4, 8, -8, 8, 4, 0x8450d0);
    c.paint((x, y, z, k) => (y === 4 && k === 0x8450d0 ? ((x + 40) % 5 < 2 || (z + 40) % 5 < 2 ? 0xf0c078 : grain(x, 1, z) < 25 ? 0xd8a0ff + GLOW : null) : y === 3 && (x * 3 + z * 5 + 90) % 4 === 0 ? 0xffe0a8 : null));
    // A moon cut from the same dough.
    for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (Math.hypot(x, z) < 4.3 && Math.hypot(x - 2, z - 1) > 3.2) c.box(x, 5, z, x, 6, z, 0xfff0c0);
  },
  skewer: plate(0xd9432f, (c) => {
    for (const [z, y] of [[-3, 3], [2, 3], [0, 6]]) {
      c.box(-10, y + 1, z, 10, y + 1, z, 0xe6b880);
      for (let i = 0; i < 4; i++) c.box(-7 + i * 4, y, z - 1, -5 + i * 4, y + 2, z + 1, i % 2 ? 0x86cc72 : 0x9c3424).box(-7 + i * 4, y + 2, z - 1, -6 + i * 4, y + 2, z, i % 2 ? 0x4f9a54 : 0xff8a2a + GLOW);
    }
  }),
  feast: plate(GOLD, (c) => {
    c.box(-7, 3, -3, 5, 6, 3, 0xf6b834).box(-6, 7, -2, 4, 8, 2, 0xffd860).box(6, 3, -2, 8, 6, 2, 0xe89a28).box(-9, 3, -1, -8, 7, 1, 0xd9432f);
    c.paint((x, y, z, k) => (k === 0xf6b834 && (x + y + z + 40) % 4 === 0 ? 0xffec90 + GLOW : null));
    c.set(7, 6, 2, INK).box(1, 9, -2, 4, 10, 2, GOLD).box(2, 9, -1, 3, 11, 1, -1).set(1, 11, 2, PALE).set(4, 11, 2, PALE).set(1, 11, -2, PALE).set(4, 11, -2, PALE);
    c.box(-6, 3, 4, -4, 5, 6, 0xff4a78 + GLOW).box(0, 3, 4, 2, 4, 6, 0x2fa8a0).set(1, 5, 5, 0xd4fff0 + GLOW).box(-2, 3, 5, -1, 4, 6, 0xffb42a);
    leaf(c, 3, 3, 5);
    leaf(c, -5, 9, -1);
  }),
};
