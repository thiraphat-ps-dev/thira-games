import type { Carve } from '../../engine/carve';
import { GLOW } from '../../engine/voxel';
import type { Look } from '../heroes';
import { hang, part } from './gear';

const SKIN = 0x9c6444;
const BLUSH = 0xc2604c;
const INK = 0x1f1a30;
const IRIS = 0x4fd0e8;
const HAIR = 0x35a896;
const HAIR_LIT = 0x66d8bc;
const HAIR_DIM = 0x1f7470;
const LINEN = 0xfff0d4;
const SHADE = 0xdcc09a;
const HIDE = 0x8a5434;
const BARK = 0x4c2f26;
const IRON = 0x6c7a8e;
const PALE = 0xe2eaf2;

/** The cloth and brass of one rarity. */
interface Rig {
  coat: number;
  light: number;
  deep: number;
  apron: number;
  seam: number;
  brass: number;
  gold: number;
  rust: number;
  scarf: number;
  fold: number;
  lens: number;
}
const PLAIN: Rig = {
  coat: 0xf0b02c, light: 0xffd662, deep: 0xb87018, apron: 0x34548c, seam: 0x22385f, brass: 0xe0a53c, gold: 0xffdf96, rust: 0x9a5f28,
  scarf: 0xd9432f, fold: 0x9e2a30, lens: 0x5ce0f4 + GLOW,
};
/** Common grey, Fine green, Rare blue and silver, Epic violet, Relic black and gold. */
const RIGS: Rig[] = [
  { coat: 0x8a8e98, light: 0xbcc2cc, deep: 0x5f6470, apron: 0x6e5644, seam: 0x46362c, brass: 0xb98a5a, gold: 0xdcb98a, rust: 0x7c5636, scarf: 0xa8563e, fold: 0x74382e, lens: 0xd8ecf4 },
  { ...PLAIN, coat: 0x3f9a5c, light: 0x8cd890, deep: 0x266845, apron: 0x6a4630, seam: 0x44291c, scarf: 0xe0a035, fold: 0xa8692a, lens: 0x9cff8a + GLOW },
  { ...PLAIN, coat: 0x3f74cc, light: 0x92c0f6, deep: 0x294c90, apron: 0xc4d4ee, seam: 0x8298c4, brass: 0xd5e0ea, gold: 0xffffff, rust: 0x8c9db4, scarf: 0x8fa8dc, fold: 0x5f78b4, lens: 0x6cc8ff + GLOW },
  { ...PLAIN, coat: 0x7048bc, light: 0xb490ee, deep: 0x492e84, apron: 0x2c1f4e, seam: 0x1c1338, scarf: 0xc65ab8, fold: 0x8c3a88, lens: 0xe08cff + GLOW },
  { ...PLAIN, coat: 0x3c3f56, light: 0x71769a, deep: 0x282a3e, apron: 0xb3222f, seam: 0x74141f, brass: 0xffbe48, gold: 0xffe6a0, rust: 0xb8752a, scarf: 0xffbe48, fold: 0xb8752a, lens: 0xff9a2a + GLOW },
];
const kit = (w?: { tier: number }) => (w ? RIGS[w.tier] : PLAIN);

