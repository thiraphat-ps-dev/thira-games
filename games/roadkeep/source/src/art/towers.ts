import type * as THREE from 'three';
import type { TowerKind } from '../data';
import { hash } from '../engine/noise';
import { GLOW, Grid, pick } from '../engine/vox';
import { ashlar, BLUE, BLUE_DIM, BLUE_LIT, CORAL, CORAL_DIM, CORAL_LIT, GILT, GILT_LIT, JOINT, LIME, tiles, WOOD, WOOD_DIM } from './castle';

const FIELD = [0xb4aebc, 0x9a94a4, 0xa8a2b2, 0x8a8496], GROUT = 0x625c74;
const plank = (a: number, y: number) => ((a + 40) % 4 === 0 ? WOOD_DIM : pick(WOOD, hash((a + 40) >> 2, y >> 4)));

/** The archers' tower: timber, then field stone, then dressed stone under blue spires. */
function archery(g: Grid, level: number) {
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
  } else if (level === 2) {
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
  } else if (level === 3) {
    // The marksman's needle: one narrow shaft, one very good archer.
    const s = ashlar(LIME, JOINT, 8, 5, 17), roof = tiles(BLUE, BLUE_LIT, BLUE_DIM, 9);
    g.tube(0, 0, 0, 6, 15, 11, s, 6).tube(0, 0, 7, 58, 9.4, 8.2, s, 4);
    for (const y of [20, 38]) g.tube(0, 0, y, y + 1, 10.6, 10.6, () => 0xf6ecd2, 3);
    for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = 0; i < 22; i++) g.box(x * (15 - (i >> 1)) - Math.abs(z), i, z * (15 - (i >> 1)) - Math.abs(x), x * 8 + Math.abs(z), i, z * 8 + Math.abs(x), s(i, i));
    g.tube(0, 0, 59, 60, 11, 11, (a) => (a % 4 < 2 ? 0xc8b088 : JOINT), 5).tube(0, 0, 61, 64, 13, 13, (a, y, x, z) => (y === 64 && Math.hypot(x, z) < 11 ? pick([0xd6c6a6, 0xc8b696], hash(x >> 2, z >> 2)) : y === 61 ? GILT : s(a, y)));
    g.tube(0, 0, 65, 71, 13, 13, (a, y) => (a % 14 < 7 || y < 67 ? (y === 71 ? GILT_LIT : s(a, y)) : -1), 2);
    g.tube(-11, -11, 40, 82, 3, 3, s).tube(-11, -11, 83, 84, 4.6, 4.6, () => BLUE_DIM).tube(-11, -11, 85, 104, 4, 0.3, roof).box(-11, 105, -11, -11, 107, -11, GILT_LIT);
    for (const y of [12, 30, 48]) g.box(-1, y, 7, 1, y + 7, 11, (x, _y, z) => (z < 9 ? -1 : x ? 0xf6ecd2 : 0xffc860 + GLOW)).box(8, y, -1, 10, y + 7, 1, (_x, _y, z) => (z ? 0xf6ecd2 : 0xffc860 + GLOW));
    g.box(-3, 24, 11, 3, 56, 11, (x, y) => (y === 56 ? GILT : Math.abs(x) === 3 ? BLUE_DIM : Math.abs(y - 45) + Math.abs(x) < 4 ? (Math.abs(y - 45) + Math.abs(x) < 2 ? CORAL : GILT_LIT) : y < 27 && Math.abs(x) < 27 - y ? -1 : BLUE[0]));
  } else {
    // The volley: a broad gallery with room for three.
    const s = ashlar(LIME, JOINT, 8, 5, 27), roof = tiles(BLUE, BLUE_LIT, BLUE_DIM, 9);
    g.box(-14, 0, -14, 14, 3, 14, (x, y, z) => s(x + z, y)).box(-12, 4, -12, 12, 34, 12, (x, y, z) => s(Math.abs(z) === 12 ? x : z, y));
    for (const [x, z] of [[-12, -12], [12, -12], [-12, 12], [12, 12]]) g.tube(x, z, 0, 42, 3.4, 3, s);
    g.box(-15, 35, -15, 15, 36, 15, (x, _y, z) => ((x + z + 60) % 4 < 2 ? WOOD_DIM : WOOD[0])).box(-16, 37, -16, 16, 40, 16, (x, y, z) => (y === 40 ? plank(x, z) : y === 37 ? GILT : BLUE[(Math.abs(z) === 16 ? x + 48 : z + 48) >> 3 & 1]));
    for (let i = -16; i <= 16; i++) for (const e of [-16, 16]) for (const [x, z] of [[i, e], [e, i]]) { const h = (i + 16) % 11 < 7 ? 47 : 44; g.box(x, 41, z, x, h, z, (_x, y) => (y === h ? 0xfaf2dc : s(i, y))); }
    for (const [x, z] of [[-15, -15], [15, -15]]) g.tube(x, z, 41, 62, 2.6, 2.6, s).tube(x, z, 63, 64, 4.4, 4.4, () => BLUE_DIM).tube(x, z, 65, 78, 3.8, 0.3, roof).box(x, 79, z, x, 80, z, GILT_LIT);
    for (const x of [-6, 6]) g.box(x - 2, 14, 12, x + 2, 24, 13, (a, y, z) => (z < 13 ? s(a, y) : a === x || y === 24 ? 0x3b2f3e : 0xf6ecd2));
    g.box(-4, 0, 13, 4, 11, 14, (x, y) => (Math.abs(x) === 4 || y === 11 ? 0xf6ecd2 : plank(x, y))).box(12, 12, -4, 13, 22, 4, (_x, y, z) => (y === 12 || y === 22 || Math.abs(z) === 4 ? 0xf6ecd2 : z ? 0xffc860 + GLOW : WOOD_DIM));
    for (const x of [-11, 0, 11]) g.box(x - 3, 26, 17, x + 3, 42, 17, (a, y) => (y === 42 ? GILT : Math.abs(a - x) === 3 ? CORAL_DIM : Math.abs(y - 36) + Math.abs(a - x) < 3 ? GILT_LIT : y < 28 && a === x ? -1 : CORAL));
    g.box(0, 41, -14, 0, 74, -14, WOOD_DIM);
  }
}

