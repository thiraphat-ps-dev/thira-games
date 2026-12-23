import { FLOORS_PER_BIOME, HEROES, HERO_IDS, TALENTS, TALENT_IDS, type TalentId } from './content';
import { fixKind, SLOTS, starterWeapon, type Item, type Slot } from './items';
import type { HeroId } from './heroes';
import { cleanPath, type NodeId } from './paths';
import { kindsOf, type WeaponKind } from './weapons';

export interface HeroSave {
  id: HeroId;
  level: number;
  xp: number;
  gold: number;
  /** Talent choices earned but not made yet. */
  picks: number;
  talents: Partial<Record<TalentId, number>>;
  /** Learned path skills, in the order they were learned. */
  path: NodeId[];
  equip: Partial<Record<Slot, Item>>;
  bag: Item[];
  /** Weapon kinds found so far; chests offer the missing ones first. */
  kinds: WeaponKind[];
  /** Deepest floor reached; every third one is a starting point. */
  best: number;
}
export interface Settings {
  sfx: number;
  music: number;
  shake: boolean;
  autoAim: boolean;
}
export interface Save {
  v: 1;
  heroes: Record<HeroId, HeroSave>;
  settings: Settings;
  last: HeroId;
  won: boolean;
  /** Which first-run tip is next; -1 when they are done. */
  guide: number;
}

export const BAG_SIZE = 20;
const KEY = 'duskdelve-save';

const freshHero = (id: HeroId): HeroSave => ({
  id,
  level: 1,
  xp: 0,
  gold: 0,
  picks: 0,
  talents: {},
  path: [],
  equip: { weapon: starterWeapon(id) },
  bag: [],
  kinds: [kindsOf(id)[0]],
  best: 1,
});

export function freshSave(): Save {
  return {
    v: 1,
    heroes: Object.fromEntries(HERO_IDS.map((id) => [id, freshHero(id)])) as Save['heroes'],
    settings: { sfx: 0.7, music: 0.45, shake: true, autoAim: false },
    last: 'warden',
    won: false,
    guide: 0,
  };
}

export function loadSave(): Save {
  const base = freshSave();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (raw?.v !== 1) return base;
    for (const id of HERO_IDS) {
      const h = { ...base.heroes[id], ...raw.heroes?.[id] } as HeroSave;
      h.talents = Object.fromEntries(Object.entries(h.talents).filter(([k]) => k in TALENTS));
      h.path = cleanPath(id, h.level, h.path);
      for (const s of SLOTS) if (h.equip[s] && h.equip[s]!.slot !== s) delete h.equip[s];
      for (const it of [...Object.values(h.equip), ...h.bag]) fixKind(it);
      h.kinds = kindsOf(id).filter((k) => h.kinds.includes(k));
      base.heroes[id] = h;
    }
    Object.assign(base.settings, raw.settings);
    if (raw.last in HEROES) base.last = raw.last;
    base.won = !!raw.won;
    // Saves from before the tips belong to people who already know how to play.
    base.guide = raw.guide ?? (Object.values(base.heroes).some((h) => h.level > 1 || h.best > 1) ? -1 : 0);
  } catch {
    // A broken save should never stop the game from starting.
  }
  return base;
}

export function storeSave(s: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Private windows may refuse storage; the run still works.
  }
}

export const resetHero = (s: Save, id: HeroId) => {
  s.heroes[id] = freshHero(id);
};

/** Floors a hero may start from: the first of every biome already reached. */
export function startFloors(h: HeroSave): number[] {
  const out: number[] = [];
  for (let d = 1; d <= h.best; d += FLOORS_PER_BIOME) out.push(d);
  return out;
}

export function respec(h: HeroSave) {
  for (const id of TALENT_IDS) h.picks += h.talents[id] ?? 0;
  h.talents = {};
  h.path = [];
}