/** Pim: a toymaker who keeps winding things up, key on the back included. */
export function cogwright(look: Look) {
  const s = kit(look.armor);
  const h = kit(look.helm);
  const cut = look.armor?.cut;
  return {
    body: part('c-body', [0, 10 / 3, 0], (c) => {
      if (cut === 'Vest') waistcoat(c, s);
      else if (cut === 'Plate') boiler(c, s);
      else if (cut === 'Coat') tails(c, s);
      else smock(c, s);
      // An oil can on one hip, a coil of spring or the worn charm on the other.
      c.box(-8, 0, 1, -6, 2, 3, IRON).box(-8, 0, 3, -6, 0, 3, 0x46526a).box(-7, 3, 2, -7, 4, 2, s.brass).set(-7, 5, 3, s.brass).set(-8, 2, 3, PALE);
      if (look.charm) {
        const m = kit(look.charm);
        hang(c, look.charm, { trim: m.brass, gold: m.gold, rust: m.rust, gem: m.lens }, [7, 0, 3]);
      } else for (let y = -2; y <= 2; y++) c.box(7, y, 2 + (y & 1), 8, y, 4 + (y & 1), y % 2 ? PALE : IRON);
      if (cut === 'Mantle') quilt(c, s);
      return c;
    }),
    head: part('c-head', [0, 10, 0], (c) => {
      skull(c);
      const kind = look.helm?.cut;
      return kind === 'Cap' ? newsboy(c, h) : kind === 'Hood' ? mouse(c, h) : kind === 'Circlet' ? cogs(c, h) : kind === 'Visor' ? lenses(c, h) : goggles(c, h);
    }),
    lids: part('c-lids', [0, 0, -0.55], (c) => c.pair(3, 2, 7, 4, 5, 7, SKIN).pair(3, 3, 7, 4, 3, 7, INK)),
    arm: part('c-arm', [5.3, 9, 0], (c) => {
      const sleeve = cut === 'Vest' ? LINEN : s.coat;
      c.box(-2, -3, -2, 2, 0, 2, sleeve).box(-1, 1, -1, 1, 1, 1, cut === 'Vest' ? LINEN : s.light).box(-2, -3, -2, 2, -3, 2, cut === 'Vest' ? SHADE : s.deep);
      // Work gloves a size too large, with a stitched back.
      c.box(-3, -8, -3, 3, -5, 3, HIDE).box(-3, -4, -3, 3, -4, 3, s.brass);
      for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) c.box(x, -8, z, x, -4, z, -1);
      c.box(-2, -8, -2, 2, -8, 2, BARK).stamp(-6, ['l.l.l'], { l: 0xb47a4c }).box(3, -6, -1, 3, -6, 1, 0xb47a4c);
      if (cut === 'Vest') c.box(-2, -1, -2, 2, -1, 2, s.scarf).box(3, -1, 0, 3, -1, 0, s.gold);
      if (cut === 'Plate') {
        // Pipe elbows, bolted on.
        c.slab(0, 4, -4, 4, 2, s.rust).slab(1, 4, -4, 4, 2, s.brass).slab(2, 3, -3, 3, 1, s.brass).slab(3, 2, -2, 2, 1, s.gold).box(-1, 4, -1, 1, 5, 1, IRON).box(-1, 6, -1, 1, 6, 1, s.brass);
        for (const [x, z] of [[4, 0], [0, 4], [0, -4]]) c.set(x, 1, z, PALE);
      }
      if (cut === 'Coat') {
        c.box(-3, -5, -2, 3, -4, 2, s.scarf).box(-2, -5, -3, 2, -4, 3, s.scarf).box(-2, 1, -3, 3, 1, 3, s.brass).box(-1, 2, -2, 2, 2, 2, s.gold);
        cog(c, 'x', 4, 0, 0, s.brass, s.rust);
      }
      if (cut === 'Mantle') for (let z = -3; z <= 3; z++) c.box(3, z % 2 ? -2 : -3, z, 3, 1, z, [s.scarf, s.light, s.apron][(z + 6) % 3]).box(-2, 1, z, 3, 1, z, s.coat);
      return c;
    }),
    legs: [1, -1].map((d) =>
      part('c-leg', [2.2 * d, 10 / 3, 0], (c) => {
        // Striped socks, stout boots with a brass toe.
        for (let y = -3; y <= 0; y++) c.box(-1, y, -1, 1, y, 1, y % 2 ? LINEN : s.scarf);
        c.box(-2, -5, -2, 2, -3, 2, HIDE).box(-2, -5, 3, 2, -4, 4, s.brass).box(-2, -5, -2, 2, -5, 4, BARK).box(-2, -3, -2, 2, -3, 2, s.rust);
        return cut === 'Plate' ? c.box(-2, -2, 2, 2, 0, 3, s.brass).box(-1, -1, 4, 1, -1, 4, s.gold) : c;
      }),
    ),
    cloth: [
      {
        // The key in Pim's back never stops turning.
        lift: 0,
        rest: 0,
        spin: 1.5,
        parts: [
          part('c-key', [0, 9, cut === 'Mantle' ? -4.4 : -3], (c) => {
            c.box(0, 0, -6, 0, 0, 0, s.rust).box(-1, -1, -1, 1, 1, 0, IRON);
            const rows = ['.ggg...ggg.', 'gg.gg.gg.gg', 'g...ggg...g', 'gg.gg.gg.gg', '.ggg...ggg.'];
            rows.forEach((r, i) => [...r].forEach((ch, x) => ch === 'g' && c.set(x - 5, 2 - i, -7, i === 0 ? s.gold : s.brass).set(x - 5, 2 - i, -6, s.rust)));
            return c.set(0, 0, -8, s.gold);
          }),
        ],
      },
      {
        lift: 0.7,
        rest: 0.16,
        parts: [
          part('c-tails', [0, 3.6, -2.9], (c) => {
            const k = cut === 'Vest' ? s.scarf : s.coat;
            for (const d of [-1, 1]) for (let x = 1; x <= 5; x++) c.box(d * x, x === 1 || x === 5 ? -5 : -6, -1, d * x, 0, -1, x === 1 ? s.deep : k);
            c.paint((_x, y, _z, q) => (y <= -5 && q === k ? s.brass : null));
            return c.pair(3, -3, -2, 3, -3, -2, s.gold);
          }),
        ],
      },
    ],
  };
}

