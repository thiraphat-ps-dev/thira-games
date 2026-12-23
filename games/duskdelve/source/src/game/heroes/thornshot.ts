import type { Carve } from '../../engine/carve';
import { GLOW } from '../../engine/voxel';
import type { Look } from '../heroes';
import { hang, part } from './gear';

const SKIN = 0xf6c8a0;
const BLUSH = 0xf09a82;
const HAIR = 0x7a4a2c;
const HAIR_LIT = 0xa36a3c;
const HAIR_DIM = 0x543020;
const INK = 0x1f1a30;
const IRIS = 0x46b765;
const LINEN = 0xfff0d4;
const SHADE = 0xdcc09a;

/** The cloth, leather and metal of one rarity. */
interface Kit {
  cloth: number;
  light: number;
  deep: number;
  hide: number;
  bark: number;
  metal: number;
  scarf: number;
  fold: number;
  stripe: number;
  mask: number;
  gem: number;
}
const PLAIN: Kit = {
  cloth: 0x4a9a54, light: 0x7cc46a, deep: 0x2c6645, hide: 0x9a6238, bark: 0x5a3524, metal: 0xf0b04a,
  scarf: 0xd9432f, fold: 0x9e2a30, stripe: LINEN, mask: LINEN, gem: 0xffe9a0 + GLOW,
};
/** Common grey, Fine green, Rare blue and silver, Epic violet, Relic black and gold. */
const KITS: Kit[] = [
  { cloth: 0x7f8a96, light: 0xb8c2cc, deep: 0x58626f, hide: 0x86705a, bark: 0x4c4038, metal: 0xb98a5a, scarf: 0xa8563e, fold: 0x74382e, stripe: 0xe0d0b8, mask: 0xd2d8de, gem: 0xf0f4f8 },
  { cloth: 0x2f9a66, light: 0x8fe0a0, deep: 0x1c6248, hide: 0x7c5230, bark: 0x46301f, metal: 0xf0b04a, scarf: 0xe0a035, fold: 0xa8692a, stripe: 0xfff4d0, mask: 0xfff0d4, gem: 0x6fe87a + GLOW },
  { cloth: 0x3a6cc4, light: 0x8fbcf2, deep: 0x284888, hide: 0x5c6888, bark: 0x343e5c, metal: 0xd5e0ea, scarf: 0x8fa8dc, fold: 0x5f78b4, stripe: 0xe6eeff, mask: 0xcfdcf6, gem: 0x5cc0ff + GLOW },
  { cloth: 0x6d4cb4, light: 0xb596ea, deep: 0x47307c, hide: 0x5a4070, bark: 0x32223f, metal: 0xf0b04a, scarf: 0xc65ab8, fold: 0x8c3a88, stripe: 0xffdcf8, mask: 0xeadcff, gem: 0xd58cff + GLOW },
  { cloth: 0x3c3f56, light: 0x71769a, deep: 0x282a3e, hide: 0x6a3a30, bark: 0x2e1f28, metal: 0xffbe48, scarf: 0xb3222f, fold: 0x74141f, stripe: 0xffbe48, mask: 0x4a4766, gem: 0xff9a2a + GLOW },
];
const kit = (w?: { tier: number }) => (w ? KITS[w.tier] : PLAIN);

