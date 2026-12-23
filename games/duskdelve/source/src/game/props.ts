import * as THREE from 'three';
import { Carve } from '../engine/carve';
import { GLOW } from '../engine/voxel';
import { geo, VOXEL } from './models';

// Everything in a room that is not alive, in the same fine voxels as the heroes.

const FINE = (VOXEL * 2) / 3;
const grain = (x: number, y: number, z: number) => (((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) >>> 0) % 97;
const GOLD = 0xe0a53c;
const PALE = 0xffdf96;
const IRON = 0x565b6c;
const INK = 0x1c1420;

export const propGeo = (key: string, draw: (c: Carve) => unknown): THREE.BufferGeometry =>
  geo(`prop-${key}`, () => {
    const c = new Carve();
    draw(c);
    return c.build(FINE);
  });

/** Break one colour up into itself, a lighter chip and a darker one. */
const mottle = (c: Carve, base: number, lit: number, dark: number, much = 9) => c.paint((x, y, z, k) => (k !== base ? null : grain(x, y, z) < much ? lit : grain(x, y, z) > 97 - much ? dark : null));
/** Boards running left to right, with nail heads and grain. */
const planks = (c: Carve, wood: number, dark: number, lit: number, every: number, from = 0) =>
  c.paint((x, y, z, k) => {
    if (k !== wood) return null;
    const row = (((y - from) % every) + every) % every;
    return row === every - 1 ? dark : grain(x >> 2, y, z >> 2) < 14 ? lit : grain(x >> 1, y, z >> 1) > 90 ? dark : null;
  });

/** A stone, roughly boxy, with a lit top. */
function rock(c: Carve, x: number, z: number, w: number, d: number, h: number, base: number, lit: number, dark: number) {
  for (let y = 0; y < h; y++) {
    const s = Math.round((y * y) / (h + 1));
    for (let a = -w + s; a <= w - s; a++) for (let b = -d + s; b <= d - s; b++) if (w - s - Math.abs(a) + (d - s - Math.abs(b)) > 0) c.set(x + a, y, z + b, y === h - 1 ? lit : grain(x + a, y, z + b) < 10 ? lit : y === 0 || grain(x + a, y, z + b) > 88 ? dark : base);
  }
}

// ------------------------------------------------------------ zone scenery

type Draw = (c: Carve) => unknown;
export const SCENERY: Draw[][] = [
  // Mosswell: broken colonnade, ferns, glowcaps, mossy rubble.
  [
    (c) => {
      const S = 0x8f8c78;
      c.slab(0, 7, -7, 7, 1, 0x6d6b5b).slab(1, 7, -7, 7, 1, 0x7c7a68).slab(2, 7, -7, 7, 2, 0x8a8874).slab(3, 6, -6, 6, 2, 0x6d6b5b);
      for (let y = 4; y <= 28; y++) c.slab(y, 5, -5, 5, 2, S);
      // Flutes, drum joints, and a crack that runs down it.
      c.paint((x, y, z, k) => (k !== S ? null : y === 12 || y === 20 ? 0x625f50 : (Math.abs(x) === 5 && Math.abs(z) % 2 === 1) || (Math.abs(z) === 5 && Math.abs(x) % 2 === 1) ? 0x757260 : null));
      mottle(c, S, 0xa3a08a, 0x7c7a68, 7);
      let q = 2;
      for (let y = 27; y > 13; y--) { q += (grain(y, 3, 1) % 3) - 1; q = Math.max(-3, Math.min(4, q)); c.set(q, y, 5, 0x4d4b40); }
      c.slab(29, 6, -6, 6, 2, 0x6d6b5b).slab(30, 7, -7, 7, 2, 0x8a8874).slab(31, 7, -7, 7, 1, 0x9d9a84).slab(32, 7, -7, 7, 1, 0x8a8874);
      // The top is chipped at one corner and overgrown everywhere else.
      for (let x = 3; x <= 7; x++) for (let z = -7; z <= -3; z++) if (x - z > 9) c.box(x, 29, z, x, 32, z, -1);
      c.paint((x, y, z) => (y === 32 && grain(x >> 1, y, z >> 1) < 74 ? (grain(x, y, z) < 40 ? 0x86b45a : 0x5f9444) : null));
      for (const [x, z, n] of [[7, 2, 9], [7, 3, 14], [7, 5, 6], [3, 7, 12], [2, 7, 7], [-2, 7, 10], [-6, 7, 5], [-7, -3, 11], [-7, 0, 7], [-4, -7, 9], [1, -7, 6]]) for (let i = 0; i < n; i++) c.set(x + (x === 7 ? 1 : x === -7 ? -1 : 0), 32 - i, z + (z === 7 ? 1 : z === -7 ? -1 : 0), i % 3 === 2 ? 0x9ad066 : 0x5f9444);
      rock(c, 6, 5, 3, 3, 4, 0x7c7a68, 0x86b45a, 0x5d5b4c);
    },
    (c) => {
      // Fern: arching fronds from one root, two of them flowering.
      const G = [0x5d9440, 0x6fae4a, 0x8cc65a];
      [[1, 0, 7], [0.7, 0.7, 6], [0, 1, 7], [-0.7, 0.7, 5], [-1, 0, 6], [-0.6, -0.8, 7], [0.2, -1, 5], [0.8, -0.6, 6]].forEach(([dx, dz, n], i) => {
        for (let k = 0; k < n; k++) {
          const x = Math.round(dx * k);
          const z = Math.round(dz * k);
          const y = Math.round(1 + 1.9 * k - 0.24 * k * k + (i % 3));
          c.box(x, Math.max(0, y - 1), z, x, y, z, G[i % 3]);
          if (k > 1 && k < n - 1) c.set(x + Math.round(dz), y, z - Math.round(dx), G[(i + 1) % 3]).set(x - Math.round(dz), y, z + Math.round(dx), G[(i + 1) % 3]);
        }
      });
      return c.box(0, 0, 0, 0, 9, 0, G[0]).box(-1, 10, 0, 1, 10, 0, 0xffd6ea).box(0, 10, -1, 0, 10, 1, 0xffd6ea).set(0, 11, 0, 0xffc53a).box(2, 0, 2, 2, 6, 2, G[0]).set(2, 7, 2, 0xffd6ea).set(3, 7, 2, 0xff9ac4);
    },
    (c) => {
      const cap = (x: number, z: number, h: number, r: number) => {
        c.box(x, 0, z, x + 1, h, z + 1, 0xe6d3a8).set(x, 1, z + 1, 0xc4ae84);
        for (let k = 0; k <= 2; k++) for (let a = -r + k; a <= r + 1 - k; a++) for (let b = -r + k; b <= r + 1 - k; b++) if (!((a === -r + k || a === r + 1 - k) && (b === -r + k || b === r + 1 - k))) c.set(x + a, h + 1 + k, z + b, k === 0 ? 0x2f9c88 : grain(x + a, h + k, z + b) < 16 ? 0xc4ffe6 + GLOW : k === 2 ? 0x74e6c8 : 0x46c4a8);
        c.box(x, h, z, x + 1, h, z + 1, 0x8affd8 + GLOW);
      };
      cap(-2, -1, 7, 3);
      cap(3, 2, 3, 2);
      cap(-4, 4, 2, 1);
      return c.box(1, 0, -3, 2, 0, -2, 0x5f9444).box(-1, 0, 3, 1, 0, 5, 0x5f9444).set(5, 0, -1, 0x86b45a);
    },
    (c) => {
      rock(c, -1, 0, 5, 4, 5, 0x7c7a68, 0x86b45a, 0x5d5b4c);
      rock(c, 5, 3, 2, 3, 3, 0x8a8874, 0x9d9a84, 0x625f50);
      rock(c, -4, 5, 2, 1, 2, 0x8a8874, 0x9d9a84, 0x625f50);
      return c.box(1, 5, -1, 1, 7, -1, 0x6fae4a).set(2, 7, -1, 0x9ad066).set(-3, 5, 1, 0xffd6ea);
    },
  ],
  // Ember Hollows: basalt columns, vents, crystal, slag.
  [
    (c) => {
      // A bundle of hexagonal-ish basalt columns, broken off at different heights.
      const cols: [number, number, number][] = [[-3, -3, 36], [3, -4, 29], [-5, 3, 24], [1, 2, 33], [6, 2, 17], [-1, 6, 12], [5, 6, 7]];
      cols.forEach(([x, z, h], i) => {
        const base = [0x4b3f4e, 0x544656, 0x433846][i % 3];
        for (let y = 0; y < h; y++) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (Math.abs(a) + Math.abs(b) < 5) c.set(x + a, y, z + b, y === h - 1 ? 0x7a6878 : (y + i * 3) % 9 === 0 ? 0x33293a : grain(x + a, y, z + b) < 7 ? 0x6b5a6a : base);
      });
      // Heat in the joints, near the floor only.
      return c.paint((x, y, z, k) => (y < 15 && (x * 5 + z * 3 + 90) % 11 === 0 && grain(x, y >> 1, z) < 60 - y * 3 ? (y < 5 ? 0xff7a22 + GLOW : 0xd8501c) : k));
    },
    (c) => {
      // A vent, crusted round the lip.
      for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) {
        const r = Math.max(Math.abs(x), Math.abs(z)) + Math.min(Math.abs(x), Math.abs(z)) * 0.45 + (grain(x, 1, z) % 3) * 0.3;
        if (r > 7) continue;
        if (r > 3.4) c.box(x, 0, z, x, r > 5.6 ? 0 : r > 4.6 ? 1 : 2, z, grain(x, 0, z) < 25 ? 0x6b5a6a : 0x3f3340);
        else c.set(x, 0, z, r < 1.6 ? 0xffc14a + GLOW : 0xf2682a);
      }
      return c.box(-1, 1, 0, -1, 1, 0, 0xffc14a + GLOW).box(-6, 0, 1, -7, 1, 2, 0xd8a040).box(5, 1, -3, 5, 2, -3, 0xe8c860);
    },
    (c) => {
      const shard = (x: number, z: number, h: number, w: number, lean: number) => {
        for (let y = 0; y < h; y++) {
          const s = y > h - 3 ? Math.max(0, w - (y - h + 3)) : w;
          const o = Math.round(y * lean);
          for (let a = 0; a <= s; a++) for (let b = 0; b <= s; b++) c.set(x + a + o, y, z + b, a === 0 ? 0x4a9a98 : b === s ? 0x9ae4d8 : 0x66bcb4);
        }
        c.set(x + Math.round((h - 1) * lean), h, z, 0xd8fff6 + GLOW);
      };
      shard(-1, -1, 13, 2, 0);
      shard(2, 1, 8, 2, 0.35);
      shard(-4, 1, 7, 1, -0.3);
      shard(0, 3, 5, 1, 0.1);
      return rock(c, 0, -3, 4, 2, 2, 0x4b3f4e, 0x6b5a6a, 0x33293a);
    },
    (c) => {
      rock(c, -1, 0, 5, 4, 5, 0x4b3f4e, 0x6b5a6a, 0x33293a);
      rock(c, 5, 3, 2, 2, 3, 0x544656, 0x7a6878, 0x33293a);
      return c.box(-5, 0, 5, -2, 0, 6, 0x3f3340).set(-3, 1, 4, 0xff7a22 + GLOW).set(-2, 1, 4, 0xd8501c).set(1, 2, 4, 0xd8501c).set(1, 3, 4, 0xff7a22 + GLOW);
    },
  ],
  // Rimebound: ice spires, headstones, grave candles, drifts.
  [
    (c) => {
      const spire = (x: number, z: number, h: number, w: number, lx: number, lz: number) => {
        for (let y = 0; y < h; y++) {
          const s = Math.round(w * (1 - (y / h) ** 1.4));
          const ox = x + Math.round(lx * y);
          const oz = z + Math.round(lz * y);
          for (let a = -s; a <= s; a++) for (let b = -s; b <= s; b++) if (Math.abs(a) + Math.abs(b) <= s * 1.5) c.set(ox + a, y, oz + b, a + b === s ? 0xe6f8ff : a > b ? 0x6cb4e2 : grain(ox + a, y >> 2, oz + b) < 14 ? 0xbfe8fc : 0x8ed0f2);
        }
      };
      spire(-1, -2, 40, 5, 0, 0);
      spire(4, 2, 25, 4, 0.12, 0.04);
      spire(-5, 3, 18, 3, -0.1, 0.06);
      spire(1, 6, 11, 2, 0.05, 0.1);
      return c.paint((x, y, z, k) => (y < 3 && grain(x, y, z) < 50 ? 0xf0f8ff : k)).slab(0, 7, -6, 7, 5, 0xe4f0fa);
    },
    (c) => {
      const S = 0x7a88a6;
      c.slab(0, 7, -3, 4, 1, 0xdcebf7).slab(1, 6, -2, 3, 1, 0x5a6786);
      for (let y = 2; y <= 13; y++) c.box(y > 12 ? -3 : y > 10 ? -4 : -5, y, -1, y > 12 ? 3 : y > 10 ? 4 : 5, y, 1, S);
      mottle(c, S, 0x97a4c0, 0x66738f, 8);
      // Carving, a crack, snow on the shoulders, a wreath somebody still brings.
      c.box(0, 5, 2, 0, 11, 2, 0x49567a).box(-2, 9, 2, 2, 9, 2, 0x49567a).box(-3, 3, 2, 3, 3, 2, 0x49567a);
      for (const [x, y] of [[4, 11], [3, 10], [4, 9], [3, 8], [4, 7]]) c.set(x, y, 1, 0x3c4766);
      c.box(-3, 14, -1, 3, 14, 1, 0xf0f8ff).pair(4, 13, -1, 4, 13, 1, 0xf0f8ff).pair(5, 11, -1, 5, 11, 1, 0xf0f8ff);
      return c.box(-4, 1, 3, -1, 1, 4, 0x4f8a5c).set(-3, 2, 4, 0xd84a5a).set(-1, 2, 3, 0xd84a5a).set(-4, 2, 3, 0x6fae6a);
    },
    (c) => {
      for (const [x, z, h, w] of [[-3, -1, 8, 2], [1, 1, 5, 2], [-1, 4, 3, 1], [3, -3, 3, 1]]) {
        c.box(x, 0, z, x + w, h, z + w, 0xe9e2d0).box(x + w, 0, z, x + w, h - 2, z, 0xcfc6b0).set(x, h - 1, z + w, 0xfffaf0).box(x - 1, 0, z, x, 0, z + w + 1, 0xd8cfba).set(x, h, z, -1);
        c.set(x + (w >> 1), h + 1, z + (w >> 1), INK).box(x + (w >> 1), h + 2, z + (w >> 1), x + (w >> 1), h + 3, z + (w >> 1), 0x8fe6ff + GLOW).set(x + (w >> 1), h + 4, z + (w >> 1), 0xe0faff + GLOW);
      }
      return c;
    },
    (c) => {
      rock(c, 0, 0, 7, 5, 4, 0xd4e4f2, 0xf4faff, 0xa9c2dc);
      rock(c, 4, 4, 4, 3, 2, 0xd4e4f2, 0xf4faff, 0xa9c2dc);
      return c.box(-3, 3, 1, -3, 7, 1, 0x5a4a44).box(-2, 6, 1, -1, 6, 1, 0x5a4a44).set(-1, 7, 1, 0x5a4a44).set(-4, 5, 1, 0x5a4a44);
    },
  ],
];

