import type { Carve } from '../../engine/carve';
import { GLOW } from '../../engine/voxel';
import { part } from '../heroes/gear';
import type { Build } from '../models';

// The second zone: things made of coal, and things that eat it.

const COAL = 0x4a3a42;
const LIT = 0x6d5760;
const DARK = 0x2c2128;
const INK = 0x1a1218;
const BONE = 0xf1e3bd;
const HORN = 0xcdb389;
const LAVA = 0xff6420 + GLOW;
const HOT = 0xffa42c + GLOW;
// Most of the fire is only painted: if all of it shone, nothing would have a shape.
const ORANGE = 0xf2762a;
const AMBER = 0xffc65a;
const RUDDY = 0xb83a1e;
const WHITE = 0xfff4d0;

/** Fine noise, the same every time, to break up flat stone. */
const grain = (x: number, y: number, z: number) => (((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) >>> 0) % 97;
const char = (c: Carve) => c.paint((x, y, z, k) => (k !== COAL ? null : grain(x, y, z) < 12 ? LIT : grain(x, y, z) > 82 ? DARK : null));

/** An imp raked out of the fire. It is on fire, and proud of it. */
export function cinderling(): Build {
  return {
    kind: 'biped',
    scale: 0.92,
    body: part('cinderling-body', [0, 3, 0], (c) => {
      [4, 5, 5, 5, 5, 4, 4].forEach((w, y) => c.slab(y, w, -3, 3, 1, COAL));
      char(c);
      // The fire shows through the ribs.
      c.stamp(6, ['.lh.hl.', 'l.hhh.l', '.lh.hl.', 'l.hhh.l', '..lhl..'], { l: RUDDY, h: HOT });
      // A singed rag for a loincloth, and a rope to keep it up.
      c.slab(1, 5, -4, 4, 2, 0xa67c4a).box(-3, -2, 4, 3, 0, 4, 0x9e3a2a).box(-3, -2, -4, 3, 0, -4, 0x9e3a2a).box(-1, -3, 4, 1, -3, 4, 0x74281f).set(-3, -2, 4, -1).set(2, -2, 4, 0x74281f).box(2, 0, 5, 3, 1, 5, 0xc9a060);
      return c;
    }),
    head: part('cinderling-head', [0, 7.6, 0], (c) => {
      for (let y = 0; y <= 9; y++) c.slab(y, y === 0 || y === 9 ? 6 : 7, -6, y === 0 || y === 9 ? 5 : 6, 2, COAL);
      char(c);
      // Split down one side of the skull.
      for (const [x, y] of [[5, 9], [5, 8], [4, 7], [5, 6], [6, 5]]) c.stamp(y, ['.'.repeat(7 + x) + 'l' + '.'.repeat(7 - x)], { l: LAVA });
      c.pair(7, 6, -3, 7, 6, -1, LAVA).pair(7, 5, -4, 7, 5, -4, LAVA).pair(7, 7, 0, 7, 8, 0, LAVA);
      // Slanted eyes over a grin that goes too far up both cheeks.
      c.stamp(8, [
        'dd.......dd',
        'hhdd...ddhh',
        'hhhh...hhhh',
        '.hh.....hh.',
        'l.........l',
        'ltltltltltl',
        '.ldddddddl.',
        '..ltltltl..',
      ], { d: INK, h: AMBER, l: RUDDY, t: WHITE });
      c.pair(4, 6, 7, 5, 7, 7, HOT);
      // Curled horns and pointed ears.
      c.pair(6, 8, -1, 8, 10, 1, DARK).pair(8, 10, -1, 9, 13, 1, HORN).pair(8, 13, 0, 8, 15, 1, BONE).pair(7, 15, 1, 7, 16, 1, WHITE);
      return c.pair(8, 3, -2, 9, 5, 0, COAL).pair(10, 4, -2, 11, 6, -1, LIT).pair(9, 4, 0, 9, 4, 0, LAVA);
    }),
    arm: part('cinderling-arm', [4.3, 6.6, 0], (c) => {
      c.box(-1, -4, -1, 1, 0, 1, COAL).box(-1, -2, -1, 1, -2, 1, 0xa67c4a);
      char(c);
      // Hands still molten.
      return c.box(-2, -7, -2, 2, -5, 2, ORANGE).box(-1, -6, 2, 1, -6, 2, HOT).box(-2, -6, -1, -2, -6, 1, HOT).box(2, -6, -1, 2, -6, 1, HOT).box(-2, -8, 1, -2, -8, 2, INK).box(0, -8, 2, 0, -8, 2, INK).box(2, -8, 1, 2, -8, 2, INK).box(-2, -5, -2, 2, -5, -1, DARK);
    }),
    legs: [1, -1].map((d) => part('cinderling-leg', [1.8 * d, 3, 0], (c) => c.box(-1, -3, -1, 1, 1, 1, COAL).box(-2, -4, -2, 2, -3, 2, DARK).box(-2, -4, 3, -2, -4, 4, HORN).box(0, -4, 3, 0, -4, 4, HORN).box(2, -4, 3, 2, -4, 4, HORN).box(-1, -1, 2, 1, -1, 2, LAVA))),
    cloth: [
      {
        lift: -0.55,
        rest: -0.08,
        wag: 0.25,
        parts: [
          part('cinderling-fire', [0, 13.4, -0.4], (c) => {
            c.slab(0, 4, -3, 3, 2, RUDDY).slab(1, 5, -4, 3, 3, RUDDY).slab(2, 4, -4, 3, 2, ORANGE).slab(3, 3, -3, 2, 1, ORANGE);
            return c.box(-4, 3, -1, -3, 5, 0, ORANGE).box(3, 3, -2, 4, 6, -1, ORANGE).box(-1, 4, -2, 1, 8, 0, ORANGE).box(0, 9, -1, 0, 10, -1, AMBER).box(-1, 2, 3, 1, 3, 3, HOT).box(0, 4, 1, 0, 6, 1, HOT).box(0, 7, 1, 0, 8, 1, HOT);
          }),
        ],
      },
      {
        lift: 0.7,
        rest: 0.9,
        wag: 0.5,
        parts: [
          part('cinderling-tail', [0, 4, -2], (c) => c.box(-1, -5, -1, 0, 0, 0, COAL)),
          part('cinderling-tip', [0, -3.4, 0], (c) => c.box(-1, -3, -1, 0, 0, 0, DARK).box(-2, -6, -2, 1, -4, 1, ORANGE).box(-1, -8, -1, 0, -7, 0, HOT).box(-1, -5, 2, 0, -5, 2, HOT)),
        ],
      },
    ],
  };
}

/** A bat with embers for a belly and coals between its fingers. */
export function coalwing(): Build {
  const SKIN = 0xa8402a;
  const DEEP = 0x74261f;
  const wing = (d: number) =>
    part(`coalwing-wing${d}`, [2.6, 13, 0], (c) => {
      const put = (x0: number, y: number, z0: number, x1: number, z1: number, k: number) => c.box(Math.min(x0 * d, x1 * d), y, z0, Math.max(x0 * d, x1 * d), y, z1, k);
      // Skin between the fingers, scalloped behind and darker near the arm.
      for (let x = 0; x <= 15; x++) {
        const y = x < 6 ? Math.floor(x / 3) : 2 - Math.floor((x - 6) / 4);
        const cusp = [0, 1, 2, 1, 0][x % 5];
        const back = -10 + cusp + Math.floor(x / 4);
        for (let z = back; z <= 1; z++) put(x, y, z, x, z, z === back ? ORANGE : x % 5 === 0 ? DARK : z > -3 ? DEEP : (x + z + 40) % 7 === 0 ? 0xc85a34 : SKIN);
        // The arm along the front edge.
        put(x, y, 1, x, 2, COAL);
        put(x, y + 1, 1, x, 2, x % 5 === 0 ? LIT : COAL);
      }
      put(5, 3, 1, 6, 3, LIT);
      put(6, 4, 3, 6, 4, BONE);
      put(16, -1, 0, 17, 1, BONE);
      return c;
    });
  return {
    kind: 'flyer',
    body: part('coalwing', [0, 12, 0], (c) => {
      [[-5, 3, -3, 3], [-4, 4, -4, 4], [-3, 5, -5, 5], [-2, 6, -5, 6], [-1, 6, -6, 6], [0, 6, -6, 6], [1, 6, -6, 6], [2, 6, -5, 6], [3, 6, -5, 5], [4, 5, -4, 4]].forEach(([y, w, a, b]) => c.slab(y, w, a, b, 2, COAL));
      char(c);
      // Ruff of ash, warm belly.
      c.paint((x, y, z, k) => (k === INK ? null : y === -3 && z > 0 && (x + 40) % 2 === 0 ? 0xb8a8a4 : y === -2 && z > 0 ? 0x8d7c7c : y < -3 && z > -2 ? (grain(x, y, z) < 40 ? LAVA : 0x9e3a2a) : null));
      // Huge eyes, a folded nose, fangs.
      c.stamp(4, [
        'dd.......dd',
        'hhhd...dhhh',
        'hkhh...hhkh',
        'hkhh.p.hhkh',
        '.hh.ppp.hh.',
        '....pkp....',
      ], { d: INK, h: AMBER, k: INK, p: 0xc06a5a });
      c.pair(3, 2, 7, 3, 2, 7, HOT).pair(2, 2, 7, 2, 2, 7, HOT).box(-1, 0, 7, 1, 1, 7, 0xd98472).pair(1, -3, 7, 2, -2, 7, WHITE).pair(2, -4, 7, 2, -4, 7, WHITE);
      // Ears as big as its head.
      for (let y = 4; y <= 12; y++) {
        const a = 2 + Math.max(0, (y - 8) >> 1);
        const b = y < 7 ? 6 : 7;
        c.pair(a, y, -1, b, y, 0, COAL);
        if (y < 11) c.pair(a + 1, y, 1, b - 1, y, 1, y < 8 ? 0xc06a5a : DEEP);
      }
      return c.pair(2, -7, -1, 3, -5, 0, DARK).pair(2, -8, 1, 2, -7, 1, HORN).pair(3, -8, -1, 3, -8, -1, HORN);
    }),
    lids: part('coalwing-lids', [0, 12, 0], (c) => c.pair(2, 0, 7, 5, 3, 7, COAL).pair(2, 0, 7, 5, 0, 7, INK)),
    arm: wing(1),
    armR: wing(-1),
    cloth: [
      {
        lift: 0.5,
        rest: 1.2,
        wag: 0.4,
        parts: [part('coalwing-tail', [0, 10.4, -3.4], (c) => c.box(0, -5, 0, 0, 0, 0, DARK).box(-1, -7, 0, 1, -5, 0, ORANGE).box(-2, -6, 0, 2, -6, 0, ORANGE).box(0, -9, 0, 0, -7, 0, HOT))],
      },
    ],
  };
}

/** A snail that carries a small volcano and is in no hurry. */
export function magmaback(): Build {
  const SLUG = 0xa8624a;
  const PALE = 0xd99a72;
  const DIM = 0x7c4236;
  return {
    kind: 'beast',
    scale: 1.15,
    body: part('magmaback', [0, 1, 0], (c) => {
      // Foot with a frilled edge, tapering to a tail.
      for (let z = -15; z <= 11; z++) {
        const w = z < -10 ? z + 17 : 6;
        c.box(-w, -1, z, w, 0, z, (z + 40) % 3 === 0 ? DIM : PALE).box(1 - w, 1, z, w - 1, 2, z, SLUG);
      }
      // Neck and head, held up.
      [[1, 5, 5, 14], [2, 5, 6, 15], [3, 5, 7, 15], [4, 5, 7, 15], [5, 5, 7, 15], [6, 5, 7, 14], [7, 4, 8, 13]].forEach(([y, w, a, b]) => c.slab(y, w, a, b, 2, SLUG));
      c.paint((x, y, z, k) => (k === SLUG && grain(x, y, z) < 14 ? DIM : k === SLUG && grain(x, y, z) > 84 ? PALE : null));
      c.stamp(5, ['..d...d..', 'p.......p', 'ddddddddd', '.dtdddtd.', 'pppppppp.'], { d: 0x3a1a1c, t: WHITE, p: PALE });
      // The shell: slabs of crust with fire in the joints, narrowing to a crater.
      const rings = [[1, 9], [2, 10], [3, 10], [4, 10], [5, 10], [6, 10], [7, 10], [8, 9], [9, 9], [10, 8], [11, 8], [12, 7], [13, 6], [14, 5], [15, 5]];
      for (const [y, w] of rings) c.slab(y, w, -4 - w, w - 4, w > 7 ? 5 : 3, COAL);
      c.paint((x, y, z, k) => {
        if (k !== COAL) return null;
        const row = Math.floor((y - 1) / 4);
        const seam = (y - 1) % 4 === 3;
        const around = Math.round((Math.atan2(x, z + 4) / Math.PI) * 24) + 48;
        const joint = (around + row * 3) % 8 === 0;
        const n = grain(x, y, z);
        if (seam || joint) return n < 24 ? LAVA : n < 60 ? RUDDY : INK;
        return (y - 1) % 4 === 2 && n < 60 ? LIT : n < 14 ? LIT : n > 84 ? DARK : null;
      });
      // Crater: a rim of teeth around a pool, spilling over in three places.
      c.slab(16, 5, -9, 1, 3, DARK).slab(17, 5, -9, 1, 3, DARK).slab(16, 3, -7, -1, 1, LAVA).slab(17, 3, -7, -1, 1, ORANGE).box(-1, 17, -5, 1, 17, -3, HOT);
      for (const [x, z] of [[-4, 0], [4, -8], [-5, -4], [2, 1]]) c.set(x, 18, z, LIT).set(x, 17, z, LIT);
      for (const [x, z, n] of [[0, 2, 6], [5, -3, 4], [-3, -9, 5]])
        for (let i = 0; i < n; i++) {
          // Each spill hugs the slope below it.
          const y = 17 - i;
          const out = Math.max(0, Math.round((i - 1) * 0.55));
          c.box(x + Math.sign(x) * (z === 2 ? 0 : out), y, z + (z === 2 ? out : z < -8 ? -out : 0), x + Math.sign(x) * (z === 2 ? 0 : out) + 1, y, z + (z === 2 ? out : z < -8 ? -out : 0) + 1, i === n - 1 ? HOT : ORANGE);
        }
      // Rock spines.
      for (const [x, y, z] of [[8, 9, -8], [9, 6, 0]]) c.pair(x, y, z, x + 2, y + 1, z + 1, LIT).pair(x + 2, y + 1, z, x + 3, y + 3, z, HORN);
      return c;
    }),
    cloth: [1, -1].map((d) => ({
      lift: -0.35,
      rest: 0.12,
      wag: 0.35,
      parts: [
        part(`magmaback-eye${d}`, [2.2 * d + 0.3, 8, 6], (c) => {
          c.box(-1, -3, -1, 0, 6, 0, SLUG).box(-3, 6, -2, 1, 10, 1, WHITE).box(-3, 10, -3, 1, 11, 0, SLUG).box(-2, 7, 2, 0, 9, 2, INK).set(-2, 9, 2, AMBER);
          return c.box(-1, 3, 1, 0, 3, 1, PALE);
        }),
      ],
    })),
  };
}
