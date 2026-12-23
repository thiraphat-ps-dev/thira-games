import type { Carve } from '../../engine/carve';
import { GLOW } from '../../engine/voxel';
import { part as plain } from '../heroes/gear';
import type { Build, Part } from '../models';

// Bosses are drawn nearly twice as large, so their voxels are smaller to match:
// one of these is 0.4 of an ordinary voxel.
const part = (...a: Parameters<typeof plain>): Part => ({ ...plain(...a), grain: 0.6 });

const grain = (x: number, y: number, z: number) => (((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) >>> 0) % 97;
const INK = 0x1a1218;
const GOLD = 0xe0ac48;
const PALE = 0xffdf96;

// ----------------------------------------------------------------- rootjaw

const BARK = 0x74502f;
const RIDGE = 0x936a40;
const GROOVE = 0x4d3320;
const MOSS = 0x6ca445;
const FERN = 0x9ad066;

/** Vertical bark: ridges and grooves that wander as they climb. */
const bark = (c: Carve) =>
  c.paint((x, y, z, k) => {
    if (k !== BARK) return null;
    const n = (x * 2 + z * 3 + Math.round(Math.sin(y * 0.5 + x) * 1.4) + 200) % 7;
    return n === 0 ? GROOVE : n === 3 || grain(x, y, z) < 6 ? RIDGE : null;
  });
/** A blocky crown of leaves with blossom in it. */
function crown(c: Carve, x: number, y: number, z: number, r: number, k: number, lit: number, dark: number, bloom: number) {
  for (let j = -r + 1; j <= r - 1; j++) {
    const w = Math.round(r * Math.sqrt(1 - ((j / r) ** 2) * 0.75));
    for (let a = -w; a <= w; a++)
      for (let b = -w; b <= w; b++) {
        if (w - Math.abs(a) + w - Math.abs(b) < 2) continue;
        // Leaves come in clumps three voxels wide, and whole clumps are missing or proud.
        const q = grain(Math.floor((x + a) / 3) + 9, Math.floor((y + j) / 3) + 9, Math.floor((z + b) / 3) + 9);
        const rim = Math.max(Math.abs(a), Math.abs(b)) >= w - 1 || j >= r - 2;
        if (rim && q < 42) continue;
        const n = grain(x + a, y + j, z + b);
        c.set(x + a, y + j, z + b, n > 93 && q > 50 ? bloom : q > 74 ? lit : q < 30 || j < -r * 0.4 ? dark : (((y + j) % 3) + 3) % 3 === 2 && j > 0 ? lit : k);
      }
  }
}

/** The stump that was there before the ruins, and means to outlast them. */
export function rootjaw(): Build {
  return {
    kind: 'beast',
    scale: 1.9,
    body: part('rootjaw', [0, 2, 0], (c) => {
      for (let y = 0; y <= 22; y++) {
        const w = y < 3 ? 19 - (y === 0 ? 1 : 0) : y > 18 ? 17 : 18;
        c.slab(y, w, 3 - w, w - 3, 7, BARK);
      }
      bark(c);
      // Cut top: pale rings, a split, moss creeping in from one side.
      c.slab(23, 16, -13, 13, 7, 0xd2a468).paint((x, y, z) => (y !== 23 ? null : Math.round(Math.hypot(x, z * 1.1)) % 4 === 0 ? 0xa67a48 : null));
      for (let i = 0; i < 12; i++) c.set(3 + (i >> 1), 23, i - 2 + (i % 2), GROOVE);
      c.paint((x, y, z, k) => (y >= 21 && z < -2 && x > -4 && grain(x, y, z) < 78 ? (grain(x, y, z) < 30 ? FERN : MOSS) : k === BARK && y < 4 && grain(x, y, z) < 26 ? MOSS : null));
      // The mouth: a wound right across the trunk, lit from below, with stakes for teeth.
      const F = 15;
      c.box(-15, 3, F - 3, 15, 11, F + 2, -1);
      for (let x = -14; x <= 14; x++) for (let y = 3; y <= 11; y++) c.set(x, y, F - 5, y < 6 && Math.abs(x) < 9 ? 0xc8501e + (y === 3 ? GLOW : 0) : 0x2a121c).set(x, y, F - 4, y === 3 && Math.abs(x) < 8 ? 0xff8a3a + GLOW : -1);
      c.box(-6, 3, F - 4, 6, 4, F - 1, 0xb8405a).box(0, 4, F - 4, 0, 5, F - 1, 0x8a2a44);
      for (let x = -15; x <= 15; x++) {
        c.box(x, 1, F - 4, x, 2, F + 1, GROOVE).box(x, 12, F - 4, x, 13, F + 2, x % 4 ? RIDGE : GROOVE);
      }
      for (let i = 0; i < 8; i++) {
        const x = -14 + i * 4;
        const n = [5, 3, 4, 3, 3, 4, 3, 5][i];
        c.box(x, 12 - n, F - 1, x + 1, 12, F + 1, 0xf3e6c4).box(x, 11 - n, F, x, 12 - n, F, 0xfffaf0);
        if (i < 7) c.box(x + 2, 3, F - 1, x + 3, 2 + [3, 4, 2, 3, 2, 4, 3][i], F, 0xe2cfa0);
      }
      // Eyes sunk under a brow of root.
      for (const d of [1, -1]) {
        for (let x = 4; x <= 13; x++) {
          const top = 19 + Math.round((x - 4) * 0.35);
          c.box(x * d, 14, F - 2, x * d, 18, F, INK).box(x * d, top, F - 2, x * d, top + 2, F + 3, x % 3 ? GROOVE : BARK);
        }
        c.box(Math.min(6 * d, 11 * d), 14, F, Math.max(6 * d, 11 * d), 17, F, 0xffcf3a + GLOW).box(Math.min(8 * d, 9 * d), 14, F + 1, Math.max(8 * d, 9 * d), 16, F + 1, 0x3a1410);
      }
      c.box(-2, 14, F - 1, 2, 17, F + 1, BARK).box(-1, 14, F + 2, 1, 15, F + 3, RIDGE);
      // Knots, shelf fungus, a lantern someone lost.
      c.box(-19, 8, -4, -17, 13, 1, GROOVE).box(-20, 9, -3, -19, 12, 0, 0x2a1a14);
      for (const [y, z, w] of [[6, -8, 4], [10, -6, 5], [15, -9, 3]]) c.box(17, y, z, 21, y + 1, z + w, 0xe0895a).box(17, y + 2, z, 20, y + 2, z + w, 0xffc79a);
      return c.box(-21, 16, 5, -17, 16, 5, GROOVE).box(-22, 10, 4, -20, 14, 6, 0xffc85a + GLOW).box(-22, 15, 4, -20, 15, 6, GOLD).box(-22, 9, 4, -20, 9, 6, GOLD);
    }),
    legs: [1, -1].flatMap((d) =>
      [5, 0, -5].map((z, i) =>
        part(`rootjaw-root${d}${i}`, [6 * d, 2.4, z * 0.9], (c) => {
          const out = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, k: number) => c.box(Math.min(x0 * d, x1 * d), y0, z0, Math.max(x0 * d, x1 * d), y1, z1, k);
          out(-2, -2, -3, 5, 4, 3, BARK);
          out(4, -4, -2, 9, 1, 2, BARK);
          out(8, -6, -2, 12, -3, 1, BARK);
          bark(c);
          out(12, -6, -1, 15, -5, 0, GROOVE);
          out(8, -6, 2, 10, -6, 5, GROOVE);
          return out(3, 5, -2, 5, 5, 1, MOSS);
        }),
      ),
    ),
    cloth: [
      {
        lift: -0.16,
        rest: -0.03,
        wag: 0.05,
        parts: [
          part('rootjaw-tree', [-4.4, 11, -1.6], (c) => {
            c.box(-2, -1, -2, 2, 10, 2, BARK).box(3, 5, -1, 6, 7, 1, BARK);
            bark(c);
            crown(c, -1, 16, 0, 9, 0x5a9a40, 0x8cc858, 0x3f7a34, 0xffb4d4);
            crown(c, 9, 9, 1, 5, 0x5a9a40, 0x8cc858, 0x3f7a34, 0xffb4d4);
            return c;
          }),
        ],
      },
      {
        lift: -0.2,
        rest: -0.02,
        wag: 0.07,
        parts: [
          part('rootjaw-sapling', [5, 11, 0.8], (c) => {
            c.box(-1, -1, -1, 1, 6, 1, BARK);
            bark(c);
            crown(c, 0, 11, 0, 7, 0x86b846, 0xbcdc66, 0x5a8c36, 0xfff0a0);
            return c;
          }),
        ],
      },
    ],
  };
}

