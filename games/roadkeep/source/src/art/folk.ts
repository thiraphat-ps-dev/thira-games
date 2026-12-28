import type { Kind, PartDef, PartName } from '../engine/crowd';
import { hash } from '../engine/noise';
import { GLOW, Grid, pick } from '../engine/vox';
import { BLUE, BLUE_DIM, BLUE_LIT, GILT, GILT_LIT } from './castle';

// The people of the castle: archers, gunners, mages and three sorts of soldier.

export const INK = 0x1f1a30;
const SKIN = 0xf6c8a0, SKIN_DIM = 0xdea27c, LINEN = 0xfff0d4, HIDE = 0x6c4428, STEEL = [0xa9b8c8, 0xc4d0de, 0x8c9ab0], IRON = 0x565b6c;
interface Dress { cloth: number; lit: number; dim: number; hair: number; hairLit: number; beard?: boolean; robe?: boolean; plate?: boolean; head: (h: Grid) => void; back?: (b: Grid) => void }
type Parts = Partial<Record<PartName, PartDef>>;

function person(d: Dress): Parts {
  const body = new Grid(8, -5, 12, 8);
  if (d.robe) for (let y = -4; y <= 1; y++) { const w = 5 - Math.floor((y + 4) / 4); body.box(-w, y, -w + 1, w, y, w, (x, _y, z) => (y === -4 ? GILT : (x + z + 40) % 4 === 0 ? d.dim : d.cloth)); }
  body.box(-4, 0, -3, 4, 8, 3, d.cloth).box(-3, 0, 4, 3, 7, 4, d.cloth).box(-4, 0, -3, 4, 0, 4, d.dim).box(-4, 2, -4, 4, 2, 4, HIDE).box(-1, 2, 5, 1, 3, 5, GILT).box(-1, 4, 5, 1, 8, 5, d.robe ? GILT : LINEN).pair(4, 7, -3, 5, 8, 3, d.lit);
  if (d.plate) body.box(-4, 3, 4, 4, 8, 5, (x, y) => (y === 8 ? STEEL[1] : x === 0 ? GILT : STEEL[0])).pair(4, 6, -4, 7, 9, 4, (_x, y) => (y === 9 ? STEEL[1] : y === 6 ? GILT : STEEL[0])).box(-4, 3, -4, 4, 8, -4, STEEL[2]);
  d.back?.(body);
  const head = new Grid(11, -4, 22, 11);
  for (let y = 0; y <= 7; y++) head.box(y ? -5 : -4, y, -4, y ? 5 : 4, y, 4, y ? SKIN : SKIN_DIM);
  head.box(-6, 1, -5, 6, 8, -1, d.hair).pair(6, 3, 0, 6, 8, 2, d.hair).box(-6, -1, -6, 6, 4, -5, d.hair).paint((x, y, _z, c) => (c === d.hair && (x * 3 + y + 60) % 5 === 0 ? d.hairLit : null));
  head.pair(2, 2, 5, 3, 4, 5, INK).pair(2, 4, 5, 2, 4, 5, 0xffffff).pair(4, 1, 5, 4, 1, 5, 0xf09a82).box(-1, 1, 5, 0, 1, 5, 0xb86a50).box(0, 2, 5, 0, 2, 5, SKIN_DIM).box(-5, 6, 5, 2, 7, 5, d.hair);
  if (d.beard) head.box(-5, -2, 3, 5, 1, 5, (x, y) => ((x + y + 40) % 3 ? d.hair : d.hairLit)).box(-3, -4, 4, 3, -2, 6, (x, y) => ((x + y + 40) % 3 ? d.hair : d.hairLit)).box(-3, 1, 6, 3, 1, 6, d.hairLit).box(-1, 0, 6, 1, 0, 6, 0x8c4a3a);
  d.head(head);
  const arm = new Grid(2, -7, 1, 2);
  arm.box(-1, -4, -1, 1, 0, 1, d.plate ? STEEL[0] : d.cloth).box(-1, -4, -1, 1, -4, 1, GILT).box(-1, -7, -1, 1, -5, 1, d.plate ? STEEL[2] : SKIN);
  const leg = new Grid(2, -5, 0, 3);
  leg.box(-1, -3, -1, 1, 0, 1, d.plate ? STEEL[2] : LINEN).box(-1, -5, -1, 1, -3, 2, d.plate ? STEEL[0] : 0x7a4c30);
  return { body: { at: [0, 5, 0], carve: body }, head: { on: 'body', at: [0, 9, 0], carve: head }, armL: { on: 'body', at: [d.plate ? 6 : 5.5, 7, 0], carve: arm }, armR: { on: 'body', at: [d.plate ? -6 : -5.5, 7, 0], carve: arm }, legL: { at: [2.5, 5, 0], carve: leg }, legR: { at: [-2.5, 5, 0], carve: leg } };
}
const cap = (tones: number[], lit: number) => (h: Grid) => {
  for (let y = 8; y <= 12; y++) { const w = 6 - (y - 8); h.box(-w, y, -5, w, y, 5 - (y - 8), y === 8 ? lit : tones[y % 3]); }
  h.box(-7, 8, -6, 7, 8, 6, lit).box(-1, 8, 7, 1, 8, 8, lit);
  for (let i = 0; i < 6; i++) h.box(6, 9 + (i >> 1), 1 - i, 6, 11 + (i >> 1), 1 - i, i > 3 ? 0xfffaf0 : 0xe2543f);
};
export function archer(master = false): Kind {
  const p = person({ cloth: BLUE[0], lit: BLUE_LIT, dim: BLUE_DIM, hair: master ? 0xd8d0dc : 0xb0552a, hairLit: master ? 0xffffff : 0xd87a3c, head: (h) => { cap(BLUE, master ? GILT : BLUE_LIT)(h); if (master) h.box(-5, 3, 5, -2, 3, 5, INK).set(-6, 4, 4, INK).set(-6, 5, 2, INK).box(-4, 2, 5, -2, 4, 5, INK); }, back: (b) => { b.box(-5, 1, -6, -2, 9, -4, 0x8a5834).box(-5, 9, -6, -2, 9, -4, HIDE).set(-5, 10, -5, 0xffffff).set(-3, 10, -6, 0xe2543f).set(-2, 10, -4, 0xffffff); if (master) b.box(-5, -4, -5, 5, 8, -5, (x, y) => (y === -4 ? GILT : (x + 20) % 4 ? BLUE[1] : BLUE_DIM)); } });
  // The bow lies along the arm, so raising the arm points it.
  const R = master ? 13 : 9, bow = new Grid(1, -4, 6, R);
  for (let z = -R; z <= R; z++) { const y = -2 + Math.round((z * z) / (master ? 30 : 24)); bow.set(0, Math.min(5, y), z, Math.abs(z) < 2 ? HIDE : Math.abs(z) > R - 2 ? GILT_LIT : master ? 0x8a4a2a : 0xc8803c); }
  p.off = { on: 'armL', at: [0, -6, 0], carve: bow };
  return { parts: p };
}
export function gunner(): Kind {
  const p = person({ cloth: 0xd8702c, lit: 0xf5a04c, dim: 0x9a4420, hair: 0x6a3a24, hairLit: 0x8c5434, beard: true, head: (h) => { h.box(-6, 7, -5, 6, 9, 5, 0x4a3a40).box(-5, 10, -4, 5, 10, 4, 0x5e4a50).pair(1, 7, 5, 4, 9, 6, GILT).pair(2, 8, 6, 3, 8, 7, 0x9ae0f0); }, back: (b) => b.box(-3, 0, 5, 3, 7, 5, 0x6c4428) });
  const rod = new Grid(2, -2, 14, 2).box(0, -2, 0, 0, 10, 0, 0x98643c).box(-1, 11, -1, 1, 14, 1, 0xd8d0dc);
  p.held = { on: 'armR', at: [0, -6, 1], carve: rod };
  return { parts: p };
}
export function wizard(kind: 0 | 1 | 2 = 0): Kind {
  const [c, l, d, g, G] = [[0x7a58c0, 0xa88af0, 0x46307e, 0xc070ff, 0xf0d0ff], [0x3f8ec4, 0x9adcf8, 0x24557e, 0x6ad8ff, 0xe8fcff], [0x4a4470, 0xf0b84a, 0x2a2648, 0xffb830, 0xfff4b0]][kind];
  const p = person({ cloth: c, lit: l, dim: d, robe: true, beard: kind !== 1, hair: kind === 1 ? 0xf4f8ff : 0xe4e0ec, hairLit: 0xffffff, head: (h) => {
    for (let y = 8; y <= 21; y++) { const w = Math.max(0, 6 - Math.floor((y - 8) * 0.46)), b = y > 15 ? y - 15 : 0; h.box(-w + b, y, -w - (b >> 1), w + b, y, w - (b >> 1), y < 10 ? l : hash(y, 3) < 0.3 ? d : c); }
    h.box(-9, 8, -9, 9, 8, 9, (x, _y, z) => (Math.hypot(x, z) > 9.4 ? -1 : Math.hypot(x, z) > 8 ? l : c)).box(-1, 9, 6, 1, 10, 7, GILT_LIT).set(3, 13, 4, GILT_LIT).set(-2, 14, 4, GILT_LIT);
  } });
  const staff = new Grid(3, -8, 15, 3).box(0, -8, 0, 0, 9, 0, 0x7c4c2c).box(-1, 9, 0, 1, 9, 0, GILT).box(-2, 10, 0, -2, 13, 0, GILT).box(2, 10, 0, 2, 13, 0, GILT).blob(0, 12, 0, 1.6, 2, 1.6, 0, (x, _y, z) => (x || z ? g : G) + GLOW);
  p.held = { on: 'armR', at: [0, -6, 1], carve: staff };
  return { parts: p };
}
const T = 0x2f8f7c, TL = 0x7ad4b4, TD = 0x1a5650;
export function soldier(rank: 'foot' | 'knight' | 'spear'): Kind {
  const knight = rank === 'knight';
  const p = person({ cloth: T, lit: TL, dim: TD, plate: knight, hair: 0x8a5a34, hairLit: 0xb07c4c, head: (h) => {
    if (knight) { h.box(-6, -1, -6, 6, 9, 6, (x, y, z) => (y === 9 || x === 0 ? STEEL[1] : z === 6 && y === 4 && Math.abs(x) > 1 ? INK : z === 6 && y < 3 && (x + 20) % 2 ? IRON : pick(STEEL, hash(x >> 2, y >> 2, z >> 2)))).box(-6, 5, 7, 6, 5, 7, GILT).box(-5, 10, -5, 5, 10, 5, STEEL[1]); for (let i = 0; i < 9; i++) h.box(-1, 11, 4 - i, 1, 14 - Math.abs(i - 4) + (i > 5 ? -2 : 0), 4 - i, i % 3 ? 0xe2543f : 0xf58566); }
    else { h.box(-6, 7, -5, 6, 9, 5, (x, _y, z) => pick(STEEL, hash(x >> 2, 1, z >> 2))).box(-5, 10, -4, 5, 11, 4, STEEL[1]).box(-8, 7, -7, 8, 7, 7, (x, _y, z) => (Math.hypot(x, z) > 9 ? -1 : STEEL[1])).box(0, 12, -2, 0, 13, 2, rank === 'spear' ? GILT : TL); }
  } });
  const held = new Grid(3, -10, 22, 3);
  if (rank === 'spear') held.box(0, -9, 0, 0, 15, 0, 0xb07a4a).box(-1, 16, 0, 1, 18, 0, 0xc8d4e8).box(0, 19, 0, 0, 21, 0, 0xffffff).box(-1, 14, 0, 1, 14, 0, 0xe2543f);
  else held.box(0, -2, 0, 0, 0, 0, HIDE).box(-2, 1, 0, 2, 1, 0, GILT).box(-1, 2, 0, 1, knight ? 14 : 11, 0, (x) => (x ? 0xc8d4e8 : 0xffffff)).set(0, knight ? 15 : 12, 0, 0xffffff);
  p.held = { on: 'armR', at: [0, -6, 1], carve: held };
  if (rank !== 'spear') {
    const w = knight ? 5 : 4, sh = new Grid(6, -9, 7, 3);
    for (let y = -8; y <= 6; y++) for (let x = -w; x <= w; x++) if (Math.abs(x) <= w - Math.max(0, -y - 3)) sh.set(x, y, 2, Math.abs(x) === w - Math.max(0, -y - 3) || y === 6 ? (knight ? GILT : STEEL[0]) : Math.abs(x) + Math.abs(y) < 3 ? GILT_LIT : x < 0 === y > 0 ? T : knight ? 0xf6ecd2 : TL).set(x, y, 1, HIDE);
    p.off = { on: 'armL', at: [1, -4, 1], carve: sh };
  }
  return { parts: p };
}