export const torchGeo = (zone: number, hex: number) =>
  propGeo(`torch-${zone}`, (c) => {
    c.box(-1, 0, 0, 1, 7, 0, IRON).box(0, 1, 1, 0, 2, 2, IRON).box(0, 2, 2, 0, 6, 3, 0x5a3b25);
    c.box(-2, 7, 1, 2, 8, 5, GOLD).box(-1, 8, 2, 1, 8, 4, INK).set(-2, 9, 1, GOLD).set(2, 9, 1, GOLD).set(-2, 9, 5, GOLD).set(2, 9, 5, GOLD).set(0, 7, 5, PALE);
    return c.box(-1, 9, 2, 1, 11, 4, hex + GLOW).box(0, 12, 2, 1, 13, 3, hex + GLOW).box(0, 10, 3, 0, 12, 4, 0xffe6b0 + GLOW).set(0, 14, 3, 0xffe6b0 + GLOW).set(-1, 12, 4, hex + GLOW);
  });

export const gateGeo = () =>
  propGeo('gate', (c) => {
    for (let x = -24; x <= 24; x += 4) c.box(x, 0, 0, x + 1, 24, 1, IRON).box(x, 0, 1, x, 24, 1, 0x7c8296).box(x, 25, 0, x + 1, 26, 1, GOLD).set(x, 27, 0, PALE);
    for (const y of [5, 17]) {
      c.box(-24, y, -1, 25, y + 2, 2, 0x353a4c).box(-24, y + 2, -1, 25, y + 2, 2, 0x4c5268);
      for (let x = -24; x <= 25; x += 4) c.set(x, y + 1, 3, GOLD);
    }
    // The lock: a red eye on a plate.
    return c.box(-4, 8, -1, 5, 16, 2, 0x353a4c).box(-3, 9, 3, 4, 15, 3, GOLD).box(-2, 10, 3, 3, 14, 3, INK).box(-1, 11, 4, 2, 13, 4, 0xff4a4a + GLOW).box(0, 11, 5, 1, 13, 5, 0x5a0a18);
  });

