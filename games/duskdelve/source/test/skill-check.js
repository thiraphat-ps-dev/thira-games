// Dev-only, like bot.js. Plays one small fixed scene per path skill, with and
// without it, and lists every skill whose scene came out no better.
import { PATHS } from '../src/game/paths.ts';
import { WEAPONS } from '../src/game/weapons.ts';

const fresh = (h) => {
  const s = window.game.save.heroes[h];
  Object.assign(s, { level: 1, xp: 0, gold: 0, picks: 0, talents: {}, path: [], bag: [], best: 1 });
  s.equip = { weapon: { ...s.equip.weapon, rarity: 0, level: 1, power: 10, stats: {}, unique: undefined, kind: Object.keys(WEAPONS).find((k) => WEAPONS[k].hero === h) } };
  return s;
};

const dealt = (fs) => fs.reduce((a, f) => a + f.max - f.hp, 0);
const attack = (dist, secs = 3) => (c) => {
  const f = c.foe(0, dist);
  c.press('attack');
  c.step(secs);
  return dealt([f]);
};
const cast = (key, dist = 2, secs = 5) => (c) => {
  const fs = [c.foe(0, dist), c.foe(1.2, dist), c.foe(-1.2, dist + 0.6)];
  c.press(key);
  c.step(0.1);
  c.input.clear();
  c.step(secs);
  return dealt(fs);
};
const volley = (c) => {
  const f = c.foe(0, 3.5);
  for (let i = 0; i < 5; i++) c.w.foeShot({ x: c.H.x + 0.3 * i - 0.6, z: c.H.z + 1.6, dmg: 5 }, Math.PI, 1, 0xff0000);
  c.press('attack');
  c.step(0.6);
  return f;
};
const dodge = (secs) => (c) => {
  const f = c.foe(0, 1);
  c.press('dodge');
  c.step(secs);
  return dealt([f]);
};

const SCENES = {
  plate: (c) => c.w.stats.armor + c.w.stats.maxHp,
  return: (c) => dealt([volley(c)]),
  rooted: (c) => (c.press('skill1'), c.step(0.4), c.H.shield),
  grudge: (c) => (volley(c), c.H.grudge),
  wall: (c) => (c.foe(0, 3.6), (c.H.hp = 50), c.press('skill2'), c.step(1.7), c.H.hp),
  heavy: attack(1.5),
  aftershock: cast('skill1'),
  fault: (c) => { c.foe(0, 1.3); const g = c.foe(0, 4.2); c.press('attack'); c.step(3); return dealt([g]); },
  shatter: (c) => { const f = c.foe(0, 2); f.stun = 2; c.w.hurtFoe(f, 100); return dealt([f]); },
  avalanche: cast('skill2', 1.6),
  longdraw: attack(5),
  drill: (c) => { c.foe(0, 2); const g = c.foe(0, 3.6); c.press('attack'); c.step(2); return dealt([g]); },
  mark: (c) => { const f = c.foe(0, 2); c.w.hurtFoe(f, 100, { crit: true }); return Math.max(0, f.mark); },
  secondfan: cast('skill1'),
  deadeye: attack(3),
  barbs: attack(3),
  snare: dodge(3),
  deeproots: (c) => { const fs = [c.foe(0, 3), c.foe(3.5, 3)]; c.press('skill2'); c.step(4); return dealt(fs); },
  harvest: (c) => { const f = c.foe(0, 2); const g = c.foe(1.5, 2); c.w.ignite(f, 1, 0x6fc04c); c.w.hurtFoe(f, 99999); c.step(1); return dealt([g]); },
  thicket: (c) => { c.foe(0, 2); const fs = [c.foe(3.5, -3), c.foe(-3.5, -3)]; c.press('skill2'); c.step(4); return dealt(fs); },
  hotwax: (c) => { const f = c.foe(0, 2); c.w.ignite(f, 20); c.step(2.6); return dealt([f]); },
  flashover: (c) => { const f = c.foe(0, 2); const g = c.foe(1.5, 2); c.w.ignite(f, 1); c.w.hurtFoe(f, 99999); c.step(0.5); return dealt([g]); },
  doublering: cast('skill1'),
  trail: dodge(2),
  shower: cast('skill2'),
  wick: (c) => { const f = c.foe(0, 4); c.step(4); return dealt([f]); },
  twinwick: (c) => { const f = c.foe(0, 4); c.step(4); return dealt([f]); },
  glow: (c) => { c.H.mp = 10; c.w.hurtFoe(c.foe(0, 2), 99999); return c.H.mp; },
  melt: (c) => { const f = c.foe(0, 4); c.step(1.6); return f.slow > 0 ? 1 : 0; },
  vigil: (c) => { c.H.hp = 5; c.w.hurtHero(500, 0, 0); return c.H.hp; },
};

