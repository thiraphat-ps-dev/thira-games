import * as THREE from 'three';
import type { Carve } from '../engine/carve';
import { toonMaterial } from '../engine/toon';
import { weaponPart } from './armoury';
import { forgemaw, palelight, rootjaw } from './foes/bosses';
import { cinderling, coalwing, magmaback } from './foes/ember';
import { rattler, rimewisp, tombguard } from './foes/frost';
import { dewshell, gravebell, kilnkin } from './foes/late';
import { burrower, spitcap, sproutling } from './foes/hollow';
import type { WeaponKind } from './weapons';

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
  /** Capes, tails and hair: chains of parts that trail behind. */
  cloth: { chain: THREE.Mesh[]; lift: number; rest: number; wag: number; spin: number }[];
  lids?: THREE.Mesh;
  /** What a hero holds decides how the arms rest between attacks. */
  carry?: WeaponKind;
  /** Where the limbs were when the last attack ended, to ease out of it. */
  from?: { t: number; q: THREE.Quaternion[] };
  attacking?: boolean;
}

const cache = new Map<string, THREE.BufferGeometry>();
export function geo(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = cache.get(key);
  if (!g) cache.set(key, (g = make()));
  return g;
}

export interface Part {
  key: string;
  /** The shape, in fine voxels: two thirds of VOXEL, times `grain`. */
  carve: () => Carve;
  grain?: number;
  /** Where the origin sits in the parent, in voxels. */
  at: [number, number, number];
}