// ----------------------------------------------------------------- objects

export const crateGeo = () =>
  propGeo('crate', (c) => {
    const W = 0xa8743f;
    c.box(-7, 0, -7, 7, 14, 7, W);
    c.paint((x, y, z) => {
      const edge = +(Math.abs(x) >= 6) + +(y <= 1 || y >= 13) + +(Math.abs(z) >= 6);
      if (edge >= 2) return grain(x >> 1, y >> 1, z >> 1) < 16 ? 0x8a5c33 : 0x74492a;
      const u = Math.abs(x) === 7 ? z : x;
      const v = y === 14 || y === 0 ? z : y - 7;
      return Math.abs(u - v) <= 1 ? 0x8a5c33 : (v + 70) % 4 === 3 ? 0x83592f : grain(x, y >> 2, z) < 10 ? 0xc08a50 : W;
    });
    for (const x of [-6, 6]) for (const y of [1, 13]) for (const s of [-8, 8]) c.set(x, y, s, 0xc4ccd8).set(s, y, x, 0xc4ccd8);
    // A stencil nobody can read any more.
    return c.box(-2, 9, 8, 2, 9, 8, 0x5a3820).box(0, 5, 8, 0, 9, 8, 0x5a3820).set(-7, 14, 7, -1).set(-7, 14, 6, -1).set(7, 14, -7, -1);
  });

