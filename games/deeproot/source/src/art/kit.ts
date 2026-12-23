import * as THREE from 'three';
import { Carve } from '../engine/carve';

/** One fine voxel, in world units. */
export const FINE = 0.06;
export const INK = 0x1f1a30;
export const WHITE = 0xffffff;

export const grain = (x: number, y: number, z: number) => (((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) >>> 0) % 97;
/** Lighter or darker by a flat amount. */
export const shift = (c: number, by: number) => [16, 8, 0].reduce((o, b) => o | (Math.max(0, Math.min(255, ((c >> b) & 255) + by)) << b), 0) | (c & 0x1000000);

/** Break one colour up into itself, a lighter chip and a darker one. */
export const mottle = (c: Carve, base: number, lit: number, dark: number, much = 9) => c.paint((x, y, z, k) => (k !== base ? null : grain(x, y, z) < much ? lit : grain(x, y, z) > 97 - much ? dark : null));

/** A stone, roughly boxy, with a lit top. */
export function rock(c: Carve, x: number, z: number, w: number, d: number, h: number, base: number, lit: number, dark: number, y0 = 0) {
  for (let y = 0; y < h; y++) {
    const s = Math.round((y * y) / (h + 1));
    for (let a = -w + s; a <= w - s; a++) for (let b = -d + s; b <= d - s; b++) if (w - s - Math.abs(a) + (d - s - Math.abs(b)) > 0) c.set(x + a, y0 + y, z + b, y === h - 1 ? lit : grain(x + a, y, z + b) < 10 ? lit : y === 0 || grain(x + a, y, z + b) > 88 ? dark : base);
  }
}

/** A tapering limb: square rings strung between two points. */
export function limb(c: Carve, a: number[], b: number[], ra: number, rb: number, paint: (x: number, y: number, z: number) => number) {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 1.5) || 1;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const r = ra + (rb - ra) * t;
    const q = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t);
    const [X, Y, Z] = q.map(Math.round);
    const R = Math.round(r);
    for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) {
      if (Math.abs(x) + Math.abs(y) + Math.abs(z) > r * 2.2 + 0.2) continue;
      if (Math.abs(X + x) < 63 && Math.abs(Y + y) < 63 && Math.abs(Z + z) < 63) c.set(X + x, Y + y, Z + z, paint(X + x, Y + y, Z + z));
    }
  }
  return c;
}

const cache = new Map<string, THREE.BufferGeometry>();
export function geo(key: string, make: (c: Carve) => unknown, size = FINE): THREE.BufferGeometry {
  let g = cache.get(key);
  if (!g) {
    const c = new Carve();
    make(c);
    cache.set(key, (g = c.build(size)));
  }
  return g;
}
