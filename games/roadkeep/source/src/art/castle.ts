import type * as THREE from 'three';
import { hash, soft } from '../engine/noise';
import type { PlaceName } from '../world/stages';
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
type Coat = (a: number, y: number) => number;
let lime: Coat = ashlar(LIME, JOINT), roof: Coat = tiles(BLUE, BLUE_LIT, BLUE_DIM), RB = BLUE_DIM, TRIM = 0xf6ecd2, CAP = 0xfaf2dc, EDGE = 0xc8b088, dome = false;
/** The stone and tiles of each country, set before anything is carved. */
function dress(place: PlaceName) {
  dome = place === 'coast';
  if (place === 'meadow') { lime = ashlar(LIME, JOINT); roof = tiles(BLUE, BLUE_LIT, BLUE_DIM); RB = BLUE_DIM; TRIM = 0xf6ecd2; CAP = 0xfaf2dc; EDGE = 0xc8b088; }
  if (place === 'coast') { lime = ashlar([0xfaf4ea, 0xf2e8da, 0xffffff, 0xe8dccc], 0xd8c6b0, 12, 6); roof = tiles([0x1f9ca4, 0x1a8e98, 0x2caab0], 0x8ce4dc, 0x10606c); RB = 0x10606c; TRIM = 0xf4a878; CAP = 0xffffff; EDGE = 0xe88c60; }
  if (place === 'snow') { lime = ashlar([0x8c90a8, 0x7e829c, 0x9a9eb4, 0x72768f], 0x50546c, 8, 5); roof = tiles([0x8a3050, 0x7c2a48, 0x983a5a], 0xd86c84, 0x4c1a34); RB = 0x4c1a34; TRIM = 0xb8bccc; CAP = 0xffffff; EDGE = 0x666a84; }
}
/** Snow on everything that faces the sky. */
export function snowed(g: Grid, deep = 1, from = -99) {
  const top: [number, number, number][] = [];
  g.paint((x, y, z, c) => { if (y >= from && c < GLOW && g.get(x, y + 1, z) < 0 && hash(x >> 1, y >> 2, z >> 1) < 0.9) top.push([x, y, z]); return null; });
  for (const [x, y, z] of top) for (let k = 0; k <= deep; k++) if (k === 0 || (g.get(x + 1, y, z) >= 0 && g.get(x - 1, y, z) >= 0) || (g.get(x, y, z + 1) >= 0 && g.get(x, y, z - 1) >= 0)) g.set(x, y + k, z, hash(x, y + k, z) < 0.2 ? 0xdce8fa : 0xffffff);
  return g;
}
const face = (x: number, _z: number) => x;

