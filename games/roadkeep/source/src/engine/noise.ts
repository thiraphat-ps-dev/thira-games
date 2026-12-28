export const hash = (x: number, y: number, z = 0) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 15), 0x5bd1e995);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Smooth noise with bumps about `s` wide, 0..1. */
export const soft = (x: number, y: number, s: number, seed = 9) => {
  const X = Math.floor(x / s), Y = Math.floor(y / s);
  const f = (t: number) => t * t * (3 - 2 * t);
  const u = f(x / s - X), v = f(y / s - Y);
  const m = (a: number, b: number, t: number) => a + (b - a) * t;
  return m(m(hash(X, Y, seed), hash(X + 1, Y, seed), u), m(hash(X, Y + 1, seed), hash(X + 1, Y + 1, seed), u), v);
};
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
/** The nearest stone of a jittered, slightly square pattern: [which, how far from its edge]. */
export function stone(x: number, z: number, size: number, seed: number): [number, number] {
  const fx = x / size, fz = z / size, X = Math.floor(fx), Z = Math.floor(fz);
  let a = 99, b = 99, id = 0;
  for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) {
    const dx = Math.abs(X + i + 0.2 + 0.6 * hash(X + i, Z + k, seed) - fx), dz = Math.abs(Z + k + 0.2 + 0.6 * hash(X + i, Z + k, seed + 1) - fz);
    const d = Math.max(dx, dz) * 0.7 + (dx + dz) * 0.3;
    if (d < a) { b = a; a = d; id = hash(X + i, Z + k, seed + 2); } else if (d < b) b = d;
  }
  return [id, (b - a) * size];
}