interface Pelt {
  fur: number;
  amber: number;
  rust: number;
  cream: number;
  sand: number;
  tip: number;
}
const FOX: Pelt = { fur: 0xe0702a, amber: 0xf59a48, rust: 0xa8481e, cream: LINEN, sand: SHADE, tip: 0x3a2430 };
/** A found hood is another fox altogether, and the tail goes with it. */
const PELTS: Pelt[] = [
  { fur: 0x8d8478, amber: 0xb5ab9c, rust: 0x645b52, cream: 0xf0e8da, sand: 0xc4b8a4, tip: 0x3a3436 },
  { fur: 0xd9a94e, amber: 0xf2cf7c, rust: 0xa87c30, cream: 0xfff4d0, sand: 0xd8c090, tip: 0x2f7a50 },
  { fur: 0xa9bce2, amber: 0xd6e2fa, rust: 0x7389c0, cream: 0xf4f8ff, sand: 0xb8c8e6, tip: 0x3a6cc4 },
  { fur: 0x7c58b8, amber: 0xa884e0, rust: 0x543688, cream: 0xf2e4ff, sand: 0xc4a8dc, tip: 0xd58cff },
  { fur: 0x3e3a50, amber: 0x625d7e, rust: 0x272433, cream: 0xffdf9a, sand: 0xc89a50, tip: 0xffbe48 },
];

