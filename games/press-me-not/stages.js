'use strict';
/* Press Me Not: the fifteen stages and the two endings. Words are English here; the Thai is in index.html. */
const hand = new Hand('#fbfaf6', '#2f6bff');
const props = [], G = { mode: 'title', n: 0, st: null, t: 0, wasted: 0, time: 0, bells: 0, pets: 0, hint: 0, drag: null, from: 0 };
const area = () => ({ x: view.hw - 1.5, z0: view.z0, z1: view.z1 - .9 });
const near = (x, z) => Math.hypot(hand.p.x - x, hand.p.z - z);
function prop(o, fn, grab) { props.push(o); if (!o.parent) scene.add(o); o.traverse((m) => { m.userData.fn = fn; m.userData.grab = grab; m.userData.root = o; }); return o; }
function unprop(o) { const i = props.indexOf(o); if (i >= 0) props.splice(i, 1); scene.remove(o); o.traverse((m) => { const t = m.material && m.material.map; if (t && painted.has(t)) { painted.delete(t); t.dispose(); } }); }
const small = (t) => { const e = $('small'); e.textContent = t || ''; e.classList.remove('on'); void e.offsetWidth; if (t) e.classList.add('on'); };
const ask = (t) => { $('ask').textContent = t; };
const signTex = (text, bg, ink, w = 512, h = 512, size = 90, font = PLEX) => canvasTex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = ink; fit(g, text, w / 2, h / 2, w * .84, size, font); });
const fresh = (o) => (hero = new Button(o));
const enter = (x = 0, z = 0) => { hero.at(x, z, 9); hero.vy = -4; };
/* run from the finger, slide along the walls, never leave the picture */
function flee(b, dt, far, speed) {
  const a = area(), dx = b.x - hand.p.x, dz = b.z - hand.p.z, d = Math.hypot(dx, dz) || .01; let tx = 0, tz = 0;
  if (d < far) { tx = dx / d; tz = dz / d; const cx = -b.x / a.x, cz = -(b.z - (a.z0 + a.z1) / 2) / ((a.z1 - a.z0) / 2), ex = Math.max(0, Math.abs(cx) - .6) * 2.6, ez = Math.max(0, Math.abs(cz) - .6) * 2.6; tx += Math.sign(cx) * ex; tz += Math.sign(cz) * ez; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; }
  const k = Math.min(1, dt * 9); b.vx += (tx * speed - b.vx) * k; b.vz += (tz * speed - b.vz) * k; b.x = clamp(b.x, -a.x, a.x); b.z = clamp(b.z, a.z0, a.z1); return d;
}
function goTo(b, x, z, speed, dt) { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz), v = Math.min(speed, d * 6), k = Math.min(1, dt * 10); b.vx += (dx / (d || 1) * v - b.vx) * k; b.vz += (dz / (d || 1) * v - b.vz) * k; return d; }
const halt = (b) => { b.vx = b.vz = 0; };

