// Dev-only: how far each weapon gets without god mode, and how fast it kills with it.
//   (await import('/test/balance.js')).run({ runs: 3 })
import '/test/bot.js';
import { PATHS } from '/src/game/paths.ts';
import { WEAPONS } from '/src/game/weapons.ts';

const fresh = (h, kind) => {
  const s = window.game.save.heroes[h];
  Object.assign(s, { level: 1, xp: 0, gold: 0, picks: 0, talents: {}, path: [], bag: [], best: 1 });
  s.equip = { weapon: { ...s.equip.weapon, kind, rarity: 0, level: 1, power: 10, stats: {}, unique: undefined } };
};
const orders = (h) => {
  const p = PATHS[h];
  const list = Array.isArray(p) ? p : Object.values(p);
  return list.map((x) => (x.nodes ?? x.skills ?? x).map((n) => n.id ?? n));
};

export function run({ runs = 3, kinds = Object.keys(WEAPONS), god = false, floors = 9, paths = [0, 1], harm = 2.5 } = {}) {
  // The bot dodges better than people do, so everything hurts it more.
  const proto = Object.getPrototypeOf(window.game.world);
  const real = proto.hurtHero;
  proto.hurtHero = function (raw, x, z) {
    real.call(this, raw * harm, x, z);
  };
  const kept = localStorage.getItem('duskdelve-save');
  const out = {};
  for (const kind of kinds)
    for (const side of paths) {
      const hero = WEAPONS[kind].hero;
      const order = [...orders(hero)[side], ...orders(hero)[1 - side]];
      const cleared = [];
      const secs = [];
      const diedTo = {};
      for (let i = 0; i < runs; i++) {
        fresh(hero, kind);
        const r = window.bot({ hero, weapon: kind, depth: 1, floors, god, order, maxTime: 1500 });
        cleared.push(r.floors.length);
        for (const f of r.floors) (secs[f.depth] ??= []).push(f.fight);
        if (r.died) diedTo[r.died.boss ? `${r.died.boss}@${r.died.bossHp.toFixed(1)}` : r.died.depth] = 1;
        if (r.stuck) diedTo[`stuck${r.stuck.depth}`] = 1;
      }
      const avg = (a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
      out[`${kind}/${side}`] = `${avg(cleared)} [${cleared}] fight ${secs.filter(Boolean).map((a) => Math.round(avg(a))).join(' ')} ${Object.keys(diedTo).join(' ')}`;
    }
  proto.hurtHero = real;
  localStorage.setItem('duskdelve-save', kept);
  return out;
}

/** The same, a little at a time so the page stays awake; read `window.balance` meanwhile. */
export async function start({ kinds = Object.keys(WEAPONS), paths = [0, 1], runs = 3, ...rest } = {}) {
  window.balance = { done: false };
  for (const kind of kinds)
    for (const side of paths) {
      for (let i = 0; i < runs; i++) {
        const [line] = Object.values(run({ ...rest, kinds: [kind], paths: [side], runs: 1 }));
        (window.balance[`${kind}/${side}`] ??= []).push(line.replace(/^\S+ /, ''));
        await new Promise((r) => setTimeout(r, 0));
      }
    }
  window.balance.done = true;
}
/** Averages of everything `start` has so far: floors cleared, then seconds of fighting per floor. */
export function summary() {
  const out = {};
  for (const [k, lines] of Object.entries(window.balance)) {
    if (k === 'done') continue;
    const n = lines.map((l) => +l.match(/\[(\d+)/)[1]);
    const f = lines.flatMap((l) => l.match(/fight ([\d ]*)/)[1].trim().split(' ').filter(Boolean).map(Number));
    out[k] = `${n.join()} · ${Math.round(f.reduce((a, b) => a + b, 0) / f.length)}s · ${lines.map((l) => l.match(/[a-z]+@[\d.]+|stuck\d+|\s\d+\s*$/)?.[0]?.trim() ?? '').join(' ')}`;
  }
  return { done: window.balance.done, ...out };
}