const IRON = [0x565b6c, 0x4a4e60, 0x646a7c], RIVET = 0x9aa2b4, SOOT = 0x2c2a38;
/** The cannon's bastion: low, heavy and banded with iron. */
function battery(g: Grid, level: number) {
  const fine = level > 1, s = ashlar(fine ? LIME : FIELD, fine ? JOINT : GROUT, 8, 5, 11 + level), r = [12, 13, 13.5, 14, 13.5][level], h = [10, 18, 25, 20, 24][level];
  const band = (y: number, R: number) => g.tube(0, 0, y, y + 1, R, R, (a) => (a % 6 === 0 ? RIVET : pick(IRON, hash(a >> 2, y))), 3);
  g.tube(0, 0, 0, 3, r + 2, r + 1, s).tube(0, 0, 4, h, r, r - 0.6, s);
  if (level) band(6, r + 0.8);
  if (level > 1) band(h - 6, r + 0.6);
  g.tube(0, 0, h + 1, h + 2, r + 1.6, r + 1.6, (a, y, x, z) => (Math.hypot(x, z) < r - 0.5 ? plank(x, z) : level ? pick(IRON, hash(a >> 2, y)) : WOOD_DIM));
  // A parapet with a gap the barrel swings through, sandbags on the first.
  g.tube(0, 0, h + 3, h + (level ? 7 : 5), r + 1.4, r + 1.4, (a, y) => (level ? (y > h + 5 && a % 16 < 7 ? -1 : y === h + 7 ? (fine ? 0xfaf2dc : 0xd8d0dc) : s(a, y)) : (y + (a >> 3)) % 3 === 0 || a % 8 === 0 ? 0xa8905c : 0xd8c088), 3);
  // Shot stacked by the wall, and a door.
  for (const [x, y, z] of [[-6, 2, 16], [-2, 2, 16], [-4, 5, 16]]) g.blob(x, y, z, 2.3, 2.3, 2.3, 0, (a, b, c) => (b > y && a < x && c > z - 1 ? 0x7c8296 : SOOT));
  g.box(3, 0, Math.round(r), 9, 9, Math.round(r) + 1, (x, y) => (x === 3 || x === 9 || y === 9 ? (fine ? 0xf6ecd2 : 0xd8d0dc) : y === 5 ? IRON[0] : plank(x, y)));
  if (level > 1) for (const [x, z] of [[-14, 0], [14, 0], [0, -14]]) g.box(x - 2, 0, z - 2, x + 2, h - 4, z + 2, (a, y, b) => s(a + b, y)).box(x - 2, h - 3, z - 2, x + 2, h - 3, z + 2, 0xfaf2dc);
  if (level === 3) for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283; g.box(Math.round(Math.cos(a) * 16), h + 1, Math.round(Math.sin(a) * 16), Math.round(Math.cos(a) * 16), h + 4, Math.round(Math.sin(a) * 16), i % 5 ? 0xe89a3a : GILT_LIT); }
  if (level === 4) for (const x of [-9, 9]) g.box(x - 2, h - 13, 14, x + 2, h + 1, 16, (a, y, z) => (z < 16 ? -1 : y === h + 1 ? GILT : a === x ? 0xf08a3a : 0xd8602c));
  g.box(-12, h, -12, -12, h + 26, -12, WOOD_DIM);
}

