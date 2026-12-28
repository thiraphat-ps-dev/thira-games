// Needs stress.js. The longest frame while jumping from place to place, and how long the dark lasts. Frames are counted with the picture drawn.
window.jumpTest = (n = 8) => {
  DR.freshWorld(4242); DR.startPlay(); DR.P.inv = 1e9; for (let i = 0; i < 30; i++) { DR.frame(1 / 60); DR.stage.render(); }
  const out = [];
  for (let k = 0; k < n; k++) {
    const p = near((i, j) => !DR.at(i, j) && !DR.lqAt(i, j) && DR.bioAt(i, j) === 1 + (k % 6), 30 + Math.random() * 60);
    if (!p) continue;
    DR.P.x = p[0] + 0.5; DR.P.z = p[1] + 0.5; DR.CA.snap = true;
    let dark = 0, worst = 0, ms = 0;
    for (let i = 0; i < 90; i++) { const t = performance.now(); DR.frame(1 / 60); const a = performance.now() - t; DR.stage.render(); worst = Math.max(worst, a); if (document.getElementById('veil').className) { dark++; ms += a; } }
    out.push([DR.bioAt(...p), +worst.toFixed(1), dark, Math.round(ms)]);
  }
  return out;
};
