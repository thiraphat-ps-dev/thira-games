import { BELOW } from './below';
import { HOME, WET } from './home';
import * as THREE from 'three';
import type { Carve } from '../engine/carve';
import { thingMaterial } from '../engine/materials';
import { GLOW } from '../engine/voxel';
import { geo, grain, INK, rock } from './kit';
import { hash } from './terrain';
import { NESTS } from './nests';
import { WONDERS } from './wonders';
import { chunk, UNEARTHED } from './under';

// Everything that stands on a tile, in the same fine voxels as the people.

type Draw = (c: Carve) => unknown;
const WOOD = 0x9a6238, WLIT = 0xc08a50, WDIM = 0x6b3f28;
const IRON = 0x565b6c, STEEL = 0xa9b8c8;
const GOLD = 0xf0b04a, GLINT = 0xffe09a;
const BRASS = 0xb87c34;

function flame(c: Carve, x: number, y: number, z: number, a: number, b: number, tip: number) {
  c.box(x - 1, y, z - 1, x + 1, y + 2, z + 1, a + GLOW).box(x, y + 1, z, x, y + 3, z + 1, b + GLOW).box(x - 1, y + 3, z, x, y + 4, z, a + GLOW).box(x, y + 3, z, x, y + 6, z, tip + GLOW).set(x + 1, y + 4, z, b + GLOW).set(x - 1, y + 6, z, a + GLOW);
}

