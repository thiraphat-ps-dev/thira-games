import * as THREE from 'three';
import { GEODE } from './under';

/** Fine voxels per tile, how far the ground goes down, and how high rock stands. */
export const N = 16;
const DOWN = 8;
const TALL = 18;
const LOW = 5;
const H = DOWN + 1 + TALL + 5;
/** Tiles per side of one mesh. */
export const CH = 4;
const GLOW = 0x1000000;
/** Corners are stored in whole parts of a voxel. */
const SUB = 32;

export interface Plan {
  at(i: number, j: number): number;
  floor(i: number, j: number): number;
  liquid(i: number, j: number): number;
  solid(i: number, j: number): boolean;
}

// ------------------------------------------------------------------- noise

export const hash = (x: number, y: number, z = 0) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 15), 0x5bd1e995);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const soft = (x: number, y: number, s: number, seed = 9) => {
  const X = Math.floor(x / s), Y = Math.floor(y / s);
  const f = (t: number) => t * t * (3 - 2 * t);
  const u = f(x / s - X), v = f(y / s - Y);
  const m = (a: number, b: number, t: number) => a + (b - a) * t;
  return m(m(hash(X, Y, seed), hash(X + 1, Y, seed), u), m(hash(X, Y + 1, seed), hash(X + 1, Y + 1, seed), u), v);
};

/**
 * A repeating block of jittered stones, worked out once: the low 5 bits say which
 * tone a stone has, the rest how near this point is to the next stone.
 */
function stones(size: [number, number, number], cells: [number, number, number], seed: number): Uint8Array {
  const [W, T, D] = size;
  const [cx, cy, cz] = cells;
  const s = [W / cx, T / cy, D / cz];
  const pts: number[] = [];
  for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) {
    const q = i + cx * (j + cy * k);
    pts.push(0.2 + 0.6 * hash(q, 1, seed), 0.2 + 0.6 * hash(q, 2, seed), 0.2 + 0.6 * hash(q, 3, seed), hash(q, 4, seed));
  }
  const out = new Uint8Array(W * T * D);
  const wrap = (a: number, n: number) => ((a % n) + n) % n;
  const flat = cy === 1;
  for (let z = 0; z < D; z++) for (let y = 0; y < T; y++) for (let x = 0; x < W; x++) {
    const fx = x / s[0], fy = y / s[1], fz = z / s[2];
    const [X, Y, Z] = [Math.floor(fx), Math.floor(fy), Math.floor(fz)];
    let a = 99, b = 99, id = 0;
    for (let i = -1; i <= 1; i++) for (let j = flat ? 0 : -1; j <= (flat ? 0 : 1); j++) for (let k = -1; k <= 1; k++) {
      const q = 4 * (wrap(X + i, cx) + cx * (wrap(Y + j, cy) + cy * wrap(Z + k, cz)));
      const dx = Math.abs(X + i + pts[q] - fx);
      const dy = flat ? 0 : Math.abs(Y + j + pts[q + 1] - fy);
      const dz = Math.abs(Z + k + pts[q + 2] - fz);
      // Square-ish distance keeps the stones blocky.
      const d = Math.max(dx, dy, dz) * 0.75 + (dx + dy + dz) * 0.25;
      if (d < a) { b = a; a = d; id = pts[q + 3]; } else if (d < b) b = d;
    }
    out[x + W * (y + T * z)] = Math.floor(id * 32) | (Math.min(7, Math.floor((b - a) * 24)) << 5);
  }
  return out;
}
const ROCK = stones([64, 32, 64], [8, 6, 8], 3);
const SHARD = stones([64, 32, 64], [10, 3, 10], 8);
const PLATE = stones([128, 1, 128], [10, 1, 11], 5);
const COBBLE = stones([128, 1, 128], [18, 1, 19], 6);

// ----------------------------------------------------------------- palette

const hexes: number[] = [0];
const known = new Map<number, number>();
/** Colours are kept as small numbers inside the grid; 0 is air. */
const ink = (hex: number) => {
  let i = known.get(hex);
  if (i === undefined) known.set(hex, (i = hexes.push(hex) - 1));
  return i;
};
const inks = (...h: number[]) => h.map(ink);

const lin = new THREE.Color();
const shades: Uint8Array[] = [];
/** The four bytes of one colour at one step of painted shade. */
function shade(c: number, step: number): Uint8Array {
  const k = c * 8 + step;
  let s = shades[k];
  if (!s) {
    const hex = hexes[c];
    const lit = hex >= GLOW;
    const f = lit ? 1 : (step & 4 ? 1.22 : 1) * (1 - (step & 3) * 0.11);
    lin.setHex(hex & 0xffffff).multiplyScalar(f).convertLinearToSRGB();
    const b = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
    shades[k] = s = new Uint8Array([b(lin.r), b(lin.g), b(lin.b), lit ? 255 : 0]);
  }
  return s;
}

// ------------------------------------------------------------------- looks

