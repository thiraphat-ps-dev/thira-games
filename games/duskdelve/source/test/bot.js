// Dev-only: paste into the console of the dev build. Plays the game at many
// times real speed through the same input object a player uses.
import { WEAPONS } from '../src/game/weapons.ts';

window.bot = function bot({ hero = 'warden', depth = 1, floors = 1, god = false, order = null, weapon = null, maxTime = 600, stop } = {}) {
  const { world: w, ui, input, save, tick } = window.game;
  save.last = hero;
  ui.close();
  ui.hud(true);
  w.start(save.heroes[hero], depth);
  if (weapon) {
    w.save.equip.weapon.kind = weapon;
    w.setHeroModel();
    ui.hud(true);
  }
  const log = { floors: [], stuck: null, minHp: 1, potions: 0 };
  const D = w.dungeon.constructor;
  void D;
  let t = 0;
  let floorT = 0;
  let fightT = 0;
  let path = [];
  let pathT = 0;
  const go = (x, z) => {
    const dx = x - w.hero.x;
    const dz = z - w.hero.z;
    const l = Math.hypot(dx, dz) || 1;
    input.moveX = ((dx - dz) / l) * Math.SQRT1_2;
    input.moveY = (-(dx + dz) / l) * Math.SQRT1_2;
    return l;
  };
  const route = (tx, tz) => {
    const S = 120;
    const from = Math.round(w.hero.x) + Math.round(w.hero.z) * S;
    let goal = Math.round(tx) + Math.round(tz) * S;
    // Altars and the brazier stand on their own tile: stop beside them.
    if (w.dungeon.at(goal % S, Math.floor(goal / S)) !== 1) goal = [goal + 1, goal + S, goal - 1, goal - S].find((n) => w.dungeon.at(n % S, Math.floor(n / S)) === 1) ?? goal;
    const prev = new Map([[from, -1]]);
    for (const c of prev.keys()) {
      if (c === goal) break;
      for (const n of [c + 1, c - 1, c + S, c - S]) if (!prev.has(n) && w.dungeon.at(n % S, Math.floor(n / S)) === 1) prev.set(n, c);
    }
    const out = [];
    for (let c = goal; c !== undefined && c !== -1; c = prev.get(c)) out.unshift([c % S, Math.floor(c / S)]);
    return out;
  };
  input.keyAim = true;
  const start = w.depth;
  while (t < maxTime) {
    const dt = 1 / 40;
    t += dt;
    floorT += dt;
    if (w.active) fightT += dt;
    if (ui.panel === 'talents') document.querySelector('[data-t]').click();
    if (ui.panel === 'paths') ui.close();
    if (order) {
      const h = w.save;
      while (h.path.length < Math.floor(h.level / 2) && order[h.path.length]) {
        h.path.push(order[h.path.length]);
        w.refreshStats();
      }
    }
    if (ui.panel === 'win') document.querySelector('[data-next]').click();
    if (ui.panel === 'dead' || w.over) {
      log.died = { depth: w.depth, t: Math.round(t), boss: w.boss?.id, bossHp: w.boss && w.boss.hp / w.boss.max };
      break;
    }
    if (god) w.hero.hp = w.stats.maxHp;
    log.minHp = Math.min(log.minHp, w.hero.hp / w.stats.maxHp);
    input.keyAim = true;
    input.moveX = input.moveY = 0;
    const foe = w.foes.reduce((a, f) => (!a || Math.hypot(f.x - w.hero.x, f.z - w.hero.z) < Math.hypot(a.x - w.hero.x, a.z - w.hero.z) ? f : a), null);
    if (w.hero.hp < w.stats.maxHp * 0.4 && w.hero.potions) {
      input.press('potion');
      log.potions++;
    }
    if (foe) {
      const d = Math.hypot(foe.x - w.hero.x, foe.z - w.hero.z) - foe.r;
      const want = WEAPONS[w.save.equip.weapon.kind].range;
      if (d < want + 1.5) input.press('attack');
      else input.held.delete('attack');
      pathT -= dt;
      if (d > want) {
        if (pathT <= 0) {
          pathT = 0.3;
          path = route(foe.x, foe.z).slice(1);
        }
        if (path.length > 1) {
          if (go(path[0][0], path[0][1]) < 0.4) path.shift();
        } else go(foe.x, foe.z);
      } else if (hero !== 'warden') go(2 * w.hero.x - foe.x + (foe.z - w.hero.z), 2 * w.hero.z - foe.z - (foe.x - w.hero.x));
      if (d < 4 && Math.random() < 0.05) input.press(Math.random() < 0.5 ? 'skill1' : 'skill2');
      const danger = w.shots.some((s) => s.foe && Math.hypot(s.x - w.hero.x, s.z - w.hero.z) < 1.3);
      if (danger && Math.random() < 0.2) input.press('dodge');
    } else {
      input.held.delete('attack');
      const next = w.dungeon.rooms.find((r) => r.state === 'idle') ?? w.dungeon.rooms.find((r) => !r.seen);
      const drop = !w.active && w.chests.find((c) => c.open < 0);
      const altar = !w.blessing && !next && w.altars[0];
      const fire = !next && w.brazier && !w.brazier.lit && w.brazier;
      const target = drop || altar || fire || next || w.portal;
      if ((target === altar || target === fire) && target && Math.hypot(target.x - w.hero.x, target.z - w.hero.z) < 1.5) input.press('use');
      if (target && !w.active) {
        pathT -= dt;
        if (pathT <= 0 || path.length < 1) {
          pathT = 1;
          path = route(target.x, target.z).slice(1);
        }
        if (path.length) {
          if (go(path[0][0], path[0][1]) < 0.35) path.shift();
        } else go(target.x, target.z);
        if (target === w.portal && Math.hypot(w.portal.x - w.hero.x, w.portal.z - w.hero.z) < 1) input.press('use');
      }
    }
    const before = w.depth;
    tick(dt);
    if (stop?.(w)) break;
    if (w.depth !== before) {
      log.floors.push({ depth: before, secs: Math.round(floorT), fight: Math.round(fightT), lvl: w.save.level, gold: w.save.gold, bag: w.save.bag.length });
      for (const it of [...w.save.bag]) {
        // Same loot, but always as the kind under test.
        if (weapon && it.kind) it.kind = weapon;
        const cur = w.save.equip[it.slot];
        const score = (i) => (i ? i.power * 6 + i.rarity * 20 + i.level * 4 : 0);
        if (score(it) > score(cur)) w.save.equip[it.slot] = it;
      }
      w.save.bag.length = 0;
      w.refreshStats();
      floorT = fightT = 0;
      if (w.depth - start >= floors) break;
    }
    if (floorT > 240) {
      log.stuck = { depth: w.depth, hero: [w.hero.x, w.hero.z], foes: w.foes.map((f) => [f.id, f.x, f.z]), pending: w.pending, active: w.active?.id };
      break;
    }
  }
  input.clear();
  log.t = Math.round(t);
  return log;
};