const torch: Draw = (c) => {
  c.box(-1, 0, -1, 1, 13, 1, WDIM).box(-1, 0, 1, 0, 13, 1, WOOD).slab(0, 3, -3, 3, 2, IRON).slab(1, 2, -2, 2, 1, STEEL);
  c.box(-1, 5, -1, 1, 5, 1, WLIT).slab(14, 3, -3, 3, 2, IRON).slab(15, 3, -3, 3, 2, GOLD).slab(16, 2, -2, 2, 1, 0xff9a3a + GLOW);
  flame(c, 0, 17, 0, 0xffa040, 0xffd070, 0xffe6b0);
};
/** Held out from the wall behind, which is at -z. */
const sconce: Draw = (c) => {
  c.box(-2, 6, 0, 2, 14, 0, IRON).box(-1, 7, 0, 1, 13, 0, STEEL).box(0, 8, 1, 0, 8, 3, IRON).box(-1, 7, 3, 1, 14, 5, WDIM).box(-1, 7, 5, 0, 14, 5, WOOD).box(-2, 13, 2, 2, 14, 6, GOLD).set(-2, 6, 0, GOLD).set(2, 6, 0, GOLD);
  flame(c, 0, 15, 4, 0xffa040, 0xffd070, 0xffe6b0);
};
const bench: Draw = (c) => {
  c.pair(5, 0, -5, 7, 8, -3, WDIM).pair(5, 0, 3, 7, 8, 5, WDIM).box(-6, 3, -4, 6, 3, 4, WDIM).box(-8, 9, -7, 8, 11, 7, WOOD);
  c.paint((x, y, z, k) => (k !== WOOD ? null : (z + 21) % 5 === 0 ? WDIM : (x * 3 + z * 7 + 200) % 17 < 3 ? WLIT : null));
  c.pair(8, 9, -7, 8, 11, -6, IRON).pair(8, 9, 6, 8, 11, 7, IRON);
  // Vice, mallet, a plan held down by a nugget, a saw; offcuts below.
  c.box(4, 12, 2, 7, 15, 5, IRON).box(5, 16, 2, 7, 16, 5, STEEL).box(5, 13, 6, 6, 14, 8, STEEL).box(3, 13, 8, 8, 13, 8, GOLD);
  c.box(-6, 12, 0, 1, 12, 5, 0xfff0d4).box(-5, 12, 2, -1, 12, 2, 0x4f7ab8).box(-5, 12, 4, -3, 12, 4, 0x4f7ab8).box(0, 13, 0, 2, 14, 2, 0xf2b83c).set(0, 14, 2, GLINT);
  c.box(-7, 12, -5, -2, 12, -4, STEEL).box(-1, 12, -6, 1, 13, -3, 0xd9432f).box(4, 12, -5, 5, 12, 0, WLIT).box(2, 12, -6, 6, 14, -4, WDIM);
  c.pair(3, 4, -3, 4, 5, 3, WLIT).box(-5, 4, -2, -1, 6, 2, WOOD);
};
const furnace: Draw = (c) => {
  const S = [0x8a8496, 0x7a7488, 0x9a94a4];
  for (let y = 0; y <= 17; y++) {
    const w = y < 3 ? 8 : y < 12 ? 7 : 7 - Math.floor((y - 10) / 2);
    c.slab(y, w, -w, w, 2, S[0]);
  }
  c.paint((x, y, z) => {
    const r = Math.floor(y / 4);
    const k = Math.abs(x) > Math.abs(z) ? z : x;
    return y % 4 === 3 || (k + r * 3 + 60) % 6 === 0 ? 0x4e4a5c : S[Math.floor((k + r * 3 + 60) / 6) * 5 % 3];
  });
  c.box(-4, 18, -5, 4, 24, 3, S[1]).box(-5, 24, -6, 5, 25, 4, S[2]).box(-3, 25, -4, 3, 25, 2, 0xff7a22 + GLOW);
  c.paint((x, y, _z, k) => (k === S[1] && y > 17 && (y % 3 === 0 || (x + y + 40) % 6 === 0) ? 0x4e4a5c : null));
  // The mouth: an arch of iron with the fire behind it.
  for (let y = 2; y <= 10; y++) {
    const h = y > 8 ? 3 - (y - 8) : 4;
    c.box(-h, y, 5, h, y, 9, -1).box(-h, y, 4, h, y, 4, (y < 5 ? 0xffd070 : y < 8 ? 0xff9a3a : 0xd8501c) + GLOW).pair(h + 1, y, 7, h + 1, y, 8, IRON);
  }
  c.box(-2, 11, 6, 2, 11, 8, IRON).box(-6, 1, 7, 6, 1, 10, IRON);
  for (const [x, y] of [[-3, 4], [-1, 6], [1, 5], [3, 3]]) c.box(x, 2, 5, x, y, 6, (y % 2 ? 0xffc04a : 0xff8a2a) + GLOW);
};
const anvil: Draw = (c) => {
  c.slab(0, 5, -5, 5, 3, WDIM).slab(1, 5, -5, 5, 3, WOOD).slab(2, 5, -5, 5, 3, WOOD).slab(3, 5, -5, 5, 3, WLIT);
  for (let y = 4; y <= 6; y++) c.slab(y, 4 - (y > 4 ? 1 : 0), -3, 3, 1, IRON);
  c.box(-6, 7, -3, 6, 10, 3, IRON).box(-6, 10, -3, 6, 10, 3, STEEL).box(-6, 9, -3, 6, 9, 3, 0x74859a);
  c.box(7, 8, -2, 8, 10, 2, IRON).box(9, 9, -1, 10, 10, 1, IRON).box(7, 10, -2, 10, 10, 1, STEEL).set(-5, 10, 0, INK).box(-6, 7, -3, -6, 7, 3, -1);
  c.box(-3, 11, -2, 0, 11, 0, 0xffb060 + GLOW).box(2, 11, -1, 3, 12, 2, STEEL).box(2, 11, 3, 2, 11, 7, WLIT);
};
const chest: Draw = (c) => {
  const B = 0x7c3f6a, L = 0xa45c88, D = 0x552a4a;
  c.box(-7, 0, -5, 7, 7, 5, B).box(-7, 8, -5, 7, 10, 5, B).box(-7, 11, -4, 7, 12, 4, L).box(-7, 13, -2, 7, 13, 2, L);
  c.paint((x, y, z, k) => (k === B && (y === 3 || y === 0) ? D : k === L && z % 3 === 0 ? B : k === B && grain(x, y, z) < 7 ? L : null));
  c.box(-7, 7, -5, 7, 7, 5, D);
  // Gold straps, corners and a lit lock.
  for (const x of [-5, 5]) c.box(x - 1, 0, 6, x + 1, 9, 6, GOLD).box(x - 1, 10, 5, x + 1, 11, 5, GOLD).box(x - 1, 12, -4, x + 1, 13, 4, GOLD).box(x - 1, 14, -2, x + 1, 14, 2, GLINT).set(x, 4, 7, GLINT).set(x, 9, 7, GLINT);
  c.pair(8, 0, -5, 8, 1, 5, BRASS).pair(8, 6, -5, 8, 8, 5, GOLD).pair(8, 0, 4, 8, 10, 5, GOLD).pair(8, 0, -5, 8, 10, -4, GOLD);
  return c.box(-2, 4, 6, 2, 9, 7, GOLD).box(-1, 5, 8, 1, 8, 8, 0xffb84a + GLOW).set(0, 6, 8, INK);
};
const box: Draw = (c) => {
  c.box(-7, 0, -5, 7, 9, 5, WOOD).box(-8, 10, -6, 8, 12, 6, WLIT);
  c.paint((x, y, z, k) => (k === WOOD ? (y % 4 === 3 ? WDIM : grain(x >> 2, y, z >> 2) < 14 ? WLIT : null) : (z + 20) % 4 === 0 ? WOOD : null));
  c.pair(7, 0, -5, 8, 9, -4, WDIM).pair(7, 0, 4, 8, 9, 5, WDIM).pair(8, 10, -6, 8, 12, -5, IRON).pair(8, 10, 5, 8, 12, 6, IRON);
  c.box(-2, 6, 6, 2, 10, 7, IRON).box(-1, 7, 8, 1, 8, 8, STEEL).box(-5, 2, 6, 5, 2, 6, WLIT);
  // A pencilled label.
  return c.box(3, 4, 6, 5, 6, 6, 0xfff0d4).box(3, 5, 6, 4, 5, 6, 0x4f7ab8);
};
const door: Draw = (c) => {
  c.pair(7, 0, -1, 8, 20, 1, WDIM).box(-8, 19, -1, 8, 21, 1, WOOD).box(-8, 21, -1, 8, 21, 1, WLIT);
  for (let x = -6; x <= 6; x++) {
    const n = 1 + Math.floor(hash(x, 4) * 4);
    const k = [0xc8ae5e, 0xe6d284, 0xa48a44][(x + 9) % 3];
    if (x % 3 !== 0) c.box(x, n, 0, x, 18, 0, k).box(x, n, 0, x, n + 1, 0, 0x7a6430);
    if (x % 3 === 1) c.set(x, n - 1, 0, 0xd9432f);
  }
  c.box(-6, 13, 1, 6, 13, 1, 0xd9432f);
  return c.box(-6, 6, 1, 6, 6, 1, 0x2f9c96);
};
const bed: Draw = (c) => {
  const R = 0xc84a48, L = 0xec7a68, D = 0x8e2c38;
  c.box(-7, 0, -12, 7, 1, 8, 0x8a5a34).box(-6, 2, -12, 6, 3, 8, 0xe6d6b8).box(-7, 2, -3, 7, 4, 8, R);
  c.paint((x, y, z, k) => (k !== R ? null : (x + 21) % 5 === 0 ? 0xffe0a8 : (z + 30) % 6 === 0 ? L : y === 2 ? D : null));
  c.box(-7, 4, -4, 7, 5, -2, 0xfff4de).box(-5, 3, -11, 5, 6, -6, 0xfff4de).box(-5, 3, -11, 5, 3, -6, 0xd8c4a0).box(-4, 6, -10, 4, 6, -7, 0xffffff);
  // The corner is folded back, and somebody left a bear.
  return c.box(4, 5, 5, 7, 5, 8, 0xe6d6b8).box(-1, 6, -9, 1, 9, -8, 0xa86c3c).pair(1, 9, -9, 2, 10, -8, 0xa86c3c).set(-1, 8, -7, INK).set(1, 8, -7, INK).set(0, 7, -7, 0x5a3420);
};
const lantern = (glass: number, core: number): Draw => (c) => {
  c.slab(0, 4, -4, 4, 2, IRON).slab(1, 3, -3, 3, 1, GOLD).box(-2, 2, -2, 2, 8, 2, glass + GLOW).box(-1, 3, 3, 1, 7, 3, core + GLOW).box(3, 3, -1, 3, 7, 1, core + GLOW);
  for (const x of [-3, 3]) for (const z of [-3, 3]) c.box(x, 1, z, x, 9, z, IRON);
  c.slab(9, 4, -4, 4, 2, IRON).slab(10, 3, -3, 3, 1, GOLD).slab(11, 1, -1, 1, 0, IRON);
  return c.box(-2, 12, 0, -2, 14, 0, STEEL).box(2, 12, 0, 2, 14, 0, STEEL).box(-2, 15, 0, 2, 15, 0, STEEL);
};
const pot = (v: number): Draw => (c) => {
  const [P, L, D, S] = v ? [0x4a7a94, 0x7cb0c4, 0x2f5068, 0xfff0d4] : [0xb86c44, 0xe09a68, 0x7e4530, 0x2f9c96];
  [3, 4, 5, 6, 6, 6, 5, 4, 3, 4].forEach((w, y) => c.slab(y, w, -w, w, w > 4 ? 3 : 2, y === 9 ? L : y === 0 ? D : P));
  c.slab(9, 2, -2, 2, 1, INK).paint((x, y, z, k) => (k !== P ? null : y === 6 ? S : y === 3 && (x + z + 40) % 4 < 2 ? S : x < -3 || grain(x, y, z) < 5 ? L : grain(x, y, z) > 90 ? D : null));
  return c.box(2, 7, 4, 3, 9, 4, D);
};
const tuft = (v: number, tall = 1): Draw => (c) => {
  const G = [0x4f8a3e, 0x6fae4a, 0x9ad066];
  const at = v ? [[-4, -2], [-2, 2], [0, -3], [1, 1], [3, -1], [4, 3], [-1, 4], [-5, 2]] : [[-5, 0], [-3, -3], [-2, 3], [0, 0], [2, -2], [3, 3], [5, 0], [1, 4]];
  at.forEach(([x, z], i) => {
    const h = Math.round((4 + ((i * 5 + v * 3) % 6)) * tall);
    const lean = ((i + v) % 3) - 1;
    for (let y = 0; y <= h; y++) {
      const o = y > h * 0.6 ? lean : 0;
      c.set(x + o, y, z, G[y > h - 2 ? 2 : y > h * 0.4 ? 1 : 0]);
      if (y < h * 0.5) c.set(x + 1, y, z, G[0]);
    }
  });
};
const flower = (v: number): Draw => (c) => {
  tuft(v, 0.5)(c);
  const [A, B] = [[0xff8aa8, 0xffc4d4], [0xffd060, 0xfff0b0], [0xa8b4ff, 0xe0e4ff]][v];
  for (const [x, z, h] of [[-3, 0, 8], [2, 2, 6], [3, -3, 9]]) {
    c.box(x, 0, z, x, h, z, 0x4f8a3e).set(x + 1, h - 3, z, 0x6fae4a);
    c.box(x - 1, h + 1, z, x + 1, h + 1, z, A).box(x, h + 1, z - 1, x, h + 1, z + 1, A).set(x, h + 2, z, 0xffc53a).set(x - 1, h + 1, z + 1, B).set(x + 1, h + 1, z + 1, B);
  }
};
const herb = (grown: number): Draw => (c) => {
  if (!grown) return c.box(0, 0, 0, 0, 4, 0, 0x4f8a3e).box(-2, 3, 0, -1, 4, 0, 0x8cc65a).box(1, 4, 0, 3, 5, 0, 0x8cc65a).set(0, 5, 0, 0xffd060).slab(0, 3, -3, 3, 3, 0x5a3b2c);
  for (const [x, z, h] of [[0, 0, 13], [-4, 2, 9], [4, 1, 10], [1, -4, 8]]) {
    c.box(x, 0, z, x, h, z, 0x4f8a3e).box(x - 2, h >> 1, z, x - 1, (h >> 1) + 1, z, 0x7cb84e).box(x + 1, (h >> 1) - 1, z, x + 2, h >> 1, z, 0x7cb84e);
    // Heads like little suns.
    c.box(x - 2, h + 1, z - 2, x + 2, h + 1, z + 2, 0xffb42a).box(x - 1, h + 2, z - 1, x + 1, h + 2, z + 1, 0xffdc60 + GLOW).set(x, h + 3, z, 0xfff6c0 + GLOW);
    for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) c.set(x + a, h + 1, z + b, -1);
    c.set(x - 3, h + 1, z, 0xffdc60).set(x + 3, h + 1, z, 0xffdc60).set(x, h + 1, z - 3, 0xffdc60).set(x, h + 1, z + 3, 0xffdc60);
  }
};
const caps = (kind: number, grown = 1): Draw => (c) => {
  const [A, B, S] = kind ? [0x9a5cd6, 0xd8a0ff, 0xf4d8ff] : [0x2fa8a0, 0x74e6d0, 0xd4fff0];
  const cap = (x: number, z: number, h: number, r: number) => {
    c.box(x, 0, z, x + 1, h, z + 1, 0xf0dfb8).box(x, 0, z, x, h, z, 0xcdb583);
    for (let k = 0; k < 4; k++) {
      const q = r - (k === 3 ? 2 : k === 2 ? 1 : 0);
      for (let a = -q; a <= q + 1; a++) for (let b = -q; b <= q + 1; b++) if (Math.min(a + q, q + 1 - a) + Math.min(b + q, q + 1 - b) >= 1) c.set(x + a, h + k, z + b, k === 0 || (a * 5 + b * 3 + k + 90) % 9 === 0 ? S + GLOW : k === 3 ? B : A);
    }
  };
  if (!grown) return cap(0, 0, 2, 2), cap(-4, 2, 1, 1);
  cap(-2, -2, 9, 4);
  cap(4, 2, 5, 3);
  cap(-5, 4, 3, 2);
};
const bloom: Draw = (c) => {
  // A heart in a cup of leaves.
  const rows = ['.rr...rr.', 'rwwr.rrrr', 'rwrrrrrrr', 'rrrrrrrrd', '.rrrrrrd.', '..rrrrd..', '...rrd...', '....d....'];
  rows.forEach((row, r) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    const w = r < 5 ? 2 : r < 7 ? 1 : 0;
    for (let z = -w; z <= w; z++) c.set(i - 4, 14 - r, z, (ch === 'w' ? 0xffd0dc : ch === 'd' ? 0xc02a58 : 0xff4a78) + GLOW);
  }));
  c.box(0, 0, 0, 0, 6, 0, 0x4f8a3e);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) for (let k = 1; k <= 5; k++) c.box(dx * k, Math.round(k * (dx && dz ? 0.3 : 0.8)), dz * k, dx * k, Math.round(k * (dx && dz ? 0.3 : 0.8)) + (k < 4 ? 1 : 0), dz * k, k > 3 ? 0x9ad066 : 0x5f9e44);
};
/** A knot of root breaking the surface, with whatever leaf the country grows. */
const knot = (leaf: number, v: number): Draw => (c) => {
  const [B, L, D] = leaf === 2 ? [0x6c5a6a, 0x9484a0, 0x443848] : [0x85583a, 0xb07c50, 0x57362a];
  const [G, GL, GD] = [[0x5f9e40, 0x9ad066, 0x3f7434], [0xd8843a, 0xffc060, 0xa04c2c], [0xb8cdec, 0xffffff, 0x8aa4d0], [0x2f9c80, 0x74e6b8, 0x1f6a60]][leaf];
  const h = 9 + v * 3;
  for (let y = 0; y <= h; y++) {
    const w = y < 2 ? 5 : y < 4 ? 4 : y > h - 2 ? 4 : 3;
    c.slab(y, w, -w, w, 2, B);
  }
  // Roots arch out and dive back in.
  for (const [dx, dz, n] of v ? [[1, 0, 8], [-1, 1, 6], [0, -1, 7], [-1, 0, 7]] : [[1, 1, 6], [-1, 0, 8], [0, 1, 7], [1, -1, 6]]) for (let k = 3; k <= n; k++) {
    const y = Math.max(0, Math.round(4 - (k - 3) * 0.9));
    c.box(dx * k - 1, 0, dz * k - 1, dx * k + 1, y, dz * k + 1, B);
  }
  c.paint((x, y, z) => ((x * 5 + z * 7 + (y >> 2) + 90) % 6 === 0 ? D : (x * 3 + z * 5 + 90) % 7 === 0 ? L : null));
  c.slab(h, 3, -3, 3, 2, 0xe0b47c).slab(h, 2, -2, 2, 1, 0xc08a50).set(0, h, 0, 0xe0b47c);
  c.box(-1, 5, 4, 1, 7, 4, D).set(0, 6, 4, INK);
  // Clumps of leaves off three stubs.
  const clump = (x: number, y: number, z: number, r: number) => {
    for (let a = -r; a <= r; a++) for (let b = -r + 1; b <= r - 1; b++) for (let k = -r; k <= r; k++) {
      if (Math.abs(a) + Math.abs(b) * 1.3 + Math.abs(k) > r * 1.9 || (grain(x + a, y + b, z + k) < 14 && Math.abs(a) + Math.abs(k) > r)) continue;
      c.set(x + a, y + b, z + k, b >= r - 2 || grain(x + a, y + b, z + k) > 82 ? GL : b < 0 ? GD : G);
    }
  };
  clump(v ? -5 : 5, h - 1, -2, 4);
  clump(v ? 4 : -4, h + 2, -3, 4);
  clump(v ? 3 : -3, h - 3, 4, 3);
  if (leaf === 0) c.set(5, h + 3, -1, 0xff6a5a).set(-5, h + 6, -2, 0xff6a5a);
  if (leaf === 3) c.set(5, h + 3, -1, 0xc8fff0 + GLOW).set(-4, h + 5, -1, 0xc8fff0 + GLOW).set(-3, h, 6, 0xc8fff0 + GLOW);
};
const sapling: Draw = (c) => {
  c.slab(0, 4, -4, 4, 3, 0x5a3b2c).box(0, 0, 0, 0, 8, 0, 0x85583a).box(-3, 6, 0, -1, 7, 1, 0x5f9e40).box(1, 8, -1, 3, 9, 0, 0x7cc04e).box(-1, 9, 0, 0, 11, 1, 0x9ad066).box(-1, 4, -2, 0, 5, -1, 0x5f9e40);
};
const spike = (v: number): Draw => (c) => {
  const shard = (x: number, z: number, h: number, w: number, lx: number, lz: number) => {
    for (let y = 0; y < h; y++) {
      const s = y > h - 5 ? Math.max(0, w - Math.floor((y - h + 6) / 2)) : w;
      const [ox, oz] = [x + Math.round(y * lx), z + Math.round(y * lz)];
      for (let a = -s; a <= s; a++) for (let b = -s; b <= s; b++) if (Math.abs(a) + Math.abs(b) <= s * 1.5) c.set(ox + a, y, oz + b, a + b >= s ? 0xb878ff + GLOW : a > b ? 0x6c3cb8 : grain(ox + a, y >> 2, oz + b) < 16 ? 0xa468f0 : 0x8450d0);
    }
  };
  shard(0, -1, 22 + v * 5, 3, 0, 0);
  shard(v ? -4 : 4, 2, 14, 2, v ? -0.14 : 0.14, 0.05);
  shard(v ? 4 : -4, 1, 10, 2, v ? 0.2 : -0.2, 0.1);
  shard(0, 4, 7, 1, 0.05, 0.2);
  rock(c, 1, -4, 4, 2, 2, 0x5a4289, 0x7c60b4, 0x4b3676);
};
const cactus = (v: number): Draw => (c) => {
  const [G, L, D] = [0x4f9a54, 0x86cc72, 0x336e48];
  const h = 14 + v * 4;
  for (let y = 0; y <= h; y++) c.slab(y, y === h ? 2 : 3, y === h ? -2 : -3, y === h ? 2 : 3, 1, G);
  const s = v ? 1 : -1;
  c.box(Math.min(s * 3, s * 7), 6, -1, Math.max(s * 3, s * 7), 8, 1, G).box(Math.min(s * 5, s * 7), 6, -1, Math.max(s * 5, s * 7), 13, 1, G);
  c.box(Math.min(-s * 3, -s * 6), 9, -1, Math.max(-s * 3, -s * 6), 10, 1, G).box(Math.min(-s * 5, -s * 6), 9, -1, Math.max(-s * 5, -s * 6), 14, 1, G);
  c.paint((x, y, z, k) => (k !== G ? null : (x + z + 40) % 3 === 0 ? D : grain(x, y, z) < 12 ? 0xfff4d0 : grain(x, y, z) > 78 ? L : null));
  return c.box(-1, h + 1, -1, 1, h + 1, 1, 0xff7aa0).set(0, h + 2, 0, 0xffd060).set(s * 6, 14, 0, 0xff7aa0);
};
const bones: Draw = (c) => {
  const [B, D] = [0xe9e0c8, 0xb8a888];
  // A skull with a chipped crown, two ribs and a shin.
  c.box(-1, 0, 0, 5, 5, 5, B).box(0, 6, 1, 4, 6, 4, B).box(0, -1, 5, 4, 0, 6, D).box(0, 2, 6, 1, 3, 6, INK).box(3, 2, 6, 4, 3, 6, INK).set(2, 1, 6, INK).box(4, 5, 0, 5, 6, 1, -1).set(6, 2, 3, B);
  c.box(-7, 0, -3, 1, 0, -2, B).box(-8, 0, -4, -7, 1, -1, B).box(1, 0, -4, 2, 1, -1, B);
  for (const x of [-6, -4]) c.box(x, 0, 2, x, 3, 2, D).box(x, 3, 3, x, 4, 4, B).box(x, 0, 6, x, 3, 6, D).box(x, 4, 4, x, 4, 5, B);
};

