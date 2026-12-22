import * as THREE from 'three';
import { GLOW, Vox, voxelMaterial } from '../engine/voxel';
import { kindsOf, type WeaponKind } from './weapons';

export const VOXEL = 0.09;

export type RigKind = 'biped' | 'hopper' | 'beast' | 'flyer';

/** A model split into the few parts that the procedural animation moves. */
export interface Rig {
  kind: RigKind;
  root: THREE.Group;
  body: THREE.Group;
  head?: THREE.Mesh;
  armL?: THREE.Group;
  armR?: THREE.Group;
  legs: THREE.Mesh[];
  weapon?: THREE.Mesh;
  off?: THREE.Mesh;
  mat: THREE.MeshLambertMaterial;
  scale: number;
}

const cache = new Map<string, THREE.BufferGeometry>();
export function geo(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = cache.get(key);
  if (!g) cache.set(key, (g = make()));
  return g;
}

interface Part {
  key: string;
  vox: () => Vox;
  /** Pivot inside the grid, in voxels. */
  pivot: [number, number, number];
  /** Where that pivot sits in the parent, in voxels. */
  at: [number, number, number];
}

function mesh(p: Part, mat: THREE.Material): THREE.Mesh {
  const m = new THREE.Mesh(geo(p.key, () => p.vox().build(VOXEL, p.pivot)), mat);
  m.position.set(p.at[0] * VOXEL, p.at[1] * VOXEL, p.at[2] * VOXEL);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

interface Build {
  kind: RigKind;
  scale?: number;
  body: Part;
  head?: Part;
  arm?: Part;
  armR?: Part;
  legs?: Part[];
  weapon?: Part;
  off?: Part;
}

function assemble(b: Build): Rig {
  const mat = voxelMaterial();
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  body.add(mesh(b.body, mat));
  const rig: Rig = { kind: b.kind, root, body, legs: [], mat, scale: b.scale ?? 1 };
  if (b.head) body.add((rig.head = mesh(b.head, mat)));
  if (b.arm) {
    for (const side of [1, -1]) {
      const part = side < 0 && b.armR ? b.armR : b.arm;
      const g = new THREE.Group();
      g.position.set(part.at[0] * VOXEL * side, part.at[1] * VOXEL, part.at[2] * VOXEL);
      const m = mesh(part, mat);
      m.position.set(0, 0, 0);
      g.add(m);
      body.add(g);
      if (side > 0) rig.armL = g;
      else rig.armR = g;
    }
    if (b.weapon) rig.armR!.add((rig.weapon = mesh(b.weapon, mat)));
    if (b.off) rig.armL!.add((rig.off = mesh(b.off, mat)));
  }
  for (const l of b.legs ?? []) {
    const m = mesh(l, mat);
    rig.legs.push(m);
    root.add(m);
  }
  root.scale.setScalar(rig.scale);
  return rig;
}

const pairLegs = (key: string, x: number, h: number, c: number, shoe: number): Part[] =>
  [1, -1].map((s) => ({
    key: `${key}-leg`,
    vox: () => new Vox(3, h, 4).box(0, 0, 0, 2, h - 1, 2, c).box(0, 0, 0, 2, 0, 3, shoe),
    pivot: [1.5, h, 1.5],
    at: [x * s, h, 0],
  }));

const armPart = (key: string, x: number, y: number, sleeve: number, hand: number, len = 5): Part => ({
  key: `${key}-arm`,
  vox: () => new Vox(3, len, 3).box(0, 0, 0, 2, len - 1, 2, sleeve).box(0, 0, 0, 2, 1, 2, hand),
  pivot: [1.5, len - 0.5, 1.5],
  at: [x, y, 0],
});

/** Weapon models. */
const WEAPON_PARTS: Record<WeaponKind, (gem: number) => Part> = {
  maul: (gem) => ({
    key: `warden-hammer-${gem}`,
    pivot: [3.5, 3, 2.5],
    at: [0, -4, 1],
    vox: () =>
      new Vox(7, 16, 5)
        .box(3, 0, 2, 3, 11, 2, 0x7a5233)
        .box(0, 10, 0, 6, 14, 4, 0x8d9aa8)
        .box(0, 10, 0, 0, 14, 4, gem)
        .box(6, 10, 0, 6, 14, 4, gem)
        .box(3, 11, 4, 3, 13, 4, gem + GLOW)
        .box(3, 11, 0, 3, 13, 0, gem + GLOW)
        .box(3, 15, 2, 3, 15, 2, 0xe0a53c),
  }),
  bow: (gem) => ({
    key: `thorn-bow-${gem}`,
    pivot: [1.5, 8, 1],
    at: [0, -4, 1.5],
    vox: () => {
      const v = new Vox(3, 17, 6);
      for (let y = 0; y < 17; y++) {
        const bend = Math.round(4 - ((y - 8) * (y - 8)) / 16);
        v.box(1, y, Math.max(0, bend), 1, y, Math.max(1, bend + 1), y % 8 === 0 ? gem : 0x8c5a2e);
        v.set(1, y, 0, 0xe8e2d0);
      }
      return v.box(0, 7, 4, 2, 9, 5, 0x4d3020).set(1, 0, 0, gem + GLOW).set(1, 16, 0, gem + GLOW);
    },
  }),
  staff: (gem) => ({
    key: `ember-staff-${gem}`,
    pivot: [2.5, 6, 2.5],
    at: [0, -4, 1],
    vox: () =>
      new Vox(5, 19, 5)
        .box(2, 0, 2, 2, 13, 2, 0x6a4a33)
        .box(1, 13, 1, 3, 13, 3, 0xf0b54a)
        .box(0, 14, 2, 0, 17, 2, 0xf0b54a)
        .box(4, 14, 2, 4, 17, 2, 0xf0b54a)
        .box(1, 14, 1, 3, 16, 3, 0xff8a2a + GLOW)
        .box(2, 17, 2, 2, 18, 2, gem + GLOW),
  }),
  hatchets: (gem) => ({
    key: `hatchet-${gem}`,
    pivot: [1.5, 2, 1.5],
    at: [0, -4, 1],
    vox: () =>
      new Vox(3, 11, 8)
        .box(1, 0, 1, 1, 10, 1, 0x7a5233)
        .box(1, 0, 1, 1, 2, 1, 0xc4552d)
        .box(0, 6, 1, 2, 9, 3, 0x8d9aa8)
        .box(1, 5, 4, 1, 10, 5, 0xb8c4d0)
        .box(1, 5, 6, 1, 10, 6, gem + GLOW),
  }),
  pike: (gem) => ({
    key: `pike-${gem}`,
    pivot: [2.5, 9, 2.5],
    at: [0, -4, 1],
    vox: () =>
      new Vox(5, 28, 5)
        .box(2, 0, 2, 2, 20, 2, 0x7a5233)
        .box(1, 18, 1, 3, 19, 3, 0xc4552d)
        .box(1, 20, 2, 3, 24, 2, 0xb8c4d0)
        .box(2, 20, 1, 2, 24, 3, 0xb8c4d0)
        .box(2, 21, 2, 2, 27, 2, gem + GLOW)
        .box(2, 0, 2, 2, 0, 2, 0xe0a53c),
  }),
  crossbow: (gem) => ({
    key: `crossbow-${gem}`,
    pivot: [6.5, 1, 4],
    at: [0, -4, 1.5],
    vox: () =>
      new Vox(13, 4, 14)
        .box(5, 0, 0, 7, 1, 11, 0x6a4a33)
        .box(6, 0, 1, 6, 0, 3, 0x4d3020)
        .box(3, 1, 11, 9, 2, 12, 0x8d9aa8)
        .box(1, 1, 10, 3, 2, 11, 0x8d9aa8)
        .box(9, 1, 10, 11, 2, 11, 0x8d9aa8)
        .box(0, 1, 9, 1, 2, 9, gem)
        .box(11, 1, 9, 12, 2, 9, gem)
        .box(1, 2, 8, 11, 2, 8, 0xe8e2d0)
        .box(6, 2, 4, 6, 2, 13, gem + GLOW),
  }),
  ringblade: (gem) => ({
    key: `ringblade-${gem}`,
    pivot: [6.5, 0.5, 6.5],
    at: [0, -5, 4],
    vox: () => {
      const v = new Vox(13, 1, 13);
      for (let x = 0; x < 13; x++)
        for (let z = 0; z < 13; z++) {
          const d = Math.hypot(x - 6, z - 6);
          if (d > 3.4 && d < 6.4) v.set(x, 0, z, d > 5.4 ? gem + GLOW : d > 4.4 ? 0xb8c4d0 : 0x6d7a88);
        }
      return v.box(5, 0, 1, 7, 0, 2, 0x6a4a33);
    },
  }),
  wand: (gem) => ({
    key: `wand-${gem}`,
    pivot: [2.5, 2, 2.5],
    at: [0, -4, 1],
    vox: () =>
      new Vox(5, 13, 5)
        .box(2, 0, 2, 2, 8, 2, 0x4a2f22)
        .box(2, 0, 2, 2, 1, 2, 0xf0b54a)
        .box(1, 8, 2, 3, 8, 2, 0xf0b54a)
        .box(2, 9, 1, 2, 11, 3, gem + GLOW)
        .box(1, 10, 2, 3, 10, 2, gem + GLOW)
        .box(2, 12, 2, 2, 12, 2, 0xffe08a + GLOW),
  }),
  censer: (gem) => ({
    key: `censer-${gem}`,
    pivot: [3.5, 9, 1.5],
    at: [0, -4, 1],
    vox: () =>
      new Vox(7, 12, 10)
        .box(3, 9, 0, 3, 9, 7, 0x6a4a33)
        .box(3, 7, 6, 3, 8, 6, 0xe8c070)
        .box(1, 1, 4, 5, 5, 8, 0xe0a53c)
        .box(2, 0, 5, 4, 6, 7, 0xe0a53c)
        .box(2, 2, 9, 4, 4, 9, 0xff7a22 + GLOW)
        .box(0, 2, 5, 0, 4, 7, 0xff7a22 + GLOW)
        .box(6, 2, 5, 6, 4, 7, 0xff7a22 + GLOW)
        .box(1, 6, 6, 5, 6, 6, gem),
  }),
};

/** The model on its own, standing on the ground: for loot and thrown blades. */
export function weaponMesh(kind: WeaponKind, gem: number, mat: THREE.Material): THREE.Mesh {
  const p = WEAPON_PARTS[kind](gem);
  const m = mesh(p, mat);
  m.position.set(0, p.pivot[1] * VOXEL, 0);
  return m;
}

export type HeroId = 'warden' | 'thornshot' | 'emberwright';

export function heroRig(id: HeroId, gem = 0xd8dee6, kind: WeaponKind = kindsOf(id)[0]): Rig {
  const weapon = WEAPON_PARTS[kind](gem);
  const arms = { weapon, off: kind === 'hatchets' ? weapon : undefined };
  if (id === 'warden') {
    const teal = 0x2f7f86;
    const dark = 0x1c4a57;
    const brass = 0xe0a53c;
    return assemble({
      kind: 'biped',
      body: {
        key: 'warden-body',
        pivot: [4.5, 0, 3],
        at: [0, 3, 0],
        vox: () =>
          new Vox(9, 7, 7)
            .box(0, 0, 1, 8, 6, 5, teal)
            .box(0, 0, 1, 8, 1, 5, 0x6b4630)
            .box(4, 0, 5, 4, 1, 5, brass)
            .box(2, 3, 5, 6, 5, 5, 0x46a3a4)
            .box(4, 3, 5, 4, 5, 5, brass)
            .box(1, 0, 0, 7, 6, 0, 0xc4552d)
            .box(1, 0, 0, 7, 0, 0, 0x93381f),
      },
      head: {
        key: 'warden-head',
        pivot: [5.5, 0, 5],
        at: [0, 10, 0],
        vox: () =>
          new Vox(11, 13, 10)
            .box(1, 0, 1, 9, 8, 9, teal)
            .paint((x, y, z) => ((x === 1 || x === 9) && (z === 1 || z === 9) ? -1 : y === 8 && (x === 1 || x === 9 || z === 1 || z === 9) ? -1 : null))
            .box(2, 3, 9, 8, 5, 9, 0x141a24)
            .box(3, 4, 9, 4, 5, 9, 0xffc14a + GLOW)
            .box(6, 4, 9, 7, 5, 9, 0xffc14a + GLOW)
            .box(5, 0, 9, 5, 2, 9, dark)
            .box(1, 2, 2, 9, 2, 8, dark)
            .box(5, 8, 1, 5, 11, 7, brass)
            .box(5, 12, 1, 5, 12, 4, brass)
            .box(0, 3, 4, 0, 6, 6, brass)
            .box(10, 3, 4, 10, 6, 6, brass),
      },
      arm: {
        key: 'warden-arm',
        pivot: [2, 5, 2],
        at: [6, 9, 0],
        vox: () => new Vox(4, 7, 4).box(0, 0, 0, 3, 5, 3, dark).box(0, 3, 0, 3, 6, 3, brass).box(0, 0, 0, 3, 1, 3, 0x6b4630).round(),
      },
      legs: pairLegs('warden', 2.4, 3, dark, 0x4a3022),
      ...arms,
    });
  }
  if (id === 'thornshot') {
    const hood = 0xd8702a;
    const cloak = 0x3f7a41;
    const cream = 0xf3e2c0;
    return assemble({
      kind: 'biped',
      body: {
        key: 'thorn-body',
        pivot: [4, 0, 3],
        at: [0, 3, 0],
        vox: () =>
          new Vox(8, 7, 8)
            .box(0, 0, 1, 7, 6, 5, cloak)
            .box(0, 0, 1, 7, 0, 5, 0x2b5a35)
            .box(2, 1, 5, 5, 5, 5, 0x8a5c38)
            .box(2, 2, 5, 5, 2, 5, 0x4d3020)
            .box(1, 6, 1, 6, 6, 5, cream)
            .box(2, 0, 0, 5, 7, 0, 0x7a4b2a)
            .box(2, 6, 0, 2, 6, 0, cream)
            .box(4, 6, 0, 4, 6, 0, cream),
      },
      head: {
        key: 'thorn-head',
        pivot: [5, 0, 4.5],
        at: [0, 10, 0],
        vox: () =>
          new Vox(10, 13, 10)
            .box(0, 0, 0, 9, 8, 8, hood)
            .paint((x, y, z) => ((x === 0 || x === 9) && (z === 0 || z === 8 || y === 8) ? -1 : null))
            .box(1, 1, 8, 8, 6, 8, 0xe9b48a)
            .box(1, 6, 8, 8, 6, 8, 0x5b3a24)
            .box(1, 5, 8, 2, 5, 8, 0x5b3a24)
            .box(2, 2, 8, 3, 4, 8, 0x1d2430)
            .box(6, 2, 8, 7, 4, 8, 0x1d2430)
            .set(2, 4, 8, 0xffffff)
            .set(6, 4, 8, 0xffffff)
            .box(0, 9, 3, 2, 10, 5, hood)
            .box(0, 11, 4, 1, 12, 4, 0x3a2620)
            .box(1, 9, 5, 1, 10, 5, cream)
            .box(7, 9, 3, 9, 10, 5, hood)
            .box(8, 11, 4, 9, 12, 4, 0x3a2620)
            .box(8, 9, 5, 8, 10, 5, cream),
      },
      arm: armPart('thorn', 5.2, 9, cloak, 0xe9b48a),
      legs: pairLegs('thorn', 2, 3, 0x5a4632, 0x35271d),
      ...arms,
    });
  }
  const robe = 0x7b3f8f;
  const trim = 0xf0b54a;
  return assemble({
    kind: 'biped',
    body: {
      key: 'ember-body',
      pivot: [4.5, 0, 3.5],
      at: [0, 2, 0],
      vox: () =>
        new Vox(9, 8, 7)
          .box(0, 0, 0, 8, 2, 6, robe)
          .round()
          .box(1, 3, 1, 7, 7, 5, robe)
          .paint((_x, y) => (y === 0 ? trim : null))
          .box(4, 1, 6, 4, 2, 6, trim)
          .box(4, 3, 5, 4, 7, 5, trim)
          .box(1, 3, 1, 7, 3, 5, 0x4a2560),
    },
    head: {
      key: 'ember-head',
      pivot: [6.5, 0, 6],
      at: [0, 10, 0],
      vox: () =>
        new Vox(13, 18, 13)
          .box(2, 0, 2, 10, 6, 9, 0xc98d66)
          .box(2, 0, 2, 10, 6, 3, 0xe9ded2)
          .box(2, 3, 2, 2, 6, 8, 0xe9ded2)
          .box(10, 3, 2, 10, 6, 8, 0xe9ded2)
          .box(4, 2, 9, 5, 4, 9, 0x1d2430)
          .box(8, 2, 9, 9, 4, 9, 0x1d2430)
          .set(4, 4, 9, 0xffffff)
          .set(8, 4, 9, 0xffffff)
          .ball(6, 7, 6, 6.4, 0.9, 6.4, 0x5c2f70)
          .ball(6, 9, 6, 4.2, 2.6, 4.2, robe)
          .paint((_x, y, _z, c) => (y === 8 && c === robe ? trim : null))
          // A stub of candle burns on top of the hat.
          .box(5, 11, 5, 7, 13, 7, 0xf5ead0)
          .set(7, 11, 7, 0xd9c9a2)
          .box(6, 14, 6, 6, 16, 6, 0xffb03a + GLOW)
          .box(5, 14, 6, 7, 14, 6, 0xff7a22 + GLOW)
          .box(6, 14, 5, 6, 14, 7, 0xff7a22 + GLOW),
    },
    arm: armPart('ember', 5.2, 9, robe, 0xc98d66),
    legs: pairLegs('ember', 2, 2, 0x3a2348, 0x2a1a30),
    ...arms,
  });
}

export type FoeId =
  | 'sproutling' | 'spitcap' | 'burrower' | 'rootjaw'
  | 'cinderling' | 'coalwing' | 'magmaback' | 'forgemaw'
  | 'rattler' | 'rimewisp' | 'tombguard' | 'palelight';

const RED = 0xff3b3b + GLOW;

const FOES: Record<FoeId, () => Rig> = {
  // A bad-tempered turnip.
  sproutling: () =>
    assemble({
      kind: 'hopper',
      body: {
        key: 'sproutling',
        pivot: [5.5, 0, 5],
        at: [0, 1, 0],
        vox: () =>
          new Vox(11, 15, 10)
            .ball(5, 4, 4.5, 4.8, 4.6, 4.6, 0xe9dcc6)
            .paint((_x, y) => (y >= 6 ? 0xb8569a : y === 5 ? 0xd592bd : null))
            .box(3, 3, 8, 3, 5, 9, 0x2a1830)
            .box(7, 3, 8, 7, 5, 9, 0x2a1830)
            .box(4, 1, 8, 6, 1, 9, 0x2a1830)
            .box(5, 9, 4, 5, 12, 4, 0x4f9a3e)
            .box(3, 11, 4, 4, 13, 5, 0x6fc04c)
            .box(6, 12, 3, 8, 14, 4, 0x6fc04c)
            .box(1, 12, 4, 2, 12, 4, 0x4f9a3e),
      },
      legs: pairLegs('sproutling', 2.5, 2, 0xc9b592, 0x8d7450),
    }),
  spitcap: () =>
    assemble({
      kind: 'hopper',
      body: {
        key: 'spitcap',
        pivot: [6.5, 0, 6.5],
        at: [0, 1, 0],
        vox: () =>
          new Vox(13, 13, 13)
            .ball(6, 3, 6, 3.6, 4.4, 3.6, 0xe6d3a8)
            .box(4, 3, 9, 4, 4, 9, 0x241a2b)
            .box(8, 3, 9, 8, 4, 9, 0x241a2b)
            .box(5, 1, 9, 7, 2, 10, 0x9a3f5c)
            .ball(6, 7, 6, 6.4, 4.6, 6.4, 0x2f8f8a)
            .paint((_x, y, _z, c) => (c === 0x2f8f8a && y < 6 ? -1 : c === 0x2f8f8a && y === 6 ? 0x1f625f : null))
            .box(3, 10, 8, 5, 10, 9, 0xa8ffd9 + GLOW)
            .box(8, 9, 10, 10, 9, 10, 0xa8ffd9 + GLOW)
            .box(9, 10, 4, 10, 10, 5, 0xa8ffd9 + GLOW)
            .box(1, 8, 9, 2, 9, 9, 0xa8ffd9 + GLOW),
      },
      legs: pairLegs('spitcap', 2, 2, 0xc7b183, 0x8d7450),
    }),
  // Armoured beetle that runs people down.
  burrower: () =>
    assemble({
      kind: 'beast',
      body: {
        key: 'burrower',
        pivot: [6, 0, 7],
        at: [0, 2, 0],
        vox: () =>
          new Vox(12, 10, 18)
            .ball(5.5, 2.5, 6, 5.8, 5.6, 6.6, 0x56703a)
            .paint((x, y, z) => (y < 1 ? 0x2c3423 : (x === 5 || x === 6) && y > 5 ? 0x34461f : z % 4 === 0 ? 0x6d8c47 : null))
            .box(3, 0, 11, 8, 4, 14, 0x3b3128)
            .box(3, 3, 14, 3, 4, 14, RED)
            .box(8, 3, 14, 8, 4, 14, RED)
            .box(2, 1, 14, 2, 1, 16, 0xe5d3a1)
            .box(9, 1, 14, 9, 1, 16, 0xe5d3a1)
            .box(3, 1, 17, 3, 1, 17, 0xe5d3a1)
            .box(8, 1, 17, 8, 1, 17, 0xe5d3a1),
      },
      legs: beastLegs('burrower', 5, 5, 2, 0x2c3423),
    }),
  rootjaw: () =>
    assemble({
      kind: 'beast',
      scale: 1.9,
      body: {
        key: 'rootjaw',
        pivot: [8.5, 0, 7],
        at: [0, 2, 0],
        vox: () =>
          new Vox(17, 19, 16)
            .ball(8, 5, 7, 7.4, 7.6, 6.6, 0x6a4a2f)
            .paint((x, y, z) => (y > 9 ? -1 : (x * 3 + z) % 5 === 0 ? 0x543822 : y === 9 ? 0xc79a62 : null))
            .paint((x, y, z, c) => (y === 9 && Math.round(Math.hypot(x - 8, z - 7)) % 3 === 1 ? 0x9a7142 : c))
            // The mouth: a dark gap with stake teeth.
            .box(2, 1, 11, 14, 4, 14, 0x1f1019)
            .paint((x, y, z, c) => (c === 0x1f1019 && (y === 4 || y === 1) && x % 2 === 0 && z > 11 ? 0xf1e3bd : null))
            .box(3, 6, 13, 5, 7, 14, 0xffd23e + GLOW)
            .box(11, 6, 13, 13, 7, 14, 0xffd23e + GLOW)
            .box(2, 8, 13, 6, 8, 14, 0x3f2a1a)
            .box(10, 8, 13, 14, 8, 14, 0x3f2a1a)
            .box(3, 10, 5, 4, 14, 6, 0x543822)
            .ball(3, 15, 5, 3, 2.6, 3, 0x5a9440)
            .box(12, 10, 7, 13, 12, 8, 0x543822)
            .ball(13, 13, 8, 2.8, 2.2, 2.8, 0x74b04c)
            .box(0, 6, 7, 1, 8, 9, 0x74b04c)
            .box(6, 10, 4, 9, 10, 6, 0x5a9440),
      },
      legs: beastLegs('rootjaw', 6, 5, 3, 0x543822),
    }),
  cinderling: () =>
    assemble({
      kind: 'biped',
      scale: 0.92,
      body: {
        key: 'cinderling-body',
        pivot: [3.5, 0, 2.5],
        at: [0, 3, 0],
        vox: () => new Vox(7, 5, 5).box(0, 0, 0, 6, 4, 4, 0x3a2b30).round().box(2, 1, 4, 4, 3, 4, 0xff7a22 + GLOW).box(0, 0, 0, 6, 0, 4, 0x6b3a28),
      },
      head: {
        key: 'cinderling-head',
        pivot: [5, 0, 4],
        at: [0, 8, 0],
        vox: () =>
          new Vox(10, 12, 9)
            .box(1, 0, 0, 8, 6, 7, 0x4b353b)
            .paint((x, _y, z) => ((x === 1 || x === 8) && (z === 0 || z === 7) ? -1 : null))
            .box(2, 3, 7, 3, 4, 7, 0xffd23e + GLOW)
            .box(6, 3, 7, 7, 4, 7, 0xffd23e + GLOW)
            .box(3, 1, 7, 6, 1, 7, 0xff7a22 + GLOW)
            .box(0, 6, 3, 1, 8, 4, 0x1f171c)
            .box(8, 6, 3, 9, 8, 4, 0x1f171c)
            .box(3, 7, 2, 6, 8, 5, 0xff6a1f + GLOW)
            .box(4, 9, 3, 5, 10, 4, 0xffb03a + GLOW),
      },
      arm: armPart('cinderling', 4.6, 7, 0x4b353b, 0xff7a22 + GLOW, 4),
      legs: pairLegs('cinderling', 1.9, 3, 0x3a2b30, 0x1f171c),
    }),
  coalwing: () =>
    assemble({
      kind: 'flyer',
      body: {
        key: 'coalwing',
        pivot: [4, 3, 4],
        at: [0, 12, 0],
        vox: () =>
          new Vox(8, 9, 8)
            .ball(3.5, 3, 3.5, 3.9, 3.4, 3.8, 0x40343f)
            .box(1, 6, 3, 1, 8, 4, 0x40343f)
            .box(6, 6, 3, 6, 8, 4, 0x40343f)
            .box(1, 3, 7, 2, 4, 7, 0xffb03a + GLOW)
            .box(5, 3, 7, 6, 4, 7, 0xffb03a + GLOW)
            .set(2, 1, 7, 0xffffff)
            .set(5, 1, 7, 0xffffff),
      },
      arm: {
        key: 'coalwing-wing',
        pivot: [0, 1, 2],
        at: [3, 13, 0],
        vox: () => new Vox(9, 2, 6).box(0, 1, 0, 8, 1, 1, 0x2a2029).box(0, 1, 2, 7, 1, 3, 0xa8432a).box(0, 1, 4, 2, 1, 5, 0xa8432a).box(5, 1, 4, 6, 1, 5, 0xa8432a),
      },
      armR: {
        key: 'coalwing-wing-r',
        pivot: [9, 1, 2],
        at: [3, 13, 0],
        vox: () => new Vox(9, 2, 6).box(0, 1, 0, 8, 1, 1, 0x2a2029).box(1, 1, 2, 8, 1, 3, 0xa8432a).box(6, 1, 4, 8, 1, 5, 0xa8432a).box(2, 1, 4, 3, 1, 5, 0xa8432a),
      },
    }),
  magmaback: () =>
    assemble({
      kind: 'beast',
      scale: 1.15,
      body: {
        key: 'magmaback',
        pivot: [7, 0, 8],
        at: [0, 1, 0],
        vox: () =>
          new Vox(14, 13, 18)
            .box(3, 0, 1, 10, 2, 15, 0x7a4a3a)
            .box(4, 1, 13, 9, 5, 16, 0x8d5a45)
            .box(4, 6, 15, 4, 8, 15, 0x8d5a45)
            .box(9, 6, 15, 9, 8, 15, 0x8d5a45)
            .set(4, 9, 15, 0xffd23e + GLOW)
            .set(9, 9, 15, 0xffd23e + GLOW)
            .ball(6.5, 6, 6, 6, 5.6, 6, 0x37292e)
            .paint((x, y, z, c) => (c === 0x37292e && (x + y * 2 + z) % 6 === 0 ? 0xff5a1a + GLOW : null))
            .box(5, 11, 5, 8, 12, 8, 0xffb03a + GLOW),
      },
    }),
  forgemaw: () =>
    assemble({
      kind: 'biped',
      scale: 1.85,
      body: {
        key: 'forgemaw-body',
        pivot: [7, 0, 5],
        at: [0, 4, 0],
        vox: () =>
          new Vox(14, 11, 10)
            .box(1, 0, 1, 12, 10, 8, 0x54464c)
            .box(0, 7, 1, 13, 10, 8, 0x6d5c61)
            .round()
            .box(3, 2, 8, 10, 7, 9, 0x2a1f24)
            .box(4, 3, 9, 9, 6, 9, 0xff7a22 + GLOW)
            .box(5, 3, 9, 5, 6, 9, 0x2a1f24)
            .box(8, 3, 9, 8, 6, 9, 0x2a1f24)
            .box(2, 10, 1, 3, 10, 2, 0xff5a1a + GLOW)
            .box(10, 10, 1, 11, 10, 2, 0xff5a1a + GLOW)
            .box(1, 1, 8, 2, 1, 8, 0xc98a3a)
            .box(11, 1, 8, 12, 1, 8, 0xc98a3a),
      },
      head: {
        key: 'forgemaw-head',
        pivot: [4, 0, 3],
        at: [0, 15, 1],
        vox: () =>
          new Vox(8, 8, 7)
            .box(0, 0, 0, 7, 5, 6, 0x6d5c61)
            .round()
            .box(1, 2, 6, 2, 3, 6, 0xffd23e + GLOW)
            .box(5, 2, 6, 6, 3, 6, 0xffd23e + GLOW)
            .box(1, 0, 6, 6, 0, 6, 0x2a1f24)
            .box(1, 6, 1, 2, 7, 2, 0x37292e)
            .box(5, 6, 1, 6, 7, 2, 0x37292e),
      },
      arm: {
        key: 'forgemaw-arm',
        pivot: [2.5, 10, 2.5],
        at: [9.2, 13, 0],
        vox: () => new Vox(6, 12, 6).box(1, 4, 1, 4, 11, 4, 0x54464c).box(0, 0, 0, 5, 5, 5, 0x6d5c61).round().box(0, 2, 1, 5, 2, 4, 0xff5a1a + GLOW),
      },
      legs: [1, -1].map((s) => ({
        key: 'forgemaw-leg',
        pivot: [2, 4, 2.5] as [number, number, number],
        at: [3.4 * s, 4, 0] as [number, number, number],
        vox: () => new Vox(4, 4, 6).box(0, 0, 0, 3, 3, 4, 0x54464c).box(0, 0, 0, 3, 1, 5, 0x37292e),
      })),
    }),
  rattler: () =>
    assemble({
      kind: 'biped',
      body: {
        key: 'rattler-body',
        pivot: [3.5, 0, 2],
        at: [0, 4, 0],
        vox: () =>
          new Vox(7, 6, 4)
            .box(3, 0, 1, 3, 5, 2, 0xc9d2d8)
            .box(0, 1, 0, 6, 1, 3, 0xe4ebee)
            .box(0, 3, 0, 6, 3, 3, 0xe4ebee)
            .box(0, 5, 0, 6, 5, 3, 0x3f5f8a)
            .box(1, 0, 0, 5, 0, 3, 0x3f5f8a),
      },
      head: {
        key: 'rattler-head',
        pivot: [4.5, 0, 4],
        at: [0, 10, 0],
        vox: () =>
          new Vox(9, 10, 8)
            .box(0, 1, 0, 8, 7, 7, 0xe4ebee)
            .round()
            .box(2, 0, 3, 6, 1, 7, 0xc9d2d8)
            .box(1, 3, 7, 3, 5, 7, 0x1a2338)
            .box(5, 3, 7, 7, 5, 7, 0x1a2338)
            .set(2, 4, 7, 0x6fe3ff + GLOW)
            .set(6, 4, 7, 0x6fe3ff + GLOW)
            .box(3, 1, 7, 3, 1, 7, 0x1a2338)
            .box(5, 1, 7, 5, 1, 7, 0x1a2338)
            .box(0, 7, 0, 8, 8, 7, 0x3f5f8a)
            .box(4, 9, 1, 4, 9, 6, 0x9fd8ff),
      },
      arm: {
        key: 'rattler-arm',
        pivot: [1, 5, 1],
        at: [4.4, 9, 0],
        vox: () => new Vox(2, 6, 2).box(0, 0, 0, 1, 5, 1, 0xe4ebee),
      },
      legs: pairLegs('rattler', 1.8, 4, 0xc9d2d8, 0x3f5f8a),
      weapon: {
        key: 'rattler-blade',
        pivot: [1.5, 1, 0.5],
        at: [0, -4, 1],
        vox: () => new Vox(4, 13, 1).box(1, 0, 0, 1, 2, 0, 0x4d3a2c).box(0, 3, 0, 3, 3, 0, 0x7f8ea0).box(1, 4, 0, 2, 11, 0, 0xa9c4d8).set(1, 12, 0, 0xa9c4d8),
      },
    }),
  rimewisp: () =>
    assemble({
      kind: 'flyer',
      body: {
        key: 'rimewisp',
        pivot: [5, 4, 5],
        at: [0, 11, 0],
        vox: () =>
          new Vox(10, 16, 10)
            .ball(4.5, 6, 4.5, 4.4, 4.2, 4.4, 0x86d3f2)
            .ball(4.5, 10, 4.5, 2.6, 2.4, 2.6, 0xb9ecff)
            .box(4, 12, 4, 5, 14, 5, 0xb9ecff)
            .paint((x, y, z) => (y < 4 && (x + z) % 3 === 0 ? -1 : y < 4 ? 0x5aa9dc : null))
            .box(2, 6, 8, 3, 8, 9, 0x14304f)
            .box(6, 6, 8, 7, 8, 9, 0x14304f)
            .box(4, 4, 8, 5, 5, 9, 0x14304f)
            .set(2, 8, 9, 0xffffff + GLOW)
            .set(6, 8, 9, 0xffffff + GLOW),
      },
    }),
  tombguard: () =>
    assemble({
      kind: 'biped',
      scale: 1.25,
      body: {
        key: 'tombguard-body',
        pivot: [5, 0, 3],
        at: [0, 3, 0],
        vox: () => new Vox(10, 8, 6).box(0, 0, 0, 9, 7, 5, 0x47566e).round().box(2, 2, 5, 7, 6, 5, 0x5f7291).box(4, 3, 5, 5, 5, 5, 0x6fe3ff + GLOW).box(0, 0, 0, 9, 0, 5, 0x2b3550),
      },
      head: {
        key: 'tombguard-head',
        pivot: [4.5, 0, 4],
        at: [0, 11, 0],
        vox: () =>
          new Vox(9, 11, 8)
            .box(1, 0, 0, 7, 7, 7, 0x5f7291)
            .box(1, 3, 7, 7, 4, 7, 0x10182b)
            .box(2, 3, 7, 3, 4, 7, 0x6fe3ff + GLOW)
            .box(5, 3, 7, 6, 4, 7, 0x6fe3ff + GLOW)
            .box(0, 5, 3, 0, 9, 4, 0xd8e6ee)
            .box(8, 5, 3, 8, 9, 4, 0xd8e6ee)
            .box(4, 8, 1, 4, 8, 6, 0x2b3550),
      },
      arm: {
        key: 'tombguard-arm',
        pivot: [2, 6, 2],
        at: [6.4, 9, 0],
        vox: () => new Vox(4, 8, 4).box(0, 0, 0, 3, 6, 3, 0x47566e).box(0, 4, 0, 3, 7, 3, 0x7d92b3).round(),
      },
      legs: pairLegs('tombguard', 2.6, 3, 0x2b3550, 0x1c2438),
      weapon: {
        key: 'tombguard-mace',
        pivot: [2.5, 2, 2.5],
        at: [0, -5, 1],
        vox: () => new Vox(5, 14, 5).box(2, 0, 2, 2, 9, 2, 0x4d3a2c).box(0, 9, 0, 4, 13, 4, 0x7d92b3).box(1, 10, 4, 3, 12, 4, 0x9fd8ff + GLOW).round(),
      },
    }),
  // A king made of a lantern: the flame is him, the cage is the armour.
  palelight: () =>
    assemble({
      kind: 'flyer',
      scale: 1.75,
      body: {
        key: 'palelight',
        pivot: [7, 4, 7],
        at: [0, 10, 0],
        vox: () => {
          const v = new Vox(14, 24, 14)
            .box(1, 2, 1, 12, 3, 12, 0x34415f)
            .box(3, 0, 3, 10, 1, 10, 0x25304a)
            .ball(6.5, 8, 6.5, 4, 5, 4, 0x8fe6ff + GLOW)
            .box(4, 7, 9, 5, 9, 10, 0x10182b)
            .box(8, 7, 9, 9, 9, 10, 0x10182b)
            .box(5, 5, 10, 8, 5, 10, 0x10182b)
            .box(1, 14, 1, 12, 15, 12, 0x34415f)
            .box(3, 16, 3, 10, 17, 10, 0x25304a);
          for (const [x, z] of [[1, 1], [12, 1], [1, 12], [12, 12], [1, 6], [12, 6], [6, 1]]) v.box(x, 4, z, x, 13, z, 0xd8b45a);
          for (const [x, z] of [[3, 3], [10, 3], [3, 10], [10, 10], [6, 10], [6, 3]]) v.box(x, 18, z, x, 20, z, 0xd8b45a).set(x, 21, z, 0x8fe6ff + GLOW);
          return v;
        },
      },
      arm: {
        key: 'palelight-arm',
        pivot: [2, 6, 2],
        at: [10, 12, 1],
        vox: () => new Vox(4, 8, 5).box(0, 0, 1, 3, 5, 4, 0x34415f).box(0, 5, 0, 3, 7, 4, 0xd8b45a).box(0, 0, 4, 0, 0, 4, 0x8fe6ff + GLOW).box(3, 0, 4, 3, 0, 4, 0x8fe6ff + GLOW),
      },
    }),
};

function beastLegs(key: string, x: number, z: number, h: number, c: number): Part[] {
  const out: Part[] = [];
  for (const sx of [1, -1])
    for (const sz of [1, 0, -1])
      out.push({
        key: `${key}-leg`,
        pivot: [1, h, 1],
        at: [x * sx, h, z * sz * 0.8],
        vox: () => new Vox(2, h, 2).box(0, 0, 0, 1, h - 1, 1, c),
      });
  return out;
}

export function foeRig(id: FoeId): Rig {
  return FOES[id]();
}

export interface Pose {
  /** Seconds, for loops. */
  t: number;
  /** 0 standing .. 1 full run. */
  run: number;
  /** 0..1 through an attack, or -1. */
  attack: number;
  style: 'swing' | 'slam' | 'shoot' | 'cast' | 'spin' | 'bite' | 'chop' | 'thrust' | 'throw' | 'breathe';
  /** Chops alternate hands. */
  flip?: boolean;
  /** 0..1 through a dodge roll, or -1. */
  roll: number;
}

/** Everything moves by formula: there are no keyframes in the game. */
export function animate(r: Rig, p: Pose) {
  const step = Math.sin(p.t * 13);
  const bounce = Math.abs(Math.cos(p.t * 13));
  const breathe = Math.sin(p.t * 2.6);
  const { body, legs, head, armL, armR } = r;
  body.rotation.set(0, 0, 0);
  body.scale.set(1, 1, 1);
  body.position.set(0, 0, 0);
  r.weapon?.rotation.set(0, 0, 0);
  r.off?.rotation.set(0, 0, 0);
  if (r.kind === 'biped') {
    body.position.y = bounce * 0.07 * p.run + breathe * 0.012;
    body.rotation.x = 0.13 * p.run;
    body.rotation.z = step * 0.05 * p.run;
    legs.forEach((l, i) => (l.rotation.x = step * (i ? -1 : 1) * 0.95 * p.run));
    if (head) head.rotation.set(-0.1 * p.run + breathe * 0.02, 0, 0);
    armL?.rotation.set(-step * 0.7 * p.run, 0, 0.1);
    armR?.rotation.set(step * 0.5 * p.run - 0.25, 0, -0.1);
    if (armR) armR.position.z = 0;
  } else if (r.kind === 'hopper') {
    const hop = Math.abs(Math.sin(p.t * 8));
    body.position.y = hop * 0.28 * p.run;
    const sq = p.run * (0.5 - hop) * 0.24 + breathe * 0.03;
    body.scale.set(1 + sq, 1 - sq, 1 + sq);
    legs.forEach((l, i) => {
      l.position.y = 2 * VOXEL + hop * 0.2 * p.run;
      l.rotation.x = step * (i ? -1 : 1) * 0.6 * p.run;
    });
  } else if (r.kind === 'beast') {
    body.position.y = bounce * 0.04 * p.run + breathe * 0.01;
    body.rotation.z = step * 0.04 * p.run;
    legs.forEach((l, i) => (l.rotation.x = Math.sin(p.t * 15 + i * 2.1) * 0.7 * p.run));
  } else {
    body.position.y = Math.sin(p.t * 3.2) * 0.1;
    const flap = Math.sin(p.t * 17) * 0.75;
    armL?.rotation.set(0, 0, flap);
    armR?.rotation.set(0, 0, -flap);
    body.rotation.x = 0.16 * p.run;
  }
  if (p.attack >= 0) {
    const k = p.attack;
    const out = 1 - (1 - k) ** 3;
    if (r.kind === 'biped' && armR && armL) {
      if (p.style === 'swing') {
        armR.rotation.set(-1.5, 1.7 - out * 3.2, 0);
        body.rotation.y = 0.6 - out * 1.2;
      } else if (p.style === 'slam') {
        const a = k < 0.35 ? -2.9 * (k / 0.35) : -2.9 + ((k - 0.35) / 0.65) ** 0.5 * 2.5;
        armR.rotation.set(a, 0, 0);
        armL.rotation.set(a, 0, 0);
        body.rotation.x = k < 0.35 ? -0.2 : 0.35 * (1 - k);
      } else if (p.style === 'shoot') {
        armR.rotation.set(-1.55, 0, 0);
        armL.rotation.set(-1.45, -0.5, 0);
        body.rotation.y = 0.2;
        body.position.z = -0.12 * (1 - out);
        // Undo the arm's tilt, so the weapon points where it shoots.
        r.weapon?.rotation.set(1.55, 0, 0);
      } else if (p.style === 'chop') {
        const [arm, held, other] = p.flip && r.off ? [armL, r.off, armR] : [armR, r.weapon, armL];
        arm.rotation.set(-2.7 + out * 2.2, 0, 0);
        held?.rotation.set(0.5 + out * 1.1, 0, 0);
        other.rotation.set(-0.7, 0, 0);
        body.rotation.y = (p.flip ? -1 : 1) * (0.45 - out * 0.8);
        body.rotation.x = 0.15;
      } else if (p.style === 'thrust') {
        const push = k < 0.25 ? -0.5 : Math.sin(Math.min(1, (k - 0.25) / 0.75) * Math.PI * 0.85 + 0.35);
        armR.rotation.set(-1.35, 0, 0);
        armL.rotation.set(-1.1, 0.5, 0);
        armR.position.z = push * 0.45;
        body.position.z = push * 0.16;
        r.weapon?.rotation.set(1.35 + 1.5, 0, 0);
      } else if (p.style === 'throw') {
        armR.rotation.set(-1.4, 1.5 - out * 2.4, 0);
        body.rotation.y = 0.7 - out * 1.1;
      } else if (p.style === 'breathe') {
        armR.rotation.set(-1.5, Math.sin(p.t * 9) * 0.18, 0);
        armL.rotation.set(-1.2, -0.4, 0);
        r.weapon?.rotation.set(1.5, 0, 0);
        body.rotation.x = -0.08;
      } else if (p.style === 'cast') {
        armR.rotation.set(-1.9 * Math.sin(Math.PI * Math.min(1, k * 1.3 + 0.2)), 0, 0);
        armL.rotation.set(-0.8, 0, 0.4);
      } else if (p.style === 'spin') {
        armR.rotation.set(-1.5, 0, -0.2);
        armL.rotation.set(-1.5, 0, 0.2);
        body.rotation.y = -p.t * 20;
      } else {
        armR.rotation.x = -1.5 * Math.sin(k * Math.PI);
        armL.rotation.x = -1.5 * Math.sin(k * Math.PI);
      }
    } else {
      const s = Math.sin(k * Math.PI);
      body.position.z = s * 0.28;
      body.rotation.x += s * 0.35;
      body.scale.y = 1 - s * 0.12;
    }
  }
  if (p.roll >= 0) {
    body.position.y += 0.55;
    body.rotation.x = p.roll * Math.PI * 2;
  }
}
