import type { Carve } from '../../engine/carve';
import { GLOW } from '../../engine/voxel';
import type { Look } from '../heroes';
import { hang, lantern, part, tuft } from './gear';

const RUST = 0xa9692a;
const CREAM = 0xf6ead0;
const SAND = 0xd2bd98;
const LEATHER = 0x7c4a30;
const TAN = 0x9c6540;
const BARK = 0x4e2d24;
const VOID = 0x14121f;
const EMBER = 0xffc24a + GLOW;

/** The metals and cloths of one rarity. */
interface Suit {
  steel: number;
  light: number;
  deep: number;
  navy: number;
  trim: number;
  gold: number;
  rust: number;
  cape: number;
  fold: number;
  tip: number;
  fur: number;
  gem: number;
}
/** What Bram wears before finding anything. */
const PLAIN: Suit = {
  steel: 0x3b8a9c, light: 0x86c9c8, deep: 0x26647c, navy: 0x1b3a52, trim: 0xf0b04a, gold: 0xffd98a, rust: RUST,
  cape: 0xd9432f, fold: 0x9e2a30, tip: 0xf47a50, fur: 0xe8dcc4, gem: 0xffe9a0 + GLOW,
};
/** Common iron, Fine green, Rare blue and silver, Epic violet, Relic black and gold. */
const SUITS: Suit[] = [
  { ...PLAIN, steel: 0x8391a0, light: 0xc3ced8, deep: 0x5b6878, navy: 0x343d4d, trim: 0xb98a5a, gold: 0xdcb98a, rust: 0x7c5636, cape: 0xa8563e, fold: 0x74382e, tip: 0xc97a58, fur: 0xb8a68c, gem: 0xf0f4f8 },
  { ...PLAIN, steel: 0x3f9560, light: 0x92d49a, deep: 0x286848, navy: 0x1b4236, cape: 0xe0a035, fold: 0xa8692a, tip: 0xffcf70, fur: 0xd8c49a, gem: 0x6fe87a + GLOW },
  { ...PLAIN, steel: 0x3a6cc4, light: 0x8fbcf2, deep: 0x284888, navy: 0x1c2f5c, trim: 0xd5e0ea, gold: 0xffffff, rust: 0x8c9db4, cape: 0xb4c4e6, fold: 0x7388bd, tip: 0xe6eeff, fur: 0xd3dcee, gem: 0x5cc0ff + GLOW },
  { ...PLAIN, steel: 0x6d4cb4, light: 0xb596ea, deep: 0x47307c, navy: 0x2c1e52, cape: 0x3d2a63, fold: 0x271a44, tip: 0xc98cff, fur: 0x5d5078, gem: 0xd58cff + GLOW },
  { ...PLAIN, steel: 0x3c3f56, light: 0x71769a, deep: 0x282a3e, navy: 0x191a2a, trim: 0xffbe48, gold: 0xffe6a0, rust: 0xb8752a, cape: 0xb3222f, fold: 0x74141f, tip: 0xff7a3a, fur: 0x2f2b40, gem: 0xff9a2a + GLOW },
];
const suit = (w?: { tier: number }) => (w ? SUITS[w.tier] : PLAIN);

