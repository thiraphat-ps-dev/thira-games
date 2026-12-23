import type { HeroId } from './heroes';
import type { FoeId } from './models';

export interface SkillDef {
  name: string;
  text: string;
  cost: number;
  cooldown: number;
}
export interface HeroDef {
  id: HeroId;
  name: string;
  title: string;
  blurb: string;
  hp: number;
  mp: number;
  speed: number;
  color: string;
  skills: [SkillDef, SkillDef];
}

export const HEROES: Record<HeroId, HeroDef> = {
  warden: {
    id: 'warden',
    name: 'Bram',
    title: 'Warden',
    blurb: 'Tough front-line fighter. Swings knock enemy shots out of the air.',
    hp: 140,
    mp: 70,
    speed: 5.1,
    color: '#46a3a4',
    skills: [
      { name: 'Quake', text: 'Slam the ground: wide damage and a stun.', cost: 22, cooldown: 5 },
      { name: 'Whirl', text: 'Spin for 1.6 s, hitting all around and clearing shots.', cost: 28, cooldown: 9 },
    ],
  },
  thornshot: {
    id: 'thornshot',
    name: 'Wren',
    title: 'Thornshot',
    blurb: 'Fast fox-hooded hunter. Fragile, long reach, high crits.',
    hp: 95,
    mp: 80,
    speed: 5.9,
    color: '#e8833a',
    skills: [
      { name: 'Volley', text: 'Fan of piercing arrows.', cost: 20, cooldown: 4 },
      { name: 'Bramble', text: 'Thorns burst at the target and slow whatever stands there.', cost: 30, cooldown: 9 },
    ],
  },
  emberwright: {
    id: 'emberwright',
    name: 'Tallow',
    title: 'Emberwright',
    blurb: 'Candle-hat mage. Whatever Tallow hits keeps burning.',
    hp: 99,
    mp: 120,
    speed: 5.3,
    color: '#b56bd0',
    skills: [
      { name: 'Flare Ring', text: 'Throw a ring of fire bolts in every direction.', cost: 24, cooldown: 5 },
      { name: 'Falling Star', text: 'Call down a star on the target. Huge burst and burn.', cost: 38, cooldown: 10 },
    ],
  },
  cogwright: {
    id: 'cogwright',
    name: 'Pim',
    title: 'Cogwright',
    blurb: 'Toymaker with a tin soldier always at heel. Wind up more of them.',
    hp: 105,
    mp: 100,
    speed: 5.4,
    color: '#f2c23a',
    skills: [
      { name: 'Muster', text: 'Wind up another tin soldier for 14 s. Three extra at most.', cost: 22, cooldown: 4.5 },
      { name: 'Jack-in-the-box', text: 'A box that draws enemies in, then springs: big damage and a stun.', cost: 36, cooldown: 10 },
    ],
  },
};
export const HERO_IDS = Object.keys(HEROES) as HeroId[];

export type FoeAi = 'chase' | 'shoot' | 'charge' | 'swoop' | 'burst' | 'roll' | 'lob' | 'call' | 'boss';
export interface FoeDef {
  name: string;
  ai: FoeAi;
  hp: number;
  dmg: number;
  speed: number;
  r: number;
  /** Seconds between attacks. */
  rate: number;
  xp: number;
  /** Cost against a wave's budget. */
  cost: number;
  fly?: boolean;
  shot?: { count: number; spread: number; speed: number; color: number; homing?: number };
}

const violet = 0xff4fa0;
const orange = 0xff7a22;
const ice = 0x5ad4ff;

