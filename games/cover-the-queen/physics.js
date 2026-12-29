'use strict';
/* Carrom in centimetres. The same step runs the real shot and the ones the neighbours imagine, so what they plan is what would happen. */
const HALF = 37, RC = 1.59, RS = 2.065, RP = 2.3, PK = HALF - 2.225, BASE = 25.26, BX = 21.9, MU = 105, VMAX = 520;
const POCK = [[-PK, -PK], [PK, -PK], [PK, PK], [-PK, PK]];
/* k: 0 pale, 1 dark, 2 the queen, 3 the striker */
const disc = (k, x, y) => ({ k, x, y, vx: 0, vy: 0, on: 1, r: k === 3 ? RS : RC, m: k === 3 ? 2.8 : 1 });
const copy = (D) => D.map((d) => ({ ...d }));
function setup() { const D = [disc(2, 0, 0)], g = RC * 2 + .03; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6, b = a + Math.PI / 6; D.push(disc(i % 2, Math.cos(a) * g, Math.sin(a) * g), disc(0, Math.cos(a) * g * 2, Math.sin(a) * g * 2), disc(1, Math.cos(b) * g * Math.sqrt(3), Math.sin(b) * g * Math.sqrt(3))); } const c = [0, 0, 0]; for (const d of D) c[d.k]++; D.push(disc(3, 0, -BASE)); return D; }
/* one 240th of a second, cut finer when something is fast; hit(kind, strength, disc) hears about every knock */
function step(D, hit) {
  let v = 0; for (const d of D) if (d.on) v = Math.max(v, Math.abs(d.vx), Math.abs(d.vy)); if (!v) return false; const n = Math.max(1, Math.ceil(v / 240 / .4)), dt = 1 / 240 / n;
  for (let s = 0; s < n; s++) {
    for (const d of D) { if (!d.on) continue; const q = Math.hypot(d.vx, d.vy); if (!q) continue; const k = Math.max(0, q - MU * dt) / q; d.vx *= k; d.vy *= k; d.x += d.vx * dt; d.y += d.vy * dt; let gone = 0; for (let i = 0; i < 4; i++) if ((d.x - POCK[i][0]) ** 2 + (d.y - POCK[i][1]) ** 2 < RP * RP * (d.k === 3 ? .8 : 1)) { d.on = 0; d.pk = i; d.sp = q; d.vx = d.vy = 0; gone = 1; if (hit) hit('pocket', q, d); break; } if (gone) continue;
      const L = HALF - d.r; if (Math.abs(d.x) > L) { d.x = Math.sign(d.x) * L; if (d.vx * d.x > 0) { if (hit) hit('wall', Math.abs(d.vx), d); d.vx *= -.72; d.vy *= .96; } } if (Math.abs(d.y) > L) { d.y = Math.sign(d.y) * L; if (d.vy * d.y > 0) { if (hit) hit('wall', Math.abs(d.vy), d); d.vy *= -.72; d.vx *= .96; } } }
    for (let i = 0; i < D.length; i++) { const a = D[i]; if (!a.on) continue; for (let j = i + 1; j < D.length; j++) { const b = D[j]; if (!b.on) continue; const R = a.r + b.r, dx = b.x - a.x; if (dx > R || dx < -R) continue; const dy = b.y - a.y, q = dx * dx + dy * dy; if (q >= R * R) continue; const l = Math.sqrt(q) || .001, nx = dx / l, ny = dy / l, w = a.m + b.m, o = R - l; a.x -= nx * o * b.m / w; a.y -= ny * o * b.m / w; b.x += nx * o * a.m / w; b.y += ny * o * a.m / w; const rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rv <= 0) continue; const J = 1.93 * rv / w; a.vx -= J * b.m * nx; a.vy -= J * b.m * ny; b.vx += J * a.m * nx; b.vy += J * a.m * ny; if (hit) hit(a.k === 3 || b.k === 3 ? 'strike' : 'tap', rv, a.k === 3 ? b : a); } }
  } return true;
}
const run = (D) => { let n = 0; while (step(D) && ++n < 2600); return D; };
const freeAt = (D, x, y, r, skip) => D.every((d) => d === skip || !d.on || Math.hypot(d.x - x, d.y - y) >= d.r + r);
/* nearest free spot to the middle, for anything that has to come back */
function middle(D, d) { for (let r = 0; r < 30; r += .4) for (let i = 0; i < Math.max(1, r * 8); i++) { const a = i / Math.max(1, r * 8) * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r; if (freeAt(D, x, y, RC + .02, d)) { d.x = x; d.y = y; d.vx = d.vy = 0; d.on = 1; return; } } }
/* nearest free place on the base line for the striker */
function onBase(D, x, side) { const y = side ? BASE : -BASE, st = D.find((d) => d.k === 3); x = Math.max(-BX, Math.min(BX, x)); for (let k = 0; k < 90; k++) for (const s of [1, -1]) { const q = x + s * k * .5; if (Math.abs(q) <= BX && freeAt(D, q, y, RS + .01, st)) return q; } return x; }