/** Bram: a walking suit of armour. Heights and widths are in fine voxels. */
export function warden(look: Look) {
  const s = suit(look.armor);
  const h = suit(look.helm);
  const cut = look.armor?.cut;
  const tier = look.armor?.tier ?? 0;
  return {
    body: part('w-body', [0, 10 / 3, 0], (c) => {
      if (cut === 'Coat') coat(c, s);
      else {
        // Mail skirt under split plates.
        for (let y = -1; y <= 1; y++) c.slab(y, 6, -4, 4, 2, y % 2 ? s.navy : s.deep);
        c.pair(3, -2, 4, 6, 1, 5, s.steel).pair(3, -2, 5, 6, -2, 5, s.trim).pair(6, -2, -3, 7, 1, 3, s.steel).pair(7, -2, -3, 7, -2, 3, s.trim);
        if (cut === 'Vest') vest(c, s);
        else if (cut === 'Plate') plate(c, s);
        else {
          breast(c, s);
          tabard(c, s);
          if (cut === 'Mantle') fur(c, s);
        }
      }
      // Pouch on one hip, a lantern or the worn charm on the other.
      c.box(-9, 0, 1, -7, 3, 3, LEATHER).box(-9, 3, 1, -8, 3, 3, BARK).set(-9, 2, 2, s.trim);
      return charm(c, look);
    }),
    head: part('w-head', [0, 10, 0], (c) => {
      const kind = look.helm?.cut;
      return kind === 'Cap' ? kettle(c, h) : kind === 'Hood' ? hood(c, h) : kind === 'Circlet' ? crown(c, h) : kind === 'Visor' ? visor(c, h) : plume(helm(c, h), h);
    }),
    arm: part('w-arm', [6.2, 9, 0], (c) => {
      c.box(-1, -4, -1, 2, 0, 2, cut === 'Vest' ? CREAM : cut === 'Coat' ? s.deep : s.navy);
      if (cut === 'Coat') c.box(-2, -4, -2, 3, 0, 3, s.deep).box(-3, -6, -3, 3, -5, 3, s.cape).box(-3, -4, -3, 3, -4, 3, s.trim).box(0, -5, 4, 0, -5, 4, s.gold);
      // Gauntlet with a cuff.
      c.box(-2, -8, -2, 2, cut === 'Coat' ? -7 : -5, 2, LEATHER).box(-2, -8, 2, 2, -7, 2, BARK);
      if (cut !== 'Coat') c.box(-2, -4, -2, 2, -4, 2, s.trim).box(-1, -5, 2, 1, -5, 2, s.steel);
      if (cut === 'Vest') {
        // Just a leather cap with a metal lip.
        c.slab(0, 3, -3, 3, 1, s.trim).slab(1, 3, -3, 3, 1, TAN).slab(2, 2, -2, 2, 0, LEATHER);
      } else if (cut === 'Coat') {
        // Epaulettes with a fringe.
        c.slab(1, 4, -3, 3, 2, s.trim).slab(2, 3, -2, 2, 1, s.steel);
        for (let i = -3; i <= 3; i += 2) c.box(4, -1, i, 4, 0, i, s.gold).box(-4, -1, i, -4, 0, i, s.gold);
      } else {
        const big = cut === 'Plate' ? 1 : 0;
        c.slab(-1, 4 + big, -4 - big, 4 + big, 2, s.rust).slab(0, 4 + big, -4 - big, 4 + big, 2, s.trim).slab(1, 4 + big, -4 - big, 4 + big, 2, s.steel);
        c.slab(2, 4, -4, 4, 3 - big, s.steel).slab(3, 3, -3, 3, 2 - big, s.light).slab(4, 1, -1, 1, 0, s.trim);
        for (const [x, z] of [[0, 4 + big], [0, -4 - big], [4 + big, 0], [-4 - big, 0]]) c.set(x, 1, z, s.gold);
        if (big) {
          // A second lip and a horn.
          c.slab(3, 4, -4, 4, 2, s.trim).slab(4, 3, -3, 3, 1, s.steel).slab(5, 2, -2, 2, 1, s.light).box(0, 6, 0, 0, 8, 0, s.gold).box(-1, 6, -1, 1, 6, 1, s.trim);
        }
        if (cut === 'Mantle') {
          c.slab(3, 4, -4, 4, 2, s.fur).slab(4, 4, -4, 4, 2, s.fur).slab(5, 2, -3, 3, 1, s.fur);
          tuft(c, s.fur);
        }
      }
      // From Epic up, a rune burns on each shoulder.
      if (tier >= 3 && cut !== 'Mantle') c.stamp(cut === 'Vest' ? 1 : 2, ['g.g', '.g.'], { g: s.gem });
      return c;
    }),
    legs: [1, -1].map((d) =>
      part('w-leg', [2.4 * d, 10 / 3, 0], (c) => {
        const boot = cut === 'Coat' ? BARK : LEATHER;
        return c
          .box(-1, -3, -1, 1, 0, 1, s.navy)
          .box(-2, -3, -2, 2, -2, 2, cut === 'Vest' ? TAN : s.steel)
          .box(-2, -5, -2, 2, -4, 3, boot)
          .box(-2, -5, 4, 2, -5, 4, cut === 'Plate' ? s.light : boot)
          .box(-2, -5, -2, 2, -5, 3, BARK)
          .box(-1, -2, 3, 1, -1, 3, s.trim);
      }),
    ),
    cloth: [
      {
        lift: 0.75,
        parts: [
          part('w-cape-top', [0, 9.6, -3.2], (c) => {
            c.box(-6, -7, -1, 6, 0, -1, s.cape).box(-6, 0, -1, 6, 0, 0, s.trim);
            for (const x of [-4, 0, 4]) c.box(x, -7, -1, x, -1, -1, s.fold);
            return c.pair(6, 0, -1, 6, 0, 0, s.gold);
          }),
          part('w-cape-low', [0, -14 / 3, 0], (c) => {
            c.box(-7, -6, -1, 7, -1, -1, s.cape);
            for (const x of [-4, 0, 4]) c.box(x, -6, -1, x, -1, -1, s.fold);
            if (cut === 'Mantle') {
              c.box(-7, -7, -2, 7, -5, -1, s.fur);
              tuft(c, s.fur);
            } else {
              c.box(-7, -5, -1, 7, -5, -1, s.trim).box(-7, -6, -1, 7, -6, -1, s.fold);
              // A torn hem, unless the cape is worth looking after.
              if (tier < 2) for (const x of [-6, -3, 1, 2, 6]) c.set(x, -6, -1, -1);
            }
            return c.stamp(-1, ['.b.', 'bgb', 'bbb'], { b: s.trim, g: tier >= 3 ? s.gem : s.gold }, -1);
          }),
        ],
      },
    ],
  };
}

