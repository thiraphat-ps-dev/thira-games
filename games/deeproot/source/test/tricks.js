// Paste into the console of a page opened with #dev. nestShow() lines the nests up; tricks() tries every weakness once.
window.STEP = (n) => { for (let i = 0; i < n; i++) DR.frame(1 / 60); DR.stage.render(); };
window.stageUp = (b = 1) => {
  DR.freshWorld(4242); DR.startPlay(); document.getElementById('load').hidden = true;
  DR.hearts.fill(0); DR.P.hp = DR.P.mhp = 9999;
  for (let j = 176; j < 192; j++) for (let i = 156; i < 176; i++) { DR.lq[j * 300 + i] = 0; DR.setTile(i, j, 0); }
  DR.P.x = 165.5; DR.P.z = 186.5; DR.CA.snap = true; DR.mobs.forEach((m) => (m.hp = 0)); STEP(2);
};
window.nestShow = (from = 0) => {
  stageUp();
  for (let k = 0; k < 9; k++) DR.setTile(159 + (k % 5) * 3, 179 + (k > 4 ? 4 : 0), 90 + k);
  DR.P.x = 165; DR.P.z = 182; DR.P.inv = 1e9; DR.CA.snap = true; STEP(3);
};
/* each returns whether the creature ended up seeing stars, and whether the notebook wrote it down */
window.tricks = () => {
  const out = {}, P = DR.P;
  const run = (k, x, z, sec, act) => {
    stageUp(); DR.known['w_' + k] = 0;
    const m = DR.spawn(k, x, z); m.hp = m.mhp = 1e5; m.seen = 9; P.inv = 0;
    let dz = 0;
    for (let i = 0; i < sec * 60 && !dz; i++) { for (const o of DR.mobs) if (o !== m) o.hp = 0; P.hp = 9999; act && act(m, i); DR.frame(1 / 60); dz = m.dz > 0; }
    out[k] = dz && !!DR.known['w_' + k];
    return m;
  };
  const wall = (t) => { for (let j = 176; j < 192; j++) DR.setTile(167, j, t); };
  const hold = (id) => { DR.give(id, 1, 1); const n = DR.bag.findIndex((b) => b && b.id === id); if (n > 7) { DR.bag[0] = DR.bag[n]; DR.bag[n] = null; DR.select(0); } else DR.select(n); };
  run('gloop', 163.5, 186.5, 8, (m) => m.y > 0.35 && DR.hurtMob(m, 5, 0));
  /* a wall two steps behind the player, who steps aside once the lunge has begun */
  for (const k of ['husk', 'scarab', 'shardling', 'rime']) {
    if (k === 'rime') { run(k, 163.5, 186.5, 6, (m, i) => i || hold('torch')); continue; }
    run(k, 162.5, 186.5, 12, (m, i) => { if (!i) wall(k === 'scarab' ? 3 : 72); P.z = (k === 'husk' ? m.st === 2 : m.st && m.wt < 0.9) ? 184 : m.z; P.x = 166.4; });
    if (k === 'scarab') { let n = 0; for (let j = 176; j < 192; j++) n += DR.at(167, j) === 0; out.wallBroken = n; }
  }
  run('bat', 163.5, 186.5, 6, (m) => { P.dt = 0.1; P.dx = P.dz = 0; P.x = m.x + 0.4; P.z = m.z; });
  run('spore', 161.5, 186.5, 8, (m) => m.st && DR.hurtMob(m, 5, 0));
  run('wisp', 161.5, 186.5, 12, (m, i) => { i || hold('sword2'); DR.keys.KeyJ = 1; P.cd = Math.min(P.cd, 0.05); P.aim = Math.atan2(m.x - P.x, m.z - P.z); });
  DR.keys.KeyJ = 0;
  run('gnaw', 162.5, 186.5, 10, (m, i) => { if (!i) for (let j = 176; j < 192; j++) for (let a = 156; a < 176; a++) DR.fl[j * 300 + a] = 9; });
  run('shade', 161.5, 186.5, 12, (m, i) => i || DR.setTile(162, 184, 19));
  run('thorn', 162.5, 186.5, 10, (m) => { if (m.st) { P.x = m.x - Math.sin(m.la) * 1.2; P.z = m.z - Math.cos(m.la) * 1.2; DR.hurtMob(m, 5, 0); } });
  run('cinder', 162.5, 186.5, 8, (m, i) => { i || hold('can'); DR.fill(); DR.keys.KeyJ = 1; P.cd = Math.min(P.cd, 0); P.x = m.x + 1.2; P.z = m.z; P.aim = -Math.PI / 2; });
  DR.keys.KeyJ = 0;
  return out;
};