/** A pot over a fire, hung from three legs. */
const kettle: Draw = (c) => {
  for (const [x, z] of [[-4, -3], [3, -4], [5, 2], [-5, 3], [0, 6], [-1, -6]]) rock(c, x, z, 2, 2, 3, 0x8e93aa, 0xb4b8c8, 0x5c6078);
  c.box(-4, 0, 0, 4, 1, 1, WDIM).box(0, 0, -4, 1, 2, 4, WOOD).box(-2, 1, -2, 2, 3, 2, 0xd8501c + GLOW).box(-1, 2, -1, 1, 5, 1, 0xff9a3a + GLOW).box(0, 3, 0, 0, 6, 0, 0xffd070 + GLOW).box(3, 1, -1, 3, 4, 0, 0xff9a3a + GLOW).box(-3, 1, 2, -3, 4, 2, 0xff9a3a + GLOW);
  // The pot itself: round-bellied, with a rolled lip and something good in it.
  [4, 6, 7, 7, 7, 7, 6].forEach((w, y) => c.slab(y + 6, w, -w, w, w > 5 ? 3 : 2, y === 0 ? 0x34303e : IRON));
  c.slab(13, 7, -7, 7, 3, STEEL).slab(13, 6, -6, 6, 3, 0xd07a34);
  c.paint((x, y, z, k) => (k === IRON ? (y === 11 ? 0x74859a : grain(x, y, z) < 8 ? 0x74859a : grain(x, y, z) > 88 ? 0x3c4050 : null) : k === 0xd07a34 && grain(x >> 1, 2, z >> 1) < 24 ? 0xffb060 : null));
  c.box(-3, 14, -1, -1, 14, 1, 0x2fa8a0).box(2, 14, 1, 4, 14, 2, 0xfff0cc).box(0, 14, -4, 1, 14, -3, 0x8cc65a).set(-2, 14, 0, 0xd4fff0 + GLOW);
  // Legs and chain. A ladle leans where you left it.
  for (const [dx, dz] of [[-1, 0.3], [1, 0.3], [0, -1]]) for (let y = 0; y <= 25; y++) {
    const r = 9 * (1 - y / 27);
    c.box(Math.round(dx * r), y, Math.round(dz * r), Math.round(dx * r) + (dx ? 0 : 1), y, Math.round(dz * r) + 1, y % 7 === 0 ? WLIT : WDIM);
  }
  c.box(-1, 23, -1, 1, 24, 1, GOLD).box(0, 15, 0, 0, 22, 0, STEEL).pair(7, 11, 0, 8, 12, 0, GOLD);
  for (let k = 0; k < 9; k++) c.set(3 + (k >> 1), 13 + k, 3 + (k >> 2), k > 6 ? WLIT : STEEL);
};
/** An old stone that remembers the others. */
const waystone: Draw = (c) => {
  const [B, L, D] = [0x6a7c88, 0x9cb0b8, 0x42525e];
  const R = 0x7cf0d8 + GLOW;
  c.slab(0, 8, -7, 7, 4, D).slab(1, 8, -7, 7, 4, B).slab(2, 7, -6, 6, 3, L);
  for (let y = 3; y <= 27; y++) c.slab(y, y < 6 ? 5 : y > 25 ? 3 : y > 22 ? 4 : 5, -3, 3, y > 24 ? 2 : 1, B);
  c.paint((x, y, z, k) => (k !== B ? null : y > 25 || (Math.abs(x) === 5 && y % 5 === 0) ? L : grain(x, y >> 1, z) < 10 ? L : grain(x, y >> 1, z) > 84 ? D : null));
  // A chip out of one shoulder, and moss where the water runs.
  c.box(3, 25, -3, 5, 27, 3, -1).box(4, 22, 1, 5, 24, 3, -1).box(-5, 3, 3, -3, 7, 4, 0x4f8a3e).box(-5, 7, 3, -4, 10, 4, 0x6fae4a).box(3, 3, 3, 5, 4, 4, 0x6fae4a).box(-3, 28, -2, 0, 28, 1, 0x6fae4a);
  // The mark: a root under a star, cut on both faces that can be seen.
  const rows = ['...x...', '..xxx..', '...x...', '.......', '...x...', '...x...', '.xxxxx.', 'x..x..x', 'x..x..x', 'x.....x'];
  rows.forEach((row, r) => [...row].forEach((ch, i) => {
    if (ch === 'x') c.set(i - 3, 22 - r, 4, R).set(i - 3, 22 - r, -4, R);
  }));
  for (const y of [8, 13, 18]) c.pair(6, y, -1, 6, y + 1, 1, R);
  for (const [x, z] of [[-7, 5], [6, 5], [7, -4], [-7, -4]]) c.box(x, 3, z, x + 1, 4, z + 1, R);
};

