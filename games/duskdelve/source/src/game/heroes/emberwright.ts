import type { Carve } from '../../engine/carve';
import { GLOW } from '../../engine/voxel';
import type { Look } from '../heroes';
import { hang, part, tuft } from './gear';

const SKIN = 0xd09a72;
const BLUSH = 0xb8654e;
const INK = 0x1f1a30;
const IRIS = 0xffd23a;
const SILVER = 0xe6deee;
const MIST = 0xbcafd0;
const SHADE = 0x9488b2;
const WAX = 0xfff2d4;
const DRIP = 0xe2cfa6;
const RED = 0xd9432f;
const LEATHER = 0x8a5a3c;
const BARK = 0x4e3028;

/** The cloth, trim and candle fire of one rarity. */
interface Garb {
  robe: number;
  light: number;
  deep: number;
  night: number;
  gold: number;
  pale: number;
  rust: number;
  panel: number;
  sash: number;
  flame: number;
  heart: number;
}
const PLAIN: Garb = {
  robe: 0x8246a8, light: 0xa86fd0, deep: 0x5a2f80, night: 0x3a2058, gold: 0xf6bd52, pale: 0xffe09a, rust: 0xb4742c,
  panel: 0xf6ead0, sash: 0x5a2f80, flame: 0xff8a2a + GLOW, heart: 0xffd86a + GLOW,
};
/** Common grey, Fine green, Rare blue and silver, Epic indigo, Relic black and gold; each burns its own colour. */
const GARBS: Garb[] = [
  { ...PLAIN, robe: 0x7f7a88, light: 0xb0aab8, deep: 0x57525f, night: 0x3a3644, gold: 0xb98a5a, pale: 0xdcb98a, rust: 0x7c5636, panel: 0xd8ccb4, sash: 0xa8563e },
  { ...PLAIN, robe: 0x2f8a5c, light: 0x7cd08c, deep: 0x1d5a42, night: 0x123a30, panel: 0xfff4d0, sash: 0xd9962f, flame: 0x3fd060 + GLOW, heart: 0xc8ffa0 + GLOW },
  { ...PLAIN, robe: 0x3a6cc4, light: 0x8fbcf2, deep: 0x284888, night: 0x1c2f5c, gold: 0xd5e0ea, pale: 0xffffff, rust: 0x8c9db4, panel: 0xc8d6f2, sash: 0x8fa8dc, flame: 0x3a9cff + GLOW, heart: 0xc0ecff + GLOW },
  { ...PLAIN, robe: 0x4e38b4, light: 0x8c78ee, deep: 0x33237c, night: 0x20154e, panel: 0xf0c8ee, sash: 0xc65ab8, flame: 0xe04cff + GLOW, heart: 0xffc4ff + GLOW },
  { ...PLAIN, robe: 0x3c3f56, light: 0x71769a, deep: 0x282a3e, night: 0x191a2a, gold: 0xffbe48, pale: 0xffe6a0, rust: 0xb8752a, panel: 0xb3222f, sash: 0xb3222f, flame: 0xff6a1a + GLOW, heart: 0xffe080 + GLOW },
];
const garb = (w?: { tier: number }) => (w ? GARBS[w.tier] : PLAIN);

