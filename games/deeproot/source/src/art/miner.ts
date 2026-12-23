import { Carve } from '../engine/carve';
import { GLOW } from '../engine/voxel';
import { COAT, DYES, footwear, handwear, headwear, LEAF, NIGHT, overcoat, sleeve } from './wardrobe';
import { assemble, part, type Held, type Part, type Rig } from '../engine/rig';

const SKIN = 0xf6c8a0, SKIN_DIM = 0xdea27c, BLUSH = 0xf09a82, SOOT = 0xc08a70;
const HAIR = 0x9a4526, HAIR_LIT = 0xc8683a, HAIR_DIM = 0x6b2c1c;
const INK = 0x1f1a30, IRIS = 0x46b765;
const YEL = 0xf6b82e, YEL_LIT = 0xffdc6a, YEL_DIM = 0xcc8420, YEL_DEEP = 0x96581c;
const ORG = 0xe0682a, ORG_LIT = 0xf59450, ORG_DIM = 0xb0461e, ORG_DEEP = 0x7c2e1c;
const LINEN = 0xfff0d4, SHADE = 0xdcc09a;
const TEAL = 0x2f9c96, TEAL_LIT = 0x74d4c4, TEAL_DIM = 0x1c6468;
const HIDE = 0x8a5230, HIDE_LIT = 0xb87a48, BARK = 0x4e2d24;
const NAVY = 0x34466e, NAVY_DIM = 0x232f50;
const GOLD = 0xf0b04a, PALE = 0xffe09a, IRON = 0x565b6c, STEEL = 0xa9b8c8, SLATE = 0x74859a;
const LAMP = 0xffe9a0 + GLOW, BEAM = 0xfff8dc + GLOW;

/** Mail over the shirt, by how good it is: base, lit, dim and trim. */
export type Suit = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
/** Everything about how the miner looks, apart from what they hold. */
export interface Look {
  suit: Suit;
  hat?: string;
  hand?: string;
  feet?: string;
  /** Which dye is in the cloth, and which in the scarf. */
  dye?: number;
  scarf?: number;
}
export const lookKey = (l: Look) => [l.suit, l.hat, l.hand, l.feet, l.dye, l.scarf].map((v) => v || 0).join('.');
const MAIL: Record<Suit, [number, number, number, number]> = {
  0: [0, 0, 0, 0],
  1: [0xd07a42, 0xf6a868, 0x8c4628, 0x5c8a80],
  2: [0x98a4b8, 0xdce4ee, 0x5e6a80, 0xd9432f],
  3: [0xf0b43a, 0xffe48c, 0xae6e1e, 0xfff4d0],
  4: [0x9a5cd6, 0xd8a0ff, 0x5c3496, 0xff8af0 + GLOW],
  5: [0, 0, 0, 0],
  6: [0, 0, 0, 0],
  7: [0, 0, 0, 0],
  8: [0x4a62b8, 0x9cc4ff, 0x26326c, 0xe8f8ff + GLOW],
};
const SEWN = [COAT, LEAF, NIGHT];
const cloth = (l: Look) => (l.dye ? DYES[l.dye] : SEWN[l.suit - 5]);

function lantern(c: Carve, [x, y, z]: [number, number, number]) {
  c.box(x, y - 2, z - 1, x + 2, y + 2, z + 1, 0xffb84a + GLOW).box(x, y + 2, z - 1, x + 2, y + 2, z + 1, GOLD).box(x, y - 2, z - 1, x + 2, y - 2, z + 1, GOLD).set(x + 1, y + 3, z, BARK);
  for (const a of [0, 2]) for (const b of [-1, 1]) c.box(x + a, y - 1, z + b, x + a, y + 1, z + b, BARK);
}

