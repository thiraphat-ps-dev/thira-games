import type { Carve } from '../../engine/carve';
import { GLOW } from '../../engine/voxel';
import { part } from '../heroes/gear';
import type { Build } from '../models';

// The third zone: the buried, and what the cold has done to them.

const BONE = 0xe6e2d2;
const PALE = 0xfaf6e8;
const DIM = 0xb4ac9c;
const HOLLOW = 0x18203a;
const STEEL = 0x4a6a9c;
const LIT = 0x86a8d4;
const NAVY = 0x2a3a62;
const GOLD = 0xd8b45a;
const EYE = 0x6fe3ff + GLOW;
const ICE = 0x9fd8f6;
const FROST = 0xe4f6ff;
const DEEP = 0x5a9cd4;

const grain = (x: number, y: number, z: number) => (((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) >>> 0) % 97;

/** A soldier who never heard that the war was over. */
export function rattler(): Build {
  return {
    kind: 'biped',
    body: part('rattler-body', [0, 4, 0], (c) => {
      // Spine and ribs with daylight between them, under what is left of a mail collar.
      c.box(-1, 0, -2, 1, 9, -1, DIM);
      for (const y of [2, 4, 6]) {
        c.slab(y, 5, -3, 3, 2, BONE);
        for (let x = -3; x <= 3; x++) for (let z = -2; z <= 1; z++) c.set(x, y, z, -1);
        c.box(-1, y, 3, 1, y, 3, DIM).pair(4, y, 2, 5, y, 2, PALE);
      }
      c.box(-1, 3, 2, 1, 7, 2, BONE).box(-1, 0, -2, 1, 9, -1, DIM);
      c.slab(8, 6, -3, 3, 2, NAVY).slab(9, 5, -3, 3, 2, STEEL).paint((x, y, z, k) => (y === 8 && k === NAVY && (x + z + 40) % 2 === 0 ? STEEL : null));
      // Pelvis, belt, and a scrap of tabard.
      c.slab(0, 5, -3, 3, 2, 0x5a4030).slab(-1, 4, -2, 2, 1, BONE).box(-1, 0, 4, 1, 1, 4, GOLD);
      return c.box(-2, -5, 3, 2, 0, 3, STEEL).box(-1, -4, 4, 1, -1, 4, LIT).set(-2, -5, 3, -1).set(1, -5, 3, -1).set(0, -2, 5, GOLD).box(-2, -4, -3, 2, 0, -3, STEEL).set(0, -4, -3, -1);
    }),
    head: part('rattler-head', [0, 10, 0], (c) => {
      c.slab(0, 4, -1, 5, 1, DIM).slab(1, 5, -4, 6, 1, BONE);
      for (let y = 2; y <= 9; y++) c.slab(y, 6, -6, 6, y === 2 ? 2 : 1, BONE);
      c.paint((x, y, z, k) => (k === BONE && grain(x, y, z) < 8 ? DIM : null));
      // Sockets, a gap for a nose, a row of teeth with one missing, a crack.
      c.stamp(7, [
        'hhhh...hhhh',
        'heeh...heeh',
        'heeh.h.heeh',
        '.hh.hhh.hh.',
        '...........',
        '..thththt..',
        '..tht.tht..',
      ], { h: HOLLOW, e: EYE, t: PALE });
      c.box(3, 8, 6, 3, 9, 6, DIM).box(4, 8, 7, 4, 8, 7, HOLLOW);
      // A dented helm: brow band, nose guard, cheek plates, a crest gone to rags.
      for (let y = 9; y <= 12; y++) c.slab(y, 7, -7, 7, y > 11 ? 3 : 2, y === 9 ? GOLD : STEEL);
      c.slab(13, 5, -5, 5, 2, LIT).box(0, 7, 7, 0, 10, 7, GOLD).pair(7, 3, -2, 7, 8, 3, STEEL).pair(7, 3, -2, 7, 3, 3, GOLD).box(-7, 4, -7, 7, 8, -7, STEEL).pair(4, 11, 7, 4, 11, 7, HOLLOW);
      for (let z = -7; z <= 5; z++) c.box(0, 13, z, 0, 15 + ((z + 20) % 3 === 0 ? 0 : 2), z, (z + 20) % 2 ? 0xb83a44 : 0x7c2434);
      return c.pair(8, 6, 0, 8, 7, 1, GOLD).box(-7, 11, 2, -7, 12, 4, NAVY);
    }),
    arm: part('rattler-arm', [4.4, 8.8, 0], (c) => c.slab(0, 3, -3, 3, 2, STEEL).slab(1, 2, -2, 2, 1, LIT).slab(-1, 3, -3, 3, 2, GOLD).box(0, -4, 0, 1, -2, 1, BONE).box(-1, -5, -1, 2, -5, 2, PALE).box(0, -7, 0, 1, -6, 1, BONE).box(-1, -9, -1, 2, -8, 2, DIM).box(-1, -9, 2, 2, -9, 2, BONE)),
    legs: [1, -1].map((d) => part('rattler-leg', [1.8 * d, 4, 0], (c) => c.box(0, -2, 0, 1, 1, 1, BONE).box(-1, -3, -1, 1, -3, 2, PALE).box(0, -5, 0, 1, -4, 1, DIM).box(-1, -6, -2, 2, -5, 2, STEEL).box(-1, -6, 3, 2, -6, 4, NAVY))),
    weapon: part('rattler-blade', [0, -5, 1], (c) => {
      // Notched, frosted, still sharp.
      c.box(0, -3, 0, 1, 1, 1, 0x5a4030).box(0, -4, 0, 1, -4, 1, GOLD).box(-3, 2, 0, 4, 3, 1, GOLD).box(-1, 4, 0, 2, 15, 1, ICE).box(0, 4, 0, 0, 14, 1, STEEL).box(2, 4, 0, 2, 15, 1, FROST).box(0, 16, 0, 1, 17, 1, FROST);
      return c.set(2, 7, 0, -1).set(2, 7, 1, -1).set(2, 11, 0, -1).set(2, 11, 1, -1).set(-1, 13, 0, -1).set(-1, 13, 1, -1);
    }),
    off: part('rattler-shield', [0.6, -4.6, 1.2], (c) => {
      // A round shield with a bite out of it.
      for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) {
        const r = Math.hypot(x, y);
        if (r > 5.5 || (x > 2 && y > 3)) continue;
        c.set(x, y, 2, r > 4.4 ? GOLD : x === 0 || y === 0 ? LIT : (x < 0) === (y < 0) ? STEEL : NAVY).set(x, y, 1, 0x5a4030);
      }
      return c.box(-1, -1, 3, 1, 1, 3, GOLD).set(0, 0, 4, PALE);
    }),
    cloth: [
      {
        lift: 0.8,
        rest: 0.12,
        parts: [
          part('rattler-rag', [0, 9.6, -2.6], (c) => {
            c.box(-4, -9, -1, 4, 0, -1, 0x9c3440).paint((x) => ((x + 20) % 4 === 0 ? 0x6e2030 : null));
            for (const [x, n] of [[-4, 3], [-2, 1], [0, 4], [1, 2], [3, 3], [4, 1]]) c.box(x, -9, -1, x, -10 + n, -1, -1);
            return c;
          }),
        ],
      },
    ],
  };
}

