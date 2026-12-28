import * as THREE from 'three';
import { archer, gun, gunner, soldier, wizard } from './art/folk';
import { raider } from './art/raiders';
import { arrow, coin, orb, POLES, shot, spear, STANDS, TALL, towerArt } from './art/towers';
import { FOES, TOWERS, type FoeKind, type Hurt, type Level, type Party, type TowerKind } from './data';
import { Crowd, type Kind, type Pose } from './engine/crowd';
import { inkMaterial, shared } from './engine/ink';
import { clamp, ease } from './engine/noise';
import { PixelRenderer } from './engine/pixel-renderer';
import { GLOW, S } from './engine/vox';
import { play } from './sound';
import { along, CASTLE, floorAt, HALF_U, HALF_V, heightAt, LAND, layOut, onRoad, PLOTS, ROADS, STAGE, uv, type Spot } from './world/map';
import { Country } from './world/scene';
import { STAGES } from './world/stages';

export const HEARTS = 10, HARD = [0.78, 1, 1.18];
/** Numbers for tuning by the bots: seconds between waves, gold with each wave, how toughness grows. */
export const RULES = { rest: 20, wage: 30, raise: 6, grow: 0.11, curve: 0.006, pay: 1 };
const MOTES = 2400, BARS = 260, SPOTS = 380;

export interface Foe {
  kind: FoeKind; road: number; s: number; side: number; hp: number; max: number; t: number; flash: number; torch: boolean; size: number; at: Spot; due: number;
  /** Seconds of cold left and how cold; seconds of drumming left. */
  chill: number; cold: number; haste: number;
  /** Soldiers in the way this instant, blows, and a boss's own trick. */
  held: Man | null; act: number; bite: number; trick: number; air: number; shut: number; y: number;
}
interface Man { x: number; z: number; y: number; hp: number; t: number; run: number; act: number; wait: number; turn: number; foe: Foe | null; gone: number; flash: number; cold: number; slot: number }
interface Body { kind: string; x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; turn: number; size: number }
export interface Built { kind: TowerKind; plot: number; level: number; mesh: THREE.Mesh; flag: THREE.Mesh; age: number; wait: number[]; draw: number[]; act: number[]; turn: number[]; spent: number; stun: number; frozen: boolean; rally: { x: number; z: number; road: number; s: number }; men: Man[] }
type ShotKind = 'arrow' | 'big' | 'bomb' | 'shell' | 'bolt' | 'frost' | 'spear';
interface Shot { kind: ShotKind; x: number; y: number; z: number; foe: Foe; t: number; len: number; harm: number; due: number; hurt: Hurt; wide: number; slow: number; arc: number; tx: number; ty: number; tz: number; stuck: number }
interface Coin { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number }

export type Phase = 'title' | 'play' | 'won' | 'lost';
export type News = 'wave' | 'leak' | 'won' | 'lost' | 'early' | 'boss' | 'meet';
const near = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz);
const swing = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * Math.min(1, k);