// ------------------------------------------------------------------ armour

function belt(c: Carve) {
  c.slab(2, 6, -4, 4, 2, LEATHER).slab(3, 6, -4, 4, 2, LEATHER);
}
function buckle(c: Carve, s: Suit, z: number) {
  c.box(-1, 1, z, 1, 4, z, s.trim).set(0, 2, z, BARK).set(0, 3, z, BARK);
}
/** Breastplate, widest at the chest. */
function breast(c: Carve, s: Suit) {
  belt(c);
  c.slab(4, 6, -4, 4, 2, s.deep);
  for (let y = 5; y <= 8; y++) c.slab(y, 7, -4, 5, 2, s.steel);
  c.slab(9, 6, -4, 4, 2, s.steel).slab(10, 5, -3, 4, 2, s.trim);
  c.pair(3, 8, 5, 5, 8, 5, s.light).pair(5, 5, 5, 5, 7, 5, s.deep);
}
/** A cloth front with a sun on it. */
function tabard(c: Carve, s: Suit) {
  c.box(-2, -3, 5, 2, 9, 6, CREAM).box(-2, -3, 6, 2, -3, 6, s.cape).box(-2, -2, 6, 2, -2, 6, s.trim);
  c.stamp(8, ['b.g.b', '.ggg.', 'ggwgg', '.ggg.', 'b.g.b'], { b: SAND, g: s.trim, w: s.gem });
  c.box(-2, 2, 6, 2, 3, 6, LEATHER);
  buckle(c, s, 7);
}
function vest(c: Carve, s: Suit) {
  belt(c);
  // Quilted leather, laced down the front, with a bandolier of flasks.
  for (let y = 4; y <= 9; y++) c.slab(y, 6, -4, 5, 2, TAN);
  c.paint((x, y, _z, k) => (k === TAN && (x + y + 40) % 4 === 0 ? LEATHER : k === TAN && (x - y + 40) % 4 === 0 ? LEATHER : null));
  c.slab(10, 5, -3, 4, 2, s.trim).slab(4, 6, -4, 5, 2, BARK);
  for (let i = 0; i <= 10; i++) {
    const y = 9 - Math.round(i * 0.5);
    c.box(-5 + i, y - 1, 6, -5 + i, y, 6, BARK).set(-5 + i, y, 6, i % 3 === 1 ? s.gold : LEATHER);
  }
  for (const [x, y] of [[-3, 8], [0, 6], [3, 5]]) c.box(x, y - 1, 7, x + 1, y, 7, s.gem).box(x, y + 1, 7, x + 1, y + 1, 7, s.trim);
  buckle(c, s, 5);
  // A sash of cape cloth over one thigh.
  c.box(-5, -3, 6, -3, 3, 6, s.cape).box(-4, -3, 6, -4, 3, 6, s.fold).box(-5, -3, 6, -3, -3, 6, s.trim);
}
function plate(c: Carve, s: Suit) {
  // Banded waist, a keeled chest, and a stone set in the middle.
  c.slab(2, 6, -4, 5, 2, s.trim).slab(3, 6, -4, 5, 2, s.deep).slab(4, 7, -4, 5, 2, s.steel).slab(5, 7, -4, 5, 2, s.deep);
  for (let y = 6; y <= 9; y++) c.slab(y, 8, -5, 6, 3, s.steel);
  c.slab(10, 7, -4, 5, 3, s.trim);
  c.stamp(9, ['lllll.t.lllll', 'l....ttt....l', 'd...ttgtt...d', 'd...tgggt...d'], { l: s.light, t: s.trim, g: s.gem, d: s.deep });
  c.box(-1, 6, 7, 1, 7, 7, s.trim).box(0, 6, 8, 0, 7, 8, s.gem);
  c.stamp(5, ['r.r.t.r.r', '.........', 'r.r...r.r'], { r: s.gold, t: s.trim });
  // Overlapping plates instead of a tabard.
  c.box(-2, 0, 5, 2, 1, 6, s.steel).box(-2, 0, 6, 2, 0, 6, s.trim).box(-2, -2, 5, 2, -1, 6, s.steel).box(-2, -2, 6, 2, -2, 6, s.trim).box(-1, -3, 5, 1, -3, 6, s.gold);
}
function fur(c: Carve, s: Suit) {
  // A heavy collar, clasped with a stone and two chains.
  for (let y = 8; y <= 11; y++) c.slab(y, y === 8 || y === 11 ? 8 : 9, -7, y === 11 ? 6 : 7, 3, s.fur);
  tuft(c, s.fur);
  c.box(-2, 8, 8, 2, 10, 8, s.trim).box(-1, 8, 9, 1, 10, 9, s.gem).pair(3, 7, 8, 3, 9, 8, s.gold).pair(4, 7, 8, 4, 7, 8, s.trim);
}
function coat(c: Carve, s: Suit) {
  // Long skirts, open at the front to show the lining.
  for (let y = -4; y <= 3; y++) {
    c.slab(y, y < 0 ? 7 : 6, y < 0 ? -5 : -4, y < 0 ? 5 : 4, 2, s.deep);
    const gap = y < -2 ? 2 : y < 1 ? 1 : 0;
    if (y < 2) c.box(-gap, y, 3, gap, y, 6, -1).pair(gap + 1, y, 4, gap + 1, y, 5, s.trim);
  }
  c.paint((_x, y, z, k) => (y === -4 && k === s.deep ? s.trim : y === -3 && k === s.deep ? s.navy : y < 2 && z < -3 && _x === 0 ? s.navy : null));
  for (let y = 4; y <= 9; y++) c.slab(y, y < 8 ? 6 : 7, -4, 5, 2, s.deep);
  c.slab(2, 7, -5, 5, 2, LEATHER).slab(3, 7, -5, 5, 2, BARK);
  buckle(c, s, 6);
  // Lapels in the cape's colour and two rows of buttons.
  c.stamp(9, ['tccc.v.ccct', '.tcccvccct.', '..tccvcct..', '...tcvct...', '....tvt....'], { t: s.trim, c: s.cape, v: CREAM });
  for (const y of [4, 5, 7]) c.pair(y === 7 ? 5 : 3, y, 6, y === 7 ? 5 : 3, y, 6, y === 5 ? s.deep : s.gem);
  // A stand-up collar behind the helm.
  c.slab(10, 7, -7, 3, 3, s.cape).box(-6, 11, -8, 6, 13, -8, s.cape).box(-6, 14, -8, 6, 14, -8, s.trim).pair(7, 10, -7, 8, 12, -2, s.cape).pair(7, 13, -7, 8, 13, -2, s.trim);
}

