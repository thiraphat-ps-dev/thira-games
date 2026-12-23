// Dev-only: freeze the game in a staged fight, for looking at a zone.
//   (await import('/test/scene.js')).scene({ hero, depth, foes: ['rattler', ...] })
import '/test/bot.js';

export function scene({ hero = 'warden', depth = 1, foes = [], room = null, secs = 1.2, gap = 2.6 } = {}) {
  const { world: w, ui, view, input, save, tick } = window.game;
  save.last = hero;
  ui.close();
  ui.hud(true);
  w.start(save.heroes[hero], depth);
  const r = room ? w.dungeon.rooms.find((x) => x.type === room) : w.dungeon.rooms.filter((x) => !['start', 'boss'].includes(x.type)).sort((a, b) => b.w * b.h - a.w * a.h)[0];
  if (r) {
    w.hero.x = r.x;
    w.hero.z = r.z + 1;
  }
  for (const x of w.dungeon.rooms) x.state = 'clear';
  if (r) w.active = null;
  // The skill panel opens by itself when points are waiting.
  tick(1 / 40);
  if (ui.panel) ui.close();
  foes.forEach((id, i) => {
    const a = Math.PI * (0.55 + (i / Math.max(1, foes.length)) * 1.6);
    w.summon(id, w.hero.x + Math.sin(a) * gap, w.hero.z + Math.cos(a) * gap);
  });
  input.clear();
  for (let t = 0; t < secs; t += 1 / 40) {
    w.hero.hp = w.stats.maxHp;
    tick(1 / 40);
    if (ui.panel) ui.close();
  }
  view.gl.setAnimationLoop(() => view.render(w.scene));
  return { foes: w.foes.length, rooms: w.dungeon.rooms.map((x) => x.type) };
}
