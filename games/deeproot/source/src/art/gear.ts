import { RELICS } from './under';
import { WONDERS } from './wonders';
import * as THREE from 'three';
import { Carve } from '../engine/carve';
import type { Part, Rig } from '../engine/rig';
import { GLOW } from '../engine/voxel';
import { FINE, grain } from './kit';
import { LARDER } from './larder';
import { THING_DRAW } from './things';
import { HOMELY } from './home';
import { WARDROBE } from './wardrobe';

// What goes in the hand, lies on the ground and shows in the bag: one model for all three.

type Draw = (c: Carve) => unknown;
/** Base, lit, pale, dark. */
type Metal = [number, number, number, number];
const WOODEN: Metal = [0xa87040, 0xcc9458, 0xe6b880, 0x6b4229];
const COPPER: Metal = [0xe08848, 0xffb478, 0xffe0bc, 0x964a28];
const IRONS: Metal = [0xa9b8c8, 0xd4deea, 0xf6faff, 0x66758c];
const SUN: Metal = [0xf6b834, 0xffdc6c, 0xfff6c4, 0xb06e1c];
const PRISM: Metal = [0xe070dc, 0xff9cf0, 0xffe2fc, 0x8a3ca0];
const STAR: Metal = [0x6c8cf0, 0x9cc4ff, 0xe8f8ff, 0x2c3a78];
const RUST: Metal = [0x8c8490, 0xaca4ac, 0xccc4c8, 0x5c5264];
const HAFT = 0x8a5a36, HAFT_LIT = 0xa87448, HAFT_DIM = 0x6b4229;
const GOLD = 0xf0b04a, PALE = 0xffe09a, STEEL = 0xa9b8c8, IRON = 0x565b6c;

const lit = (m: Metal, k: number) => ((m === PRISM || m === STAR) && k > 0 ? m[k] + GLOW : m[k]);

/** Double-ended picks. Each step up is broader, better bound and brighter. */
const pick = (m: Metal, grade: number): Draw => (c) => {
  for (let y = -7; y <= 15; y++) c.box(0, y, 0, 1, y, 1, y % 6 === 0 ? HAFT_DIM : HAFT).set(1, y, 1, y % 6 === 0 ? HAFT_DIM : HAFT_LIT);
  const wrap = [0xd9432f, 0x2f9c96, 0x3f5fa8, 0xfff0d4, 0x5c3496][grade - 1];
  for (let y = -4; y <= 2; y++) c.box(0, y, 0, 1, y, 1, y % 2 ? wrap : 0x3a2430);
  c.box(-1, -8, -1, 2, -7, 2, grade > 2 ? m[0] : GOLD).box(-1, 3, -1, 2, 3, 2, GOLD);
  const rows = grade === 1 ? [
    '.....wwwwwww......',
    '..wwwpppppppwww...',
    'wwppssssssssppww..',
    'wss.........sspw..',
    'w.............spw.',
    '...............sw.',
    '................s.',
  ] : [
    '......wwwwwwwww......',
    '...wwwpppppppppwww...',
    '.wwppppssssssppppsww.',
    'wwpsss.........ssspw.',
    'wps..............sspw',
    'wp................sps',
    '...................sp',
    '...................sp',
    '....................s',
  ];
  const mid = (rows[0].length - 1) / 2;
  const ink: Record<string, number> = { w: lit(m, 2), p: lit(m, 1), s: m[0] };
  rows.forEach((row, r) => [...row].forEach((ch, i) => {
    if (ch in ink) for (let t = grade > 3 && r < 4 ? -1 : 0; t <= (grade > 3 && r < 4 ? 2 : 1); t++) c.set(t, 18 - r, Math.round(i - mid), t < 0 || t > 1 ? m[3] : ink[ch]);
  }));
  c.box(-1, 14, -2, 2, 18, 3, grade > 2 ? m[3] : IRON).box(-1, 14, -2, 2, 14, 3, GOLD).box(-1, 18, -2, 2, 18, 3, m[1]).box(0, 19, 0, 1, 19, 1, HAFT_LIT);
  for (const x of [-2, 3]) c.set(x, 16, -1, GOLD).set(x, 16, 2, GOLD);
  if (grade === 1) c.box(0, 17, 5, 1, 17, 6, -1).box(-1, 15, -1, 2, 16, 2, 0x9e7a4a);
  if (grade > 3) for (const x of [-2, 3]) c.box(x, 15, 0, x, 17, 1, (grade > 4 ? 0xfff0ff : 0xff8a2a) + GLOW);
};

