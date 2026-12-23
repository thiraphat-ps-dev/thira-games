import * as THREE from 'three';
import { Carve } from '../engine/carve';
import { bodyMaterial } from '../engine/materials';
import { GLOW } from '../engine/voxel';
import { FINE, grain, limb } from './kit';
import { itemGeo } from './gear';
import { hash } from './terrain';

const BARK = 0x85583a,
  LIT = 0xb07c50,
  DIM = 0x57362a,
  DEEP = 0x3e2620;
const LEAF = [0x5f9e40, 0x9ad066, 0x3f7434];
const GRAIN = 1.25;

const bark = (x: number, y: number, z: number) => {
  const n = (x * 5 + z * 7 + (y >> 2) + 900) % 7;
  return n === 0 ? DIM : n === 3 || (x * 3 + z * 5 + 900) % 11 === 0 ? LIT : (x + y * 2 + z + 900) % 19 === 0 ? DEEP : BARK;
};
/** A squared-off clump of foliage: broad leaves in rows, longer ones hanging over the edge. */
function leaves(c: Carve, X: number, Y: number, Z: number, r: number, blooms = false) {
  const top = Math.round(r * 0.55);
  for (let a = -r; a <= r; a++)
    for (let d = -r; d <= r; d++) {
      const far = Math.max(Math.abs(a), Math.abs(d));
      if (Math.abs(a) + Math.abs(d) > r * 1.62) continue;
      // Terraces: one step down near the rim, and a ragged hem below it.
      const up = far > r - 2 ? top - 3 : far > r * 0.62 ? top - 1 : top + 1;
      const rim = far >= r - 1 || Math.abs(a) + Math.abs(d) > r * 1.62 - 2;
      const hem = rim ? -Math.round(2 + hash((X + a) >> 1, (Z + d) >> 1, 3) * 6) : -2;
      for (let b = hem; b <= up; b++) {
        const [x, y, z] = [X + a, Y + b, Z + d];
        if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) > 62) continue;
        const leaf = hash((x + (z >> 2)) >> 2, (z + (x >> 3)) >> 1, y >> 1);
        let k =
          b === up
            ? leaf < 0.36
              ? LEAF[1]
              : leaf > 0.8
                ? LEAF[2]
                : LEAF[0]
            : b < 0
              ? leaf < 0.3
                ? LEAF[0]
                : LEAF[2]
              : leaf < 0.2
                ? LEAF[1]
                : leaf > 0.72
                  ? LEAF[2]
                  : LEAF[0];
        if (b === up && far > r * 0.62 - 1 && far <= r * 0.62) k = LEAF[1];
        if (blooms && b === up && hash(x >> 1, z >> 1, 11) < 0.09) k = 0xf4ffc0 + GLOW;
        c.set(x, y, z, k);
      }
    }
}
/** An old root thicker than a house, split open in front where its heart hangs. */
function trunk(c: Carve) {
  // Ribs of root rise from the ground, lean in, and knot together at the top.
  for (let k = 0; k < 11; k++) {
    const a = 0.75 + (k / 10) * (Math.PI * 2 - 1.5) + Math.PI / 2;
    const [cx, cz] = [Math.cos(a), Math.sin(a)];
    const r = 15 + hash(k, 1) * 2;
    limb(c, [cx * (r + 4), 0, cz * (r + 4) - 4], [cx * r, 12, cz * r - 4], 5, 4.4, bark);
    limb(c, [cx * r, 12, cz * r - 4], [cx * (r - 3), 27, cz * (r - 3) - 4], 4.4, 4, bark);
    limb(c, [cx * (r - 3), 27, cz * (r - 3) - 4], [cx * 4, 38, cz * 4 - 5], 4, 4.6, bark);
    // And run out across the floor.
    if (Math.abs(a - Math.PI / 2 - Math.PI) < 2.4) {
      let p = [cx * (r + 3), 4, cz * (r + 3) - 4];
      let b = a;
      for (let i = 0; i < 4; i++) {
        b += (hash(k, i, 3) - 0.5) * 0.9;
        const q = [p[0] + Math.cos(b) * 7, Math.max(1, 5 - i * 2 + (i % 2 ? 2 : 0)), p[2] + Math.sin(b) * 7];
        limb(c, p, q, 3.6 - i * 0.7, 2.9 - i * 0.7, bark);
        p = q;
      }
    }
  }
  // The stump it was once cut to, and the branches that came anyway.
  limb(c, [0, 38, -5], [-3, 47, -7], 6, 4.5, bark);
  limb(c, [-3, 46, -7], [-15, 53, -12], 3, 1.6, bark);
  limb(c, [-2, 46, -7], [11, 52, -9], 3, 1.6, bark);
  limb(c, [-3, 47, -7], [0, 57, -16], 3, 1.6, bark);
  leaves(c, -17, 54, -13, 8);
  leaves(c, 13, 53, -9, 8);
  leaves(c, 0, 56, -18, 7);
  leaves(c, -5, 51, 2, 6);
  leaves(c, -2, 57, -6, 6);
  // Moss on every shoulder.
  c.paint((x, y, z, k) =>
    k < GLOW && [BARK, LIT, DIM, DEEP].includes(k) && c.get(x, y + 1, z) < 0 && y > 2 && hash(x >> 2, z >> 2, 7) < 0.55
      ? grain(x, y, z) < 26
        ? LEAF[1]
        : LEAF[0]
      : null,
  );
  for (const [x, y, z, n] of [
    [-12, 36, 6, 9],
    [10, 38, 4, 7],
    [15, 30, 0, 8],
    [-16, 28, -2, 8],
    [4, 41, 2, 5],
  ])
    for (let i = 0; i < n; i++) c.set(x + (i % 4 === 2 ? 1 : 0), y - i, z, i % 3 ? LEAF[0] : LEAF[1]);
  for (const [x, y, z] of [
    [19, 14, 8],
    [-20, 10, 4],
    [17, 21, 6],
  ])
    c.box(x - 1, y, z - 1, x + 2, y + 1, z + 2, 0x2fa8a0).box(x, y + 2, z, x + 1, y + 2, z + 1, 0xd4fff0 + GLOW);
}
/** One stone bowl for each of the three hearts. */
function plinth(c: Carve, k: number) {
  const [S, L, D] = [0x5f8a84, 0x9cc8b8, 0x2c4846];
  c.slab(0, 7, -7, 7, 2, D).slab(1, 7, -7, 7, 2, S);
  for (let y = 2; y <= 8; y++) c.slab(y, 5, -5, 5, 1, S);
  c.slab(9, 7, -7, 7, 2, L).slab(10, 7, -7, 7, 2, S).slab(10, 5, -5, 5, 1, D);
  c.paint((x, y, z, q) => (q === S && (y === 5 || (x + z + y + 40) % 9 === 0) ? D : q === S && grain(x, y, z) < 10 ? L : null));
  const glyph = [
    ['a.a', 'aaa', '.a.'],
    ['.aa', 'aa.', '.aa'],
    ['.a.', 'aa.', 'aaa'],
  ][k];
  c.stamp(7, glyph, { a: [0x8ce860, 0xd09cff, 0xffa040][k] + GLOW });
  c.box(-6, 11, 2, -6, 11, 4, LEAF[0]).box(-7, 10, 3, -7, 11, 3, LEAF[1]);
}

