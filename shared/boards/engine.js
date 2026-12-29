'use strict';
/* Rules and players for three Thai board games: makruk (chess), makhos (checkers) and mak neep (pinching).
   No page, no drawing. The whole function is also sent to a worker as text, so it must not reach outside itself.
   Squares are y * 8 + x with y = 0 nearest side 1. Side 1 moves up the board, side -1 down. Pieces are signed numbers. */
function BoardEngine() {
  const MATE = 30000, N = 64, SEED = { v: 20261229 }, r32 = () => { let t = (SEED.v += 0x6D2B79F5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return (t ^ (t >>> 14)) | 0; };
  const ZA = Array.from({ length: 15 * N }, r32), ZB = Array.from({ length: 15 * N }, r32), SA = r32(), SB = r32();
  const pos = () => ({ b: new Int8Array(N), s: 1, h: 0, g: 0, k: [-1, -1], n: [0, 0], ins: 1 });
  function put(p, q, v) {
    const o = p.b[q]; if (o === v) return; if (o) { const i = (o + 7) * N + q; p.h ^= ZA[i]; p.g ^= ZB[i]; p.n[o > 0 ? 0 : 1]--; if (o === 6) p.k[0] = -1; else if (o === -6) p.k[1] = -1; }
    p.b[q] = v; if (v) { const i = (v + 7) * N + q; p.h ^= ZA[i]; p.g ^= ZB[i]; p.n[v > 0 ? 0 : 1]++; if (v === 6) p.k[0] = q; else if (v === -6) p.k[1] = q; }
  }
  const flip = (p) => { p.s = -p.s; p.h ^= SA; p.g ^= SB; };
  /* a move: from, to, squares stepped on (only when more than one hop), squares emptied by capture, new piece */
  const mv = (f, t, c, pr, path) => ({ f, t, c: c || null, pr: pr || 0, path: path || null, _v: 0, _x: 0, _c: null, o: 0 });
  function make(p, m) { m._v = p.b[m.f]; put(p, m.f, 0); m._x = p.b[m.t]; if (m.c) { m._c = m.c.map((q) => p.b[q]); for (const q of m.c) put(p, q, 0); } put(p, m.t, m.pr || m._v); flip(p); }
  function undo(p, m) { flip(p); put(p, m.t, m._x); put(p, m.f, m._v); if (m.c) for (let i = 0; i < m.c.length; i++) put(p, m.c[i], m._c[i]); }
  const DIAG = [[1, 1], [-1, 1], [1, -1], [-1, -1]], ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]], ALL = [...DIAG, ...ORTH], LEAP = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
  const on = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8, table = (l) => Array.from({ length: N }, (_, q) => l.map(([a, b]) => [(q & 7) + a, (q >> 3) + b]).filter(([x, y]) => on(x, y)).map(([x, y]) => y * 8 + x));
  const rays = (l) => Array.from({ length: N }, (_, q) => l.map(([a, b]) => { const o = []; let x = (q & 7) + a, y = (q >> 3) + b; while (on(x, y)) { o.push(y * 8 + x); x += a; y += b; } return o; }));
  const T = { diag: table(DIAG), all: table(ALL), leap: table(LEAP), khon: [table([...DIAG, [0, 1]]), table([...DIAG, [0, -1]])], cap: [table([[1, 1], [-1, 1]]), table([[1, -1], [-1, -1]])], orth: rays(ORTH), dray: rays(DIAG) };
  const MID = Array.from({ length: N }, (_, q) => 7 - (Math.abs((q & 7) - 3.5) + Math.abs((q >> 3) - 3.5)));

  /* ---------- makruk: 1 pawn, 2 met, 3 khon, 4 knight, 5 rook, 6 khun, 7 a pawn turned over (moves as a met) ---------- */
  const VAL = [0, 100, 175, 275, 315, 530, 0, 170];
  const makruk = {
    start() { const p = pos(), R = [5, 4, 3, 6, 2, 3, 4, 5], B = [5, 4, 3, 2, 6, 3, 4, 5]; for (let x = 0; x < 8; x++) { put(p, x, R[x]); put(p, 16 + x, 1); put(p, 40 + x, -1); put(p, 56 + x, -B[x]); } return p; },
    gen(p, caps) {
      const o = [], b = p.b, s = p.s, i = s > 0 ? 0 : 1, add = (f, t) => { const x = b[t] * s; if (x > 0 || (caps && !x)) return; o.push(mv(f, t)); };
      for (let f = 0; f < N; f++) { const v = b[f] * s; if (v <= 0) continue; if (v === 1) { const t = f + 8 * s, pr = (q) => ((s > 0 ? q >> 3 === 5 : q >> 3 === 2) ? 7 * s : 0); if (t >= 0 && t < N && !b[t] && (!caps || pr(t))) o.push(mv(f, t, null, pr(t))); for (const q of T.cap[i][f]) if (b[q] * s < 0) o.push(mv(f, q, null, pr(q))); } else if (v === 5) { for (const r of T.orth[f]) for (const q of r) { add(f, q); if (b[q]) break; } } else for (const q of v === 6 ? T.all[f] : v === 4 ? T.leap[f] : v === 3 ? T.khon[i][f] : T.diag[f]) add(f, q); }
      return o;
    },
    check(p, s) {
      const k = p.k[s > 0 ? 0 : 1]; if (k < 0) return false; const b = p.b, i = s > 0 ? 0 : 1; for (const q of T.cap[i][k]) { const v = -b[q] * s; if (v === 1) return true; } for (const q of T.diag[k]) { const v = -b[q] * s; if (v === 2 || v === 7 || v === 3 || v === 6) return true; } const u = k + 8 * s; if (u >= 0 && u < N && b[u] * s === -3) return true;
      for (const q of T.leap[k]) if (b[q] * s === -4) return true; for (const r of T.orth[k]) { for (let j = 0; j < r.length; j++) { const v = -b[r[j]] * s; if (!v) continue; if (v === 5 || (j === 0 && v === 6)) return true; break; } } return false;
    },
    eval(p) {
      let e = 0, a = 0, d = 0; const b = p.b; for (let q = 0; q < N; q++) { const v = b[q]; if (!v) continue; const s = v > 0 ? 1 : -1, t = v * s, y = s > 0 ? q >> 3 : 7 - (q >> 3); if (t !== 6) { if (s > 0) a += VAL[t]; else d += VAL[t]; } e += s * (t === 1 ? (y - 2) * 5 + MID[q] : t === 4 ? MID[q] * 7 : t === 3 ? MID[q] * 5 + y * 2 : t === 5 ? (y > 4 ? 14 : 0) + MID[q] : t === 6 ? 0 : MID[q] * 5); }
      e += a - d; const K = p.k[0], L = p.k[1]; if (K >= 0 && L >= 0) { const end = a + d < 2200; if (end) e += (MID[K] - MID[L]) * 5; else e -= (MID[K] - MID[L]) * 7; if (Math.min(a, d) < 280 && a !== d) { const w = a > d ? 1 : -1, x = w > 0 ? L : K, dist = Math.max(Math.abs((K & 7) - (L & 7)), Math.abs((K >> 3) - (L >> 3))); e += w * ((7 - MID[x]) * 14 + (8 - dist) * 9); } } return e * p.s;
    },
    stuck(p, ply) { return makruk.check(p, p.s) ? -MATE + ply : 0; }, over: () => 0, calm: true,
  };

  /* ---------- makhos: 1 man, 2 hos ---------- */
  function hops(p, f, v, path, caps, out) {
    const s = p.s, b = p.b; let any = false; const x = f & 7, y = f >> 3; for (let d = 0; d < 4; d++) { if (v === 1 && DIAG[d][1] !== s) continue; const r = T.dray[f][d]; let j = 0; if (v === 2) while (j < r.length && !b[r[j]]) j++; if (j + 1 >= r.length || b[r[j]] * s >= 0 || b[r[j + 1]]) continue; any = true; const c = r[j], t = r[j + 1], o = b[c]; b[c] = 0; path.push(t); caps.push(c); if (!hops(p, t, v, path, caps, out)) out.push([path.slice(), caps.slice()]); path.pop(); caps.pop(); b[c] = o; } return any;
  }
  const makhos = {
    start() { const p = pos(); for (let q = 0; q < N; q++) if (((q & 7) + (q >> 3)) % 2 === 0) { if (q < 16) put(p, q, 1); else if (q >= 48) put(p, q, -1); } return p; },
    gen(p, caps) {
      const o = [], b = p.b, s = p.s, last = s > 0 ? 7 : 0; for (let f = 0; f < N; f++) { const v = b[f] * s; if (v <= 0) continue; const l = [], keep = b[f]; b[f] = 0; hops(p, f, v, [f], [], l); b[f] = keep; for (const [pa, c] of l) { const t = pa[pa.length - 1]; o.push(mv(f, t, c, v === 1 && t >> 3 === last ? 2 * s : 0, pa)); } } if (o.length || caps) return o;
      for (let f = 0; f < N; f++) { const v = b[f] * s; if (v <= 0) continue; for (let d = 0; d < 4; d++) { if (v === 1 && DIAG[d][1] !== s) continue; for (const t of T.dray[f][d]) { if (b[t]) break; o.push(mv(f, t, null, v === 1 && t >> 3 === last ? 2 * s : 0)); if (v === 1) break; } } } return o;
    },
    eval(p) { let e = 0, a = 0, d = 0; const b = p.b; for (let q = 0; q < N; q++) { const v = b[q]; if (!v) continue; const s = v > 0 ? 1 : -1, t = v * s, y = s > 0 ? q >> 3 : 7 - (q >> 3); if (s > 0) a += t; else d += t; e += s * (t === 2 ? 310 + MID[q] * 3 : 100 + y * 4 + (y === 0 ? 12 : 0) + ((q & 7) === 0 || (q & 7) === 7 ? 3 : 0)); } if (a !== d) e += (a > d ? 1 : -1) * (24 - p.n[0] - p.n[1]) * 3; return e * p.s; },
    stuck: (p, ply) => -MATE + ply, over: () => 0, check: () => false, calm: false,
  };

  /* ---------- mak neep: everybody moves like a rook and pinches ---------- */
  function pinch(p, f, t) {
    const b = p.b, s = p.s; let c = null; for (const r of T.orth[t]) { let j = 0; while (j < r.length && r[j] !== f && b[r[j]] * s < 0) j++; if (j && j < r.length && r[j] !== f && b[r[j]] * s > 0) { c = c || []; for (let i = 0; i < j; i++) c.push(r[i]); } }
    if (p.ins) { const x = t & 7, foe = (q) => q !== f && b[q] * s < 0; if (x > 0 && x < 7 && foe(t - 1) && foe(t + 1)) { c = c || []; for (const q of [t - 1, t + 1]) if (!c.includes(q)) c.push(q); } if (t > 7 && t < 56 && foe(t - 8) && foe(t + 8)) { c = c || []; for (const q of [t - 8, t + 8]) if (!c.includes(q)) c.push(q); } } return c;
  }
  const neep = {
    start() { const p = pos(); for (let x = 0; x < 8; x++) { put(p, x, 1); put(p, 56 + x, -1); } return p; },
    gen(p, caps) { const o = []; for (let f = 0; f < N; f++) if (p.b[f] * p.s > 0) for (const r of T.orth[f]) for (const t of r) { if (p.b[t]) break; const c = pinch(p, f, t); if (c || !caps) o.push(mv(f, t, c)); } return o; },
    eval(p) { let e = (p.n[0] - p.n[1]) * 100; if (p.n[0] !== p.n[1]) e += (p.n[0] > p.n[1] ? 1 : -1) * (16 - p.n[0] - p.n[1]) * 4; for (let q = 0; q < N; q++) { const v = p.b[q]; if (!v) continue; let m = (v > 0 ? q >> 3 : 7 - (q >> 3)) * 2; for (const r of T.orth[q]) { let j = 0; while (j < r.length && !p.b[r[j]]) j++; m += j; if (j < r.length && p.b[r[j]] * v < 0) m += 6; } e += v * m; } return e * p.s; },
    stuck: (p, ply) => -MATE + ply, over(p) { const m = p.n[p.s > 0 ? 0 : 1], o = p.n[p.s > 0 ? 1 : 0]; return m < 2 ? -1 : o < 2 ? 1 : 0; }, check: () => false, calm: true,
  };
  const GAMES = { makruk, makhos, neep };
  const legal = (G, p) => { if (G.over(p)) return []; const l = G.gen(p); return G === makruk ? l.filter((m) => { const s = p.s; make(p, m); const k = !makruk.check(p, s); undo(p, m); return k; }) : l; };

  /* ---------- the player: alpha-beta with a memory ---------- */
  const TB = 1 << 18, tG = new Int32Array(TB), tM = new Int16Array(TB), tS = new Int16Array(TB), tD = new Int8Array(TB), tF = new Int8Array(TB);
  function think(name, p, o = {}) {
    const G = GAMES[name], t0 = Date.now(), ms = o.ms || 500, deep = o.depth || 30, seen = new Set(o.seen || []), hist = new Int32Array(N * N), kill = []; let nodes = 0, stop = false; const line = []; tF.fill(0);
    const order = (l, h, ply) => { for (const m of l) { const c = m.f | (m.t << 6); m.o = c === h ? 1e9 : (m.c ? 1e6 + m.c.length * 1000 : 0) + (p.b[m.t] ? 1e6 + VAL[Math.abs(p.b[m.t])] * 10 - VAL[Math.abs(p.b[m.f])] : 0) + (m.pr ? 9e5 : 0) + (kill[ply] === c ? 8e5 : 0) + hist[c]; } l.sort((a, b) => b.o - a.o); };
    function quiet(a, b, ply, q) {
      if (!(++nodes & 1023) && Date.now() - t0 > ms) stop = true; if (stop) return 0; const w = G.over(p); if (w) return w * (MATE - ply); const l = G.gen(p, true); if (G.calm || !l.length) { if (!G.calm && !G.gen(p).length) return G.stuck(p, ply); const e = G.eval(p); if (e >= b || !l.length || q <= 0) return e; if (e > a) a = e; }
      order(l, -1, ply); const s = p.s; for (const m of l) { make(p, m); if (G === makruk && makruk.check(p, s)) { undo(p, m); continue; } const v = -quiet(-b, -a, ply + 1, q - 1); undo(p, m); if (stop) return 0; if (v > a) { a = v; if (a >= b) return a; } } return a;
    }
    function go(d, a, b, ply) {
      if (ply) { const w = G.over(p); if (w) return w * (MATE - ply); const k = p.h + ',' + p.g; if (seen.size && ply < 4 && seen.has(k)) return 0; for (let i = line.length - 2; i >= 0; i -= 2) if (line[i] === p.h) return 0; } const chk = G.check(p, p.s); if (chk && ply < 24) d++; if (d <= 0) return quiet(a, b, ply, 6);
      if (!(++nodes & 1023) && Date.now() - t0 > ms) stop = true; if (stop) return 0; const i = p.h & (TB - 1), hit = tF[i] && tG[i] === p.g; if (hit && ply && tD[i] >= d) { const v = tS[i]; if (Math.abs(v) < MATE - 200 && (tF[i] === 1 || (tF[i] === 2 && v >= b) || (tF[i] === 3 && v <= a))) return v; }
      const l = G.gen(p), s = p.s, a0 = a; order(l, hit ? tM[i] : -1, ply); let best = -1e9, bm = null, n = 0; line.push(p.h); for (const m of l) { const cap = m.c || p.b[m.t] || m.pr; make(p, m); if (G === makruk && makruk.check(p, s)) { undo(p, m); continue; } n++; let v; if (n === 1) v = -go(d - 1, -b, -a, ply + 1); else { const r = d > 2 && n > 4 && !cap && !chk ? 1 + (n > 14 ? 1 : 0) : 0; v = -go(d - 1 - r, -a - 1, -a, ply + 1); if (v > a && (r || v < b)) v = -go(d - 1, -b, -a, ply + 1); } undo(p, m); if (stop) { line.pop(); return 0; } if (v > best) { best = v; bm = m; } if (v > a) a = v; if (a >= b) { if (!cap) { kill[ply] = m.f | (m.t << 6); hist[m.f | (m.t << 6)] += d * d; } break; } } line.pop();
      if (!n) return G.stuck(p, ply); tG[i] = p.g; tM[i] = bm.f | (bm.t << 6); tS[i] = best; tD[i] = d; tF[i] = best <= a0 ? 3 : best >= b ? 2 : 1; return best;
    }
    let root = legal(G, p).map((m) => ({ m, v: 0 })); if (!root.length) return null; let out = root[0], reached = 0; const loose = o.noise > 0; if (root.length === 1 && !o.score) return { m: root[0].m, v: 0, d: 0, nodes };
    for (let d = 1; d <= deep && !stop; d++) { let a = -1e9; line.length = 0; line.push(p.h); const now = []; for (const r of root) { make(p, r.m); let v; if (loose || a < -1e8) v = -go(d - 1, -1e9, 1e9, 1); else { v = -go(d - 1, -a - 1, -a, 1); if (v > a) v = -go(d - 1, -1e9, 1e9, 1); } undo(p, r.m); if (stop) break; now.push(r); r.n = v; if (v > a) { a = v; if (!loose) out = r; } } if (!stop || now.length === root.length) { for (const r of root) r.v = r.n; reached = d; root.sort((x, y) => y.v - x.v); if (!loose) out = root[0]; } else if (now.length) { out.v = out.n; } if (Math.abs(a) > MATE - 100 && !loose) break; }
    if (loose) { let b = -1e9; for (const r of root) { const g = Math.abs(r.v) > MATE - 100 && !o.blind ? 0 : (Math.random() + Math.random() - 1) * o.noise, v = r.v + g; if (v > b) { b = v; out = r; } } } return { m: out.m, v: out.v, d: reached, nodes };
  }

  /* ---------- one game from first move to last: repeats, counting, who won ---------- */
  class Match {
    constructor(name, p) { this.name = name; this.G = GAMES[name]; this.p = p || this.G.start(); this.seen = [this.key()]; this.log = []; this.cnt = null; this.still = 0; this.end = null; this.back = []; this.moves = legal(this.G, this.p); }
    key() { return this.p.h + ',' + this.p.g; } check() { return this.G.check(this.p, this.p.s); }
    play(m) {
      const p = this.p, s = p.s, bare = m.c || p.b[m.t]; this.back.push({ cnt: this.cnt && { ...this.cnt }, still: this.still }); make(p, m); this.log.push(m); this.seen.push(this.key()); const men = this.name === 'makhos' && p.b.some((v) => v === 1 || v === -1), pawn = this.name === 'makruk' && (Math.abs(m._v) === 1); this.still = bare || pawn || (this.name === 'makhos' && men) ? 0 : this.still + 1; if (this.name === 'makruk') this.count(s); this.moves = legal(this.G, p); this.end = this.judge(s); return this;
    }
    undo() { const m = this.log.pop(); if (!m) return null; undo(this.p, m); this.seen.pop(); Object.assign(this, this.back.pop()); this.end = null; this.moves = legal(this.G, this.p); return m; }
    /* the count begins by itself, once no pawn is left face down */
    count(s) {
      const b = this.p.b; let pw = 0; const v = [0, 0], c = [{}, {}]; for (const x of b) { if (!x) continue; const i = x > 0 ? 0 : 1, t = Math.abs(x); if (t === 1) pw++; v[i] += VAL[t]; c[i][t] = (c[i][t] || 0) + 1; } if (pw) { this.cnt = null; return; }
      const lone = this.p.n[0] === 1 ? 1 : this.p.n[1] === 1 ? -1 : 0; if (lone && this.p.n[0] + this.p.n[1] > 2) { if (!this.cnt || this.cnt.kind !== 'piece') { const o = c[lone > 0 ? 1 : 0]; this.cnt = { kind: 'piece', side: lone, n: this.p.n[0] + this.p.n[1], lim: o[5] > 1 ? 8 : o[5] ? 16 : o[3] > 1 ? 22 : o[3] ? 44 : o[4] > 1 ? 32 : 64 }; if (s !== lone) return; } if (s === this.cnt.side) this.cnt.n++; return; }
      const weak = v[0] < v[1] ? 1 : v[1] < v[0] ? -1 : 0; if (!weak) return; if (!this.cnt || this.cnt.side !== weak) this.cnt = { kind: 'board', side: weak, n: 0, lim: 64 }; if (s === weak) this.cnt.n++;
    }
    judge(s) {
      const p = this.p, G = this.G, w = G.over(p); if (w) return { win: w * p.s, why: 'taken' }; if (!this.moves.length) { if (this.name === 'makruk') return G.check(p, p.s) ? { win: s, why: 'mate' } : { win: 0, why: 'stale' }; return { win: s, why: p.n[p.s > 0 ? 0 : 1] ? 'stuck' : 'taken' }; }
      if (this.name === 'makruk') { if (p.n[0] + p.n[1] === 2 || (p.n[0] + p.n[1] === 3 && p.b.some((v) => [2, 7].includes(Math.abs(v))))) return { win: 0, why: 'dead' }; if (this.cnt && this.cnt.n >= this.cnt.lim && s !== this.cnt.side) return { win: 0, why: 'count' }; }
      const k = this.key(); if (this.seen.filter((x) => x === k).length > 2) return { win: 0, why: 'again' }; if (this.name === 'makhos' && this.still >= 32) return { win: 0, why: 'kings' }; if (this.name === 'neep' && this.still >= 60) { const d = p.n[0] - p.n[1]; return { win: Math.sign(d), why: d ? 'more' : 'even' }; } return null;
    }
  }
  const place = (list, s = 1) => { const p = pos(); for (const [q, v] of list) put(p, q, v); if (s < 0) flip(p); return p; };
  const perft = (G, p, d) => { const l = legal(G, p); if (d === 1) return l.length; let n = 0; for (const m of l) { make(p, m); n += perft(G, p, d - 1); undo(p, m); } return n; };
  /* five opponents, from somebody who only sees the board in front of them to somebody who does not blink */
  const LEVELS = { makruk: [{ depth: 1, noise: 260, blind: 1 }, { depth: 2, noise: 130 }, { depth: 3, noise: 50 }, { depth: 5, ms: 700 }, { ms: 1800 }], makhos: [{ depth: 1, noise: 130, blind: 1 }, { depth: 2, noise: 60 }, { depth: 4, noise: 25 }, { depth: 7, ms: 600 }, { ms: 1500 }], neep: [{ depth: 1, noise: 150, blind: 1 }, { depth: 1, noise: 45 }, { depth: 2, noise: 25 }, { depth: 3, noise: 6, ms: 2500 }, { ms: 1800 }] };
  const bot = (name, p, lv, seen, ply) => { const o = { ms: 1500, ...LEVELS[name][lv], seen }; if (ply < 4 && !o.noise) Object.assign(o, { depth: Math.min(o.depth || 4, 4), noise: 14 }); return think(name, p, o); };
  /* lessons: the other side stands still */
  const drill = (name, p) => (name === 'neep' ? neep.gen(p) : legal(GAMES[name], p));
  return { drill, LEVELS, bot, GAMES, Match, think, legal, make, undo, place, perft, put, flip };
}
if (typeof module !== 'undefined') module.exports = BoardEngine;
