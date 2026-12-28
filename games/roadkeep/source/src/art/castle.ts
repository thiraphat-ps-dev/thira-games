import type * as THREE from 'three';
import { hash, soft } from '../engine/noise';
import { GLOW, Grid, pick, shift } from '../engine/vox';

export const LIME = [0xead9b4, 0xdfcba2, 0xf3e6c6, 0xd2bc92], JOINT = 0xab9270;
export const BLUE = [0x2f74b4, 0x2a68a6, 0x3a82c2], BLUE_LIT = 0x7cc0ea, BLUE_DIM = 0x1d4a80;
export const CORAL = 0xe2543f, CORAL_LIT = 0xf58566, CORAL_DIM = 0xa93434, GILT = 0xf4bf4a, GILT_LIT = 0xffe28c, WOOD = [0x8a5834, 0x7c4c2c, 0x98643c], WOOD_DIM = 0x4e2f22;
const PANE = 0xffc860 + GLOW, IVY = [0x4f9a42, 0x6cb23e, 0x3a7c3a];

/** Laid stone: `a` runs along the wall. */
export const ashlar = (tones: number[], joint: number, w = 9, h = 5, seed = 1) => (a: number, y: number) => {
  const row = Math.floor((y + 500) / h), off = a + 4000 + (row % 2) * (w >> 1), col = Math.floor(off / w);
  if ((y + 500) % h === 0 || off % w === 0) return joint;
  const c = pick(tones, hash(col, row, seed));
  return (y + 500) % h === h - 1 ? shift(c, 10) : hash(a, y, seed + 1) < 0.04 ? shift(c, -18) : c;
};
/** Rows of tiles, each with a lit lip and a dark gap under it. */
export const tiles = (tones: number[], lit: number, dim: number, seed = 4) => (a: number, y: number) => {
  const row = Math.floor((y + 500) / 4), k = (y + 500) % 4, off = a + 4000 + (row % 2) * 2;
  if (k === 0) return off % 5 === 0 ? dim : lit;
  if (off % 5 === 0) return dim;
  return pick(tones, hash(Math.floor(off / 5), row, seed));
};
const lime = ashlar(LIME, JOINT), roof = tiles(BLUE, BLUE_LIT, BLUE_DIM);
const face = (x: number, _z: number) => x;

function spire(g: Grid, cx: number, cz: number, y: number, r: number, h: number) {
  g.tube(cx, cz, y, y + 1, r + 2, r + 2, (a) => (a % 3 ? BLUE_DIM : 0x173a66));
  g.tube(cx, cz, y + 2, y + h, r + 1.6, 0.3, roof, 4);
  g.tube(cx, cz, y + h, y + h + 4, 0.4, 0.4, () => GILT).set(cx, y + h + 5, cz, GILT_LIT);
}
function turret(g: Grid, cx: number, cz: number, r: number, h: number, roofH: number) {
  g.tube(cx, cz, 0, 4, r + 2, r + 1, lime, 5);
  g.tube(cx, cz, 5, h, r, r, lime, 3);
  // A ring of corbels carries the wider top.
  g.tube(cx, cz, h - 9, h - 8, r + 1, r + 1, (a) => (a % 4 < 2 ? 0xc8b088 : JOINT), 3);
  g.tube(cx, cz, h - 7, h, r + 2, r + 2, lime, 4);
  g.tube(cx, cz, h - 7, h - 7, r + 2.6, r + 2.6, () => 0xf6ecd2, 2);
  g.tube(cx, cz, h - 3, h + 1, r + 2, r + 2, (a) => ((a >> 1) % 5 < 2 ? 0x3b2f3e : 0xead9b4), 2);
  spire(g, cx, cz, h + 1, r + 1, roofH);
  for (const y of [Math.round(h * 0.35), Math.round(h * 0.62)]) slit(g, cx, y, cz + r);
}
function slit(g: Grid, x: number, y: number, z: number) {
  g.box(x - 1, y - 1, z, x + 1, y + 5, z + 1, 0xf6ecd2).box(x, y, z, x, y + 4, z + 1, PANE).box(x - 1, y - 1, z, x + 1, y - 1, z + 1, 0xc8b088);
}
function window(g: Grid, x: number, y: number, z: number) {
  g.box(x - 3, y - 1, z, x + 3, y + 8, z, 0xf6ecd2).box(x - 2, y, z, x + 2, y + 6, z, PANE).box(x - 1, y + 7, z, x + 1, y + 7, z, PANE);
  g.box(x, y, z, x, y + 7, z, WOOD_DIM).box(x - 2, y + 3, z, x + 2, y + 3, z, WOOD_DIM).box(x - 3, y - 1, z, x + 3, y - 1, z + 1, 0xc8b088);
}
function battlement(g: Grid, x0: number, z0: number, x1: number, z1: number, y: number) {
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (x === x0 || x === x1 || z === z0 || z === z1 || x === x0 + 1 || x === x1 - 1 || z === z0 + 1 || z === z1 - 1) {
    const a = x <= x0 + 1 || x >= x1 - 1 ? z - z0 : x - x0;
    g.box(x, y, z, x, y + 2, z, lime(x + z, y));
    if (a % 8 < 5) g.box(x, y + 3, z, x, y + 6, z, (_x, h) => (h === y + 6 ? 0xfaf2dc : lime(x + z, h)));
  }
}

