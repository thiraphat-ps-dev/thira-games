import * as THREE from 'three';
import { inkMaterial } from '../engine/ink';
import { hash } from '../engine/noise';
import { GLOW, Grid, S } from '../engine/vox';
import { BLUE, BLUE_DIM, BLUE_LIT, GILT } from './castle';

// People are a few carved parts each. Everybody of one kind is drawn together:
// one skeleton is posed for each of them in turn and its parts are copied out.

type PartName = 'body' | 'head' | 'armL' | 'armR' | 'legL' | 'legR' | 'held' | 'off';
interface PartDef { on?: PartName; at: [number, number, number]; carve: Grid }
export type Kind = Partial<Record<PartName, PartDef>>;

const INK = 0x1f1a30;

// Goblin raiders: plum skin so they never sink into the grass, one tall red hood.
export function goblin(torch = false): Kind {
  const SKIN = 0x9a62b4, LIT = 0xb984cc, DIM = 0x6e4290, RED = 0xd8402f, REDL = 0xf26a48, REDD = 0x9c2a30, HIDE = 0xa8743c, HIDEL = 0xcf9a58, HIDED = 0x6c4428, EYE = 0xffe25a + GLOW, BONE = 0xfff4dc;
  const body = new Grid(8, -1, 9, 9);
  for (let y = 0; y <= 8; y++) { const w = y < 2 ? 4 : y < 6 ? 5 : 4; body.box(-w, y, -3, w, y, 3, y < 2 ? HIDED : HIDE).box(-w + 1, y, 4, w - 1, y, 4, y < 2 ? HIDED : HIDE); }
  body.box(-5, 2, -4, 5, 2, 4, HIDED).box(-1, 2, 5, 1, 3, 5, GILT).box(-2, 5, 5, 2, 8, 5, SKIN).box(-1, 7, 5, 1, 8, 5, LIT).box(2, 4, 5, 4, 6, 5, 0x5f8a8c).set(2, 6, 5, BONE).set(4, 4, 5, BONE);
  body.paint((x, y, z, c) => (c === HIDE && hash(x, y, z) < 0.12 ? HIDEL : c === HIDED && y < 2 && (x + 20) % 3 === 0 ? -1 : null));
  // The sack for whatever he hopes to carry home.
  body.blob(0, 4, -6, 5, 5, 3.4, 0.12, (x, y, z) => (hash(x, y, z) < 0.15 ? 0xe4cc94 : 0xcdb078)).box(-1, 8, -7, 1, 9, -5, 0x8a6a3c).box(3, 6, -8, 4, 7, -7, 0xffd85a).pair(4, 3, -3, 5, 8, -3, 0x8a6a3c);
  const head = new Grid(14, -1, 17, 8);
  for (let y = 0; y <= 7; y++) { const w = y === 0 ? 4 : y === 7 ? 5 : 6; head.box(-w, y, -5, w, y, 5, y === 0 ? DIM : SKIN); }
  head.box(-1, 2, 6, 1, 4, 7, LIT).box(-1, 2, 6, 1, 2, 7, DIM);
  // Wide grin, one tooth up and one down.
  head.box(-4, 1, 6, 4, 1, 6, INK).pair(5, 2, 5, 5, 2, 6, INK).set(-3, 1, 6, BONE).set(-1, 1, 6, BONE).set(2, 1, 6, BONE).box(3, 1, 6, 3, 2, 6, BONE);
  head.pair(2, 3, 6, 5, 5, 6, INK).pair(3, 3, 6, 5, 5, 6, EYE).pair(3, 4, 6, 3, 5, 6, INK).pair(2, 6, 6, 5, 6, 6, DIM);
  for (let i = 0; i <= 7; i++) { const h = i < 2 ? 1 : i < 5 ? 2 : i < 7 ? 1 : 0; head.pair(6 + i, 4 + (i >> 1) - h + 1, -1, 6 + i, 4 + (i >> 1) + h, 1, SKIN).pair(6 + i, 4 + (i >> 1), 1, 6 + i, 4 + (i >> 1), 1, i < 6 ? 0xe08ab0 : SKIN); }
  // A short hood set well back, so the face shows from above; the tip flops to one side.
  for (let y = 6; y <= 12; y++) { const w = [7, 7, 6, 5, 4, 3, 2][y - 6], b = y > 9 ? y - 9 : 0; head.box(-w + b, y, -6, w + b, y, [-1, 3, 3, 1, 0, -1, -2][y - 6], (x, _y, z) => (hash(x >> 1, y, z >> 1) < 0.14 ? REDL : (x + z + 40) % 7 === 0 && y < 11 ? REDD : RED)); }
  head.box(-7, 7, 4, 7, 7, 4, REDL).pair(7, 5, -6, 7, 6, 0, REDL).pair(6, 0, -6, 7, 4, -3, RED).box(-6, 0, -6, 6, 5, -6, RED).box(4, 12, -5, 7, 14, -2, GILT).paint((x, y, z, c) => (c === RED && z === -6 && y < 5 && hash(x, y, 4) < 0.2 ? REDD : null));
  // A tuft of dark hair under the hem.
  head.box(-3, 7, 5, 2, 7, 5, DIM).box(-1, 6, 6, 1, 6, 6, DIM);
  const arm = (s: number) => { const a = new Grid(2, -8, 1, 2); a.box(-1, -4, -1, 1, 0, 1, HIDE).box(-1, -4, -1, 1, -4, 1, HIDED).box(-1, -7, -1, 1, -5, 1, SKIN).box(-1, -7, 1, 1, -7, 2, LIT); return a.box(s, 0, -1, s, 0, 1, HIDEL); };
  const leg = new Grid(2, -5, 0, 4);
  leg.box(-1, -3, -1, 1, 0, 1, 0x4e5a7c).box(-1, -5, -2, 1, -4, 3, 0x7a4c30).box(-1, -5, 4, 1, -5, 4, 0xb07a4a);
  const held = new Grid(3, -3, 18, 3);
  if (torch) held.box(0, -3, 0, 0, 9, 0, 0x8a5834).box(-1, 8, -1, 1, 10, 1, HIDED).box(-1, 11, -1, 1, 13, 1, 0xffa02c + GLOW).box(0, 14, 0, 0, 16, 0, 0xffe070 + GLOW).box(-2, 11, 0, 2, 12, 0, 0xff7a22 + GLOW).box(0, 11, -2, 0, 12, 2, 0xff7a22 + GLOW);
  else { held.box(0, -3, 0, 0, 5, 0, 0x8a5834).box(-1, 6, -1, 1, 13, 1, 0xa8703c).box(-2, 8, -1, 2, 12, 1, 0xb98048).box(-1, 8, -2, 1, 12, 2, 0xb98048); for (const [x, y, z] of [[-3, 11, 0], [3, 9, 0], [0, 10, 3], [0, 12, -3], [2, 13, 0]]) held.set(x, y, z, 0xe8e4f0); }
  return { body: { at: [0, 5, 0], carve: body }, head: { on: 'body', at: [0, 9, 1], carve: head }, armL: { on: 'body', at: [6.5, 7, 0], carve: arm(1) }, armR: { on: 'body', at: [-6.5, 7, 0], carve: arm(-1) }, legL: { at: [3, 5, 0], carve: leg }, legR: { at: [-3, 5, 0], carve: leg }, held: { on: 'armR', at: [0, -6, 2], carve: held } };
}