// ---------------------------------------------------------------- forgemaw

const IRON = 0x6a5860;
const HULL = 0x8d7880;
const SOOT = 0x41333a;
const LAVA = 0xff6420 + GLOW;
const HOT = 0xffb03a + GLOW;
const ORANGE = 0xf2762a;
const BRASS = 0xd89a40;

const cast = (c: Carve) => c.paint((x, y, z, k) => (k !== IRON ? null : grain(x, y, z) < 7 ? HULL : grain(x, y, z) > 90 ? SOOT : null));

/** A furnace that got up and went looking for fuel. */
export function forgemaw(): Build {
  const upper = (c: Carve) => {
    // Shoulder ball under a studded cap, then a piston for an arm.
    c.slab(-2, 7, -7, 7, 4, BRASS);
    for (let y = -1; y <= 4; y++) c.slab(y, y > 3 ? 6 : 7, y > 3 ? -6 : -7, y > 3 ? 6 : 7, 4, IRON);
    cast(c);
    c.slab(5, 4, -4, 4, 2, HULL).box(-1, 6, -1, 1, 8, 1, SOOT).box(-1, 9, -1, 1, 9, 1, HOT);
    for (const [x, z] of [[4, 6], [-4, 6], [4, -6], [-4, -6]]) c.set(x, 1, z, PALE);
    c.box(-3, -14, -3, 3, -3, 3, SOOT).box(-4, -6, -4, 4, -5, 4, BRASS).box(-4, -12, -4, 4, -11, 4, BRASS).pair(5, -13, 0, 6, -3, 1, HULL);
  };
  return {
    kind: 'biped',
    scale: 1.85,
    body: part('forgemaw-body', [0, 4, 0], (c) => {
      const widths = [12, 13, 14, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 16, 17, 17, 18, 18, 18, 18, 18, 17, 17, 16, 15, 13];
      widths.forEach((w, y) => c.slab(y, w, 6 - w, w - 6, w > 16 ? 5 : 4, IRON));
      cast(c);
      // Hoops with rivets.
      for (const y of [2, 14, 23]) c.paint((x, yy, z, k) => (yy === y || yy === y + 1 ? (k === -1 ? null : yy === y ? BRASS : (x + z + 60) % 5 === 0 ? PALE : BRASS) : null));
      // The grate: a door frame, a bed of coals, bars across it.
      const F = 9;
      c.box(-10, 3, F - 1, 10, 14, F + 1, SOOT).box(-8, 5, F - 2, 8, 12, F + 1, -1).box(-8, 5, F - 4, 8, 12, F - 3, 0x9e2f14);
      for (let x = -8; x <= 8; x++) {
        const n = 2 + (grain(x, 3, 7) % 5);
        c.box(x, 5, F - 3, x, 4 + n, F - 3, ORANGE).box(x, 5, F - 2, x, 4 + (n >> 1), F - 2, grain(x, 9, 1) < 60 ? LAVA : HOT);
      }
      for (const x of [-6, -2, 2, 6]) c.box(x, 5, F, x, 12, F + 1, IRON);
      c.box(-8, 8, F, 8, 8, F, HULL).pair(10, 4, F + 2, 10, 5, F + 2, PALE).pair(10, 12, F + 2, 10, 13, F + 2, PALE).box(-3, 14, F + 1, 3, 15, F + 3, BRASS);
      // Slag dribbling from the sill.
      for (const [x, n] of [[-7, 3], [-3, 5], [1, 2], [5, 4]]) c.box(x, 4 - n, F + 2, x + 1, 4, F + 2, ORANGE).box(x, 4 - n, F + 3, x, 5 - n, F + 3, HOT);
      // Cracks where the heat gets out.
      for (const d of [1, -1]) for (const [x, y] of [[14, 20], [13, 19], [13, 18], [12, 17], [14, 21], [11, 18]]) { let z = 20; while (z > 0 && c.get(x * d, y, z) < 0) z--; c.set(x * d, y, z, LAVA); }
      // Two chimneys at the back, one bent, and a coal hopper between them.
      c.box(-13, 24, -9, -8, 36, -4, SOOT).box(-14, 35, -10, -7, 37, -3, BRASS).box(-12, 37, -8, -9, 38, -5, LAVA);
      c.box(8, 24, -9, 13, 30, -4, SOOT).box(9, 31, -9, 14, 33, -4, IRON).box(9, 33, -10, 15, 35, -3, BRASS).box(10, 35, -8, 13, 36, -5, LAVA);
      c.box(-6, 10, -14, 6, 22, -11, SOOT).box(-7, 22, -15, 7, 23, -10, BRASS);
      for (let x = -5; x <= 5; x++) for (let z = -14; z <= -11; z++) c.box(x, 23, z, x, 23 + (grain(x, 2, z) % 4), z, grain(x, 5, z) < 25 ? ORANGE : INK);
      return c;
    }),
    head: part('forgemaw-head', [0, 14.2, 1.6], (c) => {
      // A helmet like an anvil, and a bucket for a jaw.
      for (let y = 4; y <= 14; y++) c.slab(y, 9, -8, 8, 3, IRON);
      c.slab(15, 8, -7, 7, 3, HULL).box(-1, 12, -8, 1, 17, 8, BRASS);
      for (let y = -2; y <= 3; y++) c.slab(y, 10, -4, 10, 3, y === 3 ? BRASS : SOOT);
      cast(c);
      c.box(-7, 3, 3, 7, 4, 9, ORANGE).box(-6, 4, 5, 6, 4, 9, HOT);
      for (const x of [-8, -4, 0, 4, 8]) c.box(x - 1, 2, 10, x, x % 8 ? 4 : 3, 10, 0xe8dccc);
      c.stamp(14, [
        'ss...........ss',
        'sssss.....sssss',
        '.kksss...ssskk.',
        '.khhkk...kkhhk.',
        '.khhhk...khhhk.',
        '..kkk.....kkk..',
      ], { s: SOOT, k: INK, h: HOT });
      c.stamp(14, ['ss...........ss', 'sssss.....sssss', '...sss...sss...'], { s: SOOT }, 1, 1);
      // Horns bent out of rebar.
      return c.pair(9, 10, -2, 12, 13, 1, SOOT).pair(12, 12, -2, 15, 15, 1, IRON).pair(14, 15, -1, 16, 19, 1, HULL).pair(15, 20, 0, 16, 22, 0, PALE);
    }),
    // One arm ends in a hammer, the other in a claw.
    arm: part('forgemaw-claw', [9.4, 13, 0], (c) => {
      upper(c);
      c.box(-5, -20, -5, 5, -15, 5, IRON).box(-5, -17, -5, 5, -17, 5, BRASS);
      cast(c);
      for (const x of [-4, 3]) c.box(x, -26, 3, x + 1, -20, 6, HULL).box(x, -28, 2, x + 1, -25, 4, PALE);
      return c.box(-1, -26, -6, 1, -20, -4, HULL).box(-1, -28, -4, 1, -26, -2, PALE).box(-2, -21, -2, 2, -21, 2, LAVA);
    }),
    armR: part('forgemaw-hammer', [9.4, 13, 0], (c) => {
      upper(c);
      c.box(-7, -26, -9, 7, -15, 9, IRON).box(-8, -26, -9, 8, -15, -8, BRASS).box(-8, -26, 8, 8, -15, 9, BRASS);
      cast(c);
      for (const y of [-26, -15]) for (const z of [-9, 9]) for (const x of [-8, 8]) c.set(x, y, z, -1);
      // The faces are still red from the last thing it hit.
      return c.box(-5, -24, 10, 5, -17, 10, ORANGE).box(-3, -22, 11, 3, -19, 11, HOT).box(-5, -24, -10, 5, -17, -10, ORANGE).pair(8, -22, -4, 8, -19, 4, SOOT).pair(9, -21, -2, 9, -20, 2, LAVA);
    }),
    legs: [1, -1].map((d) =>
      part('forgemaw-leg', [3.6 * d, 4, 0], (c) => {
        c.box(-3, -5, -3, 3, 2, 3, SOOT).box(-4, -3, -4, 4, -2, 4, BRASS).box(-5, -10, -5, 5, -5, 6, IRON);
        cast(c);
        return c.box(-5, -10, 7, 5, -7, 8, HULL).box(-5, -10, -5, 5, -10, 8, INK).box(-3, -6, 7, 3, -6, 7, PALE);
      }),
    ),
  };
}

