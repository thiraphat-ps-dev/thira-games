import type { Carve } from '../engine/carve';
import { part, type Build } from '../engine/rig';
import { GLOW } from '../engine/voxel';
import { grain, INK, mottle } from './kit';

export type Any = Build;

// Everything that bites, in the same fine voxels as the miner. All of them face +z.

/** A jelly with something it ate still inside. */
export function gloop(hue: 'amber' | 'moss' = 'moss'): Build {
  const [J, L, D, DD, HI] = hue === 'moss' ? [0x5cba52, 0x92e06c, 0x3a8c4c, 0x246044, 0xdcffb0] : [0xf08a34, 0xffb85c, 0xc45c28, 0x8a3828, 0xffecb0];
  return {
    kind: 'hopper', fill: 0.1,
    body: part(`slime-${hue}`, [0, 0, 0], (c) => {
      [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 8, 7].forEach((w, y) => c.slab(y, w, 1 - w, w - 1, y < 10 ? 2 : 3, y === 0 ? DD : y < 3 ? D : y > 9 ? L : J));
      // Light caught along the shoulder, bubbles, and a darker core.
      c.paint((x, y, z, k) => (k === J && (x * 5 + y * 7 + z * 3 + 200) % 37 === 0 ? L : k === D && (x + z + 60) % 5 === 0 ? J : null));
      c.box(-5, 11, 3, -2, 11, 4, HI).box(-5, 11, 0, -5, 11, 2, HI).set(0, 11, 4, HI);
      // Drips at the hem.
      c.box(5, 0, 9, 8, 0, 10, D).box(10, 0, -4, 11, 1, -1, D).box(-11, 0, -3, -10, 2, 0, D);
      c.stamp(9, [
        '.KKK...KKK.',
        '.WWK...WWK.',
        '.WWK...WWK.',
        '.KKK...KKK.',
        'pp..mmm..pp',
        '...mrrrm...',
        '....mmm....',
      ], { K: INK, W: 0xffffff, p: hue === 'moss' ? 0xf0a08a : 0xffd08a, m: DD, r: 0xd9435a });
      // A sprout on one, a swallowed gold nugget poking from the other.
      if (hue === 'moss') c.box(0, 12, 0, 0, 14, 0, 0x4f8a3e).box(1, 14, 0, 3, 15, 1, 0x9ad066).box(-3, 13, 0, -1, 14, 1, 0x6fae4a).set(2, 16, 0, 0xffd6ea).set(-3, 15, 1, 0xffd6ea);
      else c.box(1, 11, -4, 5, 14, -1, 0xf2b83c).box(1, 14, -4, 4, 14, -2, 0xffe89a).set(5, 14, -1, -1).set(1, 14, -4, -1);
      return c;
    }),
    lids: part(`slime-lids-${hue}`, [0, 0, 0.1], (c) => c.pair(2, 6, 9, 4, 9, 9, J).pair(2, 7, 9, 4, 7, 9, DD)),
  };
}

const BONE = 0xefe4c8, BONE_DIM = 0xbfae8a;
const feet = (key: string, x: number, y: number, z: number, make: (c: Carve) => Carve) => [1, -1].map((d) => part(key, [x * d, y, z], make));

