import * as THREE from 'three';
import { audio } from '../engine/audio';
import type { Input } from '../engine/input';
import type { PixelRenderer } from '../engine/pixel-renderer';
import { Rng } from '../engine/rng';
import { voxelMaterial } from '../engine/voxel';
import { campfireGeo, candleGeo, chestGeo, coinGeo, crateGeo, heartGeo, LID_AT, lidGeo, lootGeo, manaGeo, peddlerGeo, portalGeo, potionGeo, rugGeo } from './props';
import { BIOMES, biomeAt, biomeIndex, foeDmgScale, foeHpScale, FOES, HEROES, isBossFloor, xpForLevel, type FoeDef } from './content';
import { Dungeon, T_CRATE, T_FLOOR, T_PROP, T_WALL, type Room } from './dungeon';
import { Fx, type ShotView } from './fx';
import { itemPrice, itemScore, RARITIES, rollItem, rollRarity, type Item } from './items';
import { LevelMesh } from './level-mesh';
import { heroRig, lookOf, type HeroId } from './heroes';
import { DEATH_TIME, foeDeath, foeMove, type Move } from './foe-motion';
import { animate, foeRig, geo, SHOWOFF, weaponMesh, type FoeId, type Pose, type Rig } from './models';
import type { NodeId } from './paths';
import { kindsOf, procRate, WEAPONS, type WeaponKind } from './weapons';
import { bossScript, RAGE_LINE, rageScript } from './bosses';
import { BAG_SIZE, type HeroSave, type Settings } from './save';
import { damageTaken, deriveStats, type Stats } from './stats';

export interface Shot extends ShotView {
  dmg: number;
  life: number;
  foe: boolean;
  pierce: number;
  hit: Set<Foe>;
  blast: number;
  homing: number;
  skill: boolean;
  /** Set on hero arrows: where they left, for distance bonuses. */
  from?: { x: number; z: number };
  crit?: boolean;
  slow?: boolean;
  /** Counts as a basic shot for path skills. */
  arrow?: boolean;
  knock?: number;
  proc?: number;
  /** How fast it turns towards enemies. */
  seek?: number;
  /** Sets what it hits on fire. */
  ember?: boolean;
  /** Thrown blades: seconds until it turns back; below zero it is returning. */
  out?: number;
  mesh?: THREE.Object3D;
}

export interface Foe {
  id: FoeId;
  def: FoeDef;
  rig: Rig;
  x: number;
  z: number;
  /** Knockback velocity. */
  kx: number;
  kz: number;
  r: number;
  hp: number;
  max: number;
  dmg: number;
  elite: boolean;
  face: number;
  t: number;
  cd: number;
  /** Remaining wind-up; the attack lands when it reaches zero. */
  wind: number;
  windMax: number;
  act: number;
  ax: number;
  az: number;
  stun: number;
  slow: number;
  burn: number;
  burnDps: number;
  burnTick: number;
  burnColor: number;
  /** Takes extra damage while above zero. */
  mark: number;
  flash: number;
  run: number;
  dead: boolean;
  orbitHit: number;
  /** Bosses only. */
  script?: Generator<number, void, unknown>;
  wait: number;
  mode: 'hold' | 'chase' | 'orbit' | 'dash';
  invulnerable: boolean;
  /** Follow-through after an attack, counting down from RECOVER. */
  recover: number;
  move: Move;
  phase: number;
  /** Seconds left of drawing the player in. */
  pull: number;
  leap?: { x0: number; z0: number; x1: number; z1: number; t: number; len: number };
}
const RECOVER = 0.35;

interface Corpse {
  id: FoeId;
  rig: Rig;
  x: number;
  z: number;
  kx: number;
  kz: number;
  s: number;
  len: number;
  t: number;
  color: number;
  boss: boolean;
  size: number;
}
interface Beam {
  from: Foe;
  a: number;
  spin: number;
  /** Harmless and thin until this runs out. */
  warm: number;
  t: number;
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
}
const BEAM = { len: 10, width: 0.55 };

type DropKind = 'coin' | 'hp' | 'mp' | 'item';
interface Drop {
  kind: DropKind;
  x: number;
  z: number;
  y: number;
  vy: number;
  vx: number;
  vz: number;
  t: number;
  value: number;
  item?: Item;
  mesh: THREE.Object3D;
  nagged?: boolean;
}
interface Ware {
  x: number;
  z: number;
  item?: Item;
  price: number;
  sold: boolean;
  mesh: THREE.Object3D;
}
interface Chest {
  x: number;
  z: number;
  tier: number;
  open: number;
  lid: THREE.Mesh;
  mesh: THREE.Group;
}

export interface Prompt {
  text: string;
  item?: Item;
  price?: number;
}

export interface WorldEvents {
  damage(x: number, y: number, z: number, text: string, kind: 'hit' | 'crit' | 'hurt' | 'heal' | 'info'): void;
  toast(text: string, color?: string): void;
  banner(title: string, sub: string): void;
  died(): void;
  floorCleared(): void;
  save(): void;
}

const HERO_R = 0.32;
const DODGE = 0.34;
const FIRE = 0xff8a2a;
const THORN = 0x6fc04c;

export class World {
  readonly scene = new THREE.Scene();
  readonly fx = new Fx();
  dungeon!: Dungeon;
  level!: LevelMesh;
  depth = 1;
  stats!: Stats;
  foes: Foe[] = [];
  shots: Shot[] = [];
  boss: Foe | null = null;
  active: Room | null = null;
  prompt: Prompt | null = null;
  camp = true;
  over = false;
  kills = 0;
  time = 0;
  rng = new Rng((Math.random() * 2 ** 32) | 0);
  hero = {
    x: 0, z: 0, face: 0.8, hp: 1, mp: 1, run: 0, t: 0,
    atkCd: 0, atkT: -1, atkLen: 0.3, combo: 0, comboT: 0, style: 'swing' as Pose['style'], flip: false,
    roll: -1, rollCd: 0, dx: 0, dz: 0, inv: 0, spin: 0, spinTick: 0,
    cds: [0, 0], potions: 3, ward: 0, gale: 0, swings: 0, hurt: 0, shield: 0, shieldT: 0, grudge: 0, grudgeT: 0, vigil: true, aimX: 0, aimZ: 1,
  };
  private rig!: Rig;
  private drops: Drop[] = [];
  private wares: Ware[] = [];
  private chests: Chest[] = [];
  private crates = new Map<number, THREE.Mesh>();
  private extras = new THREE.Group();
  private portal: { x: number; z: number; mesh: THREE.Group } | null = null;
  private waves: FoeId[][] = [];
  private pending = 0;
  private timers: { t: number; fn: () => void }[] = [];
  private sun = new THREE.DirectionalLight(0xffffff, 1.5);
  private hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
  private lantern = new THREE.PointLight(0xffc88a, 9, 9, 1.5);
  private torches: THREE.PointLight[] = [];
  private flow = { x0: 0, z0: 0, w: 0, h: 0, d: new Int16Array(0), t: 0 };
  private propMat = voxelMaterial();
  private pickedAt = 0;
  private campRigs: { rig: Rig; id: HeroId }[] = [];
  private embers: { a: number }[] = [];
  private candles: { mesh: THREE.Mesh; cd: number }[] = [];
  private corpses: Corpse[] = [];
  private beams: Beam[] = [];
  /** Ground that burns the player, left behind by strikes. */
  private hotGround: { x: number; z: number; r: number; t: number; dmg: number; color: number }[] = [];
  /** 0 lit, 1 the dark the last boss brings. */
  private dim = 0;
  private patches: { x: number; z: number; r: number; t: number; tick: number; dps: number; color: number; slow: number }[] = [];
  private freeze = 0;
  private aim = new THREE.Vector3();

