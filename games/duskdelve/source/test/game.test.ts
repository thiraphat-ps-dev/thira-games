import { describe, expect, it, vi } from 'vitest';
import { lookOf } from '../src/game/heroes';
import { Rng } from '../src/engine/rng';
import { Dungeon, SIZE, T_FLOOR } from '../src/game/dungeon';
import { fixKind, isJunk, RARITIES, rollItem, SLOTS, type Item } from '../src/game/items';
import { canLearn, cleanPath, pathPoints, PATHS } from '../src/game/paths';
import { freshSave, loadSave, respec, startFloors } from '../src/game/save';
import { kindsOf, procRate, WEAPONS } from '../src/game/weapons';
import { damageTaken, deriveStats } from '../src/game/stats';

/** Every tile reachable on foot from the start room. */
function reach(d: Dungeon): Set<number> {
  const s = d.rooms[0];
  const seen = new Set([s.x + s.z * SIZE]);
  for (const c of seen) {
    const x = c % SIZE;
    const z = (c - x) / SIZE;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (d.at(x + dx, z + dz) === T_FLOOR) seen.add(x + dx + (z + dz) * SIZE);
  }
  return seen;
}

describe('dungeon', () => {
  it('always connects every room and offers an exit, a shop and a treasure', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const d = new Dungeon((seed % 9) + 1, seed);
      const ok = reach(d);
      for (const r of d.rooms) expect(ok.has(r.x + r.z * SIZE), `seed ${seed} room ${r.id}`).toBe(true);
      const types = d.rooms.map((r) => r.type);
      expect(types).toContain(d.depth % 3 === 0 ? 'boss' : 'exit');
      expect(types).toContain('shop');
      expect(types).toContain('treasure');
      expect(types.filter((t) => t === 'trial' || t === 'shrine')).toHaveLength(1);
    }
  });
  it('builds the same floor from the same seed', () => {
    expect(new Dungeon(2, 99).tiles).toEqual(new Dungeon(2, 99).tiles);
  });
  it('blocks a closed gate and frees an open one', () => {
    const d = new Dungeon(1, 5);
    const g = d.rooms[1].gates[0];
    expect(d.solid(g.x, g.z)).toBe(false);
    d.setGate(g, true);
    expect(d.solid(g.x, g.z)).toBe(true);
    d.setGate(g, false);
    expect(d.solid(g.x, g.z)).toBe(false);
  });
});

describe('items and stats', () => {
  it('gives each rarity its number of affixes, and relics a unique effect', () => {
    const rng = new Rng(3);
    for (const slot of SLOTS)
      RARITIES.forEach((t, r) => {
        const it = rollItem(rng, 'warden', 4, r, slot);
        expect(Object.keys(it.stats)).toHaveLength(t.affixes);
        expect(!!it.unique).toBe(r === 4);
        expect(it.power > 0).toBe(slot === 'weapon');
      });
  });
  it('applies talents, and refunds them on reset', () => {
    const h = freshSave().heroes.thornshot;
    const before = deriveStats(h);
    h.talents = { might: 2, vigor: 1 };
    const after = deriveStats(h);
    expect(after.damage).toBeCloseTo(before.damage * 1.24);
    expect(after.maxHp).toBe(before.maxHp + 22);
    respec(h);
    expect(h.picks).toBe(3);
    expect(deriveStats(h).damage).toBeCloseTo(before.damage);
  });
  it('opens a start floor per biome reached', () => {
    const h = freshSave().heroes.warden;
    h.best = 6;
    expect(startFloors(h)).toEqual([1, 4]);
  });
  it('never lets armor cancel a hit', () => {
    expect(damageTaken(10, 0)).toBe(10);
    expect(damageTaken(10, 80)).toBe(5);
    expect(damageTaken(1, 9999)).toBe(1);
  });
});