/** Whoever lived down here first: a bark mask, a sack coat and a lot of string. */
export function husk(cold = false): Build {
  const [CLOTH, LIT, DIM, DEEP] = cold ? [0x4a6c9c, 0x7ca0cc, 0x35507c, 0x223358] : [0x9a7e54, 0xc4a674, 0x73593a, 0x4a3626];
  const [SKIN, SKIN_LIT, SKIN_DIM] = cold ? [0xa8d0ee, 0xe4f6ff, 0x78a4cc] : [0x8a6a4a, 0xb08c62, 0x5f4632];
  const SASH = cold ? 0xd8e8f8 : 0xa83c34;
  const EYE = (cold ? 0x8cf4ff : 0xffd24a) + GLOW;
  const k = cold ? 'rime' : 'husk';
  return {
    kind: 'biped', fill: 0.04, scale: cold ? 0.88 : 0.82,
    body: part(k, [0, 10 / 3, 0], (c) => {
      // A coat too big for it, hem in rags.
      for (let y = -3; y <= 10; y++) c.slab(y, y < 2 ? 7 : 6, y < 2 ? -5 : -4, y < 2 ? 5 : 4, 2, CLOTH);
      for (let a = -7; a <= 7; a++) for (const z of [-5, 5]) if (grain(a, 0, z) < 45) c.box(a, -3, z, a, -2 - (grain(a, 1, z) % 2), z, -1);
      mottle(c, CLOTH, LIT, DIM, 10);
      c.paint((x, y, z, q) => (q === CLOTH && (x + 40) % 5 === 0 && y < 6 ? DIM : y === -3 && z !== 0 ? DEEP : null));
      // Rope, patch and a stitched tear.
      c.slab(3, 7, -5, 5, 2, SASH).slab(2, 7, -5, 5, 2, DEEP).box(2, -1, 6, 3, 2, 6, SASH).box(4, 0, 6, 4, 2, 6, SASH);
      c.box(-5, 5, 5, -2, 8, 5, LIT).box(-5, 5, 5, -5, 8, 5, DEEP).box(-2, 5, 5, -2, 8, 5, DEEP).set(-4, 6, 5, SASH).set(-3, 7, 5, SASH);
      for (let y = 5; y <= 9; y++) c.box(2, y, 5, y % 2 ? 4 : 3, y, 5, y % 2 ? BONE_DIM : DEEP);
      // Shoulders: a yoke of twigs, or a crust of ice.
      if (cold) {
        c.pair(4, 9, -4, 8, 11, 4, SKIN).pair(5, 12, -2, 7, 13, 1, SKIN_LIT).pair(8, 7, 1, 8, 8, 2, SKIN).pair(8, 5, 2, 8, 6, 2, SKIN_LIT);
      } else {
        c.pair(5, 9, -3, 8, 10, 3, SKIN_DIM).pair(6, 11, -2, 7, 11, 2, SKIN).pair(9, 10, 0, 10, 11, 0, SKIN_DIM);
        c.box(-7, 12, -1, -7, 14, -1, SKIN).set(-8, 14, -1, 0x7cb84e).set(-6, 15, -1, 0x9ad066);
      }
      return c.slab(10, 5, -4, 4, 2, DEEP);
    }),
    head: part(`${k}-head`, [0, 10.4, 0.4], (c) => {
      for (let y = 0; y <= 12; y++) c.slab(y, y < 1 ? 4 : y < 3 ? 5 : 6, y < 3 ? -4 : -5, y < 3 ? 4 : 5, 2, SKIN);
      c.paint((x, y, z) => ((x * 3 + z * 5 + (y >> 2) + 90) % 7 === 0 ? SKIN_DIM : (x * 5 + z * 2 + 90) % 6 === 0 ? SKIN_LIT : null));
      // A hood over the back and a brow that shades the eyes.
      for (let y = 3; y <= 14; y++) c.slab(y, y > 12 ? 5 : 7, -7, y > 10 ? 4 : -1, 2, CLOTH);
      c.pair(6, 9, 0, 7, 13, 5, CLOTH).box(-6, 11, 4, 6, 13, 6, CLOTH).box(-6, 11, 7, 6, 11, 7, DIM);
      mottle(c, CLOTH, LIT, DIM, 10);
      c.stamp(9, ['KKKK.KKKK', 'KEEK.KEEK', 'KEEK.KEEK', '.KK...KK.', '....d....', 'd.KKKKK.d', '.dKbKbKd.', '..dKKKd..'], { K: INK, E: EYE, d: SKIN_DIM, b: cold ? SKIN_LIT : BONE });
      if (cold) {
        // Icicles for a beard and a crown of them on top.
        for (const [x, n] of [[-5, 3], [-3, 5], [-1, 4], [1, 6], [3, 4], [5, 2]]) c.box(x, 1 - n, 5, x, 1, 6, SKIN_LIT).set(x, 1 - n, 6, -1);
        for (const [x, z, n] of [[-5, 1, 4], [-2, 3, 6], [2, 2, 5], [5, 0, 3], [0, -3, 7], [-4, -4, 4]]) c.box(x, 14, z, x + 1, 13 + n, z, SKIN).set(x, 14 + n, z, SKIN_LIT);
      } else {
        // Antlers of root, one snapped off short.
        c.box(5, 13, -2, 6, 15, -1, SKIN_DIM).box(6, 16, -2, 8, 17, -1, SKIN).box(8, 18, -2, 9, 21, -1, SKIN).box(9, 16, -2, 11, 16, -1, SKIN_DIM).box(11, 17, -1, 11, 19, -1, SKIN).set(9, 22, -1, 0x9ad066).set(10, 21, -1, 0x7cb84e);
        c.box(-6, 13, -2, -5, 15, -1, SKIN_DIM).box(-8, 16, -2, -6, 17, -1, SKIN).box(-8, 18, -2, -7, 18, -1, 0xd8b078);
      }
      return c;
    }),
    arm: part(`${k}-arm`, [5.2, 9.2, 0], (c) => {
      c.box(-2, -5, -2, 3, 1, 2, CLOTH).box(-2, -6, -2, 3, -6, 2, DIM).box(-1, -7, 2, 0, -7, 2, DIM).set(2, -7, 2, LIT);
      mottle(c, CLOTH, LIT, DIM, 10);
      c.box(-1, -12, -1, 2, -7, 1, SKIN).box(-1, -9, -1, 2, -9, 1, cold ? SKIN_LIT : SASH);
      // Claws.
      return c.box(-1, -15, 1, -1, -13, 2, cold ? SKIN_LIT : BONE).box(1, -16, 1, 1, -13, 2, cold ? SKIN_LIT : BONE).box(2, -14, 0, 3, -12, 0, SKIN_DIM);
    }),
    legs: feet(`${k}-leg`, 2.1, 10 / 3, 0, (c) => c.box(-2, -3, -2, 2, 0, 2, DEEP).box(-2, -5, -2, 2, -3, 4, SKIN_DIM).box(-1, -4, 4, -1, -4, 5, BONE_DIM).box(1, -4, 4, 1, -4, 5, BONE_DIM).box(-2, -3, -2, 2, -3, 2, SASH)),
    cloth: [{ lift: 0.8, rest: 0.15, wag: 0.2, parts: [part(`${k}-rag`, [0, 9, -2.8], (c) => { for (let x = -5; x <= 5; x++) c.box(x, -11 - (grain(x, 3, 1) % 4), -1, x, 0, -1, (x + 20) % 3 ? CLOTH : DIM); return mottle(c, CLOTH, LIT, DIM, 8); })] }],
  };
}

