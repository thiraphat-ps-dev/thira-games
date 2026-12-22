import type { Rng } from '../engine/rng';
import type { HeroId } from './models';
import { kindsOf, WEAPONS, type WeaponKind } from './weapons';

export type Slot = 'weapon' | 'helm' | 'armor' | 'charm';
export const SLOTS: Slot[] = ['weapon', 'helm', 'armor', 'charm'];

export type Stat = 'dmg' | 'hp' | 'mp' | 'crit' | 'critDmg' | 'aspd' | 'move' | 'armor' | 'cdr' | 'regen' | 'skill';
export type Unique = 'nova' | 'echo' | 'thorns' | 'rebound' | 'gale' | 'hoard';

export interface Item {
  id: string;
  slot: Slot;
  hero: HeroId;
  name: string;
  rarity: number;
  level: number;
  /** Weapons only: base damage per hit. */
  power: number;
  /** Weapons only: how it attacks. */
  kind?: WeaponKind;
  stats: Partial<Record<Stat, number>>;
  unique?: Unique;
}

export const RARITIES = [
  { name: 'Common', color: '#c8d0d8', hex: 0xd8dee6, affixes: 1, mult: 1 },
  { name: 'Fine', color: '#5fd068', hex: 0x5fd068, affixes: 2, mult: 1.13 },
  { name: 'Rare', color: '#4fa8ff', hex: 0x4fa8ff, affixes: 3, mult: 1.28 },
  { name: 'Epic', color: '#c56bff', hex: 0xc56bff, affixes: 4, mult: 1.46 },
  { name: 'Relic', color: '#ffae3a', hex: 0xffae3a, affixes: 4, mult: 1.68 },
];

/** Per-stat: base roll, growth per item level, label, whether it is a percentage. */
export const STATS: Record<Stat, { base: number; grow: number; label: string; pct: boolean }> = {
  dmg: { base: 6, grow: 0.6, label: 'Damage', pct: true },
  hp: { base: 12, grow: 4, label: 'Max health', pct: false },
  mp: { base: 9, grow: 1.4, label: 'Max mana', pct: false },
  crit: { base: 4, grow: 0.22, label: 'Critical chance', pct: true },
  critDmg: { base: 14, grow: 1, label: 'Critical damage', pct: true },
  aspd: { base: 5, grow: 0.3, label: 'Attack speed', pct: true },
  move: { base: 3, grow: 0.12, label: 'Move speed', pct: true },
  armor: { base: 4, grow: 1.3, label: 'Armor', pct: false },
  cdr: { base: 4, grow: 0.2, label: 'Skill recovery', pct: true },
  regen: { base: 10, grow: 0.8, label: 'Mana recovery', pct: true },
  skill: { base: 8, grow: 0.7, label: 'Skill damage', pct: true },
};

export const UNIQUES: Record<Unique, string> = {
  nova: 'Every 6th attack releases a ring of sparks',
  echo: 'Skills have a 30% chance to cost nothing and be ready again',
  thorns: 'Getting hit blasts everything nearby',
  rebound: 'Clearing or dodging an enemy shot restores 2 mana',
  gale: 'After a dodge, attack 40% faster for 2 s',
  hoard: 'Picking up gold heals 1 health',
};