describe('paths', () => {
  it('opens skills in order and only for the right hero', () => {
    expect(canLearn('warden', [], 'plate')).toBe(true);
    expect(canLearn('warden', [], 'return')).toBe(false);
    expect(canLearn('warden', ['plate'], 'return')).toBe(true);
    expect(canLearn('thornshot', [], 'plate')).toBe(false);
  });
  it('names every skill once, across all heroes', () => {
    const ids = Object.values(PATHS).flatMap((ps) => ps.flatMap((p) => p.nodes.map((n) => n.id)));
    expect(ids).toHaveLength(40);
    expect(new Set(ids).size).toBe(40);
  });
  it('gives a point every second level, enough for everything at level 20', () => {
    expect([1, 2, 3, 4].map((l) => pathPoints(l, []))).toEqual([0, 1, 1, 2]);
    for (const paths of Object.values(PATHS)) expect(pathPoints(20, paths.flatMap((p) => p.nodes.map((n) => n.id)))).toBe(0);
  });
  it('repairs saves without a path or with impossible ones', () => {
    expect(cleanPath('warden', 9, undefined)).toEqual([]);
    expect(cleanPath('warden', 20, ['return', 'plate', 'nope', 'drill'])).toEqual(['plate']);
    expect(cleanPath('warden', 2, ['plate', 'return'])).toEqual(['plate']);
  });
  it('refunds path skills on reset', () => {
    const h = freshSave().heroes.warden;
    h.level = 4;
    h.path = ['plate', 'return'];
    respec(h);
    expect(pathPoints(h.level, h.path)).toBe(2);
  });
});

describe('weapons', () => {
  it('gives every hero three kinds and rolls only their own', () => {
    const rng = new Rng(8);
    for (const hero of ['warden', 'thornshot', 'emberwright', 'cogwright'] as const) {
      expect(kindsOf(hero)).toHaveLength(3);
      const seen = new Set(Array.from({ length: 60 }, () => rollItem(rng, hero, 3, 2, 'weapon').kind));
      expect([...seen].sort()).toEqual([...kindsOf(hero)].sort());
    }
    expect(rollItem(rng, 'warden', 1, 0, 'helm').kind).toBeUndefined();
    expect(rollItem(rng, 'warden', 1, 0, 'weapon', 'pike')).toMatchObject({ kind: 'pike', name: expect.stringContaining('Pike') });
  });
  it('repairs weapons from older saves', () => {
    const old = { slot: 'weapon', hero: 'thornshot' } as Item;
    fixKind(old);
    expect(old.kind).toBe('bow');
    old.kind = 'maul';
    fixKind(old);
    expect(old.kind).toBe('bow');
  });
  it('never counts a different kind of weapon as junk', () => {
    const rng = new Rng(2);
    const worn = rollItem(rng, 'warden', 9, 3, 'weapon', 'maul');
    expect(isJunk(rollItem(rng, 'warden', 1, 0, 'weapon', 'maul'), worn)).toBe(true);
    expect(isJunk(rollItem(rng, 'warden', 1, 0, 'weapon', 'pike'), worn)).toBe(false);
  });
  it('keeps chance-on-hit effects per second equal across kinds, except where capped', () => {
    for (const k of ['hatchets', 'wand', 'censer', 'coil'] as const) expect(procRate(k) / WEAPONS[k].rate).toBeCloseTo(1 / WEAPONS[kindsOf(WEAPONS[k].hero)[0]].rate);
  });
});

describe('saves', () => {
  it('keeps the progress of a save from before the fourth hero', () => {
    const old = freshSave() as unknown as { heroes: Record<string, unknown>; last: string; guide?: number };
    delete old.heroes.cogwright;
    delete old.guide;
    Object.assign(old.heroes.warden as object, { level: 7, gold: 321, path: ['plate'] });
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(old) });
    const s = loadSave();
    vi.unstubAllGlobals();
    expect(s.heroes.warden).toMatchObject({ level: 7, gold: 321, path: ['plate'] });
    expect(s.heroes.cogwright).toMatchObject({ level: 1, kinds: ['wrench'] });
    // Whoever has played before gets no beginner tips.
    expect(s.guide).toBe(-1);
    expect(freshSave().guide).toBe(0);
  });
});

describe('looks', () => {
  it('reads the cut and colours of worn gear, for any item that can drop', () => {
    const rng = new Rng(5);
    for (const slot of ['helm', 'armor', 'charm'] as const)
      for (let i = 0; i < 60; i++) {
        const it = rollItem(rng, 'warden', 3, i % 5, slot);
        const worn = lookOf('warden', { [slot]: it })[slot]!;
        expect(it.name).toContain(worn.cut);
        expect(worn.tier).toBe(it.rarity);
      }
    expect(lookOf('thornshot', {})).toMatchObject({ kind: 'bow', helm: undefined, armor: undefined, charm: undefined });
  });
});