export function archer(): Kind {
  const SKIN = 0xf6c8a0, DIM = 0xdea27c, HAIR = 0xb0552a, HAIRL = 0xd87a3c, LINEN = 0xfff0d4;
  const body = new Grid(6, 0, 10, 7);
  body.box(-4, 0, -3, 4, 8, 3, BLUE[0]).box(-3, 0, 4, 3, 7, 4, BLUE[0]).box(-4, 0, -3, 4, 0, 4, BLUE_DIM).box(-4, 2, -4, 4, 2, 4, 0x6c4428).box(-1, 2, 5, 1, 3, 5, GILT).box(-1, 4, 5, 1, 8, 5, LINEN).pair(4, 7, -3, 5, 8, 3, BLUE_LIT);
  body.box(-5, 1, -6, -2, 9, -4, 0x8a5834).box(-5, 9, -6, -2, 9, -4, 0x6c4428).box(-5, 10, -5, -5, 10, -5, 0xffffff).set(-3, 10, -6, 0xe2543f).set(-2, 10, -4, 0xffffff);
  const head = new Grid(9, -1, 14, 8);
  for (let y = 0; y <= 7; y++) head.box(y ? -5 : -4, y, -4, y ? 5 : 4, y, 4, y ? SKIN : DIM);
  head.box(-6, 1, -5, 6, 8, -1, HAIR).pair(6, 3, 0, 6, 8, 2, HAIR).box(-6, -1, -6, 6, 4, -5, HAIR).paint((x, y, z, c) => (c === HAIR && (x * 3 + y + 60) % 5 === 0 ? HAIRL : null));
  head.pair(2, 2, 5, 3, 4, 5, INK).pair(2, 4, 5, 2, 4, 5, 0xffffff).pair(4, 1, 5, 4, 1, 5, 0xf09a82).box(-1, 1, 5, 0, 1, 5, 0xb86a50).box(0, 2, 5, 0, 2, 5, DIM).box(-5, 6, 5, 2, 7, 5, HAIR);
  // A feathered cap.
  for (let y = 8; y <= 12; y++) { const w = 6 - (y - 8); head.box(-w, y, -5, w, y, 5 - (y - 8), y === 8 ? BLUE_LIT : BLUE[y % 3]); }
  head.box(-7, 8, -6, 7, 8, 6, BLUE_LIT).box(-1, 8, 7, 1, 8, 8, BLUE_LIT);
  for (let i = 0; i < 6; i++) head.box(6, 9 + (i >> 1), 1 - i, 6, 11 + (i >> 1), 1 - i, i > 3 ? 0xfffaf0 : 0xe2543f);
  const arm = new Grid(1, -7, 0, 1);
  arm.box(-1, -4, -1, 1, 0, 1, BLUE[0]).box(-1, -4, -1, 1, -4, 1, GILT).box(-1, -7, -1, 1, -5, 1, SKIN);
  const leg = new Grid(1, -5, 0, 3);
  leg.box(-1, -3, -1, 1, 0, 1, LINEN).box(-1, -5, -1, 1, -3, 2, 0x7a4c30);
  // The bow lies along the arm, so raising the arm points it.
  const bow = new Grid(1, -4, 2, 9);
  for (let z = -9; z <= 9; z++) { const y = -2 + Math.round((z * z) / 24); bow.set(0, Math.min(2, y), z, Math.abs(z) < 2 ? 0x6c4428 : Math.abs(z) > 7 ? GILT : 0xc8803c); }
  return { body: { at: [0, 5, 0], carve: body }, head: { on: 'body', at: [0, 9, 0], carve: head }, armL: { on: 'body', at: [5.5, 7, 0], carve: arm }, armR: { on: 'body', at: [-5.5, 7, 0], carve: arm }, legL: { at: [2.5, 5, 0], carve: leg }, legR: { at: [-2.5, 5, 0], carve: leg }, off: { on: 'armL', at: [0, -6, 0], carve: bow } };
}

