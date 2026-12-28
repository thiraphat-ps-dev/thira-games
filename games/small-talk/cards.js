'use strict';
/* In Case of Small Talk: the ten emergencies. Every card works in a space 600 high and W wide (390 or more).
   ui is null in the small pictures on the front page. best() is a perfect player, used by the pictures and the tests. */
class Card {
  constructor(W, ui, o = {}) { this.W = W; this.ui = ui; this.lv = o.lv || 0; this.len = o.len || 1; this.t = 0; this.got = 0; this.need = 6; this.miss = 0; this.max = 3; this.hold = 0; this.side = 0; this.pain = 0; this.glad = 0; this.over = null; this.m = 0; this.marks = []; this.make(); this.need = Math.max(1, Math.round(this.need * this.len)); }
  make() {} press() {} opt() {} step() {} best() { return null; }
  oops(k) { if (this.over) return; this.miss++; this.pain = 1; this.ui && this.ui.oops(pickOf(OOPS[k])); if (this.miss >= this.max) this.over = 'out'; }
  ok(n = 1) { if (this.over) return; this.got += n; this.glad = 1; this.ui && this.ui.ok(); if (this.got >= this.need) this.over = 'win'; }
  tick(dt) { this.t += dt; this.pain = Math.max(0, this.pain - dt * .8); this.glad = Math.max(0, this.glad - dt * 1.6); if (!this.over) this.step(dt); }
  mood(o = {}) { return { ...MYLOOK, time: this.t, sweat: clamp(this.miss * .28 + this.pain * .5 + (this.heat || 0), 0, 1), blush: clamp(this.miss * .25 + this.pain, 0, 1), wide: this.pain * .8, m: this.glad * .35, ...o }; }
  floor(wall, ground, y = 470) { g.fillStyle = wall; g.fillRect(-20, -400, this.W + 40, 1000); g.fillStyle = ground; g.fillRect(0, y, this.W, 600 - y); g.beginPath(); g.moveTo(-9, y); g.lineTo(this.W + 9, y); style(null, 4); }
  face(o = {}) { const r = this.W < 520 ? 62 : 84; closeup(this.W - r - 16, r + 16, r, this.mood(o)); }
}

/* 1. somebody is walking towards you down a long corridor */
class EyeContact extends Card {
  make() { this.need = 6; this.next(.3); }
  next(z = 0) { this.z = 8.5 + z * 6; this.v = (2.5 + this.lv * .5 + this.got * .2) * rnd(.85, 1.15); this.stop = this.got > 1 && Math.random() < .45 ? rnd(3.2, 4.6) : 0; this.who = stranger(); this.done = 0; this.up = 0; this.wait = 0; }
  step(dt) { if (this.stop && this.z < this.stop) { this.wait += dt; if (this.wait > .8) this.stop = 0; } else this.z -= this.v * dt * (this.z < 2.6 ? .62 : 1) * (this.done < 0 ? .75 : 1); this.up = Math.max(0, this.up - dt * (this.done < 0 ? 0 : .9)); if (this.z < 1.35 && !this.done) { this.done = -1; this.oops('eyeslate'); } if (this.z < .62) this.next(); }
  press() { if (this.done) return; this.up = 1; if (this.z <= 2.62 && this.z >= 1.35) { this.done = 1; this.ok(); } else { this.done = -1; this.oops('eyes'); } }
  best() { return { tap: !this.done && this.z < 2.25 }; }
  draw() {
    const W = this.W, cx = W * .56, hz = 232, F = (x, z, y = 0) => [cx + x / z, hz + (330 - y) / z]; g.fillStyle = '#d5e7ee'; g.fillRect(0, 0, W, 600); const far = 9, X = Math.max(330, W * .62); poly([F(-X, .5), F(X, .5), F(X, far), F(-X, far)], '#b9c4c9', 4); poly([F(-X, .5, 720), F(X, .5, 720), F(X, far, 720), F(-X, far, 720)], '#eef5f6', 4); poly([F(-X, far), F(X, far), F(X, far, 720), F(-X, far, 720)], '#f8f4e2', 4);
    for (const s of [-1, 1]) for (const z of [1.2, 2.3, 4.3]) { const a = z, b = z * 1.45; poly([F(s * X, a), F(s * X, b), F(s * X, b, 470), F(s * X, a, 470)], '#8fb3c4', 4); const h = F(s * X, a * 1.08, 230); oval(h[0], h[1], 14 / a, 14 / a, '#f2c043', 3); } for (const z of [1.6, 3, 5.6]) poly([F(-70, z, 720), F(70, z, 720), F(70, z * 1.25, 720), F(-70, z * 1.25, 720)], '#fff', 3);
    poly([F(-X, 1.35), F(X, 1.35), F(X, 2.62), F(-X, 2.62)], this.done > 0 ? '#5fc48a' : '#8fd6ab', 3, true, GREEN); const z = this.z, p = F(70, z), s = 1.02 / z, nod = this.done > 0 ? clamp(1 - Math.abs(this.up - .6) * 2.4, 0, 1) : 0, st = this.stop && z < this.stop; if (z < 9 && z > .6) person({ ...this.who, x: p[0], y: p[1], s, dir: 0, walk: st ? 0 : this.t * 7, amp: st ? 0 : 1, nod: this.done > 0 ? nod : 0, m: this.done > 0 ? .7 : this.done < 0 ? -.5 : 0, eyes: { x: z < 3 ? -.9 : 0, y: st ? .9 : 0 }, wide: this.done < 0 ? .6 : 0 });
    const look = this.up > .02 || this.done < 0; person(this.mood({ x: Math.min(W * .2, 150), y: 612, s: 1.12, dir: 1, eyes: look ? { x: 1, y: 0 } : { x: .5, y: 1 }, nod: this.done > 0 ? nod : look ? 0 : .45, m: this.done < 0 ? 1.4 : this.done > 0 ? .5 : 0, open: this.done < 0 ? .25 : 0, rh: { x: 34, y: look ? 58 : 34, draw: phone } })); this.face({ dir: .3, eyes: look ? { x: 1, y: 0 } : { x: .4, y: 1 }, m: this.done < 0 ? 1.5 : this.done > 0 ? .5 : 0, open: this.done < 0 ? .3 : 0 });
  }
}