/** A small gear lying across an axis, eight teeth and a hole. */
function cog(c: Carve, axis: 'x' | 'z', x: number, y: number, z: number, k: number, dark: number) {
  const rows = ['.k.k.', 'kkkkk', '.kdk.', 'kkkkk', '.k.k.'];
  rows.forEach((r, i) => [...r].forEach((ch, j) => {
    if (ch === '.') return;
    const col = ch === 'd' ? dark : k;
    if (axis === 'z') c.set(x + j - 2, y + 2 - i, z, col);
    else c.set(x, y + 2 - i, z + j - 2, col);
  }));
}

// ------------------------------------------------------------------ clothes

function belt(c: Carve, s: Rig, half = 6) {
  c.slab(2, half, -4, 4, 2, BARK).slab(3, half, -4, 4, 2, HIDE);
  c.box(-1, 1, 5, 1, 4, 5, s.brass).box(0, 2, 5, 0, 3, 5, BARK);
}
function smock(c: Carve, s: Rig) {
  // A flared work coat under a denim apron.
  for (let y = -3; y <= 1; y++) c.slab(y, y < -1 ? 7 : 6, y < -1 ? -5 : -4, y < -1 ? 5 : 4, 2, y === -3 ? s.deep : s.coat);
  for (let y = 4; y <= 9; y++) c.slab(y, 6, -4, 4, 2, s.coat);
  belt(c, s);
  c.paint((x, y, z, k) => (k === s.coat && (x * 5 + y * 3 + z * 7 + 200) % 19 === 0 ? s.light : null));
  c.stamp(8, ['..aaaaa..', '.aaaaaaa.', '.acaaaca.', '.aaaaaaa.'], { a: s.apron, c: s.brass }, 1, 1);
  c.stamp(1, ['aaaaaaaaa', 'assasassa', 'aaaaaaaaa', 'aasaaasaa'], { a: s.apron, s: s.seam }, 1, 1);
  // Straps, and a chest pocket that holds a screwdriver, a pencil and a ruler.
  c.pair(3, 9, 5, 3, 10, 5, s.apron).pair(3, 10, -3, 3, 10, 4, s.apron).box(-2, 5, 7, 2, 6, 7, s.seam);
  c.box(-2, 7, 7, -2, 9, 7, s.scarf).box(0, 7, 7, 0, 8, 7, PALE).box(2, 7, 7, 2, 9, 7, s.light).set(2, 10, 7, INK);
  neckerchief(c, s);
}
/** A knotted scarf with two short ends. */
function neckerchief(c: Carve, s: Rig) {
  c.slab(10, 6, -4, 5, 3, s.scarf).box(-1, 9, 6, 1, 10, 6, s.scarf).box(-2, 8, 6, -2, 9, 6, s.fold).box(2, 8, 6, 2, 9, 6, s.fold);
}
function waistcoat(c: Carve, s: Rig) {
  // Shirt tails, a buttoned waistcoat, a watch chain.
  for (let y = -2; y <= 1; y++) c.slab(y, 5, -4, 4, 2, y === -2 ? SHADE : LINEN);
  for (let y = 4; y <= 9; y++) c.slab(y, 6, -4, 4, 2, s.coat);
  c.paint((x, y, _z, k) => (k === s.coat && (x + 40) % 3 === 0 ? s.deep : k === s.coat && y === 6 ? s.light : null));
  belt(c, s);
  c.stamp(9, ['ddlllllll', '.ddlllll.', '..ddlll..', '...dld...', '....b....', '....b....'].map((r) => r.replace(/d/g, 'l')), { l: LINEN, b: s.brass });
  c.box(-1, 8, 5, 1, 9, 5, s.scarf).box(0, 6, 5, 0, 7, 5, s.fold).pair(2, 9, 5, 2, 9, 5, s.scarf);
  for (const [x, y] of [[1, 5], [2, 4], [3, 4], [4, 5]]) c.set(x, y, 5, s.gold);
  c.box(4, 5, 5, 5, 6, 6, s.brass).set(4, 6, 6, s.lens);
  // Loops of tools all the way round the belt.
  for (const x of [-5, -3, 3]) c.box(x, 0, 5, x, 3, 5, x === -3 ? PALE : HIDE).set(x, 4, 5, s.scarf);
  c.pair(4, 4, -5, 4, 9, -5, HIDE).slab(10, 5, -4, 4, 2, LINEN);
}
function boiler(c: Carve, s: Rig) {
  // A riveted copper boiler worn as a breastplate, door, gauge and all.
  for (let y = -3; y <= 1; y++) c.slab(y, 6, -4, 4, 2, y === -3 ? s.brass : s.deep);
  c.paint((x, y, _z, k) => (k === s.deep && (x + 40) % 3 === 0 && y < 2 ? s.seam : null));
  for (let y = 2; y <= 10; y++) c.slab(y, y < 3 || y > 9 ? 7 : 8, -5, y < 3 || y > 9 ? 5 : 6, 3, y === 2 || y === 10 || y === 6 ? s.brass : s.coat);
  c.paint((x, y, z, k) => (k === s.brass && (y === 2 || y === 10 || y === 6) && (x + z + 40) % 3 === 0 ? s.gold : null));
  c.stamp(5, ['.rrrrr.', 'rhhhhhr', 'rh.h.hr', '.rrrrr.'], { r: s.rust, h: s.lens }, 1, 1);
  // Pressure gauge, needle well into the red.
  c.box(2, 7, 7, 6, 10, 7, s.brass).box(3, 8, 7, 5, 9, 7, LINEN).set(5, 9, 7, 0xe8402c).set(4, 8, 7, INK).pair(5, 8, 7, 5, 8, 7, s.gold);
  // Two pipes over the shoulder and a little chimney.
  c.box(-6, 8, 5, -5, 9, 7, IRON).box(-6, 10, 4, -5, 11, 6, IRON).box(-6, 11, -4, -5, 12, 4, IRON).box(-6, 11, 0, -5, 12, 0, s.brass).box(5, 10, -7, 7, 15, -5, s.rust).box(5, 14, -7, 7, 14, -5, s.brass).box(6, 15, -6, 6, 15, -6, INK);
  c.slab(11, 5, -4, 4, 2, s.scarf);
}
function tails(c: Carve, s: Rig) {
  // A showman's frock coat: long, open in front, and covered in brass.
  for (let y = -4; y <= 3; y++) {
    c.slab(y, y < -1 ? 7 : 6, y < 0 ? -5 : -4, y < 0 ? 5 : 4, 2, s.coat);
    const gap = y < -2 ? 3 : y < 1 ? 2 : 1;
    if (y < 2) c.box(-gap, y, 3, gap, y, 6, -1).pair(gap + 1, y, 4, gap + 1, y, 5, s.brass);
  }
  c.box(-3, -2, 2, 3, 1, 3, s.apron);
  c.paint((x, y, _z, k) => (k !== s.coat ? null : y === -4 ? s.brass : y === -3 ? s.deep : (x + 40) % 4 === 0 && y < 2 ? s.deep : null));
  for (let y = 4; y <= 9; y++) c.slab(y, 6, -4, 5, 2, s.coat);
  belt(c, s, 6);
  c.stamp(9, ['b.sslllss.b', 'b.ssslsss.b', 'b..ssgss..b', 'b...sgs...b', '.....g.....'], { s: s.scarf, l: LINEN, g: s.gold, b: s.light });
  for (const y of [5, 7]) c.pair(4, y, 6, 4, y, 6, s.gold);
  cog(c, 'z', -4, 0, 6, s.brass, s.rust);
  // Rolled plans on the back, and a collar up to the ears.
  c.box(-6, 9, -7, 6, 12, -6, s.scarf).box(-6, 13, -7, 6, 13, -6, s.brass).pair(6, 9, -5, 7, 12, 1, s.scarf).pair(6, 13, -5, 7, 13, 1, s.brass);
}
/** A quilt with one patch from every toy ever made, worn as a poncho. */
function quilt(c: Carve, s: Rig) {
  const patch = [s.coat, s.scarf, s.apron, s.light, s.brass, LINEN];
  const pick = (a: number, b: number) => patch[(((a * 5 + b * 3) % 6) + 6) % 6];
  [[3, 9, 7], [4, 9, 7], [5, 9, 7], [6, 9, 7], [7, 8, 6], [8, 8, 6], [9, 7, 6], [10, 6, 5]].forEach(([y, half, z]) => c.slab(y, half, -z, z, 3, 1));
  c.paint((x, y, z, k) => {
    if (k !== 1) return null;
    const a = Math.floor((x + z + 60) / 4);
    const b = Math.floor(y / 3);
    if (y === 3 && (x + z + 60) % 2 === 0) return s.fold;
    return (x + z + 60) % 4 === 0 || y % 3 === 0 ? s.seam : pick(a, b);
  });
  for (let y = 2; y >= -2; y--) c.box(-7, y, -6, 7, y, -6, 2);
  c.paint((x, y, _z, k) => (k !== 2 ? null : y === -2 && (x + 40) % 2 === 0 ? s.fold : (x + 60) % 4 === 0 || (y + 9) % 3 === 0 ? s.seam : pick(Math.floor((x + 60) / 4), Math.floor((y + 9) / 3))));
  // A clasp made of two gears.
  cog(c, 'z', -2, 8, 7, s.brass, s.rust);
  cog(c, 'z', 2, 7, 8, s.gold, s.lens);
  c.slab(11, 5, -5, 5, 2, s.scarf);
}