/** Breastplate, shoulder guards and knee caps over the overalls. */
function mail(c: Carve, suit: Suit) {
  if (!suit || (suit > 4 && suit < 8)) return;
  const [B, L, D, T] = MAIL[suit];
  for (let y = 3; y <= 8; y++) for (let x = -5; x <= 5; x++) c.set(x, y, 6, y === 3 ? D : x === 0 ? L : (x + y) % 3 === 0 && suit === 1 ? D : B);
  c.box(-3, 5, 7, 3, 8, 7, B).box(-3, 8, 7, 3, 8, 7, L).box(-1, 5, 7, 1, 7, 7, D).box(0, 5, 8, 0, 7, 8, T).set(-1, 6, 8, T).set(1, 6, 8, T);
  c.pair(6, 5, -3, 6, 8, 3, B).pair(6, 8, -3, 6, 8, 3, L);
  // Plates over the hips.
  c.pair(3, -2, 6, 6, 1, 6, B).pair(3, 1, 6, 6, 1, 6, L).pair(6, -2, -2, 7, 0, 5, D);
  if (suit > 2) c.pair(4, 9, 5, 6, 9, 6, T);
}

function body(c: Carve, look: Look) {
  const { suit } = look;
  // Seat of the overalls, with side seams and hip pockets.
  for (let y = -2; y <= 1; y++) c.slab(y, 6, -4, 4, 2, y === -2 ? ORG_DIM : ORG);
  c.box(0, -2, 4, 0, 1, 4, ORG_DEEP).pair(3, -1, 5, 5, 1, 5, ORG).pair(3, 1, 5, 5, 1, 5, ORG_LIT).pair(3, -2, 5, 5, -2, 5, ORG_DEEP);
  c.pair(2, -1, -5, 4, 0, -5, ORG_DIM).pair(2, 1, -5, 4, 1, -5, ORG_LIT);
  c.slab(2, 6, -5, 5, 2, BARK).slab(3, 6, -5, 5, 2, HIDE);
  c.box(-1, 1, 6, 1, 4, 6, GOLD).box(0, 2, 6, 0, 3, 6, BARK).set(-1, 4, 6, PALE);
  // Shirt, then the bib over it.
  for (let y = 4; y <= 9; y++) c.slab(y, 5, -4, 4, 1, LINEN);
  c.paint((x, y, z, k) => (k === LINEN && y > 3 && (y === 4 || (x * 3 + y * 5 + z * 7 + 90) % 11 === 0) ? SHADE : null));
  c.pair(5, 4, -3, 6, 5, 3, ORG).pair(5, 6, -2, 5, 6, 2, ORG_DIM);
  c.box(-4, 4, 5, 4, 8, 5, ORG).box(-4, 8, 5, 4, 8, 5, ORG_LIT).pair(4, 4, 5, 4, 7, 5, ORG_DIM);
  // Bib pocket with a flap, a pencil and a folded rule.
  c.box(-2, 4, 6, 2, 6, 6, ORG_LIT).box(-2, 6, 6, 2, 6, 6, ORG_DIM).set(0, 5, 6, GOLD).box(2, 7, 6, 2, 8, 6, PALE).set(2, 9, 6, 0xd9432f);
  c.pair(4, 8, 6, 4, 9, 6, GOLD);
  // Back panel and crossed straps.
  c.box(-4, 4, -5, 4, 6, -5, ORG);
  for (let i = 0; i < 4; i++) c.pair(4 - i, 6 + i, -5, 4 - i + 1, 6 + i, -5, ORG_DIM);
  // Knapsack with a bedroll across the top and the day's finds sticking out.
  c.box(-4, 1, -9, 4, 8, -6, HIDE).box(-4, 1, -9, 4, 1, -6, BARK).box(-4, 6, -10, 4, 8, -6, HIDE_LIT).box(-4, 5, -10, 4, 5, -10, BARK);
  c.pair(2, 3, -10, 2, 8, -10, BARK).pair(2, 4, -11, 2, 4, -11, GOLD).box(-1, 1, -10, 1, 3, -10, HIDE_LIT).set(0, 3, -10, GOLD);
  c.pair(4, 1, -9, 4, 8, -9, -1).pair(5, 2, -8, 5, 5, -7, HIDE_LIT).pair(5, 5, -8, 5, 5, -7, BARK);
  for (let y = 9; y <= 11; y++) c.box(-6, y, y === 10 ? -10 : -9, 6, y, y === 10 ? -6 : -7, y === 11 ? TEAL_LIT : y === 10 ? TEAL : TEAL_DIM);
  c.pair(3, 9, -10, 3, 11, -6, BARK).pair(6, 10, -8, 6, 10, -8, LINEN);
  // Belt: tool pouch to the right, a lit lantern to the left.
  c.box(-8, -1, 0, -6, 2, 4, HIDE).box(-8, 2, 0, -6, 2, 4, BARK).box(-9, 1, 1, -9, 1, 3, BARK).set(-9, 0, 2, GOLD).box(-7, 3, 1, -7, 5, 1, STEEL).box(-7, 3, 3, -7, 4, 3, 0xd9432f);
  lantern(c, [7, -1, 2]);
  mail(c, suit);
  if (look.dye && (suit < 5 || suit > 7)) {
    const [B, L, D, K] = DYES[look.dye];
    c.paint((_x, _y, _z, k) => (k === ORG ? B : k === ORG_LIT ? L : k === ORG_DIM ? D : k === ORG_DEEP ? K : null));
  }
  if (suit > 4 && suit < 8) overcoat(c, suit as 5 | 6 | 7, cloth(look));
  // Neckerchief: a roll, a point down the chest, and a knot at the back.
  c.slab(9, 6, -5, 5, 2, TEAL_DIM).slab(10, 6, -5, 6, 2, TEAL);
  c.stamp(9, ['.ttTtttt.', '...dtd...'], { t: TEAL, T: TEAL_LIT, d: TEAL_DIM }, 1, 0);
  c.paint((x, y, _z, k) => (k === TEAL && y === 10 && (x + 30) % 4 === 0 ? TEAL_LIT : null));
  return scarf(c, look);
}

