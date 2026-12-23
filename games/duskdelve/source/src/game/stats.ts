import { HEROES } from './content';
import { SLOTS, type Stat, type Unique } from './items';
import type { HeroSave } from './save';

export interface Stats {
  damage: number;
  maxHp: number;
  maxMp: number;
  mpRegen: number;
  crit: number;
  critMult: number;
  aspd: number;
  move: number;
  armor: number;
  /** Multiplier on skill cooldowns, below 1 is faster. */
  cooldown: number;
  skill: number;
  dodgeCd: number;
  uniques: Set<Unique>;
}

export function deriveStats(h: HeroSave): Stats {
  const def = HEROES[h.id];
  const sum: Record<Stat, number> = { dmg: 0, hp: 0, mp: 0, crit: 0, critDmg: 0, aspd: 0, move: 0, armor: 0, cdr: 0, regen: 0, skill: 0 };
  const uniques = new Set<Unique>();
  for (const s of SLOTS) {
    const it = h.equip[s];
    if (!it) continue;
    for (const k of Object.keys(it.stats) as Stat[]) sum[k] += it.stats[k] ?? 0;
    if (it.unique) uniques.add(it.unique);
  }
  const t = (id: keyof HeroSave['talents']) => h.talents[id] ?? 0;
  const plate = h.path.includes('plate');
  const power = h.equip.weapon?.power ?? 6;
  return {
    damage: power * (1 + (sum.dmg + t('might') * 12) / 100) * (1 + 0.05 * (h.level - 1)),
    maxHp: Math.round(def.hp + sum.hp + t('vigor') * 22 + (plate ? 25 : 0) + (h.level - 1) * 7),
    maxMp: Math.round(def.mp + sum.mp + (h.level - 1) * 2),
    mpRegen: 5.5 * (1 + (sum.regen + t('spring') * 40) / 100),
    crit: Math.min(0.8, 0.06 + (h.id === 'thornshot' ? 0.09 : 0) + (sum.crit + t('keen') * 7) / 100),
    critMult: 1.6 + (sum.critDmg + t('savage') * 35) / 100,
    aspd: 1 + (sum.aspd + t('haste') * 10) / 100,
    move: def.speed * (1 + Math.min(45, sum.move + t('swift') * 6) / 100),
    armor: (h.id === 'warden' ? 22 : 0) + sum.armor + t('bulwark') * 10 + (plate ? 18 : 0),
    cooldown: 1 / (1 + (sum.cdr + t('focus') * 9) / 100),
    skill: 1 + (sum.skill + t('focus') * 10) / 100,
    dodgeCd: 1.05 * (1 - t('swift') * 0.12),
    uniques,
  };
}

export const damageTaken = (raw: number, armor: number): number => Math.max(1, Math.round((raw * 80) / (80 + armor)));