/** Mostly ears. */
export function bat(): Build {
  const [F, L, D, S] = [0x6a4a8a, 0x9270b4, 0x46305f, 0xd88aa0];
  return {
    kind: 'flyer', fill: 0.1, scale: 0.8,
    body: part('bat', [0, 0, 0], (c) => {
      [3, 5, 6, 6, 6, 6, 6, 5, 4].forEach((w, y) => c.slab(y, w, -w + 1, w - 1, 2, F));
      c.paint((x, y, z) => (grain(x, y, z) < 14 ? L : grain(x, y, z) > 80 ? D : null));
      c.box(-3, 1, 5, 3, 2, 5, L).box(-2, 0, 4, 2, 0, 4, L);
      c.stamp(7, ['.KK.....KK.', '.YYK...KYY.', '.YKK...KKY.', '....ppp....', '...KKKKK...', '...W.r.W...'], { K: INK, Y: 0xffe04a + GLOW, p: S, W: 0xffffff, r: 0xc23a50 });
      // Ears taller than the rest of it.
      for (let k = 0; k <= 9; k++) {
        const w = k < 5 ? 2 : k < 8 ? 1 : 0;
        const x = 4 + (k >> 2);
        c.pair(x - w, 8 + k, -1, x + w, 8 + k, 1, F);
        if (k < 8 && w) c.pair(x - w + 1, 8 + k, 1, x + w - 1, 8 + k, 1, S);
      }
      c.box(-1, 9, 0, 0, 10, 1, L).box(0, 11, 0, 1, 11, 0, L);
      return c.pair(2, -2, 0, 3, -1, 1, D).pair(2, -3, 1, 2, -3, 2, BONE_DIM);
    }),
    arm: part('bat-wing', [3.4, 3.4, -0.4], (c) => {
      // Long finger bones with skin between, scalloped below.
      for (let x = 0; x <= 15; x++) {
        const top = Math.round(4 - Math.abs(x - 6) * 0.45);
        const drop = 7 + Math.round(Math.abs(Math.sin((x / 5) * Math.PI)) * 3) - (x > 11 ? (x - 11) * 2 : 0);
        c.box(x, top - drop, 0, x, top, 0, x % 5 === 0 ? D : (x + 1) % 5 === 0 ? 0xa8587c : 0x8a4a70).box(x, top, 0, x, top + 1, 1, D);
      }
      return c.box(6, 6, 0, 6, 8, 1, BONE_DIM);
    }),
    lids: part('bat-lids', [0, 0, 0.1], (c) => c.pair(3, 5, 6, 4, 7, 6, F)),
  };
}

/** A mushroom with somewhere to be. It breathes in before it spits. */
export function spore(): Build {
  const [A, B, D, S] = [0x2a9c9c, 0x58d0c4, 0x1c6470, 0xd4fff0 + GLOW];
  const [M, ML, MD] = [0xe8dcc0, 0xfff6e0, 0xb8a684];
  return {
    kind: 'hopper', fill: 0.08, scale: 0.86,
    body: part('spore', [0, 1, 0], (c) => {
      [7, 8, 8, 8, 8, 7, 7, 7, 7, 7, 7, 6].forEach((w, y) => c.slab(y, w, -w + 1, w, 3, M));
      mottle(c, M, ML, MD, 9);
      c.stamp(8, ['kk.....kk', 'KKK...KKK', 'KWK...KWK', 'KWK...KWK', 'KKK...KKK', '...KKK...', '...KrK...', '...KKK...'], { K: INK, W: 0x9affee + GLOW, k: MD, r: 0x58d0c4 + GLOW });
      // Frill, gills lit from inside, then the cap in square steps, worn far back.
      const Z = -3;
      c.slab(11, 8, Z - 8, Z + 8, 4, ML).slab(12, 9, Z - 9, Z + 9, 4, 0x8cf0dc + GLOW);
      c.paint((x, y, z, k) => (y === 12 && k > GLOW && (x + z + 40) % 2 === 0 ? MD : null));
      [[13, 10, 3], [14, 11, 3], [15, 11, 3], [16, 10, 3], [17, 9, 3], [18, 7, 3], [19, 4, 2]].forEach(([y, w, cut]) => c.slab(y, w, Z - w, Z + w, cut, y === 13 ? D : A));
      c.paint((x, y, z, k) => (k === A ? (grain(x, y, z) < 10 ? B : grain(x, y, z) > 88 ? D : null) : null));
      // Square spots.
      for (const [x, y, z, w] of [[-5, 17, 4, 1], [4, 17, 5, 1], [0, 19, 0, 1], [7, 16, -3, 1], [-8, 15, -4, 1], [-3, 18, -5, 1]]) c.box(x - w, y, z + Z - w, x + w, y + 1, z + Z + w, S);
      c.box(-3, 14, 11 + Z, -1, 15, 11 + Z, S).box(4, 14, 11 + Z, 5, 14, 11 + Z, S).box(11, 14, 2 + Z, 11, 15, 4 + Z, S);
      // Two small ones along for the ride.
      return c.box(-7, 2, 3, -7, 3, 3, ML).box(-9, 4, 2, -7, 5, 4, B).set(-8, 6, 3, S).box(8, 5, 1, 9, 5, 1, ML).box(9, 6, 0, 11, 7, 2, B);
    }),
    lids: part('spore-lids', [0, 1, 0.1], (c) => c.pair(2, 4, 8, 4, 7, 8, M).pair(2, 5, 8, 4, 5, 8, MD)),
    legs: feet('spore-leg', 2.4, 1.3, 0, (c) => c.box(-2, -2, -2, 2, 0, 3, MD).box(-2, -2, 3, 2, -2, 4, M)),
  };
}