const WOODS = [
  { wood: 0x8a5c38, dark: 0x5f3c22, lit: 0xa8764a, trim: IRON, edge: 0x8b92a6, gem: 0xffc53a },
  { wood: 0x4a68a4, dark: 0x30457a, lit: 0x6888c4, trim: GOLD, edge: PALE, gem: 0x6fe3ff },
  { wood: 0x74489e, dark: 0x4c2c70, lit: 0x9668c4, trim: GOLD, edge: PALE, gem: 0xff5a8a },
];
/** Hinge line of the lid, in world units from the middle of the chest. */
export const LID_AT = { y: 9 * FINE, z: -6 * FINE };
export const chestGeo = (tier: number) =>
  propGeo(`chest-${tier}`, (c) => {
    const { wood, dark, lit, trim, edge, gem } = WOODS[tier];
    c.box(-9, 1, -6, 9, 8, 6, wood);
    planks(c, wood, dark, lit, 4, 1);
    c.pair(8, 0, -7, 10, 8, 7, trim).pair(10, 0, -7, 10, 0, 7, edge).box(-9, 1, -7, 9, 2, 7, trim).box(-7, 2, 7, 7, 2, 7, edge);
    for (const y of [1, 4, 7]) c.pair(9, y, 8, 9, y, 8, edge);
    // What you see when it opens.
    c.box(-7, 5, -4, 7, 8, 4, -1).box(-7, 4, -4, 7, 4, 4, GOLD);
    for (let x = -7; x <= 7; x++) for (let z = -4; z <= 4; z++) c.box(x, 5, z, x, 4 + (grain(x, tier, z) % 4), z, grain(x, 7, z) < 22 ? PALE : GOLD);
    c.set(-3, 8, 1, gem + GLOW).set(-2, 8, 1, gem + GLOW).set(4, 8, -2, 0x6fe3ff).box(1, 7, 2, 2, 8, 2, 0xff4a5a);
    c.box(-2, 5, 7, 2, 8, 8, trim).box(-1, 6, 9, 1, 7, 9, INK);
    if (tier) c.pair(5, 4, 7, 6, 6, 7, trim).pair(5, 5, 8, 5, 5, 8, gem);
    if (tier === 2) c.pair(11, 3, -1, 12, 4, 1, GOLD).pair(9, 0, 6, 11, 1, 8, PALE);
    return c;
  });
export const lidGeo = (tier: number) =>
  propGeo(`lid-${tier}`, (c) => {
    const { wood, dark, lit, trim, edge, gem } = WOODS[tier];
    [[0, 0, 12], [1, 0, 12], [2, 0, 12], [3, 1, 11], [4, 2, 10], [5, 4, 8]].forEach(([y, a, b]) => c.box(-9, y, a, 9, y, b, wood).pair(8, y, a - 1, 10, y, b + 1, trim));
    c.paint((x, y, z, k) => (k !== wood ? null : z % 4 === 0 ? dark : grain(x >> 2, y, z) < 14 ? lit : null));
    c.pair(8, 6, 4, 10, 6, 8, edge).box(-9, 0, 13, 9, 0, 13, trim).pair(3, 1, 12, 4, 5, 12, dark);
    c.box(-1, 5, 3, 1, 6, 9, trim).box(-2, 0, 13, 2, 3, 14, trim).box(-1, 1, 15, 1, 2, 15, gem + GLOW).box(-7, 0, 1, 7, 2, 11, -1);
    if (tier === 2) c.box(-3, 6, 4, 3, 7, 8, GOLD).box(-3, 8, 4, -3, 9, 8, PALE).box(3, 8, 4, 3, 9, 8, PALE).box(0, 8, 5, 0, 10, 7, gem + GLOW);
    return c;
  });

export const rugGeo = () =>
  propGeo('rug', (c) => {
    for (let x = -10; x <= 10; x++) for (let z = -10; z <= 10; z++) {
      const r = Math.max(Math.abs(x), Math.abs(z));
      const d = Math.abs(x) + Math.abs(z);
      c.set(x, 0, z, r === 10 ? ((x + z + 40) % 2 ? 0x93381f : PALE) : r === 9 ? 0x7c2c1a : r === 8 ? (d % 4 < 2 ? GOLD : 0x93381f) : r === 7 ? 0x7c2c1a : d < 4 ? PALE : d < 6 ? 0x2f6f78 : d === 8 ? GOLD : 0xb84a28);
    }
    for (let x = -10; x <= 10; x += 2) c.set(x, 0, 11, 0xe8d8b0).set(x, 0, -11, 0xe8d8b0);
    return c;
  });