type Build = 'rock' | 'shard' | 'brick' | 'plank' | 'ice' | 'glass' | 'soft';
interface Wall {
  build: Build;
  wall: number[];
  joint: number;
  cap: number[];
  lip: number;
  /** Things that grow over the top and hang down: colours, how common, how long. */
  grow?: { ink: number[]; much: number; hang: number };
  roots?: number;
  /** Loose bright chips, and how many of them. */
  chip?: { ink: number[]; much: number };
  /** Fire or light showing in the joints. */
  vein?: number[];
  ore?: number[];
  crystal?: boolean;
}
const wall = (build: Build, w: number[], joint: number, cap: number[], lip: number, o: Partial<Wall> = {}): Wall => ({ build, wall: inks(...w), joint: ink(joint), cap: inks(...cap), lip: ink(lip), ...o });
const GRASS = inks(0x6fae4a, 0x9ad066, 0x4f8a3e);
const SOIL = wall('rock', [0xa8693f, 0x955a38, 0xb97a4a, 0x864e36, 0xa3623c], 0x54302c, [0x4a3036, 0x442c32, 0x50353a], 0xd99c60, { grow: { ink: GRASS, much: 0.5, hang: 5 }, roots: ink(0xd8b078) });
const STONE = wall('rock', [0x7d8199, 0x6c7088, 0x8e93aa, 0x5d6078, 0x767a92], 0x363850, [0x3a3c52, 0x35374b, 0x414459], 0xb8bccf, { grow: { ink: inks(0x6d8f5a, 0x8cab6a, 0x55744c), much: 0.68, hang: 3 } });
const SLATE = wall('shard', [0x6a4f9e, 0x5a4289, 0x7c60b4, 0x4b3676, 0x72569f], 0x2a1c4c, [0x33244f, 0x2d2047, 0x3a2a58], 0xb094e4, { chip: { ink: inks(0xc08aff + GLOW, 0xe0c0ff + GLOW), much: 0.006 } });
const BASALT = wall('shard', [0x564552, 0x4a3b48, 0x655260, 0x3e313d, 0x52424e], 0x241a24, [0x2c222c, 0x271e28, 0x332832], 0x8a7280, { vein: inks(0xff7a22 + GLOW, 0xd8401a + GLOW) });
const NIGHT = wall('shard', [0x2c3664, 0x242c56, 0x3a4678, 0x1c2244, 0x303a6a], 0x0e1226, [0x161a34, 0x13172e, 0x1b203e], 0x7c94d8, { chip: { ink: inks(0xe8f6ff + GLOW, 0x7cc0ff + GLOW), much: 0.008 } });
const WALLS: Record<number, Wall> = {
  1: SOIL,
  2: { ...SOIL, grow: { ink: GRASS, much: 0, hang: 6 } },
  3: STONE,
  4: wall('soft', [0xd8a860, 0xcc9a55, 0xe4b86e, 0xbf8c4e, 0xd3a25a], 0x8c6038, [0x7a5638, 0x704e34, 0x845e3d], 0xffdf9a, { chip: { ink: inks(0xf0e0c0, 0xa87844), much: 0.012 } }),
  5: wall('soft', [0x7f98c8, 0x6e88ba, 0x94acd6, 0x5e78aa, 0x88a0ce], 0x4a5e8c, [0x5a6e9c, 0x526492, 0x647aa8], 0xf4faff, { grow: { ink: inks(0xe8f2ff, 0xffffff, 0xc4d8f4), much: 0.22, hang: 4 } }),
  6: wall('plank', [0xb87c48, 0xa86e3e, 0xc88c54, 0x9a6238], 0x6b3f28, [0xa87040, 0x9c6638, 0xb47a48], 0xe0a868),
  7: wall('brick', [0x9296ac, 0x8488a0, 0xa2a6ba, 0x787c94], 0x4c4f66, [0x8a8ea4, 0x7e8298, 0x969ab0], 0xc4c8d8),
  8: wall('rock', [0x35686c, 0x2c5a60, 0x417a7a, 0x254c54, 0x3a7072], 0x163038, [0x1c3a42, 0x18333b, 0x21434a], 0x74c0b0, { grow: { ink: inks(0x2f9c80, 0x74e6b8, 0x1f7468, 0xa0ffe0 + GLOW), much: 0.42, hang: 7 } }),
  9: SLATE,
  10: BASALT,
  11: { ...STONE, ore: inks(0xe8793a, 0xffb074, 0x9c4426) },
  12: { ...STONE, ore: inks(0xd8b8a4, 0xfff0e4, 0x8e6c60) },
  13: { ...STONE, ore: inks(0xf09c18 + GLOW, 0xffd860 + GLOW, 0xa86018) },
  14: { ...SLATE, ore: inks(0xd840bc + GLOW, 0xff94ec + GLOW, 0x8a2484), crystal: true },
  15: { ...BASALT, ore: inks(0xff5a1c + GLOW, 0xffc860 + GLOW, 0xa82810) },
  16: wall('ice', [0x7cc0ec, 0x68aee0, 0x96d4f6, 0x589ccf], 0x3f7cb4, [0x86c4ea, 0x78b8e2, 0x96d0f0], 0xf0fcff),
  17: wall('glass', [0xcfeaf2], 0x8fb8c8, [0xcfeaf2], 0xffffff),
  27: wall('rock', [0x2c2432, 0x261f2c, 0x34293a, 0x201a26, 0x2a222f], 0x120e18, [0x1a1520, 0x17121c, 0x1e1824], 0x4a3e52),
  33: wall('brick', [0x5f8a84, 0x537a76, 0x6f9c94, 0x476a68], 0x24403f, [0x3f5f5c, 0x385653, 0x476a66], 0x9cc8b8, { grow: { ink: inks(0x4f9a5a, 0x7cc46a, 0x3a7a4c), much: 0.62, hang: 5 } }),
  // Under the root: its own pale threads, and glass that was never sand.
  67: wall('rock', [0xcabcac, 0xb8a898, 0xdccebe, 0x9c8c84, 0xc2b2a2], 0x4c3e4c, [0x5c4e5a, 0x544652, 0x665864], 0xfff4e2, { grow: { ink: inks(0x2f8c94, 0x5cc8c0, 0x1f6470, 0xa8fff0 + GLOW), much: 0.6, hang: 6 }, roots: ink(0xf0e4d0) }),
  68: NIGHT,
  69: { ...NIGHT, ore: inks(0x58a8f8 + GLOW, 0xd8f4ff + GLOW, 0x2c54a0), crystal: true },
  // Laid by somebody who meant it to stay shut.
  72: wall('brick', [0x4c5c78, 0x43526c, 0x5a6c8a, 0x38465e], 0x161c2c, [0x2c364a, 0x262f42, 0x343f56], 0xa8bcd8, { vein: inks(0xf0b04a, 0x94602c) }),
  // The same brick, but something behind it is lit.
  52: wall('brick', [0x5f8a84, 0x537a76, 0x6f9c94, 0x476a68], 0xd08a2a + GLOW, [0x3f5f5c, 0x385653, 0x476a66], 0x9cc8b8, { vein: inks(0xffb84a + GLOW, 0xb06e1c + GLOW), chip: { ink: inks(0xffe09a, 0x4a3a24), much: 0.03 } }),
};