function scarf(c: Carve, look: Look) {
  if (!look.scarf) return c;
  const [B, L, D] = DYES[look.scarf];
  return c.paint((_x, _y, _z, k) => (k === TEAL ? B : k === TEAL_LIT ? L : k === TEAL_DIM ? D : null));
}

function head(c: Carve, look: Look) {
  const { suit, hat } = look;
  const cap = hat === 'lamp';
  c.slab(0, 5, -5, 5, 2, SKIN_DIM);
  for (let y = 1; y <= 8; y++) c.slab(y, 6, -6, 6, 1, SKIN);
  // Hair: shaggy behind, sideburns before the ears.
  for (let y = 0; y <= 9; y++) c.slab(y, 7, -7, y < 3 ? -1 : 1, 2, HAIR);
  c.pair(7, 4, 2, 7, 9, 4, HAIR).pair(7, 3, 2, 7, 3, 3, HAIR_DIM).pair(6, 6, 5, 7, 9, 6, HAIR);
  for (let x = -6; x <= 6; x++) c.box(x, -1 - ((x + 60) % 3 === 0 ? 1 : 0), -8, x, 8, -7, HAIR);
  c.paint((x, y, z, k) => (k !== HAIR ? null : (x * 5 + z * 3 + (y >> 2) + 90) % 7 === 0 ? HAIR_LIT : (x * 3 + z * 2 + 90) % 5 === 0 ? HAIR_DIM : null));
  // Ears stick out below the brim.
  c.pair(7, 2, -1, 8, 5, 1, SKIN).pair(8, 3, 0, 8, 4, 0, BLUSH);
  c.stamp(6, [
    'bbb.....bbb',
    '.KK.....KK.',
    '.WK.....WK.',
    '.KG.....KG.',
    'pGG.....GGp',
    's...mmm....',
  ], { b: HAIR_DIM, K: INK, W: 0xffffff, G: IRIS, p: BLUSH, m: 0xa5493c, s: SOOT });
  c.box(0, 3, 7, 0, 3, 7, SKIN_DIM).set(4, 1, 6, SOOT).set(3, 1, 6, SOOT);
  c.stamp(8, ['hlhhhlhhhlh', 'hh.hh.lh.hd', 'd...h......'], { h: HAIR, l: HAIR_LIT, d: HAIR_DIM }, 1, 1);

  if (hat && !cap) return headwear(c, hat);
  // Hard hat: a rolled brim, a stepped shell and three ribs.
  c.slab(9, 8, -8, 8, 3, YEL_DEEP).slab(10, 9, -9, 9, 4, YEL_DIM);
  c.box(-5, 10, 10, 5, 10, 10, YEL_DIM).box(-3, 10, 11, 3, 10, 11, YEL);
  for (const [y, h, k] of [[11, 8, 3], [12, 8, 3], [13, 8, 3], [14, 8, 4], [15, 7, 3], [16, 6, 4]]) c.slab(y, h, -h, h, k, y === 11 ? YEL_DEEP : YEL);
  c.paint((x, y, z, k) => (k !== YEL || y < 12 ? null : y === 12 && Math.max(Math.abs(x), Math.abs(z)) === 8 ? YEL_DIM : null));
  // Centre rib runs front to back; two shorter ones beside it.
  for (const [z0, z1, y] of [[-9, 9, 12], [-9, 9, 13], [-9, 9, 14], [-8, 8, 15], [-8, 8, 16], [-6, 6, 17]]) c.box(-1, y, z0, 1, y, z1, YEL_LIT).set(0, y, z0, PALE).set(0, y, z1, PALE);
  c.pair(4, 16, -5, 4, 16, 5, YEL_DIM);
  // Scrapes from low ceilings.
  c.box(3, 16, 5, 5, 16, 5, YEL_DEEP).set(5, 15, 6, STEEL).box(-6, 15, -3, -6, 16, -1, YEL_DIM);
  // Headlamp: leather strap, riveted housing, glowing glass.
  for (let z = -9; z <= 9; z++) for (let x = -9; x <= 9; x++) if (Math.max(Math.abs(x), Math.abs(z)) === 9 && 18 - Math.abs(x) - Math.abs(z) >= 3) c.set(x, 13, z, BARK).set(x, 12, z, HIDE);
  c.box(-3, 11, 9, 3, 17, 10, IRON).box(-2, 12, 11, 2, 16, 11, GOLD).box(-3, 11, 9, -3, 11, 10, -1).box(3, 11, 9, 3, 11, 10, -1).box(-3, 17, 9, -3, 17, 10, -1).box(3, 17, 9, 3, 17, 10, -1);
  for (const x of [-2, 2]) for (const y of [12, 16]) c.set(x, y, 11, GOLD);
  c.box(-1, 13, 12, 1, 15, 12, LAMP).box(-2, 13, 11, 2, 15, 11, LAMP).box(-1, 12, 11, 1, 16, 11, LAMP).box(0, 14, 12, 0, 15, 12, BEAM).pair(3, 13, 11, 3, 15, 11, GOLD).box(-1, 17, 11, 1, 17, 11, GOLD).box(-1, 11, 11, 1, 11, 11, GOLD);
  if (cap) c.paint((x, y, z, k) => (z < 11 ? null : k === LAMP ? 0x74f0e0 + GLOW : k === BEAM ? 0xe0fffa + GLOW : null));
  if ((suit > 1 && suit < 5) || suit > 7) {
    // Better mail comes with a better hat: a crest and cheek guards.
    const [B, L, D, T] = MAIL[suit];
    c.box(-1, 18, -6, 1, 18, 6, L).box(0, 19, -4, 0, 19, 4, T).pair(8, 11, -4, 9, 14, 2, B).pair(9, 14, -4, 9, 14, 2, L).pair(9, 11, -4, 9, 11, 2, D);
  }
  // Battery at the back, strapped on.
  c.box(-2, 11, -11, 2, 14, -10, IRON).box(-2, 14, -11, 2, 14, -10, SLATE).set(1, 12, -12, 0x6fe87a + GLOW).set(-1, 12, -12, GOLD);
  return c;
}

