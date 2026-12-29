'use strict';
/* Last Coin Derby: the horses, the odds and the running of a race. No drawing here, so it can be tested on its own. */
/* name, ability, short(-1)..long(1), dry(-1)..wet(1), goes early(-1)..comes late(1), coat */
const HORSES = [['Soy Milk', .9, -1, 0, -1, 0], ['Second Helping', .5, 1, 0, 1, 1], ['Loud Thunder', 1.1, 0, 1, 0, 2], ['Paper Tiger', .3, -1, -1, -1, 3], ['Mister Nap', -.3, 1, 0, 1, 4], ['Cold Noodle', .2, 0, 1, 0, 0], ['Red Light', .7, -1, 0, 1, 1], ['Old Umbrella', -.5, 1, 1, 1, 2], ['Lucky Sandal', 0, 0, -1, -1, 3], ['Plan B', -.2, 0, 0, 1, 4], ['Left Turn Only', .4, 1, -1, -1, 0], ['Sunday Driver', -.8, 1, -1, 0, 1], ['Fish Sauce', .6, 0, 1, 1, 2], ['Night Market', .8, 1, 0, 0, 3], ['Broken Fan', -.9, -1, 0, -1, 4], ['Big Promise', -.1, -1, 1, -1, 1], ['Spare Key', .1, -1, -1, 1, 0], ['Ten Baht More', -.4, 0, 1, -1, 2]];
const PAIRS = []; for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) PAIRS.push([a, b]);
const NIGHTS = [60, 80, 110, 150, 200], START = 50, RACES = 10, CHIPS = [1, 5, 20, 100];
const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185 * r()), NOISE = .72, CROWD = 1.12, MIX = .85;
const newBook = () => HORSES.map(() => ({ form: 0, last: [] }));
/* deal six horses, a distance and a track; price every pair the way the crowd sees it */
function deal(book, r, n = 0) {
  const pool = HORSES.map((_, i) => i), six = []; while (six.length < 6) six.push(pool.splice(r() * pool.length | 0, 1)[0]); const dist = [-1, 0, 1][r() * 3 | 0], wet = [-1, -1, 0, 1, 1][r() * 5 | 0];
  const run = six.map((id) => { const h = HORSES[id], b = book[id], mood = [-1, 0, 0, 1][r() * 4 | 0], fit = .85 * h[2] * dist + .85 * h[3] * wet + .7 * mood; return { id, mood, true: h[1] + b.form + fit, seen: h[1] * .8 + b.form * .6 + fit * .3 + gauss(r) * .25 }; });
  const mean = run.reduce((a, x) => a + x.seen, 0) / 6, pt = chances(run.map((x) => x.true), r), pc = chances(run.map((x) => mean + (x.seen - mean) * CROWD), r); return { n, dist, wet, run, chance: pt, odds: pt.map((q, i) => { const p = pc[i] * MIX + q * (1 - MIX), o = 1.0 / Math.max(p, .003); return Math.min(200, o < 10 ? Math.max(1.2, Math.round(o * 10) / 10) : Math.round(o)); }) };
}
/* bets 0..14 are pairs, 15..20 are one horse to win */
function chances(v, r, N = 2500) { const c = new Array(21).fill(0); for (let i = 0; i < 15; i++) c[i] = 1.5; for (let i = 15; i < 21; i++) c[i] = 3.75; for (let k = 0; k < N; k++) { let a = -1, b = -1, x = -99, y = -99; for (let i = 0; i < 6; i++) { const q = v[i] + gauss(r) * NOISE; if (q > x) { b = a; y = x; a = i; x = q; } else if (q > y) { b = i; y = q; } } c[pair(a, b)]++; c[15 + a]++; } return c.map((q) => q / (N + 22.5)); }
const clamp1 = (x) => Math.max(-1.6, Math.min(1.6, x)), pair = (a, b) => { if (a > b) [a, b] = [b, a]; return PAIRS.findIndex((p) => p[0] === a && p[1] === b); }, pays = (order) => [pair(order[0], order[1]), 15 + order[0]];
/* how each horse gets round. at(i, t) is 0 at the gate and 1 at the line */
function race(card, r) {
  const v = card.run.map((h) => h.true + gauss(r) * NOISE), order = [0, 1, 2, 3, 4, 5].sort((a, b) => v[b] - v[a]), T = []; let t = 21.5 + card.dist * 2.5; order.forEach((i, k) => { if (k) t += Math.min(.95, .05 + (v[order[k - 1]] - v[i]) * .3); T[i] = t; });
  const w = card.run.map((h) => { const s = HORSES[h.id][4]; return { s: -s * .034 + gauss(r) * .008, a: clamp1(gauss(r)) * .011, b: clamp1(gauss(r)) * .006, p: r() * 6.28, q: r() * 6.28, late: r() * .25 }; });
  const at = (i, time) => { const u = Math.max(0, time - w[i].late) / (T[i] - w[i].late); if (u >= 1) return 1 + (u - 1) * .97; const e = Math.sin(Math.PI * u), g = e * e; return u + (w[i].s * e + w[i].a * Math.sin(u * 9 + w[i].p) * g + w[i].b * Math.sin(u * 17 + w[i].q) * g) ; };
  return { order, T, at, len: Math.max(...T), first: T[order[0]], gap: T[order[1]] - T[order[0]], gap2: T[order[2]] - T[order[1]] };
}
function settle(book, card, res, r) { res.order.forEach((i, k) => { const b = book[card.run[i].id]; b.last.unshift(k + 1); b.last.length = Math.min(5, b.last.length); b.form = Math.max(-.7, Math.min(.7, b.form * .8 + gauss(r) * .22)); }); }
if (typeof module !== 'undefined') module.exports = { HORSES, PAIRS, NIGHTS, START, RACES, mulberry, newBook, deal, race, settle, pair, chances, pays };