/** The castle: two walls deep, gate to the front, a tall hall behind. */
export function castle(): THREE.BufferGeometry {
  const g = new Grid(56, 0, 150, 46), [W, F, B] = [40, 32, -32], H = 30;
  // Curtain walls.
  g.box(-W, 0, F - 6, W, H, F, (x, y) => lime(face(x, 0), y)).box(-W, 0, B, W, H, B + 6, (x, y) => lime(x, y));
  g.box(-W, 0, B, -W + 6, H, F, (_x, y, z) => lime(z, y)).box(W - 6, 0, B, W, H, F, (_x, y, z) => lime(z, y));
  g.box(-W - 1, 0, F, W + 1, 4, F + 1, (x, y) => (y === 4 ? 0xf6ecd2 : lime(x, y))).box(W, 0, B, W + 1, 4, F + 1, (_x, y, z) => (y === 4 ? 0xf6ecd2 : lime(z, y)));
  battlement(g, -W, F - 6, W, F, H + 1); battlement(g, -W, B, W, B + 6, H + 1);
  battlement(g, -W, B, -W + 6, F, H + 1); battlement(g, W - 6, B, W, F, H + 1);
  // The hall, its steep roof running left to right, and the great tower at its shoulder.
  g.box(-24, 0, -26, 22, 58, 4, (x, y, z) => (z === 4 ? lime(x, y) : lime(z, y)));
  g.box(-25, 56, -27, 23, 58, 5, 0xf6ecd2);
  for (let i = 0; i <= 18; i++) for (let x = -26; x <= 24; x++) { const y = 59 + Math.round(i * 1.45); g.box(x, y, -28 + i, x, y + 1, 6 - i, roof(x, 500 - i * 2)); if (i < 18 && x > -25 && x < 23) g.box(x, y - 1, -27 + i, x, y, 5 - i, x === -24 || x === 22 ? lime(i, y) : 0x6a4a3a); }
  g.box(-27, 85, -11, 25, 86, -11, GILT).set(-27, 87, -11, GILT_LIT).set(25, 87, -11, GILT_LIT);
  for (const x of [-16, -4, 10]) window(g, x, 40, 5);
  for (const z of [-19, -8]) { g.box(23, 40, z - 2, 23, 47, z + 2, 0xf6ecd2).box(23, 41, z - 1, 23, 46, z + 1, PANE).box(23, 41, z, 23, 46, z, WOOD_DIM); }
  // Dormers.
  for (const x of [-13, 9]) {
    g.box(x - 4, 60, 0, x + 4, 68, 5, (a, y) => lime(a, y)).box(x - 2, 61, 6, x + 2, 66, 6, PANE).box(x, 61, 6, x, 66, 6, WOOD_DIM);
    for (let i = 0; i <= 6; i++) g.box(x - 6 + i, 68 + i, -8, x + 6 - i, 69 + i, 7, (_a, _y, z) => roof(z + 40, 500 + i * 2));
  }
  turret(g, 25, -20, 9, 76, 32);
  turret(g, -25, -22, 7, 66, 28);
  // Corners.
  for (const x of [-W, W]) { turret(g, x, F - 2, 8, 46, 28); turret(g, x, B + 2, 7, 46, 26); }
  // The gatehouse.
  turret(g, -15, F + 3, 6, 52, 24); turret(g, 15, F + 3, 6, 52, 24);
  g.box(-13, 0, F - 8, 13, 42, F + 4, (x, y) => lime(x, y)); battlement(g, -13, F - 8, 13, F + 4, 43);
  g.box(-13, 38, F + 5, 13, 38, F + 5, 0xf6ecd2);
  for (let x = -9; x <= 9; x++) { const arch = 17 + Math.round(Math.sqrt(100 - x * x) * 0.75); g.box(x, 0, F - 8, x, arch, F + 5, -1); if (Math.abs(x) < 10) { g.set(x, arch + 1, F + 5, x % 3 ? 0xf6ecd2 : 0xc8b088).set(x, arch + 1, F + 4, 0xf6ecd2); for (let y = 11; y <= arch; y++) if (x % 3 === 0 || y % 4 === 0) g.set(x, y, F + 2, 0x4a4456); } }
  g.pair(10, 0, F + 5, 10, 17, F + 5, (_x, y) => (y % 5 < 3 ? 0xf6ecd2 : 0xc8b088));
  // Doors folded back inside the arch, and a warm courtyard behind.
  g.pair(8, 0, F - 8, 9, 20, F + 3, (_x, y, z) => (y % 7 === 3 ? 0x4a4456 : z % 3 ? pick(WOOD, hash(z, 1)) : WOOD_DIM));
  g.box(-7, 0, F - 9, 7, 22, F - 9, (x, y) => (x + y) % 9 === 0 ? 0xe89a3a + GLOW : 0x8a5a3c);
  // A coat of arms over the gate and long banners each side: a gold sun on coral.
  const flag = { r: CORAL, R: CORAL_LIT, d: CORAL_DIM, g: GILT, G: GILT_LIT };
  g.stamp(37, ['ggggggg', 'grrgrrg', 'gRgGgrg', 'grGGGrg', 'gRgGgrg', 'grrgrrg', '.grrrg.', '..ggg..'], flag, 1);
  const long = ['ggggggg', 'RrrrrrR', 'RrrrrrR', 'RrgggrR', 'RgGGGgR', 'RrGGGrR', 'RgGGGgR', 'RrgggrR', 'RrrrrrR', 'RrrrrrR', 'RrrrrrR', 'drrrrrd', 'dr.d.rd', 'd.....d'];
  for (const x of [-27, 27]) g.stamp(29, long, flag, 1, x);
  // Ivy creeping up from the ground.
  g.paint((x, y, z, c) => { const a = x + z * 2; return c < GLOW && y < 44 * soft(a + 300, 7, 13, 3) - 12 + hash(x, y, z) * 7 && (z > F - 1 || x > W - 1) && Math.abs(x) > 11 ? pick(IVY, hash(x, y, z + 9)) : null; });
  return g.mesh(true);
}