const STAGES = [
/* 1 */ { bg: '#ffc629', ink: '#b57900', ask: 'Press the button', small: [[7, 'It is the red one.'], [14, 'There is only one thing in the room.']],
  start() { fresh(); enter(); },
  async after() { hero.label('!'); hero.shake = .02; await say('Ow.'); hero.shake = 0; small('Very good. Fourteen more.'); hero.label('14?'); await wait(1.1); hero.stand(); hero.hands(1, 'up'); hero.hop(6); snd('squeak'); await say('FOURTEEN?!'); hero.vx = 9; await wait(1); } },
/* 2 */ { bg: '#35c2a1', ink: '#0c6b56', ask: 'Press the button', small: [[1.5, 'Note: the button is not supposed to have legs.'], [10, 'It has very short legs. It will get tired.']],
  start() { fresh({ label: 'NO' }).stand().hands(); enter(); this.sta = 100; this.said = 0; },
  tired() { return this.sta <= 0; },
  step(dt) {
    if (hero.y > .5) return;
    if (this.tired()) { halt(hero); hero.sqV += Math.sin(clock * 9) * 28 * dt; if (Math.random() < dt * 6) drop(hero.x + rnd(-.6, .6), hero.headY(), hero.z); return; }
    const d = flee(hero, dt, 3.1, 7.6); if (d < 3.1) { this.sta -= dt * 13; hero.hands(1, 'up'); } else hero.hands(1, 'hips');
    const L = ['Nope.', 'My legs are four centimetres long and I am WINNING.', 'Is that your top speed?', 'I could do this all d... hhh... all day.'], k = Math.floor((100 - this.sta) / 25);
    if (k >= this.said && this.said < 4) say(L[this.said++]);
    if (this.sta <= 0) { hero.label('huff').hands(1, 'down').stand(.35); say('Time out... stitch... I have a stitch...', hero, 9); }
  },
  press() { if (this.tired()) return true; this.sta -= 22; const a = area(); hero.hop(6); snd('hop'); hero.x = clamp(hero.x, -a.x, a.x); hero.vx = -Math.sign(hero.x || 1) * 13; return false; } },
/* 3 */ { bg: '#ff7d6b', ink: '#a32a1b', ask: 'Press the button', small: [[6, 'The glass is thinner than its ego.']],
  start() {
    fresh({ label: ':P' }); hero.at(0, 0); this.n = 0; this.seed = [];
    this.crack = canvasTex(1024, 1024, (g) => { g.lineCap = 'round'; for (const c of this.seed) { g.strokeStyle = '#ffffffee'; for (const l of c) { g.lineWidth = l.w; g.beginPath(); l.p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.stroke(); } } });
    const geoD = lathe(round([[1.85, 0], [1.85, 1.55], [1.75, 2.75, .9], [0, 2.8]]), 80), p = geoD.attributes.position, uv = geoD.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / 4.4, .5 + (p.getY(i) * .5 - p.getZ(i)) / 4.8);
    const d = this.dome = new THREE.Group(), gl = new THREE.Mesh(geoD, new THREE.MeshPhysicalMaterial({ color: '#dff4ff', transparent: true, opacity: .26, roughness: .03, envMapIntensity: 3, clearcoat: 1, depthWrite: false })), cr = new THREE.Mesh(geoD, new THREE.MeshBasicMaterial({ map: this.crack, transparent: true, depthWrite: false }));
    cr.scale.setScalar(1.004); d.add(gl, cr); const rim = mesh(new THREE.TorusGeometry(1.88, .09, 14, 80), MAT.chrome, 0, .09, 0, d); rim.rotation.x = Math.PI / 2;
    d.position.y = 9; prop(d, (h) => this.hit(h)); this.y = 9; this.v = 0; say('Bulletproof glass. Checkmate.');
  },
  step(dt) { if (this.y > 0) { this.v += 26 * dt; this.y -= this.v * dt; if (this.y <= 0) { this.y = 0; snd('land'); snd('ding'); } this.dome.position.y = this.y; } if (this.dome) this.dome.position.x = this.jolt ? Math.sin(clock * 90) * this.jolt : 0; this.jolt = Math.max(0, (this.jolt || 0) - dt * .4); },
  hit(h) {
    if (this.y > 0) return; this.n++; this.jolt = .07; snd('crack'); view.shake = .3; hero.shake = .01 * this.n;
    const [x, y] = [h.uv.x * 1024, (1 - h.uv.y) * 1024], c = []; for (let i = 0; i < 9; i++) { let a = i / 9 * TAU + rnd(-.3, .3), px = x, py = y; const pts = [[px, py]], k = 40 + this.n * 16; for (let j = 0; j < 5; j++) { a += rnd(-.45, .45); px += Math.cos(a) * rnd(.4, 1) * k; py += Math.sin(a) * rnd(.4, 1) * k; pts.push([px, py]); } c.push({ w: rnd(2, 6), p: pts }); } this.seed.push(c); this.crack.redraw();
    const L = { 1: 'Ha. Tickles.', 3: 'That line was already there.', 5: 'OK. Bullet-RESISTANT.', 6: 'I want to speak to the glass company.' }; if (L[this.n]) say(L[this.n]); if (this.n > 3) hero.label(this.n > 5 ? 'x_x' : ':|');
    if (this.n >= 7) { snd('smash'); view.shake = .9; for (let i = 0; i < 90; i++) { const a = rnd(0, TAU), r = 1.8, s = rnd(.1, .42); bit({ x: Math.cos(a) * r * rnd(.3, 1), y: rnd(.2, 2.6), z: Math.sin(a) * r * rnd(.3, 1), vx: Math.cos(a) * rnd(1, 7), vz: Math.sin(a) * rnd(1, 7), vy: rnd(1, 7), w: s, h: .03, d: s * rnd(.4, 1), c: '#e4f6ff', life: rnd(1.4, 3) }); } unprop(this.dome); this.dome = null; hero.shake = .03; say('...I have a receipt for that.'); }
  },
  end() { hero.shake = 0; } },