/** The worn charm, or the plain lantern he always carries. */
const charm = (c: Carve, look: Look): Carve => (look.charm ? hang(c, look.charm, suit(look.charm), [8, 0, 3]) : lantern(c, { ...PLAIN, gem: EMBER }, [8, 0, 3]));

// ------------------------------------------------------------------- helms

/** The dark slot with two lights in it that every helm shares. */
function face(c: Carve, s: Suit) {
  c.stamp(8, [
    'nnnnnnnnnnn',
    'nvEEvvvEEvn',
    'nvEEvvvEEvn',
    'nvEEvvvEEvn',
    'nvvvvnvvvvn',
    '...nnnnn...',
    '...vnvnv...',
    '...vnvnv...',
  ], { n: s.navy, v: VOID, E: EMBER });
}
function discs(c: Carve, s: Suit) {
  c.pair(8, 3, -2, 8, 7, 2, s.trim);
  for (const y of [3, 7]) for (const z of [-2, 2]) c.pair(8, y, z, 8, y, z, -1);
  c.pair(9, 4, -1, 9, 6, 1, s.rust).pair(9, 5, 0, 9, 5, 0, s.gold);
}
/** A square helm with stepped corners, cheek plates and a riveted brow band. */
function helm(c: Carve, s: Suit): Carve {
  c.slab(0, 5, -5, 5, 2, s.navy).slab(1, 6, -6, 6, 2, s.deep);
  for (let y = 2; y <= 11; y++) c.slab(y, 7, -7, 7, 2, s.steel);
  c.slab(12, 6, -6, 6, 1, s.steel).slab(13, 4, -5, 4, 1, s.light);
  c.pair(4, 1, 7, 6, 3, 7, s.light).pair(7, 1, 1, 8, 3, 6, s.light).pair(4, 4, 7, 6, 4, 7, s.trim).pair(8, 4, 3, 8, 4, 6, s.trim);
  c.paint((_x, y, _z, k) => (k !== s.steel ? null : y === 9 ? s.rust : y === 10 ? s.trim : null));
  c.pair(3, 10, 7, 3, 10, 7, s.gold).pair(7, 10, 2, 7, 10, 2, s.gold).pair(7, 10, -2, 7, 10, -2, s.gold);
  c.box(0, 2, -7, 0, 8, -7, s.deep).pair(7, 2, -4, 7, 8, -4, s.deep);
  face(c, s);
  discs(c, s);
  return c;
}
/** Crest rail and a tall stepped plume that falls behind. */
function plume(c: Carve, s: Suit, lift = 0): Carve {
  c.box(0, 9, 8, 0, 12, 8, s.trim).pair(1, 9, 8, 1, 10, 8, s.trim).set(0, 10, 8, 0xff6a4a + GLOW);
  c.box(0, 12, -6, 0, 14, 6, s.trim).box(-1, 13, -5, 1, 14, 5, s.rust);
  [16, 18, 19, 20, 20, 20, 19, 19, 18, 17, 16, 14, 11].forEach((top, i) => {
    const z = 5 - i;
    const t = top + (i < 10 ? lift : 0);
    c.box(-1, z < -5 ? top - 7 : 15, z, 1, t - 1, z, i % 3 === 2 ? s.fold : s.cape).box(0, t, z, 0, t, z, s.tip);
  });
  return c.box(-1, 2, -9, 1, 8, -8, s.cape).box(0, 1, -9, 0, 9, -9, s.fold);
}
function kettle(c: Carve, s: Suit): Carve {
  // Mail hood under a wide-brimmed iron hat.
  c.slab(0, 6, -6, 6, 2, s.navy);
  for (let y = 1; y <= 9; y++) c.slab(y, 7, -7, 7, 2, s.navy);
  c.paint((x, y, z, k) => (k === s.navy && (x + y + z + 60) % 2 === 0 ? s.deep : null));
  face(c, s);
  c.slab(9, 10, -10, 10, 6, s.deep).slab(10, 11, -11, 11, 6, s.trim).slab(10, 10, -10, 10, 6, s.steel);
  for (let y = 11; y <= 13; y++) c.slab(y, 7, -7, 7, 3, y === 11 ? s.rust : s.steel);
  c.slab(14, 6, -6, 6, 3, s.light).slab(15, 4, -4, 4, 2, s.light).box(0, 12, -7, 0, 16, 7, s.trim).box(-1, 11, 8, 1, 13, 8, s.trim).set(0, 12, 8, s.gem);
  for (const z of [-4, 0, 4]) c.pair(8, 11, z, 8, 11, z, s.gold);
  // One long feather swept back from the band.
  for (let i = 0; i <= 11; i++) {
    const y = 11 + Math.round(Math.sin((i / 11) * 2.2) * 6);
    c.box(8, y, 4 - i, 9, y + (i < 9 ? 2 : 1), 4 - i, i % 3 === 2 ? s.fold : s.cape).set(8, y + 2, 4 - i, s.tip);
  }
  return c.box(8, 10, 4, 9, 12, 6, s.gem);
}
function hood(c: Carve, s: Suit): Carve {
  // A plain mask deep inside a pointed hood.
  c.slab(0, 5, -5, 5, 2, s.navy);
  for (let y = 1; y <= 9; y++) c.slab(y, 6, -6, 6, 1, s.steel);
  face(c, s);
  for (let y = 0; y <= 11; y++) {
    c.pair(7, y, -6, 8, y, y < 2 ? 4 : 7, s.cape).box(-7, y, -7, 7, y, -7, s.cape).box(-6, y, -8, 6, y, -8, s.cape).box(-4, y, -9, 4, y, -9, s.cape);
  }
  // The crown narrows to a point that droops behind.
  c.slab(10, 8, -8, 8, 3, s.cape).slab(11, 8, -8, 8, 4, s.cape).slab(12, 6, -8, 7, 3, s.cape).slab(13, 5, -8, 5, 3, s.cape).slab(14, 4, -9, 3, 2, s.cape).slab(15, 3, -10, 0, 2, s.cape);
  c.slab(16, 2, -11, -4, 1, s.cape).slab(15, 2, -12, -9, 1, s.cape).slab(14, 1, -13, -9, 0, s.cape).slab(13, 1, -13, -10, 0, s.fold);
  // Folds, then a stitched hem around the face with a stone at the brow.
  c.paint((x, y, z, k) => (k === s.cape && z < 5 && (y + Math.abs(x) + 30) % 5 === 0 ? s.fold : null));
  c.pair(7, 1, 8, 8, 9, 8, s.trim).box(-8, 10, 8, 8, 10, 9, s.trim).box(-6, 11, 8, 6, 11, 8, s.trim);
  for (const x of [2, 4, 6]) c.pair(x, 10, 9, x, 10, 9, s.gold);
  c.box(-1, 10, 10, 1, 12, 10, s.trim).box(0, 10, 11, 0, 11, 11, s.gem).pair(6, -1, 4, 8, 0, 7, s.fold);
  return c.box(-1, 12, -13, 1, 12, -11, s.trim).box(0, 10, -12, 0, 11, -12, s.gem);
}
function crown(c: Carve, s: Suit): Carve {
  helm(c, s);
  // A ring of points, tallest over the brow, each with a stone.
  c.slab(11, 8, -8, 8, 3, s.trim).slab(12, 8, -8, 8, 3, s.gold);
  for (const y of [11, 12]) for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) c.set(x, y, z, y === 12 ? s.steel : s.trim);
  c.slab(13, 6, -6, 6, 2, s.steel).slab(14, 4, -4, 4, 1, s.light);
  for (const [x, z] of [[4, 8], [8, 4], [8, 0], [8, -4], [4, -8]] as const)
    for (const m of [x, -x]) {
      c.box(m, 13, z, m, 15, z, s.gold).set(m, 16, z, s.gem);
      if (Math.abs(x) === 8) c.box(m, 13, z - 1, m, 14, z + 1, s.gold);
      else c.box(m - 1, 13, z, m + 1, 14, z, s.gold);
    }
  c.box(-1, 13, 8, 1, 16, 8, s.trim).box(0, 17, 8, 0, 18, 8, s.gold).box(-1, 11, 9, 1, 14, 9, s.trim).box(0, 11, 10, 0, 14, 10, s.gem).box(-1, 12, 10, 1, 13, 10, s.gem);
  return c.box(-1, 13, -8, 1, 14, -8, s.gold).box(0, 15, -8, 0, 16, -8, s.gold).pair(4, 12, 9, 4, 12, 9, s.gem);
}
function visor(c: Carve, s: Suit): Carve {
  helm(c, s);
  // A pointed muzzle with breathing holes, hinged at the ears.
  for (let y = 0; y <= 4; y++) {
    const out = [8, 10, 11, 10, 8][y];
    for (let z = 7; z <= out; z++) {
      const half = Math.max(0, 6 - (z - 7) * 1.5) | 0;
      c.box(-half, y, z, half, y, z, y === 4 ? s.trim : s.light);
    }
  }
  // Upright slits, cut into whatever is frontmost.
  for (const x of [2, 4])
    for (const m of [x, -x])
      for (const y of [1, 2]) {
        let z = 12;
        while (z > 6 && c.get(m, y, z) < 0) z--;
        c.set(m, y, z, VOID);
      }
  c.box(0, 1, 11, 0, 3, 11, s.trim).pair(6, 4, 5, 7, 5, 7, s.trim);
  // Metal wings above the ears.
  for (let i = 0; i < 3; i++) for (let k = 0; k <= 6 - i; k++) c.pair(9, 6 + i * 2 + Math.round(k * 0.8), 1 - k - i, 10, 7 + i * 2 + Math.round(k * 0.8), 1 - k - i, i === 1 ? s.light : i ? s.trim : s.gold);
  c.pair(9, 4, -1, 10, 6, 1, s.gem);
  return plume(c, s, 2);
}
