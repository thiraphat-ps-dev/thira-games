import type { HeroId } from './heroes';

export type WeaponKind = 'maul' | 'hatchets' | 'pike' | 'bow' | 'crossbow' | 'ringblade' | 'staff' | 'wand' | 'censer' | 'wrench' | 'coil' | 'popper';

export interface WeaponDef {
  hero: HeroId;
  noun: string;
  icon: string;
  text: string;
  /** Seconds between attacks, before attack speed. */
  rate: number;
  /** Move speed while attacking. */
  slow: number;
  /** Distance it works best at; the test bot reads this. */
  range: number;
}

/** The first kind of each hero is the one they start with. */
export const WEAPONS: Record<WeaponKind, WeaponDef> = {
  maul: { hero: 'warden', noun: 'Maul', icon: 'hammer', rate: 0.42, slow: 0.55, range: 1.4, text: 'Wide three-hit combo that ends in a slam' },
  hatchets: { hero: 'warden', noun: 'Hatchets', icon: 'hatchet', rate: 0.21, slow: 0.85, range: 1, text: 'Very fast, very short. Every fourth chop leaps forward with both' },
  pike: { hero: 'warden', noun: 'Pike', icon: 'pike', rate: 0.46, slow: 0.7, range: 2.6, text: 'Long thrusts through a whole line. The third one lunges' },
  bow: { hero: 'thornshot', noun: 'Bow', icon: 'bow', rate: 0.3, slow: 0.72, range: 5, text: 'Quick arrows at long range' },
  crossbow: { hero: 'thornshot', noun: 'Crossbow', icon: 'crossbow', rate: 0.78, slow: 0.6, range: 5.5, text: 'Slow, heavy bolts that go through two enemies and shove them back' },
  ringblade: { hero: 'thornshot', noun: 'Ringblade', icon: 'ringblade', rate: 0.55, slow: 0.85, range: 3.5, text: 'Thrown blade that cuts everything on the way out, and again on the way back' },
  staff: { hero: 'emberwright', noun: 'Staff', icon: 'staff', rate: 0.44, slow: 0.72, range: 5, text: 'Fire bolts that burst on impact' },
  wand: { hero: 'emberwright', noun: 'Wand', icon: 'wand', rate: 0.19, slow: 0.88, range: 4.5, text: 'Stream of small sparks that seek enemies and set them alight' },
  censer: { hero: 'emberwright', noun: 'Censer', icon: 'censer', rate: 0.15, slow: 0.8, range: 2, text: 'Breath of fire: short reach, but it hits everything in front of you, and the smoke softens blows' },
  wrench: { hero: 'cogwright', noun: 'Wrench', icon: 'wrench', rate: 0.38, slow: 0.7, range: 1.3, text: 'Three heavy swings. Every hit winds your soldiers up to double speed' },
  coil: { hero: 'cogwright', noun: 'Coil', icon: 'coil', rate: 0.42, slow: 0.75, range: 4, text: 'Lightning that jumps between enemies. Soldiers rush whatever it strikes' },
  popper: { hero: 'cogwright', noun: 'Mouser', icon: 'popper', rate: 0.72, slow: 0.7, range: 5, text: 'Fires clockwork mice that chase enemies down and burst' },
};

export const kindsOf = (hero: HeroId): WeaponKind[] => (Object.keys(WEAPONS) as WeaponKind[]).filter((k) => WEAPONS[k].hero === hero);

/** Fast weapons get proportionally fewer chance-on-hit effects, so none of them wins by hit count alone. */
export const procRate = (kind: WeaponKind): number => Math.min(1.5, WEAPONS[kind].rate / WEAPONS[kindsOf(WEAPONS[kind].hero)[0]].rate);
