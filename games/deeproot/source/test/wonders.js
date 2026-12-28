// Needs stress.js and tricks.js. wonderShow(on) lines all nine up; wonderTest() finds and wakes each one in real worlds.
window.wonderShow = (on) => {
  stageUp();
  for (let j = 164; j < 192; j++) for (let i = 146; i < 186; i++) { DR.lq[j * 300 + i] = 0; if (DR.at(i, j) !== 32) DR.setTile(i, j, 0); }
  for (let k = 0; k < 9; k++) DR.setTile(158 + (k % 3) * 5 + (k / 3 | 0) * 0, 172 + (k / 3 | 0) * 5, 100 + k + (on ? 10 : 0));
  DR.P.x = 160.5; DR.P.z = 174.6; DR.P.inv = 1e9; DR.CA.snap = true; for (const m of DR.mobs) m.hp = 0; STEP(3);
};
window.wonderTest = () => {
  const out = {};
  out.have = [1, 77, 4242, 90210].map((s) => { DR.freshWorld(s); return Object.keys(DR.stands).length || DR.tl.filter((t) => t >= 100).length; });
  DR.freshWorld(4242); DR.startPlay(); DR.hearts.fill(1); DR.P.hp = DR.P.mhp = 9999; const P = DR.P, woke = [];
  const wake = () => { for (const b of Object.keys(DR.stands)) { const [i, j] = DR.stands[b]; P.x = i + 0.5; P.z = j + 2.6; DR.CA.snap = true; P.inv = 99; for (let q = 0; q < 20; q++) DR.frame(1 / 60); const [, , id, n] = DR.WONDER[b]; DR.interact(i, j + 1); const early = DR.at(i, j); DR.give(id, n, 1); DR.interact(i, j + 1); woke.push([+b, early, DR.at(i, j), !!DR.known['won' + b]]); } };
  out.dig0 = DR.fed('dig'); wake(); DR.climb(); wake(); out.woke = woke.map((w) => w.join(':')).join(' '); out.fed = ['mend', 'run', 'staff', 'arm', 'bow', 'dmg', 'dig'].map((k) => k + DR.fed(k).toFixed(2)).join(' ');
  /* every one that is awake can be travelled to, from the other end of the world */
  out.went = Object.keys(DR.stands).map((b) => { const [i, j] = DR.stands[b]; P.x = 150.5; P.z = 154.5; DR.travel(DR.spots().findIndex((s) => s[1] === i && s[2] === j + 2)); return +Math.hypot(P.x - i - 0.5, P.z - j - 0.5).toFixed(1); });
  DR.save(); DR.loadWorld(); out.kept = Object.values(DR.stands).length + '/' + DR.tl.filter((t) => t >= 110).length;
  return out;
};