/* ---- the rules, kept apart from the drawing ---- */
function newBoard(first = 0) { return { D: setup(), side: first, col: first ? [1, 0] : [0, 1], own: [0, 0], due: [0, 0], queen: -1, pend: false, shots: 0, won: -1, pts: 0 }; }
/* what the pockets swallowed decides what happens next; returns a word for the referee to say */
function settle(S, inn) {
  const s = S.side, o = 1 - s, mine = inn.filter((d) => d.k === S.col[s]), his = inn.filter((d) => d.k === S.col[o]), q = inn.find((d) => d.k === 2), foul = inn.some((d) => d.k === 3), back = []; let say = '', again = false; S.shots++;
  const giveBack = (k, n) => { for (const d of S.D) if (n > 0 && d.k === k && !d.on && !back.includes(d)) { back.push(d); n--; } return n; }, queenBack = () => { back.push(S.D.find((d) => d.k === 2)); S.pend = false; };
  S.own[s] += mine.length; S.own[o] += his.length;
  if (foul) { const n = mine.length + 1, can = Math.min(n, S.own[s]); giveBack(S.col[s], can); S.own[s] -= can; S.due[s] += n - can; if (q || S.pend) queenBack(); say = 'foul'; }
  else { if (q) { if (mine.length) { S.queen = s; say = 'covered'; again = true; } else if (!S.own[s]) { queenBack(); say = 'early'; } else { S.pend = true; say = 'queen'; again = true; } } else if (S.pend) { S.pend = false; if (mine.length) { S.queen = s; say = 'covered'; again = true; } else { queenBack(); say = 'uncovered'; } } else if (mine.length) { again = true; say = 'in'; } else if (his.length) say = 'theirs'; else say = 'miss'; if (S.due[s] && S.own[s]) { const n = Math.min(S.due[s], S.own[s]); giveBack(S.col[s], n); S.own[s] -= n; S.due[s] -= n; } }
  /* nobody may finish while the queen is still out */
  for (const t of [s, o]) if (S.own[t] === 9) { if (S.queen < 0) { giveBack(S.col[t], 1); S.own[t]--; if (S.pend) queenBack(); again = false; say = 'needqueen'; } else if (S.won < 0) { S.won = t; S.pts = 9 - S.own[1 - t] + (S.queen === t ? 3 : 0); } }
  for (const d of back) d.on = 0; for (const d of back) middle(S.D, d); if (!again) S.side = o; return { say, again, back, foul };
}

