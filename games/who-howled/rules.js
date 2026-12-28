'use strict';
/* Who Howled: the rules and the bots. No page, no drawing, so the same file can run on a server later.
   Everything said or done in public is an event {k, a, b, ...}. A bot weighs every possible way the roles could be dealt
   against those events, and may only look at its own secrets. */
(function (root) {
  const W = 'W', S = 'S', D = 'D', J = 'J', X = 'V', N = 8, DECK = [W, W, S, D, J, X, X, X];
  const WORLDS = []; (function deal(i, left, cur) { if (i === N) return void WORLDS.push(cur.join('')); for (const r of [W, S, D, J, X]) if (left[r]) { left[r]--; cur.push(r); deal(i + 1, left, cur); cur.pop(); left[r]++; } })(0, { W: 2, S: 1, D: 1, J: 1, V: 3 }, []);
  const CLAIM = { S: { S: 1, W: .22, J: .22, D: .02, V: .02 }, D: { D: 1, W: .3, J: .2, V: .04, S: .04 }, V: { V: 1, W: .95, J: .5, S: .55, D: .55 } };
  const town = (r) => r === S || r === D || r === X;
  /* how likely this event is if the roles were dealt as w */
  function like(e, w) {
    const a = w[e.a], b = w[e.b];
    switch (e.k) {
      case 'accuse': return a === W ? (b === W ? .6 : 1.08) : town(a) && b === W ? 1.1 : 1;
      case 'vote': return a === W ? (b === W ? .6 : 1.1) : town(a) && b === W ? 1.18 : 1;
      case 'defend': return a === W ? (b === W ? 1.6 : .95) : town(a) ? (b === W ? .75 : 1.1) : 1;
      case 'claim': return CLAIM[e.r][a];
      case 'result': return a === S ? ((b === W) === e.wolf ? 1 : 1e-5) : a === W ? (e.wolf ? (b === W ? .06 : .5) : (b === W ? .6 : .35)) : a === J ? .4 : .02;
      case 'heard': return town(a) ? (b === W || b === S || b === D ? 1 : .06) : a === W ? (b === W ? .1 : .8) : .6;
      case 'odd': return a === J ? 2.6 : a === W ? .9 : .6;
      case 'quiet': return a === W ? 1.12 : 1;
      case 'reveal': return a === e.r ? 1 : 0;
      case 'grudge': return b === W ? 1.3 : 1; /* the dead one had been pointing at b */
      default: return 1;
    }
  }
  const softmax = (l) => { let m = -1e18; for (const x of l) if (x > m) m = x; let s = 0; const o = new Float64Array(l.length); for (let i = 0; i < l.length; i++) s += o[i] = Math.exp(l[i] - m); for (let i = 0; i < l.length; i++) o[i] /= s; return o; };

  class Game {
    /* people: [{bot, nerve (how fast it speaks up), nose (how hard it reads clues)}] */
    constructor(people, o = {}) {
      this.rnd = o.rnd || Math.random; this.people = people; const deck = [...DECK]; for (let i = N - 1; i; i--) { const j = this.rnd() * (i + 1) | 0; [deck[i], deck[j]] = [deck[j], deck[i]]; }
      if (o.want && deck[o.me] !== o.want) { const j = deck.indexOf(o.want); [deck[o.me], deck[j]] = [deck[j], deck[o.me]]; }
      this.role = deck; this.alive = Array(N).fill(true); this.day = 0; this.log = []; this.over = null; this.phase = 'night';
      this.mind = people.map(() => new Float64Array(WORLDS.length)); this.cache = Array(N).fill(null); this.seen = people.map(() => []); /* seer: {b, wolf}, listener: {b, out} */ this.said = people.map(() => new Set());
      this.saved = -1; this.claims = Array(N).fill(null); this.ask = null; this.spoke = Array(N).fill(0); this.heat = Array(N).fill(0); this.bluff = people.map(() => this.rnd());
      for (let i = 0; i < N; i++) if (deck[i] !== W) this.know(i, (w) => w[i] === deck[i]);
      else this.know(i, (w) => w[i] !== W); /* a wolf thinks out loud as if it were innocent */
    }
    know(i, ok) { const m = this.mind[i]; for (let k = 0; k < m.length; k++) if (!ok(WORLDS[k])) m[k] = -1e9; this.cache[i] = null; }
    living() { return this.alive.map((a, i) => (a ? i : -1)).filter((i) => i >= 0); }
    pack() { return this.living().filter((i) => this.role[i] === W); }
    event(e) {
      e.day = this.day; this.log.push(e); if (e.k === 'claim') this.claims[e.a] = e.r; if (e.k === 'accuse') this.heat[e.b] += 1; if (e.k === 'result') { this.heat[e.b] += e.wolf ? 2.5 : -1; this.claims[e.a] = S; } if (e.k === 'heard') this.heat[e.b] += .7; if (e.k === 'defend') this.heat[e.b] -= .5;
      if (['accuse', 'defend', 'claim', 'result', 'heard', 'odd', 'banter', 'plea', 'doubt'].includes(e.k)) { this.spoke[e.a]++; this.last = e; }
      for (let i = 0; i < N; i++) { if (e.a === i && e.k !== 'reveal') continue; const nose = e.k === 'reveal' ? 1 : this.people[i].nose || 1, m = this.mind[i]; for (let k = 0; k < m.length; k++) if (m[k] > -1e8) { const l = like(e, WORLDS[k]); m[k] = l > 0 ? m[k] + Math.log(l) * nose : -1e9; } this.cache[i] = null; }
      return e;
    }
    /* what i believes: chance of each role for everyone */
    belief(i) {
      if (this.cache[i]) return this.cache[i]; const p = softmax(this.mind[i]), o = Array.from({ length: N }, () => ({ W: 0, S: 0, D: 0, J: 0, V: 0 })); for (let k = 0; k < p.length; k++) if (p[k] > 1e-9) for (let j = 0; j < N; j++) o[j][WORLDS[k][j]] += p[k]; return (this.cache[i] = o);
    }
    pick(l) { return l[this.rnd() * l.length | 0]; }
    best(l, f) { let b = null, bv = -1e9; for (const x of l) { const v = f(x) + this.rnd() * .02; if (v > bv) { bv = v; b = x; } } return b; }

    /* ---------- night ---------- */
    nightPick(i) {
      const B = this.belief(i), L = this.living(), o = L.filter((x) => x !== i), r = this.role[i];
      if (r === W) { const prey = o.filter((x) => this.role[x] !== W), pack = this.pack(); return this.best(prey, (x) => (this.claims[x] === S ? 1.6 : this.log.some((e) => e.k === 'heard' && e.b === x) ? .7 : this.claims[x] === D ? .8 : 0) - (this.heat[x] > 1.5 ? .7 : 0) + this.log.filter((e) => (e.k === 'accuse' || e.k === 'vote') && e.a === x && pack.includes(e.b)).length * .4 + this.rnd() * .9 - (x === this.lastPrey ? .6 : 0)); }
      if (r === S) { const done = this.seen[i].map((q) => q.b), l = o.filter((x) => !done.includes(x)); return l.length ? this.best(l, (x) => { const p = B[x].W; return p * .5 + this.rnd() * .5; }) : null; }
      if (r === D) { const l = L.filter((x) => x !== this.lastSave); return this.best(l, (x) => B[x].S * (this.claims[x] === S ? 2 : .4) - B[x].W + (x === i ? .25 : 0) + this.rnd() * .5); }
      if (r === X) return this.rnd() < .38 ? this.best(o, (x) => B[x].W + this.rnd() * .5) : null; return null;
    }
    /* picks: {i: target}; wolves share one prey, the human wolf decides if there is one */
    night(picks) {
      const out = new Set(); let prey = null, save = null; for (const i of this.living()) { const t = picks[i], r = this.role[i]; if (t == null) continue; if (r === W) { if (prey == null || !this.people[i].bot) prey = t; } if (r === D) { save = t; if (t !== i) out.add(i); } if (r === S) out.add(i); }
      const pack = this.pack(); const walker = pack.length ? this.pick(pack) : null; if (walker != null) out.add(walker); this.walker = walker;
      for (const i of this.living()) { const t = picks[i]; if (t == null) continue; if (this.role[i] === S) { const wolf = this.role[t] === W; this.seen[i].push({ b: t, wolf }); this.know(i, (w) => (w[t] === W) === wolf); } if (this.role[i] === X) { const o = out.has(t); this.seen[i].push({ b: t, out: o, day: this.day + 1 }); if (o) this.know(i, (w) => w[t] !== X && w[t] !== J); } }
      this.lastSave = save; this.lastPrey = prey; this.day++; this.spoke.fill(0); this.heat.fill(0); this.phase = 'day'; this.ask = null; this.last = null; const hit = prey != null && prey !== save; if (hit) this.die(prey, 'night'); this.check(); return { prey, dead: hit ? prey : null, saved: !hit && prey != null };
    }
    die(x, how) { this.alive[x] = false; const by = this.log.filter((e) => e.a === x && (e.k === 'accuse' || e.k === 'vote')).map((e) => e.b); this.event({ k: 'reveal', a: x, r: this.role[x], how }); if (how === 'night') for (const b of new Set(by)) if (this.alive[b]) this.event({ k: 'grudge', a: x, b }); if (how === 'vote' && this.role[x] === J) this.over = J; }
    check() { if (this.over) return this.over; const w = this.pack().length, l = this.living().length; if (!w) this.over = X; else if (w * 2 >= l) this.over = W; return this.over; }

    /* ---------- what a bot wants to say now: {u: urge, e: event} ---------- */
    wish(i) {
      const B = this.belief(i), r = this.role[i], L = this.living().filter((x) => x !== i), P = this.people[i], said = this.said[i], out = [], add = (u, e) => out.push({ u: u + this.rnd() * 1.1, e: { a: i, ...e } }), today = this.log.filter((e) => e.day === this.day), last = this.last, danger = this.heat[i] >= 2 || (this.heat[i] >= 1 && this.living().length <= 4), base = 2 / 7;
      const mates = r === W ? this.pack().filter((x) => x !== i) : [], once = (k) => !said.has(k), used = (k, b) => today.some((e) => e.k === k && e.a === i && (b == null || e.b === b));
      /* asked a question */
      if (this.ask && this.ask.b === i) { const c = this.claims[i] || (r === S && (danger || this.seen[i].some((q) => q.wolf)) ? S : r === D && danger ? D : r === W && danger && this.bluff[i] < .4 && !this.claims.includes(D) ? D : r === J && this.bluff[i] < .4 ? S : X); add(20, { k: 'claim', r: c, reply: this.ask.a }); }
      if (r === S) {
        const rival = this.claims.findIndex((c, x) => c === S && x !== i && this.alive[x]);
        for (const q of this.seen[i]) { if (!this.alive[q.b] || !once('res' + q.b)) continue; const open = this.claims[i] === S; if (q.wolf && (this.day > 1 || danger || P.nerve > 1.1)) add(9, { k: 'result', b: q.b, wolf: true }); else if (rival >= 0 || open || danger) add(open ? 4 : 8, { k: 'result', b: q.b, wolf: false }); else if (this.heat[q.b] >= 2) add(6.5, { k: 'result', b: q.b, wolf: false }); else if (this.day >= 3) add(4, { k: 'result', b: q.b, wolf: false }); }
      }
      if (r === D && danger && this.claims[i] !== D) add(8, { k: 'claim', r: D });
      if (r === X) for (const q of this.seen[i]) if (q.out && q.day === this.day && this.alive[q.b] && once('hr' + q.b)) add(4.6, { k: 'heard', b: q.b });
      if (r === W) {
        const seer = this.claims.findIndex((c, x) => c === S && x !== i && this.alive[x]), open = this.claims[i] === S, mark = this.best(L.filter((x) => !mates.includes(x)), (x) => B[x].W + this.heat[x] * .1);
        if (mark != null && ((seer >= 0 && this.log.some((e) => e.k === 'result' && e.a === seer && e.b === i && e.wolf) && this.bluff[i] < .75) || (this.day >= 2 && seer < 0 && this.bluff[i] < .13) || (open && this.day >= 2)) && once('fake' + this.day) && !this.claims.some((c, x) => c === S && mates.includes(x))) { const t = seer >= 0 ? seer : mark; add(8.5, { k: 'result', b: t, wolf: true, fake: 1 }); }
        if (danger && this.bluff[i] > .75 && !this.claims.includes(D) && this.claims[i] == null) add(7, { k: 'claim', r: D });
        if (this.bluff[i] > .5 && this.day >= 1 && once('hr' + this.day) && !used('heard') && this.rnd() < .3 && mark != null) add(4, { k: 'heard', b: mark, fake: 1 });
      }
      if (r === J && !used('odd')) add(3.6, { k: 'odd' });
      /* doubts and friends */
      const sus = L.filter((x) => !mates.includes(x)), top = r === J ? this.pick(sus) : this.best(sus, (x) => B[x].W + this.heat[x] * .02), p = r === J ? .5 : B[top].W;
      if (!used('accuse', top) && (p > base + .05 || this.day === 1 && P.nerve > 1)) add(1.6 + (p - base) * 6 + (P.nerve - 1) * 1.5 - (used('accuse') ? 1.6 : 0), { k: 'accuse', b: top, why: this.why(i, top) });
      if (mates.length && B[mates[0]].W > .75 && !used('accuse', mates[0]) && this.bluff[i] > .45) add(4, { k: 'accuse', b: mates[0], why: this.why(i, mates[0]), bus: 1 });
      if (last && last.b != null && last.b !== i && last.a !== i && this.alive[last.b] && (last.k === 'accuse' || last.k === 'heard' || last.k === 'result' && last.wolf) && !used('defend', last.b)) { const q = mates.includes(last.b) ? (this.bluff[i] < .4 ? .05 : .4) : B[last.b].W; if (q < .13) add(3.4 + (.13 - q) * 8, { k: 'defend', b: last.b, against: last.a }); }
      if (last && last.b === i && ['accuse', 'heard', 'result'].includes(last.k) && !(last.k === 'result' && !last.wolf)) add(5.6, { k: 'plea', b: last.a, about: last.k });
      if (last && last.a !== i && (last.k === 'claim' && last.r !== X || last.k === 'result') && !mates.includes(last.a) && B[last.a].W > .5 && !used('doubt', last.a)) add(5, { k: 'doubt', b: last.a });
      if (!used('banter') && (this.day === 1 || this.rnd() < .25)) add(1.7 + (P.nerve - 1), { k: 'banter' });
      return out.map((q) => ({ ...q, u: q.u - this.spoke[i] * (q.u > 7 ? .3 : 1.7) })).sort((a, b) => b.u - a.u)[0] || null;
    }
    /* the public reason that weighs most against x */
    why(i, x) {
      const E = this.log, dead = (r) => (b) => !this.alive[b] && this.role[b] === r, wolfDead = dead(W); const res = E.filter((e) => e.k === 'result' && e.a !== i && e.b === x && e.wolf && this.belief(i)[e.a].S > .4).pop(); if (res) return { t: 'result', b: res.a };
      const two = this.claims[x] === S && this.claims.findIndex((c, y) => c === S && y !== x && y !== i); if (typeof two === 'number' && two >= 0) return { t: 'two', b: two }; const wrong = E.find((e) => e.k === 'result' && e.a === x && !this.alive[e.b] && (this.role[e.b] === W) !== e.wolf); if (wrong) return { t: 'liar', b: wrong.b };
      const def = E.find((e) => e.k === 'defend' && e.a === x && wolfDead(e.b)); if (def) return { t: 'friend', b: def.b }; const hrd = E.filter((e) => e.k === 'heard' && e.a !== i && e.b === x).pop(); if (hrd) return { t: 'heard', b: hrd.a }; const v = E.filter((e) => e.k === 'vote' && e.a === x && !this.alive[e.b] && town(this.role[e.b])).pop(); if (v) return { t: 'vote', b: v.b };
      const g = E.filter((e) => e.k === 'grudge' && e.b === x).pop(); if (g) return { t: 'grudge', b: g.a }; if (E.some((e) => e.k === 'quiet' && e.a === x)) return { t: 'quiet' }; if (E.filter((e) => e.k === 'accuse' && e.a === x).length > 2) return { t: 'loud' }; return { t: 'gut' };
    }
    /* next bot to speak, or null when everyone has had enough */
    next(floor = 1.1) { const l = this.living().filter((i) => this.people[i].bot && !(this.last && this.last.a === i)); let b = null; for (const i of l) { const w = this.wish(i); if (w && (!b || w.u > b.u)) b = w; } if (!b || b.u < floor) return null; return this.speak(b.e); }
    speak(e) {
      const s = this.said[e.a]; if (e.k === 'result') { s.add('res' + e.b); s.add('fake' + this.day); } if (e.k === 'heard') { s.add('hr' + e.b); s.add('hr' + this.day); } if (this.ask && e.a === this.ask.b && e.k === 'claim') this.ask = null; return this.event(e);
    }
    /* someone asks b what they are */
    question(a, b) { this.ask = { a, b }; }
    dusk() { for (const i of this.living()) if (!this.spoke[i]) this.event({ k: 'quiet', a: i }); }
    votePick(i, votes = {}) {
      const B = this.belief(i), r = this.role[i], o = this.living().filter((x) => x !== i), cnt = (x) => Object.values(votes).filter((v) => v === x).length;
      if (r === W) { const mate = this.pack().find((x) => x !== i), l = o.filter((x) => x !== mate); if (mate != null && this.bluff[i] > .3 && (B[mate].W > .6 || cnt(mate) >= 3)) return mate; return this.best(l, (x) => B[x].W + this.heat[x] * .12 + cnt(x) * .12 + (mate != null && votes[mate] === x ? .35 : 0) + (this.claims[x] === S ? .3 : 0) - (B[x].J > .5 ? .5 : 0)); }
      if (r === J) return this.pick(o); const fog = +(this.fog ?? .5); const t = this.best(o, (x) => B[x].W - B[x].J * .6 + (B[x].W > .93 ? .3 : this.rnd() * fog) + this.heat[x] * .035 + cnt(x) * .05); return B[t].W - B[t].J * .6 < .05 ? null : t;
    }
    /* votes: {i: target or null}. Most votes goes; a tie saves everyone */
    count(votes) { const c = Array(N).fill(0); for (const i in votes) { const b = votes[i]; if (b != null) { c[b]++; this.event({ k: 'vote', a: +i, b }); } } const m = Math.max(...c), l = c.map((v, i) => (v === m ? i : -1)).filter((i) => i >= 0), out = m > 0 && l.length === 1 ? l[0] : null; if (out != null) this.die(out, 'vote'); this.phase = 'night'; this.check(); return { out, c, tie: m > 0 && l.length > 1 }; }
  }
  root.Rules = { Game, W, S, D, J, V: X, N, town };
})(typeof module !== 'undefined' ? module.exports : window);