/** Wren: a ranger in a fox hood, with the tail to match. */
export function thornshot(look: Look) {
  const s = kit(look.armor);
  const h = kit(look.helm);
  const cut = look.armor?.cut;
  const f = look.helm?.cut === 'Hood' ? PELTS[look.helm.tier] : FOX;
  return {
    body: part('t-body', [0, 10 / 3, 0], (c) => {
      if (cut === 'Vest') jerkin(c, s);
      else if (cut === 'Plate') scales(c, s);
      else if (cut === 'Coat') coat(c, s);
      else tunic(c, s, cut !== 'Mantle');
      // A pouch either side; a worn charm takes the place of one.
      c.box(-6, 0, 3, -5, 2, 5, s.hide).box(-6, 2, 3, -5, 2, 5, s.bark);
      if (look.charm) {
        const m = kit(look.charm);
        hang(c, look.charm, { trim: m.metal, gold: m.stripe, rust: m.bark, gem: m.gem }, [6, 0, 3]);
      } else c.box(4, 0, 4, 6, 2, 5, s.hide).box(4, 2, 4, 6, 2, 5, s.bark).set(5, 1, 6, s.metal);
      quiver(c, s);
      return cut === 'Mantle' ? feathers(c, s) : scarf(c, s);
    }),
    head: part('t-head', [0, 10, 0], (c) => {
      const kind = look.helm?.cut;
      if (!kind || kind === 'Hood') {
        hood(c, f);
        if (kind) {
          // Rings in the ears and a clasp under the chin.
          c.pair(8, 13, -1, 8, 15, 1, h.metal).pair(8, 14, 0, 8, 14, 0, h.gem).box(-1, -1, 6, 1, 0, 7, h.metal).box(0, 0, 8, 0, 0, 8, h.gem);
        }
        return c;
      }
      hair(c);
      if (kind === 'Cap') cap(c, h);
      else if (kind === 'Circlet') circlet(c, h);
      ears(c, f);
      return kind === 'Visor' ? mask(c, h) : c;
    }),
    lids: part('t-lids', [0, 0, -0.55], (c) => c.pair(3, 2, 7, 4, 5, 7, SKIN).pair(3, 3, 7, 4, 3, 7, INK)),
    arm: part('t-arm', [5, 9, 0], (c) => {
      const sleeve = cut === 'Vest' ? LINEN : s.cloth;
      c.box(-2, -3, -2, 2, 0, 2, sleeve).box(-1, 1, -1, 1, 1, 1, cut === 'Vest' ? SHADE : s.light);
      if (cut === 'Vest') c.box(-2, -3, -2, 2, -3, 2, SHADE);
      else c.box(-2, -3, -2, 2, -3, 2, s.deep).box(-2, -2, 2, -2, 0, 2, s.light).box(2, -2, 2, 2, 0, 2, s.light);
      c.box(-1, -6, -1, 2, -4, 2, s.hide).box(-1, -5, 2, 2, -5, 2, cut ? s.metal : LINEN).box(-2, -4, -2, 2, -4, 2, s.metal);
      if (cut === 'Plate') {
        // Three leaves of metal, each lapping the next.
        c.slab(-2, 4, -3, 3, 2, s.metal).slab(-1, 4, -3, 3, 2, s.cloth).slab(0, 4, -4, 4, 3, s.metal).slab(1, 3, -4, 4, 2, s.light).slab(2, 2, -2, 2, 1, s.metal).box(0, 3, 0, 0, 3, 0, s.gem);
        c.box(3, -6, -1, 3, -4, 1, s.light);
      } else if (cut === 'Coat') {
        // Deep turned-back cuffs and a shoulder strap.
        c.box(-2, -6, -2, 3, -4, 3, s.scarf).box(-2, -3, -2, 3, -3, 3, s.metal).box(0, -5, 4, 0, -5, 4, s.metal).box(-1, 2, -1, 2, 2, 1, s.metal);
      } else if (cut === 'Mantle') {
        for (let i = -2; i <= 2; i++) c.box(3, i % 2 ? -3 : -4, i, 3, 0, i, i % 2 ? s.light : s.cloth).set(3, i % 2 ? -3 : -4, i, s.scarf);
      } else if (cut === 'Vest') c.box(-2, -1, -2, 3, -1, 2, s.bark).box(3, -1, 0, 3, -1, 0, s.gem);
      return c.box(-1, -8, -1, 2, -7, 2, SKIN).box(-1, -7, -1, 2, -7, 2, s.bark);
    }),
    legs: [1, -1].map((d) =>
      part('t-leg', [2.1 * d, 10 / 3, 0], (c) => {
        c.box(-1, -3, -1, 1, 0, 1, cut ? s.bark : 0x6b5238).box(-2, -5, -2, 2, -3, 2, s.hide).box(-2, -5, 3, 2, -4, 4, s.hide).box(-2, -5, -2, 2, -5, 4, s.bark);
        c.box(-2, -2, -2, 2, -2, 2, cut === 'Plate' ? s.metal : cut === 'Coat' ? s.scarf : LINEN).box(0, -4, 3, 0, -3, 3, s.metal);
        return cut === 'Plate' ? c.box(-1, -3, 3, 1, -1, 3, s.light).box(0, -1, 4, 0, -1, 4, s.gem) : c;
      }),
    ),
    cloth: [
      {
        lift: 0.35,
        rest: 0.4,
        wag: 0.4,
        parts: [
          part('t-tail-root', [0, 4.1, -2.6], (c) => {
            for (let z = 0; z >= -5; z--) {
              const r = z > -3 ? 1 : 2;
              c.box(-r, -r, z, r, r, z, z % 2 ? f.fur : f.rust);
            }
            return c;
          }),
          part('t-tail-end', [0, 0, -10 / 3], (c) => {
            [2, 3, 4, 4, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0].forEach((r, i) => {
              for (let y = -r; y <= r; y++)
                for (let x = -r; x <= r; x++) {
                  if (Math.abs(x) + Math.abs(y) > r * 2 - Math.max(1, r - 2)) continue;
                  // The white tip meets the fur in a jagged line.
                  const tip = i + ((x + y + 40) % 2) >= 8;
                  c.set(x, y, -i, tip ? (y < -1 ? f.sand : f.cream) : y === r && Math.abs(x) < 2 ? f.rust : (x * 3 + y * 5 + i * 7 + 90) % 11 === 0 ? f.amber : f.fur);
                }
            });
            // The rarest hoods come with a jewelled band for the tail.
            if (look.helm?.cut === 'Hood' && look.helm.tier >= 3) c.paint((_x, _y, z) => (z === -3 ? h.metal : null)).box(0, 5, -3, 0, 5, -3, h.gem);
            return c;
          }),
        ],
      },
    ],
  };
}

// ------------------------------------------------------------------ armour