/* ---- how a neighbour picks a shot; a generator, so it never holds up a frame ---- */
const gauss = () => { let a = 0; for (let i = 0; i < 6; i++) a += Math.random(); return (a - 3) / .707; };
function* ponder(S, B) {
  const s = S.side, f = s ? -1 : 1, Y = -f * BASE, me = S.col[s], T = S.D.filter((d) => d.on && ((d.k === me && (S.queen >= 0 || S.pend || S.own[s] < 8)) || (d.k === 2 && S.own[s] > 0 && !S.pend))), L = []; if (!S.shots) return { x: gauss() * 2, a: Math.PI / 2 * f + gauss() * .02, v: VMAX * .93 };
  const clear = (x0, y0, x1, y1, r, skip) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy); for (const d of S.D) { if (!d.on || d.k === 3 || d === skip) continue; const t = Math.max(0, Math.min(1, ((d.x - x0) * dx + (d.y - y0) * dy) / (l * l))); if (Math.hypot(d.x - x0 - dx * t, d.y - y0 - dy * t) < d.r + r - .06) return false; } return true; };
  for (const t of T) for (const [px, py] of POCK) { const ax = px * .985 - t.x, ay = py * .985 - t.y, al = Math.hypot(ax, ay), ux = ax / al, uy = ay / al, gx = t.x - ux * (RS + RC), gy = t.y - uy * (RS + RC); if (Math.abs(gx) > HALF - RS || Math.abs(gy) > HALF - RS || !clear(t.x, t.y, px, py, RC, t)) continue; const W = HALF - RS, ways = [[gx, gy, 0], [gx, 2 * f * W - gy, 1], [2 * W - gx, gy, 2], [-2 * W - gx, gy, 2]];
    for (const [wx, wy, bank] of ways) { if (bank && !B.bank) continue; for (let i = 0; i <= 14; i++) { const x = -BX + i / 14 * BX * 2, dx = wx - x, dy = wy - Y, l = Math.hypot(dx, dy); if (dy * f < l * .12 || !freeAt(S.D, x, Y, RS, S.D[19])) continue; const ix = bank === 2 ? -dx / l : dx / l, iy = bank === 1 ? -dy / l : dy / l, c = ix * ux + iy * uy; if (c < .3) continue; if (bank) { const k = bank === 1 ? (f * W - Y) / dy : (Math.sign(wx) * W - x) / dx, hx = x + dx * k, hy = Y + dy * k; if (k <= 0 || k >= 1 || Math.abs(hx) > W + .1 || Math.abs(hy) > W + .1 || !clear(x, Y, hx, hy, RS, t) || !clear(hx, hy, gx, gy, RS, t)) continue; } else if (!clear(x, Y, gx, gy, RS, t)) continue; L.push({ x, a: Math.atan2(dy, dx), d: (l + al * 1.6) / c + (bank ? 60 * (1.2 - B.bank) : 0) - (t.k === 2 ? 12 : 0), need: Math.sqrt(2 * MU * (al + 6)) / c, l }); } } }
  L.sort((a, b) => a.d - b.d); let best = null, bs = -1e9; const try1 = (x, a, v) => { const D = copy(S.D), k = D[19]; k.on = 1; k.x = x; k.y = Y; k.vx = Math.cos(a) * v; k.vy = Math.sin(a) * v; run(D); let q = 0, mi = 0, hi = 0, qu = 0; D.forEach((d, i) => { if (d.on || !S.D[i].on) { if (d.k === me && d.on) for (const [px, py] of POCK) q += .5 * Math.max(0, 1 - Math.hypot(px - d.x, py - d.y) / 16); return; } if (d.k === me) mi++; else if (d.k === 2) qu++; else if (d.k !== 3) hi++; }); if (!D[19].on) return -25 - mi * 6; q += mi * 10 - hi * (S.own[1 - s] === 8 && S.queen >= 0 ? 60 : 7); if (qu) q += mi ? 26 : S.own[s] > 5 ? 18 : 9; if (S.pend && mi) q += 20; return q; };
  let n = 0; for (const c of L.slice(0, B.look)) { const u = Math.sqrt(c.need * c.need + 2 * MU * c.l); for (const k of B.pow) { const v = Math.min(VMAX, u * k); let q = try1(c.x, c.a, v); if (B.sure && q > 5) q = (q + try1(c.x, c.a + B.err, v) + try1(c.x, c.a - B.err, v)) / 3; q -= c.d * .012; if (q > bs) { bs = q; best = { x: c.x, a: c.a, v }; } if (++n % 2 === 0) yield; } }
  if (!best || bs < 1) for (let i = 0; i < B.look; i++) { const t = T[i % T.length] || S.D.find((d) => d.on && d.k !== 3), x = onBase(S.D, (Math.random() - .5) * BX * 2, s), a = Math.atan2(Math.max(3, (t.y - Y) * f) * f, t.x - x) + gauss() * .03, v = VMAX * (.4 + Math.random() * .55), q = try1(x, a, v); if (q > bs) { bs = q; best = { x, a, v }; } if (i % 2) yield; }
  best.a += gauss() * B.err; best.v = Math.min(VMAX, best.v * (1 + gauss() * B.err * 3)); return best;
}