const VIO = [0x6f4fb4, 0x6345a4, 0x7d5cc4], VIO_LIT = 0xb49af0, VIO_DIM = 0x3d2a70, PALE = [0xe4dcf0, 0xd6cce6, 0xf0eaf8, 0xc8bcdc], PALE_J = 0x9488b0;
/** A crystal: a six-sided spike with one lit face. */
export function crystal(g: Grid, cx: number, y: number, cz: number, r: number, h: number, tones: number[]) {
  for (let i = 0; i <= h; i++) { const q = i < h * 0.28 ? r * (0.45 + (i / (h * 0.28)) * 0.55) : r * (1 - (i - h * 0.28) / (h * 0.74)); for (let x = -Math.ceil(r); x <= r; x++) for (let z = -Math.ceil(r); z <= r; z++) if (Math.abs(x) + Math.abs(z) * 0.8 <= q + 0.2) g.set(cx + x, y + i, cz + z, tones[x < 0 && z >= 0 ? 2 : x > 0 ? 0 : 1]); }
}
/** The mages: a slim violet spire that grows stranger as it goes up. */
function spire(g: Grid, level: number) {
  const s = ashlar(level ? PALE : FIELD, level ? PALE_J : GROUT, 7, 5, 31 + level), roof = tiles(VIO, VIO_LIT, VIO_DIM, 12), h = [22, 31, 42, 46, 46][level];
  const spark = level === 3 ? [0x5cc8f0 + GLOW, 0x9ae8ff + GLOW, 0xe8fcff + GLOW] : level === 4 ? [0xffb02c + GLOW, 0xffd860 + GLOW, 0xfff6c0 + GLOW] : [0xb060f0 + GLOW, 0xd090ff + GLOW, 0xf6dcff + GLOW];
  g.tube(0, 0, 0, 3, 13, 11.5, s).tube(0, 0, 4, h, 10, 8.6, s, 5);
  if (level) g.tube(0, 0, Math.round(h * 0.5), Math.round(h * 0.5) + 1, 10.6, 10.6, () => VIO[0], 3);
  // A skirt of violet tiles carries the round floor where the mage stands.
  g.tube(0, 0, h - 6, h, 9, 14, (a, y) => roof(a, y), 5).tube(0, 0, h + 1, h + 2, 14.4, 14.4, (_a, y, x, z) => { const q = Math.hypot(x, z); return y === h + 1 || q > 13 ? GILT : q > 9 ? VIO[0] : Math.abs(q - 6) < 0.8 ? GILT_LIT : pick(PALE, hash(x >> 1, z >> 1)); });
  for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283 + 0.39, x = Math.round(Math.cos(a) * 13), z = Math.round(Math.sin(a) * 13); g.box(x, h + 3, z, x, h + 6, z, k % 2 ? GILT : 0xf0eaf8).set(x, h + 7, z, k % 2 ? spark[1] : GILT_LIT); }
  for (const y of level > 1 ? [9, 25] : [Math.round(h * 0.4)]) g.box(-1, y, 8, 1, y + 6, 11, (x, _y, z) => (z < 10 && x ? -1 : x ? 0xf0eaf8 : spark[1])).box(8, y, -1, 11, y + 6, 1, (x, _y, z) => (x < 10 && z ? -1 : z ? 0xf0eaf8 : spark[1]));
  g.box(3, 0, 10, 8, 8, 12, (x, y) => (x === 3 || x === 8 || y === 8 ? 0xf0eaf8 : VIO_DIM));
  const n = [1, 2, 3, 5, 0][level];
  for (let k = 0; k < n; k++) { const a = 2.4 + k * 1.35; crystal(g, Math.round(Math.cos(a) * 12), 0, Math.round(Math.sin(a) * 12), level === 3 ? 3.4 : 2.4, level === 3 ? 16 + (k % 3) * 5 : 9 + k * 3, spark); }
  if (level > 1) for (const [x, z] of [[-10, -10], [11, -9]]) { g.box(x, h - 4, z, x, h + 20, z, GILT); if (level === 4) for (let i = 0; i < 4; i++) g.tube(x, z, h + 6 + i * 4, h + 6 + i * 4, 2.6 - i * 0.4, 2.6 - i * 0.4, () => (i % 2 ? GILT_LIT : 0xc87a30), 1.4); crystal(g, x, h + 19, z, 2.6, 9, spark); }
  if (level === 3) for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 9.6; g.box(Math.round(Math.cos(a) * r), h - 8 - Math.floor(hash(i, 5) * 9), Math.round(Math.sin(a) * r), Math.round(Math.cos(a) * r), h - 7, Math.round(Math.sin(a) * r), (_x, y) => (y % 3 ? 0xbfeefc : 0xf4feff)); }
}