/* 2. you both step the same way */
class Doorway extends Card {
  make() { this.need = 8; this.x = 0; this.ox = 0; this.next(); }
  next() { this.k = 0; this.dirn = Math.random() < .5 ? -1 : 1; this.span = Math.max(.62, 1.25 - this.got * .06 - this.lv * .1); this.fake = this.got > 2 && Math.random() < .5; this.my = 0; this.st = 'lean'; this.who = stranger(); this.ox = 0; this.x = 0; this.dz = 0; this.stay = null; }
  lean() { return this.fake && this.k < this.span * .42 ? -this.dirn : this.dirn; }
  step(dt) { this.k += dt; if (this.st === 'lean') { if (this.k > .22) this.x = lerp(this.x, this.my * .3, .2); if (this.k > this.span) { this.st = 'go'; this.k = 0; this.good = this.my === -this.dirn; if (!this.good) this.oops(this.my ? 'dance' : 'freeze'); else this.ok(); } } else { this.x = lerp(this.x, this.my, ease(dt, 12)); this.ox = lerp(this.ox, this.dirn, ease(dt, 12)); this.dz += dt * (this.good ? 1.5 : 0); if (this.k > (this.good ? .75 : 1.25)) this.next(); } }
  press(s) { if (this.st === 'lean') this.my = s; }
  best() { return this.st === 'lean' && this.k > this.span * .5 && !this.my ? { tap: 1, side: -this.dirn } : {}; }
  draw() {
    const W = this.W, c = W / 2; this.floor('#f4e3b8', '#c9ad7c', 400); g.fillStyle = '#9fc3d6'; const dw = Math.min(330, W * .82); box(c - dw / 2, 70, dw, 332, 6, '#a9cddd'); g.fillStyle = '#dfe9d6'; g.fillRect(c - dw / 2 + 2, 330, dw - 4, 70); box(c - dw / 2 - 16, 54, 18, 350, 4, '#8a6a43'); box(c + dw / 2 - 2, 54, 18, 350, 4, '#8a6a43'); box(c - dw / 2 - 26, 40, dw + 52, 22, 4, '#8a6a43'); for (const s of [-1, 1]) if (W > 640) { box(c + s * (dw / 2 + 120) - 40, 130, 80, 100, 4, '#fff'); box(c + s * (dw / 2 + 120) - 26, 146, 52, 68, 2, '#d7826a', 3); }
    const L = this.st === 'lean' ? this.lean() * smooth((this.fake && this.k > this.span * .42 ? this.k - this.span * .42 : this.k) / .28) : 0, bump = this.st === 'go' && !this.good, z = this.good && this.st === 'go' ? this.dz : 0, step = this.st === 'go' ? 1 : 0; person({ ...this.who, x: c + this.ox * 78 + L * 12 - z * this.ox * -30, y: 455 + z * 110, s: .86 + z * .26, lean: L * .9, eyes: { x: L, y: .2 }, m: bump ? -.3 : .1, walk: this.t * 9, amp: step * .7, wide: bump ? .6 : 0, lh: bump ? { x: -50, y: 20, kind: 'flat', a: -2 } : null, rh: bump ? { x: 50, y: 20, kind: 'flat', a: -1.1 } : null });
    if (this.st === 'lean') arrow(c + L * 70, 210, L < 0 ? Math.PI : 0, 60 * Math.abs(L) + 1, RED, 16); person(this.mood({ x: c + this.x * 88, y: 640 - z * 60, s: 1.14 - z * .1, back: true, lean: this.st === 'lean' ? this.my * .7 : 0, walk: this.t * 9, amp: step * .7, lh: bump ? { x: -56, y: 24, kind: 'flat', a: -2 } : null, rh: bump ? { x: 56, y: 24, kind: 'flat', a: -1.1 } : null })); this.face({ eyes: { x: L, y: 0 }, m: bump ? 1.2 : 0 });
  }
}
const ease = (dt, k) => 1 - Math.exp(-dt * k);