/** A gold beetle that puts its head down first and thinks later. */
export function scarab(): Build {
  const [G, L, P, D] = [0xd8942c, 0xffd264, 0xfff2b4, 0x9a5a20];
  const [B, BL] = [0x3c2a3c, 0x6a4c60];
  return {
    kind: 'beast', fill: 0.08, scale: 0.86,
    body: part('scarab', [0, 2, 0], (c) => {
      [[0, 7, -9, 5], [1, 9, -11, 6], [2, 10, -12, 6], [3, 10, -12, 6]].forEach(([y, w, a, b]) => c.slab(y, w, a, b, 3, y < 2 ? B : BL));
      // Shell: stepped plates with a seam down the back.
      [[4, 10, -12, 5], [5, 10, -12, 5], [6, 10, -11, 4], [7, 9, -11, 4], [8, 8, -10, 3], [9, 7, -9, 2], [10, 5, -7, 0]].forEach(([y, w, a, b]) => c.slab(y, w, a, b, 3, G));
      c.paint((x, y, z, k) => (k !== G ? null : x === 0 ? D : (z + 40) % 5 === 0 ? D : Math.abs(x) === 1 || (z + 40) % 5 === 4 ? L : grain(x, y, z) < 8 ? L : null));
      for (const [x, z] of [[4, -3], [6, -7], [3, -9]]) c.pair(x, 8, z, x + 1, 10, z + 1, 0x2f9c96).pair(x, 10, z, x, 11, z, 0x9af0dc);
      // Head, horn and jaws.
      c.slab(1, 6, 5, 11, 2, B).slab(2, 6, 5, 11, 2, BL).slab(3, 6, 5, 11, 2, G).slab(4, 6, 5, 10, 2, G).slab(5, 5, 5, 9, 2, L);
      c.pair(3, 3, 11, 5, 4, 11, 0xff5a3a + GLOW).pair(4, 4, 12, 4, 4, 12, 0xffd0a0 + GLOW).pair(2, 0, 11, 4, 1, 14, D).pair(1, 0, 14, 2, 1, 15, L);
      for (const [y, z] of [[5, 10], [6, 11], [7, 12], [8, 13], [9, 13], [10, 13]]) c.box(-1, y, z, 1, y + 1, z + 1, L);
      return c.pair(1, 11, 13, 3, 12, 14, P).pair(3, 13, 13, 3, 13, 13, P);
    }),
    legs: [-1, 1].flatMap((d) => [-5, 0, 3.6].map((z) => part(`scarab-leg${d}`, [6 * d, 2.4, z], (c) => c.box(Math.min(0, 5 * d), 0, -1, Math.max(0, 5 * d), 1, 0, BL).box(Math.min(4 * d, 5 * d), -4, -1, Math.max(4 * d, 5 * d), 0, 0, B).box(Math.min(5 * d, 6 * d), -4, -1, Math.max(5 * d, 6 * d), -4, 1, G)))),
  };
}

/** A crab that grew its own mountain. */
export function shardling(): Build {
  const [R, RL, RD] = [0x5a4289, 0x7c60b4, 0x382858];
  const [C1, C2, C3] = [0x8a54dc, 0xb888ff, 0xc890ff + GLOW];
  return {
    kind: 'beast', fill: 0.1, scale: 0.88,
    body: part('shardling', [0, 2.4, 0], (c) => {
      [[0, 8, -8, 7], [1, 10, -9, 8], [2, 11, -10, 9], [3, 11, -10, 9], [4, 11, -10, 8], [5, 10, -9, 7], [6, 8, -8, 4]].forEach(([y, w, a, b]) => c.slab(y, w, a, b, 3, y < 1 ? RD : R));
      mottle(c, R, RL, RD, 12);
      c.stamp(4, ['EEK...KEE', 'EEK...KEE', '..KWKWK..'], { E: 0xff8af0 + GLOW, K: INK, W: BONE });
      const shard = (x: number, z: number, h: number, w: number, lx: number, lz: number) => {
        for (let y = 0; y < h; y++) {
          const s = y > h - 5 ? Math.max(0, w - Math.floor((y - h + 6) / 2)) : w;
          const [a, b] = [x + Math.round(y * lx), z + Math.round(y * lz)];
          for (let i = -s; i <= s; i++) for (let j = -s; j <= s; j++) if (Math.abs(i) + Math.abs(j) <= s * 1.5) c.set(a + i, 5 + y, b + j, i + j >= s && y % 3 ? C3 : i > j ? C1 : C2);
        }
      };
      shard(0, -3, 17, 3, 0, -0.1); shard(-6, -2, 12, 2, -0.25, 0); shard(6, -3, 13, 2, 0.25, -0.1); shard(-3, 3, 8, 2, -0.1, 0.1); shard(4, 2, 7, 1, 0.1, 0.15); shard(1, -8, 9, 2, 0, -0.35);
      return c;
    }),
    legs: [-1, 1].flatMap((d) => [-4, 0.5, 5].map((z, i) => part(`shardling-leg${d}${i === 2 ? 'c' : ''}`, [6.6 * d, 3, z], (c) => {
      const b = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, k: number) => c.box(Math.min(x0 * d, x1 * d), y0, z0, Math.max(x0 * d, x1 * d), y1, z1, k);
      // The front pair are pincers.
      if (i === 2) return b(0, 0, -1, 4, 2, 1, R), b(2, -1, 1, 6, 3, 6, RL), b(2, 0, 7, 3, 2, 10, C2), b(5, 0, 7, 6, 2, 11, C2), b(2, 2, 10, 3, 2, 10, C3), b(5, 2, 11, 6, 2, 11, C3);
      return b(0, 1, -1, 5, 2, 1, RL), b(5, -4, -1, 6, 2, 0, R), b(6, -5, -1, 6, -4, 0, C2);
    }))),
  };
}