const sword = (m: Metal, grade: number): Draw => (c) => {
  const long = 15 + grade;
  const w = grade > 3 ? 2 : 1;
  c.box(0, -4, 0, 1, 2, 1, HAFT_DIM);
  for (let y = -3; y <= 2; y += 2) c.box(0, y, 0, 1, y, 1, [HAFT_LIT, 0x2f9c96, 0xd9432f, 0xfff0d4, 0x5c3496][grade - 1]);
  c.box(-1, -6, -1, 2, -5, 2, grade > 1 ? GOLD : HAFT_LIT).box(-1, 3, -4, 2, 4, 5, grade > 1 ? GOLD : HAFT).box(-1, 4, -4, 2, 4, 5, grade > 1 ? PALE : HAFT_LIT).box(-1, 5, -5, 2, 5, -4, GOLD).box(-1, 5, 5, 2, 5, 6, GOLD);
  for (let y = 5; y <= 5 + long; y++) {
    const e = 5 + long - y;
    const s = Math.min(w + 1, e);
    for (let z = -s; z <= s + 1; z++) {
      const edge = z === -s || z === s + 1;
      c.box(0, y, z, 1, y, z, edge ? lit(m, 2) : z === 0 || z === 1 ? (y % 5 === 0 && grade > 3 ? lit(m, 2) : m[3]) : lit(m, z < 0 ? 1 : 0));
    }
  }
  if (grade > 2) c.box(-1, 3, 0, 2, 4, 1, (grade === 3 ? 0xd9432f : grade === 4 ? 0xff8a2a : 0xfff0ff) + GLOW);
  if (grade === 1) c.box(0, 12, 2, 1, 13, 3, -1).box(0, 9, -2, 1, 9, -2, -1);
};

const bow = (m: Metal, grade: number): Draw => (c) => {
  for (let y = -11; y <= 11; y++) {
    const z = Math.round(5 - (y * y) / 15) + (Math.abs(y) > 9 ? 1 : 0);
    const k = Math.abs(y) < 3 ? HAFT_DIM : y % 4 === 0 ? m[3] : lit(m, Math.abs(y) > 8 ? 2 : 0);
    c.box(0, y, z, 1, y, z + 1, k).box(0, y, z + 2, 0, y, z + 2, lit(m, 1));
    c.set(0, y, -5, grade > 2 ? 0xffe0ff + GLOW : 0xf4ecd8);
  }
  c.box(-1, -2, 4, 2, 2, 7, grade > 1 ? 0x2f9c96 : HAFT).box(-1, 0, 4, 2, 0, 7, PALE);
  c.pair(0, 11, -5, 0, 12, -2, GOLD).box(0, -12, -5, 0, -11, -2, GOLD);
  if (grade > 1) c.box(0, 7, 3, 1, 8, 6, GOLD).box(0, -8, 3, 1, -7, 6, GOLD);
};
/** Lies along z, point first, as it flies. */
export const arrow: Draw = (c) => {
  c.box(0, 0, -7, 0, 0, 7, HAFT_LIT).box(-1, 0, 7, 1, 0, 8, STEEL).box(0, -1, 7, 0, 1, 8, STEEL).box(0, 0, 9, 0, 0, 10, 0xf6faff);
  c.box(-1, 0, -7, 1, 0, -4, 0xfff0d4).box(0, -1, -7, 0, 1, -4, 0xd9432f);
};

