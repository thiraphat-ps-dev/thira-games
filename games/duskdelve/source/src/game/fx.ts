import * as THREE from 'three';

const MAX_BITS = 700;
const MAX_SHOTS = 420;

interface Bit {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  size: number; life: number; max: number; gravity: number;
}

const m4 = new THREE.Matrix4();
const v3 = new THREE.Vector3();
const s3 = new THREE.Vector3();
const q4 = new THREE.Quaternion();
const col = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);

function pool(g: THREE.BufferGeometry, n: number, shadow = false): THREE.InstancedMesh {
  const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), n);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.setColorAt(0, col.set(1, 1, 1));
  m.instanceColor!.setUsage(THREE.DynamicDrawUsage);
  m.frustumCulled = false;
  m.castShadow = shadow;
  m.count = 0;
  return m;
}

export interface ShotView {
  x: number; y: number; z: number; vx: number; vz: number;
  size: number; color: number; bolt: boolean;
  /** Drawn as its own model instead of a glow. */
  mesh?: THREE.Object3D;
}

interface Mark {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  t: number;
  life: number;
  update: (k: number, m: Mark['mesh']) => void;
  done?: () => void;
}

/** Particles, projectiles, ground marks, slashes and flash lights. */
export class Fx {
  readonly group = new THREE.Group();
  private bits: Bit[] = [];
  private bitColors: number[] = [];
  private bitMesh = pool(new THREE.BoxGeometry(1, 1, 1), MAX_BITS);
  private orbMesh = pool(new THREE.IcosahedronGeometry(1, 1), MAX_SHOTS);
  private boltMesh = pool(new THREE.BoxGeometry(0.55, 0.55, 2.6), MAX_SHOTS);
  private marks: Mark[] = [];
  private lights: { light: THREE.PointLight; t: number; life: number; power: number }[] = [];
  private disc = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
  private ring = new THREE.RingGeometry(0.88, 1, 44).rotateX(-Math.PI / 2);
  private strip = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);

  constructor() {
    this.group.add(this.bitMesh, this.orbMesh, this.boltMesh);
    // The number of lights never changes, so no shader has to recompile mid-fight.
    for (let i = 0; i < 3; i++) {
      const light = new THREE.PointLight(0xffffff, 0, 8, 1.6);
      this.group.add(light);
      this.lights.push({ light, t: 1, life: 1, power: 0 });
    }
  }

  burst(x: number, y: number, z: number, color: number, n: number, speed = 4, size = 0.12, gravity = 9, boost = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283;
      const s = speed * (0.35 + Math.random() * 0.65);
      const life = 0.3 + Math.random() * 0.4;
      this.bit({ x, y, z, vx: Math.cos(a) * s, vy: Math.random() * speed * 0.8, vz: Math.sin(a) * s, size: size * (0.6 + Math.random() * 0.7), life, max: life, gravity }, color, boost);
    }
  }
  bit(b: Bit, color: number, boost = 1) {
    if (this.bits.length >= MAX_BITS) return;
    col.setHex(color).multiplyScalar(boost);
    this.bits.push(b);
    this.bitColors.push(col.r, col.g, col.b);
  }
  light(x: number, y: number, z: number, color: number, power: number, life = 0.25) {
    const slot = this.lights.reduce((a, b) => (a.t / a.life > b.t / b.life ? a : b));
    slot.light.position.set(x, y, z);
    slot.light.color.setHex(color);
    slot.power = power;
    slot.life = life;
    slot.t = 0;
  }

  private mark(g: THREE.BufferGeometry, color: number, life: number, additive: boolean, update: Mark['update'], done?: () => void): Mark['mesh'] {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const mesh = new THREE.Mesh(g, mat);
    mesh.renderOrder = 2;
    this.group.add(mesh);
    const mk: Mark = { mesh, t: 0, life, update, done };
    update(0, mesh);
    this.marks.push(mk);
    return mesh;
  }
  /** A quick expanding ring. */
  wave(x: number, z: number, r: number, color: number, life = 0.35) {
    this.mark(this.ring, color, life, true, (k, m) => {
      m.position.set(x, 0.07, z);
      m.scale.setScalar(Math.max(0.01, r * (1 - (1 - k) ** 3)));
      m.material.opacity = (1 - k) * 0.95;
    });
  }
  /** Danger zone: fills up, then `done` fires. */
  warn(x: number, z: number, r: number, color: number, life: number, done?: () => void) {
    this.mark(this.ring, color, life, false, (k, m) => {
      m.position.set(x, 0.05, z);
      m.scale.setScalar(r);
      m.material.opacity = 0.55 + 0.35 * Math.sin(k * 26);
    });
    this.mark(this.disc, color, life, false, (k, m) => {
      m.position.set(x, 0.04, z);
      m.scale.setScalar(Math.max(0.01, r * k));
      m.material.opacity = 0.34;
    }, done);
  }
  lane(x: number, z: number, angle: number, len: number, width: number, color: number, life: number) {
    this.mark(this.strip, color, life, false, (k, m) => {
      m.position.set(x, 0.05, z);
      m.rotation.y = angle;
      m.scale.set(width, 1, len * Math.min(1, k * 2.5));
      m.material.opacity = 0.2 + 0.25 * k;
    });
  }
  slash(x: number, z: number, angle: number, r: number, arc: number, color: number, flip: boolean, life = 0.17) {
    const g = new THREE.RingGeometry(r * 0.52, r, 26, 1, -arc / 2 + Math.PI / 2, arc).rotateX(Math.PI / 2);
    const mesh = this.mark(g, color, life, true, (k, m) => {
      m.position.set(x, 0.75, z);
      m.rotation.y = angle + (flip ? -1 : 1) * (0.7 - k * 1.1);
      m.scale.setScalar(0.85 + k * 0.2);
      m.material.opacity = (1 - k * k) * 0.8;
    }, () => g.dispose());
    mesh.renderOrder = 3;
  }
  zap(points: { x: number; z: number }[], color: number) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      this.mark(this.strip, color, 0.18, true, (k, m) => {
        m.position.set(a.x, 0.7, a.z);
        m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
        m.scale.set(0.16 * (1 - k), 1, len);
        m.material.opacity = 1 - k;
      });
    }
  }

  drawShots(shots: readonly ShotView[]) {
    let orbs = 0;
    let bolts = 0;
    for (const s of shots) {
      if (s.mesh) continue;
      const mesh = s.bolt ? this.boltMesh : this.orbMesh;
      const i = s.bolt ? bolts : orbs;
      if (i >= MAX_SHOTS) continue;
      q4.setFromAxisAngle(UP, s.bolt ? Math.atan2(s.vx, s.vz) : 0);
      mesh.setMatrixAt(i, m4.compose(v3.set(s.x, s.y, s.z), q4, s3.setScalar(s.size)));
      mesh.setColorAt(i, col.setHex(s.color).multiplyScalar(1.5));
      if (s.bolt) bolts++;
      else orbs++;
    }
    for (const [m, n] of [[this.orbMesh, orbs], [this.boltMesh, bolts]] as const) {
      m.count = n;
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor!.needsUpdate = true;
    }
  }

  update(dt: number) {
    let n = 0;
    q4.identity();
    for (let i = 0; i < this.bits.length; i++) {
      const b = this.bits[i];
      b.life -= dt;
      if (b.life <= 0) continue;
      b.vy -= b.gravity * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      if (b.y < 0.05 && b.gravity > 0) {
        b.y = 0.05;
        b.vy *= -0.35;
        b.vx *= 0.7;
        b.vz *= 0.7;
      }
      const size = b.size * Math.min(1, (b.life / b.max) * 2);
      this.bits[n] = b;
      const c = this.bitColors;
      c[n * 3] = c[i * 3];
      c[n * 3 + 1] = c[i * 3 + 1];
      c[n * 3 + 2] = c[i * 3 + 2];
      this.bitMesh.setMatrixAt(n, m4.compose(v3.set(b.x, b.y, b.z), q4, s3.setScalar(size)));
      this.bitMesh.setColorAt(n, col.setRGB(c[n * 3], c[n * 3 + 1], c[n * 3 + 2]));
      n++;
    }
    this.bits.length = n;
    this.bitColors.length = n * 3;
    this.bitMesh.count = n;
    this.bitMesh.instanceMatrix.needsUpdate = true;
    this.bitMesh.instanceColor!.needsUpdate = true;

    // A finished mark may add new ones, so walk a copy.
    const live = this.marks;
    this.marks = [];
    for (const m of live) {
      m.t += dt;
      if (m.t < m.life) {
        m.update(m.t / m.life, m.mesh);
        this.marks.push(m);
      } else {
        m.mesh.removeFromParent();
        m.mesh.material.dispose();
        m.done?.();
      }
    }
    for (const l of this.lights) {
      l.t += dt;
      l.light.intensity = Math.max(0, 1 - l.t / l.life) * l.power;
    }
  }

  clear() {
    for (const m of this.marks) {
      m.mesh.removeFromParent();
      m.mesh.material.dispose();
    }
    this.marks = [];
    this.bits.length = 0;
    this.bitColors.length = 0;
    this.drawShots([]);
  }
}