/** A lantern somebody stopped carrying. */
export function wisp(): Build {
  const [H, HL, HD] = [0x4c3a8c, 0x7c64c4, 0x2f2458];
  return {
    kind: 'flyer', fill: 0.18, scale: 0.84,
    body: part('wisp', [0, 0, 0], (c) => {
      // Shoulders and hood, empty but for a face of light.
      [[-6, 4], [-5, 5], [-4, 6], [-3, 7], [-2, 7], [-1, 7]].forEach(([y, w]) => c.slab(y, w, -w + 2, w - 2, 3, H));
      for (let y = 0; y <= 12; y++) c.slab(y, y > 10 ? 5 : 7, -6, y > 10 ? 4 : 6, y > 8 ? 3 : 2, H);
      c.slab(13, 4, -7, 2, 2, H).slab(14, 3, -8, 0, 2, H).box(-1, 15, -9, 1, 16, -4, H).box(0, 15, -11, 0, 16, -9, HL);
      mottle(c, H, HL, HD, 10);
      c.box(-5, 1, 5, 5, 9, 6, -1).box(-5, 1, 4, 5, 9, 4, 0x1a1230).pair(6, 0, 6, 6, 10, 7, HL).box(-5, 10, 6, 5, 10, 6, HL).box(-6, 0, 6, 6, 0, 7, HL);
      c.stamp(6, ['EE.....EE', 'EEE...EEE', '.EE...EE.', '.........', '...EEE...'], { E: 0xe6b8ff + GLOW });
      c.box(-1, -1, 8, 1, 1, 8, 0xf0b04a).box(0, 0, 9, 0, 0, 9, 0xe6b8ff + GLOW);
      return c.pair(3, -5, 5, 4, -4, 5, 0xf0b04a);
    }),
    arm: part('wisp-arm', [5.4, -1.4, 1], (c) => c.box(-1, -1, -2, 4, 2, 3, H).box(4, -2, -2, 5, 3, 4, HL).box(5, 0, 0, 7, 1, 2, 0xe6b8ff + GLOW)),
    cloth: [{ lift: 0.5, rest: 0.1, wag: 0.5, parts: [part('wisp-t1', [0, -3.6, -0.3], (c) => { for (let y = 0; y > -6; y--) c.slab(y, 5 + (y >> 2), -3 - (y >> 2), 3 + (y >> 2), 2, H); return mottle(c, H, HL, HD, 12); }), part('wisp-t2', [0, -4, 0], (c) => c.slab(0, 3, -2, 2, 1, H).slab(-1, 3, -2, 2, 1, HD).slab(-2, 2, -1, 1, 1, HL).slab(-3, 1, -1, 1, 0, 0xb070ff + GLOW).slab(-4, 1, 0, 1, 0, 0xe6b8ff + GLOW).set(0, -5, 0, 0xe6b8ff + GLOW))] }],
  };
}

/** A stove with legs and a grudge. */
export function cinder(): Build {
  const [R, L, D] = [0x4a3b48, 0x75626e, 0x2a2029];
  const [H, M, Y] = [0xd8401a + GLOW, 0xff7a22 + GLOW, 0xffd070 + GLOW];
  return {
    kind: 'biped', fill: 0.06, scale: 0.92,
    body: part('cinder', [0, 3.6, 0], (c) => {
      [6, 8, 9, 10, 10, 10, 10, 10, 10, 9, 9, 8].forEach((w, y) => c.slab(y, w, -w + 2, w - 2, 3, R));
      mottle(c, R, L, D, 12);
      // Cracks that wander right round it.
      c.paint((x, y, z, k) => {
        const a = Math.abs(x) > Math.abs(z) ? z : x;
        const n = (a * 2 + ((y * 3 + (y >> 1) * 5) % 11) + 66) % 13;
        return y > 0 && y < 11 && n === 0 ? M : y > 1 && y < 10 && n === 1 && k !== L ? H : null;
      });
      // Belly: a grate with the fire behind it.
      c.box(-5, 1, 6, 5, 6, 8, -1).box(-5, 1, 5, 5, 6, 5, M).box(-4, 1, 5, 4, 3, 5, Y).box(-6, 0, 8, 6, 0, 9, D).box(-6, 7, 8, 6, 7, 9, D).pair(6, 1, 8, 6, 6, 9, D);
      for (const x of [-3, 0, 3]) c.box(x, 1, 8, x, 6, 8, 0x565b6c);
      // Shoulder rocks and the pipe out of its back.
      c.pair(7, 10, -4, 11, 13, 3, R).pair(8, 14, -2, 10, 14, 1, L);
      return c.box(-2, 8, -10, 2, 15, -7, 0x565b6c).box(-3, 16, -11, 3, 17, -6, 0x74859a).box(-1, 17, -9, 1, 17, -8, M);
    }),
    head: part('cinder-head', [0, 11, 0.6], (c) => {
      [5, 6, 6, 6, 6, 5].forEach((w, y) => c.slab(y, w, -4, w - 1, 2, R));
      mottle(c, R, L, D, 12);
      c.stamp(4, ['DDD...DDD', 'YYD...DYY', '.YY...YY.', '..DYDYD..'], { Y, D });
      // Flames instead of hair.
      for (const [x, z, h] of [[-4, -1, 4], [-2, 1, 7], [0, -2, 9], [2, 1, 6], [4, -1, 5]]) c.box(x - 1, 6, z - 1, x, 5 + (h >> 1), z, M).box(x, 6, z, x, 5 + h, z, Y).set(x - 1, 6 + (h >> 1), z, H);
      return c;
    }),
    arm: part('cinder-arm', [7.6, 9, 0], (c) => {
      c.box(-2, -7, -2, 2, 0, 2, R).box(-3, -14, -3, 4, -8, 4, R).box(-3, -8, -3, 4, -8, 4, L);
      mottle(c, R, L, D, 12);
      return c.box(-3, -11, 4, 4, -11, 4, M).box(0, -13, 4, 0, -9, 4, H).box(4, -12, -1, 4, -10, 0, M);
    }),
    legs: feet('cinder-leg', 3.2, 3.8, 0, (c) => mottle(c.box(-3, -5, -3, 3, 0, 3, R).box(-3, -5, 3, 3, -4, 5, R), R, L, D, 12).box(-3, -2, 4, 3, -2, 4, H)),
  };
}

