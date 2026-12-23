import { Carve } from '../../engine/carve';
import type { Worn } from '../heroes';
import type { Part } from '../models';

export const part = (key: string, at: [number, number, number], make: (c: Carve) => Carve): Part => ({ key, at, carve: () => make(new Carve()) });

/** Lighter or darker by a flat amount. */
export const shift = (c: number, by: number) => [16, 8, 0].reduce((o, b) => o | (Math.max(0, Math.min(255, ((c >> b) & 255) + by)) << b), 0);

/** Speckles voxels of one colour so they read as hair. */
export function tuft(c: Carve, fur: number) {
  const lit = shift(fur, 26);
  const dim = shift(fur, -30);
  c.paint((x, y, z, k) => (k !== fur ? null : (x * 7 + y * 13 + z * 5 + 900) % 5 === 0 ? lit : (x * 3 + y * 5 + z * 11 + 900) % 4 === 0 ? dim : null));
}

export interface Metals {
  trim: number;
  gold: number;
  rust: number;
  gem: number;
}
/** A charm hanging from the belt; `at` is where its near side, middle and centre line sit. */
export function hang(c: Carve, worn: Worn, m: Metals, [x, y, z]: [number, number, number]): Carve {
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, k: number) => c.box(x + x0, y + y0, z + z0, x + x1, y + y1, z + z1, k);
  if (worn.cut === 'Ring') {
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (Math.abs(Math.hypot(a, b) - 2) < 0.6) box(0, b - 1, a, 1, b - 1, a, m.trim);
    box(0, 2, -1, 1, 3, 1, m.gem);
    box(0, 3, 0, 2, 3, 0, m.gem);
  } else if (worn.cut === 'Bell') {
    box(0, 2, -1, 2, 2, 1, m.gold);
    box(0, 0, -1, 2, 1, 1, m.trim);
    box(-1, -1, -2, 3, -1, 2, m.trim);
    box(-1, -2, -2, 3, -2, 2, m.gold);
    box(1, 3, 0, 1, 3, 0, m.rust);
    box(1, -4, 0, 1, -3, 0, m.gem);
    box(0, -1, 2, 2, -1, 2, m.rust);
  } else if (worn.cut === 'Locket') {
    box(0, -2, -1, 1, 2, 1, m.trim);
    box(0, -1, -2, 1, 1, 2, m.trim);
    box(1, -1, -1, 2, 1, 1, m.gem);
    box(1, 1, 0, 2, 1, 0, m.gold);
    box(0, 3, -1, 0, 3, -1, m.gold);
    box(0, 3, 1, 0, 3, 1, m.gold);
    box(0, -3, 0, 0, -3, 0, m.trim);
  } else {
    lantern(c, m, [x, y, z]);
    box(0, 3, -1, 2, 3, 1, m.gold);
    box(1, 4, 0, 1, 4, 0, m.trim);
    box(1, -3, 0, 1, -3, 0, m.gold);
  }
  return c;
}
export function lantern(c: Carve, m: Metals, [x, y, z]: [number, number, number]): Carve {
  c.box(x, y - 2, z - 1, x + 2, y + 2, z + 1, m.gem).box(x, y + 2, z - 1, x + 2, y + 2, z + 1, m.trim).box(x, y - 2, z - 1, x + 2, y - 2, z + 1, m.trim).set(x + 1, y + 3, z, m.rust);
  for (const a of [0, 2]) for (const b of [-1, 1]) c.box(x + a, y - 1, z + b, x + a, y + 1, z + b, m.rust);
  return c;
}
