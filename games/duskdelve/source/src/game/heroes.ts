import { weaponPart } from './armoury';
import { assemble, type Part, type Rig } from './models';
import { cogwright } from './heroes/cogwright';
import { emberwright } from './heroes/emberwright';
import { thornshot } from './heroes/thornshot';
import { warden } from './heroes/warden';
import { kindsOf, type WeaponKind } from './weapons';

export type HeroId = 'warden' | 'thornshot' | 'emberwright' | 'cogwright';

/** What a piece of gear looks like: its cut comes from the name, its colours from the rarity. */
export interface Worn {
  cut: string;
  tier: number;
}
export interface Look {
  kind: WeaponKind;
  gem: number;
  helm?: Worn;
  armor?: Worn;
  charm?: Worn;
}

const GEMS = [0xd8dee6, 0x5fd068, 0x4fa8ff, 0xc56bff, 0xffae3a];
const CUTS = ['Vest', 'Plate', 'Mantle', 'Coat', 'Cap', 'Hood', 'Circlet', 'Visor', 'Lantern', 'Ring', 'Bell', 'Locket'];

interface Wearing {
  weapon?: { rarity: number; kind?: WeaponKind };
  helm?: { rarity: number; name: string };
  armor?: { rarity: number; name: string };
  charm?: { rarity: number; name: string };
}
/** Reads a hero's worn items into a look. */
export function lookOf(id: HeroId, e: Wearing): Look {
  const worn = (it?: { rarity: number; name: string }): Worn | undefined => it && { tier: it.rarity, cut: CUTS.find((c) => it.name.includes(c)) ?? CUTS[0] };
  return { kind: e.weapon?.kind ?? kindsOf(id)[0], gem: GEMS[e.weapon?.rarity ?? 0], helm: worn(e.helm), armor: worn(e.armor), charm: worn(e.charm) };
}

export function heroRig(id: HeroId, look: Look = lookOf(id, {})): Rig {
  const weapon = weaponPart(look.kind, look.gem);
  const model = { warden, thornshot, emberwright, cogwright }[id](look);
  // The same look is only ever sculpted once.
  const tag = [look.helm, look.armor, look.charm].map((w) => (w ? w.cut + w.tier : '-')).join();
  const name = <T extends Part>(p: T): T => ({ ...p, key: `${p.key}|${tag}` });
  return assemble({
    kind: 'biped',
    fill: 0.06,
    carry: look.kind,
    weapon,
    off: look.kind === 'hatchets' ? weapon : undefined,
    ...model,
    body: name(model.body),
    head: name(model.head),
    arm: name(model.arm),
    legs: model.legs.map(name),
    cloth: model.cloth.map((c) => ({ ...c, parts: c.parts.map(name) })),
  });
}