// ------------------------------------------------------------- head and hats

const curl = (c: Carve) => c.paint((x, y, z, k) => (k !== HAIR ? null : (x * 3 + y * 5 + z * 7 + 210) % 7 === 0 ? HAIR_LIT : (x * 5 + y * 3 + z * 11 + 330) % 5 === 0 ? HAIR_DIM : null));
/** Face, curls behind it, and a square puff of hair over each ear. */
function skull(c: Carve) {
  for (let y = 0; y <= 8; y++) c.slab(y, y ? 6 : 5, -5, y ? 6 : 5, 1, SKIN);
  for (let y = -1; y <= 9; y++) c.slab(y, 7, -7, 1, 2, HAIR);
  c.pair(6, 4, 1, 7, 9, 5, HAIR);
  for (const d of [-1, 1]) {
    const x = d > 0 ? 8 : -13;
    c.box(x + 1, 3, -4, x + 4, 10, 2, HAIR).box(x, 4, -4, x + 5, 9, 2, HAIR).box(x + 1, 4, -5, x + 4, 9, 3, HAIR);
    c.box(d * 8, 5, -2, d * 8, 8, 0, 0xd9432f);
  }
  c.stamp(5, [
    '.KK.....KK.',
    '.WK.....WK.',
    '.KG.....KG.',
    'pGG.....GGp',
    '....mmm....',
    '.....t.....',
  ], { K: INK, W: 0xffffff, G: IRIS, p: BLUSH, m: 0x5a261c, t: 0xffffff });
  c.stamp(7, ['.hh.....hh.'], { h: HAIR_DIM });
  // Freckles and a smear of oil.
  c.stamp(3, ['....f.f....'], { f: 0x7a4830 }).stamp(1, ['.oo........'], { o: 0x5a3a2e });
}
/** A mop of curls on top, under whatever sits there. */
function mop(c: Carve) {
  c.slab(9, 7, -7, 6, 2, HAIR).slab(10, 7, -7, 6, 2, HAIR).slab(11, 6, -6, 5, 2, HAIR).slab(12, 5, -5, 3, 2, HAIR);
  c.box(-4, 12, -2, -1, 13, 2, HAIR).box(1, 12, -4, 4, 14, 0, HAIR).box(-2, 13, -4, 1, 14, -1, HAIR);
  c.stamp(9, ['hhhhhhhhhhh', 'hh.hhh..hhh', 'h...h.....h'], { h: HAIR }, 1, 1);
}
/** Two round-ish brass eyepieces; `y` is the bottom row. */
function eyepieces(c: Carve, g: Rig, y: number, z: number) {
  c.pair(1, y, z, 6, y + 5, z + 1, g.brass);
  for (const [a, b] of [[1, 0], [6, 0], [1, 5], [6, 5]]) c.pair(a, y + b, z, a, y + b, z + 1, -1);
  c.pair(2, y + 1, z + 1, 5, y + 4, z + 1, g.rust).pair(2, y + 1, z + 2, 5, y + 4, z + 2, g.lens);
  for (const [a, b] of [[2, 1], [5, 1], [2, 4], [5, 4]]) c.pair(a, y + b, z + 2, a, y + b, z + 2, g.gold);
  c.box(3, y + 4, z + 2, 4, y + 4, z + 2, 0xffffff).box(-4, y + 4, z + 2, -3, y + 4, z + 2, 0xffffff).box(0, y + 2, z, 0, y + 3, z + 1, g.brass);
}
function goggles(c: Carve, g: Rig): Carve {
  mop(c);
  curl(c);
  for (const y of [9, 10]) c.slab(y, 8, -8, 7, 2, y === 9 ? BARK : HIDE);
  c.slab(9, 6, -6, 5, 2, HAIR).slab(10, 6, -6, 5, 2, HAIR);
  eyepieces(c, g, 8, 7);
  return c.box(-1, 9, -9, 1, 10, -9, g.brass);
}
function newsboy(c: Carve, g: Rig): Carve {
  curl(c);
  // Eight panels and a button, checked, with a short peak.
  [[9, 7, 7], [10, 8, 8], [11, 9, 9], [12, 9, 9], [13, 8, 8], [14, 6, 6]].forEach(([y, w, z]) => c.slab(y, w, -z, z - 1, 3, y === 9 ? g.brass : g.coat));
  c.paint((x, y, z, k) => (k !== g.coat ? null : (x + 60) % 4 === 0 && (z + 60) % 4 === 0 ? g.light : (x + 60) % 4 === 0 || (z + 60) % 4 === 0 ? g.deep : null));
  for (let z = 7; z <= 11; z++) c.box(z > 10 ? -4 : -6, 9, z, z > 10 ? 4 : 6, 9, z, z === 11 || z === 7 ? g.deep : g.coat);
  c.box(-1, 15, -1, 1, 15, 1, g.brass);
  // A gear pinned on one side, with a feather of wire through it.
  cog(c, 'z', 5, 12, 9, g.gold, g.lens);
  return c.box(7, 13, 8, 7, 18, 8, PALE).box(8, 16, 8, 8, 19, 8, PALE).set(8, 20, 8, g.lens);
}
/** An oilskin hood with a toy mouse's ears, whiskers and all. */
function mouse(c: Carve, g: Rig): Carve {
  c.pair(8, 3, -5, 13, 10, 3, -1);
  curl(c);
  for (let y = -1; y <= 9; y++) c.pair(7, y, -7, 8, y, y < 2 ? 5 : 7, g.coat).box(-7, y, -8, 7, y, -7, g.coat);
  c.slab(10, 8, -8, 8, 3, g.coat).slab(11, 8, -8, 8, 4, g.coat).slab(12, 7, -7, 7, 3, g.coat).slab(13, 5, -6, 5, 2, g.coat);
  c.paint((x, y, z, k) => (k !== g.coat ? null : (y + z + 60) % 6 === 0 && Math.abs(x) > 6 ? g.deep : (x * 7 + y * 5 + z * 3 + 300) % 23 === 0 ? g.light : null));
  c.pair(7, 0, 8, 8, 9, 8, g.brass).box(-7, 10, 8, 7, 10, 9, g.brass);
  for (let x = -6; x <= 6; x += 3) c.set(x, 10, 10, g.gold);
  // Ears.
  const ear = ['..kkkk..', '.kllllk.', 'kllssllk', 'klsssslk', 'klssssld', '.kllssd.', '..kkdd..'];
  ear.forEach((r, i) => [...r].forEach((ch, x) => {
    if (ch === '.') return;
    const k = { k: g.coat, l: g.light, s: g.scarf, d: g.deep }[ch]!;
    c.pair(x + 5, 19 - i, 0, x + 5, 19 - i, 0, k).pair(x + 5, 19 - i, -1, x + 5, 19 - i, -1, g.deep);
  }));
  // A button nose at the brow and wire whiskers.
  c.box(-1, 11, 9, 1, 12, 10, g.scarf).set(-1, 12, 10, 0xffffff).pair(3, 12, 8, 4, 13, 8, INK).pair(3, 13, 8, 3, 13, 8, 0xffffff);
  return c.pair(2, 11, 10, 6, 11, 10, PALE).pair(7, 12, 10, 8, 12, 10, PALE);
}
/** A crown of gears that mesh all the way round. */
function cogs(c: Carve, g: Rig): Carve {
  mop(c);
  curl(c);
  c.slab(9, 8, -8, 8, 3, g.rust).slab(10, 8, -8, 8, 3, g.brass).slab(9, 6, -6, 6, 2, HAIR).slab(10, 6, -6, 6, 2, HAIR);
  curl(c);
  const big = ['..k.k.k..', '.kkkkkkk.', 'kkk...kkk', '.k..h..k.', 'kk.hhh.kk', '.k..h..k.', 'kkk...kkk', '.kkkkkkk.', '..k.k.k..'];
  big.forEach((r, i) => [...r].forEach((ch, x) => ch !== '.' && c.set(x - 4, 18 - i, 8, ch === 'h' ? g.lens : i < 2 ? g.gold : g.brass).set(x - 4, 18 - i, 7, ch === 'h' ? g.lens : g.rust)));
  for (const d of [-1, 1]) {
    cog(c, 'z', 6 * d, 12, 7, g.gold, g.lens);
    cog(c, 'x', 8 * d, 12, 1, g.brass, g.rust);
    cog(c, 'x', 8 * d, 13, -4, g.gold, g.lens);
  }
  return c.box(-1, 11, -8, 1, 14, -8, g.brass).box(0, 15, -8, 0, 16, -8, g.lens);
}
/** Everything a watchmaker needs in front of the eyes at once. */
function lenses(c: Carve, g: Rig): Carve {
  mop(c);
  curl(c);
  for (const y of [3, 4]) c.slab(y, 8, -8, 6, 2, y === 3 ? BARK : HIDE);
  c.slab(3, 6, -6, 5, 1, SKIN).slab(4, 6, -6, 5, 1, SKIN);
  eyepieces(c, g, 1, 7);
  // Spare lenses folded up on arms, and a lamp on a headband.
  c.pair(6, 6, 8, 6, 8, 8, IRON).pair(4, 8, 8, 8, 12, 8, g.brass).pair(5, 9, 9, 7, 11, 9, g.scarf);
  for (const [x, y] of [[4, 8], [8, 8], [4, 12], [8, 12]]) c.pair(x, y, 8, x, y, 8, -1);
  c.slab(10, 8, -8, 7, 3, g.rust).slab(10, 6, -6, 5, 2, HAIR);
  c.box(-2, 9, 7, 2, 13, 8, g.brass).box(-1, 10, 9, 1, 12, 9, g.lens).set(0, 11, 10, 0xffffff + GLOW).box(-2, 14, 5, 2, 14, 8, g.gold);
  // Antenna with a little weather-vane mouse.
  return c.box(5, 13, -4, 5, 20, -4, IRON).box(3, 20, -4, 7, 21, -4, g.gold).set(8, 20, -4, g.gold).set(3, 22, -4, g.gold).set(2, 20, -4, g.scarf).set(1, 21, -4, g.scarf);
}