/** Things buried in rock look like the rock they are in until somebody digs up to them. */
const [GEO, BONES] = [76, 77];
/** The rock that belongs to each kind of floor. */
const HOST: Record<number, number> = { 1: 1, 10: 1, 2: 3, 3: 8, 4: 4, 5: 5, 6: 9, 7: 10, 12: 67, 13: 68 };
const LAND: Record<number, number> = { 1: 0, 10: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 12: 7, 13: 7 };
const GEODES = GEODE.map(([rind, pale, band, root, mid, tip]) => inks(rind, pale, band, root + GLOW, mid + GLOW, tip + GLOW));
const BONE = inks(0xe9e0c8, 0xfffaea, 0xb09c78, 0x3a2c30);

interface Floor {
  build: 'earth' | 'cobble' | 'slab' | 'plank' | 'sand' | 'tile';
  tones: number[];
  gap: number;
  /** Single flecks, light then dark. */
  fleck: number[];
  much: number;
  grow?: { ink: number[]; much: number };
  stone: number[];
  vein?: number[];
}
const floor = (build: Floor['build'], tones: number[], gap: number, fleck: number[], much: number, stone: number[], o: Partial<Floor> = {}): Floor => ({ build, tones: inks(...tones), gap: ink(gap), fleck: inks(...fleck), much, stone: inks(...stone), ...o });
const FLOORS: Floor[] = [
  floor('earth', [0x6a5e68], 0x51454f, [0x82747a, 0x51454f], 0.04, [0xa3623c, 0xd99c60]),
  floor('earth', [0x6a5e68, 0x655963, 0x70646c, 0x675b66], 0x51454f, [0x82747a, 0x51454f], 0.04, [0xa3623c, 0xd99c60], { grow: { ink: inks(0x5d873e, 0x86ac4c), much: 0.7 } }),
  floor('slab', [0x5c6078, 0x565a72, 0x62667e, 0x595d75], 0x3c3f56, [0x787c94, 0x464960], 0.03, [0x8e93aa, 0xb8bccf], { grow: { ink: inks(0x55744c, 0x6d8f5a), much: 0.78 } }),
  floor('cobble', [0x32545c, 0x2e4e56, 0x385c62, 0x305158], 0x203a44, [0x4a7a78, 0x264650], 0.05, [0x417a7a, 0x74c0b0], { grow: { ink: inks(0x2a7c68, 0x4cb890), much: 0.52 } }),
  floor('sand', [0xb08a58, 0xa88252, 0xb89260], 0x94704a, [0xd8b47c, 0x94704a], 0.05, [0xcc9a55, 0xffdf9a]),
  floor('earth', [0x6f86b0, 0x6a80aa, 0x768db6, 0x6c83ad], 0x586e98, [0xa8bede, 0x586e98], 0.06, [0xa6bee4, 0xf4faff], { grow: { ink: inks(0x93aad0, 0xb8cdec), much: 0.5 } }),
  floor('slab', [0x4c3e70, 0x473968, 0x524478, 0x493b6c], 0x30244e, [0x7460a4, 0x382b58], 0.03, [0x7c60b4, 0xb094e4]),
  floor('cobble', [0x453844, 0x40343f, 0x4b3d49, 0x423641], 0x2a2029, [0x655260, 0x352a34], 0.04, [0x655260, 0x8a7280], { vein: inks(0xf0501c + GLOW, 0xa8321a) }),
  floor('tile', [0x4c6e6c, 0x466664, 0x527674, 0x48696a], 0x2c4846, [0x6a908a, 0x3a5856], 0.03, [0x6f9c94, 0x9cc8b8]),
  floor('plank', [0xa06a40, 0x94603a, 0xac764a, 0x8a5834], 0x5c3724, [0xc08a58, 0x7a4c30], 0.02, []),
  floor('earth', [0x5d873e, 0x587f3b, 0x648f43, 0x5a833d], 0x4c7036, [0x86ac4c, 0x4c7036], 0.12, [0xa3623c, 0xd99c60]),
  floor('tile', [0x848aa0, 0x7c8298, 0x8e94aa, 0x787e94], 0x565a72, [0xa2a8bc, 0x666a82], 0.03, []),
  floor('earth', [0x584a5c, 0x524556, 0x5e5062, 0x55485a], 0x3c3042, [0x7c6c78, 0x44384a], 0.035, [0x8c7c84, 0xb8a898], { grow: { ink: inks(0x2c6c74, 0x4ca4a0), much: 0.64 } }),
  floor('slab', [0x232a4c, 0x1f2644, 0x283054, 0x212848], 0x12162c, [0x9cc8ff, 0x343e6c], 0.022, [0x3a4678, 0x7c94d8]),
];
const OPEN = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];