/** A stone bridge along z: the deck follows the same curve the walkers do. */
export function bridge(): THREE.BufferGeometry {
  const g = new Grid(18, -12, 16, 42);
  for (let z = -40; z <= 40; z++) {
    const y = Math.round((0.06 + 0.4 * Math.cos((Math.min(1, Math.abs(z) / 36.8) * Math.PI) / 2)) * 16) - 1, under = Math.abs(z) < 20 ? Math.round(Math.sqrt(400 - z * z) * 0.62) - 11 : -12;
    for (let x = -15; x <= 15; x++) {
      for (let k = Math.max(-12, Math.min(under, y - 2)); k <= y; k++) g.set(x, k, z, Math.abs(x) > 12 ? lime(z, k) : k === y ? ((z + 80) % 6 === 0 || (x + 60 + (Math.floor((z + 80) / 6) % 2) * 4) % 8 === 0 ? 0xa08a68 : pick([0xd6c6a6, 0xc8b696, 0xe2d4b6], hash((x + 60 + (Math.floor((z + 80) / 6) % 2) * 4) >> 3, Math.floor((z + 80) / 6), 5))) : JOINT);
      if (Math.abs(x) > 12) { for (let k = y + 1; k <= y + 4; k++) g.set(x, k, z, k === y + 4 ? 0xf6ecd2 : lime(z, k)); }
    }
    if (under > -11 && Math.abs(z) < 21) for (const x of [-16, 16]) g.set(x, under, z, z % 3 ? 0xf6ecd2 : 0xc8b088);
  }
  for (const z of [-38, 38]) for (const x of [-14, 14]) g.box(x - 2, -2, z - 2, x + 2, 10, z + 2, (a, y, b) => lime(a + b, y)).box(x - 2, 10, z - 2, x + 2, 10, z + 2, 0xfaf2dc).box(x - 1, 11, z - 1, x + 1, 13, z + 1, 0xffc860 + GLOW).box(x - 1, 14, z - 1, x + 1, 14, z + 1, 0x4a4456).set(x, 15, z, 0x4a4456);
  return g.mesh(true);
}