// ------------------------------------------------------------- the guardians

/** Half toad, half hillside. Things live on it. */
export function mossback(): Build {
  const [K, KL, KD, KK] = [0x5f8a4a, 0x8cb85e, 0x416a42, 0x2c4a38];
  const [S, SL, SD] = [0x7d8199, 0xa8acc0, 0x565a72];
  const [G, GL, GD] = [0x5f9e40, 0x9ad066, 0x3f7434];
  const B = 0xd8cc94;
  return {
    kind: 'hopper', fill: 0.08, scale: 1.12,
    body: part('mossback', [0, 2, 0], (c) => {
      [[0, 18, -18, 16], [1, 20, -20, 18], [2, 21, -21, 19], [3, 21, -21, 20], [4, 21, -21, 20], [5, 21, -21, 20], [6, 21, -21, 20], [7, 20, -21, 19], [8, 20, -21, 19], [9, 19, -20, 18], [10, 18, -20, 17], [11, 17, -19, 15], [12, 15, -18, 13]].forEach(([y, w, a, b]) => c.slab(y, w, a, b, 6, K));
      c.paint((x, y, z) => (z > 12 && y < 5 ? B : null));
      mottle(c, K, KL, KD, 10);
      c.paint((x, y, z, k) => (k === B && (y === 2 || (x + 60) % 9 === 0) ? 0xb0a06c : y === 0 ? KK : null));
      // Warts.
      for (const [x, y, z] of [[20, 6, 4], [21, 4, -6], [18, 9, 8], [14, 10, 13], [20, 3, 10], [19, 8, -12]]) c.pair(x, y, z, x + 1, y + 1, z + 1, KL);
      // The mouth runs the whole width, with two tusks.
      c.box(-15, 5, 20, 15, 5, 21, INK).box(-15, 6, 21, 15, 6, 21, KD).pair(15, 6, 18, 17, 7, 20, INK).pair(8, 5, 21, 10, 8, 23, 0xf1e3bd).pair(8, 9, 22, 9, 10, 23, 0xfff6d8);
      c.pair(3, 9, 19, 4, 9, 20, KK);
      // Eyes on stalks of brow.
      c.pair(9, 11, 9, 16, 18, 16, K).pair(10, 19, 10, 15, 19, 15, KL).pair(10, 12, 17, 15, 17, 17, 0xffd24a + GLOW).pair(12, 12, 18, 13, 17, 18, INK).pair(10, 17, 17, 15, 18, 18, KD).pair(9, 18, 16, 16, 18, 18, KD).pair(9, 12, 9, 9, 12, 16, KK);
      mottle(c, K, KL, KD, 10);
      // Boulders set into the back.
      const rock = (X: number, Z: number, w: number, d: number, y0: number, h: number) => {
        for (let y = 0; y < h; y++) {
          const s = Math.max(0, y - h + 4);
          for (let a = -w + s; a <= w - s; a++) for (let b = -d + s; b <= d - s; b++) if (w - s - Math.abs(a) + d - s - Math.abs(b) >= 2) c.set(X + a, y0 + y, Z + b, y > h - 2 ? SL : grain(X + a, y, Z + b) < 8 ? SL : (a + y * 2 + 50) % 9 === 0 ? SD : S);
        }
      };
      rock(0, -9, 12, 10, 11, 12); rock(-12, -12, 7, 7, 9, 9); rock(11, -14, 7, 6, 9, 10); rock(-6, 2, 6, 5, 11, 6);
      // Moss over everything that faces up.
      c.paint((x, y, z, k) => ((k === S || k === SL || k === SD) && c.get(x, y + 1, z) < 0 && (x * x + z * 3 + 200) % 11 < 9 ? (grain(x, y, z) < 22 ? GL : grain(x, y, z) > 80 ? GD : G) : null));
      for (let x = -19; x <= 19; x++) for (const z of [-21, -22]) if (grain(x, 1, z) < 60) c.box(x, 11 - (grain(x, 2, z) % 6), z, x, 12, z, grain(x, 3, z) < 40 ? GL : G);
      // A tree, a ring of glowcaps, a bird's nest.
      c.box(2, 23, -10, 4, 31, -8, 0x85583a).box(4, 28, -9, 7, 29, -9, 0x85583a).box(1, 23, -11, 5, 24, -7, 0x57362a);
      for (const [X, Y, Z, r] of [[2, 34, -10, 6], [8, 31, -8, 4], [-2, 31, -6, 4]]) for (let a = -r; a <= r; a++) for (let b = -r + 1; b < r; b++) for (let d = -r; d <= r; d++) if (Math.abs(a) + Math.abs(b) * 1.3 + Math.abs(d) <= r * 1.9) c.set(X + a, Y + b, Z + d, b > r - 3 || grain(X + a, Y + b, Z + d) < 14 ? GL : b < 0 ? GD : G);
      for (const [x, y, z, r] of [[-12, 18, -11, 3], [-16, 15, -8, 2], [12, 19, -14, 3], [15, 15, -16, 2], [-7, 17, 3, 2]]) c.box(x, y, z, x, y + 2, z, 0xf0dfb8).box(x - r, y + 3, z - r, x + r, y + 4, z + r, 0x2fa8a0).box(x - r + 1, y + 5, z - r + 1, x + r - 1, y + 5, z + r - 1, 0x9affee + GLOW).pair(99, 99, 99, 99, 99, 99, -1);
      return c;
    }),
    lids: part('mossback-lids', [0, 2, 0.12], (c) => c.pair(10, 12, 18, 15, 17, 18, K).pair(10, 13, 18, 15, 13, 18, KD)),
    legs: [...feet('mossback-front', 12.4, 2, 7, (c) => mottle(c.box(-5, -3, -4, 5, 5, 5, K).box(-7, -3, 5, 7, -1, 9, K).pair(5, -3, 9, 7, -2, 11, 0xf1e3bd).box(-1, -3, 9, 1, -2, 11, 0xf1e3bd), K, KL, KD, 10)), ...feet('mossback-back', 13, 2, -9, (c) => mottle(c.box(-6, -3, -7, 6, 8, 6, K).box(-6, 8, -5, 6, 9, 4, KL).box(-7, -3, 6, 7, -1, 10, K), K, KL, KD, 10))],
  };
}