function belt(c: Carve, s: Kit, half = 5) {
  c.slab(2, half, -4, 4, 1, s.bark).slab(3, half, -4, 4, 1, s.hide);
}
function tunic(c: Carve, s: Kit, cape: boolean) {
  // Leaf-cut hem.
  for (let y = -2; y <= 1; y++) c.slab(y, 6, -4, 4, 2, y === -2 ? s.deep : s.cloth);
  c.paint((x, y, z) => (y === -2 && (x + z + 40) % 3 === 0 ? -1 : y === -1 && (x + z + 40) % 3 === 1 ? s.light : null));
  belt(c, s);
  for (let y = 4; y <= 9; y++) c.slab(y, 5, -4, 4, 1, s.cloth);
  // Laced vest and buckle.
  c.stamp(8, ['l.....l', 'll.w.ll', 'llwbwll', 'lll.lll', 'llwbwll'], { l: s.hide, w: LINEN, b: s.bark });
  c.box(-1, 1, 5, 1, 4, 5, s.metal).box(0, 2, 5, 0, 3, 5, s.bark);
  // Short cape of leaves over the shoulders.
  if (cape) c.box(-5, 5, -5, 5, 9, -5, s.deep).paint((x, y, z) => (z === -5 && y === 5 && (x + 20) % 3 === 0 ? -1 : z === -5 && (x + y + 20) % 3 === 0 ? s.cloth : null));
}
function jerkin(c: Carve, s: Kit) {
  // Linen shirt tails under leather panels edged in cloth.
  for (let y = -2; y <= 1; y++) c.slab(y, 5, -4, 4, 2, y === -2 ? SHADE : LINEN);
  c.pair(2, -3, 4, 5, 1, 5, s.hide).pair(2, -3, 5, 5, -3, 5, s.metal).pair(5, -2, -3, 6, 1, 3, s.hide).pair(6, -2, -3, 6, -2, 3, s.cloth);
  belt(c, s);
  for (let y = 4; y <= 9; y++) c.slab(y, 5, -4, 4, 1, s.hide);
  c.pair(5, 4, 3, 5, 9, 3, s.cloth).box(-1, 4, 5, 1, 9, 5, LINEN).box(-1, 5, 5, 1, 5, 5, s.bark).box(-1, 7, 5, 1, 7, 5, s.bark);
  // Two crossed belts, one of them full of throwing knives.
  for (let i = -5; i <= 5; i++) {
    const y = 6 + Math.round(i * 0.6);
    c.box(i, y - 1, 5, i, y, 5, s.bark).box(-i, y - 1, 5, -i, y, 5, s.cloth).set(-i, y, 5, s.light);
  }
  for (const [x, y] of [[-4, 4], [-2, 5], [3, 8]]) c.box(x, y - 1, 6, x, y + 1, 6, 0xe2eaf2).set(x, y + 2, 6, s.scarf);
  c.box(-1, 5, 6, 1, 7, 6, s.metal).set(0, 6, 7, s.gem);
  // A sash knotted on the hip.
  c.box(-5, 1, 5, 2, 3, 5, s.scarf).box(-4, 2, 5, 1, 2, 5, s.fold).box(-4, -4, 6, -2, 2, 6, s.scarf).box(-3, -4, 6, -3, 1, 6, s.fold).box(-4, -3, 6, -2, -3, 6, s.stripe);
}
function scales(c: Carve, s: Kit) {
  // Cloth skirt under long metal leaves.
  for (let y = -3; y <= 1; y++) c.slab(y, 6, -4, 4, 2, s.deep);
  for (const x of [-4, 0, 4]) for (let y = 1; y >= -4; y--) {
    const w = y > -2 ? 1 : 0;
    c.box(x - w, y, 5, x + w, y, 5, y === 1 || y === -4 ? s.metal : s.cloth).set(x, y, 5, y === -4 ? s.metal : s.light);
  }
  c.pair(7, -2, -2, 7, 1, 2, s.cloth).pair(7, -3, -1, 7, -3, 1, s.metal).pair(7, -2, 0, 7, 1, 0, s.light);
  belt(c, s, 6);
  for (let y = 4; y <= 9; y++) c.slab(y, 6, -4, 5, 2, s.cloth);
  // Fish-scale rows: a lit edge over a dark gap, each row offset.
  c.paint((x, y, _z, k) => (k !== s.cloth || y < 4 ? null : y % 2 ? ((x + (y % 4 === 1 ? 0 : 2) + 40) % 4 === 0 ? s.deep : s.light) : (x + (y % 4 === 0 ? 0 : 2) + 40) % 4 === 0 ? s.deep : null));
  // A leaf-shaped breastplate around a stone.
  c.stamp(8, ['mm.....mm', '.mmm.mmm.', '..mlglm..', '...mgm...', '....m....'], { m: s.metal, l: s.light, g: s.gem });
  c.box(0, 5, 6, 0, 6, 7, s.gem).box(-1, 1, 5, 1, 4, 6, s.metal).box(0, 2, 6, 0, 3, 6, s.bark);
}
function coat(c: Carve, s: Kit) {
  // Long skirts, open in front and split behind to let the tail through.
  for (let y = -4; y <= 3; y++) {
    c.slab(y, y < -1 ? 7 : 6, y < 0 ? -5 : -4, y < 0 ? 5 : 4, 2, s.cloth);
    const gap = y < -2 ? 2 : y < 1 ? 1 : 0;
    if (y < 2) c.box(-gap, y, 2, gap, y, 6, -1).pair(gap + 1, y, 4, gap + 1, y, 5, s.metal).box(-1, y, -6, 1, y, -3, -1);
  }
  c.paint((x, y, z, k) => (k !== s.cloth ? null : y === -4 ? s.metal : y === -3 ? s.deep : y < 2 && z > 3 && Math.abs(x) === 5 ? s.deep : null));
  belt(c, s, 6);
  for (let y = 4; y <= 9; y++) c.slab(y, 5, -4, 5, 1, s.cloth);
  // A diagonal flap, piped and buttoned, with a pocket square.
  for (let y = 4; y <= 9; y++) {
    const x = Math.round((y - 4) * 0.7) - 1;
    c.box(x, y, 6, x, y, 6, s.metal).box(-5, y, 5, x - 1, y, 5, y % 3 ? s.cloth : s.deep);
    if (y % 2 === 0) c.set(x - 2, y, 6, s.gem);
  }
  c.box(3, 6, 6, 4, 6, 6, s.stripe).box(-1, 1, 5, 1, 4, 6, s.metal).box(0, 2, 6, 0, 3, 6, s.bark);
  // Stand-up collar.
  c.box(-6, 9, -7, 6, 12, -6, s.deep).box(-6, 13, -7, 6, 13, -6, s.metal).pair(6, 9, -5, 7, 11, 1, s.deep).pair(6, 12, -5, 7, 12, 1, s.metal);
}
/** A mantle of overlapping feathers that falls down the back. */
function feathers(c: Carve, s: Kit): Carve {
  for (let y = 6; y >= -3; y--) c.box(-7, y, -6, 7, y, -5, s.cloth);
  c.paint((x, y, z, k) => {
    if (z > -5 || k !== s.cloth) return null;
    const row = (y + 30) % 3;
    const col = (x + ((y + 30) % 6 < 3 ? 0 : 2) + 40) % 4;
    return y === -3 && col === 0 ? -1 : row === 0 ? (col === 0 ? s.deep : s.scarf) : col === 0 ? s.deep : col === 2 ? s.light : null;
  });
  [[5, 9, 7], [6, 9, 7], [7, 9, 6], [8, 8, 6], [9, 7, 6], [10, 6, 5]].forEach(([y, half, front]) => {
    for (let z = -6; z <= front; z++)
      for (let x = -half; x <= half; x++) {
        const edge = half - Math.abs(x) + Math.min(z + 6, front - z);
        if (edge < 3 || (y === 5 && (x + z + 40) % 3 === 0)) continue;
        c.set(x, y, z, y === 5 || y === 8 ? s.scarf : (x + z + y + 60) % 4 === 0 ? s.deep : y === 7 || y === 10 ? s.light : s.cloth);
      }
  });
  // A clasp of two leaves about a stone.
  return c.box(-1, 7, 7, 1, 9, 8, s.metal).box(0, 8, 9, 0, 8, 9, s.gem).pair(2, 8, 7, 3, 9, 7, s.metal).pair(4, 9, 6, 4, 9, 7, s.metal).box(0, 5, 8, 0, 6, 8, s.metal);
}
/** A quiver leaning to one side, with fletched arrows. */
function quiver(c: Carve, s: Kit) {
  for (let y = 0; y <= 8; y++) {
    const x = 4 - Math.floor(y / 2);
    c.box(x - 1, y, -9, x + 2, y, -7, y === 7 || y === 1 ? s.metal : y === 8 ? s.bark : s.hide);
  }
  for (const [x, z, k] of [[-1, -9, s.scarf], [1, -9, s.stripe], [2, -8, s.scarf]]) c.box(x, 9, z, x, 11, z, k).set(x, 9, z, SHADE);
}
/** A thick roll, a knot, two striped tails. */
function scarf(c: Carve, s: Kit): Carve {
  c.slab(8, 6, -5, 5, 2, s.fold).slab(9, 6, -5, 6, 2, s.scarf).slab(10, 6, -5, 5, 2, s.scarf);
  c.paint((x, y, _z, k) => (k === s.scarf && y === 9 && (x + 30) % 4 === 0 ? s.fold : null));
  c.box(2, 7, 6, 4, 9, 7, s.scarf).box(3, 8, 8, 3, 8, 8, s.metal);
  c.box(3, 2, 6, 5, 6, 6, s.scarf).box(3, 3, 6, 5, 3, 6, s.stripe).box(3, 1, 6, 3, 1, 6, s.fold).box(5, 1, 6, 5, 1, 6, s.fold);
  return c.box(1, 4, 6, 2, 6, 6, s.fold).box(1, 4, 6, 2, 4, 6, s.stripe);
}