/** The tips of the last castle's roofs, for its flags. */
export const TIPS: [number, number, number, number][] = [];
function spire(g: Grid, cx: number, cz: number, y: number, r: number, h: number) {
  TIPS.push([cx, dome ? y + 9 + Math.round(r + 1.4) : y + h + 5, cz, r]);
  g.tube(cx, cz, y, y + 1, r + 2, r + 2, (a) => (a % 3 ? RB : shift(RB, -14)));
  if (dome) {
    const R = r + 1.4;
    for (let i = 0; i <= R + 1; i++) { const q = Math.sqrt(Math.max(0, 1 - (i / (R + 1.5)) ** 2)) * R; g.tube(cx, cz, y + 2 + i, y + 2 + i, q, q, (a) => (i < 2 ? 0xf4bf4a : [0x1f9ca4, 0x27a8ae, 0x1a8e98][(a >> 1) % 3]), 4); }
    g.tube(cx, cz, y + 2 + Math.round(R), y + 8 + Math.round(R), 1, 0.3, () => GILT).set(cx, y + 9 + Math.round(R), cz, GILT_LIT);
    return;
  }
  g.tube(cx, cz, y + 2, y + h, r + 1.6, 0.3, roof, 4);
  g.tube(cx, cz, y + h, y + h + 4, 0.4, 0.4, () => GILT).set(cx, y + h + 5, cz, GILT_LIT);
}
function turret(g: Grid, cx: number, cz: number, r: number, h: number, roofH: number) {
  g.tube(cx, cz, 0, 4, r + 2, r + 1, lime, 5);
  g.tube(cx, cz, 5, h, r, r, lime, 3);
  // A ring of corbels carries the wider top.
  g.tube(cx, cz, h - 9, h - 8, r + 1, r + 1, (a) => (a % 4 < 2 ? EDGE : shift(EDGE, -26)), 3);
  g.tube(cx, cz, h - 7, h, r + 2, r + 2, lime, 4);
  g.tube(cx, cz, h - 7, h - 7, r + 2.6, r + 2.6, () => TRIM, 2);
  g.tube(cx, cz, h - 3, h + 1, r + 2, r + 2, (a) => ((a >> 1) % 5 < 2 ? 0x3b2f3e : TRIM), 2);
  spire(g, cx, cz, h + 1, r + 1, roofH);
  for (const y of [Math.round(h * 0.35), Math.round(h * 0.62)]) slit(g, cx, y, cz + r);
}
function slit(g: Grid, x: number, y: number, z: number) {
  g.box(x - 1, y - 1, z, x + 1, y + 5, z + 1, TRIM).box(x, y, z, x, y + 4, z + 1, PANE).box(x - 1, y - 1, z, x + 1, y - 1, z + 1, EDGE);
}
function window(g: Grid, x: number, y: number, z: number) {
  g.box(x - 3, y - 1, z, x + 3, y + 8, z, TRIM).box(x - 2, y, z, x + 2, y + 6, z, PANE).box(x - 1, y + 7, z, x + 1, y + 7, z, PANE);
  g.box(x, y, z, x, y + 7, z, WOOD_DIM).box(x - 2, y + 3, z, x + 2, y + 3, z, WOOD_DIM).box(x - 3, y - 1, z, x + 3, y - 1, z + 1, EDGE);
}
function battlement(g: Grid, x0: number, z0: number, x1: number, z1: number, y: number) {
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (x === x0 || x === x1 || z === z0 || z === z1 || x === x0 + 1 || x === x1 - 1 || z === z0 + 1 || z === z1 - 1) {
    const a = x <= x0 + 1 || x >= x1 - 1 ? z - z0 : x - x0;
    g.box(x, y, z, x, y + 2, z, lime(x + z, y));
    if (a % 8 < 5) g.box(x, y + 3, z, x, y + 6, z, (_x, h) => (h === y + 6 ? CAP : lime(x + z, h)));
  }
}

