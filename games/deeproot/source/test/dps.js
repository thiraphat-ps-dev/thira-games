// Needs stress.js and tricks.js. Damage per second against something as big as a guardian that stands still: plain strikes, then a dash before every one it can be had for.
window.dpsTest = (gap = 1.6, quick = false) => {
  const out = {}, P = DR.P;
  for (const id of ['sword3', 'spear1', 'bow2', 'staff1']) {
    const row = [];
    for (const dash of [false, true]) {
      stageUp(); DR.give(id, 1, 1); DR.give('arrow', 900, 1); DR.select(DR.bag.findIndex((b) => b && b.id === id));
      const m = DR.spawn('husk', 165.5, 178.5); Object.assign(m, { boss: 1, r: 1.3, hp: 1e7, mhp: 1e7, y: 0 });
      /* a guardian that only stands there: keep it out of its own rules */
      const x = m.x, z = m.z; m.boss = 0; DR.MD.husk.r0 = DR.MD.husk.r0 || DR.MD.husk.r; DR.MD.husk.r = 1.3;
      P.cd = 0; P.dcd = 0; DR.keys.KeyJ = 1; let t = 0; const T = 20;
      for (let i = 0; i < T * 60; i++) {
        P.hp = 9999; P.inv = 9; m.dz = 0; m.x = x; m.z = z; m.kx = m.kz = 0; m.seen = 0;
        if (!(P.dt > 0)) { P.x = x; P.z = z + 1.3 + gap - 0.6; P.aim = Math.PI; P.vx = P.vz = 0; }
        if (dash && P.dcd < 0) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }));
        if (quick && P.dcd > 0.45) P.dcd = 0.45;
        for (const o of DR.mobs) if (o !== m) o.hp = 0;
        DR.frame(1 / 60);
        /* a dash straight in would end inside it */
        if (P.dt > 0) { P.x = x; P.z = z + 1.3 + gap - 0.6; }
        P.aim = Math.PI; window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ', bubbles: true }));
      }
      row.push(Math.round((1e7 - m.hp) / T)); DR.keys.KeyJ = 0; DR.MD.husk.r = DR.MD.husk.r0; m.hp = 0;
    }
    out[id] = [...row, +(row[1] / row[0]).toFixed(2)];
  }
  return out;
};