function play(hero, path, scene, weapon) {
  const { world: w, ui, input, save, tick } = window.game;
  const s = fresh(hero);
  s.path = [...path];
  if (weapon) s.equip.weapon.kind = weapon;
  save.last = hero;
  ui.close();
  ui.hud(true);
  w.rng.s = 1;
  w.start(s, 1);
  const r = w.dungeon.rooms[0];
  // Open ground all around, so walls never decide a result.
  for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) w.dungeon.put(r.x + x, r.z + z, 1);
  Object.assign(w.hero, { x: r.x, z: r.z, inv: 0, face: 0, aimX: 0, aimZ: 1 });
  // Random crits would drown the small differences being measured.
  w.stats.crit = 0;
  input.clear();
  input.keyAim = true;
  const real = Math.random;
  let seed = 7;
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  try {
    return scene({
      w,
      input,
      H: w.hero,
      press: (a) => input.press(a),
      foe(dx, dz) {
        const f = w.spawnFoe('sproutling', r.x + dx, r.z + dz);
        Object.assign(f, { hp: 5000, max: 5000, cd: 99, def: { ...f.def, speed: 0, dmg: 0, rate: 99, xp: 0 } });
        return f;
      },
      step(secs) {
        for (let i = 0; i < secs * 40; i++) {
          tick(1 / 40);
          if (ui.panel) ui.close();
        }
      },
    });
  } finally {
    Math.random = real;
    input.clear();
  }
}

window.skillCheck = () => {
  const table = {};
  const bad = [];
  for (const hero of Object.keys(PATHS))
    for (const p of PATHS[hero])
      p.nodes.forEach(({ id }, i) => {
        const before = p.nodes.slice(0, i).map((n) => n.id);
        const a = play(hero, before, SCENES[id]);
        const b = play(hero, [...before, id], SCENES[id]);
        table[id] = [Math.round(a * 10) / 10, Math.round(b * 10) / 10];
        if (!(b > a)) bad.push(id);
      });
  return { table, bad };
};

/** Damage in 6 s of holding attack: to one enemy at the weapon's range, and to a pack of five. */
window.weaponCheck = () =>
  Object.fromEntries(
    Object.keys(WEAPONS).map((k) => {
      const hold = (spots) => (c) => {
        const fs = spots.map(([x, z]) => c.foe(x, WEAPONS[k].range + 0.5 + z));
        // Pin them, or knockback decides the result.
        for (const f of fs) for (const k of ['kx', 'kz']) Object.defineProperty(f, k, { get: () => 0, set() {} });
        c.press('attack');
        c.step(6);
        return Math.round(dealt(fs));
      };
      const { hero } = WEAPONS[k];
      return [k, [play(hero, [], hold([[0, 0]]), k), play(hero, [], hold([[0, 0], [0.9, 0.2], [-0.9, 0.2], [0.5, 1], [-0.5, 1]]), k)]];
    }),
  );

/** Path skills that change basic attacks, tried with every weapon of the hero. */
window.comboCheck = () => {
  const bad = [];
  const need = { warden: ['return', 'grudge', 'heavy', 'fault'], thornshot: ['longdraw', 'drill', 'deadeye', 'barbs'] };
  for (const [hero, ids] of Object.entries(need))
    for (const k of Object.keys(WEAPONS).filter((x) => WEAPONS[x].hero === hero))
      for (const id of ids) {
        const nodes = PATHS[hero].find((p) => p.nodes.some((n) => n.id === id)).nodes.map((n) => n.id);
        const before = nodes.slice(0, nodes.indexOf(id));
        const line = (c) => {
          const fs = [2, 2.8, 3.6, 4.4, 5.2].map((z) => c.foe(0, z));
          c.press('attack');
          c.step(2);
          return dealt(fs);
        };
        const scene = id === 'heavy' ? attack(1.2) : id === 'drill' ? line : id === 'deadeye' ? attack(3, 5) : SCENES[id];
        const a = play(hero, before, scene, k);
        const b = play(hero, [...before, id], scene, k);
        if (!(b > a)) bad.push([k, id, a, b]);
      }
  return bad;
};

/** Full runs per path from a fresh hero; `count` keeps one call short. */
window.balance = (hero, which, count = 2, weapon = null, floors = 9) => {
  const order = which === null ? [] : [...PATHS[hero][which].nodes, ...PATHS[hero][1 - which].nodes].map((n) => n.id);
  const runs = [];
  for (let i = 0; i < count; i++) {
    fresh(hero);
    const l = window.bot({ hero, floors, order, weapon, maxTime: 1800 });
    runs.push(l.stuck ? { stuck: l.stuck } : `${l.died ? `died ${l.died.depth}` : 'done'} ${l.t}s`);
  }
  return runs;
};
