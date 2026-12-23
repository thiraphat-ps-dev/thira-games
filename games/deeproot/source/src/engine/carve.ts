import type * as THREE from 'three';
import { Vox } from './voxel';

const key = (x: number, y: number, z: number) => x + 64 + ((y + 64) << 7) + ((z + 64) << 14);

/**
 * Fine voxels placed around an origin: x runs left and right of 0, y is up and
 * +z is the front. Both corners of a box are included.
 */
export class Carve {
  readonly cells = new Map<number, number>();

  set(x: number, y: number, z: number, c: number): this {
    if (c < 0) this.cells.delete(key(x, y, z));
    else this.cells.set(key(x, y, z), c);
    return this;
  }
  get(x: number, y: number, z: number): number {
    return this.cells.get(key(x, y, z)) ?? -1;
  }
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: number): this {
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, z, c);
    return this;
  }
  /** The same box on both sides. */
  pair(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: number): this {
    return this.box(x0, y0, z0, x1, y1, z1, c).box(-x1, y0, z0, -x0, y1, z1, c);
  }
  /** One level of a body: half-width, back, front, and how many corner steps are cut. */
  slab(y: number, half: number, z0: number, z1: number, cut: number, c: number): this {
    for (let z = z0; z <= z1; z++)
      for (let x = -half; x <= half; x++) if (half - Math.abs(x) + Math.min(z - z0, z1 - z) >= cut) this.set(x, y, z, c);
    return this;
  }
  /** Repaint what is already there; null leaves a voxel alone, -1 removes it. */
  paint(fn: (x: number, y: number, z: number, c: number) => number | null): this {
    for (const [k, c] of [...this.cells]) {
      const [x, y, z] = [(k & 127) - 64, ((k >> 7) & 127) - 64, ((k >> 14) & 127) - 64];
      const next = fn(x, y, z, c);
      if (next !== null) this.set(x, y, z, next);
    }
    return this;
  }
  /**
   * Pixel art pressed onto the front (or the back): rows run top to bottom from
   * height `top`, centred on x, and each letter colours the nearest voxel behind it.
   */
  stamp(top: number, rows: string[], colors: Record<string, number>, side: 1 | -1 = 1, raise = 0): this {
    rows.forEach((row, r) =>
      [...row].forEach((ch, i) => {
        if (!(ch in colors)) return;
        const x = i - (row.length - 1) / 2;
        for (let z = 40 * side; z !== -41 * side; z -= side)
          if (this.get(x, top - r, z) >= 0) {
            for (let k = 0; k <= raise; k++) this.set(x, top - r, z + k * side, colors[ch]);
            break;
          }
      }),
    );
    return this;
  }

  build(size: number): THREE.BufferGeometry {
    const lo = [99, 99, 99];
    const hi = [-99, -99, -99];
    this.paint((x, y, z) => {
      [x, y, z].forEach((v, i) => {
        lo[i] = Math.min(lo[i], v);
        hi[i] = Math.max(hi[i], v);
      });
      return null;
    });
    const v = new Vox(hi[0] - lo[0] + 1, hi[1] - lo[1] + 1, hi[2] - lo[2] + 1);
    this.paint((x, y, z, c) => (v.set(x - lo[0], y - lo[1], z - lo[2], c), null));
    const g = v.build(size, [0.5 - lo[0], -lo[1], 0.5 - lo[2]]);
    g.computeBoundingBox();
    return g;
  }
}
