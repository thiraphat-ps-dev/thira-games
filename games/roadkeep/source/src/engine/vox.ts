import * as THREE from 'three';
import { hash } from './noise';

/** One voxel, in world units: the ground, the buildings and the people all share it. */
export const S = 1 / 16;
/** Add to a colour to make that voxel light itself. */
export const GLOW = 0x1000000;
const AIR = -1;

/** Lighter or darker by a flat amount. */
export const shift = (c: number, by: number) => [16, 8, 0].reduce((o, b) => o | (Math.max(0, Math.min(255, ((c >> b) & 255) + by)) << b), 0) | (c & GLOW);
export const pick = (list: number[], r: number) => list[Math.min(list.length - 1, Math.floor(r * list.length))];

type Paint = number | ((x: number, y: number, z: number) => number);

/** Growing arrays for one mesh: positions, flat normals, and four painted bytes (the last one glows). */
export class Quads {
  pos = new Float32Array(4096 * 3);
  nor = new Int8Array(4096 * 4);
  ink = new Uint8Array(4096 * 4);
  idx: number[] = [];
  n = 0;
  add(p: ArrayLike<number>, nx: number, ny: number, nz: number, c: number, k0: number, k1: number, k2: number, k3: number, flip = false) {
    if ((this.n + 4) * 4 > this.ink.length) {
      const grow = <T extends Float32Array | Int8Array | Uint8Array>(a: T): T => { const b = new (a.constructor as new (n: number) => T)(a.length * 2); b.set(a as never); return b; };
      this.pos = grow(this.pos); this.nor = grow(this.nor); this.ink = grow(this.ink);
    }
    const { n } = this, lit = c >= GLOW;
    this.pos.set(p, n * 3);
    const ks = [k0, k1, k2, k3];
    for (let i = 0; i < 4; i++) {
      const a = (n + i) * 4, k = lit ? 1 : ks[i];
      this.nor[a] = nx * 127; this.nor[a + 1] = ny * 127; this.nor[a + 2] = nz * 127;
      this.ink[a] = Math.min(255, ((c >> 16) & 255) * k); this.ink[a + 1] = Math.min(255, ((c >> 8) & 255) * k); this.ink[a + 2] = Math.min(255, (c & 255) * k); this.ink[a + 3] = lit ? 255 : 0;
    }
    if (k0 + k2 < k1 + k3 !== flip) this.idx.push(n + 1, n + 2, n + 3, n + 1, n + 3, n); else this.idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    this.n += 4;
  }
  done(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, this.n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor.slice(0, this.n * 4), 4, true));
    g.setAttribute('ink', new THREE.BufferAttribute(this.ink.slice(0, this.n * 4), 4, true));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