/** A square of stone that sits a little proud of the others. */
const plate: Draw = (c) => {
  c.box(-7, 0, -7, 7, 0, 7, 0x24403f).box(-6, 0, -6, 6, 1, 6, 0x8fb0a4).box(-5, 2, -5, 5, 2, 5, 0xb0ccb8).box(-2, 2, -2, 2, 2, 2, 0xd9432f).box(-1, 2, -1, 1, 2, 1, 0xff8a6a);
  for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) c.set(x, 2, z, 0x4e6e68);
};
const holes: Draw = (c) => {
  c.box(-7, 0, -7, 7, 0, 7, 0x3a5856).pair(7, 0, -7, 7, 1, 7, 0x6a908a).box(-7, 0, -7, 7, 1, -7, 0x6a908a).box(-7, 0, 7, 7, 1, 7, 0x6a908a);
  for (const x of [-4, 0, 4]) for (const z of [-4, 0, 4]) c.box(x - 1, 0, z - 1, x + 1, 0, z + 1, INK).set(x, 1, z, STEEL);
};
const spikes: Draw = (c) => {
  for (const x of [-4, 0, 4]) for (const z of [-4, 0, 4]) c.box(x - 1, 0, z - 1, x + 1, 5, z + 1, STEEL).box(x, 6, z, x, 9, z, 0xf6faff).box(x - 1, 0, z - 1, x + 1, 1, z + 1, IRON).set(x + 1, 5, z + 1, -1).set(x - 1, 5, z - 1, -1);
};
/** Iron-bound, and heavier than whatever is in it. */
const strongbox: Draw = (c) => {
  const B = 0x2f5a6a, L = 0x4c8a94, D = 0x1c3a48;
  c.box(-8, 0, -6, 8, 8, 6, B).box(-8, 9, -6, 8, 11, 6, B).box(-8, 12, -5, 8, 13, 5, L).box(-7, 14, -3, 7, 14, 3, L);
  c.paint((x, y, z, k) => (k === B ? (y === 4 ? D : grain(x, y, z) < 8 ? L : null) : (z + 20) % 4 === 0 ? B : null));
  c.box(-8, 8, -6, 8, 8, 6, D);
  for (const x of [-6, 0, 6]) c.box(x - 1, 0, 7, x + 1, 10, 7, GOLD).box(x - 1, 11, 6, x + 1, 12, 6, GOLD).box(x - 1, 14, -5, x + 1, 15, 5, GOLD).set(x, 2, 8, GLINT).set(x, 9, 8, GLINT);
  c.pair(9, 0, -6, 9, 1, 6, BRASS).pair(9, 7, -6, 9, 9, 6, GOLD).pair(9, 0, 5, 9, 11, 6, GOLD).pair(9, 0, -6, 9, 11, -5, GOLD);
  return c.box(-3, 4, 7, 3, 10, 8, GOLD).box(-2, 5, 9, 2, 9, 9, 0x74f0e0 + GLOW).box(0, 6, 10, 0, 8, 10, INK).box(-1, 16, -1, 1, 17, 1, 0x74f0e0 + GLOW);
};
/** Bars that come up out of the floor. */
const gate: Draw = (c) => {
  c.box(-8, 0, -3, 8, 1, 3, 0x38465e).box(-8, 24, -2, 8, 26, 2, 0x5a6c8a).box(-8, 12, -2, 8, 13, 2, 0xb8842c).box(-8, 27, -1, 8, 27, 1, 0xa8bcd8);
  for (let x = -7; x <= 7; x += 3) {
    for (let y = 2; y <= 30; y++) c.box(x, y, -1, x + 1, y, 0, y % 7 === 0 ? 0xc8d4e4 : 0x7c8ca4);
    c.box(x, 31, -1, x, 33, -1, 0xe8f0fa).box(x, 12, -3, x + 1, 13, 3, GOLD);
  }
  return c.box(-2, 15, -3, 2, 20, 3, 0xb8842c).box(-1, 16, -4, 1, 19, 4, 0xff7a4a + GLOW);
};
/** A bowl on a pillar. Touch it and it wants to see what you can do. */
const altar = (lit: boolean): Draw => (c) => {
  const [B, L, D] = [0x4c5c78, 0x7c90b0, 0x2c364a];
  c.slab(0, 8, -8, 8, 3, D).slab(1, 8, -8, 8, 3, B).slab(2, 7, -7, 7, 3, L);
  for (let y = 3; y <= 11; y++) c.slab(y, y > 9 ? 6 : 4, y > 9 ? -6 : -4, y > 9 ? 6 : 4, 2, y === 7 ? GOLD : B);
  c.slab(12, 7, -7, 7, 3, L).slab(13, 7, -7, 7, 3, B).slab(13, 5, -5, 5, 2, lit ? 0xff7a4a + GLOW : D);
  c.paint((x, y, z, k) => (k !== B ? null : grain(x, y, z) < 9 ? L : grain(x, y, z) > 90 ? D : null));
  for (const d of [-1, 1]) c.box(-1, 4, 5 * d, 1, 9, 5 * d, lit ? 0xffb06a + GLOW : D).box(5 * d, 4, -1, 5 * d, 9, 1, lit ? 0xffb06a + GLOW : D);
  if (!lit) return c.box(-2, 14, -1, 1, 14, 2, 0x8a94a4);
  for (const [x, z, h] of [[0, 0, 9], [-2, 1, 6], [2, -1, 7], [1, 2, 5], [-1, -2, 5]]) for (let y = 0; y < h; y++) c.box(x, 14 + y, z, x + (y < h - 3 ? 1 : 0), 14 + y, z, y > h - 3 ? 0xfff0b0 + GLOW : 0xff7a4a + GLOW);
  return c;
};
const [altarLit, altarOut] = [altar(true), altar(false)];
export const LIVE: Record<string, Draw> = { spikes, wet: WET, chunk };

