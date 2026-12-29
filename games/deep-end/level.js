'use strict';
/* Deep End: the halls, and the ball that rolls through them. No drawing in here, so it can be tested on its own. */
const PROF = [(t) => t, (t) => 1 - Math.sqrt(Math.max(0, 1 - t * t)), (t) => Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t))), (t) => t * t * (3 - 2 * t)];
const HALLS = [
  { name: 'The Long Hall', w: 128, h: 21, start: [7, 6.5], build(l) {
    /* the way in */
    l.open(2, 6, 32, 16); l.ramp(2, 6, 3, 3, -1, 1); l.hoop(10.5, 6.95); l.fill(14, 6, 17, 7); l.fill(17, 6, 22, 8); l.ramp(22, 6, 5, 2, -1, 3); l.hoop(19.5, 10.1); l.urchin(29.4, 6);
    l.open(32, 6, 36, 8, 1); l.hoop(34, 6.95);
    /* the first pool */
    l.open(36, 1, 64, 17); l.near(36, 0, 64, 6); l.fill(36, 1, 38, 6); l.fill(62, 1, 64, 6); l.ramp(38, 1, 6, 5, -1, 3); l.ramp(54, 1, 8, 5, 1, 3); l.pool(38, 62, 1, 5.3); l.fill(41, 6, 43, 7); l.fill(46, 7, 48, 8); l.fill(51, 6, 53, 7); l.hoop(49.5, 9.2); l.hoop(50.2, 1.95); l.urchin(47, 1); l.mine(55.6, 8.6, 0, 1.7, 3.4);
    /* the brush, the board */
    l.open(64, 6, 66, 9, 1); l.open(66, 6, 88, 17); l.lamp(62.9, 6); l.pump(65, 6, 0); l.brush(69, 74.5, 6); l.board(77.4, 6, 1); l.fill(79, 6, 84, 11); l.hoop(81.5, 11.95); l.board(85, 6, -1); l.pump(87, 6, 1);
    /* the second pool, only for something that floats */
    l.open(88, 6, 92, 9, 1); l.lamp(89, 6); l.open(92, 2, 106, 16); l.near(92, 0, 106, 6); l.fill(104, 2, 106, 6); l.pool(92, 104, 2, 5.4); for (const x of [93, 94.3, 95.5, 97, 98.4, 99.5, 101, 102.3, 103.3]) l.urchin(x, 2); l.hoop(97.4, 5.9, 1.15); l.mine(101, 8.1, 0, 1.5, 3);
    l.open(106, 6, 112, 9, 1); l.crack(109, 6, 1, 3);
    /* the door */
    l.open(112, 6, 126, 17); l.near(112, 6, 126, 17); l.fill(115, 6, 118.0, 8); l.hoop(116.5, 9.4, 1.15); l.ramp(123, 6, 3, 3, 1, 1); l.door(121, 8.1);
  } },
];
function Hall(def) {
  const W = def.w, H = def.h, g = new Uint8Array(W * H).fill(1), nr = new Uint8Array(W * H), l = { W, H, g, nr, ramps: [], pools: [], hoops: [], urchins: [], mines: [], brushes: [], boards: [], pumps: [], lamps: [], cracks: [], start: def.start }, box = (a, b, c, d, f) => { for (let y = b; y < d; y++) for (let x = a; x < c; x++) f(y * W + x); };
  Object.assign(l, { open: (a, b, c, d, n) => box(a, b, c, d, (i) => { g[i] = 0; if (n) nr[i] = 1; }), near: (a, b, c, d) => box(a, b, c, d, (i) => (nr[i] = 1)), fill: (a, b, c, d) => box(a, b, c, d, (i) => (g[i] = 1)), ramp: (x, y, w, h, dir, c) => l.ramps.push({ x, y, w, h, dir, c }), pool: (x0, x1, y0, y1) => l.pools.push({ x0, x1, y0, y1 }), hoop: (x, y, s = .95) => l.hoops.push({ x, y, s }), urchin: (x, y) => l.urchins.push({ x, y: y + .3 }), mine: (x, y, ax, ay, per) => l.mines.push({ x, y, ax, ay, per }), brush: (x0, x1, y) => l.brushes.push({ x0, x1, y }), board: (x, y, dir) => l.boards.push({ x, y, dir }), pump: (x, y, big) => l.pumps.push({ x, y, big }), lamp: (x, y) => l.lamps.push({ x, y }), crack: (x, y, w, h) => l.cracks.push({ x, y, w, h }), door: (x, y) => (l.gate = { x, y }) });
  def.build(l); l.solid = (x, y) => x < 0 || y < 0 || x >= W || y >= H || g[y * W + x] === 1;
  l.top = (r, x) => { const t = Math.min(1, Math.max(0, r.dir > 0 ? (x - r.x) / r.w : 1 - (x - r.x) / r.w)); return r.y + r.h * PROF[r.c](t); }; l.rampAt = (x) => l.ramps.find((r) => x >= r.x && x <= r.x + r.w);
  l.line = (r, n = 18) => Array.from({ length: n + 1 }, (_, i) => { let t = i / n; if (r.c === 1) t = Math.sin(t * Math.PI / 2); if (r.c === 2) t = 1 - Math.cos(t * Math.PI / 2); return [r.dir > 0 ? r.x + t * r.w : r.x + r.w - t * r.w, r.y + r.h * PROF[r.c](t)]; });
  /* the edges a ball can touch, joined up so it never trips on a seam */
  const S = []; for (let y = 0; y <= H; y++) for (let s = 0; s < 2; s++) { let a = -1; for (let x = 0; x <= W; x++) { const e = x < W && (s ? l.solid(x, y) && !l.solid(x, y - 1) : l.solid(x, y - 1) && !l.solid(x, y)); if (e && a < 0) a = x; if (!e && a >= 0) { S.push([a, y, x, y]); a = -1; } } } for (let x = 0; x <= W; x++) for (let s = 0; s < 2; s++) { let a = -1; for (let y = 0; y <= H; y++) { const e = y < H && (s ? l.solid(x, y) && !l.solid(x - 1, y) : l.solid(x - 1, y) && !l.solid(x, y)); if (e && a < 0) a = y; if (!e && a >= 0) { S.push([x, a, x, y]); a = -1; } } }
  for (const r of l.ramps) { const p = l.line(r); for (let i = 1; i < p.length; i++) S.push([...p[i - 1], ...p[i]]); }
  l.cracks.forEach((c, i) => S.push([c.x, c.y, c.x, c.y + c.h, i], [c.x + c.w, c.y, c.x + c.w, c.y + c.h, i])); l.cell = Array.from({ length: Math.ceil(W / 2) }, () => []); for (const s of S) for (let i = Math.max(0, Math.floor((Math.min(s[0], s[2]) - 1) / 2)); i <= Math.min(l.cell.length - 1, Math.floor((Math.max(s[0], s[2]) + 1) / 2)); i++) l.cell[i].push(s); return l;
}
const SMALL = .42, BIG = .72, G = 27;
const newBall = (l) => ({ x: l.start[0], y: l.start[1], vx: 0, vy: 0, r: SMALL, big: 0, ang: 0, spin: 0, t: 0, ground: 0, coy: 0, buf: 0, cut: 0, held: 0, sub: 0, lit: 0, broke: 0, home: [l.start[0], l.start[1], 0], at: -1, dead: 0, done: 0, nx: 0, ny: 1 });
/* one step of 1/240 s. k = {x: -1..1, j: held}; ev(name, ...) reports what happened */
function step(l, b, k, ev) {
  const dt = 1 / 240; b.t += dt; if (b.dead || b.done) return; const tr = b.big ? BIG : SMALL; if (b.r !== tr) b.r += Math.sign(tr - b.r) * Math.min(Math.abs(tr - b.r), dt * 1.1);
  if (k.j && !b.held) b.buf = .13; else if (k.j && b.ground) b.buf = .02; b.buf -= dt; b.coy -= dt; if (!k.j && b.held && b.cut && b.vy > 0) { b.vy *= .5; b.cut = 0; } b.held = k.j ? 1 : 0;
  const p = l.pools.find((q) => b.x > q.x0 && b.x < q.x1 && b.y > q.y0 - 1 && b.y - b.r < q.y1), was = b.sub; b.sub = p ? Math.min(1, (p.y1 - (b.y - b.r)) / (2 * b.r)) : 0; if (p && was === 0 && b.vy < -2) ev('splash', b.x, p.y1, -b.vy); if (!p && was > 0 && b.vy > 3) ev('splash', b.x, b.y - b.r, b.vy * .6);
  b.vy -= G * dt * (1 - b.sub * (b.big ? 1.9 : .72)); if (b.sub) { const q = Math.exp(-dt * b.sub * (b.big ? 2.4 : 1.7)); b.vx *= q; b.vy *= q; }
  const max = b.big ? 7.2 : 7.8; if (k.x) { let tx = 1, ty = 0; if (b.ground) { tx = b.ny; ty = -b.nx; } const v = (b.vx * tx + b.vy * ty) * Math.sign(k.x), a = (b.ground ? v < 0 ? 40 : 25 : b.sub ? 17 : 17) * (b.big ? .88 : 1); if (v < max) { b.vx += tx * k.x * a * dt; b.vy += ty * k.x * a * dt; } } else { const f = (b.ground ? 6.5 : .8) * dt; b.vx -= Math.sign(b.vx) * Math.min(Math.abs(b.vx), f); }
  if (b.buf > 0 && (b.coy > 0 || (b.big && b.sub > .12 && b.sub < .9))) { b.vy = Math.max(b.vy, 0) * .25 + (b.big ? 13.5 : 11.5) * (b.sub > .12 && b.big ? .92 : 1); b.coy = b.buf = 0; b.cut = 1; b.ground = 0; ev('jump'); }
  b.x += b.vx * dt; b.y += b.vy * dt; b.ground = 0; const list = l.cell[Math.max(0, Math.min(l.cell.length - 1, Math.floor(b.x / 2)))];
  for (let n = 0; n < 4; n++) { let best = .0001, bx = 0, by = 0, bs = null; for (const s of list) { if (s.length > 4 && b.broke >> s[4] & 1) continue; const dx = s[2] - s[0], dy = s[3] - s[1], t = Math.max(0, Math.min(1, ((b.x - s[0]) * dx + (b.y - s[1]) * dy) / (dx * dx + dy * dy))), qx = b.x - s[0] - dx * t, qy = b.y - s[1] - dy * t, d = Math.hypot(qx, qy); if (b.r - d > best && d > 1e-6) { best = b.r - d; bx = qx / d; by = qy / d; bs = s; } } if (!bs) break;
    const vn = b.vx * bx + b.vy * by; if (bs.length > 4 && b.big && -vn > 4) { b.broke |= 1 << bs[4]; b.vx *= .7; ev('break', bs[4]); continue; } b.x += bx * best; b.y += by * best; if (vn < 0) { const hit = -vn, e = hit > 3.4 ? (b.big ? .46 : .36) * (1 - b.sub * .7) : 0; b.vx -= (1 + e) * vn * bx; b.vy -= (1 + e) * vn * by; if (hit > 1.4) ev('hit', hit, bx, by, b.x - bx * b.r, b.y - by * b.r); } if (by > .5) { b.ground = 1; b.coy = .09; b.nx = bx; b.ny = by; } }
  if (b.ground) b.spin = (b.vx * b.ny - b.vy * b.nx) / b.r; else b.spin *= 1 - dt * (.3 + b.sub * 2); b.ang -= b.spin * dt;
  l.hoops.forEach((h, i) => { if (!(b.lit >> i & 1) && Math.abs(b.x - h.x) < .3 && Math.abs(b.y - h.y) < h.s) { b.lit |= 1 << i; ev('hoop', i); } });
  const pop = () => { b.dead = b.t; ev('pop'); }, near = (x, y, r) => (b.x - x) ** 2 + (b.y - y) ** 2 < (b.r + r) ** 2;
  for (const u of l.urchins) if (near(u.x, u.y, .27)) return pop(); for (const m of l.mines) { const q = mineAt(m, b.t); if (near(q[0], q[1], .4)) return pop(); } for (const m of l.brushes) { const q = brushAt(m, b.t); if (near(q[0], m.y + .4, .3)) return pop(); }
  l.boards.forEach((q, i) => { if (Math.abs(b.x - q.x) < .85 && b.y - b.r < q.y + .34 && b.y > q.y && b.vy <= .5) { b.vy = 17.6; b.cut = 0; b.coy = 0; ev('board', i); } });
  l.pumps.forEach((q, i) => { if (Math.abs(b.x - q.x) < .5 && b.y - b.r < q.y + .5 && b.y > q.y && b.big !== q.big) { b.big = q.big; ev('pump', i, q.big); } });
  l.lamps.forEach((q, i) => { if (b.at !== i && i > b.at && Math.abs(b.x - q.x) < .6 && Math.abs(b.y - q.y) < 2.5) { b.at = i; b.home = [q.x, q.y + 1, b.big]; ev('lamp', i); } });
  if (b.lit === (1 << l.hoops.length) - 1 && Math.abs(b.x - l.gate.x) < .7 && Math.abs(b.y - l.gate.y) < 2) { b.done = b.t; ev('done'); }
}
const mineAt = (m, t) => { const s = Math.sin(t / m.per * Math.PI * 2); return [m.x + m.ax * s, m.y + m.ay * s]; };
const brushAt = (m, t) => { const L = m.x1 - m.x0, p = (t * 1.9) % (L * 2); return p < L ? [m.x0 + p, 1] : [m.x1 - (p - L), -1]; };
const reborn = (l, b) => { b.x = b.home[0]; b.y = b.home[1]; b.big = b.home[2]; b.r = b.big ? BIG : SMALL; b.vx = b.vy = b.spin = b.dead = b.sub = b.ground = 0; };
if (typeof module !== 'undefined') module.exports = { HALLS, Hall, newBall, step, reborn };
