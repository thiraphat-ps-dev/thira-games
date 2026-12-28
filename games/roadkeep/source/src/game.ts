import * as THREE from 'three';
import { archery, arrow, coin, POLES, STANDS } from './art/towers';
import { archer, Crowd, goblin } from './art/folk';
import { inkMaterial, shared } from './engine/ink';
import { clamp, ease } from './engine/noise';
import { PixelRenderer } from './engine/pixel-renderer';
import { S } from './engine/vox';
import { play } from './sound';
import { along, CASTLE, HALF_U, HALF_V, heightAt, LENGTH, PLOTS, uv, type Spot } from './world/map';
import { Country } from './world/scene';

// ------------------------------------------------------------------- numbers

export const LEVELS = [
  { cost: 70, harm: 10, every: 0.9, reach: 3.9 },
  { cost: 80, harm: 18, every: 0.8, reach: 4.4 },
  { cost: 140, harm: 24, every: 0.72, reach: 5 },
];
const WAVES = [
  { n: 6, gap: 1.3, hp: 30 }, { n: 9, gap: 1.1, hp: 32 }, { n: 12, gap: 0.95, hp: 38 }, { n: 16, gap: 0.8, hp: 46 },
  { n: 20, gap: 0.72, hp: 56 }, { n: 26, gap: 0.6, hp: 68 }, { n: 32, gap: 0.5, hp: 88 }, { n: 44, gap: 0.4, hp: 114 },
];
const HEARTS = 10, PURSE = 150, REST = 16, PAY = 9, PACE = 1.3;

interface Foe { s: number; side: number; hp: number; max: number; pace: number; t: number; flash: number; torch: boolean; size: number; at: Spot; due: number }
interface Body { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; turn: number; torch: boolean; size: number }
interface Tower { plot: number; level: number; mesh: THREE.Mesh; flag: THREE.Mesh; age: number; wait: number[]; draw: number[]; turn: number[]; spent: number; who: number }
interface Shaft { x: number; y: number; z: number; foe: Foe; t: number; len: number; harm: number; tx: number; ty: number; tz: number; stuck: number }
interface Coin { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number }

export type Phase = 'title' | 'play' | 'won' | 'lost';
const MOTES = 1600;

export class Game {
  readonly view: PixelRenderer;
  readonly scene = new THREE.Scene();
  readonly land: Country;
  phase: Phase = 'title';
  gold = PURSE; hearts = HEARTS; wave = 0; kills = 0;
  readonly waves = WAVES.length;
  /** Seconds until the next wave comes by itself; -1 while waiting to be called. */
  rest = -1;
  speed = 1; paused = false;
  chosen = -1;
  towers: (Tower | null)[] = PLOTS.map(() => null);
  foes: Foe[] = [];
  changed = () => {};
  told = (_what: 'wave' | 'leak' | 'won' | 'lost' | 'early', _n = 0) => {};
  private queue: { due: number; hp: number }[] = [];
  private fallen: Body[] = [];
  private shafts: Shaft[] = [];
  private coins: Coin[] = [];
  private folk: { club: Crowd; torch: Crowd; bow: Crowd };
  private shaftMesh: THREE.InstancedMesh;
  private coinMesh: THREE.InstancedMesh;
  private stones = inkMaterial();
  private shapes = [0, 1, 2].map(archery);
  private sun = new THREE.DirectionalLight(0xffedc8, 3.3);
  private o = new THREE.Object3D();
  private jolt = 0; private gateShake = 0;
  // Specks of dust, light and splinters.
  private mAt = new Float32Array(MOTES * 3); private mInk = new Float32Array(MOTES * 4); private mSize = new Float32Array(MOTES);
  private mV = new Float32Array(MOTES * 3); private mLife = new Float32Array(MOTES * 2); private mFall = new Float32Array(MOTES); private mNext = 0;
  private motes: THREE.Points;
  private px = { value: 30 };
  private spots: THREE.InstancedMesh; private stale = 1;
  private bars: THREE.InstancedMesh; private barAt: THREE.InstancedBufferAttribute;
  // The camera: where it is and where it wants to be, in screen-turned u and v.
  cam = { u: 9, v: 1.6, zoom: 1.75 }; want = { u: 9, v: 1.6, zoom: 1.75 };
  private butter = Array.from({ length: 9 }, (_, i) => ({ p: Math.random() * 99, u: -14 + i * 3.4, v: Math.random() * 14 - 7, c: [0xffffff, 0xffd84a, 0x8ac8ff][i % 3] }));

