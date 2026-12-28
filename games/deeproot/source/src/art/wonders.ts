import type { Carve } from '../engine/carve';
import { GLOW } from '../engine/voxel';
import { grain, INK, limb, shift } from './kit';

// One of a kind: a single great thing in each country, asleep until somebody brings it what it wants.

type Draw = (c: Carve) => unknown;
type Ink = (x: number, y: number, z: number) => number;
const speck = (base: number, by = 20): Ink => (x, y, z) => { const g = grain(x, y, z); return g < 12 ? shift(base, by) : g > 85 ? shift(base, -by) : base; };
const ball = (c: Carve, x: number, y: number, z: number, w: number, h: number, d: number, ink: Ink) => {
  for (let a = -w; a <= w; a++) for (let b = -h; b <= h; b++) for (let e = -d; e <= d; e++) if (y + b >= 0 && (a / (w + 0.4)) ** 2 + (b / (h + 0.4)) ** 2 + (e / (d + 0.4)) ** 2 <= 1) c.set(x + a, y + b, z + e, ink(a, b, e));
};
const disc = (c: Carve, y: number, r: number, ink: Ink, rough = 0) => {
  const R = Math.ceil(r);
  for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) if (Math.hypot(x, z) + (grain(x >> 1, 1, z >> 1) % 5) * rough <= r) c.set(x, y, z, ink(x, y, z));
};
/** Lit when the thing is awake, plain when it is not. */
const lit = (on: boolean, hot: number, cold: number) => (on ? hot + GLOW : cold);