export class GreatRoot {
  readonly group = new THREE.Group();
  private heart: THREE.Mesh;
  private crown: THREE.Mesh;
  private set: THREE.Mesh[] = [];
  private bloom: THREE.Mesh;
  constructor(mid: number) {
    const mat = bodyMaterial(0.05);
    const add = (make: (c: Carve) => unknown, size: number, x: number, y: number, z: number) => {
      const c = new Carve();
      make(c);
      const m = new THREE.Mesh(c.build(size), mat);
      m.position.set(x, y, z);
      m.castShadow = m.receiveShadow = true;
      this.group.add(m);
      return m;
    };
    add(trunk, FINE * GRAIN, 0, 0, 0);
    this.heart = add(
      (c) => {
        for (let a = -8; a <= 8; a++)
          for (let b = -8; b <= 8; b++)
            for (let d = -8; d <= 8; d++)
              if (Math.max(Math.abs(a), Math.abs(b), Math.abs(d)) * 0.7 + (Math.abs(a) + Math.abs(b) + Math.abs(d)) * 0.3 < 9.4)
                c.set(a, b, d, (grain(a >> 1, b >> 1, d >> 1) < 20 ? 0xe4ffc0 : grain(a, b, d) > 74 ? 0x7cd048 : 0xa9f060) + GLOW);
      },
      FINE * 0.9,
      0,
      1.15,
      0.1,
    );
    for (let k = 0; k < 3; k++) {
      add((c) => plinth(c, k), FINE, (k - 1) * 1.05, 0, 2);
      const m = new THREE.Mesh(itemGeo('heart' + k), mat);
      m.scale.setScalar(0.72);
      this.group.add(m);
      this.set.push(m);
    }
    this.crown = add(
      (c) => {
        leaves(c, -14, 8, -6, 11, true);
        leaves(c, 12, 7, -3, 11, true);
        leaves(c, 0, 11, -14, 11, true);
        leaves(c, -1, 12, 3, 9, true);
      },
      FINE * GRAIN * 1.15,
      0,
      3.4,
      -0.5,
    );
    // After the long night: lamps of its own, all over the leaves.
    this.bloom = add(
      (c) => {
        for (const [X, Y, Z, r] of [[-14, 8, -6, 11], [12, 7, -3, 11], [0, 11, -14, 11], [-1, 12, 3, 9]])
          for (let n = 0; n < 6; n++) {
            const a = n * 1.05 + X * 0.3,
              q = r * (0.35 + 0.5 * ((n * 7) % 5) * 0.2),
              [x, z] = [Math.round(X + Math.cos(a) * q), Math.round(Z + Math.sin(a) * q)],
              y = Y + Math.round(r * 0.55) + (q > r * 0.62 ? 0 : 2);
            c.box(x - 2, y, z, x + 2, y + 1, z, 0xe08a28).box(x, y, z - 2, x, y + 1, z + 2, 0xe08a28).box(x - 1, y + 1, z - 1, x + 1, y + 2, z + 1, 0xffb840 + GLOW);
          }
      },
      FINE * GRAIN * 1.15,
      0,
      3.4,
      -0.5,
    );
    this.group.position.set(mid + 0.5, 0, mid + 0.5);
  }
  step(time: number, hearts: number[], wake: number, dawn = 0) {
    const n = hearts[0] + hearts[1] + hearts[2];
    this.heart.scale.setScalar(1 + Math.sin(time * 1.6) * 0.05 + n * 0.05);
    this.heart.position.y = 1.15 + Math.sin(time * 0.9) * 0.03;
    this.set.forEach((m, i) => {
      m.visible = !!hearts[i];
      m.position.set((i - 1) * 1.05, 0.78 + Math.sin(time * 2 + i) * 0.04, 2);
      m.rotation.y = Math.PI / 4 + Math.sin(time * 0.7 + i) * 0.5;
    });
    this.bloom.visible = dawn > 0.01 && wake > 0.01;
    this.bloom.scale.setScalar(Math.max(0.01, wake) * (1 + Math.sin(time * 1.1) * 0.01));
    this.crown.visible = wake > 0.01;
    this.crown.scale.setScalar(Math.max(0.01, wake) * (1 + Math.sin(time * 1.1) * 0.01));
  }
}