// ------------------------------------------------------------------- heads

function skull(c: Carve) {
  c.slab(0, 5, -5, 5, 2, HAIR_DIM);
  for (let y = 1; y <= 8; y++) c.slab(y, 6, -6, 6, 1, SKIN);
}
function face(c: Carve) {
  c.stamp(5, [
    '.KK.....KK.',
    '.WK.....WK.',
    '.KG.....KG.',
    'pGG.m.m.GGp',
    '.....m.....',
  ], { K: INK, W: 0xffffff, G: IRIS, p: BLUSH, m: 0xa5493c });
  // The fringe sits a voxel proud of the face.
  c.stamp(8, ['hhhhlhhhhhh', 'hlhhhlhhhlh', 'h...hhl..hh', 'd....h....d'], { h: HAIR, l: HAIR_LIT, d: HAIR_DIM }, 1, 1);
  // A braid over one shoulder.
  c.box(-6, -1, 6, -5, 1, 7, HAIR).box(-6, -3, 6, -5, -2, 7, HAIR_LIT).box(-6, -4, 6, -5, -4, 7, 0xd9432f).box(-6, -6, 6, -5, -5, 7, HAIR);
}
function ears(c: Carve, f: Pelt): Carve {
  for (let y = 11; y <= 19; y++) {
    const inner = 2 + Math.max(0, Math.ceil((y - 12) * 0.62));
    const depth = y > 16 ? 0 : 1;
    c.pair(inner, y, -2, 7, y, depth, y >= 17 ? f.tip : f.fur);
    if (y < 17 && inner < 6) c.pair(inner + 1, y, depth + 1, 6, y, depth + 1, y < 13 ? f.sand : f.cream).pair(7, y, depth + 1, 7, y, depth + 1, f.fur);
  }
  return c;
}
/** Fox hood: a shell around the head, with a brow that juts out. */
function hood(c: Carve, f: Pelt): Carve {
  skull(c);
  for (let y = 0; y <= 11; y++) c.slab(y, 7, -7, 5, 2, y === 0 ? f.rust : f.fur);
  for (let y = 9; y <= 11; y++) c.slab(y, 7, -7, 7, 2, f.fur);
  c.slab(12, 6, -6, 6, 1, f.fur).slab(13, 4, -5, 4, 1, f.amber);
  // Fur trim around the face, and cheek tufts.
  c.pair(6, 1, 5, 7, 9, 6, f.cream).box(-5, 9, 7, 5, 9, 8, f.cream).pair(6, 9, 6, 6, 9, 7, f.cream).box(-5, 0, 5, 5, 0, 6, f.cream);
  c.pair(8, 1, 3, 8, 4, 5, f.cream).pair(8, 2, 2, 9, 3, 4, f.cream).pair(8, 1, 5, 8, 1, 5, f.sand).pair(7, 1, 6, 7, 1, 6, f.sand);
  // Darker saddle down the back, lighter flecks on the sides.
  c.box(-1, 12, -6, 1, 13, 4, f.rust).box(-1, 3, -7, 1, 11, -7, f.rust).box(0, 1, -7, 0, 2, -7, f.rust);
  c.pair(7, 7, -3, 7, 7, -1, f.amber).pair(7, 4, -5, 7, 4, -3, f.amber).pair(4, 6, -7, 5, 6, -7, f.amber).pair(3, 3, -7, 4, 3, -7, f.amber);
  // A little nose and brow marks on the hood.
  c.box(-1, 10, 8, 1, 10, 8, f.fur).box(0, 10, 9, 0, 10, 9, f.tip).pair(3, 11, 8, 4, 11, 8, f.tip).pair(3, 10, 8, 4, 10, 8, f.fur);
  face(c);
  return ears(c, f);
}
/** Without the hood: brown hair, long behind, and the ears turn out to be hers. */
function hair(c: Carve) {
  skull(c);
  for (let y = 0; y <= 11; y++) c.slab(y, 7, -7, y < 9 ? 4 : 7, 2, HAIR);
  c.slab(12, 6, -6, 6, 2, HAIR).slab(13, 4, -5, 4, 2, HAIR);
  c.pair(6, 1, 4, 7, 9, 6, HAIR).pair(7, 0, 4, 7, 0, 5, HAIR_DIM);
  c.box(-6, -1, -8, 6, 9, -7, HAIR).box(-4, -2, -8, 4, -2, -7, HAIR_DIM);
  c.paint((x, y, z, k) => (k !== HAIR ? null : (x * 3 + z * 2 + 90) % 7 === 0 ? HAIR_DIM : y > 8 && y < 11 && (x + z + 60) % 3 === 0 ? HAIR_LIT : null));
  // A side parting.
  c.box(2, 13, -4, 2, 13, 4, HAIR_DIM);
  face(c);
}
/** A pointed archer's cap with one long feather. */
function cap(c: Carve, s: Kit) {
  // The brim narrows to a beak in front and folds up behind.
  c.slab(10, 8, -8, 8, 3, s.deep);
  for (let i = 0; i < 4; i++) c.box(-5 + i * 1.5 | 0, 10, 9 + i, 5 - i * 1.5 | 0, 10, 9 + i, i === 3 ? s.metal : s.deep);
  c.box(-6, 11, -9, 6, 13, -9, s.deep).box(-5, 14, -9, 5, 14, -9, s.metal).pair(8, 11, -8, 9, 12, -2, s.deep).pair(9, 13, -8, 9, 13, -2, s.metal).pair(9, 11, -1, 9, 11, 3, s.deep);
  // The crown is pinched to a ridge that climbs towards the back.
  c.slab(11, 7, -8, 8, 3, s.metal);
  for (let y = 12; y <= 19; y++) c.slab(y, Math.max(1, 7 - Math.floor((y - 11) * 0.9)), -8, 8 - Math.floor((y - 11) * 1.4), y < 15 ? 2 : 1, s.cloth);
  c.paint((x, y, z, k) => (k !== s.cloth || y < 12 ? null : Math.abs(x) <= 0 ? s.light : (x + y * 2 + z + 90) % 6 === 0 ? s.deep : null));
  for (let i = 0; i <= 13; i++) {
    const y = 12 + Math.round(Math.sin((i / 13) * 2) * 7);
    c.box(10, y, 3 - i, 10, y + (i > 10 ? 1 : 2), 3 - i, i % 4 === 3 ? s.fold : s.scarf).set(10, y, 3 - i, s.stripe);
  }
  c.box(10, 11, 2, 10, 13, 4, s.metal).set(11, 12, 3, s.gem);
}
/** A band of metal leaves with a stone at the brow. */
function circlet(c: Carve, s: Kit) {
  for (let z = -8; z <= 8; z++)
    for (let x = -8; x <= 8; x++) if (8 - Math.abs(x) + 8 - Math.abs(z) >= 3 && Math.max(Math.abs(x), Math.abs(z)) === 8) c.box(x, 9, z, x, 10, z, s.metal);
  c.pair(7, 9, 6, 7, 10, 7, s.metal).pair(7, 9, -7, 7, 10, -6, s.metal);
  for (const x of [3, 5]) c.pair(x, 11, 8, x, 12 + (x === 3 ? 1 : 0), 8, s.metal).pair(x, 10, 9, x, 10, 9, s.stripe);
  c.box(-1, 9, 9, 1, 12, 9, s.metal).box(0, 13, 9, 0, 14, 9, s.metal).box(0, 10, 10, 0, 12, 10, s.gem).pair(1, 11, 10, 1, 11, 10, s.gem);
  // Leaves sweeping back from each temple.
  for (let i = 0; i < 3; i++) for (let k = 0; k <= 5; k++) c.pair(9, 9 + i * 2 + (k >> 1), 3 - i * 2 - k, 9, 10 + i * 2 + (k >> 1), 3 - i * 2 - k, k === 5 ? s.stripe : i % 2 ? s.light : s.metal);
  c.pair(9, 9, 3, 10, 10, 4, s.gem);
}
/** A fox mask pushed up onto the forehead. */
function mask(c: Carve, s: Kit): Carve {
  const rows = [
    'ww.........ww',
    'wrw.......wrw',
    'wrrw.....wrrw',
    'wwwwwwrwwwwww',
    'wwwwwwrwwwwww',
    'wbbwwwrwwwbbw',
    'wbgbwwwwwbgbw',
    'rwbbwwwwwbbwr',
    '.rrwwwwwwwrr.',
    '...wwwwwww...',
  ];
  const ink: Record<string, number> = { b: 0x1f1a30, r: s.scarf, w: s.mask, g: s.gem };
  rows.forEach((row, r) => {
    const y = 18 - r;
    const z = 9 - Math.floor((y - 9) / 3);
    [...row].forEach((ch, i) => ch in ink && c.box(i - 6, y, z - 1, i - 6, y, z, ink[ch]));
  });
  // Muzzle, whiskers, and a cord round the back with a tassel.
  c.box(-2, 10, 10, 2, 11, 10, s.mask).box(-1, 10, 11, 1, 11, 11, s.mask).box(0, 11, 12, 0, 11, 12, 0x1f1a30).pair(3, 10, 10, 4, 10, 10, s.scarf);
  c.pair(8, 11, -7, 8, 11, 6, s.scarf).box(-7, 11, -9, 7, 11, -9, s.scarf).pair(7, 11, -8, 8, 11, -7, s.scarf);
  return c.box(8, 7, -1, 9, 10, 0, s.scarf).box(8, 10, -1, 9, 11, 0, s.gem).box(8, 5, -1, 8, 6, -1, s.fold).box(9, 5, 0, 9, 6, 0, s.fold);
}