/** Tallow: a candle-maker turned wizard, with a lit candle on a crooked hat. */
export function emberwright(look: Look) {
  const r = garb(look.armor);
  const h = garb(look.helm);
  const cut = look.armor?.cut;
  return {
    body: part('e-body', [0, 2, 0], (c) => {
      if (cut === 'Vest') apron(c, r);
      else if (cut === 'Plate') furnace(c, r);
      else if (cut === 'Coat') coat(c, r);
      else robe(c, r);
      // On one hip a bundle of spare candles or the worn charm, on the other a small spell book.
      if (look.charm) {
        const m = garb(look.charm);
        hang(c, look.charm, { trim: m.gold, gold: m.pale, rust: m.rust, gem: m.flame }, [7, 4, 3]);
      } else c.box(5, 2, 4, 5, 5, 4, WAX).box(6, 1, 3, 6, 5, 3, RED).box(7, 2, 2, 7, 5, 2, WAX).box(5, 4, 4, 5, 4, 4, r.rust).box(6, 4, 3, 6, 4, 3, r.rust).box(7, 4, 2, 7, 4, 2, r.rust);
      const cover = cut ? r.sash : 0x8f3a3a;
      c.box(-8, 2, 1, -6, 6, 4, cover).box(-8, 3, 1, -8, 5, 4, 0xf6ead0).box(-7, 4, 5, -7, 4, 5, r.gold).set(-6, 6, 4, r.gold).set(-6, 2, 4, r.gold);
      return cut === 'Mantle' ? waxen(c, r) : cut ? c : cape(c, r);
    }),
    head: part('e-head', [0, 10, 0], (c) => {
      skull(c, h);
      const kind = look.helm?.cut;
      return kind === 'Cap' ? nightcap(c, h) : kind === 'Hood' ? cowl(c, h) : kind === 'Circlet' ? candles(c, h) : hat(c, h, kind === 'Visor');
    }),
    lids: part('e-lids', [0, 0, -0.55], (c) => c.pair(3, 2, 7, 4, 5, 7, SKIN).pair(3, 3, 7, 4, 3, 7, INK)),
    arm: part('e-arm', [4.9, 9, 0], (c) => {
      if (cut === 'Vest') {
        // Linen sleeves pushed up past the elbow.
        c.box(-2, -4, -2, 2, 0, 2, WAX).box(-1, 1, -1, 1, 1, 1, WAX).box(-2, -2, -2, 2, -2, 2, r.sash).box(-3, -5, -3, 3, -4, 3, DRIP).box(-1, -6, -1, 2, -6, 2, SKIN);
        for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) c.box(x, -5, z, x, -4, z, -1);
        c.box(-1, 2, -1, 1, 2, 1, r.gold);
      } else {
        // Bell sleeves, dark inside.
        const hem = cut === 'Coat' ? r.sash : r.robe;
        c.box(-2, -2, -2, 2, 0, 2, r.robe).box(-1, 1, -1, 1, 1, 1, r.light).box(-2, -4, -2, 3, -3, 3, r.robe).box(-3, -5, -3, 3, -5, 3, hem).box(-3, -6, -3, 3, -6, 3, r.gold);
        c.box(-2, -6, -2, 2, -6, 2, r.night).box(0, -5, 3, 0, -3, 3, r.deep).box(3, -5, 0, 3, -3, 0, r.deep).box(-3, -5, 0, -3, -5, 0, r.deep);
        for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) c.box(x, -6, z, x, -5, z, -1);
      }
      if (cut === 'Plate') {
        // A saucer on each shoulder, with a stub of candle still burning.
        c.slab(0, 4, -3, 3, 2, r.rust).slab(1, 4, -4, 4, 2, r.gold).slab(2, 3, -3, 3, 1, r.pale).slab(3, 4, -4, 4, 3, r.gold);
        for (const [x, z] of [[4, 0], [0, 4], [0, -4]]) c.set(x, 0, z, r.gold);
        candle(c, 3, 3, 0, 4, r);
      }
      if (cut === 'Coat') c.box(-2, 1, -2, 3, 1, 2, r.gold).box(-1, 2, -1, 2, 2, 1, r.sash).set(3, 0, 0, r.gold).set(3, -1, -1, r.gold).set(3, -1, 1, r.gold).stamp(-4, ['f.f'], { f: r.flame });
      if (cut === 'Mantle') for (const [x, z, n] of [[3, 0, 4], [3, 2, 2], [3, -2, 3], [0, 3, 3], [2, 3, 1], [-2, 3, 2]]) c.box(x, 1 - n, z, x, 1, z, WAX).set(x, 1 - n, z, DRIP);
      return c.box(-1, -8, -1, 2, cut === 'Vest' ? -7 : -6, 2, SKIN).box(-1, -7, 2, 2, -7, 2, cut === 'Vest' ? LEATHER : BLUSH);
    }),
    legs: [1, -1].map((d) =>
      part('e-leg', [2.2 * d, 2, 0], (c) => {
        const shoe = cut ? r.rust : 0x5a3048;
        c.box(-1, -2, -1, 1, 1, 1, r.night).box(-2, -3, -2, 2, -2, 4, shoe).box(-2, -3, -2, 2, -3, 4, INK).box(-1, -2, 5, 1, -2, 5, shoe).box(-1, -1, 3, 1, -1, 3, r.gold);
        return cut === 'Plate' ? c.box(-2, -2, 4, 2, -2, 5, r.gold) : c;
      }),
    ),
    cloth: [
      {
        lift: 0.5,
        parts: [
          part('e-hair-top', [0, 10.4, -4], (c) => {
            for (let x = -6; x <= 6; x++) c.box(x, -6, -1, x, 0, 0, x % 3 === 0 ? MIST : x % 5 === 0 ? SHADE : SILVER);
            return c;
          }),
          part('e-hair-low', [0, -4, 0], (c) => {
            // Gathered into a tail with a gold tie.
            [6, 5, 5, 4, 3, 3, 2, 2, 1].forEach((w, i) => {
              for (let x = -w; x <= w; x++) c.box(x, -1 - i, -1, x, -1 - i, 0, i === 4 ? r.gold : (x + (i > 4 ? i : 0) + 30) % 3 === 0 ? MIST : SILVER);
            });
            return c;
          }),
        ],
      },
    ],
  };
}

