// Needs stress.js and tricks.js. Holds the strike through a dash with each kind of weapon, among creatures set round the player.
window.burstTest = () => {
  const out = {}, P = DR.P;
  for (const id of ['sword2', 'spear1', 'bow1', 'staff1', 'pick']) {
    stageUp(); if (id !== 'pick') DR.give(id, 1, 1); DR.give('arrow', 10, 1);
    DR.select(Math.max(0, DR.bag.findIndex((b) => b && b.id === id)));
    P.x = 165.5; P.z = 184.5; P.aim = 0; P.cd = 0;
    DR.inp.dash = false; DR.keys.KeyJ = 1; DR.keys.Space = 0;
    const M = [0, 1, 2, 3].map((k) => { const a = (k / 4) * Math.PI * 2; const m = DR.spawn('husk', 165.5 + Math.sin(a) * 1.9, 184.5 + 2.3 + Math.cos(a) * 1.9); m.hp = m.mhp = 1e5; return m; });
    const far = DR.spawn('husk', 165.5, 190.6); far.hp = far.mhp = 1e5; far.dz = 9; M.forEach((m) => (m.dz = 9));
    const arrows = () => DR.bag.reduce((a, b) => a + (b && b.id === 'arrow' ? b.n : 0), 0), a0 = arrows();
    P.dsh = 1e-9; let shots = 0; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }));
    for (let i = 0; i < 22; i++) { P.hp = 9999; DR.frame(1 / 60); shots = Math.max(shots, DR.shots.length); if (i === 13 && window.burstSnap === id) { snap(); DR.keys.KeyJ = 0; return id; } }
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ', bubbles: true }));
    out[id] = { hit: M.map((m) => 1e5 - Math.round(m.hp)), far: 1e5 - Math.round(far.hp), shots, arrows: a0 - arrows(), z: +P.z.toFixed(1), burst: DR.known.burst || 0 };
    DR.keys.KeyJ = 0; for (let i = 0; i < 60; i++) DR.frame(1 / 60);
  }
  return out;
};