/* 3. a kind person holds a door, from very far away */
class HeldDoor extends Card {
  make() { this.need = 1; this.v = .35; this.d = 0; this.mid = .5; this.bad = 0; this.who = stranger({ tie: '#b3392f' }); this.dist = 21 * this.len; this.w = .17 - this.lv * .015; this.sc = 0; }
  step(dt) { this.v = clamp(this.v + (this.hold ? .62 : -.52) * dt, 0, 1); this.mid = .52 + Math.sin(this.t * .55) * .2 + Math.sin(this.t * 1.27 + 1) * .12; const e = this.v - this.mid, out = this.t > 1.6 && Math.abs(e) > this.w; this.high = e > 0; this.sc += dt * (90 + this.v * 330); if (!out) this.d += dt; this.bad = clamp(this.bad + (out ? dt : -dt * 1.2), 0, 1.3); this.heat = this.bad * .4; if (this.bad >= 1.3) { this.bad = 0; this.v = this.mid; this.oops(this.high ? 'run' : 'slow'); } this.prog = clamp(this.d / this.dist, 0, 1); if (this.d >= this.dist) this.ok(); }
  best() { return { hold: this.v < this.mid }; }
  draw() {
    const W = this.W, p = this.prog || 0; this.floor('#cfe6da', '#a5b8ae', 455); for (let i = -1; i < W / 170 + 1; i++) { const x = i * 170 - (this.sc * .6) % 170; box(x + 30, 150, 96, 120, 6, '#eaf6fb'); g.beginPath(); g.moveTo(x + 78, 150); g.lineTo(x + 78, 270); style(null, 3); } for (let i = -1; i < W / 90 + 2; i++) { const x = i * 90 - this.sc % 90; g.beginPath(); g.moveTo(x + 40, 455); g.lineTo(x - 40, 600); style(null, 2.500); }
    const s = lerp(.26, .98, p * p), x = W - 46 - 70 * s, y = lerp(470, 560, p); box(x - 26 * s, y - 350 * s, 150 * s + 60, 350 * s, 3, '#8fb3c4', 4); box(x - 20 * s, y - 340 * s, 96 * s, 340 * s, 2, '#4d6478', 3); person({ ...this.who, x: x + 10 * s, y, s, dir: -1, lh: { x: -30, y: 60 }, rh: { x: 46, y: 26, kind: 'flat' }, m: this.bad > .5 ? -.7 : .5, eyes: { x: -1, y: 0 }, brow: this.bad > .5 ? -.6 : 0 });
    person(this.mood({ x: Math.min(W * .27, 240), y: 566, s: .98, dir: 1, walk: this.sc * .031, amp: .45 + this.v * .75, lean: this.v * .5, m: .9, open: this.v > .6 ? .3 : 0, eyes: { x: 1, y: 0 }, bob: -this.v * Math.abs(Math.sin(this.sc * .031)) * 12, rh: this.v > .35 ? { x: 34 + Math.sin(this.sc * .031) * 14, y: 38, kind: 'fist' } : null, lh: this.v > .35 ? { x: 30 - Math.sin(this.sc * .031) * 14, y: 40, kind: 'fist' } : null }));
    const bx = 20, by = 30, bw = Math.min(W * .54, 420), at = (v) => bx + v * bw; box(bx, by, bw, 34, 17, '#fff'); g.save(); g.beginPath(); g.roundRect(bx, by, bw, 34, 17); g.clip(); g.fillStyle = '#7ccf9d'; g.fillRect(at(this.mid - this.w), by, this.w * 2 * bw, 34); g.restore(); box(bx, by, bw, 34, 17, null); g.fillStyle = INK; poly([[at(this.v) - 13, by + 58], [at(this.v), by + 30], [at(this.v) + 13, by + 58]], this.bad > .05 ? RED : ORANGE); for (const [v, a] of [[.03, .3], [.97, 1.25]]) { g.save(); g.translate(at(v) + (v > .5 ? -12 : 12), by + 104); person({ ...MYLOOK, x: 0, y: 0, s: .14, dir: 1, walk: 1.4, amp: a, lean: a > 1 ? .9 : 0 }); g.restore(); } this.face({ dir: .4, m: 1, eyes: { x: 1, y: 0 }, open: this.v > .6 ? .3 : 0 });
  }
}

/* 4. hand, fist, palm, or a wai? */
const GREET = ['shake', 'fist', 'five', 'wai'];
class Greeting extends Card {
  make() { this.need = 9; this.next(); }
  next() { this.k = 0; this.want = this.first = Math.random() * 4 | 0; this.span = Math.max(1.05, 2.1 - this.got * .09 - this.lv * .15); this.sw = this.got > 2 && Math.random() < .5 ? .42 : 0; if (this.sw) this.second = (this.first + 1 + (Math.random() * 3 | 0)) % 4; this.mine = -1; this.st = 'in'; this.who = stranger(); }
  step(dt) { this.k += dt; if (this.st === 'in') { if (this.sw && this.k > this.span * this.sw) this.want = this.second; if (this.k > this.span) { this.st = 'end'; this.k = 0; this.good = false; this.oops('hang'); } } else if (this.k > (this.good ? .55 : 1.15)) this.next(); }
  opt(i) { if (this.st !== 'in' || this.k < .12) return; this.mine = i; this.st = 'end'; this.k = 0; this.good = i === this.want; this.good ? this.ok() : this.oops('greet'); }
  best() { return this.st === 'in' && this.k > this.span * .5 ? { opt: this.want } : {}; }
  pose(i, q, r) { const e = smooth(r); return i === 0 ? { rh: { x: q * 78 * e, y: 40, a: q > 0 ? 0 : Math.PI } } : i === 1 ? { rh: { x: q * 76 * e, y: 14, kind: 'fist', a: q > 0 ? 0 : Math.PI } } : i === 2 ? { rh: { x: q * 66 * e, y: -46 * e, kind: 'flat', a: -Math.PI / 2 } } : i === 3 ? { rh: { x: q * 26, y: 10, kind: 'flat', a: -Math.PI / 2 }, lh: { x: q * 20, y: 12, kind: 'flat', a: -Math.PI / 2 }, nod: e * .8, lean: q * .2 * e } : {}; }
  draw() {
    const W = this.W, c = W / 2; this.floor('#f6d8c6', '#b98f7c', 480); for (let i = 0; i < W / 130; i++) { g.beginPath(); g.arc(65 + i * 130, 120, 24, 0, TAU); style('#f0c3aa', 0); } box(c - 200, 440, 400, 44, 6, '#8a6a43', 4); oval(c - 120, 432, 18, 10, '#fff'); oval(c + 130, 432, 18, 10, '#fff'); const end = this.st === 'end', gap = 82, r = end ? 1 : this.k / .3, he = (p, i) => { const q = this.pose(i, p < 0 ? 1 : -1, r); return p < 0 ? q : { lh: q.rh, rh: q.lh, nod: q.nod, lean: q.lean }; };
    const jig = end && this.good ? Math.sin(this.k * 26) * 5 : 0; const me = this.mine < 0 ? { rh: { x: 26, y: 62 } } : this.pose(this.mine, 1, 1), a = { ...me, ...(me.rh ? { rh: { ...me.rh, y: me.rh.y + jig } } : {}) }, h = he(1, this.want), b = { ...h, lh: h.lh ? { ...h.lh, y: h.lh.y + jig } : null }; person({ ...this.who, x: c + gap, y: 556, s: 1, dir: -1, eyes: { x: -1, y: end && !this.good ? .8 : 0 }, m: end ? (this.good ? .9 : -.4) : .4, ...b }); person(this.mood({ x: c - gap, y: 556, s: 1, dir: 1, eyes: { x: 1, y: end && !this.good ? .8 : 0 }, m: end && this.good ? .8 : .2, ...a }));
    if (!end) { const f = 1 - this.k / this.span; g.beginPath(); g.moveTo(c, 196); g.arc(c, 196, 27, -Math.PI / 2, -Math.PI / 2 + TAU * f); g.closePath(); style(f < .35 ? RED : ORANGE, 0); g.beginPath(); g.arc(c, 196, 27, 0, TAU); style(null, 4); } this.face({ dir: .4, eyes: { x: 1, y: end ? .4 : 0 }, m: end && !this.good ? 1.3 : .2 });
  }
}