/** The guns on top of the cannon towers: a field gun, a mortar, and nine barrels in a rack. */
export function gun(kind: 0 | 1 | 2, big = 0): Kind {
  const g = new Grid(9, 0, 18, 15), I = [0x3e4256, 0x4a4e64, 0x343850], band = 0xd8963a;
  const barrel = (cx: number, cy: number, r: number, z0: number, z1: number, up: number) => { for (let z = z0; z <= z1; z++) { const y = cy + Math.round((z - z0) * up); g.box(cx - Math.ceil(r), y - Math.ceil(r), z, cx + Math.ceil(r), y + Math.ceil(r), z, (a, b) => { const q = Math.hypot(a - cx, b - y); return q > r + 0.3 ? g.get(a, b, z) : q < r - 1.6 && z > z1 - 3 ? 0x14121c : z === z1 || (z - z0) % 7 === 1 ? band : b > y && a <= cx ? 0x7a8098 : pick(I, hash(a, b, z)); }); } };
  if (kind === 0) { g.pair(4, 1, -5, 5, 5, 4, 0x8a5834).pair(6, 0, -3, 7, 6, 3, (_x, y, z) => { const q = Math.hypot(y - 3, z); return q > 3.7 ? -1 : q > 2.4 ? 0x5e3a28 : q < 1 ? GILT : 0xb07a4a; }).box(-5, 1, -5, 5, 2, -3, 0x7c4c2c); barrel(0, 6, 2.6 + big * 0.5, -6, 9 + big, 0.12); g.blob(0, 6, -7, 2, 2, 2, 0, () => band); }
  else if (kind === 1) { g.box(-7, 0, -7, 7, 3, 6, (x, y, z) => (y === 3 && (Math.abs(x) === 7 || z === 6) ? band : (x + 20) % 5 === 0 ? 0x4e2f22 : 0x8a5834)); for (let i = 0; i <= 12; i++) { const r = i > 9 ? 6 : 5.4 - Math.abs(i - 4) * 0.12; g.tube(0, -2 + Math.round(i * 0.45), 3 + i, 3 + i, r, r, (a) => (i > 9 || i === 3 ? band : a % 7 < 2 ? 0x7a8098 : I[a % 3]), i > 6 ? 2.4 : 9); } }
  else { g.pair(6, 0, -4, 7, 8, 4, (_x, y, z) => { const q = Math.hypot(y - 4, z); return q > 4.3 ? -1 : q > 3 ? 0x5e3a28 : q < 1 ? GILT : 0xb07a4a; }).box(-5, 3, -6, 5, 11, -4, 0x7c4c2c); for (const x of [-4, 0, 4]) for (const y of [4, 8]) barrel(x, y + 1, 1.4, -5, 9, 0.08); g.box(-6, 2, 2, 6, 12, 3, (x, y, z) => (g.get(x, y, z) >= 0 ? g.get(x, y, z) : y === 12 || y === 2 || Math.abs(x) === 6 ? band : -1)); }
  return { gait: 'engine', parts: { body: { at: [0, 0, 0], carve: g } } };
}