export const portalGeo = () =>
  propGeo('portal', (c) => {
    const S = 0x8a8874;
    for (let z = -20; z <= 20; z++)
      for (let x = -20; x <= 20; x++) {
        const d = Math.hypot(x, z);
        const a = Math.atan2(z, x);
        if (d > 20.4) continue;
        if (d > 16.4) c.box(x, 0, z, x, d > 19.4 ? 1 : 2, z, Math.abs(((a / Math.PI) * 6 + 60) % 1) < 0.06 ? 0x55533f : grain(x, 1, z) < 14 ? 0xa3a08a : S);
        else if (d > 15.4) c.box(x, 0, z, x, 1, z, GOLD);
        else c.set(x, 0, z, Math.sin(a * 3 + d * 0.55) > 0.25 ? (d < 5 ? 0xfff0b0 + GLOW : (x + z) % 2 ? 0xffb83a + GLOW : 0xe88a2a) : d < 3 ? 0xfff0b0 + GLOW : grain(x, 2, z) < 6 ? 0xb890e0 : 0x2a1a38);
      }
    // Runes set into the ring.
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.26;
      const [x, z] = [Math.round(Math.cos(a) * 18), Math.round(Math.sin(a) * 18)];
      c.box(x - 1, 2, z - 1, x + 1, 2, z + 1, 0x4a4838).set(x, 3, z, 0xffd45a + GLOW).set(x + 1, 2, z, 0xffd45a + GLOW).set(x, 2, z - 1, 0xffd45a + GLOW);
    }
    return c;
  });

export const campfireGeo = () =>
  propGeo('campfire', (c) => {
    c.slab(0, 7, -7, 7, 4, 0x2a2024);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      rock(c, Math.round(Math.cos(a) * 9), Math.round(Math.sin(a) * 9), 2 + (i % 2), 2, 3 + (i % 3 === 0 ? 1 : 0), [0x7c7a68, 0x6d6b5b, 0x8a8874][i % 3], 0xa3a08a, 0x4a4840);
    }
    // Crossed logs with pale cut ends, coals underneath.
    c.paint((x, y, z, k) => (y === 0 && k === 0x2a2024 && grain(x, 0, z) < 30 ? 0xd8501c : null));
    c.box(-8, 1, -2, 8, 3, 0, 0x6b4630).pair(8, 1, -2, 8, 3, 0, 0xd2a468).box(-1, 3, -8, 1, 5, 7, 0x5a3b25).box(-1, 3, 8, 1, 5, 8, 0xd2a468).box(-1, 3, -8, 1, 5, -8, 0xd2a468);
    c.paint((x, y, z, k) => ((k === 0x6b4630 || k === 0x5a3b25) && grain(x, y, z) < 14 ? 0x3a2418 : null));
    const tongue = (x: number, z: number, h: number, w: number) => {
      for (let y = 0; y < h; y++) {
        const s = Math.max(0, Math.round(w * (1 - (y / h) ** 1.6)));
        for (let a = -s; a <= s; a++) for (let b = -s; b <= s; b++) if (Math.abs(a) + Math.abs(b) <= s + 1) c.set(x + a, 4 + y, z + b, Math.abs(a) + Math.abs(b) < s && y < h * 0.55 ? 0xffc04a + GLOW : y > h * 0.7 ? 0xff9a3a + GLOW : 0xf2762a + GLOW);
      }
    };
    tongue(0, 0, 14, 3);
    tongue(3, 2, 9, 2);
    tongue(-3, 1, 10, 2);
    tongue(1, -3, 11, 2);
    return c.set(2, 20, 1, 0xffe08a + GLOW).set(-3, 16, -1, 0xffe08a + GLOW);
  });

/** The heart of a trial room: cold until somebody lights it. */
export const brazierGeo = (lit: boolean) =>
  propGeo(`brazier-${lit}`, (c) => {
    const S = 0x7c7486;
    c.slab(0, 9, -9, 9, 3, 0x575062).slab(1, 9, -9, 9, 3, S).slab(2, 7, -7, 7, 2, 0x575062);
    for (let y = 3; y <= 9; y++) c.slab(y, y < 5 || y > 8 ? 5 : 4, y < 5 || y > 8 ? -5 : -4, y < 5 || y > 8 ? 5 : 4, 1, S);
    mottle(c, S, 0x968ea2, 0x625b6e, 9);
    // Bands of gold with a rune on each face, claws that hold the bowl.
    c.box(-1, 5, 5, 1, 7, 5, GOLD).box(5, 5, -1, 5, 7, 1, GOLD).set(0, 6, 5, INK).set(5, 6, 0, INK);
    for (const [x, z] of [[6, 6], [-6, 6], [6, -6], [-6, -6]]) c.box(x, 8, z, x + Math.sign(x), 13, z + Math.sign(z), GOLD).box(x + Math.sign(x), 14, z + Math.sign(z), x + Math.sign(x), 16, z + Math.sign(z), PALE);
    [6, 7, 8, 8].forEach((w, i) => c.slab(10 + i, w, -w, w, 3, i === 3 ? 0x757b90 : IRON));
    for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) if (Math.abs(x) + Math.abs(z) < 10) c.box(x, 13, z, x, 13 + (grain(x, 4, z) % 2), z, lit && grain(x, 5, z) < 60 ? 0xff7a22 + GLOW : grain(x, 6, z) < 40 ? 0x3a3038 : 0x2a2024);
    if (!lit) return;
    for (const [x, z, h, w] of [[0, 0, 17, 4], [3, 2, 11, 2], [-3, 2, 12, 2], [2, -3, 12, 2], [-2, -3, 9, 2]])
      for (let y = 0; y < h; y++) {
        const s = Math.max(0, Math.round(w * (1 - (y / h) ** 1.7)));
        for (let a = -s; a <= s; a++) for (let b = -s; b <= s; b++) if (Math.abs(a) + Math.abs(b) <= s + 1) c.set(x + a, 14 + y, z + b, Math.abs(a) + Math.abs(b) < s && y < h * 0.5 ? 0xffc04a + GLOW : y > h * 0.7 ? 0xff9a3a + GLOW : 0xf2762a + GLOW);
      }
  });