// ------------------------------------------------------------------- robes

/** The bell of every robe: wide hem, narrow waist, deep folds. */
function skirt(c: Carve, r: Garb, lining = r.robe) {
  [8, 8, 7, 7, 6, 6, 5, 5, 5, 5, 5].forEach((w, y) => c.slab(y, w, 2 - w, w - 2, w > 6 ? 3 : 2, lining));
  c.paint((x, y, z) => (y < 6 && (Math.abs(x) === 5 || Math.abs(z) === 3) ? r.deep : null));
  c.paint((_x, y) => (y === 0 ? r.gold : y === 1 ? r.deep : null));
}
function robe(c: Carve, r: Garb) {
  skirt(c, r);
  // Front panel, piping, an embroidered flame.
  c.stamp(5, ['gcccg', 'gcfcg', 'gcffg', 'gfhfg', 'gcccg', 'ggggg'], { g: r.gold, c: r.panel, f: 0xf07a3a, h: r.pale }, 1, 1);
  c.stamp(10, ['gcccg', 'gcccg', 'gcccg'], { g: r.gold, c: r.panel });
  // Sash with a glowing clasp.
  c.slab(6, 6, -4, 4, 2, r.night).slab(7, 6, -4, 4, 2, r.deep).box(-1, 6, 5, 1, 7, 5, r.gold).set(0, 6, 5, r.heart).set(0, 7, 5, r.heart);
}
/** Shoulder cape with a scalloped rim and a brooch. */
function cape(c: Carve, r: Garb): Carve {
  c.slab(8, 7, -5, 5, 3, r.gold).paint((x, y, z, k) => (y === 8 && k === r.gold && (x + z + 40) % 3 === 0 ? -1 : null));
  c.slab(9, 7, -5, 5, 3, r.deep).slab(10, 6, -5, 5, 2, r.deep).slab(11, 5, -4, 4, 1, r.light);
  return c.box(-1, 9, 6, 1, 10, 6, r.gold).set(0, 9, 6, r.flame).set(0, 10, 6, r.flame).box(-1, 7, 5, 1, 8, 5, r.panel);
}
function apron(c: Carve, r: Garb) {
  // The candle-maker's working clothes: skirt, waistcoat, and a waxed apron.
  skirt(c, r);
  c.slab(6, 6, -4, 4, 2, BARK).slab(7, 6, -4, 4, 2, LEATHER);
  for (let y = 8; y <= 11; y++) c.slab(y, y < 11 ? 6 : 5, -4, 4, 2, y === 11 ? WAX : r.robe);
  c.pair(6, 8, -2, 6, 10, 2, r.light).box(-1, 8, 4, 1, 11, 4, WAX).pair(2, 8, 5, 2, 10, 5, r.gold);
  c.box(-2, 11, 4, 2, 11, 5, r.sash).box(-1, 10, 5, 1, 10, 5, r.sash).set(0, 10, 6, r.flame);
  c.stamp(7, ['lllllllll', 'lwwwwwwwl', 'lwwwwwwwl', 'lwlllllwl', 'lwlwwwlwl', 'lwlllllwl', 'wwwwwwwww'], { l: LEATHER, w: 0xb98254 }, 1, 1);
  // Dribbles down the front, and tools in the pocket.
  c.box(-3, 5, 7, -3, 6, 7, WAX).box(3, 4, 7, 3, 6, 7, WAX).set(3, 4, 7, DRIP);
  for (const [x, k, t] of [[-2, WAX, r.flame], [0, r.gold, r.pale], [2, WAX, r.flame]]) c.box(x, 4, 8, x, 6, 8, k).set(x, 7, 8, t);
  c.pair(3, 8, 5, 3, 10, 5, LEATHER).pair(3, 11, -3, 4, 11, 4, LEATHER);
}
function furnace(c: Carve, r: Garb) {
  // Robe with plated panels, and a grate over the fire in her chest.
  skirt(c, r);
  c.stamp(5, ['ggggg', 'gpppg', 'ggggg', 'gpppg', 'ggggg', '.ggg.'], { g: r.gold, p: r.deep }, 1, 1);
  c.pair(6, 2, -1, 8, 5, 2, r.gold).pair(8, 3, 0, 8, 4, 1, r.pale);
  c.slab(6, 6, -4, 5, 2, r.rust);
  for (let y = 7; y <= 11; y++) c.slab(y, y > 10 ? 6 : 7, -5, 5, 3, y === 7 || y === 11 ? r.gold : y === 8 ? r.deep : r.light);
  c.stamp(11, ['..ggggg..', '.gFhFhFg.', 'ggFhFhFgg', '.gFhFhFg.', '..ggggg..'], { g: r.gold, F: r.rust, h: r.heart }, 1, 1);
  c.pair(6, 9, 5, 6, 9, 5, r.pale).box(0, 9, 6, 0, 10, 7, r.flame);
  // Collar, and a pipe stack on her back.
  c.slab(12, 5, -4, 4, 2, r.gold).pair(3, 5, -7, 4, 12, -6, r.rust).pair(3, 12, -7, 4, 12, -6, r.gold);
}
function coat(c: Carve, r: Garb) {
  // A magister's coat, open over a pale robe.
  skirt(c, r);
  for (let y = 0; y <= 5; y++) {
    const w = 3 - (y >> 1);
    c.stamp(y, ['g' + 'p'.repeat(w * 2 + 1) + 'g'], { p: r.panel, g: r.gold });
  }
  c.stamp(4, ['.f.', 'fhf', '.f.'], { f: r.sash, h: r.gold });
  c.slab(6, 6, -4, 4, 2, r.sash).slab(7, 6, -4, 4, 2, r.night).box(-1, 6, 5, 1, 7, 5, r.gold).set(0, 6, 6, r.flame);
  for (let y = 8; y <= 10; y++) c.slab(y, 6, -4, 5, 2, r.robe);
  c.stamp(10, ['gssspsssg', '.gssgssg.', '..gsgsg..'], { g: r.gold, s: r.sash, p: r.panel });
  // Runes along the hem.
  c.paint((x, y, z, k) => (y === 1 && k === r.deep && (x + z + 60) % 4 === 0 ? r.flame : null));
  // A tall collar that frames the hair.
  c.slab(11, 7, -6, 3, 3, r.robe).pair(7, 11, -5, 8, 14, 1, r.robe).pair(7, 15, -5, 8, 15, 1, r.gold).pair(8, 12, 2, 8, 13, 2, r.gold).pair(7, 12, -4, 7, 14, 0, r.sash);
}
/** A mantle that has had candles melted over it for years. */
function waxen(c: Carve, r: Garb): Carve {
  for (let y = 10; y >= 1; y--) {
    const w = y > 7 ? 7 : 8;
    c.box(-w, y, -7, w, y, -6, r.robe);
  }
  // Stars on the back, and a hem of points.
  c.paint((x, y, z, k) => (z > -6 || k !== r.robe ? null : y === 1 && (x + 40) % 3 === 0 ? -1 : y === 2 ? r.gold : (x * 5 + y * 3 + 60) % 13 === 0 ? r.pale : Math.abs(x) === 5 ? r.deep : null));
  c.slab(8, 8, -6, 6, 3, r.gold).slab(9, 8, -6, 6, 3, r.robe).slab(10, 8, -6, 6, 4, r.light).slab(11, 6, -5, 6, 2, r.sash);
  c.paint((x, y, z, k) => (y === 9 && k === r.robe && (x + z + 40) % 4 === 0 ? r.deep : null));
  // Runs of wax of every length around the rim.
  const runs = [2, 0, 3, 1, 0, 4, 1, 2, 0, 3, 0, 1, 2];
  for (let x = -6; x <= 6; x++) {
    const n = runs[x + 6];
    const z = Math.abs(x) > 5 ? 5 : 6;
    if (n && Math.abs(x) > 1) c.box(x, 11 - n, z, x, 10, z + (n > 2 ? 1 : 0), WAX).set(x, 10 - n, z, DRIP);
  }
  for (const [z, n] of [[-4, 3], [-2, 1], [0, 4], [2, 2]]) c.pair(8, 11 - n, z, 8, 10, z, WAX).pair(8, 10 - n, z, 8, 10 - n, z, DRIP);
  // A crescent clasp around a flame.
  return c.stamp(11, ['.ggg.', 'gg.gg', 'g...g', 'gg.gg'], { g: r.gold }, 1, 1).box(0, 9, 7, 0, 10, 8, r.flame).set(0, 9, 8, r.heart);
}

