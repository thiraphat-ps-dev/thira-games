import type * as THREE from 'three';
import { hash } from '../engine/noise';
import { GLOW, Grid, pick, shift } from '../engine/vox';
import type { PlaceName } from '../world/stages';
import { ashlar, CORAL, CORAL_DIM, CORAL_LIT, GILT, snowed, tiles, WOOD, WOOD_DIM } from './castle';

const BARK = [0x7a4c30, 0x6a4028, 0x8c5a38];
/** Leaves by how high and how far out they sit: lit crown, dark skirts. */
const leaf = (tones: number[], mid: number, tall: number, seed: number) => (x: number, y: number, z: number) => {
  const k = (y - mid) / tall + 0.45 + (hash(x >> 1, y >> 1, z >> 1) - 0.5) * 0.55 + (hash(x, y, z + seed) - 0.5) * 0.25;
  return pick(tones, Math.max(0, Math.min(0.999, k)));
};
const OAK = [0x2c6a38, 0x3a7e3a, 0x4c9640, 0x66ae46, 0x8cc852], LIMEY = [0x4a7e34, 0x64983a, 0x80b242, 0xa2ca4e, 0xc8e266], BLOOM = [0xb84a7c, 0xd4689a, 0xea8ab4, 0xf8b0cc, 0xffdce6], AMBER = [0xa8502c, 0xc86c30, 0xe08c38, 0xf0ac48, 0xfcd070];

