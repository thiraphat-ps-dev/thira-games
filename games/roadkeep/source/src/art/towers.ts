import type * as THREE from 'three';
import { hash } from '../engine/noise';
import { GLOW, Grid, pick } from '../engine/vox';
import { ashlar, BLUE, BLUE_DIM, BLUE_LIT, CORAL, CORAL_DIM, CORAL_LIT, GILT, GILT_LIT, JOINT, LIME, tiles, WOOD, WOOD_DIM } from './castle';

/** Where the archers stand on each level, in voxels: x, y, z. */
export const STANDS: [number, number, number][][] = [[[0, 27, 0]], [[0, 38, 0]], [[-5, 50, 3], [5, 50, -3]]];
const FIELD = [0xb4aebc, 0x9a94a4, 0xa8a2b2, 0x8a8496], GROUT = 0x625c74;
const plank = (a: number, y: number) => ((a + 40) % 4 === 0 ? WOOD_DIM : pick(WOOD, hash((a + 40) >> 2, y >> 4)));

/** The archers' tower: timber, then field stone, then dressed stone under blue spires. */
export function archery(level: number): THREE.BufferGeometry {
  const g = new Grid(17, 0, 92, 17);
  if (level === 0) {
    g.tube(0, 0, 0, 3, 12, 11, ashlar(FIELD, GROUT, 6, 4, 3));
    for (const [x, z] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) g.box(x - 1, 3, z - 1, x + 1, 25, z + 1, (_x, y) => pick(WOOD, hash(x + z, y >> 3)));
    for (const s of [-8, 8]) for (let i = -7; i <= 7; i++) { const y = 12 + i; g.box(i, y, s, i, y + 1, s, WOOD[0]).box(s, y, i, s, y + 1, i, WOOD[0]).box(-i, y, s, -i, y + 1, s, WOOD[1]).box(s, y, -i, s, y + 1, -i, WOOD[1]); }
    g.box(-11, 24, -11, 11, 26, 11, (x, y, z) => (y === 26 ? plank(x, z) : WOOD_DIM));
    // A shoulder-high palisade with sharpened stakes.
    for (let i = -11; i <= 11; i++) if ((i + 11) % 4 !== 3) for (const s of [-11, 11]) { const h = 31 + ((i + 11) % 4 === 1 ? 2 : 0); g.box(i, 27, s, i, h, s, (_x, y) => (y > h - 1 ? 0xd9a468 : pick(WOOD, hash((i + 11) >> 2, s)))).box(s, 27, i, s, h, i, (_x, y) => (y > h - 1 ? 0xd9a468 : pick(WOOD, hash((i + 11) >> 2, s + 1)))); }
    g.box(-11, 29, 12, 11, 29, 12, 0xd8c090).box(12, 29, -11, 12, 29, 11, 0xd8c090);
    g.box(9, 3, 12, 9, 25, 12, WOOD[2]).box(4, 3, 12, 4, 25, 12, WOOD[2]); for (let y = 5; y < 26; y += 4) g.box(4, y, 12, 9, y, 12, 0xd9a468);
    g.box(-10, 27, -10, -10, 47, -10, WOOD_DIM);
  } else if (level === 1) {
    const s = ashlar(FIELD, GROUT, 7, 5, 6);
    g.tube(0, 0, 0, 3, 14, 13, s, 6).tube(0, 0, 4, 30, 11.6, 10.6, s, 4);
    g.tube(0, 0, 31, 32, 13, 13, (a) => (a % 5 < 2 ? WOOD_DIM : WOOD[0]), 5);
    g.box(-13, 33, -13, 13, 37, 13, (x, y, z) => (y === 37 ? plank(x, z) : y === 33 ? WOOD_DIM : plank(Math.abs(z) === 13 ? x : z, y)));
    for (let i = -13; i <= 13; i++) for (const e of [-13, 13]) { const h = (i + 13) % 9 < 6 ? 44 : 41; for (const [x, z] of [[i, e], [e, i]]) g.box(x, 38, z, x, h, z, (_x, y) => (y === h ? 0xd9a468 : plank(i, y))); }
    g.pair(12, 33, 12, 14, 46, 14, WOOD[2]).pair(12, 33, -14, 14, 46, -12, WOOD[2]);
    g.box(-1, 14, 11, 1, 21, 12, 0xd8d0dc).box(0, 15, 12, 0, 20, 12, 0xffc860 + GLOW).box(11, 14, -1, 12, 21, 1, 0xd8d0dc).box(12, 15, 0, 12, 20, 0, 0xffc860 + GLOW);
    g.box(-4, 0, 12, 4, 11, 14, (x, y) => (Math.abs(x) === 4 || y === 11 ? 0xd8d0dc : plank(x, y)));
    for (const x of [-8, 8]) g.box(x - 2, 28, 14, x + 2, 40, 14, (a, y) => (y < 30 && (a + 40) % 2 ? -1 : y === 40 ? GILT : a === x ? CORAL_LIT : CORAL));
    g.box(-12, 38, -12, -12, 62, -12, WOOD_DIM);
  } else {
    const s = ashlar(LIME, JOINT, 8, 5, 7), roof = tiles(BLUE, BLUE_LIT, BLUE_DIM, 9);
    g.tube(0, 0, 0, 4, 15.5, 14, s, 6).tube(0, 0, 5, 40, 12, 11.4, s, 4).tube(0, 0, 22, 23, 13, 13, () => 0xf6ecd2, 3);
    g.tube(0, 0, 41, 42, 13.4, 13.4, (a) => (a % 4 < 2 ? 0xc8b088 : JOINT), 5).tube(0, 0, 43, 49, 15, 15, (a, y, x, z) => (y === 49 && Math.hypot(x, z) < 13 ? pick([0xd6c6a6, 0xc8b696], hash(x >> 2, z >> 2)) : s(a, y)));
    g.tube(0, 0, 43, 43, 16, 16, () => 0xf6ecd2, 2);
    g.tube(0, 0, 50, 52, 15, 15, s, 2).tube(0, 0, 53, 57, 15, 15, (a, y) => (a % 12 < 7 ? (y === 57 ? 0xfaf2dc : s(a, y)) : -1), 2);
    // Two little watch spires at the back corners.
    for (const [x, z] of [[-11, -11], [12, -12]]) { g.tube(x, z, 36, 64, 3.6, 3.6, s).tube(x, z, 65, 66, 5, 5, () => BLUE_DIM).tube(x, z, 67, 82, 4.6, 0.3, roof).set(x, 83, z, GILT).set(x, 84, z, GILT_LIT); }
    for (const [a, b] of [[0, 1], [1, 0]]) g.box(-b + a * 11, 28, -a + b * 11, b + a * 13, 36, a + b * 13, 0xf6ecd2).box(a * 13, 29, b * 13, a * 13, 35, b * 13, 0xffc860 + GLOW).box(a * 11 - b, 9, b * 11 - a, a * 13 + b, 16, b * 13 + a, 0xf6ecd2).box(a * 13, 10, b * 13, a * 13, 15, b * 13, 0xffc860 + GLOW);
    for (const x of [-7, 7]) g.box(x - 3, 27, 14, x + 3, 48, 16, (a, y, z) => (z < 16 ? -1 : Math.abs(a - x) === 3 ? CORAL_DIM : y === 48 ? GILT : Math.abs(y - 39) + Math.abs(a - x) < 3 ? GILT_LIT : y < 29 && a === x ? -1 : CORAL));
    g.box(-1, 50, -13, -1, 74, -13, WOOD_DIM);
  }
  return g.mesh(true);
}
/** Where the pennant is tied on, in voxels. */
export const POLES: [number, number, number][] = [[-10, 38, -10], [-12, 52, -12], [-1, 65, -13]];

export function arrow(): THREE.BufferGeometry {
  const g = new Grid(1, -1, 1, 6);
  g.box(0, 0, -5, 0, 0, 4, 0xe8c890).set(0, 0, 5, 0xffffff).set(0, 0, 6, 0xe8f0ff);
  for (const z of [-6, -5, -4]) g.set(-1, 0, z, 0xfffaf0).set(1, 0, z, 0xfffaf0).set(0, 1, z, CORAL_LIT);
  return g.mesh();
}
export function coin(): THREE.BufferGeometry {
  const g = new Grid(2, -2, 2, 1);
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.abs(x) + Math.abs(y) < 4) g.set(x, y, 0, Math.abs(x) + Math.abs(y) > 2 ? 0xe09a24 : 0xffd85a).set(x, y, 1, x === 0 && y ? 0xfff2b0 : 0xffc83c);
  return g.mesh();
}