export function minerRig(look: Look = { suit: 0 }, carry: Held = 'none', weapon?: Part): Rig {
  const { suit, hat, hand, feet, dye = 0, scarf: wrap = 0 } = look;
  const arm = (left: boolean) => part(`m-arm${left && hand === 'ring' ? 'L' : ''}${suit}.${suit > 4 ? dye : 0}.${hand || 0}`, [5, 9, 0], (c) => {
    const [B, L, D, T] = MAIL[suit];
    // Rolled sleeve, bare forearm, cuffed glove.
    c.box(-2, -3, -2, 2, 0, 2, LINEN).box(-1, 1, -1, 1, 1, 1, SHADE).box(-2, -1, -2, -2, 0, 2, SHADE).box(-1, -2, 2, 0, -1, 2, SHADE);
    c.box(-2, -4, -2, 3, -3, 2, SHADE).box(-2, -3, -2, 3, -3, 2, LINEN);
    c.box(-1, -6, -1, 2, -5, 2, SKIN).set(2, -5, 2, SKIN_DIM);
    if (suit > 4 && suit < 8) sleeve(c, suit, cloth(look));
    else if (suit) c.box(-3, -1, -3, 3, 1, 3, B).box(-2, 2, -2, 2, 2, 2, L).box(-3, -2, -3, 3, -2, 3, D).box(-1, 0, 4, 1, 0, 4, T).box(-2, -6, -2, 3, -4, 3, suit > 1 ? B : D);
    c.box(-2, -7, -2, 3, -7, 3, HIDE_LIT).box(-1, -10, -1, 2, -8, 2, HIDE).box(-1, -9, 3, 2, -8, 3, HIDE).box(-1, -10, 2, 2, -10, 2, BARK).set(0, -8, 3, HIDE_LIT).set(2, -8, 3, HIDE_LIT);
    return hand ? handwear(c, hand, left) : c;
  });
  return assemble({
    kind: 'biped', fill: 0.16, scale: 0.84, carry, weapon,
    body: part(`m-body${suit}.${dye}.${wrap}`, [0, 10 / 3, 0], (c) => body(c, look)),
    head: part(`m-head${hat && hat !== 'lamp' ? hat : suit + (hat || '')}`, [0, 10, 0], (c) => head(c, look)),
    lids: part('m-lids', [0, 0, -0.55], (c) => c.pair(3, 2, 7, 4, 5, 7, SKIN).pair(3, 3, 7, 4, 3, 7, INK)),
    arm: arm(true),
    armR: arm(false),
    legs: [1, -1].map((d) => part(`m-leg${feet || ''}`, [2.1 * d, 10 / 3, 0], (c) => {
      c.box(-2, -2, -2, 2, 0, 2, NAVY).box(-1, -1, 3, 1, 0, 3, ORG_LIT).box(-2, -2, -2, 2, -2, 2, NAVY_DIM).set(-1, -1, 3, ORG_DIM);
      if (feet) return footwear(c, feet);
      // Boots: turned cuff, laces, steel toe.
      c.box(-2, -5, -2, 2, -3, 2, 0x6b3c26).box(-2, -3, -2, 2, -3, 3, HIDE_LIT).box(-2, -5, 3, 2, -4, 5, 0x6b3c26).box(-2, -5, -2, 2, -5, 5, 0x33201c);
      return c.box(-1, -4, 5, 1, -4, 5, STEEL).box(-1, -4, 4, 1, -4, 4, SLATE).set(0, -3, 4, PALE).set(0, -4, 3, PALE);
    })),
    cloth: [{ lift: 0.7, rest: 0.25, wag: 0.3, parts: [part(`m-tail${wrap}`, [1.6, 6.8, -3.2], (c) => scarf(c.box(0, -1, 0, 2, 0, 0, TEAL).box(-3, -1, 0, -1, 0, 0, TEAL_DIM).box(-1, 0, 0, 0, 1, 0, TEAL_LIT), look))] }],
  });
}