const make: ((c: Carve, on: boolean) => void)[] = [
  // The listening stump: older than the tunnels, with an ear grown on the front.
  (c, on) => {
    for (let y = 0; y <= 23; y++) {
      const r = 13 + (y < 5 ? (5 - y) * 0.9 : 0);
      for (let x = -18; x <= 18; x++) for (let z = -18; z <= 18; z++) {
        const a = Math.atan2(x, z), d = Math.hypot(x, z), e = r + Math.sin(a * 7) * 1.3 + (y > 19 ? Math.sin(a * 3 + 1) * 2 - (y - 19) * 0.4 : 0);
        if (d > e || (d < e - 3.4 && y > 9)) continue;
        c.set(x, y, z, d < e - 2.2 ? (y === 9 ? ((d | 0) % 3 ? 0xb07c50 : 0x8a5a3a) : 0x5a3424) : Math.round(a * 11 + Math.sin(y * 0.3)) % 3 === 0 ? 0x54302c : speck(0x85583a)(x, y, z));
      }
    }
    for (const [a, l] of [[0.9, 19], [2.3, 18], [3.9, 19], [5.4, 18]]) limb(c, [Math.round(Math.sin(a) * 11), 4, Math.round(Math.cos(a) * 11)], [Math.round(Math.sin(a) * l), 0, Math.round(Math.cos(a) * l)], 2.6, 1, speck(0x6b4229));
    // The ear.
    for (let a = -7; a <= 7; a++) for (let b = -9; b <= 9; b++) { const r = Math.hypot(a / 7, b / 9); if (r > 1) continue; const rim = r > 0.68 || (Math.abs(r - 0.42) < 0.12 && a < 3); c.box(a, 13 + b, 12, a, 13 + b, rim ? 17 : 14, rim ? (r > 0.86 ? 0xf0c8a0 : 0xd89870) : r < 0.3 ? lit(on, 0xffd86a, INK) : 0xa8644c); }
    for (const [x, y, z, r] of [[-13, 12, 6, 3], [13, 16, 4, 3], [12, 8, 8, 2]]) ball(c, x, y, z, r, 1, r, (_, b) => (b > 0 ? 0x74e6d0 : 0x2fa8a0));
    c.paint((x, y, z, k) => (y > 18 && k !== 0x5a3424 && grain(x, 2, z) < 40 ? 0x7cb84e : null));
  },
  // The stopped clock: it kept good time for somebody.
  (c, on) => {
    for (const [y, r] of [[0, 14], [1, 14], [2, 13], [3, 12]]) c.slab(y, r, -r, r, 2, y & 1 ? 0x6c7088 : 0x8e93aa);
    for (let y = 4; y <= 38; y++) c.slab(y, 9, -9, 9, 1, 0x7d8199);
    c.paint((x, y, z, k) => (k !== 0x7d8199 ? null : y % 5 === 0 || (x + z + (Math.floor(y / 5) % 2) * 4 + 80) % 8 === 0 ? 0x565a72 : speck(0x868aa2)(x, y, z)));
    for (const y of [22, 38]) c.slab(y, 11, -11, 11, 2, 0xa8acc0).slab(y + 1, 10, -10, 10, 2, 0x6c7088);
    for (let y = 40; y <= 52; y++) { const w = 10 - Math.floor((y - 40) * 0.8); if (w > 0) c.slab(y, w, -w, w, 1, (y & 1) ? 0x3f8f86 : 0x2c5a60); }
    c.paint((x, y) => (y > 43 && x > 1 + (52 - y) * 0.2 + (grain(x, y, 2) % 3) ? -1 : null));
    // The face, at ten to four.
    for (let a = -8; a <= 8; a++) for (let b = -8; b <= 8; b++) { const r = Math.hypot(a, b); if (r > 8.3) continue; c.box(a, 31 + b, 9, a, 31 + b, r > 6.8 ? 12 : 11, r > 6.8 ? 0xf0b04a : lit(on, 0xffe8a8, 0xd8d0b8)); if (r > 5.2 && r < 6.4 && (!a || !b || Math.abs(Math.abs(a) - Math.abs(b)) < 1)) c.set(a, 31 + b, 11, INK); }
    limb(c, [0, 31, 12], [-5, 33, 12], 0.6, 0.4, () => INK); limb(c, [0, 31, 12], [3, 27, 12], 0.8, 0.5, () => 0xa83c34);
    // The pendulum behind its window, and a very small door.
    c.box(-4, 7, 9, 4, 20, 10, 0x363850).box(-3, 8, 9, 3, 19, 10, INK).box(on ? 1 : 0, 12, 10, on ? 1 : 0, 19, 10, 0xf0b04a);
    ball(c, on ? 2 : 0, 11, 10, 2, 2, 1, () => lit(on, 0xffd24a, 0xb87c34));
    c.box(-3, 4, 10, 3, 5, 12, 0xa8acc0);
  },
  // The drowned bell: too heavy to carry off, so the moss has kept it.
  (c, on) => {
    disc(c, 0, 18, speck(0x2c5a60), 0.5);
    for (const s of [-1, 1]) for (let y = 1; y <= 34; y++) c.box(s * 14 - 3, y, -3, s * 14 + 3, y, 3, y % 6 === 0 ? 0x24403f : speck(0x5f8a84)(s, y, y >> 1));
    for (let x = -18; x <= 18; x++) { const h = 35 + Math.round((1 - (x / 18) ** 2) * 5); c.box(x, 34, -4, x, h, 4, (x + 40) % 6 === 0 ? 0x24403f : 0x6f9c94); }
    for (let y = 8; y <= 31; y++) {
      const t = (y - 8) / 23, r = y < 11 ? 11.5 - (y - 8) * 0.5 : 9.8 - t * t * 5.5;
      for (let x = -12; x <= 12; x++) for (let z = -12; z <= 12; z++) { const d = Math.hypot(x, z); if (d <= r && d > r - 2) c.set(x, y, z, y === 11 || y === 25 ? lit(on, 0x8cffd8, 0xd8942c) : y < 10 ? 0xf0b04a : grain(x >> 1, y >> 1, z >> 1) < 26 ? 0x4fae92 : speck(0xb87c34)(x, y, z)); }
    }
    c.box(-1, 32, -1, 1, 34, 1, 0x565b6c).box(0, 8, 0, 0, 28, 0, 0x565b6c);
    ball(c, 0, 6, 0, 3, 3, 3, () => lit(on, 0x9affee, 0x8c4628));
    c.paint((x, y, z, k) => (y > 36 && grain(x, 0, z) < 60 ? (grain(x, 1, z) < 30 ? 0x4cb890 : 0x3f8f86) : k >= 0 && y > 28 && Math.abs(x) > 10 && grain(x, y >> 2, z) < 16 ? 0x4cb890 : null));
    for (const [x, z, h] of [[-9, 11, 7], [8, 13, 5], [15, 8, 6], [-15, 9, 4]]) { c.box(x, 1, z, x + 1, h, z + 1, 0xd8e4d0); ball(c, x, h + 1, z, 3, 1, 3, (_, b) => (b < 0 ? lit(on, 0x40f0e0, 0x2f8c88) : 0x2fa8a0)); }
  },
  // The half face: the rest of it is a long way down.
  (c, on) => {
    disc(c, 0, 20, speck(0xe0c07c, 14), 0.6); disc(c, 1, 16, speck(0xe0c07c, 14), 0.8);
    ball(c, 0, 10, 0, 13, 20, 11, (x, y, z) => (Math.round(y + x * 0.2) % 9 === 0 ? 0xa87a48 : speck(0xd0a062, 14)(x, y, z)));
    // Brow, nose, mouth and the band across the head.
    for (let x = -10; x <= 10; x++) c.box(x, 19 - (Math.abs(x) >> 3), 7, x, 21 - (Math.abs(x) >> 3), 12 - (Math.abs(x) >> 2), 0xe8c078);
    c.box(-2, 9, 10, 2, 19, 13, 0xe0b46c).box(-3, 8, 10, 3, 10, 14, 0xe8c078).box(-6, 4, 10, 6, 5, 12, 0xa87a48).box(-5, 3, 10, 5, 3, 13, 0xe0b46c);
    for (const s of [-1, 1]) for (let a = 0; a < 6; a++) c.box(s * (4 + a), on ? 14 : 15, 9, s * (4 + a), on ? 17 : 15, 11 - (a >> 1), on ? 0x6fffe0 + GLOW : 0x4a3626);
    for (let y = 23; y <= 26; y++) c.paint((x, Y, z, k) => (Y === y ? (y === 23 || y === 26 ? 0xf0b04a : (x + z + 60) % 4 < 2 ? 0x2f9c96 : 0xa83c34) : k === -9 ? null : null));
    ball(c, 0, 25, 10, 2, 2, 2, () => lit(on, 0x6fffe0, 0xd9432f));
    for (const s of [-1, 1]) c.box(s * 13, 8, -3, s * 15, 18, 3, 0xc08c50).box(s * 14, 5, -1, s * 14, 7, 1, 0xf0b04a);
    // A piece of it has come away, and lies where it fell.
    c.paint((x, y, z) => (x > 6 && y > 24 + (grain(x, 3, z) % 3) - (x - 6) ? -1 : null)); ball(c, 15, 3, 10, 4, 3, 3, speck(0xc08c50));
  },
  // The ship that came down the river before the river froze.
  (c, on) => {
    disc(c, 0, 20, (x, y, z) => ((x * 3 + z * 5 + 200) % 13 === 0 ? 0xf4fcff : speck(0x86c4ee, 14)(x, y, z)), 0.4);
    for (let z = -17; z <= 19; z++) {
      const t = (z + 17) / 36, w = Math.round(8.5 * Math.sin(Math.min(1, 0.32 + (1 - t) * 1.6) * Math.PI * 0.5) * (t > 0.6 ? Math.sqrt(Math.max(0, (1 - t) / 0.4)) : 1)), up = Math.round(((t - 0.45) ** 2) * 22);
      for (let y = 1; y <= 10 + up; y++) { const q = Math.min(w, Math.round(w * (0.45 + y * 0.07))); c.box(-q, y, z, -q, y, z, y % 3 === 0 ? 0x4a2a1c : 0x8a5230).box(q, y, z, q, y, z, y % 3 === 0 ? 0x4a2a1c : 0x8a5230); if (y === 7) c.box(-q, y, z, q, y, z, (z + 40) % 3 ? 0xb07c50 : 0x85583a); if (y === 10 + up) c.box(-q - 1, y, z, -q, y, z, 0xf0b04a).box(q, y, z, q + 1, y, z, 0xf0b04a); }
    }
    limb(c, [0, 14, 17], [0, 26, 21], 2, 1.4, speck(0x6b4229)); ball(c, 0, 27, 21, 2, 3, 3, speck(0xc08a50)); c.set(-2, 28, 23, INK).set(2, 28, 23, INK);
    c.box(-1, 7, -2, 1, 44, 0, 0x6b4229).box(-13, 38, -1, 13, 39, -1, 0x85583a).box(0, 45, -1, 0, 49, -1, 0x6b4229);
    for (let x = -12; x <= 12; x++) { const n = on ? 21 - (Math.abs(x) >> 2) : 3 + (grain(x, 4, 4) % 5); for (let k = 0; k < n; k++) c.set(x, 37 - k, on ? 1 + Math.round(Math.sin((k / n) * Math.PI) * 4) : 0, on ? (Math.abs(x) < 4 && k > 5 && k < 14 ? 0x3a8ce0 : (x + 40) % 6 === 0 ? 0xd0dcec : 0xf4faff) : 0x8c9cb4); }
    c.box(1, 46, -1, 7, 48, -1, 0xd9432f);
    for (const [x, z] of [[-9, -10], [9, -10]]) c.box(x, 12, z, x, 15, z, 0x565b6c).box(x - 1, 9, z - 1, x + 1, 11, z + 1, lit(on, 0xffd86a, 0x4a5a74));
    for (const [x, z, h] of [[-13, 4, 9], [13, 7, 7], [12, -9, 11], [-12, -12, 7], [-7, 15, 5], [8, 15, 6]]) limb(c, [x, 0, z], [x + (x > 0 ? 3 : -3), h, z], 3, 0.6, (_, y) => (y > h - 2 ? 0xf4fcff : speck(0xa8dcff, 14)(x, y, z)));
  },
  // The choir: nine voices, each one holding its breath.
  (c, on) => {
    disc(c, 0, 18, speck(0x3a2a60), 0.5); disc(c, 1, 15, speck(0x4b3676), 0.4);
    for (let k = 0; k < 9; k++) {
      const a = (k - 4) * 0.42, h = [16, 23, 19, 31, 40, 34, 22, 27, 15][k], x = Math.round(Math.sin(a) * 13), z = Math.round(-Math.cos(a) * 10 + 4), w = k === 4 ? 3 : 2;
      for (let y = 1; y <= h; y++) { const r = y > h - 5 ? Math.max(0, w - ((y - h + 5) >> 1)) : w; for (let p = -r; p <= r; p++) for (let q = -r; q <= r; q++) if (Math.abs(p) + Math.abs(q) <= r + (r > 1 ? 1 : 0)) c.set(x + p, y, z + q, y > h - 3 ? lit(on, 0xffe0ff, 0xc8a0e8) : p < 0 ? 0xb070f0 : p > 0 ? 0x6238a8 : 0x8450d0); }
      // Every one of them has a mouth.
      c.box(x - 1, h - 11, z + w - 1, x + 1, h - 8, z + w + 1, lit(on, 0xffc0f6, 0x1a1030));
    }
    c.box(-4, 2, 9, 4, 5, 12, 0x5a4289).box(-5, 6, 8, 5, 6, 13, 0x8c70c8).box(-3, 7, 10, 3, 7, 12, 0xf4ead0).box(0, 7, 10, 0, 7, 12, 0xa83c34);
  },
  // Whoever used this did not go through doors.
  (c, on) => {
    for (const [y, r] of [[0, 17], [1, 17], [2, 16]]) c.slab(y, r, -12, 12, 3, y & 1 ? 0x3a3038 : 0x564552);
    for (let y = 3; y <= 9; y++) c.slab(y, 11 - (y >> 1), -8 + (y >> 2), 8 - (y >> 2), 1, 0x4a4e60);
    for (let y = 10; y <= 15; y++) c.slab(y, 5, -5, 5, 1, 0x3f4252);
    for (let y = 16; y <= 24; y++) c.slab(y, 7 + ((y - 16) >> 1), -7, 7, 1, 0x565b6c);
    for (let k = 0; k <= 10; k++) c.box(-10 - k, 19 + (k >> 2), -5 + (k >> 1), -10 - k, 24, 5 - (k >> 1), 0x565b6c); 
    c.box(10, 20, -6, 15, 24, 6, 0x4a4e60);
    c.paint((x, y, z, k) => (y === 24 ? (grain(x, y, z) < 16 ? 0xdce4ee : 0xa9b8c8) : k === 0x565b6c || k === 0x4a4e60 || k === 0x3f4252 ? (grain(x >> 1, y >> 1, z >> 1) < 12 ? 0x8a4a34 : speck(k, 14)(x, y, z)) : null));
    // A bar still on it, and the hammer leaning where it was left.
    c.box(-7, 25, -2, 9, 27, 1, lit(on, 0xff7a24, 0x5c4a44)); if (on) c.box(-3, 25, -2, 5, 27, 1, 0xffd86a + GLOW).box(-5, 28, 0, -5, 30, 0, 0xffb040 + GLOW).box(6, 28, -1, 6, 31, -1, 0xffb040 + GLOW);
    limb(c, [13, 2, 13], [8, 30, 9], 1.5, 1.3, (x, y) => (y % 7 < 2 ? 0xd9432f : 0x85583a));
    for (let x = -5; x <= 5; x++) c.box(8 + x, 30, 5, 8 + x, 37, 13, Math.abs(x) > 3 ? 0xa9b8c8 : 0x565b6c);
    c.box(3, 33, 13, 13, 34, 13, 0xf0b04a);
  },
  // Woven from the inside, for something that has since got up and left. Or not.
  (c, on) => {
    disc(c, 0, 18, speck(0x4c3e4c), 0.5);
    for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, s = Math.sin(a), q = Math.cos(a), tall = q < 0.3; limb(c, [Math.round(s * 17), 0, Math.round(q * 17)], [Math.round(s * 13), 11, Math.round(q * 13)], 2.4, 2, speck(k % 2 ? 0xcabcac : 0xb8a898)); if (tall) { limb(c, [Math.round(s * 13), 11, Math.round(q * 13)], [Math.round(s * 12), 26, Math.round(q * 12)], 2, 1.4, speck(0xb8a898)); limb(c, [Math.round(s * 12), 26, Math.round(q * 12)], [Math.round(s * 3), 37, Math.round(q * 3 - 1)], 1.4, 1, speck(0xcabcac)); } }
    for (const y of [5, 9]) for (let k = 0; k < 90; k++) { const a = (k / 90) * Math.PI * 2, r = 15.5 - y * 0.2 + Math.sin(a * 7) * 1.2; c.box(Math.round(Math.sin(a) * r), y, Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), y + 1, Math.round(Math.cos(a) * r), 0xdccebe); }
    ball(c, 0, 4, 0, 12, 4, 12, (x, y, z) => ((x + z + 60) % 5 === 0 ? 0x74a8d8 : speck(0x4f7ab8, 16)(x, y, z)));
    ball(c, 0, 12, 0, 6, 7, 6, (x, y, z) => (on ? ((x * 2 + y * 3 + z + 90) % 7 === 0 ? 0xffffff : 0xb8ecff) + GLOW : speck(0x8ca0b4, 14)(x, y, z)));
    c.box(0, 30, -1, 0, 35, -1, 0xf0b04a); for (const [x, y] of [[-3, 29], [0, 27], [3, 29]]) ball(c, x, y, -1, 1, 1, 1, () => lit(on, 0xffe8a0, 0xa89868));
    for (const [x, z] of [[-13, 12], [13, 12], [5, 17], [-6, 17]]) c.box(x, 1, z, x, 4, z, 0x5f9e40).box(x - 1, 5, z - 1, x + 1, 6, z + 1, 0x8cc0f0);
  },
  // It is smaller than it looked from below.
  (c, on) => {
    for (let x = -19; x <= 19; x++) for (let z = -15; z <= 15; z++) { const r = Math.hypot(x, z * 1.2); if (r > 18.5) continue; const h = r > 13 ? Math.round(4 - Math.abs(r - 15.5) * 1.3) : 0; c.box(x, 0, z, x, Math.max(0, h), z, speck(r > 13 ? 0x3a4678 : 0x242c56, 14)(x, h, z)); }
    for (let a = -19; a <= 19; a++) for (let b = -19; b <= 19; b++) {
      const r = Math.hypot(a, b), n = Math.hypot(a - 9, b - 6);
      if (r > 18.6 || n < 14.6) continue;
      const thick = Math.min(5, Math.round((18.6 - r) * 0.9 + 1), Math.round((n - 14) * 0.9 + 1));
      for (let z = -thick; z <= thick; z++) { const pit = [[-13, 2, 3], [-9, -10, 3], [-12, 10, 2], [0, -15, 2]].some(([p, q, s]) => Math.hypot(a - p, b - q) < s && z > thick - 2); if (!pit) c.set(a, 20 + b, z, on ? ((grain(a, b, z) < 18 ? 0xffffff : z < 0 ? 0xc8dcff : 0xf0f4ff) + GLOW) : speck(0xb4bcd4, 18)(a, b, z)); else if (z === thick - 1) c.set(a, 20 + b, z, on ? 0xa0c0f8 + GLOW : 0x7c86a8); }
    }
    for (const [x, y, z, h] of [[-14, 2, 10, 7], [13, 2, 8, 9], [8, 1, 12, 5], [15, 2, -6, 6]]) limb(c, [x, y, z], [x + 1, y + h, z], 2, 0.5, (_, Y) => (Y > y + h - 3 ? lit(on, 0xe8f6ff, 0x9cd0ff) : 0x4c70d8));
  },
];

/** Asleep, then awake. */
export const WONDERS: Draw[][] = [false, true].map((on) => make.map((f) => (c: Carve) => f(c, on)));