// -------------------------------------------------------------------- hats

/** A stub of wax with a flame on it; `h` is its height. */
function candle(c: Carve, x: number, y: number, z: number, h: number, g: Garb) {
  c.box(x, y, z, x + 1, y + h - 1, z + 1, WAX).set(x + 1, y + h - 2, z + 1, DRIP).set(x, y, z + 1, DRIP);
  c.box(x, y + h, z, x + 1, y + h + 1, z + 1, g.flame).set(x, y + h, z + 1, g.heart).set(x + 1, y + h, z, g.heart).set(x, y + h + 2, z, g.flame);
}
function skull(c: Carve, g: Garb) {
  for (let y = 0; y <= 8; y++) c.slab(y, y ? 6 : 5, -5, y ? 6 : 5, 1, SKIN);
  // Long hair: a shell at the back and thick locks beside the face.
  for (let y = -1; y <= 9; y++) c.slab(y, 7, -7, 2, 2, SILVER);
  streak(c);
  c.pair(6, -3, 3, 7, 8, 6, SILVER).pair(7, -2, 4, 7, 7, 4, MIST).pair(6, -5, 4, 7, -4, 6, MIST).pair(6, -2, 7, 6, 6, 7, SILVER);
  c.pair(5, -3, 3, 8, -2, 7, g.gold).pair(7, -3, 7, 7, -3, 7, g.rust);
  c.stamp(5, [
    '.KK.....KK.',
    '.WK.....WK.',
    '.KG.....KG.',
    'pGG.m.m.GGp',
    '.....m.....',
  ], { K: INK, W: 0xffffff, G: IRIS, p: BLUSH, m: 0x6e2f28 });
  c.stamp(7, ['.ss.....ss.'], { s: SILVER });
  c.stamp(8, ['ssmsssssmss', 'ssss...s...', 'sm.........'], { s: SILVER, m: MIST }, 1, 1);
}
function streak(c: Carve) {
  c.paint((x, _y, z, k) => (k === SILVER && (x + z + 40) % 4 === 0 ? MIST : k === SILVER && (x - z + 40) % 7 === 0 ? SHADE : null));
}
/** The crooked hat; the finer ones come with brass goggles on the band. */
function hat(c: Carve, h: Garb, goggles: boolean): Carve {
  // Brim, dark below and piped at the edge.
  c.slab(9, 10, -11, 9, 6, h.night).slab(10, 11, -12, 10, 6, h.deep);
  c.paint((x, y, z) => (y === 10 && 11 - Math.abs(x) + Math.min(z + 12, 10 - z) >= 8 && Math.abs(x) < 11 && z > -12 && z < 10 ? h.robe : null));
  // The crown leans back as it climbs, creased where it bends.
  const crown: [number, number, number][] = [[6, -7, 0], [6, -7, 0], [6, -7, 0], [6, -7, 0], [5, -7, 0], [5, -7, 0], [5, -8, 0], [4, -7, 0], [4, -8, 0], [3, -7, 0]];
  crown.forEach(([w, z], i) => c.slab(11 + i, w, z, z + w * 2, w > 4 ? 2 : 1, i === 4 || i === 7 ? h.deep : i % 3 === 2 ? h.light : h.robe));
  // Hat band, clasp, a stitched patch, and stars.
  c.paint((_x, y, z, k) => (z > -12 && (y === 11 || y === 12) && (k === h.robe || k === h.light) ? (y === 11 ? h.rust : h.gold) : null));
  if (!goggles) c.box(-1, 11, 6, 1, 13, 6, h.gold).box(0, 11, 7, 0, 12, 7, h.flame).set(0, 13, 6, h.pale);
  if (!goggles) c.stamp(17, ['...g...', '..ggg..', '...g...'], { g: h.pale });
  if (!goggles) c.box(4, 14, 1, 5, 16, 3, 0xd8744a).set(5, 16, 1, 0xf6ead0).set(5, 14, 3, 0xf6ead0).set(4, 15, 3, 0xf6ead0);
  for (const [x, y, z] of [[-6, 13, -3], [-5, 16, -5], [6, 14, -5], [4, 18, -5]]) c.set(x, y, z, h.pale);
  c.stamp(16, ['g...g', '..g..', '.....', 'g...g'], { g: h.pale }, -1);
  // A thick candle on the tip, dripping wax over the hat.
  c.slab(21, 3, -7, -1, 1, WAX).box(-1, 22, -5, 1, 26, -3, WAX).box(-1, 22, -5, -1, 25, -5, DRIP).box(1, 22, -5, 1, 24, -5, DRIP);
  c.box(3, 19, -4, 4, 21, -3, WAX).box(4, 18, -4, 4, 18, -4, WAX).box(-1, 17, -1, 0, 21, 0, WAX).set(0, 16, 0, DRIP).box(-4, 20, -5, -4, 21, -4, WAX).box(-2, 24, -4, -2, 25, -4, WAX);
  c.set(0, 27, -4, INK).box(-1, 28, -5, 1, 29, -3, h.flame).box(0, 28, -3, 0, 29, -3, h.heart).box(0, 30, -4, 0, 31, -4, h.flame).box(0, 28, -4, 0, 30, -4, h.heart);
  if (goggles) {
    c.pair(1, 11, 7, 5, 15, 8, h.gold).pair(2, 12, 9, 4, 14, 9, 0x2a3550).pair(3, 12, 9, 4, 12, 9, 0x55709c).box(2, 14, 9, 2, 14, 9, h.heart).box(-4, 14, 9, -4, 14, 9, h.heart).box(-1, 13, 7, 1, 13, 8, h.rust);
    for (const [x, y] of [[1, 11], [5, 11], [1, 15], [5, 15]]) c.pair(x, y, 7, x, y, 8, -1);
    // A crescent moon above, and a feather of flame at the side.
    c.stamp(19, ['.gg', 'g..', 'g..', '.gg'], { g: h.pale }, 1, 1);
    c.pair(7, 11, 1, 8, 13, 3, h.gold).pair(9, 12, 2, 9, 12, 2, h.flame);
  }
  return c;
}
/** A knitted stocking cap that flops to one side, with a little lamp for a bobble. */
function nightcap(c: Carve, g: Garb): Carve {
  for (let y = 9; y <= 11; y++) c.slab(y, y === 10 ? 9 : 8, y === 10 ? -9 : -8, y === 10 ? 9 : 8, 3, g.panel);
  tuft(c, g.panel);
  const knit = (y: number) => (y % 3 === 0 ? g.sash : y % 3 === 1 ? g.robe : g.light);
  [[7, -7, 7], [7, -7, 7], [6, -6, 6], [5, -6, 5], [4, -5, 4]].forEach(([w, a, b], i) => c.slab(12 + i, w, a, b, 2, knit(i)));
  // The long end: up over the crown, then down past the ear.
  [[1, 17, 3], [3, 17, 3], [5, 17, 3], [7, 16, 2], [8, 15, 2], [9, 13, 2], [10, 11, 2], [10, 9, 1], [10, 7, 1]].forEach(([x, y, w], i) => c.box(x - w, y - 1, -w, x + (w > 1 ? 1 : w), y + 1, w - 1, knit(i)));
  c.box(9, 1, -2, 12, 5, 1, g.flame).box(9, 5, -2, 12, 5, 1, g.gold).box(9, 1, -2, 12, 1, 1, g.gold).box(10, 6, -1, 11, 6, 0, g.gold).box(10, 2, 2, 11, 4, 2, g.heart);
  // A candle in a saucer pinned to the front.
  c.box(-5, 14, 2, -1, 15, 6, g.gold).box(-4, 16, 3, -2, 19, 5, WAX).box(-2, 17, 5, -2, 18, 5, DRIP).box(-5, 13, 6, -5, 15, 6, WAX);
  return c.box(-4, 20, 3, -2, 22, 5, g.flame).box(-3, 20, 5, -3, 21, 5, g.heart).box(-3, 23, 4, -3, 24, 4, g.flame);
}
/** A deep cowl, with two candles stuck on it like horns. */
function cowl(c: Carve, g: Garb): Carve {
  for (let y = -3; y <= 9; y++) c.pair(8, y, -7, 9, y, y < 0 ? 4 : 6, g.robe).box(-8, y, -9, 8, y, -8, g.robe);
  c.slab(10, 9, -9, 8, 3, g.robe).slab(11, 9, -9, 8, 5, g.robe).slab(12, 8, -9, 7, 4, g.robe).slab(13, 6, -9, 6, 3, g.robe).slab(14, 4, -9, 4, 2, g.robe).slab(15, 2, -10, 1, 1, g.robe).slab(14, 2, -12, -9, 1, g.deep);
  c.paint((x, y, z, k) => (k !== g.robe ? null : (y * 2 + Math.abs(x) + z + 60) % 7 === 0 ? g.deep : (x * 5 + y * 3 + z * 7 + 200) % 23 === 0 ? g.pale : null));
  // Stitched hem with a watchful eye at the brow.
  c.pair(8, -2, 7, 9, 9, 7, g.gold).box(-8, 9, 8, 8, 10, 9, g.gold).pair(8, 9, 8, 8, 9, 9, -1);
  for (let x = -6; x <= 6; x += 2) c.set(x, 9, 10, g.sash);
  c.box(-3, 11, 9, 3, 12, 9, g.pale).box(-1, 10, 9, 1, 13, 9, g.pale).box(-1, 11, 10, 1, 12, 10, g.flame).set(0, 11, 11, g.night).set(0, 12, 11, g.night);
  // Horns of wax that have run down the cloth.
  for (const x of [-7, 5]) {
    c.box(x, 11, -1, x + 2, 16, 1, WAX).box(x + 1, 10, 2, x + 1, 13, 2, WAX).set(x + 1, 9, 2, DRIP).box(x, 12, 1, x, 14, 1, DRIP);
    c.box(x, 17, -1, x + 2, 19, 1, g.flame).box(x + 1, 17, 1, x + 1, 18, 1, g.heart).box(x + 1, 20, 0, x + 1, 21, 0, g.flame);
  }
  return c;
}
/** No hat at all: a ring of lit candles on her hair. */
function candles(c: Carve, g: Garb): Carve {
  c.slab(9, 7, -7, 7, 2, SILVER).slab(10, 7, -7, 6, 2, SILVER).slab(11, 6, -6, 5, 2, SILVER).slab(12, 4, -5, 3, 1, SILVER);
  streak(c);
  for (let z = -8; z <= 8; z++)
    for (let x = -8; x <= 8; x++) {
      const edge = 16 - Math.abs(x) - Math.abs(z);
      if (edge >= 3 && (Math.max(Math.abs(x), Math.abs(z)) === 8 || edge === 3)) c.set(x, 10, z, g.rust).set(x, 11, z, g.gold);
    }
  // Tallest at the brow, each in its own cup.
  const spots: [number, number, number][] = [[-1, 7, 7], [4, 6, 5], [-6, 6, 5], [7, 0, 4], [-9, 0, 4], [6, -7, 3], [-7, -7, 3], [-1, -9, 3]];
  for (const [x, z, n] of spots) {
    c.box(x - 1, 12, z - 1, x + 2, 12, z + 2, g.gold);
    candle(c, x, 13, z, n, g);
  }
  return c.box(-1, 9, 9, 1, 11, 9, g.pale).box(0, 9, 10, 0, 11, 10, g.flame).pair(3, 9, 8, 3, 9, 8, g.pale).pair(5, 9, 7, 5, 9, 8, g.pale).pair(8, 8, 2, 8, 9, 2, g.pale).pair(8, 7, 2, 8, 7, 2, g.flame);
}