/* 4 */ { bg: '#6db8ff', ink: '#155a9e', ask: 'Press the button', small: [[1, 'One of them is the real one. The others have never been tested.'], [13, 'The real one is sweating.']],
  start() {
    this.all = []; const tall = view.tall, cols = 3, gx = tall ? 2.15 : 3.1, gz = tall ? 2.35 : 2.05, real = [1, 3, 4, 5, 7][Math.random() * 5 | 0];
    const G9 = ['honk', 'dark', 'jump', 'confetti', 'bell', 'pizza', 'quake', 'chicken']; for (let i = G9.length - 1; i; i--) { const j = Math.random() * (i + 1) | 0;[G9[i], G9[j]] = [G9[j], G9[i]]; }
    for (let i = 0; i < 9; i++) { const b = new Button({ scale: tall ? .66 : .72 }); b.at((i % cols - 1) * gx, (Math.floor(i / cols) - 1) * gz + (tall ? .2 : .1), 7 + i * .7); b.vy = -3; if (i === real) hero = b; else b.gag = G9.pop(); this.all.push(b); }
    wait(2.2).then(() => say('I am the button.', this.all[(real + 4) % 9], 1.4)).then(() => say('No, I am the button.', this.all[(real + 2) % 9], 1.4)).then(() => say('Haha. Yes. We are all the button. Normal.', hero));
  },
  step(dt) { if (hero.y > 0) return; hero.shake = .012; if (Math.random() < dt * 2.6) drop(hero.x + rnd(-.4, .4), hero.headY(), hero.z); },
  press(b) {
    if (b === hero) return true; if (!b.gag) return false; const g = b.gag; b.gag = null; b.punch(); snd('press'); b.label('-').colour('#8e98a3');
    if (g === 'honk') { snd('honk'); view.shake = 1; small('Horn. That one is a horn.'); }
    if (g === 'dark') { lights(0); snd('off'); small('You found the light switch.'); wait(2).then(() => { lights(1); snd('press'); }); }
    if (g === 'jump') { this.all.forEach((q) => q.hop(rnd(6, 10))); snd('hop'); small('Gravity: off. Gravity: on.'); }
    if (g === 'confetti') { confetti(b.x, 1.4, b.z, 90); snd('tada'); small('Congratulations! Wrong.'); }
    if (g === 'bell') { snd('bell'); G.bells++; small('That was the neighbour\'s doorbell. Everybody be quiet.'); }
    if (g === 'pizza') { small('One large pizza ordered. No refunds.'); wait(1.6).then(() => { snd('ding'); this.pizza(); }); }
    if (g === 'quake') { snd('slam'); view.shake = 1.4; small('Seat massage: maximum.'); }
    if (g === 'chicken') { [0, .16, .3, .52].forEach((t) => wait(t + .01).then(() => snd('squeak'))); b.stand().hop(8); small('This one is a rubber chicken inside.'); }
    return false;
  },
  pizza() {
    const t = canvasTex(512, 512, (g) => { g.fillStyle = '#e8cfa4'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#c33424'; g.lineWidth = 18; g.strokeRect(24, 24, 464, 464); g.fillStyle = '#c33424'; fit(g, 'PIZZA', 256, 256, 380, 150, PLEX); }), m = matte('#e8cfa4'), b = new THREE.Mesh(new THREE.BoxGeometry(1.7, .2, 1.7), [m, m, matte('#fff', { map: t }), m, m, m]);
    b.castShadow = true; b.position.set(view.hw - 1.4, 8, view.z1 - .6); b.rotation.y = -.3; prop(b, () => { snd('paper'); small('It is getting cold.'); }); this.box = b; this.bv = 0;
  },
  late(dt) { const b = this.box; if (b && b.position.y > .1) { this.bv += 24 * dt; b.position.y = Math.max(.1, b.position.y - this.bv * dt); if (b.position.y === .1) snd('land'); } } },
/* 5 */ { bg: '#b9a7ff', ink: '#5237b8', ask: 'Press the button', small: [[5, 'Tip: paper can be dragged.']],
  start() {
    fresh({ label: 'zzz' }); hero.at(0, .1); this.fall = []; const N = [['No, really.\nNobody is here.', '#ffffff'], ['ON LUNCH\nBREAK', '#ff9ecb'], ['BACK IN\n5 MINUTES', '#8ff0b4'], ['OUT OF\nORDER', '#ffe14d']]; this.notes = [];
    N.forEach(([t, c], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75, 1, 8).rotateX(-Math.PI / 2), matte('#fff', { map: signTex(t, c, '#26222e', 512, 512, 150, FONT), side: 2, roughness: .9 })), p = m.geometry.attributes.position; for (let k = 0; k < p.count; k++) p.setY(k, Math.pow((p.getZ(k) + .875) / 1.75, 3) * .18); m.geometry.computeVertexNormals(); m.castShadow = m.receiveShadow = true; m.position.set(rnd(-.08, .08), 1.13 + i * .022, .1 + rnd(-.06, .06)); m.rotation.y = rnd(-.16, .16); m.home = m.position.clone(); this.notes.push(prop(m, () => this.poke(), true)); });
  },
  poke() { if (clock - (this.q || -9) > 2.6) { this.q = clock; const L = ['Can\'t you read?', 'I am a sign. Signs do not talk.', 'The button is not here. This is a recording.']; say(L[this.k = ((this.k ?? -1) + 1) % 3]); } },
  grabbed(m) { snd('peel'); G.drag = m; m.off = m.position.clone().sub(onPlane(1.6)); },
  drag(m) { const p = onPlane(1.6); m.position.set(p.x + m.off.x, 1.6, p.z + m.off.z); m.rotation.z = clamp(-(hand.p.x - m.lx || 0) * .6, -.5, .5); m.lx = hand.p.x; },
  drop(m) {
    m.rotation.z = 0; if (m.position.distanceTo(m.home) < 1.35) { m.position.copy(m.home); snd('paper'); return; }
    this.notes.splice(this.notes.indexOf(m), 1); m.gone = 1; this.fall = this.fall || []; this.fall.push(m); m.traverse((o) => (o.userData.fn = null)); props.splice(props.indexOf(m), 1);
    const n = this.notes.length; say([null, 'Do not touch the last one. It is load-bearing.', 'I am still on lunch.', 'Hey. That was official.'][n]); if (!n) { hero.label('o_o'); say('...Hi.'); }
  },
  late(dt) { for (const m of this.fall || []) if (m.position.y > .04) m.position.y = Math.max(.04, m.position.y - dt * 2.4); },
  press() { if (this.notes.length) { this.poke(); return false; } return true; }, end() { this.q = null; } },
/* 6 */ { free: 1, bg: '#ff9f45', ink: '#a34e00', ask: 'Press the button', small: [[1, 'The button appears to have left.'], [6, 'It is shy. Try not moving at all.'], [16, 'When it walks under your finger, press.']],
  start() { fresh({ label: '?' }).stand().hands(1, 'chin'); this.far = 1; this.side = 1; this.calm = 0; hero.at(view.hw + 3, -.2); this.m = [ptr.x, ptr.y]; this.said = 0; this.nerve = 3; },
  scare(big) { if (this.calm > 1.4 && Math.abs(hero.x) < view.hw + .6) { hero.label('!').hands(1, 'up'); snd('squeak'); hero.hop(4); say(['AAH.', 'I was not here.', 'You blinked. I mean, you moved.'][this.said++ % 3], hero, 1.4); this.side = hero.x > hand.p.x ? 1 : -1; this.nerve = Math.max(0, this.nerve - 1); } this.calm = big ? -.5 : 0; },
  step(dt) {
    const mv = Math.hypot(ptr.x - this.m[0], ptr.y - this.m[1]) / dt; this.m = [ptr.x, ptr.y]; if (mv > 90 + (3 - this.nerve) * 90) this.scare(); else this.calm += dt;
    if (this.calm < 1.4) { goTo(hero, this.side * (view.hw + 3), hero.z, 12, dt); if (Math.abs(hero.x) > view.hw + 2 && this.calm > .5) hero.label('?').hands(1, 'chin'); }
    else { const a = area(), tx = clamp(hand.t.x, -a.x - .8, a.x + .8), tz = clamp(hand.t.z, a.z0 - .3, a.z1 + .8), d = goTo(hero, tx, tz, hero.x * hero.x > view.hw ** 2 ? 3.4 : 2.1, dt); if (d < .5 && !this.under) { this.under = 1; hero.label('o_o'); say('Is it asleep?'); } if (d > 1.2) this.under = 0; }
  },
  press() { return true; }, miss() { this.scare(1); } },
