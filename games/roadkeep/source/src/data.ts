// The numbers: what towers do, who comes down the road.

export type TowerKind = 'bow' | 'bomb' | 'mage' | 'camp';
export type Hurt = 'arrow' | 'blast' | 'magic' | 'blade';
export interface Level {
  cost: number; harm: number; every: number; reach: number;
  /** Radius of the blast, how much it slows, how many it leaps to. */
  wide?: number; slow?: number; leap?: number;
  /** Camps: health of each soldier, and how much of a blow their armour stops. */
  hp?: number; plate?: number;
}
export interface Tower { name: string; say: string; hurt: Hurt; air: boolean; levels: Level[]; splits: [string, string][] }

/** Levels 0-2 follow each other; 3 and 4 are the two ways to finish. */
export const TOWERS: Record<TowerKind, Tower> = {
  bow: {
    name: 'Archer tower', say: 'Quick arrows. Hits flyers', hurt: 'arrow', air: true,
    levels: [{ cost: 70, harm: 10, every: 0.9, reach: 3.9 }, { cost: 80, harm: 18, every: 0.8, reach: 4.4 }, { cost: 140, harm: 24, every: 0.72, reach: 5 },
      { cost: 230, harm: 150, every: 1.8, reach: 7.6 }, { cost: 230, harm: 25, every: 0.5, reach: 5.2 }],
    splits: [['Marksman', 'One huge arrow, very far'], ['Volley', 'Three archers, no pause']],
  },
  bomb: {
    name: 'Cannon', say: 'Blasts a whole group. Ground only', hurt: 'blast', air: false,
    levels: [{ cost: 110, harm: 20, every: 2.5, reach: 3.7, wide: 1 }, { cost: 110, harm: 38, every: 2.4, reach: 4, wide: 1.1 }, { cost: 170, harm: 62, every: 2.2, reach: 4.4, wide: 1.25 },
      { cost: 270, harm: 125, every: 3, reach: 7.4, wide: 1.9 }, { cost: 270, harm: 44, every: 0.85, reach: 3.9, wide: 1 }],
    splits: [['Mortar', 'A long throw and a wide blast'], ['Organ gun', 'Short reach, never stops']],
  },
  mage: {
    name: 'Mage tower', say: 'Magic goes through iron', hurt: 'magic', air: true,
    levels: [{ cost: 100, harm: 24, every: 1.5, reach: 3.7 }, { cost: 110, harm: 46, every: 1.45, reach: 4 }, { cost: 170, harm: 76, every: 1.4, reach: 4.4 },
      { cost: 250, harm: 62, every: 1.3, reach: 4.7, wide: 1.1, slow: 0.5 }, { cost: 250, harm: 92, every: 1.5, reach: 4.9, leap: 5 }],
    splits: [['Frost', 'Slows everyone it touches'], ['Storm', 'Lightning leaps to five']],
  },
  camp: {
    name: 'Barracks', say: 'Three soldiers block the road', hurt: 'blade', air: false,
    levels: [{ cost: 70, harm: 5, every: 1, reach: 3, hp: 55 }, { cost: 80, harm: 9, every: 1, reach: 3.2, hp: 95, plate: 0.1 }, { cost: 130, harm: 15, every: 0.95, reach: 3.4, hp: 160, plate: 0.2 },
      { cost: 230, harm: 24, every: 0.9, reach: 3.6, hp: 380, plate: 0.45 }, { cost: 230, harm: 34, every: 1, reach: 3.8, hp: 200, plate: 0.2 }],
    splits: [['Knights', 'Heavy plate, very hard to move'], ['Spearmen', 'Throw spears, even at flyers']],
  },
};
export const KINDS = Object.keys(TOWERS) as TowerKind[];

export type FoeKind = 'grunt' | 'runner' | 'brute' | 'flyer' | 'shaman' | 'shield' | 'coat' | 'drummer' | 'tot' | 'ogre' | 'crab' | 'drake';
export interface FoeType {
  name: string; say: string; hp: number; pace: number; pay: number; size: number; tall: number;
  /** Blows a second against soldiers, and what stops what. */
  bite: number; plate?: number; ward?: number; guard?: number; fly?: boolean; boss?: boolean; hearts?: number;
}
export const FOES: Record<FoeKind, FoeType> = {
  grunt: { name: 'Goblin', say: 'One is no trouble. There is never one.', hp: 34, pace: 1.3, pay: 7, size: 1, tall: 1.55, bite: 5 },
  runner: { name: 'Runner', say: 'Very fast, very thin. Block the road.', hp: 26, pace: 2.35, pay: 6, size: 0.84, tall: 1.3, bite: 4 },
  brute: { name: 'Ironhead', say: 'Iron stops arrows and blades. Magic goes through.', hp: 125, pace: 0.88, pay: 15, size: 1.22, tall: 2, bite: 14, plate: 0.65 },
  flyer: { name: 'Bat rider', say: 'Flies over soldiers and cannon fire.', hp: 48, pace: 1.55, pay: 10, size: 1, tall: 2.3, bite: 0, fly: true },
  shaman: { name: 'Shaman', say: 'Heals everyone near. Magic barely hurts it.', hp: 95, pace: 1.1, pay: 18, size: 1.05, tall: 1.9, bite: 5, ward: 0.6 },
  shield: { name: 'Door bearer', say: 'That is somebody\'s front door. Arrows stick in it.', hp: 95, pace: 1.05, pay: 12, size: 1.06, tall: 1.65, bite: 8, guard: 0.75 },
  coat: { name: 'Suspicious gentleman', say: 'Three small goblins in one long coat.', hp: 190, pace: 0.95, pay: 12, size: 1.05, tall: 2.2, bite: 10 },
  drummer: { name: 'Drummer', say: 'Everybody near the drum walks faster.', hp: 110, pace: 1.2, pay: 16, size: 1.05, tall: 1.6, bite: 4 },
  tot: { name: 'Small goblin', say: '', hp: 30, pace: 1.9, pay: 3, size: 0.64, tall: 1, bite: 3 },
  ogre: { name: 'Old Stomper', say: 'Every stomp stops the towers around it.', hp: 1900, pace: 0.62, pay: 150, size: 1, tall: 3.3, bite: 55, boss: true, hearts: 10, plate: 0.15 },
  crab: { name: 'Captain Pinch', say: 'When the shell shuts, only magic gets in.', hp: 3000, pace: 0.6, pay: 200, size: 1, tall: 2.6, bite: 60, boss: true, hearts: 10, plate: 0.3 },
  drake: { name: 'The Cold One', say: 'Hurt it enough and it takes to the air.', hp: 4600, pace: 0.62, pay: 250, size: 1, tall: 2.9, bite: 80, boss: true, hearts: 10, ward: 0.2 },
};

/** One party inside a wave: who, how many, seconds between them, seconds before they set out, which road. */
export type Party = [who: FoeKind, n: number, gap: number, after?: number, road?: number];