/** A block of voxels to carve in: x and z run either side of 0, y goes up. Corners are included. */
export class Grid {
  readonly w: number; readonly h: number; readonly d: number;
  readonly data: Int32Array;
  constructor(readonly rx: number, readonly y0: number, readonly y1: number, readonly rz: number) {
    this.w = rx * 2 + 3; this.h = y1 - y0 + 3; this.d = rz * 2 + 3;
    this.data = new Int32Array(this.w * this.h * this.d).fill(AIR);
  }
  private at(x: number, y: number, z: number) { return x + this.rx + 1 + this.w * (y - this.y0 + 1 + this.h * (z + this.rz + 1)); }
  inside(x: number, y: number, z: number) { return Math.abs(x) <= this.rx && Math.abs(z) <= this.rz && y >= this.y0 && y <= this.y1; }
  get(x: number, y: number, z: number) { return this.inside(x, y, z) ? this.data[this.at(x, y, z)] : AIR; }
  set(x: number, y: number, z: number, c: number) { if (this.inside(x, y, z)) this.data[this.at(x, y, z)] = c; return this; }
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: Paint) {
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, z, typeof c === 'number' ? c : c(x, y, z));
    return this;
  }
  /** The same box on both sides of x = 0. */
  pair(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: Paint) { return this.box(x0, y0, z0, x1, y1, z1, c).box(-x1, y0, z0, -x0, y1, z1, c); }
  /** Round, and it may taper: radius r0 at the bottom, r1 at the top. The painter gets how far round it is too. */
  tube(cx: number, cz: number, y0: number, y1: number, r0: number, r1: number, c: (round: number, y: number, x: number, z: number) => number, hollow = 99) {
    const R = Math.ceil(Math.max(r0, r1));
    for (let y = y0; y <= y1; y++) {
      const r = r0 + ((r1 - r0) * (y - y0)) / Math.max(1, y1 - y0);
      for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) {
        const q = Math.hypot(x, z);
        if (q <= r + 0.3 && q > r - hollow) this.set(cx + x, y, cz + z, c(Math.round((Math.atan2(z, x) + Math.PI) * Math.max(3, r)), y, cx + x, cz + z));
      }
    }
    return this;
  }
  /** An egg shape with a ragged skin. */
  blob(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, rough: number, c: (x: number, y: number, z: number, out: number) => number) {
    for (let z = -Math.ceil(rz); z <= rz; z++) for (let y = -Math.ceil(ry); y <= ry; y++) for (let x = -Math.ceil(rx); x <= rx; x++) {
      const q = Math.hypot(x / rx, y / ry, z / rz);
      if (q + hash(cx + x, cy + y, cz + z) * rough <= 1) this.set(cx + x, cy + y, cz + z, c(cx + x, cy + y, cz + z, q));
    }
    return this;
  }
  /** Repaint what is there; null leaves it, -1 takes it away. */
  paint(fn: (x: number, y: number, z: number, c: number) => number | null) {
    for (let z = -this.rz; z <= this.rz; z++) for (let y = this.y0; y <= this.y1; y++) for (let x = -this.rx; x <= this.rx; x++) {
      const k = this.at(x, y, z), c = this.data[k];
      if (c === AIR) continue;
      const n = fn(x, y, z, c);
      if (n !== null) this.data[k] = n;
    }
    return this;
  }
  /** Pixel art pressed onto the front: rows from the top down, centred on x. */
  stamp(top: number, rows: string[], colors: Record<string, number>, raise = 0, cx = 0) {
    rows.forEach((row, r) => [...row].forEach((ch, i) => {
      if (!(ch in colors)) return;
      const x = cx + i - Math.floor((row.length - 1) / 2);
      for (let z = this.rz; z >= -this.rz; z--) if (this.get(x, top - r, z) >= 0) { for (let k = 0; k <= raise; k++) this.set(x, top - r, z + k, colors[ch]); break; }
    }));
    return this;
  }
  /** `still` things never turn, so the sides the camera cannot see are left out. */
  mesh(still = false, size = S): THREE.BufferGeometry {
    const { w, h, d, data } = this, q = new Quads(), step = [1, w, w * h], p = new Float64Array(12);
    const off = [-this.rx - 1.5, this.y0 - 1, -this.rz - 1.5];
    for (let z = 1; z < d - 1; z++) for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = x + w * (y + h * z), c = data[i];
      if (c === AIR) continue;
      const e = [data[i + 1] < 0, data[i - 1] < 0, data[i + w] < 0, data[i - w] < 0, data[i + w * h] < 0, data[i - w * h] < 0];
      if (!(e[0] || e[1] || e[2] || e[3] || e[4] || e[5])) continue;
      // Painted edges: light along the top rims, dark underneath.
      const edge = e[2] && (e[0] || e[1] || e[4] || e[5]) ? 1.12 : e[3] ? 0.9 : 1;
      const at = [x, y, z];
      for (let a = 0; a < 3; a++) for (let s = 0; s < 2; s++) {
        if (!e[a * 2 + s] || (still && s)) continue;
        const dir = s ? -1 : 1, u = (a + 1) % 3, v = (a + 2) % 3, f = i + step[a] * dir, k = [0, 0, 0, 0];
        for (let t = 0; t < 4; t++) {
          const du = t === 1 || t === 2 ? 1 : 0, dv = t > 1 ? 1 : 0, su = step[u] * (du * 2 - 1), sv = step[v] * (dv * 2 - 1);
          const A = data[f + su] >= 0 ? 1 : 0, B = data[f + sv] >= 0 ? 1 : 0, C = data[f + su + sv] >= 0 ? 1 : 0;
          k[t] = edge * (1 - (A && B ? 3 : A + B + C) * 0.085);
          const o = s ? 3 - t : t;
          for (let m = 0; m < 3; m++) p[o * 3 + m] = (at[m] + off[m] + (m === a ? (s ? 0 : 1) : m === u ? du : dv)) * size;
        }
        if (s) k.reverse();
        q.add(p, a === 0 ? dir : 0, a === 1 ? dir : 0, a === 2 ? dir : 0, c, k[0], k[1], k[2], k[3]);
      }
    }
    return q.done();
  }
}