/** A small stone altar with an offering bowl. */
export const altarGeo = () =>
  propGeo('altar', (c) => {
    const S = 0x9a94a8;
    c.slab(0, 8, -8, 8, 2, 0x6a6478).slab(1, 7, -7, 7, 2, S).slab(2, 6, -6, 6, 1, 0x6a6478);
    for (let y = 3; y <= 10; y++) c.slab(y, 5, -5, 5, 1, S);
    c.slab(11, 6, -6, 6, 1, 0x6a6478).slab(12, 7, -7, 7, 2, S).slab(13, 7, -7, 7, 2, 0xb8b2c6);
    mottle(c, S, 0xb8b2c6, 0x7c768a, 8);
    // A niche with a candle stub on the two faces the camera sees, and a gold dish on top.
    c.box(-2, 4, 5, 2, 9, 5, 0x3a3448).box(-1, 4, 5, 1, 6, 5, 0xf5ead0).set(0, 7, 5, 0xffb040 + GLOW).box(5, 4, -2, 5, 9, 2, 0x3a3448).box(5, 4, -1, 5, 6, 1, 0xf5ead0).set(5, 7, 0, 0xffb040 + GLOW);
    c.slab(14, 4, -4, 4, 2, GOLD).slab(15, 5, -5, 5, 2, PALE).slab(15, 3, -3, 3, 1, 0x8a5a28);
    return c.paint((x, y, z) => (y === 1 && grain(x, y, z) < 22 ? 0x6f9a58 : null));
  });
const SIGNS: Record<string, [string[], Record<string, number>]> = {
  fury: [['....w....', '...ww....', '...wr..r.', '.r.wrr.r.', '.rrwrrrr.', 'rrowwrror', 'rroowwror', '.rroowrr.', '..rrrrr..'], { r: 0xe8402c, o: 0xff9a3a + GLOW, w: 0xffe08a + GLOW }],
  stone: [['ggggggggg', 'gttttsssg', 'gtwtssssg', 'gttgggssg', 'gttgwgssg', 'gtsgggssg', '.gssssdg.', '..gssdg..', '...ggg...'], { g: 0xe0a53c, t: 0x7fe0d0, w: 0xeafffa + GLOW, s: 0x3f9f94, d: 0x2a6f6c }],
  gale: [['.......ww', '.....wwbw', '...wwbbw.', '.wwbbbww.', 'wwbbwwbw.', '.wwwbbw..', '..wbbww..', '..wwww...', '.gg......'], { w: 0xf2f8ff, b: 0x6fb4ff, g: 0xe0a53c }],
};
/** What floats over an altar. */
export const blessingGeo = (kind: string) =>
  propGeo(`blessing-${kind}`, (c) => {
    const [rows, key] = SIGNS[kind];
    rows.forEach((r, i) => [...r].forEach((ch, x) => ch !== '.' && c.box(x - 4, 9 - i, 0, x - 4, 9 - i, 1, key[ch])));
    return c;
  });

/** The box, and what lives in it. */
export const boxGeo = () =>
  propGeo('jack-box', (c) => {
    const [Y, R, B] = [0xf0b02c, 0xd9432f, 0x34548c];
    for (let y = 0; y <= 13; y++) c.box(-7, y, -7, 7, y, 7, y < 2 || y > 11 ? GOLD : Y);
    // Diamonds on every side, a star in the middle, brass corners.
    c.paint((x, y, z, k) => {
      if (k !== Y) return null;
      const u = Math.abs(z) === 7 ? x : z;
      if (Math.abs(u) + Math.abs(y - 6.5) < 3) return PALE;
      return (Math.floor((u + y + 40) / 4) + Math.floor((u - y + 60) / 4)) % 2 ? R : (u + 20) % 7 === 0 ? 0xffd662 : Y;
    });
    c.box(-6, 13, -6, 6, 13, 6, INK).box(-6, 12, -6, 6, 12, 6, B);
    for (const [x, z] of [[7, 7], [-7, 7], [7, -7], [-7, -7]]) c.box(x, 0, z, x, 13, z, 0xa9692a).set(x, 12, z, PALE);
    c.box(8, 5, -1, 9, 6, 0, IRON).box(10, 2, -1, 10, 6, 0, IRON).box(10, 1, -2, 12, 3, 1, R);
    // The lid, thrown open.
    return c.box(-7, 14, -9, 7, 26, -8, Y).paint((x, y, z, k) => (y < 14 || z > -8 || k !== Y ? null : Math.abs(x) === 7 || y === 26 ? GOLD : (x + y + 40) % 6 < 2 ? R : null));
  });
export const jackGeo = () =>
  propGeo('jack', (c) => {
    // Hangs from its own head: the spring below, the grin above.
    for (let y = -14; y <= -1; y++) {
      const [x, z] = [[-2, 0], [0, 2], [2, 0], [0, -2]][((y % 4) + 4) % 4];
      c.box(x - 1, y, z - 1, x + 1, y, z + 1, y % 2 ? 0xe2eaf2 : 0x8c98ac);
    }
    c.slab(0, 7, -5, 6, 3, 0xd9432f).slab(1, 8, -6, 7, 3, 0xfff0d4);
    for (let y = 2; y <= 10; y++) c.slab(y, 6, -5, 6, 1, 0xfff0d4);
    c.stamp(8, ['.kk.....kk.', '.kw.....kw.', '.kk.....kk.', 'rr.......rr', 'rkkkkkkkkkr', '.kwkwkwkwk.', '..kkkkkkk..'], { k: INK, w: 0xffffff, r: 0xf0705a }).box(-1, 5, 7, 1, 6, 8, 0xd9432f);
    // Three-pointed cap with bells.
    c.slab(11, 7, -6, 7, 2, 0x34548c).slab(12, 6, -5, 6, 2, 0xf0b02c).slab(13, 4, -4, 4, 1, 0xf0b02c);
    for (const d of [-1, 1]) for (let i = 0; i < 7; i++) c.box(d * (4 + i), 13 + Math.round(3 - ((i - 3) ** 2) / 3), -2, d * (4 + i), 15 + Math.round(3 - ((i - 3) ** 2) / 3), 1, d > 0 ? 0xd9432f : 0x34548c);
    c.pair(10, 9, -2, 12, 12, 1, PALE);
    return c.box(-1, 14, -1, 1, 19, 1, 0xf0b02c).box(-2, 20, -2, 2, 23, 2, PALE);
  });