const TEAL = [0x2f8f7c, 0x287f70, 0x3a9f8a], TEAL_LIT = 0x7ad4b4, TEAL_DIM = 0x1a5650;
/** The barracks: a tent, a timber lodge, a stone hall, and then a proud version of it. */
function lodge(g: Grid, level: number) {
  const roof = tiles(TEAL, TEAL_LIT, TEAL_DIM, 15);
  if (level === 0) {
    for (let i = 0; i <= 16; i++) { const w = 13 - Math.round(i * 0.78); g.box(-w, i, -12, w, i, 11, (x, _y, z) => (Math.abs(x) > w - 2 || z === -12 ? ((z + 48) >> 2) % 3 === 0 ? 0xfff0d4 : pick(TEAL, hash(z >> 2, i >> 2)) : z > 9 && Math.abs(x) > (16 - i) * 0.32 ? ((x + 40) >> 2) % 3 === 0 ? 0xe4d4b4 : TEAL[1] : z > 9 ? -1 : 0x3a2a30)); }
    g.box(0, 0, 12, 0, 20, 12, WOOD[2]).box(0, 0, -13, 0, 20, -13, WOOD[2]).box(0, 17, -13, 0, 17, 13, WOOD_DIM);
    for (const [x, z] of [[-15, 8], [15, 8], [-15, -8], [15, -8]]) g.box(x, 0, z, x, 3, z, WOOD[0]);
  } else {
    const fine = level > 1, s = ashlar(fine ? LIME : FIELD, fine ? JOINT : GROUT, 8, 5, 40), H = [0, 14, 18, 21, 19][level], wall = (a: number, y: number) => (level === 1 && y > 6 ? (a % 8 === 0 || y === H ? WOOD_DIM : plank(a, y)) : s(a, y));
    g.box(-14, 0, -12, 14, 2, 12, (x, y, z) => s(x + z, y)).box(-13, 3, -11, 13, H, 11, (x, y, z) => wall(Math.abs(z) === 11 ? x + 40 : z + 40, y));
    for (let i = 0; i <= 13; i++) for (let x = -16; x <= 16; x++) { const y = H + i; g.box(x, y, -14 + i, x, y + 1, 14 - i, Math.abs(x) === 16 ? (fine ? GILT : WOOD[2]) : roof(x, 500 - i * 2)); if (Math.abs(x) < 14 && i < 11) g.box(x, y, -11 + i, x, y, 11 - i, wall(i + 40, y)); }
    g.box(-17, H + 13, 0, 17, H + 14, 0, fine ? GILT : WOOD_DIM);
    g.box(-4, 0, 12, 4, 12, 13, (x, y) => (Math.abs(x) === 4 || y === 12 ? (fine ? 0xf6ecd2 : WOOD_DIM) : y === 4 || y === 9 ? IRON[0] : plank(x, y)));
    for (const x of [-9, 9]) g.blob(x, 9, 12, 3.6, 3.6, 1.4, 0, (a, y) => (Math.hypot(a - x, y - 9) < 1.2 ? GILT_LIT : a === x || y === 9 ? 0xfff0d4 : TEAL[0]));
    g.box(14, 6, -3, 14, 12, 3, (_x, y, z) => (y === 6 || y === 12 || Math.abs(z) === 3 ? 0xf6ecd2 : z ? 0xffc860 + GLOW : WOOD_DIM));
    if (level > 1) for (const x of [-14, 14]) g.tube(x, 12, 0, H + 8, 3.4, 3.2, s).tube(x, 12, H + 9, H + 10, 4.8, 4.8, () => TEAL_DIM).tube(x, 12, H + 11, H + 22, 4.2, 0.3, roof).set(x, H + 23, 12, GILT_LIT);
    if (level === 3) { g.box(-5, H + 1, 8, 5, H + 14, 13, (x, y, z) => (z < 13 ? s(x, y) : Math.abs(x) + Math.abs(y - H - 8) < 5 ? GILT_LIT : Math.abs(x) + Math.abs(y - H - 8) < 7 ? CORAL : s(x, y))); for (let i = 0; i < 7; i++) g.box(-7 + i, H + 15 + i, -2, 7 - i, H + 15 + i, 14, (_x, _y, z) => (z === 14 ? GILT : roof(z + 40, 500 + i * 2))); g.box(0, H + 22, 13, 0, H + 26, 13, GILT_LIT).box(-1, H + 24, 13, 1, H + 24, 13, GILT_LIT); }
    if (level === 4) for (const [x, z] of [[-16, 4], [-16, 0], [-16, -4], [16, -7], [16, 7]]) g.box(x, 0, z, x, 28, z, WOOD[2]).box(x, 29, z, x, 34, z, 0xe8f0ff).box(x, 30, z - 1, x, 32, z + 1, 0xc8d4e8).box(x, 26, z, x, 27, z + 3, CORAL);
  }
  g.box(-12, 10, -13, -12, 44, -13, WOOD_DIM);
}

