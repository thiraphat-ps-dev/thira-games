import * as THREE from 'three';
import { inkMaterial } from './ink';
import { Grid, S } from './vox';

// People and beasts are a few carved parts each. Everybody of one kind is drawn
// together: one skeleton is posed for each in turn and its parts are copied out.

export type PartName = 'body' | 'head' | 'armL' | 'armR' | 'legL' | 'legR' | 'held' | 'off';
export interface PartDef { on?: PartName; at: [number, number, number]; carve: Grid }
export type Gait = 'walk' | 'bat' | 'crab' | 'heavy' | 'drake' | 'engine';
export interface Kind { parts: Partial<Record<PartName, PartDef>>; gait?: Gait }

export interface Pose {
  t: number; run?: number;
  /** 0..1 of a drawn bow. */
  draw?: number;
  fall?: number;
  /** 0..1 through a blow, a cast or a shot; -1 for none. */
  act?: number;
  /** Flying, 0..1, for those that can. */
  air?: number;
  /** Shell shut, 0..1. */
  shut?: number;
}
const ORDER: PartName[] = ['body', 'legL', 'legR', 'head', 'armL', 'armR', 'held', 'off'];

export class Crowd {
  readonly root = new THREE.Group();
  readonly bones: Partial<Record<PartName, THREE.Object3D>> = {};
  private rest: Partial<Record<PartName, THREE.Vector3>> = {};
  private list: [THREE.Object3D, THREE.InstancedMesh][] = [];
  private flash: THREE.InstancedBufferAttribute;
  private gait: Gait;
  n = 0;
  constructor(scene: THREE.Object3D, kind: Kind, readonly cap: number) {
    const mat = inkMaterial({ toon: true, flash: true });
    this.gait = kind.gait ?? 'walk';
    this.root.rotation.order = 'YXZ';
    this.flash = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1).setUsage(THREE.DynamicDrawUsage);
    for (const name of ORDER) {
      const d = kind.parts[name];
      if (!d) continue;
      const o = (this.bones[name] = new THREE.Object3D());
      o.position.set(d.at[0] * S, d.at[1] * S, d.at[2] * S);
      this.rest[name] = o.position.clone();
      (d.on ? this.bones[d.on]! : this.root).add(o);
      const m = new THREE.InstancedMesh(d.carve.mesh().setAttribute('flash', this.flash), mat, cap);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.receiveShadow = true; m.frustumCulled = false; m.visible = false;
      scene.add(m);
      this.list.push([o, m]);
    }
  }
  begin() { this.n = 0; }
  /** Pose the skeleton for one of them and copy it out. `flash` whitens, below zero it frosts over. */
  put(x: number, y: number, z: number, turn: number, size: number, p: Pose, flash = 0) {
    if (this.n >= this.cap) return;
    const { root, bones: b, rest } = this, run = p.run ?? 0, act = p.act ?? -1, step = Math.sin(p.t), hop = Math.abs(Math.cos(p.t));
    root.position.set(x, y, z); root.rotation.set(0, turn, 0); root.scale.setScalar(size);
    for (const k of ORDER) { const o = b[k]; if (o) { o.position.copy(rest[k]!); o.rotation.set(0, 0, 0); o.scale.setScalar(1); } }
    const { body, head, armL, armR, legL, legR, held, off } = b, breathe = Math.sin(p.t * 0.3);
    // Heads turn part of the way to the camera, so there is always a face to read.
    const away = Math.atan2(Math.sin(Math.PI / 4 - turn), Math.cos(Math.PI / 4 - turn)), look = Math.sign(away) * Math.min(0.85, Math.abs(away) * 0.6) * (Math.abs(away) > 2.6 ? 0.3 : 1);
    const blow = act >= 0 ? (act < 0.35 ? -act / 0.35 : -1 + ((act - 0.35) / 0.65) * 2.4) : 0;
    switch (this.gait) {
      case 'engine':
        if (act >= 0) { const k = act < 0.12 ? act / 0.12 : 1 - (act - 0.12) / 0.88; body!.position.z -= k * 0.3; body!.rotation.x = -k * 0.14; }
        break;
      case 'bat': {
        const flap = Math.sin(p.t * 1.6);
        body!.position.y += Math.sin(p.t * 0.8 + 1) * 0.1 - flap * 0.05; body!.rotation.x = 0.14 + flap * 0.05;
        armL!.rotation.z = flap * 0.85 + 0.1; armR!.rotation.z = -flap * 0.85 - 0.1;
        head?.rotation.set(-0.25, look * 0.6, 0);
        break;
      }
      case 'crab': {
        const s = p.shut ?? 0, w = p.t * 0.8;
        body!.position.y += (Math.abs(Math.sin(w)) * 0.09 * run - s * 0.28); body!.rotation.z = Math.sin(w) * 0.05 * run;
        legL!.rotation.set(Math.sin(w) * 0.2 * run, Math.cos(w) * 0.16 * run, -s * 0.3); legR!.rotation.set(-Math.sin(w) * 0.2 * run, Math.cos(w) * 0.16 * run, s * 0.3);
        armL!.rotation.set(-0.2 + breathe * 0.1 + (act >= 0 ? Math.sin(act * 9) * 0.5 : 0), -s * 0.7, s * 0.2); armR!.rotation.set(-0.2 - breathe * 0.1 - (act >= 0 ? Math.sin(act * 9) * 0.5 : 0), s * 0.7, -s * 0.2);
        if (head) { head.position.y -= s * 0.5; head.rotation.set(-0.1, look * 0.5, 0); }
        break;
      }
      case 'drake': {
        const a = p.air ?? 0, flap = Math.sin(p.t * 0.9), w = p.t * 0.55;
        body!.position.y += Math.abs(Math.sin(w)) * 0.06 * run * (1 - a) + a * flap * -0.12; body!.rotation.x = -0.05 + a * 0.12 + (act >= 0 ? Math.sin(act * Math.PI) * 0.18 : 0);
        armL!.rotation.set(0, a ? 0 : -0.5, (1 - a) * (1.05 + breathe * 0.05) + a * (flap * 0.75 + 0.15)); armR!.rotation.set(0, a ? 0 : 0.5, -((1 - a) * (1.05 + breathe * 0.05) + a * (flap * 0.75 + 0.15)));
        legL!.rotation.x = Math.sin(w) * 0.5 * run * (1 - a) + a * 0.9; legR!.rotation.x = -Math.sin(w) * 0.5 * run * (1 - a) + a * 0.9;
        head!.rotation.set(-0.1 + breathe * 0.05 + (act >= 0 ? -0.35 + act * 0.9 : 0), look * 0.55, 0);
        break;
      }
      default: {
        const heavy = this.gait === 'heavy', big = heavy ? 0.6 : 1;
        body!.position.y += hop * 0.085 * run * (heavy ? 1.6 : 1) + breathe * 0.008;
        body!.rotation.set(0.16 * run * big, step * 0.16 * run, step * 0.07 * run);
        const sq = (hop - 0.5) * 0.12 * run * big;
        body!.scale.set(1 - sq * 0.6, 1 + sq, 1 - sq * 0.6);
        if (legL && legR) {
          legL.rotation.x = step * 0.95 * run * big; legR.rotation.x = -legL.rotation.x;
          legL.position.y += Math.max(0, Math.cos(p.t)) * 0.06 * run; legR.position.y += Math.max(0, -Math.cos(p.t)) * 0.06 * run;
        }
        head?.rotation.set(-0.3 - 0.08 * run, look - step * 0.08 * run, -step * 0.06 * run);
        armL?.rotation.set(off ? -0.75 : -step * 0.8 * run, off ? 0.25 : 0, 0.14);
        armR?.rotation.set((held ? -0.75 : 0) + step * (held ? 0.25 : 0.8) * run, 0, -0.16);
        held?.rotation.set(0.3 - step * 0.12 * run, 0, 0.12);
        off?.rotation.set(0.75, -0.25, 0);
        if (act >= 0) { armR?.rotation.set(-1.1 + blow * 1.0, 0, -0.1); held?.rotation.set(0.9 + Math.max(0, blow) * 0.5, 0, 0); body!.rotation.set(Math.max(0, blow) * 0.18, -blow * 0.28, 0); if (heavy && armL) armL.rotation.set(-1.1 + blow, 0, 0.1); }
      }
    }
    if (p.draw !== undefined) {
      // Left arm out with the bow, right hand to the cheek.
      const d = p.draw;
      body!.rotation.set(0, -0.7, 0); head!.rotation.set(-0.12, 0.7, 0);
      armL!.rotation.set(-1.5, 0.75, 0); armR!.rotation.set(-1.45, 0.75 - d * 0.55, 0); armR!.position.z += (1 - d) * 3 * S - d * 2 * S;
      off?.rotation.set(0, 0, 0);
    }
    if (p.fall !== undefined) { root.rotation.x = -p.fall * 5.2; if (armL) armL.rotation.z = 1.9; if (armR) armR.rotation.z = -1.9; if (legL && legR) { legL.rotation.x = 0.7; legR.rotation.x = -0.6; } }
    root.updateMatrixWorld(true);
    for (const [o, m] of this.list) m.setMatrixAt(this.n, o.matrixWorld);
    this.flash.array[this.n] = flash;
    this.n++;
  }
  /** The last one posed, part by part. */
  snap(): [THREE.BufferGeometry, THREE.Matrix4][] { return this.list.map(([o, m]) => [m.geometry, o.matrixWorld.clone()]); }
  end() {
    for (const [, m] of this.list) { m.count = this.n; m.visible = this.n > 0; if (this.n) m.instanceMatrix.needsUpdate = true; }
    if (this.n) this.flash.needsUpdate = true;
  }
}
