import type { HeroId } from './heroes';

export type NodeId =
  | 'plate' | 'return' | 'rooted' | 'grudge' | 'wall'
  | 'heavy' | 'aftershock' | 'fault' | 'shatter' | 'avalanche'
  | 'longdraw' | 'drill' | 'mark' | 'secondfan' | 'deadeye'
  | 'barbs' | 'snare' | 'deeproots' | 'harvest' | 'thicket'
  | 'hotwax' | 'flashover' | 'doublering' | 'trail' | 'shower'
  | 'wick' | 'twinwick' | 'glow' | 'melt' | 'vigil'
  | 'tight' | 'corks' | 'scrap' | 'salute' | 'parade'
  | 'grease' | 'static' | 'salvage' | 'bottom' | 'bigjack';

export interface PathNode {
  id: NodeId;
  name: string;
  icon: string;
  text: string;
}
export interface PathDef {
  name: string;
  blurb: string;
  /** Learned in order; the last one is the capstone. */
  nodes: PathNode[];
}

const n = (id: NodeId, name: string, icon: string, text: string): PathNode => ({ id, name, icon, text });

export const PATHS: Record<HeroId, [PathDef, PathDef]> = {
  warden: [
    {
      name: 'Stonewall',
      blurb: 'Stand in the storm and send it back.',
      nodes: [
        n('plate', 'Thick Plate', 'armor', '+18 armor and +25 max health.'),
        n('return', 'Return to Sender', 'shield', 'Swings and Whirl knock enemy shots back at the enemy.'),
        n('rooted', 'Rooted', 'quake', 'Quake gives a shield worth 20% of your max health.'),
        n('grudge', 'Grudge', 'fang', 'Each shot you clear adds 5% damage for 4 s, up to 50%.'),
        n('wall', 'Living Wall', 'spin', 'Whirl drags enemies in, and every hit heals you.'),
      ],
    },
    {
      name: 'Landslide',
      blurb: 'Make every slam bigger than the last.',
      nodes: [
        n('heavy', 'Heavy Hands', 'hammer', 'The last hit of a combo is 45% harder and reaches further.'),
        n('aftershock', 'Aftershock', 'quake', 'Quake strikes again half a second later, over a wider area.'),
        n('fault', 'Fault Line', 'bolt', 'The last hit of a combo splits the ground ahead of you.'),
        n('shatter', 'Shatter', 'burst', 'Stunned and slowed enemies take 35% more damage.'),
        n('avalanche', 'Avalanche', 'spin', 'Whirl lasts 1 s longer and ends in a stunning blast.'),
      ],
    },
  ],
  thornshot: [
    {
      name: 'Hawkeye',
      blurb: 'One arrow, one answer.',
      nodes: [
        n('longdraw', 'Long Draw', 'bow', 'Shots fly further, and hit 30% harder from a distance.'),
        n('drill', 'Drill Tips', 'fan', 'Shots pass through one more enemy. Ringblades hit 25% harder.'),
        n('mark', 'Marked', 'eye', 'Critical hits mark the target: it takes 25% more damage for 4 s.'),
        n('secondfan', 'Second Fan', 'fan', 'Volley fires twice.'),
        n('deadeye', 'Deadeye', 'star', 'Every 5th shot is huge: always critical, pierces everything.'),
      ],
    },
    {
      name: 'Briar',
      blurb: 'Let the poison do the running.',
      nodes: [
        n('barbs', 'Barbs', 'drop', 'Shots poison what they hit for 3 s.'),
        n('snare', 'Tumble Trap', 'dodge', 'Dodging leaves a thorn trap that hurts and slows.'),
        n('deeproots', 'Deep Roots', 'bramble', 'Bramble is a third larger and pins enemies as it sprouts.'),
        n('harvest', 'Harvest', 'burst', 'Poisoned enemies burst when they die and poison those nearby.'),
        n('thicket', 'Thicket', 'bramble', 'Bramble sprouts two more patches on the nearest enemies.'),
      ],
    },
  ],
  emberwright: [
    {
      name: 'Wildfire',
      blurb: 'Light one, and let it spread.',
      nodes: [
        n('hotwax', 'Hot Wax', 'flame', 'Burning hurts 70% more.'),
        n('flashover', 'Flashover', 'burst', 'Burning enemies explode when they die.'),
        n('doublering', 'Double Ring', 'ring', 'Flare Ring throws a second ring a moment later.'),
        n('trail', 'Fire Trail', 'dodge', 'Dodging leaves burning ground behind you.'),
        n('shower', 'Star Shower', 'meteor', 'Falling Star brings four smaller stars down around it.'),
      ],
    },
    {
      name: 'Vigil',
      blurb: 'Never walk the dark alone.',
      nodes: [
        n('wick', 'Wick', 'staff', 'A living candle follows you and shoots at enemies.'),
        n('twinwick', 'Twin Wick', 'orbit', 'A second candle joins the first.'),
        n('glow', 'Warm Glow', 'drop', 'Kills restore 4 mana, and 2 health while hurt.'),
        n('melt', 'Melting Wax', 'flake', 'Candle bolts slow what they hit.'),
        n('vigil', 'Last Vigil', 'heart', 'Candles fire twice as fast. Once per floor they save you from a killing blow.'),
      ],
    },
  ],
  cogwright: [
    {
      name: 'Regiment',
      blurb: 'Never fight alone. Never fight fair.',
      nodes: [
        n('tight', 'Tight Springs', 'coil', 'Soldiers hit 40% harder.'),
        n('corks', 'Cork Guns', 'popper', 'Soldiers shoot corks at enemies they cannot reach yet.'),
        n('scrap', 'Scrap Burst', 'burst', 'A soldier that runs down explodes.'),
        n('salute', 'Salute', 'shield', 'Muster gives you a shield worth 5% of your max health per soldier.'),
        n('parade', 'Full Parade', 'soldier', 'Muster winds up two at once, and five extra may stand.'),
      ],
    },
    {
      name: 'Overwound',
      blurb: 'One more turn of the key. What could happen?',
      nodes: [
        n('grease', 'Greased Gears', 'wing', 'After a skill, attack 40% faster for 3 s.'),
        n('static', 'Static Boots', 'bolt', 'Dodging through enemies shocks and stuns them.'),
        n('salvage', 'Salvage', 'wrench', 'Every enemy that falls takes 0.6 s off your skill cooldowns.'),
        n('bottom', 'Double Bottom', 'jack', 'The Jack-in-the-box springs a second time.'),
        n('bigjack', 'Big Jack', 'jack', 'The box reaches a third further, stuns twice as long and showers corks.'),
      ],
    },
  ],
};

/** Path points come every second level, separate from the talent on each level. */
export const pathPoints = (level: number, learned: readonly NodeId[]): number => Math.max(0, Math.floor(level / 2) - learned.length);

export function canLearn(hero: HeroId, learned: readonly NodeId[], id: NodeId): boolean {
  if (learned.includes(id)) return false;
  for (const p of PATHS[hero]) {
    const i = p.nodes.findIndex((x) => x.id === id);
    if (i >= 0) return i === 0 || learned.includes(p.nodes[i - 1].id);
  }
  return false;
}

/** Drop anything a save should not have: unknown nodes, gaps, too many points. */
export function cleanPath(hero: HeroId, level: number, raw: unknown): NodeId[] {
  const out: NodeId[] = [];
  if (!Array.isArray(raw)) return out;
  for (const id of raw as NodeId[]) if (pathPoints(level, out) > 0 && canLearn(hero, out, id)) out.push(id);
  return out;
}