/* 5. thanks, or you too? */
class YouToo extends Card {
  make() { this.need = 10; this.bag = []; this.next(); }
  next() { if (!this.bag.length) this.bag = [...PROMPTS].sort(() => Math.random() - .5); const [t, a, w] = this.bag.pop(); this.txt = t; this.ans = a; this.kind = w; this.k = 0; this.span = Math.max(1.5, 3.1 - this.got * .13 - this.lv * .2); this.st = 'ask'; this.who = stranger(w === 'waiter' ? { apron: '#fff', tie: '#1b2a4e' } : w === 'pilot' ? { hair: 'cap', hc: '#33406b', top: '#33406b', tie: '#f2c043' } : {}); this.flip = this.got > 3 && Math.random() < .6 ? this.span * .4 : 0; this.sw = Math.random() < .5; this.show(); }
  show() { this.ui && (this.ui.say(this.txt), this.ui.opts(this.sw ? ['You too!', 'Thanks!'] : ['Thanks!', 'You too!'], this.sw ? [1, 0] : [0, 1])); }
  step(dt) { this.k += dt; if (this.st === 'ask') { if (this.flip && this.k > this.flip) { this.flip = 0; this.sw = !this.sw; this.show(); } if (this.k > this.span) this.end(false, 'mute'); } else if (this.k > (this.good ? .7 : 1.5)) this.next(); }
  end(ok, why) { this.st = 'end'; this.k = 0; this.good = ok; ok ? this.ok() : this.oops(why); }
  opt(i) { if (this.st !== 'ask') return; this.mine = i; this.ui && this.ui.mine(i ? 'You too!' : 'Thanks!'); this.end(i === this.ans, i ? 'youtoo' : 'thanks'); }
  best() { return this.st === 'ask' && this.k > .6 && !this.flip ? { opt: this.ans } : {}; }
  draw() {
    const W = this.W, c = W / 2; this.floor('#cfe0f2', '#8ea2bd', 430); for (let i = 0; i < W / 150; i++) box(24 + i * 150, 210, 90, 110, 45, '#eaf4fb'); const end = this.st === 'end', f = 1 - this.k / this.span; person({ ...this.who, x: c + 78, y: 540, s: 1, dir: 0, look: -.4, eyes: { x: -.8, y: end && !this.good ? -.2 : .1 }, m: end ? (this.good ? .8 : -.2) : .8, open: !end && this.k < 1 ? Math.abs(Math.sin(this.k * 14)) * .6 : 0, wide: end && !this.good ? .7 : 0, lh: this.kind === 'waiter' ? { x: -50, y: 24, draw: () => { oval(0, -14, 40, 8, '#fff'); oval(0, -24, 22, 13, '#e79b4c', 3.500); } } : null }); person(this.mood({ x: c - 88, y: 560, s: 1.04, dir: 0, look: .5, eyes: { x: .9, y: 0 }, m: end ? (this.good ? .7 : 1.4) : .1, open: end && this.k < .5 ? .6 : 0 }));
    box(c - 150, 574, 300, 13, 7, '#fff', 3); if (!end) { g.save(); g.beginPath(); g.roundRect(c - 150, 574, 300, 13, 7); g.clip(); g.fillStyle = f < .35 ? RED : ORANGE; g.fillRect(c - 150, 574, 300 * f, 13); g.restore(); box(c - 150, 574, 300, 13, 7, null, 3); } if (W > 620) this.face({ dir: .4, eyes: { x: 1, y: 0 }, m: end && !this.good ? 1.5 : .1 });
  }
}