/** The last breath of someone who froze, looking for a warm one. */
export function rimewisp(): Build {
  return {
    kind: 'flyer',
    body: part('rimewisp', [0, 11, 0], (c) => {
      // A cowl of snow around an ice-blue face.
      [[-4, 5, 5], [-3, 6, 6], [-2, 7, 6], [-1, 7, 7], [0, 7, 7], [1, 7, 7], [2, 7, 7], [3, 7, 7], [4, 7, 6], [5, 6, 6], [6, 6, 5], [7, 4, 4]].forEach(([y, w, d]) => c.slab(y, w, -d, d - 1, 3, FROST));
      c.paint((x, y, z, k) => (k !== FROST ? null : z > 4 && Math.abs(x) < 6 && y > -3 && y < 6 ? DEEP : grain(x, y, z) < 12 ? ICE : y < -2 && (x + z + 40) % 3 === 0 ? ICE : null));
      c.stamp(5, [
        '.ddddddddd.',
        'ddddddddddd',
        'dkkkdddkkkd',
        'dkekdddkekd',
        'dkkkdddkkkd',
        'ddddkkkdddd',
        '.dddkkkddd.',
        '..ddkkkdd..',
      ], { d: 0x3f7cba, k: HOLLOW, e: EYE });
      // Icicles for a beard and a crown.
      for (const [x, n] of [[-5, 3], [-3, 5], [-1, 3], [1, 6], [3, 4], [5, 3]]) c.box(x, -4 - n, 4, x, -4, 5, ICE).set(x, -5 - n, 4, FROST);
      for (const [x, z, n] of [[-5, 0, 5], [-2, 2, 7], [1, 2, 9], [4, 1, 6], [6, -2, 4], [-3, -4, 5], [2, -4, 6]]) c.box(x, 6, z, x + 1, 7 + (n >> 1), z + 1, ICE).box(x, 8 + (n >> 1), z, x, 7 + n, z, FROST);
      // Small cold hands held out.
      return c.pair(7, -2, 2, 9, 0, 5, ICE).pair(8, -2, 6, 9, -1, 8, FROST).pair(8, -3, 8, 8, -2, 9, DEEP);
    }),
    cloth: [
      {
        lift: 0.55,
        rest: 0.25,
        wag: 0.3,
        parts: [
          part('rimewisp-tail', [0, 8.6, -0.6], (c) => {
            [5, 5, 4, 4, 4].forEach((w, i) => c.slab(-i, w, -4, 4, 3, i % 2 ? ICE : FROST));
            return c.paint((x, _y, z) => ((x * 3 + z + 60) % 5 === 0 ? DEEP : null));
          }),
          part('rimewisp-tip', [0, -3.2, 0], (c) => {
            [3, 3, 2, 2, 1, 1, 0].forEach((w, i) => c.slab(-i, w, -w, w, w > 1 ? 1 : 0, i % 2 ? DEEP : ICE));
            return c;
          }),
        ],
      },
    ],
  };
}