/** Wings like stained glass, and far too many of them in the dark. */
export function moth(): Build {
  const [F, FL, FD] = [0xb8a0dc, 0xdcc8f8, 0x8468b0];
  const [V, VL] = [0x5c3aa0, 0x8a5cd8];
  const wing = (key: string, long: number, high: number, low: boolean) => (c: Carve) => {
    for (let x = 0; x <= long; x++) {
      const t = x / long;
      const h = Math.round(high * Math.sin(Math.min(1, t * 1.25 + 0.15) * Math.PI * 0.62) * (low ? 1 - t * 0.35 : 1));
      const edge = t > 0.9 ? Math.round((t - 0.9) * long * 1.2) : 0;
      for (let z = -h + edge + (low ? 0 : Math.round(t * -4)); z <= (low ? h * 0.4 : h * 0.55) - edge; z++) {
        const rim = z >= (low ? h * 0.4 : h * 0.55) - edge - 1 || z <= -h + edge + 1 + (low ? 0 : Math.round(t * -4)) || x >= long - 1;
        const eye = Math.max(Math.abs(x - long * 0.62), Math.abs(z + h * 0.25));
        const k = rim ? FL : eye < 1.5 ? 0xfff0ff + GLOW : eye < 3.2 ? 0x2a1848 : eye < 5 ? 0xff8af0 + GLOW : (x + Math.abs(z)) % 9 === 0 || z % 7 === 0 ? 0x4a2c84 : (x * 3 + z * 5 + 300) % 17 < 3 ? 0xc490ff : t > 0.75 ? VL : V;
        c.set(x, 0, z, k);
        if (rim || eye < 5) c.set(x, 1, z, k);
      }
    }
    void key;
    return c;
  };
  return {
    kind: 'flyer', fill: 0.2, scale: 1.15,
    body: part('moth', [0, 0, 0], (c) => {
      // Furred chest, ringed tail.
      [4, 6, 7, 7, 7, 7, 6, 5].forEach((w, y) => c.slab(y, w, -w + 1, w, 2, F));
      for (let k = 0; k < 16; k++) { const w = k < 10 ? 5 : 5 - Math.floor((k - 8) / 2); if (w > 0) c.box(-w, 3 - w + 1 - (k >> 2), -7 - k, w, 3 + w - 1 - (k >> 2), -7 - k, k % 4 === 3 ? 0xff8af0 + GLOW : k % 4 === 0 ? V : VL); }
      c.paint((x, y, z, k) => (k !== F ? null : grain(x, y, z) < 20 ? FL : grain(x, y, z) > 74 ? FD : null));
      for (let a = -7; a <= 7; a++) c.box(a, 5 - (grain(a, 1, 1) % 3), 7, a, 8, 8, grain(a, 2, 2) < 50 ? FL : F);
      // Head: big glass eyes and combs for antennae.
      for (let y = 4; y <= 12; y++) c.slab(y, 6, 6, 16, 2, y > 11 ? FL : F);
      c.pair(3, 6, 13, 7, 11, 17, 0x3a1c70).pair(4, 7, 17, 7, 10, 18, 0xd070ff + GLOW).pair(5, 9, 19, 5, 10, 19, 0xffffff + GLOW).box(-1, 5, 17, 1, 6, 18, V).box(0, 3, 17, 0, 4, 19, VL);
      for (let k = 0; k <= 13; k++) { const [x, y, z] = [2 + (k >> 1), 13 + k, 13 + Math.round(Math.sin(k / 6) * 4)]; c.pair(x, y, z, x, y, z, FL); if (k > 2 && k % 2) c.pair(x + 1, y, z, x + 3, y, z, FD).pair(x, y, z + 1, x, y, z + 2, FD); }
      return c.pair(5, 26, 14, 9, 27, 15, 0xff8af0 + GLOW).pair(3, -1, 2, 4, 0, 6, V).pair(3, -3, 5, 3, -1, 6, V);
    }),
    arm: part('moth-wing', [4, 4.6, 1], wing('up', 36, 22, false)),
    legs: [],
  };
}
/** The lower pair, hung from the upper so they beat together. */
export const mothTail = () => part('moth-low', [0, -0.6, -8], (c) => {
  for (let x = 0; x <= 24; x++) for (let z = 0; z <= 20; z++) {
    const e = x * 0.8 + z * 0.9;
    if (e > 30 || (x > 14 && z < 3)) continue;
    const eye = Math.max(Math.abs(x - 12), Math.abs(z - 10));
    c.set(x, 0, -z, e > 28 || z === 20 ? 0xdcc8f8 : eye < 1.5 ? 0xfff0ff + GLOW : eye < 3 ? 0x2a1848 : eye < 4.2 ? 0xff8af0 + GLOW : (x + z) % 8 === 0 ? 0x4a2c84 : 0x7048c0);
  }
  return c;
});