/* 6. the boss made a joke. You were not listening */
class Joke extends Card {
  make() { this.need = 6; this.crowd = [stranger(), stranger(), stranger()]; this.boss = { ...LOOKS[2], tie: '#b3392f', top: '#45506e', legs: '#45506e' }; this.lol = 0; this.mine = 0; this.err = 0; this.next(1.4); }
  next(d) { this.st = 'talk'; this.k = 0; this.d = d || rnd(1, 2.6); this.sigh = this.got > 1 && Math.random() < .55 ? rnd(.35, .7) : 0; this.laugh = rnd(.9, 2.6); }
  step(dt) {
    this.k += dt; const in1 = this.st === 'talk' && this.k > this.d - .38; this.rise = in1 ? 1 : this.sigh && this.st === 'talk' && Math.abs(this.k / this.d - this.sigh) < .1 ? .5 : 0; if (this.st === 'talk' && this.k > this.d) { this.st = 'laugh'; this.k = 0; this.ui && this.ui.laugh(this.laugh); } const left = this.laugh - this.k; if (this.st === 'laugh') { this.lol = lerp(this.lol, left < .5 ? .3 : 1, ease(dt, 14)); if (left < 0) { this.st = 'after'; this.k = 0; this.err = 0; } } else this.lol = lerp(this.lol, 0, ease(dt, 20)); if (this.st === 'after' && this.k > .7) { if (!this.bad) this.ok(); this.bad = 0; this.next(); }
    this.mine = lerp(this.mine, this.hold ? 1 : 0, ease(dt, 18)); const wrong = this.st === 'laugh' ? !this.hold && this.k > .1 && left > .35 : this.hold; this.err = wrong ? this.err + dt : Math.max(0, this.err - dt * 2); const lim = Math.max(.3, (this.st === 'laugh' ? .55 : .42) - this.lv * .03); if (this.err > lim) { this.err = -.7; this.bad = 1; this.oops(this.st === 'laugh' ? 'nolaugh' : 'alone'); }
  }
  best() { return { hold: this.st === 'laugh' && this.laugh - this.k > .12 }; }
  draw() {
    const W = this.W, c = W / 2; this.floor('#e4e0ef', '#9d97b5', 420); box(c - 120, 120, 170, 104, 5, '#fff'); poly([[c - 104, 205], [c - 70, 180], [c - 40, 190], [c + 32, 138]], null, 5, false, RED); const ha = (a, i) => ({ m: lerp(.1, 1.3, a), open: a * (.5 + .5 * Math.abs(Math.sin(this.t * 13 + i))), shut: a > .5 ? 1 : 0, bob: -a * Math.abs(Math.sin(this.t * 13 + i)) * 9, tilt: a * -.12 }), sp = Math.min(W * .25, 150);
    this.crowd.forEach((q, i) => person({ ...q, x: c + (i - 1) * sp * .86 + 14, y: 500 - (i === 1 ? 14 : 0), s: .84, dir: 0, look: -.4, eyes: this.st === 'after' && this.hold || this.err < 0 ? { x: i ? -.6 : .8, y: .8 } : { x: -.9, y: 0 }, ...ha(this.lol, i * 1.3), duck: -this.rise * 7 + (this.lol > .5 ? 0 : 0) })); const tk = this.st === 'talk'; person({ ...this.boss, x: Math.max(48, c - sp * 1.9), y: 520, s: .96, dir: 1, m: .6, open: tk ? Math.abs(Math.sin(this.t * 9)) * .5 : this.lol * .5, rh: { x: 42, y: 12 + (tk ? Math.sin(this.t * 6) * 12 : 0) }, eyes: { x: 1, y: 0 } });
    if (tk) { const x = Math.max(24, c - sp * 1.9 - 20), y = 128; box(x, y, 118, 62, 14, '#fff'); poly([[x + 24, y + 59], [x + 34, y + 84], [x + 46, y + 59]], '#fff', 0); g.beginPath(); g.moveTo(x + 23, y + 62); g.lineTo(x + 34, y + 84); g.lineTo(x + 47, y + 62); style(null, 4); for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(x + 16, y + 17 + j * 14); g.lineTo(x + 16 + clamp((this.k * 1.6 - j) * 90, 1, j === 2 ? 44 : 86), y + 17 + j * 14); style(null, 5, '#a9b3c6'); } }
    if (this.lol > .25) for (let i = 0; i < 4; i++) { const a = (this.t * 1.3 + i * .27) % 1, x = c + 44 + (i - 1.5) * sp * .75, y = 232 - a * 60; g.globalAlpha = (1 - a) * this.lol; g.font = '900 30px Overpass,sans-serif'; g.fillStyle = INK; g.fillText('HA', x - 20, y); g.globalAlpha = 1; } person(this.mood({ x: Math.min(W - 52, c + sp * 2.15), y: 590, s: 1.08, dir: 0, look: -.4, eyes: { x: -.9, y: 0 }, ...ha(this.mine, 3) })); if (this.mine > .4 && this.lol < .2) { g.font = '900 40px Overpass,sans-serif'; g.fillStyle = RED; g.fillText('HA', Math.min(W - 100, c + sp * 2 - 30), 224 + Math.sin(this.t * 20) * 4); } this.face({ dir: -.4, ...ha(this.mine, 3), eyes: { x: -1, y: 0 } });
  }
}