  constructor(canvas: HTMLCanvasElement, small: boolean) {
    this.view = new PixelRenderer(canvas);
    const { scene, sun } = this;
    scene.background = new THREE.Color(0x4f9a42);
    scene.add(new THREE.HemisphereLight(0xbcd4ff, 0x8f8a62, 1.5), sun, sun.target);
    sun.position.set(-9, 25, 19);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
    Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 21, bottom: -21, near: 1, far: 70 });
    sun.shadow.normalBias = 0.04; sun.shadow.bias = -0.0006;
    // The sun stands still: its shadows are only drawn again when a tower changes.
    sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true;
    this.land = new Country(scene);
    this.folk = { club: new Crowd(scene, goblin(), 160), torch: new Crowd(scene, goblin(true), 80), bow: new Crowd(scene, archer(), 24) };
    const many = (g: THREE.BufferGeometry, n: number) => { const m = new THREE.InstancedMesh(g, inkMaterial(), n); m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
    this.shaftMesh = many(arrow(), 120);
    this.coinMesh = many(coin(), 60);

    const g = new THREE.BufferGeometry();
    for (const [k, a, n] of [['position', this.mAt, 3], ['tint', this.mInk, 4], ['size', this.mSize, 1]] as const) g.setAttribute(k, new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage));
    this.motes = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { px: this.px }, transparent: true, depthWrite: false,
      vertexShader: 'attribute vec4 tint; attribute float size; uniform float px; varying vec4 v; void main() { v = tint; gl_PointSize = max(1., floor(size * px + .5)); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); if (tint.a <= 0.) gl_Position = vec4(9.); }',
      fragmentShader: 'varying vec4 v; void main() { gl_FragColor = v; }',
    }));
    this.motes.frustumCulled = false; this.motes.renderOrder = 6;
    // Health, as little pixel bars facing the camera.
    const bar = new THREE.PlaneGeometry(1, 1);
    this.barAt = new THREE.InstancedBufferAttribute(new Float32Array(200 * 4), 4).setUsage(THREE.DynamicDrawUsage);
    bar.setAttribute('at', this.barAt);
    this.bars = new THREE.InstancedMesh(bar, new THREE.ShaderMaterial({
      uniforms: { r: { value: this.view.right }, u: { value: this.view.up } }, depthTest: false, transparent: true,
      vertexShader: 'attribute vec4 at; uniform vec3 r, u; varying vec2 q; varying float f; void main() { q = uv; f = at.w; gl_Position = projectionMatrix * viewMatrix * vec4(at.xyz + r * position.x * .8 + u * position.y * .17, 1.); }',
      fragmentShader: 'varying vec2 q; varying float f; void main() { vec2 e = min(q, 1. - q) * vec2(.8, .17); vec3 c = min(e.x, e.y) < .036 ? vec3(.02, .01, .03) : q.x < f ? mix(vec3(.95, .12, .06), vec3(.32, .85, .12), smoothstep(.25, .7, f)) * (q.y > .5 ? 1.25 : .9) : vec3(.10, .05, .09); gl_FragColor = vec4(c, 1.); }',
    }), 200);
    this.bars.frustumCulled = false; this.bars.renderOrder = 8;
    // Whoever moves drops a small round shadow instead.
    this.spots = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -60,
      vertexShader: 'varying vec2 q; void main() { q = uv; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 q; void main() { vec2 p = (floor(q * 16.) + .5) / 8. - 1.; float r = length(p); if (r > 1.) discard; gl_FragColor = vec4(.05, .04, .16, r > .8 ? .28 : .46); }',
    }), 260);
    this.spots.frustumCulled = false; this.spots.renderOrder = 4;
    scene.add(this.motes, this.bars, this.spots);
    this.resize();
  }

  resize() { this.view.resize(); this.view.setZoom(this.cam.zoom); }
  /** Give up some sharpness on slow machines. */
  ease() {
    if (this.view.thrift > 2) return;
    this.view.thrift++;
    const s = this.sun.shadow;
    s.mapSize.setScalar(this.view.thrift > 1 ? 1024 : 2048); s.map?.dispose(); s.map = null; s.needsUpdate = true;
    this.resize();
  }

  // --------------------------------------------------------------- orders

  start() {
    for (let i = 0; i < PLOTS.length; i++) this.clear(i);
    Object.assign(this, { phase: 'play', gold: PURSE, hearts: HEARTS, wave: 0, kills: 0, rest: -1, chosen: -1, foes: [], queue: [], fallen: [], shafts: [], coins: [], paused: false });
    this.want = { u: 0, v: 1.3, zoom: 1 }; this.stale = 1;
    this.changed();
  }
  call() {
    if (this.phase !== 'play' || this.wave >= WAVES.length) return;
    if (this.rest > 0 && this.wave > 0) { const extra = Math.ceil(this.rest); this.gold += extra; this.told('early', extra); }
    const w = WAVES[this.wave++];
    let due = this.queue.reduce((m, q) => Math.max(m, q.due), 0);
    for (let i = 0; i < w.n; i++) this.queue.push({ due: (due += i ? w.gap * (0.7 + Math.random() * 0.6) : 0.1), hp: w.hp });
    this.rest = this.wave < WAVES.length ? REST + w.n * w.gap : -1;
    play.horn();
    this.told('wave', this.wave);
    this.changed();
  }
  build(plot: number) {
    const cost = LEVELS[0].cost;
    if (this.towers[plot] || this.gold < cost) return void play.no();
    this.gold -= cost;
    const p = PLOTS[plot], y = heightAt(p.x, p.z), mesh = new THREE.Mesh(this.shapes[0], this.stones);
    mesh.position.set(p.x, y, p.z); mesh.castShadow = mesh.receiveShadow = true;
    this.scene.add(mesh);
    this.land.plots[plot].visible = false;
    this.towers[plot] = { plot, level: 0, mesh, flag: this.land.flag(p.x, y, p.z, 0.8), age: 0, wait: [0.5, 0.8], draw: [0, 0], turn: [0.8, 0.8], spent: cost, who: 0 };
    this.raise(plot);
  }
  upgrade(plot: number) {
    const t = this.towers[plot], next = t && LEVELS[t.level + 1];
    if (!t || !next || this.gold < next.cost) return void play.no();
    this.gold -= next.cost; t.spent += next.cost; t.level++; t.age = 0;
    t.mesh.geometry = this.shapes[t.level];
    this.raise(plot);
  }
  private raise(plot: number) {
    const p = PLOTS[plot], y = heightAt(p.x, p.z), t = this.towers[plot]!;
    const [a, b, c] = POLES[t.level];
    t.flag.position.set(p.x + a * S, y + b * S, p.z + c * S);
    for (let i = 0; i < 46; i++) { const a = Math.random() * 6.3, r = 0.7 + Math.random() * 0.4; this.mote(p.x + Math.cos(a) * r, y + 0.1, p.z + Math.sin(a) * r, Math.cos(a) * 1.4, 0.5 + Math.random() * 1.4, Math.sin(a) * 1.4, i % 3 ? 0xeadcc0 : 0xb89468, 0.1 + Math.random() * 0.12, 0.5 + Math.random() * 0.5, 1.4); }
    play.build();
    this.chosen = -1;
    this.changed();
  }
  worth(plot: number) { return Math.floor((this.towers[plot]?.spent ?? 0) * 0.7); }
  sell(plot: number) {
    if (!this.towers[plot]) return;
    this.gold += this.worth(plot);
    const p = PLOTS[plot];
    for (let i = 0; i < 40; i++) this.mote(p.x + (Math.random() - 0.5) * 1.3, heightAt(p.x, p.z) + Math.random() * 1.8, p.z + (Math.random() - 0.5) * 1.3, 0, 0.6, 0, i % 2 ? 0xeadcc0 : 0x98643c, 0.14, 0.7, 2);
    this.clear(plot);
    this.stale = 1;
    play.sell();
    this.chosen = -1;
    this.changed();
  }
  private clear(plot: number) {
    const t = this.towers[plot];
    if (!t) return;
    t.mesh.removeFromParent(); t.flag.removeFromParent();
    this.towers[plot] = null;
    this.land.plots[plot].visible = true;
  }
  /** Which plot is under the finger, if any. */
  plotAt(px: number, py: number) {
    let best = -1, near = 1e9;
    PLOTS.forEach((p, i) => {
      const y = heightAt(p.x, p.z), t = this.towers[i], h = t ? [1.7, 2.4, 3.4][t.level] : 0.2, k = this.view.cssPerUnit;
      const a = this.view.toScreen(p.x, y, p.z), b = this.view.toScreen(p.x, y + h, p.z), cy = clamp(py, b.y, a.y), d = Math.hypot(px - a.x, (py - cy) * 1.15);
      if (d < Math.max(24, k * 1.05) && d < near) { near = d; best = i; }
    });
    return best;
  }

  // --------------------------------------------------------------- the world turning

  private mote(x: number, y: number, z: number, vx: number, vy: number, vz: number, ink: number, size: number, life: number, fall: number, alpha = 1) {
    const i = this.mNext; this.mNext = (i + 1) % MOTES;
    this.mAt.set([x, y, z], i * 3); this.mV.set([vx, vy, vz], i * 3);
    const c = tint.setHex(ink); this.mInk.set([c.r, c.g, c.b, alpha], i * 4);
    this.mSize[i] = size; this.mLife[i * 2] = this.mLife[i * 2 + 1] = life; this.mFall[i] = fall;
  }
  private struck(f: Foe, harm: number, vx: number, vz: number) {
    if (f.hp <= 0) return;
    f.hp -= harm; f.flash = 1;
    const { x, y, z } = f.at;
    for (let i = 0; i < 6; i++) this.mote(x, y + 0.7, z, vx * 1.6 + (Math.random() - 0.5) * 2, 1 + Math.random() * 1.6, vz * 1.6 + (Math.random() - 0.5) * 2, i % 2 ? 0xfff0c0 : 0xd8402f, 0.07, 0.4, 7);
    play.hit();
    if (f.hp > 0) return;
    this.kills++; this.gold += PAY;
    this.fallen.push({ x, y, z, vx: vx * 1.5, vy: 3.4, vz: vz * 1.5, t: 0, turn: Math.atan2(-vx, -vz), torch: f.torch, size: f.size });
    for (let i = 0; i < 2; i++) this.coins.push({ x, y: y + 0.8, z, vx: (Math.random() - 0.5) * 1.6, vy: 3.6 + Math.random(), vz: (Math.random() - 0.5) * 1.6, t: -i * 0.06 });
    play.fall(); play.coin();
    this.changed();
  }
  private poof(x: number, y: number, z: number, n: number) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3; this.mote(x, y + 0.15, z, Math.cos(a) * 1.1, 0.4 + Math.random(), Math.sin(a) * 1.1, i % 3 ? 0xf4ead8 : 0xc99ad8, 0.1 + Math.random() * 0.1, 0.55, 1); } }

  /** Rules only; nothing is drawn. */
  step(dt: number) {
    if (this.phase !== 'play') return;
    if (this.rest > 0 && (this.rest -= dt) <= 0) { this.rest = 0; this.call(); }
    for (const q of this.queue) q.due -= dt;
    while (this.queue.length && this.queue[0].due <= 0) {
      const { hp } = this.queue.shift()!, size = 0.92 + Math.random() * 0.16;
      this.foes.push({ s: 2.2, side: (Math.random() - 0.5) * 0.95, hp, max: hp, pace: PACE * (0.92 + Math.random() * 0.16), t: Math.random() * 6, flash: 0, torch: Math.random() < 0.3, size, at: along(2.2), due: 0 });
    }
    for (const f of this.foes) {
      f.s += f.pace * dt; f.t += dt * f.pace * 8; f.flash = Math.max(0, f.flash - dt * 7);
      // They squeeze together to fit through the gate.
      along(f.s, f.side * clamp((LENGTH - f.s) / 2.5, 0.35, 1), f.at);
      if (f.s >= LENGTH - 0.1) {
        f.hp = -1; f.s = 1e9; this.hearts--; this.gateShake = 0.45; this.jolt = 0.14;
        play.gate(); this.told('leak'); this.changed();
        if (this.hearts <= 0) { this.phase = 'lost'; play.lose(); this.told('lost'); }
      }
    }
    for (const t of this.towers) {
      if (!t) continue;
      t.age += dt;
      if (t.age < 0.55) continue;
      const L = LEVELS[t.level], p = PLOTS[t.plot], y = heightAt(p.x, p.z);
      STANDS[t.level].forEach(([a, h, b], i) => {
        t.wait[i] -= dt;
        let aim: Foe | null = null;
        for (const f of this.foes) if (f.hp - f.due > 0 && Math.hypot(f.at.x - p.x, f.at.z - p.z) < L.reach && (!aim || f.s > aim.s)) aim = f;
        const ready = t.wait[i] < 0.42;
        t.draw[i] += ((aim && ready ? 1 : 0) - t.draw[i]) * Math.min(1, dt * 14);
        if (!aim) { t.wait[i] = Math.max(t.wait[i], 0.12); return; }
        const x0 = p.x + a * S, y0 = y + h * S + 0.72, z0 = p.z + b * S, want = Math.atan2(aim.at.x - x0, aim.at.z - z0);
        t.turn[i] += Math.atan2(Math.sin(want - t.turn[i]), Math.cos(want - t.turn[i])) * Math.min(1, dt * 12);
        if (t.wait[i] > 0) return;
        t.wait[i] = L.every * (0.95 + Math.random() * 0.1); t.draw[i] = 0;
        aim.due += L.harm;
        const d = Math.hypot(aim.at.x - x0, aim.at.z - z0);
        this.shafts.push({ x: x0, y: y0, z: z0, foe: aim, t: 0, len: 0.16 + d * 0.075, harm: L.harm, tx: aim.at.x, ty: aim.at.y + 0.6, tz: aim.at.z, stuck: 0 });
        play.bow();
      });
    }
    for (const a of this.shafts) {
      if (a.stuck) { a.stuck += dt; continue; }
      a.t += dt / a.len;
      const alive = a.foe.hp > 0;
      if (alive) { a.tx = a.foe.at.x; a.ty = a.foe.at.y + 0.6; a.tz = a.foe.at.z; }
      if (a.t < 1) continue;
      a.t = 1;
      a.foe.due -= a.harm;
      if (alive) { const l = Math.hypot(a.tx - a.x, a.tz - a.z) || 1; this.struck(a.foe, a.harm, (a.tx - a.x) / l, (a.tz - a.z) / l); a.stuck = 99; }
      else { a.stuck = 0.01; a.ty -= 0.5; }
    }
    this.shafts = this.shafts.filter((a) => a.stuck < 3);
    this.foes = this.foes.filter((f) => f.hp > 0);
    if (this.wave === WAVES.length && !this.foes.length && !this.queue.length && this.phase === 'play') { this.phase = 'won'; play.win(); this.told('won'); }
  }

  /** Everything seen that has no say in the rules. */
  private life(dt: number) {
    for (const b of this.fallen) {
      b.t += dt; b.vy -= 11 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.vy < 0 && b.y < heightAt(b.x, b.z) + 0.1) { b.t = 9; this.poof(b.x, heightAt(b.x, b.z), b.z, 16); }
    }
    this.fallen = this.fallen.filter((b) => b.t < 2);
    for (const c of this.coins) {
      c.t += dt; if (c.t < 0) continue;
      c.vy -= 12 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
      const g = Math.max(heightAt(c.x, c.z), -0.2) + 0.15; if (c.y < g) { c.y = g; c.vy *= -0.45; c.vx *= 0.6; c.vz *= 0.6; }
      if (c.t > 0.85) for (let i = 0; i < 4; i++) this.mote(c.x, c.y, c.z, (Math.random() - 0.5) * 0.8, 1 + Math.random(), (Math.random() - 0.5) * 0.8, 0xffe070, 0.06, 0.4, 0);
    }
    this.coins = this.coins.filter((c) => c.t <= 0.85);
    for (let i = 0; i < MOTES; i++) {
      if (this.mLife[i * 2] <= 0) continue;
      const l = (this.mLife[i * 2] -= dt), k = i * 3, drag = 1 - dt * 1.6;
      this.mV[k] *= drag; this.mV[k + 2] *= drag; this.mV[k + 1] -= this.mFall[i] * dt;
      for (let a = 0; a < 3; a++) this.mAt[k + a] += this.mV[k + a] * dt;
      if (l <= 0) this.mInk[i * 4 + 3] = 0; else if (l < 0.2) this.mSize[i] *= 1 - dt * 5;
    }
    for (const f of this.foes) if (f.torch && Math.random() < dt * 9) this.mote(f.at.x - f.at.dz * 0.4 + f.at.dx * 0.2, f.at.y + 1.25, f.at.z + f.at.dx * 0.4 + f.at.dz * 0.2, (Math.random() - 0.5) * 0.3, 0.9, (Math.random() - 0.5) * 0.3, Math.random() < 0.5 ? 0xffb040 : 0x6a6068, 0.07, 0.6, -0.6);
      else if (Math.random() < dt * 2.2) this.mote(f.at.x, f.at.y + 0.05, f.at.z, -f.at.dx * 0.5, 0.4, -f.at.dz * 0.5, 0xe8cfa0, 0.09, 0.45, 0.4, 0.8);
    this.jolt = Math.max(0, this.jolt - dt * 0.4); this.gateShake = Math.max(0, this.gateShake - dt);
    this.land.keep.position.x = CASTLE.x + (this.gateShake ? Math.sin(this.gateShake * 70) * this.gateShake * 0.09 : 0);
    if (this.phase === 'won' && Math.random() < dt * 5) { const x = CASTLE.x + (Math.random() - 0.5) * 6, z = CASTLE.z + (Math.random() - 0.5) * 4, y = 6 + Math.random() * 2.5, c = [0xffd85a, 0xf26a48, 0x7cc0ea, 0xffffff][Math.floor(Math.random() * 4)]; for (let i = 0; i < 34; i++) { const a = Math.random() * 6.3, b = Math.random() * 3.1, r = 3; this.mote(x, y, z, Math.cos(a) * Math.sin(b) * r, Math.cos(b) * r, Math.sin(a) * Math.sin(b) * r, c, 0.11, 1.1, 2.4); } }
    this.land.update(dt);
    if (Math.random() < dt * 0.1 && this.phase !== 'title') play.bird();
  }

  /** `real` seconds since the last picture. */
  frame(real: number) {
    const dt = this.paused ? 0 : Math.min(real, 0.05) * this.speed;
    for (let left = dt; left > 0; left -= 0.025) this.step(Math.min(left, 0.025));
    shared.uTime.value += this.paused ? 0 : Math.min(real, 0.05);
    this.life(dt);
    this.draw(Math.min(real, 0.05));
  }
  /** Keep the view on the field. */
  limit(c: { u: number; v: number; zoom: number }) {
    c.zoom = clamp(c.zoom, 1, 2.6);
    const h = this.view.seen / c.zoom / 2, w = (h * this.view.cssW) / this.view.cssH, U = Math.max(0, HALF_U - 0.6 - w), V = Math.max(0, HALF_V - 1.2 - h / 0.643);
    c.u = clamp(c.u, -U, U); c.v = clamp(c.v, -V, V);
  }
  private draw(dt: number) {
    const { view, folk, o } = this, time = shared.uTime.value;
    this.limit(this.want);
    const k = 1 - Math.exp(-dt * (this.phase === 'play' ? 5 : 2.2));
    for (const a of ['u', 'v', 'zoom'] as const) this.cam[a] += (this.want[a] - this.cam[a]) * k;
    if (this.phase === 'title') this.want.u = 9 + Math.sin(time * 0.12) * 1.2;
    const [fx, fz] = uv(this.cam.u, this.cam.v);
    view.focus.set(fx, 0, fz); view.setZoom(this.cam.zoom); view.shake = this.jolt;
    this.px.value = 1 / view.unit;

    let d = 0;
    const spot = (x: number, y: number, z: number, r: number) => { if (d < 260) this.spots.setMatrixAt(d++, spotAt.makeScale(r, 1, r).setPosition(x + 0.1, y + 0.03, z - 0.12)); };
    for (const s of this.land.sheep) spot(s.x, heightAt(s.x, s.z), s.z, 1.05);
    folk.club.begin(); folk.torch.begin(); folk.bow.begin();
    let n = 0;
    for (const f of this.foes) {
      (f.torch ? folk.torch : folk.club).put(f.at.x, f.at.y, f.at.z, Math.atan2(f.at.dx, f.at.dz), f.size * (1 + f.flash * 0.1), { t: f.t, run: 1 }, f.flash * 0.75);
      spot(f.at.x, f.at.y, f.at.z, 0.95 * f.size);
      if (f.hp < f.max && n < 200) this.barAt.setXYZW(n++, f.at.x, f.at.y + 1.75, f.at.z, clamp(f.hp / f.max));
    }
    this.bars.count = n; this.bars.visible = n > 0; this.barAt.needsUpdate = true;
    for (const b of this.fallen) spot(b.x, heightAt(b.x, b.z), b.z, 0.7);
    for (const b of this.fallen) (b.torch ? folk.torch : folk.club).put(b.x, b.y + 0.3, b.z, b.turn, b.size, { t: 0, fall: b.t }, Math.max(0, 0.7 - b.t * 4));
    for (const t of this.towers) {
      if (!t) continue;
      const p = PLOTS[t.plot], y = heightAt(p.x, p.z), a = clamp(t.age / 0.55);
      if (a < 1) this.stale = 1;
      const up = a < 1 ? ease(a * 1.15) * (1 + Math.sin(a * Math.PI) * 0.12) : 1;
      t.mesh.scale.set(1 + (1 - a) * 0.12, Math.max(0.02, up), 1 + (1 - a) * 0.12);
      t.flag.visible = a >= 1;
      if (a >= 1) STANDS[t.level].forEach(([x, h, z], i) => folk.bow.put(p.x + x * S, y + h * S, p.z + z * S, t.turn[i], 0.92, t.draw[i] > 0.04 ? { t: time * 3, draw: t.draw[i] } : { t: time * 5 + i, run: 0 }));
    }
    this.spots.count = d; this.spots.instanceMatrix.needsUpdate = true;
    folk.club.end(); folk.torch.end(); folk.bow.end();

    n = 0;
    for (const a of this.shafts) {
      if (a.stuck > 50 || n >= 120) continue;
      const at = (t: number, v: THREE.Vector3) => v.set(a.x + (a.tx - a.x) * t, a.y + (a.ty - a.y) * t + Math.sin(t * Math.PI) * 0.75, a.z + (a.tz - a.z) * t);
      at(a.t, o.position); at(a.t + 0.02, ahead); if (a.t >= 1) at(0.96, ahead).sub(o.position).negate().add(o.position);
      o.lookAt(ahead); o.scale.setScalar(1); o.updateMatrix(); this.shaftMesh.setMatrixAt(n++, o.matrix);
      if (!a.stuck && !this.paused) this.mote(o.position.x, o.position.y, o.position.z, 0, 0, 0, 0xfffbe8, 0.05, 0.16, 0, 0.6);
    }
    this.shaftMesh.count = n; this.shaftMesh.instanceMatrix.needsUpdate = true;
    n = 0;
    for (const c of this.coins) { if (c.t < 0 || n >= 60) continue; o.position.set(c.x, c.y, c.z); o.rotation.set(0, c.t * 11, 0); o.scale.setScalar(1.1); o.updateMatrix(); this.coinMesh.setMatrixAt(n++, o.matrix); }
    this.coinMesh.count = n; this.coinMesh.instanceMatrix.needsUpdate = true;

    // The reach of the chosen tower, and what one level more would give.
    const [now, then] = shared.uRing.value, c = this.chosen;
    now.w += ((c >= 0 ? 1 : 0) - now.w) * Math.min(1, dt * 14); then.w = 0;
    if (c >= 0) {
      const p = PLOTS[c], t = this.towers[c], r = LEVELS[t?.level ?? 0].reach;
      if (now.x !== p.x || now.y !== p.z) now.z = 0.4;
      now.x = p.x; now.y = p.z; now.z += (r - now.z) * Math.min(1, dt * 14);
      const m = t && LEVELS[t.level + 1]; if (m) then.set(p.x, p.z, m.reach, 0.45);
    }
    for (const b of this.butter) {
      const t = time * 0.5 + b.p, [x, z] = uv(b.u + Math.sin(t) * 1.8, b.v + Math.cos(t * 0.8) * 1.5), y = Math.max(0, heightAt(x, z)) + 0.7 + Math.sin(t * 5) * 0.15;
      if (!this.paused) this.mote(x, y, z, 0, 0, 0, b.c, Math.sin(time * 22 + b.p) > 0 ? 0.1 : 0.05, 0.03, 0);
    }
    const g = this.motes.geometry; for (const a of ['position', 'tint', 'size']) (g.getAttribute(a) as THREE.BufferAttribute).needsUpdate = true;
    if (this.stale) { this.sun.shadow.needsUpdate = true; this.stale = 0; }
    view.render(this.scene);
  }
}
const spotAt = new THREE.Matrix4(), ahead = new THREE.Vector3(), tint = new THREE.Color();
