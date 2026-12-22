import * as THREE from 'three';

/** Add to a colour to make that voxel light itself (eyes, flames, runes). */
export const GLOW = 0x1000000;
const EMPTY = -1;

/** A small voxel grid with a few drawing helpers, turned into one culled mesh. */
export class Vox {
  readonly data: Int32Array;
  constructor(
    readonly w: number,
    readonly h: number,
    readonly d: number,
  ) {
    this.data = new Int32Array(w * h * d).fill(EMPTY);
  }
  get(x: number, y: number, z: number): number {
    if (x < 0 || y < 0 || z < 0 || x >= this.w || y >= this.h || z >= this.d) return EMPTY;
    return this.data[x + this.w * (y + this.h * z)];
  }
  set(x: number, y: number, z: number, c: number): this {
    if (x >= 0 && y >= 0 && z >= 0 && x < this.w && y < this.h && z < this.d) {
      this.data[x + this.w * (y + this.h * z)] = c;
    }
    return this;
  }
  /** Fill a box; both corners included. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: number): this {
    for (let z = z0; z <= z1; z++)
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, z, c);
    return this;
  }
  ball(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, c: number): this {
    for (let z = 0; z < this.d; z++)
      for (let y = 0; y < this.h; y++)
        for (let x = 0; x < this.w; x++) {
          const a = (x - cx) / rx;
          const b = (y - cy) / ry;
          const e = (z - cz) / rz;
          if (a * a + b * b + e * e <= 1) this.set(x, y, z, c);
        }
    return this;
  }
  /** Repaint filled voxels; return null to leave one alone, -1 to carve it. */
  paint(fn: (x: number, y: number, z: number, c: number) => number | null): this {
    for (let z = 0; z < this.d; z++)
      for (let y = 0; y < this.h; y++)
        for (let x = 0; x < this.w; x++) {
          const c = this.get(x, y, z);
          if (c === EMPTY) continue;
          const next = fn(x, y, z, c);
          if (next !== null) this.set(x, y, z, next);
        }
    return this;
  }
  /** Cut the four vertical edges so boxes read as rounded. */
  round(): this {
    for (let y = 0; y < this.h; y++)
      for (const [x, z] of [[0, 0], [this.w - 1, 0], [0, this.d - 1], [this.w - 1, this.d - 1]])
        this.set(x, y, z, EMPTY);
    return this;
  }

  /** `pivot` is in voxels: the point that ends up at the mesh origin. */
  build(size: number, pivot: [number, number, number]): THREE.BufferGeometry {
    const pos: number[] = [];
    const nor: number[] = [];
    const col: number[] = [];
    const glow: number[] = [];
    const idx: number[] = [];
    const color = new THREE.Color();
    const solid = (p: number[]) => this.get(p[0], p[1], p[2]) !== EMPTY;
    for (let z = 0; z < this.d; z++)
      for (let y = 0; y < this.h; y++)
        for (let x = 0; x < this.w; x++) {
          const c = this.get(x, y, z);
          if (c === EMPTY) continue;
          const lit = c >= GLOW;
          const grain = lit ? 1 : 0.94 + 0.12 * hash(x, y, z);
          color.setHex(c & 0xffffff).multiplyScalar(grain);
          for (let axis = 0; axis < 3; axis++)
            for (const dir of [1, -1]) {
              const n = [0, 0, 0];
              n[axis] = dir;
              const front = [x + n[0], y + n[1], z + n[2]];
              if (solid(front)) continue;
              const u = (axis + 1) % 3;
              const v = (axis + 2) % 3;
              const base = pos.length / 3;
              const ao: number[] = [];
              for (const [du, dv] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
                const p = [x, y, z];
                p[axis] += dir > 0 ? 1 : 0;
                p[u] += du;
                p[v] += dv;
                pos.push((p[0] - pivot[0]) * size, (p[1] - pivot[1]) * size, (p[2] - pivot[2]) * size);
                nor.push(n[0], n[1], n[2]);
                const su = [...front];
                su[u] += du ? 1 : -1;
                const sv = [...front];
                sv[v] += dv ? 1 : -1;
                const sc = [...su];
                sc[v] += dv ? 1 : -1;
                const a = solid(su) ? 1 : 0;
                const b = solid(sv) ? 1 : 0;
                const occ = a && b ? 3 : a + b + (solid(sc) ? 1 : 0);
                ao.push(occ);
                const k = lit ? 1 : 1 - occ * 0.15;
                col.push(color.r * k, color.g * k, color.b * k);
                glow.push(lit ? 1 : 0);
              }
              const q = ao[0] + ao[2] > ao[1] + ao[3] ? [1, 2, 3, 1, 3, 0] : [0, 1, 2, 0, 2, 3];
              if (dir < 0) q.reverse();
              for (const i of q) idx.push(base + i);
            }
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('glow', new THREE.Float32BufferAttribute(glow, 1));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  }
}

function hash(x: number, y: number, z: number): number {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

/** Lambert with vertex colours, where `glow` voxels ignore the scene light. */
export function voxelMaterial(): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float glow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vGlow * 1.9;\ndiffuseColor.rgb *= 1.0 - vGlow;',
      );
  };
  m.customProgramCacheKey = () => 'voxel-glow';
  return m;
}