/** The castle: two walls deep, gate to the front, a tall hall behind. */
export function castle(place: PlaceName): THREE.BufferGeometry {
  dress(place); TIPS.length = 0;
  const tall = place === 'snow' ? 1.12 : 1, T = (h: number) => Math.round(h * tall);
  const g = new Grid(56, 0, 150, 46), [W, F, B] = [40, 32, -32], H = 30;
  // Curtain walls.
  g.box(-W, 0, F - 6, W, H, F, (x, y) => lime(face(x, 0), y)).box(-W, 0, B, W, H, B + 6, (x, y) => lime(x, y));
  g.box(-W, 0, B, -W + 6, H, F, (_x, y, z) => lime(z, y)).box(W - 6, 0, B, W, H, F, (_x, y, z) => lime(z, y));
  g.box(-W - 1, 0, F, W + 1, 4, F + 1, (x, y) => (y === 4 ? TRIM : lime(x, y))).box(W, 0, B, W + 1, 4, F + 1, (_x, y, z) => (y === 4 ? TRIM : lime(z, y)));
  battlement(g, -W, F - 6, W, F, H + 1); battlement(g, -W, B, W, B + 6, H + 1);
  battlement(g, -W, B, -W + 6, F, H + 1); battlement(g, W - 6, B, W, F, H + 1);
  // The hall, its steep roof running left to right, and the great tower at its shoulder.
  g.box(-24, 0, -26, 22, 58, 4, (x, y, z) => (z === 4 ? lime(x, y) : lime(z, y)));
  g.box(-25, 56, -27, 23, 58, 5, TRIM);
  for (let i = 0; i <= 18; i++) for (let x = -26; x <= 24; x++) { const y = 59 + Math.round(i * 1.45); g.box(x, y, -28 + i, x, y + 1, 6 - i, roof(x, 500 - i * 2)); if (i < 18 && x > -25 && x < 23) g.box(x, y - 1, -27 + i, x, y, 5 - i, x === -24 || x === 22 ? lime(i, y) : 0x6a4a3a); }
  g.box(-27, 85, -11, 25, 86, -11, GILT).set(-27, 87, -11, GILT_LIT).set(25, 87, -11, GILT_LIT);
  for (const x of [-16, -4, 10]) window(g, x, 40, 5);
  for (const z of [-19, -8]) { g.box(23, 40, z - 2, 23, 47, z + 2, TRIM).box(23, 41, z - 1, 23, 46, z + 1, PANE).box(23, 41, z, 23, 46, z, WOOD_DIM); }
  // Dormers.
  for (const x of [-13, 9]) {
    g.box(x - 4, 60, 0, x + 4, 68, 5, (a, y) => lime(a, y)).box(x - 2, 61, 6, x + 2, 66, 6, PANE).box(x, 61, 6, x, 66, 6, WOOD_DIM);
    for (let i = 0; i <= 6; i++) g.box(x - 6 + i, 68 + i, -8, x + 6 - i, 69 + i, 7, (_a, _y, z) => roof(z + 40, 500 + i * 2));
  }
  if (place === 'coast') {
    // A lighthouse stands where the others keep their great tower.
    turret(g, 25, -20, 9, 66, 20); g.tube(25, -20, 68, 80, 6, 6, (a, y) => (y > 78 ? TRIM : a % 5 === 0 ? 0x4a4456 : 0xffd878 + GLOW)); spire(g, 25, -20, 81, 6, 14);
  } else turret(g, 25, -20, 9, T(76), T(32));
  turret(g, -25, -22, 7, T(66), T(28));
  // Corners.
  if (dome) TIPS.shift();
  for (const x of [-W, W]) { turret(g, x, F - 2, 8, T(46), T(28)); turret(g, x, B + 2, 7, T(46), T(26)); }
  // The gatehouse.
  turret(g, -15, F + 3, 6, T(52), T(24)); turret(g, 15, F + 3, 6, T(52), T(24));
  g.box(-13, 0, F - 8, 13, 42, F + 4, (x, y) => lime(x, y)); battlement(g, -13, F - 8, 13, F + 4, 43);
  g.box(-13, 38, F + 5, 13, 38, F + 5, TRIM);
  for (let x = -9; x <= 9; x++) { const arch = 17 + Math.round(Math.sqrt(100 - x * x) * 0.75); g.box(x, 0, F - 8, x, arch, F + 5, -1); if (Math.abs(x) < 10) { g.set(x, arch + 1, F + 5, x % 3 ? TRIM : EDGE).set(x, arch + 1, F + 4, TRIM); for (let y = 11; y <= arch; y++) if (x % 3 === 0 || y % 4 === 0) g.set(x, y, F + 2, 0x4a4456); } }
  g.pair(10, 0, F + 5, 10, 17, F + 5, (_x, y) => (y % 5 < 3 ? TRIM : EDGE));
  // Doors folded back inside the arch, and a warm courtyard behind.
  g.pair(8, 0, F - 8, 9, 20, F + 3, (_x, y, z) => (y % 7 === 3 ? 0x4a4456 : z % 3 ? pick(WOOD, hash(z, 1)) : WOOD_DIM));
  g.box(-7, 0, F - 9, 7, 22, F - 9, (x, y) => (x + y) % 9 === 0 ? 0xe89a3a + GLOW : 0x8a5a3c);
  // A coat of arms over the gate and long banners each side: a gold sun on coral.
  const flag = { r: CORAL, R: CORAL_LIT, d: CORAL_DIM, g: GILT, G: GILT_LIT };
  g.stamp(37, ['ggggggg', 'grrgrrg', 'gRgGgrg', 'grGGGrg', 'gRgGgrg', 'grrgrrg', '.grrrg.', '..ggg..'], flag, 1);
  const long = ['ggggggg', 'RrrrrrR', 'RrrrrrR', 'RrgggrR', 'RgGGGgR', 'RrGGGrR', 'RgGGGgR', 'RrgggrR', 'RrrrrrR', 'RrrrrrR', 'RrrrrrR', 'drrrrrd', 'dr.d.rd', 'd.....d'];
  for (const x of [-27, 27]) g.stamp(29, long, flag, 1, x);
  if (place === 'snow') snowed(g, 1, 6);
  // Ivy creeping up from the ground.
  else g.paint((x, y, z, c) => { const a = x + z * 2; return c < GLOW && y < 44 * soft(a + 300, 7, 13, 3) - 12 + hash(x, y, z) * 7 && (z > F - 1 || x > W - 1) && Math.abs(x) > 11 ? pick(place === 'coast' ? [0xd84a8c, 0xf07ab0, 0x5a9a4a] : IVY, hash(x, y, z + 9)) : null; });
  return g.mesh(true);
}