export const FOES: Record<FoeId, FoeDef> = {
  sproutling: { name: 'Sproutling', ai: 'chase', hp: 30, dmg: 10, speed: 3.2, r: 0.42, rate: 1.1, xp: 5, cost: 1 },
  spitcap: { name: 'Spitcap', ai: 'shoot', hp: 24, dmg: 10, speed: 1.9, r: 0.45, rate: 2.1, xp: 7, cost: 1.6, shot: { count: 3, spread: 0.24, speed: 5.4, color: violet } },
  burrower: { name: 'Burrower', ai: 'charge', hp: 58, dmg: 17, speed: 2.2, r: 0.6, rate: 2.7, xp: 11, cost: 2.6 },
  dewshell: { name: 'Dewshell', ai: 'roll', hp: 52, dmg: 14, speed: 1.5, r: 0.55, rate: 2.6, xp: 10, cost: 2.2 },
  rootjaw: { name: 'Old Rootjaw', ai: 'boss', hp: 820, dmg: 13, speed: 2.1, r: 1.2, rate: 1, xp: 130, cost: 0 },
  cinderling: { name: 'Cinderling', ai: 'shoot', hp: 28, dmg: 11, speed: 2.7, r: 0.4, rate: 1.6, xp: 7, cost: 1.4, shot: { count: 1, spread: 0, speed: 8, color: orange } },
  coalwing: { name: 'Coalwing', ai: 'swoop', hp: 22, dmg: 12, speed: 4.1, r: 0.4, rate: 1.8, xp: 6, cost: 1.2, fly: true },
  magmaback: { name: 'Magmaback', ai: 'burst', hp: 80, dmg: 12, speed: 1.1, r: 0.72, rate: 2.9, xp: 13, cost: 2.8, shot: { count: 12, spread: 0, speed: 4.4, color: orange } },
  kilnkin: { name: 'Kilnkin', ai: 'lob', hp: 46, dmg: 14, speed: 1.8, r: 0.52, rate: 2.7, xp: 12, cost: 2.2 },
  forgemaw: { name: 'Forgemaw', ai: 'boss', hp: 1050, dmg: 17, speed: 1.9, r: 1.25, rate: 1, xp: 170, cost: 0 },
  rattler: { name: 'Rattler', ai: 'chase', hp: 36, dmg: 14, speed: 3.7, r: 0.4, rate: 1, xp: 8, cost: 1.2 },
  rimewisp: { name: 'Rimewisp', ai: 'shoot', hp: 28, dmg: 11, speed: 2.4, r: 0.42, rate: 2.4, xp: 9, cost: 1.7, fly: true, shot: { count: 2, spread: 0.7, speed: 4.8, color: ice, homing: 1.5 } },
  tombguard: { name: 'Tombguard', ai: 'charge', hp: 92, dmg: 20, speed: 2.3, r: 0.62, rate: 2.5, xp: 15, cost: 3 },
  gravebell: { name: 'Gravebell', ai: 'call', hp: 62, dmg: 15, speed: 2, r: 0.5, rate: 3.2, xp: 17, cost: 3 },
  palelight: { name: 'The Pale Light', ai: 'boss', hp: 1200, dmg: 18, speed: 2.5, r: 1.15, rate: 1, xp: 220, cost: 0, fly: true },
};

export interface Biome {
  name: string;
  foes: FoeId[];
  boss: FoeId;
  bg: number;
  sky: number;
  ground: number;
  sun: number;
  sunPower: number;
  torch: number;
  tint: number;
  floor: string[];
  grout: string;
  wall: string[];
  cap: string[];
  accent: string;
}

export const BIOMES: Biome[] = [
  {
    name: 'Mosswell Ruins',
    foes: ['sproutling', 'spitcap', 'burrower', 'dewshell'],
    boss: 'rootjaw',
    bg: 0x0b1416,
    sky: 0x9fc8c0,
    ground: 0x3a4a3a,
    sun: 0xffe2b0,
    sunPower: 1.7,
    torch: 0xffa040,
    tint: 0xf6fff4,
    floor: ['#6f8067', '#66775f', '#788a6d', '#5f7059'],
    grout: '#44543f',
    wall: ['#7c7a68', '#6d6b5b', '#8a8874'],
    cap: ['#5b7a4e', '#688a57', '#4f6c46'],
    accent: '#87b85a',
  },
  {
    name: 'Ember Hollows',
    foes: ['cinderling', 'coalwing', 'magmaback', 'kilnkin'],
    boss: 'forgemaw',
    bg: 0x150a0c,
    sky: 0xd79a86,
    ground: 0x4a2a28,
    sun: 0xffcfae,
    sunPower: 1.5,
    torch: 0xff9450,
    tint: 0xfff4ec,
    floor: ['#4a5470', '#434c67', '#545f7b', '#3b445d'],
    grout: '#252738',
    wall: ['#584048', '#4b353d', '#664b51'],
    cap: ['#7a5a58', '#6b4c4d', '#8a6862'],
    accent: '#ff7a2a',
  },
  {
    name: 'Rimebound Crypt',
    foes: ['rattler', 'rimewisp', 'tombguard', 'gravebell'],
    boss: 'palelight',
    bg: 0x080d1c,
    sky: 0xb4c6e6,
    ground: 0x2d3a5a,
    sun: 0xe2ebff,
    sunPower: 1.5,
    torch: 0x9adcff,
    tint: 0xf0f6ff,
    floor: ['#6a7488', '#616b7f', '#758094', '#586276'],
    grout: '#36415c',
    wall: ['#5e6880', '#525c74', '#6b7690'],
    cap: ['#c9dcee', '#b4cbe2', '#dcebf7'],
    accent: '#9fe0ff',
  },
];