/** One clockwork mouse, running. */
export const mouseGeo = () =>
  propGeo('mouse', (c) => {
    const FUR = 0xb0a8c0;
    for (let z = -5; z <= 4; z++) {
      const w = z > 2 ? 2 : z < -3 ? 2 : 3;
      c.box(-w, 1, z, w, z > 2 ? 3 : 5, z, FUR);
    }
    c.paint((x, y, z, k) => (k === FUR && (y === 5 || grain(x, y, z) < 9) ? 0xd4cce0 : null));
    c.box(-1, 1, 5, 1, 2, 5, FUR).box(0, 2, 6, 0, 2, 6, 0xff8aa0).pair(2, 3, 5, 2, 4, 5, INK).pair(2, 5, 1, 4, 8, 1, 0xff9ab0).pair(2, 5, 0, 4, 8, 0, FUR);
    c.pair(3, 0, -3, 4, 2, -1, 0x565b6c).pair(3, 0, 2, 4, 1, 3, 0x565b6c).box(0, 6, -2, 0, 7, -2, IRON).box(-2, 8, -2, 2, 10, -2, GOLD).pair(1, 9, -2, 1, 9, -2, -1);
    for (let i = 0; i < 5; i++) c.set(i % 2, 2 + (i >> 1), -6 - i, 0xff8aa0);
    return c;
  });

export const coinGeo = () =>
  propGeo('coin', (c) => {
    for (let x = -3; x <= 2; x++) for (let y = 0; y <= 5; y++) if (!((x === -3 || x === 2) && (y === 0 || y === 5))) c.box(x, y, 0, x, y, 1, x === -3 || y === 5 ? PALE : x === 2 || y === 0 ? 0xc07a24 : 0xffc53a);
    return c.box(-1, 1, 2, 0, 4, 2, PALE).box(-1, 1, -1, 0, 4, -1, PALE);
  });
export const heartGeo = () =>
  propGeo('heart', (c) => {
    const rows = ['.aa.aa.', 'aabaaaa', 'abaaaaa', 'aaaaaad', '.aaaad.', '..aad..', '...d...'];
    rows.forEach((r, i) => [...r].forEach((ch, x) => ch !== '.' && c.box(x - 3, 6 - i, 0, x - 3, 6 - i, 1, { a: 0xff4a5a + GLOW, b: 0xffd0d4 + GLOW, d: 0xc42a48 }[ch]!)));
    return c;
  });
export const manaGeo = () =>
  propGeo('mana', (c) => {
    [0, 1, 2, 2, 2, 1, 1, 0, 0].forEach((w, i) => c.box(-w, i, -w, w, i, w, 0x4a9cff + GLOW));
    return c.box(-1, 3, 3, -1, 4, 3, 0xd8f0ff + GLOW).pair(2, 2, 2, 2, 4, 2, -1).pair(2, 2, -2, 2, 4, -2, -1);
  });

export const candleGeo = () =>
  propGeo('candle', (c) => {
    // Hovers about its own waist.
    c.slab(-4, 4, -4, 4, 2, GOLD).box(-3, -3, -3, 3, -3, 3, 0xa87428).box(4, -4, -1, 6, -4, 0, GOLD).box(6, -3, -1, 6, -3, 0, GOLD);
    for (let y = -3; y <= 5; y++) c.slab(y, 2, -2, 2, 1, 0xf5ead0);
    c.box(-2, 4, 1, -2, 5, 1, 0xfffaf0).box(2, -1, 0, 2, 2, 0, 0xddceaa).box(3, 0, 1, 3, 3, 1, 0xf5ead0).box(-1, 1, 3, -1, 3, 3, 0xf5ead0);
    c.pair(1, 2, 2, 1, 3, 2, 0x2a1a30).set(0, 0, 2, 0x8a4a4a);
    return c.set(0, 6, 0, INK).box(-1, 7, -1, 1, 9, 1, 0xff8a2a + GLOW).box(0, 8, 0, 0, 12, 1, 0xffd070 + GLOW).set(-1, 10, 0, 0xff8a2a + GLOW);
  });

export const potionGeo = () =>
  propGeo('potion', (c) => {
    [3, 4, 4, 4, 4, 3, 2].forEach((w, y) => c.slab(y, w, -w, w, w > 2 ? 2 : 1, y > 4 ? 0xc8dce8 : y === 4 ? 0xff8a90 : 0xe83a4e));
    c.box(-1, 7, -1, 1, 8, 1, 0xd8e6ee).slab(9, 2, -2, 2, 1, 0xd8e6ee).box(-1, 10, -1, 1, 11, 1, 0x8a5c38).set(-1, 11, 1, 0xb07c50);
    return c.box(-3, 2, 3, -3, 4, 3, 0xffd8dc).set(1, 1, 4, 0xffa0a8).set(2, 3, 4, 0xffa0a8).box(-2, 7, 2, 2, 7, 2, GOLD).set(0, 6, 3, GOLD);
  });