// --------------------------------------------------------------- palelight

const NIGHT = 0x35456c;
const SLATE = 0x526794;
const DUSK = 0x222c48;
const FLAME = 0x5cc4f0 + GLOW;
const CORE = 0xc4f2ff + GLOW;

/** A king made of a lantern: the flame is him, the cage is the armour. */
export function palelight(): Build {
  return {
    kind: 'flyer',
    scale: 1.75,
    body: part('palelight', [0, 10, 0], (c) => {
      // Stepped base with a gilded lip.
      c.slab(-10, 6, -6, 6, 3, DUSK).slab(-9, 8, -8, 8, 4, DUSK);
      for (let y = -8; y <= -4; y++) c.slab(y, y === -4 ? 16 : 14, y === -4 ? -16 : -14, y === -4 ? 16 : 14, 5, y === -4 ? GOLD : y === -6 ? SLATE : NIGHT);
      c.slab(-3, 14, -14, 14, 5, SLATE);
      // The flame, with a face burnt into it.
      const fire = [8, 9, 10, 11, 11, 12, 12, 12, 12, 12, 11, 11, 11, 10, 10, 9, 8, 7, 7, 6, 5, 4];
      fire.forEach((w, i) => c.slab(i - 2, w, -w, w, w > 5 ? 5 : 2, 0x4aa8dc));
      c.paint((x, y, z, k) => (k !== 0x4aa8dc ? null : y < 1 ? 0x3478b8 : grain(x, y >> 1, z) < 20 ? 0x8fdcf8 : grain(x, y >> 1, z) > 90 ? FLAME : null));
      c.stamp(14, [
        '.kkk.......kkk.',
        'kkkkk.....kkkkk',
        'kkcckk...kkcckk',
        'kkcckk...kkcckk',
        '.kkkk.....kkkk.',
        '...............',
        '..k.........k..',
        '..kkkkkkkkkkk..',
        '..kkckkckkckk..',
        '....kkkkkkk....',
      ], { k: 0x101a34, c: CORE });
      // The cage: gilded bars with a knot in each, none across his face.
      for (const [x, z] of [[14, 12], [14, -12], [15, 0], [0, -14]] as const)
        for (const d of [1, -1]) {
          if (x === 0 && d < 0) continue;
          c.box(x * d - 1, -3, z - 1, x * d, 23, z, GOLD).box(x * d - 2, 9, z - 2, x * d + 1, 11, z + 1, PALE);
        }
      // Roof: eaves, tiles, a throne's worth of trim.
      c.slab(24, 16, -15, 13, 5, GOLD).slab(25, 15, -14, 12, 5, NIGHT).slab(26, 14, -13, 11, 5, SLATE);
      for (let y = 27; y <= 30; y++) c.slab(y, 39 - y, y - 39, 37 - y, 4, y % 2 ? NIGHT : SLATE);
      c.paint((x, y, z, k) => (y > 24 && y < 31 && k === NIGHT && (x + z + 60) % 4 === 0 ? DUSK : null));
      for (const d of [1, -1]) for (const z of [12, -13]) c.box(14 * d - 1, 20, z - 1, 14 * d + 1, 23, z + 1, GOLD).box(14 * d, 17, z, 14 * d, 19, z, CORE);
      // The crown on top, every point lit.
      c.slab(31, 9, -9, 8, 4, GOLD).slab(32, 9, -9, 8, 4, PALE).slab(32, 7, -7, 6, 3, DUSK);
      for (const [x, z, n] of [[0, 8, 9], [6, 6, 6], [9, 0, 6], [6, -6, 6], [0, -8, 7]])
        for (const d of x ? [1, -1] : [1]) c.box(x * d - 1, 33, z - 1, x * d + 1, 34, z, GOLD).box(x * d - 1, 35, z - 1, x * d, 32 + n, z, GOLD).box(x * d - 1, 33 + n, z - 1, x * d, 34 + n, z, CORE);
      return c.box(-1, 31, 8, 1, 34, 9, FLAME);
    }),
    arm: part('palelight-hand', [10.4, 12.5, 1.4], (c) => {
      // Empty gauntlets, floating where his hands would be.
      c.slab(4, 7, -6, 6, 3, GOLD);
      for (let y = 0; y <= 3; y++) c.slab(y, 5 + (y > 1 ? 1 : 0), -5, 5, 2, NIGHT);
      c.slab(5, 4, -4, 4, 2, DUSK).box(-2, 5, -2, 2, 7, 2, FLAME);
      c.box(-5, -7, -4, 5, -1, 4, SLATE).box(-5, -3, -4, 5, -3, 4, GOLD).box(-2, -6, 5, 2, -4, 5, CORE);
      for (const x of [-5, -1, 3]) c.box(x, -11, 2, x + 2, -7, 5, NIGHT).box(x, -13, 4, x + 1, -11, 6, PALE);
      return c.box(5, -8, -2, 7, -5, 1, NIGHT).box(6, -10, 0, 7, -8, 2, PALE);
    }),
    cloth: [
      {
        lift: 0.35,
        rest: 0.04,
        wag: 0.14,
        parts: [
          part('palelight-robe', [0, 6.4, 0], (c) => {
            // What is left of the royal robe, hanging under the lantern.
            for (let y = 0; y >= -9; y--) c.slab(y, 9 + (y >> 2), -8, 8, 4, y % 4 === 0 ? DUSK : NIGHT);
            for (let y = 0; y >= -9; y--) for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) c.set(x, y, z, y > -2 ? DUSK : -1);
            return c.paint((x, y, z, k) => (y < -6 && (x * 3 + z * 5 + 90) % 7 < 3 ? -1 : (x + z + 60) % 6 === 0 && k === NIGHT ? SLATE : null));
          }),
          part('palelight-hem', [0, -3.8, 0], (c) => {
            for (const [x, z, n] of [[-6, 4, 7], [-3, 6, 5], [1, 6, 9], [5, 4, 6], [6, -2, 8], [2, -6, 6], [-3, -6, 9], [-6, -2, 5]]) c.box(x, -n, z, x + 1, 0, z + 1, NIGHT).box(x, -n - 1, z, x, -n + 1, z, FLAME);
            return c;
          }),
        ],
      },
    ],
  };
}
