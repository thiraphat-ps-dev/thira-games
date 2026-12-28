import type { FoeKind } from '../data';
import type { Kind, PartDef, PartName } from '../engine/crowd';
import { hash } from '../engine/noise';
import { GLOW, Grid, pick } from '../engine/vox';
import { GILT, GILT_LIT, WOOD, WOOD_DIM } from './castle';
import { INK } from './folk';

// Everybody who comes down the road. Plum skin throughout, so they never sink
// into grass, sand or snow; each sort has its own outline and its own one colour.

const SKIN = 0x9a62b4, LIT = 0xb984cc, DIM = 0x6e4290, BONE = 0xfff4dc, EYE = 0xffe25a + GLOW, HIDED = 0x6c4428, STEEL = [0x8c96aa, 0xa4aec0, 0x747e94];
type Parts = Partial<Record<PartName, PartDef>>;
interface Look { cloth: number; lit: number; dim: number; hat: (h: Grid) => void; body?: (b: Grid) => void; held?: Grid; off?: PartDef; sack?: boolean; legs?: number }

function goblin(o: Look): Parts {
  const body = new Grid(10, -3, 12, 12);
  for (let y = 0; y <= 8; y++) { const w = y < 2 ? 4 : y < 6 ? 5 : 4; body.box(-w, y, -3, w, y, 3, y < 2 ? HIDED : o.cloth).box(-w + 1, y, 4, w - 1, y, 4, y < 2 ? HIDED : o.cloth); }
  body.box(-5, 2, -4, 5, 2, 4, HIDED).box(-1, 2, 5, 1, 3, 5, GILT).box(-2, 5, 5, 2, 8, 5, SKIN).box(-1, 7, 5, 1, 8, 5, LIT).box(2, 4, 5, 4, 6, 5, 0x5f8a8c).set(2, 6, 5, BONE).set(4, 4, 5, BONE);
  body.paint((x, y, z, c) => (c === o.cloth && hash(x, y, z) < 0.12 ? o.lit : c === HIDED && y < 2 && (x + 20) % 3 === 0 ? -1 : null));
  if (o.sack) body.blob(0, 4, -6, 5, 5, 3.4, 0.12, (x, y, z) => (hash(x, y, z) < 0.15 ? 0xe4cc94 : 0xcdb078)).box(-1, 8, -7, 1, 9, -5, 0x8a6a3c).box(3, 6, -8, 4, 7, -7, 0xffd85a).pair(4, 3, -3, 5, 8, -3, 0x8a6a3c);
  o.body?.(body);
  const head = new Grid(15, -2, 24, 11);
  for (let y = 0; y <= 7; y++) { const w = y === 0 ? 4 : y === 7 ? 5 : 6; head.box(-w, y, -5, w, y, 5, y === 0 ? DIM : SKIN); }
  head.box(-1, 2, 6, 1, 4, 7, LIT).box(-1, 2, 6, 1, 2, 7, DIM);
  // Wide grin, one tooth up and one down.
  head.box(-4, 1, 6, 4, 1, 6, INK).pair(5, 2, 5, 5, 2, 6, INK).set(-3, 1, 6, BONE).set(-1, 1, 6, BONE).set(2, 1, 6, BONE).box(3, 1, 6, 3, 2, 6, BONE);
  head.pair(2, 3, 6, 5, 5, 6, INK).pair(3, 3, 6, 5, 5, 6, EYE).pair(3, 4, 6, 3, 5, 6, INK).pair(2, 6, 6, 5, 6, 6, DIM);
  for (let i = 0; i <= 7; i++) { const h = i < 2 ? 1 : i < 5 ? 2 : i < 7 ? 1 : 0; head.pair(6 + i, 5 + (i >> 1) - h, -1, 6 + i, 4 + (i >> 1) + h, 1, SKIN).pair(6 + i, 4 + (i >> 1), 1, 6 + i, 4 + (i >> 1), 1, i < 6 ? 0xe08ab0 : SKIN); }
  o.hat(head);
  const arm = (s: number) => { const a = new Grid(2, -8, 1, 2); a.box(-1, -4, -1, 1, 0, 1, o.cloth).box(-1, -4, -1, 1, -4, 1, HIDED).box(-1, -7, -1, 1, -5, 1, SKIN).box(-1, -7, 1, 1, -7, 2, LIT); return a.box(s, 0, -1, s, 0, 1, o.lit); };
  const leg = new Grid(2, -5, 0, 4);
  leg.box(-1, -3, -1, 1, 0, 1, o.legs ?? 0x4e5a7c).box(-1, -5, -2, 1, -4, 3, 0x7a4c30).box(-1, -5, 4, 1, -5, 4, 0xb07a4a);
  const p: Parts = { body: { at: [0, 5, 0], carve: body }, head: { on: 'body', at: [0, 9, 1], carve: head }, armL: { on: 'body', at: [6.5, 7, 0], carve: arm(1) }, armR: { on: 'body', at: [-6.5, 7, 0], carve: arm(-1) }, legL: { at: [3, 5, 0], carve: leg }, legR: { at: [-3, 5, 0], carve: leg } };
  if (o.held) p.held = { on: 'armR', at: [0, -6, 2], carve: o.held };
  if (o.off) p.off = o.off;
  return p;
}
/** A short hood set well back, so the face shows from above; the tip flops to one side. */
const hood = (C: number, L: number, D: number, tip = GILT) => (h: Grid) => {
  for (let y = 6; y <= 12; y++) { const w = [7, 7, 6, 5, 4, 3, 2][y - 6], b = y > 9 ? y - 9 : 0; h.box(-w + b, y, -6, w + b, y, [-1, 3, 3, 1, 0, -1, -2][y - 6], (x, _y, z) => (hash(x >> 1, y, z >> 1) < 0.14 ? L : (x + z + 40) % 7 === 0 && y < 11 ? D : C)); }
  h.box(-7, 7, 4, 7, 7, 4, L).pair(7, 5, -6, 7, 6, 0, L).pair(6, 0, -6, 7, 4, -3, C).box(-6, 0, -6, 6, 5, -6, C).box(4, 12, -5, 7, 14, -2, tip).box(-3, 7, 5, 2, 7, 5, DIM).box(-1, 6, 6, 1, 6, 6, DIM);
};
const club = () => { const h = new Grid(3, -3, 18, 3).box(0, -3, 0, 0, 5, 0, 0x8a5834).box(-1, 6, -1, 1, 13, 1, 0xa8703c).box(-2, 8, -1, 2, 12, 1, 0xb98048).box(-1, 8, -2, 1, 12, 2, 0xb98048); for (const [x, y, z] of [[-3, 11, 0], [3, 9, 0], [0, 10, 3], [0, 12, -3], [2, 13, 0]]) h.set(x, y, z, 0xe8e4f0); return h; };
const torch = () => new Grid(3, -3, 18, 3).box(0, -3, 0, 0, 9, 0, 0x8a5834).box(-1, 8, -1, 1, 10, 1, HIDED).box(-1, 11, -1, 1, 13, 1, 0xffa02c + GLOW).box(0, 14, 0, 0, 16, 0, 0xffe070 + GLOW).box(-2, 11, 0, 2, 12, 0, 0xff7a22 + GLOW).box(0, 11, -2, 0, 12, 2, 0xff7a22 + GLOW);
const RED = [0xd8402f, 0xf26a48, 0x9c2a30] as const;