export interface Pose { t: number; run?: number; draw?: number; fall?: number; swing?: number }

export class Crowd {
  readonly root = new THREE.Group();
  readonly bones: Partial<Record<PartName, THREE.Object3D>> = {};
  private meshes: [THREE.Object3D, THREE.InstancedMesh][] = [];
  private flash: THREE.InstancedBufferAttribute;
  n = 0;
  constructor(scene: THREE.Scene, kind: Kind, readonly cap: number) {
    const mat = inkMaterial({ toon: true, flash: true });
    this.flash = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1).setUsage(THREE.DynamicDrawUsage);
    for (const name of ['body', 'legL', 'legR', 'head', 'armL', 'armR', 'held', 'off'] as PartName[]) {
      const d = kind[name];
      if (!d) continue;
      const o = (this.bones[name] = new THREE.Object3D());
      o.position.set(d.at[0] * S, d.at[1] * S, d.at[2] * S);
      (d.on ? this.bones[d.on]! : this.root).add(o);
      const g = d.carve.mesh().setAttribute('flash', this.flash);
      const m = new THREE.InstancedMesh(g, mat, cap);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.receiveShadow = true;
      m.frustumCulled = false;
      scene.add(m);
      this.meshes.push([o, m]);
    }
  }
  begin() { this.n = 0; }
  /** Pose the skeleton for one of them and copy it out. */
  put(x: number, y: number, z: number, turn: number, size: number, p: Pose, flash = 0) {
    if (this.n >= this.cap) return;
    const { body, head, armL, armR, legL, legR, held, off } = this.bones, run = p.run ?? 0, step = Math.sin(p.t), hop = Math.abs(Math.cos(p.t));
    this.root.position.set(x, y, z);
    this.root.rotation.set(0, turn, 0);
    this.root.scale.setScalar(size);
    body!.position.y = 5 * S + hop * 0.085 * run + Math.sin(p.t * 0.3) * 0.008;
    body!.rotation.set(0.16 * run, step * 0.16 * run, step * 0.07 * run);
    const sq = (hop - 0.5) * 0.12 * run;
    body!.scale.set(1 - sq * 0.6, 1 + sq, 1 - sq * 0.6);
    legL!.rotation.x = step * 0.95 * run; legR!.rotation.x = -step * 0.95 * run;
    legL!.position.y = 5 * S + Math.max(0, Math.cos(p.t)) * 0.06 * run; legR!.position.y = 5 * S + Math.max(0, -Math.cos(p.t)) * 0.06 * run;
    // Heads turn part of the way to the camera, so there is always a face to read.
    const off45 = Math.atan2(Math.sin(Math.PI / 4 - turn), Math.cos(Math.PI / 4 - turn)), look = Math.sign(off45) * Math.min(0.85, Math.abs(off45) * 0.6) * (Math.abs(off45) > 2.6 ? 0.3 : 1);
    head!.rotation.set(-0.3 - 0.08 * run, look - step * 0.08 * run, -step * 0.06 * run);
    armL!.rotation.set(-step * 0.8 * run, 0, 0.14); armR!.rotation.set(-0.75 + step * 0.25 * run, 0, -0.16);
    held?.rotation.set(0.3 - step * 0.12 * run, 0, 0.12);
    if (p.draw !== undefined) {
      // Left arm out with the bow, right hand to the cheek.
      const d = p.draw;
      body!.rotation.set(0, -0.7, 0); head!.rotation.set(-0.12, 0.7, 0);
      armL!.rotation.set(-1.5, 0.75, 0); armR!.rotation.set(-1.45, 0.75 - d * 0.55, 0); armR!.position.z = (1 - d) * 3 * S - d * 2 * S;
      off?.rotation.set(0, 0, 0);
    } else if (off) armL!.rotation.set(-0.7, 0, 0.1);
    if (p.fall !== undefined) {
      this.root.rotation.order = 'YXZ';
      this.root.rotation.x = -p.fall * 5.2;
      armL!.rotation.z = 1.9; armR!.rotation.z = -1.9; legL!.rotation.x = 0.7; legR!.rotation.x = -0.6;
    }
    this.root.updateMatrixWorld(true);
    for (const [o, m] of this.meshes) m.setMatrixAt(this.n, o.matrixWorld);
    this.flash.array[this.n] = flash;
    this.n++;
  }
  end() {
    for (const [, m] of this.meshes) { m.count = this.n; m.visible = this.n > 0; m.instanceMatrix.needsUpdate = true; }
    this.flash.needsUpdate = true;
  }
}
