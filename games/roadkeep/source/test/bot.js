// Paste into the page. `bot(stage, style, hard)` plays the rules without drawing
// and says how it ended; `bot.all()` plays every stage in every style.
window.bot = (stage, style = 'mix', hard = 1, endless = false) => {
  const g = roadkeep, told = g.told, changed = g.changed;
  g.told = g.changed = () => {};
  if (g.stage !== stage || g.phase !== 'title') g.lay(stage);
  g.hard = hard; g.endless = endless; g.start();
  const cost = { bow: [70, 80, 140, 230, 230], bomb: [110, 110, 170, 270, 270], mage: [100, 110, 170, 250, 250], camp: [70, 80, 130, 230, 230] };
  const kinds = { mix: ['bow', 'bomb', 'mage', 'camp', 'bow', 'mage', 'bomb'], bows: ['bow'], bombs: ['bomb'], mages: ['mage'], camps: ['camp'], shoot: ['bow', 'bomb', 'mage'], random: ['bow', 'bomb', 'mage', 'camp'].sort(() => Math.random() - 0.5), few: ['bow', 'mage'], wide: ['bow', 'bomb', 'mage'], idle: [], plan: Array.from({ length: 7 }, () => ['bow', 'bomb', 'mage', 'bow', 'mage', 'bomb', 'camp'][Math.floor(Math.random() * 7)]), rush: ['bow', 'bomb', 'mage'] }[style].filter((k) => stage >= { bow: 0, bomb: 0, mage: 1, camp: 2 }[k]);
  let order = [...g.towers.keys()]; if (stage === 0) order = [3, 1, 4, 5, 7, 2, 9, 6, 0, 8];
  if (style === 'random') order.sort(() => Math.random() - 0.5);
  if (style === 'few') order = order.slice(0, 3);
  let t = 0, wave = 0, k = 0; const log = [];
  while (g.phase === 'play' && t < 2400) {
    if (style !== 'idle' && kinds.length) {
      const free = order.find((i) => !g.towers[i]), built = g.towers.filter(Boolean).length, ups = order.filter((i) => g.towers[i] && g.next(i).length && (g.towers[i].level < 2 || stage >= 2));
      const up = ups.sort((a, b) => g.towers[a].level - g.towers[b].level)[0];
      const grow = up !== undefined && (free === undefined || (style !== 'wide' && built >= 4 && built % 2 === 0 && g.towers[up].level < 2) || built >= 9);
      if (grow) { const tw = g.towers[up], n = g.next(up), to = n[Math.floor((style === 'plan' ? Math.random() : ((up * 7 + 1) % n.length) / n.length) * n.length)]; if (g.gold >= cost[tw.kind][to]) g.upgrade(up, to); }
      else if (free !== undefined) { const kind = kinds[k % kinds.length]; if (g.gold >= cost[kind][0]) { g.build(free, kind); k++; } }
      if (g.wave === 0 && (g.gold < 70 || t > 5)) g.call();
      if (style === 'rush' && g.rest > 0 && g.foes.length < 3) g.call();
    } else if (!g.wave) g.call();
    if (g.wave !== wave) { wave = g.wave; log.push(g.hearts); }
    g.step(0.025); t += 0.025;
  }
  g.told = told; g.changed = changed;
  return `${stage + 1} ${style}: ${g.phase} h${g.hearts} w${g.wave} ${Math.round(t)}s gold ${g.gold} ${g.towers.map((t) => (t ? t.kind[0] + (t.kind === 'bomb' ? 'o' : '') + (t.level + 1) : '-')).join(' ')} [${log}]`;
};
bot.all = (styles = ['mix', 'shoot', 'random', 'wide', 'few', 'idle'], hard = 1) => { const out = []; for (let s = 0; s < 9; s++) for (const k of styles) out.push(bot(s, k, hard)); return out; };
// Can it be won at all? Tries different plans until one works.
bot.can = (stage, hard, tries = 25) => { let best = ''; for (let i = 1; i <= tries; i++) { const r = bot(stage, 'plan', hard); if (r.includes('won')) return `stage ${stage + 1} hard ${hard}: won on try ${i}, ${r}`; best = r; } return `stage ${stage + 1} hard ${hard}: not in ${tries}, last ${best}`; };