const lumps = (k: Metal, glow = false): Draw => (c) => {
  const one = (x: number, y: number, z: number, s: number) => {
    for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) for (let d = 0; d < s; d++) if (+(a === 0 || a === s - 1) + +(b === 0 || b === s - 1) + +(d === 0 || d === s - 1) < 3) c.set(x + a, y + b, z + d, b === s - 1 ? k[2] + (glow ? GLOW : 0) : b === 0 ? k[3] : grain(x + a, b, z + d) < 30 ? k[1] : k[0]);
  };
  one(-7, 0, -2, 7); one(0, 0, -4, 6); one(-1, 0, 2, 6); one(-3, 6, -2, 5);
};
const gem = (k: Metal): Draw => (c) => {
  for (const [x, z, h, s] of [[0, 0, 15, 3], [-5, 1, 9, 2], [5, 0, 10, 2], [1, 5, 7, 2]]) for (let y = 0; y < h; y++) {
    const r = y > h - 5 ? Math.max(0, s - Math.floor((y - h + 6) / 2)) : s;
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.abs(a) + Math.abs(b) <= r * 1.6) c.set(x + a, y, z + b, a + b >= r ? k[2] + GLOW : a > b ? k[0] : k[1]);
  }
};
const bars = (k: Metal): Draw => (c) => {
  const bar = (x: number, y: number, z: number) => { for (let b = 0; b < 5; b++) c.box(x - 3 + (b >> 1), y + b, z - 7 + (b >> 1), x + 3 - (b >> 1), y + b, z + 7 - (b >> 1), b === 4 ? k[2] : b === 0 ? k[3] : k[b === 3 ? 1 : 0]); };
  bar(-4, 0, 0); bar(4, 0, 0); bar(0, 5, 0);
};
const heart = (k: Metal): Draw => (c) => {
  const rows = ['..rrr...rrr..', '.rwwrr.rrrrr.', 'rwwrrrrrrrrrr', 'rwrrrrrrrrrrd', 'rrrrrrrrrrrrd', 'rrrrrrrrrrrdd', '.rrrrrrrrrdd.', '..rrrrrrrdd..', '...rrrrrdd...', '....rrrdd....', '.....rdd.....', '......d......'];
  rows.forEach((row, r) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    const w = r === 0 || r > 9 ? 1 : 2;
    for (let z = -w; z <= w; z++) c.set(i - 6, 12 - r, z, (ch === 'w' ? k[2] : ch === 'd' ? k[3] : grain(i, r, 1) < 14 ? k[1] : k[0]) + GLOW);
  }));
};
const block = (tones: number[], gap: number, top: number, kind: 'rock' | 'brick' | 'plank' | 'flat' = 'rock', glow = 0): Draw => (c) => {
  c.box(-7, 0, -7, 7, 13, 7, tones[0]);
  c.paint((x, y, z) => {
    const u = Math.abs(x) === 7 ? z + 20 : x + 7;
    const edge = +(Math.abs(x) === 7) + +(Math.abs(z) === 7) + +(y === 0 || y === 13);
    if (kind === 'rock' && edge === 3) return -1;
    if (y === 13) return kind === 'brick' ? ((x + 7) % 8 === 0 || (z + 7) % 5 === 0 ? gap : top) : kind === 'plank' ? ((z + 7) % 5 === 0 ? gap : top) : grain(x >> 1, 1, z >> 1) < 18 ? tones[1] : top;
    if (kind === 'brick' || kind === 'plank') {
      const r = Math.floor(y / 5);
      return y % 5 === 0 || (u + r * 4) % (kind === 'brick' ? 8 : 15) === 0 ? gap : tones[(r + Math.floor(u / 8)) % tones.length];
    }
    if (kind === 'flat') return (x + y + z + 40) % 9 === 0 ? tones[1] : tones[0];
    const r = Math.floor((y + ((u >> 2) % 2)) / 5);
    return (y + ((u >> 2) % 2)) % 5 === 0 || (u + r * 3) % 7 === 0 ? gap : glow && grain(x, y, z) < 9 ? glow : tones[(r * 2 + Math.floor((u + r * 3) / 7)) % tones.length];
  });
};
const tiles = (tones: number[], gap: number, plank: boolean): Draw => (c) => {
  c.box(-8, 0, -8, 8, 2, 8, tones[0]).paint((x, y, z) => (y < 2 ? gap : plank ? ((z + 8) % 4 === 0 ? gap : tones[((z + 8) >> 2) % tones.length]) : (x + 8) % 8 === 0 || (z + 8) % 8 === 0 ? gap : tones[(((x + 8) >> 3) + ((z + 8) >> 3)) % tones.length]));
};
const suit = (m: Metal): Draw => (c) => {
  for (let y = 0; y <= 13; y++) c.slab(y, y < 2 ? 7 : y > 10 ? 8 : 6, -3, 3, 1, m[0]);
  c.pair(7, 8, -3, 10, 13, 3, m[1]).pair(7, 8, -3, 10, 8, 3, m[3]).box(-3, 11, -3, 3, 13, 3, -1);
  c.paint((x, y, _z, k) => (k !== m[0] ? null : y === 0 ? m[3] : y % 3 === 0 ? m[1] : (x + y + 30) % 5 === 0 ? m[3] : null));
  return c.box(-2, 5, 4, 2, 9, 4, m[2]).box(-1, 6, 5, 1, 8, 5, m === PRISM ? 0xfff0ff + GLOW : m === STAR ? 0xffffff + GLOW : 0x2f9c96);
};
const cap = (A: number, B: number, S: number): Draw => (c) => {
  c.box(-2, 0, -2, 2, 7, 2, 0xf0dfb8).pair(2, 0, -2, 2, 7, 2, 0xcdb583);
  [[7, 7], [8, 8], [9, 8], [10, 7], [11, 6], [12, 4]].forEach(([y, w]) => c.slab(y, w, -w, w, 3, y > 10 ? B : A));
  for (const [x, y, z] of [[-4, 11, 4], [3, 11, 5], [5, 10, -1], [0, 12, 0]]) c.box(x, y, z, x + 1, y + 1, z + 1, S);
};