const made = new Map<string, THREE.BufferGeometry>();
export function towerArt(kind: TowerKind, level: number): THREE.BufferGeometry {
  const key = kind + level;
  let m = made.get(key);
  if (!m) { const g = new Grid(20, 0, 110, 20); ({ bow: archery, bomb: battery, mage: spire, camp: lodge })[kind](g, level); made.set(key, (m = g.mesh(true))); }
  return m;
}
/** Who stands where on each level, in voxels: x, y, z. */
export const STANDS: Record<TowerKind, [number, number, number][][]> = {
  bow: [[[0, 27, 0]], [[0, 38, 0]], [[-5, 50, 3], [5, 50, -3]], [[0, 65, 0]], [[-9, 41, 5], [8, 41, 7], [2, 41, -7]]],
  bomb: [[[0, 13, 0]], [[0, 21, 0]], [[0, 28, 0]], [[0, 23, 0]], [[0, 27, 0]]],
  mage: [[[0, 25, 0]], [[0, 34, 0]], [[0, 45, 0]], [[0, 49, 0]], [[0, 49, 0]]],
  camp: [[], [], [], [], []],
};
/** Where the pennant is tied on, in voxels, and how tall the whole is in world units. */
export const POLES: Record<TowerKind, [number, number, number][]> = {
  bow: [[-10, 38, -10], [-12, 52, -12], [-1, 65, -13], [-11, 98, -11], [0, 65, -14]],
  bomb: [[-12, 26, -12], [-12, 34, -12], [-12, 41, -12], [-12, 36, -12], [-12, 40, -12]],
  mage: [[0, -99, 0], [0, -99, 0], [0, -99, 0], [0, -99, 0], [0, -99, 0]],
  camp: [[-12, 34, -13], [-12, 34, -13], [-12, 34, -13], [-12, 36, -13], [-12, 34, -13]],
};
export const TALL: Record<TowerKind, number[]> = { bow: [2.4, 3.2, 4.2, 5, 3.8], bomb: [1.6, 2.2, 2.6, 2.4, 2.6], mage: [2.6, 3.2, 3.9, 4.2, 4.2], camp: [1.4, 1.9, 2.2, 2.6, 2.3] };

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
export function shot(): THREE.BufferGeometry {
  return new Grid(3, -3, 3, 3).blob(0, 0, 0, 3, 3, 3, 0, (x, y) => (y > 0 && x < 0 ? 0x8c92a8 : y < -1 ? 0x1e1c28 : 0x3a3a4c)).mesh();
}
export function orb(tones: number[]): THREE.BufferGeometry {
  return new Grid(3, -3, 3, 3).blob(0, 0, 0, 2.6, 2.6, 2.6, 0, (x, y, z) => tones[Math.abs(x) + Math.abs(y) + Math.abs(z) < 3 ? 1 : 0]).mesh();
}
export function spear(): THREE.BufferGeometry {
  return new Grid(1, -1, 1, 10).box(0, 0, -10, 0, 0, 6, 0xb07a4a).box(-1, 0, 6, 1, 0, 7, 0xc8d4e8).box(0, 0, 7, 0, 0, 10, 0xffffff).mesh();
}
