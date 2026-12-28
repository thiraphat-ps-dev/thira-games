// Needs stress.js. A miner who tunnels and wanders through one country with the tools you would have there, fighting what comes close.
// Reports how often things happen per ten minutes of play. pace(region, minutes, seed)
window.pace = (b, min, seed = 4242) => {
  DR.freshWorld(seed); DR.startPlay();
  const P = DR.P, K = DR.keys, out = { ring: 0, haz: 0, buried: 0, hurt: 0, dead: 0, kills: 0, dazed: 0, nestSeen: 0, wonderSeen: 0, dug: 0 };
  const kit = [['pick2', 'sword2'], ['pick2', 'sword2', 'arm1'], ['pick3', 'sword3', 'arm1'], ['pick3', 'sword3', 'arm2'], ['pick3', 'sword3', 'arm2'], ['pick4', 'sword4', 'arm3'], ['pick5', 'sword5', 'arm4']][b];
  for (const id of kit) DR.give(id, 1, 1);
  if (kit[2]) DR.wear(kit[2]);
  P.mhp = [100, 120, 140, 160, 160, 200, 240][b]; P.hp = P.mhp;
  /* any open tile of the country with rock beside it */
  const land = (min) => { const all = []; for (let j = 8; j < 292; j++) for (let i = 8; i < 292; i++) if (!DR.at(i, j) && !DR.lqAt(i, j) && DR.bioAt(i, j) === b && DR.D[DR.at(i + 2, j)].s === 1 && Math.hypot(i - 150, j - 150) > min) all.push([i, j]); const p = all[Math.floor(Math.random() * all.length)]; if (p) { P.x = p[0] + 0.5; P.z = p[1] + 0.5; DR.CA.snap = true; } return !!p; };
  const walls = () => { let n = 0; for (const v of DR.tl) if (DR.D[v].s === 1) n++; return n; };
  if (!land(25)) return 'no ground';
  const w0 = walls();
  const slot = (id) => DR.bag.findIndex((q) => q && q.id === id), pick = slot(kit[0]), sword = slot(kit[1]);
  let hp = P.hp, dead = false, dir = 0, turn = 0, marks = 0, solid = 0, stuck = 0, px = P.x, pz = P.z; const nests = new Set(), won = new Set(), starry = new Set();
  const all = (t) => { let n = 0; for (const v of DR.tl) if (v === t) n++; return n; }, b0 = all(76) + all(77), k0 = Object.entries(DR.known).filter(([k]) => k.startsWith('k_')).reduce((a, q) => a + q[1], 0);
  /* nothing solid between the two */
  const clear = (m, d) => { for (let r = 0.4; r < d; r += 0.4) if (DR.D[DR.at(Math.floor(P.x + (m.x - P.x) * r / d), Math.floor(P.z + (m.z - P.z) * r / d))].s) return false; return true; };
  /* choosing a tool starts the dig over, so only choose when it changes */
  let held = -1; const hold = (n) => { if (held !== n) DR.select((held = n)); };
  let gas = 0;
  for (let i = 0; i < min * 60 * 30; i++) {
    turn -= 1 / 30;
    let foe = null, fd = 5; for (const m of DR.mobs) { const d = Math.hypot(m.x - P.x, m.z - P.z); if (m.hp > 0 && d < fd && clear(m, d)) { fd = d; foe = m; } if (m.dz > 0 && !starry.has(m)) { starry.add(m); out.dazed++; } }
    if (turn < 0) { turn = 4 + Math.random() * 8; let best = -1; for (let n = 0; n < 8; n++) { const a = n * Math.PI / 4; let v = Math.random() * 3; for (let r = 1; r < 10; r++) { const i = Math.floor(P.x + Math.sin(a) * r), j = Math.floor(P.z + Math.cos(a) * r); if (DR.bioAt(i, j) !== b || DR.lqAt(i, j)) v -= 2; else if (DR.D[DR.at(i, j)].s === 1) v++; } if (v > best) { best = v; dir = a; } } }
    const a = foe ? Math.atan2(foe.x - P.x, foe.z - P.z) : dir;
    if (foe) { hold(sword); P.aim = a; K.KeyJ = fd < 1.9 ? 1 : 0; } else { hold(pick); P.aim = dir; K.KeyJ = 1; }
    /* the keys walk along the screen, so turn the heading by an eighth */
    const w = a - Math.PI / 4 * 0, sx = Math.sin(w), sz = Math.cos(w), r = (sx - sz) * 0.7071, d = (sx + sz) * 0.7071, go = !foe || fd > 1.3;
    K.KeyD = go && r > 0.38 ? 1 : 0; K.KeyA = go && r < -0.38 ? 1 : 0; K.KeyS = go && d > 0.38 ? 1 : 0; K.KeyW = go && d < -0.38 ? 1 : 0;
    if (P.hp < P.mhp * 0.35 && DR.bag.some((q) => q && q.id === 'potion') && i % 30 === 0) DR.eat && 0;
    DR.frame(1 / 30);
    if (P.hp < hp - 0.5) out.hurt++; hp = P.hp;
    if (P.dead > 0 && !dead) { out.dead++; } if (dead && !(P.dead > 0)) { land(25); hp = P.hp; } dead = P.dead > 0;
    if (DR.gas.length > gas) out.haz++; gas = DR.gas.length;
    const rocks = DR.marks.filter((q) => q.rock).length; if (rocks && !marks) out.haz++; marks = rocks;
    if (i % 15 === 0) {
      const x = Math.floor(P.x), z = Math.floor(P.z);
      for (let q = -7; q < 8; q++) for (let p = -7; p < 8; p++) { const t = DR.at(x + p, z + q); if (t >= 90 && t < 99) nests.add((z + q) * 300 + x + p); if (t >= 100) won.add(t); }
      if (i % 90 === 0) { if (Math.hypot(P.x - px, P.z - pz) < 0.6) { turn = 0; if (++stuck > 3) { land(25); stuck = 0; } } else stuck = 0; px = P.x; pz = P.z; }
    }
  }
  for (const k of ['KeyJ', 'KeyW', 'KeyA', 'KeyS', 'KeyD']) K[k] = 0;
  out.walls = w0 - walls(); out.buried = b0 - all(76) - all(77); out.nestSeen = nests.size; out.wonderSeen = won.size; out.kills = Object.entries(DR.known).filter(([k]) => k.startsWith('k_')).reduce((a, q) => a + q[1], 0) - k0; out.level = DR.skill.dig;
  for (const k in out) if (typeof out[k] === 'number') out[k] = +(out[k] * 10 / min).toFixed(1);
  delete out.ring; delete out.dug; delete out.level;
  return out;
};
