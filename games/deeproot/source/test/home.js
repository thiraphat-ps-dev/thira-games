// Needs stress.js and tricks.js. Builds a guest room, waits for somebody, furnishes it, rests in it and takes a parcel.
window.house = (x, z, bits = []) => {
  for (let j = 0; j < 7; j++) for (let i = 0; i < 8; i++) { const w = !i || i === 7 || !j || j === 6; DR.fl[(z + j) * 300 + x + i] = 9; DR.lq[(z + j) * 300 + x + i] = 0; DR.setTile(x + i, z + j, w ? 6 : 0); }
  DR.setTile(x + 3, z + 6, 24); DR.setTile(x + 1, z + 1, 53); DR.setTile(x + 5, z + 1, 31); DR.setTile(x + 5, z + 3, 60); DR.setTile(x + 6, z + 3, 61);
  bits.forEach((t, k) => DR.setTile(x + 2 + (k % 3), z + 1 + (k > 2 ? 3 : 0), t));
};
window.homeTest = () => {
  const out = {}, P = DR.P;
  const go = (s) => { for (let i = 0; i < s * 30; i++) { P.hp = Math.max(P.hp, 50); DR.frame(1 / 30); } };
  stageUp(); P.mhp = 100; P.hp = 100;
  const spot = [[157, 177], [166, 177], [157, 185], [166, 185]];
  spot.slice(0, 3).forEach(([x, z]) => house(x, z));
  P.x = 165.6; P.z = 184.5; go(45); out.three = DR.folk.map((f) => f.k);
  house(...spot[3], [63, 62, 64]); go(16); out.before = DR.folk.length;
  DR.known.nests = 1; go(16); out.after = DR.folk.map((f) => f.k);
  const r = DR.room(167, 186); out.cosy = [r.ok, r.cosy, r.lacks.length];
  P.x = 169.5; P.z = 188.5; P.hp = 40; go(12); out.rest = [DR.snug, DR.rested | 0, P.hp | 0, DR.fed('dig')];
  const f = DR.folk.find((q) => q.i === 167 && q.j === 186), g0 = f.g; go(20); out.rate = +((f.g - g0) / 20).toFixed(2);
  f.g = 420; DR.save(); DR.loadWorld(); out.kept = DR.folk.map((q) => [q.k, q.g | 0]); go(1);
  const h = DR.folk.find((q) => q.g >= 420), n = DR.bag.filter(Boolean).length; DR.openTrade(h); DR.frame(1 / 30);
  out.line = document.getElementById('tl').textContent; out.bag = DR.bag.filter(Boolean).slice(n).map((b) => b.id + b.n); out.left = h.g; DR.closePanel();
  const nell = DR.folk.find((q) => q.k === 3); const L = new Set(); for (let i = 0; i < 60; i++) { DR.openTrade(nell); L.add(document.getElementById('tl').textContent); } out.lines = [...L].length; DR.closePanel();
  DR.asks[3].on = 1; const m = DR.spawn('gloop', 160, 183.5); DR.daze(m, 1, 1); out.ask = DR.asks[3].got;
  return out;
};
