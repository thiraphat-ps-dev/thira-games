// Paste into the console of a page opened with #dev after stress.js, then: await duel(0, 5) fights guardian 0 five times.
// A so-so player on a pretend gamepad: sees danger late, steps out of it most of the time, swings when in reach, drinks when low.
window.KIT = {
  0: { bag: ['sword2'], wear: ['arm1'], hp: 100, tonic: 4 },
  3: { bag: ['sword3'], wear: ['arm2'], hp: 120, tonic: 5 },
  1: { bag: ['sword4'], wear: ['arm3', 'boots'], hp: 120, tonic: 5 },
  4: { bag: ['sword4'], wear: ['arm3', 'boots'], hp: 120, tonic: 5 },
  2: { bag: ['sword5'], wear: ['arm4', 'boots'], hp: 140, tonic: 6 },
  night: { bag: ['sword5'], wear: ['arm4', 'boots', 'crown', 'mitts'], hp: 160, tonic: 8 },
  5: { bag: ['sword6'], wear: ['arm5', 'boots', 'crown', 'mitts'], hp: 180, tonic: 10 },
};
window.duel = (k, n = 3, night = false, slip = 0.18, ms = 6500) => {
  const kit = KIT[night ? 'night' : k], out = [], t0 = performance.now();
  const gp = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  const was = navigator.getGamepads;
  navigator.getGamepads = () => [gp];
  const set = (b, v) => (gp.buttons[b] = { pressed: v, value: v ? 1 : 0 });
  while (out.length < n && performance.now() - t0 < ms) {
    const P = DR.P;
    if (DR.boss) DR.boss.leave();
    for (const m of [...DR.mobs]) DR.hurtMob(m, 1e7, 0, 0, '');
    P.dead = 0; P.hp = 100;
    DR.hearts.fill(night || k === 5 ? 1 : 0);
    for (let i = 0; i < 6; i++) DR.bossDown[i] = night ? 1 : 0;
    if (!!DR.deep !== (k === 5)) { DR.hearts.fill(1); DR.travel(DR.spots().length - 1); if (k !== 5 && !night) DR.hearts.fill(0); }
    region([0, 5, 6, 3, 4, 8][k], 25);
    DR.frame(1 / 60);
    for (const s of ['body', 'head', 'hand', 'feet']) DR.takeOff(s);
    DR.bag.fill(null);
    for (const g of kit.wear) DR.wear(g);
    DR.bag[0] = { id: kit.bag[0], n: 1 };
    DR.bag[1] = { id: 'potion', n: kit.tonic };
    DR.select(0);
    P.mhp = P.hp = kit.hp; P.inv = 1;
    if (!DR.summon(k)) { out.push('no summon'); break; }
    const B = DR.boss.m, h0 = B.hp;
    let t = 0, think = 0, dir = null, hits = 0, last = P.hp, low = 1;
    while (t < 420 && DR.boss && !(P.dead > 0) && performance.now() - t0 < ms + 1500) {
      if ((think -= 1 / 60) <= 0) {
        think = 0.13;
        const seg = [B, ...(B.seg || [])], reach = 1.75 + B.r - 0.35;
        let best = 1e9;
        const wild = Math.random() < slip;
        for (let i = 0; i < 17; i++) {
          const w = (i / 16) * Math.PI * 2, dx = i === 16 ? 0 : Math.sin(w), dz = i === 16 ? 0 : Math.cos(w), sp = 4.6;
          let c = Math.random() * 0.3;
          if (DR.D[DR.at(Math.floor(P.x + dx), Math.floor(P.z + dz))].s || DR.lqAt(Math.floor(P.x + dx), Math.floor(P.z + dz))) c += 4;
          if (!wild) {
            for (const m of DR.marks) if (m.T - m.t > 0.22) { const q = Math.min(m.t, 0.45), d = Math.hypot(P.x + dx * sp * q - m.x, P.z + dz * sp * q - m.z); if (d < m.r + 0.4) c += 8 + (m.r - d) * 2; }
            for (const s of DR.shots) if (!s.mine) for (const q of [0.12, 0.25, 0.4]) if (Math.hypot(P.x + dx * sp * q - s.x - s.vx * q, P.z + dz * sp * q - s.z - s.vz * q) < 0.6) c += 3;
          }
          for (const s of seg) if ((s.y || 0) < 1.3) { const d = Math.hypot(P.x + dx * 0.9 - s.x, P.z + dz * 0.9 - s.z); if (d < (s.r || 0.6) + 0.45) c += 5; }
          c += Math.abs(Math.hypot(P.x + dx * 0.8 - B.x, P.z + dz * 0.8 - B.z) - (reach - 0.25)) * 0.8;
          if (c < best) { best = c; dir = [dx, dz]; }
        }
        set(1, best > 6 && !wild);
        set(2, P.hp < P.mhp * 0.45);
      } else { set(1, false); set(2, false); }
      gp.axes[0] = (dir[0] - dir[1]) * 0.7071; gp.axes[1] = (dir[0] + dir[1]) * 0.7071;
      let q = B, qd = 1e9;
      for (const s of [B, ...(B.seg || [])]) { const d = Math.hypot(s.x - P.x, s.z - P.z); if (d < qd) { qd = d; q = s; } }
      gp.axes[2] = ((q.x - P.x) - (q.z - P.z)) / (qd || 1) * 0.7071; gp.axes[3] = ((q.x - P.x) + (q.z - P.z)) / (qd || 1) * 0.7071;
      set(7, qd < 3.4);
      DR.frame(1 / 60);
      t += 1 / 60;
      if (P.hp < last - 0.5) hits++;
      last = P.hp; low = Math.min(low, P.hp / P.mhp);
    }
    // Out of real time, not beaten: do not count it, and do not leave the guardian standing there.
    if (DR.boss && !(P.dead > 0) && t < 420) { DR.boss.leave(); break; }
    out.push({ won: B.hp <= 0 && !(P.dead > 0), t: Math.round(t), hits, left: Math.round((Math.max(0, B.hp) / h0) * 100), tonic: kit.tonic - (DR.bag.find((b) => b && b.id === 'potion') || { n: 0 }).n, low: +low.toFixed(2) });
    for (let i = 0; i < 5; i++) DR.frame(1 / 60);
  }
  navigator.getGamepads = was;
  const g = out.filter((o) => o.won !== undefined), av = (f) => +(g.reduce((a, o) => a + f(o), 0) / (g.length || 1)).toFixed(1);
  return JSON.stringify({ k, night, n: g.length, won: g.filter((o) => o.won).length, t: av((o) => o.t), hits: av((o) => o.hits), left: av((o) => o.left), tonic: av((o) => o.tonic), low: av((o) => o.low) });
};