const WOOD_LOG: Draw = (c) => {
  for (const [y, z] of [[3, -4], [3, 4], [10, 0]]) for (let x = -8; x <= 8; x++) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (Math.abs(a) + Math.abs(b) <= 4) c.set(x, y + a, z + b, x === 8 ? (Math.abs(a) + Math.abs(b) > 3 ? 0x6b4229 : (Math.max(Math.abs(a), Math.abs(b)) & 1 ? 0xc08a50 : 0xe6b880)) : grain(x >> 2, a, b + z) < 25 ? 0x6b4229 : a > 1 ? 0xa87448 : 0x85583a);
};
const DRAW: Record<string, Draw> = {
  ...LARDER,
  ...WARDROBE,
  ...HOMELY,
  ...RELICS,
  ...Object.fromEntries(WONDERS[1].map((d, k) => [`won${k}`, d])),
  soil: block([0xa8693f, 0xb97a4a, 0x955a38], 0x54302c, 0x7cb84e), stone: block([0x7d8199, 0x8e93aa, 0x6c7088], 0x363850, 0x9ca0b4), sand: block([0xd8a860, 0xe8c078], 0xb8864c, 0xf0cc88, 'flat'), snow: block([0x94acd6, 0xb4c8e8, 0x7f98c8], 0x5e78aa, 0xf4faff),
  plank: block([0xb87c48, 0xa86e3e, 0xc88c54], 0x6b3f28, 0xd09a60, 'plank'), brick: block([0x9296ac, 0x8488a0, 0xa2a6ba], 0x4c4f66, 0xa8acc0, 'brick'), moss: block([0x35686c, 0x417a7a, 0x2c5a60], 0x163038, 0x4cb890, 'rock', 0x9affee + GLOW), slate: block([0x6a4f9e, 0x7c60b4, 0x5a4289], 0x2a1c4c, 0x8c70c8),
  pale: block([0xcabcac, 0xdccebe, 0xb8a898], 0x4c3e4c, 0x5cc8c0), nightglass: block([0x2c3664, 0x3a4678, 0x242c56], 0x0e1226, 0x7c94d8, 'rock', 0xe8f6ff + GLOW),
  basalt: block([0x564552, 0x655260, 0x4a3b48], 0x241a24, 0x75626e, 'rock', 0xff7a22 + GLOW), ice: block([0x86c4ee, 0xc4e8fc], 0x4a8cc4, 0xb8e2fa, 'flat'), oldbrick: block([0x5f8a84, 0x537a76, 0x6f9c94], 0x24403f, 0x6f9c80, 'brick'),
  glass: (c) => { c.box(-7, 0, -7, 7, 13, 7, 0xd8f4fc).paint((x, y, z) => (+(Math.abs(x) > 5) + +(Math.abs(z) > 5) + +(y < 2 || y > 11) >= 2 ? 0x8fb8c8 : (x - y + z + 60) % 9 < 2 ? 0xffffff : 0xb4e0f0)); },
  platform: tiles([0xc08a50, 0xa87040, 0xb47a48], 0x6b3f28, true), path: tiles([0x9a9eb4, 0x868aa2], 0x565a72, false),
  seed: (c) => { [3, 5, 6, 6, 6, 5, 4, 2].forEach((w, y) => c.slab(y, w, -w, w, 2, y > 5 ? 0x6b4229 : 0xb07c50)); c.paint((x, y, z, k) => (k === 0xb07c50 && (x + y + z + 40) % 4 === 0 ? 0xd8a870 : null)); c.box(0, 8, 0, 0, 11, 0, 0x5f9e40).box(1, 11, 0, 4, 12, 1, 0x9ad066).box(-3, 10, 0, -1, 11, 1, 0x6fae4a); },
  wood: WOOD_LOG, copper: lumps([0xe8793a, 0xffb074, 0xffd8b0, 0x9c4426]), iron: lumps([0xc8a898, 0xe8d0c0, 0xfff4ea, 0x7c6058]), sun: gem([0xf0a020, 0xffc83c, 0xffec90, 0xc07820]), prism: gem([0xd050c0, 0xf07ae0, 0xffc0f6, 0xa8349c]), ember: lumps([0xe04a1c, 0xff7a2c, 0xffc860, 0x7c2010], true),
  shard: gem([0x8a54dc, 0xb080f8, 0xdcb8ff, 0x5a3496]), cubar: bars(COPPER), febar: bars(IRONS), subar: bars(SUN),
  gel: (c) => { [6, 7, 7, 7, 6, 5, 4].forEach((w, y) => c.slab(y, w, -w, w, 2, y < 2 ? 0x3a8c4c : y > 5 ? 0x92e06c : 0x5cba52)); c.box(-3, 7, 1, -1, 7, 3, 0xdcffb0).box(5, 0, 5, 7, 1, 7, 0x3a8c4c).box(-9, 0, -2, -7, 1, 0, 0x5cba52); },
  herb: (c) => { c.box(0, 0, 0, 1, 9, 1, 0x4f8a3e).box(-4, 3, 0, -1, 4, 1, 0x7cb84e).box(2, 5, 0, 5, 6, 1, 0x7cb84e); for (let a = -5; a <= 6; a++) for (let b = -5; b <= 6; b++) if (Math.max(Math.abs(a - 0.5), Math.abs(b - 0.5)) < 3 || (Math.abs(a - 0.5) + Math.abs(b - 0.5) < 7 && (a + b) % 2 === 0)) c.box(a, 10, b, a, 11, b, Math.max(Math.abs(a - 0.5), Math.abs(b - 0.5)) < 2 ? 0xfff6c0 + GLOW : 0xffb42a); },
  cap: cap(0x2fa8a0, 0x74e6d0, 0xd4fff0 + GLOW), berry: cap(0xb8703a, 0xe0a060, 0xfff0c8),
  cactus: (c) => { [4, 5, 5, 5, 5, 5, 4].forEach((w, y) => c.slab(y * 2, w, -w, w, 2, 0x4f9a54).slab(y * 2 + 1, w, -w, w, 2, 0x4f9a54)); c.paint((x, y, z) => ((x + z + 40) % 3 === 0 ? 0x336e48 : grain(x, y, z) < 12 ? 0xfff4d0 : null)); c.box(-1, 14, -1, 1, 15, 1, 0xff7aa0); },
  cloth: (c) => { c.box(-7, 0, -5, 7, 2, 5, 0x9a7e54).box(-6, 3, -5, 7, 5, 5, 0xc4a674).box(-7, 6, -4, 6, 7, 4, 0xa88a5c); c.paint((x, y, z) => ((x + z + 40) % 6 === 0 ? 0x73593a : null)); c.box(-1, 0, -6, 1, 8, 5, 0xa83c34).box(-1, 0, 6, 1, 8, 6, 0xd9432f); },
  wing: (c) => { for (let x = -8; x <= 8; x++) { const t = 12 - Math.abs(x - 2); const d = 5 + Math.round(Math.abs(Math.sin((x + 8) * 0.6)) * 4); c.box(x, Math.max(0, t - d), 0, x, t, 0, (x + 8) % 5 === 0 ? 0x46305f : 0x8a4a70).box(x, t, 0, x, t + 1, 1, 0x6a4a8a); } },
  potion: (c) => { [4, 5, 6, 6, 6, 6, 5, 4].forEach((w, y) => c.slab(y, w, -w, w, 2, y > 5 ? 0xe8f4f8 : y === 5 ? 0xffb0a8 + GLOW : 0xe8404c)); c.paint((x, y, z, k) => (k === 0xe8404c && grain(x, y, z) < 14 ? 0xff8a80 + GLOW : null)); c.box(-2, 8, -2, 2, 11, 2, 0xe8f4f8).box(-3, 11, -3, 3, 11, 3, 0xb8d4e0).box(-2, 12, -2, 2, 14, 2, 0xa87448).box(-5, 3, 6, -4, 6, 6, 0xffffff).slab(9, 3, -3, 3, 1, GOLD); },
  bloom: heart([0xff4a78, 0xff7a9c, 0xffd0dc, 0xc02a58]), heart0: heart([0x5cc83c, 0x8ce860, 0xe0ffc0, 0x2c7c34]), heart1: heart([0xa860f0, 0xd09cff, 0xf6e4ff, 0x6430a8]), heart2: heart([0xff6a20, 0xffa040, 0xfff0a8, 0xb82c10]),
  pick1: pick(RUST, 1), pick2: pick(COPPER, 2), pick3: pick(IRONS, 3), pick4: pick(SUN, 4), pick5: pick(PRISM, 5), sword1: sword(WOODEN, 1), sword2: sword(COPPER, 2), sword3: sword(IRONS, 3), sword4: sword(SUN, 4), sword5: sword(PRISM, 5), pick6: pick(STAR, 5), sword6: sword(STAR, 5), bow4: bow(STAR, 3), star: gem([0x58a8f8, 0x9cd0ff, 0xf0fcff, 0x2c54a0]), stbar: bars(STAR), night: heart([0x4c5a94, 0x8c9cf0, 0xf0fcff, 0x1c2244]),
  sword7: sword([0xa83c50, 0xe06a78, 0xffd0d0, 0x5c1c30], 5), bow5: bow([0x3aa890, 0x7ce0c8, 0xe0fff4, 0x1c5c54], 3),
  chart: (c) => { c.box(-8, 0, -6, 8, 1, 6, 0xe8d0a0).pair(8, 0, -7, 10, 3, 7, 0xc8a468).pair(9, 1, -8, 9, 2, 8, 0x94602c); for (const [x, z] of [[-6, 3], [-5, 2], [-4, 2], [-3, 1], [-1, 0], [0, 0], [2, -1], [3, -2]]) c.box(x, 2, z, x, 2, z, 0x6b4229); return c.box(4, 2, -4, 6, 2, -4, 0xd9432f).box(5, 2, -5, 5, 2, -3, 0xd9432f).box(-5, 2, -4, -2, 2, -3, 0x7cb84e).box(1, 2, 3, 4, 2, 4, 0x6aa4d8); },
  bow1: bow(WOODEN, 1), bow2: bow(IRONS, 2), bow3: bow(PRISM, 3), arrow,
  // A mossback's horn, hollowed and bound: a wide mouth, two bends, and a gold tip to blow.
  horn: (c) => {
    for (let k = 0; k <= 30; k++) {
      const a = (k / 30) * 3.5;
      const x = Math.round(Math.cos(a) * 10 - 1), y = Math.round(Math.sin(a) * 11 + (k > 20 ? (k - 20) * 0.3 : 0) - 3);
      const w = Math.max(1, Math.round(5 - k * 0.14));
      c.box(x - w, y - w, -w, x + w, y + w, w, k > 27 || k === 9 || k === 10 || k === 19 ? GOLD : (k >> 1) % 2 ? 0xefe0b8 : 0xcfb888);
    }
    c.box(3, -9, -6, 15, -7, 6, GOLD).box(5, -9, -4, 13, -8, 4, 0x2a1c18);
  },
  lure: (c) => { c.slab(0, 5, -5, 5, 2, IRON).box(-3, 1, -3, 3, 9, 3, 0xe090ff + GLOW).box(-1, 3, 4, 1, 7, 4, 0xfff0ff + GLOW); for (const x of [-4, 4]) for (const z of [-4, 4]) c.box(x, 1, z, x, 10, z, 0x5c3496); c.slab(10, 5, -5, 5, 2, 0x5c3496).slab(11, 3, -3, 3, 1, GOLD).pair(3, 12, 0, 5, 14, 0, 0xd8a0ff).pair(5, 14, 0, 8, 17, 0, 0xffe0ff).box(-1, 12, 0, 1, 14, 0, GOLD); },
  drum: (c) => { for (let y = 0; y <= 10; y++) c.slab(y, 7, -7, 7, 3, 0xb8402a); c.paint((x, y, z) => { const u = Math.abs(x) > Math.abs(z) ? z : x; return Math.abs(((u + 40 + y) % 8) - 4) === 0 ? PALE : y < 1 || y > 9 ? GOLD : null; }); c.slab(11, 7, -7, 7, 3, 0xf4e6cc).slab(11, 3, -3, 3, 1, 0xff8a2a + GLOW).box(6, 12, -8, 7, 12, 6, HAFT_LIT).box(5, 11, 5, 8, 13, 8, 0xfff0d4); },
  gloves: (c) => { for (const s of [-1, 1]) { const b = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, k: number) => c.box(Math.min(x0 * s, x1 * s), y0, z0, Math.max(x0 * s, x1 * s), y1, z1, k); b(2, 0, -3, 8, 4, 3, 0x6f9c94); b(2, 5, -2, 8, 9, 3, 0xa87448); b(2, 4, -3, 8, 4, 3, GOLD); for (const x of [2, 4, 6, 8]) b(x, 10, -1, x, 12, 2, 0x8a5230); b(1, 6, 0, 1, 8, 2, 0x8a5230); b(4, 6, 4, 6, 8, 4, 0x8e93aa); } },
  band: (c) => { for (let a = -7; a <= 7; a++) for (let b = -7; b <= 7; b++) { const r = Math.hypot(a, b); if (r > 4.6 && r < 7.4) c.box(a, 0, b, a, 5, b, (a * 2 + b + 40) % 5 === 0 ? 0x94582c : 0xeab868).set(a, 6, b, 0xffe2a0); } c.box(-2, 1, 7, 2, 6, 9, 0x2f9c96).box(-1, 2, 10, 1, 5, 11, 0xffb03a + GLOW).box(0, 6, 9, 0, 10, 10, 0xffb03a + GLOW).set(0, 11, 11, 0xfff0b0 + GLOW); },
  crown: (c) => { for (let a = -8; a <= 8; a++) for (let b = -8; b <= 8; b++) { const r = Math.hypot(a, b); if (r > 5.6 && r < 8.4) c.box(a, 0, b, a, 2, b, 0x5478ac).set(a, 3, b, GOLD); } for (const [x, z, h] of [[0, 7, 9], [5, 5, 6], [-5, 5, 6], [7, 0, 7], [-7, 0, 7], [5, -5, 6], [-5, -5, 6], [0, -7, 7]]) for (let y = 0; y < h; y++) c.box(x, 4 + y, z, x + (y < h - 2 ? 1 : 0), 4 + y, z + (y < h - 2 ? 1 : 0), y > h - 3 ? 0x8cf4ff + GLOW : y % 2 ? 0xa4d4f4 : 0x6aa4d8); },
  // A dried pod on a stick; and a row of icicles that were tuned by ear.
  rattle: (c) => { for (let y = -4; y <= 4; y++) c.box(0, y, 0, 1, y, 1, HAFT); [3, 5, 6, 6, 6, 5, 3].forEach((w, y) => c.slab(y + 5, w, -w + 1, w, 2, 0xd8942c)); c.paint((x, y, z, k) => (k === 0xd8942c && (x + z + 40) % 4 === 0 ? 0x9a5a20 : k === 0xd8942c && y === 10 ? 0xffd264 : null)); c.box(-1, 4, -1, 2, 4, 2, 0xd9432f).box(0, 12, 0, 1, 14, 1, 0xfff0d4).pair(3, 0, 1, 3, 3, 1, 0xd9432f); },
  tune: (c) => { c.box(-9, 0, -7, 9, 1, 7, HAFT).box(-8, 2, -6, 8, 8, 6, 0x2a3058).box(-9, 9, -7, 9, 9, 7, 0xf0b04a); c.paint((x, y, z, k) => (k === 0x2a3058 && (x * 3 + y * 5 + z * 7 + 200) % 23 === 0 ? 0x9adcff + GLOW : null)); c.box(-2, 3, 7, 2, 7, 7, 0xf0b04a).box(-1, 4, 8, 1, 6, 8, 0xff8ab4 + GLOW).box(10, 4, 0, 12, 5, 1, 0xf0b04a).box(12, 4, 0, 13, 9, 1, 0xe8dcc8); return c.slab(10, 4, -3, 3, 1, 0xe8dcc8).box(-1, 11, -1, 1, 16, 1, 0xe8dcc8).box(-4, 14, 0, 4, 15, 0, 0xfff6e6).box(-1, 17, -1, 1, 19, 1, 0xf0fcff + GLOW); },
  dawn: (c) => { for (let a = -6; a <= 6; a++) for (let b = -7; b <= 8; b++) for (let d = -6; d <= 6; d++) { const w = b > 0 ? 6 - b * 0.62 : 6 - Math.abs(b) * 0.5; if (Math.hypot(a, d) < w) c.set(a, b + 8, d, (Math.hypot(a, d) < w - 1.6 ? 0xfff8d0 : (a + b * 2 + d + 90) % 5 === 0 ? 0xfff0a0 : (a * 3 + d + 60) % 7 === 0 ? 0xff9a50 : 0xffc84a) + GLOW); } for (const [x, z] of [[6, 0], [-6, 0], [0, 6], [0, -6]]) c.box(x - (z ? 1 : 0), 1, z - (x ? 1 : 0), x + (z ? 1 : 0), 6, z + (x ? 1 : 0), 0x5c9a44).set(x, 7, z, 0x8cc460); return c.box(-1, 16, -1, 1, 18, 1, 0x5c9a44).box(1, 18, 0, 5, 19, 1, 0x8cc460); },
  mask: (c) => { [[0, 3], [1, 4], [2, 4], [3, 5], [4, 6], [5, 7], [6, 7], [7, 7], [8, 7], [9, 6], [10, 5]].forEach(([y, w]) => c.slab(y, w, 0, 3, 1, 0xe8dcc8)); return c.pair(2, 5, 4, 5, 8, 4, 0x1a1020).pair(3, 6, 5, 4, 7, 5, 0xff8ab4 + GLOW).box(0, 1, 4, 0, 10, 4, 0xfff6e6).pair(5, 11, 1, 6, 15, 2, 0xe8dcc8).pair(7, 14, 1, 9, 15, 2, 0xfff6e6).pair(6, 16, 1, 7, 19, 2, 0xe8dcc8).pair(9, 16, 1, 9, 17, 1, 0x9adcff + GLOW); },
  chime: (c) => { c.box(-8, 13, -1, 8, 15, 1, HAFT).box(-8, 15, -1, 8, 15, 1, HAFT_LIT).box(-1, 16, 0, 1, 18, 0, GOLD); [[-7, 9], [-4, 11], [-1, 7], [2, 12], [5, 8]].forEach(([x, h]) => { c.box(x, 12, 0, x, 12, 0, 0xfff0d4); for (let y = 0; y < h; y++) c.box(x, 11 - y, 0, x + (y < h - 2 ? 1 : 0), 11 - y, y < h - 2 ? 1 : 0, y > h - 3 ? 0xe8faff + GLOW : y % 3 ? 0xa4d4f4 : 0x6aa4d8); }); },
  arm1: suit(COPPER), arm2: suit(IRONS), arm3: suit(SUN), arm4: suit(PRISM), arm5: suit(STAR),
  boots: (c) => { c.pair(2, 0, -4, 6, 10, 0, 0x4f8fc4).pair(2, 0, 0, 6, 3, 5, 0x4f8fc4).pair(2, 0, -4, 6, 0, 5, 0x2c4a78).pair(1, 9, -5, 7, 11, 1, 0xfff4e0).pair(3, 4, 1, 5, 4, 1, GOLD).pair(7, 5, -5, 7, 8, -3, 0xffffff).pair(7, 7, -8, 7, 9, -5, 0xd8ecff); },
  lamp: (c) => { c.slab(0, 7, -7, 7, 3, 0xcc8420); [7, 7, 7, 6, 5].forEach((w, y) => c.slab(y + 1, w, -w, w, 3, 0xf6b82e)); c.box(-1, 5, -7, 1, 7, 7, 0xffdc6a).box(-3, 1, 7, 3, 7, 9, IRON).box(-2, 2, 10, 2, 6, 10, 0x74f0e0 + GLOW).box(-1, 3, 11, 1, 5, 11, 0xe0fffa + GLOW); },
  ring: (c) => { for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) if (Math.max(Math.abs(a), Math.abs(b)) > 3 && Math.abs(a) + Math.abs(b) < 10) c.box(a, b + 6, -1, a, b + 6, 1, a + b < -2 ? 0xf0b04a : b > 3 ? 0xffe09a : 0xd8942c); c.box(-3, 12, -2, 3, 15, 2, 0xd9432f).box(-3, 16, -2, -1, 17, 2, STEEL).box(1, 16, -2, 3, 17, 2, STEEL); },
};
const PLACED: Record<string, number> = { torch: 19, bench: 20, furnace: 21, anvil: 22, door: 24, bed: 25, lantern: 31, glowlamp: 42, box: 46, kettle: 47, way: 48, plate: 49, spikes: 50, cot: 53, table: 60, chair: 61, shelf: 62, rug: 63, planter: 64, tank: 65, hearth: 66 };
export const drawOf = (id: string): Draw => DRAW[id] ?? THING_DRAW[PLACED[id]] ?? DRAW.stone;
/** Shown from the side in the bag. */
const FISH = /^(minnow|glowfin|char|king|moonray)$/;
export const LONG = /^(pick|sword|bow|rod|spear|staff|arrow$)/;