/** Grave armour, standing guard with nobody inside. */
export function tombguard(): Build {
  const STONE = 0x5a6c8c;
  const EDGE = 0x8ea2c4;
  const DARK = 0x35425e;
  const rock = (c: Carve) => c.paint((x, y, z, k) => (k !== STONE ? null : grain(x, y, z) < 9 ? EDGE : grain(x, y, z) > 86 ? DARK : null));
  return {
    kind: 'biped',
    scale: 1.25,
    body: part('tombguard-body', [0, 3, 0], (c) => {
      c.slab(0, 6, -4, 4, 2, DARK).slab(1, 7, -4, 4, 2, GOLD);
      for (let y = 2; y <= 11; y++) c.slab(y, y < 5 ? 6 : 8, y < 5 ? -4 : -5, y < 5 ? 4 : 5, 2, STONE);
      rock(c);
      // A coffin lid for a breastplate; the light in the keyhole is what is left of him.
      c.stamp(11, [
        '..ggggggg..',
        '.geeeeeeeg.',
        'geeeldleeeg',
        'geeldddleeg',
        'geeedddeeeg',
        '.geeedeeeg.',
        '.geeedeeeg.',
        '..geedeeg..',
        '..geeeeeg..',
        '...ggggg...',
      ], { g: GOLD, e: DARK, l: DARK, d: EYE }, 1, 1);
      c.slab(12, 6, -4, 4, 2, DARK).pair(3, -3, 3, 5, 0, 4, STONE).pair(3, -3, 5, 5, -3, 5, GOLD).pair(6, -2, -2, 7, 1, 2, DARK).box(-2, -4, 4, 2, 0, 5, NAVY).box(-1, -3, 5, 1, -1, 5, GOLD);
      return c;
    }),
    head: part('tombguard-head', [0, 11, 0], (c) => {
      for (let y = 0; y <= 9; y++) c.slab(y, 5, -5, 5, 2, STONE);
      c.slab(10, 4, -4, 4, 2, EDGE);
      rock(c);
      // A slit with two cold lights, and breathing holes.
      c.stamp(7, ['ggggggggg', 'kkkkgkkkk', 'keekgkeek', 'kkkkgkkkk', '...ggg...', '.k.kgk.k.', '.k.kgk.k.'], { g: GOLD, k: HOLLOW, e: EYE });
      c.box(0, 5, 6, 0, 8, 6, GOLD).box(-1, 10, -5, 1, 11, 4, GOLD).box(0, 12, -5, 0, 12, 3, PALE);
      // Horns of ice.
      return c.pair(6, 6, -2, 7, 8, 1, DARK).pair(7, 8, -1, 9, 10, 0, ICE).pair(9, 10, -1, 10, 13, 0, ICE).pair(10, 14, 0, 10, 16, 0, FROST);
    }),
    arm: part('tombguard-arm', [6.2, 9.4, 0], (c) => {
      c.slab(-1, 5, -5, 5, 3, GOLD).slab(0, 5, -5, 5, 3, STONE).slab(1, 5, -5, 5, 3, STONE).slab(2, 4, -4, 4, 2, STONE);
      rock(c);
      // Snow that never melts, and icicles under the rim.
      c.slab(3, 4, -4, 4, 2, FROST).slab(4, 2, -3, 2, 1, 0xffffff).pair(5, -1, -2, 5, 2, 2, STONE);
      for (const [x, z, n] of [[5, 0, 3], [4, 3, 2], [4, -3, 2], [0, 5, 3], [-2, 5, 2]]) c.box(x, -1 - n, z, x, -2, z, ICE);
      c.box(-2, -6, -2, 2, -2, 2, DARK).box(-3, -9, -3, 3, -6, 3, STONE).box(-3, -7, -3, 3, -7, 3, GOLD).box(-2, -10, -2, 3, -10, 3, DARK).box(-1, -9, 4, 2, -8, 4, EDGE);
      return c;
    }),
    legs: [1, -1].map((d) => part('tombguard-leg', [2.6 * d, 3, 0], (c) => c.box(-2, -2, -2, 2, 1, 2, DARK).box(-3, -4, -3, 3, -3, 3, STONE).box(-3, -4, 4, 3, -4, 5, DARK).box(-3, -3, 4, 3, -3, 4, GOLD).box(-1, -1, 3, 1, 0, 3, EDGE))),
    weapon: part('tombguard-mace', [0, -5.6, 1], (c) => {
      for (let y = -4; y <= 11; y++) c.box(0, y, 0, 1, y, 1, y % 4 ? 0x5a4030 : GOLD);
      c.box(-1, 10, -1, 2, 11, 2, GOLD);
      for (let y = 12; y <= 18; y++) c.slab(y, 4, -4, 4, y === 12 || y === 18 ? 4 : 2, STONE);
      rock(c);
      // The head has frozen over.
      c.box(-1, 14, 5, 1, 16, 5, EYE).pair(5, 14, -1, 6, 16, 1, ICE).pair(7, 15, 0, 8, 15, 0, FROST).box(-1, 14, -6, 1, 16, -5, ICE).box(0, 15, 6, 0, 15, 7, FROST).box(-1, 19, -1, 1, 20, 1, ICE).box(0, 21, 0, 0, 22, 0, FROST);
      return c;
    }),
    cloth: [
      {
        lift: 0.5,
        rest: 0.08,
        parts: [
          part('tombguard-cape', [0, 10.6, -3.6], (c) => {
            c.box(-6, -13, -1, 6, 0, -1, NAVY).paint((x) => (Math.abs(x) % 4 === 0 ? 0x1c2848 : null)).box(-6, 0, -1, 6, 0, 0, GOLD);
            for (let x = -6; x <= 6; x++) c.box(x, -13, -1, x, -14 + ((x * 7 + 70) % 4), -1, -1);
            return c.stamp(-4, ['.g.', 'ggg', '.g.', '.g.', '.g.'], { g: STEEL }, -1);
          }),
        ],
      },
    ],
  };
}