/* 7 */ { bg: '#f2efe8', ink: '#a29a88', ask: 'Press the button', small: [[2, 'The button is on holiday. Please enjoy this empty room.'], [10, 'Read the instruction again. All of it.'], [18, 'Every sentence ends somewhere.']],
  start() {
    hero = null; $('dot').className = 'red'; const g = new THREE.Group(); const post = mesh(new THREE.CylinderGeometry(.06, .06, 1.1, 14), MAT.black, 0, .55, 0, g), foot = mesh(new THREE.CylinderGeometry(.5, .55, .1, 40), MAT.black, 0, .05, 0, g), s = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.5, .08), [MAT.white, MAT.white, MAT.white, MAT.white, matte('#fff', { map: signTex('GONE FISHING', '#fffdf6', '#e0182a', 768, 426, 130, FONT) }), MAT.white]); s.position.set(0, 1.75, .06); s.rotation.x = -.35; s.castShadow = true; g.add(s); this.v = 0; g.position.y = 0; post.position.z = -.1; prop(g, () => { snd('paper'); small('It is a sign. It has no strong feelings.'); });
  },
  step(dt) { this.w = (this.w || 0) + dt; if (this.w > 5) { this.w = 0; const d = $('dot'); d.classList.remove('wig'); void d.offsetWidth; d.classList.add('wig'); } },
  dot() { const r = $('dot').getBoundingClientRect(); $('dot').className = 'gone'; fresh({ label: '...' }); const a = [ptr.x, ptr.y]; ptr.x = r.x + r.width / 2; ptr.y = r.y; const p = onPlane(1); [ptr.x, ptr.y] = a; hero.at(clamp(p.x, -area().x, area().x), .6, 5); hero.grow = .3; win(); },
  async after() { for (let i = 0; i < 12; i++) { hero.grow = lerp(.3, 1, i / 11); await wait(.02); } hero.grow = 1; await say('I was a full stop for seven minutes. My back is killing me.'); } },
/* 8 */ { bg: '#a5dd5b', ink: '#46750c', ask: 'Press the button', small: [],
  start() { fresh({ label: 'OK?' }).stand().hands(1, 'chin'); enter(0, .4); this.i = -1; this.open = false; },
  press() { if (this.done) return true; if (!this.open) { this.i = 0; this.show(); hero.punch(); snd('buzz'); } return false; },
  show() {
    const Q = [
      ['Are you sure?', 'This will press the button.', [['Yes', 1], ['No', 0]]],
      ['Are you sure you are sure?', 'You sounded a bit unsure.', [['I am unsure', 0], ['I am sure I am sure', 1]]],
      ['Cancel?', 'Choose Cancel to cancel the cancellation, or OK to cancel.', [['OK', 0], ['Cancel', 1]]],
      ['We value your privacy', 'We and our 1,482 partners would like to know why you press buttons.', [['Accept cookies', 2], ['Accept even more cookies', 3]]],
      ['Prove you are not a button', 'Select every picture with a button in it.', null],
      ['Rate this pop-up', 'How likely are you to recommend this pop-up to a friend?', [['Very likely', 1], ['Extremely likely', 1]]],
    ][this.i], d = $('dlg'); this.open = true; if (!Q) { this.close(); this.done = 1; hero.label('...').hands(1, 'down').stand(.4); say('You read ALL of that? Nobody reads all of that.'); return; }
    d.innerHTML = '<div><h2></h2><p></p><div class="grid"></div><div class="row"></div></div>'; d.querySelector('h2').textContent = Q[0]; d.querySelector('p').textContent = Q[1]; const row = d.querySelector('.row'), add = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; row.append(b); };
    if (Q[2]) for (const [t, v] of Q[2]) add(t, () => this.pick(v));
    else { const g = d.querySelector('.grid'); for (const e of ['🍅', '👔', '🔴', '🎛️', '🍒', '🐷', '🛗', '🧥', '🍕']) { const b = document.createElement('button'); b.textContent = e; b.setAttribute('aria-pressed', 'false'); b.onclick = () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); snd('pop'); }; g.append(b); } add('Verify', () => { const n = g.querySelectorAll('[aria-pressed=true]').length; if (!n) { small('Nothing? Not even one? Look at them.'); snd('buzz'); return; } small('Wrong, but we admire your confidence.'); this.pick(1); }); }
    d.className = 'on s' + this.i; snd('ding');
  },
  pick(v) { if (v === 0) { snd('buzz'); say(['Great. Bye.', 'I knew it.', 'Cancelled. Or was it?'][this.i] || 'Great. Bye.'); this.close(); return; } snd('press'); if (v > 1) { small('Cookies delivered.'); for (let i = 0; i < (v === 3 ? 130 : 50); i++) wait(i * .012).then(cookie); } this.i++; this.show(); },
  close() { $('dlg').className = ''; this.open = false; }, end() { this.close(); this.done = 0; } },
