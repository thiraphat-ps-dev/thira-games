import * as THREE from 'three';
import { audio } from '../engine/audio';
import type { Input } from '../engine/input';
import type { PixelRenderer } from '../engine/pixel-renderer';
import { Rng } from '../engine/rng';
import { GLOW, Vox, voxelMaterial } from '../engine/voxel';
import { BIOMES, biomeAt, biomeIndex, foeDmgScale, foeHpScale, FOES, HEROES, isBossFloor, xpForLevel, type FoeDef } from './content';
import { Dungeon, T_CRATE, T_FLOOR, T_PROP, type Room } from './dungeon';
import { Fx, type ShotView } from './fx';
import { itemPrice, itemScore, RARITIES, rollItem, rollRarity, type Item } from './items';
import { LevelMesh } from './level-mesh';
import { animate, foeRig, geo, heroRig, VOXEL, type FoeId, type HeroId, type Rig } from './models';
import { bossScript } from './bosses';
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
  flash: number;
  run: number;
  dead: boolean;
  orbitHit: number;
  /** Bosses only. */
  script?: Generator<number, void, unknown>;
  wait: number;
  mode: 'hold' | 'chase' | 'orbit' | 'dash';
  invulnerable: boolean;
}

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
    atkCd: 0, atkT: -1, atkLen: 0.3, combo: 0, comboT: 0, style: 'swing' as 'swing' | 'slam' | 'shoot' | 'cast',
    roll: -1, rollCd: 0, dx: 0, dz: 0, inv: 0, spin: 0, spinTick: 0,
    cds: [0, 0], potions: 3, ward: 0, gale: 0, swings: 0, hurt: 0, aimX: 0, aimZ: 1,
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
  private campRigs: { rig: Rig; id: HeroId }[] = [];
  private embers: { a: number }[] = [];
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
  enterCamp(selected: HeroId) {
    this.camp = true;
    this.over = false;
    this.build(1, 20240);
    this.rig?.root.removeFromParent();
    const r = this.dungeon.rooms[0];
    this.hero.x = r.x;
    this.hero.z = r.z;
    const fire = new THREE.Mesh(
      geo('campfire', () =>
        new Vox(13, 12, 13)
          .ball(6, 0, 6, 6.4, 1, 6.4, 0x6d6b5b)
          .box(3, 1, 5, 9, 2, 6, 0x5a3b25)
          .box(5, 1, 3, 6, 3, 9, 0x6b4630)
          .ball(6, 3, 6, 2.8, 3, 2.8, 0xff7a22 + GLOW)
          .box(5, 5, 5, 7, 8, 7, 0xffa83a + GLOW)
          .box(6, 8, 6, 6, 10, 6, 0xffe08a + GLOW)
          .build(VOXEL, [6.5, 0, 6.5]),
      ),
      this.propMat,
    );
    fire.position.set(r.x, 0, r.z);
    this.extras.add(fire);
    const spots: Record<HeroId, [number, number]> = { warden: [-0.9, 1.7], thornshot: [1.7, -0.9], emberwright: [-1.3, -1.3] };
    for (const id of Object.keys(spots) as HeroId[]) {
      const rig = heroRig(id);
      this.scene.add(rig.root);
      const [x, z] = spots[id];
      rig.root.position.set(r.x + x, 0, r.z + z);
      this.campRigs.push({ rig, id });
    }
    this.view.focus.set(r.x + this.campShift, 0.7, r.z + this.campShift);
    this.selectCamp(selected);
    audio.setMusic(3);
  }
  /** Lifts the fire clear of the hero panel, which is taller on phones. */
  private get campShift(): number {
    return this.view.cssH > this.view.cssW ? 5 : 1.5;
  }
  selectCamp(id: HeroId) {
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
    this.rig = heroRig(this.save.id, RARITIES[this.save.equip.weapon?.rarity ?? 0].hex);
    if (!this.camp) this.scene.add(this.rig.root);
  }
  refreshStats() {
    this.stats = deriveStats(this.save);
    this.hero.hp = Math.min(this.hero.hp, this.stats.maxHp);
    this.hero.mp = Math.min(this.hero.mp, this.stats.maxMp);
    const n = this.save.talents.embers ? this.save.talents.embers + 1 : 0;
    this.embers = Array.from({ length: n }, (_, i) => ({ a: (i / n) * 6.283 }));
  }

  enterFloor(depth: number) {
    this.build(depth, this.rng.int(1, 2 ** 31 - 1));
    this.save.best = Math.max(this.save.best, depth);
    const h = this.hero;
    const s = this.dungeon.rooms[0];
    Object.assign(h, { x: s.x, z: s.z, atkCd: 0, atkT: -1, roll: -1, rollCd: 0, inv: 1, spin: 0, cds: [0, 0], gale: 0 });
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
      animate(c.rig, { t, run: 0, attack: on ? Math.min(1, (t % 2.6) / 0.6) % 1 || -1 : -1, style: c.id === 'thornshot' ? 'shoot' : c.id === 'warden' ? 'swing' : 'cast', roll: -1 });
      p.y = on ? Math.abs(Math.sin(t * 4)) * 0.1 : 0;
    }
    if (Math.random() < dt * 14)
      this.fx.bit({ x: x + (Math.random() - 0.5) * 0.4, y: 0.8, z: z + (Math.random() - 0.5) * 0.4, vx: Math.random() - 0.5, vy: 1.6, vz: Math.random() - 0.5, size: 0.08, life: 1.4, max: 1.4, gravity: -0.4 }, 0xffa03a, 2);
    this.view.focus.lerp(tmp.set(x + this.campShift, 0.7, z + this.campShift), Math.min(1, dt * 4));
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
    this.lantern.intensity = this.camp ? 11 : 16;
    if (this.camp) this.lantern.position.set(this.hero.x, 1.9, this.hero.z);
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
    }
    if (h.roll >= 0) {
      h.roll += dt / DODGE;
      const v = 12.5 * (1 - h.roll * 0.45);
      this.dungeon.slide(h, h.dx * v * dt, h.dz * v * dt, HERO_R);
      h.face = Math.atan2(h.dx, h.dz);
      if (h.roll >= 1) h.roll = -1;
    } else {
      const slowed = h.atkT >= 0 && h.spin <= 0 ? (this.save.id === 'warden' ? 0.55 : 0.72) : 1;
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
        this.melee(2.7, Math.PI * 2, s.damage * 0.62 * s.skill, 2.5, true);
      }
    }
    if (inp.take('potion')) this.drink();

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

  private attack() {
    const h = this.hero;
    const s = this.stats;
    const def = HEROES[this.save.id];
    const speed = s.aspd * (h.gale > 0 ? 1.4 : 1);
    const multi = this.save.talents.multi ?? 0;
    h.face = Math.atan2(h.aimX, h.aimZ);
    h.swings++;
    if (s.uniques.has('nova') && h.swings % 6 === 0)
      for (let i = 0; i < 10; i++) this.heroShot(h.face + (i / 10) * 6.283, { dmg: s.damage * 0.6, speed: 11, color: 0xffd45a, size: 0.17, life: 0.6 });

    if (this.save.id === 'warden') {
      if (h.comboT <= 0) h.combo = 0;
      const step = h.combo % 3;
      const last = step === 2;
      h.combo++;
      h.style = last ? 'slam' : 'swing';
      h.atkCd = (def.rate * (last ? 1.5 : 1)) / speed;
      h.atkLen = Math.min(0.42, h.atkCd * 0.95);
      h.comboT = h.atkCd + 0.5;
      h.atkT = 0;
      const reach = (last ? 2.75 : 2.35) * (1 + multi * 0.15);
      audio.play('swing');
      this.dungeon.slide(h, h.aimX * 0.22, h.aimZ * 0.22, HERO_R);
      this.after(h.atkLen * (last ? 0.42 : 0.16), () => {
        if (this.over) return;
        this.fx.slash(h.x, h.z, h.face, reach, last ? 2.7 : 2.4, last ? 0xffc56a : 0xa8f0ea, step === 1);
        this.clearShots(h.x, h.z, reach + 0.3, h.face, 2.6);
        this.melee(reach, last ? 2.7 : 2.4, s.damage * (last ? 1.9 : 1.25), last ? 8 : 4, false);
        if (last) {
          const x = h.x + Math.sin(h.face) * 1.5;
          const z = h.z + Math.cos(h.face) * 1.5;
          this.fx.wave(x, z, 1.9, 0xffc56a);
          this.fx.burst(x, 0.1, z, 0xb8a98a, 10, 4, 0.14);
          this.shake(0.22);
          audio.play('slam');
        }
      });
    } else {
      h.atkCd = def.rate / speed;
      h.atkLen = Math.min(0.3, h.atkCd * 0.95);
      h.atkT = 0;
      const n = 1 + multi;
      const bow = this.save.id === 'thornshot';
      h.style = bow ? 'shoot' : 'cast';
      audio.play(bow ? 'bow' : 'cast');
      for (let i = 0; i < n; i++) {
        const a = h.face + (i - (n - 1) / 2) * 0.13;
        if (bow) this.heroShot(a, { dmg: s.damage * (i ? 0.6 : 1), speed: 18, color: 0xffe2a0, size: 0.17, life: 0.62, bolt: true });
        else this.heroShot(a, { dmg: s.damage * (i ? 0.7 : 1.25), speed: 12.5, color: 0xff8a2a, size: 0.24, life: 0.75, blast: 1.25 });
      }
      this.fx.burst(h.x + h.aimX * 0.6, 0.8, h.z + h.aimZ * 0.6, bow ? 0xffe2a0 : 0xff8a2a, 3, 2, 0.09, 2, 1.6);
    }
  }

  private heroShot(a: number, o: { dmg: number; speed: number; color: number; size: number; life: number; bolt?: boolean; blast?: number; pierce?: number; skill?: boolean }) {
    const h = this.hero;
    const vx = Math.sin(a);
    const vz = Math.cos(a);
    this.shots.push({
      x: h.x + vx * 0.35, y: 0.75, z: h.z + vz * 0.35, vx: vx * o.speed, vz: vz * o.speed,
      size: o.size, color: o.color, bolt: !!o.bolt, dmg: o.dmg, life: o.life, foe: false,
      pierce: o.pierce ?? 0, hit: new Set(), blast: o.blast ?? 0, homing: 0, skill: !!o.skill,
    });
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
        this.fx.wave(h.x, h.z, 4, 0xffc56a, 0.45);
        this.fx.wave(h.x, h.z, 2.8, 0xfff0c0, 0.35);
        this.fx.burst(h.x, 0.1, h.z, 0xb8a98a, 30, 7, 0.17);
        this.fx.light(h.x, 1, h.z, 0xffc56a, 40, 0.35);
        this.shake(0.55);
        audio.play('slam');
        this.clearShots(h.x, h.z, 4, 0, Math.PI * 2);
        for (const f of this.foes) {
          const d = Math.hypot(f.x - h.x, f.z - h.z);
          if (d < 4 + f.r) this.hurtFoe(f, power * 2.9, { knock: 9, fx: h.x, fz: h.z, stun: 1.2, skill: true });
        }
        this.breakCrates(h.x, h.z, 4);
      });
    } else if (key === 'warden1') {
      h.spin = 1.6;
      h.spinTick = 0;
    } else if (key === 'thornshot0') {
      h.style = 'shoot';
      audio.play('bow');
      const n = 9 + 2 * (this.save.talents.multi ?? 0);
      for (let k = 0; k < n; k++)
        this.heroShot(h.face + (k - (n - 1) / 2) * 0.1, { dmg: power * 1.05, speed: 17, color: 0xb8ff8a, size: 0.19, life: 0.6, bolt: true, pierce: 9, skill: true });
      this.fx.light(h.x, 1, h.z, 0xb8ff8a, 22);
      this.shake(0.15);
    } else if (key === 'thornshot1') {
      h.style = 'cast';
      audio.play('cast');
      this.fx.warn(tx, tz, 2.9, 0x6fc04c, 0.3, () => {
        for (let k = 0; k < 9; k++)
          this.after(k * 0.28, () => {
            this.fx.burst(tx + (Math.random() - 0.5) * 3, 0.1, tz + (Math.random() - 0.5) * 3, 0x6fc04c, 9, 4, 0.16);
            this.fx.wave(tx, tz, 2.9, 0x8fe06a, 0.28);
            audio.play('hit');
            for (const f of this.foes)
              if (Math.hypot(f.x - tx, f.z - tz) < 2.9 + f.r) {
                f.slow = Math.max(f.slow, 0.7);
                this.hurtFoe(f, power * 0.62, { skill: true, quiet: true });
              }
            this.breakCrates(tx, tz, 2.9);
          });
      });
    } else if (key === 'emberwright0') {
      h.style = 'cast';
      audio.play('boom');
      for (let k = 0; k < 14; k++)
        this.heroShot(h.face + (k / 14) * 6.283, { dmg: power * 1.35, speed: 10, color: 0xff6a1f, size: 0.27, life: 0.75, blast: 1.35, skill: true });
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
      });
      for (let k = 0; k < 14; k++)
        this.after(k * 0.05, () => {
          const y = 11 * (1 - k / 14) + 0.4;
          this.fx.bit({ x: tx, y, z: tz, vx: 0, vy: 0, vz: 0, size: 0.95, life: 0.16, max: 0.16, gravity: 0 }, 0xffb03a, 2.6);
          this.fx.burst(tx, y, tz, 0xff6a1f, 4, 2, 0.24, 1, 2);
        });
    }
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

  private melee(reach: number, arc: number, dmg: number, knock: number, skill: boolean) {
    const h = this.hero;
    for (const f of this.foes) {
      const dx = f.x - h.x;
      const dz = f.z - h.z;
      const d = Math.hypot(dx, dz);
      if (d - f.r > reach) continue;
      if (arc < 6 && d > 0.7 && Math.abs(angleDiff(Math.atan2(dx, dz), h.face)) > arc / 2 + f.r / d) continue;
      this.hurtFoe(f, dmg, { knock, fx: h.x, fz: h.z, skill });
    }
    this.breakCrates(h.x + (arc < 6 ? h.aimX : 0), h.z + (arc < 6 ? h.aimZ : 0), reach * (arc < 6 ? 0.75 : 1));
  }

  private clearShots(x: number, z: number, r: number, face: number, arc: number) {
    for (const s of this.shots) {
      if (!s.foe || s.life <= 0) continue;
      const dx = s.x - x;
      const dz = s.z - z;
      if (Math.hypot(dx, dz) > r || (arc < 6 && Math.abs(angleDiff(Math.atan2(dx, dz), face)) > arc / 2)) continue;
      s.life = 0;
      this.fx.burst(s.x, s.y, s.z, s.color, 4, 3, 0.1, 3, 1.5);
      audio.play('parry', 0.06);
      this.grazed();
    }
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
    const n = damageTaken(raw * (h.spin > 0 ? 0.6 : 1), this.stats.armor);
    h.hp -= n;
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
      dmg: def.dmg * foeDmgScale(this.depth) * (elite ? 1.25 : 1),
      elite, face: 0.8, t: Math.random() * 9, cd: 0.5 + Math.random() * def.rate,
      wind: 0, windMax: 1, act: 0, ax: 0, az: 1, stun: 0, slow: 0, burn: 0, burnDps: 0, burnTick: 0,
      flash: 0, run: 0, dead: false, orbitHit: 0, wait: boss ? 1.6 : 0, mode: 'hold', invulnerable: false,
    };
    if (boss) f.script = bossScript(this, f);
    this.scene.add(rig.root);
    this.foes.push(f);
    this.fx.burst(x, 0.5, z, biomeAt(this.depth).torch, 12, 3.5, 0.13, 5, 1.4);
    return f;
  }
  private removeFoe(f: Foe) {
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
      if (Math.random() < dt * 14) this.fx.bit({ x: f.x + (Math.random() - 0.5) * f.r, y: 0.6 + Math.random(), z: f.z + (Math.random() - 0.5) * f.r, vx: 0, vy: 1.2, vz: 0, size: 0.13, life: 0.4, max: 0.4, gravity: 0 }, 0xff8a2a, 2);
      if (f.burnTick <= 0) {
        f.burnTick = 0.5;
        this.hurtFoe(f, f.burnDps * 0.5, { quiet: true, plain: true });
        if (f.dead) return;
      }
    }
    f.slow -= dt;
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
      f.wait -= dt;
      if (f.wait <= 0) {
        const n = f.script.next();
        f.wait = n.done ? 1 : n.value;
      }
      if (f.wind > 0) f.wind -= dt;
      const sp = f.def.speed * slow;
      if (f.mode === 'dash') {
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
      if (dist < f.r + HERO_R + 0.1) this.hurtHero(f.dmg * (f.mode === 'dash' ? 1.2 : 0.8), f.x, f.z);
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
    root.position.set(f.x, 0, f.z);
    root.rotation.y = f.face;
    const winding = f.wind > 0;
    animate(f.rig, {
      t: f.t,
      run: f.act > 0 && f.def.ai === 'charge' ? 1.4 : f.run,
      attack: winding ? Math.min(0.99, 1 - f.wind / f.windMax) : f.act > 0 ? 0.5 : -1,
      style: f.script ? 'slam' : f.def.ai === 'chase' || f.def.ai === 'charge' ? 'slam' : 'bite',
      roll: -1,
    });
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
    o: { knock?: number; fx?: number; fz?: number; stun?: number; skill?: boolean; quiet?: boolean; plain?: boolean } = {},
  ) {
    if (f.dead || f.invulnerable) return;
    const s = this.stats;
    const t = this.save.talents;
    const crit = !o.plain && Math.random() < s.crit;
    const n = Math.max(1, Math.round(raw * (crit ? s.critMult : 1) * (0.92 + Math.random() * 0.16)));
    f.hp -= n;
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
      if (t.chill && Math.random() < t.chill * 0.15) f.slow = 2;
      if (t.kindle && Math.random() < t.kindle * 0.15) this.ignite(f, s.damage * 0.5);
      if (t.arc && Math.random() < t.arc * 0.1) {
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

  private ignite(f: Foe, dps: number) {
    f.burn = 3;
    f.burnDps = Math.max(dps, f.burnDps);
  }

  private killFoe(f: Foe) {
    f.dead = true;
    this.kills++;
    this.removeFoe(f);
    const biome = biomeAt(this.depth);
    this.fx.burst(f.x, 0.7, f.z, 0xffffff, 8, 4, 0.14, 8);
    this.fx.burst(f.x, 0.7, f.z, f.def.shot?.color ?? biome.torch, f.script ? 80 : 16, f.script ? 9 : 5, 0.17, 8, 1.4);
    audio.play('boom');
    this.gainXp(Math.round(f.def.xp * (f.elite ? 3 : 1) * (1 + 0.24 * (this.depth - 1))));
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
      this.ev.toast(`Level ${s.level}`, '#ffe06a');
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
  strike(x: number, z: number, r: number, dmg: number, color: number, delay: number) {
    this.fx.warn(x, z, r, color, delay, () => {
      this.fx.wave(x, z, r * 1.1, color);
      this.fx.burst(x, 0.2, z, color, 18, 6, 0.18, 9, 1.4);
      this.shake(0.25);
      audio.play('boom', 0.05);
      if (Math.hypot(this.hero.x - x, this.hero.z - z) < r + HERO_R * 0.5) this.hurtHero(dmg, x, z);
    });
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
      const steps = Math.ceil((Math.hypot(s.vx, s.vz) * dt) / 0.35);
      for (let i = 0; i < steps && s.life > 0; i++) {
        s.x += (s.vx * dt) / steps;
        s.z += (s.vz * dt) / steps;
        if (this.dungeon.solid(s.x, s.z)) {
          this.breakCrates(s.x, s.z, s.foe ? 0 : 0.4);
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
            if (!s.blast) this.hurtFoe(f, s.dmg, { knock: 2.4, fx: s.x - s.vx, fz: s.z - s.vz, skill: s.skill });
            if (s.pierce-- <= 0) {
              this.endShot(s);
              break;
            }
          }
      }
      if (s.life <= 0 && !s.foe && s.blast && !s.hit.has(NONE)) this.endShot(s);
      if (!s.foe && s.blast && Math.random() < dt * 40) this.fx.bit({ x: s.x, y: s.y, z: s.z, vx: 0, vy: 0.4, vz: 0, size: 0.16, life: 0.3, max: 0.3, gravity: 0 }, 0xff6a1f, 2);
    }
    this.shots = this.shots.filter((s) => s.life > 0);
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
  private dropItem(x: number, z: number, rarity: number) {
    this.drop('item', x, z, 0, rollItem(this.rng, this.save.id, Math.max(1, this.depth + this.rng.int(0, 1)), rarity));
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
        this.ev.toast(`${d.item.name}${better ? ' ▲' : ''}`, RARITIES[d.item.rarity].color);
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
    const wood = [0x8a5c38, 0x4f6fa8, 0x7b4fa8][tier] ?? 0x8a5c38;
    const base = new THREE.Mesh(
      geo(`chest-${tier}`, () => new Vox(13, 6, 9).box(0, 0, 0, 12, 5, 8, wood).box(0, 0, 0, 0, 5, 8, 0xe0a53c).box(12, 0, 0, 12, 5, 8, 0xe0a53c).box(1, 5, 1, 11, 5, 7, 0x2a1a14).box(5, 3, 8, 7, 5, 8, 0xe0a53c).build(VOXEL, [6.5, 0, 4.5])),
      this.propMat,
    );
    const lid = new THREE.Mesh(
      geo(`lid-${tier}`, () => new Vox(13, 4, 9).box(0, 0, 0, 12, 2, 8, wood).box(0, 3, 1, 12, 3, 7, wood).box(0, 0, 0, 0, 3, 8, 0xe0a53c).box(12, 0, 0, 12, 3, 8, 0xe0a53c).box(6, 0, 8, 6, 1, 8, 0xffe08a + GLOW).build(VOXEL, [6.5, 0, 0])),
      this.propMat,
    );
    lid.position.set(0, 6 * VOXEL, -4.5 * VOXEL);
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
      const item = i < 3 ? rollItem(this.rng, this.save.id, this.depth + 1, Math.max(1, rollRarity(this.rng, 1))) : undefined;
      const mesh = item ? lootMesh(item, this.propMat) : new THREE.Mesh(potionGeo(), this.propMat);
      mesh.position.set(x, 0.35, z);
      const mat = new THREE.Mesh(geo('rug', () => new Vox(13, 1, 13).box(0, 0, 0, 12, 0, 12, 0x93381f).box(1, 0, 1, 11, 0, 11, 0xc4552d).box(3, 0, 3, 9, 0, 9, 0xe0a53c).build(VOXEL, [6.5, 0, 6.5])), this.propMat);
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
        for (let i = 0; i < n; i++) this.dropItem(c.x, c.z, Math.max(c.tier === 2 && i === 0 ? 2 : c.tier ? 1 : 0, rollRarity(this.rng, luck)));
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
          this.ev.toast(w.item.name, RARITIES[w.item.rarity].color);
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
      let budget = Math.min(13, 4 + this.depth * 0.55 + i * 0.8);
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
      if (this.dungeon.at(x, z) === T_FLOOR && Math.hypot(x - this.hero.x, z - this.hero.z) > away) return { x, z };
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
      const ring = new THREE.Mesh(
        geo('portal', () => {
          const v = new Vox(27, 3, 27);
          for (let z = 0; z < 27; z++)
            for (let x = 0; x < 27; x++) {
              const d = Math.hypot(x - 13, z - 13);
              const a = Math.atan2(z - 13, x - 13);
              if (d < 13.4 && d > 11) v.box(x, 0, z, x, 1, z, 0x8a8874);
              else if (d <= 11 && Math.sin(a * 3 + d * 0.7) > 0.1) v.set(x, 0, z, (d < 5 ? 0xfff0b0 : 0xffb83a) + GLOW);
              else if (d <= 11) v.set(x, 0, z, 0x2a1a38);
            }
          return v.build(VOXEL, [13.5, 0, 13.5]);
        }),
        this.propMat,
      );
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

const crateGeo = () =>
  geo('crate', () =>
    new Vox(10, 10, 10)
      .box(0, 0, 0, 9, 9, 9, 0xa8743f)
      .paint((x, y, z) => {
        const edge = +(x === 0 || x === 9) + +(y === 0 || y === 9) + +(z === 0 || z === 9);
        return edge >= 2 ? 0x74492a : x === y || z === y ? 0x8a5c33 : null;
      })
      .build(VOXEL, [5, 0, 5]),
  );
const dropGeo = (k: DropKind) =>
  geo(`drop-${k}`, () =>
    k === 'coin'
      ? new Vox(4, 4, 1).box(0, 0, 0, 3, 3, 0, 0xffc53a).box(1, 1, 0, 2, 2, 0, 0xfff0a0).build(VOXEL, [2, 0, 0.5])
      : new Vox(4, 4, 4).box(0, 0, 0, 3, 3, 3, (k === 'hp' ? 0xff4a5a : 0x4a9cff) + GLOW).round().build(VOXEL, [2, 0, 2]),
  );
const potionGeo = () =>
  geo('potion', () => new Vox(6, 9, 6).ball(2.5, 2.5, 2.5, 3, 2.9, 3, 0xff4a5a).box(2, 5, 2, 3, 6, 3, 0xd8e6ee).box(2, 7, 2, 3, 8, 3, 0x8a5c38).build(VOXEL, [3, 0, 3]));
const peddlerGeo = () =>
  geo('peddler', () =>
    new Vox(17, 25, 15)
      // A mole with a pack bigger than itself.
      .box(3, 0, 5, 13, 8, 12, 0x4f6fa8)
      .box(4, 0, 12, 12, 7, 12, 0xe0c890)
      .ball(8, 12, 9, 5, 4.8, 4.6, 0x5a4a52)
      .box(7, 11, 13, 9, 12, 14, 0xff9aa0)
      .box(5, 13, 12, 6, 14, 13, 0xe8f4ff + GLOW)
      .box(10, 13, 12, 11, 14, 13, 0xe8f4ff + GLOW)
      .box(4, 15, 5, 12, 16, 13, 0xc4552d)
      .box(2, 3, 0, 14, 19, 4, 0x8a5c38)
      .box(3, 20, 1, 13, 22, 3, 0xc7b183)
      .box(0, 14, 1, 1, 17, 3, 0xffc53a + GLOW)
      .build(VOXEL, [8.5, 0, 7.5]),
  );

function lootMesh(it: Item, mat: THREE.Material): THREE.Object3D {
  const { hex } = RARITIES[it.rarity];
  const g = new THREE.Group();
  const icon = new THREE.Mesh(
    geo(`loot-${it.slot}-${it.rarity}`, () => {
      const v = new Vox(9, 9, 5);
      if (it.slot === 'weapon') v.box(4, 0, 2, 4, 3, 2, 0x7a5233).box(2, 3, 2, 6, 3, 2, 0xe0a53c).box(3, 4, 2, 5, 8, 2, hex);
      else if (it.slot === 'helm') v.box(1, 2, 0, 7, 7, 4, hex).box(2, 2, 4, 6, 4, 4, 0x1a2338).box(4, 8, 1, 4, 8, 3, 0xe0a53c);
      else if (it.slot === 'armor') v.box(1, 1, 1, 7, 6, 3, hex).box(0, 5, 1, 8, 7, 3, hex).box(3, 7, 1, 5, 7, 3, 0x1a2338).box(4, 1, 3, 4, 6, 3, 0xe0a53c);
      else v.box(2, 1, 1, 6, 5, 3, hex).box(3, 2, 0, 5, 4, 4, 0xfff0c0 + GLOW).box(3, 6, 2, 5, 8, 2, 0xe0a53c).set(4, 7, 2, -1);
      return v.build(VOXEL, [4.5, 0, 2.5]);
    }),
    mat,
  );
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