const leafOf = (fl: number, v: number) => (fl === 5 ? 2 : fl === 4 || fl === 7 ? 1 : fl === 3 ? 3 : v > 0.86 ? 1 : 0);
export interface Put { key: string; draw: Draw; sway?: number; x: number; z: number; y?: number; turn: number; size?: number }

/** What a tile's thing looks like; walls behind it matter to torches and doors. */
export function thingOn(t: number, i: number, j: number, fl: number, wall: (a: number, b: number) => boolean): Put[] {
  const v = hash(i, j, 77), w = hash(i, j, 78);
  const [x, z] = [i + 0.5, j + 0.5];
  const F = Math.PI / 4;
  const two = v > 0.5 ? 1 : 0;
  const one = (key: string, draw: Draw, turn = 0, o: Partial<Put> = {}): Put[] => [{ key, draw, x, z, turn, ...o }];
  switch (t) {
    case 0:
      if (fl === 10 && v < 0.42) return one(`tuft${two}`, tuft(two), v * 6, { sway: 0.1, x: i + 0.2 + w * 0.6, z: j + 0.2 + v * 1.3, size: 0.55 + w * 0.3 });
      return [];
    case 19: {
      if (wall(0, -1)) return one('sconce', sconce, 0, { z: j + 0.02 });
      if (wall(-1, 0)) return one('sconce', sconce, Math.PI / 2, { x: i + 0.02 });
      return one('torch', torch);
    }
    case 20: return one('bench', bench, wall(-1, 0) && !wall(0, -1) ? Math.PI / 2 : 0);
    case 21: return one('furnace', furnace, wall(-1, 0) && !wall(0, -1) ? Math.PI / 2 : 0);
    case 22: return one('anvil', anvil, 0);
    case 23: return one('chest', chest, wall(-1, 0) && !wall(0, -1) ? Math.PI / 2 : 0);
    case 24: return one('door', door, wall(0, -1) || wall(0, 1) ? Math.PI / 2 : 0);
    case 25: return one('bed', bed, 0);
    case 28: return one('bloom', bloom, F);
    case 29: return one(`caps${fl === 6 ? 1 : 0}`, caps(fl === 6 ? 1 : 0), v * 6);
    case 30: return one('herb', herb(1), v * 6, { sway: 0.06 });
    case 31: return one('lantern', lantern(0xffc860, 0xfff0b8), F);
    case 34: return one(`pot${two}`, pot(two), v * 6);
    case 35: return [...one(`tuft${two}`, tuft(two, 1.5), v * 6, { sway: 0.1 }), ...one(`tuft${1 - two}`, tuft(1 - two), w * 6, { sway: 0.1, size: 0.8, x: x + v * 0.5 - 0.25 })];
    case 36: { const l = leafOf(fl, w); return one(`knot${l}${two}`, knot(l, two), Math.floor(v * 8) * F * 0.5); }
    case 38: return one('sapling', sapling, v * 6, { sway: 0.05 });
    case 39: return one(`spike${two}`, spike(two), v * 6);
    case 40: { const k = Math.floor(w * 3); return one(`flower${k}`, flower(k), v * 6, { sway: 0.08 }); }
    case 41: return one(`cactus${two}`, cactus(two), v * 6);
    case 42: return one('glowlamp', lantern(0x40c8d8, 0xc8fff8), F);
    case 43: return one('sprout', herb(0), v * 6);
    case 44: return one('capling', caps(0, 0), v * 6);
    case 45: return one('bones', bones, v * 6);
    case 53: case 60: case 61: case 62: case 64: case 65: case 66:
      return one(`home${t}`, HOME[t], wall(-1, 0) && !wall(0, -1) ? Math.PI / 2 : 0);
    case 63: return one('home63', HOME[63]);
    case 70: return one('taproot', BELOW[70], Math.PI / 4, { size: 1.5 });
    case 73: return one('gate', gate, wall(-1, 0) || wall(1, 0) ? 0 : Math.PI / 2);
    case 74: return one('altar', altarLit);
    case 75: return one('altarout', altarOut);
    case 71: return one('moonbell', BELOW[71], v * 6, { sway: 0.07 });
    case 54: case 56: case 58: return one(`home${t}`, HOME[t]);
    case 55: case 57: case 59: return one(`home${t}`, HOME[t], 0, { sway: 0.03 });
    case 49: return one('plate', plate);
    case 50: return one('holes', holes);
    case 51: return one('strongbox', strongbox, wall(-1, 0) && !wall(0, -1) ? Math.PI / 2 : 0);
    case 47: return one('kettle', kettle);
    case 48: return one('waystone', waystone, wall(-1, 0) && !wall(0, -1) ? Math.PI / 2 : 0);
    // Shown from the side, whichever way the room runs.
    case 78: case 79: case 80: case 81: return one(`under${t}`, UNEARTHED[t], F);
    case 82: case 83: case 84: case 85: case 86: case 87: case 88: case 89: return one(`under${t}`, UNEARTHED[t]);
    case 99: return [];
    case 100: case 101: case 102: case 103: case 104: case 105: case 106: case 107: case 108:
    case 110: case 111: case 112: case 113: case 114: case 115: case 116: case 117: case 118:
      return one(`wonder${t}`, WONDERS[t > 109 ? 1 : 0][t % 10], F, { size: 1.35 });
    case 90: case 91: case 92: case 93: case 94: case 95: case 96: case 97: case 98: return one(`nest${t}`, NESTS[t - 90], F, { size: 1.2 });
    case 46: return one('box', box, wall(-1, 0) && !wall(0, -1) ? Math.PI / 2 : 0);
  }
  return [];
}