/** A mole with a pack bigger than itself. */
export const peddlerGeo = () =>
  propGeo('peddler', (c) => {
    const COAT = 0x3f6a9c;
    const FUR = 0x6a5862;
    for (let y = 0; y <= 13; y++) c.slab(y, y < 3 ? 9 : 8, -3, 8, 3, COAT);
    mottle(c, COAT, 0x5a86b8, 0x30527c, 6);
    c.slab(0, 9, -3, 9, 3, GOLD).box(-3, 1, 9, 3, 12, 9, 0xe0c890).box(-4, 1, 8, 4, 13, 8, 0xe0c890).box(0, 1, 10, 0, 11, 10, 0xb89c60).set(0, 4, 10, GOLD).set(0, 8, 10, GOLD).pair(3, 0, 9, 6, 1, 12, 0x5a3b25);
    // Arms folded round a ledger, big digging claws on show.
    c.pair(8, 6, 1, 11, 12, 6, COAT).pair(7, 4, 6, 10, 7, 11, FUR);
    for (const x of [6, 8, 10]) c.pair(x, 3, 11, x, 4, 13, 0xf0e2cc);
    c.box(-5, 5, 11, 5, 11, 12, 0x7c2c3c).box(-4, 6, 13, 4, 10, 13, 0xf0e6cc).box(-3, 9, 14, 2, 9, 14, INK).box(-3, 7, 14, 1, 7, 14, INK);
    // Head: whiskers, pink star of a nose, brass spectacles.
    for (let y = 14; y <= 24; y++) c.slab(y, y > 22 ? 6 : 8, -3, y > 22 ? 7 : 9, 3, FUR);
    mottle(c, FUR, 0x82707a, 0x54444e, 8);
    c.box(-4, 15, 10, 4, 18, 11, 0xc8b0a4).box(-2, 17, 12, 2, 19, 13, 0xff9aa0).box(0, 16, 13, 0, 20, 14, 0xff7a88).box(-1, 16, 12, 1, 16, 12, 0xfffaf0).pair(5, 16, 11, 8, 16, 11, 0xe8d8d0);
    for (const s of [1, -1]) {
      const a = s > 0 ? 2 : -6;
      c.box(a, 19, 10, a + 4, 23, 10, GOLD).box(a + 1, 20, 10, a + 3, 22, 10, 0xd8f0ff).box(a + 2, 20, 11, a + 2, 21, 11, INK);
    }
    // A felt hat with a feather, and price tags on the brim.
    c.slab(24, 11, -6, 11, 5, 0xc4552d).slab(25, 11, -6, 11, 5, 0xa8421f);
    for (let y = 26; y <= 30; y++) c.slab(y, 7 - (y > 29 ? 1 : 0), -3, 7, 3, y === 26 ? GOLD : 0xc4552d);
    for (let i = 0; i < 8; i++) c.box(7 + (i >> 2), 26 + i, 3 - (i >> 1), 7 + (i >> 2), 27 + i, 4 - (i >> 1), i > 5 ? PALE : 0x4fb08a);
    c.box(-9, 21, 11, -8, 23, 11, 0xf0e6cc).set(-9, 22, 12, 0xc4552d);
    // The pack: planks, bedroll, pan, a lantern, a sword he swears is lucky.
    c.box(-11, 4, -13, 11, 30, -5, 0x8a5c38);
    planks(c, 0x8a5c38, 0x5f3c22, 0xa8764a, 5, 4);
    c.pair(11, 3, -14, 12, 31, -13, 0x5f3c22).box(-12, 16, -14, 12, 17, -4, 0x5f3c22);
    c.box(-13, 31, -13, 13, 36, -6, 0xc7b183).pair(8, 30, -14, 9, 37, -5, 0x7c4a2a).pair(13, 33, -11, 13, 34, -8, 0x9a8458);
    c.box(12, 18, -9, 15, 18, -9, IRON).box(13, 11, -11, 17, 17, -7, GOLD).box(14, 12, -10, 17, 16, -8, 0xffc53a + GLOW).box(13, 12, -6, 16, 16, -6, 0xffc53a + GLOW).box(14, 10, -10, 16, 10, -8, GOLD);
    c.box(-14, 14, -10, -13, 21, -4, IRON).box(-14, 22, -8, -14, 27, -7, 0x5a3b25).box(-15, 16, -8, -15, 19, -6, 0x7c8296);
    return c.box(5, 37, -10, 6, 46, -9, 0xd8e6ee).box(3, 46, -10, 8, 46, -9, GOLD).box(5, 47, -10, 6, 50, -9, 0x7c2c3c);
  });

/** What gear looks like lying on the floor. */
export const lootGeo = (slot: 'helm' | 'armor' | 'charm', rarity: number, hex: number) =>
  propGeo(`loot-${slot}-${rarity}`, (c) => {
    const dark = new THREE.Color(hex).multiplyScalar(0.55).getHex();
    if (slot === 'helm') {
      for (let y = 2; y <= 10; y++) c.slab(y, y > 9 ? 3 : 5, y > 9 ? -3 : -4, y > 9 ? 3 : 5, 2, hex);
      return c.box(-3, 1, 0, 3, 6, 5, -1).box(-3, 2, 0, 3, 6, 1, INK).slab(8, 6, -5, 6, 3, GOLD).box(0, 3, 6, 0, 9, 6, GOLD).pair(4, 1, 0, 5, 4, 4, dark).box(0, 11, -3, 0, 13, 3, dark).set(0, 8, 7, 0xfff0c0 + GLOW);
    }
    if (slot === 'armor') {
      for (let y = 1; y <= 9; y++) c.slab(y, y > 5 ? 5 : 4, -2, 3, 1, hex);
      return c.pair(4, 8, -3, 8, 11, 4, hex).pair(4, 8, -3, 8, 8, 4, GOLD).box(-2, 10, -2, 2, 11, 2, INK).box(-3, 4, 4, 3, 4, 4, dark).box(-2, 6, 4, 2, 9, 4, dark).box(0, 6, 5, 0, 8, 5, GOLD).slab(0, 5, -3, 4, 1, GOLD).pair(3, -1, -2, 4, -1, 3, dark);
    }
    for (let y = 0; y <= 6; y++) c.slab(y, [2, 3, 4, 4, 4, 3, 2][y], -1, 2, 1, y === 0 || y === 6 ? GOLD : hex);
    return c.box(-2, 2, 3, 2, 5, 3, GOLD).box(-1, 2, 4, 1, 4, 4, 0xfff0c0 + GLOW).pair(2, 7, 0, 2, 9, 0, GOLD).box(-1, 10, 0, 1, 10, 0, GOLD).pair(3, 8, 0, 3, 8, 0, PALE).pair(5, 3, 0, 5, 3, 1, GOLD);
  });