/* 7. your stomach has something to say, in a silent lift */
class Lift extends Card {
  make() { this.need = 1; this.gas = .25; this.fl = 0; this.dur = 27 * this.len; this.noise = 0; this.nk = 0; this.wait = 1.6; this.err = 0; this.turn = 0; this.q = [stranger(), stranger(), stranger(), stranger()]; }
  step(dt) {
    this.fl += dt; this.gas += dt * (.13 + this.lv * .012) * (this.hold ? 0 : 1); this.wait -= dt; if (this.wait < 0 && this.noise <= 0) { this.noise = rnd(.9, 1.7) - this.lv * .06; this.nk = (this.nk + 1 + (Math.random() * 2 | 0)) % 3; this.nl = this.noise; this.wait = this.noise + rnd(1.3, 2.7); this.ui && this.ui.noise(this.nk, this.noise); } this.noise = Math.max(0, this.noise - dt); if (this.hold && this.gas > .02) { this.gas -= dt * .5; if (this.ui) this.ui.gurgle(); if (this.noise <= 0) this.err += dt; else this.err = 0; } else this.err = Math.max(0, this.err - dt); this.gas = Math.max(0, this.gas);
    if (this.err > .24) { this.err = -.6; this.turn = 1.6; this.oops('growl'); } if (this.gas >= 1) { this.gas = .35; this.turn = 1.6; this.oops('burst'); } this.turn = Math.max(0, this.turn - dt); this.heat = this.gas * .6; if (this.fl > this.dur) this.ok();
  }
  best() { return { hold: this.noise > .12 && this.gas > .05 }; }
  draw() {
    const W = this.W, c = W / 2, w = Math.min(W - 20, 560); g.fillStyle = '#7f95a6'; g.fillRect(-20, -400, W + 40, 1000); for (const q of [-22, 22]) { g.beginPath(); g.moveTo(c + q, -400); g.lineTo(c + q, 92); style(null, 5); } box(c - w / 2, 92, w, 440, 4, '#dbe6ea'); poly([[c - w / 2, 532], [c + w / 2, 532], [c + w / 2 + 30, 610], [c - w / 2 - 30, 610]], '#b98d67'); for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(c - w / 2 + w * i / 4, 92); g.lineTo(c - w / 2 + w * i / 4, 532); style(null, 2.500); } g.beginPath(); g.moveTo(c - w / 2, 360); g.lineTo(c + w / 2, 360); style(null, 9); box(20, 22, 118, 54, 8, INK, 0); g.font = '900 40px Overpass,sans-serif'; g.fillStyle = ORANGE; g.fillText(String(Math.max(0, Math.ceil(14 * (1 - this.fl / this.dur)))), 34, 64); poly([[104, 38], [126, 38], [115, 60]], ORANGE, 0);
    const look = this.turn > 0, ps = [-.4, -.21, .21, .4]; this.q.forEach((q, i) => { const src = this.noise > 0 && ((this.nk === 0 && i === 0) || (this.nk === 1 && i === 3)); person({ ...q, x: c + ps[i] * w * 1.02, y: 548 - (i % 3 ? 16 : 0), s: .9, dir: 0, look: look ? -Math.sign(ps[i]) * .9 : 0, eyes: look ? { x: -Math.sign(ps[i]), y: .1 } : { x: 0, y: -.7 }, m: look ? -.5 : 0, brow: look ? -.4 : 0, open: src && this.nk === 0 ? .7 : 0, ...(src ? (this.nk === 0 ? { rh: { x: 6, y: -22, kind: 'fist' }, shut: 1, bob: Math.sin(this.t * 40) * 3 } : { rh: { x: 34, y: 18, draw: phone } }) : {}) }); });
    if (this.noise > 0) { const x = this.nk === 0 ? c + ps[0] * w : this.nk === 1 ? c + ps[3] * w : c, y = this.nk === 2 ? 92 : 300; if (this.nk === 2) oval(c, 80, 22, 14, '#f2c043'); for (let i = 0; i < 3; i++) { const a = (this.t * 1.7 + i / 3) % 1; g.globalAlpha = 1 - a; g.beginPath(); g.arc(x, y, 26 + a * 64, 0, TAU); style(null, 6, GREEN); g.globalAlpha = 1; } }
    const sh = this.hold ? Math.sin(this.t * 60) * 2 : 0; person(this.mood({ x: c + sh, y: 588, s: 1.1, dir: 0, eyes: { x: look ? .9 : 0, y: this.hold ? -.8 : -.5 }, m: this.hold ? -.4 : 0, lh: { x: -14, y: 74 }, rh: { x: 14, y: 76 } })); const by = 392 + 4; for (let i = 0; i < 3 && this.gas > .3; i++) { g.beginPath(); const a = this.t * (3 + this.gas * 5) + i * 2; g.arc(c + Math.sin(a) * 9, by + Math.cos(a * 1.3) * 6, 4 + this.gas * 5, 0, TAU); style(null, 3, RED); }
    const bw = Math.min(210, W * .45), bx = c - bw / 2; const x0 = 20, y0 = 104; box(x0, y0, 24, 220, 12, '#fff'); g.save(); g.beginPath(); g.roundRect(x0, y0, 24, 220, 12); g.clip(); g.fillStyle = this.gas > .7 ? RED : ORANGE; g.fillRect(x0, y0 + 220 * (1 - this.gas), 24, 220); g.restore(); box(x0, y0, 24, 220, 12, null); this.face({ eyes: { x: look ? 1 : 0, y: -.6 }, m: this.hold ? -.5 : 0 });
  }
}

/* 8. you have been walking the wrong way */
class WrongWay extends Card {
  make() { this.need = 1; this.d = 0; this.dist = 11.5 * this.len; this.sc = 0; this.v = 0; this.err = 0; this.eye = 0; this.st = 'away'; this.k = 0; this.d0 = 1.8; this.q = [stranger(), stranger(), stranger(), stranger()]; this.who = 1; this.up = 0; }
  step(dt) {
    this.k += dt; if (this.st === 'away' && this.k > this.d0) { this.st = 'warn'; this.k = 0; this.wd = Math.max(.34, .62 - this.lv * .05 - this.d / this.dist * .16); this.bluff = Math.random() < .3; this.who = Math.random() * 4 | 0; this.ui && this.ui.warn(); } else if (this.st === 'warn' && this.k > this.wd) { this.st = this.bluff ? 'away' : 'look'; this.k = 0; this.d0 = rnd(.7, 2.1); this.ld = rnd(.8, 1.9); } else if (this.st === 'look' && this.k > this.ld) { this.st = 'away'; this.k = 0; this.d0 = rnd(1, 2.6); this.err = 0; }
    this.eye = lerp(this.eye, this.st === 'look' ? 1 : this.st === 'warn' ? .5 : 0, ease(dt, 14)); this.v = lerp(this.v, this.hold ? 1 : 0, ease(dt, this.hold ? 8 : 20)); this.d += dt * this.v; this.sc += this.v * dt * 190; if (this.st === 'look' && this.hold) { this.err += dt; if (this.err > .2) { this.err = -1; this.hold = 0; this.oops('caught'); } } if (this.d > this.dist) this.ok();
  }
  best() { return { hold: this.st === 'away' }; }
  draw() {
    const W = this.W; this.floor('#f7e6c4', '#c4b79c', 440); const sp = Math.max(130, W / 4.2), n = Math.ceil(W / sp) + 1; for (let i = -1; i < n + 1; i++) { const x = i * 300 + (this.sc * .5) % 300; box(x, 96, 200, 34, 4, i % 2 ? '#d7826a' : '#7fa9bd'); for (let j = 0; j < 5; j++) if (j % 2) { g.fillStyle = '#fff8'; g.fillRect(x + j * 40, 98, 40, 30); } box(x + 14, 130, 172, 150, 2, '#dff0f3'); }
    for (let i = 0; i < 4; i++) { const x = (i + .5) * W / 4, me = i === this.who, e = me ? this.eye : this.eye > .8 ? 1 : 0, u = Math.min(1, W / 700 + .28) * .8; person({ ...this.q[i], x, y: 462, s: u * .95, dir: 0, back: e < .3, look: e < .8 ? -.6 : 0, eyes: { x: (Math.min(W * .5, W / 2) - x) / W * 2, y: .6 }, brow: e > .8 ? .3 : 0, m: e > .8 ? -.3 : 0 }); if (me && this.st === 'warn') { g.font = '900 54px Overpass,sans-serif'; g.fillStyle = RED; g.fillText('?', x - 14, 462 - 330 * u); } if (e > .8) { g.beginPath(); g.moveTo(x, 462 - 262 * u * .95); g.lineTo(W / 2, 330); g.setLineDash([3, 11]); style(null, 3.500, RED); g.setLineDash([]); } }
    const mv = this.v > .15; person(this.mood({ x: W / 2, y: 588, s: 1.05, dir: mv ? -1 : 1, walk: this.sc * .045, amp: this.v, lean: mv ? -.12 : 0, eyes: mv ? { x: -1, y: 0 } : { x: this.eye > .6 ? -.8 : .4, y: this.eye > .6 ? -.1 : .9 }, ...(mv ? {} : { rh: { x: 34, y: 34, draw: phone } }), m: mv ? 0 : .15 })); const bw = Math.min(W * .5, 380), p = clamp(this.d / this.dist, 0, 1); box(20, 28, bw, 22, 11, '#fff'); if (p > .02) box(20, 28, Math.max(22, bw * p), 22, 11, GREEN, 0); box(20, 28, bw, 22, 11, null); this.face({ dir: mv ? -.5 : .3, eyes: { x: mv ? -1 : this.eye > .6 ? -1 : .3, y: mv ? 0 : .6 } });
  }
}