/** Draws every thing in view, one instanced mesh per kind. */
export class Things {
  readonly group = new THREE.Group();
  private kinds = new Map<string, THREE.InstancedMesh>();
  private mats = new Map<number, THREE.Material>();
  private lists = new Map<string, Put[]>();

  rebuild(all: Put[]) {
    for (const l of this.lists.values()) l.length = 0;
    for (const p of all) {
      let l = this.lists.get(p.key);
      if (!l) this.lists.set(p.key, (l = []));
      l.push(p);
    }
    for (const [key, list] of this.lists) {
      let m = this.kinds.get(key);
      if (!list.length) {
        if (m) m.visible = false;
        continue;
      }
      if (!m || m.instanceMatrix.count < list.length) {
        if (m) {
          this.group.remove(m);
          m.dispose();
        }
        const sway = list[0].sway ?? 0;
        let mat = this.mats.get(sway);
        if (!mat) this.mats.set(sway, (mat = thingMaterial(sway)));
        m = new THREE.InstancedMesh(geo(key, list[0].draw), mat, Math.max(8, list.length * 2));
        m.castShadow = m.receiveShadow = true;
        m.frustumCulled = false;
        this.kinds.set(key, m);
        this.group.add(m);
      }
      m.visible = true;
      m.count = list.length;
      list.forEach((p, i) => m!.setMatrixAt(i, mat4.compose(at.set(p.x, p.y ?? 0, p.z), quat.setFromAxisAngle(up, p.turn), size.setScalar(p.size ?? 1))));
      m.instanceMatrix.needsUpdate = true;
    }
  }
}
const mat4 = new THREE.Matrix4();
const at = new THREE.Vector3();
const quat = new THREE.Quaternion();
const up = new THREE.Vector3(0, 1, 0);
const size = new THREE.Vector3();

/** For the item pictures: a thing by the tile it makes. */
export const THING_DRAW: Record<number, Draw> = { ...HOME, 19: torch, 20: bench, 21: furnace, 22: anvil, 24: door, 25: bed, 31: lantern(0xffc860, 0xfff0b8), 38: sapling, 42: lantern(0x40c8d8, 0xc8fff8), 46: box, 47: kettle, 48: waystone, 49: plate, 50: (c) => { holes(c); return spikes(c); } };