export class Terrain {
  readonly group = new THREE.Group();
  private tiles = new Map<number, Uint16Array>();
  private chunks = new Map<number, THREE.Mesh>();
  private dirty = new Set<number>();
  private pad = new Uint16Array((CH * N + 2) ** 2 * (H + 2));
  private pad32 = new Uint32Array(this.pad.buffer, 0, this.pad.length >> 1);
  private sums = new Map<number, number>();
  private mask = new Int32Array((CH * N) ** 2);
  /** Where faces are written before their final size is known; kept between chunks. */
  private out = { pos: new Int16Array(3 * 16384), nor: new Int8Array(3 * 16384), col: new Uint8Array(4 * 16384), idx: new Uint32Array(6 * 4096) };
  private more() {
    const o = this.out;
    const grow = <T extends Int16Array | Int8Array | Uint8Array | Uint32Array>(a: T, b: T): T => (b.set(a), b);
    return (this.out = { pos: grow(o.pos, new Int16Array(o.pos.length * 2)), nor: grow(o.nor, new Int8Array(o.nor.length * 2)), col: grow(o.col, new Uint8Array(o.col.length * 2)), idx: grow(o.idx, new Uint32Array(o.idx.length * 2)) });
  }

  constructor(
    private plan: Plan,
    private size: number,
    private material: THREE.Material,
  ) {}

  /** Rock on the camera's side of a room is cut low, so it never hides the room. */
  tall(i: number, j: number): boolean {
    const { plan } = this;
    return plan.solid(i, j) && (!plan.solid(i + 1, j) || !plan.solid(i, j + 1) || !plan.solid(i + 1, j + 1));
  }
  /** Top of whatever stands on a tile, in world units. */
  height(i: number, j: number): number {
    return this.plan.solid(i, j) ? (this.tall(i, j) ? TALL : LOW) / N : 0;
  }

  private tile(i: number, j: number): Uint16Array {
    const key = j * 1024 + i;
    let v = this.tiles.get(key);
    if (!v) this.tiles.set(key, (v = this.sculpt(i, j)));
    return v;
  }

