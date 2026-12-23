import { Carve } from '../engine/carve';
import { GLOW } from '../engine/voxel';
import type { Part } from './models';
import type { WeaponKind } from './weapons';

const WOOD = 0x8a5a36;
const GRIP = 0x4d3020;
const SLATE = 0x74859a;
const STEEL = 0xa9b8c8;
const PALE = 0xe2eaf2;
const BRASS = 0xf0b54a;
const PALE_GOLD = 0xffd98a;
const RED = 0xd9432f;
const CRIMSON = 0x9e2a30;
const CREAM = 0xf4eedc;

/**
 * A flat drawing given some thickness: rows run down from height `top`. A `side`
 * drawing runs forward from z `from`; a `front` one runs across from x `from`.
 */
function draw(c: Carve, view: 'side' | 'front', top: number, from: number, rows: string[], colors: Record<string, number>, t0 = 0, t1 = 1): Carve {
  rows.forEach((row, r) =>
    [...row].forEach((ch, i) => {
      if (!(ch in colors)) return;
      for (let t = t0; t <= t1; t++) view === 'side' ? c.set(t, top - r, from + i, colors[ch]) : c.set(from + i, top - r, t, colors[ch]);
    }),
  );
  return c;
}

/** Every weapon is built around the hand, in fine voxels: up is +y, away from the hero is +z. */
const SHAPES: Record<WeaponKind, (c: Carve, gem: number) => Carve> = {
  hatchets: (c, gem) => {
    for (let y = -3; y <= 12; y++) c.box(0, y, 0, 1, y, 1, y % 5 === 4 ? 0x6b4229 : WOOD);
    // Red wrap, a brass pommel with a thong, and a bearded blade.
    for (let y = -2; y <= 2; y++) c.box(0, y, 0, 1, y, 1, y % 2 ? CRIMSON : RED);
    c.box(-1, -5, -1, 2, -4, 2, BRASS).box(0, -8, 0, 0, -6, 0, RED).set(0, -8, 0, CRIMSON);
    draw(c, 'side', 14, -3, [
      '.......wE..',
      '..oosspwwE.',
      '.booosspwwE',
      'bbogosspwwE',
      'bbogosspwwE',
      '.booosspwwE',
      '..oosspwwE.',
      '......pwwE.',
      '......pwE..',
      '.......E...',
    ], { b: PALE_GOLD, o: BRASS, g: gem + GLOW, s: SLATE, p: STEEL, w: PALE, E: gem + GLOW });
    // The collar stands proud of the blade.
    return draw(c, 'side', 12, -1, ['oo', 'gg', 'gg', 'oo'], { o: BRASS, g: gem + GLOW }, -1, 2);
  },
  pike: (c, gem) => {
    for (let y = -14; y <= 16; y++) c.box(0, y, 0, 1, y, 1, y % 6 === 0 ? 0x6b4229 : WOOD).set(0, y, 1, y % 6 === 0 ? 0x6b4229 : 0xa06c48);
    c.box(-1, -14, -1, 2, -13, 2, BRASS).box(0, -16, 0, 1, -15, 1, STEEL);
    for (let y = -3; y <= 4; y++) c.box(0, y, 0, 1, y, 1, y % 2 ? GRIP : 0x6b4636);
    for (const y of [-4, 5]) c.box(-1, y, -1, 2, y, 2, BRASS);
    // A red tassel under a winged collar.
    c.box(-1, 11, -1, 2, 14, 2, RED).paint((x, y, z, k) => (k === RED && (x + z + 8) % 2 === 0 ? CRIMSON : k === RED && y === 11 && (x + 8) % 3 === 0 ? -1 : null)).box(0, 11, 0, 1, 14, 1, WOOD);
    c.box(-1, 15, -1, 2, 16, 2, BRASS).box(-4, 16, 0, 5, 16, 1, BRASS).box(-4, 17, 0, -4, 18, 1, PALE_GOLD).box(5, 17, 0, 5, 18, 1, PALE_GOLD);
    draw(c, 'front', 30, -3, [
      '...ww...',
      '...ww...',
      '..wwpp..',
      '..wGGp..',
      '.wwGGpp.',
      '.wsGGsp.',
      'wwsGGspp',
      'wssGGssp',
      'wssGGssp',
      '.wsGGsp.',
      '..wGGp..',
      '..ssss..',
      '...oo...',
    ], { w: PALE, p: STEEL, s: SLATE, G: gem + GLOW, o: BRASS });
    return draw(c, 'front', 27, 0, ['g', 'g', 'g', 'g', 'g', 'g', 'g', 'g'].map((g) => g + g), { g: gem + GLOW }, -1, 2);
  },
  crossbow: (c, gem) => {
    // Stock with a cheek rest, a trigger, and a rail on top.
    c.box(-1, -1, -5, 2, 1, 12, WOOD).box(-1, -1, -5, 2, -1, 12, 0x6b4229).box(-1, 2, -5, 2, 2, -2, 0xa06c48).box(-1, -2, -5, 2, 1, -4, 0x6b4229);
    c.box(0, -5, -1, 1, -2, 1, GRIP).box(0, -3, 3, 1, -2, 3, BRASS).box(0, 2, 0, 1, 2, 11, SLATE);
    c.box(-1, 0, 2, 2, 0, 3, BRASS).box(-1, 0, 8, 2, 0, 8, BRASS);
    // Steel limbs swept back, in three stepped lengths.
    for (const [x, z] of [[0, 11], [1, 11], [2, 11], [3, 11], [4, 10], [5, 10], [6, 9], [7, 8], [8, 7], [9, 6]])
      for (const m of [x + 1, -x]) c.box(m, 1, z, m, x < 6 ? 3 : 2, z + 1, STEEL).box(m, x < 6 ? 3 : 2, z, m, x < 6 ? 3 : 2, z + 1, PALE).box(m, 1, z, m, 1, z, SLATE);
    c.box(-2, 0, 10, 3, 4, 12, BRASS).box(-1, 0, 13, 2, 3, 13, 0xa9692a).box(0, 1, 13, 1, 2, 14, gem + GLOW);
    for (const m of [10, -9]) c.box(m, 1, 5, m, 3, 7, BRASS).set(m, 2, 7, gem + GLOW).set(m, 3, 6, gem + GLOW);
    // The string is drawn back to a loaded, glowing bolt.
    for (let i = 0; i <= 9; i++) c.set(1 + i, 3, 2 + Math.round(i * 0.4), CREAM).set(-i, 3, 2 + Math.round(i * 0.4), CREAM);
    return c.box(0, 3, 2, 1, 3, 13, 0xc4823e).box(0, 3, 12, 1, 3, 15, gem + GLOW).box(0, 4, 2, 0, 4, 4, RED).box(1, 4, 2, 1, 4, 4, CREAM);
  },
  ringblade: (c, gem) => {
    for (let x = -10; x <= 10; x++)
      for (let z = -10; z <= 10; z++) {
        const d = Math.hypot(x, z);
        const a = ((Math.atan2(x, z) / Math.PI) * 4 + 8) % 1;
        // Eight hooked teeth outside a banded ring.
        const reach = 8.2 + (a < 0.5 ? 1.9 * (1 - a * 2) : 0);
        if (d < 4.9 || d > reach) continue;
        c.set(x, 0, z, d > reach - 1.1 ? gem + GLOW : d > 7.2 ? PALE : d > 6.2 ? STEEL : SLATE);
        if (d > 5.4 && d < 7.4) c.set(x, 1, z, a < 0.18 ? BRASS : d > 6.4 ? PALE : STEEL).set(x, -1, z, SLATE);
      }
    // A wrapped grip across the back, held by brass clasps.
    for (let x = -4; x <= 4; x++) c.box(x, -1, -5, x, 1, -4, x % 2 ? GRIP : 0x7c4a30);
    c.pair(4, -1, -6, 5, 2, -3, BRASS).pair(5, 2, -4, 5, 2, -4, gem + GLOW);
    return c.box(-1, 2, 6, 1, 2, 7, BRASS).set(0, 3, 6, gem + GLOW);
  },
  wand: (c, gem) => {
    for (let y = -3; y <= 9; y++) {
      const z = y > 1 && y < 7 ? 1 : 0;
      c.box(0, y, z, 1, y, z + 1, y % 4 === 1 ? 0x3d231a : 0x6b4229).set(0, y, z + 1, 0x8a5a36);
    }
    c.box(-1, -5, -1, 2, -4, 2, BRASS).box(0, -6, 0, 1, -6, 1, gem + GLOW).box(-1, 3, 0, 2, 3, 3, BRASS);
    // A vine of gold climbs to a crystal held between two horns.
    for (const [x, y, z] of [[2, 4, 1], [2, 5, 1], [1, 6, 3], [0, 7, 3], [-1, 8, 1]]) c.set(x, y, z, PALE_GOLD);
    c.box(-1, 9, -1, 2, 10, 2, BRASS).box(-1, 9, -1, 2, 9, 2, 0xa9692a);
    for (const [d, x] of [[-1, 0], [1, 1]]) c.box(x + 2 * d, 10, 0, x + 2 * d, 12, 1, BRASS).box(x + 3 * d, 12, 0, x + 3 * d, 15, 1, BRASS).box(x + 2 * d, 16, 0, x + 2 * d, 17, 1, PALE_GOLD);
    c.box(0, 11, 0, 1, 18, 1, gem + GLOW).box(-1, 12, 0, 2, 16, 1, gem + GLOW).box(0, 12, -1, 1, 16, 2, gem + GLOW).box(0, 13, 2, 0, 15, 2, 0xffffff + GLOW);
    return c;
  },
  censer: (c, gem) => {
    // A crook that rises so the bowl hangs clear of the floor, and a chain.
    const up = 7;
    for (let z = -3; z <= 9; z++) {
      const y = Math.max(0, Math.min(up, z - 2));
      c.box(0, y - (z > 2 ? 1 : 0), z, 1, y + 1, z, z % 4 === 0 ? 0x6b4229 : WOOD).set(0, y + 1, z, 0xa06c48);
    }
    for (let z = -1; z <= 2; z++) c.box(0, 0, z, 1, 1, z, z % 2 ? CRIMSON : RED);
    c.box(-1, up - 1, 8, 2, up + 2, 10, BRASS).box(-1, -1, -4, 2, 2, -3, BRASS);
    for (let y = -2; y >= -4; y--) y % 2 ? c.box(0, up + y, 8, 1, up + y, 10, PALE) : c.box(-1, up + y, 9, 2, up + y, 9, STEEL);
    // Lid with a gem, a barred window of fire, a bowl on little feet.
    const at = (y: number, half: number, k: number) => {
      for (let x = -half; x <= half + 1; x++)
        for (let z = 9 - half; z <= 10 + half; z++) if (Math.min(x + half, half + 1 - x) + Math.min(z - 9 + half, 10 + half - z) >= 1) c.set(x, up + y, z, k);
    };
    at(-5, 1, gem + GLOW);
    at(-6, 2, PALE_GOLD);
    at(-7, 3, BRASS);
    at(-8, 4, BRASS);
    for (let y = -9; y >= -12; y--) at(y, 3, y > -11 ? 0xffb03a + GLOW : 0xff6a1a + GLOW);
    for (const x of [-3, 0, 1, 4]) for (const z of [6, 13]) c.box(x, up - 12, z, x, up - 9, z, BRASS);
    for (const z of [6, 9, 10, 13]) for (const x of [-3, 4]) c.box(x, up - 12, z, x, up - 9, z, BRASS);
    at(-13, 4, PALE_GOLD);
    at(-14, 4, BRASS);
    at(-15, 3, 0xa9692a);
    for (const x of [-2, 3]) for (const z of [7, 12]) c.box(x, up - 16, z, x, up - 16, z, BRASS);
    return c;
  },
  staff: (c, gem) => {
    const bark = 0x7a4f35;
    const lit = 0xa06c48;
    // A knotted pole that wanders a little on its way up.
    for (let y = -11; y <= 10; y++) {
      const x = y > 4 && y < 9 ? 1 : y < -5 ? -1 : 0;
      c.box(x, y, 0, x + 1, y, 1, (y + 20) % 5 === 0 ? 0x54341f : bark).set(x, y, 1, lit);
    }
    c.box(-2, -12, -1, 1, -11, 2, BRASS).box(2, 3, 0, 2, 4, 1, bark).set(3, 5, 0, 0x7cc46a);
    for (const y of [-2, 0, 2]) c.box(0, y, 0, 1, y, 1, 0xd9432f);
    c.box(-1, 10, -1, 2, 11, 2, BRASS).box(-1, 10, -1, 2, 10, 2, 0xa9692a);
    // A brass cage holding a live flame.
    c.box(-1, 13, -1, 2, 17, 2, 0xff6a1a + GLOW).box(0, 18, 0, 1, 18, 1, 0xffd86a + GLOW).box(0, 14, -1, 1, 15, 2, 0xffd86a + GLOW);
    for (const d of [-1, 1]) {
      const side = d > 0 ? 1 : 0;
      c.box(side + 2 * d, 12, 0, side + 2 * d, 12, 1, BRASS).box(side + 3 * d, 13, 0, side + 3 * d, 17, 1, BRASS).box(side + 2 * d, 18, 0, side + 2 * d, 19, 1, BRASS);
      c.box(side + 4 * d, 15, 0, side + 4 * d, 16, 1, 0xffd98a);
    }
    return c.box(0, 20, 0, 1, 22, 1, gem + GLOW).box(-1, 20, 0, 2, 20, 1, BRASS);
  },
  wrench: (c, gem) => {
    // An open-ended spanner as long as Pim's arm, with a gem for a pivot.
    for (let y = -5; y <= 10; y++) c.box(0, y, 0, 1, y, 1, y % 4 === 0 ? SLATE : 0x8e9cae).set(1, y, 1, PALE);
    for (let y = -3; y <= 3; y++) c.box(-1, y, -1, 2, y, 2, y % 2 ? CRIMSON : RED);
    c.box(-1, -4, -1, 2, -4, 2, BRASS).box(-1, 4, -1, 2, 4, 2, BRASS);
    draw(c, 'front', 21, -5, [
      '..ww....ww..',
      '.wsp....spw.',
      'wssp....spsw',
      'wssp....spsw',
      'wsspp..ppssw',
      'wsssppppsssw',
      '.wssssssssw.',
      '..wsoooosw..',
      '...soggos...',
      '...soggos...',
      '....oooo....',
      '....ssss....',
    ], { w: 0xc4d0dc, s: 0x8e9cae, p: SLATE, o: BRASS, g: gem + GLOW }, -1, 2);
    draw(c, 'front', 13, 0, ['gg', 'gg'], { g: gem + GLOW }, -2, 3);
    // The ring end, for the other size.
    return draw(c, 'front', -5, -2, ['.sssss', 'ss...s', 's....s', 'ss..ss', '.ssss.'].map((r) => r.replace(/s/g, 'w')), { w: STEEL });
  },
  coil: (c, gem) => {
    for (let y = -6; y <= 4; y++) c.box(0, y, 0, 1, y, 1, WOOD).set(0, y, 1, 0xa06c48);
    for (let y = -2; y <= 2; y++) c.box(0, y, 0, 1, y, 1, y % 2 ? GRIP : 0x6b4636);
    c.box(-1, -8, -1, 2, -7, 2, BRASS).box(-1, 4, -1, 2, 5, 2, BRASS).box(-2, 5, -2, 3, 5, 3, 0xa9692a);
    // Copper wound round a white core, a disc at each end.
    c.box(0, 6, 0, 1, 14, 1, CREAM);
    for (let y = 6; y <= 13; y++) {
      const k = y % 2 ? 0xd8743a : 0xf0a060;
      c.box(-1, y, -1, 2, y, 2, k);
      if (y % 2) c.box(-2, y, 0, 3, y, 1, k).box(0, y, -2, 1, y, 3, k);
    }
    c.box(-2, 14, -2, 3, 14, 3, BRASS).box(-1, 15, -1, 2, 15, 2, PALE_GOLD);
    // The bulb, caught between two prongs.
    c.box(-1, 17, -1, 2, 20, 2, gem + GLOW).box(0, 16, 0, 1, 21, 1, gem + GLOW).box(0, 18, 0, 1, 19, 2, 0xffffff + GLOW);
    for (const [x, d] of [[-2, -1], [3, 1]]) c.box(x + d, 14, 0, x + d, 15, 1, BRASS).box(x + d, 16, 0, x + d, 20, 1, STEEL).box(x, 21, 0, x + d, 22, 1, PALE).set(x + d, 23, 0, gem + GLOW);
    return c;
  },
  popper: (c, gem) => {
    // A flared brass blunderbuss on a painted stock, a mouse already in the barrel.
    c.box(-1, -1, -6, 2, 1, 1, RED).box(-1, -2, -7, 2, 0, -4, CRIMSON).box(-1, 1, -6, 2, 1, -3, 0xf0705a).box(-1, -2, -8, 2, 1, -8, BRASS);
    c.box(0, -5, -1, 1, -2, 1, GRIP).box(0, -3, 3, 1, -2, 3, BRASS);
    c.box(-1, 0, 1, 2, 3, 9, STEEL).box(-1, 3, 1, 2, 3, 9, PALE).box(-1, 0, 1, 2, 0, 9, SLATE).box(-2, -1, 2, 3, 4, 3, BRASS).box(-2, -1, 7, 3, 4, 7, BRASS);
    for (let i = 0; i < 4; i++) {
      const w = i + 1;
      for (let x = -w; x <= w + 1; x++) for (let y = 1 - w; y <= 2 + w; y++) if (Math.min(x + w, w + 1 - x) + Math.min(y - 1 + w, 2 + w - y) >= 1) c.set(x, y, 10 + i, i === 3 ? PALE_GOLD : BRASS);
    }
    c.box(-3, -1, 12, 4, 4, 13, GRIP);
    for (let x = -4; x <= 5; x++) for (let y = -3; y <= 6; y++) if (c.get(x, y, 13) === GRIP && (x === -4 || x === 5 || y === -3 || y === 6)) c.set(x, y, 13, BRASS);
    // Nose, ears and eyes.
    c.box(-1, 0, 13, 2, 3, 15, 0xb8b0c4).box(0, 1, 16, 1, 1, 16, 0xff8aa0).box(-2, 3, 14, -1, 5, 14, 0xff9ab0).box(2, 3, 14, 3, 5, 14, 0xff9ab0).set(-1, 2, 16, 0x1f1a30).set(2, 2, 16, 0x1f1a30);
    // The spring drum on top, wound with a key.
    c.box(-1, 4, 0, 2, 7, 4, BRASS).box(0, 5, 5, 1, 6, 5, gem + GLOW).box(3, 5, 1, 3, 6, 3, gem + GLOW).box(-2, 5, 1, -2, 6, 3, gem + GLOW).box(0, 8, 2, 1, 8, 2, SLATE);
    return c.box(-2, 9, 2, 3, 11, 2, PALE_GOLD).box(-1, 10, 2, -1, 10, 2, -1).box(2, 10, 2, 2, 10, 2, -1).box(0, 11, 2, 1, 11, 2, -1);
  },
  maul: (c, gem) => {
    const iron = 0x74859a;
    const shade = 0x55637a;
    c.box(0, -5, 0, 1, 12, 1, WOOD).box(0, -5, 0, 0, 12, 0, 0x6b4229);
    // Wrapped grip, pommel and collar.
    for (let y = -3; y <= 3; y++) c.box(-1, y, -1, 2, y, 2, y % 2 ? GRIP : 0x6b4636);
    c.box(-1, -7, -1, 2, -5, 2, BRASS).box(0, -8, 0, 1, -8, 1, 0xffd98a).box(-1, 9, -1, 2, 10, 2, BRASS);
    // Head: an iron block between two pale striking faces.
    c.box(-4, 11, -3, 5, 17, 4, iron).box(-4, 11, -3, 5, 11, 4, shade).box(-1, 11, -4, 2, 18, 5, BRASS).box(-1, 11, -4, 2, 11, 5, 0xa9692a);
    for (const x of [-6, 6]) c.box(x, 10, -4, x + 1, 18, 5, 0xd5dfe8).box(x, 10, -4, x + 1, 10, 5, 0x9aa9ba);
    c.box(-5, 12, -2, -5, 16, 3, BRASS).box(5, 12, -2, 5, 16, 3, BRASS);
    // A gem on each side, a rune cut beside it, rivets on the corners.
    for (const z of [-5, 6]) c.box(0, 13, z, 1, 16, z, gem + GLOW).box(-1, 14, z, 2, 15, z, gem + GLOW);
    for (const z of [-3, 4]) for (const x of [-3, 4]) c.set(x, 16, z, 0xffd98a).set(x, 12, z, 0xffd98a).box(x, 13, z, x, 15, z, shade);
    return c.box(0, 19, 0, 1, 20, 1, 0xffd98a);
  },
  bow: (c, gem) => {
    const light = 0xe0a058;
    const wood = 0xb8763a;
    const deep = 0x7a4826;
    for (let y = -13; y <= 13; y++) {
      const a = Math.abs(y);
      // A deep curve that flicks forward again at the tips.
      const z = a > 11 ? a - 12 : Math.round(5.4 - 6.4 * (a / 11.5) ** 2);
      const next = a >= 11 ? z : Math.round(5.4 - 6.4 * ((a + 1) / 11.5) ** 2);
      c.box(0, y, Math.min(z, next), 1, y, z + (a < 9 ? 1 : 0), wood).box(0, y, z + (a < 9 ? 1 : 0), 1, y, z + (a < 9 ? 1 : 0), light).set(1, y, Math.min(z, next), deep);
    }
    // Leather grip between two brass bands, bindings further out.
    c.box(0, -2, 4, 1, 2, 7, GRIP);
    for (const y of [-2, 0, 2]) c.box(0, y, 4, 1, y, 7, 0x6b4636);
    for (const y of [-3, 3]) c.box(0, y, 4, 1, y, 7, BRASS);
    c.paint((_x, y, _z, k) => (Math.abs(y) === 7 && k !== GRIP ? 0xd9432f : Math.abs(y) === 9 ? BRASS : null));
    c.box(0, -12, -1, 0, 12, -1, 0xf4eedc);
    for (const y of [-13, 13]) c.box(0, y, 0, 1, y, 2, BRASS).box(0, y + Math.sign(y), 1, 1, y + Math.sign(y), 2, gem + GLOW);
    return c;
  },
};

export const weaponPart = (kind: WeaponKind, gem: number): Part => ({
  key: `arm-${kind}-${gem}`,
  at: kind === 'ringblade' ? [0, -5, 4] : [0, -4, 1],
  carve: () => SHAPES[kind](new Carve(), gem),
});
