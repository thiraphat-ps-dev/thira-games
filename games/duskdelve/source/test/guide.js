// Dev-only: a first run on an empty save, listing every beginner tip as it shows up.
//   (await import('/test/guide.js')).firstRun()
import '/test/bot.js';
import { freshSave } from '/src/game/save.ts';

export function firstRun({ hero = 'warden', floors = 1 } = {}) {
  const { save, ui } = window.game;
  Object.assign(save, freshSave());
  const seen = [];
  let last = '';
  const spy = () => {
    const text = ui.tip.hidden ? '' : `${ui.tip.classList.contains('ok') ? 'done: ' : ''}${ui.tip.textContent}`;
    if (text && text !== last) seen.push(text);
    last = text;
    return false;
  };
  const r = window.bot({ hero, depth: 1, floors, god: true, stop: spy });
  return { seen, guide: save.guide, cleared: r.floors.length };
}