/** A stone bridge along z: the deck follows the same curve the walkers do. */
export function bridge(place: PlaceName, along: 'x' | 'z'): THREE.BufferGeometry {
  dress(place);
  const low = place === 'coast' ? -34 : -12, G = along === 'z' ? new Grid(18, low, 17, 42) : new Grid(42, low, 17, 18), deck = place === 'coast' ? [0xf4ece0, 0xe8dccc, 0xfcf6ec] : place === 'snow' ? [0xb0b0c0, 0xa2a2b4, 0xbebecc] : [0xd6c6a6, 0xc8b696, 0xe2d4b6], gap = shift(deck[1], -40);
  // Carved along z; turned as it is written when the road runs along x.
  const g = { set: (x: number, y: number, z: number, c: number) => (along === 'z' ? G.set(x, y, z, c) : G.set(z, y, x, c), g), box: (a: number, b: number, c: number, d: number, e: number, f: number, k: number | ((x: number, y: number, z: number) => number)) => { for (let z = c; z <= f; z++) for (let y = b; y <= e; y++) for (let x = a; x <= d; x++) g.set(x, y, z, typeof k === 'number' ? k : k(x, y, z)); return g; } };
  for (let z = -40; z <= 40; z++) {
    const y = Math.round((0.06 + 0.4 * Math.cos((Math.min(1, Math.abs(z) / 36.8) * Math.PI) / 2)) * 16) - 1, under = Math.abs(z) < 20 ? Math.round(Math.sqrt(400 - z * z) * 0.62) - 11 : low;
    for (let x = -15; x <= 15; x++) {
      for (let k = Math.max(low, Math.min(under, y - 2)); k <= y; k++) g.set(x, k, z, Math.abs(x) > 12 ? lime(z, k) : k === y ? ((z + 80) % 6 === 0 || (x + 60 + (Math.floor((z + 80) / 6) % 2) * 4) % 8 === 0 ? gap : pick(deck, hash((x + 60 + (Math.floor((z + 80) / 6) % 2) * 4) >> 3, Math.floor((z + 80) / 6), 5))) : gap);
      if (Math.abs(x) > 12) { for (let k = y + 1; k <= y + 4; k++) g.set(x, k, z, k === y + 4 ? TRIM : lime(z, k)); }
    }
    if (under > -11 && Math.abs(z) < 21) for (const x of [-16, 16]) g.set(x, under, z, z % 3 ? TRIM : EDGE);
  }
  for (const z of [-38, 38]) for (const x of [-14, 14]) g.box(x - 2, -2, z - 2, x + 2, 10, z + 2, (a, y, b) => lime(a + b, y)).box(x - 2, 10, z - 2, x + 2, 10, z + 2, CAP).box(x - 1, 11, z - 1, x + 1, 13, z + 1, 0xffc860 + GLOW).box(x - 1, 14, z - 1, x + 1, 14, z + 1, 0x4a4456).set(x, 15, z, 0x4a4456);
  if (place === 'snow') snowed(G, 0, 3);
  return G.mesh(true);
}