  private sculpt(i: number, j: number): Uint16Array {
    const { plan } = this;
    const v = new Uint16Array(N * N * H);
    const t = plan.at(i, j);
    const X = i * N, Z = j * N;
    const put = (x: number, y: number, z: number, c: number) => {
      if (y + DOWN < H) v[x + N * (z + N * (y + DOWN))] = c;
    };
    if (!plan.solid(i, j)) {
      this.ground(i, j, put);
      // What hangs down off the rock behind this tile.
      for (const [dx, dz] of [[-1, 0], [0, -1]]) {
        const W = WALLS[plan.at(i + dx, j + dz)];
        if (!plan.solid(i + dx, j + dz) || !W || !(W.grow || W.roots)) continue;
        for (let k = 0; k < N; k++) {
          const [x, z] = dx ? [0, k] : [k, 0];
          const [wx, wz] = [X + x + dx, Z + z + dz];
          const g = W.grow && soft(wx + 90, wz + 31, 22) > W.grow.much;
          const n = g ? 1 + Math.floor(hash(wx + wz, dx, 6) * W.grow!.hang) : W.roots && hash((wx + wz) >> 1, i + j, 8) < 0.05 ? 7 + Math.floor(hash(wx + wz, 1, 1) * 6) : 0;
          for (let q = 0; q < n; q++) put(x, TALL - 1 - q, z, g ? W.grow!.ink[(q + wx + wz) % W.grow!.ink.length] : W.roots!);
        }
      }
      return v;
    }
    const W = WALLS[t === GEO || t === BONES ? HOST[plan.floor(i, j)] : t] ?? SOIL;
    const tall = this.tall(i, j);
    const h = tall ? TALL : LOW;
    const open = OPEN.map(([dx, dz]) => !plan.solid(i + dx, j + dz));
    const bare = open.some((o) => o);
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const [wx, wz] = [X + x, Z + z];
      // How far this column is from open floor, so rock can be cut into relief.
      let edge = 9;
      if (bare) OPEN.forEach(([dx, dz], q) => {
        if (!open[q]) return;
        const a = dx > 0 ? N - 1 - x : dx < 0 ? x : 0;
        const b = dz > 0 ? N - 1 - z : dz < 0 ? z : 0;
        edge = Math.min(edge, Math.max(a, b));
      });
      this.column(W, x, z, wx, wz, h, tall, edge, put);
    }
    if (W.ore) this.lumps(W, i, j, h, tall, put);
    if (bare && t === GEO) this.geode(GEODES[LAND[plan.floor(i, j)] ?? 0], i, j, h, tall, put);
    if (bare && t === BONES) this.bones(i, j, h, tall, put);
    return v;
  }

  private column(W: Wall, x: number, z: number, wx: number, wz: number, h: number, tall: boolean, edge: number, put: (x: number, y: number, z: number, c: number) => void) {
    const cap = PLATE[(wx & 127) + 128 * (wz & 127)];
    const { build } = W;
    const flat = build === 'brick' || build === 'plank' || build === 'ice' || build === 'glass';
    const top = h + (!flat && (cap & 31) > 19 ? 1 : 0);
    if (build === 'glass') {
      // Only the frame is there, with a glint across each pane.
      const e = Math.min(x, z, N - 1 - x, N - 1 - z);
      const corner = +(x < 2 || x > 13) + +(z < 2 || z > 13) === 2;
      for (let y = 0; y <= h; y++) if (corner || (e < 2 && (y < 2 || y > h - 2)) || (e === 0 && (x + z + y) % 11 === 0)) put(x, y, z, corner ? W.joint : e === 0 && y > 1 && y < h - 1 ? W.lip : W.wall[0]);
      put(x, -1, z, W.joint);
      return;
    }
    for (let y = -DOWN; y <= top; y++) {
      let c: number;
      let cut: number;
      if (edge > 3 && y < top - 1) c = W.joint, (cut = 0);
      else if (build === 'brick' || build === 'plank') {
        const course = build === 'brick' ? 6 : 5;
        const row = Math.floor((y + 60) / course);
        const inRow = (y + 60) % course;
        // Which face are we on? Bricks run along it.
        const u = z >= N - 3 && x < N - 2 ? wx : wz;
        const len = build === 'brick' ? 8 : 16;
        const q = u + (row & 1 ? len >> 1 : 0);
        const gap = inRow === 0 || (q & (len - 1)) === 0;
        c = gap ? W.joint : W.wall[Math.floor(hash(q >> (build === 'brick' ? 3 : 4), row, 4) * W.wall.length)];
        if (!gap && inRow === course - 1 && hash(q, row, 5) < 0.4) c = W.wall[2];
        cut = gap ? 1 : 0;
      } else if (build === 'ice') {
        const g = (wx + wz + y * 2) % 23;
        c = g < 2 ? W.lip : W.wall[Math.floor(hash((wx + y) >> 2, (wz - y) >> 2, 6) * W.wall.length)];
        cut = 0;
      } else {
        const s = (build === 'shard' ? SHARD : ROCK)[(wx & 63) + 64 * (((y + 8) & 31) + 32 * (wz & 63))];
        const tone = s & 31;
        const joint = s >> 5 < (build === 'soft' ? 1 : 3);
        cut = joint ? 2 : tone > 19 ? 0 : 1;
        c = joint ? W.joint : W.wall[tone % W.wall.length];
        if (build === 'soft') c = joint ? W.wall[3] : (y + ((soft(wx, wz, 13) * 6) | 0)) % 5 === 0 ? W.wall[2] : c;
        if (!joint && y < 4) c = W.wall[3];
        if (joint && W.vein && soft(wx + y, wz + 50, 11) > 0.62) c = W.vein[soft(wx + y, wz + 50, 11) > 0.72 ? 0 : 1];
        if (W.chip && !joint && hash(wx, y, wz) < W.chip.much) c = W.chip.ink[y & 1];
      }
      if (y < 1) cut = 0;
      else if (y >= top - 1) cut = flat ? 0 : 1;
      if (edge < cut) continue;
      if (y >= top - 1) {
        c = W.cap[(cap & 31) % 3];
        if (build === 'brick') c = (wx & 7) === 0 || (wz + ((wx >> 3) & 1) * 4) % 8 === 0 ? W.joint : W.cap[Math.floor(hash(wx >> 3, (wz + ((wx >> 3) & 1) * 4) >> 3, 7) * 3)];
        if (build === 'plank') c = wz % 5 === 0 ? W.joint : W.cap[Math.floor(hash(wx >> 3, Math.floor(wz / 5), 7) * 3)];
      }
      put(x, y, z, c);
    }
    // A lit lip where the top breaks off, and whatever grows creeping over it.
    const rim = flat ? 0 : 1;
    if (tall && edge === rim) put(x, top, z, cap >> 5 < 2 ? W.wall[1] : W.lip);
    else if (tall && edge === rim + 1) put(x, top, z, W.wall[1]);
    if (W.grow && edge >= rim && tall && (edge < 9 || W.grow.much === 0) && soft(wx + 90, wz + 31, 22) > W.grow.much) {
      const r = hash(wx, wz, 1);
      put(x, top, z, W.grow.ink[r < 0.35 ? 1 : r < 0.7 ? 0 : 2]);
      if (hash(wx, wz, 2) < 0.12) put(x, top + 1, z, W.grow.ink[W.grow.ink.length > 3 && r < 0.4 ? 3 : 1]);
    }
  }

  private ground(i: number, j: number, put: (x: number, y: number, z: number, c: number) => void) {
    const { plan } = this;
    const F = FLOORS[plan.floor(i, j)] ?? FLOORS[1];
    const wet = plan.liquid(i, j) > 0;
    const X = i * N, Z = j * N;
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const [wx, wz] = [X + x, Z + z];
      let top = 0;
      if (wet) {
        // The bank crumbles in by a voxel or three.
        let edge = 9;
        for (const [dx, dz] of OPEN) if (!plan.liquid(i + dx, j + dz)) edge = Math.min(edge, Math.max(dx > 0 ? N - 1 - x : dx < 0 ? x : 0, dz > 0 ? N - 1 - z : dz < 0 ? z : 0));
        const bank = 1 + Math.floor(soft(wx, wz, 5, 4) * 4);
        top = edge < bank ? (edge < bank - 2 ? 0 : -2) : -DOWN + 1;
      }
      // A neighbouring floor laps over this one in a ragged edge.
      let G = F;
      if (F.build === 'earth' || F.build === 'cobble' || F.build === 'slab' || F.build === 'sand') {
        const r = 1 + Math.floor(soft(wx + 7, wz + 3, 4, 12) * 7);
        for (const [dx, dz] of OPEN.slice(0, 4)) {
          if ((dx > 0 ? N - 1 - x : dx < 0 ? x : dz > 0 ? N - 1 - z : z) >= r) continue;
          const g = plan.floor(i + dx, j + dz);
          if (g > plan.floor(i, j) && g !== 8 && g !== 9 && g !== 11 && !plan.solid(i + dx, j + dz)) G = FLOORS[g];
        }
      }
      let c = G.tones[0];
      const kind = G.build;
      if (kind === 'earth' || kind === 'slab' || kind === 'cobble') {
        const s = (kind === 'cobble' ? COBBLE : PLATE)[(wx & 127) + 128 * (wz & 127)];
        const near = s >> 5;
        c = G.tones[(s & 31) % G.tones.length];
        const cracked = kind === 'earth' ? near < 1 && soft(wx + 11, wz + 200, 18) > 0.42 : near < (kind === 'slab' ? 2 : 2);
        if (cracked) {
          c = G.gap;
          if (G.vein && soft(wx, wz + 80, 20) > 0.66) c = G.vein[soft(wx, wz + 80, 20) > 0.72 ? 0 : 1];
        }
      } else if (kind === 'sand') {
        const wave = (wz + Math.floor(Math.sin(wx * 0.13) * 3 + soft(wx, wz, 30) * 14)) % 9;
        c = wave === 0 ? G.fleck[0] : wave === 1 ? G.gap : G.tones[Math.floor(soft(wx, wz, 9) * 3) % 3];
      } else if (kind === 'plank') {
        const row = Math.floor(wz / 4);
        c = wz % 4 === 0 ? G.gap : (wx + row * 11) % 32 === 0 ? G.gap : G.tones[Math.floor(hash((wx + row * 11) >> 5, row, 2) * 4)];
      } else {
        const [a, b] = [wx & 7, wz & 7];
        c = a === 0 || b === 0 ? G.gap : a === 1 || b === 1 ? G.fleck[0] : G.tones[Math.floor(hash(wx >> 3, wz >> 3, 3) * 4)];
        if (G === FLOORS[8] && hash(wx >> 3, wz >> 3, 9) < 0.06) c = G.gap;
      }
      if (c !== G.gap && hash(wx >> 1, wz, 12) < G.much) c = G.fleck[hash(wx >> 1, wz, 13) < 0.5 ? 0 : 1];
      if (G.grow && c !== G.gap && soft(wx + 300, wz + 70, 26) > G.grow.much && hash(wx >> 1, wz >> 1, 3) < 0.8) c = G.grow.ink[hash(wx >> 1, wz, 4) < 0.18 ? 1 : 0];
      if (top < 0) c = top === -2 ? G.gap : G.tones[(wx * 3 + wz * 5) % G.tones.length];
      for (let y = -DOWN; y <= top; y++) put(x, y, z, y > top - 2 ? c : G.gap);
      // Scattered stones, two or three voxels across.
      if (top || wet || !F.stone.length) continue;
      const [sx, sz] = [Math.floor(wx / 9), Math.floor(wz / 9)];
      if (hash(sx, sz, 21) < 0.1) {
        const a = wx - sx * 9 - 2 - Math.floor(hash(sx, sz, 22) * 3);
        const b = wz - sz * 9 - 2 - Math.floor(hash(sx, sz, 23) * 3);
        const n = 2 + Math.floor(hash(sx, sz, 24) * 2);
        if (a >= 0 && b >= 0 && a < n + 1 && b < n) {
          put(x, 1, z, F.stone[0]);
          if (a < n && b < n - 1) put(x, 2, z, F.stone[1]);
        }
      }
    }
  }

  /** Ore: fat cubes, or upright crystals, bursting out of the faces and the top. */
  private lumps(W: Wall, i: number, j: number, h: number, tall: boolean, put: (x: number, y: number, z: number, c: number) => void) {
    const [mid, lit, dim] = W.ore!;
    const { plan } = this;
    const lump = (x: number, y: number, z: number, s: number, up = s) => {
      for (let a = 0; a < s; a++) for (let b = 0; b < up; b++) for (let k = 0; k < s; k++) {
        const ends = +(a === 0 || a === s - 1) + +(b === 0 || b === up - 1) + +(k === 0 || k === s - 1);
        const [px, pz] = [x + a, z + k];
        if ((ends === 3 && s > 4) || px < 0 || pz < 0 || px >= N || pz >= N) continue;
        put(px, y + b, pz, b === up - 1 ? lit : b === 0 ? dim : (a + b) % s === 0 ? lit : mid);
      }
    };
    const f = Math.floor(hash(i, j, 40) * 3) - 1;
    const back = 10;
    if (tall) {
      const spots: [number, number, number][] = [[2, 10 + f, 5], [8, 4 - f, 6], [2, 3, 4], [10, 12, 4]];
      for (const [p, y, s] of spots) {
        if (!plan.solid(i, j + 1)) lump(p, y, N - s, s);
        if (!plan.solid(i + 1, j)) lump(N - s, y, 15 - p - s + 1, s);
      }
    }
    const y = h - 2;
    if (W.crystal) {
      lump(2, y, 3, 4, 9); lump(7, y, 8, 4, 7 + f); lump(10, y, 3, 3, 6); lump(4, y, back, 3, 5);
    } else {
      lump(1, y, 2 + f, 5); lump(7, y, 7, 6); lump(9 + f, y + 1, 2, 4); lump(2, y, back, 4);
    }
  }

  /** The two faces this camera can see, as (along, up, how deep); then the top. */
  private faces(i: number, j: number, tall: boolean, put: (x: number, y: number, z: number, c: number) => void, draw: (set: (p: number, y: number, d: number, c: number) => void) => void) {
    if (!tall) return;
    if (!this.plan.solid(i, j + 1)) draw((p, y, d, c) => put(p, y, N - 1 - d, c));
    if (!this.plan.solid(i + 1, j)) draw((p, y, d, c) => put(N - 1 - d, y, N - 1 - p, c));
  }
  /** A round stone split by the digging, with its light showing. */
  private geode([rind, pale, band, root, mid, tip]: number[], i: number, j: number, h: number, tall: boolean, put: (x: number, y: number, z: number, c: number) => void) {
    const ring = (a: number, b: number) => {
      const r = Math.hypot(a, b) + hash(a + 20, b + 20, i + j) * 0.7;
      return r > 7.4 ? 0 : r > 6.2 ? rind : r > 5 ? band : r > 4 ? pale : r > 2.6 ? root : (a + b) & 1 ? mid : tip;
    };
    this.faces(i, j, tall, put, (set) => {
      for (let p = 0; p < N; p++) for (let y = 1; y < TALL - 1; y++) {
        const c = ring(p - 7.5, y - 8.5);
        if (!c) continue;
        const inside = c === root || c === mid || c === tip;
        for (let d = 0; d < 4; d++) set(p, y, d, c);
        if (inside) set(p, y, 0, 0), set(p, y, 1, c === tip ? c : 0);
      }
    });
    for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) {
      const c = ring(x - 6.5, z - 6.5);
      if (!c) continue;
      const up = c === tip ? 3 : c === mid ? 2 : c === rind ? 1 : 2;
      for (let y = 0; y <= up; y++) put(x, h + y, z, c);
    }
  }
  /** A spine and some ribs, half out of the wall. */
  private bones(i: number, j: number, h: number, tall: boolean, put: (x: number, y: number, z: number, c: number) => void) {
    const [mid, lit, dim, dark] = BONE;
    this.faces(i, j, tall, put, (set) => {
      for (let p = 1; p < 15; p++) for (let y = 2; y < 15; y++) if (Math.hypot(p - 7.5, (y - 8) * 1.1) < 7.4) for (let d = 0; d < 3; d++) set(p, y, d, d < 2 ? 0 : dark);
      for (let p = 0; p < N; p++) {
        const y = 13 - Math.round(((p - 7) * (p - 7)) / 30);
        for (let d = 0; d < 3; d++) set(p, y, d, p % 3 ? mid : lit), set(p, y - 1, d, dim);
        if (p % 3 === 0) set(p, y + 1, 0, lit), set(p, y + 1, 1, mid);
      }
      for (const p of [2, 5, 8, 11]) for (let q = 0; q < 9; q++) for (let d = 0; d < 3; d++) {
        const x = p + Math.round(Math.sin((q / 9) * 2.6) * 2);
        set(x, 11 - q, d, q > 6 ? dim : lit), set(x + 1, 11 - q, d, d ? dim : mid);
      }
    });
    for (let x = 1; x < 15; x++) {
      for (let y = 1; y <= 2; y++) put(x, h + y, 6, x % 3 ? mid : lit);
      if (x % 3 === 0) for (let z = 1; z < 12; z++) if (z !== 6) put(x + (Math.abs(z - 6) > 3 ? 1 : 0), h + 1, z, Math.abs(z - 6) > 3 ? dim : mid);
    }
  }

  // ----------------------------------------------------------------- meshing

  /** Only the three sides this camera can ever see are built; equal faces are joined. */
  private mesh(cx: number, cz: number): THREE.BufferGeometry | null {
    const S = CH * N;
    const P = S + 2;
    const pad = this.pad.fill(0);
    // pad is laid out x, z, y.
    for (let dz = -1; dz <= CH; dz++) for (let dx = -1; dx <= CH; dx++) {
      const v = this.tile(cx * CH + dx, cz * CH + dz);
      const x0 = dx < 0 ? N - 1 : 0, x1 = dx === CH ? 1 : N;
      const z0 = dz < 0 ? N - 1 : 0, z1 = dz === CH ? 1 : N;
      for (let y = 0; y < H; y++) for (let z = z0; z < z1; z++) {
        const from = N * (z + N * y);
        const to = dx * N + 1 + P * (dz * N + z + 1 + P * (y + 1));
        if (x1 - x0 === N) pad.set(v.subarray(from, from + N), to);
        else pad[to + x0] = v[from + x0];
      }
    }
    // Digging marks every chunk near enough to have changed; most have not.
    let sum = 1;
    for (let q = 0, a = this.pad32, n = a.length; q < n; q++) sum = Math.imul(sum ^ a[q], 0x5bd1e995) ^ (sum >>> 15);
    const key = cz * 1024 + cx;
    if (this.chunks.has(key) && this.sums.get(key) === sum) return null;
    this.sums.set(key, sum);
    const step = [1, P * P, P];
    let { pos, nor, col, idx } = this.out;
    let room = pos.length / 3;
    let quads = 0;
    const size = [S, H, S];
    const mask = this.mask;
    for (let axis = 0; axis < 3; axis++) {
      const u = (axis + 1) % 3, v = (axis + 2) % 3;
      const [sn, su, sv] = [step[axis], step[u], step[v]];
      const [nu, nv] = [size[u], size[v]];
      for (let d = 0; d < size[axis]; d++) {
        let any = false;
        for (let b = 0; b < nv; b++) {
          let q = step[0] + step[1] + step[2] + d * sn + b * sv;
          for (let a = 0; a < nu; a++, q += su) {
            const c = pad[q];
            if (!c || pad[q + sn]) { mask[a + nu * b] = 0; continue; }
            any = true;
            const f = q + sn;
            const l = pad[f - su] ? 1 : 0, r = pad[f + su] ? 1 : 0, o = pad[f - sv] ? 1 : 0, n = pad[f + sv] ? 1 : 0;
            let ao = 0;
            if (l | r | o | n || pad[f - su - sv] || pad[f + su - sv] || pad[f - su + sv] || pad[f + su + sv]) {
              const k = (s: number, t: number, e: number) => (s && t ? 3 : s + t + (pad[e] ? 1 : 0));
              ao = k(l, o, f - su - sv) | (k(r, o, f + su - sv) << 2) | (k(r, n, f + su + sv) << 4) | (k(l, n, f - su + sv) << 6);
            }
            const up = q + step[1];
            const rim = !pad[up] && (!pad[q + 1] || !pad[q - 1] || !pad[q + P] || !pad[q - P]) ? 1 : 0;
            mask[a + nu * b] = (c << 9) | (rim << 8) | ao;
          }
        }
        if (!any) continue;
        for (let b = 0; b < nv; b++) for (let a = 0; a < nu; ) {
          const m = mask[a + nu * b];
          if (!m) { a++; continue; }
          const [a0, a1, a2, a3] = [m & 3, (m >> 2) & 3, (m >> 4) & 3, (m >> 6) & 3];
          let w = 1;
          let t = 1;
          if (a0 === a1 && a3 === a2) while (a + w < nu && mask[a + w + nu * b] === m) w++;
          if (a0 === a3 && a1 === a2) {
            grow: for (; b + t < nv; t++) for (let k = 0; k < w; k++) if (mask[a + k + nu * (b + t)] !== m) break grow;
          }
          for (let y = 0; y < t; y++) for (let k = 0; k < w; k++) mask[a + k + nu * (b + y)] = 0;
          if ((quads + 1) * 4 > room) {
            ({ pos, nor, col, idx } = this.more());
            room = pos.length / 3;
          }
          const base = quads * 4;
          for (let k = 0; k < 4; k++) {
            const du = k === 1 || k === 2 ? w : 0, dv = k > 1 ? t : 0;
            const at = (base + k) * 3;
            pos[at + axis] = (d + 1) * SUB;
            // A hair larger than it is, so no light leaks between joined faces.
            pos[at + u] = (a + du) * SUB + (du ? 1 : -1);
            pos[at + v] = (b + dv) * SUB + (dv ? 1 : -1);
            pos[at + 1] -= (DOWN + 1) * SUB;
            nor[at] = nor[at + 1] = nor[at + 2] = 0;
            nor[at + axis] = 127;
            const occ = k === 0 ? a0 : k === 1 ? a1 : k === 2 ? a2 : a3;
            col.set(shade(m >> 9, (m >> 8) & 1 ? 4 + occ : occ), (base + k) * 4);
          }
          const e = quads++ * 6;
          const turn = a0 + a2 > a1 + a3 ? 1 : 0;
          idx[e] = idx[e + 3] = base + turn;
          idx[e + 1] = base + 1 + turn;
          idx[e + 2] = idx[e + 4] = base + 2 + turn;
          idx[e + 5] = base + (turn ? 0 : 3);
          a += w;
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, quads * 12), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor.slice(0, quads * 12), 3, true));
    g.setAttribute('ink', new THREE.BufferAttribute(col.slice(0, quads * 16), 4, true));
    g.setIndex(new THREE.BufferAttribute(quads * 4 < 65536 ? new Uint16Array(idx.subarray(0, quads * 6)) : idx.slice(0, quads * 6), 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3((S / 2) * SUB, 6 * SUB, (S / 2) * SUB), (S * 0.75 + 4) * SUB);
    return g;
  }

  /** A tile changed: it and its neighbours are cut again. */
  touch(i: number, j: number) {
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) this.tiles.delete((j + b) * 1024 + i + a);
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) this.dirty.add(Math.floor((j + b) / CH) * 1024 + Math.floor((i + a) / CH));
  }

  /** Build what `wants` asks for, nearest first, spending at most `ms` unless `all`. */
  update(x0: number, z0: number, x1: number, z1: number, wants: (x: number, z: number) => number, ms: number, all = false): boolean {
    const most = Math.ceil(this.size / CH);
    const list: [number, number, number][] = [];
    for (let z = Math.max(0, Math.floor(z0 / CH)); z <= Math.min(most - 1, Math.floor(z1 / CH)); z++)
      for (let x = Math.max(0, Math.floor(x0 / CH)); x <= Math.min(most - 1, Math.floor(x1 / CH)); x++) {
        const key = z * 1024 + x;
        const has = this.chunks.has(key);
        if (has && !this.dirty.has(key)) continue;
        const far = wants((x + 0.5) * CH, (z + 0.5) * CH);
        // Something just dug has to change now; new ground can wait its turn.
        if (far < Infinity) list.push([has ? far - 100 : far, x, z]);
      }
    list.sort((a, b) => a[0] - b[0]);
    const start = performance.now();
    let done = 0;
    for (const [far, x, z] of list) {
      if (!all && far > -50 && !this.ready(x, z, start + ms)) break;
      this.make(x, z);
      done++;
    }
    for (const [key, m] of this.chunks) {
      const [x, z] = [(key % 1024) * CH, Math.floor(key / 1024) * CH];
      if (x < x0 - 14 || x > x1 + 14 || z < z0 - 14 || z > z1 + 14) {
        this.group.remove(m);
        m.geometry.dispose();
        this.chunks.delete(key);
        this.sums.delete(key);
        this.dirty.delete(key);
        for (let b = 0; b < CH; b++) for (let a = 0; a < CH; a++) this.tiles.delete((z + b) * 1024 + x + a);
      }
    }
    return done === list.length;
  }
  /** Carve the tiles a new chunk needs, a few per frame; true once it can be put together. */
  private ready(x: number, z: number, until: number): boolean {
    let fresh = false;
    for (let b = -1; b <= CH; b++) for (let a = -1; a <= CH; a++) {
      if (this.tiles.has((z * CH + b) * 1024 + x * CH + a)) continue;
      if (performance.now() > until) return false;
      this.tile(x * CH + a, z * CH + b);
      fresh = true;
    }
    return !fresh || performance.now() < until;
  }
  private make(x: number, z: number) {
    const key = z * 1024 + x;
    this.dirty.delete(key);
    const g = this.mesh(x, z);
    if (!g) return;
    const old = this.chunks.get(key);
    if (old) {
      old.geometry.dispose();
      old.geometry = g;
      return;
    }
    const m = new THREE.Mesh(g, this.material);
    m.scale.setScalar(1 / N / SUB);
    m.position.set(x * CH, 0, z * CH);
    m.castShadow = m.receiveShadow = true;
    this.group.add(m);
    this.chunks.set(key, m);
  }
  clear() {
    for (const m of this.chunks.values()) {
      this.group.remove(m);
      m.geometry.dispose();
    }
    this.chunks.clear();
    this.sums.clear();
    this.tiles.clear();
    this.dirty.clear();
  }
  get count() {
    return this.chunks.size;
  }
}