function mesh(p: Part, mat: THREE.Material): THREE.Mesh {
  const m = new THREE.Mesh(geo(p.key, () => p.carve().build(((VOXEL * 2) / 3) * (p.grain ?? 1))), mat);
  m.position.set(p.at[0] * VOXEL, p.at[1] * VOXEL, p.at[2] * VOXEL);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export interface Build {
  kind: RigKind;
  scale?: number;
  body: Part;
  head?: Part;
  arm?: Part;
  armR?: Part;
  legs?: Part[];
  weapon?: Part;
  off?: Part;
  lids?: Part;
  cloth?: { parts: Part[]; lift: number; rest?: number; wag?: number; /** Turns about its own axis instead of trailing. */ spin?: number }[];
  carry?: WeaponKind;
  /** Own light, so heroes stay readable in dark rooms. */
  fill?: number;
}

export function assemble(b: Build): Rig {
  const mat = toonMaterial(b.fill);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  body.add(mesh(b.body, mat));
  const rig: Rig = { kind: b.kind, root, body, legs: [], mat, scale: b.scale ?? 1, cloth: [], carry: b.carry };
  if (b.head) body.add((rig.head = mesh(b.head, mat)));
  if (b.lids) {
    (rig.head ?? body).add((rig.lids = mesh(b.lids, mat)));
    rig.lids.visible = false;
  }
  for (const c of b.cloth ?? []) {
    const chain = c.parts.map((part) => mesh(part, mat));
    chain.forEach((m, i) => (i ? chain[i - 1] : body).add(m));
    rig.cloth.push({ chain, lift: c.lift, rest: c.rest ?? 0.1, wag: c.wag ?? 0, spin: c.spin ?? 0 });
  }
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

/** The model on its own, standing on the ground: for loot and thrown blades. */
export function weaponMesh(kind: WeaponKind, gem: number, mat: THREE.Material): THREE.Mesh {
  const m = mesh(weaponPart(kind, gem), mat);
  m.position.set(0, -m.geometry.boundingBox!.min.y, 0);
  return m;
}

export type FoeId =
  | 'sproutling' | 'spitcap' | 'burrower' | 'dewshell' | 'rootjaw'
  | 'cinderling' | 'coalwing' | 'magmaback' | 'kilnkin' | 'forgemaw'
  | 'rattler' | 'rimewisp' | 'tombguard' | 'gravebell' | 'palelight';

const FOES: Record<FoeId, () => Rig> = {
  sproutling: () => assemble(sproutling()),
  spitcap: () => assemble(spitcap()),
  burrower: () => assemble(burrower()),
  dewshell: () => assemble(dewshell()),
  rootjaw: () => assemble(rootjaw()),
  cinderling: () => assemble(cinderling()),
  coalwing: () => assemble(coalwing()),
  magmaback: () => assemble(magmaback()),
  kilnkin: () => assemble(kilnkin()),
  forgemaw: () => assemble(forgemaw()),
  rattler: () => assemble(rattler()),
  rimewisp: () => assemble(rimewisp()),
  tombguard: () => assemble(tombguard()),
  gravebell: () => assemble(gravebell()),
  palelight: () => assemble(palelight()),
};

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

/** Resting arms per weapon: [right arm x, z, weapon x, z, left arm x, z]. */
const CARRY: Record<WeaponKind, [number, number, number, number, number, number]> = {
  maul: [-0.75, -0.12, -0.1, 0.3, -0.15, 0.18],
  hatchets: [-0.6, -0.3, 0.45, 0.2, -0.6, 0.3],
  pike: [-0.7, -0.25, 0.62, 0.22, -0.1, 0.18],
  bow: [-0.6, -0.2, 0.55, 0.1, -0.2, 0.15],
  crossbow: [-0.95, 0.05, 0.75, 0, -0.95, -0.1],
  ringblade: [-0.5, -0.3, 0.2, 0.3, -0.1, 0.2],
  staff: [-0.6, -0.42, 0.5, 0.36, -0.15, 0.2],
  wand: [-0.9, -0.15, 0.95, 0.1, -0.2, 0.2],
  censer: [-1.15, -0.2, 0.95, 0.1, -0.25, 0.2],
  wrench: [-0.75, -0.2, 0.05, 0.3, -0.15, 0.2],
  coil: [-0.9, -0.2, 0.9, 0.12, -0.2, 0.2],
  popper: [-0.95, 0.05, 0.75, 0, -0.95, -0.1],
};

/** The attack a hero shows off by the campfire. */
export const SHOWOFF: Record<WeaponKind, Pose['style']> = {
  maul: 'swing', hatchets: 'chop', pike: 'thrust', bow: 'shoot', crossbow: 'shoot', ringblade: 'throw', staff: 'cast', wand: 'cast', censer: 'breathe', wrench: 'swing', coil: 'cast', popper: 'shoot',
};

const EASE_OUT = 0.16;
const limbs = (r: Rig) => [r.body, r.armL, r.armR, r.weapon, r.off].filter((o) => !!o);

/** Everything moves by formula: there are no keyframes in the game. */
export function animate(r: Rig, p: Pose) {
  const step = Math.sin(p.t * 13);
  const bounce = Math.abs(Math.cos(p.t * 13));
  const breathe = Math.sin(p.t * 2.6);
  const { body, legs, head, armL, armR } = r;
  if (r.carry) {
    if (r.attacking && p.attack < 0) r.from = { t: p.t, q: limbs(r).map((o) => o.quaternion.clone()) };
    r.attacking = p.attack >= 0;
  }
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
    if (r.carry) poseHeroIdle(r, p, step, bounce, breathe);
    // Held forward, or the head would hide it from the camera.
    else r.weapon?.rotation.set(0.95, 0, 0.25);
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
    r.weapon?.rotation.set(0, 0, 0);
    r.off?.rotation.set(0, 0, 0);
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
        // Keep the lit end up and ahead, whatever the arm does.
        if (r.carry) r.weapon?.rotation.set(-armR.rotation.x + 0.35, 0, 0);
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
    if (r.carry) body.scale.setScalar(0.92);
  }
  if (r.from) {
    const k = (p.t - r.from.t) / EASE_OUT;
    if (k >= 1 || k < 0 || p.attack >= 0 || p.roll >= 0) r.from = undefined;
    else limbs(r).forEach((o, i) => o.quaternion.slerpQuaternions(r.from!.q[i], quat.copy(o.quaternion), k * (2 - k)));
  }
  trail(r, p);
}
const quat = new THREE.Quaternion();

/** The livelier stance and run that only heroes get. */
function poseHeroIdle(r: Rig, p: Pose, step: number, bounce: number, breathe: number) {
  const { body, head, armL, armR } = r;
  const still = 1 - Math.min(1, p.run);
  const [rx, rz, wx, wz, lx, lz] = CARRY[r.carry!];
  // Feet land when the bounce is lowest: squash there, stretch at the top.
  const squash = (bounce - 0.5) * 0.09 * p.run + breathe * 0.018 * still;
  body.scale.set(1 - squash * 0.7, 1 + squash, 1 - squash * 0.7);
  body.position.y = bounce * 0.12 * p.run;
  body.rotation.set(0.17 * p.run, step * 0.14 * p.run, step * 0.045 * p.run + Math.sin(p.t * 1.3) * 0.025 * still);
  armR?.rotation.set(rx + step * 0.22 * p.run + breathe * 0.04, 0, rz);
  // The free arm swings; hands that hold something stay up.
  armL?.rotation.set(lx - step * (lx < -0.5 ? 0.22 : 0.85) * p.run + breathe * 0.04, 0, lz + 0.12 * p.run);
  // Axes are turned out so the blade shows its face, not its edge.
  const turn = r.carry === 'hatchets' ? 1.1 : 0;
  r.weapon?.rotation.set(wx - step * 0.08 * p.run, -turn, wz);
  r.off?.rotation.set(wx + step * 0.08 * p.run, turn, -wz);
  if (head) {
    // Now and then a glance to one side.
    const glance = Math.max(-1, Math.min(1, Math.sin(p.t * 0.83) * Math.sin(p.t * 0.31) * 3.2 - Math.sign(Math.sin(p.t * 0.83)) * 0.6));
    // Always tipped up a little: the camera looks down, and faces should show.
    head.rotation.set(-0.34 - 0.1 * p.run + breathe * 0.025, glance * 0.3 * still - step * 0.1 * p.run, -step * 0.04 * p.run + breathe * 0.012);
  }
}

/** Capes and tails lag behind whatever the body does. */
function trail(r: Rig, p: Pose) {
  if (r.lids) {
    const blink = p.t % 3.7;
    r.lids.visible = blink < 0.11 || (blink > 0.26 && blink < 0.34);
  }
  const wild = p.roll >= 0 ? 0.9 : p.attack >= 0 ? (p.style === 'spin' ? 1.5 : 0.55) : 0;
  const push = Math.max(p.run, wild);
  for (const c of r.cloth)
    c.chain.forEach((m, i) => {
      if (c.spin) return void m.rotation.set(0, 0, p.t * c.spin);
      const wave = Math.sin(p.t * (5 + 7 * push) - i * 1.3) * (0.05 + 0.13 * push);
      m.rotation.set((i ? 0.35 : 1) * (c.rest + c.lift * push) + wave, Math.sin(p.t * (3 + 5 * push) - i * 0.9) * c.wag - r.body.rotation.y * 0.35, Math.sin(p.t * 2.1 - i) * 0.04);
    });
}