export class Game {
  readonly view: PixelRenderer;
  readonly scene = new THREE.Scene();
  readonly rules = RULES; readonly stages = STAGES;
  land!: Country;
  stage = 0; hard = 1; endless = false;
  phase: Phase = 'title';
  gold = 0; hearts = HEARTS; wave = 0; kills = 0;
  /** Seconds until the next wave comes by itself; -1 while waiting to be called. */
  rest = -1;
  speed = 1; paused = false;
  chosen = -1;
  /** What the menu is pointing at, so its reach can be shown; and a camp waiting to be told where to stand. */
  preview: { kind: TowerKind; level: number } | null = null; moving = -1;
  towers: (Built | null)[] = [];
  foes: Foe[] = [];
  changed = () => {};
  told = (_what: News, _n = 0, _who?: FoeKind) => {};
  private queue: { due: number; kind: FoeKind; road: number; grow: number }[] = [];
  private plan: Party[][] = [];
  private fallen: Body[] = [];
  private shots: Shot[] = [];
  private coins: Coin[] = [];
  private crowds = new Map<string, Crowd>();
  private shotMesh: Record<ShotKind, THREE.InstancedMesh>;
  private coinMesh: THREE.InstancedMesh;
  private stones = inkMaterial();
  private sun = new THREE.DirectionalLight(0xffffff, 3);
  private sky = new THREE.HemisphereLight(0xffffff, 0x888888, 1.5);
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
    scene.background = new THREE.Color();
    scene.add(this.sky, sun, sun.target);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
    Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 21, bottom: -21, near: 1, far: 70 });
    sun.shadow.normalBias = 0.04; sun.shadow.bias = -0.0006;
    // The sun stands still: its shadows are only drawn again when a tower changes.
    sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true;
    const many = (g: THREE.BufferGeometry, n: number) => { const m = new THREE.InstancedMesh(g, inkMaterial(), n); m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
    this.shotMesh = { arrow: many(arrow(), 160), big: many(arrow(), 30), bomb: many(shot(), 60), shell: many(shot(), 12), bolt: many(orb([0xc070ff + GLOW, 0xfff0ff + GLOW]), 40), frost: many(orb([0x5ac8ff + GLOW, 0xf0ffff + GLOW]), 40), spear: many(spear(), 40) };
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
    this.barAt = new THREE.InstancedBufferAttribute(new Float32Array(BARS * 4), 4).setUsage(THREE.DynamicDrawUsage);
    bar.setAttribute('at', this.barAt);
    this.bars = new THREE.InstancedMesh(bar, new THREE.ShaderMaterial({
      uniforms: { r: { value: this.view.right }, u: { value: this.view.up } }, depthTest: false, transparent: true,
      vertexShader: 'attribute vec4 at; uniform vec3 r, u; varying vec2 q; varying float f; void main() { q = uv; f = at.w; gl_Position = projectionMatrix * viewMatrix * vec4(at.xyz + r * position.x * .8 + u * position.y * .17, 1.); }',
      fragmentShader: 'varying vec2 q; varying float f; void main() { vec2 e = min(q, 1. - q) * vec2(.8, .17); vec3 c = min(e.x, e.y) < .036 ? vec3(.02, .01, .03) : q.x < f ? mix(vec3(.95, .12, .06), vec3(.32, .85, .12), smoothstep(.25, .7, f)) * (q.y > .5 ? 1.25 : .9) : vec3(.10, .05, .09); gl_FragColor = vec4(c, 1.); }',
    }), BARS);
    this.bars.frustumCulled = false; this.bars.renderOrder = 8;
    // Whoever moves drops a small round shadow instead.
    this.spots = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -60,
      vertexShader: 'varying vec2 q; void main() { q = uv; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 q; void main() { vec2 p = (floor(q * 16.) + .5) / 8. - 1.; float r = length(p); if (r > 1.) discard; gl_FragColor = vec4(.05, .04, .16, r > .8 ? .28 : .46); }',
    }), SPOTS);
    this.spots.frustumCulled = false; this.spots.renderOrder = 4;
    scene.add(this.motes, this.bars, this.spots);
    this.lay(0);
  }

  /** Lay out a stage and stand everything up on it. */
  lay(stage: number) {
    for (let i = 0; i < this.towers.length; i++) this.clear(i);
    this.land?.drop();
    this.stage = stage;
    layOut(STAGES[stage]);
    this.land = new Country(this.scene);
    this.towers = PLOTS.map(() => null);
    this.sun.color.setHex(LAND.sun); this.sun.intensity = LAND.power; this.sun.position.set(...LAND.from);
    this.sky.color.setHex(LAND.sky); this.sky.groundColor.setHex(LAND.ground); this.sky.intensity = LAND.ambient;
    (this.scene.background as THREE.Color).setHex(LAND.back);
    this.view.setTint(LAND.tint);
    Object.assign(this, { phase: 'title', chosen: -1, moving: -1, preview: null, foes: [], queue: [], fallen: [], shots: [], coins: [], paused: false, stale: 1 });
    this.look(); Object.assign(this.cam, this.want);
    this.resize();
    this.changed();
  }
  /** The castle, seen beside the title. */
  private look() { const [u, v] = STAGE.castle; this.want = { u: u - 5, v: v - 3.4, zoom: 1.75 }; }
  resize() { this.view.resize(); this.view.setZoom(this.cam.zoom); }
  /** Give up some sharpness on slow machines. */
  ease() {
    if (this.view.thrift > 2) return;
    this.view.thrift++;
    const s = this.sun.shadow;
    s.mapSize.setScalar(this.view.thrift > 1 ? 1024 : 2048); s.map?.dispose(); s.map = null; s.needsUpdate = true;
    this.resize();
  }
  /** Everybody of one sort is drawn together; they are carved the first time they are needed. */
  crowd(key: string): Crowd {
    let c = this.crowds.get(key);
    if (!c) {
      const make: Record<string, () => [Kind, number]> = {
        archer: () => [archer(), 48], master: () => [archer(true), 16], gunner: () => [gunner(), 16], mage: () => [wizard(0), 16], icy: () => [wizard(1), 16], stormy: () => [wizard(2), 16],
        gun: () => [gun(0), 16], gun1: () => [gun(0, 1), 16], gun2: () => [gun(0, 2), 16], gun3: () => [gun(1), 16], gun4: () => [gun(2), 16],
        foot: () => [soldier('foot'), 48], knight: () => [soldier('knight'), 48], spearman: () => [soldier('spear'), 48],
        ogre: () => [raider('ogre'), 3], crab: () => [raider('crab'), 3], drake: () => [raider('drake'), 3], grunt: () => [raider('grunt'), 160], tot: () => [raider('tot'), 140],
      };
      const [kind, cap] = make[key]?.() ?? [raider(key as FoeKind), 90];
      c = new Crowd(this.scene, kind, cap); c.begin();
      this.crowds.set(key, c);
    }
    return c;
  }

  // --------------------------------------------------------------- orders

  get waves() { return this.endless ? Infinity : STAGE.waves.length; }
  /** Who comes in wave n, counted from 1. Endless ones are made up as they are needed, the same every time. */
  party(n: number): Party[] {
    if (!this.endless) return STAGE.waves[n - 1] ?? [];
    for (let k = this.plan.length; k < n; k++) {
      let left = 14 * 1.13 ** k + k * 3, seed = k * 7919 + this.stage * 31 + 5;
      const die = () => { seed = (seed * 48271) % 2147483647; return (seed % 10007) / 10007; }, out: Party[] = [], worth: [FoeKind, number, number][] = [['grunt', 1, 0], ['runner', 1.1, 1], ['shield', 2.2, 2], ['flyer', 2, 3], ['brute', 3.6, 4], ['coat', 4.4, 5], ['shaman', 4, 6], ['drummer', 3.6, 7]], open = worth.filter((w) => w[2] <= k);
      if (k % 10 === 9) { out.push([(['ogre', 'crab', 'drake'] as const)[((k - 9) / 10) % 3], 1 + Math.floor(k / 40), 6, 3]); left *= 0.5; }
      for (let i = 0; i < 3 && left > 1; i++) { const [who, cost] = open[Math.floor(die() * open.length)], few = who === 'shaman' || who === 'drummer', many = Math.max(1, Math.min(few ? 5 : 45, Math.round((left * (i === 2 ? 1 : 0.35 + die() * 0.3)) / cost))); left -= many * cost; out.push([who, many, few ? 2.5 : Math.max(0.18, (0.28 + cost * 0.24) * 0.97 ** k), i * 3, Math.floor(die() * ROADS.length)]); }
      this.plan.push(out);
    }
    return this.plan[n - 1];
  }
  start() {
    for (let i = 0; i < PLOTS.length; i++) this.clear(i);
    Object.assign(this, { phase: 'play', gold: STAGE.gold, hearts: HEARTS, wave: 0, kills: 0, rest: -1, chosen: -1, moving: -1, preview: null, foes: [], queue: [], fallen: [], shots: [], coins: [], paused: false });
    this.want = { u: 0, v: 1.3, zoom: 1 }; this.stale = 1;
    this.changed();
  }
  call() {
    if (this.phase !== 'play' || this.wave >= this.waves) return;
    if (this.rest > 0 && this.wave > 0) { const extra = Math.ceil(this.rest); this.gold += extra; this.told('early', extra); }
    if (this.wave) this.gold += RULES.wage + RULES.raise * this.wave;
    const w = this.wave++, grow = (1 + RULES.grow * w + RULES.curve * w * w) * STAGE.hard * HARD[this.hard];
    let long = 0;
    for (const [kind, n, gap, after = 0, road = 0] of this.party(w + 1)) {
      let due = after + 0.1;
      for (let i = 0; i < n; i++) { this.queue.push({ due, kind, road: road % ROADS.length, grow: FOES[kind].boss ? HARD[this.hard] * (this.endless ? 1 + w * 0.06 : 1) : grow }); due += gap * (0.75 + Math.random() * 0.5); }
      long = Math.max(long, due);
      this.told('meet', 0, kind);
    }
    this.queue.sort((a, b) => a.due - b.due);
    this.rest = this.wave < this.waves ? RULES.rest + long : -1;
    play.horn();
    this.told('wave', this.wave);
    this.changed();
  }
  build(plot: number, kind: TowerKind) {
    const cost = TOWERS[kind].levels[0].cost;
    if (this.towers[plot] || this.gold < cost) return void play.no();
    this.gold -= cost;
    const p = PLOTS[plot], y = heightAt(p.x, p.z), mesh = new THREE.Mesh(towerArt(kind, 0), this.stones), r = onRoad(p.x, p.z), at = along(r.road, r.s);
    mesh.position.set(p.x, y, p.z); mesh.castShadow = mesh.receiveShadow = true;
    this.scene.add(mesh);
    this.land.plots[plot].visible = false;
    const t: Built = { kind, plot, level: 0, mesh, flag: this.land.flag(p.x, y, p.z, 0.8), age: 0, wait: [0.5, 0.8, 1], draw: [0, 0, 0], act: [-1, -1, -1], turn: [0.8, 0.8, 0.8], spent: cost, stun: 0, frozen: false, rally: { x: at.x, z: at.z, road: r.road, s: r.s }, men: [] };
    this.towers[plot] = t;
    if (kind === 'camp') for (let i = 0; i < 3; i++) t.men.push(this.man(t, i));
    this.raise(plot);
  }
  private man(t: Built, slot: number): Man { const [x, z] = this.door(t); return { x, z, y: floorAt(x, z), hp: TOWERS.camp.levels[t.level].hp!, t: slot * 2, run: 0, act: -1, wait: 0, turn: 0.8, foe: null, gone: 0, flash: 0, cold: 0, slot }; }
  private door(t: Built) { const p = PLOTS[t.plot], d = Math.max(0.1, near(t.rally.x, t.rally.z, p.x, p.z)); return [p.x + ((t.rally.x - p.x) / d) * 0.95, p.z + ((t.rally.z - p.z) / d) * 0.95]; }
  /** What a tower can become next. */
  next(plot: number): number[] {
    const t = this.towers[plot];
    return !t ? [] : t.level < 2 ? [t.level + 1] : t.level === 2 ? [3, 4] : [];
  }
  upgrade(plot: number, to = this.next(plot)[0]) {
    const t = this.towers[plot], L = t && this.next(plot).includes(to) && TOWERS[t.kind].levels[to];
    if (!t || !L || this.gold < L.cost) return void play.no();
    this.gold -= L.cost; t.spent += L.cost; t.level = to; t.age = 0;
    t.mesh.geometry = towerArt(t.kind, to);
    for (const m of t.men) if (m.gone <= 0) m.hp = L.hp!;
    this.raise(plot);
  }
  private raise(plot: number) {
    const p = PLOTS[plot], y = heightAt(p.x, p.z), t = this.towers[plot]!;
    const [a, b, c] = POLES[t.kind][t.level];
    t.flag.position.set(p.x + a * S, y + b * S, p.z + c * S);
    for (let i = 0; i < 46; i++) { const a = Math.random() * 6.3, r = 0.7 + Math.random() * 0.4; this.mote(p.x + Math.cos(a) * r, y + 0.1, p.z + Math.sin(a) * r, Math.cos(a) * 1.4, 0.5 + Math.random() * 1.4, Math.sin(a) * 1.4, i % 3 ? 0xeadcc0 : 0xb89468, 0.1 + Math.random() * 0.12, 0.5 + Math.random() * 0.5, 1.4); }
    if (t.level) play.better(); else play.build();
    this.chosen = -1; this.preview = null;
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
    this.chosen = -1; this.preview = null;
    this.changed();
  }
  private clear(plot: number) {
    const t = this.towers[plot];
    if (!t) return;
    t.mesh.removeFromParent(); t.flag.removeFromParent();
    for (const m of t.men) if (m.foe?.held === m) m.foe.held = null;
    this.towers[plot] = null;
    this.land.plots[plot].visible = true;
  }
  /** Send a camp's soldiers to the road near a point; false if it is too far. */
  rally(plot: number, x: number, z: number) {
    const t = this.towers[plot];
    if (!t || t.kind !== 'camp') return false;
    const r = onRoad(x, z), at = along(r.road, r.s), p = PLOTS[plot];
    if (r.d > 1.6 || near(at.x, at.z, p.x, p.z) > TOWERS.camp.levels[t.level].reach || r.s > ROADS[r.road].length - 1.5) return false;
    t.rally = { x: at.x, z: at.z, road: r.road, s: r.s };
    for (const m of t.men) { if (m.foe?.held === m) m.foe.held = null; m.foe = null; }
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; this.mote(at.x + Math.cos(a) * 0.4, at.y + 0.1, at.z + Math.sin(a) * 0.4, Math.cos(a), 0.6, Math.sin(a), 0x7ad4b4, 0.1, 0.5, 0); }
    play.march();
    return true;
  }
  /** Which plot is under the finger, if any. */
  plotAt(px: number, py: number) {
    let best = -1, dist = 1e9;
    PLOTS.forEach((p, i) => {
      const y = heightAt(p.x, p.z), t = this.towers[i], h = t ? TALL[t.kind][t.level] * 0.8 : 0.2, k = this.view.cssPerUnit;
      const a = this.view.toScreen(p.x, y, p.z), b = this.view.toScreen(p.x, y + h, p.z), cy = clamp(py, b.y, a.y), d = Math.hypot(px - a.x, (py - cy) * 1.15);
      if (d < Math.max(24, k * 1.05) && d < dist) { dist = d; best = i; }
    });
    return best;
  }

  // --------------------------------------------------------------- the rules

  private mote(x: number, y: number, z: number, vx: number, vy: number, vz: number, ink: number, size: number, life: number, fall: number, alpha = 1) {
    const i = this.mNext; this.mNext = (i + 1) % MOTES;
    this.mAt.set([x, y, z], i * 3); this.mV.set([vx, vy, vz], i * 3);
    const c = tint.setHex(ink); this.mInk.set([c.r, c.g, c.b, alpha], i * 4);
    this.mSize[i] = size; this.mLife[i * 2] = this.mLife[i * 2 + 1] = life; this.mFall[i] = fall;
  }
  private flying(f: Foe) { return !!FOES[f.kind].fly || f.air > 0.4; }
  /** How much of a blow gets through. */
  private through(f: Foe, hurt: Hurt) {
    const T = FOES[f.kind];
    let k = hurt === 'magic' ? 1 - (T.ward ?? 0) : 1 - (T.plate ?? 0) * (hurt === 'blast' ? 0.5 : 1);
    if (hurt === 'arrow') k *= 1 - (T.guard ?? 0);
    if (f.shut > 0.5 && hurt !== 'magic') k *= 0.08;
    return k;
  }
  private spawn(kind: FoeKind, road: number, s: number, side: number, hp: number): Foe {
    const T = FOES[kind], f: Foe = { kind, road, s, side, hp, max: hp, t: Math.random() * 6, flash: 0, torch: kind === 'grunt' && Math.random() < 0.3, size: T.boss ? 1 : T.size * (0.94 + Math.random() * 0.12), at: along(road, s, side), due: 0, chill: 0, cold: 1, haste: 0, held: null, act: -1, bite: 0.4, trick: 4 + Math.random() * 2, air: 0, shut: 0, y: 0 };
    f.y = f.at.y; this.foes.push(f);
    return f;
  }
  private struck(f: Foe, harm: number, hurt: Hurt, vx: number, vz: number) {
    if (f.hp <= 0) return;
    const k = this.through(f, hurt), T = FOES[f.kind], { x, z } = f.at, y = f.y;
    f.hp -= harm * k; f.flash = k < 0.45 ? 0.35 : 1;
    if (k < 0.45) { for (let i = 0; i < 4; i++) this.mote(x + vx * -0.3, y + 0.8, z + vz * -0.3, -vx * 2 + (Math.random() - 0.5) * 2, 1 + Math.random() * 2, -vz * 2 + (Math.random() - 0.5) * 2, i % 2 ? 0xfff6c0 : 0xb0c4e0, 0.06, 0.3, 6); play.clink(); }
    else { const ink = hurt === 'magic' ? 0xd8a0ff : 0xd8402f; for (let i = 0; i < 6; i++) this.mote(x, y + 0.7, z, vx * 1.6 + (Math.random() - 0.5) * 2, 1 + Math.random() * 1.6, vz * 1.6 + (Math.random() - 0.5) * 2, i % 2 ? 0xfff0c0 : ink, 0.07, 0.4, 7); play.hit(); }
    if (f.hp > 0) return;
    if (f.held) f.held.foe = null;
    this.kills++; this.gold += Math.round(T.pay * RULES.pay);
    if (f.kind === 'coat') {
      // Off comes the coat.
      for (let i = 0; i < 3; i++) this.spawn('tot', f.road, Math.max(1, f.s - 0.35 + i * 0.35), clamp(f.side + (i - 1) * 0.35, -0.5, 0.5), f.max * 0.16);
      for (let i = 0; i < 22; i++) this.mote(x, y + 0.4 + Math.random() * 1.2, z, (Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3, i % 3 ? 0xc8a878 : 0x94744c, 0.14, 0.6, 3);
      play.split();
    } else this.fallen.push({ kind: f.torch ? 'torch' : f.kind, x, y: y + (this.flying(f) ? 1 : 0), z, vx: vx * (T.boss ? 0.6 : 1.5), vy: T.boss ? 4.6 : 3.4, vz: vz * (T.boss ? 0.6 : 1.5), t: 0, turn: Math.atan2(-vx, -vz), size: f.size });
    for (let i = 0; i < (T.boss ? 24 : 2); i++) this.coins.push({ x, y: y + 0.8, z, vx: (Math.random() - 0.5) * (T.boss ? 4 : 1.6), vy: 3.6 + Math.random() * (T.boss ? 3 : 1), vz: (Math.random() - 0.5) * (T.boss ? 4 : 1.6), t: -i * 0.05 });
    if (T.boss) { this.jolt = 0.3; for (let i = 0; i < 90; i++) { const a = Math.random() * 6.3; this.mote(x, y + 0.6, z, Math.cos(a) * 3.4, Math.random() * 4, Math.sin(a) * 3.4, [0xffd85a, 0xffffff, 0xf4ead8][i % 3], 0.16, 1, 3); } play.boom(1.4); }
    play.fall(); play.coin();
    this.changed();
  }
  private blast(x: number, y: number, z: number, r: number, cold: boolean) {
    const inks = cold ? [0xffffff, 0xa8ecff, 0x6ac8ff] : [0xf0b040, 0xe06a20, 0x5a5260, 0x8c8088, 0xb0a498];
    for (let i = 0; i < 14 + r * 14; i++) { const a = Math.random() * 6.3, q = Math.sqrt(Math.random()) * r; this.mote(x + Math.cos(a) * q * 0.4, y + 0.15, z + Math.sin(a) * q * 0.4, Math.cos(a) * q * 3.4, 0.6 + Math.random() * 3, Math.sin(a) * q * 3.4, inks[i % inks.length], (cold ? 0.09 : 0.13) + Math.random() * 0.12, 0.3 + Math.random() * 0.45, cold ? 2 : 1.4); }
    for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; this.mote(x + Math.cos(a) * r * 0.5, y + 0.08, z + Math.sin(a) * r * 0.5, Math.cos(a) * r * 3, 0, Math.sin(a) * r * 3, cold ? 0xe8fcff : 0xfff0d0, 0.09, 0.26, 0); }
    if (cold) play.ice(); else { play.boom(r * 0.55); if (r > 1.5) this.jolt = Math.max(this.jolt, 0.07); }
  }
  private zap(ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
    const n = Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) / 0.07);
    let j = 0, k = 0;
    for (let i = 0; i <= n; i++) { if (i % 5 === 0) { j = (Math.random() - 0.5) * 0.34; k = (Math.random() - 0.5) * 0.34; } const t = i / n, w = Math.min(1, Math.min(t, 1 - t) * 6); this.mote(ax + (bx - ax) * t + j * w, ay + (by - ay) * t + k * w, az + (bz - az) * t - j * w, 0, 0, 0, i % 3 ? 0xffe27a : 0xffffff, 0.09, 0.1 + Math.random() * 0.12, 0); }
  }

  /** Rules only; nothing is drawn. */
  step(dt: number) {
    if (this.phase !== 'play') return;
    if (this.rest > 0 && (this.rest -= dt) <= 0) { this.rest = 0; this.call(); }
    // Nobody left: the next lot need not take their time.
    else if (this.rest > 8 && !this.foes.length && !this.queue.length) this.rest = 8;
    for (const q of this.queue) q.due -= dt;
    for (let i = 0; i < this.queue.length && this.queue[i].due <= 0; ) {
      const { kind, road, grow } = this.queue.splice(i, 1)[0], T = FOES[kind];
      this.spawn(kind, road, 2.2, T.boss ? 0 : (Math.random() - 0.5) * 0.95, T.hp * grow);
      if (T.boss) { play.boss(); this.told('boss', 0, kind); }
    }
    for (const f of this.foes) if (f.hp > 0) this.march(f, dt);
    for (const t of this.towers) {
      if (!t) continue;
      t.age += dt;
      for (let i = 0; i < 3; i++) if (t.act[i] >= 0 && (t.act[i] += dt * 1.8) > 1) t.act[i] = -1;
      if (t.stun > 0) { t.stun -= dt; if (t.kind !== 'camp') continue; }
      if (t.kind === 'camp') this.guard(t, dt); else if (t.age > 0.55) this.shoot(t, dt);
    }
    this.fly(dt);
    this.foes = this.foes.filter((f) => f.hp > 0);
    if (this.wave >= this.waves && !this.foes.length && !this.queue.length && this.phase === 'play') { this.phase = 'won'; this.chosen = -1; play.win(); this.told('won'); }
  }
  private march(f: Foe, dt: number) {
    const T = FOES[f.kind], len = ROADS[f.road].length, { x, z } = f.at;
    f.flash = Math.max(0, f.flash - dt * 7); f.chill -= dt; f.haste -= dt; f.bite -= dt;
    if (f.act >= 0 && (f.act += dt * (T.boss ? 1.1 : 1.6)) > 1) f.act = -1;
    if (f.kind === 'shaman' && (f.trick -= dt) < 0) {
      f.trick = 3; f.act = 0; let some = false;
      for (const o of this.foes) if (o !== f && o.hp > 0 && o.hp < o.max && near(o.at.x, o.at.z, x, z) < 2.4) { some = true; o.hp = Math.min(o.max, o.hp + (FOES[o.kind].boss ? o.max * 0.012 : o.max * 0.16)); for (let i = 0; i < 6; i++) this.mote(o.at.x + (Math.random() - 0.5) * 0.6, o.y + 0.4 + Math.random() * 0.8, o.at.z + (Math.random() - 0.5) * 0.6, 0, 1, 0, 0x7ef0a0, 0.1, 0.6, 0); }
      if (some) play.heal();
    }
    if (f.kind === 'drummer') { for (const o of this.foes) if (o !== f && o.kind !== 'drummer' && near(o.at.x, o.at.z, x, z) < 2.8) o.haste = 0.3; if ((f.trick -= dt) < 0) { f.trick = 0.5; play.drum(); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; this.mote(x + Math.cos(a) * 0.5, f.at.y + 0.1, z + Math.sin(a) * 0.5, Math.cos(a) * 3, 0, Math.sin(a) * 3, 0xffd85a, 0.07, 0.5, 0, 0.7); } } }
    let still = false;
    if (f.kind === 'ogre') {
      if ((f.trick -= dt) < 0) { f.trick = 8.5; f.act = 0; f.bite = 1.5; }
      if (f.act >= 0) { still = true; if (f.trick < 8 && f.trick + dt >= 8) this.stomp(f); }
    }
    if (f.kind === 'crab') { f.trick -= dt; if (f.trick < -4) f.trick = 7; f.shut += ((f.trick < 0 ? 1 : 0) - f.shut) * Math.min(1, dt * 7); if (f.trick < 0) still = true; }
    if (f.kind === 'drake') {
      const up = f.hp < f.max * 0.55 && f.hp > f.max * 0.18;
      if (up && f.air === 0) { play.roar(); this.told('boss', 1, 'drake'); if (f.held) { f.held.foe = null; f.held = null; } }
      f.air = clamp(f.air + (up ? dt : -dt) * 0.9);
      if ((f.trick -= dt) < 0) { f.trick = 6.5; this.breathe(f); }
    }
    if (f.held && (f.held.foe !== f || f.held.gone > 0)) f.held = null;
    if (f.held) {
      still = true;
      if (f.bite <= 0) { f.bite = 1; f.act = 0; const m = f.held; m.hp -= T.bite * (1 - (this.owner(m) ? TOWERS.camp.levels[this.owner(m)!.level].plate ?? 0 : 0)) * (T.boss ? 1 : 1 + (STAGE.hard - 1) * 0.8); m.flash = 1; play.clash(); if (m.hp <= 0) this.down(m); }
    }
    const pace = still ? 0 : T.pace * (f.chill > 0 ? 1 - (1 - f.cold) * (T.boss ? 0.5 : 1) : 1) * (f.haste > 0 ? 1.45 : 1);
    f.s += pace * dt; f.t += dt * (still ? 3 : pace * (T.boss ? 7 : 8));
    // They squeeze together to fit through the gate.
    along(f.road, f.s, f.side * clamp((len - f.s) / 2.5, 0.35, 1), f.at);
    f.y += (f.at.y + f.air * 1.5 - f.y) * Math.min(1, dt * (T.fly ? 3 : 14));
    if (f.s < len - 0.1) return;
    f.hp = -1; this.hearts -= T.hearts ?? 1; this.gateShake = 0.45; this.jolt = 0.14;
    play.gate(); this.told('leak');
    if (this.hearts <= 0) { this.hearts = 0; this.phase = 'lost'; this.chosen = -1; play.lose(); this.told('lost'); }
    this.changed();
  }
  private stomp(f: Foe) {
    const { x, y, z } = f.at;
    this.jolt = 0.24; play.boom(1.6);
    for (let i = 0; i < 70; i++) { const a = (i / 70) * 6.283; this.mote(x + Math.cos(a) * 0.7, y + 0.1, z + Math.sin(a) * 0.7, Math.cos(a) * 6, 0.4 + Math.random(), Math.sin(a) * 6, i % 2 ? 0xe8cfa0 : 0xfff6e0, 0.16, 0.7, 1); }
    for (const t of this.towers) if (t && t.kind !== 'camp' && near(PLOTS[t.plot].x, PLOTS[t.plot].z, x, z) < 4.4) { t.stun = 3; t.frozen = false; }
    for (const t of this.towers) for (const m of t?.men ?? []) if (m.gone <= 0 && near(m.x, m.z, x, z) < 1.8) { m.hp -= 40; if (m.hp <= 0) this.down(m); }
  }
  private breathe(f: Foe) {
    const { x, z } = f.at;
    let best: Built | null = null, d = 4.6;
    for (const t of this.towers) if (t && t.stun <= 0) { const q = near(PLOTS[t.plot].x, PLOTS[t.plot].z, x, z); if (q < d) { d = q; best = t; } }
    if (!best) return;
    f.act = 0; best.stun = 4; best.frozen = true;
    for (const m of best.men) m.cold = 4;
    const p = PLOTS[best.plot], y = heightAt(p.x, p.z);
    for (let i = 0; i < 80; i++) { const k = Math.random(), w = k * 0.8; this.mote(x + f.at.dx + (p.x - x) * k * 0.3, f.y + 1.6, z + f.at.dz + (p.z - z) * k * 0.3, (p.x - x) * 2 + (Math.random() - 0.5) * w * 4, (y + 1 - f.y - 1.6) * 1.8 + (Math.random() - 0.5) * 2, (p.z - z) * 2 + (Math.random() - 0.5) * w * 4, [0xffffff, 0xb8f4ff, 0x7ad0ff][i % 3], 0.14, 0.6 + Math.random() * 0.3, 0); }
    play.breath();
  }
  private owner(m: Man) { for (const t of this.towers) if (t?.men.includes(m)) return t; return null; }
  private down(m: Man) {
    if (m.foe?.held === m) m.foe.held = null;
    m.foe = null; m.gone = 10;
    this.puff(m.x, m.y, m.z, 14); play.down();
  }
  private guard(t: Built, dt: number) {
    const L = TOWERS.camp.levels[t.level], throws = t.level === 4;
    for (const m of t.men) {
      m.flash = Math.max(0, m.flash - dt * 6); m.cold -= dt; m.wait -= dt; m.t += dt * 9;
      if (m.act >= 0 && (m.act += dt * 1.9) > 1) m.act = -1;
      if (m.gone > 0) { if ((m.gone -= dt) <= 0) Object.assign(m, this.man(t, m.slot)); continue; }
      if (m.cold > 0) { m.run = 0; continue; }
      const f = m.foe;
      if (f && (f.hp <= 0 || this.flying(f) || near(f.at.x, f.at.z, t.rally.x, t.rally.z) > 2.6)) { if (f.held === m) f.held = null; m.foe = null; }
      if (!m.foe) {
        // First somebody nobody is holding; failing that, help a comrade.
        let best: Foe | null = null, score = 1.75;
        for (const o of this.foes) { if (o.hp <= 0 || this.flying(o) || o.s > ROADS[o.road].length - 0.8) continue; const d = near(o.at.x, o.at.z, t.rally.x, t.rally.z); if (d > 1.7) continue; const q = d * 0.4 + near(o.at.x, o.at.z, m.x, m.z) * 0.2 + (o.held ? 0.8 : 0); if (q < score) { score = q; best = o; } }
        m.foe = best;
        if (best && !best.held) best.held = m;
      } else if (m.foe.held !== m && !m.foe.held) m.foe.held = m;
      // Where to be: beside the foe, or in line at the rally point.
      const r = along(t.rally.road, t.rally.s, (m.slot - 1) * 0.5, spare), g = m.foe;
      let tx = r.x + r.dx * (m.slot === 1 ? 0.25 : -0.1), tz = r.z + r.dz * (m.slot === 1 ? 0.25 : -0.1);
      const big = g ? (FOES[g.kind].boss ? 1.25 : 0.55) : 0;
      if (g) { const a = (m.slot - 1) * 0.9 * (g.held === m ? 0 : 1), c = Math.cos(a), s = Math.sin(a); tx = g.at.x + (g.at.dx * c - g.at.dz * s) * big; tz = g.at.z + (g.at.dz * c + g.at.dx * s) * big; }
      const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz);
      m.run += ((d > 0.12 ? 1 : 0) - m.run) * Math.min(1, dt * 12);
      if (d > 0.06) { const k = Math.min(d, dt * 2.9); m.x += (dx / d) * k; m.z += (dz / d) * k; m.turn = swing(m.turn, Math.atan2(dx, dz), dt * 12); }
      m.y += (floorAt(m.x, m.z) - m.y) * Math.min(1, dt * 14);
      if (g && d < 0.5) {
        m.turn = swing(m.turn, Math.atan2(g.at.x - m.x, g.at.z - m.z), dt * 14);
        if (m.wait <= 0) { m.wait = L.every * (0.9 + Math.random() * 0.2); m.act = 0; this.struck(g, L.harm, 'blade', Math.sin(m.turn), Math.cos(m.turn)); play.clash(); }
      } else if (!g) {
        m.hp = Math.min(L.hp!, m.hp + L.hp! * 0.07 * dt);
        if (throws && m.wait <= 0) {
          const aim = this.aim(m.x, m.z, 3.6, true, L.harm * 1.3, 'arrow');
          if (aim) { m.wait = 1.5; m.act = 0.2; m.turn = Math.atan2(aim.at.x - m.x, aim.at.z - m.z); this.loose('spear', m.x, m.y + 0.9, m.z, aim, L.harm * 1.3, 'arrow', 0.09, 0.5); play.bow(); }
        } else if (d < 0.1) m.turn = swing(m.turn, Math.atan2(-r.dx, -r.dz), dt * 5);
      }
    }
  }
  /** The one furthest along that this can reach and that is not already as good as down. */
  private aim(x: number, z: number, reach: number, air: boolean, _harm: number, hurt: Hurt): Foe | null {
    let best: Foe | null = null, score = -1e9;
    for (const f of this.foes) {
      if (f.hp - f.due <= 0 || (!air && this.flying(f)) || f.s < 2.6 || near(f.at.x, f.at.z, x, z) > reach) continue;
      const q = f.s - ROADS[f.road].length + (this.through(f, hurt) < 0.4 ? -9 : 0) + (f.kind === 'shaman' ? 2 : 0);
      if (q > score) { score = q; best = f; }
    }
    return best;
  }
  private loose(kind: ShotKind, x: number, y: number, z: number, foe: Foe, harm: number, hurt: Hurt, slow: number, arc: number, wide = 0, cold = 0) {
    const d = near(foe.at.x, foe.at.z, x, z), len = 0.16 + d * slow, due = harm * this.through(foe, hurt);
    foe.due += due;
    // Anything that lands on the ground is thrown at where they will be.
    const a = wide && !cold && !foe.held ? along(foe.road, Math.min(ROADS[foe.road].length - 0.2, foe.s + FOES[foe.kind].pace * (foe.haste > 0 ? 1.45 : 1) * (foe.chill > 0 ? foe.cold : 1) * len * (foe.shut > 0.5 ? 0 : 1)), foe.side, spare) : foe.at;
    this.shots.push({ kind, x, y, z, foe, t: 0, len, harm, due, hurt, wide, slow: cold, arc, tx: a.x, ty: (wide && !cold ? a.y : foe.y) + (wide && !cold ? 0.1 : 0.7), tz: a.z, stuck: 0 });
  }
  private shoot(t: Built, dt: number) {
    const T = TOWERS[t.kind], L = T.levels[t.level], p = PLOTS[t.plot], y = heightAt(p.x, p.z);
    STANDS[t.kind][t.level].forEach(([a, h, b], i) => {
      t.wait[i] -= dt;
      const aim = this.aim(p.x, p.z, L.reach, T.air, L.harm, T.hurt);
      t.draw[i] += ((aim && t.wait[i] < 0.42 ? 1 : 0) - t.draw[i]) * Math.min(1, dt * 14);
      if (!aim) { t.wait[i] = Math.max(t.wait[i], 0.12); return; }
      const x0 = p.x + a * S, y0 = y + h * S + 0.72, z0 = p.z + b * S, want = Math.atan2(aim.at.x - x0, aim.at.z - z0);
      t.turn[i] = swing(t.turn[i], want, dt * (t.kind === 'bomb' ? 7 : 12));
      if (t.wait[i] > 0) return;
      t.wait[i] = L.every * (0.95 + Math.random() * 0.1); t.draw[i] = 0; t.act[i] = 0;
      const sx = Math.sin(t.turn[i]), sz = Math.cos(t.turn[i]);
      if (t.kind === 'bow') { this.loose(t.level === 3 ? 'big' : 'arrow', x0, y0, z0, aim, L.harm, 'arrow', t.level === 3 ? 0.045 : 0.075, 0.75); if (t.level === 3) play.snap(); else play.bow(); }
      else if (t.kind === 'bomb') {
        const mx = x0 + sx * 0.7, mz = z0 + sz * 0.7, my = y0 - (t.level === 3 ? -0.1 : 0.2);
        this.loose(t.level === 3 ? 'shell' : 'bomb', mx, my, mz, aim, L.harm, 'blast', t.level === 3 ? 0.17 : 0.1, t.level === 3 ? 4.4 : t.level === 4 ? 0.6 : 1.2, L.wide);
        for (let i = 0; i < 14; i++) this.mote(mx, my, mz, sx * (1 + Math.random() * 2) + (Math.random() - 0.5), Math.random() * (t.level === 3 ? 3 : 1), sz * (1 + Math.random() * 2) + (Math.random() - 0.5), i < 5 ? 0xffb040 : i % 2 ? 0xe8e4ec : 0xa8a0b0, 0.12 + Math.random() * 0.1, 0.25 + Math.random() * 0.5, -0.4);
        play.cannon(t.level);
      } else if (t.level === 4) {
        // Lightning: from one to the next, as long as there is a next.
        const hit = new Set<Foe>(); let at: Foe | null = aim, fx = x0, fy = y0 + 0.5, fz = z0, harm = L.harm;
        while (at && hit.size < L.leap!) {
          this.zap(fx, fy, fz, at.at.x, at.y + 0.7, at.at.z); hit.add(at);
          fx = at.at.x; fy = at.y + 0.7; fz = at.at.z;
          this.struck(at, harm, 'magic', 0, 0); harm *= 0.86;
          let next: Foe | null = null, d = 2.4;
          for (const f of this.foes) if (f.hp > 0 && !hit.has(f)) { const q = near(f.at.x, f.at.z, fx, fz); if (q < d) { d = q; next = f; } }
          at = next;
        }
        play.zap();
      } else { this.loose(t.level === 3 ? 'frost' : 'bolt', x0 + sx * 0.3, y0 + 0.4, z0 + sz * 0.3, aim, L.harm, 'magic', 0.11, 0.35, L.wide, L.slow); play.cast(t.level === 3); }
    });
  }
  private fly(dt: number) {
    for (const a of this.shots) {
      if (a.stuck) { a.stuck += dt; continue; }
      a.t += dt / a.len;
      const alive = a.foe.hp > 0, thrown = a.wide > 0 && !a.slow;
      if (alive && !thrown) { a.tx = a.foe.at.x; a.ty = a.foe.y + 0.7; a.tz = a.foe.at.z; }
      if (a.t < 1) continue;
      a.t = 1; a.foe.due -= a.due;
      const l = near(a.tx, a.tz, a.x, a.z) || 1, vx = (a.tx - a.x) / l, vz = (a.tz - a.z) / l;
      if (a.wide) {
        a.stuck = 99; this.blast(a.tx, thrown ? a.ty : a.ty - 0.6, a.tz, a.wide, !!a.slow);
        for (const f of [...this.foes]) {
          if (f.hp <= 0 || (thrown && this.flying(f))) continue;
          const d = near(f.at.x, f.at.z, a.tx, a.tz), r = a.wide + (FOES[f.kind].boss ? 0.6 : 0.15);
          if (d > r) continue;
          if (a.slow) { f.chill = 2.4; f.cold = a.slow; }
          this.struck(f, a.harm * (d < r * 0.55 ? 1 : 0.6), a.hurt, d > 0.05 ? (f.at.x - a.tx) / d : vx, d > 0.05 ? (f.at.z - a.tz) / d : vz);
        }
      } else if (alive) { this.struck(a.foe, a.harm, a.hurt, vx, vz); a.stuck = 99; }
      else { a.stuck = 0.01; a.ty -= 0.6; if (a.kind === 'bolt') a.stuck = 99; }
    }
    this.shots = this.shots.filter((a) => a.stuck < 3);
  }
  private puff(x: number, y: number, z: number, n: number) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3; this.mote(x, y + 0.15, z, Math.cos(a) * 1.1, 0.4 + Math.random(), Math.sin(a) * 1.1, i % 3 ? 0xc8bcb0 : 0xa878b8, 0.08 + Math.random() * 0.1, 0.55, 1); } }

  // --------------------------------------------------------------- the picture

  /** Everything seen that has no say in the rules. */
  private life(dt: number) {
    for (const b of this.fallen) {
      b.t += dt; b.vy -= 11 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.vy < 0 && b.y < heightAt(b.x, b.z) + 0.1) { b.t = 9; this.puff(b.x, heightAt(b.x, b.z), b.z, this.fallen.length > 6 ? 5 : 11); }
    }
    this.fallen = this.fallen.filter((b) => b.t < 2);
    for (const c of this.coins) {
      c.t += dt; if (c.t < 0) continue;
      c.vy -= 12 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
      const g = Math.max(heightAt(c.x, c.z), LAND.level * S) + 0.15; if (c.y < g) { c.y = g; c.vy *= -0.45; c.vx *= 0.6; c.vz *= 0.6; }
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
    const dust = { meadow: 0xe8cfa0, coast: 0xfff0d0, snow: 0xffffff }[STAGE.place];
    for (const f of this.foes) {
      if (f.torch && Math.random() < dt * 9) this.mote(f.at.x - f.at.dz * 0.4 + f.at.dx * 0.2, f.y + 1.25, f.at.z + f.at.dx * 0.4 + f.at.dz * 0.2, (Math.random() - 0.5) * 0.3, 0.9, (Math.random() - 0.5) * 0.3, Math.random() < 0.5 ? 0xffb040 : 0x6a6068, 0.07, 0.6, -0.6);
      else if (!this.flying(f) && Math.random() < dt * 2.2) this.mote(f.at.x, f.y + 0.05, f.at.z, -f.at.dx * 0.5, 0.4, -f.at.dz * 0.5, dust, 0.09, 0.45, 0.4, 0.8);
      if (f.chill > 0 && Math.random() < dt * 4) this.mote(f.at.x + (Math.random() - 0.5) * 0.5, f.y + Math.random(), f.at.z + (Math.random() - 0.5) * 0.5, 0, 0.3, 0, 0xe8fcff, 0.07, 0.5, 0);
      if (f.kind === 'drake' && Math.random() < dt * 14) this.mote(f.at.x + (Math.random() - 0.5) * 1.6, f.y + 0.6 + Math.random(), f.at.z + (Math.random() - 0.5) * 1.6, 0, -0.2, 0, 0xd8f8ff, 0.08, 0.9, 0.2);
    }
    for (const t of this.towers) if (t && t.stun > 0 && Math.random() < dt * 16) { const p = PLOTS[t.plot], a = Math.random() * 6.3, h = TALL[t.kind][t.level]; this.mote(p.x + Math.cos(a) * 0.7, heightAt(p.x, p.z) + h * (t.frozen ? Math.random() : 1), p.z + Math.sin(a) * 0.7, -Math.sin(a), t.frozen ? -0.3 : 0.2, Math.cos(a), t.frozen ? 0xc8f4ff : 0xffe25a, 0.12, 0.6, 0); }
    // Little lights run down the roads the next wave will take.
    if (this.phase === 'play' && this.rest !== 0 && !this.queue.length && this.wave < this.waves) {
      const roads = new Set(this.party(this.wave + 1).map((p) => (p[4] ?? 0) % ROADS.length));
      for (const r of roads) for (let i = 0; i < 3; i++) { const s = (shared.uTime.value * 5 + i * 4) % 12 + 2, p = along(r, s, 0, spare); if (Math.random() < dt * 40) this.mote(p.x + (Math.random() - 0.5) * 0.12, p.y + 0.12, p.z + (Math.random() - 0.5) * 0.12, 0, 0.1, 0, 0xff7a4a, 0.13, 0.4, 0); }
    }
    if (STAGE.place === 'snow') for (let i = dt * 90; i > Math.random(); i--) { const [x, z] = uv(this.cam.u + (Math.random() - 0.5) * 36, this.cam.v + (Math.random() - 0.5) * 32); this.mote(x, 5 + Math.random() * 2, z, 0.7, -1.7, 0.5, 0xffffff, Math.random() < 0.3 ? 0.1 : 0.06, 3.4, 0.05); }
    this.jolt = Math.max(0, this.jolt - dt * 0.4); this.gateShake = Math.max(0, this.gateShake - dt);
    this.land.keep.position.x = CASTLE.x + (this.gateShake ? Math.sin(this.gateShake * 70) * this.gateShake * 0.09 : 0);
    if (this.phase === 'won' && Math.random() < dt * 5) { const x = CASTLE.x + (Math.random() - 0.5) * 6, z = CASTLE.z + (Math.random() - 0.5) * 4, y = 6 + Math.random() * 2.5, c = [0xffd85a, 0xf26a48, 0x7cc0ea, 0xffffff][Math.floor(Math.random() * 4)]; for (let i = 0; i < 34; i++) { const a = Math.random() * 6.3, b = Math.random() * 3.1, r = 3; this.mote(x, y, z, Math.cos(a) * Math.sin(b) * r, Math.cos(b) * r, Math.sin(a) * Math.sin(b) * r, c, 0.11, 1.1, 2.4); } }
    this.land.update(dt);
    if (Math.random() < dt * 0.1 && this.phase !== 'title' && STAGE.place !== 'snow') { if (STAGE.place === 'coast') play.gull(); else play.bird(); }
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
    c.zoom = clamp(c.zoom, this.view.cssW < this.view.cssH ? 0.84 : 1, 2.6);
    const h = this.view.seen / c.zoom / 2, w = (h * this.view.cssW) / this.view.cssH, U = Math.max(0, HALF_U - 0.6 - w), V = Math.max(0, HALF_V - 1.2 - h / 0.643);
    c.u = clamp(c.u, -U, U); c.v = clamp(c.v, -V, V);
  }
  private draw(dt: number) {
    const { view, o } = this, time = shared.uTime.value;
    this.limit(this.want);
    const k = 1 - Math.exp(-dt * (this.phase === 'play' ? 5 : 2.2));
    for (const a of ['u', 'v', 'zoom'] as const) this.cam[a] += (this.want[a] - this.cam[a]) * k;
    if (this.phase === 'title') this.want.u = STAGE.castle[0] - (view.cssW > view.cssH ? 5 : 0) + Math.sin(time * 0.12) * 1.2;
    const [fx, fz] = uv(this.cam.u, this.cam.v);
    view.focus.set(fx, 0, fz); view.setZoom(this.cam.zoom); view.shake = this.jolt;
    this.px.value = 1 / view.unit;

    let d = 0, n = 0;
    const spot = (x: number, y: number, z: number, r: number) => { if (d < SPOTS) this.spots.setMatrixAt(d++, spotAt.makeScale(r, 1, r).setPosition(x + 0.1, y + 0.03, z - 0.12)); };
    const bar = (x: number, y: number, z: number, f: number) => { if (n < BARS) this.barAt.setXYZW(n++, x, y, z, clamp(f)); };
    for (const c of this.crowds.values()) c.begin();
    for (const s of this.land.sheep) spot(s.x, heightAt(s.x, s.z), s.z, 1.05);
    for (const f of this.foes) {
      const T = FOES[f.kind], up = this.flying(f), pose: Pose = { t: f.t, run: f.held || (T.boss && f.act >= 0) || f.shut > 0.3 ? 0 : 1, act: f.act, air: f.air, shut: f.shut };
      this.crowd(f.torch ? 'torch' : f.kind).put(f.at.x, f.y, f.at.z, Math.atan2(f.at.dx, f.at.dz), f.size * (1 + f.flash * (T.boss ? 0.03 : 0.1)), pose, f.flash > 0.05 ? f.flash * 0.75 : f.chill > 0 ? -0.3 : 0);
      spot(f.at.x, f.at.y, f.at.z, T.boss ? 2.6 : (up ? 1.2 : 0.95) * f.size);
      if (f.hp < f.max && !T.boss) bar(f.at.x, f.y + T.tall + 0.2, f.at.z, f.hp / f.max);
    }
    for (const b of this.fallen) { spot(b.x, heightAt(b.x, b.z), b.z, 0.7); this.crowd(b.kind).put(b.x, b.y + 0.3, b.z, b.turn, b.size, { t: 0, fall: b.t * (b.kind === 'ogre' || b.kind === 'crab' || b.kind === 'drake' ? 0.35 : 1) }, Math.max(0, 0.7 - b.t * 4)); }
    for (const t of this.towers) {
      if (!t) continue;
      const p = PLOTS[t.plot], y = heightAt(p.x, p.z), a = clamp(t.age / 0.55);
      if (a < 1) this.stale = 1;
      const up = a < 1 ? ease(a * 1.15) * (1 + Math.sin(a * Math.PI) * 0.12) : 1;
      t.mesh.scale.set(1 + (1 - a) * 0.12, Math.max(0.02, up), 1 + (1 - a) * 0.12);
      t.flag.visible = a >= 1 && POLES[t.kind][t.level][1] > 0;
      if (a >= 1) STANDS[t.kind][t.level].forEach(([x, h, z], i) => {
        const X = p.x + x * S, Y = y + h * S, Z = p.z + z * S, turn = t.turn[i], out = t.stun > 0, cold = out && t.frozen ? -0.7 : 0;
        if (t.kind === 'bow') this.crowd(t.level === 3 ? 'master' : 'archer').put(X, Y, Z, turn, 0.92, out ? { t: 0, run: 0 } : t.draw[i] > 0.04 ? { t: time * 3, draw: t.draw[i] } : { t: time * 5 + i, run: 0 }, cold);
        else if (t.kind === 'bomb') {
          this.crowd(t.level ? `gun${t.level}` : 'gun').put(X, Y, Z, turn, 0.92, { t: 0, act: t.act[i] }, cold);
          this.crowd('gunner').put(X - Math.sin(turn + 0.5) * 0.62, Y, Z - Math.cos(turn + 0.5) * 0.62, turn, 0.78, { t: time * 5, run: 0, act: t.act[i] > 0.4 ? (t.act[i] - 0.4) / 0.6 : -1 }, cold);
        } else this.crowd(t.level === 3 ? 'icy' : t.level === 4 ? 'stormy' : 'mage').put(X, Y, Z, turn, 0.92, { t: time * 5 + i, run: 0, act: t.act[i] }, cold);
      });
      const L = TOWERS[t.kind].levels[t.level];
      for (const m of t.men) {
        if (m.gone > 0 || a < 1) continue;
        this.crowd(t.level === 3 ? 'knight' : t.level === 4 ? 'spearman' : 'foot').put(m.x, m.y, m.z, m.turn, 0.92, { t: m.t, run: m.run, act: m.act }, m.cold > 0 ? -0.7 : m.flash * 0.6);
        spot(m.x, m.y, m.z, 0.9);
        if (m.hp < L.hp! * 0.99) bar(m.x, m.y + 1.6, m.z, m.hp / L.hp!);
      }
    }
    this.bars.count = n; this.bars.visible = n > 0; this.barAt.needsUpdate = true;
    this.spots.count = d; this.spots.instanceMatrix.needsUpdate = true;
    for (const c of this.crowds.values()) c.end();

    for (const m of Object.values(this.shotMesh)) m.count = 0;
    for (const a of this.shots) {
      const m = this.shotMesh[a.kind];
      if (a.stuck > 50 || m.count >= m.instanceMatrix.count) continue;
      const at = (t: number, v: THREE.Vector3) => v.set(a.x + (a.tx - a.x) * t, a.y + (a.ty - a.y) * t + Math.sin(t * Math.PI) * a.arc, a.z + (a.tz - a.z) * t);
      at(a.t, o.position); at(a.t + 0.02, ahead); if (a.t >= 1) at(0.96, ahead).sub(o.position).negate().add(o.position);
      o.lookAt(ahead); o.scale.setScalar(a.kind === 'big' ? 2 : a.kind === 'shell' ? 1.5 : 1); o.updateMatrix(); m.setMatrixAt(m.count++, o.matrix);
      if (a.stuck || this.paused) continue;
      const { x, y, z } = o.position, j = () => (Math.random() - 0.5) * 0.5;
      if (a.kind === 'bolt' || a.kind === 'frost') { this.mote(x, y, z, j(), j(), j(), a.kind === 'bolt' ? 0xc070ff : 0x9ae4ff, 0.12, 0.3, 0); this.mote(x, y, z, j(), j(), j(), 0xffffff, 0.06, 0.25, 0); }
      else if (a.kind === 'bomb' || a.kind === 'shell') this.mote(x, y, z, j() * 0.4, 0.2, j() * 0.4, Math.random() < 0.4 ? 0xffb040 : 0x8a8494, 0.1, 0.35, 0, 0.8);
      else this.mote(x, y, z, 0, 0, 0, 0xfffbe8, a.kind === 'big' ? 0.1 : 0.05, a.kind === 'big' ? 0.3 : 0.16, 0, 0.6);
    }
    for (const m of Object.values(this.shotMesh)) { m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = true; }
    n = 0;
    for (const c of this.coins) { if (c.t < 0 || n >= 60) continue; o.position.set(c.x, c.y, c.z); o.rotation.set(0, c.t * 11, 0); o.scale.setScalar(1.1); o.updateMatrix(); this.coinMesh.setMatrixAt(n++, o.matrix); }
    this.coinMesh.count = n; this.coinMesh.visible = n > 0; this.coinMesh.instanceMatrix.needsUpdate = true;

    // The reach of the chosen tower, and what the choice under the finger would give.
    const [now, then] = shared.uRing.value, c = this.chosen >= 0 ? this.chosen : this.moving, t = c >= 0 ? this.towers[c] : null, idea = this.preview;
    const L: Level | null = t ? TOWERS[t.kind].levels[t.level] : idea ? TOWERS[idea.kind].levels[idea.level] : null;
    now.w += ((c >= 0 && L ? 1 : 0) - now.w) * Math.min(1, dt * 14); then.w = 0;
    if (c >= 0 && L) {
      const p = PLOTS[c];
      if (now.x !== p.x || now.y !== p.z) now.z = 0.4;
      now.x = p.x; now.y = p.z; now.z += (L.reach - now.z) * Math.min(1, dt * 14);
      if (t && idea) then.set(p.x, p.z, TOWERS[idea.kind].levels[idea.level].reach, 0.45);
      if (t?.kind === 'camp') then.set(t.rally.x, t.rally.z, 0.55, 1);
    }
    if (STAGE.place === 'meadow') for (const b of this.butter) {
      const t = time * 0.5 + b.p, [x, z] = uv(b.u + Math.sin(t) * 1.8, b.v + Math.cos(t * 0.8) * 1.5), y = Math.max(0, heightAt(x, z)) + 0.7 + Math.sin(t * 5) * 0.15;
      if (!this.paused) this.mote(x, y, z, 0, 0, 0, b.c, Math.sin(time * 22 + b.p) > 0 ? 0.1 : 0.05, 0.03, 0);
    }
    const g = this.motes.geometry; for (const a of ['position', 'tint', 'size']) (g.getAttribute(a) as THREE.BufferAttribute).needsUpdate = true;
    if (this.stale) { this.sun.shadow.needsUpdate = true; this.stale = 0; }
    view.render(this.scene);
  }
  /** The boss on the road, if there is one. */
  get boss() { return this.foes.find((f) => FOES[f.kind].boss && f.hp > 0) ?? null; }

  /** A small portrait of somebody, or of a tower, for the menus. */
  portrait(key: string): string {
    const old = faces.get(key);
    if (old) return old;
    const N = 96, scene = new THREE.Scene(), box = new THREE.Box3(), group = new THREE.Group(), [kind, level] = key.split(':');
    if (level) group.add(new THREE.Mesh(towerArt(kind as TowerKind, +level), this.stones));
    else { const c = this.crowd(kind); c.begin(); c.put(0, 0, 0, 0.62, 1, { t: 0.6, run: 0 }); for (const [g, m] of c.snap()) { const q = new THREE.Mesh(g, this.stones); q.applyMatrix4(m); group.add(q); } c.begin(); }
    group.updateMatrixWorld(true); box.setFromObject(group);
    scene.add(group, new THREE.HemisphereLight(0xe0e8ff, 0xa09a90, 2.1)); const sun = new THREE.DirectionalLight(0xfff0d8, 3); sun.position.set(-2, 6, 6); scene.add(sun);
    const mid = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    // People are shown from the chest up, towers whole.
    const boss = !level && FOES[kind as FoeKind]?.boss, head = !level && !boss && kind !== 'flyer';
    const high = level ? TALL[kind as TowerKind][+level] : 0;
    const r = level ? Math.max(high * 0.58, 1.12) : head ? 0.58 : Math.max(size.x, size.y, size.z) * 0.42, cam = new THREE.OrthographicCamera(-r, r, r, -r, 0.1, 60);
    if (level) mid.y = high * 0.46;
    if (head) mid.y = { grunt: 0.98, runner: 0.98, brute: 1.05, shaman: 1.15, shield: 1, drummer: 1, tot: 0.95, coat: 1.65 }[kind] ?? 1;
    cam.position.copy(mid).add(new THREE.Vector3(12, 11, 12)); cam.lookAt(mid);
    const target = new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType }), px = new Uint16Array(N * N * 4), gl = this.view.gl, had = gl.getClearAlpha();
    gl.setRenderTarget(target); gl.setClearColor(0, 0); gl.clear(); gl.render(scene, cam); gl.readRenderTargetPixels(target, 0, 0, N, N, px); gl.setRenderTarget(null); gl.setClearAlpha(had); target.dispose();
    const cv = document.createElement('canvas'); cv.width = cv.height = N;
    const x = cv.getContext('2d')!, img = x.createImageData(N, N), f = THREE.DataUtils.fromHalfFloat;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = (i + N * (N - 1 - j)) * 4, b = (i + N * j) * 4; for (let k = 0; k < 3; k++) { const v = f(px[a + k]); img.data[b + k] = 255 * clamp((v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14)) ** (1 / 2.2); } img.data[b + 3] = f(px[a + 3]) > 0.5 ? 255 : 0; }
    x.putImageData(img, 0, 0);
    const url = cv.toDataURL(); faces.set(key, url);
    return url;
  }
}
const faces = new Map<string, string>();
const spotAt = new THREE.Matrix4(), ahead = new THREE.Vector3(), tint = new THREE.Color(), spare: Spot = { x: 0, z: 0, y: 0, dx: 0, dz: 1 };