export function tree(kind: number): THREE.BufferGeometry {
  const g = new Grid(24, 0, 60, 24), tones = [OAK, OAK, LIMEY, BLOOM, AMBER][kind], h = [18, 14, 16, 14, 13][kind];
  g.tube(0, 0, 0, 2, 4.2, 3, (a) => pick(BARK, hash(a, 1)));
  g.tube(0, 0, 3, h + 6, 2.6, 2, (a, y) => pick(BARK, hash(a >> 1, y >> 2)));
  const blobs = [[[0, 12, 0, 15, 11, 15], [-9, 5, 6, 10, 8, 10], [10, 6, 4, 10, 8, 9], [2, 20, -2, 10, 9, 10], [0, 6, -9, 10, 8, 10]], [[-5, 8, 2, 12, 9, 11], [7, 12, -3, 12, 10, 11], [2, 19, 2, 8, 6, 8]], [[0, 10, 0, 11, 13, 11], [5, 5, 5, 8, 7, 8], [-6, 6, -2, 8, 7, 8]], [[0, 9, 0, 14, 9, 14], [-9, 6, 5, 9, 7, 9], [9, 8, -2, 10, 7, 10], [0, 15, -2, 9, 6, 9]], [[0, 9, 0, 12, 10, 12], [7, 5, 5, 8, 6, 8], [-6, 13, -4, 8, 7, 8]]][kind];
  const f = leaf(tones, h + 10, 30, kind);
  for (const [x, y, z, a, b, c] of blobs) g.blob(x, h + y, z, a, b, c, 0.3, f);
  return g.mesh(true);
}
export function pine(tall: number): THREE.BufferGeometry {
  const g = new Grid(16, 0, 76, 16), t = [0x1f5a48, 0x2a6e50, 0x388458, 0x52a062, 0x7cc274];
  g.tube(0, 0, 0, 10, 2.4, 2, (a, y) => pick(BARK, hash(a, y >> 2)));
  for (let k = 0, y = 7, r = 14; r > 2; k++, y += tall, r -= 2.6) for (let i = 0; i < tall + 3; i++) {
    const R = r * (1 - i / (tall + 4));
    for (let z = -15; z <= 15; z++) for (let x = -15; x <= 15; x++) if (Math.hypot(x, z) + hash(x, y + i, z) * 2.2 <= R) g.set(x, y + i, z, pick(t, Math.min(0.99, (i / (tall + 3)) * 0.55 + hash(x, i, z) * 0.35 + (Math.hypot(x, z) / R) * 0.2)));
  }
  return g.mesh(true);
}
const OLIVE = [0x5a7050, 0x6c845c, 0x84a070, 0xa2ba88, 0xc4d4a8], DEEP = [0x24543c, 0x2e6644, 0x3c7a4c, 0x54925a, 0x7cb070];
/** Trees of the coast: gnarled olives, flat-topped pines, cypresses like green flames. */
export function olive(): THREE.BufferGeometry {
  const g = new Grid(20, 0, 44, 20), f = leaf(OLIVE, 24, 22, 4);
  for (let y = 0; y <= 18; y++) { const b = Math.round(Math.sin(y * 0.32) * 2.6); g.box(b - 2, y, -1, b + 1, y, 1, (x, yy) => pick(BARK, hash(x, yy >> 1))); if (y > 9) g.box(b - 2 - (y - 9), y, 0, b - (y - 9), y, 1, BARK[1]).box(b + (y - 9) - 1, y, -1, b + (y - 9) + 1, y, 0, BARK[2]); }
  return g.blob(-8, 23, 2, 9, 7, 9, 0.4, f).blob(8, 24, -2, 9, 7, 9, 0.4, f).blob(0, 30, 0, 9, 7, 9, 0.4, f).mesh(true);
}
export function umbrella(): THREE.BufferGeometry {
  const g = new Grid(22, 0, 60, 22), f = leaf(DEEP, 43, 14, 5);
  for (let y = 0; y <= 40; y++) { const b = Math.round(Math.sin(y * 0.08) * 3); g.box(b - 1, y, -1, b + 1, y, 1, (x, yy) => pick([0xa0603c, 0x8c5034, 0xb4744a], hash(x, yy >> 2))); }
  return g.blob(0, 43, 0, 19, 5.5, 18, 0.26, f).blob(-7, 47, 2, 10, 4.5, 10, 0.26, f).blob(8, 46, -3, 10, 4.5, 10, 0.26, f).mesh(true);
}
export function cypress(): THREE.BufferGeometry {
  const g = new Grid(9, 0, 66, 9);
  g.tube(0, 0, 0, 5, 1.6, 1.6, () => BARK[1]);
  for (let y = 4; y <= 62; y++) { const r = Math.sin(Math.min(1, (y - 3) / 16) * 1.57) * 6.4 * (1 - Math.max(0, (y - 16) / 48) ** 1.6) + 0.4; for (let z = -8; z <= 8; z++) for (let x = -8; x <= 8; x++) if (Math.hypot(x, z) + hash(x, y, z) * 1.6 <= r) g.set(x, y, z, pick(DEEP, Math.min(0.99, hash(x, y >> 2, z) * 0.6 + y / 160))); }
  return g.mesh(true);
}
/** Trees of the snows: spruces bowed under it, and bare birches full of frost. */
export function spruce(tall: number): THREE.BufferGeometry {
  const g = new Grid(17, 0, 84, 17), t = [0x1c4a54, 0x235a5e, 0x2e6c6a, 0x3f8078];
  g.tube(0, 0, 0, 10, 2.4, 2, (a, y) => pick(BARK, hash(a, y >> 2)));
  for (let k = 0, y = 7, r = 14.5; r > 2; k++, y += tall, r -= 2.5) for (let i = 0; i < tall + 3; i++) {
    const R = r * (1 - i / (tall + 4));
    for (let z = -16; z <= 16; z++) for (let x = -16; x <= 16; x++) { const q = Math.hypot(x, z) + hash(x, y + i, z) * 2.2; if (q <= R) g.set(x, y + i, z, i > 1 && hash(x >> 1, k, z >> 1) < 0.78 ? (hash(x, i, z) < 0.25 ? 0xd4e2f6 : 0xffffff) : pick(t, hash(x, i, z))); }
  }
  return g.mesh(true);
}
export function frost(): THREE.BufferGeometry {
  const g = new Grid(18, 0, 50, 18), f = leaf([0xb8c8e8, 0xccd8f0, 0xe0e8f8, 0xf4f8ff, 0xffffff], 30, 26, 6);
  g.tube(0, 0, 0, 26, 2, 1.4, (a, y) => (hash(a >> 1, y) < 0.22 ? 0x4a4456 : 0xe8e4ec));
  for (const [x, y, z, a, b] of [[0, 32, 0, 11, 9], [-8, 25, 4, 8, 6], [8, 27, -2, 8, 7], [1, 40, -1, 7, 6]]) g.blob(x, y, z, a, b, a, 0.55, f);
  return g.mesh(true);
}
export function bush(kind: number): THREE.BufferGeometry {
  const g = new Grid(10, -2, 12, 10), f = leaf([OAK, BLOOM, OAK, OLIVE, [0x7c5ab0, 0x9470c8, 0xac8adc, 0xc8aaf0, 0xe0ccff], DEEP, DEEP][kind], 4, 11, 9);
  g.blob(0, 3, 0, 8, 6, 7, 0.3, f).blob(4, 2, 3, 5, 5, 5, 0.3, f);
  if (kind > 4) snowed(g, 1);
  if (kind === 2 || kind === 6) g.paint((x, y, z, c) => (hash(x >> 1, y >> 1, z >> 1) < 0.07 ? 0xe2543f : c));
  return g.mesh(true);
}
export function boulder(kind: number, place: PlaceName = 'meadow'): THREE.BufferGeometry {
  const g = new Grid(9, -2, 10, 9), [a, b, c] = kind ? [6, 4, 5] : [7, 7, 6];
  const tones = { meadow: [0x8a8496, 0x9a94a4, 0xb4aebc], coast: [0xd8c4a4, 0xe8d8bc, 0xf8ecd8], snow: [0x70769a, 0x8a90ac, 0xa2a8c2] }[place];
  g.blob(0, 1, 0, a, b, c, 0.14, (x, y, z) => (place === 'meadow' && y > b - 1 && hash(x, 3, z) < 0.6 ? pick([0x6cb23e, 0x86c84c], hash(x, 1, z)) : pick(tones, (y + 2) / (b + 3) * 0.8 + hash(x >> 1, y >> 1, z >> 1) * 0.3)));
  if (place === 'snow') snowed(g, 1);
  return g.mesh(true);
}
export function tuft(kind: number): THREE.BufferGeometry {
  const g = new Grid(4, 0, 8, 4);
  if (kind === 9) for (const [x, z, h] of [[0, 0, 5], [-1, 1, 3], [1, -1, 4], [2, 1, 2]]) g.box(x, 0, z, x, h - 1, z, (_x, y) => (y === h - 1 ? 0xf0e0a0 : 0xb0aa58));
  else if (kind === 0) for (const [x, z, h, c] of [[0, 0, 5, 0x9ad456], [-1, 1, 3, 0x6cb23e], [1, -1, 4, 0x82c44a], [2, 1, 2, 0x5a9e3a], [-2, 0, 2, 0x8acc50]]) g.box(x, 0, z, x, h - 1, z, (_x, y) => (y === h - 1 ? shift(c, 22) : c));
  else if (kind < 5) {
    const [p, q] = [[0xffffff, 0xf8c840], [0xf8d040, 0xe08a2a], [0xe8584a, 0xffd060], [0xa07ae8, 0xf0e0ff]][kind - 1];
    for (const [x, z, h] of [[0, 0, 4], [-2, 2, 2], [2, 1, 3]]) { g.box(x, 0, z, x, h - 1, z, 0x5a9e3a); g.box(x - 1, h, z, x + 1, h, z, p).box(x, h, z - 1, x, h, z + 1, p).set(x, h, z, q).set(x, h + 1, z, kind > 2 ? p : q); }
  } else if (kind === 6) for (const [x, z, h] of [[0, 0, 6], [-2, 1, 5], [2, -1, 5], [1, 2, 4], [-1, -2, 4]]) g.box(x, 0, z, x, h, z, (_x, y) => (y > h - 3 ? (y & 1 ? 0xa884e8 : 0xc4a4f8) : 0x8a9a5c));
  else if (kind === 7) for (const [x, z, h] of [[0, 0, 4], [-1, 1, 3], [2, 0, 3]]) g.box(x, 0, z, x, h - 1, z, (_x, y) => (y === h - 1 ? 0xffffff : 0x9aa4b8));
  else if (kind === 8) g.box(0, 0, 0, 0, 4, 0, 0x6a5468).box(-1, 3, 0, 1, 3, 0, 0x6a5468).set(0, 5, 0, 0xe2424f).set(-1, 4, 0, 0xe2424f).set(1, 4, 0, 0xf2626a);
  else for (const [x, z, h] of [[0, 0, 8], [-1, 1, 7], [1, -1, 7], [2, 1, 6], [-2, -1, 6], [0, 2, 7]]) g.box(x, 0, z, x, h - 1, z, (_x, y) => (y > h - 4 ? pick([0xf6d060, 0xe8b440, 0xffe48c], hash(x, y, z)) : 0xc89a3c));
  return g.mesh(true);
}
export function plot(): THREE.BufferGeometry {
  const g = new Grid(16, 0, 16, 16);
  for (let i = -13; i <= 13; i++) for (const s of [-13, 13]) for (const [x, z] of [[i, s], [s, i]]) { const c = Math.floor((i + 40) / 5); if ((i + 40) % 5 === 0) continue; const t = pick([0xe2d4b6, 0xc8b696, 0xb4a284], hash(c, s, x === s ? 1 : 2)); g.box(x, 0, z, x, 1, z, t); }
  // A builder's stake with a rag on it.
  g.box(0, 0, 0, 0, 12, 0, WOOD[0]).set(0, 13, 0, WOOD[2]).box(1, 9, 0, 6, 12, 0, (x, y) => (x > 4 && y === 10 ? -1 : y === 12 ? CORAL_LIT : CORAL));
  g.box(-5, 0, 3, 5, 1, 4, WOOD[1]).box(-4, 2, 3, 4, 2, 4, WOOD[2]).blob(-6, 0, -5, 3, 3, 3, 0.2, (_x, y) => (y ? 0xd6c6a6 : 0xb4a284));
  return g.mesh(true);
}
export function home(kind: number, place: PlaceName = 'meadow'): THREE.BufferGeometry {
  const g = new Grid(26, 0, 52, 22), wall = (a: number, y: number) => (y < 5 ? ashlar([0xb4aebc, 0x9a94a4, 0xa8a2b2], 0x6e6880, 6, 4)(a, y) : a % 11 === 0 || y === 14 ? pick(WOOD, 0.4) : hash(a, y) < 0.06 ? 0xe4d4b4 : 0xf6ead0);
  const thatch = place === 'coast' ? tiles([0xe07a4c, 0xd06a40, 0xec8c5c], 0xffb484, 0x9c4430, 8) : place === 'snow' ? tiles([0x7a5a50, 0x6c4e48, 0x886658], 0xa07c68, 0x4a3438, 8) : kind ? tiles([0xd0643c, 0xbe5634, 0xdc7446], 0xf0966a, 0x8c3a2a, 8) : tiles([0xe0b458, 0xd2a44c, 0xecc468], 0xf8dc88, 0xa87a34, 8);
  g.box(-16, 0, -11, 16, 20, 11, (x, y, z) => wall(Math.abs(z) === 11 ? x + 33 : z + 33, y));
  for (let i = 0; i <= 14; i++) for (let x = -19; x <= 19; x++) { const y = 19 + i; g.box(x, y, -14 + i, x, y + 1, 14 - i, thatch(x, 500 - i * 2)); if (Math.abs(x) < 17 && i < 12) g.box(x, y, -11 + i, x, y, 11 - i, wall(i + 33, y)); }
  g.box(6, 24, -8, 10, 42, -4, (x, y, z) => ashlar([0xb4aebc, 0x9a94a4], 0x6e6880, 5, 3)(x + z, y)).box(5, 42, -9, 11, 43, -3, 0x7c768a).box(7, 43, -7, 9, 43, -5, 0x2c2432);
  g.box(-3, 0, 12, 3, 12, 12, (x, y) => (Math.abs(x) === 3 || y === 12 ? WOOD_DIM : x % 2 ? 0x3f7c8c : 0x4f94a4)).set(2, 6, 13, GILT).box(-4, 0, 12, 4, 0, 15, 0xb4aebc);
  for (const x of [-10, 10]) g.box(x - 3, 7, 12, x + 3, 13, 12, 0xffffff).box(x - 2, 8, 12, x + 2, 12, 12, 0xffc860 + GLOW).box(x, 8, 12, x, 12, 12, WOOD_DIM).box(x - 3, 5, 12, x + 3, 6, 14, WOOD[1]).box(x - 3, 7, 13, x + 3, 7, 14, (a, _y, z) => pick([0xe2543f, 0xf8d040, 0x5a9e3a, 0xea8ab4], hash(a, z, x)));
  g.box(17, 7, -3, 17, 13, 3, 0xffffff).box(17, 8, -2, 17, 12, 2, 0xffc860 + GLOW).box(17, 8, 0, 17, 12, 0, WOOD_DIM);
  if (place === 'snow') snowed(g, 2, 16);
  return g.mesh();
}
export function mill(): THREE.BufferGeometry {
  const g = new Grid(24, 0, 80, 24), l = ashlar([0xf6ead0, 0xece0c4, 0xfff6e2], 0xd4c4a2, 9, 5);
  g.tube(0, 0, 0, 7, 17, 16, ashlar([0xb4aebc, 0x9a94a4, 0xa8a2b2], 0x6e6880, 7, 4), 5);
  g.tube(0, 0, 8, 46, 15.4, 10.5, l, 4);
  g.tube(0, 0, 20, 21, 17, 17, (a) => (a % 4 ? WOOD[0] : WOOD_DIM), 6).tube(0, 0, 22, 25, 17, 17, (a, y) => (y === 25 ? WOOD[2] : a % 6 ? -1 : WOOD[1]), 1);
  g.tube(0, 0, 46, 47, 13, 13, () => WOOD_DIM);
  g.tube(0, 0, 48, 66, 12.6, 0.4, tiles([0xd0643c, 0xbe5634, 0xdc7446], 0xf0966a, 0x8c3a2a), 4).set(0, 67, 0, GILT).set(0, 68, 0, GILT);
  g.box(-2, 38, 6, 2, 42, 15, WOOD[1]).box(-3, 0, 15, 3, 13, 17, (x, y) => (Math.abs(x) === 3 || y === 13 ? WOOD_DIM : pick(WOOD, hash(x, 2))));
  g.box(-2, 28, 11, 2, 34, 14, 0xffffff).box(-1, 29, 13, 1, 33, 14, 0xffc860 + GLOW);
  return g.mesh();
}
export function sails(): THREE.BufferGeometry {
  const g = new Grid(32, -32, 32, 2);
  for (let i = 3; i <= 31; i++) {
    g.set(0, i, 0, WOOD_DIM).set(0, -i, 0, WOOD_DIM).set(i, 0, 0, WOOD_DIM).set(-i, 0, 0, WOOD_DIM);
    if (i > 7) for (let k = 1; k <= 7; k++) { const c = i % 5 === 0 || k === 7 ? WOOD[0] : (i >> 1) % 10 < 5 ? 0xfffaea : 0xf0dcc0; g.set(k, i, 1, c).set(-k, -i, 1, c).set(-i, k, 1, c).set(i, -k, 1, c); }
  }
  return g.box(-2, -2, -1, 2, 2, 2, WOOD[1]).set(0, 0, 2, GILT).mesh();
}
export function fence(): THREE.BufferGeometry {
  const g = new Grid(10, 0, 10, 2);
  for (const x of [-8, 8]) g.box(x, 0, 0, x + 1, 9, 1, (_x, y) => (y === 9 ? WOOD[2] : WOOD[1]));
  return g.box(-10, 3, 0, 10, 4, 0, (x) => pick(WOOD, hash(x >> 3, 1))).box(-10, 7, 0, 10, 7, 0, (x) => pick(WOOD, hash(x >> 3, 2))).mesh();
}
export function sheep(): THREE.BufferGeometry {
  const g = new Grid(7, 0, 14, 9);
  g.pair(2, 0, -3, 3, 3, -2, 0x3a3040).pair(2, 0, 2, 3, 3, 3, 0x3a3040);
  g.blob(0, 7, 0, 5.5, 5, 7, 0.22, (x, y, z) => pick([0xd8ccc4, 0xf0e8dc, 0xfffcf4], y / 12 + hash(x, y, z) * 0.35));
  g.box(-2, 6, 7, 2, 10, 9, 0x4a3e50).pair(3, 8, 7, 4, 9, 8, 0x4a3e50).pair(1, 8, 9, 1, 9, 9, 0xffffff).box(-1, 11, 6, 1, 11, 8, 0xfffcf4);
  return g.mesh();
}
/** A flag on a pole; the cloth waves on its own. */
export function pennant(): THREE.BufferGeometry {
  const g = new Grid(14, 0, 12, 1);
  for (let x = 0; x <= 13; x++) g.box(x, 5 - Math.round(5 - x * 0.36), 0, x, 10 - Math.round(x * 0.36), 0, (_x, y) => (y < 2 ? CORAL_DIM : x < 2 ? GILT : (x + y) % 9 === 0 ? CORAL_LIT : CORAL));
  return g.mesh();
}
export function boat(): THREE.BufferGeometry {
  const g = new Grid(8, -3, 44, 18);
  for (let z = -16; z <= 17; z++) { const w = Math.round(7 * Math.sqrt(Math.max(0, 1 - ((z + 1) / 18.5) ** 2))); for (let y = -2; y <= 4 + (z > 10 ? (z - 10) >> 1 : 0); y++) { const W = Math.max(0, w - (y < 1 ? 2 - y : 0)); g.box(-W, y, z, W, y, z, (x) => (y > 1 && Math.abs(x) < W - 1 ? -1 : y === 3 ? 0xffffff : y > 1 ? 0x2f7cb0 : y === 1 ? 0xe2543f : 0x24608c)); } g.box(-Math.max(0, w - 1), 1, z, Math.max(0, w - 1), 1, z, WOOD[2]); }
  g.box(0, 2, 2, 0, 42, 2, WOOD_DIM);
  for (let y = 9; y <= 40; y++) g.box(0, y, 1 - Math.round((40 - y) * 0.5), 0, y, 1, (_x, a) => (a % 9 < 3 ? 0xf0885c : 0xfff4e0));
  return g.box(-3, 2, -10, 3, 5, -7, 0xc8a060).mesh();
}