const POOLS: Record<Slot, Stat[]> = {
  weapon: ['dmg', 'crit', 'critDmg', 'aspd', 'skill'],
  helm: ['hp', 'mp', 'crit', 'cdr', 'regen', 'armor'],
  armor: ['hp', 'armor', 'move', 'regen', 'dmg'],
  charm: ['dmg', 'crit', 'critDmg', 'aspd', 'move', 'mp', 'cdr', 'skill'],
};
const PREFIX = [
  ['Worn', 'Plain', 'Chipped', 'Spare'],
  ['Sturdy', 'Polished', 'Honest', 'Keen'],
  ['Gleaming', 'Runed', 'Stormcut', 'Moonlit'],
  ['Duskforged', 'Hollow', 'Starbound', 'Wyrdwood'],
  ['Lastlight', 'Emberheart', 'Deepking’s', 'Nightglass'],
];
const NOUN: Record<Exclude<Slot, 'weapon'>, string[]> = {
  helm: ['Cap', 'Hood', 'Circlet', 'Visor'],
  armor: ['Vest', 'Plate', 'Mantle', 'Coat'],
  charm: ['Lantern', 'Ring', 'Bell', 'Locket'],
};
const SUFFIX = ['the Well', 'Quiet Steps', 'the Long Stair', 'Cinders', 'First Frost', 'the Old Road', 'Brass Teeth', 'Low Tides'];

let counter = 0;
export const newId = (): string => `${Date.now().toString(36)}${(counter++).toString(36)}`;

export function rollRarity(rng: Rng, luck: number): number {
  return rng.weighted([
    [0, 50],
    [1, 30 + luck * 10],
    [2, 13 + luck * 10],
    [3, 4 + luck * 6],
    [4, 0.8 + luck * 2.4],
  ] as const);
}

export function rollItem(rng: Rng, hero: HeroId, level: number, rarity: number, slot: Slot = rng.pick(SLOTS), kind: WeaponKind = rng.pick(kindsOf(hero))): Item {
  const tier = RARITIES[rarity];
  const stats: Item['stats'] = {};
  for (const s of rng.shuffle([...POOLS[slot]]).slice(0, tier.affixes)) {
    const def = STATS[s];
    stats[s] = Math.max(1, Math.round((def.base + def.grow * (level - 1)) * tier.mult * rng.range(0.8, 1.2)));
  }
  const noun = slot === 'weapon' ? WEAPONS[kind].noun : rng.pick(NOUN[slot]);
  let name = `${rng.pick(PREFIX[rarity])} ${noun}`;
  if (rarity >= 3) name += ` of ${rng.pick(SUFFIX)}`;
  const item: Item = {
    id: newId(),
    slot,
    hero,
    name,
    rarity,
    level,
    power: slot === 'weapon' ? weaponPower(level, tier.mult * rng.range(0.94, 1.08)) : 0,
    stats,
  };
  if (slot === 'weapon') item.kind = kind;
  if (rarity === 4) item.unique = rng.pick(Object.keys(UNIQUES) as Unique[]);
  return item;
}

export const weaponPower = (level: number, mult: number): number => Math.round(10 * (1 + 0.2 * (level - 1)) * mult * 10) / 10;

export function starterWeapon(hero: HeroId): Item {
  const [kind] = kindsOf(hero);
  return { id: newId(), slot: 'weapon', hero, name: `Apprentice ${WEAPONS[kind].noun}`, rarity: 0, level: 1, power: 10, kind, stats: {} };
}

export const itemValue = (it: Item): number => Math.round((8 + it.level * 4) * (1 + it.rarity * 1.1));
export const itemPrice = (it: Item): number => itemValue(it) * 4;

/** Weapons saved before there were kinds become the hero's first one. */
export function fixKind(it: Item) {
  if (it.slot !== 'weapon') delete it.kind;
  else if (!it.kind || WEAPONS[it.kind]?.hero !== it.hero) it.kind = kindsOf(it.hero)[0];
}

/** Worse than what is worn. A weapon that attacks differently is a choice, never junk. */
export const isJunk = (it: Item, worn: Item | undefined): boolean => itemScore(it) <= itemScore(worn) && (it.slot !== 'weapon' || !worn || it.kind === worn.kind);

/** Rough worth, only used for the "better than equipped" arrow. */
export function itemScore(it: Item | undefined): number {
  if (!it) return 0;
  let s = it.power * 6 + (it.unique ? 25 : 0);
  for (const k of Object.keys(it.stats) as Stat[]) {
    const def = STATS[k];
    s += (it.stats[k]! / def.base) * 10;
  }
  return s;
}
