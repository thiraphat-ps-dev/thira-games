// Needs stress.js and tricks.js. Digs a nest out by hand, watches the quiet, and counts nests over several worlds.
window.nestTest = () => {
  const out = {}, P = DR.P;
  out.count = [1, 77, 4242, 90210].map((s) => { DR.freshWorld(s); const n = {}; for (const t of DR.tl) if (t >= 90) n[t - 90] = (n[t - 90] || 0) + 1; return Object.values(n).join('/'); });
  stageUp();
  const q = DR.tl.findIndex((t) => t === 90), i = q % 300, j = Math.floor(q / 300);
  P.x = i + 0.5; P.z = j + 1.75; P.aim = Math.PI; DR.CA.snap = true; DR.select(0);
  let born = 0; const was = new Set();
  for (let n = 0; n < 720; n++) { P.hp = 9999; P.x = i + 0.5; P.z = j + 1.75; P.vx = P.vz = P.kx = P.kz = 0; P.aim = Math.PI; if (n > 540) DR.keys.KeyJ = 1; DR.frame(1 / 60); for (const m of DR.mobs) if (m.nest === q && !was.has(m)) was.add(m), born++; if (n === 535) out.kin = DR.mobs.filter((m) => m.nest === q).length; if (DR.at(i, j) === 0 && !out.t) { out.t = ((n - 540) / 60).toFixed(1); out.dazed = DR.mobs.filter((m) => m.dz > 0).length; out.drops = DR.drops.map((d) => d.id + d.n).join(' '); } }
  DR.keys.KeyJ = 0; out.born = born; out.quiet = JSON.stringify(DR.known.quiet);
  /* nothing may turn up by itself within the ring; count what does over two minutes */
  let near = 0; const old = new Set(DR.mobs); for (const m of DR.mobs) m.hp = 0;
  for (let n = 0; n < 7200; n++) { P.hp = 9999; P.x = i + 0.5; P.z = j + 1.75; DR.frame(1 / 60); for (const m of DR.mobs) if (!old.has(m)) { old.add(m); if (Math.hypot(m.x - i, m.z - j) < 13) near++; m.hp = 0; } }
  out.near = near; out.seenLater = old.size;
  return out;
};
