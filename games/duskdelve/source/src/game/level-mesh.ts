import * as THREE from 'three';
import { GLOW, Vox, voxelMaterial } from '../engine/voxel';
import { Rng } from '../engine/rng';
import { BIOMES, type Biome } from './content';
import { Dungeon, SIZE, T_VOID, T_WALL, type Gate } from './dungeon';
import { geo, VOXEL } from './models';

const TEX = 16;
const COLS = 8;
const WALL_H = 1.9;
const LOW_H = 0.42;
const SKIRT = 3.2;

/** Tile textures are painted pixel by pixel at load: no image files. */
function atlas(b: Biome, index: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = TEX * COLS;
  c.height = TEX * 2;
  const g = c.getContext('2d')!;
  const rng = new Rng(77 + index);
  const px = (cell: number, row: number, x: number, y: number, w: number, h: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(cell * TEX + x, row * TEX + y, w, h);
  };
  const speck = (cell: number, row: number, n: number, color: string, a: number) => {
    g.globalAlpha = a;
    for (let i = 0; i < n; i++) px(cell, row, rng.int(1, 14), rng.int(1, 14), rng.int(1, 2), 1, color);
    g.globalAlpha = 1;
  };
  for (let i = 0; i < COLS; i++) {
    // Row 0: floor slabs, some split into smaller stones.
    px(i, 0, 0, 0, TEX, TEX, b.grout);
    const slab = (x: number, y: number, w: number, h: number) => {
      px(i, 0, x, y, w, h, rng.pick(b.floor));
      g.globalAlpha = 0.16;
      px(i, 0, x, y, w, 1, '#ffffff');
      px(i, 0, x, y, 1, h, '#ffffff');
      px(i, 0, x, y + h - 1, w, 1, '#000000');
      px(i, 0, x + w - 1, y, 1, h, '#000000');
      g.globalAlpha = 1;
    };
    if (i < 4) slab(0, 0, 15, 15);
    else if (i < 6) {
      slab(0, 0, 7, 15);
      slab(8, 0, 7, 7);
      slab(8, 8, 7, 7);
    } else {
      slab(0, 0, 15, 7);
      slab(0, 8, 9, 7);
      slab(10, 8, 5, 7);
    }
    speck(i, 0, 7, '#000000', 0.12);
    speck(i, 0, 5, '#ffffff', 0.09);
    if (i === 3 || i === 7) {
      let x = rng.int(3, 6);
      for (let y = 2; y < 13; y++) {
        x = Math.max(1, Math.min(13, x + rng.int(-1, 1)));
        px(i, 0, x, y, 1, 1, index === 1 ? b.accent : b.grout);
      }
    }
    if (index === 0 && (i === 2 || i === 5)) for (let k = 0; k < 16; k++) px(i, 0, rng.int(0, 14), rng.int(9, 14), rng.int(1, 2), 1, rng.pick(b.cap));
    // Row 1: 0-3 bricks, 4-7 wall tops.
    if (i < 4) {
      px(i, 1, 0, 0, TEX, TEX, b.grout);
      for (let row = 0; row < 4; row++)
        for (let k = -1; k < 2; k++) {
          const x = k * 8 + (row % 2) * 4;
          px(i, 1, Math.max(0, x), row * 4, Math.min(7, x + 7, 16 - x), 3, rng.pick(b.wall));
          g.globalAlpha = 0.18;
          px(i, 1, Math.max(0, x), row * 4, Math.min(7, x + 7, 16 - x), 1, '#ffffff');
          g.globalAlpha = 1;
        }
      speck(i, 1, 6, '#000000', 0.16);
    } else {
      px(i, 1, 0, 0, TEX, TEX, b.cap[0]);
      for (let k = 0; k < 34; k++) px(i, 1, rng.int(0, 14), rng.int(0, 15), rng.int(1, 3), 1, rng.pick(b.cap));
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const PROPS: ((v?: number) => Vox)[][] = [
  [
    () => {
      const v = new Vox(10, 24, 10).box(0, 0, 0, 9, 2, 9, 0x6d6b5b).box(1, 3, 1, 8, 19, 8, 0x8a8874).round();
      return v.paint((x, y, z) => (y > 2 && (x === 3 || x === 6 || z === 3 || z === 6) ? 0x77755f : null)).box(0, 20, 0, 9, 22, 9, 0x7c7a68).box(0, 22, 0, 7, 22, 9, 0x5d8a45).box(0, 17, 7, 2, 21, 9, 0x6b9c4d).box(6, 0, 8, 9, 5, 9, 0x5d8a45);
    },
    () => new Vox(7, 7, 7).box(3, 0, 3, 3, 4, 3, 0x6fae4a).box(1, 0, 2, 1, 3, 2, 0x87b85a).box(5, 0, 4, 5, 5, 4, 0x5d9440).box(2, 0, 5, 2, 2, 5, 0x87b85a).box(4, 0, 1, 4, 3, 1, 0x6fae4a),
    () => new Vox(7, 7, 7).box(3, 0, 3, 3, 3, 3, 0xe6d3a8).box(1, 4, 1, 5, 4, 5, 0x4fd0b0 + GLOW).box(2, 5, 2, 4, 5, 4, 0xa8ffd9 + GLOW).box(6, 0, 5, 6, 1, 5, 0xe6d3a8).set(6, 2, 5, 0x4fd0b0 + GLOW),
    () => new Vox(8, 4, 7).ball(3, 0, 3, 3.6, 2.8, 3, 0x7c7a68).box(2, 2, 2, 4, 3, 4, 0x6b9c4d),
  ],
  [
    () => {
      const v = new Vox(11, 24, 11);
      for (let y = 0; y < 24; y++) v.ball(5, y, 5, 5.4 - y * 0.18, 0.8, 5.4 - y * 0.18, 0x4b353d);
      return v.paint((x, y, z) => ((x * 2 + y + z * 3) % 13 === 0 ? 0xff6a1f + GLOW : (x + y) % 5 === 0 ? 0x3a2930 : null));
    },
    () => new Vox(8, 3, 8).ball(3.5, 0, 3.5, 3.8, 1.4, 3.6, 0x3a2930).box(2, 1, 2, 5, 1, 5, 0xff7a22 + GLOW).set(3, 1, 3, 0xffc14a + GLOW),
    () => new Vox(6, 9, 6).box(2, 0, 2, 3, 7, 3, 0x58a8a0).box(4, 0, 3, 5, 4, 3, 0x7fd0c4).box(0, 0, 1, 1, 3, 2, 0x7fd0c4).set(2, 8, 2, 0xc9fff2 + GLOW),
    () => new Vox(8, 4, 7).ball(3, 0, 3, 3.6, 3, 3, 0x584048).box(2, 2, 2, 3, 3, 3, 0x6b4c4d),
  ],
  [
    () => {
      const v = new Vox(11, 26, 11);
      for (let y = 0; y < 26; y++) v.ball(5, y, 5, 4.6 - y * 0.16, 0.8, 4.6 - y * 0.16, 0x7cc4ec);
      for (let y = 0; y < 13; y++) v.ball(9 - y * 0.05, y, 8, 2.4 - y * 0.18, 0.8, 2.4 - y * 0.18, 0xa9e0fa);
      return v.paint((x, y, z) => ((x + y * 2 + z) % 9 === 0 ? 0xdff6ff : null));
    },
    () => new Vox(9, 10, 5).box(1, 0, 1, 7, 7, 3, 0x7a88a6).box(2, 8, 1, 6, 8, 3, 0x7a88a6).box(4, 3, 3, 4, 7, 3, 0x49567a).box(3, 5, 3, 5, 5, 3, 0x49567a).box(1, 0, 0, 7, 0, 4, 0xdcebf7),
    () => new Vox(6, 8, 6).box(1, 0, 1, 2, 4, 2, 0xe9e2d0).set(1, 5, 1, 0x8fe6ff + GLOW).set(1, 6, 1, 0xd8f6ff + GLOW).box(4, 0, 3, 5, 2, 4, 0xe9e2d0).set(4, 3, 3, 0x8fe6ff + GLOW),
    () => new Vox(9, 4, 8).ball(4, 0, 3.5, 4.2, 2.4, 3.6, 0xdcebf7),
  ],
];

const gateGeo = () =>
  geo('gate', () => {
    const v = new Vox(33, 17, 3);
    for (let x = 1; x < 33; x += 4) v.box(x, 0, 1, x, 16, 1, 0x4a4f63).set(x, 16, 1, 0xd8b45a);
    return v.box(0, 4, 0, 32, 5, 2, 0x2f3345).box(0, 11, 0, 32, 12, 2, 0x2f3345).box(15, 6, 0, 17, 10, 2, 0xff4a4a + GLOW).build(VOXEL, [16.5, 0, 1.5]);
  });

export class LevelMesh {
  readonly group = new THREE.Group();
  readonly gates = new Map<Gate, { mesh: THREE.Mesh; open: number; target: number }>();
  readonly flames: THREE.Vector3[] = [];
  private own: { dispose(): void }[] = [];

  constructor(
    readonly d: Dungeon,
    biomeIndex: number,
  ) {
    const biome = BIOMES[biomeIndex];
    const tex = atlas(biome, biomeIndex);
    const mat = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    const g = this.buildTiles();
    const m = new THREE.Mesh(g, mat);
    m.castShadow = m.receiveShadow = true;
    this.group.add(m);
    this.own.push(tex, mat, g);

    const vm = voxelMaterial();
    this.own.push(vm);
    PROPS[biomeIndex].forEach((make, kind) => {
      const list = d.props.filter((p) => p.kind === kind);
      if (!list.length) return;
      const pg = geo(`prop-${biomeIndex}-${kind}`, () => {
        const v = make();
        return v.build(VOXEL, [v.w / 2, 0, v.d / 2]);
      });
      this.instances(pg, vm, list.map((p) => mat4(p.x, 0, p.z, kind === 0 ? (p.rot * Math.PI) / 2 : p.rot)));
    });

    const hex = biome.torch;
    const torch = geo(`torch-${biomeIndex}`, () =>
      new Vox(5, 11, 5).box(2, 0, 1, 2, 4, 1, 0x4d3020).box(1, 5, 0, 3, 5, 3, 0xb98a3a).box(1, 6, 1, 3, 7, 2, hex + GLOW).box(2, 8, 1, 2, 9, 2, 0xffe6b0 + GLOW).build(VOXEL, [2.5, 0, 0]),
    );
    this.instances(torch, vm, d.torches.map((t) => mat4(t.x + (t.alongX ? 0 : 0.5), 0.75, t.z + (t.alongX ? 0.5 : 0), t.alongX ? 0 : Math.PI / 2)));
    for (const t of d.torches) this.flames.push(new THREE.Vector3(t.x + (t.alongX ? 0 : 0.75), 1.5, t.z + (t.alongX ? 0.75 : 0)));

    for (const r of d.rooms)
      for (const gate of r.gates) {
        const gm = new THREE.Mesh(gateGeo(), vm);
        gm.castShadow = true;
        gm.position.set(gate.x, -2, gate.z);
        gm.rotation.y = gate.alongX ? 0 : Math.PI / 2;
        gm.visible = false;
        this.group.add(gm);
        this.gates.set(gate, { mesh: gm, open: 1, target: 1 });
      }
  }

  private instances(g: THREE.BufferGeometry, m: THREE.Material, list: THREE.Matrix4[]) {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(g, m, list.length);
    list.forEach((x, i) => im.setMatrixAt(i, x));
    im.castShadow = im.receiveShadow = true;
    im.computeBoundingSphere();
    this.group.add(im);
    this.own.push(im);
  }

  update(dt: number) {
    for (const g of this.gates.values()) {
      if (g.open === g.target) continue;
      const dir = Math.sign(g.target - g.open);
      g.open = Math.max(0, Math.min(1, g.open + dir * dt * 4));
      g.mesh.position.y = -1.7 * g.open;
      g.mesh.visible = g.open < 1;
    }
  }

  dispose() {
    this.group.removeFromParent();
    for (const o of this.own) o.dispose();
  }

  private buildTiles(): THREE.BufferGeometry {
    const d = this.d;
    const pos: number[] = [];
    const nor: number[] = [];
    const uv: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const rng = new Rng(d.seed ^ 0x5bd1);
    const quad = (p: number[][], n: number[], cell: number, row: number, shade: number[], vMax = 1, flip = 0) => {
      const base = pos.length / 3;
      const uvs = [[0, 0], [1, 0], [1, vMax], [0, vMax]];
      p.forEach((q, i) => {
        pos.push(q[0], q[1], q[2]);
        nor.push(n[0], n[1], n[2]);
        const [u, v] = uvs[(i + flip) % 4];
        uv.push((cell + 0.001 + u * 0.998) / COLS, 1 - (row + 1 - (0.001 + v * 0.998)) / 2);
        col.push(shade[i], shade[i], shade[i]);
      });
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    const wall = (x: number, z: number) => d.at(x, z) === T_WALL;
    const inside = (x: number, z: number) => d.at(x, z) !== T_WALL && d.at(x, z) !== T_VOID;
    // Walls on the camera's side are cut low so they never hide the room.
    const height = (x: number, z: number) => (inside(x + 1, z) || inside(x, z + 1) || inside(x + 1, z + 1) ? WALL_H : LOW_H);

    for (let z = 1; z < SIZE - 1; z++)
      for (let x = 1; x < SIZE - 1; x++) {
        const t = d.at(x, z);
        if (t === T_VOID) continue;
        const x0 = x - 0.5;
        const x1 = x + 0.5;
        const z0 = z - 0.5;
        const z1 = z + 0.5;
        if (t !== T_WALL) {
          const ao = (cx: number, cz: number) => {
            const n = +wall(cx, z) + +wall(x, cz) + +wall(cx, cz);
            return 1 - n * 0.15;
          };
          const cell = rng.weighted([[0, 6], [1, 6], [2, 4], [3, 1], [4, 2], [5, 2], [6, 2], [7, 1]] as const);
          quad(
            [[x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0]],
            [0, 1, 0],
            cell,
            0,
            [ao(x - 1, z + 1), ao(x + 1, z + 1), ao(x + 1, z - 1), ao(x - 1, z - 1)],
          );
          continue;
        }
        const h = height(x, z);
        quad([[x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0]], [0, 1, 0], rng.int(4, 7), 1, [1, 1, 1, 1], 1, rng.int(0, 3));
        const sides: [number, number, number[][]][] = [
          [1, 0, [[x1, z1], [x1, z0]]],
          [-1, 0, [[x0, z0], [x0, z1]]],
          [0, 1, [[x0, z1], [x1, z1]]],
          [0, -1, [[x1, z0], [x0, z0]]],
        ];
        for (const [dx, dz, [a, b]] of sides) {
          const other = d.at(x + dx, z + dz);
          const from = other === T_WALL ? height(x + dx, z + dz) : other === T_VOID ? -SKIRT : 0;
          for (let y = h; y > from + 0.01; ) {
            const y0 = Math.max(from, Math.floor(y - 0.001));
            const s0 = y0 < 0 ? Math.max(0, 1 + y0 / SKIRT) ** 2 * 0.8 : y0 === 0 && other !== T_VOID ? 0.6 : 0.95;
            const s1 = y < 0 ? Math.max(0, 1 + y / SKIRT) ** 2 * 0.8 : 1;
            quad([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y, b[1]], [a[0], y, a[1]]], [dx, 0, dz], rng.int(0, 3), 1, [s0, s0, s1, s1], y - y0);
            y = y0;
          }
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    return g;
  }
}

function mat4(x: number, y: number, z: number, rot: number): THREE.Matrix4 {
  return new THREE.Matrix4().makeRotationY(rot).setPosition(x, y, z);
}
