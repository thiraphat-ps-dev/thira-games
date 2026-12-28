// Paste into the page: plays the rules without drawing, in several styles, and says how each ended.
(() => {
  const g = roadkeep, told = g.told, changed = g.changed; g.told = g.changed = () => {};
  const bot = (style) => {
    g.start(); let t = 0, wave = 0; const log = [], best = [3, 1, 4, 5, 7, 2, 9, 6, 0, 8];
    const order = style === 'few' ? [3, 4] : style === 'random' ? best.slice().sort(() => Math.random() - 0.5) : best;
    while (g.phase === 'play' && t < 900) {
      const built = g.towers.filter(Boolean).length;
      if (g.wave === 0 && (g.gold < 70 || style === 'idle')) g.call();
      if (style === 'rush' && g.wave < 8 && g.foes.length < 4 && g.rest > 0 && g.gold < 70) g.call();
      if (style !== 'idle') {
        const next = order.find((i) => !g.towers[i]), up = order.find((i) => g.towers[i] && g.towers[i].level < 2);
        const grow = up !== undefined && (style === 'tall' || next === undefined || (style !== 'wide' && built >= 3 && built % 2));
        if (grow) { if (g.gold >= [80, 140][g.towers[up].level]) g.upgrade(up); } else if (next !== undefined && g.gold >= 70) g.build(next);
      }
      if (g.wave !== wave) { wave = g.wave; log.push(g.hearts); }
      g.step(0.025); t += 0.025;
    }
    return `${style}: ${g.phase} hearts ${g.hearts} wave ${g.wave} ${Math.round(t)}s gold ${g.gold} towers ${g.towers.map((t) => (t ? t.level + 1 : '-')).join('')} [${log}]`;
  };
  const r = ['spread', 'spread', 'wide', 'few', 'rush', 'random', 'random', 'random', 'tall', 'idle'].map(bot);
  g.told = told; g.changed = changed; return r;
})();