/* 9. somebody waves. Not necessarily at you */
class Wave extends Card {
  make() { this.need = 8; this.next(); }
  next() { this.k = 0; this.st = 'on'; if (!this.bag || !this.bag.length) this.bag = [0, 0, 1, 1].sort(() => Math.random() - .5); this.other = !!this.bag.pop(); this.lim = 1.85 - this.lv * .08; this.at = rnd(.45, .8 + Math.min(.3, this.got * .04)) * this.lim / 1.85; this.who = stranger(); this.pal = stranger(); this.up = 0; this.hid = 0; }
  step(dt) { this.k += dt; if (this.st === 'on') { this.hid = this.other ? smooth((this.k - this.at) / .22) : 0; if (this.k > this.lim) { this.st = 'end'; this.k = 0; if (this.other) { this.good = 1; this.ok(); } else { this.good = 0; this.oops('rude'); } } } else { this.hid = lerp(this.hid, this.other ? 1 : 0, ease(dt, 9)); if (this.up) this.up += dt; if (this.k > (this.good ? .7 : 1.4)) this.next(); } }
  press() { if (this.st !== 'on') return; this.st = 'end'; this.k = 0; this.up = .01; this.good = !this.other; this.good ? this.ok() : this.oops('wave'); }
  best() { return { tap: this.st === 'on' && !this.other && this.k > this.lim * .68 }; }
  draw() {
    const W = this.W, c = W / 2; this.floor('#bfe3f2', '#a9cf94', 420); for (let i = 0; i < W / 190 + 1; i++) { const x = i * 190 + 30; box(x + 40, 330, 14, 96, 3, '#8a6a43'); oval(x + 47, 290, 50, 58, i % 2 ? '#7bb478' : '#8fc27a'); } poly([[c - 60, 420], [c + 60, 420], [W + 40, 610], [-40, 610]], '#e4d7b6', 4); const wv = (q) => ({ x: q * (62 + Math.sin(this.t * 11) * 12), y: -48, kind: 'flat', a: -Math.PI / 2 + Math.sin(this.t * 11) * .35 }), on = this.st === 'on' || this.good, fr = this.other && this.hid > .5; person({ ...this.who, x: c + W * .13 + 20, y: 480, s: .72, dir: 0, look: -.3, lh: null, rh: wv(1), m: 1.1, open: .3, eyes: { x: fr ? -1 : -.75, y: fr ? .1 : .3 } });
    if (this.hid > .02) person({ ...this.pal, x: lerp(-70, Math.max(44, c - 250), this.hid), y: 590, s: 1.06, dir: 0, look: .5, eyes: { x: 1, y: 0 }, lh: wv(-1), m: 1.1, open: .3, walk: this.t * 9, amp: this.hid < .95 ? .6 : 0 }); const u = this.up, bad = u && !this.good, scr = bad && u > .55; person(this.mood({ x: c - 48, y: 594, s: 1.1, dir: 0, look: .3, eyes: bad ? { x: u > .4 ? -.9 : .8, y: 0 } : { x: this.st === 'on' ? .8 : 0, y: 0 }, m: bad ? (scr ? -.2 : 1.2) : u ? 1 : .1, rh: u ? (scr ? { x: 22, y: -62, kind: 'fist' } : wv(1)) : null })); this.face({ dir: .3, eyes: bad && u > .4 ? { x: -1, y: 0 } : { x: .9, y: 0 }, m: bad ? (scr ? -.2 : 1.4) : u ? 1 : .1 });
  }
}