const MAKE: Record<FoeKind | 'torch', () => Kind> = {
  grunt: () => ({ parts: goblin({ cloth: 0xa8743c, lit: 0xcf9a58, dim: HIDED, sack: true, hat: hood(...RED), held: club() }) }),
  torch: () => ({ parts: goblin({ cloth: 0xa8743c, lit: 0xcf9a58, dim: HIDED, sack: true, hat: hood(...RED), held: torch() }) }),
  tot: () => ({ parts: goblin({ cloth: 0x5a6e9c, lit: 0x8aa0cc, dim: 0x3a4a70, hat: (h) => h.box(-3, 8, -3, 3, 8, 3, DIM).box(-1, 9, -1, 1, 11, 1, 0x4a2e60).set(0, 12, 0, 0xffd85a) }) }),
  runner: () => ({ parts: goblin({ cloth: 0xf0a82c, lit: 0xffd45c, dim: 0xb8741c, legs: 0xf0a82c, hat: (h) => {
    // Goggles and a leather flying cap; a long scarf streams behind.
    h.box(-6, 7, -6, 6, 9, 3, (x, y) => (x === 0 ? 0xffd45c : y === 7 ? 0xb8741c : 0xf0a82c)).box(-5, 10, -5, 5, 10, 2, 0xffd45c).box(-6, 2, -6, 6, 6, -6, 0xf0a82c).pair(1, 7, 4, 5, 9, 5, (x, y) => (x % 4 === 1 || y !== 8 ? 0x7a4c30 : 0xbff0ff));
    h.box(3, 0, -11, 5, 2, -6, (_x, _y, z) => (z & 1 ? 0xf26a48 : RED[0])).box(-5, -1, -5, 5, 0, 6, (_x, y) => (y ? 0xf26a48 : RED[0]));
  } }) }),
  brute: () => ({ parts: goblin({ cloth: 0x5e667c, lit: 0x8c96aa, dim: 0x3e4458, legs: 0x3e4458, hat: (h) => {
    // An iron pot with two bull's horns.
    h.box(-7, 5, -7, 7, 11, 5, (x, y, z) => (y === 11 && (Math.abs(x) > 5 || z > 3 || z < -5) ? -1 : z === 5 && y < 7 ? -1 : y === 7 ? 0x565b6c : x === 0 ? STEEL[1] : pick(STEEL, hash(x >> 2, y >> 1, z >> 2)))).box(-5, 12, -5, 5, 12, 3, STEEL[1]).box(-7, 0, -7, 7, 4, -4, (x, y) => pick(STEEL, hash(x >> 2, y))).box(0, 4, 6, 0, 8, 7, STEEL[1]);
    for (let i = 0; i < 6; i++) h.pair(8 + Math.min(i, 3), 8 + i * 1, -2, 9 + Math.min(i, 3), 10 + i, 0, i > 3 ? BONE : 0xd8c49c);
  }, body: (b) => { b.box(-6, 1, -5, 6, 8, 5, (x, y, z) => (Math.abs(x) === 6 && Math.abs(z) === 5 ? -1 : y === 8 || x === 0 ? STEEL[1] : y === 1 ? 0x565b6c : (x + 20) % 4 === 0 && y % 3 === 0 ? 0xd4dce8 : pick(STEEL, hash(x >> 2, y >> 2, z >> 2)))).pair(5, 7, -5, 10, 10, 5, (x, y, z) => (y === 10 && (x > 8 || Math.abs(z) > 3) ? -1 : y === 7 ? 0x565b6c : STEEL[x % 3])).pair(8, 11, 0, 8, 12, 0, BONE); },
  held: new Grid(5, -4, 20, 4).box(0, -4, 0, 0, 11, 0, 0x7c4c2c).box(-4, 11, -3, 4, 17, 3, (x, y, z) => (Math.abs(x) === 4 ? 0xd4dce8 : y === 11 || y === 17 ? 0x565b6c : pick(STEEL, hash(x, y >> 1, z >> 1)))) }) }),
  shield: () => ({ parts: goblin({ cloth: 0x7c5a3c, lit: 0xa8845c, dim: 0x4e3626, hat: (h) => h.box(-6, 8, -5, 6, 8, 5, DIM).box(-7, 7, -7, 7, 8, 4, 0x3f6e9c).box(-5, 9, -5, 5, 10, 3, 0x5a92c4).box(-1, 11, -2, 1, 12, 0, 0x8cc0ea).box(-6, 1, -6, 6, 6, -6, 0x3f6e9c),
    // Hinges, letter box, brass knocker and all.
    off: { on: 'body', at: [0, 3, 9], carve: new Grid(8, -7, 15, 2).box(-7, -7, 0, 7, 13, 1, (x, y, z) => (Math.abs(x) === 7 || y === 13 ? 0xf6ead0 : z === 0 ? WOOD_DIM : Math.abs(x) > 1 && Math.abs(x) < 6 && ((y > -5 && y < 2) || (y > 4 && y < 11)) ? (y === 1 || y === 10 ? 0x1f5c58 : 0x3f9c8c) : 0x2f8078)).box(-2, 2, 2, 2, 3, 2, GILT).set(5, 3, 2, GILT_LIT).box(-1, 7, 2, 1, 9, 2, GILT).set(0, 8, 2, 0x2f8078) } }) }),
  shaman: () => ({ parts: goblin({ cloth: 0x2f8c84, lit: 0x6ed0b8, dim: 0x1c5c5c, legs: 0x1c5c5c, body: (b) => { for (let y = -3; y <= 1; y++) b.box(-6 + (y >> 1), y, -5, 6 - (y >> 1), y, 5, (x, _y, z) => ((x + z + 40) % 4 === 0 ? 0x1c5c5c : y === -3 ? 0xf0d080 : 0x2f8c84)); for (let i = -4; i <= 4; i += 2) b.set(i, 8 - Math.abs(i >> 1), 6, i % 4 ? BONE : 0x7ef0a0 + GLOW); },
    hat: (h) => {
      // A fan of feathers over a bone mask pushed up on the brow.
      for (let k = -5; k <= 5; k++) { const a = k * 0.26, L = 13 - Math.abs(k) * 0.6; for (let i = 5; i <= L; i++) { const x = Math.round(Math.sin(a) * i * 1.15), y = 5 + Math.round(Math.cos(a) * i); h.box(x, y, -4, x + (k > 0 ? 1 : 0), y, -3, i > L - 2 ? 0xfff0a0 : i > L - 4 ? 0x7ef0a0 : k % 2 ? 0x3fb49c : 0xe2543f); } }
      h.box(-6, 6, -5, 6, 8, 4, (x) => ((x + 20) % 3 ? 0x2f8c84 : 0x6ed0b8)).box(-3, 7, 5, 3, 11, 6, (x, y) => (Math.abs(x) === 3 && y === 7 ? -1 : BONE)).pair(1, 9, 7, 2, 10, 7, INK).box(-1, 7, 7, 1, 7, 7, INK).box(-6, 0, -6, 6, 5, -6, 0x2f8c84);
    }, held: new Grid(4, -9, 18, 4).box(0, -9, 0, 0, 10, 0, 0x6c4428).box(-1, 4, 0, 1, 4, 0, BONE).box(-3, 10, 0, -3, 14, 0, BONE).box(3, 10, 0, 3, 14, 0, BONE).box(-3, 10, 0, 3, 10, 0, BONE).blob(0, 13, 0, 2, 2.3, 2, 0, (x, _y, z) => (x || z ? 0x3fe07a : 0xe0ffe0) + GLOW) }) }),
  coat: () => {
    const T = 0xc8a878, TL = 0xe4c898, TD = 0x94744c, p = goblin({ cloth: T, lit: TL, dim: TD, legs: 0x3a3040, hat: (h) => { h.box(-8, 7, -8, 8, 7, 7, (x, _y, z) => (Math.hypot(x, z) > 9.6 ? -1 : 0x5a4634)).box(-5, 8, -5, 5, 12, 4, (x, y, z) => (y === 8 || y === 9 ? RED[0] : y === 12 && z > 0 && Math.abs(x) < 2 ? 0x44342a : 0x6e5640)).box(-4, 1, 7, 4, 2, 7, 0x4a3426).pair(4, 3, 7, 5, 3, 7, 0x4a3426); } });
    // The lower two look out between the buttons.
    const b = new Grid(9, -1, 21, 8);
    b.box(-5, 0, -4, 5, 19, 4, (x, y, z) => (y === 0 ? TD : (y === 7 || y === 13) && Math.abs(x) < 5 ? TD : hash(x, y, z) < 0.08 ? TL : T)).box(-6, 0, -5, 6, 5, 5, (x, y, z) => (y === 0 || (x + z + 40) % 6 === 0 ? TD : T)).box(-1, 1, 5, 0, 19, 5, TD).pair(2, 14, 5, 5, 19, 6, TL).box(-6, 18, -5, 6, 20, 4, TL);
    for (const y of [3, 9]) b.box(-4, y, 5, 4, y + 2, 5, INK).pair(1, y, 6, 3, y + 1, 6, EYE).pair(1, y, 6, 1, y, 6, INK).box(-1, y - 1, 6, 0, y, 7, LIT);
    for (const y of [2, 8, 12]) b.set(-3, y, 6, GILT);
    b.pair(7, 9, -1, 9, 10, 1, SKIN);
    p.body = { at: [0, 4, 0], carve: b }; p.head = { on: 'body', at: [0, 20, 1], carve: p.head!.carve }; p.armL!.at = [7, 18, 0]; p.armR!.at = [-7, 18, 0]; p.legL!.at = [3, 4, 0]; p.legR!.at = [-3, 4, 0];
    return { parts: p };
  },
  drummer: () => ({ parts: goblin({ cloth: 0x6a4a9c, lit: 0x9a7ad0, dim: 0x3e2a64, hat: (h) => { h.box(-6, 7, -5, 6, 9, 4, (x, y) => (y === 8 && (x + 20) % 3 === 0 ? GILT_LIT : 0x6a4a9c)).box(-4, 10, -4, 4, 12, 2, 0x8a68c4).box(-1, 13, -2, 1, 18, 0, (_x, y) => (y > 16 ? 0xfff0a0 : 0xf26a48)).box(-6, 0, -6, 6, 6, -6, 0x6a4a9c).box(-7, 7, -6, 7, 7, 5, GILT); },
    body: (b) => { for (let z = 6; z <= 12; z++) b.box(-6, -2, z, 6, 9, z, (x, y) => { const q = Math.hypot(x, y - 3.5); return q > 6.2 ? b.get(x, y, z) : z === 12 ? (q > 5 ? GILT : q < 2 ? 0xe8c890 : 0xfff0d4) : z === 6 || z === 11 ? GILT : (x + y + z + 40) % 5 === 0 ? 0xfff0d4 : RED[0]; }); }, held: new Grid(2, -2, 9, 2).box(0, -2, 0, 0, 6, 0, 0xe8c890).box(-1, 6, -1, 1, 8, 1, BONE) }) }),
  flyer: () => {
    const F = 0x4a5a8c, FL = 0x6e84c0, FD = 0x2e3a60, W = 0xe07a6a, WD = 0xb0505a, body = new Grid(9, 0, 24, 14);
    body.blob(0, 7, 0, 6, 5.4, 9, 0.16, (x, y, z) => (y > 10 ? FL : hash(x, y, z) < 0.12 ? FD : y < 5 ? 0xc8b0a8 : F)).pair(2, 1, -2, 3, 3, 0, FD);
    // The rider: a small one, holding on by the ears.
    body.box(-3, 12, -4, 3, 17, 0, 0x5f9a4a).box(-3, 14, 1, 3, 15, 2, SKIN).box(-3, 13, -5, 3, 13, 1, HIDED).pair(4, 10, -3, 5, 14, 0, 0x4e5a7c).box(-4, 18, -5, 4, 22, 2, SKIN).pair(1, 19, 3, 3, 21, 3, INK).pair(2, 19, 3, 3, 21, 3, EYE).box(-2, 18, 3, 2, 18, 3, INK).pair(5, 20, -2, 8, 21, -1, SKIN).box(-5, 21, -6, 5, 23, 0, 0x5f9a4a).box(-4, 24, -5, 4, 24, -1, 0x8cc86a);
    const head = new Grid(8, -4, 12, 7);
    head.blob(0, 1, 1, 5, 4.4, 4.4, 0.1, (x, y, z) => (z > 3 && y < 1 ? 0xc8b0a8 : hash(x, y, z) < 0.12 ? FD : F)).pair(3, 4, -1, 6, 11, 0, (x, y, z) => (y > 9 && x < 5 ? -1 : z === 0 && x > 3 && y < 9 ? W : F)).pair(1, 1, 5, 3, 3, 5, EYE).pair(1, 2, 6, 1, 2, 6, INK).box(-2, -2, 5, 2, -1, 5, INK).pair(2, -3, 5, 2, -2, 6, BONE).box(-1, 0, 5, 1, 0, 6, FD);
    const wing = (s: number) => { const g = new Grid(20, -2, 3, 12); for (let i = 0; i <= 19; i++) for (let z = -10; z <= 7; z++) { const edge = 7 - i * 0.12, back = -9 + Math.abs(((i % 7) - 3)) * 0.9 + i * 0.12; if (z <= edge && z >= back) g.set(s * i, 0, z, z > edge - 1.6 || i % 7 === 0 ? F : hash(i >> 1, z >> 1) < 0.2 ? WD : W); if (z > edge - 1.6 && z <= edge) g.set(s * i, 1, z, FL); } return g; };
    return { gait: 'bat', parts: { body: { at: [0, 16, 0], carve: body }, head: { on: 'body', at: [0, 9, 10], carve: head }, armL: { on: 'body', at: [5, 9, 0], carve: wing(1) }, armR: { on: 'body', at: [-5, 9, 0], carve: wing(-1) } } };
  },
  ogre: () => {
    const O = 0x8a68b0, OL = 0xaa8acc, OD = 0x5e4486, body = new Grid(17, -6, 26, 15);
    body.blob(0, 8, 1, 15, 13, 12, 0.05, (x, y, z) => (z > 9 && Math.abs(x) < 8 && y < 14 ? OL : hash(x >> 1, y >> 1, z >> 1) < 0.1 ? OD : O)).box(-12, 14, -8, 12, 22, 6, (x, y, z) => (Math.abs(x) + Math.abs(z + 1) + (y > 19 ? (y - 19) * 2 : 0) > 17 ? -1 : hash(x >> 1, y >> 1, z >> 1) < 0.1 ? OD : O)).box(-1, 7, 13, 0, 8, 13, OD);
    body.paint((x, y, z, c) => (y < 2 ? (Math.abs(x) % 5 === 0 ? HIDED : 0x8a5834) : y < 4 ? HIDED : z < 3 && Math.abs(x - y + 6) < 3 ? HIDED : c)).box(-3, 1, 13, 3, 6, 14, (x, y) => (Math.abs(x) === 3 || y === 1 || y === 6 ? GILT : 0x7a5a2c));
    for (const [x, y, z] of [[9, 12, 9], [7, 15, 8], [5, 18, 7]]) body.box(x - 1, y - 1, z, x + 1, y + 1, z + 1, BONE);
    const head = new Grid(12, -3, 16, 11);
    head.box(-8, 0, -6, 8, 10, 6, (x, y, z) => (Math.abs(x) + Math.abs(z) > 12 || (y > 8 && Math.abs(x) > 6) ? -1 : y < 4 && z > 3 ? OL : O)).box(-8, 0, 7, 8, 3, 8, OL).box(-6, 3, 9, 6, 3, 9, INK).pair(5, 3, 9, 6, 7, 10, BONE).pair(2, 5, 7, 4, 6, 7, EYE).set(-2, 5, 8, INK).set(2, 5, 8, INK).pair(1, 7, 6, 6, 8, 8, OD).box(-1, 3, 9, 1, 5, 10, OL).pair(9, 4, -2, 11, 7, 0, O);
    // A crown somebody else used to own.
    head.box(-6, 11, -5, 6, 12, 4, (x, y, z) => (Math.abs(x) < 5 && Math.abs(z) < 4 ? -1 : y === 11 ? GILT : GILT_LIT)); for (const [x, z] of [[-6, 4], [0, 4], [6, 4], [-6, -5], [6, -5], [0, -5]]) head.box(x, 13, z, x, 15, z, z > 0 && !x ? 0xff5a4a + GLOW : GILT_LIT);
    const arm = new Grid(5, -20, 4, 5); arm.box(-4, -8, -4, 4, 3, 4, (x, y, z) => (Math.abs(x) + Math.abs(z) > 6 ? -1 : hash(x >> 1, y >> 1, z >> 1) < 0.12 ? OD : O)).box(-3, -13, -3, 3, -9, 3, HIDED).box(-4, -19, -4, 4, -14, 4, (x, y, z) => (Math.abs(x) + Math.abs(z) > 6 ? -1 : y < -17 ? OL : O));
    const leg = new Grid(5, -12, 1, 7); leg.box(-4, -8, -4, 4, 1, 4, 0x7a5a3c).box(-4, -12, -4, 4, -8, 6, (x, y, z) => (y === -12 && z > 4 && x % 3 === 0 ? BONE : O));
    const log = new Grid(6, -8, 34, 6); log.tube(0, 0, -8, 6, 2, 2.4, () => 0x7c4c2c).tube(0, 0, 7, 32, 3, 5, (a, y) => (a % 5 === 0 ? 0x5e3a28 : y % 9 === 0 ? 0x565b6c : hash(a, y >> 2) < 0.2 ? 0x6cb23e : 0x8c5a38)).tube(0, 0, 33, 33, 5, 5, (a) => (a % 3 ? 0xe0b880 : 0xb88850)); for (const [x, y, z] of [[6, 14, 0], [0, 20, 6], [-6, 26, 0], [0, 28, -6]]) log.set(x, y, z, 0xd4dce8);
    return { gait: 'heavy', parts: { body: { at: [0, 12, 0], carve: body }, head: { on: 'body', at: [0, 21, 6], carve: head }, armL: { on: 'body', at: [16, 18, 0], carve: arm }, armR: { on: 'body', at: [-16, 18, 0], carve: arm }, legL: { at: [7, 12, 0], carve: leg }, legR: { at: [-7, 12, 0], carve: leg }, held: { on: 'armR', at: [0, -16, 3], carve: log } } };
  },
  crab: () => {
    const C = 0xe06a3c, CL = 0xf89a5c, CD = 0xa83c2c, shell = [0x3f6f8c, 0x355f7c, 0x4d829e], SL = 0x8cc4d0, body = new Grid(22, 0, 38, 17);
    body.blob(0, 6, 0, 19, 6, 14, 0.04, (x, y, z) => (y < 3 ? 0xf6d8b0 : hash(x >> 1, y >> 1, z >> 1) < 0.12 ? CL : C));
    // A shell like a hull: ribs, barnacles, and a small pirate on top.
    body.blob(0, 8, -2, 18, 16, 13, 0.03, (x, y, z) => { if (y < 9) return C; const r = Math.round(Math.atan2(x, 14 - Math.abs(z)) * 9); return r % 4 === 0 ? 0x274a62 : y > 19 ? SL : pick(shell, hash(x >> 2, y >> 2, z >> 2)); });
    for (let i = 0; i < 26; i++) { const a = hash(i, 1) * 6.283, r = 6 + hash(i, 2) * 9, x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r * 0.75) - 2; for (let y = 26; y > 9; y--) if (body.get(x, y, z) >= 0) { body.box(x - 1, y, z - 1, x + 1, y + 1, z + 1, 0xe8e0d0).set(x, y + 1, z, 0x4a4456); break; } }
    body.box(-3, 24, -4, 3, 28, 0, 0x8a2c3c).box(-3, 26, 1, 3, 26, 1, GILT).box(-4, 29, -5, 4, 33, 1, SKIN).pair(5, 31, -2, 8, 32, -1, SKIN).box(-3, 30, 2, 3, 30, 2, INK).box(1, 31, 2, 3, 32, 2, EYE).box(-4, 32, 2, -1, 32, 2, INK).box(-3, 31, 2, -1, 32, 2, INK).box(-8, 34, -4, 8, 35, -1, (x, y) => (y === 35 && Math.abs(x) > 6 ? -1 : INK)).box(-5, 36, -4, 5, 37, -2, INK).box(-1, 35, 0, 1, 36, 0, BONE);
    const head = new Grid(8, -2, 14, 6); head.pair(4, 0, 0, 5, 9, 1, CL).pair(3, 9, -1, 6, 12, 2, BONE).pair(4, 10, 3, 5, 11, 3, INK).pair(3, 13, -1, 6, 13, 2, CD);
    const claw = (s: number) => { const g = new Grid(14, -8, 12, 20); g.box(s > 0 ? 0 : -8, -2, -2, s > 0 ? 8 : 0, 2, 3, C).blob(s * 9, 0, 9, 4.6, 6.4, 7, 0.05, (x, y, z) => (hash(x >> 1, y >> 1, z >> 1) < 0.14 ? CL : y < -3 ? 0xf6d8b0 : C)); for (let z = 12; z <= 19; z++) { const q = z - 12; g.box(s * 9 - 2, 3 - (q >> 2), z, s * 9 + 2, 6 - (q >> 1), z, q > 5 ? BONE : CL).box(s * 9 - 2, -6 + (q >> 1), z, s * 9 + 2, -3 + (q >> 2), z, q > 5 ? BONE : C); } return g; };
    const legs = (s: number) => { const g = new Grid(16, -9, 5, 14); for (const z of [-9, -3, 3]) for (let i = 0; i <= 13; i++) { const y = i < 6 ? Math.round(i * 0.5) : 3 - Math.round((i - 6) * 1.6); g.box(s * i, y - 1, z - 1, s * i, y + 1, z + 1, i > 11 ? CD : i % 5 === 0 ? CD : C); } return g; };
    return { gait: 'crab', parts: { body: { at: [0, 5, 0], carve: body }, head: { on: 'body', at: [0, 9, 12], carve: head }, armL: { on: 'body', at: [15, 7, 8], carve: claw(1) }, armR: { on: 'body', at: [-15, 7, 8], carve: claw(-1) }, legL: { at: [14, 9, 0], carve: legs(1) }, legR: { at: [-14, 9, 0], carve: legs(-1) } } };
  },
  drake: () => {
    const D = [0x4a7cb8, 0x3f6ea8, 0x5a8ec8], DL = 0x9ad4f4, DD = 0x284a7c, BEL = 0xe8f4ff, ICE = 0xb8f4ff + GLOW, body = new Grid(13, -6, 26, 40);
    const hide = (x: number, y: number, z: number) => (hash(x >> 1, y >> 1, z >> 1) < 0.14 ? DL : pick(D, hash(x >> 2, y >> 2, z >> 2)));
    body.blob(0, 8, 0, 11, 9, 15, 0.05, (x, y, z) => (y < 3 ? (z % 3 ? BEL : 0xb8cce4) : hide(x, y, z)));
    for (let i = 0; i <= 25; i++) { const r = 7 * (1 - i / 27), z = -13 - i, y = 7 - Math.round(Math.sin(i * 0.16) * 5); body.box(-Math.ceil(r), y - Math.ceil(r), z, Math.ceil(r), y + Math.ceil(r), z, (a, b) => (Math.hypot(a, b - y) > r + 0.3 ? body.get(a, b, z) : b < y - r * 0.4 ? BEL : hide(a, b, z))); if (i % 5 === 0) body.box(0, y + Math.ceil(r), z - 1, 0, y + Math.ceil(r) + 4, z, ICE); }
    for (let i = 0; i <= 12; i++) { const z = 10 + i, y = 11 + i, r = 6 - i * 0.12; body.box(-6, y - 6, z, 6, y + 6, z, (a, b) => (Math.hypot(a, b - y) > r ? body.get(a, b, z) : b < y - 2 ? BEL : hide(a, b, z))); }
    for (const z of [-9, -4, 1, 6]) body.box(0, 16, z - 1, 0, 21 - Math.abs(z >> 2), z + 1, ICE);
    const head = new Grid(9, -5, 16, 18);
    head.box(-6, 0, -5, 6, 9, 5, (x, y, z) => (Math.abs(x) + (y > 7 ? 2 : 0) > 6 ? -1 : hide(x, y, z))).box(-4, 0, 6, 4, 5, 15, (x, y, z) => (y === 5 && z > 12 && Math.abs(x) < 3 ? DL : hide(x, y, z))).box(-4, -3, 0, 4, -1, 13, (x, y) => (y === -1 && Math.abs(x) < 4 ? 0x7c2c4c : BEL)).pair(2, 4, 16, 3, 5, 16, INK).pair(5, 5, 5, 6, 7, 6, INK).pair(5, 5, 6, 6, 6, 6, 0xffe25a + GLOW).pair(4, 8, 4, 6, 9, 7, DD);
    for (const z of [7, 10, 13]) head.pair(4, -1, z, 4, 0, z, BONE);
    for (let i = 0; i < 7; i++) head.pair(4 + (i >> 2), 9 + i, -3 - i, 5 + (i >> 2), 10 + i, -2 - i, i > 4 ? 0xffffff : ICE);
    const wing = (s: number) => { const g = new Grid(36, -3, 6, 18); for (let i = 0; i <= 34; i++) { const lead = 8 - Math.abs(i - 14) * 0.3; for (let z = -16; z <= 9; z++) { const back = -14 + Math.abs((i % 11) - 5) * 1.1 + i * 0.16; if (z > lead || z < back) continue; g.set(s * i, 0, z, z > lead - 2 || i % 11 === 0 ? D[0] : hash(i >> 1, z >> 1) < 0.22 ? 0xa8d8f0 : 0x7cb8e0); if (z > lead - 2) g.set(s * i, 1, z, DL); } } return g; };
    const leg = new Grid(5, -10, 3, 7); leg.box(-3, -6, -3, 3, 2, 3, (x, y, z) => hide(x, y, z)).box(-4, -10, -3, 4, -7, 5, (x, y, z) => (z === 5 && y === -10 && x % 2 === 0 ? BONE : hide(x, y, z)));
    return { gait: 'drake', parts: { body: { at: [0, 9, 0], carve: body }, head: { on: 'body', at: [0, 22, 24], carve: head }, armL: { on: 'body', at: [8, 14, 3], carve: wing(1) }, armR: { on: 'body', at: [-8, 14, 3], carve: wing(-1) }, legL: { at: [8, 10, 2], carve: leg }, legR: { at: [-8, 10, 2], carve: leg } } };
  },
};
export const raider = (kind: FoeKind | 'torch') => MAKE[kind]();