/* 9 */ { bg: '#e9d5b0', ink: '#8c6a2d', ask: 'Please wait for your number', small: [[4, 'Your number was called in March.'], [11, 'Numbers are only a matter of perspective.'], [19, 'Tap the ticket. Turn it. Look at it like a fool would.']],
  start() {
    fresh({ label: 'WAIT' }); hero.at(0, -.3); this.no = 95; this.turn = 0; this.r = 0; this.called = 0; this.up = 0; const side = view.tall ? 1.9 : 3.6;
    const c = this.lid = new THREE.Group(), dm = mesh(lathe(round([[1.7, 0], [1.72, .08], [1.6, .12], [1.55, 1.15], [1.2, 1.95, .7], [0, 2.05]]), 80), new THREE.MeshStandardMaterial({ color: '#cfd3d8', metalness: 1, roughness: .16, envMapIntensity: 1.15, side: 2 }), 0, 0, 0, c); mesh(ball(), MAT.black, 0, 2.2, 0, c).scale.set(.2, .2, .2); c.position.set(0, 0, -.3); prop(c, () => { snd('ding'); this.jolt = 1; say(['Do you have a number?', 'There is a system.', 'I don\'t make the rules. I do enjoy them.'][this.q = ((this.q ?? -1) + 1) % 3]); });
    this.led = canvasTex(512, 320, (g) => { g.fillStyle = '#16110f'; g.fillRect(0, 0, 512, 320); g.fillStyle = '#ff9f8c'; fit(g, 'NOW SERVING', 256, 52, 440, 52, PLEX); g.fillStyle = '#ff3b1f'; g.shadowColor = '#ff3b1f'; g.shadowBlur = 26; g.font = `700 210px ${PLEX}`; g.textAlign = 'center'; g.fillText(String(this.no), 256, 200); g.shadowBlur = 0; });
    const scr = new THREE.Group(), bx = new THREE.Mesh(new THREE.BoxGeometry(2, 1.3, .3), [MAT.black, MAT.black, MAT.black, MAT.black, new THREE.MeshBasicMaterial({ map: this.led }), MAT.black]); bx.castShadow = true; bx.position.y = 1.35; bx.rotation.x = -.45; scr.add(bx); mesh(new THREE.CylinderGeometry(.07, .07, 1.2, 14), MAT.black, 0, .6, -.1, scr); mesh(new THREE.CylinderGeometry(.5, .55, .1, 40), MAT.black, 0, .05, -.1, scr); scr.position.set(-side, 0, view.tall ? -2.7 : -.6); scr.rotation.y = .22; prop(scr, () => { snd('ding'); small('Please do not tap the screen. It is doing its best.'); });
    const tk = this.tk = new THREE.Mesh(new THREE.BoxGeometry(1.8, .03, 1.8), [MAT.white, MAT.white, matte('#fff', { map: canvasTex(512, 512, (g) => { g.fillStyle = '#fffef9'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#d8d0bd'; g.lineWidth = 8; g.setLineDash([22, 16]); g.strokeRect(26, 26, 460, 460); g.setLineDash([]); g.fillStyle = '#26222e'; g.font = `700 300px ${PLEX}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const m = g.measureText('86'); g.fillText('86', 256, 256 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); }) }), MAT.white, MAT.white, MAT.white]); tk.castShadow = tk.receiveShadow = true; tk.position.set(view.tall ? 1 : 3.2, .03, view.tall ? 2.7 : 1.2); prop(tk, () => { if (this.called) return; this.turn++; snd('paper'); if (this.turn % 4 === 2) wait(.5).then(() => this.call()); });
    this.nt = clock + 2.2;
  },
  async call() { if (this.called || this.turn % 4 !== 2) return; this.called = 1; this.no = 98; this.led.redraw(); snd('bell'); small('Number 98. Number 98, please.'); await wait(.9); this.up = 1; snd('hop'); hero.label('...'); await wait(.4); hero.stand(); say('That is an 86. That is CLEARLY an 86.'); ask('Press the button'); },
  step(dt) {
    this.r += (this.turn * Math.PI / 2 - this.r) * Math.min(1, dt * 12); this.tk.rotation.y = -this.r; this.tk.position.y = .03 + Math.abs(Math.sin(this.r * 2)) * .3;
    this.jolt = Math.max(0, (this.jolt || 0) - dt * 2); this.lid.rotation.z = Math.sin(clock * 40) * .02 * this.jolt;
    if (!this.called && clock > this.nt) { this.nt = clock + 2.2; this.no = this.no === 97 ? 94 : this.no + 1; if (this.no === 94) small('Number 98 was so close. Lunch break. Starting over.'); this.led.redraw(); snd('ding'); }
  },
  late(dt) { if (this.up) { this.lid.position.y += dt * 9; this.lid.position.x += dt * 3; this.lid.visible = this.lid.position.y < 12; } },
  press() { return !!this.up; }, end() { this.q = null; } },
/* 10 */ { free: 1, bg: '#3a5bd9', ink: '#142a80', dark: 1, ask: 'Press the button', small: [[7, 'The guard follows your finger. Very closely. Too closely.'], [15, 'Lead it far away, then come back fast.']],
  start() { fresh({ label: 'VIP' }).stand().hands(1, 'hips'); enter(0, -.5); const g = this.gd = new Button({ cap: '#23262e', body: '#4a505e', label: 'SECURITY', scale: 1.22 }).stand().hands(1, 'down'); g.at(2.4, .8, 11); g.vy = -4; this.t = 0; wait(1.6).then(() => say('I hired someone.')); },
  step(dt) {
    const g = this.gd; if (g.y > .3) return; const hd = near(hero.x, hero.z), a = area(); let tx, tz;
    if (hd < 1.7) { const dx = hand.p.x - hero.x, dz = hand.p.z - hero.z + .3, d = Math.hypot(dx, dz) || 1; tx = hero.x + dx / d * 1.1; tz = hero.z + dz / d * 1.1 + .3; } else { tx = hand.p.x; tz = hand.p.z; }
    goTo(g, clamp(tx, -a.x - .5, a.x + .5), clamp(tz, a.z0, a.z1 + .6), 5.4, dt); if (Math.hypot(g.x - hero.x, g.z - hero.z) < 2.3 && hd > 1.7) { const dx = g.x - hero.x || .1, dz = g.z - hero.z, d = Math.hypot(dx, dz) || 1; g.x += dx / d * dt * 3; g.z += dz / d * dt * 3; }
  },
  press(b) { const g = this.gd, d = Math.hypot(g.x - hero.x, g.z - hero.z); if (b === g || d < 2.15) { g.punch(); snd('buzz'); g.hands(1, 'up'); wait(.6).then(() => g.hands(1, 'down')); say(['Sir. Step away from the button.', 'Sir. SIR.', 'I am also a button and I am fine with it. Please move.', 'Do you have an appointment?'][this.t++ % 4], g); return false; } return true; } },
/* 11 */ { bg: '#ff5fa2', ink: '#9c0f4d', ask: 'Press the button', small: [[6, 'Press faster. No, faster than that.']],
  start() { fresh({ label: 'GYM' }).stand().hands(1, 'hips'); enter(0, .9); this.m = 0; this.big = 0; this.go(); },
  async go() { await wait(1.2); say('I have been working out.'); await wait(1.5); hero.hands(1, 'up'); snd('squeak'); this.big = 1; hero.label('HUGE'); hero.stand(0); hero.armT = 0; },
  step(dt) { hero.grow += ((this.big ? (view.tall ? 2 : 2.15) : 1) - hero.grow) * dt * 3; if (this.big) { hero.sq += (1 - this.m * .44 - hero.sq) * Math.min(1, dt * 20); this.m = Math.max(0, this.m - dt * .13); $('bar').style.setProperty('--p', this.m); $('bar').classList.add('on'); } },
  press() { if (!this.big) return !hero.y; this.m += .062; hero.sqV -= .8; view.shake = .25 + this.m * .4; tone(120 + this.m * 260, 90 + this.m * 200, .09, .5, 'triangle'); hiss(900, 500, .04, .3); const L = [[.2, 'Is that a massage?'], [.45, 'Ha. Ha ha. Stop.'], [.7, 'OK who taught you this.']]; this.k = this.k || 0; if (L[this.k] && this.m > L[this.k][0]) say(L[this.k++][1]); if (this.m > .75) hero.label('NO NO'); return this.m >= 1; },
  end() { $('bar').classList.remove('on'); this.k = 0; } , async after() { for (let i = 0; i < 40; i++) { bit({ x: rnd(-2, 2), y: 2, z: rnd(-1, 1), vx: rnd(-6, 6), vy: rnd(1, 6), vz: rnd(-6, 6), w: .15, h: .15, d: .15, c: '#fff', life: .8 }); hero.grow = Math.max(.45, hero.grow - .06); hero.x += rnd(-.12, .12); if (i % 5 === 0) tone(700 - i * 12, 300, .1, .15, 'sawtooth'); await wait(.022); } hero.label('oh'); await say('I skipped leg day. And all the other days.'); } },
/* 12 */ { free: 1, bg: '#26232e', ink: '#6d6680', dark: 1, ask: 'Do not get pressed', small: [[1.5, 'We are very sorry. It has bought a finger.'], [9, 'Now you know how it feels.']], handY: .05,
  start() { fresh({ label: 'MY TURN' }).stand().hands(1, 'hips'); enter(0, view.z0 + .1); this.en = this.en || null; const e = this.en = new Hand('#fbfaf6', '#e0182a'); e.g.rotation.y = Math.PI; e.g.scale.setScalar(1.35); e.p.set(0, 9, -6); e.t.set(0, 3.5, -1); this.left = 8; this.over = 0;
    this.ring = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff2b3f', transparent: true, depthWrite: false })); this.ring.position.y = .02; this.ring.visible = false; scene.add(this.ring); this.run(); },
  async run() {
    const e = this.en, a = () => area(); await wait(1.4); await say('How do YOU like it?'); let n = 0;
    while (this.left > 0) {
      const track = Math.max(.32, .8 - n * .055), lock = Math.max(.3, .5 - n * .025), r = this.ring; r.visible = true; r.material.opacity = .45; this.trk = 1; await wait(track); this.trk = 0; r.material.opacity = 1; snd('talk'); await wait(lock);
      const x = r.position.x, z = r.position.z; e.t.set(x, .1, z); e.dip = 1; await wait(.09); snd('slam'); view.shake = .8; puff(x, z, '#55506a', 10); r.visible = false; n++;
      if (near(x, z) < 1.05) { hand.flat = 1; G.wasted++; $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on'); say(['Pressed! How was it?', 'Click. Ha.', 'Good spring. Nice travel.'][n % 3]); hero.hop(6); this.left = Math.min(8, this.left + 1); await wait(.7); } else { this.left--; if (this.left === 4) say('Stop MOVING. Oh. Oh, I see how that feels.'); }
      small(''); $('cnt').textContent = this.left || ''; await wait(.12); e.t.set(x * .6, 3.2, z - 1.2);
    }
    this.over = 1; e.t.set(4, 12, -9); hero.label('huff').hands(1, 'down').stand(.4); ask('Press the button'); say('Pressing is exhausting. How do you do this all day?');
  },
  step() { const e = this.en, a = area(); if (this.trk) { this.ring.position.x = clamp(hand.p.x, -view.hw, view.hw); this.ring.position.z = clamp(hand.p.z, view.z0, view.z1 + 1); e.t.set(this.ring.position.x, 3, this.ring.position.z - .7); } if (this.over && hero.z < -.2) { goTo(hero, 0, 0, 2, 1 / 60); } else if (this.over) halt(hero); $('cnt').textContent = this.over ? '' : this.left; },
  late(dt) { this.en.sync(dt * .8); }, press() { if (this.over) return true; say('Not now. I am working.'); hero.hop(5); return false; },
  end() { scene.remove(this.en.g); scene.remove(this.ring); this.over = 0; this.trk = 0; $('cnt').textContent = ''; } },
/* 13 */ { bg: '#ffd9c9', ink: '#c06a48', ask: 'Press the button', small: [],
  start() { fresh({ label: 'MUM!' }).stand().hands(1, 'wave'); enter(0, .5); this.ready = 0; this.go(); },
  async go() {
    await wait(1.2); await say('That is it. I am calling my mum.'); const tall = view.tall, m = this.mum = new Button({ cap: '#c3121f', body: '#ffcb1f', label: 'MUM', scale: 1.4 }).stand().hands(1, 'hips'); m.at(tall ? -1 : -2.9, tall ? -.6 : 1.7, 12); m.vy = -9; this.hx = tall ? 1.6 : 1.9; this.hz = tall ? 2.6 : 1.2;
    await until(() => !m.y); view.shake = 1.4; snd('slam'); hero.hop(4); hero.hands(1, 'down'); await say('Who has been pressing my son?', m);
    await this.q('How do you answer?', ['It wasn\'t me.', 'Good evening, ma\'am.'], 1, 'Fingerprints. ALL over him.', 'Oh! This one has manners.');
    await say('Have you eaten yet?', m); await this.q('How do you answer?', ['Not yet, ma\'am.', 'I am on a diet.'], 0, 'Diet? You are ONE finger.', 'Poor thing. So thin. Just bone.');
    await say('My son says he is very busy. What does he do all day?', m); hero.hands(1, 'beg').label('pls'); await this.q('Tell her?', ['He runs away from work.', 'He is... employee of the month.'], 0, 'Do not lie to a mother.', 'I KNEW it.');
    m.hands(1, 'up').hop(5); await wait(.6); hero.stand(0).hands(1, 'cover').label('mum..'); await say('Stand still and let the nice finger press you!', m); hero.hands(0); m.hands(1, 'hips'); this.ready = 1; small('She is watching. Press politely.');
  },
  async q(t, opts, right, bad, good) {
    for (;;) { let got = -1; const c = $('ch'); c.innerHTML = '<p></p>'; c.firstChild.textContent = t; opts.forEach((o, i) => { const b = document.createElement('button'); b.textContent = o; b.onclick = () => { snd('press'); got = i; }; c.append(b); }); c.className = 'on'; await until(() => got >= 0); c.className = ''; const m = this.mum; if (got === right) { m.label(':)'); await say(good, m); m.label('MUM'); return; } m.hop(7); m.label('>:('); await wait(.6); hand.flat = 1; snd('slam'); view.shake = 1; G.wasted++; await say(bad, m); m.label('MUM'); }
  },
  step(dt) { if (this.hx) goTo(hero, this.hx, this.hz, 4, dt); }, press(b) { if (this.ready && b === hero) return true; if (b === this.mum) say('Do I look like a button to you?', this.mum); else if (hero.y < .1) { hero.hop(5); say('Mum! It\'s doing it again!'); } return false; },
  end() { this.hx = 0; $('ch').className = ''; }, async after() { hero.label('ow'); this.mum.hop(4); await say('Good boy. Call me on Sunday.', this.mum); } },
/* 14 */ { bg: '#7f93a8', ink: '#40536a', dark: 1, ask: 'Press the button', small: [[7, 'You could also just... not, for a moment.'], [15, 'Stroke it gently, back and forth. We will not tell anyone.']], soft: 1,
  start() { bitMesh.castShadow = false; fresh({ label: ':(' }); hero.at(0, .1); this.pet = 0; this.last = [ptr.x, ptr.y]; this.go(); lights(.62); },
  async go() { await wait(1.2); await say('Go on then.'); await say('Everybody presses. Then they leave.'); await wait(1); await say('Nobody ever asks how the button is doing.'); },
  step(dt) {
    for (let i = 0; i < 3; i++) if (Math.random() < .7 && this.pet < 1) bit({ x: rnd(-view.hw, view.hw), y: 9, z: rnd(view.z0 - 1, view.z1 + 1), vy: -12, w: .025, h: .4, d: .025, c: '#dcecff', life: .75, vr: 0, vs: 0, r: 0, s: 0 });
    const mv = Math.hypot(ptr.x - this.last[0], ptr.y - this.last[1]); this.last = [ptr.x, ptr.y]; const [cx, cy] = toScreen(hero.x, 1.1, hero.z), r = toScreen(hero.x + 1.4, 1.1, hero.z)[0] - cx;
    if (this.pet < 1 && Math.hypot(ptr.x - cx, ptr.y - cy) < r && mv > 1 && (!ptr.touch || ptr.down)) { this.pet += Math.min(mv, 60) / (r * 11); hero.spin = Math.sin(clock * 9) * .05; if ((this.pt || 0) < clock) { this.pt = clock + .22; snd('pat'); hero.sqV -= .7; } if (this.pet > .3 && !this.a) { this.a = 1; hero.label(':|'); say('What are you doing?'); } if (this.pet > .65 && this.a < 2) { this.a = 2; hero.label(':)'); say('...A bit to the left.'); } if (this.pet >= 1) this.happy(); }
  },
  async happy() { G.pets = 1; hero.label('<3'); lights(1); $('stage').style.setProperty('--bg', '#8fd3ff'); snd('tada'); await say('OK. You can have this one for free.'); hero.fine = 1; win(); },
  press() { return this.pet < 1; }, end() { this.a = 0; lights(1); bitMesh.castShadow = true; }, async after() { if (hero.fine) { hero.label(':)'); await say('That did not hurt at all.'); } else { hero.label(':('); await say('Yeah. That is about what I expected.'); } } },
/* 15 */ { bg: '#e0182a', ink: '#7d0612', dark: 1, ask: 'Do NOT press the button', small: [[1, 'We mean it this time.'], [9, 'Think of everything we have taught you. Do the opposite.'], [17, 'Nearly there. Hands off.']],
  start() { fresh({ cap: '#ffffff', ink: '#e0182a', label: 'PRESS' }).stand().hands(1, 'beg'); enter(); this.left = 24; this.k = 0; this.fin = 0; },
  step(dt) {
    if (this.fin || hero.y > .5) return; this.left -= dt; $('cnt').textContent = Math.max(0, Math.ceil(this.left)); goTo(hero, clamp(hand.p.x, -area().x, area().x), clamp(hand.p.z + .2, area().z0, area().z1), 3.2, dt);
    const L = [[22.5, 'So. Last one.'], [18.5, 'You are not pressing.'], [15, 'I came all this way. I am right here. Under you.'], [11, 'Fourteen times you pressed me. FOURTEEN. And now you have principles?'], [6.5, 'Just a small one. For old times.'], [3, 'Please?']]; if (L[this.k] && this.left < L[this.k][0]) say(L[this.k++][1]); if (this.left < 7) hero.label('PLS');
    if (this.left <= 0) { this.fin = 1; halt(hero); endCalm(); }
  },
  press() { if (this.fin) return false; this.fin = 1; halt(hero); endDark(); return false; }, end() { $('cnt').textContent = ''; } },
];

/* ---------- endings ---------- */
let glow = 1; const lights = (v) => { glow = v; $('stage').style.setProperty('--lum', v < .1 ? .035 : v < 1 ? .82 : 1); };
async function endDark() {
  token++; G.mode = 'end'; $('cnt').textContent = ''; hush(); hero.punch(); snd('press'); await wait(.35); snd('off'); lights(0); A.mus && A.mus.gain.setTargetAtTime(0, A.ac.currentTime, .1); ask('...'); small('');
  hero.hands(0).stand(0).label('o_o'); hero.capMat.emissive.set('#fff'); hero.capMat.emissiveMap = hero.tex; hero.capMat.emissiveIntensity = .8; hero.capMat.needsUpdate = true; await wait(1.6);
  await say('So that is what I do.'); await say('I am the light switch.'); await wait(.6); await say('...Could you press me again?'); ask('Press the button'); G.mode = 'again';
}
async function endParty() {
  G.mode = 'end'; document.body.classList.remove('dark'); hero.punch(); snd('press'); await wait(.12); hero.capMat.emissiveIntensity = 0; $('stage').style.setProperty('--bg', '#ffc629'); lights(1); A.mus && A.mus.gain.setTargetAtTime(SAVE.music ? .16 : 0, A.ac.currentTime, .1);
  const T = view.tall, who = [['MUM', '#c3121f', '#ffcb1f', T ? 1.2 : 1.3, T ? -1.7 : -3.7, T ? -2 : -.5], ['SECURITY', '#23262e', '#4a505e', T ? 1.05 : 1.1, T ? 1.7 : 3.5, T ? -2 : -.5], ['YAY', '#2f7df6', null, .62, T ? -2.2 : -4.6, 2.3], ['YAY', '#19b37d', null, .62, T ? 2.2 : 4.6, 2.2], ['YAY', '#9b5cf6', null, .62, T ? -1 : -1.7, 2.9], ['YAY', '#ff8a3c', null, .62, T ? 1 : 1.7, 2.9]];
  const crew = who.map(([label, cap, body, scale, x, z]) => new Button({ label, cap, body, scale }).stand().hands(1, 'up').at(x, z)); hero.stand().hands(1, 'up').label('!!!'); ask('SURPRISE'); snd('tada'); view.shake = .8;
  (async () => { for (let i = 0; i < 60; i++) { const b = crew[Math.random() * crew.length | 0]; b.hop(rnd(4, 7)); if (i % 3 === 0) confetti(rnd(-view.hw + 1, view.hw - 1), .5, rnd(-2, 2), 26); await wait(.22); } })();
  await wait(1.2); await say('For ME?'); await say('Happy last day, sweetheart. Fifteen presses. He was so brave.', crew[0]); hero.label('T_T'); await say('Best job I ever had. Zero out of ten. Thank you.'); report('party');
}
async function endCalm() {
  token++; G.mode = 'end'; $('cnt').textContent = ''; small(''); ask('You did not press the button'); hero.label('...').hands(1, 'down'); snd('ding'); await say('...You really did not.'); await say('Everyone presses. EVERYONE. You are the first.'); hero.label('<3').hands(1, 'up'); confetti(hero.x, 1.5, hero.z, 90); snd('tada'); hero.hop(7);
  await say('Then I will press you.'); hero.hop(9); await wait(.32); hand.flat = .8; snd('press'); await wait(.9); hero.hands(1, 'wai'); await say('Boop.'); report('calm');
}
const RANK = [[12, 'Suspiciously professional', 'Have you done this before?'], [40, 'Licensed button presser', 'Valid in all lifts nationwide.'], [90, 'Presses the lift button five times', 'It does not come faster. You know this.'], [1e9, 'Finger faster than brain', 'The mouse would like a word with you.']];
function report(end) {
  SAVE.ends[end] = 1; SAVE.best = 15; SAVE.stage = 0; store(); const r = RANK.find((q) => G.wasted < q[0]), t = Math.round(G.time), d = $('card'), full = G.from === 0;
  const row = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`; d.innerHTML = `<div><small>Official button-pressing report</small><h2>${r[1]}</h2><p>${r[2]}</p><dl>${full ? row('Time at work', `<span data-nolang>${t / 60 | 0}:${String(t % 60).padStart(2, '0')}</span>`) : ''}${row('Presses that missed', G.wasted)}${row('Doorbells rung by mistake', G.bells)}${row('Button comforted', `${G.pets ? 'Yes, gently.' : 'No. Noted.'}`)}${row('Endings found', Object.keys(SAVE.ends).length + ' / 2')}</dl><p class="tease">${Object.keys(SAVE.ends).length < 2 ? (end === 'party' ? 'What if you had listened to the last instruction?' : 'What does the button do, though?') : 'You have seen everything. Go outside.'}</p><div class="row"></div></div>`;
  const add = (x, f, c) => { const b = document.createElement('button'); b.textContent = x; b.className = c || ''; b.onclick = f; d.querySelector('.row').append(b); }; add('Last stage again', () => { d.className = ''; G.from = 14; begin(14); }, 'go'); add('Start over', () => { d.className = ''; fromStart(); }); add('Stages', () => openStages()); d.className = 'on';
}