/* 10. they are singing. At you. There is nothing to do with your face */
class Birthday extends Card {
  make() { this.need = 1; this.f = 0; this.fv = 0; this.dur = (this.len < 1 ? 12 : 31); this.q = [stranger(), stranger(), stranger(), stranger()]; this.gust = 0; this.gk = 1.4; if (this.ui) this.ui.song(this.dur); }
  step(dt) { this.gk -= dt; if (this.gk < 0) { this.gust = rnd(.5, 1) * (Math.random() < .5 ? -1 : 1) * (1 + this.t / this.dur * .7 + this.lv * .1); this.gk = rnd(.7, 1.7); } this.gust *= Math.exp(-dt * 1.4); this.fv += (this.f * 1.9 + this.gust * 1.5 + (this.hold ? this.side * 3.5 : 0)) * dt; this.fv *= Math.exp(-dt * 2); this.f += this.fv * dt; this.heat = Math.abs(this.f) * .7; if (Math.abs(this.f) > 1) { this.oops(this.f > 0 ? 'manic' : 'blank'); this.f = this.fv = this.gust = 0; this.gk = 1; } if (this.t > this.dur) this.ok(); }
  best() { const a = this.f + this.fv * .45 + this.gust * .15; return { hold: Math.abs(a) > .06, side: -Math.sign(a) }; }
  mug() { const f = this.f; return { m: f > 0 ? .4 + f * 1.2 : .4 + f * 1.3, open: Math.max(0, f - .3) * .9, wide: Math.max(0, f) * .9 + this.pain * .4, brow: f < 0 ? f * .5 : 0, eyes: { x: Math.sin(this.t * .9) * .5, y: f < 0 ? .3 : 0 }, shut: 0 }; }
  draw() {
    const W = this.W, c = W / 2; this.floor('#f3c9c4', '#b77f74', 450); for (let i = 0; i < W / 46; i++) { const x = i * 46, y = 24 + Math.sin(i * .7) * 9; poly([[x, y], [x + 40, y + 3], [x + 20, y + 40]], ['#f2c043', '#58a79b', '#dc2b2b', '#5a86c5'][i % 4], 3); } const sp = Math.min(W * .235, 170), sing = (i) => Math.abs(Math.sin(this.t * 5.200 + i * .3)); this.q.forEach((q, i) => { const p = [-1.62, -.86, .86, 1.62][i]; person({ ...q, x: c + p * sp, y: 520 - (i % 3 ? 18 : 0), s: .76, dir: 0, look: -Math.sign(p) * .45, eyes: { x: -Math.sign(p), y: .1 }, m: .9, open: .2 + sing(i) * .5, tilt: Math.sin(this.t * 2.600) * .09, hat: 1, lh: { x: -10 - sing(0) * 14, y: 40, kind: 'flat', a: -1.35 }, rh: { x: 10 + sing(0) * 14, y: 40, kind: 'flat', a: -1.79 } }); });
    const o = this.mug(); person(this.mood({ x: c, y: 578, s: .92, dir: 0, hat: 1, ...o, lh: { x: -20 + Math.sin(this.t * 1.7) * 8, y: 66 }, rh: { x: 20 - Math.sin(this.t * 1.300) * 8, y: 66 } })); box(c - 130, 528, 260, 90, 6, '#fff'); box(c - 58, 484, 116, 48, 8, '#f6e3b9'); g.beginPath(); g.moveTo(c - 58, 502); for (let i = 0; i < 6; i++) g.quadraticCurveTo(c - 48 + i * 19.300, 518, c - 38.700 + i * 19.300, 502); style(null, 4, '#e88fa2'); for (let i = -2; i < 3; i++) { box(c + i * 20 - 3, 462, 6, 22, 2, '#5a86c5', 2.500); oval(c + i * 20 + Math.sin(this.t * 9 + i) * 1.500, 453, 4, 7, '#ff9d2e', 2); }
    const r = W < 520 ? 72 : 88, y = r + 24, bw = Math.min(W - 40, 340); closeup(c, y, r, this.mood({ ...o, hat: 0, bg: '#fbe3bd' })); const by = y + r + 12; box(c - bw / 2, by, bw, 20, 10, '#fff'); g.save(); g.beginPath(); g.roundRect(c - bw / 2, by, bw, 20, 10); g.clip(); g.fillStyle = RED; g.fillRect(c - bw / 2, by, bw * .1, 20); g.fillRect(c + bw * .4, by, bw * .1, 20); g.fillStyle = '#7ccf9d'; g.fillRect(c - bw * .2, by, bw * .4, 20); g.restore(); box(c - bw / 2, by, bw, 20, 10, null); oval(c + this.f * bw * .47, by + 10, 14, 14, ORANGE);
  }
}
const CARDS = [
  { C: EyeContact, t: 'Eye contact', r: 'Somebody is coming. Tap to nod when they step on the green. Not before.', k: 'tap' },
  { C: Doorway, t: 'The doorway dance', r: 'They lean, then they step. Tap the other side.', k: 'side' },
  { C: HeldDoor, t: 'The held door', r: 'They are holding it. You are far away. Hold to hurry, let go to slow down. Stay in the green.', k: 'hold' },
  { C: Greeting, t: 'Hand, fist or palm', r: 'Give back the same greeting. They may change their mind.', k: 'opt' },
  { C: YouToo, t: 'You too', r: 'Pick the answer a normal person would give.', k: 'opt' },
  { C: Joke, t: 'The joke you missed', r: 'Hold to laugh when they laugh. Let go before you are the last one.', k: 'hold' },
  { C: Wave, t: 'The wave', r: 'Tap to wave back. Check first that it is for you.', k: 'tap' },
  { C: Lift, t: 'The quiet lift', r: 'Your stomach wants to speak. Hold to let it, but only under another noise.', k: 'hold' },
  { C: WrongWay, t: 'The wrong way', r: 'You must turn around. Hold to walk back. Let go when anyone looks.', k: 'hold' },
  { C: Birthday, t: 'Happy birthday to you', r: 'Hold the left or right side to keep your face in the middle until the song ends.', k: 'side' },
];