  constructor(
    private view: PixelRenderer,
    private input: Input,
    private ev: WorldEvents,
    public save: HeroSave,
    private settings: Settings,
  ) {
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1536, 1536);
    const c = this.sun.shadow.camera;
    Object.assign(c, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 60 });
    this.sun.shadow.normalBias = 0.05;
    this.sun.shadow.bias = -0.0008;
    this.scene.add(this.sun, this.sun.target, this.hemi, this.lantern, this.fx.group, this.extras);
    for (let i = 0; i < 6; i++) {
      const l = new THREE.PointLight(0xffa040, 0, 7.5, 1.5);
      this.torches.push(l);
      this.scene.add(l);
    }
  }

  // ---------------------------------------------------------------- set-up

  private build(depth: number, seed: number) {
    this.clearFloor();
    this.depth = depth;
    this.dungeon = new Dungeon(depth, seed);
    const bi = biomeIndex(depth);
    const b = BIOMES[bi];
    this.level = new LevelMesh(this.dungeon, bi);
    this.scene.add(this.level.group);
    this.scene.background = new THREE.Color(b.bg);
    this.sun.color.setHex(b.sun);
    this.sun.intensity = b.sunPower;
    this.hemi.color.setHex(b.sky);
    this.hemi.groundColor.setHex(b.ground);
    this.hemi.intensity = 1.15;
    for (const l of this.torches) l.color.setHex(b.torch);
    this.view.setTint(b.tint);
    for (const c of this.dungeon.crates) {
      const m = new THREE.Mesh(crateGeo(), this.propMat);
      m.castShadow = m.receiveShadow = true;
      m.position.set(c.x, 0, c.z);
      this.extras.add(m);
      this.crates.set(c.x + c.z * 1000, m);
    }
  }

  private clearFloor() {
    this.level?.dispose();
    for (const f of this.foes) this.removeFoe(f);
    this.foes = [];
    this.shots = [];
    this.drops = [];
    this.wares = [];
    this.chests = [];
    this.crates.clear();
    this.candles = [];
    this.patches = [];
    for (const c of this.corpses) this.removeFoe(c);
    this.corpses = [];
    for (const b of this.beams) this.dropBeam(b);
    this.beams = [];
    this.hotGround = [];
    this.dim = 0;
    this.timers = [];
    this.waves = [];
    this.pending = 0;
    this.boss = this.active = this.portal = this.prompt = null;
    this.extras.clear();
    this.fx.clear();
    for (const c of this.campRigs) {
      c.rig.root.removeFromParent();
      c.rig.mat.dispose();
    }
    this.campRigs = [];
  }

  /** The title screen: every hero around one fire. */
  enterCamp(selected: HeroId, heroes: Record<HeroId, HeroSave>) {
    this.camp = true;
    this.over = false;
    this.build(1, 20240);
    this.rig?.root.removeFromParent();
    const r = this.dungeon.rooms[0];
    this.hero.x = r.x;
    this.hero.z = r.z;
    const fire = new THREE.Mesh(
      campfireGeo(),
      this.propMat,
    );
    fire.position.set(r.x, 0, r.z);
    this.extras.add(fire);
    const spots: Record<HeroId, [number, number]> = { warden: [-0.9, 1.7], thornshot: [1.7, -0.9], emberwright: [-1.3, -1.3] };
    for (const id of Object.keys(spots) as HeroId[]) {
      const [x, z] = spots[id];
      this.campRigs.push({ rig: this.campRig(heroes[id], r.x + x, r.z + z), id });
    }
    this.view.focus.set(r.x + this.campShift, 0.7, r.z + this.campShift);
    this.selectCamp(selected);
    audio.setMusic(3);
  }
  private campRig(h: HeroSave, x: number, z: number): Rig {
    const rig = heroRig(h.id, lookOf(h.id, h.equip));
    rig.root.position.set(x, 0, z);
    this.scene.add(rig.root);
    return rig;
  }
  /** Show new gear on the hero by the fire. */
  redress(h: HeroSave) {
    const c = this.campRigs.find((o) => o.id === h.id);
    if (!c) return;
    const { x, z } = c.rig.root.position;
    c.rig.root.removeFromParent();
    c.rig.mat.dispose();
    c.rig = this.campRig(h, x, z);
  }
  /** Lifts the fire clear of the hero panel, which is taller on phones. */
  private get campShift(): number {
    return this.view.cssH > this.view.cssW ? 5 : 1.5;
  }
  selectCamp(id: HeroId) {
    this.pickedAt = this.time;
    this.save = { ...this.save, id };
  }

  start(save: HeroSave, depth: number) {
    this.camp = false;
    this.over = false;
    this.kills = 0;
    this.save = save;
    this.setHeroModel();
    this.refreshStats();
    const h = this.hero;
    h.hp = this.stats.maxHp;
    h.mp = this.stats.maxMp;
    h.potions = 3;
    h.ward = 0;
    this.enterFloor(depth);
  }

  setHeroModel() {
    if (this.rig) {
      this.rig.root.removeFromParent();
      this.rig.mat.dispose();
    }
    this.rig = heroRig(this.save.id, lookOf(this.save.id, this.save.equip));
    if (!this.camp) this.scene.add(this.rig.root);
  }
  refreshStats() {
    this.stats = deriveStats(this.save);
    this.hero.hp = Math.min(this.hero.hp, this.stats.maxHp);
    this.hero.mp = Math.min(this.hero.mp, this.stats.maxMp);
    const n = this.save.talents.embers ? this.save.talents.embers + 1 : 0;
    if (!this.camp && this.dungeon) this.syncCandles();
    this.embers = Array.from({ length: n }, (_, i) => ({ a: (i / n) * 6.283 }));
  }

  enterFloor(depth: number) {
    this.build(depth, this.rng.int(1, 2 ** 31 - 1));
    this.save.best = Math.max(this.save.best, depth);
    const h = this.hero;
    const s = this.dungeon.rooms[0];
    Object.assign(h, { x: s.x, z: s.z, atkCd: 0, atkT: -1, comboT: 0, swings: 0, roll: -1, rollCd: 0, inv: 1, spin: 0, cds: [0, 0], gale: 0, shield: 0, grudge: 0, vigil: true });
    this.syncCandles();
    this.view.focus.set(h.x, 0.6, h.z);
    for (const r of this.dungeon.rooms) {
      if (r.type === 'treasure') this.addChest(r.x, r.z, 2);
      if (r.type === 'shop') this.stockShop(r);
    }
    const b = biomeAt(depth);
    this.ev.banner(b.name, isBossFloor(depth) ? `Floor ${depth} · ${FOES[b.boss].name} waits` : `Floor ${depth}`);
    audio.play('portal');
    audio.setMusic(biomeIndex(depth));
    this.ev.save();
  }

  after(t: number, fn: () => void) {
    this.timers.push({ t, fn });
  }

  // ---------------------------------------------------------------- frame

  update(realDt: number) {
    let dt = Math.min(realDt, 1 / 25);
    this.time += dt;
    if (this.freeze > 0) {
      this.freeze -= dt;
      dt *= 0.08;
    }
    if (this.camp) this.updateCamp(dt);
    else {
      if (!this.over) this.updateHero(dt);
      this.updateRooms();
      this.updateFlow(dt);
      for (const f of this.foes) this.updateFoe(f, dt);
      this.foes = this.foes.filter((f) => !f.dead);
      this.updateShots(dt);
      this.updatePatches(dt);
      this.updateHazards(dt);
      this.updateCorpses(dt);
      this.updateDrops(dt);
      this.updateObjects(dt);
      const due = this.timers;
      this.timers = [];
      for (const x of due) {
        x.t -= dt;
        if (x.t <= 0) x.fn();
        else this.timers.push(x);
      }
      this.poseHero();
    }
    this.level.update(dt);
    this.fx.drawShots(this.shots);
    this.fx.update(dt);
    this.updateLights(dt);
    this.view.shake = this.settings.shake ? this.view.shake * Math.exp(-dt * 9) : 0;
    this.view.flash.w = Math.max(0, this.view.flash.w - dt * 1.8);
  }

  private updateCamp(dt: number) {
    const t = this.time;
    const { x, z } = this.hero;
    for (const c of this.campRigs) {
      const on = c.id === this.save.id;
      const p = c.rig.root.position;
      const face = 0.785 + (on ? 0 : Math.max(-0.7, Math.min(0.7, angleDiff(Math.atan2(x - p.x, z - p.z), 0.785))));
      c.rig.root.rotation.y += (face - c.rig.root.rotation.y) * Math.min(1, dt * 8);
      // The chosen hero hops once, then shows the weapon off now and then.
      const s = t - this.pickedAt;
      const show = on && s > 0.5 ? ((s - 0.5) % 3.4) / 0.6 : 1;
      const own = t + p.x * 1.7;
      animate(c.rig, { t: own, run: 0, attack: show < 1 ? show : -1, style: SHOWOFF[c.rig.carry!], roll: -1 });
      p.y = on && s < 0.36 ? Math.sin((s / 0.36) * Math.PI) * 0.45 : 0;
    }
    if (Math.random() < dt * 14)
      this.fx.bit({ x: x + (Math.random() - 0.5) * 0.4, y: 0.8, z: z + (Math.random() - 0.5) * 0.4, vx: Math.random() - 0.5, vy: 1.6, vz: Math.random() - 0.5, size: 0.08, life: 1.4, max: 1.4, gravity: -0.4 }, 0xffa03a, 2);
    // The panel leaves little room on a phone, so look at the chosen hero there.
    const tall = this.view.cssH > this.view.cssW;
    const at = tall ? this.campRigs.find((c) => c.id === this.save.id)?.rig.root.position : undefined;
    const off = at ? 7 : this.campShift;
    this.view.focus.lerp(tmp.set((at?.x ?? x) + off, 0.7, (at?.z ?? z) + off), Math.min(1, dt * 4));
  }

  private updateLights(dt: number) {
    const f = this.view.focus;
    const sx = Math.round(f.x / 2) * 2;
    const sz = Math.round(f.z / 2) * 2;
    this.sun.position.set(sx + 7, 20, sz - 9);
    this.sun.target.position.set(sx, 0, sz);
    this.sun.target.updateMatrixWorld();
    const near = this.level.flames
      .map((p) => ({ p, d: Math.hypot(p.x - f.x, p.z - f.z) }))
      .sort((a, b) => a.d - b.d);
    this.torches.forEach((l, i) => {
      const n = near[i];
      if (!n) {
        l.intensity = 0;
        return;
      }
      l.position.copy(n.p);
      l.intensity = 7 * Math.max(0, Math.min(1, (15 - n.d) / 4)) * (0.88 + 0.12 * Math.sin(this.time * 11 + n.p.x * 3) * Math.sin(this.time * 7 + n.p.z));
    });
    const biome = biomeAt(this.depth);
    for (const n of near.slice(0, 8))
      if (Math.random() < dt * 5)
        this.fx.bit({ x: n.p.x, y: n.p.y + 0.15, z: n.p.z, vx: (Math.random() - 0.5) * 0.4, vy: 0.9, vz: (Math.random() - 0.5) * 0.4, size: 0.09, life: 0.7, max: 0.7, gravity: -0.5 }, biome.torch, 1.8);
    // Drifting motes give the air some depth.
    if (Math.random() < dt * 9)
      this.fx.bit({ x: f.x + (Math.random() - 0.5) * 22, y: 0.4 + Math.random() * 2.4, z: f.z + (Math.random() - 0.5) * 22, vx: 0.25, vy: 0.05, vz: 0.12, size: 0.055, life: 3.5, max: 3.5, gravity: 0 }, biome.torch, 0.9);
    this.lantern.position.set(this.hero.x + 1, 3.4, this.hero.z + 1);
    this.lantern.intensity = this.camp ? 6.5 : 16;
    if (this.camp) this.lantern.position.set(this.hero.x + 0.5, 2.4, this.hero.z + 0.5);
  }

  // ---------------------------------------------------------------- hero

  private findTarget(range: number): Foe | null {
    const h = this.hero;
    let best: Foe | null = null;
    let bd = range;
    for (const f of this.foes) {
      const d = Math.hypot(f.x - h.x, f.z - h.z) - f.r;
      if (d < bd && this.dungeon.sees(h.x, h.z, f.x, f.z)) {
        bd = d;
        best = f;
      }
    }
    return best;
  }

  private updateHero(dt: number) {
    const h = this.hero;
    const s = this.stats;
    const inp = this.input;
    h.t += dt;
    h.mp = Math.min(s.maxMp, h.mp + s.mpRegen * dt);
    h.atkCd -= dt;
    h.rollCd -= dt;
    h.inv -= dt;
    h.gale -= dt;
    h.ward -= dt;
    h.hurt -= dt;
    h.comboT -= dt;
    if ((h.shieldT -= dt) <= 0) h.shield = 0;
    if ((h.grudgeT -= dt) <= 0) h.grudge = 0;
    h.cds[0] -= dt;
    h.cds[1] -= dt;

    // Screen directions to world directions (the camera looks along -x, -z).
    const mx = (inp.moveX - inp.moveY) * Math.SQRT1_2;
    const mz = (-inp.moveX - inp.moveY) * Math.SQRT1_2;
    const moving = Math.hypot(mx, mz) > 0.05;

    const auto = inp.touch || inp.keyAim || this.settings.autoAim;
    const target = auto ? this.findTarget(this.save.id === 'warden' ? 6 : 11) : null;
    if (!auto) {
      this.view.toGround(inp.mouseX, inp.mouseY, 0.6, this.aim);
    } else if (target) this.aim.set(target.x, 0, target.z);
    else if (moving) this.aim.set(h.x + mx * 5, 0, h.z + mz * 5);
    else this.aim.set(h.x + Math.sin(h.face) * 5, 0, h.z + Math.cos(h.face) * 5);
    const al = Math.hypot(this.aim.x - h.x, this.aim.z - h.z) || 1;
    h.aimX = (this.aim.x - h.x) / al;
    h.aimZ = (this.aim.z - h.z) / al;

    if (inp.take('dodge') && h.rollCd <= 0 && h.roll < 0) {
      h.roll = 0;
      h.rollCd = s.dodgeCd;
      h.inv = Math.max(h.inv, DODGE + 0.08);
      const l = Math.hypot(mx, mz) || 1;
      h.dx = moving ? mx / l : h.aimX;
      h.dz = moving ? mz / l : h.aimZ;
      h.atkT = -1;
      audio.play('dodge');
      this.fx.burst(h.x, 0.15, h.z, 0xcfc8b8, 7, 2.4, 0.13, 2);
      const blast = this.save.talents.afterblast;
      if (blast) {
        const { x, z } = h;
        this.fx.warn(x, z, 2, 0xffa03a, 0.3, () => this.blast(x, z, 2, s.damage * 0.9 * blast, 0xffa03a, true));
      }
      if (s.uniques.has('gale')) h.gale = 2;
      if (this.has('snare')) {
        this.patches.push({ x: h.x, z: h.z, r: 1.7, t: 3.5, tick: 0, dps: s.damage * 0.8, color: THORN, slow: 1.2 });
        this.fx.wave(h.x, h.z, 1.7, THORN);
      }
    }
    if (h.roll >= 0) {
      h.roll += dt / DODGE;
      const v = 12.5 * (1 - h.roll * 0.45);
      this.dungeon.slide(h, h.dx * v * dt, h.dz * v * dt, HERO_R);
      h.face = Math.atan2(h.dx, h.dz);
      const last = this.patches[this.patches.length - 1];
      if (this.has('trail') && (!last || Math.hypot(last.x - h.x, last.z - h.z) > 0.9))
        this.patches.push({ x: h.x, z: h.z, r: 0.95, t: 3, tick: 0, dps: s.damage * 0.9, color: FIRE, slow: 0 });
      if (h.roll >= 1) h.roll = -1;
    } else {
      const slowed = h.atkT >= 0 && h.spin <= 0 ? WEAPONS[this.kind].slow : 1;
      if (moving) this.dungeon.slide(h, mx * s.move * slowed * dt, mz * s.move * slowed * dt, HERO_R);
      const goal = h.atkT >= 0 || (auto && target) || (!auto && !moving) ? Math.atan2(h.aimX, h.aimZ) : moving ? Math.atan2(mx, mz) : h.face;
      h.face += angleDiff(goal, h.face) * Math.min(1, dt * 20);
      if (inp.isHeld('attack') && h.atkCd <= 0 && h.spin <= 0) this.attack();
      if (inp.take('skill1')) this.cast(0, al);
      if (inp.take('skill2')) this.cast(1, al);
    }
    h.run += ((moving && h.roll < 0 ? 1 : 0) - h.run) * Math.min(1, dt * 14);
    if (h.atkT >= 0) {
      h.atkT += dt / h.atkLen;
      if (h.atkT >= 1) h.atkT = -1;
    }
    if (h.spin > 0) {
      h.spin -= dt;
      h.spinTick -= dt;
      this.clearShots(h.x, h.z, 2.7, h.face, Math.PI * 2);
      if (h.spinTick <= 0) {
        h.spinTick = 0.17;
        audio.play('swing');
        this.fx.slash(h.x, h.z, h.t * 14, 2.7, 3.6, 0x7fe6e0, false);
        const hits = this.melee(2.7, Math.PI * 2, s.damage * 0.62 * s.skill, this.has('wall') ? -5 : 2.5, true);
        if (hits && this.has('wall')) h.hp = Math.min(s.maxHp, h.hp + s.maxHp * 0.006 * Math.min(5, hits));
      }
      if (this.has('wall'))
        for (const f of this.foes) {
          const d = Math.hypot(f.x - h.x, f.z - h.z);
          if (d > 1.6 && d < 5.5 && !f.script) this.dungeon.slide(f, ((h.x - f.x) / d) * 4 * dt, ((h.z - f.z) / d) * 4 * dt, Math.min(f.r, 0.48), f.def.fly);
        }
      if (h.spin <= 0 && this.has('avalanche')) this.quake(3.6, s.damage * s.skill * 2.2, 1);
    }
    if (inp.take('potion')) this.drink();
    this.updateCandles(dt);

    for (const e of this.embers) {
      e.a += dt * 2.9;
      const x = h.x + Math.sin(e.a) * 1.75;
      const z = h.z + Math.cos(e.a) * 1.75;
      if (Math.random() < dt * 40) this.fx.bit({ x, y: 0.7, z, vx: 0, vy: 0.5, vz: 0, size: 0.16, life: 0.35, max: 0.35, gravity: 0 }, 0xff8a2a, 2);
      this.fx.bit({ x, y: 0.7, z, vx: 0, vy: 0, vz: 0, size: 0.34, life: 0.03, max: 0.015, gravity: 0 }, 0xffc05a, 2.2);
      for (const f of this.foes)
        if (f.orbitHit <= 0 && Math.hypot(f.x - x, f.z - z) < f.r + 0.35) {
          f.orbitHit = 0.5;
          this.hurtFoe(f, s.damage * 0.5, { quiet: true });
        }
    }

    // Close shots the hero is rolling through.
    const lead = auto ? 0 : Math.min(al, 9) * 0.13;
    this.view.focus.lerp(tmp.set(h.x + h.aimX * lead, 0.6, h.z + h.aimZ * lead), 1 - Math.exp(-dt * 9));
  }

  private get kind(): WeaponKind {
    return this.save.equip.weapon?.kind ?? kindsOf(this.save.id)[0];
  }

  private attack() {
    const h = this.hero;
    const s = this.stats;
    const kind = this.kind;
    const wait = WEAPONS[kind].rate / (s.aspd * (h.gale > 0 ? 1.4 : 1));
    h.face = Math.atan2(h.aimX, h.aimZ);
    h.swings++;
    h.atkT = 0;
    h.atkCd = wait;
    h.atkLen = Math.min(0.42, wait * 0.95);
    if (s.uniques.has('nova') && h.swings % 6 === 0)
      for (let i = 0; i < 10; i++) this.heroShot(h.face + (i / 10) * 6.283, { dmg: s.damage * 0.6 * procRate(kind), speed: 11, color: 0xffd45a, size: 0.17, life: 0.6 });
    if (kind === 'censer') this.breathe();
    else if (WEAPONS[kind].hero === 'warden') this.strikeCombo(kind, wait);
    else this.shoot(kind);
  }

  private strikeCombo(kind: WeaponKind, wait: number) {
    const h = this.hero;
    const s = this.stats;
    const grow = 1 + (this.save.talents.multi ?? 0) * 0.15;
    const proc = procRate(kind);
    if (h.comboT <= 0) h.combo = 0;
    const step = h.combo++ % (kind === 'hatchets' ? 4 : 3);
    const last = step === (kind === 'hatchets' ? 3 : 2);
    const heavy = last && this.has('heavy');
    const hard = heavy ? 1.45 : 1;
    const extra = heavy ? 0.5 : 0;
    if (last) h.atkCd = wait * (kind === 'pike' ? 1.4 : 1.5);
    h.atkLen = Math.min(0.42, h.atkCd * 0.95);
    h.comboT = h.atkCd + 0.5;
    h.flip = step % 2 === 1;
    audio.play('swing');
    const end = (dist: number) => {
      const x = h.x + Math.sin(h.face) * dist;
      const z = h.z + Math.cos(h.face) * dist;
      this.fx.wave(x, z, kind === 'maul' ? 1.9 : 1.2, 0xffc56a);
      this.fx.burst(x, 0.1, z, 0xb8a98a, 10, 4, 0.14);
      this.shake(kind === 'maul' ? 0.22 : 0.12);
      if (kind === 'maul') audio.play('slam');
      if (this.has('fault')) this.faultLine(kind === 'hatchets' ? 0.75 : 1);
    };
    if (kind === 'maul') {
      h.style = last ? 'slam' : 'swing';
      const reach = (last ? 2.75 + extra : 2.35) * grow;
      this.dungeon.slide(h, h.aimX * 0.22, h.aimZ * 0.22, HERO_R);
      this.after(h.atkLen * (last ? 0.42 : 0.16), () => {
        if (this.over) return;
        this.fx.slash(h.x, h.z, h.face, reach, last ? 2.7 : 2.4, last ? 0xffc56a : 0xa8f0ea, step === 1);
        this.clearShots(h.x, h.z, reach + 0.3, h.face, 2.6);
        this.melee(reach, last ? 2.7 : 2.4, s.damage * (last ? 1.9 * hard : 1.25), last ? 8 : 4, false);
        if (last) end(1.5);
      });
    } else if (kind === 'hatchets') {
      h.style = last ? 'slam' : 'chop';
      const reach = (last ? 2.1 + extra : 1.75) * grow;
      if (last) this.clearShots(h.x, h.z, 2, h.face, 2.4);
      this.lunge(last ? 1.2 : 0.14);
      this.after(h.atkLen * (last ? 0.4 : 0.2), () => {
        if (this.over) return;
        this.fx.slash(h.x, h.z, h.face, reach, 2, last ? 0xffc56a : 0xa8f0ea, h.flip, 0.12);
        if (last) this.fx.slash(h.x, h.z, h.face, reach, 2, 0xffc56a, !h.flip, 0.14);
        this.clearShots(h.x, h.z, reach + 0.4, h.face, 2.4);
        this.melee(reach, 2.2, s.damage * (last ? 1.35 * hard : 0.7), last ? 5 : 1.2, false, proc);
        if (last) end(1);
      });
    } else {
      h.style = 'thrust';
      const reach = (last ? 4.3 + extra : 3.6) * grow;
      if (last) {
        // Never leap into a shot that the thrust is about to clear.
        this.clearShots(h.x, h.z, 2.2, h.face, 1.2);
        this.lunge(1.3);
      }
      this.after(h.atkLen * 0.3, () => {
        if (this.over) return;
        const tip = { x: h.x + Math.sin(h.face) * reach, z: h.z + Math.cos(h.face) * reach };
        this.fx.zap([{ x: h.x + Math.sin(h.face) * 0.6, z: h.z + Math.cos(h.face) * 0.6 }, tip], last ? 0xffc56a : 0xa8f0ea);
        this.fx.burst(tip.x, 0.7, tip.z, last ? 0xffc56a : 0xa8f0ea, 4, 3, 0.1, 3, 1.5);
        this.clearShots(h.x, h.z, reach + 0.2, h.face, 0.9);
        this.thrust(reach, s.damage * (last ? 1.95 * hard : 1.3), last ? 6 : 3, proc);
        if (last) end(2.4);
      });
    }
  }

  /** Step towards the aim, but not through the enemy that is being hit. */
  private lunge(dist: number) {
    const h = this.hero;
    const { aimX, aimZ } = h;
    for (let i = 0; i < 6; i++)
      this.after(i * 0.016, () => {
        if (this.over || h.roll >= 0) return;
        if (this.foes.some((f) => !f.dead && Math.hypot(f.x - h.x, f.z - h.z) < f.r + 0.7 && (f.x - h.x) * aimX + (f.z - h.z) * aimZ > 0)) return;
        this.dungeon.slide(h, (aimX * dist) / 6, (aimZ * dist) / 6, HERO_R);
      });
  }

  /** Hits everything along a line ahead of the hero. */
  private thrust(reach: number, dmg: number, knock: number, proc: number) {
    const h = this.hero;
    const fx = Math.sin(h.face);
    const fz = Math.cos(h.face);
    for (const f of this.foes) {
      const dx = f.x - h.x;
      const dz = f.z - h.z;
      const along = dx * fx + dz * fz;
      if (along < -0.2 || along > reach + f.r || Math.abs(dx * fz - dz * fx) > 0.5 + f.r) continue;
      if (!this.dungeon.sees(h.x, h.z, f.x, f.z)) continue;
      this.hurtFoe(f, dmg, { knock, fx: h.x, fz: h.z, proc });
    }
    for (let d = 1; d <= reach; d++) this.breakCrates(h.x + fx * d, h.z + fz * d, 0.3);
  }

  private breathe() {
    const h = this.hero;
    const s = this.stats;
    const reach = 3.6 * (1 + (this.save.talents.multi ?? 0) * 0.15);
    const fx = Math.sin(h.face);
    const fz = Math.cos(h.face);
    h.style = 'breathe';
    audio.play('flame', 0.12);
    for (let i = 0; i < 9; i++) {
      const a = h.face + (Math.random() - 0.5) * 1;
      const v = reach * (1 + Math.random() * 1.6);
      const d = 0.6 + Math.random() * reach * 0.55;
      this.fx.bit(
        { x: h.x + Math.sin(a) * d, y: 0.75, z: h.z + Math.cos(a) * d, vx: Math.sin(a) * v, vy: Math.random() * 1.2, vz: Math.cos(a) * v, size: 0.12 + d * 0.07 + Math.random() * 0.1, life: 0.32, max: 0.32, gravity: -1 },
        [0xffd45a, 0xff8a2a, 0xff5a1f][i % 3],
        1.7,
      );
    }
    if (h.swings % 3 === 0) this.fx.light(h.x + fx * 1.6, 0.9, h.z + fz * 1.6, FIRE, 16, 0.4);
    for (const f of this.foes) {
      const dx = f.x - h.x;
      const dz = f.z - h.z;
      const d = Math.hypot(dx, dz);
      if (d - f.r > reach || (d > 0.7 && Math.abs(angleDiff(Math.atan2(dx, dz), h.face)) > 0.55 + f.r / d) || !this.dungeon.sees(h.x, h.z, f.x, f.z)) continue;
      this.hurtFoe(f, s.damage * 0.52, { knock: 0.5, fx: h.x, fz: h.z, quiet: true, proc: procRate('censer') });
      if (!f.dead) this.ignite(f, s.damage * 0.3);
    }
    this.breakCrates(h.x + fx * 1.5, h.z + fz * 1.5, 0.8);
  }

  private shoot(kind: WeaponKind) {
    const h = this.hero;
    const s = this.stats;
    const n = 1 + (this.save.talents.multi ?? 0);
    const proc = procRate(kind);
    const far = this.has('longdraw');
    const drill = this.has('drill') ? 1 : 0;
    const big = this.save.id === 'thornshot' && this.has('deadeye') && h.swings % 5 === 0;
    let color = 0xffe2a0;
    h.style = kind === 'ringblade' ? 'throw' : this.save.id === 'thornshot' ? 'shoot' : 'cast';
    if (kind === 'crossbow') this.dungeon.slide(h, -h.aimX * 0.18, -h.aimZ * 0.18, HERO_R);
    audio.play(kind === 'crossbow' ? 'heavy' : kind === 'ringblade' ? 'swing' : kind === 'wand' ? 'shot' : kind === 'staff' ? 'cast' : 'bow');
    for (let i = 0; i < n; i++) {
      const a = h.face + (i - (n - 1) / 2) * (kind === 'ringblade' ? 0.3 : 0.13);
      const huge = big && i === 0;
      const boost = huge ? { crit: true, pierce: 99 } : {};
      const side = i ? 0.6 : huge ? 2 : 1;
      if (kind === 'bow')
        this.heroShot(huge ? h.face : a, { dmg: s.damage * side, speed: huge ? 22 : far ? 20 : 18, color: huge ? 0xfff6c8 : color, size: huge ? 0.36 : 0.17, life: huge || far ? 0.8 : 0.62, bolt: true, arrow: true, pierce: drill, ...boost });
      else if (kind === 'crossbow')
        this.heroShot(huge ? h.face : a, { dmg: s.damage * 2.5 * side, speed: 26, color: huge ? 0xfff6c8 : 0xffc56a, size: huge ? 0.5 : 0.3, life: far ? 0.62 : 0.5, bolt: true, arrow: true, pierce: 2 + drill, knock: 8, proc, ...boost });
      else if (kind === 'ringblade') this.throwBlade(a, s.damage * 0.86 * side * (drill ? 1.25 : 1), huge, far, proc);
      else if (kind === 'wand')
        this.heroShot(a + (Math.random() - 0.5) * 0.16, { dmg: s.damage * (i ? 0.36 : 0.6), speed: 13, color: (color = 0xffa04a), size: 0.14, life: 0.62, seek: 9, ember: true, proc });
      else this.heroShot(a, { dmg: s.damage * (i ? 0.7 : 1.25), speed: 12.5, color: (color = 0xff8a2a), size: 0.24, life: 0.75, blast: 1.25 });
    }
    this.fx.burst(h.x + h.aimX * 0.6, 0.8, h.z + h.aimZ * 0.6, color, kind === 'crossbow' ? 7 : 3, 2, 0.09, 2, 1.6);
  }

  private throwBlade(a: number, dmg: number, huge: boolean, far: boolean, proc: number) {
    const shot = this.heroShot(a, { dmg, speed: 15, color: 0xffe2a0, size: huge ? 0.75 : 0.42, life: 4, pierce: 9999, arrow: true, crit: huge, proc });
    shot.out = far ? 0.46 : 0.36;
    shot.mesh = weaponMesh('ringblade', RARITIES[this.save.equip.weapon?.rarity ?? 0].hex, this.propMat);
    shot.mesh.scale.setScalar(huge ? 1.9 : 1.1);
    shot.mesh.position.set(shot.x, shot.y, shot.z);
    this.extras.add(shot.mesh);
  }

  private heroShot(
    a: number,
    o: { speed: number } & Pick<Shot, 'dmg' | 'color' | 'size' | 'life'> & Partial<Pick<Shot, 'bolt' | 'blast' | 'pierce' | 'skill' | 'crit' | 'arrow' | 'knock' | 'proc' | 'seek' | 'ember'>>,
  ): Shot {
    const h = this.hero;
    const { speed, ...rest } = o;
    const vx = Math.sin(a);
    const vz = Math.cos(a);
    const shot: Shot = {
      x: h.x + vx * 0.35, y: 0.75, z: h.z + vz * 0.35, vx: vx * speed, vz: vz * speed,
      bolt: false, foe: false, pierce: 0, hit: new Set(), blast: 0, homing: 0, skill: false, from: { x: h.x, z: h.z }, ...rest,
    };
    this.shots.push(shot);
    return shot;
  }

  private cast(i: 0 | 1, aimDist: number) {
    const h = this.hero;
    const s = this.stats;
    const def = HEROES[this.save.id].skills[i];
    if (h.cds[i] > 0 || h.spin > 0) return;
    if (h.mp < def.cost) {
      this.ev.damage(h.x, 1.9, h.z, 'No mana', 'info');
      audio.play('deny', 0.3);
      return;
    }
    if (s.uniques.has('echo') && Math.random() < 0.3) h.cds[i] = 0.35;
    else {
      h.mp -= def.cost;
      h.cds[i] = def.cooldown * s.cooldown;
    }
    const power = s.damage * s.skill;
    h.face = Math.atan2(h.aimX, h.aimZ);
    h.atkT = 0;
    h.atkLen = 0.4;
    h.atkCd = Math.max(h.atkCd, 0.3);
    // Ground skills land where the player points, up to a fixed reach.
    const reach = Math.min(aimDist, 8.5);
    const tx = h.x + h.aimX * reach;
    const tz = h.z + h.aimZ * reach;
    const key = `${this.save.id}${i}`;
    if (key === 'warden0') {
      h.style = 'slam';
      this.after(0.16, () => {
        this.quake(4, power * 2.9, 1.2);
        if (this.has('rooted')) {
          h.shield = s.maxHp * 0.2;
          h.shieldT = 6;
        }
        if (this.has('aftershock')) this.after(0.5, () => !this.over && this.quake(5.4, power * 1.7, 0.8));
      });
    } else if (key === 'warden1') {
      h.spin = this.has('avalanche') ? 2.6 : 1.6;
      h.spinTick = 0;
    } else if (key === 'thornshot0') {
      h.style = 'shoot';
      audio.play('bow');
      const n = 9 + 2 * (this.save.talents.multi ?? 0);
      const fan = () => {
        const face = Math.atan2(h.aimX, h.aimZ);
        for (let k = 0; k < n; k++)
          this.heroShot(face + (k - (n - 1) / 2) * 0.1, { dmg: power * 1.05, speed: 17, color: 0xb8ff8a, size: 0.19, life: 0.6, bolt: true, arrow: true, pierce: 9, skill: true });
      };
      fan();
      if (this.has('secondfan'))
        this.after(0.24, () => {
          if (this.over) return;
          audio.play('bow');
          fan();
        });
      this.fx.light(h.x, 1, h.z, 0xb8ff8a, 22);
      this.shake(0.15);
    } else if (key === 'thornshot1') {
      h.style = 'cast';
      audio.play('cast');
      this.bramble(tx, tz, power);
      if (this.has('thicket'))
        [...this.foes]
          .filter((f) => !f.dead && Math.hypot(f.x - tx, f.z - tz) > 1.5)
          .sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))
          .slice(0, 2)
          .forEach((f) => this.bramble(f.x, f.z, power * 0.7));
    } else if (key === 'emberwright0') {
      h.style = 'cast';
      audio.play('boom');
      const ring = (turn: number) => {
        for (let k = 0; k < 14; k++)
          this.heroShot(h.face + turn + (k / 14) * 6.283, { dmg: power * 1.35, speed: 10, color: 0xff6a1f, size: 0.27, life: 0.75, blast: 1.35, skill: true });
      };
      ring(0);
      if (this.has('doublering'))
        this.after(0.3, () => {
          if (this.over) return;
          audio.play('boom');
          ring(Math.PI / 14);
        });
      this.fx.wave(h.x, h.z, 2.4, 0xff8a2a);
      this.fx.light(h.x, 1, h.z, 0xff8a2a, 18, 0.35);
      this.shake(0.25);
    } else {
      h.style = 'cast';
      audio.play('cast');
      this.fx.warn(tx, tz, 3.4, 0xffa03a, 0.7, () => {
        this.shake(0.8);
        this.blast(tx, tz, 3.4, power * 5.2, 0xff8a2a, true, true);
        this.fx.burst(tx, 0.3, tz, 0xffd45a, 40, 9, 0.2, 9, 2);
        if (this.has('shower'))
          for (let k = 0; k < 4; k++) {
            const a = k * 1.571 + 0.785;
            const x = tx + Math.sin(a) * 2.9;
            const z = tz + Math.cos(a) * 2.9;
            this.after(k * 0.13, () => this.fx.warn(x, z, 1.9, 0xffa03a, 0.35, () => this.blast(x, z, 1.9, power * 1.7, FIRE, true, true)));
          }
      });
      for (let k = 0; k < 14; k++)
        this.after(k * 0.05, () => {
          const y = 11 * (1 - k / 14) + 0.4;
          this.fx.bit({ x: tx, y, z: tz, vx: 0, vy: 0, vz: 0, size: 0.95, life: 0.16, max: 0.16, gravity: 0 }, 0xffb03a, 2.6);
          this.fx.burst(tx, y, tz, 0xff6a1f, 4, 2, 0.24, 1, 2);
        });
    }
  }

  private has(id: NodeId): boolean {
    return this.save.path.includes(id);
  }

  private quake(r: number, dmg: number, stun: number) {
    const h = this.hero;
    this.fx.wave(h.x, h.z, r, 0xffc56a, 0.45);
    this.fx.wave(h.x, h.z, r * 0.7, 0xfff0c0, 0.35);
    this.fx.burst(h.x, 0.1, h.z, 0xb8a98a, 30, 7, 0.17);
    this.fx.light(h.x, 1, h.z, 0xffc56a, 40, 0.35);
    this.shake(0.55);
    audio.play('slam');
    this.clearShots(h.x, h.z, r, 0, Math.PI * 2);
    for (const f of this.foes)
      if (Math.hypot(f.x - h.x, f.z - h.z) < r + f.r) this.hurtFoe(f, dmg, { knock: 9, fx: h.x, fz: h.z, stun, skill: true });
    this.breakCrates(h.x, h.z, r);
  }

  /** Rock bursts marching away from the hero; stops at walls. */
  private faultLine(power: number) {
    const { x, z, face } = this.hero;
    const hit = new Set<Foe>();
    for (let i = 0; i < 6; i++) {
      const px = x + Math.sin(face) * (2.6 + i * 1.05);
      const pz = z + Math.cos(face) * (2.6 + i * 1.05);
      if (this.dungeon.solid(px, pz, true)) break;
      this.after(i * 0.05, () => {
        this.fx.burst(px, 0.15, pz, 0xe0a860, 9, 5, 0.2);
        this.fx.wave(px, pz, 1, 0xffc56a, 0.25);
        for (const f of this.foes)
          if (!hit.has(f) && Math.hypot(f.x - px, f.z - pz) < 1 + f.r) {
            hit.add(f);
            this.hurtFoe(f, this.stats.damage * 1.3 * power, { knock: 5, fx: x, fz: z });
          }
        this.breakCrates(px, pz, 0.8);
      });
    }
  }

  private bramble(x: number, z: number, power: number) {
    const roots = this.has('deeproots');
    const r = roots ? 3.85 : 2.9;
    this.fx.warn(x, z, r, THORN, 0.3, () => {
      for (let k = 0; k < 9; k++)
        this.after(k * 0.28, () => {
          this.fx.burst(x + (Math.random() - 0.5) * r, 0.1, z + (Math.random() - 0.5) * r, THORN, 9, 4, 0.16);
          this.fx.wave(x, z, r, 0x8fe06a, 0.28);
          audio.play('hit');
          for (const f of this.foes)
            if (Math.hypot(f.x - x, f.z - z) < r + f.r) {
              f.slow = Math.max(f.slow, 0.7);
              this.hurtFoe(f, power * 0.62, { skill: true, quiet: true, stun: roots && k === 0 ? 1.1 : 0 });
              if (this.has('barbs') && !f.dead) this.ignite(f, this.stats.damage * 0.45, THORN);
            }
          this.breakCrates(x, z, r);
        });
    });
  }

  private syncCandles() {
    const want = this.has('twinwick') ? 2 : this.has('wick') ? 1 : 0;
    while (this.candles.length > want) this.candles.pop()!.mesh.removeFromParent();
    while (this.candles.length < want) {
      const mesh = new THREE.Mesh(candleGeo(), this.propMat);
      mesh.castShadow = true;
      mesh.position.set(this.hero.x, 1.2, this.hero.z);
      this.extras.add(mesh);
      this.candles.push({ mesh, cd: 0.4 * this.candles.length });
    }
  }
  private updateCandles(dt: number) {
    const h = this.hero;
    this.candles.forEach((c, i) => {
      const p = c.mesh.position;
      const a = h.face + (i ? -2.2 : 2.2);
      p.lerp(tmp.set(h.x + Math.sin(a) * 1.05, 1.15 + Math.sin(h.t * 3 + i * 2) * 0.12, h.z + Math.cos(a) * 1.05), 1 - Math.exp(-dt * 7));
      if (Math.random() < dt * 12) this.fx.bit({ x: p.x, y: p.y + 0.55, z: p.z, vx: 0, vy: 0.8, vz: 0, size: 0.08, life: 0.4, max: 0.4, gravity: 0 }, 0xffc05a, 2);
      c.cd -= dt;
      if (c.cd > 0) return;
      let best: Foe | null = null;
      let bd = 8.5;
      for (const f of this.foes) {
        const d = Math.hypot(f.x - p.x, f.z - p.z);
        if (d < bd && !f.invulnerable && this.dungeon.sees(p.x, p.z, f.x, f.z)) {
          bd = d;
          best = f;
        }
      }
      c.cd = best ? (this.has('vigil') ? 0.45 : 0.9) : 0.15;
      if (!best) return;
      c.mesh.rotation.y = Math.atan2(best.x - p.x, best.z - p.z);
      this.shots.push({
        x: p.x, y: 0.9, z: p.z, vx: ((best.x - p.x) / bd) * 13, vz: ((best.z - p.z) / bd) * 13,
        size: 0.16, color: 0xffd98a, bolt: false, dmg: this.stats.damage * 0.55, life: 0.9, foe: false,
        pierce: 0, hit: new Set(), blast: 0, homing: 0, skill: false, slow: this.has('melt'),
      });
      audio.play('shot', 0.12);
    });
  }

  /** Ground that hurts: thorn traps and fire trails. */
  private updatePatches(dt: number) {
    for (const p of this.patches) {
      p.t -= dt;
      p.tick -= dt;
      if (Math.random() < dt * 22) {
        const a = Math.random() * 6.283;
        const d = Math.sqrt(Math.random()) * p.r;
        this.fx.bit({ x: p.x + Math.sin(a) * d, y: 0.1, z: p.z + Math.cos(a) * d, vx: 0, vy: 1.1, vz: 0, size: 0.17, life: 0.5, max: 0.5, gravity: 0 }, p.color, 1.6);
      }
      if (p.tick > 0) continue;
      p.tick = 0.4;
      this.fx.wave(p.x, p.z, p.r, p.color, 0.4);
      for (const f of this.foes) {
        if (f.dead || Math.hypot(f.x - p.x, f.z - p.z) > p.r + f.r) continue;
        if (p.slow) f.slow = Math.max(f.slow, p.slow);
        this.hurtFoe(f, p.dps * 0.4, { quiet: true, plain: true });
        if (!f.dead) this.ignite(f, this.stats.damage * 0.3, p.color);
      }
    }
    this.patches = this.patches.filter((p) => p.t > 0);
  }

  drink() {
    const h = this.hero;
    if (h.potions <= 0 || h.hp >= this.stats.maxHp) {
      audio.play('deny', 0.2);
      return;
    }
    h.potions--;
    this.heal(this.stats.maxHp * 0.45);
    h.mp = Math.min(this.stats.maxMp, h.mp + this.stats.maxMp * 0.3);
    this.fx.burst(h.x, 0.6, h.z, 0x7dff9a, 16, 2.5, 0.12, -2, 1.6);
    audio.play('potion');
  }
  heal(n: number) {
    const h = this.hero;
    const got = Math.round(Math.min(n, this.stats.maxHp - h.hp));
    if (got <= 0) return;
    h.hp += got;
    this.ev.damage(h.x, 1.8, h.z, `+${got}`, 'heal');
  }

  private melee(reach: number, arc: number, dmg: number, knock: number, skill: boolean, proc = 1): number {
    const h = this.hero;
    let hits = 0;
    for (const f of this.foes) {
      const dx = f.x - h.x;
      const dz = f.z - h.z;
      const d = Math.hypot(dx, dz);
      if (d - f.r > reach) continue;
      if (arc < 6 && d > 0.7 && Math.abs(angleDiff(Math.atan2(dx, dz), h.face)) > arc / 2 + f.r / d) continue;
      hits++;
      this.hurtFoe(f, dmg, { knock, fx: h.x, fz: h.z, skill, proc });
    }
    this.breakCrates(h.x + (arc < 6 ? h.aimX : 0), h.z + (arc < 6 ? h.aimZ : 0), reach * (arc < 6 ? 0.75 : 1));
    return hits;
  }

  private clearShots(x: number, z: number, r: number, face: number, arc: number) {
    for (const s of this.shots) {
      if (!s.foe || s.life <= 0) continue;
      const dx = s.x - x;
      const dz = s.z - z;
      if (Math.hypot(dx, dz) > r || (arc < 6 && Math.abs(angleDiff(Math.atan2(dx, dz), face)) > arc / 2)) continue;
      if (this.has('grudge')) {
        this.hero.grudge = Math.min(10, this.hero.grudge + 1);
        this.hero.grudgeT = 4;
      }
      if (this.has('return')) this.sendBack(s);
      else s.life = 0;
      this.fx.burst(s.x, s.y, s.z, s.color, 4, 3, 0.1, 3, 1.5);
      audio.play('parry', 0.06);
      this.grazed();
    }
  }
  /** The shot changes sides and heads for the closest enemy, or back where it came from. */
  private sendBack(s: Shot) {
    let a = Math.atan2(-s.vx, -s.vz);
    let bd = 9;
    for (const f of this.foes) {
      const d = Math.hypot(f.x - s.x, f.z - s.z);
      if (d < bd) {
        bd = d;
        a = Math.atan2(f.x - s.x, f.z - s.z);
      }
    }
    Object.assign(s, { foe: false, vx: Math.sin(a) * 13, vz: Math.cos(a) * 13, homing: 0, dmg: this.stats.damage * 0.9, life: 1, color: 0x8ff0e6, skill: false, hit: new Set() });
  }
  private grazed() {
    if (this.stats.uniques.has('rebound')) this.hero.mp = Math.min(this.stats.maxMp, this.hero.mp + 2);
  }

  hurtHero(raw: number, fromX: number, fromZ: number) {
    const h = this.hero;
    if (h.inv > 0 || this.over || h.hp <= 0) return;
    const ward = this.save.talents.ward ?? 0;
    if (ward && h.ward <= 0) {
      h.ward = 18 - ward * 4;
      h.inv = 0.6;
      this.ev.damage(h.x, 1.9, h.z, 'Blocked', 'info');
      this.fx.wave(h.x, h.z, 1.5, 0x8fd8ff);
      audio.play('parry');
      return;
    }
    let n = damageTaken(raw * (h.spin > 0 ? 0.6 : this.kind === 'censer' && h.atkT >= 0 ? 0.75 : 1), this.stats.armor);
    if (h.shield > 0) {
      const held = Math.min(h.shield, n);
      h.shield -= held;
      n = Math.round(n - held);
      if (n <= 0) {
        h.inv = 0.4;
        this.ev.damage(h.x, 1.9, h.z, 'Shield', 'info');
        this.fx.wave(h.x, h.z, 1.4, 0xffd98a);
        audio.play('parry');
        return;
      }
    }
    h.hp -= n;
    if (h.hp <= 0 && h.vigil && this.has('vigil')) {
      h.vigil = false;
      h.hp = this.stats.maxHp * 0.35;
      this.ev.toast('Last Vigil', '#ffd98a');
      this.shots = this.shots.filter((s) => !s.foe);
      this.blast(h.x, h.z, 4, this.stats.damage * 3, FIRE, true);
      h.inv = 1.6;
      return;
    }
    h.inv = 0.55;
    h.hurt = 0.16;
    this.ev.damage(h.x, 1.8, h.z, `-${n}`, 'hurt');
    this.fx.burst(h.x, 0.8, h.z, 0xff4a4a, 10, 4, 0.12);
    this.shake(0.4);
    this.view.flash.set(0.8, 0.06, 0.1, 0.55);
    audio.play('hurt');
    const l = Math.hypot(h.x - fromX, h.z - fromZ) || 1;
    this.dungeon.slide(h, ((h.x - fromX) / l) * 0.35, ((h.z - fromZ) / l) * 0.35, HERO_R);
    if (this.stats.uniques.has('thorns')) this.blast(h.x, h.z, 2.6, this.stats.damage * 1.6, 0x9aff6a, false);
    if (h.hp <= 0) {
      h.hp = 0;
      this.over = true;
      this.shots = this.shots.filter((s) => !s.foe);
      this.freeze = 0.25;
      audio.play('death');
      audio.setMusic(-1);
      this.fx.burst(h.x, 0.8, h.z, 0xffc88a, 40, 6, 0.16, 6, 1.6);
      this.after(1.3, () => this.ev.died());
    }
  }

  private poseHero() {
    const h = this.hero;
    const r = this.rig;
    r.root.position.set(h.x, 0, h.z);
    r.root.rotation.y = h.face;
    if (this.over) {
      r.root.rotation.z += (1.45 - r.root.rotation.z) * 0.12;
      return;
    }
    r.root.rotation.z = 0;
    animate(r, {
      t: h.t,
      run: h.run,
      attack: h.spin > 0 ? 0.5 : h.atkT,
      style: h.spin > 0 ? 'spin' : h.style,
      flip: h.flip,
      roll: h.roll,
    });
    r.mat.emissive.setHex(h.hurt > 0 ? 0xff5555 : 0x000000);
    r.root.visible = h.inv <= 0 || h.roll >= 0 || h.hurt > 0 || Math.sin(h.t * 45) > -0.3;
  }

  private shake(n: number) {
    this.view.shake = Math.min(1, Math.max(this.view.shake, n));
  }

  // ---------------------------------------------------------------- foes

  spawnFoe(id: FoeId, x: number, z: number, elite = false): Foe {
    const def = FOES[id];
    const rig = foeRig(id);
    const boss = def.ai === 'boss';
    if (elite) rig.root.scale.multiplyScalar(1.35);
    const max = Math.round(def.hp * foeHpScale(this.depth) * (elite ? 3.2 : 1));
    const f: Foe = {
      id, def, rig, x, z, kx: 0, kz: 0,
      r: def.r * (elite ? 1.3 : 1),
      hp: max, max,
      dmg: def.dmg * foeDmgScale(this.depth) * (elite ? 1.3 : 1),
      elite, face: 0.8, t: Math.random() * 9, cd: 0.5 + Math.random() * def.rate,
      wind: 0, windMax: 1, act: 0, ax: 0, az: 1, stun: 0, slow: 0, burn: 0, burnDps: 0, burnTick: 0, burnColor: FIRE, mark: 0,
      flash: 0, run: 0, dead: false, orbitHit: 0, wait: boss ? 1.6 : 0, mode: 'hold', invulnerable: false,
      recover: 0, move: 'hit', phase: 1, pull: 0,
    };
    if (boss) f.script = bossScript(this, f);
    this.scene.add(rig.root);
    this.foes.push(f);
    this.fx.burst(x, 0.5, z, biomeAt(this.depth).torch, 12, 3.5, 0.13, 5, 1.4);
    return f;
  }
  private removeFoe(f: { rig: Rig }) {
    f.rig.root.removeFromParent();
    f.rig.mat.dispose();
  }

  /** Telegraph, then spawn. */
  summon(id: FoeId, x: number, z: number, elite = false) {
    this.pending++;
    this.fx.warn(x, z, elite ? 1 : 0.65, elite ? 0xffc040 : 0xff5a6a, 0.75, () => {
      this.pending--;
      this.spawnFoe(id, x, z, elite);
    });
  }

  foeShot(f: { x: number; z: number; dmg: number }, angle: number, speed: number, color: number, size = 0.23, homing = 0, r = 0.4) {
    this.shots.push({
      x: f.x + Math.sin(angle) * r, y: 0.75, z: f.z + Math.cos(angle) * r,
      vx: Math.sin(angle) * speed, vz: Math.cos(angle) * speed,
      size, color, bolt: false, dmg: f.dmg, life: 5, foe: true, pierce: 0, hit: new Set(), blast: 0, homing, skill: false,
    });
  }

  private updateFlow(dt: number) {
    const w = this.flow;
    w.t -= dt;
    const r = this.active;
    if (!r || w.t > 0) return;
    w.t = 0.22;
    w.x0 = r.x - r.hw;
    w.z0 = r.z - r.hh;
    w.w = r.hw * 2 + 1;
    w.h = r.hh * 2 + 1;
    if (w.d.length !== w.w * w.h) w.d = new Int16Array(w.w * w.h);
    w.d.fill(999);
    const sx = Math.max(0, Math.min(w.w - 1, Math.round(this.hero.x) - w.x0));
    const sz = Math.max(0, Math.min(w.h - 1, Math.round(this.hero.z) - w.z0));
    const queue = [sx + sz * w.w];
    w.d[queue[0]] = 0;
    for (let i = 0; i < queue.length; i++) {
      const c = queue[i];
      const x = c % w.w;
      const z = (c - x) / w.w;
      for (const [dx, dz] of DIRS) {
        const nx = x + dx;
        const nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= w.w || nz >= w.h) continue;
        const n = nx + nz * w.w;
        if (w.d[n] !== 999 || this.dungeon.at(nx + w.x0, nz + w.z0) !== T_FLOOR) continue;
        w.d[n] = w.d[c] + 1;
        queue.push(n);
      }
    }
  }
  private flowDir(f: Foe): [number, number] {
    const w = this.flow;
    const x = Math.round(f.x) - w.x0;
    const z = Math.round(f.z) - w.z0;
    let best = 999;
    let to: [number, number] | null = null;
    for (const [dx, dz] of DIRS) {
      const nx = x + dx;
      const nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= w.w || nz >= w.h) continue;
      const v = w.d[nx + nz * w.w];
      if (v < best) {
        best = v;
        to = [nx + w.x0 - f.x, nz + w.z0 - f.z];
      }
    }
    if (!to) return [0, 0];
    const l = Math.hypot(to[0], to[1]) || 1;
    return [to[0] / l, to[1] / l];
  }

  private updateFoe(f: Foe, dt: number) {
    if (f.dead) return;
    const h = this.hero;
    f.orbitHit -= dt;
    f.flash -= dt;
    if (f.burn > 0) {
      f.burn -= dt;
      f.burnTick -= dt;
      if (Math.random() < dt * 14) this.fx.bit({ x: f.x + (Math.random() - 0.5) * f.r, y: 0.6 + Math.random(), z: f.z + (Math.random() - 0.5) * f.r, vx: 0, vy: 1.2, vz: 0, size: 0.13, life: 0.4, max: 0.4, gravity: 0 }, f.burnColor, 2);
      if (f.burnTick <= 0) {
        f.burnTick = 0.5;
        this.hurtFoe(f, f.burnDps * 0.5, { quiet: true, plain: true });
        if (f.dead) return;
      }
    }
    f.slow -= dt;
    f.mark -= dt;
    if (f.mark > 0 && Math.random() < dt * 12) this.fx.bit({ x: f.x, y: 1.9 * f.rig.root.scale.y, z: f.z, vx: 0, vy: 0.2, vz: 0, size: 0.18, life: 0.2, max: 0.2, gravity: 0 }, 0xff5a5a, 1.8);
    const slow = f.slow > 0 ? (f.script ? 0.8 : 0.5) : 1;
    f.t += dt * slow;
    const dx = h.x - f.x;
    const dz = h.z - f.z;
    const dist = Math.hypot(dx, dz) || 0.01;
    let vx = 0;
    let vz = 0;
    const kd = Math.exp(-dt * 8);
    f.kx *= kd;
    f.kz *= kd;
    if (f.stun > 0) {
      f.stun -= dt;
      f.wind = 0;
      f.act = 0;
    } else if (this.over) {
      f.wind = f.act = 0;
    } else if (f.script) {
      if (f.phase === 1 && f.hp <= f.max / 2 && !f.leap) this.enrage(f);
      f.wait -= dt;
      if (f.wait <= 0) {
        const n = f.script.next();
        f.wait = n.done ? 1 : n.value;
      }
      if (f.wind > 0 && (f.wind -= dt) <= 0) f.recover = RECOVER;
      if (f.pull > 0) {
        f.pull -= dt;
        const v = Math.min(1, dist / 3) * 3.4;
        if (h.roll < 0 && dist > f.r + 0.6) this.dungeon.slide(h, (-dx / dist) * v * dt, (-dz / dist) * v * dt, HERO_R);
        const a = Math.random() * 6.283;
        this.fx.bit({ x: f.x + Math.sin(a) * 7, y: 0.4 + Math.random(), z: f.z + Math.cos(a) * 7, vx: -Math.sin(a) * 13, vy: 0, vz: -Math.cos(a) * 13, size: 0.13, life: 0.45, max: 0.45, gravity: 0 }, 0xffb060, 1.6);
      }
      const sp = f.def.speed * slow;
      if (f.leap) {
        const l = f.leap;
        l.t = Math.min(1, l.t + dt / l.len);
        f.x = l.x0 + (l.x1 - l.x0) * l.t;
        f.z = l.z0 + (l.z1 - l.z0) * l.t;
      } else if (f.mode === 'dash') {
        vx = f.ax * 12;
        vz = f.az * 12;
      } else {
        f.face += angleDiff(Math.atan2(dx, dz), f.face) * Math.min(1, dt * 6);
        if (f.mode === 'chase' && dist > f.r + 0.8) {
          vx = (dx / dist) * sp;
          vz = (dz / dist) * sp;
        } else if (f.mode === 'orbit') {
          const pull = dist > 6 ? 0.8 : dist < 4 ? -0.8 : 0;
          vx = ((dz / dist) + (dx / dist) * pull) * sp;
          vz = ((-dx / dist) + (dz / dist) * pull) * sp;
        }
      }
      if (!f.leap && !(f.phase > 1 && f.invulnerable) && dist < f.r + HERO_R + 0.1) this.hurtHero(f.dmg * (f.mode === 'dash' ? 1.2 : 0.4), f.x, f.z);
    } else [vx, vz] = this.think(f, dt * slow, dx / dist, dz / dist, dist, slow);

    const moving = Math.hypot(vx, vz);
    f.run += (Math.min(1, moving / 2) - f.run) * Math.min(1, dt * 10);
    // Push apart so a crowd stays readable.
    for (const o of this.foes) {
      if (o === f || o.dead) continue;
      const ox = f.x - o.x;
      const oz = f.z - o.z;
      const min = f.r + o.r;
      const d = Math.hypot(ox, oz);
      if (d < min && d > 0.001) {
        const p = ((min - d) / d) * 5 * (f.script ? 0.1 : 1);
        vx += ox * p;
        vz += oz * p;
      }
    }
    const hit = this.dungeon.slide(f, (vx + f.kx) * dt, (vz + f.kz) * dt, Math.min(f.r, 0.48), f.def.fly || !!f.script);
    if (hit && f.act > 0 && f.def.ai === 'charge') {
      f.act = 0;
      f.stun = 0.7;
      this.fx.burst(f.x + f.ax * f.r, 0.5, f.z + f.az * f.r, 0xb8a98a, 10, 4);
      this.shake(0.18);
      audio.play('slam');
    }

    const root = f.rig.root;
    let air = 0;
    if (f.leap) {
      air = Math.sin(f.leap.t * Math.PI) * 5;
      if (f.leap.t >= 1) f.leap = undefined;
    }
    root.position.set(f.x, air, f.z);
    root.rotation.y = f.face;
    if (f.recover > 0) f.recover -= dt;
    const winding = f.wind > 0;
    animate(f.rig, {
      t: f.t,
      run: f.act > 0 && f.def.ai === 'charge' ? 1.4 : f.run,
      attack: -1,
      style: 'bite',
      roll: -1,
    });
    foeMove(f.id, f.rig, winding ? Math.min(0.99, 1 - f.wind / f.windMax) : -1, f.act > 0 || f.mode === 'dash' ? 1 : f.recover / RECOVER, f.t, f.move);
    const e = f.rig.mat.emissive;
    if (f.flash > 0) e.setRGB(0.42, 0.4, 0.36);
    else if (winding && Math.sin(f.t * 40) > 0) e.setRGB(0.55, 0.12, 0.08);
    else if (f.slow > 0) e.setRGB(0.02, 0.1, 0.24);
    else if (f.elite) e.setRGB(0.2, 0.13, 0.02);
    else e.setRGB(0, 0, 0);
    if (f.stun > 0 && Math.random() < dt * 10) this.fx.bit({ x: f.x + Math.sin(f.t * 9) * 0.5, y: 2, z: f.z + Math.cos(f.t * 9) * 0.5, vx: 0, vy: 0, vz: 0, size: 0.13, life: 0.3, max: 0.3, gravity: 0 }, 0xffe06a, 1.6);
  }

  /** One regular enemy's decision; returns its velocity. */
  private think(f: Foe, dt: number, nx: number, nz: number, dist: number, slow: number): [number, number] {
    const def = f.def;
    const speed = def.speed * slow * (f.elite ? 1.1 : 1);
    const sees = this.dungeon.sees(f.x, f.z, this.hero.x, this.hero.z);
    const [gx, gz] = sees || def.fly ? [nx, nz] : this.flowDir(f);
    const turn = (x: number, z: number, k = 9) => (f.face += angleDiff(Math.atan2(x, z), f.face) * Math.min(1, dt * k));
    const windUp = (t: number) => {
      f.wind = f.windMax = t;
    };
    f.cd -= dt;

    if (f.wind > 0) {
      f.wind -= dt;
      if (def.ai !== 'charge') turn(nx, nz, 5);
      if (f.wind > 0) return [0, 0];
      f.recover = RECOVER;
      f.cd = def.rate * (0.85 + Math.random() * 0.3);
      if (def.ai === 'chase') {
        const a = angleDiff(Math.atan2(nx, nz), f.face);
        this.fx.slash(f.x, f.z, f.face, f.r + 1.15, 1.9, 0xff8a8a, false);
        audio.play('swing');
        if (dist < f.r + 1.35 && Math.abs(a) < 1.1) this.hurtHero(f.dmg, f.x, f.z);
        f.kx += Math.sin(f.face) * 4;
        f.kz += Math.cos(f.face) * 4;
      } else if (def.ai === 'charge') f.act = 0.62;
      else if (def.ai === 'swoop') {
        f.act = 0.5;
        f.ax = nx;
        f.az = nz;
      } else if (def.shot) {
        const s = def.shot;
        const n = s.count + (f.elite ? (def.ai === 'burst' ? 6 : 2) : 0);
        const base = Math.atan2(nx, nz);
        audio.play('shot');
        for (let i = 0; i < n; i++) {
          const a = def.ai === 'burst' ? base + (i / n) * 6.283 : base + (i - (n - 1) / 2) * (s.spread || 0.2);
          this.foeShot(f, a, s.speed, s.color, 0.22, s.homing);
        }
        if (def.ai === 'burst') this.fx.wave(f.x, f.z, 1.6, s.color);
      }
      return [0, 0];
    }

    if (f.act > 0) {
      f.act -= dt;
      const v = def.ai === 'charge' ? 11.5 : 9.5;
      if (dist < f.r + HERO_R + 0.12) this.hurtHero(f.dmg, f.x, f.z);
      if (Math.random() < dt * 30) this.fx.burst(f.x, 0.1, f.z, 0xb8a98a, 1, 1.5, 0.14, 2);
      return [f.ax * v, f.az * v];
    }

    switch (def.ai) {
      case 'chase':
        turn(gx, gz);
        if (dist < f.r + 0.95 && sees) {
          if (f.cd <= 0) windUp(0.38);
          return [0, 0];
        }
        return [gx * speed, gz * speed];
      case 'charge':
        turn(gx, gz, 6);
        if (f.cd <= 0 && dist < 8 && sees) {
          windUp(0.62);
          f.ax = nx;
          f.az = nz;
          f.face = Math.atan2(nx, nz);
          this.fx.lane(f.x, f.z, f.face, 7, f.r * 1.7, 0xff5a4a, 0.62);
          audio.play('warn', 0.1);
          return [0, 0];
        }
        return dist > f.r + 0.6 ? [gx * speed, gz * speed] : [0, 0];
      case 'swoop': {
        turn(nx, nz);
        if (f.cd <= 0 && dist < 5.5) {
          windUp(0.32);
          return [0, 0];
        }
        const side = Math.sin(f.t * 0.9 + f.max) > 0 ? 1 : -1;
        const pull = dist > 4.2 ? 1 : dist < 3 ? -0.9 : 0;
        return [(nx * pull + nz * side * 0.7) * speed, (nz * pull - nx * side * 0.7) * speed];
      }
      default: {
        turn(gx, gz);
        if (f.cd <= 0 && sees && dist < 11) {
          windUp(def.ai === 'burst' ? 0.7 : 0.42);
          return [0, 0];
        }
        if (def.ai === 'burst') return dist > 2.4 ? [gx * speed, gz * speed] : [0, 0];
        if (!sees || dist > 6.5) return [gx * speed, gz * speed];
        if (dist < 3.6) return [-nx * speed, -nz * speed];
        const side = Math.sin(f.t * 0.7 + f.max) > 0 ? 0.6 : -0.6;
        return [nz * side * speed, -nx * side * speed];
      }
    }
  }

  hurtFoe(
    f: Foe,
    raw: number,
    o: { knock?: number; fx?: number; fz?: number; stun?: number; skill?: boolean; quiet?: boolean; plain?: boolean; crit?: boolean; proc?: number } = {},
  ) {
    if (f.dead || f.invulnerable) return;
    const s = this.stats;
    const t = this.save.talents;
    const crit = !!o.crit || (!o.plain && Math.random() < s.crit);
    let boost = 1 + this.hero.grudge * 0.05;
    if (f.mark > 0) boost *= 1.25;
    if (this.has('shatter') && (f.stun > 0 || f.slow > 0)) boost *= 1.35;
    if (crit && this.has('mark')) {
      if (f.mark <= 0) this.fx.wave(f.x, f.z, 1.3, 0xff5a5a);
      f.mark = 4;
    }
    const n = Math.max(1, Math.round(raw * boost * (crit ? s.critMult : 1) * (0.92 + Math.random() * 0.16)));
    f.hp -= n;
    // Nobody skips the second half of a boss, however hard they hit.
    if (f.script && f.phase === 1) f.hp = Math.max(f.hp, Math.floor(f.max / 2) - 1);
    f.flash = 0.08;
    this.ev.damage(f.x + (Math.random() - 0.5) * 0.5, 1.5 * f.rig.root.scale.x, f.z, String(n), crit ? 'crit' : 'hit');
    const heavy = f.script ? 0.06 : f.elite ? 0.4 : 1;
    if (o.knock) {
      const dx = f.x - o.fx!;
      const dz = f.z - o.fz!;
      const l = Math.hypot(dx, dz) || 1;
      f.kx += (dx / l) * o.knock * heavy;
      f.kz += (dz / l) * o.knock * heavy;
    }
    if (o.stun && !f.script) f.stun = Math.max(f.stun, o.stun * (f.elite ? 0.5 : 1));
    if (!o.quiet) {
      this.fx.burst(f.x, 0.8, f.z, crit ? 0xffe06a : 0xffffff, crit ? 9 : 4, crit ? 6 : 4, 0.1, 8, 1.3);
      audio.play(crit ? 'crit' : 'hit');
      if (crit) {
        this.shake(0.14);
        this.freeze = Math.max(this.freeze, 0.03);
      }
    }
    if (!o.plain) {
      const p = o.proc ?? 1;
      if (t.chill && Math.random() < t.chill * 0.15 * p) f.slow = 2;
      if (t.kindle && Math.random() < t.kindle * 0.15 * p) this.ignite(f, s.damage * 0.5);
      if (t.arc && Math.random() < t.arc * 0.1 * p) {
        const chain: Foe[] = [f];
        const path = [{ x: f.x, z: f.z }];
        for (let i = 0; i < 3; i++) {
          const from = path[path.length - 1];
          const next = this.foes.filter((e) => !e.dead && !chain.includes(e) && Math.hypot(e.x - from.x, e.z - from.z) < 5)[0];
          if (!next) break;
          chain.push(next);
          path.push({ x: next.x, z: next.z });
        }
        this.fx.zap(path, 0x9fe0ff);
        for (const e of chain.slice(1)) this.hurtFoe(e, s.damage * 0.7, { plain: true, quiet: true });
      }
    }
    if (f.hp <= 0 && !f.dead) this.killFoe(f);
  }

  private ignite(f: Foe, dps: number, color = FIRE) {
    const hot = color === FIRE && this.has('hotwax') ? 1.7 : 1;
    f.burnDps = f.burn > 0 ? Math.max(dps * hot, f.burnDps) : dps * hot;
    f.burn = 3;
    f.burnColor = color;
  }

  private killFoe(f: Foe) {
    f.dead = true;
    this.kills++;
    const color = f.def.shot?.color ?? biomeAt(this.depth).torch;
    f.rig.root.visible = true;
    f.rig.root.position.y = 0;
    f.rig.mat.emissive.setRGB(0, 0, 0);
    this.corpses.push({ id: f.id, rig: f.rig, x: f.x, z: f.z, kx: f.kx * 0.6, kz: f.kz * 0.6, s: 0, len: DEATH_TIME[f.id] ?? 0.5, t: f.t, color, boss: !!f.script, size: f.rig.root.scale.x });
    this.fx.burst(f.x, 0.7, f.z, 0xffffff, 6, 4, 0.12, 8);
    audio.play('boom');
    this.gainXp(Math.round(f.def.xp * (f.elite ? 3 : 1) * (1 + 0.24 * (this.depth - 1))));
    if (f.burn > 0) {
      const { x, z, burnColor: color } = f;
      if (this.has('flashover') && color === FIRE) this.after(0.08, () => this.blast(x, z, 2.1, this.stats.damage * 1.2, FIRE, true));
      if (this.has('harvest') && color === THORN)
        this.after(0.08, () => {
          this.fx.wave(x, z, 2.6, THORN);
          this.fx.burst(x, 0.5, z, THORN, 18, 5, 0.17);
          for (const o of this.foes)
            if (!o.dead && Math.hypot(o.x - x, o.z - z) < 2.6 + o.r) {
              this.hurtFoe(o, this.stats.damage * 0.8, { plain: true, quiet: true });
              if (!o.dead) this.ignite(o, this.stats.damage * 0.45, THORN);
            }
        });
    }
    if (this.has('glow')) {
      const h = this.hero;
      h.mp = Math.min(this.stats.maxMp, h.mp + 4);
      h.hp = Math.min(this.stats.maxHp, h.hp + 2);
    }
    if (this.save.talents.leech) this.heal(this.save.talents.leech * 2);
    const luck = this.save.talents.fortune ?? 0;
    const coins = f.script ? 18 : f.elite ? 6 : Math.random() < 0.6 ? this.rng.int(1, 2) : 0;
    for (let i = 0; i < coins; i++) this.drop('coin', f.x, f.z, Math.round((2 + this.depth) * (1 + luck * 0.25)));
    if (Math.random() < 0.09) this.drop('hp', f.x, f.z, 0.1);
    if (Math.random() < 0.14) this.drop('mp', f.x, f.z, 0.2);
    if (f.elite) this.dropItem(f.x, f.z, Math.max(1, rollRarity(this.rng, 1 + luck * 0.5)));
    else if (!f.script && Math.random() < 0.035 + luck * 0.015) this.dropItem(f.x, f.z, rollRarity(this.rng, luck * 0.5));
    if (f.script) {
      this.boss = null;
      this.dim = 0;
      this.hotGround = [];
      for (const b of this.beams) this.dropBeam(b);
      this.beams = [];
      this.shake(1);
      this.freeze = 0.3;
      audio.play('roar');
      this.shots = this.shots.filter((s) => !s.foe);
      for (const o of this.foes) if (o !== f) this.after(0.05 + Math.random() * 0.4, () => !o.dead && this.killFoe(o));
    }
  }

  private gainXp(n: number) {
    const s = this.save;
    s.xp += n;
    while (s.xp >= xpForLevel(s.level)) {
      s.xp -= xpForLevel(s.level);
      s.level++;
      s.picks++;
      this.refreshStats();
      this.heal(this.stats.maxHp * 0.35);
      const h = this.hero;
      this.fx.wave(h.x, h.z, 3, 0xffe06a, 0.6);
      this.fx.burst(h.x, 0.5, h.z, 0xffe06a, 30, 4, 0.13, -3, 1.8);
      this.ev.toast(`Level ${s.level}${s.level % 2 ? '' : ' · path point'}`, '#ffe06a');
      audio.play('level');
    }
  }

  blast(x: number, z: number, r: number, dmg: number, color: number, burn: boolean, skill = false) {
    this.fx.wave(x, z, r, color);
    this.fx.burst(x, 0.5, z, color, Math.round(8 + r * 5), 3 + r, 0.17, 6, 1.7);
    this.fx.light(x, 1, z, color, 12 + r * 9, 0.3);
    audio.play('boom', 0.05);
    for (const f of this.foes)
      if (Math.hypot(f.x - x, f.z - z) < r + f.r) {
        this.hurtFoe(f, dmg, { knock: 3, fx: x, fz: z, skill, quiet: true });
        if (burn && !f.dead) this.ignite(f, this.stats.damage * 0.3);
      }
    this.breakCrates(x, z, r);
  }

  /** Enemy ground attack. */
  strike(x: number, z: number, r: number, dmg: number, color: number, delay: number, stays = 0) {
    this.fx.warn(x, z, r, color, delay, () => {
      if (stays && this.active) this.hotGround.push({ x, z, r, t: stays, dmg: dmg * 0.5, color });
      this.fx.wave(x, z, r * 1.1, color);
      this.fx.burst(x, 0.2, z, color, 18, 6, 0.18, 9, 1.4);
      this.shake(0.25);
      audio.play('boom', 0.05);
      if (Math.hypot(this.hero.x - x, this.hero.z - z) < r + HERO_R * 0.5) this.hurtHero(dmg, x, z);
    });
  }

  /** A straight line out of (x, z): shown first, then it hits all at once. */
  lash(x: number, z: number, a: number, most: number, width: number, dmg: number, color: number, delay: number) {
    const len = this.toWall(x, z, a, most);
    this.fx.lane(x, z, a, len, width, color, delay);
    this.after(delay, () => {
      const [sx, sz] = [Math.sin(a), Math.cos(a)];
      for (let d = 1; d < len; d += 0.8) this.fx.burst(x + sx * d, 0.1, z + sz * d, color, 3, 5, 0.2, 9, 1.4);
      this.shake(0.3);
      audio.play('slam', 0.05);
      const h = this.hero;
      const along = (h.x - x) * sx + (h.z - z) * sz;
      const off = Math.abs((h.x - x) * sz - (h.z - z) * sx);
      if (this.active && along > 0 && along < len && off < width / 2 + HERO_R * 0.4) this.hurtHero(dmg, h.x - sx, h.z - sz);
    });
  }
  /** A bar of light that turns with whoever holds it. */
  beam(from: Foe, a: number, spin: number, warm: number, t: number, color: number) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const mesh = new THREE.Mesh(geo('beam-bar', () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5)), mat);
    mesh.renderOrder = 3;
    this.extras.add(mesh);
    this.beams.push({ from, a, spin, warm, t: warm + t, mesh });
  }
  /** How far a line from (x, z) runs before it meets a wall. */
  private toWall(x: number, z: number, a: number, most: number): number {
    for (let d = 0.5; d < most; d += 0.25) if (this.dungeon.at(Math.round(x + Math.sin(a) * d), Math.round(z + Math.cos(a) * d)) === T_WALL) return d;
    return most;
  }
  private dropBeam(b: Beam) {
    b.mesh.removeFromParent();
    b.mesh.material.dispose();
  }
  /** Push the player away from a point, if near it. */
  shove(x: number, z: number, within: number, by: number) {
    const h = this.hero;
    const d = Math.hypot(h.x - x, h.z - z) || 1;
    if (d < within) this.dungeon.slide(h, ((h.x - x) / d) * by, ((h.z - z) / d) * by, HERO_R);
  }
  shakeBy(n: number) {
    this.shake(n);
  }
  clampTo(r: Room, x: number, z: number, gap: number) {
    return { x: Math.max(r.x - r.hw + gap, Math.min(r.x + r.hw - gap, x)), z: Math.max(r.z - r.hh + gap, Math.min(r.z + r.hh - gap, z)) };
  }

  private enrage(f: Foe) {
    f.phase = 2;
    f.invulnerable = true;
    f.rig.root.visible = true;
    f.wait = f.wind = f.pull = 0;
    f.script = rageScript(this, f);
    this.shots = this.shots.filter((s) => !s.foe);
    this.ev.toast(RAGE_LINE[f.id] ?? f.def.name, '#ff9a4a');
    if (f.id === 'palelight') this.dim = 1;
    this.shake(0.8);
    this.freeze = 0.2;
  }

  private updateHazards(dt: number) {
    const h = this.hero;
    for (const e of this.hotGround) {
      e.t -= dt;
      if (Math.random() < dt * 16) this.fx.bit({ x: e.x + (Math.random() - 0.5) * e.r, y: 0.08, z: e.z + (Math.random() - 0.5) * e.r, vx: 0, vy: 1.3, vz: 0, size: 0.17, life: 0.45, max: 0.45, gravity: 0 }, e.color, 1.8);
      if (Math.random() < dt * 5) this.fx.wave(e.x, e.z, e.r, e.color, 0.5);
      if (Math.hypot(h.x - e.x, h.z - e.z) < e.r) this.hurtHero(e.dmg, e.x, e.z);
    }
    this.hotGround = this.hotGround.filter((e) => e.t > 0);
    for (const b of this.beams) {
      b.warm -= dt;
      b.t -= dt;
      const hot = b.warm <= 0;
      if (hot) b.a += b.spin * dt;
      const [sx, sz] = [Math.sin(b.a), Math.cos(b.a)];
      const [x, z] = [b.from.x, b.from.z];
      const len = this.toWall(x, z, b.a, BEAM.len);
      const w = hot ? BEAM.width * Math.min(1, -b.warm * 6, b.t * 4) * (0.9 + Math.sin(this.time * 50) * 0.1) : 0.08;
      b.mesh.position.set(x + sx * b.from.r, 0.7, z + sz * b.from.r);
      b.mesh.rotation.y = b.a;
      b.mesh.scale.set(Math.max(0.01, w), Math.max(0.01, w), Math.max(0.1, len - b.from.r));
      b.mesh.material.opacity = hot ? 0.85 : 0.5;
      if (!hot || b.t < 0.15) continue;
      const along = (h.x - x) * sx + (h.z - z) * sz;
      const off = Math.abs((h.x - x) * sz - (h.z - z) * sx);
      if (along > 0 && along < len && off < BEAM.width / 2 + HERO_R * 0.5) this.hurtHero(b.from.dmg, h.x - sz * Math.sign(b.spin), h.z + sx * Math.sign(b.spin));
      if (Math.random() < dt * 40) {
        const d = Math.random() * len;
        this.fx.bit({ x: x + sx * d, y: 0.7, z: z + sz * d, vx: 0, vy: 1.5, vz: 0, size: 0.1, life: 0.4, max: 0.4, gravity: 0 }, 0xd8f6ff, 1.8);
      }
    }
    this.beams = this.beams.filter((b) => {
      if (b.t > 0 && !b.from.dead) return true;
      this.dropBeam(b);
      return false;
    });
    // The sun follows the boss's mood, slowly.
    const b = biomeAt(this.depth);
    const k = Math.min(1, dt * 2);
    this.sun.intensity += (b.sunPower * (1 - this.dim * 0.75) - this.sun.intensity) * k;
    this.hemi.intensity += (1.15 * (1 - this.dim * 0.5) - this.hemi.intensity) * k;
  }

  private updateCorpses(dt: number) {
    for (const c of this.corpses) {
      c.s += dt;
      c.t += dt;
      const kd = Math.exp(-dt * 6);
      this.dungeon.slide(c, c.kx * dt, c.kz * dt, 0.3, true);
      c.kx *= kd;
      c.kz *= kd;
      c.rig.root.position.set(c.x, 0, c.z);
      foeDeath(c.id, c.rig, c.s, c.len, c.t);
      // Gone in the last moment, just before the burst.
      c.rig.root.scale.setScalar(c.size * Math.max(0.01, Math.min(1, (1 - c.s / c.len) / 0.14)));
      if (c.boss && Math.random() < dt * 9) {
        const [ox, oz] = [(Math.random() - 0.5) * 2.4, (Math.random() - 0.5) * 2.4];
        this.fx.burst(c.x + ox, 0.6 + Math.random() * 1.8, c.z + oz, c.color, 12, 5, 0.16, 7, 1.7);
        this.fx.light(c.x + ox, 1.4, c.z + oz, c.color, 18, 0.25);
        this.shake(0.3);
        audio.play('boom', 0.12);
      }
      if (c.s < c.len) continue;
      this.fx.burst(c.x, 0.4, c.z, c.color, c.boss ? 90 : 14, c.boss ? 10 : 4.5, 0.16, 8, 1.4);
      if (c.boss) {
        this.fx.wave(c.x, c.z, 6, c.color, 0.6);
        this.fx.light(c.x, 1.4, c.z, c.color, 60, 0.7);
        this.shake(1);
        audio.play('slam');
      }
      this.removeFoe(c);
    }
    this.corpses = this.corpses.filter((c) => c.s < c.len);
  }

  // ---------------------------------------------------------------- shots, crates

  private updateShots(dt: number) {
    const h = this.hero;
    for (const s of this.shots) {
      if (s.life <= 0) continue;
      s.life -= dt;
      if (s.homing > 0) {
        const want = Math.atan2(h.x - s.x, h.z - s.z);
        const now = Math.atan2(s.vx, s.vz);
        const turn = Math.max(-s.homing * dt, Math.min(s.homing * dt, angleDiff(want, now)));
        const v = Math.hypot(s.vx, s.vz);
        s.vx = Math.sin(now + turn) * v;
        s.vz = Math.cos(now + turn) * v;
      }
      if (s.seek) this.seek(s, dt);
      if (s.out !== undefined) {
        const was = s.out;
        s.out -= dt;
        if (s.out < 0) {
          // Every enemy can be cut once more on the way home.
          if (was >= 0) s.hit.clear();
          const d = Math.hypot(h.x - s.x, h.z - s.z);
          if (d < 0.6 || this.over) {
            s.life = 0;
            continue;
          }
          s.vx = ((h.x - s.x) / d) * 17;
          s.vz = ((h.z - s.z) / d) * 17;
        }
        s.mesh!.position.set(s.x, s.y, s.z);
        s.mesh!.rotation.y += dt * 26;
      }
      const steps = Math.ceil((Math.hypot(s.vx, s.vz) * dt) / 0.35);
      for (let i = 0; i < steps && s.life > 0; i++) {
        s.x += (s.vx * dt) / steps;
        s.z += (s.vz * dt) / steps;
        if (this.dungeon.solid(s.x, s.z)) {
          this.breakCrates(s.x, s.z, s.foe ? 0 : 0.4);
          if (s.out !== undefined) {
            // A blade bounces home from a wall, and slips past corners on the way.
            if (s.out >= 0) {
              s.out = 0;
              s.x -= (s.vx * dt) / steps;
              s.z -= (s.vz * dt) / steps;
              this.fx.burst(s.x, s.y, s.z, s.color, 4, 3, 0.09, 6, 1.4);
              break;
            }
            continue;
          }
          this.endShot(s);
          break;
        }
        if (s.foe) {
          if (Math.hypot(s.x - h.x, s.z - h.z) < s.size * 0.8 + HERO_R * 0.8) {
            if (h.roll >= 0) {
              if (!s.skill) {
                s.skill = true;
                this.grazed();
              }
            } else if (h.inv <= 0) {
              this.hurtHero(s.dmg, s.x - s.vx, s.z - s.vz);
              s.life = 0;
            }
          }
        } else
          for (const f of this.foes) {
            if (f.dead || s.hit.has(f) || Math.hypot(f.x - s.x, f.z - s.z) > f.r + s.size + 0.12) continue;
            s.hit.add(f);
            if (!s.blast) {
              const far = s.arrow && s.from && this.has('longdraw') && Math.hypot(s.x - s.from.x, s.z - s.from.z) > 4.5;
              if (s.slow) f.slow = Math.max(f.slow, 1.5);
              this.hurtFoe(f, s.dmg * (far ? 1.3 : 1), { knock: s.knock ?? 2.4, fx: s.x - s.vx, fz: s.z - s.vz, skill: s.skill, crit: s.crit, proc: s.proc });
              if (s.ember && !f.dead) this.ignite(f, this.stats.damage * 0.3);
              if (s.arrow && this.has('barbs') && !f.dead) this.ignite(f, this.stats.damage * 0.45, THORN);
            }
            if (s.pierce-- <= 0) {
              this.endShot(s);
              break;
            }
          }
      }
      if (s.life <= 0 && !s.foe && s.blast && !s.hit.has(NONE)) this.endShot(s);
      if (!s.foe && s.blast && Math.random() < dt * 40) this.fx.bit({ x: s.x, y: s.y, z: s.z, vx: 0, vy: 0.4, vz: 0, size: 0.16, life: 0.3, max: 0.3, gravity: 0 }, 0xff6a1f, 2);
    }
    for (const s of this.shots) if (s.life <= 0) s.mesh?.removeFromParent();
    this.shots = this.shots.filter((s) => s.life > 0);
  }
  private seek(s: Shot, dt: number) {
    const now = Math.atan2(s.vx, s.vz);
    let best = 0;
    let bd = 6;
    for (const f of this.foes) {
      const d = Math.hypot(f.x - s.x, f.z - s.z);
      const off = angleDiff(Math.atan2(f.x - s.x, f.z - s.z), now);
      if (f.dead || f.invulnerable || d > bd || Math.abs(off) > 1.2) continue;
      bd = d;
      best = off;
    }
    const a = now + Math.max(-s.seek! * dt, Math.min(s.seek! * dt, best));
    const v = Math.hypot(s.vx, s.vz);
    s.vx = Math.sin(a) * v;
    s.vz = Math.cos(a) * v;
  }
  private endShot(s: Shot) {
    s.life = 0;
    if (s.blast && !s.hit.has(NONE)) {
      s.hit.add(NONE);
      this.blast(s.x, s.z, s.blast, s.dmg, s.color, true, s.skill);
    } else this.fx.burst(s.x, s.y, s.z, s.color, 4, 3, 0.09, 6, 1.4);
  }

  private breakCrates(x: number, z: number, r: number) {
    if (r <= 0) return;
    const n = Math.ceil(r);
    const cx = Math.round(x);
    const cz = Math.round(z);
    for (let tz = cz - n; tz <= cz + n; tz++)
      for (let tx = cx - n; tx <= cx + n; tx++) {
        if (this.dungeon.at(tx, tz) !== T_CRATE || Math.hypot(tx - x, tz - z) > r + 0.6) continue;
        this.dungeon.put(tx, tz, T_FLOOR);
        const key = tx + tz * 1000;
        this.crates.get(key)?.removeFromParent();
        this.crates.delete(key);
        this.fx.burst(tx, 0.4, tz, 0xa8743f, 12, 4.5, 0.17);
        audio.play('hit');
        const roll = Math.random();
        if (roll < 0.35) this.drop('coin', tx, tz, 2 + this.depth);
        else if (roll < 0.42) this.drop('hp', tx, tz, 0.1);
        else if (roll < 0.52) this.drop('mp', tx, tz, 0.2);
      }
  }

  // ---------------------------------------------------------------- loot and rooms

  private drop(kind: DropKind, x: number, z: number, value: number, item?: Item) {
    let mesh: THREE.Object3D;
    if (item) mesh = lootMesh(item, this.propMat);
    else {
      mesh = new THREE.Mesh(dropGeo(kind), this.propMat);
      mesh.castShadow = true;
    }
    mesh.position.set(x, 0.4, z);
    this.extras.add(mesh);
    const a = Math.random() * 6.283;
    const v = item ? 1.6 : 1 + Math.random() * 2.2;
    this.drops.push({ kind, x, z, y: 0.5, vy: 4.5, vx: Math.sin(a) * v, vz: Math.cos(a) * v, t: 0, value, item, mesh });
  }
  /** Half of all weapons are the kind in hand, so a favourite keeps getting upgrades. */
  private roll(level: number, rarity: number, isNew = false): Item {
    const { id, kinds } = this.save;
    const missing = kindsOf(id).filter((k) => !kinds.includes(k));
    if (isNew && missing.length) return rollItem(this.rng, id, level, rarity, 'weapon', this.rng.pick(missing));
    return rollItem(this.rng, id, level, rarity, undefined, this.rng.chance(0.5) ? this.kind : undefined);
  }
  private found(it: Item, note = '') {
    this.ev.toast(`${it.name}${note}`, RARITIES[it.rarity].color);
    if (!it.kind || this.save.kinds.includes(it.kind)) return;
    this.save.kinds.push(it.kind);
    this.ev.toast(`New weapon type: ${WEAPONS[it.kind].noun}`, '#ffe06a');
  }
  private dropItem(x: number, z: number, rarity: number, isNew = false) {
    this.drop('item', x, z, 0, this.roll(Math.max(1, this.depth + this.rng.int(0, 1)), rarity, isNew));
    if (rarity >= 3) audio.play('rare');
  }

  private updateDrops(dt: number) {
    const h = this.hero;
    const pull = 2.6 + (this.active ? 0 : 5);
    for (const d of this.drops) {
      d.t += dt;
      const dist = Math.hypot(h.x - d.x, h.z - d.z);
      if (d.y > 0 || d.vy > 0) {
        d.vy -= 16 * dt;
        d.y = Math.max(0, d.y + d.vy * dt);
        this.dungeon.slide(d, d.vx * dt, d.vz * dt, 0.15);
      } else if (!d.item && d.t > 0.4 && dist < pull && !this.over) {
        const v = 5 + d.t * 6;
        d.x += ((h.x - d.x) / dist) * v * dt;
        d.z += ((h.z - d.z) / dist) * v * dt;
      }
      d.mesh.position.set(d.x, d.y + 0.12 + Math.sin(d.t * 4) * 0.05, d.z);
      d.mesh.rotation.y = d.t * 2.4;
      if (d.t < 0.45 || dist > 0.75 || this.over) continue;
      if (d.kind === 'coin') {
        this.save.gold += d.value;
        if (this.stats.uniques.has('hoard')) h.hp = Math.min(this.stats.maxHp, h.hp + 1);
        audio.play('coin', 0.05);
      } else if (d.kind === 'hp') {
        this.heal(this.stats.maxHp * d.value);
        audio.play('orb');
      } else if (d.kind === 'mp') {
        h.mp = Math.min(this.stats.maxMp, h.mp + this.stats.maxMp * d.value);
        audio.play('orb');
      } else if (d.item) {
        if (this.save.bag.length >= BAG_SIZE) {
          if (!d.nagged) this.ev.toast('Bag is full', '#ff8a8a');
          d.nagged = true;
          continue;
        }
        this.save.bag.push(d.item);
        const better = itemScore(d.item) > itemScore(this.save.equip[d.item.slot]);
        this.found(d.item, better ? ' ▲' : '');
        audio.play('item');
        this.ev.save();
      }
      d.t = -1;
      d.mesh.removeFromParent();
    }
    this.drops = this.drops.filter((d) => d.t !== -1);
  }

  private addChest(x: number, z: number, tier: number) {
    const mesh = new THREE.Group();
    const base = new THREE.Mesh(chestGeo(tier), this.propMat);
    const lid = new THREE.Mesh(lidGeo(tier), this.propMat);
    lid.position.set(0, LID_AT.y, LID_AT.z);
    base.castShadow = lid.castShadow = true;
    mesh.add(base, lid);
    mesh.position.set(x, 0, z);
    mesh.rotation.y = Math.PI / 4;
    this.extras.add(mesh);
    this.chests.push({ x, z, tier, open: -1, lid, mesh });
    this.fx.burst(x, 0.5, z, 0xffe06a, 20, 4, 0.12, 5, 1.6);
  }

  private stockShop(r: Room) {
    const keeper = new THREE.Mesh(peddlerGeo(), this.propMat);
    keeper.position.set(r.x - 2.2, 0, r.z - 2.2);
    keeper.rotation.y = Math.PI / 4;
    keeper.castShadow = keeper.receiveShadow = true;
    this.extras.add(keeper);
    this.dungeon.put(r.x - 2, r.z - 2, T_PROP);
    const spots = [[-2, 1], [0, -0.2], [1, -2]];
    for (let i = 0; i < 4; i++) {
      const [x, z] = i < 3 ? [r.x + spots[i][0], r.z + spots[i][1]] : [r.x + 2, r.z + 1.6];
      const item = i < 3 ? this.roll(this.depth + 1, Math.max(1, rollRarity(this.rng, 1))) : undefined;
      const mesh = item ? lootMesh(item, this.propMat) : new THREE.Mesh(potionGeo(), this.propMat);
      mesh.position.set(x, 0.35, z);
      const mat = new THREE.Mesh(rugGeo(), this.propMat);
      mat.position.set(x, 0, z);
      this.extras.add(mesh, mat);
      this.wares.push({ x, z, item, price: item ? itemPrice(item) : 12 + 6 * this.depth, sold: false, mesh });
    }
  }

  private updateObjects(dt: number) {
    const h = this.hero;
    this.prompt = null;
    for (const c of this.chests) {
      if (c.open < 0 && Math.hypot(c.x - h.x, c.z - h.z) < 1.25 && !this.over) {
        c.open = 0;
        audio.play('chest');
        this.fx.light(c.x, 1.2, c.z, 0xffe06a, 30, 0.8);
        this.fx.burst(c.x, 0.7, c.z, 0xffe06a, 24, 4, 0.12, 5, 1.8);
        const luck = c.tier + (this.save.talents.fortune ?? 0) * 0.5;
        const n = [Math.random() < 0.45 ? 1 : 0, 1, 2][c.tier];
        for (let i = 0; i < n; i++) this.dropItem(c.x, c.z, Math.max(c.tier === 2 && i === 0 ? 2 : c.tier ? 1 : 0, rollRarity(this.rng, luck)), c.tier === 2 && i === 0);
        for (let i = 0; i < 3 + c.tier * 3; i++) this.drop('coin', c.x, c.z, 2 + this.depth);
        if (Math.random() < 0.5) this.drop('hp', c.x, c.z, 0.12);
        this.drop('mp', c.x, c.z, 0.25);
      }
      if (c.open >= 0 && c.open < 1) {
        c.open = Math.min(1, c.open + dt * 4);
        c.lid.rotation.x = -1.9 * c.open;
      }
    }
    const used = !this.over && this.input.take('use');
    for (const w of this.wares) {
      if (w.sold) continue;
      w.mesh.rotation.y += dt * 1.4;
      if (Math.hypot(w.x - h.x, w.z - h.z) > 1) continue;
      this.prompt = { text: w.item ? 'Buy' : 'Buy a potion', item: w.item, price: w.price };
      if (!used) continue;
      if (this.save.gold < w.price) {
        this.ev.toast('Not enough gold', '#ff8a8a');
        audio.play('deny');
      } else if (w.item && this.save.bag.length >= BAG_SIZE) {
        this.ev.toast('Bag is full', '#ff8a8a');
        audio.play('deny');
      } else {
        this.save.gold -= w.price;
        if (w.item) {
          this.save.bag.push(w.item);
          this.found(w.item);
          w.sold = true;
          w.mesh.removeFromParent();
        } else h.potions = Math.min(9, h.potions + 1);
        audio.play('coin');
        audio.play('item');
        this.ev.save();
      }
    }
    if (this.portal) {
      const p = this.portal;
      p.mesh.children[0].rotation.y += dt * 1.6;
      p.mesh.scale.setScalar(Math.min(1, p.mesh.scale.x + dt * 2));
      if (Math.random() < dt * 25) {
        const a = Math.random() * 6.283;
        this.fx.bit({ x: p.x + Math.sin(a), y: 0.1, z: p.z + Math.cos(a), vx: 0, vy: 2, vz: 0, size: 0.1, life: 0.8, max: 0.8, gravity: 0 }, 0xffd45a, 2);
      }
      if (Math.hypot(p.x - h.x, p.z - h.z) < 1.2) {
        this.prompt = { text: 'Go deeper' };
        if (used) this.ev.floorCleared();
      }
    }
  }

  private updateRooms() {
    const h = this.hero;
    const here = this.dungeon.roomAt(h.x, h.z);
    if (here) here.seen = true;
    if (!this.active) {
      const r = this.dungeon.roomAt(h.x, h.z, 1.3);
      if (r && r.state === 'idle' && !this.over) this.openFight(r);
      return;
    }
    if (this.foes.length || this.pending || this.boss) return;
    const next = this.waves.shift();
    if (next) this.sendWave(this.active, next);
    else this.endFight(this.active);
  }

  private openFight(r: Room) {
    r.state = 'active';
    this.active = r;
    this.flow.t = 0;
    this.updateFlow(0);
    for (const g of r.gates) {
      this.dungeon.setGate(g, true);
      this.level.gates.get(g)!.target = 0;
    }
    audio.play('gate');
    audio.setMusic(biomeIndex(this.depth), true);
    if (r.type === 'boss') {
      const id = biomeAt(this.depth).boss;
      this.boss = this.spawnFoe(id, r.x, r.z);
      this.ev.banner(FOES[id].name, 'Guardian of this place');
      audio.play('roar');
      this.shake(0.7);
      return;
    }
    const pool = biomeAt(this.depth).foes;
    const waves = r.type === 'fight' ? 2 : 3;
    const local = (this.depth - 1) % 3;
    for (let i = 0; i < waves; i++) {
      let budget = Math.min(14, 4 + this.depth * 0.7 + i * 0.8);
      const list: FoeId[] = [];
      while (budget > 0.9 && list.length < 11) {
        // The heavy foe of each biome only shows up from its second floor on.
        const id = this.rng.weighted([[pool[0], 5], [pool[1], 3.2], [pool[2], local || this.depth > 3 ? 1.7 : 0.5]] as const);
        if (FOES[id].cost > budget + 0.8) continue;
        budget -= FOES[id].cost;
        list.push(id);
      }
      this.waves.push(list);
    }
    this.sendWave(r, this.waves.shift()!, r.type === 'elite');
  }

  private sendWave(r: Room, list: FoeId[], elite = false) {
    list.forEach((id, i) => {
      const p = this.freeSpot(r, 4);
      this.pending++;
      this.after(i * 0.07, () => {
        this.pending--;
        this.summon(id, p.x, p.z, elite && i === 0);
      });
    });
    audio.play('warn');
  }

  freeSpot(r: Room, away: number): { x: number; z: number } {
    for (let i = 0; i < 60; i++) {
      const x = this.rng.int(r.x - r.hw + 1, r.x + r.hw - 1);
      const z = this.rng.int(r.z - r.hh + 1, r.z + r.hh - 1);
      if (this.dungeon.at(x, z) !== T_FLOOR || Math.hypot(x - this.hero.x, z - this.hero.z) <= away) continue;
      // Never inside a pocket closed off by crates and pillars.
      if (this.flow.d[x - this.flow.x0 + (z - this.flow.z0) * this.flow.w] < 999) return { x, z };
    }
    return { x: r.x, z: r.z };
  }

  private endFight(r: Room) {
    r.state = 'clear';
    this.active = null;
    this.shots = this.shots.filter((s) => !s.foe);
    for (const g of r.gates) {
      this.dungeon.setGate(g, false);
      this.level.gates.get(g)!.target = 1;
    }
    audio.play('clear');
    audio.setMusic(biomeIndex(this.depth));
    const end = r.type === 'exit' || r.type === 'boss';
    this.addChest(r.x + (end ? -2 : 0), r.z + (end ? -2 : 0), r.type === 'boss' ? 2 : r.type === 'elite' ? 1 : 0);
    if (end) {
      const mesh = new THREE.Group();
      const ring = new THREE.Mesh(portalGeo(), this.propMat);
      mesh.add(ring);
      mesh.position.set(r.x, 0, r.z);
      mesh.scale.setScalar(0.05);
      this.extras.add(mesh);
      this.portal = { x: r.x, z: r.z, mesh };
      audio.play('portal');
    }
    this.ev.save();
  }
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** Marks a shot whose blast already went off. */
const NONE = {} as Foe;
const tmp = new THREE.Vector3();

export function angleDiff(a: number, b: number): number {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

const dropGeo = (k: DropKind) => (k === 'coin' ? coinGeo() : k === 'hp' ? heartGeo() : manaGeo());

function lootMesh(it: Item, mat: THREE.Material): THREE.Object3D {
  const { hex } = RARITIES[it.rarity];
  const g = new THREE.Group();
  const icon = it.kind ? weaponMesh(it.kind, hex, mat) : new THREE.Mesh(lootGeo(it.slot as 'helm' | 'armor' | 'charm', it.rarity, hex), mat);
  if (it.kind) {
    icon.scale.setScalar(0.75);
    icon.position.y *= 0.75;
  }
  icon.castShadow = true;
  g.add(icon);
  if (it.rarity >= 1) {
    const beam = new THREE.Mesh(
      geo('beam', () => new THREE.CylinderGeometry(0.1, 0.24, 3.4, 8, 1, true).translate(0, 1.7, 0)),
      beamMat(hex),
    );
    beam.renderOrder = 2;
    g.add(beam);
  }
  return g;
}
const beams = new Map<number, THREE.Material>();
function beamMat(hex: number): THREE.Material {
  let m = beams.get(hex);
  if (!m) beams.set(hex, (m = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })));
  return m;
}
