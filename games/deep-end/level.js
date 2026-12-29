'use strict';
/* Deep End: the halls, and the ball that rolls through them. No drawing in here, so it can be tested on its own. */
const PROF = [(t) => t, (t) => 1 - Math.sqrt(Math.max(0, 1 - t * t)), (t) => Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t))), (t) => t * t * (3 - 2 * t), (t) => t * t];
const HALLS = [
  { name: 'The Long Hall', w: 128, h: 21, start: [7, 6.5], view: [44.5, 5.6, 47, 3.6], tell: [[8, 'Roll through every ring to open the door.'], [40, 'Small balls sink.']], signs: [['No running', '', 33.95, 7.25, 1.9], ['No diving', 'Mind the brush', 91.1, 7.9, 1.5]], build(l) {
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
  { name: 'The Steam Room', w: 104, h: 32, start: [6, 4.5], view: [43, 15.5, 47, 14], tell: [[11.5, 'Steam lifts you. Steer while you rise.']], signs: [['Hot steam', '', 28, 5.9, 1.5], ['Mind your step', '', 56, 24.2, 1.6]], build(l) {
    /* what steam does */
    l.open(2, 4, 26, 18); l.ramp(2, 4, 3, 3, -1, 1); l.hoop(9.5, 4.95); l.vent(14, 4, 6); l.hoop(14, 8.8); l.fill(17, 4, 22, 9); l.urchin(19.5, 9); l.vent(24, 4, 6);
    l.open(26, 4, 30, 7, 1); l.lamp(28, 4);
    /* the chimney: vent by vent, or straight up the far side */
    l.open(30, 4, 54, 30); l.near(30, 4, 39, 14); l.vent(34, 4, 7, 3, 1.7); l.fill(37, 10, 43, 11); l.vent(41, 11, 6); l.fill(32, 16, 38, 17); l.hoop(36.4, 17.95); l.vent(33.6, 17, 6, 2.8, 1.6, 1); l.fill(37, 22, 47, 23); l.hoop(40.5, 23.95); l.urchin(44, 23); l.vent(50.5, 4, 18); l.hoop(50.5, 13, 1.15);
    l.open(54, 22, 58, 25, 1); l.lamp(56, 22);
    /* stepping stones over the hot pool */
    l.open(58, 10, 80, 31); l.near(58, 9, 80, 16); l.fill(58, 10, 61, 22); l.pool(61, 80, 10, 14.3); l.fill(66, 21, 69, 22); l.fill(74, 20, 77, 21); l.hoop(71.5, 23.4); l.vent(63.4, 10, 13); l.hoop(71, 10.95); l.urchin(67.5, 10); l.urchin(74.5, 10);
    l.open(80, 20, 84, 23, 1); l.lamp(82, 20);
    l.open(84, 14, 102, 29); l.near(84, 14, 102, 29); l.fill(84, 14, 87, 20); l.vent(91, 14, 8, 3, 1.8); l.hoop(91, 22.4, 1.15); l.ramp(99, 14, 3, 3, 1, 1); l.door(96.5, 16.1);
  } },
  { name: 'The Slides', w: 160, h: 34, start: [5.5, 24.5], view: [85, 10.5, 90, 9], tell: [[11.5, 'Let the slide do the work.'], [109, 'Wait for the raft.']], signs: [['One at a time', '', 68, 15.9, 1.8], ['No standing', '', 106.9, 18.1, 1.4]], build(l) {
    /* down, and off the end */
    l.open(2, 24, 14, 32); l.ramp(2, 24, 3, 3, -1, 1); l.hoop(10, 24.95); l.open(14, 14, 43, 32); l.ramp(14, 14, 18, 10, -1, 3); l.hoop(23, 19.95); l.ramp(38, 14, 5, 2, 1, 4);
    l.open(43, 4, 66, 32); l.near(43, 3, 66, 13); l.pool(43, 57, 4, 8.3); l.fill(57, 4, 66, 14); l.hoop(50, 19.3, 1.3); l.lift(50, 14, 3, 5.2, 0, 7); l.lift(55.4, 9.15, 2.6, 0, 4.85, 7); l.lamp(60.5, 14);
    /* the half pipe */
    l.open(66, 14, 70, 17, 1); l.open(70, 4, 104, 31); l.ramp(70, 4, 14, 10, -1, 3); l.hoop(75.5, 15.4); l.hoop(86, 4.95); l.ramp(88, 4, 14, 12, 1, 3); l.fill(102, 4, 104, 16); l.mine(95, 13.6, 0, 1.6, 3.2);
    l.open(104, 16, 108, 19, 1); l.lamp(106, 16);
    /* cork rafts on brass rails */
    l.open(108, 2, 148, 32); l.near(108, 1, 131, 9); l.fill(108, 2, 112, 16); l.pool(112, 131, 2, 6.3); l.lift(113.6, 9.1, 2.6, 0, 6.85, 8); l.lift(118.6, 16, 3, 2.4, 0, 5); l.hoop(122.6, 18.4); l.lift(126.4, 17.5, 3, 0, 3, 5.5); l.hoop(126.4, 23.2, 1.15); l.hoop(122, 2.95); l.urchin(118.5, 2); l.urchin(125.5, 2);
    /* the last plunge */
    l.fill(131, 2, 136, 20); l.board(134.4, 20, 1); l.hoop(138.6, 25.8, 1.3); l.fill(136, 2, 160, 8); l.open(146, 8, 158, 32); l.ramp(136, 8, 10, 12, -1, 3); l.near(146, 8, 158, 32); l.ramp(155, 8, 3, 3, 1, 1); l.door(151, 10.1);
  } },
  { name: 'The Night Pool', w: 142, h: 27, start: [5.5, 16.5], view: [37, 11.5, 41, 11], tell: [[14, 'The bubbles show which way the water pulls.']], signs: [['Quiet please', '', 64.6, 17.6, 1.7]], build(l) {
    l.open(2, 16, 16, 26); l.ramp(2, 16, 3, 3, -1, 1); l.hoop(11, 16.95);
    /* the deep pool, and the water that moves in it */
    l.open(16, 2, 60, 26); l.near(16, 0, 60, 16); l.pool(16, 60, 2, 14.7); l.flow(16, 18.5, 2, 15, 0, 34); l.fill(24, 5, 36, 10); l.flow(23, 37, 2, 5, 17, 0); l.hoop(30, 3.4); l.hoop(30, 10.95); l.urchin(33.5, 10); l.flow(40, 43, 2, 15, 0, 20); l.hoop(41.5, 8, 1.15); l.fill(46, 2, 60, 13); l.urchin(49.8, 13); l.ramp(54, 13, 6, 3, 1, 3);
    l.open(60, 16, 66, 19, 1); l.lamp(63, 16);
    /* over, under, up */
    l.open(66, 2, 98, 26); l.near(66, 0, 98, 16); l.fill(66, 2, 69, 16); l.pool(69, 98, 2, 15); l.flow(69, 72, 2, 15, 0, 34); l.fill(72, 2, 74, 11); l.flow(74, 76.4, 2, 14, 0, 19); l.flow(77.4, 80, 4, 15, 0, -13); l.hoop(78.5, 8); l.fill(80, 6, 82, 27); l.urchin(81, 2); l.flow(85, 88, 2, 15, 0, 20); l.hoop(86.5, 10, 1.15); l.fill(91, 2, 98, 13); l.ramp(92, 13, 6, 3, 1, 3);
    /* the lantern pool */
    l.open(98, 16, 105, 19, 1); l.lamp(98.8, 16); l.pump(101, 16, 0); l.pump(103.6, 16, 1); l.open(105, 3, 120, 26); l.near(105, 2, 120, 16); l.pool(105, 120, 3, 15.4); l.flow(105, 107.5, 3, 15.5, 0, 34); l.mine(109, 17.9, 0, 1.6, 3); l.hoop(112.5, 15.9, 1.15); l.mine(116, 17.9, 0, 1.6, 3.4); for (const x of [109.5, 111, 112.6, 114, 115.5, 117]) l.urchin(x, 3);
    l.open(120, 16, 126, 19, 1); l.crack(123, 16, 1, 3); l.open(126, 16, 140, 26); l.near(126, 16, 140, 26); l.fill(129, 16, 132, 18); l.hoop(130.5, 19.4, 1.15); l.ramp(137, 16, 3, 3, 1, 1); l.door(135, 18.1);
  } },
  { name: 'The Boiler Room', w: 142, h: 28, start: [5.5, 4.5], view: [43, 12, 47, 12], tell: [[18, 'Only a small ball fits in the pipes.']], signs: [['Staff only', '', 21.8, 9, 2.2], ['Mind the brush', '', 122.9, 20.5, 1.6]], build(l) {
    l.open(2, 4, 24, 15); l.ramp(2, 4, 3, 3, -1, 1); l.hoop(9.5, 4.95); l.brush(13, 18.5, 4); l.near(20, 4, 24, 15);
    l.pipe([[23.5, 4.6], [27, 4.6], [27, 18.6], [30.5, 18.6]], -1, 1);
    /* the pistons */
    l.open(30, 4, 58, 26); l.near(30, 4, 58, 13); l.fill(30, 17, 38, 18); l.lamp(33, 18); l.hoop(36, 18.95); l.lift(42, 10.6, 3.2, 0, 5, 4.6); l.lift(49, 11, 3.2, 0, 5, 4.6, 2.3); l.hoop(45.5, 16.6); l.hoop(45.6, 4.95); l.urchin(41.8, 3.75); l.urchin(49, 3.75); l.fill(53, 4, 58, 16);
    l.open(58, 16, 62, 19, 1); l.pump(59, 16, 0); l.lamp(61, 16);
    /* too big for the pipes */
    l.open(62, 4, 92, 26); l.near(62, 4, 92, 12); l.fill(62, 4, 66, 16); l.lift(67.6, 9.95, 2.8, 0, 5.85, 7); l.pump(71.5, 4, 1); l.board(75, 4, 1); l.fill(77, 4, 83, 9); l.hoop(80, 10.2, 1.15); l.board(85, 4, -1); l.vent(88, 4, 9, 3, 1.5); l.hoop(88, 13.4, 1.15);
    l.open(92, 4, 98, 7, 1); l.crack(94, 4, 1, 3); l.lamp(96.6, 4);
    /* small enough again */
    l.open(98, 4, 118, 26); l.near(98, 4, 118, 13); l.pump(101, 4, 0); l.fill(98, 15, 104, 16); l.pipe([[117.5, 4.6], [120.6, 4.6], [120.6, 1.8], [95, 1.8], [95, 16.6], [98.5, 16.6]], -1, 1); l.hoop(101.5, 16.95); l.vent(108, 4, 14); l.hoop(108, 13, 1.15); l.fill(112, 15, 118, 16); l.urchin(113, 3.75);
    l.open(118, 16, 122, 19, 1); l.lamp(120, 16); l.open(122, 16, 140, 26); l.near(122, 16, 140, 26); l.brush(124, 129, 16); l.hoop(126.5, 18.5, 1.05); l.ramp(137, 16, 3, 3, 1, 1); l.door(134, 18.1);
  } },
  { name: 'The Glass Dome', w: 162, h: 34, start: [5.5, 6.5], view: [38, 13, 43, 13], tell: [[30, 'Pull the handle to fill the room.']], signs: [['Pull once', '', 48.6, 4.4, 1.6]], build(l) {
    l.open(2, 6, 20, 20); l.ramp(2, 6, 3, 3, -1, 1); l.fill(9, 6, 12, 7); l.hoop(10.5, 9); l.urchin(15.5, 6); l.open(20, 6, 24, 9, 1); l.lamp(22, 6);
    /* pull the handle, and the whole room fills */
    l.open(24, 2, 56, 32); l.near(24, 0, 56, 8); l.fill(24, 2, 28, 6); l.pool(28, 56, 2, 5.3, 22.6); l.flow(28, 30, 2, 6.6, -6, 34); l.hoop(41, 2.95); l.urchin(36.5, 2); l.urchin(45, 2); l.valve(51, 2); l.pump(54.4, 2, 1); l.fill(28, 9, 36, 10); l.hoop(32.5, 10.95, 1.15); l.fill(42, 14, 50, 15); l.hoop(45.5, 15.95, 1.15); l.mine(39, 15.4, 0, 1.8, 3.6);
    l.open(56, 22, 62, 25, 1); l.pump(57.6, 22, 0); l.lamp(60, 22);
    /* the longest slide */
    l.open(62, 10, 89, 32); l.fill(62, 10, 65, 22); l.ramp(65, 10, 15, 12, -1, 3); l.hoop(72.5, 16.95); l.ramp(84, 10, 5, 2, 1, 4); l.open(89, 4, 112, 32); l.near(89, 3, 112, 11); l.pool(89, 106, 4, 8.3); l.fill(106, 4, 112, 12); l.hoop(99, 17, 1.4); l.lift(97, 12, 3, 5.2, 0, 7); l.vent(104.4, 4, 9);
    l.open(112, 12, 116, 15, 1); l.lamp(114, 12);
    /* one of everything */
    l.open(116, 12, 160, 32); l.pump(119, 12, 1); l.board(122.4, 12, 1); l.fill(125, 12, 131, 17); l.fill(125, 20, 131, 34); l.hoop(127.6, 18.2, 1.15); l.crack(129, 17, 1, 3); l.board(133, 12, -1); l.pump(135.4, 12, 0); l.vent(139, 12, 9); l.hoop(139, 18, 1.15); l.fill(142, 20, 147, 21); l.hoop(144.5, 21.95); l.mine(141, 25, 1.6, 0, 3.4); l.near(148, 12, 160, 32); l.ramp(157, 12, 3, 3, 1, 1); l.door(154, 14.1);
  } },
  { name: 'Outside', end: 1, w: 74, h: 24, start: [9, 7.5], view: [30, 9, 30, 8], tell: [], signs: [], build(l) { l.open(0, 6, 74, 26); l.fill(26, 6, 34, 7); l.ramp(23, 6, 3, 1, 1, 3); l.ramp(34, 6, 6, 1, -1, 3); l.near(0, 6, 13, 26); l.door(7, 8.1); } },
];
function Hall(def) {
  const W = def.w, H = def.h, g = new Uint8Array(W * H).fill(1), nr = new Uint8Array(W * H), l = { W, H, g, nr, ramps: [], pools: [], hoops: [], urchins: [], mines: [], brushes: [], boards: [], pumps: [], lamps: [], cracks: [], vents: [], flows: [], lifts: [], pipes: [], valves: [], start: def.start, end: def.end }, box = (a, b, c, d, f) => { for (let y = b; y < d; y++) for (let x = a; x < c; x++) f(y * W + x); };
  Object.assign(l, { open: (a, b, c, d, n) => box(a, b, c, d, (i) => { g[i] = 0; if (n) nr[i] = 1; }), near: (a, b, c, d) => box(a, b, c, d, (i) => (nr[i] = 1)), fill: (a, b, c, d) => box(a, b, c, d, (i) => (g[i] = 1)), ramp: (x, y, w, h, dir, c) => l.ramps.push({ x, y, w, h, dir, c }), pool: (x0, x1, y0, y1, y2 = y1) => l.pools.push({ x0, x1, y0, y1, y2 }), vent: (x, y, h, per = 0, on = 0, ph = 0) => l.vents.push({ x, y, h, per, on, ph }), flow: (x0, x1, y0, y1, fx, fy) => l.flows.push({ x0, x1, y0, y1, fx, fy }), lift: (x, y, w, ax, ay, per, ph = 0) => l.lifts.push({ x, y, w, ax, ay, per, ph }), pipe: (p, da, db) => { let L = 0; const s = p.map((q, i) => (L += i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0)); l.pipes.push({ p, s, L, da, db }); }, valve: (x, y) => l.valves.push({ x, y }), hoop: (x, y, s = .95) => l.hoops.push({ x, y, s }), urchin: (x, y) => l.urchins.push({ x, y: y + .3 }), mine: (x, y, ax, ay, per) => l.mines.push({ x, y, ax, ay, per }), brush: (x0, x1, y) => l.brushes.push({ x0, x1, y }), board: (x, y, dir) => l.boards.push({ x, y, dir }), pump: (x, y, big) => l.pumps.push({ x, y, big }), lamp: (x, y) => l.lamps.push({ x, y }), crack: (x, y, w, h) => l.cracks.push({ x, y, w, h }), door: (x, y) => (l.gate = { x, y }) });
  def.build(l); l.solid = (x, y) => x < 0 || y < 0 || x >= W || y >= H || g[y * W + x] === 1;
  l.top = (r, x) => { const t = Math.min(1, Math.max(0, r.dir > 0 ? (x - r.x) / r.w : 1 - (x - r.x) / r.w)); return r.y + r.h * PROF[r.c](t); }; l.rampAt = (x) => l.ramps.find((r) => x >= r.x && x <= r.x + r.w);
  l.line = (r, n = 18) => Array.from({ length: n + 1 }, (_, i) => { let t = i / n; if (r.c === 1) t = Math.sin(t * Math.PI / 2); if (r.c === 2) t = 1 - Math.cos(t * Math.PI / 2); return [r.dir > 0 ? r.x + t * r.w : r.x + r.w - t * r.w, r.y + r.h * PROF[r.c](t)]; });
  /* the edges a ball can touch, joined up so it never trips on a seam */
  const S = []; for (let y = 0; y <= H; y++) for (let s = 0; s < 2; s++) { let a = -1; for (let x = 0; x <= W; x++) { const e = x < W && (s ? l.solid(x, y) && !l.solid(x, y - 1) : l.solid(x, y - 1) && !l.solid(x, y)); if (e && a < 0) a = x; if (!e && a >= 0) { S.push([a, y, x, y]); a = -1; } } } for (let x = 0; x <= W; x++) for (let s = 0; s < 2; s++) { let a = -1; for (let y = 0; y <= H; y++) { const e = y < H && (s ? l.solid(x, y) && !l.solid(x - 1, y) : l.solid(x - 1, y) && !l.solid(x, y)); if (e && a < 0) a = y; if (!e && a >= 0) { S.push([x, a, x, y]); a = -1; } } }
  for (const r of l.ramps) { const p = l.line(r); for (let i = 1; i < p.length; i++) S.push([...p[i - 1], ...p[i]]); }
  l.cracks.forEach((c, i) => S.push([c.x, c.y, c.x, c.y + c.h, i], [c.x + c.w, c.y, c.x + c.w, c.y + c.h, i])); l.cell = Array.from({ length: Math.ceil(W / 2) }, () => []); for (const s of S) for (let i = Math.max(0, Math.floor((Math.min(s[0], s[2]) - 1) / 2)); i <= Math.min(l.cell.length - 1, Math.floor((Math.max(s[0], s[2]) + 1) / 2)); i++) l.cell[i].push(s); return l;
}
const SMALL = .42, BIG = .72, G = 27;
const newBall = (l) => ({ x: l.start[0], y: l.start[1], vx: 0, vy: 0, r: SMALL, big: 0, ang: 0, spin: 0, t: 0, ground: 0, coy: 0, buf: 0, cut: 0, held: 0, sub: 0, lit: 0, broke: 0, home: [l.start[0], l.start[1], 0], at: -1, dead: 0, done: 0, nx: 0, ny: 1, on: 0, pi: 0, pt: 0, pd: 1, pc: 0, vt: 0 });
/* one step of 1/240 s. k = {x: -1..1, j: held}; ev(name, ...) reports what happened */
function step(l, b, k, ev) {
  const dt = 1 / 240; b.t += dt; if (b.dead || b.done) return; b.pc -= dt;
  if (b.pi) { const q = l.pipes[b.pi - 1]; b.pt += dt * 24; const s = Math.min(q.L, b.pt), [x, y] = along(q, b.pd > 0 ? s : q.L - s); b.vx = (x - b.x) / dt; b.x = x; b.y = y; b.held = k.j ? 1 : 0; if (b.pt >= q.L) { const d = b.pd > 0 ? q.db : q.da; b.pi = 0; b.pc = .5; b.x += d * .5; b.vx = d * 11; b.vy = 2; ev('out', b.x, b.y, d); } return; }
  const tr = b.big ? BIG : SMALL; if (b.r !== tr) b.r += Math.sign(tr - b.r) * Math.min(Math.abs(tr - b.r), dt * 1.1);
  if (k.j && !b.held) b.buf = .13; else if (k.j && b.ground) b.buf = .02; b.buf -= dt; b.coy -= dt; if (!k.j && b.held && b.cut && b.vy > 0) { b.vy *= .5; b.cut = 0; } b.held = k.j ? 1 : 0;
  const p = l.pools.find((q) => b.x > q.x0 && b.x < q.x1 && b.y > q.y0 - 1 && b.y - b.r < level(q, b)), top = p ? level(p, b) : 0, was = b.sub; b.sub = p ? Math.min(1, (top - (b.y - b.r)) / (2 * b.r)) : 0; if (p && was === 0 && b.vy < -2) ev('splash', b.x, top, -b.vy); if (!p && was > 0 && b.vy > 3) ev('splash', b.x, b.y - b.r, b.vy * .6);
  b.vy -= G * dt * (1 - b.sub * (b.big ? 1.9 : .72)); if (b.sub) { const q = Math.exp(-dt * b.sub * (b.big ? 2.4 : 1.7)); b.vx *= q; b.vy *= q; }
  if (b.sub > .3) for (const f of l.flows) if (b.x > f.x0 && b.x < f.x1 && b.y > f.y0 && b.y < f.y1) { b.vx += f.fx * dt; b.vy += f.fy * dt; }
  l.vents.forEach((q, i) => { if (Math.abs(b.x - q.x) < .85 && b.y > q.y && b.y < q.y + q.h && ventOn(q, b.t)) { const m = b.big ? 8.6 : 10; if (b.vy < m) b.vy = Math.min(m, b.vy + (b.vy < 0 ? 110 : 72) * dt); b.vx *= 1 - dt * 1.1; b.cut = 0; if (b.vt2 !== i + 1) { b.vt2 = i + 1; ev('steam', i); } } else if (b.vt2 === i + 1 && !(b.y < q.y + q.h && Math.abs(b.x - q.x) < 1)) b.vt2 = 0; });
  const ride = b.on ? liftAt(l.lifts[b.on - 1], b.t) : null; if (ride) b.vx -= ride[2];
  const max = b.big ? 7.2 : 7.8; if (k.x) { let tx = 1, ty = 0; if (b.ground) { tx = b.ny; ty = -b.nx; } const v = (b.vx * tx + b.vy * ty) * Math.sign(k.x), a = (b.ground ? v < 0 ? 40 : 25 : b.sub ? 17 : 17) * (b.big ? .88 : 1); if (v < max) { b.vx += tx * k.x * a * dt; b.vy += ty * k.x * a * dt; } } else { const f = (b.ground ? 6.5 : .8) * dt; b.vx -= Math.sign(b.vx) * Math.min(Math.abs(b.vx), f); }
  if (ride) b.vx += ride[2]; b.on = 0;
  if (b.buf > 0 && (b.coy > 0 || (b.big && b.sub > .12 && b.sub < .9))) { b.vy = Math.max(b.vy, 0) * .25 + (b.big ? 13.5 : 11.5) * (b.sub > .12 && b.big ? .92 : 1); b.coy = b.buf = 0; b.cut = 1; b.ground = 0; ev('jump'); }
  b.x += b.vx * dt; b.y += b.vy * dt; b.ground = 0; let list = l.cell[Math.max(0, Math.min(l.cell.length - 1, Math.floor(b.x / 2)))];
  l.lifts.forEach((q, i) => { if (Math.abs(b.x - q.x) > Math.abs(q.ax) + q.w) return; const [x, y, vx, vy] = liftAt(q, b.t), a = x - q.w / 2, c = x + q.w / 2, m = { vx, vy, i }; list = [...list, ...[[a, y, c, y], [a, y - .5, c, y - .5], [a, y - .5, a, y], [c, y - .5, c, y]].map((s) => { s.m = m; return s; })]; });
  for (let n = 0; n < 4; n++) { let best = .0001, bx = 0, by = 0, bs = null; for (const s of list) { if (s.length > 4 && b.broke >> s[4] & 1) continue; const dx = s[2] - s[0], dy = s[3] - s[1], t = Math.max(0, Math.min(1, ((b.x - s[0]) * dx + (b.y - s[1]) * dy) / (dx * dx + dy * dy))), qx = b.x - s[0] - dx * t, qy = b.y - s[1] - dy * t, d = Math.hypot(qx, qy); if (b.r - d > best && d > 1e-6) { best = b.r - d; bx = qx / d; by = qy / d; bs = s; } } if (!bs) break;
    const mo = bs.m, vn = (b.vx - (mo ? mo.vx : 0)) * bx + (b.vy - (mo ? mo.vy : 0)) * by; if (bs.length > 4 && b.big && -vn > 4) { b.broke |= 1 << bs[4]; b.vx *= .7; ev('break', bs[4]); continue; } b.x += bx * best; b.y += by * best; if (vn < 0) { const hit = -vn, e = hit > 3.4 ? (b.big ? .46 : .36) * (1 - b.sub * .7) : 0; b.vx -= (1 + e) * vn * bx; b.vy -= (1 + e) * vn * by; if (hit > 1.4) ev('hit', hit, bx, by, b.x - bx * b.r, b.y - by * b.r); } if (by > .5) { if (mo) b.on = mo.i + 1; b.ground = 1; b.coy = .09; b.nx = bx; b.ny = by; } }
  if (b.ground) b.spin = (b.vx * b.ny - b.vy * b.nx) / b.r; else b.spin *= 1 - dt * (.3 + b.sub * 2); b.ang -= b.spin * dt;
  l.hoops.forEach((h, i) => { if (!(b.lit >> i & 1) && Math.abs(b.x - h.x) < .3 && Math.abs(b.y - h.y) < h.s) { b.lit |= 1 << i; ev('hoop', i); } });
  const pop = () => { b.dead = b.t; ev('pop'); }, near = (x, y, r) => (b.x - x) ** 2 + (b.y - y) ** 2 < (b.r + r) ** 2;
  for (const u of l.urchins) if (near(u.x, u.y, .27)) return pop(); for (const m of l.mines) { const q = mineAt(m, b.t); if (near(q[0], q[1], .4)) return pop(); } for (const m of l.brushes) { const q = brushAt(m, b.t); if (near(q[0], m.y + .4, .3)) return pop(); }
  l.boards.forEach((q, i) => { if (Math.abs(b.x - q.x) < .85 && b.y - b.r < q.y + .34 && b.y > q.y && b.vy <= .5) { b.vy = 17.6; b.cut = 0; b.coy = 0; ev('board', i); } });
  l.pumps.forEach((q, i) => { if (Math.abs(b.x - q.x) < .5 && b.y - b.r < q.y + .5 && b.y > q.y && b.big !== q.big) { b.big = q.big; ev('pump', i, q.big); } });
  l.lamps.forEach((q, i) => { if (b.at !== i && i > b.at && Math.abs(b.x - q.x) < .6 && Math.abs(b.y - q.y) < 2.5) { b.at = i; b.home = [q.x, q.y + 1, b.big]; ev('lamp', i); } });
  l.pipes.forEach((q, i) => { if (b.pc > 0 || b.big || b.r > SMALL + .02) return; const n = q.p.length - 1; for (const e of [0, n]) if (near(q.p[e][0], q.p[e][1], .15)) { b.pi = i + 1; b.pt = 0; b.pd = e ? -1 : 1; b.x = q.p[e][0]; b.y = q.p[e][1]; b.vy = 0; ev('in', b.x, b.y); } });
  l.valves.forEach((q) => { if (!b.vt && near(q.x, q.y + .9, .5)) { b.vt = b.t; ev('valve'); } });
  if (!l.end && b.lit === (1 << l.hoops.length) - 1 && Math.abs(b.x - l.gate.x) < .7 && Math.abs(b.y - l.gate.y) < 2) { b.done = b.t; ev('done'); }
}
const level = (p, b) => (p.y2 > p.y1 && b.vt ? Math.min(p.y2, p.y1 + (b.t - b.vt) * 1.25) : p.y1), ventOn = (q, t) => !q.per || (t + q.ph) % q.per < q.on;
const liftAt = (q, t) => { const w = Math.PI * 2 / q.per, a = (t + q.ph) * w, s = -Math.cos(a), v = Math.sin(a) * w; return [q.x + q.ax * s, q.y + q.ay * s, q.ax * v, q.ay * v]; };
const along = (q, s) => { let i = 1; while (i < q.p.length - 1 && s > q.s[i]) i++; const k = (s - q.s[i - 1]) / (q.s[i] - q.s[i - 1]); return [q.p[i - 1][0] + (q.p[i][0] - q.p[i - 1][0]) * k, q.p[i - 1][1] + (q.p[i][1] - q.p[i - 1][1]) * k]; };
const mineAt = (m, t) => { const s = Math.sin(t / m.per * Math.PI * 2); return [m.x + m.ax * s, m.y + m.ay * s]; };
const brushAt = (m, t) => { const L = m.x1 - m.x0, p = (t * 1.9) % (L * 2); return p < L ? [m.x0 + p, 1] : [m.x1 - (p - L), -1]; };
const reborn = (l, b) => { b.x = b.home[0]; b.y = b.home[1]; b.big = b.home[2]; b.r = b.big ? BIG : SMALL; b.vx = b.vy = b.spin = b.dead = b.sub = b.ground = b.on = b.pi = 0; };
if (typeof module !== 'undefined') module.exports = { HALLS, Hall, newBall, step, reborn };