export const FLOORS_PER_BIOME = 3;
export const FINAL_DEPTH = FLOORS_PER_BIOME * BIOMES.length;
export const biomeAt = (depth: number): Biome => BIOMES[biomeIndex(depth)];
export const biomeIndex = (depth: number): number => Math.floor((depth - 1) / FLOORS_PER_BIOME) % BIOMES.length;
export const isBossFloor = (depth: number): boolean => depth % FLOORS_PER_BIOME === 0;

export const foeHpScale = (depth: number): number => (1 + 0.34 * (depth - 1)) * 1.1 ** (depth - 1);
export const foeDmgScale = (depth: number): number => 1 + 0.23 * (depth - 1);

export type TalentId =
  | 'might' | 'haste' | 'vigor' | 'keen' | 'savage' | 'swift' | 'focus' | 'spring'
  | 'multi' | 'chill' | 'kindle' | 'arc' | 'embers' | 'afterblast' | 'leech' | 'ward' | 'fortune' | 'bulwark';

export interface TalentDef {
  name: string;
  icon: string;
  text: (rank: number) => string;
}
export const MAX_RANK = 3;
export const TALENTS: Record<TalentId, TalentDef> = {
  might: { name: 'Might', icon: 'sword', text: (r) => `+${r * 12}% damage` },
  haste: { name: 'Haste', icon: 'wing', text: (r) => `+${r * 10}% attack speed` },
  vigor: { name: 'Vigor', icon: 'heart', text: (r) => `+${r * 22} max health` },
  keen: { name: 'Keen Eye', icon: 'eye', text: (r) => `+${r * 7}% critical chance` },
  savage: { name: 'Savage', icon: 'fang', text: (r) => `+${r * 35}% critical damage` },
  swift: { name: 'Swift', icon: 'boot', text: (r) => `+${r * 6}% move speed, dodge recovers ${r * 12}% faster` },
  focus: { name: 'Focus', icon: 'star', text: (r) => `Skills recover ${r * 9}% faster and hit ${r * 10}% harder` },
  spring: { name: 'Wellspring', icon: 'drop', text: (r) => `+${r * 40}% mana recovery` },
  multi: { name: 'Split Shot', icon: 'fan', text: (r) => `+${r} projectile, or +${r * 15}% reach up close` },
  chill: { name: 'Chill', icon: 'flake', text: (r) => `${r * 15}% chance on hit to slow by half` },
  kindle: { name: 'Kindle', icon: 'flame', text: (r) => `${r * 15}% chance on hit to set alight` },
  arc: { name: 'Arc', icon: 'bolt', text: (r) => `${r * 10}% chance on hit to leap to 3 enemies` },
  embers: { name: 'Orbit', icon: 'orbit', text: (r) => `${r + 1} embers circle you and burn what they touch` },
  afterblast: { name: 'Afterblast', icon: 'burst', text: (r) => `Dodging leaves a blast for ${r * 90}% damage` },
  leech: { name: 'Bloodthirst', icon: 'fang', text: (r) => `Kills restore ${r * 2} health` },
  ward: { name: 'Ward', icon: 'shield', text: (r) => `Block one hit every ${18 - r * 4} s` },
  fortune: { name: 'Fortune', icon: 'coin', text: (r) => `+${r * 25}% gold and better drops` },
  bulwark: { name: 'Bulwark', icon: 'shield', text: (r) => `+${r * 10} armor` },
};
export const TALENT_IDS = Object.keys(TALENTS) as TalentId[];

export const xpForLevel = (level: number): number => Math.round(28 + 16 * level + 5 * level ** 1.75);