const geos = new Map<string, THREE.BufferGeometry>();
export function itemGeo(id: string): THREE.BufferGeometry {
  let g = geos.get(id);
  if (!g) {
    const c = new Carve();
    drawOf(id)(c);
    geos.set(id, (g = c.build(FINE)));
  }
  return g;
}
/** The same model as something to hold. */
export function heldPart(id: string): Part {
  const tool = LONG.test(id);
  return { key: `held-${id}`, at: tool ? [0, -6, 1] : [0, -6.4, 2.6], grain: tool ? 1 : /^(torch|lantern|glowlamp|horn|lure|drum|rattle|chime|tune|dawn)$/.test(id) ? 0.6 : id.startsWith('beast') ? 0.22 : 0.42, carve: () => { const c = new Carve(); drawOf(id)(c); return c; } };
}

/** Pictures for the bag, drawn once each with the real model. */
export class Icons {
  private urls = new Map<string, string>();
  private scene = new THREE.Scene();
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -20, 20);
  private mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  private mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.mat);

  constructor(private gl: THREE.WebGLRenderer) {
    this.mat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.25, vGlow);\noutgoingLight = pow(clamp(outgoingLight, 0., 1.), vec3(1. / 2.2));\n#include <opaque_fragment>');
    };
    const sun = new THREE.DirectionalLight(0xfff2dc, 2.6);
    sun.position.set(-2, 5, 4);
    this.scene.add(this.mesh, sun, new THREE.HemisphereLight(0xffffff, 0x8a86b0, 1.7));
  }
  url(id: string): string {
    const old = this.urls.get(id);
    if (old) return old;
    const { mesh, cam } = this;
    mesh.geometry = itemGeo(id);
    // Long things lean across the picture; the rest sit as they do on the ground.
    mesh.rotation.set(0, 0, 0);
    if (LONG.test(id)) id === 'arrow' ? mesh.rotation.set(-0.5, Math.PI / 4 + 0.6, 0) : mesh.rotation.set(0, -Math.PI / 4, 0);
    else if (FISH.test(id)) mesh.rotation.y = Math.PI / 4;
    mesh.updateMatrixWorld();
    cam.position.set(0, 0, 0);
    cam.up.set(0, 1, 0);
    if (LONG.test(id) && id !== 'arrow') cam.up.set(0.5, 1, 0.0).normalize();
    cam.lookAt(-1, id === 'arrow' ? -1 : LONG.test(id) ? -0.35 : -0.95, -1);
    cam.updateMatrixWorld();
    this.mesh.visible = true;
    const inv = cam.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
    const box = new THREE.Box3();
    const p = mesh.geometry.getAttribute('position');
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(inv));
    const c = box.getCenter(new THREE.Vector3());
    const r = Math.max(box.max.x - box.min.x, box.max.y - box.min.y) / 2 / 0.92;
    Object.assign(cam, { left: c.x - r, right: c.x + r, top: c.y + r, bottom: c.y - r });
    cam.updateProjectionMatrix();
    const url = this.shoot(48);
    this.urls.set(id, url);
    return url;
  }
  /** Somebody whole, from their feet to the top of their hat. */
  person(key: string, make: () => Rig): string {
    const id = `person-${key}`;
    const old = this.urls.get(id);
    if (old) return old;
    const rig = make();
    rig.mat.dispose();
    rig.root.traverse((o) => {
      if (o instanceof THREE.Mesh) o.material = this.mat;
    });
    const { cam } = this;
    this.mesh.visible = false;
    this.scene.add(rig.root);
    cam.position.set(0, 0.92, 0);
    cam.up.set(0, 1, 0);
    cam.lookAt(-1, 0.35, -1);
    Object.assign(cam, { left: -1.12, right: 1.12, top: 1.12, bottom: -1.12 });
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const url = this.shoot(96);
    rig.root.removeFromParent();
    this.mesh.visible = true;
    this.urls.set(id, url);
    return url;
  }
  private shoot(n: number): string {
    const { gl, cam } = this;
    const to = new THREE.WebGLRenderTarget(n, n);
    const src = new Uint8Array(n * n * 4);
    gl.setRenderTarget(to);
    gl.setClearColor(0, 0);
    gl.clear();
    gl.render(this.scene, cam);
    gl.readRenderTargetPixels(to, 0, 0, n, n, src);
    gl.setRenderTarget(null);
    gl.setClearColor(0, 1);
    to.dispose();
    // A dark line round the outside, like everything else in the game has.
    const cv = document.createElement('canvas');
    cv.width = cv.height = n;
    const g = cv.getContext('2d')!;
    const d = g.createImageData(n, n);
    const on = (x: number, y: number) => x >= 0 && y >= 0 && x < n && y < n && src[((n - 1 - y) * n + x) * 4 + 3] > 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const q = (y * n + x) * 4, s = ((n - 1 - y) * n + x) * 4;
      if (on(x, y)) d.data.set([src[s], src[s + 1], src[s + 2], 255], q);
      else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) d.data.set([30, 20, 36, 255], q);
    }
    g.putImageData(d, 0, 0);
    return cv.toDataURL();
  }
}