const EMBER = [0xd8401a + GLOW, 0xff7a22 + GLOW, 0xffd070 + GLOW];
/** The head of something that has been digging for a very long time. */
export function wyrm(): Build {
  const [R, L, D] = [0x4a3b48, 0x7c6874, 0x2a2029];
  const [H, M, Y] = EMBER;
  return {
    kind: 'beast', fill: 0.08, scale: 1.1,
    body: part('wyrm', [0, 1, 0], (c) => {
      // Upper skull, wedge-shaped.
      [[6, 11, -10, 16], [7, 12, -11, 18], [8, 12, -12, 19], [9, 12, -12, 19], [10, 12, -12, 18], [11, 11, -12, 16], [12, 10, -11, 13], [13, 8, -10, 9], [14, 6, -9, 5]].forEach(([y, w, a, b]) => c.slab(y, w, a, b, 4, R));
      // Jaw, dropped open, with the furnace between.
      [[-2, 8, -8, 14], [-1, 10, -9, 17], [0, 11, -10, 18], [1, 11, -10, 18]].forEach(([y, w, a, b]) => c.slab(y, w, a, b, 4, R));
      mottle(c, R, L, D, 12);
      [[2, 9], [3, 9], [4, 9], [5, 9]].forEach(([y, w]) => c.slab(y, w, -9, 13, 3, y < 4 ? Y : M));
      c.slab(1, 9, -6, 15, 3, H);
      c.paint((x, y, z, k) => ((k === R || k === D) && (x * 2 + z + y * 3 + 90) % 17 === 0 && y > 6 ? M : null));
      // Teeth, two rows of them.
      for (const [x, z] of [[9, 14], [6, 16], [2, 17], [10, 9], [10, 4]]) c.pair(x, 3, z, x + 1, 5, z + 1, BONE).pair(x, 2, z, x, 2, z, 0xffffff);
      for (const [x, z] of [[8, 13], [4, 16], [0, 17], [10, 7]]) c.pair(x, 2, z, x, 3, z + 1, BONE).pair(x, 4, z, x, 4, z, 0xffffff);
      // Eyes under a ridge, nostrils that smoke.
      c.pair(5, 11, 8, 11, 15, 13, R).pair(6, 12, 14, 10, 14, 14, Y).pair(6, 15, 11, 10, 15, 13, Y).pair(8, 12, 15, 8, 14, 15, INK).pair(8, 16, 12, 8, 16, 13, INK).pair(5, 16, 7, 12, 17, 10, L).pair(3, 10, 18, 4, 11, 19, M);
      // Horns swept back, spines down the middle.
      for (let k = 0; k < 13; k++) { const w = k < 5 ? 2 : k < 10 ? 1 : 0; c.pair(8 + (k >> 1), 13 + Math.round(k * 0.8), -4 - k, 8 + (k >> 1) + w, 13 + Math.round(k * 0.8) + w, -3 - k, k > 9 ? 0xfff6d8 : k % 3 === 2 ? BONE_DIM : BONE); }
      for (const [z, h] of [[8, 3], [3, 5], [-2, 6], [-7, 5]]) for (let y = 0; y < h; y++) c.box(-1, 13 + y, z - 2 + (y >> 1), 1, 13 + y, z + 1 - (y >> 1), y > h - 3 ? Y : M);
      return c;
    }),
    legs: [],
  };
}
export const wyrmSeg = (tail = false) => part(`wyrm-seg${tail ? 't' : ''}`, [0, 0, 0], (c) => {
  const [R, L, D] = [0x4a3b48, 0x7c6874, 0x2a2029];
  const [H, M, Y] = EMBER;
  const w = tail ? 7 : 10;
  for (let y = 0; y <= w + 3; y++) { const s = y < 2 ? w - 2 + y : y > w ? w - (y - w) * 2 : w; c.slab(y, s, -6, 6, 3, R); }
  mottle(c, R, L, D, 12);
  // Hot rings where the plates meet, a plate edge on top, a spine.
  c.paint((x, y, z, k) => (z === -6 || z === -5 ? (y < 2 ? H : M) : z === 6 ? D : z === 5 ? L : k === R && (x * 3 + y * 5 + z * 7 + 200) % 41 === 0 ? H : null));
  c.pair(w - 1, 3, -2, w + 1, 5, 1, L).pair(w + 1, 2, -1, w + 2, 3, 0, BONE);
  for (let y = 0; y < 5; y++) c.box(-1, w + 3 + y, -3 + (y >> 1), 1, w + 3 + y, 2 - (y >> 1), y > 2 ? Y : M);
  return c;
});
