'use strict';
/* Who Howled: one evening at a time. rules.js decides, this file shows it and listens to you. */
const { Game } = Rules, ROLE = { S: 'the Seer', D: 'the Healer', J: 'the Jester', V: 'a villager', W: 'a werewolf' }, ROLE1 = { S: 'Seer', D: 'Healer', J: 'Jester', V: 'Villager', W: 'Werewolf' };
const JOBTEXT = {
  S: 'By night, look behind one door and see if a wolf lives there. By day, get people to believe you before the wolves get to you.',
  D: 'By night, guard one door. Whoever is inside lives. You may guard yourself, but never the same door twice in a row.',
  J: 'Get the village to vote you out. That is the whole plan. Look guilty, but not so guilty that it looks planned.',
  V: 'No powers, just ears. By night, listen at one door. If someone creeps out, you will hear it. Wolves creep out. So do the Seer and the Healer.',
  W: 'By night, choose who gets eaten. By day, look shocked. You win when there are as many wolves as everyone else.',
};
const ICON = { W: '<path d="M3 3l5 4h8l5-4-1 10-8 8-8-8zM8.500 11l2.500 1.500M15.500 11L13 12.500"/>', S: '<path d="M2 12q10-12 20 0-10 12-20 0z"/><circle cx="12" cy="12" r="3"/>', D: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>', J: '<path d="M4 18q-2-9 0-13 4 1 5 6 1-6 3-8 2 2 3 8 1-5 5-6 2 4 0 13zM4 21h16"/>', V: '<path d="M3 11l9-8 9 8v10H3zM10 21v-6h4v6"/>' };
const icon = (r) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[r]}</svg>`;
let SAVE = { sound: 1, music: 1, g: 0, w: 0, want: '' }; try { Object.assign(SAVE, JSON.parse(localStorage.getItem('tg-whohowled') || localStorage.getItem('who-howled') || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem('tg-whohowled', JSON.stringify(SAVE)); } catch (e) {} };

/* ---------- sound: wood, brass and a music box ---------- */
const A = {}; function audio() { if (A.ac) { if (A.ac.state === 'suspended') A.ac.resume(); return; } try { const a = A.ac = new AudioContext(), c = a.createDynamicsCompressor(); c.connect(a.destination); A.out = a.createGain(); A.out.gain.value = SAVE.sound ? .5 : 0; A.out.connect(c); A.mus = a.createGain(); A.mus.gain.value = SAVE.music ? .22 : 0; A.mus.connect(c); A.noise = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = A.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; A.next = a.currentTime + .4; A.n = 0; } catch (e) { A.ac = null; } }
function tone(f, len, v, type = 'sine', at = 0, to = f, dest = A.out) { if (!A.ac) return; const t = Math.max(A.ac.currentTime, at), o = A.ac.createOscillator(), g = A.ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(dest); o.start(t); o.stop(t + len + .02); }
function hiss(f, q, len, v, at = 0, to = f) { if (!A.ac) return; const t = Math.max(A.ac.currentTime, at), s = A.ac.createBufferSource(), b = A.ac.createBiquadFilter(), g = A.ac.createGain(); s.buffer = A.noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(b).connect(g).connect(A.out); s.start(t, Math.random() * .4); s.stop(t + len); }
const now = () => (A.ac ? A.ac.currentTime : 0), SFX = {
  clack: (f = 900, v = .3) => { hiss(f, 6, .05, v); tone(f * .5, .06, v * .5, 'triangle'); },
  door: () => { SFX.clack(500, .35); hiss(260, 9, .16, .2, now() + .04, 420); },
  tick: (k) => hiss(k ? 2600 : 2100, 9, .025, .07),
  nail: () => { for (let i = 0; i < 4; i++) { const t = now() + i * .17; hiss(1500, 4, .05, .5, t); tone(320, .07, .25, 'square', t, 240); } },
  cuckoo: (n = 1) => { for (let i = 0; i < n; i++) { const t = now() + i * .95; for (const [f, d] of [[784, 0], [622, .32]]) { tone(f, .3, .28, 'sine', t + d); tone(f * 2, .16, .05, 'sine', t + d); hiss(f * 2, 4, .12, .06, t + d); } } },
  bong: () => { for (const [k, v] of [[1, .4], [2.76, .14], [5.4, .06]]) tone(98 * k, 2.4 / k + .4, v); },
  sting: () => [147, 175, 208, 247].forEach((f, i) => tone(f, 1.3, .12, 'triangle', now() + i * .05)),
  good: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .7, .14, 'sine', now() + i * .11)),
  bad: () => [392, 370, 311, 262].forEach((f, i) => tone(f, .8, .15, 'triangle', now() + i * .2)),
};
const TUNE = [67, 0, 71, 74, 0, 71, 72, 0, 69, 66, 0, 0, 69, 0, 72, 76, 0, 72, 74, 71, 67, 69, 0, 0, 67, 0, 71, 74, 0, 79, 78, 76, 72, 69, 0, 72, 71, 0, 67, 66, 0, 69, 67, 0, 0, 0, 0, 0], BASS = [43, 43, 45, 50, 45, 45, 43, 50, 43, 43, 48, 45, 43, 50, 43, 43], hz = (n) => 440 * 2 ** ((n - 69) / 12);
function music() {
  if (!A.ac) return; if (!SAVE.music || A.next < A.ac.currentTime - .5) A.next = A.ac.currentTime + .1; if (!SAVE.music) return; const dark = nightT > 0, st = dark ? .42 : .235;
  while (A.next < A.ac.currentTime + .25) { const i = A.n++ % 48, n = TUNE[i]; if (n && !(dark && i % 3)) { const f = hz(n + (dark ? 0 : 12)); tone(f, .9, .3, 'sine', A.next, f, A.mus); tone(f * 4.02, .14, .07, 'sine', A.next, f * 4.02, A.mus); } if (i % 3 === 0) { const f = hz(BASS[i / 3] + (dark ? 0 : 12)); tone(f, .5, .3, 'triangle', A.next, f, A.mus); } else if (!dark) { const f = hz(BASS[Math.floor(i / 3)] + 24 + (i % 3 === 1 ? 4 : 7)); tone(f, .16, .1, 'triangle', A.next, f, A.mus); } A.next += st; }
}

/* ---------- state ---------- */
let G = null, P = [], run = 0, fast = false, speaker = null, mode = 'title', pick = null, target = null, menu = null, left = 0, voteNow = false, story = [], marks = {}, votes = null, T = 0, hurry = null, showAll = false, queue = [], canPick = () => false, onPick = () => {};
const DEAD = {}, nm = (i) => (i === 0 ? 'the lodger' : P[i].o.name), Nm = (i) => (i === 0 ? 'You' : P[i].o.name), cap = (s) => s[0].toUpperCase() + s.slice(1), fill = (s, a, b) => cap(s.replace(/\{0\}/g, a ?? '').replace(/\{1\}/g, b ?? ''));
const bags = {}; function line(k) { let b = bags[k]; if (!b || !b.length) { b = bags[k] = [...SAY[k]]; for (let i = b.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [b[i], b[j]] = [b[j], b[i]]; } } return b.pop(); }
/* a wait that a tap can cut short; it throws when the game it belongs to is gone */
const wait = (ms) => { const my = run; return new Promise((ok, no) => { if (fast) return ok(); const end = () => { clearTimeout(t); if (hurry === end) hurry = null; my === run ? ok() : no(DEAD); }, t = setTimeout(end, ms); hurry = end; }); };
const choose = () => new Promise((ok) => { pick = (v) => { pick = null; ok(v); }; });

/* ---------- page ---------- */
const TAGS = SLOT.map((_, i) => { const b = document.createElement('button'); b.className = 'tag'; b.onclick = () => tapSeat(i); $('tags').append(b); return b; });
function el(t, c, txt) { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; }
function log(who, txt, cls = '') { const d = el('p', cls), L = $('log'); if (who != null) d.append(el('b', '', who), ' '); d.append(el('span', '', txt)); L.append(d); L.scrollTop = 1e6; }
function head(t, sub = '') { $('phase').textContent = t; $('sub').textContent = sub; }
function acts(list) { $('acts').replaceChildren(...list.filter(Boolean).map((q) => { if ('note' in q) return el('span', 'note', q.note); const b = el('button', q.c || '', q.t); b.onclick = () => { audio(); SFX.clack(700, .2); q.f(); }; return b; })); }
function tags() {
  TAGS.forEach((b, i) => {
    b.hidden = mode === 'title' || !P[i]; if (b.hidden) return; const dead = !G.alive[i], known = dead || showAll || i === 0 || (G.role[0] === 'W' && G.role[i] === 'W'), c = G.claims[i], n = votes ? votes.filter((v) => v === i).length : 0;
    b.classList.toggle('dead', dead); b.classList.toggle('on', target === i); b.replaceChildren(el('span', '', Nm(i)));
    if (known) { const s = el('i', 'r' + G.role[i]); s.innerHTML = icon(G.role[i]); s.title = ROLE1[G.role[i]]; b.append(s); } else if (c) { const s = el('i', 'claim'); s.innerHTML = icon(c) + '?'; s.title = ROLE1[c]; b.append(s); }
    if (marks[i] && !known) b.append(el('em', marks[i] === 'good' ? 'g' : 'w', marks[i])); if (n) b.append(el('strong', '', String(n)));
  });
}
function hush() { $('bubble').classList.remove('on'); }

/* ---------- somebody says something ---------- */
async function speak(i, txt, o = {}) {
  log(Nm(i), txt, (i ? '' : 'me ') + (o.c || '')); if (fast) return; const ms = Math.min(5200, 1300 + Lang.tr(txt).length * 42), p = P[i]; speaker = p; p.openT = p.sT = 1; p.say(Math.min(2.6, ms / 1400)); const B = $('bubble'); B.textContent = txt; B.dataset.i = i; B.classList.add('on'); place();
  if (o.b != null && o.b !== i) { const dx = SLOT[o.b][0] - SLOT[i][0]; p.arms[dx >= 0 ? 1 : 0].t = 1; p.tiltT = -Math.sign(dx) * .07; }
  const f = 420 + (i * 173) % 520; for (let k = 0; k < Math.min(12, txt.split(' ').length); k++) hiss(f * (1 + Math.random() * .35), 8, .05, .16, now() + k * .13);
  try { await wait(ms); } finally { p.arms.forEach((a) => (a.t = 0)); p.tiltT = 0; p.talk = 0; if (speaker === p) speaker = null; hush(); }
}
function words(e) {
  const b = e.b != null ? nm(e.b) : ''; switch (e.k) {
    case 'accuse': { const w = e.why || { t: 'gut' }, o = w.b != null ? nm(w.b) : ''; return w.t === 'result' ? fill(line('result'), o, b) : fill(line(w.t), b, o); }
    case 'claim': return line('claim' + (e.r === 'S' || e.r === 'D' ? e.r : 'V')); case 'result': return fill(line(e.wolf ? 'wolf' : 'clean'), b); case 'heard': return fill(line('heardit'), b); case 'odd': return line('odd'); case 'banter': return line(P[e.a].o.name); default: return fill(line(e.k), b);
  }
}
async function reveal(i) {
  const p = P[i], r = G.role[i], t = i ? fill('{0} was {1}.', nm(i), ROLE[r]) : fill('You were {0}.', ROLE[r]); p.openT = p.sT = 1; if (!fast) speaker = p; await wait(500); if (r === 'W') { p.wolf(); p.spinT = Math.PI; if (!fast) SFX.sting(); } else p.shake = .7; await wait(800); log(null, t, 'big'); head($('phase').textContent, t); tags(); await wait(1900);
}
async function shut(i) { const p = P[i]; p.sT = 0; await wait(450); p.openT = 0; if (!fast) SFX.door(); await wait(420); p.board(); if (!fast) SFX.nail(); speaker = null; await wait(900); }

/* ---------- the game ---------- */
function cast(want) {
  P.forEach((p) => p.remove()); const l = [...FOLK]; for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; }
  const seat = [ME, ...l.slice(0, 7)]; P = seat.map((o, i) => new Person(i, o)); G = new Game(seat.map((o, i) => ({ bot: i > 0, nerve: o.nerve || 1, nose: o.nose || .5 })), { want: want || '', me: 0 });
}
async function start() {
  const my = ++run; if (hurry) hurry(); fast = false; hurry = pick = target = menu = votes = null; story = []; marks = {}; showAll = false; speaker = null; hush(); $('log').replaceChildren(); for (const k of ['title', 'end']) $(k).classList.remove('on'); document.body.classList.add('playing'); mode = 'deal'; nightT = 0; cast(SAVE.want); layout(); head('Night 1'); acts([]); tags();
  try {
    const r = G.role[0], mate = r === 'W' ? G.pack().find((i) => i) : null; if (r === 'W') P[0].wolf(); $('rolei').innerHTML = icon(r); $('role').className = 'over on r' + r; $('rolen').textContent = `You are ${ROLE[r]}`; $('rolet').textContent = JOBTEXT[r]; $('rolem').textContent = mate ? `The other wolf is ${nm(mate)}.` : ''; $('ok').focus({ preventScroll: true });
    P.forEach((p, i) => setTimeout(() => { if (my === run) { p.openT = p.sT = 1; SFX.door(); } }, 200 + i * 110)); await choose(); $('role').classList.remove('on');
    while (!G.over) { await nightTime(); if (!G.over) await dayTime(); } await finish();
  } catch (e) { if (e !== DEAD) throw e; }
}
async function nightTime() {
  mode = 'night'; votes = null; target = null; menu = null; P.forEach((p) => { if (!p.nailed) p.openT = p.sT = 0; }); if (!fast) SFX.door(); nightT = 1; P.forEach((p, i) => (p.litT = G.alive[i] ? .9 : 0)); const n = G.day + 1, N = `Night ${n}`, r = G.role[0], me = G.alive[0], mate = me && r === 'W' ? G.pack().find((i) => i) : null, picks = {};
  head(N); log(null, N, 'sep'); acts([]); tags(); await wait(900); if (!fast) SFX.bong(); for (const i of G.living()) if (i) picks[i] = G.nightPick(i);
  if (me && r === 'W') { P[0].openT = P[0].sT = 1; P[0].spinT = Math.PI; }
  if (me && r !== 'J') {
    const ask = { S: 'Whose door will you look behind?', D: 'Whose door will you guard?', V: 'Whose door will you listen at?', W: 'Who is for supper?' }[r], verb = { S: 'Look', D: 'Guard', V: 'Listen', W: 'Eat' }[r]; head(N, ask); if (mate != null && picks[mate] != null) log(null, fill('{0} would like to eat {1}.', nm(mate), nm(picks[mate])), 'me');
    canPick = (i) => { if (!G.alive[i] || (r === 'W' && G.role[i] === 'W') || (r !== 'D' && i === 0)) return false; if (r === 'D' && i === G.lastSave) { head(N, 'Not the same door as last night.'); return false; } return true; };
    onPick = () => { G.living().forEach((i) => { if (i || r !== 'W') P[i].openT = target === i ? .22 : 0; }); tags(); acts([{ t: verb, c: 'main' + (target == null ? ' off' : ''), f: () => target != null && pick && pick(target) }, r !== 'W' && { t: 'Stay in bed', f: () => pick && pick(-1) }, { note: target == null ? 'Tap a door.' : `Chosen: ${target ? nm(target) : 'yourself'}` }]); };
    mode = 'pick'; onPick(); const t = await choose(); mode = 'night'; if (t >= 0) picks[0] = t; target = null; acts([]); head(N);
  } else if (me) { head(N, 'Nothing to do but lie awake and plan your downfall.'); acts([{ t: 'Sleep', c: 'main', f: () => pick && pick(0) }]); await choose(); acts([]); head(N); } else await wait(1300);
  tags(); G.living().forEach((i) => (P[i].openT = 0)); P[0].sT = 0; await wait(700); const res = G.night(picks); story.push(['n', n, res.prey, res.saved]);
  if (me && picks[0] != null && (r === 'S' || r === 'V')) {
    const q = G.seen[0][G.seen[0].length - 1], p = P[q.b];
    if (r === 'S') { p.openT = 1; SFX.door(); await wait(500); p.sT = 1; if (q.wolf) { p.wolf(); p.spinT = Math.PI; SFX.sting(); } else { p.nod = .3; SFX.good(); } marks[q.b] = q.wolf ? 'wolf?' : 'good'; } else if (q.out) for (let k = 0; k < 3; k++) { p.openT = .16; SFX.door(); await wait(260); p.openT = 0; await wait(200); }
    const t = fill(r === 'S' ? (q.wolf ? 'You looked behind the door. {0} is a werewolf.' : 'You looked behind the door. {0} is not a wolf.') : q.out ? 'The door creaked. {0} went out last night.' : 'Not a sound. {0} stayed in all night.', nm(q.b)); log(null, t, 'me big'); head(N, t); await wait(2800); p.sT = p.openT = 0; p.spinT = 0; await wait(500);
  }
  /* morning */ mode = 'dawn'; nightT = 0; P[0].spinT = 0; if (!fast) { SFX.cuckoo(Math.min(3, G.day)); bird.on = .5 + Math.min(3, G.day) * .95; } head('Dawn'); log(null, `Day ${G.day}`, 'sep'); P.forEach((p, i) => (p.litT = G.alive[i] || i === res.dead ? .12 : 0)); await wait(1100); G.living().forEach((i) => (P[i].openT = P[i].sT = 1)); if (!fast) SFX.door(); await wait(700);
  const t = res.dead == null ? (res.saved ? 'Everyone woke up. Someone was saved last night.' : 'Everyone woke up. The wolves must be on a diet.') : res.dead ? fill('{0} was eaten in the night.', nm(res.dead)) : 'You were eaten in the night.'; head('Dawn', t); log(null, t, 'big');
  if (res.dead != null) { if (!fast) SFX.bad(); await wait(1700); await reveal(res.dead); await shut(res.dead); if (res.dead === 0) await gone(); } else await wait(2200); tags();
}
async function gone() { showAll = true; head($('phase').textContent, 'You are out. Now you know everything and can say nothing.'); tags(); await wait(2600); }
const WATCH = () => acts([{ t: 'Next', c: 'main', f: () => hurry && hurry() }, { t: 'Skip to the end', f: () => { fast = true; acts([]); if (hurry) hurry(); } }]);
function dayActs() {
  document.body.classList.toggle('asking', menu != null && left > 0); if (fast) return; if (!G.alive[0]) { head(`Day ${G.day}`); return WATCH(); } head(`Day ${G.day}`, left > 0 ? 'Tap someone to talk about them. Tap yourself to say who you are.' : 'You have said enough for today.');
  if (menu != null && left > 0) {
    const b = menu, say = (t, e, c) => ({ t, c, f: () => mine({ a: 0, ...e }) }), no = { t: 'Never mind', c: 'thin', f: () => { menu = target = null; tags(); dayActs(); } }; $('sub').textContent = b ? nm(b) : 'You may lie.';
    if (b === 0) return acts([say('Say: I am the Seer', { k: 'claim', r: 'S' }), say('Say: I am the Healer', { k: 'claim', r: 'D' }), say('Say: I am a villager', { k: 'claim', r: 'V' }), no]);
    return acts([say('I think it is you', { k: 'accuse', b }, 'main'), say('I trust this one', { k: 'defend', b }), say('Ask what they are', { k: 'ask', b }), say('Say: I looked, it is a wolf', { k: 'result', b, wolf: true }), say('Say: I looked, not a wolf', { k: 'result', b, wolf: false }), say('Say: I heard them go out', { k: 'heard', b }), ...['wolf?', 'good', 'clear'].map((m) => ({ t: m, c: 'thin mk', f: () => { marks[b] = m === 'clear' ? '' : m; tags(); } })), no]);
  }
  acts([{ t: 'Next', c: 'main', f: () => hurry && hurry() }, { t: 'Call the vote', f: () => { voteNow = true; if (hurry) hurry(); } }, left > 0 && { note: left > 1 ? `${left} things left to say today` : '1 thing left to say today' }]);
}
function mine(e) { if (left < 1) return; left--; queue.push(e); menu = target = null; tags(); dayActs(); if (hurry) hurry(); }
async function dayTime() {
  mode = 'day'; left = G.alive[0] ? 3 : 0; voteNow = false; queue = []; menu = null; dayActs(); let k = 0, idle = 0; const max = Math.round(G.living().length * 1.6) + 2, say = async (e, t) => { tags(); await speak(e.a, t, { b: e.b, c: e.k === 'result' ? 'hot' : '' }); };
  while (!voteNow || queue.length) {
    if (queue.length) { const e = queue.shift(); if (e.k === 'ask') { G.question(0, e.b); G.last = null; G.spoke[0]++; await say(e, fill(line('ask'), nm(e.b))); } else { if (e.k === 'accuse') e.why = G.why(0, e.b); const t = words(e); G.speak(e); await say(e, t); } k = Math.max(0, k - 2); idle = 0; continue; }
    if (menu != null) { await wait(400); continue; } /* they are polite enough to wait while you choose your words */
    const e = k < max ? G.next() : null; if (!e) { if (left < 1 || fast || idle++ > 5) break; await wait(700); continue; } k++; await say(e, words(e)); await wait(260);
  }
  speaker = null; G.dusk(); await voting();
}
async function voting() {
  const v = {}, me = G.alive[0], day = G.day; mode = 'vote'; menu = target = null; document.body.classList.remove('asking'); votes = []; head('The vote', me ? 'Who goes? Tap a door, or let it be.' : ''); if (!fast) SFX.bong(); log(null, 'The vote', 'sep'); tags();
  if (me) { mode = 'pick'; canPick = (i) => i > 0 && G.alive[i]; onPick = () => { tags(); acts([{ t: 'Vote', c: 'main' + (target == null ? ' off' : ''), f: () => target != null && pick && pick(target) }, { t: 'No vote', f: () => pick && pick(-1) }, { note: target == null ? 'Tap a door.' : `Chosen: ${nm(target)}` }]); }; onPick(); const t = await choose(); mode = 'vote'; v[0] = t < 0 ? null : t; target = null; acts([]); head('The vote'); } else if (!fast) WATCH();
  for (const i of G.living().sort((a, b) => (a === 0 ? -1 : b === 0 ? 1 : Math.random() - .5))) { if (i) v[i] = G.votePick(i, v); const b = v[i]; votes.push(b); tags(); log(null, i ? (b == null ? fill('{0} votes for nobody.', nm(i)) : fill('{0} votes for {1}.', nm(i), nm(b))) : b == null ? 'You vote for nobody.' : fill('You vote for {0}.', nm(b)), 'v'); if (b != null) P[i].arms[SLOT[b][0] >= SLOT[i][0] ? 1 : 0].t = 1; if (!fast) SFX.clack(500 + votes.length * 60, .35); await wait(620); }
  await wait(700); const r = G.count(v), o = r.out; P.forEach((p) => p.arms.forEach((a) => (a.t = 0))); story.push(['d', day, o]);
  const t = o == null ? (r.tie ? 'A tie. Everyone goes home and glares at each other.' : 'Nobody voted. A very polite village.') : o ? fill('The village has chosen: {0}.', nm(o)) : 'The village has chosen you.'; head('The vote', t); log(null, t, 'big'); if (o != null && !fast) SFX.bad(); await wait(2000); votes = null;
  if (o != null) { if (o) await speak(o, line(G.role[o] === 'W' ? 'lastW' : G.role[o] === 'J' ? 'lastJ' : 'last')); await reveal(o); if (!G.over) { await shut(o); if (o === 0) await gone(); } } tags();
}
async function finish() {
  const w = G.over, r = G.role[0], won = w === 'V' ? 'SDV'.includes(r) : w === r, side = (q) => (w === 'V' ? 'SDV'.includes(q) : w === q); fast = false; SAVE.g++; if (won) SAVE.w++; save(); mode = 'end'; showAll = true; menu = votes = speaker = null; acts([]); tags(); const t = w === 'V' ? 'The village wins' : w === 'W' ? 'The wolves win' : 'The Jester wins'; head(t); nightT = w === 'W' ? 1 : 0;
  P.forEach((p, i) => { if (p.nailed) return; if (!G.alive[i] && w !== 'J') { p.openT = p.sT = 0; p.board(); return; } p.openT = p.sT = 1; p.litT = .5; if (G.role[i] === 'W') { p.wolf(); p.spinT = Math.PI; } p.wave = side(G.role[i]); }); won ? SFX.good() : SFX.bad(); await wait(1900);
  $('endt').textContent = t; $('ends').textContent = w === 'V' ? 'Both wolves are nailed shut. The clock is safe, if a little empty.' : w === 'W' ? 'There is nobody left to outvote them. Dinner is served.' : 'Everyone fell for it. That was the plan from the start.'; $('endw').textContent = won ? 'You won.' : 'You lost.'; $('end').className = 'over on ' + (won ? 'won' : 'lost');
  $('who').replaceChildren(...G.role.map((q, i) => { const s = el('span', 'r' + q + (G.alive[i] ? '' : ' dead')); s.innerHTML = icon(q); s.append(el('b', '', Nm(i)), el('small', '', ROLE1[q])); return s; }));
  $('story').replaceChildren(...story.filter((q) => q[0] === 'd' || q[2] != null).map((q) => el('li', '', q[0] === 'n' ? (q[3] ? `Night ${q[1]}: the wolves went for ${nm(q[2])}, but the Healer was at the door.` : `Night ${q[1]}: the wolves went for ${nm(q[2])}.`) : q[2] == null ? `Day ${q[1]}: nobody was thrown out.` : `Day ${q[1]}: the village threw out ${nm(q[2])}.`))); $('tally').textContent = `${SAVE.w} won out of ${SAVE.g}`;
}
function tapSeat(i) {
  audio(); if (mode === 'pick') { if (canPick(i)) { target = target === i ? null : i; SFX.clack(600 + i * 40, .3); onPick(); } return; }
  if (mode === 'day' && G.alive[0] && G.alive[i] && left > 0) { target = menu = menu === i ? null : i; SFX.clack(600 + i * 40, .3); tags(); dayActs(); return; } if (hurry) hurry();
}
function toTitle() {
  run++; if (hurry) hurry(); hurry = pick = votes = menu = target = speaker = null; mode = 'title'; nightT = 0; showAll = fast = false; hush(); document.body.classList.remove('playing'); for (const k of ['role', 'end']) $(k).classList.remove('on'); $('title').classList.add('on'); cast(''); P.forEach((p) => { p.openT = p.sT = 1; p.litT = .12; }); P[3].wolf(); $('tally0').textContent = SAVE.g ? `${SAVE.w} won out of ${SAVE.g}` : ''; tags(); layout();
}

/* ---------- framing ---------- */
let W = 0, H = 0, F = { x: 0, y: 0, w: 1, h: 1 }; const mouse = { x: 0, y: 0 }, tmp = V();
function layout() {
  W = innerWidth; H = innerHeight; const side = W > H * 1.05, play = document.body.classList.contains('playing'); document.body.classList.toggle('side', side); const pw = $('panel').offsetWidth || 400, ph = play ? $('panel').offsetHeight : $('title').firstElementChild.offsetHeight;
  F = side ? { x: play ? 0 : W * .4, y: 6, w: play ? W - pw : W * .6, h: H - 12 } : { x: 0, y: 46, w: W, h: Math.max(120, H - ph - 50) }; R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.setSize(W, H, false); cam.aspect = W / H; const u = Math.min(F.w / 9.3, F.h / 13.3);
  cam.userData.d = H / (2 * u * Math.tan(cam.fov * Math.PI / 360)); cam.far = cam.userData.d + 20; cam.near = 4; cam.setViewOffset(W, H, W / 2 - (F.x + F.w / 2), H / 2 - (F.y + F.h / 2), W, H); cam.updateProjectionMatrix(); aim(); place();
}
function aim() { const d = cam.userData.d; cam.position.set(.03 * d + mouse.x * .8, 2.1 + .02 * d - mouse.y * .5, d); cam.lookAt(0, 2.1, 0); cam.updateMatrixWorld(); }
const px = (x, y, z = .3) => { tmp.set(x, y, z).project(cam); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H]; };
function place() {
  SLOT.forEach(([x, y], i) => { const [a, b] = px(x, y - 1.03, .35); TAGS[i].style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px) translate(-50%,-50%)`; }); const b = $('bubble'); if (!b.classList.contains('on')) return;
  const [x, y] = SLOT[+b.dataset.i], [a, c] = px(x, y + .72, .6), w = b.offsetWidth / 2, cx = Math.min(Math.max(a, F.x + w + 8), F.x + F.w - w - 8); b.style.transform = `translate(${(cx - w).toFixed(1)}px,${Math.max(4, c - b.offsetHeight - 12).toFixed(1)}px)`; b.style.setProperty('--tip', `${Math.min(Math.max(a - cx + w, 20), w * 2 - 20).toFixed(0)}px`);
}
const ray = new THREE.Raycaster();
canvas.addEventListener('pointerup', (e) => { audio(); if (mode === 'title') return; ray.setFromCamera(new THREE.Vector2(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2), cam); const r = ray.ray, q = r.origin.clone().addScaledVector(r.direction, -r.origin.z / r.direction.z), i = SLOT.findIndex(([x, y]) => Math.abs(q.x - x) < 1.05 && Math.abs(q.y - y) < 1.1); if (i >= 0) tapSeat(i); else if (hurry && mode !== 'pick') hurry(); });
addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; mouse.x = e.clientX / W * 2 - 1; mouse.y = e.clientY / H * 2 - 1; }); addEventListener('resize', layout); { const o = new ResizeObserver(layout); o.observe($('panel')); o.observe($('title').firstElementChild); }
addEventListener('keydown', (e) => { if ((e.code === 'Space' || e.code === 'ArrowRight') && document.activeElement?.tagName !== 'BUTTON' && hurry) { e.preventDefault(); hurry(); } if (e.code === 'Escape') { if ($('help').classList.contains('on')) $('help').classList.remove('on'); else if (menu != null) { menu = target = null; tags(); dayActs(); } } });
$('play').onclick = () => { audio(); SFX.cuckoo(1); bird.on = 1.4; start(); }; $('ok').onclick = () => { SFX.door(); if (pick) pick(1); }; $('again').onclick = start; $('front').onclick = $('home').onclick = toTitle; $('hq').onclick = $('hq2').onclick = () => $('help').classList.add('on'); $('hx').onclick = () => $('help').classList.remove('on');
for (const [id, k] of [['bs', 'sound'], ['bm', 'music']]) { const b = $(id), s = () => b.setAttribute('aria-pressed', !!SAVE[k]); s(); b.onclick = () => { audio(); SAVE[k] = SAVE[k] ? 0 : 1; s(); save(); if (A.ac) { A.out.gain.value = SAVE.sound ? .5 : 0; A.mus.gain.value = SAVE.music ? .22 : 0; } }; }
for (const r of ['', 'S', 'D', 'V', 'J', 'W']) { const b = el('button', 'chip', r ? ROLE1[r] : 'Surprise me'); if (r) b.insertAdjacentHTML('afterbegin', icon(r)); b.setAttribute('aria-pressed', SAVE.want === r); b.onclick = () => { audio(); SFX.clack(700, .2); SAVE.want = r; save(); for (const c of $('want').children) c.setAttribute('aria-pressed', c === b); }; $('want').append(b); }
let lt = 0, tk = 0;
function loop(n) {
  requestAnimationFrame(loop); const dt = Math.min(.05, Math.max(.001, (n - lt) / 1000)); lt = n; T += dt; stage(dt, T, speaker); P.forEach((p) => p.sync(dt, T)); const k = Math.floor(T * 2.4 / Math.PI); if (k !== tk) { tk = k; if (mode !== 'title') SFX.tick(k % 2); } handG.rotation.z = -T * .05; if (mode === 'title') P[3].spinT = T % 7 > 5 ? Math.PI : 0;
  aim(); place(); music(); R.render(scene, cam); window.__boot = 1;
}
toTitle(); requestAnimationFrame(loop);
